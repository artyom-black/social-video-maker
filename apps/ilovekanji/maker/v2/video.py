"""One v2 video, end to end: voice lines -> engine DATA -> frames (headless Chromium) -> sound mix -> mp4.

While the frames are rendered, two checks run on the same frames:
  * safe zone: every visible text block stays inside TikTok/Reels' safe area (x 150..930, y 240..1440)
  * pacing: something visibly changes at least every 2 seconds
A video that fails a check is not published."""
import json, os, subprocess, wave
import numpy as np
from io import BytesIO
from PIL import Image
import content as C
import audio

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(HERE, "engine", "engine.html")
FPS = 30
SAFE_JS = """() => { const out = [];
  document.querySelectorAll('.slam .in, .cap, .pill, .txt').forEach(e => {
    const host = e.classList.contains('in') ? e.parentElement : e;
    if (getComputedStyle(host).visibility === 'hidden' || +getComputedStyle(host).opacity < .5) return;
    if (host.closest('.phone')) return;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    if (r.left < 146 || r.right > 934 || r.top < 236 || r.bottom > 1444)
      out.push((e.innerText || '').slice(0, 30).replace(/\\n/g, ' ')); });
  return out; }"""


# Text over the real app (owner, 2026-12-06/07): no caption / headline may cover the app or come closer than 24 px.
OVER_JS = """() => { const vis = e => { const h = e.closest('.it') || e; const cs = getComputedStyle(h);
    return cs.visibility !== 'hidden' && +cs.opacity >= .5; };
  const phones = [...document.querySelectorAll('.phone')].filter(p => vis(p)).map(p => p.getBoundingClientRect()).filter(r => r.width > 60 && r.width < 1000);
  const out = [];
  document.querySelectorAll('.slam .in, .cap, .txt').forEach(e => {
    if (e.closest('.phone') || !vis(e)) return;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    for (const p of phones) { const G = 24;     // text must stay at least 24 px away from the app (owner: not even close)
      const w = Math.min(r.right, p.right + G) - Math.max(r.left, p.left - G), h = Math.min(r.bottom, p.bottom + G) - Math.max(r.top, p.top - G);
      if (w > 0 && h > 0) { out.push((e.innerText || '').slice(0, 30).replace(/\\n/g, ' ')); break; } } });
  return out; }"""


# Overlap (owner, 2026-12-13): no text may cover other text, and no text may cover the main picture (elements marked
# class "hero" – the kanji, the character, the scene's subject). Nested elements (a word inside its line) don't count.
OVERLAP_JS = """() => { const vis = e => { let h = e; while (h && h !== document.body) { const cs = getComputedStyle(h);
      if (cs.visibility === 'hidden' || +cs.opacity < .5 || cs.display === 'none') return false; h = h.parentElement; } return true; };
  const texts = [...document.querySelectorAll('.slam .in, .cap, .pill, .txt')].filter(e => !e.parentElement.closest('.cap, .pill, .txt') && vis(e))
    .map(e => ({ e, r: e.getBoundingClientRect() })).filter(o => o.r.width > 4 && o.r.height > 4);
  const heroes = [...document.querySelectorAll('.hero')].filter(vis).map(e => ({ e, r: e.getBoundingClientRect() })).filter(o => o.r.width > 4);
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const name = e => (e.innerText || '').slice(0, 24).replace(/\\n/g, ' ');
  const out = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const ar = inter(a.r, b.r), small = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
    if (ar > small * .08) out.push(`'${name(a.e)}' over '${name(b.e)}'`); }
  for (const t of texts) for (const h of heroes) { if (h.e.contains(t.e) || t.e.contains(h.e)) continue;
    const ar = inter(t.r, h.r); if (ar > t.r.width * t.r.height * .25) out.push(`'${name(t.e)}' over the main picture`); }
  return out; }"""


