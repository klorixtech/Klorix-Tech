// KLORIX TECH - Leadix (Lead Generator Studio)
// Zero-DB Client-Side Tool · Live Map Finder (OpenStreetMap, Free & No Quota) + Gemini Search Grounding (BYOK)
// Pricing: 100% Free for Admin · ৳100 / 24h Day Pass for Clients
// Features:
//   - Dual Engine: Auto Hybrid (Free Live Map + Optional Gemini Search Grounding with automatic 429 fallback!)
//   - Voice Brief Mic (MediaRecorder -> Gemini Transcription in Bangla/English/Banglish)
//   - Area + Niche/Category (Bangla + English smart tag matching) + Lead Count (10 / 20 / 30 / 50)
//   - Real businesses with Phone, WhatsApp, Website, Facebook, Email, Address, Google Maps & FB Quick-Lookup
//   - Graphical KPI dashboard, Table / Card Grid views, Hot-Lead filter (No Website = Agency gold!)
//   - Local Saved Campaigns Manager + UTF-8 Excel CSV export + Copy Phone/WhatsApp list

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const SHARED_KEY_LS = 'rms_key';
const CV_KEY_LS = 'klorix.cvmaker.gemini_key';
const LEADIX_SAVED_LS = 'klorix.leadix.campaigns.v1';
const LEADIX_CURRENT_LS = 'klorix.leadix.current.v1';

const AREA_PRESETS = [
  'Cumilla',
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Gazipur',
  'Narayanganj',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Bogura',
];

// Built-in bounding boxes [south, west, north, east] as instant fallback if Nominatim rate-limits
const BD_CITY_BBOX = {
  cumilla: [23.39, 91.10, 23.54, 91.27],
  comilla: [23.39, 91.10, 23.54, 91.27],
  dhaka: [23.69, 90.33, 23.89, 90.48],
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
};

const NICHE_PRESETS = [
  'Education & Coaching Center',
  'School & College',
  'Madrasa & Islamic Institute',
  'Clinic, Hospital & Diagnostic',
  'Dental & Skin Care',
  'Restaurant & Cafe',
  'Real Estate & Developers',
  'IT, Software & Digital Agency',
  'Salon, Beauty Parlor & Gym',
  'Travel Agency & Visa Consultancy',
  'Fashion Boutique & Clothing',
  'Electronics & Mobile Shop',
  'Hotel & Resort',
  'Bank & Finance',
];

const LEAD_COUNTS = [10, 20, 30, 50];

const STATUS_OPTS = [
  { id: 'new', label: 'New', bg: 'rgba(14,165,233,.14)', fg: '#0284c7' },
  { id: 'contacted', label: 'Contacted', bg: 'rgba(245,158,11,.16)', fg: '#d97706' },
  { id: 'interested', label: 'Interested', bg: 'rgba(139,92,246,.16)', fg: '#7c3aed' },
  { id: 'won', label: 'Won', bg: 'rgba(16,185,129,.16)', fg: '#059669' },
];

let ctxState = null;
let styleInjected = false;
let mediaRecorder = null;
let recordChunks = [];
let recordStream = null;
let toastTimer = null;

function lsGet(k) {
  try { return localStorage.getItem(k) || ''; } catch { return ''; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
}
function loadSharedKey() {
  return (lsGet(SHARED_KEY_LS) || lsGet(CV_KEY_LS) || '').trim();
}
function saveSharedKey(k) {
  const clean = String(k || '').trim();
  lsSet(SHARED_KEY_LS, clean);
  lsSet(CV_KEY_LS, clean);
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
  lsSet(LEADIX_CURRENT_LS, JSON.stringify(leads.slice(0, 400)));
}

function uid() {
  return `ld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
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
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 355px minmax(0, 1fr); overflow: hidden;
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
      display: flex; align-items: center; justify-content: space-between;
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
    .lx-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 9px; }
    .lx-kpi {
      border-radius: 13px; padding: 11px 12px; background: #fff; border: 1px solid rgba(15,23,42,.09);
      display: flex; flex-direction: column; gap: 2px;
    }
    html.dark .lx-kpi { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .lx-kpi-val { font-size: 21px; font-weight: 900; line-height: 1.1; }
    .lx-kpi-lbl { font-size: 10.5px; font-weight: 700; opacity: .68; }
    .lx-table-wrap {
      border-radius: 13px; border: 1px solid rgba(15,23,42,.1); background: #fff; overflow-x: auto;
    }
    html.dark .lx-table-wrap { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .lx-table { width: 100%; border-collapse: collapse; min-width: 780px; font-size: 12px; }
    .lx-table th {
      text-align: left; padding: 10px 10px; font-size: 10.5px; font-weight: 800; text-transform: uppercase;
      letter-spacing: .04em; background: rgba(15,23,42,.04); border-bottom: 1px solid rgba(15,23,42,.09);
      color: #475569;
    }
    html.dark .lx-table th { background: rgba(148,163,184,.08); color: #94a3b8; border-color: rgba(148,163,184,.16); }
    .lx-table td {
      padding: 10px; border-bottom: 1px solid rgba(15,23,42,.07); vertical-align: top;
    }
    html.dark .lx-table td { border-color: rgba(148,163,184,.1); }
    .lx-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(292px, 1fr)); gap: 10px; }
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
      padding: 5px 8px; border-radius: 8px; font-size: 11px; font-weight: 700; text-decoration: none;
      border: 1px solid rgba(15,23,42,.12); background: rgba(15,23,42,.04); color: #0f172a; cursor: pointer;
    }
    html.dark .lx-icon-btn { background: rgba(148,163,184,.1); border-color: rgba(148,163,184,.2); color: #e2e8f0; }
    .lx-mic-btn {
      border-radius: 9px; padding: 6px 10px; font-size: 11.5px; font-weight: 800; cursor: pointer;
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
  return {
    isAdmin: Boolean(appState?.isAdmin),
    passExpiresText: getPassRemainingText(appState),
    apiKey: loadSharedKey(),
    showKeyPanel: false,
    showGuide: false,
    showSavedPanel: false,
    // Engine mode: 'auto' (Live Map + Gemini enrichment) | 'osm' (100% Free Live Map) | 'gemini' (Paid Search Grounding)
    searchEngine: 'auto',
    // Form controls
    area: 'Cumilla',
    niche: 'Education & Coaching Center',
    leadCount: 20,
    brief: '',
    wantPhone: true,
    wantWhatsApp: true,
    wantWebsite: true,
    wantFacebook: true,
    wantEmail: true,
    wantOpportunity: true,
    // Voice
    recording: false,
    transcribingVoice: false,
    // Results
    leads: loadCurrentLeads(),
    sources: [],
    lastEngineUsed: '',
    savedCampaigns: loadSavedCampaigns(),
    viewMode: 'grid', // 'grid' | 'table'
    filterMode: 'all',
    searchText: '',
    busy: false,
    busyLabel: '',
    busyPct: 0,
  };
}

// ---------- GEMINI API HELPERS ----------
async function discoverModels(apiKey) {
  const res = await fetch(`${GEMINI_API_BASE}models?pageSize=200&key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d?.error?.message || `API key error (${res.status})`);
  }
  const data = await res.json();
  const models = Array.isArray(data?.models) ? data.models : [];
  const list = models
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const n = String(m.name || '');
      return methods.includes('generateContent') && /flash/i.test(n) &&
        !/(tts|image|embedding|aqa|live|robotics|computer-use|omni|banana)/i.test(n);
    })
    .map((m) => String(m.name));
  const tier = (n) => {
    const l = n.toLowerCase();
    if (/gemini-2\.5-flash$/.test(l)) return 0;
    if (/gemini-3-flash|gemini-3\.5-flash$/.test(l)) return 1;
    if (/gemini-flash-latest/.test(l)) return 2;
    if (/gemini-2\.5-flash-lite|gemini-3\.5-flash-lite/.test(l)) return 3;
    return 10;
  };
  list.sort((a, b) => tier(a) - tier(b) || a.localeCompare(b));
  return list.length ? Array.from(new Set(list)).slice(0, 6) : ['models/gemini-2.5-flash', 'models/gemini-flash-latest'];
}

