"""Minimal Kokoro TTS: text -> wav, using Piper's bundled espeak-ng for phonemes."""
import json, os, re, subprocess, sys, wave
import numpy as np, onnxruntime as ort
T = os.path.dirname(os.path.abspath(__file__))
HERE = os.path.dirname(os.path.abspath(__file__))
T = os.environ.get("TTS_DIR", T)
VOCAB = json.load(open(os.path.join(HERE, "kokoro_config.json")))["vocab"]
_sess = None; _voices = None

def phonemes(text):
    env = dict(os.environ, LD_LIBRARY_PATH=os.path.join(T, "piper"))
    out = subprocess.run([os.path.join(T, "piper/espeak-ng"), f"--path={os.path.join(T, 'piper')}",
                          "-q", "--ipa", "-v", "en-us", text], capture_output=True, text=True, env=env).stdout
    ph = " ".join(line.strip() for line in out.splitlines() if line.strip())
    # keep sentence punctuation from the text so the voice pauses naturally
    ph = ph.replace("_", "")
    return "".join(c for c in ph if c in VOCAB)

def say(text, out_wav, voice="af_heart", speed=1.0):
    global _sess, _voices
    if _sess is None:
        _sess = ort.InferenceSession(os.path.join(T, "kokoro-v1.0.int8.onnx"))
        _voices = np.load(os.path.join(T, "voices-v1.0.bin"))
    parts = [p.strip() for p in re.split(r"(?<=[.!?])\s+", text) if p.strip()]
    audio = []
    names = [i.name for i in _sess.get_inputs()]
    tok_name = "tokens" if "tokens" in names else "input_ids"
    for p in parts:
        ph = phonemes(p)
        if p[-1] in ".!?": ph = ph + p[-1]
        toks = [VOCAB[c] for c in ph if c in VOCAB]
        style = _voices[voice][min(len(toks), len(_voices[voice])) - 1]
        out = _sess.run(None, {tok_name: np.array([[0, *toks, 0]], dtype=np.int64),
                               "style": np.asarray(style, dtype=np.float32),
                               "speed": np.array([speed], dtype=np.float32)})[0].ravel()
        audio.append(out); audio.append(np.zeros(int(24000 * 0.18), dtype=np.float32))
    a = np.concatenate(audio)
    a = np.clip(a / max(1e-6, np.abs(a).max()) * 0.9, -1, 1)
    with wave.open(out_wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000)
        w.writeframes((a * 32767).astype(np.int16).tobytes())
    return len(a) / 24000

if __name__ == "__main__":
    print(say(sys.argv[1], sys.argv[2], *(sys.argv[3:4] or [])))
