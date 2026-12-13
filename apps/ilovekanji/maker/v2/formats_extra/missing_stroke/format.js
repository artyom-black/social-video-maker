// missing_stroke: the kanji is shown with one stroke left out, 3-2-1, then the missing stroke is drawn in red.
FORMATS["missing_stroke"] = () => {
  const N = "missing_stroke", h0 = .05, nS = D.strokes.length;
  const CX = 540, CY = 720, SZ = 700, SC = SZ / 1024;
  const rss = D.strokes.map(f => resample(f));
  // the missing stroke: one of the 3 longest strokes (never the first), chosen by the kanji so it is the same every time
  const len = rss.map(rs => rs.length);
  const order = len.map((l, i) => i).filter(i => i > 0).sort((a, b) => len[b] - len[a]).slice(0, 3);
  const M = order[D.kanji.codePointAt(0) % order.length];
  say(h0, N + "_1");
  const tQ = h0 + Q(VO(N + "_1") + .25), tA = tQ + 3;
  const grid = mk(`<div style="width:${SZ + 40}px;height:${SZ + 40}px;border-radius:40px;background:#fafafa;box-shadow:inset 0 0 0 3px #eeeeee;
     background-image:linear-gradient(#ececec 2px,transparent 2px),linear-gradient(90deg,#ececec 2px,transparent 2px);background-size:${(SZ + 40) / 2}px ${(SZ + 40) / 2}px;background-position:center"></div>`);
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:absolute;left:0;top:0;width:1024px;height:1024px;transform-origin:0 0;filter:drop-shadow(0 22px 26px rgba(0,0,0,.14))';
  CAM.appendChild(wrap);
  const [bc, rc] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; c.style.cssText = 'position:absolute;left:0;top:0'; wrap.appendChild(c); return c.getContext('2d'); });
  rss.forEach((rs, i) => { if (i !== M) brush(bc, rs, rs.length, 'rgba(14,12,12,.97)', 7 + i); });
  screenHook(N + "_1", h0, [{ t: h0, html: 'ONE STROKE' }, { t: wordTime(N + "_1", 'missing', h0), html: 'IS <span class="red">MISSING</span>' }],
    { size: 104, y: 1250, last: { sound: 'hitsmall' } }, tQ);
  tag(`${D.level} · SPOT IT`, .1, tA);
  ['3', '2', '1'].forEach((d, i) => slam(d, tQ + i, tQ + i + .95, { y: 1250, size: 150, color: i === 2 ? RED : INK, sound: 'tick' }, { out: 'zoom', inn: 'pop' }));
  ev(tA - .25, 'riser', { dur: .25 });
  // reveal: the missing stroke is drawn in red, then the meaning + native audio
  const dS = .75; ev(tA, 'brush', { dur: dS }); hit(tA + dS, .9, CY); ev(tA + dS, 'correct');
  say(tA + .1, N + "_2"); const tN = tA + .1 + VO(N + "_2") + .15; ev(tN, 'native');
  slam(D.meaning.toUpperCase(), wordTime(N + "_2", 'means', tA + .1), tN + D.native_dur + .2, { y: 1235, size: 140, color: RED, sound: 'pop' }, { inn: 'pop', out: 'up' });
  const tC = tN + D.native_dur + .3; say(tC, N + "_3"); ev(tC, 'pop');
  const wp = mk(`<span class="jp">${D.word.jp}</span>&nbsp;<span class="jp" style="color:${RED}">${D.word.reading}</span>&nbsp; <span style="color:#7c746a">${D.word.meaning}</span>`, 'pill', CAM, 'font-size:44px;padding:14px 34px;background:#fff;color:#121214;box-shadow:0 14px 34px rgba(0,0,0,.14)');
  const cmt = mk('💬 Did you spot it?', 'pill', CAM, 'font-size:44px;padding:16px 38px;background:#121214;color:#fff;box-shadow:0 14px 34px rgba(0,0,0,.2)');
  const tEnd0 = tC + Q(VO(N + "_3") + .5);
  let key = '';
  add(t => {
    const out = eo(P(t, tEnd0, tEnd0 + .25));
    if (t > tEnd0 + .3) { wrap.style.visibility = 'hidden'; T(grid, { o: 0 }); T(wp, { o: 0 }); T(cmt, { o: 0 }); return; }
    wrap.style.visibility = 'visible';
    const pin = spring(P(t, 0, .45));
    const tense = t > tQ && t < tA ? .03 * Math.exp(-(((t - tQ) % 1)) * 5) : 0;           // a small bump every second of the countdown
    const beat = t > tA + dS ? .045 * Math.exp(-(((t - tA - dS) % B) / B) * 5) : 0;
    const shake = t > tA - 1 && t < tA ? Math.sin(t * 50) * 1.2 : 0;
    const s = SC * Math.min(1.05, pin) * (1 + .04 * P(t, 0, tA) + tense + beat) * (1 - out * .2);
    wrap.style.transform = `translate(${CX - 512 * s}px,${CY - 512 * s}px) rotate(${shake.toFixed(2)}deg) scale(${s.toFixed(4)})`; wrap.style.opacity = 1 - out;
    T(grid, { x: CX - (SZ + 40) / 2, y: CY - (SZ + 40) / 2, s: Math.min(1.05, pin) * (1 + .5 * (tense + beat)), o: clamp(pin * 2) * (1 - out) });
    const k = t < tA ? 0 : eo(P(t, tA, tA + dS)), n = Math.floor(k * rss[M].length), k2 = n + (t > tA + dS ? 'g' + Math.round((t - tA - dS) * 20) : '');
    if (k2 !== key) { key = k2; rc.clearRect(0, 0, 1024, 1024);
      if (n > 0) brush(rc, rss[M], n, RED, 7 + M);
      if (t > tA + dS && t < tA + dS + 1.2) { const q = (t - tA - dS) / 1.2, [x, y] = rss[M][Math.floor(rss[M].length / 2)];   // a ring around the found stroke
        rc.strokeStyle = `rgba(232,32,42,${(1 - q) * .7})`; rc.lineWidth = 10 * (1 - q) + 2; rc.beginPath(); rc.arc(x, y, 90 + q * 260, 0, 6.283); rc.stroke(); } }
    const wk = spring(P(t, tC, tC + .55)) * (1 - P(t, tEnd0 - .1, tEnd0 + .15)), fit = Math.min(1, 740 / Math.max(1, wp.offsetWidth));
    T(wp, { x: 540 - wp.offsetWidth / 2, y: 1150, s: wk * fit, o: t < tC ? 0 : clamp(wk * 2) });
    const ck = spring(P(t, tC + .4, tC + .95)) * (1 - P(t, tEnd0 - .1, tEnd0 + .15));
    T(cmt, { x: 540 - cmt.offsetWidth / 2, y: 1270, s: ck, r: (1 - Math.min(1, ck)) * -6, o: t < tC + .4 ? 0 : clamp(ck * 2) });
  });
  const tFinal = endSegment(tEnd0); whip(tEnd0, -1);
  return { dur: tFinal, drop: tA + dS, cam: t => ({ s: 1 + .015 * Math.sin(t * .6), r: t < tEnd0 ? 0 : .8 * Math.sin(t * .6) }) };
};
