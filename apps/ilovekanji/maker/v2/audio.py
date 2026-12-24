"""Sound design v2: layered stereo effects with reverb, voice C narration, native word audio,
music muffled before the drop and opening up on it, ducked under the voice (sidechain)."""
import json, sys, wave, subprocess, os
import numpy as np

SR = 44100
ENGINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "engine")
rng = np.random.default_rng(11)


def decode(path, sr=SR):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def tt(d): return np.arange(int(d * SR)) / SR


def bandnoise(n, lo, hi):
    F = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); F[(f < lo) | (f > hi)] = 0
    s = np.fft.irfft(F, n); return s / (np.abs(s).max() + 1e-9)


def sweep(n, f0, f1, q=.45):
    out = np.zeros(n); seg = 40
    for k in range(seg):
        a, b = k * n // seg, (k + 1) * n // seg; c = f0 * (f1 / f0) ** (k / seg); m = b - a
        out[a:b] = bandnoise(m + 2048, c * (1 - q), c * (1 + q))[1024:1024 + m]
    return out


def ir(dur=1.2, decay=3.2, seed=0):
    r = np.random.default_rng(seed); x = tt(dur); h = r.standard_normal(len(x)) * np.exp(-x * decay)
    F = np.fft.rfft(h); f = np.fft.rfftfreq(len(h), 1 / SR); F *= 1 / (1 + (f / 5000) ** 2); h = np.fft.irfft(F, len(h))
    return h / np.sqrt((h ** 2).sum())


IRL, IRR = ir(seed=1), ir(seed=2)


def stereo(m, pan=0.0, wet=.18, width=1.0):
    L = m * np.sqrt((1 - pan) / 2) * 1.414; R = m * np.sqrt((1 + pan) / 2) * 1.414
    n = len(m) + len(IRL)
    def conv(x, h): return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)
    L2 = np.pad(L, (0, len(IRL))) * (1 - wet) + conv(m, IRL) * wet * width
    R2 = np.pad(R, (0, len(IRL))) * (1 - wet) + conv(m, IRR) * wet * width
    return np.stack([L2, R2], 1)


def kick(d=.45, f0=150, f1=48):
    x = tt(d); ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-x * 28)) / SR
    return np.sin(ph) * np.exp(-x * 7.5) + bandnoise(len(x), 2000, 8000) * np.exp(-x * 160) * .25


def clap(d=.35):
    x = tt(d); e = sum(np.exp(-np.maximum(0, x - o) * 60) * (x >= o) for o in (0, .011, .022)) / 3 + np.exp(-np.maximum(0, x - .03) * 18) * (x >= .03) * .6
    return bandnoise(len(x), 900, 5000) * e


