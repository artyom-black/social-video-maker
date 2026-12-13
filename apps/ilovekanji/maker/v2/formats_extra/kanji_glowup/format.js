// kanji_glowup – "Day 1 vs Day 365" transformation. Tear-off calendar + stage bar; the kanji goes from blurry chaos (Day 1)
// to split into named parts (Day 30) to golden and read with its word + native audio (Day 365). The world levels up too.
FORMATS["kanji_glowup"] = () => {
  const N = "kanji_glowup", V = (D.extra || {}).vars || {}, DARK = '#14151c', GOLD = '#ffd23f';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');
  // three worlds, cross-faded
  const w1 = mk('', '', CAM, 'width:1080px;height:1920px;background:linear-gradient(180deg,#5d6470,#2f343d)');
  const w2 = mk('', '', CAM, 'width:1080px;height:1920px;background:linear-gradient(180deg,#4facfe,#2e5bdc)');
  const w3 = mk('', '', CAM, `width:1080px;height:1920px;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.18) 0 10deg,rgba(255,255,255,0) 10deg 20deg),radial-gradient(circle at 50% 50%,#fff3b0,#ffb300 45%,#ff6a00)`);
  const rain = Array.from({ length: 34 }, () => ({ e: mk('', '', CAM, 'width:5px;height:70px;border-radius:3px;background:rgba(220,230,255,.55)'), x: rnd() * 1080, p: rnd(), v: 1.2 + rnd() }));
  const conf = Array.from({ length: 30 }, (_, i) => ({ e: mk('', '', CAM, `width:${18 + rnd() * 18}px;height:${12 + rnd() * 12}px;border-radius:4px;background:${['#ff3b6b', '#3bd1ff', '#7cff6b', '#fff', '#b46bff'][i % 5]};border:3px solid ${DARK}`), x: rnd() * 1080, p: rnd(), v: .5 + rnd() * .6, r: rnd() * 900 }));
  // tear-off calendar
  const cal = mk(`<div style="height:62px;background:${RED};border-bottom:6px solid ${DARK};border-radius:22px 22px 0 0;font:900 34px 'Inter Display';color:#fff;letter-spacing:.2em;text-align:center;line-height:62px">DAY</div>
     <div class="num" style="font:900 150px 'Inter Display';color:${DARK};text-align:center;line-height:190px">1</div>`, '', CAM,
    `width:330px;height:270px;background:#fff;border:7px solid ${DARK};border-radius:28px;box-shadow:0 16px 0 rgba(0,0,0,.3)`);
  const calNum = cal.querySelector('.num');
  const pages = Array.from({ length: 6 }, () => mk('', '', CAM, `width:330px;height:200px;background:#fff;border:6px solid ${DARK};border-radius:0 0 26px 26px;transform-origin:50% 0`));
  // stage bar
  const bar = mk(`<div style="display:flex;justify-content:space-between;font:900 34px 'Inter Display';color:#fff;-webkit-text-stroke:6px #000;paint-order:stroke fill"><span>DAY 1</span><span>DAY 30</span><span>DAY 365</span></div>
     <div style="margin-top:8px;height:26px;border-radius:13px;background:rgba(0,0,0,.35);border:5px solid ${DARK};overflow:hidden"><div class="fill" style="height:100%;width:0;background:linear-gradient(90deg,#7cff6b,${GOLD})"></div></div>`, '', CAM, 'width:700px');
  const barFill = bar.querySelector('.fill');
  // the kanji
  const KS = 520, KY = 900;
  const kan = mk(`<div class="tile jp" style="width:${KS}px;height:${KS}px;border-radius:70px;background:#e9ecf2;border:11px solid ${DARK};box-shadow:0 26px 0 rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:380px;line-height:1;color:${DARK}">${V.K}</div>`, '', CAM, `width:${KS}px;height:${KS}px`);
  const tileEl = kan.querySelector('.tile');
  const qs = ['?', '??', '???', '?!', '?'].map(q => mk(q, '', CAM, `font:900 110px "Inter Display";color:#fff;-webkit-text-stroke:9px ${DARK};paint-order:stroke fill`));
  const think = mk('is that a spider??', 'pill', CAM, `font:900 46px "Inter Display";padding:14px 30px;background:#fff;color:${DARK};border:6px solid ${DARK}`);
  // parts (day 30)
  const part = (g, m, col) => mk(`<div class="jp" style="width:240px;height:240px;border-radius:38px;background:${col};border:9px solid ${DARK};box-shadow:0 14px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:160px;line-height:1;color:#fff;-webkit-text-stroke:8px ${DARK};paint-order:stroke fill">${g}</div>
     <div style="margin-top:14px;text-align:center"><span style="display:inline-block;font:900 40px 'Inter Display';padding:8px 20px;background:#fff;color:${DARK};border:5px solid ${DARK};border-radius:30px;max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${String(m).toUpperCase()}</span></div>`, '', CAM, 'width:300px;display:flex;flex-direction:column;align-items:center');
  const pa = part(V.A, V.AM, 'linear-gradient(160deg,#36d1dc,#5b86e5)'), pb = part(V.B, V.BM, 'linear-gradient(160deg,#ff5f6d,#ff9a44)');
  const plus = mk('+', '', CAM, `font:900 130px "Inter Display";color:#fff;-webkit-text-stroke:10px ${DARK};paint-order:stroke fill`);
  // day 365 card
  const furi = mk(`<span class="jp">${V.WR}</span>`, 'pill', CAM, `font:900 60px "Inter Display";padding:10px 30px;background:${DARK};color:${GOLD};border:5px solid ${GOLD}`);
  const card = mk(`<span class="jp" style="font-size:70px">${V.W}</span>&nbsp; = &nbsp;${String(V.WM || '').toUpperCase()}<div style="font:800 34px 'Inter Display';margin-top:4px;color:#555"><span class="jp">${V.K}</span> = ${String(V.M || '').toUpperCase()}</div>`,
    'pill', CAM, `font:900 52px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:660px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px`);

  // timeline
  const h0 = .05; say(h0, N + '_1');
  const t1 = Math.max(2.6, VO(N + '_1') + .3);        // Day 1 lasts through the hook
  const tR1 = t1, t30 = t1 + .9, tSplit = t30 + .3, tR2 = t30 + 3.0, t365 = tR2 + 1.0, tN = t365 + .6;
  ev(.4, 'blip'); ev(1.2, 'blip'); ev(t1 - .6, 'pop');
  for (let k = 0; k < 4; k++) ev(tR1 + k * .2, 'flip');
  ev(t30, 'stamp'); hit(t30, .4, KY); ev(tSplit, 'whoosh', { dir: 1 }); ev(tSplit + .35, 'pop'); ev(tSplit + .55, 'pop');
  ev(tR2 - .2, 'riser', { dur: 1.1 }); for (let k = 0; k < 6; k++) ev(tR2 + k * .15, 'flip');
  ev(t365, 'drop'); ev(t365, 'correct'); hit(t365, .7, KY); ev(t365 + .3, 'pop'); ev(tN, 'native');
  const tEnd0 = tN + D.native_dur + 1.2;
  const stageOf = t => t < t30 ? 1 : t < t365 ? 2 : 3;
  const dayAt = t => t < tR1 ? 1 : t < t30 ? Math.round(lerp(1, 30, P(t, tR1, t30))) : t < tR2 ? 30 : t < t365 ? Math.round(lerp(30, 365, eio(P(t, tR2, t365)))) : 365;

  add(t => {
    const st = stageOf(t);
    T(w1, { o: 1 }); T(w2, { o: P(t, t30 - .2, t30 + .1) }); T(w3, { o: P(t, t365 - .15, t365 + .1) });
    w3.style.transform += ` rotate(${(t * 12) % 360}deg) scale(2.4)`;
    rain.forEach(r => { const q = (t * r.v + r.p) % 1; T(r.e, { x: r.x - q * 120, y: -100 + q * 2100, r: 12, o: st === 1 ? .9 : 0 }); });
    conf.forEach(c => { const q = ((t - t365) * c.v + c.p) % 1; T(c.e, { x: c.x + Math.sin(t * 3 + c.p * 9) * 40, y: -60 + q * 2000, r: c.r * q, o: t > t365 ? 1 : 0 }); });
    // calendar + ripping pages
    const d = dayAt(t); calNum.textContent = d; calNum.style.fontSize = d > 99 ? '120px' : '150px';
    const cs = (t > t30 && t < t30 + .3) || (t > t365 && t < t365 + .3) ? 1.15 : 1;
    T(cal, { x: 680, y: 400, r: 6, s: cs * .7, o: 1 });
    pages.forEach((pg, i) => { const r1 = P(t, tR1 + i * .14, tR1 + i * .14 + .45), r2 = P(t, tR2 + i * .16, tR2 + i * .16 + .5);
      const q = r1 > 0 && r1 < 1 ? r1 : r2 > 0 && r2 < 1 ? r2 : -1;
      if (q < 0) return T(pg, { o: 0 });
      T(pg, { x: 680 + q * (i % 2 ? 380 : -380), y: 470 + q * q * 900, r: (i % 2 ? 1 : -1) * q * 160, o: 1 - q * .6 }); });
    T(bar, { x: 190, y: 1440, o: 1 }); barFill.style.width = (t < t30 ? 8 : t < t365 ? 45 : 100 * Math.min(1, .45 + P(t, t365, t365 + .5) * .55)) + '%';
    // the kanji: day 1 blurry + shaking; day 30 crisp and hops up to make room for the parts; day 365 gold with a pulse
    if (st === 1) {
      tileEl.style.background = '#c9ced8'; tileEl.style.color = DARK; tileEl.style.boxShadow = '0 26px 0 rgba(0,0,0,.35)';
      T(kan, { x: 540 - KS / 2 + Math.sin(t * 23) * 14, y: KY - KS / 2 + Math.cos(t * 19) * 10, r: Math.sin(t * 7) * 6, blur: 9 + 4 * Math.sin(t * 5), s: 1 + .04 * Math.sin(t * 9), o: 1 });
    } else if (st === 2) {
      tileEl.style.background = '#fff';
      const up = eo(P(t, tSplit, tSplit + .4)), k = spring(P(t, t30, t30 + .5));
      T(kan, { x: 540 - KS / 2, y: KY - KS / 2 - up * 140, s: (1 - up * .3) * Math.min(1.05, .9 + k * .1), o: 1 });
    } else {
      const k = spring(P(t, t365, t365 + .6)), pulse = 1 + .04 * Math.exp(-(((t - t365) % B) / B) * 4);
      tileEl.style.background = 'linear-gradient(160deg,#ffe27a,#ffb300 55%,#ff8a00)'; tileEl.style.color = '#fff';
      tileEl.style.webkitTextStroke = `10px ${DARK}`; tileEl.style.paintOrder = 'stroke fill';
      tileEl.style.boxShadow = '0 0 140px rgba(255,230,120,.9),0 26px 0 rgba(0,0,0,.3)';
      T(kan, { x: 540 - KS / 2, y: KY - KS / 2, s: Math.min(1.08, k) * pulse, r: (1 - Math.min(1, k)) * -20, o: 1 });
    }
    // day 1: question marks + thought
    qs.forEach((q, i) => { const a = i / qs.length * 6.28 + t * .8, rr = 360 + 30 * Math.sin(t * 4 + i);
      const on = st === 1 ? clamp((t - .2 - i * .25) * 4) : 0;
      T(q, { x: 520 + Math.cos(a) * rr, y: KY - 60 + Math.sin(a) * rr * .8, r: Math.sin(t * 6 + i) * 20, s: on, o: on }); });
    const th = spring(P(t, 1.3, 1.8)); T(think, { x: 540 - think.offsetWidth / 2, y: 1200, s: Math.min(1, th), o: st === 1 && t > 1.3 ? clamp(th * 3) : 0 });
    // day 30: parts slide out under the kanji
    [[pa, -1, 0], [pb, 1, .2]].forEach(([e, dir, dl]) => {
      const q = spring(P(t, tSplit + .2 + dl, tSplit + .7 + dl));
      T(e, { x: 540 - 150 + dir * 270 * Math.min(1, q), y: 1030, s: Math.min(1, q), o: st === 2 && t > tSplit + .2 + dl ? clamp(q * 3) : 0 });
    });
    const pq = spring(P(t, tSplit + .6, tSplit + 1)); T(plus, { x: 540 - plus.offsetWidth / 2, y: 1100, s: Math.min(1, pq), o: st === 2 && t > tSplit + .6 ? 1 : 0 });
    // day 365: reading on top, word card below
    const fq = spring(P(t, t365 + .3, t365 + .7)); T(furi, { x: 540 - furi.offsetWidth / 2, y: KY - KS / 2 - 110, s: Math.min(1, fq), o: st === 3 ? clamp(fq * 3) : 0 });
    const cq = spring(P(t, tN - .1, tN + .4)); T(card, { x: 540 - card.offsetWidth / 2, y: 1195, s: Math.min(1, cq), o: t > tN - .1 ? clamp(cq * 3) : 0 });
  });
  // captions: hook on frame 1, then stage labels
  const cap = (html, a, b, col = '#fff') => { const s = new Slam(fillV(html).toUpperCase().replace(/\*([^*]+)\*/g, `<span style="color:${GOLD}">$1</span>`), { y: 340, size: 88, maxW: 600, color: col });
    s.e.style.webkitTextStroke = '12px #000'; s.e.style.paintOrder = 'stroke fill'; add(tt => s.update(tt, a, b, { inn: 'slam', out: 'drop' })); };
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: 'DAY 1 VS DAY *365*', at: '' }]);
  hs.forEach((h, i) => cap(h.text, h.at ? wordTime(N + '_1', h.at, h0) : 0, i < hs.length - 1 ? wordTime(N + '_1', hs[i + 1].at, h0) - .03 : tR1 - .05));
  cap('DAY 30: OH, PARTS!', t30 + .05, tR2 - .05); cap('DAY 365: *{M}*', t365 + .05, tEnd0 - .1);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: t365, cam: t => ({ s: t < t30 ? 1 + .05 * P(t, 0, t30) : t > t365 ? 1 + .04 * P(t, t365, tEnd0) : 1, r: 0 }) };
};
