"""Narration: ONE English narrator voice for every video – voice C – plus the app's native
Japanese recordings, plus a small fixed cast of character voices for people talking inside a video
(skits, dialogues; see CAST – voice C is never replaced). Voice C = Chatterbox-Turbo copying a fixed 10-second sample (made once with
Kokoro af_heart). There is no other voice and no fallback: if voice C can't run, no videos are
made that day (the run turns red and GitHub emails the owner) – never a different voice.
Everything is mono float32 at 24 kHz. join() returns a Narr with the exact script."""
import hashlib, json, os, subprocess, sys, wave
from functools import lru_cache
import numpy as np
import kokoro_say
from dataclasses import dataclass

SR = 24000
APP = os.environ.get("APP_DIR", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))


@dataclass
class Narr:
    """Narration audio plus the exact script that produced it."""
    audio: object
    script: str = ""
    english: str = ""

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = "af_heart"            # only used to make the fixed sample that voice C copies
SPEED = 1.1
CACHE = os.environ.get("TTS_CACHE", os.path.join(HERE, "..", "work", "tts_cache"))
os.makedirs(CACHE, exist_ok=True)
USED_PROVIDERS = set()        # which audio sources a video used (for caption credits)
REF_TEXT = ("Hi! I'm learning Japanese every single day, and honestly, it's so much fun. "
            "Today we're looking at two kanji that almost everyone confuses. Let's see if you can spot the difference.")
_worker = None


class VoiceError(RuntimeError):
    """Voice C can't run. The daily run stops: better no videos than a different voice."""


_error = None


def configure(speed=1.1):
    global SPEED
    SPEED = float(speed)


def voice_label():
    return "voice C"


def _read_wav(path):
    with wave.open(path) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def _decode(path, tempo=1.0):
    """Any audio file -> mono float32 at SR (optionally sped up/slowed down)."""
    af = ["-af", f"atempo={tempo:.3f}"] if abs(tempo - 1) > 0.01 else []
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, *af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def _trim(a):
    nz = np.nonzero(np.abs(a) > 0.01)[0]
    return a[max(0, nz[0] - int(0.02 * SR)): nz[-1] + int(0.05 * SR)] if len(nz) else a


def _read_msg():
    """Next protocol message from the worker (skips any stray non-JSON line)."""
    for _ in range(200):
        line = _worker.stdout.readline()
        if not line: return {}
        line = line.strip()
        if line.startswith("{"):
            try: return json.loads(line)
            except ValueError: pass
    return {}


def _start_worker():
    """Start the voice C worker once. Raises VoiceError if it can't (tried only once per run)."""
    global _worker, _error
    if _worker is not None: return
    if _error: raise VoiceError(_error)
    py = os.environ.get("CHATTERBOX_PY")
    try:
        if not py or not os.path.exists(py): raise RuntimeError("the voice C environment is missing (CHATTERBOX_PY)")
        _worker = subprocess.Popen([py, os.path.join(HERE, "tts_worker.py")], stdin=subprocess.PIPE,
                                   stdout=subprocess.PIPE, text=True, bufsize=1)
        msg = _read_msg()
        if not msg.get("ready"): raise RuntimeError(msg.get("error", "worker did not start"))
    except Exception as ex:
        _worker, _error = None, f"Voice C could not start: {ex}"
        raise VoiceError(_error)


# Character voices (skits, dialogues): people talking INSIDE a video. Voice C stays the narrator of every
# video and is never replaced; a character voice is used only for a line tagged with its name, e.g.
# "[jake] Wait, you remembered all of them?". Each one is Chatterbox-Turbo copying its own fixed sample,
# made once with a different Kokoro voice, so every character always sounds the same.
CAST = {
    "jake":  {"kokoro": "am_michael", "who": "young man, US, relaxed"},
    "leo":   {"kokoro": "am_puck",    "who": "young man, US, playful"},
    "sofia": {"kokoro": "af_nicole",  "who": "young woman, US, soft and quiet"},
}
CAST_REF_TEXT = ("Okay, so you know how I always forget stuff? Like, completely. "
                 "I'd learn something on Monday and by Friday it's just gone. Honestly, it drove me crazy.")
