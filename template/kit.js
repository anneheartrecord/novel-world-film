// ===== kit: renderer, helpers, figures, particles, cards, labels, overlay =====
// Everything is a pure function of t: no requestAnimationFrame, no state carried between frames.
const $ = id => document.getElementById(id), W = 1920, H = 1080;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eout = k => 1 - Math.pow(1 - k, 3);
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const bump = (t, a, up, hold, down) => ss(a, a + up, t) * (1 - ss(a + up + hold, a + up + hold + down, t));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flick = (t, rate = 30, seed = 1) => rnd(Math.floor(t * rate) * 1.37 + seed);

// ===== renderer =====
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, W / H, .1, 600);
scene.fog = new THREE.FogExp2(0x2b1709, .042);
function atmos(fogHex, dens, skyLow, skyHigh) {   // per set: fog colour and density, sky gradient
  scene.fog.color.setHex(fogHex); scene.fog.density = dens; sky.material.uniforms.lo.value.setHex(skyLow ?? fogHex); sky.material.uniforms.hi.value.setHex(skyHigh ?? 0x0f0804);
}
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { lo: { value: new THREE.Color(0x6b3314) }, hi: { value: new THREE.Color(0x0f0804) } },
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 lo, hi; varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(lo, hi, smoothstep(-.02,.38,h)),1.); }' }));
scene.add(sky);

// env map so metal (gold, nails) has something to reflect
{ const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 n = normalize(p); float h = n.y, az = atan(n.z, n.x); vec3 c = vec3(.035,.02,.012); c += vec3(.9,.55,.25) * smoothstep(.12,.0,abs(h-.04)) * .35; c += vec3(1.,.88,.66) * smoothstep(.97,1.,cos(az*3.+.4)) * smoothstep(-.05,.25,h) * smoothstep(.75,.45,h) * 3.; c += vec3(1.,.92,.78) * smoothstep(.8,.95,h) * 2.2; gl_FragColor = vec4(c,1.); }' })));
  scene.environment = pm.fromScene(es, .02).texture; }
const hemi = new THREE.HemisphereLight(0x8a5a32, 0x1a0c05, .55); scene.add(hemi);

// ===== canvas textures =====
function canvasTex(w, h, draw, repeat) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }
function veinTex(bg, ink, n, seed, repeat) {   // dark earth with winding vein lines (the reference's floor pattern)
  return canvasTex(1024, 1024, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = ink; g.lineCap = 'round';
    for (let k = 0; k < n; k++) { let x = rnd(k * 3.1 + seed) * 1024, y = rnd(k * 7.7 + seed) * 1024, a = rnd(k * 1.3 + seed) * 6.28;
      g.lineWidth = 2 + rnd(k * 5.1) * 7; g.globalAlpha = .35 + rnd(k * 2.2) * .5; g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 90; i++) { a += (rnd(k * 100 + i + seed) - .5) * .9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); } }, repeat);
}
function dotTex(soft) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); }
const IMG = {};   // image textures from assets/, loaded before the first frame
const imgLoader = new THREE.TextureLoader();
function loadImg(name, file) { return new Promise(res => imgLoader.load(file, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; IMG[name] = t; res(); }, undefined, () => res())); }

