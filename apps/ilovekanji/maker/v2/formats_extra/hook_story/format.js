// hook_story – animation FIRST, the app as the PAYOFF (owner 2026-12-13).
// ~80%: an animated open loop that makes the viewer ask a question in frame 1 ("can I read it before it's gone?",
// "will he write it right?", "how many are left on Friday?", "which kanji do these pieces make?"), a character who
// reacts, the loop closes; then the problem/reason in a few words while the scene keeps living.
// ~20%: the payoff – the REAL app (D.clips.app) answers the question, landing on the music drop. Then the outro.
// D.extra = {scene, question, beats:[{kind, screen, id, at}]}. Scenes: countdown, stroke_fail, forget, assemble.
FORMATS["hook_story"] = () => {
  const X = D.extra || {}, beats = X.beats || [];
  const md = s => String(s || '').replace(/[぀-ヿ㐀-鿿]+/g, m => `<span class="jp">${m}</span>`).replace(/\*([^*]+)\*/g, '<span class="red">$1</span>');
  const pre = beats.filter(b => b.kind !== 'solution'), sol = beats.filter(b => b.kind === 'solution');
  const hookBeat = pre[0] || { id: 'hook_story_1', screen: '' };
  const rest = pre.slice(1);
  let scene = X.scene || 'countdown';
  if (scene === 'assemble' && !(D.parts && D.parts.length >= 2)) scene = 'countdown';
  if (scene === 'stroke_fail' && !(D.strokes && D.strokes.length >= 3)) scene = 'countdown';

  // ------------------------------------------------------------ the character (SVG, expressive, blinks, breathes)
  const MOUTH = { calm: 'M84 122 Q100 131 116 122', worry: 'M84 128 Q100 119 116 128', shock: 'M92 124 a8 11 0 1 0 16 0 a8 11 0 1 0 -16 0',
    sad: 'M82 132 Q100 114 118 132', happy: 'M80 116 Q100 142 120 116 Z', smug: 'M84 124 Q106 132 120 115' };
  const BROW = { calm: [0, 0], worry: [14, -14], shock: [-10, 10], sad: [18, -18], happy: [-6, 6], smug: [-12, 4] };
  function learner(x, y, s) {
    const e = mk(`<svg width="300" height="380" viewBox="0 0 200 250" style="overflow:visible">
      <ellipse cx="100" cy="242" rx="70" ry="10" fill="rgba(20,30,60,.18)"/>
      <path d="M38 250 Q40 170 100 166 Q160 170 162 250 Z" fill="#2b3a67"/>
      <path d="M84 166 L100 188 L116 166 Z" fill="#fff"/>
      <circle cx="100" cy="98" r="64" fill="#ffd9b8"/>
      <path d="M36 92 Q40 28 104 30 Q166 32 166 96 Q150 64 118 60 Q86 70 58 64 Q44 76 36 92 Z" fill="#1d1b22"/>
      <g class="eyes"><ellipse class="eL" cx="78" cy="100" rx="8" ry="10" fill="#1d1b22"/><ellipse class="eR" cx="122" cy="100" rx="8" ry="10" fill="#1d1b22"/>
        <circle cx="81" cy="96" r="2.6" fill="#fff"/><circle cx="125" cy="96" r="2.6" fill="#fff"/></g>
      <rect class="bL" x="64" y="80" width="26" height="6" rx="3" fill="#1d1b22"/><rect class="bR" x="110" y="80" width="26" height="6" rx="3" fill="#1d1b22"/>
      <ellipse cx="66" cy="120" rx="10" ry="6" fill="rgba(255,120,120,.35)"/><ellipse cx="134" cy="120" rx="10" ry="6" fill="rgba(255,120,120,.35)"/>
      <path class="mouth" d="${MOUTH.calm}" fill="#7a2e2e" stroke="#7a2e2e" stroke-width="5" stroke-linecap="round"/>
      <path class="sweat" d="M152 60 q10 16 0 22 q-10 -6 0 -22 z" fill="#8ecbff" opacity="0"/>
      <path class="tear" d="M74 112 q6 14 0 18 q-6 -4 0 -18 z" fill="#8ecbff" opacity="0"/>
    </svg>`, '', CAM);
    e.dataset.z = 60;
    const q = c => e.querySelector(c), mouth = q('.mouth'), bL = q('.bL'), bR = q('.bR'), eL = q('.eL'), eR = q('.eR'), sweat = q('.sweat'), tear = q('.tear');
    let cur = '';
    return { e, update(t, mood, { o = 1, dx = 0, dy = 0, jump = 0 } = {}) {
      if (mood !== cur) { cur = mood; const m = MOUTH[mood] || MOUTH.calm; mouth.setAttribute('d', m);
        mouth.setAttribute('fill', mood === 'happy' || mood === 'shock' ? '#7a2e2e' : 'none');
        const [l, r] = BROW[mood] || [0, 0]; bL.setAttribute('transform', `rotate(${l} 77 83)`); bR.setAttribute('transform', `rotate(${r} 123 83)`); }
      const blink = (t % 3.1) < .12 ? .12 : 1, wide = mood === 'shock' ? 1.35 : 1;
      [eL, eR].forEach(el => el.setAttribute('ry', (10 * blink * wide).toFixed(1)));
      sweat.setAttribute('opacity', mood === 'worry' || mood === 'shock' ? (.6 + .4 * Math.sin(t * 6)).toFixed(2) : 0);
      tear.setAttribute('opacity', mood === 'sad' ? 1 : 0); tear.setAttribute('transform', `translate(0 ${((t * 40) % 30).toFixed(1)})`);
      const breathe = 1 + .015 * Math.sin(t * 3.2), shake = mood === 'shock' ? Math.sin(t * 60) * 3 : 0;
      T(e, { x: x + dx + shake, y: y + dy - jump, s: s * breathe, o, r: mood === 'happy' ? Math.sin(t * 8) * 3 : 0 });
    } };
  }

  // the question on screen from frame 0 (1–3 short lines, top of the safe zone)
  const question = (screen, t0, t1) => {
    const rows = String(screen || '').split('/').map(x => x.trim()).filter(Boolean);
    const longest = Math.max(...rows.map(r => r.replace(/\*/g, '').length), 5), size = Math.round(Math.min(120, 660 / (.56 * longest)));
    rows.forEach((r, i) => slam(md(r), t0 < .15 ? 0 : t0 + i * .1, t1, { y: 300 + size * .5 + i * size * .96, size, maxW: 660, sound: i || t0 < .15 ? 'none' : 'pop' }, { inn: 'slam', out: 'up', pulse: .025 }));
    return 300 + rows.length * size * .96;
  };
  // problem / reason as a short slam line low on the screen while the scene keeps living
  const lowLine = (screen, t0, t1, dark) => {
    const rows = String(screen || '').split('/').map(x => x.trim()).filter(Boolean); if (!rows.length) return;
    const longest = Math.max(...rows.map(r => r.replace(/\*/g, '').length), 6), size = Math.round(Math.min(92, 600 / (.58 * longest)));
    // every word is its own span (red state carried across words), so the line can build word by word
    let red = false; const words = [];
    const html = rows.map(r => r.split(' ').filter(Boolean).map(w => { const st = w.startsWith('*'); if (st) red = true; const clean = w.replace(/\*/g, '');
      const cls = red ? 'w red' : 'w'; if (w.endsWith('*') || (st && w.length > 1 && w.slice(1).includes('*'))) red = false;
      words.push(0); return `<span class="${cls}" style="display:inline-block">${md(clean)}</span>`; }).join(' ')).join('<br>');
    const box = mk(html, 'cap', CAM, `width:max-content;max-width:660px;box-sizing:border-box;padding:30px 38px;text-align:center;border-radius:40px;
      font:900 ${size}px "Inter Display";letter-spacing:-.03em;line-height:1.02;color:${dark ? '#fff' : INK};background:${dark ? INK : '#fff'};box-shadow:0 26px 60px rgba(20,30,60,.26)`);
    box.dataset.z = 150;
    // kinetic: rows appear one after another, the red word stamps in the middle of the line (never 2 s of nothing)
    const reds = [...box.querySelectorAll('.w.red')], ws = [...box.querySelectorAll('.w')], tMid = t0 + (t1 - t0) * .5;
    const tw = i => t0 + .12 + i * Math.min(.32, (t1 - t0) * .55 / Math.max(1, ws.length));
    ws.forEach((w, i) => ev(tw(i), i % 2 ? 'tick' : 'blip'));
    add(tt => ws.forEach((w, i) => { const k = spring(P(tt, tw(i), tw(i) + .35)); w.style.opacity = tt < tw(i) ? 0 : clamp(k * 3); w.style.transform = `translateY(${((1 - Math.min(1, k)) * 40).toFixed(1)}px) scale(${Math.min(1.08, .6 + .4 * k).toFixed(3)})`; }));
    zoomCut(t0); ev(tMid, 'hitsmall'); HITS.push({ t: tMid, str: .35, y: 1190 });
    add(tt => { const q = P(tt, tMid, tMid + .35); if (tt < tMid) return; reds.forEach(r => { r.style.transform = `scale(${(tt < tMid ? .92 : 1 + .3 * Math.sin(Math.PI * q)).toFixed(3)}) rotate(${(tt < tMid ? 0 : -4 * Math.sin(Math.PI * q)).toFixed(2)}deg)`; }); });
    add(tt => { if (tt < t0 || tt > t1 + .3) return T(box, { o: 0 }); const k = spring(P(tt, t0, t0 + .45)), out = eo(P(tt, t1, t1 + .22));
      T(box, { x: 540 - box.offsetWidth / 2 + Math.sin((tt - t0) * 1.6) * 6, y: 1190 - box.offsetHeight / 2 + (1 - Math.min(1, k)) * 70 + out * 50, s: lerp(.8, 1, Math.min(1, k)), r: dark ? 1.5 : -1.5, o: clamp(k * 3) * (1 - out) }); });
  };

  const kid = learner(30, 1300, .9);
  (D.tiles || []).slice(0, 14).forEach((g, i) => {
    const e = mk(`<div class="jp" style="width:110px;height:110px;border-radius:24px;background:rgba(255,255,255,.85);box-shadow:0 10px 22px rgba(0,0,0,.08);font-size:72px;line-height:110px;text-align:center;color:${i % 5 ? INK : RED}">${g}</div>`);
    CAM.insertBefore(e, CAM.firstChild);
    const x = 30 + (i * 173) % 980, v = 300 + (i % 4) * 80, r0 = ((i * 37) % 30) - 15;
    add(tt => { if (tt > T_END_SCENE + .3) return T(e, { o: 0 }); const y = 1950 - ((tt + .3) * v + i * 140) % 1700, life = clamp((1700 - y) / 1100);
      T(e, { x, y, r: r0 + tt * 12, s: .78, blur: 1.5 + life * 6, o: .8 * (1 - life) * (1 - P(tt, T_END_SCENE - .2, T_END_SCENE + .2)) }); });
  });   // bottom-left, below the text lines
  let mood = () => 'calm';

  // ------------------------------------------------------------ SCENES: each returns {tQ (the loop closes), mood(t)}
  const SC = {};
  // "Read it before it's gone": a huge kanji on a card, a ring timer 3-2-1, then it shatters; the answer pops.
  SC.countdown = () => {
    const tQ = 3.2, card = mk(`<div style="width:560px;height:560px;border-radius:70px;background:#fff;box-shadow:0 40px 90px rgba(20,30,60,.28)"></div>`); card.dataset.z = 20;
    const ring = mk(`<svg width="700" height="700" viewBox="0 0 700 700"><circle cx="350" cy="350" r="320" fill="none" stroke="rgba(18,18,20,.10)" stroke-width="22"/>
      <circle class="arc" cx="350" cy="350" r="320" fill="none" stroke="${RED}" stroke-width="22" stroke-linecap="round" transform="rotate(-90 350 350)" stroke-dasharray="2011" stroke-dashoffset="0"/></svg>`); ring.dataset.z = 21;
    const arc = ring.querySelector('.arc');
    const glyph = mk(`<div class="jp" style="font-size:400px;line-height:1;color:${INK}">${D.kanji}</div>`); glyph.dataset.z = 22;
    const num = mk('3', '', CAM, `font:900 120px 'Inter Display';color:${RED};width:200px;text-align:center`); num.dataset.z = 23;
    const shards = Array.from({ length: 9 }, (_, i) => { const r = i / 3 | 0, c = i % 3;
      const e = mk(`<div style="width:560px;height:560px;clip-path:inset(${r * 33.3}% ${(2 - c) * 33.3}% ${(2 - r) * 33.3}% ${c * 33.3}%);background:#fff;border-radius:70px;display:flex;align-items:center;justify-content:center"><span class="jp" style="font-size:400px;line-height:1;color:${INK}">${D.kanji}</span></div>`);
      e.dataset.z = 22; return { e, vx: (c - 1) * 520 + (rnd() - .5) * 200, vy: (r - 1) * 420 - 300 - rnd() * 300, vr: (rnd() - .5) * 140 }; });
    const ans = mk(`<span class="jp" style="font-size:96px">${D.word.jp}</span>&nbsp;&nbsp;<span class="jp" style="font-size:72px;color:${RED}">${D.word.reading}</span>`, 'pill', CAM, 'padding:18px 40px;background:#fff;box-shadow:0 20px 44px rgba(0,0,0,.16);color:#121214');
    const mean = mk(D.meaning.toUpperCase(), 'pill', CAM, `font:900 62px 'Inter Display';padding:14px 36px;background:${INK};color:#fff`);
    [1.05, 2.1].forEach(tk => ev(tk, 'tick')); ev(.02, 'tick'); hit(tQ, 1, 860); ev(tQ - .02, 'stamp');
    add(t => {
      const pre = t < tQ, sh = Math.max(0, P(t, tQ - 1.0, tQ)) * 9 * Math.sin(t * 70);
      const sk = t < .15 ? 1 : 1;   // there on frame 0
      T(card, pre ? { x: 260 + sh, y: 590, s: sk * (1 + .02 * Math.sin(t * 4)), r: sh * .3 } : { o: 0 });
      T(glyph, pre ? { x: 540 - glyph.offsetWidth / 2 + sh, y: 670, s: 1 + .02 * Math.sin(t * 4) } : { o: 0 });
      arc.setAttribute('stroke-dashoffset', (2011 * clamp(t / tQ)).toFixed(1));
      T(ring, pre ? { x: 190, y: 520, r: 0 } : { o: 0 });
      num.textContent = String(Math.max(1, 3 - Math.floor(t / (tQ / 3))));
      const nk = ((t % (tQ / 3)) / (tQ / 3)); T(num, pre ? { x: 440, y: 1250 - 30, s: 1.3 - .3 * eo(clamp(nk * 3)), o: 1 } : { o: 0 });
      shards.forEach(p => { if (pre || t > tQ + 1.4) return T(p.e, { o: 0 }); const q = t - tQ;
        T(p.e, { x: 260 + p.vx * q, y: 590 + p.vy * q + 1400 * q * q, r: p.vr * q, s: 1, o: 1 - P(q, .8, 1.4), blur: q * 6 }); });
      const ak = spring(P(t, tQ + .35, tQ + .9)), mk2 = spring(P(t, tQ + .6, tQ + 1.1)), aOut = eo(P(t, T_END_SCENE - .2, T_END_SCENE + .1));
      T(ans, t < tQ + .35 ? { o: 0 } : { x: 540 - ans.offsetWidth / 2, y: 760, s: Math.min(1.05, ak), o: clamp(ak * 3) * (1 - aOut) });
      T(mean, t < tQ + .6 ? { o: 0 } : { x: 540 - mean.offsetWidth / 2, y: 900, s: Math.min(1.05, mk2) * (1 + .04 * Math.sin(t * 5)), r: -3, o: clamp(mk2 * 3) * (1 - aOut) });
    });
    mood = t => t < tQ - 1 ? 'worry' : t < tQ + .9 ? 'shock' : 'sad';
    return tQ;
  };

  // "Will he write it right?": the kanji is brushed stroke by stroke… one stroke comes out of order – red, shake, ✕.
  SC.stroke_fail = () => {
    const n = D.strokes.length, wrong = n >= 5 ? n - 3 : n - 2, slot = Math.min(.55, 3.0 / (wrong + 1));
    const G = new Glyph([D.strokes.map((_, i) => i)]);
    const tBad = .0 + slot * wrong + .05, tQ = tBad + slot * .8;
    for (let i = 0; i < wrong; i++) ev(i * slot + .02, 'brush', { dur: +(slot * .8).toFixed(3) });
    ev(tBad, 'brush', { dur: +(slot * .7).toFixed(3) }); hit(tQ, 1, 820); ev(tQ, 'hitsmall');
    const cross = mk(`<div style="font:900 520px 'Inter Display';color:${RED};line-height:1">✕</div>`); cross.dataset.z = 30;
    const lab = mk('WRONG STROKE ORDER', 'pill', CAM, `font:900 52px 'Inter Display';padding:16px 36px;background:${RED};color:#fff;box-shadow:0 18px 40px rgba(232,32,42,.35)`);
    const paperCard = mk(`<div style="width:760px;height:760px;border-radius:70px;background:#fff;box-shadow:0 40px 90px rgba(20,30,60,.26)"></div>`); paperCard.dataset.z = 5;
    CAM.appendChild(G.svg);
    add(t => {
      for (let j = 0; j < n; j++) {
        let p = 0;
        if (j < wrong) p = clamp((t - j * slot + slot * .35) / (slot * .8));   // stroke 0 is already a third done on frame 0
        else if (j === wrong + 1) p = clamp((t - tBad) / (slot * .7)) * .85;   // the WRONG one: the next stroke first
        G.progress(0, j, p);
      }
      const bad = t >= tQ, shake = bad ? Math.sin(t * 55) * 14 * Math.exp(-(t - tQ) * 3) : 0, out = eo(P(t, T_END_SCENE - .2, T_END_SCENE + .1));
      G.color(bad ? RED : INK);
      T(paperCard, { x: 160 + shake, y: 470, o: 1 - out, s: 1 + .01 * Math.sin(t * 3) });
      G.place(0, { cx: 540 + shake, cy: 850, size: 680, whole: 1, o: 1 - out });
      G.show(1 - out);
      const ck = spring(P(t, tQ, tQ + .45)); T(cross, bad ? { x: 540 - 180, y: 590, s: ck, r: -8, o: clamp(ck * 2) * .9 * (1 - out) } : { o: 0 });
      const lk = spring(P(t, tQ + .25, tQ + .7)); T(lab, t < tQ + .25 ? { o: 0 } : { x: 540 - lab.offsetWidth / 2, y: 1080 - 340, s: Math.min(1.04, lk), r: -2, o: clamp(lk * 3) * (1 - out) });
    });
    mood = t => t < tQ ? (t < tBad ? 'calm' : 'worry') : t < tQ + 1.2 ? 'shock' : 'sad';
    return tQ;
  };

  // "50 kanji on Monday – how many on Friday?": a wall of kanji tiles crumbles day by day, the counter falls.
  SC.forget = () => {
    const days = ['MON', 'TUE', 'WED', 'THU', 'FRI'], left = [50, 36, 27, 19, 12], per = .72, tQ = per * 4 + .3;
    const glyphs = (D.tiles && D.tiles.length ? D.tiles : [D.kanji]);
    const tiles = Array.from({ length: 20 }, (_, i) => { const e = mk(`<div class="jp" style="width:118px;height:118px;border-radius:24px;background:#fff;box-shadow:0 10px 22px rgba(0,0,0,.12);font-size:78px;line-height:118px;text-align:center;color:${i % 6 ? INK : RED}">${glyphs[i % glyphs.length]}</div>`);
      e.dataset.z = 20; return { e, x: 215 + (i % 5) * 130, y: 440 + (i / 5 | 0) * 126, die: i % 5 === 0 ? 99 : 1 + ((i * 7) % 4), r: (rnd() - .5) * 60 }; });
    days.forEach((_, d) => { if (d) { ev(d * per, 'whoosh', { dir: d % 2 ? 1 : -1 }); ev(d * per + .05, 'tick'); } });
    hit(tQ, .9, 1300); ev(tQ, 'stamp');
    add(t => {
      const d = clamp(Math.floor(t / per), 0, 4), out = eo(P(t, T_END_SCENE - .2, T_END_SCENE + .1));
      tiles.forEach(o => { const td = o.die * per; if (t < td) return T(o.e, { x: o.x, y: o.y + Math.sin(t * 2 + o.x) * 4, o: 1 - out, s: .98 });
        const q = t - td; T(o.e, { x: o.x, y: o.y + 900 * q * q, r: o.r * q * 2, s: .98 - q * .2, blur: q * 8, o: (1 - P(q, .3, .9)) * (1 - out) }); });
    });
    // the counter big under the wall
    const big = new Slam('MON · 50 LEFT', { y: 995, size: 74, maxW: 600 });
    add(t => { const d = clamp(Math.floor(t / per), 0, 4); big.e.firstChild.innerHTML = `${days[d]} · <span${t >= tQ ? ' class="red"' : ''}>${left[d]}</span> LEFT`; big.update(t, 0, T_END_SCENE - .1, { inn: 'slam', out: 'up', pulse: t >= tQ ? .05 : 0 }); });
    mood = t => t < per * 2 ? 'calm' : t < tQ ? 'worry' : 'sad';
    return tQ;
  };

  // "2 pieces. 1 kanji. Guess?": the parts orbit with a "?", then fly together – the kanji slams in with its meaning.
  SC.assemble = () => {
    const parts = D.parts.slice(0, 3), tQ = 3.0;
    const pc = parts.map((p, i) => { const e = mk(`<div class="jp" style="width:230px;height:230px;border-radius:46px;background:#fff;box-shadow:0 24px 50px rgba(20,30,60,.22);font-size:160px;line-height:230px;text-align:center;color:${i ? INK : RED}">${p.glyph}</div>`); e.dataset.z = 20; return e; });
    const qm = mk(`<div style="font:900 300px 'Inter Display';color:rgba(18,18,20,.12);line-height:1">?</div>`); qm.dataset.z = 10;
    const full = mk(`<div class="jp" style="font-size:440px;line-height:1;color:${INK}">${D.kanji}</div>`); full.dataset.z = 22;
    const mean = mk(D.meaning.toUpperCase(), 'pill', CAM, `font:900 62px 'Inter Display';padding:14px 36px;background:${RED};color:#fff`);
    [.9, 1.8, 2.6].forEach(tk => ev(tk, 'tick')); ev(tQ - .35, 'whoosh', { dir: 1 }); hit(tQ, 1, 860); ev(tQ, 'stamp');
    add(t => {
      const out = eo(P(t, T_END_SCENE - .2, T_END_SCENE + .1)), j = eio(P(t, tQ - .35, tQ));
      T(qm, t < tQ ? { x: 540 - 90, y: 640, s: 1 + .06 * Math.sin(t * 5), o: 1 } : { o: 0 });
      pc.forEach((e, i) => { const a = i / pc.length * 6.283 + t * 1.3, R = 280 * (1 - j);
        T(e, t < tQ + .05 ? { x: 425 + Math.cos(a) * R, y: 700 + Math.sin(a) * R * .8, r: Math.sin(t * 2 + i) * 12 * (1 - j), s: 1 - .3 * j, o: 1 } : { o: 0 }); });
      const fk = P(t, tQ, tQ + .22); T(full, t < tQ ? { o: 0 } : { x: 540 - full.offsetWidth / 2, y: 610, s: lerp(1.6, 1, ex(fk)) * (1 + .02 * Math.sin(t * 4)), o: clamp(fk * 4) * (1 - out) });
      const mk2 = spring(P(t, tQ + .35, tQ + .85)); T(mean, t < tQ + .35 ? { o: 0 } : { x: 540 - mean.offsetWidth / 2, y: 1100, s: Math.min(1.05, mk2), r: -3, o: clamp(mk2 * 3) * (1 - out) });
    });
    mood = t => t < tQ ? 'worry' : 'happy';
    return tQ;
  };

  // ------------------------------------------------------------ timeline
  var T_END_SCENE = 0;   // set below; the scene closures read it at draw time
  say(.05, hookBeat.id);
  const tQ = (SC[scene] || SC.countdown)();
  let t = Math.max(tQ + 1.1, .05 + VO(hookBeat.id) + .35);
  const tHookEnd = t;
  question(hookBeat.screen || '', 0, tQ + .9);
  // problem / reason: voice C + a short line low on the screen; the scene and the character stay on screen
  const BEAT_T = [];
  rest.forEach((b, i) => { const t0 = t, t1 = t0 + Math.max(1.3, VO(b.id) + .3); say(t0, b.id); BEAT_T.push(t0); lowLine(b.screen || (D.lines || {})[b.id], t0, t1, b.kind === 'reason');
    ev(t0, 'whoosh', { dir: i % 2 ? 1 : -1 }); if (b.kind === 'reason') hit(t0 + .05, .4, 1150); t = t1 + .1; });
  T_END_SCENE = t;
  const hops = [tQ, ...BEAT_T];   // the character reacts to every beat (a hop) and leans while voice C talks
  add(tt => { let jump = 0; hops.forEach(h => { if (tt >= h && tt < h + .4) jump = Math.max(jump, Math.sin(P(tt, h, h + .4) * Math.PI) * 40); });
    kid.update(tt, tt >= tHookEnd && mood(tt) === 'sad' && BEAT_T.length > 1 && tt >= BEAT_T[BEAT_T.length - 1] ? 'worry' : mood(tt), { o: 1 - eo(P(tt, T_END_SCENE - .2, T_END_SCENE + .1)), jump, dx: Math.sin(tt * 1.4) * 8 }); });

  // ------------------------------------------------------------ PAYOFF: the real app answers the question (on the drop)
  const tS = t + .1; whip(tS, 1); ev(tS + .05, 'swish');
  const MAXR = 2.5, anchors = [[tS, 0]]; let tv = tS + .4;
  const sayAt = sol.map(b => { let a = tv;
    if (b.at) { const m = clipMoment('app', b.at, -1); if (m >= 0) { const [pa, pm] = anchors[anchors.length - 1]; if (m > pm) { a = Math.max(a, pa + (m - pm) / MAXR); anchors.push([a + .15, m]); } } }
    say(a, b.id); tv = a + VO(b.id) + .25; return a; });
  const synced = anchors.length > 1, voiceEnd = tv, cd = clipDur('app') || 4, [la, lm] = anchors[anchors.length - 1];
  const want = Math.max(voiceEnd - tS + .4, 2.5), rate = !synced && cd > want * 1.15 ? Math.min(2.2, cd / want) : 1;
  const clipAt = synced ? (tt => { if (tt <= tS) return 0; for (let k = 1; k < anchors.length; k++) { const [a0, m0] = anchors[k - 1], [a1, m1] = anchors[k]; if (tt <= a1) return m0 + (m1 - m0) * (tt - a0) / Math.max(.01, a1 - a0); } return lm + (tt - la); }) : null;
  const tEndClip = synced ? la + Math.max(0, cd - lm) : tS + cd / rate;
  const tEnd0 = Math.max(voiceEnd + .2, Math.min(tEndClip + .35, voiceEnd + 1.0));   // the payoff stays short (~20%)
  if (synced) ev(la, 'clip', { name: 'app', from: lm, gain: .9 });
  const AS = .80, ATOP = 422, AY = ATOP + 960 * AS - 960;
  appScreen('app', tS, tEnd0, { rate, clipAt, place: tt => { const k = spring(P(tt, tS - .05, tS + .55)), out = eo(P(tt, tEnd0 - .1, tEnd0 + .2));
    return { x: 0, y: AY + (1 - Math.min(1, k)) * 1300 + out * 80 + 26 * eio(P(tt, tEndClip - .2, tEnd0)), s: AS, r: (1 - Math.min(1, k)) * 4, o: clamp(k * 4) * (1 - out) }; } });
  sol.forEach((b, i) => { const a = sayAt[i], z = i + 1 < sol.length ? sayAt[i + 1] - .05 : tEnd0 - .45;
    const line = String(b.screen || '').split('/').map(x => x.trim()).filter(Boolean).join(' '); if (!line) return;
    if (line.replace(/\*/g, '').length <= 26) { slam(md(line), a, z, { y: 328, size: 50, maxW: 640, sound: 'none' }, { inn: 'slam', out: 'fade' }); return; }
    const words = line.split(' '); let best = 1, diff = 1e9;
    for (let k = 1; k < words.length; k++) { const dd = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (dd < diff) { diff = dd; best = k; } }
    let rA = words.slice(0, best).join(' '), rB = words.slice(best).join(' '); if ((rA.match(/\*/g) || []).length % 2) { rA += '*'; rB = '*' + rB; }
    [rA, rB].forEach((r, n) => slam(md(r), a + n * .08, z, { y: 312 + n * 40, size: 38, maxW: 640, sound: 'none' }, { inn: 'slam', out: 'fade' })); });
  const tFinal = endSegment(tEnd0);
  return { dur: tFinal, drop: tS, cam: tt => ({ s: tt < tS ? 1 + .09 * eio(P(tt, tQ + .6, tS)) + .012 * Math.sin(tt * 1.3) : 1, r: tt < tS ? .6 * Math.sin(tt * .9) : 0 }) };
};
