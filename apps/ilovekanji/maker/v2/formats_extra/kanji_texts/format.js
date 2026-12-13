// kanji_texts – a texting story: a kanji texts you. Dark chat screen, typing dots, bubbles popping in, the chat scrolls,
// the answer arrives as a big kanji "photo" with the native word. Hook caption sits on top the whole time.
FORMATS["kanji_texts"] = () => {
  const N = "kanji_texts", X = D.extra || {}, V = X.vars || {};
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');
  const BLUE = '#0a84ff', GRAY = '#2c2c2e', BG = '#000';
  mk('', '', CAM, `width:1080px;height:1920px;background:radial-gradient(ellipse at 50% 0%,#1c1c24,${BG} 60%)`);

  // header: avatar + contact name + status (online / typing…)
  const head = mk(`<div style="display:flex;align-items:center;gap:22px">
      <div style="width:96px;height:96px;border-radius:50%;background:linear-gradient(140deg,#ff5f6d,#ffc371);display:flex;align-items:center;justify-content:center;font:900 52px 'Inter Display';color:#fff">${X.contact === '-A' ? 'A' : '?'}</div>
      <div><div style="font:800 46px 'Inter Display';color:#fff;letter-spacing:-.01em">${X.contact || 'Unknown'}</div><div class="st" style="font:600 32px 'Inter Display';color:#8e8e93">online</div></div></div>`,
    '', CAM, 'width:780px');
  const status = head.querySelector('.st');
  add(t => T(head, { x: 190, y: 250, o: 1 }));
  const line = mk('', '', CAM, 'width:1080px;height:2px;background:#2a2a2e'); add(t => T(line, { x: 0, y: 380, o: 1 }));

  // the chat: a clipped window, rows stacked in normal layout, scrolled so the newest row stays visible
  const win = mk('', '', CAM, 'width:740px;height:930px;overflow:hidden');
  add(t => T(win, { x: 170, y: 470, o: 1 }));
  const inner = document.createElement('div'); inner.style.cssText = 'position:absolute;left:0;top:0;width:740px;display:flex;flex-direction:column;gap:20px;padding-top:10px';
  win.appendChild(inner);
  const rows = [];
  const bubble = (m) => {
    const me = m.from === 'me', r = document.createElement('div');
    r.style.cssText = `display:flex;justify-content:${me ? 'flex-end' : 'flex-start'};transform-origin:${me ? 'right' : 'left'} bottom`;
    if (m.kanji) r.innerHTML = `<div style="background:#f2efe6;border-radius:38px;padding:26px 46px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.5)">
        <div class="jp" style="font-size:250px;line-height:1.05;color:#16161c">${V.K}</div>
        <div style="font:900 50px 'Inter Display';color:#e8202a;letter-spacing:.02em">${String(V.M || '').toUpperCase()}</div>
        <div style="font:700 32px 'Inter Display';color:#555;margin-top:4px"><span class="jp">${V.W}</span> · <span class="jp">${V.WR}</span> · ${V.WM}</div></div>`;
    else r.innerHTML = `<div style="max-width:620px;background:${me ? BLUE : GRAY};color:#fff;font:600 56px 'Inter Display';line-height:1.16;padding:24px 36px;border-radius:40px;border-${me ? 'bottom-right' : 'bottom-left'}-radius:10px">${m.text}</div>`;
    inner.appendChild(r); return r;
  };
  const dots = document.createElement('div');
  dots.innerHTML = `<div style="display:inline-flex;gap:12px;background:${GRAY};padding:26px 30px;border-radius:40px;border-bottom-left-radius:10px">${[0, 1, 2].map(i => `<span class="d" style="width:20px;height:20px;border-radius:50%;background:#8e8e93;display:inline-block"></span>`).join('')}</div>`;
  dots.style.display = 'none'; inner.appendChild(dots);

  // timeline: the first message is already there on frame 1; "them" types before each message
  const h0 = .05; say(h0, N + '_1');
  let t = .05, tTypeFrom = [];
  (X.messages || []).forEach((m, i) => {
    const r = bubble(m), len = m.kanji ? 30 : (m.text || '').length;
    if (i === 0) { rows.push({ r, t: 0, me: m.from === 'me' }); t = .9; return; }
    if (m.from !== 'me') { tTypeFrom.push([t, t + (m.kanji ? 1.0 : .5)]); t += m.kanji ? 1.0 : .5; }
    else t += .15;
    rows.push({ r, t, me: m.from === 'me', kanji: !!m.kanji });
    ev(t, m.from === 'me' ? 'swish' : 'blip');
    if (m.kanji) { ev(t + .15, 'native'); hit(t, .7, 900); window.__drop = t; }
    t += m.kanji ? Math.max(1.8, D.native_dur + .6) : clamp(.45 + .03 * len, .6, 1.4);
  });
  inner.appendChild(dots);
  const tEnd0 = t + .4;

  add(tt => {
    let shown = 0;
    rows.forEach(o => { const k = tt >= o.t ? spring(P(tt, o.t, o.t + .35)) : 0; o.r.style.display = tt >= o.t ? 'flex' : 'none';
      o.r.style.transform = `scale(${(o.t === 0 ? 1 : Math.min(1.04, k)).toFixed(3)})`; o.r.style.opacity = o.t === 0 ? 1 : clamp(k * 3); if (tt >= o.t) shown++; });
    const typing = tTypeFrom.some(([a, b]) => tt >= a && tt < b);
    dots.style.display = typing ? 'flex' : 'none';
    dots.querySelectorAll('.d').forEach((d, i) => d.style.transform = `translateY(${(-10 * Math.max(0, Math.sin(tt * 9 - i * .9))).toFixed(1)}px)`);
    status.textContent = typing ? 'typing…' : 'online'; status.style.color = typing ? BLUE : '#8e8e93';
    // scroll: keep the newest row (or the typing dots) inside the window, eased
    const H = inner.scrollHeight, target = Math.max(0, H - 930);
    inner._y = inner._y === undefined ? target : lerp(inner._y, target, .35);
    inner.style.transform = `translateY(${-inner._y.toFixed(1)}px)`;
  });

  // hook caption on top of the chat for the first seconds (frame 1), then a small "POV" tag remains
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: 'POV: A KANJI', at: '' }]);
  hs.forEach((h, i) => {
    const a = h.at ? wordTime(N + '_1', h.at, h0) : 0, b = i < hs.length - 1 ? (hs[i + 1].at ? wordTime(N + '_1', hs[i + 1].at, h0) : 0) - .03 : 3.2;
    const s = new Slam(fillV(h.text).toUpperCase().replace(/\*([^*]+)\*/g, '<span style="color:#ffd60a">$1</span>'), { y: 1250, size: 104, maxW: 640, color: '#fff' });
    s.e.style.webkitTextStroke = '12px #000'; s.e.style.paintOrder = 'stroke fill';
    add(tt => s.update(tt, a, b, { inn: 'slam', out: 'drop' }));
  });

  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: window.__drop || 1, cam: tt => ({ s: 1, r: 0 }) };
};
