// KLORIX TECH - Leadix (Free Lead Generator & Prospect Finder)
// 100% Free Engine · Zero Paid API Keys · Zero Quota Errors
// Pricing: 100% Free for Admin · ৳100 / 24h Day Pass for Clients
// Features:
//   - Any Location Worldwide + Bangladesh Division -> District -> Upazila + Live Union/Address Autocomplete
//   - Instruction-First Area & Intent Parser (Bangla + English): honors sub-areas & exact niche written/spoken in brief!
//   - Zero silent fallback bugs (never dumps wrong city leads) + auto-clears stale city results
//   - Instant Live Voice-to-Text Mic (SpeechRecognition, bn-BD / en-US, streaming right into brief box like Cutix!)
//   - Free Multi-Source Discovery: Live Map Directory (Overpass + Nominatim) + Server-Side Website Contact Scanner (/api/leadix/enrich)
//   - Extracts Phone, WhatsApp, Email, Website, Facebook, Instagram, LinkedIn, YouTube, TikTok & X
//   - Lead Counts: 10 / 20 / 30 / 50 / 100 + Inline Quick-Edit + 1-Click Google/FB/Map Lookup + Excel CSV Export

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LEADIX_SAVED_LS = 'klorix.leadix.campaigns.v1';
const LEADIX_CURRENT_LS = 'klorix.leadix.current.v1';
const LEADIX_PREFS_LS = 'klorix.leadix.prefs.v2';

const BD_DIVISIONS_FALLBACK = [
  'Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Barishal', 'Sylhet', 'Rangpur', 'Mymensingh',
];

const AREA_PRESETS = [
  'Mirpur 10, Dhaka',
  'Dhanmondi, Dhaka',
  'Uttara, Dhaka',
  'Gulshan, Dhaka',
  'Banani, Dhaka',
  'Cumilla',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Gazipur',
  'Narayanganj',
];

// Built-in bbox [south, west, north, east] for instant, zero-latency geocoding of major BD cities & Dhaka/Cumilla areas
const BD_AREA_BBOX = {
  // Major cities
  cumilla: [23.40, 91.11, 23.53, 91.25],
  comilla: [23.40, 91.11, 23.53, 91.25],
  dhaka: [23.70, 90.33, 23.89, 90.47],
  chattogram: [22.27, 91.75, 22.42, 91.90],
  chittagong: [22.27, 91.75, 22.42, 91.90],
  sylhet: [24.84, 91.81, 24.96, 91.94],
  rajshahi: [24.33, 88.54, 24.43, 88.68],
  khulna: [22.76, 89.49, 22.88, 89.62],
  gazipur: [23.94, 90.33, 24.06, 90.46],
  narayanganj: [23.57, 90.45, 23.68, 90.56],
  barishal: [22.66, 90.31, 22.75, 90.41],
  barisal: [22.66, 90.31, 22.75, 90.41],
  rangpur: [25.70, 89.19, 25.80, 89.31],
  mymensingh: [24.71, 90.35, 24.80, 90.46],
  bogura: [24.80, 89.32, 24.89, 89.43],
  bogra: [24.80, 89.32, 24.89, 89.43],
  // Dhaka neighborhoods (tight accurate boxes!)
  'mirpur 10': [23.798, 90.356, 23.818, 90.382],
  'mirpur-10': [23.798, 90.356, 23.818, 90.382],
  'mirpur 1': [23.788, 90.342, 23.808, 90.364],
  'mirpur 2': [23.797, 90.348, 23.814, 90.366],
  'mirpur 6': [23.803, 90.356, 23.820, 90.372],
  'mirpur 11': [23.810, 90.358, 23.828, 90.378],
  'mirpur 12': [23.818, 90.355, 23.838, 90.378],
  'mirpur 14': [23.792, 90.378, 23.810, 90.398],
  mirpur: [23.785, 90.345, 23.835, 90.392],
  kazipara: [23.789, 90.366, 23.805, 90.384],
  shewrapara: [23.781, 90.368, 23.797, 90.386],
  agargaon: [23.770, 90.365, 23.786, 90.384],
  pallabi: [23.815, 90.350, 23.838, 90.375],
  kallyanpur: [23.773, 90.349, 23.788, 90.366],
  gabtoli: [23.772, 90.335, 23.788, 90.356],
  shyamoli: [23.765, 90.356, 23.782, 90.375],
  mohammadpur: [23.748, 90.345, 23.775, 90.372],
  dhanmondi: [23.733, 90.362, 23.758, 90.386],
  kalabagan: [23.740, 90.374, 23.756, 90.388],
  panthapath: [23.745, 90.374, 23.758, 90.394],
  'green road': [23.740, 90.380, 23.758, 90.395],
  farmgate: [23.750, 90.380, 23.766, 90.398],
  karwanbazar: [23.746, 90.386, 23.760, 90.402],
  'karwan bazar': [23.746, 90.386, 23.760, 90.402],
  shahbagh: [23.730, 90.385, 23.746, 90.404],
  motijheel: [23.720, 90.408, 23.740, 90.428],
  paltan: [23.724, 90.400, 23.742, 90.418],
  gulshan: [23.772, 90.400, 23.804, 90.428],
  banani: [23.785, 90.395, 23.804, 90.414],
  mohakhali: [23.768, 90.388, 23.788, 90.410],
  badda: [23.768, 90.414, 23.796, 90.436],
  rampura: [23.752, 90.410, 23.772, 90.434],
  khilgaon: [23.740, 90.416, 23.764, 90.440],
  jatrabari: [23.698, 90.422, 23.724, 90.448],
  uttara: [23.855, 90.375, 23.890, 90.412],
  bashundhara: [23.805, 90.422, 23.835, 90.455],
  savar: [23.815, 90.230, 23.885, 90.300],
  // Cumilla sub-areas
  kandirpar: [23.455, 91.175, 23.470, 91.192],
  kotbari: [23.418, 91.125, 23.450, 91.158],
  laksam: [23.225, 91.100, 23.265, 91.145],
  barura: [23.360, 91.030, 23.400, 91.075],
  chandina: [23.465, 90.985, 23.510, 91.035],
  burichang: [23.530, 91.105, 23.575, 91.155],
  daudkandi: [23.515, 90.695, 23.560, 90.745],
  debidwar: [23.575, 90.975, 23.620, 91.020],
  // Chattogram sub-areas
  agrabad: [22.312, 91.800, 22.338, 91.828],
  nasirabad: [22.356, 91.808, 22.382, 91.838],
  gec: [22.350, 91.812, 22.368, 91.832],
  chawkbazar: [22.346, 91.830, 22.364, 91.848],
};

// Bangla / Banglish / English area aliases extracted directly from instruction text!
const BRIEF_AREA_ALIASES = [
  ['মিরপুর ১০', 'mirpur 10'],
  ['মিরপুর-১০', 'mirpur 10'],
  ['মিরপুর 10', 'mirpur 10'],
  ['mirpur 10', 'mirpur 10'],
  ['mirpur-10', 'mirpur 10'],
  ['মিরপুর ১', 'mirpur 1'],
  ['মিরপুর ২', 'mirpur 2'],
  ['মিরপুর ৬', 'mirpur 6'],
  ['মিরপুর ১১', 'mirpur 11'],
  ['মিরপুর ১২', 'mirpur 12'],
  ['মিরপুর ১৪', 'mirpur 14'],
  ['মিরপুর', 'mirpur'],
  ['কাজীপাড়া', 'kazipara'],
  ['কাজিপাড়া', 'kazipara'],
  ['কাজীপাড়া', 'kazipara'],
  ['কাজিপাড়া', 'kazipara'],
  ['kazipara', 'kazipara'],
  ['শেওড়াপাড়া', 'shewrapara'],
  ['শেওড়াপাড়া', 'shewrapara'],
  ['শেওরাপাড়া', 'shewrapara'],
  ['shewrapara', 'shewrapara'],
  ['আগারগাঁও', 'agargaon'],
  ['agargaon', 'agargaon'],
  ['পল্লবী', 'pallabi'],
  ['pallabi', 'pallabi'],
  ['কল্যাণপুর', 'kallyanpur'],
  ['kallyanpur', 'kallyanpur'],
  ['গাবতলী', 'gabtoli'],
  ['gabtoli', 'gabtoli'],
  ['শ্যামলী', 'shyamoli'],
  ['shyamoli', 'shyamoli'],
  ['মোহাম্মদপুর', 'mohammadpur'],
  ['mohammadpur', 'mohammadpur'],
  ['ধানমন্ডি', 'dhanmondi'],
  ['dhanmondi', 'dhanmondi'],
  ['কলাবাগান', 'kalabagan'],
  ['kalabagan', 'kalabagan'],
  ['পান্থপথ', 'panthapath'],
  ['panthapath', 'panthapath'],
  ['গ্রিন রোড', 'green road'],
  ['green road', 'green road'],
  ['ফার্মগেট', 'farmgate'],
  ['farmgate', 'farmgate'],
  ['কারওয়ান বাজার', 'karwan bazar'],
  ['কারওয়ান বাজার', 'karwan bazar'],
  ['শাহবাগ', 'shahbagh'],
  ['shahbagh', 'shahbagh'],
  ['মতিঝিল', 'motijheel'],
  ['motijheel', 'motijheel'],
  ['পল্টন', 'paltan'],
  ['paltan', 'paltan'],
  ['গুলশান', 'gulshan'],
  ['gulshan', 'gulshan'],
  ['বনানী', 'banani'],
  ['banani', 'banani'],
  ['মহাখালী', 'mohakhali'],
  ['mohakhali', 'mohakhali'],
  ['বাড্ডা', 'badda'],
  ['badda', 'badda'],
  ['রামপুরা', 'rampura'],
  ['rampura', 'rampura'],
  ['খিলগাঁও', 'khilgaon'],
  ['khilgaon', 'khilgaon'],
  ['যাত্রাবাড়ী', 'jatrabari'],
  ['যাত্রাবাড়ী', 'jatrabari'],
  ['jatrabari', 'jatrabari'],
  ['উত্তরা', 'uttara'],
  ['uttara', 'uttara'],
  ['বসুন্ধরা', 'bashundhara'],
  ['bashundhara', 'bashundhara'],
  ['সাভার', 'savar'],
  ['savar', 'savar'],
  ['কান্দিরপাড়', 'kandirpar'],
  ['কান্দিরপাড়', 'kandirpar'],
  ['kandirpar', 'kandirpar'],
  ['কোটবাড়ি', 'kotbari'],
  ['কোটবাড়ী', 'kotbari'],
  ['kotbari', 'kotbari'],
  ['লাকসাম', 'laksam'],
  ['laksam', 'laksam'],
  ['বরুড়া', 'barura'],
  ['বরুড়া', 'barura'],
  ['barura', 'barura'],
  ['চান্দিনা', 'chandina'],
  ['chandina', 'chandina'],
  ['বুড়িচং', 'burichang'],
  ['বুড়িচং', 'burichang'],
  ['burichang', 'burichang'],
  ['দাউদকান্দি', 'daudkandi'],
  ['daudkandi', 'daudkandi'],
  ['দেবিদ্বার', 'debidwar'],
  ['debidwar', 'debidwar'],
  ['কুমিল্লা', 'cumilla'],
  ['cumilla', 'cumilla'],
  ['comilla', 'cumilla'],
  ['ঢাকা', 'dhaka'],
  ['dhaka', 'dhaka'],
  ['চট্টগ্রাম', 'chattogram'],
  ['chattogram', 'chattogram'],
  ['chittagong', 'chattogram'],
  ['সিলেট', 'sylhet'],
  ['sylhet', 'sylhet'],
  ['রাজশাহী', 'rajshahi'],
  ['rajshahi', 'rajshahi'],
  ['খুলনা', 'khulna'],
  ['khulna', 'khulna'],
  ['গাজীপুর', 'gazipur'],
  ['gazipur', 'gazipur'],
  ['নারায়ণগঞ্জ', 'narayanganj'],
  ['নারায়ণগঞ্জ', 'narayanganj'],
  ['narayanganj', 'narayanganj'],
  ['বরিশাল', 'barishal'],
  ['barishal', 'barishal'],
  ['রংপুর', 'rangpur'],
  ['rangpur', 'rangpur'],
  ['ময়মনসিংহ', 'mymensingh'],
  ['ময়মনসিংহ', 'mymensingh'],
  ['mymensingh', 'mymensingh'],
  ['বগুড়া', 'bogura'],
  ['বগুড়া', 'bogura'],
  ['bogura', 'bogura'],
  ['আগ্রাবাদ', 'agrabad'],
  ['agrabad', 'agrabad'],
  ['নাসিরাবাদ', 'nasirabad'],
  ['nasirabad', 'nasirabad'],
];

const NICHE_PRESETS = [
  'IT & Networking Training Center',
  'Education & Coaching Center',
  'School & College',
  'Madrasa & Islamic Institute',
  'Clinic, Hospital & Diagnostic',
  'Dental & Skin Care',
  'Restaurant & Cafe',
  'IT, Software & Digital Agency',
  'Real Estate & Developers',
  'Salon, Beauty Parlor & Gym',
  'Travel Agency & Visa Consultancy',
  'Fashion Boutique & Clothing',
  'Electronics & Mobile Shop',
  'Pharmacy & Medicine',
  'Hotel & Resort',
  'Bank & Finance',
];

const LEAD_COUNTS = [10, 20, 30, 50, 100];

const STATUS_OPTS = [
  { id: 'new', label: 'New', bg: 'rgba(14,165,233,.14)', fg: '#0284c7' },
  { id: 'contacted', label: 'Contacted', bg: 'rgba(245,158,11,.16)', fg: '#d97706' },
  { id: 'interested', label: 'Interested', bg: 'rgba(139,92,246,.16)', fg: '#7c3aed' },
  { id: 'won', label: 'Won', bg: 'rgba(16,185,129,.16)', fg: '#059669' },
];

