// KeyRush — Interactive Typing Speed Game & Live Ranking Arena for KLORIX TECH
// Self-contained ES module: zero build step, Light & Dark theme aware, Canvas 60fps + Web Audio SFX.
// Modes: Key Rain (falling letters/words game), Reflex Hit (instant reaction drill), Speed Test (30s/60s/120s WPM/CPS test).
// Persistence: localStorage (player profile, tier rank, top-20 leaderboard, weak-key stats).

const STATS_KEY = 'klorix_keyrush_stats_v1';
const BOARD_KEY = 'klorix_keyrush_ranking_v1';
const PREFS_KEY = 'klorix_keyrush_prefs_v1';

const RANK_TIERS = [
  { id: 'legend', label: 'Legend', bn: 'লিজেন্ড', minWpm: 90, color: '#f43f5e', bg: 'rgba(244,63,94,0.14)', border: 'rgba(244,63,94,0.45)', icon: '👑' },
  { id: 'turbo', label: 'Turbo', bn: 'টার্বো', minWpm: 70, color: '#a855f7', bg: 'rgba(168,85,247,0.14)', border: 'rgba(168,85,247,0.45)', icon: '⚡' },
  { id: 'striker', label: 'Striker', bn: 'স্ট্রাইকার', minWpm: 50, color: '#0ea5e9', bg: 'rgba(14,165,233,0.14)', border: 'rgba(14,165,233,0.45)', icon: '💎' },
  { id: 'sprinter', label: 'Sprinter', bn: 'স্প্রিন্টার', minWpm: 35, color: '#f59e0b', bg: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.45)', icon: '🔥' },
  { id: 'learner', label: 'Learner', bn: 'লার্নার', minWpm: 20, color: '#10b981', bg: 'rgba(16,185,129,0.14)', border: 'rgba(16,185,129,0.45)', icon: '🥈' },
  { id: 'rookie', label: 'Rookie', bn: 'রুকি', minWpm: 0, color: '#64748b', bg: 'rgba(100,116,139,0.14)', border: 'rgba(100,116,139,0.45)', icon: '🥉' },
];

function getTierForWpm(wpm) {
  const n = Math.max(0, Number(wpm) || 0);
  return RANK_TIERS.find((t) => n >= t.minWpm) || RANK_TIERS[RANK_TIERS.length - 1];
}

function getNextTierInfo(wpm) {
  const n = Math.max(0, Number(wpm) || 0);
  const current = getTierForWpm(n);
  const idx = RANK_TIERS.findIndex((t) => t.id === current.id);
  if (idx <= 0) return { current, next: null, pct: 100, need: 0 };
  const next = RANK_TIERS[idx - 1];
  const span = Math.max(1, next.minWpm - current.minWpm);
  const pct = Math.min(100, Math.max(0, Math.round(((n - current.minWpm) / span) * 100)));
  return { current, next, pct, need: Math.max(1, Math.ceil(next.minWpm - n)) };
}

const PACKS = {
  letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  homerow: 'ASDFGHJKL'.split(''),
  words_en: [
    'time', 'fast', 'type', 'code', 'play', 'word', 'rush', 'flow', 'star', 'fire',
    'speed', 'sharp', 'brain', 'flash', 'power', 'boost', 'click', 'focus', 'light', 'track',
    'quick', 'brown', 'jumps', 'magic', 'dream', 'build', 'smart', 'brave', 'clean', 'shift',
    'space', 'enter', 'cloud', 'storm', 'laser', 'pulse', 'orbit', 'pixel', 'scale', 'spark',
    'motion', 'target', 'typing', 'rocket', 'sprint', 'rhythm', 'streak', 'planet', 'future', 'master',
    'hunter', 'shadow', 'breeze', 'bridge', 'window', 'screen', 'stream', 'matrix', 'vector', 'signal',
    'studio', 'design', 'script', 'launch', 'render', 'system', 'energy', 'smooth', 'silent', 'winner',
  ],
  words_bn: [
    'আম', 'জাম', 'বই', 'মন', 'পথ', 'ফল', 'দিন', 'রাত', 'জল', 'ফুল',
    'আকাশ', 'বাতাস', 'নদী', 'সাগর', 'পাহাড়', 'মানুষ', 'বাংলা', 'সকাল', 'দুপুর', 'বিকাল',
    'স্বপ্ন', 'সাহস', 'গতি', 'শক্তি', 'আলোক', 'হাসি', 'খুশি', 'বন্ধু', 'শিক্ষা', 'কাজ',
    'সময়', 'সত্য', 'নতুন', 'সুন্দর', 'সবুজ', 'দেশ', 'মাটি', 'পাখি', 'তারা', 'চাঁদ',
    'সূর্য', 'মেঘ', 'বৃষ্টি', 'কবিতা', 'গল্প', 'গান', 'ছবি', 'জীবন', 'লক্ষ্য', 'জয়',
  ],
  code: [
    'const', 'let', 'var', 'func', 'async', 'await', 'return', 'import', 'export', 'class',
    'true', 'false', 'null', 'void', 'type', 'map', 'filter', 'reduce', 'fetch', 'catch',
    'try', 'throw', 'break', 'else', 'while', 'yield', 'super', 'this', 'json', 'node',
    'react', 'vite', 'html', 'css', 'grid', 'flex', 'state', 'props', 'hook', 'api',
  ],
};

const TEST_PASSAGES_EN = [
  'Practice builds rhythm and rhythm builds real speed. Keep your eyes on the next word instead of looking down at the keyboard. Breathe evenly, tap every key lightly, and trust your fingers to find their home row automatically. Accuracy always comes first because fixing mistakes costs twice the time of pressing the right letter.',
  'Speed typing is a calm game of focus and momentum. When you stay relaxed, your hands glide smoothly from letter to letter without hesitation. Start slow enough to keep accuracy above ninety five percent, then let your pace climb naturally every single day. Small focused sessions beat long tired marathons every time.',
  'Great developers and writers treat their keyboard like a musical instrument. Short daily sprints sharpen muscle memory, lower reaction time, and turn ordinary thoughts into clean words on screen in seconds. Track your best words per minute, practice your weakest keys, and watch your rank climb higher with each new run.',
  'Every champion started at the beginner tier with clumsy fingers and low scores. The secret behind rapid improvement is consistent practice and honest feedback. Look at which keys slow down your combo, isolate them during warm up, and return to timed tests with a fresh mind ready to break your personal record.',
];

const TEST_PASSAGES_BN = [
  'নিয়মিত টাইপিং চর্চা করলে আঙুলে দ্রুত ছন্দ তৈরি হয়। কিবোর্ডের দিকে না তাকিয়ে স্ক্রিনের পরের শব্দের দিকে নজর রাখুন। ধীরে শুরু করে নির্ভুলতা ধরে রাখুন, তারপর আস্তে আস্তে গতি বাড়ান। প্রতিদিন মাত্র দশ মিনিট অনুশীলন করলেই কয়েক সপ্তাহের মধ্যে আপনার টাইপিং স্পিড দ্বিগুণ হয়ে যাবে।',
  'ভালো টাইপিং গতি মানে শুধু দ্রুত আঙুল চালানো নয়, বরং কম ভুল করে একটানা লিখে যাওয়া। একটি ভুল সংশোধন করতে গেলে অনেকটা সময় নষ্ট হয়। তাই প্রতিটি অক্ষরে শান্তভাবে চাপ দিন এবং যে অক্ষরগুলো বারবার ভুল হচ্ছে সেগুলো আলাদা করে অনুশীলন করুন।',
  'বাংলা ও ইংরেজি দুই ভাষাতেই দ্রুত লিখতে পারা আজকের দিনে দারুণ একটি দক্ষতা। ছাত্র, ফ্রিল্যান্সার, লেখক কিংবা প্রোগ্রামার সবার জন্যই এটি প্রতিদিন অনেক সময় বাঁচিয়ে দেয়। নিজের সেরা স্কোর ভেঙে নতুন র‍্যাঙ্ক অর্জন করতে এখনই একটি স্পিড টেস্ট শুরু করুন।',
];

// Finger zone definitions: color-coded separately for Left Hand vs Right Hand
const FINGER_ZONES = {
  lp: { side: 'left',  label: 'বাম কনিষ্ঠা', en: 'Left Pinky',   color: '#f43f5e', softLight: 'bg-rose-50 border-rose-300 text-rose-700',       softDark: 'dark:bg-rose-500/15 dark:border-rose-500/45 dark:text-rose-200',       activeCls: 'bg-rose-500 border-rose-300 text-white shadow-lg shadow-rose-500/45 ring-2 ring-rose-300' },
  lr: { side: 'left',  label: 'বাম অনামিকা', en: 'Left Ring',    color: '#f59e0b', softLight: 'bg-amber-50 border-amber-300 text-amber-800',    softDark: 'dark:bg-amber-500/15 dark:border-amber-500/45 dark:text-amber-200',    activeCls: 'bg-amber-500 border-amber-300 text-white shadow-lg shadow-amber-500/45 ring-2 ring-amber-300' },
  lm: { side: 'left',  label: 'বাম মধ্যমা',   en: 'Left Middle',  color: '#10b981', softLight: 'bg-emerald-50 border-emerald-300 text-emerald-800', softDark: 'dark:bg-emerald-500/15 dark:border-emerald-500/45 dark:text-emerald-200', activeCls: 'bg-emerald-500 border-emerald-300 text-white shadow-lg shadow-emerald-500/45 ring-2 ring-emerald-300' },
  li: { side: 'left',  label: 'বাম তর্জনী',  en: 'Left Index',   color: '#06b6d4', softLight: 'bg-cyan-50 border-cyan-300 text-cyan-800',       softDark: 'dark:bg-cyan-500/15 dark:border-cyan-500/45 dark:text-cyan-200',       activeCls: 'bg-cyan-500 border-cyan-300 text-white shadow-lg shadow-cyan-500/45 ring-2 ring-cyan-300' },
  ri: { side: 'right', label: 'ডান তর্জনী',  en: 'Right Index',  color: '#0ea5e9', softLight: 'bg-sky-50 border-sky-300 text-sky-800',          softDark: 'dark:bg-sky-500/15 dark:border-sky-500/45 dark:text-sky-200',          activeCls: 'bg-sky-500 border-sky-300 text-white shadow-lg shadow-sky-500/45 ring-2 ring-sky-300' },
  rm: { side: 'right', label: 'ডান মধ্যমা',   en: 'Right Middle', color: '#3b82f6', softLight: 'bg-blue-50 border-blue-300 text-blue-800',       softDark: 'dark:bg-blue-500/15 dark:border-blue-500/45 dark:text-blue-200',       activeCls: 'bg-blue-500 border-blue-300 text-white shadow-lg shadow-blue-500/45 ring-2 ring-blue-300' },
  rr: { side: 'right', label: 'ডান অনামিকা', en: 'Right Ring',   color: '#6366f1', softLight: 'bg-indigo-50 border-indigo-300 text-indigo-800', softDark: 'dark:bg-indigo-500/15 dark:border-indigo-500/45 dark:text-indigo-200', activeCls: 'bg-indigo-500 border-indigo-300 text-white shadow-lg shadow-indigo-500/45 ring-2 ring-indigo-300' },
  rp: { side: 'right', label: 'ডান কনিষ্ঠা', en: 'Right Pinky',  color: '#d946ef', softLight: 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-800', softDark: 'dark:bg-fuchsia-500/15 dark:border-fuchsia-500/45 dark:text-fuchsia-200', activeCls: 'bg-fuchsia-500 border-fuchsia-300 text-white shadow-lg shadow-fuchsia-500/45 ring-2 ring-fuchsia-300' },
  th: { side: 'both',  label: 'বৃদ্ধাঙ্গুলি', en: 'Thumb',        color: '#14b8a6', softLight: 'bg-teal-50 border-teal-300 text-teal-800',       softDark: 'dark:bg-teal-500/15 dark:border-teal-500/45 dark:text-teal-200',       activeCls: 'bg-teal-500 border-teal-300 text-white shadow-lg shadow-teal-500/45 ring-2 ring-teal-300' },
};

// Realistic staggered physical QWERTY layout split cleanly into Left Hand & Right Hand
const KB_PHYSICAL_ROWS = [
  {
    left: [
      { k: '`', z: 'lp', w: 1 }, { k: '1', z: 'lp', w: 1 }, { k: '2', z: 'lr', w: 1 },
      { k: '3', z: 'lm', w: 1 }, { k: '4', z: 'li', w: 1 }, { k: '5', z: 'li', w: 1 },
    ],
    right: [
      { k: '6', z: 'ri', w: 1 }, { k: '7', z: 'ri', w: 1 }, { k: '8', z: 'rm', w: 1 },
      { k: '9', z: 'rr', w: 1 }, { k: '0', z: 'rp', w: 1 }, { k: '-', z: 'rp', w: 1 },
      { k: '=', z: 'rp', w: 1 }, { k: 'BKSP', label: '⌫', z: 'rp', w: 1.75, mod: true },
    ],
  },
  {
    left: [
      { k: 'TAB', label: 'Tab', z: 'lp', w: 1.5, mod: true },
      { k: 'Q', z: 'lp', w: 1 }, { k: 'W', z: 'lr', w: 1 }, { k: 'E', z: 'lm', w: 1 },
      { k: 'R', z: 'li', w: 1 }, { k: 'T', z: 'li', w: 1 },
    ],
    right: [
      { k: 'Y', z: 'ri', w: 1 }, { k: 'U', z: 'ri', w: 1 }, { k: 'I', z: 'rm', w: 1 },
      { k: 'O', z: 'rr', w: 1 }, { k: 'P', z: 'rp', w: 1 }, { k: '[', z: 'rp', w: 1 },
      { k: ']', z: 'rp', w: 1 }, { k: '\\', z: 'rp', w: 1.25 },
    ],
  },
  {
    left: [
      { k: 'CAPS', label: 'Caps', z: 'lp', w: 1.8, mod: true },
      { k: 'A', z: 'lp', w: 1, home: true }, { k: 'S', z: 'lr', w: 1, home: true },
      { k: 'D', z: 'lm', w: 1, home: true }, { k: 'F', z: 'li', w: 1, home: true, bump: true },
      { k: 'G', z: 'li', w: 1 },
    ],
    right: [
      { k: 'H', z: 'ri', w: 1 }, { k: 'J', z: 'ri', w: 1, home: true, bump: true },
      { k: 'K', z: 'rm', w: 1, home: true }, { k: 'L', z: 'rr', w: 1, home: true },
      { k: ';', z: 'rp', w: 1, home: true }, { k: "'", z: 'rp', w: 1 },
      { k: 'ENTER', label: 'Enter', z: 'rp', w: 1.95, mod: true },
    ],
  },
  {
    left: [
      { k: 'LSHIFT', label: 'Shift', z: 'lp', w: 2.3, mod: true },
      { k: 'Z', z: 'lp', w: 1 }, { k: 'X', z: 'lr', w: 1 }, { k: 'C', z: 'lm', w: 1 },
      { k: 'V', z: 'li', w: 1 }, { k: 'B', z: 'li', w: 1 },
    ],
    right: [
      { k: 'N', z: 'ri', w: 1 }, { k: 'M', z: 'ri', w: 1 }, { k: ',', z: 'rm', w: 1 },
      { k: '.', z: 'rr', w: 1 }, { k: '/', z: 'rp', w: 1 },
      { k: 'RSHIFT', label: 'Shift', z: 'rp', w: 2.45, mod: true },
    ],
  },
];

// Fast key -> zone lookup (includes shifted symbols)
const KEY_ZONE_MAP = {
  ' ': 'th',
  '~': 'lp', '!': 'lp', '@': 'lr', '#': 'lm', '$': 'li', '%': 'li',
  '^': 'ri', '&': 'ri', '*': 'rm', '(': 'rr', ')': 'rp', '_': 'rp', '+': 'rp',
  '{': 'rp', '}': 'rp', '|': 'rp', ':': 'rp', '"': 'rp', '<': 'rm', '>': 'rr', '?': 'rp',
};
for (const row of KB_PHYSICAL_ROWS) {
  for (const keyObj of [...row.left, ...row.right]) {
    KEY_ZONE_MAP[keyObj.k] = keyObj.z;
  }
}

const FINGER_HINT = Object.fromEntries(
  Object.entries(KEY_ZONE_MAP).map(([k, z]) => [k, FINGER_ZONES[z]?.label || '']),
);

const MODE_LABELS = {
  rain: 'Key Rain',
  reflex: 'Reflex Hit',
  speed: 'Speed Test',
};

const PACK_LABELS = {
  letters: 'A–Z Letters',
  homerow: 'Home Row',
  words_en: 'Words (EN)',
  words_bn: 'Words (বাংলা)',
  code: 'Code',
};

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

function defaultStats() {
  return {
    bestWpm: 0,
    bestCps: 0,
    bestScore: 0,
    bestCombo: 0,
    bestLevel: 1,
    totalGames: 0,
    totalHits: 0,
    totalMisses: 0,
    weakKeys: {},
  };
}

function defaultPrefs(user) {
  const fallbackName = String(user?.displayName || '').trim() || 'Player';
  return {
    playerName: fallbackName.slice(0, 22),
    mode: 'rain',
    pack: 'letters',
    rainSpeed: 'normal',
    speedDuration: 60,
    speedLang: 'en',
    sound: true,
    showKeyboard: true,
  };
}

// ---------- Tiny Web Audio Synth SFX ----------
let audioCtx = null;
function ensureAudio() {
  try {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
  } catch {
    // ignore
  }
  return audioCtx;
}

function playSfx(kind, enabled) {
  if (!enabled) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (kind === 'key') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.04);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (kind === 'pop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, now);
      osc.frequency.exponentialRampToValueAtTime(1080, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'miss') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'life') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (kind === 'level') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.07);
      osc.frequency.setValueAtTime(659.25, now + 0.14);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  } catch {
    // ignore audio errors
  }
}

