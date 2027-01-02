"""Real app footage for the promo videos: records one scene of the I Love Kanji app.

The app (Godot) runs in Movie Maker mode on a virtual screen (xvfb): every frame is rendered at a fixed
30 fps and saved with the app's own sounds, so the clip is smooth however slow the server is.
record.gd (copied into the temporary app copy only, never into the app repo) sets up a learner, skips the
paywall with the app's computer-only test switch, and taps through the scene with a visible finger.

    python3 maker/v2/app_rec/record.py flashcard out/flashcard.mp4 level=N5
    -> out/flashcard.mp4 (1080x1920, 30 fps, app sounds) + out/flashcard.json (moments in seconds)

Scenes: plan, home, study, flashcard, quiz, radicals, drawing, kana, library, progress (see record.gd).
Env: APP_DIR (the app copy), GODOT_BIN (default "godot")."""
import glob, json, os, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get("APP_DIR", os.path.join(HERE, "..", "..", "..", "app"))
GODOT = os.environ.get("GODOT_BIN", "godot")
FPS = 30
SCENES = ["plan", "home", "study", "review", "flashcard", "quiz", "radicals", "drawing", "kana", "library", "progress"]


def _prepare():
    shutil.copy(os.path.join(HERE, "record.gd"), os.path.join(APP, "tools", "_rec.gd"))
    # Movie Maker records at the project's viewport size (390x844), not at --resolution: the app was laid out for a
    # 9:16 screen, stretched into that and cut off left and right (2027-01-02). Record at the real 1080x1920 instead.
    with open(os.path.join(APP, "override.cfg"), "w") as f:
        f.write("[display]\n\nwindow/size/viewport_width=1080\nwindow/size/viewport_height=1920\n"
                "window/size/window_width_override=1080\nwindow/size/window_height_override=1920\n")
    if not os.path.isdir(os.path.join(APP, ".godot", "imported")):
        print("importing the app's assets (first run only)…", flush=True)
        subprocess.run([GODOT, "--headless", "--path", APP, "--import"], timeout=900,
                       stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)


def record(scene, out_mp4, **params):
    """Records `scene` into out_mp4. Returns the moments dict ({name: seconds from the clip start})."""
    if scene not in SCENES:
        raise ValueError(f"unknown app scene {scene!r} (known: {', '.join(SCENES)})")
    fake = os.environ.get("REC_FAKE_DIR")       # local tests only: reuse clips recorded earlier (<scene>.mp4 + .json)
    if fake and os.path.exists(os.path.join(fake, scene + ".mp4")):
        shutil.copy(os.path.join(fake, scene + ".mp4"), out_mp4)
        meta = json.load(open(os.path.join(fake, scene + ".json")))
        json.dump(meta, open(os.path.splitext(out_mp4)[0] + ".json", "w"), indent=1, ensure_ascii=False)
        return meta
    _prepare()
    work = tempfile.mkdtemp(prefix=f"rec_{scene}_")
    events_path = os.path.join(work, "events.json")
    user_args = [f"scene={scene}", f"out={events_path}"] + [f"{k}={v}" for k, v in params.items()]
    cmd = ["xvfb-run", "-a", "-s", "-screen 0 1080x1920x24", GODOT, "--path", APP,
           "--resolution", "1080x1920", "--fixed-fps", str(FPS), "--disable-vsync",
           "--write-movie", os.path.join(work, "f.png"), "--script", "res://tools/_rec.gd", "--"] + user_args
    run = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    log = (run.stdout or "") + (run.stderr or "")
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    open(os.path.splitext(out_mp4)[0] + ".log", "w").write(log)
    if not os.path.exists(events_path):
        tail = "\n".join(log.strip().splitlines()[-25:])
        raise RuntimeError(f"app scene {scene} did not finish (exit {run.returncode}):\n{tail}")
    ev = json.load(open(events_path))
    frames = sorted(glob.glob(os.path.join(work, "f[0-9]*.png")))
    if not frames:
        raise RuntimeError(f"app scene {scene}: Godot wrote no frames")
    first = int(os.path.basename(frames[0])[1:-4])
    start = max(first, int(ev.get("start", 0)))
    end = max(e["frame"] for e in ev["events"] if e["name"] == "end")
    end = min(end, int(os.path.basename(frames[-1])[1:-4]))
    n = max(1, end - start)
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    wav = os.path.join(work, "f.wav")
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(start),
           "-i", os.path.join(work, "f%08d.png")]
    if os.path.exists(wav):
        cmd += ["-ss", f"{(start - first) / FPS:.3f}", "-i", wav, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "128k"]
    cmd += ["-frames:v", str(n), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-vf", "scale=1080:1920:flags=lanczos", "-shortest", out_mp4]
    subprocess.run(cmd, check=True)
    moments = {}
    for e in ev["events"]:
        moments.setdefault(e["name"], round((e["frame"] - start) / FPS, 2))
    meta = {"scene": scene, "params": params, "duration": round(n / FPS, 2), "moments": moments}
    json.dump(meta, open(os.path.splitext(out_mp4)[0] + ".json", "w"), indent=1, ensure_ascii=False)
    shutil.rmtree(work, ignore_errors=True)
    return meta


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    params = dict(a.split("=", 1) for a in sys.argv[3:])
    print(json.dumps(record(sys.argv[1], sys.argv[2], **params), ensure_ascii=False))
