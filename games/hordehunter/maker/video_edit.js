// Horde Hunter videos: the game's real landscape screen (HUD included) inside the vertical reel, with the proven hyper-casual game-ad edit
// (meme headline in frame 1, live kill counter, punches on the big moments, split screens, a store ending).
// One idea = D.edit, a list of segments (see games/hordehunter/README.md). Runs inside the shared engine
// (apps/ilovekanji/maker/v2/engine): mk, T, add, ev, hit, say, VO, P, eo, ex, spring, clamp, lerp, CLIPIMG.
(() => {
  const YEL = '#ffd43b', HHRED = '#ff3b3b';
  const fmtN = n => Math.round(n).toLocaleString('en-US');
  const hl = s => String(s || '').replace(/\*([^*]+)\*/g, `<span style="color:${YEL}">$1</span>`).replace(/_([^_]+)_/g, `<span style="color:${HHRED}">$1</span>`);
  const OUTLINE = 'word-spacing:.22em;-webkit-text-stroke:14px #000;paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,.35)';

  // ---- clips: a shot can be shown full, or a part of it (split screen); frames are 810x1440
  function clipCanvas(w, h, z = 40) {
    const e = mk('', 'game', CAM, `width:${w}px;height:${h}px;overflow:hidden`); e.dataset.z = z;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * .75); cv.height = Math.round(h * .75);
    cv.style.cssText = `width:${w}px;height:${h}px;display:block`; e.appendChild(cv);
    return { e, cv, ctx: cv.getContext('2d') };
  }
  function frameOf(name, ct) {
    const ims = CLIPIMG[name]; if (!ims || !ims.length) return null;
    const i = clamp(Math.floor(ct * D.clips[name].fps), 0, ims.length - 1);
    return ims[i].complete && ims[i].naturalWidth ? ims[i] : null;
  }
  // crop: fraction of the frame's height to show (1 = all), centred on cy (0..1, where the hero is ~ .5)
  function paint(c, name, ct, { crop = 1, cy = .5, zoom = 1, gray = 0, dark = 0, blur = 0 } = {}) {
    const im = frameOf(name, ct); if (!im) return;
    const W = im.naturalWidth, H = im.naturalHeight, ar = c.cv.width / c.cv.height;
    let sh = H * crop / zoom, sw = sh * ar; if (sw > W / zoom) { sw = W / zoom; sh = sw / ar; }
    const sx = (W - sw) / 2, sy = clamp(H * cy - sh / 2, 0, H - sh);
    c.ctx.filter = [gray ? `grayscale(${gray})` : '', dark ? `brightness(${1 - dark})` : '', blur ? `blur(${blur}px)` : ''].join(' ').trim() || 'none';
    c.ctx.drawImage(im, sx, sy, sw, sh, 0, 0, c.cv.width, c.cv.height);
  }
  const moment = (name, m, fb = 0) => { const c = (D.clips || {})[name]; return c && c.moments && c.moments[m] !== undefined ? c.moments[m] : fb; };
  // "from": a number, a moment name, or "moment-1.5" / "moment+0.5"
  function when(name, spec) {
    if (spec === undefined || spec === null || spec === '') return 0;
    if (typeof spec === 'number') return spec;
    const m = String(spec).match(/^([a-z_0-9]+)\s*([+-]\s*[\d.]+)?$/i);
    if (!m) return 0; const base = isNaN(+m[1]) ? moment(name, m[1], 0) : +m[1];
    return Math.max(0, base + (m[2] ? +m[2].replace(/\s/g, '') : 0));
  }
  const stat = (name, ct, k) => {     // live numbers recorded with the shot: [t, kills, hp 0..1, level, enemies]
    const s = ((D.clips || {})[name] || {}).series || []; let v = s.length ? s[0] : null;
    for (const r of s) { if (r[0] <= ct) v = r; else break; }
    return v ? v[{ kills: 1, hp: 2, level: 3, enemies: 4 }[k]] : 0;
  };

  // ---- layout: the game's own landscape screen (16:9, HUD included) across the reel, a blurred copy of it behind
  const GY = 626, GH = 608;                 // game screen: y 626..1234, full width
  function backdrop(name, clipT, t0, t1) {  // small canvas scaled up = a soft blur for free
    const e = mk('', 'bd', CAM, 'width:1080px;height:1920px;overflow:hidden'); e.dataset.z = 30;
    const cv = document.createElement('canvas'); cv.width = 135; cv.height = 240; cv.style.cssText = 'width:1080px;height:1920px;display:block;filter:blur(6px) brightness(.55) saturate(1.2);transform:scale(1.08)';
    e.appendChild(cv); const c = { e, cv, ctx: cv.getContext('2d') };
    add(t => { if (t < t0 || t >= t1) return T(e, { o: 0 }); paint(c, name, clipT(t), { zoom: 1.3 }); T(e, { o: 1 }); });
  }
  function gameScreen(name, clipT, t0, t1, { y = GY, zoom = 1, push = 0, gray = () => 0 } = {}) {
    const c = clipCanvas(1080, GH, 40);
    c.e.style.boxShadow = '0 0 0 6px #000, 0 30px 70px rgba(0,0,0,.6)';
    add(t => { if (t < t0 || t >= t1) return T(c.e, { o: 0 });
      paint(c, name, clipT(t), { zoom: zoom * (1 + push * P(t, t0, t1)), gray: gray(t) }); T(c.e, { y, o: 1 }); });
    return c;
  }

  // ---- text
  function headline(html, t0, t1, { y = 310, size = 118, w = 700, inn = 'slam' } = {}) {
    if (!html) return;
    const e = txt(hl(html), { w, size, color: '#fff', css: OUTLINE });
    add(t => { if (t0 < .15) t0 = 0; if (t < t0 || t > t1 + .15) return T(e, { o: 0 });
      const k = t0 === 0 ? 1 : ex(P(t, t0, t0 + .2)), q = eo(P(t, t1, t1 + .15));
      T(e, { x: 540 - w / 2, y: y - e.offsetHeight / 2, s: inn === 'slam' ? lerp(1.12, 1, k) : 1, o: clamp(k * 2) * (1 - q) }); });
    if (t0 > .15) ev(t0, 'pop');
    return e;
  }
  // spoken words as big two-colour subtitles (the current word yellow), lower third
  function subs(id, t0, { y = 1360 } = {}) {
    const text = (D.lines && D.lines[id]) || ''; if (!text) return;
    const words = text.split(' '), dur = VO(id), total = text.length, W = 700;
    const box = mk('', 'cap', CAM, `width:${W}px;text-align:center;font:900 70px "Inter Display";letter-spacing:-.02em;line-height:1.1;white-space:normal;color:#fff;${OUTLINE}`);
    box.dataset.z = 210;
    const spans = words.map(w => { const s = document.createElement('span'); s.textContent = w; s.style.cssText = 'display:inline-block;margin:0 .16em'; box.appendChild(s); return s; });
    let fs = 70; const fit = () => { while (box.offsetHeight > 118 && fs > 40) { fs -= 4; box.style.fontSize = fs + 'px'; } };   // at most 2 lines
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    let off = 0; const starts = words.map(w => { const a = off; off += w.length + 1; return t0 + dur * a / total * .92; });
    add(t => { if (t < t0 || t > t0 + dur + .3) return T(box, { o: 0 });
      T(box, { x: 540 - W / 2, y: Math.max(GY + GH + 50, Math.min(y - box.offsetHeight / 2, 1428 - box.offsetHeight)), o: 1 - P(t, t0 + dur + .1, t0 + dur + .3) });
      spans.forEach((s, i) => { const k = ex(P(t, starts[i], starts[i] + .14)), cur = t >= starts[i] && (i === words.length - 1 || t < starts[i + 1]);
        s.style.opacity = k < .01 ? 0 : 1; s.style.transform = `scale(${cur ? 1.1 : 1})`; s.style.color = cur ? YEL : '#fff'; }); });
  }
  function counter(kind, label, name, clipT, t0, t1, { y = 440 } = {}) {
    const e = txt('', { w: 600, size: 76, color: '#fff', css: OUTLINE });
    let last = -1;
    add(t => { if (t < t0 || t >= t1) return T(e, { o: 0 });
      const ct = clipT(t); let v;
      if (kind === 'timer') { const s = Math.max(0, ct + (D.timerBase || 0)); v = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
      else if (kind === 'hp') v = Math.round(stat(name, ct, 'hp') * 100) + '%';
      else v = fmtN(stat(name, ct, kind === 'enemies' ? 'enemies' : 'kills'));
      const html = `<span style="font-size:.55em;color:${YEL}">${label} </span>${v}`;
      if (html !== last) { e.innerHTML = html; last = html; }
      T(e, { x: 240, y: y - e.offsetHeight / 2, o: 1 }); });
  }
  function hpBar(name, clipT, t0, t1, { y = 1252 } = {}) {
    const e = mk(`<div style="width:560px;height:34px;border-radius:20px;background:rgba(0,0,0,.55);border:5px solid #000;overflow:hidden"><div class="f" style="height:100%;width:100%;background:${HHRED}"></div></div>`, 'bar', CAM);
    const f = e.querySelector('.f'); e.dataset.z = 205;
    add(t => { if (t < t0 || t >= t1) return T(e, { o: 0 }); const v = stat(name, clipT(t), 'hp');
      f.style.width = (clamp(v) * 100).toFixed(1) + '%'; f.style.background = v < .3 ? (Math.sin(t * 18) > 0 ? HHRED : '#fff') : '#40c057';
      T(e, { x: 260, y, o: 1 }); });
  }
  function label(text, x, y, t0, t1, { color = '#fff', bg = 'rgba(0,0,0,.6)', size = 58 } = {}) {
    const e = mk(hl(text), 'pill', CAM, `font:900 ${size}px "Inter Display";padding:12px 34px;color:${color};background:${bg};border:5px solid #000;letter-spacing:-.01em`);
    e.dataset.z = 206;
    add(t => { if (t < t0 || t >= t1) return T(e, { o: 0 }); const k = spring(P(t, t0, t0 + .45));
      T(e, { x: x - e.offsetWidth / 2, y: y - e.offsetHeight / 2, s: Math.min(1.05, k), o: clamp(k * 3) }); });
  }

  // ---- segments
  const SEG = {};
  // one shot, full screen
  SEG.clip = (s, t0, t1) => {
    const name = s.shot, from = when(name, s.from), rate = s.rate || 1;
    const clipT = t => from + Math.max(0, t - t0) * rate;
    if (rate === 1 && s.sound !== false) ev(t0, 'clip', { name, from, gain: s.gain || .8, dur: t1 - t0 });
    const freezeAt = s.freeze ? t1 - (s.freeze === true ? .7 : s.freeze) : 1e9;
    const ft = t => clipT(Math.min(t, freezeAt));
    backdrop(name, ft, t0, t1);
    gameScreen(name, ft, t0, t1, { zoom: s.zoom || 1, push: s.push === undefined ? .03 : s.push,
      gray: t => t >= freezeAt && s.freeze_gray !== false ? .85 * eo(P(t, freezeAt, freezeAt + .2)) : 0 });
    if (s.freeze) { ev(freezeAt, 'hit', { str: .9 }); if (s.freeze_text) label(s.freeze_text, 540, GY + GH / 2, freezeAt + .05, t1, { bg: HHRED }); }
    if (s.counter) counter(s.counter, s.counter_label || (s.counter === 'timer' ? 'TIME' : s.counter === 'hp' ? 'HP' : 'KILLS'), name, ft, t0, t1);
    if (s.hpbar) hpBar(name, ft, t0, t1);
    if (s.label) label(s.label, 540, s.label_y || 560, t0 + .1, t1);
    (s.punch || []).forEach(m => { const ct = when(name, m), at = t0 + (ct - from) / rate; if (at > t0 && at < t1) hit(at, s.punch_str || 1); });
  };
  // two shots, one above the other (A vs B). Each half shows the middle of its shot.
  SEG.split = (s, t0, t1) => {
    const halves = [s.top, s.bottom], Y = [250, 878];
    const bg = mk('', 'sbg', CAM, 'width:1080px;height:1920px;background:#101014'); bg.dataset.z = 29;
    add(t => T(bg, { o: t >= t0 && t < t1 ? 1 : 0 }));
    halves.forEach((h, i) => {
      const name = h.shot, from = when(name, h.from), rate = h.rate || 1, clipT = t => from + Math.max(0, t - t0) * rate;
      if (rate === 1 && h.sound !== false && i === (s.sound_from || 0)) ev(t0, 'clip', { name, from, gain: .8, dur: t1 - t0 });
      gameScreen(name, clipT, t0, t1, { y: Y[i], zoom: h.zoom || 1 });
      if (h.label) label(h.label, 540, i ? 1378 : 790, t0 + .1 + i * .35, t1, { bg: i ? '#1c7ed6' : HHRED });
      if (h.counter) counter(h.counter, h.counter_label || 'KILLS', name, clipT, t0, t1, { y: i ? 1285 : 690 });
    });
    const vs = mk('VS', 'vs', CAM, `font:900 74px "Inter Display";color:#fff;${OUTLINE};width:160px;text-align:center`); vs.dataset.z = 46;
    add(t => { if (t < t0 || t >= t1) return T(vs, { o: 0 }); const k = spring(P(t, t0 + .3, t0 + .8)); T(vs, { x: 460, y: 826, s: Math.max(.01, k), o: 1 }); });
  };
  // quick cuts: one short piece of each shot, each with its own label (tier lists, "every weapon", world tour)
  SEG.cuts = (s, t0, t1) => {
    const list = s.cuts, each = (t1 - t0) / list.length;
    list.forEach((k, i) => SEG.clip({ ...k, push: .06, sound: k.sound }, t0 + i * each, t0 + (i + 1) * each));
    list.forEach((k, i) => { if (i) ev(t0 + i * each - .08, 'swish'); });
  };
  // the store ending: the game behind (dark, blurred), the icon, the name, "free on Google Play"
  SEG.end = (s, t0, t1) => {
    const name = s.shot, from = when(name, s.from), c = clipCanvas(1080, 1920);
    add(t => { if (t < t0 - .05) return T(c.e, { o: 0 }); paint(c, name, from + (t - t0) * .5, { dark: .45, blur: 6, zoom: 1.08 }); T(c.e, { o: 1 }); });
    const icon = mk(`<img src="file://${D.icon}" style="width:300px;height:300px;border-radius:66px;border:8px solid #000;box-shadow:0 26px 60px rgba(0,0,0,.5);display:block">`, 'icon', CAM);
    icon.dataset.z = 220;
    add(t => { if (t < t0) return T(icon, { o: 0 }); const k = spring(P(t, t0 + .05, t0 + .6)); T(icon, { x: 390, y: 470, s: Math.max(.01, k), r: (1 - Math.min(1, k)) * -12, o: 1 }); });
    const title = txt('HORDE <span style="color:' + YEL + '">HUNTER</span>', { w: 740, size: 124, color: '#fff', css: OUTLINE });
    add(t => { if (t < t0) return T(title, { o: 0 }); const k = ex(P(t, t0 + .25, t0 + .5)); T(title, { x: 170, y: 830, s: lerp(1.4, 1, k), o: clamp(k * 2) }); });
    const cta = mk(hl(s.cta_text || 'FREE ON GOOGLE PLAY'), 'pill', CAM, `font:900 58px "Inter Display";padding:20px 46px;color:#000;background:${YEL};border:6px solid #000;letter-spacing:-.01em`);
    cta.dataset.z = 221;
    add(t => { if (t < t0) return T(cta, { o: 0 }); const k = spring(P(t, t0 + .5, t0 + 1.0)), p = 1 + .04 * Math.sin((t - t0) * 7);
      T(cta, { x: 540 - cta.offsetWidth / 2, y: 1040, s: Math.min(1.05, k) * p, o: clamp(k * 3) }); });
    ev(t0 + .05, 'whoosh', { dir: 1 }); ev(t0 + .5, 'pop');
  };

  FORMATS.hordehunter = () => {
    let t = 0, drop = null;
    const segs = D.edit || [];
    segs.forEach((s, i) => {
      let d = s.dur || 3;
      if (s.say) d = Math.max(d, VO(s.say) + (s.pad === undefined ? .35 : s.pad));
      const t0 = t, t1 = t + d;
      SEG[s.type || 'clip'](s, t0, t1);
      if (s.say) { say(t0 + (s.say_at || .05), s.say); if (s.subs !== false && (s.type !== 'split' || s.subs)) subs(s.say, t0 + (s.say_at || .05)); }
      if (s.head) headline(s.head, s.head_from === 'video' ? 0 : t0, s.head_to === 'video' ? 1e9 : (s.head_until ? t0 + s.head_until : t1), { y: s.head_y || 330 });
      if (s.head2) headline(s.head2, t0 + (s.head2_at || .4), t1, { y: (s.head_y || 330) + 120, size: 64 });
      if (s.drop && drop === null) { drop = t0; hit(t0, 1); }
      if (i && s.type !== 'cuts' && !s.no_swish) ev(t0 - .08, 'swish');
      t = t1;
    });
    // the very first headline stays from frame 0 (people decide in half a second)
    if (D.hook && !segs.some(s => s.head && s.head_from === 'video')) headline(D.hook, 0, D.hookUntil || 2.2);
    return { dur: t, drop: drop === null ? Math.max(0, t - 3) : drop, raw: true, bg: false, cam: () => ({ s: 1, r: 0 }) };
  };
})();
