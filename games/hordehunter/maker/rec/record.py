"""Real gameplay for the Horde Hunter videos: records one shot of the game, played by a bot.

The game (Godot) runs in Movie Maker mode on a virtual screen (xvfb) in a portrait window: every frame is
rendered at a fixed 30 fps and saved with the game's own sounds, so the clip is smooth however slow the
server is. record.gd (copied into the temporary game copy only, never into the game repo) writes a save
(hero, gun, pet, chapter), starts a match and plays it by the shot's script.

    python3 rec/record.py shot.json out/shot.mp4
    -> out/shot.mp4 (1080x1920, 30 fps, game sounds) + out/shot.json (moments + live numbers)

shot.json: {"hero","weapon","pet","chapter","endless","seconds","warmup","move","pick","hud","god",
            "actions":[{"t":2.0,"do":"swarm"}, {"t":5,"do":"boss"}, {"t":8,"do":"nuke"}, ...]}
actions: god, move(mode=circle|zigzag|flee|still), swarm, group(n,times,hp), boss, nuke(dx,dy),
         skills(ids,level), levelup, hp(frac), dash, hud(on), speed(scale), mark(name), die
Env: GAME_DIR (the game copy), GODOT_BIN (default "godot"), REC_FAKE_DIR (tests: reuse clips)."""
import glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.environ.get("GAME_DIR", os.path.join(HERE, "..", "..", "game"))
GODOT = os.environ.get("GODOT_BIN", "godot")
FPS = 30


def _portrait():
    """The game is landscape (1280x720) and Movie Maker records at the window size, so the temporary copy gets a portrait
    window (1080x1920). With the game's stretch mode "expand" and its camera keeping the view height, the picture is the
    same world height as on a phone in landscape, cut to portrait – nothing is cropped afterwards. Never in the game repo."""
    p = os.path.join(GAME, "project.godot")
    txt = open(p, encoding="utf-8").read()
    txt = re.sub(r"^window/size/window_(width|height)_override=.*\n", "", txt, flags=re.M)
    if "[display]" not in txt: txt += "\n[display]\n"
    txt = txt.replace("[display]\n", "[display]\n\nwindow/size/window_width_override=1080\nwindow/size/window_height_override=1920\n", 1)
    open(p, "w", encoding="utf-8").write(txt)


def _prepare():
    _portrait()
    os.makedirs(os.path.join(GAME, "tools"), exist_ok=True)
    shutil.copy(os.path.join(HERE, "record.gd"), os.path.join(GAME, "tools", "_hh_rec.gd"))
    if not os.path.isdir(os.path.join(GAME, ".godot", "imported")):
        print("importing the game's assets (first run only)…", flush=True)
        subprocess.run([GODOT, "--headless", "--path", GAME, "--import"], timeout=1200,
                       stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)


def shot_key(shot):
    return hashlib.sha1(json.dumps(shot, sort_keys=True).encode()).hexdigest()[:10]


def record(shot, out_mp4):
    """Records one shot (dict) into out_mp4. Returns the meta dict (duration, moments, series)."""
    fake = os.environ.get("REC_FAKE_DIR")
    if fake:
        cands = sorted(glob.glob(os.path.join(fake, "*.mp4")))
        if cands:
            pick = cands[int(shot_key(shot), 16) % len(cands)]
            shutil.copy(pick, out_mp4)
            dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                                        "csv=p=0", out_mp4], capture_output=True, text=True).stdout.strip() or 10)
            secs = float(shot.get("seconds", 10))
            moments = {"start": 0.0}
            for a in shot.get("actions", []):
                n = {"boss": "boss", "nuke": "nuke_drop", "skills": "skills", "dash": "dash"}.get(a.get("do"))
                if a.get("do") == "mark": n = a.get("name")
                if n: moments.setdefault(n, min(float(a.get("t", 0)), dur - 0.5))
            series = [[round(t / 5, 2), int(t / 5 * 9 + (t / 5) ** 2), 1.0, 1 + int(t / 25), 40] for t in range(0, int(min(dur, secs) * 5))]
            meta = {"shot": shot, "duration": round(min(dur, secs), 2), "moments": moments, "series": series, "fake": True}
            json.dump(meta, open(os.path.splitext(out_mp4)[0] + ".json", "w"), indent=1)
            return meta
    _prepare()
    work = tempfile.mkdtemp(prefix="hhrec_")
    pf = os.path.join(work, "params.json")
    json.dump(shot, open(pf, "w"))
    events_path = os.path.join(work, "events.json")
    cmd = ["xvfb-run", "-a", "-s", "-screen 0 1080x1920x24", GODOT, "--path", GAME,
           "--resolution", "1080x1920", "--fixed-fps", str(FPS), "--disable-vsync",
           "--write-movie", os.path.join(work, "f.png"), "--script", "res://tools/_hh_rec.gd", "--",
           f"params={pf}", f"out={events_path}"]
    run = subprocess.run(cmd, capture_output=True, text=True, timeout=1500)
    log = (run.stdout or "") + (run.stderr or "")
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    open(os.path.splitext(out_mp4)[0] + ".log", "w").write(log)
    if not os.path.exists(events_path):
        tail = "\n".join(log.strip().splitlines()[-30:])
        raise RuntimeError(f"game shot did not finish (exit {run.returncode}):\n{tail}")
    ev = json.load(open(events_path))
    frames = sorted(glob.glob(os.path.join(work, "f[0-9]*.png")))
    if not frames:
        raise RuntimeError("game shot: Godot wrote no frames")
    first = int(os.path.basename(frames[0])[1:-4])
    start = max(first, int(ev.get("start", 0)))
    end = max(e["frame"] for e in ev["events"] if e["name"] == "end")
    end = min(end, int(os.path.basename(frames[-1])[1:-4]))
    n = max(1, end - start)
    wav = os.path.join(work, "f.wav")
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(start),
           "-i", os.path.join(work, "f%08d.png")]
    if os.path.exists(wav):
        cmd += ["-ss", f"{(start - first) / FPS:.3f}", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "128k"]
    cmd += ["-frames:v", str(n), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920", "-shortest", out_mp4]
    subprocess.run(cmd, check=True)
    moments = {}
    for e in ev["events"]:
        moments.setdefault(e["name"], round((e["frame"] - start) / FPS, 2))
    meta = {"shot": shot, "duration": round(n / FPS, 2), "moments": moments, "series": ev.get("series", [])}
    json.dump(meta, open(os.path.splitext(out_mp4)[0] + ".json", "w"), indent=1)
    shutil.rmtree(work, ignore_errors=True)
    return meta


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    print(json.dumps(record(json.load(open(sys.argv[1])), sys.argv[2]))[:2000])
