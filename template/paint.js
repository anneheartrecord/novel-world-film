// ===== painted backdrops: one silhouette scene per place, drawn on a canvas when its generated image is missing =====
// The void camera sees roughly canvas y 400–890 (the bottom 18% fades into the floor), so subjects sit around y 450–860.
const PAINTED = {};
function rgba(n, a) { return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
const PW = 1920, PH = 1080, GY = 862;
const PT = {
  sky(g, top, hor, low = 0x050202) { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, rgba(top, 1)); gr.addColorStop(.6, rgba(hor, 1)); gr.addColorStop(.8, rgba(low, 1)); gr.addColorStop(1, rgba(low, 1)); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); },
  glow(g, x, y, r, col, a = 1, sy = 1) { g.save(); g.translate(x, y); g.scale(1, sy); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(.35, rgba(col, a * .45)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); },
  // a dark shape with a coloured rim of light around it
  sil(g, rim, blur, path, fill = '#070403') { g.save(); g.shadowColor = rim; g.shadowBlur = blur; g.fillStyle = fill; g.beginPath(); path(g); g.fill(); g.restore(); },
  fill(g, fill, path) { g.save(); g.fillStyle = fill; g.beginPath(); path(g); g.fill(); g.restore(); },
  grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; },
  fog(g, y, h, col, a) { const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(.5, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, y - h, PW, 2 * h); },
  embers(g, n, col, seed, x0 = 0, y0 = 300, x1 = PW, y1 = GY, r = 3) { for (let i = 0; i < n; i++) { const x = x0 + rnd(seed + i * 3.7) * (x1 - x0), y = y0 + rnd(seed + i * 9.1) * (y1 - y0);
    PT.glow(g, x, y, r * (1 + 2 * rnd(seed + i * 1.3)), col, .5 + .5 * rnd(seed + i * 5.9)); } },
  windows(g, x, y, w, h, seed, p, col = 0xffb860, cw = 10, ch = 14) { for (let r = 0; r * (ch + 10) + ch < h; r++) for (let c = 0; c * (cw + 9) + cw < w; c++)
    if (rnd(seed + r * 13.1 + c * 7.3) < p) { g.fillStyle = rgba(col, .45 + .5 * rnd(seed + r + c * 2.1)); g.fillRect(x + 6 + c * (cw + 9), y + 8 + r * (ch + 10), cw, ch); } },
  skyline(g, seed, yb, hmin, hmax, fill = '#060404', p = .12, col = 0xffb860, x0 = -40, x1 = PW + 40) { let x = x0, i = 0;
    while (x < x1) { const w = 60 + rnd(seed + i * 3.3) * 110, h = hmin + rnd(seed + i * 5.1) * (hmax - hmin); g.fillStyle = fill; g.fillRect(x, yb - h, w + 2, h + 4);
      if (p > 0) PT.windows(g, x, yb - h, w, h, seed + i * 17, p, col); x += w; i++; } },
  // a standing human silhouette, feet at (x, yb), h tall; headless drops the head
  person(g, x, yb, h, headless) { const s = h / 100;
    if (!headless) { g.moveTo(x + 7.5 * s, yb - 91 * s); g.arc(x, yb - 91 * s, 7.5 * s, 0, Math.PI * 2); }
    g.moveTo(x - 12 * s, yb - 80 * s); g.quadraticCurveTo(x, yb - 84 * s, x + 12 * s, yb - 80 * s); g.lineTo(x + 13 * s, yb - 46 * s); g.lineTo(x + 9 * s, yb - 46 * s);
    g.lineTo(x + 7 * s, yb); g.lineTo(x + 2 * s, yb); g.lineTo(x, yb - 42 * s); g.lineTo(x - 2 * s, yb); g.lineTo(x - 7 * s, yb); g.lineTo(x - 9 * s, yb - 46 * s); g.lineTo(x - 13 * s, yb - 46 * s); g.closePath(); },
  finish(g, seed) { const v = g.createRadialGradient(PW / 2, PH * .55, PH * .35, PW / 2, PH * .55, PW * .62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.78)'); g.fillStyle = v; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 26000; i++) { const x = rnd(seed + i * 1.17) * PW, y = rnd(seed + i * 2.31) * PH, l = rnd(seed + i * 3.7); g.fillStyle = l > .5 ? `rgba(255,235,210,${(l - .5) * .09})` : `rgba(0,0,0,${(.5 - l) * .22})`; g.fillRect(x, y, 2, 2); } },
};
// a Chinese coffin seen from the side: high at the head end (right), lid bowed
function coffinPath(g, x, y, w, h) { g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w * 1.02, y - h); g.quadraticCurveTo(x + w * .55, y - h * 1.22, x + w * .02, y - h * .78); g.closePath(); }
function doorAt(g, cx, w, h, face, rim, slit) { const x = cx - w / 2, y = GY - h;
  PT.sil(g, rgba(rim, .9), 40, (g) => g.rect(x - 14, y - 14, w + 28, h + 14), '#0a0605');
  g.fillStyle = face; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 4; g.strokeRect(x + 18, y + 18, w - 36, h * .42); g.strokeRect(x + 18, y + h * .5, w - 36, h * .44);
  PT.glow(g, x + w * .82, y + h * .55, 10, 0xffe0a0, 1); g.fillStyle = rgba(slit, .95); g.fillRect(x + w - 6, y + 6, 6, h - 6);
  PT.glow(g, x + w, y + h * .5, h * .55, slit, .35, 1.6); PT.glow(g, cx, GY + 8, w * .9, slit, .3, .12); }

