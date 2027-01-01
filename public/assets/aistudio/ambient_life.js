// ambient_life.js — layered village scene, live ambient effects, idle motion. Logical size 1080x1920.
const TAU = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;
const rnd = i => mod(Math.sin(i * 127.1) * 43758.5453, 1);
const grad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const dot = (c, x, y, rx, ry, f, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fillStyle = f; c.fill(); };
const shape = (c, pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); };
const hills = (c, y, amp, col, seed) => { const p = [[-10, 1300]]; for (let x = -10; x <= 1100; x += 30) p.push([x, y - Math.abs(Math.sin(x * .006 + seed)) * amp - Math.sin(x * .017 + seed) * amp * .2]); p.push([1090, 1300]); shape(c, p, col); };
const blob = (c, x, y, r, t, seed) => { const s = Math.sin(t * 1.3 + seed) * r * .04; for (const [dx, dy, k, col] of [[-.6, .2, .7, '#2f7a43'], [.6, .2, .7, '#2f7a43'], [0, 0, 1, '#3d9450'], [-.25, -.35, .6, '#5cb45c'], [.3, -.2, .45, '#7acb66']]) dot(c, x + dx * r + s, y + dy * r, r * k, r * k * .85, col); };
const grass = (c, y, n, h, col, t, w = 4) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = rnd(i + y) * 1100 - 10, gy = y + rnd(i * 3 + y) * 60, k = h * (.5 + rnd(i * 7)); c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x, gy - k * .6, x + Math.sin(t * 1.8 + x * .02) * k * .25, gy - k); c.stroke(); } };

const EFFECTS = {
  clouds(c, t) { for (let i = 0; i < 4; i++) { const x = mod(i * 330 + t * (8 + i * 4), 1500) - 220, y = 160 + rnd(i + 2) * 360, s = .6 + rnd(i) * .6; for (const [dx, dy, r] of [[0, 0, 55], [60, -28, 72], [130, -5, 58], [70, 10, 70]]) dot(c, x + dx * s, y + dy * s, r * s, r * s * .72, 'rgba(255,255,255,.9)'); } },
  birds(c, t) { c.strokeStyle = '#2b3445'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = mod(t * 55 + i * 48, 1300) - 100, y = 420 + (i % 3) * 36 + Math.sin(t * 1.5 + i) * 10, f = Math.sin(t * 8 + i * 2) * 11; c.beginPath(); c.moveTo(x - 20, y - f); c.quadraticCurveTo(x - 8, y - 9, x, y); c.quadraticCurveTo(x + 8, y - 9, x + 20, y - f); c.stroke(); } },
  butterflies(c, t) { for (let i = 0; i < 4; i++) { const x = 120 + i * 270 + Math.sin(t * .8 + i * 2) * 90, y = 1250 + rnd(i) * 200 + Math.sin(t * 2.1 + i) * 40, w = .25 + Math.abs(Math.sin(t * 11 + i)) * .75, col = ['#ffb703', '#ef476f', '#4d96ff', '#fff'][i]; for (const s of [-1, 1]) { dot(c, x + s * 11 * w, y - 5, 12 * w, 11, col, s * -.5); dot(c, x + s * 8 * w, y + 8, 8 * w, 8, col, s * .5); } dot(c, x, y, 2.5, 12, '#2b3445'); } },
  falling_leaves(c, t) { for (let i = 0; i < 12; i++) { const y = mod(t * (45 + rnd(i) * 40) + i * 170, 1400) + 150, x = rnd(i + 9) * 1080 + Math.sin(t * 1.4 + i) * 60; dot(c, x, y, 13, 6, i % 3 ? '#8bbf45' : '#e0a030', t * 2 + i); } },
  sun_rays(c, t) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = .045 + .02 * Math.sin(t * .8 + i), x = 780 + i * 60; shape(c, [[x, 250], [x + 35, 250], [x - 330 + i * 150, 1500], [x - 470 + i * 150, 1500]], `rgba(255,236,170,${a})`); } c.restore(); },
  fireflies(c, t) { for (let i = 0; i < 25; i++) { const x = rnd(i) * 1080 + Math.sin(t * .7 + i) * 35, y = 800 + rnd(i + 50) * 650 + Math.cos(t * .9 + i) * 30, a = Math.abs(Math.sin(t * 2 + i)); dot(c, x, y, 13, 13, `rgba(255,240,120,${a * .22})`); dot(c, x, y, 4, 4, `rgba(255,250,180,${a})`); } },
  front_grass(c, t) { grass(c, 1840, 260, 130, '#2f6b35', t, 7); grass(c, 1880, 200, 90, '#3f8a43', t, 6); },
};
export function drawAmbient(ctx, name, t = 0, W = 1080, H = 1920) {
  if (!Object.hasOwn(EFFECTS, name)) return false;
  ctx.save(); ctx.scale(W / 1080, H / 1920); EFFECTS[name](ctx, t); ctx.restore(); return true;
}

