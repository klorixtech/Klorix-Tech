// KLORIX Reels Maker — Magical Story Engine (Flat 2D Bean-Head Cartoon Renderer, Multi-Style Themes,
// Expanded Mix-and-Match Cast & Props, Parallax Painted Worlds, Procedural WebAudio Music/SFX Mixer & Thumbnail Generator)
// Uses exact Appendix modules (MIT License): motion.js, paint.js, toon.js, castdefs.js

import {
  clamp,
  lin,
  smooth,
  smoother,
  easeOut,
  easeInOut,
  back,
  spring,
  lerp,
  kick,
  blinkAt,
  idle,
} from './motion.js?v=20261231h';
import {
  rng,
  tint,
  mixc,
  rockTex,
  dirtTex,
  grassTex,
  mudTex,
  tileTex,
  thatchTex,
  woodTex,
  leafTex,
  flatTex,
  cloudCanvas,
} from './paint.js?v=20261231h';
import {
  INK,
  Pen,
  bodyFrontX,
  bodySideX,
  fxBurst,
  fxSplash,
  fxPuff,
  fxStars,
  fxCreak,
  fxShards,
  fxPot,
  fxHammerProp,
  fxChips,
  fxGlow,
  fxBird,
  fxSmoke,
} from './toon.js?v=20261231h';
import * as BASE_CAST from './castdefs.js?v=20261231h';
import {
  STICK_OUTFITS,
  STICK_SETTINGS,
  CHIBI_OUTFITS,
  NOIR_OUTFITS,
  mapStorySettingToStyleSetting,
  normalizeStyledPose,
  normalizeStyledExpr,
  drawStickToonActor,
  drawChibiActor,
  drawNoirActor,
  drawStyledPropsAndFx,
  drawStylizedWorld,
  drawBoldViralCaption,
} from './style_characters.js?v=20261231h';
import { renderCraftFrame } from './craft_styles.js?v=20261231r';

function pickStyledRoleOutfit(outfits, role, fallbackSeed) {
  if (!Array.isArray(outfits) || !outfits.length) return outfits?.[0];
  const r = String(role || '').toLowerCase();
  const findBy = (re) => outfits.find((o) => re.test(String(o?.id || '')));
  if (r === 'doctor' || r === 'nurse') return findBy(/doctor|scientist|oracle/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'police' || r === 'judge') return findBy(/police|guard|monarch/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'farmer' || r === 'fisherman') return findBy(/farmer|miner|wanderer|explorer/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'chef') return findBy(/chef|sunset|peach/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'boss' || r === 'lawyer' || r === 'groom') return findBy(/suit_boss|gentleman|royal|crimson_baron|monarch/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'teacher' || r === 'imam' || r === 'old_man' || r === 'grandma') return findBy(/scholar|oracle|wizard|gold_alchemist|emerald/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'driver' || r === 'worker') return findBy(/driver|builder|pilot|neon_courier|amber_pilot/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'reporter') return findBy(/reporter|gamer|cyber_hoodie/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'villain') return findBy(/phantom|shadow_ninja|midnight_agent|knight|star_ninja/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'woman' || r === 'girl') return findBy(/sakura|peach|rose|sun_angel|violet_mage|cyber_cat|artist/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'kid') return findBy(/overalls|athlete|cyber_hoodie|frost/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'scientist') return findBy(/scientist|emerald_scholar|gold_alchemist/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'monarch') return findBy(/monarch|royal|frost_prince/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  if (r === 'artist') return findBy(/artist|sunset_singer|wanderer/) || outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
  return outfits[Math.floor(rng(fallbackSeed)() * outfits.length)];
}

const W = 1080;
const H = 1920;
const FPS = 30;
const FONT_BN = "'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif";

// -------------------- 1. ANIMATION STYLES --------------------
export const ANIM_STYLES = [
  {
    id: 'default',
    label: 'Default Vector',
    desc: 'Classic flat vector characters & scenes',
    tag: 'Classic',
  },
  {
    id: 'stick_toon',
    label: 'Stick-Toon Viral',
    desc: 'Big white oval heads, bean bodies & stick limbs',
    tag: 'Viral Reel',
  },
  {
    id: 'magical_cartoon',
    label: 'Magical Bean-Head',
    desc: 'Thick plum-outlined village & storybook cast',
    tag: 'Bean-Head',
  },
  {
    id: 'chibi_neon',
    label: 'Chibi Anime Glow',
    desc: 'Oversized sparkling-eye anime chibi cast & bokeh worlds',
    tag: 'Chibi',
  },
  {
    id: 'noir_mystery',
    label: 'Noir Silhouette',
    desc: 'High-contrast trench coat silhouettes, rain & spotlights',
    tag: 'Noir',
  },
  {
    id: 'paper_cut',
    label: 'Paper-Cut Collage',
    desc: 'Layered cardstock, brass-pin jointed limbs & hand-cut shadows',
    tag: 'Craft 2D',
  },
  {
    id: 'watercolor_ink',
    label: 'Watercolor & Ink',
    desc: 'Cold-press paper grain, translucent pigment washes & sepia ink',
    tag: 'Painterly',
  },
];

// -------------------- 2. EXPANDED MIX-AND-MATCH CAST & OUTFITS --------------------
const EXTRA_CAST = {
  SCHOLAR: { top: '#f0ece1', kurta: true, dhoti: '#e6dfd0', pagri: '#2f6f6a', skin: '#c48d61', beard: '#2a221d', beardSize: 1.0, moustache: '#2a221d', barefoot: false, boots: '#4a3426' },
  MERCHANT: { top: '#2b7a58', kurta: true, dhoti: '#f4ecd8', pagri: '#d9a441', skin: '#be8356', beard: '#3a2a1e', beardSize: 1.25, moustache: '#3a2a1e', barefoot: false, boots: '#5c3b28' },
  TRAVELER: { top: '#b86b3a', kurta: true, dhoti: '#d8ceb8', gamchha: '#c9452f', pagri: '#6b4c35', skin: '#b57b50', beard: '#4a392c', beardSize: 0.7, barefoot: false, boots: '#402c20' },
  FISHERMAN: { top: '#3c6e91', short: true, dhoti: '#e5dfd1', gamchha: '#225577', pagri: '#e07a3f', skin: '#ad7247', moustache: '#241b16', barefoot: true },
  DOCTOR: { top: '#f2f5f8', kurta: true, shorts: false, dhoti: '#334155', hair: '#1e1b18', skin: '#c99368', moustache: '#2b2420', barefoot: false, boots: '#1f2937' },
  FARMER_ALT: { top: '#d98a36', short: true, dhoti: '#ede5d2', pagri: '#3a7d5c', skin: '#b07448', beard: '#5e554e', beardSize: 0.9, barefoot: true },
  WOMAN_TEAL: { sari: '#1e7f7d', border: '#f4c55b', top: '#134e4a', skin: '#c88e62', hairCol: '#1b1412', barefoot: true },
  WOMAN_VIOLET: { sari: '#6b4b9e', border: '#f5b041', top: '#4c1d95', skin: '#c0865a', hairCol: '#211817', barefoot: true },
  WOMAN_GOLD: { sari: '#d49a2a', border: '#9b2c2c', top: '#78350f', skin: '#cc966b', hairCol: '#1e1614', barefoot: true },
  ELDER_AUNTY: { sari: '#8f4f4f', border: '#e5d5b5', top: '#5c2e2e', skin: '#b7815a', hairCol: '#9aa0a6', barefoot: true },
  MODERN_BOY: { top: '#2563eb', short: true, shorts: '#1e293b', hair: '#1e1714', skin: '#d4a17a', barefoot: false, boots: '#f1f5f9' },
  MODERN_GIRL: { sari: '#e11d48', border: '#fde68a', top: '#fb7185', skin: '#d8a580', hairCol: '#261b18', barefoot: false, boots: '#f8fafc' },
  KID_ALT: { build: 'kid', top: '#10b981', short: true, shorts: '#334155', hair: '#1e1613', skin: '#c89062', barefoot: false, boots: '#e2e8f0' },
  GUARD: { top: '#475569', kurta: true, dhoti: '#1e293b', pagri: '#991b1b', skin: '#b87d52', moustache: '#1f1a17', barefoot: false, boots: '#111827' },
  STOUT_BOSS: { build: 'stout', top: '#7c2d12', kurta: true, dhoti: '#f3ece0', pagri: '#ca8a04', skin: '#bf8559', moustache: '#29201c', beard: '#29201c', beardSize: 0.7, barefoot: false, boots: '#3b281c' },
  ARTIST: { top: '#9333ea', kurta: true, dhoti: '#e5e7eb', gamchha: '#f59e0b', hair: '#2a1f1c', skin: '#cca079', barefoot: false, boots: '#451a03' },
  MYSTIC_SAGE: { build: 'adult', top: '#e2d9c5', kurta: true, dhoti: '#f1ece0', pagri: '#d6d3d1', hairWhite: '#f1f5f9', beard: '#f1f5f9', beardSize: 1.6, moustache: '#f1f5f9', skin: '#b8825a', barefoot: true },
};

export const OUTFIT_POOL = {
  ...BASE_CAST,
  ...EXTRA_CAST,
};

const OUTFIT_KEYS = Object.keys(OUTFIT_POOL);
const MALE_OUTFITS = ['MANJHI_Y', 'MANJHI_M', 'MANJHI_O', 'VIL_1', 'VIL_3', 'VIL_4', 'SCHOLAR', 'MERCHANT', 'TRAVELER', 'FISHERMAN', 'DOCTOR', 'FARMER_ALT', 'MODERN_BOY', 'GUARD', 'STOUT_BOSS', 'ARTIST', 'MYSTIC_SAGE'];
const FEMALE_OUTFITS = ['FALGUNI', 'VIL_2', 'VIL_5', 'WOMAN_TEAL', 'WOMAN_VIOLET', 'WOMAN_GOLD', 'ELDER_AUNTY', 'MODERN_GIRL'];
const KID_OUTFITS = ['KID', 'KID_ALT'];

const VALID_SETTINGS = ['village', 'city', 'desert', 'forest', 'palace', 'ship', 'lab', 'night_sky', 'map'];
const VALID_LIGHTS = ['day', 'golden', 'night'];
const VALID_SHOTS = ['wide', 'medium', 'closeup', 'insert'];
const VALID_CAMERAS = ['push_in', 'pull_back', 'pan_left', 'pan_right', 'shake', 'static_creep'];
const VALID_MODES = ['stand', 'walk', 'sit', 'hammer'];
const VALID_EXPRS = [
  'neutral', 'stern', 'grin', 'laugh', 'whistle', 'nervous', 'shock', 'relief',
  'relief_open', 'dazed', 'pained', 'smile', 'smile_closed', 'lick',
  'sad', 'stubborn', 'strain', 'soft', 'squint', 'mock', 'worried', 'calm',
];
const VALID_ARMS = ['hang', 'hip', 'belly', 'point', 'temple', 'up', 'pot', 'shoulder', 'chin', 'knee'];
const VALID_FX = ['dust', 'splash', 'burst', 'stars', 'puff', 'flash', 'chips', 'smoke', 'bird', 'glow'];
const VALID_SFX = ['whoosh', 'thunk', 'crash', 'ting', 'splash', 'creak', 'sting'];

// -------------------- 3. OFFSCREEN TEXTURE & FX CACHE --------------------
const texCache = new Map();
function getTex(key, fn) {
  if (!texCache.has(key)) {
    try {
      texCache.set(key, fn());
    } catch {
      return null;
    }
  }
  return texCache.get(key);
}

function getPattern(ctx, key, fn) {
  const c = getTex(key, fn);
  return c ? ctx.createPattern(c, 'repeat') : null;
}

const fxSpriteCache = new Map();
function drawFxSprite(ctx, key, cw, ch, drawFn, dx, dy, dw, dh, alpha = 1) {
  let c = fxSpriteCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    fxSpriteCache.set(key, c);
  }
  const g = c.getContext('2d');
  g.clearRect(0, 0, cw, ch);
  drawFn(new Pen(g));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(c, dx, dy, dw, dh);
  ctx.restore();
}

