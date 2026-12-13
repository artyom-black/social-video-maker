// kanji_kitchen – cooking show (food niche: finished dish first, then rewind and cook it). Plated kanji glowing → ◀◀ REWIND →
// tiled kitchen, recipe card, both parts drop into a bubbling pot, spoon stirs, timer DING, the kanji jumps onto the plate.
FORMATS["kanji_kitchen"] = () => {
  const N = "kanji_kitchen", V = (D.extra || {}).vars || {}, DARK = '#2a1a12', GOLD = '#ffc93c';
  const fillV = s => String(s || '').replace(/\{(K|A|B|M|AM|BM|W|WR|WM|L)\}/g, (_, k) => V[k] ?? '');
  // kitchen: cream tiles + wooden counter
  mk('', '', CAM, `width:1080px;height:1920px;background:
     linear-gradient(180deg,rgba(255,240,215,0) 60%,rgba(120,60,20,.25)),
     repeating-linear-gradient(0deg,#f3e3c8 0 118px,#d9c19c 118px 124px),
     repeating-linear-gradient(90deg,#f3e3c8 0 118px,#d9c19c 118px 124px);background-blend-mode:multiply`);
  const counter = mk('', '', CAM, 'width:1080px;height:560px;background:linear-gradient(180deg,#b5743f,#8a5229 30%,#6b3d1c);box-shadow:0 -14px 0 #d39255 inset,0 -20px 40px rgba(0,0,0,.35)');
  add(t => T(counter, { x: 0, y: 1360, o: 1 }));
  // stove + pot
  const stove = mk('', '', CAM, 'width:760px;height:70px;border-radius:14px;background:linear-gradient(180deg,#3b3f47,#1e2026)');
  const flames = Array.from({ length: 7 }, (_, i) => mk('', '', CAM, `width:60px;height:90px;border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:radial-gradient(ellipse at 50% 75%,#fff6a0,#ffb300 35%,#ff5a1f 70%,rgba(255,60,0,0) 72%)`));
  const POT_Y = 980, POT_W = 640;
  const pot = mk(`<div style="position:absolute;left:-60px;top:70px;width:90px;height:40px;border-radius:20px;background:#3d4350;border:8px solid ${DARK}"></div>
     <div style="position:absolute;right:-60px;top:70px;width:90px;height:40px;border-radius:20px;background:#3d4350;border:8px solid ${DARK}"></div>
     <div style="position:absolute;inset:0;border-radius:24px 24px 190px 190px;background:linear-gradient(90deg,#6b7383,#c9ced8 40%,#5a6170);border:10px solid ${DARK};box-shadow:0 30px 0 rgba(0,0,0,.25)"></div>`, '', CAM, `width:${POT_W}px;height:330px`);
  const soup = mk('', '', CAM, `width:${POT_W - 40}px;height:90px;border-radius:50%;border:8px solid ${DARK}`);
  const bubbles = Array.from({ length: 14 }, () => ({ e: mk('', '', CAM, `width:${22 + rnd() * 34}px;height:${22 + rnd() * 34}px;border-radius:50%;border:5px solid ${DARK};background:rgba(255,255,255,.6)`), x: rnd(), p: rnd(), v: .7 + rnd() * .8 }));
  const spoon = mk(`<div style="width:44px;height:520px;border-radius:22px;background:linear-gradient(90deg,#a0632e,#e0a060 50%,#8a5229);border:7px solid ${DARK}"></div>
     <div style="position:absolute;left:-38px;top:440px;width:120px;height:150px;border-radius:50%;background:linear-gradient(90deg,#a0632e,#e0a060);border:7px solid ${DARK}"></div>`, '', CAM, 'width:44px;height:590px;transform-origin:50% 100%');
  // plate + steam
  const plate = mk('', '', CAM, `width:760px;height:200px;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,#fff 55%,#e6e9ef 56%,#fff 70%,#cfd5df);border:9px solid ${DARK};box-shadow:0 26px 0 rgba(0,0,0,.25)`);
  const steam = Array.from({ length: 5 }, (_, i) => mk('', '', CAM, `width:46px;height:180px;border-radius:30px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.85),rgba(255,255,255,0));filter:blur(6px)`));
  // the dish (the kanji) – a glossy golden tile
  const KS = 420;
  const dish = mk(`<div class="jp" style="width:${KS}px;height:${KS}px;border-radius:60px;background:linear-gradient(160deg,#ffe27a,#ffb300 55%,#ff8a00);border:10px solid ${DARK};box-shadow:0 0 110px rgba(255,200,40,.75),0 22px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:300px;line-height:1;color:#fff;-webkit-text-stroke:10px ${DARK};paint-order:stroke fill">${V.K}</div>`, '', CAM, `width:${KS}px;height:${KS}px`);
  // ingredients
  const ing = (g, col) => mk(`<div class="jp" style="width:250px;height:250px;border-radius:40px;background:${col};border:9px solid ${DARK};box-shadow:0 16px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:170px;line-height:1;color:#fff;-webkit-text-stroke:8px ${DARK};paint-order:stroke fill">${g}</div>`, '', CAM, 'width:250px;height:250px');
  const ia = ing(V.A, 'linear-gradient(160deg,#36d1dc,#5b86e5)'), ib = ing(V.B, 'linear-gradient(160deg,#a8e063,#56ab2f)');
  // recipe card
  const row = (n, g, m, id) => `<div style="display:flex;align-items:center;gap:16px;margin-top:8px"><span style="color:${RED}">${n} ×</span><span class="jp" style="font-size:66px">${g}</span><span>${String(m).toUpperCase()}</span><span class="ck${id}" style="margin-left:auto;color:#2e9d4a;opacity:0">✔</span></div>`;
  const card = mk(`<div style="font:900 36px 'Inter Display';letter-spacing:.2em;color:#a0632e">RECIPE · ${V.L}</div>${row(1, V.A, V.AM, 'a')}${row(1, V.B, V.BM, 'b')}`, '', CAM,
    `width:620px;padding:22px 34px 26px;font:900 50px "Inter Display";line-height:1.05;color:${DARK};background:#fffaf0;border:7px solid ${DARK};border-radius:28px;box-shadow:0 18px 0 rgba(0,0,0,.25);transform-origin:50% 0`);
  const cka = card.querySelector('.cka'), ckb = card.querySelector('.ckb');
  const timer = mk('⏱ 0:03', 'pill', CAM, `font:900 54px "Inter Display";padding:12px 30px;background:${DARK};color:${GOLD};border:5px solid ${GOLD}`);
  const meal = mk(`<span class="jp" style="font-size:70px">${V.K}</span>&nbsp; = &nbsp;${String(V.M || '').toUpperCase()}<div style="font:800 32px 'Inter Display';margin-top:2px;color:#555;white-space:nowrap"><span class="jp">${V.W}</span> · <span class="jp" style="color:${RED}">${V.WR}</span> · ${V.WM}</div>`,
    'pill', CAM, `font:900 54px "Inter Display";line-height:1.05;white-space:normal;text-align:center;max-width:640px;padding:14px 34px;background:#fff;color:${DARK};border:6px solid ${DARK};border-radius:40px`);
  // REWIND overlay
  const rew = mk(`<div style="font:900 120px 'Inter Display';color:#fff;-webkit-text-stroke:10px #000;paint-order:stroke fill;letter-spacing:.04em">◀◀ REWIND</div>`, '', CAM,
    'width:1080px;height:1920px;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 6px,rgba(0,0,0,0) 6px 14px),rgba(40,60,120,.35)');

  // timeline
  const h0 = .05; say(h0, N + '_1');
  const tRew = Math.max(2.0, VO(N + '_1') + .2), tKit = tRew + .8, tCard = tKit + .2, tA = tKit + 1.1, tB = tA + 1.1,
    tStir = tB + .9, tDing = tStir + 2.2, tPlate = tDing + .6, tN = tPlate + .5;
  ev(tRew - .1, 'whoosh', { dir: -1 }); ev(tRew + .1, 'riser', { dur: .6 }); zoomCut(tKit);
  ev(tCard, 'pop'); ev(tA, 'whoosh', { dir: 1 }); ev(tA + .45, 'drop'); hit(tA + .45, .5, POT_Y); ev(tA + .6, 'tick');
  ev(tB, 'whoosh', { dir: 1 }); ev(tB + .45, 'drop'); hit(tB + .45, .5, POT_Y); ev(tB + .6, 'tick');
  for (let k = 0; k < 6; k++) ev(tStir + k * .35, 'brush');
  for (let k = 0; k < 3; k++) ev(tStir + .2 + k * .7, 'tick');
  ev(tDing, 'correct'); ev(tDing, 'poof'); hit(tDing, .6, POT_Y); ev(tDing + .1, 'drop');
  ev(tPlate, 'stamp'); hit(tPlate, .4, 1300); ev(tN, 'native');
  const tEnd0 = tN + D.native_dur + 1.0;

  add(t => {
    const kit = t >= tKit, hero = t < tRew + .6;
    // stove, flames, pot only in the kitchen
    const ko = kit ? 1 : 0;
    T(stove, { x: 160, y: POT_Y + 330, o: ko });
    flames.forEach((f, i) => T(f, { x: 210 + i * 100, y: POT_Y + 300 - 40 * Math.abs(Math.sin(t * 9 + i * 1.7)), s: .8 + .25 * Math.sin(t * 13 + i), o: ko * (t < tPlate + .3 ? 1 : .5) }));
    const stir = t > tStir && t < tDing, wob = stir ? Math.sin(t * 30) * 6 : 0;
    T(pot, { x: 540 - POT_W / 2 + wob, y: POT_Y, o: ko, s: t > tDing && t < tDing + .25 ? 1.06 : 1 });
    const gold = P(t, tStir, tDing);
    soup.style.background = `radial-gradient(ellipse at 50% 40%,${gold > .5 ? '#ffe27a' : '#9fd3ff'},${gold > .5 ? '#ff9f1c' : '#4a90e2'})`;
    T(soup, { x: 540 - (POT_W - 40) / 2 + wob, y: POT_Y - 30, o: ko });
    bubbles.forEach(b => { const on = kit && t > tA + .4 && t < tPlate + 1.5, sp = stir ? 2.2 : 1, q = ((t * b.v * sp + b.p) % 1);
      T(b.e, { x: 260 + b.x * 520 + wob, y: POT_Y - 20 - q * 260, s: .6 + q * .6, o: on ? (1 - q) : 0 }); });
    const sr = stir ? Math.sin((t - tStir) * 9) * 24 : 8;
    T(spoon, { x: 680 + wob, y: POT_Y - 380, r: sr, o: kit && t < tDing + .2 ? 1 : 0 });
    // recipe card + checks
    const ck = spring(P(t, tCard, tCard + .5)); T(card, { x: 230, y: 470, s: Math.min(1, ck), o: kit && t < tPlate ? clamp(ck * 3) : 0 });
    cka.style.opacity = t > tA + .5 ? 1 : 0; ckb.style.opacity = t > tB + .5 ? 1 : 0;
    // ingredients drop into the pot
    [[ia, tA, 300], [ib, tB, 530]].forEach(([e, t0, x0]) => {
      const q = P(t, t0, t0 + .5);
      if (t < t0 || q >= 1) return T(e, { o: 0 });
      T(e, { x: lerp(x0, 415, q), y: lerp(-260, POT_Y - 120, eio(q)), r: lerp(-30, 200, q), s: lerp(1, .55, q), o: 1 });
    });
    // timer
    const tm = Math.max(0, Math.ceil(3 * (1 - P(t, tStir, tDing))));
    timer.textContent = t >= tDing ? '⏱ DING!' : `⏱ 0:0${tm}`;
    T(timer, { x: 230, y: 780, o: t > tStir - .2 && t < tPlate + .6 ? 1 : 0 });
    // plate: in the hero shot and at the end
    const pIn = hero ? 1 : spring(P(t, tDing, tDing + .5));
    T(plate, { x: 160, y: 1290, o: hero || t > tDing ? 1 : 0, s: Math.min(1, pIn) });
    // the dish: hero (rotating slowly, steam), rewinds into nothing, then jumps out of the pot onto the plate
    if (hero) {
      const rq = P(t, tRew, tRew + .6);
      T(dish, { x: 540 - KS / 2, y: 1060 - KS / 2 + 10 * Math.sin(t * 3), r: -rq * 540 + 3 * Math.sin(t * 2), s: (1 + .03 * Math.sin(t * 4)) * (1 - rq * .9), o: 1 - rq });
    } else if (t > tDing) {
      const q = P(t, tDing, tPlate), fx = 540 - KS / 2;
      const y = lerp(POT_Y - 100, 1060 - KS / 2, eo(q)) - Math.sin(Math.PI * q) * 420;
      const pulse = 1 + .04 * Math.exp(-(((t - tPlate) % B) / B) * 4);
      T(dish, { x: fx, y, r: (1 - q) * 360, s: lerp(.4, 1, eo(q)) * (t > tPlate ? pulse : 1), o: 1 });
    } else T(dish, { o: 0 });
    steam.forEach((s, i) => { const q = ((t * .6 + i * .2) % 1); const on = hero ? 1 - P(t, tRew, tRew + .3) : t > tPlate ? 1 : 0;
      T(s, { x: 330 + i * 100 + Math.sin(t * 2 + i) * 20, y: 800 - q * 300, s: .8 + q * .5, o: on * Math.sin(Math.PI * q) * .9 }); });
    // meal card
    const mq = spring(P(t, tN - .1, tN + .4)); T(meal, { x: 540 - meal.offsetWidth / 2, y: 560, s: Math.min(1, mq), o: t > tN - .1 ? clamp(mq * 3) : 0 });
    // rewind overlay
    T(rew, { x: 0, y: 0, o: t > tRew && t < tKit ? Math.sin(Math.PI * P(t, tRew, tKit)) : 0, s: 1 + .03 * Math.sin(t * 40) });
  });
  // captions: hook on frame 1, then "+ {AM}", "+ {BM}", "STIR...", "= {M}"
  const cap = (html, a, b) => { const s = new Slam(fillV(html).toUpperCase().replace(/\*([^*]+)\*/g, `<span style="color:${GOLD}">$1</span>`), { y: 330, size: 90, maxW: 600, color: '#fff' });
    s.e.style.webkitTextStroke = '12px #000'; s.e.style.paintOrder = 'stroke fill'; add(tt => s.update(tt, a, b, { inn: 'slam', out: 'drop' })); };
  const hs = (D.hookScreen && D.hookScreen.length ? D.hookScreen : [{ text: 'RECIPE FOR {K}', at: '' }]);
  hs.forEach((h, i) => cap(h.text, h.at ? wordTime(N + '_1', h.at, h0) : 0, i < hs.length - 1 ? wordTime(N + '_1', hs[i + 1].at, h0) - .03 : tRew - .05));
  cap('+ {AM}', tA + .3, tB + .2); cap('+ {BM}', tB + .3, tStir); cap('STIR...', tStir + .05, tDing - .05); cap('= *{M}*', tDing + .05, tEnd0 - .1);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tDing, cam: t => ({ s: t < tRew ? 1 + .06 * P(t, 0, tRew) : t > tDing ? 1 + .03 * P(t, tDing, tEnd0) : 1, r: 0 }) };
};
