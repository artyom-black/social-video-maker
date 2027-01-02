"""Daily run (v2 videos): today's plan -> voice C lines -> render -> checks -> release notes.

Writes the same outputs the poster and the workflow already use:
  OUT_DIR/<n>_<format>_<kanji>.mp4 (+ _cover.jpg), OUT_DIR/notes_<date>.md, OUT_DIR/summary.json
and the run log + history in AGENT_DIR/maker-output/logs/.
Env: APP_DIR, AGENT_DIR, OUT_DIR, MAKE_DATE (optional), MAKE_COUNT (optional), FAKE_VOICE=1 (tests only)."""
import csv, datetime, json, os, shutil, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "v2"))
sys.path.insert(0, HERE)
import planner, video, posts, recipes, lengths
from post_text import post_block

ROOT = os.path.dirname(HERE)
AGENT = os.environ.get("AGENT_DIR", "")
OUT = os.environ.get("OUT_DIR", os.path.join(ROOT, "work", "out"))
WORK = os.path.join(ROOT, "work", "v2")
SOUND = "Keep the video's own sound (music and voice are already mixed in)."
# A format's file name label, when it differs from its id (none since kanji_math was deleted on 2026-11-18).
FILE_LABEL = {}
# A video that fails twice (two kanji) gets a third try in a dependable format, so the day still has 5 videos
# (owner, 2026-12-06: the "was a picture" slot failed every day and the day had only 4).
FALLBACKS = ["hook_story", "app_fix", "kanji_toons", "drawing"]
def _scene(v):
    """Which scene/script the video used (so the agent can compare scenes): the add-on's script() if it has one."""
    try:
        import extras
        m = extras.discover().get(v["format"])
        return (m.script(v) or {}).get("scene", "") if m is not None and hasattr(m, "script") else ""
    except Exception:
        return ""


def studio_videos(date, R):
    """The videos Claude wrote for this date (agent repo apps/ilovekanji/videos/<date>/<n>/: video.js + script.json),
    in folder order. Returns (videos, problems). Each becomes a claude_video the maker only renders and checks."""
    import content as C
    base = os.path.join(AGENT, "videos", str(date)) if AGENT else ""
    vids, probs = [], []
    if not base or not os.path.isdir(base): return vids, probs
    T = planner.tracks()
    for n, name in enumerate(sorted((x for x in os.listdir(base) if os.path.isdir(os.path.join(base, x))), key=lambda x: (len(x), x)), 1):
        d = os.path.join(base, name)
        try:
            if not os.path.exists(os.path.join(d, "video.js")): raise ValueError("video.js missing")
            s = json.load(open(os.path.join(d, "script.json"), encoding="utf-8"))
            k = s.get("kanji") if s.get("kanji") in C.db()["by"] else "休"
            tr = s.get("track") if s.get("track") in T else (T[0] if T else "")
            if s.get("track") and s.get("track") not in T: probs.append(f"video {name}: song '{s.get('track')}' not in the music folder – using {tr}")
            cta = s.get("cta") if isinstance(s.get("cta"), str) and recipes.cta_ok(s["cta"]) else None
            if s.get("cta") and not cta: probs.append(f"video {name}: closing line must name 'I Love Kanji' and 'Google Play' or 'link in bio' – using the default")
            v = {"format": "claude_video", "video_dir": d, "video": s, "level": C.E(k)["level"], "kanji": k, "track": tr,
                 "ending": "short", "cta": "cta", "logo": "slam", "seed": n,
                 "hook": {"id": str(s.get("id") or f"cv-{date}-{name}")[:60], "say": "", "screen": []}}
            if cta: v["cta_text"] = cta
            if isinstance(s.get("hashtags"), dict): v["hashtags"] = s["hashtags"]
            vids.append(v)
        except Exception as ex:
            probs.append(f"video {name}: can't be read ({ex}) – skipped")
    return vids, probs


def studio_mode():
    """'studio' (since 2026-12-13): only Claude's videos, never templates. 'templates': the old planner (owner's choice).
    Set in the agent repo: apps/ilovekanji/agent/maker_mode.json {"mode": "studio"}."""
    try:
        return json.load(open(os.path.join(AGENT, "agent", "maker_mode.json"))).get("mode", "studio") != "templates"
    except Exception:
        return True


