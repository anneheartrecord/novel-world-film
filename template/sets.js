// ===== sets: each one is a group somewhere in the world; a shot turns on one set and sets the air =====
const SETS = {};
function makeSet(name, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); g.visible = false; scene.add(g); SETS[name] = g; return g; }
function useSet(name) { for (const k in SETS) SETS[k].visible = k === name; const a = SET_AIR[name]; if (a) atmos(...a); }
const SET_AIR = {   // fog colour, density, sky low, sky high
  street: [0x2b1709, .042, 0x6b3314, 0x0f0804],
  classroom: [0x1e140c, .03, 0x2a1a10, 0x120a05],
  void: [0x050203, .035, 0x0a0304, 0x020101],
  phone: [0x0a0806, .08, 0x0a0806, 0x050403],
};

// ---------- street: a lamp-lit street running to -z, with a doorway at the end ----------
const street = makeSet('street', 0, 0);
{ const tex = veinTex('#5a3a22', '#26150a', 46, 1, [10, 10]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: tex, roughness: .92 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; street.add(ground); }
function winTex(seed = 0, lit = .82) { return canvasTex(256, 512, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) if (rnd(r * 13 + c * 7.3 + seed) > lit) { g.fillStyle = `rgba(255,${170 + rnd(r + c) * 60 | 0},90,${.5 + rnd(r * c + 1) * .5})`; g.fillRect(14 + c * 40, 14 + r * 31, 22, 16); } }); }
{ const mat = new THREE.MeshStandardMaterial({ color: 0x3b2516, roughness: .9, emissive: 0xffffff, emissiveMap: winTex(), emissiveIntensity: .9 });
  for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, w = 3 + rnd(i * 2.3) * 4, h = 5 + rnd(i * 4.1) * 16, d = 3 + rnd(i * 6.7) * 4;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(side * (5.6 + w / 2 + rnd(i * 9.1) * 3 + (i > 40 ? 8 : 0)), h / 2, 8 - Math.floor(i / 2) * 4.2 - rnd(i) * 2); b.castShadow = b.receiveShadow = true; street.add(b); } }
function lamp(parent, x, z, power) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0x1a0f08, roughness: .6, metalness: .4 })); pole.position.y = 2.1; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); bulb.position.y = 4.15; g.add(bulb);
  const L = new THREE.PointLight(0xffb565, power, 16, 1.6); L.position.y = 4; g.add(L); return g; }
lamp(street, -4.2, -6, 30); lamp(street, 4.2, -20, 26); lamp(street, -4.2, -34, 22);
const doorGrp = new THREE.Group(); doorGrp.position.set(0, 0, -14); street.add(doorGrp);
const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: .95, transparent: true });
{ const wl = new THREE.Mesh(new THREE.BoxGeometry(5, 5.2, .4), wallMat); wl.position.set(-3.1, 2.6, 0); const wr = wl.clone(); wr.position.x = 3.1;
  const wt = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.9, .4), wallMat); wt.position.set(0, 3.75, 0); [wl, wr, wt].forEach(m => { m.castShadow = m.receiveShadow = true; doorGrp.add(m); }); }
const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c0f07, roughness: .5, metalness: .3, transparent: true });
[[-.6, 1.15, .08, 2.3], [.6, 1.15, .08, 2.3], [0, 2.32, 1.28, .08]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .5), frameMat); m.position.set(x, y, 0); doorGrp.add(m); });
const doorPivot = new THREE.Group(); doorPivot.position.set(-.56, 0, .02); doorGrp.add(doorPivot);
const doorMat = new THREE.MeshStandardMaterial({ color: 0x5b3318, roughness: .55, metalness: .1, transparent: true });
{ const d = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.26, .08), doorMat); d.position.set(.56, 1.13, 0); d.castShadow = true; doorPivot.add(d);
  const kb = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd8a24a, metalness: 1, roughness: .25 })); kb.position.set(1.0, 1.05, .07); doorPivot.add(kb); }
