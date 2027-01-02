// I Love Kanji video engine v2 – light theme, timeline driven by the voice C narration,
// cuts snapped to the music's half-beats. window.DATA describes one video; seek(t) draws frame t.
const D = window.DATA, B = D.B, HB = B / 2, at = b => b * B;
const Q = x => Math.ceil(x / HB - 1e-6) * HB;                 // round a duration up to a half-beat
const VO = id => (D.vo && D.vo[id]) || 1.2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const P = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 4);
const ex = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const eio = x => x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2;
const back = (x, c = 1.7) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
const spring = x => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(11 * x);   // overshoot + settle
const lerp = (a, b, k) => a + (b - a) * k;
const $ = id => document.getElementById(id);
const CAM = $('cam');
const INK = '#121214', RED = '#e8202a', PAPER = '#ffffff';
const BGC = '#A0B4C8';   // dusty blue background (owner's choice 2026-11-09): TikTok's white buttons + caption stay visible; cards and pills stay white
let RS = 777; const rnd = () => (RS = (RS * 16807) % 2147483647) / 2147483647;

// ---------------------------------------------------------------- timeline + sound events
const ITEMS = [], EV = [], HITS = [], WHIPS = [], ZOOMS = [];
const ev = (t, type, x = {}) => EV.push({ t: +t.toFixed(3), type, ...x });
const hit = (t, str = 1, y = 860) => { HITS.push({ t, str, y }); ev(t, 'hit', { str }); };
const whip = (t, dir = 1) => { WHIPS.push({ t, dir }); ev(t - 0.1, 'whoosh', { dir }); };
const zoomCut = t => { ZOOMS.push(t); ev(t - 0.13, 'swish'); };
const say = (t, id) => { ev(t, 'voice', { id }); return t + VO(id); };
const add = f => ITEMS.push(f);

function mk(html, cls = '', parent = CAM, style = '') {
  const e = document.createElement('div'); e.className = 'it ' + cls; e.innerHTML = html;
  if (style) e.style.cssText += style; parent.appendChild(e); return e;
}
function T(e, { x = 0, y = 0, s = 1, r = 0, o = 1, blur = 0, rx = 0, ry = 0, z } = {}) {
  if (z === undefined) z = +(e.dataset.z || 0);
  if (o <= 0.002) { e.style.visibility = 'hidden'; return; }
  e.style.visibility = 'visible';
  e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) perspective(1600px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  e.style.opacity = o.toFixed(3);
  e.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : 'none';
}

// ---------------------------------------------------------------- real app footage (maker/v2/app_rec)
// D.clips[name] = {dir, n, fps, dur, moments, wav}: frames of a real recording of the app (540x960 jpg).
// appPhone() shows one in a phone frame, appScreen() full-bleed; the clip's own sounds are mixed in ('clip' event).
const CLIPIMG = {};
Object.entries(D.clips || {}).forEach(([name, c]) => { CLIPIMG[name] = Array.from({ length: c.n }, (_, i) => { const im = new Image(); im.src = 'file://' + c.dir + '/' + String(i + 1).padStart(4, '0') + '.jpg'; return im; }); });
const clipMoment = (name, m, fallback = 0) => { const c = (D.clips || {})[name]; return c && c.moments && c.moments[m] !== undefined ? c.moments[m] : fallback; };
const clipDur = name => ((D.clips || {})[name] || {}).dur || 0;
function drawClip(cv, name, ct) {
  const ims = CLIPIMG[name]; if (!ims || !ims.length) return;
  const i = clamp(Math.floor(ct * D.clips[name].fps), 0, ims.length - 1);
  if (cv._i === i) return; cv._i = i;
  if (ims[i].complete && ims[i].naturalWidth) cv.getContext('2d').drawImage(ims[i], 0, 0, cv.width, cv.height);
}
// A phone playing clip `name` from t0 to t1. Clip time = from + (t - t0) * rate (it holds its last frame at the end).
// place(t) -> T() options (default: centred, upper middle). Returns {e, at(moment) -> video time of a clip moment}.
// clipAt(t) -> clip time overrides from/rate (e.g. fast-forward between voice lines); add the clip sound yourself then.
function appPhone(name, t0, t1, { from = 0, rate = 1, sound = true, gain = .9, place, clipAt } = {}) {
  const e = mk('', 'phone', CAM, 'width:540px;height:960px'); e.dataset.z = 50;
  const cv = document.createElement('canvas'); cv.width = 810; cv.height = 1440; cv.style.cssText = 'width:540px;height:960px;display:block'; e.appendChild(cv);
  if (sound && !clipAt && Math.abs(rate - 1) < .01) ev(t0, 'clip', { name, from, gain, dur: t1 - t0 + .15 });   // the app's sound stops when the phone leaves (2027-01-02)
  add(t => { if (t < t0 - .6 || t > t1 + .6) return T(e, { o: 0 }); drawClip(cv, name, clipAt ? clipAt(t) : from + Math.max(0, t - t0) * rate);
    T(e, place ? place(t) : { x: 259, y: 440, o: 1 }); });
  return { e, at: m => t0 + (clipMoment(name, m) - from) / rate };
}
// The clip full-screen (no phone), e.g. for a "screen recording" look. Same timing rules as appPhone.
// The clip as a big bare screen (no phone frame): 1080x1920 element, scale it with place() – about real phone size for
// the viewer. rounded = soft corners + shadow (looks like a screen recording laid on the video). clipAt as in appPhone.
function appScreen(name, t0, t1, { from = 0, rate = 1, sound = true, gain = .9, place, clipAt, rounded = true } = {}) {
  const e = mk('', 'phone', CAM, `width:1080px;height:1920px;border:0;${rounded ? 'border-radius:64px;box-shadow:0 40px 90px rgba(20,30,60,.30),0 0 0 3px rgba(20,20,30,.10)' : 'border-radius:0;box-shadow:none'}`); e.dataset.z = 40;
  const cv = document.createElement('canvas'); cv.width = 810; cv.height = 1440; cv.style.cssText = 'width:1080px;height:1920px;display:block'; e.appendChild(cv);
  if (sound && !clipAt && Math.abs(rate - 1) < .01) ev(t0, 'clip', { name, from, gain, dur: t1 - t0 + .15 });   // the app's sound stops when the phone leaves (2027-01-02)
  add(t => { if (t < t0 - .6 || t > t1 + .6) return T(e, { o: 0 }); drawClip(cv, name, clipAt ? clipAt(t) : from + Math.max(0, t - t0) * rate);
    T(e, place ? place(t) : { x: 0, y: 0, o: 1 }); });
  return { e, at: m => t0 + (clipMoment(name, m) - from) / rate };
}

// The app as the hero of the payoff (owner, 2026-12-17: "the app is cut off the screen and looks bad"): a real phone –
// black bezel, island – ALWAYS fully inside the frame (bezel 410..1876 px), big (screen ≈ 800 px wide), sharp, alive
// (springs in, breathes slightly so it never looks frozen). zoom: [{at: 'flip' | seconds, x, y, s, hold}] punches the
// camera INTO the screen at a clip moment (x, y = the point of the 1080×1920 app screen to zoom on, s = zoom ≥ 1.2,
// hold = seconds) – the TikTok "zoom on the action" edit. Hide your headline while zoomed: o: 1 - A.zoomK(t).
// Returns {e, at(moment) -> video time, zoomK(t) -> 0..1, box: {top: 410, bottom: 1876}}.
function appShow(name, t0, t1, { from = 0, rate = 1, sound = true, gain = .9, clipAt, zoom = [], enter = 'rise', S = .74 } = {}) {
  APPWIN.push([t0, t1]);
  const BZ = 30, TOP = 410, cy = TOP + (1920 + 2 * BZ) * S / 2, Y = cy - 960;
  const bez = mk(`<div style="position:absolute;left:0;top:0;width:${1080 + 2 * BZ}px;height:${1920 + 2 * BZ}px;border-radius:120px;background:linear-gradient(145deg,#2a2c33,#0b0c10 40%,#1b1d22);box-shadow:0 60px 120px rgba(10,15,40,.45),inset 0 0 0 4px #3a3d46"></div>
    <div style="position:absolute;left:${540 + BZ - 110}px;top:${BZ + 26}px;width:220px;height:58px;border-radius:29px;background:#050507"></div>`, '', CAM, `width:${1080 + 2 * BZ}px;height:${1920 + 2 * BZ}px`);
  bez.dataset.z = 39;
  const tm = m => typeof m === 'number' ? m : t0 + (clipMoment(name, m, 0) - from) / rate;
  const Z = zoom.map(z => ({ ...z, t: tm(z.at), hold: z.hold || 1.4, s: Math.max(1.05, z.s || 1.35) }));
  const zoomK = t => { let k = 0; for (const z of Z) { const a = eio(P(t, z.t - .25, z.t + .05)), b = 1 - eio(P(t, z.t + z.hold, z.t + z.hold + .3)); k = Math.max(k, Math.min(a, b)); } return k; };
  const zAt = t => { let best = null, bk = 0; for (const z of Z) { const a = eio(P(t, z.t - .25, z.t + .05)), b = 1 - eio(P(t, z.t + z.hold, z.t + z.hold + .3)), k = Math.min(a, b); if (k > bk) { bk = k; best = z; } } return [best, bk]; };
  const place = t => {
    const k = enter === 'none' ? 1 : spring(P(t, t0 - .05, t0 + .55)), kin = Math.min(1, k), out = eo(P(t, t1 - .12, t1 + .2));
    let s = S * (enter === 'pop' ? .55 + .45 * k : 1) * (1 + .012 * Math.sin((t - t0) * 1.3)), x = 0, y = Y + Math.sin((t - t0) * 1.1) * 5;
    if (enter === 'rise') y += (1 - kin) * 1400;
    const [z, zk] = zAt(t);
    if (z && zk > 0) {            // keep the zoom point at the centre of the frame (x 540, y 1000)
      const sz = S * z.s, fx = (z.x ?? 540), fy = (z.y ?? 960);
      const zx = 540 - 540 - (fx - 540) * sz, zy = 1000 - 960 - (fy - 960) * sz;
      x = lerp(x, zx, zk); y = lerp(y, zy, zk); s = lerp(s, sz, zk);
    }
    // the WHOLE phone stays inside the 1080×1920 frame, whatever zoom a video asks for (owner, 2027-01-02)
    const M = 24, hw = (1080 + 2 * BZ) / 2, hh = (1920 + 2 * BZ) / 2;
    s = Math.min(s, (1080 - 2 * M) / (2 * hw), (1920 - 2 * M) / (2 * hh));
    x = Math.min(1080 - M - 540 - hw * s, Math.max(M - 540 + hw * s, x));
    if (kin >= .999 || enter !== 'rise') y = Math.min(1920 - M - 960 - hh * s, Math.max(M - 960 + hh * s, y));
    return { x, y: y + out * 90, s, r: enter === 'rise' ? (1 - kin) * 5 : 0, o: clamp(k * 4) * (1 - out) };
  };
  const A = appScreen(name, t0, t1, { from, rate, sound, gain, clipAt, place, rounded: true });
  A.e.style.borderRadius = '92px';
  add(t => { if (t < t0 - .6 || t > t1 + .6) return T(bez, { o: 0 }); const p = place(t); T(bez, { ...p, x: p.x - BZ, y: p.y - BZ }); });
  Z.forEach(z => { ev(z.t - .25, 'whoosh'); hit(z.t, .35, 1000); });
  return { e: A.e, at: A.at, zoomK, box: { top: TOP, bottom: TOP + (1920 + 2 * BZ) * S } };
}

// Text for videos that build their own look (Claude's videos): one line that SHRINKS to fit its width (never wraps,
// never leaves the safe zone). txt(html, {w, size, color, weight, css}) -> element with class "txt" (checked by the maker).
function txt(html, { w = 760, size = 80, color = INK, weight = 900, css = '', font = '"Inter Display"' } = {}) {
  const e = mk(html, 'txt', CAM, `width:${w}px;text-align:center;white-space:nowrap;font:${weight} ${size}px ${font};letter-spacing:-.03em;line-height:1.05;color:${color};${css}`);
  e.dataset.z = 200;
  const fit = () => { let f = size; while (e.scrollWidth > w + 1 && f > 20) { f -= 2; e.style.fontSize = f + 'px'; } };
  fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  return e;
}

class Slam {
  constructor(html, { y = 900, size = 220, maxW = 640, color = INK, jp = false, weight = 900, ls, parent = CAM, shadow = true } = {}) {
    this.e = mk(`<span class="in">${html}</span>`, 'slam', parent); this.e.dataset.z = 160;
    const st = this.e.style; st.fontSize = size + 'px'; st.color = color; st.fontWeight = weight;
    if (ls) st.letterSpacing = ls;
    if (jp) this.e.classList.add('jp');
    if (shadow) st.textShadow = 'none';
    this.y = y; this.size = size; this.maxW = maxW;
  }
  fit() { const w = this.e.firstChild.offsetWidth; if (w > this.maxW) { this.size *= this.maxW / w; this.e.style.fontSize = this.size + 'px'; } this.h = this.e.offsetHeight; return this; }
  update(t, t0, t1, { out = 'zoom', inn = 'slam', dy = 0, tilt = 0, pulse = 0 } = {}) {
    if (this.h === undefined) this.fit();
    if (t0 < 0.15) t0 = 0;                       // a hook that starts the video is already there on frame 0
    if (t < t0 || t > t1 + 0.2) { T(this.e, { o: 0 }); return; }
    const k = t0 === 0 ? 1 : ex(P(t, t0, t0 + 0.22));   // visible on frame 0: the thumb decides in half a second
    let s = inn === 'slam' ? lerp(1.25, 1, k) : inn === 'pop' ? spring(P(t, t0, t0 + .6)) : 1, o = clamp(k * 1.8), blur = (1 - k) * 8, y = this.y - this.h / 2 + dy;
    if (inn === 'rise') y += (1 - k) * 80;
    s *= 1 + 0.03 * P(t, t0, t1);
    if (pulse && t > t0 + .25) s *= 1 + pulse * Math.exp(-(((t - t0) % B) / B) * 5);
    let r = tilt * (1 - k) + (pulse ? Math.sin((t - t0) * 7) * 4 : 0);
    if (t > t1) {
      const q = eo(P(t, t1, t1 + 0.18));
      if (out === 'zoom') { s *= lerp(1, 1.6, q); blur += q * 10; }
      else if (out === 'up') { y -= q * 150; blur += q * 14; }
      else if (out === 'drop') { y += q * 170; blur += q * 14; }
      o *= 1 - q;
    }
    T(this.e, { y, s, o, blur, r });
  }
}
const slam = (html, t0, t1, opt = {}, upd = {}) => { const s = new Slam(html, opt); add(t => s.update(t, t0, t1, upd)); if (opt.sound !== 'none') ev(t0, opt.sound || 'pop'); return s; };

function marquee(word, y, t0, t1, { size = 400, speed = 230, dir = -1, color } = {}) {
  const e = mk(Array(6).fill(word).join(' · '), 'mq', CAM, `font-size:${size}px` + (color ? `;-webkit-text-stroke-color:${color}` : ''));
  add(t => { if (t < t0 || t > t1 + .3) return T(e, { o: 0 }); const k = eo(P(t, t0, t0 + .4)) * (1 - P(t, t1, t1 + .3)); T(e, { x: dir * ((t - t0) * speed) - 600 + (dir > 0 ? -1400 : 0), y: y - size / 2, o: k }); });
}
function tag(text, t0, t1) {
  const e = mk(text, 'pill', CAM, `font-size:30px;letter-spacing:.16em;padding:14px 30px;border:3px solid ${RED};color:${RED};background:rgba(255,255,255,.75);box-shadow:0 8px 24px rgba(0,0,0,.08)`);
  add(t => { if (t < t0 || t > t1 + .3) return T(e, { o: 0 }); const k = ex(P(t, t0, t0 + .3)) * (1 - P(t, t1, t1 + .25)); T(e, { x: 540 - e.offsetWidth / 2, y: 312 - (1 - k) * 30, o: k }); });
}
// word-by-word subtitles of the narration (big, bottom-middle, TikTok style)
function captions(id, t0, { y = 1340, size = 56, hide = [], w = 700 } = {}) {
  const text = (D.lines && D.lines[id]) || ''; if (!text) return;
  size = Math.max(Math.round(size * 1.22), 60); w = Math.min(Math.max(w, 680), 700);   // big enough to read muted on a phone
  const words = text.split(' '), dur = VO(id), total = text.length;
  const box = mk('', 'cap', CAM, `width:${w}px;text-align:center;font:900 ${size}px "Inter Display";letter-spacing:-.02em;line-height:1.12;white-space:normal;color:${INK};-webkit-text-stroke:10px #fff;paint-order:stroke fill`);
  const spans = words.map(w => { const s = document.createElement('span'); s.textContent = w + ' '; s.style.cssText = 'display:inline-block;margin:0 .06em;'; box.appendChild(s); return s; });
  let off = 0; const starts = words.map(w => { const a = off; off += w.length + 1; return t0 + dur * a / total * .92; });
  add(t => {
    if (t < t0 || t > t0 + dur + .35 || hide.some(([a, b]) => t >= a && t < b)) return T(box, { o: 0 });
    T(box, { x: 540 - w / 2, y: Math.min(y - box.offsetHeight / 2, 1395 - box.offsetHeight), o: 1 - P(t, t0 + dur + .1, t0 + dur + .35) });
    spans.forEach((s, i) => { const k = ex(P(t, starts[i], starts[i] + .16)); const cur = t >= starts[i] && (i === words.length - 1 || t < starts[i + 1]);
      s.style.opacity = k < .01 ? 0 : 1; s.style.transform = `translateY(${(1 - k) * 22}px) scale(${cur ? 1.08 : 1})`; s.style.color = cur ? RED : INK; });
  });
}

// ---------------------------------------------------------------- ink kanji (SVG) with depth: shadow + extrusion
const NS = 'http://www.w3.org/2000/svg';
// A stroke is an index into D.strokes, or its own flat point list (a real piece drawn on its own).
const strokeOf = i => typeof i === 'number' ? D.strokes[i] : i;
function strokeBBox(ids) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  ids.forEach(i => { const f = strokeOf(i); for (let j = 0; j < f.length; j += 2) { x0 = Math.min(x0, f[j]); x1 = Math.max(x1, f[j]); y0 = Math.min(y0, f[j + 1]); y1 = Math.max(y1, f[j + 1]); } });
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}
const pathD = f => { let d = `M${f[0]} ${f[1]}`; for (let i = 2; i < f.length; i += 2) d += ` L${f[i]} ${f[i + 1]}`; return d; };

