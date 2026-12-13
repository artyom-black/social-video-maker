"""Test gate for one add-on format: python gate_test.py <name> <out_dir>

Renders the add-on on 3 kanji (one N5, one N4, one N3) with a silent stand-in voice of realistic length, and checks:
the add-on loads, eligible() finds kanji at every level, lines() returns valid lines, the page has no errors,
duration 8–40 s, hook text visible on the very first frame, every text inside the TikTok/Reels safe zone, no text over the app, something visibly changes at least every 3 s.
Writes <out_dir>/result.json, result.md and one contact sheet per video. Exit code 0 = PASS."""
import json, os, random, sys, traceback
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import content as C, extras, planner, recipes as RC, video
from PIL import Image


def fake_say(text):
    return np.zeros(int(24000 * (0.35 + 0.33 * len(text.split()))), np.float32)


def sheet(mp4, dur, path):
    import subprocess
    ims = []
    for i in range(6):
        t = dur * (i + .5) / 6
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", mp4, "-frames:v", "1", "-vf", "scale=216:384", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True).stdout
        from io import BytesIO
        ims.append(Image.open(BytesIO(raw)) if raw else Image.new("RGB", (216, 384), "gray"))
    c = Image.new("RGB", (216 * 6, 384), "white")
    for i, im in enumerate(ims): c.paste(im, (i * 216, 0))
    c.save(path, quality=85)


def main(name, out):
    os.makedirs(out, exist_ok=True)
    res = {"name": name, "pass": False, "problems": [], "videos": []}
    try:
        ms = extras.discover()
        if name not in ms: raise RuntimeError(extras.ERRORS.get(name, f"add-on {name} not found"))
        R, errs = RC.load(None)
        for L in ("N5", "N4", "N3"):
            pool = sorted(e["kanji"] for e in C.db()["items"] if e["level"] == L); random.Random(name + L).shuffle(pool)
            k = next((x for x in pool if planner.eligible(name, x)), None)
            if not k: res["problems"].append(f"eligible() finds no {L} kanji"); continue
            v = {"format": name, "level": L, "kanji": k, "track": planner.tracks()[len(res["videos"]) % len(planner.tracks())],
                 "ending": planner.ENDINGS[len(res["videos"])], "cta": "cta", "logo": "slam", "seed": 0, "hook": RC.pick_hook(R, name, 0)}
            mp4 = os.path.join(out, f"{name}_{L}.mp4")
            try:
                rep, lines, D = video.make(v, mp4, os.path.join(out, "work_" + L), fake_say, R)
            except Exception as ex:
                res["problems"].append(f"{L} {k}: crashed: {ex}"); res["trace"] = traceback.format_exc()[-1500:]; continue
            p = [f"{L} {k}: page error: {e}" for e in rep["errors"][:3]]
            p += [f"{L} {k}: text outside the safe zone: {s}" for s in rep["safe_zone"]]
            p += [f"{L} {k}: text covers the app: {s}" for s in rep.get("over_app", [])]
            p += [f"{L} {k}: overlap: {s}" for s in rep.get("overlap", [])]
            if not 8 <= rep["duration"] <= 40: p.append(f"{L} {k}: duration {rep['duration']:.1f}s (must be 8–40 s)")
            if not rep.get("first_frame_text"): p.append(f"{L} {k}: no hook text on the first frame (the hook must be readable at 0.0 s)")
            long_still = [s for s in rep["still"] if float(s.split("-")[1].rstrip("s")) - float(s.split("-")[0]) > 3.0]
            p += [f"{L} {k}: nothing moves {s}" for s in long_still]
            res["problems"] += p
            sheet(mp4, rep["duration"], os.path.join(out, f"{name}_{L}.jpg"))
            res["videos"].append({"level": L, "kanji": k, "duration": round(rep["duration"], 1), "lines": lines, "problems": p})
    except Exception as ex:
        res["problems"].append(f"crashed: {ex}"); res["trace"] = traceback.format_exc()[-1500:]
    res["pass"] = not res["problems"] and len(res["videos"]) == 3
    json.dump(res, open(os.path.join(out, "result.json"), "w"), ensure_ascii=False, indent=1)
    md = [f"# Gate: {name} – {'PASS ✅ (merged into main)' if res['pass'] else 'FAIL ❌ (not merged)'}", ""]
    md += [f"- **problem** {p}" for p in res["problems"]] or ["All checks passed."]
    for v in res["videos"]:
        md += ["", f"## {v['level']} {v['kanji']} ({v['duration']} s) – `{name}_{v['level']}.jpg`"] + [f"- {i}: {t}" for i, t in v["lines"].items()]
    if res.get("trace"): md += ["", "```", res["trace"], "```"]
    open(os.path.join(out, "result.md"), "w").write("\n".join(md) + "\n")
    print("\n".join(md))
    return 0 if res["pass"] else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
