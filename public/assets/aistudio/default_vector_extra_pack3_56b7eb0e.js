// default_vector_extra_pack3.js — 16 looks, 7 animals, 10 ground objects
const L = (skin, hair, hairStyle, top, shirt, pants, shoe, more = {}) => ({ skin, hair, hairStyle, top, shirt, pants, shoe, ...more });
export const EXTRA_LOOKS_3 = {
  farmer: L('#b57d56', '#1c130e', 'short', 'tshirt', '#5c8a3a', '#7a6a52', '#5a4634', { beard: true }),
  fisherman: L('#a9734e', '#17100c', 'spiky', 'tshirt', '#2f7f8f', '#8a3f35', '#4a382a'),
  rickshaw_puller: L('#b0774f', '#2a2019', 'short', 'shirt', '#c2703d', '#3f5f7f', '#4a382a', { beard: true }),
  shopkeeper: L('#d09a72', '#2a1a12', 'bald', 'panjabi', '#e8dcc0', '#f2efe8', '#6a4a2d', { glasses: true }),
  imam: L('#d5a07a', '#3a322c', 'short', 'panjabi', '#f7f7f2', '#f7f7f2', '#6a4a2d', { beard: true }),
  police: L('#c28a63', '#15100d', 'short', 'shirt', '#1f3b63', '#1a2c48', '#111111'),
  businessman: L('#dca77f', '#1d130f', 'short', 'suit', '#33415c', '#242c40', '#15161a', { glasses: true }),
  chef: L('#d39b73', '#221610', 'short', 'apron', '#f5f5f0', '#3b4252', '#222222'),
  teacher_f: L('#e4af88', '#24140f', 'bun', 'saree', '#1f7a6d', '#1f7a6d', '#5a2b2b', { female: true, glasses: true }),
  doctor_f: L('#e8b48c', '#24140f', 'ponytail', 'coat', '#5fa8d3', '#2e3a4f', '#222222', { female: true }),
  nurse: L('#e2ad86', '#24140f', 'bun', 'kurti', '#8fd3e8', '#f4f7fa', '#f4f7fa', { female: true }),
  grandma: L('#c99270', '#d9d6d0', 'bun', 'saree', '#eeeae0', '#eeeae0', '#6a4a2d', { female: true, glasses: true }),
  village_woman: L('#bd8560', '#1b100c', 'bun', 'saree', '#d1495b', '#d1495b', '#6b2c2c', { female: true }),
  bride: L('#eab48f', '#1d100c', 'bun', 'saree', '#c1121f', '#c1121f', '#d4a017', { female: true }),
  groom: L('#d9a47c', '#1d130f', 'short', 'panjabi', '#f1d9a0', '#7b1e3a', '#d4a017'),
  student_girl: L('#edbb94', '#241610', 'ponytail', 'kurti', '#3a6fd8', '#f4f7fa', '#222222', { female: true, kid: true }),
};

const O = '#1e2430';
const ink = (c, f, w = 4) => { if (f) { c.fillStyle = f; c.fill(); } if (w > 0) { c.lineWidth = w; c.strokeStyle = O; c.stroke(); } };
const R = (c, x, y, w, h, f, r = 10, lw = 4) => { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, f, lw); };
const E = (c, x, y, rx, ry, f, lw = 4) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), 0, 0, Math.PI * 2); ink(c, f, lw); };
const P = (c, p, f, lw = 4) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (f) c.closePath(); ink(c, f, lw); };
const eye = (c, x, y) => E(c, x, y, 6, 6, O, 0);
const legs = (c, xs, h, w, col, t) => xs.forEach((x, i) => R(c, x + Math.sin(t * 3 + i * 2) * 2, -h, w, h, col, 8));
const wheel = (c, x, r, t) => { E(c, x, -r, r, r, null, 9); for (let i = 0; i < 6; i++) { const a = t * 5 + i * Math.PI / 3; P(c, [[x, -r], [x + Math.cos(a) * r, -r + Math.sin(a) * r]], null, 3); } E(c, x, -r, 9, 9, '#cfd6df'); };

