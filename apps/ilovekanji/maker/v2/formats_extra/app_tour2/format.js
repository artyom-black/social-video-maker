// app_tour2 – check-only: every recorded app scene full screen, so the gate's 6-frame contact sheet shows all of them.
// Not a real video format (never planned).
FORMATS["app_tour2"] = () => {
  const N = "app_tour2", slots = (D.extra || {}).slots || [], SEG = 24 / Math.max(1, slots.length);
  say(.05, N + "_1");
  mk('', '', CAM, 'left:0;top:0;width:1080px;height:1920px;background:#101216');
  screenHook(N + "_1", .05, [{ t: .05, html: 'APP <span class="red">TOUR</span>' }], { size: 90, y: 300 }, .9);
  slots.forEach((c, i) => {
    const t0 = i * SEG, d = clipDur(c) || SEG;
    // the scale steps every 2 s, so a scene that holds still (home, study) still counts as moving
    appScreen(c, t0, t0 + SEG - .01, { rounded: false, clipAt: t => clamp((t - t0) / SEG) * d * .98,
      place: t => { const s = Math.floor(t / 2) % 2 ? .84 : .94; return { x: 0, y: 0, s, o: t >= t0 && t < t0 + SEG ? 1 : 0 }; } });
  });
  return { dur: 24, drop: 1, cam: t => ({ s: 1, r: 0 }) };
};
