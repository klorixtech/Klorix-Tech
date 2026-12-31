// KLORIX TECH - BuildPilot (Autonomous Website & Video Builder Agent)
// Ultra-simple, zero-clutter browser workspace:
//   - Single "Connect Key" modal (paste 1+ Gemini API keys, auto-discovers free models silently, zero model/role dropdowns!)
//   - Invisible task-aware free-model auto-router with silent failover (never exposes model names in UI)
//   - Dustbin / Reset button in top bar (clears project, video, chat & history while keeping connected API keys)
//   - Dual Autonomous Modes (auto-detected from Bengali or English prompt):
//       1. Website / App Builder: live interactive sandboxed preview (Desktop/Mobile) + Files & Code editor + HTML export
//       2. Video Studio Builder: multi-scene storyboard + real Gemini Free TTS voiceover + animated canvas preview
//          with word-highlighted captions + timeline + 1-click WebM video export!
//   - Live Voice Input (bn-BD / en-US) + Live Step Progress Checklist + Version Rollback History

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const KEYS_LS = 'klorix.buildpilot.keys.v2';
const LEGACY_KEYS_LS = 'klorix.agentix.keys.v1';
const FILES_LS = 'klorix.agentix.files.v1';
const VIDEO_LS = 'klorix.buildpilot.video.v1';
const HISTORY_LS = 'klorix.agentix.history.v1';
const FB_LS = 'klorix.agentix.firebase.v1';
const LOGS_LS = 'klorix.agentix.logs.v1';
const SHARED_GEMINI_KEY_LS = 'rms_key';

const V1BETA_BASE = 'https://generativelanguage.googleapis.com/v1beta/';

