// loading_bar – "0 to 100 percent loading" + the stacked error-popup meme, retro desktop look. The learner's Japanese
// is a progress bar that crawls and gets stuck (problem), error windows pile up and the bar drains (reason), then the
// REAL app (D.clips.app) takes over the screen while a slim bar on top fills to 100 % (solution), then the outro.
FORMATS["loading_bar"] = () => {
  const X = D.extra || {}, beats = X.beats || [], LABEL = X.label || 'JAPANESE.EXE', STUCK = X.stuck === undefined ? 3 : X.stuck;
  const NAVY = '#1b2a8a', TEAL = '#0f8a8f', GREY = '#c9cbd1';
  const md = s => String(s || '').replace(/[぀-ヿ㐀-鿿]+/g, m => `<span class="jp">${m}</span>`).replace(/\*([^*]+)\*/g, '<span class="red">$1</span>');
  const bevel = 'box-shadow:inset 4px 4px 0 #fff,inset -4px -4px 0 #6b6e78,0 26px 60px rgba(0,0,0,.35)';
  const pre = beats.filter(b => b.kind !== 'solution'), sol = beats.filter(b => b.kind === 'solution');

  // desktop: teal with soft scanlines
  mk('', '', CAM, `width:1080px;height:1920px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0 3px,rgba(0,0,0,0) 3px 7px),radial-gradient(ellipse at 50% 40%,#22b3b0 0,${TEAL} 55%,#0a5c66 100%)`);

  let t = .05;
  const times = pre.map(b => { const t0 = t, t1 = t0 + Math.max(1.4, VO(b.id) + .3); say(t0, b.id); t = t1 + .1; return [t0, t1]; });
  const iR = pre.findIndex(b => b.kind === 'reason');
  const tR = iR >= 0 ? times[iR][0] : (pre.length ? times[pre.length - 1][1] : 2.5);
  const tS = t + (pre.length ? .1 : 0);

  // ---- headline (story / problem), white blocks on the teal
  pre.forEach((b, i) => {
    if (b.kind === 'reason') return;
    const [t0] = times[i], t1 = i + 1 < pre.length && pre[i + 1].kind !== 'reason' ? times[i + 1][0] - .02 : tR;
    const rows = String(b.screen || LABEL).split('/').map(x => x.trim()).filter(Boolean).slice(0, 3);
    rows.forEach((r, n) => slam(`<span style="background:#fff;padding:0 .14em;box-shadow:0 10px 0 rgba(0,0,0,.18)">${md(r)}</span>`, t0 + (t0 < .15 ? 0 : n * .1), t1,
      { y: 330 + n * 96, size: 84, maxW: 600, sound: n || t0 < .15 ? 'none' : 'pop' }, { inn: 'slam', out: 'fade' }));
  });

  // ---- the loading window: title bar, a huge %, a segmented bar
  const win = mk(`<div style="width:800px;background:${GREY};${bevel};padding:6px">
      <div style="height:78px;background:linear-gradient(90deg,${NAVY},#3f63d6);display:flex;align-items:center;justify-content:space-between;padding:0 18px">
        <div style="font:800 40px 'Inter Display';color:#fff;letter-spacing:.02em">${LABEL}</div>
        <div style="display:flex;gap:10px">${['–', '□', '×'].map(c => `<div style="width:52px;height:48px;background:${GREY};${'box-shadow:inset 3px 3px 0 #fff,inset -3px -3px 0 #6b6e78'};font:900 34px 'Inter Display';color:${INK};text-align:center;line-height:46px">${c}</div>`).join('')}</div></div>
      <div style="padding:34px 40px 44px">
        <div style="font:700 38px 'Inter Display';color:#33363f">Loading…</div>
        <div id="lbPct" style="font:900 230px 'Inter Display';letter-spacing:-.05em;color:${INK};line-height:1;margin:8px 0 26px">0%</div>
        <div style="height:74px;background:#fff;box-shadow:inset 4px 4px 0 #6b6e78,inset -4px -4px 0 #fff;padding:10px;box-sizing:border-box">
          <div id="lbBar" style="height:100%;width:0%;background:repeating-linear-gradient(90deg,${NAVY} 0 34px,rgba(0,0,0,0) 34px 42px)"></div></div></div></div>`, '', CAM);
  const pctEl = win.querySelector('#lbPct'), barEl = win.querySelector('#lbBar');
  // the % over time: crawls to STUCK, twitches (+1 then back), and drains to 0 during the reason
  const pctAt = tt => {
    if (tt < .9) return Math.round(STUCK * eo(P(tt, 0, .9)));
    if (tt < tR) { const ph = (tt - .9) % 1.1; return STUCK + (ph > .55 && ph < .75 ? 1 : 0); }
    return Math.round(STUCK * (1 - eo(P(tt, tR + .3, tR + 1.3))));
  };
  for (let g = 1.45; g < tR - .2; g += 1.1) ev(g, 'glitch');
  add(tt => {
    if (tt > tS + .3) return T(win, { o: 0 });
    const p = pctAt(tt), gl = tt < tR && ((tt - .9) % 1.1) > .55 && ((tt - .9) % 1.1) < .75;
    pctEl.textContent = p + '%';
    pctEl.style.textShadow = gl ? `8px 0 0 rgba(232,32,42,.7),-8px 0 0 rgba(0,200,255,.7)` : 'none';
    barEl.style.width = Math.max(p, 0) + '%';
    const out = eo(P(tt, tS - .1, tS + .25)), shake = gl ? Math.sin(tt * 90) * 10 : 0;
    T(win, { x: 140 + shake, y: 600 + Math.sin(tt * 1.6) * 6, s: (1 - out * .4) * (1 + .01 * Math.sin(tt * 2)), o: 1 - out, blur: out * 8 });
  });

  // a mouse cursor clicking at the stuck window, impatient
  const cur = mk(`<svg width="70" height="100" viewBox="0 0 14 20"><path d="M1 1 L1 16 L5 12 L8 19 L10 18 L7 11 L12 11 Z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`, '', CAM);
  cur.dataset.z = 90;
  const clicks = []; for (let c = 1.2; c < tR - .2; c += .7) clicks.push(c);
  clicks.forEach(c => ev(c, 'tick'));
  add(tt => {
    if (tt > tS) return T(cur, { o: 0 });
    const k = clicks.reduce((a, c) => tt >= c ? c : a, 0), pressed = tt - k < .1 && k > 0;
    T(cur, { x: 720 + Math.sin(tt * 2.2) * 50, y: 1180 + Math.cos(tt * 1.7) * 40 + (tt > tR ? -260 * eo(P(tt, tR, tR + .6)) : 0), s: pressed ? .85 : 1, o: 1 });
  });

  // ---- reason: error windows pile up (small ones = real learner pains, the front one = the reason)
  if (iR >= 0) {
    const [t0, t1] = times[iR], b = pre[iR];
    const SMALL = ['forgot 休', 'forgot 山 (again)', 'streak lost', 'where do I start?', 'too many kanji'];
    const icon = `<svg width="64" height="58" viewBox="0 0 32 29"><path d="M16 2 L30 27 L2 27 Z" fill="#ffd400" stroke="#000" stroke-width="2" stroke-linejoin="round"/><rect x="14.6" y="10" width="2.8" height="9" fill="#000"/><rect x="14.6" y="21" width="2.8" height="2.8" fill="#000"/></svg>`;
    const popup = (html, w) => mk(`<div style="width:${w}px;background:${GREY};${bevel};padding:5px">
        <div style="height:58px;background:linear-gradient(90deg,#8a1b1b,#d6453f);display:flex;align-items:center;padding:0 16px;font:800 32px 'Inter Display';color:#fff">Error</div>
        <div style="display:flex;gap:22px;align-items:center;padding:26px 28px 30px">${icon}<div>${html}</div></div></div>`, '', CAM);
    const n = SMALL.length, per = Math.min(.28, (t1 - t0 - .9) / n);
    SMALL.forEach((s, i) => {
      const e = popup(`<div style="font:800 40px 'Inter Display';color:${INK};white-space:nowrap">${md(s)}</div>`, 560), ti = t0 + i * per;
      ev(ti, 'error');
      add(tt => { if (tt < ti || tt > tS + .2) return T(e, { o: 0 }); const k = eo(P(tt, ti, ti + .12)), out = eo(P(tt, tS - .1, tS + .2));
        T(e, { x: 170 + i * 46 - out * 900, y: 520 + i * 70, s: lerp(.85, 1, k), o: k * (1 - out) }); });
    });
    const rows = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean);
    const longest = Math.max(...rows.map(r => r.replace(/\*/g, '').length), 4), size = Math.round(Math.min(104, 470 / (.56 * longest)));
    const big = mk(`<div style="width:760px;background:${GREY};${bevel};padding:6px">
        <div style="height:70px;background:linear-gradient(90deg,#8a1b1b,#d6453f);display:flex;align-items:center;padding:0 18px;font:800 38px 'Inter Display';color:#fff">${LABEL} has stopped working</div>
        <div style="display:flex;gap:26px;align-items:center;padding:36px 34px 24px">${icon.replace('width="64" height="58"', 'width="110" height="100"')}
          <div style="font:900 ${size}px 'Inter Display';letter-spacing:-.03em;line-height:1.02;color:${INK}">${rows.map(md).join('<br>')}</div></div>
        <div style="display:flex;justify-content:flex-end;gap:18px;padding:0 34px 30px">${['RETRY', 'OK'].map(c => `<div style="padding:14px 40px;background:${GREY};box-shadow:inset 3px 3px 0 #fff,inset -3px -3px 0 #6b6e78;font:800 34px 'Inter Display';color:${INK}">${c}</div>`).join('')}</div></div>`, '', CAM);
    const tb = t0 + n * per + .1;
    ev(tb, 'error'); hit(tb + .05, .55, 900);
    add(tt => { if (tt < tb || tt > tS + .2) return T(big, { o: 0 }); const k = spring(P(tt, tb, tb + .45)), out = eo(P(tt, tS - .1, tS + .2));
      T(big, { x: 160, y: 820 + out * 900, s: lerp(.7, 1, Math.min(1, k)), r: out * 8, o: clamp(k * 3) * (1 - out) }); });
  }

  // ---- solution: the real app takes over (app_fix timing: "at" anchors fast-forward the clip up to 2.5×)
  if (pre.length) whip(tS, 1);
  const MAXR = 2.5, anchors = [[tS, 0]];
  let tv = tS + .45;
  const sayAt = sol.map(b => {
    let a = tv;
    if (b.at) { const m = clipMoment('app', b.at, -1);
      if (m >= 0) { const [pa, pm] = anchors[anchors.length - 1]; if (m > pm) { a = Math.max(a, pa + (m - pm) / MAXR); anchors.push([a + .15, m]); } } }
    say(a, b.id); tv = a + VO(b.id) + .25; return a;
  });
  const synced = anchors.length > 1, voiceEnd = tv, cd = clipDur('app') || 4, [la, lm] = anchors[anchors.length - 1];
  const want = Math.max(voiceEnd - tS + .4, 2.5);
  const rate = !synced && cd > want * 1.15 ? Math.min(2.2, cd / want) : 1;
  const clipAt = synced ? (tt => { if (tt <= tS) return 0;
      for (let k = 1; k < anchors.length; k++) { const [a0, m0] = anchors[k - 1], [a1, m1] = anchors[k]; if (tt <= a1) return m0 + (m1 - m0) * (tt - a0) / Math.max(.01, a1 - a0); }
      return lm + (tt - la); }) : null;
  const tEndClip = synced ? la + Math.max(0, cd - lm) : tS + cd / rate;
  const tEnd0 = Math.max(voiceEnd + .2, Math.min(tEndClip + .35, voiceEnd + 3.5));
  if (synced) ev(la, 'clip', { name: 'app', from: lm, gain: .9 });
  const AS = .80, AY = 422 + 960 * AS - 960;
  appScreen('app', tS, tEnd0, { rate, clipAt, place: tt => {
    const k = spring(P(tt, tS - .05, tS + .55)), out = eo(P(tt, tEnd0 - .1, tEnd0 + .2)), hold = P(tt, tEndClip - .2, tEnd0);
    return { x: 0, y: AY + out * 80 + 26 * eio(hold), s: AS * lerp(.3, 1, Math.min(1, k)), r: 0, o: clamp(k * 4) * (1 - out) };   // "opens" like a window
  } });
  ev(tS + .05, 'swish');
  // a slim bar at the very top fills with the clip and turns green at the end (no text near the app)
  const top = mk(`<div style="width:700px;height:22px;border-radius:11px;background:rgba(255,255,255,.35);overflow:hidden"><div style="height:100%;width:0;border-radius:11px;background:#fff"></div></div>`, '', CAM);
  const fill = top.firstChild, tFull = Math.min(tEndClip, tEnd0 - .5);
  ev(tFull, 'success');
  add(tt => { if (tt < tS || tt > tEnd0 + .1) return T(top, { o: 0 });
    const p = Math.max(STUCK, 100 * eio(P(tt, tS + .2, tFull)));
    fill.style.width = p + '%'; fill.style.background = p >= 100 ? '#3ddc84' : '#fff';
    T(top, { x: 190, y: 250, s: p >= 100 ? 1 + .06 * Math.exp(-(tt - tFull) * 6) : 1, o: 1 - P(tt, tEnd0 - .2, tEnd0) }); });
  sol.forEach((b, i) => {
    const a = sayAt[i], z = i + 1 < sol.length ? sayAt[i + 1] - .05 : tEnd0 - .45;
    const line = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean).join(' ');
    if (!line) return;
    const wrap = h => `<span style="color:#fff">${h}</span>`;
    if (line.replace(/\*/g, '').length <= 26) { slam(wrap(md(line)), a, z, { y: 334, size: 58, maxW: 600, sound: 'none' }, { inn: 'slam', out: 'fade' }); return; }
    const words = line.split(' '); let best = 1, diff = 1e9;
    for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < diff) { diff = d; best = k; } }
    let rA = words.slice(0, best).join(' '), rB = words.slice(best).join(' ');
    if ((rA.match(/\*/g) || []).length % 2) { rA += '*'; rB = '*' + rB; }   // a red phrase split over both lines stays red
    [rA, rB].forEach((r, m) =>
      slam(wrap(md(r)), a + m * .08, z, { y: 300 + m * 54, size: 48, maxW: 600, sound: 'none' }, { inn: 'slam', out: 'fade' }));
  });
  const tFinal = endSegment(tEnd0);
  // 100 % → confetti keeps falling over the outro (the payoff, and the outro never stands still)
  for (let j = 0; j < 40; j++) {
    const e = mk('', '', CAM, `width:${14 + j % 3 * 6}px;height:${22 + j % 4 * 6}px;border-radius:3px;background:${['#e8202a', '#ffd23f', '#3ddc84', '#3f63d6', '#ff7ac6'][j % 5]}`);
    const t0 = tFull + (j % 10) * .12, x0 = (j * 197) % 1080, sp = 380 + (j * 53) % 260, sw = 40 + (j * 29) % 60;
    add(tt => { if (tt < t0) return T(e, { o: 0 }); const k = tt - t0;
      T(e, { x: x0 + Math.sin(k * 3 + j) * sw, y: -60 + k * sp, r: k * (200 + j * 7), o: .9 }); });
  }
  return { dur: tFinal, drop: tS, cam: tt => ({ s: 1, r: 0 }) };
};
