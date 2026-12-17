"""Every video of the day gets its own length in whole seconds (owner, 2026-12-17).

The owner picks the videos for TikTok / YouTube from the phone's gallery, which shows no file names, only a thumbnail
and the length ("0:23"). The release notes print each video's length above its caption, so he finds the video by its
length. Two videos with the same whole-second length would be ambiguous, so a video is made longer (its last frame,
the outro card, held a little longer, with silence) until all lengths differ by at least one second.
Each target is N.3 s, so the phone shows N whether it rounds or cuts off the decimals."""
import math, os, subprocess

OFFSET = 0.3


def duration(mp4):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out)


def targets(durs):
    """{key: seconds} -> {key: N} (whole seconds shown on the phone): all different, N + OFFSET >= the real length,
    as little padding as possible. Shortest video first, so every video only ever gets longer."""
    res, prev = {}, -1
    for k in sorted(durs, key=lambda k: durs[k]):
        n = max(math.ceil(durs[k] - OFFSET - 1e-6), prev + 1)
        res[k] = n; prev = n
    return res


def pad(mp4, seconds):
    """Hold the last frame `seconds` longer (silence under it), re-encoded at the maker's quality."""
    tmp = mp4[:-4] + ".pad.mp4"
    total = duration(mp4) + seconds
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4,
                    "-vf", f"tpad=stop_mode=clone:stop_duration={seconds + 0.2:.3f}", "-af", "apad",
                    "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, mp4)


def label(n):
    return f"{n // 60}:{n % 60:02d}"


def make_unique(paths):
    """Pads the videos in `paths` so their whole-second lengths all differ. Returns {path: "0:23"}."""
    durs = {p: duration(p) for p in paths}
    want = targets(durs)
    for p, n in want.items():
        extra = n + OFFSET - durs[p]
        if extra > 0.05: pad(p, extra)
    return {p: label(want[p]) for p in paths}


if __name__ == "__main__":   # self-test: python3 lengths.py
    t = targets({"a": 23.63, "b": 27.93, "c": 20.87, "d": 23.57, "e": 19.6})
    assert sorted(t.values()) == sorted(set(t.values())), t
    assert t == {"e": 20, "c": 21, "d": 24, "a": 25, "b": 28}, t
    t = targets({"1": 11.7, "2": 10.2, "3": 11.77, "4": 9.8, "5": 10.4})
    assert len(set(t.values())) == 5 and all(t[k] + OFFSET >= v for k, v in {"1": 11.7, "2": 10.2, "3": 11.77, "4": 9.8, "5": 10.4}.items()), t
    print("ok", t)
