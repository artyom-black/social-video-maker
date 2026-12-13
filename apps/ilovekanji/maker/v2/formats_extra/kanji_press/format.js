// kanji_press – hydraulic press (satisfying / destruction niche). Steel press, hazard floor, pressure gauge. The kanji block
// squashes and cracks, bursts into its two parts (named), they snap back into the kanji: = meaning + native word.
FORMATS["kanji_press"] = () => {
  const N = "kanji_press", V = (D.extra || {}).vars || {}, PLAT = 1180, DARK = '#15161b';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');
  // workshop: dark wall, light cone, hazard-striped platform
  mk('', '', CAM, 'width:1080px;height:1920px;background:radial-gradient(ellipse 70% 55% at 50% 45%,#3a3f4b,#16181d 75%)');
  const plat = mk('', '', CAM, `width:900px;height:110px;border-radius:14px;background:repeating-linear-gradient(-45deg,#ffcc00 0 46px,#111 46px 92px);box-shadow:0 30px 60px rgba(0,0,0,.6),inset 0 -12px 0 rgba(0,0,0,.35)`);
  add(t => T(plat, { x: 90, y: PLAT, o: 1 }));
  // the press: two pillars, a piston rod and a heavy steel head
  const pil = [0, 1].map(i => mk('', '', CAM, 'width:70px;height:1100px;background:linear-gradient(90deg,#5b6170,#9aa1b0 45%,#4a4f5c);border-radius:10px'));
  add(t => pil.forEach((p, i) => T(p, { x: i ? 900 : 110, y: 90, o: 1 })));
  const rod = mk('', '', CAM, 'width:110px;height:900px;background:linear-gradient(90deg,#7d8493,#e3e6ec 50%,#6b7180);border-radius:8px');
  const head = mk(`<div style="font:900 34px 'Inter Display';letter-spacing:.3em;color:#ffcc00;text-align:center;line-height:120px">100 T</div>`, '', CAM,
    'width:760px;height:130px;border-radius:16px;background:linear-gradient(180deg,#9aa1b0,#5b6170 60%,#3d424d);box-shadow:0 20px 40px rgba(0,0,0,.6);border-bottom:10px solid #ffcc00');
  // gauge
  const gauge = mk('PRESSURE 0%', 'pill', CAM, `font:900 40px "Inter Display";letter-spacing:.06em;padding:14px 28px;background:#111;color:#ffcc00;border:4px solid #ffcc00`);
  // the kanji block
  const BS = 470;
  const block = mk(`<div class="jp" style="width:${BS}px;height:${BS}px;border-radius:56px;background:linear-gradient(160deg,#ff5f6d,#ff9a44);border:10px solid ${DARK};box-shadow:0 26px 0 rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:330px;line-height:1;color:#fff;-webkit-text-stroke:10px ${DARK};paint-order:stroke fill">${V.K}</div>
     <svg viewBox="0 0 470 470" width="470" height="470" style="position:absolute;left:0;top:0;overflow:visible"><g class="cr" stroke="${DARK}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"></g></svg>`, '', CAM, `width:${BS}px;height:${BS}px;transform-origin:50% 100%`);
  const cracks = block.querySelector('.cr');
  const CR = ['M235 0 L215 90 L255 160 L225 240', 'M0 200 L90 215 L150 180 L220 230', 'M470 150 L380 190 L330 160 L270 230', 'M120 470 L160 380 L130 320', 'M360 470 L330 390 L370 330 L300 280'];
  // the two parts and the result
  const tile = (g, col) => mk(`<div class="jp" style="width:300px;height:300px;border-radius:44px;background:${col};border:9px solid ${DARK};box-shadow:0 20px 0 rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:200px;line-height:1;color:#fff;-webkit-text-stroke:8px ${DARK};paint-order:stroke fill">${g}</div>`, '', CAM, 'width:300px;height:300px');
  const pa = tile(V.A, 'linear-gradient(160deg,#36d1dc,#5b86e5)'), pb = tile(V.B, 'linear-gradient(160deg,#a8e063,#56ab2f)');
  const la = mk(String(V.AM || '').toUpperCase(), 'pill', CAM, `font:900 44px "Inter Display";padding:12px 28px;background:#fff;color:${DARK};border:5px solid ${DARK}`);
  const lb = mk(String(V.BM || '').toUpperCase(), 'pill', CAM, `font:900 44px "Inter Display";padding:12px 28px;background:#fff;color:${DARK};border:5px solid ${DARK}`);
  const card = mk(`<span class="jp" style="font-size:70px">${V.K}</span>&nbsp; = &nbsp;${String(V.M || '').toUpperCase()}<div style="font:800 32px 'Inter Display';margin-top:2px;color:#555;white-space:nowrap"><span class="jp">${V.W}</span> · <span class="jp" style="color:${RED}">${V.WR}</span> · ${V.WM}</div>`,
    'pill', CAM, `font:900 54px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:640px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px`);
  const shards = Array.from({ length: 26 }, (_, i) => ({ e: mk('', '', CAM, `width:${20 + rnd() * 40}px;height:${16 + rnd() * 30}px;background:${i % 3 ? '#ff7a55' : '#ffcc00'};border:4px solid ${DARK};border-radius:6px`),
    a: -Math.PI * (.05 + .9 * rnd()), v: 500 + rnd() * 900, r: (rnd() - .5) * 900 }));

  // timeline
  const h0 = .05; say(h0, N + '_1');
  const tDown = .5, tTouch = 2.7, tBoom = 4.3, tLand = 5.0, tSnap = 6.9, tN = tSnap + .5;
  ev(tDown, 'riser', { dur: tTouch - tDown }); ev(tTouch, 'stamp'); hit(tTouch, .5, PLAT - 200);
  for (let k = 0; k < 6; k++) ev(tTouch + .2 + k * .25, 'tick');
  ev(tBoom - .05, 'poof'); hit(tBoom, .6, PLAT - 250); ev(tBoom, 'drop'); ev(tBoom, 'hit', { str: 1 });
  ev(tLand, 'stamp'); ev(tLand + .1, 'pop'); ev(tLand + .25, 'pop');
  ev(tSnap - .4, 'whoosh', { dir: 1 }); ev(tSnap, 'stamp'); hit(tSnap, .5, PLAT - 250); ev(tSnap + .1, 'correct'); ev(tN, 'native');
  const tEnd0 = tN + D.native_dur + 1.0;
  const headY = t => { // head bottom y over time
    const top = 560, touch = PLAT - BS, low = PLAT - BS * .45;
    if (t < tDown) return top; if (t < tTouch) return lerp(top, touch, eio(P(t, tDown, tTouch)));
    if (t < tBoom) return lerp(touch, low, eo(P(t, tTouch, tBoom)));
    if (t < tBoom + .25) return low; return lerp(low, top, eio(P(t, tBoom + .25, tBoom + 1.2)));
  };
  add(t => {
    const hb = headY(t), shake = t > tTouch && t < tBoom ? Math.sin(t * 80) * 5 * P(t, tTouch, tBoom) : 0;
    T(head, { x: 160 + shake, y: hb - 130, o: 1 }); T(rod, { x: 485 + shake, y: hb - 130 - 900, o: 1 });
    const pct = t < tTouch ? 40 * P(t, tDown, tTouch) : t < tBoom ? 40 + 60 * P(t, tTouch, tBoom) : 100;
    gauge.textContent = `PRESSURE ${Math.round(pct)}%`; gauge.style.color = pct > 90 ? '#ff3b30' : '#ffcc00';
    T(gauge, { x: 540 - gauge.offsetWidth / 2, y: 1300, o: t < tBoom + .3 ? 1 : 1 - P(t, tBoom + .3, tBoom + .6), s: pct > 90 ? 1 + .05 * Math.sin(t * 40) : 1 });
    // block: squashed by the head, cracks grow, gone at the boom
    if (t < tBoom) {
      const sq = t < tTouch ? 1 : (PLAT - hb) / BS, sx = 1 + (1 - sq) * .6;
      block.style.transformOrigin = '50% 100%';
      T(block, { x: 540 - BS / 2 + shake * 1.5, y: PLAT - BS, o: 1 });
      block.style.transform += ` scale(${sx.toFixed(3)},${sq.toFixed(3)})`;
      const nc = t < tTouch + .3 ? 0 : Math.min(CR.length, Math.floor(P(t, tTouch + .3, tBoom - .1) * (CR.length + 1)));
      if (cracks.childElementCount !== nc) cracks.innerHTML = CR.slice(0, nc).map(d => `<path d="${d}"/>`).join('');
    } else T(block, { o: 0 });
    // shards fly at the boom
    shards.forEach(s => { const q = (t - tBoom) / 1.1; if (q < 0 || q > 1) return T(s.e, { o: 0 });
      T(s.e, { x: 540 + Math.cos(s.a) * s.v * q, y: PLAT - 200 + Math.sin(s.a) * s.v * q + 1400 * q * q, r: s.r * q, o: 1 - q * q }); });
    // parts fly out, land, then snap together into the kanji
    const fly = P(t, tBoom, tLand), back = eio(P(t, tSnap - .45, tSnap));
    [[pa, la, -1], [pb, lb, 1]].forEach(([p, l, dir]) => {
      if (t < tBoom || t > tSnap) { T(p, { o: 0 }); T(l, { o: 0 }); return; }
      const x1 = 540 + dir * 230 - 150, x = lerp(lerp(390, x1, eo(fly)), 390, back);
      const y = PLAT - 300 - Math.sin(Math.PI * fly) * 420 * (1 - back) - back * 60;
      T(p, { x, y, r: (1 - eo(fly)) * dir * 220 * (1 - back), s: 1 - back * .2, o: 1 });
      const lk = spring(P(t, tLand + (dir > 0 ? .15 : 0), tLand + .6 + (dir > 0 ? .15 : 0)));
      T(l, { x: clamp(x + 150 - l.offsetWidth / 2, 190, 890 - l.offsetWidth), y: PLAT + 125, s: Math.min(1, lk), o: clamp(lk * 3) * (1 - back) });
    });
    // the kanji again, glowing, + meaning card
    if (t >= tSnap) {
      const k = spring(P(t, tSnap, tSnap + .5)), pulse = 1 + .04 * Math.exp(-(((t - tSnap) % B) / B) * 4);
      block.style.transformOrigin = '50% 50%'; cracks.innerHTML = '';
      block.firstElementChild.style.background = 'linear-gradient(160deg,#ffe14d,#ffb300)';
      block.firstElementChild.style.boxShadow = '0 0 120px rgba(255,214,0,.7),0 26px 0 rgba(0,0,0,.35)';
      T(block, { x: 540 - BS / 2, y: PLAT - BS - 40, s: Math.min(1.08, k) * pulse, o: clamp(k * 3) });
      const ck = spring(P(t, tN - .1, tN + .4)); T(card, { x: 540 - card.offsetWidth / 2, y: PLAT + 20, s: Math.min(1, ck), o: clamp(ck * 3) });
    } else T(card, { o: 0 });
  });
  // captions: the hook on frame 1, then "{AM} + {BM}" after the boom, then "= {M}"
  const cap = (html, a, b) => { const s = new Slam(fillV(html).toUpperCase().replace(/\*([^*]+)\*/g, '<span style="color:#ffcc00">$1</span>'), { y: 360, size: 100, maxW: 640, color: '#fff' });
    s.e.style.webkitTextStroke = '12px #000'; s.e.style.paintOrder = 'stroke fill'; add(tt => s.update(tt, a, b, { inn: 'slam', out: 'drop' })); };
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: "WHAT'S INSIDE {K}?", at: '' }]);
  hs.forEach((h, i) => cap(h.text, h.at ? wordTime(N + '_1', h.at, h0) : 0, i < hs.length - 1 ? wordTime(N + '_1', hs[i + 1].at, h0) - .03 : tBoom - .1));
  cap('{AM} + {BM}', tBoom + .1, tSnap - .05); cap('= *{M}*', tSnap, tEnd0 - .1);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tBoom, cam: t => ({ s: 1, r: 0 }) };
};
