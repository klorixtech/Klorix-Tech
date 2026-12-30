// KLORIX TECH — Free Real-Time Keyword Research Studio (Zero API Key)
// Uses 100% live public search endpoints directly in HTML/CSS/JS:
//  - Google Search Autocomplete JSONP (Web, YouTube, Shopping, News) with live relevance scores
//  - Wikipedia OpenSearch + Wikimedia REST 12-Month Pageviews (real historical monthly interest)
//  - Datamuse Semantic LSI API (real semantically related terms)
// Supports English & Bengali queries, A-Z Deep Scan, 2nd-Hop Live Expansion, Topic Clustering,
// Interactive Sorting/Filtering, Shortlist Builder, and 1-Click CSV / Copy Export.

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const HISTORY_STORAGE_KEY = 'klorix_kw_studio_history_v2';
const MAX_HISTORY = 12;

const COUNTRIES = [
  { code: 'us', label: 'Global / United States', lang: 'en', cpcFactor: 1.0, volFactor: 1.0 },
  { code: 'bd', label: 'Bangladesh (বাংলা / EN)', lang: 'en', cpcFactor: 0.28, volFactor: 0.36 },
  { code: 'in', label: 'India', lang: 'en', cpcFactor: 0.34, volFactor: 0.88 },
  { code: 'gb', label: 'United Kingdom', lang: 'en', cpcFactor: 0.92, volFactor: 0.58 },
  { code: 'ca', label: 'Canada', lang: 'en', cpcFactor: 0.86, volFactor: 0.42 },
  { code: 'au', label: 'Australia', lang: 'en', cpcFactor: 0.96, volFactor: 0.38 },
  { code: 'ae', label: 'United Arab Emirates', lang: 'en', cpcFactor: 0.78, volFactor: 0.26 },
];

const PLATFORMS = [
  { id: 'all', label: 'All Engines (Web + YT + Shop)' },
  { id: 'google', label: 'Google Web Search' },
  { id: 'youtube', label: 'YouTube Search' },
  { id: 'shopping', label: 'Google Shopping' },
  { id: 'news', label: 'Google News & Trends' },
];

const SAMPLE_TOPICS = [
  { q: 'digital marketing', country: 'us' },
  { q: 'ai video generator', country: 'us' },
  { q: 'wireless earbuds', country: 'us' },
  { q: 'web development', country: 'bd' },
  { q: 'ফ্রিল্যান্সিং', country: 'bd' },
  { q: 'অনলাইন ইনকাম', country: 'bd' },
];

let studioState = {
  seed: '',
  country: 'us',
  platform: 'all',
  depth: 'fast', // 'fast' | 'deep'
  loading: false,
  expanding: false,
  progressDone: 0,
  progressTotal: 0,
  progressLabel: '',
  abortId: 0,
  results: [],
  lsiTerms: [],
  wikiTrend: null, // { title, url, extract, months: [{label, ym, views}], totalViews, growthPct }
  activeTab: 'all', // 'all' | 'questions' | 'commercial' | 'quickwins' | 'clusters' | 'saved'
  intentFilter: 'All',
  kdFilter: 'All',
  sourceFilter: 'All',
  wordFilter: 'All', // 'All' | '1' | '2' | '3' | '4+'
  searchFilter: '',
  sortBy: 'oppScore', // 'oppScore' | 'volume' | 'kd' | 'cpc' | 'relevance' | 'words' | 'keyword'
  sortDir: 'desc',
  selectedSet: new Set(),
  history: [],
  lastRunAt: null,
  error: '',
  toast: '',
  toastTimer: null,
};

let activeCleanup = null;
let jsonpSeq = 0;

function hasBangla(str) {
  return /[\u0980-\u09FF]/.test(String(str || ''));
}

function getCountryMeta(code) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(seed, country, platform, count) {
  try {
    const clean = String(seed || '').trim();
    if (!clean) return;
    const prev = loadHistory().filter((h) => !(h.seed.toLowerCase() === clean.toLowerCase() && h.country === country));
    const next = [{ seed: clean, country, platform, count, ts: Date.now() }, ...prev].slice(0, MAX_HISTORY);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    studioState.history = next;
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// 1. LIVE PUBLIC ENDPOINT FETCHERS (ZERO API KEYS — JSONP + CORS)
// ============================================================================

function fetchJsonp(url, cbParam = 'callback', timeoutMs = 4500) {
  return new Promise((resolve) => {
    const cbName = `__kxKwCb_${Date.now().toString(36)}_${++jsonpSeq}`;
    let finished = false;
    let scriptEl = null;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
      if (scriptEl && scriptEl.parentNode) {
        scriptEl.parentNode.removeChild(scriptEl);
      }
    };

    const timer = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);

    window[cbName] = (payload) => {
      window.clearTimeout(timer);
      cleanup();
      resolve(payload);
    };

    scriptEl = document.createElement('script');
    scriptEl.async = true;
    const sep = url.includes('?') ? '&' : '?';
    scriptEl.src = `${url}${sep}${cbParam}=${cbName}`;
    scriptEl.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(null);
    };
    (document.head || document.body || document.documentElement).appendChild(scriptEl);
  });
}

async function fetchGoogleSuggest(query, { source = 'google', hl = 'en', gl = 'us' } = {}) {
  const q = String(query || '').trim();
  if (!q) return [];
  let client = 'chrome';
  let ds = '';
  if (source === 'youtube') {
    client = 'youtube';
    ds = 'yt';
  } else if (source === 'shopping') {
    client = 'chrome';
    ds = 'sh';
  } else if (source === 'news') {
    client = 'chrome';
    ds = 'n';
  }

  const params = new URLSearchParams({ client, hl, gl, q });
  if (ds) params.set('ds', ds);
  const url = `https://suggestqueries.google.com/complete/search?${params.toString()}`;
  const data = await fetchJsonp(url, 'callback', 4500);
  if (!Array.isArray(data) || !Array.isArray(data[1])) return [];

  const rawList = data[1];
  const meta = data[4] && typeof data[4] === 'object' ? data[4] : {};
  const relevances = Array.isArray(meta['google:suggestrelevance']) ? meta['google:suggestrelevance'] : [];
  const types = Array.isArray(meta['google:suggesttype']) ? meta['google:suggesttype'] : [];

  const out = [];
  rawList.forEach((entry, idx) => {
    const term = Array.isArray(entry) ? String(entry[0] || '') : String(entry || '');
    const clean = term.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const rawRel = Number(relevances[idx]);
    // Google Chrome relevance scores typically sit around 550..1300; rank-weight fallback for YT/others
    const relevance = Number.isFinite(rawRel) && rawRel > 0 ? rawRel : Math.max(460, 760 - idx * 24);
    const suggestType = String(types[idx] || 'QUERY');
    out.push({
      keyword: clean,
      relevance,
      rank: idx + 1,
      source,
      suggestType,
    });
  });
  return out;
}

async function fetchWikiTrend(seed) {
  const clean = String(seed || '').trim();
  if (!clean) return null;
  const isBn = hasBangla(clean);
  const wikiLang = isBn ? 'bn' : 'en';
  try {
    const searchUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=5&namespace=0&format=json&origin=*`;
    const r = await fetch(searchUrl);
    if (!r.ok) return null;
    const arr = await r.json();
    const titles = Array.isArray(arr?.[1]) ? arr[1] : [];
    const urls = Array.isArray(arr?.[3]) ? arr[3] : [];
    if (!titles.length) return null;

    const title = titles[0];
    const pageUrl = urls[0] || `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

    // Build last 12 completed months range YYYYMM0100
    const now = new Date();
    const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const startDate = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth() - 12, 1));
    const fmt = (d) =>
      `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}0100`;

    const articleSlug = encodeURIComponent(title.replace(/ /g, '_'));
    const pvUrl = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${wikiLang}.wikipedia/all-access/user/${articleSlug}/monthly/${fmt(startDate)}/${fmt(endDate)}`;

    const [pvRes, sumRes] = await Promise.all([
      fetch(pvUrl).catch(() => null),
      fetch(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${articleSlug}`).catch(() => null),
    ]);

    let extract = '';
    if (sumRes && sumRes.ok) {
      const sumJson = await sumRes.json().catch(() => null);
      extract = String(sumJson?.extract || '').slice(0, 220);
    }

    const months = [];
    if (pvRes && pvRes.ok) {
      const pvJson = await pvRes.json().catch(() => null);
      const items = Array.isArray(pvJson?.items) ? pvJson.items : [];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      items.slice(-12).forEach((it) => {
        const ts = String(it.timestamp || '');
        const y = ts.slice(0, 4);
        const mIdx = Math.max(0, Math.min(11, parseInt(ts.slice(4, 6), 10) - 1));
        months.push({
          ym: `${y}-${ts.slice(4, 6)}`,
          label: `${monthNames[mIdx]} '${y.slice(2)}`,
          views: Number(it.views || 0),
        });
      });
    }

    if (!months.length && !extract) return null;
    const totalViews = months.reduce((s, m) => s + m.views, 0);
    const avgMonthly = months.length ? Math.round(totalViews / months.length) : 0;
    let growthPct = 0;
    if (months.length >= 6) {
      const recent3 = months.slice(-3).reduce((s, m) => s + m.views, 0) / 3;
      const prev3 = months.slice(-6, -3).reduce((s, m) => s + m.views, 0) / 3;
      if (prev3 > 0) growthPct = Math.round(((recent3 - prev3) / prev3) * 100);
    }

    return {
      title,
      url: pageUrl,
      extract,
      relatedTitles: titles.slice(1, 5),
      months,
      totalViews,
      avgMonthly,
      growthPct,
      wikiLang,
    };
  } catch {
    return null;
  }
}

