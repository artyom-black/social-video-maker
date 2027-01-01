// app_tour – check-only (agent, 2027-01-02): each recorded app scene full screen for 6 s, so the gate's 6-frame contact sheet
// shows 2 frames of every scene. Not a real video format (never planned).
FORMATS["app_tour"] = () => {
  const N = "app_tour", SEG = 6;
  say(.05, N + "_1");
  screenHook(N + "_1", .05, [{ t: .05, html: 'APP <span class="red">TOUR</span>' }], { size: 90, y: 300 }, .9);
  ["s0", "s1", "s2"].forEach((c, i) => {
    const t0 = 1 + i * SEG, d = clipDur(c) || SEG;
    appScreen(c, t0, t0 + SEG, { clipAt: t => clamp((t - t0) / SEG) * d * .98 });
  });
  const tEnd0 = 1 + 3 * SEG;
  return { dur: tEnd0, drop: 1, cam: t => ({ s: 1, r: 0 }) };
};
