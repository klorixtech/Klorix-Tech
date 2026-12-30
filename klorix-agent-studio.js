// KLORIX TECH - Agentix (Multi-Model AI Builder & File Agent Studio)
// Zero-DB Client-Side Workspace · Multiple BYOK API Keys (Gemini + OpenAI-compatible)
// Access: 100% Free for Admin & Official KLORIX Members (NOT Network/Community) · ৳500 / Month for Clients
// Features:
//   - Multi-API Key Pool (3-4+ keys working together with Round-Robin & Auto-Failover!)
//   - Real Project File Tree: create, upload (HTML/CSS/JS/JSON/MD/TXT), edit, delete & export standalone HTML / files
//   - Instant Sandboxed Live Preview (desktop / mobile viewport toggle + fullscreen preview)
//   - Live Streaming Voice Input (bn-BD / en-US, same fast SpeechRecognition UX as Cutix & Leadix!)
//   - Optional Firebase Config Connector (validates & injects Firestore/Auth bootstrap into built projects)
//   - Auto-Iterate Continuous Refine Loop (1 / 2 / 3 / 5 / 10 passes while tab is open + Snapshot Rollback History)
//   - Honest 24/7 Offline Guide + 1-Click GitHub Actions Scheduled Worker YAML Exporter

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AGENTIX_KEYS_LS = 'klorix.agentix.keys.v1';
const AGENTIX_FILES_LS = 'klorix.agentix.files.v1';
const AGENTIX_HISTORY_LS = 'klorix.agentix.history.v1';
const AGENTIX_FB_LS = 'klorix.agentix.firebase.v1';
const AGENTIX_LOGS_LS = 'klorix.agentix.logs.v1';
const SHARED_GEMINI_KEY_LS = 'rms_key';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/';

const DEFAULT_STARTER_FILES = {
  'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Agentix Live Project</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="hero">
    <span class="tag">Built with Agentix</span>
    <h1>Ready to Build Your Next Idea</h1>
    <p>Describe any website, landing page, dashboard or tool in Bengali or English — Agentix creates and updates real files with instant live preview.</p>
    <button id="demoBtn" class="cta">Test Interactive Button</button>
    <p id="out" class="out"></p>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
  'styles.css': `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  min-height: 100vh; display: grid; place-items: center;
  background: radial-gradient(circle at top, #10204a, #050b18 65%);
  color: #f1f5f9; padding: 24px;
}
.hero {
  max-width: 680px; text-align: center; padding: 48px 32px;
  border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 22px;
  background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(12px);
  box-shadow: 0 24px 64px -20px rgba(0, 210, 255, 0.28);
}
.tag {
  display: inline-block; padding: 5px 12px; border-radius: 999px;
  font-size: 12px; font-weight: 700; letter-spacing: .04em;
  background: rgba(99, 102, 241, 0.2); color: #a5b4fc; margin-bottom: 16px;
}
h1 { font-size: clamp(28px, 4vw, 44px); font-weight: 900; line-height: 1.15; }
p { margin-top: 14px; color: #cbd5e1; line-height: 1.65; }
.cta {
  margin-top: 24px; padding: 12px 26px; border-radius: 12px; border: 0;
  font-weight: 800; font-size: 14px; cursor: pointer; color: #050b18;
  background: linear-gradient(135deg, #00d2ff, #6366f1);
}
.cta:hover { filter: brightness(1.1); }
.out { margin-top: 14px; font-weight: 700; color: #34d399; min-height: 22px; }`,
  'app.js': `const btn = document.getElementById('demoBtn');
const out = document.getElementById('out');
let clicks = 0;
btn?.addEventListener('click', () => {
  clicks += 1;
  out.textContent = 'Live preview works! Clicks: ' + clicks;
});`,
};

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

