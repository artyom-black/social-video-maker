// kanji_merge – "Ding Ding Ding" merge game (gaming / match-3 niche). Glossy purple game board, 6 part tiles: SHUFFLE -> they
// line up 3 + 3 -> DING: 3x A merge into a big A -> DING: 3x B merge into a big B -> DING: A + B merge into the LEGENDARY gold kanji.
FORMATS["kanji_merge"] = () => {
  const N = "kanji_merge", V = (D.extra || {}).vars || {}, DARK = '#1a0b2e';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');
  // arcade background: deep violet, a moving checker floor of light, floating sparkles
  mk('', '', CAM, 'width:1080px;height:1920px;background:radial-gradient(ellipse 80% 60% at 50% 45%,#6a2bd6,#2a0d5c 60%,#12052a)');
  const grid = mk('', '', CAM, 'width:1400px;height:2400px;opacity:.16;background-image:linear-gradient(#fff 3px,transparent 3px),linear-gradient(90deg,#fff 3px,transparent 3px);background-size:120px 120px');
  const spk = Array.from({ length: 22 }, () => ({ e: mk('✦', '', CAM, `font:900 ${24 + rnd() * 40}px "Inter Display";color:${rnd() > .5 ? '#ffe14d' : '#7df9ff'}`), x: rnd() * 1080, y: rnd() * 1920, v: 30 + rnd() * 70, p: rnd() * 6 }));
  // the board
  const BX = 130, BY = 580, BW = 820, BH = 610;
  const board = mk('', '', CAM, `width:${BW}px;height:${BH}px;border-radius:56px;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:8px solid rgba(255,255,255,.55);box-shadow:0 40px 90px rgba(0,0,0,.5),inset 0 0 60px rgba(125,249,255,.18)`);
  const TS = 230;
  const tileHTML = (g, bg, sz, fs) => `<div class="jp" style="width:${sz}px;height:${sz}px;border-radius:${sz * .22}px;background:${bg};border:9px solid ${DARK};box-shadow:0 ${sz * .07}px 0 rgba(0,0,0,.4),inset 0 ${sz * .06}px 0 rgba(255,255,255,.45);display:flex;align-items:center;justify-content:center;font-size:${fs}px;line-height:1;color:#fff;-webkit-text-stroke:${sz * .03}px ${DARK};paint-order:stroke fill">${g}</div>`;
  const CA = 'linear-gradient(160deg,#36d1dc,#5b86e5)', CB = 'linear-gradient(160deg,#a8e063,#3fa34d)', CK = 'linear-gradient(160deg,#fff36b,#ffb300 60%,#ff8a00)';
  const slot = i => ({ x: BX + 40 + (i % 3) * (TS + 30), y: BY + 50 + Math.floor(i / 3) * (TS + 50) });
  // start mixed (A B A / B A B), after the shuffle: A A A / B B B
  const tiles = [['A', 0, 0], ['B', 1, 3], ['A', 2, 1], ['B', 3, 4], ['A', 4, 2], ['B', 5, 5]].map(([w, s0, s1]) =>
    ({ w, s0, s1, e: mk(tileHTML(V[w], w === 'A' ? CA : CB, TS, 150), '', CAM, `width:${TS}px;height:${TS}px`), d: rnd() * 6 }));
  const BIG = 290, bigA = mk(tileHTML(V.A, CA, BIG, 220), '', CAM, `width:${BIG}px;height:${BIG}px`), bigB = mk(tileHTML(V.B, CB, BIG, 220), '', CAM, `width:${BIG}px;height:${BIG}px`);
  const KS = 520, mega = mk(tileHTML(V.K, CK, KS, 360), '', CAM, `width:${KS}px;height:${KS}px`);
  const rays = mk('', '', CAM, 'width:1500px;height:1500px;border-radius:50%;background:repeating-conic-gradient(rgba(255,225,77,.35) 0 10deg,transparent 10deg 20deg)');
  const pill = (txt, bg, fg, fs) => mk(txt, 'pill', CAM, `font:900 ${fs}px "Inter Display";padding:12px 30px;background:${bg};color:${fg};border:5px solid ${DARK};letter-spacing:.02em`);
  const la = pill(String(V.AM || '').toUpperCase(), '#fff', DARK, 46), lb = pill(String(V.BM || '').toUpperCase(), '#fff', DARK, 46);
  const score = pill('SCORE 0', '#12052a', '#ffe14d', 44), lvl = pill('LV ' + (V.L || ''), '#ff3d7f', '#fff', 44);
  const dings = [0, 1, 2].map(i => pill(i < 2 ? 'DING!' : 'DING DING DING!', '#ffe14d', DARK, i < 2 ? 76 : 64));
  const legend = pill('★ LEGENDARY ★', 'linear-gradient(90deg,#ff3d7f,#ffb300)', '#fff', 58);
  const card = mk(`<span class="jp" style="font-size:70px">${V.K}</span>&nbsp; = &nbsp;${String(V.M || '').toUpperCase()}<div style="font:800 32px 'Inter Display';margin-top:2px;color:#555;white-space:nowrap"><span class="jp">${V.W}</span> · <span class="jp" style="color:${RED}">${V.WR}</span> · ${V.WM}</div>`,
    'pill', CAM, `font:900 54px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:560px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px`);
  const burst = (t0, cx, cy, n, col) => Array.from({ length: n }, (_, i) => ({ t0, cx, cy, a: i / n * 6.283 + rnd() * .3, v: 380 + rnd() * 520, col,
    e: mk('', '', CAM, `width:${18 + rnd() * 26}px;height:${18 + rnd() * 26}px;border-radius:50%;background:${col};border:4px solid ${DARK}`) }));

  // timeline
  const h0 = .05; say(h0, N + '_1');
  const tShuf = 1.15, tShufE = 1.75, tD1 = 2.6, tD2 = 4.2, tFly = 5.5, tD3 = 6.2, tCard = 6.9, tN = tCard + .4;
  ev(tShuf, 'whoosh', { dir: 1 }); ev(tShuf + .15, 'swish'); ev(tShufE, 'stamp');
  [tD1, tD2].forEach(t => { ev(t - .45, 'whoosh', { dir: 1 }); ev(t, 'correct'); ev(t + .05, 'blip'); hit(t, .45, 900); });
  ev(tFly, 'riser', { dur: tD3 - tFly }); ev(tD3 - .05, 'poof'); ev(tD3, 'correct'); ev(tD3 + .12, 'correct'); ev(tD3 + .24, 'correct'); hit(tD3, .8, 900);
  ev(tCard, 'pop'); ev(tN, 'native');
  const tEnd0 = tN + D.native_dur + 1.1;
  const parts = [...burst(tD1, 540, BY + 175, 16, '#7df9ff'), ...burst(tD2, 540, BY + 465, 16, '#c6ff7a'), ...burst(tD3, 540, 900, 30, '#ffe14d')];
  const cA = { x: 540 - BIG / 2, y: slot(1).y + TS / 2 - BIG / 2 }, cB = { x: 540 - BIG / 2, y: slot(4).y + TS / 2 - BIG / 2 };

  add(t => {
    T(grid, { x: -160, y: -240 + ((t * 60) % 120), o: 1 });
    spk.forEach(s => T(s.e, { x: s.x, y: (s.y - t * s.v + 1920) % 1920, r: t * 40, o: .4 + .5 * Math.abs(Math.sin(t * 2 + s.p)) }));
    const bk = t < tD3 ? 1 : 1 - eo(P(t, tD3, tD3 + .4));
    T(board, { x: BX, y: BY, o: bk, s: 1 + .015 * Math.sin(t * 6) * (t < tD3 ? 1 : 0) });
    // HUD
    const sc = t < tD1 ? 0 : t < tD2 ? 300 : t < tD3 ? 600 : Math.round(lerp(600, 9999, eo(P(t, tD3, tD3 + 1.2))));
    score.textContent = 'SCORE ' + sc;
    T(score, { x: 870 - score.offsetWidth, y: 1215, o: t < tCard ? 1 : 1 - P(t, tCard, tCard + .3), s: 1 + .12 * Math.exp(-Math.min(...[tD1, tD2, tD3].map(d => t >= d ? (t - d) * 8 : 99))) });
    T(lvl, { x: 210, y: 1215, o: t < tCard ? 1 : 1 - P(t, tCard, tCard + .3) });
    // small tiles: wiggle, shuffle, merge (3 fly into the middle one)
    tiles.forEach(o => {
      const a = slot(o.s0), b = slot(o.s1), k = eio(P(t, tShuf, tShufE));
      let x = lerp(a.x, b.x, k), y = lerp(a.y, b.y, k) - Math.sin(Math.PI * k) * 160 * (o.s0 % 2 ? 1 : -.6);
      const tm = o.w === 'A' ? tD1 : tD2, m = eio(P(t, tm - .45, tm));
      const c = o.w === 'A' ? slot(1) : slot(4); x = lerp(x, c.x, m); y = lerp(y, c.y, m);
      const drop = spring(P(t, 0, .5 + o.d * .03));
      if (t >= tm) return T(o.e, { o: 0 });
      T(o.e, { x, y: y - (1 - Math.min(1, drop)) * 60, r: Math.sin(t * 5 + o.d) * 4 + k * (1 - k) * 60, s: (t < .5 ? Math.min(1, drop) : 1) * (1 - m * .2), o: 1 });
    });
    // big A / B pop out at their ding, then fly to the middle and merge
    const fl = eio(P(t, tFly, tD3));
    [[bigA, la, tD1, cA, -1], [bigB, lb, tD2, cB, 1]].forEach(([e, l, td, c, dir]) => {
      if (t < td || t >= tD3) { T(e, { o: 0 }); T(l, { o: 0 }); return; }
      const k = spring(P(t, td, td + .55)), x = lerp(c.x + dir * 0, 540 - BIG / 2, fl), y = lerp(c.y, 900 - BIG / 2, fl);
      T(e, { x: x + dir * Math.sin(Math.PI * fl) * 200, y, s: Math.min(1.1, k) * (1 - fl * .35), r: fl * dir * -25, o: 1 });
      const lk = spring(P(t, td + .2, td + .7));
      T(l, { x: clamp(540 + dir * 0 - l.offsetWidth / 2, 160, 920 - l.offsetWidth) + (dir < 0 ? -250 : 250) * 0, y: c.y + BIG - 40, s: Math.min(1, lk), o: clamp(lk * 3) * (1 - P(t, tFly, tFly + .3)) });
    });
    // DING pills
    [tD1, tD2, tD3].forEach((td, i) => { const e = dings[i], q = P(t, td, td + .9); if (t < td || q >= 1) return T(e, { o: 0 });
      T(e, { x: 540 - e.offsetWidth / 2, y: i === 2 ? 490 : 480, s: Math.min(1.15, spring(P(t, td, td + .4))), r: (i % 2 ? 6 : -6), o: 1 - P(t, td + .6, td + .9) }); });
    // the LEGENDARY kanji
    if (t >= tD3) {
      const k = spring(P(t, tD3, tD3 + .6)), pulse = 1 + .045 * Math.exp(-(((t - tD3) % B) / B) * 4);
      T(rays, { x: 540 - 750, y: 900 - 750, r: t * 25, o: clamp(P(t, tD3, tD3 + .3)) * .9, s: .6 + .4 * eo(P(t, tD3, tD3 + .8)) });
      T(mega, { x: 540 - KS / 2, y: 880 - KS / 2 - eo(P(t, tCard - .2, tCard + .3)) * 60, s: Math.min(1.1, k) * pulse, r: (1 - eo(P(t, tD3, tD3 + .5))) * 15, o: clamp(k * 3) });
      const lg = spring(P(t, tD3 + .25, tD3 + .75)); T(legend, { x: 540 - legend.offsetWidth / 2, y: 485, s: Math.min(1.05, lg), o: t < tD3 + .9 ? 0 : clamp(lg * 3) });
      const ck = spring(P(t, tCard, tCard + .5)); T(card, { x: 540 - card.offsetWidth / 2, y: 1170, s: Math.min(1, ck), o: clamp(ck * 3) });
    } else { [rays, mega, legend, card].forEach(e => T(e, { o: 0 })); }
    parts.forEach(p => { const q = (t - p.t0) / .9; if (q < 0 || q > 1) return T(p.e, { o: 0 });
      T(p.e, { x: p.cx + Math.cos(p.a) * p.v * eo(q), y: p.cy + Math.sin(p.a) * p.v * eo(q) + 300 * q * q, o: 1 - q }); });
  });
  // captions: the hook (frame 1), then "3x {A} = {AM}", "3x {B}", "{AM} + {BM}", "= {M}"
  const cap = (html, a, b, y = 400) => { const s = new Slam(fillV(html).toUpperCase().replace(/\*([^*]+)\*/g, '<span style="color:#ffe14d">$1</span>'), { y, size: 92, maxW: 720, color: '#fff' });
    s.e.style.webkitTextStroke = '12px #12052a'; const sp = s.e.firstChild; sp.style.display = 'inline-block'; sp.style.whiteSpace = 'normal'; sp.style.maxWidth = '660px'; sp.style.textAlign = 'center'; sp.style.lineHeight = '1.02'; s.e.style.paintOrder = 'stroke fill'; add(tt => s.update(tt, a, b, { inn: 'slam', out: 'drop' })); };
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: 'MERGE TILL ONE IS LEFT', at: '' }]);
  hs.forEach((h, i) => cap(h.text, h.at ? wordTime(N + '_1', h.at, h0) : 0, i < hs.length - 1 ? wordTime(N + '_1', hs[i + 1].at, h0) - .03 : tD1 - .1));
  cap('*{AM}* × 3', tD1, tD2 - .05); cap('*{BM}* × 3', tD2, tFly - .05); cap('{AM} + {BM} = ?', tFly, tD3 - .05); cap('= *{M}*', tD3 + .9, tEnd0 - .1, 390);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tD3, cam: t => ({ s: 1, r: 0 }) };
};
