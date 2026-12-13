// kanji_toxic – "Toxic vs Normal" (relationships niche). Pink dating-show set, the kanji on top, two cartoon glasses with faces.
// Five habits of "you & {K}" drop into a glass one by one: splash, the glass reacts, verdict stamp. NORMAL overflows at the end.
FORMATS["kanji_toxic"] = () => {
  const N = "kanji_toxic", V = Object.assign({}, (D.extra || {}).vars || {}, { S: (D.strokes || []).length || '' }), DARK = '#2b0f2a';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L|S)\}/g, (_, k) => V[k] ?? '');
  // set: pink gradient, soft spotlight, floating hearts
  mk('', '', CAM, 'width:1080px;height:1920px;background:radial-gradient(ellipse 75% 55% at 50% 42%,#ff9ad5,#c2408f 55%,#4a1240)');
  const spot = mk('', '', CAM, 'width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.35),transparent 65%)');
  const hearts = Array.from({ length: 18 }, () => ({ e: mk(rnd() > .3 ? '♥' : '✦', '', CAM, `font:900 ${30 + rnd() * 50}px "Inter Display";color:rgba(255,255,255,${.25 + rnd() * .35})`), x: rnd() * 1080, y: rnd() * 1920, v: 40 + rnd() * 60, p: rnd() * 6 }));
  const counter = mk('', '', CAM, 'width:1080px;height:260px;background:linear-gradient(180deg,#ffd6ec,#e58cc0);box-shadow:0 -10px 40px rgba(0,0,0,.25)');
  // the kanji on top (a glossy tile with a tiny crown of hearts)
  const KS = 290;
  const kt = mk(`<div class="jp" style="width:${KS}px;height:${KS}px;border-radius:70px;background:linear-gradient(160deg,#fff,#ffe3f1);border:10px solid ${DARK};box-shadow:0 20px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:215px;line-height:1;color:${DARK}">${V.K}</div>`, '', CAM, `width:${KS}px;height:${KS}px`);
  // two glasses with faces
  const GW = 330, GH = 420, GY = 1045;
  const glass = (lab, liq, col) => {
    const e = mk(`<div style="position:absolute;left:0;top:0;width:${GW}px;height:${GH}px;clip-path:polygon(0 0,100% 0,86% 100%,14% 100%);background:rgba(255,255,255,.35);"></div>
      <div class="lq" style="position:absolute;left:0;bottom:0;width:${GW}px;height:0;background:${liq}"></div>
      <svg width="${GW}" height="${GH}" style="position:absolute;left:0;top:0;overflow:visible"><polygon points="0,0 ${GW},0 ${GW * .86},${GH} ${GW * .14},${GH}" fill="none" stroke="${DARK}" stroke-width="10" stroke-linejoin="round"/>
        <g class="face" transform="translate(${GW / 2},${GH * .42})"><ellipse class="eL" cx="-48" cy="0" rx="16" ry="22" fill="${DARK}"/><ellipse class="eR" cx="48" cy="0" rx="16" ry="22" fill="${DARK}"/>
        <path class="mo" d="M-40 46 Q0 80 40 46" stroke="${DARK}" stroke-width="10" fill="none" stroke-linecap="round"/></g></svg>`, '', CAM, `width:${GW}px;height:${GH}px`);
    const l = mk(lab, 'pill', CAM, `font:900 38px "Inter Display";padding:10px 26px;background:${col};color:#fff;border:5px solid ${DARK};letter-spacing:.03em`);
    return { e, l, lq: e.querySelector('.lq'), mo: e.querySelector('.mo'), eyes: [e.querySelector('.eL'), e.querySelector('.eR')], lvl: 0 };
  };
  const G = [glass('☠ TOXIC', 'linear-gradient(180deg,#8bff5a,#3c9a20)', '#5b1d8a'), glass('NORMAL ♥', 'linear-gradient(180deg,#ffb3d9,#ff4fa3)', '#ff3d7f')];
  const GX = [195, 555];
  // the habits (real data only): 0 = toxic, 1 = normal
  const H = [
    ['Memorizing {K} as random lines', 0],
    ['Seeing *{A} + {B}* inside it', 1],
    ['Writing its {S} strokes in any order', 0],
    ['Learning it inside *{W}*', 1],
    ['Saying *{WR}* out loud', 1]];
  const cards = H.map(([txt]) => mk(fillV(txt).replace(/\*([^*]+)\*/g, `<span class="jp" style="color:#ff3d7f">$1</span>`), 'pill', CAM,
    `font:900 46px "Inter Display";padding:16px 30px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:34px;white-space:normal;text-align:center;max-width:560px;line-height:1.1`));
  const stamps = H.map(([, v]) => mk(v ? 'NORMAL ✓' : 'TOXIC ☠', 'pill', CAM, `font:900 64px "Inter Display";padding:10px 30px;background:${v ? '#ff3d7f' : '#5b1d8a'};color:#fff;border:6px solid ${DARK};letter-spacing:.04em`));
  const final = mk(`<span class="jp" style="font-size:70px">${V.K}</span>&nbsp; = &nbsp;${String(V.M || '').toUpperCase()}<div style="font:800 32px 'Inter Display';margin-top:2px;color:#555;white-space:nowrap"><span class="jp">${V.W}</span> · <span class="jp" style="color:${RED}">${V.WR}</span> · ${V.WM}</div>`,
    'pill', CAM, `font:900 54px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:560px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px`);
  const splash = [];
  // timeline
  const h0 = .05; say(h0, N + '_1');
  const T0 = 1.5, STEP = 1.75, tS = H.map((_, i) => T0 + i * STEP), DROP = 1.0;
  tS.forEach((ts, i) => { ev(ts, 'pop'); ev(ts + DROP - .25, 'whoosh', { dir: H[i][1] ? 1 : -1 }); ev(ts + DROP, 'stamp'); ev(ts + DROP + .05, H[i][1] ? 'correct' : 'boing'); hit(ts + DROP, .35, GY + 200);
    for (let k = 0; k < 10; k++) splash.push({ t0: ts + DROP, g: H[i][1], a: -Math.PI * (.15 + .7 * rnd()), v: 250 + rnd() * 380,
      e: mk(H[i][1] ? '♥' : '●', '', CAM, `font:900 ${30 + rnd() * 30}px "Inter Display";color:${H[i][1] ? '#ff4fa3' : '#6ddc3a'};-webkit-text-stroke:3px ${DARK}`) }); });
  const tLast = tS[4] + DROP, tFin = tLast + .5, tN = tS[4] + .35;
  ev(tN, 'native'); ev(tFin, 'riser', { dur: .5 }); hit(tFin + .5, .6, 700); ev(tFin + .5, 'correct');
  for (let k = 0; k < 26; k++) splash.push({ t0: tFin + .5 + rnd() * .3, g: 1, a: -Math.PI * (.1 + .8 * rnd()), v: 350 + rnd() * 600,
    e: mk('♥', '', CAM, `font:900 ${40 + rnd() * 50}px "Inter Display";color:#ff4fa3;-webkit-text-stroke:3px ${DARK}`) });
  const tEnd0 = Math.max(tFin + 2.0, tN + D.native_dur + .8);
  add(t => {
    T(spot, { x: 90, y: 150 + Math.sin(t * .8) * 30, o: 1 });
    hearts.forEach(h => T(h.e, { x: h.x + Math.sin(t + h.p) * 30, y: (h.y - t * h.v + 1920) % 1920, o: 1 }));
    T(counter, { x: 0, y: GY + GH - 20, o: 1 });
    // kanji tile bobs; grows at the end
    const fk = eo(P(t, tFin + .4, tFin + 1));
    T(kt, { x: 540 - KS / 2, y: 495 + Math.sin(t * 2.4) * 8, r: Math.sin(t * 1.7) * 3, s: (t < .4 ? Math.min(1, spring(P(t, 0, .5)) + .3) : 1) * (1 + fk * .08) });
    // glasses: bounce, faces react, liquid level = verdicts so far
    G.forEach((g, gi) => {
      const done = H.filter(([, v], i) => v === gi && t >= tS[i] + DROP).length, tot = H.filter(([, v]) => v === gi).length;
      const last = Math.max(-9, ...H.map(([, v], i) => v === gi && t >= tS[i] + DROP ? tS[i] + DROP : -9));
      const jig = Math.exp(-Math.max(0, t - last) * 5) * (t - last < 2 ? 1 : 0);
      const target = gi ? (done / tot) * .78 + (t > tFin ? .3 * eo(P(t, tFin, tFin + .6)) : 0) : (done / tot) * .6;
      g.lvl = lerp(g.lvl, target, .25);
      const f = Math.min(1, g.lvl), xl = (14 * (1 - f)).toFixed(1); g.lq.style.height = (f * GH).toFixed(0) + 'px'; g.lq.style.clipPath = `polygon(${xl}% 0,${100 - xl}% 0,86% 100%,14% 100%)`;
      T(g.e, { x: GX[gi], y: GY + Math.sin(t * 3 + gi * 2) * 6 - jig * 40, r: Math.sin(t * 9) * 6 * jig, s: 1 + jig * .06 });
      T(g.l, { x: GX[gi] + GW / 2 - g.l.offsetWidth / 2, y: GY - 80 + Math.sin(t * 3 + gi * 2) * 6 - jig * 40, r: gi ? 3 : -3, o: 1 });
      // face: blink, evil grin (toxic) / smile (normal) after a hit, shocked while the card hovers
      const hover = H.some(([, v], i) => v === gi && t > tS[i] + DROP - .45 && t < tS[i] + DROP);
      const blink = (t * 1.3 + gi * .4) % 3 < .12 ? .15 : 1;
      g.eyes.forEach(e => e.setAttribute('ry', (22 * blink * (hover ? 1.4 : 1)).toFixed(1)));
      g.mo.setAttribute('d', hover ? 'M-22 52 Q0 30 22 52 Q0 84 -22 52' : jig > .05 ? (gi ? 'M-50 40 Q0 100 50 40' : 'M-50 50 Q-10 30 10 60 Q30 40 50 40') : 'M-40 46 Q0 80 40 46');
    });
    // cards: pop in under the kanji, then dive into their glass
    cards.forEach((c, i) => {
      const ts = tS[i], gi = H[i][1]; if (t < ts || t > ts + DROP + .05) return T(c, { o: 0 });
      const k = spring(P(t, ts, ts + .45)), d = eio(P(t, ts + DROP - .35, ts + DROP));
      const x0 = 540 - c.offsetWidth / 2, x1 = GX[gi] + GW / 2 - c.offsetWidth / 2;
      T(c, { x: lerp(x0, x1, d), y: lerp(805, GY + 120, d), s: Math.min(1.05, k) * (1 - d * .75), r: d * (gi ? 12 : -12), o: clamp(k * 3) * (1 - P(t, ts + DROP - .08, ts + DROP)) });
    });
    stamps.forEach((s, i) => { const td = tS[i] + DROP, q = P(t, td, td + .7); if (t < td || q >= 1) return T(s, { o: 0 });
      const gi = H[i][1]; T(s, { x: clamp(GX[gi] + GW / 2 - s.offsetWidth / 2, 210, 870 - s.offsetWidth), y: GY + 170, s: lerp(1.6, 1, ex(P(t, td, td + .15))), r: gi ? 6 : -6, o: 1 - P(t, td + .5, td + .7) }); });
    splash.forEach(p => { const q = (t - p.t0) / .8; if (q < 0 || q > 1) return T(p.e, { o: 0 });
      const cx = GX[p.g] + GW / 2; T(p.e, { x: cx + Math.cos(p.a) * p.v * q, y: GY + 60 + Math.sin(p.a) * p.v * q + 700 * q * q, o: 1 - q }); });
    const ck = spring(P(t, tFin + .5, tFin + 1)); T(final, { x: 540 - final.offsetWidth / 2, y: 815, s: Math.min(1, ck), o: t < tFin + .5 ? 0 : clamp(ck * 3) });
  });
  // big captions on top: hook (frame 1), the score, then "= {M}"
  const cap = (html, a, b, y = 400) => { const s = new Slam(fillV(html).toUpperCase().replace(/\*([^*]+)\*/g, '<span style="color:#8bff5a">$1</span>'), { y, size: 80, maxW: 720, color: '#fff' });
    s.e.style.webkitTextStroke = '12px ' + DARK; s.e.style.paintOrder = 'stroke fill';
    const sp = s.e.firstChild; sp.style.display = 'inline-block'; sp.style.whiteSpace = 'normal'; sp.style.maxWidth = '660px'; sp.style.textAlign = 'center'; sp.style.lineHeight = '1.02';
    add(tt => s.update(tt, a, b, { inn: 'slam', out: 'up' })); };
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: 'YOU & {K}: *TOXIC* OR NORMAL?', at: '' }]);
  hs.forEach((h, i) => cap(h.text, h.at ? wordTime(N + '_1', h.at, h0) : 0, i < hs.length - 1 ? wordTime(N + '_1', hs[i + 1].at, h0) - .03 : tS[1] - .1));
  cap('WHICH ONE ARE YOU?', tS[1], tS[3] - .05); cap('BE HONEST 👇', tS[3], tFin + .4); cap('{K} = *{M}*', tFin + .5, tEnd0 - .1);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tS[0] + DROP, cam: t => ({ s: 1, r: 0 }) };
};
