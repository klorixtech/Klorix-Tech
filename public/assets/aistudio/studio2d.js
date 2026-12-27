/* studio2d: deterministic 2D animation engine. Every function returns an SVG string for time t (seconds).
   No dependencies. Works in a browser (window.S2D) and in Node (require). Stage: 540 x 960. */
(function (root) {
'use strict';
const LINE = '#2A1A12';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const color = (c, d = '#888') => (/^#[0-9a-fA-F]{3,8}$/.test(c) ? c : d);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ease = (p) => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
/** damped spring 0 -> 1 with slight overshoot; t = seconds since start */
const spring = (t, freq = 2.6, damp = 7) => (t <= 0 ? 0 : 1 - Math.exp(-damp * t) * Math.cos(2 * Math.PI * freq * 0.6 * t));
/** smooth repeatable noise, about -1..1 */
const noise = (t, seed = 0) => (Math.sin(t * 1.3 + seed) + Math.sin(t * 2.17 + seed * 2.7) * 0.5 + Math.sin(t * 3.71 + seed * 5.1) * 0.25) / 1.75;
const shade = (hex, k) => {
  let h = color(hex).slice(1); if (h.length < 6) h = h.slice(0, 3).split('').map((c) => c + c).join('');
  const to = k > 0 ? 255 : 0, p = Math.abs(k);
  return '#' + [0, 2, 4].map((i) => Math.round(lerp(parseInt(h.substr(i, 2), 16), to, p)).toString(16).padStart(2, '0')).join('');
};
const P = (d, fill, w = 3, extra = '') => `<path d="${d}" fill="${fill}"${/stroke=/.test(extra) ? '' : ` stroke="${w ? LINE : 'none'}" stroke-width="${w}"`} stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const E = (cx, cy, rx, ry, fill, w = 3, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${w ? LINE : 'none'}" stroke-width="${w}" ${extra}/>`;
const G = (tf, inner, extra = '') => `<g transform="${tf}" ${extra}>${inner}</g>`;

/* ---------- characters ---------- */
const LOOKS = {
  youngMan: { skin: '#B7774A', hair: '#1b130f', top: '#4F86B5', bottom: '#27324C', style: 'side' },
  youngWoman: { skin: '#C4855A', hair: '#1d1310', top: '#C85470', bottom: '#4B2E4F', style: 'long', female: true },
  hijabWoman: { skin: '#C08157', hair: '#2F6F68', top: '#3F837A', bottom: '#27504B', style: 'hijab', female: true },
  mother: { skin: '#B5764C', hair: '#20150f', top: '#A8473A', bottom: '#7C2F28', style: 'bun', female: true },
  elder: { skin: '#A66B42', hair: '#C9C5BF', top: '#EFE5CC', bottom: '#77818C', style: 'short', beard: '#D8D4CE', glasses: true },
  boy: { skin: '#B7774A', hair: '#1b130f', top: '#E0A63C', bottom: '#36506B', style: 'short', scale: 0.7 },
  girl: { skin: '#C4855A', hair: '#1d1310', top: '#7E67B5', bottom: '#45386A', style: 'bun', female: true, scale: 0.68 },
};
/* hand targets for the right side (x is mirrored for the left), elbow bend sign */
const POSES = {
  idle: { r: [50, -104], l: [50, -104] }, wave: { r: [108, -258], l: [50, -104], wave: 1, in: 1 },
  point: { r: [118, -214], l: [50, -104] }, explain: { r: [86, -168], l: [86, -168], in: 1 },
  think: { r: [16, -220], l: [20, -150] }, cheer: { r: [98, -284], l: [98, -284], in: 1 },
  hold: { r: [24, -160], l: [24, -160] }, hips: { r: [34, -128], l: [34, -128] },
  type: { r: [30, -138], l: [30, -138], tap: 1 }, cry: { r: [16, -248], l: [16, -248], in: 1 },
};
const BROWS = { neutral: [0, 0], happy: [-2, -3], sad: [3, -6], angry: [-5, 6], surprised: [-10, -10], worried: [1, -8], thinking: [-8, 0] };
const ik = (s, t, a, b, bend) => {
  let dx = t[0] - s[0], dy = t[1] - s[1]; const d0 = Math.hypot(dx, dy) || 0.001, d = Math.min(d0, a + b - 0.01);
  dx /= d0; dy /= d0; const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)) * bend;
  return { j: [s[0] + dx * x - dy * h, s[1] + dy * x + dx * h], e: [s[0] + dx * d, s[1] + dy * d] };
};
/** tapered limb: thicker at the root, rounded joints, one clean outline */
const limb = (a, b, c, w1, w2, w3, fill) => {
  const seg = (p, q, u, v) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    return `M${p[0] + nx * u},${p[1] + ny * u} L${q[0] + nx * v},${q[1] + ny * v} L${q[0] - nx * v},${q[1] - ny * v} L${p[0] - nx * u},${p[1] - ny * u} Z`; };
  const parts = (w) => P(seg(a, b, w1 / 2, w2 / 2), fill, w) + P(seg(b, c, w2 / 2, w3 / 2), fill, w) + E(a[0], a[1], w1 / 2, w1 / 2, fill, w) + E(b[0], b[1], w2 / 2, w2 / 2, fill, w) + E(c[0], c[1], w3 / 2, w3 / 2, fill, w);
  return parts(5) + parts(0); // outline pass, then fill pass hides inner seams
};

