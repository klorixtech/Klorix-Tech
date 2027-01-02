/* =====================================================================
   CLEAR-FACE REELS PRO v6 MODULE (pro_v6.js)
   Modular Canvas 2D upgrade for Default Vector — zero ctx.filter,
   30 FPS WebCodecs safe, face-safe gentle lighting & crisp eyes intact.
   Exposes window.PRO_V6 for Reels_Maker_Studio_7bdd44b1.html.
   ===================================================================== */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const OUT = '#2a1b17';
  const G = 1560;
  const X0 = -600;
  const XW = 2280;

  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const ol = (c, f, w = 4) => {
    c.fillStyle = f;
    c.fill();
    c.lineWidth = w;
    c.strokeStyle = OUT;
    c.lineJoin = 'round';
    c.stroke();
  };
  const box = (c, x, y, w, h, f, r = 8) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    ol(c, f);
  };
  const rect = (c, x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  const dot = (c, x, y, r, f) => {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = f;
    c.fill();
  };
  const poly = (c, p, f, line = true) => {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    if (line) ol(c, f);
    else {
      c.fillStyle = f;
      c.fill();
    }
  };
  const sky = (c, a, b, y = 1300) => {
    const g = c.createLinearGradient(0, 0, 0, y);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    rect(c, X0, -700, XW, 2700, g);
  };
  const ground = (c, a, y = 1300) => rect(c, X0, y, XW, 800, a);
  const tree = (c, x, y, s, col = '#4f9d5d') => {
    box(c, x - 18 * s, y - 190 * s, 36 * s, 190 * s, '#7a5235');
    for (const [dx, dy, r] of [[0, -270, 90], [-70, -210, 70], [70, -210, 70]]) {
      c.beginPath();
      c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ol(c, col, 3);
    }
  };
  const stars = (c, t) => {
    for (let i = 0; i < 70; i++) {
      dot(
        c,
        X0 + hash(i) * XW,
        hash(i + 5) * 900 - 200,
        2 + hash(i + 9) * 2,
        `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 2 + i)})`
      );
    }
  };

  /* ---------- Head Accessories (head-local: face spans y -125..125) ---------- */
  const HAT = {
    cap: (c, col = '#d62828') => {
      c.beginPath();
      c.ellipse(0, -92, 104, 62, 0, Math.PI, TAU);
      c.closePath();
      ol(c, col, 5);
      box(c, -20, -100, 150, 18, col, 9);
    },
    topi: (c) => {
      c.beginPath();
      c.ellipse(0, -94, 96, 58, 0, Math.PI, TAU);
      c.closePath();
      ol(c, '#f8f8f2', 5);
      c.beginPath();
      c.moveTo(-78, -98);
      c.quadraticCurveTo(0, -106, 78, -98);
      c.lineWidth = 2.5;
      c.strokeStyle = '#d4d4c8';
      c.stroke();
    },
    helmet: (c) => {
      c.beginPath();
      c.ellipse(0, -88, 122, 80, 0, Math.PI, TAU);
      c.closePath();
      ol(c, '#ffc300', 5);
      box(c, -132, -96, 264, 20, '#ffc300', 10);
      c.beginPath();
      c.moveTo(-36, -158);
      c.quadraticCurveTo(0, -172, 36, -158);
      c.lineWidth = 6;
      c.strokeStyle = '#e0a800';
      c.stroke();
    },
    chef: (c) => {
      for (const [x, y] of [[-45, -185], [0, -205], [45, -185]]) {
        c.beginPath();
        c.arc(x, y, 45, 0, TAU);
        ol(c, '#fff', 4);
      }
      box(c, -70, -170, 140, 70, '#fff');
    },
    gamcha: (c) => {
      box(c, -112, -118, 224, 38, '#d62828', 18);
      for (let x = -90; x < 100; x += 36) rect(c, x, -112, 8, 26, '#fff');
    },
  };

  /* ---------- Torso Wear Accessories (torso-local, shY = shoulder line) ---------- */
  const WEAR = {
    tie: (c, y) => {
      poly(c, [[-12, y + 6], [12, y + 6], [20, y + 180], [0, y + 205], [-20, y + 180]], '#b5172f');
      poly(c, [[-16, y + 4], [16, y + 4], [10, y + 28], [-10, y + 28]], '#8e1225');
    },
    apron: (c, y) => {
      box(c, -70, y + 110, 140, 300, '#f1faee', 18);
      c.beginPath();
      c.moveTo(-48, y + 4);
      c.lineTo(-42, y + 112);
      c.moveTo(48, y + 4);
      c.lineTo(42, y + 112);
      c.lineWidth = 7;
      c.strokeStyle = '#cbd5c0';
      c.stroke();
    },
    vest: (c, y) => {
      for (const s of [-1, 1]) {
        poly(c, [[s * 30, y], [s * 96, y + 6], [s * 90, y + 300], [s * 22, y + 300]], '#f77f00');
        rect(c, s > 0 ? 28 : -84, y + 210, 56, 14, '#e5f5a0');
        rect(c, s > 0 ? 28 : -84, y + 145, 56, 12, '#e5f5a0');
      }
    },
    backpack: (c, y) => {
      for (const s of [-1, 1]) {
        box(c, s * 66 - 12, y, 24, 190, '#264653', 10);
      }
    },
    idcard: (c, y) => {
      c.beginPath();
      c.moveTo(-36, y);
      c.lineTo(0, y + 120);
      c.lineTo(36, y);
      c.lineWidth = 7;
      c.strokeStyle = '#1d4ed8';
      c.stroke();
      box(c, -26, y + 118, 52, 66, '#fff');
      rect(c, -16, y + 130, 32, 24, '#90e0ef');
      rect(c, -16, y + 162, 32, 5, '#64748b');
      rect(c, -12, y + 172, 24, 4, '#94a3b8');
    },
  };

  /* ---------- 16 Pro Character Looks ---------- */
  const BASE_LOOK = {
    skin: '#eab48f',
    hair: '#2b1b14',
    hairStyle: 'short',
    top: 'shirt',
    shirt: '#3d7be0',
    pants: '#26324a',
    shoe: '#3b2618',
    female: false,
  };
  const mkLook = (o) => Object.assign({}, BASE_LOOK, o);

  const ALL_LOOKS = {
    farmer: mkLook({ top: 'tshirt', shirt: '#6a994e', pants: '#3a5a78', hat: HAT.gamcha, skin: '#c98e66' }),
    shopkeeper: mkLook({ top: 'panjabi', shirt: '#dfe7fd', beard: true, hat: HAT.topi }),
    teacher: mkLook({ shirt: '#f1faee', glasses: true, wear: WEAR.tie }),
    grandma: mkLook({ female: true, hairStyle: 'bun', hair: '#d9d6cf', top: 'saree', shirt: '#f1e9da', pants: '#f1e9da', dupatta: '#8d99ae', glasses: true }),
    engineer: mkLook({ shirt: '#457b9d', hat: HAT.helmet, wear: WEAR.vest }),
    chef: mkLook({ top: 'coat', shirt: '#f8fafc', hat: HAT.chef }),
    nurse: mkLook({ female: true, hairStyle: 'bun', top: 'coat', shirt: '#90e0ef', wear: WEAR.idcard }),
    student: mkLook({ top: 'tshirt', shirt: '#219ebc', wear: WEAR.backpack }),
    student_girl: mkLook({ female: true, hairStyle: 'ponytail', top: 'kameez', shirt: '#f8f9fa', pants: '#1d3557', dupatta: '#1d3557', wear: WEAR.backpack }),
    businessman: mkLook({ top: 'coat', shirt: '#f8f9fa', wear: WEAR.tie, pants: '#14213d' }),
    freelancer: mkLook({ top: 'tshirt', shirt: '#5a189a', glasses: true, hairStyle: 'spiky' }),
    delivery: mkLook({ top: 'tshirt', shirt: '#e63946', hat: HAT.cap, wear: WEAR.backpack }),
    rickshaw: mkLook({ top: 'tshirt', shirt: '#8d99ae', pants: '#386641', hat: HAT.gamcha, skin: '#b97f58', beard: true }),
    mother: mkLook({ female: true, hairStyle: 'hijab', hijab: '#9d4edd', top: 'kameez', shirt: '#c9184a', pants: '#c9184a' }),
    imam: mkLook({ top: 'panjabi', shirt: '#fff', pants: '#fff', beard: true, hat: HAT.topi }),
    cook_woman: mkLook({ female: true, hairStyle: 'bun', top: 'kameez', shirt: '#2a9d8f', wear: WEAR.apron }),
  };

  /* Brand-new looks not already colliding with CF/DVX3 */
  const NEW_LOOKS = {
    teacher: ALL_LOOKS.teacher,
    engineer: ALL_LOOKS.engineer,
    student: ALL_LOOKS.student,
    freelancer: ALL_LOOKS.freelancer,
    delivery: ALL_LOOKS.delivery,
    rickshaw: ALL_LOOKS.rickshaw,
    mother: ALL_LOOKS.mother,
    cook_woman: ALL_LOOKS.cook_woman,
  };

  /* Non-destructive accessory upgrades for existing colliding roles */
  const LOOK_ACCESSORIES = {
    farmer: { hat: HAT.gamcha },
    shopkeeper: { hat: HAT.topi },
    imam: { hat: HAT.topi },
    chef: { hat: HAT.chef },
    en_chef: { hat: HAT.chef },
    nurse: { wear: WEAR.idcard },
    businessman: { wear: WEAR.tie },
    student_girl: { wear: WEAR.backpack },
    delivery_rider: { hat: HAT.cap, wear: WEAR.backpack },
    rider: { hat: HAT.cap },
    rickshaw_puller: { hat: HAT.gamcha },
  };

  /* ---------- 6 New Expressions (eye sparkle kept crisp & bright) ---------- */
  const EXPR = {
    proud: { brow: 0.3, eyeOpen: 0.72, smile: 0.8, squint: 0.25 },
    shy: { brow: 0.3, browTilt: 0.5, eyeOpen: 0.76, smile: 0.4, look: [-0.5, 0.75] },
    scared: { brow: 1, browTilt: 0.9, eyeOpen: 1.28, smile: -0.5, mouthOpen: 0.35, sweat: 0.7 },
    tired: { brow: -0.1, browTilt: 0.4, eyeOpen: 0.48, smile: -0.2, sweat: 0.5 },
    smirk: { brow: 0.2, browTilt: -0.4, eyeOpen: 0.8, smile: 0.65, squint: 0.3, look: [0.68, 0] },
    crying: { brow: 0.4, browTilt: 1, eyeOpen: 0.12, smile: -0.9, mouthOpen: 0.35, tears: 1 },
  };
  const NEW_EXPR_NAMES = ['proud', 'shy', 'scared', 'tired', 'smirk'];

  /* ---------- Two-Bone IK Reach & 5 Real 2-Character Contacts ---------- */
  function reach(x, y) {
    const dx = x - 100;
    const dy = y - 22;
    const d = Math.max(15, Math.min(289, Math.hypot(dx, dy)));
    const f = Math.atan2(dx, dy);
    const a = f - Math.acos(Math.max(-1, Math.min(1, (22500 + d * d - 19600) / (300 * d))));
    const ex = 100 + 150 * Math.sin(a);
    const ey = 22 + 150 * Math.cos(a);
    const tx = 100 + d * Math.sin(f);
    const ty = 22 + d * Math.cos(f);
    return [a, Math.atan2(tx - ex, ty - ey) - a];
  }

  const CONTACT = {
    handshake: 420,
    hug: 165,
    head_pat: 205,
    shoulder: 260,
    high_five: 375,
  };
  const CONTACT_NAMES = Object.keys(CONTACT);

  function touch(g, t, side, other) {
    const key = side > 0 ? 'armR' : 'armL';
    const hand = side > 0 ? 'handR' : 'handL';
    const w = Math.sin(t * 9);
    const one = (x, y, h) => ({ [key]: reach(x, y), [hand]: h, front: [side] });
    if (g === 'handshake') return one(190, 190 + 14 * w, 'hold');
    if (g === 'high_five') return one(170, -190, 'open');
    if (g === 'shoulder') return one(140, 15, 'open');
    if (g === 'head_pat') {
      const me = (other && other.me) || 1;
      const him = (other && other.him) || 1;
      return one(160, (-965 * him + 640 * me) / me + 8 * w, 'open');
    }
    if (g === 'hug') {
      const o = side > 0 ? 'armL' : 'armR';
      return {
        [key]: reach(225, 95),
        [o]: [0.12, 0.1],
        [hand]: 'open',
        front: [side],
        lean: 0.05 * side,
        tilt: 0.14 * side,
      };
    }
    return {};
  }

  /* ---------- 9 Pro Single-Character Gestures ---------- */
  function gesture(g, t, off = 0) {
    const s = Math.sin(t * 6 + off);
    switch (g) {
      case 'shrug':
        return { armL: [0.7, 1.4], armR: [0.7, 1.4], handL: 'open', handR: 'open', tilt: 0.1 };
      case 'head_hold':
        return {
          armL: reach(75, -225),
          armR: reach(75, -225),
          handL: 'open',
          handR: 'open',
          front: [-1, 1],
          tilt: 0.05 * Math.sin(t * 5),
        };
      case 'facepalm':
        return { armR: reach(20, -165), handR: 'open', front: [1], tilt: -0.1 };
      case 'phone':
        return { armR: reach(125, -100), handR: 'hold', phone: true, front: [1], tilt: 0.07 };
      case 'clap': {
        const k = Math.abs(Math.sin(t * 10));
        return { armL: [0.35, -1.3 - 0.3 * k], armR: [0.35, -1.3 - 0.3 * k], handL: 'open', handR: 'open' };
      }
      case 'cross_arms':
        return { armL: [0.3, -1.75], armR: [0.3, -1.75], handL: 'fist', handR: 'fist' };
      case 'raise_hand':
        return { armR: [2.95, 0.1], handR: 'open' };
      case 'bow':
        return { lean: 0.06 + 0.03 * s, tilt: 0.18, armL: [0.15, 0.1], armR: [0.15, 0.1] };
      case 'run': {
        const p = Math.sin(t * 12);
        return {
          legL: 0.55 * p,
          legR: -0.55 * p,
          kneeL: Math.max(0, -p) * 0.8,
          kneeR: Math.max(0, p) * 0.8,
          armL: [0.5 - 0.5 * p, 1.4],
          armR: [0.5 + 0.5 * p, 1.4],
          handL: 'fist',
          handR: 'fist',
          lean: 0.07,
          bob: 22 * Math.abs(Math.cos(t * 12)),
        };
      }
      default:
        return null;
    }
  }
  const NEW_GESTURE_NAMES = ['handshake', 'hug', 'head_pat', 'shoulder', 'high_five', 'head_hold', 'facepalm', 'phone', 'shrug', 'clap', 'cross_arms', 'raise_hand', 'bow', 'run'];

  /* ---------- 12 Animated 9:16 Scenes ---------- */
  const SCENES = {
    tea_stall(c, t) {
      sky(c, '#9fd3f5', '#fdf0d5');
      ground(c, '#c9a27a');
      tree(c, 1090, 1330, 1.4);
      poly(c, [[-200, 640], [420, 640], [480, 760], [-200, 760]], '#9a6a43');
      box(c, -160, 760, 30, 600, '#6b4a2d');
      box(c, 350, 760, 30, 600, '#6b4a2d');
      box(c, -200, 1150, 560, 230, '#8a5634');
      for (let i = 0; i < 4; i++) box(c, -150 + i * 90, 1085, 55, 65, 'rgba(255,255,255,.7)');
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(240, 1090 - i * 5);
        c.quadraticCurveTo(220 + 20 * Math.sin(t * 2 + i), 1010 - i * 40, 250, 950 - i * 40);
        c.lineWidth = 8;
        c.strokeStyle = 'rgba(255,255,255,.4)';
        c.stroke();
      }
    },
    market(c) {
      sky(c, '#8ecae6', '#f1faee');
      ground(c, '#b7a58b');
      for (const [x, col] of [[-260, '#e63946'], [60, '#2a9d8f'], [700, '#f4a261'], [1020, '#457b9d']]) {
        box(c, x, 820, 18, 520, '#6b4a2d');
        box(c, x + 260, 820, 18, 520, '#6b4a2d');
        for (let i = 0; i < 5; i++) {
          poly(c, [[x - 20 + i * 64, 700], [x + 44 + i * 64, 700], [x + 44 + i * 64, 830], [x + 12 + i * 64, 860], [x - 20 + i * 64, 830]], i % 2 ? '#fff' : col);
        }
        box(c, x - 10, 1160, 300, 170, '#8a5634');
        for (let i = 0; i < 14; i++) {
          dot(c, x + 20 + (i % 7) * 40, 1150 - Math.floor(i / 7) * 30, 24, ['#d62828', '#f77f00', '#70a340'][i % 3]);
        }
      }
    },
    river_ghat(c, t) {
      sky(c, '#f4a261', '#ffe8c2');
      dot(c, 880, 620, 100, '#ffd166');
      rect(c, X0, 1080, XW, 340, '#4c86a8');
      for (let i = 0; i < 40; i++) {
        const x = X0 + ((hash(i) * XW + t * 30) % XW);
        rect(c, x, 1100 + hash(i + 2) * 270, 60, 5, 'rgba(255,255,255,.35)');
      }
      const bx = 180 + 45 * Math.sin(t * 0.5);
      poly(c, [[bx - 150, 1150], [bx + 150, 1150], [bx + 90, 1205], [bx - 90, 1205]], '#6b4a2d');
      poly(c, [[bx, 960], [bx, 1140], [bx + 120, 1140]], '#f1faee');
      for (let i = 0; i < 5; i++) box(c, X0, 1420 + i * 80, XW, 80, i % 2 ? '#b08968' : '#a47e5f', 0);
    },
    paddy_field(c, t) {
      sky(c, '#5fb3ec', '#e0f4ff');
      for (let i = 0; i < 9; i++) dot(c, X0 + i * 290, 1150, 150, '#386641');
      ground(c, '#a7c957', 1180);
      for (let r = 0; r < 9; r++) {
        for (let i = 0; i < 46; i++) {
          const x = X0 + i * 50 + (r % 2) * 25;
          const y = 1230 + r * 80;
          const w = 8 * Math.sin(t * 2 + i * 0.4 + r);
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x, y - 30, x + w, y - 55);
          c.lineWidth = 7;
          c.strokeStyle = r % 2 ? '#6a994e' : '#e9c46a';
          c.stroke();
        }
      }
    },
    rooftop_night(c, t) {
      sky(c, '#0b132b', '#3a506b');
      stars(c, t);
      dot(c, 880, 440, 80, '#fdf6c9');
      for (let i = 0; i < 14; i++) {
        const x = X0 + i * 170;
        const h = 250 + hash(i) * 350;
        rect(c, x, 1300 - h, 150, h, '#1c2541');
        for (let k = 0; k < 6; k++) {
          if (hash(i * 7 + k) > 0.45) {
            rect(c, x + 25 + (k % 2) * 60, 1330 - h + Math.floor(k / 2) * 70, 30, 36, '#ffd166');
          }
        }
      }
      ground(c, '#4a4e69');
      box(c, X0, 1220, XW, 40, '#9a8c98', 0);
      for (let i = 0; i < 24; i++) box(c, X0 + i * 100, 1260, 16, 110, '#9a8c98', 0);
    },
    night_village(c, t) {
      sky(c, '#081c3a', '#274472');
      stars(c, t);
      dot(c, 180, 430, 75, '#fdf6c9');
      ground(c, '#1f3b2c');
      for (const x of [-150, 850]) {
        box(c, x, 1040, 340, 280, '#6b5b4a');
        poly(c, [[x - 40, 1060], [x + 170, 890], [x + 380, 1060]], '#3d3350');
        box(c, x + 120, 1150, 90, 100, '#ffd166');
      }
      for (let i = 0; i < 30; i++) {
        dot(
          c,
          X0 + hash(i) * XW + 30 * Math.sin(t + i),
          900 + hash(i + 1) * 600 + 20 * Math.cos(t * 1.3 + i),
          6,
          `rgba(255,240,120,${0.5 + 0.5 * Math.sin(t * 3 + i)})`
        );
      }
    },
    computer_lab(c) {
      sky(c, '#dbe9f4', '#c4d7e8');
      ground(c, '#9fb0c0', G);
      for (const x of [-250, 40, 780, 1070]) {
        box(c, x, 1230, 270, 40, '#8d6748');
        box(c, x + 20, 1270, 20, 290, '#5c4330');
        box(c, x + 230, 1270, 20, 290, '#5c4330');
        box(c, x + 45, 1020, 180, 140, '#22303c');
        rect(c, x + 57, 1032, 156, 116, '#3a86ff');
        for (let i = 0; i < 4; i++) {
          rect(c, x + 70, 1048 + i * 24, 50 + 60 * hash(i + x), 8, '#caf0f8');
        }
        box(c, x + 120, 1160, 30, 70, '#444');
      }
      box(c, 280, 300, 520, 120, '#1d3557');
      c.font = '700 50px "Hind Siliguri",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fff';
      c.fillText('কম্পিউটার ল্যাব', 540, 360);
    },
    cafe(c) {
      sky(c, '#5e3b2a', '#a47551', G);
      ground(c, '#3f2a1d', G);
      for (const x of [170, 540, 910]) {
        rect(c, x - 3, -700, 6, 1000, '#222');
        poly(c, [[x - 70, 370], [x + 70, 370], [x + 35, 290], [x - 35, 290]], '#222');
        dot(c, x, 385, 26, '#ffd166');
        dot(c, x, 385, 110, 'rgba(255,209,102,.18)');
      }
      box(c, -220, 1180, 520, 380, '#6f4518');
      box(c, 840, 700, 320, 40, '#6f4518');
      for (let i = 0; i < 4; i++) box(c, 860 + i * 75, 620, 50, 80, ['#e9c46a', '#f1faee'][i % 2]);
    },
    library(c) {
      sky(c, '#5c4033', '#7f5539', G);
      ground(c, '#4a3222', G);
      const K = ['#9b2226', '#005f73', '#ee9b00', '#0a9396', '#bb3e03', '#94d2bd'];
      for (const x0 of [-420, 800]) {
        box(c, x0, 250, 700, 1310, '#3b2618');
        for (let r = 0; r < 5; r++) {
          for (let i = 0; i < 14; i++) {
            const h = 150 + hash(i + r * 20) * 60;
            box(c, x0 + 25 + i * 47, 480 + r * 250 - h, 40, h, K[(i + r) % 6], 4);
          }
          rect(c, x0, 482 + r * 250, 700, 20, '#2a1a10');
        }
      }
    },
    bank(c) {
      sky(c, '#edf2f4', '#d9e2ec', G);
      ground(c, '#b8c4d0', G);
      box(c, 240, 300, 600, 130, '#14213d');
      c.font = '700 68px "Hind Siliguri",sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#fca311';
      c.fillText('ব্যাংক', 540, 365);
      for (const x of [-150, 900]) {
        box(c, x, 640, 330, 480, 'rgba(173,216,230,.7)');
        box(c, x - 20, 1120, 370, 440, '#14213d');
      }
    },
    bus_stop(c, t) {
      sky(c, '#90caf9', '#e3f2fd');
      ground(c, '#9e9e9e');
      box(c, -150, 700, 500, 45, '#e63946');
      box(c, -120, 740, 22, 620, '#555');
      box(c, 290, 740, 22, 620, '#555');
      box(c, -100, 1180, 390, 40, '#8d6748');
      const x = X0 + ((t * 160) % (XW + 500)) - 500;
      box(c, x, 1060, 460, 210, '#2a9d8f', 30);
      for (let i = 0; i < 4; i++) box(c, x + 30 + i * 105, 1090, 80, 80, '#caf0f8');
      for (const w of [90, 370]) {
        dot(c, x + w, 1275, 45, '#222');
        dot(c, x + w, 1275, 18, '#aaa');
      }
    },
    hill(c) {
      sky(c, '#74c0fc', '#fff3bf');
      for (const [y, col, o] of [[900, '#a5c4d4', 0], [1050, '#6b9080', 180], [1200, '#436850', 60]]) {
        for (let i = -1; i < 6; i++) {
          poly(c, [[i * 420 + o - 320, 1400], [i * 420 + o, y], [i * 420 + o + 320, 1400]], col, false);
        }
      }
      ground(c, '#8cb369', 1300);
      tree(c, -40, 1350, 1.1, '#2d6a4f');
      tree(c, 1110, 1360, 1.2, '#2d6a4f');
    },
  };

  /* Only these 4 are brand-new scene keys (no collision with richer existing scenes) */
  const NEW_SCENE_NAMES = ['river_ghat', 'night_village', 'computer_lab', 'hill'];

  function drawScene(c, name, t) {
    const fn = SCENES[name];
    if (!fn) return false;
    fn(c, t);
    return true;
  }

  /* ---------- Gentle, Face-Safe Lighting Moods & Weather (zero ctx.filter) ---------- */
  const LIGHT = {
    day: null,
    golden: ['rgba(255,190,95,0.08)', 'source-over'],
    night: ['rgba(18,34,78,0.14)', 'source-over'],
    cool: ['rgba(70,155,215,0.07)', 'source-over'],
    sad: ['rgba(95,112,140,0.08)', 'source-over'],
  };
  const LIGHT_NAMES = Object.keys(LIGHT);
  const WEATHER_NAMES = ['', 'rain', 'leaves', 'fireflies'];
  const TRANSITION_NAMES = ['fade', 'wipe', 'circle'];
  const CAM_NAMES = ['pan', 'zoom_out', 'shake'];

  function drawLightTint(c, light) {
    const L = LIGHT[light || 'day'];
    if (!L) return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = L[1];
    rect(c, 0, 0, 1080, 1920, L[0]);
    c.restore();
  }

  function drawLightAndWeather(c, t, light, weather) {
    if (light && light !== 'day') drawLightTint(c, light);
    if (weather !== 'leaves') return;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 28; i++) {
      const x = hash(i) * 1180 - 50;
      const v = 90 + hash(i + 1) * 80;
      const y = (hash(i + 2) * 1920 + t * v) % 1920;
      c.save();
      c.translate(x + 60 * Math.sin(t + i), y);
      c.rotate(t * 2 + i);
      c.beginPath();
      c.ellipse(0, 0, 16, 7, 0, 0, TAU);
      c.fillStyle = i % 2 ? '#e9a23b' : '#6a994e';
      c.fill();
      c.restore();
    }
    c.restore();
  }

  /* ---------- Fast Scene Transition (fade / wipe / circle, zero ctx.filter) ---------- */
  function drawTransition(c, buf, type, progress, W, H) {
    const p = Math.max(0, Math.min(1, progress));
    c.save();
    if (type === 'wipe') {
      const x = W * (1 - p);
      c.beginPath();
      c.rect(0, 0, x, H);
      c.clip();
      c.drawImage(buf, 0, 0);
    } else if (type === 'circle') {
      const maxR = Math.hypot(W * 0.5, H * 0.5) + 20;
      const r = maxR * (1 - p);
      if (r > 1) {
        c.beginPath();
        c.arc(W * 0.5, H * 0.5, r, 0, TAU);
        c.clip();
        c.drawImage(buf, 0, 0);
      }
    } else {
      c.globalAlpha = 1 - p;
      const zOut = 1 + p * 0.055;
      c.translate(W / 2, H / 2);
      c.scale(zOut, zOut);
      c.drawImage(buf, -W / 2, -H / 2);
    }
    c.restore();
  }

  root.PRO_V6 = {
    HAT,
    WEAR,
    ALL_LOOKS,
    NEW_LOOKS,
    LOOK_ACCESSORIES,
    EXPR,
    NEW_EXPR_NAMES,
    reach,
    CONTACT,
    CONTACT_NAMES,
    touch,
    gesture,
    NEW_GESTURE_NAMES,
    SCENES,
    NEW_SCENE_NAMES,
    ALL_SCENE_NAMES: Object.keys(SCENES),
    drawScene,
    LIGHT,
    LIGHTS: LIGHT_NAMES,
    WEATHER: WEATHER_NAMES,
    TRANSITIONS: TRANSITION_NAMES,
    CAMS: CAM_NAMES,
    drawLightTint,
    drawLightAndWeather,
    drawTransition,
  };
})(typeof window !== 'undefined' ? window : globalThis);