// Free-tier Gemini model cascades (auto-picked silently per task, never exposed in UI!)
const FREE_MODEL_ROUTES = {
  code: ['gemini-4-hydrogen', 'gemini-helium', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'],
  plan: ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'],
  refine: ['gemini-helium', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'],
  tts: ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'],
};
// Models that reject deprecated temperature/top_p sampling parameters
const NO_SAMPLING_PARAMS = new Set(['gemini-4-hydrogen', 'gemini-helium', 'gemini-4-neon', 'gemini-4-argon', 'gemini-4-carbon']);

const DEFAULT_STARTER_FILES = {
  'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BuildPilot Preview</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="stage">
    <div class="badge">BuildPilot Studio</div>
    <h1>আপনার আইডিয়া লিখুন বা মুখে বলুন</h1>
    <p>ওয়েবসাইট, ল্যান্ডিং পেজ, ড্যাশবোর্ড অথবা ভয়েসওভারসহ সম্পূর্ণ ভিডিও — আমি নিজেই তৈরি করে এখানে লাইভ দেখাব।</p>
    <div class="chips">
      <span>🌐 ওয়েবসাইট ও অ্যাপ</span>
      <span>🎬 ভয়েসওভারসহ ভিডিও</span>
      <span>✨ অটো ডিজাইন পলিশ</span>
    </div>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
  'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, sans-serif;
  min-height: 100vh; display: grid; place-items: center; padding: 24px;
  background: radial-gradient(circle at 20% 20%, #0ea5e922, transparent 45%),
              radial-gradient(circle at 80% 80%, #6366f124, transparent 45%),
              #071022;
  color: #f8fafc;
}
.stage {
  max-width: 640px; width: 100%; text-align: center; padding: 52px 32px;
  border-radius: 24px; border: 1px solid rgba(148,163,184,.2);
  background: rgba(15,23,42,.68); backdrop-filter: blur(16px);
  box-shadow: 0 30px 70px -24px rgba(14,165,233,.32);
}
.badge {
  display: inline-block; padding: 6px 14px; border-radius: 999px;
  font-size: 12px; font-weight: 800; letter-spacing: .04em;
  background: rgba(99,102,241,.22); color: #a5b4fc; margin-bottom: 18px;
}
h1 { font-size: clamp(26px, 4.2vw, 40px); font-weight: 900; line-height: 1.25; }
p { margin-top: 14px; color: #cbd5e1; font-size: 15px; line-height: 1.7; }
.chips { margin-top: 26px; display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
.chips span {
  padding: 8px 14px; border-radius: 12px; font-size: 12.5px; font-weight: 700;
  background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
}`,
  'app.js': `// Ready for interactive features!`,
};

const QUICK_PROMPTS = [
  { label: '🌐 রেস্টুরেন্ট ওয়েবসাইট', text: 'একটি আধুনিক বাংলা রেস্টুরেন্ট ওয়েবসাইট তৈরি করো — হিরো সেকশন, মেনু কার্ড, অর্ডার ফর্ম ও মোবাইল রেসপন্সিভ ডিজাইনসহ।' },
  { label: '🎬 প্রোমো ভিডিও + ভয়েস', text: 'ডিজিটাল মার্কেটিং সার্ভিস নিয়ে একটি ৩০ সেকেন্ডের রিলস ভিডিও তৈরি করো বাংলা ভয়েসওভার ও হাইলাইটেড ক্যাপশনসহ।' },
  { label: '💼 পোর্টফোলিও সাইট', text: 'একজন ফ্রিল্যান্স ডিজাইনারের জন্য ক্লিন পোর্টফোলিও ওয়েবসাইট তৈরি করো — প্রজেক্ট গ্যালারি, সার্ভিস ও কন্টাক্ট সেকশনসহ।' },
  { label: '📊 সেলস ড্যাশবোর্ড', text: 'একটি ছোট ব্যবসার সেলস ও খরচ ট্র্যাকার ড্যাশবোর্ড অ্যাপ তৈরি করো যেখানে নতুন হিসাব যোগ করলে মোট লাভ-ক্ষতি অটো হিসাব হয়।' },
];

let ctxState = null;
let styleInjected = false;
let toastTimer = null;
let stopRequested = false;

// Live Voice-to-Text state
let liveRec = null;
let liveTimerId = null;
let liveStartedMs = 0;
let liveBaseText = '';
let liveFinalText = '';
let liveInterimText = '';

// Video Studio playback state (kept outside re-render for silky 60fps canvas!)
let videoRafId = null;
let videoAudioEl = null;
let videoPlaying = false;
let videoSceneIdx = 0;
let videoSceneStartMs = 0;
let videoSceneAudioUrls = {}; // { [sceneIndex]: objectUrl }
let videoRecording = false;
let availableModelsCache = new Map(); // apiKey -> Set<string>

function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
function lsDel(k) { try { localStorage.removeItem(k); } catch {} }
function uid() { return `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }
function fmtClock(sec) {
  const n = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

function showToast(msg, tone = 'info', ms = 3800) {
  let el = document.getElementById('agentix-toast-el');
  if (!el) {
    el = document.createElement('div');
    el.id = 'agentix-toast-el';
    el.className = 'agx-toast';
    document.body.appendChild(el);
  }
  const bg = tone === 'error'
    ? 'background:#dc2626;color:#fff;'
    : tone === 'success'
      ? 'background:#059669;color:#fff;'
      : 'background:#0f172a;color:#f8fafc;border:1px solid rgba(99,102,241,.5);';
  el.setAttribute('style', bg);
  el.textContent = String(msg || '');
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const e2 = document.getElementById('agentix-toast-el');
    if (e2) e2.style.display = 'none';
  }, ms);
}

// ---------- SIMPLE KEY STORAGE (SYNCED WITH CUTIX / SUBFLOW / REELS MAKER) ----------
function loadKeys() {
  const out = [];
  const seen = new Set();
  const pushKey = (k) => {
    const clean = String(k || '').trim();
    if (clean.length < 15 || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };
  try {
    const v2 = JSON.parse(lsGet(KEYS_LS) || '[]');
    if (Array.isArray(v2)) v2.forEach(pushKey);
  } catch {}
  if (!out.length) {
    try {
      const v1 = JSON.parse(lsGet(LEGACY_KEYS_LS) || '[]');
      if (Array.isArray(v1)) {
        v1.forEach((item) => {
          if (item && (!item.provider || item.provider === 'gemini') && item.apiKey) pushKey(item.apiKey);
        });
      }
    } catch {}
  }
  const shared = lsGet(SHARED_GEMINI_KEY_LS).trim();
  if (shared) pushKey(shared);
  return out;
}
function saveKeys(list) {
  const clean = [...new Set(list.map((k) => String(k || '').trim()).filter((k) => k.length >= 15))].slice(0, 8);
  lsSet(KEYS_LS, JSON.stringify(clean));
  if (clean[0]) lsSet(SHARED_GEMINI_KEY_LS, clean[0]);
  return clean;
}
function loadFiles() {
  try {
    const obj = JSON.parse(lsGet(FILES_LS) || '{}');
    if (obj && typeof obj === 'object' && Object.keys(obj).length) return obj;
  } catch {}
  return { ...DEFAULT_STARTER_FILES };
}
function saveFiles(obj) { lsSet(FILES_LS, JSON.stringify(obj)); }
function loadVideoProject() {
  try {
    const obj = JSON.parse(lsGet(VIDEO_LS) || 'null');
    if (obj && Array.isArray(obj.scenes) && obj.scenes.length) return obj;
  } catch {}
  return null;
}
function saveVideoProject(obj) {
  if (obj) lsSet(VIDEO_LS, JSON.stringify(obj));
  else lsDel(VIDEO_LS);
}
function loadHistory() {
  try { return JSON.parse(lsGet(HISTORY_LS) || '[]') || []; } catch { return []; }
}
function saveHistory(list) { lsSet(HISTORY_LS, JSON.stringify(list.slice(0, 15))); }
function loadLogs() {
  try { return JSON.parse(lsGet(LOGS_LS) || '[]') || []; } catch { return []; }
}
function saveLogs(list) { lsSet(LOGS_LS, JSON.stringify(list.slice(-60))); }

function getAccessBadgeText(appState) {
  if (!appState) return '';
  if (appState.isAdmin) return 'ADMIN FREE';
  const own = appState.ownMember;
  if (own && own.status === 'approved' && own.memberTier !== 'community') return 'MEMBER FREE';
  const uidStr = String(appState.user?.uid || '').trim();
  const emailStr = String(appState.user?.email || '').trim().toLowerCase();
  const inRoster = (Array.isArray(appState.members) ? appState.members : []).some((m) => {
    if (!m || m.memberTier === 'community' || (m.status && m.status !== 'approved')) return false;
    return (uidStr && (m.id === uidStr || m.uid === uidStr)) || (emailStr && String(m.email || '').trim().toLowerCase() === emailStr);
  });
  if (inRoster) return 'MEMBER FREE';
  const orders = Array.isArray(appState.orders) ? appState.orders : [];
  const now = Date.now();
  const valid = orders
    .filter((o) => String(o.serviceId || '') === 'tool_inhouse_agentix' && ['delivered', 'processing', 'paid'].includes(String(o.status || '').toLowerCase()))
    .map((o) => {
      const raw = o.updatedAt || o.createdAt;
      const ms = raw?.toMillis ? raw.toMillis() : (raw?.seconds ? raw.seconds * 1000 : Date.parse(raw || '') || 0);
      return ms + 30 * 24 * 60 * 60 * 1000;
    })
    .filter((exp) => exp > now)
    .sort((a, b) => b - a);
  if (valid.length) return `PRO · ${Math.max(1, Math.ceil((valid[0] - now) / 86400000))}d left`;
  return '';
}

function createInitialState(appState) {
  const files = loadFiles();
  const video = loadVideoProject();
  return {
    badgeText: getAccessBadgeText(appState),
    keys: loadKeys(),
    keyCursor: 0,
    files,
    activeFile: Object.keys(files)[0] || 'index.html',
    videoProject: video,
    mode: video ? 'video' : 'web', // 'web' | 'video'
    history: loadHistory(),
    logs: loadLogs(),
    firebaseRaw: lsGet(FB_LS),
    panel: 'preview', // 'preview' | 'code' | 'history'
    previewDevice: 'desktop', // 'desktop' | 'mobile'
    prompt: '',
    voiceLang: 'bn-BD',
    recording: false,
    micElapsedSec: 0,
    running: false,
    steps: [], // [{ label, status: 'pending'|'active'|'done'|'err' }]
    // Modals / Popovers
    showKeyModal: false,
    keyDraft: '',
    keyConnecting: false,
    keyError: '',
    showFbInsideModal: false,
    confirmReset: false,
  };
}

function ensureStyles() {
  if (styleInjected) return;
  styleInjected = true;
  const st = document.createElement('style');
  st.id = 'klorix-agentix-styles';
  st.textContent = `
    body.klorix-agentix-fullscreen { overflow: hidden !important; }
    body.klorix-agentix-fullscreen footer,
    body.klorix-agentix-fullscreen #site-footer,
    body.klorix-agentix-fullscreen #floating-whatsapp-btn,
    body.klorix-agentix-fullscreen #whatsapp-float-btn,
    body.klorix-agentix-fullscreen .whatsapp-float { display: none !important; }
    .agx-shell {
      position: fixed; top: 64px; left: 0; right: 0; bottom: 0; height: calc(100dvh - 64px);
      z-index: 30; display: flex; flex-direction: column; overflow: hidden;
      background: #f1f5f9; color: #0f172a; font-family: 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif;
    }
    @media (min-width: 640px) { .agx-shell { top: 74px; height: calc(100dvh - 74px); } }
    html.dark .agx-shell { background: #050b18; color: #f1f5f9; }
    .agx-topbar {
      height: 54px; flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between;
      gap: 8px; padding: 0 12px; border-bottom: 1px solid rgba(15,23,42,.1);
      background: rgba(255,255,255,.97); backdrop-filter: blur(12px);
    }
    html.dark .agx-topbar { background: rgba(9,16,36,.97); border-color: rgba(148,163,184,.16); }
    .agx-subbar {
      padding: 7px 12px; border-bottom: 1px solid rgba(15,23,42,.1); display: flex;
      align-items: center; justify-content: space-between; gap: 8px;
      background: rgba(255,255,255,.85); color: #0f172a;
    }
    html.dark .agx-subbar { background: rgba(15,23,42,.88); color: #f1f5f9; border-color: rgba(148,163,184,.16); }
    .agx-timeline-col {
      background: rgba(255,255,255,.7); border-radius: 14px; border: 1px solid rgba(15,23,42,.08);
    }
    html.dark .agx-timeline-col { background: rgba(15,23,42,.65); border-color: rgba(148,163,184,.16); }
    .agx-hist-card {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 10px 12px; border-radius: 12px; background: #fff; border: 1px solid rgba(15,23,42,.1);
    }
    html.dark .agx-hist-card { background: #0f172a; border-color: rgba(148,163,184,.18); }
    .agx-files-col { background: #f8fafc; border-right: 1px solid rgba(15,23,42,.1); }
    html.dark .agx-files-col { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .agx-grid {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 380px minmax(0, 1fr); overflow: hidden;
    }
    .agx-col {
      display: flex; flex-direction: column; min-height: 0; overflow: hidden;
      border-right: 1px solid rgba(15,23,42,.1); background: #fff;
    }
    html.dark .agx-col { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .agx-col:last-child { border-right: 0; background: #e8eef5; }
    html.dark .agx-col:last-child { background: #060d1f; }
    .agx-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px; }
    .agx-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      border-radius: 10px; padding: 6px 11px; font-size: 11.5px; font-weight: 800;
      border: 1px solid transparent; cursor: pointer; white-space: nowrap; text-decoration: none;
      transition: transform .12s ease, opacity .12s ease, background .12s ease;
    }
    .agx-btn:hover:not(:disabled) { transform: translateY(-1px); }
    .agx-btn:disabled { opacity: .5; cursor: not-allowed; }
    .agx-btn-pri {
      background: linear-gradient(135deg, #4f46e5, #0891b2); color: #fff;
      box-shadow: 0 8px 18px -8px rgba(79,70,229,.6);
    }
    .agx-btn-ghost {
      background: rgba(15,23,42,.05); color: #1e293b; border-color: rgba(15,23,42,.12);
    }
    html.dark .agx-btn-ghost { background: rgba(148,163,184,.1); color: #e2e8f0; border-color: rgba(148,163,184,.2); }
    .agx-btn-danger {
      background: rgba(220,38,38,.09); color: #dc2626; border-color: rgba(220,38,38,.24);
    }
    .agx-btn-key {
      background: rgba(245,158,11,.13); color: #b45309; border-color: rgba(245,158,11,.35);
    }
    html.dark .agx-btn-key { color: #fcd34d; background: rgba(245,158,11,.16); }
    .agx-btn-key.ok {
      background: rgba(16,185,129,.12); color: #047857; border-color: rgba(16,185,129,.35);
    }
    html.dark .agx-btn-key.ok { color: #6ee7b7; background: rgba(16,185,129,.15); }
    .agx-tab {
      border-radius: 8px; padding: 5px 10px; font-size: 11px; font-weight: 800; cursor: pointer;
      border: 1px solid transparent; background: transparent; color: #475569; white-space: nowrap;
    }
    html.dark .agx-tab { color: #94a3b8; }
    .agx-tab.active { background: #4f46e5; color: #fff; }
    .agx-input, .agx-textarea {
      width: 100%; border-radius: 10px; border: 1px solid rgba(15,23,42,.15);
      background: #fff; color: #0f172a; padding: 9px 11px; font-size: 12.5px; font-weight: 600; outline: none;
    }
    html.dark .agx-input, html.dark .agx-textarea {
      background: #0f172a; color: #f1f5f9; border-color: rgba(148,163,184,.25);
    }
    .agx-input:focus, .agx-textarea:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,.14); }
    .agx-code {
      width: 100%; height: 100%; border: 0; outline: 0; resize: none; padding: 14px;
      font-family: ui-monospace, 'Fira Code', Menlo, monospace; font-size: 12.5px; line-height: 1.55;
      background: #0b1120; color: #e2e8f0; tab-size: 2;
    }
    .agx-log {
      padding: 10px 12px; border-radius: 12px; font-size: 12px; line-height: 1.55; margin-bottom: 9px;
      border: 1px solid rgba(15,23,42,.08); background: #f8fafc;
    }
    html.dark .agx-log { background: rgba(15,23,42,.8); border-color: rgba(148,163,184,.16); }
    .agx-log.user { border-left: 3px solid #6366f1; background: rgba(99,102,241,.07); }
    .agx-log.agent { border-left: 3px solid #10b981; }
    .agx-log.err { border-left: 3px solid #dc2626; background: rgba(220,38,38,.06); }
    .agx-steps {
      margin-bottom: 10px; padding: 10px 12px; border-radius: 12px;
      background: rgba(79,70,229,.06); border: 1px solid rgba(99,102,241,.22);
      display: flex; flex-direction: column; gap: 6px; font-size: 11.5px; font-weight: 700;
    }
    .agx-step { display: flex; align-items: center; gap: 7px; }
    .agx-step.done { color: #059669; }
    html.dark .agx-step.done { color: #34d399; }
    .agx-step.active { color: #4f46e5; }
    html.dark .agx-step.active { color: #a5b4fc; }
    .agx-step.pending { opacity: .55; }
    .agx-step.err { color: #dc2626; }
    .agx-chip {
      display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border-radius: 10px;
      font-size: 11px; font-weight: 700; cursor: pointer; border: 1px solid rgba(15,23,42,.12);
      background: #fff; color: #1e293b; text-align: left;
    }
    html.dark .agx-chip { background: rgba(15,23,42,.85); color: #e2e8f0; border-color: rgba(148,163,184,.2); }
    .agx-chip:hover { border-color: #6366f1; color: #4f46e5; }
    .agx-mic {
      border-radius: 9px; padding: 5px 9px; font-size: 11px; font-weight: 800; cursor: pointer;
      border: 1.5px solid rgba(99,102,241,.4); background: rgba(99,102,241,.09); color: #4f46e5;
    }
    html.dark .agx-mic { color: #a5b4fc; }
    .agx-mic.recording { background: #dc2626; color: #fff; border-color: #dc2626; }
    .agx-preview-frame {
      width: 100%; height: 100%; border: 0; background: #fff; border-radius: 14px;
      box-shadow: 0 20px 50px -18px rgba(2,6,23,.32);
    }
    .agx-code-split {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 200px minmax(0, 1fr); overflow: hidden;
    }
    .agx-file-btn {
      width: 100%; display: flex; align-items: center; gap: 6px; text-align: left;
      padding: 7px 9px; border-radius: 8px; font-size: 11.5px; font-weight: 700;
      border: 0; background: transparent; color: inherit; cursor: pointer;
    }
    .agx-file-btn.active { background: rgba(79,70,229,.15); color: #4f46e5; }
    html.dark .agx-file-btn.active { color: #a5b4fc; }
    .agx-modal-bg {
      position: fixed; inset: 0; z-index: 60; background: rgba(2,6,23,.6); backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .agx-modal {
      width: 100%; max-width: 430px; border-radius: 18px; padding: 20px;
      background: #fff; color: #0f172a; border: 1px solid rgba(15,23,42,.1);
      box-shadow: 0 30px 80px -20px rgba(2,6,23,.48); display: flex; flex-direction: column; gap: 12px;
    }
    html.dark .agx-modal { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,.2); }
    .agx-video-wrap {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: minmax(260px, 1fr) 310px;
      gap: 12px; padding: 12px; overflow: hidden;
    }
    .agx-video-stage {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 10px; min-height: 0; overflow: hidden;
    }
    .agx-scene-card {
      padding: 9px 10px; border-radius: 11px; border: 1.5px solid rgba(15,23,42,.09);
      background: #fff; cursor: pointer; margin-bottom: 8px;
    }
    html.dark .agx-scene-card { background: #0f172a; border-color: rgba(148,163,184,.18); }
    .agx-scene-card.active { border-color: #6366f1; box-shadow: 0 6px 18px -8px rgba(99,102,241,.4); }
    .agx-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 9999;
      padding: 10px 16px; border-radius: 12px; font-size: 12px; font-weight: 700;
      box-shadow: 0 16px 38px rgba(2,6,23,.4); pointer-events: none; max-width: 92vw; text-align: center;
    }
    @media (max-width: 1024px) {
      body.klorix-agentix-fullscreen { overflow: auto !important; }
      .agx-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 64px); margin-top: 64px; overflow: visible; }
      .agx-grid { grid-template-columns: 1fr; overflow: visible; }
      .agx-col { border-right: 0; border-bottom: 1px solid rgba(15,23,42,.12); min-height: 360px; }
      .agx-video-wrap { grid-template-columns: 1fr; overflow: visible; }
      .agx-code-split { grid-template-columns: 1fr; }
    }
  `;
  document.head.appendChild(st);
}

// ---------- LIVE VOICE INPUT ----------
function stopLiveTimer() { if (liveTimerId) { clearInterval(liveTimerId); liveTimerId = null; } }
function stopLiveRecognition() {
  if (liveRec) { try { liveRec.onend = null; liveRec.stop(); } catch {} liveRec = null; }
}
function toggleVoice() {
  if (!ctxState) return;
  if (ctxState.recording) {
    stopLiveTimer(); stopLiveRecognition();
    const text = [liveBaseText, liveFinalText, liveInterimText].filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
    if (text) ctxState.prompt = text;
    ctxState.recording = false; ctxState.micElapsedSec = 0;
    renderUi(); return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { showToast('লাইভ ভয়েসের জন্য Google Chrome বা Edge ব্যবহার করুন।', 'error'); return; }
  liveBaseText = String(ctxState.prompt || '').trim();
  liveFinalText = ''; liveInterimText = '';
  const sr = new SR();
  sr.continuous = true; sr.interimResults = true; sr.lang = ctxState.voiceLang || 'bn-BD';
  sr.onresult = (ev) => {
    let f = '', it = '';
    for (let i = 0; i < ev.results.length; i++) {
      const c = String(ev.results[i]?.[0]?.transcript || '');
      if (ev.results[i].isFinal) f += `${c} `; else it += c;
    }
    liveFinalText = f.trim(); liveInterimText = it.trim();
    const combined = [liveBaseText, liveFinalText, liveInterimText].filter(Boolean).join(' ').trim();
    ctxState.prompt = combined;
    const ta = document.getElementById('agx-prompt');
    if (ta) { ta.value = combined; ta.scrollTop = ta.scrollHeight; }
  };
  sr.onend = () => {
    if (ctxState?.recording && liveRec === sr) {
      liveBaseText = [liveBaseText, liveFinalText].filter(Boolean).join(' ').trim();
      liveFinalText = ''; liveInterimText = '';
      try { sr.start(); } catch {}
    }
  };
  liveRec = sr; liveStartedMs = Date.now();
  ctxState.recording = true; ctxState.micElapsedSec = 0;
  try {
    sr.start();
    liveTimerId = setInterval(() => {
      if (!ctxState?.recording) return stopLiveTimer();
      ctxState.micElapsedSec = Math.floor((Date.now() - liveStartedMs) / 1000);
      const b = document.getElementById('agx-btn-mic');
      if (b) b.textContent = `● ${fmtClock(ctxState.micElapsedSec)}`;
    }, 500);
    renderUi();
  } catch (err) {
    stopLiveTimer(); stopLiveRecognition(); ctxState.recording = false;
    showToast(err?.message || 'ভয়েস চালু হয়নি।', 'error'); renderUi();
  }
}

// ---------- SILENT MODEL DISCOVERY & SMART FREE-TIER AUTO-ROUTER ----------
async function discoverModels(apiKey) {
  if (availableModelsCache.has(apiKey)) return availableModelsCache.get(apiKey);
  try {
    const res = await fetch(`${V1BETA_BASE}models?pageSize=100&key=${encodeURIComponent(apiKey)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = String(data?.error?.message || `HTTP ${res.status}`);
      if (res.status === 400 || res.status === 403 || /api[_\s]?key/i.test(msg)) {
        throw new Error('এই API Key-টি সঠিক নয়। দয়া করে Google AI Studio থেকে কপি করা সঠিক Key বসান।');
      }
      return null;
    }
    const set = new Set();
    (data.models || []).forEach((m) => {
      const name = String(m.name || '').replace(/^models\//, '');
      if (name) set.add(name);
    });
    if (set.size) availableModelsCache.set(apiKey, set);
    return set.size ? set : null;
  } catch (err) {
    if (err?.message?.includes('API Key')) throw err;
    return null;
  }
}

function pickCandidateModels(taskType, discoveredSet) {
  const preferred = FREE_MODEL_ROUTES[taskType] || FREE_MODEL_ROUTES.code;
  if (!discoveredSet || !discoveredSet.size) return preferred;
  const available = preferred.filter((m) => discoveredSet.has(m));
  if (available.length) return available;
  // Soft fallback: any non-deprecated free flash/lite/pro model available on the key
  if (taskType !== 'tts') {
    const extra = [...discoveredSet].filter((m) =>
      /gemini/i.test(m) &&
      !/embedding|imagen|veo|lyria|tts|audio|live|transcribe|robotics|computer|deep-research|1\.5|2\.0-flash|2\.0-pro|pro-image|nano-banana|genie|omni/i.test(m)
    );
    if (extra.length) return [...extra.slice(0, 3), ...preferred];
  }
  return preferred;
}

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  const chunks = [];
  steps.forEach((st) => {
    if (st?.type === 'model_output' && Array.isArray(st.content)) {
      st.content.forEach((c) => { if (c?.type === 'text' && c.text) chunks.push(c.text); });
    }
  });
  return chunks.join('').trim();
}

async function callSmartFreeGemini(systemPrompt, userPrompt, taskType = 'code') {
  const keys = ctxState.keys.filter((k) => k && k.length >= 15);
  if (!keys.length) throw new Error('প্রথমে উপরের Connect Key বাটন থেকে একটি Gemini API Key কানেক্ট করুন।');

  const start = ctxState.keyCursor % keys.length;
  const orderedKeys = [...keys.slice(start), ...keys.slice(0, start)];
  ctxState.keyCursor = (ctxState.keyCursor + 1) % keys.length;

  let lastErr = null;
  for (const apiKey of orderedKeys) {
    const discovered = await discoverModels(apiKey).catch(() => null);
    const models = pickCandidateModels(taskType, discovered);

    for (const model of models) {
      // 1) Try modern Interactions API (v1beta/interactions)
      try {
        const res = await fetch(`${V1BETA_BASE}interactions?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            system_instruction: systemPrompt,
            input: userPrompt,
            response_format: { type: 'text', mime_type: 'application/json' },
            store: false,
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          const text = extractInteractionText(data);
          if (text) return text;
        } else {
          const errData = await res.json().catch(() => ({}));
          const errMsg = String(errData?.error?.message || '');
          if (res.status === 400 && /api[_\s]?key/i.test(errMsg)) {
            throw new Error('আপনার API Key-টি অকার্যকর। নতুন Key কানেক্ট করুন।');
          }
          // Fall through silently to generateContent for this model
        }
      } catch (e) {
        if (e?.message?.includes('অকার্যকর')) throw e;
      }

      // 2) Seamless fallback to generateContent API (zero sampling params for Gemini 4 / Helium!)
      try {
        const genCfg = NO_SAMPLING_PARAMS.has(model)
          ? { responseMimeType: 'application/json', maxOutputTokens: 16384 }
          : { responseMimeType: 'application/json', temperature: 0.35, maxOutputTokens: 16384 };
        const res = await fetch(`${V1BETA_BASE}models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: genCfg,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          lastErr = new Error(data?.error?.message || `HTTP ${res.status}`);
          continue;
        }
        const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        if (text) return text;
      } catch (err) {
        lastErr = err;
      }
    }
  }
  const raw = String(lastErr?.message || '');
  if (/quota|429|resource_exhausted/i.test(raw)) {
    throw new Error('ফ্রি লিমিট সাময়িকভাবে শেষ হয়ে গেছে। কয়েক সেকেন্ড পরে চেষ্টা করুন অথবা আরেকটি Key যোগ করুন।');
  }
  if (/api[_\s]?key|permission|403/i.test(raw)) {
    throw new Error('API Key-টি সঠিক নয়। Connect Key থেকে আবার যাচাই করুন।');
  }
  throw new Error('এই মুহূর্তে রেসপন্স পাওয়া যায়নি। ইন্টারনেট চেক করে আবার চেষ্টা করুন।');
}

// Wrap raw 24kHz mono 16-bit PCM into a playable WAV Blob (only for legacy 2.5 TTS fallback)
function pcmBase64ToWavBlob(b64, sampleRate = 24000) {
  const bin = atob(b64);
  const pcmLen = bin.length;
  const buf = new ArrayBuffer(44 + pcmLen);
  const view = new DataView(buf);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + pcmLen, true);
  writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, pcmLen, true);
  const out = new Uint8Array(buf, 44);
  for (let i = 0; i < pcmLen; i++) out[i] = bin.charCodeAt(i);
  return new Blob([buf], { type: 'audio/wav' });
}

function base64ToBlob(b64, mime = 'audio/wav') {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// Generate real WAV voiceover audio via Gemini Free TTS (silently falls back between free TTS models)
async function generateSceneVoiceoverBlob(text, lang = 'bn-BD') {
  const cleanText = String(text || '').trim();
  if (!cleanText) return null;
  const keys = ctxState.keys.filter((k) => k && k.length >= 15);
  if (!keys.length) return null;

  for (const apiKey of keys) {
    // 1) Modern Gemini 3.8 TTS via Interactions API (returns complete WAV file directly!)
    for (const model of ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']) {
      try {
        const res = await fetch(`${V1BETA_BASE}interactions?key=${encodeURIComponent(apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            input: [{
              type: 'text',
              text: cleanText,
              annotations: [{ type: 'speech_metadata', style: 'Warm, clear, engaging narrator' }],
            }],
            response_format: { type: 'audio' },
            generation_config: { speech_config: [{ language: lang, voice: 'Kore' }] },
            store: false,
          }),
        });
        if (!res.ok) continue;
        const data = await res.json().catch(() => ({}));
        const b64 = data?.output_audio?.data || '';
        if (b64) return base64ToBlob(b64, data?.output_audio?.mime_type || 'audio/wav');
      } catch {}
    }

    // 2) Fallback: gemini-2.5-flash-preview-tts (returns raw PCM L16 -> wrap with WAV header)
    try {
      const res = await fetch(`${V1BETA_BASE}models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Read aloud clearly and naturally: ${cleanText}` }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json().catch(() => ({}));
      const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (part?.inlineData?.data) {
        const mime = String(part.inlineData.mimeType || '');
        if (/wav/i.test(mime)) return base64ToBlob(part.inlineData.data, 'audio/wav');
        const rate = Number((mime.match(/rate=(\d+)/i) || [])[1] || 24000);
        return pcmBase64ToWavBlob(part.inlineData.data, rate);
      }
    } catch {}
  }
  return null;
}

function parseAgentJson(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(s); } catch {}
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    const slice = s.slice(a, b + 1);
    try { return JSON.parse(slice); } catch {}
    try { return JSON.parse(slice.replace(/,\s*([}\]])/g, '$1')); } catch {}
  }
  return null;
}

function pushLog(role, text) {
  ctxState.logs.push({ id: uid(), role, text, ts: Date.now() });
  if (ctxState.logs.length > 60) ctxState.logs = ctxState.logs.slice(-60);
  saveLogs(ctxState.logs);
}

function snapshotHistory(label) {
  ctxState.history.unshift({
    id: uid(),
    label: String(label || 'Saved version').slice(0, 56),
    ts: Date.now(),
    mode: ctxState.mode,
    files: JSON.parse(JSON.stringify(ctxState.files)),
    videoProject: ctxState.videoProject ? JSON.parse(JSON.stringify(ctxState.videoProject)) : null,
  });
  saveHistory(ctxState.history);
}

function detectVideoIntent(prompt) {
  return /(ভিডিও|রিলস|রিল|শর্টস|শর্ট|ভয়েস\s*ওভার|ভয়েসওভার|অ্যানিমেশন|এক্সপ্লেইনার|প্রোমো\s*ভিডিও|\bvideo\b|\breels?\b|\bshorts?\b|\btiktok\b|\bvoice\s*over\b|\bvoiceover\b|\banimation\b|\bexplainer\b|\byoutube\s+video\b|\bpromo\s+video\b)/i.test(String(prompt || ''));
}

function updateSteps(list) {
  if (!ctxState) return;
  ctxState.steps = list;
  renderUi();
}
function setStep(idx, status, label) {
  if (!ctxState?.steps?.[idx]) return;
  ctxState.steps[idx].status = status;
  if (label) ctxState.steps[idx].label = label;
  renderUi();
}

// ---------- COMPLETE VIDEO AGENT PIPELINE ----------
async function runVideoAgent(userGoal) {
  updateSteps([
    { label: 'ভিডিওর বিষয় ও স্ক্রিপ্ট প্ল্যান করছি...', status: 'active' },
    { label: 'প্রতিটি সিনের ভয়েসওভার তৈরি করছি', status: 'pending' },
    { label: 'ক্যাপশন ও লাইভ ভিডিও প্রিভিউ সাজাচ্ছি', status: 'pending' },
  ]);

  const sys = [
    'You are BuildPilot Video Director. Create a complete, punchy, ready-to-render short video storyboard in JSON.',
    'Match the language of the user prompt (if Bengali, write headlines, captions and narration in natural, crisp Bengali).',
    'Output ONLY valid JSON in this exact shape (no markdown fences):',
    '{"title":"Video Title","aspect":"9:16","lang":"bn-BD","scenes":[{"headline":"Short bold title","caption":"Punchy subtitle text shown on screen","narration":"Natural spoken voiceover sentence (1-2 short sentences)","duration":5,"emoji":"🚀","bg1":"#0f172a","bg2":"#1e3a8a","accent":"#38bdf8"}]}',
    'Create 4 to 6 cohesive scenes. Keep narration smooth and natural so TTS reads it cleanly. Choose aspect "9:16" for reels/shorts/tiktok, "16:9" for youtube/landscape/explainer, or "1:1" for square.',
  ].join('\n');

  const raw = await callSmartFreeGemini(sys, `Create a complete video for this request:\n${userGoal}`, 'plan');
  const parsed = parseAgentJson(raw);
  if (!parsed || !Array.isArray(parsed.scenes) || !parsed.scenes.length) {
    throw new Error('ভিডিও স্ক্রিপ্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।');
  }

  const project = {
    title: String(parsed.title || 'AI Video').slice(0, 80),
    aspect: ['9:16', '16:9', '1:1'].includes(parsed.aspect) ? parsed.aspect : '9:16',
    lang: /[\u0980-\u09FF]/.test(userGoal) ? 'bn-BD' : (parsed.lang || 'en-US'),
    scenes: parsed.scenes.slice(0, 8).map((sc, i) => ({
      headline: String(sc.headline || `Scene ${i + 1}`).slice(0, 70),
      caption: String(sc.caption || sc.narration || '').slice(0, 140),
      narration: String(sc.narration || sc.caption || '').slice(0, 260),
      duration: Math.max(3, Math.min(12, Number(sc.duration) || 5)),
      emoji: String(sc.emoji || '✨').slice(0, 4),
      bg1: /^#[0-9a-f]{3,8}$/i.test(sc.bg1 || '') ? sc.bg1 : '#0f172a',
      bg2: /^#[0-9a-f]{3,8}$/i.test(sc.bg2 || '') ? sc.bg2 : '#1e1b4b',
      accent: /^#[0-9a-f]{3,8}$/i.test(sc.accent || '') ? sc.accent : '#38bdf8',
      hasAudio: false,
    })),
  };

  setStep(0, 'done', `${project.scenes.length} টি সিনের স্ক্রিপ্ট তৈরি সম্পন্ন`);
  setStep(1, 'active', 'ভয়েসওভার জেনারেট করছি (0/' + project.scenes.length + ')...');

  // Revoke previous audio URLs
  Object.values(videoSceneAudioUrls).forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
  videoSceneAudioUrls = {};

  let audioGeneratedCount = 0;
  for (let i = 0; i < project.scenes.length; i++) {
    if (stopRequested) break;
    setStep(1, 'active', `ভয়েসওভার জেনারেট করছি (${i + 1}/${project.scenes.length})...`);
    const blob = await generateSceneVoiceoverBlob(project.scenes[i].narration, project.lang);
    if (blob) {
      videoSceneAudioUrls[i] = URL.createObjectURL(blob);
      project.scenes[i].hasAudio = true;
      audioGeneratedCount += 1;
      // Measure real audio duration so scene timing stays perfectly synced!
      try {
        const dur = await new Promise((resolve) => {
          const a = new Audio(videoSceneAudioUrls[i]);
          a.addEventListener('loadedmetadata', () => resolve(a.duration || 0), { once: true });
          a.addEventListener('error', () => resolve(0), { once: true });
          setTimeout(() => resolve(0), 2500);
        });
        if (dur > 1.2 && dur < 30) project.scenes[i].duration = Math.ceil((dur + 0.35) * 10) / 10;
      } catch {}
    }
  }

  setStep(1, 'done', audioGeneratedCount > 0
    ? `${audioGeneratedCount}/${project.scenes.length} টি সিনে আসল ভয়েসওভার যুক্ত হয়েছে`
    : 'ভয়েস প্রিভিউ রেডি (ব্রাউজার স্পিচ সাপোর্টসহ)');
  setStep(2, 'active', 'ভিডিও স্টুডিও ও টাইমলাইন প্রস্তুত করছি...');

  snapshotHistory(`Video: ${project.title.slice(0, 32)}`);
  ctxState.videoProject = project;
  ctxState.mode = 'video';
  ctxState.panel = 'preview';
  videoSceneIdx = 0;
  saveVideoProject(project);

  setStep(2, 'done', 'সম্পূর্ণ ভিডিও তৈরি! Play দিয়ে দেখুন অথবা Export করুন।');
  pushLog('agent', `“${project.title}” ভিডিও তৈরি সম্পন্ন হয়েছে (${project.scenes.length} টি সিন${audioGeneratedCount ? `, ${audioGeneratedCount} টি AI ভয়েসওভার` : ''})। এখন ডান পাশে Play করে দেখুন বা Export Video-তে ক্লিক করুন!`);
  showToast('সম্পূর্ণ ভিডিও তৈরি হয়েছে!', 'success');
}

// ---------- COMPLETE WEBSITE / APP AGENT PIPELINE ----------
async function runWebsiteAgent(userGoal) {
  updateSteps([
    { label: 'কাজটি বুঝে লেআউট ও ফিচার প্ল্যান করছি...', status: 'active' },
    { label: 'সম্পূর্ণ কোড ও ডিজাইন তৈরি করছি', status: 'pending' },
    { label: 'লাইভ প্রিভিউ আপডেট করছি', status: 'pending' },
  ]);

  const fileSnapshot = Object.entries(ctxState.files)
    .map(([path, content]) => `--- FILE: ${path} ---\n${String(content).slice(0, 12000)}`)
    .join('\n\n');
  const fbBlock = ctxState.firebaseRaw.trim()
    ? `\n\nOptional Firebase Config provided by user (wire via CDN ES modules if the app needs data storage):\n${ctxState.firebaseRaw.trim().slice(0, 1200)}`
    : '';

  const sys = [
    'You are BuildPilot, an autonomous senior web & app builder agent inside a live browser studio.',
    'Complete the user request fully with modern, responsive, accessible HTML, CSS, and JS.',
    'Match the language of the user request (if Bengali, write UI text in natural Bengali with Hind Siliguri/Plus Jakarta Sans fonts).',
    'Output ONLY valid JSON in this exact shape (no markdown fences, no commentary):',
    '{"summary":"1-2 short sentences describing what you built","files":{"index.html":"FULL HTML","styles.css":"FULL CSS","app.js":"FULL JS"},"deleteFiles":[]}',
    'Always write complete working code with real interactive features — never placeholders or TODOs.',
  ].join('\n');

  setStep(0, 'done', 'পরিকল্পনা সম্পন্ন');
  setStep(1, 'active', 'সম্পূর্ণ ওয়েবসাইট ও ইন্টারঅ্যাক্টিভ ফিচার লিখছি...');

  const raw = await callSmartFreeGemini(sys, `User request:\n${userGoal}${fbBlock}\n\nCurrent project files:\n${fileSnapshot || '(empty)'}`, 'code');
  const parsed = parseAgentJson(raw);
  if (!parsed || !parsed.files || typeof parsed.files !== 'object' || !Object.keys(parsed.files).length) {
    throw new Error('আউটপুট ঠিকভাবে তৈরি হয়নি। আরেকটু স্পষ্ট করে লিখে আবার চেষ্টা করুন।');
  }

  setStep(1, 'done', 'ফাইলগুলো তৈরি সম্পন্ন');
  setStep(2, 'active', 'লাইভ প্রিভিউ লোড করছি...');

  snapshotHistory(userGoal.slice(0, 36));
  const changed = [];
  Object.entries(parsed.files).forEach(([fname, content]) => {
    const cleanName = String(fname || '').replace(/^\/+/, '').trim();
    if (!cleanName || typeof content !== 'string') return;
    ctxState.files[cleanName] = content;
    changed.push(cleanName);
  });
  if (Array.isArray(parsed.deleteFiles)) {
    parsed.deleteFiles.forEach((df) => {
      const cleanName = String(df || '').replace(/^\/+/, '').trim();
      if (cleanName && ctxState.files[cleanName] !== undefined) delete ctxState.files[cleanName];
    });
  }
  if (!ctxState.files[ctxState.activeFile]) ctxState.activeFile = Object.keys(ctxState.files)[0] || 'index.html';
  saveFiles(ctxState.files);

  ctxState.mode = 'web';
  ctxState.panel = 'preview';
  setStep(2, 'done', 'লাইভ প্রিভিউ রেডি!');
  pushLog('agent', `${parsed.summary || 'কাজ সম্পন্ন হয়েছে!'} (আপডেট: ${changed.join(', ')})`);
  showToast('কাজ সম্পন্ন! লাইভ প্রিভিউ দেখুন।', 'success');
}

async function runAgent() {
  if (!ctxState || ctxState.running) return;
  const userGoal = String(ctxState.prompt || '').trim();
  if (!userGoal) { showToast('কী তৈরি করতে চান তা লিখুন বা ভয়েসে বলুন।', 'error'); return; }
  if (!ctxState.keys.length) {
    ctxState.showKeyModal = true;
    ctxState.keyError = '';
    renderUi();
    return;
  }

  stopRequested = false;
  stopVideoPlayback();
  ctxState.running = true;
  ctxState.prompt = '';
  pushLog('user', userGoal);
  renderUi();

  try {
    if (detectVideoIntent(userGoal)) {
      await runVideoAgent(userGoal);
    } else {
      await runWebsiteAgent(userGoal);
    }
  } catch (err) {
    if (ctxState?.steps?.length) {
      const activeIdx = ctxState.steps.findIndex((x) => x.status === 'active');
      if (activeIdx >= 0) ctxState.steps[activeIdx].status = 'err';
    }
    pushLog('err', String(err?.message || 'কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।'));
    showToast(err?.message || 'সমস্যা হয়েছে, আবার চেষ্টা করুন।', 'error', 5000);
  } finally {
    if (ctxState) {
      ctxState.running = false;
      renderUi();
    }
  }
}

// ---------- LIVE KEY VERIFICATION ----------
async function handleConnectKey() {
  if (!ctxState || ctxState.keyConnecting) return;
  const key = String(ctxState.keyDraft || '').trim();
  if (key.length < 15) {
    ctxState.keyError = 'Google AI Studio থেকে কপি করা সঠিক API Key পেস্ট করুন।';
    renderUi();
    return;
  }
  ctxState.keyConnecting = true;
  ctxState.keyError = '';
  renderUi();
  try {
    await discoverModels(key);
    ctxState.keys = saveKeys([...ctxState.keys, key]);
    ctxState.keyDraft = '';
    ctxState.keyConnecting = false;
    ctxState.showKeyModal = false;
    showToast('✓ API Key কানেক্ট হয়েছে! এখন কাজ শুরু করুন।', 'success');
  } catch (err) {
    ctxState.keyConnecting = false;
    ctxState.keyError = String(err?.message || 'Key যাচাই করা যায়নি।');
  }
  renderUi();
}

// ---------- VIDEO CANVAS RENDERER + PLAYBACK + EXPORT ----------
function getCanvasDims(aspect) {
  if (aspect === '16:9') return { w: 1280, h: 720 };
  if (aspect === '1:1') return { w: 720, h: 720 };
  return { w: 540, h: 960 };
}

function wrapCanvasLines(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawVideoFrame(canvas, project, sceneIdx, progress01) {
  if (!canvas || !project?.scenes?.length) return;
  const ctx = canvas.getContext('2d');
  const { w, h } = getCanvasDims(project.aspect);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const sc = project.scenes[Math.min(sceneIdx, project.scenes.length - 1)];
  const p = Math.max(0, Math.min(1, progress01 || 0));

  // Animated diagonal gradient background
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, sc.bg1 || '#0f172a');
  g.addColorStop(1, sc.bg2 || '#1e1b4b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient moving glow circles
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = sc.accent || '#38bdf8';
  ctx.beginPath();
  ctx.arc(w * (0.2 + p * 0.6), h * 0.25, Math.min(w, h) * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.arc(w * (0.8 - p * 0.5), h * 0.78, Math.min(w, h) * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top progress bar
  const total = project.scenes.length;
  const padX = w * 0.06;
  const barW = (w - padX * 2 - (total - 1) * 6) / total;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(padX + i * (barW + 6), 24, barW, 5);
    const fillPct = i < sceneIdx ? 1 : (i === sceneIdx ? p : 0);
    if (fillPct > 0) {
      ctx.fillStyle = sc.accent || '#38bdf8';
      ctx.fillRect(padX + i * (barW + 6), 24, barW * fillPct, 5);
    }
  }

  // Animated Hero Emoji / Visual Badge
  const pop = Math.min(1, p * 4.5);
  const scale = 0.78 + pop * 0.22 + Math.sin(p * Math.PI * 2) * 0.03;
  ctx.save();
  ctx.translate(w / 2, h * (project.aspect === '16:9' ? 0.27 : 0.31));
  ctx.scale(scale, scale);
  ctx.font = `${Math.round(Math.min(w, h) * 0.16)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(sc.emoji || '✨', 0, 0);
  ctx.restore();

  // Bold Headline
  ctx.save();
  ctx.fillStyle = '#ffffff';
  const headSize = Math.round(Math.min(w, h) * (project.aspect === '16:9' ? 0.072 : 0.082));
  ctx.font = `900 ${headSize}px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const headLines = wrapCanvasLines(ctx, sc.headline, w * 0.84).slice(0, 3);
  const headY = h * (project.aspect === '16:9' ? 0.44 : 0.45) + (1 - pop) * 20;
  ctx.globalAlpha = pop;
  headLines.forEach((ln, i) => ctx.fillText(ln, w / 2, headY + i * headSize * 1.24));
  ctx.restore();

  // Word-by-word Highlighted Subtitle Box
  const words = String(sc.caption || sc.narration || '').split(/\s+/).filter(Boolean);
  if (words.length) {
    const activeIdx = Math.min(words.length - 1, Math.floor(p * words.length));
    const subSize = Math.round(Math.min(w, h) * (project.aspect === '16:9' ? 0.043 : 0.05));
    ctx.font = `800 ${subSize}px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
    const boxY = h * (project.aspect === '16:9' ? 0.74 : 0.7);
    const lines = wrapCanvasLines(ctx, words.join(' '), w * 0.8);
    const showLines = lines.slice(0, 3);
    const boxH = showLines.length * subSize * 1.38 + 26;
    ctx.save();
    ctx.fillStyle = 'rgba(2,6,23,.68)';
    ctx.beginPath();
    ctx.roundRect(w * 0.08, boxY - 13, w * 0.84, boxH, 16);
    ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let globalWord = 0;
    showLines.forEach((ln, li) => {
      const lw = ctx.measureText(ln).width;
      let cursorX = (w - lw) / 2;
      const ly = boxY + li * subSize * 1.38;
      ln.split(/\s+/).forEach((wd) => {
        const isNow = globalWord === activeIdx;
        ctx.fillStyle = isNow ? (sc.accent || '#38bdf8') : (globalWord < activeIdx ? '#f8fafc' : 'rgba(241,245,249,.65)');
        ctx.fillText(wd, cursorX, ly);
        cursorX += ctx.measureText(wd + ' ').width;
        globalWord += 1;
      });
    });
    ctx.restore();
  }
}

function stopVideoPlayback() {
  videoPlaying = false;
  if (videoRafId) { cancelAnimationFrame(videoRafId); videoRafId = null; }
  if (videoAudioEl) { try { videoAudioEl.pause(); videoAudioEl = null; } catch {} }
  try { window.speechSynthesis?.cancel(); } catch {}
}

function startSceneAudio(idx, scene, lang) {
  if (videoAudioEl) { try { videoAudioEl.pause(); videoAudioEl = null; } catch {} }
  try { window.speechSynthesis?.cancel(); } catch {}
  const url = videoSceneAudioUrls[idx];
  if (url) {
    const a = new Audio(url);
    videoAudioEl = a;
    a.play().catch(() => {});
  } else if (window.speechSynthesis && scene?.narration) {
    try {
      const u = new SpeechSynthesisUtterance(scene.narration);
      u.lang = lang || 'bn-BD';
      u.rate = 1;
      window.speechSynthesis.speak(u);
    } catch {}
  }
}

function startVideoPlayback(fromIdx = 0) {
  const proj = ctxState?.videoProject;
  if (!proj?.scenes?.length) return;
  stopVideoPlayback();
  videoPlaying = true;
  videoSceneIdx = Math.max(0, Math.min(fromIdx, proj.scenes.length - 1));
  videoSceneStartMs = performance.now();
  startSceneAudio(videoSceneIdx, proj.scenes[videoSceneIdx], proj.lang);
  renderUi();

  const tick = (now) => {
    if (!videoPlaying || !ctxState?.videoProject) return;
    const sc = ctxState.videoProject.scenes[videoSceneIdx];
    const durMs = Math.max(1500, (sc?.duration || 5) * 1000);
    const p = Math.min(1, (now - videoSceneStartMs) / durMs);
    const canvas = document.getElementById('agx-video-canvas');
    if (canvas) drawVideoFrame(canvas, ctxState.videoProject, videoSceneIdx, p);
    if (p >= 1) {
      if (videoSceneIdx + 1 < ctxState.videoProject.scenes.length) {
        videoSceneIdx += 1;
        videoSceneStartMs = performance.now();
        startSceneAudio(videoSceneIdx, ctxState.videoProject.scenes[videoSceneIdx], ctxState.videoProject.lang);
        document.querySelectorAll('[data-agx-scene]').forEach((el) => {
          el.classList.toggle('active', Number(el.getAttribute('data-agx-scene')) === videoSceneIdx);
        });
      } else {
        stopVideoPlayback();
        renderUi();
        return;
      }
    }
    videoRafId = requestAnimationFrame(tick);
  };
  videoRafId = requestAnimationFrame(tick);
}

async function exportRenderedVideo() {
  const proj = ctxState?.videoProject;
  if (!proj?.scenes?.length || videoRecording) return;
  if (typeof MediaRecorder === 'undefined') {
    showToast('ভিডিও এক্সপোর্টের জন্য Chrome বা Edge ব্রাউজার ব্যবহার করুন।', 'error');
    return;
  }
  stopVideoPlayback();
  videoRecording = true;
  showToast('ভিডিও রেন্ডার হচ্ছে — দয়া করে ট্যাব খোলা রাখুন...', 'info', 8000);
  renderUi();

  try {
    const canvas = document.createElement('canvas');
    const { w, h } = getCanvasDims(proj.aspect);
    canvas.width = w; canvas.height = h;
    const stream = canvas.captureStream(30);

    // Mix real WAV voiceover audio into recorded video stream!
    let actx = null;
    let dest = null;
    const hasAnyAudio = Object.keys(videoSceneAudioUrls).length > 0;
    if (hasAnyAudio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
      dest = actx.createMediaStreamDestination();
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    const donePromise = new Promise((resolve) => { recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' })); });
    recorder.start();

    for (let i = 0; i < proj.scenes.length; i++) {
      const sc = proj.scenes[i];
      let srcNode = null;
      if (actx && dest && videoSceneAudioUrls[i]) {
        try {
          const ab = await (await fetch(videoSceneAudioUrls[i])).arrayBuffer();
          const audioBuf = await actx.decodeAudioData(ab);
          srcNode = actx.createBufferSource();
          srcNode.buffer = audioBuf;
          srcNode.connect(dest);
          srcNode.start();
        } catch {}
      }
      const durMs = Math.max(1500, (sc.duration || 5) * 1000);
      const t0 = performance.now();
      while (performance.now() - t0 < durMs) {
        drawVideoFrame(canvas, proj, i, (performance.now() - t0) / durMs);
        await new Promise((r) => setTimeout(r, 33));
      }
      if (srcNode) { try { srcNode.stop(); } catch {} }
    }

    recorder.stop();
    const outBlob = await donePromise;
    if (actx) { try { await actx.close(); } catch {} }
    downloadBlob(outBlob, `buildpilot-${String(proj.title || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webm`);
    showToast('✓ সম্পূর্ণ ভিডিও ডাউনলোড হচ্ছে!', 'success');
  } catch (err) {
    showToast(err?.message || 'ভিডিও এক্সপোর্ট করা যায়নি।', 'error');
  } finally {
    videoRecording = false;
    renderUi();
  }
}

// ---------- PREVIEW BUNDLER & HELPERS ----------
function buildPreviewSrcdoc() {
  const files = ctxState?.files || {};
  let html = files['index.html'] || Object.entries(files).find(([k]) => k.endsWith('.html'))?.[1] || '<h2>No preview</h2>';
  html = html.replace(/<link[^>]+href=["'](?:\.\/)?([^"']+\.css)["'][^>]*>/gi, (full, cssPath) => {
    const clean = cssPath.replace(/^\/+/, '');
    return files[clean] !== undefined ? `<style>\n${files[clean]}\n</style>` : full;
  });
  html = html.replace(/<script([^>]+)src=["'](?:\.\/)?([^"']+\.js)["'][^>]*><\/script>/gi, (full, attrs, jsPath) => {
    const clean = jsPath.replace(/^\/+/, '');
    if (files[clean] === undefined) return full;
    const safeType = /type=["']module["']/i.test(attrs) ? ' type="module"' : '';
    return `<script${safeType}>\n${files[clean].replace(/<\/script>/gi, '<\\/script>')}\n</script>`;
  });
  return html;
}
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function resetWorkspaceCompletely() {
  stopRequested = true;
  stopVideoPlayback();
  Object.values(videoSceneAudioUrls).forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
  videoSceneAudioUrls = {};
  videoSceneIdx = 0;
  ctxState.files = { ...DEFAULT_STARTER_FILES };
  ctxState.activeFile = 'index.html';
  ctxState.videoProject = null;
  ctxState.mode = 'web';
  ctxState.panel = 'preview';
  ctxState.logs = [];
  ctxState.steps = [];
  ctxState.prompt = '';
  ctxState.confirmReset = false;
  saveFiles(ctxState.files);
  saveVideoProject(null);
  saveLogs([]);
  showToast('সবকিছু রিসেট হয়ে গেছে (API Key নিরাপদ আছে)।', 'success');
  renderUi();
}

// ---------- UI RENDER ----------
function renderUi() {
  const root = document.getElementById('agentix-workspace-root');
  if (!root || !ctxState) return;
  const s = ctxState;
  const fileNames = Object.keys(s.files).sort();
  const hasKey = s.keys.length > 0;

  root.innerHTML = `
    <div class="agx-shell">
      <div class="agx-topbar">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <a href="/tools" class="agx-btn agx-btn-ghost">← Tools</a>
          <span style="width:30px;height:30px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#4f46e5,#00d2ff);color:#fff;font-weight:900;font-size:14px;">⚡</span>
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:14px;font-weight:900;line-height:1.1;">BuildPilot</span>
              ${s.badgeText ? `<span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:rgba(16,185,129,.16);color:#059669;">${esc(s.badgeText)}</span>` : ''}
            </div>
            <div style="font-size:10px;opacity:.62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Website, App &amp; Video Agent</div>
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
          <button type="button" id="agx-btn-open-key" class="agx-btn agx-btn-key ${hasKey ? 'ok' : ''}">
            ${hasKey ? `● Key Ready${s.keys.length > 1 ? ` (${s.keys.length})` : ''}` : '🔑 Connect Key'}
          </button>
          <button type="button" class="agx-tab ${s.panel === 'preview' ? 'active' : ''}" data-agx-panel="preview">▶ Preview</button>
          <button type="button" class="agx-tab ${s.panel === 'code' ? 'active' : ''}" data-agx-panel="code">&lt;/&gt; Files</button>
          ${s.history.length ? `<button type="button" class="agx-tab ${s.panel === 'history' ? 'active' : ''}" data-agx-panel="history">↺ (${s.history.length})</button>` : ''}
          ${s.confirmReset ? `
            <button type="button" id="agx-btn-reset-yes" class="agx-btn" style="background:#dc2626;color:#fff;">Reset All?</button>
            <button type="button" id="agx-btn-reset-no" class="agx-btn agx-btn-ghost">Cancel</button>
          ` : `
            <button type="button" id="agx-btn-reset-ask" class="agx-btn agx-btn-danger" title="Reset everything">🗑</button>
          `}
          <button type="button" id="agx-btn-export" class="agx-btn agx-btn-pri" ${videoRecording ? 'disabled' : ''}>
            ${s.mode === 'video' && s.videoProject ? (videoRecording ? '⏳ Exporting...' : '↓ Export Video') : '↓ Export HTML'}
          </button>
        </div>
      </div>

      <div class="agx-grid">
        <!-- LEFT: SIMPLE CHAT + LIVE PROGRESS + VOICE PROMPT -->
        <section class="agx-col">
          <div class="agx-scroll">
            ${s.steps.length ? `
              <div class="agx-steps">
                ${s.steps.map((st) => `
                  <div class="agx-step ${st.status}">
                    <span>${st.status === 'done' ? '✓' : st.status === 'active' ? '●' : st.status === 'err' ? '✕' : '○'}</span>
                    <span>${esc(st.label)}</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${!s.logs.length ? `
              <div class="agx-log agent">
                <strong>কী তৈরি করতে চান বলুন!</strong><br/>
                ওয়েবসাইট, অ্যাপ অথবা ভয়েসওভারসহ সম্পূর্ণ ভিডিও — আপনি শুধু নির্দেশনা দিন, বাকি কাজ আমি নিজেই করে এখানে প্রিভিউ দেখাব।
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                ${QUICK_PROMPTS.map((q) => `<button type="button" class="agx-chip" data-agx-quick="${esc(q.text)}">${esc(q.label)}</button>`).join('')}
              </div>
              ${!hasKey ? `
                <div class="agx-log" style="margin-top:12px;border-color:rgba(245,158,11,.4);background:rgba(245,158,11,.08);">
                  শুরু করতে উপরের <strong>🔑 Connect Key</strong> বাটনে ক্লিক করে আপনার ফ্রি Gemini API Key পেস্ট করুন।
                </div>
              ` : ''}
            ` : s.logs.map((lg) => `
              <div class="agx-log ${lg.role}">
                <div style="font-size:10px;font-weight:800;opacity:.55;margin-bottom:2px;">${lg.role === 'user' ? 'YOU' : lg.role === 'err' ? 'PROBLEM' : 'BUILDPILOT'}</div>
                <div>${esc(lg.text)}</div>
              </div>
            `).join('')}
          </div>

          <div style="padding:11px;border-top:1px solid rgba(15,23,42,.1);display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:10.5px;font-weight:700;opacity:.62;">${s.running ? 'কাজ চলছে...' : 'অটো স্মার্ট ইঞ্জিন'}</span>
              <div style="display:flex;gap:5px;">
                <button type="button" id="agx-btn-vlang" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10px;">${s.voiceLang === 'bn-BD' ? 'বাংলা' : 'EN'}</button>
                <button type="button" id="agx-btn-mic" class="agx-mic ${s.recording ? 'recording' : ''}">${s.recording ? `● ${fmtClock(s.micElapsedSec)}` : '🎙 Speak'}</button>
              </div>
            </div>
            <textarea id="agx-prompt" rows="3" class="agx-textarea" placeholder="যেমন: একটি রেস্টুরেন্ট ওয়েবসাইট বানাও... অথবা ডিজিটাল মার্কেটিং নিয়ে ভয়েসওভারসহ ৩০ সেকেন্ডের রিলস ভিডিও তৈরি করো...">${esc(s.prompt)}</textarea>
            ${s.running ? `
              <button type="button" id="agx-btn-stop" class="agx-btn" style="width:100%;background:#dc2626;color:#fff;padding:10px;">⏹ Stop</button>
            ` : `
              <button type="button" id="agx-btn-run" class="agx-btn agx-btn-pri" style="width:100%;padding:10px;font-size:12.5px;">⚡ Start Building</button>
            `}
          </div>
        </section>

        <!-- RIGHT: FULL PREVIEW (WEBSITE OR VIDEO STUDIO) / FILES / HISTORY -->
        <main class="agx-col">
          ${s.panel === 'preview' ? (
            s.mode === 'video' && s.videoProject ? `
              <div class="agx-subbar">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                  <strong style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🎬 ${esc(s.videoProject.title)}</strong>
                  <span style="font-size:10px;font-weight:800;opacity:.6;">${esc(s.videoProject.aspect)} · ${s.videoProject.scenes.length} Scenes</span>
                </div>
                <div style="display:flex;gap:5px;">
                  <button type="button" id="agx-btn-mode-web" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">Web Preview</button>
                </div>
              </div>
              <div class="agx-video-wrap">
                <div class="agx-video-stage">
                  <canvas id="agx-video-canvas" style="max-width:100%;max-height:calc(100% - 56px);border-radius:16px;box-shadow:0 22px 54px -18px rgba(2,6,23,.5);background:#0f172a;"></canvas>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <button type="button" id="agx-btn-vplay" class="agx-btn agx-btn-pri" style="padding:8px 18px;">${videoPlaying ? '⏸ Pause' : '▶ Play Video'}</button>
                    <button type="button" id="agx-btn-vrestart" class="agx-btn agx-btn-ghost" style="padding:8px 12px;">↺ Restart</button>
                    <button type="button" id="agx-btn-vregen-voice" class="agx-btn agx-btn-ghost" style="padding:8px 12px;">🔊 Regen Voice</button>
                  </div>
                </div>
                <div class="agx-scroll agx-timeline-col">
                  <div style="font-size:11px;font-weight:900;opacity:.7;margin-bottom:8px;">SCENES TIMELINE</div>
                  ${s.videoProject.scenes.map((sc, idx) => `
                    <div class="agx-scene-card ${idx === videoSceneIdx ? 'active' : ''}" data-agx-scene="${idx}">
                      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;">
                        <span>${esc(sc.emoji)} Scene ${idx + 1} · ${sc.duration}s</span>
                        <span style="color:${sc.hasAudio ? '#059669' : '#64748b'};">${sc.hasAudio ? '● AI Voice' : '○ Speech'}</span>
                      </div>
                      <div style="font-size:12px;font-weight:800;margin-top:3px;">${esc(sc.headline)}</div>
                      <div style="font-size:11px;opacity:.72;margin-top:2px;line-height:1.4;">${esc(sc.narration)}</div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : `
              <div class="agx-subbar">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="font-size:11.5px;font-weight:800;">Live Preview</span>
                  ${s.videoProject ? `<button type="button" id="agx-btn-mode-video" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">🎬 Video Studio</button>` : ''}
                </div>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="agx-tab ${s.previewDevice === 'desktop' ? 'active' : ''}" data-agx-dev="desktop">Desktop</button>
                  <button type="button" class="agx-tab ${s.previewDevice === 'mobile' ? 'active' : ''}" data-agx-dev="mobile">Mobile</button>
                  <button type="button" id="agx-btn-refresh" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">↻</button>
                </div>
              </div>
              <div style="flex:1 1 auto;min-height:0;padding:12px;display:flex;justify-content:center;align-items:stretch;overflow:auto;">
                <iframe id="agx-preview-iframe" class="agx-preview-frame" sandbox="allow-scripts allow-forms allow-modals" style="max-width:${s.previewDevice === 'mobile' ? '390px' : '100%'};"></iframe>
              </div>
            `
          ) : s.panel === 'code' ? `
            <div class="agx-code-split">
              <div class="agx-scroll agx-files-col">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                  <span style="font-size:10.5px;font-weight:900;opacity:.7;">FILES (${fileNames.length})</span>
                  <div style="display:flex;gap:3px;">
                    <button type="button" id="agx-btn-new-file" class="agx-btn agx-btn-ghost" style="padding:3px 6px;font-size:10px;">+</button>
                    <label class="agx-btn agx-btn-ghost" style="padding:3px 6px;font-size:10px;cursor:pointer;">↑<input type="file" id="agx-upload-file" multiple hidden /></label>
                  </div>
                </div>
                ${fileNames.map((fn) => `
                  <div style="display:flex;align-items:center;gap:2px;">
                    <button type="button" class="agx-file-btn ${s.activeFile === fn ? 'active' : ''}" data-agx-file="${esc(fn)}" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">📄 ${esc(fn)}</button>
                    <button type="button" data-agx-del-file="${esc(fn)}" style="background:none;border:0;color:#dc2626;cursor:pointer;font-size:11px;padding:2px 4px;">✕</button>
                  </div>
                `).join('')}
              </div>
              <div style="display:flex;flex-direction:column;min-height:0;background:#0b1120;">
                <div style="padding:7px 12px;display:flex;align-items:center;justify-content:space-between;background:#0f172a;color:#e2e8f0;border-bottom:1px solid rgba(148,163,184,.16);">
                  <span style="font-family:monospace;font-size:12px;font-weight:700;">${esc(s.activeFile)}</span>
                  <div style="display:flex;gap:5px;">
                    <button type="button" id="agx-btn-copy-code" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">Copy</button>
                    <button type="button" id="agx-btn-dl-file" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">↓ File</button>
                  </div>
                </div>
                <textarea id="agx-code-editor" class="agx-code" spellcheck="false">${esc(s.files[s.activeFile] || '')}</textarea>
              </div>
            </div>
          ` : `
            <div class="agx-scroll">
              <div style="max-width:600px;margin:0 auto;display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:13px;">আগের ভার্সনগুলো (১-ক্লিকে ফিরে যান)</strong>
                ${s.history.map((h, i) => `
                  <div class="agx-hist-card">
                    <div>
                      <div style="font-size:12px;font-weight:800;">${esc(h.label)}</div>
                      <div style="font-size:10.5px;opacity:.6;">${new Date(h.ts).toLocaleString()}</div>
                    </div>
                    <button type="button" data-agx-restore="${i}" class="agx-btn agx-btn-pri" style="font-size:11px;">↺ Restore</button>
                  </div>
                `).join('')}
              </div>
            </div>
          `}
        </main>
      </div>
    </div>

    ${s.showKeyModal ? `
      <div class="agx-modal-bg" id="agx-key-modal-bg">
        <div class="agx-modal">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <strong style="font-size:15px;">🔑 Connect Key</strong>
            <button type="button" id="agx-btn-close-key" class="agx-btn agx-btn-ghost" style="padding:4px 8px;">✕</button>
          </div>
          <div style="font-size:12px;opacity:.75;line-height:1.5;">
            আপনার Google AI Studio API Key পেস্ট করুন। কাজের ধরন অনুযায়ী সেরা ফ্রি মডেল অটো সিলেক্ট হবে।
          </div>
          <input id="agx-key-input" type="password" class="agx-input" placeholder="AIza..." value="${esc(s.keyDraft)}" />
          ${s.keyError ? `<div style="font-size:11.5px;color:#dc2626;font-weight:700;">${esc(s.keyError)}</div>` : ''}
          <button type="button" id="agx-btn-connect-key" class="agx-btn agx-btn-pri" style="padding:10px;font-size:12.5px;" ${s.keyConnecting ? 'disabled' : ''}>
            ${s.keyConnecting ? 'Checking...' : '✓ Connect'}
          </button>

          ${s.keys.length ? `
            <div style="border-top:1px solid rgba(15,23,42,.1);padding-top:10px;display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:11px;font-weight:800;opacity:.65;">Connected Keys (${s.keys.length})</div>
              ${s.keys.map((k, idx) => `
                <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border-radius:10px;background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.22);font-size:11.5px;font-family:monospace;">
                  <span>● ${esc(k.slice(0, 6))}••••${esc(k.slice(-4))}</span>
                  <button type="button" data-agx-del-key="${idx}" style="border:0;background:none;color:#dc2626;font-weight:900;cursor:pointer;">✕</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div style="border-top:1px solid rgba(15,23,42,.08);padding-top:8px;">
            <button type="button" id="agx-btn-toggle-fb" style="border:0;background:none;color:#4f46e5;font-size:11px;font-weight:800;cursor:pointer;padding:0;">
              ${s.showFbInsideModal ? '▾' : '▸'} Optional: Connect Firebase Config
            </button>
            ${s.showFbInsideModal ? `
              <div style="margin-top:8px;display:flex;flex-direction:column;gap:6px;">
                <textarea id="agx-fb-input" rows="4" class="agx-textarea" style="font-family:monospace;font-size:11px;" placeholder='{"apiKey":"...","projectId":"..."}'>${esc(s.firebaseRaw)}</textarea>
                <div style="display:flex;gap:6px;">
                  <button type="button" id="agx-btn-save-fb" class="agx-btn agx-btn-pri" style="flex:1;">Save Firebase</button>
                  ${s.firebaseRaw ? `<button type="button" id="agx-btn-clear-fb" class="agx-btn agx-btn-danger">Clear</button>` : ''}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    ` : ''}
  `;

  if (s.panel === 'preview') {
    if (s.mode === 'video' && s.videoProject) {
      const cv = root.querySelector('#agx-video-canvas');
      if (cv) drawVideoFrame(cv, s.videoProject, videoSceneIdx, videoPlaying ? 0.5 : 0.45);
    } else {
      const iframe = root.querySelector('#agx-preview-iframe');
      if (iframe) iframe.srcdoc = buildPreviewSrcdoc();
    }
  }
  bindEvents(root);
}

function bindEvents(root) {
  const s = ctxState;
  const on = (id, ev, fn) => { const el = root.querySelector(`#${id}`); if (el) el.addEventListener(ev, fn); };

  root.querySelectorAll('[data-agx-panel]').forEach((b) => b.addEventListener('click', () => {
    stopVideoPlayback(); s.panel = b.getAttribute('data-agx-panel'); renderUi();
  }));
  root.querySelectorAll('[data-agx-dev]').forEach((b) => b.addEventListener('click', () => {
    s.previewDevice = b.getAttribute('data-agx-dev'); renderUi();
  }));
  on('agx-btn-refresh', 'click', () => {
    const iframe = root.querySelector('#agx-preview-iframe');
    if (iframe) iframe.srcdoc = buildPreviewSrcdoc();
  });

  // Top bar Reset (Dustbin) button with safe inline confirm
  on('agx-btn-reset-ask', 'click', () => { s.confirmReset = true; renderUi(); });
  on('agx-btn-reset-no', 'click', () => { s.confirmReset = false; renderUi(); });
  on('agx-btn-reset-yes', 'click', resetWorkspaceCompletely);

  // Mode switches
  on('agx-btn-mode-web', 'click', () => { stopVideoPlayback(); s.mode = 'web'; renderUi(); });
  on('agx-btn-mode-video', 'click', () => { s.mode = 'video'; renderUi(); });

  // Export button (Web HTML or Rendered Video)
  on('agx-btn-export', 'click', () => {
    if (s.mode === 'video' && s.videoProject) exportRenderedVideo();
    else {
      downloadBlob(new Blob([buildPreviewSrcdoc()], { type: 'text/html;charset=utf-8' }), `buildpilot-project-${Date.now()}.html`);
      showToast('HTML ফাইল ডাউনলোড হচ্ছে!', 'success');
    }
  });

  // Simple Key Modal
  on('agx-btn-open-key', 'click', () => { s.showKeyModal = true; s.keyError = ''; renderUi(); });
  on('agx-btn-close-key', 'click', () => { s.showKeyModal = false; renderUi(); });
  on('agx-key-modal-bg', 'click', (e) => { if (e.target.id === 'agx-key-modal-bg') { s.showKeyModal = false; renderUi(); } });
  on('agx-key-input', 'input', (e) => { s.keyDraft = e.target.value; });
  on('agx-key-input', 'keydown', (e) => { if (e.key === 'Enter') handleConnectKey(); });
  on('agx-btn-connect-key', 'click', handleConnectKey);
  root.querySelectorAll('[data-agx-del-key]').forEach((b) => b.addEventListener('click', () => {
    s.keys.splice(Number(b.getAttribute('data-agx-del-key')), 1);
    s.keys = saveKeys(s.keys);
    renderUi();
  }));
  on('agx-btn-toggle-fb', 'click', () => { s.showFbInsideModal = !s.showFbInsideModal; renderUi(); });
  on('agx-fb-input', 'input', (e) => { s.firebaseRaw = e.target.value; });
  on('agx-btn-save-fb', 'click', () => { lsSet(FB_LS, s.firebaseRaw.trim()); showToast('Firebase Config সেভ হয়েছে!', 'success'); });
  on('agx-btn-clear-fb', 'click', () => { s.firebaseRaw = ''; lsDel(FB_LS); renderUi(); });

  // Prompt & Voice & Run
  on('agx-prompt', 'input', (e) => { s.prompt = e.target.value; });
  on('agx-prompt', 'keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runAgent(); });
  on('agx-btn-vlang', 'click', () => { s.voiceLang = s.voiceLang === 'bn-BD' ? 'en-US' : 'bn-BD'; renderUi(); });
  on('agx-btn-mic', 'click', toggleVoice);
  on('agx-btn-run', 'click', runAgent);
  on('agx-btn-stop', 'click', () => { stopRequested = true; showToast('থামানো হচ্ছে...', 'info'); });
  root.querySelectorAll('[data-agx-quick]').forEach((b) => b.addEventListener('click', () => {
    s.prompt = b.getAttribute('data-agx-quick') || '';
    const ta = root.querySelector('#agx-prompt');
    if (ta) { ta.value = s.prompt; ta.focus(); }
  }));

  // Video studio controls
  on('agx-btn-vplay', 'click', () => {
    if (videoPlaying) { stopVideoPlayback(); renderUi(); }
    else startVideoPlayback(videoSceneIdx);
  });
  on('agx-btn-vrestart', 'click', () => startVideoPlayback(0));
  on('agx-btn-vregen-voice', 'click', async () => {
    if (!s.videoProject?.scenes?.length) return;
    showToast('ভয়েসওভার আবার তৈরি হচ্ছে...', 'info');
    let okCount = 0;
    for (let i = 0; i < s.videoProject.scenes.length; i++) {
      const blob = await generateSceneVoiceoverBlob(s.videoProject.scenes[i].narration, s.videoProject.lang);
      if (blob) {
        if (videoSceneAudioUrls[i]) { try { URL.revokeObjectURL(videoSceneAudioUrls[i]); } catch {} }
        videoSceneAudioUrls[i] = URL.createObjectURL(blob);
        s.videoProject.scenes[i].hasAudio = true;
        okCount += 1;
      }
    }
    saveVideoProject(s.videoProject);
    showToast(okCount ? `${okCount} টি সিনে AI ভয়েসওভার আপডেট হয়েছে!` : 'ব্রাউজার স্পিচ ব্যবহৃত হবে।', okCount ? 'success' : 'info');
    renderUi();
  });
  root.querySelectorAll('[data-agx-scene]').forEach((card) => card.addEventListener('click', () => {
    videoSceneIdx = Number(card.getAttribute('data-agx-scene')) || 0;
    startVideoPlayback(videoSceneIdx);
  }));

  // Files & Code actions
  root.querySelectorAll('[data-agx-file]').forEach((b) => b.addEventListener('click', () => {
    s.activeFile = b.getAttribute('data-agx-file'); renderUi();
  }));
  root.querySelectorAll('[data-agx-del-file]').forEach((b) => b.addEventListener('click', () => {
    const fn = b.getAttribute('data-agx-del-file');
    delete s.files[fn];
    if (s.activeFile === fn) s.activeFile = Object.keys(s.files)[0] || '';
    saveFiles(s.files); renderUi();
  }));
  on('agx-btn-new-file', 'click', () => {
    const name = `page-${Object.keys(s.files).length + 1}.html`;
    s.files[name] = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>New Page</title></head><body><h1>New File</h1></body></html>';
    s.activeFile = name; saveFiles(s.files); renderUi();
  });
  on('agx-upload-file', 'change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      const text = await f.text().catch(() => '');
      if (f.name && text) s.files[f.name] = text;
    }
    if (files[0]?.name) s.activeFile = files[0].name;
    saveFiles(s.files); showToast(`${files.length} টি ফাইল আপলোড হয়েছে!`, 'success'); renderUi();
  });
  on('agx-code-editor', 'input', (e) => {
    if (s.activeFile) { s.files[s.activeFile] = e.target.value; saveFiles(s.files); }
  });
  on('agx-btn-copy-code', 'click', async () => {
    try { await navigator.clipboard.writeText(s.files[s.activeFile] || ''); showToast('কোড কপি হয়েছে!', 'success'); } catch {}
  });
  on('agx-btn-dl-file', 'click', () => {
    if (!s.activeFile || s.files[s.activeFile] === undefined) return;
    downloadBlob(new Blob([s.files[s.activeFile]], { type: 'text/plain;charset=utf-8' }), s.activeFile);
  });

  // History restore
  root.querySelectorAll('[data-agx-restore]').forEach((b) => b.addEventListener('click', () => {
    const snap = s.history[Number(b.getAttribute('data-agx-restore'))];
    if (!snap) return;
    if (snap.files) { s.files = JSON.parse(JSON.stringify(snap.files)); saveFiles(s.files); }
    s.videoProject = snap.videoProject ? JSON.parse(JSON.stringify(snap.videoProject)) : null;
    saveVideoProject(s.videoProject);
    s.mode = snap.mode === 'video' && s.videoProject ? 'video' : 'web';
    s.panel = 'preview';
    showToast('পূর্বের ভার্সন রিস্টোর হয়েছে!', 'success');
    renderUi();
  }));
}

export function renderAgentStudioWorkspaceHtml() {
  return `<div id="agentix-workspace-root" style="min-height:calc(100dvh - 74px);"></div>`;
}

export function mountAgentStudio(appState) {
  ensureStyles();
  document.body.classList.add('klorix-agentix-fullscreen');
  if (!ctxState) ctxState = createInitialState(appState);
  else {
    ctxState.badgeText = getAccessBadgeText(appState);
    // Re-sync shared key if user connected a key in Cutix/SubFlow before opening BuildPilot
    const latestKeys = loadKeys();
    if (latestKeys.length && !ctxState.keys.length) ctxState.keys = latestKeys;
  }
  renderUi();
}

export function unmountAgentStudio() {
  document.body.classList.remove('klorix-agentix-fullscreen');
  stopRequested = true;
  stopVideoPlayback();
  stopLiveTimer(); stopLiveRecognition();
  const tEl = document.getElementById('agentix-toast-el');
  if (tEl) tEl.style.display = 'none';
}
