// app_fix – problem first, the fix in the REAL app. Beats from the plan (D.extra.beats): story / problem / reason,
// then the solution while a phone plays a real recording of the app (D.clips.app), then the outro.
// Screen text "LINE ONE / LINE *TWO*" = two lines, *word* = red. Lines without screen text get speech bubbles
// (a character) or captions (voice C).
FORMATS["app_fix"] = () => {
  const N = 'app_fix', X = D.extra || {}, beats = X.beats || [];
  const md = s => String(s || '').replace(/[\u3040-\u30ff\u3400-\u9fff]+/g, m => `<span class="jp">${m}</span>`).replace(/\*([^*]+)\*/g, '<span class="red">$1</span>');
  const SPK = D.speakers || {};
  const NAMES = { mia: 'Mia', jake: 'Jake', emma: 'Emma', leo: 'Leo', sofia: 'Sofia' };
  const COLORS = { mia: '#ff7a59', jake: '#3d7bff', emma: '#9b59ff', leo: '#18b47b', sofia: '#ff4f9a' };

  // a stacked 1–3 line headline (each line fitted to the safe width)
  const block = (screen, y, size, t0, t1, opt = {}) => {
    const rows = String(screen || '').split('/').map(x => x.trim()).filter(Boolean);
    const gap = size * .98, y0 = y - (rows.length - 1) * gap / 2;
    return rows.map((r, i) => slam(md(r), t0 + (t0 < .15 ? 0 : i * .12), t1, { y: y0 + i * gap, size, maxW: 620, sound: i ? 'none' : (opt.sound || 'pop') },
      { inn: opt.inn || 'slam', out: opt.out || 'up' }));
  };

  // a big tilted "sticker" card with the screen text (white = problem/story, dark = reason)
  const card = (screen, t0, t1, dark, tilt) => {
    if (t0 < .15) t0 = 0;                 // the hook card is there on frame 0
    const rows = String(screen || '').split('/').map(x => x.trim()).filter(Boolean);
    const longest = Math.max(...rows.map(r => r.replace(/\*/g, '').length), 4);
    const size = Math.round(Math.min(128, 540 / (.56 * longest)));
    const e = mk(rows.map(md).join('<br>'), 'cap', CAM, `width:max-content;max-width:640px;box-sizing:border-box;padding:46px 40px;text-align:center;border-radius:46px;
      font:900 ${size}px "Inter Display";letter-spacing:-.035em;line-height:1.02;color:${dark ? '#fff' : INK};background:${dark ? INK : '#fff'};
      box-shadow:0 30px 70px rgba(20,30,60,.28),0 8px 20px rgba(20,30,60,.12)`);
    add(tt => { if (tt < t0 - .01 || tt > t1 + .3) return T(e, { o: 0 });
      const k = t0 < .15 ? 1 : spring(P(tt, t0, t0 + .5)), out = eo(P(tt, t1, t1 + .22));
      T(e, { x: 540 - e.offsetWidth / 2, y: 860 - e.offsetHeight / 2 + (1 - Math.min(1, k)) * 90 - out * 60, s: (t0 < .15 ? 1 : lerp(.7, 1, Math.min(1, k))) * (1 + .02 * Math.sin((tt - t0) * 2.2)),
        r: tilt + Math.sin((tt - t0) * 1.7) * .8, o: clamp(k * 3) * (1 - out) }); });
    return e;
  };

  let t = .05;
  const pre = beats.filter(b => b.kind !== 'solution'), sol = beats.filter(b => b.kind === 'solution');

  // ---- story / problem / reason
  pre.forEach((b, i) => {
    const t0 = t, who = SPK[b.id] || 'C', t1 = t0 + Math.max(1.3, VO(b.id) + .3);
    say(t0, b.id);
    if (who !== 'C' && !b.screen) {
      // a character talks: a chat bubble with name + avatar (the bubble IS the subtitle)
      const col = COLORS[who] || RED, txt = (D.lines || {})[b.id] || '';
      const bub = mk(`<div style="display:flex;gap:22px;align-items:flex-end">
          <div style="flex:none;width:110px;height:110px;border-radius:50%;background:${col};display:flex;align-items:center;justify-content:center;font:900 56px 'Inter Display';color:#fff;box-shadow:0 10px 24px rgba(0,0,0,.18)">${(NAMES[who] || who)[0]}</div>
          <div style="background:#fff;border-radius:44px;border-bottom-left-radius:12px;padding:30px 40px;max-width:500px;box-shadow:0 18px 40px rgba(0,0,0,.14)">
            <div style="font:800 32px 'Inter Display';color:${col};margin-bottom:6px">${NAMES[who] || who}</div>
            <div class="cap" style="position:static;font:800 54px 'Inter Display';line-height:1.15;color:${INK};letter-spacing:-.01em">${txt}</div></div></div>`, '', CAM, 'width:650px');
      add(tt => { if (tt < (t0 < .15 ? 0 : t0) || tt > t1 + .3) return T(bub, { o: 0 });   /* a hook bubble is there on frame 0 */ const k = t0 < .15 ? 1 : spring(P(tt, t0, t0 + .45)), out = eo(P(tt, t1, t1 + .25));
        T(bub, { x: 200, y: 760 - out * 120, s: Math.min(1.03, k), o: clamp(k * 3) * (1 - out) }); });
      ev(t0, 'blip');
    } else {
      card(b.screen || (D.lines || {})[b.id], t0, t1, b.kind === 'reason', i % 2 ? 2 : -2);
      if (i) ev(t0, 'whoosh', { dir: i % 2 ? 1 : -1 });
      if (b.kind === 'reason') hit(t0 + .05, .5, 860);
    }
    t = t1 + .12;
  });

  // behind the cards: kanji tiles float up and blur away (they're being forgotten)
  if (pre.length) {
    const tP = t;
    (D.tiles || []).slice(0, 18).forEach((g, i) => {
      const e = mk(`<div class="jp" style="width:120px;height:120px;border-radius:26px;background:rgba(255,255,255,.9);box-shadow:0 12px 26px rgba(0,0,0,.10);font-size:80px;line-height:120px;text-align:center;color:${i % 5 ? INK : RED}">${g}</div>`);
      CAM.insertBefore(e, CAM.firstChild);   // behind everything
      const x = 40 + (i * 167) % 960, y0 = 1700 + ((i * 97) % 5) * 150, v = 260 + (i % 4) * 70, r0 = ((i * 37) % 30) - 15;
      add(tt => { if (tt > tP + .3) return T(e, { o: 0 }); const y = 1900 - ((tt + .4) * v + (y0 - 1700) + i * 120) % 1500, life = clamp((1500 - y) / 900);
        T(e, { x, y, r: r0 + tt * 10, s: .75, blur: life * 9, o: .8 * (1 - life) * (1 - P(tt, tP, tP + .3)) }); });
    });
  }

  // ---- solution: the real app in a phone
  // Layout: see below (big app screen, one headline line above it).
  // A solution line can be tied to a moment of the clip ("at": "memory") so the voice says it when the app SHOWS it.
  const tS = t + (pre.length ? .15 : 0);
  if (pre.length) whip(tS, 1);
  // Voice lines run one after another. A line with "at" is an anchor: the clip is fast-forwarded (max 2.5×) so that
  // moment is on screen when the line starts; if even 2.5× is too slow, the line waits for it.
  const MAXR = 2.5, anchors = [[tS, 0]];
  let tv = tS + .45;
  const sayAt = sol.map(b => {
    let a = tv;
    if (b.at) {
      const m = clipMoment('app', b.at, -1);
      if (m >= 0) { const [pa, pm] = anchors[anchors.length - 1];
        if (m > pm) { a = Math.max(a, pa + (m - pm) / MAXR); anchors.push([a + .15, m]); } }
    }
    say(a, b.id); tv = a + VO(b.id) + .25; return a;
  });
  const synced = anchors.length > 1;
  const voiceEnd = tv;
  const cd = clipDur('app') || 4;
  const [la, lm] = anchors[anchors.length - 1];
  // no anchors: one speed for the whole clip (sped up to fit the voice); with anchors: piecewise, 1× after the last one
  const want = Math.max(voiceEnd - tS + .4, 2.5);
  const rate = !synced && cd > want * 1.15 ? Math.min(2.2, cd / want) : 1;
  const clipAt = synced ? (tt => { if (tt <= tS) return 0;
      for (let k = 1; k < anchors.length; k++) { const [a0, m0] = anchors[k - 1], [a1, m1] = anchors[k];
        if (tt <= a1) return m0 + (m1 - m0) * (tt - a0) / Math.max(.01, a1 - a0); }
      return lm + (tt - la); }) : null;
  const tEndClip = synced ? la + Math.max(0, cd - lm) : tS + cd / rate;
  const tEnd0 = Math.max(voiceEnd + .2, Math.min(tEndClip + .35, voiceEnd + 3.5));
  if (synced) ev(la, 'clip', { name: 'app', from: lm, gain: .9 });     // the app's sounds from the last anchor on (1× there)
  // The app BIG (owner 2026-12-07: viewers must see it at about real phone size): a bare screen ~81% of the video width,
  // top at y 422, running off the bottom edge (only the app's bottom bar is cut). Above it ONE headline line (y ≈ 286–334);
  // nothing is drawn on or next to the app – the voice explains, the headline says the gist for muted viewers.
  const AS = .80, ATOP = 422, AY = ATOP + 960 * AS - 960;  // T() scales around the centre of the 1080x1920 element
  const screen = appScreen('app', tS, tEnd0, { rate, clipAt, place: tt => {
    const k = spring(P(tt, tS - .05, tS + .55)), out = eo(P(tt, tEnd0 - .1, tEnd0 + .2));
    const hold = P(tt, tEndClip - .2, tEnd0);
    return { x: 0, y: AY + (1 - Math.min(1, k)) * 1300 + out * 80 + 26 * eio(hold), s: AS, r: (1 - Math.min(1, k)) * 4, o: clamp(k * 4) * (1 - out) };   // after the clip ends it drifts down (away from the text)
  } });
  ev(tS + .05, 'swish');
  sol.forEach((b, i) => {
    const a = sayAt[i], z = i + 1 < sol.length ? sayAt[i + 1] - .05 : tEnd0 - .45;   // gone before the outro's camera move
    const line = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean).join(' ');
    if (!line) return;
    if (line.replace(/\*/g, '').length <= 26) { slam(md(line), a, z, { y: 328, size: 50, maxW: 640, sound: 'none' }, { inn: 'slam', out: 'fade' }); return; }
    // a long headline: two lines (split at the middle space), still above the app
    const words = line.split(' '); let best = 1, diff = 1e9;
    for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < diff) { diff = d; best = k; } }
    let rA = words.slice(0, best).join(' '), rB = words.slice(best).join(' ');
    if ((rA.match(/\*/g) || []).length % 2) { rA += '*'; rB = '*' + rB; }   // a red phrase split over both lines stays red
    [rA, rB].forEach((r, n) =>
      slam(md(r), a + n * .08, z, { y: 312 + n * 40, size: 38, maxW: 640, sound: 'none' }, { inn: 'slam', out: 'fade' }));
  });
  const tFinal = endSegment(tEnd0);
  return { dur: tFinal, drop: tS, cam: tt => ({ s: 1, r: 0 }) };
};