// Brush-ink kanji (same calligraphy look as the Drawing format), one canvas per part.
function inkWidth(u) { return (u < .05 ? 92 + u / .05 * 22 : u < .16 ? 114 - (u - .05) * 230 : u > .8 ? 88 * (1 - (u - .8) / .2 * .9) : 88 - (u - .16) * 18) * .62; }
function resample(f) { const pts = []; for (let j = 0; j < f.length; j += 2) pts.push([f[j], f[j + 1]]); const rs = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = Math.max(2, d / 2); for (let k = 0; k < m; k++) rs.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
  rs.push(pts[pts.length - 1]); return rs; }
function brush(ctx, rs, upto, color, seed) { let s2 = seed; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < upto; i++) { const u = i / rs.length, w = inkWidth(u) * (.94 + .06 * Math.sin(i * .09)); const [x, y] = rs[i];
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, w / 2, w / 2 * .86, .6, 0, 6.283); ctx.fill();
    if (u > .6 && r2() < .45) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let h = 0; h < 2; h++) { const o = (r2() - .5) * w; ctx.fillRect(x + o * .3, y + o, 2 + r2() * 2.5, 1.4); } } } }
class Glyph {
  constructor(groups) {
    this.svg = document.createElement('div'); this.svg.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; CAM.appendChild(this.svg);
    this.g = groups.map((ids, gi) => {
      const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;left:0;top:0;width:1024px;height:1024px;transform-origin:0 0;filter:drop-shadow(0 22px 26px rgba(0,0,0,.14))'; this.svg.appendChild(wrap);
      const black = document.createElement('canvas'), red = document.createElement('canvas');
      [black, red].forEach(c => { c.width = 1024; c.height = 1024; c.style.cssText = 'position:absolute;left:0;top:0'; wrap.appendChild(c); });
      const rss = ids.map(i => resample(strokeOf(i))), rc = red.getContext('2d');
      rss.forEach((rs, j) => brush(rc, rs, rs.length, RED, 7 + gi * 31 + j)); red.style.opacity = 0;
      return { wrap, black, red, rss, prog: ids.map(() => 0), key: '', bb: strokeBBox(ids), gi };
    });
  }
  place(i, { cx, cy, size, rot = 0, whole = 1, o = 1, z = 0 }) {
    const G = this.g[i], bb = G.bb, sA = size / Math.max(bb.w, bb.h, 260) * 0.82, sW = size / 1024;
    const s = lerp(sA, sW, whole), ox = lerp(bb.cx, 512, whole), oy = lerp(bb.cy, 512, whole);
    G.wrap.style.transform = `translate(${cx.toFixed(1)}px,${(cy + z).toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)}) translate(${-ox}px,${-oy}px)`; G.wrap.style.opacity = o;
    const key = G.prog.map(p => p.toFixed(3)).join(',');
    if (key !== G.key) { G.key = key; const c = G.black.getContext('2d'); c.clearRect(0, 0, 1024, 1024);
      G.rss.forEach((rs, j) => { const n = Math.floor(G.prog[j] * rs.length); if (n > 0) brush(c, rs, n, 'rgba(14,12,12,.97)', 7 + G.gi * 31 + j); }); }
  }
  progress(i, j, k) { this.g[i].prog[j] = k; }
  color(c) { this.g.forEach(G => { G.red.style.opacity = c === RED ? 1 : 0; G.black.style.opacity = c === RED ? 0 : 1; }); }
  show(o) { this.svg.style.opacity = o; this.svg.style.visibility = o > 0.002 ? 'visible' : 'hidden'; }
}

// ---------------------------------------------------------------- CTA: phone with the app + logo, voiced
// ---------------------------------------------------------------- varied endings (showcase + logo + closing line)
const SHOW = {};
SHOW.switcher = (t0, tL) => {
  const screens = D.appScreens || [D.app];
  const ph = mk(`<div class="sw" style="position:absolute;left:0;top:0;height:100%;width:${screens.length * 100}%;display:flex">${screens.map(sc => `<img src="${sc}" style="width:${100 / screens.length}%;height:100%;object-fit:cover;display:block">`).join('')}</div>`, 'phone');
  const strip = ph.querySelector('.sw'), per = (tL - t0 - .7) / (screens.length - 1);
  for (let k = 1; k < screens.length; k++) ev(t0 + .4 + per * k - .05, 'swish');
  add(t => { if (t < t0 || t > tL + .3) return T(ph, { o: 0 });
    const k = spring(P(t, t0, t0 + .65)), q = eio(P(t, tL - .15, tL + .2));
    T(ph, { x: 259, y: lerp(1950, 290, Math.min(1.08, k)), rx: lerp(40, 8, Math.min(1, k)), ry: Math.sin((t - t0) * 2) * 14, z: lerp(-300, 0, Math.min(1, k)) - q * 600, s: .8, o: 1 - q });
    let pos = 0; for (let n = 1; n < screens.length; n++) pos += spring(P(t, t0 + .4 + per * n - .05, t0 + .4 + per * n + .45));
    strip.style.transform = `translateX(${(-pos * 100 / screens.length).toFixed(3)}%)`; });
};
SHOW.counter = (t0, tL) => {
  const tiles = (D.tiles || []).slice(0, 36).map((g, i) => ({ e: mk(`<div class="jp" style="width:120px;height:120px;border-radius:26px;background:#fff;box-shadow:0 14px 30px rgba(0,0,0,.12);font-size:84px;line-height:120px;text-align:center;color:${i % 5 === 0 ? RED : INK}">${g}</div>`), a: rnd() * 6.283, r: 330 + rnd() * 420, z: rnd(), d: rnd() * .5 }));
  const num = new Slam('0', { y: 900, size: 230 }), lab = new Slam('KANJI · <span class="red">N5 → N1</span>', { y: 1060, size: 64, weight: 800, ls: '.02em' });
  for (let k = 0; k < 10; k++) ev(t0 + .1 + k * .1, 'tick');
  add(t => { const on = t >= t0 && t < tL + .3, out = eo(P(t, tL - .1, tL + .25));
    num.e.firstChild.textContent = Math.round(2200 * eo(P(t, t0 + .05, t0 + 1.15))).toLocaleString('en-US');
    num.update(t, t0, tL - .05, { out: 'zoom', inn: 'pop' }); lab.update(t, t0 + .2, tL - .05, { out: 'zoom', inn: 'rise' });
    tiles.forEach(o => { if (!on) return T(o.e, { o: 0 }); const k = eo(P(t, t0 + o.d * .6, t0 + o.d * .6 + .7)), ang = o.a + (t - t0) * .45 * (o.z > .5 ? 1 : -1), rr = o.r * (.4 + .6 * k) * (1 + out * 1.6);
      T(o.e, { x: 480 + Math.cos(ang) * rr, y: 900 + Math.sin(ang) * rr * 1.25, z: lerp(-900, (o.z - .5) * 700, k), s: (.6 + o.z * .5) * k, r: Math.sin(t + o.a) * 10, ry: Math.sin(t * 1.5 + o.a) * 30, o: clamp(k * 2) * (1 - out) }); }); });
};
SHOW.cards = (t0, tL) => {
  const defs = [['FLASHCARDS', `<span class="jp" style="font-size:150px">火</span>`], ['QUIZ', `<span class="jp" style="font-size:130px">山</span><div class="jp" style="font-size:34px;color:#22c55e">やま ✓</div>`],
    ['BUILD FROM<br>RADICALS', `<span class="jp" style="font-size:96px">亻+木=<span class="red">休</span></span>`], ['DRAWING', `<span class="jp" style="font-size:150px">川</span>`]];
  const cards = defs.map(([title, art], i) => mk(`<div style="width:380px;height:470px;border-radius:44px;background:#fff;box-shadow:0 30px 60px rgba(0,0,0,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px">
     <div style="height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:${INK}">${art}</div><div style="font:900 ${title.includes('<br>') ? 38 : 44}px 'Inter Display';letter-spacing:-.02em;line-height:1.02;text-align:center;color:${INK}">${title}</div>
     <div style="font:800 26px 'Inter Display';padding:10px 26px;border-radius:99px;background:${RED};color:#fff">START →</div></div>`));
  const head = new Slam('4 WAYS TO <span class="red">LEARN</span>', { y: 350, size: 76 });
  cards.forEach((c, i) => ev(t0 + .2 + i * .18, 'whoosh', { dir: i % 2 ? 1 : -1 }));
  add(t => { head.update(t, t0 + .1, tL - .1, { out: 'zoom', inn: 'slam' });
    cards.forEach((c, i) => { if (t < t0 || t > tL + .3) return T(c, { o: 0 });
      const k = spring(P(t, t0 + .2 + i * .18, t0 + .9 + i * .18)), out = eo(P(t, tL - .15, tL + .2)), col = i % 2, row = (i / 2) | 0;
      T(c, { x: 170 + col * 360, y: 395 + row * 395, s: .74, z: lerp(-1800, 0, Math.min(1, k)) - out * 800, ry: lerp((col ? 1 : -1) * 120, (col ? -1 : 1) * 10, Math.min(1, k)) + Math.sin(t * 1.6 + i) * 6, rx: lerp(50, 4, Math.min(1, k)), o: clamp(k * 3) * (1 - out) }); }); });
};
// Streak ending in the app's own style: the app's flame animation ignites (light theme), then the
// Home streak card ("N day streak" + freezes) and the week row of slots fill in.
const FIRE = []; const FIRE0 = 52, FIRE_IGN = 76;
if (D.endVariant === 'streak' && D.oldEnding) for (let k = FIRE0; k < 144; k++) { const im = new Image(); im.src = `fire/f${String(k).padStart(3, '0')}.png`; FIRE.push(im); }
SHOW.streak = (t0, tL) => {
  // Exactly the app's streak celebration (light theme): gray ember lights up, 6 -> 7 day streak,
  // a freeze is earned, NEW BEST stamp slams down.
  const card = mk('', '', CAM, 'width:800px;height:1120px;border-radius:64px;background:#ffffff;box-shadow:0 40px 90px rgba(20,30,50,.25)');
  const glow = mk('', '', CAM, 'width:820px;height:820px;border-radius:50%;background:radial-gradient(circle,rgba(255,165,60,.40),rgba(255,165,60,0) 66%)');
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 550; const cx = cv.getContext('2d');
  const fl = mk('', '', CAM); fl.appendChild(cv);
  const tIgn = t0 + (FIRE_IGN - FIRE0) / 30, tFrz = tIgn + .75, tStamp = tIgn + 1.15;
  hit(tIgn, .5, 520); ev(tIgn - .03, 'file', { path: 'fire_whoosh.ogg', gain: 1 }); ev(tIgn + .3, 'file', { path: 'streak_chime.ogg', gain: .9 });
  ev(tFrz, 'file', { path: 'freeze_ting.ogg', gain: .9 }); ev(tStamp + .2, 'file', { path: 'unlock_stamp.ogg', gain: 1 }); ev(tStamp + .7, 'pop'); hit(tStamp + .2, .3, 300);
  const sparks = Array.from({ length: 18 }, (_, k) => ({ e: mk('', '', CAM, `width:${10 + rnd() * 10}px;height:${10 + rnd() * 10}px;border-radius:50%;background:${['#FAC775', '#EF9F27', '#F0997B'][k % 3]}`), a: -Math.PI * (.05 + .9 * rnd()), r: 200 + rnd() * 220, d: .6 + rnd() * .3 }));
  const num = mk('6', '', CAM, "width:1080px;text-align:center;font:900 230px 'Inter Display';letter-spacing:-.04em;line-height:1;color:#5F5E5A");
  const title = mk('day streak', '', CAM, "width:1080px;text-align:center;font:800 70px 'Inter Display';letter-spacing:-.02em;color:#17171c");
  const row = mk([0, 1, 2].map(k => `<img class="sl" src="${k < 2 ? 'slot_full_light.png' : 'slot_empty_light.png'}" style="width:96px;height:96px;margin:0 9px">`).join(''));
  const sl3 = row.querySelectorAll('.sl')[2];
  const keep = mk('🔥 Keep your streak alive', 'pill', CAM, "font-size:40px;padding:14px 34px;background:#fff4e8;color:#D85A30;box-shadow:0 12px 28px rgba(216,90,48,.18)");
  const stamp = mk('★ NEW BEST ★', '', CAM, "font:900 42px 'Inter Display';color:#D99A1E;background:rgba(217,154,30,.16);border:6px solid #D99A1E;border-radius:22px;padding:8px 22px;white-space:nowrap");
  add(t => {
    const on = t >= t0 && t < tL + .3, out = eo(P(t, tL - .15, tL + .2)), fo = 1 - out;
    if (!on) { [card, glow, fl, num, title, row, stamp, keep].forEach(e => T(e, { o: 0 })); sparks.forEach(p => T(p.e, { o: 0 })); return; }
    const ck = spring(P(t, t0 - .05, t0 + .45)); T(card, { x: 140, y: 250 + (1 - Math.min(1, ck)) * 260, s: .9 + .1 * Math.min(1, ck), r: (1 - Math.min(1, ck)) * 6, o: clamp(ck * 3) * fo });
    const fi = clamp(Math.floor((t - t0) * 30), 0, FIRE.length - 1); cx.clearRect(0, 0, 600, 550); if (FIRE[fi] && FIRE[fi].complete) cx.drawImage(FIRE[fi], 0, 0);
    const ink = spring(P(t, t0, t0 + .5)), lit = t >= tIgn, pk = P(t, tIgn, tIgn + .55);
    const fb = t > tStamp + .5 ? .06 * Math.exp(-(((t - tStamp - .5) % B) / B) * 5) : 0;
    T(fl, { x: 240, y: 170 - out * 80, s: Math.min(1, ink) * (lit ? 1 + .1 * Math.exp(-(t - tIgn) * 5) : 1) + fb, o: fo });
    T(glow, { x: 130, y: 40, s: (.55 + .5 * eo(pk)) * (1 + .03 * Math.sin(t * 7)), o: lit ? eo(pk) * fo : 0 });
    sparks.forEach(p => { const q = (t - tIgn) / p.d; if (q < 0 || q > 1) return T(p.e, { o: 0 }); const e = eo(q); T(p.e, { x: 540 + Math.cos(p.a) * p.r * e, y: 560 + Math.sin(p.a) * p.r * e, o: (1 - Math.max(0, q - .35) / .65) * fo }); });
    num.textContent = lit ? '7' : '6'; num.style.color = lit ? '#D85A30' : '#5F5E5A';
    const pop = lit ? 1 + .25 * Math.sin(Math.PI * Math.min(1, pk)) * (1 - pk * .3) : 1;
    const rk = spring(P(t, t0 + .1, t0 + .6));
    const kk = spring(P(t, tStamp + .7, tStamp + 1.2)); T(keep, { x: 540 - keep.offsetWidth / 2, y: 1185 + (1 - Math.min(1, kk)) * 60, s: kk, o: t < tStamp + .7 ? 0 : clamp(kk * 2) * fo });
    const bt = t > tStamp + .5 ? .08 * Math.exp(-(((t - tStamp - .5) % B) / B) * 5) : 0;     // keeps pulsing on the beat
    T(num, { x: 0, y: 700 + (1 - Math.min(1, rk)) * 80, s: pop + bt, o: clamp(rk * 2) * fo });
    T(title, { x: 0, y: 940, o: clamp(P(t, t0 + .2, t0 + .45)) * fo });
    const want = t >= tFrz ? 'slot_full_light.png' : 'slot_empty_light.png'; if (!sl3.src.endsWith(want)) sl3.src = want;
    const fp = P(t, tFrz, tFrz + .5); sl3.style.transform = `scale(${(1 + .2 * Math.sin(Math.PI * fp)).toFixed(3)})`;
    T(row, { x: 540 - row.offsetWidth / 2, y: 1050, o: clamp(P(t, t0 + .3, t0 + .55)) * fo });
    const sk = P(t, tStamp, tStamp + .2), set = P(t, tStamp + .2, tStamp + .4);
    T(stamp, { x: 640, y: 690, s: t < tStamp ? 2.6 : lerp(2.6, 1, sk * sk) * (1 + .08 * Math.sin(Math.PI * set)), r: lerp(-24, -9, sk), o: clamp(sk * 8) * fo });
  });
};
SHOW.phone3d = (t0, tL) => {
  const ph = mk(`<img src="${(D.appScreens || [D.app])[0]}">`, 'phone');
  const orb = (D.tiles || []).slice(0, 14).map((g, i) => mk(`<div class="jp" style="width:110px;height:110px;border-radius:24px;background:#fff;box-shadow:0 12px 26px rgba(0,0,0,.12);font-size:76px;line-height:110px;text-align:center;color:${i % 4 ? INK : RED}">${g}</div>`));
  ev(t0 + .1, 'whoosh', { dir: 1 }); ev(t0 + .9, 'whoosh', { dir: -1 });
  add(t => { if (t < t0 || t > tL + .3) { T(ph, { o: 0 }); orb.forEach(o => T(o, { o: 0 })); return; }
    const k = eo(P(t, t0, tL - .2)), out = eo(P(t, tL - .15, tL + .2));
    T(ph, { x: 259, y: 330, ry: lerp(-200, 15, k), rx: 8, z: lerp(-500, 0, eo(P(t, t0, t0 + .6))) - out * 700, s: .8, o: (1 - out) * clamp(P(t, t0, t0 + .2) * 5) });
    orb.forEach((o, i) => { const a = i / orb.length * 6.283 + (t - t0) * 1.6; T(o, { x: 485 + Math.cos(a) * 470, y: 870 + Math.sin(i * 1.7) * 380, z: Math.sin(a) * 500, ry: -a * 57, o: clamp(P(t, t0 + .1, t0 + .4)) * (1 - out) }); }); });
};
// Short outro (owner, 2026-11-29: watch -> follow -> link in bio -> install). About 2.5 s instead of the old 5-7 s showcase:
// a long ad-like ending made people swipe away before the loop. Logo + name + "7-day free trial · link in bio" + follow ask
// + Google Play, while voice C says the closing line. The old showcase endings (SHOW.*) stay in the file but are not used.
function endSegment(t0) {
  const cta = D.ctaId || 'cta', logoV = D.logoVariant || 'slam';
  say(t0 + .08, cta);
  const tE = t0 + Math.max(2.3, .08 + VO(cta) + .45);
  ev(t0, 'whoosh', { dir: -1 }); hit(t0 + .05, .6, 560);
  const bg = mk('', '', CAM, `width:1080px;height:1920px;background:radial-gradient(circle at 50% 38%,#ffffff 0,#f3f5f8 55%,${BGC} 100%)`);
  // kanji tiles drift up behind the outro, so it never stands still
  const drift = (D.tiles || []).slice(0, 16).map((g, i) => ({ e: mk(`<div class="jp" style="width:110px;height:110px;border-radius:24px;background:#fff;box-shadow:0 12px 26px rgba(0,0,0,.10);font-size:74px;line-height:110px;text-align:center;color:${i % 4 ? INK : RED}">${g}</div>`),
    x: 60 + (i % 8) * 125 + (i > 7 ? 60 : 0), y0: 1500 + (i > 7 ? 420 : 0) + rnd() * 300, v: 260 + rnd() * 160, r: (rnd() - .5) * 30, s: .55 + rnd() * .35 }));
  const logo = mk(`<img src="icon.svg" style="width:260px;height:260px;border-radius:60px;display:block;box-shadow:0 30px 70px rgba(232,32,42,.30),0 10px 24px rgba(0,0,0,.12)">`);
  const name = new Slam('I Love Kanji', { y: 800, size: 124, maxW: 680 });
  const trial = mk('7-DAY FREE TRIAL · LINK IN BIO', 'pill', CAM, `font:900 40px "Inter Display";letter-spacing:-.01em;padding:20px 34px;background:${RED};color:#fff;box-shadow:0 18px 40px rgba(232,32,42,.35)`);
  const follow = mk('+ FOLLOW FOR DAILY KANJI TIPS', 'pill', CAM, `font:800 34px "Inter Display";padding:16px 30px;background:#fff;color:${INK};box-shadow:0 12px 30px rgba(0,0,0,.10)`);
  const gp = mk('Get it on Google Play', 'pill', CAM, `font:800 38px "Inter Display";padding:16px 34px;background:${INK};color:#fff;box-shadow:0 16px 40px rgba(0,0,0,.18)`);
  add(t => {
    if (t < t0) { [bg, logo, trial, follow, gp].forEach(e => T(e, { o: 0 })); drift.forEach(d => T(d.e, { o: 0 })); name.update(t, -9, -8); return; }
    T(bg, { o: clamp(P(t, t0, t0 + .12)) });
    drift.forEach(d => T(d.e, { x: d.x, y: 2050 - ((2050 - d.y0 + (t - t0) * d.v * 1.6) % 2300), r: d.r + (t - t0) * 12, s: d.s, o: .5 * clamp(P(t, t0 + .1, t0 + .4)) }));   // tiles wrap round: the outro never stands still
    const lk = P(t, t0, t0 + .45), beat = t > t0 + .6 ? .06 * Math.exp(-(((t - t0 - .6) % B) / B) * 5) : 0;
    const base = { x: 410, y: 430, o: clamp(lk * 4) };
    if (logoV === 'slam') T(logo, { ...base, s: lerp(2.4, 1, ex(lk)) + beat, r: (1 - ex(lk)) * -12 });
    else if (logoV === 'flip') T(logo, { ...base, ry: lerp(180, 0, eio(lk)), s: 1 + beat });
    else T(logo, { ...base, y: lerp(1100, 430, spring(lk * .9)), r: (1 - eo(lk)) * 20, s: 1 + beat });
    name.update(t, t0 + .15, tE + 1, { inn: 'slam' });
    const pk = spring(P(t, t0 + .35, t0 + .9)); T(trial, { x: 540 - trial.offsetWidth / 2, y: 930, s: Math.min(1.04, pk) * (1 + beat * .6), o: clamp(pk * 3) });
    const fk = spring(P(t, t0 + .6, t0 + 1.1)); T(follow, { x: 540 - follow.offsetWidth / 2, y: 1080, s: fk, o: clamp(fk * 3) });
    const gk = spring(P(t, t0 + .8, t0 + 1.3)); T(gp, { x: 540 - gp.offsetWidth / 2, y: 1200, s: gk, o: clamp(gk * 3) });
  });
  ev(t0 + .35, 'pop'); ev(t0 + .6, 'pop'); ev(t0 + .8, 'pop');
  return tE;
}
function hookWords(words, t0, y = 900) {
  words.forEach((w, i) => slam(w.html, w.t, (i < words.length - 1 ? words[i + 1].t : w.end) - .03, { y: w.y || y, size: w.size || 230, maxW: w.maxW || 640, jp: w.jp, color: w.color, sound: w.sound || 'pop' }, { out: w.out || 'zoom', inn: w.inn || 'slam', tilt: w.tilt || 0, pulse: w.pulse || 0 }));
}
// Hook text from the agent's recipe (D.hookScreen: [{text, at}], *word* = red), else the format's built-in hook.
function screenHook(id, h0, fallback, style, end) {
  const src = (D.hookScreen && D.hookScreen.length) ? D.hookScreen.map(w => ({ t: w.at ? wordTime(id, w.at, h0) : h0, html: w.text.replace(/\*([^*]+)\*/g, '<span class="red">$1</span>') })) : fallback;
  const items = src.map((w, i) => ({ ...style, ...w, ...(i === src.length - 1 ? { end, ...(style.last || {}) } : {}) }));
  items.forEach(w => { if ((w.y || 900) >= 600) { w.size = Math.max(w.size || 230, 104); w.maxW = Math.max(w.maxW || 640, 690); } });   // hook text low on the screen is big: readable muted on a phone (top hooks keep their size: the safe zone starts at y 240)
  for (let i = 1; i < items.length; i++) items[i].t = Math.max(items[i].t, items[i - 1].t + .25);
  hookWords(items, 0); return items;
}
const wordTime = (id, word, t0, last) => { const txt = D.lines[id] || '', lw = word.toLowerCase(), lt = txt.toLowerCase(); const i = last ? lt.lastIndexOf(lw) : lt.indexOf(lw); return t0 + VO(id) * Math.max(0, i) / Math.max(1, txt.length) * .92; };


