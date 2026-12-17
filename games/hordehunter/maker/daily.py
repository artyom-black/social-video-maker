"""Horde Hunter daily run: today's 5 ideas -> real gameplay (the game played by a bot) -> voice C -> edit -> checks
-> release notes for the poster.

Ideas: AGENT_DIR/ideas/week.json (35 ideas = 7 days x 5; day 1 = "start"), or AGENT_DIR/ideas/<date>.json when the
agent planned that day by hand (same idea format, a list of 5). See games/hordehunter/README.md.
Outputs (same layout as I Love Kanji, so the poster needs nothing new):
  OUT_DIR/<n>_<format>_<id>.mp4 (+ _cover.jpg), OUT_DIR/notes_<date>.md, OUT_DIR/summary.json,
  AGENT_DIR/maker-output/logs/made_v2.csv + runs/<date>.md
Env: GAME_DIR (the game copy, read only), AGENT_DIR (agent repo games/hordehunter), OUT_DIR, MAKE_DATE, MAKE_COUNT,
     ONLY (idea ids, comma separated: test those), FAKE_VOICE=1 / REC_FAKE_DIR (local tests only)."""
import csv, datetime, glob, hashlib, json, os, random, re, shutil, subprocess, sys, time, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
V2 = os.path.join(ROOT, "apps", "ilovekanji", "maker", "v2")          # the shared engine, mixer and checks
sys.path[:0] = [V2, os.path.join(ROOT, "apps", "ilovekanji", "maker"), os.path.join(HERE, "rec")]
import video, audio
import content as C
import record as REC
from post_text import post_block
import lengths

GAME = os.environ.get("GAME_DIR", os.path.join(ROOT, "game"))
AGENT = os.environ.get("AGENT_DIR", "")
OUT = os.environ.get("OUT_DIR", os.path.join(ROOT, "work", "hh_out"))
WORK = os.path.join(ROOT, "work", "hh")
MUSIC = os.path.join(AGENT, "brand", "music") if AGENT else os.path.join(HERE, "music")
SOUND = "Keep the video's own sound (music, voice and game sounds are already mixed in)."
FIELDS = ["date", "slot", "file", "format", "level", "kanji", "hook", "status", "duration", "checks", "scene", "track"]
TAGS = "#hordehunter #zombiegame #mobilegames #survivorio #gaming"
CTA_LINE = "Horde Hunter. Free on Google Play."


def voice():
    if os.environ.get("FAKE_VOICE"):          # local tests only: silent lines of a plausible length
        import numpy as np
        return lambda text: np.zeros(int(24000 * (0.35 + 0.33 * len(text.split()))), np.float32)
    import narrate
    narrate.configure(1.1)
    return narrate.say


def ideas_for(date):
    """Today's ideas: a hand-made plan for the date wins; otherwise the week rotation (day 1..7)."""
    d = os.path.join(AGENT, "ideas") if AGENT else os.path.join(HERE, "ideas")
    p = os.path.join(d, f"{date}.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8")), f"plan {date}.json"
    W = json.load(open(os.path.join(d, "week.json"), encoding="utf-8"))
    day = (date - datetime.date.fromisoformat(W["start"])).days % 7 + 1
    todays = sorted([i for i in W["ideas"] if i["day"] == day], key=lambda i: i["slot"])
    return todays, f"week.json day {day}"


def tracks():
    fs = sorted(f for f in glob.glob(os.path.join(MUSIC, "*")) if f.lower().endswith((".mp3", ".wav", ".m4a", ".ogg", ".flac")))
    if not fs: raise RuntimeError(f"no music in {MUSIC}")
    return fs


def song(track):
    C.MUSIC = MUSIC                                   # song_settings() reads music.json next to the songs
    B, start, bpm = C.beat(track)
    rng, gdb = C.song_settings(track)
    if rng: start = rng[0]
    return {"B": B, "music": track, "music_start": start, "music_drop": C.song_drop(track, B, rng),
            "music_range": list(rng) if rng else None, "music_gain_db": gdb, "bpm": bpm}


