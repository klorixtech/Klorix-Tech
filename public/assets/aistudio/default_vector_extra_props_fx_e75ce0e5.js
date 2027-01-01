// default_vector_extra_props_fx.js — held props (origin = wrist) and FX overlays
const O = '#1e2430';
const ink = (c, f, w = 2.2) => { if (f) { c.fillStyle = f; c.fill(); } c.lineWidth = w; c.strokeStyle = O; c.stroke(); };
const R = (c, x, y, w, h, f, r = 4) => { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, f); };
const E = (c, x, y, rx, ry, f) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, Math.PI * 2); ink(c, f); };
const P = (c, p, f, w = 2.2) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (f) c.closePath(); ink(c, f, w); };
const steam = (c, t, y) => { for (let i = -1; i <= 1; i++) { c.beginPath(); for (let k = 0; k < 10; k++) { const yy = y - k * 6, x = i * 18 + Math.sin(k * 0.8 - t * 4 + i) * 6; k ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke(); } };
const star = (c, x, y, r, f = '#ffd447') => P(c, [[x, y - r], [x + r * 0.25, y - r * 0.25], [x + r, y], [x + r * 0.25, y + r * 0.25], [x, y + r], [x - r * 0.25, y + r * 0.25], [x - r, y], [x - r * 0.25, y - r * 0.25]], f);

// each prop is drawn around the wrist (0,0)
const PROPS = {
  plate_rice(c, t) { E(c, 0, 8, 58, 16, '#d8dee6'); c.beginPath(); c.ellipse(-8, 4, 32, 28, 0, Math.PI, 0); c.closePath(); ink(c, '#fffdf4'); E(c, 28, 0, 17, 10, '#e8862e'); steam(c, t, -30); },
  clay_pot(c) { E(c, 0, 34, 40, 37, '#b8633f'); R(c, -17, -18, 34, 22, '#b8633f'); E(c, 0, -18, 24, 7, '#8d452b'); P(c, [[-34, 24], [34, 24]], null, 4); },
  lantern(c, t) { const f = Math.sin(t * 13) * 3; const g = c.createRadialGradient(0, 50, 0, 0, 50, 90); g.addColorStop(0, 'rgba(255,200,80,.6)'); g.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = g; c.fillRect(-90, -40, 180, 180); c.beginPath(); c.arc(0, 24, 24, Math.PI, 0); ink(c, null, 4); R(c, -20, 22, 40, 12, '#b33a34'); E(c, 0, 55, 20, 24, 'rgba(255,240,180,.8)'); E(c, 0, 58 - f / 2, 6, 12 + f, '#ff9b1c'); R(c, -26, 78, 52, 16, '#b33a34'); },
  tasbih(c, t) { c.rotate(Math.sin(t * 2.5) * 0.13); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; E(c, Math.sin(a) * 25, 34 - Math.cos(a) * 34, 5, 5, '#8a5a34'); } P(c, [[0, 68], [0, 92]]); P(c, [[-6, 92], [6, 92], [0, 108]], '#1f7a5c'); },
  quran(c) { R(c, -38, -48, 76, 96, '#12664f', 7); R(c, -29, -39, 58, 78, null, 3); P(c, [[0, -22], [18, 0], [0, 22], [-18, 0]], '#e9bf4e'); R(c, 30, -44, 8, 88, '#fff2c7', 2); },
  handcuffs(c) { for (const x of [-30, 30]) { c.beginPath(); c.arc(x, 16, 22, 0, Math.PI * 2); c.lineWidth = 11; c.strokeStyle = O; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#d5dde6'; c.stroke(); } for (const x of [-7, 7]) E(c, x, 16, 8, 5, '#b8c2ce'); },
  microphone(c) { R(c, -10, -18, 20, 70, '#333b49', 8); R(c, -24, -30, 48, 28, '#d7263d'); E(c, 0, -30, 8, 8, '#fff'); E(c, 0, -52, 22, 25, '#aab4c2'); for (const y of [-62, -52, -42]) P(c, [[-18, y], [18, y]], null, 1.5); },
  cheque(c) { R(c, -55, -34, 110, 68, '#f3f8e8'); R(c, -45, -24, 50, 9, '#3c7d6a', 2); for (const y of [-4, 9]) P(c, [[-45, y], [40, y]], null, 1.5); E(c, 32, 18, 11, 11, '#c9434b'); },
  trophy(c, t) { for (const s of [-1, 1]) E(c, s * 30, -46, 13, 16, '#f5bd2f'); P(c, [[-32, -70], [32, -70], [18, -20], [-18, -20]], '#ffca3a'); R(c, -6, -20, 12, 38, '#f5bd2f'); R(c, -28, 18, 56, 20, '#7a4a2b'); const a = t * 3; star(c, Math.cos(a) * 46, -50 + Math.sin(a) * 30, 10, '#fff4b0'); },
  stethoscope(c) { for (const [col, w] of [[O, 9], ['#3f4a5c', 5]]) { c.beginPath(); c.moveTo(-26, -34); c.bezierCurveTo(-30, 30, 26, 30, 26, -34); c.moveTo(0, 14); c.bezierCurveTo(-4, 70, 40, 74, 36, 40); c.lineWidth = w; c.strokeStyle = col; c.stroke(); } E(c, 36, 36, 14, 14, '#cbd4df'); for (const x of [-26, 26]) E(c, x, -36, 5, 5, '#cbd4df'); },
  umbrella_open(c) { P(c, [[0, 14], [0, -150]], null, 6); c.beginPath(); c.arc(0, 18, 13, 0, Math.PI); ink(c, null, 6); const cols = ['#e8505b', '#ffca3a', '#1f9d8a', '#4d86ff']; for (let i = 0; i < 4; i++) { c.beginPath(); const a = -130 + i * 65, z = a + 65; c.moveTo(0, -205); c.quadraticCurveTo(a * 0.9, -195, a, -120); c.quadraticCurveTo(a + 32, -145, z, -120); c.quadraticCurveTo(z * 0.9, -195, 0, -205); c.closePath(); ink(c, cols[i]); } },
  certificate(c) { c.rotate(-0.3); R(c, -55, -17, 110, 34, '#fffaf0', 15); E(c, 50, 0, 8, 16, '#e9dfc8'); R(c, -8, -19, 16, 38, '#d7263d', 2); P(c, [[-4, 17], [-16, 42], [0, 34], [12, 44], [6, 17]], '#d7263d'); },
};

export function drawExtraHeldProp(ctx, propName, wr, side = 1, t = 0, propScale = 1.18) {
  if (!Object.hasOwn(PROPS, propName)) return false;
  ctx.save(); ctx.translate(wr.x, wr.y); ctx.scale(propScale, propScale); ctx.lineJoin = ctx.lineCap = 'round';
  if (side < 0 && propName !== 'quran' && propName !== 'cheque') ctx.scale(-1, 1);
  PROPS[propName](ctx, t); ctx.restore(); return true;
}

const FX = {
  sweat(c, t) { const p = (t * 0.9) % 1; c.translate(85, -30 + p * 55); c.globalAlpha = 1 - p * p; c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(22, 4, 16, 22, 0, 22); c.bezierCurveTo(-16, 22, -22, 4, 0, -24); ink(c, '#69c8ff', 3); },
  anger(c, t) { c.translate(80, -80); const s = 1 + Math.sin(t * 9) * 0.15; c.scale(s, s); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(7, 30); c.quadraticCurveTo(9, 9, 30, 7); c.lineWidth = 9; c.strokeStyle = '#e52b35'; c.stroke(); } },
  heart_pop(c, t) { for (let i = 0; i < 4; i++) { const p = (t * 0.55 + i / 4) % 1; c.save(); c.globalAlpha = 1 - p; c.translate((i - 1.5) * 45 + Math.sin(t * 3 + i) * 10, -p * 150); c.scale(0.6 + p * 0.5, 0.6 + p * 0.5); c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-40, -8, -18, -38, 0, -16); c.bezierCurveTo(18, -38, 40, -8, 0, 18); ink(c, i % 2 ? '#ff7aa2' : '#ef3e5b', 3); c.restore(); } },
  sparkle(c, t) { [[-100, -40], [95, -70], [60, 40], [-70, 60], [0, -120]].forEach(([x, y], i) => star(c, x, y, 20 * Math.abs(Math.sin(t * 3 + i * 1.3)) + 2)); },
  thought_bubble(c, t) { c.translate(0, Math.sin(t * 2) * 5); E(c, 55, -20, 9, 9, '#fff'); E(c, 82, -52, 16, 15, '#fff'); const parts = [[70, -130, 55], [130, -150, 65], [195, -130, 50], [135, -105, 62]]; for (const [x, y, r] of parts) E(c, x, y, r, r * 0.8, '#fff'); for (const [x, y, r] of parts) { c.beginPath(); c.ellipse(x, y, r - 2, r * 0.8 - 2, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); } for (let i = 0; i < 3; i++) E(c, 100 + i * 35, -128, 8, 8, '#8b95a7'); },
  steam_up(c, t) { steam(c, t, -((t * 14) % 18)); },
  birds_flock(c, t) { for (let i = 0; i < 6; i++) { const bx = ((t * 60 + i * 55) % 700) - 350, by = (i % 3) * 34 + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 7 + i) * 9; P(c, [[bx - 18, by - f], [bx, by + 5], [bx + 18, by - f]], null, 4); } },
  lightning(c, t) { const p = t % 2.4; if (p > 0.28 || (p > 0.1 && p < 0.16)) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(225,235,255,.4)'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); P(c, [[20, -190], [-45, -20], [0, -30], [-40, 160], [60, -75], [12, -65], [65, -190]], '#fff3a0', 4); },
};

export function drawExtraFxOverlay(ctx, fxName, x, y, t = 0, scale = 1) {
  if (!Object.hasOwn(FX, fxName)) return false;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineJoin = ctx.lineCap = 'round';
  FX[fxName](ctx, t); ctx.restore(); return true;
}