FIELDS = ["date", "slot", "file", "format", "level", "kanji", "hook", "status", "duration", "checks", "scene", "track"]


def voice():
    if os.environ.get("FAKE_VOICE"):          # local tests only: silent lines of a plausible length
        import numpy as np
        return lambda text: np.zeros(int(24000 * (0.1 + 0.31 * len(text.split()))), np.float32)   # 2026-12-27: matched to the real voices (12-27: 3 videos 2–3 s shorter than the test)
    import narrate
    narrate.configure(1.1)
    return narrate.say


def main():
    t0 = time.time()
    date = datetime.date.fromisoformat(os.environ["MAKE_DATE"]) if os.environ.get("MAKE_DATE") else datetime.date.today()
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
    logs = os.path.join(AGENT, "maker-output", "logs") if AGENT else os.path.join(OUT, "logs")
    hist = os.path.join(logs, "made_v2.csv")
    R, rerrs = recipes.load(AGENT)
    log, made, rows, blocks = [], [], [], []
    if studio_mode():
        plan, sprob = studio_videos(date, R)
        for p in sprob: log.append(("error", "studio: " + p))
        if not plan: log.append(("error", f"studio: no videos from Claude for {date} (agent repo apps/ilovekanji/videos/{date}/) – no videos today"))
        R.pop("_plan_errors", None)
    else:
        plan = planner.for_date(date, R, hist)
    n = int(os.environ.get("MAKE_COUNT") or len(plan)); plan = plan[:n]
    used_caps = set()   # every caption once per day (the poster skips a repeated caption as "already posted")
    for e in rerrs: log.append(("error", "recipe: " + e))
    for e in R.get("_plan_errors", []): log.append(("warn" if e.startswith("no daily plan") else "error", "plan: " + e))
    if any(v.get("planned") for v in plan): log.append(("info", f"daily plan agent/plan/{date}.json used for {sum(1 for v in plan if v.get('planned'))} videos"))
    say_fn = None
    print(f"date {date}: " + " | ".join(f"{v['level']} {v['format']} {v['kanji']}" for v in plan), flush=True)
    taken = {v["kanji"] for v in plan}
    queue = [(slot, v, 0) for slot, v in enumerate(plan, 1)]

    def retry(slot, v, attempt):
        """1st failure: same format, another kanji. 2nd failure: a dependable format. 3rd: the slot stays empty.
        Claude's own videos are never remade in a template: a failed one is simply not published (reason in the log)."""
        if v["format"] == "claude_video": return
        if attempt == 0:
            w = planner.replace_kanji(v, hist, taken); taken.add(w["kanji"]); queue.insert(0, (slot, w, 1))
        elif attempt == 1:
            fb = next((f for f in FALLBACKS if f != v["format"] and f in R), None)
            if not fb: return
            w = dict(v, format=fb, hook=recipes.pick_hook(R, fb, max(0, (date - planner.START).days)), script=None, planned=False)
            w = planner.replace_kanji(w, hist, taken); taken.add(w["kanji"]); queue.insert(0, (slot, w, 2))
            log.append(("warn", f"video {slot}: failed twice in {v['format']} – made in {fb} instead, so the day keeps 5 videos"))
    while queue:
        slot, v, attempt = queue.pop(0)
        name = f"{slot}_{FILE_LABEL.get(v['format'], v['format'])}_{v['kanji']}_{v['level']}"
        mp4 = os.path.join(OUT, name + ".mp4"); work = os.path.join(WORK, name)
        shutil.rmtree(work, ignore_errors=True)
        try:
            if say_fn is None: say_fn = voice()
            rep, lines, D = video.make(v, mp4, work, say_fn, R)
        except Exception as ex:
            msg = f"video {slot} ({v['format']} {v['kanji']}): crashed: {ex}"
            log.append(("error", msg + "\n" + traceback.format_exc()[-600:])); print(msg, traceback.format_exc(), flush=True)
            if type(ex).__name__ == "VoiceError":
                log.append(("error", "Voice C is down: no videos today (never a different voice).")); break
            retry(slot, v, attempt)
            continue
        problems = rep["errors"][:2] + [f"text outside the safe zone: {s}" for s in rep["safe_zone"]] + [f"text covers the app: {s}" for s in rep.get("over_app", [])] + [f"overlap: {s}" for s in rep.get("overlap", [])]
        if rep["still"]: log.append(("warn", f"video {slot}: little movement at " + ", ".join(rep["still"])))
        if rep.get("physics"): log.append(("warn", f"video {slot}: physics – " + "; ".join(rep["physics"][:6])))
        status = "ok" if not problems else "failed"
        rows.append({"date": str(date), "slot": slot, "file": name + ".mp4", "format": v["format"], "level": v["level"], "kanji": v["kanji"], "hook": v["hook"]["id"],
                     "status": status, "duration": f"{rep['duration']:.1f}", "checks": "; ".join(problems) or "all passed",
                     "scene": _scene(v), "track": v.get("track", "")})
        if problems:
            log.append(("error" if attempt == 2 else "warn", f"video {slot} {name} failed the checks, not published: " + "; ".join(problems)
                        + ("" if v["format"] == "claude_video" else " – remaking it with another kanji" if not attempt else " – trying a dependable format" if attempt == 1 else "")))
            for f in (mp4, mp4.replace(".mp4", "_cover.jpg")):
                if os.path.exists(f): os.remove(f)
            retry(slot, v, attempt)
            continue
        made.append(v)
        blocks.append((len(made), mp4, name + ".mp4", posts.captions(v, R, (date - planner.START).days, used_caps)))
        log.append(("info", f"video {slot}: {name} ({rep['duration']:.1f}s) hook {v['hook']['id']} – " + " / ".join(lines.values())[:300]))
        print(f"made {name} in {(time.time() - t0) / 60:.1f} min", flush=True)

    # every video its own length in whole seconds: the owner finds it in the phone's gallery by its length (lengths.py)
    try:
        lens = lengths.make_unique([mp4 for _, mp4, _, _ in blocks])
        log.append(("info", "lengths (as the phone shows them): " + ", ".join(f"video {k}: {lens[mp4]}" for k, mp4, _, _ in blocks)))
    except Exception as ex:
        lens = {}; log.append(("warn", f"could not give every video its own length: {ex}"))
    blocks = [post_block(k, f, caps, SOUND, SOUND, lens.get(mp4)) for k, mp4, f, caps in blocks]
    errs = [m.split("\n")[0] for l, m in log if l == "error"]
    with open(os.path.join(OUT, f"notes_{date}.md"), "w", encoding="utf-8") as f:
        if made:
            f.write(f"# I Love Kanji videos – {date}\n\n" + "\n".join(blocks) + "\n")
        else:
            f.write(f"# ⛔ No videos today ({date})\n\nDon't post anything from an older release. Tomorrow's run tries again.\n\n"
                    + "".join(f"- {e}\n" for e in errs[:6]))
    os.makedirs(os.path.join(logs, "runs"), exist_ok=True)
    old = []
    if os.path.exists(hist):
        with open(hist, encoding="utf-8") as f: old = [r for r in csv.DictReader(f) if r.get("date") != str(date)]
    with open(hist, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore"); w.writeheader(); w.writerows(old + rows)
    with open(os.path.join(logs, "runs", f"{date}.md"), "w", encoding="utf-8") as f:
        f.write(f"# Maker run {date} (v2)\n\nMade {len(made)} of {n} videos in {(time.time() - t0) / 60:.1f} min.\n\n")
        f.writelines(f"- **{l}** {m}\n" if l != "info" else f"- {m}\n" for l, m in log)
    json.dump({"date": str(date), "made": len(made), "wanted": max(n, 1), "errors": len(errs)}, open(os.path.join(OUT, "summary.json"), "w"))
    print(f"done: {len(made)}/{n} videos in {(time.time() - t0) / 60:.1f} min")


if __name__ == "__main__":
    main()