// ---------- Runtime Controller State ----------
let kr = null;

function isDarkMode() {
  return document.documentElement.classList.contains('dark');
}

function fmtDateShort(ts) {
  try {
    return new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  } catch {
    return '';
  }
}

// ---------- Public Workspace HTML Renderer ----------
export function renderKeyRushWorkspaceHtml(_state, tool) {
  const title = tool?.title || 'KeyRush - Typing Speed Game & Ranking';
  return `
    <section id="keyrush-root" class="pt-24 pb-16 min-h-screen">
      <div class="klorix-container max-w-7xl space-y-5">
        <!-- Top Header Bar -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <a href="/tools" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-fuchsia-500">
              <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i>
              <span>টুলস</span>
            </a>
            <div class="flex items-center gap-2.5">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl border border-fuchsia-400/50 bg-gradient-to-br from-fuchsia-500 to-violet-600 text-white shadow-md shadow-fuchsia-500/25">
                <i data-lucide="keyboard" class="h-5 w-5"></i>
              </div>
              <div>
                <h1 class="font-display text-lg font-extrabold tracking-tight kx-text sm:text-xl">${esc(title)}</h1>
                <p class="text-[11px] kx-muted">পড়ন্ত অক্ষর গেম, ইনস্ট্যান্ট রিফ্লেক্স ও স্পিড টেস্ট — WPM, CPS ও লাইভ র‍্যাঙ্কিং</p>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <label class="kx-card-alt flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]">
              <i data-lucide="user" class="h-3.5 w-3.5 text-fuchsia-500"></i>
              <input id="kr-player-name" type="text" maxlength="22" placeholder="তোমার নাম"
                class="w-28 bg-transparent font-bold kx-text outline-none placeholder:kx-subtle sm:w-32" />
            </label>
            <button id="kr-btn-sound" type="button" title="সাউন্ড চালু/বন্ধ"
              class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-fuchsia-500">
              <i data-lucide="volume-2" class="h-3.5 w-3.5 text-fuchsia-500"></i>
              <span id="kr-sound-label">SFX On</span>
            </button>
            <button id="kr-btn-kb-toggle" type="button" title="কিবোর্ড গাইড"
              class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-fuchsia-500">
              <i data-lucide="layout-grid" class="h-3.5 w-3.5 text-sky-500"></i>
              <span>কিবোর্ড গাইড</span>
            </button>
          </div>
        </div>

        <!-- Main Layout: Arena (left 8 cols) + Rank & Leaderboard (right 4 cols) -->
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <!-- LEFT: Game Arena -->
          <div class="space-y-4 xl:col-span-8">
            <!-- Mode Tabs & Sub-Options -->
            <div class="kx-card rounded-2xl p-3 sm:p-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900/80" role="tablist">
                  <button type="button" data-kr-mode="rain"
                    class="kr-mode-tab rounded-lg px-3.5 py-2 text-xs font-bold transition">
                    🌧️ Key Rain
                  </button>
                  <button type="button" data-kr-mode="reflex"
                    class="kr-mode-tab rounded-lg px-3.5 py-2 text-xs font-bold transition">
                    ⚡ Reflex Hit
                  </button>
                  <button type="button" data-kr-mode="speed"
                    class="kr-mode-tab rounded-lg px-3.5 py-2 text-xs font-bold transition">
                    🏁 Speed Test
                  </button>
                </div>

                <!-- Dynamic Pack / Duration Selector -->
                <div id="kr-sub-controls" class="flex flex-wrap items-center gap-2">
                  <select id="kr-pack-select" class="kx-card-alt rounded-lg px-2.5 py-1.5 text-xs font-semibold kx-text outline-none">
                    <option value="letters">A–Z অক্ষর</option>
                    <option value="homerow">Home Row (ASDF)</option>
                    <option value="words_en">Words (English)</option>
                    <option value="words_bn">Words (বাংলা)</option>
                    <option value="code">Code Keywords</option>
                  </select>
                  <select id="kr-speed-select" class="kx-card-alt rounded-lg px-2.5 py-1.5 text-xs font-semibold kx-text outline-none">
                    <option value="chill">Chill</option>
                    <option value="normal" selected>Normal</option>
                    <option value="turbo">Turbo</option>
                  </select>
                  <select id="kr-duration-select" class="hidden kx-card-alt rounded-lg px-2.5 py-1.5 text-xs font-semibold kx-text outline-none">
                    <option value="30">30 সেকেন্ড</option>
                    <option value="60" selected>60 সেকেন্ড</option>
                    <option value="120">120 সেকেন্ড</option>
                  </select>
                  <select id="kr-lang-select" class="hidden kx-card-alt rounded-lg px-2.5 py-1.5 text-xs font-semibold kx-text outline-none">
                    <option value="en">English</option>
                    <option value="bn">বাংলা</option>
                  </select>
                </div>
              </div>

              <!-- Live HUD Metrics Strip -->
              <div class="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle">WPM</div>
                  <div id="kr-hud-wpm" class="font-display text-lg font-extrabold text-fuchsia-600 dark:text-fuchsia-400">0</div>
                </div>
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle">CPS</div>
                  <div id="kr-hud-cps" class="font-display text-lg font-extrabold text-sky-600 dark:text-[#00D2FF]">0.0</div>
                </div>
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle">সঠিকতা</div>
                  <div id="kr-hud-acc" class="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-400">100%</div>
                </div>
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle" id="kr-hud-lbl4">স্কোর</div>
                  <div id="kr-hud-val4" class="font-display text-lg font-extrabold text-amber-600 dark:text-amber-400">0</div>
                </div>
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle" id="kr-hud-lbl5">কম্বো</div>
                  <div id="kr-hud-val5" class="font-display text-lg font-extrabold kx-text">0x</div>
                </div>
                <div class="kx-card-alt rounded-xl px-2.5 py-2 text-center">
                  <div class="text-[10px] font-bold uppercase tracking-wider kx-subtle" id="kr-hud-lbl6">লাইফ</div>
                  <div id="kr-hud-val6" class="font-display text-sm font-extrabold text-rose-500 leading-7">❤️❤️❤️❤️❤️</div>
                </div>
              </div>
            </div>

            <!-- Interactive Stage Box -->
            <div id="kr-stage-shell" class="kx-card relative overflow-hidden rounded-2xl border-2 border-fuchsia-500/35 shadow-xl shadow-fuchsia-500/5">
              <!-- MODE 1: KEY RAIN CANVAS -->
              <div id="kr-pane-rain" class="relative h-[400px] w-full sm:h-[440px]">
                <canvas id="kr-rain-canvas" class="block h-full w-full"></canvas>
                <!-- Floating action buttons when playing -->
                <div id="kr-rain-actions" class="pointer-events-auto absolute top-3 right-3 flex items-center gap-1.5">
                  <button id="kr-btn-pause" type="button" class="hidden rounded-lg border border-white/20 bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-800">
                    ⏸ বিরতি
                  </button>
                  <button id="kr-btn-restart-top" type="button" class="hidden rounded-lg border border-white/20 bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-800">
                    ↻ আবার
                  </button>
                </div>
                <!-- Rain start overlay -->
                <div id="kr-rain-overlay" class="absolute inset-0 flex flex-col items-center justify-center bg-white/75 p-6 text-center backdrop-blur-sm dark:bg-[#060e20]/80">
                  <div class="mb-3 inline-flex items-center gap-2 rounded-lg border border-fuchsia-500/35 bg-fuchsia-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                    Key Rain Arena
                  </div>
                  <h2 id="kr-overlay-title" class="font-display text-2xl font-extrabold kx-text sm:text-3xl">পড়ন্ত অক্ষর টাইপ করে ফাটিয়ে দাও!</h2>
                  <p id="kr-overlay-sub" class="mt-2 max-w-md text-xs leading-relaxed kx-muted sm:text-sm">
                    উপর থেকে অক্ষর বা শব্দ নিচে নামতে থাকবে। নিচে পড়ার আগেই সঠিক কী প্রেস করো — কম্বো যত বাড়বে স্কোর ও লেভেল তত দ্রুত বাড়বে!
                  </p>
                  <div id="kr-summary-grid" class="mt-4 hidden w-full max-w-md grid-cols-4 gap-2"></div>
                  <div id="kr-summary-rank" class="mt-3 hidden"></div>
                  <div id="kr-summary-weak" class="mt-3 hidden w-full max-w-md"></div>
                  <button id="kr-btn-start-rain" type="button"
                    class="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-fuchsia-500/30 transition hover:scale-[1.02] hover:from-fuchsia-500 hover:to-violet-500">
                    <i data-lucide="play" class="h-4 w-4"></i>
                    <span id="kr-start-rain-label">গেম শুরু করো</span>
                  </button>
                  <p class="mt-2.5 text-[11px] kx-subtle">টিপস: সরাসরি কিবোর্ডে টাইপ শুরু করতে পারো বা <strong>Enter</strong> চাপো · বিরতি দিতে <strong>Esc</strong></p>
                </div>
              </div>

              <!-- MODE 2: REFLEX HIT -->
              <div id="kr-pane-reflex" class="hidden min-h-[400px] flex-col items-center justify-center p-6 text-center sm:min-h-[440px]">
                <div class="mb-3 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span class="kx-card-alt rounded-lg px-2.5 py-1 font-semibold kx-muted">সময়: <strong id="kr-rfx-time" class="kx-text">30s</strong></span>
                  <span class="kx-card-alt rounded-lg px-2.5 py-1 font-semibold kx-muted">গড় রিঅ্যাকশন: <strong id="kr-rfx-ms" class="text-sky-600 dark:text-[#00D2FF]">—</strong></span>
                  <span class="kx-card-alt rounded-lg px-2.5 py-1 font-semibold kx-muted">হিট: <strong id="kr-rfx-hits" class="text-emerald-600 dark:text-emerald-400">0</strong></span>
                </div>
                <div id="kr-rfx-box"
                  class="flex h-40 w-full max-w-md flex-col items-center justify-center rounded-2xl border-2 border-fuchsia-400/50 bg-gradient-to-br from-fuchsia-500/10 via-transparent to-sky-500/10 px-6 transition-transform duration-100">
                  <div id="kr-rfx-target" class="font-display text-6xl font-black tracking-wide kx-text sm:text-7xl">READY</div>
                  <div id="kr-rfx-typed" class="mt-2 h-5 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400"></div>
                </div>
                <div id="kr-rfx-progress-wrap" class="mt-5 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div id="kr-rfx-progress" class="h-full w-full bg-gradient-to-r from-fuchsia-500 to-sky-500 transition-all duration-150"></div>
                </div>
                <div id="kr-rfx-summary" class="mt-4 hidden w-full max-w-md"></div>
                <div class="mt-5 flex items-center gap-2">
                  <button id="kr-btn-start-reflex" type="button"
                    class="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-fuchsia-500/25 hover:from-fuchsia-500 hover:to-violet-500">
                    <i data-lucide="zap" class="h-4 w-4"></i>
                    <span id="kr-start-rfx-label">রিফ্লেক্স শুরু করো</span>
                  </button>
                </div>
                <p class="mt-3 text-[11px] kx-subtle">স্ক্রিনে যে অক্ষর বা শব্দ আসবে, চোখের পলকে সেটি টাইপ করো!</p>
              </div>

              <!-- MODE 3: SPEED TEST -->
              <div id="kr-pane-speed" class="hidden min-h-[400px] flex-col justify-between p-5 sm:min-h-[440px] sm:p-7">
                <div>
                  <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2 text-xs">
                      <span class="rounded-lg bg-fuchsia-500/15 px-2.5 py-1 font-bold text-fuchsia-700 dark:text-fuchsia-300">
                        বাকি সময়: <span id="kr-spd-time">60</span>s
                      </span>
                      <span class="kx-card-alt rounded-lg px-2.5 py-1 font-semibold kx-muted">
                        ভুল: <strong id="kr-spd-errs" class="text-rose-500">0</strong>
                      </span>
                    </div>
                    <button id="kr-btn-new-passage" type="button" class="kx-card-alt inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold kx-text hover:border-fuchsia-500">
                      <i data-lucide="refresh-cw" class="h-3.5 w-3.5"></i>
                      <span>নতুন প্যাসেজ</span>
                    </button>
                  </div>
                  <div class="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div id="kr-spd-progress" class="h-full w-full bg-gradient-to-r from-sky-500 via-fuchsia-500 to-amber-500 transition-all duration-150"></div>
                  </div>
                  <div id="kr-spd-text-wrap"
                    class="kx-card-alt max-h-56 overflow-y-auto rounded-xl p-4 font-mono text-lg leading-[2.1] tracking-wide select-none sm:text-xl">
                    <div id="kr-spd-text"></div>
                  </div>
                </div>

                <div id="kr-spd-summary" class="mt-4 hidden rounded-xl border border-fuchsia-500/35 bg-fuchsia-500/10 p-4 text-center"></div>

                <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p class="text-[11px] kx-subtle">প্রথম অক্ষর টাইপ করলেই টাইমার অটো চালু হবে। ভুল হলে ব্যাকস্পেস দিয়ে ঠিক করতে পারবে।</p>
                  <button id="kr-btn-restart-speed" type="button"
                    class="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-5 py-2 text-xs font-extrabold text-white shadow-md shadow-fuchsia-500/20 hover:from-fuchsia-500 hover:to-violet-500">
                    <i data-lucide="rotate-ccw" class="h-3.5 w-3.5"></i>
                    <span>রিস্টার্ট টেস্ট</span>
                  </button>
                </div>
              </div>

              <!-- Universal Capture Input Bar (Works for EN + Unicode বাংলা IME + Mobile!) -->
              <div class="border-t kx-border bg-slate-50/90 px-4 py-2.5 dark:bg-[#081226]/95">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider kx-subtle">টাইপ ইনপুট:</span>
                  <input id="kr-live-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
                    placeholder="এখানে ক্লিক করে বা সরাসরি কিবোর্ডে টাইপ শুরু করো..."
                    class="min-w-0 flex-1 rounded-lg border kx-border bg-white px-3 py-1.5 font-mono text-sm font-bold kx-text outline-none focus:border-fuchsia-500 dark:bg-slate-900" />
                  <span id="kr-finger-tip" class="hidden rounded-lg bg-sky-500/12 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-[#00D2FF] sm:inline-flex"></span>
                </div>
              </div>
            </div>

            <!-- Interactive Split-Hand Physical Keyboard & Dual-Hand Guide -->
            <div id="kr-kb-card" class="kx-card rounded-2xl p-3 sm:p-4">
              <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider kx-text">ভিজ্যুয়াল কিবোর্ড ও দুই হাতের গাইড</span>
                  <span id="kr-active-hand-badge" class="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold kx-muted dark:bg-slate-800">হোম রো: A S D F · J K L ;</span>
                </div>
                <span class="text-[10px] kx-subtle"><span class="font-bold text-emerald-500">সবুজ</span> সঠিক · <span class="font-bold text-rose-500">লাল</span> ভুল · <strong>F</strong> ও <strong>J</strong> এ উঁচু দাগ</span>
              </div>

              <!-- Split Left Hand / Right Hand Header Strip -->
              <div class="mb-1.5 grid grid-cols-2 gap-2 px-1 text-[10px] font-extrabold uppercase tracking-wider">
                <div class="flex items-center justify-center gap-1.5 rounded-md border border-cyan-400/35 bg-cyan-500/8 py-1 text-cyan-700 dark:text-cyan-300">
                  <span>👈</span><span>বাম হাত (Left Hand)</span>
                </div>
                <div class="flex items-center justify-center gap-1.5 rounded-md border border-fuchsia-400/35 bg-fuchsia-500/8 py-1 text-fuchsia-700 dark:text-fuchsia-300">
                  <span>ডান হাত (Right Hand)</span><span>👉</span>
                </div>
              </div>

              <div class="overflow-x-auto pb-1">
                <div id="kr-kb-rows" class="min-w-[540px] space-y-1.5"></div>
              </div>

              <!-- Interactive Dual-Hand Finger Guide SVG -->
              <div id="kr-hands-guide" class="mt-3 border-t kx-border pt-3"></div>
            </div>
          </div>

          <!-- RIGHT: Rank Tier + Personal Stats + Top-20 Leaderboard -->
          <div class="space-y-4 xl:col-span-4">
            <!-- Current Rank Tier Card -->
            <div class="kx-card rounded-2xl p-4">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="text-[10px] font-bold uppercase tracking-widest kx-subtle">তোমার বর্তমান র‍্যাঙ্ক</div>
                  <div class="mt-1 flex items-center gap-2">
                    <span id="kr-tier-icon" class="text-2xl">🥉</span>
                    <div>
                      <div id="kr-tier-name" class="font-display text-xl font-extrabold kx-text">Rookie</div>
                      <div id="kr-tier-sub" class="text-[11px] kx-muted">0 WPM · শুরু করো</div>
                    </div>
                  </div>
                </div>
                <div class="rounded-xl bg-fuchsia-500/12 px-3 py-1.5 text-right">
                  <div class="text-[10px] font-bold uppercase kx-subtle">সেরা WPM</div>
                  <div id="kr-stat-best-wpm" class="font-display text-xl font-extrabold text-fuchsia-600 dark:text-fuchsia-400">0</div>
                </div>
              </div>

              <!-- Progress to next rank -->
              <div class="mt-3">
                <div class="mb-1 flex items-center justify-between text-[11px]">
                  <span id="kr-next-tier-label" class="font-semibold kx-muted">পরবর্তী র‍্যাঙ্ক: Learner (20 WPM)</span>
                  <span id="kr-next-tier-pct" class="font-bold kx-text">0%</span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div id="kr-next-tier-bar" class="h-full w-0 rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-500 transition-all duration-300"></div>
                </div>
              </div>

              <!-- Compact Lifetime KPIs -->
              <div class="mt-3 grid grid-cols-2 gap-2">
                <div class="kx-card-alt rounded-xl px-3 py-2">
                  <div class="text-[10px] font-bold uppercase kx-subtle">সেরা CPS</div>
                  <div id="kr-stat-best-cps" class="font-display text-base font-extrabold text-sky-600 dark:text-[#00D2FF]">0.0 /s</div>
                </div>
                <div class="kx-card-alt rounded-xl px-3 py-2">
                  <div class="text-[10px] font-bold uppercase kx-subtle">গড় সঠিকতা</div>
                  <div id="kr-stat-avg-acc" class="font-display text-base font-extrabold text-emerald-600 dark:text-emerald-400">—</div>
                </div>
                <div class="kx-card-alt rounded-xl px-3 py-2">
                  <div class="text-[10px] font-bold uppercase kx-subtle">সর্বোচ্চ কম্বো</div>
                  <div id="kr-stat-best-combo" class="font-display text-base font-extrabold text-amber-600 dark:text-amber-400">0x</div>
                </div>
                <div class="kx-card-alt rounded-xl px-3 py-2">
                  <div class="text-[10px] font-bold uppercase kx-subtle">মোট খেলা</div>
                  <div id="kr-stat-games" class="font-display text-base font-extrabold kx-text">0</div>
                </div>
              </div>

              <!-- Tier Ladder Mini Legend -->
              <div class="mt-3 flex flex-wrap gap-1.5">
                ${RANK_TIERS.slice().reverse().map((t) => `
                  <span class="rounded-md border px-2 py-0.5 text-[10px] font-bold"
                    style="color:${t.color};background:${t.bg};border-color:${t.border}">
                    ${t.icon} ${esc(t.label)} ${t.minWpm}+
                  </span>
                `).join('')}
              </div>
            </div>

            <!-- Weak Keys Panel -->
            <div class="kx-card rounded-2xl p-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider kx-text">দুর্বল কী (ফোকাস করো)</h3>
                <span class="text-[10px] kx-subtle">বেশি ভুল হওয়া অক্ষর</span>
              </div>
              <div id="kr-weak-keys-list" class="mt-2.5 flex flex-wrap gap-1.5">
                <span class="text-[11px] kx-subtle">খেলার পর এখানে দেখাবে।</span>
              </div>
            </div>

            <!-- Local Top-20 Ranking Leaderboard -->
            <div class="kx-card rounded-2xl p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="trophy" class="h-4 w-4 text-amber-500"></i>
                  <h3 class="text-xs font-extrabold uppercase tracking-wider kx-text">টপ-২০ র‍্যাঙ্কিং বোর্ড</h3>
                </div>
                <div id="kr-reset-wrap" class="flex items-center gap-1">
                  <button id="kr-btn-reset-ask" type="button" class="text-[10px] font-semibold kx-subtle hover:text-rose-500">রিসেট</button>
                  <button id="kr-btn-reset-yes" type="button" class="hidden rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">হ্যাঁ, মুছুন</button>
                  <button id="kr-btn-reset-no" type="button" class="hidden rounded kx-card-alt px-2 py-0.5 text-[10px] font-bold kx-text">না</button>
                </div>
              </div>

              <div class="mt-2.5 flex flex-wrap gap-1" id="kr-board-filters">
                <button type="button" data-kr-filter="all" class="kr-bf rounded-md px-2 py-1 text-[10px] font-bold">সব</button>
                <button type="button" data-kr-filter="rain" class="kr-bf rounded-md px-2 py-1 text-[10px] font-bold">Key Rain</button>
                <button type="button" data-kr-filter="reflex" class="kr-bf rounded-md px-2 py-1 text-[10px] font-bold">Reflex</button>
                <button type="button" data-kr-filter="speed" class="kr-bf rounded-md px-2 py-1 text-[10px] font-bold">Speed</button>
              </div>

              <div class="mt-3 max-h-72 overflow-y-auto">
                <table class="w-full text-left text-[11px]">
                  <thead class="sticky top-0 bg-white/95 text-[10px] uppercase kx-subtle dark:bg-[#0f172a]/95">
                    <tr>
                      <th class="py-1 pr-1">#</th>
                      <th class="py-1 pr-1">প্লেয়ার</th>
                      <th class="py-1 pr-1">মোড</th>
                      <th class="py-1 pr-1 text-right">WPM</th>
                      <th class="py-1 pr-1 text-right">CPS</th>
                      <th class="py-1 text-right">সঠিক%</th>
                    </tr>
                  </thead>
                  <tbody id="kr-board-body" class="divide-y divide-slate-200/70 dark:divide-slate-800/70"></tbody>
                </table>
              </div>
              <p class="mt-2 text-[10px] kx-subtle">স্কোর ও র‍্যাঙ্কিং এই ডিভাইসে সেভ থাকে — বন্ধুদের সাথে নাম বদলে প্রতিযোগিতাও করতে পারো!</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ---------- Canvas Falling Rain Rendering Helpers ----------
function drawRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getNextKeyboardTargetChar() {
  if (!kr) return '';
  const { mode } = kr.prefs;
  if (mode === 'rain' && kr.rain.running && kr.rain.items.length) {
    const locked = kr.rain.lockedId ? kr.rain.items.find((it) => it.id === kr.rain.lockedId) : null;
    const pick = locked || kr.rain.items.slice().sort((a, b) => b.y - a.y)[0];
    if (pick) {
      const idx = locked ? kr.rain.typed.length : 0;
      return String(pick.text[idx] || '').toUpperCase();
    }
  } else if (mode === 'reflex' && kr.reflex.running && kr.reflex.current) {
    return String(kr.reflex.current[kr.reflex.typed.length] || '').toUpperCase();
  } else if (mode === 'speed' && kr.speed.running && kr.speed.passage) {
    return String(kr.speed.passage[kr.speed.typed.length] || '').toUpperCase();
  }
  return '';
}

function normalizeSymbolToBaseKey(ch) {
  const map = {
    '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5',
    '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=',
    '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/',
  };
  return map[ch] || ch;
}

function renderDualHandsSvg(activeZone, activeKeyLabel) {
  const isDark = isDarkMode();
  const baseFill = isDark ? '#1e293b' : '#f1f5f9';
  const baseStroke = isDark ? '#475569' : '#94a3b8';

  const fingerStyle = (zoneId) => {
    const z = FINGER_ZONES[zoneId];
    const isHit = activeZone === zoneId;
    if (isHit) {
      return `fill="${z.color}" stroke="#ffffff" stroke-width="2.5" filter="url(#kr-glow)"`;
    }
    // Slight tinted tip so every finger's color zone is always obvious even when resting
    return `fill="${z.color}" fill-opacity="${isDark ? '0.32' : '0.25'}" stroke="${z.color}" stroke-width="1.6"`;
  };

  const dotMark = (zoneId, cx, cy) => {
    if (activeZone !== zoneId) return '';
    return `<circle cx="${cx}" cy="${cy}" r="5.5" fill="#ffffff" opacity="0.95" />`;
  };

  const leftActive = activeZone && activeZone.startsWith('l');
  const rightActive = activeZone && activeZone.startsWith('r');
  const thumbActive = activeZone === 'th';

  return `
    <div class="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
      <div class="flex w-full items-center justify-center gap-3 sm:gap-6">
        <!-- LEFT HAND SVG -->
        <div class="flex flex-col items-center">
          <svg viewBox="0 0 170 112" class="h-24 w-36 sm:h-28 sm:w-44" aria-label="বাম হাতের আঙুল নির্দেশিকা">
            <defs>
              <filter id="kr-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <!-- Palm -->
            <path d="M36 58 Q36 50 48 50 L108 50 Q120 50 120 62 L118 86 Q116 102 90 104 L62 104 Q38 102 36 86 Z"
              fill="${baseFill}" stroke="${leftActive ? '#06b6d4' : baseStroke}" stroke-width="${leftActive ? '2.4' : '1.5'}" />
            <!-- Pinky (lp) -->
            <rect x="28" y="28" width="17" height="36" rx="8.5" ${fingerStyle('lp')} />
            ${dotMark('lp', 36.5, 37)}
            <!-- Ring (lr) -->
            <rect x="50" y="14" width="19" height="45" rx="9.5" ${fingerStyle('lr')} />
            ${dotMark('lr', 59.5, 24)}
            <!-- Middle (lm) -->
            <rect x="73" y="6" width="20" height="52" rx="10" ${fingerStyle('lm')} />
            ${dotMark('lm', 83, 16)}
            <!-- Index (li) -->
            <rect x="97" y="16" width="20" height="44" rx="10" ${fingerStyle('li')} />
            ${dotMark('li', 107, 26)}
            <!-- Thumb (th) -->
            <rect x="122" y="54" width="18" height="38" rx="9" transform="rotate(34 131 73)" ${fingerStyle('th')} />
            ${dotMark('th', 136, 62)}
            <text x="78" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="${isDark ? '#cbd5e1' : '#334155'}">বাম হাত</text>
          </svg>
        </div>

        <!-- Center Status Pill -->
        <div class="hidden min-w-[138px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center md:flex ${
          activeZone
            ? 'border-fuchsia-400/50 bg-fuchsia-500/10'
            : 'kx-border bg-slate-50/70 dark:bg-slate-900/50'
        }">
          ${activeZone ? `
            <span class="text-[9px] font-bold uppercase tracking-wider kx-subtle">এখন চাপবে</span>
            <span class="mt-0.5 font-display text-sm font-extrabold" style="color:${FINGER_ZONES[activeZone].color}">
              ${esc(FINGER_ZONES[activeZone].label)}
            </span>
            <span class="mt-0.5 font-mono text-[11px] font-bold kx-text">কী: ${esc(activeKeyLabel)}</span>
          ` : `
            <span class="text-[10px] font-bold kx-muted">হোম রো পজিশন</span>
            <span class="mt-0.5 text-[10px] kx-subtle">বাম: A S D <strong class="text-cyan-600 dark:text-cyan-300">F</strong></span>
            <span class="text-[10px] kx-subtle">ডান: <strong class="text-sky-600 dark:text-sky-300">J</strong> K L ;</span>
          `}
        </div>

        <!-- RIGHT HAND SVG -->
        <div class="flex flex-col items-center">
          <svg viewBox="0 0 170 112" class="h-24 w-36 sm:h-28 sm:w-44" aria-label="ডান হাতের আঙুল নির্দেশিকা">
            <!-- Palm -->
            <path d="M50 62 Q50 50 62 50 L122 50 Q134 50 134 58 L134 86 Q132 102 108 104 L80 104 Q54 102 52 86 Z"
              fill="${baseFill}" stroke="${rightActive ? '#d946ef' : baseStroke}" stroke-width="${rightActive ? '2.4' : '1.5'}" />
            <!-- Thumb (th) -->
            <rect x="30" y="54" width="18" height="38" rx="9" transform="rotate(-34 39 73)" ${fingerStyle('th')} />
            ${dotMark('th', 34, 62)}
            <!-- Index (ri) -->
            <rect x="53" y="16" width="20" height="44" rx="10" ${fingerStyle('ri')} />
            ${dotMark('ri', 63, 26)}
            <!-- Middle (rm) -->
            <rect x="77" y="6" width="20" height="52" rx="10" ${fingerStyle('rm')} />
            ${dotMark('rm', 87, 16)}
            <!-- Ring (rr) -->
            <rect x="101" y="14" width="19" height="45" rx="9.5" ${fingerStyle('rr')} />
            ${dotMark('rr', 110.5, 24)}
            <!-- Pinky (rp) -->
            <rect x="125" y="28" width="17" height="36" rx="8.5" ${fingerStyle('rp')} />
            ${dotMark('rp', 133.5, 37)}
            <text x="92" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="${isDark ? '#cbd5e1' : '#334155'}">ডান হাত</text>
          </svg>
        </div>
      </div>
    </div>
    <!-- Compact color legend for all 8 fingers + thumb -->
    <div class="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[9.5px] font-bold">
      ${['lp', 'lr', 'lm', 'li', 'th', 'ri', 'rm', 'rr', 'rp'].map((zid) => {
        const z = FINGER_ZONES[zid];
        const hit = activeZone === zid || (zid === 'th' && thumbActive);
        return `<span class="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 transition ${hit ? 'scale-105 text-white shadow-sm' : 'kx-muted'}"
          style="${hit ? `background:${z.color};border-color:${z.color}` : `border-color:${z.color}55;background:${z.color}14`}">
          <span class="h-1.5 w-1.5 rounded-full" style="background:${hit ? '#ffffff' : z.color}"></span>
          ${esc(z.label)}
        </span>`;
      }).join('')}
    </div>
  `;
}

function renderKeyboardGuide() {
  const wrap = document.getElementById('kr-kb-rows');
  const card = document.getElementById('kr-kb-card');
  const handsWrap = document.getElementById('kr-hands-guide');
  const badgeEl = document.getElementById('kr-active-hand-badge');
  if (!wrap || !card || !kr) return;
  card.classList.toggle('hidden', !kr.prefs.showKeyboard);
  if (!kr.prefs.showKeyboard) return;

  const rawTarget = getNextKeyboardTargetChar();
  const baseTarget = rawTarget === ' ' ? ' ' : normalizeSymbolToBaseKey(rawTarget);
  const activeZone = rawTarget ? (KEY_ZONE_MAP[rawTarget] || KEY_ZONE_MAP[baseTarget] || '') : '';
  const activeKeyLabel = rawTarget === ' ' ? 'SPACE' : rawTarget;

  const tipEl = document.getElementById('kr-finger-tip');
  if (tipEl) {
    if (activeZone && FINGER_ZONES[activeZone]) {
      tipEl.textContent = `${activeKeyLabel} → ${FINGER_ZONES[activeZone].label}`;
      tipEl.classList.remove('hidden');
    } else {
      tipEl.classList.add('hidden');
    }
  }

  if (badgeEl) {
    if (activeZone && FINGER_ZONES[activeZone]) {
      const z = FINGER_ZONES[activeZone];
      badgeEl.textContent = `${activeKeyLabel} → ${z.label} (${z.en})`;
      badgeEl.style.background = `${z.color}22`;
      badgeEl.style.color = z.color;
    } else {
      badgeEl.textContent = 'হোম রো: A S D F · J K L ;';
      badgeEl.style.background = '';
      badgeEl.style.color = '';
    }
  }

  const renderKeyCap = (obj) => {
    const z = FINGER_ZONES[obj.z] || FINGER_ZONES.li;
    const isTarget = baseTarget && baseTarget === obj.k;
    const flash = kr.kbFlash.key === obj.k ? kr.kbFlash.state : '';
    let cls = `${z.softLight} ${z.softDark}`;
    if (flash === 'ok') cls = 'border-emerald-400 bg-emerald-500 text-white scale-95 shadow-md shadow-emerald-500/40';
    else if (flash === 'bad') cls = 'border-rose-400 bg-rose-500 text-white scale-95 shadow-md shadow-rose-500/40';
    else if (isTarget) cls = `${z.activeCls} scale-105 z-10`;
    const label = obj.label || obj.k;
    const bumpHtml = obj.bump
      ? `<span class="absolute bottom-1 h-0.5 w-3 rounded-full ${isTarget || flash ? 'bg-white' : 'bg-current opacity-80'}"></span>`
      : '';
    const homeDot = obj.home && !obj.bump
      ? `<span class="absolute bottom-1 h-1 w-1 rounded-full ${isTarget || flash ? 'bg-white' : 'bg-current opacity-50'}"></span>`
      : '';
    return `
      <div style="flex:${obj.w} 1 0%"
        title="${esc(label)} · ${esc(z.label)}"
        class="relative flex h-8 items-center justify-center rounded-md border font-mono ${obj.mod ? 'text-[10px]' : 'text-xs'} font-extrabold transition-all duration-75 sm:h-9 ${cls}">
        <span>${esc(label)}</span>
        ${bumpHtml}${homeDot}
      </div>
    `;
  };

  wrap.innerHTML = KB_PHYSICAL_ROWS.map((row) => `
    <div class="flex items-stretch gap-1">
      <div class="flex gap-1" style="flex:${row.left.reduce((s, x) => s + x.w, 0)} 1 0%">
        ${row.left.map(renderKeyCap).join('')}
      </div>
      <!-- Clear visual Left / Right Hand Divider -->
      <div class="mx-0.5 flex w-1.5 shrink-0 items-center justify-center">
        <div class="h-full w-0 border-l-2 border-dashed border-slate-400/70 dark:border-slate-500/80"></div>
      </div>
      <div class="flex gap-1" style="flex:${row.right.reduce((s, x) => s + x.w, 0)} 1 0%">
        ${row.right.map(renderKeyCap).join('')}
      </div>
    </div>
  `).join('') + `
    <!-- Bottom Spacebar Row split cleanly showing Left & Right Thumbs -->
    <div class="flex items-stretch gap-1 pt-0.5">
      <div class="hidden items-center justify-center rounded-md border border-dashed border-slate-300/70 text-[9px] font-bold kx-subtle sm:flex dark:border-slate-700" style="flex:2.2 1 0%">Ctrl / Alt</div>
      <div style="flex:6.4 1 0%" class="relative flex h-8 items-center justify-center gap-2 rounded-md border font-mono text-[10px] font-extrabold transition-all duration-75 sm:h-9 ${
        rawTarget === ' '
          ? `${FINGER_ZONES.th.activeCls} scale-[1.01]`
          : `${FINGER_ZONES.th.softLight} ${FINGER_ZONES.th.softDark}`
      }">
        <span class="opacity-70">বাম বুড়ো</span>
        <span class="tracking-widest">SPACE</span>
        <span class="opacity-70">ডান বুড়ো</span>
        <span class="absolute top-1 bottom-1 left-1/2 w-0 -translate-x-1/2 border-l border-dashed border-current opacity-40"></span>
      </div>
      <div class="hidden items-center justify-center rounded-md border border-dashed border-slate-300/70 text-[9px] font-bold kx-subtle sm:flex dark:border-slate-700" style="flex:2.4 1 0%">Alt / Ctrl</div>
    </div>
  `;

  if (handsWrap) {
    handsWrap.innerHTML = renderDualHandsSvg(activeZone, activeKeyLabel);
  }
}

function flashKey(ch, ok) {
  if (!kr) return;
  const raw = String(ch || '').toUpperCase();
  const key = raw === ' ' ? ' ' : normalizeSymbolToBaseKey(raw);
  kr.kbFlash = { key, state: ok ? 'ok' : 'bad' };
  renderKeyboardGuide();
  if (kr.kbFlashTimer) clearTimeout(kr.kbFlashTimer);
  kr.kbFlashTimer = setTimeout(() => {
    if (!kr) return;
    kr.kbFlash = { key: '', state: '' };
    renderKeyboardGuide();
  }, 160);
}

// ---------- Stats & Leaderboard Updates ----------
function recordWeakKey(ch) {
  if (!kr || !ch) return;
  const k = String(ch).trim().toUpperCase();
  if (!k || k.length > 2) return;
  kr.stats.weakKeys[k] = (kr.stats.weakKeys[k] || 0) + 1;
  kr.runWeakKeys[k] = (kr.runWeakKeys[k] || 0) + 1;
}

function commitRun({ mode, wpm, cps, acc, score = 0, combo = 0, level = 1, hits = 0, misses = 0, avgMs = 0 }) {
  if (!kr) return { isNewBest: false, tier: getTierForWpm(wpm) };
  const cleanWpm = Math.max(0, Math.round(wpm));
  const cleanCps = Math.max(0, Number(cps.toFixed(1)));
  const cleanAcc = Math.max(0, Math.min(100, Math.round(acc)));
  const isNewBest = cleanWpm > kr.stats.bestWpm && cleanWpm > 0;

  kr.stats.bestWpm = Math.max(kr.stats.bestWpm, cleanWpm);
  kr.stats.bestCps = Math.max(kr.stats.bestCps, cleanCps);
  kr.stats.bestScore = Math.max(kr.stats.bestScore, Math.round(score));
  kr.stats.bestCombo = Math.max(kr.stats.bestCombo, combo);
  kr.stats.bestLevel = Math.max(kr.stats.bestLevel, level);
  kr.stats.totalGames += 1;
  kr.stats.totalHits += hits;
  kr.stats.totalMisses += misses;
  saveJson(STATS_KEY, kr.stats);

  if (cleanWpm > 0 || score > 0) {
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: (kr.prefs.playerName || 'Player').slice(0, 22),
      mode,
      wpm: cleanWpm,
      cps: cleanCps,
      acc: cleanAcc,
      score: Math.round(score),
      avgMs: Math.round(avgMs),
      ts: Date.now(),
    };
    kr.board.push(entry);
    kr.board.sort((a, b) => (b.wpm - a.wpm) || (b.score - a.score) || (b.acc - a.acc));
    kr.board = kr.board.slice(0, 40);
    saveJson(BOARD_KEY, kr.board);
  }

  renderStatsPanel();
  renderLeaderboard();
  return { isNewBest, tier: getTierForWpm(cleanWpm) };
}

function renderStatsPanel() {
  if (!kr) return;
  const info = getNextTierInfo(kr.stats.bestWpm);
  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setText('kr-tier-icon', info.current.icon);
  setText('kr-tier-name', info.current.label);
  setText('kr-tier-sub', `${kr.stats.bestWpm} WPM · ${info.current.bn}`);
  setText('kr-stat-best-wpm', String(kr.stats.bestWpm));
  setText('kr-stat-best-cps', `${Number(kr.stats.bestCps || 0).toFixed(1)} /s`);
  const totalAttempts = kr.stats.totalHits + kr.stats.totalMisses;
  setText('kr-stat-avg-acc', totalAttempts > 0 ? `${Math.round((kr.stats.totalHits / totalAttempts) * 100)}%` : '—');
  setText('kr-stat-best-combo', `${kr.stats.bestCombo}x`);
  setText('kr-stat-games', String(kr.stats.totalGames));

  if (info.next) {
    setText('kr-next-tier-label', `পরবর্তী: ${info.next.label} (${info.next.minWpm} WPM · আর ${info.need})`);
    setText('kr-next-tier-pct', `${info.pct}%`);
  } else {
    setText('kr-next-tier-label', 'সর্বোচ্চ র‍্যাঙ্ক আনলকড! 👑');
    setText('kr-next-tier-pct', '100%');
  }
  const bar = document.getElementById('kr-next-tier-bar');
  if (bar) bar.style.width = `${info.pct}%`;

  const weakWrap = document.getElementById('kr-weak-keys-list');
  if (weakWrap) {
    const topWeak = Object.entries(kr.stats.weakKeys || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    if (!topWeak.length) {
      weakWrap.innerHTML = `<span class="text-[11px] kx-subtle">খেলার পর ভুল হওয়া অক্ষর এখানে দেখাবে।</span>`;
    } else {
      weakWrap.innerHTML = topWeak.map(([k, count]) => `
        <span class="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
          ${esc(k)} <span class="text-[10px] opacity-75">×${count}</span>
        </span>
      `).join('');
    }
  }
}

function renderLeaderboard() {
  if (!kr) return;
  const tbody = document.getElementById('kr-board-body');
  if (!tbody) return;

  document.querySelectorAll('.kr-bf').forEach((btn) => {
    const active = btn.getAttribute('data-kr-filter') === kr.boardFilter;
    btn.className = active
      ? 'kr-bf rounded-md bg-fuchsia-600 px-2 py-1 text-[10px] font-bold text-white'
      : 'kr-bf rounded-md kx-card-alt px-2 py-1 text-[10px] font-bold kx-muted hover:kx-text';
  });

  const rows = kr.board
    .filter((r) => kr.boardFilter === 'all' || r.mode === kr.boardFilter)
    .slice(0, 20);

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-[11px] kx-subtle">এখনো কোনো স্কোর নেই — প্রথম খেলাটি শুরু করো!</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((r, i) => {
    const tier = getTierForWpm(r.wpm);
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
        <td class="py-1.5 pr-1 font-extrabold kx-text">${medal}</td>
        <td class="py-1.5 pr-1">
          <div class="truncate max-w-[82px] font-bold kx-text" title="${esc(r.name)}">${esc(r.name)}</div>
          <div class="text-[9px] font-bold" style="color:${tier.color}">${tier.icon} ${tier.label} · ${fmtDateShort(r.ts)}</div>
        </td>
        <td class="py-1.5 pr-1 text-[10px] kx-muted">${esc(MODE_LABELS[r.mode] || r.mode)}</td>
        <td class="py-1.5 pr-1 text-right font-display font-extrabold text-fuchsia-600 dark:text-fuchsia-400">${r.wpm}</td>
        <td class="py-1.5 pr-1 text-right font-mono kx-text">${Number(r.cps || 0).toFixed(1)}</td>
        <td class="py-1.5 text-right font-bold text-emerald-600 dark:text-emerald-400">${r.acc}%</td>
      </tr>
    `;
  }).join('');
}

