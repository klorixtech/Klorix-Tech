// KLORIX Reels Maker — Distinct Multi-Style Character & World Renderers
// Provides 3 genuinely different animated character/scene engines alongside:
//   - 'default' (studio2d.js classic flat vector)
//   - 'magical_cartoon' (Appendix toon.js Bean-Head painted worlds)
// New distinct styles:
//   1. 'stick_toon'   — Viral big-white-head glossy capsule bean body + rubber-hose stick limbs (inspired by user's 7 sample screenshots)
//   2. 'chibi_neon'   — Oversized cute chibi anime characters with sparkling eyes, layered hair & bokeh glow worlds
//   3. 'noir_mystery' — High-contrast comic noir silhouettes with trench coats, fedoras, glowing eyes, spotlights & rain

const W = 1080;
const H = 1920;
const DARK_INK = '#20151b';
const FONT_FALLBACK = "'Plus Jakarta Sans','Hind Siliguri',system-ui,sans-serif";

function clamp(x, a = 0, b = 1) { return Math.max(a, Math.min(b, x)); }
function lerp(a, b, k) { return a + (b - a) * k; }
function rng(seed) {
  let s = (Number(seed) || 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// 1. STICK-TOON VIRAL STYLE (Big white head, bean torso, stick limbs)
// =========================================================================
export const STICK_OUTFITS = [
  { id: 'driver_yellow', body: '#facc15', accent: '#334155', belt: '#1e293b', collar: true, seatbelt: true, hat: 'hair_brown', face: 'smug' },
  { id: 'overalls_kid', body: '#facc15', overalls: '#3b6ea5', patch: true, hat: 'cap_red', face: 'happy_grin' },
  { id: 'police_officer', body: '#274060', accent: '#1b2d45', belt: '#111827', badge: true, hat: 'police_hat', moustache: true, face: 'smug' },
  { id: 'knight_vest', body: '#b93848', quilted: true, belt: '#5c3a21', hat: 'headband_brown', face: 'focused' },
  { id: 'miner_plaid', body: '#c83e2b', plaid: true, suspenders: '#eab308', hat: 'miner_hat', face: 'serious' },
  { id: 'teal_cap', body: '#0d9488', accent: '#0f766e', hat: 'cap_white_red', face: 'happy' },
  { id: 'suit_boss', body: '#1f2937', tie: '#e11d48', collar: true, shirtWhite: true, hat: 'hair_slick', face: 'smug' },
  { id: 'hoodie_violet', body: '#7c3aed', accent: '#6d28d9', hoodie: true, hat: 'hair_spiky', face: 'shock' },
  { id: 'doctor_coat', body: '#f8fafc', tie: '#0284c7', collar: true, steth: true, hat: 'hair_glasses', face: 'calm' },
  { id: 'chef_white', body: '#f1f5f9', buttons2: true, scarf: '#dc2626', hat: 'chef_hat', moustache: true, face: 'happy_grin' },
  { id: 'explorer_tan', body: '#a67c52', belt: '#4a3219', badge: false, hat: 'explorer_hat', face: 'focused' },
  { id: 'astronaut', body: '#e2e8f0', accent: '#f97316', badge: true, hat: 'astro_ring', face: 'shock' },
];

export const STICK_SETTINGS = [
  'prison_cell',
  'mine_tunnel',
  'road_farm',
  'castle_yard',
  'theme_park',
  'car_interior',
  'city_street',
  'lab_room',
  'night_sky',
];

function drawStickHat(ctx, hat, hx, hy, hr) {
  ctx.save();
  ctx.lineWidth = 10;
  ctx.strokeStyle = DARK_INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hat === 'hair_brown' || hat === 'hair_glasses') {
    ctx.fillStyle = '#5c3c2e';
    ctx.beginPath();
    ctx.arc(hx, hy - 8, hr + 3, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(hx + hr * 0.65, hy - hr * 0.55, hx + hr * 0.15, hy - hr * 0.72);
    ctx.quadraticCurveTo(hx - hr * 0.35, hy - hr * 0.52, hx - hr, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair shine arc
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(hx - 14, hy - 14, hr * 0.78, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
    if (hat === 'hair_glasses') {
      ctx.strokeStyle = DARK_INK;
      ctx.lineWidth = 7;
      ctx.strokeRect(hx - 54, hy - 18, 44, 30);
      ctx.strokeRect(hx + 10, hy - 18, 44, 30);
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 4);
      ctx.lineTo(hx + 10, hy - 4);
      ctx.stroke();
    }
  } else if (hat === 'cap_red' || hat === 'cap_white_red') {
    // Brown hair tuft underneath
    ctx.fillStyle = '#5c3c2e';
    ctx.beginPath();
    ctx.arc(hx, hy - 12, hr + 2, Math.PI * 1.0, Math.PI * 2.0);
    ctx.fill();
    ctx.stroke();
    // Cap dome
    ctx.fillStyle = hat === 'cap_red' ? '#d93c34' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(hx, hy - hr * 0.62, hr * 0.92, hr * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brim
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(hx - hr * 0.98, hy - hr * 0.66, hr * 1.96, 22, 11);
    ctx.fill();
    ctx.stroke();
    // Highlight stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(hx - 12, hy - hr * 0.62, hr * 0.68, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
  } else if (hat === 'police_hat') {
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.95, hy - hr * 0.56);
    ctx.lineTo(hx - hr * 0.8, hy - hr * 1.15);
    ctx.quadraticCurveTo(hx, hy - hr * 1.32, hx + hr * 0.8, hy - hr * 1.15);
    ctx.lineTo(hx + hr * 0.95, hy - hr * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(hx - 8, hy - hr * 0.55, hr * 1.05, 18, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gold badge star
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(hx, hy - hr * 0.88, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
  } else if (hat === 'miner_hat' || hat === 'explorer_hat') {
    // Wide brim
    ctx.fillStyle = '#6b4f35';
    ctx.beginPath();
    ctx.ellipse(hx, hy - hr * 0.62, hr * 1.48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crown
    ctx.fillStyle = '#826142';
    ctx.beginPath();
    ctx.moveTo(hx - hr * 0.78, hy - hr * 0.62);
    ctx.quadraticCurveTo(hx - hr * 0.62, hy - hr * 1.38, hx, hy - hr * 1.38);
    ctx.quadraticCurveTo(hx + hr * 0.62, hy - hr * 1.38, hx + hr * 0.78, hy - hr * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hat === 'miner_hat') {
      // Glowing headlamp
      ctx.fillStyle = '#3f2e1f';
      ctx.beginPath();
      ctx.roundRect(hx - 28, hy - hr * 1.05, 56, 40, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.86, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  } else if (hat === 'headband_brown') {
    ctx.fillStyle = '#4f3526';
    ctx.beginPath();
    ctx.arc(hx, hy - 12, hr + 4, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.roundRect(hx - hr * 0.92, hy - hr * 0.72, hr * 1.84, 18, 6);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'chef_hat') {
    ctx.fillStyle = '#ffffff';
    for (const [ox, oy, r] of [[-46, -hr * 1.02, 42], [46, -hr * 1.02, 42], [0, -hr * 1.18, 52]]) {
      ctx.beginPath();
      ctx.arc(hx + ox, hy + oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillRect(hx - hr * 0.7, hy - hr * 0.9, hr * 1.4, 42);
    ctx.strokeRect(hx - hr * 0.7, hy - hr * 0.9, hr * 1.4, 42);
  } else if (hat === 'hair_spiky') {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(hx - hr, hy - 10);
    ctx.lineTo(hx - hr * 0.82, hy - hr * 1.18);
    ctx.lineTo(hx - hr * 0.35, hy - hr * 0.95);
    ctx.lineTo(hx, hy - hr * 1.38);
    ctx.lineTo(hx + hr * 0.38, hy - hr * 0.92);
    ctx.lineTo(hx + hr * 0.85, hy - hr * 1.2);
    ctx.lineTo(hx + hr, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'hair_slick') {
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(hx, hy - 8, hr + 2, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(hx + 20, hy - hr * 0.45, hx - hr, hy - 8);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'astro_ring') {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(hx, hy, hr + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186,230,253,0.45)';
    ctx.fillStyle = 'rgba(186,230,253,0.16)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(hx, hy, hr + 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStickFace(ctx, expr, hx, hy, blink, moustache, t) {
  ctx.save();
  ctx.strokeStyle = DARK_INK;
  ctx.fillStyle = DARK_INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const ey = hy - 8;
  const exOff = 36;
  const mouthY = hy + 38;

  // Eyes + Eyebrows
  if (blink) {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hx - exOff - 14, ey);
    ctx.lineTo(hx - exOff + 14, ey);
    ctx.moveTo(hx + exOff - 14, ey);
    ctx.lineTo(hx + exOff + 14, ey);
    ctx.stroke();
  } else if (expr === 'smug' || expr === 'focused' || expr === 'serious') {
    // Half-lidded comic eyes (signature of user's screenshots!)
    for (const s of [-1, 1]) {
      const ex = hx + s * exOff;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 4, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 20, ey - 14, 40, 14);
      ctx.fillStyle = DARK_INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ex - 22, ey - 2);
      ctx.lineTo(ex + 22, ey - 2);
      ctx.stroke();
    }
    // Asymmetric smug eyebrows
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hx - exOff - 22, ey - 28);
    ctx.lineTo(hx - exOff + 20, ey - 18);
    ctx.moveTo(hx + exOff - 20, ey - 22);
    ctx.lineTo(hx + exOff + 22, ey - (expr === 'smug' ? 32 : 28));
    ctx.stroke();
  } else if (expr === 'shock') {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + s * exOff, ey, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(hx - exOff, ey - 26, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx + exOff, ey - 26, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Classic bright round eyes
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + s * exOff, ey, 13, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 7;
    if (expr === 'sad' || expr === 'worried') {
      ctx.beginPath();
      ctx.moveTo(hx - exOff - 18, ey - 22);
      ctx.lineTo(hx - exOff + 18, ey - 32);
      ctx.moveTo(hx + exOff - 18, ey - 32);
      ctx.lineTo(hx + exOff + 18, ey - 22);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - exOff - 18, ey - 30);
      ctx.quadraticCurveTo(hx - exOff, ey - 42, hx - exOff + 18, ey - 30);
      ctx.stroke();
    }
  }

  // Optional moustache (like police officer in user screenshot #3)
  if (moustache) {
    ctx.fillStyle = DARK_INK;
    ctx.beginPath();
    ctx.ellipse(hx - 16, hy + 20, 22, 10, -0.22, 0, Math.PI * 2);
    ctx.ellipse(hx + 16, hy + 20, 22, 10, 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  ctx.lineWidth = 8;
  if (expr === 'happy_grin' || expr === 'laugh') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(hx - 46, mouthY - 8);
    ctx.quadraticCurveTo(hx, mouthY + 46, hx + 46, mouthY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx - 36, mouthY + 8);
    ctx.lineTo(hx + 36, mouthY + 8);
    for (const gx of [-18, 0, 18]) {
      ctx.moveTo(hx + gx, mouthY - 5);
      ctx.lineTo(hx + gx, mouthY + 22);
    }
    ctx.stroke();
  } else if (expr === 'shock') {
    ctx.fillStyle = DARK_INK;
    ctx.beginPath();
    ctx.ellipse(hx, mouthY + 6, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'sad' || expr === 'worried') {
    ctx.beginPath();
    ctx.arc(hx, mouthY + 24, 24, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expr === 'serious' || expr === 'focused') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(hx + 6, mouthY + 2, 18, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.stroke();
  } else {
    // Classic confident smirk
    ctx.beginPath();
    ctx.arc(hx, mouthY - 10, 26, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  // Slight talking mouth pulse for live feel
  if (Math.sin(t * 9) > 0.65 && expr !== 'happy_grin') {
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(hx, mouthY + 8, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStickToonActor(ctx, outfit, opts = {}) {
  const {
    x = 540,
    y = 1480,
    scale = 1,
    t = 0,
    pose = 'stand',
    expr = '',
    facing = 1,
    blink = false,
    seed = 1,
  } = opts;

  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 7)) * -18 : Math.sin(t * 2.5 + seed) * 7;
  const tilt = pose === 'dig' ? 0.34 : pose === 'walk' ? Math.sin(t * 7) * 0.05 : Math.sin(t * 1.6 + seed) * 0.025;
  const useExpr = expr || outfit.face || 'smug';

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);

  // Soft contact shadow on ground
  ctx.fillStyle = 'rgba(15,10,18,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, -bob, 108, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rubber-hose stick legs (signature long dark limbs)
  const stride = pose === 'walk' ? Math.sin(t * 7) * 48 : 0;
  ctx.strokeStyle = DARK_INK;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const hipY = -250;
  const kneeBend = pose === 'sit' || pose === 'drive' ? 68 : pose === 'dig' ? 35 : 8;
  // Back leg
  ctx.beginPath();
  ctx.moveTo(-26, hipY);
  ctx.quadraticCurveTo(-36 - stride * 0.4, hipY + 125 + kneeBend * 0.4, -34 - stride, -6);
  ctx.lineTo(-4 - stride, -6);
  ctx.stroke();
  // Front leg
  ctx.beginPath();
  ctx.moveTo(26, hipY);
  ctx.quadraticCurveTo(36 + stride * 0.4, hipY + 125 + kneeBend * 0.4, 34 + stride, -6);
  ctx.lineTo(66 + stride, -6);
  ctx.stroke();

  // Torso + Head rotate slightly with tilt
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(tilt);

  // Capsule / Bean Torso
  const tw = 166;
  const th = 278;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -th, tw, th + 18, 78);
  ctx.fillStyle = outfit.body || '#facc15';
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Plaid pattern (miner)
  if (outfit.plaid) {
    ctx.strokeStyle = 'rgba(80,10,10,0.42)';
    ctx.lineWidth = 14;
    for (let px = -100; px <= 100; px += 38) {
      ctx.beginPath(); ctx.moveTo(px, -th); ctx.lineTo(px, 20); ctx.stroke();
    }
    for (let py = -th; py <= 20; py += 42) {
      ctx.beginPath(); ctx.moveTo(-100, py); ctx.lineTo(100, py); ctx.stroke();
    }
  }
  // Quilted diamond pattern (knight vest)
  if (outfit.quilted) {
    ctx.strokeStyle = 'rgba(65,12,24,0.36)';
    ctx.lineWidth = 5;
    for (let d = -360; d <= 360; d += 34) {
      ctx.beginPath(); ctx.moveTo(-120, d); ctx.lineTo(120, d + 220); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(120, d); ctx.lineTo(-120, d + 220); ctx.stroke();
    }
  }
  // Overalls
  if (outfit.overalls) {
    ctx.fillStyle = outfit.overalls;
    ctx.fillRect(-100, -145, 200, 180);
    ctx.fillRect(-52, -230, 104, 100);
    // Straps
    ctx.fillRect(-54, -th, 22, 120);
    ctx.fillRect(32, -th, 22, 120);
    ctx.strokeStyle = DARK_INK;
    ctx.lineWidth = 7;
    ctx.strokeRect(-52, -200, 104, 80);
    if (outfit.patch) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-20, -182, 40, 38);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-12, -174, 24, 22);
    }
  }
  // Suspenders
  if (outfit.suspenders) {
    ctx.fillStyle = outfit.suspenders;
    ctx.fillRect(-50, -th, 20, th + 20);
    ctx.fillRect(30, -th, 20, th + 20);
  }
  // Shirt + Tie
  if (outfit.shirtWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-36, -th);
    ctx.lineTo(0, -th + 135);
    ctx.lineTo(36, -th);
    ctx.closePath();
    ctx.fill();
  }
  if (outfit.tie) {
    ctx.fillStyle = outfit.tie;
    ctx.beginPath();
    ctx.moveTo(-12, -th + 18);
    ctx.lineTo(12, -th + 18);
    ctx.lineTo(16, -90);
    ctx.lineTo(0, -68);
    ctx.lineTo(-16, -90);
    ctx.closePath();
    ctx.fill();
  }
  // Seatbelt (driver)
  if (outfit.seatbelt) {
    ctx.fillStyle = '#334155';
    ctx.save();
    ctx.rotate(0.45);
    ctx.fillRect(-18, -320, 34, 420);
    ctx.restore();
  }
  // Belt
  if (outfit.belt) {
    ctx.fillStyle = outfit.belt;
    ctx.fillRect(-110, -48, 220, 30);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-18, -46, 36, 26);
    ctx.strokeStyle = DARK_INK;
    ctx.lineWidth = 5;
    ctx.strokeRect(-18, -46, 36, 26);
  }
  // Badge
  if (outfit.badge) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-36, -182, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = DARK_INK;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // White glossy specular highlight along left side (signature cartoon depth!)
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(-56, -162, 18, 92, -0.05, 0, Math.PI * 2);
  ctx.fill();
  // Soft shadow on right side
  ctx.fillStyle = 'rgba(15,10,20,0.18)';
  ctx.beginPath();
  ctx.ellipse(66, -120, 36, 175, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer torso outline
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -th, tw, th + 18, 78);
  ctx.lineWidth = 13;
  ctx.strokeStyle = DARK_INK;
  ctx.stroke();

  // Rubber-hose stick arms
  ctx.strokeStyle = DARK_INK;
  ctx.lineWidth = 16;
  const waveA = Math.sin(t * 7) * 28;
  // Left arm
  ctx.beginPath();
  ctx.moveTo(-tw / 2 + 8, -th + 78);
  if (pose === 'wave') {
    ctx.quadraticCurveTo(-155, -th + 55, -142 + waveA * 0.4, -th - 62);
  } else if (pose === 'point') {
    ctx.quadraticCurveTo(-132, -th + 130, -92, -th + 182);
  } else {
    ctx.quadraticCurveTo(-138, -th + 145, -104, -th + 215);
  }
  ctx.stroke();
  // Right arm
  ctx.beginPath();
  ctx.moveTo(tw / 2 - 8, -th + 78);
  if (pose === 'point' || pose === 'paint') {
    ctx.quadraticCurveTo(168, -th + 40, 178, -th - 55 + Math.sin(t * 5) * 22);
  } else if (pose === 'drive') {
    ctx.quadraticCurveTo(148, -th + 95, 165, -th + 115);
  } else {
    ctx.quadraticCurveTo(140, -th + 140, 108, -th + 205);
  }
  ctx.stroke();

  // Paint roller prop on 'paint' pose (matches screenshot #3!)
  if (pose === 'paint') {
    const ry = -th - 115 + Math.sin(t * 4.5) * 32;
    ctx.strokeStyle = '#6b4f35';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(178, -th - 55); ctx.lineTo(178, ry); ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.strokeStyle = DARK_INK;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(138, ry - 18, 82, 30, 10); ctx.fill(); ctx.stroke();
  }

  // Huge glossy pure-white oval head
  const hx = 0;
  const hy = -th - 102;
  const hr = 116;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(hx, hy, hr * 1.08, hr * 0.96, 0, 0, Math.PI * 2);
  const headGrad = ctx.createRadialGradient(hx - 30, hy - 34, 18, hx, hy, hr * 1.25);
  headGrad.addColorStop(0, '#ffffff');
  headGrad.addColorStop(0.75, '#f8fafc');
  headGrad.addColorStop(1, '#d8dee8');
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.lineWidth = 13;
  ctx.strokeStyle = DARK_INK;
  ctx.stroke();
  ctx.restore();

  drawStickFace(ctx, useExpr, hx, hy, blink, Boolean(outfit.moustache), t);
  drawStickHat(ctx, outfit.hat, hx, hy, hr);

  ctx.restore();
  ctx.restore();
}

// =========================================================================
// 2. CHIBI ANIME / GLOW STYLE (Completely distinct cute big-eye characters)
// =========================================================================
export const CHIBI_OUTFITS = [
  { id: 'cyber_hoodie', top: '#0ea5e9', trim: '#bae6fd', pants: '#1e293b', skin: '#ffe0c7', hair: '#1e1b4b', hairStyle: 'spiky', eyeCol: '#38bdf8' },
  { id: 'sakura_miko', top: '#f43f5e', trim: '#ffe4e6', pants: '#3b0764', skin: '#ffe4d1', hair: '#4a1d4f', hairStyle: 'bob', eyeCol: '#fb7185' },
  { id: 'mint_wizard', top: '#10b981', trim: '#fef08a', pants: '#064e3b', skin: '#f5cfa8', hair: '#0f766e', hairStyle: 'long', eyeCol: '#34d399' },
  { id: 'amber_pilot', top: '#f59e0b', trim: '#fef3c7', pants: '#334155', skin: '#e8b891', hair: '#78350f', hairStyle: 'spiky', eyeCol: '#fbbf24' },
  { id: 'violet_mage', top: '#8b5cf6', trim: '#f5d0fe', pants: '#1e1b4b', skin: '#ffdcc2', hair: '#e2e8f0', hairStyle: 'bob', eyeCol: '#c084fc' },
  { id: 'crimson_hero', top: '#dc2626', trim: '#fde68a', pants: '#111827', skin: '#d8a682', hair: '#1f2937', hairStyle: 'spiky', eyeCol: '#ef4444' },
];

export function drawChibiActor(ctx, outfit, opts = {}) {
  const { x = 540, y = 1480, scale = 1, t = 0, facing = 1, blink = false, expr = 'happy', seed = 1 } = opts;
  const bob = Math.sin(t * 3 + seed) * 9;
  const ink = '#1e1233';

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);

  // Soft glowing aura ring under feet
  const g = ctx.createRadialGradient(0, -bob, 10, 0, -bob, 120);
  g.addColorStop(0, 'rgba(56,189,248,0.38)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, -bob, 120, 30, 0, 0, Math.PI * 2); ctx.fill();

  // Short cute chibi legs
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.fillStyle = outfit.pants;
  for (const lx of [-32, 32]) {
    ctx.beginPath(); ctx.roundRect(lx - 20, -105, 40, 100, 18); ctx.fill(); ctx.stroke();
  }

  // Cute layered jacket/tunic torso
  ctx.fillStyle = outfit.top;
  ctx.beginPath();
  ctx.moveTo(-72, -100);
  ctx.quadraticCurveTo(-84, -235, -36, -268);
  ctx.lineTo(36, -268);
  ctx.quadraticCurveTo(84, -235, 72, -100);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Trim scarf / collar
  ctx.fillStyle = outfit.trim;
  ctx.beginPath(); ctx.roundRect(-64, -280, 128, 38, 18); ctx.fill(); ctx.stroke();
  // Center zipper/ribbon
  ctx.fillRect(-10, -242, 20, 138);

  // Cute short arms
  ctx.fillStyle = outfit.top;
  ctx.beginPath(); ctx.ellipse(-86, -198 + Math.sin(t * 4) * 6, 26, 48, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(86, -198 - Math.sin(t * 4) * 6, 26, 48, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Oversized rounded anime chibi head
  const hy = -396;
  const hr = 136;
  // Back hair layer for long/bob styles
  if (outfit.hairStyle === 'long' || outfit.hairStyle === 'bob') {
    ctx.fillStyle = outfit.hair;
    ctx.beginPath();
    ctx.ellipse(0, hy + 28, hr + 20, hr + 40, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = outfit.skin;
  ctx.beginPath();
  ctx.ellipse(0, hy, hr * 1.05, hr * 0.94, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Rosy anime blush
  ctx.fillStyle = 'rgba(251,113,133,0.42)';
  ctx.beginPath(); ctx.ellipse(-68, hy + 28, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(68, hy + 28, 24, 13, 0, 0, Math.PI * 2); ctx.fill();

  // Large sparkling anime eyes
  if (blink) {
    ctx.strokeStyle = ink; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-66, hy + 8); ctx.quadraticCurveTo(-44, hy - 10, -22, hy + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, hy + 8); ctx.quadraticCurveTo(44, hy - 10, 66, hy + 8); ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      const ex = s * 46;
      const ey = hy + 6;
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(ex, ey, 26, 36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = outfit.eyeCol;
      ctx.beginPath(); ctx.ellipse(ex, ey + 10, 20, 21, 0, 0, Math.PI * 2); ctx.fill();
      // Sparkle highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 9, ey - 14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 9, ey + 16, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Cute anime mouth
  ctx.strokeStyle = ink; ctx.lineWidth = 7;
  ctx.beginPath();
  if (expr === 'shock') {
    ctx.fillStyle = '#fb7185';
    ctx.ellipse(0, hy + 56, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else {
    ctx.arc(0, hy + 48, 16, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
  }

  // Front hair bangs
  ctx.fillStyle = outfit.hair;
  ctx.beginPath();
  ctx.arc(0, hy - 18, hr + 8, Math.PI * 0.96, Math.PI * 2.04);
  if (outfit.hairStyle === 'spiky') {
    ctx.lineTo(hr * 0.85, hy - 22);
    ctx.lineTo(48, hy - 56);
    ctx.lineTo(14, hy - 12);
    ctx.lineTo(-22, hy - 62);
    ctx.lineTo(-60, hy - 18);
    ctx.lineTo(-hr * 0.85, hy - 26);
  } else {
    ctx.quadraticCurveTo(0, hy - 52, -hr - 6, hy - 10);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.restore();
}

// =========================================================================
// 3. NOIR SILHOUETTE / COMIC SHADOW STYLE (Dramatic high-contrast cast)
// =========================================================================
export const NOIR_OUTFITS = [
  { id: 'detective', rim: '#f59e0b', scarf: '#dc2626', hat: 'fedora', eyeCol: '#fef08a', coat: '#0b0e17' },
  { id: 'phantom', rim: '#38bdf8', scarf: '#0ea5e9', hat: 'hood', eyeCol: '#e0f2fe', coat: '#0a0f1c' },
  { id: 'monarch', rim: '#fbbf24', scarf: '#991b1b', hat: 'crown', eyeCol: '#fde68a', coat: '#110d18' },
  { id: 'wanderer', rim: '#a78bfa', scarf: '#c084fc', hat: 'none', eyeCol: '#f5d0fe', coat: '#0d0c18' },
  { id: 'scientist', rim: '#34d399', scarf: '#059669', hat: 'glasses', eyeCol: '#6ee7b7', coat: '#061317' },
];

export function drawNoirActor(ctx, outfit, opts = {}) {
  const { x = 540, y = 1480, scale = 1, t = 0, facing = 1, blink = false, seed = 1 } = opts;
  const bob = Math.sin(t * 2 + seed) * 6;
  const flutter = Math.sin(t * 4.5 + seed) * 26;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);

  // Flowing scarf behind silhouette
  ctx.fillStyle = outfit.scarf;
  ctx.beginPath();
  ctx.moveTo(0, -345);
  ctx.quadraticCurveTo(-98, -320 + flutter * 0.5, -185, -270 + flutter);
  ctx.lineTo(-175, -238 + flutter);
  ctx.quadraticCurveTo(-80, -280 + flutter * 0.4, 10, -315);
  ctx.closePath();
  ctx.fill();

  // Sharp trench coat silhouette
  ctx.fillStyle = outfit.coat;
  ctx.strokeStyle = outfit.rim;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-66, -340);
  ctx.lineTo(-116, -24);
  ctx.lineTo(116, -24);
  ctx.lineTo(66, -340);
  ctx.quadraticCurveTo(0, -365, -66, -340);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Collar lapels
  ctx.fillStyle = '#05070b';
  ctx.beginPath();
  ctx.moveTo(-58, -338); ctx.lineTo(-12, -262); ctx.lineTo(-78, -285); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(58, -338); ctx.lineTo(12, -262); ctx.lineTo(78, -285); ctx.closePath(); ctx.fill();

  // Sleek head silhouette
  ctx.fillStyle = outfit.coat;
  ctx.beginPath();
  ctx.ellipse(0, -412, 66, 76, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Dramatic glowing eyes
  if (!blink) {
    ctx.save();
    ctx.fillStyle = outfit.eyeCol;
    ctx.shadowColor = outfit.eyeCol;
    ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(-40, -420); ctx.lineTo(-10, -412); ctx.lineTo(-34, -402); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(40, -420); ctx.lineTo(10, -412); ctx.lineTo(34, -402); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Hat / Crown / Hood
  ctx.fillStyle = outfit.coat;
  ctx.strokeStyle = outfit.rim;
  ctx.lineWidth = 5;
  if (outfit.hat === 'fedora') {
    ctx.beginPath(); ctx.ellipse(0, -468, 128, 22, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-70, -470); ctx.lineTo(-48, -536); ctx.quadraticCurveTo(0, -552, 48, -536); ctx.lineTo(70, -470); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (outfit.hat === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-64, -462); ctx.lineTo(-76, -538); ctx.lineTo(-26, -502); ctx.lineTo(0, -554);
    ctx.lineTo(26, -502); ctx.lineTo(76, -538); ctx.lineTo(64, -462); ctx.closePath(); ctx.fill();
  } else if (outfit.hat === 'hood') {
    ctx.beginPath(); ctx.arc(0, -420, 92, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  }

  ctx.restore();
}

// =========================================================================
// 4. RICH STYLIZED BACKGROUNDS (Matching user's 7 screenshot worlds!)
// =========================================================================
export function drawStylizedWorld(ctx, setting, styleId, seed, t) {
  const r = rng(seed + 19);
  ctx.save();

  if (styleId === 'noir_mystery') {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#04060d');
    sky.addColorStop(0.55, '#0e172a');
    sky.addColorStop(1, '#020307');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // Huge glowing moon
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    ctx.beginPath(); ctx.arc(780, 320, 118, 0, Math.PI * 2); ctx.fill();
    // City skyline silhouettes
    ctx.fillStyle = '#070b14';
    for (let i = 0; i < 10; i++) {
      const bx = i * 118 - 20;
      const bh = 380 + r() * 440;
      ctx.fillRect(bx, 1340 - bh, 112, bh);
      ctx.fillStyle = 'rgba(250,204,21,0.4)';
      for (let wy = 1340 - bh + 35; wy < 1260; wy += 52) {
        if (r() < 0.35) ctx.fillRect(bx + 18 + r() * 52, wy, 16, 22);
      }
      ctx.fillStyle = '#070b14';
    }
    // Overhead spotlight cone
    const cone = ctx.createLinearGradient(540, 0, 540, 1520);
    cone.addColorStop(0, 'rgba(254,240,138,0.28)');
    cone.addColorStop(1, 'rgba(254,240,138,0.03)');
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(460, 0); ctx.lineTo(620, 0); ctx.lineTo(940, 1520); ctx.lineTo(140, 1520); ctx.closePath(); ctx.fill();
    // Falling rain streaks
    ctx.strokeStyle = 'rgba(186,230,253,0.24)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 42; i++) {
      const rx = ((r() * W + t * 90) % (W + 120)) - 60;
      const ry = ((r() * H + t * 920) % (H + 140)) - 70;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 14, ry + 58); ctx.stroke();
    }
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 1340, W, H - 1340);
    ctx.restore();
    return;
  }

  if (styleId === 'chibi_neon') {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.45, '#581c87');
    sky.addColorStop(0.78, '#db2777');
    sky.addColorStop(1, '#fb923c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // Glowing bokeh orbs
    for (let i = 0; i < 28; i++) {
      const ox = r() * W;
      const oy = r() * 1350 + Math.sin(t + i) * 18;
      const or = 24 + r() * 68;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253,224,71,0.13)' : 'rgba(186,230,253,0.14)';
      ctx.beginPath(); ctx.arc(ox, oy, or, 0, Math.PI * 2); ctx.fill();
    }
    // Soft mountain layers
    ctx.fillStyle = '#312e81';
    ctx.beginPath(); ctx.moveTo(0, 1180);
    for (let x = 0; x <= W; x += 90) ctx.lineTo(x, 1080 + Math.sin(x * 0.008 + seed) * 75);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 1320, W, H - 1320);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    for (let gx = -200; gx <= W + 200; gx += 120) {
      ctx.beginPath(); ctx.moveTo(W / 2, 1320); ctx.lineTo(gx, H); ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // STICK_TOON rich 2.5D worlds (directly inspired by user's 7 sample images!)
  if (setting === 'prison_cell' || setting === 'lab_room') {
    const wall = ctx.createLinearGradient(0, 0, W, H);
    wall.addColorStop(0, '#1e4252');
    wall.addColorStop(0.55, '#2b5e73');
    wall.addColorStop(1, '#1a3644');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H);
    // Perspective brick lines
    ctx.strokeStyle = 'rgba(10,24,32,0.45)';
    ctx.lineWidth = 4;
    for (let y = 80; y < 1380; y += 78) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      const off = (Math.floor(y / 78) % 2) * 65;
      for (let x = off; x < W; x += 130) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 78); ctx.stroke();
      }
    }
    // Cell window + bright sky
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(830, 320, 180, 160);
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 10;
    ctx.strokeRect(830, 320, 180, 160);
    ctx.beginPath(); ctx.moveTo(920, 320); ctx.lineTo(920, 480); ctx.moveTo(830, 400); ctx.lineTo(1010, 400); ctx.stroke();
    // Volumetric diagonal god-ray light beam!
    const beam = ctx.createLinearGradient(920, 360, 180, 1020);
    beam.addColorStop(0, 'rgba(255,255,255,0.48)');
    beam.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(830, 320); ctx.lineTo(1010, 480); ctx.lineTo(360, 1080); ctx.lineTo(180, 820); ctx.closePath(); ctx.fill();
    // Bright floor dropcloth
    ctx.fillStyle = '#cfd8df';
    ctx.fillRect(0, 1340, W, H - 1340);
  } else if (setting === 'mine_tunnel' || setting === 'night_sky') {
    const bg = ctx.createRadialGradient(540, 820, 80, 540, 960, 1180);
    bg.addColorStop(0, '#5a3a22');
    bg.addColorStop(0.55, '#2d1c12');
    bg.addColorStop(1, '#120b07');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // Wooden mine tunnel beams
    ctx.fillStyle = '#472c18';
    ctx.fillRect(0, 0, 120, H);
    ctx.fillRect(W - 120, 0, 120, H);
    ctx.fillRect(0, 120, W, 80);
    // Rail tracks receding into distance
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(500, 1120); ctx.lineTo(160, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(580, 1120); ctx.lineTo(920, H); ctx.stroke();
    ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 18;
    for (let y = 1180; y < H; y += 88) {
      const sp = (y - 1100) * 0.48;
      ctx.beginPath(); ctx.moveTo(540 - sp, y); ctx.lineTo(540 + sp, y); ctx.stroke();
    }
    // Golden volumetric overhead spotlight cone!
    const spot = ctx.createLinearGradient(540, 0, 540, 1520);
    spot.addColorStop(0, 'rgba(254,240,138,0.68)');
    spot.addColorStop(0.7, 'rgba(253,224,71,0.20)');
    spot.addColorStop(1, 'rgba(253,224,71,0.0)');
    ctx.fillStyle = spot;
    ctx.beginPath(); ctx.moveTo(470, 0); ctx.lineTo(610, 0); ctx.lineTo(960, 1620); ctx.lineTo(120, 1620); ctx.closePath(); ctx.fill();
  } else if (setting === 'castle_yard') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1100);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // Castle stone wall
    ctx.fillStyle = '#a8a29e'; ctx.fillRect(0, 0, W, 1140);
    ctx.strokeStyle = '#57534e'; ctx.lineWidth = 4;
    for (let y = 0; y < 1140; y += 68) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      const off = (Math.floor(y / 68) % 2) * 58;
      for (let x = off; x < W; x += 116) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 68); ctx.stroke();
      }
    }
    // Blue heraldic banner
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(210, 0, 155, 390);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10;
    ctx.strokeRect(222, -10, 131, 385);
    // Lush sunlit grass ground
    const gr = ctx.createLinearGradient(0, 1120, 0, H);
    gr.addColorStop(0, '#84cc16');
    gr.addColorStop(1, '#3f6212');
    ctx.fillStyle = gr; ctx.fillRect(0, 1120, W, H - 1120);
  } else if (setting === 'theme_park') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1150);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(1, '#38bdf8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1250);
    // Green rolling park hills
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.moveTo(0, 1080); ctx.quadraticCurveTo(320, 960, 620, 1090); ctx.quadraticCurveTo(880, 1010, W, 1090); ctx.lineTo(W, 1350); ctx.lineTo(0, 1350); ctx.closePath(); ctx.fill();
    // Roller coaster track arch
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(0, 320); ctx.quadraticCurveTo(560, 180, 740, 1240); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(220, 300); ctx.quadraticCurveTo(420, 290, 480, 450); ctx.stroke();
    // Wooden deck foreground
    ctx.fillStyle = '#eab308'; ctx.fillRect(0, 1330, W, H - 1330);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 6;
    for (let y = 1360; y < H; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  } else {
    // 'road_farm' / 'city_street' / 'car_interior' — crisp bright outdoor highway & fields (screenshot #7!)
    const sky = ctx.createLinearGradient(0, 0, 0, 760);
    sky.addColorStop(0, '#93c5fd');
    sky.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 800);
    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = 0; i < 3; i++) {
      const cx = ((t * 16 + i * 420) % (W + 360)) - 180;
      ctx.beginPath(); ctx.ellipse(cx, 260 + i * 95, 220, 52, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Farmland left + highway right
    const field = ctx.createLinearGradient(0, 760, 0, H);
    field.addColorStop(0, '#65a30d');
    field.addColorStop(1, '#166534');
    ctx.fillStyle = field; ctx.fillRect(0, 760, W, H - 760);
    // Perspective asphalt highway
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(760, 760); ctx.lineTo(840, 760); ctx.lineTo(W + 260, 1480); ctx.lineTo(940, 1480); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(800, 760); ctx.lineTo(W + 100, 1480); ctx.stroke();
    // Wooden fence posts
    ctx.strokeStyle = '#3f2e1f'; ctx.lineWidth = 9;
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      const fx = lerp(690, 60, f * f);
      const fy = lerp(770, 1080, f * f);
      const fh = lerp(35, 165, f * f);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - fh); ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawBoldViralCaption(ctx, t, words, font) {
  if (!Array.isArray(words) || !words.length) return;
  const active = words.find((w) => t >= w.t0 && t < w.t1) || words[Math.min(words.length - 1, Math.floor((t % 2) * words.length / 2))] || words[0];
  const display = active ? String(active.w || '').trim() : '';
  if (!display) return;
  ctx.save();
  ctx.font = `900 84px ${font || FONT_FALLBACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#0f0a12';
  const y = 1365;
  ctx.strokeText(display, W / 2, y);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(display, W / 2, y);
  ctx.restore();
}