let ctxState = null;
let styleInjected = false;
let toastTimer = null;
let suggestTimer = null;

// Live Speech-to-Text state (matches Cutix Video Editor live streaming UX!)
let liveRec = null;
let liveTimerId = null;
let liveStartedMs = 0;
let liveBaseText = '';
let liveFinalText = '';
let liveInterimText = '';

function lsGet(k) {
  try { return localStorage.getItem(k) || ''; } catch { return ''; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
}
function loadSavedCampaigns() {
  try { return JSON.parse(lsGet(LEADIX_SAVED_LS) || '[]') || []; } catch { return []; }
}
function persistSavedCampaigns(list) {
  lsSet(LEADIX_SAVED_LS, JSON.stringify(list.slice(0, 40)));
}
function loadCurrentLeads() {
  try { return JSON.parse(lsGet(LEADIX_CURRENT_LS) || '[]') || []; } catch { return []; }
}
function persistCurrentLeads(leads) {
  lsSet(LEADIX_CURRENT_LS, JSON.stringify(leads.slice(0, 600)));
}
function loadPrefs() {
  try { return JSON.parse(lsGet(LEADIX_PREFS_LS) || '{}') || {}; } catch { return {}; }
}
function savePrefs(s) {
  lsSet(LEADIX_PREFS_LS, JSON.stringify({
    area: s.area,
    niche: s.niche,
    leadCount: s.leadCount,
    voiceLang: s.voiceLang,
    searchEngine: s.searchEngine,
  }));
}

function uid() {
  return `ld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function fmtClock(sec) {
  const n = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

function cleanPhoneForDial(p) {
  return String(p || '').replace(/[^\d+]/g, '');
}
function buildWaLink(p, businessName) {
  let digits = String(p || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) digits = `88${digits}`;
  if (digits.startsWith('1') && digits.length === 10) digits = `880${digits}`;
  const msg = encodeURIComponent(`Assalamu Alaikum! Reaching out to ${businessName || 'your team'} regarding our services.`);
  return `https://wa.me/${digits}?text=${msg}`;
}
function normalizeUrl(u) {
  const s = String(u || '').trim();
  if (!s || /^(n\/a|none|null|-)$/i.test(s)) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.includes('.') && !s.includes(' ')) return `https://${s}`;
  return '';
}

function normalizeBnDigits(str) {
  const map = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
  return String(str || '').replace(/[০-৯]/g, (ch) => map[ch] || ch);
}

function showToast(msg, tone = 'info', ms = 4200) {
  let el = document.getElementById('leadix-toast-el');
  if (!el) {
    el = document.createElement('div');
    el.id = 'leadix-toast-el';
    el.className = 'leadix-toast';
    document.body.appendChild(el);
  }
  const palette = tone === 'error'
    ? 'background:#dc2626;color:#fff;'
    : tone === 'success'
      ? 'background:#059669;color:#fff;'
      : 'background:#0f172a;color:#f8fafc;border:1px solid rgba(16,185,129,.45);';
  el.setAttribute('style', palette);
  el.textContent = String(msg || '');
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const e2 = document.getElementById('leadix-toast-el');
    if (e2) e2.style.display = 'none';
  }, ms);
}

function ensureStyles() {
  if (styleInjected) return;
  styleInjected = true;
  const st = document.createElement('style');
  st.id = 'klorix-leadix-styles';
  st.textContent = `
    body.klorix-leadix-fullscreen { overflow: hidden !important; }
    body.klorix-leadix-fullscreen footer,
    body.klorix-leadix-fullscreen #site-footer,
    body.klorix-leadix-fullscreen #floating-whatsapp-btn,
    body.klorix-leadix-fullscreen #whatsapp-float-btn,
    body.klorix-leadix-fullscreen .whatsapp-float { display: none !important; }
    .lx-shell {
      position: fixed; top: 64px; left: 0; right: 0; bottom: 0; height: calc(100dvh - 64px);
      z-index: 30; display: flex; flex-direction: column; overflow: hidden;
      background: #f1f5f9; color: #0f172a; font-family: 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif;
    }
    @media (min-width: 640px) { .lx-shell { top: 74px; height: calc(100dvh - 74px); } }
    html.dark .lx-shell { background: #050b18; color: #f1f5f9; }
    .lx-topbar {
      height: 54px; flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 0 14px; border-bottom: 1px solid rgba(15,23,42,.1);
      background: rgba(255,255,255,.97); backdrop-filter: blur(12px);
    }
    html.dark .lx-topbar { background: rgba(9,16,36,.97); border-color: rgba(148,163,184,.16); }
    .lx-body {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 365px minmax(0, 1fr); overflow: hidden;
    }
    .lx-sidebar {
      display: flex; flex-direction: column; min-height: 0; overflow-y: auto; padding: 12px; gap: 10px;
      background: #fff; border-right: 1px solid rgba(15,23,42,.1);
    }
    html.dark .lx-sidebar { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .lx-main {
      display: flex; flex-direction: column; min-height: 0; overflow-y: auto; padding: 14px; gap: 12px;
    }
    .lx-card {
      background: #f8fafc; border: 1px solid rgba(15,23,42,.09); border-radius: 13px; padding: 11px;
    }
    html.dark .lx-card { background: rgba(15,23,42,.82); border-color: rgba(148,163,184,.16); }
    .lx-label {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .04em;
      color: #475569; margin-bottom: 5px;
    }
    html.dark .lx-label { color: #94a3b8; }
    .lx-input, .lx-select, .lx-textarea {
      width: 100%; border-radius: 9px; border: 1px solid rgba(15,23,42,.15);
      background: #fff; color: #0f172a; padding: 7px 10px; font-size: 12px; font-weight: 600; outline: none;
    }
    html.dark .lx-input, html.dark .lx-select, html.dark .lx-textarea {
      background: #0f172a; color: #f1f5f9; border-color: rgba(148,163,184,.24);
    }
    .lx-input:focus, .lx-select:focus, .lx-textarea:focus { border-color: #10b981; }
    .lx-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 700;
      border: 1px solid transparent; cursor: pointer; transition: all .15s; white-space: nowrap; text-decoration: none;
    }
    .lx-btn:disabled { opacity: .52; cursor: not-allowed; }
    .lx-btn-primary {
      background: linear-gradient(135deg, #059669, #0891b2); color: #fff;
      box-shadow: 0 8px 20px -8px rgba(16,185,129,.65);
    }
    .lx-btn-primary:hover:not(:disabled) { filter: brightness(1.06); transform: translateY(-1px); }
    .lx-btn-ghost {
      background: rgba(15,23,42,.05); color: #1e293b; border-color: rgba(15,23,42,.12);
    }
    html.dark .lx-btn-ghost { background: rgba(148,163,184,.1); color: #e2e8f0; border-color: rgba(148,163,184,.2); }
    .lx-btn-ghost:hover:not(:disabled) { border-color: #10b981; color: #059669; }
    html.dark .lx-btn-ghost:hover:not(:disabled) { color: #34d399; }
    .lx-chip-row { display: flex; flex-wrap: wrap; gap: 4px; }
    .lx-chip {
      border-radius: 8px; padding: 4px 8px; font-size: 10.5px; font-weight: 700; cursor: pointer;
      background: rgba(15,23,42,.05); color: #334155; border: 1px solid rgba(15,23,42,.1);
    }
    html.dark .lx-chip { background: rgba(148,163,184,.1); color: #cbd5e1; border-color: rgba(148,163,184,.18); }
    .lx-chip.active { background: #059669; color: #fff; border-color: #059669; }
    .lx-suggest-box {
      position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 60;
      background: #fff; border: 1.5px solid rgba(16,185,129,.45); border-radius: 10px;
      box-shadow: 0 14px 32px -10px rgba(2,6,23,.28); max-height: 210px; overflow-y: auto;
    }
    html.dark .lx-suggest-box { background: #0f172a; border-color: rgba(16,185,129,.55); }
    .lx-suggest-item {
      width: 100%; text-align: left; padding: 7px 10px; font-size: 11.5px; font-weight: 600;
      background: none; border: 0; border-bottom: 1px solid rgba(15,23,42,.06); cursor: pointer; color: inherit;
    }
    .lx-suggest-item:hover { background: rgba(16,185,129,.12); }
    .lx-geo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 6px; }
    .lx-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 8px; }
    .lx-kpi {
      border-radius: 13px; padding: 10px 11px; background: #fff; border: 1px solid rgba(15,23,42,.09);
      display: flex; flex-direction: column; gap: 2px;
    }
    html.dark .lx-kpi { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .lx-kpi-val { font-size: 20px; font-weight: 900; line-height: 1.1; }
    .lx-kpi-lbl { font-size: 10px; font-weight: 700; opacity: .68; }
    .lx-table-wrap {
      border-radius: 13px; border: 1px solid rgba(15,23,42,.1); background: #fff; overflow-x: auto;
    }
    html.dark .lx-table-wrap { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .lx-table { width: 100%; border-collapse: collapse; min-width: 820px; font-size: 12px; }
    .lx-table th {
      text-align: left; padding: 10px; font-size: 10.5px; font-weight: 800; text-transform: uppercase;
      letter-spacing: .04em; background: rgba(15,23,42,.04); border-bottom: 1px solid rgba(15,23,42,.09);
      color: #475569;
    }
    html.dark .lx-table th { background: rgba(148,163,184,.08); color: #94a3b8; border-color: rgba(148,163,184,.16); }
    .lx-table td { padding: 10px; border-bottom: 1px solid rgba(15,23,42,.07); vertical-align: top; }
    html.dark .lx-table td { border-color: rgba(148,163,184,.1); }
    .lx-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(298px, 1fr)); gap: 10px; }
    .lx-lead-card {
      background: #fff; border: 1.5px solid rgba(15,23,42,.1); border-radius: 14px; padding: 12px;
      display: flex; flex-direction: column; gap: 7px; transition: border-color .15s, box-shadow .15s;
    }
    html.dark .lx-lead-card { background: #0b1428; border-color: rgba(148,163,184,.18); }
    .lx-lead-card:hover { border-color: #10b981; box-shadow: 0 10px 24px -12px rgba(16,185,129,.35); }
    .lx-badge {
      display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px;
      font-size: 10px; font-weight: 800;
    }
    .lx-icon-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 4px;
      padding: 4px 8px; border-radius: 8px; font-size: 11px; font-weight: 700; text-decoration: none;
      border: 1px solid rgba(15,23,42,.12); background: rgba(15,23,42,.04); color: #0f172a; cursor: pointer;
    }
    html.dark .lx-icon-btn { background: rgba(148,163,184,.1); border-color: rgba(148,163,184,.2); color: #e2e8f0; }
    .lx-mic-btn {
      border-radius: 9px; padding: 5px 10px; font-size: 11px; font-weight: 800; cursor: pointer;
      border: 1.5px solid rgba(16,185,129,.5); background: rgba(16,185,129,.12); color: #047857;
    }
    html.dark .lx-mic-btn { color: #6ee7b7; }
    .lx-mic-btn.recording {
      background: #dc2626; color: #fff; border-color: #dc2626; animation: lxPulse 1.1s infinite;
    }
    @keyframes lxPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(220,38,38,.45); } 50% { box-shadow: 0 0 0 8px rgba(220,38,38,0); } }
    .leadix-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 9999;
      padding: 9px 16px; border-radius: 12px; font-size: 12px; font-weight: 700;
      box-shadow: 0 16px 38px rgba(2,6,23,.4); pointer-events: none; max-width: 92vw; text-align: center;
    }
    @media (max-width: 920px) {
      body.klorix-leadix-fullscreen { overflow: auto !important; }
      .lx-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 64px); margin-top: 64px; overflow: visible; }
      .lx-body { grid-template-columns: 1fr; overflow: visible; }
      .lx-sidebar { border-right: 0; border-bottom: 1px solid rgba(15,23,42,.12); overflow: visible; }
      .lx-main { overflow: visible; }
    }
  `;
  document.head.appendChild(st);
}

function getPassRemainingText(appState) {
  if (!appState) return '';
  if (appState.isAdmin) return 'ADMIN FREE';
  const own = appState.ownMember;
  if (own && own.status === 'approved' && own.memberTier !== 'community') return 'MEMBER FREE';
  const uidStr = String(appState.user?.uid || '').trim();
  const emailStr = String(appState.user?.email || '').trim().toLowerCase();
  const isOfficial = (Array.isArray(appState.members) ? appState.members : []).some((m) => {
    if (!m || m.memberTier === 'community' || (m.status && m.status !== 'approved')) return false;
    return (uidStr && (m.id === uidStr || m.uid === uidStr)) || (emailStr && String(m.email || '').trim().toLowerCase() === emailStr);
  });
  if (isOfficial) return 'MEMBER FREE';
  const orders = Array.isArray(appState.orders) ? appState.orders : [];
  const now = Date.now();
  const valid = orders
    .filter((o) => String(o.serviceId || '') === 'tool_inhouse_leadix' && ['delivered', 'processing', 'paid'].includes(String(o.status || '').toLowerCase()))
    .map((o) => {
      const raw = o.updatedAt || o.createdAt;
      const ms = raw?.toMillis ? raw.toMillis() : (raw?.seconds ? raw.seconds * 1000 : Date.parse(raw || '') || 0);
      return ms + 24 * 60 * 60 * 1000;
    })
    .filter((exp) => exp > now)
    .sort((a, b) => b - a);
  if (!valid.length) return '';
  const hrs = Math.max(1, Math.ceil((valid[0] - now) / 3600000));
  return `DAY PASS · ${hrs}h left`;
}

