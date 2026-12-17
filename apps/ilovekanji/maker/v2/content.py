"""App content for the v2 videos: kanji data, the voice lines of each video, and the engine DATA.

Everything comes from the app's own files (APP_DIR/assets/content): meanings, words, readings,
stroke data, and the Build from radicals parts and origin sentences (radical_builds.json). Nothing is typed in by hand per kanji."""
import json, os, random, re, subprocess
from functools import lru_cache
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get("APP_DIR", os.path.join(HERE, "..", "..", "app"))
MUSIC = os.path.join(HERE, "music")
CJK = r"[⺀-⿟㐀-鿿\U00020000-\U0002FFFF]"


@lru_cache(maxsize=1)
def db():
    c = os.path.join(APP, "assets", "content")
    items = json.load(open(os.path.join(c, "kanji_content.json"), encoding="utf-8"))
    items = list(items.values()) if isinstance(items, dict) else items
    return {"by": {e["kanji"]: e for e in items}, "byid": {e["id"]: e for e in items}, "items": items,
            "strokes": json.load(open(os.path.join(c, "kanji_strokes.json"), encoding="utf-8")),
            **_radical_builds(json.load(open(os.path.join(c, "radical_builds.json"), encoding="utf-8"))),
            "piece_strokes": _optional(os.path.join(c, "piece_strokes.json"))}


def _radical_builds(rb):
    """The app's Build from radicals data (radical_builds.json) in the shapes the videos use:
    parts (only kanji built from 2+ of the 214 radicals), comp (radical names), why (the
    kanji's origin sentence) and names (the real radical behind a changed form: 人 for 亻)."""
    rad = rb.get("radicals", {})
    comp = {g: {"en": r["en"]} for g, r in rad.items()}
    for form, real in rb.get("piece_forms", {}).items():
        if real in rad: comp.setdefault(form, {"en": rad[real]["en"]})
    for form, n in rb.get("form_names", {}).items(): comp[form] = {"en": n["en"]}
    parts, why, names = {}, {}, {}
    for k, b in rb.get("builds", {}).items():
        ps = [dict(p, o=p.get("r", p["c"])) for p in b.get("parts", [])]
        if len(ps) < 2: continue
        parts[k] = ps
        if b.get("origin"): why[k] = b["origin"]
        for i, p in enumerate(ps):
            real = p.get("r", p["c"])
            if real != p["c"]: names.setdefault(k, {})[str(i)] = {"real": real, "en": rad.get(real, {}).get("en", "")}
    return {"parts": parts, "comp": comp, "why": why, "names": names}


def _optional(path):
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}


def E(k): return db()["by"][k]


def short_meaning(e):
    return (e.get("primary_core_meaning") or e["core_meaning"].split("/")[0]).strip()


def word_of(e):
    return {"jp": e.get("display_word") or e["anchor_word"], "reading": e.get("anchor_reading") or e["spoken"],
            "meaning": e.get("primary_word_meaning") or e.get("anchor_meaning", "")}


def part_meaning(p):
    d = db()
    for key in (p.get("c", ""), p.get("o", "")):
        if key in d["comp"]: return d["comp"][key]["en"]
    k = p.get("k", "")
    if k and not k.startswith("k_"): return k
    if k in d["byid"]: return short_meaning(d["byid"][k]).lower()
    return k


def why(k):
    """The app's memory sentence, without its sound note ("里 gives the sound リ."): the narrator
    cannot read the kanji, so it would say "gives the sound リ" with no subject."""
    t = (db()["why"].get(k) or {}).get("en", "").strip()
    if re.search(r"gives the (?:sound|meaning)", t): return ""   # meaning + sound kanji: no picture story to tell
    t = re.sub(r",?\s*which gives the sound \([^)]*\)", "", t)
    t = re.sub(r"(?<=[.?!])\s*\S+ (?:also )?gives the sound \S+\s*$", "", t)
    return t.strip()


def spoken(text):
    """A sentence with kanji in it, as the narrator says it (no kanji, clean spaces)."""
    t = re.sub(CJK, "", text)
    t = re.sub(r"\s+([,.:;!?])", r"\1", re.sub(r"\s{2,}", " ", t)).strip()
    return re.sub(r"\s+", " ", t)


STOP = {"top", "it", "on", "in", "up", "of", "the", "a", "an", "and", "with", "under", "over", "for", "to", "its", "is"}


