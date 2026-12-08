// ===== cast and hand-made shots =====
// hero = the narrator's stand-in, lead = the protagonist (WCONF.leadFace puts a portrait in his head ring),
// ally = a second named person, ghost = the dark figure, crowd = up to ten extras.
const hero = makeFig(FIGDEF), ghost = makeFig(GHOSTDEF), lead = makeFig(FIGDEF), ally = makeFig(FIGDEF);
const crowd = Array.from({ length: 10 }, () => makeFig({ core: 0xf3e6cf, halo: 0xffb85a, haloOp: .08 }));
const CARDS = [makeCard(.9, .9), makeCard(.9, .9), makeCard(1.6, .9), makeCard(1.2, .9)];
const leadFace = () => IMG[(window.WCONF || {}).leadFace];
// a cue time from the timeline, or a fraction of the scene when the cue is missing
const Q = (c, name, frac) => c[name] != null ? c[name] : c.start + frac * (c.end - c.start);
const U = (t, c) => clamp((t - c.start) / (c.end - c.start));   // 0..1 through the scene
// rubble that floats round a ghost (the 'puzzle' kind and gold shots use it)
const debris = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.25 + rnd(i) * .3, .2 + rnd(i * 2) * .3, .25 + rnd(i * 3) * .3), new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: .9 })); scene.add(m); m.castShadow = true; return m; });
const _resetPropsC = resetProps; resetProps = function () { _resetPropsC(); debris.forEach(d => d.visible = false); armM.color.setHex(0x0a0a12); armGlowM.color.setHex(0x2a3a6a); ruleLoop.material.color.setHex(0xffc070); };

// Hand-made shots, called by name from a 'pre' row in the shot table. Write one here when a moment needs more
// than a table kind can give (a specific action on a specific beat); keep the camera moving for the whole scene,
// since a shot made for 3 s often ends up holding a 7–10 s line in the full film.
const SHOTS = {
  missing(t, c) { useSet('stage'); look(lerp(-.6, .6, U(t, c)), 1.6, SZ + 6, 0, 1.2, SZ); },
  // a ghost knocks at a lamp-lit door, one long and two short, .6 s into the scene
  demoKnock(t, c) { shotKnock(t, c, c.start + .6); },
  // six gold panels close round a ghost: fly in, weld, the box jolts (cues gold / weld / shake, else fractions)
  demoGold(t, c) { shotGold(t, c, Q(c, 'gold', .25), Q(c, 'weld', .55), Q(c, 'shake', .8)); },
};
