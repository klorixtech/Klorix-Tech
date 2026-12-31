// KLORIX Reels Maker — Commercial Multi-Style Character, World, Prop & FX Engine
// Provides 3 deeply detailed, fully-animated engines alongside:
//   - 'default' (studio2d.js classic flat vector)
//   - 'magical_cartoon' (Appendix toon.js Bean-Head painted worlds)
// Distinct upgraded styles:
//   1. 'stick_toon'   — 22 viral outfits, 14 2.5D worlds, 18 story props & dynamic FX
//   2. 'chibi_neon'   — 14 sparkling anime chibi outfits, 10 glowing worlds, 18 props & FX
//   3. 'noir_mystery' — 14 tailored comic noir silhouettes, dual-arm acting, 11 moody worlds, 18 props & cinematic FX

const W = 1080;
const H = 1920;
const DARK_INK = '#20151b';
const FONT_FALLBACK = "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif";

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
// 1. STICK-TOON VIRAL STYLE (22 outfits, glossy bean body, stick limbs)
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
  { id: 'farmer_green', body: '#16a34a', overalls: '#1e3a8a', patch: true, hat: 'straw_hat', face: 'happy' },
  { id: 'scholar_navy', body: '#1e3a5f', scarf: '#f59e0b', tie: '#fbbf24', shirtWhite: true, hat: 'hair_glasses', face: 'calm' },
  { id: 'gamer_cyan', body: '#0891b2', hoodie: true, accent: '#22d3ee', hat: 'headset', face: 'happy_grin' },
  { id: 'wizard_plum', body: '#581c87', scarf: '#fde047', belt: '#d97706', hat: 'wizard_hat', face: 'smug' },
  { id: 'artist_beret', body: '#be123c', scarf: '#fde047', belt: '#1f2937', hat: 'beret', face: 'happy' },
  { id: 'pilot_navy', body: '#0f172a', shirtWhite: true, tie: '#f59e0b', badge: true, hat: 'police_hat', face: 'focused' },
  { id: 'scientist_green', body: '#f0fdf4', tie: '#16a34a', buttons2: true, hat: 'hair_glasses', face: 'smug' },
  { id: 'athlete_red', body: '#dc2626', scarf: '#f8fafc', belt: '#111827', hat: 'headband_brown', face: 'happy_grin' },
  { id: 'builder_vest', body: '#f97316', suspenders: '#fef08a', belt: '#334155', hat: 'helmet', face: 'focused' },
  { id: 'monarch_gold', body: '#b45309', scarf: '#7f1d1d', belt: '#fde047', buttons2: true, hat: 'crown', face: 'smug' },
];

export const STICK_SETTINGS = [
  'prison_cell',
  'mine_tunnel',
  'road_farm',
  'castle_yard',
  'theme_park',
  'city_street',
  'lab_room',
  'village_hut',
  'market_bazaar',
  'office_room',
  'forest_camp',
  'beach_river',
  'school_class',
  'hospital_room',
];

export const CHIBI_SETTINGS = [
  'cyber_city',
  'sakura_park',
  'neon_room',
  'starry_rooftop',
  'magic_forest',
  'school_yard',
  'future_lab',
  'moon_beach',
  'sunset_cafe',
  'cloud_castle',
];

export const NOIR_SETTINGS = [
  'rain_alley',
  'office_blinds',
  'fog_bridge',
  'mist_forest',
  'mansion_hall',
  'mine_station',
  'prison_bars',
  'rooftop_moon',
  'clock_tower',
  'library_noir',
  'harbor_dock',
];

export function mapStorySettingToStyleSetting(setting, narration, styleId, seed, idx) {
  const narr = String(narration || '').toLowerCase();
  const st = String(setting || '').toLowerCase();
  const r = rng((Number(seed) || 101) + idx * 73 + 5);

  if (styleId === 'stick_toon') {
    if (/hospital|doctor|clinic|medicine|হাসপাতাল|ডাক্তার|ওষুধ/.test(narr)) return 'hospital_room';
    if (/school|class|study|book|teacher|exam|স্কুল|ক্লাস|বই|শিক্ষক|পড়া/.test(narr)) return 'school_class';
    if (/jail|prison|cell|police|paint|জেল|পুলিশ|কারাগার/.test(narr)) return 'prison_cell';
    if (/mine|tunnel|cave|dig|খনি|গুহা/.test(narr)) return 'mine_tunnel';
    if (/castle|king|queen|palace|guard|রাজা|দুর্গ|প্রাসাদ/.test(narr) || st === 'palace') return 'castle_yard';
    if (/park|ride|roller|fun|মেলা|পার্ক/.test(narr)) return 'theme_park';
    if (/market|shop|store|buy|sell|money|বাজার|দোকান|টাকা/.test(narr)) return 'market_bazaar';
    if (/office|boss|job|work|desk|laptop|অফিস|চাকরি|বস/.test(narr)) return 'office_room';
    if (/lab|science|tech|robot|ai|brain|ল্যাব|বিজ্ঞান/.test(narr) || st === 'lab') return 'lab_room';
    if (/forest|jungle|woods|tree|camp|বন|জঙ্গল|গাছ/.test(narr) || st === 'forest') return 'forest_camp';
    if (/river|sea|ocean|boat|beach|water|fish|নদী|সাগর|নৌকা|পানি/.test(narr) || st === 'ship') return 'beach_river';
    if (/city|street|road|car|bus|drive|শহর|রাস্তা|গাড়ি/.test(narr) || st === 'city') return 'city_street';
    if (/village|home|hut|house|farm|গ্রাম|বাড়ি|ঘর/.test(narr) || st === 'village') return 'village_hut';
    if (st === 'night_sky') return 'mine_tunnel';
    if (st === 'desert') return 'road_farm';
    return STICK_SETTINGS[Math.floor(r() * STICK_SETTINGS.length)];
  }

  if (styleId === 'chibi_neon') {
    if (/cafe|tea|coffee|shop|restaurant|চা|কফি|ক্যাফে|রেস্তোরাঁ/.test(narr)) return 'sunset_cafe';
    if (/castle|king|queen|sky|dream|heaven|মেঘ|প্রাসাদ|স্বপ্ন|রাজা/.test(narr) || st === 'palace') return 'cloud_castle';
    if (/school|class|study|book|teacher|স্কুল|বই|শিক্ষক/.test(narr)) return 'school_yard';
    if (/room|home|bed|house|office|desk|laptop|ঘর|বাড়ি|অফিস|রুম/.test(narr)) return 'neon_room';
    if (/lab|science|robot|tech|ai|বিজ্ঞান|ল্যাব/.test(narr) || st === 'lab') return 'future_lab';
    if (/forest|jungle|tree|magic|বন|জঙ্গল|গাছ/.test(narr) || st === 'forest') return 'magic_forest';
    if (/river|sea|ocean|beach|water|নদী|সাগর|নৌকা/.test(narr) || st === 'ship') return 'moon_beach';
    if (/night|moon|star|dream|sky|রাত|চাঁদ|তারা|স্বপ্ন/.test(narr) || st === 'night_sky') return 'starry_rooftop';
    if (/city|street|market|shop|শহর|রাস্তা|বাজার/.test(narr) || st === 'city') return 'cyber_city';
    if (/park|garden|village|flower|গ্রাম|পার্ক|ফুল/.test(narr) || st === 'village') return 'sakura_park';
    return CHIBI_SETTINGS[Math.floor(r() * CHIBI_SETTINGS.length)];
  }

  // noir_mystery (11 rich worlds)
  if (/clock|time|midnight|hour|সময়|ঘড়ি|মধ্যরাত/.test(narr)) return 'clock_tower';
  if (/book|library|study|secret|read|history|বই|লাইব্রেরি|ইতিহাস|রহস্য/.test(narr)) return 'library_noir';
  if (/harbor|ship|port|sea|dock|boat|বন্দর|জাহাজ|নৌকা|সাগর/.test(narr) || st === 'ship') return 'harbor_dock';
  if (/jail|prison|cell|police|জেল|পুলিশ|কারাগার/.test(narr)) return 'prison_bars';
  if (/office|boss|desk|clue|letter|file|অফিস|চিঠি|ফাইল/.test(narr) || st === 'lab') return 'office_blinds';
  if (/forest|woods|tree|বন|জঙ্গল|গাছ/.test(narr) || st === 'forest') return 'mist_forest';
  if (/river|bridge|water|নদী|সেতু|পানি/.test(narr)) return 'fog_bridge';
  if (/palace|king|house|home|mansion|প্রাসাদ|রাজা|বাড়ি/.test(narr) || st === 'palace') return 'mansion_hall';
  if (/mine|tunnel|train|station|খনি|গুহা|ট্রেন/.test(narr)) return 'mine_station';
  if (/night|moon|star|sky|রাত|চাঁদ|তারা/.test(narr) || st === 'night_sky') return 'rooftop_moon';
  if (/city|street|road|market|car|শহর|রাস্তা|বাজার|গাড়ি/.test(narr) || st === 'city') return 'rain_alley';
  return NOIR_SETTINGS[Math.floor(r() * NOIR_SETTINGS.length)];
}

export function normalizeStyledPose(mode, armR, isTwist, setting, actorIdx, narration) {
  const narr = String(narration || '').toLowerCase();
  if (/hug|embrace|hold\s+tight|comfort|জড়ি|জড়ি|আলিঙ্গন|বুকে\s*টেনে|কোলে/.test(narr)) return 'hug';
  if (/cry|cried|crying|tear|sob|weep|কাঁদ|কান্না|অশ্রু|চোখের\s*জল|চোখ\s*ভিজে/.test(narr)) return 'cry';
  if (isTwist && actorIdx === 0) return 'shock';
  if (/paint|রঙ/.test(narr) || (setting === 'prison_cell' && actorIdx === 0)) return 'paint';
  if (/drive|car|গাড়ি|গাড়ি/.test(narr)) return 'drive';
  if (/dig|mine|খুঁড়|খুঁড়|খনি/.test(narr) || (setting === 'mine_tunnel' && actorIdx === 0)) return 'dig';
  if (mode === 'hammer' || /hammer|হাতুড়ি|হাতুড়ি|ভাঙ/.test(narr)) return 'hammer';
  if (mode === 'walk' || /walk|run|stroll|হাঁট|হেঁটে|দৌড়|দৌড়/.test(narr)) return 'walk';
  if (mode === 'sit' || /sit|বস/.test(narr)) return 'sit';
  if (/win|celebrate|joy|জয়|জয়|খুশি|সফল/.test(narr) || armR === 'up') return 'celebrate';
  if (/sad|hurt|lonely|দুঃখ|কষ্ট|একা/.test(narr)) return 'sad';
  if (/think|why|how|ভাব|কেন|চিন্তা|রহস্য/.test(narr) || armR === 'chin' || armR === 'temple') return 'think';
  if (/look|see|show|point|search|clue|দেখ|বল|শোন|খোঁজ/.test(narr) || armR === 'point') return 'point';
  if (setting === 'theme_park' && actorIdx === 0) return 'wave';
  return actorIdx === 0 ? 'wave' : 'stand';
}