function updateHud({ wpm = 0, cps = 0, acc = 100, lbl4 = 'স্কোর', val4 = '0', lbl5 = 'কম্বো', val5 = '0x', lbl6 = 'লাইফ', val6 = '❤️❤️❤️❤️❤️' }) {
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set('kr-hud-wpm', String(Math.round(wpm)));
  set('kr-hud-cps', Number(cps || 0).toFixed(1));
  set('kr-hud-acc', `${Math.max(0, Math.min(100, Math.round(acc)))}%`);
  set('kr-hud-lbl4', lbl4);
  set('kr-hud-val4', String(val4));
  set('kr-hud-lbl5', lbl5);
  set('kr-hud-val5', String(val5));
  set('kr-hud-lbl6', lbl6);
  set('kr-hud-val6', String(val6));
}

function buildSummaryMarkup(res, { wpm, cps, acc, extraLabel, extraVal }) {
  const weakList = Object.entries(kr?.runWeakKeys || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  return `
    <div class="flex flex-wrap items-center justify-center gap-2">
      <span class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-extrabold"
        style="color:${res.tier.color};background:${res.tier.bg};border-color:${res.tier.border}">
        ${res.tier.icon} ${esc(res.tier.label)} Rank
      </span>
      ${res.isNewBest ? `<span class="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-white">★ নতুন পার্সোনাল বেস্ট!</span>` : ''}
    </div>
    <div class="mt-3 grid grid-cols-4 gap-2">
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">WPM</div><div class="font-display text-lg font-extrabold text-fuchsia-600 dark:text-fuchsia-400">${Math.round(wpm)}</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">CPS</div><div class="font-display text-lg font-extrabold text-sky-600 dark:text-[#00D2FF]">${Number(cps).toFixed(1)}</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">সঠিকতা</div><div class="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${Math.round(acc)}%</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">${esc(extraLabel)}</div><div class="font-display text-lg font-extrabold text-amber-600 dark:text-amber-400">${esc(extraVal)}</div></div>
    </div>
    ${weakList.length ? `
      <div class="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
        <span class="font-bold kx-muted">ফোকাস কী:</span>
        ${weakList.map(([k, n]) => `<span class="rounded border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5 font-mono font-bold text-rose-500">${esc(k)}×${n}</span>`).join('')}
      </div>
    ` : ''}
  `;
}

// ---------- MODE 1: KEY RAIN ENGINE (60fps Canvas) ----------
function sizeRainCanvas() {
  const canvas = document.getElementById('kr-rain-canvas');
  const pane = document.getElementById('kr-pane-rain');
  if (!canvas || !pane || !kr) return;
  const rect = pane.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(320, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  kr.rain.w = w;
  kr.rain.h = h;
  kr.rain.dpr = dpr;
}

function pickPackItem(packKey) {
  const list = PACKS[packKey] || PACKS.letters;
  return list[Math.floor(Math.random() * list.length)];
}

function spawnRainItem() {
  if (!kr) return;
  const { rain, prefs } = kr;
  const isWord = prefs.pack === 'words_en' || prefs.pack === 'words_bn' || prefs.pack === 'code';
  let text = pickPackItem(prefs.pack);
  // Avoid exact duplicate first letters when single-letter mode
  if (!isWord) {
    for (let i = 0; i < 6; i++) {
      if (!rain.items.some((it) => it.text === text)) break;
      text = pickPackItem(prefs.pack);
    }
  }
  const baseSpeed = prefs.rainSpeed === 'chill' ? 42 : prefs.rainSpeed === 'turbo' ? 92 : 64;
  const mult = isWord ? 0.62 : 1.0;
  const speed = (baseSpeed + (rain.level - 1) * 10 + Math.random() * 18) * mult;
  const pad = isWord ? 78 : 34;
  const x = pad + Math.random() * Math.max(60, rain.w - pad * 2);
  const hues = [292, 200, 260, 38, 160, 336];
  const hue = hues[Math.floor(Math.random() * hues.length)];
  rain.items.push({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    x,
    y: -28,
    speed,
    hue,
    wobbleSeed: Math.random() * Math.PI * 2,
  });
}

function spawnBurst(x, y, hue, label) {
  if (!kr) return;
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
    const sp = 65 + Math.random() * 135;
    kr.rain.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
      size: 2.5 + Math.random() * 3.5,
      hue,
    });
  }
  if (label) {
    kr.rain.popups.push({ x, y: y - 10, text: label, life: 0.75, maxLife: 0.75, hue });
  }
}