def real_piece(k, i, p):
    """The real piece behind a part written in a changed form (the app's part_names.json):
    玉 for the 王 in 理, 水 for 氵 in 海; None when the part is written as itself."""
    n = db()["names"].get(k, {}).get(str(i), {})
    real = n.get("real", "")
    return n if real and real != p.get("c") else None


def parts(k):
    """[{glyph, shape, meaning, strokes, show, note, word}] – `glyph` is the real piece (玉 in 理),
    `shape` how it is written inside the kanji (王), `strokes` its strokes inside the kanji,
    `show` the real piece's own strokes (drawn while the part is shown on its own),
    `word` how the memory sentence names that part."""
    d = db(); tip = why(k)
    out = []
    for i, p in enumerate(d["parts"].get(k, [])):
        real = real_piece(k, i, p)
        glyph = real["real"] if real else p["c"]
        m = real.get("en") if real and real.get("en") else part_meaning(p)
        word, named = m, False
        for g in (p.get("c"), p.get("o")):
            if g and g in tip:
                before = re.findall(r"[A-Za-z']+", tip[:tip.index(g)])
                if before and before[-1].lower() not in STOP: word, named = before[-1].lower(), True
                break
        out.append({"glyph": glyph, "shape": p["c"], "meaning": word, "strokes": p["s"], "word": word, "named": named,
                    "note": f"{glyph} → {p['c']} inside {k}" if real else ""})
    return out


def real_strokes(glyph):
    d = db()
    return d["strokes"].get(glyph) or d["piece_strokes"].get(glyph) or []



def example_of(e):
    for w in e.get("words", [])[1:]:
        m = re.match(r"(.+?)（(.+?)） — (.+)", w)
        if m and re.fullmatch(CJK + "{2,3}", m.group(1)) and len(m.group(3).split()) <= 2 and len(m.group(3)) <= 16:
            return {"jp": m.group(1), "reading": m.group(2), "meaning": m.group(3)}
    return None



# ------------------------------------------------------------------ voice lines
CTA = {"cta": "Get I Love Kanji on Google Play. Link in bio.",
       "cta_2": "Start a 7-day free trial of I Love Kanji. Link in bio.",
       "cta_3": "Follow for tomorrow's kanji. I Love Kanji, link in bio.",
       "cta_4": "Two thousand more in I Love Kanji. Link in bio.",
       "cta_5": "Try I Love Kanji free for 7 days. Link in bio."}


def lines_for(v, R=None):
    """The narrator's lines for one planned video {format, kanji, cta, cards, hook}. R = the agent's recipes."""
    fmt, k = v["format"], v["kanji"]; e = E(k); ml = short_meaning(e).lower(); m = ml[:1].upper() + ml[1:]
    cta = v.get("cta_text") or (R["settings"]["cta"] if R else CTA).get(v["cta"]) or CTA.get(v["cta"]) or CTA["cta"]
    L = {v["cta"]: cta}
    hook = (v.get("hook") or {}).get("say")
    if fmt == "drawing":
        L["draw_1"] = hook or "You're probably writing this kanji wrong."
        L["draw_2"] = f"Here's the real stroke order for {ml}."
        L["draw_3"] = f"{m}!"
        L["draw_4"] = spoken(why(k))
    else:                                      # an add-on format writes its own lines
        import extras
        got = extras.discover()[fmt].lines(v, __import__("content"), hook or extras.discover()[fmt].HOOK["say"])
        if not isinstance(got, dict) or not got or not all(isinstance(t, str) and t.strip() and str(i).startswith(fmt + "_") for i, t in got.items()):
            raise ValueError(f"add-on {fmt}: lines() must return {{'{fmt}_1': '...', ...}}")
        import recipes as _RC
        if any(_RC.misleading_free(t) for t in got.values()): raise ValueError(f"add-on {fmt}: 'free' only as the free trial ('7-day free trial') – nothing in the app is free")
        L.update(got)
    return L