def sfx(kind, **kw):
    if kind == "hit":                       # punchy: kick + clap + short sub tail
        s = kw.get("str", 1); k = kick(.7); c = clap(.4); m = np.zeros(len(k)); m[:len(k)] += k * 1.0; m[:len(c)] += c * .55
        x = tt(.7); m += np.sin(2 * np.pi * 50 * x) * np.exp(-x * 4) * .35
        return stereo(m * min(1.1, .55 + .45 * s), 0, wet=.12)
    if kind == "hitsmall":
        k = kick(.4, 130, 55); c = clap(.3); m = np.zeros(len(k)); m += k * .8; m[:len(c)] += c * .35
        return stereo(m * .7, 0, wet=.1)
    if kind == "tick":                      # crisp click
        x = tt(.05); m = bandnoise(len(x), 3000, 12000) * np.exp(-x * 220) * .6 + np.sin(2 * np.pi * 1900 * x) * np.exp(-x * 120) * .25
        return stereo(m * .55, 0, wet=.06)
    if kind == "whoosh":
        x = tt(.32); d = kw.get("dir", 1); m = sweep(len(x), 400, 3500, .5) * np.sin(np.pi * x / x[-1]) ** 2 * .32
        L = m * np.linspace(1 if d > 0 else .4, .4 if d > 0 else 1, len(m)); R = m * np.linspace(.4 if d > 0 else 1, 1 if d > 0 else .4, len(m))
        return np.vstack([np.stack([L, R], 1), np.zeros((len(IRL), 2))])
    if kind == "swish":
        x = tt(.2); m = sweep(len(x), 1500, 6000) * np.sin(np.pi * x / x[-1]) ** 2 * .2; return stereo(m, 0, wet=.1)
    if kind == "riser":
        d = max(.3, kw.get("dur", 1.0)); x = tt(d); m = sweep(len(x), 400, 6000, .3) * (x / d) ** 2.5 * .3
        return stereo(m, 0, wet=.15)
    if kind == "correct":                   # marimba two-note
        x = tt(.8); mar = lambda f: (np.sin(2 * np.pi * f * x) + .25 * np.sin(2 * np.pi * f * 4 * x) * np.exp(-x * 30)) * np.exp(-x * 7)
        m = mar(784) * .5; m2 = mar(1175)[:-int(.1 * SR)]; m[int(.1 * SR):] += m2 * .55
        return stereo(m * .6, 0, wet=.15)
    if kind == "flip":
        x = tt(.25); m = bandnoise(len(x), 800, 7000) * (np.exp(-((x - .05) / .02) ** 2) + .8 * np.exp(-((x - .16) / .025) ** 2)); return stereo(m * .45, 0, wet=.1)
    if kind == "brush":
        d = kw.get("dur", .4); x = tt(d); m = bandnoise(len(x), 700, 6000) * np.sin(np.pi * x / d) ** .6 * (.55 + .45 * rng.random(len(x)))
        return stereo(m * .16, 0, wet=.06)
    if kind == "stamp":
        k = kick(.5, 120, 60); x = tt(.5); m = k * .8 + bandnoise(len(x), 150, 2500) * np.exp(-x * 30) * .5
        return stereo(m * .8, 0, wet=.08)
    if kind == "pop":                       # soft thump + tiny click for words landing (no 'bloop')
        x = tt(.18); m = np.sin(2 * np.pi * (95 + 60 * np.exp(-x * 40)) * x) * np.exp(-x * 22) * .7 + bandnoise(len(x), 4000, 11000) * np.exp(-x * 260) * .18
        return stereo(m * .45, 0, wet=.06)
    if kind == "stroke":                    # felt-tip swipe
        x = tt(.16); m = sweep(len(x), 2500, 7000, .5) * np.sin(np.pi * x / x[-1]) * .12; return stereo(m, 0, wet=.05)
    if kind == "drop":                      # reverse-cymbal swell into the hit
        x = tt(.5); m = bandnoise(len(x), 4000, 14000) * (x / x[-1]) ** 3 * .25
        st = stereo(m, 0, wet=.2); return st
    if kind == "boing":                     # cartoon spring
        x = tt(.45); f = 220 + 160 * np.exp(-x * 6) * np.sin(2 * np.pi * 9 * x); ph = 2 * np.pi * np.cumsum(f) / SR
        m = np.sin(ph) * np.exp(-x * 6) * .5; return stereo(m * .6, 0, wet=.1)
    if kind == "poof":                      # puff of smoke
        x = tt(.55); m = bandnoise(len(x), 200, 3000) * np.exp(-x * 7) * .7 + np.sin(2 * np.pi * 70 * x) * np.exp(-x * 12) * .5
        return stereo(m * .7, 0, wet=.2)
    if kind == "blip":                      # speech bubble pops up
        x = tt(.12); f = 600 + 900 * x / x[-1]; m = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 25) * .35
        return stereo(m * .6, 0, wet=.08)
    if kind == "shutter":                   # phone camera: two quick mechanical clicks (photo snapped)
        x = tt(.16); m = (bandnoise(len(x), 1500, 9000) * (np.exp(-((x - .01) / .006) ** 2) + .7 * np.exp(-((x - .07) / .008) ** 2))
                          + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 60) * .25)
        return stereo(m * .6, 0, wet=.05)
    if kind == "error":                     # desktop error chime: two falling soft square-ish notes
        x = tt(.5); tone = lambda f: np.tanh(3 * np.sin(2 * np.pi * f * x)) * np.exp(-x * 9)
        m = tone(523) * .3; m2 = tone(392)[:-int(.12 * SR)]; m[int(.12 * SR):] += m2 * .32
        return stereo(m * .55, 0, wet=.12)
    if kind == "glitch":                    # short digital stutter (buzz + noise bursts)
        x = tt(.3); gate = (np.sin(2 * np.pi * 28 * x) > 0).astype(float)
        m = (np.sign(np.sin(2 * np.pi * 110 * x)) * .25 + bandnoise(len(x), 2000, 9000) * .5) * gate * np.exp(-x * 6)
        return stereo(m * .35, 0, wet=.05)
    if kind == "scratch":                   # record scratch (freeze frame): a vinyl scratch, back and forth, with crackle
        x = tt(.42); sp = np.where(x < .17, 1 - x / .17 * 1.6, -.6 + (x - .17) / .25 * 1.0)
        ph = 2 * np.pi * np.cumsum(330 * (1 + 1.4 * sp)) / SR
        m = (np.sign(np.sin(ph)) * .18 + np.sin(ph * 1.5) * .25) * bandnoise(len(x), 400, 5000) * 3 * np.exp(-x * 3)
        m += bandnoise(len(x), 2000, 9000) * (rng.random(len(x)) > .995) * .8
        return stereo(np.tanh(m * 1.4) * .5, 0, wet=.05)
    if kind == "success":                   # level-complete: three rising notes
        x = tt(.9); note = lambda f: np.sin(2 * np.pi * f * x) * np.exp(-x * 6)
        m = note(659) * .35; m[int(.1 * SR):] += note(784)[:-int(.1 * SR)] * .35; m[int(.2 * SR):] += note(1047)[:-int(.2 * SR)] * .4
        return stereo(m * .6, 0, wet=.2)
    return None


