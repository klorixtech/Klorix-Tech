// KLORIX TECH - Leadix (AI Local & B2B Lead Generator Studio)
// Zero-DB Client-Side Tool · BYOK Google AI Studio Gemini API with Live Google Search Grounding
// Pricing: 100% Free for Admin · ৳100 / 24h Day Pass for Clients
// Features:
//   - Voice Brief Mic (MediaRecorder -> Gemini Transcription in Bangla/English/Banglish)
//   - Area + Niche/Category + Lead Count (10 / 20 / 30 / 50) + Desired Fields controls
//   - Real-time Google Search Grounding to find publicly listed businesses & contacts
//   - Graphical KPI dashboard, Table / Card Grid views, Hot-Lead filter (No Website = Agency gold!)
//   - 1-Click Call, WhatsApp, Website, Facebook, Email, Status pipeline, Bookmark & Notes
//   - Local Saved Campaigns Manager + UTF-8 Excel CSV / JSON export + Copy Phone/WhatsApp list

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const SHARED_KEY_LS = 'rms_key';
const CV_KEY_LS = 'klorix.cvmaker.gemini_key';
const LEADIX_MAPS_KEY_LS = 'klorix.leadix.maps_key';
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

const NICHE_PRESETS = [
  'Education & Coaching Center',
  'School & College',
  'Clinic, Hospital & Diagnostic',
  'Dental & Skin Care',
  'Restaurant & Cafe',
  'Real Estate & Developers',
  'E-commerce & F-commerce Page',
  'IT, Software & Digital Agency',
  'Salon, Beauty Parlor & Gym',
  'Travel Agency & Visa Consultancy',
  'Fashion Boutique & Clothing',
  'Electronics & Mobile Shop',
  'Law Firm & Consultancy',
  'Wholesale & Factory',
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
  lsSet(LEADIX_CURRENT_LS, JSON.stringify(leads.slice(0, 300)));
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
  const msg = encodeURIComponent(`Assalamu Alaikum! Reaching out to ${businessName || 'your team'} regarding digital growth services.`);
  return `https://wa.me/${digits}?text=${msg}`;
}
function normalizeUrl(u) {
  const s = String(u || '').trim();
  if (!s || /^(n\/a|none|null|-)$/i.test(s)) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.includes('.') && !s.includes(' ')) return `https://${s}`;
  return '';
}

function showToast(msg, tone = 'info', ms = 3800) {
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
    .lx-grid-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 10px; }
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

function createInitialState(appState) {
  return {
    isAdmin: Boolean(appState?.isAdmin),
    passExpiresText: getPassRemainingText(appState),
    apiKey: loadSharedKey(),
    mapsApiKey: lsGet(LEADIX_MAPS_KEY_LS),
    showKeyPanel: false,
    showGuide: false,
    showSavedPanel: false,
    // Form controls
    area: 'Cumilla',
    niche: 'Education & Coaching Center',
    leadCount: 15,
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
    savedCampaigns: loadSavedCampaigns(),
    viewMode: 'grid', // 'grid' | 'table'
    filterMode: 'all', // all | phone | whatsapp | no-web | web | fb | saved
    searchText: '',
    busy: false,
    busyLabel: '',
    busyPct: 0,
  };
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
    showToast('বলুন আপনার কী ধরনের লিড দরকার... শেষ হলে আবার Mic বাটনে ক্লিক করুন।', 'info', 4500);
    renderUi();
  } catch {
    showToast('মাইক্রোফোন পারমিশন পাওয়া যায়নি। ব্রাউজারে Mic allow করুন।', 'error');
  }
}