def write_voice(lines, voice_dir, say):
    """say(text) -> mono float32 at 24 kHz (narrate.say: voice C, cached)."""
    os.makedirs(voice_dir, exist_ok=True)
    for i, text in lines.items():
        a = say(text); a = np.clip(a / max(1e-6, float(np.abs(a).max())) * 0.92, -1, 1)
        with wave.open(os.path.join(voice_dir, i + ".wav"), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((a * 32767).astype(np.int16).tobytes())


def render(D, out_mp4, work, cover_jpg=None, cover_t=1.2):
    from playwright.sync_api import sync_playwright
    os.makedirs(work, exist_ok=True)
    report = {"safe_zone": [], "over_app": [], "overlap": [], "still": [], "errors": [], "first_frame_text": False}
    raw = os.path.join(work, "frames.mp4")
    import extras
    js = extras.js_for(D["format"])
    if D.get("video_js"):          # a video Claude wrote from scratch: its own code instead of a format
        code = open(D["video_js"], encoding="utf-8").read()
        js = f"try {{ (0, eval)({json.dumps(code)}); }} catch (e) {{ console.error('video.js: ' + e); }}\n"
    open(os.path.join(HERE, "engine", "extra.js"), "w", encoding="utf-8").write(js)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--allow-file-access-from-files", "--disable-web-security"])
        pg = b.new_page(viewport={"width": 1080, "height": 1920})
        pg.on("pageerror", lambda e: report["errors"].append(str(e)))
        pg.add_init_script("window.DATA=" + json.dumps(D, ensure_ascii=False))
        pg.goto("file://" + ENGINE)
        pg.on("console", lambda m: report["errors"].append(m.text) if m.type == "error" and "extra.js" not in m.text else None)
        try:
            pg.wait_for_function("window.ready===true", timeout=60000)
        except Exception:
            raise RuntimeError("the video page never got ready: " + "; ".join(report["errors"][:3] or ["no error message"]))
        pg.wait_for_timeout(400)
        dur = pg.evaluate("window.DUR"); E = {"dur": dur, "drop": pg.evaluate("window.DROP"), "events": pg.evaluate("window.EVENTS")}
        cuts = pg.evaluate("window.CUTS || []")
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                                "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-maxrate", "14M", "-bufsize", "28M", "-pix_fmt", "yuv420p", raw],
                               stdin=subprocess.PIPE)
        small, bad, over, ovl = [], {}, {}, {}
        n = int(dur * FPS)
        for i in range(n):
            t = i / FPS
            pg.evaluate(f"seek({t})")
            jpg = pg.screenshot(type="jpeg", quality=96)
            enc.stdin.write(jpg)
            if i % 3 == 0:
                small.append(np.asarray(Image.open(BytesIO(jpg)).convert("L").resize((108, 192)), np.float32))
            if i == 0:     # the hook must already be on screen in the very first frame (people decide in half a second)
                report["first_frame_text"] = pg.evaluate("""() => [...document.querySelectorAll('.slam, .cap, .pill, .txt')].some(e =>
                  getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .5 && (e.innerText || '').trim().length > 1)""")
            if i % 6 == 0 and not any(abs(t - c) < .2 for c in cuts):
                for txt in pg.evaluate(SAFE_JS): bad.setdefault(txt, []).append(round(t, 1))
                for txt in pg.evaluate(OVER_JS): over.setdefault(txt, []).append(round(t, 1))
                for txt in pg.evaluate(OVERLAP_JS): ovl.setdefault(txt, []).append(round(t, 1))
            if cover_jpg and abs(t - cover_t) < .5 / FPS:
                Image.open(BytesIO(jpg)).convert("RGB").save(cover_jpg, quality=90)
        enc.stdin.close(); enc.wait()
        try: report["physics"] = pg.evaluate("window.rigAudit ? rigAudit() : []")   # rig physics over every rendered frame (2027-01-02)
        except Exception as e: report["physics"] = [f"audit failed: {e}"]
        b.close()
    # a text block that pokes out for a single moment while flying out is fine; 0.4 s or more is not
    report["safe_zone"] = [f"'{k}' {v[0]}-{v[-1]}s" for k, v in bad.items() if v[-1] - v[0] >= .4]
    report["over_app"] = [f"'{k}' {v[0]}-{v[-1]}s" for k, v in over.items() if v[-1] - v[0] >= .3]
    report["overlap"] = [f"{k} {v[0]}-{v[-1]}s" for k, v in ovl.items() if v[-1] - v[0] >= .3]
    lag, notable = max(1, int(.25 * FPS / 3)), []
    for i in range(lag, len(small)):
        if np.mean(np.abs(small[i] - small[i - lag])) > 4.0: notable.append(i * 3 / FPS)
    last = 0.0
    for t in notable + [dur]:
        if t - last > 2.0: report["still"].append(f"{last:.1f}-{t:.1f}s")
        last = t
    wav = os.path.join(work, "mix.wav")
    audio.mix(E, D, wav)
    if E.get("voice_over_music_db") is not None and E["voice_over_music_db"] < 8:     # the music drowns the voice
        report["errors"].append(f"the voice is only {E['voice_over_music_db']} dB above the music while someone talks (needs 8+)")
    report["voice_over_music_db"] = E.get("voice_over_music_db")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-i", wav, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                    "-ar", "44100", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out_mp4], check=True)
    report["duration"] = dur
    return report


def make(v, out_mp4, work, say, R=None):
    """v = one planned video from planner, R = the agent's recipes. Returns (report, lines, data)."""
    lines = C.lines_for(v, R)
    voice_dir = os.path.join(work, "voice")
    write_voice(lines, voice_dir, say)
    D = C.build(v, lines, voice_dir)
    json.dump(D, open(os.path.join(work, "data.json"), "w"), ensure_ascii=False)
    rep = render(D, out_mp4, work, cover_jpg=out_mp4.replace(".mp4", "_cover.jpg"))
    return rep, lines, D