const doorLamp = new THREE.PointLight(0xffa850, 14, 7, 1.7); doorLamp.position.set(0, 2.75, .9); doorGrp.add(doorLamp);
{ const b = new THREE.Mesh(new THREE.BoxGeometry(.32, .1, .16), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); b.position.set(0, 2.62, .3); doorGrp.add(b); }
const streetKey = new THREE.SpotLight(0xffc888, 60, 30, .55, .6, 1.4); streetKey.position.set(3, 7, -8); streetKey.target.position.set(0, 0, -13); streetKey.castShadow = true; streetKey.shadow.mapSize.set(1024, 1024); street.add(streetKey, streetKey.target);
function resetStreet() { doorPivot.rotation.y = 0; doorMat.opacity = 1; wallMat.opacity = 1; frameMat.opacity = 1; doorGrp.visible = true; doorLamp.intensity = 14; }

// ---------- classroom: rows of desks, a blackboard, windows down one side ----------
// local frame: floor at y=0, front (blackboard) at z=-4, back wall z=+4, windows on x=+5
const CLS = makeSet('classroom', 80, 0);
const BOARD_LINES = (window.WORDS && WORDS.board) || ['', '', ''];   // three chalk lines, from words.js
const boardCv = document.createElement('canvas'); boardCv.width = 1408; boardCv.height = 448;
const boardTex = new THREE.CanvasTexture(boardCv); boardTex.colorSpace = THREE.SRGBColorSpace; boardTex.anisotropy = 8;
let boardKey = '';
function drawBoard(n, hi = -1, hk = 0) {   // n = characters written so far (across the three lines); hi = line to highlight, hk = 0..1
  const key = n.toFixed(1) + '|' + hi + '|' + hk.toFixed(2); if (key === boardKey) return; boardKey = key;
  const g = boardCv.getContext('2d'), w = 1408, h = 448; g.fillStyle = '#1d2a22'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${rnd(i) * .03})`; g.fillRect(rnd(i * 2) * w, rnd(i * 3) * h, 60 + rnd(i * 5) * 160, 2 + rnd(i * 7) * 8); }
  g.font = '700 84px "Kaiti SC","STKaiti","Songti SC",serif'; g.textBaseline = 'middle'; let left = n;
  BOARD_LINES.forEach((line, i) => { const m = Math.max(0, Math.min(line.length, left)); left -= line.length; if (m <= 0) return;
    const txt = line.slice(0, Math.ceil(m)), part = m - Math.floor(m);
    if (i === hi && hk > 0) { g.fillStyle = `rgba(240,192,106,${.25 * hk})`; g.fillRect(50, 90 + i * 135 - 58, g.measureText(line).width + 40, 116); }
    g.fillStyle = i === hi && hk > 0 ? `rgb(${lerp(240, 255, hk)},${lerp(238, 214, hk)},${lerp(225, 150, hk)})` : 'rgba(240,238,225,.92)';
    g.globalAlpha = 1; g.fillText(txt.slice(0, Math.floor(m)), 70, 90 + i * 135);
    if (part > 0 && Math.floor(m) < line.length) { g.globalAlpha = part; g.fillText(line.slice(0, Math.floor(m) + 1), 70, 90 + i * 135); g.globalAlpha = 1; } });
  boardTex.needsUpdate = true;
}
drawBoard(99);
const clsWallMat = [], clsBooks = [], clsTubes = [], clsLights = [];   // wall panels age as a ghost comes close (ageRoom)
{ const floorTex = canvasTex(512, 512, (g) => { g.fillStyle = '#4a3020'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${rnd(i) > .5 ? '90,60,38' : '40,24,14'},.6)`; g.fillRect(0, i * 32, 512, 30); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32 + 30, 512, 2); } }, [3, 3]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; CLS.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.3; CLS.add(ceil);
  // walls in panels so each can age on its own
  const panel = (w, h, x, y, z, ry) => { const m = new THREE.MeshStandardMaterial({ color: 0xcdb89a, roughness: .95 }); clsWallMat.push({ m, p: V(80 + x, y, z) });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; p.receiveShadow = true; CLS.add(p); return p; };
  for (let i = 0; i < 5; i++) panel(2, 3.3, -4 + i * 2, 1.65, -4, 0);           // front wall
  for (let i = 0; i < 5; i++) panel(2, 3.3, -4 + i * 2, 1.65, 4, Math.PI);      // back wall
  for (let i = 0; i < 4; i++) panel(2, 3.3, -5, 1.65, -3 + i * 2, Math.PI / 2); // door side
  // window wall: pillars between three tall windows
  for (let i = 0; i < 4; i++) panel(.8, 3.3, 5, 1.65, -3.6 + i * 2.4, -Math.PI / 2);
  for (let i = 0; i < 3; i++) { const sill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), new THREE.MeshStandardMaterial({ color: 0xcdb89a, roughness: .95 })); sill.position.set(5, .45, -2.4 + i * 2.4); sill.rotation.y = -Math.PI / 2; CLS.add(sill);
    const top = sill.clone(); top.position.y = 3.05; top.scale.y = .55; CLS.add(top);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshBasicMaterial({ color: 0xffc890, transparent: true, opacity: .16, depthWrite: false })); glass.position.set(5.01, 1.9, -2.4 + i * 2.4); glass.rotation.y = -Math.PI / 2; CLS.add(glass);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.04, 2.0, .04), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); bar.position.set(5, 1.9, -2.4 + i * 2.4); CLS.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, 1.6), bar.material); bar2.position.set(5, 1.9, -2.4 + i * 2.4); CLS.add(bar2); }
  // outside the windows: amber haze so the glass glows
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ color: 0xc87a3a, fog: false })); outside.position.set(8, 2, 0); outside.rotation.y = -Math.PI / 2; CLS.add(outside);
  // blackboard: three chalk lines, written out character by character via drawBoard()
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, map: boardTex }));
  board.position.set(0, 1.75, -3.97); CLS.add(board);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.6, .04), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .7 })); trim.position.set(0, 1.75, -3.995); CLS.add(trim);
  // desks: 4 columns x 5 rows, books on top
  const deskM = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: .7 }), legM = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: .5, metalness: .5 });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const x = -3 + c * 2, z = -1.6 + r * 1.2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, .04, .5), deskM); top.position.set(x, .74, z); top.castShadow = top.receiveShadow = true; CLS.add(top);
    for (const [dx, dz] of [[-.45, -.2], [.45, -.2], [-.45, .2], [.45, .2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.03, .74, .03), legM); l.position.set(x + dx, .37, z + dz); CLS.add(l); }
    const book = new THREE.Mesh(new THREE.BoxGeometry(.32, .05, .22), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: .9 })); book.position.set(x - .2 + rnd(r * 4 + c) * .3, .79, z); book.rotation.y = rnd(r + c * 3) - .5; CLS.add(book);
    clsBooks.push({ m: book, p: V(80 + x, .79, z) }); }
  // fluorescent tubes
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, .05, .08), new THREE.MeshBasicMaterial({ color: 0xfff4dc })); tube.position.set(-2.4 + i * 2.4, 3.22, -1.8 + j * 3.4); CLS.add(tube); clsTubes.push(tube); }
  for (let i = 0; i < 3; i++) { const L = new THREE.PointLight(0xffe8c8, 9, 9, 1.4); L.position.set(-2.4 + i * 2.4, 3.0, 0); CLS.add(L); clsLights.push(L); }
  const win = new THREE.SpotLight(0xffb070, 40, 16, .7, .7, 1.2); win.position.set(7.5, 3.2, 0); win.target.position.set(0, 0, 0); win.castShadow = true; win.shadow.mapSize.set(1024, 1024); CLS.add(win, win.target); }