function lsGet(k) {
  try { return localStorage.getItem(k) || ''; } catch { return ''; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
}
function uid() {
  return `ag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
function fmtClock(sec) {
  const n = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

function showToast(msg, tone = 'info', ms = 4200) {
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

function loadKeys() {
  try {
    const list = JSON.parse(lsGet(AGENTIX_KEYS_LS) || '[]');
    if (Array.isArray(list) && list.length) return list;
  } catch {}
  const shared = lsGet(SHARED_GEMINI_KEY_LS).trim();
  if (shared) {
    return [{
      id: uid(),
      label: 'Primary Gemini Key',
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      baseUrl: '',
      apiKey: shared,
      role: 'all',
      enabled: true,
    }];
  }
  return [];
}
function saveKeys(list) {
  lsSet(AGENTIX_KEYS_LS, JSON.stringify(list.slice(0, 12)));
}
function loadFiles() {
  try {
    const obj = JSON.parse(lsGet(AGENTIX_FILES_LS) || '{}');
    if (obj && typeof obj === 'object' && Object.keys(obj).length) return obj;
  } catch {}
  return { ...DEFAULT_STARTER_FILES };
}
function saveFiles(obj) {
  lsSet(AGENTIX_FILES_LS, JSON.stringify(obj));
}
function loadHistory() {
  try { return JSON.parse(lsGet(AGENTIX_HISTORY_LS) || '[]') || []; } catch { return []; }
}
function saveHistory(list) {
  lsSet(AGENTIX_HISTORY_LS, JSON.stringify(list.slice(0, 15)));
}
function loadLogs() {
  try { return JSON.parse(lsGet(AGENTIX_LOGS_LS) || '[]') || []; } catch { return []; }
}
function saveLogs(list) {
  lsSet(AGENTIX_LOGS_LS, JSON.stringify(list.slice(-80)));
}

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
  if (valid.length) {
    const days = Math.max(1, Math.ceil((valid[0] - now) / 86400000));
    return `PRO · ${days}d left`;
  }
  return '';
}

function createInitialState(appState) {
  const files = loadFiles();
  return {
    badgeText: getAccessBadgeText(appState),
    keys: loadKeys(),
    keyCursor: 0,
    files,
    activeFile: Object.keys(files)[0] || 'index.html',
    history: loadHistory(),
    logs: loadLogs(),
    firebaseRaw: lsGet(AGENTIX_FB_LS),
    panel: 'preview', // 'preview' | 'code' | 'keys' | 'firebase' | 'history' | 'offline'
    previewDevice: 'desktop', // 'desktop' | 'mobile'
    prompt: '',
    voiceLang: 'bn-BD',
    recording: false,
    micElapsedSec: 0,
    passes: 1,
    currentPass: 0,
    running: false,
    runStatus: '',
    // Add-key form draft
    draftLabel: '',
    draftProvider: 'gemini',
    draftModel: 'gemini-2.5-flash',
    draftBaseUrl: 'https://api.openai.com/v1',
    draftKey: '',
    draftRole: 'all',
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
    .agx-grid {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 340px 210px minmax(0, 1fr); overflow: hidden;
    }
    .agx-col {
      display: flex; flex-direction: column; min-height: 0; overflow: hidden;
      border-right: 1px solid rgba(15,23,42,.1); background: #fff;
    }
    html.dark .agx-col { background: #0b1428; border-color: rgba(148,163,184,.16); }
    .agx-col:last-child { border-right: 0; background: #e2e8f0; }
    html.dark .agx-col:last-child { background: #060d1f; }
    .agx-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 10px; }
    .agx-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      border-radius: 9px; padding: 6px 10px; font-size: 11.5px; font-weight: 700;
      border: 1px solid transparent; cursor: pointer; white-space: nowrap; text-decoration: none;
    }
    .agx-btn:disabled { opacity: .5; cursor: not-allowed; }
    .agx-btn-pri {
      background: linear-gradient(135deg, #6366f1, #0891b2); color: #fff;
      box-shadow: 0 8px 18px -8px rgba(99,102,241,.65);
    }
    .agx-btn-ghost {
      background: rgba(15,23,42,.05); color: #1e293b; border-color: rgba(15,23,42,.12);
    }
    html.dark .agx-btn-ghost { background: rgba(148,163,184,.1); color: #e2e8f0; border-color: rgba(148,163,184,.2); }
    .agx-tab {
      border-radius: 8px; padding: 5px 9px; font-size: 11px; font-weight: 800; cursor: pointer;
      border: 1px solid transparent; background: transparent; color: #475569;
    }
    html.dark .agx-tab { color: #94a3b8; }
    .agx-tab.active { background: #6366f1; color: #fff; }
    .agx-input, .agx-select, .agx-textarea {
      width: 100%; border-radius: 9px; border: 1px solid rgba(15,23,42,.15);
      background: #fff; color: #0f172a; padding: 7px 9px; font-size: 12px; font-weight: 600; outline: none;
    }
    html.dark .agx-input, html.dark .agx-select, html.dark .agx-textarea {
      background: #0f172a; color: #f1f5f9; border-color: rgba(148,163,184,.25);
    }
    .agx-code {
      width: 100%; height: 100%; border: 0; outline: 0; resize: none; padding: 14px;
      font-family: ui-monospace, 'Fira Code', Menlo, monospace; font-size: 12.5px; line-height: 1.55;
      background: #0b1120; color: #e2e8f0; tab-size: 2;
    }
    .agx-file-btn {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;
      text-align: left; padding: 6px 8px; border-radius: 8px; font-size: 11.5px; font-weight: 700;
      border: 0; background: transparent; color: inherit; cursor: pointer;
    }
    .agx-file-btn:hover { background: rgba(99,102,241,.1); }
    .agx-file-btn.active { background: rgba(99,102,241,.18); color: #4f46e5; }
    html.dark .agx-file-btn.active { color: #a5b4fc; }
    .agx-log {
      padding: 8px 10px; border-radius: 10px; font-size: 11.5px; line-height: 1.45; margin-bottom: 7px;
      border: 1px solid rgba(15,23,42,.08); background: #f8fafc;
    }
    html.dark .agx-log { background: rgba(15,23,42,.78); border-color: rgba(148,163,184,.16); }
    .agx-log.user { border-left: 3px solid #6366f1; }
    .agx-log.agent { border-left: 3px solid #10b981; }
    .agx-log.err { border-left: 3px solid #dc2626; }
    .agx-mic {
      border-radius: 8px; padding: 4px 8px; font-size: 10.5px; font-weight: 800; cursor: pointer;
      border: 1.5px solid rgba(99,102,241,.45); background: rgba(99,102,241,.1); color: #4f46e5;
    }
    html.dark .agx-mic { color: #a5b4fc; }
    .agx-mic.recording { background: #dc2626; color: #fff; border-color: #dc2626; }
    .agx-preview-frame {
      width: 100%; height: 100%; border: 0; background: #fff; border-radius: 12px;
      box-shadow: 0 18px 46px -16px rgba(2,6,23,.35);
    }
    .agx-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%); z-index: 9999;
      padding: 9px 16px; border-radius: 12px; font-size: 12px; font-weight: 700;
      box-shadow: 0 16px 38px rgba(2,6,23,.4); pointer-events: none; max-width: 92vw; text-align: center;
    }
    @media (max-width: 1024px) {
      body.klorix-agentix-fullscreen { overflow: auto !important; }
      .agx-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 64px); margin-top: 64px; overflow: visible; }
      .agx-grid { grid-template-columns: 1fr; overflow: visible; }
      .agx-col { border-right: 0; border-bottom: 1px solid rgba(15,23,42,.12); max-height: none; min-height: 360px; }
    }
  `;
  document.head.appendChild(st);
}

// ---------- LIVE VOICE INPUT (SAME AS CUTIX / LEADIX) ----------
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
  if (!SR) {
    showToast('লাইভ ভয়েসের জন্য Google Chrome বা Edge ব্যবহার করুন।', 'error');
    return;
  }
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
      if (b) b.textContent = `● Stop ${fmtClock(ctxState.micElapsedSec)}`;
    }, 500);
    renderUi();
  } catch (err) {
    stopLiveTimer(); stopLiveRecognition(); ctxState.recording = false;
    showToast(err?.message || 'ভয়েস চালু হয়নি।', 'error'); renderUi();
  }
}

