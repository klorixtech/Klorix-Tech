// default_vector_extra_pack2.js — 5 scenes, 10 held props, 6 FX. Logical size 1080x1920.
const O = '#1e2430';
const ink = (c, f, w = 3) => { if (f) { c.fillStyle = f; c.fill(); } if (w > 0) { c.lineWidth = w; c.strokeStyle = O; c.stroke(); } };
const R = (c, x, y, w, h, f, r = 6, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, f, lw); };
const E = (c, x, y, rx, ry, f, lw = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), 0, 0, Math.PI * 2); ink(c, f, lw); };
const P = (c, p, f, lw = 3) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (f) c.closePath(); ink(c, f, lw); };
const line = (c, p, col, w) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const band = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, y0, 1080, y1 - y0); };
const mod = (a, n) => ((a % n) + n) % n;

const SCENES = {
  rice_field(c, t) {
    band(c, 0, 850, '#7fc4f2', '#fdf0c9'); E(c, 850, 300, 85, 85, '#ffe27a');
    P(c, [[0, 850], [260, 760], [600, 850], [860, 780], [1080, 850], [1080, 900], [0, 900]], '#4f8a5b', 0);
    band(c, 880, 1920, '#c9c64a', '#3f5a2a');
    for (let r = 0; r < 14; r++) { const y = 930 + r * 40; for (let x = (r % 2) * 22; x < 1100; x += 44) { const s = Math.sin(t * 2 + x * .02 + r) * 7; line(c, [[x, y], [x + s, y - 22 - r * 2]], r < 7 ? '#8c8f1f' : '#5d7424', 4); } }
    P(c, [[500, 900], [570, 900], [860, 1920], [220, 1920]], '#b58a5a', 0);
  },
  tea_stall(c, t) {
    band(c, 0, 1200, '#f6b26b', '#ffe8c2'); E(c, 160, 360, 70, 70, '#fff0a8');
    P(c, [[150, 560], [250, 430], [830, 430], [930, 560]], '#7d8a99'); for (let x = 260; x < 830; x += 55) line(c, [[x, 432], [x - 20, 558]], O, 2);
    R(c, 190, 560, 700, 620, '#a9714b'); R(c, 250, 620, 580, 330, '#5a3823');
    for (let i = 0; i < 6; i++) R(c, 285 + i * 88, 650, 60, 90, ['#f4c14e', '#e8505b', '#8fd3c1'][i % 3]);
    R(c, 190, 950, 700, 60, '#c99566'); E(c, 380, 915, 55, 45, '#cfd6df', 3); line(c, [[425, 905], [468, 878]], O, 9);
    for (let k = 0; k < 3; k++) line(c, [0, 1, 2, 3, 4, 5].map(i => [360 + k * 22 + Math.sin(i - t * 3 + k) * 8, 865 - i * 16]), 'rgba(255,255,255,.75)', 5);
    for (const x of [30, 850]) { R(c, x, 1120, 200, 28, '#6a4329'); for (const d of [20, 160]) R(c, x + d, 1148, 18, 80, '#6a4329'); }
    band(c, 1200, 1920, '#a98262', '#38291f');
  },
  rooftop_night(c, t) {
    band(c, 0, 1200, '#0d1533', '#3b3f74');
    for (let i = 0; i < 60; i++) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t + i)); E(c, mod(Math.sin(i * 12.9) * 43758, 1080), mod(Math.sin(i * 78.2) * 24634, 650) + 30, 3, 3, '#fff'); } c.globalAlpha = 1;
    E(c, 830, 300, 90, 90, '#fff4c9'); E(c, 870, 275, 78, 78, '#18214a');
    for (let i = 0; i < 7; i++) { const h = 260 + (i * 137) % 250; R(c, i * 160 - 20, 1060 - h, 145, h + 100, '#1a2147', 3, 0); for (let y = 1080 - h; y < 990; y += 65) for (const dx of [20, 80]) if ((i + y + dx) % 3) R(c, i * 160 - 20 + dx, y, 32, 28, '#ffd36e', 3, 0); }
    R(c, -10, 1060, 1100, 40, '#8b7f8f'); for (let x = 20; x < 1080; x += 110) R(c, x, 1100, 45, 100, '#6f657a');
    band(c, 1200, 1920, '#54495f', '#17131f');
  },
  rainy_street(c, t) {
    band(c, 0, 1200, '#43516b', '#93a2b5');
    for (let i = 0; i < 5; i++) { const x = i * 230 - 40, h = 420 + (i % 3) * 110; R(c, x, 1180 - h, 205, h, ['#6b7690', '#7c6d7e', '#5f7a80'][i % 3]); R(c, x + 20, 1060, 165, 120, '#ffd591'); for (let y = 1220 - h; y < 980; y += 100) for (const dx of [30, 120]) R(c, x + dx, y, 55, 60, '#bcd3ea'); }
    band(c, 1180, 1920, '#4d566a', '#171b26');
    for (let i = 0; i < 9; i++) { const p = mod(t * .8 + i * .17, 1), x = (i * 263) % 1000 + 40, y = 1240 + (i * 71) % 230; c.beginPath(); c.ellipse(x, y, 10 + p * 55, 3 + p * 14, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = `rgba(220,235,255,${.6 * (1 - p)})`; c.stroke(); }
    for (let i = 0; i < 90; i++) { const x = mod(i * 137 - t * 220, 1150), y = mod(i * 229 + t * 1100, 1450); line(c, [[x, y], [x - 9, y + 42]], 'rgba(220,235,255,.4)', 2.5); }
  },
  eid_fair(c, t) {
    band(c, 0, 1200, '#2b1d52', '#e26d5a');
    c.save(); c.translate(790, 700); c.rotate(t * .25); E(c, 0, 0, 280, 280, null, 10); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * 280, y = Math.sin(a) * 280; line(c, [[0, 0], [x, y]], O, 7); c.save(); c.translate(x, y); c.rotate(-t * .25 - 0); R(c, -38, 0, 76, 55, ['#ffca3a', '#1f9d8a'][i % 2], 16); c.restore(); } c.restore();
    line(c, [[790, 700], [640, 1190]], O, 18); line(c, [[790, 700], [940, 1190]], O, 18);
    for (const x of [40, 330]) { R(c, x, 900, 250, 290, '#f4e1c1'); for (let i = 0; i < 5; i++) P(c, [[x - 15 + i * 56, 820], [x + 41 + i * 56, 820], [x + 13 + i * 56, 915]], i % 2 ? '#fff' : '#e8505b'); }
    for (let i = 0; i < 24; i++) { const x = i * 47, y = 240 + Math.sin(i / 23 * Math.PI) * 90; E(c, x, y, 13, 16, (i + Math.floor(t * 3)) % 2 ? '#ffe066' : '#6ef0c2', 2); }
    band(c, 1190, 1920, '#8a5a52', '#24171f');
  },
};