_shots = {}
def shot_clip(spec, work):
    """Records a shot once per run (several videos may share it) -> clip dict for the engine."""
    key = REC.shot_key(spec)
    if key in _shots: return _shots[key]
    d = os.path.join(WORK, "shots", key); os.makedirs(d, exist_ok=True)
    mp4 = os.path.join(d, "shot.mp4")
    meta = REC.record(spec, mp4)
    fdir = os.path.join(d, "f"); os.makedirs(fdir, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", "scale=1280:720:flags=lanczos", "-q:v", "3",
                    os.path.join(fdir, "%04d.jpg")], check=True)
    wav = os.path.join(d, "shot.wav")
    has_audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", mp4],
                               capture_output=True, text=True).stdout.strip()
    if has_audio: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vn", "-ac", "1", "-ar", "24000", wav], check=True)
    c = {"dir": os.path.abspath(fdir), "n": len(glob.glob(os.path.join(fdir, "*.jpg"))), "fps": 30, "dur": meta["duration"],
         "moments": meta["moments"], "series": meta.get("series", []), "wav": os.path.abspath(wav) if has_audio else "", "mp4": mp4}
    if c["n"] < 15: raise RuntimeError(f"shot {key} has only {c['n']} frames")
    _shots[key] = c
    return c


def problems_in(idea):
    """Checks an idea before anything is recorded (a broken idea never costs a recording)."""
    p = []
    for k in ("id", "format", "shots", "edit", "lines", "caption"):
        if k not in idea: p.append(f"'{k}' missing")
    if p: return p
    for s in idea["edit"]:
        typ = s.get("type", "clip")
        if typ not in ("clip", "split", "cuts", "end"): p.append(f"unknown segment type {typ}")
        names = [s.get("shot")] if typ in ("clip", "end") else [h.get("shot") for h in (s.get("top", {}), s.get("bottom", {}))] if typ == "split" else [c.get("shot") for c in s.get("cuts", [])]
        for n in names:
            if n not in idea["shots"]: p.append(f"segment uses shot '{n}' that is not in shots")
        if s.get("say") and s["say"] not in idea["lines"]: p.append(f"segment says '{s['say']}' that is not in lines")
    if not any(s.get("type") == "end" for s in idea["edit"]): p.append("no 'end' segment (the store ending)")
    return p


def make(idea, slot, track, say_fn, date):
    name = f"{slot}_{idea['format']}_{idea['id']}"
    work = os.path.join(WORK, name); shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
    mp4 = os.path.join(OUT, name + ".mp4")
    clips = {k: shot_clip(spec, work) for k, spec in idea["shots"].items()}
    # voice lines: ids are made unique per video (voice files are named by id)
    lines = {f"hh{slot}_{k}": t for k, t in idea["lines"].items()}
    vdir = os.path.join(work, "voice"); video.write_voice(lines, vdir, say_fn)
    edit = json.loads(json.dumps(idea["edit"]).replace('"say": "', f'"say": "hh{slot}_'))
    D = {"format": "hordehunter", **song(track), "voice_dir": os.path.abspath(vdir),
         "lines": {i: C._spoken_text(t) for i, t in lines.items()}, "speakers": {i: C._speaker(t) for i, t in lines.items()},
         "vo": {i: C.dur(os.path.join(vdir, i + ".wav")) for i in lines}, "clips": clips, "edit": edit,
         "hook": idea.get("hook_text", ""), "hookUntil": idea.get("hook_until", 2.2), "timerBase": idea.get("timer_base", 0),
         "icon": os.path.abspath(os.path.join(GAME, "icon.png")), "video_js": os.path.join(HERE, "video_edit.js"),
         "audio": "", "native_dur": 0}
    json.dump(D, open(os.path.join(work, "data.json"), "w"), ensure_ascii=False)
    rep = video.render(D, mp4, work, cover_jpg=mp4.replace(".mp4", "_cover.jpg"), cover_t=idea.get("cover_t", 1.0))
    return name, mp4, rep, lines