// ================================================================= EDIT KIT (agent, 2026-12-17: "a TikTok edit, not a slideshow")
// Camera moves that feel like a real edit, all on the video's own time line (work with raw: true videos too):
//   shake(t, str, dur)            impact shake that decays (str 1 = strong)
//   flash(t, {color, dur, o})     a flash frame (white on the drop, red on a fail)
//   punch(t0, t1, {s, x, y})      punch-in zoom that snaps in, holds on the point (x, y) and snaps out
//   whip(t, dir)                  (existing) now with real DIRECTIONAL motion blur; zoomCut(t) gets a zoom blur
//   ramp([[t, rate], ...])        speed ramp: returns f(t) -> story time (slow-mo 0.25, then snap 2.5 …) for your animations
//   wipe(e, t0, dur, dir)         mask reveal of an element (left/right/up/down/circle)
//   toon({...})                   a shaded, outlined cartoon character whose face acts (see below)
const SHAKES = [], PUNCHES = [], FLASHES = [];
const shake = (t, str = 1, dur = .45) => { SHAKES.push({ t, str, dur }); };
const flash = (t, { color = '#ffffff', dur = .3, o = .9 } = {}) => { FLASHES.push({ t, color, dur, o }); };
const APPWIN = [];   // [t0, t1] of every appShow() phone
const punch = (t0, t1, { s = 1.22, x = 540, y = 900 } = {}) => { PUNCHES.push({ t0, t1, s, x, y }); ev(t0 - .06, 'swish'); };
// punchK(t): 0..1 how far a punch-in is zoomed now – fade your headline with o: 1 - punchK(t) (zoomed text would leave the safe zone / cover the hero)
const punchK = t => PUNCHES.reduce((m, p) => Math.max(m, Math.min(ex(P(t, p.t0 - .04, p.t0 + .12)), 1 - eio(P(t, p.t1 - .04, p.t1 + .18)))), 0);
// hud(e): take an element out of the camera (no shake / zoom / whip blur) – steady captions like a phone editor's text layer
const hud = e => { $('root').insertBefore(e, $('flash')); e.dataset.hud = 1; return e; };
function ramp(keys) {            // keys: [[videoTime, rate from then on], ...] (rate 1 before the first key)
  const K = [...keys].sort((a, b) => a[0] - b[0]);
  return t => { let st = 0, pt = 0, r = 1; for (const [kt, kr] of K) { if (t <= kt) break; st += (kt - pt) * r; pt = kt; r = kr; } return st + (t - pt) * r; };
}
function wipe(e, t0, dur = .35, dir = 'left') {
  add(t => { const k = eio(P(t, t0, t0 + dur)), q = ((1 - k) * 100).toFixed(1);
    e.style.clipPath = k >= 1 ? 'none' : dir === 'circle' ? `circle(${(k * 75).toFixed(1)}% at 50% 50%)` : dir === 'left' ? `inset(0 ${q}% 0 0)` : dir === 'right' ? `inset(0 0 0 ${q}%)` : dir === 'up' ? `inset(${q}% 0 0 0)` : `inset(0 0 ${q}% 0)`; });
}
// motion-blur filters (directional Gaussian), used by whips / zoom cuts / your own fast moves: e.style.filter = mblur(px, 'x')
(() => { const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute';
  sv.innerHTML = '<filter id="mbx" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="0 0"/></filter><filter id="mby" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="0 0"/></filter>';
  document.body.appendChild(sv); })();
const mblur = (px, axis = 'x') => { if (px < .6) return 'none'; const f = document.querySelector('#mb' + axis + ' feGaussianBlur'); f.setAttribute('stdDeviation', axis === 'x' ? `${px.toFixed(1)} 0` : `0 ${px.toFixed(1)}`); return `url(#mb${axis})`; };
function editCam(t) {            // -> {x, y, s, r, blur, axis, flash}
  let x = 0, y = 0, s = 1, r = 0, blur = 0, axis = 'x';
  SHAKES.forEach(k => { const d = t - k.t; if (d < 0 || d > k.dur) return; const a = k.str * Math.pow(1 - d / k.dur, 2);
    x += Math.sin(d * 83) * 26 * a; y += Math.cos(d * 71) * 20 * a; r += Math.sin(d * 57) * 1.6 * a; });
  PUNCHES.forEach(p => { if (APPWIN.some(([a, b]) => t > a - .3 && t < b + .3)) return; const k = Math.min(ex(P(t, p.t0, p.t0 + .12)), 1 - eio(P(t, p.t1, p.t1 + .18))); if (k <= 0) return;
    const sz = lerp(1, p.s, k); s *= sz; x += (540 - p.x) * sz * k; y += (900 - p.y) * sz * k;   // the punch point ends up at the centre of the frame (camera origin 540, 900)
    const v = t < p.t0 + .12 ? 1 - P(t, p.t0, p.t0 + .12) : t > p.t1 ? 1 - P(t, p.t1, p.t1 + .18) : 0; blur = Math.max(blur, v * 6); axis = 'y'; });
  WHIPS.forEach(w => { const d = t - w.t; if (d > -.1 && d < .13) blur = Math.max(blur, 60 * (1 - Math.abs(d) / (d < 0 ? .1 : .13))); });
  ZOOMS.forEach(zc => { const d = t - zc; if (d > -.12 && d < .16) { blur = Math.max(blur, 18 * (1 - Math.abs(d) / .16)); axis = 'y'; } });
  let fl = null; FLASHES.forEach(f => { const d = t - f.t; if (d >= 0 && d < f.dur) { const o = f.o * Math.pow(1 - d / f.dur, 1.6); if (!fl || o > fl.o) fl = { o, color: f.color }; } });
  return { x, y, s, r, blur, axis, fl };
}

// glitch(t, {dur, px, sound}) – CHROMATIC GLITCH / RGB split (agent, 2026-12-22): for `dur` s the whole camera layer gets a red and a
// cyan ghost offset sideways by up to `px` (jittering every frame, fading out) plus a sideways jolt – the "signal broke" beat of a
// TikTok edit: a reveal that shouldn't be possible, a twist, a record scratch. Composes with whip/punch motion blur. Sound: 'glitch'.
const GLITCHES = [];
const glitch = (t, { dur = .35, px = 18, sound = true } = {}) => { GLITCHES.push({ t, dur, px }); if (sound) ev(t, 'glitch'); };
const glitchAt = t => { let g = 0, jx = 0; GLITCHES.forEach(k => { const d = t - k.t; if (d < 0 || d > k.dur) return; const a = k.px * Math.pow(1 - d / k.dur, 1.3);
  const j = Math.sin(d * 97 + k.t * 13) * Math.sin(d * 41); if (Math.abs(a * (.55 + .45 * j)) > Math.abs(g)) { g = a * (.55 + .45 * j); jx = a * Math.sign(Math.sin(d * 59)) * .8; } }); return { g, jx }; };

// freeze(t0, t1, {grade, label, sound}) – RECORD-SCRATCH FREEZE FRAME (agent, 2026-12-24): the classic "yep, that's me – you're probably
// wondering how I got here" edit. From t0 to t1 the whole camera layer is graded (desaturated, warm, contrasty, a slow push), a film
// frame with corner marks and a moving scan line sits on top, and a record scratch plays at t0. Returns st(t): STORY time that stops
// during the freeze – drive your animations with st(t) instead of t so everything really stands still (the camera keeps a slow push,
// so the "nothing moves" check is not fooled into a dead frame). grade: 'sepia' | 'mono' | 'cold'. Captions on top stay in colour (hud).
const FREEZES = [];
function freeze(t0, t1, { grade = 'sepia', sound = true, push = .06 } = {}) {
  FREEZES.push({ t0, t1, grade, push });
  if (!freeze.ov) {
    const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;opacity:0';
    e.innerHTML = `<svg width="1080" height="1920" style="position:absolute;left:0;top:0"><g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9">
      <path d="M70 200 L70 120 L150 120"/><path d="M930 120 L1010 120 L1010 200"/><path d="M70 1720 L70 1800 L150 1800"/><path d="M930 1800 L1010 1800 L1010 1720"/></g>
      <rect x="0" y="0" width="1080" height="1920" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="60"/></svg>
      <div class="scan" style="position:absolute;left:0;width:1080px;height:140px;background:linear-gradient(180deg,transparent,rgba(255,255,255,.10),transparent)"></div>
      <div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 2px,transparent 2px 5px)"></div>`;
    $('root').insertBefore(e, $('flash')); freeze.ov = e; const sc = e.querySelector('.scan');
    add(t => { const F = FREEZES.find(f => t >= f.t0 && t < f.t1 + .12); if (!F) { e.style.opacity = 0; return; }
      e.style.opacity = (t < F.t1 ? Math.min(1, (t - F.t0) / .06) : 1 - (t - F.t1) / .12).toFixed(3);
      sc.style.top = ((((t - F.t0) * 900) % 2200) - 200).toFixed(0) + 'px'; });
  }
  if (sound) ev(t0, 'scratch');
  shake(t0, .5, .25);
  return t => { let s = t; FREEZES.forEach(f => { if (t > f.t0) s -= Math.min(t, f.t1) - f.t0; }); return s; };
}
const freezeAt = t => FREEZES.find(f => t >= f.t0 && t < f.t1);

// meter(t0, t1, {x, y, w, label, value, max, warn, color, fmt, sound}) – a HUD SCORE / COUNTER that keeps the question OPEN (agent,
// 2026-12-25: "a visible clock/meter/score keeps the question open"). A label, a ROLLING ODOMETER number (each new value slides in
// from below while the old one slides out, with a tiny overshoot) and a fill bar that glows and turns red past `warn` (0..1 of max),
// with a shake of the bar when it crosses. value(t) -> number (drive it from your story). A 'tick' whenever the shown integer
// changes (≤ 10 per second). The box has class "txt" (the maker checks it like any text), steady above the camera (hud).
// show(t) -> false hides it (e.g. while an appShow() phone is on screen: text may never touch the app).
// Returns { e, v(t) }. Use: const M = meter(1, 8, { label: 'HOURS', value: t => P(t, 1, 8) * 72, max: 72, warn: .7 });
function meter(t0, t1, { x = 190, y = 1300, w = 700, label = '', value = () => 0, max = 100, warn = .8, color = '#ffd84a', fmt = v => String(Math.floor(v)), sound = true, size = 64, show = () => true } = {}) {
  const h = Math.round(size * 1.1);
  const e = mk(`<div style="display:flex;align-items:flex-end;justify-content:space-between;font:900 ${Math.round(size * .62)}px 'Inter Display';letter-spacing:.02em;color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.65)">
      <span>${label}</span><span class="od" style="position:relative;display:inline-block;height:${h}px;min-width:${size * 2.2}px;overflow:hidden;font-size:${size}px;line-height:${h}px;text-align:right;font-variant-numeric:tabular-nums">
      <span class="n0" style="position:absolute;right:0;top:0"></span><span class="n1" style="position:absolute;right:0;top:0"></span></span></div>
    <div style="margin-top:10px;height:24px;border-radius:12px;background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 3px rgba(255,255,255,.55);overflow:hidden">
      <div class="bar" style="height:100%;width:0;border-radius:12px"></div></div>`, 'txt', CAM, `width:${w}px`);
  hud(e); e.dataset.z = 205;
  const n0 = e.querySelector('.n0'), n1 = e.querySelector('.n1'), bar = e.querySelector('.bar');
  let shown = null, prev = '', tChange = -9, lastTick = -9, warned = false; const ticks = [];
  // pre-compute the ticks (the audio events must exist before rendering): sample the value every 1/30 s
  if (sound) { let last = null; for (let t = t0; t <= t1; t += 1 / 30) { const s = fmt(value(t)); if (last !== null && s !== last && t - lastTick >= .1) { ev(t, 'tick'); lastTick = t; } last = s; } }
  for (let t = t0, was = false; t <= t1; t += 1 / 30) { const over = value(t) / max >= warn; if (over && !was) { ev(t, 'error'); ticks.push(t); } was = over; }
  add(t => {
    if (t < t0 || t > t1 || !show(t)) return T(e, { o: 0 });
    const v = value(t), s = fmt(v);
    if (s !== shown) { prev = shown === null ? s : shown; shown = s; tChange = t; }
    const k = back(P(t, tChange, tChange + .16));
    n0.textContent = prev; n1.textContent = shown;
    n0.style.transform = `translateY(${(-k * h).toFixed(1)}px)`; n0.style.opacity = prev === shown ? 0 : (1 - k).toFixed(2);
    n1.style.transform = `translateY(${((1 - k) * h).toFixed(1)}px)`;
    const f = clamp(v / max), hot = f >= warn;
    bar.style.width = (f * 100).toFixed(1) + '%';
    bar.style.background = hot ? 'linear-gradient(90deg,#ff7a3a,#e8202a)' : `linear-gradient(90deg,${shade(color, -.2)},${color})`;
    bar.style.boxShadow = `0 0 ${hot ? 26 + 12 * Math.sin(t * 18) : 14}px ${hot ? '#ff3a2a' : color}`;
    n1.style.color = hot ? '#ff5a4a' : '#ffffff';
    const sh = ticks.reduce((m, a) => Math.max(m, 1 - P(t, a, a + .35)), 0) * (t >= ticks[0] ? 1 : 0);
    const kin = ex(P(t, t0, t0 + .25));
    T(e, { x: x + Math.sin(t * 70) * 10 * sh, y: y + (1 - kin) * 40, o: kin * (1 - P(t, t1 - .15, t1)) });
  });
  return { e, v: value };
}