const PROPS = {
  mobile_phone(c, t) { R(c, -24, -52, 48, 92, '#222b3a', 10, 2.2); R(c, -19, -43, 38, 70, Math.floor(t * 2) % 2 ? '#8fe3ff' : '#6fc8f2', 4, 0); },
  money_bundle(c) { for (let i = 0; i < 3; i++) R(c, -48 + i * 4, 4 - i * 14, 92, 34, '#9bd59c', 4, 2.2); R(c, -10, -28, 22, 68, '#f2c14e', 2, 2.2); },
  school_bag(c) { c.beginPath(); c.arc(0, 10, 22, Math.PI, 0); ink(c, null, 6); R(c, -42, 10, 84, 94, '#3a6fd8', 24, 2.2); R(c, -28, 54, 56, 38, '#ffca3a', 10, 2.2); },
  shopping_bag(c) { c.beginPath(); c.arc(0, 18, 21, Math.PI, 0); ink(c, null, 5); P(c, [[-36, 18], [36, 18], [45, 106], [-45, 106]], '#e8715b', 2.2); line(c, [[-14, 30], [-6, 8], [8, -8]], '#3f8f4e', 7); },
  flower_bouquet(c) { P(c, [[-8, 38], [8, 38], [34, -28], [-34, -28]], '#f5e6c8', 2.2); [[-27, -38], [0, -56], [27, -38], [-9, -30], [13, -28]].forEach(([x, y], i) => { E(c, x, y, 16, 16, ['#ef476f', '#ffd166', '#f78c6b'][i % 3], 2.2); E(c, x, y, 5, 5, '#fff'); }); },
  letter(c) { R(c, -48, -32, 96, 64, '#fffaf0', 5, 2.2); line(c, [[-48, -30], [0, 6], [48, -30]], O, 2.2); E(c, 0, 8, 11, 11, '#d7263d', 2.2); },
  key(c) { E(c, 0, -12, 21, 21, '#f2c14e', 2.2); E(c, 0, -12, 8, 8, '#fff', 2.2); R(c, -6, 8, 12, 56, '#f2c14e', 3, 2.2); R(c, 6, 40, 18, 9, '#f2c14e', 2, 2.2); R(c, 6, 55, 13, 9, '#f2c14e', 2, 2.2); },
  medicine_bottle(c) { R(c, -17, -46, 34, 20, '#f4f7fa', 4, 2.2); R(c, -28, -28, 56, 78, '#c97b36', 12, 2.2); R(c, -28, -6, 56, 34, '#fff', 0, 2.2); R(c, -5, -1, 10, 24, '#d7263d', 1, 0); R(c, -12, 6, 24, 10, '#d7263d', 1, 0); },
  sickle(c) { R(c, -8, -8, 16, 60, '#8a5a34', 6, 2.2); c.beginPath(); c.arc(30, -30, 40, 2.5, 5.9); c.lineWidth = 13; c.strokeStyle = O; c.stroke(); c.lineWidth = 8; c.strokeStyle = '#cfd8e3'; c.stroke(); },
  bread(c) { E(c, 0, -4, 42, 27, '#d99a4e', 2.2); for (const x of [-18, 2, 22]) line(c, [[x - 7, -20], [x + 5, -4]], '#f6d08f', 6); },
};