export function drawVillageRich(ctx, W = 1080, H = 1920, t = 0) {
  ctx.save(); ctx.scale(W / 1080, H / 1920); const c = ctx;
  c.fillStyle = grad(c, 0, 1000, '#2f8fe0', '#cdeeff'); c.fillRect(0, 0, 1080, 1200);
  const g = c.createRadialGradient(850, 300, 10, 850, 300, 300); g.addColorStop(0, '#fffbe0'); g.addColorStop(.2, 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(550, 0, 530, 600);
  EFFECTS.clouds(c, t);
  hills(c, 960, 260, '#9cc3d5', 1); hills(c, 1030, 170, '#6fa897', 3.2); hills(c, 1090, 90, '#4f8f62', 5);
  for (let i = 0; i < 16; i++) blob(c, i * 74, 1070 + rnd(i) * 30, 42 + rnd(i + 4) * 22, t, i);
  c.fillStyle = grad(c, 1100, 1920, '#d8c650', '#4c7a33'); c.fillRect(0, 1120, 1080, 800);
  for (let r = 0; r < 5; r++) grass(c, 1130 + r * 30, 150, 24 + r * 5, r % 2 ? '#b9a72f' : '#8f9a2c', t);
  // hut
  c.fillStyle = grad(c, 960, 1180, '#e2b878', '#b98550'); c.fillRect(90, 990, 260, 190);
  shape(c, [[50, 1005], [140, 880], [310, 880], [390, 1005]], '#a9652f'); for (let x = 80; x < 370; x += 24) shape(c, [[x, 1000], [x + 7, 1000], [220 + (x - 220) * .5, 885]], '#c9863f');
  c.fillStyle = '#6a3f24'; c.fillRect(185, 1060, 70, 120); for (const x of [110, 280]) { c.fillStyle = '#3f6f86'; c.fillRect(x, 1050, 50, 50); }
  // palm tree
  c.strokeStyle = '#7a5635'; c.lineWidth = 34; c.beginPath(); c.moveTo(980, 1250); c.quadraticCurveTo(1010, 900, 930, 640); c.stroke();
  for (const [dx, dy] of [[-250, 40], [-200, -110], [-40, -180], [130, -120], [170, 60], [-120, 130]]) { const s = Math.sin(t * 1.2 + dx) * 14; c.beginPath(); c.moveTo(930, 640); c.quadraticCurveTo(930 + dx * .5, 640 + dy - 90, 930 + dx + s, 640 + dy + s); c.quadraticCurveTo(930 + dx * .45, 640 + dy * .5 - 10, 930, 640); c.fillStyle = dy < -100 ? '#4fa64e' : '#2f8042'; c.fill(); }
  // dirt path
  c.fillStyle = grad(c, 1270, 1500, '#d9b27a', '#b98a57'); c.beginPath(); c.moveTo(0, 1290); c.quadraticCurveTo(540, 1250, 1080, 1300); c.lineTo(1080, 1480); c.quadraticCurveTo(540, 1520, 0, 1470); c.closePath(); c.fill();
  for (let i = 0; i < 70; i++) dot(c, rnd(i) * 1080, 1300 + rnd(i + 3) * 160, 5, 3, 'rgba(110,75,45,.4)');
  for (let i = 0; i < 40; i++) dot(c, rnd(i + 7) * 1080, 1500 + rnd(i + 8) * 250, 7, 7, ['#fff', '#ffd166', '#ef476f'][i % 3]);
  EFFECTS.birds(c, t); EFFECTS.sun_rays(c, t);
  ctx.restore();
}

// gentle life for any standing character: merge into its pose
export function idlePose(t, seed = 0) {
  const b = Math.sin(t * 2.1 + seed), s = Math.sin(t * .7 + seed * 2);
  return { bob: b * 4, lean: s * .012, tilt: Math.sin(t * .9 + seed) * .035, turn: s * .22, look: [Math.sin(t * .5 + seed) * .4, 0], armL: [.17 + b * .025, .12], armR: [.17 + b * .025, .12] };
}