// -------------------- 4. PALETTE & STYLE RESOLVER --------------------
function getStylePalette(styleId, light, setting) {
  const effectiveLight =
    styleId === 'dark_mystery' ? 'night'
      : styleId === 'cinematic_golden' ? 'golden'
        : light || 'day';

  const base = {
    day: {
      skyTop: '#3b82c4',
      skyMid: '#8ecae6',
      skyHor: '#f4e7cb',
      sunCol: '#fff6d1',
      farHill: '#6c9ab8',
      midHill: '#4f7f68',
      ground: '#c79c6a',
      groundShade: '#9d7448',
      fog: 'rgba(244,231,203,0.18)',
      vig: 'rgba(18,14,24,0.22)',
      tintAlpha: 0,
      tintCol: 'transparent',
    },
    golden: {
      skyTop: '#4a2545',
      skyMid: '#c85a32',
      skyHor: '#ffcf70',
      sunCol: '#ffe89c',
      farHill: '#7a4551',
      midHill: '#57363c',
      ground: '#b87643',
      groundShade: '#7d4925',
      fog: 'rgba(255,196,105,0.20)',
      vig: 'rgba(30,12,18,0.34)',
      tintAlpha: 0.10,
      tintCol: '#f59e0b',
    },
    night: {
      skyTop: '#080e26',
      skyMid: '#13244f',
      skyHor: '#2c4678',
      sunCol: '#f3f4f6',
      farHill: '#1a2c4f',
      midHill: '#12203a',
      ground: '#293548',
      groundShade: '#18202f',
      fog: 'rgba(56,189,248,0.08)',
      vig: 'rgba(2,6,23,0.46)',
      tintAlpha: 0.12,
      tintCol: '#0ea5e9',
    },
  }[effectiveLight] || {};

  if (styleId === 'storybook_pastel') {
    if (effectiveLight === 'day') {
      return {
        ...base,
        skyTop: '#89b4cf',
        skyMid: '#c9dfde',
        skyHor: '#f9eed9',
        farHill: '#9cb5a8',
        midHill: '#89a17f',
        ground: '#dcc296',
        groundShade: '#bfa174',
        fog: 'rgba(250,242,226,0.24)',
        vig: 'rgba(68,50,36,0.18)',
        tintAlpha: 0.08,
        tintCol: '#fde68a',
      };
    }
    return {
      ...base,
      skyHor: mixc(base.skyHor, '#f7e6c4', 0.35),
      farHill: mixc(base.farHill, '#d8c3a5', 0.25),
      midHill: mixc(base.midHill, '#c9b394', 0.22),
      vig: 'rgba(58,42,30,0.25)',
      tintAlpha: 0.1,
      tintCol: '#fef3c7',
    };
  }
  if (styleId === 'dark_mystery') {
    return {
      ...base,
      skyTop: '#040714',
      skyMid: '#0e1d42',
      skyHor: setting === 'lab' ? '#124e66' : '#1e325c',
      sunCol: '#e0f2fe',
      farHill: '#111e38',
      midHill: '#0b1426',
      ground: '#1e293b',
      groundShade: '#0f172a',
      vig: 'rgba(0,0,0,0.52)',
    };
  }
  if (setting === 'desert' && effectiveLight === 'day') {
    return { ...base, skyHor: '#fae2ad', farHill: '#cf9e65', midHill: '#be894e', ground: '#dca96a', groundShade: '#b58042' };
  }
  if (setting === 'forest' && effectiveLight === 'day') {
    return { ...base, farHill: '#4a7a5c', midHill: '#346347', ground: '#788f4c', groundShade: '#536830' };
  }
  if (setting === 'palace' && effectiveLight === 'day') {
    return { ...base, skyTop: '#2c5d8f', skyHor: '#f7d8a8', farHill: '#a87d63', midHill: '#8d5f49', ground: '#d5b994' };
  }
  if (setting === 'lab' && effectiveLight === 'day') {
    return { ...base, skyTop: '#164e63', skyMid: '#0e7490', skyHor: '#a5f3fc', farHill: '#334155', midHill: '#1e293b', ground: '#475569' };
  }
  return base;
}

// -------------------- 5. SCENE HELPERS & PROPS --------------------
function pickSettingFromText(text, seed, idx) {
  const s = String(text || '').toLowerCase();
  if (/মরু|বালি|উট|desert|sand|camel|রেগিস্তান/.test(s)) return 'desert';
  if (/জঙ্গল|বন|গাছ|পাখি|বাঘ|forest|jungle|woods|tree/.test(s)) return 'forest';
  if (/রাজা|রানি|প্রাসাদ|দরবার|মুকুট|সিংহাসন|palace|king|queen|castle|royal/.test(s)) return 'palace';
  if (/নৌকা|জাহাজ|সমুদ্র|নদী|সাগর|মাঝি|ঢেউ|ship|boat|sea|ocean|river|water/.test(s)) return 'ship';
  if (/বিজ্ঞান|ল্যাব|পরীক্ষা|কম্পিউটার|রোবট|রকেট|বিদ্যুৎ|lab|science|tech|ai|brain|robot|phone/.test(s)) return 'lab';
  if (/রাত|চাঁদ|তারা|স্বপ্ন|মহাকাশ|আকাশ|night|moon|star|space|dream|galaxy/.test(s)) return 'night_sky';
  if (/মানচিত্র|দেশ|পৃথিবী|যাত্রা|ইতিহাস|map|world|earth|history|journey|travel/.test(s)) return 'map';
  if (/শহর|রাস্তা|অফিস|বাজার|বিল্ডিং|টাকা|দোকান|city|street|office|market|money|shop|car|bus/.test(s)) return 'city';
  const r = rng(seed + idx * 71)();
  return ['village', 'city', 'forest', 'desert', 'palace', 'map', 'night_sky'][Math.floor(r * 7)];
}

function pickOutfit(roleIdx, text, seed) {
  const r = rng(seed + roleIdx * 97 + 19);
  const s = String(text || '').toLowerCase();
  if (/মা|নারী|মেয়ে|স্ত্রী|মহিলা|রানি|বোন|mother|woman|girl|wife|queen|sister|she|her/.test(s)) {
    return FEMALE_OUTFITS[Math.floor(r() * FEMALE_OUTFITS.length)];
  }
  if (/ছেলে|শিশু|বাচ্চা|খোকা|kid|boy|child|son/.test(s)) {
    return KID_OUTFITS[Math.floor(r() * KID_OUTFITS.length)];
  }
  if (/জ্ঞানী|পণ্ডিত|শিক্ষক|আলেম|বই|scholar|teacher|wise|sage|scientist/.test(s)) {
    return r() < 0.5 ? 'SCHOLAR' : 'MYSTIC_SAGE';
  }
  if (/ডাক্তার|বিজ্ঞানী|doctor|lab|health/.test(s)) return 'DOCTOR';
  if (/জেলে|মাঝি|নৌকা|fish|river|boat/.test(s)) return 'FISHERMAN';
  if (/ব্যবসায়ী|ধনী|টাকা|merchant|rich|boss/.test(s)) return r() < 0.5 ? 'MERCHANT' : 'STOUT_BOSS';
  if (/রাজা|সৈন্য|প্রহরী|king|guard|soldier/.test(s)) return 'GUARD';
  if (roleIdx === 0) return MALE_OUTFITS[Math.floor(r() * MALE_OUTFITS.length)];
  const pool = [...OUTFIT_KEYS];
  return pool[Math.floor(r() * pool.length)];
}