const AGED = new THREE.Color(0x3a3524), BOOKAGED = new THREE.Color(0x4a3a1c);
function ageRoom(src, radius) {   // everything within radius of src ages: walls darken to mould, books yellow and rot
  clsWallMat.forEach(({ m, p }) => { const k = clamp(1 - (p.distanceTo(src) - radius) / 1.5); m.color.setHex(0xcdb89a).lerp(AGED, k); });
  clsBooks.forEach(({ m, p }) => { const k = clamp(1 - (p.distanceTo(src) - radius) / 1.2); m.material.color.setHex(0xe8dcc0).lerp(BOOKAGED, k); m.scale.y = 1 - .8 * clamp(k * 1.5 - .5); });
}
function resetClassroom() { ageRoom(V(1e4, 0, 0), 0); drawBoard(99); clsTubes.forEach(t => t.material.color.setHex(0xfff4dc)); clsLights.forEach(L => L.intensity = 9); }

// ---------- props that travel between sets ----------
function goldTex() {   // brushed gold with an engraved border and a round seal in the middle
  return canvasTex(512, 768, (g) => { const gr = g.createLinearGradient(0, 0, 512, 768); gr.addColorStop(0, '#fff0c8'); gr.addColorStop(.5, '#e6b866'); gr.addColorStop(1, '#b7832e'); g.fillStyle = gr; g.fillRect(0, 0, 512, 768);
    for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd(i) > .5 ? '255,245,220' : '120,80,20'},${.05 + rnd(i * 3) * .08})`; g.lineWidth = 1; const y = rnd(i * 7.1) * 768; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (rnd(i * 2) - .5) * 6); g.stroke(); }
    g.strokeStyle = 'rgba(90,55,12,.75)'; g.lineWidth = 10; g.strokeRect(26, 26, 460, 716); g.lineWidth = 3; g.strokeRect(48, 48, 416, 672);
    g.lineWidth = 6; g.beginPath(); g.arc(256, 384, 110, 0, 6.283); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(256, 384, 86, 0, 6.283); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(256 + Math.cos(a) * 30, 384 + Math.sin(a) * 30); g.lineTo(256 + Math.cos(a) * 80, 384 + Math.sin(a) * 80); g.stroke(); } });
}
const goldMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: goldTex(), metalness: 1, roughness: .2, envMapIntensity: 3.2 });
const goldBox = new THREE.Group(); scene.add(goldBox);
const PAN = [[0, 1, 0, 0, 0, 0], [0, -1, 0, Math.PI, 0, 0], [1, 0, 0, 0, 0, -Math.PI / 2], [-1, 0, 0, 0, 0, Math.PI / 2], [0, 0, 1, Math.PI / 2, 0, 0], [0, 0, -1, -Math.PI / 2, 0, 0]].map(d => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, .06, 2.4), goldMat); m.userData.d = d; m.castShadow = true; goldBox.add(m); return m; });
const PAN_HALF = [.8, 1.2, .8], PAN_SCL = [[1, 1, .667], [1, 1, .667], [1.5, 1, .667], [1.5, 1, .667], [1, 1, 1], [1, 1, 1]];
function goldPanels(far) { PAN.forEach((m, i) => { const [dx, dy, dz, rx, ry, rz] = m.userData.d, f = typeof far === 'function' ? far(i) : far;
  m.rotation.set(rx, ry, rz); m.scale.set(...PAN_SCL[i]); m.position.set(dx * (PAN_HALF[0] + f), dy * (PAN_HALF[1] + f), dz * (PAN_HALF[2] + f)); }); }
const goldGlow = new THREE.PointLight(0xffc060, 0, 9, 1.5); goldBox.add(goldGlow);
const goldKey = new THREE.PointLight(0xffe2b8, 0, 14, 1.4); scene.add(goldKey);
// revival gauge: an arc that closes around a host
const gaugeMat = new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: .9, side: THREE.DoubleSide });
const gaugeBase = new THREE.Mesh(new THREE.TorusGeometry(1.05, .012, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: .25 }));
let gauge = new THREE.Mesh(new THREE.TorusGeometry(1.05, .03, 8, 96, .01), gaugeMat);
const gaugeGrp = new THREE.Group(); gaugeGrp.add(gaugeBase, gauge); scene.add(gaugeGrp);
let gaugeK = -1; function setGauge(k) { k = Math.max(.001, k); if (Math.abs(k - gaugeK) < .002) return; gaugeK = k; gaugeGrp.remove(gauge); gauge.geometry.dispose();
  gauge = new THREE.Mesh(new THREE.TorusGeometry(1.05, .03, 8, 96, k * Math.PI * 2), gaugeMat); gauge.rotation.z = Math.PI / 2; gaugeGrp.add(gauge); }
function showGauge(pos, k, col = 0xff5a2a) { gaugeGrp.visible = true; gaugeGrp.position.copy(pos); gaugeGrp.quaternion.copy(camera.quaternion); gaugeMat.color.setHex(col); setGauge(k); }
// dark orbs (ghosts inside a body), a halo ring, a light path
const orbs = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(.055, 20, 12), new THREE.MeshBasicMaterial({ color: 0x120604 }));
  const h = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 12), new THREE.MeshBasicMaterial({ color: [0x5a1a40, 0x7a1a0c, 0x1a3a5a][i], transparent: true, opacity: .32, depthWrite: false })); m.add(h); scene.add(m); return m; });
const beam = new THREE.Mesh(new THREE.TorusGeometry(.34, .008, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0 })); scene.add(beam);
const path = new THREE.Mesh(new THREE.PlaneGeometry(.42, 3.2), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
path.rotation.x = -Math.PI / 2; scene.add(path);
// blood-red eyes that open on a body: a white-red ball with a dark pupil and a glow
const EYES = Array.from({ length: 8 }, () => { const g = new THREE.Group(); scene.add(g);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff3018 })); g.add(ball);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(.018, 20), new THREE.MeshBasicMaterial({ color: 0x120000 })); pupil.position.z = .049; g.add(pupil);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(.4, .4), new THREE.MeshBasicMaterial({ map: dotTex(.2), color: 0xff2a10, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(glow);
  return { g, ball, pupil, glow }; });
function showEye(i, pos, open, s = 1, lookAt = null) { const e = EYES[i]; e.g.visible = open > .01; if (!e.g.visible) return;
  e.g.position.copy(pos); e.g.quaternion.copy(camera.quaternion); e.g.scale.set(s, s * lerp(.06, 1, open), s); e.glow.material.opacity = .6 * open; }
function resetProps() { [goldBox, gaugeGrp, beam, path, ...orbs, ...EYES.map(e => e.g)].forEach(o => o.visible = false); goldGlow.intensity = 0; goldKey.intensity = 0; goldMat.emissive.setRGB(0, 0, 0); }

// ---------- the void: a black space whose whole back wall is one image (the 'back' kind in world.js) ----------
const VOID = makeSet('void', -80, 0);
const voidFade = canvasTex(64, 256, (g) => { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#000'); gr.addColorStop(.18, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); });
const voidBack = new THREE.Mesh(new THREE.PlaneGeometry(48, 27), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, toneMapped: false, alphaMap: voidFade, depthWrite: false }));
voidBack.position.set(0, 10.6, -22); VOID.add(voidBack);
{ // the floor fades out before the backdrop, so the tree's roots run on into the ground instead of being cut off at y=0
  const flFade = canvasTex(16, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#000'); gr.addColorStop(.2, '#000'); gr.addColorStop(.36, '#fff'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: veinTex('#140707', '#050101', 40, 9, [6, 6]), roughness: 1, transparent: true, alphaMap: flFade, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; VOID.add(fl);
  const red = new THREE.PointLight(0xff3018, 20, 14, 1.6); red.position.set(0, 3, -6); VOID.add(red); }
function voidImage(name) { voidBack.scale.setScalar(1); voidBack.position.set(0, 10.6, -22); const t = IMG[name]; if (t && voidBack.material.map !== t) { voidBack.material.map = t; voidBack.material.needsUpdate = true; } }

// ---------- a phone showing a post: a photo (WCONF.phonePhoto) and an audio file's bars ----------
const PHONE = makeSet('phone', 0, 60);
const phoneScreenCv = document.createElement('canvas'); phoneScreenCv.width = 540; phoneScreenCv.height = 1080;
const phoneScreenTex = new THREE.CanvasTexture(phoneScreenCv); phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
{ const body = new THREE.Mesh(new THREE.BoxGeometry(.78, 1.6, .06), new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: .3, metalness: .6 })); body.position.y = 1.2; PHONE.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.72, 1.52), new THREE.MeshBasicMaterial({ map: phoneScreenTex, toneMapped: false })); scr.position.set(0, 1.2, .031); PHONE.add(scr);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: veinTex('#2a1a10', '#120a05', 30, 4, [4, 4]), roughness: .9 })); desk.rotation.x = -Math.PI / 2; PHONE.add(desk);
  const glow = new THREE.PointLight(0xbfd6ff, 3, 4, 1.5); glow.position.set(0, 1.3, .6); PHONE.add(glow); }
function drawPhone(t, photoK, playK, wave) {   // photoK: photo fades in; playK: audio bar progress; wave: knock pulse 0..1
  const g = phoneScreenCv.getContext('2d'), w = 540, h = 1080; g.fillStyle = '#101216'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1b1f27'; g.fillRect(0, 0, w, 110); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(30, 50, 180, 14); g.fillRect(30, 76, 110, 10);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(30, 140 + i * 26, 480 - i * 60, 12); }
  const ph = IMG[(window.WCONF || {}).phonePhoto || 'phone']; if (ph && ph.image) { g.globalAlpha = photoK; g.drawImage(ph.image, 30, 260, 480, 360); g.globalAlpha = 1; }
  g.fillStyle = '#1b1f27'; g.fillRect(30, 660, 480, 110); g.fillStyle = '#e8c47a'; g.beginPath(); g.moveTo(62, 690); g.lineTo(62, 740); g.lineTo(100, 715); g.fill();
  for (let i = 0; i < 40; i++) { const x = 130 + i * 9, on = i / 40 < playK, hgt = 10 + 34 * Math.abs(Math.sin(i * 1.7)) * (.4 + .6 * rnd(i)) * (on ? 1 + 1.2 * wave : 1);
    g.fillStyle = on ? '#e8c47a' : 'rgba(255,255,255,.25)'; g.fillRect(x, 715 - hgt / 2, 5, hgt); }
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(30, 810 + i * 40, 480 - (i % 3) * 90, 12); }
  phoneScreenTex.needsUpdate = true;
}

// ---------- stage: an endless dark-amber floor under one soft spotlight, for rules and diagrams ----------
const STAGE = makeSet('stage', 0, -200);
SET_AIR.stage = [0x1a0d06, .03, 0x3a1c0c, 0x0a0503];
{ const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: veinTex('#3a2414', '#1a0d06', 50, 21, [12, 12]), roughness: .95 }));
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; STAGE.add(fl);
  const sp = new THREE.SpotLight(0xffc888, 80, 26, .5, .8, 1.3); sp.position.set(0, 10, 2); sp.target.position.set(0, 0, 0); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); STAGE.add(sp, sp.target); }
const SZ = -200;   // stage centre z
// a glowing loop on the floor: the fixed route of a ghost's rule
const ruleLoop = new THREE.Mesh(new THREE.TorusGeometry(2.2, .025, 8, 160), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
ruleLoop.rotation.x = -Math.PI / 2; ruleLoop.position.set(0, .02, SZ); scene.add(ruleLoop);
const ruleNodes = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true }));
  const a = i / 4 * Math.PI * 2; m.position.set(Math.cos(a) * 2.2, .09, SZ + Math.sin(a) * 2.2); scene.add(m); return m; });
// ghost domain: a red translucent dome
const domain = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a14, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
const domainEdge = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 8, 128), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: .9 })); domainEdge.rotation.x = -Math.PI / 2;
const domainGrp = new THREE.Group(); domainGrp.add(domain, domainEdge); scene.add(domainGrp);
function showDomain(pos, r, op = 1) { domainGrp.visible = r > .01; domainGrp.position.copy(pos); domainGrp.scale.setScalar(r); domain.material.opacity = .18 * op; domainEdge.material.opacity = .9 * op; }
const _resetProps0 = resetProps;
resetProps = function () { _resetProps0(); ruleLoop.material.opacity = 0; ruleNodes.forEach(n => n.visible = false); domainGrp.visible = false; };

// ---------- a long dark arm reaching out of a body ----------
const armM = new THREE.MeshBasicMaterial({ color: 0x0a0a12 }), armGlowM = new THREE.MeshBasicMaterial({ color: 0x2a3a6a, transparent: true, opacity: .35, depthWrite: false });
const ARM = Array.from({ length: 28 }, () => { const a = new THREE.Mesh(CYL, armM), b = new THREE.Mesh(CYL, armGlowM); scene.add(a, b); return [a, b]; });
function showArm(from, to, k, t, lift = .5) {   // k = 0..1 how far it has reached
  const n = ARM.length, pts = []; for (let i = 0; i <= n; i++) { const f = i / n * k, p = from.clone().lerp(to, f);
    p.y += Math.sin(f * Math.PI) * lift + Math.sin(t * 3 + f * 9) * .03; p.x += Math.sin(t * 2.3 + f * 7) * .03; pts.push(p); }
  ARM.forEach(([a, b], i) => { a.visible = b.visible = k > .01; if (!a.visible) return; const r = lerp(.035, .022, i / n); bone(a, pts[i], pts[i + 1], r); bone(b, pts[i], pts[i + 1], r * 2.2); });
  return pts[n];
}
const _resetProps1 = resetProps; resetProps = function () { _resetProps1(); ARM.forEach(([a, b]) => a.visible = b.visible = false); };