// stopwatch(t0, t1, {x, y, size, run, limit, label, show}) – a real STOPWATCH on the HUD (agent, 2026-12-26): a chrome dial with
// a crown button, 60 minor ticks, a sweeping red second hand (with a tiny overshoot on every tick), a sub-dial and a digital
// readout "00:07.4". run(t) -> elapsed seconds (drive it from the story: stop it, speed it, run it backwards). Past `limit`
// (seconds) the face turns red, the hand trembles and it plays 'error' once. A 'tick' on every whole second. The readout has
// class "txt" (checked like any text); the dial is decoration. show(t) -> false hides it (while the app is on screen).
// Use: const W = stopwatch(1, 9, { x: 700, y: 300, run: t => Math.max(0, t - 1), limit: 7 });
function stopwatch(t0, t1, { x = 700, y = 300, size = 240, run = t => Math.max(0, t - t0), limit = 1e9, label = '', show = () => true, sound = true } = {}) {
  const S = size, c = S / 2, R = S * .44;
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 2 * Math.PI, r0 = i % 5 ? R * .9 : R * .8;
    return `<line x1="${c + Math.sin(a) * r0}" y1="${c - Math.cos(a) * r0}" x2="${c + Math.sin(a) * R * .97}" y2="${c - Math.cos(a) * R * .97}" stroke="#1a1a22" stroke-width="${i % 5 ? 2 : 5}"/>`; }).join('');
  const e = mk(`<svg width="${S}" height="${S * 1.16}" viewBox="0 ${-S * .16} ${S} ${S * 1.16}"><defs>
      <radialGradient id="swf" cx=".4" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#e6e8f0"/><stop offset="1" stop-color="#b8bccc"/></radialGradient>
      <linearGradient id="swc" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#8a90a4"/><stop offset="1" stop-color="#3a3e4e"/></linearGradient></defs>
    <rect x="${c - S * .07}" y="${-S * .14}" width="${S * .14}" height="${S * .12}" rx="${S * .03}" fill="url(#swc)" stroke="#111" stroke-width="4" class="crown"/>
    <circle cx="${c}" cy="${c}" r="${S * .49}" fill="url(#swc)" stroke="#111" stroke-width="5"/>
    <circle class="face" cx="${c}" cy="${c}" r="${R}" fill="url(#swf)" stroke="#222" stroke-width="3"/>${ticks}
    <circle cx="${c}" cy="${c + R * .42}" r="${R * .22}" fill="none" stroke="#555" stroke-width="2"/><line class="sub" x1="${c}" y1="${c + R * .42}" x2="${c}" y2="${c + R * .26}" stroke="#333" stroke-width="4" stroke-linecap="round"/>
    <g class="hand"><line x1="${c}" y1="${c + R * .18}" x2="${c}" y2="${c - R * .9}" stroke="#e8202a" stroke-width="6" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="${S * .04}" fill="#e8202a" stroke="#111" stroke-width="3"/></g>
    <ellipse cx="${c - R * .35}" cy="${c - R * .45}" rx="${R * .45}" ry="${R * .2}" fill="rgba(255,255,255,.35)" transform="rotate(-30 ${c - R * .35} ${c - R * .45})"/></svg>`, '', CAM, `width:${S}px`);
  const rd = mk(`<div style="font:900 ${Math.round(S * .2)}px 'Inter Display';font-variant-numeric:tabular-nums;color:#fff;text-align:center;text-shadow:0 4px 0 rgba(0,0,0,.7);width:${S}px">${label}<span class="n">00:00.0</span></div>`, 'txt', CAM, `width:${S}px`);
  hud(e); hud(rd); e.dataset.z = 204; rd.dataset.z = 205;
  const hand = e.querySelector('.hand'), sub = e.querySelector('.sub'), face = e.querySelector('.face'), crown = e.querySelector('.crown'), n = rd.querySelector('.n');
  if (sound) { let last = -1, was = false; for (let t = t0; t <= t1; t += 1 / 30) { const r = run(t), s = Math.floor(r); if (s !== last && last >= 0 && t - t0 > .05) ev(t, 'tick'); last = s;
      const over = r >= limit; if (over && !was) ev(t, 'error'); was = over; } }
  add(t => {
    if (t < t0 || t > t1 || !show(t)) { T(e, { o: 0 }); return T(rd, { o: 0 }); }
    const r = Math.max(0, run(t)), sec = Math.floor(r), f = r - sec, hot = r >= limit;
    const a = (sec + back(clamp(f / .12))) * 6 + (hot ? Math.sin(t * 60) * 2.5 : 0);
    hand.setAttribute('transform', `rotate(${a.toFixed(2)} ${c} ${c})`); sub.setAttribute('transform', `rotate(${(r / 60 * 360).toFixed(1)} ${c} ${c + R * .42})`);
    face.setAttribute('fill', hot ? '#ffb0a8' : 'url(#swf)'); crown.setAttribute('y', String(-S * .14 + (t - t0 < .15 ? S * .04 : 0)));
    const m = Math.floor(r / 60); n.textContent = `${String(m).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}.${Math.floor(f * 10)}`;
    n.style.color = hot ? '#ff5a4a' : '#ffffff';
    const kin = back(P(t, t0, t0 + .3)), sh = hot ? Math.sin(t * 50) * 4 : 0;
    T(e, { x: x + sh, y: y + (1 - kin) * -60, s: .6 + .4 * kin, o: clamp(kin * 1.5) * (1 - P(t, t1 - .15, t1)) });
    T(rd, { x, y: y + S * 1.18 + 8, o: clamp(kin * 1.5) * (1 - P(t, t1 - .15, t1)) });
  });
  return { e, rd, run };
}

// scorecard(t0, t1, {x, y, w, title, rows, r, show}) – a HANDWRITTEN TEST CARD on lined notebook paper (agent, 2026-12-27; copied
// from the "pen review" format: a hand writes a rubric line by line and every line ends in a score – each line is a new small
// question "pass or fail?"). rows: [{label, at, score, scoreAt, ok, hl}] – the label writes itself in at `at` (a pen reveal, left to
// right, ~0.5 s, 'brush' sound), the score is stamped at `scoreAt` ('stamp', green ✓ when ok === true, red ✗ when ok === false,
// plain when null), a yellow highlighter swipe runs over the label at `hl`. score may be a function (t) -> string (a score that
// changes: '2/10' → '10/10' re-stamps). One element with class "txt" (checked like any text) on the HUD; keep w ≤ 740 and the
// card inside the safe zone (y 236–1444). show(t) -> false hides it (e.g. while the app is on screen). Returns { e, pen(t) -> [x, y] | null }
// (where the pen tip is now – put your own pen/hand there).
function scorecard(t0, t1, { x = 170, y = 330, w = 740, title = '', rows = [], r = -2, show = () => true, size = 54, ink = '#1a1a2e' } = {}) {
  const lh = Math.round(size * 1.55), top = title ? Math.round(size * 1.75) : 20, H = top + rows.length * lh + 40;
  const lines = Array.from({ length: Math.ceil(H / lh) + 1 }, (_, i) => `<div style="position:absolute;left:0;right:0;top:${top + (i + 1) * lh - 6}px;height:2px;background:rgba(70,110,200,.28)"></div>`).join(''), rowY = i => top + i * lh + Math.round((lh - size * 1.2) / 2);
  const e = mk(`<div style="position:relative;width:${w}px;height:${H}px;border-radius:10px;background:linear-gradient(180deg,#fffdf6,#f4efe0);box-shadow:0 30px 60px rgba(0,0,0,.35),0 0 0 2px rgba(0,0,0,.08);overflow:hidden">
      ${lines}<div style="position:absolute;left:84px;top:0;bottom:0;width:3px;background:rgba(232,32,42,.45)"></div>
      ${title ? `<div class="ti" style="position:absolute;left:100px;top:${Math.round(size * .25)}px;font:900 ${Math.round(size * 1.05)}px 'Inter Display';color:${ink};letter-spacing:.02em;transform:rotate(-1deg)">${title}</div>` : ''}
      ${rows.map((rw, i) => `<div class="hl${i}" style="position:absolute;left:96px;top:${rowY(i) + size * .25}px;height:${size * .8}px;width:0;background:rgba(255,214,40,.75);border-radius:6px;mix-blend-mode:multiply"></div>
        <div class="lb${i}" style="position:absolute;left:100px;top:${rowY(i)}px;font:800 italic ${size}px 'Inter Display';color:${ink};white-space:nowrap;clip-path:inset(0 100% 0 0)">${rw.label}</div>
        <div class="sc${i}" style="position:absolute;right:28px;top:${rowY(i) - size * .06}px;font:900 ${Math.round(size * 1.08)}px 'Inter Display';white-space:nowrap;opacity:0"></div>`).join('')}</div>`, 'txt', CAM, `width:${w}px`);
  hud(e); e.dataset.z = 190;
  const R = rows.map((rw, i) => ({ ...rw, lb: e.querySelector('.lb' + i), sc: e.querySelector('.sc' + i), hlE: e.querySelector('.hl' + i), wd: 0, last: null, tS: -9 }));
  R.forEach(rw => { if (rw.at !== undefined) ev(rw.at, 'brush'); if (rw.scoreAt !== undefined) ev(rw.scoreAt, 'stamp'); if (rw.hl !== undefined) ev(rw.hl, 'swish'); });
  let pen = null;
  add(t => {
    pen = null;
    if (t < t0 || t > t1 || !show(t)) return T(e, { o: 0 });
    R.forEach((rw, i) => {
      if (!rw.wd) rw.wd = rw.lb.scrollWidth || 300;
      const k = rw.at === undefined ? 1 : eio(P(t, rw.at, rw.at + .5));
      rw.lb.style.clipPath = `inset(0 ${((1 - k) * 100).toFixed(1)}% 0 0)`;
      if (k > 0 && k < 1) pen = [x + 100 + rw.wd * k, y + rowY(i) + size * .9];
      rw.hlE.style.width = rw.hl === undefined ? '0px' : (eo(P(t, rw.hl, rw.hl + .3)) * (rw.wd + 12)).toFixed(0) + 'px';
      const on = rw.scoreAt !== undefined && t >= rw.scoreAt;
      const s = !on ? '' : typeof rw.score === 'function' ? rw.score(t) : rw.score;
      if (s !== rw.last) { rw.last = s; rw.tS = t; }
      const ok = typeof rw.ok === 'function' ? rw.ok(t) : rw.ok;
      rw.sc.innerHTML = s + (ok === true ? ' <span style="color:#1aa64a">✓</span>' : ok === false ? ' <span style="color:#e8202a">✗</span>' : '');
      rw.sc.style.color = ok === false ? '#e8202a' : ok === true ? '#138a3a' : ink;
      const ks = back(P(t, rw.tS, rw.tS + .22));
      rw.sc.style.opacity = on ? 1 : 0; rw.sc.style.transform = `scale(${(1.8 - .8 * ks).toFixed(3)}) rotate(${(-8 + 4 * ks).toFixed(1)}deg)`;
    });
    const kin = back(P(t, t0, t0 + .35));
    T(e, { x, y: y + (1 - kin) * 80, r: r + Math.sin(t * 1.3) * .4, o: clamp(kin * 2) * (1 - P(t, t1 - .15, t1)) });
  });
  return { e, pen: () => pen };
}

// chips(words, t0, t1, {x, y, w, size, step, show, state, at}) – KINETIC WORD CHIPS (agent, 2026-12-29; from @duolingo's "I want a
// hamburger" 3.6M views: the character's speech is a row of white word tiles that drop in one by one on the beat – the viewer reads
// it like a game). Each word is a pill with a hard bottom edge that lands with a spring + a 'tick'; chip i lands at at(i) (default
// t0 + i * step). state(t, i) -> 'ok' (green) | 'bad' (red + shake) | 'pick' (yellow ring, lifted) | 'dim' | '' re-colours a chip – a
// choice the viewer plays along with (the right button, the right meaning). Japanese in a chip: wrap it in <span class="jp">.
// Rows wrap inside w and stay centred; one element with class "txt" (checked like any text), steady on the HUD. show(t) -> false hides
// it (while the app is on screen). Returns { e, end } (end = when the last chip has landed).
function chips(words, t0, t1, { x = 540, y = 300, w = 760, size = 58, step = .16, show = () => true, state = () => '', at, dark = false } = {}) {
  const e = mk(`<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:${Math.round(size * .28)}px ${Math.round(size * .22)}px">${words.map((wd, i) =>
    `<span class="ch${i}" style="display:inline-block;padding:${Math.round(size * .2)}px ${Math.round(size * .38)}px;border-radius:${Math.round(size * .34)}px;background:#fff;color:#2b2b33;
      font:800 ${size}px 'Inter Display';letter-spacing:-.01em;white-space:nowrap;border:3px solid #dedee6;box-shadow:0 ${Math.round(size * .12)}px 0 #c9c9d3${dark ? ',0 18px 30px rgba(0,0,0,.35)' : ''}">${wd}</span>`).join('')}</div>`,
    'txt', CAM, `width:${w}px`);
  hud(e); e.dataset.z = 206;
  const C = words.map((_, i) => ({ el: e.querySelector('.ch' + i), t: at ? at(i) : t0 + i * step, st: '', tSt: -9 }));
  C.forEach(c => ev(c.t, 'tick'));
  const look = { ok: ['#d7ffb8', '#58a700', '#58a700'], bad: ['#ffdfe0', '#ea2b2b', '#ea2b2b'], pick: ['#fff6c8', '#ffb100', '#e0a000'], dim: ['#f0f0f4', '#b8b8c4', '#d0d0d8'], '': ['#ffffff', '#2b2b33', '#c9c9d3'] };
  add(t => {
    if (t < t0 || t > t1 || !show(t)) return T(e, { o: 0 });
    C.forEach((c, i) => {
      const s = state(t, i) || ''; if (s !== c.st) { c.st = s; c.tSt = t; }
      const k = spring(P(t, c.t, c.t + .45)), on = t >= c.t, L = look[s] || look[''];
      const sh = s === 'bad' ? Math.sin((t - c.tSt) * 60) * 9 * (1 - P(t, c.tSt, c.tSt + .45)) : 0, lift = s === 'pick' || s === 'ok' ? -8 * back(P(t, c.tSt, c.tSt + .25)) : 0;
      c.el.style.opacity = on ? clamp(P(t, c.t, c.t + .08)) * (s === 'dim' ? .55 : 1) : 0;
      c.el.style.transform = `translate(${sh.toFixed(1)}px,${((1 - Math.min(1, k)) * -70 + lift).toFixed(1)}px) scale(${(.55 + .45 * k).toFixed(3)}) rotate(${((1 - Math.min(1, k)) * (i % 2 ? 9 : -9)).toFixed(1)}deg)`;
      c.el.style.background = L[0]; c.el.style.color = L[1]; c.el.style.borderColor = s ? L[1] : '#dedee6'; c.el.style.boxShadow = `0 ${Math.round(size * .12)}px 0 ${L[2]}`;
    });
    T(e, { x: x - w / 2, y, o: 1 - P(t, t1 - .12, t1) });
  });
  return { e, end: Math.max(t0, ...C.map(c => c.t)) + .45 };
}

// panels(t0, t1, {n, y, h, slant, gap, colors, ink, step, lines, from}) – MANGA SPLIT PANELS (agent, 2026-12-29; from @duolingo
// "iced tea", 5.5M: the stare-down cut into slanted side-by-side panels, each a close-up). The band y..y+h splits into n slanted
// vertical panels separated by black gutters; panel i slams in from above / below (alternating, or `from` 'left' | 'right' | 'top'),
// one after another every `step` s with a swish (a hit on the last), each with its own colour + speed lines, its content slowly
// pushing in so it never sits still; at t1 they slide out. Returns { inner: [div, …], e } – put close-ups into a panel with
// inner[i].appendChild(el) (a toon's .e, an mk() element): the child keeps FRAME coordinates (T(el, {x, y}) as usual) and is clipped
// to its panel. Lives in the camera (shakes/punches with the scene). Not text, so it never trips the text checks.
function panels(t0, t1, { n = 2, y = 470, h = 900, slant = 90, gap = 16, colors = ['#ff4a6a', '#4ad8ff', '#ffd84a'], ink = '#0d0d12', step = .14, lines = true, from = 'alt' } = {}) {
  const W = 1080 / n, back = mk('', '', CAM, `width:1120px;height:${h + 2 * gap}px;background:${ink}`);
  const P_ = Array.from({ length: n }, (_, i) => {
    const sl = s => (s === 0 ? -40 : s === n ? 1120 : s * W), x0 = sl(i), x1 = sl(i + 1);
    const tl = x0 + (i ? slant / 2 + gap / 2 : 0), bl = x0 - (i ? slant / 2 - gap / 2 : 0), tr = x1 + (i < n - 1 ? slant / 2 - gap / 2 : 0), br = x1 - (i < n - 1 ? slant / 2 + gap / 2 : 0);
    const c = colors[i % colors.length], ln = lines ? `,repeating-linear-gradient(${i % 2 ? 100 : 80}deg,rgba(255,255,255,0) 0 26px,rgba(255,255,255,.16) 26px 30px)` : '';
    const e = mk('', '', CAM, `width:1080px;height:${h}px;overflow:hidden;clip-path:polygon(${tl}px 0,${tr}px 0,${br}px ${h}px,${bl}px ${h}px);background:radial-gradient(ellipse 70% 60% at ${(x0 + x1) / 2}px 45%,${shade(c, .25)} 0,${c} 55%,${shade(c, -.35)} 100%)${ln}`);
    const inner = document.createElement('div'); inner.style.cssText = `position:absolute;left:0;top:${-y}px;width:1080px;height:1920px;transform-origin:${(x0 + x1) / 2}px ${y + h / 2}px`; e.appendChild(inner);
    const ti = t0 + i * step, dir = from === 'left' ? [-1, 0] : from === 'right' ? [1, 0] : from === 'top' ? [0, -1] : [0, i % 2 ? 1 : -1];
    if (i === n - 1) ev(ti, 'hit', { str: .8 }); else ev(ti, 'swish');
    return { e, inner, ti, dir };
  });
  add(t => {
    const on = t >= t0 && t <= t1 + .3;
    T(back, { x: -20, y: y - gap, o: on && t >= t0 ? clamp(P(t, t0, t0 + .06)) * (1 - P(t, t1 + .1, t1 + .3)) : 0 });
    P_.forEach(p => { if (!on || t < p.ti) return T(p.e, { o: 0 });
      const kin = eo(P(t, p.ti, p.ti + .22)), kout = eio(P(t, t1, t1 + .25)), m = (1 - kin) + kout;
      T(p.e, { x: p.dir[0] * m * 1100, y: y + p.dir[1] * m * (h + 200), o: 1 });
      p.inner.style.transform = `scale(${(1.12 - .1 * P(t, p.ti, t1)).toFixed(4)})`; });
  });
  if (P_.length) shake(P_[P_.length - 1].ti, .5, .3);
  return { inner: P_.map(p => p.inner), e: P_.map(p => p.e), end: t0 + (n - 1) * step + .22 };
}