function pickExprFromText(text, isTwist, idx) {
  const s = String(text || '').toLowerCase();
  if (isTwist) return 'shock';
  if (/হাস|আনন্দ|খুশি|laugh|happy|joy|win|smile/.test(s)) return idx % 2 ? 'grin' : 'laugh';
  if (/কাঁদ|দুঃখ|কষ্ট|হার|মারা|sad|cry|loss|pain|hurt/.test(s)) return 'sad';
  if (/ভয়|চিন্তা|বিপদ|অবাক|afraid|fear|worry|danger|shock|nervous/.test(s)) return /অবাক|shock/.test(s) ? 'shock' : 'worried';
  if (/রাগ|কঠিন|জিদ|লড়াই|angry|stern|fight|strong/.test(s)) return 'stubborn';
  if (/পরিশ্রম|ভাঙ|হাতুড়ি|কাজ|work|hammer|hard|push/.test(s)) return 'strain';
  if (/শান্ত|স্বস্তি|শেষে|শিক্ষা|উপলব্ধি|peace|calm|relief|moral|lesson/.test(s)) return 'calm';
  if (/কিন্তু|হঠাৎ|রহস্য|but|suddenly|secret|mystery/.test(s)) return 'squint';
  return ['neutral', 'smile', 'soft', 'calm'][idx % 4];
}

export function buildAutoStoryboard(lines, opts = {}) {
  const seed = Number(opts.seed) || Math.floor(Math.random() * 900000 + 100000);
  const r = rng(seed);
  const mainCastA = pickOutfit(0, lines.join(' '), seed);
  let mainCastB = pickOutfit(1, '', seed + 37);
  if (mainCastB === mainCastA) mainCastB = FEMALE_OUTFITS[Math.floor(r() * FEMALE_OUTFITS.length)];
  const mainCastC = pickOutfit(2, '', seed + 83);
  const castRoster = [mainCastA, mainCastB, mainCastC];

  const baseSetting = pickSettingFromText(opts.topic || lines.join(' '), seed, 0);
  const shotSeq = ['closeup', 'wide', 'medium', 'two_shot', 'closeup', 'medium', 'wide', 'closeup'];
  const camSeq = ['push_in', 'pan_right', 'static_creep', 'pan_left', 'pull_back', 'push_in'];

  const scenes = [];
  let prevDvScene = (typeof window !== 'undefined' && typeof window.DETECT_STORY_SCENE === 'function')
    ? (window.DETECT_STORY_SCENE(opts.topic || lines.join(' ')) || '')
    : '';
  let prevSetting = baseSetting;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isFirst = i === 0;
    const isLast = i === lines.length - 1;
    const isTwist = i === Math.max(1, lines.length - 2) || /কিন্তু|হঠাৎ|আসল সত্য|twist|suddenly|secret/i.test(line);
    const localDvScene = (typeof window !== 'undefined' && typeof window.DETECT_STORY_SCENE === 'function')
      ? (window.DETECT_STORY_SCENE(line) || '')
      : '';
    const dvScene = localDvScene || (i === 0 ? prevDvScene : prevDvScene);
    prevDvScene = dvScene;
    const localSetting = pickSettingFromText(line, seed, i);
    const hasExplicitPlace = /গ্রাম|নদী|শহর|বাজার|অফিস|স্কুল|কলেজ|হাসপাতাল|মসজিদ|মন্দির|বাসা|বাড়ি|ঘর|বন|পার্ক|রাস্তা|রাত|ছাদ|মেলা|আদালত|স্টেশন|ঘাট|মাদ্রাসা|ব্যাংক|village|river|city|market|office|school|hospital|mosque|temple|home|forest|park|street|night|rooftop|court|station|ghat|madrasa|bank|fair/i.test(line);
    const setting = (i === 0 || hasExplicitPlace) ? localSetting : prevSetting;
    prevSetting = setting;
    const roleHint = (typeof window !== 'undefined' && typeof window.DETECT_STORY_ROLE === 'function')
      ? (window.DETECT_STORY_ROLE(line) || '')
      : '';
    const light = isTwist
      ? 'golden'
      : isLast
        ? (opts.style === 'dark_mystery' || opts.style === 'noir_mystery' ? 'night' : 'day')
        : /রাত|চাঁদ|তারা|night|moon|mystery/i.test(line)
          ? 'night'
          : i % 3 === 1 && r() < 0.35
            ? 'golden'
            : 'day';
    const shotKind = shotSeq[i % shotSeq.length];
    const shot = shotKind === 'two_shot' ? 'medium' : shotKind;
    const camera = isTwist ? 'push_in' : isFirst ? 'push_in' : camSeq[(i + Math.floor(r() * 3)) % camSeq.length];

    const isHugScene = /hug|embrace|hold\s+tight|comfort|জড়ি|জড়ি|আলিঙ্গন|বুকে\s*টেনে|কোলে/i.test(line);
    const isCryScene = /cry|cried|crying|tear|sob|weep|কাঁদ|কান্না|অশ্রু|চোখের\s*জল|চোখ\s*ভিজে/i.test(line);
    const actorCount = isHugScene ? 2 : (isFirst || shot === 'closeup' ? 1 : isLast || shotKind === 'two_shot' ? 2 : r() < 0.35 ? 3 : 2);
    const actors = [];
    for (let a = 0; a < actorCount; a++) {
      const xPos = isHugScene ? (a === 0 ? 0.41 : 0.59) : (actorCount === 1 ? 0.5 : actorCount === 2 ? (a === 0 ? 0.34 : 0.66) : [0.24, 0.5, 0.76][a]);
      const depth = actorCount === 3 && a === 1 ? 1.08 : 1 - a * 0.06;
      const mode = isHugScene
        ? 'stand'
        : /হাতুড়ি|হাতুড়ি|কাজ|ভাঙ|hammer|build/.test(line) && a === 0
          ? 'hammer'
          : /হাঁট|হেঁটে|চল|যাও|walk|run|go|travel/.test(line)
            ? 'walk'
            : /বস|বিশ্রাম|sit|rest|think/.test(line)
              ? 'sit'
              : 'stand';
      const view = mode === 'walk' || mode === 'hammer' ? 'side' : (a === 1 && actorCount === 2 && !isHugScene && r() < 0.45 ? 'side' : 'front');
      const arms = ['hip', 'point', 'chin', 'up', 'belly', 'hang', 'shoulder'];
      actors.push({
        outfit: castRoster[(i === 0 ? 0 : a + (r() < 0.25 ? 1 : 0)) % castRoster.length],
        x: xPos,
        depth,
        view,
        expr: isCryScene && a === 0 ? 'sad' : (isHugScene ? 'soft' : pickExprFromText(line, isTwist && a === 0, i + a)),
        armL: isHugScene ? 'shoulder' : (isCryScene && a === 0 ? 'temple' : (a === 0 && !isFirst ? arms[(i + 1) % arms.length] : 'hang')),
        armR: isHugScene ? 'shoulder' : (isCryScene && a === 0 ? 'temple' : (isTwist ? 'temple' : /দেখ|বল|শোন|look|point|say/.test(line) ? 'point' : /জয়|জয়|খুশি|win|up|celebrate/.test(line) ? 'up' : arms[(i + a + 2) % arms.length])),
        mode,
        isHug: isHugScene,
        isCry: isCryScene && a === 0,
        pot: /কলস|পানি|water|pot/.test(line) && a === 1,
        facing: actorCount === 2 ? (a === 0 ? 1 : -1) : 0,
      });
    }

    const fx = [];
    if (isTwist) fx.push('burst', 'flash');
    else if (/পানি|নদী|বৃষ্টি|সমুদ্র|water|rain|river|splash/.test(line)) fx.push('splash');
    else if (/ধূল|হাঁট|দৌড়|মরু|dust|run|walk|desert/.test(line)) fx.push('dust', 'puff');
    else if (/স্বপ্ন|তারা|ম্যাজিক|অবাক|magic|star|dream|idea/.test(line)) fx.push('stars');
    else if (/ধোঁয়া|আগুন|রান্না|smoke|fire/.test(line)) fx.push('smoke');
    else if (r() < 0.4) fx.push('bird');
    if (setting === 'lab' || setting === 'night_sky') fx.push('glow');

    const sfx = [];
    if (isTwist) sfx.push('sting');
    else if (i > 0) sfx.push(fx.includes('splash') ? 'splash' : fx.includes('burst') ? 'crash' : r() < 0.5 ? 'whoosh' : 'ting');

    scenes.push({
      narration: line,
      setting,
      dvScene,
      role: roleHint,
      light,
      shot,
      camera,
      isTwist,
      isHug: isHugScene,
      isCry: isCryScene,
      timeJump: i > 0 && i % 4 === 0 && !isTwist,
      actors,
      fx,
      sfx,
      prop: /কলস|পানি|water|pot/.test(line) ? 'pot'
        : /হাতুড়ি|ভাঙ|কাজ|hammer|build|dig/.test(line) ? 'hammer'
        : /অফিস|ল্যাপটপ|কম্পিউটার|desk|office|laptop/.test(line) ? 'desk'
        : /সোনা|ধন|খনি|treasure|gold|chest|mine/.test(line) ? 'chest'
        : /বই|পড়া|শিক্ষা|স্কুল|book|read|study|library/.test(line) ? 'book'
        : /আলো|লণ্ঠন|বাতি|রাত|lantern|lamp|light|dark/.test(line) ? 'lantern'
        : /টাকা|পয়সা|ধনী|বেতন|money|cash|coin|salary|rich/.test(line) ? 'money'
        : /ফোন|কল|মেসেজ|phone|call|mobile/.test(line) ? 'phone'
        : /চা|কফি|ক্যাফে|tea|coffee|cafe/.test(line) ? 'tea'
        : /জয়|পুরস্কার|চ্যাম্পিয়ন|সফল|trophy|win|award|success/.test(line) ? 'trophy'
        : /গাড়ি|রাস্তা|ড্রাইভ|car|drive|road/.test(line) ? 'car'
        : /সময়|ঘড়ি|মধ্যরাত|clock|time|midnight/.test(line) ? 'clock'
        : /ভালোবাসা|মা|হৃদয়|মন|love|heart|mother/.test(line) ? 'heart'
        : /চাবি|তালা|রহস্য|key|lock|secret/.test(line) ? 'key'
        : /উপহার|গিফট|বক্স|gift|present/.test(line) ? 'gift'
        : /গাছ|বন|জঙ্গল|tree|forest/.test(line) ? 'tree'
        : /বিজ্ঞান|ল্যাব|পরীক্ষা|microscope|science|lab/.test(line) ? 'microscope'
        : (setting === 'village' && r() < 0.28 ? 'pot' : setting === 'lab' && r() < 0.35 ? 'microscope' : setting === 'city' && r() < 0.25 ? 'car' : ''),
    });
  }

  return { seed, scenes };
}

