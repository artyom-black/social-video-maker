// was_a_picture: on old washi paper an ink drawing (what the kanji pictured 3,000 years ago) draws itself from frame 1,
// "Guess the kanji", then the drawing fades to a ghost while the real kanji is brushed over it stroke by stroke,
// a red seal stamps the meaning + native audio, and both end side by side: picture → kanji. Own look: warm paper, sumi ink, vermilion seal.
FORMATS["was_a_picture"] = () => {
  const N = "was_a_picture", h0 = .05;
  // ---- the drawings (1024 box, same space as the kanji strokes); only real pictographs
  const C0 = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const E0 = (x, y, rx, ry) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
  const DROP = (x, y) => `M${x} ${y - 55} C${x + 42} ${y}, ${x + 42} ${y + 45}, ${x} ${y + 45} C${x - 42} ${y + 45}, ${x - 42} ${y}, ${x} ${y - 55} Z`;
  const RAYS = (x, y, r0, r1, n) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + .39; return `M${(x + Math.cos(a) * r0).toFixed(0)} ${(y + Math.sin(a) * r0).toFixed(0)} L${(x + Math.cos(a) * r1).toFixed(0)} ${(y + Math.sin(a) * r1).toFixed(0)}`; });
  const PICS = {
    "山": ["M110 860 L914 860", "M150 860 L330 470 L430 640 L520 220 L620 640 L720 460 L874 860"],
    "川": ["M320 140 C250 330, 400 520, 300 720 S330 880, 300 900", "M520 120 C450 330, 600 540, 500 740 S540 880, 510 910", "M720 140 C650 340, 800 530, 700 730 S730 880, 710 900"],
    "木": ["M512 140 L512 900", "M512 380 L320 190", "M512 380 L704 190", "M512 720 L320 900", "M512 720 L704 900"],
    "日": [C0(512, 520, 270), C0(512, 520, 34), ...RAYS(512, 520, 330, 430, 8)],
    "月": ["M650 120 C270 230, 270 810, 650 920 C470 770, 470 270, 650 120 Z", "M470 470 L560 470"],
    "火": ["M512 120 C610 300, 770 420, 740 650 C715 850, 600 920, 512 920 C420 920, 305 850, 285 650 C260 420, 420 330, 512 120 Z",
           "M512 480 C570 580, 610 680, 560 800 C535 850, 490 850, 465 800 C420 700, 470 600, 512 480 Z", "M240 340 L200 250", "M784 340 L824 250"],
    "水": ["M512 120 C470 330, 580 520, 500 720 C470 800, 520 880, 512 910", DROP(320, 380), DROP(290, 650), DROP(704, 380), DROP(734, 650)],
    "人": [C0(560, 210, 70), "M545 285 C520 420, 500 520, 470 600", "M470 600 L330 900", "M470 600 L640 900", "M530 370 L690 520"],
    "口": ["M200 512 C330 300, 694 300, 824 512 C694 724, 330 724, 200 512 Z", "M270 512 C400 570, 624 570, 754 512"],
    "雨": ["M190 380 C160 270, 300 210, 370 260 C420 160, 600 160, 640 250 C720 200, 860 260, 830 380 Z",
           ...[300, 450, 600, 750].flatMap((x, i) => [`M${x} ${470 + (i % 2) * 40} L${x - 22} ${570 + (i % 2) * 40}`, `M${x - 40} ${690 + (i % 2) * 40} L${x - 62} ${790 + (i % 2) * 40}`])],
    "子": [C0(512, 260, 120), "M240 500 C380 440, 644 440, 784 500", "M512 380 C520 560, 570 720, 470 910"],
    "車": ["M512 110 L512 914", E0(512, 210, 230, 60), E0(512, 814, 230, 60), "M370 400 L654 400 L654 630 L370 630 Z"],
    "目": ["M150 520 C330 300, 694 300, 874 520 C694 740, 330 740, 150 520 Z", C0(512, 520, 130), C0(512, 520, 42)],
    "田": ["M200 200 L824 200 L824 824 L200 824 Z", "M512 200 L512 824", "M200 512 L824 512"],
    "手": ["M430 920 L430 700", "M600 920 L600 700", "M430 700 C370 600, 370 520, 410 470 L630 470 C670 520, 670 600, 600 700",
           "M395 570 L220 420", "M430 470 L370 190", "M505 470 L505 140", "M575 470 L640 170", "M635 500 L760 280"],
    "魚": ["M512 130 C320 260, 320 560, 512 680 C704 560, 704 260, 512 130 Z", "M512 680 L380 890 L512 835 L644 890 Z", C0(465, 250, 22),
           "M420 330 C480 370, 544 370, 604 330", "M450 450 L512 500 L574 450", "M450 550 L512 600 L574 550"],
    "鳥": [C0(330, 300, 80), "M255 285 L165 320 L258 335", C0(318, 288, 12), "M385 360 C420 450, 420 560, 520 620 C620 680, 760 660, 880 600",
           "M355 380 C300 520, 380 680, 520 700", "M820 615 L900 725", "M770 645 L830 765", "M480 700 L460 880", "M560 700 L560 880", "M420 880 L500 880", "M520 880 L600 880"],
    "牛": ["M380 380 C380 650, 440 860, 512 880 C584 860, 644 650, 644 380 Z", "M380 400 C300 360, 230 260, 250 150", "M644 400 C724 360, 794 260, 774 150",
           "M380 440 L250 480", "M644 440 L774 480", C0(450, 520, 20), C0(574, 520, 20), C0(475, 785, 16), C0(549, 785, 16)],
    "心": ["M512 860 C300 700, 180 550, 230 380 C280 230, 450 230, 512 360 C574 230, 744 230, 794 380 C844 550, 724 700, 512 860 Z",
           "M450 300 L420 160", "M565 300 L600 150", "M512 360 L512 540"],
    "耳": ["M560 140 C800 140, 860 420, 760 560 C680 670, 640 700, 620 820 C600 900, 470 910, 450 820", "M560 260 C700 260, 720 430, 640 500 C590 540, 560 560, 570 640"],
    "馬": ["M330 260 C400 300, 430 380, 470 430 L800 430", "M470 430 C440 500, 450 560, 470 600 L800 600", "M800 430 C850 460, 850 570, 800 600",
           "M330 260 C290 300, 230 340, 180 410 C200 440, 220 445, 245 430 C290 400, 340 365, 385 340", "M330 262 L315 195", "M360 240 L330 170", "M400 280 L380 200", "M440 330 L430 250", "M840 470 C900 520, 900 640, 880 720",
           "M500 600 L490 860", "M570 600 L570 860", "M720 600 L720 860", "M790 600 L800 860"],
    "米": ["M512 140 L512 900", "M180 512 L844 512", E0(360, 330, 40, 62), E0(664, 330, 40, 62), E0(360, 700, 40, 62), E0(664, 700, 40, 62)],
  };
  const pic = PICS[D.kanji] || PICS["山"];
  const CX = 540, CY = 770, SZ = 700;
  // ---- old paper (bigger than the frame so camera moves never show an edge); fades to white before the ending
  const paper = mk('', '', CAM, `width:1560px;height:2600px;background:
    radial-gradient(ellipse 60% 45% at 50% 42%, rgba(255,250,240,.55), rgba(255,250,240,0) 70%),
    repeating-linear-gradient(97deg, rgba(150,120,80,.035) 0 2px, transparent 2px 9px),
    repeating-linear-gradient(8deg, rgba(150,120,80,.03) 0 1px, transparent 1px 13px), #efe4d1`);
  // ---- the drawing (SVG, ink line, slightly rough edges)
  const pw = document.createElement('div'); pw.style.cssText = 'position:absolute;left:0;top:0;width:1024px;height:1024px;transform-origin:0 0'; CAM.appendChild(pw);
  pw.innerHTML = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" style="overflow:visible"><defs><filter id="wapRough" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="10"/></filter></defs>
    <g filter="url(#wapRough)" fill="none" stroke="#2a221c" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">${pic.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
  const paths = [...pw.querySelectorAll('path')], lens = paths.map(p => p.getTotalLength());
  const totL = lens.reduce((a, b) => a + b, 0);
  paths.forEach((p, i) => { p.style.strokeDasharray = `${lens[i] + 2} ${lens[i] + 2}`; p.style.strokeDashoffset = lens[i] + 2; });
  // ---- the kanji (brush ink, same look as the drawing formats)
  const G = new Glyph([D.strokes.map((_, i) => i)]), nS = D.strokes.length;
  // ---- timeline
  say(h0, N + "_1");
  const tP0 = .1, tP1 = h0 + Math.max(2.2, VO(N + "_1") * .85);                       // the picture draws itself while the hook is spoken
  for (let k = 0; k < paths.length; k++) ev(tP0 + (tP1 - tP0) * k / paths.length, 'stroke');
  const tQ = h0 + Q(VO(N + "_1") + .35);
  screenHook(N + "_1", h0, [{ t: h0, html: '3,000 YEARS AGO' }, { t: wordTime(N + "_1", 'this', h0), html: 'THIS WAS A <span class="red">PICTURE</span>' },
    { t: wordTime(N + "_1", 'guess', h0), html: 'GUESS THE <span class="red">KANJI</span>' }], { size: 96, y: 1270, last: { sound: 'hitsmall' } }, tQ + .5);
  const t2 = tQ + .55; say(t2, N + "_2");   const tM = Math.max(t2 + .6, wordTime(N + "_2", 'became', t2));
  const dK = Math.min(1.6, Math.max(.8, nS * .13));
  zoomCut(tM); ev(tM, 'riser', { dur: +dK.toFixed(3) });
  for (let j = 0; j < nS; j++) ev(tM + dK * j / nS, 'brush', { dur: +(dK / nS).toFixed(3) });
  const tK = tM + dK; hit(tK, 1, CY); ev(tK, 'stamp');
  captions(N + "_2", t2, { y: 1330, size: 52, hide: [[tK, 99]] });
  const t3 = Math.max(tK + .05, t2 + VO(N + "_2") + .1); say(t3, N + "_3");
  const tN = t3 + VO(N + "_3") + .15; ev(tN, 'native');
  const seal = mk(D.meaning.toUpperCase(), 'pill', CAM, `font:900 88px 'Inter Display';letter-spacing:.02em;padding:14px 40px;border-radius:22px;background:${RED};color:#fff;box-shadow:0 18px 40px rgba(232,32,42,.28)`);
  const tPair = tN + D.native_dur + .4; zoomCut(tPair); say(tPair + .1, N + "_4"); captions(N + "_4", tPair + .1, { y: 1335, size: 48 });
  const arrow = new Slam('→', { y: 760, size: 150, color: RED });
  const wp = mk(`<span class="jp">${D.word.jp}</span>&nbsp;<span class="jp" style="color:${RED}">${D.word.reading}</span>&nbsp; <span style="color:#7c746a">${D.word.meaning}</span>`, 'pill', CAM, 'font-size:44px;padding:14px 34px;background:#fffaf2;color:#121214;box-shadow:0 14px 34px rgba(60,40,20,.14)');
  const cmt = mk('💬 Which one next?', 'pill', CAM, 'font-size:44px;padding:16px 38px;background:#121214;color:#fff;box-shadow:0 14px 34px rgba(0,0,0,.2)');
  ev(tPair + .5, 'pop'); ev(tPair + .9, 'pop');
  const tEnd0 = tPair + .1 + Q(VO(N + "_4") + .45);
  tag(`${D.level} · PICTURE → KANJI`, .1, tEnd0 - .1);
  add(t => {
    const out = eo(P(t, tEnd0 - .1, tEnd0 + .25));
    T(paper, { x: -240, y: -340, o: t > tEnd0 + .3 ? 0 : 1 - out });
    if (t > tEnd0 + .3) { pw.style.visibility = 'hidden'; G.show(0); [seal, wp, cmt].forEach(e => T(e, { o: 0 })); arrow.update(t, 0, 0); return; }
    pw.style.visibility = 'visible';
    // the picture draws itself, path after path (by length), then breathes while viewers guess
    const drawn = eo(P(t, tP0, tP1)) * totL; let acc = 0;
    paths.forEach((p, i) => { const k = clamp((drawn - acc) / lens[i]); acc += lens[i]; p.style.strokeDashoffset = ((lens[i] + 2) * (1 - k)).toFixed(1); });
    const pair = eio(P(t, tPair, tPair + .7));
    const breathe = t > tP1 && t < tM ? .018 * Math.sin((t - tP1) * 6) : 0;
    const ghost = t < tM ? 1 : lerp(1, .16, eo(P(t, tM, tM + dK * .6)));
    const pS = lerp(SZ * (1 + .05 * P(t, 0, tM) + breathe), 340, pair) / 1024, pX = lerp(CX, 310, pair), pY = lerp(CY, 740, pair);
    pw.style.transform = `translate(${(pX - 512 * pS).toFixed(1)}px,${(pY - 512 * pS).toFixed(1)}px) scale(${pS.toFixed(4)})`;
    pw.style.opacity = (lerp(ghost, 1, pair) * (1 - out)).toFixed(3);
    // the kanji is brushed over the fading picture, then turns red and moves to the right of it
    for (let j = 0; j < nS; j++) G.progress(0, j, clamp((t - tM - dK * j / nS) / (dK / nS)));
    G.show(t < tM ? 0 : 1 - out); G.color(t >= tK + .5 ? RED : INK);
    const beat = t > tK ? .04 * Math.exp(-(((t - tK) % B) / B) * 5) : 0;
    G.place(0, { cx: lerp(CX, 770, pair), cy: lerp(CY, 740, pair), size: lerp(SZ * (1 + .05 * P(t, tM, tPair)), 340, pair) * (1 + beat), whole: 1 });
    // red seal with the meaning, stamped on
    const sk = P(t, tK, tK + .22), sOn = t >= tK && t < tPair + .2;
    T(seal, { x: 540 - seal.offsetWidth / 2, y: 1190, s: sOn ? lerp(2.4, 1, sk * sk) * (1 + .06 * Math.sin(Math.PI * P(t, tK + .22, tK + .42))) : 1, r: lerp(-18, -5, sk),
      o: sOn ? clamp(sk * 6) * (1 - P(t, tPair, tPair + .2)) : 0 });
    arrow.update(t, tPair + .35, tEnd0 - .1, { inn: 'pop', out: 'zoom' });
    const wk = spring(P(t, tPair + .5, tPair + 1.05)), fit = Math.min(1, 740 / Math.max(1, wp.offsetWidth));
    T(wp, { x: 540 - wp.offsetWidth / 2, y: 1010, s: wk * fit, o: t < tPair + .5 ? 0 : clamp(wk * 2) * (1 - out) });
    const ck = spring(P(t, tPair + .9, tPair + 1.45));
    T(cmt, { x: 540 - cmt.offsetWidth / 2, y: 1140, s: ck, r: (1 - Math.min(1, ck)) * -6, o: t < tPair + .9 ? 0 : clamp(ck * 2) * (1 - out) });
  });
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tK, cam: t => ({ s: 1 + .012 * Math.sin(t * .5), r: t < tEnd0 ? .3 * Math.sin(t * .4) : .8 * Math.sin(t * .6) }) };
};