const ANIMALS = {
  cow(c, t) { legs(c, [-130, -80, 40, 90], 110, 30, '#a4643c', t); E(c, -10, -165, 155, 85, '#b97446'); E(c, -60, -175, 45, 35, '#f3e3cf', 0); P(c, [[-160, -190], [-195 + Math.sin(t * 3) * 14, -80]], null, 8); P(c, [[130, -290], [105, -330], [150, -305]], '#f3e3cf'); P(c, [[185, -290], [215, -325], [170, -305]], '#f3e3cf'); E(c, 160, -245, 62, 66, '#b97446'); E(c, 175, -208, 48, 32, '#f0b9a8'); eye(c, 145, -262); eye(c, 188, -262); eye(c, 162, -208); eye(c, 192, -208); },
  goat(c, t) { legs(c, [-75, -45, 20, 50], 75, 16, '#d9d2c5', t); E(c, -10, -105, 90, 50, '#efe9dd'); P(c, [[-95, -125], [-120, -160]], null, 10); P(c, [[70, -185], [55, -235], [88, -192]], '#8a7a68'); E(c, 88, -160, 40, 38, '#efe9dd'); P(c, [[75, -125], [90, -90], [103, -127]], '#d9d2c5'); eye(c, 100, -168); },
  cat(c, t) { c.beginPath(); c.moveTo(-55, -30); c.quadraticCurveTo(-125, -40, -95 + Math.sin(t * 3) * 18, -125); c.lineWidth = 20; c.strokeStyle = O; c.stroke(); c.lineWidth = 13; c.strokeStyle = '#f2a541'; c.stroke(); E(c, 0, -55, 65, 55, '#f2a541'); P(c, [[12, -140], [18, -195], [52, -158]], '#f2a541'); P(c, [[60, -158], [94, -195], [98, -138]], '#f2a541'); E(c, 55, -125, 48, 42, '#f2a541'); eye(c, 40, -132); eye(c, 74, -132); E(c, 57, -113, 7, 5, '#e8707a', 0); },
  dog(c, t) { legs(c, [-85, -55, 25, 55], 65, 20, '#a8743f', t); P(c, [[-88, -115], [-130 + Math.sin(t * 9) * 12, -175]], null, 14); E(c, -10, -95, 95, 48, '#c8914f'); E(c, 85, -150, 52, 48, '#c8914f'); E(c, 48, -150, 18, 38, '#8a5a30'); E(c, 125, -135, 30, 22, '#e6c193'); E(c, 150, -142, 10, 9, O, 0); eye(c, 98, -165); },
  hen(c, t) { P(c, [[-12, -30], [-16, 0]], null, 7); P(c, [[18, -30], [22, 0]], null, 7); P(c, [[-45, -80], [-95, -125], [-80, -55]], '#e8e2d6'); E(c, 0, -65, 58, 45, '#fff8ea'); const b = Math.max(0, Math.sin(t * 4)) * 22; for (const dx of [-10, 6, 20]) E(c, 45 + dx, -138 + b, 10, 12, '#d7263d', 3); E(c, 50, -112 + b, 30, 30, '#fff8ea'); P(c, [[76, -116 + b], [102, -106 + b], [76, -100 + b]], '#f4a024'); eye(c, 58, -118 + b); },
  crow(c, t) { P(c, [[-5, -30], [-8, 0]], null, 6); P(c, [[18, -30], [22, 0]], null, 6); P(c, [[-35, -55], [-100, -35], [-40, -35]], '#242833'); E(c, 0, -60, 52, 34, '#2c313f'); E(c, 42, -95, 28, 27, '#2c313f'); P(c, [[66, -102], [105, -90], [66, -82]], '#6b7280'); E(c, -8, -62 - Math.abs(Math.sin(t * 5)) * 8, 30, 16, '#3d4456'); E(c, 50, -100, 6, 6, '#fff', 0); },
  fish(c, t) { c.translate(0, -60 + Math.sin(t * 3) * 8); const w = Math.sin(t * 9) * 12; P(c, [[-55, 0], [-110, -40 + w], [-110, 40 + w]], '#6fa8c9'); E(c, 0, 0, 72, 38, '#8fc5dd'); P(c, [[-10, -36], [15, -62], [30, -33]], '#6fa8c9'); eye(c, 38, -8); P(c, [[15, -22], [5, 0], [15, 22]], null, 3); },
};