# ------------------------------------------------------------------ music beat
def _pcm(path, sr):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def beat(track):
    x = _pcm(track, 22050); sr, hop, n = 22050, 512, 1024
    frames = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n)
    mag = np.log1p(np.abs(np.fft.rfft(frames, axis=1)) * 10)
    flux = np.concatenate([[0], np.maximum(0, np.diff(mag, axis=0)).sum(axis=1)])
    flux = (flux - flux.mean()) / (flux.std() + 1e-9); fps = sr / hop
    ac = np.correlate(flux, flux, "full")[len(flux) - 1:]
    lags = np.arange(len(ac)) / fps; msk = (lags > .3) & (lags < 1.0)
    w = np.exp(-0.5 * (np.log2(lags[msk] / .5) / .6) ** 2)
    period = lags[msk][np.argmax(ac[msk] * w)]
    best, phase = -1e9, 0
    for off in np.arange(0, period, 1 / fps):
        idx = ((off + np.arange(10, 70, period)) * fps).astype(int); idx = idx[idx < len(flux)]
        sc = flux[idx].sum()
        if sc > best: best, phase = sc, off
    B = period
    while B < .42: B *= 2
    while B > .8: B /= 2
    dur = len(x) / sr
    start = phase + np.ceil((min(18, dur * .2) - phase) / period) * period
    # the most energetic 22 s, snapped to the beat
    y = _pcm(track, 8000); sec = np.array([np.sqrt(np.mean(y[i * 8000:(i + 1) * 8000] ** 2)) for i in range(len(y) // 8000)])
    bt, be = start, -1
    for s in range(8, max(9, len(sec) - 26)):
        en = sec[s:s + 22].mean()
        if en > be: be, bt = en, s
    start = start + np.round((bt - start) / B) * B
    return float(B), float(start), float(60 / period)


def _sec(x):
    """'1:05' / '65' / 65 -> 65.0 seconds."""
    if isinstance(x, (int, float)): return float(x)
    x = str(x).strip()
    if ":" in x: m, s_ = x.split(":", 1); return int(m) * 60 + float(s_)
    return float(x)


def song_settings(track):
    """The owner's notes for one song from music.json in the music folder (brand/maker/v2/music/music.json):
    {"Song.mp3": {"from": "0:45", "to": "1:20", "gain_db": 0}} – use only that part of the song; gain_db nudges its loudness.
    Returns (range or None, gain_db)."""
    p = os.path.join(MUSIC, "music.json")
    try:
        cfg = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
        e = cfg.get(os.path.basename(track)) or {}
        rng = (_sec(e["from"]), _sec(e["to"])) if e.get("from") is not None and e.get("to") is not None else None
        if rng and rng[1] - rng[0] < 3: rng = None
        return rng, max(-6.0, min(6.0, float(e.get("gain_db") or 0)))
    except Exception:
        return None, 0.0


def song_drop(track, B=None, rng=None):
    """The song's DROP: the moment its energy jumps the most (quiet build → full beat), searched between 8 s and the last
    14 s, snapped to the beat. The mixer lines it up with the video's payoff (the app appears on the drop). None if flat."""
    y = _pcm(track, 8000); hop = 800                                  # 0.1 s frames
    e = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2)) for i in range(0, len(y) - hop, hop)])
    if len(e) < 300: return None
    k = 20                                                             # compare 2 s after vs 2 s before
    rise = np.array([e[i:i + k].mean() / (e[i - k:i].mean() + 1e-4) for i in range(k, len(e) - k)])
    lo, hi = 80 - k, len(e) - 140 - k
    if rng: lo, hi = max(0, int(rng[0] * 10) - k + 10), min(len(rise), int(rng[1] * 10) - k - 30)   # inside the owner's part
    if hi <= lo: return None
    i = int(np.argmax(rise[lo:hi])) + lo
    if rise[i] < 1.35: return None                                      # no real drop in this song
    t = (i + k) * hop / 8000
    if B: t = round(t / B) * B
    return float(t)


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)


def _speaker(text):
    """Who says a line: 'C' (voice C, the narrator) or a cast name for '[sofia] ...' lines (see narrate.CAST)."""
    import re
    m = re.match(r"^\s*\[([a-z]+)\]\s*", text or "")
    return m.group(1) if m else "C"


def _spoken_text(text):
    """The line without its speaker tag (what captions show)."""
    import re
    return re.sub(r"^\s*\[[a-z]+\]\s*", "", text or "")