const PAINT = {
  haze(g) { PT.sky(g, 0x0a1218, 0x3a5468, 0x05070a); PT.glow(g, 960, 560, 760, 0x7a9ab8, .6, .6);
    // a starving giant made of haze leaning over the city: head, hunched torso, two long arms reaching down
    const body = [[960, 470, 72], [960, 560, 96], [915, 630, 104], [1005, 630, 104], [960, 710, 112], [960, 790, 104]];
    const arm = (sx, dir) => Array.from({ length: 10 }, (_, i) => [sx + dir * (40 + i * 30), 570 + i * 32 + 6 * Math.sin(i), 46 - i * 2.5]);
    PT.sil(g, 'rgba(170,205,240,.85)', 50, (g) => [...body, ...arm(880, -1), ...arm(1040, 1)].forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }), '#04070c');
    for (let i = 0; i < 24; i++) PT.glow(g, 760 + rnd(i * 3.3) * 400, 410 + rnd(i * 5.7) * 400, 50 + 50 * rnd(i), 0x02040a, .5);
    PT.glow(g, 935, 462, 22, 0xd8f0ff, 1); PT.glow(g, 985, 462, 22, 0xd8f0ff, 1);
    PT.skyline(g, 11, GY, 70, 200, '#05070a', .12, 0xffc070); g.fillStyle = '#05070a'; g.fillRect(0, GY, PW, PH - GY); PT.fog(g, 740, 90, 0x3a5468, .45); PT.fog(g, 860, 60, 0x1a2a36, .5); PT.embers(g, 80, 0x9fb8d0, 5, 0, 200, PW, 860, 2); },
  church(g) { PT.sky(g, 0x1a0804, 0x8a3a10, 0x0c0402);
    [[380, 640, 300], [1540, 600, 330], [700, 780, 200], [1260, 470, 230], [1720, 780, 180]].forEach(([x, y, r]) => { PT.glow(g, x, y, r * 1.6, 0xff6a20, .55); PT.glow(g, x, y, r * .7, 0xffb050, .8); PT.glow(g, x, y, r * .3, 0xfff0c0, .9); PT.glow(g, x, y - r * 1.1, r, 0x120604, .8); });
    PT.sil(g, 'rgba(255,140,60,.95)', 50, (g) => { g.rect(740, 560, 440, 310); g.moveTo(740, 560); g.lineTo(960, 470); g.lineTo(1180, 560); g.rect(890, 330, 140, 240); g.moveTo(880, 335); g.lineTo(960, 120); g.lineTo(1040, 335);
      [740, 1180].forEach(x => { g.rect(x - 22, 470, 44, 400); g.moveTo(x - 26, 475); g.lineTo(x, 380); g.lineTo(x + 26, 475); }); }, '#0a0403');
    g.fillStyle = 'rgba(255,170,80,.85)'; [790, 850, 1040, 1100].forEach(x => { g.beginPath(); g.moveTo(x, 720); g.lineTo(x, 640); g.quadraticCurveTo(x + 15, 610, x + 30, 640); g.lineTo(x + 30, 720); g.fill(); });
    PT.glow(g, 960, 430, 34, 0xff9a40, .9); PT.fill(g, '#ffd9a0', (g) => { g.moveTo(920, 862); g.lineTo(920, 770); g.quadraticCurveTo(960, 715, 1000, 770); g.lineTo(1000, 862); });
    PT.glow(g, 960, 800, 140, 0xffc070, .5); PT.fill(g, '#050202', (g) => PT.person(g, 960, 862, 96)); PT.embers(g, 140, 0xffa050, 9, 0, 150, PW, 860, 2.5); PT.fog(g, 860, 60, 0x3a1606, .6); },
  mall(g) { PT.sky(g, 0x0a0806, 0x3a2a1a, 0x060404); const vx = 960, vy = 560;
    g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = 3; for (let i = 0; i <= 12; i++) { const x = -200 + i * 193; g.beginPath(); g.moveTo(x, 0); g.lineTo(vx + (x - vx) * .25, vy - 150); g.stroke(); g.beginPath(); g.moveTo(x, PH); g.lineTo(vx + (x - vx) * .2, vy + 40); g.stroke(); }
    PT.glow(g, vx, 360, 380, 0xe0a060, .35); g.fillStyle = '#ffd9a0'; g.fillRect(vx - 40, 350, 80, 18); PT.glow(g, vx, 360, 60, 0xffc070, .9);
    [[-1, 140], [1, 1780]].forEach(([d, x]) => PT.sil(g, 'rgba(224,192,144,.5)', 24, (g) => { g.moveTo(x, 900); g.lineTo(x + d * -60, 900); g.lineTo(vx + d * 330, 560); g.lineTo(vx + d * 390, 560); }, '#0c0806'));
    for (let r = 4; r >= 0; r--) { const sc = 1 - r * .16, yb = GY - r * 62, n = 7 + r;
      for (let i = 0; i < n; i++) { const x = vx + (i - (n - 1) / 2) * 150 * sc + 30 * (rnd(r * 11 + i) - .5), h = 230 * sc;
        g.save(); if (rnd(r * 7 + i * 3) < .12) { g.translate(x, yb); g.rotate(1.35); g.translate(-x, -yb); }
        PT.sil(g, 'rgba(255,200,140,.55)', 18, (g) => PT.person(g, x, yb, h, true), r > 2 ? '#2a221c' : '#4a3e34'); g.restore(); } }
    PT.fog(g, 720, 120, 0x3a2a1a, .35); PT.embers(g, 90, 0xe0c090, 13, 0, 250, PW, 860, 2); },
  domain(g) { PT.sky(g, 0x140202, 0x7a0e06, 0x080101); PT.skyline(g, 21, GY, 80, 300, '#0a0202', .08, 0xff6a40);
    g.save(); g.beginPath(); g.ellipse(960, GY, 640, 560, 0, Math.PI, 0); g.closePath(); g.clip(); PT.glow(g, 960, GY, 700, 0xff2a14, .4, .85); PT.skyline(g, 33, GY, 120, 420, 'rgba(40,4,2,.92)', .1, 0xff5030); g.restore();
    g.save(); g.shadowColor = 'rgba(255,60,30,1)'; g.shadowBlur = 40; g.strokeStyle = 'rgba(255,110,70,.95)'; g.lineWidth = 6; g.beginPath(); g.ellipse(960, GY, 640, 560, 0, Math.PI, 0); g.stroke(); g.restore();
    for (let i = 0; i < 5; i++) PT.fill(g, '#050101', (g) => PT.person(g, 760 + i * 95, GY, 70 + 10 * rnd(i)));
    PT.fog(g, 850, 70, 0x300606, .7); PT.embers(g, 100, 0xff4a2a, 17, 300, 300, 1620, 860, 2.5); },
  goldroom(g) { PT.sky(g, 0x1a1204, 0x6a4a10, 0x0a0702); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * 240, 0, 40, PH); }
    PT.glow(g, 960, 600, 760, 0xffc050, .45, .7);
    const bar = (x, y) => { g.fillStyle = PT.grad(g, x, y, x, y + 34, [[0, '#fff0b0'], [.4, '#e0a838'], [1, '#6a4a10']]); g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 108, y); g.lineTo(x + 120, y + 34); g.lineTo(x, y + 34); g.fill(); };
    [[200, 7], [1310, 7]].forEach(([x0, n]) => { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) bar(x0 + r * 60 + i * 124, GY - 34 * (r + 1)); });
    const bx = 780, by = 520, bw = 360; g.fillStyle = PT.grad(g, bx, by, bx + bw, by + bw, [[0, '#ffe9a0'], [.5, '#c8902a'], [1, '#5a3a08']]); g.fillRect(bx, by, bw, GY - by);
    g.fillStyle = PT.grad(g, bx, by - 80, bx, by, [[0, '#fff4c0'], [1, '#d8a040']]); g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 70, by - 80); g.lineTo(bx + bw + 70, by - 80); g.lineTo(bx + bw, by); g.fill();
    g.fillStyle = '#4a3006'; g.beginPath(); g.moveTo(bx + bw, by); g.lineTo(bx + bw + 70, by - 80); g.lineTo(bx + bw + 70, GY - 60); g.lineTo(bx + bw, GY); g.fill();
    g.strokeStyle = 'rgba(255,250,210,.9)'; g.lineWidth = 4; g.strokeRect(bx + 10, by + 10, bw - 20, GY - by - 20); PT.glow(g, bx + bw / 2, by + 170, 260, 0xffe08a, .35);
    PT.embers(g, 160, 0xffd070, 23, 0, 200, PW, 860, 2); },
  relics(g) { PT.sky(g, 0x0c0604, 0x4a2a10, 0x060302); PT.glow(g, 960, 560, 760, 0xffb060, .35, .6);
    [[560, 1380], [GY, 1500]].forEach(([y, w]) => PT.sil(g, 'rgba(255,180,110,.6)', 22, (g) => g.rect(960 - w / 2, y, w, 26), '#2a1608'));
    const flame = (x, y, s = 1) => { PT.glow(g, x, y, 70 * s, 0xffa040, .55); PT.fill(g, '#fff2c0', (g) => g.ellipse(x, y, 7 * s, 18 * s, 0, 0, Math.PI * 2)); };
    g.fillStyle = '#b01a12'; g.fillRect(400, 440, 34, 120); flame(417, 425); g.fillStyle = '#e8e0d0'; g.fillRect(480, 470, 30, 90); flame(495, 455);
    PT.sil(g, 'rgba(255,180,110,.7)', 16, (g) => { g.ellipse(660, 535, 58, 26, 0, 0, Math.PI * 2); g.rect(640, 490, 40, 30); }, '#3a2410'); flame(660, 478, .8);
    PT.sil(g, 'rgba(255,200,150,.6)', 14, (g) => { g.arc(860, 455, 26, 0, Math.PI * 2); g.moveTo(838, 478); g.lineTo(882, 478); g.lineTo(892, 560); g.lineTo(828, 560); }, '#4a3a30');
    g.save(); g.shadowColor = 'rgba(200,220,255,.6)'; g.shadowBlur = 24; g.fillStyle = '#101418'; g.beginPath(); g.ellipse(1080, 470, 62, 86, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.strokeStyle = '#a88a50'; g.lineWidth = 8; g.beginPath(); g.ellipse(1080, 470, 62, 86, 0, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(200,220,255,.18)'; g.beginPath(); g.ellipse(1060, 440, 18, 40, -.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d02a1a'; g.beginPath(); g.arc(1300, 330, 54, 0, Math.PI * 2); g.fill(); PT.glow(g, 1285, 315, 24, 0xffb0a0, .6); g.strokeStyle = 'rgba(220,200,180,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(1300, 384); g.quadraticCurveTo(1280, 470, 1300, 560); g.stroke();
    PT.sil(g, 'rgba(255,180,110,.6)', 16, (g) => { g.rect(420, 790, 170, 72); g.moveTo(420, 790); g.lineTo(450, 700); g.lineTo(620, 700); g.lineTo(590, 790); }, '#5a3418');
    g.fillStyle = PT.grad(g, 700, 830, 1180, 840, [[0, '#3a1a0a'], [.5, '#8a4a20'], [1, '#2a1006']]); g.beginPath(); g.moveTo(700, 822); g.lineTo(1120, 832); g.lineTo(1180, 840); g.lineTo(1120, 848); g.lineTo(700, 856); g.fill(); g.fillRect(686, 806, 22, 66);
    PT.sil(g, 'rgba(255,190,130,.6)', 16, (g) => { g.rect(1280, 770, 200, 70); g.rect(1480, 790, 110, 26); }, '#3a3430');
    PT.embers(g, 90, 0xffb870, 29, 0, 250, PW, 860, 2); },
  redcoffin(g) { PT.sky(g, 0x100202, 0x5a0c08, 0x070101); g.fillStyle = PT.grad(g, 960, 0, 960, GY, [[0, 'rgba(255,140,100,.22)'], [1, 'rgba(255,90,60,.05)']]); g.beginPath(); g.moveTo(880, 0); g.lineTo(1040, 0); g.lineTo(1400, GY); g.lineTo(520, GY); g.fill();
    PT.glow(g, 960, 720, 520, 0xff3a1a, .4, .5);
    g.save(); g.shadowColor = 'rgba(255,80,50,.9)'; g.shadowBlur = 50; g.fillStyle = PT.grad(g, 0, 560, 0, 840, [[0, '#c0201a'], [.5, '#7a0a06'], [1, '#2a0201']]); g.beginPath(); coffinPath(g, 600, 840, 720, 230); g.fill(); g.restore();
    g.fillStyle = '#3a0302'; g.beginPath(); g.moveTo(1320, 840); g.lineTo(1385, 812); g.lineTo(1400, 585); g.lineTo(1334, 610); g.fill();
    g.strokeStyle = 'rgba(255,120,90,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(614, 660); g.quadraticCurveTo(1000, 560, 1334, 610); g.stroke();
    g.strokeStyle = 'rgba(40,30,28,.95)'; g.lineWidth = 9; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 20; i++) { const x = 700 + k * 380 + i * 3, y = 640 + i * 10; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    PT.fog(g, 840, 80, 0x5a0c08, .65); PT.embers(g, 70, 0xff5a3a, 31, 300, 300, 1620, 860, 2.5); },
  medicine(g) { PT.sky(g, 0x100a04, 0x5a3a10, 0x070402); PT.glow(g, 960, 540, 760, 0xffb050, .3, .6);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 15; c++) { const x = 330 + c * 84, y = 250 + r * 70; g.fillStyle = rnd(r * 15 + c) < .5 ? '#3a2410' : '#33200e'; g.fillRect(x, y, 78, 64);
      g.fillStyle = 'rgba(230,200,150,.35)'; g.fillRect(x + 22, y + 12, 34, 16); g.fillStyle = '#c8a050'; g.beginPath(); g.arc(x + 39, y + 44, 5, 0, Math.PI * 2); g.fill(); }
    PT.sil(g, 'rgba(255,190,110,.7)', 24, (g) => g.rect(260, 760, 1400, 102), '#2a1608');
    [[480, 60, 80], [600, 50, 110], [1240, 70, 90], [1380, 56, 120]].forEach(([x, w, h]) => PT.sil(g, 'rgba(255,200,130,.6)', 14, (g) => g.roundRect(x, 760 - h, w, h, 12), '#4a3218'));
    PT.sil(g, 'rgba(255,200,130,.6)', 14, (g) => g.ellipse(900, 720, 70, 44, 0, 0, Math.PI * 2), '#3a2814');
    g.strokeStyle = 'rgba(230,220,200,.2)'; g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 30; i++) { const y = 670 - i * 10, x = 890 + k * 12 + 16 * Math.sin(i * .5 + k); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    PT.glow(g, 1100, 700, 160, 0xffb050, .7); PT.fill(g, '#fff0c0', (g) => g.ellipse(1100, 690, 8, 20, 0, 0, Math.PI * 2)); PT.embers(g, 70, 0xffc070, 37, 0, 250, PW, 860, 2); },
  hq(g) { PT.sky(g, 0x06090c, 0x1a2836, 0x040506);
    [[640, -.38], [1300, .32]].forEach(([x, a]) => { g.save(); g.translate(x, GY); g.rotate(a); g.fillStyle = PT.grad(g, 0, 0, 0, -1000, [[0, 'rgba(180,210,255,.3)'], [1, 'rgba(180,210,255,0)']]); g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(120, -1000); g.lineTo(-120, -1000); g.fill(); g.restore(); });
    PT.skyline(g, 41, GY, 120, 330, '#06080a', .08, 0xa0c0e0);
    PT.sil(g, 'rgba(160,200,240,.7)', 40, (g) => { g.rect(840, 250, 240, 620); g.rect(890, 190, 140, 70); g.rect(956, 70, 8, 130); }, '#070a0e');
    PT.windows(g, 846, 260, 228, 600, 43, .42, 0xcfe0ff, 12, 10); PT.windows(g, 846, 260, 228, 600, 47, .06, 0xffb860, 12, 10); PT.glow(g, 960, 70, 14, 0xff3020, 1);
    PT.fog(g, 850, 60, 0x1a2836, .6); PT.embers(g, 60, 0xa0c0e0, 49, 0, 200, PW, 860, 2); },
  roundtable(g) { PT.sky(g, 0x06080c, 0x1e2834, 0x040506); PT.glow(g, 960, 300, 300, 0xd0e0ff, .5);
    g.fillStyle = 'rgba(200,220,255,.1)'; g.beginPath(); g.moveTo(930, 300); g.lineTo(990, 300); g.lineTo(1400, 760); g.lineTo(520, 760); g.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = 960 + Math.cos(a) * 470, y = 650 + Math.sin(a) * 150; PT.sil(g, 'rgba(180,200,240,.5)', 14, (g) => g.roundRect(x - 34, y - 90, 68, 100, 8), '#0c1014'); }
    PT.sil(g, 'rgba(200,220,255,.7)', 30, (g) => g.ellipse(960, 650, 390, 110, 0, 0, Math.PI * 2), '#14181e'); PT.embers(g, 50, 0xa0c0e0, 53, 0, 250, PW, 860, 2); },
  tower(g) { PT.sky(g, 0x06080a, 0x2a3440, 0x040506); PT.glow(g, 960, 140, 260, 0xffd070, .6);
    PT.skyline(g, 61, GY, 60, 200, '#06080a', .12, 0xffc070);
    PT.sil(g, 'rgba(255,210,140,.7)', 36, (g) => { g.moveTo(900, 870); g.lineTo(920, 220); g.lineTo(950, 120); g.lineTo(970, 120); g.lineTo(1000, 220); g.lineTo(1020, 870); }, '#07090c');
    PT.windows(g, 918, 240, 84, 610, 63, .5, 0xffd890, 8, 8); PT.glow(g, 960, 150, 70, 0xfff0c0, .9);
    PT.fog(g, 560, 70, 0x2a3440, .5); PT.fog(g, 800, 90, 0x101418, .7); PT.embers(g, 70, 0xc0d0e0, 67, 0, 150, PW, 860, 2); },
  bus(g) { PT.sky(g, 0x080a04, 0x2e3a18, 0x050603); const vy = 540;
    PT.fill(g, '#0b0c08', (g) => { g.moveTo(-200, PH); g.lineTo(930, vy); g.lineTo(990, vy); g.lineTo(2120, PH); });
    g.strokeStyle = 'rgba(220,230,170,.25)'; g.lineWidth = 6; g.setLineDash([40, 50]); g.beginPath(); g.moveTo(960, vy); g.lineTo(960, PH); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 8; i++) [-1, 1].forEach(d => { const k = i / 8, x = 960 + d * (120 + k * 900), h = 80 + k * 420; PT.fill(g, `rgba(6,8,4,${.4 + .6 * k})`, (g) => g.rect(x - 4 - k * 6, vy + 40 + k * 300 - h, 8 + k * 12, h)); });
    PT.glow(g, 960, 620, 420, 0xc8e090, .25);
    PT.sil(g, 'rgba(200,230,150,.6)', 30, (g) => g.roundRect(780, 470, 360, 330, 26), '#141810');
    g.fillStyle = '#1e2a14'; g.fillRect(806, 520, 308, 130); PT.glow(g, 960, 585, 160, 0x9ab870, .35, .4);
    for (let i = 0; i < 5; i++) PT.fill(g, '#0a0c08', (g) => { g.arc(835 + i * 62, 610, 16, 0, Math.PI * 2); g.rect(819 + i * 62, 624, 32, 30); });
    g.fillStyle = '#300404'; g.fillRect(840, 482, 240, 28); PT.glow(g, 960, 496, 130, 0xff2a14, .6, .3); g.fillStyle = 'rgba(255,60,40,.95)'; for (let i = 0; i < 9; i++) g.fillRect(856 + i * 25, 488, 14, 16);
    [830, 1090].forEach(x => { PT.glow(g, x, 750, 220, 0xf0f8d0, .55); PT.glow(g, x, 750, 34, 0xffffff, 1); });
    g.fillStyle = '#050604'; g.fillRect(800, 800, 60, 40); g.fillRect(1060, 800, 60, 40);
    PT.fog(g, 640, 120, 0x2e3a18, .45); PT.fog(g, 860, 70, 0x141a0c, .7); PT.embers(g, 60, 0xc8e090, 71, 0, 250, PW, 860, 2); },
  postoffice(g) { PT.sky(g, 0x100804, 0x5a3410, 0x070402); PT.glow(g, 960, 450, 600, 0xffa050, .25, .8);
    const x0 = 640, x1 = 1280, ys = [GY, 762, 662, 562, 462, 362];
    PT.sil(g, 'rgba(255,170,90,.55)', 34, (g) => g.rect(x0 - 10, 352, x1 - x0 + 20, GY - 352), '#0e0a08');
    for (let f = 0; f < 5; f++) { g.fillStyle = 'rgba(0,0,0,.65)'; for (let c = 0; c < 4; c++) g.fillRect(x0 + 18 + c * 160, ys[f + 1] + 18, 124, ys[f] - ys[f + 1] - 26); }
    g.fillStyle = 'rgba(255,190,110,.85)'; g.fillRect(x0 + 18 + 2 * 160, ys[5] + 18, 124, 74); PT.glow(g, x0 + 80 + 2 * 160, ys[5] + 55, 150, 0xffb060, .6);
    g.strokeStyle = 'rgba(120,90,70,.8)'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(x0 + 20 + i * 45, 352); g.lineTo(x0 + 20 + i * 45 + 6 * (rnd(i) - .5), 300 + 30 * rnd(i * 3)); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = 380 + rnd(i * 4.1) * 1160, y = 320 + rnd(i * 2.7) * 480; g.save(); g.translate(x, y); g.rotate((rnd(i * 6.3) - .5) * 1.2);
      g.fillStyle = ['#e8dcc0', '#e8dcc0', '#c01a10', '#151010', '#e0c060'][i % 5]; g.fillRect(-22, -14, 44, 28); g.restore(); }
    PT.fog(g, 850, 70, 0x2a1808, .7); PT.embers(g, 70, 0xffb060, 73, 0, 250, PW, 860, 2); },
  painting(g) { PT.sky(g, 0x0a0a0a, 0x2a2a2a, 0x050505);
    g.fillStyle = PT.grad(g, 960, 0, 960, 820, [[0, 'rgba(230,230,220,.2)'], [1, 'rgba(230,230,220,.03)']]); g.beginPath(); g.moveTo(900, 0); g.lineTo(1020, 0); g.lineTo(1480, 860); g.lineTo(440, 860); g.fill();
    const fx = 560, fy = 250, fw = 800, fh = 520; g.save(); g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 50; g.fillStyle = PT.grad(g, fx, fy, fx + fw, fy + fh, [[0, '#e8c878'], [.5, '#8a6a28'], [1, '#4a3410']]); g.fillRect(fx, fy, fw, fh); g.restore();
    g.strokeStyle = 'rgba(40,26,8,.8)'; g.lineWidth = 6; g.strokeRect(fx + 18, fy + 18, fw - 36, fh - 36); g.strokeStyle = 'rgba(255,230,160,.6)'; g.lineWidth = 2; g.strokeRect(fx + 30, fy + 30, fw - 60, fh - 60);
    const ix = fx + 44, iy = fy + 44, iw = fw - 88, ih = fh - 88; g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
    g.fillStyle = PT.grad(g, 0, iy, 0, iy + ih, [[0, '#4a4a3a'], [.55, '#6a5a3a'], [.56, '#2a2a1e'], [1, '#141410']]); g.fillRect(ix, iy, iw, ih);
    PT.fill(g, '#1a1a14', (g) => { g.moveTo(ix, iy + ih * .62); g.quadraticCurveTo(ix + iw * .5, iy + ih * .3, ix + iw, iy + ih * .58); g.lineTo(ix + iw, iy + ih); g.lineTo(ix, iy + ih); });
    PT.fill(g, '#0e0e0a', (g) => { g.rect(ix + iw * .56, iy + ih * .3, 120, 80); g.moveTo(ix + iw * .56 - 14, iy + ih * .3); g.lineTo(ix + iw * .56 + 60, iy + ih * .16); g.lineTo(ix + iw * .56 + 134, iy + ih * .3); });
    g.fillStyle = 'rgba(255,200,110,.9)'; g.fillRect(ix + iw * .56 + 48, iy + ih * .3 + 24, 18, 22);
    g.strokeStyle = '#0e0e0a'; g.lineWidth = 5; g.beginPath(); g.moveTo(ix + 120, iy + ih); g.lineTo(ix + 126, iy + ih * .4); g.lineTo(ix + 90, iy + ih * .22); g.moveTo(ix + 124, iy + ih * .5); g.lineTo(ix + 170, iy + ih * .3); g.stroke();
    PT.fill(g, '#050504', (g) => PT.person(g, ix + iw * .4, iy + ih * .86, 46));
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${.08 + .1 * rnd(i * 1.9)})`; g.fillRect(ix + rnd(i * 2.3) * iw, iy + rnd(i * 3.1) * ih, 3, 1); } g.restore();
    PT.embers(g, 50, 0xd0d0d0, 79, 0, 250, PW, 860, 2); },
  lake(g) { PT.sky(g, 0x061418, 0x1a4a58, 0x020506); PT.glow(g, 1280, 330, 420, 0xa0d8e8, .55); PT.glow(g, 1280, 330, 50, 0xeefaff, 1);
    [[560, 'rgba(10,30,36,1)', 77, 'rgba(140,200,220,.6)'], [620, 'rgba(5,16,20,1)', 81, 'rgba(120,180,200,.5)']].forEach(([y, c, sd, rim]) => PT.sil(g, rim, 26, (g) => { g.moveTo(0, y + 60); for (let x = 0; x <= PW; x += 60) g.lineTo(x, y - 110 * Math.abs(Math.sin(x * .0021 + sd)) - 30 * rnd(x + sd)); g.lineTo(PW, 680); g.lineTo(0, 680); }, c));
    g.fillStyle = PT.grad(g, 0, 660, 0, PH, [[0, '#0a2026'], [1, '#010304']]); g.fillRect(0, 660, PW, PH - 660);
    for (let i = 0; i < 70; i++) { const y = 670 + rnd(i * 2.1) * 200, x = rnd(i * 5.3) * PW; g.fillStyle = `rgba(170,220,230,${.06 + .14 * rnd(i)})`; g.fillRect(x, y, 80 + 220 * rnd(i * 7.7), 2); }
    PT.glow(g, 1280, 760, 200, 0xa0d8e8, .3, 1.8);
    PT.glow(g, 960, 740, 360, 0x60a8b8, .3, .35);
    g.save(); g.shadowColor = 'rgba(150,215,230,1)'; g.shadowBlur = 40; g.fillStyle = '#020404'; g.beginPath(); coffinPath(g, 760, 760, 420, 105); g.fill(); g.restore();
    g.strokeStyle = 'rgba(170,225,240,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(770, 690); g.quadraticCurveTo(980, 640, 1186, 655); g.stroke();
    g.fillStyle = 'rgba(128,192,208,.16)'; g.beginPath(); g.ellipse(970, 772, 280, 18, 0, 0, Math.PI * 2); g.fill();
    PT.fog(g, 670, 60, 0x3a7a88, .45); PT.fog(g, 790, 50, 0x1a3a44, .4); PT.embers(g, 40, 0x80c0d0, 83, 0, 250, PW, 860, 1.8); },
  threedoors(g) { PT.sky(g, 0x100a06, 0x5a3818, 0x060402); PT.glow(g, 960, 560, 700, 0xffb070, .25, .6);
    doorAt(g, 600, 220, 420, PT.grad(g, 0, 440, 220, 860, [[0, '#6a4022'], [1, '#2a160a']]), 0xffb070, 0xffb060);
    doorAt(g, 960, 230, 450, PT.grad(g, 0, 410, 230, 860, [[0, '#6a8a70'], [.5, '#3a5a48'], [1, '#1a2a20']]), 0x90d0b0, 0x80f0c0);
    doorAt(g, 1320, 220, 420, PT.grad(g, 0, 440, 220, 860, [[0, '#fff0b0'], [.5, '#d8a040'], [1, '#6a4a10']]), 0xffe08a, 0xfff2c0);
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(500 + i * 14, 445); g.lineTo(500 + i * 14, 860); g.stroke(); }
    PT.fog(g, 860, 60, 0x2a1a0c, .6); PT.embers(g, 80, 0xffc890, 89, 0, 250, PW, 860, 2); },
  ghostship(g) { PT.sky(g, 0x1a0604, 0x9a2a10, 0x0a0302); PT.glow(g, 960, 420, 760, 0xff5a2a, .35, .6);
    g.fillStyle = PT.grad(g, 0, 690, 0, PH, [[0, '#4a0c06'], [1, '#0a0201']]); g.fillRect(0, 690, PW, PH - 690);
    for (let i = 0; i < 70; i++) { const y = 700 + rnd(i * 2.1) * 170, x = rnd(i * 5.3) * PW; g.fillStyle = `rgba(255,120,80,${.05 + .15 * rnd(i)})`; g.fillRect(x, y, 60 + 160 * rnd(i * 7.7), 2); }
    PT.sil(g, 'rgba(255,110,60,.85)', 44, (g) => { g.moveTo(480, 560); g.lineTo(1520, 520); g.lineTo(1440, 640); g.quadraticCurveTo(1000, 760, 560, 700); g.lineTo(500, 620); g.closePath(); g.rect(480, 470, 190, 100); g.rect(1380, 470, 120, 60);
      [[700, 170], [980, 120], [1240, 200]].forEach(([x, top]) => g.rect(x - 7, top, 14, 560 - top)); }, '#0a0303');
    [[700, 210, 160], [980, 160, 200], [1240, 240, 150]].forEach(([x, y, h], k) => PT.fill(g, 'rgba(30,10,8,.78)', (g) => { g.moveTo(x - 140, y); g.lineTo(x + 140, y + 10); g.lineTo(x + 130 - 40 * rnd(k), y + h); for (let i = 0; i < 7; i++) g.lineTo(x + 120 - i * 40, y + h - 30 * rnd(k * 9 + i)); g.lineTo(x - 130, y + h * .9); }));
    for (let i = 0; i < 9; i++) PT.glow(g, 600 + i * 100, 600 + 10 * Math.sin(i), 26, i % 3 ? 0xffa040 : 0x80ffb0, .9);
    PT.fog(g, 700, 70, 0x9a2a10, .4); PT.fog(g, 840, 70, 0x3a0c06, .6); PT.embers(g, 90, 0xff7050, 97, 0, 200, PW, 860, 2.2); },
  temple(g) { PT.sky(g, 0x2a1c08, 0xc89a40, 0x140c04);
    g.save(); g.translate(960, 520); for (let i = 0; i < 18; i++) { g.rotate(Math.PI * 2 / 18); g.fillStyle = 'rgba(255,230,170,.08)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -1200); g.lineTo(40, -1200); g.fill(); } g.restore();
    PT.glow(g, 960, 520, 520, 0xffe0a0, .6);
    PT.sil(g, 'rgba(255,220,150,.7)', 30, (g) => { g.moveTo(520, GY); g.lineTo(700, 660); g.lineTo(1220, 660); g.lineTo(1400, GY); }, '#3a2810');
    g.strokeStyle = 'rgba(255,220,160,.25)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = 660 + i * 22.5, w = 70 + i * 10; g.beginPath(); g.moveTo(960 - w, y); g.lineTo(960 + w, y); g.stroke(); }
    PT.sil(g, 'rgba(255,220,150,.6)', 24, (g) => { g.rect(790, 440, 340, 220); g.moveTo(720, 450); g.quadraticCurveTo(800, 430, 840, 380); g.lineTo(1080, 380); g.quadraticCurveTo(1120, 430, 1200, 450); }, '#2a1a08');
    g.fillStyle = '#120a04'; g.fillRect(900, 520, 120, 140);
    g.save(); g.shadowColor = 'rgba(255,230,150,1)'; g.shadowBlur = 60; g.fillStyle = PT.grad(g, 0, 420, 0, 660, [[0, '#fff4c0'], [.6, '#e0b048'], [1, '#8a5a10']]); g.beginPath(); PT.person(g, 960, 640, 210); g.fill(); g.restore();
    g.fillStyle = '#8a6a30'; g.fillRect(920, 640, 80, 20);
    PT.embers(g, 140, 0xffe0a0, 101, 0, 150, PW, 860, 2.2); },
  bloodpool(g) { PT.sky(g, 0x140101, 0x5a0806, 0x060101);
    for (let i = 0; i < 5; i++) PT.sil(g, 'rgba(255,60,40,.35)', 24, (g) => { const x = 220 + i * 370; g.rect(x - 40, 260, 80, 610); }, '#0c0303');
    PT.glow(g, 960, 760, 640, 0xff2a14, .4, .5);
    g.save(); g.shadowColor = 'rgba(255,40,20,.9)'; g.shadowBlur = 50; g.fillStyle = PT.grad(g, 0, 700, 0, 860, [[0, '#a8140c'], [1, '#2a0202']]); g.beginPath(); g.ellipse(960, 790, 560, 80, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(0, 0, PW, 790); g.clip(); g.save(); g.shadowColor = 'rgba(255,80,50,.9)'; g.shadowBlur = 40; g.fillStyle = '#120202'; g.beginPath(); PT.person(g, 960, 900, 360); g.fill(); g.restore(); g.restore();
    g.strokeStyle = 'rgba(255,120,90,.5)'; g.lineWidth = 3; [140, 250, 380].forEach(r => { g.beginPath(); g.ellipse(960, 792, r, r * .14, 0, 0, Math.PI * 2); g.stroke(); });
    PT.fog(g, 840, 60, 0x340404, .6); PT.embers(g, 90, 0xff3a2a, 103, 0, 250, PW, 860, 2.4); },
};
function paintTex(name) {
  if (!name || !PAINT[name]) return null;
  if (!PAINTED[name]) PAINTED[name] = canvasTex(PW, PH, (g) => { PAINT[name](g); PT.finish(g, name.length * 17.3); });
  return PAINTED[name];
}
// a generated image as the void backdrop: the void camera crops the top of the plane, and these images keep
// their subject in the upper middle, so shift each one down and continue its sky upward as a darkened mirror
// how far down to move each image, as a share of its height: set per image in world-data.js (WCONF.backLift) after
// looking at a still; .1 when unset. The higher the subject sits in the generated image, the larger the number.
const BACK_LIFT = (window.WCONF && WCONF.backLift) || {};
const BACKED = {};
function backTex(name) {
  const src = IMG[name]; if (!src) return null;
  if (!BACKED[name]) BACKED[name] = canvasTex(PW, PH, (g) => {
    const img = src.image, lift = BACK_LIFT[name] ?? .1, dy = Math.round(PH * lift);
    g.drawImage(img, 0, dy, PW, PH);
    g.save(); g.translate(0, dy); g.scale(1, -1); g.drawImage(img, 0, 0, img.width, img.height * lift, 0, 0, PW, dy); g.restore();
    const gr = g.createLinearGradient(0, 0, 0, dy + 30); gr.addColorStop(0, 'rgba(4,3,3,.9)'); gr.addColorStop(1, 'rgba(4,3,3,0)');
    g.fillStyle = gr; g.fillRect(0, 0, PW, dy + 30);
  });
  return BACKED[name];
}