// stencil(segs, t0, {x, y, size, board, paint, tape, lay, spray, peel, step, width, show}) – a MASKING-TAPE STENCIL
// (agent, 2026-12-30, from @kaydeechurch's sticker → spray → peel table makeover, 1.7M): straight tape strips are laid one by one
// (segs = [[x0, y0, x1, y1], ...] in a 0..100 box, each strip rolls out from x0,y0 with a brush tick), a spray coat mists over the
// board (paint opacity grows, mist puffs drift, whoosh hiss), then each strip PEELS from its start to its end – a curled, shaded
// lifted end follows the peel front with a shadow under it (swish) – and leaves the unpainted board colour: the hidden shape appears.
// Times: lay = [t, t2] (strips spread over it), spray = [t, t2], peel = [t, t2]. place(t) -> {x, y, s, r} moves the board later (it scales around its centre). The board is the element; returns {e, peeled(t) 0..1,
// sprayed(t) 0..1, tip(t) -> {x, y} (the frame position of the strip being laid or peeled – put a hand there)}.
function stencil(segs, t0, { x = 140, y = 520, size = 800, board = '#f4efe6', paint = '#e8344a', tape = '#e9d7a4', lay = [0, 1], spray = [1.2, 2.2], peel = [2.6, 4],
  width = 7.5, show = () => true, round = 26, place = null } = {}) {
  const ns = 'http://www.w3.org/2000/svg', L = s => Math.hypot(s[2] - s[0], s[3] - s[1]);
  const e = mk(`<svg width="${size}" height="${size}" viewBox="-4 -4 108 108" style="overflow:visible"><defs>
      <filter id="stN"><feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <linearGradient id="stC" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="${tape}"/><stop offset="1" stop-color="#a88a50"/></linearGradient></defs>
    <rect x="-4" y="-4" width="108" height="108" rx="${round / 10}" fill="${board}" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>
    <rect class="stP" x="-4" y="-4" width="108" height="108" rx="${round / 10}" fill="${paint}" opacity="0"/>
    <rect class="stG" x="-4" y="-4" width="108" height="108" rx="${round / 10}" fill="${paint}" filter="url(#stN)" opacity="0"/>
    <g class="stK"></g><g class="stT"></g><g class="stL"></g></svg>`);
  const gK = e.querySelector('.stK'), gT = e.querySelector('.stT'), gL = e.querySelector('.stL'), pR = e.querySelector('.stP'), pG = e.querySelector('.stG');
  const n = segs.length, S = segs.map((s, i) => {
    const mkL = (g, st, w) => { const l = document.createElementNS(ns, 'line'); ['x1', 'y1', 'x2', 'y2'].forEach((a, j) => l.setAttribute(a, s[j])); l.setAttribute('stroke', st); l.setAttribute('stroke-width', w); l.setAttribute('stroke-linecap', 'butt'); g.appendChild(l); return l; };
    const clean = mkL(gK, board, width), tp = mkL(gT, tape, width), over = mkL(gT, paint, width);   // solid colours: a gradient on a vertical/horizontal line has a 0-size box and vanishes
    const len = L(s); [clean, tp, over].forEach(l => { l.setAttribute('stroke-dasharray', `${len} ${len + 1}`); });
    const curl = document.createElementNS(ns, 'g'); curl.innerHTML = `<rect x="0" y="${-width / 2}" width="${width * 1.6}" height="${width}" fill="rgba(0,0,0,.28)" transform="translate(1.2 1.6)"/><rect x="0" y="${-width / 2}" width="${width * 1.6}" height="${width}" fill="url(#stC)" stroke="rgba(90,60,20,.5)" stroke-width=".4"/>`;
    gL.appendChild(curl);
    const tl = lay[0] + (lay[1] - lay[0]) * i / n, tl2 = tl + (lay[1] - lay[0]) / n * .85, tp0 = peel[0] + (peel[1] - peel[0]) * i / n, tp1 = tp0 + (peel[1] - peel[0]) / n * .85;
    ev(tl, 'brush'); ev(tp0, 'swish');
    return { s, len, clean, tp, over, curl, tl, tl2, tp0, tp1, ang: Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI };
  });
  for (let t = spray[0]; t < spray[1]; t += .28) ev(t, 'whoosh', { dir: 1 });
  const sprayed = t => eio(P(t, spray[0], spray[1])), peeled = t => P(t, peel[0], peel[1]);
  const puffs = Array.from({ length: 7 }, (_, i) => mk(`<div style="width:${360 + i * 40}px;height:${360 + i * 40}px;border-radius:50%;background:radial-gradient(circle,${paint}88 0,${paint}00 65%);filter:blur(6px)"></div>`));
  add(t => {
    const on = show(t); if (!on) { T(e, { o: 0 }); puffs.forEach(p => T(p, { o: 0 })); return; }
    const pl = place ? place(t) : { x, y }; T(e, { x: pl.x, y: pl.y, s: pl.s || 1, r: pl.r || 0, o: 1 });
    const k = sprayed(t); pR.setAttribute('opacity', (k * .96).toFixed(3)); pG.setAttribute('opacity', (k * .9).toFixed(3));
    S.forEach(q => {
      const kl = eo(P(t, q.tl, q.tl2)), kp = eio(P(t, q.tp0, q.tp1)), vis = kl > 0 && kp < 1;
      // tape: drawn from 0 to kl·len, then peeled from the start: the remaining part is [kp·len, len]
      const a = kp * q.len, b = kl * q.len;
      [q.tp, q.over].forEach(l => { l.setAttribute('stroke-dasharray', `0 ${a.toFixed(2)} ${Math.max(0, b - a).toFixed(2)} ${q.len + 2}`); l.style.visibility = vis ? 'visible' : 'hidden'; });
      q.over.setAttribute('opacity', (k * .93).toFixed(3));
      q.clean.style.visibility = 'visible';
      const lifting = kp > 0 && kp < 1, fx = q.s[0] + (q.s[2] - q.s[0]) * kp, fy = q.s[1] + (q.s[3] - q.s[1]) * kp;
      q.curl.style.visibility = lifting ? 'visible' : 'hidden';
      if (lifting) q.curl.setAttribute('transform', `translate(${fx.toFixed(2)} ${fy.toFixed(2)}) rotate(${(q.ang + 180 - 28 * Math.sin(kp * Math.PI)).toFixed(1)}) scale(${(1 + .25 * Math.sin(kp * Math.PI)).toFixed(3)} 1)`);
    });
    puffs.forEach((p, i) => { const tt = P(t, spray[0] + i * .1, spray[1] + .5), o = tt > 0 && tt < 1 ? Math.sin(tt * Math.PI) * .55 : 0;
      T(p, { x: x + size * (.1 + (i * .37) % .8) - 200 + Math.sin(t * 2 + i) * 40, y: y + size * (.15 + (i * .53) % .7) - 200 - tt * 120, s: .8 + tt * .7, o }); });
  });
  const tip = t => { const q = S.find(q => t >= q.tl && t < q.tl2) || S.find(q => t >= q.tp0 && t < q.tp1); if (!q) return null;
    const k = t < q.tl2 && t >= q.tl ? eo(P(t, q.tl, q.tl2)) : eio(P(t, q.tp0, q.tp1));
    const u = (q.s[0] + (q.s[2] - q.s[0]) * k + 4) / 108 * size, v = (q.s[1] + (q.s[3] - q.s[1]) * k + 4) / 108 * size; return { x: x + u, y: y + v }; };
  return { e, peeled, sprayed, tip };
}

