// year_recap – the "I feel like I haven't done much this year" camera-roll recap (Dec 2026): 12 polaroids, one per
// month, snap onto a pile (January: new textbook … December: still on 一), the reason on a red sticker, then the fix
// in the REAL app (D.clips.app) under one headline, then the outro. Beats from the plan (D.extra.beats).
FORMATS["year_recap"] = () => {
  const X = D.extra || {}, beats = X.beats || [], MONTHS = X.months || [];
  const GOLD = '#ffd23f';
  const md = s => String(s || '').replace(/[぀-ヿ㐀-鿿]+/g, m => `<span class="jp">${m}</span>`).replace(/\*([^*]+)\*/g, `<span style="color:${GOLD}">$1</span>`);
  const white = h => `<span style="color:#fff">${h}</span>`;

  // night sky + a faint giant year that changes to next year when the app arrives
  mk('', '', CAM, 'width:1080px;height:1920px;background:radial-gradient(ellipse at 50% 30%,#2c2f5c 0,#1a1c38 55%,#101124 100%)');
  const stars = Array.from({ length: 34 }, (_, i) => mk('', '', CAM, `width:${4 + (i % 3) * 3}px;height:${4 + (i % 3) * 3}px;border-radius:50%;background:#fff`));
  stars.forEach((e, i) => { const x = (i * 271) % 1060, y = (i * 433) % 1900; add(tt => T(e, { x, y: y - tt * (8 + i % 5 * 4), o: .25 + .35 * Math.abs(Math.sin(tt * 1.3 + i)) })); });
  const yr = mk('2026', '', CAM, "width:1080px;text-align:center;font:900 440px 'Inter Display';letter-spacing:-.06em;color:transparent;-webkit-text-stroke:4px rgba(255,255,255,.08);line-height:1");

  const pre = beats.filter(b => b.kind !== 'solution'), sol = beats.filter(b => b.kind === 'solution');
  let t = .05;
  const times = pre.map(b => { const t0 = t, t1 = t0 + Math.max(1.4, VO(b.id) + .3); say(t0, b.id); t = t1 + .1; return [t0, t1]; });
  const iR = pre.findIndex(b => b.kind === 'reason');
  const tM1 = iR > 0 ? times[iR][0] : (pre.length ? times[pre.length - 1][1] : 3);   // the montage runs until the reason

  // ---- headline at the top (story / problem), white with gold highlights
  pre.forEach((b, i) => {
    if (b.kind === 'reason') return;
    const [t0] = times[i], t1 = i + 1 < pre.length && pre[i + 1].kind !== 'reason' ? times[i + 1][0] - .02 : tM1;
    const rows = String(b.screen || 'MY KANJI YEAR').split('/').map(x => x.trim()).filter(Boolean).slice(0, 3);
    const size = rows.length > 2 ? 78 : 92;
    rows.forEach((r, n) => slam(white(md(r)), t0 + (t0 < .15 ? 0 : n * .1), t1, { y: 352 + n * size * .95, size, maxW: 600, sound: n || t0 < .15 ? 'none' : 'pop' }, { inn: 'slam', out: 'fade' }));
  });

  // ---- 12 polaroids snap onto a pile
  const PAL = ['#ffb3a7', '#a7d8ff', '#c8b6ff', '#ffe08a', '#a8f0c6', '#ffc6e5'];
  const n = Math.max(1, MONTHS.length), per = Math.max(.2, (tM1 - .25 - .9) / Math.max(1, n - 1));
  const pol = MONTHS.map(([m, g, c], i) => {
    const big = g === '?' ? `<div style="font:900 330px 'Inter Display';color:${INK};opacity:.85">?</div>` : `<div class="jp" style="font-size:330px;line-height:1;color:${INK}">${g}</div>`;
    const e = mk(`<div style="width:600px;height:720px;background:#fdfcf8;border-radius:10px;box-shadow:0 30px 60px rgba(0,0,0,.45);padding:30px;box-sizing:border-box">
        <div style="position:relative;width:540px;height:540px;border-radius:4px;background:linear-gradient(160deg,${PAL[i % PAL.length]},#ffffff);display:flex;align-items:center;justify-content:center;overflow:hidden">${big}
          <div style="position:absolute;left:22px;top:22px;padding:8px 22px;border-radius:999px;background:${RED};color:#fff;font:900 40px 'Inter Display';letter-spacing:.02em">${m}</div></div>
        <div style="margin-top:26px;text-align:center;font:italic 800 54px 'Inter Display';color:${INK};letter-spacing:-.02em;white-space:nowrap">${md(c).replace(/color:#ffd23f/g, 'color:' + RED)}</div></div>`, '', CAM);
    const ti = i * per + (i ? .25 : 0), rot = ((i * 47) % 17) - 8, dx = ((i * 61) % 50) - 25, dy = ((i * 37) % 30) - 15;
    if (i) ev(ti, 'shutter');
    add(tt => {
      if (tt < ti || tt > tM1 + .5) return T(e, { o: 0 });
      const k = i ? eo(P(tt, ti, ti + .22)) : 1, gone = eo(P(tt, tM1 - .05, tM1 + .35));
      const flash = i ? Math.max(0, 1 - (tt - ti) / .12) : 0;
      T(e, { x: 240 + dx + gone * (i % 2 ? 1300 : -1300), y: 640 + dy + (1 - k) * 220, s: lerp(1.25, 1, k), r: rot * k + (1 - k) * -14 + gone * (i % 2 ? 30 : -30), o: clamp(k * 3) * (1 - gone * .3), blur: (1 - k) * 6 });
      e.style.filter = flash ? `brightness(${1 + flash * 1.2})` : '';
    });
    return e;
  });
  if (n) { const tD = (n - 1) * per + .25; hit(tD + .05, .6, 1000); }

  // ---- reason: a big red sticker
  if (iR >= 0) {
    const [t0, t1] = times[iR], b = pre[iR];
    whip(t0, -1);
    const rows = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean);
    const longest = Math.max(...rows.map(r => r.replace(/\*/g, '').length), 4), size = Math.round(Math.min(124, 520 / (.56 * longest)));
    const e = mk(rows.map(r => md(r).replace(/color:#ffd23f/g, 'color:' + GOLD)).join('<br>'), 'cap', CAM, `width:max-content;max-width:640px;box-sizing:border-box;padding:48px 42px;text-align:center;border-radius:46px;
      font:900 ${size}px "Inter Display";letter-spacing:-.035em;line-height:1.02;color:#fff;background:${RED};box-shadow:0 30px 70px rgba(0,0,0,.4)`);
    hit(t0 + .08, .6, 900);
    // behind it, "day 1 again" polaroids keep raining down (every restart of the year)
    for (let j = 0; j < 10; j++) {
      const tj = t0 + .15 + j * .3, xj = 60 + (j * 331) % 820, rj = ((j * 53) % 40) - 20;
      const e2 = mk(`<div style="width:220px;height:260px;background:#fdfcf8;border-radius:6px;padding:12px;box-sizing:border-box;box-shadow:0 14px 30px rgba(0,0,0,.4)">
          <div class="jp" style="height:196px;border-radius:3px;background:linear-gradient(160deg,${['#ffb3a7', '#a7d8ff', '#ffe08a'][j % 3]},#fff);font-size:150px;line-height:196px;text-align:center;color:${INK}">一</div></div>`, '', CAM);
      CAM.insertBefore(e2, e);
      add(tt => { if (tt < tj || tt > t1 + .5) return T(e2, { o: 0 });
        const k = (tt - tj) / 1.6; T(e2, { x: xj, y: -300 + k * 2400, r: rj + k * 40, s: .9, blur: 3, o: .75 }); });
    }
    add(tt => { if (tt < t0 || tt > t1 + .4) return T(e, { o: 0 });
      const k = spring(P(tt, t0, t0 + .5)), out = eo(P(tt, t1, t1 + .25));
      T(e, { x: 540 - e.offsetWidth / 2, y: 900 - e.offsetHeight / 2 - out * 80, s: lerp(.6, 1, Math.min(1, k)) * (1 + .015 * Math.sin((tt - t0) * 3)), r: -3 + Math.sin((tt - t0) * 2) * .8, o: clamp(k * 3) * (1 - out) }); });
  }

  // ---- solution: the real app, big (same timing rules as app_fix: "at" anchors fast-forward the clip up to 2.5×)
  const tS = t + (pre.length ? .1 : 0);
  whip(tS, 1);
  add(tt => { yr.textContent = tt < tS ? '2026' : '2027'; const k = tt < tS ? 0 : 1 - eo(P(tt, tS, tS + .4));
    T(yr, { y: 1380, s: 1 + k * .3, o: 1 }); });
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
  // the app arrives like the next photo of the year: it flips in from a tilt, big (81% width, top at y 422)
  const AS = .80, AY = 422 + 960 * AS - 960;
  appScreen('app', tS, tEnd0, { rate, clipAt, place: tt => {
    const k = spring(P(tt, tS - .05, tS + .6)), out = eo(P(tt, tEnd0 - .1, tEnd0 + .2)), hold = P(tt, tEndClip - .2, tEnd0);
    return { x: (1 - Math.min(1, k)) * -900, y: AY + out * 80 + 26 * eio(hold), s: AS, r: (1 - Math.min(1, k)) * -12, o: clamp(k * 4) * (1 - out) };
  } });
  ev(tS + .05, 'shutter');
  sol.forEach((b, i) => {
    const a = sayAt[i], z = i + 1 < sol.length ? sayAt[i + 1] - .05 : tEnd0 - .45;
    const line = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean).join(' ');
    if (!line) return;
    if (line.replace(/\*/g, '').length <= 26) { slam(white(md(line)), a, z, { y: 328, size: 58, maxW: 600, sound: 'none' }, { inn: 'slam', out: 'fade' }); return; }
    const words = line.split(' '); let best = 1, diff = 1e9;
    for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < diff) { diff = d; best = k; } }
    let rA = words.slice(0, best).join(' '), rB = words.slice(best).join(' ');
    if ((rA.match(/\*/g) || []).length % 2) { rA += '*'; rB = '*' + rB; }   // a red phrase split over both lines stays red
    [rA, rB].forEach((r, m) =>
      slam(white(md(r)), a + m * .08, z, { y: 300 + m * 54, size: 48, maxW: 600, sound: 'none' }, { inn: 'slam', out: 'fade' }));
  });
  const tFinal = endSegment(tEnd0);
  return { dur: tFinal, drop: tS, cam: tt => ({ s: 1, r: 0 }) };
};