const FX = {
  rain(c, t) { for (let i = 0; i < 50; i++) { const x = mod(i * 97, 600) - 300, y = mod(i * 163 + t * 900, 700) - 250; line(c, [[x, y], [x - 7, y + 34]], 'rgba(130,175,235,.8)', 3); } },
  question_mark(c, t) { c.translate(80, -90 + Math.sin(t * 4) * 8); const draw = (col, w) => { c.beginPath(); c.arc(0, -14, 20, Math.PI, Math.PI * 2.4); c.quadraticCurveTo(0, 10, 0, 22); c.lineWidth = w; c.strokeStyle = col; c.stroke(); E(c, 0, 45, w / 2, w / 2, col); }; draw(O, 17); draw('#ffca3a', 10); },
  idea_bulb(c, t) { c.translate(0, -140); for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6, r = 55 + Math.sin(t * 6) * 5; line(c, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * (r + 22), Math.sin(a) * (r + 22)]], '#ffb703', 7); } E(c, 0, 0, 34, 36, '#ffe066', 3); R(c, -15, 32, 30, 26, '#aab4c2', 5); },
  tears(c, t) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const p = mod(t * .9 + i * .5, 1); c.globalAlpha = 1 - p; E(c, s * (40 + p * 12), p * 90, 8, 13, '#69c8ff', 2.2); } c.globalAlpha = 1; },
  confetti(c, t) { for (let i = 0; i < 45; i++) { const x = mod(i * 113, 700) - 350 + Math.sin(t * 2 + i) * 20, y = mod(i * 71 + t * 180, 600) - 300; c.save(); c.translate(x, y); c.rotate(t * 4 + i); R(c, -8, -4, 16, 8, ['#ef476f', '#ffd166', '#06d6a0', '#4d96ff'][i % 4], 1, 0); c.restore(); } },
  zzz(c, t) { for (let i = 0; i < 3; i++) { const p = mod(t * .5 + i / 3, 1), s = 12 + p * 22, x = 60 + p * 70, y = -50 - p * 140; c.globalAlpha = 1 - p; line(c, [[x, y], [x + s, y], [x, y + s], [x + s, y + s]], O, 7); } c.globalAlpha = 1; },
};

const run = (ctx, table, name, setup) => { if (!Object.hasOwn(table, name)) return false; ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; setup(); table[name](ctx, setup.t); ctx.restore(); return true; };
export function drawExtraScene2(ctx, scene, W = 1080, H = 1920, t = 0) {
  const s = () => ctx.scale(W / 1080, H / 1920); s.t = t; return run(ctx, SCENES, scene, s);
}
export function drawExtraHeldProp2(ctx, propName, wr, side = 1, t = 0, propScale = 1.18) {
  const s = () => { ctx.translate(wr.x, wr.y); ctx.scale(side < 0 ? -propScale : propScale, propScale); }; s.t = t; return run(ctx, PROPS, propName, s);
}
export function drawExtraFxOverlay2(ctx, fxName, x, y, t = 0, scale = 1) {
  const s = () => { ctx.translate(x, y); ctx.scale(scale, scale); }; s.t = t; return run(ctx, FX, fxName, s);
}