def _kweight(x, sr):
    """ITU-R BS.1770 K-weighting (the filter behind LUFS): a high shelf (+4 dB above ~1.5 kHz) and a 38 Hz high-pass."""
    import scipy.signal as S
    f0, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = np.tan(np.pi * f0 / sr); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416; a0 = 1 + K / Q + K * K
    b1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
    a1 = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
    f0, Q = 38.13547087602444, 0.5003270373238773; K = np.tan(np.pi * f0 / sr)
    b2 = [1, -2, 1]; a2 = [1, 2 * (K * K - 1) / (1 + K / Q + K * K), (1 - K / Q + K * K) / (1 + K / Q + K * K)]
    return S.lfilter(b2, a2, S.lfilter(b1, a1, x, axis=0), axis=0)


def lufs(x, sr=None):
    """Gated loudness in LUFS of a mono (N,) or stereo (N,2) signal (BS.1770: 400 ms blocks, -70 LUFS + relative -10 LU gate).
    Loudness, not percent: two songs at '20 %' can sound very different; at the same LUFS they sound equally loud."""
    sr = sr or SR
    x = np.asarray(x, np.float64)
    if x.ndim == 1: x = x[:, None]
    y = _kweight(x, sr); n = int(.4 * sr); hop = int(.1 * sr)
    if len(y) < n: return -70.0
    ms = np.array([np.mean(y[i:i + n] ** 2, axis=0).sum() for i in range(0, len(y) - n, hop)])
    lk = -0.691 + 10 * np.log10(ms + 1e-12)
    g = ms[lk > -70]
    if not len(g): return -70.0
    rel = -0.691 + 10 * np.log10(g.mean()) - 10
    g = ms[(lk > -70) & (lk > rel)]
    return float(-0.691 + 10 * np.log10(g.mean())) if len(g) else -70.0


def place(buf, s, t):
    i = int(t * SR)
    if i < 0: s = s[-i:]; i = 0
    n = min(len(s), len(buf) - i)
    if n > 0: buf[i:i + n] += s[:n]