function createInitialState(appState) {
  const prefs = loadPrefs();
  return {
    isAdmin: Boolean(appState?.isAdmin),
    passExpiresText: getPassRemainingText(appState),
    showGuide: false,
    showSavedPanel: false,
    // 100% Free engines (zero paid keys!)
    searchEngine: ['smart', 'osm', 'deep'].includes(prefs.searchEngine) ? prefs.searchEngine : 'smart',
    // Bangladesh cascading pickers
    divisions: BD_DIVISIONS_FALLBACK,
    districts: [],
    upazilas: [],
    selDivision: '',
    selDistrict: '',
    selUpazila: '',
    // Exact free-form address/union/city box + autocomplete suggestions
    area: prefs.area || 'Mirpur 10, Dhaka',
    areaSuggestions: [],
    showSuggestions: false,
    selectedGeo: null, // { displayName, bbox: [s,w,n,e] }
    niche: prefs.niche || 'IT & Networking Training Center',
    leadCount: LEAD_COUNTS.includes(Number(prefs.leadCount)) ? Number(prefs.leadCount) : 20,
    brief: '',
    appendMode: false,
    wantPhone: true,
    wantWhatsApp: true,
    wantWebsite: true,
    wantFacebook: true,
    wantEmail: true,
    wantSocial: true,
    wantOpportunity: true,
    // Voice (instant browser SpeechRecognition like Cutix!)
    voiceLang: prefs.voiceLang === 'en-US' ? 'en-US' : 'bn-BD',
    recording: false,
    micElapsedSec: 0,
    // Results
    leads: loadCurrentLeads(),
    lastAreaLabel: '',
    lastEngineUsed: '',
    sources: [],
    savedCampaigns: loadSavedCampaigns(),
    viewMode: 'grid',
    filterMode: 'all',
    searchText: '',
    editingLeadId: '',
    busy: false,
    busyLabel: '',
    busyPct: 0,
  };
}

// ---------- BANGLADESH DIVISION -> DISTRICT -> UPAZILA LOADER (FREE bdapis.com) ----------
async function loadBdDistricts(division) {
  if (!division || !ctxState) return;
  try {
    const r = await fetch(`https://bdapis.com/api/v1.2/division/${encodeURIComponent(division.toLowerCase())}`);
    if (!r.ok) return;
    const d = await r.json();
    const list = Array.isArray(d?.data) ? d.data.map((x) => String(x?.district || '').trim()).filter(Boolean) : [];
    if (ctxState && ctxState.selDivision === division && list.length) {
      ctxState.districts = list.sort((a, b) => a.localeCompare(b));
      renderUi();
    }
  } catch {}
}

async function loadBdUpazilas(district) {
  if (!district || !ctxState) return;
  try {
    const r = await fetch(`https://bdapis.com/api/v1.2/district/${encodeURIComponent(district.toLowerCase())}`);
    if (!r.ok) return;
    const d = await r.json();
    const rec = Array.isArray(d?.data) ? d.data[0] : null;
    const list = Array.isArray(rec?.upazillas) ? rec.upazillas.map((u) => String(u || '').trim()).filter(Boolean) : [];
    if (ctxState && ctxState.selDistrict === district) {
      ctxState.upazilas = list.sort((a, b) => a.localeCompare(b));
      renderUi();
    }
  } catch {}
}

// ---------- LIVE ADDRESS / UNION AUTOCOMPLETE (FREE Photon + /api/leadix/geocode) ----------
async function fetchAreaSuggestions(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (q.length < 2) return [];
  // 1) Try Photon (instant typeahead, supports Bangla & English, unions, roads, neighborhoods)
  try {
    const r = await fetch(`https://photon.komoot.io/api/?limit=6&q=${encodeURIComponent(q)}`);
    if (r.ok) {
      const d = await r.json();
      const feats = Array.isArray(d?.features) ? d.features : [];
      const mapped = feats.map((f) => {
        const p = f?.properties || {};
        const coords = f?.geometry?.coordinates || [];
        const lon = Number(coords[0] || 0);
        const lat = Number(coords[1] || 0);
        const parts = [p.name, p.street, p.district, p.city || p.county, p.state, p.country].filter(Boolean);
        const label = Array.from(new Set(parts)).join(', ');
        let bbox = null;
        if (Array.isArray(p.extent) && p.extent.length === 4) {
          const [west, north, east, south] = p.extent.map(Number);
          bbox = [Math.min(south, north), Math.min(west, east), Math.max(south, north), Math.max(west, east)];
        } else if (lat && lon) {
          bbox = [lat - 0.015, lon - 0.015, lat + 0.015, lon + 0.015];
        }
        return label && bbox ? { displayName: label, bbox } : null;
      }).filter(Boolean);
      if (mapped.length) return mapped;
    }
  } catch {}
  // 2) Fallback to our Nominatim server proxy
  try {
    const r = await fetch(`/api/leadix/geocode?limit=6&q=${encodeURIComponent(q)}`);
    if (r.ok) {
      const d = await r.json();
      return (d?.results || []).map((x) => {
        if (!Array.isArray(x?.boundingbox) || x.boundingbox.length !== 4) return null;
        const [s, n, w, e] = x.boundingbox.map(Number);
        return { displayName: x.displayName, bbox: [s, w, n, e] };
      }).filter(Boolean);
    }
  } catch {}
  return [];
}

// ---------- INSTANT LIVE VOICE-TO-TEXT (EXACT CUTIX VIDEO EDITOR PATTERN, 100% FREE!) ----------
function stopLiveTimer() {
  if (liveTimerId) { clearInterval(liveTimerId); liveTimerId = null; }
}
function stopLiveRecognition() {
  if (liveRec) {
    try { liveRec.onend = null; liveRec.stop(); } catch {}
    liveRec = null;
  }
}
function pushLiveBriefPreview() {
  if (!ctxState) return;
  const combined = [liveBaseText, liveFinalText, liveInterimText].filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
  ctxState.brief = combined;
  const ta = document.getElementById('lx-brief');
  if (ta) {
    ta.value = combined;
    ta.scrollTop = ta.scrollHeight;
  }
}

function toggleVoiceRecording() {
  if (!ctxState) return;
  if (ctxState.recording) {
    stopLiveTimer();
    stopLiveRecognition();
    const captured = [liveBaseText, liveFinalText, liveInterimText].filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
    if (captured) ctxState.brief = captured;
    ctxState.recording = false;
    ctxState.micElapsedSec = 0;
    showToast(captured ? 'ভয়েস নির্দেশনা প্রস্তুত! এখন Find Real Leads Now ক্লিক করুন।' : 'ভয়েস থামানো হয়েছে।', captured ? 'success' : 'info');
    renderUi();
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('এই ব্রাউজারে লাইভ ভয়েস সাপোর্ট নেই। Google Chrome বা Edge ব্যবহার করুন অথবা নিচে লিখে দিন।', 'error', 5000);
    return;
  }

  liveBaseText = String(ctxState.brief || '').trim();
  liveFinalText = '';
  liveInterimText = '';
  const sr = new SR();
  sr.continuous = true;
  sr.interimResults = true;
  sr.lang = ctxState.voiceLang || 'bn-BD';

  sr.onresult = (ev) => {
    let finals = '';
    let interims = '';
    for (let i = 0; i < ev.results.length; i += 1) {
      const chunk = String(ev.results[i]?.[0]?.transcript || '');
      if (ev.results[i].isFinal) finals += `${chunk} `;
      else interims += chunk;
    }
    liveFinalText = finals.trim();
    liveInterimText = interims.trim();
    pushLiveBriefPreview();
  };

  sr.onerror = (ev) => {
    if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
      stopLiveTimer();
      stopLiveRecognition();
      if (ctxState) { ctxState.recording = false; renderUi(); }
      showToast('মাইক্রোফোন পারমিশন দিন (Address bar-এর Lock আইকনে ক্লিক করুন)।', 'error');
    }
  };

  sr.onend = () => {
    if (ctxState?.recording && liveRec === sr) {
      liveBaseText = [liveBaseText, liveFinalText].filter(Boolean).join(' ').trim();
      liveFinalText = '';
      liveInterimText = '';
      try { sr.start(); } catch {}
    }
  };

  liveRec = sr;
  liveStartedMs = Date.now();
  ctxState.recording = true;
  ctxState.micElapsedSec = 0;
  try {
    sr.start();
    liveTimerId = setInterval(() => {
      if (!ctxState?.recording) return stopLiveTimer();
      ctxState.micElapsedSec = Math.floor((Date.now() - liveStartedMs) / 1000);
      const btn = document.getElementById('lx-btn-mic');
      if (btn) btn.textContent = `● Stop ${fmtClock(ctxState.micElapsedSec)}`;
    }, 500);
    showToast('এখন বলুন! কথা বলার সাথে সাথে নিচের বক্সে লাইভ লেখা হবে...', 'info', 3500);
    renderUi();
  } catch (err) {
    stopLiveTimer();
    stopLiveRecognition();
    ctxState.recording = false;
    showToast(err?.message || 'ভয়েস চালু করা যায়নি। আবার ক্লিক করুন।', 'error');
    renderUi();
  }
}

// ---------- INSTRUCTION-FIRST MULTI-AREA GEOCODER (ZERO SILENT CUMILLA FALLBACK!) ----------
function extractAreasFromText(text) {
  const norm = normalizeBnDigits(String(text || '')).toLowerCase();
  const matched = [];
  const matchedKeys = new Set();
  // Longest aliases match first so "mirpur 10" beats "mirpur"
  const sorted = [...BRIEF_AREA_ALIASES].sort((a, b) => b[0].length - a[0].length);
  for (const [alias, canonical] of sorted) {
    if (norm.includes(alias.toLowerCase())) {
      if (canonical === 'mirpur' && Array.from(matchedKeys).some((k) => k.startsWith('mirpur '))) continue;
      if (!matchedKeys.has(canonical)) {
        matchedKeys.add(canonical);
        matched.push(canonical);
      }
    }
  }
  return matched;
}

function clampBbox(box, maxSpan = 0.14, minSpan = 0.025) {
  const [s, w, n, e] = box.map(Number);
  const latC = (s + n) / 2;
  const lonC = (w + e) / 2;
  const spanLat = Math.min(maxSpan, Math.max(minSpan, Math.abs(n - s)));
  const spanLon = Math.min(maxSpan, Math.max(minSpan, Math.abs(e - w)));
  return [latC - spanLat / 2, lonC - spanLon / 2, latC + spanLat / 2, lonC + spanLon / 2];
}

function mergeBboxes(boxes) {
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  boxes.forEach((b) => {
    s = Math.min(s, b[0]);
    w = Math.min(w, b[1]);
    n = Math.max(n, b[2]);
    e = Math.max(e, b[3]);
  });
  return [s, w, n, e];
}

