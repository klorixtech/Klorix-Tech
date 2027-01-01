// KLORIX Reels Maker — Craft Animation Styles Engine
// Implements 2 brand-new pure HTML5 Canvas 2D commercial styles adapted from Tahasin2005/reels-maker-skill:
//   1. 'paper_cut'      — Layered Paper-Cut Collage (grainy cardstock, hand-cut edges, brass-pin limbs, offset shadows)
//   2. 'watercolor_ink' — Hand-Painted Watercolor & Fountain-Pen Ink Storybook (cold-press grain, pigment washes, sepia ink)
// Both styles support: full hug / cry (with animated tears) / walk / wave / celebrate / sit / think / point / shock acting,
// 8 distinct worlds each, 16 story-matched props, custom uploaded background overlays, and bold viral captions.

const W = 1080;
const H = 1920;
const TAU = Math.PI * 2;
const FONT_FALLBACK = "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif";

function clamp(x, a = 0, b = 1) { return Math.max(a, Math.min(b, x)); }
function lerp(a, b, k) { return a + (b - a) * k; }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function jit(i, a = 3) { return (hash(i) - 0.5) * 2 * a; }
function rng(seed) {
  let s = (Number(seed) || 12345) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// SHARED STORY PARSERS (Bangla + English)
// =========================================================================
function detectPose(narration, isTwist, mode, actorIdx) {
  const s = String(narration || '').toLowerCase();
  if (/hug|embrace|hold\s+tight|comfort|জড়ি|জড়ি|আলিঙ্গন|বুকে\s*টেনে|কোলে/.test(s)) return 'hug';
  if (/cry|cried|crying|tear|sob|weep|কাঁদ|কান্না|অশ্রু|চোখের\s*জল|চোখ\s*ভিজে/.test(s)) return 'cry';
  if (isTwist && actorIdx === 0) return 'shock';
  if (mode === 'walk' || /walk|run|stroll|হাঁট|হেঁটে|দৌড়|দৌড়/.test(s)) return 'walk';
  if (mode === 'sit' || /sit|বস/.test(s)) return 'sit';
  if (/win|celebrate|joy|জয়|জয়|খুশি|সফল/.test(s)) return 'celebrate';
  if (/think|why|how|ভাব|কেন|চিন্তা|রহস্য/.test(s)) return 'think';
  if (/look|see|show|point|search|দেখ|বল|শোন/.test(s)) return 'point';
  return actorIdx === 0 ? 'wave' : 'stand';
}

function detectProp(narration) {
  const s = String(narration || '').toLowerCase();
  if (/কলস|পানি|water|pot/.test(s)) return 'pot';
  if (/বই|পড়া|পড়া|শিক্ষা|স্কুল|book|read|study|library/.test(s)) return 'book';
  if (/আলো|লণ্ঠন|বাতি|রাত|lantern|lamp|light/.test(s)) return 'lantern';
  if (/টাকা|পয়সা|পয়সা|ধনী|বেতন|money|cash|coin|gold|chest|সোনা/.test(s)) return 'money';
  if (/চা|কফি|ক্যাফে|tea|coffee|cafe/.test(s)) return 'tea';
  if (/ভালোবাসা|মা|হৃদয়|হৃদয়|মন|love|heart|mother/.test(s)) return 'heart';
  if (/উপহার|গিফট|বক্স|gift|present/.test(s)) return 'gift';
  if (/জয়|জয়|পুরস্কার|সফল|trophy|win|award/.test(s)) return 'trophy';
  if (/সময়|সময়|ঘড়ি|ঘড়ি|clock|time|midnight/.test(s)) return 'clock';
  if (/চাবি|তালা|রহস্য|key|lock|secret/.test(s)) return 'key';
  if (/গাছ|বন|জঙ্গল|tree|forest/.test(s)) return 'tree';
  if (/গাড়ি|গাড়ি|রাস্তা|car|drive|road/.test(s)) return 'car';
  if (/ফোন|কল|phone|call/.test(s)) return 'phone';
  if (/হাতুড়ি|হাতুড়ি|কাজ|hammer|build/.test(s)) return 'hammer';
  return '';
}

function drawFloatingHearts(ctx, cx, baseY, t) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const hp = (t * 0.62 + i * 0.33) % 1;
    const hx = cx + Math.sin(t * 2.3 + i * 2.1) * 48;
    const hy = baseY - hp * 190;
    const hs = 20 + (i % 2) * 8;
    ctx.globalAlpha = Math.sin(hp * Math.PI) * 0.92;
    ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#fb7185';
    ctx.beginPath();
    ctx.moveTo(hx, hy + hs * 0.35);
    ctx.bezierCurveTo(hx - hs, hy - hs * 0.4, hx - hs, hy - hs * 1.1, hx, hy - hs * 0.4);
    ctx.bezierCurveTo(hx + hs, hy - hs * 1.1, hx + hs, hy - hs * 0.4, hx, hy + hs * 0.35);
    ctx.fill();
  }
  ctx.restore();
}

