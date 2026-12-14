"""Makes one short sample of every voice (voice C + the character cast), all saying the same sentence,
so the owner can listen and choose. Output: OUT_DIR/<voice>.mp3. Run by .github/workflows/voice-samples.yml."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "apps", "ilovekanji", "maker"))
import numpy as np
from scipy.io import wavfile
import narrate

OUT = os.environ.get("OUT_DIR", "voice-samples")
os.makedirs(OUT, exist_ok=True)
LINE = "Wait, this one is crazy. Only one percent of people get this right on the first try. Watch this."
narrate.configure(1.1)
for name in ["C"] + list(narrate.CAST):
    text = LINE if name == "C" else f"[{name}] {LINE}"
    a = narrate.say(text)
    wav = os.path.join(OUT, f"{name}.wav")
    wavfile.write(wav, narrate.SR, np.asarray(a, dtype=np.float32))
    label = "voice C (narrator)" if name == "C" else f"{name} – {narrate.CAST[name]['who']} ({narrate.CAST[name]['kokoro']})"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-b:a", "128k", os.path.join(OUT, f"{name}.mp3")], check=True)
    os.remove(wav)
    print("made", label, flush=True)