function startRainGame() {
  if (!kr) return;
  stopAllModes();
  sizeRainCanvas();
  kr.runWeakKeys = {};
  const r = kr.rain;
  r.running = true;
  r.paused = false;
  r.items = [];
  r.particles = [];
  r.popups = [];
  r.lockedId = null;
  r.typed = '';
  r.score = 0;
  r.lives = 5;
  r.combo = 0;
  r.maxCombo = 0;
  r.level = 1;
  r.hits = 0;
  r.charsHit = 0;
  r.misses = 0;
  r.spawnTimer = 0.2;
  r.elapsed = 0;
  r.lastFrame = performance.now();

  const overlay = document.getElementById('kr-rain-overlay');
  if (overlay) overlay.classList.add('hidden');
  document.getElementById('kr-btn-pause')?.classList.remove('hidden');
  document.getElementById('kr-btn-restart-top')?.classList.remove('hidden');
  const inp = document.getElementById('kr-live-input');
  if (inp) {
    inp.value = '';
    inp.focus();
  }
  spawnRainItem();
  updateRainHud();
  renderKeyboardGuide();
  kr.rafId = requestAnimationFrame(rainLoop);
}

function endRainGame() {
  if (!kr) return;
  const r = kr.rain;
  r.running = false;
  r.paused = false;
  if (kr.rafId) {
    cancelAnimationFrame(kr.rafId);
    kr.rafId = null;
  }
  document.getElementById('kr-btn-pause')?.classList.add('hidden');
  document.getElementById('kr-btn-restart-top')?.classList.add('hidden');

  const secs = Math.max(1, r.elapsed);
  const wpm = (r.charsHit / 5) / (secs / 60);
  const cps = r.charsHit / secs;
  const tot = r.charsHit + r.misses;
  const acc = tot > 0 ? (r.charsHit / tot) * 100 : 100;
  const res = commitRun({
    mode: 'rain',
    wpm, cps, acc,
    score: r.score,
    combo: r.maxCombo,
    level: r.level,
    hits: r.charsHit,
    misses: r.misses,
  });

  const overlay = document.getElementById('kr-rain-overlay');
  if (overlay) overlay.classList.remove('hidden');
  const titleEl = document.getElementById('kr-overlay-title');
  if (titleEl) titleEl.textContent = res.isNewBest ? '🎉 অসাধারণ! নতুন রেকর্ড!' : 'গেম ওভার — দারুণ চেষ্টা!';
  const subEl = document.getElementById('kr-overlay-sub');
  if (subEl) subEl.textContent = `লেভেল ${r.level} · সর্বোচ্চ কম্বো ${r.maxCombo}x · মোট স্কোর ${r.score}`;
  const grid = document.getElementById('kr-summary-grid');
  if (grid) {
    grid.classList.remove('hidden');
    grid.classList.add('grid');
    grid.innerHTML = `
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">WPM</div><div class="font-display text-lg font-extrabold text-fuchsia-600 dark:text-fuchsia-400">${Math.round(wpm)}</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">CPS</div><div class="font-display text-lg font-extrabold text-sky-600 dark:text-[#00D2FF]">${cps.toFixed(1)}</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">সঠিকতা</div><div class="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${Math.round(acc)}%</div></div>
      <div class="kx-card-alt rounded-xl p-2"><div class="text-[10px] kx-subtle">স্কোর</div><div class="font-display text-lg font-extrabold text-amber-600 dark:text-amber-400">${r.score}</div></div>
    `;
  }
  const rk = document.getElementById('kr-summary-rank');
  if (rk) {
    rk.classList.remove('hidden');
    rk.innerHTML = `<span class="inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-xs font-extrabold"
      style="color:${res.tier.color};background:${res.tier.bg};border-color:${res.tier.border}">
      ${res.tier.icon} ${esc(res.tier.label)} Rank
    </span>`;
  }
  const wk = document.getElementById('kr-summary-weak');
  if (wk) {
    const weakList = Object.entries(kr.runWeakKeys || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (weakList.length) {
      wk.classList.remove('hidden');
      wk.innerHTML = `<div class="flex flex-wrap items-center justify-center gap-1.5 text-[11px]"><span class="font-bold kx-muted">ফোকাস কী:</span>${weakList.map(([k, n]) => `<span class="rounded border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono font-bold text-rose-500">${esc(k)}×${n}</span>`).join('')}</div>`;
    } else {
      wk.classList.add('hidden');
    }
  }
  const lbl = document.getElementById('kr-start-rain-label');
  if (lbl) lbl.textContent = 'আবার খেলো';
}

function togglePauseRain() {
  if (!kr || !kr.rain.running) return;
  kr.rain.paused = !kr.rain.paused;
  const btn = document.getElementById('kr-btn-pause');
  if (btn) btn.textContent = kr.rain.paused ? '▶ চালু' : '⏸ বিরতি';
  if (!kr.rain.paused) {
    kr.rain.lastFrame = performance.now();
    kr.rafId = requestAnimationFrame(rainLoop);
  } else {
    drawRainFrame();
  }
}

function updateRainHud() {
  if (!kr) return;
  const r = kr.rain;
  const secs = Math.max(1, r.elapsed);
  const wpm = (r.charsHit / 5) / (secs / 60);
  const cps = r.charsHit / secs;
  const tot = r.charsHit + r.misses;
  const acc = tot > 0 ? (r.charsHit / tot) * 100 : 100;
  updateHud({
    wpm: r.charsHit > 0 ? wpm : 0,
    cps: r.charsHit > 0 ? cps : 0,
    acc,
    lbl4: `স্কোর (Lv.${r.level})`,
    val4: String(r.score),
    lbl5: 'কম্বো',
    val5: `${r.combo}x`,
    lbl6: 'লাইফ',
    val6: '❤️'.repeat(Math.max(0, r.lives)) + '🖤'.repeat(Math.max(0, 5 - r.lives)),
  });
}

function rainLoop(now) {
  if (!kr || !kr.rain.running || kr.rain.paused) return;
  const r = kr.rain;
  const dt = Math.min(0.05, Math.max(0.001, (now - r.lastFrame) / 1000));
  r.lastFrame = now;
  r.elapsed += dt;

  // Spawn pacing
  const isWord = kr.prefs.pack === 'words_en' || kr.prefs.pack === 'words_bn' || kr.prefs.pack === 'code';
  const baseInterval = kr.prefs.rainSpeed === 'chill' ? 1.85 : kr.prefs.rainSpeed === 'turbo' ? 1.05 : 1.42;
  const interval = Math.max(0.48, (baseInterval - (r.level - 1) * 0.08) * (isWord ? 1.35 : 1.0));
  r.spawnTimer -= dt;
  const maxActive = isWord ? 5 : 8;
  if (r.spawnTimer <= 0 && r.items.length < maxActive) {
    spawnRainItem();
    r.spawnTimer = interval;
  }

  // Move falling items
  const floorY = r.h - 22;
  for (let i = r.items.length - 1; i >= 0; i--) {
    const it = r.items[i];
    it.y += it.speed * dt;
    if (it.y >= floorY) {
      if (r.lockedId === it.id) {
        r.lockedId = null;
        r.typed = '';
        const inp = document.getElementById('kr-live-input');
        if (inp) inp.value = '';
      }
      r.items.splice(i, 1);
      r.lives -= 1;
      r.combo = 0;
      r.misses += 1;
      recordWeakKey(it.text[0]);
      r.shake = 0.22;
      playSfx('life', kr.prefs.sound);
      if (r.lives <= 0) {
        drawRainFrame();
        endRainGame();
        return;
      }
    }
  }

  // Particles & popups
  for (let i = r.particles.length - 1; i >= 0; i--) {
    const p = r.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 240 * dt;
    p.life -= dt;
    if (p.life <= 0) r.particles.splice(i, 1);
  }
  for (let i = r.popups.length - 1; i >= 0; i--) {
    const pp = r.popups[i];
    pp.y -= 42 * dt;
    pp.life -= dt;
    if (pp.life <= 0) r.popups.splice(i, 1);
  }
  if (r.shake > 0) r.shake = Math.max(0, r.shake - dt);

  drawRainFrame();
  updateRainHud();
  kr.rafId = requestAnimationFrame(rainLoop);
}

function drawRainFrame() {
  const canvas = document.getElementById('kr-rain-canvas');
  if (!canvas || !kr) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const r = kr.rain;
  const dark = isDarkMode();

  ctx.save();
  ctx.scale(r.dpr, r.dpr);
  if (r.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
  }

  // Crisp themed backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, r.h);
  if (dark) {
    bg.addColorStop(0, '#050b1c');
    bg.addColorStop(1, '#0d1935');
  } else {
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(1, '#eef2ff');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, r.w, r.h);

  // Subtle vertical arcade lanes grid
  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.08)' : 'rgba(99,102,241,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < r.w; gx += 56) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, r.h);
    ctx.stroke();
  }
  for (let gy = 48; gy < r.h; gy += 56) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(r.w, gy);
    ctx.stroke();
  }

  // Danger floor line
  const floorY = r.h - 14;
  const floorGrad = ctx.createLinearGradient(0, floorY - 12, 0, floorY + 8);
  floorGrad.addColorStop(0, 'rgba(244,63,94,0)');
  floorGrad.addColorStop(1, 'rgba(244,63,94,0.34)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY - 12, r.w, 24);
  ctx.strokeStyle = 'rgba(244,63,94,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(r.w, floorY);
  ctx.stroke();

  // Falling chips
  const isWord = kr.prefs.pack === 'words_en' || kr.prefs.pack === 'words_bn' || kr.prefs.pack === 'code';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  for (const it of r.items) {
    const isLocked = r.lockedId === it.id;
    const dangerRatio = Math.max(0, Math.min(1, it.y / floorY));
    ctx.font = isWord ? '800 18px "Hind Siliguri", "Space Grotesk", sans-serif' : '900 22px "Space Grotesk", monospace';
    const textW = ctx.measureText(it.text).width;
    const cw = Math.max(46, textW + 26);
    const ch = 40;
    const x = it.x - cw / 2;
    const y = it.y - ch / 2;

    // Glow shadow
    ctx.save();
    ctx.shadowColor = isLocked
      ? 'rgba(0,210,255,0.65)'
      : dangerRatio > 0.72
        ? 'rgba(244,63,94,0.55)'
        : `hsla(${it.hue}, 85%, 58%, 0.35)`;
    ctx.shadowBlur = isLocked ? 18 : 10;
    drawRoundRect(ctx, x, y, cw, ch, 12);
    ctx.fillStyle = dark
      ? isLocked ? '#0b2a47' : 'rgba(15,23,42,0.92)'
      : isLocked ? '#fdf2f8' : '#ffffff';
    ctx.fill();
    ctx.restore();

    drawRoundRect(ctx, x, y, cw, ch, 12);
    ctx.lineWidth = isLocked ? 2.5 : 2;
    ctx.strokeStyle = isLocked
      ? '#00D2FF'
      : dangerRatio > 0.72
        ? '#f43f5e'
        : `hsl(${it.hue}, 82%, 58%)`;
    ctx.stroke();

    // Render matched prefix vs remaining
    const startX = it.x - textW / 2;
    if (isLocked && r.typed.length > 0) {
      const done = it.text.slice(0, r.typed.length);
      const rest = it.text.slice(r.typed.length);
      ctx.fillStyle = '#10b981';
      ctx.fillText(done, startX, it.y + 1);
      const dw = ctx.measureText(done).width;
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(rest, startX + dw, it.y + 1);
    } else {
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(it.text, startX, it.y + 1);
    }
  }

  // Particles
  for (const p of r.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = `hsl(${p.hue}, 90%, 60%)`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Score popups
  ctx.textAlign = 'center';
  ctx.font = '800 13px "Space Grotesk", sans-serif';
  for (const pp of r.popups) {
    const a = Math.max(0, pp.life / pp.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = dark ? '#fde047' : '#c026d3';
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  if (r.paused) {
    ctx.fillStyle = dark ? 'rgba(5,11,28,0.68)' : 'rgba(255,255,255,0.72)';
    ctx.fillRect(0, 0, r.w, r.h);
    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.font = '800 28px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('বিরতিতে আছে — Resume চাপো', r.w / 2, r.h / 2);
  }

  ctx.restore();
}

function handleRainInputText(val) {
  if (!kr || !kr.rain.running || kr.rain.paused) return;
  const r = kr.rain;
  const inp = document.getElementById('kr-live-input');
  const isWord = kr.prefs.pack === 'words_en' || kr.prefs.pack === 'words_bn' || kr.prefs.pack === 'code';
  const raw = String(val || '').trim();
  if (!raw) {
    r.lockedId = null;
    r.typed = '';
    renderKeyboardGuide();
    return;
  }

  const cmp = (a, b) => (kr.prefs.pack === 'words_bn' ? a === b : a.toLowerCase() === b.toLowerCase());
  const startsWith = (full, pre) => (kr.prefs.pack === 'words_bn' ? full.startsWith(pre) : full.toLowerCase().startsWith(pre.toLowerCase()));

  let target = r.lockedId ? r.items.find((it) => it.id === r.lockedId) : null;
  if (!target || !startsWith(target.text, raw)) {
    const candidates = r.items.filter((it) => startsWith(it.text, raw)).sort((a, b) => b.y - a.y);
    target = candidates[0] || null;
  }

  if (target) {
    r.lockedId = target.id;
    r.typed = raw;
    if (cmp(target.text, raw)) {
      // Boom! Destroy chip!
      const idx = r.items.findIndex((it) => it.id === target.id);
      if (idx >= 0) r.items.splice(idx, 1);
      r.combo += 1;
      r.maxCombo = Math.max(r.maxCombo, r.combo);
      r.hits += 1;
      r.charsHit += target.text.length;
      const mult = r.combo >= 15 ? 4 : r.combo >= 8 ? 3 : r.combo >= 4 ? 2 : 1;
      const pts = (isWord ? target.text.length * 15 : 25) * mult;
      r.score += pts;
      const nextLevel = 1 + Math.floor(r.hits / 10);
      if (nextLevel > r.level) {
        r.level = nextLevel;
        playSfx('level', kr.prefs.sound);
        spawnBurst(target.x, target.y, target.hue, `LEVEL ${r.level}!`);
      } else {
        playSfx('pop', kr.prefs.sound);
        spawnBurst(target.x, target.y, target.hue, mult > 1 ? `+${pts} · ${mult}x` : `+${pts}`);
      }
      r.lockedId = null;
      r.typed = '';
      if (inp) inp.value = '';
      flashKey(raw[raw.length - 1], true);
      if (r.items.length === 0) spawnRainItem();
    } else {
      playSfx('key', kr.prefs.sound);
      flashKey(raw[raw.length - 1], true);
    }
  } else {
    // Miss!
    r.combo = 0;
    r.misses += 1;
    recordWeakKey(raw[raw.length - 1]);
    playSfx('miss', kr.prefs.sound);
    flashKey(raw[raw.length - 1], false);
    if (inp) inp.value = r.typed;
  }
  updateRainHud();
  renderKeyboardGuide();
}

// ---------- MODE 2: REFLEX HIT ENGINE ----------
function nextReflexTarget() {
  if (!kr) return;
  const rf = kr.reflex;
  let next = pickPackItem(kr.prefs.pack);
  if (next === rf.current) next = pickPackItem(kr.prefs.pack);
  rf.current = next;
  rf.typed = '';
  rf.targetShownAt = performance.now();
  const targetEl = document.getElementById('kr-rfx-target');
  const typedEl = document.getElementById('kr-rfx-typed');
  const inp = document.getElementById('kr-live-input');
  if (targetEl) targetEl.textContent = next;
  if (typedEl) typedEl.textContent = '';
  if (inp) inp.value = '';
  renderKeyboardGuide();
}

function startReflexMode() {
  if (!kr) return;
  stopAllModes();
  kr.runWeakKeys = {};
  const rf = kr.reflex;
  rf.running = true;
  rf.duration = 30;
  rf.timeLeft = 30;
  rf.hits = 0;
  rf.charsHit = 0;
  rf.misses = 0;
  rf.combo = 0;
  rf.maxCombo = 0;
  rf.reactionMsSum = 0;
  rf.startedAt = performance.now();
  document.getElementById('kr-rfx-summary')?.classList.add('hidden');
  const lbl = document.getElementById('kr-start-rfx-label');
  if (lbl) lbl.textContent = 'আবার শুরু করো';
  nextReflexTarget();
  updateReflexHud();
  const inp = document.getElementById('kr-live-input');
  if (inp) inp.focus();
  kr.timerId = setInterval(() => {
    if (!kr || !kr.reflex.running) return;
    const elapsed = (performance.now() - rf.startedAt) / 1000;
    rf.timeLeft = Math.max(0, rf.duration - elapsed);
    const pct = (rf.timeLeft / rf.duration) * 100;
    const bar = document.getElementById('kr-rfx-progress');
    if (bar) bar.style.width = `${pct}%`;
    updateReflexHud();
    if (rf.timeLeft <= 0) endReflexMode();
  }, 100);
}

function endReflexMode() {
  if (!kr) return;
  const rf = kr.reflex;
  rf.running = false;
  if (kr.timerId) {
    clearInterval(kr.timerId);
    kr.timerId = null;
  }
  const wpm = (rf.charsHit / 5) / (rf.duration / 60);
  const cps = rf.charsHit / rf.duration;
  const tot = rf.charsHit + rf.misses;
  const acc = tot > 0 ? (rf.charsHit / tot) * 100 : 100;
  const avgMs = rf.hits > 0 ? Math.round(rf.reactionMsSum / rf.hits) : 0;
  const res = commitRun({
    mode: 'reflex',
    wpm, cps, acc,
    score: rf.hits * 40 + rf.maxCombo * 10,
    combo: rf.maxCombo,
    hits: rf.charsHit,
    misses: rf.misses,
    avgMs,
  });
  const targetEl = document.getElementById('kr-rfx-target');
  if (targetEl) targetEl.textContent = 'DONE!';
  const sum = document.getElementById('kr-rfx-summary');
  if (sum) {
    sum.classList.remove('hidden');
    sum.innerHTML = buildSummaryMarkup(res, {
      wpm, cps, acc,
      extraLabel: 'গড় সময়',
      extraVal: avgMs ? `${avgMs}ms` : '—',
    });
  }
}

function updateReflexHud() {
  if (!kr) return;
  const rf = kr.reflex;
  const elapsed = Math.max(1, (performance.now() - rf.startedAt) / 1000);
  const wpm = rf.charsHit > 0 ? (rf.charsHit / 5) / (elapsed / 60) : 0;
  const cps = rf.charsHit > 0 ? rf.charsHit / elapsed : 0;
  const tot = rf.charsHit + rf.misses;
  const acc = tot > 0 ? (rf.charsHit / tot) * 100 : 100;
  const avgMs = rf.hits > 0 ? Math.round(rf.reactionMsSum / rf.hits) : 0;
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set('kr-rfx-time', `${Math.ceil(rf.timeLeft)}s`);
  set('kr-rfx-ms', avgMs ? `${avgMs}ms` : '—');
  set('kr-rfx-hits', String(rf.hits));
  updateHud({
    wpm, cps, acc,
    lbl4: 'হিট',
    val4: String(rf.hits),
    lbl5: 'কম্বো',
    val5: `${rf.combo}x`,
    lbl6: 'সময়',
    val6: `${Math.ceil(rf.timeLeft)}s`,
  });
}

function handleReflexInputText(val) {
  if (!kr || !kr.reflex.running) return;
  const rf = kr.reflex;
  const raw = String(val || '').trim();
  if (!raw) return;
  const box = document.getElementById('kr-rfx-box');
  const inp = document.getElementById('kr-live-input');
  const startsWith = (full, pre) => (kr.prefs.pack === 'words_bn' ? full.startsWith(pre) : full.toLowerCase().startsWith(pre.toLowerCase()));
  const exact = (a, b) => (kr.prefs.pack === 'words_bn' ? a === b : a.toLowerCase() === b.toLowerCase());

  if (startsWith(rf.current, raw)) {
    rf.typed = raw;
    const tEl = document.getElementById('kr-rfx-typed');
    if (tEl) tEl.textContent = raw;
    if (exact(rf.current, raw)) {
      rf.hits += 1;
      rf.charsHit += rf.current.length;
      rf.combo += 1;
      rf.maxCombo = Math.max(rf.maxCombo, rf.combo);
      rf.reactionMsSum += performance.now() - rf.targetShownAt;
      playSfx('pop', kr.prefs.sound);
      flashKey(raw[raw.length - 1], true);
      if (box) {
        box.classList.add('scale-105', 'border-emerald-400');
        setTimeout(() => box.classList.remove('scale-105', 'border-emerald-400'), 110);
      }
      nextReflexTarget();
    } else {
      playSfx('key', kr.prefs.sound);
      flashKey(raw[raw.length - 1], true);
    }
  } else {
    rf.misses += 1;
    rf.combo = 0;
    recordWeakKey(rf.current[rf.typed.length] || raw[raw.length - 1]);
    playSfx('miss', kr.prefs.sound);
    flashKey(raw[raw.length - 1], false);
    if (inp) inp.value = rf.typed;
    if (box) {
      box.classList.add('border-rose-500', '-translate-x-1');
      setTimeout(() => box.classList.remove('border-rose-500', '-translate-x-1'), 120);
    }
  }
  updateReflexHud();
  renderKeyboardGuide();
}

// ---------- MODE 3: SPEED TEST ENGINE ----------
function pickPassage(lang, prev) {
  const pool = lang === 'bn' ? TEST_PASSAGES_BN : TEST_PASSAGES_EN;
  let pick = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && pick === prev) {
    pick = pool[(pool.indexOf(prev) + 1) % pool.length];
  }
  return pick;
}

function resetSpeedTest(newPassage = false) {
  if (!kr) return;
  if (kr.timerId) {
    clearInterval(kr.timerId);
    kr.timerId = null;
  }
  const sp = kr.speed;
  sp.running = false;
  sp.finished = false;
  sp.duration = Number(kr.prefs.speedDuration) || 60;
  sp.timeLeft = sp.duration;
  sp.typed = '';
  sp.errors = 0;
  sp.startedAt = 0;
  kr.runWeakKeys = {};
  if (newPassage || !sp.passage) {
    sp.passage = pickPassage(kr.prefs.speedLang, sp.passage);
  }
  document.getElementById('kr-spd-summary')?.classList.add('hidden');
  const bar = document.getElementById('kr-spd-progress');
  if (bar) bar.style.width = '100%';
  const tEl = document.getElementById('kr-spd-time');
  if (tEl) tEl.textContent = String(sp.duration);
  const eEl = document.getElementById('kr-spd-errs');
  if (eEl) eEl.textContent = '0';
  const inp = document.getElementById('kr-live-input');
  if (inp) inp.value = '';
  renderSpeedPassage();
  updateHud({
    wpm: 0, cps: 0, acc: 100,
    lbl4: 'ভুল', val4: '0',
    lbl5: 'অক্ষর', val5: `0/${sp.passage.length}`,
    lbl6: 'সময়', val6: `${sp.duration}s`,
  });
  renderKeyboardGuide();
}

function renderSpeedPassage() {
  const el = document.getElementById('kr-spd-text');
  if (!el || !kr) return;
  const { passage, typed } = kr.speed;
  let html = '';
  for (let i = 0; i < passage.length; i++) {
    const ch = passage[i];
    const disp = ch === ' ' ? ' ' : esc(ch);
    if (i < typed.length) {
      if (typed[i] === ch) {
        html += `<span class="text-emerald-600 dark:text-emerald-400">${disp}</span>`;
      } else {
        html += `<span class="rounded bg-rose-500/25 text-rose-600 dark:text-rose-300">${ch === ' ' ? '·' : disp}</span>`;
      }
    } else if (i === typed.length) {
      html += `<span class="rounded bg-fuchsia-500/30 underline decoration-fuchsia-500 decoration-2 underline-offset-4 kx-text">${disp}</span>`;
    } else {
      html += `<span class="kx-subtle">${disp}</span>`;
    }
  }
  el.innerHTML = html;
}

function startSpeedTimerIfNeeded() {
  if (!kr || kr.speed.running || kr.speed.finished) return;
  const sp = kr.speed;
  sp.running = true;
  sp.startedAt = performance.now();
  kr.timerId = setInterval(() => {
    if (!kr || !kr.speed.running) return;
    const elapsed = (performance.now() - sp.startedAt) / 1000;
    sp.timeLeft = Math.max(0, sp.duration - elapsed);
    const bar = document.getElementById('kr-spd-progress');
    if (bar) bar.style.width = `${(sp.timeLeft / sp.duration) * 100}%`;
    const tEl = document.getElementById('kr-spd-time');
    if (tEl) tEl.textContent = String(Math.ceil(sp.timeLeft));
    updateSpeedMetrics(elapsed);
    if (sp.timeLeft <= 0) finishSpeedTest();
  }, 100);
}

function countSpeedCorrect() {
  const { passage, typed } = kr.speed;
  let ok = 0;
  for (let i = 0; i < typed.length && i < passage.length; i++) {
    if (typed[i] === passage[i]) ok++;
  }
  return ok;
}

function updateSpeedMetrics(elapsedSec) {
  if (!kr) return;
  const sp = kr.speed;
  const secs = Math.max(0.5, elapsedSec);
  const ok = countSpeedCorrect();
  const wpm = (ok / 5) / (secs / 60);
  const cps = ok / secs;
  const acc = sp.typed.length > 0 ? (ok / sp.typed.length) * 100 : 100;
  updateHud({
    wpm, cps, acc,
    lbl4: 'ভুল', val4: String(sp.errors),
    lbl5: 'অক্ষর', val5: `${sp.typed.length}/${sp.passage.length}`,
    lbl6: 'সময়', val6: `${Math.ceil(sp.timeLeft)}s`,
  });
}

function finishSpeedTest() {
  if (!kr || kr.speed.finished) return;
  const sp = kr.speed;
  sp.running = false;
  sp.finished = true;
  if (kr.timerId) {
    clearInterval(kr.timerId);
    kr.timerId = null;
  }
  const elapsed = sp.startedAt ? Math.max(1, (performance.now() - sp.startedAt) / 1000) : sp.duration;
  const secs = Math.min(sp.duration, elapsed);
  const ok = countSpeedCorrect();
  const wpm = (ok / 5) / (secs / 60);
  const cps = ok / secs;
  const acc = sp.typed.length > 0 ? (ok / sp.typed.length) * 100 : 100;
  const res = commitRun({
    mode: 'speed',
    wpm, cps, acc,
    score: Math.round(wpm * (acc / 100) * 10),
    hits: ok,
    misses: sp.errors,
  });
  playSfx('level', kr.prefs.sound);
  const sum = document.getElementById('kr-spd-summary');
  if (sum) {
    sum.classList.remove('hidden');
    sum.innerHTML = buildSummaryMarkup(res, {
      wpm, cps, acc,
      extraLabel: 'সঠিক অক্ষর',
      extraVal: String(ok),
    });
  }
}

function handleSpeedInputText(val) {
  if (!kr || kr.speed.finished) return;
  const sp = kr.speed;
  const next = String(val || '');
  if (!next.length && !sp.running) return;
  startSpeedTimerIfNeeded();

  // Detect new character accuracy feedback
  if (next.length > sp.typed.length) {
    const idx = next.length - 1;
    const ch = next[idx];
    const exp = sp.passage[idx];
    if (ch === exp) {
      playSfx('key', kr.prefs.sound);
      flashKey(ch, true);
    } else {
      sp.errors += 1;
      recordWeakKey(exp || ch);
      playSfx('miss', kr.prefs.sound);
      flashKey(ch, false);
      const eEl = document.getElementById('kr-spd-errs');
      if (eEl) eEl.textContent = String(sp.errors);
    }
  }
  sp.typed = next.slice(0, sp.passage.length);
  renderSpeedPassage();
  const elapsed = sp.startedAt ? (performance.now() - sp.startedAt) / 1000 : 1;
  updateSpeedMetrics(elapsed);
  renderKeyboardGuide();
  if (sp.typed.length >= sp.passage.length) finishSpeedTest();
}

// ---------- Mode Switching & Cleanup ----------
function stopAllModes() {
  if (!kr) return;
  kr.rain.running = false;
  kr.rain.paused = false;
  kr.reflex.running = false;
  kr.speed.running = false;
  if (kr.rafId) {
    cancelAnimationFrame(kr.rafId);
    kr.rafId = null;
  }
  if (kr.timerId) {
    clearInterval(kr.timerId);
    kr.timerId = null;
  }
  document.getElementById('kr-btn-pause')?.classList.add('hidden');
  document.getElementById('kr-btn-restart-top')?.classList.add('hidden');
}

function applyModeUI(mode) {
  if (!kr) return;
  stopAllModes();
  kr.prefs.mode = mode;
  saveJson(PREFS_KEY, kr.prefs);

  document.querySelectorAll('.kr-mode-tab').forEach((btn) => {
    const active = btn.getAttribute('data-kr-mode') === mode;
    btn.className = active
      ? 'kr-mode-tab rounded-lg bg-gradient-to-r from-fuchsia-600 to-violet-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition'
      : 'kr-mode-tab rounded-lg px-3.5 py-2 text-xs font-bold kx-muted hover:kx-text transition';
  });

  const rainPane = document.getElementById('kr-pane-rain');
  const rfxPane = document.getElementById('kr-pane-reflex');
  const spdPane = document.getElementById('kr-pane-speed');
  if (rainPane) rainPane.classList.toggle('hidden', mode !== 'rain');
  if (rfxPane) {
    rfxPane.classList.toggle('hidden', mode !== 'reflex');
    rfxPane.classList.toggle('flex', mode === 'reflex');
  }
  if (spdPane) {
    spdPane.classList.toggle('hidden', mode !== 'speed');
    spdPane.classList.toggle('flex', mode === 'speed');
  }

  // Toggle sub-controls
  const packSel = document.getElementById('kr-pack-select');
  const speedSel = document.getElementById('kr-speed-select');
  const durSel = document.getElementById('kr-duration-select');
  const langSel = document.getElementById('kr-lang-select');
  if (packSel) packSel.classList.toggle('hidden', mode === 'speed');
  if (speedSel) speedSel.classList.toggle('hidden', mode !== 'rain');
  if (durSel) durSel.classList.toggle('hidden', mode !== 'speed');
  if (langSel) langSel.classList.toggle('hidden', mode !== 'speed');

  const inp = document.getElementById('kr-live-input');
  if (inp) inp.value = '';

  if (mode === 'rain') {
    sizeRainCanvas();
    drawRainFrame();
    document.getElementById('kr-rain-overlay')?.classList.remove('hidden');
    updateHud({ wpm: 0, cps: 0, acc: 100, lbl4: 'স্কোর', val4: '0', lbl5: 'কম্বো', val5: '0x', lbl6: 'লাইফ', val6: '❤️❤️❤️❤️❤️' });
  } else if (mode === 'reflex') {
    const tEl = document.getElementById('kr-rfx-target');
    if (tEl) tEl.textContent = 'READY';
    const bar = document.getElementById('kr-rfx-progress');
    if (bar) bar.style.width = '100%';
    document.getElementById('kr-rfx-summary')?.classList.add('hidden');
    updateHud({ wpm: 0, cps: 0, acc: 100, lbl4: 'হিট', val4: '0', lbl5: 'কম্বো', val5: '0x', lbl6: 'সময়', val6: '30s' });
  } else if (mode === 'speed') {
    resetSpeedTest(true);
  }
  renderKeyboardGuide();
}

// ---------- Mount & Unmount ----------
export function mountKeyRushStudio(state) {
  unmountKeyRushStudio();
  const root = document.getElementById('keyrush-root');
  if (!root) return;

  const savedStats = { ...defaultStats(), ...loadJson(STATS_KEY, {}) };
  if (!savedStats.weakKeys || typeof savedStats.weakKeys !== 'object') savedStats.weakKeys = {};
  const savedBoard = Array.isArray(loadJson(BOARD_KEY, [])) ? loadJson(BOARD_KEY, []) : [];
  const savedPrefs = { ...defaultPrefs(state?.user), ...loadJson(PREFS_KEY, {}) };

  kr = {
    prefs: savedPrefs,
    stats: savedStats,
    board: savedBoard,
    boardFilter: 'all',
    runWeakKeys: {},
    rafId: null,
    timerId: null,
    kbFlash: { key: '', state: '' },
    kbFlashTimer: null,
    rain: {
      running: false, paused: false, w: 680, h: 420, dpr: 1,
      items: [], particles: [], popups: [], lockedId: null, typed: '',
      score: 0, lives: 5, combo: 0, maxCombo: 0, level: 1,
      hits: 0, charsHit: 0, misses: 0, spawnTimer: 0, elapsed: 0, lastFrame: 0, shake: 0,
    },
    reflex: {
      running: false, duration: 30, timeLeft: 30, current: '', typed: '',
      hits: 0, charsHit: 0, misses: 0, combo: 0, maxCombo: 0,
      targetShownAt: 0, reactionMsSum: 0, startedAt: 0,
    },
    speed: {
      running: false, finished: false, duration: Number(savedPrefs.speedDuration) || 60,
      timeLeft: Number(savedPrefs.speedDuration) || 60, passage: '', typed: '', errors: 0, startedAt: 0,
    },
    onKeyDown: null,
    onResize: null,
  };

  // Hydrate controls
  const nameInp = document.getElementById('kr-player-name');
  if (nameInp) {
    nameInp.value = kr.prefs.playerName || 'Player';
    nameInp.addEventListener('input', () => {
      if (!kr) return;
      kr.prefs.playerName = (nameInp.value || '').trim().slice(0, 22) || 'Player';
      saveJson(PREFS_KEY, kr.prefs);
    });
  }
  const packSel = document.getElementById('kr-pack-select');
  if (packSel) {
    packSel.value = kr.prefs.pack;
    packSel.addEventListener('change', () => {
      if (!kr) return;
      kr.prefs.pack = packSel.value;
      saveJson(PREFS_KEY, kr.prefs);
      if (kr.prefs.mode === 'rain' && kr.rain.running) startRainGame();
      if (kr.prefs.mode === 'reflex' && kr.reflex.running) startReflexMode();
    });
  }
  const speedSel = document.getElementById('kr-speed-select');
  if (speedSel) {
    speedSel.value = kr.prefs.rainSpeed;
    speedSel.addEventListener('change', () => {
      if (!kr) return;
      kr.prefs.rainSpeed = speedSel.value;
      saveJson(PREFS_KEY, kr.prefs);
    });
  }
  const durSel = document.getElementById('kr-duration-select');
  if (durSel) {
    durSel.value = String(kr.prefs.speedDuration);
    durSel.addEventListener('change', () => {
      if (!kr) return;
      kr.prefs.speedDuration = Number(durSel.value) || 60;
      saveJson(PREFS_KEY, kr.prefs);
      if (kr.prefs.mode === 'speed') resetSpeedTest(false);
    });
  }
  const langSel = document.getElementById('kr-lang-select');
  if (langSel) {
    langSel.value = kr.prefs.speedLang;
    langSel.addEventListener('change', () => {
      if (!kr) return;
      kr.prefs.speedLang = langSel.value;
      saveJson(PREFS_KEY, kr.prefs);
      if (kr.prefs.mode === 'speed') resetSpeedTest(true);
    });
  }

  // Sound toggle
  const syncSoundLabel = () => {
    const lbl = document.getElementById('kr-sound-label');
    if (lbl && kr) lbl.textContent = kr.prefs.sound ? 'SFX On' : 'Muted';
  };
  syncSoundLabel();
  document.getElementById('kr-btn-sound')?.addEventListener('click', () => {
    if (!kr) return;
    kr.prefs.sound = !kr.prefs.sound;
    saveJson(PREFS_KEY, kr.prefs);
    syncSoundLabel();
  });

  // Visual keyboard toggle
  document.getElementById('kr-btn-kb-toggle')?.addEventListener('click', () => {
    if (!kr) return;
    kr.prefs.showKeyboard = !kr.prefs.showKeyboard;
    saveJson(PREFS_KEY, kr.prefs);
    renderKeyboardGuide();
  });

  // Mode tabs
  document.querySelectorAll('.kr-mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.getAttribute('data-kr-mode');
      if (m) applyModeUI(m);
    });
  });

  // Start / Control buttons
  document.getElementById('kr-btn-start-rain')?.addEventListener('click', startRainGame);
  document.getElementById('kr-btn-restart-top')?.addEventListener('click', startRainGame);
  document.getElementById('kr-btn-pause')?.addEventListener('click', togglePauseRain);
  document.getElementById('kr-btn-start-reflex')?.addEventListener('click', startReflexMode);
  document.getElementById('kr-btn-new-passage')?.addEventListener('click', () => resetSpeedTest(true));
  document.getElementById('kr-btn-restart-speed')?.addEventListener('click', () => {
    resetSpeedTest(false);
    document.getElementById('kr-live-input')?.focus();
  });

  // Leaderboard filters & inline reset confirmation
  document.querySelectorAll('.kr-bf').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!kr) return;
      kr.boardFilter = btn.getAttribute('data-kr-filter') || 'all';
      renderLeaderboard();
    });
  });
  const resetAsk = document.getElementById('kr-btn-reset-ask');
  const resetYes = document.getElementById('kr-btn-reset-yes');
  const resetNo = document.getElementById('kr-btn-reset-no');
  resetAsk?.addEventListener('click', () => {
    resetAsk.classList.add('hidden');
    resetYes?.classList.remove('hidden');
    resetNo?.classList.remove('hidden');
  });
  resetNo?.addEventListener('click', () => {
    resetYes?.classList.add('hidden');
    resetNo.classList.add('hidden');
    resetAsk?.classList.remove('hidden');
  });
  resetYes?.addEventListener('click', () => {
    if (!kr) return;
    kr.stats = defaultStats();
    kr.board = [];
    saveJson(STATS_KEY, kr.stats);
    saveJson(BOARD_KEY, kr.board);
    resetYes.classList.add('hidden');
    resetNo?.classList.add('hidden');
    resetAsk?.classList.remove('hidden');
    renderStatsPanel();
    renderLeaderboard();
  });

  // Live capture input (works for EN + Bangla Unicode IME + Mobile!)
  const liveInput = document.getElementById('kr-live-input');
  if (liveInput) {
    liveInput.addEventListener('input', (e) => {
      if (!kr || e.isComposing) return;
      if (kr.prefs.mode === 'rain') handleRainInputText(liveInput.value);
      else if (kr.prefs.mode === 'reflex') handleReflexInputText(liveInput.value);
      else if (kr.prefs.mode === 'speed') handleSpeedInputText(liveInput.value);
    });
    liveInput.addEventListener('compositionend', () => {
      if (!kr) return;
      if (kr.prefs.mode === 'rain') handleRainInputText(liveInput.value);
      else if (kr.prefs.mode === 'reflex') handleReflexInputText(liveInput.value);
      else if (kr.prefs.mode === 'speed') handleSpeedInputText(liveInput.value);
    });
  }

  // Global keyboard shortcut & seamless focus redirect
  kr.onKeyDown = (e) => {
    if (!kr) return;
    const active = document.activeElement;
    const isTypingInName = active && active.id === 'kr-player-name';
    if (isTypingInName) return;

    if (e.key === 'Escape' && kr.prefs.mode === 'rain' && kr.rain.running) {
      e.preventDefault();
      togglePauseRain();
      return;
    }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      if (kr.prefs.mode === 'rain' && !kr.rain.running) {
        e.preventDefault();
        startRainGame();
        return;
      }
      if (kr.prefs.mode === 'reflex' && !kr.reflex.running) {
        e.preventDefault();
        startReflexMode();
        return;
      }
    }
    // Auto-focus live input when user just starts pressing letters on the page!
    if (liveInput && active !== liveInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      liveInput.focus();
    }
  };
  window.addEventListener('keydown', kr.onKeyDown);

  kr.onResize = () => {
    if (kr && kr.prefs.mode === 'rain') {
      sizeRainCanvas();
      drawRainFrame();
    }
  };
  window.addEventListener('resize', kr.onResize);

  // Initial draw
  renderStatsPanel();
  renderLeaderboard();
  applyModeUI(kr.prefs.mode || 'rain');
}

export function unmountKeyRushStudio() {
  if (!kr) return;
  stopAllModes();
  if (kr.kbFlashTimer) clearTimeout(kr.kbFlashTimer);
  if (kr.onKeyDown) window.removeEventListener('keydown', kr.onKeyDown);
  if (kr.onResize) window.removeEventListener('resize', kr.onResize);
  kr = null;
}