export function sanitizeStoryboard(raw, lines, fallbackSeed) {
  const seed = Number(raw?.seed || fallbackSeed) || Math.floor(Math.random() * 900000 + 100000);
  const auto = buildAutoStoryboard(lines, { seed });
  const rawScenes = Array.isArray(raw?.scenes) ? raw.scenes : [];
  const scenes = lines.map((line, i) => {
    const rs = rawScenes[i] || auto.scenes[i];
    const af = auto.scenes[i];
    const setting = VALID_SETTINGS.includes(rs.setting) ? rs.setting : af.setting;
    const light = VALID_LIGHTS.includes(rs.light) ? rs.light : af.light;
    const shot = VALID_SHOTS.includes(rs.shot) ? rs.shot : af.shot;
    const camera = VALID_CAMERAS.includes(rs.camera) ? rs.camera : af.camera;
    const actorsSrc = Array.isArray(rs.actors) && rs.actors.length ? rs.actors : af.actors;
    const actors = actorsSrc.slice(0, 3).map((ac, aIdx) => {
      const aFall = af.actors[aIdx] || af.actors[0];
      const outfit = OUTFIT_POOL[ac.outfit] ? ac.outfit : aFall.outfit;
      const mode = VALID_MODES.includes(ac.mode) ? ac.mode : aFall.mode;
      const expr = VALID_EXPRS.includes(ac.expr) ? ac.expr : aFall.expr;
      const armL = VALID_ARMS.includes(ac.armL) ? ac.armL : aFall.armL;
      const armR = VALID_ARMS.includes(ac.armR) ? ac.armR : aFall.armR;
      return {
        outfit,
        x: clamp(Number(ac.x ?? aFall.x), 0.16, 0.84),
        depth: clamp(Number(ac.depth ?? aFall.depth), 0.72, 1.18),
        view: ac.view === 'side' ? 'side' : 'front',
        expr,
        armL,
        armR,
        mode,
        pot: Boolean(ac.pot ?? aFall.pot),
        facing: Number(ac.facing ?? aFall.facing) || 0,
      };
    });
    const fx = Array.isArray(rs.fx) ? rs.fx.filter((f) => VALID_FX.includes(f)) : af.fx;
    const sfx = Array.isArray(rs.sfx) ? rs.sfx.filter((s) => VALID_SFX.includes(s)) : af.sfx;
    return {
      narration: line,
      setting,
      light,
      shot,
      camera,
      isTwist: Boolean(rs.isTwist ?? af.isTwist),
      timeJump: Boolean(rs.timeJump ?? af.timeJump),
      actors,
      fx,
      sfx,
      prop: rs.prop || af.prop || '',
    };
  });
  return { seed, scenes };
}