// ===== stick figures: glowing ring head + line limbs =====
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10, 1), SPH = new THREE.SphereGeometry(1, 12, 8), UP = V(0, 1, 0);
const FIGS = [];
function makeFig(o) {
  const g = new THREE.Group(); scene.add(g);
  const coreM = new THREE.MeshBasicMaterial({ color: o.core, transparent: true });
  const haloM = new THREE.MeshBasicMaterial({ color: o.halo, transparent: true, opacity: o.haloOp, depthWrite: false, blending: o.dark ? THREE.NormalBlending : THREE.AdditiveBlending });
  const segs = []; for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(CYL, coreM), h = new THREE.Mesh(CYL, haloM); g.add(c, h); segs.push([c, h]); }
  const jts = []; for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(SPH, coreM); g.add(c); jts.push(c); }
  const head = new THREE.Group(); g.add(head);
  const hc = new THREE.Mesh(new THREE.TorusGeometry(.17, .032, 12, 48), coreM), hh = new THREE.Mesh(new THREE.TorusGeometry(.17, .085, 12, 48), haloM); head.add(hc, hh);
  // optional portrait inside the head ring (a disc with an image)
  const faceM = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const face = new THREE.Mesh(new THREE.CircleGeometry(.152, 48), faceM); face.position.z = -.002; head.add(face);
  const f = { g, segs, jts, head, hc, hh, face, faceM, coreM, haloM, r: o.r || .03, hr: o.hr || .075, o };
  FIGS.push(f); return f;
}
const P = (head, neck, hip, le, lh, re, rh, lk, lf, rk, rf) => ({ head, neck, hip, le, lh, re, rh, lk, lf, rk, rf });
const POSES = {
  stand: P([0, 1.62, 0], [0, 1.42, 0], [0, .9, 0], [-.2, 1.16, 0], [-.26, .9, .02], [.2, 1.16, 0], [.26, .9, .02], [-.1, .47, .02], [-.15, .02, 0], [.1, .47, .02], [.15, .02, 0]),
  knock: P([0, 1.62, .02], [0, 1.42, 0], [0, .9, 0], [-.2, 1.16, 0], [-.26, .9, .02], [.22, 1.3, .2], [.18, 1.5, .42], [-.1, .47, .04], [-.15, .02, 0], [.1, .47, -.02], [.15, .02, -.1]),
  power: P([0, 1.64, .02], [0, 1.43, 0], [0, .9, 0], [-.24, 1.2, .05], [-.34, .98, .1], [.26, 1.48, .12], [.3, 1.78, .3], [-.12, .47, .06], [-.2, .02, .05], [.12, .47, -.04], [.2, .02, -.12]),
  slump: P([0, 1.2, .3], [0, 1.08, .18], [0, .55, 0], [-.22, .8, .2], [-.24, .42, .3], [.22, .8, .2], [.24, .42, .3], [-.14, .42, .36], [-.16, .02, .1], [.14, .42, .36], [.16, .02, .1]),
  tall: P([0, 1.74, 0], [0, 1.52, 0], [0, .96, 0], [-.16, 1.2, .04], [-.18, .86, .08], [.16, 1.2, .04], [.18, .86, .08], [-.09, .48, 0], [-.11, .02, 0], [.09, .48, 0], [.11, .02, 0]),
  sit: P([0, 1.2, .02], [0, 1.0, 0], [0, .5, 0], [-.2, .76, .08], [-.18, .74, .32], [.2, .76, .08], [.18, .74, .32], [-.1, .5, .4], [-.12, .04, .44], [.1, .5, .4], [.12, .04, .44]),
  point: P([0, 1.62, 0], [0, 1.42, 0], [0, .9, 0], [-.2, 1.16, 0], [-.26, .9, .02], [.3, 1.4, .06], [.62, 1.56, .1], [-.1, .47, .02], [-.15, .02, 0], [.1, .47, .02], [.15, .02, 0]),
  write: P([.04, 1.62, -.04], [0, 1.42, 0], [0, .9, 0], [-.2, 1.16, 0], [-.26, .9, .02], [.22, 1.36, -.14], [.3, 1.6, -.34], [-.1, .47, .02], [-.15, .02, 0], [.1, .47, .02], [.15, .02, 0]),
  hang: P([0, -1.62, 0], [0, -1.42, 0], [0, -.9, 0], [-.2, -1.16, 0], [-.3, -1.5, .02], [.2, -1.16, 0], [.3, -1.5, .02], [-.1, -.47, .02], [-.12, -.02, 0], [.1, -.47, .02], [.12, -.02, 0]),
  hug: P([0, 1.58, .06], [0, 1.4, .02], [0, .9, 0], [-.22, 1.2, .14], [-.12, 1.1, .3], [.22, 1.2, .14], [.12, 1.1, .3], [-.1, .47, .02], [-.15, .02, 0], [.1, .47, .02], [.15, .02, 0]),
  walk1: P([0, 1.62, .03], [0, 1.42, .02], [0, .9, 0], [-.2, 1.16, -.08], [-.24, .92, -.2], [.2, 1.16, .08], [.24, .92, .2], [-.1, .48, .14], [-.12, .04, .26], [.1, .46, -.08], [.12, .06, -.26]),
  walk2: P([0, 1.62, .03], [0, 1.42, .02], [0, .9, 0], [-.2, 1.16, .08], [-.24, .92, .2], [.2, 1.16, -.08], [.24, .92, -.2], [-.1, .46, -.08], [-.12, .06, -.26], [.1, .48, .14], [.12, .04, .26]),
};
const SEG = [['neck', 'hip'], ['neck', 'le'], ['le', 'lh'], ['neck', 're'], ['re', 'rh'], ['hip', 'lk'], ['lk', 'lf'], ['hip', 'rk'], ['rk', 'rf']], JT = ['neck', 'hip', 'le', 're', 'lk', 'rk'];
const _d = V(0, 0, 0);
function bone(m, a, b, r) { _d.subVectors(b, a); const L = _d.length(); m.position.copy(a).addScaledVector(_d, .5); m.quaternion.setFromUnitVectors(UP, _d.normalize()); m.scale.set(r, L, r); }
function pose(f, A, B, k = 0, jitter = 0, t = 0) {   // blend pose A -> B by k; jitter = a ghost's twitch
  const Q = {}; for (const n in POSES.stand) { const a = POSES[A][n], b = POSES[B][n]; Q[n] = V(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
    if (jitter) { const q = Math.floor(t * 9); Q[n].x += (rnd(q * 3.1 + n.length) - .5) * jitter; Q[n].z += (rnd(q * 5.3 + n.length * 2) - .5) * jitter; } }
  SEG.forEach(([p, q], i) => { bone(f.segs[i][0], Q[p], Q[q], f.r); bone(f.segs[i][1], Q[p], Q[q], f.hr); });
  JT.forEach((n, i) => { f.jts[i].position.copy(Q[n]); f.jts[i].scale.setScalar(f.r * 1.05); });
  f.head.position.copy(Q.head); f.Q = Q;
  f.g.updateMatrixWorld(); const pq = new THREE.Quaternion(); f.g.getWorldQuaternion(pq); f.head.quaternion.copy(pq.invert().multiply(camera.quaternion));
}
function walk(f, t, speed = 2.2) { const ph = (Math.sin(t * speed * Math.PI) + 1) / 2; pose(f, 'walk1', 'walk2', ph, 0, t); }
function place(f, x, y, z, ry = 0, s = 1) { f.g.visible = true; f.g.position.set(x, y, z); f.g.rotation.set(0, ry, 0); f.g.scale.setScalar(s); }
const FACECROP = new Map();   // a face crop of a portrait for the head disc: the upper middle of the image
function faceOn(f, tex, op = 1, crop = [.5, .42, .46]) { if (!tex) return;   // crop = [centre x, centre y from the top, size]
  const key = tex.uuid + crop.join(); let ft = FACECROP.get(key);
  if (!ft) { ft = tex.clone(); ft.needsUpdate = true; ft.repeat.set(crop[2], crop[2]); ft.offset.set(crop[0] - crop[2] / 2, 1 - crop[1] - crop[2] / 2); FACECROP.set(key, ft); }
  if (f.faceM.map !== ft) { f.faceM.map = ft; f.faceM.needsUpdate = true; } f.faceM.opacity = op; }
const FIGDEF = { core: 0xfff1d8, halo: 0xffb85a, haloOp: .12 }, GHOSTDEF = { core: 0x0d0604, halo: 0x4a0f08, haloOp: .55, dark: true, r: .034, hr: .09 };
function resetFig(f) { const o = f.o; f.g.visible = false; f.g.scale.setScalar(1); f.coreM.color.setHex(o.core); f.haloM.color.setHex(o.halo); f.haloM.opacity = o.haloOp; f.coreM.opacity = 1; f.faceM.opacity = 0; }

// ===== particles: warm dust everywhere, dark smoke around ghosts =====
const DUST = 700, dustG = new THREE.BufferGeometry(), dustP = new Float32Array(DUST * 3);
dustG.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ size: .07, map: dotTex(.3), color: 0xffb870, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);
function drawDust(t, col = 0xffb870, op = .8) { dust.material.color.setHex(col); dust.material.opacity = op; const p = camera.position;
  for (let i = 0; i < DUST; i++) { dustP[i * 3] = p.x + ((rnd(i * 1.1) - .5) * 14 + Math.sin(t * .2 + i) * .3); dustP[i * 3 + 1] = p.y - 2 + (rnd(i * 2.3) * 5 + t * .05 * (1 + rnd(i))) % 5;
    dustP[i * 3 + 2] = p.z - 7 + (rnd(i * 3.7) - .5) * 14; } dustG.attributes.position.needsUpdate = true; }