// ---------- MULTI-API POOL RUNNER (GEMINI + OPENAI-COMPATIBLE WITH AUTO-FAILOVER) ----------
async function callAgentModelPool(systemPrompt, userPrompt, preferredRole = 'all') {
  const enabled = ctxState.keys.filter((k) => k.enabled && k.apiKey);
  if (!enabled.length) throw new Error('অন্তত একটি API Key যোগ করুন (Keys ট্যাব থেকে Gemini বা OpenAI-compatible key দিন)।');

  // Prefer keys assigned to the current role, then rotate round-robin across all enabled keys!
  const roleMatched = enabled.filter((k) => k.role === preferredRole || k.role === 'all');
  const pool = roleMatched.length ? roleMatched : enabled;
  const start = ctxState.keyCursor % pool.length;
  const ordered = [...pool.slice(start), ...pool.slice(0, start)];
  ctxState.keyCursor = (ctxState.keyCursor + 1) % Math.max(1, pool.length);

  let lastErr = null;
  for (const entry of ordered) {
    try {
      if (entry.provider === 'gemini') {
        const model = (entry.model || 'gemini-2.5-flash').replace(/^models\//, '');
        const res = await fetch(`${GEMINI_BASE}models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(entry.apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 16384 },
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`${entry.label}: ${data?.error?.message || `HTTP ${res.status}`}`);
        const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
        if (text) return { text, usedLabel: `${entry.label} (${model})` };
      } else {
        // OpenAI-compatible endpoint (OpenAI, Groq, OpenRouter, DeepSeek, etc.)
        const base = String(entry.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const res = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${entry.apiKey}`,
          },
          body: JSON.stringify({
            model: entry.model || 'gpt-4o-mini',
            temperature: 0.4,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`${entry.label}: ${data?.error?.message || `HTTP ${res.status}`}`);
        const text = String(data?.choices?.[0]?.message?.content || '').trim();
        if (text) return { text, usedLabel: `${entry.label} (${entry.model})` };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('সবগুলো API Key এই মুহূর্তে রেসপন্স করতে পারেনি।');
}

function parseAgentJson(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try { return JSON.parse(s); } catch {}
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch {}
  }
  return null;
}

function pushLog(role, text) {
  ctxState.logs.push({ id: uid(), role, text, ts: Date.now() });
  if (ctxState.logs.length > 80) ctxState.logs = ctxState.logs.slice(-80);
  saveLogs(ctxState.logs);
}

function snapshotHistory(label) {
  ctxState.history.unshift({
    id: uid(),
    label: String(label || 'Snapshot').slice(0, 60),
    ts: Date.now(),
    files: JSON.parse(JSON.stringify(ctxState.files)),
  });
  saveHistory(ctxState.history);
}

// ---------- MULTI-PASS AGENT RUNNER ----------
async function runAgentPasses() {
  if (!ctxState || ctxState.running) return;
  const userGoal = String(ctxState.prompt || '').trim();
  if (!userGoal) { showToast('এজেন্টকে কী কাজ করতে হবে তা লিখুন বা ভয়েসে বলুন।', 'error'); return; }
  if (!ctxState.keys.some((k) => k.enabled && k.apiKey)) {
    ctxState.panel = 'keys';
    showToast('আগে Keys ট্যাব থেকে অন্তত একটি API Key যোগ করুন।', 'error');
    renderUi();
    return;
  }

  const totalPasses = Math.max(1, Math.min(10, Number(ctxState.passes) || 1));
  stopRequested = false;
  ctxState.running = true;
  ctxState.currentPass = 0;
  pushLog('user', `${userGoal}${totalPasses > 1 ? ` (${totalPasses} Auto-Refine passes)` : ''}`);
  renderUi();

  const fbBlock = ctxState.firebaseRaw.trim()
    ? `\n\nOptional Firebase Config provided by user (connect via ES module CDN if relevant):\n${ctxState.firebaseRaw.trim().slice(0, 1200)}`
    : '';

  try {
    for (let pass = 1; pass <= totalPasses; pass++) {
      if (stopRequested) {
        pushLog('agent', `Stopped safely after pass ${pass - 1}.`);
        break;
      }
      ctxState.currentPass = pass;
      ctxState.runStatus = `Pass ${pass}/${totalPasses} — Planning & updating files...`;
      renderUi();

      const fileSnapshot = Object.entries(ctxState.files)
        .map(([path, content]) => `--- FILE: ${path} ---\n${String(content).slice(0, 12000)}`)
        .join('\n\n');

      const role = pass === 1 ? 'coder' : 'reviewer';
      const passInstruction = pass === 1
        ? `User goal:\n${userGoal}`
        : `User original goal:\n${userGoal}\n\nThis is refinement pass ${pass} of ${totalPasses}. Inspect the current project files, find real design/UX/accessibility/functionality improvements, and upgrade the files cleanly without breaking existing features.`;

      const systemPrompt = [
        'You are Agentix, a senior full-stack web builder agent running inside a live browser IDE.',
        'You update real project files (`index.html`, `styles.css`, `app.js`, or any new `.html`/`.css`/`.js`/`.json` files).',
        'IMPORTANT: Output ONLY valid JSON in this exact shape (no markdown fences, no extra prose outside JSON):',
        '{"summary":"short plain-language summary of what you built or improved","files":{"index.html":"full file content","styles.css":"full file content","app.js":"full file content"},"deleteFiles":[]}',
        'Only include files you created or updated (always write COMPLETE file contents, never placeholders). Make designs modern, mobile-responsive, accessible, and ready for instant browser preview.',
      ].join('\n');

      const { text, usedLabel } = await callAgentModelPool(
        systemPrompt,
        `${passInstruction}${fbBlock}\n\nCURRENT PROJECT FILES:\n${fileSnapshot || '(empty)'}`,
        role,
      );

      const parsed = parseAgentJson(text);
      if (!parsed || !parsed.files || typeof parsed.files !== 'object') {
        throw new Error(`Model (${usedLabel}) থেকে সঠিক JSON ফাইল আউটপুট আসেনি। আবার চেষ্টা করুন।`);
      }

      snapshotHistory(`Before Pass ${pass}: ${userGoal.slice(0, 28)}`);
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
      if (!ctxState.files[ctxState.activeFile]) {
        ctxState.activeFile = Object.keys(ctxState.files)[0] || 'index.html';
      }
      saveFiles(ctxState.files);
      pushLog('agent', `[Pass ${pass}/${totalPasses} · ${usedLabel}] ${parsed.summary || 'Files updated.'} (Updated: ${changed.join(', ') || 'none'})`);
      ctxState.panel = 'preview';
      renderUi();
    }
    showToast('কাজ সম্পন্ন! লাইভ প্রিভিউ আপডেট হয়েছে।', 'success');
  } catch (err) {
    pushLog('err', String(err?.message || err || 'Agent run failed.'));
    showToast(err?.message || 'এজেন্ট চালাতে সমস্যা হয়েছে।', 'error', 5500);
  } finally {
    if (ctxState) {
      ctxState.running = false;
      ctxState.runStatus = '';
      ctxState.currentPass = 0;
      renderUi();
    }
  }
}

// ---------- LIVE SANDBOXED PREVIEW BUNDLER ----------
function buildPreviewSrcdoc() {
  const files = ctxState?.files || {};
  let html = files['index.html'] || Object.entries(files).find(([k]) => k.endsWith('.html'))?.[1] || '<h2>No index.html found</h2>';

  // Inline linked local CSS files
  html = html.replace(/<link[^>]+href=["'](?:\.\/)?([^"']+\.css)["'][^>]*>/gi, (full, cssPath) => {
    const clean = cssPath.replace(/^\/+/, '');
    if (files[clean] !== undefined) return `<style>\n${files[clean]}\n</style>`;
    return full;
  });
  // Inline local JS files
  html = html.replace(/<script([^>]+)src=["'](?:\.\/)?([^"']+\.js)["'][^>]*><\/script>/gi, (full, attrs, jsPath) => {
    const clean = jsPath.replace(/^\/+/, '');
    if (files[clean] !== undefined) {
      const safeType = /type=["']module["']/i.test(attrs) ? ' type="module"' : '';
      return `<script${safeType}>\n${files[clean].replace(/<\/script>/gi, '<\\/script>')}\n</script>`;
    }
    return full;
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

function buildGithubWorkerYaml() {
  return `name: Agentix Scheduled Builder
on:
  schedule:
    - cron: '0 */6 * * *' # Runs automatically every 6 hours even while you are offline!
  workflow_dispatch:

permissions:
  contents: write

jobs:
  agent-iterate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Run Agentix Improvement Pass
        env:
          GEMINI_API_KEY: \${{ secrets.GEMINI_API_KEY }}
        run: |
          node -e "console.log('Add your Agentix runner script to call Gemini API, update files, and let Git push trigger Vercel deploy.');"
      - name: Commit Updated Files
        run: |
          git config user.name "Agentix Bot"
          git config user.email "agentix@klorixtech.com"
          git add -A
          git diff --cached --quiet || git commit -m "chore(agentix): automated refinement pass"
          git push
`;
}

// ---------- UI RENDER ----------
function renderUi() {
  const root = document.getElementById('agentix-workspace-root');
  if (!root || !ctxState) return;
  const s = ctxState;
  const fileNames = Object.keys(s.files).sort();
  const activeKeyCount = s.keys.filter((k) => k.enabled && k.apiKey).length;

  root.innerHTML = `
    <div class="agx-shell">
      <div class="agx-topbar">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <a href="/tools" class="agx-btn agx-btn-ghost">← Tools</a>
          <span style="width:30px;height:30px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#6366f1,#00d2ff);color:#fff;font-weight:900;font-size:14px;">⚡</span>
          <div style="min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-size:14px;font-weight:900;line-height:1.1;">Agentix</span>
              ${s.badgeText ? `<span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:rgba(16,185,129,.16);color:#059669;">${esc(s.badgeText)}</span>` : ''}
              <span style="font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:6px;background:rgba(99,102,241,.14);color:#6366f1;">${activeKeyCount} API Keys</span>
            </div>
            <div style="font-size:10px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Agentix - Multi-Model AI Builder &amp; File Agent</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
          ${[
            ['preview', '▶ Preview'],
            ['code', '</> Code'],
            ['keys', `🔑 Keys (${activeKeyCount})`],
            ['firebase', '🔥 Firebase'],
            ['history', `↺ History (${s.history.length})`],
            ['offline', '⏱ 24/7 Guide'],
          ].map(([id, lbl]) => `<button type="button" class="agx-tab ${s.panel === id ? 'active' : ''}" data-agx-panel="${id}">${lbl}</button>`).join('')}
          <button type="button" id="agx-btn-export-html" class="agx-btn agx-btn-pri">↓ Export HTML</button>
        </div>
      </div>

      <div class="agx-grid">
        <!-- LEFT: AGENT CHAT & CONTROLS -->
        <section class="agx-col">
          <div class="agx-scroll">
            ${!s.logs.length ? `
              <div class="agx-log agent">
                <strong>স্বাগতম! আমি Agentix।</strong><br/>
                <strong>Keys</strong> ট্যাবে ১ বা একাধিক (৩–৪+) API Key যুক্ত করুন। এরপর নিচে আপনার কাজের নির্দেশনা লিখুন বা <strong>🎙 Speak</strong> দিয়ে বলুন—আমি আপনার ফাইল তৈরি/আপডেট করে সাথে সাথে লাইভ প্রিভিউ দেখাব।
              </div>
            ` : s.logs.map((lg) => `
              <div class="agx-log ${lg.role}">
                <div style="font-size:10px;font-weight:800;opacity:.6;margin-bottom:2px;">${lg.role === 'user' ? 'YOU' : (lg.role === 'err' ? 'ERROR' : 'AGENTIX')}</div>
                <div>${esc(lg.text)}</div>
              </div>
            `).join('')}
          </div>
          <div style="padding:10px;border-top:1px solid rgba(15,23,42,.1);display:flex;flex-direction:column;gap:7px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;">
              <div style="display:flex;align-items:center;gap:4px;">
                <span style="font-size:10px;font-weight:800;opacity:.7;">PASSES:</span>
                <select id="agx-passes" class="agx-select" style="width:auto;padding:3px 6px;font-size:11px;">
                  ${[1, 2, 3, 5, 10].map((n) => `<option value="${n}" ${s.passes === n ? 'selected' : ''}>${n}x ${n === 1 ? 'Build' : 'Auto-Refine'}</option>`).join('')}
                </select>
              </div>
              <div style="display:flex;gap:4px;">
                <button type="button" id="agx-btn-vlang" class="agx-btn agx-btn-ghost" style="padding:4px 7px;font-size:10px;">${s.voiceLang === 'bn-BD' ? 'বাংলা' : 'EN'}</button>
                <button type="button" id="agx-btn-mic" class="agx-mic ${s.recording ? 'recording' : ''}">${s.recording ? `● Stop ${fmtClock(s.micElapsedSec)}` : '🎙 Speak'}</button>
              </div>
            </div>
            <textarea id="agx-prompt" rows="3" class="agx-textarea" placeholder="যেমন: একটি আধুনিক রেস্টুরেন্টের ওয়েবসাইট বানিয়ে দাও, মেনু, অর্ডার ফর্ম ও মোবাইল রেসপন্সিভ ডিজাইনসহ...">${esc(s.prompt)}</textarea>
            <div style="display:flex;gap:6px;">
              ${s.running ? `
                <button type="button" id="agx-btn-stop" class="agx-btn" style="flex:1;background:#dc2626;color:#fff;padding:9px;">⏹ Stop (${esc(s.runStatus)})</button>
              ` : `
                <button type="button" id="agx-btn-run" class="agx-btn agx-btn-pri" style="flex:1;padding:9px;">⚡ Run Agent</button>
              `}
            </div>
          </div>
        </section>

        <!-- MIDDLE: FILE TREE -->
        <aside class="agx-col">
          <div style="padding:8px 10px;border-bottom:1px solid rgba(15,23,42,.08);display:flex;align-items:center;justify-content:space-between;gap:4px;">
            <span style="font-size:10.5px;font-weight:900;opacity:.75;">FILES (${fileNames.length})</span>
            <div style="display:flex;gap:4px;">
              <button type="button" id="agx-btn-new-file" class="agx-btn agx-btn-ghost" style="padding:3px 6px;font-size:10px;" title="New file">+ File</button>
              <label class="agx-btn agx-btn-ghost" style="padding:3px 6px;font-size:10px;cursor:pointer;" title="Upload files">↑<input type="file" id="agx-upload-file" multiple hidden /></label>
            </div>
          </div>
          <div class="agx-scroll">
            ${fileNames.map((fn) => `
              <div style="display:flex;align-items:center;gap:2px;">
                <button type="button" class="agx-file-btn ${s.activeFile === fn ? 'active' : ''}" data-agx-file="${esc(fn)}" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  <span>📄 ${esc(fn)}</span>
                </button>
                <button type="button" data-agx-del-file="${esc(fn)}" style="background:none;border:0;color:#dc2626;cursor:pointer;font-size:11px;padding:3px 5px;" title="Delete">✕</button>
              </div>
            `).join('')}
          </div>
          <div style="padding:8px;border-top:1px solid rgba(15,23,42,.08);display:flex;flex-direction:column;gap:5px;">
            <button type="button" id="agx-btn-dl-file" class="agx-btn agx-btn-ghost" style="width:100%;font-size:10.5px;">↓ Download Active File</button>
            <button type="button" id="agx-btn-reset" class="agx-btn agx-btn-ghost" style="width:100%;font-size:10.5px;color:#dc2626;">↺ Reset Starter</button>
          </div>
        </aside>

        <!-- RIGHT: PREVIEW / CODE / KEYS / FIREBASE / HISTORY / 24/7 GUIDE -->
        <main class="agx-col">
          ${s.panel === 'preview' ? `
            <div style="padding:7px 12px;border-bottom:1px solid rgba(15,23,42,.1);display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.75);">
              <span style="font-size:11px;font-weight:800;">Live Preview (Sandboxed)</span>
              <div style="display:flex;gap:5px;">
                <button type="button" class="agx-tab ${s.previewDevice === 'desktop' ? 'active' : ''}" data-agx-dev="desktop">Desktop</button>
                <button type="button" class="agx-tab ${s.previewDevice === 'mobile' ? 'active' : ''}" data-agx-dev="mobile">Mobile</button>
                <button type="button" id="agx-btn-refresh" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">↻ Refresh</button>
              </div>
            </div>
            <div style="flex:1 1 auto;min-height:0;padding:12px;display:flex;justify-content:center;align-items:stretch;overflow:auto;">
              <iframe id="agx-preview-iframe" class="agx-preview-frame" sandbox="allow-scripts allow-forms allow-modals" style="max-width:${s.previewDevice === 'mobile' ? '390px' : '100%'};"></iframe>
            </div>
          ` : s.panel === 'code' ? `
            <div style="padding:7px 12px;border-bottom:1px solid rgba(15,23,42,.1);display:flex;align-items:center;justify-content:space-between;background:#0f172a;color:#e2e8f0;">
              <span style="font-family:monospace;font-size:12px;font-weight:700;">${esc(s.activeFile)}</span>
              <button type="button" id="agx-btn-copy-code" class="agx-btn agx-btn-ghost" style="padding:4px 8px;font-size:10.5px;">Copy Code</button>
            </div>
            <textarea id="agx-code-editor" class="agx-code" spellcheck="false">${esc(s.files[s.activeFile] || '')}</textarea>
          ` : s.panel === 'keys' ? `
            <div class="agx-scroll" style="background:#f8fafc;">
              <div style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:12px;">
                <div class="agx-log agent">
                  <strong>মাল্টি-মডেল API পুল (আপনার ব্রাউজারে সেভ থাকে)</strong><br/>
                  ৩–৪টা Gemini অথবা OpenAI-compatible API Key (Groq / OpenRouter / DeepSeek / OpenAI) একসাথে যোগ করুন। Agentix সেগুলোকে রাউন্ড-রবিন ও অটো-ফেইলওভার দিয়ে একসাথে কাজে লাগাবে!
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:12px;border-radius:12px;background:#fff;border:1px solid rgba(15,23,42,.1);">
                  <input id="agx-k-label" class="agx-input" placeholder="নাম (যেমন: Gemini Fast #1)" value="${esc(s.draftLabel)}" />
                  <select id="agx-k-provider" class="agx-select">
                    <option value="gemini" ${s.draftProvider === 'gemini' ? 'selected' : ''}>Google Gemini (AI Studio)</option>
                    <option value="openai" ${s.draftProvider === 'openai' ? 'selected' : ''}>OpenAI-Compatible (Groq/OpenRouter/etc.)</option>
                  </select>
                  <input id="agx-k-model" class="agx-input" placeholder="Model (gemini-2.5-flash)" value="${esc(s.draftModel)}" />
                  <select id="agx-k-role" class="agx-select">
                    <option value="all" ${s.draftRole === 'all' ? 'selected' : ''}>Role: All Tasks</option>
                    <option value="coder" ${s.draftRole === 'coder' ? 'selected' : ''}>Role: Build / Coder</option>
                    <option value="reviewer" ${s.draftRole === 'reviewer' ? 'selected' : ''}>Role: Refine / Reviewer</option>
                  </select>
                  ${s.draftProvider === 'openai' ? `<input id="agx-k-base" class="agx-input" style="grid-column:1 / -1;" placeholder="Base URL (e.g. https://api.groq.com/openai/v1)" value="${esc(s.draftBaseUrl)}" />` : ''}
                  <input id="agx-k-val" type="password" class="agx-input" style="grid-column:1 / -1;" placeholder="Paste API Key..." value="${esc(s.draftKey)}" />
                  <button type="button" id="agx-btn-add-key" class="agx-btn agx-btn-pri" style="grid-column:1 / -1;padding:9px;">+ Add API Key to Pool</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:7px;">
                  ${s.keys.map((k, idx) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:11px;background:#fff;border:1px solid rgba(15,23,42,.1);">
                      <div style="min-width:0;">
                        <div style="font-size:12.5px;font-weight:800;">${esc(k.label)} <span style="font-size:10px;opacity:.65;">(${esc(k.provider)} · ${esc(k.model)} · ${esc(k.role)})</span></div>
                        <div style="font-size:10.5px;font-family:monospace;opacity:.6;">${esc(k.apiKey.slice(0, 6))}••••${esc(k.apiKey.slice(-4))}</div>
                      </div>
                      <div style="display:flex;gap:5px;">
                        <button type="button" data-agx-toggle-key="${idx}" class="agx-btn agx-btn-ghost" style="font-size:10.5px;">${k.enabled ? 'Active' : 'Paused'}</button>
                        <button type="button" data-agx-del-key="${idx}" class="agx-btn agx-btn-ghost" style="color:#dc2626;font-size:10.5px;">✕</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : s.panel === 'firebase' ? `
            <div class="agx-scroll" style="background:#f8fafc;">
              <div style="max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:10px;">
                <div class="agx-log agent">
                  <strong>Firebase ডাটাবেজ কানেক্টর</strong><br/>
                  আপনার Firebase Console থেকে <code>firebaseConfig</code> JSON এখানে পেস্ট করে সেভ করুন। Agentix যে ওয়েবসাইট/অ্যাপ তৈরি করবে তাতে অটোমেটিক এই কানেকশন কোড বসিয়ে দেবে।
                </div>
                <textarea id="agx-fb-input" rows="9" class="agx-textarea" style="font-family:monospace;font-size:12px;" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","appId":"..."}'>${esc(s.firebaseRaw)}</textarea>
                <div style="display:flex;gap:7px;">
                  <button type="button" id="agx-btn-save-fb" class="agx-btn agx-btn-pri">✓ Save Firebase Config</button>
                  <button type="button" id="agx-btn-clear-fb" class="agx-btn agx-btn-ghost" style="color:#dc2626;">Clear</button>
                </div>
              </div>
            </div>
          ` : s.panel === 'history' ? `
            <div class="agx-scroll" style="background:#f8fafc;">
              <div style="max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:13px;">ভার্সন হিস্ট্রি (১-ক্লিকে রোলব্যাক করুন)</strong>
                ${s.history.length ? s.history.map((h, i) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:11px;background:#fff;border:1px solid rgba(15,23,42,.1);">
                    <div>
                      <div style="font-size:12px;font-weight:800;">${esc(h.label)}</div>
                      <div style="font-size:10.5px;opacity:.65;">${new Date(h.ts).toLocaleString()} · ${Object.keys(h.files || {}).length} files</div>
                    </div>
                    <button type="button" data-agx-restore="${i}" class="agx-btn agx-btn-pri" style="font-size:11px;">↺ Restore</button>
                  </div>
                `).join('') : `<div class="agx-log">এখনো কোনো স্ন্যাপশট নেই। এজেন্ট চালালে প্রতি রাউন্ডের আগে অটো ব্যাকআপ থাকবে।</div>`}
              </div>
            </div>
          ` : `
            <div class="agx-scroll" style="background:#f8fafc;">
              <div style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:10px;">
                <div class="agx-log user">
                  <strong>⏱ ওয়েবসাইট বন্ধ থাকলেও / অফলাইনে ২৪/৭ চালানো কি সম্ভব?</strong><br/>
                  সত্য কথা হলো: শুধু <strong>ব্রাউজার বা Vercel Serverless</strong> দিয়ে ট্যাব বন্ধ রেখে অসীম সময় এজেন্ট চালানো সম্ভব নয় (Vercel ফাংশন ১০–৬০ সেকেন্ডে বন্ধ হয়ে যায়)।
                </div>
                <div class="agx-log agent">
                  <strong>সমাধান ১ (ফ্রি · সহজ): GitHub Actions Scheduled Worker</strong><br/>
                  নিচের বাটনে ক্লিক করে ওয়ার্কফ্লো YAML ফাইল ডাউনলোড করে আপনার GitHub repo-তে <code>.github/workflows/agentix.yml</code> নামে রাখুন এবং GitHub Secret-এ <code>GEMINI_API_KEY</code> যোগ করুন। তাহলে আপনি অফলাইনে থাকলেও প্রতি কয়েক ঘণ্টায় GitHub নিজে কোড আপডেট করে Vercel-এ লাইভ ডিপ্লয় করতে পারবে!
                </div>
                <div class="agx-log agent">
                  <strong>সমাধান ২ (২৪/৭ রিয়েল-টাইম এজেন্ট): Dedicated Worker / VPS</strong><br/>
                  একটি Railway / Render / Cloud Run worker + Firestore Task Queue বসালে ট্যাব বন্ধ থাকলেও যেকোনো কাজ ক্রমাগত চলতে থাকবে।
                </div>
                <button type="button" id="agx-btn-dl-yaml" class="agx-btn agx-btn-pri" style="align-self:flex-start;">↓ Download GitHub Actions Worker YAML</button>
              </div>
            </div>
          `}
        </main>
      </div>
    </div>
  `;

  if (s.panel === 'preview') {
    const iframe = root.querySelector('#agx-preview-iframe');
    if (iframe) iframe.srcdoc = buildPreviewSrcdoc();
  }

  bindEvents(root);
}

function bindEvents(root) {
  const s = ctxState;
  const on = (id, ev, fn) => { const el = root.querySelector(`#${id}`); if (el) el.addEventListener(ev, fn); };

  root.querySelectorAll('[data-agx-panel]').forEach((b) => b.addEventListener('click', () => {
    s.panel = b.getAttribute('data-agx-panel'); renderUi();
  }));
  root.querySelectorAll('[data-agx-dev]').forEach((b) => b.addEventListener('click', () => {
    s.previewDevice = b.getAttribute('data-agx-dev'); renderUi();
  }));
  on('agx-btn-refresh', 'click', () => {
    const iframe = root.querySelector('#agx-preview-iframe');
    if (iframe) iframe.srcdoc = buildPreviewSrcdoc();
  });

  on('agx-passes', 'change', (e) => { s.passes = Number(e.target.value) || 1; });
  on('agx-prompt', 'input', (e) => { s.prompt = e.target.value; });
  on('agx-btn-vlang', 'click', () => { s.voiceLang = s.voiceLang === 'bn-BD' ? 'en-US' : 'bn-BD'; renderUi(); });
  on('agx-btn-mic', 'click', toggleVoice);
  on('agx-btn-run', 'click', runAgentPasses);
  on('agx-btn-stop', 'click', () => { stopRequested = true; showToast('বর্তমান রাউন্ড শেষে থামানো হবে...', 'info'); });

  // File tree actions
  root.querySelectorAll('[data-agx-file]').forEach((b) => b.addEventListener('click', () => {
    s.activeFile = b.getAttribute('data-agx-file'); s.panel = 'code'; renderUi();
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
    s.activeFile = name; s.panel = 'code'; saveFiles(s.files); renderUi();
  });
  on('agx-upload-file', 'change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      const text = await f.text().catch(() => '');
      if (f.name && text) s.files[f.name] = text;
    }
    if (files[0]?.name) s.activeFile = files[0].name;
    saveFiles(s.files);
    showToast(`${files.length} টি ফাইল আপলোড হয়েছে!`, 'success');
    renderUi();
  });
  on('agx-code-editor', 'input', (e) => {
    if (s.activeFile) {
      s.files[s.activeFile] = e.target.value;
      saveFiles(s.files);
    }
  });
  on('agx-btn-copy-code', 'click', async () => {
    try { await navigator.clipboard.writeText(s.files[s.activeFile] || ''); showToast('কোড কপি হয়েছে!', 'success'); } catch {}
  });
  on('agx-btn-dl-file', 'click', () => {
    if (!s.activeFile || s.files[s.activeFile] === undefined) return;
    downloadBlob(new Blob([s.files[s.activeFile]], { type: 'text/plain;charset=utf-8' }), s.activeFile);
  });
  on('agx-btn-export-html', 'click', () => {
    downloadBlob(new Blob([buildPreviewSrcdoc()], { type: 'text/html;charset=utf-8' }), `agentix-project-${Date.now()}.html`);
    showToast('সম্পূর্ণ ওয়েবসাইট HTML এক্সপোর্ট হচ্ছে!', 'success');
  });
  on('agx-btn-reset', 'click', () => {
    snapshotHistory('Before Reset');
    s.files = { ...DEFAULT_STARTER_FILES };
    s.activeFile = 'index.html';
    saveFiles(s.files);
    showToast('স্টার্টার প্রজেক্ট রিসেট হয়েছে।', 'info');
    renderUi();
  });

  // Keys pool actions
  on('agx-k-label', 'input', (e) => { s.draftLabel = e.target.value; });
  on('agx-k-provider', 'change', (e) => {
    s.draftProvider = e.target.value;
    s.draftModel = s.draftProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini';
    renderUi();
  });
  on('agx-k-model', 'input', (e) => { s.draftModel = e.target.value; });
  on('agx-k-base', 'input', (e) => { s.draftBaseUrl = e.target.value; });
  on('agx-k-role', 'change', (e) => { s.draftRole = e.target.value; });
  on('agx-k-val', 'input', (e) => { s.draftKey = e.target.value; });
  on('agx-btn-add-key', 'click', () => {
    const key = String(s.draftKey || '').trim();
    if (key.length < 10) { showToast('সঠিক API Key লিখুন।', 'error'); return; }
    s.keys.push({
      id: uid(),
      label: String(s.draftLabel || '').trim() || `API Key #${s.keys.length + 1}`,
      provider: s.draftProvider,
      model: String(s.draftModel || (s.draftProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini')).trim(),
      baseUrl: String(s.draftBaseUrl || '').trim(),
      apiKey: key,
      role: s.draftRole,
      enabled: true,
    });
    saveKeys(s.keys);
    s.draftLabel = ''; s.draftKey = '';
    showToast('API Key পুলে যুক্ত হয়েছে!', 'success');
    renderUi();
  });
  root.querySelectorAll('[data-agx-toggle-key]').forEach((b) => b.addEventListener('click', () => {
    const k = s.keys[Number(b.getAttribute('data-agx-toggle-key'))];
    if (k) { k.enabled = !k.enabled; saveKeys(s.keys); renderUi(); }
  }));
  root.querySelectorAll('[data-agx-del-key]').forEach((b) => b.addEventListener('click', () => {
    s.keys.splice(Number(b.getAttribute('data-agx-del-key')), 1);
    saveKeys(s.keys); renderUi();
  }));

  // Firebase config
  on('agx-fb-input', 'input', (e) => { s.firebaseRaw = e.target.value; });
  on('agx-btn-save-fb', 'click', () => {
    lsSet(AGENTIX_FB_LS, s.firebaseRaw.trim());
    showToast('Firebase Config সেভ হয়েছে!', 'success');
  });
  on('agx-btn-clear-fb', 'click', () => {
    s.firebaseRaw = ''; lsSet(AGENTIX_FB_LS, ''); renderUi();
  });

  // History rollback
  root.querySelectorAll('[data-agx-restore]').forEach((b) => b.addEventListener('click', () => {
    const snap = s.history[Number(b.getAttribute('data-agx-restore'))];
    if (!snap?.files) return;
    s.files = JSON.parse(JSON.stringify(snap.files));
    s.activeFile = Object.keys(s.files)[0] || 'index.html';
    saveFiles(s.files);
    s.panel = 'preview';
    showToast(`“${snap.label}” রিস্টোর হয়েছে!`, 'success');
    renderUi();
  }));

  on('agx-btn-dl-yaml', 'click', () => {
    downloadBlob(new Blob([buildGithubWorkerYaml()], { type: 'text/yaml;charset=utf-8' }), 'agentix.yml');
    showToast('agentix.yml ডাউনলোড হচ্ছে!', 'success');
  });
}

export function renderAgentStudioWorkspaceHtml() {
  return `<div id="agentix-workspace-root" style="min-height:calc(100dvh - 74px);"></div>`;
}

export function mountAgentStudio(appState) {
  ensureStyles();
  document.body.classList.add('klorix-agentix-fullscreen');
  if (!ctxState) ctxState = createInitialState(appState);
  else ctxState.badgeText = getAccessBadgeText(appState);
  renderUi();
}

export function unmountAgentStudio() {
  document.body.classList.remove('klorix-agentix-fullscreen');
  stopRequested = true;
  stopLiveTimer(); stopLiveRecognition();
  const tEl = document.getElementById('agentix-toast-el');
  if (tEl) tEl.style.display = 'none';
}