// ---------- LIVE LEAD GENERATION (Gemini Google Search Grounding) ----------
async function handleGenerateLeads() {
  if (!ctxState || ctxState.busy) return;
  if (!ctxState.apiKey) {
    ctxState.showKeyPanel = true;
    showToast('প্রথমে আপনার Google AI Studio Gemini API Key দিন।', 'error');
    renderUi();
    return;
  }
  const area = String(ctxState.area || '').trim();
  const niche = String(ctxState.niche || '').trim();
  const brief = String(ctxState.brief || '').trim();
  if (!area && !brief) {
    showToast('একটি এরিয়া বা ভয়েস/টেক্সট ব্রিফ লিখুন।', 'error');
    return;
  }

  ctxState.busy = true;
  ctxState.busyPct = 10;
  ctxState.busyLabel = 'অনলাইনে পাবলিক বিজনেস লিড খোঁজা হচ্ছে...';
  renderUi();

  try {
    const models = await discoverModels(ctxState.apiKey);
    const target = Math.max(5, Math.min(50, Number(ctxState.leadCount) || 15));
    const batchSize = 15;
    const batches = Math.ceil(target / batchSize);
    const collected = [];
    const seenKeys = new Set(ctxState.leads.map((l) => `${String(l.name || '').toLowerCase().trim()}`));
    const sourcesOut = [];

    for (let b = 0; b < batches; b += 1) {
      const need = Math.min(batchSize, target - collected.length);
      if (need <= 0) break;
      ctxState.busyPct = Math.round(15 + (b / batches) * 78);
      ctxState.busyLabel = batches > 1
        ? `গুগল থেকে লিড সংগ্রহ হচ্ছে (ব্যাচ ${b + 1}/${batches})...`
        : 'গুগল সার্চ থেকে রিয়েল লিড খোঁজা হচ্ছে...';
      renderUi();

      const excludeList = [...collected.map((x) => x.name), ...ctxState.leads.slice(0, 20).map((x) => x.name)]
        .filter(Boolean).slice(0, 35).join(', ');

      const fieldsWanted = [
        'name (exact business/institution name)',
        'category (specific type)',
        'address (street/area/city)',
        ctxState.wantPhone ? 'phone (public phone number if found, else "")' : null,
        ctxState.wantWhatsApp ? 'whatsapp (public WhatsApp number if explicitly listed, else "")' : null,
        ctxState.wantWebsite ? 'website (official URL if found, else "")' : null,
        ctxState.wantFacebook ? 'facebook (Facebook page URL if found, else "")' : null,
        ctxState.wantEmail ? 'email (public email if found, else "")' : null,
        'rating (public Google/FB rating string like "4.7" if found, else "")',
        ctxState.wantOpportunity ? 'opportunity (1 short sales tip e.g. "No website - pitch Web Dev", "Active FB - pitch Reels/Ads")' : null,
        'notes (1 short factual detail)',
      ].filter(Boolean);

      const prompt = [
        `Use Google Search to find ${need} REAL, currently existing, publicly listed businesses/organizations matching:`,
        `- Area / Location: ${area || 'As requested in brief'}`,
        `- Niche / Category: ${niche || 'As requested in brief'}`,
        brief ? `- User Specific Request: ${brief}` : '',
        excludeList ? `- DO NOT repeat any of these already-listed names: ${excludeList}` : '',
        `CRITICAL ACCURACY RULES:`,
        `- ONLY include REAL businesses found in Google Search results. NEVER invent or fabricate phone numbers, websites, emails, or Facebook links.`,
        `- If a phone number, WhatsApp, website, email, or Facebook page is NOT publicly found in search results, leave that field as empty string "".`,
        `- Return ONLY a valid JSON array (no markdown commentary) with objects containing: ${fieldsWanted.join(', ')}.`,
      ].filter(Boolean).join('\n');

      let batchText = '';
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
            lastErr = new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
            if ([400, 404, 429, 503].includes(res.status)) continue;
            throw lastErr;
          }
          const cand = data?.candidates?.[0];
          const text = (cand?.content?.parts || []).map((p) => p.text || '').join('').trim();
          const chunks = cand?.groundingMetadata?.groundingChunks || [];
          chunks.forEach((ch) => {
            if (ch?.web?.uri) sourcesOut.push({ title: ch.web.title || ch.web.uri, url: ch.web.uri });
          });
          if (text) {
            batchText = text;
            break;
          }
        } catch (err) {
          lastErr = err;
        }
      }

      if (!batchText && lastErr && !collected.length) {
        throw new Error(`সার্চ গ্রাউন্ডিং কল ব্যর্থ হয়েছে: ${lastErr.message}`);
      }

      const parsed = parseJsonArraySafe(batchText);
      parsed.forEach((raw) => {
        const name = String(raw?.name || '').trim();
        if (!name) return;
        const key = name.toLowerCase();
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        collected.push({
          id: uid(),
          name,
          category: String(raw?.category || niche || '').trim(),
          area: area || '',
          address: String(raw?.address || '').trim(),
          phone: String(raw?.phone || '').trim(),
          whatsapp: String(raw?.whatsapp || '').trim(),
          website: normalizeUrl(raw?.website),
          facebook: normalizeUrl(raw?.facebook),
          email: String(raw?.email || '').trim(),
          rating: String(raw?.rating || '').trim(),
          opportunity: String(raw?.opportunity || '').trim(),
          notes: String(raw?.notes || '').trim(),
          status: 'new',
          saved: false,
          createdAt: Date.now(),
        });
      });
    }

    if (!collected.length) {
      showToast('এই সার্চে কোনো নতুন লিড পাওয়া যায়নি। এরিয়া/ক্যাটাগরি পরিবর্তন করে আবার চেষ্টা করুন।', 'error', 4800);
      return;
    }

    ctxState.leads = [...collected, ...ctxState.leads];
    const uniqueSources = [];
    const sSet = new Set();
    sourcesOut.forEach((s) => { if (!sSet.has(s.url)) { sSet.add(s.url); uniqueSources.push(s); } });
    ctxState.sources = uniqueSources.slice(0, 12);
    persistCurrentLeads(ctxState.leads);
    showToast(`সফল! ${collected.length} টি নতুন রিয়েল লিড যুক্ত হয়েছে!`, 'success', 4800);
  } catch (err) {
    showToast(err?.message || 'লিড জেনারেশন করতে সমস্যা হয়েছে।', 'error', 5500);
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
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

function exportCsv(leads) {
  if (!leads.length) { showToast('এক্সপোর্ট করার মতো কোনো লিড নেই।', 'error'); return; }
  const headers = ['Name', 'Category', 'Area', 'Phone', 'WhatsApp', 'Website', 'Facebook', 'Email', 'Address', 'Rating', 'Status', 'Opportunity', 'Notes'];
  const rows = leads.map((l) => [
    l.name, l.category, l.area, l.phone, l.whatsapp, l.website, l.facebook, l.email, l.address, l.rating, l.status, l.opportunity, l.notes,
  ].map(csvCell).join(','));
  // UTF-8 BOM so Bangla text renders cleanly inside Microsoft Excel!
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
              <div style="font-size:10px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Leadix - AI Lead Generator &amp; Prospect Finder</div>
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
          ${s.showKeyPanel || !s.apiKey ? `
            <div class="lx-card" style="border-color:rgba(245,158,11,.5);background:rgba(245,158,11,.08);">
              <div class="lx-label"><span>🔑 Google AI Studio Gemini API Key</span></div>
              <input id="lx-key-input" type="password" class="lx-input" placeholder="AIza..." value="${esc(s.apiKey)}" />
              <div style="display:flex;gap:6px;margin-top:6px;">
                <button type="button" id="lx-btn-save-key" class="lx-btn lx-btn-primary" style="flex:1;padding:6px;">Save Key</button>
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="lx-btn lx-btn-ghost" style="padding:6px 9px;">Get Key ↗</a>
              </div>
              <div style="font-size:10px;opacity:.72;margin-top:5px;">* Cutix ও Captionix-এর সাথে শেয়ার করা একই কী। শুধু আপনার ব্রাউজারেই সেভ থাকে।</div>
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
              ${NICHE_PRESETS.slice(0, 5).map((n) => `<button type="button" class="lx-chip ${s.niche === n ? 'active' : ''}" data-lx-niche="${esc(n)}">${esc(n.split('&')[0].trim())}</button>`).join('')}
            </div>
          </div>

          <div class="lx-card">
            <div class="lx-label">
              <span>🎙 ভয়েস বা লিখে নির্দেশনা দিন</span>
              <button type="button" id="lx-btn-mic" class="lx-mic-btn ${s.recording ? 'recording' : ''}">
                ${s.recording ? '⏹ Stop' : (s.transcribingVoice ? '⏳...' : '🎙 Speak')}
              </button>
            </div>
            <textarea id="lx-brief" rows="3" class="lx-textarea" placeholder="যেমন: কুমিল্লা কান্দিরপাড় এলাকার কোচিং সেন্টার ও স্কুলের নাম, ফোন, হোয়াটসঅ্যাপ ও ফেসবুক পেজ দাও...">${esc(s.brief)}</textarea>
          </div>

          <div class="lx-card">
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
          <div style="font-size:10px;opacity:.68;line-height:1.45;">
            ℹ️ গুগলে পাবলিকলি থাকা তথ্য থেকেই লিড খোঁজা হয়। কোনো প্রাইভেট ডেটা স্ক্র্যাপ বা অনুমান করে নম্বর তৈরি করা হয় না।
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
            <input id="lx-search" type="text" class="lx-input" style="max-width:220px;" placeholder="🔍 Search leads..." value="${esc(s.searchText)}" />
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
            <div style="margin-left:auto;display:flex;gap:5px;flex-wrap:wrap;">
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
              <div style="font-size:12px;opacity:.7;margin-top:4px;max-width:440px;margin-left:auto;margin-right:auto;">
                বাম পাশে এরিয়া (যেমন <strong>Cumilla</strong>) ও ক্যাটাগরি (যেমন <strong>Education</strong>) দিয়ে অথবা <strong>🎙 Speak</strong> বাটনে ভয়েস বলে <strong>Find Real Leads Now</strong> ক্লিক করুন।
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
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:800;">${esc(l.name)}</div>
                          <div style="font-size:10.5px;opacity:.7;">${esc(l.category)} ${l.rating ? `· ⭐ ${esc(l.rating)}` : ''}</div>
                          ${!l.website ? `<span class="lx-badge" style="background:rgba(234,88,12,.14);color:#ea580c;margin-top:3px;">🔥 No Website Lead</span>` : ''}
                        </td>
                        <td>
                          ${l.phone ? `<div style="font-weight:700;"><a href="tel:${esc(cleanPhoneForDial(l.phone))}" style="color:inherit;text-decoration:none;">📞 ${esc(l.phone)}</a></div>` : '<span style="opacity:.45;">-</span>'}
                          ${l.whatsapp ? `<div style="font-size:11px;color:#16a34a;font-weight:700;">💬 ${esc(l.whatsapp)}</div>` : ''}
                          ${l.email ? `<div style="font-size:10.5px;opacity:.75;">✉ ${esc(l.email)}</div>` : ''}
                        </td>
                        <td>
                          <div style="display:flex;flex-wrap:wrap;gap:4px;">
                            ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;">WA ↗</a>` : ''}
                            ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">Web ↗</a>` : ''}
                            ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">FB ↗</a>` : ''}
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
                      ${l.phone ? `<a href="tel:${esc(cleanPhoneForDial(l.phone))}" class="lx-icon-btn">📞 Call</a>` : ''}
                      ${waUrl ? `<a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#16a34a;border-color:rgba(22,163,74,.35);">💬 WA</a>` : ''}
                      ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#0284c7;">🌐 Web</a>` : ''}
                      ${l.facebook ? `<a href="${esc(l.facebook)}" target="_blank" rel="noopener noreferrer" class="lx-icon-btn" style="color:#2563eb;">f FB</a>` : ''}
                      ${l.email ? `<a href="mailto:${esc(l.email)}" class="lx-icon-btn">✉ Email</a>` : ''}
                      <button type="button" data-lx-del="${l.id}" class="lx-icon-btn" style="margin-left:auto;color:#dc2626;" title="Delete">🗑</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}

          ${s.sources.length ? `
            <div class="lx-card">
              <div class="lx-label"><span>🔗 Google Search Sources (Verified Grounding)</span></div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${s.sources.map((src) => `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer" class="lx-chip" style="text-decoration:none;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(src.title)} ↗</a>`).join('')}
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