const OBJECTS = {
  rickshaw(c, t) { wheel(c, -130, 75, t); wheel(c, 160, 68, t); P(c, [[-130, -75], [10, -85], [75, -190], [160, -68]], null, 10); P(c, [[10, -85], [0, -170]], null, 10); R(c, -30, -188, 62, 18, O); P(c, [[75, -190], [95, -235], [125, -232]], null, 9); R(c, -200, -170, 150, 45, '#1f9d8a'); c.beginPath(); c.arc(-135, -175, 125, Math.PI, Math.PI * 1.72); c.lineTo(-135, -175); c.closePath(); ink(c, '#e63946'); },
  bed(c) { R(c, -250, -220, 40, 220, '#8a5634'); R(c, 210, -150, 40, 150, '#8a5634'); R(c, -230, -110, 460, 60, '#6fa8dc'); R(c, -205, -155, 120, 50, '#fffaf0', 22); },
  table(c) { for (const x of [-150, 125]) R(c, x, -180, 25, 180, '#7a4a2b'); R(c, -180, -205, 360, 32, '#a8744a'); },
  chair(c) { R(c, -70, -280, 24, 280, '#7a4a2b'); R(c, 50, -130, 22, 130, '#7a4a2b'); R(c, -75, -150, 155, 28, '#a8744a'); R(c, -65, -265, 40, 80, '#a8744a'); },
  tube_well(c, t) { R(c, -75, -22, 150, 22, '#aab4c2'); R(c, -22, -180, 44, 160, '#3f7f5f'); R(c, -32, -212, 64, 36, '#2f6b4f'); P(c, [[-20, -200], [-120, -245 + Math.sin(t * 5) * 25]], null, 14); P(c, [[22, -160], [85, -160], [85, -130]], null, 18); const p = (t * 1.6) % 1; E(c, 85, -125 + p * 100, 7, 11, '#69c8ff', 2); },
  haystack(c) { c.beginPath(); c.moveTo(-170, 0); c.quadraticCurveTo(-150, -230, 0, -300); c.quadraticCurveTo(150, -230, 170, 0); c.closePath(); ink(c, '#e0b44c'); for (let x = -120; x <= 120; x += 40) P(c, [[0, -280], [x, -20]], null, 2); P(c, [[0, -300], [0, -345]], null, 9); },
  banana_tree(c, t) { R(c, -20, -250, 40, 250, '#7aa35a'); for (const [dx, dy] of [[-170, -40], [-130, -140], [0, -190], [135, -135], [170, -30]]) { const s = Math.sin(t * 1.4 + dx) * 10; c.beginPath(); c.moveTo(0, -245); c.quadraticCurveTo(dx * .3 - dy * .2, -245 + dy - 45, dx + s, -245 + dy); c.quadraticCurveTo(dx * .6, -225 + dy * .3, 0, -245); ink(c, '#3f8f4e'); } },
  food_cart(c, t) { wheel(c, -100, 48, t * 0); wheel(c, 100, 48, t * 0); R(c, -150, -190, 300, 100, '#e8715b'); for (const x of [-135, 135]) P(c, [[x, -190], [x, -300]], null, 8); P(c, [[-175, -290], [-130, -345], [130, -345], [175, -290]], '#ffca3a'); for (const x of [-80, 0, 80]) E(c, x, -208, 30, 20, '#f4e1c1'); },
  tv(c, t) { R(c, -75, -60, 150, 60, '#7a4a2b'); R(c, -145, -250, 290, 180, '#222b3a', 16); R(c, -128, -234, 256, 148, ['#6fc8f2', '#8fd3a8', '#f2b56f'][Math.floor(t) % 3], 6); },
  water_pot_stand(c) { P(c, [[-80, 0], [-45, -90], [45, -90], [80, 0]], null, 10); for (const [y, r] of [[-150, 68], [-255, 48]]) { E(c, 0, y, r, r * .92, '#b8633f'); R(c, -r * .35, y - r - 14, r * .7, 20, '#8d452b'); } },
};

function run(ctx, table, name, x, y, scale, t) {
  if (!Object.hasOwn(table, name)) return false;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.lineJoin = ctx.lineCap = 'round';
  table[name](ctx, t); ctx.restore(); return true;
}
// (x, y) = bottom centre on the ground, facing right; negative scaleX can be applied by the caller
export const drawExtraAnimal = (ctx, type, x, y, scale = 1, t = 0) => run(ctx, ANIMALS, type, x, y, scale, t);
export const drawExtraObject = (ctx, type, x, y, scale = 1, t = 0) => run(ctx, OBJECTS, type, x, y, scale, t);
