// ===== world atlas: table-driven shots. Specs come from world-data.js (tools/build_world.py); each kind below
// draws one scene from (t, c, spec). 'pre' replays a hand-made shot from cast.js (SHOTS) by name. =====
const WX = -80;   // the void set's x
const WCARD = { wide: makeCard(1.6, .9), sq: makeCard(.9, .9), four: makeCard(1.2, .9) };
const cardFor = tex => { const a = tex && tex.image ? tex.image.width / tex.image.height : 1.78; return a > 1.5 ? WCARD.wide : a < 1.15 ? WCARD.sq : WCARD.four; };
const _ndc = V(0, 0, 0);
function wLab(t, c, s, pos, at = .9) { if (!s.lab) return; label('wl', s.lab, ss(c.start + at, c.start + at + .3, t), pos, !!s.red); }
function wScreenLab(t, c, s, x = 0, y = .62) { if (!s.lab) return; _ndc.set(x, y, .5).unproject(camera); label('wl', s.lab, ss(c.start + .9, c.start + 1.2, t), _ndc.clone(), !!s.red); }
function tint(f, core, halo, op) { f.coreM.color.setHex(core); f.haloM.color.setHex(halo); f.haloM.opacity = op; }
const ghostTint = f => tint(f, 0x140605, 0xff2a14, .22);

// ten flat rings: the levels of a ghost domain (or the floors of the post office)
const LV = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.75 + i * .42, .022, 8, 160), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, .03 + i * .002, SZ); scene.add(m); return m; });
// a second domain dome (two domains meeting) and a wall to walk through
const dom2 = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a6aff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dom2);
const wallB = new THREE.Mesh(new THREE.BoxGeometry(.25, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: .95, transparent: true, opacity: .9 })); scene.add(wallB);
const _resetPropsW = resetProps; resetProps = function () { _resetPropsW(); LV.forEach(m => { m.visible = false; m.material.color.setHex(0xffc070); }); dom2.visible = false; wallB.visible = false; domain.material.color.setHex(0xff2a14);
  Object.values(WCARD).forEach(cd => cd.g.visible = false); FIGS.forEach(f => { f.head.visible = true; f.g.rotation.x = 0; }); ruleLoop.scale.setScalar(1); debris.forEach(d => d.material.color.setHex(0x4a3020)); };