def build(v, lines, voice_dir):
    """Engine DATA for one planned video."""
    fmt, k = v["format"], v["kanji"]; e = E(k); rng = random.Random(k)
    track = os.path.join(MUSIC, v["track"]); B, start, bpm = beat(track)
    mrange, gdb = song_settings(track)
    if mrange: start = mrange[0]
    sdrop = song_drop(track, B, mrange)
    d = {"format": fmt, "B": B, "kanji": k, "level": e["level"], "meaning": short_meaning(e), "strokes": db()["strokes"][k],
         "word": word_of(e), "example": example_of(e) or {"jp": word_of(e)["jp"], "reading": word_of(e)["reading"], "meaning": word_of(e)["meaning"]},
         "app": "app_study.png", "audio": os.path.join(APP, "assets", "audio", e["anchor_audio_file"]), "music": track,
         "music_start": start, "music_drop": sdrop, "music_range": list(mrange) if mrange else None, "music_gain_db": gdb, "bpm": bpm, "voice_dir": os.path.abspath(voice_dir), "lines": {i: _spoken_text(t) for i, t in lines.items()},
         "speakers": {i: _speaker(t) for i, t in lines.items()},
         "vo": {i: dur(os.path.join(voice_dir, i + ".wav")) for i in lines}}
    d["native_dur"] = dur(d["audio"])
    if db()["parts"].get(k):
        d["parts"] = parts(k)
        if fmt == "drawing":     # at most 2 part chips under the kanji: the ones the memory sentence names first
            d["parts"] = sorted(d["parts"], key=lambda p: not p["named"])[:2]
        d["partWords"] = [p["word"] for p in d["parts"]]
        # Real pieces (玉 for the 王 in 理) are drawn on their own from their own strokes.
        for p in d["parts"]:
            extra = real_strokes(p["glyph"]) if p["note"] else []
            if extra: p["show"] = extra
    pool = [x["kanji"] for x in db()["items"] if x["level"] in ("N5", "N4", "N3")]; rng.shuffle(pool); d["tiles"] = pool[:40]
    d["endVariant"], d["ctaId"], d["logoVariant"] = v["ending"], v["cta"], v["logo"]
    if v.get("hook"): d["hookScreen"] = v["hook"]["screen"]
    d["moveSeed"] = v.get("seed", 0) % 5
    if v.get("video_dir"): d["video_js"] = os.path.join(v["video_dir"], "video.js")   # a video Claude wrote (claude_video)
    import extras
    m = extras.discover().get(fmt)
    if m is not None and hasattr(m, "data"):      # an add-on may hand extra data to its format.js (D.extra), e.g. a skit
        d["extra"] = m.data(v, __import__("content"))
    d["appScreens"] = ["app_study.png", "app_flashcard.png", "app_quiz.png", "app_build_from_radicals.png", "app_drawing.png"]
    # Real app footage: an add-on may ask for clips of the real app (clips(v, C) -> {name: {"scene": ..., ...}}).
    # Each one is recorded from the app copy (maker/v2/app_rec) and handed to format.js as D.clips[name].
    if m is not None and hasattr(m, "clips"):
        d["clips"] = app_clips(m.clips(v, __import__("content")) or {}, os.path.join(os.path.dirname(os.path.abspath(voice_dir)), "clips"))
    return d


def app_clips(wanted, work):
    """{name: {"scene": s, **params}} -> {name: {"dir", "n", "fps", "dur", "moments", "wav"}} (frames 810x1440 jpg)."""
    import glob, sys
    sys.path.insert(0, os.path.join(HERE, "app_rec"))
    import record as REC
    out = {}
    for name, spec in wanted.items():
        spec = dict(spec); scene = spec.pop("scene")
        os.makedirs(work, exist_ok=True)
        mp4 = os.path.join(work, f"{name}.mp4")
        meta = REC.record(scene, mp4, **{k: str(v) for k, v in spec.items()})
        fdir = os.path.join(work, name); os.makedirs(fdir, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", "scale=810:1440:flags=lanczos", "-q:v", "2",
                        os.path.join(fdir, "%04d.jpg")], check=True)
        wav = os.path.join(work, f"{name}.wav")
        has_audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", mp4],
                                   capture_output=True, text=True).stdout.strip()
        if has_audio:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vn", "-ac", "1", "-ar", "24000", wav], check=True)
        out[name] = {"dir": os.path.abspath(fdir), "n": len(glob.glob(os.path.join(fdir, "*.jpg"))), "fps": 30,
                     "dur": meta["duration"], "moments": meta["moments"], "wav": os.path.abspath(wav) if has_audio else ""}
    return out
