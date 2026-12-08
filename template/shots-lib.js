// ===== reusable shot builders for 'pre' shots (cast.js): knock, crush, gold, host, revive =====
// Each takes (t, c, cue) where cue maps the builder's beats to cue names in this scene.
const LB = (id, op, pos, red, dy) => label(id, (WORDS.labs && WORDS.labs[id]) || id, op, pos, red, dy);
const KNOCKS = [0, .36, .5];
function knockBeat(t, t0) { return KNOCKS.map(o => Math.exp(-Math.pow((t - t0 - o) / .06, 2))).reduce((a, b) => a + b, 0); }
// the ghost at a lamp-lit door, knocking one long two short at time kt
function shotKnock(t, c, kt, faceK = 0) {
  useSet('street'); const u = t - c.start, k = eio(clamp(u / (c.end - c.start)));
  look(lerp(.9, .35, k), lerp(1.9, 1.6, k), lerp(-3.5, -8.6, k), 0, lerp(1.6, 1.4, k), -14, 34);
  const beat = knockBeat(t, kt);
  place(ghost, .1, 0, -12.3, Math.PI, 1.12); pose(ghost, 'tall', 'knock', clamp(.75 + .25 * ss(0, .08, t - c.start)) * (1 - ss(kt + 1.3, kt + 1.9, t)), .02, t);
  if (t < kt + 1.1) ghost.segs[4].forEach(m => m.position.z -= beat * .05);
  drawSmoke(t, V(.1, 0, -12.3), .35, .5, .55);
  doorPivot.rotation.y = -beat * .004; doorLamp.intensity = 14 * (1 - .5 * beat * (flick(t) > .5 ? 1 : 0));
}
// glass wall: the ghost outside is crushed flat and stands back up; the one inside steps back and a narrow way opens
function shotCrush(t, c, crushT, liveT) {
  useSet('street'); const u = t - c.start, k = eio(clamp(u / (c.end - c.start)));
  look(lerp(7.2, 6.4, k), lerp(2.3, 2.0, k), lerp(-10.6, -11.6, k), .1, 1.25, -13.6, 36);
  const xr = ss(c.start + .1, c.start + .9, t); wallMat.opacity = 1 - .86 * xr; doorMat.opacity = 1 - .88 * xr; frameMat.opacity = 1 - .7 * xr;
  const cr = bump(t, crushT - .05, .12, .35, .9);
  place(ghost, .1, 0, -12.3, Math.PI); ghost.g.scale.set(1.12 * (1 + .7 * cr), 1.12 * (1 - .93 * cr), 1.12 * (1 + .7 * cr));
  pose(ghost, 'knock', 'tall', ss(c.start, c.start + .6, t), .04 + .05 * cr, t); drawSmoke(t, V(.1, 0, -12.3), .45 + .7 * cr, .7, 1 + 1.4 * cr);
  if (liveT != null) { const lv = ss(liveT - .1, liveT + .6, t);
    place(hero, .05, 0, -14.9 - .55 * lv, 0); pose(hero, 'stand', 'stand', 0, 0, t);
    const len = lerp(.05, 1, eout(lv)); path.visible = lv > 0; path.material.opacity = .55 * lv; path.scale.set(1, len, 1); path.position.set(.05, .012, -15.3 - 1.6 * len); }
  return cr;
}
// six gold panels hang round a ghost, fly in at goldT, weld at weldT, the box jolts at shakeT
function shotGold(t, c, goldT, weldT, shakeT) {
  useSet('street'); const u = t - c.start, k = eio(clamp(u / (c.end - c.start)));
  doorGrp.visible = false; const a = lerp(-.5, .55, k);
  look(Math.sin(a) * 7.8, lerp(2.9, 2.2, k), -30 + Math.cos(a) * 7.8, 0, 1.2, -30, 34); goldKey.position.set(2.6, 4.2, -27.4); goldKey.intensity = 120;
  if (t < goldT + 1.2) { place(ghost, 0, 0, -30, -a * .3, 1.18); pose(ghost, 'tall', 'tall', 0, .04, t); }
  const kg = ss(goldT - .2, goldT + 1.1, t); drawSmoke(t, V(0, 0, -30), .5, .7, 1 - kg);
  const sh = shakeT != null ? bump(t, shakeT - .05, .05, .25, .4) : 0, jx = (flick(t, 30, 1.7) - .5) * .09 * sh, jz = (flick(t, 30, 2.9) - .5) * .09 * sh;
  goldBox.visible = true; goldBox.position.set(jx, 1.12, -30 + jz); goldBox.rotation.y = .2 + .5 * (1 - kg);
  const hover = lerp(9, 2.6, ss(c.start + .8, c.start + 2.4, t));
  goldPanels(i => { const ki = eout(clamp((t - goldT + .2 - i * .1) / .75)); return hover * (1 - ki) + Math.sin(t * 1.3 + i) * .08 * (1 - ki); });
  const seal = weldT != null ? Math.exp(-Math.pow((t - weldT) / .14, 2)) + .5 * Math.exp(-Math.pow((t - weldT - .22) / .08, 2)) : 0;
  goldGlow.intensity = 6 + 50 * seal; goldMat.emissive.setRGB(.55 * seal, .32 * seal, .06 * seal);
  return kg;
}
// a ghost pours into a person (hostT); he uses its power (useT); the gauge starts
function shotHost(t, c, hostT, useT, g0 = .16, g1 = .27, face = null) {
  useSet('street'); const u = t - c.start, k = eio(clamp(u / (c.end - c.start)));
  doorGrp.visible = false; look(lerp(2.4, 1.6, k), lerp(1.7, 1.55, k), lerp(-41.5, -42.6, k), 0, 1.15, -46, 32);
  place(hero, 0, 0, -46, 0); if (face) faceOn(hero, face, 1);
  const kp = useT != null ? ss(useT - .4, useT, t) * (1 - ss(useT + 1.4, useT + 2, t)) : 0; pose(hero, 'stand', 'power', kp, 0, t);
  const ki = ss(hostT - 1.2, hostT + .6, t);
  if (ki < .98) { place(ghost, lerp(1.6, 0, ki), 0, lerp(-46.8, -46, ki), 0, lerp(1.18, .2, ki)); pose(ghost, 'tall', 'tall', 0, .04, t); }
  drawSmoke(t, V(lerp(1.6, 0, ki), lerp(0, 1.1, ki), lerp(-46.8, -46, ki)), lerp(.5, .12, ki), lerp(.7, .15, ki), 1 - ss(hostT + .2, hostT + 1, t));
  const a = g0 * ss(hostT, hostT + .6, t), b = useT != null ? g1 * ss(useT, useT + .25, t) : 0;
  if (t > hostT) showGauge(V(0, 1.15, -46), a + b);
  hero.coreM.color.setRGB(1, lerp(.94, .7, b / Math.max(g1, .01) * .5), lerp(.85, .6, b / Math.max(g1, .01) * .5));
  return a + b;
}
// the gauge closes from g0 to full at fullT; the host goes dark and falls; at T the ghost stands up out of him
function shotRevive(t, c, fullT, T, g0 = .43, face = null) {
  useSet('street'); const u = t - c.start, k = eio(clamp(u / (c.end - c.start))), upc = ss(T, T + 1.2, t); doorGrp.visible = false;
  look(lerp(1.9, .9, k), lerp(1.4, 1.25, k) + upc * .4, lerp(-42.2, -43.4, k) + upc * 1.5, 0, 1.15 + upc * .45, -46, 32);
  place(hero, 0, 0, -46, 0); if (face) faceOn(hero, face, 1 - ss(fullT - .5, T, t));
  if (t < T) showGauge(V(0, 1.15, -46), lerp(g0, 1, eio(clamp((t - c.start) / (fullT - c.start)))));
  const dk = ss(fullT - .5, T, t), kn = ss(fullT - .3, T - .05, t); pose(hero, 'stand', 'slump', kn, 0, t);
  hero.coreM.color.setRGB(lerp(1, .025, dk), lerp(.85, .014, dk), lerp(.75, .01, dk)); hero.haloM.opacity = .12 * (1 - dk);
  if (t >= T) { const up = ss(T, T + 1.1, t); place(ghost, 0, 0, -46.12, 0, lerp(.35, 1.22, eout(up)));
    pose(ghost, 'slump', 'tall', eout(up), .045, t); drawSmoke(t, V(0, 0, -46.12), .45 + .5 * (1 - up), .8, 1 + .8 * (1 - up)); }
}