// appTitle(A, html, t0, t1, {y, size, color, w, css}) – the one headline line above an appShow() phone that can NEVER touch the app
// (agent, 2026-12-18: 12-18 video 3 was rejected for "text covers the app" – a headline faded with 1 - zoomK was still >50 % visible
// while the phone already grew into it). Hidden hard (o 0) while the phone zooms, while a punch-in runs, while the phone enters, and
// whenever the phone's real box comes within 40 px of the headline. Returns the element.
function appTitle(A, html, t0, t1, { y = 280, size = 62, color = INK, w = 720, css = '' } = {}) {
  const e = txt(html, { w, size, color, css });
  add(t => {
    if (t < t0 + .45 || t > t1 - .25 || A.zoomK(t) > .001 || punchK(t) > .001) return T(e, { o: 0 });
    const k = ex(P(t, t0 + .45, t0 + .7));
    let clear = true; try { const p = A.e.getBoundingClientRect(), r = e.getBoundingClientRect(); if (p.width > 4 && r.height > 4 && p.top < r.bottom + 40 && p.bottom > r.top - 40) clear = false; } catch (_) {}
    T(e, { x: 540 - w / 2, y: y + (1 - k) * 30, o: clear ? Math.max(k, k > .02 ? .55 : 0) : 0 });
  });
  return e;
}
// leak(t, {dur, colors, dir}) – a film light leak: a warm blurred glow that sweeps across the frame (screen blend), for the drop /
// a scene change / a memory (agent, 2026-12-18). Sits above the camera (no shake), below the flash frame.
function leak(t0, { dur = .9, colors = ['#ff9a3c', '#ff3c7a', '#ffe07a'], dir = 1, o = .75 } = {}) {
  const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:1600px;height:2400px;pointer-events:none;mix-blend-mode:screen;opacity:0;filter:blur(40px);
    background:radial-gradient(ellipse 38% 30% at 35% 40%,${colors[0]} 0,transparent 70%),radial-gradient(ellipse 30% 42% at 65% 60%,${colors[1]} 0,transparent 70%),radial-gradient(ellipse 22% 22% at 50% 30%,${colors[2]} 0,transparent 70%)`;
  $('root').insertBefore(e, $('flash'));
  add(t => { const k = P(t, t0, t0 + dur); if (k <= 0 || k >= 1) { e.style.opacity = 0; return; }
    e.style.opacity = (o * Math.sin(k * Math.PI)).toFixed(3); e.style.transform = `translate(${(dir * (k * 1400 - 1100)).toFixed(0)}px,${(-240 + k * 120).toFixed(0)}px) rotate(${(dir * 12).toFixed(1)}deg)`; });
  ev(t0, 'swish');
}

// impact(t, {x, y, dur, color, ink, invert}) – an anime IMPACT FRAME (agent, 2026-12-19): radial speed lines converge on (x, y)
// for ~.45 s, the first 2 frames inverted (black ↔ white flash), plus a hit + shake. The "holy" beat of a TikTok edit: the reveal,
// the monster's roar, the moment the answer lands. Above the camera (steady), below the flash frame. (x, y) in frame pixels.
function impact(t0, { x = 540, y = 900, dur = .45, color = '#ffffff', ink = '#111014', invert = true, n = 46, str = .9 } = {}) {
  const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', 1080); sv.setAttribute('height', 1920); sv.setAttribute('viewBox', '0 0 1080 1920');
  sv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;opacity:0';
  let s2 = Math.floor(t0 * 1000) + 7; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  const rays = Array.from({ length: n }, (_, i) => { const a = (i + r2() * .6) / n * 6.2832, w = .012 + r2() * .03, r0 = 260 + r2() * 260;
    const p = (ang, r) => `${(x + Math.cos(ang) * r).toFixed(0)} ${(y + Math.sin(ang) * r).toFixed(0)}`;
    return `<path d="M${p(a - w, 2400)} L${p(a, r0)} L${p(a + w, 2400)}Z" fill="${i % 3 ? ink : color}"/>`; }).join('');
  sv.innerHTML = `<g class="rays">${rays}</g>`;
  $('root').insertBefore(sv, $('flash'));
  const g = sv.querySelector('.rays');
  add(t => { const d = t - t0; if (d < 0 || d > dur) { sv.style.opacity = 0; return; }
    const k = d / dur; sv.style.opacity = (1 - Math.pow(k, 2)).toFixed(3);
    g.setAttribute('transform', `translate(${x} ${y}) scale(${(1 + .25 * Math.sin(d * 60) * (1 - k)).toFixed(3)}) translate(${-x} ${-y})`);  });
  if (!impact.L) { impact.L = []; add(t => { $('root').style.filter = impact.L.some(a => t >= a && t < a + .07) ? 'invert(1)' : ''; }); }
  if (invert) impact.L.push(t0);
  hit(t0, str, y); shake(t0, str, .5);
}

// storm(items, t0, t1, {...}) – OBJECT STORM (agent, 2026-12-31): a rain/burst of real objects (bills, cards, kanji tiles,
// petals) falling through the frame in 3 depth layers – near ones big, fast and blurred, far ones small and soft, each one
// tumbling (rotate + a 3D flip on rotateY) and swaying. From @ryanair "what passengers expect for €19.99" (1.3M): the payoff is
// a money storm filling the cabin. items: html strings (cycled); burst: the first .35 s explodes out of (bx, by) before gravity
// takes over (a "jackpot" pop) – or null for plain rain. Under the HUD (CAM layer) by default; returns {els, k(t)} (k = density 0..1).
function storm(items, t0, t1, { n = 42, burst = null, from = -260, to = 2150, depth = [.45, 1.35], speed = 1, spin = 1, sway = 70,
  fade = .3, parent = CAM, sound = true, front = true } = {}) {
  let sd = Math.floor(t0 * 977) + 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P0 = Array.from({ length: n }, (_, i) => ({ html: items[i % items.length], x: r() * 1180 - 50, d: r(), ph: r() * 6.28,
    v: (680 + r() * 520), rs: (r() - .5) * 360 * spin, fs: (1.5 + r() * 2.5) * spin, delay: r() * (burst ? .12 : Math.min(1.2, (t1 - t0) * .5)),
    ang: r() * 6.2832, pw: 900 + r() * 900 })).sort((a, b) => a.d - b.d);
  const els = P0.map(p => mk(`<div style="display:inline-block">${p.html}</div>`, '', parent));
  if (sound) { ev(t0, burst ? 'hit' : 'whoosh'); if (t1 - t0 > 1.2) ev(t0 + .5, 'swish'); }
  const k = t => clamp(P(t, t0, t0 + .25) * (1 - P(t, t1 - fade, t1)), 0, 1);
  add(t => P0.forEach((p, i) => { const e = els[i], d = t - t0 - p.delay;
    if (t < t0 || t > t1 || d < 0) { T(e, { o: 0 }); return; }
    const sc = lerp(depth[0], depth[1], p.d), sp = p.v * speed * (.55 + .7 * p.d);
    let x, y;
    if (burst) { const out = 1 - Math.exp(-d * 6); x = burst[0] + Math.cos(p.ang) * p.pw * out * (.5 + p.d * .6);
      y = burst[1] + Math.sin(p.ang) * p.pw * out * .7 - 500 * out + 900 * d * d * speed; }
    else { const span = to - from; y = from + ((d * sp + p.x * 1.7) % span); x = p.x; }
    x += Math.sin(t * 1.7 + p.ph) * sway * (.5 + p.d);
    const fast = burst ? Math.max(0, 1 - d * 3) : 0;
    T(e, { x: x - 60 * sc, y, s: sc, r: p.rs * d + p.ph * 20, ry: Math.sin(d * p.fs + p.ph) * 75, o: k(t) * (.55 + .45 * p.d),
      blur: Math.abs(p.d - .55) * 7 + fast * 6 + (p.d > .9 ? 3 : 0) });
  }));
  return { els, k };
}

// dof(keys, {max}) – RACK FOCUS / depth of field (agent, 2026-12-20): keys [[t, focusDepth], ...] (depth 0 = nearest, 1 = farthest);
// returns F(t, depth) -> blur px for a layer at that depth: T(e, {..., blur: F(t, .8)}). The focus glides between keys (eased), so a
// shot can pull from the foreground character to the thing behind them – the cinematic "look over there" move. A swish on each pull.
function dof(keys, { max = 16, dur = .35, sound = true } = {}) {
  const K = [...keys].sort((a, b) => a[0] - b[0]);
  if (sound) K.slice(1).forEach(k => ev(k[0], 'swish'));
  const focus = t => { let f = K.length ? K[0][1] : 0; for (let i = 1; i < K.length; i++) { const k = eio(P(t, K[i][0], K[i][0] + dur)); f = lerp(f, K[i][1], k); } return f; };
  return (t, depth) => Math.min(max, Math.abs(depth - focus(t)) * max * 1.6);
}
// vignette({o, color}) – a cinematic vignette above the camera (steady), so a scene has light and depth, not a flat colour.
function vignette({ o = .55, color = '0,0,0', t0 = -1, t1 = 999 } = {}) {
  const e = document.createElement('div'); e.style.cssText = `position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;background:radial-gradient(ellipse 75% 60% at 50% 48%,transparent 55%,rgba(${color},${o}) 100%)`;
  $('root').insertBefore(e, $('flash')); add(t => { e.style.opacity = t >= t0 && t <= t1 ? 1 : 0; }); return e;
}

// iris(t0, t1, {x, y, r, o, color, ring}) – IRIS SPOTLIGHT / freeze-frame callout (agent, 2026-12-23): the frame darkens everywhere
// except a circle that closes in from the whole frame onto (x, y) in .3 s, holds (a ring pulses round it), then opens again at t1.
// The "wait, hold on – who's THAT?" edit: pause on a detail and point at it. (x, y) may be functions of t to follow a moving thing.
// Above the camera (steady), below the flash frame. A stamp on the close, a swish on the open. Pair it with your own freeze.
function iris(t0, t1, { x = 540, y = 900, r = 260, o = .82, color = '8,6,20', ring = '#ffffff' } = {}) {
  const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;opacity:0';
  const rg = document.createElement('div'); rg.style.cssText = `position:absolute;left:0;top:0;border-radius:50%;border:10px solid ${ring};box-shadow:0 0 40px ${ring};pointer-events:none;opacity:0`;
  $('root').insertBefore(e, $('flash')); $('root').insertBefore(rg, $('flash'));
  const F = v => typeof v === 'function' ? v : () => v;
  const fx = F(x), fy = F(y);
  add(t => {
    const kin = eio(P(t, t0, t0 + .3)), kout = eio(P(t, t1, t1 + .3)), k = kin * (1 - kout);
    if (k <= 0.001) { e.style.opacity = 0; rg.style.opacity = 0; return; }
    const cx = fx(t), cy = fy(t), R = lerp(1500, r * (1 + .03 * Math.sin((t - t0) * 9)), k);
    e.style.opacity = 1;
    e.style.background = `radial-gradient(circle ${R.toFixed(0)}px at ${cx.toFixed(0)}px ${cy.toFixed(0)}px,transparent 0,transparent 96%,rgba(${color},${(o * k).toFixed(3)}) 100%)`;
    const pr = R + 14 + 18 * Math.max(0, Math.sin((t - t0 - .3) * 6));
    rg.style.width = rg.style.height = (2 * pr).toFixed(0) + 'px';
    rg.style.transform = `translate(${(cx - pr).toFixed(0)}px,${(cy - pr).toFixed(0)}px)`; rg.style.opacity = (k * k).toFixed(3);
  });
  ev(t0, 'stamp'); ev(t1, 'swish');
}

// trail(src, pos, {n, gap, o, t0, t1, tint: a CSS blend mode e.g. 'screen'}) – MOTION TRAIL / afterimage echoes (agent, 2026-12-21): n ghost copies of `src`
// follow it `gap` s behind each other, placed by the SAME pos(t) -> T() options you use for src. Their opacity scales with the
// speed of the move, so the echoes appear only on fast moves (a flip, a throw, a dash) and vanish when the object rests – the
// anime/TikTok "smear" that sells speed. Ghosts are not .hero (text checks ignore them) and sit just under src (z - .1).
//   const P1 = t => ({ x: …, y: …, r: … }); add(t => T(ball, P1(t))); trail(ball, P1, { n: 4, gap: .03 });
function trail(src, pos, { n = 4, gap = .03, o = .45, t0 = -1, t1 = 999, tint = null, speed = 900 } = {}) {
  const G = Array.from({ length: n }, () => { const c = mk(src.innerHTML, '', src.parentNode); c.style.cssText = src.style.cssText;
    c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); c.querySelectorAll('.hero').forEach(x => x.classList.remove('hero'));
    if (tint) c.style.mixBlendMode = tint; c.dataset.z = (+(src.dataset.z || 0)) - .1; c.style.pointerEvents = 'none'; return c; });
  add(t => {
    const p0 = pos(t), q0 = pos(t - gap * .5), v = Math.hypot((p0.x || 0) - (q0.x || 0), (p0.y || 0) - (q0.y || 0)) / (gap * .5) + Math.abs((p0.r || 0) - (q0.r || 0)) * 12 / (gap * .5);
    const kv = clamp(v / speed);
    G.forEach((g, i) => { if (t < t0 || t > t1 || kv < .02) return T(g, { o: 0 }); const p = pos(t - (i + 1) * gap);
      T(g, { ...p, o: (p.o ?? 1) * o * kv * (1 - i / n), blur: (p.blur || 0) + 2 + i * 1.5 });});
  });
  return G;
}

// ---------------------------------------------------------------- toon(): a polished cartoon character (agent, 2026-12-17)
// Shaded body + head with outlines and rim light, hair styles, eyes with iris + highlight + eyelids (auto blink), acting brows,
// mouths that lip-flap while talking, two arms that pose. Not clip art: one rig, many people (colours, hair, outfit).
//   const c = toon({ skin, hair, style: 'short'|'bob'|'spiky'|'bun'|'long', shirt, shirt2, collar, glasses, cls: 'hero' });
//   add(t => c.pose(t, { x, y, s, r, mood, look: [dx, dy], talk: bool, armL: deg, armR: deg, sq, lean, o }));
//   moods: neutral happy grin shock sad angry smug panic think sleepy side   (x, y = top-left of the 420×640 box, feet at y+640)
function toon({ skin = '#f2c6a0', hair = '#2b1d16', style = 'short', shirt = '#3f6fd8', shirt2, collar = '#ffffff', glasses = false, cls = '', blush = true, seed = 1, acc = [] } = {}) {
  const id = 'tn' + (++toon.n), dk = shade(shirt, -.28), sk2 = shade(skin, -.18), hr2 = shade(hair, .25), s2 = shirt2 || shade(shirt, .18);
  const hairBack = { short: '', bob: `<path d="M98 150 Q90 300 120 330 L300 330 Q330 300 322 150 Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>`,
    long: `<path d="M92 150 Q70 360 110 430 L310 430 Q350 360 328 150 Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>`, spiky: '', bun: `<circle cx="210" cy="52" r="46" fill="${hair}" stroke="#1a1216" stroke-width="6"/>` }[style] || '';
  const hairFront = { short: `<path d="M104 190 Q100 70 210 64 Q322 70 316 190 Q300 128 250 122 Q200 150 150 120 Q112 140 104 190Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>`,
    bob: `<path d="M100 220 Q92 66 210 60 Q330 66 320 220 Q312 140 268 120 Q210 160 150 116 Q108 140 100 220Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>`,
    long: `<path d="M98 230 Q90 62 210 58 Q330 62 322 230 Q314 130 210 112 Q160 118 98 230Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>`,
    spiky: `<path d="M100 196 L88 110 L140 128 L150 52 L196 110 L230 40 L254 112 L300 62 L300 130 L338 120 L318 196 Q290 140 210 136 Q130 140 100 196Z" fill="${hair}" stroke="#1a1216" stroke-width="6" stroke-linejoin="round"/>`,
    bun: `<path d="M102 200 Q98 76 210 70 Q322 76 318 200 Q300 120 210 116 Q120 120 102 200Z" fill="${hair}" stroke="#1a1216" stroke-width="6"/>` }[style];
  const e = mk(`<svg viewBox="0 0 420 640" width="420" height="640" style="overflow:visible;display:block">
   <defs><radialGradient id="${id}f" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${shade(skin, .08)}"/><stop offset=".75" stop-color="${skin}"/><stop offset="1" stop-color="${sk2}"/></radialGradient>
    <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="${s2}"/><stop offset=".6" stop-color="${shirt}"/><stop offset="1" stop-color="${dk}"/></linearGradient>
    <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hr2}"/><stop offset="1" stop-color="${hair}"/></linearGradient></defs>
   <ellipse cx="210" cy="630" rx="150" ry="18" fill="rgba(0,0,0,.22)"/>
   <g class="body">
    <g class="armL" style="transform-origin:120px 410px"><path d="M126 400 Q70 470 84 560" stroke="${dk}" stroke-width="52" stroke-linecap="round" fill="none"/><path d="M126 400 Q70 470 84 560" stroke="url(#${id}b)" stroke-width="40" stroke-linecap="round" fill="none"/><ellipse cx="84" cy="572" rx="30" ry="28" fill="url(#${id}f)" stroke="#1a1216" stroke-width="5"/></g>
    <g class="armR" style="transform-origin:300px 410px"><path d="M294 400 Q350 470 336 560" stroke="${dk}" stroke-width="52" stroke-linecap="round" fill="none"/><path d="M294 400 Q350 470 336 560" stroke="url(#${id}b)" stroke-width="40" stroke-linecap="round" fill="none"/><ellipse cx="336" cy="572" rx="30" ry="28" fill="url(#${id}f)" stroke="#1a1216" stroke-width="5"/></g>
    <path d="M110 640 Q100 420 150 380 Q210 356 270 380 Q320 420 310 640 Z" fill="url(#${id}b)" stroke="#1a1216" stroke-width="6"/>
    <path d="M176 372 L210 420 L244 372" fill="${collar}" stroke="#1a1216" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 400 Q140 520 150 630" stroke="rgba(255,255,255,.22)" stroke-width="14" fill="none" stroke-linecap="round"/>
   </g>
   <g class="head" style="transform-origin:210px 330px">
    ${hairBack.replace(/fill="[^"]+"/, `fill="url(#${id}h)"`)}
    <rect x="186" y="300" width="48" height="70" rx="20" fill="${sk2}"/>
    <ellipse cx="96" cy="212" rx="24" ry="32" fill="url(#${id}f)" stroke="#1a1216" stroke-width="5"/><ellipse cx="324" cy="212" rx="24" ry="32" fill="url(#${id}f)" stroke="#1a1216" stroke-width="5"/>
    <ellipse cx="210" cy="200" rx="116" ry="130" fill="url(#${id}f)" stroke="#1a1216" stroke-width="6"/>
    <path d="M120 150 Q150 90 230 84" stroke="rgba(255,255,255,.35)" stroke-width="12" fill="none" stroke-linecap="round"/>
    ${blush ? `<ellipse cx="140" cy="250" rx="24" ry="13" fill="#ff7a8a" opacity=".35"/><ellipse cx="280" cy="250" rx="24" ry="13" fill="#ff7a8a" opacity=".35"/>` : ''}
    <g class="eyes">${[160, 260].map((cx, i) => `<g class="eye${i}" style="transform-origin:${cx}px 205px"><ellipse cx="${cx}" cy="205" rx="30" ry="36" fill="#fff" stroke="#1a1216" stroke-width="5"/>
      <g class="iris${i}"><circle cx="${cx}" cy="210" r="19" fill="#3a2a22"/><circle cx="${cx}" cy="210" r="10" fill="#0c0808"/><circle cx="${cx + 7}" cy="202" r="6" fill="#fff"/><circle cx="${cx - 6}" cy="216" r="2.6" fill="#fff" opacity=".8"/></g>
      <rect class="lid${i}" x="${cx - 34}" y="164" width="68" height="0" fill="${shade(skin, -.06)}" stroke="#1a1216" stroke-width="4"/></g>`).join('')}</g>
    ${glasses ? `<g fill="none" stroke="#1a1216" stroke-width="7"><circle cx="160" cy="206" r="44"/><circle cx="260" cy="206" r="44"/><path d="M204 204 Q210 196 216 204"/></g>` : ''}
    <path class="browL" d="M128 150 Q160 136 190 148" stroke="${shade(hair, -.2)}" stroke-width="11" stroke-linecap="round" fill="none" style="transform-origin:160px 146px"/>
    <path class="browR" d="M230 148 Q260 136 292 150" stroke="${shade(hair, -.2)}" stroke-width="11" stroke-linecap="round" fill="none" style="transform-origin:260px 146px"/>
    <path d="M204 230 Q196 252 212 256" stroke="${sk2}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path class="mouth" d="" fill="#7a1f2b" stroke="#1a1216" stroke-width="5" stroke-linejoin="round"/>
    <path class="tooth" d="" fill="#fff"/>
    ${hairFront.replace(/fill="[^"]+"/, `fill="url(#${id}h)"`)}
    ${toon.acc(acc, id)}
   </g></svg>`, cls);
  e.dataset.z = 30;
  const q = c => e.querySelector('.' + c), head = q('head'), body = q('body'), armL = q('armL'), armR = q('armR'), mouth = q('mouth'), tooth = q('tooth'), bL = q('browL'), bR = q('browR');
  const irises = [q('iris0'), q('iris1')], lids = [q('lid0'), q('lid1')], eyes = [q('eye0'), q('eye1')];
  const M = { neutral: [0, 0, 'flat', 1, 0], happy: [-4, 6, 'smile', 1, 0], grin: [-8, 10, 'grin', .95, 0], shock: [-22, 0, 'O', 1.18, 0], sad: [8, -18, 'frown', .95, .25],
    angry: [10, 22, 'grit', 1, .3], smug: [-6, 12, 'smirk', .9, .45], panic: [-20, -14, 'wail', 1.2, 0], think: [-14, 8, 'side', 1, .15], sleepy: [4, 0, 'flat', 1, .6], side: [0, 0, 'flat', 1, .2] };
  const mouths = { flat: 'M180 282 Q210 288 240 282', smile: 'M170 272 Q210 312 250 272 Q210 292 170 272Z', grin: 'M160 266 Q210 330 260 266 Z', O: 'M190 286 Q210 250 230 286 Q210 322 190 286Z',
    frown: 'M180 296 Q210 270 240 296', grit: 'M172 278 L248 278 L244 300 L176 300Z', smirk: 'M182 286 Q226 292 252 268', wail: 'M168 300 Q210 240 252 300 Q210 336 168 300Z', side: 'M196 288 Q222 290 244 280' };
  toon.blinkSeed = (toon.blinkSeed || 0) + 1.7;
  const bs = toon.blinkSeed, ST = { t: -9, aL: 0, aR: 0, o: 0 }, name = 'toon' + toon.n;
  RIG.push({ name, log: [] }); const LOG = RIG[RIG.length - 1].log;
  const self = { e, head, armL, armR, name, last: null,
  // hand(side) -> {x, y}: where this toon's left/right HAND is in frame pixels right now (after the last pose) – put a held
  // object there every frame (after pose()) so it never leaves the hand: T(cup, { x: c.hand('R').x - 40, y: c.hand('R').y - 60 }).
  hand(side = 'R') { const L = self.last; if (!L) return { x: 0, y: 0 };
    const left = (side === 'L') !== L.flip, a = (left ? L.aL : -L.aR) * Math.PI / 180, S = left ? [120, 410] : [300, 410], H = left ? [84, 572] : [336, 572];
    const dx = H[0] - S[0], dy = H[1] - S[1]; let px = S[0] + dx * Math.cos(a) - dy * Math.sin(a), py = S[1] + dx * Math.sin(a) + dy * Math.cos(a) + L.bob * .3;
    if (L.flip) px = 420 - px;
    const rr = L.r * Math.PI / 180, qx = (px - 210) * L.s, qy = (py - 640) * L.s;
    return { x: L.x + 210 + qx * Math.cos(rr) - qy * Math.sin(rr), y: L.y + 640 + qx * Math.sin(rr) + qy * Math.cos(rr) }; },
  pose(t, { x = 0, y = 0, s = 1, r = 0, mood = 'neutral', look = [0, 0], talk = false, armL: aL = 0, armR: aR = 0, sq = 0, lean = 0, o = 1, flip = false } = {}) {
    // PHYSICS (owner, 2027-01-02: "a hand flipping around at random"): arms are joint-limited (-40..175 deg from hanging down)
    // and never snap – a new target angle is reached along an eased swing (max ~14 deg per frame, ~0.12 s time constant).
    // The swing resets only when the toon was hidden or time jumped (a seek), so a cut can still re-pose a character.
    aL = clamp(aL, -40, 175); aR = clamp(aR, -40, 175);
    const dt = t - ST.t;
    if (dt <= 0 || dt > .2 || ST.o <= .002) { ST.aL = aL; ST.aR = aR; }
    else { const k = 1 - Math.exp(-dt / .12), mx = 420 * dt;
      ST.aL += clamp((aL - ST.aL) * k, -mx, mx); ST.aR += clamp((aR - ST.aR) * k, -mx, mx); }
    ST.t = t; ST.o = o; aL = ST.aL; aR = ST.aR;
    const m = M[mood] || M.neutral, bob = Math.sin(t * 2.2 + bs) * 4;
    const ph = (t * .37 + bs * .13) % 1, blink = ph < .035 ? Math.sin(ph / .035 * Math.PI) : 0;
    const lid = Math.max(m[4], blink);
    lids.forEach((l, i) => l.setAttribute('height', (lid * 76).toFixed(1)));
    eyes.forEach(ey => ey.style.transform = `scale(${m[3]})`);
    irises.forEach(ir => ir.setAttribute('transform', `translate(${(look[0] * 12).toFixed(1)},${(look[1] * 10).toFixed(1)})`));
    bL.style.transform = `translateY(${m[0]}px) rotate(${m[1]}deg)`; bR.style.transform = `translateY(${m[0]}px) rotate(${-m[1]}deg)`;
    let md = mouths[m[2]] || mouths.flat;
    if (talk) { const o2 = Math.abs(Math.sin(t * 17 + bs)) * .8 + .2 * Math.abs(Math.sin(t * 7)); md = `M178 280 Q210 ${(280 - 6 * o2).toFixed(1)} 242 280 Q210 ${(282 + 38 * o2).toFixed(1)} 178 280Z`; }
    mouth.setAttribute('d', md); mouth.setAttribute('fill', md.endsWith('Z') ? '#7a1f2b' : 'none');
    tooth.setAttribute('d', m[2] === 'grin' && !talk ? 'M172 270 L248 270 L240 282 L180 282Z' : m[2] === 'grit' && !talk ? 'M176 281 L244 281 L244 297 L176 297Z' : '');
    head.style.transform = `rotate(${(lean * 10 + Math.sin(t * 1.6 + bs) * 2 + (talk ? Math.sin(t * 9) * 1.5 : 0)).toFixed(2)}deg) translateY(${(bob * .5).toFixed(1)}px)`;
    armL.style.transform = `rotate(${aL}deg)`; armR.style.transform = `rotate(${-aR}deg)`;
    body.style.transform = `translateY(${(bob * .3).toFixed(1)}px)`;
    e.style.transformOrigin = '210px 640px';
    T(e, { x, y: y + bob * .2, s, r: r + lean * 3, o });
    e.firstElementChild.style.transform = `scale(${flip ? -1 : 1},1) scale(${(1 + sq * .12).toFixed(3)},${(1 - sq * .12).toFixed(3)})`;
    e.firstElementChild.style.transformOrigin = '210px 640px';
    self.last = { x, y: y + bob * .2, s, r: r + lean * 3, aL, aR, flip, bob, o };
    LOG.push([+(NOWT ?? t).toFixed(3), +x.toFixed(1), +(y + bob * .2).toFixed(1), +s.toFixed(3), +o.toFixed(2), +aL.toFixed(1), +aR.toFixed(1)]);
  } };
  return self;
}
toon.n = 0;
// RIG AUDIT (agent, 2027-01-02): every toon logs its pose each frame; rigAudit() steps through ALL rendered frames and lists what
// breaks physics while the toon is visible in two consecutive frames and no cut (whip / zoom cut / CUTS) is within 0.12 s:
// a body jump > 60 px or a size jump > 8 % in one frame (teleport / pop), an arm turning > 16 deg in one frame (a flipping hand),
// an arm outside its joint limits. Held objects: held(obj, toon, side, {dx, dy, max}) registers an object that must stay in that
// hand – every frame its distance from the hand is checked (> max px = "dropped"). The maker logs the list as a warning.
// ikArm({sx, sy, l1, l2, bend, sleeve, skin, pen}) – a TWO-BONE ARM that reaches for a point (agent, 2027-01-02): a shoulder fixed
// at (sx, sy) (usually just outside the frame), an upper arm of length l1 and a forearm of length l2 that NEVER change, the elbow
// bending to one side only (bend 1 | -1), a hand at the wrist and an optional pen/brush whose tip is exactly the target point.
// set(t, x, y, o) every frame: the pen tip goes to (x, y) (clamped to the arm's reach – the audit reports if it had to clamp).
// Use it for a hand that writes, points, taps or grabs: the limb lengths and the joint are physically correct in every frame.
function ikArm({ sx = 1150, sy = 2050, l1 = 620, l2 = 560, bend = 1, sleeve = '#3a6ad8', skin = '#f0c4a0', pen = '#1a1a2e', penLen = 130, w = 1 } = {}) {
  const e = mk(`<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="overflow:visible"><path class="up" stroke="${shade(sleeve, -.3)}" stroke-width="${128 * w}" stroke-linecap="round" fill="none"/>
    <path class="up2" stroke="${sleeve}" stroke-width="${112 * w}" stroke-linecap="round" fill="none"/><path class="fo" stroke="${shade(skin, -.25)}" stroke-width="${84 * w}" stroke-linecap="round" fill="none"/>
    <path class="fo2" stroke="${skin}" stroke-width="${72 * w}" stroke-linecap="round" fill="none"/><path class="cuff" stroke="${shade(sleeve, .15)}" stroke-width="${30 * w}" stroke-linecap="butt" fill="none"/>
    ${pen ? `<path class="pen" stroke="${pen}" stroke-width="${26 * w}" stroke-linecap="round" fill="none"/><path class="pen2" stroke="rgba(255,255,255,.35)" stroke-width="${7 * w}" stroke-linecap="round" fill="none"/>` : ''}
    <ellipse class="hand" rx="${52 * w}" ry="${44 * w}" fill="${skin}" stroke="#1a1216" stroke-width="5"/><ellipse class="thumb" rx="${20 * w}" ry="${30 * w}" fill="${skin}" stroke="#1a1216" stroke-width="4"/></svg>`);
  const q = c => e.querySelector('.' + c), R = { name: 'ikArm' + (++ikArm.n), log: [], ik: true }; RIG.push(R);
  const self = { e, last: null, set(t, x, y, o = 1) {
    if (o <= .002) { self.last = null; return T(e, { o: 0 }); }
    let dx = sx - x, dy = sy - y, dl = Math.hypot(dx, dy) || 1; const W = { x: x + dx / dl * penLen, y: y + dy / dl * penLen };
    let vx = W.x - sx, vy = W.y - sy, d = Math.hypot(vx, vy), dc = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - 1), clampd = Math.abs(dc - d) > .5;
    const th = Math.atan2(vy, vx), a = Math.acos(clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
    const El = { x: sx + l1 * Math.cos(th + bend * a), y: sy + l1 * Math.sin(th + bend * a) };
    const fa = Math.atan2(W.y - El.y, W.x - El.x), Wr = { x: El.x + l2 * Math.cos(fa), y: El.y + l2 * Math.sin(fa) };
    const L = (c, a1, b1) => { const el = q(c); if (el) el.setAttribute('d', `M${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L${b1.x.toFixed(1)} ${b1.y.toFixed(1)}`); };
    L('up', { x: sx, y: sy }, El); L('up2', { x: sx, y: sy }, El); L('fo', El, Wr); L('fo2', El, Wr);
    L('cuff', { x: El.x + (Wr.x - El.x) * .08, y: El.y + (Wr.y - El.y) * .08 }, { x: El.x + (Wr.x - El.x) * .14, y: El.y + (Wr.y - El.y) * .14 });
    const tip = clampd ? { x: Wr.x - dx / dl * penLen, y: Wr.y - dy / dl * penLen } : { x, y };
    L('pen', Wr, tip); L('pen2', { x: Wr.x - 6, y: Wr.y - 6 }, { x: tip.x + (Wr.x - tip.x) * .4 - 6, y: tip.y + (Wr.y - tip.y) * .4 - 6 });
    const h = q('hand'), th2 = q('thumb'), ang = Math.atan2(Wr.y - El.y, Wr.x - El.x) * 180 / Math.PI;
    h.setAttribute('cx', Wr.x.toFixed(1)); h.setAttribute('cy', Wr.y.toFixed(1)); h.setAttribute('transform', `rotate(${ang.toFixed(1)} ${Wr.x.toFixed(1)} ${Wr.y.toFixed(1)})`);
    th2.setAttribute('cx', (Wr.x - 30).toFixed(1)); th2.setAttribute('cy', (Wr.y - 20).toFixed(1));
    T(e, { o }); self.last = { El, Wr, tip };
    R.log.push([+t.toFixed(3), +Wr.x.toFixed(1), +Wr.y.toFixed(1), +Math.hypot(El.x - sx, El.y - sy).toFixed(1), +Math.hypot(Wr.x - El.x, Wr.y - El.y).toFixed(1), clampd ? 1 : 0]);
  } };
  return self;
}
ikArm.n = 0;
const RIG = [], HELD = [];
function held(getXY, c, side = 'R', { max = 90 } = {}) { HELD.push({ getXY, c, side, max, log: [] }); add(t => {
  const H = HELD.find(h => h.getXY === getXY && h.c === c), L = c.last; if (!L || L.o < .5) return; const p = getXY(t); if (!p) return;
  const hp = c.hand(side); H.log.push([+t.toFixed(3), +Math.hypot(p.x - hp.x, p.y - hp.y).toFixed(1)]); }); }
