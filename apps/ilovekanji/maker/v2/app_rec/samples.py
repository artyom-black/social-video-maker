"""Sample videos with the real voices (test branch only, never published as Today):

    python3 maker/v2/app_rec/samples.py maker/v2/app_rec/samples.json out/

Every entry of samples.json is one planned video ({"format", "kanji", "level", "script", "hook"}). The videos are made
exactly like the nightly maker makes them (video.make with voice C + the cast), then checked. Also writes
voices_demo.mp3: voice C and every cast voice saying one line, so the owner can hear the cast."""
import json, os, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE)); sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))
import video, planner, recipes as RC
import narrate


def voices_demo(out):
    narrate.configure(1.1)
    parts = []
    lines = [("C", "This is voice C. I'm the narrator in every video.")] + \
            [(n, f"[{n}] Hi, I'm {n.capitalize()}. Wait, you learned all of these in a week?") for n in narrate.CAST]
    for who, text in lines:
        a = narrate.say(text); parts += [a / (np.abs(a).max() or 1) * .9, np.zeros(int(.6 * 24000), np.float32)]
    a = np.concatenate(parts)
    wav = os.path.join(out, "voices_demo.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-b:a", "128k", wav[:-4] + ".mp3"], check=True)
    os.remove(wav)


def main(spec_path, out):
    os.makedirs(out, exist_ok=True)
    R, errs = RC.load(None)
    narrate.configure(1.1)
    report = []
    for i, s in enumerate(json.load(open(spec_path)), 1):
        fmt = s["format"]
        v = {"format": fmt, "level": s.get("level", "N5"), "kanji": s.get("kanji", "日"),
             "track": planner.tracks()[i % len(planner.tracks())], "ending": planner.ENDINGS[i % len(planner.ENDINGS)],
             "cta": s.get("cta", "cta_5"), "logo": "slam", "seed": i, "hook": s.get("hook") or RC.pick_hook(R, fmt, 0)}
        if s.get("script"): v["script"] = s["script"]
        name = f"{i}_{s.get('name', fmt)}"
        try:
            rep, lines, D = video.make(v, os.path.join(out, name + ".mp4"), os.path.join(out, "work", name), narrate.say, R)
            problems = rep["errors"][:3] + [f"safe zone: {x}" for x in rep["safe_zone"]] + [f"text over the app: {x}" for x in rep.get("over_app", [])] + [f"still: {x}" for x in rep["still"]]
            report.append(f"## {name} ({rep['duration']:.1f} s) – {'OK' if not problems else 'PROBLEMS'}\n" +
                          "".join(f"- {k}: {t}\n" for k, t in lines.items()) + "".join(f"- **{p}**\n" for p in problems))
        except Exception as ex:
            import traceback
            report.append(f"## {name} – CRASHED\n```\n{traceback.format_exc()[-1500:]}\n```\n")
        print(report[-1], flush=True)
    try:
        voices_demo(out)
    except Exception as ex:
        report.append(f"## voices demo – failed: {ex}\n")
    open(os.path.join(out, "samples.md"), "w").write("# Sample videos\n\n" + "\n".join(report))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