def mix(E, D, out_wav):
    dur = E["dur"]; drop = E.get("drop") or 0
    N = int((dur + 1) * SR)
    fx = np.zeros((N, 2)); vox = np.zeros(N)
    for e in E["events"]:
        if e["type"] == "voice":
            v = decode(os.path.join(D["voice_dir"], e["id"] + ".wav")); place(vox, v * .95, e["t"])
        elif e["type"] == "native":
            v = decode(D["audio"]); v = v / (np.abs(v).max() + 1e-9) * .9; place(vox, v, e["t"])
        elif e["type"] == "clip":           # real app footage: the app's own sounds (taps, answers, native words)
            c = (D.get("clips") or {}).get(e["name"], {})
            if c.get("wav"):
                v = decode(c["wav"]); v = v[int(max(0, e.get("from", 0)) * SR):] * e.get("gain", 0.9)
                if e.get("dur"):              # the video cuts away: the clip's sound stops there (short fade)
                    v = v[:int(e["dur"] * SR)].copy(); f = min(len(v), int(.08 * SR))
                    if f: v[-f:] *= np.linspace(1, 0, f)
                place(fx, np.stack([v, v], 1), e["t"])
        elif e["type"] == "file":           # the app's own sound files (fire whoosh, streak chime)
            v = decode(os.path.join(ENGINE, e["path"])) * e.get("gain", 1.0); place(fx, np.stack([v, v], 1), e["t"])
        else:
            s = sfx(e["type"], **{k: v for k, v in e.items() if k not in ("t", "type")})
            if s is not None: place(fx, s, e["t"] - (0.5 if e["type"] == "drop" else 0))
    d = os.path.dirname(os.path.abspath(out_wav)); base = os.path.basename(out_wav)
    mp = os.path.join(d, base + ".mus.wav")
    # Sound is part of the edit (owner 2026-12-13): if the song has a real drop, start it so the drop lands exactly on the
    # video's payoff (drop = the moment the app appears); just before it the music dips (a breath of tension).
    start = D["music_start"]
    sd = D.get("music_drop")
    if sd and drop > 1 and sd - drop >= 0: start = sd - drop
    rng = D.get("music_range")              # the owner's part of the song (music.json): never play outside it
    if rng:
        a, b = rng
        start = min(max(start, a), max(a, b - dur))
    E["music_start_used"] = round(float(start), 3)
    dip = f"*if(between(t,{max(0, drop - .5):.3f},{drop - .02:.3f}),0.25,1)" if drop > 1 else ""
    fc = (f"[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,afade=t=in:d=0.08,afade=t=out:st={dur - 1.0:.2f}:d=1.0,asplit=2[m1][m2];"
          f"[m1]lowpass=f=1300,volume='if(lt(t,{drop:.3f}),1.0,0){dip}':eval=frame[lp];[m2]volume='if(lt(t,{drop:.3f}),0,1.0)':eval=frame[full];"
          f"[lp][full]amix=inputs=2:normalize=0[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", D["music"], "-filter_complex", fc, "-map", "[a]", "-ar", str(SR), "-ac", "2", mp], check=True)
    with wave.open(mp) as w: mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, 2) / 32768
    mus = np.vstack([mus, np.zeros((max(0, N - len(mus)), 2))])[:N]
    # ducking from the known voice lines: fade down BEFORE each line, hold 30 %, glide back up after
    wins = []
    for e in E["events"]:
        if e["type"] == "voice": wins.append((e["t"], e["t"] + len(decode(os.path.join(D["voice_dir"], e["id"] + ".wav"))) / SR))
        elif e["type"] == "native": wins.append((e["t"], e["t"] + D["native_dur"]))
    tt_ = np.arange(N) / SR; gain = np.ones(N)
    PRE, POST, LOW = .35, .8, .30
    for a0, a1 in wins:
        g = np.ones(N)
        m = (tt_ >= a0 - PRE) & (tt_ < a0); g[m] = 1 - (1 - LOW) * (0.5 - 0.5 * np.cos(np.pi * (tt_[m] - (a0 - PRE)) / PRE))
        m = (tt_ >= a0) & (tt_ <= a1); g[m] = LOW
        m = (tt_ > a1) & (tt_ < a1 + POST); g[m] = LOW + (1 - LOW) * (0.5 - 0.5 * np.cos(np.pi * (tt_[m] - a1) / POST))
        gain = np.minimum(gain, g)
    # LOUDNESS MATCHING (owner 2026-12-13): every song is measured in LUFS and set relative to the voice, so a loud master
    # and a quiet master end up equally comfortable. Voice -16 LUFS; music 10 dB under it when nobody talks and ~18 dB
    # under it while someone talks (the duck). music.json may nudge one song ("gain_db", -6..+6).
    VOICE_LUFS, MUSIC_OPEN, MUSIC_UNDER = -16.0, -10.0, -18.0
    v = np.tanh(vox * 1.6) / np.tanh(1.6)                    # voice: gentle compression feel via soft clip, centred
    lv = lufs(v) if np.any(np.abs(v) > 1e-4) else -70.0
    if lv > -60: v = v * 10 ** ((VOICE_LUFS - lv) / 20)
    lm = lufs(mus)
    nudge = float(D.get("music_gain_db") or 0)
    if lm > -60: mus = mus * 10 ** ((VOICE_LUFS + MUSIC_OPEN + nudge - lm) / 20)
    LOW = 10 ** ((MUSIC_UNDER - MUSIC_OPEN) / 20)
    gain = 1 - (1 - gain) / (1 - .30) * (1 - LOW)            # the duck curve above, rescaled to the new depth
    mus = mus * gain[:, None]
    fx = fx * 10 ** (-4 / 20)                                 # effects sit a bit under the voice
    mix = mus + fx + np.stack([v, v], 1)
    # voice vs music while talking (the check "voice drowned by the music" reads this)
    talk = np.zeros(N, bool)
    for a0, a1 in wins: talk[int(a0 * SR):int(a1 * SR)] = True
    if talk.sum() > SR * .5 and lv > -50:      # (a silent stand-in voice in local tests is not checked)
        E["voice_over_music_db"] = round(lufs(v[talk]) - lufs(mus[talk]), 1)
    peak = np.abs(mix).max(); mix = mix / max(1.0, peak / .97)
    with wave.open(out_wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix[:int(dur * SR)], -1, 1) * 32767).astype(np.int16).tobytes())


