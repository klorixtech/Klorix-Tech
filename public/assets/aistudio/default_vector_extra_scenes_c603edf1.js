// default_vector_extra_scenes.js — 6 extra 9:16 backgrounds, logical size 1080x1920
const O = '#1e2430';
const ink = (c, f, w = 3) => { if (f) { c.fillStyle = f; c.fill(); } if (w) { c.lineWidth = w; c.strokeStyle = O; c.stroke(); } };
const R = (c, x, y, w, h, f, r = 6, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, f, lw); };
const E = (c, x, y, rx, ry, f, lw = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ink(c, f, lw); };
const P = (c, pts, f, lw = 3) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (f) c.closePath(); ink(c, f, lw); };
const grad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const band = (c, y0, y1, a, b) => { c.fillStyle = grad(c, y0, y1, a, b); c.fillRect(0, y0, 1080, y1 - y0); };
const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,200,100,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const cloud = (c, x, y, s) => { const p = ((x % 1400) + 1400) % 1400 - 160; for (const [dx, dy, r] of [[0, 0, 48], [50, -18, 60], [110, 0, 44]]) E(c, p + dx * s, y + dy * s, r * s, r * s * 0.8, 'rgba(255,255,255,.75)'); };
const arch = (c, x, y, w, h, f) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15); c.quadraticCurveTo(x + w, y, x + w, y + w / 2); c.lineTo(x + w, y + h); c.closePath(); ink(c, f, 3); };
const rays = (c, x, y, t) => { c.save(); c.globalAlpha = 0.11 + 0.03 * Math.sin(t); c.fillStyle = '#fff3c4'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 60, y); c.lineTo(x + i * 60 + 35, y); c.lineTo(x - 250 + i * 170, 1420); c.lineTo(x - 380 + i * 170, 1420); c.fill(); } c.restore(); };