// -------------------- 6. LAYERED PARALLAX BACKGROUND RENDERER --------------------
function drawStarsLayer(ctx, seed, t, alpha = 1) {
  const r = rng(seed + 404);
  ctx.save();
  for (let i = 0; i < 65; i++) {
    const x = r() * W;
    const y = r() * 880;
    const rad = 1.4 + r() * 3.2;
    const tw = 0.45 + 0.55 * Math.sin(t * (1.8 + r() * 3.2) + i * 2.1);
    ctx.globalAlpha = alpha * tw;
    ctx.fillStyle = i % 7 === 0 ? '#bae6fd' : '#fffdf0';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHills(ctx, yBase, amp, color, strokeColor, parallaxX, seed, steps = 16) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-120, H);
  for (let i = -2; i <= steps + 2; i++) {
    const x = (i / steps) * W + parallaxX * 0.6;
    const hOff =
      Math.sin(i * 0.9 + seed) * amp +
      Math.cos(i * 1.8 + seed * 1.7) * (amp * 0.45);
    ctx.lineTo(x, yBase + hOff);
  }
  ctx.lineTo(W + 120, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMidProps(ctx, setting, pal, seed, px, groundY, styleId) {
  const r = rng(seed + 303);
  ctx.save();
  ctx.translate(px, 0);

  if (setting === 'village' || setting === 'forest') {
    // Mud huts + thatch/tile roofs + leafy trees
    const leafPat = getPattern(ctx, 'leaf_' + (seed % 3), () => leafTex(8 + (seed % 3), 256, setting === 'forest' ? '#3f6e35' : '#588236'));
    const mudPat = getPattern(ctx, 'mud_' + (seed % 2), () => mudTex(4 + (seed % 2), 256, '#c98f5a'));
    const tilePat = getPattern(ctx, 'tile', () => tileTex(5, 256));
    const thatchPat = getPattern(ctx, 'thatch', () => thatchTex(6, 256));

    // Distant village huts
    if (setting === 'village') {
      for (const hx of [170, 820]) {
        const hw = 250 + r() * 70;
        const hh = 190 + r() * 35;
        ctx.fillStyle = mudPat || '#c98f5a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.fillRect(hx - hw / 2, groundY - hh, hw, hh);
        ctx.strokeRect(hx - hw / 2, groundY - hh, hw, hh);
        // Roof
        ctx.beginPath();
        ctx.moveTo(hx - hw / 2 - 42, groundY - hh + 12);
        ctx.lineTo(hx, groundY - hh - 115);
        ctx.lineTo(hx + hw / 2 + 42, groundY - hh + 12);
        ctx.closePath();
        ctx.fillStyle = hx < 500 ? (thatchPat || '#c9a35a') : (tilePat || '#a95a38');
        ctx.fill();
        ctx.stroke();
        // Door
        ctx.fillStyle = '#4a2f22';
        ctx.fillRect(hx - 34, groundY - 108, 68, 108);
        ctx.strokeRect(hx - 34, groundY - 108, 68, 108);
        // Warm window glow at night / golden
        if (styleId === 'dark_mystery' || pal.skyTop === '#080e26' || pal.skyTop === '#4a2545') {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(hx + 56, groundY - 125, 42, 42);
          ctx.strokeRect(hx + 56, groundY - 125, 42, 42);
        }
      }
    }

    // Layered storybook trees
    const treeXs = setting === 'forest' ? [80, 260, 520, 780, 990] : [90, 975];
    for (const tx of treeXs) {
      const th = setting === 'forest' ? 420 + r() * 190 : 340 + r() * 90;
      ctx.fillStyle = '#5e3c28';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(tx - 24, groundY + 10);
      ctx.lineTo(tx - 12, groundY - th * 0.55);
      ctx.lineTo(tx + 12, groundY - th * 0.55);
      ctx.lineTo(tx + 28, groundY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (const [ox, oy, rad] of [[-58, -th * 0.58, 92], [58, -th * 0.56, 86], [0, -th * 0.72, 112]]) {
        ctx.beginPath();
        ctx.ellipse(tx + ox, groundY + oy, rad, rad * 0.84, 0, 0, Math.PI * 2);
        ctx.fillStyle = leafPat || '#588236';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }
  } else if (setting === 'city') {
    const bCount = 8;
    for (let i = 0; i < bCount; i++) {
      const bx = -40 + i * 155;
      const bw = 128 + r() * 44;
      const bh = 310 + r() * 340;
      const cols = ['#4b5563', '#334155', '#526073', '#3b4f6b', '#6b5349'];
      ctx.fillStyle = cols[i % cols.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.fillRect(bx, groundY - bh, bw, bh);
      ctx.strokeRect(bx, groundY - bh, bw, bh);
      const isDark = pal.skyTop.startsWith('#0') || pal.skyTop.startsWith('#4a');
      for (let wy = groundY - bh + 34; wy < groundY - 50; wy += 48) {
        for (let wx = bx + 18; wx < bx + bw - 28; wx += 36) {
          ctx.fillStyle = isDark ? (r() < 0.55 ? '#fde047' : '#1e293b') : '#bae6fd';
          ctx.fillRect(wx, wy, 20, 26);
        }
      }
    }
  } else if (setting === 'desert') {
    // Pyramids / dunes + date palms
    for (const [px0, pw, ph] of [[240, 360, 270], [740, 440, 330]]) {
      ctx.beginPath();
      ctx.moveTo(px0 - pw / 2, groundY + 10);
      ctx.lineTo(px0, groundY - ph);
      ctx.lineTo(px0 + pw / 2, groundY + 10);
      ctx.closePath();
      ctx.fillStyle = '#d49a56';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px0, groundY - ph);
      ctx.lineTo(px0 + pw / 2, groundY + 10);
      ctx.lineTo(px0 + 40, groundY + 10);
      ctx.closePath();
      ctx.fillStyle = 'rgba(110,60,20,0.28)';
      ctx.fill();
    }
  } else if (setting === 'palace') {
    // Grand domed arches
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.fillStyle = '#ead9be';
    ctx.fillRect(140, groundY - 400, 800, 400);
    ctx.strokeRect(140, groundY - 400, 800, 400);
    for (const dx of [310, 540, 770]) {
      const dr = dx === 540 ? 155 : 95;
      ctx.beginPath();
      ctx.arc(dx, groundY - 400, dr, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = dx === 540 ? '#e0a63c' : '#c95c38';
      ctx.fill();
      ctx.stroke();
    }
    for (const ax of [270, 540, 810]) {
      ctx.beginPath();
      ctx.moveTo(ax - 75, groundY);
      ctx.lineTo(ax - 75, groundY - 190);
      ctx.quadraticCurveTo(ax, groundY - 300, ax + 75, groundY - 190);
      ctx.lineTo(ax + 75, groundY);
      ctx.closePath();
      ctx.fillStyle = '#2d1e2f';
      ctx.fill();
      ctx.stroke();
    }
  } else if (setting === 'ship') {
    // Rolling sea waves + wooden mast behind characters
    ctx.fillStyle = '#1e5f8c';
    ctx.fillRect(-100, groundY - 240, W + 200, 260);
    ctx.fillStyle = '#2d82b7';
    ctx.beginPath();
    ctx.moveTo(-100, groundY - 170);
    for (let x = -100; x <= W + 120; x += 90) {
      ctx.quadraticCurveTo(x + 45, groundY - 210, x + 90, groundY - 170);
    }
    ctx.lineTo(W + 120, groundY + 20);
    ctx.lineTo(-100, groundY + 20);
    ctx.closePath();
    ctx.fill();
    // Wooden ship deck rail + mast + sail
    ctx.fillStyle = '#7a4b2a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.fillRect(520, groundY - 760, 28, 760);
    ctx.strokeRect(520, groundY - 760, 28, 760);
    ctx.beginPath();
    ctx.moveTo(548, groundY - 680);
    ctx.quadraticCurveTo(860, groundY - 460, 548, groundY - 230);
    ctx.closePath();
    ctx.fillStyle = '#f4ead8';
    ctx.fill();
    ctx.stroke();
  } else if (setting === 'lab') {
    // Science arches, shelves, glowing flasks
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let gx = 0; gx <= W; gx += 72) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, groundY);
      ctx.stroke();
    }
    for (let gy = 0; gy <= groundY; gy += 72) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    for (const [fx, col] of [[220, '#38bdf8'], [850, '#34d399']]) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(fx - 75, groundY - 260, 150, 260);
      ctx.strokeRect(fx - 75, groundY - 260, 150, 260);
      ctx.beginPath();
      ctx.arc(fx, groundY - 150, 44, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.stroke();
    }
  } else if (setting === 'map') {
    // Vintage world map compass & parchment continents
    ctx.strokeStyle = 'rgba(92,64,38,0.35)';
    ctx.lineWidth = 4;
    for (let y = 260; y < groundY; y += 160) {
      ctx.beginPath();
      ctx.moveTo(-100, y);
      ctx.lineTo(W + 100, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(130,165,98,0.48)';
    ctx.strokeStyle = '#5c4026';
    ctx.beginPath();
    ctx.ellipse(290, 620, 210, 130, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(780, 760, 190, 150, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGround(ctx, setting, pal, seed, px, groundY) {
  let pat = null;
  if (setting === 'desert') pat = getPattern(ctx, 'dirt_des', () => dirtTex(2, 512, '#dca96a'));
  else if (setting === 'forest' || setting === 'village') pat = getPattern(ctx, 'grass_' + (seed % 2), () => grassTex(3 + (seed % 2), 512, '#919e52'));
  else if (setting === 'ship') pat = getPattern(ctx, 'wood', () => woodTex(7, 512, '#8e5e36'));
  else if (setting === 'palace') pat = getPattern(ctx, 'rock', () => rockTex(1, 512));
  else pat = getPattern(ctx, 'dirt_gen', () => dirtTex(2, 512, pal.ground));

  ctx.save();
  ctx.translate(px * 0.9, 0);
  ctx.fillStyle = pat || pal.ground;
  ctx.fillRect(-300, groundY, W + 600, H - groundY + 200);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-300, groundY);
  ctx.lineTo(W + 300, groundY);
  ctx.stroke();
  // Horizon tint shadow strip
  const gg = ctx.createLinearGradient(0, groundY, 0, H);
  gg.addColorStop(0, 'rgba(0,0,0,0.0)');
  gg.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = gg;
  ctx.fillRect(-300, groundY, W + 600, H - groundY + 200);
  ctx.restore();
}

function drawCustomBgOnStage(ctx, customBg, camX, camY, camZoom, styleId) {
  if (!customBg || !customBg.blurredCanvas) return false;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const overscale = 1.12 * clamp(camZoom || 1, 0.94, 1.24);
  const dx = W / 2 + (camX || 0) * 0.45;
  const dy = H / 2 + (camY || 0) * 0.45;
  ctx.translate(dx, dy);
  ctx.scale(overscale, overscale);
  ctx.drawImage(customBg.blurredCanvas, -W / 2, -H / 2, W, H);
  ctx.restore();

  // Smart luminance-matched dim overlay so foreground characters stand out clearly
  const dim = clamp(Number(customBg.dimAlpha ?? 0.28), 0, 0.78);
  if (dim > 0.01) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = styleId === 'noir_mystery'
      ? `rgba(4,7,16,${Math.max(dim, 0.36).toFixed(3)})`
      : styleId === 'chibi_neon'
        ? `rgba(24,14,46,${Math.max(dim * 0.95, 0.18).toFixed(3)})`
        : `rgba(12,16,28,${dim.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Subtle lower depth shadow so characters look naturally grounded
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const gg = ctx.createLinearGradient(0, H * 0.56, 0, H);
  gg.addColorStop(0, 'rgba(0,0,0,0)');
  gg.addColorStop(0.6, 'rgba(8,10,18,0.22)');
  gg.addColorStop(1, 'rgba(6,8,15,0.58)');
  ctx.fillStyle = gg;
  ctx.fillRect(0, H * 0.56, W, H * 0.44);
  ctx.restore();
  return true;
}

// -------------------- 7. MAIN PURE FRAME RENDERER --------------------
export function renderMagicalFrame(ctx, opts) {
  const {
    t = 0,
    sceneIndex = 0,
    scene = null,
    sceneStart = 0,
    sceneEnd = 4,
    styleId = 'magical_cartoon',
    seed = 101,
    title = '',
    showCaption = true,
    captionWords = [],
    isCompare = false,
    leftLabel = '',
    rightLabel = '',
    font = FONT_BN,
    customBg = null,
    talk = 0,
    dvSceneName = '',
  } = opts;

  const sc = scene || buildAutoStoryboard(['Preview'], { seed }).scenes[0];
  const resolvedDvScene = dvSceneName || sc.dvScene || (typeof window !== 'undefined' && typeof window.DETECT_STORY_SCENE === 'function' ? window.DETECT_STORY_SCENE(sc.narration || '') : '');
  const resolvedRole = sc.role || (typeof window !== 'undefined' && typeof window.DETECT_STORY_ROLE === 'function' ? window.DETECT_STORY_ROLE(sc.narration || '') : '');
  const f = Math.round(t * FPS);
  const fLocal = Math.max(0, Math.round((t - sceneStart) * FPS));
  const dur = Math.max(0.4, sceneEnd - sceneStart);
  const u = clamp((t - sceneStart) / dur, 0, 1);

  // Dispatch brand-new Craft styles (Paper-Cut Collage & Watercolor Ink) strictly locked
  if (styleId === 'paper_cut' || styleId === 'watercolor_ink') {
    renderCraftFrame(ctx, {
      t,
      sceneIndex,
      scene: sc,
      sceneStart,
      sceneEnd,
      styleId,
      seed,
      title,
      showCaption,
      captionWords,
      font,
      customBg,
      talk,
      dvSceneName: resolvedDvScene,
      roleHint: resolvedRole,
    });
    return;
  }

  // Dispatch strictly locked, distinct rich character + world + prop + FX renderers for Stick-Toon, Chibi, and Noir
  if (styleId === 'stick_toon' || styleId === 'chibi_neon' || styleId === 'noir_mystery') {
    const styleSetting = mapStorySettingToStyleSetting(sc.setting, sc.narration, styleId, seed, sceneIndex);

    let camZoom = sc.shot === 'closeup' ? 1.14 : sc.shot === 'wide' ? 0.94 : 1.02;
    let camX = 0;
    let camY = 0;
    if (sc.camera === 'push_in') camZoom *= lerp(1.0, 1.09, smoother(u));
    else if (sc.camera === 'pull_back') camZoom *= lerp(1.09, 1.0, smoother(u));
    else if (sc.camera === 'pan_left') camX = lerp(36, -36, easeInOut(u));
    else if (sc.camera === 'pan_right') camX = lerp(-36, 36, easeInOut(u));
    else if (sc.camera === 'shake') {
      const sk = kick(fLocal, [{ f: 2, a: 18 }, { f: 14, a: 12 }], 9);
      camX = sk[0];
      camY = sk[1];
    } else camZoom *= lerp(1.0, 1.045, u);
    if (sc.isTwist) camZoom *= lerp(1.0, 1.07, easeOut(u));

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!drawCustomBgOnStage(ctx, customBg, camX, camY, camZoom, styleId)) {
      ctx.save();
      ctx.translate(W / 2 + camX, H * 0.54 + camY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-W / 2, -H * 0.54);
      const usedRich = typeof window !== 'undefined' && typeof window.DRAW_STYLE_MATCHED_SCENE === 'function'
        && window.DRAW_STYLE_MATCHED_SCENE(ctx, resolvedDvScene, styleId, t, W, H);
      if (!usedRich) {
        drawStylizedWorld(ctx, styleSetting, styleId, seed + sceneIndex * 19, t);
      }
      ctx.restore();
    }
    ctx.translate(W / 2 + camX, H * 0.54 + camY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-W / 2, -H * 0.54);

    const actors = Array.isArray(sc.actors) && sc.actors.length ? sc.actors : [{ x: 0.5, depth: 1, facing: 1, mode: 'stand', expr: 'neutral' }];
    const groundY = styleId === 'stick_toon' && styleSetting === 'castle_yard' ? 1360 : 1495;

    // Subtle foreground/midground props & background FX behind or around actors
    drawStyledPropsAndFx(ctx, styleId, {
      prop: sc.prop || '',
      fx: (sc.fx || []).filter((fxName) => fxName === 'burst' || fxName === 'glow' || fxName === 'bird' || fxName === 'smoke'),
      setting: styleSetting,
      t,
      seed: seed + sceneIndex * 29,
      groundY,
    });
    if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
      window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'back', narration: sc.narration, setting: styleSetting, dvSceneName: resolvedDvScene, styleId, t, W, H, groundY, seed, actors });
    }

    const enterT = clamp(fLocal / 14, 0, 1);
    const enterPop = lerp(0.92, 1, spring(enterT, 10, 0.42));

    const hugScene = Boolean(sc.isHug || /hug|embrace|hold\s+tight|comfort|জড়ি|জড়ি|আলিঙ্গন|বুকে\s*টেনে|কোলে/i.test(sc.narration || ''));
    const cryScene = Boolean(sc.isCry || /cry|cried|crying|tear|sob|weep|কাঁদ|কান্না|অশ্রু|চোখের\s*জল|চোখ\s*ভিজে/i.test(sc.narration || ''));
    const renderActors = hugScene && actors.length < 2
      ? [actors[0], { ...actors[0], x: 0.59, facing: -1 }]
      : actors;

    renderActors.forEach((ac, ai) => {
      const aSeed = seed + ai * 97 + 11; // Consistent actor identity across all scenes of the same video
      const walkShift = !hugScene && ac.mode === 'walk' ? lerp(-75, 75, u) : 0;
      const ax = hugScene
        ? (ai === 0 ? 540 - 92 : 540 + 92)
        : W * clamp(ac.x ?? 0.5, 0.22, 0.78) + walkShift;
      const talkBounce = ai === 0 && talk > 0.08 ? Math.sin(t * 14) * talk * 5.5 : 0;
      const aScale = (sc.shot === 'closeup' ? 1.10 : sc.shot === 'wide' ? 0.84 : 0.98) * (ac.depth || 1) * enterPop * (ai === 0 && talk > 0.12 ? 1 + talk * 0.015 : 1);
      const bl = blinkAt(f, aSeed + sceneIndex * 5);
      const chosenPose = hugScene ? 'hug' : (cryScene && ai === 0 ? 'cry' : normalizeStyledPose(ac.mode, ac.armR, sc.isTwist, styleSetting, ai, sc.narration));
      const chosenExpr = hugScene ? 'happy' : (cryScene && ai === 0 ? 'crying' : normalizeStyledExpr(ac.expr, sc.isTwist, styleId));
      const facing = hugScene ? (ai === 0 ? 1 : -1) : (ac.facing || (renderActors.length > 1 ? (ai === 0 ? 1 : -1) : 1));
      const actorRole = ai === 0 ? resolvedRole : '';

      if (styleId === 'stick_toon') {
        const outfit = actorRole ? pickStyledRoleOutfit(STICK_OUTFITS, actorRole, seed + ai * 131 + 11) : STICK_OUTFITS[Math.floor(rng(seed + ai * 131 + 11)() * STICK_OUTFITS.length)];
        drawStickToonActor(ctx, outfit, { x: ax, y: groundY - Math.abs(talkBounce), scale: aScale, t, pose: chosenPose, expr: chosenExpr, facing, blink: bl, seed: aSeed });
      } else if (styleId === 'chibi_neon') {
        const outfit = actorRole ? pickStyledRoleOutfit(CHIBI_OUTFITS, actorRole, seed + ai * 107 + 3) : CHIBI_OUTFITS[Math.floor(rng(seed + ai * 107 + 3)() * CHIBI_OUTFITS.length)];
        drawChibiActor(ctx, outfit, { x: ax, y: groundY - Math.abs(talkBounce), scale: aScale * 1.06, t, pose: chosenPose, facing, blink: bl, expr: chosenExpr, seed: aSeed });
      } else {
        const outfit = actorRole ? pickStyledRoleOutfit(NOIR_OUTFITS, actorRole, seed + ai * 113 + 7) : NOIR_OUTFITS[Math.floor(rng(seed + ai * 113 + 7)() * NOIR_OUTFITS.length)];
        drawNoirActor(ctx, outfit, { x: ax, y: groundY - Math.abs(talkBounce), scale: aScale * 1.08, t, pose: chosenPose, facing, blink: bl, expr: chosenExpr, seed: aSeed });
      }
    });

    // Warm floating hearts between hugging characters
    if (hugScene) {
      ctx.save();
      for (let hi = 0; hi < 3; hi++) {
        const hp = (t * 0.65 + hi * 0.33) % 1;
        const hx = 540 + Math.sin(t * 2.5 + hi * 2.1) * 44;
        const hy = groundY - 460 - hp * 180;
        const hs = 18 + (hi % 2) * 8;
        ctx.globalAlpha = Math.sin(hp * Math.PI) * 0.92;
        ctx.fillStyle = hi % 2 === 0 ? '#f43f5e' : '#fb7185';
        ctx.beginPath();
        ctx.moveTo(hx, hy + hs * 0.35);
        ctx.bezierCurveTo(hx - hs, hy - hs * 0.4, hx - hs, hy - hs * 1.1, hx, hy - hs * 0.4);
        ctx.bezierCurveTo(hx + hs, hy - hs * 1.1, hx + hs, hy - hs * 0.4, hx, hy + hs * 0.35);
        ctx.fill();
      }
      ctx.restore();
    }

    // Foreground dynamic FX sprites (stars, dust/puff, splash)
    drawStyledPropsAndFx(ctx, styleId, {
      prop: '',
      fx: (sc.fx || []).filter((fxName) => fxName === 'stars' || fxName === 'puff' || fxName === 'dust' || fxName === 'splash'),
      setting: styleSetting,
      t,
      seed: seed + sceneIndex * 41,
      groundY,
    });
    if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
      window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'front', narration: sc.narration, setting: styleSetting, dvSceneName: resolvedDvScene, styleId, t, W, H, groundY, seed, actors: renderActors });
    }

    ctx.restore();

    // Subtle vignette
    const vg = ctx.createRadialGradient(540, 880, 420, 540, 960, 1260);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, styleId === 'noir_mystery' ? 'rgba(0,0,0,0.48)' : 'rgba(0,0,0,0.20)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // Flash on twist / time jump
    if ((sc.timeJump && fLocal < 5) || (sc.isTwist && fLocal < 4)) {
      ctx.save();
      ctx.globalAlpha = (1 - fLocal / 5) * 0.72;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // Optional top compare badge or clean title
    if (isCompare && (leftLabel || rightLabel)) {
      ctx.save();
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(70, 88, 940, 108, 22);
      ctx.fill();
      ctx.stroke();
      ctx.font = `800 44px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(leftLabel || 'A', 300, 142);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('VS', 540, 142);
      ctx.fillStyle = '#fb923c';
      ctx.fillText(rightLabel || 'B', 780, 142);
      ctx.restore();
    } else if (title) {
      ctx.save();
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.strokeStyle = styleId === 'chibi_neon' ? '#38bdf8' : styleId === 'noir_mystery' ? '#fbbf24' : '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(96, 86, 888, 92, 18);
      ctx.fill();
      ctx.stroke();
      ctx.font = `800 42px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(title).slice(0, 32), 540, 132);
      ctx.restore();
    }

    // Bold single-word viral caption for Stick-Toon / karaoke caption for others
    if (showCaption && Array.isArray(captionWords) && captionWords.length) {
      if (styleId === 'stick_toon') {
        drawBoldViralCaption(ctx, t, captionWords, font);
      } else {
        drawMagicalCaption(ctx, t, captionWords, font);
      }
    }
    return;
  }

  const pal = getStylePalette(styleId, sc.light, sc.setting);
  const shotScale = sc.shot === 'closeup' ? 1.18 : sc.shot === 'wide' ? 0.90 : sc.shot === 'insert' ? 1.12 : 1.0;

  // Camera motion (nothing is static!)
  let camX = 0;
  let camY = 0;
  let camZoom = shotScale;
  let camRoll = 0;

  if (sc.camera === 'push_in') {
    camZoom = shotScale * lerp(1.0, 1.10, smoother(u));
    camY = lerp(0, -18, u);
  } else if (sc.camera === 'pull_back') {
    camZoom = shotScale * lerp(1.10, 1.0, smoother(u));
  } else if (sc.camera === 'pan_left') {
    camX = lerp(45, -45, easeInOut(u));
  } else if (sc.camera === 'pan_right') {
    camX = lerp(-45, 45, easeInOut(u));
  } else if (sc.camera === 'shake') {
    const sk = kick(fLocal, [{ f: 2, a: 22 }, { f: 14, a: 14 }], 9);
    camX = sk[0];
    camY = sk[1];
  } else {
    camZoom = shotScale * lerp(1.0, 1.045, u);
  }
  if (sc.isTwist) {
    camZoom *= lerp(1.0, 1.09, easeOut(u));
    camRoll = lerp(0, 0.065, easeOut(u)); // ~3.7 deg twist roll
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const usingCustomBg = drawCustomBgOnStage(ctx, customBg, camX, camY, camZoom, styleId);

  // Apply camera transform
  ctx.translate(W / 2 + camX, H * 0.56 + camY);
  ctx.rotate(camRoll);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-W / 2, -H * 0.56);

  const groundY = 1280;
  if (!usingCustomBg) {
    // Layer 1: Sky Gradient
    const sky = ctx.createLinearGradient(0, -120, 0, 1260);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.55, pal.skyMid);
    sky.addColorStop(1, pal.skyHor);
    ctx.fillStyle = sky;
    ctx.fillRect(-300, -300, W + 600, H + 600);

    // Sun / Moon / Stars
    if (pal.skyTop === '#080e26' || pal.skyTop === '#040714' || sc.setting === 'night_sky') {
      drawStarsLayer(ctx, seed + sceneIndex * 11, t, 0.95);
      ctx.save();
      ctx.fillStyle = pal.sunCol;
      ctx.beginPath();
      ctx.arc(820, 320, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.skyTop;
      ctx.beginPath();
      ctx.arc(848, 304, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const sunY = sc.light === 'golden' || styleId === 'cinematic_golden' ? 680 : 340;
      const sunGlow = ctx.createRadialGradient(540, sunY, 30, 540, sunY, 310);
      sunGlow.addColorStop(0, pal.sunCol);
      sunGlow.addColorStop(0.35, 'rgba(255,235,170,0.45)');
      sunGlow.addColorStop(1, 'rgba(255,235,170,0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, sunY - 320, W, 640);
      ctx.fillStyle = pal.sunCol;
      ctx.beginPath();
      ctx.arc(540, sunY, 82, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painted Clouds (parallax slow)
    if (sc.setting !== 'lab') {
      const cl1 = getTex('cloud_1', () => cloudCanvas(11));
      const cl2 = getTex('cloud_2', () => cloudCanvas(22));
      if (cl1 && cl2) {
        ctx.save();
        ctx.globalAlpha = sc.light === 'night' || styleId === 'dark_mystery' ? 0.22 : 0.86;
        const cx1 = ((t * 14 + seed) % (W + 520)) - 260;
        const cx2 = ((t * 9 + seed + 480) % (W + 520)) - 260;
        ctx.drawImage(cl1, cx1, 210, 420, 210);
        ctx.drawImage(cl2, cx2, 360, 360, 180);
        ctx.restore();
      }
    }

    // Layer 2: Far Hills (slight blur on close-ups)
    ctx.save();
    if (sc.shot === 'closeup') ctx.filter = 'blur(3px)';
    drawHills(ctx, 930, 130, pal.farHill, null, -camX * 0.28, seed + 1, 14);
    drawHills(ctx, 1070, 95, pal.midHill, INK, -camX * 0.45, seed + 9, 16);
    ctx.restore();

    // Layer 3: Mid Buildings / Trees / Setting Props
    drawMidProps(ctx, sc.setting, pal, seed + sceneIndex * 17, -camX * 0.65, groundY, styleId);

    // Layer 4: Ground
    drawGround(ctx, sc.setting, pal, seed, -camX * 0.85, groundY);
  }

  if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
    window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'back', narration: sc.narration, setting: sc.setting, dvSceneName: resolvedDvScene, styleId: 'magical_cartoon', t, W, H, groundY: groundY + 100, seed, actors: sc.actors || [] });
  }
  // Layer 5: Characters (exact 600x1000 Appendix space, soles at y = 975)
  const sortedActors = [...(sc.actors || [])].sort((a, b) => (a.depth || 1) - (b.depth || 1));
  const actorScaleBase = sc.shot === 'closeup' ? 1.05 : sc.shot === 'wide' ? 0.72 : 0.88;
  const charLightAngle = -Math.PI * 0.68;

  for (let ai = 0; ai < sortedActors.length; ai++) {
    const ac = sortedActors[ai];
    const outfit = OUTFIT_POOL[ac.outfit] || BASE_CAST.VIL_1;
    const actorSeed = seed + ai * 31 + 7;
    const idl = idle(f, actorSeed);
    const bl = blinkAt(f, actorSeed);
    const charScale = actorScaleBase * (ac.depth || 1);

    // Subtle entrance spring on scene change
    const enterT = clamp(fLocal / 14, 0, 1);
    const enterPop = lerp(0.92, 1, spring(enterT, 10, 0.42));
    const walkShift = ac.mode === 'walk' ? lerp(-85, 85, u) : 0;

    const footX = sc.isHug ? (ai === 0 ? 540 - 92 : 540 + 92) : (W * ac.x + walkShift);
    const footY = groundY + 75 + (ac.depth - 1) * 140;

    // Soft contact shadow under soles
    ctx.save();
    ctx.fillStyle = 'rgba(20,14,26,0.34)';
    ctx.beginPath();
    ctx.ellipse(footX, footY, 96 * charScale, 22 * charScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw character in 600x1000 design space
    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(charScale * enterPop, charScale * enterPop);
    if (ac.view === 'side' && ac.facing === -1) {
      ctx.scale(-1, 1);
    }
    ctx.translate(-300, -975);
    const p = new Pen(ctx);
    const nod = sc.isTwist ? 3.5 * Math.sin(f * 0.25) : 0;
    if (ac.view === 'side') {
      const hammerK = ac.mode === 'hammer' ? 0.5 + 0.5 * Math.sin(t * 7.5) : 0;
      bodySideX(p, outfit, {
        phase: ac.mode === 'walk' ? t * 1.45 : 0,
        expr: ac.expr,
        mode: ac.mode === 'sit' ? 'stand' : ac.mode,
        blink: bl,
        k: hammerK,
        stride: 0.9,
        light: charLightAngle,
        seed: actorSeed,
        pot: ac.pot,
      });
    } else {
      bodyFrontX(p, outfit, {
        expr: ac.expr,
        look: ac.facing * 0.45,
        blink: bl,
        light: charLightAngle,
        facing: ac.facing,
        seed: actorSeed,
        mode: ac.mode === 'sit' ? 'sit' : 'stand',
        tilt: idl.tilt,
        headTilt: idl.head + nod,
        armL: ac.armL,
        armR: ac.armR,
        hammer: ac.armR === 'shoulder' ? 'shoulder' : null,
        swirl: ac.armR === 'temple' ? (t * 0.8) % 1 : -1,
        bob: idl.bob * 200,
        pot: ac.pot,
      });
    }
    ctx.restore();

    // Animated tears for crying characters in Magical Bean-Head mode
    if (ac.isCry || (sc.isCry && ai === 0)) {
      ctx.save();
      for (const s of [-1, 1]) {
        const tx = footX + s * 28 * charScale;
        const ty = footY - 640 * charScale;
        for (let d = 0; d < 2; d++) {
          const dp = (t * 2.0 + d * 0.5) % 1;
          ctx.fillStyle = `rgba(125,211,252,${(1 - dp * 0.7).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(tx, ty + dp * 64 * charScale, 7 * charScale, 11 * charScale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // Floating warm hearts on hug scenes in Magical Bean-Head mode
  if (sc.isHug) {
    ctx.save();
    for (let hi = 0; hi < 3; hi++) {
      const hp = (t * 0.65 + hi * 0.33) % 1;
      const hx = 540 + Math.sin(t * 2.4 + hi * 2.0) * 44;
      const hy = groundY - 480 - hp * 170;
      const hs = 18 + (hi % 2) * 8;
      ctx.globalAlpha = Math.sin(hp * Math.PI) * 0.92;
      ctx.fillStyle = hi % 2 === 0 ? '#f43f5e' : '#fb7185';
      ctx.beginPath();
      ctx.moveTo(hx, hy + hs * 0.35);
      ctx.bezierCurveTo(hx - hs, hy - hs * 0.4, hx - hs, hy - hs * 1.1, hx, hy - hs * 0.4);
      ctx.bezierCurveTo(hx + hs, hy - hs * 1.1, hx + hs, hy - hs * 0.4, hx, hy + hs * 0.35);
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional static prop accent (full 18-prop library across all styles)
  if (sc.prop === 'pot') {
    drawFxSprite(ctx, 'prop_pot', 300, 320, (p) => fxPot(p), 120, groundY - 40, 125, 134, 0.95);
  } else if (sc.prop === 'hammer') {
    drawFxSprite(ctx, 'prop_ham', 420, 300, (p) => fxHammerProp(p), 760, groundY + 10, 175, 125, 0.95);
  } else if (sc.prop) {
    drawStyledPropsAndFx(ctx, 'magical_cartoon', { prop: sc.prop, fx: [], setting: sc.setting, t, seed, groundY: groundY + 115 });
  }
  if (typeof window !== 'undefined' && typeof window.DRAW_SHARED_STORY_ASSETS === 'function') {
    window.DRAW_SHARED_STORY_ASSETS(ctx, { phase: 'front', narration: sc.narration, setting: sc.setting, dvSceneName: resolvedDvScene, styleId: 'magical_cartoon', t, W, H, groundY: groundY + 100, seed, actors: sc.actors || [] });
  }

  // Layer 6: FX Sprites
  const fxList = sc.fx || [];
  if (fxList.includes('burst')) {
    drawFxSprite(ctx, 'fx_burst', 500, 500, (p) => fxBurst(p, (u * 1.4) % 1), 290, 520, 500, 500, 0.85);
  }
  if (fxList.includes('splash')) {
    drawFxSprite(ctx, 'fx_splash', 800, 800, (p) => fxSplash(p, (t * 0.7) % 1), 240, 820, 600, 600, 0.9);
  }
  if (fxList.includes('puff') || fxList.includes('dust')) {
    drawFxSprite(ctx, 'fx_puff', 300, 300, (p) => fxPuff(p, (t * 0.9) % 1), 110, 1180, 260, 260, 0.75);
  }
  if (fxList.includes('stars')) {
    drawFxSprite(ctx, 'fx_stars', 420, 210, (p) => fxStars(p, (t * 0.8) % 1), 330, 520, 420, 210, 0.95);
  }
  if (fxList.includes('smoke')) {
    drawFxSprite(ctx, 'fx_smoke', 300, 600, (p) => fxSmoke(p, (t * 0.35) % 1), 120, 430, 260, 520, 0.65);
  }
  if (fxList.includes('bird')) {
    const bx = ((t * 140 + sceneIndex * 230) % (W + 300)) - 150;
    drawFxSprite(ctx, 'fx_bird', 200, 100, (p) => fxBird(p, (t * 2.4) % 1), bx, 310 + Math.sin(t * 2) * 28, 120, 60, 0.82);
  }
  if (fxList.includes('glow')) {
    drawFxSprite(ctx, 'fx_glow', 256, 256, (p) => fxGlow(p), 380, 520, 320, 320, 0.42);
  }

  ctx.restore();

  // Style Atmosphere Overlay + Vignette
  if (pal.tintAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = pal.tintAlpha;
    ctx.fillStyle = pal.tintCol;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(540, 880, 420, 540, 960, 1260);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, pal.vig || 'rgba(0,0,0,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // 6-frame white flash on time jump or twist
  if ((sc.timeJump && fLocal < 6) || (sc.isTwist && fLocal < 4)) {
    ctx.save();
    ctx.globalAlpha = (1 - fLocal / 6) * 0.85;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Comparison top badge when mode === 'compare'
  if (isCompare && (leftLabel || rightLabel)) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(70, 88, 940, 108, 22);
    ctx.fill();
    ctx.stroke();
    ctx.font = `700 44px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(leftLabel || 'A', 300, 142);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('VS', 540, 142);
    ctx.fillStyle = '#fb923c';
    ctx.fillText(rightLabel || 'B', 780, 142);
    ctx.restore();
  } else if (title) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,23,38,0.84)';
    ctx.strokeStyle = '#f5b041';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(96, 86, 888, 98, 20);
    ctx.fill();
    ctx.stroke();
    ctx.font = `700 44px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(String(title).slice(0, 32), 540, 136);
    ctx.restore();
  }

  // Optional word-highlighted karaoke caption (user toggled)
  if (showCaption && Array.isArray(captionWords) && captionWords.length) {
    drawMagicalCaption(ctx, t, captionWords, font);
  }
}

function drawMagicalCaption(ctx, t, words, font) {
  const size = 62;
  const gap = 18;
  const lh = 84;
  ctx.save();
  ctx.font = `700 ${size}px ${font}`;
  const measured = words.map((w) => ({ ...w, ww: ctx.measureText(w.w).width }));
  const rows = [];
  let cur = [];
  let curW = 0;
  for (const w of measured) {
    const add = cur.length ? gap + w.ww : w.ww;
    if (cur.length && curW + add > 880) {
      rows.push(cur);
      cur = [w];
      curW = w.ww;
    } else {
      cur.push(w);
      curW += add;
    }
  }
  if (cur.length) rows.push(cur);
  const shown = rows.slice(0, 2);

  const gr = ctx.createLinearGradient(0, 1440, 0, 1920);
  gr.addColorStop(0, 'rgba(10,14,24,0)');
  gr.addColorStop(0.5, 'rgba(10,14,24,0.44)');
  gr.addColorStop(1, 'rgba(10,14,24,0.72)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 1440, W, 480);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  shown.forEach((r, ri) => {
    const tot = r.reduce((s, w) => s + w.ww, 0) + gap * (r.length - 1);
    let x = 540 - tot / 2;
    const y = 1605 + (ri - (shown.length - 1) / 2) * lh;
    for (const w of r) {
      const isNow = t >= w.t0 && t < w.t1;
      const done = t >= w.t1;
      ctx.save();
      ctx.translate(x + w.ww / 2, y);
      if (isNow) ctx.scale(1.08, 1.08);
      ctx.globalAlpha = isNow || done ? 1 : 0.72;
      ctx.strokeText(w.w, 0, 0);
      ctx.fillStyle = isNow ? '#fde047' : '#ffffff';
      ctx.fillText(w.w, 0, 0);
      ctx.restore();
      x += w.ww + gap;
    }
  });
  ctx.restore();
}

// -------------------- 8. STORYBOARD PREVIEW STRIP --------------------
export function renderSceneThumbDataUrl(scene, styleId, seed, idx, w = 135, h = 240, customBg = null) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  renderMagicalFrame(g, {
    t: 0.9,
    sceneIndex: idx,
    scene,
    sceneStart: 0,
    sceneEnd: 3.5,
    styleId,
    seed,
    showCaption: false,
    customBg,
  });
  const thumb = document.createElement('canvas');
  thumb.width = w;
  thumb.height = h;
  thumb.getContext('2d').drawImage(c, 0, 0, w, h);
  return thumb.toDataURL('image/jpeg', 0.82);
}

// -------------------- 9. THUMBNAIL PNG DOWNLOAD (Bottom 22% & Right 14% safe) --------------------
export function downloadMagicalThumbnail(opts) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  renderMagicalFrame(g, {
    ...opts,
    t: 0.7,
    sceneIndex: 0,
    sceneStart: 0,
    sceneEnd: 3.5,
    title: '',
    showCaption: false,
  });

  // 2-3 word bold hook text at top (keeping bottom 22% and right 14% completely free)
  const hookWords = String(opts.hookText || opts.title || 'অবাক করা গল্প!')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(' ');
  g.save();
  g.font = `800 94px ${FONT_BN}`;
  g.textAlign = 'left';
  g.textBaseline = 'top';
  g.lineJoin = 'round';
  g.lineWidth = 22;
  g.strokeStyle = INK;
  const maxTextW = W * 0.82; // Keep right 14%+ free
  const words = hookWords.split(' ');
  let line = '';
  let y = 130;
  for (const wd of words) {
    const test = line ? line + ' ' + wd : wd;
    if (line && g.measureText(test).width > maxTextW) {
      g.strokeText(line, 64, y);
      g.fillStyle = '#fde047';
      g.fillText(line, 64, y);
      line = wd;
      y += 110;
    } else {
      line = test;
    }
  }
  if (line) {
    g.strokeText(line, 64, y);
    g.fillStyle = '#fde047';
    g.fillText(line, 64, y);
  }
  g.restore();

  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `klorix-reel-thumbnail-${Date.now()}.png`;
  a.click();
}

// -------------------- 10. PROCEDURAL WEBAUDIO MUSIC & SFX MIXER --------------------
function measureVoiceRms(buf) {
  const ch = buf.getChannelData(0);
  let sum = 0;
  let count = 0;
  for (let i = 0; i < ch.length; i += 4) {
    const v = ch[i];
    if (Math.abs(v) > 0.015) {
      sum += v * v;
      count++;
    }
  }
  return count > 0 ? Math.sqrt(sum / count) : 0.08;
}

export async function mixVoiceWithMusicAndSfx(voiceBuf, times, storyboard) {
  if (!voiceBuf || typeof OfflineAudioContext === 'undefined') return voiceBuf;
  const sr = voiceBuf.sampleRate;
  const dur = voiceBuf.duration;
  const totalLen = Math.ceil(sr * dur);
  const off = new OfflineAudioContext(2, totalLen, sr);

  // Voice track (untouched timing & pitch!)
  const vSrc = off.createBufferSource();
  vSrc.buffer = voiceBuf;
  vSrc.connect(off.destination);
  vSrc.start(0);

  // Music level locked at -6 dB relative to voice RMS (50%)
  const vRms = measureVoiceRms(voiceBuf);
  const musicGainVal = clamp(vRms * 0.38, 0.03, 0.14);
  const sfxGainVal = clamp(vRms * 0.42, 0.04, 0.18);

  const scenes = storyboard?.scenes || [];
  const twistIdx = scenes.findIndex((s) => s.isTwist);
  const twistTime = twistIdx >= 0 && times?.[twistIdx] ? times[twistIdx].s : dur * 0.78;

  // Gentle loop: soft kick/snare pulse + plucked bass + warm pad (stops at twist -> low drone)
  const musicBus = off.createGain();
  musicBus.gain.setValueAtTime(musicGainVal, 0);
  musicBus.gain.setValueAtTime(musicGainVal, Math.max(0, twistTime - 0.12));
  musicBus.gain.linearRampToValueAtTime(0.002, twistTime + 0.08);
  musicBus.connect(off.destination);

  const bassFreqs = [130.81, 146.83, 164.81, 146.83, 110.0, 130.81];
  const step = 0.55;
  for (let i = 0; i * step < twistTime; i++) {
    const t0 = i * step;
    // Soft kick every 2 beats
    if (i % 2 === 0) {
      const kOsc = off.createOscillator();
      const kG = off.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(115, t0);
      kOsc.frequency.exponentialRampToValueAtTime(42, t0 + 0.14);
      kG.gain.setValueAtTime(0.55, t0);
      kG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      kOsc.connect(kG);
      kG.connect(musicBus);
      kOsc.start(t0);
      kOsc.stop(t0 + 0.2);
    }
    // Plucked bass
    const bOsc = off.createOscillator();
    const bG = off.createGain();
    bOsc.type = 'triangle';
    bOsc.frequency.setValueAtTime(bassFreqs[i % bassFreqs.length], t0);
    bG.gain.setValueAtTime(0.28, t0);
    bG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
    bOsc.connect(bG);
    bG.connect(musicBus);
    bOsc.start(t0);
    bOsc.stop(t0 + 0.38);
  }

  // Low dramatic drone after twist
  if (twistTime < dur - 0.3) {
    const dOsc = off.createOscillator();
    const dG = off.createGain();
    dOsc.type = 'sine';
    dOsc.frequency.setValueAtTime(65.41, twistTime);
    dG.gain.setValueAtTime(0.001, twistTime);
    dG.gain.linearRampToValueAtTime(musicGainVal * 0.9, twistTime + 0.15);
    dG.gain.exponentialRampToValueAtTime(0.001, dur);
    dOsc.connect(dG);
    dG.connect(off.destination);
    dOsc.start(twistTime);
    dOsc.stop(dur);
  }

  // Scene SFX hits
  scenes.forEach((sc, idx) => {
    const t0 = times?.[idx]?.s;
    if (typeof t0 !== 'number') return;
    const sfx = sc.sfx || [];
    if (!sfx.length) return;
    const sOsc = off.createOscillator();
    const sG = off.createGain();
    if (sfx.includes('sting')) {
      sOsc.type = 'sawtooth';
      sOsc.frequency.setValueAtTime(196, t0);
      sOsc.frequency.exponentialRampToValueAtTime(98, t0 + 0.55);
      sG.gain.setValueAtTime(sfxGainVal * 0.75, t0);
      sG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      sOsc.connect(sG);
      sG.connect(off.destination);
      sOsc.start(t0);
      sOsc.stop(t0 + 0.68);
    } else if (sfx.includes('ting')) {
      sOsc.type = 'sine';
      sOsc.frequency.setValueAtTime(880, t0);
      sOsc.frequency.exponentialRampToValueAtTime(1320, t0 + 0.12);
      sG.gain.setValueAtTime(sfxGainVal * 0.45, t0);
      sG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      sOsc.connect(sG);
      sG.connect(off.destination);
      sOsc.start(t0);
      sOsc.stop(t0 + 0.34);
    } else if (sfx.includes('whoosh') || sfx.includes('splash')) {
      sOsc.type = 'triangle';
      sOsc.frequency.setValueAtTime(sfx.includes('splash') ? 320 : 210, t0);
      sOsc.frequency.exponentialRampToValueAtTime(90, t0 + 0.24);
      sG.gain.setValueAtTime(sfxGainVal * 0.45, t0);
      sG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      sOsc.connect(sG);
      sG.connect(off.destination);
      sOsc.start(t0);
      sOsc.stop(t0 + 0.3);
    }
  });

  try {
    return await off.startRendering();
  } catch {
    return voiceBuf;
  }
}

// Expose global API for classic scripts in Reels_Maker_Studio_7bdd44b1.html
window.MAGICAL_STORY = {
  ANIM_STYLES,
  OUTFIT_KEYS,
  buildAutoStoryboard,
  sanitizeStoryboard,
  renderMagicalFrame,
  renderSceneThumbDataUrl,
  downloadMagicalThumbnail,
  mixVoiceWithMusicAndSfx,
};