function rigAudit() {
  const cuts = [...WHIPS.map(w => w.t), ...ZOOMS, ...(FMT.cuts || [])], nearCut = t => cuts.some(c => Math.abs(t - c) < .12), out = [];
  RIG.filter(R => R.ik).forEach(R => { let bad = {}; R.log.forEach((b, i) => { const a = R.log[i - 1];
      if (b[5]) (bad['out of reach'] = bad['out of reach'] || []).push(b[0]);
      if (a && b[0] - a[0] < .05 && !nearCut(b[0]) && Math.hypot(b[1] - a[1], b[2] - a[2]) > 80) (bad['hand jump'] = bad['hand jump'] || []).push(b[0]); });
    Object.entries(bad).forEach(([k, ts]) => out.push(`${R.name} ${k} ×${ts.length} at ${ts.slice(0, 4).map(v => v.toFixed(2)).join(', ')}s`)); });
  RIG.filter(R => !R.ik).forEach(R => { let bad = {}; for (let i = 1; i < R.log.length; i++) { const a = R.log[i - 1], b = R.log[i];
      if (b[0] - a[0] > .05 || a[4] < .5 || b[4] < .5 || nearCut(b[0])) continue;
      const mv = Math.hypot(b[1] - a[1], b[2] - a[2]), sc = Math.abs(b[3] - a[3]) / a[3], arm = Math.max(Math.abs(b[5] - a[5]), Math.abs(b[6] - a[6]));
      const k = mv > 60 ? 'body jump' : sc > .08 ? 'size pop' : arm > 16 ? 'arm flip' : b[5] < -40.5 || b[5] > 175.5 || b[6] < -40.5 || b[6] > 175.5 ? 'joint limit' : null;
      if (k) (bad[k] = bad[k] || []).push(b[0]); }
    Object.entries(bad).forEach(([k, ts]) => out.push(`${R.name} ${k} ×${ts.length} at ${ts.slice(0, 4).map(v => v.toFixed(2)).join(', ')}s`)); });
  HELD.forEach(H => { const d = H.log.filter(([t, dd]) => dd > H.max && !nearCut(t)); if (d.length) out.push(`${H.c.name} dropped the held object ×${d.length} at ${d.slice(0, 4).map(v => v[0].toFixed(2)).join(', ')}s`); });
  return out;
}
window.rigAudit = rigAudit;
// accessories (agent, 2026-12-18): toon({ acc: ['shades', 'cap', 'pearls', 'headphones', 'chef', 'bow'] }) – props that make one rig
// read as many different people (a diva in sunglasses, a driver, a chef). Drawn in the head's own coordinates, so they act with it.
toon.acc = (list, id) => (list || []).map(a => ({
  shades: `<g><path d="M118 186 Q118 170 136 170 L188 170 Q202 170 200 186 L196 222 Q192 246 160 246 Q124 246 120 222Z M220 186 Q218 170 232 170 L284 170 Q302 170 302 186 L298 222 Q296 246 260 246 Q228 246 224 222Z" fill="#14121a" stroke="#050408" stroke-width="5"/>
    <path d="M200 182 Q210 174 220 182" stroke="#050408" stroke-width="7" fill="none"/><path d="M134 184 L156 184 M238 184 L262 184" stroke="rgba(255,255,255,.55)" stroke-width="7" stroke-linecap="round"/></g>`,
  cap: `<g><path d="M100 150 Q104 60 210 56 Q316 60 320 150 Z" fill="#1d2230" stroke="#0a0c12" stroke-width="6"/><path d="M96 150 Q210 120 324 150 L330 176 Q210 150 90 176Z" fill="#11141c" stroke="#0a0c12" stroke-width="5"/>
    <rect x="186" y="96" width="48" height="26" rx="6" fill="#e8c26a" stroke="#0a0c12" stroke-width="3"/><path d="M130 100 Q160 74 200 70" stroke="rgba(255,255,255,.2)" stroke-width="9" fill="none" stroke-linecap="round"/></g>`,
  pearls: `<g>${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (.15 + .7 * i / 8); return `<circle cx="${(210 - Math.cos(a) * 70).toFixed(0)}" cy="${(352 + Math.sin(a) * 34).toFixed(0)}" r="11" fill="#fffaf0" stroke="#b8a888" stroke-width="2"/>`; }).join('')}</g>`,
  headphones: `<g><path d="M92 210 Q90 40 210 40 Q330 40 328 210" stroke="#22242c" stroke-width="20" fill="none" stroke-linecap="round"/><rect x="70" y="180" width="50" height="86" rx="22" fill="#e8202a" stroke="#1a1216" stroke-width="5"/><rect x="300" y="180" width="50" height="86" rx="22" fill="#e8202a" stroke="#1a1216" stroke-width="5"/></g>`,
  chef: `<g><path d="M120 120 Q90 40 150 34 Q170 -10 220 12 Q270 -10 290 40 Q340 48 302 120 Z" fill="#ffffff" stroke="#1a1216" stroke-width="6"/><rect x="118" y="112" width="186" height="44" rx="10" fill="#f4f4f6" stroke="#1a1216" stroke-width="6"/></g>`,
  bow: `<g><path d="M250 76 L300 46 L304 106 Z M250 76 L206 44 L204 104 Z" fill="#ff4f8a" stroke="#1a1216" stroke-width="5" stroke-linejoin="round"/><circle cx="252" cy="76" r="14" fill="#ff7aa6" stroke="#1a1216" stroke-width="5"/></g>`,
}[a] || '')).join('');
function shade(hex, k) {     // lighten (k > 0) / darken (k < 0) a #rrggbb colour
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = c => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k));
  return '#' + [f(r), f(g), f(b)].map(c => clamp(c, 0, 255).toString(16).padStart(2, '0')).join('');
}
// bokeh(n, colors, {z}): soft out-of-focus light discs drifting in depth – parallax against the camera
function bokeh(n = 14, colors = ['#ffffff'], { y0 = 0, y1 = 1920, z = 5, t0 = -1, t1 = 999, op = .35 } = {}) {
  const L = Array.from({ length: n }, (_, i) => { const d = .3 + rnd() * .7, sz = 60 + d * 180; const c = colors[i % colors.length];
    const e = mk('', '', CAM, `width:${sz}px;height:${sz}px;border-radius:50%;background:radial-gradient(circle,${c} 0,${c}55 45%,transparent 70%);filter:blur(${(6 + (1 - d) * 10).toFixed(0)}px)`); e.dataset.z = z;
    return { e, x: rnd() * 1080, y: y0 + rnd() * (y1 - y0), d, sz, ph: rnd() * 6 }; });
  add(t => L.forEach(b => { if (t < t0 || t > t1) return T(b.e, { o: 0 }); T(b.e, { x: b.x - b.sz / 2 + Math.sin(t * .4 * b.d + b.ph) * 60 * b.d, y: b.y - b.sz / 2 - t * 30 * b.d, o: op * (.5 + .5 * Math.sin(t * 1.3 + b.ph)) }); }));
}

// beams(t0, t1, {...}) – STAGE LIGHTS / volumetric spotlight beams (agent, 2027-01-01): n soft light cones hang from the top of the
// frame and sweep left-right (TV game show, concert, interrogation, chess final), screen-blended so they light what they cross, with
// a bright pool where each one hits the floor. focus: [[t0, t1, x, y], ...] – during each window every beam swings onto (x, y)
// (the "spotlight on YOU" beat: the contestant, the guilty one, the last piece), a stamp on the snap. color per beam (cycled).
// From @duolingo's game-show skit "ningun streaks ni ningun freezes" (1.0M, 2026-12-30) and its chess standoff (677K): a
// spotlit stage makes a flat cartoon set read as a live show. In the CAM layer (moves with the camera); returns {k(t)} (0..1 on).
function beams(t0, t1, { n = 4, colors = ['#ffffff'], top = -120, spread = 24, speed = .6, o = .32, w = 300, len = 2300, floor = 1560,
  focus = [], z = 4, parent = CAM } = {}) {
  const B0 = Array.from({ length: n }, (_, i) => {
    const c = colors[i % colors.length];
    const beam = mk(`<div style="width:${w}px;height:${len}px;clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);
      background:linear-gradient(180deg,${c} 0,${c}cc 20%,${c}55 65%,transparent 100%);filter:blur(14px);mix-blend-mode:screen"></div>`, '', parent,
      `transform-origin:50% 0;mix-blend-mode:screen`);
    const pool = mk(`<div style="width:${w * 1.5}px;height:${w * .42}px;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,${c} 0,${c}66 40%,transparent 72%);filter:blur(10px)"></div>`, '', parent, 'mix-blend-mode:screen');
    beam.dataset.z = z; pool.dataset.z = z;
    return { beam, pool, x0: 1080 * (i + .5) / n, ph: i * 1.9 + .7 };
  });
  focus.forEach(f => ev(f[0], 'stamp'));
  const on = t => Math.min(eo(P(t, t0, t0 + .35)), 1 - P(t, t1, t1 + .3));
  add(t => {
    const k = on(t);
    const F = focus.find(f => t >= f[0] - .25 && t < f[1] + .35);
    const fk = F ? Math.min(ex(P(t, F[0] - .25, F[0])), 1 - eio(P(t, F[1], F[1] + .35))) : 0;
    B0.forEach(b => {
      if (k <= 0) { T(b.beam, { o: 0 }); T(b.pool, { o: 0 }); return; }
      let ang = Math.sin(t * speed + b.ph) * spread;                          // the sweep (degrees, 0 = straight down)
      if (F) { const dx = F[2] - b.x0, dy = F[3] - top; ang = lerp(ang, -Math.atan2(dx, dy) * 180 / Math.PI, fk); }
      const flick = 1 + .08 * Math.sin(t * 23 + b.ph * 5);                   // a live light never sits perfectly still
      T(b.beam, { x: b.x0 - w / 2, y: top, r: ang, o: k * o * flick * (1 + fk * .8) });
      const rad = ang * Math.PI / 180, fy = F ? lerp(floor, F[3] + 140, fk) : floor, dist = (fy - top) / Math.max(.3, Math.cos(rad));
      T(b.pool, { x: b.x0 - Math.sin(rad) * dist - w * .75, y: fy - w * .21, o: k * o * 1.6 * flick });
    });
  });
  return { k: on };
}

// ================================================================= FORMATS
const FORMATS = {};

