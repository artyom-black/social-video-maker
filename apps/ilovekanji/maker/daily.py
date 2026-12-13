"""Daily run (v2 videos): today's plan -> voice C lines -> render -> checks -> release notes.

Writes the same outputs the poster and the workflow already use:
  OUT_DIR/<n>_<format>_<kanji>.mp4 (+ _cover.jpg), OUT_DIR/notes_<date>.md, OUT_DIR/summary.json
and the run log + history in AGENT_DIR/maker-output/logs/.
Env: APP_DIR, AGENT_DIR, OUT_DIR, MAKE_DATE (optional), MAKE_COUNT (optional), FAKE_VOICE=1 (tests only)."""
import csv, datetime, json, os, shutil, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "v2"))
sys.path.insert(0, HERE)
import planner, video, posts, recipes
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


FIELDS = ["date", "slot", "file", "format", "level", "kanji", "hook", "status", "duration", "checks", "scene", "track"]


def voice():
    if os.environ.get("FAKE_VOICE"):          # local tests only: silent lines of a plausible length
        import numpy as np
        return lambda text: np.zeros(int(24000 * (0.35 + 0.33 * len(text.split()))), np.float32)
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
    plan = planner.for_date(date, R, hist)
    n = int(os.environ.get("MAKE_COUNT") or len(plan)); plan = plan[:n]
    log, made, rows, blocks = [], [], [], []
    used_caps = set()   # every caption once per day (the poster skips a repeated caption as "already posted")
    for e in rerrs: log.append(("error", "recipe: " + e))
    for e in R.get("_plan_errors", []): log.append(("warn" if e.startswith("no daily plan") else "error", "plan: " + e))
    if any(v.get("planned") for v in plan): log.append(("info", f"daily plan agent/plan/{date}.json used for {sum(1 for v in plan if v.get('planned'))} videos"))
    say_fn = None
    print(f"date {date}: " + " | ".join(f"{v['level']} {v['format']} {v['kanji']}" for v in plan), flush=True)
    taken = {v["kanji"] for v in plan}
    queue = [(slot, v, 0) for slot, v in enumerate(plan, 1)]

    def retry(slot, v, attempt):
        """1st failure: same format, another kanji. 2nd failure: a dependable format. 3rd: the slot stays empty."""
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
        problems = rep["errors"][:2] + [f"text outside the safe zone: {s}" for s in rep["safe_zone"]] + [f"text covers the app: {s}" for s in rep.get("over_app", [])]
        if rep["still"]: log.append(("warn", f"video {slot}: little movement at " + ", ".join(rep["still"])))
        status = "ok" if not problems else "failed"
        rows.append({"date": str(date), "slot": slot, "file": name + ".mp4", "format": v["format"], "level": v["level"], "kanji": v["kanji"], "hook": v["hook"]["id"],
                     "status": status, "duration": f"{rep['duration']:.1f}", "checks": "; ".join(problems) or "all passed",
                     "scene": _scene(v), "track": v.get("track", "")})
        if problems:
            log.append(("error" if attempt == 2 else "warn", f"video {slot} {name} failed the checks, not published: " + "; ".join(problems)
                        + (" – remaking it with another kanji" if not attempt else " – trying a dependable format" if attempt == 1 else "")))
            for f in (mp4, mp4.replace(".mp4", "_cover.jpg")):
                if os.path.exists(f): os.remove(f)
            retry(slot, v, attempt)
            continue
        made.append(v)
        blocks.append(post_block(len(made), name + ".mp4", posts.captions(v, R, (date - planner.START).days, used_caps), SOUND, SOUND))
        log.append(("info", f"video {slot}: {name} ({rep['duration']:.1f}s) hook {v['hook']['id']} – " + " / ".join(lines.values())[:300]))
        print(f"made {name} in {(time.time() - t0) / 60:.1f} min", flush=True)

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
    json.dump({"date": str(date), "made": len(made), "wanted": n, "errors": len(errs)}, open(os.path.join(OUT, "summary.json"), "w"))
    print(f"done: {len(made)}/{n} videos in {(time.time() - t0) / 60:.1f} min")


if __name__ == "__main__":
    main()