_TAG = __import__("re").compile(r"^\s*\[([a-z]+)\]\s*")


def split_voice(text):
    """'[jake] Hi there' -> ('jake', 'Hi there'); untagged lines are voice C: ('C', text). A tag that is not in CAST
    (a removed voice) is dropped and the line is spoken by voice C – never read out as "[name]"."""
    m = _TAG.match(text or "")
    if m and m.group(1) in CAST: return m.group(1), text[m.end():]
    if m: return "C", text[m.end():]           # a tag for a voice that no longer exists
    return "C", text


def _reference(voice="C"):
    if voice == "C":
        path = os.path.join(CACHE, f"ref_{VOICE}.wav")
        if not os.path.exists(path):
            kokoro_say.say(REF_TEXT, path, VOICE, 1.1)
        return path
    k = CAST[voice]["kokoro"]
    path = os.path.join(CACHE, f"ref_cast_{k}.wav")
    if not os.path.exists(path):
        kokoro_say.say(CAST_REF_TEXT, path, k, 1.05)
    return path


def _chatterbox(text, path, voice="C"):
    for attempt in range(2):
        seed = int(hashlib.sha1(text.encode()).hexdigest()[:6], 16) + attempt
        _worker.stdin.write(json.dumps({"text": text, "out": path, "ref": _reference(voice), "seed": seed}) + "\n")
        _worker.stdin.flush()
        res = _read_msg() or {"ok": False, "error": "worker died"}
        if res.get("ok"): return
    raise RuntimeError(f"voice {voice} failed on the line '{text}': {res.get('error')}")


def say(text):
    """English line: voice C (the narrator), or a cast voice when the line starts with its tag ("[jake] ...")."""
    voice, text = split_voice(text)
    h = hashlib.sha1(text.encode()).hexdigest()[:16]
    if voice == "C":
        path = os.path.join(CACHE, f"cb_{VOICE}_{h}.wav")
    else:
        path = os.path.join(CACHE, f"cb_cast_{CAST[voice]['kokoro']}_{h}.wav")
    if not os.path.exists(path):
        _start_worker()
        _chatterbox(text, path, voice)
    return _trim(_decode(path, tempo=SPEED / 1.1))


@lru_cache(maxsize=1)
def content():
    return {x["kanji"]: x for x in json.load(open(os.path.join(APP, "assets/content/kanji_content.json")))}


def jp(kanji):
    """The app's own native recording of a kanji's lesson word."""
    e = content()[kanji]
    USED_PROVIDERS.add(e.get("anchor_audio_provider", ""))
    f = os.path.join(APP, "assets/audio", e["anchor_audio_file"])
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    if not len(a):
        raise RuntimeError(f"audio clip missing for {kanji}: {f}")
    nz = np.nonzero(np.abs(a) > 0.01)[0]
    if len(nz): a = a[max(0, nz[0] - 200): nz[-1] + 400]
    return a / (np.abs(a).max() or 1) * 0.85


def pause(sec):
    return np.zeros(int(sec * SR), np.float32)


def join(*parts):
    """Strings are spoken, ('jp', 'X') plays the native clip of X, numbers are pauses."""
    out, script, english = [], [], []
    for p in parts:
        if isinstance(p, str):
            if not p.strip(): continue
            a = say(p); a = a / (np.abs(a).max() or 1) * 0.85
            script.append(p); english.append(p)
        elif isinstance(p, tuple):
            a = jp(p[1])
            e = content()[p[1]]
            script.append(f"[JP {e['anchor_word']} {e['anchor_reading']}]")
        else:
            a = pause(p)
        out.append(a.astype(np.float32))
    audio = np.concatenate(out) if out else pause(0)
    return Narr(audio, " ".join(script), " ".join(english))


ENDINGS = {
    "follow": "Follow for a daily kanji.",
    "learn": "Learn more in I Love Kanji. Link in bio.",
    "promo": "I Love Kanji. Try it free for 7 days on Google Play.",
}


def outro(ending):
    return join(ENDINGS[ending])