const SMOKE = 420, smG = new THREE.BufferGeometry(), smP = new Float32Array(SMOKE * 3);
smG.setAttribute('position', new THREE.BufferAttribute(smP, 3));
const smoke = new THREE.Points(smG, new THREE.PointsMaterial({ size: .55, map: dotTex(.15), color: 0x080302, transparent: true, opacity: .5, depthWrite: false })); scene.add(smoke);
function drawSmoke(t, c, spread = .55, rise = 1, k = 1) { smoke.visible = true;
  for (let i = 0; i < SMOKE; i++) { const ph = (t * .25 * rise + rnd(i * 3.7)) % 1, a = rnd(i * 1.9) * 6.28 + t * .3, r = spread * (.3 + rnd(i * 5.3)) * (1 + ph * .6) * k;
    smP[i * 3] = c.x + Math.cos(a) * r; smP[i * 3 + 1] = c.y + ph * 2.2 * rise; smP[i * 3 + 2] = c.z + Math.sin(a) * r; }
  smG.attributes.position.needsUpdate = true; smoke.material.opacity = .5 * k; }

// ===== cards: a framed image that floats in the scene and faces the camera =====
function roundMask(r = .06) { return canvasTex(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; const R = r * 256; g.beginPath(); g.roundRect(4, 4, 248, 248, R); g.fill(); }); }
const MASK = roundMask(.05);
function makeCard(w, h, framed = true) {
  const g = new THREE.Group(); scene.add(g);
  const m = new THREE.MeshBasicMaterial({ transparent: true, alphaMap: MASK, depthWrite: false, toneMapped: false });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.add(pic);
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(w + .05, h + .05), new THREE.MeshBasicMaterial({ color: 0xf0c06a, transparent: true, alphaMap: MASK, depthWrite: false, opacity: .9 }));
  fr.position.z = -.003; fr.visible = framed; g.add(fr);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.5), new THREE.MeshBasicMaterial({ map: dotTex(.25), color: 0xffa040, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.z = -.01; g.add(glow);
  return { g, pic, m, fr, glow, w, h };
}
function showCard(cd, tex, op, pos, s = 1, face = true) { cd.g.visible = op > .001; if (!cd.g.visible) return; if (tex && cd.m.map !== tex) { cd.m.map = tex; cd.m.needsUpdate = true; }
  cd.g.position.copy(pos); cd.g.scale.setScalar(s); if (face) cd.g.quaternion.copy(camera.quaternion);
  cd.m.opacity = op; cd.fr.material.opacity = .9 * op; cd.glow.material.opacity = .25 * op; }

// ===== labels: little ringed tags projected from 3D =====
const _p = V(0, 0, 0), LABEL_ON = new Set();
function label(id, text, op, pos, red = false, dy = 0) {
  let el = $('lb_' + id); if (!el) { el = document.createElement('div'); el.id = 'lb_' + id; $('labs').appendChild(el); }
  if (op <= .001) { el.style.opacity = 0; return; }
  const cls = 'lab' + (red ? ' red' : ''); if (el.className !== cls) el.className = cls;
  const html = `<span class="o"></span>${text}`; if (el.innerHTML !== html) el.innerHTML = html;
  _p.copy(pos).project(camera); el.style.left = ((_p.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - _p.y) / 2 * H + dy) + 'px'; el.style.opacity = op; LABEL_ON.add(id);
}
function clearLabels() { document.querySelectorAll('#labs .lab').forEach(el => el.style.opacity = 0); LABEL_ON.clear(); }
// big gold number in the top right (only for numbers from the fact sheet)
function bigNum(text, small, op) { const el = $('num'); if (op <= .001) { el.style.opacity = 0; return; }
  const html = `${text}<small>${small || ''}</small>`; if (el.innerHTML !== html) el.innerHTML = html; el.style.opacity = op; }

// ===== camera =====
function look(px, py, pz, lx, ly, lz, fov = 34) { camera.position.set(px, py, pz); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(); }
// orbit around a point: angle a (radians), radius r, height y
function orbit(cx, cy, cz, a, r, y, ly = cy, fov = 34) { look(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, cx, ly, cz, fov); }

// ===== bloom: a blurred, thresholded copy of the frame screened on top =====
const bc = $('bloom'), bx = bc.getContext('2d');
function bloom(s = 1) { bx.clearRect(0, 0, 960, 540); bx.filter = 'brightness(.8) contrast(2.4) blur(9px)'; bx.drawImage($('c'), 0, 0, 960, 540); bc.style.opacity = .8 * s; }
// film grain: a fixed noise tile shifted per frame
{ const cv = document.createElement('canvas'); cv.width = cv.height = 256; const gx = cv.getContext('2d'), id = gx.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = rnd(i * .37) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  gx.putImageData(id, 0, 0); $('grain').style.backgroundImage = `url(${cv.toDataURL()})`; }
function grainAt(t) { $('grain').style.backgroundPosition = `${(flick(t, 24, 1) * 256) | 0}px ${(flick(t, 24, 2) * 256) | 0}px`; }