def main():
    t0 = time.time()
    date = datetime.date.fromisoformat(os.environ["MAKE_DATE"]) if os.environ.get("MAKE_DATE") else datetime.date.today()
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)
    logs = os.path.join(AGENT, "maker-output", "logs") if AGENT else os.path.join(OUT, "logs")
    hist = os.path.join(logs, "made_v2.csv")
    log, made, rows, blocks = [], [], [], []
    plan, src = ideas_for(date)
    if os.environ.get("ONLY"):
        only = [x.strip() for x in os.environ["ONLY"].split(",")]
        W = json.load(open(os.path.join(AGENT or HERE, "ideas", "week.json"), encoding="utf-8"))
        plan, src = [i for i in W["ideas"] if i["id"] in only], "ONLY " + os.environ["ONLY"]
    n = int(os.environ.get("MAKE_COUNT") or len(plan)); plan = plan[:n]
    log.append(("info", f"ideas from {src}: " + ", ".join(i["id"] for i in plan)))
    songs = tracks(); rnd = random.Random(str(date))
    say_fn = None
    for slot, idea in enumerate(plan, 1):
        bad = problems_in(idea)
        if bad:
            log.append(("error", f"video {slot} {idea.get('id')}: broken idea, not made: " + "; ".join(bad))); continue
        track = os.path.join(MUSIC, idea["track"]) if idea.get("track") and os.path.exists(os.path.join(MUSIC, idea["track"])) else songs[(slot - 1 + rnd.randrange(len(songs))) % len(songs)]
        try:
            if say_fn is None: say_fn = voice()
            name, mp4, rep, lines = make(idea, slot, track, say_fn, date)
        except Exception as ex:
            msg = f"video {slot} ({idea['id']}): crashed: {ex}"
            log.append(("error", msg + "\n" + traceback.format_exc()[-900:])); print(msg, traceback.format_exc(), flush=True)
            if type(ex).__name__ == "VoiceError":
                log.append(("error", "Voice C is down: no videos today (never a different voice).")); break
            continue
        problems = rep["errors"][:2] + [f"text outside the safe zone: {s}" for s in rep["safe_zone"]] + [f"overlap: {s}" for s in rep.get("overlap", [])]
        if not rep.get("first_frame_text"): problems.append("no hook text in the first frame")
        if rep["still"]: log.append(("warn", f"video {slot}: little movement at " + ", ".join(rep["still"])))
        status = "ok" if not problems else "failed"
        rows.append({"date": str(date), "slot": slot, "file": name + ".mp4", "format": idea["format"], "level": f"day{idea.get('day', '')}",
                     "kanji": idea["id"], "hook": idea.get("hook_text", "")[:60], "status": status, "duration": f"{rep['duration']:.1f}",
                     "checks": "; ".join(problems) or "all passed", "scene": idea.get("based_on", "")[:80], "track": os.path.basename(track)})
        if problems:
            log.append(("error", f"video {slot} {name} failed the checks, not published: " + "; ".join(problems)))
            for f in (mp4, mp4.replace(".mp4", "_cover.jpg")):
                if os.path.exists(f): os.remove(f)
            continue
        made.append(idea)
        cap = idea["caption"].strip()
        tags = idea.get("hashtags", TAGS)
        blocks.append((len(made), mp4, name + ".mp4", [("TikTok", cap, tags), ("Instagram", cap, tags)]))
        log.append(("info", f"video {slot}: {name} ({rep['duration']:.1f}s) – " + " / ".join(lines.values())[:300]))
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
        if made: f.write(f"# Horde Hunter videos – {date}\n\n" + "\n".join(blocks) + "\n")
        else: f.write(f"# ⛔ No videos today ({date})\n\nDon't post anything from an older release. Tomorrow's run tries again.\n\n"
                      + "".join(f"- {e}\n" for e in errs[:6]))
    os.makedirs(os.path.join(logs, "runs"), exist_ok=True)
    old = []
    if os.path.exists(hist):
        with open(hist, encoding="utf-8") as f: old = [r for r in csv.DictReader(f) if r.get("date") != str(date)]
    with open(hist, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore"); w.writeheader(); w.writerows(old + rows)
    with open(os.path.join(logs, "runs", f"{date}.md"), "w", encoding="utf-8") as f:
        f.write(f"# Horde Hunter maker run {date}\n\nMade {len(made)} of {n} videos in {(time.time() - t0) / 60:.1f} min.\n\n")
        f.writelines(f"- **{l}** {m}\n" if l != "info" else f"- {m}\n" for l, m in log)
    json.dump({"date": str(date), "made": len(made), "wanted": max(n, 1), "errors": len(errs)}, open(os.path.join(OUT, "summary.json"), "w"))
    print(f"done: {len(made)}/{n} videos in {(time.time() - t0) / 60:.1f} min")


if __name__ == "__main__":
    main()