function drawCustomBgCover(ctx, bg, camX, camY, camZoom, styleId) {
  if (!bg || !bg.ready || !bg.blurredCanvas) return false;
  ctx.save();
  const overscale = 1.12 * Math.max(0.96, Math.min(1.24, camZoom || 1));
  ctx.translate(W / 2 + (camX || 0) * 0.35, H / 2 + (camY || 0) * 0.35);
  ctx.scale(overscale, overscale);
  ctx.drawImage(bg.blurredCanvas, -W / 2, -H / 2, W, H);
  ctx.restore();
  const dim = Math.max(0, Math.min(0.76, Number(bg.dimAlpha ?? 0.25)));
  if (dim > 0.01) {
    ctx.fillStyle = styleId === 'watercolor_ink'
      ? `rgba(245,239,226,${Math.min(0.45, dim).toFixed(3)})`
      : `rgba(20,16,28,${dim.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  return true;
}

// =========================================================================
// 1. PAPER-CUT COLLAGE ENGINE (Adapted from Skill 9)
// =========================================================================
const PAPER_OUTFITS = [
  { id: 'vermilion', cloth: '#d9523f', pants: '#33304f', skin: '#c98a62', hair: '#2b1d33', button: '#f6e7c1', glasses: false, hat: '' },
  { id: 'teal_scholar', cloth: '#2a8c82', pants: '#273043', skin: '#e0a97d', hair: '#1f1722', button: '#fde047', glasses: true, hat: 'cap' },
  { id: 'mustard_farmer', cloth: '#d9a441', pants: '#3f3d56', skin: '#b87b52', hair: '#231715', button: '#fef3c7', glasses: false, hat: 'straw' },
  { id: 'plum_sari', cloth: '#7c3aed', pants: '#4c1d95', skin: '#d89f76', hair: '#1e1624', button: '#f9a8d4', glasses: false, hat: 'bun' },
  { id: 'coral_girl', cloth: '#f43f5e', pants: '#312e81', skin: '#e7b993', hair: '#2b1d33', button: '#fef08a', glasses: true, hat: 'bun' },
  { id: 'cobalt_worker', cloth: '#2563eb', pants: '#1e293b', skin: '#c48960', hair: '#241b17', button: '#fbbf24', glasses: false, hat: 'cap' },
  { id: 'emerald_elder', cloth: '#0f766e', pants: '#334155', skin: '#c0875f', hair: '#d4d4d8', button: '#f5efe2', glasses: true, hat: 'pagri' },
  { id: 'amber_kid', cloth: '#ea580c', pants: '#1e3a8a', skin: '#dfac85', hair: '#1c1917', button: '#fef08a', glasses: false, hat: '' },
  { id: 'rose_hijab', cloth: '#be123c', pants: '#1f2937', skin: '#deb08a', hair: '#0f766e', button: '#fde68a', glasses: false, hat: 'hijab' },
  { id: 'slate_doctor', cloth: '#f1f5f9', pants: '#334155', skin: '#d6a17a', hair: '#292524', button: '#0284c7', glasses: true, hat: '' },
  { id: 'indigo_artist', cloth: '#4338ca', pants: '#1e1b4b', skin: '#cc956c', hair: '#3b1f1a', button: '#fde047', glasses: true, hat: 'beret' },
  { id: 'olive_traveler', cloth: '#4d7c0f', pants: '#362f2d', skin: '#bc8158', hair: '#1f1614', button: '#fcd34d', glasses: false, hat: 'straw' },
];

const PAPER_WORLDS = ['village_hut', 'river_boat', 'market_bazaar', 'city_street', 'forest_camp', 'night_moon', 'palace_arch', 'classroom_paper'];

let paperGrainCache = null;
function getPaperGrain() {
  if (paperGrainCache) return paperGrainCache;
  paperGrainCache = document.createElement('canvas');
  paperGrainCache.width = W;
  paperGrainCache.height = H;
  const g = paperGrainCache.getContext('2d');
  for (let i = 0; i < 6000; i++) {
    const x = hash(i * 1.7) * W;
    const y = hash(i * 3.1 + 11) * H;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.08)' : 'rgba(30,18,40,0.045)';
    g.fillRect(x, y, i % 4 === 0 ? 3 : 2, 2);
  }
  return paperGrainCache;
}

function paperCut(c, pts, col, sh = 9) {
  c.save();
  c.shadowColor = 'rgba(28,12,38,0.34)';
  c.shadowOffsetX = sh * 0.55;
  c.shadowOffsetY = sh;
  c.shadowBlur = Math.max(2, sh * 0.65);
  c.beginPath();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const j = Math.min(2.6, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.045);
    for (let k = 0; k < 5; k++) {
      const r = k / 5;
      const x = p[0] + (q[0] - p[0]) * r + jit(i * 7 + k, j);
      const y = p[1] + (q[1] - p[1]) * r + jit(i * 13 + k, j);
      if (i === 0 && k === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
  });
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.restore();
}

function paperDisc(c, x, y, rx, ry, col, sh = 6) {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
  }
  paperCut(c, pts, col, sh);
}

function paperStrip(c, x, y, ang, len, w, col) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  paperCut(c, [[-w / 2, 0], [w / 2, 0], [w * 0.4, len], [-w * 0.4, len]], col, 5);
  paperDisc(c, 0, 7, 6.5, 6.5, '#d9a93f', 2); // Signature brass pin!
  c.restore();
  return [x - Math.sin(ang) * len, y + Math.cos(ang) * len];
}

function mapPaperWorld(narration, seed, idx) {
  const s = String(narration || '').toLowerCase();
  if (/নদী|নৌকা|সাগর|পানি|river|boat|sea|water/.test(s)) return 'river_boat';
  if (/বাজার|দোকান|টাকা|market|shop|bazaar/.test(s)) return 'market_bazaar';
  if (/শহর|রাস্তা|গাড়ি|গাড়ি|city|street|road/.test(s)) return 'city_street';
  if (/বন|জঙ্গল|গাছ|forest|tree|jungle/.test(s)) return 'forest_camp';
  if (/রাত|চাঁদ|তারা|night|moon|star/.test(s)) return 'night_moon';
  if (/রাজা|প্রাসাদ|দুর্গ|palace|king|castle/.test(s)) return 'palace_arch';
  if (/স্কুল|ক্লাস|বই|শিক্ষক|school|class|book/.test(s)) return 'classroom_paper';
  if (/গ্রাম|বাড়ি|বাড়ি|ঘর|village|home|hut/.test(s)) return 'village_hut';
  return PAPER_WORLDS[Math.floor(rng(seed + idx * 53)() * PAPER_WORLDS.length)];
}

function drawPaperWorld(c, world, seed, t, camX) {
  const skies = {
    village_hut: ['#4c8bb5', '#87bdd8', '#f6e7c1', '#69995d', '#3e6e48'],
    river_boat: ['#2b6cb0', '#63b3ed', '#fef3c7', '#2b7a9b', '#1e4e6e'],
    market_bazaar: ['#b45309', '#f59e0b', '#fef3c7', '#b5835a', '#7c4d2d'],
    city_street: ['#334155', '#64748b', '#fde68a', '#64748b', '#334155'],
    forest_camp: ['#1e4d40', '#3f846b', '#d9f0c7', '#3a6b49', '#254a30'],
    night_moon: ['#0f172a', '#1e293b', '#334155', '#1e3a4c', '#0f2330'],
    palace_arch: ['#6b2136', '#c2415c', '#fce4b8', '#a4644e', '#744033'],
    classroom_paper: ['#dbeafe', '#eff6ff', '#fef9c3', '#c89d72', '#a17349'],
  };
  const pal = skies[world] || skies.village_hut;
  const sg = c.createLinearGradient(0, 0, 0, H);
  sg.addColorStop(0, pal[0]);
  sg.addColorStop(0.55, pal[1]);
  sg.addColorStop(1, pal[2]);
  c.fillStyle = sg;
  c.fillRect(0, 0, W, H);

  // Sun or Moon cutout
  const sunCol = world === 'night_moon' ? '#f8fafc' : '#f7cb52';
  paperDisc(c, 815 + camX * 0.12, 310, world === 'night_moon' ? 88 : 112, world === 'night_moon' ? 88 : 112, sunCol, 8);
  if (world === 'night_moon') {
    paperDisc(c, 855 + camX * 0.12, 290, 74, 74, pal[0], 0);
    for (let i = 0; i < 16; i++) {
      const sx = hash(seed + i * 19) * W;
      const sy = 120 + hash(seed + i * 31) * 580;
      const tw = 0.7 + 0.3 * Math.sin(t * 2.8 + i);
      paperDisc(c, sx, sy, 8 * tw, 8 * tw, '#fef9c3', 0);
    }
  }

  // Drifting layered paper clouds
  for (let i = 0; i < 3; i++) {
    const cx = ((t * (16 + i * 7) + i * 380 + seed * 3) % (W + 460)) - 230;
    const cy = 260 + i * 140;
    const col = world === 'night_moon' ? '#3b4a62' : '#fbf4e4';
    paperDisc(c, cx, cy, 86, 46, col, 6);
    paperDisc(c, cx - 58, cy + 16, 62, 36, col, 5);
    paperDisc(c, cx + 62, cy + 14, 68, 38, col, 5);
  }

  // Far parallax hills
  paperCut(c, [
    [-120, 1260], [180 + camX * 0.2, 980], [490 + camX * 0.2, 1110],
    [810 + camX * 0.2, 950], [1200, 1180], [1200, 1950], [-120, 1950]
  ], pal[3], 12);

  // Midground world props
  const mx = camX * 0.45;
  if (world === 'village_hut') {
    paperCut(c, [[110 + mx, 1190], [380 + mx, 1190], [380 + mx, 1440], [110 + mx, 1440]], '#e8d2ae', 10);
    paperCut(c, [[60 + mx, 1205], [245 + mx, 1055], [430 + mx, 1205]], '#b5523b', 10);
    paperCut(c, [[210 + mx, 1290], [285 + mx, 1290], [285 + mx, 1440], [210 + mx, 1440]], '#5c3c28', 4);
    // Palm / village tree
    paperCut(c, [[820 + mx, 1440], [848 + mx, 1080], [888 + mx, 1080], [872 + mx, 1440]], '#6d4c3d', 8);
    paperDisc(c, 868 + mx, 1015, 118, 92, '#2d6a4f', 10);
    paperDisc(c, 815 + mx, 965, 86, 68, '#40916c', 8);
  } else if (world === 'city_street' || world === 'market_bazaar') {
    const bCols = ['#334155', '#475569', '#9a3412', '#1e3a5f', '#6b2136'];
    for (let i = 0; i < 5; i++) {
      const bx = 40 + i * 215 + mx * 0.7;
      const bh = 360 + (i % 3) * 140;
      paperCut(c, [[bx, 1460 - bh], [bx + 175, 1460 - bh], [bx + 175, 1460], [bx, 1460]], bCols[(i + seed) % bCols.length], 10);
      for (let wy = 1460 - bh + 50; wy < 1360; wy += 76) {
        paperCut(c, [[bx + 32, wy], [bx + 72, wy], [bx + 72, wy + 40], [bx + 32, wy + 40]], '#fde68a', 2);
        paperCut(c, [[bx + 102, wy], [bx + 142, wy], [bx + 142, wy + 40], [bx + 102, wy + 40]], '#fde68a', 2);
      }
    }
  } else if (world === 'palace_arch') {
    paperCut(c, [[120 + mx, 960], [960 + mx, 960], [960 + mx, 1460], [120 + mx, 1460]], '#f4e3c1', 12);
    paperCut(c, [[310 + mx, 1460], [310 + mx, 1140], [540 + mx, 1020], [770 + mx, 1140], [770 + mx, 1460]], '#471d2c', 6);
    paperDisc(c, 220 + mx, 910, 92, 92, '#d97706', 8);
    paperDisc(c, 860 + mx, 910, 92, 92, '#d97706', 8);
  } else if (world === 'forest_camp' || world === 'night_moon') {
    for (let i = 0; i < 4; i++) {
      const tx = 110 + i * 280 + mx * 0.6;
      paperCut(c, [[tx, 1460], [tx + 34, 1460], [tx + 28, 1090], [tx + 6, 1090]], '#4a3525', 6);
      paperCut(c, [[tx - 80, 1160], [tx + 17, 920], [tx + 114, 1160]], world === 'night_moon' ? '#1b4332' : '#2d6a4f', 9);
      paperCut(c, [[tx - 64, 1040], [tx + 17, 830], [tx + 98, 1040]], world === 'night_moon' ? '#2d6a4f' : '#40916c', 8);
    }
  } else if (world === 'river_boat') {
    // Layered paper water waves
    for (let w = 0; w < 3; w++) {
      const wy = 1340 + w * 60;
      const sway = Math.sin(t * 2.2 + w) * 28;
      paperCut(c, [
        [-100, wy], [180 + sway, wy - 28], [460 + sway, wy + 18], [780 + sway, wy - 24],
        [1180, wy + 10], [1180, 1960], [-100, 1960]
      ], ['#1d4ed8', '#2563eb', '#3b82f6'][w], 8);
    }
  } else if (world === 'classroom_paper') {
    paperCut(c, [[150 + mx, 640], [930 + mx, 640], [930 + mx, 1080], [150 + mx, 1080]], '#14532d', 12);
    paperCut(c, [[132 + mx, 1068], [948 + mx, 1068], [948 + mx, 1098], [132 + mx, 1098]], '#a16207', 6);
  }

  // Ground layer
  paperCut(c, [
    [-120, 1455], [300, 1435], [760, 1460], [1200, 1440],
    [1200, 1960], [-120, 1960]
  ], pal[4], 14);
}

function drawPaperActor(c, outfit, opts = {}) {
  const { x = 540, y = 1490, scale = 1, t = 0, pose = 'stand', facing = 1, seed = 1, talk = 0 } = opts;
  const isCry = pose === 'cry';
  const isHug = pose === 'hug';
  const isWalk = pose === 'walk';
  const step = isWalk ? Math.sin(t * 6.5) * 0.44 : 0;
  const bob = isWalk ? -Math.abs(Math.sin(t * 6.5)) * 18
    : pose === 'celebrate' ? -Math.abs(Math.sin(t * 5.2 + seed)) * 22
      : isCry ? Math.sin(t * 14 + seed) * 5 + 8
        : Math.sin(t * 2.2 + seed) * 5;

  c.save();
  c.translate(x, y + bob);
  c.scale(scale * (facing < 0 ? -1 : 1) * 1.18, scale * 1.18);
  if (isHug) c.rotate(0.11);

  // Soft grounded radial AO contact shadow (scales dynamically with jump/bob)
  if (typeof window !== 'undefined' && window.CINEMATIC_FX && window.CINEMATIC_FX.drawContactShadow) {
    window.CINEMATIC_FX.drawContactShadow(c, 0, -bob, 88, 17, Math.max(0, -bob), 0.30);
  } else {
    c.fillStyle = 'rgba(20,10,32,0.28)';
    c.beginPath(); c.ellipse(0, -bob + 6, 86, 16, 0, 0, TAU); c.fill();
  }

  // Legs with brass pins
  const legLen = pose === 'sit' ? 76 : 112;
  for (const d of [-1, 1]) {
    const f = paperStrip(c, d * 24, -legLen, d * step, legLen, 26, outfit.pants);
    paperDisc(c, f[0] + 10, f[1] + 2, 24, 12, '#23192d', 3);
  }

  // Left arm
  const lAng = isHug ? -1.45 + Math.sin(t * 3) * 0.08
    : isCry ? 2.55 + Math.sin(t * 10) * 0.14
      : pose === 'celebrate' || pose === 'shock' ? 2.55 + Math.sin(t * 6) * 0.2
        : 0.36 + step * 0.65;
  const lh = paperStrip(c, isHug ? -22 : -44, -226, lAng, 96, 26, outfit.cloth);
  paperDisc(c, lh[0], lh[1], 15, 15, outfit.skin, 3);

  // Trapezoid paper torso + buttons
  paperCut(c, [[-50, -242], [50, -242], [84, -92], [-84, -92]], outfit.cloth, 9);
  [-200, -166, -132].forEach(dy => paperDisc(c, 0, dy, 8, 8, outfit.button || '#f6e7c1', 2));

  // Right arm
  const rAng = isHug ? -1.62 - Math.sin(t * 3) * 0.08
    : isCry ? -2.55 - Math.sin(t * 10) * 0.14
      : pose === 'wave' || pose === 'celebrate' || pose === 'shock' ? -2.5 + Math.sin(t * 7) * 0.28
        : pose === 'point' ? -1.52
          : pose === 'think' ? -2.05
            : -0.36 - step * 0.65;
  const rh = paperStrip(c, 44, -226, rAng, 96, 26, outfit.cloth);
  paperDisc(c, rh[0], rh[1], 15, 15, outfit.skin, 3);

  // Head (bean shape, no black outline!)
  c.save();
  c.translate(0, -328);
  c.rotate(isCry ? 0.09 + Math.sin(t * 10) * 0.03 : Math.sin(t * 1.7 + seed) * 0.04);

  if (outfit.hat === 'hijab') {
    paperDisc(c, 0, -6, 102, 106, outfit.hair, 8);
  } else {
    paperDisc(c, 0, -14, 94, 92, outfit.hair, 8);
    if (outfit.hat === 'bun') paperDisc(c, -64, -76, 32, 32, outfit.hair, 6);
  }
  paperDisc(c, 4, 8, 76, 80, outfit.skin, 5);

  if (outfit.hat === 'hijab') {
    paperCut(c, [[-82, -26], [-56, -88], [0, -102], [68, -82], [86, -12], [58, -32], [0, -56], [-62, -32]], outfit.hair, 4);
  } else if (outfit.hat === 'cap') {
    paperCut(c, [[-82, -36], [-62, -96], [62, -96], [84, -36]], outfit.cloth, 5);
    paperCut(c, [[-90, -36], [104, -36], [108, -20], [-82, -20]], '#1e293b', 4);
  } else if (outfit.hat === 'straw') {
    paperDisc(c, 0, -54, 126, 24, '#eab308', 6);
    paperCut(c, [[-68, -56], [-52, -112], [52, -112], [68, -56]], '#facc15', 5);
  } else if (outfit.hat === 'pagri') {
    paperDisc(c, 0, -68, 92, 46, '#f8fafc', 7);
    paperDisc(c, -18, -86, 56, 26, '#e2e8f0', 4);
  } else if (outfit.hat === 'beret') {
    paperDisc(c, -12, -74, 88, 30, '#be123c', 6);
  } else {
    paperCut(c, [[-80, -30], [-62, -80], [6, -98], [72, -74], [84, -24], [32, -48], [-12, -38]], outfit.hair, 4);
  }

  // Eyes, pupil glance, expressive eyebrows, brass glasses, blush, animated crying tears
  const blinkPhase = (t + seed * 0.43) % 3.2;
  const blink = blinkPhase > 3.04;
  const glanceX = Math.sin(t * 1.15 + seed * 1.7) * 2.6;
  const glanceY = Math.cos(t * 0.72 + seed * 0.9) * 1.2;
  const speakAmt = clamp(Number(talk) || 0, 0, 1);
  const browLift = speakAmt * 6.5 + (pose === 'shock' ? 8 : isCry ? -2 : 0);
  for (const d of [-1, 1]) {
    if (outfit.glasses) {
      paperDisc(c, d * 29 + 5, 2, 27, 27, '#f2b233', 3);
      paperDisc(c, d * 29 + 5, 2, 21, 21, '#fdf6e8', 0);
    }
    paperDisc(c, d * 29 + 7 + (blink ? 0 : glanceX), 2 + (blink ? 0 : glanceY), 8.5, blink ? 2.5 : (outfit.glasses ? 11 : 13), '#24172b', 0);
    if (!blink) {
      paperDisc(c, d * 29 + 10 + glanceX, -2 + glanceY, 2.8, 2.8, '#ffffff', 0);
    }
    // Expressive eyebrow reacting to voice loudness & emotion
    c.strokeStyle = outfit.hair || '#24172b';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath();
    const by = -22 - browLift;
    const tilt = isCry ? d * 5 : (pose === 'shock' ? -d * 3 : 0);
    c.moveTo(d * 29 + 5 - 14, by + tilt);
    c.quadraticCurveTo(d * 29 + 5, by - 4 - speakAmt * 2, d * 29 + 5 + 14, by - tilt);
    c.stroke();

    paperDisc(c, d * 46 + 4, 34, 12, 8, isHug ? '#f43f5e' : '#e06a6a', 0);
    if (isCry) {
      for (let di = 0; di < 2; di++) {
        const dp = (t * 2.0 + di * 0.5) % 1;
        paperDisc(c, d * 29 + 7, 22 + dp * 58, 7, 11, '#7dd3fc', 1);
      }
    }
  }
  // Nose & 4-shape viseme lip-sync mouth driven smoothly by envAt(t)
  paperCut(c, [[4, 8], [16, 32], [2, 32]], '#a9684a', 2);
  if (isCry) {
    paperDisc(c, 5, 56, 18, 12 + Math.sin(t * 14) * 3, '#3b1d2a', 0);
  } else if (pose === 'shock') {
    paperDisc(c, 5, 56, 14, 18, '#3b1d2a', 0);
  } else if (speakAmt < 0.08) {
    // Viseme 1: Closed gentle smile
    c.strokeStyle = '#3b1d2a'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.arc(5, 48, 17, 0.22, Math.PI - 0.22); c.stroke();
  } else if (speakAmt < 0.28) {
    // Viseme 2: Small open rounded crescent
    paperDisc(c, 5, 55, 13, 6.5 + speakAmt * 10, '#4a1b2a', 0);
    paperDisc(c, 5, 53, 8, 2.2, '#f8fafc', 0);
  } else if (speakAmt < 0.56) {
    // Viseme 3: Medium oval with teeth & tongue hint
    paperDisc(c, 5, 56, 15.5, 11.5 + speakAmt * 6, '#3b1d2a', 0);
    paperDisc(c, 5, 50, 10, 3.2, '#f8fafc', 0);
    paperDisc(c, 5, 62, 8.5, 4.2, '#e07a7a', 0);
  } else {
    // Viseme 4: Wide open expressive speaking shape
    paperDisc(c, 5, 57, 19, 17 + Math.min(5, (speakAmt - 0.56) * 10), '#3b1d2a', 0);
    paperDisc(c, 5, 48, 12.5, 3.8, '#f8fafc', 0);
    paperDisc(c, 5, 66, 10.5, 5.2, '#e07a7a', 0);
  }
  c.restore();
  c.restore();
}

// =========================================================================
// 2. WATERCOLOR & INK STORY ENGINE (Adapted from Skill 10)
// =========================================================================
const WC_OUTFITS = [
  { id: 'indigo_kurta', top: '#2b5876', accent: '#e0a96d', pants: '#2d3748', skin: '#e0ac84', hair: '#2a211c', hat: '' },
  { id: 'terracotta_sari', top: '#b85d43', accent: '#f4c55b', pants: '#7c2d12', skin: '#e4b48e', hair: '#261b18', hat: 'bun' },
  { id: 'sage_scholar', top: '#4d7c6a', accent: '#e9dcc9', pants: '#334155', skin: '#d8a178', hair: '#3b302a', hat: 'pagri' },
  { id: 'ochre_traveler', top: '#c68b3e', accent: '#6b4226', pants: '#3b322c', skin: '#c98e63', hair: '#1e1815', hat: 'cap' },
  { id: 'plum_poet', top: '#6b4c7a', accent: '#f3d5a5', pants: '#2f2438', skin: '#e8b996', hair: '#231a1f', hat: 'beret' },
  { id: 'rose_story', top: '#a84f60', accent: '#f5e1d2', pants: '#4a2530', skin: '#e5b895', hair: '#261d1c', hat: 'bun' },
  { id: 'slate_doctor', top: '#eef2f5', accent: '#3d708f', pants: '#334155', skin: '#dba77e', hair: '#2c2523', hat: '' },
  { id: 'teal_hijab', top: '#317873', accent: '#f0d7a7', pants: '#1f3a3d', skin: '#e2b28d', hair: '#1f5f5b', hat: 'hijab' },
  { id: 'elder_white', top: '#dfd8ca', accent: '#8b6f4e', pants: '#52493f', skin: '#ce9970', hair: '#cbd5e1', hat: 'pagri' },
  { id: 'sky_student', top: '#457b9d', accent: '#f1faee', pants: '#1d3557', skin: '#e6b892', hair: '#241b17', hat: '' },
];

const WC_WORLDS = ['village_dawn', 'river_mist', 'tea_garden', 'old_city', 'moon_forest', 'library_study', 'sunset_road', 'palace_courtyard'];

let wcGrainCache = null;
function getWcGrain() {
  if (wcGrainCache) return wcGrainCache;
  wcGrainCache = document.createElement('canvas');
  wcGrainCache.width = W;
  wcGrainCache.height = H;
  const g = wcGrainCache.getContext('2d');
  for (let i = 0; i < 7200; i++) {
    const x = hash(i * 1.3) * W;
    const y = hash(i * 2.7 + 9) * H;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,250,240,0.14)' : 'rgba(82,62,48,0.06)';
    g.fillRect(x, y, i % 5 === 0 ? 3 : 2, 2);
  }
  const vig = g.createRadialGradient(W / 2, H / 2, W * 0.30, W / 2, H / 2, H * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(42,30,22,0.22)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);
  return wcGrainCache;
}

function wcWash(c, pts, col, alpha = 0.76, seed = 1) {
  if (!pts || pts.length < 3) return;
  c.save();
  for (let layer = 0; layer < 2; layer++) {
    c.globalAlpha = layer === 0 ? alpha * 0.76 : alpha * 0.42;
    c.beginPath();
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const amp = layer === 0 ? 2.8 : 6.0;
      for (let k = 0; k < 4; k++) {
        const r = k / 4;
        const x = p[0] + (q[0] - p[0]) * r + jit(seed * 31 + i * 11 + k + layer * 97, amp);
        const y = p[1] + (q[1] - p[1]) * r + jit(seed * 53 + i * 17 + k + layer * 41, amp);
        if (i === 0 && k === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
    });
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  c.restore();
}

function wcInk(c, pts, col = '#2a211c', lw = 4.2, seed = 1, closed = true) {
  if (!pts || pts.length < 2) return;
  c.save();
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach((p, i) => {
    const x = p[0] + jit(seed * 19 + i * 7, 1.8);
    const y = p[1] + jit(seed * 29 + i * 11, 1.8);
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  if (closed) c.closePath();
  c.stroke();
  c.restore();
}

function wcBlob(c, cx, cy, rx, ry, col, alpha = 0.78, seed = 1) {
  const pts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  wcWash(c, pts, col, alpha, seed);
}

function mapWcWorld(narration, seed, idx) {
  const s = String(narration || '').toLowerCase();
  if (/নদী|পানি|নৌকা|river|water|boat|rain/.test(s)) return 'river_mist';
  if (/চা|বাগান|tea|garden|park/.test(s)) return 'tea_garden';
  if (/শহর|বাজার|old|city|street|market/.test(s)) return 'old_city';
  if (/রাত|চাঁদ|বন|night|moon|forest/.test(s)) return 'moon_forest';
  if (/বই|লাইব্রেরি|স্কুল|book|study|library/.test(s)) return 'library_study';
  if (/রাজা|প্রাসাদ|palace|king/.test(s)) return 'palace_courtyard';
  if (/সন্ধ্যা|রাস্তা|sunset|road/.test(s)) return 'sunset_road';
  if (/গ্রাম|সকাল|village|dawn|home/.test(s)) return 'village_dawn';
  return WC_WORLDS[Math.floor(rng(seed + idx * 43)() * WC_WORLDS.length)];
}

function drawWcWorld(c, world, seed, t, camX) {
  // Warm cold-press paper base
  c.fillStyle = '#f5efe2';
  c.fillRect(0, 0, W, H);

  const pals = {
    village_dawn: ['#9ec5d6', '#f4d9b0', '#7ca181', '#5a7d5e', '#b59268'],
    river_mist: ['#7faec4', '#dce9ed', '#598392', '#3d6373', '#457b9d'],
    tea_garden: ['#8db89d', '#e8efd3', '#619066', '#46704c', '#8c7256'],
    old_city: ['#b89b82', '#f2dfc4', '#9c6e54', '#704b38', '#997a5e'],
    moon_forest: ['#2c3e5e', '#526b8c', '#3b5263', '#22333b', '#3a4a54'],
    library_study: ['#d8c5a8', '#f2e8d5', '#8c6244', '#69442b', '#8f6b47'],
    sunset_road: ['#c9705f', '#f4be82', '#8f5d52', '#644039', '#a67f60'],
    palace_courtyard: ['#b57d6e', '#f5e1bd', '#a36a5c', '#7a493e', '#c7a47b'],
  };
  const pal = pals[world] || pals.village_dawn;

  // Sky washes
  wcWash(c, [[-60, -40], [W + 60, -40], [W + 60, 1080], [-60, 1080]], pal[0], 0.55, seed + 1);
  wcWash(c, [[-60, 420], [W + 60, 420], [W + 60, 1280], [-60, 1280]], pal[1], 0.68, seed + 2);

  // Soft watercolor sun/moon bleed
  wcBlob(c, 790 + camX * 0.1, 320, 118, 118, world === 'moon_forest' ? '#f8fafc' : '#fde68a', 0.72, seed + 3);
  wcBlob(c, 790 + camX * 0.1, 320, 165, 165, world === 'moon_forest' ? '#e2e8f0' : '#fcd34d', 0.22, seed + 4);

  // Far misty hills
  wcWash(c, [[-80, 1280], [220 + camX * 0.2, 960], [560 + camX * 0.2, 1100], [880 + camX * 0.2, 940], [1160, 1200], [1160, 1960], [-80, 1960]], pal[2], 0.72, seed + 5);

  // Inked scenery accents
  const mx = camX * 0.42;
  if (world === 'village_dawn' || world === 'tea_garden') {
    const hPts = [[110 + mx, 1200], [360 + mx, 1200], [360 + mx, 1450], [110 + mx, 1450]];
    wcWash(c, hPts, '#e8d8bd', 0.85, seed + 6);
    wcInk(c, hPts, '#2a211c', 4, seed + 6);
    const rPts = [[64 + mx, 1215], [235 + mx, 1055], [406 + mx, 1215]];
    wcWash(c, rPts, '#a85a43', 0.88, seed + 7);
    wcInk(c, rPts, '#2a211c', 4, seed + 7);
    // Painted watercolor tree
    wcInk(c, [[845 + mx, 1450], [858 + mx, 1040]], '#3b2b20', 22, seed + 8, false);
    wcBlob(c, 855 + mx, 995, 126, 98, pal[3], 0.82, seed + 9);
    wcBlob(c, 800 + mx, 955, 86, 68, '#7ea87b', 0.65, seed + 10);
  } else if (world === 'old_city' || world === 'library_study') {
    for (let i = 0; i < 4; i++) {
      const bx = 70 + i * 240 + mx * 0.65;
      const bh = 380 + (i % 2) * 140;
      const pts = [[bx, 1460 - bh], [bx + 195, 1460 - bh], [bx + 195, 1460], [bx, 1460]];
      wcWash(c, pts, world === 'library_study' ? '#7a5234' : '#c9ab8f', 0.78, seed + 10 + i);
      wcInk(c, pts, '#2a211c', 3.5, seed + 10 + i);
    }
  } else if (world === 'moon_forest') {
    for (let i = 0; i < 4; i++) {
      const tx = 130 + i * 270 + mx * 0.6;
      wcInk(c, [[tx, 1470], [tx + 8, 920]], '#1f2937', 26, seed + 15 + i, false);
      wcBlob(c, tx + 6, 920, 96, 118, '#1e3a4c', 0.78, seed + 25 + i);
    }
  }

  // Painted ground wash
  wcWash(c, [[-80, 1450], [360, 1425], [760, 1462], [1160, 1435], [1160, 1960], [-80, 1960]], pal[4], 0.82, seed + 30);
  wcInk(c, [[-60, 1450], [360, 1428], [760, 1458], [1140, 1438]], '#2a211c', 3.5, seed + 31, false);

  // Subtle floating dust/ink motes
  c.save();
  for (let i = 0; i < 14; i++) {
    const px = (hash(seed + i * 17) * W + Math.sin(t * 0.7 + i) * 32 + W) % W;
    const py = (hash(seed + i * 23) * H * 0.78 - t * 18 + H) % (H * 0.78);
    c.fillStyle = world === 'moon_forest' ? 'rgba(254,240,138,0.45)' : 'rgba(255,250,235,0.52)';
    c.beginPath(); c.arc(px, py, 3 + (i % 3) * 2, 0, TAU); c.fill();
  }
  c.restore();
}

function drawWcActor(c, outfit, opts = {}) {
  const { x = 540, y = 1490, scale = 1, t = 0, pose = 'stand', facing = 1, seed = 1 } = opts;
  const isCry = pose === 'cry';
  const isHug = pose === 'hug';
  const isWalk = pose === 'walk';
  const stride = isWalk ? Math.sin(t * 6.5) * 42 : 0;
  const bob = isWalk ? -Math.abs(Math.sin(t * 6.5)) * 16
    : pose === 'celebrate' ? -Math.abs(Math.sin(t * 5 + seed)) * 20
      : isCry ? Math.sin(t * 14 + seed) * 5 + 8
        : Math.sin(t * 2 + seed) * 5;
  const ink = '#2a211c';

  c.save();
  c.translate(x, y + bob);
  c.scale(scale * (facing < 0 ? -1 : 1) * 1.15, scale * 1.15);
  if (isHug) c.rotate(0.11);

  // Watercolor contact shadow puddle
  wcBlob(c, 0, -bob + 6, 86, 18, '#3b2e26', 0.26, seed + 1);

  // Legs
  wcInk(c, [[-26, -118], [-32 - stride, -10]], ink, 22, seed + 2, false);
  wcInk(c, [[26, -118], [32 + stride, -10]], ink, 22, seed + 3, false);
  wcInk(c, [[-26, -118], [-32 - stride, -10]], outfit.pants, 15, seed + 2, false);
  wcInk(c, [[26, -118], [32 + stride, -10]], outfit.pants, 15, seed + 3, false);

  // Flowing painted tunic/coat
  const bodyPts = [[-56, -264], [56, -264], [88, -86], [-88, -86]];
  wcWash(c, bodyPts, outfit.top, 0.90, seed + 4);
  wcInk(c, bodyPts, ink, 4.5, seed + 4);
  // Scarf/trim sash
  wcWash(c, [[-50, -264], [50, -264], [38, -228], [-38, -228]], outfit.accent, 0.85, seed + 5);

  // Expressive inked arms
  const lHand = isHug ? [112, -214 + Math.sin(t * 3) * 8]
    : isCry ? [-34, -330 + Math.sin(t * 10) * 8]
      : pose === 'celebrate' || pose === 'shock' ? [-118, -320 + Math.sin(t * 6) * 12]
        : [-92 - stride * 0.5, -148];
  const rHand = isHug ? [136, -196 + Math.sin(t * 3) * 8]
    : isCry ? [38, -330 - Math.sin(t * 10) * 8]
      : pose === 'wave' || pose === 'celebrate' || pose === 'shock' ? [120, -324 + Math.sin(t * 7) * 16]
        : pose === 'point' ? [138, -242]
          : pose === 'think' ? [44, -310]
            : [92 + stride * 0.5, -148];
  wcInk(c, [[-52, -238], lHand], ink, 20, seed + 6, false);
  wcInk(c, [[-52, -238], lHand], outfit.top, 13, seed + 6, false);
  wcInk(c, [[52, -238], rHand], ink, 20, seed + 7, false);
  wcInk(c, [[52, -238], rHand], outfit.top, 13, seed + 7, false);
  wcBlob(c, lHand[0], lHand[1], 14, 14, outfit.skin, 0.92, seed + 8);
  wcBlob(c, rHand[0], rHand[1], 14, 14, outfit.skin, 0.92, seed + 9);

  // Head
  c.save();
  c.translate(0, -342);
  c.rotate(isCry ? 0.08 + Math.sin(t * 10) * 0.03 : Math.sin(t * 1.6 + seed) * 0.03);
  if (outfit.hat === 'hijab') wcBlob(c, 0, -4, 96, 102, outfit.hair, 0.9, seed + 10);
  else wcBlob(c, 0, -14, 88, 86, outfit.hair, 0.9, seed + 10);
  wcBlob(c, 2, 8, 72, 76, outfit.skin, 0.95, seed + 11);
  c.strokeStyle = ink; c.lineWidth = 4;
  c.beginPath(); c.ellipse(2, 8, 72, 76, 0, 0, TAU); c.stroke();

  if (outfit.hat === 'pagri') {
    wcBlob(c, 0, -64, 86, 40, '#f4efe2', 0.95, seed + 12);
    wcInk(c, [[-76, -54], [0, -96], [76, -54]], ink, 3.5, seed + 12, false);
  } else if (outfit.hat === 'bun') {
    wcBlob(c, -60, -68, 28, 28, outfit.hair, 0.92, seed + 12);
  } else if (outfit.hat === 'beret') {
    wcBlob(c, -10, -70, 82, 26, '#8b2d3b', 0.92, seed + 12);
  } else if (outfit.hat === 'cap') {
    wcBlob(c, 0, -56, 76, 26, outfit.top, 0.92, seed + 12);
    wcInk(c, [[-76, -42], [94, -42]], ink, 7, seed + 13, false);
  }

  // Inked eyes, blush & bleeding watercolor tears
  const blink = (t + seed * 0.4) % 3.6 > 3.44;
  for (const d of [-1, 1]) {
    c.fillStyle = ink;
    c.beginPath(); c.ellipse(d * 26 + 2, 0, 7, blink ? 2 : 10, 0, 0, TAU); c.fill();
    wcBlob(c, d * 42 + 2, 26, 14, 9, isHug ? '#e11d48' : '#d97772', isHug ? 0.48 : 0.3, seed + 14);
    if (isCry) {
      c.strokeStyle = 'rgba(56,189,248,0.65)'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(d * 26 + 2, 14); c.lineTo(d * 26 + 4, 58); c.stroke();
      for (let di = 0; di < 2; di++) {
        const dp = (t * 2.0 + di * 0.5) % 1;
        wcBlob(c, d * 26 + 4, 22 + dp * 52, 6, 10, '#38bdf8', 0.85 * (1 - dp * 0.6), seed + 15 + di);
      }
    }
  }
  c.strokeStyle = ink; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath();
  if (isCry) c.ellipse(2, 46, 16, 10 + Math.sin(t * 14) * 3, 0, 0, TAU);
  else if (pose === 'shock') c.ellipse(2, 46, 12, 15, 0, 0, TAU);
  else c.arc(2, 38, 16, 0.2, Math.PI - 0.2);
  c.stroke();
  c.restore();
  c.restore();
}

// =========================================================================
// 3. STORY PROP BADGE (Crafted Paper / Watercolor style)
// =========================================================================
function drawCraftProp(c, prop, styleId, t, groundY) {
  if (!prop) return;
  const px = 835, py = groundY - 210 + Math.sin(t * 2.2) * 8;
  const icons = {
    pot: '🏺', book: '📖', lantern: '🏮', money: '💰', tea: '☕', heart: '❤️',
    gift: '🎁', trophy: '🏆', clock: '⏰', key: '🔑', tree: '🌳', car: '🚗',
    phone: '📱', hammer: '🔨',
  };
  const label = icons[prop] || '';
  if (!label) return;
  c.save();
  if (styleId === 'paper_cut') {
    paperDisc(c, px, py, 68, 68, '#fbf4e4', 10);
    paperDisc(c, px, py, 56, 56, '#fde68a', 0);
  } else {
    wcBlob(c, px, py, 74, 74, '#f5efe2', 0.88, 99);
    c.strokeStyle = '#2a211c'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(px, py, 66, 0, TAU); c.stroke();
  }
  c.font = '68px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, px, py + 4);
  c.restore();
}

function pickCraftRoleOutfit(outfits, role, fallbackSeed) {
  if (!Array.isArray(outfits) || !outfits.length) return outfits?.[0];
  const r = String(role || '').toLowerCase();
  const findBy = (re) => outfits.find((o) => re.test(String(o?.id || '')));
  if (r === 'doctor' || r === 'nurse') return findBy(/slate_doctor|doctor/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'farmer' || r === 'fisherman') return findBy(/mustard_farmer|olive_traveler|ochre_traveler/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'teacher' || r === 'imam' || r === 'old_man') return findBy(/emerald_elder|elder_white|sage_scholar|teal_scholar/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'grandma') return findBy(/elder_white|emerald_elder|plum_sari|rose_hijab|teal_hijab/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'woman') return findBy(/rose_hijab|teal_hijab|plum_sari|terracotta_sari|rose_story/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'girl') return findBy(/coral_girl|rose_story|teal_hijab|plum_sari/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'kid') return findBy(/amber_kid|sky_student|teal_scholar/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'driver' || r === 'worker') return findBy(/cobalt_worker|ochre_traveler|olive_traveler/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'boss' || r === 'lawyer' || r === 'judge' || r === 'groom') return findBy(/indigo_kurta|vermilion|teal_scholar|sage_scholar/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'police') return findBy(/cobalt_worker|indigo_kurta|sage_scholar/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'artist' || r === 'reporter') return findBy(/indigo_artist|plum_poet|ochre_traveler/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'scientist') return findBy(/teal_scholar|sage_scholar|slate_doctor/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'monarch') return findBy(/plum_sari|vermilion|plum_poet|terracotta_sari/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'chef' || r === 'villain') return findBy(/vermilion|cobalt_worker|indigo_artist|plum_poet/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  return outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
}

// =========================================================================
// 4. PUBLIC ENTRY — renderCraftFrame()
// =========================================================================
export function renderCraftFrame(ctx, opts = {}) {
  const {
    t = 0,
    sceneIndex = 0,
    scene = null,
    sceneStart = 0,
    sceneEnd = 4,
    styleId = 'paper_cut',
    seed = 101,
    title = '',
    showCaption = true,
    captionWords = [],
    font = FONT_FALLBACK,
    customBg = null,
    talk = 0,
    dvSceneName = '',
    roleHint = '',
  } = opts;

  const isPaper = styleId === 'paper_cut';
  const dur = Math.max(0.4, sceneEnd - sceneStart);
  const u = clamp((t - sceneStart) / dur, 0, 1);
  const narr = scene?.narration || '';
  const isTwist = Boolean(scene?.isTwist);
  const isHug = Boolean(scene?.isHug || /hug|embrace|hold\s+tight|comfort|জড়ি|জড়ি|আলিঙ্গন|বুকে\s*টেনে|কোলে/i.test(narr));
  const isCry = Boolean(scene?.isCry || /cry|cried|crying|tear|sob|weep|কাঁদ|কান্না|অশ্রু|চোখের\s*জল|চোখ\s*ভিজে/i.test(narr));
  const actors = Array.isArray(scene?.actors) && scene.actors.length ? scene.actors : [{ x: 0.5, facing: 1, mode: 'stand' }];
  const renderActors = isHug && actors.length < 2 ? [actors[0], { ...actors[0], x: 0.6, facing: -1 }] : actors;
  const groundY = 1495;
  const cfx = typeof window !== 'undefined' ? window.CINEMATIC_FX : null;
  const rig = cfx && cfx.computeCameraRig
    ? cfx.computeCameraRig({
        t, sceneStart, sceneEnd, sceneIndex,
        isMultiActor: renderActors.length >= 2,
        isEmotional: isCry || isHug || isTwist,
        shotType: scene?.shot || '',
        sceneChanged: sceneIndex > 0,
        focusX: W * clamp(renderActors[0]?.x ?? 0.5, 0.24, 0.76),
      })
    : { camX: Math.sin(t * 0.45 + sceneIndex) * 28, camY: 0, camZoom: lerp(1.0, 1.055, u) };
  const camX = rig.camX;
  const camZoom = rig.camZoom;
  const isNightScene = /night|rooftop_night|moon|midnight|রাত|চাঁদ/i.test(dvSceneName + ' ' + narr);
  const isRainScene = /rain|storm|rainy_street|বৃষ্টি|ঝড়|ঝড়/i.test(dvSceneName + ' ' + narr);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-W / 2 - camX * 0.25, -H / 2 - (rig.camY || 0) * 0.4);

  if (!drawCustomBgCover(ctx, customBg, camX, rig.camY || 0, 1.0, styleId)) {
    const usedRich = typeof window !== 'undefined' && typeof window.DRAW_STYLE_MATCHED_SCENE === 'function'
      && window.DRAW_STYLE_MATCHED_SCENE(ctx, dvSceneName, styleId, t, W, H);
    if (!usedRich) {
      if (isPaper) {
        drawPaperWorld(ctx, mapPaperWorld(narr, seed, sceneIndex), seed + sceneIndex * 17, t, camX);
      } else {
        drawWcWorld(ctx, mapWcWorld(narr, seed, sceneIndex), seed + sceneIndex * 17, t, camX);
      }
    }
  }

  // Atmospheric depth haze separating background from foreground actors
  if (cfx && cfx.drawAtmosphericHaze) {
    cfx.drawAtmosphericHaze(ctx, { W, H, sceneName: dvSceneName, isNight: isNightScene, isRain: isRainScene, groundY, styleId });
  }
  // Volumetric sunbeams / night bloom / rim halo STRICTLY BEHIND actors so faces & eyes stay crisp!
  if (cfx && cfx.drawVolumetricLighting) {
    const backRim = renderActors.map((ac) => ({ px: W * clamp(ac.x ?? 0.5, 0.24, 0.76), py: groundY }));
    cfx.drawVolumetricLighting(ctx, {
      W, H, t, groundY,
      sceneName: dvSceneName,
      narration: narr,
      isNight: isNightScene,
      isRain: isRainScene,
      isOutdoor: !/courtroom|madrasa|bank_atm|classroom/i.test(dvSceneName),
      actors: backRim,
    });
  }

  if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
    window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'back', narration: narr, setting: scene?.setting || '', dvSceneName, styleId, t, W, H, groundY, seed, actors: renderActors });
  }
  // Story prop cutout / watercolor medallion
  drawCraftProp(ctx, scene?.prop || detectProp(narr), styleId, t, groundY);

  // Actors (with smooth envAt-driven 4-shape viseme lip-sync & eyebrow lift on Paper-Cut)
  const rimActors = [];
  renderActors.forEach((ac, ai) => {
    const aSeed = seed + ai * 97 + 11;
    const pose = isHug ? 'hug' : (isCry && ai === 0 ? 'cry' : detectPose(narr, isTwist, ac.mode, ai));
    const walkShift = !isHug && pose === 'walk' ? lerp(-80, 80, u) : 0;
    const ax = isHug ? (ai === 0 ? 540 - 92 : 540 + 92) : (W * clamp(ac.x ?? 0.5, 0.24, 0.76) + walkShift);
    const facing = isHug ? (ai === 0 ? 1 : -1) : (ac.facing || (renderActors.length > 1 ? (ai === 0 ? 1 : -1) : 1));
    const actorTalk = ai === 0 ? clamp(Number(talk) || 0, 0, 1) : 0;
    const talkBounce = actorTalk > 0.08 ? Math.abs(Math.sin(t * 14)) * actorTalk * 4.5 : 0;
    const scale = (scene?.shot === 'closeup' ? 1.08 : scene?.shot === 'wide' ? 0.85 : 0.98) * (ac.depth || 1) * (actorTalk > 0.12 ? 1 + actorTalk * 0.012 : 1);
    const actorRole = ai === 0 ? roleHint : '';
    rimActors.push({ px: ax, py: groundY });

    if (isPaper) {
      const outfit = actorRole ? pickCraftRoleOutfit(PAPER_OUTFITS, actorRole, seed + ai * 113 + 7) : PAPER_OUTFITS[Math.floor(rng(seed + ai * 113 + 7)() * PAPER_OUTFITS.length)];
      drawPaperActor(ctx, outfit, { x: ax, y: groundY - talkBounce, scale, t, pose, facing, seed: aSeed, talk: actorTalk });
    } else {
      const outfit = actorRole ? pickCraftRoleOutfit(WC_OUTFITS, actorRole, seed + ai * 107 + 5) : WC_OUTFITS[Math.floor(rng(seed + ai * 107 + 5)() * WC_OUTFITS.length)];
      drawWcActor(ctx, outfit, { x: ax, y: groundY - talkBounce, scale, t, pose, facing, seed: aSeed });
    }
  });

  if (isHug) drawFloatingHearts(ctx, 540, groundY - 460, t);
  if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
    window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'front', narration: narr, setting: scene?.setting || '', dvSceneName, styleId, t, W, H, groundY, seed, actors: renderActors });
  }
  ctx.restore();

  // Texture overlay (cached grain canvas)
  ctx.drawImage(isPaper ? getPaperGrain() : getWcGrain(), 0, 0);

  // Top title badge
  if (title) {
    ctx.save();
    ctx.fillStyle = isPaper ? 'rgba(30,18,40,0.82)' : 'rgba(245,239,226,0.92)';
    ctx.strokeStyle = isPaper ? '#f7cb52' : '#2a211c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(120, 128, 840, 96, 20);
    ctx.fill(); ctx.stroke();
    ctx.font = `700 44px ${font}`;
    ctx.fillStyle = isPaper ? '#fef3c7' : '#2a211c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(title).slice(0, 32), 540, 176);
    ctx.restore();
  }

  // Crisp viral karaoke captions strictly in bottom safe zone (y = 1605)
  if (showCaption && Array.isArray(captionWords) && captionWords.length) {
    const curIdx = captionWords.findIndex((w) => t >= w.t0 && t < w.t1);
    const startIdx = Math.max(0, (curIdx >= 0 ? curIdx : 0) - 1);
    const chunk = captionWords.slice(startIdx, startIdx + 3);
    if (cfx && cfx.drawKaraokeCaptionBar) {
      cfx.drawKaraokeCaptionBar(ctx, {
        t,
        rows: [chunk],
        W, H,
        yc: 1608,
        size: 66,
        gap: 20,
        lh: 82,
        font,
        alpha: 1,
        styleId,
      });
    } else {
      ctx.save();
      ctx.font = `800 72px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = isPaper ? '#1e1228' : '#2a211c';
      const text = chunk.map((w) => w.w).join(' ');
      ctx.strokeText(text, 540, 1610);
      ctx.fillStyle = curIdx >= 0 ? '#fde047' : '#ffffff';
      ctx.fillText(text, 540, 1610);
      ctx.restore();
    }
  }

  ctx.restore();
}