export function normalizeStyledExpr(expr, isTwist, styleId) {
  if (expr === 'crying' || expr === 'cry') return 'crying';
  if (isTwist || expr === 'shock') return 'shock';
  if (expr === 'laugh' || expr === 'grin') return styleId === 'stick_toon' ? 'happy_grin' : 'laugh';
  if (expr === 'sad' || expr === 'worried' || expr === 'nervous') return 'worried';
  if (expr === 'stubborn' || expr === 'strain' || expr === 'stern') return styleId === 'stick_toon' ? 'serious' : 'angry';
  if (expr === 'squint' || expr === 'mock' || expr === 'lick') return 'smug';
  if (expr === 'calm' || expr === 'soft' || expr === 'relief' || expr === 'relief_open') return 'calm';
  if (expr === 'smile' || expr === 'smile_closed') return 'happy';
  return styleId === 'stick_toon' ? 'smug' : styleId === 'noir_mystery' ? 'focused' : 'happy';
}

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
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(hx - 14, hy - 14, hr * 0.78, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
    if (hat === 'hair_glasses') {
      ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7;
      ctx.strokeRect(hx - 54, hy - 18, 44, 30);
      ctx.strokeRect(hx + 10, hy - 18, 44, 30);
      ctx.beginPath(); ctx.moveTo(hx - 10, hy - 4); ctx.lineTo(hx + 10, hy - 4); ctx.stroke();
    }
  } else if (hat === 'cap_red' || hat === 'cap_white_red') {
    ctx.fillStyle = '#5c3c2e';
    ctx.beginPath(); ctx.arc(hx, hy - 12, hr + 2, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hat === 'cap_red' ? '#d93c34' : '#f8fafc';
    ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.62, hr * 0.92, hr * 0.52, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.roundRect(hx - hr * 0.98, hy - hr * 0.66, hr * 1.96, 22, 11); ctx.fill(); ctx.stroke();
  } else if (hat === 'helmet') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(hx, hy - hr * 0.56, hr * 0.98, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(hx - hr * 1.1, hy - hr * 0.62, hr * 2.2, 22, 10); ctx.fill(); ctx.stroke();
  } else if (hat === 'beret') {
    ctx.fillStyle = '#9f1239';
    ctx.beginPath(); ctx.ellipse(hx - 10, hy - hr * 0.88, hr * 1.05, 42, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#881337'; ctx.beginPath(); ctx.arc(hx - 12, hy - hr * 1.24, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (hat === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(hx - 68, hy - hr * 0.72); ctx.lineTo(hx - 82, hy - hr * 1.38); ctx.lineTo(hx - 28, hy - hr * 1.05);
    ctx.lineTo(hx, hy - hr * 1.52); ctx.lineTo(hx + 28, hy - hr * 1.05); ctx.lineTo(hx + 82, hy - hr * 1.38);
    ctx.lineTo(hx + 68, hy - hr * 0.72); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(hx, hy - hr * 0.96, 12, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'police_hat') {
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath(); ctx.moveTo(hx - hr * 0.95, hy - hr * 0.56); ctx.lineTo(hx - hr * 0.8, hy - hr * 1.15);
    ctx.quadraticCurveTo(hx, hy - hr * 1.32, hx + hr * 0.8, hy - hr * 1.15); ctx.lineTo(hx + hr * 0.95, hy - hr * 0.56);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(hx - 8, hy - hr * 0.55, hr * 1.05, 18, -0.04, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(hx, hy - hr * 0.88, 16, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
  } else if (hat === 'miner_hat' || hat === 'explorer_hat' || hat === 'straw_hat') {
    ctx.fillStyle = hat === 'straw_hat' ? '#eab308' : '#6b4f35';
    ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.62, hr * (hat === 'straw_hat' ? 1.58 : 1.48), 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hat === 'straw_hat' ? '#facc15' : '#826142';
    ctx.beginPath(); ctx.moveTo(hx - hr * 0.78, hy - hr * 0.62);
    ctx.quadraticCurveTo(hx - hr * 0.62, hy - hr * 1.32, hx, hy - hr * 1.32);
    ctx.quadraticCurveTo(hx + hr * 0.62, hy - hr * 1.32, hx + hr * 0.78, hy - hr * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (hat === 'straw_hat') {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(hx - hr * 0.72, hy - hr * 0.82, hr * 1.44, 18);
    } else if (hat === 'miner_hat') {
      ctx.fillStyle = '#3f2e1f'; ctx.beginPath(); ctx.roundRect(hx - 28, hy - hr * 1.05, 56, 40, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(hx, hy - hr * 0.86, 16, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
    }
  } else if (hat === 'wizard_hat') {
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.64, hr * 1.4, 24, -0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - hr * 0.78, hy - hr * 0.64); ctx.quadraticCurveTo(hx - 15, hy - hr * 1.9, hx + 48, hy - hr * 1.75);
    ctx.lineTo(hx + hr * 0.78, hy - hr * 0.64); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(hx - 6, hy - hr * 1.05, 14, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'headset') {
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(hx, hy - 14, hr + 4, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(hx, hy - 8, hr + 14, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.fillStyle = '#22d3ee'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(hx - hr - 24, hy - 34, 34, 72, 14); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(hx + hr - 10, hy - 34, 34, 72, 14); ctx.fill(); ctx.stroke();
  } else if (hat === 'headband_brown') {
    ctx.fillStyle = '#4f3526'; ctx.beginPath(); ctx.arc(hx, hy - 12, hr + 4, Math.PI * 0.96, Math.PI * 2.04); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e5e7eb'; ctx.beginPath(); ctx.roundRect(hx - hr * 0.92, hy - hr * 0.72, hr * 1.84, 18, 6); ctx.fill(); ctx.stroke();
  } else if (hat === 'chef_hat') {
    ctx.fillStyle = '#ffffff';
    for (const [ox, oy, r] of [[-46, -hr * 1.02, 42], [46, -hr * 1.02, 42], [0, -hr * 1.18, 52]]) {
      ctx.beginPath(); ctx.arc(hx + ox, hy + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillRect(hx - hr * 0.7, hy - hr * 0.9, hr * 1.4, 42); ctx.strokeRect(hx - hr * 0.7, hy - hr * 0.9, hr * 1.4, 42);
  } else if (hat === 'hair_spiky') {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.moveTo(hx - hr, hy - 10); ctx.lineTo(hx - hr * 0.82, hy - hr * 1.18);
    ctx.lineTo(hx - hr * 0.35, hy - hr * 0.95); ctx.lineTo(hx, hy - hr * 1.38); ctx.lineTo(hx + hr * 0.38, hy - hr * 0.92);
    ctx.lineTo(hx + hr * 0.85, hy - hr * 1.2); ctx.lineTo(hx + hr, hy - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (hat === 'hair_slick') {
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath(); ctx.arc(hx, hy - 8, hr + 2, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(hx + 20, hy - hr * 0.45, hx - hr, hy - 8); ctx.fill(); ctx.stroke();
  } else if (hat === 'astro_ring') {
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(hx, hy, hr + 22, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(186,230,253,0.45)'; ctx.fillStyle = 'rgba(186,230,253,0.16)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(hx, hy, hr + 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawStickFace(ctx, expr, hx, hy, blink, moustache, t) {
  ctx.save();
  ctx.strokeStyle = DARK_INK; ctx.fillStyle = DARK_INK;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ey = hy - 8, exOff = 36, mouthY = hy + 38;

  if (blink) {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hx - exOff - 14, ey); ctx.lineTo(hx - exOff + 14, ey);
    ctx.moveTo(hx + exOff - 14, ey); ctx.lineTo(hx + exOff + 14, ey);
    ctx.stroke();
  } else if (expr === 'smug' || expr === 'focused' || expr === 'serious') {
    for (const s of [-1, 1]) {
      const ex = hx + s * exOff;
      ctx.beginPath(); ctx.ellipse(ex, ey + 4, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 20, ey - 14, 40, 14);
      ctx.fillStyle = DARK_INK; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(ex - 22, ey - 2); ctx.lineTo(ex + 22, ey - 2); ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hx - exOff - 22, ey - (expr === 'serious' ? 20 : 28));
    ctx.lineTo(hx - exOff + 20, ey - (expr === 'serious' ? 12 : 18));
    ctx.moveTo(hx + exOff - 20, ey - (expr === 'serious' ? 12 : 22));
    ctx.lineTo(hx + exOff + 22, ey - (expr === 'smug' ? 32 : 24));
    ctx.stroke();
  } else if (expr === 'shock') {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * exOff, ey, 14, 0, Math.PI * 2); ctx.fill(); }
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(hx - exOff, ey - 26, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + exOff, ey - 26, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + s * exOff, ey, 13, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx + s * exOff - 4, ey - 6, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = DARK_INK;
    }
    ctx.lineWidth = 7;
    if (expr === 'sad' || expr === 'worried' || expr === 'crying') {
      ctx.beginPath(); ctx.moveTo(hx - exOff - 18, ey - 22); ctx.lineTo(hx - exOff + 18, ey - 32);
      ctx.moveTo(hx + exOff - 18, ey - 32); ctx.lineTo(hx + exOff + 18, ey - 22); ctx.stroke();
    } else if (expr === 'angry') {
      ctx.beginPath(); ctx.moveTo(hx - exOff - 20, ey - 30); ctx.lineTo(hx - exOff + 20, ey - 14);
      ctx.moveTo(hx + exOff - 20, ey - 14); ctx.lineTo(hx + exOff + 20, ey - 30); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(hx - exOff - 18, ey - 30);
      ctx.quadraticCurveTo(hx - exOff, ey - 42, hx - exOff + 18, ey - 30); ctx.stroke();
    }
  }

  // Animated falling tears for crying expression
  if (expr === 'crying' || expr === 'cry') {
    for (const s of [-1, 1]) {
      const tx = hx + s * exOff;
      // Wet glistening stream line
      ctx.strokeStyle = 'rgba(56,189,248,0.68)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(tx, ey + 14); ctx.lineTo(tx + s * 4, ey + 66); ctx.stroke();
      for (let d = 0; d < 2; d++) {
        const dp = ((t * 1.9 + d * 0.5) % 1);
        const dy = ey + 20 + dp * 64;
        ctx.fillStyle = `rgba(125,211,252,${(1 - dp * 0.7).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(tx, dy - 10);
        ctx.quadraticCurveTo(tx + 9, dy + 4, tx, dy + 11);
        ctx.quadraticCurveTo(tx - 9, dy + 4, tx, dy - 10);
        ctx.fill();
      }
    }
    ctx.strokeStyle = DARK_INK; ctx.fillStyle = DARK_INK;
  }

  if (moustache) {
    ctx.fillStyle = DARK_INK;
    ctx.beginPath(); ctx.ellipse(hx - 16, hy + 20, 22, 10, -0.22, 0, Math.PI * 2);
    ctx.ellipse(hx + 16, hy + 20, 22, 10, 0.22, 0, Math.PI * 2); ctx.fill();
  }

  ctx.lineWidth = 8;
  if (expr === 'happy_grin' || expr === 'laugh') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(hx - 46, mouthY - 8); ctx.quadraticCurveTo(hx, mouthY + 46, hx + 46, mouthY - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(hx - 36, mouthY + 8); ctx.lineTo(hx + 36, mouthY + 8);
    for (const gx of [-18, 0, 18]) { ctx.moveTo(hx + gx, mouthY - 5); ctx.lineTo(hx + gx, mouthY + 22); }
    ctx.stroke();
  } else if (expr === 'crying' || expr === 'cry') {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.ellipse(hx, mouthY + 14, 24, 15 + Math.sin(t * 14) * 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (expr === 'shock') {
    ctx.fillStyle = DARK_INK; ctx.beginPath(); ctx.ellipse(hx, mouthY + 6, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
  } else if (expr === 'sad' || expr === 'worried' || expr === 'angry') {
    ctx.beginPath(); ctx.arc(hx, mouthY + 24, 24, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (expr === 'serious' || expr === 'focused') {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(hx + 6, mouthY + 2, 18, 9, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(hx, mouthY - 10, 26, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
  }
  if (Math.sin(t * 9) > 0.65 && expr !== 'happy_grin' && expr !== 'crying' && expr !== 'cry') {
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.ellipse(hx, mouthY + 8, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawStickToonActor(ctx, outfit, opts = {}) {
  const { x = 540, y = 1480, scale = 1, t = 0, pose = 'stand', expr = '', facing = 1, blink = false, seed = 1 } = opts;
  const isCry = pose === 'cry' || expr === 'crying' || expr === 'cry';
  const isHug = pose === 'hug';
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 7)) * -20
    : pose === 'celebrate' ? Math.abs(Math.sin(t * 5.2 + seed)) * -24
      : isCry ? Math.sin(t * 14 + seed) * 5 + 10
        : isHug ? Math.sin(t * 2.6 + seed) * 5
          : pose === 'sit' ? 46 : Math.sin(t * 2.5 + seed) * 7;
  const tilt = pose === 'dig' || pose === 'hammer' ? 0.28 + Math.sin(t * 7) * 0.12
    : isHug ? 0.16
      : isCry ? 0.12 + Math.sin(t * 10) * 0.025
        : pose === 'sad' ? 0.10
          : pose === 'walk' ? 0.06 + Math.sin(t * 7) * 0.04 : Math.sin(t * 1.6 + seed) * 0.025;
  const useExpr = isCry ? 'crying' : (isHug ? 'happy' : (expr || outfit.face || 'smug'));

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);

  ctx.fillStyle = 'rgba(15,10,18,0.34)';
  ctx.beginPath(); ctx.ellipse(0, -bob, 108, 22, 0, 0, Math.PI * 2); ctx.fill();

  const stride = pose === 'walk' ? Math.sin(t * 7) * 48 : 0;
  ctx.strokeStyle = DARK_INK; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hipY = pose === 'sit' ? -195 : -250;
  const kneeBend = pose === 'sit' || pose === 'drive' ? 68 : pose === 'dig' ? 35 : 8;
  ctx.beginPath(); ctx.moveTo(-26, hipY); ctx.quadraticCurveTo(-36 - stride * 0.4, hipY + 115 + kneeBend * 0.4, -34 - stride, pose === 'sit' ? -46 : -6); ctx.lineTo(-4 - stride, pose === 'sit' ? -46 : -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26, hipY); ctx.quadraticCurveTo(36 + stride * 0.4, hipY + 115 + kneeBend * 0.4, 34 + stride, pose === 'sit' ? -46 : -6); ctx.lineTo(66 + stride, pose === 'sit' ? -46 : -6); ctx.stroke();

  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(tilt);

  const tw = 166, th = 278;
  ctx.beginPath(); ctx.roundRect(-tw / 2, -th, tw, th + 18, 78);
  ctx.fillStyle = outfit.body || '#facc15'; ctx.fill();
  ctx.save(); ctx.clip();
  if (outfit.plaid) {
    ctx.strokeStyle = 'rgba(80,10,10,0.42)'; ctx.lineWidth = 14;
    for (let px = -100; px <= 100; px += 38) { ctx.beginPath(); ctx.moveTo(px, -th); ctx.lineTo(px, 20); ctx.stroke(); }
    for (let py = -th; py <= 20; py += 42) { ctx.beginPath(); ctx.moveTo(-100, py); ctx.lineTo(100, py); ctx.stroke(); }
  }
  if (outfit.quilted) {
    ctx.strokeStyle = 'rgba(65,12,24,0.36)'; ctx.lineWidth = 5;
    for (let d = -360; d <= 360; d += 34) {
      ctx.beginPath(); ctx.moveTo(-120, d); ctx.lineTo(120, d + 220); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(120, d); ctx.lineTo(-120, d + 220); ctx.stroke();
    }
  }
  if (outfit.overalls) {
    ctx.fillStyle = outfit.overalls;
    ctx.fillRect(-100, -145, 200, 180); ctx.fillRect(-52, -230, 104, 100);
    ctx.fillRect(-54, -th, 22, 120); ctx.fillRect(32, -th, 22, 120);
    ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7; ctx.strokeRect(-52, -200, 104, 80);
    if (outfit.patch) { ctx.fillStyle = '#f8fafc'; ctx.fillRect(-20, -182, 40, 38); ctx.fillStyle = '#ef4444'; ctx.fillRect(-12, -174, 24, 22); }
  }
  if (outfit.suspenders) { ctx.fillStyle = outfit.suspenders; ctx.fillRect(-50, -th, 20, th + 20); ctx.fillRect(30, -th, 20, th + 20); }
  if (outfit.shirtWhite) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-36, -th); ctx.lineTo(0, -th + 135); ctx.lineTo(36, -th); ctx.closePath(); ctx.fill(); }
  if (outfit.tie) { ctx.fillStyle = outfit.tie; ctx.beginPath(); ctx.moveTo(-12, -th + 18); ctx.lineTo(12, -th + 18); ctx.lineTo(16, -90); ctx.lineTo(0, -68); ctx.lineTo(-16, -90); ctx.closePath(); ctx.fill(); }
  if (outfit.scarf) { ctx.fillStyle = outfit.scarf; ctx.fillRect(-110, -th, 220, 42); }
  if (outfit.seatbelt) { ctx.fillStyle = '#334155'; ctx.save(); ctx.rotate(0.45); ctx.fillRect(-18, -320, 34, 420); ctx.restore(); }
  if (outfit.belt) {
    ctx.fillStyle = outfit.belt; ctx.fillRect(-110, -48, 220, 30);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-18, -46, 36, 26); ctx.strokeStyle = DARK_INK; ctx.lineWidth = 5; ctx.strokeRect(-18, -46, 36, 26);
  }
  if (outfit.badge) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(-36, -182, 16, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = DARK_INK; ctx.lineWidth = 4; ctx.stroke(); }
  if (outfit.buttons2) {
    ctx.fillStyle = DARK_INK;
    for (const by of [-170, -120, -70]) { ctx.beginPath(); ctx.arc(-18, by, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(18, by, 7, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.ellipse(-56, -162, 18, 92, -0.05, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(15,10,20,0.18)'; ctx.beginPath(); ctx.ellipse(66, -120, 36, 175, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(-tw / 2, -th, tw, th + 18, 78); ctx.lineWidth = 13; ctx.strokeStyle = DARK_INK; ctx.stroke();

  ctx.strokeStyle = DARK_INK; ctx.lineWidth = 16;
  const waveA = Math.sin(t * 7) * 28;
  const walkSwing = pose === 'walk' ? Math.sin(t * 7) * 52 : 0;
  ctx.beginPath(); ctx.moveTo(-tw / 2 + 8, -th + 78);
  if (isHug) ctx.quadraticCurveTo(30, -th + 100, 158, -th + 72 + Math.sin(t * 3) * 8);
  else if (isCry) ctx.quadraticCurveTo(-152, -th - 18, -42, -th - 96 + Math.sin(t * 10) * 10);
  else if (pose === 'wave' || pose === 'celebrate' || pose === 'shock') ctx.quadraticCurveTo(-158, -th + 35, -146 + waveA * 0.4, -th - 72);
  else if (pose === 'walk') ctx.quadraticCurveTo(-128, -th + 135, -96 - walkSwing, -th + 208);
  else if (pose === 'think' || pose === 'point') ctx.quadraticCurveTo(-132, -th + 130, -92, -th + 182);
  else ctx.quadraticCurveTo(-138, -th + 145, -104, -th + 215);
  ctx.stroke();

  ctx.beginPath(); ctx.moveTo(tw / 2 - 8, -th + 78);
  if (isHug) ctx.quadraticCurveTo(168, -th + 60, 186, -th + 94 + Math.sin(t * 3) * 8);
  else if (isCry) ctx.quadraticCurveTo(156, -th - 16, 44, -th - 96 - Math.sin(t * 10) * 10);
  else if (pose === 'celebrate' || pose === 'shock') ctx.quadraticCurveTo(160, -th + 35, 146 - waveA * 0.35, -th - 74);
  else if (pose === 'walk') ctx.quadraticCurveTo(132, -th + 135, 98 + walkSwing, -th + 205);
  else if (pose === 'think') ctx.quadraticCurveTo(156, -th + 40, 74, -th - 42);
  else if (pose === 'point' || pose === 'paint') ctx.quadraticCurveTo(168, -th + 40, 178, -th - 55 + Math.sin(t * 5) * 22);
  else if (pose === 'hammer' || pose === 'dig') ctx.quadraticCurveTo(175, -th + 40, 172, -th + 10 + Math.sin(t * 8) * 62);
  else if (pose === 'drive') ctx.quadraticCurveTo(148, -th + 95, 165, -th + 115);
  else ctx.quadraticCurveTo(140, -th + 140, 108, -th + 205);
  ctx.stroke();

  if (pose === 'paint') {
    const ry = -th - 115 + Math.sin(t * 4.5) * 32;
    ctx.strokeStyle = '#6b4f35'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(178, -th - 55); ctx.lineTo(178, ry); ctx.stroke();
    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(138, ry - 18, 82, 30, 10); ctx.fill(); ctx.stroke();
  } else if (pose === 'hammer' || pose === 'dig') {
    const hy0 = -th + 10 + Math.sin(t * 8) * 62;
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(172, hy0); ctx.lineTo(222, hy0 - 92); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(190, hy0 - 118, 66, 36, 8); ctx.fill(); ctx.stroke();
  }

  const hx = 0, hy = -th - 102, hr = 116;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.08, hr * 0.96, 0, 0, Math.PI * 2);
  const headGrad = ctx.createRadialGradient(hx - 30, hy - 34, 18, hx, hy, hr * 1.25);
  headGrad.addColorStop(0, '#ffffff'); headGrad.addColorStop(0.75, '#f8fafc'); headGrad.addColorStop(1, '#d8dee8');
  ctx.fillStyle = headGrad; ctx.fill();
  ctx.lineWidth = 13; ctx.strokeStyle = DARK_INK; ctx.stroke();
  ctx.restore();

  drawStickFace(ctx, useExpr, hx, hy, blink, Boolean(outfit.moustache), t);
  drawStickHat(ctx, outfit.hat, hx, hy, hr);
  ctx.restore();
  ctx.restore();
}

// =========================================================================
// 2. CHIBI ANIME / GLOW STYLE (14 outfits, sparkling eyes & accessories)
// =========================================================================
export const CHIBI_OUTFITS = [
  { id: 'cyber_hoodie', top: '#0ea5e9', trim: '#bae6fd', pants: '#1e293b', skin: '#ffe0c7', hair: '#1e1b4b', hairStyle: 'spiky', eyeCol: '#38bdf8', acc: 'headphones' },
  { id: 'sakura_miko', top: '#f43f5e', trim: '#ffe4e6', pants: '#3b0764', skin: '#ffe4d1', hair: '#4a1d4f', hairStyle: 'bob', eyeCol: '#fb7185', acc: 'ribbon' },
  { id: 'mint_wizard', top: '#10b981', trim: '#fef08a', pants: '#064e3b', skin: '#f5cfa8', hair: '#0f766e', hairStyle: 'long', eyeCol: '#34d399', acc: 'wizard_hat' },
  { id: 'amber_pilot', top: '#f59e0b', trim: '#fef3c7', pants: '#334155', skin: '#e8b891', hair: '#78350f', hairStyle: 'spiky', eyeCol: '#fbbf24', acc: 'glasses' },
  { id: 'violet_mage', top: '#8b5cf6', trim: '#f5d0fe', pants: '#1e1b4b', skin: '#ffdcc2', hair: '#e2e8f0', hairStyle: 'bob', eyeCol: '#c084fc', acc: 'cat_ears' },
  { id: 'crimson_hero', top: '#dc2626', trim: '#fde68a', pants: '#111827', skin: '#d8a682', hair: '#1f2937', hairStyle: 'spiky', eyeCol: '#ef4444', acc: 'cape' },
  { id: 'royal_star', top: '#2563eb', trim: '#fde047', pants: '#172554', skin: '#ffe2c6', hair: '#1e3a8a', hairStyle: 'long', eyeCol: '#60a5fa', acc: 'crown' },
  { id: 'peach_idol', top: '#fb7185', trim: '#fff1f2', pants: '#4c0519', skin: '#ffe8d8', hair: '#be123c', hairStyle: 'bob', eyeCol: '#f43f5e', acc: 'cat_ears' },
  { id: 'emerald_scholar', top: '#059669', trim: '#d1fae5', pants: '#1f2937', skin: '#f3cfa8', hair: '#111827', hairStyle: 'spiky', eyeCol: '#34d399', acc: 'glasses' },
  { id: 'sun_angel', top: '#eab308', trim: '#fef9c3', pants: '#422006', skin: '#ffe4cf', hair: '#fef08a', hairStyle: 'long', eyeCol: '#facc15', acc: 'halo' },
  { id: 'star_ninja', top: '#312e81', trim: '#38bdf8', pants: '#0f172a', skin: '#f5cfa8', hair: '#1e1b4b', hairStyle: 'spiky', eyeCol: '#22d3ee', acc: 'ninja_band' },
  { id: 'sunset_singer', top: '#f97316', trim: '#fef08a', pants: '#431407', skin: '#ffe0c7', hair: '#7c2d12', hairStyle: 'long', eyeCol: '#fb923c', acc: 'headphones' },
  { id: 'cyber_cat', top: '#ec4899', trim: '#a5f3fc', pants: '#1f2937', skin: '#ffe4d1', hair: '#111827', hairStyle: 'bob', eyeCol: '#38bdf8', acc: 'cat_ears' },
  { id: 'frost_prince', top: '#0284c7', trim: '#e0f2fe', pants: '#0c4a6e', skin: '#f8fafc', hair: '#bae6fd', hairStyle: 'spiky', eyeCol: '#38bdf8', acc: 'crown' },
];

export function drawChibiActor(ctx, outfit, opts = {}) {
  const { x = 540, y = 1480, scale = 1, t = 0, facing = 1, blink = false, expr = 'happy', pose = 'stand', seed = 1 } = opts;
  const isCry = pose === 'cry' || expr === 'crying' || expr === 'cry';
  const isHug = pose === 'hug';
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 7.2)) * -18
    : pose === 'celebrate' ? Math.abs(Math.sin(t * 5.6 + seed)) * -26
      : isCry ? Math.sin(t * 14 + seed) * 5 + 8
        : isHug ? Math.sin(t * 2.8 + seed) * 5
          : pose === 'sit' ? 44 : Math.sin(t * 3 + seed) * 9;
  const ink = '#1e1233';
  const stride = pose === 'walk' ? Math.sin(t * 7.2) * 28 : 0;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);
  if (isHug) ctx.rotate(0.10);

  const g = ctx.createRadialGradient(0, -bob, 10, 0, -bob, 130);
  g.addColorStop(0, outfit.eyeCol ? `${outfit.eyeCol}66` : 'rgba(56,189,248,0.38)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -bob, 130, 32, 0, 0, Math.PI * 2); ctx.fill();

  if (outfit.acc === 'cape') {
    const fl = Math.sin(t * 4.5 + seed) * 22;
    ctx.fillStyle = '#991b1b'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-48, -260); ctx.quadraticCurveTo(-132, -145 + fl * 0.4, -158 + fl, -42);
    ctx.lineTo(158 + fl * 0.4, -42); ctx.quadraticCurveTo(132, -145, 48, -260); ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  ctx.strokeStyle = ink; ctx.lineWidth = 10; ctx.fillStyle = outfit.pants;
  const legY = pose === 'sit' ? -78 : -105;
  ctx.beginPath(); ctx.roundRect(-52 - stride * 0.65, legY, 40, pose === 'sit' ? 68 : 100, 18); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(12 + stride * 0.65, legY, 40, pose === 'sit' ? 68 : 100, 18); ctx.fill(); ctx.stroke();

  ctx.fillStyle = outfit.top;
  ctx.beginPath(); ctx.moveTo(-72, -100); ctx.quadraticCurveTo(-84, -235, -36, -268); ctx.lineTo(36, -268); ctx.quadraticCurveTo(84, -235, 72, -100); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(-38, -182, 14, 52, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = outfit.trim; ctx.beginPath(); ctx.roundRect(-64, -280, 128, 38, 18); ctx.fill(); ctx.stroke();
  ctx.fillRect(-10, -242, 20, 138);

  ctx.fillStyle = outfit.top;
  const walkArm = pose === 'walk' ? Math.sin(t * 7.2) * 0.6 : 0;
  const lAng = isHug ? -1.45 + Math.sin(t * 3) * 0.08
    : isCry ? 2.45 + Math.sin(t * 10) * 0.16
      : pose === 'celebrate' || pose === 'shock' || pose === 'wave' ? 2.55 + Math.sin(t * 7) * 0.25
        : 0.35 + walkArm + Math.sin(t * 4) * 0.08;
  const rAng = isHug ? -1.62 - Math.sin(t * 3) * 0.08
    : isCry ? -2.45 - Math.sin(t * 10) * 0.16
      : pose === 'celebrate' || pose === 'shock' ? -2.55 - Math.sin(t * 7) * 0.25
        : pose === 'point' || pose === 'hammer' ? -1.45 + Math.sin(t * 6) * 0.16
          : pose === 'think' ? -2.05 : -0.35 + walkArm - Math.sin(t * 4) * 0.08;
  ctx.save(); ctx.translate(isHug ? -22 : -74, -226); ctx.rotate(lAng); ctx.beginPath(); ctx.ellipse(0, 34, 24, isHug ? 64 : 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(74, -226); ctx.rotate(rAng); ctx.beginPath(); ctx.ellipse(0, 34, 24, isHug ? 64 : 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (pose === 'hammer') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(0, 132); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-24, 120, 48, 28, 8); ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  const hy = -396, hr = 136;
  if (outfit.hairStyle === 'long' || outfit.hairStyle === 'bob') {
    ctx.fillStyle = outfit.hair; ctx.beginPath(); ctx.ellipse(0, hy + 28, hr + 20, hr + 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (outfit.acc === 'cat_ears') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = outfit.hair; ctx.beginPath(); ctx.moveTo(s * 54, hy - 110); ctx.lineTo(s * 102, hy - 196); ctx.lineTo(s * 116, hy - 86); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.moveTo(s * 68, hy - 114); ctx.lineTo(s * 98, hy - 166); ctx.lineTo(s * 104, hy - 98); ctx.closePath(); ctx.fill();
    }
  }

  ctx.fillStyle = outfit.skin; ctx.beginPath(); ctx.ellipse(0, hy, hr * 1.05, hr * 0.94, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = isHug ? 'rgba(244,63,94,0.62)' : 'rgba(251,113,133,0.44)';
  ctx.beginPath(); ctx.ellipse(-68, hy + 28, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(68, hy + 28, 24, 13, 0, 0, Math.PI * 2); ctx.fill();

  if (blink || expr === 'laugh') {
    ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.lineCap = 'round';
    if (expr === 'laugh') {
      ctx.beginPath(); ctx.moveTo(-68, hy + 14); ctx.quadraticCurveTo(-44, hy - 16, -20, hy + 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, hy + 14); ctx.quadraticCurveTo(44, hy - 16, 68, hy + 14); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-66, hy + 8); ctx.quadraticCurveTo(-44, hy - 10, -22, hy + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, hy + 8); ctx.quadraticCurveTo(44, hy - 10, 66, hy + 8); ctx.stroke();
    }
  } else {
    for (const s of [-1, 1]) {
      const ex = s * 46, ey = hy + 6;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(ex, ey, expr === 'shock' ? 28 : 26, expr === 'shock' ? 38 : 35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = outfit.eyeCol; ctx.beginPath(); ctx.ellipse(ex, ey + 10, expr === 'shock' ? 16 : 20, expr === 'shock' ? 16 : 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - 9, ey - 14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 9, ey + 16, 5, 0, Math.PI * 2); ctx.fill();
      if (expr === 'angry') { ctx.strokeStyle = ink; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(ex - s * 22, ey - 32); ctx.lineTo(ex + s * 24, ey - 46); ctx.stroke(); }
      else if (expr === 'worried' || expr === 'sad' || isCry) { ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - s * 22, ey - 46); ctx.lineTo(ex + s * 24, ey - 32); ctx.stroke(); }
    }
  }

  // Animated falling glowing anime tears
  if (isCry) {
    for (const s of [-1, 1]) {
      const ex = s * 46;
      ctx.strokeStyle = 'rgba(125,211,252,0.82)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex, hy + 28); ctx.lineTo(ex + s * 6, hy + 96); ctx.stroke();
      for (let d = 0; d < 2; d++) {
        const dp = (t * 2.1 + d * 0.5) % 1;
        const dy = hy + 34 + dp * 80;
        ctx.fillStyle = `rgba(186,230,253,${(1 - dp * 0.65).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(ex + s * 6, dy, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (expr === 'worried' || expr === 'shock') {
    ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.moveTo(100, hy - 36); ctx.quadraticCurveTo(116, hy - 4, 100, hy + 8); ctx.quadraticCurveTo(84, hy - 4, 100, hy - 36); ctx.fill();
  }

  ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath();
  if (isCry) { ctx.fillStyle = '#fb7185'; ctx.ellipse(0, hy + 66, 22, 14 + Math.sin(t * 14) * 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (expr === 'shock') { ctx.fillStyle = '#fb7185'; ctx.ellipse(0, hy + 58, 15, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (expr === 'laugh') { ctx.fillStyle = '#fb7185'; ctx.moveTo(-26, hy + 46); ctx.quadraticCurveTo(0, hy + 84, 26, hy + 46); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (expr === 'worried' || expr === 'sad') { ctx.arc(0, hy + 68, 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  else { ctx.arc(0, hy + 48, 16, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke(); }

  ctx.fillStyle = outfit.hair; ctx.beginPath(); ctx.arc(0, hy - 18, hr + 8, Math.PI * 0.96, Math.PI * 2.04);
  if (outfit.hairStyle === 'spiky') {
    ctx.lineTo(hr * 0.85, hy - 22); ctx.lineTo(48, hy - 56); ctx.lineTo(14, hy - 12); ctx.lineTo(-22, hy - 62); ctx.lineTo(-60, hy - 18); ctx.lineTo(-hr * 0.85, hy - 26);
  } else ctx.quadraticCurveTo(0, hy - 52, -hr - 6, hy - 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  if (outfit.acc === 'glasses') {
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 7;
    ctx.strokeRect(-72, hy - 18, 52, 42); ctx.strokeRect(20, hy - 18, 52, 42);
    ctx.beginPath(); ctx.moveTo(-20, hy); ctx.lineTo(20, hy); ctx.stroke();
  } else if (outfit.acc === 'headphones') {
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, hy - 16, hr + 16, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
    ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect(-hr - 26, hy - 28, 34, 72, 16); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(hr - 8, hy - 28, 34, 72, 16); ctx.fill(); ctx.stroke();
  } else if (outfit.acc === 'ninja_band') {
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-hr, hy - 78, hr * 2, 24);
    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.fillRect(-38, hy - 80, 76, 28); ctx.strokeRect(-38, hy - 80, 76, 28);
  } else if (outfit.acc === 'ribbon') {
    ctx.fillStyle = '#fde047'; ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(-74, hy - 112, 34, 20, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-28, hy - 126, 30, 18, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (outfit.acc === 'crown') {
    ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-64, hy - 126); ctx.lineTo(-76, hy - 196); ctx.lineTo(-26, hy - 162);
    ctx.lineTo(0, hy - 208); ctx.lineTo(26, hy - 162); ctx.lineTo(76, hy - 196); ctx.lineTo(64, hy - 126); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (outfit.acc === 'wizard_hat') {
    ctx.fillStyle = '#065f46'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(0, hy - 118, hr * 1.24, 26, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-82, hy - 120); ctx.lineTo(22, hy - 260); ctx.lineTo(82, hy - 120); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (outfit.acc === 'halo') {
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 10; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(0, hy - 178 + Math.sin(t * 3) * 6, 76, 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// =========================================================================
// 3. NOIR SILHOUETTE / COMIC SHADOW STYLE (14 ultra-polished tailored silhouettes)
// =========================================================================
export const NOIR_OUTFITS = [
  { id: 'detective', rim: '#f59e0b', scarf: '#dc2626', hat: 'fedora', eyeCol: '#fef08a', coat: '#0b0e17', prop: 'lantern', tie: '#f59e0b' },
  { id: 'phantom', rim: '#38bdf8', scarf: '#0ea5e9', hat: 'hood', eyeCol: '#e0f2fe', coat: '#0a0f1c', prop: 'briefcase', tie: '#38bdf8' },
  { id: 'monarch', rim: '#fbbf24', scarf: '#991b1b', hat: 'crown', eyeCol: '#fde68a', coat: '#110d18', prop: 'staff', tie: '#fbbf24' },
  { id: 'wanderer', rim: '#a78bfa', scarf: '#c084fc', hat: 'beret', eyeCol: '#f5d0fe', coat: '#0d0c18', prop: 'umbrella', tie: '#a78bfa' },
  { id: 'scientist', rim: '#34d399', scarf: '#059669', hat: 'glasses', eyeCol: '#6ee7b7', coat: '#061317', prop: 'magnifier', tie: '#34d399' },
  { id: 'reporter', rim: '#fb923c', scarf: '#f97316', hat: 'cap', eyeCol: '#fed7aa', coat: '#120e0b', prop: 'file', tie: '#fb923c' },
  { id: 'gentleman', rim: '#e2e8f0', scarf: '#e11d48', hat: 'top_hat', eyeCol: '#f8fafc', coat: '#09090b', prop: 'umbrella', tie: '#e11d48' },
  { id: 'guard_noir', rim: '#ef4444', scarf: '#7f1d1d', hat: 'fedora', eyeCol: '#fca5a5', coat: '#11090c', prop: 'lantern', tie: '#ef4444' },
  { id: 'oracle', rim: '#2dd4bf', scarf: '#14b8a6', hat: 'headscarf', eyeCol: '#99f6e4', coat: '#071415', prop: 'lantern', tie: '#2dd4bf' },
  { id: 'crimson_baron', rim: '#fb7185', scarf: '#be123c', hat: 'top_hat', eyeCol: '#fda4af', coat: '#14080e', prop: 'staff', tie: '#fb7185' },
  { id: 'shadow_ninja', rim: '#22d3ee', scarf: '#06b6d4', hat: 'ninja_hood', eyeCol: '#a5f3fc', coat: '#040a12', prop: 'briefcase', tie: '#22d3ee' },
  { id: 'gold_alchemist', rim: '#eab308', scarf: '#d97706', hat: 'glasses', eyeCol: '#fef08a', coat: '#130e05', prop: 'magnifier', tie: '#eab308' },
  { id: 'midnight_agent', rim: '#818cf8', scarf: '#4f46e5', hat: 'fedora', eyeCol: '#c7d2fe', coat: '#070817', prop: 'file', tie: '#818cf8' },
  { id: 'neon_courier', rim: '#f472b6', scarf: '#ec4899', hat: 'cap', eyeCol: '#fbcfe8', coat: '#120714', prop: 'briefcase', tie: '#f472b6' },
];

export function drawNoirActor(ctx, outfit, opts = {}) {
  const { x = 540, y = 1480, scale = 1, t = 0, facing = 1, blink = false, expr = 'focused', pose = 'stand', seed = 1 } = opts;
  const isCry = pose === 'cry' || expr === 'crying' || expr === 'cry';
  const isHug = pose === 'hug';
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 6.5)) * -16
    : pose === 'celebrate' ? Math.abs(Math.sin(t * 5 + seed)) * -18
      : isCry ? Math.sin(t * 14 + seed) * 4 + 8
        : isHug ? Math.sin(t * 2.5 + seed) * 5
          : pose === 'sit' ? 42 : Math.sin(t * 2 + seed) * 6;
  const flutter = Math.sin(t * 4.5 + seed) * 28;
  const stride = pose === 'walk' ? Math.sin(t * 6.5) * 42 : 0;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * (facing < 0 ? -1 : 1), scale);
  if (isHug) ctx.rotate(0.11);

  // Subtle rim-light aura behind silhouette so character pops sharply against dark worlds
  const aura = ctx.createRadialGradient(0, -280, 40, 0, -280, 240);
  aura.addColorStop(0, `${outfit.rim}38`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura; ctx.beginPath(); ctx.ellipse(0, -280, 210, 290, 0, 0, Math.PI * 2); ctx.fill();

  // Wet ground reflection shadow
  ctx.fillStyle = `${outfit.rim}33`;
  ctx.beginPath(); ctx.ellipse(0, -bob, 134, 24, 0, 0, Math.PI * 2); ctx.fill();

  // Flowing cinematic scarf behind shoulders
  ctx.fillStyle = outfit.scarf;
  ctx.beginPath();
  ctx.moveTo(-4, -348);
  ctx.quadraticCurveTo(-112, -322 + flutter * 0.5, -210, -264 + flutter);
  ctx.lineTo(-194, -228 + flutter);
  ctx.quadraticCurveTo(-88, -282 + flutter * 0.4, 14, -315);
  ctx.closePath(); ctx.fill();

  // Animated stepping boots
  ctx.fillStyle = '#05070b'; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.roundRect(-50 - stride * 0.55, -44, 40, 44, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(14 + stride * 0.55, -44, 40, 44, 10); ctx.fill(); ctx.stroke();

  // Tailored double-breasted trench coat with wide shoulders & hem sway
  const sway = Math.sin(t * 2.8 + seed) * 8;
  ctx.fillStyle = outfit.coat; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-78, -342);
  ctx.quadraticCurveTo(-116, -210, -138 + sway, -24);
  ctx.lineTo(138 + sway, -24);
  ctx.quadraticCurveTo(116, -210, 78, -342);
  ctx.quadraticCurveTo(0, -372, -78, -342);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Inner shirt V + crisp glowing tie + double buttons + pocket square
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.moveTo(-26, -342); ctx.lineTo(0, -252); ctx.lineTo(26, -342); ctx.closePath(); ctx.fill();
  ctx.fillStyle = outfit.tie || outfit.scarf;
  ctx.beginPath(); ctx.moveTo(-9, -338); ctx.lineTo(9, -338); ctx.lineTo(12, -264); ctx.lineTo(0, -242); ctx.lineTo(-12, -264); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#05070b';
  ctx.beginPath(); ctx.moveTo(-74, -340); ctx.lineTo(-12, -258); ctx.lineTo(-88, -282); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(74, -340); ctx.lineTo(12, -258); ctx.lineTo(88, -282); ctx.closePath(); ctx.fill();
  // Coat belt + metallic buckle + buttons
  ctx.strokeStyle = outfit.rim; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-98, -162); ctx.lineTo(98, -162); ctx.stroke();
  ctx.fillStyle = outfit.rim; ctx.fillRect(-16, -172, 32, 20);
  for (const by of [-225, -196, -125, -90]) {
    ctx.beginPath(); ctx.arc(-28, by, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(28, by, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Dual animated arms
  ctx.strokeStyle = outfit.rim; ctx.lineWidth = 10; ctx.lineCap = 'round';
  // Left arm
  ctx.beginPath(); ctx.moveTo(-74, -300);
  if (isHug) ctx.quadraticCurveTo(28, -280, 148, -296 + Math.sin(t * 3) * 8);
  else if (isCry) ctx.quadraticCurveTo(-136, -340, -32, -404 + Math.sin(t * 10) * 8);
  else if (pose === 'celebrate' || pose === 'shock' || pose === 'wave') ctx.quadraticCurveTo(-136, -305, -158, -395 + Math.sin(t * 6) * 14);
  else if (pose === 'walk') ctx.quadraticCurveTo(-120, -238, -110 - stride * 0.72, -168);
  else ctx.quadraticCurveTo(-124, -238, -114, -170);
  ctx.stroke();

  // Right arm
  const armUp = pose === 'point' || pose === 'celebrate' || pose === 'shock' || pose === 'hammer';
  ctx.beginPath(); ctx.moveTo(74, -300);
  if (isHug) ctx.quadraticCurveTo(156, -310, 174, -276 + Math.sin(t * 3) * 8);
  else if (isCry) ctx.quadraticCurveTo(136, -338, 34, -402 - Math.sin(t * 10) * 8);
  else if (armUp) ctx.quadraticCurveTo(138, -295, 168, -380 + Math.sin(t * 5) * 14);
  else if (pose === 'think') ctx.quadraticCurveTo(132, -280, 62, -388);
  else if (pose === 'walk') ctx.quadraticCurveTo(124, -242, 118 + stride * 0.72, -168);
  else ctx.quadraticCurveTo(124, -242, 122, -168);
  ctx.stroke();

  // Rich hand-held noir props
  if (outfit.prop === 'lantern' && !armUp) {
    const lx = 128, ly = -126 + Math.sin(t * 3) * 5;
    const lg = ctx.createRadialGradient(lx, ly, 6, lx, ly, 118);
    lg.addColorStop(0, 'rgba(253,224,71,0.82)'); lg.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 118, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(lx - 20, ly - 26, 40, 52, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(lx - 24, ly - 32, 48, 8); ctx.fillRect(lx - 24, ly + 22, 48, 8);
  } else if (outfit.prop === 'umbrella' && !armUp) {
    ctx.strokeStyle = outfit.rim; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(122, -168); ctx.lineTo(142, -536); ctx.stroke();
    ctx.fillStyle = '#090b12'; ctx.beginPath(); ctx.arc(142, -504, 148, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (outfit.prop === 'briefcase' && !armUp) {
    ctx.fillStyle = '#090b12'; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(96, -158, 72, 52, 8); ctx.fill(); ctx.stroke();
    ctx.strokeRect(116, -172, 32, 16);
    ctx.fillStyle = outfit.rim; ctx.fillRect(126, -138, 12, 10);
  } else if (outfit.prop === 'magnifier' && !armUp) {
    ctx.strokeStyle = outfit.rim; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(122, -168); ctx.lineTo(156, -220); ctx.stroke();
    ctx.fillStyle = 'rgba(186,230,253,0.28)'; ctx.beginPath(); ctx.arc(172, -242, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (outfit.prop === 'file' && !armUp) {
    ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 4;
    ctx.save(); ctx.translate(128, -162); ctx.rotate(-0.2); ctx.fillRect(-26, -34, 52, 68); ctx.strokeRect(-26, -34, 52, 68); ctx.restore();
  } else if (outfit.prop === 'staff' && !armUp) {
    ctx.strokeStyle = outfit.rim; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(132, -24); ctx.lineTo(132, -390); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(132, -408, 22, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  } else if (pose === 'hammer') {
    ctx.strokeStyle = outfit.rim; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(168, -380); ctx.lineTo(212, -468); ctx.stroke();
    ctx.fillStyle = '#334155'; ctx.fillRect(184, -492, 58, 30);
  }

  // Sleek head silhouette with crisp rim highlight
  ctx.fillStyle = outfit.coat; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.ellipse(0, -412, 68, 78, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (!blink) {
    ctx.save(); ctx.fillStyle = outfit.eyeCol; ctx.shadowColor = outfit.eyeCol; ctx.shadowBlur = 24;
    if (expr === 'shock') {
      ctx.beginPath(); ctx.arc(-26, -414, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(26, -414, 13, 0, Math.PI * 2); ctx.fill();
    } else if (expr === 'happy' || expr === 'laugh' || expr === 'calm') {
      ctx.strokeStyle = outfit.eyeCol; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-26, -410, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(26, -410, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else if (expr === 'worried' || expr === 'sad' || isCry) {
      ctx.beginPath(); ctx.moveTo(-42, -408); ctx.lineTo(-10, -422); ctx.lineTo(-18, -398); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(42, -408); ctx.lineTo(10, -422); ctx.lineTo(18, -398); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-42, -424); ctx.lineTo(-8, -412); ctx.lineTo(-34, -400); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(42, -424); ctx.lineTo(8, -412); ctx.lineTo(34, -400); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Rim-lit falling tears for Noir crying moments
  if (isCry) {
    ctx.save();
    for (const s of [-1, 1]) {
      const ex = s * 26;
      for (let d = 0; d < 2; d++) {
        const dp = (t * 2.0 + d * 0.5) % 1;
        const dy = -396 + dp * 54;
        ctx.fillStyle = `rgba(125,211,252,${(1 - dp * 0.7).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(ex, dy, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Tailored Hats / Crowns / Hoods
  ctx.fillStyle = outfit.coat; ctx.strokeStyle = outfit.rim; ctx.lineWidth = 5.5;
  if (outfit.hat === 'fedora') {
    ctx.beginPath(); ctx.ellipse(0, -468, 134, 24, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-72, -470); ctx.lineTo(-50, -540); ctx.quadraticCurveTo(0, -556, 50, -540); ctx.lineTo(72, -470); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outfit.scarf; ctx.fillRect(-62, -490, 124, 14);
  } else if (outfit.hat === 'top_hat') {
    ctx.beginPath(); ctx.ellipse(0, -468, 118, 18, -0.03, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(-58, -584, 116, 116); ctx.strokeRect(-58, -584, 116, 116);
    ctx.fillStyle = outfit.scarf; ctx.fillRect(-58, -496, 116, 16);
  } else if (outfit.hat === 'beret') {
    ctx.beginPath(); ctx.ellipse(-10, -476, 98, 34, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (outfit.hat === 'cap') {
    ctx.beginPath(); ctx.arc(0, -466, 70, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(34, -466, 72, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (outfit.hat === 'crown') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(-66, -462); ctx.lineTo(-80, -542); ctx.lineTo(-28, -502); ctx.lineTo(0, -560);
    ctx.lineTo(28, -502); ctx.lineTo(80, -542); ctx.lineTo(66, -462); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -492, 12, 0, Math.PI * 2); ctx.fill();
  } else if (outfit.hat === 'hood' || outfit.hat === 'headscarf' || outfit.hat === 'ninja_hood') {
    ctx.beginPath(); ctx.arc(0, -420, 96, Math.PI * 0.88, Math.PI * 2.12); ctx.stroke();
    if (outfit.hat === 'ninja_hood') { ctx.fillStyle = '#05070b'; ctx.fillRect(-58, -396, 116, 36); }
  } else if (outfit.hat === 'glasses') {
    ctx.strokeRect(-48, -434, 38, 30); ctx.strokeRect(10, -434, 38, 30);
    ctx.beginPath(); ctx.moveTo(-10, -418); ctx.lineTo(10, -418); ctx.stroke();
  }
  ctx.restore();
}

// =========================================================================
// 4. EXPANDED 18 STORY-MATCHED PROPS & ANIMATED FX ACROSS ALL STYLES
// =========================================================================
export function drawStyledPropsAndFx(ctx, styleId, opts = {}) {
  const { prop = '', fx = [], setting = '', t = 0, seed = 1, groundY = 1480 } = opts;
  ctx.save();
  const isNoir = styleId === 'noir_mystery';
  const isChibi = styleId === 'chibi_neon';
  const ink = isNoir ? '#f59e0b' : isChibi ? '#1e1233' : DARK_INK;

  // Draw primary story prop
  if (prop === 'pot') {
    ctx.fillStyle = isNoir ? '#1e293b' : '#c2653b'; ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(150, groundY - 46, 56, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(122, groundY - 114, 56, 26, 8); ctx.fill(); ctx.stroke();
  } else if (prop === 'hammer') {
    ctx.save(); ctx.translate(885, groundY - 26); ctx.rotate(-0.42);
    ctx.strokeStyle = isNoir ? '#94a3b8' : '#78350f'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke();
    ctx.fillStyle = isNoir ? '#334155' : '#64748b'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(-42, -148, 84, 38, 8); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (prop === 'desk' || setting === 'office_room' || setting === 'neon_room' || setting === 'office_blinds') {
    ctx.fillStyle = isNoir ? '#0f172a' : isChibi ? '#312e81' : '#92400e';
    ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.fillRect(68, groundY - 140, 224, 28); ctx.strokeRect(68, groundY - 140, 224, 28);
    ctx.fillRect(88, groundY - 112, 22, 112); ctx.fillRect(246, groundY - 112, 22, 112);
    ctx.fillStyle = isChibi ? '#38bdf8' : isNoir ? '#fef08a' : '#bae6fd';
    ctx.beginPath(); ctx.roundRect(124, groundY - 204, 106, 62, 8); ctx.fill(); ctx.stroke();
  } else if (prop === 'chest' || setting === 'mine_tunnel') {
    ctx.fillStyle = isNoir ? '#1c1917' : '#92400e'; ctx.strokeStyle = isNoir ? '#facc15' : ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(800, groundY - 96, 152, 94, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.fillRect(858, groundY - 62, 36, 28);
  } else if (prop === 'book') {
    ctx.fillStyle = isNoir ? '#1e3a8a' : '#2563eb'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(102, groundY - 92, 120, 88, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(116, groundY - 82, 92, 14);
  } else if (prop === 'lantern') {
    const lx = 900, ly = groundY - 150 + Math.sin(t * 2.5) * 8;
    const gl = ctx.createRadialGradient(lx, ly, 8, lx, ly, 120);
    gl.addColorStop(0, 'rgba(253,224,71,0.75)'); gl.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, 120, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(lx - 26, ly - 38, 52, 76, 12); ctx.fill(); ctx.stroke();
  } else if (prop === 'money') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#facc15' : '#eab308'; ctx.strokeStyle = ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(880 + (i - 1.5) * 28, groundY - 24 - i * 16, 36, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else if (prop === 'phone') {
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = isNoir ? '#38bdf8' : ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(860, groundY - 178, 76, 132, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(872, groundY - 160, 52, 92);
  } else if (prop === 'tea') {
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(860, groundY - 78, 74, 68, 12); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 5;
    for (let i = 0; i < 2; i++) {
      const sy = groundY - 94 - ((t * 40 + i * 24) % 48);
      ctx.beginPath(); ctx.arc(886 + i * 24, sy, 8, 0, Math.PI); ctx.stroke();
    }
  } else if (prop === 'trophy') {
    ctx.fillStyle = '#facc15'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(860, groundY - 150, 76, 78, 18); ctx.fill(); ctx.stroke();
    ctx.fillRect(888, groundY - 72, 20, 42); ctx.fillRect(856, groundY - 30, 84, 24);
  } else if (prop === 'car') {
    ctx.fillStyle = isNoir ? '#0f172a' : '#dc2626'; ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.roundRect(62, groundY - 110, 260, 74, 20); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(102, groundY - 165, 160, 62, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(312, groundY - 76, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(118, groundY - 30, 28, 0, Math.PI * 2); ctx.arc(266, groundY - 30, 28, 0, Math.PI * 2); ctx.fill();
  } else if (prop === 'clock') {
    ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(890, groundY - 120, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(890, groundY - 120); ctx.lineTo(890 + Math.cos(t) * 34, groundY - 120 + Math.sin(t) * 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(890, groundY - 120); ctx.lineTo(890, groundY - 164); ctx.stroke();
  } else if (prop === 'heart') {
    const hs = 1 + 0.12 * Math.sin(t * 6);
    ctx.save(); ctx.translate(888, groundY - 130); ctx.scale(hs, hs);
    ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 28); ctx.bezierCurveTo(-52, -8, -42, -52, 0, -20); ctx.bezierCurveTo(42, -52, 52, -8, 0, 28); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (prop === 'key') {
    ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = '#fbbf24'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(868, groundY - 120, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(894, groundY - 120); ctx.lineTo(968, groundY - 120); ctx.moveTo(942, groundY - 120); ctx.lineTo(942, groundY - 96); ctx.moveTo(960, groundY - 120); ctx.lineTo(960, groundY - 98); ctx.stroke();
  } else if (prop === 'gift') {
    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(844, groundY - 110, 108, 104, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.fillRect(888, groundY - 110, 20, 104); ctx.fillRect(844, groundY - 68, 108, 20);
  } else if (prop === 'tree') {
    ctx.fillStyle = '#78350f'; ctx.fillRect(102, groundY - 190, 34, 190);
    ctx.fillStyle = isChibi ? '#f9a8d4' : '#22c55e'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(119, groundY - 220, 76, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (prop === 'microscope') {
    ctx.fillStyle = '#334155'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.fillRect(856, groundY - 28, 92, 24);
    ctx.beginPath(); ctx.moveTo(902, groundY - 28); ctx.quadraticCurveTo(938, groundY - 95, 898, groundY - 148); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(882, groundY - 156, 36, 56);
  }

  // Dynamic FX layers
  const fxList = Array.isArray(fx) ? fx : [];
  if (fxList.includes('burst')) {
    ctx.save(); ctx.translate(540, 680);
    const pulse = 0.8 + 0.25 * Math.sin(t * 14);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isNoir ? 'rgba(250,204,21,0.55)' : isChibi ? 'rgba(244,114,182,0.72)' : 'rgba(253,224,71,0.82)';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rad = i % 2 === 0 ? 185 : 92;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  if (fxList.includes('stars') || isChibi) {
    const r = rng(seed + 511);
    const count = fxList.includes('stars') ? 14 : 8;
    for (let i = 0; i < count; i++) {
      const sx = 90 + r() * 900;
      const sy = 240 + r() * 880 + Math.sin(t * 2.5 + i) * 20;
      const sr = (12 + r() * 14) * (0.65 + 0.35 * Math.sin(t * 5 + i * 1.9));
      ctx.fillStyle = isChibi ? (i % 2 ? '#fef08a' : '#f472b6') : isNoir ? '#e0f2fe' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.3, sy - sr * 0.3); ctx.lineTo(sx + sr, sy);
      ctx.lineTo(sx + sr * 0.3, sy + sr * 0.3); ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.3, sy + sr * 0.3);
      ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.3, sy - sr * 0.3); ctx.closePath(); ctx.fill();
    }
  }
  if (fxList.includes('puff') || fxList.includes('dust') || isNoir) {
    ctx.fillStyle = isNoir ? 'rgba(254,240,138,0.22)' : 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 8; i++) {
      const px = 120 + ((t * (isNoir ? 24 : 55) + i * 130) % 860);
      const py = isNoir ? (380 + (i * 110) + Math.sin(t * 1.8 + i) * 28) : (groundY - 30 - Math.sin(t * 2 + i) * 28);
      ctx.beginPath(); ctx.arc(px, py, isNoir ? (4 + (i % 3) * 3) : (24 + (i % 3) * 12), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (fxList.includes('smoke')) {
    ctx.fillStyle = isNoir ? 'rgba(226,232,240,0.16)' : 'rgba(203,213,225,0.36)';
    for (let i = 0; i < 5; i++) {
      const k = ((t * 0.38 + i * 0.2) % 1);
      ctx.beginPath(); ctx.arc(170 + Math.sin(t * 2 + i) * 35, groundY - 260 - k * 420, 26 + k * 56, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (fxList.includes('splash')) {
    ctx.strokeStyle = isNoir ? 'rgba(186,230,253,0.55)' : 'rgba(56,189,248,0.78)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const k = ((t * 1.4 + i * 0.14) % 1);
      const sx = 240 + i * 100, sy = groundY - 60 - Math.sin(k * Math.PI) * 190;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (i - 3) * 10, sy + 24); ctx.stroke();
    }
  }
  if (fxList.includes('bird')) {
    ctx.strokeStyle = isNoir ? '#e2e8f0' : '#1e293b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const bx = ((t * 135 + i * 260 + seed) % (W + 240)) - 120;
      const by = 320 + i * 85 + Math.sin(t * 2.5 + i) * 24;
      const fl = Math.sin(t * 10 + i) * 14;
      ctx.beginPath(); ctx.moveTo(bx - 30, by - fl); ctx.quadraticCurveTo(bx - 12, by - 14, bx, by); ctx.quadraticCurveTo(bx + 12, by - 14, bx + 30, by - fl); ctx.stroke();
    }
  }
  if (fxList.includes('glow')) {
    const gl = ctx.createRadialGradient(540, 820, 20, 540, 820, 420);
    gl.addColorStop(0, isChibi ? 'rgba(244,114,182,0.28)' : isNoir ? 'rgba(56,189,248,0.22)' : 'rgba(253,224,71,0.28)');
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl; ctx.fillRect(100, 380, 880, 880);
  }
  ctx.restore();
}

// =========================================================================
// 5. RICH MULTI-WORLD BACKGROUNDS (11 Noir, 10 Chibi, 14 Stick-Toon)
// =========================================================================
// Skill 2 (Ricks Clips) Volumetric God Rays & Floating Atmospheric Dust Motes
function drawGodRaysAndMotes(ctx, styleId, setting, seed, t) {
  ctx.save();
  const isDarkWorld = styleId === 'noir_mystery' || setting === 'mine_tunnel' || setting === 'night_sky' || setting === 'prison_bars' || setting === 'rain_alley' || setting === 'starry_rooftop' || setting === 'cyber_city' || setting === 'neon_room';
  const rayGrad = ctx.createLinearGradient(0, 0, W * 0.72, H * 0.78);
  if (isDarkWorld) {
    rayGrad.addColorStop(0, styleId === 'chibi_neon' ? 'rgba(192,132,252,0.16)' : 'rgba(186,230,253,0.15)');
    rayGrad.addColorStop(0.6, styleId === 'chibi_neon' ? 'rgba(56,189,248,0.05)' : 'rgba(186,230,253,0.04)');
    rayGrad.addColorStop(1, 'rgba(186,230,253,0)');
  } else {
    rayGrad.addColorStop(0, 'rgba(255,246,204,0.22)');
    rayGrad.addColorStop(0.55, 'rgba(255,246,204,0.06)');
    rayGrad.addColorStop(1, 'rgba(255,246,204,0)');
  }
  ctx.fillStyle = rayGrad;
  const rSway = Math.sin(t * 0.45) * 28;
  for (const [rx, rw] of [[-40, 210], [290, 250], [650, 190]]) {
    ctx.beginPath();
    ctx.moveTo(rx + rSway, 0);
    ctx.lineTo(rx + rw + rSway, 0);
    ctx.lineTo(rx + rw + 360 + rSway, H * 0.85);
    ctx.lineTo(rx + 260 + rSway, H * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  const dr = rng((Number(seed) || 77) + 409);
  for (let i = 0; i < 16; i++) {
    const bx = dr() * W;
    const by = dr() * H * 0.76;
    const mx = (bx + Math.sin(t * 0.7 + i * 1.4) * 34 + W) % W;
    const my = (by - t * (12 + (i % 4) * 5) + H) % (H * 0.76);
    const alpha = 0.24 + 0.34 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = isDarkWorld ? `rgba(254,240,138,${alpha.toFixed(2)})` : `rgba(255,255,240,${alpha.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(mx, my, 2.5 + (i % 3) * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawStylizedWorld(ctx, setting, styleId, seed, t) {
  const r = rng(seed + 19);
  ctx.save();

  // --------------------- A. NOIR MYSTERY (11 rich worlds) ---------------------
  if (styleId === 'noir_mystery') {
    const st = NOIR_SETTINGS.includes(setting) ? setting : 'rain_alley';
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (st === 'office_blinds' || st === 'library_noir') { sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.6, '#1e293b'); sky.addColorStop(1, '#020617'); }
    else if (st === 'fog_bridge' || st === 'harbor_dock') { sky.addColorStop(0, '#020617'); sky.addColorStop(0.55, '#1e3a5f'); sky.addColorStop(1, '#09111f'); }
    else if (st === 'mist_forest') { sky.addColorStop(0, '#030c0d'); sky.addColorStop(0.6, '#0f292e'); sky.addColorStop(1, '#04090a'); }
    else { sky.addColorStop(0, '#04060d'); sky.addColorStop(0.55, '#0e172a'); sky.addColorStop(1, '#020307'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    if (st === 'clock_tower') {
      ctx.fillStyle = '#090f1d'; ctx.fillRect(190, 120, 700, 1220);
      ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(540, 460, 210, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#090f1d'; ctx.lineWidth = 14; ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * 170, 460 + Math.sin(a) * 170); ctx.lineTo(540 + Math.cos(a) * 196, 460 + Math.sin(a) * 196); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(540, 460); ctx.lineTo(540 + Math.cos(t * 0.2) * 130, 460 + Math.sin(t * 0.2) * 130); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(540, 460); ctx.lineTo(540, 320); ctx.stroke();
    } else if (st === 'library_noir') {
      for (const sx of [60, 820]) {
        ctx.fillStyle = '#1e1b18'; ctx.fillRect(sx, 140, 200, 1200);
        for (let y = 180; y < 1280; y += 90) {
          for (let bx = sx + 12; bx < sx + 185; bx += 26) {
            ctx.fillStyle = (bx + y) % 3 === 0 ? '#78350f' : '#334155'; ctx.fillRect(bx, y, 20, 74);
          }
        }
      }
      const lamp = ctx.createRadialGradient(540, 340, 12, 540, 340, 320);
      lamp.addColorStop(0, 'rgba(251,191,36,0.55)'); lamp.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(540, 340, 320, 0, Math.PI * 2); ctx.fill();
    } else if (st === 'harbor_dock') {
      ctx.fillStyle = 'rgba(241,245,249,0.88)'; ctx.beginPath(); ctx.arc(800, 300, 110, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#071324'; ctx.fillRect(0, 1080, W, 260);
      // Distant ship silhouette & lighthouse beam
      ctx.fillStyle = '#050b14'; ctx.fillRect(140, 960, 290, 130); ctx.fillRect(240, 820, 48, 140);
      const lh = ctx.createLinearGradient(960, 760, 120, 320);
      lh.addColorStop(0, 'rgba(254,240,138,0.42)'); lh.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = lh; ctx.beginPath(); ctx.moveTo(960, 750); ctx.lineTo(100, 240); ctx.lineTo(100, 560); ctx.closePath(); ctx.fill();
    } else if (st === 'office_blinds') {
      ctx.fillStyle = 'rgba(254,240,138,0.22)'; ctx.fillRect(180, 220, 720, 620);
      ctx.fillStyle = '#090d16'; for (let y = 220; y < 840; y += 54) ctx.fillRect(160, y, 760, 24);
      const beam = ctx.createLinearGradient(540, 240, 540, 1520);
      beam.addColorStop(0, 'rgba(254,240,138,0.20)'); beam.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(180, 840); ctx.lineTo(900, 840); ctx.lineTo(1060, 1560); ctx.lineTo(20, 1560); ctx.closePath(); ctx.fill();
    } else if (st === 'prison_bars') {
      ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.beginPath(); ctx.arc(540, 340, 128, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#05080f'; for (let x = 80; x < W; x += 130) ctx.fillRect(x, 0, 28, 1360);
      ctx.fillRect(0, 380, W, 24); ctx.fillRect(0, 820, W, 24);
    } else if (st === 'mist_forest') {
      ctx.fillStyle = 'rgba(209,250,229,0.72)'; ctx.beginPath(); ctx.arc(760, 300, 108, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#051214'; for (let i = 0; i < 8; i++) ctx.fillRect(i * 155 - 20, 0, 38 + r() * 48, 1380);
      const fog = ctx.createLinearGradient(0, 920, 0, 1460);
      fog.addColorStop(0, 'rgba(153,246,228,0)'); fog.addColorStop(0.5, 'rgba(153,246,228,0.18)'); fog.addColorStop(1, 'rgba(4,9,10,0.9)');
      ctx.fillStyle = fog; ctx.fillRect(0, 920, W, 560);
    } else if (st === 'fog_bridge') {
      ctx.fillStyle = 'rgba(224,242,254,0.85)'; ctx.beginPath(); ctx.arc(280, 310, 105, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#091525'; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(-40, 1080); ctx.quadraticCurveTo(540, 620, W + 40, 1080); ctx.stroke();
      ctx.lineWidth = 8;
      for (let x = 60; x < W; x += 90) { const yTop = 1080 - Math.sin((x / W) * Math.PI) * 230; ctx.beginPath(); ctx.moveTo(x, yTop); ctx.lineTo(x, 1280); ctx.stroke(); }
      ctx.fillStyle = '#0f233b'; ctx.fillRect(0, 1240, W, 140);
    } else if (st === 'mansion_hall') {
      for (const lx of [220, 540, 860]) {
        const g = ctx.createRadialGradient(lx, 320, 10, lx, 320, 220);
        g.addColorStop(0, 'rgba(251,191,36,0.45)'); g.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 320, 220, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(lx - 68, 1280); ctx.lineTo(lx - 68, 520); ctx.arc(lx, 520, 68, Math.PI, 0); ctx.lineTo(lx + 68, 1280); ctx.stroke();
      }
    } else if (st === 'mine_station') {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 6; ctx.strokeRect(110, 160, 860, 1180);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 110, 1400); ctx.fillRect(W - 110, 0, 110, 1400);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(254,240,138,0.12)'; ctx.beginPath(); ctx.arc(540, 320 + i * 260, 70, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = 'rgba(241,245,249,0.92)'; ctx.beginPath(); ctx.arc(780, 320, 118, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#070b14';
      for (let i = 0; i < 10; i++) {
        const bx = i * 118 - 20, bh = 380 + r() * 440;
        ctx.fillRect(bx, 1340 - bh, 112, bh);
        ctx.fillStyle = 'rgba(250,204,21,0.42)';
        for (let wy = 1340 - bh + 35; wy < 1260; wy += 52) { if (r() < 0.35) ctx.fillRect(bx + 18 + r() * 52, wy, 16, 22); }
        ctx.fillStyle = '#070b14';
      }
      ctx.fillStyle = '#0f172a'; ctx.fillRect(110, 480, 18, 860); ctx.fillRect(110, 480, 120, 18);
      const lamp = ctx.createRadialGradient(220, 500, 10, 220, 500, 260);
      lamp.addColorStop(0, 'rgba(254,240,138,0.68)'); lamp.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(220, 500, 260, 0, Math.PI * 2); ctx.fill();
    }

    const cone = ctx.createLinearGradient(540, 0, 540, 1520);
    cone.addColorStop(0, 'rgba(254,240,138,0.22)'); cone.addColorStop(1, 'rgba(254,240,138,0.02)');
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(460, 0); ctx.lineTo(620, 0); ctx.lineTo(940, 1520); ctx.lineTo(140, 1520); ctx.closePath(); ctx.fill();

    if (st !== 'office_blinds' && st !== 'mansion_hall' && st !== 'library_noir') {
      ctx.strokeStyle = 'rgba(186,230,253,0.26)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 48; i++) {
        const rx = ((r() * W + t * 90) % (W + 120)) - 60, ry = ((r() * H + t * 920) % (H + 140)) - 70;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 14, ry + 58); ctx.stroke();
      }
    }
    ctx.fillStyle = '#090e1a'; ctx.fillRect(0, 1340, W, H - 1340);
    // Wet puddle mirror reflection strip
    ctx.fillStyle = 'rgba(245,158,11,0.14)'; ctx.beginPath(); ctx.ellipse(540, 1520, 320, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(245,158,11,0.38)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 1340); ctx.lineTo(W, 1340); ctx.stroke();
    drawGodRaysAndMotes(ctx, styleId, setting, seed, t);
    ctx.restore();
    return;
  }

  // --------------------- B. CHIBI NEON ANIME (10 worlds) ---------------------
  if (styleId === 'chibi_neon') {
    const st = CHIBI_SETTINGS.includes(setting) ? setting : 'cyber_city';
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (st === 'sakura_park' || st === 'school_yard') { sky.addColorStop(0, '#60a5fa'); sky.addColorStop(0.5, '#f9a8d4'); sky.addColorStop(1, '#fde68a'); }
    else if (st === 'sunset_cafe') { sky.addColorStop(0, '#7c2d12'); sky.addColorStop(0.55, '#ea580c'); sky.addColorStop(1, '#fef08a'); }
    else if (st === 'cloud_castle') { sky.addColorStop(0, '#38bdf8'); sky.addColorStop(0.6, '#c4b5fd'); sky.addColorStop(1, '#fce7f3'); }
    else if (st === 'magic_forest') { sky.addColorStop(0, '#064e3b'); sky.addColorStop(0.55, '#0f766e'); sky.addColorStop(1, '#34d399'); }
    else if (st === 'future_lab') { sky.addColorStop(0, '#082f49'); sky.addColorStop(0.6, '#0e7490'); sky.addColorStop(1, '#38bdf8'); }
    else if (st === 'moon_beach') { sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.5, '#3b0764'); sky.addColorStop(1, '#0284c7'); }
    else { sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(0.45, '#581c87'); sky.addColorStop(0.78, '#db2777'); sky.addColorStop(1, '#fb923c'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253,224,71,0.16)' : 'rgba(244,114,182,0.16)';
      ctx.beginPath(); ctx.arc(r() * W, r() * 1300 + Math.sin(t + i) * 18, 22 + r() * 64, 0, Math.PI * 2); ctx.fill();
    }

    if (st === 'sunset_cafe') {
      ctx.fillStyle = '#431407'; ctx.fillRect(0, 960, W, 380);
      ctx.fillStyle = '#fde68a'; ctx.fillRect(160, 1020, 760, 260);
      ctx.fillStyle = '#f97316'; ctx.fillRect(120, 940, 840, 90);
      ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 1320, W, H - 1320);
    } else if (st === 'cloud_castle') {
      ctx.fillStyle = '#ffffff';
      for (const [cx, cy, cr] of [[180, 1280, 160], [540, 1260, 210], [900, 1290, 170]]) { ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ddd6fe'; ctx.fillRect(360, 720, 360, 560);
      ctx.fillStyle = '#8b5cf6'; ctx.beginPath(); ctx.moveTo(330, 720); ctx.lineTo(540, 500); ctx.lineTo(750, 720); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fce7f3'; ctx.fillRect(0, 1320, W, H - 1320);
    } else if (st === 'sakura_park' || st === 'school_yard') {
      for (const tx of [120, 960]) {
        ctx.fillStyle = '#5c3a21'; ctx.fillRect(tx - 24, 900, 48, 460);
        for (const [ox, oy, rad] of [[-70, 840, 125], [60, 800, 138], [0, 720, 145]]) { ctx.fillStyle = '#f9a8d4'; ctx.beginPath(); ctx.arc(tx + ox, oy, rad, 0, Math.PI * 2); ctx.fill(); }
      }
      if (st === 'school_yard') {
        ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 6; ctx.fillRect(260, 880, 560, 450); ctx.strokeRect(260, 880, 560, 450);
        ctx.fillStyle = '#38bdf8'; for (let wx = 310; wx < 780; wx += 110) { ctx.fillRect(wx, 940, 74, 88); ctx.fillRect(wx, 1070, 74, 88); }
      }
      ctx.fillStyle = '#fda4af';
      for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.ellipse(((r() * W + t * 50) % (W + 80)) - 40, ((r() * 1400 + t * 90) % 1400), 12, 7, t + i, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#4ade80'; ctx.fillRect(0, 1320, W, H - 1320);
    } else if (st === 'neon_room') {
      ctx.fillStyle = '#312e81'; ctx.fillRect(0, 0, W, 1320);
      ctx.fillStyle = '#f472b6'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 8; ctx.fillRect(200, 260, 680, 440); ctx.strokeRect(200, 260, 680, 440);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(230, 290, 620, 380);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(690, 430, 64, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 1320, W, H - 1320);
    } else if (st === 'magic_forest') {
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#022c22'; ctx.fillRect(i * 210 - 20, 0, 56, 1340); ctx.fillStyle = 'rgba(52,211,153,0.42)'; ctx.beginPath(); ctx.arc(i * 210 + 8, 320 + (i % 2) * 140, 165, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 18; i++) { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(r() * W, 520 + r() * 780 + Math.sin(t * 2 + i) * 32, 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 1320, W, H - 1320);
    } else if (st === 'future_lab') {
      ctx.strokeStyle = 'rgba(125,211,252,0.34)'; ctx.lineWidth = 3;
      for (let x = 0; x <= W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1320); ctx.stroke(); }
      for (let y = 0; y <= 1320; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(56,189,248,0.3)'; ctx.beginPath(); ctx.arc(540, 580, 190 + Math.sin(t * 3) * 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#082f49'; ctx.fillRect(0, 1320, W, H - 1320);
    } else {
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(540, 460, 128, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#312e81'; ctx.beginPath(); ctx.moveTo(0, 1180);
      for (let x = 0; x <= W; x += 90) ctx.lineTo(x, 1080 + Math.sin(x * 0.008 + seed) * 75);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      if (st === 'cyber_city') {
        for (let i = 0; i < 8; i++) {
          const bx = i * 140 - 10, bh = 320 + r() * 340;
          ctx.fillStyle = '#1e1b4b'; ctx.fillRect(bx, 1320 - bh, 112, bh);
          ctx.fillStyle = i % 2 ? '#38bdf8' : '#f472b6'; ctx.fillRect(bx + 14, 1320 - bh + 20, 84, 16);
        }
      }
      ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 1320, W, H - 1320);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
      for (let gx = -200; gx <= W + 200; gx += 120) { ctx.beginPath(); ctx.moveTo(W / 2, 1320); ctx.lineTo(gx, H); ctx.stroke(); }
    }
    drawGodRaysAndMotes(ctx, styleId, st, seed, t);
    ctx.restore();
    return;
  }

  // --------------------- C. STICK-TOON VIRAL (14 worlds) ---------------------
  if (setting === 'school_class') {
    ctx.fillStyle = '#fef9c3'; ctx.fillRect(0, 0, W, 1340);
    ctx.fillStyle = '#166534'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 14;
    ctx.fillRect(140, 260, 800, 440); ctx.strokeRect(140, 260, 800, 440);
    ctx.fillStyle = '#d4a373'; ctx.fillRect(0, 1320, W, H - 1320);
  } else if (setting === 'hospital_room') {
    ctx.fillStyle = '#ecfeff'; ctx.fillRect(0, 0, W, 1340);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(510, 320, 60, 180); ctx.fillRect(450, 380, 180, 60);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 1320, W, H - 1320);
  } else if (setting === 'prison_cell' || setting === 'lab_room') {
    const wall = ctx.createLinearGradient(0, 0, W, H);
    if (setting === 'lab_room') { wall.addColorStop(0, '#0f766e'); wall.addColorStop(0.55, '#0284c7'); wall.addColorStop(1, '#082f49'); }
    else { wall.addColorStop(0, '#1e4252'); wall.addColorStop(0.55, '#2b5e73'); wall.addColorStop(1, '#1a3644'); }
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(10,24,32,0.45)'; ctx.lineWidth = 4;
    for (let y = 80; y < 1380; y += 78) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      const off = (Math.floor(y / 78) % 2) * 65;
      for (let x = off; x < W; x += 130) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 78); ctx.stroke(); }
    }
    if (setting === 'lab_room') {
      for (const [fx, col] of [[210, '#38bdf8'], [870, '#34d399']]) {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(fx - 70, 960, 140, 380);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(fx, 1120, 48, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(830, 320, 180, 160);
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 10; ctx.strokeRect(830, 320, 180, 160);
      ctx.beginPath(); ctx.moveTo(920, 320); ctx.lineTo(920, 480); ctx.moveTo(830, 400); ctx.lineTo(1010, 400); ctx.stroke();
      const beam = ctx.createLinearGradient(920, 360, 180, 1020);
      beam.addColorStop(0, 'rgba(255,255,255,0.48)'); beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(830, 320); ctx.lineTo(1010, 480); ctx.lineTo(360, 1080); ctx.lineTo(180, 820); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#cfd8df'; ctx.fillRect(0, 1340, W, H - 1340);
  } else if (setting === 'mine_tunnel' || setting === 'night_sky') {
    const bg = ctx.createRadialGradient(540, 820, 80, 540, 960, 1180);
    bg.addColorStop(0, '#5a3a22'); bg.addColorStop(0.55, '#2d1c12'); bg.addColorStop(1, '#120b07');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#472c18'; ctx.fillRect(0, 0, 120, H); ctx.fillRect(W - 120, 0, 120, H); ctx.fillRect(0, 120, W, 80);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(500, 1120); ctx.lineTo(160, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(580, 1120); ctx.lineTo(920, H); ctx.stroke();
    ctx.strokeStyle = '#3b2416'; ctx.lineWidth = 18;
    for (let y = 1180; y < H; y += 88) { const sp = (y - 1100) * 0.48; ctx.beginPath(); ctx.moveTo(540 - sp, y); ctx.lineTo(540 + sp, y); ctx.stroke(); }
    const spot = ctx.createLinearGradient(540, 0, 540, 1520);
    spot.addColorStop(0, 'rgba(254,240,138,0.68)'); spot.addColorStop(0.7, 'rgba(253,224,71,0.20)'); spot.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = spot; ctx.beginPath(); ctx.moveTo(470, 0); ctx.lineTo(610, 0); ctx.lineTo(960, 1620); ctx.lineTo(120, 1620); ctx.closePath(); ctx.fill();
  } else if (setting === 'castle_yard') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1100);
    sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#a8a29e'; ctx.fillRect(0, 0, W, 1140);
    ctx.strokeStyle = '#57534e'; ctx.lineWidth = 4;
    for (let y = 0; y < 1140; y += 68) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      const off = (Math.floor(y / 68) % 2) * 58;
      for (let x = off; x < W; x += 116) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 68); ctx.stroke(); }
    }
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(210, 0, 155, 390);
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10; ctx.strokeRect(222, -10, 131, 385);
    const gr = ctx.createLinearGradient(0, 1120, 0, H);
    gr.addColorStop(0, '#84cc16'); gr.addColorStop(1, '#3f6212');
    ctx.fillStyle = gr; ctx.fillRect(0, 1120, W, H - 1120);
  } else if (setting === 'theme_park') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1150);
    sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#38bdf8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1250);
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.moveTo(0, 1080); ctx.quadraticCurveTo(320, 960, 620, 1090); ctx.quadraticCurveTo(880, 1010, W, 1090); ctx.lineTo(W, 1350); ctx.lineTo(0, 1350); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(0, 320); ctx.quadraticCurveTo(560, 180, 740, 1240); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(220, 300); ctx.quadraticCurveTo(420, 290, 480, 450); ctx.stroke();
    ctx.fillStyle = '#eab308'; ctx.fillRect(0, 1330, W, H - 1330);
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 6; for (let y = 1360; y < H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  } else if (setting === 'city_street') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1100);
    sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1200);
    for (let i = 0; i < 8; i++) {
      const bx = i * 145 - 20, bh = 380 + r() * 380;
      ctx.fillStyle = ['#475569', '#64748b', '#334155', '#3b82f6'][i % 4];
      ctx.strokeStyle = DARK_INK; ctx.lineWidth = 6; ctx.fillRect(bx, 1320 - bh, 126, bh); ctx.strokeRect(bx, 1320 - bh, 126, bh);
      ctx.fillStyle = '#bae6fd'; for (let wy = 1320 - bh + 34; wy < 1260; wy += 52) { ctx.fillRect(bx + 20, wy, 28, 30); ctx.fillRect(bx + 70, wy, 28, 30); }
    }
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 1320, W, H - 1320);
    ctx.fillStyle = '#facc15'; for (let x = 30; x < W; x += 170) ctx.fillRect(x, 1520, 92, 16);
  } else if (setting === 'market_bazaar') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#fb923c'); sky.addColorStop(1, '#fef08a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1340);
    for (const [sx, col] of [[60, '#dc2626'], [400, '#0d9488'], [740, '#2563eb']]) {
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7;
      ctx.fillRect(sx, 980, 270, 360); ctx.strokeRect(sx, 980, 270, 360);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx - 20, 980); ctx.lineTo(sx + 290, 980); ctx.lineTo(sx + 260, 880); ctx.lineTo(sx + 10, 880); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#d6b48a'; ctx.fillRect(0, 1320, W, H - 1320);
  } else if (setting === 'office_room') {
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, W, 1340);
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 10; ctx.fillRect(220, 260, 640, 420); ctx.strokeRect(220, 260, 640, 420);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 1320, W, H - 1320);
  } else if (setting === 'village_hut' || setting === 'forest_camp') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#dcfce7');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1200);
    if (setting === 'village_hut') {
      for (const hx of [200, 820]) {
        ctx.fillStyle = '#d4a373'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 8; ctx.fillRect(hx - 130, 1040, 260, 280); ctx.strokeRect(hx - 130, 1040, 260, 280);
        ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.moveTo(hx - 170, 1050); ctx.lineTo(hx, 880); ctx.lineTo(hx + 170, 1050); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    for (const tx of [90, 990]) {
      ctx.fillStyle = '#78350f'; ctx.fillRect(tx - 24, 920, 48, 420);
      ctx.fillStyle = '#22c55e'; ctx.strokeStyle = DARK_INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(tx, 840, 120, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#84cc16'; ctx.fillRect(0, 1320, W, H - 1320);
  } else if (setting === 'beach_river') {
    const sky = ctx.createLinearGradient(0, 0, 0, 920);
    sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 940);
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(820, 310, 96, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, 920, W, 420);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 8;
    for (let y = 980; y < 1280; y += 68) {
      const off = Math.sin(t * 2.5 + y) * 24;
      ctx.beginPath(); ctx.moveTo(60 + off, y); ctx.lineTo(360 + off, y); ctx.moveTo(540 - off, y); ctx.lineTo(940 - off, y); ctx.stroke();
    }
    ctx.fillStyle = '#fde68a'; ctx.fillRect(0, 1320, W, H - 1320);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, 760);
    sky.addColorStop(0, '#93c5fd'); sky.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 800);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(((t * 16 + i * 420) % (W + 360)) - 180, 260 + i * 95, 220, 52, 0, 0, Math.PI * 2); ctx.fill(); }
    const field = ctx.createLinearGradient(0, 760, 0, H);
    field.addColorStop(0, '#65a30d'); field.addColorStop(1, '#166534');
    ctx.fillStyle = field; ctx.fillRect(0, 760, W, H - 760);
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(760, 760); ctx.lineTo(840, 760); ctx.lineTo(W + 260, 1480); ctx.lineTo(940, 1480); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(800, 760); ctx.lineTo(W + 100, 1480); ctx.stroke();
    ctx.strokeStyle = '#3f2e1f'; ctx.lineWidth = 9;
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      ctx.beginPath(); ctx.moveTo(lerp(690, 60, f * f), lerp(770, 1080, f * f)); ctx.lineTo(lerp(690, 60, f * f), lerp(770, 1080, f * f) - lerp(35, 165, f * f)); ctx.stroke();
    }
  }
  drawGodRaysAndMotes(ctx, styleId, setting, seed, t);
  ctx.restore();
}

export function drawBoldViralCaption(ctx, t, words, font) {
  if (!Array.isArray(words) || !words.length) return;
  const active = words.find((w) => t >= w.t0 && t < w.t1) || words[Math.min(words.length - 1, Math.floor((t % 2) * words.length / 2))] || words[0];
  const display = active ? String(active.w || '').trim() : '';
  if (!display) return;
  ctx.save();
  ctx.font = `900 84px ${font || FONT_FALLBACK}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 22; ctx.strokeStyle = '#0f0a12';
  ctx.strokeText(display, W / 2, 1365);
  ctx.fillStyle = '#ffffff'; ctx.fillText(display, W / 2, 1365);
  ctx.restore();
}
