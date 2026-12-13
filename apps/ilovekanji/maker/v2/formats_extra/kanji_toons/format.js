// kanji_toons – every kanji is a cartoon character: a coloured body with the kanji on it, a face with moods, arms and legs.
// A skit (D.extra: cast + steps, from lines.py data()) is played step by step; almost no talking – bubbles, captions,
// the native Japanese word and one short voice line. Rules for writing skits: SCRIPT.md.
FORMATS["kanji_toons"] = () => {
  const N = "kanji_toons", X = D.extra || {}, V = X.vars || {}, FLOOR = 1240, DARK = '#1b1b22';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');

  // ------------------------------------------------------------ stage: bold gradient + slowly turning cartoon rays
  const [c1, c2] = Array.isArray(X.bg) ? X.bg : [X.bg || '#ff5f6d', X.bg || '#ffc371'];
  const stage = mk('', '', CAM, `width:1080px;height:1920px;background:linear-gradient(160deg,${c1},${c2})`);
  const rays = mk('', '', CAM, `width:2400px;height:2400px;border-radius:50%;background:repeating-conic-gradient(rgba(255,255,255,.13) 0 9deg,rgba(255,255,255,0) 9deg 18deg)`);
  const floorE = mk('', '', CAM, `width:1300px;height:620px;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.28),rgba(255,255,255,0) 70%)`);
  add(t => { T(stage, { o: 1 }); T(rays, { x: -660, y: 160, r: t * 9, o: 1 }); T(floorE, { x: -110, y: FLOOR - 120, o: 1 }); });

  // ------------------------------------------------------------ characters
  const MOUTH = {
    happy: '<path d="M178 186 Q210 228 242 186 Z" fill="#1b1b22"/><path d="M196 206 Q210 220 224 206 Z" fill="#ff6b81"/>',
    love: '<path d="M178 186 Q210 228 242 186 Z" fill="#1b1b22"/><path d="M196 206 Q210 220 224 206 Z" fill="#ff6b81"/>',
    neutral: '<path d="M190 198 L230 198" stroke="#1b1b22" stroke-width="7" stroke-linecap="round"/>',
    sad: '<path d="M184 210 Q210 186 236 210" stroke="#1b1b22" stroke-width="7" fill="none" stroke-linecap="round"/>',
    cry: '<path d="M180 214 Q210 184 240 214 Z" fill="#1b1b22"/>',
    shock: '<ellipse cx="210" cy="202" rx="17" ry="23" fill="#1b1b22"/>',
    angry: '<rect x="182" y="190" width="56" height="22" rx="6" fill="#fff" stroke="#1b1b22" stroke-width="6"/><path d="M196 190 V212 M210 190 V212 M224 190 V212" stroke="#1b1b22" stroke-width="4"/>',
    smug: '<path d="M186 200 Q216 214 240 190" stroke="#1b1b22" stroke-width="7" fill="none" stroke-linecap="round"/>',
    sleepy: '<ellipse cx="210" cy="202" rx="9" ry="11" fill="#1b1b22"/>',
    cool: '<path d="M186 200 Q216 214 240 190" stroke="#1b1b22" stroke-width="7" fill="none" stroke-linecap="round"/>',
    talk: '<ellipse cx="210" cy="200" rx="20" ry="16" fill="#1b1b22"/><ellipse cx="210" cy="208" rx="10" ry="6" fill="#ff6b81"/>'
  };
  const heart = (x, y, s, c = '#ff2e63') => `<path transform="translate(${x},${y}) scale(${s})" d="M0 -6 C-6 -16 -22 -12 -20 2 C-18 12 -6 18 0 26 C6 18 18 12 20 2 C22 -12 6 -16 0 -6 Z" fill="${c}" stroke="#1b1b22" stroke-width="3"/>`;
  function eyes(mood, lx, blink, col) {
    const E = (cx) => {
      const px = cx + lx * 9;
      if (blink || mood === 'sleepy') return `<path d="M${cx - 22} 142 Q${cx} 152 ${cx + 22} 142" stroke="#1b1b22" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      if (mood === 'happy') return `<path d="M${cx - 22} 146 Q${cx} 120 ${cx + 22} 146" stroke="#1b1b22" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      if (mood === 'love') return heart(cx, 138, 1.25);
      if (mood === 'cool') return '';
      const r = mood === 'shock' ? 33 : 27, pr = mood === 'shock' ? 8 : 12;
      let s = `<circle cx="${cx}" cy="140" r="${r}" fill="#fff" stroke="#1b1b22" stroke-width="6"/><circle cx="${px}" cy="${mood === 'sad' || mood === 'cry' ? 146 : 142}" r="${pr}" fill="#1b1b22"/><circle cx="${px + 4}" cy="137" r="4" fill="#fff"/>`;
      if (mood === 'smug') s += `<path d="M${cx - 31} 140 A31 31 0 0 1 ${cx + 31} 140 Z" fill="${col}" stroke="#1b1b22" stroke-width="6"/>`;
      return s;
    };
    let s = E(168) + E(252);
    if (mood === 'angry') s += '<path d="M138 104 L196 124 M282 104 L224 124" stroke="#1b1b22" stroke-width="9" stroke-linecap="round"/>';
    if (mood === 'sad' || mood === 'cry') s += '<path d="M140 120 L192 104 M280 120 L228 104" stroke="#1b1b22" stroke-width="8" stroke-linecap="round"/>';
    if (mood === 'cool') s += '<rect x="128" y="118" width="74" height="44" rx="14" fill="#111"/><rect x="218" y="118" width="74" height="44" rx="14" fill="#111"/><path d="M202 132 H218" stroke="#111" stroke-width="8"/><path d="M140 128 L160 128" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>';
    if (mood === 'happy' || mood === 'love') s += '<ellipse cx="136" cy="186" rx="18" ry="10" fill="#ff8fa3" opacity=".75"/><ellipse cx="284" cy="186" rx="18" ry="10" fill="#ff8fa3" opacity=".75"/>';
    return s;
  }
  const limb = (x, y, len, ang, w = 11, end = 'hand') => `<g transform="rotate(${ang.toFixed(1)} ${x} ${y})"><path d="M${x} ${y} L${x} ${y + len}" stroke="#1b1b22" stroke-width="${w}" stroke-linecap="round"/>` +
    (end === 'hand' ? `<circle cx="${x}" cy="${y + len + 4}" r="14" fill="#fff" stroke="#1b1b22" stroke-width="6"/>` : `<ellipse cx="${x + (x < 210 ? -10 : 10)}" cy="${y + len + 6}" rx="28" ry="13" fill="#1b1b22"/>`) + '</g>';

  const chars = {}, order = [], REVEAL = { t: 1e9 };
  class Toon {
    constructor(id, c) {
      this.id = id; this.glyph = c.glyph; this.label = c.label || ''; this.color = c.color || '#ffd23f';
      this.e = mk('', '', CAM, 'width:420px;height:560px'); this.e.style.setProperty('--body', this.color);
      this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.svg.setAttribute('viewBox', '0 0 420 560');
      this.svg.setAttribute('width', 420); this.svg.setAttribute('height', 560); this.svg.style.overflow = 'visible'; this.e.appendChild(this.svg);
      this.tag = mk(this.label, 'pill', CAM, `font:900 32px "Inter Display";letter-spacing:.03em;padding:9px 22px;background:#fff;color:${DARK};border:5px solid ${DARK}`);
      this.x = 540; this.on = []; this.moves = []; this.acts = []; this.moods = [[0, 'neutral']]; this.looks = [[0, 0]]; this.fx = []; this.talk = [];
      this.glowAt = 1e9; this.dimAt = 1e9; this.revealAt = 1e9; this.key = '';
    }
    visible(t) { return this.on.some(([a, b]) => t >= a && t < b); }
    posX(t) { let x = this.x0; for (const m of this.moves) { if (t >= m.t1) x = m.x1; else if (t > m.t0) { x = lerp(m.x0, m.x1, eio(P(t, m.t0, m.t1))); break; } } return x; }
    walking(t) { return this.moves.some(m => t > m.t0 && t < m.t1 && Math.abs(m.x1 - m.x0) > 40); }
    at(list, t) { let v = list[0][1]; for (const [a, b] of list) if (t >= a) v = b; return v; }
    draw(t) {
      if (!this.visible(t)) { T(this.e, { o: 0 }); T(this.tag, { o: 0 }); return; }
      const [a] = this.on.find(([a, b]) => t >= a && t < b);
      const pop = a < .05 ? 1 : spring(P(t, a, a + .45));
      let x = this.posX(t), y = 0, r = 0, s = this.scale || 1.3, sy = 1, armL = 22, armR = -22, legL = 0, legR = 0;
      const walk = this.walking(t), ph = t * 11;
      sy *= 1 + .025 * Math.sin(t * 5 + this.id.length);                            // breathing
      armL += 6 * Math.sin(t * 2.4 + 1); armR -= 6 * Math.sin(t * 2.4);
      if (walk) { legL = 24 * Math.sin(ph); legR = -24 * Math.sin(ph); armL = 22 - 30 * Math.sin(ph); armR = -22 - 30 * Math.sin(ph); y -= Math.abs(Math.sin(ph)) * 22; }
      for (const A of this.acts) {
        const p = P(t, A.t0, A.t1); if (t < A.t0) continue;
        if (A.k === 'jump' && t < A.t1) { y -= Math.sin(Math.PI * p) * 230; armL = 150; armR = -150; legL = -20; legR = 20; sy *= p < .12 ? 1 - .2 * Math.sin(Math.PI * p / .12) : 1; }
        if (A.k === 'jump' && t >= A.t1 && t < A.t1 + .2) sy *= 1 - .18 * Math.sin(Math.PI * P(t, A.t1, A.t1 + .2));
        if (A.k === 'shake' && t < A.t1) { x += Math.sin(t * 70) * 16 * (1 - p); r += Math.sin(t * 50) * 5 * (1 - p); }
        if (A.k === 'spin' && t < A.t1) r += 360 * eio(p);
        if (A.k === 'fall') { const q = eo(clamp(p * 1.4)); r += (A.dir || 1) * 88 * q; y += 60 * q; }
        if (A.k === 'grow') s = lerp(A.s0, A.s1, spring(p));
        if (A.k === 'wave' && t < A.t1) armR = -140 + 30 * Math.sin(t * 16);
        if (A.k === 'gather' && t < A.t1) { y -= Math.sin(Math.PI * p) * 140; }
      }
      const glow = t >= this.glowAt, dim = t >= this.dimAt;
      if (glow) { armL = 155 + 8 * Math.sin(t * 9); armR = -155 - 8 * Math.sin(t * 9); y -= Math.abs(Math.sin(t * 6)) * 26 * clamp(P(t, this.glowAt, this.glowAt + .3)); }
      const mood = this.at(this.moods, t), lx = this.at(this.looks, t);
      const blink = !['happy', 'sleepy', 'love', 'cool'].includes(mood) && ((t + this.id.length * .7) % 2.7) < .12;
      const talking = this.talk.some(([a, b]) => t >= a && t < b) && Math.sin(t * 26) > 0;
      const body = glow ? '#ffe14d' : dim ? '#b9b9c2' : this.color;
      const k = [mood, blink, talking, glow, dim, Math.round(armL), Math.round(armR), Math.round(legL), Math.round(legR), lx, Math.round(y / 8)].join('|');
      if (k !== this.key) {
        this.key = k;
        const rays = glow ? `<g opacity=".9">${Array.from({ length: 12 }, (_, i) => `<path d="M210 230 L${210 + Math.cos(i * .5236) * 330} ${230 + Math.sin(i * .5236) * 330} L${210 + Math.cos(i * .5236 + .14) * 330} ${230 + Math.sin(i * .5236 + .14) * 330} Z" fill="#fff6b0"/>`).join('')}</g>` : '';
        const sh = clamp(1 + y / 400, .35, 1);   // the shadow stays on the floor when the character jumps
        this.svg.innerHTML = `<ellipse cx="210" cy="${(490 - y / s).toFixed(1)}" rx="${(150 * sh).toFixed(1)}" ry="${(20 * sh).toFixed(1)}" fill="rgba(0,0,0,.25)"/>` + rays + limb(170, 380, 78, legL, 13, 'foot') + limb(250, 380, 78, legR, 13, 'foot') + limb(80, 250, 92, armL) + limb(340, 250, 92, armR) +
          `<rect x="70" y="60" width="280" height="330" rx="74" fill="${body}" stroke="#1b1b22" stroke-width="9"/>` +
          `<rect x="92" y="78" width="236" height="60" rx="30" fill="#fff" opacity=".25"/>` +
          `<text x="210" y="368" text-anchor="middle" font-family="JP" font-size="${this.glyph.length > 1 ? 96 : 170}" fill="#1b1b22">${this.glyph}</text>` +
          eyes(mood, lx, blink, body) + (talking ? MOUTH.talk : (MOUTH[mood] || MOUTH.neutral));
      }
      const o = (dim ? .75 : 1) * clamp(pop * 3);
      this.cx = x; this.headY = FLOOR - 490 * s + 60 * s + y * 1; this.s = s;
      T(this.e, { x: x - 210, y: FLOOR - 280 - 210 * s + y, s: s * Math.min(1.08, pop), r, o, ...(sy !== 1 ? {} : {}) });
      this.e.style.transform += ` scaleY(${sy.toFixed(3)})`;
      const showTag = this.label && t < REVEAL.t && !glow && !this.hideTag;
      const tagO = showTag ? clamp(P(t, a + .2, a + .5)) * (this.at(this.looks, t) !== null ? 1 : 1) : (t >= this.revealAt ? 0 : 0);
      T(this.tag, { x: clamp(x - this.tag.offsetWidth / 2, 205, 875 - this.tag.offsetWidth), y: FLOOR + 22, o: tagO * o });
      this.drawFx(t, x, y, s);
    }
    drawFx(t, x, y, s) {
      this.fx.forEach(F => {
        const p = (t - F.t) / 1.6;
        if (!F.e) F.e = mk('', '', CAM, 'width:420px;height:560px');
        if (p < 0 || p > 1 || !this.visible(t)) return T(F.e, { o: 0 });
        let h = '';
        const k = F.fx;
        if (k === 'hearts') for (let i = 0; i < 4; i++) { const q = (p * 1.4 + i * .22) % 1; h += heart(80 + i * 85, 60 - q * 220, .9 + .5 * Math.sin(q * 3)); }
        if (k === 'sparkle') for (let i = 0; i < 6; i++) { const a = i * 1.047 + p * 2, rr = 240 + 20 * Math.sin(t * 8 + i), ss = .6 + .5 * Math.abs(Math.sin(t * 7 + i * 1.3));
          h += `<path transform="translate(${210 + Math.cos(a) * rr},${240 + Math.sin(a) * rr * .9}) scale(${ss})" d="M0 -34 L9 -9 L34 0 L9 9 L0 34 L-9 9 L-34 0 L-9 -9 Z" fill="#fff36b" stroke="#1b1b22" stroke-width="4"/>`; }
        if (k === 'sweat') h += `<path transform="translate(345,${70 + p * 120}) scale(1.4)" d="M0 -22 C10 -6 16 4 16 12 A16 16 0 0 1 -16 12 C-16 4 -10 -6 0 -22 Z" fill="#7cc8ff" stroke="#1b1b22" stroke-width="4"/>`;
        if (k === 'anger') { const sc = 1 + .2 * Math.sin(t * 20); h += `<g transform="translate(340,40) scale(${sc})" stroke="#e8202a" stroke-width="11" stroke-linecap="round" fill="none"><path d="M-30 -8 Q-12 -10 -10 -30"/><path d="M30 -8 Q12 -10 10 -30"/><path d="M-30 8 Q-12 10 -10 30"/><path d="M30 8 Q12 10 10 30"/></g>`; }
        if (k === 'zzz') for (let i = 0; i < 3; i++) { const q = (p + i * .3) % 1; h += `<text x="${330 + q * 70}" y="${60 - q * 160}" font-family="Inter Display" font-weight="900" font-size="${50 + i * 14}" fill="#fff" stroke="#1b1b22" stroke-width="5" paint-order="stroke">Z</text>`; }
        if (k === 'question' || k === 'exclaim') { const sc = spring(clamp(p * 4)); h += `<text x="350" y="40" transform="rotate(12 350 40)" text-anchor="middle" font-family="Inter Display" font-weight="900" font-size="${150 * sc}" fill="${k === 'exclaim' ? '#e8202a' : '#fff'}" stroke="#1b1b22" stroke-width="8" paint-order="stroke">${k === 'exclaim' ? '!' : '?'}</text>`; }
        if (k === 'tears') for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const q = (p * 2 + j * .33) % 1; h += `<path transform="translate(${i ? 268 : 152},${165 + q * 150}) scale(.9)" d="M0 -16 C8 -4 12 3 12 9 A12 12 0 0 1 -12 9 C-12 3 -8 -4 0 -16 Z" fill="#7cc8ff" opacity="${1 - q}"/>`; }
        if (k === 'fire') for (let i = 0; i < 7; i++) { const fl = 1 + .25 * Math.sin(t * 18 + i * 2); h += `<path transform="translate(${60 + i * 50},${380}) scale(${fl})" d="M0 0 C-30 -40 -10 -90 0 -140 C10 -90 30 -40 0 0 Z" fill="${i % 2 ? '#ff7b00' : '#ffcc00'}" opacity=".85"/>`; }
        F.e.innerHTML = `<svg viewBox="0 0 420 560" width="420" height="560" style="overflow:visible">${h}</svg>`;
        T(F.e, { x: x - 210, y: FLOOR - 280 - 210 * s + y, s, o: clamp((1 - p) * 4) });
      });
    }
  }
  Object.entries(X.cast || {}).forEach(([id, c]) => { chars[id] = new Toon(id, c); order.push(chars[id]); });
  add(t => order.forEach(c => c.draw(t)));

  // ------------------------------------------------------------ bubbles, captions, labels
  function bubble(who, text, t0, t1) {
    const c = chars[who]; if (!c) return;
    const b = mk(`<div style="position:relative">${text}<div style="position:absolute;left:50%;bottom:-38px;width:34px;height:34px;background:#fff;border-right:6px solid ${DARK};border-bottom:6px solid ${DARK};transform:translateX(-50%) rotate(45deg)"></div></div>`,
      'pill', CAM, `font:900 54px "Inter Display";letter-spacing:-.01em;line-height:1.1;white-space:normal;text-align:center;max-width:560px;padding:24px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:44px;box-shadow:0 14px 0 rgba(0,0,0,.18)`);
    ev(t0, 'blip'); c.talk.push([t0, t1 - .25]);
    add(t => { if (t < t0 || t > t1) return T(b, { o: 0 });
      const k = spring(P(t, t0, t0 + .4)), w = b.offsetWidth, h = b.offsetHeight;
      const bx = clamp(c.cx - w / 2, 205, 875 - w), by = Math.max(topBusy(t) ? 470 : 300, c.headY - 60 - h);
      T(b, { x: bx, y: by, s: Math.min(1, k), o: clamp(k * 3) * (1 - P(t, t1 - .15, t1)) }); });
  }
  let capTop = [];
  const topBusy = t => capTop.some(([a, b]) => t >= a && t < b);
  function caption(text, t0, t1, pos = 'top') {
    const y = pos === 'top' ? 390 : 1330;
    const s = new Slam(fillV(text).toUpperCase().replace(/\*([^*]+)\*/g, '<span style="color:#ffe14d">$1</span>'), { y, size: 108, maxW: 620, color: '#fff' });
    s.e.style.webkitTextStroke = '14px #1b1b22'; s.e.style.paintOrder = 'stroke fill';
    if (t0 > .1) ev(t0, 'pop');
    add(t => s.update(t, t0, t1, { inn: 'slam', out: 'up' }));
    if (pos === 'top') capTop.push([t0, t1]);
  }
  function reveal(c, t0, t1) {
    const card = mk(`<span class="jp" style="font-size:72px">${c.glyph}</span>&nbsp; = &nbsp;${(V.M || c.label || '').toUpperCase()}<div style="font:800 32px 'Inter Display';margin-top:2px;color:#555;white-space:nowrap"><span class="jp">${V.W || ''}</span> · <span class="jp" style="color:${RED}">${V.WR || ''}</span> · ${V.WM || ''}</div>`,
      'pill', CAM, `font:900 54px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:640px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px;box-shadow:0 14px 0 rgba(0,0,0,.18)`);
    c.revealAt = t0; REVEAL.t = Math.min(REVEAL.t, t0); ev(t0, 'correct');
    add(t => { if (t < t0 || t > t1) return T(card, { o: 0 }); const k = spring(P(t, t0, t0 + .5)); T(card, { x: 540 - card.offsetWidth / 2, y: FLOOR - 50, s: Math.min(1, k), o: clamp(k * 3) }); });
  }

  // ------------------------------------------------------------ the hook: big caption on frame 0 (from the plan / recipe hook)
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: '{AM} + {BM} = ?', at: '' }]);
  const hookT = hs.map(h => h.at ? wordTime(N + '_1', h.at, 0) : 0);

  // ------------------------------------------------------------ compile the skit
  const DUR = { enter: .45, move: .7, exit: .7, jump: .6, shake: .5, spin: .6, fall: .6, grow: .45, face: .05, emote: .9, merge: 1.35,
    glow: .9, dim: .3, reveal: .7, look: .05, caption: .3, bg: .05, wave: .7 };
  let t = .05, prev = .05, ends = [];
  const caps = [];   // [t, text, pos]
  hs.forEach((h, i) => caps.push([hookT[i], h.text, 'top']));
  (X.steps || []).forEach(st => {
    const start = st.with ? prev : t; let d = DUR[st.do] ?? .4;
    const c = chars[st.who];
    if (st.do === 'enter' && c) {
      const fromX = st.from === 'left' ? -260 : st.from === 'right' ? 1340 : (st.x ?? 540);
      c.x0 = fromX; const x1 = st.x ?? 540; c.on.push([start < .1 ? 0 : start, 1e9]);
      if (fromX !== x1) { d = .9; c.moves.push({ t0: start, t1: start + d, x0: fromX, x1 }); ev(start, 'whoosh', { dir: st.from === 'left' ? 1 : -1 }); }
      else if (start > .1) ev(start, 'pop');
      c.lastX = x1;
    } else if ((st.do === 'move' || st.do === 'exit') && c) {
      const x1 = st.do === 'exit' ? (st.to === 'left' ? -300 : 1380) : (st.x ?? 540);
      d = Math.max(.5, Math.abs(x1 - (c.lastX ?? 540)) / 900); c.moves.push({ t0: start, t1: start + d, x0: c.lastX ?? 540, x1 }); c.lastX = x1;
      if (st.do === 'exit') { c.on = c.on.map(([a, b]) => b > start ? [a, start + d] : [a, b]); ev(start, 'whoosh', { dir: 1 }); }
    } else if (['jump', 'shake', 'spin', 'fall', 'wave'].includes(st.do) && c) {
      c.acts.push({ k: st.do, t0: start, t1: start + d, dir: st.dir }); ev(start, { jump: 'boing', shake: 'swish', spin: 'swish', fall: 'hitsmall', wave: 'pop' }[st.do]);
    } else if (st.do === 'grow' && c) { const s0 = c.scale || 1.3; c.scale = clamp(st.s || 1.6, .5, 1.8); c.acts.push({ k: 'grow', t0: start, t1: start + d, s0, s1: c.scale }); ev(start, 'boing'); }
    else if (st.do === 'face' && c) c.moods.push([start, st.mood || 'neutral']);
    else if (st.do === 'look' && c) { const o = chars[st.at]; c.looks.push([start, o ? Math.sign((o.lastX ?? 540) - (c.lastX ?? 540)) : 0]); }
    else if (st.do === 'emote' && c) { c.fx.push({ t: start, fx: st.fx || 'sparkle' }); ev(start, st.fx === 'anger' ? 'hitsmall' : 'pop'); }
    else if (st.do === 'say' && c) { d = clamp(.8 + .055 * (st.text || '').length, 1.1, 3.2); bubble(st.who, st.text || '', start, start + d); }
    else if (st.do === 'voice') { const id = st.id; if (id && D.lines[id]) { say(start, id); d = VO(id) + .1; if (id !== N + '_1') captions(id, start, { y: 1340, size: 50 }); } else d = 0; }
    else if (st.do === 'native') { ev(start, 'native'); d = D.native_dur + .35; }
    else if (st.do === 'caption') { caps.push([start, st.text, st.pos === 'bottom' ? 'bottom' : 'top']); }
    else if (st.do === 'glow' && c) { c.glowAt = start; ev(start, 'correct'); hit(start, .5, 800); }
    else if (st.do === 'dim' && c) { c.dimAt = start; c.moods.push([start, 'sad']); }
    else if (st.do === 'reveal' && c) { reveal(c, start, 1e9); }
    else if (st.do === 'merge') {
      const ws = (st.who || []).map(w => chars[w]).filter(Boolean), k = chars[st.into];
      if (k) {
        ws.forEach(w => { w.moves.push({ t0: start, t1: start + .35, x0: w.lastX ?? 540, x1: 540 }); w.lastX = 540; w.acts.push({ k: 'gather', t0: start + .3, t1: start + .6 });
          w.on = w.on.map(([a, b]) => b > start ? [a, start + .6] : [a, b]); w.hideTag = false; });
        const tp = start + .6; k.x0 = 540; k.lastX = 540; k.on.push([tp, 1e9]); k.scale = 1.42; k.revealAt = 1e9;
        ev(start, 'swish'); ev(tp, 'poof'); hit(tp, 1, 800); ev(tp, 'drop'); window.__drop = window.__drop || tp;
        const puffs = Array.from({ length: 14 }, (_, i) => ({ e: mk('', '', CAM, `width:150px;height:150px;border-radius:50%;background:#fff;border:7px solid ${DARK}`), a: i / 14 * 6.283 + rnd() * .3, v: 260 + rnd() * 260, s: .6 + rnd() * .8 }));
        add(tt => puffs.forEach(p => { const q = P(tt, tp - .05, tp + .7); if (q <= 0 || q >= 1) return T(p.e, { o: 0 });
          T(p.e, { x: 540 - 75 + Math.cos(p.a) * p.v * eo(q), y: FLOOR - 300 + Math.sin(p.a) * p.v * .8 * eo(q), s: p.s * (1 - q * .6) * spring(clamp(q * 4)), o: 1 - q * q }); }));
      }
    } else if (st.do === 'wait') d = clamp(+st.s || .5, .1, 3);
    t = Math.max(t, start + d); prev = start;
  });
  const tEnd0 = t + .5;
  caps.sort((a, b) => a[0] - b[0]);
  ['top', 'bottom'].forEach(pos => { const L = caps.filter(c => c[2] === pos); L.forEach((c, i) => caption(c[1], c[0], i < L.length - 1 ? L[i + 1][0] - .03 : tEnd0 - .1, pos)); });
  // everything of the skit fades out under the outro
  add(tt => { if (tt > tEnd0) order.forEach(c => { T(c.e, { o: 0 }); T(c.tag, { o: 0 }); }); });

  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: window.__drop || 1, cam: tt => ({ s: 1 + .012 * Math.sin(tt * .7), r: .4 * Math.sin(tt * .5) }) };
};