/** o: {id, look, x, y, scale, emotion, pose, fromPose, poseStart, talk(0..1), walk:{from,to,start,end}, sit, flip, lookAt(-1..1)} */
function character(o, t) {
  const L = typeof o.look === 'object' ? o.look : LOOKS[o.look] || LOOKS.youngMan;
  const k = num(L.scale, 1) * num(o.scale, 1), seed = String(o.id || o.look).length * 1.7 + num(o.x) * 0.01;
  let x = num(o.x, 270), walking = false, dir = o.flip ? -1 : 1, phase = 0;
  const y = num(o.y, 700);
  if (o.walk) {
    const { from, to, start = 0, end = 2 } = o.walk, p = clamp((t - start) / Math.max(0.01, end - start));
    x = lerp(from, to, p); walking = p > 0 && p < 1; dir = to < from ? -1 : 1;
    phase = Math.abs(x - from) / (136 * k); // phase follows distance, so feet do not slide
  }
  const breathe = Math.sin(t * 2.1 + seed) * 1.6;
  const bob = walking ? -Math.abs(Math.sin(phase * 2 * Math.PI)) * 7 : breathe;
  const sitDrop = o.sit ? 46 : 0;
  const since = t - num(o.poseStart, 0), a = POSES[o.fromPose] || POSES.idle, b = POSES[o.pose] || POSES.idle;
  const m = o.pose ? spring(since) : 1;
  const legY = -112 + sitDrop + (walking ? bob : breathe * 0.4);
  const leg = (s) => {
    let foot = [s * 22, -8], bend = -s * 0.2;
    if (walking) { const u = (phase + (s > 0 ? 0.5 : 0)) % 1;
      foot = u < 0.5 ? [lerp(34, -34, u * 2), -8] : [lerp(-34, 34, ease((u - 0.5) * 2)), -8 - Math.sin((u - 0.5) * 2 * Math.PI) * 26]; bend = -1; }
    if (o.sit) { const knee = [s * 18 + 50, legY + 8], end = [s * 18 + 48, -8]; return limb([s * 18, legY], knee, end, 28, 22, 17, L.bottom) + E(end[0] + 9, end[1] + 3, 20, 9, '#33241B'); }
    const r = ik([s * 18, legY], foot, 55, 54, bend);
    return limb([s * 18, legY], r.j, r.e, 28, 22, 17, L.bottom) + E(r.e[0] + (walking ? 8 : s * 4), r.e[1] + 3, 20, 9, '#33241B');
  };
  const arm = (s) => {
    const key = s > 0 ? 'r' : 'l', sh = [s * (L.female ? 31 : 38), -208 + bob + sitDrop];
    let tx = lerp(a[key][0], b[key][0], m) * s, ty = lerp(a[key][1], b[key][1], m) + sitDrop + bob + noise(t * 1.4, seed + s) * 2;
    if (b.wave && s > 0) tx += Math.sin(t * 9) * 15 * clamp(m);
    if (b.tap) ty += Math.sin(t * 14 + s * 1.6) * 4;
    if (walking && (!o.pose || o.pose === 'idle')) tx += Math.cos(phase * 2 * Math.PI) * s * 30;
    const r = ik(sh, [tx, ty], 54, 52, (b.in && m > 0.5 ? s : -s));
    const hand = E(r.e[0], r.e[1], 11, 12, L.skin, 2.5) + E(r.e[0] - s * 8, r.e[1] - 4, 4.5, 6, L.skin, 2)
      + (o.pose === 'point' && s > 0 && m > 0.6 ? limb([r.e[0] + 5, r.e[1] - 2], [r.e[0] + 14, r.e[1] - 3], [r.e[0] + 24, r.e[1] - 4], 8, 7, 6, L.skin) : '');
    return limb(sh, r.j, r.e, 22, 16, 13, L.top) + hand;
  };
  const by = bob + sitDrop;
  const torso = P(L.female
    ? `M-33,${-220 + by} Q0,${-236 + by} 33,${-220 + by} Q24,${-168 + by} 32,${-140 + by} L46,${-92 + by} Q0,${-78 + by} -46,${-92 + by} L-32,${-140 + by} Q-24,${-168 + by} -33,${-220 + by}Z`
    : `M-43,${-218 + by} Q0,${-238 + by} 43,${-218 + by} L32,${-106 + by} Q0,${-96 + by} -32,${-106 + by}Z`, L.top)
    + P(`M10,${-222 + by} Q36,${-175 + by} 22,${-103 + by} L32,${-107 + by} L42,${-217 + by}Z`, '#000', 0, 'opacity="0.14"')
    + P(`M-13,${-226 + by} Q0,${-205 + by} 13,${-226 + by}`, 'none', 2.5);

  // head
  const emo = BROWS[o.emotion] ? o.emotion : 'neutral', talk = clamp(num(o.talk));
  const lookX = clamp(num(o.lookAt), -1, 1) * dir + (Math.floor(noise(t * 0.7, seed) * 3) / 6);
  const blink = (t + seed) % 3.6 < 0.13;
  const tilt = noise(t * 0.8, seed) * 2.5 + (emo === 'sad' ? 7 : emo === 'thinking' ? -6 : 0) + talk * Math.sin(t * 7) * 2;
  const sway = noise(t * 1.6, seed + 3) * 3 + (walking ? Math.sin(phase * 4 * Math.PI) * 6 : 0); // hair follow-through
  const st = L.style, [bo, bi] = BROWS[emo];
  let back = '', front = '';
  if (st === 'long') back = P(`M-46,-10 Q${-58 + sway},40 ${-40 + sway * 1.6},76 L${40 + sway * 1.6},76 Q${58 + sway},40 46,-10Z`, L.hair);
  if (st === 'bun') back = E(sway * 0.4, -50, 20, 18, L.hair);
  if (st === 'hijab') back = P(`M-53,0 Q-54,-62 0,-62 Q54,-62 53,0 Q52,48 ${40 + sway},74 L${-40 + sway},74 Q-52,48 -53,0Z`, L.hair);
  if (st === 'short' || st === 'bun') front = P('M-41,-8 Q-45,-52 0,-52 Q45,-52 41,-8 Q30,-33 0,-31 Q-30,-33 -41,-8Z', L.hair, 2.5);
  if (st === 'side' || st === 'long') front = P('M-42,-4 Q-49,-57 4,-54 Q47,-52 42,-4 Q37,-27 20,-33 Q0,-13 -34,-20Z', L.hair, 2.5) + P('M-20,-44 Q0,-52 22,-44', 'none', 0, `stroke="${shade(L.hair, 0.35)}" stroke-width="3"`);
  if (st === 'hijab') front = P('M-40,-12 Q-20,-42 0,-42 Q20,-42 40,-12 Q36,-53 0,-53 Q-36,-53 -40,-12Z', L.hair, 2);
  const eyeR = emo === 'surprised' ? 7 : 5.5;
  const eye = (s) => P(`M${s * 25},${-17 + bo} Q${s * 17},${-19 + (bo + bi) / 2} ${s * 7},${-16 + bi}`, 'none', 3.5)
    + (blink ? P(`M${s * 16 - 7},-3 Q${s * 16},1 ${s * 16 + 7},-3`, 'none', 3)
      : E(s * 16, -3, eyeR + 3, eyeR + 2.5, '#fff', 1.5) + E(s * 16 + lookX * 3, -2, eyeR - 0.5, eyeR, '#4A2A18', 0) + E(s * 16 + lookX * 3, -2, 2.6, 2.6, '#140B07', 0) + E(s * 16 + lookX * 3 + 1.8, -4.5, 1.7, 1.7, '#fff', 0)
        + P(`M${s * 16 - 9},-7 Q${s * 16},-13 ${s * 16 + 9},-7`, 'none', 2.5))
    + (L.female ? P(`M${s * 24},-8 l${s * 5},-4`, 'none', 2) : '')
    + E(s * 26, 12, 8, 5, '#E2645A', 0, `opacity="${emo === 'happy' ? 0.4 : 0.16}"`);
  let mouth;
  if (talk > 0.1) {
    const v = Math.floor(t * 9 + seed) % 3, rx = [11, 7, 9][v], ry = 2 + talk * [6, 9, 4][v];
    mouth = E(0, 23, rx, ry, '#5A1F1A', 2) + P(`M${-rx * 0.6},${23 - ry * 0.55} h${rx * 1.2}`, 'none', 0, 'stroke="#fff" stroke-width="2.5"') + E(0, 23 + ry * 0.5, rx * 0.5, ry * 0.3, '#D4685E', 0);
  } else if (emo === 'surprised') mouth = E(0, 23, 6, 8, '#5A1F1A', 2);
  else mouth = P(`M-12,22 Q0,${22 + ({ happy: 14, sad: -9, angry: -8, worried: -5 }[emo] || 3)} 12,22`, 'none', 3);
  const tear = o.pose === 'cry' ? [-1, 1].map((s) => E(s * 18, 8 + ((t * 40 + s * 9) % 30), 3, 5, '#8FD0F5', 1)).join('') : '';
  const head = back + (st === 'hijab' ? '' : P('M-11,28 L-11,54 L11,54 L11,28Z', shade(L.skin, -0.12), 0) + [-1, 1].map((s) => E(s * 39, 2, 9, 11, L.skin, 2.5)).join(''))
    + P('M-39,-10 Q-39,-46 0,-46 Q39,-46 39,-10 Q40,22 20,37 Q0,50 -20,37 Q-40,22 -39,-10Z', L.skin)
    + P('M20,-38 Q42,-8 30,24 Q18,40 4,44 Q34,38 38,6 Q42,-24 20,-38Z', '#000', 0, 'opacity="0.1"')
    + front + (L.beard ? P('M-35,8 Q-18,16 0,12 Q18,16 35,8 Q32,54 0,58 Q-32,54 -35,8Z', L.beard, 2) : '')
    + eye(-1) + eye(1) + P(`M${lookX * 2},-1 q6,11 -3,12`, 'none', 2, 'opacity="0.6"')
    + (L.glasses ? E(-16, -3, 13, 12, 'none', 2.5) + E(16, -3, 13, 12, 'none', 2.5) + P('M-3,-4 h6', 'none', 2.5) : '') + mouth + tear;

  const inner = E(0, 2, 62, 9, '#000', 0, 'opacity="0.18"') + leg(-1) + leg(1) + torso + G(`translate(0 ${-272 + by}) rotate(${tilt})`, head) + arm(-1) + arm(1);
  return G(`translate(${x} ${y}) scale(${dir * k} ${k})`, inner);
}