// last resort when a backdrop has neither an image nor a PAINT recipe: the street, tinted per place name.
// fog, density, sky low, sky high, exposure, dust colour
const CITY_AIR = {
  church: [0x3a1606, .03, 0x8a3a10, 0x1a0804, 1.2, 0xffa050], haze: [0x0c1218, .05, 0x1a2a36, 0x05080c, .9, 0x9fb8d0],
  domain: [0x300606, .04, 0x7a0e06, 0x140202, 1.1, 0xff4a2a], hq: [0x0c1218, .03, 0x1a2836, 0x06090c, 1.0, 0xa0c0e0],
  goldroom: [0x3a2a08, .03, 0x8a6a18, 0x1a1204, 1.3, 0xffd070], relics: [0x241408, .04, 0x4a2a10, 0x0c0604, 1.0, 0xffb870],
  redcoffin: [0x2a0606, .045, 0x5a0c08, 0x100202, .95, 0xff5a3a], medicine: [0x2a1a08, .04, 0x5a3a10, 0x100a04, 1.0, 0xffc070],
  tower: [0x101418, .035, 0x2a3440, 0x06080a, 1.05, 0xc0d0e0], bus: [0x141a0c, .05, 0x2e3a18, 0x080a04, .95, 0xc8e090],
  postoffice: [0x2a1808, .045, 0x5a3410, 0x100804, .95, 0xffb060], painting: [0x161616, .05, 0x303030, 0x0a0a0a, .85, 0xd0d0d0],
  lake: [0x06141a, .05, 0x0c2a34, 0x02080a, .8, 0x80c0d0], threedoors: [0x2a1a0c, .04, 0x5a3818, 0x100a06, 1.0, 0xffc890],
  ghostship: [0x3a0c06, .035, 0x9a2a10, 0x1a0604, 1.15, 0xff7050], temple: [0x4a3410, .025, 0xc89a40, 0x2a1c08, 1.5, 0xffe0a0],
  bloodpool: [0x340404, .05, 0x6a0806, 0x140101, .9, 0xff3a2a], mall: [0x1a140e, .045, 0x3a2a1a, 0x0a0806, .95, 0xe0c090],
};
const WK = {
  // an image as the whole world behind the figures (the void set's backdrop)
  // a city street standing in for a backdrop image that could not be made
  city(t, c, s) {
    useSet('street'); doorGrp.visible = false; const k = eio(U(t, c)), v = (s.v | 0) % 4;
    const air = CITY_AIR[s.img]; if (air) { atmos(...air.slice(0, 4)); AIR.exposure = air[4]; AIR.dust = air[5]; }
    [() => look(lerp(-1, 1, k), lerp(8, 10, k), lerp(12, 7, k), 0, 3, -30, 40),
     () => look(lerp(-2.6, 2.6, k), 2.2, -6, 0, 2.5, -30, 38),
     () => look(0, lerp(1.4, 5, k), -4, 0, lerp(2, 6, k), -32, 40),
     () => look(.5, lerp(3, 6, k), lerp(-10, -3, k), 0, 2, -30, 40)][v]();
    let lp = V(0, 4, -28);
    if (s.fig === 'hero') { const f = s.lead ? lead : hero; place(f, 0, 0, lerp(-18, -21, k), Math.PI); walk(f, t, 1.3); if (s.lead) faceOn(lead, leadFace(), 1); lp = V(0, 2.3, f.g.position.z); }
    if (s.fig === 'ghost' || s.fig === 'headless') { place(ghost, 0, 0, -26, 0, 1.15); if (s.fig === 'headless') ghost.head.visible = false; pose(ghost, 'tall', 'tall', 0, .03, t); drawSmoke(t, V(0, 0, -26), .4, .6, .8); lp = V(0, 2.4, -26); }
    if (s.fig === 'crowd') { crowd.slice(0, 6).forEach((f, i) => { place(f, -2.5 + i, 0, -18 - (i % 2), Math.PI); pose(f, 'stand', 'stand'); }); lp = V(0, 2.4, -18); }
    if (s.dark) AIR.exposure = lerp(1.05, .45, ss(c.start + .6, c.start + 2, t));
    if (s.bright) { AIR.exposure = lerp(1.05, 1.7, k); AIR.bloom = 1 + .5 * k; }
    if (s.end) AIR.exposure = lerp(1.05, .02, ss(c.end - 3.2, c.end - .2, t));
    wLab(t, c, s, lp);
  },
  back(t, c, s) {
    const tex = backTex(s.img) || paintTex(s.img); if (!tex) return WK.city(t, c, s);
    useSet('void'); if (voidBack.material.map !== tex) { voidBack.material.map = tex; voidBack.material.needsUpdate = true; }
    { const u = U(t, c), dir = (s.v | 0) % 2 ? -1 : 1; voidBack.scale.setScalar(1 + .08 * u); voidBack.position.set(dir * lerp(-.9, .9, u), 10.6 + .5 * u, -22); }   // slow linear push on the backdrop, so a long line never sits on a frozen picture
    const air = !IMG[s.img] && CITY_AIR[s.img]; if (air) AIR.dust = air[5]; const k = eio(U(t, c)), X = WX, v = (s.v | 0) % 4;
    [() => look(X + lerp(1.2, .3, k), lerp(1.5, 1.8, k), lerp(10.5, 7.4, k), X, 2.8, -16, 38),
     () => look(X + lerp(-3, 3, k), 2.1, 9.2, X + lerp(-1.2, 1.2, k), 3.1, -16, 38),
     () => look(X + .8, lerp(1.3, 4, k), lerp(8.6, 9.6, k), X, lerp(2.3, 5.6, k), -18, 40),
     () => look(X + lerp(.4, 1.5, k), lerp(1.9, 1.6, k), lerp(6.2, 10.6, k), X, 2.6, -16, 36)][v]();
    let lp = V(X, 5.8, -14);
    if (s.fig === 'hero') { const f = s.lead ? lead : hero; place(f, X - .9, 0, lerp(2.4, 1.3, eio(ss(c.start, c.end - .4, t))), Math.PI);
      if (t < c.end - .5) walk(f, t, 1.3); else pose(f, 'stand', 'stand'); if (s.lead) faceOn(lead, leadFace(), 1); lp = V(X - .9, 2.3, 1.4); }
    if (s.fig === 'ghost' || s.fig === 'headless') { const x = s.fig === 'headless' ? lerp(X + 2.6, X - .4, k) : X + 1.4;
      place(ghost, x, 0, -2.5, s.fig === 'headless' ? -Math.PI / 2 : 0, 1.15); if (s.fig === 'headless') { ghost.head.visible = false; walk(ghost, t, 1); } else pose(ghost, 'tall', 'tall', 0, .03, t);
      drawSmoke(t, V(x, 0, -2.5), .4, .6, .8); lp = V(x, 2.4, -2.5); }
    if (s.fig === 'crowd') { crowd.slice(0, 6).forEach((f, i) => { place(f, X - 3 + i * 1.2, 0, 1.6 - (i % 2) * .8, Math.PI); pose(f, 'stand', 'stand'); }); lp = V(X, 2.4, 1.2); }
    if (s.dark) AIR.exposure = lerp(1.05, .45, ss(c.start + .6, c.start + 2, t));
    if (s.bright) { AIR.exposure = lerp(1.05, 1.7, k); AIR.bloom = 1 + .5 * k; }
    if (s.end) AIR.exposure = lerp(1.05, .02, ss(c.end - 3.2, c.end - .2, t));
    AIR.dustOp = .45; wLab(t, c, s, lp);
  },
  // an image as a framed exhibit on the dark stage, someone looking at it
  card(t, c, s) {
    useSet('stage'); const tex = IMG[s.img] || paintTex(s.img) || paintTex('relics'), cd = cardFor(tex), k = eio(U(t, c)), v = (s.v | 0) % 4, cz = SZ - 1.2;
    showCard(cd, tex, ss(c.start, c.start + .5, t), V(0, 1.95 + .04 * Math.sin(t * .8), cz), (cd === WCARD.wide ? 2.5 : 2.3) * (1 + .04 * k), false);
    cd.g.quaternion.identity(); cd.g.rotation.y = lerp(-.06, .06, k);
    [() => look(lerp(.9, .3, k), lerp(1.6, 1.8, k), SZ + lerp(7.5, 5.4, k), 0, 1.8, cz, 36),
     () => look(lerp(-2.2, 2.2, k), 1.7, SZ + 6.4, lerp(-.4, .4, k), 1.8, cz, 36),
     () => look(lerp(-2.3, -1.9, k), 1.9, SZ + lerp(4.2, 3.6, k), .2, 1.8, cz, 40),
     () => look(.2, lerp(1.9, 1.6, k), SZ + lerp(4.6, 7.8, k), 0, 1.8, cz, 36)][v]();
    if (s.fig === 'hero') { place(hero, -1.4, 0, SZ + 1.3, Math.PI * .92); pose(hero, 'stand', 'point', .5 * ss(c.start + .8, c.start + 1.6, t)); }
    wLab(t, c, s, V(1.5, 3.5, cz));
  },
  // a ghost walking up a foggy street toward us
  ghostwalk(t, c, s) {
    useSet('street'); doorGrp.visible = false; const k = eio(U(t, c)), v = (s.v | 0) % 3, z = lerp(-36, -23, ss(c.start, c.end, t)), x = v === 1 ? .6 : 0;
    place(ghost, x, 0, z, 0, s.small ? .62 : 1.12); walk(ghost, t, 1.1); drawSmoke(t, V(x, 0, z), .35, .5, .7);
    if (s.face) faceOn(ghost, IMG[s.face], 1);
    [() => look(lerp(-.8, .8, k), 1.3, z + lerp(7, 5.2, k), x, 1.2, z, 34),
     () => look(1.8, .9, z + 4.6, x, 1.5, z, 30),
     () => look(lerp(2.4, -2.4, k), 2.6, z + 8, x, 1.0, z - 2, 38)][v]();
    if (s.day) { AIR.exposure = 1.75; AIR.dust = 0xfff0d0; AIR.dustOp = .4; }
    if (s.dark) AIR.exposure = .7;
    wLab(t, c, s, V(x, s.small ? 1.4 : 2.3, z));
  },
  // someone at the door
  door(t, c, s) {
    useSet('street'); const k = eio(U(t, c)); look(lerp(1.6, 1, k), 1.7, lerp(-8.2, -9.6, k), 0, 1.4, -14, 34);
    place(hero, .25, 0, -12.6, Math.PI); pose(hero, 'stand', 'point', .7 * ss(c.start + .6, c.start + 1.3, t));
    wLab(t, c, s, V(.25, 2.3, -12.6));
  },
  knock(t, c, s) { shotKnock(t, c, c.start + .6); if (s.face) faceOn(ghost, IMG[s.face], .9); wScreenLab(t, c, s, 0, .55); },
  // the phone: a post, the bars of an audio file
  phone(t, c, s) {
    useSet('phone'); const k = eio(U(t, c)); look(lerp(.6, -.1, k), lerp(1.3, 1.2, k), 60 + lerp(3.6, 2.3, k), 0, 1.25, 60, 30);
    const kt = c.start + .6, w = s.play ? knockBeat(t, kt) + knockBeat(t, kt + 1.4) * .7 : 0;
    drawPhone(t, s.play ? 1 : s.photo ? ss(c.start + .4, c.start + 1.2, t) : 0, s.play ? clamp((t - kt + .2) / 3) : 0, clamp(w));
    AIR.dust = 0x9fb8ff; AIR.dustOp = .25; wLab(t, c, s, V(0, 2.05, 60));
  },
  // two figures face to face on the stage
  face(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 4, other = s.human ? ally : ghost;
    place(hero, -1.05, 0, SZ, Math.PI / 2); let gx = 1.05, hk = 0, gk = 0;
    if (s.kill === 1) { gx = lerp(1.05, .42, ss(c.start + .3, c.end - 1.2, t)); hk = ss(c.end - 2.4, c.end - 1, t); }
    if (s.kill === 2) gk = ss(c.start + 1.2, c.start + 1.8, t);
    pose(hero, 'stand', s.kill === 2 ? 'power' : 'slump', s.kill === 2 ? ss(c.start + .8, c.start + 1.2, t) : hk, 0, t);
    hero.coreM.color.setRGB(lerp(1, .2, hk), lerp(.94, .08, hk), lerp(.85, .06, hk));
    place(other, gx, 0, SZ, -Math.PI / 2, s.human ? 1 : 1.1); pose(other, 'tall', 'slump', gk, s.human ? 0 : .03, t);
    if (gk > 0) other.g.scale.set(1.1 * (1 + .4 * gk), 1.1 * (1 - .8 * gk), 1.1);
    if (s.gface) faceOn(ghost, IMG[s.gface], 1);
    if (!s.human) drawSmoke(t, V(gx, 0, SZ), .3, .5, .7 * (1 - gk));
    [() => orbit(0, 1.2, SZ, lerp(-.35, .35, k), 5.2, 1.7, 1.2, 34),
     () => orbit(.5, 1.3, SZ, lerp(.55, .2, k), 3.6, 1.6, 1.4, 34),
     () => orbit(0, 1, SZ, lerp(.2, -.2, k), lerp(4.2, 3.2, k), 1.0, 1.3, 36),
     () => orbit(0, 1, SZ, lerp(-.9, -.4, k), 7, 2.6, 1, 38)][v]();
    wLab(t, c, s, V(gx, 2.35, SZ));
  },
  // a crowd on the stage: walking, mixed with ghosts, fading, or one man stacked many times
  crowd(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 4, n = Math.min(s.n || 8, 10), u = t - c.start, dur = c.end - c.start;
    const G = new Set(s.ghosts ? [1, 4, 6, 2].slice(0, s.ghosts) : []);
    crowd.slice(0, n).forEach((f, i) => {
      const row = i % 2; let x = (i - (n - 1) / 2) * 1.15 + row * .3, z = SZ + (row ? -.9 : .6), ry = 0, sc = 1;
      if (s.clones) { x = (i - (n - 1) / 2) * .32; z = SZ - i * .05; }
      if (s.tiers) sc = [.85, .85, 1, 1, 1.2, 1.2][i] || 1;
      if (s.walk) { const dir = row ? 1 : -1; x += dir * (u * .55 - 1.5); ry = dir * Math.PI / 2; }
      place(f, x, 0, z, ry, sc);
      if (s.walk) walk(f, t + i * .37, 1.5); else pose(f, 'stand', s.clones ? 'power' : 'stand', s.clones ? ss(c.start + .5 + i * .12, c.start + .8 + i * .12, t) : 0);
      if (s.clones) { f.coreM.opacity = lerp(.25, 1, i / (n - 1)); f.haloM.opacity = .05 + .1 * i / n; }
      if (s.tiers) f.haloM.opacity = [.05, .05, .14, .14, .3, .3][i] || .08;
      if (G.has(i)) { const r = s.reveal ? ss(c.start + .45 * dur, c.start + .45 * dur + .6, t) : 1; if (r > 0) { f.coreM.color.lerp(new THREE.Color(0x140605), r); f.haloM.color.lerp(new THREE.Color(0xff2a14), r); f.haloM.opacity = lerp(.08, .25, r); } }
      if (s.fade) { const o = 1 - ss(c.start + .8 + i * .45, c.start + 1.3 + i * .45, t); f.coreM.opacity = Math.max(.05, o); f.haloM.opacity *= o; }
    });
    if (s.smoke) drawSmoke(t, V(0, 0, SZ), 2.6, .8, .9);
    [() => look(lerp(-4.5, 4.5, k), 1.9, SZ + 7.2, lerp(-1, 1, k), 1.1, SZ, 36),
     () => look(0, lerp(2.2, 3.4, k), SZ + lerp(8.5, 6.5, k), 0, 1, SZ, 38),
     () => orbit(0, 1, SZ, lerp(.6, -.2, k), 8, 2.6, 1, 38),
     () => look(lerp(5, 3, k), 1.3, SZ + lerp(4, 6.5, k), 0, 1.2, SZ - .5, 34)][v]();
    wLab(t, c, s, V(0, 2.7, SZ));
  },
  // figures round a table (or facing out, each keeping its own secret)
  ring(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 4, n = s.n || 12, R = n > 8 ? 2.6 : 2.1, figs = [...crowd, hero, ally].slice(0, n), hl = (v * 5 + 2) % n;
    ruleLoop.material.opacity = .6 * ss(c.start, c.start + .8, t); ruleLoop.scale.setScalar(n > 8 ? 1 : .8);
    figs.forEach((f, i) => { const a = i / n * Math.PI * 2 + .3, x = Math.sin(a) * R, z = Math.cos(a) * R;
      place(f, x, 0, SZ + z, s.out ? Math.atan2(x, z) : Math.atan2(-x, -z)); pose(f, 'stand', 'power', i === hl ? ss(c.start + 1, c.start + 1.5, t) : 0);
      if (i === hl) f.haloM.opacity = .3; });
    const a0 = v * 1.3; orbit(0, 1, SZ, lerp(a0, a0 + .5, k), lerp(7.6, 6.4, k), lerp(3.8, 3, k), .9, 38);
    wLab(t, c, s, V(0, 2.5, SZ));
  },
  // people lying on their backs (sliding away from a ghost that only strikes from behind; or dead in their sleep)
  lie(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), u = t - c.start;
    crowd.slice(0, 6).forEach((f, i) => { const x = (i - 2.5) * 1.1, z = SZ + (i % 2 ? .3 : -.4) + (s.still ? 0 : u * .22);
      place(f, x, .14, z, 0); f.g.rotation.x = -Math.PI / 2;
      if (s.still) { pose(f, 'stand', 'stand'); tint(f, 0x6a5a4a, 0x553322, .03); } else pose(f, 'walk1', 'walk2', .5 + .5 * Math.sin(t * 3 + i), 0, t); });
    if (!s.still) { place(ghost, lerp(-3.4, 3.4, k), 0, SZ - 1.8, Math.PI / 2, 1.1); ghost.head.visible = false; walk(ghost, t, 1); drawSmoke(t, ghost.g.position, .3, .5, .6); }
    look(lerp(-1, 1, k), lerp(6.2, 5, k), SZ + lerp(5.6, 4.6, k), 0, 0, SZ - .3, 40);
    wLab(t, c, s, V(0, 1.2, SZ - .2));
  },
  // scattered pieces of a ghost pull toward each other and fuse
  puzzle(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 3, conv = v === 0 ? .1 * k : v === 1 ? lerp(.15, .55, k) : lerp(.55, 1, k);
    debris.forEach((d, i) => { const a = i / 14 * 6.28 + t * (.2 + .15 * v), r = lerp(1.6 + rnd(i * 5) * 2, .35, conv);
      d.visible = true; d.position.set(Math.cos(a) * r, lerp(.4 + rnd(i * 7) * 2.2, 1.1 + (i % 5) * .15, conv), SZ + Math.sin(a) * r); d.rotation.set(t * (.5 + rnd(i)), t * .7, i);
      d.material.color.setRGB(lerp(.29, .9, conv * conv), lerp(.19, .15, conv), lerp(.13, .08, conv)); });
    if (v === 2) { const g = ss(c.start + .4 * (c.end - c.start), c.end - .6, t); if (g > 0) { place(ghost, 0, 0, SZ, 0, lerp(.6, 1.3, g)); pose(ghost, 'tall', 'power', g, .05, t); drawSmoke(t, V(0, 0, SZ), .6, .9, g); AIR.bloom = 1 + .6 * g; } }
    orbit(0, 1.2, SZ, lerp(-.4, .4, k) + v * .9, 7 - v * .8, 2.8, 1.2, 38);
    wLab(t, c, s, V(0, 3.4, SZ));
  },
  // a ghost domain: a dome of light that is the ghost's own body
  domain(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 4, r = lerp(.3, 3.4, eout(ss(c.start, c.start + 2.2, t)));
    showDomain(V(0, 0, SZ), r, 1); if (v === 1) domain.material.color.setHex(0x8a3aff);
    place(ghost, 0, 0, SZ, 0, 1.15); pose(ghost, 'tall', 'tall', 0, .03, t); drawSmoke(t, V(0, 0, SZ), .4, .6, .7);
    if (s.phase) { ghost.g.visible = false; wallB.visible = true; wallB.position.set(.6, 1.3, SZ); const hx = lerp(-2.2, 2.6, ss(c.start + .5, c.end - .5, t));
      place(hero, hx, 0, SZ, Math.PI / 2); walk(hero, t, 1.4); hero.coreM.opacity = .45; hero.haloM.opacity = .3; showDomain(V(hx, 0, SZ), .7, .8); }
    else { const a = t * .5; place(hero, Math.cos(a) * 2, 0, SZ + Math.sin(a) * 2, -a); walk(hero, t, 1.3); }
    if (s.two) { dom2.visible = true; const r2 = lerp(.2, 2.6, eout(ss(c.start + 1.5, c.start + 3, t))); dom2.position.set(1.8, 0, SZ + .6); dom2.scale.setScalar(r2); hero.g.position.set(1.8, 0, SZ + .6); pose(hero, 'stand', 'power', .8); }
    [() => look(lerp(-2, 2, k), 3.6, SZ + lerp(9.5, 8, k), 0, 1, SZ, 40),
     () => orbit(0, 1, SZ, lerp(.8, .2, k), 7.5, 2.2, 1.2, 38),
     () => look(0, 1.6, SZ + lerp(6.5, 5.5, k), .3, 1.3, SZ, 36),
     () => look(lerp(-1, 1, k), lerp(5, 7, k), SZ + 10, .8, .8, SZ, 40)][v]();
    wLab(t, c, s, V(0, 3.9, SZ));
  },
  // levels as rings round a figure; the top ring lit is the level spoken of
  levels(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 4, N = s.of || 10, lv = s.lv || N;
    const lit = lerp(v === 0 ? 0 : Math.max(1, lv - 2), lv, ss(c.start + .2, c.start + 2.2, t));
    LV.forEach((m, i) => { m.visible = i < N; if (!m.visible) return; const on = clamp(lit - i);
      m.material.opacity = .12 + .75 * on; if (i === lv - 1) m.material.color.setRGB(1, lerp(.75, .3, on), lerp(.44, .15, on));
      if (s.rew) m.material.opacity *= .6 + .4 * Math.sin(t * 6 + i * .8); });
    place(hero, 0, 0, SZ, 0); pose(hero, 'stand', 'power', ss(c.start + .5, c.start + 1, t)); if (s.lead) faceOn(hero, leadFace(), .9);
    if (s.freeze) crowd.slice(0, 3).forEach((f, i) => { const a = i * 2.1 + .4; place(f, Math.cos(a) * 1.8, .5 + .3 * i, SZ + Math.sin(a) * 1.8, -a); pose(f, 'power', 'power'); ghostTint(f); f.g.rotation.x = .3; });
    if (s.rew) crowd.slice(0, 3).forEach((f, i) => { place(f, (i - 1) * .5, 0, SZ - .3 - i * .2, 0); pose(f, 'stand', 'power', .6); f.coreM.opacity = .3; });
    [() => look(0, lerp(2.2, 8.5, k), SZ + lerp(7, 5, k), 0, 0, SZ, 42),
     () => orbit(0, 1, SZ, lerp(-.6, .4, U(t, c)), lerp(7.8, 6.6, U(t, c)), 2.3, .8, 38),   // linear: holds up on long lines
     () => orbit(0, 1, SZ, lerp(.3, .9, k), 6, 5, .4, 40),
     () => look(0, 2.4, SZ + lerp(8, 5.5, k), 0, .9, SZ, 38)][v]();
    if (s.freeze) AIR.dust = 0xa0c8ff;
    wLab(t, c, s, V(0, 2.6, SZ));
  },
  // four grades side by side, small to huge (grade names from WORDS.tiers)
  tiers(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), G = WORDS.tiers || ['C', 'B', 'A', 'S'], SC = [.7, 1, 1.4, 2], XS = [-3.4, -1.3, 1.1, 3.9];
    crowd.slice(0, 4).forEach((f, i) => { place(f, XS[i], 0, SZ - i * .5, 0, SC[i]); pose(f, 'tall', 'tall', 0, .02 * i, t); ghostTint(f); f.haloM.opacity = .12 + .08 * i;
      const on = s.v === 1 ? 1 : ss(c.start + .5 + i * .6, c.start + .8 + i * .6, t);
      label('tier' + i, G[i], on * (s.v === 1 && i !== 1 ? .45 : 1), V(XS[i], SC[i] * 1.95 + .25, SZ - i * .5), s.v === 1 && i === 1); });
    look(lerp(-1.8, 1.8, U(t, c)), 2.4, SZ + lerp(10.4, 8.2, U(t, c)), .3, 1.7, SZ - .6, 42);   // linear pan and push
  },
  // two ghosts in one body, each holding the other down
  balance(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 3;
    place(hero, 0, 0, SZ, 0); pose(hero, 'stand', 'power', .3);
    crowd.slice(0, 2).forEach((f, i) => { const a = t * .9 + i * Math.PI; place(f, Math.cos(a) * 1.3, 0, SZ + Math.sin(a) * 1.3, -a, v === 2 && i ? .55 : .95); pose(f, 'tall', 'power', .5 + .5 * Math.sin(t * 3 + i), .04, t); ghostTint(f); });
    showGauge(V(0, 1.15, SZ), .55 + .12 * Math.sin(t * 2.2), 0xff5a2a);
    orbit(0, 1.2, SZ, lerp(-.3, .3, k), 5.2, 2, 1.2, 34);
    wLab(t, c, s, V(0, 2.3, SZ));
  },
  // a ghost stopped dead; or a person living inside a stopped ghost
  freeze(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 3, fz = ss(c.start + .8, c.start + 1.4, t);
    place(ghost, 0, 0, SZ, 0, 1.15); pose(ghost, 'tall', 'power', .7, .05 * (1 - fz), t); ghost.haloM.color.lerp(new THREE.Color(0x3a7aff), fz);
    if (s.alien) { place(hero, 0, .02, SZ + .02, 0, 1.08); pose(hero, 'tall', 'power', .7); hero.coreM.opacity = .55 * fz; hero.haloM.opacity = .25 * fz; }
    drawSmoke(t, V(0, 0, SZ), .4, .5 * (1 - fz), .7);
    const u = U(t, c);
    [() => look(lerp(-.8, .8, u), 1.5, SZ + lerp(4.8, 3.2, k), 0, 1.3, SZ, 34),
     () => orbit(0, 1.2, SZ, lerp(-.7, .4, u), 4.4, 1.8, 1.3, 34),
     () => look(lerp(1.6, -1.6, u), lerp(.6, 1.1, u), SZ + lerp(4, 3, u), 0, 1.5, SZ, 32)][v]();
    AIR.dust = 0xa0c8ff; AIR.dustOp = .5 + .3 * fz;
    wLab(t, c, s, V(0, 2.4, SZ));
  },
  // the price of carrying a ghost: he goes down and the red climbs
  slump(t, c, s) {
    useSet('stage'); const k = eio(U(t, c)), v = (s.v | 0) % 3;
    const kn = v === 2 ? .5 + .5 * Math.sin((t - c.start) * 1.4) : ss(c.start + .4, c.start + 1.6, t) * (v === 1 ? .5 : .85);
    place(hero, 0, 0, SZ, .2); pose(hero, 'stand', 'slump', kn, 0, t);
    hero.coreM.color.setRGB(1, lerp(.9, .45, kn), lerp(.8, .35, kn)); if (v === 1) hero.faceM.opacity = 0;
    showGauge(V(0, 1.15, SZ), lerp(.55, .85, k));
    look(lerp(1.2, .4, k), 1.3, SZ + lerp(4, 3, k), 0, .9, SZ, 34);
    wLab(t, c, s, V(0, 2.1, SZ));
  },
};

function worldShot(nm) {
  const s = (window.WSPEC || {})[nm]; if (!s) return null;
  return (t, c) => {
    if (s.k === 'pre') { (SHOTS[s.pre] || SHOTS.missing)(t, c); wScreenLab(t, c, s); }
    else (WK[s.k] || WK.back)(t, c, s);
    if (s.num) bigNum(s.num[0], s.num[1], ss(c.start + .5, c.start + 1, t) * (1 - ss(c.end - .5, c.end, t)));
  };
}
