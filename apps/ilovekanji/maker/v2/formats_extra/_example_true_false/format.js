// Example add-on format. Engine helpers: say, captions, slam, screenHook, wordTime, hit, whip, zoomCut, ev, add, mk, T, tag, endSegment, Q, VO, P, spring ...
FORMATS["_example_true_false"] = () => {
  const N = "_example_true_false", h0 = .05;
  say(h0, N + "_1"); captions(N + "_1", h0 + .1, { y: 1340, size: 52 });
  const tQ = h0 + Q(VO(N + "_1") + .3);
  screenHook(N + "_1", h0, [{ t: h0, html: 'TRUE OR <span class="red">FALSE</span>?' }], { size: 84, y: 440 }, tQ + 3);
  const K = new Slam(D.kanji, { y: 760, size: 420, jp: true });
  add(t => K.update(t, h0 + .2, tQ + 3 + VO(N + "_2"), { inn: 'pop', out: 'zoom', pulse: t > tQ && t < tQ + 3 ? .03 : 0 }));
  for (let i = 0; i < 3; i++) ev(tQ + i, 'tick');
  const tA = tQ + 3; hit(tA, .9, 760); ev(tA, 'correct'); say(tA + .1, N + "_2"); ev(tA + .2 + VO(N + "_2"), 'native');
  slam(D.meaning.toUpperCase(), tA + .1, tA + VO(N + "_2") + D.native_dur + .6, { y: 1120, size: 140, color: RED }, { inn: 'pop', out: 'up' });
  tag(`${D.level} · TRUE OR FALSE`, tQ, tA);
  const tEnd0 = tA + Q(VO(N + "_2") + D.native_dur + .8);
  const tFinal = endSegment(tEnd0); whip(tEnd0, 1);
  return { dur: tFinal, drop: tA, cam: t => ({ s: 1 + .02 * Math.sin(t * .6), r: .6 * Math.sin(t * .5) }) };
};
