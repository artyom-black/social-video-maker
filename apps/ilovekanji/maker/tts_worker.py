"""Chatterbox-Turbo voice worker. Runs in its own Python environment (torch etc.) and
copies the narrator voice from a short reference clip made with Kokoro (settings 'voice').

Protocol (one JSON object per line):
  stdin : {"text": "...", "out": "/path.wav", "ref": "/ref.wav", "seed": 123}
  stdout: {"ok": true, "out": "...", "sr": 24000}   or   {"ok": false, "error": "..."}
The first stdout line is {"ready": true} once the model is loaded."""
import json, os, sys, traceback, wave
np = None

# The protocol uses the real stdout. Everything the libraries print (also from C code)
# is sent to stderr, so it can never break the protocol.
_proto = os.fdopen(os.dup(1), "w", buffering=1)
os.dup2(2, 1)
sys.stdout = sys.stderr


def send(obj):
    _proto.write(json.dumps(obj) + "\n")
    _proto.flush()


def main():
    global np
    import torch
    import numpy as np
    from huggingface_hub import snapshot_download
    from chatterbox.tts_turbo import ChatterboxTurboTTS
    torch.set_num_threads(max(1, torch.get_num_threads()))
    path = snapshot_download(repo_id="ResembleAI/chatterbox-turbo", token=None)
    model = ChatterboxTurboTTS.from_local(path, device="cpu")
    send({"ready": True})
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            req = json.loads(line)
            torch.manual_seed(int(req.get("seed", 0)))
            wav = model.generate(req["text"], audio_prompt_path=req["ref"])
            a = wav.detach().cpu().numpy().reshape(-1)
            a = np.clip(a / max(1e-6, float(np.abs(a).max())) * 0.9, -1, 1)
            with wave.open(req["out"], "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(int(model.sr))
                w.writeframes((a * 32767).astype(np.int16).tobytes())
            send({"ok": True, "out": req["out"], "sr": model.sr})
        except Exception as ex:
            send({"ok": False, "error": f"{type(ex).__name__}: {ex}", "trace": traceback.format_exc()[-600:]})


if __name__ == "__main__":
    try:
        main()
    except Exception as ex:
        send({"ready": False, "error": f"{type(ex).__name__}: {ex}", "trace": traceback.format_exc()[-800:]})