FORMATS.drawing = () => {
  const nS = D.strokes.length, h0 = .05; say(h0, 'draw_1');
  const tP = h0 + Q(VO('draw_1') + .2);
  const dh = screenHook('draw_1', h0, [{ t: h0, html: "YOU'RE WRITING" }, { t: wordTime('draw_1', 'this', h0), html: 'THIS KANJI' }, { t: wordTime('draw_1', 'wrong', h0), html: '<span class="red">WRONG</span>' }], { size: 120, y: 1300, last: { size: 160, sound: 'hitsmall' } }, tP);
  const cross = mk(`<div style="font:900 560px 'Inter Display';color:${RED};line-height:1">✕</div>`);
  const tX = dh[dh.length - 1].t; hit(tX, .7, 800);
  add(t => { if (t < tX || t > tP) return T(cross, { o: 0 }); const k = spring(P(t, tX, tX + .5)); T(cross, { x: 540 - 190, y: 540, s: k, r: -8, o: clamp(k * 2) * (1 - P(t, tP - .15, tP)) }); });
  whip(tP, 1);
  const paper = mk('<canvas width="1080" height="1920" style="position:absolute;left:0;top:0"></canvas><canvas width="1080" height="1920" style="position:absolute;left:0;top:0"></canvas>', '', CAM, 'width:1080px;height:1920px;transform-origin:0 0;z-index:-1');
  const [pc, ic] = paper.querySelectorAll('canvas'); const px = pc.getContext('2d'), ix = ic.getContext('2d');
  px.clearRect(0, 0, 1080, 1920);   // transparent: the dusty-blue background (with its drifting light) shows through
  if (0) for (let i = 0; i < 1400; i++) { px.lineWidth = rnd() * 1.6; px.beginPath(); const sx = rnd() * 1080, sy = rnd() * 1920, a = rnd() * 6.28, l = 18 + rnd() * 90; px.moveTo(sx, sy); px.quadraticCurveTo(sx + Math.cos(a) * l / 2 + rnd() * 9, sy + Math.sin(a) * l / 2, sx + Math.cos(a) * l, sy + Math.sin(a) * l); px.stroke(); }
  
  const S = 0.76, OX = 540 - 512 * S, OY = 800 - 512 * S, toP = (x, y) => [OX + x * S, OY + y * S];
  const strokes = D.strokes.map(f => { const pts = []; for (let j = 0; j < f.length; j += 2) pts.push(toP(f[j], f[j + 1])); const rs = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = Math.max(2, d / 2.5); for (let k = 0; k < m; k++) rs.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); } rs.push(pts[pts.length - 1]); return rs; });
  const width = u => (u < .05 ? 92 + u / .05 * 22 : u < .16 ? 114 - (u - .05) * 230 : u > .8 ? 88 * (1 - (u - .8) / .2 * .9) : 88 - (u - .16) * 18) * S * .66;
  const dabs = (ctx, rs, upto, seedBase) => { let s2 = seedBase; const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < upto; i++) { const u = i / rs.length, w = width(u) * (.93 + .07 * Math.sin(i * .09)); const [x, y] = rs[i];
      ctx.fillStyle = 'rgba(12,9,7,.97)'; ctx.beginPath(); ctx.ellipse(x, y, w / 2, w / 2 * .84, .6, 0, 6.283); ctx.fill();
      if (u > .55 && r2() < .5) { ctx.fillStyle = `rgba(255,255,255,${.3 + r2() * .5})`; for (let h = 0; h < 3; h++) { const o = (r2() - .5) * w; ctx.fillRect(x + o * .3, y + o, 2 + r2() * 3, 1.6); } } } };
  say(tP + .1, 'draw_2');
  slam('THE REAL', tP + .1, wordTime('draw_2', 'stroke', tP + .1) - .03, { y: 820, size: 190 }, { out: 'zoom' });
  const tFor = wordTime('draw_2', 'for', tP + .1);
  slam('<span class="red">STROKE ORDER</span>', wordTime('draw_2', 'stroke', tP + .1), tFor - .03, { y: 820, size: 150, sound: 'hitsmall' }, { out: 'zoom' });
  slam(`FOR ${D.meaning.toUpperCase()} <span class="jp red">${D.kanji}</span>`, tFor, tP + .1 + VO('draw_2') + .15, { y: 820, size: 170, sound: 'pop' }, { out: 'zoom', pulse: .06 });
  const tS = tP + .1 + VO('draw_2') + .3; zoomCut(tS - .02);
  // behind "THE REAL STROKE ORDER": the kanji itself, big and faint, slowly turning – the screen is never empty text
  const ghost = mk(`<div class="jp" style="font-size:820px;line-height:1;color:rgba(18,18,20,.16)">${D.kanji}</div>`);
  add(t => { if (t < tP || t > tS + .2) return T(ghost, { o: 0 }); const k = eio(P(t, tP, tS));
    T(ghost, { x: 540 - ghost.offsetWidth / 2, y: 410, s: .78 + .42 * k, r: -9 + 16 * k, o: clamp(P(t, tP, tP + .25) * 4) * (1 - P(t, tS - .15, tS + .15)) }); });
  const slot = Math.max(.32, Math.min(.75, Math.max(5.2, VO('draw_2') + 1.2) / nS)), travel = .2, tDone = tS + slot * nS;
  for (let i = 0; i < nS; i++) ev(tS + slot * (i + travel), 'brush', { dur: +(slot * (1 - travel)).toFixed(3) });
  const done = document.createElement('canvas'); done.width = 1080; done.height = 1920; const dx = done.getContext('2d'); let doneN = 0;
  const tSeal = Q(tDone + .9); hit(tSeal, 1, 1090); ev(tSeal, 'stamp'); ev(tSeal, 'drop');
  const seal = mk(`<div class="jp" style="width:170px;height:170px;background:#c8141c;color:#efe5d3;font-size:128px;line-height:170px;text-align:center;border-radius:14px;box-shadow:inset 0 0 0 7px #c8141c,inset 0 0 0 11px #efe5d3">${D.kanji}</div>`);
  say(tSeal + .1, 'draw_3'); const tN = tSeal + .1 + VO('draw_3') + .2; ev(tN, 'native');
  const mean = new Slam(D.meaning.toUpperCase(), { y: 1225, size: 140, maxW: 560, color: '#14100c', shadow: false });   // maxW 560 leaves room for the pop + beat pulse (long meanings like RESOURCES left the safe zone)
  const read = new Slam(`<span class="jp">${D.word.jp}</span> · <span class="jp" style="color:#c8141c">${D.word.reading}</span>`, { y: 1335, size: 50, color: '#2a1d14', weight: 700, shadow: false });
  const tTip = tN + D.native_dur + .2; say(tTip, 'draw_4');
  const dparts = (D.parts || []).map((p, i) => { const w = (D.partWords || [])[i] || p.meaning; const t0 = wordTime('draw_4', w, tTip);
    ev(t0, 'pop'); return { t0, e: mk(`<span class="jp" style="color:#c8141c;font-size:60px">${p.glyph}</span>&nbsp;<span style="font:900 44px 'Inter Display';letter-spacing:-.02em">${p.meaning.toUpperCase()}</span>`, 'pill', CAM, 'padding:14px 34px;background:#fff;box-shadow:0 14px 30px rgba(0,0,0,.12);color:#121214') }; });
  const tEnd0 = tTip + Q(VO('draw_4') + .4);
  const tSea2 = wordTime('draw_4', D.meaning, tTip, true); hit(tSea2, .7, 900); ev(tSea2, 'stamp');
  add(t => {
    if (t > tEnd0 + .35) { paper.style.visibility = 'hidden'; T(seal, { o: 0 }); mean.update(t, -9, -8); read.update(t, -9, -8); dparts.forEach(d => T(d.e, { o: 0 })); return; }
    paper.style.visibility = 'visible'; const out = eo(P(t, tEnd0, tEnd0 + .3)); paper.style.opacity = 1 - out;
    const f = (t - tS) / slot, cur = clamp(Math.floor(f), 0, nS - 1), local = f - Math.floor(f);
    const nDone = t < tP ? nS : t < tS ? 0 : Math.min(nS, Math.floor(f));
    if (t >= tP && t < tS) { ix.clearRect(0, 0, 1080, 1920); }
    if (nDone < doneN) { dx.clearRect(0, 0, 1080, 1920); doneN = 0; }
    if (t < tP) { const hk = 1 + .03 * P(t, 0, tP); paper.style.transform = `translate(${540 - 540 * hk}px,${800 - 800 * hk}px) scale(${hk})`; }
    while (doneN < nDone) { dabs(dx, strokes[doneN], strokes[doneN].length, 99 + doneN); doneN++; }
    ix.clearRect(0, 0, 1080, 1920); ix.drawImage(done, 0, 0);
    let tip = strokes[0][0];
    if (t >= tS && t < tDone) {
      const rs = strokes[cur];
      if (local < travel) { const prev = cur > 0 ? strokes[cur - 1][strokes[cur - 1].length - 1] : rs[0]; const q = eio(local / travel); tip = [lerp(prev[0], rs[0][0], q), lerp(prev[1], rs[0][1], q)]; }
      else { const q = eo((local - travel) / (1 - travel)), n = Math.max(1, Math.floor(q * rs.length)); dabs(ix, rs, n, 99 + cur); tip = rs[Math.min(n, rs.length - 1)];
        const g = ix.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 70); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ix.fillStyle = g; ix.beginPath(); ix.arc(tip[0], tip[1], 70, 0, 6.283); ix.fill(); }
    } else if (t >= tDone) tip = [540, 800];
    const zin = eo(P(t, tS - .1, tS + .5)), zout = eio(P(t, tDone, tDone + .8));
    const tipAt = tt => { if (tt < tS) return strokes[0][0]; if (tt >= tDone) return [540, 800]; const ff = (tt - tS) / slot, c = clamp(Math.floor(ff), 0, nS - 1), lo = ff - Math.floor(ff), r = strokes[c];
      if (lo < travel) { const pv = c > 0 ? strokes[c - 1][strokes[c - 1].length - 1] : r[0], q = eio(lo / travel); return [lerp(pv[0], r[0][0], q), lerp(pv[1], r[0][1], q)]; }
      return r[Math.min(r.length - 1, Math.floor(eo((lo - travel) / (1 - travel)) * r.length))]; };
    let sx = 0, sy = 0; for (let k = 0; k < 6; k++) { const p = tipAt(t - k * .05); sx += p[0] / 6; sy += p[1] / 6; }
    const zk = zin * (1 - zout), Z = lerp(1, 1.42, zk), fx = lerp(540, sx, zk), fy = lerp(800, sy, zk);
    const tx = clamp(540 - fx * Z, 1080 - 1080 * Z - 60, 60), ty = clamp(860 - fy * Z, 1920 - 1920 * Z, 0);
    const shr = typeof tTip !== 'undefined' && D.parts ? eio(P(t, tTip - .1, tTip + .4)) : 0, Zs = 1 - .2 * shr;
    if (t >= tP) paper.style.transform = shr > 0 ? `translate(${(540 - 540 * Zs).toFixed(1)}px,${(lerp(800, 690, shr) - 800 * Zs).toFixed(1)}px) scale(${Zs.toFixed(4)})` : `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${Z.toFixed(4)})`;
    const sk = P(t, tSeal, tSeal + .22);
    T(seal, t < tSeal ? { o: 0 } : { x: lerp(790, 740, shr), y: lerp(1010, 845, shr), s: lerp(2.6, 1, ex(sk)) * (1 - .18 * shr) * (t >= tSea2 ? lerp(1.8, 1, ex(P(t, tSea2, tSea2 + .25))) : 1), r: -8 + (1 - sk) * -10, o: clamp(sk * 4) * (1 - out) });
    const lift = eio(P(t, tTip - .1, tTip + .35)) * (dparts.length ? 1 : 0);
    mean.e.style.color = t >= tSea2 ? '#c8141c' : '#14100c';
    mean.update(t, tSeal + .1, tEnd0, { out: 'zoom', inn: 'pop', dy: -lift * 125, pulse: t >= tSea2 ? .12 : 0 }); read.update(t, tN - .1, tTip + .2, { inn: 'rise', out: 'up' });
    dparts.forEach((d, i) => { const k = spring(P(t, d.t0, d.t0 + .55)); if (t < d.t0) return T(d.e, { o: 0 });
      const fit = Math.min(1, 660 / Math.max(1, d.e.offsetWidth)); T(d.e, { x: 540 - d.e.offsetWidth / 2, y: 1175 + i * 98, s: k * fit * (1 - out * .3), o: clamp(k * 2) * (1 - out) }); });
  });
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tSeal, cam: t => ({ s: 1 + .015 * Math.sin(t * .6), r: (t > tP && t < tEnd0) ? 0 : .8 * Math.sin(t * .6) }), paper: [tP, tEnd0] };
};


// ================================================================= background (light), petals, camera, effects
const BG = $('bg').getContext('2d'), GR = $('grain').getContext('2d');
const grainFrames = [0, 1, 2, 3].map(() => { const c = document.createElement('canvas'); c.width = 360; c.height = 640; const x = c.getContext('2d'), d = x.createImageData(360, 640); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (rnd() - .5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; });
const petals = Array.from({ length: 26 }, () => ({ x: rnd() * 1200 - 60, y: rnd() * 2100, v: 40 + rnd() * 90, s: .5 + rnd() * 1.1, r: rnd() * 6.28, w: .6 + rnd() * 1.6, z: rnd() }));
function drawBG(t, camX) {     // dusty blue + a soft light that drifts slowly, so the background is never a dead flat colour
  BG.fillStyle = BGC; BG.fillRect(0, 0, 1080, 1920);
  const gx = 540 + 420 * Math.sin(t * .55), gy = 820 + 520 * Math.sin(t * .37 + 1.3);
  const g = BG.createRadialGradient(gx, gy, 0, gx, gy, 1000); g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  BG.fillStyle = g; BG.fillRect(0, 0, 1080, 1920);
}
let FMT = null, FXC = null, FX = null; const sparkSets = [];
function drawFX(t, paperOn) {
  FX.clearRect(0, 0, 1080, 1920); return;
  HITS.forEach((h, hi) => { if (h.str < .85) return; const d = t - h.t; if (d < 0 || d > 1.3) return; const cx = 540, cy = h.y;
    for (let k = 0; k < 2; k++) { const q = clamp((d - k * .08) / .75); if (q <= 0 || q >= 1) continue;
      FX.strokeStyle = `rgba(232,32,42,${(1 - q) * (k ? .35 : .6)})`; FX.lineWidth = 16 * (1 - q) + 1; FX.beginPath(); FX.arc(cx, cy, 60 + eo(q) * (700 + k * 220), 0, 6.283); FX.stroke(); }
    if (!sparkSets[hi]) sparkSets[hi] = Array.from({ length: 54 }, () => ({ a: rnd() * 6.283, v: 600 + rnd() * 1300, s: 4 + rnd() * 9, l: .5 + rnd() * .7, c: rnd() < .5 ? RED : (rnd() < .5 ? '#ffb3ba' : '#121214'), sq: rnd() < .45, sp: (rnd() - .5) * 20 }));
    sparkSets[hi].forEach(p => { const q = d / p.l; if (q >= 1) return; const dist = eo(q) * p.v * .7; const x = cx + Math.cos(p.a) * dist, y = cy + Math.sin(p.a) * dist + q * q * 320;
      FX.globalAlpha = 1 - q; FX.fillStyle = p.c;
      if (p.sq) { FX.save(); FX.translate(x, y); FX.rotate(p.sp * q); FX.fillRect(-p.s, -p.s * .5, p.s * 2, p.s); FX.restore(); }
      else { FX.beginPath(); FX.arc(x, y, p.s * .6 * (1 - q * .5), 0, 6.283); FX.fill(); } FX.globalAlpha = 1; }); });
}
let ACC = null, GUESS = [];
function accents() {      // step zooms / pans on the beat wherever nothing else is happening
  if (FMT.raw) return [];   // a video that runs its own camera (Claude's videos: return { raw: true })
  const busy = [...HITS.map(h => h.t), ...WHIPS.map(w => w.t), ...ZOOMS];
  const out = []; let k = 0;
  for (let t = Math.max(B, .9); t < FMT.dur - .6; t += Math.max(B * 2, .9)) {
    if (busy.some(b => Math.abs(b - t) < .35)) continue;
    out.push({ t, kind: k++ % 4 });
  }
  return out;
}
let NOWT = null;   // the video time of the frame being drawn (the rig audit logs this, not a freeze's story time)
function seek(t) {
  NOWT = t;
  if (!ACC) ACC = accents();
  const c = FMT.cam(t); let x = 0, y = 0, rz = (c.r || 0) * .6, s = (c.s || 1);
  // continuous slow push within each section, reset at every cut
  const cuts = [0, ...WHIPS.map(w => w.t), ...ZOOMS].sort((a, b) => a - b); let a0 = 0, b0 = FMT.dur;
  for (const cc of cuts) { if (cc <= t) a0 = cc; else { b0 = cc; break; } }
  if (!FMT.raw) s *= 1 + .025 * eio(P(t, a0, b0));
  // accents: quick eased step (in .2 s) that stays until the next cut
  ACC.forEach(A => { if (A.t > t || A.t < a0) return; const q = ex(P(t, A.t, A.t + .22));
    if (A.kind === 0) s *= 1 + .025 * q; else if (A.kind === 1) { x += 18 * q; rz += 1.0 * q; } else if (A.kind === 2) s *= 1 + .02 * q; else { x -= 18 * q; rz -= 1.0 * q; } });
  s = Math.min(s, 1.07); x = clamp(x, -22, 22);
  HITS.forEach(h => { const d = t - h.t; if (d >= 0 && d < .6) s *= 1 + .06 * h.str * Math.exp(-d * 9) * Math.sin(Math.min(d * 24, Math.PI / 2)); });
  WHIPS.forEach(w => { const d = t - w.t; if (d > -.1 && d < .13) { const L = FMT.raw ? 420 : 1100; if (d < 0) x += -w.dir * eo((d + .1) / .1) * L; else x += w.dir * (1 - eo(d / .13)) * L; } });   // raw videos (own worlds): a shorter slide, the motion blur sells the speed, no frame edge shows
  ZOOMS.forEach(zc => { const d = t - zc; if (d > -.12 && d < .16) { if (d < 0) s *= 1 + Math.pow((d + .12) / .12, 2) * .7; else s *= 1 - (1 - eo(d / .16)) * .3; } });
  if (FMT.bg === false) BG.clearRect(0, 0, 1080, 1920); else drawBG(t, x);   // { bg: false }: the video paints its own world
  ITEMS.forEach(f => f(t));
  drawFX(t, FMT.paper && t >= FMT.paper[0] && t < FMT.paper[1]);
  const E = editCam(t); x += E.x; y += E.y; rz += E.r; s *= E.s;
  CAM.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rz.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  const G = glitchAt(t), mb = mblur(E.blur, E.axis);
  if (Math.abs(G.g) > .6) { CAM.style.transform = `translate(${(x + G.jx).toFixed(1)}px,${y.toFixed(1)}px) rotate(${rz.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    CAM.style.filter = `${mb === 'none' ? '' : mb + ' '}drop-shadow(${G.g.toFixed(1)}px 0 0 rgba(255,30,80,.75)) drop-shadow(${(-G.g).toFixed(1)}px 0 0 rgba(30,230,255,.75))`; }
  else CAM.style.filter = mb;
  const FZ = freezeAt(t);           // freeze frame: colour grade + slow push on the camera layer
  if (FZ) { const g = { sepia: 'grayscale(.7) sepia(.45) contrast(1.18) brightness(1.02)', mono: 'grayscale(1) contrast(1.3)', cold: 'grayscale(.6) hue-rotate(160deg) saturate(1.4) contrast(1.15)' }[FZ.grade] || FZ.grade;
    CAM.style.filter = (CAM.style.filter && CAM.style.filter !== 'none' ? CAM.style.filter + ' ' : '') + g;
    CAM.style.transform += ` scale(${(1 + FZ.push * eo(P(t, FZ.t0, FZ.t1))).toFixed(4)})`; }
  let fl = 0, fy = 860; HITS.forEach(h => { const d = t - h.t; if (d >= 0 && d < .5 && h.str * Math.exp(-d * 9) > fl) { fl = h.str * Math.exp(-d * 9); fy = h.y; } });
  const fe = $('flash'); fe.style.opacity = E.fl ? E.fl.o.toFixed(3) : 0;
  if (E.fl) { fe.style.background = E.fl.color; return; }
  fe.style.background = `radial-gradient(circle at 540px ${fy}px,rgba(255,255,255,.95) 0,rgba(255,180,186,.55) 260px,rgba(255,200,205,0) 760px)`;
}
Promise.all([document.fonts.ready, new Promise(r => document.readyState === 'complete' ? r() : window.addEventListener('load', r)), ...FIRE.map(im => im.decode().catch(() => 0)),
  ...Object.values(CLIPIMG).flat().map(im => new Promise(r => { if (im.complete) r(); else { im.onload = r; im.onerror = r; } }))]).then(() => {   // after every script (add-ons) has loaded
  FMT = FORMATS[D.format]();
  // Any pill (word chips, answers, tags) wider than 680 px shrinks to fit, so long meanings never leave the safe zone.
  document.querySelectorAll('.pill').forEach(e => { if (e.closest('.phone')) return; const w = e.offsetWidth; if (w > 680) e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * 680 / w).toFixed(1) + 'px'; });
  FXC = document.createElement('canvas'); FXC.width = 1080; FXC.height = 1920; FXC.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; CAM.appendChild(FXC); FX = FXC.getContext('2d');
  ACC = accents(); window.ACCENTS = ACC; window.CUTS = [...WHIPS.map(w => w.t), ...ZOOMS]; window.DUR = FMT.dur; window.DROP = FMT.drop; window.EVENTS = EV.sort((a, b) => a.t - b.t);
  window.seek = seek; window.ready = true;
});