async function geocodeSingleQuery(rawQuery) {
  const clean = normalizeBnDigits(String(rawQuery || '')).trim();
  if (!clean) return null;
  const low = clean.toLowerCase();

  // Check exact known key first
  if (BD_AREA_BBOX[low]) return { bbox: BD_AREA_BBOX[low], label: clean };

  // Try compound match like "Dhaka mirpur 10" -> check most specific alias inside it
  const inner = extractAreasFromText(clean);
  if (inner.length === 1 && BD_AREA_BBOX[inner[0]]) {
    return { bbox: BD_AREA_BBOX[inner[0]], label: clean };
  }

  // Try server Nominatim proxy first (proper User-Agent, handles unions/upazilas/streets!)
  const queries = [clean];
  if (!/bangladesh|bd/i.test(clean) && /[\u0980-\u09FF]/.test(clean)) queries.push(`${clean}, Bangladesh`);
  for (const q of queries) {
    try {
      const r = await fetch(`/api/leadix/geocode?limit=3&q=${encodeURIComponent(q)}`);
      if (r.ok) {
        const d = await r.json();
        const first = (d?.results || [])[0];
        if (first && Array.isArray(first.boundingbox) && first.boundingbox.length === 4) {
          const [s, n, w, e] = first.boundingbox.map(Number);
          return { bbox: clampBbox([s, w, n, e]), label: first.displayName || clean };
        }
      }
    } catch {}
  }

  // Direct Photon fallback
  try {
    const r = await fetch(`https://photon.komoot.io/api/?limit=2&q=${encodeURIComponent(clean)}`);
    if (r.ok) {
      const d = await r.json();
      const f = d?.features?.[0];
      if (f?.geometry?.coordinates) {
        const [lon, lat] = f.geometry.coordinates.map(Number);
        const name = f.properties?.name || clean;
        return { bbox: [lat - 0.02, lon - 0.02, lat + 0.02, lon + 0.02], label: name };
      }
    }
  } catch {}

  // Direct Nominatim fallback
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=2&q=${encodeURIComponent(clean)}`, {
      headers: { Accept: 'application/json' },
    });
    if (r.ok) {
      const data = await r.json();
      if (data?.[0]?.boundingbox) {
        const [s, n, w, e] = data[0].boundingbox.map(Number);
        return { bbox: clampBbox([s, w, n, e]), label: data[0].display_name || clean };
      }
    }
  } catch {}

  return null;
}

async function resolveTargetRegion(areaInput, briefText, selectedGeo, wider = false) {
  const briefAreas = extractAreasFromText(briefText);
  const inputAreas = extractAreasFromText(areaInput);
  const specificBriefAreas = briefAreas.filter((a) => !['dhaka', 'chattogram', 'cumilla', 'sylhet', 'rajshahi', 'khulna', 'barishal', 'rangpur', 'mymensingh', 'gazipur', 'narayanganj'].includes(a));
  const specificInputAreas = inputAreas.filter((a) => !['dhaka', 'chattogram', 'cumilla', 'sylhet', 'rajshahi', 'khulna', 'barishal', 'rangpur', 'mymensingh', 'gazipur', 'narayanganj'].includes(a));

  const subBoxes = [];
  const subLabels = [];

  // 1) HIGHEST PRIORITY: specific sub-areas mentioned in the user's voice/text instruction (e.g., Mirpur 10, Kazipara, Shewrapara!)
  if (specificBriefAreas.length > 0) {
    for (const a of specificBriefAreas) {
      if (BD_AREA_BBOX[a]) {
        subBoxes.push(BD_AREA_BBOX[a]);
        subLabels.push(a);
      }
    }
  }

  // 2) Add selected autocomplete geo OR specific input sub-areas if compatible
  if (selectedGeo?.bbox && !specificBriefAreas.length) {
    subBoxes.push(clampBbox(selectedGeo.bbox, wider ? 0.14 : 0.08, 0.025));
    subLabels.push(areaInput || selectedGeo.displayName);
  } else if (specificInputAreas.length > 0) {
    for (const a of specificInputAreas) {
      if (BD_AREA_BBOX[a]) {
        subBoxes.push(BD_AREA_BBOX[a]);
        if (!subLabels.includes(a)) subLabels.push(a);
      }
    }
  }

  // 3) If we gathered specific neighborhood boxes (e.g., Mirpur 10 + Kazipara + Shewrapara), merge them cleanly!
  if (subBoxes.length > 0) {
    const merged = mergeBboxes(subBoxes);
    const pad = wider ? 0.02 : 0.008;
    const finalBox = [merged[0] - pad, merged[1] - pad, merged[2] + pad, merged[3] + pad];
    const uniqueLbl = Array.from(new Set(subLabels.map((x) => x.replace(/\b\w/g, (c) => c.toUpperCase()))));
    return {
      bbox: finalBox,
      label: uniqueLbl.join(', '),
      keywords: Array.from(new Set([...specificBriefAreas, ...specificInputAreas])),
    };
  }

  // 4) Otherwise geocode the exact free-form area string (union/upazila/street/city worldwide!)
  const fallbackQuery = areaInput || briefAreas[0] || '';
  if (!fallbackQuery) {
    throw new Error('একটি এরিয়া, জেলা, উপজেলা, ইউনিয়ন বা ঠিকানা লিখুন।');
  }
  const geo = await geocodeSingleQuery(fallbackQuery);
  if (!geo) {
    throw new Error(`“${fallbackQuery}” ঠিকানাটি ম্যাপে পাওয়া যায়নি। অটো-সাজেশন ড্রপডাউন থেকে অথবা সঠিক বানানে জেলা/উপজেলা/এলাকার নাম লিখুন।`);
  }
  const pad = wider ? 0.025 : 0.005;
  return {
    bbox: [geo.bbox[0] - pad, geo.bbox[1] - pad, geo.bbox[2] + pad, geo.bbox[3] + pad],
    label: areaInput || geo.label,
    keywords: Array.from(new Set([...briefAreas, ...inputAreas])),
  };
}

// ---------- INSTRUCTION-FIRST INTENT, TAG BUILDER & STRICT RELEVANCE SCORER ----------
function analyzeSearchIntent(niche, brief) {
  const bLow = String(brief || '').toLowerCase();
  const nLow = String(niche || '').toLowerCase();
  const combined = `${bLow} ${nLow}`;

  // Strong specialty detection — INSTRUCTION (`brief`) takes priority over generic category!
  const isItTraining = /(আইটি|নেটওয়ার্ক|নেটওয়ার্ক|ট্রেনিং|কম্পিউটার|সফটওয়্যার|সফটওয়্যার|ওয়েব|ওয়েব|গ্রাফিক|ফ্রিল্যান্সিং|সাইবার|সিসকো|মাইক্রোটিক|কোডিং|প্রোগ্রামিং|\bit\s*training|\bnetworking\b|\bnetwork\b|\bcisco\b|\bccna\b|\bmikrotik\b|\bmtcna\b|\bcyber\b|\bcomputer\s*training|\bsoftware|\bprogramming|\bcoding|\bfreelanc|\bweb\s*design|\bgraphic\s*design|\bdigital\s*marketing|\bseo\b)/.test(bLow)
    || /it\s*&\s*networking|it.*training/i.test(nLow);

  const isItCompany = /(আইটি|সফটওয়্যার|সফটওয়্যার|এজেন্সি|ওয়েব|ডিজিটাল|টেক|\bsoftware\b|\bdigital\s*agency\b|\bweb\s*dev|\bit\s*firm|\bit\s*company|\btech\b)/.test(combined);
  const isDental = /(ডেন্টাল|দাঁত|\bdental\b|\bdentist\b)/.test(combined);
  const isHospitalClinic = /(ক্লিনিক|হাসপাতাল|ডায়াগনস্টিক|ডায়াগনস্টিক|মেডিকেল|ডাক্তার|\bclinic\b|\bhospital\b|\bdiagnostic\b|\bmedical\b|\bdoctor\b)/.test(combined);
  const isPharmacy = /(ফার্মেসি|ফার্মেসী|ওষুধ|\bpharmacy\b|\bmedicine\b)/.test(combined);
  const isMadrasa = /(মাদ্রাসা|মাদরাসা|ইসলামিক|হাফেজি|কওমি|আলিয়া|\bmadrasa|\bmadrasah|\bislamic\b)/.test(combined);
  const isCoaching = /(কোচিং|টিউশন|আইইএলটিএস|স্পোকেন|\bcoaching\b|\bielts\b|\bspoken\b|\btutorial\b|\bprep\b)/.test(combined);
  const isSchoolCollege = /(স্কুল|কলেজ|বিশ্ববিদ্যালয়|বিশ্ববিদ্যালয়|শিক্ষা|\bschool\b|\bcollege\b|\buniversity\b|\bkindergarten\b|\beducation\b)/.test(combined);
  const isRestaurant = /(রেস্টুরেন্ট|ক্যাফে|খাবার|বেকারি|ফাস্টফুড|কফি|পিৎজা|বিরিয়ানি|\brestaurant\b|\bcafe\b|\bfast\s*food\b|\bbakery\b|\bcoffee\b|\bfood\b)/.test(combined);
  const isSalonGym = /(সেলুন|পার্লার|জিম|ফিটনেস|স্পা|\bsalon\b|\bparlor\b|\bparlour\b|\bbeauty\b|\bgym\b|\bfitness\b|\bspa\b)/.test(combined);
  const isTravel = /(ট্রাভেল|ভিসা|ট্যুর|হজ্ব|হজ|\btravel\b|\bvisa\b|\btour\b|\bhajj\b)/.test(combined);
  const isRealEstate = /(রিয়েল এস্টেট|রিয়েল এস্টেট|ডেভেলপার|ফ্ল্যাট|প্রপার্টি|\breal\s*estate\b|\bdeveloper|\bproperty\b|\bbuilder)/.test(combined);
  const isFashion = /(ফ্যাশন|বুটিক|কাপড়|কাপড়|গার্মেন্টস|জুতা|টেলার|\bfashion\b|\bboutique\b|\bcloth|\bgarment|\bshoe|\btailor)/.test(combined);
  const isElectronics = /(ইলেকট্রনিক্স|মোবাইল|ল্যাপটপ|গ্যাজেট|কম্পিউটার দোকান|\belectronics\b|\bmobile\b|\blaptop\b|\bgadget\b)/.test(combined);
  const isHotel = /(হোটেল|রিসোর্ট|গেস্ট হাউস|\bhotel\b|\bresort\b|\bguest\s*house\b)/.test(combined);
  const isFinance = /(ব্যাংক|ফিন্যান্স|বীমা|এনজিও|\bbank\b|\bfinance\b|\binsurance\b|\bngo\b)/.test(combined);
  const isLawyer = /(আইন|উকিল|অ্যাডভোকেট|\blawyer\b|\badvocate\b|\blaw\b)/.test(combined);

  const filters = new Set();
  const positiveKeywords = [];
  const negativePatterns = [];

  if (isItTraining) {
    // STRICT targeted query for IT / Networking / Computer Training!
    filters.add('["office"="it"]');
    filters.add('["amenity"="training"]');
    filters.add('["shop"="computer"]');
    filters.add('["name"~"Training|Computer|Network|Cisco|CCNA|MikroTik|Software|Cyber|Web|Graphic|Freelanc|Institute|Academy|Tech|Digital|IT | IT$|ট্রেনিং|কম্পিউটার|নেটওয়ার্ক|নেটওয়ার্ক|আইটি|সফটওয়্যার|সফটওয়্যার|টেক",i]["amenity"!~"bank|place_of_worship|hospital|clinic|pharmacy|fuel"]');
    positiveKeywords.push('network', 'networking', 'নেটওয়ার্ক', 'নেটওয়ার্ক', 'cisco', 'ccna', 'mikrotik', 'mtcna', 'cyber', 'security', 'it', 'আইটি', 'training', 'ট্রেনিং', 'computer', 'কম্পিউটার', 'software', 'সফটওয়্যার', 'সফটওয়্যার', 'web', 'ওয়েব', 'graphic', 'গ্রাফিক', 'freelanc', 'ফ্রিল্যান্স', 'digital', 'ডিজিটাল', 'tech', 'টেক', 'institute', 'ইনস্টিটিউট', 'academy', 'একাডেমি', 'coding', 'programming', 'polytechnic', 'engineering');
    // Exclude unrelated "training" centers like beauty parlors, boutiques, banks, mosques, pharmacies!
    negativePatterns.push(/parlour|parlor|পার্লার|beauty|বিউটি|boutique|বুটিক|bridal|মহিলা.*সেলাই|tailor|টেলার|দর্জি|mosque|মসজিদ|masjid|bank|ব্যাংক|pharmacy|ফার্মেসি|hospital|হাসপাতাল|clinic|ক্লিনিক|salon|সেলুন|gym|জিম/i);
    if (!/school|স্কুল|college|কলেজ/.test(bLow)) {
      negativePatterns.push(/govt\.?\s*primary\s*school|high\s*school|girls'?\s*high\s*school|madrasah?|মাদ্রাসা|মাদরাসা/i);
    }
  } else if (isItCompany) {
    filters.add('["office"~"^(it|advertising_agency|telecommunication|company)$"]');
    filters.add('["shop"="computer"]');
    filters.add('["name"~"Software|Digital|Agency|Tech|Web|Cyber|Network|Solution|IT | IT$|আইটি|সফটওয়্যার|টেক",i]');
    positiveKeywords.push('software', 'it', 'আইটি', 'tech', 'digital', 'agency', 'web', 'app', 'network', 'cyber', 'cloud', 'solution');
    negativePatterns.push(/parlour|parlor|beauty|boutique|mosque|pharmacy|bank/i);
  } else if (isDental) {
    filters.add('["amenity"="dentist"]');
    filters.add('["healthcare"="dentist"]');
    filters.add('["name"~"Dental|Dentist|Tooth|ডেন্টাল|দাঁত",i]');
    positiveKeywords.push('dental', 'dentist', 'orthodont', 'ডেন্টাল', 'দাঁত');
  } else if (isPharmacy) {
    filters.add('["amenity"="pharmacy"]');
    filters.add('["healthcare"="pharmacy"]');
    positiveKeywords.push('pharmacy', 'medicine', 'pharma', 'ফার্মেসি', 'ওষুধ');
  } else if (isHospitalClinic) {
    filters.add('["amenity"~"^(hospital|clinic|doctors|dentist)$"]');
    filters.add('["healthcare"]');
    positiveKeywords.push('hospital', 'clinic', 'diagnostic', 'medical', 'health', 'care', 'হাসপাতাল', 'ক্লিনিক', 'ডায়াগনস্টিক');
  } else if (isMadrasa) {
    filters.add('["name"~"Madras|Madrasha|Madrasah|Qawmi|Alia|Hafez|Islamic|মাদ্রাস|মাদরাস|ইসলাম",i]');
    filters.add('["amenity"~"^(school|college|university)$"]["name"~"Madras|মাদ্রাস|মাদরাস|Islam|ইসলাম",i]');
    positiveKeywords.push('madrasa', 'madrasah', 'madrasha', 'islamic', 'qawmi', 'alia', 'মাদ্রাসা', 'মাদরাসা', 'ইসলাম');
  } else if (isCoaching) {
    filters.add('["amenity"~"^(training|prep_school|language_school)$"]');
    filters.add('["name"~"Coaching|Academy|Tutorial|IELTS|English|Care|কোচিং|একাডেমি",i]');
    positiveKeywords.push('coaching', 'academy', 'tutorial', 'ielts', 'spoken', 'english', 'training', 'কোচিং', 'একাডেমি');
  } else if (isSchoolCollege) {
    filters.add('["amenity"~"^(school|college|university|kindergarten)$"]');
    filters.add('["office"="educational_institution"]');
    positiveKeywords.push('school', 'college', 'university', 'academy', 'kindergarten', 'স্কুল', 'কলেজ', 'বিশ্ববিদ্যালয়');
  } else if (isRestaurant) {
    filters.add('["amenity"~"^(restaurant|cafe|fast_food|ice_cream)$"]');
    filters.add('["shop"="bakery"]');
    positiveKeywords.push('restaurant', 'cafe', 'coffee', 'bakery', 'kitchen', 'biryani', 'pizza', 'food', 'রেস্টুরেন্ট', 'ক্যাফে');
  } else if (isSalonGym) {
    filters.add('["shop"~"^(beauty|hairdresser|cosmetics)$"]');
    filters.add('["leisure"="fitness_centre"]');
    positiveKeywords.push('salon', 'parlor', 'parlour', 'beauty', 'gym', 'fitness', 'spa', 'সেলুন', 'পার্লার', 'জিম');
  } else if (isTravel) {
    filters.add('["shop"="travel_agency"]');
    filters.add('["office"="travel_agent"]');
    filters.add('["name"~"Travel|Tours|Visa|Hajj|Air|ট্রাভেল|ভিসা|ট্যুর",i]');
    positiveKeywords.push('travel', 'tour', 'visa', 'hajj', 'airways', 'air', 'ট্রাভেল', 'ভিসা');
  } else if (isRealEstate) {
    filters.add('["office"~"^(estate_agent|property_management|architect|construction_company)$"]');
    filters.add('["name"~"Developer|Real Estate|Properties|Builder|Housing|প্রপার্টি|ডেভেলপার",i]');
    positiveKeywords.push('real estate', 'developer', 'property', 'builder', 'housing', 'architect');
  } else if (isFashion) {
    filters.add('["shop"~"^(clothes|boutique|shoes|tailor|fashion)$"]');
    positiveKeywords.push('fashion', 'boutique', 'clothes', 'wear', 'tailor', 'garment', 'ফ্যাশন', 'বুটিক');
  } else if (isElectronics) {
    filters.add('["shop"~"^(electronics|mobile_phone|computer|appliance)$"]');
    positiveKeywords.push('electronics', 'mobile', 'computer', 'laptop', 'gadget', 'telecom', 'মোবাইল', 'কম্পিউটার');
  } else if (isHotel) {
    filters.add('["tourism"~"^(hotel|guest_house|motel|hostel)$"]');
    positiveKeywords.push('hotel', 'resort', 'inn', 'guest', 'হোটেল', 'রিসোর্ট');
  } else if (isFinance) {
    filters.add('["amenity"~"^(bank|microfinance)$"]');
    filters.add('["office"~"^(financial|insurance|ngo)$"]');
    positiveKeywords.push('bank', 'finance', 'insurance', 'ngo', 'ব্যাংক');
  } else if (isLawyer) {
    filters.add('["office"~"^(lawyer|accountant|tax_advisor|consulting)$"]');
    positiveKeywords.push('law', 'lawyer', 'advocate', 'legal', 'chamber', 'tax', 'আইন');
  } else {
    // Custom free-form niche or brief: match English tokens in OSM names + general POIs
    const tokens = combined.match(/[a-zA-Z]{3,}/g) || [];
    const customRe = tokens.filter((w) => !['and', 'the', 'for', 'center', 'centre', 'near', 'area', 'give', 'need', 'find', 'want', 'lead', 'leads', 'from', 'with'].includes(w)).slice(0, 6);
    if (customRe.length) {
      filters.add(`["name"~"${customRe.join('|')}",i]`);
      positiveKeywords.push(...customRe);
    }
    filters.add('["office"]');
    filters.add('["shop"]');
    filters.add('["amenity"~"^(school|college|training|clinic|hospital|restaurant|cafe|bank)$"]');
  }

  // Also grab any extra explicit English keywords from brief for fine-grained ranking
  const extraTokens = bLow.match(/[a-zA-Z]{3,}/g) || [];
  extraTokens.forEach((tok) => {
    if (!['the', 'and', 'for', 'with', 'need', 'want', 'from', 'near', 'area', 'dhaka', 'cumilla', 'mirpur', 'kazipara', 'shewrapara'].includes(tok)) {
      if (!positiveKeywords.includes(tok)) positiveKeywords.push(tok);
    }
  });

  return {
    filters: Array.from(filters),
    positiveKeywords: Array.from(new Set(positiveKeywords)),
    negativePatterns,
    strictFilter: isItTraining || isDental || isPharmacy || isMadrasa,
    intentLabel: isItTraining
      ? 'IT / Networking Training'
      : (isItCompany ? 'IT & Software' : (isDental ? 'Dental' : (isMadrasa ? 'Madrasa' : (isCoaching ? 'Coaching' : (niche || 'Business'))))),
  };
}

function scoreLeadRelevance(name, cat, address, tagsText, intent, areaKeywords) {
  const hay = `${name} ${cat} ${address} ${tagsText}`.toLowerCase();
  for (const neg of intent.negativePatterns) {
    if (neg.test(name) || (neg.test(cat) && !/computer|it|network|software/i.test(name))) {
      return -100; // hard exclude noise
    }
  }
  let kwScore = 0;
  let hits = 0;
  for (const kw of intent.positiveKeywords) {
    if (kw.length <= 2) {
      const re = new RegExp(`(^|[^a-z0-9])${kw}([^a-z0-9]|$)`, 'i');
      if (re.test(hay)) { kwScore += 12; hits++; }
    } else if (hay.includes(kw.toLowerCase())) {
      kwScore += 10;
      hits++;
    }
  }
  let areaScore = 0;
  for (const ak of areaKeywords) {
    if (ak && hay.includes(ak.toLowerCase())) areaScore += 12;
  }
  // If user gave a strict specialty (e.g., IT / Networking training), require at least 1 relevant keyword or matching OSM tag!
  if (intent.strictFilter && hits === 0 && !/(office=it|shop=computer|amenity=training)/i.test(tagsText)) {
    return -50;
  }
  const matchPct = Math.min(99, Math.max(40, 48 + Math.min(36, kwScore) + Math.min(15, areaScore)));
  return { score: kwScore + areaScore, matchPct, hits };
}

function buildOpportunityTip(hasWebsite, hasFb, hasPhone) {
  if (!hasWebsite && hasPhone) return 'No website - pitch Web Dev & Digital Presence';
  if (!hasWebsite && !hasFb) return 'No website or FB - hot full-branding lead';
  if (!hasFb && hasPhone) return 'No FB page - pitch Social Media & Reels Ads';
  if (hasWebsite && !hasFb) return 'Has site, weak social - pitch Video Reels & Meta Ads';
  return 'Active online - pitch Growth Ads, SEO & Video Editing';
}

// ---------- OVERPASS LIVE MAP DISCOVERY ----------
async function fetchLeadsViaOpenStreetMap(region, intent, targetCount, existingNames) {
  const [s, w, n, e] = region.bbox;
  const parts = [];
  intent.filters.forEach((f) => {
    parts.push(`nwr${f}["name"](${s},${w},${n},${e});`);
  });
  const limit = Math.max(120, targetCount * 6);
  const ql = `[out:json][timeout:25];(${parts.join('')});out center tags ${limit};`;

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];
  let data = null;
  let lastErr = null;
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(ql)}`,
      });
      if (!res.ok) { lastErr = new Error(`Map server HTTP ${res.status}`); continue; }
      data = await res.json();
      if (data?.elements) break;
    } catch (err) {
      lastErr = err;
    }
  }
  if (!data?.elements) {
    throw lastErr || new Error('লাইভ ম্যাপ সার্ভার থেকে ডেটা আনা যায়নি। একটু পরে আবার চেষ্টা করুন।');
  }

  const seen = new Set(existingNames);
  const rawList = [];
  for (const el of data.elements) {
    const t = el.tags || {};
    const name = String(t['name:en'] || t.name || t['name:bn'] || '').trim();
    if (!name || name.length < 3) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;

    const lat = el.lat ?? el.center?.lat ?? '';
    const lon = el.lon ?? el.center?.lon ?? '';
    const phone = String(t.phone || t['contact:phone'] || t['contact:mobile'] || '').split(/[;,]/)[0].trim();
    const whatsapp = String(t['contact:whatsapp'] || t.whatsapp || '').trim();
    const rawWeb = String(t.website || t['contact:website'] || t.url || '').trim();
    const isFbWeb = /facebook\.com|fb\.com/i.test(rawWeb);
    const website = isFbWeb ? '' : normalizeUrl(rawWeb);
    const facebook = normalizeUrl(t['contact:facebook'] || t.facebook || (isFbWeb ? rawWeb : ''));
    const instagram = normalizeUrl(t['contact:instagram'] || t.instagram || '');
    const linkedin = normalizeUrl(t['contact:linkedin'] || t.linkedin || '');
    const youtube = normalizeUrl(t['contact:youtube'] || t.youtube || '');
    const email = String(t.email || t['contact:email'] || '').trim();
    const addrParts = [t['addr:housenumber'], t['addr:street'], t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city'] || region.label].filter(Boolean);
    const address = addrParts.join(', ') || region.label;
    const rawCat = String(t.amenity || t.office || t.shop || t.healthcare || t.tourism || t.leisure || intent.intentLabel || 'Business');
    const cat = rawCat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const tagsSummary = [t.office ? `office=${t.office}` : '', t.amenity ? `amenity=${t.amenity}` : '', t.shop ? `shop=${t.shop}` : '', t.description || '', t['name:bn'] || ''].join(' ');

    const rel = scoreLeadRelevance(name, cat, address, tagsSummary, intent, region.keywords);
    if (typeof rel === 'number' && rel < 0) continue; // excluded!

    seen.add(key);
    const contactBonus = (phone ? 10 : 0) + (whatsapp ? 8 : 0) + (website ? 7 : 0) + (facebook ? 6 : 0) + (email ? 6 : 0) + (instagram || linkedin || youtube ? 3 : 0);
    const mapsUrl = lat && lon
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${region.label}`)}`;
    const fbSearchUrl = `https://www.facebook.com/search/pages/?q=${encodeURIComponent(`${name} ${region.label}`)}`;
    const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${name} ${region.label} phone whatsapp email facebook`)}`;
    const phoneLookupUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${name}" ${region.label} contact number OR phone`)}`;

    rawList.push({
      id: uid(),
      name,
      category: cat,
      area: region.label,
      address,
      phone,
      whatsapp,
      website,
      facebook,
      instagram,
      linkedin,
      youtube,
      tiktok: '',
      twitter: '',
      email,
      hours: String(t.opening_hours || '').trim(),
      matchPct: rel.matchPct,
      opportunity: buildOpportunityTip(Boolean(website), Boolean(facebook), Boolean(phone)),
      notes: t['name:bn'] && t['name:bn'] !== name ? t['name:bn'] : '',
      mapsUrl,
      fbSearchUrl,
      googleSearchUrl,
      phoneLookupUrl,
      enriched: false,
      status: 'new',
      saved: false,
      _totalScore: rel.score * 2 + contactBonus,
      createdAt: Date.now(),
    });
  }

  // Sort by instruction relevance + sub-area match + real contact richness
  rawList.sort((a, b) => b._totalScore - a._totalScore);
  return {
    leads: rawList.slice(0, targetCount).map(({ _totalScore, ...rest }) => rest),
    sources: [{ title: `OpenStreetMap Live (${region.label})`, url: `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${intent.intentLabel} ${region.label}`)}` }],
  };
}

// ---------- SERVER-SIDE FREE WEBSITE CONTACT SCANNER (/api/leadix/enrich) ----------
async function enrichLeadsViaWeb(leads) {
  const candidates = leads.filter((l) => l.website).slice(0, 28);
  if (!candidates.length) return 0;
  try {
    const res = await fetch('/api/leadix/enrich', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: candidates.map((c) => ({ id: c.id, website: c.website })) }),
    });
    if (!res.ok) return 0;
    const data = await res.json();
    let updatedCount = 0;
    const byId = new Map(leads.map((l) => [l.id, l]));
    (data?.enriched || []).forEach((info) => {
      if (!info?.ok) return;
      const lead = byId.get(info.id);
      if (!lead) return;
      let changed = false;
      ['phone', 'whatsapp', 'email', 'facebook', 'instagram', 'linkedin', 'youtube', 'tiktok', 'twitter'].forEach((k) => {
        if (!lead[k] && info[k]) {
          lead[k] = info[k];
          changed = true;
        }
      });
      if (changed) {
        lead.enriched = true;
        lead.opportunity = buildOpportunityTip(Boolean(lead.website), Boolean(lead.facebook), Boolean(lead.phone));
        updatedCount += 1;
      }
    });
    return updatedCount;
  } catch {
    return 0;
  }
}

// ---------- UNIFIED FREE LEAD RUNNER ----------
async function handleGenerateLeads() {
  if (!ctxState || ctxState.busy) return;
  const areaInput = String(ctxState.area || '').trim();
  const niche = String(ctxState.niche || '').trim();
  const brief = String(ctxState.brief || '').trim();
  if (!areaInput && !brief) {
    showToast('একটি এরিয়া/ঠিকানা লিখুন অথবা ভয়েস নির্দেশনা দিন।', 'error');
    return;
  }

  savePrefs(ctxState);
  ctxState.busy = true;
  ctxState.busyPct = 15;
  ctxState.busyLabel = 'নির্দিষ্ট এলাকা ও নির্দেশনা বিশ্লেষণ করা হচ্ছে...';
  ctxState.showSuggestions = false;
  renderUi();

  try {
    const wider = ctxState.searchEngine === 'deep';
    const target = Math.max(10, Math.min(100, Number(ctxState.leadCount) || 20));
    const region = await resolveTargetRegion(areaInput, brief, ctxState.selectedGeo, wider);
    const intent = analyzeSearchIntent(niche, brief);

    ctxState.busyPct = 42;
    ctxState.busyLabel = `${region.label}-এ রিয়েল “${intent.intentLabel}” খোঁজা হচ্ছে...`;
    renderUi();

    const existingNames = ctxState.appendMode
      ? ctxState.leads.map((l) => String(l.name || '').toLowerCase().trim())
      : [];

    const osmRes = await fetchLeadsViaOpenStreetMap(region, intent, target, existingNames);
    let collected = osmRes.leads;
    const sources = [...osmRes.sources];

    // If strict filter returned too few results, automatically run ONE wider relaxed scan in the SAME exact region (NEVER another city!)
    if (collected.length < Math.min(10, target) && intent.strictFilter) {
      ctxState.busyPct = 62;
      ctxState.busyLabel = `একই এলাকায় আশপাশ স্ক্যান করা হচ্ছে (${collected.length} পাওয়া গেছে)...`;
      renderUi();
      const pad = 0.02;
      const widerRegion = { ...region, bbox: [region.bbox[0] - pad, region.bbox[1] - pad, region.bbox[2] + pad, region.bbox[3] + pad] };
      const relaxedIntent = { ...intent, strictFilter: false };
      const extra = await fetchLeadsViaOpenStreetMap(widerRegion, relaxedIntent, target - collected.length, [
        ...existingNames,
        ...collected.map((x) => x.name.toLowerCase().trim()),
      ]);
      collected = [...collected, ...extra.leads];
    }

    if (!collected.length) {
      showToast(`“${region.label}”-এ আপনার নির্দেশনার সাথে মেলে এমন কোনো প্রতিষ্ঠান ম্যাপে পাওয়া যায়নি। কাছাকাছি বড় এলাকা বা Deep Contact Scan দিয়ে চেষ্টা করুন।`, 'error', 6200);
      return;
    }

    let enrichedCount = 0;
    if (ctxState.searchEngine === 'smart' || ctxState.searchEngine === 'deep') {
      ctxState.busyPct = 82;
      ctxState.busyLabel = 'ওয়েবসাইট থেকে রিয়েল ফোন, WhatsApp, ইমেইল ও সোশ্যাল লিংক বের করা হচ্ছে...';
      renderUi();
      enrichedCount = await enrichLeadsViaWeb(collected);
    }

    ctxState.leads = ctxState.appendMode ? [...collected, ...ctxState.leads] : collected;
    ctxState.lastAreaLabel = region.label;
    ctxState.lastEngineUsed = ctxState.searchEngine === 'osm'
      ? 'Live Map Finder (Free)'
      : (ctxState.searchEngine === 'deep' ? 'Deep Contact Scan (Free)' : 'Smart Auto (Free Map + Web)');
    ctxState.sources = sources;
    ctxState.filterMode = 'all';
    ctxState.searchText = '';
    persistCurrentLeads(ctxState.leads);

    const extraMsg = enrichedCount ? ` · ${enrichedCount} টি সাইট থেকে অতিরিক্ত কন্টাক্ট/সোশ্যাল পাওয়া গেছে` : '';
    showToast(`সফল! “${region.label}” থেকে ${collected.length} টি রিয়েল লিড পাওয়া গেছে${extraMsg}।`, 'success', 5600);
  } catch (err) {
    showToast(err?.message || 'লিড জেনারেশনে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'error', 6500);
  } finally {
    if (ctxState) {
      ctxState.busy = false;
      ctxState.busyPct = 0;
      ctxState.busyLabel = '';
      renderUi();
    }
  }
}

// ---------- EXPORT HELPERS ----------
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function csvCell(v) {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function exportCsv(leads) {
  if (!leads.length) { showToast('এক্সপোর্ট করার মতো কোনো লিড নেই।', 'error'); return; }
  const headers = ['Name', 'Category', 'Area', 'Match %', 'Phone', 'WhatsApp', 'Email', 'Website', 'Facebook', 'Instagram', 'LinkedIn', 'YouTube', 'Opening Hours', 'Address', 'Status', 'Opportunity', 'Google Search URL', 'FB Search URL', 'Maps URL', 'Notes'];
  const rows = leads.map((l) => [
    l.name, l.category, l.area, l.matchPct || '', l.phone, l.whatsapp, l.email, l.website, l.facebook, l.instagram || '', l.linkedin || '', l.youtube || '', l.hours || '', l.address, l.status, l.opportunity, l.googleSearchUrl || '', l.fbSearchUrl || '', l.mapsUrl || '', l.notes,
  ].map(csvCell).join(','));
  const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\n');
  const slug = String(ctxState.lastAreaLabel || ctxState.area || 'leads').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `leadix-${slug}-${Date.now()}.csv`);
  showToast('সব তথ্যসহ Excel-রেডি CSV ডাউনলোড হচ্ছে!', 'success');
}

function getFilteredLeads() {
  if (!ctxState) return [];
  const q = ctxState.searchText.trim().toLowerCase();
  return ctxState.leads.filter((l) => {
    if (ctxState.filterMode === 'phone' && !l.phone) return false;
    if (ctxState.filterMode === 'whatsapp' && !l.whatsapp) return false;
    if (ctxState.filterMode === 'email' && !l.email) return false;
    if (ctxState.filterMode === 'web' && !l.website) return false;
    if (ctxState.filterMode === 'no-web' && l.website) return false;
    if (ctxState.filterMode === 'fb' && !l.facebook && !l.instagram && !l.linkedin && !l.youtube) return false;
    if (ctxState.filterMode === 'saved' && !l.saved) return false;
    if (q) {
      const hay = `${l.name} ${l.category} ${l.area} ${l.address} ${l.phone} ${l.whatsapp} ${l.email} ${l.notes} ${l.opportunity}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// ---------- UI RENDER ----------
function renderUi() {
  const root = document.getElementById('leadix-workspace-root');
  if (!root || !ctxState) return;
  const s = ctxState;
  const total = s.leads.length;
  const withPhone = s.leads.filter((l) => l.phone).length;
  const withWa = s.leads.filter((l) => l.whatsapp).length;
  const withEmail = s.leads.filter((l) => l.email).length;
  const withWeb = s.leads.filter((l) => l.website).length;
  const noWebHot = s.leads.filter((l) => !l.website).length;
  const withSocial = s.leads.filter((l) => l.facebook || l.instagram || l.linkedin || l.youtube).length;
  const filtered = getFilteredLeads();

  root.innerHTML = `
    <div class="lx-shell">
      <div class="lx-topbar">
        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
          <a href="/tools" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11.5px;">← Tools</a>
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <span style="width:30px;height:30px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#059669,#00b8e6);color:#fff;font-weight:900;font-size:14px;">◎</span>
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span style="font-size:14px;font-weight:900;line-height:1.1;">Leadix</span>
                ${s.passExpiresText ? `<span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:rgba(16,185,129,.16);color:#059669;">${esc(s.passExpiresText)}</span>` : ''}
                <span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:rgba(14,165,233,.14);color:#0284c7;">100% Free Engine</span>
              </div>
              <div style="font-size:10px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Leadix - Lead Generator &amp; Prospect Finder</div>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="lx-btn-guide" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11px;">💡 Guide</button>
          <button type="button" id="lx-btn-saved-toggle" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11px;">💾 Saved (${s.savedCampaigns.length})</button>
          <button type="button" id="lx-btn-export-csv" class="lx-btn lx-btn-primary" style="padding:6px 12px;font-size:11.5px;">↓ Excel CSV</button>
        </div>
      </div>

      <div class="lx-body">
        <aside class="lx-sidebar">
          <div class="lx-card">
            <div class="lx-label"><span>📍 যেকোনো ঠিকানা / জেলা / উপজেলা / ইউনিয়ন</span></div>
            <div style="position:relative;">
              <input id="lx-area" type="text" class="lx-input" autocomplete="off" placeholder="যেমন: Mirpur 10, Kazipara, Barura Union, Cumilla..." value="${esc(s.area)}" />
              ${s.showSuggestions && s.areaSuggestions.length ? `
                <div class="lx-suggest-box">
                  ${s.areaSuggestions.map((sg, idx) => `<button type="button" class="lx-suggest-item" data-lx-sug="${idx}">📍 ${esc(sg.displayName)}</button>`).join('')}
                </div>
              ` : ''}
            </div>
            <div class="lx-geo-grid">
              <select id="lx-sel-div" class="lx-select" title="বিভাগ নির্বাচন করুন">
                <option value="">বিভাগ (Division)</option>
                ${s.divisions.map((dv) => `<option value="${esc(dv)}" ${s.selDivision === dv ? 'selected' : ''}>${esc(dv)}</option>`).join('')}
              </select>
              <select id="lx-sel-dist" class="lx-select" title="জেলা নির্বাচন করুন" ${!s.districts.length ? 'disabled' : ''}>
                <option value="">জেলা (District)</option>
                ${s.districts.map((dt) => `<option value="${esc(dt)}" ${s.selDistrict === dt ? 'selected' : ''}>${esc(dt)}</option>`).join('')}
              </select>
            </div>
            <select id="lx-sel-upz" class="lx-select" style="margin-top:5px;" title="উপজেলা নির্বাচন করুন" ${!s.upazilas.length ? 'disabled' : ''}>
              <option value="">উপজেলা / থানা (Upazila)</option>
              ${s.upazilas.map((up) => `<option value="${esc(up)}" ${s.selUpazila === up ? 'selected' : ''}>${esc(up)}</option>`).join('')}
            </select>
            <div class="lx-chip-row" style="margin-top:6px;">
              ${AREA_PRESETS.slice(0, 8).map((a) => `<button type="button" class="lx-chip ${s.area === a ? 'active' : ''}" data-lx-area="${esc(a)}">${esc(a.replace(', Dhaka', ''))}</button>`).join('')}
            </div>
          </div>

          <div class="lx-card">
            <div class="lx-label"><span>🎯 ক্যাটাগরি / ব্যবসার ধরন</span></div>
            <input id="lx-niche" type="text" class="lx-input" list="lx-niche-list" placeholder="IT Training, Coaching, Clinic, Restaurant..." value="${esc(s.niche)}" />
            <datalist id="lx-niche-list">
              ${NICHE_PRESETS.map((n) => `<option value="${esc(n)}"></option>`).join('')}
            </datalist>
            <div class="lx-chip-row" style="margin-top:6px;">
              ${NICHE_PRESETS.slice(0, 7).map((n) => `<button type="button" class="lx-chip ${s.niche === n ? 'active' : ''}" data-lx-niche="${esc(n)}">${esc(n.split('&')[0].split(',')[0].trim())}</button>`).join('')}
            </div>
          </div>

          <div class="lx-card" style="border-color:rgba(16,185,129,.45);">
            <div class="lx-label">
              <span>🎙 নির্দেশনা (সর্বোচ্চ গুরুত্ব দেওয়া হবে)</span>
              <div style="display:flex;gap:4px;align-items:center;">
                <button type="button" id="lx-btn-vlang" class="lx-chip" style="padding:3px 6px;font-size:10px;" title="ভয়েস ভাষা বদলান">${s.voiceLang === 'bn-BD' ? 'বাংলা' : 'EN'}</button>
                <button type="button" id="lx-btn-mic" class="lx-mic-btn ${s.recording ? 'recording' : ''}">
                  ${s.recording ? `● Stop ${fmtClock(s.micElapsedSec)}` : '🎙 Speak'}
                </button>
              </div>
            </div>
            <textarea id="lx-brief" rows="3" class="lx-textarea" placeholder="যেমন: মিরপুর ১০, কাজীপাড়া, শেওড়াপাড়া এলাকার আইটি ট্রেনিং সেন্টার ও নেটওয়ার্কিং ইনস্টিটিউট খুঁজে দাও...">${esc(s.brief)}</textarea>
            <div style="font-size:10px;opacity:.7;margin-top:4px;">★ এখানে যে এলাকা বা ব্যবসার ধরন বলবেন/লিখবেন, সেটিকে সবার আগে গুরুত্ব দিয়ে সার্চ হবে।</div>
          </div>

          <div class="lx-card">
            <div class="lx-label"><span>⚙️ ফ্রি সার্চ ইঞ্জিন (No Paid Key)</span></div>
            <select id="lx-engine" class="lx-select" style="margin-bottom:8px;">
              <option value="smart" ${s.searchEngine === 'smart' ? 'selected' : ''}>Smart Auto (Free Map + Live Web Contacts)</option>
              <option value="osm" ${s.searchEngine === 'osm' ? 'selected' : ''}>Live Map Finder (Free · Fast)</option>
              <option value="deep" ${s.searchEngine === 'deep' ? 'selected' : ''}>Deep Contact Scan (Free · Wider Area)</option>
            </select>
            <div class="lx-label"><span>📊 কতগুলো লিড দরকার?</span><span>${s.leadCount} Leads</span></div>
            <div class="lx-chip-row" style="margin-bottom:8px;">
              ${LEAD_COUNTS.map((c) => `<button type="button" class="lx-chip ${s.leadCount === c ? 'active' : ''}" data-lx-count="${c}" style="flex:1;text-align:center;">${c}</button>`).join('')}
            </div>
            <div class="lx-label"><span>কী কী তথ্য খুঁজবে?</span></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;font-size:11px;font-weight:700;">
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-phone" ${s.wantPhone ? 'checked' : ''} /> Phone</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-wa" ${s.wantWhatsApp ? 'checked' : ''} /> WhatsApp</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-web" ${s.wantWebsite ? 'checked' : ''} /> Website</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-fb" ${s.wantFacebook ? 'checked' : ''} /> Facebook</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-email" ${s.wantEmail ? 'checked' : ''} /> Email</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-social" ${s.wantSocial ? 'checked' : ''} /> IG / LI / YT</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;grid-column:1 / -1;"><input type="checkbox" id="lx-w-opp" ${s.wantOpportunity ? 'checked' : ''} /> Sales Opportunity Tip</label>
            </div>
            <label style="display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;margin-top:8px;padding-top:7px;border-top:1px solid rgba(15,23,42,.08);cursor:pointer;opacity:.85;">
              <input type="checkbox" id="lx-append" ${s.appendMode ? 'checked' : ''} /> আগের লিস্টের সাথে নতুন লিড যোগ করো (আনচেক থাকলে নতুন সার্চে পরিষ্কার লিস্ট দেখাবে)
            </label>
          </div>

          <button type="button" id="lx-btn-generate" class="lx-btn lx-btn-primary" style="width:100%;padding:12px;font-size:13px;" ${s.busy ? 'disabled' : ''}>
            ${s.busy ? `⏳ ${esc(s.busyLabel)}` : '🚀 Find Real Leads Now'}
          </button>
          ${s.busy ? `
            <div style="height:7px;border-radius:99px;background:rgba(16,185,129,.18);overflow:hidden;">
              <div style="height:100%;width:${s.busyPct}%;background:linear-gradient(90deg,#059669,#00d2ff);transition:width .25s;"></div>
            </div>
          ` : ''}
          <div style="font-size:10px;opacity:.72;line-height:1.45;">
            ℹ️ ১০০% ফ্রি: কোনো পেইড API Key লাগে না। Live Map ও প্রতিষ্ঠানের ওয়েবসাইট থেকে অটো ফোন/WhatsApp/ইমেইল/FB/সোশ্যাল সংগ্রহ করে এবং বাকি তথ্যের জন্য ১-ক্লিক <strong>Google / FB Lookup</strong> + <strong>✎ Edit</strong> বাটন আছে।
          </div>
        </aside>

        <main class="lx-main">
          ${s.showGuide ? `
            <div class="lx-card" style="border-color:rgba(14,165,233,.45);background:linear-gradient(135deg,rgba(14,165,233,.08),rgba(16,185,129,.08));">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:13px;">Leadix দিয়ে সর্বোচ্চ সঠিক লিড বের করার টিপস</strong>
                <button type="button" id="lx-btn-close-guide" class="lx-chip">✕ Close</button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;font-size:11.5px;line-height:1.5;">
                <div><strong>📍 যেকোনো ঠিকানা:</strong> জেলা, উপজেলা, ইউনিয়ন বা রোডের নাম লিখলেই লাইভ অটো-সাজেশন দেখাবে।</div>
                <div><strong>🎙 স্পিক/নির্দেশনা:</strong> বাংলা বা ইংরেজিতে সরাসরি বললেই সাথে সাথে লেখা হবে এবং আপনার নির্দেশনাকে #১ গুরুত্ব দেওয়া হবে।</div>
                <div><strong>🌐 অটো কন্টাক্ট স্ক্যান:</strong> Smart Auto মোড ওয়েবসাইট থেকে ফোন, WhatsApp, ইমেইল, Facebook, Instagram, LinkedIn ও YouTube বের করে।</div>
                <div><strong>✎ ১-ক্লিক গুগল + এডিট:</strong> ম্যাপে যে তথ্য নেই তা Google/FB বাটনে খুঁজে কার্ডের <strong>Edit</strong>-এ বসিয়ে CSV ডাউনলোড করুন।</div>
              </div>
            </div>
          ` : ''}

          ${s.showSavedPanel ? `
            <div class="lx-card">
              <div class="lx-label">
                <span>💾 সেভ করা লিড ক্যাম্পেইন</span>
                <button type="button" id="lx-btn-save-campaign" class="lx-chip active">+ Save Current (${s.leads.length})</button>
              </div>
              ${s.savedCampaigns.length ? `
                <div style="display:flex;flex-wrap:wrap;gap:7px;">
                  ${s.savedCampaigns.map((c, i) => `
                    <div style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;border:1px solid rgba(15,23,42,.12);background:rgba(15,23,42,.04);font-size:11.5px;">
                      <button type="button" data-lx-load-camp="${i}" style="font-weight:800;cursor:pointer;background:none;border:0;color:inherit;">📂 ${esc(c.title)} (${c.leads.length})</button>
                      <button type="button" data-lx-del-camp="${i}" style="color:#dc2626;cursor:pointer;background:none;border:0;font-weight:900;">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : `<div style="font-size:11.5px;opacity:.68;">এখনো কোনো ক্যাম্পেইন সেভ করা হয়নি।</div>`}
            </div>
          ` : ''}

          <!-- KPI Stats -->
          <div class="lx-kpi-grid">
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#0284c7;">${total}</span><span class="lx-kpi-lbl">Total Leads</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#059669;">${withPhone}</span><span class="lx-kpi-lbl">With Phone</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#16a34a;">${withWa}</span><span class="lx-kpi-lbl">WhatsApp</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#0891b2;">${withEmail}</span><span class="lx-kpi-lbl">With Email</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#7c3aed;">${withWeb}</span><span class="lx-kpi-lbl">Has Website</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#ea580c;">${noWebHot}</span><span class="lx-kpi-lbl">🔥 No Web (Hot)</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#2563eb;">${withSocial}</span><span class="lx-kpi-lbl">FB / Social</span></div>
          </div>

          <!-- Filter & Toolbar -->
          <div class="lx-card" style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;">
            <input id="lx-search" type="text" class="lx-input" style="max-width:200px;" placeholder="🔍 Search leads..." value="${esc(s.searchText)}" />
            <div class="lx-chip-row">
              ${[
                ['all', 'All'],
                ['phone', 'Phone'],
                ['whatsapp', 'WhatsApp'],
                ['email', 'Email'],
                ['no-web', '🔥 No Web'],
                ['web', 'Has Web'],
                ['fb', 'Social'],
                ['saved', '★ Saved'],
              ].map(([id, lbl]) => `<button type="button" class="lx-chip ${s.filterMode === id ? 'active' : ''}" data-lx-filter="${id}">${lbl}</button>`).join('')}
            </div>
            <div style="margin-left:auto;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              ${s.lastAreaLabel ? `<span style="font-size:10px;font-weight:800;color:#059669;margin-right:2px;">📍 ${esc(s.lastAreaLabel)}</span>` : ''}
              <button type="button" id="lx-btn-view-grid" class="lx-chip ${s.viewMode === 'grid' ? 'active' : ''}">▦ Cards</button>
              <button type="button" id="lx-btn-view-table" class="lx-chip ${s.viewMode === 'table' ? 'active' : ''}">☰ Table</button>
              <button type="button" id="lx-btn-copy-phones" class="lx-chip">📋 Phones</button>
              <button type="button" id="lx-btn-copy-emails" class="lx-chip">✉ Emails</button>
              <button type="button" id="lx-btn-clear" class="lx-chip" style="color:#dc2626;">🗑 Clear</button>
            </div>
          </div>

          <!-- Results -->
          ${!filtered.length ? `
            <div class="lx-card" style="text-align:center;padding:42px 20px;">
              <div style="font-size:38px;margin-bottom:8px;">◎</div>
              <div style="font-size:15px;font-weight:800;">
                ${total ? 'এই ফিল্টারে কোনো লিড নেই' : 'আপনার প্রথম লিড সার্চ শুরু করুন'}
              </div>
              <div style="font-size:12px;opacity:.72;margin-top:4px;max-width:480px;margin-left:auto;margin-right:auto;">
                বাম পাশে যেকোনো <strong>জেলা / উপজেলা / ইউনিয়ন / ঠিকানা</strong> দিন অথবা <strong>🎙 Speak</strong> ক্লিক করে বাংলায় বলুন — সম্পূর্ণ ফ্রিতে রিয়েল লিড বের হবে!
              </div>
            </div>
          ` : s.viewMode === 'table' ? `
            <div class="lx-table-wrap">
              <table class="lx-table">
                <thead>
                  <tr>
                    <th>Business / Match</th>
                    <th>Phone / WhatsApp / Email</th>
                    <th>Website &amp; Social</th>
                    <th>Address &amp; Opportunity</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((l) => {
                    const stObj = STATUS_OPTS.find((x) => x.id === l.status) || STATUS_OPTS[0];
                    const waUrl = buildWaLink(l.whatsapp || l.phone, l.name);
                    const gUrl = l.googleSearchUrl || `https://www.google.com/search?q=${encodeURIComponent(`${l.name} ${l.area} phone facebook`)}`;
                    const mUrl = l.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name} ${l.area}`)}`;
                    const fbSearch = l.fbSearchUrl || `https://www.facebook.com/search/pages/?q=${encodeURIComponent(`${l.name} ${l.area}`)}`;
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:800;">${esc(l.name)}</div>
                          <div style="font-size:10.5px;opacity:.7;">${esc(l.category)} ${l.matchPct ? `· <strong style="color:#059669;">${l.matchPct}% match</strong>` : ''}</div>
                          ${!l.website ? `<span class="lx-badge" style="background:rgba(234,88,12,.14);color:#ea580c;margin-top:3px;">🔥 No Website</span>` : ''}
                        </td>
                        <td>
                          ${l.phone ? `<div style="font-weight:700;"><a href="tel:${esc(cleanPhoneForDial(l.phone))}" style="color:inherit;text-decoration:none;">📞 ${esc(l.phone)}</a></div>` : `<a href="${esc(l.phoneLookupUrl || gUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#0284c7;text-decoration:none;font-weight:700;">Google Phone ↗</a>`}
                          ${l.whatsapp ? `<div style="font-size:11px;color:#16a34a;font-weight:700;">💬 ${esc(l.whatsapp)}</div>` : ''}
                          ${l.email ? `<div style="font-size:10.5px;opacity:.8;">✉ ${esc(l.email)}</div>` : ''}
                        </td>
                        <td>
                          <div style="display:flex;flex-wrap:wrap;gap:4px;">
                            ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;">WA ↗</a>` : ''}
                            ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">Web ↗</a>` : ''}
                            ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">FB ↗</a>` : `<a href="${esc(fbSearch)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">Find FB ↗</a>`}
                            ${l.instagram ? `<a href="${esc(l.instagram)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#db2777;">IG</a>` : ''}
                            ${l.linkedin ? `<a href="${esc(l.linkedin)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0369a1;">in</a>` : ''}
                            ${l.youtube ? `<a href="${esc(l.youtube)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#dc2626;">YT</a>` : ''}
                            <a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">Map ↗</a>
                          </div>
                        </td>
                        <td>
                          <div style="font-size:11px;opacity:.85;">${esc(l.address || '-')}</div>
                          ${l.opportunity && s.wantOpportunity ? `<div style="font-size:10.5px;font-weight:700;color:#059669;margin-top:2px;">💡 ${esc(l.opportunity)}</div>` : ''}
                        </td>
                        <td>
                          <div style="display:flex;align-items:center;gap:4px;">
                            <button type="button" data-lx-status="${l.id}" class="lx-badge" style="cursor:pointer;border:0;background:${stObj.bg};color:${stObj.fg};">${stObj.label}</button>
                            <button type="button" data-lx-edit="${l.id}" class="lx-icon-btn" title="Edit contact info">✎</button>
                            <button type="button" data-lx-star="${l.id}" style="background:none;border:0;cursor:pointer;font-size:14px;">${l.saved ? '★' : '☆'}</button>
                            <button type="button" data-lx-del="${l.id}" style="background:none;border:0;cursor:pointer;color:#dc2626;font-size:12px;">✕</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="lx-grid-cards">
              ${filtered.map((l) => {
                const stObj = STATUS_OPTS.find((x) => x.id === l.status) || STATUS_OPTS[0];
                const waUrl = buildWaLink(l.whatsapp || l.phone, l.name);
                const gUrl = l.googleSearchUrl || `https://www.google.com/search?q=${encodeURIComponent(`${l.name} ${l.area} phone facebook`)}`;
                const mUrl = l.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${l.name} ${l.area}`)}`;
                const fbSearch = l.fbSearchUrl || `https://www.facebook.com/search/pages/?q=${encodeURIComponent(`${l.name} ${l.area}`)}`;
                const isEditing = s.editingLeadId === l.id;
                return `
                  <article class="lx-lead-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                      <div style="min-width:0;">
                        <div style="font-size:13.5px;font-weight:900;line-height:1.25;">${esc(l.name)}</div>
                        <div style="font-size:11px;opacity:.7;margin-top:2px;">${esc(l.category)} ${l.notes ? `· ${esc(l.notes)}` : ''}</div>
                      </div>
                      <button type="button" data-lx-star="${l.id}" style="background:none;border:0;cursor:pointer;font-size:17px;color:${l.saved ? '#f59e0b' : '#94a3b8'};" title="Save lead">${l.saved ? '★' : '☆'}</button>
                    </div>

                    <div style="display:flex;flex-wrap:wrap;gap:4px;">
                      <button type="button" data-lx-status="${l.id}" class="lx-badge" style="cursor:pointer;border:0;background:${stObj.bg};color:${stObj.fg};">${stObj.label} ↻</button>
                      ${l.matchPct ? `<span class="lx-badge" style="background:rgba(16,185,129,.14);color:#059669;">${l.matchPct}% Match</span>` : ''}
                      ${!l.website ? `<span class="lx-badge" style="background:rgba(234,88,12,.14);color:#ea580c;">🔥 No Website</span>` : ''}
                      ${l.enriched ? `<span class="lx-badge" style="background:rgba(14,165,233,.14);color:#0284c7;">Web Scanned</span>` : ''}
                    </div>

                    ${isEditing ? `
                      <div style="display:flex;flex-direction:column;gap:5px;padding:7px;border-radius:9px;background:rgba(16,185,129,.07);border:1px solid rgba(16,185,129,.3);">
                        <input id="lx-ed-phone" class="lx-input" placeholder="Phone (+8801...)" value="${esc(l.phone || '')}" />
                        <input id="lx-ed-wa" class="lx-input" placeholder="WhatsApp (+8801...)" value="${esc(l.whatsapp || '')}" />
                        <input id="lx-ed-email" class="lx-input" placeholder="Email" value="${esc(l.email || '')}" />
                        <input id="lx-ed-web" class="lx-input" placeholder="Website URL" value="${esc(l.website || '')}" />
                        <input id="lx-ed-fb" class="lx-input" placeholder="Facebook URL" value="${esc(l.facebook || '')}" />
                        <div style="display:flex;gap:5px;">
                          <button type="button" data-lx-save-edit="${l.id}" class="lx-btn lx-btn-primary" style="flex:1;padding:5px;font-size:11px;">✓ Save</button>
                          <button type="button" id="lx-cancel-edit" class="lx-btn lx-btn-ghost" style="padding:5px 9px;font-size:11px;">Cancel</button>
                        </div>
                      </div>
                    ` : `
                      <div style="font-size:11.5px;display:flex;flex-direction:column;gap:3px;">
                        ${s.wantPhone && l.phone ? `<div><strong>📞</strong> ${esc(l.phone)}</div>` : ''}
                        ${s.wantWhatsApp && l.whatsapp ? `<div style="color:#16a34a;font-weight:700;"><strong>💬</strong> ${esc(l.whatsapp)}</div>` : ''}
                        ${s.wantEmail && l.email ? `<div style="overflow:hidden;text-overflow:ellipsis;"><strong>✉</strong> ${esc(l.email)}</div>` : ''}
                        ${l.address ? `<div style="opacity:.78;"><strong>📍</strong> ${esc(l.address)}</div>` : ''}
                        ${l.hours ? `<div style="opacity:.68;font-size:10.5px;"><strong>🕒</strong> ${esc(l.hours)}</div>` : ''}
                      </div>
                    `}

                    ${s.wantOpportunity && l.opportunity ? `<div style="font-size:11px;font-weight:700;padding:6px 8px;border-radius:8px;background:rgba(16,185,129,.1);color:#047857;">💡 ${esc(l.opportunity)}</div>` : ''}

                    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:auto;padding-top:6px;border-top:1px solid rgba(15,23,42,.08);">
                      ${l.phone ? `<a href="tel:${esc(cleanPhoneForDial(l.phone))}" class="lx-icon-btn">📞 Call</a>` : `<a href="${esc(l.phoneLookupUrl || gUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" title="Google থেকে ফোন নম্বর খুঁজুন">🔍 Google</a>`}
                      ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;border-color:rgba(22,163,74,.35);">💬 WA</a>` : ''}
                      ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">🌐 Web</a>` : ''}
                      ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">f FB</a>` : `<a href="${esc(fbSearch)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">f Find</a>`}
                      ${s.wantSocial && l.instagram ? `<a href="${esc(l.instagram)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#db2777;">IG</a>` : ''}
                      ${s.wantSocial && l.linkedin ? `<a href="${esc(l.linkedin)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0369a1;">in</a>` : ''}
                      ${s.wantSocial && l.youtube ? `<a href="${esc(l.youtube)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#dc2626;">YT</a>` : ''}
                      <a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">📍 Map</a>
                      <button type="button" data-lx-edit="${l.id}" class="lx-icon-btn" title="ফোন/ইমেইল/FB যোগ করুন">✎</button>
                      <button type="button" data-lx-del="${l.id}" class="lx-icon-btn" style="margin-left:auto;color:#dc2626;" title="Delete">🗑</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}

          ${s.sources.length ? `
            <div class="lx-card">
              <div class="lx-label"><span>🔗 Live Free Data Sources</span></div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${s.sources.map((src) => `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer" class="lx-chip" style="text-decoration:none;">${esc(src.title)} ↗</a>`).join('')}
              </div>
            </div>
          ` : ''}
        </main>
      </div>
    </div>
  `;

  bindEvents(root);
}

function bindEvents(root) {
  const s = ctxState;
  const on = (id, ev, fn) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.addEventListener(ev, fn);
  };

  on('lx-btn-guide', 'click', () => { s.showGuide = !s.showGuide; renderUi(); });
  on('lx-btn-close-guide', 'click', () => { s.showGuide = false; renderUi(); });
  on('lx-btn-saved-toggle', 'click', () => { s.showSavedPanel = !s.showSavedPanel; renderUi(); });
  on('lx-btn-export-csv', 'click', () => exportCsv(getFilteredLeads()));

  // Address / Union / City input + debounced autocomplete
  on('lx-area', 'input', (e) => {
    s.area = e.target.value;
    s.selectedGeo = null;
    clearTimeout(suggestTimer);
    const val = s.area.trim();
    if (val.length < 2) {
      s.areaSuggestions = [];
      s.showSuggestions = false;
      renderUi();
      const inp = document.getElementById('lx-area');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      return;
    }
    suggestTimer = setTimeout(async () => {
      const list = await fetchAreaSuggestions(val);
      if (ctxState && ctxState.area.trim() === val) {
        ctxState.areaSuggestions = list;
        ctxState.showSuggestions = list.length > 0;
        const active = document.activeElement?.id === 'lx-area';
        const pos = active ? document.activeElement.selectionStart : val.length;
        renderUi();
        if (active) {
          const inp = document.getElementById('lx-area');
          if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
        }
      }
    }, 350);
  });
  on('lx-area', 'blur', () => {
    setTimeout(() => { if (ctxState?.showSuggestions) { ctxState.showSuggestions = false; renderUi(); } }, 200);
  });
  root.querySelectorAll('[data-lx-sug]').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      const pick = s.areaSuggestions[Number(btn.getAttribute('data-lx-sug'))];
      if (!pick) return;
      s.area = pick.displayName.split(',').slice(0, 3).join(',').trim();
      s.selectedGeo = pick;
      s.showSuggestions = false;
      renderUi();
    });
  });

  // Bangladesh Division -> District -> Upazila cascading pickers
  on('lx-sel-div', 'change', (e) => {
    s.selDivision = e.target.value;
    s.selDistrict = '';
    s.selUpazila = '';
    s.districts = [];
    s.upazilas = [];
    s.selectedGeo = null;
    if (s.selDivision) {
      s.area = s.selDivision;
      loadBdDistricts(s.selDivision);
    }
    renderUi();
  });
  on('lx-sel-dist', 'change', (e) => {
    s.selDistrict = e.target.value;
    s.selUpazila = '';
    s.upazilas = [];
    s.selectedGeo = null;
    if (s.selDistrict) {
      s.area = s.selDistrict;
      loadBdUpazilas(s.selDistrict);
    }
    renderUi();
  });
  on('lx-sel-upz', 'change', (e) => {
    s.selUpazila = e.target.value;
    s.selectedGeo = null;
    if (s.selUpazila) {
      s.area = s.selDistrict ? `${s.selUpazila}, ${s.selDistrict}` : s.selUpazila;
    }
    renderUi();
  });

  on('lx-niche', 'input', (e) => { s.niche = e.target.value; });
  on('lx-brief', 'input', (e) => { s.brief = e.target.value; });
  on('lx-engine', 'change', (e) => { s.searchEngine = e.target.value; savePrefs(s); });
  on('lx-append', 'change', (e) => { s.appendMode = e.target.checked; });

  root.querySelectorAll('[data-lx-area]').forEach((b) => b.addEventListener('click', () => {
    s.area = b.getAttribute('data-lx-area');
    s.selectedGeo = null;
    s.showSuggestions = false;
    renderUi();
  }));
  root.querySelectorAll('[data-lx-niche]').forEach((b) => b.addEventListener('click', () => {
    s.niche = b.getAttribute('data-lx-niche');
    renderUi();
  }));
  root.querySelectorAll('[data-lx-count]').forEach((b) => b.addEventListener('click', () => {
    s.leadCount = Number(b.getAttribute('data-lx-count'));
    savePrefs(s);
    renderUi();
  }));

  on('lx-w-phone', 'change', (e) => { s.wantPhone = e.target.checked; renderUi(); });
  on('lx-w-wa', 'change', (e) => { s.wantWhatsApp = e.target.checked; renderUi(); });
  on('lx-w-web', 'change', (e) => { s.wantWebsite = e.target.checked; renderUi(); });
  on('lx-w-fb', 'change', (e) => { s.wantFacebook = e.target.checked; renderUi(); });
  on('lx-w-email', 'change', (e) => { s.wantEmail = e.target.checked; renderUi(); });
  on('lx-w-social', 'change', (e) => { s.wantSocial = e.target.checked; renderUi(); });
  on('lx-w-opp', 'change', (e) => { s.wantOpportunity = e.target.checked; renderUi(); });

  on('lx-btn-vlang', 'click', () => {
    s.voiceLang = s.voiceLang === 'bn-BD' ? 'en-US' : 'bn-BD';
    savePrefs(s);
    renderUi();
  });
  on('lx-btn-mic', 'click', toggleVoiceRecording);
  on('lx-btn-generate', 'click', handleGenerateLeads);

  // Filters & view switch
  on('lx-search', 'input', (e) => {
    s.searchText = e.target.value;
    renderUi();
    const inp = document.getElementById('lx-search');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  root.querySelectorAll('[data-lx-filter]').forEach((b) => b.addEventListener('click', () => {
    s.filterMode = b.getAttribute('data-lx-filter');
    renderUi();
  }));
  on('lx-btn-view-grid', 'click', () => { s.viewMode = 'grid'; renderUi(); });
  on('lx-btn-view-table', 'click', () => { s.viewMode = 'table'; renderUi(); });
  on('lx-btn-copy-phones', 'click', async () => {
    const nums = Array.from(new Set(getFilteredLeads().map((l) => l.whatsapp || l.phone).filter(Boolean)));
    if (!nums.length) { showToast('কোনো ফোন নম্বর নেই।', 'error'); return; }
    try { await navigator.clipboard.writeText(nums.join('\n')); showToast(`${nums.length} টি ফোন/WhatsApp নম্বর কপি হয়েছে!`, 'success'); }
    catch { showToast('কপি করা যায়নি।', 'error'); }
  });
  on('lx-btn-copy-emails', 'click', async () => {
    const emails = Array.from(new Set(getFilteredLeads().map((l) => l.email).filter(Boolean)));
    if (!emails.length) { showToast('কোনো ইমেইল নেই।', 'error'); return; }
    try { await navigator.clipboard.writeText(emails.join('\n')); showToast(`${emails.length} টি ইমেইল কপি হয়েছে!`, 'success'); }
    catch { showToast('কপি করা যায়নি।', 'error'); }
  });
  on('lx-btn-clear', 'click', () => {
    if (!s.leads.length) return;
    s.leads = [];
    s.sources = [];
    s.lastAreaLabel = '';
    s.lastEngineUsed = '';
    persistCurrentLeads([]);
    showToast('লিস্ট পরিষ্কার করা হয়েছে।', 'info');
    renderUi();
  });

  // Saved campaigns
  on('lx-btn-save-campaign', 'click', () => {
    if (!s.leads.length) { showToast('সেভ করার মতো কোনো লিড নেই।', 'error'); return; }
    const title = `${s.lastAreaLabel || s.area || 'Leads'} - ${s.niche || 'Campaign'}`.slice(0, 46);
    s.savedCampaigns.unshift({ id: uid(), title, savedAt: Date.now(), leads: s.leads.map((x) => ({ ...x })) });
    persistSavedCampaigns(s.savedCampaigns);
    showToast(`“${title}” সেভ হয়েছে!`, 'success');
    renderUi();
  });
  root.querySelectorAll('[data-lx-load-camp]').forEach((b) => b.addEventListener('click', () => {
    const camp = s.savedCampaigns[Number(b.getAttribute('data-lx-load-camp'))];
    if (!camp) return;
    s.leads = camp.leads.map((x) => ({ ...x }));
    persistCurrentLeads(s.leads);
    showToast(`“${camp.title}” লোড হয়েছে (${camp.leads.length} টি লিড)।`, 'success');
    renderUi();
  }));
  root.querySelectorAll('[data-lx-del-camp]').forEach((b) => b.addEventListener('click', () => {
    s.savedCampaigns.splice(Number(b.getAttribute('data-lx-del-camp')), 1);
    persistSavedCampaigns(s.savedCampaigns);
    renderUi();
  }));

  // Per-lead controls + inline edit
  root.querySelectorAll('[data-lx-status]').forEach((b) => b.addEventListener('click', () => {
    const lead = s.leads.find((x) => x.id === b.getAttribute('data-lx-status'));
    if (!lead) return;
    const idx = STATUS_OPTS.findIndex((o) => o.id === lead.status);
    lead.status = STATUS_OPTS[(idx + 1) % STATUS_OPTS.length].id;
    persistCurrentLeads(s.leads);
    renderUi();
  }));
  root.querySelectorAll('[data-lx-edit]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-lx-edit');
    s.editingLeadId = s.editingLeadId === id ? '' : id;
    if (s.viewMode === 'table') s.viewMode = 'grid';
    renderUi();
  }));
  on('lx-cancel-edit', 'click', () => { s.editingLeadId = ''; renderUi(); });
  root.querySelectorAll('[data-lx-save-edit]').forEach((b) => b.addEventListener('click', () => {
    const lead = s.leads.find((x) => x.id === b.getAttribute('data-lx-save-edit'));
    if (!lead) return;
    lead.phone = String(root.querySelector('#lx-ed-phone')?.value || '').trim();
    lead.whatsapp = String(root.querySelector('#lx-ed-wa')?.value || '').trim();
    lead.email = String(root.querySelector('#lx-ed-email')?.value || '').trim();
    lead.website = normalizeUrl(root.querySelector('#lx-ed-web')?.value || '');
    lead.facebook = normalizeUrl(root.querySelector('#lx-ed-fb')?.value || '');
    lead.opportunity = buildOpportunityTip(Boolean(lead.website), Boolean(lead.facebook), Boolean(lead.phone));
    s.editingLeadId = '';
    persistCurrentLeads(s.leads);
    showToast('কন্টাক্ট তথ্য সেভ হয়েছে!', 'success');
    renderUi();
  }));
  root.querySelectorAll('[data-lx-star]').forEach((b) => b.addEventListener('click', () => {
    const lead = s.leads.find((x) => x.id === b.getAttribute('data-lx-star'));
    if (!lead) return;
    lead.saved = !lead.saved;
    persistCurrentLeads(s.leads);
    renderUi();
  }));
  root.querySelectorAll('[data-lx-del]').forEach((b) => b.addEventListener('click', () => {
    s.leads = s.leads.filter((x) => x.id !== b.getAttribute('data-lx-del'));
    persistCurrentLeads(s.leads);
    renderUi();
  }));
}

export function renderLeadStudioWorkspaceHtml() {
  return `<div id="leadix-workspace-root" style="min-height:calc(100dvh - 74px);"></div>`;
}

export function mountLeadStudio(appState) {
  ensureStyles();
  document.body.classList.add('klorix-leadix-fullscreen');
  if (!ctxState) {
    ctxState = createInitialState(appState);
  } else {
    ctxState.isAdmin = Boolean(appState?.isAdmin);
    ctxState.passExpiresText = getPassRemainingText(appState);
  }
  renderUi();
}

export function unmountLeadStudio() {
  document.body.classList.remove('klorix-leadix-fullscreen');
  stopLiveTimer();
  stopLiveRecognition();
  clearTimeout(suggestTimer);
  const tEl = document.getElementById('leadix-toast-el');
  if (tEl) tEl.style.display = 'none';
}