const SCENES = {
  courtroom(c, t) {
    band(c, 0, 1200, '#e9d3ad', '#caa574');
    for (let x = 20; x < 1080; x += 270) R(c, x, 820, 230, 340, '#a8744a');
    R(c, 780, 190, 220, 500, '#bfe3ff', 110); P(c, [[890, 190], [890, 690]]); P(c, [[780, 440], [1000, 440]]);
    E(c, 540, 390, 105, 105, '#d9a441', 4); P(c, [[540, 330], [540, 455]], null, 6); P(c, [[475, 350], [605, 350]], null, 6);
    for (const x of [475, 605]) { P(c, [[x, 350], [x - 28, 405], [x + 28, 405]], '#fff1c1'); }
    for (const x of [110, 240]) { P(c, [[x, 300], [x, 820]], null, 10); const w = Math.sin(t * 2 + x) * 10; P(c, [[x, 310], [x + 100, 325 + w], [x + 100, 405 + w], [x, 395]], x < 200 ? '#0b7a4b' : '#c0392b'); E(c, x + 45, 355 + w / 2, 22, 22, x < 200 ? '#d7263d' : '#ffd166'); }
    R(c, 230, 840, 620, 360, '#7a4a2b'); R(c, 200, 800, 680, 65, '#8f5a35'); for (const x of [280, 480, 680]) R(c, x, 910, 120, 240, '#6a3f24');
    c.save(); c.translate(760, 785); c.rotate(-0.5); R(c, -55, -20, 90, 40, '#5b341c'); R(c, -14, 15, 14, 80, '#5b341c'); c.restore();
    band(c, 1200, 1920, '#8a6a52', '#3b2d28'); P(c, [[400, 1200], [680, 1200], [880, 1920], [200, 1920]], '#8f2433', 0);
    for (const s of [0, 750]) { R(c, s, 1190, 330, 24, '#6a3f24'); for (let x = s + 20; x < s + 320; x += 60) R(c, x, 1214, 20, 120, '#7a4a2b'); }
    rays(c, 810, 220, t);
  },
  bus_stop(c, t) {
    band(c, 0, 1200, '#8fc9f0', '#ffe3bd'); cloud(c, t * 18 + 100, 230, 1); cloud(c, t * 11 + 700, 360, 0.7);
    for (let i = 0; i < 7; i++) { R(c, i * 165 - 20, 700 - (i % 3) * 110, 140, 500, '#9fb4c9', 4, 0); }
    ['#ff595e', '#ffca3a', '#52d681'].forEach((col, i) => glow(c, 880 + i * 55, 900 + Math.sin(t * 2 + i) * 6, 34, col));
    for (const x of [140, 780]) R(c, x, 640, 22, 570, '#52606d');
    P(c, [[70, 650], [110, 560], [830, 560], [870, 650]], '#8796a5'); for (let x = 140; x < 830; x += 55) P(c, [[x, 562], [x - 12, 648]], null, 2);
    R(c, 260, 690, 420, 130, '#14807a'); R(c, 295, 720, 350, 22, '#fff', 8, 0); R(c, 340, 765, 260, 22, '#e8505b', 8, 0);
    R(c, 220, 1050, 500, 34, '#b5653a'); for (const x of [250, 670]) R(c, x, 1084, 20, 110, '#52606d');
    P(c, [[990, 520], [990, 1200]], null, 16); E(c, 960, 520, 38, 20, '#ffe8a3', 3); glow(c, 960, 530, 130, 'rgba(255,225,140,.5)');
    band(c, 1200, 1460, '#b9b2a7', '#8f8a83'); band(c, 1460, 1920, '#4a505b', '#242830');
    for (let x = 20; x < 1080; x += 170) P(c, [[x + 30, 1470], [x + 120, 1470], [x + 90, 1550], [x, 1550]], 'rgba(255,255,255,.5)', 0);
  },
  train_station(c, t) {
    band(c, 0, 1200, '#5b4b8a', '#ffb070'); glow(c, 780, 760, 320, 'rgba(255,220,130,.9)'); E(c, 780, 760, 80, 80, '#ffd97a');
    const tx = 1080 - ((t * 45 + 700) % 2100);
    for (let i = 0; i < 4; i++) { R(c, tx + i * 225, 900, 215, 130, '#46507a', 16); for (let j = 0; j < 3; j++) R(c, tx + i * 225 + 22 + j * 62, 925, 45, 40, '#ffe29a', 6, 0); }
    band(c, 1030, 1160, '#6d5a52', '#54453f'); for (let x = 0; x < 1080; x += 70) R(c, x, 1085, 40, 22, '#3a2d29', 3, 0); for (const y of [1078, 1115]) P(c, [[0, y], [1080, y]], null, 7);
    P(c, [[0, 140], [1080, 220], [1080, 310], [0, 250]], '#46606f'); for (const x of [90, 960]) R(c, x, 250, 30, 950, '#36505c');
    for (let x = 140; x < 960; x += 160) P(c, [[x, 262], [x + 80, 330], [x + 160, 272]], null, 5);
    P(c, [[330, 270], [330, 420]], null, 6); E(c, 330, 490, 78, 78, '#fffaf0', 7);
    for (const [len, a, w] of [[38, t * 0.05 - 1, 9], [58, t * 0.6, 5]]) P(c, [[330, 490], [330 + Math.sin(a) * len, 490 - Math.cos(a) * len]], null, w);
    band(c, 1200, 1920, '#b7a99b', '#37313a'); R(c, -10, 1180, 1100, 38, '#ffd23f', 0); for (let x = 20; x < 1080; x += 45) E(c, x, 1199, 7, 7, '#c99700');
  },
  ghat_boat(c, t) {
    band(c, 0, 900, '#f7a15c', '#ffe6a8'); glow(c, 300, 620, 330, 'rgba(255,244,190,.95)'); E(c, 300, 620, 90, 90, '#fff0b3'); cloud(c, t * 12 + 500, 240, 0.9);
    for (let i = 0; i < 5; i++) { const x = (t * 40 + i * 90) % 1200 - 60, y = 380 + (i % 3) * 40, f = Math.sin(t * 6 + i) * 14; c.beginPath(); c.moveTo(x - 22, y - f); c.quadraticCurveTo(x - 8, y - 8, x, y); c.quadraticCurveTo(x + 8, y - 8, x + 22, y - f); ink(c, null, 3); }
    P(c, [[0, 900], [200, 820], [460, 880], [720, 800], [1080, 870], [1080, 920], [0, 920]], '#5c7a58', 0);
    for (const [x, h] of [[760, 330], [860, 400], [990, 300]]) { const s = Math.sin(t + x) * 8; P(c, [[x, 900], [x + s, 900 - h]], null, 13); for (const [dx, dy] of [[-90, 30], [-60, -40], [20, -60], [80, -20], [80, 45]]) { c.beginPath(); c.moveTo(x + s, 900 - h); c.quadraticCurveTo(x + s + dx / 2, 900 - h + dy - 35, x + s + dx, 900 - h + dy); c.lineWidth = 15; c.strokeStyle = '#2f6b47'; c.stroke(); } }
    band(c, 900, 1920, '#e8a468', '#244a5e');
    for (let i = 0; i < 26; i++) { const y = 930 + i * 24, x = (i * 397) % 1000 + Math.sin(t * 1.5 + i) * 25; P(c, [[x, y], [x + 60 + i * 3, y]], 0, 0); c.lineWidth = 4; c.strokeStyle = 'rgba(255,240,200,.45)'; c.stroke(); }
    c.save(); c.translate(760, 1060 + Math.sin(t * 1.6) * 7); c.rotate(Math.sin(t * 1.3) * 0.025);
    c.beginPath(); c.moveTo(-270, -55); c.quadraticCurveTo(0, 100, 270, -75); c.quadraticCurveTo(0, -5, -270, -55); ink(c, '#7b4a2a', 4);
    c.beginPath(); c.ellipse(-10, -28, 120, 95, 0, Math.PI, 0); c.closePath(); ink(c, '#c9a05a', 3); for (const x of [-70, -10, 50]) P(c, [[x, -32], [x, -105]], null, 2); c.restore();
    for (let i = 0; i < 5; i++) R(c, -30, 1150 + i * 55, 560 - i * 45, 58, i % 2 ? '#a4583d' : '#b9684a', 4);
    P(c, [[0, 1420], [1080, 1420], [1080, 1920], [0, 1920]], 'rgba(20,30,45,.45)', 0);
  },
  madrasa(c, t) {
    band(c, 0, 1200, '#f7efd8', '#e4d6b0'); R(c, -10, 960, 1100, 240, '#1f6f5c', 0);
    for (const x of [90, 420, 750]) { arch(c, x - 14, 330, 268, 590, '#1f6f5c'); arch(c, x, 352, 240, 550, '#cfeeff'); P(c, [[x + 120, 320], [x + 120, 902]]); P(c, [[x, 640], [x + 240, 640]]); }
    rays(c, 480, 340, t);
    for (let i = 0; i < 24; i++) { c.globalAlpha = 0.5; E(c, (i * 173 + Math.sin(t * 0.5 + i) * 40 + 1080) % 1080, (i * 97 + 1200 - (t * 12) % 900) % 900 + 250, 4, 4, '#fff6cf'); c.globalAlpha = 1; }
    for (const x of [255, 825]) { c.save(); c.translate(x, 0); c.rotate(Math.sin(t * 1.2 + x) * 0.04); P(c, [[0, 0], [0, 200]]); glow(c, 0, 255, 120, 'rgba(255,205,100,.65)'); P(c, [[-34, 225], [0, 190], [34, 225], [25, 300], [-25, 300]], '#f4b942'); R(c, -18, 300, 36, 16, '#8a6224'); c.restore(); }
    band(c, 1200, 1920, '#2c7a64', '#12332d');
    for (let i = -6; i <= 6; i++) { P(c, [[540 + i * 80, 1200], [540 + i * 220, 1920]], 0, 0); c.strokeStyle = 'rgba(247,239,216,.25)'; c.lineWidth = 3; c.stroke(); }
    for (const y of [1250, 1330, 1440, 1600]) R(c, 0, y, 1080, 4, 'rgba(247,239,216,.22)', 0, 0);
    for (const x of [90, 230, 850, 990]) { P(c, [[x - 55, 1285], [x + 35, 1190]], null, 13); P(c, [[x + 55, 1285], [x - 35, 1190]], null, 13); P(c, [[x - 60, 1170], [x, 1195], [x + 60, 1170], [x + 60, 1150], [x, 1172], [x - 60, 1150]], '#fff8e4'); }
  },
  bank_atm(c, t) {
    band(c, 0, 1200, '#26324f', '#5a6584'); R(c, 40, 260, 1000, 940, '#31415e', 14); R(c, 150, 300, 780, 120, '#127c71', 14); R(c, 260, 345, 560, 28, '#eafff8', 12, 0);
    for (const x of [70, 400]) { R(c, x, 470, 300, 700, 'rgba(150,205,235,.32)'); P(c, [[x + 40, 760], [x + 190, 520]], 0, 0); c.lineWidth = 16; c.strokeStyle = 'rgba(255,255,255,.18)'; c.stroke(); }
    R(c, 730, 500, 290, 690, '#138a7a', 20); glow(c, 875, 720, 240, 'rgba(110,240,220,.55)'); R(c, 765, 620, 220, 180, '#8ff2e4');
    for (let i = 0; i < 3; i++) R(c, 795, 652 + i * 45, 110 + 45 * Math.abs(Math.sin(t + i)), 18, '#127c71', 8, 0);
    for (let i = 0; i < 12; i++) R(c, 805 + (i % 3) * 48, 850 + Math.floor(i / 3) * 40, 36, 28, '#dfe7ef'); R(c, 800, 1040, 150, 22, O);
    c.save(); c.translate(660, 480); c.rotate(0.35 + Math.sin(t * 0.7) * 0.2); R(c, -55, -24, 100, 48, '#e8edf2', 14); E(c, 45, 0, 18, 18, '#222a38', 3); E(c, 48, 0, 5, 5, Math.sin(t * 5) > 0 ? '#ff4d4d' : '#6b1b1b'); c.restore();
    band(c, 1200, 1920, '#6c7183', '#1b1f2b'); for (let y = 1200; y < 1500; y += 75) P(c, [[0, y], [1080, y]], null, 2);
    c.save(); c.globalAlpha = 0.18 + 0.04 * Math.sin(t * 3); R(c, 750, 1210, 250, 360, '#5ff0d8', 60, 0); R(c, 180, 1210, 220, 260, '#ffc879', 60, 0); c.restore();
  },
};

export function drawExtraScene(ctx, scene, W = 1080, H = 1920, t = 0) {
  if (!Object.hasOwn(SCENES, scene)) return false;
  ctx.save(); ctx.scale(W / 1080, H / 1920); ctx.lineJoin = ctx.lineCap = 'round';
  SCENES[scene](ctx, t); ctx.restore(); return true;
}