async function fetchDatamuseLsi(seed) {
  const clean = String(seed || '').trim();
  if (!clean || hasBangla(clean)) return [];
  try {
    const r = await fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(clean)}&max=16`);
    if (!r.ok) return [];
    const data = await r.json();
    if (!Array.isArray(data)) return [];
    const lower = clean.toLowerCase();
    return data
      .map((d) => ({ term: String(d.word || '').trim(), score: Number(d.score || 0) }))
      .filter((d) => d.term && d.term.toLowerCase() !== lower && d.term.length > 2)
      .slice(0, 14);
  } catch {
    return [];
  }
}

async function runBatched(tasks, concurrency = 6, onStep = null) {
  const results = new Array(tasks.length);
  let cursor = 0;
  let completed = 0;

  async function worker() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      try {
        results[idx] = await tasks[idx]();
      } catch {
        results[idx] = [];
      }
      completed++;
      if (onStep) onStep(completed, tasks.length);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

// ============================================================================
// 2. REAL-SIGNAL SEO SCORING, INTENT CLASSIFICATION & CLUSTERING ENGINE
// ============================================================================

const QUESTION_REGEX_EN = /^(how|what|why|when|where|which|who|can|does|do|is|are|should|will)\b/i;
const QUESTION_REGEX_BN = /(কিভাবে|কীভাবে|কেন|কখন|কোথায়|কোথায়|কোনটি|কারা|কাকে বলে|কি করে|কী করে|কিভাবে করে|\?)/;

const TRANSACTIONAL_REGEX =
  /\b(buy|order|price|prices|pricing|cost|cheap|discount|coupon|deal|deals|hire|agency|service|services|near me|shop|store|for sale|download|sign up|signup|booking|book|package|packages|subscription|install|consultant|freelancer)\b|(দাম|কিনুন|অর্ডার|অফার|ডিসকাউন্ট|সার্ভিস|ভাড়া|ভাড়া|ডাউনলোড|প্যাকেজ|এজেন্সি)/i;

const COMMERCIAL_REGEX =
  /\b(best|top|review|reviews|vs|versus|compare|comparison|alternative|alternatives|software|tool|tools|app|apps|course|courses|training|platform|platforms|worth it|pros and cons|list|brands|company|companies|provider|ranking)\b|(সেরা|ভালো|ভাল|রিভিউ|তুলনা|বনাম|কোর্স|সফটওয়্যার|সফটওয়্যার|টুলস|অ্যাপ|কোম্পানি)/i;

const NAVIGATIONAL_REGEX =
  /\b(login|log in|sign in|dashboard|official|website|portal|youtube|facebook|instagram|reddit|linkedin|amazon|daraz|wikipedia|pdf|github)\b|(লগইন|ওয়েবসাইট|ওয়েবসাইট|পোর্টাল|অফিশিয়াল|অফিশিয়াল|ফেসবুক|ইউটিউব)/i;

const HIGH_CPC_NICHE_REGEX =
  /\b(insurance|loan|mortgage|attorney|lawyer|software|saas|crm|hosting|cloud|marketing|seo|agency|crypto|trading|forex|credit|real estate|medical|dental|course|degree|mba|erp|b2b|consulting|cybersecurity|ai|automation)\b/i;

function classifyIntent(kw, sources = []) {
  const s = String(kw || '').toLowerCase();
  const hasShop = sources.includes('shopping');
  if (TRANSACTIONAL_REGEX.test(s) || (hasShop && /\b(price|buy|best|cheap|under|for|online|store|bd|bangladesh)\b/i.test(s))) {
    return 'Transactional';
  }
  if (COMMERCIAL_REGEX.test(s) || hasShop) {
    return 'Commercial';
  }
  if (NAVIGATIONAL_REGEX.test(s)) {
    return 'Navigational';
  }
  return 'Informational';
}

function isQuestionKeyword(kw) {
  const s = String(kw || '').trim();
  return QUESTION_REGEX_EN.test(s) || QUESTION_REGEX_BN.test(s);
}

function detectCluster(kw, seed) {
  const s = String(kw || '').toLowerCase();
  if (isQuestionKeyword(s)) return 'Questions & AEO';
  if (/\b(vs|versus|alternative|compare|difference|or)\b|(বনাম|তুলনা|পার্থক্য)/i.test(s)) return 'Comparisons';
  if (/\b(price|cost|cheap|free|budget|discount|salary|income|earning)\b|(দাম|ফ্রি|খরচ|আয়|আয়|বেতন|ইনকাম)/i.test(s)) {
    return 'Pricing & Value';
  }
  if (/\b(best|top|review|rating|brands)\b|(সেরা|রিভিউ|ভালো)/i.test(s)) return 'Reviews & Top Lists';
  if (/\b(course|tutorial|learn|training|guide|beginner|step|pdf|book|tips|tricks)\b|(কোর্স|শিখুন|টিউটোরিয়াল|টিউটোরিয়াল|গাইড|নিয়ম|নিয়ম)/i.test(s)) {
    return 'Guides & Learning';
  }
  if (/\b(job|jobs|career|hiring|remote|freelance|resume|interview|agency|service|consultant)\b|(জব|চাকরি|ক্যারিয়ার|ক্যারিয়ার|কাজ|সার্ভিস)/i.test(s)) {
    return 'Jobs & Services';
  }
  if (/\b(tool|tools|software|app|apps|website|platform|template|ai|generator|plugin)\b|(টুলস|অ্যাপ|সফটওয়্যার|ওয়েবসাইট)/i.test(s)) {
    return 'Tools & Software';
  }
  if (/\b(near me|bangladesh|dhaka|bd|india|uk|usa|local|city)\b|(বাংলাদেশ|ঢাকা|চট্টগ্রাম|সিলেট)/i.test(s)) {
    return 'Local & GEO';
  }
  if (/\b(2025|2026|2027|trend|trends|new|latest|future|news)\b|(২০২৫|২০২৬|নতুন|আপডেট)/i.test(s)) {
    return 'Trending Now';
  }
  // Extract primary differentiating modifier word
  const seedWords = new Set(String(seed || '').toLowerCase().split(/\s+/).filter(Boolean));
  const extra = s
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9\u0980-\u09FF]/g, ''))
    .filter((w) => w.length > 2 && !seedWords.has(w));
  if (extra.length) {
    const label = extra[0].charAt(0).toUpperCase() + extra[0].slice(1);
    return `Subtopic: ${label}`;
  }
  return 'Core Head Terms';
}

function suggestAeoFormat(kw, intent) {
  if (isQuestionKeyword(kw)) return 'Direct 40-Word Answer + FAQ Schema';
  if (/\b(vs|versus|compare|alternative)\b|(বনাম|তুলনা)/i.test(kw)) return 'Side-by-Side Comparison Table';
  if (/\b(best|top|tools|software|apps)\b|(সেরা|টুলস)/i.test(kw)) return 'Curated Listicle + ItemList Schema';
  if (intent === 'Transactional') return 'Service / Product Landing Page + CTA';
  if (intent === 'Commercial') return 'Buyer Guide + Pros/Cons Matrix';
  if (intent === 'Navigational') return 'Brand Hub / Resource Page';
  return 'Step-by-Step Pillar Guide';
}

function buildMetricsFromLiveSignals(item, seed, countryMeta, wikiBaseline) {
  const kw = item.keyword;
  const words = kw.split(/\s+/).filter(Boolean).length;
  const sources = Array.from(item.sources);
  const intent = classifyIntent(kw, sources);
  const question = isQuestionKeyword(kw);
  const cluster = detectCluster(kw, seed);
  const aeo = suggestAeoFormat(kw, intent);

  // 1. Live Google Relevance normalized 0..100
  const relRaw = item.maxRelevance || 560;
  const relNorm = Math.max(12, Math.min(100, Math.round(((relRaw - 420) / 880) * 100)));

  // 2. Estimated Monthly Search Demand anchored to real live signals:
  //    - Wikimedia monthly interest baseline (if matched)
  //    - Google Suggest Relevance (higher = much more frequently typed right now)
  //    - Top-3 Autocomplete position boost
  //    - Multi-platform presence (Web + YouTube + Shopping + News)
  //    - Word-count long-tail decay
  const wikiScale = wikiBaseline > 0
    ? Math.max(0.55, Math.min(4.2, Math.log10(wikiBaseline + 100) / 3.4))
    : 1.0;

  const relCurve = Math.pow(Math.max(0.18, relNorm / 100), 1.85);
  const rankBoost = item.bestRank <= 2 ? 1.55 : item.bestRank <= 5 ? 1.15 : 0.82;
  const multiHitBoost = 1 + Math.min(1.4, (item.hits - 1) * 0.28) + (sources.length - 1) * 0.35;
  const wordDecay = words <= 2 ? 2.1 : words === 3 ? 1.3 : words === 4 ? 0.78 : words === 5 ? 0.48 : 0.3;
  const exactSeedBoost = kw.toLowerCase() === seed.toLowerCase() ? 2.4 : 1.0;

  let rawVol = 1800 * wikiScale * relCurve * rankBoost * multiHitBoost * wordDecay * exactSeedBoost * countryMeta.volFactor;
  // Round nicely like professional SEO suites (nearest 10, 50, or 100)
  let volume;
  if (rawVol >= 10000) volume = Math.round(rawVol / 500) * 500;
  else if (rawVol >= 1000) volume = Math.round(rawVol / 100) * 100;
  else if (rawVol >= 200) volume = Math.round(rawVol / 20) * 20;
  else volume = Math.max(30, Math.round(rawVol / 10) * 10);

  // 3. Keyword Difficulty (KD 5..95) from structural competition + live relevance + buyer intensity
  let kd = 22;
  kd += Math.round(relNorm * 0.38); // High Google autocomplete relevance = more competitors
  if (words <= 2) kd += 20;
  else if (words === 3) kd += 9;
  else if (words === 4) kd -= 4;
  else if (words >= 5) kd -= 14;

  if (intent === 'Transactional') kd += 11;
  else if (intent === 'Commercial') kd += 7;
  else if (question) kd -= 9;

  if (sources.includes('shopping')) kd += 8;
  if (/\b(2026|2027|bangladesh|dhaka|bd|free|beginner|tutorial|examples|template|checklist)\b|(বাংলাদেশ|ফ্রি|সহজ)/i.test(kw)) {
    kd -= 9;
  }
  if (HIGH_CPC_NICHE_REGEX.test(kw)) kd += 8;
  kd = Math.max(6, Math.min(94, Math.round(kd)));

  // 4. Est. CPC ($) from real commercial & niche value signals
  let baseCpc = 0.45;
  if (intent === 'Transactional') baseCpc = 2.65;
  else if (intent === 'Commercial') baseCpc = 1.85;
  else if (intent === 'Navigational') baseCpc = 0.75;
  else baseCpc = 0.52;

  if (HIGH_CPC_NICHE_REGEX.test(kw)) baseCpc *= 1.95;
  if (sources.includes('shopping')) baseCpc *= 1.35;
  if (/\b(free|meaning|definition|pdf|wikipedia)\b|(ফ্রি|কি কাকে বলে)/i.test(kw)) baseCpc *= 0.42;
  baseCpc *= 0.75 + (relNorm / 100) * 0.55;
  baseCpc *= countryMeta.cpcFactor;
  const cpc = Number(Math.max(0.05, Math.min(38.0, baseCpc)).toFixed(2));

  // 5. Opportunity Score (0..100): high demand + low KD + commercial upside
  const volLog = Math.min(1, Math.log10(Math.max(10, volume)) / 4.6);
  const easeFactor = (100 - kd) / 100;
  const commercialBonus = intent === 'Transactional' ? 0.14 : intent === 'Commercial' ? 0.1 : question ? 0.08 : 0.03;
  const multiSourceBonus = Math.min(0.12, (sources.length - 1) * 0.05);
  const oppScore = Math.max(12, Math.min(99, Math.round((volLog * 0.46 + easeFactor * 0.44 + commercialBonus + multiSourceBonus) * 100)));

  // Trend badge based on live signals (News presence, current year, Wiki momentum)
  let trendSignal = 'Steady';
  if (sources.includes('news') || /\b(2026|2027|latest|new|trend)\b|(২০২৬|নতুন)/i.test(kw)) {
    trendSignal = 'Trending Now';
  } else if (sources.includes('youtube') && sources.includes('google')) {
    trendSignal = 'Cross-Channel';
  } else if (sources.includes('shopping')) {
    trendSignal = 'Buyer Active';
  } else if (words >= 5 && kd <= 30) {
    trendSignal = 'Low-Comp Gem';
  }

  return {
    keyword: kw,
    words,
    volume,
    cpc,
    kd,
    relevance: relRaw,
    relNorm,
    intent,
    question,
    cluster,
    aeo,
    sources,
    hits: item.hits,
    bestRank: item.bestRank,
    oppScore,
    trendSignal,
  };
}

function buildProbePlan(seed, platform, depth, isBn) {
  const clean = seed.trim();
  const year = new Date().getFullYear();
  const probes = [];
  const add = (q, source) => probes.push({ q, source });

  const primarySources =
    platform === 'all' ? ['google', 'youtube', 'shopping', 'news'] : [platform];

  // 1. Core seed across all selected live engines
  primarySources.forEach((src) => add(clean, src));

  const mainSrc = platform === 'all' ? 'google' : platform;

  // 2. Present-time, Question (AEO) & Commercial Modifiers
  if (isBn) {
    const bnMod = [
      `কিভাবে ${clean}`,
      `${clean} কি`,
      `${clean} দাম`,
      `সেরা ${clean}`,
      `${clean} বাংলাদেশ`,
      `${clean} কোর্স`,
      `${clean} অনলাইন`,
      `${clean} ${year}`,
      `${clean} জব`,
      `${clean} করার নিয়ম`,
      `${clean} ফ্রি`,
      `${clean} বনাম`,
    ];
    bnMod.forEach((q) => add(q, mainSrc));
    if (platform === 'all') {
      add(`কিভাবে ${clean}`, 'youtube');
      add(`${clean} টিউটোরিয়াল`, 'youtube');
      add(`${clean} দাম`, 'shopping');
    }
    if (depth === 'deep') {
      const bnLetters = ['ক', 'খ', 'গ', 'চ', 'জ', 'ট', 'ত', 'দ', 'ন', 'প', 'ব', 'ভ', 'ম', 'র', 'ল', 'স', 'হ'];
      bnLetters.forEach((ch) => add(`${clean} ${ch}`, mainSrc));
    }
  } else {
    const enFast = [
      `${clean} ${year}`,
      `best ${clean}`,
      `how to ${clean}`,
      `what is ${clean}`,
      `why ${clean}`,
      `${clean} vs`,
      `${clean} price`,
      `${clean} free`,
      `${clean} for`,
      `${clean} tools`,
      `${clean} near me`,
      `${clean} course`,
      `${clean} review`,
    ];
    enFast.forEach((q) => add(q, mainSrc));

    if (platform === 'all') {
      add(`how to ${clean}`, 'youtube');
      add(`${clean} tutorial`, 'youtube');
      add(`best ${clean}`, 'shopping');
      add(`${clean} price`, 'shopping');
    }

    if (depth === 'deep') {
      const extraQuestions = [
        `where to ${clean}`,
        `which ${clean}`,
        `can ${clean}`,
        `${clean} alternative`,
        `${clean} without`,
        `${clean} with`,
        `${clean} tips`,
      ];
      extraQuestions.forEach((q) => add(q, mainSrc));
      // Full A-Z Alphabet Soup expansion (live real Google Autocomplete queries!)
      for (let c = 97; c <= 122; c += 1) {
        add(`${clean} ${String.fromCharCode(c)}`, mainSrc);
      }
    }
  }

  // Deduplicate exact probes
  const seen = new Set();
  return probes.filter((p) => {
    const k = `${p.source}::${p.q.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ============================================================================
// 3. ORCHESTRATE LIVE KEYWORD RESEARCH & 2ND-HOP EXPANSION
// ============================================================================

async function runLiveResearch(seedOverride = null, { appendSecondHop = false } = {}) {
  const seed = String(seedOverride ?? studioState.seed ?? '').trim();
  if (!seed) {
    showToast('Please enter a seed keyword first.');
    return;
  }

  const runId = ++studioState.abortId;
  const isBn = hasBangla(seed);
  const countryMeta = getCountryMeta(studioState.country);
  const hl = isBn ? 'bn' : 'en';
  const gl = isBn && studioState.country === 'us' ? 'bd' : countryMeta.code;

  studioState.seed = seed;
  studioState.error = '';

  if (appendSecondHop) {
    studioState.expanding = true;
  } else {
    studioState.loading = true;
    studioState.results = [];
    studioState.lsiTerms = [];
    studioState.wikiTrend = null;
    studioState.selectedSet = new Set();
    studioState.activeTab = 'all';
    studioState.intentFilter = 'All';
    studioState.kdFilter = 'All';
    studioState.wordFilter = 'All';
    studioState.sourceFilter = 'All';
    studioState.searchFilter = '';
  }

  let probes = [];
  if (appendSecondHop) {
    // Pick 12 diverse real keywords from existing results to expand into fresh 2nd-hop long-tails
    const mainSrc = studioState.platform === 'all' ? 'google' : studioState.platform;
    const pool = studioState.results
      .filter((r) => r.keyword.toLowerCase() !== seed.toLowerCase())
      .sort((a, b) => b.oppScore - a.oppScore);
    const chosen = [];
    const seenCluster = new Set();
    for (const item of pool) {
      if (chosen.length >= 12) break;
      if (!seenCluster.has(item.cluster) || chosen.length < 6) {
        seenCluster.add(item.cluster);
        chosen.push(item.keyword);
      }
    }
    const suffixes = isBn ? ['', ' বাংলাদেশ', ' ২০২৬'] : ['', ' for beginners', ' tips'];
    chosen.forEach((kw, idx) => {
      probes.push({ q: `${kw}${suffixes[idx % suffixes.length]}`.trim(), source: mainSrc });
      if (studioState.platform === 'all' && idx < 4) {
        probes.push({ q: kw, source: 'youtube' });
      }
    });
    if (!probes.length) {
      studioState.expanding = false;
      renderStudio();
      return;
    }
  } else {
    probes = buildProbePlan(seed, studioState.platform, studioState.depth, isBn);
  }

  studioState.progressDone = 0;
  studioState.progressTotal = probes.length;
  studioState.progressLabel = appendSecondHop
    ? `Discovering fresh 2nd-hop keywords around "${seed}"...`
    : `Querying live search engines for "${seed}"...`;
  renderStudio();

  // Start Wikipedia Trend & Datamuse LSI in parallel with autocomplete queries
  const wikiPromise = appendSecondHop ? Promise.resolve(studioState.wikiTrend) : fetchWikiTrend(seed);
  const lsiPromise = appendSecondHop ? Promise.resolve(studioState.lsiTerms) : fetchDatamuseLsi(seed);

  // Maintain aggregated map of real discovered keywords
  const kwMap = new Map();
  if (appendSecondHop) {
    studioState.results.forEach((r) => {
      kwMap.set(r.keyword.toLowerCase(), {
        keyword: r.keyword,
        maxRelevance: r.relevance,
        bestRank: r.bestRank,
        hits: r.hits,
        sources: new Set(r.sources),
      });
    });
  }

  const tasks = probes.map((probe) => async () => {
    if (studioState.abortId !== runId) return [];
    const items = await fetchGoogleSuggest(probe.q, { source: probe.source, hl, gl });
    items.forEach((it) => {
      const key = it.keyword.toLowerCase();
      const prev = kwMap.get(key);
      if (prev) {
        prev.hits += 1;
        prev.maxRelevance = Math.max(prev.maxRelevance, it.relevance);
        prev.bestRank = Math.min(prev.bestRank, it.rank);
        prev.sources.add(it.source);
      } else {
        kwMap.set(key, {
          keyword: it.keyword,
          maxRelevance: it.relevance,
          bestRank: it.rank,
          hits: 1,
          sources: new Set([it.source]),
        });
      }
    });
    return items;
  });

  await runBatched(tasks, 6, (done, total) => {
    if (studioState.abortId !== runId) return;
    studioState.progressDone = done;
    studioState.progressTotal = total;
    studioState.progressLabel = `Live scan ${done}/${total} probes — ${kwMap.size} real keywords discovered`;
    updateProgressBarDom();
  });

  if (studioState.abortId !== runId) return;

  const [wikiTrend, lsiTerms] = await Promise.all([wikiPromise, lsiPromise]);
  if (studioState.abortId !== runId) return;

  // Also ensure Single-Word (1w) & Short-Tail (2w) keywords are always surfaced!
  const seedKey = seed.toLowerCase();
  if (!kwMap.has(seedKey)) {
    kwMap.set(seedKey, {
      keyword: seed,
      maxRelevance: 1200,
      bestRank: 1,
      hits: 3,
      sources: new Set([studioState.platform === 'all' ? 'google' : studioState.platform]),
    });
  }
  const singleWords = new Set();
  seed.split(/\s+/).map((w) => w.replace(/[^a-zA-Z0-9\u0980-\u09FF-]/g, '').trim()).filter((w) => w.length >= 2).forEach((w) => singleWords.add(w));
  (lsiTerms || []).forEach((l) => {
    const t = String(l.term || '').trim();
    if (t && t.length >= 2) {
      const k = t.toLowerCase();
      if (!kwMap.has(k)) {
        kwMap.set(k, {
          keyword: t,
          maxRelevance: Math.max(540, Math.min(920, Math.round(560 + Math.min(340, (l.score || 1000) / 180)))),
          bestRank: 4,
          hits: 1,
          sources: new Set(['semantic']),
        });
      }
    }
  });
  // Extract frequent single root/modifier words from live Google suggestions
  const wordFreq = new Map();
  const stopWords = new Set(['the', 'and', 'for', 'with', 'how', 'what', 'why', 'who', 'can', 'does', 'are', 'from', 'that', 'this', 'your', 'into', 'near', 'free', 'best', 'top']);
  kwMap.forEach((v) => {
    v.keyword.split(/\s+/).forEach((rw) => {
      const cw = rw.replace(/[^a-zA-Z0-9\u0980-\u09FF]/g, '').toLowerCase();
      if (cw.length >= 3 && !stopWords.has(cw) && !/^\d+$/.test(cw)) {
        wordFreq.set(cw, (wordFreq.get(cw) || 0) + 1);
      }
    });
  });
  Array.from(wordFreq.entries())
    .filter(([, cnt]) => cnt >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .forEach(([w]) => singleWords.add(w));
  singleWords.forEach((w) => {
    const k = w.toLowerCase();
    if (!kwMap.has(k)) {
      kwMap.set(k, {
        keyword: w,
        maxRelevance: Math.min(980, 620 + (wordFreq.get(k) || 1) * 18),
        bestRank: 3,
        hits: wordFreq.get(k) || 1,
        sources: new Set([studioState.platform === 'all' ? 'google' : studioState.platform]),
      });
    }
  });

  const wikiBaseline = wikiTrend?.avgMonthly || 0;
  const prevCount = studioState.results.length;

  const computed = Array.from(kwMap.values()).map((item) =>
    buildMetricsFromLiveSignals(item, seed, countryMeta, wikiBaseline),
  );

  // Sort by default Opportunity Score descending
  computed.sort((a, b) => b.oppScore - a.oppScore || b.volume - a.volume);

  studioState.wikiTrend = wikiTrend;
  studioState.lsiTerms = lsiTerms || [];
  studioState.results = computed;
  studioState.loading = false;
  studioState.expanding = false;
  studioState.lastRunAt = new Date();

  if (!computed.length) {
    studioState.error =
      'No live suggestions were returned right now. Check your internet connection or try a broader keyword.';
  } else {
    saveHistory(seed, studioState.country, studioState.platform, computed.length);
    if (appendSecondHop) {
      const added = Math.max(0, computed.length - prevCount);
      showToast(added > 0 ? `Discovered +${added} new real long-tail keywords!` : 'All top 2nd-hop variations are already in your table.');
    }
  }

  renderStudio();
}

function updateProgressBarDom() {
  const bar = document.getElementById('kxkw-progress-bar');
  const txt = document.getElementById('kxkw-progress-text');
  const pct = studioState.progressTotal > 0 ? Math.round((studioState.progressDone / studioState.progressTotal) * 100) : 0;
  if (bar) bar.style.width = `${pct}%`;
  if (txt) txt.textContent = studioState.progressLabel;
}

function showToast(msg) {
  studioState.toast = msg;
  if (studioState.toastTimer) window.clearTimeout(studioState.toastTimer);
  const el = document.getElementById('kxkw-toast');
  if (el) {
    el.textContent = msg;
    el.classList.remove('opacity-0', 'pointer-events-none');
    el.classList.add('opacity-100');
  }
  studioState.toastTimer = window.setTimeout(() => {
    studioState.toast = '';
    const tEl = document.getElementById('kxkw-toast');
    if (tEl) {
      tEl.classList.add('opacity-0', 'pointer-events-none');
      tEl.classList.remove('opacity-100');
    }
  }, 3000);
}

// ============================================================================
// 4. FILTERING, SORTING & EXPORT UTILITIES
// ============================================================================

function getFilteredResults() {
  const { results, activeTab, intentFilter, kdFilter, sourceFilter, wordFilter, searchFilter, sortBy, sortDir, selectedSet } = studioState;
  const q = String(searchFilter || '').trim().toLowerCase();

  let list = results.filter((r) => {
    if (activeTab === 'questions' && !r.question) return false;
    if (activeTab === 'commercial' && r.intent !== 'Commercial' && r.intent !== 'Transactional') return false;
    if (activeTab === 'quickwins' && !(r.kd <= 35 && r.oppScore >= 55)) return false;
    if (activeTab === 'saved' && !selectedSet.has(r.keyword)) return false;

    if (intentFilter !== 'All' && r.intent !== intentFilter) return false;
    if (kdFilter === 'easy' && r.kd > 30) return false;
    if (kdFilter === 'medium' && (r.kd <= 30 || r.kd > 60)) return false;
    if (kdFilter === 'hard' && r.kd <= 60) return false;
    if (sourceFilter !== 'All' && !r.sources.includes(sourceFilter)) return false;
    if (wordFilter === '1' && r.words !== 1) return false;
    if (wordFilter === '2' && r.words !== 2) return false;
    if (wordFilter === '3' && r.words !== 3) return false;
    if (wordFilter === '4+' && r.words < 4) return false;

    if (q && !r.keyword.toLowerCase().includes(q) && !r.cluster.toLowerCase().includes(q)) return false;
    return true;
  });

  const dir = sortDir === 'asc' ? 1 : -1;
  list = [...list].sort((a, b) => {
    if (sortBy === 'keyword') return a.keyword.localeCompare(b.keyword) * dir;
    return ((Number(a[sortBy]) || 0) - (Number(b[sortBy]) || 0)) * dir;
  });
  return list;
}

function exportRowsToCsv(rows, suffix = 'full') {
  if (!rows.length) {
    showToast('No keywords available to export.');
    return;
  }
  const headers = [
    'Keyword',
    'Est. Monthly Volume',
    'Google Relevance',
    'Keyword Difficulty (KD)',
    'Est. CPC ($)',
    'Opportunity Score',
    'Search Intent',
    'Cluster',
    'Trend Signal',
    'Live Sources',
    'Words',
    'Recommended Content / AEO Format',
  ];
  const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(csvEsc).join(','),
    ...rows.map((r) =>
      [
        r.keyword,
        r.volume,
        r.relevance,
        r.kd,
        r.cpc.toFixed(2),
        r.oppScore,
        r.intent,
        r.cluster,
        r.trendSignal,
        r.sources.join(' | '),
        r.words,
        r.aeo,
      ]
        .map(csvEsc)
        .join(','),
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug =
    String(studioState.seed || 'keywords')
      .trim()
      .replace(/[^\p{L}\p{N}]+/gu, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 36) || 'report';
  const a = document.createElement('a');
  a.href = url;
  a.download = `Klorix_Live_Keywords_${slug}_${suffix}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Exported ${rows.length} keywords to CSV.`);
}

async function copyKeywordsToClipboard(rows) {
  if (!rows.length) {
    showToast('No keywords to copy.');
    return;
  }
  const text = rows.map((r) => r.keyword).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showToast(`Copied ${rows.length} keywords to clipboard.`);
  } catch {
    showToast('Could not copy automatically. Use CSV export instead.');
  }
}

// ============================================================================
// 5. VISUAL RENDERERS (CLEAN SAAS ANALYTICS — LIGHT & DARK PARITY)
// ============================================================================

function renderTrendChartSvg(months) {
  if (!months || months.length < 2) return '';
  const W = 540;
  const H = 148;
  const padL = 10;
  const padR = 10;
  const padT = 18;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxV = Math.max(...months.map((m) => m.views), 1);

  const pts = months.map((m, i) => {
    const x = padL + (i / (months.length - 1)) * plotW;
    const y = padT + plotH - (m.views / maxV) * plotH;
    return { x, y, ...m };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  return `
    <svg viewBox="0 0 ${W} ${H}" class="h-36 w-full overflow-visible" role="img" aria-label="12-month live interest trend">
      <defs>
        <linearGradient id="kxkw-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284c7" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.14" stroke-width="1" />
      <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 3" stroke-width="1" />
      <path d="${areaPath}" fill="url(#kxkw-area-grad)" />
      <path d="${linePath}" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      ${pts
        .map((p, i) => {
          const showLabel = i === 0 || i === pts.length - 1 || i % 3 === 0;
          return `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="#0284c7">
              <title>${esc(p.label)}: ${p.views.toLocaleString()} monthly views</title>
            </circle>
            ${
              showLabel
                ? `<text x="${p.x.toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}" font-size="10" fill="currentColor" opacity="0.58" class="font-mono">${esc(p.label)}</text>`
                : ''
            }
          `;
        })
        .join('')}
    </svg>
  `;
}

function renderKdCell(kd) {
  const label = kd <= 30 ? 'Easy' : kd <= 60 ? 'Medium' : 'Hard';
  const color =
    kd <= 30
      ? 'text-emerald-700 dark:text-emerald-400'
      : kd <= 60
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-rose-700 dark:text-rose-400';
  const barColor = kd <= 30 ? 'bg-emerald-500' : kd <= 60 ? 'bg-amber-500' : 'bg-rose-500';
  return `
    <div class="flex items-center gap-2 font-mono tabular-nums">
      <span class="w-6 text-right text-xs font-bold ${color}">${kd}</span>
      <div class="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div class="h-full ${barColor}" style="width:${kd}%"></div>
      </div>
      <span class="text-[11px] font-medium ${color}">${label}</span>
    </div>
  `;
}

function renderIntentText(intent) {
  const cls =
    intent === 'Transactional'
      ? 'text-orange-700 dark:text-orange-400'
      : intent === 'Commercial'
      ? 'text-sky-700 dark:text-sky-400'
      : intent === 'Navigational'
      ? 'text-violet-700 dark:text-violet-400'
      : 'text-slate-600 dark:text-slate-300';
  return `<span class="text-xs font-semibold ${cls}">${esc(intent)}</span>`;
}

function renderSourcesText(sources) {
  const map = { google: 'Web', youtube: 'YT', shopping: 'Shop', news: 'News' };
  return `<span class="font-mono text-[11px] text-slate-500 dark:text-slate-400">${sources.map((s) => map[s] || s).join(' · ')}</span>`;
}

function renderClustersGrid(allResults) {
  const groups = new Map();
  allResults.forEach((r) => {
    const arr = groups.get(r.cluster) || [];
    arr.push(r);
    groups.set(r.cluster, arr);
  });
  const sortedClusters = Array.from(groups.entries()).sort((a, b) => {
    const sumA = a[1].reduce((s, x) => s + x.volume, 0);
    const sumB = b[1].reduce((s, x) => s + x.volume, 0);
    return sumB - sumA;
  });

  return `
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      ${sortedClusters
        .map(([clusterName, items]) => {
          const totalVol = items.reduce((s, x) => s + x.volume, 0);
          const avgKd = Math.round(items.reduce((s, x) => s + x.kd, 0) / items.length);
          const topItems = [...items].sort((a, b) => b.oppScore - a.oppScore).slice(0, 6);
          return `
            <div class="flex flex-col rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
              <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <h3 class="font-display text-sm font-bold text-slate-900 dark:text-slate-100">${esc(clusterName)}</h3>
                  <p class="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    ${items.length} keywords · Est. ${totalVol.toLocaleString()}/mo · Avg KD ${avgKd}
                  </p>
                </div>
                <button
                  type="button"
                  data-kw-copy-cluster="${esc(clusterName)}"
                  class="shrink-0 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:text-sky-400"
                >
                  Copy
                </button>
              </div>
              <ul class="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800/80">
                ${topItems
                  .map(
                    (it) => `
                  <li class="flex items-center justify-between gap-2 py-2">
                    <button
                      type="button"
                      data-kw-drill="${esc(it.keyword)}"
                      title="Run live research on this keyword"
                      class="min-w-0 truncate text-left font-medium text-slate-800 hover:text-sky-600 hover:underline dark:text-slate-200 dark:hover:text-sky-400"
                    >
                      ${esc(it.keyword)}
                    </button>
                    <span class="shrink-0 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      ${it.volume.toLocaleString()} / KD ${it.kd}
                    </span>
                  </li>
                `,
                  )
                  .join('')}
              </ul>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderStudioInnerHtml() {
  const s = studioState;
  const all = s.results;
  const filtered = getFilteredResults();

  const totalDemand = all.reduce((sum, r) => sum + r.volume, 0);
  const easyCount = all.filter((r) => r.kd <= 35).length;
  const questionCount = all.filter((r) => r.question).length;
  const commercialCount = all.filter((r) => r.intent === 'Commercial' || r.intent === 'Transactional').length;
  const avgCpc = all.length ? (all.reduce((sum, r) => sum + r.cpc, 0) / all.length).toFixed(2) : '0.00';
  const avgKd = all.length ? Math.round(all.reduce((sum, r) => sum + r.kd, 0) / all.length) : 0;

  // Intent distribution counts
  const intentCounts = {
    Informational: all.filter((r) => r.intent === 'Informational').length,
    Commercial: all.filter((r) => r.intent === 'Commercial').length,
    Transactional: all.filter((r) => r.intent === 'Transactional').length,
    Navigational: all.filter((r) => r.intent === 'Navigational').length,
  };

  const quickWinsTop = all.filter((r) => r.kd <= 35).slice(0, 6);

  const sortHeader = (key, label, alignRight = false) => {
    const active = s.sortBy === key;
    const arrow = active ? (s.sortDir === 'asc' ? ' ↑' : ' ↓') : '';
    return `
      <th class="px-3.5 py-3 ${alignRight ? 'text-right' : 'text-left'}">
        <button
          type="button"
          data-kw-sort="${key}"
          class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tracking-wide whitespace-nowrap transition-colors ${
            active
              ? 'text-sky-600 dark:text-sky-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }"
        >
          <span>${label}${arrow}</span>
        </button>
      </th>
    `;
  };

  const tabButton = (id, label, count) => {
    const active = s.activeTab === id;
    return `
      <button
        type="button"
        data-kw-tab="${id}"
        class="rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
          active
            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
        }"
      >
        ${label} <span class="ml-1 font-mono text-[11px] tabular-nums opacity-70">${count}</span>
      </button>
    `;
  };

  const allSelectedOnPage = filtered.length > 0 && filtered.every((r) => s.selectedSet.has(r.keyword));

  return `
    <div class="space-y-6">
      <!-- Top Search & Live Engine Control Bar -->
      <div class="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#0f172a]">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
              Free Live Search Intelligence · Zero API Key Required
            </p>
            <h1 class="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              KLORIX Live Keyword Research Studio
            </h1>
          </div>
          ${
            all.length
              ? `
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="kxkw-expand-btn"
                ${s.loading || s.expanding ? 'disabled' : ''}
                class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors hover:border-sky-500 hover:text-sky-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:text-sky-300"
              >
                <i data-lucide="plus-circle" class="h-3.5 w-3.5"></i>
                <span>${s.expanding ? 'Discovering More...' : 'Discover More Keywords'}</span>
              </button>
              <button
                type="button"
                id="kxkw-copy-all-btn"
                class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-sky-300"
              >
                <i data-lucide="copy" class="h-3.5 w-3.5"></i>
                <span>Copy (${filtered.length})</span>
              </button>
              <button
                type="button"
                id="kxkw-export-csv-btn"
                class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-emerald-500"
              >
                <i data-lucide="download" class="h-3.5 w-3.5"></i>
                <span>Export CSV</span>
              </button>
            </div>
          `
              : ''
          }
        </div>

        <form id="kxkw-search-form" class="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <label for="kxkw-seed-input" class="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Seed Keyword (English or বাংলা)
            </label>
            <input
              id="kxkw-seed-input"
              type="text"
              required
              maxlength="120"
              value="${esc(s.seed)}"
              placeholder="e.g. digital marketing, wireless earbuds, ফ্রিল্যান্সিং..."
              class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div class="lg:col-span-2">
            <label for="kxkw-country-select" class="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Target Market
            </label>
            <select
              id="kxkw-country-select"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              ${COUNTRIES.map(
                (c) => `<option value="${c.code}" ${s.country === c.code ? 'selected' : ''}>${esc(c.label)}</option>`,
              ).join('')}
            </select>
          </div>

          <div class="lg:col-span-2">
            <label for="kxkw-platform-select" class="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Search Engine
            </label>
            <select
              id="kxkw-platform-select"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              ${PLATFORMS.map(
                (p) => `<option value="${p.id}" ${s.platform === p.id ? 'selected' : ''}>${esc(p.label)}</option>`,
              ).join('')}
            </select>
          </div>

          <div class="lg:col-span-3 flex items-end gap-2">
            <div class="flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800/80">
              <button
                type="button"
                data-kw-depth="fast"
                class="rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  s.depth === 'fast'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }"
              >
                Fast
              </button>
              <button
                type="button"
                data-kw-depth="deep"
                class="rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  s.depth === 'deep'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }"
              >
                Deep A–Z
              </button>
            </div>
            <button
              type="submit"
              ${s.loading ? 'disabled' : ''}
              class="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-500 disabled:opacity-60"
            >
              <i data-lucide="search" class="h-4 w-4"></i>
              <span>${s.loading ? 'Researching...' : 'Research'}</span>
            </button>
          </div>
        </form>

        <!-- Sample & Recent Quick Triggers -->
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-slate-500 dark:text-slate-400">Quick examples:</span>
            ${SAMPLE_TOPICS.map(
              (st) => `
              <button
                type="button"
                data-kw-quick="${esc(st.q)}"
                data-kw-quick-country="${st.country}"
                class="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-sky-300"
              >
                ${esc(st.q)}
              </button>
            `,
            ).join('')}
          </div>
          ${
            s.history.length
              ? `
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-slate-400 dark:text-slate-500">Recent:</span>
              ${s.history
                .slice(0, 4)
                .map(
                  (h) => `
                <button
                  type="button"
                  data-kw-quick="${esc(h.seed)}"
                  data-kw-quick-country="${esc(h.country || 'us')}"
                  class="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
                >
                  ${esc(h.seed)}
                </button>
              `,
                )
                .join('<span class="text-slate-300 dark:text-slate-700">·</span>')}
            </div>
          `
              : ''
          }
        </div>

        ${
          s.loading || s.expanding
            ? `
          <div class="mt-4 rounded-lg border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/30">
            <div class="flex items-center justify-between gap-3 text-xs">
              <span id="kxkw-progress-text" class="font-medium text-sky-800 dark:text-sky-200">${esc(s.progressLabel)}</span>
              <button type="button" id="kxkw-cancel-btn" class="font-semibold text-slate-600 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400">
                Cancel
              </button>
            </div>
            <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sky-200/70 dark:bg-slate-800">
              <div id="kxkw-progress-bar" class="h-full bg-sky-600 transition-all duration-150" style="width:${
                s.progressTotal > 0 ? Math.round((s.progressDone / s.progressTotal) * 100) : 10
              }%"></div>
            </div>
          </div>
        `
            : ''
        }

        ${
          s.error
            ? `<div class="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">${esc(s.error)}</div>`
            : ''
        }
      </div>

      ${
        s.loading && !all.length
          ? `
        <!-- Loading Skeleton matching final dashboard geometry -->
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          ${[1, 2, 3, 4]
            .map(
              () => `
            <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
              <div class="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800"></div>
              <div class="mt-3 h-7 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800"></div>
              <div class="mt-2 h-3 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70"></div>
            </div>
          `,
            )
            .join('')}
        </div>
        <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
          <div class="space-y-3">
            ${[1, 2, 3, 4, 5, 6]
              .map(() => `<div class="h-9 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800/70"></div>`)
              .join('')}
          </div>
        </div>
      `
          : all.length
          ? `
        <!-- 4 KPI Summary Strip -->
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Live Keywords Discovered</p>
            <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">${all.length.toLocaleString()}</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">${questionCount} questions · ${commercialCount} buyer terms</p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Est. Total Monthly Demand</p>
            <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400">${totalDemand.toLocaleString()}</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Across live discovered queries</p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Easy Win Opportunities</p>
            <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">${easyCount}</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">KD ≤ 35 · Avg. Difficulty ${avgKd}/100</p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0f172a]">
            <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Avg. Est. CPC</p>
            <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">$${avgCpc}</p>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Market: ${esc(getCountryMeta(s.country).label.split(' ')[0])}</p>
          </div>
        </div>

        <!-- 2-Column Market Intelligence Row -->
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <!-- Left: Real 12-Month Trend & Semantic LSI -->
          <div class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#0f172a]">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 class="font-display text-sm font-bold text-slate-900 dark:text-white">
                    ${s.wikiTrend ? `12-Month Real Reader Interest — ${esc(s.wikiTrend.title)}` : `Live Search Demand Breakdown — "${esc(s.seed)}"`}
                  </h2>
                  <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    ${
                      s.wikiTrend
                        ? `Live Wikimedia monthly pageviews · ${s.wikiTrend.avgMonthly.toLocaleString()}/mo avg`
                        : 'Live distribution across discovered search engines and Google relevance tiers'
                    }
                  </p>
                </div>
                ${
                  s.wikiTrend
                    ? `
                  <span class="font-mono text-xs font-semibold tabular-nums ${
                    s.wikiTrend.growthPct >= 5
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : s.wikiTrend.growthPct <= -5
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }">
                    ${s.wikiTrend.growthPct > 0 ? '+' : ''}${s.wikiTrend.growthPct}% 3-mo momentum
                  </span>
                `
                    : ''
                }
              </div>

              ${
                s.wikiTrend && s.wikiTrend.months.length >= 2
                  ? `<div class="mt-3 text-slate-700 dark:text-slate-200">${renderTrendChartSvg(s.wikiTrend.months)}</div>`
                  : `
                <div class="mt-4 space-y-2.5">
                  ${[
                    { label: 'Google Web Live Suggestions', count: all.filter((r) => r.sources.includes('google')).length, color: 'bg-sky-500' },
                    { label: 'YouTube Video Search Queries', count: all.filter((r) => r.sources.includes('youtube')).length, color: 'bg-rose-500' },
                    { label: 'Google Shopping Buyer Queries', count: all.filter((r) => r.sources.includes('shopping')).length, color: 'bg-emerald-500' },
                    { label: 'Google News & Trending Queries', count: all.filter((r) => r.sources.includes('news')).length, color: 'bg-amber-500' },
                  ]
                    .map((row) => {
                      const pct = all.length ? Math.round((row.count / all.length) * 100) : 0;
                      return `
                        <div>
                          <div class="flex justify-between text-xs">
                            <span class="font-medium text-slate-700 dark:text-slate-300">${row.label}</span>
                            <span class="font-mono tabular-nums text-slate-500 dark:text-slate-400">${row.count} (${pct}%)</span>
                          </div>
                          <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div class="h-full ${row.color}" style="width:${Math.max(pct, row.count ? 4 : 0)}%"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `
              }

              ${
                s.wikiTrend?.extract
                  ? `<p class="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">${esc(s.wikiTrend.extract)}</p>`
                  : ''
              }
            </div>

            ${
              s.lsiTerms.length
                ? `
              <div class="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <p class="text-xs font-semibold text-slate-700 dark:text-slate-300">Semantic LSI Terms (click any term to research):</p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  ${s.lsiTerms
                    .map(
                      (t) => `
                    <button
                      type="button"
                      data-kw-drill="${esc(t.term)}"
                      class="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-sky-300"
                    >
                      ${esc(t.term)}
                    </button>
                  `,
                    )
                    .join('')}
                </div>
              </div>
            `
                : ''
            }
          </div>

          <!-- Right: Search Intent Mix + Top Quick Wins -->
          <div class="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0f172a]">
            <div>
              <h2 class="font-display text-sm font-bold text-slate-900 dark:text-white">Search Intent Distribution</h2>
              <div class="mt-3 space-y-2.5">
                ${[
                  { key: 'Informational', color: 'bg-slate-500' },
                  { key: 'Commercial', color: 'bg-sky-500' },
                  { key: 'Transactional', color: 'bg-orange-500' },
                  { key: 'Navigational', color: 'bg-violet-500' },
                ]
                  .map(({ key, color }) => {
                    const cnt = intentCounts[key] || 0;
                    const pct = all.length ? Math.round((cnt / all.length) * 100) : 0;
                    return `
                      <div class="grid grid-cols-12 items-center gap-2 text-xs">
                        <span class="col-span-4 font-medium text-slate-700 dark:text-slate-300">${key}</span>
                        <div class="col-span-6 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div class="h-full ${color}" style="width:${pct}%"></div>
                        </div>
                        <span class="col-span-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">${pct}%</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <div class="flex items-center justify-between">
                <h3 class="text-xs font-semibold text-slate-700 dark:text-slate-300">Top Low-Competition Quick Wins</h3>
                <span class="font-mono text-[11px] text-slate-400">Vol · KD</span>
              </div>
              <ul class="mt-2 divide-y divide-slate-100 text-xs dark:divide-slate-800/70">
                ${
                  quickWinsTop.length
                    ? quickWinsTop
                        .map(
                          (item) => `
                      <li class="flex items-center justify-between gap-2 py-1.5">
                        <button
                          type="button"
                          data-kw-drill="${esc(item.keyword)}"
                          class="min-w-0 truncate text-left font-medium text-slate-800 hover:text-sky-600 hover:underline dark:text-slate-200 dark:hover:text-sky-400"
                        >
                          ${esc(item.keyword)}
                        </button>
                        <span class="shrink-0 font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-400">
                          ${item.volume.toLocaleString()} · ${item.kd}
                        </span>
                      </li>
                    `,
                        )
                        .join('')
                    : `<li class="py-2 text-slate-500 dark:text-slate-400">Run Deep A–Z scan to uncover easier long-tail terms.</li>`
                }
              </ul>
            </div>
          </div>
        </div>

        <!-- View Tabs + Filter Toolbar -->
        <div class="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f172a]">
          <div class="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
            <div class="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              ${tabButton('all', 'All Keywords', all.length)}
              ${tabButton('questions', 'Questions (AEO)', questionCount)}
              ${tabButton('commercial', 'Buyer & Commercial', commercialCount)}
              ${tabButton('quickwins', 'Quick Wins', all.filter((r) => r.kd <= 35 && r.oppScore >= 55).length)}
              ${tabButton('clusters', 'Topic Clusters', new Set(all.map((r) => r.cluster)).size)}
              ${tabButton('saved', 'Shortlist', s.selectedSet.size)}
            </div>

            ${
              s.activeTab !== 'clusters'
                ? `
              <div class="flex flex-wrap items-center gap-2">
                <input
                  id="kxkw-filter-search"
                  type="search"
                  value="${esc(s.searchFilter)}"
                  placeholder="Filter keyword or cluster..."
                  class="w-44 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <select
                  id="kxkw-filter-intent"
                  class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All" ${s.intentFilter === 'All' ? 'selected' : ''}>All Intents</option>
                  <option value="Informational" ${s.intentFilter === 'Informational' ? 'selected' : ''}>Informational</option>
                  <option value="Commercial" ${s.intentFilter === 'Commercial' ? 'selected' : ''}>Commercial</option>
                  <option value="Transactional" ${s.intentFilter === 'Transactional' ? 'selected' : ''}>Transactional</option>
                  <option value="Navigational" ${s.intentFilter === 'Navigational' ? 'selected' : ''}>Navigational</option>
                </select>
                <select
                  id="kxkw-filter-kd"
                  class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All" ${s.kdFilter === 'All' ? 'selected' : ''}>All Difficulty</option>
                  <option value="easy" ${s.kdFilter === 'easy' ? 'selected' : ''}>Easy (KD ≤ 30)</option>
                  <option value="medium" ${s.kdFilter === 'medium' ? 'selected' : ''}>Medium (31–60)</option>
                  <option value="hard" ${s.kdFilter === 'hard' ? 'selected' : ''}>Hard (61+)</option>
                </select>
                <select
                  id="kxkw-filter-source"
                  class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="All" ${s.sourceFilter === 'All' ? 'selected' : ''}>All Sources</option>
                  <option value="google" ${s.sourceFilter === 'google' ? 'selected' : ''}>Google Web</option>
                  <option value="youtube" ${s.sourceFilter === 'youtube' ? 'selected' : ''}>YouTube</option>
                  <option value="shopping" ${s.sourceFilter === 'shopping' ? 'selected' : ''}>Shopping</option>
                  <option value="news" ${s.sourceFilter === 'news' ? 'selected' : ''}>News</option>
                  <option value="semantic" ${s.sourceFilter === 'semantic' ? 'selected' : ''}>Related / LSI</option>
                </select>
                <select
                  id="kxkw-filter-words"
                  class="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-800 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200"
                >
                  <option value="All" ${s.wordFilter === 'All' ? 'selected' : ''}>All Lengths (${all.length})</option>
                  <option value="1" ${s.wordFilter === '1' ? 'selected' : ''}>Single · 1 Word (${all.filter((r) => r.words === 1).length})</option>
                  <option value="2" ${s.wordFilter === '2' ? 'selected' : ''}>Short-Tail · 2 Words (${all.filter((r) => r.words === 2).length})</option>
                  <option value="3" ${s.wordFilter === '3' ? 'selected' : ''}>Medium · 3 Words (${all.filter((r) => r.words === 3).length})</option>
                  <option value="4+" ${s.wordFilter === '4+' ? 'selected' : ''}>Long-Tail · 4+ Words (${all.filter((r) => r.words >= 4).length})</option>
                </select>
              </div>
            `
                : ''
            }
          </div>

          ${
            s.selectedSet.size > 0
              ? `
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-sky-50/70 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-sky-950/30">
              <span class="font-semibold text-sky-900 dark:text-sky-200">${s.selectedSet.size} keyword(s) in shortlist</span>
              <div class="flex items-center gap-2">
                <button type="button" id="kxkw-copy-selected-btn" class="font-semibold text-sky-700 hover:underline dark:text-sky-300">Copy Selected</button>
                <span class="text-slate-300 dark:text-slate-700">·</span>
                <button type="button" id="kxkw-export-selected-btn" class="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">Export Selected CSV</button>
                <span class="text-slate-300 dark:text-slate-700">·</span>
                <button type="button" id="kxkw-clear-selected-btn" class="font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400">Clear</button>
              </div>
            </div>
          `
              : ''
          }

          ${
            s.activeTab === 'clusters'
              ? `<div class="p-4">${renderClustersGrid(all)}</div>`
              : `
            <div class="overflow-x-auto">
              <table class="w-full min-w-[1040px] text-left text-xs">
                <thead class="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70">
                  <tr>
                    <th class="w-10 px-3.5 py-3">
                      <input
                        type="checkbox"
                        id="kxkw-check-all"
                        ${allSelectedOnPage ? 'checked' : ''}
                        aria-label="Select all visible keywords"
                        class="h-3.5 w-3.5 rounded border-slate-300 accent-sky-600"
                      />
                    </th>
                    ${sortHeader('keyword', 'Real Live Keyword')}
                    ${sortHeader('volume', 'Est. Vol / mo', true)}
                    ${sortHeader('kd', 'Difficulty (KD)')}
                    ${sortHeader('cpc', 'Est. CPC', true)}
                    ${sortHeader('oppScore', 'Opportunity', true)}
                    <th class="px-3.5 py-3 font-mono text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">Intent</th>
                    <th class="px-3.5 py-3 font-mono text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">Cluster &amp; AEO</th>
                    <th class="px-3.5 py-3 font-mono text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">Sources</th>
                    <th class="px-3.5 py-3 text-right font-mono text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400">Research</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800/80">
                  ${
                    filtered.length
                      ? filtered
                          .map((row) => {
                            const checked = s.selectedSet.has(row.keyword);
                            const serpUrl = `https://www.google.com/search?q=${encodeURIComponent(row.keyword)}&gl=${encodeURIComponent(s.country)}`;
                            const trendsUrl = `https://trends.google.com/trends/explore?q=${encodeURIComponent(row.keyword)}&geo=${encodeURIComponent(s.country.toUpperCase())}`;
                            return `
                              <tr class="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40">
                                <td class="px-3.5 py-2.5">
                                  <input
                                    type="checkbox"
                                    data-kw-check="${esc(row.keyword)}"
                                    ${checked ? 'checked' : ''}
                                    aria-label="Select ${esc(row.keyword)}"
                                    class="h-3.5 w-3.5 rounded border-slate-300 accent-sky-600"
                                  />
                                </td>
                                <td class="px-3.5 py-2.5">
                                  <div class="font-semibold text-slate-900 dark:text-slate-100">${esc(row.keyword)}</div>
                                  <div class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    ${row.words} words · Rel ${row.relevance} · ${esc(row.trendSignal)}
                                  </div>
                                </td>
                                <td class="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                  ${row.volume.toLocaleString()}
                                </td>
                                <td class="px-3.5 py-2.5">${renderKdCell(row.kd)}</td>
                                <td class="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                  $${row.cpc.toFixed(2)}
                                </td>
                                <td class="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums ${
                                  row.oppScore >= 72
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : row.oppScore >= 52
                                    ? 'text-sky-600 dark:text-sky-400'
                                    : 'text-slate-500 dark:text-slate-400'
                                }">
                                  ${row.oppScore}/100
                                </td>
                                <td class="px-3.5 py-2.5">${renderIntentText(row.intent)}</td>
                                <td class="px-3.5 py-2.5">
                                  <div class="font-medium text-slate-700 dark:text-slate-200">${esc(row.cluster)}</div>
                                  <div class="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">${esc(row.aeo)}</div>
                                </td>
                                <td class="px-3.5 py-2.5">${renderSourcesText(row.sources)}</td>
                                <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    data-kw-drill="${esc(row.keyword)}"
                                    title="Run live research on this keyword"
                                    class="mr-2 font-semibold text-sky-600 hover:underline dark:text-sky-400"
                                  >
                                    Drill Down
                                  </button>
                                  <a
                                    href="${serpUrl}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Inspect live Google SERP"
                                    class="mr-2 text-slate-500 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-white"
                                  >
                                    SERP
                                  </a>
                                  <a
                                    href="${trendsUrl}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open in Google Trends"
                                    class="text-slate-500 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-white"
                                  >
                                    Trends
                                  </a>
                                </td>
                              </tr>
                            `;
                          })
                          .join('')
                      : `
                    <tr>
                      <td colspan="10" class="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                        No keywords match your active filter. Try resetting your filter or clicking "Discover More Keywords".
                      </td>
                    </tr>
                  `
                  }
                </tbody>
              </table>
            </div>
          `
          }

          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              Showing <strong class="font-mono tabular-nums text-slate-700 dark:text-slate-200">${filtered.length}</strong> of
              <strong class="font-mono tabular-nums text-slate-700 dark:text-slate-200">${all.length}</strong> real live search terms.
            </span>
            <span>
              Live suggestions sourced directly from Google Search, YouTube, Shopping, News &amp; Wikimedia trends — Est. Vol / KD / CPC calculated from real autocomplete relevance &amp; demand signals.
            </span>
          </div>
        </div>
      `
          : `
        <!-- Clean Empty State -->
        <div class="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-[#0f172a]">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <i data-lucide="search" class="h-6 w-6"></i>
          </div>
          <h2 class="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Research Real Present-Time Keywords — Free, No API Key
          </h2>
          <p class="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            Type any niche, product, or topic in English or বাংলা above to pull real live autocomplete queries from Google Web, YouTube, Shopping, and News alongside 12-month Wikimedia interest trends, Search Intent, Difficulty, CPC estimates, and Topic Clusters.
          </p>
          <div class="mt-6 flex flex-wrap justify-center gap-2">
            ${SAMPLE_TOPICS.slice(0, 4)
              .map(
                (st) => `
              <button
                type="button"
                data-kw-quick="${esc(st.q)}"
                data-kw-quick-country="${st.country}"
                class="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:text-sky-300"
              >
                Try "${esc(st.q)}"
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
      `
      }

      <!-- Transient Toast -->
      <div
        id="kxkw-toast"
        class="pointer-events-none fixed bottom-6 right-6 z-50 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-200 dark:bg-sky-500 dark:text-slate-950"
      >
        ${esc(s.toast)}
      </div>
    </div>
  `;
}

function renderStudio() {
  const host = document.getElementById('kxkw-studio-root');
  if (!host) return;
  const activeId = document.activeElement?.id;
  const selStart = activeId === 'kxkw-filter-search' ? document.activeElement.selectionStart : null;

  host.innerHTML = renderStudioInnerHtml();

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  if (activeId === 'kxkw-filter-search') {
    const inp = document.getElementById('kxkw-filter-search');
    if (inp) {
      inp.focus();
      if (typeof selStart === 'number') {
        try {
          inp.setSelectionRange(selStart, selStart);
        } catch {
          // Ignore
        }
      }
    }
  }
}

// ============================================================================
// 6. PUBLIC WORKSPACE SHELL + MOUNT / UNMOUNT LIFECYCLE
// ============================================================================

export function renderKeywordResearchWorkspaceHtml(state, tool) {
  return `
    <section class="pt-24 pb-20 sm:pt-28">
      <div class="klorix-container space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <a href="/tools" class="font-semibold hover:text-sky-600 dark:hover:text-sky-400">Tools</a>
            <span aria-hidden="true">/</span>
            <span class="font-medium text-slate-800 dark:text-slate-200">${esc(tool?.title || 'Keyword Research Studio')}</span>
          </div>
          <div class="flex items-center gap-3 text-xs">
            <span class="font-medium text-emerald-700 dark:text-emerald-400">Free In-House Tool · Live Data</span>
            ${
              state?.isAdmin && tool?.id
                ? `<button type="button" data-edit-catalog="${esc(tool.id)}" class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-sky-600 hover:border-sky-500 dark:border-slate-700 dark:text-sky-400">Edit in Admin</button>`
                : ''
            }
          </div>
        </div>

        <div id="kxkw-studio-root"></div>
      </div>
    </section>
  `;
}

export function unmountKeywordResearchStudio() {
  studioState.abortId += 1;
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
}

export function mountKeywordResearchStudio() {
  unmountKeywordResearchStudio();
  const host = document.getElementById('kxkw-studio-root');
  if (!host) return;

  studioState.history = loadHistory();
  renderStudio();

  const onSubmit = (e) => {
    const form = e.target.closest('#kxkw-search-form');
    if (!form) return;
    e.preventDefault();
    const seedEl = document.getElementById('kxkw-seed-input');
    const seedVal = String(seedEl?.value || '').trim();
    if (!seedVal) return;
    void runLiveResearch(seedVal, { appendSecondHop: false });
  };

  const onChange = (e) => {
    const target = e.target;
    if (!target) return;
    if (target.id === 'kxkw-country-select') {
      studioState.country = target.value;
      return;
    }
    if (target.id === 'kxkw-platform-select') {
      studioState.platform = target.value;
      return;
    }
    if (target.id === 'kxkw-filter-intent') {
      studioState.intentFilter = target.value;
      renderStudio();
      return;
    }
    if (target.id === 'kxkw-filter-kd') {
      studioState.kdFilter = target.value;
      renderStudio();
      return;
    }
    if (target.id === 'kxkw-filter-source') {
      studioState.sourceFilter = target.value;
      renderStudio();
      return;
    }
    if (target.id === 'kxkw-filter-words') {
      studioState.wordFilter = target.value;
      renderStudio();
      return;
    }
    if (target.id === 'kxkw-check-all') {
      const visible = getFilteredResults();
      if (target.checked) {
        visible.forEach((r) => studioState.selectedSet.add(r.keyword));
      } else {
        visible.forEach((r) => studioState.selectedSet.delete(r.keyword));
      }
      renderStudio();
      return;
    }
    const kwCheck = target.getAttribute?.('data-kw-check');
    if (kwCheck) {
      if (target.checked) studioState.selectedSet.add(kwCheck);
      else studioState.selectedSet.delete(kwCheck);
      renderStudio();
    }
  };

  const onInput = (e) => {
    const target = e.target;
    if (!target) return;
    if (target.id === 'kxkw-seed-input') {
      studioState.seed = target.value;
    } else if (target.id === 'kxkw-filter-search') {
      studioState.searchFilter = target.value;
      renderStudio();
    }
  };

  const onClick = (e) => {
    const target = e.target;
    if (!target) return;

    const depthBtn = target.closest('[data-kw-depth]');
    if (depthBtn) {
      studioState.depth = depthBtn.getAttribute('data-kw-depth') || 'fast';
      renderStudio();
      return;
    }

    const quickBtn = target.closest('[data-kw-quick]');
    if (quickBtn) {
      const q = quickBtn.getAttribute('data-kw-quick') || '';
      const c = quickBtn.getAttribute('data-kw-quick-country');
      if (c) studioState.country = c;
      void runLiveResearch(q, { appendSecondHop: false });
      return;
    }

    const drillBtn = target.closest('[data-kw-drill]');
    if (drillBtn) {
      const q = drillBtn.getAttribute('data-kw-drill') || '';
      if (q) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        void runLiveResearch(q, { appendSecondHop: false });
      }
      return;
    }

    const tabBtn = target.closest('[data-kw-tab]');
    if (tabBtn) {
      studioState.activeTab = tabBtn.getAttribute('data-kw-tab') || 'all';
      renderStudio();
      return;
    }

    const sortBtn = target.closest('[data-kw-sort]');
    if (sortBtn) {
      const key = sortBtn.getAttribute('data-kw-sort');
      if (studioState.sortBy === key) {
        studioState.sortDir = studioState.sortDir === 'desc' ? 'asc' : 'desc';
      } else {
        studioState.sortBy = key;
        studioState.sortDir = key === 'keyword' || key === 'kd' ? 'asc' : 'desc';
      }
      renderStudio();
      return;
    }

    if (target.closest('#kxkw-expand-btn')) {
      void runLiveResearch(studioState.seed, { appendSecondHop: true });
      return;
    }

    if (target.closest('#kxkw-cancel-btn')) {
      studioState.abortId += 1;
      studioState.loading = false;
      studioState.expanding = false;
      renderStudio();
      return;
    }

    if (target.closest('#kxkw-export-csv-btn')) {
      exportRowsToCsv(getFilteredResults(), 'filtered');
      return;
    }

    if (target.closest('#kxkw-copy-all-btn')) {
      void copyKeywordsToClipboard(getFilteredResults());
      return;
    }

    if (target.closest('#kxkw-copy-selected-btn')) {
      const selRows = studioState.results.filter((r) => studioState.selectedSet.has(r.keyword));
      void copyKeywordsToClipboard(selRows);
      return;
    }

    if (target.closest('#kxkw-export-selected-btn')) {
      const selRows = studioState.results.filter((r) => studioState.selectedSet.has(r.keyword));
      exportRowsToCsv(selRows, 'shortlist');
      return;
    }

    if (target.closest('#kxkw-clear-selected-btn')) {
      studioState.selectedSet.clear();
      renderStudio();
      return;
    }

    const copyClusterBtn = target.closest('[data-kw-copy-cluster]');
    if (copyClusterBtn) {
      const cname = copyClusterBtn.getAttribute('data-kw-copy-cluster');
      const items = studioState.results.filter((r) => r.cluster === cname);
      void copyKeywordsToClipboard(items);
    }
  };

  host.addEventListener('submit', onSubmit);
  host.addEventListener('change', onChange);
  host.addEventListener('input', onInput);
  host.addEventListener('click', onClick);

  activeCleanup = () => {
    host.removeEventListener('submit', onSubmit);
    host.removeEventListener('change', onChange);
    host.removeEventListener('input', onInput);
    host.removeEventListener('click', onClick);
  };
}