/* ---------- objects: any object is a JSON list of parts ---------- */
function part(p, t, i) {
  const fill = p.fill === 'none' ? 'none' : color(p.fill, '#999'), w = num(p.outline, 3);
  let body = '';
  if (p.type === 'rect') body = `<rect x="${num(p.x)}" y="${num(p.y)}" width="${Math.max(0, num(p.w, 10))}" height="${Math.max(0, num(p.h, 10))}" rx="${num(p.r, 4)}" fill="${fill}" stroke="${LINE}" stroke-width="${w}"/>`;
  else if (p.type === 'circle') body = E(num(p.x), num(p.y), Math.max(0, num(p.r, 10)), Math.max(0, num(p.r, 10)), fill, w);
  else if (p.type === 'ellipse') body = E(num(p.x), num(p.y), Math.max(0, num(p.rx, 10)), Math.max(0, num(p.ry, 6)), fill, w);
  else if (p.type === 'poly' && Array.isArray(p.points)) body = P('M' + p.points.map((q) => `${num(q[0])},${num(q[1])}`).join(' L') + 'Z', fill, w);
  else if (p.type === 'path') body = P(String(p.d || '').replace(/[^MmLlHhVvCcSsQqTtAaZz0-9 .,\-]/g, ''), fill, w);
  else if (p.type === 'line' && Array.isArray(p.points)) body = P('M' + p.points.map((q) => `${num(q[0])},${num(q[1])}`).join(' L'), 'none', 0, `stroke="${color(p.stroke, LINE)}" stroke-width="${num(p.width, 5)}"`);
  else if (p.type === 'text') body = `<text x="${num(p.x)}" y="${num(p.y)}" text-anchor="middle" font-family="Hind Siliguri, sans-serif" font-weight="700" font-size="${num(p.size, 20)}" fill="${fill}">${esc(p.text || '')}</text>`;
  else if (p.type === 'group' && Array.isArray(p.parts)) body = p.parts.map((q, j) => part(q, t, j)).join('');
  const an = p.anim; if (!an) return body;
  const sp = num(an.speed, 1), amt = num(an.amount, 10), [px, py] = Array.isArray(an.pivot) ? [num(an.pivot[0]), num(an.pivot[1])] : [num(p.x), num(p.y)];
  const w2 = t * sp * 2 * Math.PI + i;
  if (an.type === 'spin') return G(`rotate(${(t * sp * 360) % 360} ${px} ${py})`, body);
  if (an.type === 'swing') return G(`rotate(${Math.sin(w2) * amt} ${px} ${py})`, body);
  if (an.type === 'bob') return G(`translate(0 ${Math.sin(w2) * amt})`, body);
  if (an.type === 'pulse') { const s = 1 + Math.sin(w2) * amt / 100; return G(`translate(${px} ${py}) scale(${s}) translate(${-px} ${-py})`, body); }
  if (an.type === 'rise') { const u = (t * sp + i * 0.33) % 1; return G(`translate(${Math.sin(u * 6) * 4} ${-u * amt})`, body, `opacity="${1 - u}"`); }
  return body;
}
/** spec: {name, parts:[...]} with origin at bottom centre, y negative is up. o: {x,y,scale,appear} */
function object(spec, t, o = {}) {
  const s = num(o.scale, 1) * (o.appear == null ? 1 : Math.max(0, spring(t - o.appear)));
  if (s <= 0.001 || !spec || !Array.isArray(spec.parts)) return '';
  return G(`translate(${num(o.x, 270)} ${num(o.y, 700)}) scale(${s})`, spec.parts.slice(0, 200).map((p, i) => part(p, t, i)).join(''));
}

