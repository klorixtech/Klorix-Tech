// default_vector_extra_cast.js — extra character looks and vehicles
export const EXTRA_LOOKS = {
  beggar:         { skin: '#b9855f', hair: '#cfcac2', hairStyle: 'bald',  top: 'panjabi', shirt: '#8c8272', pants: '#6d655a', shoe: '#5a4634', beard: true },
  lawyer:         { skin: '#d9a47c', hair: '#1d1512', hairStyle: 'short', top: 'suit',    shirt: '#20222b', pants: '#1c1f27', shoe: '#15161a', glasses: true },
  judge:          { skin: '#d6a27d', hair: '#c9ced6', hairStyle: 'short', top: 'suit',    shirt: '#17181f', pants: '#17181f', shoe: '#101014', glasses: true },
  villain:        { skin: '#c48a64', hair: '#0e0b0b', hairStyle: 'spiky', top: 'suit',    shirt: '#3a1220', pants: '#16121a', shoe: '#0d0b0e', beard: true },
  thief:          { skin: '#c99570', hair: '#222a36', hairStyle: 'short', top: 'tshirt',  shirt: '#343d4d', pants: '#1f2631', shoe: '#14181f' },
  delivery_rider: { skin: '#dca47a', hair: '#21160f', hairStyle: 'spiky', top: 'tshirt',  shirt: '#10a36b', pants: '#2b3344', shoe: '#f47b20' },
  reporter:       { skin: '#e3ae85', hair: '#26170f', hairStyle: 'short', top: 'suit',    shirt: '#2856a3', pants: '#262c3b', shoe: '#1b1b20', female: false },
  reporter_f:     { skin: '#e8b48c', hair: '#24140f', hairStyle: 'hijab', top: 'suit',    shirt: '#a92f55', pants: '#2a2e3d', shoe: '#33202a', female: true, hijab: '#2c3e66' },
  mechanic:       { skin: '#bd845c', hair: '#1a120d', hairStyle: 'short', top: 'shirt',   shirt: '#233a5e', pants: '#1f3150', shoe: '#3a2a1e', beard: true },
  toddler:        { skin: '#f0bd95', hair: '#2a1a12', hairStyle: 'spiky', top: 'tshirt',  shirt: '#ffb627', pants: '#3f8efc', shoe: '#e8505b', kid: true },
};

const O = '#1e2430';
const ink = (c, f, w = 4) => { if (f) { c.fillStyle = f; c.fill(); } c.lineWidth = w; c.strokeStyle = O; c.stroke(); };
const R = (c, x, y, w, h, f, r = 10) => { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, f); };
const E = (c, x, y, rx, ry, f) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ink(c, f); };
const P = (c, p, f, w = 4) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (f) c.closePath(); ink(c, f, w); };
const wheel = (c, x, r, t) => { E(c, x, -r, r, r, '#222833'); E(c, x, -r, r * 0.62, r * 0.62, '#cfd6df'); for (let i = 0; i < 6; i++) { const a = t * 6 + i * Math.PI / 3; P(c, [[x, -r], [x + Math.cos(a) * r * 0.6, -r + Math.sin(a) * r * 0.6]], null, 3); } E(c, x, -r, r * 0.14, r * 0.14, '#6b7686'); };
const beam = (c, x, y) => { c.save(); c.globalAlpha = 0.25; c.fillStyle = '#ffe89a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 150, y - 40); c.lineTo(x + 150, y + 50); c.fill(); c.restore(); E(c, x, y, 13, 16, '#fff1a8'); };

const VEHICLES = {
  cng(c, t, b) {
    c.save(); c.translate(0, b); P(c, [[-200, -70], [-200, -250], [-140, -320], [90, -320], [180, -180], [215, -140], [205, -70]], '#1f9d57'); R(c, -165, -325, 265, 32, '#ffd23f');
    P(c, [[55, -280], [90, -280], [150, -180], [55, -180]], '#bfe8ff'); R(c, -135, -270, 150, 170, '#14532f'); for (let x = -115; x < 10; x += 30) P(c, [[x, -270], [x, -100]], null, 3); beam(c, 210, -125); c.restore();
    wheel(c, -130, 58, t); wheel(c, 150, 58, t);
  },
  boat(c, t) {
    c.save(); c.translate(0, Math.sin(t * 1.8) * 6); c.rotate(Math.sin(t * 1.3) * 0.03);
    c.beginPath(); c.moveTo(-330, -110); c.quadraticCurveTo(0, 70, 330, -130); c.quadraticCurveTo(0, -50, -330, -110); ink(c, '#7b4a2a', 5);
    c.beginPath(); c.ellipse(-20, -80, 145, 120, 0, Math.PI, 0); c.closePath(); ink(c, '#c9a05a'); for (let x = -120; x <= 80; x += 50) P(c, [[x, -82], [x, -175]], null, 3); P(c, [[-160, -130], [120, -130]], null, 3); c.restore();
  },
  bus(c, t, b) {
    c.save(); c.translate(0, b); R(c, -340, -370, 680, 310, '#e4573d', 36); R(c, -340, -180, 680, 40, '#ffd23f', 0);
    for (let i = 0; i < 5; i++) R(c, -310 + i * 118, -310, 96, 105, '#bfe8ff'); R(c, 272, -310, 56, 200, '#bfe8ff'); R(c, -120, -358, 240, 34, O); R(c, -95, -348, 190, 13, '#ffb000', 5); beam(c, 330, -110); c.restore();
    wheel(c, -220, 68, t); wheel(c, 200, 68, t);
  },
  ambulance(c, t, b) {
    c.save(); c.translate(0, b); R(c, -280, -330, 390, 265, '#fbfcfe', 22); P(c, [[110, -270], [200, -270], [280, -170], [280, -65], [110, -65]], '#fbfcfe');
    P(c, [[135, -245], [190, -245], [245, -175], [135, -175]], '#bfe8ff'); R(c, -280, -150, 560, 28, '#e63946', 0); R(c, -115, -295, 44, 124, '#e63946', 4); R(c, -155, -255, 124, 44, '#e63946', 4);
    const red = Math.floor(t * 5) % 2 === 0; c.save(); c.shadowBlur = 45; c.shadowColor = red ? '#ff2d2d' : '#2d6bff'; R(c, -20, -366, 55, 36, red ? '#ff4545' : '#7a2020'); R(c, 35, -366, 55, 36, red ? '#1d3a7a' : '#4d86ff'); c.restore(); beam(c, 272, -105); c.restore();
    wheel(c, -175, 62, t); wheel(c, 180, 62, t);
  },
  motorbike(c, t, b) {
    wheel(c, -150, 72, t); wheel(c, 150, 72, t); c.save(); c.translate(0, b * 0.6);
    P(c, [[-150, -72], [-30, -80], [20, -150]], null, 14); P(c, [[150, -72], [95, -215], [125, -235]], null, 14); R(c, -60, -130, 110, 70, '#707b8c');
    P(c, [[-30, -150], [20, -205], [95, -200], [110, -150], [40, -125]], '#d7263d'); R(c, -145, -172, 140, 30, '#222833', 15); P(c, [[-40, -75], [-190, -95]], null, 15); beam(c, 120, -195); c.restore();
  },
};

export function drawExtraVehicle(ctx, type, x, y, scale = 1, t = 0) {
  if (!Object.hasOwn(VEHICLES, type)) return false;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineJoin = ctx.lineCap = 'round';
  VEHICLES[type](ctx, t, Math.sin(t * 14) * 2); ctx.restore(); return true;
}