function parseJsonArraySafe(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    const v = JSON.parse(s);
    if (Array.isArray(v)) return v;
    if (Array.isArray(v?.leads)) return v.leads;
  } catch {}
  const a = s.indexOf('[');
  const b = s.lastIndexOf(']');
  if (a >= 0 && b > a) {
    try {
      const v = JSON.parse(s.slice(a, b + 1));
      if (Array.isArray(v)) return v;
    } catch {}
  }
  return [];
}

// ---------- VOICE BRIEF (MediaRecorder -> Gemini Transcription) ----------
async function toggleVoiceRecording() {
  if (!ctxState) return;
  if (ctxState.recording) {
    try { mediaRecorder?.stop(); } catch {}
    return;
  }
  if (!ctxState.apiKey) {
    ctxState.showKeyPanel = true;
    showToast('ভয়েস ইনপুট ব্যবহার করতে আগে Gemini API Key দিন।', 'error');
    renderUi();
    return;
  }
  try {
    recordStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordChunks = [];
    const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
    mediaRecorder = mime ? new MediaRecorder(recordStream, { mimeType: mime }) : new MediaRecorder(recordStream);
    mediaRecorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) recordChunks.push(ev.data); };
    mediaRecorder.onstop = async () => {
      if (recordStream) { recordStream.getTracks().forEach((t) => t.stop()); recordStream = null; }
      ctxState.recording = false;
      ctxState.transcribingVoice = true;
      renderUi();
      try {
        const blob = new Blob(recordChunks, { type: mime || 'audio/webm' });
        const ab = await blob.arrayBuffer();
        const bytes = new Uint8Array(ab);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        const b64 = btoa(bin);
        const models = await discoverModels(ctxState.apiKey);
        let transcript = '';
        for (const m of models) {
          const cleanM = m.startsWith('models/') ? m : `models/${m}`;
          const res = await fetch(`${GEMINI_API_BASE}${cleanM}:generateContent?key=${encodeURIComponent(ctxState.apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{
                role: 'user',
                parts: [
                  { inlineData: { mimeType: blob.type || 'audio/webm', data: b64 } },
                  { text: 'Transcribe this spoken lead generation request verbatim in its original language (Bangla, English, or Banglish). Return ONLY the spoken sentence, nothing else.' },
                ],
              }],
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            transcript = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
            if (transcript) break;
          }
        }
        if (transcript) {
          ctxState.brief = ctxState.brief ? `${ctxState.brief} ${transcript}` : transcript;
          showToast('ভয়েস নির্দেশনা সফলভাবে লেখা হয়েছে!', 'success');
        } else {
          showToast('ভয়েস পরিষ্কারভাবে শোনা যায়নি। আবার চেষ্টা করুন।', 'error');
        }
      } catch (err) {
        showToast(err?.message || 'ভয়েস ট্রান্সক্রিপশনে সমস্যা হয়েছে।', 'error');
      } finally {
        if (ctxState) {
          ctxState.transcribingVoice = false;
          renderUi();
        }
      }
    };
    mediaRecorder.start();
    ctxState.recording = true;
    showToast('বলুন আপনার কী ধরনের লিড দরকার... শেষ হলে আবার Stop ক্লিক করুন।', 'info', 4500);
    renderUi();
  } catch {
    showToast('মাইক্রোফোন পারমিশন পাওয়া যায়নি। ব্রাউজারে Mic allow করুন।', 'error');
  }
}

// ---------- ENGINE 1: FREE LIVE MAP FINDER (OpenStreetMap Nominatim + Overpass, ZERO API KEY, ZERO QUOTA!) ----------
function buildOsmTagQueries(niche, brief) {
  const hay = `${niche || ''} ${brief || ''}`.toLowerCase();
  const filters = new Set();

  if (/school|স্কুল|college|কলেজ|university|বিশ্ববিদ্যালয়|madrasa|মাদ্রাসা|মাদরাসা|education|শিক্ষা|coaching|কোচিং|institute|academy|একাডেমি|kindergarten/.test(hay)) {
    filters.add('["amenity"~"^(school|college|university|kindergarten|training|prep_school|language_school)$"]');
    filters.add('["office"="educational_institution"]');
    if (/madrasa|মাদ্রাসা|মাদরাসা|islamic|ইসলামিক/.test(hay)) {
      filters.add('["amenity"="place_of_worship"]["religion"="muslim"]["name"~"[Mm]adras|[Mm]adrasa|মাদ্রাস|মাদরাস",i]');
      filters.add('["name"~"[Mm]adras|[Mm]adrasa|মাদ্রাস|মাদরাস",i]');
    }
    if (/coaching|কোচিং|tuition/.test(hay)) {
      filters.add('["name"~"[Cc]oaching|কোচিং|[Aa]cademy|একাডেমি|[Tt]utorial",i]');
    }
  }
  if (/clinic|ক্লিনিক|hospital|হাসপাতাল|diagnostic|ডায়াগনস্টিক|medical|মেডিকেল|doctor|ডাক্তার|dental|ডেন্টাল|skin|health/.test(hay)) {
    filters.add('["amenity"~"^(hospital|clinic|doctors|dentist|pharmacy)$"]');
    filters.add('["healthcare"]');
  }
  if (/restaurant|রেস্টুরেন্ট|cafe|ক্যাফে|food|খাবার|bakery|হোটেল|fast food|pizza|coffee/.test(hay)) {
    filters.add('["amenity"~"^(restaurant|cafe|fast_food|ice_cream)$"]');
    filters.add('["shop"="bakery"]');
  }
  if (/real estate|রিয়েল এস্টেট|builder|developer|property|flat|apartment/.test(hay)) {
    filters.add('["office"~"^(estate_agent|property_management|architect|construction_company)$"]');
  }
  if (/it|software|সফটওয়্যার|agency|এজেন্সি|digital|marketing|web|tech|computer|কম্পিউটার/.test(hay)) {
    filters.add('["office"~"^(it|advertising_agency|company|telecommunication)$"]');
    filters.add('["shop"="computer"]');
  }
  if (/salon|সেলুন|parlor|parlour|পার্লার|beauty|gym|জিম|fitness|spa/.test(hay)) {
    filters.add('["shop"~"^(beauty|hairdresser|cosmetics)$"]');
    filters.add('["leisure"="fitness_centre"]');
  }
  if (/travel|ট্রাভেল|visa|ভিসা|tour|ট্যুর|hajj|agency/.test(hay)) {
    filters.add('["shop"="travel_agency"]');
    filters.add('["office"="travel_agent"]');
  }
  if (/fashion|ফ্যাশন|boutique|বুটিক|cloth|কাপড়|garment|dress|shoe|জুতা/.test(hay)) {
    filters.add('["shop"~"^(clothes|boutique|shoes|tailor|fashion)$"]');
  }
  if (/electronics|ইলেকট্রনিক্স|mobile|মোবাইল|laptop|gadget|phone/.test(hay)) {
    filters.add('["shop"~"^(electronics|mobile_phone|computer|appliance)$"]');
  }
  if (/hotel|হোটেল|resort|রিসোর্ট|guest house|lodge/.test(hay)) {
    filters.add('["tourism"~"^(hotel|guest_house|motel|hostel)$"]');
  }
  if (/bank|ব্যাংক|finance|insurance|ngo|এনজিও/.test(hay)) {
    filters.add('["amenity"~"^(bank|microfinance)$"]');
    filters.add('["office"~"^(financial|insurance|ngo)$"]');
  }
  if (/law|আইন|advocate|উকিল|consultancy|lawyer/.test(hay)) {
    filters.add('["office"~"^(lawyer|accountant|tax_advisor|consulting)$"]');
  }
  if (!filters.size) {
    // Broad real business query fallback
    filters.add('["office"]');
    filters.add('["amenity"~"^(school|college|clinic|hospital|restaurant|bank)$"]');
    filters.add('["shop"]');
  }
  return Array.from(filters);
}

async function resolveAreaBbox(area) {
  const clean = String(area || 'Cumilla').trim();
  const key = clean.toLowerCase();
  if (BD_CITY_BBOX[key]) return BD_CITY_BBOX[key];
  try {
    const q = encodeURIComponent(clean);
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=2&q=${q}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.boundingbox) {
        const [s, n, w, e] = data[0].boundingbox.map(Number);
        // Clamp huge bboxes to a city-sized box around center so Overpass responds fast
        const latC = (s + n) / 2;
        const lonC = (w + e) / 2;
        const spanLat = Math.min(0.18, Math.max(0.06, Math.abs(n - s)));
        const spanLon = Math.min(0.18, Math.max(0.06, Math.abs(e - w)));
        return [latC - spanLat / 2, lonC - spanLon / 2, latC + spanLat / 2, lonC + spanLon / 2];
      }
    }
  } catch {}
  // Partial match fallback for Bangladesh cities
  for (const [k, box] of Object.entries(BD_CITY_BBOX)) {
    if (key.includes(k)) return box;
  }
  return BD_CITY_BBOX.cumilla;
}

function buildOpportunityTip(hasWebsite, hasFb, hasPhone) {
  if (!hasWebsite && hasPhone) return 'No website - pitch Web Dev & Digital Presence';
  if (!hasWebsite && !hasFb) return 'No website or FB - hot full-branding lead';
  if (!hasFb && hasPhone) return 'No FB page - pitch Social Media & Reels Ads';
  if (hasWebsite && !hasFb) return 'Has site, weak social - pitch Video Reels & Meta Ads';
  return 'Active online - pitch Growth Ads, SEO & Video Editing';
}

async function fetchLeadsViaOpenStreetMap(area, niche, brief, targetCount) {
  const bbox = await resolveAreaBbox(area);
  const [s, w, n, e] = bbox;
  const tagFilters = buildOsmTagQueries(niche, brief);
  const parts = [];
  tagFilters.forEach((f) => {
    parts.push(`node${f}["name"](${s},${w},${n},${e});`);
    parts.push(`way${f}["name"](${s},${w},${n},${e});`);
  });
  const ql = `[out:json][timeout:25];(${parts.join('')});out center tags ${Math.max(80, targetCount * 5)};`;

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

  const seen = new Set(ctxState.leads.map((l) => String(l.name || '').toLowerCase().trim()));
  const rawList = [];
  for (const el of data.elements) {
    const t = el.tags || {};
    const name = String(t['name:en'] || t.name || t['name:bn'] || '').trim();
    if (!name || name.length < 3) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const lat = el.lat ?? el.center?.lat ?? '';
    const lon = el.lon ?? el.center?.lon ?? '';
    const phone = String(t.phone || t['contact:phone'] || t['contact:mobile'] || '').split(';')[0].trim();
    const whatsapp = String(t['contact:whatsapp'] || t.whatsapp || '').trim();
    const rawWeb = String(t.website || t['contact:website'] || t.url || '').trim();
    const isFbWeb = /facebook\.com|fb\.com/i.test(rawWeb);
    const website = isFbWeb ? '' : normalizeUrl(rawWeb);
    const facebook = normalizeUrl(t['contact:facebook'] || t.facebook || (isFbWeb ? rawWeb : ''));
    const email = String(t.email || t['contact:email'] || '').trim();
    const addrParts = [t['addr:housenumber'], t['addr:street'], t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city'] || area].filter(Boolean);
    const address = addrParts.join(', ') || area;
    const cat = String(t.amenity || t.office || t.shop || t.healthcare || t.tourism || t.leisure || niche || 'Business')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const score = (phone ? 4 : 0) + (whatsapp ? 3 : 0) + (website ? 2 : 0) + (facebook ? 2 : 0) + (email ? 2 : 0) + (addrParts.length > 1 ? 1 : 0);
    const mapsUrl = lat && lon
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${area}`)}`;
    const fbSearchUrl = `https://www.facebook.com/search/pages/?q=${encodeURIComponent(`${name} ${area}`)}`;
    const googleSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${name} ${area} phone whatsapp facebook`)}`;

    rawList.push({
      id: uid(),
      name,
      category: cat,
      area,
      address,
      phone,
      whatsapp,
      website,
      facebook,
      email,
      rating: '',
      opportunity: buildOpportunityTip(Boolean(website), Boolean(facebook), Boolean(phone)),
      notes: t['name:bn'] && t['name:bn'] !== name ? t['name:bn'] : (t.opening_hours || ''),
      mapsUrl,
      fbSearchUrl,
      googleSearchUrl,
      status: 'new',
      saved: false,
      _score: score,
      createdAt: Date.now(),
    });
  }

  // Sort leads with richest real contact details (phone/WA/web/FB/email) first!
  rawList.sort((a, b) => b._score - a._score);
  return {
    leads: rawList.slice(0, targetCount).map(({ _score, ...rest }) => rest),
    sources: [{ title: 'OpenStreetMap Live Business Directory', url: `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${niche} ${area}`)}` }],
  };
}

// ---------- ENGINE 2: GEMINI GOOGLE SEARCH GROUNDING (Paid/Quota-Enabled Key) ----------
async function fetchLeadsViaGeminiSearch(area, niche, brief, targetCount) {
  if (!ctxState.apiKey) throw new Error('Gemini API Key দেওয়া নেই।');
  const models = await discoverModels(ctxState.apiKey);
  const need = Math.min(20, Math.max(5, targetCount));
  const prompt = [
    `Use Google Search to find ${need} REAL, publicly listed businesses/organizations matching:`,
    `- Area: ${area}`,
    `- Category: ${niche}`,
    brief ? `- User Request: ${brief}` : '',
    `RULES: ONLY return real businesses found in search results. NEVER invent phone numbers, emails, websites, or Facebook URLs (leave "" if not publicly found).`,
    `Return ONLY a JSON array: [{"name":"","category":"","address":"","phone":"","whatsapp":"","website":"","facebook":"","email":"","rating":"","opportunity":"","notes":""}]`,
  ].filter(Boolean).join('\n');

  let lastErr = null;
  for (const m of models) {
    const cleanM = m.startsWith('models/') ? m : `models/${m}`;
    try {
      const res = await fetch(`${GEMINI_API_BASE}${cleanM}:generateContent?key=${encodeURIComponent(ctxState.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.2 },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        lastErr = new Error(msg);
        // On quota exceeded / billing error, fail fast so Auto mode immediately falls back to Live Map!
        if (res.status === 429 || /quota|billing|rate-limit/i.test(msg)) {
          lastErr.isQuota = true;
          break;
        }
        continue;
      }
      const cand = data?.candidates?.[0];
      const text = (cand?.content?.parts || []).map((p) => p.text || '').join('').trim();
      const parsed = parseJsonArraySafe(text);
      if (parsed.length) {
        const sources = [];
        const sSet = new Set();
        (cand?.groundingMetadata?.groundingChunks || []).forEach((ch) => {
          if (ch?.web?.uri && !sSet.has(ch.web.uri)) {
            sSet.add(ch.web.uri);
            sources.push({ title: ch.web.title || ch.web.uri, url: ch.web.uri });
          }
        });
        const leads = parsed.map((raw) => {
          const name = String(raw?.name || '').trim();
          if (!name) return null;
          const phone = String(raw?.phone || '').trim();
          const website = normalizeUrl(raw?.website);
          const facebook = normalizeUrl(raw?.facebook);
          return {
            id: uid(),
            name,
            category: String(raw?.category || niche || '').trim(),
            area,
            address: String(raw?.address || area).trim(),
            phone,
            whatsapp: String(raw?.whatsapp || '').trim(),
            website,
            facebook,
            email: String(raw?.email || '').trim(),
            rating: String(raw?.rating || '').trim(),
            opportunity: String(raw?.opportunity || '').trim() || buildOpportunityTip(Boolean(website), Boolean(facebook), Boolean(phone)),
            notes: String(raw?.notes || '').trim(),
            mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${area}`)}`,
            fbSearchUrl: `https://www.facebook.com/search/pages/?q=${encodeURIComponent(`${name} ${area}`)}`,
            googleSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(`${name} ${area} phone whatsapp facebook`)}`,
            status: 'new',
            saved: false,
            createdAt: Date.now(),
          };
        }).filter(Boolean);
        return { leads, sources };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini Search Grounding unavailable.');
}

// ---------- UNIFIED LEAD RUNNER ----------
async function handleGenerateLeads() {
  if (!ctxState || ctxState.busy) return;
  const area = String(ctxState.area || '').trim();
  const niche = String(ctxState.niche || '').trim();
  const brief = String(ctxState.brief || '').trim();
  if (!area && !brief) {
    showToast('একটি এরিয়া (যেমন Cumilla) অথবা ভয়েস ব্রিফ লিখুন।', 'error');
    return;
  }

  ctxState.busy = true;
  ctxState.busyPct = 15;
  ctxState.busyLabel = 'রিয়েল বিজনেস ও প্রতিষ্ঠানের লিড খোঁজা হচ্ছে...';
  renderUi();

  try {
    const target = Math.max(5, Math.min(50, Number(ctxState.leadCount) || 20));
    let collected = [];
    let sources = [];
    let usedEngine = '';
    let fellBackFromQuota = false;

    if (ctxState.searchEngine === 'gemini' || (ctxState.searchEngine === 'auto' && ctxState.apiKey)) {
      ctxState.busyPct = 25;
      ctxState.busyLabel = 'Gemini Google Search দিয়ে খোঁজা হচ্ছে...';
      renderUi();
      try {
        const gRes = await fetchLeadsViaGeminiSearch(area, niche, brief, target);
        collected = gRes.leads;
        sources = gRes.sources;
        usedEngine = 'Gemini Google Search';
      } catch (err) {
        if (ctxState.searchEngine === 'gemini') {
          throw err;
        }
        fellBackFromQuota = Boolean(err?.isQuota);
      }
    }

    if (collected.length < target && ctxState.searchEngine !== 'gemini') {
      ctxState.busyPct = 58;
      ctxState.busyLabel = fellBackFromQuota
        ? 'Gemini ফ্রি কোটা শেষ — Live Map Finder দিয়ে রিয়েল লিড আনা হচ্ছে...'
        : 'Live Map Finder দিয়ে এলাকার রিয়েল প্রতিষ্ঠান খোঁজা হচ্ছে...';
      renderUi();
      const osmRes = await fetchLeadsViaOpenStreetMap(area, niche, brief, target - collected.length);
      const seen = new Set(collected.map((x) => x.name.toLowerCase()));
      osmRes.leads.forEach((l) => {
        if (!seen.has(l.name.toLowerCase())) {
          seen.add(l.name.toLowerCase());
          collected.push(l);
        }
      });
      sources = [...sources, ...osmRes.sources];
      usedEngine = usedEngine ? `${usedEngine} + Live Map` : 'Live Map Finder (Free)';
    }

    if (!collected.length) {
      showToast('এই এরিয়া ও ক্যাটাগরিতে কোনো নতুন লিড পাওয়া যায়নি। অন্য এরিয়া বা ক্যাটাগরি দিয়ে দেখুন।', 'error', 5000);
      return;
    }

    // Deduplicate against existing list
    const existingNames = new Set(ctxState.leads.map((l) => String(l.name || '').toLowerCase().trim()));
    const fresh = collected.filter((l) => !existingNames.has(String(l.name || '').toLowerCase().trim()));
    const finalAdd = fresh.length ? fresh : collected;

    ctxState.leads = [...finalAdd, ...ctxState.leads];
    ctxState.sources = sources.slice(0, 10);
    ctxState.lastEngineUsed = usedEngine;
    persistCurrentLeads(ctxState.leads);

    const toastMsg = fellBackFromQuota
      ? `Gemini ফ্রি কোটা শেষ ছিল, তাই Live Map থেকে ${finalAdd.length} টি রিয়েল প্রতিষ্ঠান বের করে দেওয়া হয়েছে!`
      : `সফল! ${finalAdd.length} টি রিয়েল লিড পাওয়া গেছে (${usedEngine})।`;
    showToast(toastMsg, 'success', 5400);
  } catch (err) {
    const rawMsg = String(err?.message || '');
    const friendly = /quota|billing|429/i.test(rawMsg)
      ? 'আপনার ফ্রি Gemini API Key-এর Google Search কোটা শেষ! বাম পাশে Search Engine থেকে “Live Map Finder (Free)” সিলেক্ট করুন — কোনো কোটা ছাড়াই রিয়েল লিড পাবেন।'
      : rawMsg || 'লিড জেনারেশন করতে সমস্যা হয়েছে।';
    showToast(friendly, 'error', 6500);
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
  const headers = ['Name', 'Category', 'Area', 'Phone', 'WhatsApp', 'Website', 'Facebook', 'Email', 'Address', 'Rating', 'Status', 'Opportunity', 'Maps URL', 'Notes'];
  const rows = leads.map((l) => [
    l.name, l.category, l.area, l.phone, l.whatsapp, l.website, l.facebook, l.email, l.address, l.rating, l.status, l.opportunity, l.mapsUrl || '', l.notes,
  ].map(csvCell).join(','));
  const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\n');
  const slug = String(ctxState.area || 'leads').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `leadix-${slug}-${Date.now()}.csv`);
  showToast('Excel-রেডি CSV ডাউনলোড হচ্ছে!', 'success');
}

function getFilteredLeads() {
  if (!ctxState) return [];
  const q = ctxState.searchText.trim().toLowerCase();
  return ctxState.leads.filter((l) => {
    if (ctxState.filterMode === 'phone' && !l.phone) return false;
    if (ctxState.filterMode === 'whatsapp' && !l.whatsapp) return false;
    if (ctxState.filterMode === 'web' && !l.website) return false;
    if (ctxState.filterMode === 'no-web' && l.website) return false;
    if (ctxState.filterMode === 'fb' && !l.facebook) return false;
    if (ctxState.filterMode === 'saved' && !l.saved) return false;
    if (q) {
      const hay = `${l.name} ${l.category} ${l.area} ${l.address} ${l.phone} ${l.whatsapp} ${l.notes} ${l.opportunity}`.toLowerCase();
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
  const withWeb = s.leads.filter((l) => l.website).length;
  const noWebHot = s.leads.filter((l) => !l.website).length;
  const withFb = s.leads.filter((l) => l.facebook).length;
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
              </div>
              <div style="font-size:10px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Leadix - Lead Generator &amp; Prospect Finder</div>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="lx-btn-guide" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11px;">💡 Guide</button>
          <button type="button" id="lx-btn-saved-toggle" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11px;">💾 Saved (${s.savedCampaigns.length})</button>
          <button type="button" id="lx-btn-key-toggle" class="lx-btn lx-btn-ghost" style="padding:6px 10px;font-size:11px;">${s.apiKey ? '🔑 Key Ready' : '🔑 API Key'}</button>
          <button type="button" id="lx-btn-export-csv" class="lx-btn lx-btn-primary" style="padding:6px 12px;font-size:11.5px;">↓ Excel CSV</button>
        </div>
      </div>

      <div class="lx-body">
        <aside class="lx-sidebar">
          ${s.showKeyPanel ? `
            <div class="lx-card" style="border-color:rgba(245,158,11,.5);background:rgba(245,158,11,.08);">
              <div class="lx-label"><span>🔑 Google AI Studio Gemini Key (Optional)</span></div>
              <input id="lx-key-input" type="password" class="lx-input" placeholder="AIza..." value="${esc(s.apiKey)}" />
              <div style="display:flex;gap:6px;margin-top:6px;">
                <button type="button" id="lx-btn-save-key" class="lx-btn lx-btn-primary" style="flex:1;padding:6px;">Save Key</button>
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="lx-btn lx-btn-ghost" style="padding:6px 9px;">Get Key ↗</a>
              </div>
              <div style="font-size:10px;opacity:.75;margin-top:5px;">* ভয়েস ইনপুট ও Gemini Search Grounding-এর জন্য কী লাগে। Live Map Finder কোনো কী ছাড়াই ফ্রি চলে!</div>
            </div>
          ` : ''}

          <div class="lx-card">
            <div class="lx-label"><span>📍 এরিয়া / শহর (Target Area)</span></div>
            <input id="lx-area" type="text" class="lx-input" placeholder="যেমন: Cumilla, Dhaka, London..." value="${esc(s.area)}" />
            <div class="lx-chip-row" style="margin-top:6px;">
              ${AREA_PRESETS.slice(0, 8).map((a) => `<button type="button" class="lx-chip ${s.area === a ? 'active' : ''}" data-lx-area="${esc(a)}">${esc(a)}</button>`).join('')}
            </div>
          </div>

          <div class="lx-card">
            <div class="lx-label"><span>🎯 ক্যাটাগরি / ব্যবসার ধরন</span></div>
            <input id="lx-niche" type="text" class="lx-input" list="lx-niche-list" placeholder="Education, Clinic, Restaurant..." value="${esc(s.niche)}" />
            <datalist id="lx-niche-list">
              ${NICHE_PRESETS.map((n) => `<option value="${esc(n)}"></option>`).join('')}
            </datalist>
            <div class="lx-chip-row" style="margin-top:6px;">
              ${NICHE_PRESETS.slice(0, 6).map((n) => `<button type="button" class="lx-chip ${s.niche === n ? 'active' : ''}" data-lx-niche="${esc(n)}">${esc(n.split('&')[0].split(',')[0].trim())}</button>`).join('')}
            </div>
          </div>

          <div class="lx-card">
            <div class="lx-label">
              <span>🎙 ভয়েস বা লিখে নির্দেশনা দিন</span>
              <button type="button" id="lx-btn-mic" class="lx-mic-btn ${s.recording ? 'recording' : ''}">
                ${s.recording ? '⏹ Stop' : (s.transcribingVoice ? '⏳...' : '🎙 Speak')}
              </button>
            </div>
            <textarea id="lx-brief" rows="3" class="lx-textarea" placeholder="যেমন: কুমিল্লা শহরের স্কুল, কলেজ ও মাদ্রাসার নাম, ফোন, হোয়াটসঅ্যাপ ও ফেসবুক পেজ দাও...">${esc(s.brief)}</textarea>
          </div>

          <div class="lx-card">
            <div class="lx-label"><span>⚙️ সার্চ ইঞ্জিন (Source)</span></div>
            <select id="lx-engine" class="lx-select" style="margin-bottom:8px;">
              <option value="auto" ${s.searchEngine === 'auto' ? 'selected' : ''}>Smart Auto (Gemini → Free Live Map Fallback)</option>
              <option value="osm" ${s.searchEngine === 'osm' ? 'selected' : ''}>Live Map Finder (100% Free · No Quota!)</option>
              <option value="gemini" ${s.searchEngine === 'gemini' ? 'selected' : ''}>Gemini Google Search (Paid Key Only)</option>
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
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" id="lx-w-opp" ${s.wantOpportunity ? 'checked' : ''} /> Sales Tip</label>
            </div>
          </div>

          <button type="button" id="lx-btn-generate" class="lx-btn lx-btn-primary" style="width:100%;padding:12px;font-size:13px;" ${s.busy ? 'disabled' : ''}>
            ${s.busy ? `⏳ ${esc(s.busyLabel)}` : '🚀 Find Real Leads Now'}
          </button>
          ${s.busy ? `
            <div style="height:7px;border-radius:99px;background:rgba(16,185,129,.18);overflow:hidden;">
              <div style="height:100%;width:${s.busyPct}%;background:linear-gradient(90deg,#059669,#00d2ff);transition:width .25s;"></div>
            </div>
          ` : ''}
          <div style="font-size:10px;opacity:.7;line-height:1.45;">
            ℹ️ Live Map Finder কোনো API কোটা ছাড়াই এলাকার রিয়েল প্রতিষ্ঠান বের করে। যেগুলোতে FB/ফোন এখনো ম্যাপে নেই, সেগুলোতে ১-ক্লিক <strong>Google / FB Lookup</strong> বাটন দেওয়া আছে।
          </div>
        </aside>

        <main class="lx-main">
          ${s.showGuide ? `
            <div class="lx-card" style="border-color:rgba(14,165,233,.45);background:linear-gradient(135deg,rgba(14,165,233,.08),rgba(16,185,129,.08));">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:13px;">প্রফেশনালরা লিড জেনারেশন কেন ও কীভাবে কাজে লাগায়?</strong>
                <button type="button" id="lx-btn-close-guide" class="lx-chip">✕ Close</button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;font-size:11.5px;line-height:1.5;">
                <div><strong>🔥 No-Website Clients:</strong> যেসব প্রতিষ্ঠানের ওয়েবসাইট নেই, তাদের ওয়েব ডেভেলপমেন্ট ও ডিজাইন সার্ভিস পিচ করা।</div>
                <div><strong>📲 WhatsApp / Call Outreach:</strong> ১ ক্লিকে সরাসরি WhatsApp বা কল করে সার্ভিস অফার ও মিটিং বুক করা।</div>
                <div><strong>📈 Ads &amp; Marketing Leads:</strong> যেসব বিজনেস সক্রিয় আছে কিন্তু মার্কেটিং দুর্বল, তাদের Reels/Ads সার্ভিস অফার করা।</div>
                <div><strong>📊 CRM &amp; Sales Pipeline:</strong> Status (New → Contacted → Interested → Won) ট্র্যাক করে Excel CSV এক্সপোর্ট রাখা।</div>
              </div>
            </div>
          ` : ''}

          ${s.showSavedPanel ? `
            <div class="lx-card">
              <div class="lx-label">
                <span>💾 সেভ করা লিড ক্যাম্পেইন (আপনার ব্রাউজারে)</span>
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
              ` : `<div style="font-size:11.5px;opacity:.68;">এখনো কোনো ক্যাম্পেইন সেভ করা হয়নি। লিড জেনারেট করে “+ Save Current” ক্লিক করুন।</div>`}
            </div>
          ` : ''}

          <!-- KPI Stats -->
          <div class="lx-kpi-grid">
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#0284c7;">${total}</span><span class="lx-kpi-lbl">Total Leads</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#059669;">${withPhone}</span><span class="lx-kpi-lbl">With Phone</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#16a34a;">${withWa}</span><span class="lx-kpi-lbl">WhatsApp</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#7c3aed;">${withWeb}</span><span class="lx-kpi-lbl">Has Website</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#ea580c;">${noWebHot}</span><span class="lx-kpi-lbl">🔥 No Website (Hot)</span></div>
            <div class="lx-kpi"><span class="lx-kpi-val" style="color:#2563eb;">${withFb}</span><span class="lx-kpi-lbl">Facebook Page</span></div>
          </div>

          <!-- Filter & Toolbar -->
          <div class="lx-card" style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;">
            <input id="lx-search" type="text" class="lx-input" style="max-width:210px;" placeholder="🔍 Search leads..." value="${esc(s.searchText)}" />
            <div class="lx-chip-row">
              ${[
                ['all', 'All'],
                ['phone', 'Phone'],
                ['whatsapp', 'WhatsApp'],
                ['no-web', '🔥 No Web'],
                ['web', 'Has Web'],
                ['fb', 'Facebook'],
                ['saved', '★ Saved'],
              ].map(([id, lbl]) => `<button type="button" class="lx-chip ${s.filterMode === id ? 'active' : ''}" data-lx-filter="${id}">${lbl}</button>`).join('')}
            </div>
            <div style="margin-left:auto;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              ${s.lastEngineUsed ? `<span style="font-size:10px;font-weight:800;opacity:.65;margin-right:4px;">${esc(s.lastEngineUsed)}</span>` : ''}
              <button type="button" id="lx-btn-view-grid" class="lx-chip ${s.viewMode === 'grid' ? 'active' : ''}">▦ Cards</button>
              <button type="button" id="lx-btn-view-table" class="lx-chip ${s.viewMode === 'table' ? 'active' : ''}">☰ Table</button>
              <button type="button" id="lx-btn-copy-phones" class="lx-chip">📋 Phones</button>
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
              <div style="font-size:12px;opacity:.7;margin-top:4px;max-width:460px;margin-left:auto;margin-right:auto;">
                বাম পাশে এরিয়া (যেমন <strong>Cumilla</strong>) ও ক্যাটাগরি (যেমন <strong>Education</strong>) সিলেক্ট করে <strong>Find Real Leads Now</strong> ক্লিক করুন — ফ্রি Live Map Finder কোনো API কোটা ছাড়াই রিয়েল প্রতিষ্ঠান বের করে দেবে!
              </div>
            </div>
          ` : s.viewMode === 'table' ? `
            <div class="lx-table-wrap">
              <table class="lx-table">
                <thead>
                  <tr>
                    <th>Business / Institution</th>
                    <th>Phone / WhatsApp</th>
                    <th>Online Links</th>
                    <th>Address &amp; Opportunity</th>
                    <th>Status</th>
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
                          <div style="font-size:10.5px;opacity:.7;">${esc(l.category)} ${l.rating ? `· ⭐ ${esc(l.rating)}` : ''}</div>
                          ${!l.website ? `<span class="lx-badge" style="background:rgba(234,88,12,.14);color:#ea580c;margin-top:3px;">🔥 No Website Lead</span>` : ''}
                        </td>
                        <td>
                          ${l.phone ? `<div style="font-weight:700;"><a href="tel:${esc(cleanPhoneForDial(l.phone))}" style="color:inherit;text-decoration:none;">📞 ${esc(l.phone)}</a></div>` : `<a href="${esc(gUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#0284c7;text-decoration:none;font-weight:700;">Find Phone ↗</a>`}
                          ${l.whatsapp ? `<div style="font-size:11px;color:#16a34a;font-weight:700;">💬 ${esc(l.whatsapp)}</div>` : ''}
                          ${l.email ? `<div style="font-size:10.5px;opacity:.75;">✉ ${esc(l.email)}</div>` : ''}
                        </td>
                        <td>
                          <div style="display:flex;flex-wrap:wrap;gap:4px;">
                            ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;">WA ↗</a>` : ''}
                            ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">Web ↗</a>` : ''}
                            ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">FB ↗</a>` : `<a href="${esc(fbSearch)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">Find FB ↗</a>`}
                            <a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">Map ↗</a>
                          </div>
                        </td>
                        <td>
                          <div style="font-size:11px;opacity:.85;">${esc(l.address || '-')}</div>
                          ${l.opportunity ? `<div style="font-size:10.5px;font-weight:700;color:#059669;margin-top:2px;">💡 ${esc(l.opportunity)}</div>` : ''}
                        </td>
                        <td>
                          <div style="display:flex;align-items:center;gap:4px;">
                            <button type="button" data-lx-status="${l.id}" class="lx-badge" style="cursor:pointer;border:0;background:${stObj.bg};color:${stObj.fg};">${stObj.label}</button>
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
                return `
                  <article class="lx-lead-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                      <div style="min-width:0;">
                        <div style="font-size:13.5px;font-weight:900;line-height:1.25;">${esc(l.name)}</div>
                        <div style="font-size:11px;opacity:.7;margin-top:2px;">${esc(l.category)} ${l.rating ? `· ⭐ ${esc(l.rating)}` : ''}</div>
                      </div>
                      <button type="button" data-lx-star="${l.id}" style="background:none;border:0;cursor:pointer;font-size:17px;color:${l.saved ? '#f59e0b' : '#94a3b8'};" title="Save lead">${l.saved ? '★' : '☆'}</button>
                    </div>

                    <div style="display:flex;flex-wrap:wrap;gap:4px;">
                      <button type="button" data-lx-status="${l.id}" class="lx-badge" style="cursor:pointer;border:0;background:${stObj.bg};color:${stObj.fg};">${stObj.label} ↻</button>
                      ${!l.website ? `<span class="lx-badge" style="background:rgba(234,88,12,.14);color:#ea580c;">🔥 No Website</span>` : ''}
                      ${l.whatsapp ? `<span class="lx-badge" style="background:rgba(22,163,74,.14);color:#16a34a;">WhatsApp</span>` : ''}
                    </div>

                    <div style="font-size:11.5px;display:flex;flex-direction:column;gap:3px;">
                      ${l.phone ? `<div><strong>📞</strong> ${esc(l.phone)}</div>` : ''}
                      ${l.email ? `<div style="overflow:hidden;text-overflow:ellipsis;"><strong>✉</strong> ${esc(l.email)}</div>` : ''}
                      ${l.address ? `<div style="opacity:.78;"><strong>📍</strong> ${esc(l.address)}</div>` : ''}
                    </div>

                    ${l.opportunity ? `<div style="font-size:11px;font-weight:700;padding:6px 8px;border-radius:8px;background:rgba(16,185,129,.1);color:#047857;">💡 ${esc(l.opportunity)}</div>` : ''}

                    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:auto;padding-top:6px;border-top:1px solid rgba(15,23,42,.08);">
                      ${l.phone ? `<a href="tel:${esc(cleanPhoneForDial(l.phone))}" class="lx-icon-btn">📞 Call</a>` : `<a href="${esc(gUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">🔍 Google</a>`}
                      ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;border-color:rgba(22,163,74,.35);">💬 WA</a>` : ''}
                      ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">🌐 Web</a>` : ''}
                      ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">f FB</a>` : `<a href="${esc(fbSearch)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">f Find</a>`}
                      <a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn">📍 Map</a>
                      <button type="button" data-lx-del="${l.id}" class="lx-icon-btn" style="margin-left:auto;color:#dc2626;" title="Delete">🗑</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}

          ${s.sources.length ? `
            <div class="lx-card">
              <div class="lx-label"><span>🔗 Live Data Sources</span></div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${s.sources.map((src) => `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer" class="lx-chip" style="text-decoration:none;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(src.title)} ↗</a>`).join('')}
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
  on('lx-btn-key-toggle', 'click', () => { s.showKeyPanel = !s.showKeyPanel; renderUi(); });
  on('lx-btn-export-csv', 'click', () => exportCsv(getFilteredLeads()));

  on('lx-btn-save-key', 'click', () => {
    const val = String(root.querySelector('#lx-key-input')?.value || '').trim();
    if (!val) { showToast('API Key লিখুন।', 'error'); return; }
    s.apiKey = val;
    saveSharedKey(val);
    s.showKeyPanel = false;
    showToast('Gemini API Key সেভ হয়েছে!', 'success');
    renderUi();
  });

  on('lx-area', 'input', (e) => { s.area = e.target.value; });
  on('lx-niche', 'input', (e) => { s.niche = e.target.value; });
  on('lx-brief', 'input', (e) => { s.brief = e.target.value; });
  on('lx-engine', 'change', (e) => { s.searchEngine = e.target.value; });
  root.querySelectorAll('[data-lx-area]').forEach((b) => b.addEventListener('click', () => { s.area = b.getAttribute('data-lx-area'); renderUi(); }));
  root.querySelectorAll('[data-lx-niche]').forEach((b) => b.addEventListener('click', () => { s.niche = b.getAttribute('data-lx-niche'); renderUi(); }));
  root.querySelectorAll('[data-lx-count]').forEach((b) => b.addEventListener('click', () => { s.leadCount = Number(b.getAttribute('data-lx-count')); renderUi(); }));

  on('lx-w-phone', 'change', (e) => { s.wantPhone = e.target.checked; });
  on('lx-w-wa', 'change', (e) => { s.wantWhatsApp = e.target.checked; });
  on('lx-w-web', 'change', (e) => { s.wantWebsite = e.target.checked; });
  on('lx-w-fb', 'change', (e) => { s.wantFacebook = e.target.checked; });
  on('lx-w-email', 'change', (e) => { s.wantEmail = e.target.checked; });
  on('lx-w-opp', 'change', (e) => { s.wantOpportunity = e.target.checked; });

  on('lx-btn-mic', 'click', toggleVoiceRecording);
  on('lx-btn-generate', 'click', handleGenerateLeads);

  // Filters & view switch
  on('lx-search', 'input', (e) => { s.searchText = e.target.value; renderUi(); const inp = document.getElementById('lx-search'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } });
  root.querySelectorAll('[data-lx-filter]').forEach((b) => b.addEventListener('click', () => { s.filterMode = b.getAttribute('data-lx-filter'); renderUi(); }));
  on('lx-btn-view-grid', 'click', () => { s.viewMode = 'grid'; renderUi(); });
  on('lx-btn-view-table', 'click', () => { s.viewMode = 'table'; renderUi(); });
  on('lx-btn-copy-phones', 'click', async () => {
    const nums = Array.from(new Set(getFilteredLeads().map((l) => l.whatsapp || l.phone).filter(Boolean)));
    if (!nums.length) { showToast('কোনো ফোন নম্বর নেই।', 'error'); return; }
    try {
      await navigator.clipboard.writeText(nums.join('\n'));
      showToast(`${nums.length} টি ফোন/WhatsApp নম্বর কপি হয়েছে!`, 'success');
    } catch { showToast('কপি করা যায়নি।', 'error'); }
  });
  on('lx-btn-clear', 'click', () => {
    if (!s.leads.length) return;
    s.leads = [];
    s.sources = [];
    s.lastEngineUsed = '';
    persistCurrentLeads([]);
    showToast('বর্তমান লিস্ট পরিষ্কার করা হয়েছে।', 'info');
    renderUi();
  });

  // Saved campaigns
  on('lx-btn-save-campaign', 'click', () => {
    if (!s.leads.length) { showToast('সেভ করার মতো কোনো লিড নেই।', 'error'); return; }
    const title = `${s.area || 'Leads'} - ${s.niche || 'Campaign'}`.slice(0, 46);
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

  // Per-lead controls
  root.querySelectorAll('[data-lx-status]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-lx-status');
    const lead = s.leads.find((x) => x.id === id);
    if (!lead) return;
    const idx = STATUS_OPTS.findIndex((o) => o.id === lead.status);
    lead.status = STATUS_OPTS[(idx + 1) % STATUS_OPTS.length].id;
    persistCurrentLeads(s.leads);
    renderUi();
  }));
  root.querySelectorAll('[data-lx-star]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-lx-star');
    const lead = s.leads.find((x) => x.id === id);
    if (!lead) return;
    lead.saved = !lead.saved;
    persistCurrentLeads(s.leads);
    renderUi();
  }));
  root.querySelectorAll('[data-lx-del]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-lx-del');
    s.leads = s.leads.filter((x) => x.id !== id);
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
    ctxState.apiKey = loadSharedKey();
    ctxState.isAdmin = Boolean(appState?.isAdmin);
    ctxState.passExpiresText = getPassRemainingText(appState);
  }
  renderUi();
}

export function unmountLeadStudio() {
  document.body.classList.remove('klorix-leadix-fullscreen');
  try { mediaRecorder?.stop(); } catch {}
  if (recordStream) { recordStream.getTracks().forEach((t) => t.stop()); recordStream = null; }
  const tEl = document.getElementById('leadix-toast-el');
  if (tEl) tEl.style.display = 'none';
}