/* ---------- backgrounds, weather, camera ---------- */
function background(kind, t, camX = 0) {
  const rect = (y, h, f) => `<rect x="-200" y="${y}" width="940" height="${h}" fill="${f}"/>`;
  const sky = (a, b) => `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` + rect(-200, 1360, 'url(#sky)');
  if (kind === 'room' || kind === 'roomNight') {
    const n = kind === 'roomNight';
    return rect(-200, 1360, n ? '#3B4466' : '#E9D9BC') + rect(690, 500, n ? '#2B3150' : '#B98E62') + rect(684, 8, n ? '#222741' : '#8A6440')
      + `<rect x="50" y="170" width="130" height="140" rx="8" fill="${n ? '#141A33' : '#BFE3F5'}" stroke="${LINE}" stroke-width="5"/>` + P('M115,170 V310 M50,240 H180', 'none', 4)
      + (n ? E(150, 205, 15, 15, '#F6EBC0', 0) : '');
  }
  const night = kind === 'night', dusk = kind === 'sunset';
  let s = sky(night ? '#141A38' : dusk ? '#F08A5D' : '#9ED4F5', night ? '#34406B' : dusk ? '#FBD38D' : '#E6F5FC');
  s += night ? Array.from({ length: 40 }, (_, i) => E((i * 137) % 540, (i * 71) % 420, 1.6, 1.6, '#fff', 0, `opacity="${0.5 + 0.5 * Math.sin(t * 2 + i)}"`)).join('') + E(420, 190, 34, 34, '#F6EBC0', 0) : E(420, dusk ? 430 : 190, 40, 40, dusk ? '#FFE08A' : '#FFD24D', 0);
  const hill = (depth, y, f) => { const dx = -camX * depth; return P(`M-300,${y} Q${-100 + dx},${y - 120} ${120 + dx},${y - 30} T${520 + dx},${y - 50} T900,${y} V1200 H-300Z`, f, 0); };
  return s + hill(0.2, 610, night ? '#27365A' : '#A9CDA0') + hill(0.45, 660, night ? '#1F2E4A' : '#7FB277') + rect(668, 500, night ? '#1B2A38' : '#6A9C57');
}
function weather(kind, t) {
  const n = { rain: 70, leaves: 16, dust: 30, snow: 50 }[kind]; if (!n) return '';
  return Array.from({ length: n }, (_, i) => {
    const bx = (i * 97.3) % 600 - 30, by = (i * 173.7) % 1000;
    if (kind === 'rain') return P(`M${bx},${(by + t * 700) % 1000} l-5,20`, 'none', 0, 'stroke="#BFE0FA" stroke-width="2.5" opacity="0.7"');
    const y = (by + t * (kind === 'dust' ? -18 : 70)) % 1000, x = bx + Math.sin(t * 1.5 + i) * 25, py = y < 0 ? y + 1000 : y;
    if (kind === 'leaves') return G(`translate(${x} ${py}) rotate(${t * 90 + i * 40})`, E(0, 0, 9, 4, i % 2 ? '#C9802E' : '#8FA83C', 1));
    return E(x, py, kind === 'dust' ? 2 : 3.5, kind === 'dust' ? 2 : 3.5, '#fff', 0, 'opacity="0.6"');
  }).join('');
}
/** keys: [{t,zoom,x,y}] smooth camera with tiny handheld drift */
function cameraAt(keys, t) {
  const k = keys && keys.length ? keys : [{ t: 0, zoom: 1, x: 270, y: 480 }];
  let a = k[0], b = k[0];
  for (let i = 0; i < k.length; i++) if (t >= k[i].t) { a = k[i]; b = k[i + 1] || k[i]; }
  const p = b === a ? 0 : ease((t - a.t) / (b.t - a.t)), v = (key, d) => lerp(num(a[key], d), num(b[key], d), p);
  return { zoom: v('zoom', 1), x: v('x', 270) + noise(t * 0.6, 1) * 1.5, y: v('y', 480) + noise(t * 0.5, 9) * 1.5 };
}

/* ---------- scene ---------- */
/** scene: {background, weather, camera:[..], library:{name:spec}, items:[{kind:'character'|'object', from, to, ...}]} */
function renderScene(scene, t) {
  const c = cameraAt(scene.camera, t), lib = scene.library || {};
  const items = (scene.items || []).filter((i) => t >= num(i.from, 0) && t < num(i.to, 1e9)).map((i) => {
    if (i.kind === 'object') return object(lib[i.name] || i.spec, t, i);
    const act = (i.acts || []).filter((q) => t >= q.t), cur = Object.assign({}, i);
    act.forEach((q) => { if (q.pose && q.pose !== cur.pose) { cur.fromPose = cur.pose || 'idle'; cur.poseStart = q.t; } Object.assign(cur, q); });
    const speaking = (cur.speak || []).some(([s, e]) => t >= s && t <= e);
    cur.talk = speaking ? (scene.rms ? num(scene.rms[Math.floor(t * 30)]) : 0.4 + 0.6 * Math.abs(noise(t * 6, 2))) : 0;
    return character(cur, t);
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">`
    + G(`translate(270 480) scale(${c.zoom}) translate(${-c.x} ${-c.y})`, background(scene.background, t, c.x - 270) + items)
    + weather(scene.weather, t) + `</svg>`;
}
const api = { renderScene, character, object, background, weather, cameraAt, spring, ease, noise, LOOKS, POSES };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.S2D = api;
})(typeof window !== 'undefined' ? window : globalThis);
