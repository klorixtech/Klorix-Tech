// KLORIX TECH — Nex8n: Visual n8n-Style AI Cartoon Reels Automation & Multi-Platform Publisher
// Automates Story/Comparison Scripts -> Gemini TTS Voiceover -> 1080x1920 Cartoon Render -> AI SEO -> YouTube Shorts & Facebook Reels

import {
  fetchAutomationWorkflow,
  getCurrentIdToken,
  saveAutomationWorkflow,
} from './klorix-firebase.js?v=20261224b';

const REELS_ENGINE_PRIMARY = './assets/aistudio/Reels_Maker_Studio_7bdd44b1.html?v=20261217b&flowrix=1';
const REELS_ENGINE_FALLBACK = './public/assets/aistudio/Reels_Maker_Studio_7bdd44b1.html?v=20261217b&flowrix=1';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const LS_PERSONAL_KEY = 'klorix_flowrix_personal_gemini_key';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function encodeMetaHeader(obj) {
  const json = JSON.stringify(obj || {});
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

function defaultConfig() {
  return {
    workflowName: 'Nex8n Pipeline',
    mode: 'story', // 'story' | 'compare'
    lang: 'bn', // 'bn' | 'en'
    durationSec: 30,
    topic: '',
    topicQueue: '',
    queueCursor: 0,
    voiceName: 'Puck',
    ttsStyle: 'reels',
    showFace: true,
    showCaption: true,
    autoPublish: true,
    enableYoutube: true,
    enableFacebook: true,
    ytPrivacy: 'public',
    aiMode: 'managed', // 'managed' | 'personal'
    scheduleEnabled: false,
    scheduleType: 'interval', // 'interval' | 'daily'
    intervalHours: 6,
    dailyTime: '19:00',
    nextRunAt: '',
    lastRunAt: '',
  };
}

function loadPersonalKey() {
  try {
    return String(localStorage.getItem(LS_PERSONAL_KEY) || '').trim();
  } catch {
    return '';
  }
}

function savePersonalKey(k) {
  try {
    const clean = String(k || '').trim();
    if (clean) localStorage.setItem(LS_PERSONAL_KEY, clean);
    else localStorage.removeItem(LS_PERSONAL_KEY);
  } catch {
    // Ignore storage quota issues
  }
}

function createInitialRuntime() {
  return {
    mounted: false,
    activeTab: 'workflow', // 'workflow' | 'connections' | 'schedule'
    selectedNode: 'script', // 'trigger' | 'script' | 'tts' | 'render' | 'seo' | 'youtube' | 'facebook'
    config: defaultConfig(),
    personalApiKey: loadPersonalKey(),
    personalKeyStatus: { checked: false, ok: false, models: [], ttsModels: [], error: '' },
    aiStatus: { checked: false, isAdmin: false, managedReady: false, autoServeEnabled: false, allowUserKey: true, message: 'নিজের Google AI Studio API Key যুক্ত করুন।' },
    connections: {
      loading: true,
      googleConfigured: false,
      facebookConfigured: false,
      callbackUrls: { google: '', facebook: '' },
      google: { connected: false, email: '', name: '', selectedChannelId: '', channels: [] },
      facebook: { connected: false, userName: '', selectedPageId: '', pages: [] },
    },
    running: false,
    abortRequested: false,
    renderPct: 0,
    engineReady: false,
    engineSrc: '',
    nodeStates: {
      trigger: { status: 'idle', note: 'Ready' },
      script: { status: 'idle', note: 'Waiting' },
      tts: { status: 'idle', note: 'Waiting' },
      render: { status: 'idle', note: 'Waiting' },
      seo: { status: 'idle', note: 'Waiting' },
      youtube: { status: 'idle', note: 'Ready' },
      facebook: { status: 'idle', note: 'Ready' },
    },
    artifacts: {
      topic: '',
      scriptMeta: null,
      lines: [],
      audioBytes: null,
      audioMime: 'audio/wav',
      audioUrl: '',
      audioDuration: 0,
      videoBlob: null,
      videoUrl: '',
      videoMime: 'video/mp4',
      videoExt: 'mp4',
      videoDuration: 0,
      seo: {
        ytTitle: '',
        ytDescription: '',
        ytTags: [],
        ytHashtags: [],
        fbCaption: '',
        fbHashtags: [],
      },
      publishResults: {
        youtube: null,
        facebook: null,
      },
    },
    logs: [],
    runs: [],
    saving: false,
    saveNotice: '',
  };
}

let rt = createInitialRuntime();
let activeCleanup = null;

function ensureFlowrixStyles() {
  if (document.getElementById('klorix-flowrix-styles')) return;
  const style = document.createElement('style');
  style.id = 'klorix-flowrix-styles';
  style.textContent = `
body.klorix-flowrix-fullscreen { overflow: hidden !important; }
body.klorix-flowrix-fullscreen footer,
body.klorix-flowrix-fullscreen #floating-whatsapp-btn,
body.klorix-flowrix-fullscreen #site-footer,
body.klorix-flowrix-fullscreen #whatsapp-float-btn,
body.klorix-flowrix-fullscreen .whatsapp-float { display: none !important; }
body.klorix-flowrix-fullscreen #app-view-root { min-height: 0 !important; }

.kxf-shell {
  position: fixed;
  top: 64px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: var(--kx-bg, #f6f9fc);
  color: var(--kx-text, #0f172a);
  overflow: hidden;
}
@media (min-width: 640px) {
  .kxf-shell { top: 72px; }
}
html.dark .kxf-shell {
  background: #0b1120;
  color: #f1f5f9;
}

.kxf-topbar {
  flex: none;
  min-height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 18px;
  background: var(--kx-surface, #ffffff);
  border-bottom: 1px solid var(--kx-border, rgba(15,23,42,0.1));
  overflow-x: auto;
}
html.dark .kxf-topbar {
  background: #0f172a;
  border-bottom-color: rgba(148,163,184,0.18);
}

.kxf-dot-canvas {
  background-color: var(--kx-bg, #f6f9fc);
  background-image: radial-gradient(rgba(15, 23, 42, 0.11) 1.1px, transparent 1.1px);
  background-size: 20px 20px;
}
html.dark .kxf-dot-canvas {
  background-color: #080f1e;
  background-image: radial-gradient(rgba(148, 163, 184, 0.14) 1.1px, transparent 1.1px);
  background-size: 20px 20px;
}

.kxf-node {
  position: relative;
  border-radius: 12px;
  border: 1px solid var(--kx-border, rgba(15,23,42,0.12));
  background: var(--kx-surface, #ffffff);
  transition: border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
  cursor: pointer;
}
html.dark .kxf-node {
  background: #111c33;
  border-color: rgba(148,163,184,0.2);
}
.kxf-node:hover {
  border-color: var(--kx-accent, #0284c7);
}
.kxf-node.is-selected {
  border-color: var(--kx-accent, #0284c7);
  box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.22);
}
html.dark .kxf-node.is-selected {
  border-color: #00d2ff;
  box-shadow: 0 0 0 2px rgba(0, 210, 255, 0.24);
}
.kxf-node-accent {
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 0 3px 3px 0;
}
.kxf-st-idle .kxf-node-accent { background: #94a3b8; }
.kxf-st-running .kxf-node-accent { background: #0ea5e9; animation: kxf-pulse 1s ease-in-out infinite; }
.kxf-st-success .kxf-node-accent { background: #10b981; }
.kxf-st-error .kxf-node-accent { background: #ef4444; }
.kxf-st-skipped .kxf-node-accent { background: #64748b; opacity: 0.45; }

.kxf-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}
.kxf-dot-idle { background: #94a3b8; }
.kxf-dot-running { background: #0ea5e9; animation: kxf-pulse 1s ease-in-out infinite; }
.kxf-dot-success { background: #10b981; }
.kxf-dot-error { background: #ef4444; }
.kxf-dot-skipped { background: #64748b; }

@keyframes kxf-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.85); }
}

.kxf-node.kxf-st-running {
  border-color: rgba(14, 165, 233, 0.72);
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.14);
}
html.dark .kxf-node.kxf-st-running {
  border-color: rgba(0, 210, 255, 0.75);
  box-shadow: 0 0 0 3px rgba(0, 210, 255, 0.16);
}
.kxf-node.kxf-st-success {
  border-color: rgba(16, 185, 129, 0.42);
}

.kxf-wire {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  color: #94a3b8;
  flex-shrink: 0;
  transition: color 180ms ease;
}
.kxf-wire.done {
  color: #10b981;
}
.kxf-wire.flowing {
  color: #0ea5e9;
  animation: kxf-wire-flow 0.9s ease-in-out infinite;
}
html.dark .kxf-wire.flowing {
  color: #00d2ff;
}
@keyframes kxf-wire-flow {
  0%, 100% { opacity: 1; transform: translateX(0); }
  50% { opacity: 0.55; transform: translateX(3px); }
}
`;
  document.head.appendChild(style);
}

// ---------- GEMINI DIRECT HELPERS (FOR PERSONAL API KEY MODE) ----------
const STORY_TOPICS_BN = [
  'ছোট দোকানদারের সততা ও বুদ্ধিমত্তার গল্প',
  'বৃষ্টি ভেজা রাতে অচেনা মানুষের সাহায্য',
  'গ্রাম্য শিক্ষকের নীরব ত্যাগ ও ছাত্রের কৃতজ্ঞতা',
  'হারানো মানিব্যাগ ফেরত দেওয়ার অপ্রত্যাশিত ফল',
  'অফিস ইন্টারভিউতে মানবিকতার পরীক্ষা',
  'বাবা-মায়ের ত্যাগ ও সন্তানের উপলব্ধি',
];
const STORY_TOPICS_EN = [
  'A quiet coffee-shop owner whose honesty changes a stranger’s day',
  'Returning a lost wallet during a stormy evening commute',
  'An unexpected twist in a tense office job interview',
  'A tired teacher’s small encouragement that shaped a student’s life',
  'A simple kindness at a park bench coming full circle',
];
const COMPARE_PAIRS_BN = [
  'সঞ্চয় বনাম বিনিয়োগ',
  'ডেবিট কার্ড বনাম ক্রেডিট কার্ড',
  'স্মার্টওয়ার্ক বনাম হার্ডওয়ার্ক',
  'ই-মেইল বনাম মেসেজিং',
  'সৌরশক্তি বনাম জীবাশ্ম জ্বালানি',
  'প্রোটিন বনাম কার্বোহাইড্রেট',
];
const COMPARE_PAIRS_EN = [
  'Debit Card vs Credit Card',
  'Saving vs Investing',
  'EV vs Hybrid Cars',
  'Coffee vs Espresso',
  'Warranty vs Guarantee',
  'Resume vs CV',
];

function buildFreeModelPriority(rawModels) {
  const eligible = (rawModels || [])
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const name = String(m.name || '');
      if (!methods.includes('generateContent')) return false;
      if (!/^models\/gemini-(4-hydrogen|3\.8|3\.7|3\.6|3\.5|3\.1|3-|flash-lite-latest|2\.5)/i.test(name)) return false;
      if (!/(flash|hydrogen)/i.test(name)) return false;
      if (/(pro|tts|image|embedding|aqa|live|audio|transcribe|vision-only|robotics|computer-use|thinking|exp|customtools|omni|banana)/i.test(name)) {
        return false;
      }
      return true;
    })
    .map((m) => String(m.name));

  const tierOf = (n) => {
    const low = n.toLowerCase();
    if (/gemini-3\.5-flash-lite$/.test(low)) return 0;
    if (/gemini-3\.1-flash-lite$/.test(low)) return 1;
    if (/gemini-flash-lite-latest/.test(low)) return 2;
    if (/gemini-3-flash-preview/.test(low)) return 3;
    if (/gemini-4-hydrogen/.test(low)) return 4;
    if (/gemini-3\.5-flash$/.test(low)) return 5;
    if (/gemini-2\.5/.test(low)) return 8;
    return 12;
  };
  return Array.from(new Set(eligible)).sort((a, b) => tierOf(a) - tierOf(b));
}

function buildFreeTtsModelPriority(rawModels) {
  const eligible = (rawModels || [])
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const name = String(m.name || '');
      if (!methods.includes('generateContent')) return false;
      if (!/^models\/gemini-/i.test(name) || !/tts/i.test(name)) return false;
      if (/(pro|3\.1-flash-tts-preview)/i.test(name)) return false;
      return true;
    })
    .map((m) => String(m.name));

  const unique = Array.from(
    new Set([
      ...eligible,
      'models/gemini-3.8-flash-lite-tts',
      'models/gemini-3.8-flash-tts',
      'models/gemini-2.5-flash-preview-tts',
    ]),
  );
  const rank = (n) => (/3\.8-flash-lite-tts/i.test(n) ? 0 : /3\.8-flash-tts/i.test(n) ? 1 : 2);
  return unique.sort((a, b) => rank(a) - rank(b));
}

function parseJsonFlexible(raw) {
  let t = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  const i1 = t.indexOf('{');
  const i2 = t.indexOf('[');
  const start = i1 >= 0 && i2 >= 0 ? Math.min(i1, i2) : Math.max(i1, i2);
  if (start >= 0) t = t.slice(start);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (end > 0) t = t.slice(0, end + 1);
  try {
    return JSON.parse(t);
  } catch {
    return JSON.parse(t.replace(/,\s*([}\]])/g, '$1'));
  }
}

function b64ToUint8(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function wrapPcmAsWav(pcmBytes, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const dataLen = pcmBytes.byteLength;
  const buf = new ArrayBuffer(44 + dataLen);
  const v = new DataView(buf);
  const w = (off, s) => {
    for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
  };
  w(0, 'RIFF');
  v.setUint32(4, 36 + dataLen, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, channels, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * channels * (bitsPerSample / 8), true);
  v.setUint16(32, channels * (bitsPerSample / 8), true);
  v.setUint16(34, bitsPerSample, true);
  w(36, 'data');
  v.setUint32(40, dataLen, true);
  new Uint8Array(buf, 44).set(pcmBytes);
  return new Uint8Array(buf);
}

function decodeAudioToWavBytes(base64Data, mimeType) {
  const raw = b64ToUint8(base64Data);
  const isRiffWav = raw.length >= 12 && raw[0] === 0x52 && raw[1] === 0x49 && raw[2] === 0x46 && raw[3] === 0x46;
  const lowMime = String(mimeType || '').toLowerCase();
  if (isRiffWav) return { bytes: raw, mime: 'audio/wav' };
  if (/mpeg|mp3/.test(lowMime)) return { bytes: raw, mime: 'audio/mpeg' };
  if (/ogg/.test(lowMime)) return { bytes: raw, mime: 'audio/ogg' };
  const rateMatch = lowMime.match(/rate=(\d+)/);
  const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
  return { bytes: wrapPcmAsWav(raw, rate, 1, 16), mime: 'audio/wav' };
}

async function testPersonalGeminiKey(key) {
  const clean = String(key || '').trim();
  if (!clean) throw new Error('আগে আপনার Google AI Studio API Key দিন।');
  const r = await fetch(`${GEMINI_API_BASE}models?pageSize=1000`, {
    headers: { 'x-goog-api-key': clean },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(d?.error?.message || 'API Key যাচাই করা যায়নি। সঠিক কী দিন।');
  }
  const models = buildFreeModelPriority(d.models || []);
  const ttsModels = buildFreeTtsModelPriority(d.models || []);
  if (!models.length) throw new Error('এই API Key-তে কোনো সচল Gemini Flash মডেল পাওয়া যায়নি।');
  return { models, ttsModels };
}

// ---------- AI PIPELINE CALLS ----------
function usingPersonalMode() {
  return rt.config.aiMode === 'personal' && Boolean(rt.personalApiKey);
}

async function generateScriptWithAi(chosenTopic) {
  const cfg = rt.config;
  const sec = Math.max(15, Math.min(60, Number(cfg.durationSec) || 30));
  const isEn = cfg.lang === 'en';
  const n = Math.max(6, Math.round(sec / 3.9));
  const wordFactor = isEn ? 2.15 : 1.85;
  const targetWords = Math.round(sec * wordFactor);
  const minWords = Math.max(30, targetWords - 8);
  const maxWords = targetWords + 8;
  const seed = `${Date.now().toString(36)}-${Math.floor(Math.random() * 900000 + 100000)}`;
  const recentTitles = rt.runs.slice(0, 15).map((r) => r.title || r.topic).filter(Boolean).join(' | ');

  const fallbackTheme =
    cfg.mode === 'compare'
      ? (isEn ? COMPARE_PAIRS_EN : COMPARE_PAIRS_BN)[Math.floor(Math.random() * 6)]
      : (isEn ? STORY_TOPICS_EN : STORY_TOPICS_BN)[Math.floor(Math.random() * (isEn ? STORY_TOPICS_EN.length : STORY_TOPICS_BN.length))];

  let prompt = '';
  if (cfg.mode === 'story') {
    prompt = isEn
      ? `You write viral English voiceovers for 9:16 2D cartoon animated story Reels.
CREATIVITY SEED: #${seed}
${chosenTopic ? `TOPIC: ${chosenTopic}` : `THEME ANGLE: ${fallbackTheme}\nAVOID REPEATING: ${recentTitles}`}
STRICT DURATION: ~${sec} seconds. Write EXACTLY ${n} short punchy sentences totaling ${minWords}-${maxWords} words.
Line 1: strong scroll-stopping hook. Middle lines: vivid everyday actions + quoted dialogue. Last line: memorable moral. No emojis.
Return JSON only:
{"title":"2-4 word title","topic":"...","lines":["sentence 1","sentence 2"],"caption":"2-line English Reels caption with CTA question","hashtags":["#Shorts","#Story","#Reels"]}`
      : `You write viral Bangla voiceovers for 9:16 2D cartoon animated story Reels.
CREATIVITY SEED: #${seed}
${chosenTopic ? `USER TOPIC: ${chosenTopic}` : `THEME DIRECTION: ${fallbackTheme}\nALREADY USED (NEVER REPEAT): ${recentTitles}`}
STRICT DURATION BUDGET: Finish in ~${sec} seconds. Write EXACTLY ${n} short Bangla sentences, TOTAL ${minWords}-${maxWords} Bangla words (6-7 words/line max).
Line 1 = strong hook, middle = turning point & spoken dialogue inside quotes, last line = punchy one-line Bangla moral. No emojis, no numbering.
Return JSON only:
{"title":"short Bangla title (2-4 words)","topic":"...","lines":["sentence 1","sentence 2"],"caption":"2-line Bangla caption ending with a question","hashtags":["#BanglaStory","#Reels","#Shorts"]}`;
  } else {
    prompt = isEn
      ? `You write viral English comparison voiceovers for 9:16 2D animated Reels.
CREATIVITY SEED: #${seed}
${chosenTopic ? `TOPIC: ${chosenTopic}` : `PICK FRESH PAIR LIKE: ${fallbackTheme}\nAVOID: Butter vs Ghee, ${recentTitles}`}
Write EXACTLY ${n} short sentences (${minWords}-${maxWords} total words). Line 1 hook question, middle lines alternate clear accurate differences, last line crisp takeaway. No emojis.
Return JSON only:
{"title":"X vs Y","left":"X","right":"Y","topic":"...","lines":["..."],"caption":"2-line caption","hashtags":["#Comparison","#Shorts"]}`
      : `You write viral Bangla comparison voiceovers for 9:16 2D animated Reels.
CREATIVITY SEED: #${seed}
${chosenTopic ? `TOPIC: ${chosenTopic}` : `PICK FRESH PAIR LIKE: ${fallbackTheme}\nFORBIDDEN: মাখন বনাম ঘি, ${recentTitles}`}
Write EXACTLY ${n} short Bangla sentences (${minWords}-${maxWords} total words). Line 1 hook question, middle lines alternate accurate differences, last line crisp takeaway. No emojis.
Return JSON only:
{"title":"X বনাম Y","left":"X","right":"Y","topic":"...","lines":["..."],"caption":"2-line Bangla caption","hashtags":["#BanglaFacts","#Reels","#Shorts"]}`;
  }

  if (usingPersonalMode()) {
    let models = rt.personalKeyStatus.models;
    if (!models?.length) {
      const probed = await testPersonalGeminiKey(rt.personalApiKey);
      rt.personalKeyStatus = { checked: true, ok: true, ...probed, error: '' };
      models = probed.models;
    }
    for (const modelName of models) {
      const isG4 = /gemini-4-/i.test(modelName);
      const genCfg = isG4
        ? { maxOutputTokens: 2048, responseMimeType: 'application/json' }
        : { temperature: chosenTopic ? 0.75 : 1.0, maxOutputTokens: 2048, responseMimeType: 'application/json' };
      const resp = await fetch(`${GEMINI_API_BASE}${modelName}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': rt.personalApiKey },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: genCfg }),
      });
      const d = await resp.json().catch(() => ({}));
      if (resp.ok) {
        const txt = (d.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
        const parsed = parseJsonFlexible(txt);
        if (Array.isArray(parsed?.lines) && parsed.lines.length) return parsed;
      }
    }
    throw new Error('পার্সোনাল Gemini API Key দিয়ে স্ক্রিপ্ট তৈরি করা যায়নি।');
  }

  const token = await getCurrentIdToken();
  if (!token) throw new Error('KLORIX Auto AI ব্যবহার করতে অনুগ্রহ করে লগইন করুন বা Connections-এ Personal API Key দিন।');
  const r = await fetch('/api/ai/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      tool: 'reels-script',
      parts: [{ text: prompt }],
      json: true,
      temperature: chosenTopic ? 0.75 : 1.0,
      maxOutputTokens: 2048,
      fast: true,
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || 'KLORIX AI দিয়ে স্ক্রিপ্ট তৈরি করা যায়নি।');
  const out = d.parsed || parseJsonFlexible(d.text);
  if (!Array.isArray(out?.lines) || !out.lines.length) throw new Error('AI স্ক্রিপ্ট ফরম্যাট সঠিক আসেনি।');
  return out;
}

async function generateVoiceoverWithAi(lines) {
  const cfg = rt.config;
  const isEn = cfg.lang === 'en';
  const endPunct = isEn ? '.' : '।';
  const voiceName = cfg.voiceName || 'Puck';
  const voiceAccent = isEn ? 'natural clear English' : 'Bangladeshi Bengali';
  const styles = {
    reels: `Clear, energetic, ${voiceAccent} Reels narrator voice with crisp pronunciation and a short natural pause between each line.`,
    story: `Warm, expressive, ${voiceAccent} storytelling voice with genuine emotion and a clear half-second pause between each line.`,
    dramatic: `Deep, cinematic, dramatic ${voiceAccent} narrator voice with steady pacing and expressive pauses between sentences.`,
  };
  const styleDesc = styles[cfg.ttsStyle] || styles.reels;
  const cleanScript = lines.map((l) => (/[.!?।؟。！？]$/.test(l) ? l : l + endPunct)).join('\n\n');

  if (usingPersonalMode()) {
    const queue = rt.personalKeyStatus.ttsModels?.length
      ? rt.personalKeyStatus.ttsModels
      : ['models/gemini-3.8-flash-lite-tts', 'models/gemini-3.8-flash-tts', 'models/gemini-2.5-flash-preview-tts'];
    for (const modelName of queue) {
      const is38 = /gemini-3\.8/i.test(modelName);
      const body = {
        contents: [
          {
            role: 'user',
            parts: is38
              ? [{ text: cleanScript, speechMetadata: { style: styleDesc } }]
              : [{ text: `Read naturally (${styleDesc}). Speak ONLY the script lines below:\n\n${cleanScript}` }],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
        },
      };
      const resp = await fetch(`${GEMINI_API_BASE}${modelName}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': rt.personalApiKey },
        body: JSON.stringify(body),
      });
      const d = await resp.json().catch(() => ({}));
      if (resp.ok) {
        const part = (d.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data || p?.inline_data?.data);
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          return decodeAudioToWavBytes(inline.data, inline.mimeType || inline.mime_type || 'audio/wav');
        }
      }
    }
    throw new Error('পার্সোনাল API Key দিয়ে ভয়েসওভার অডিও তৈরি করা যায়নি।');
  }

  const token = await getCurrentIdToken();
  if (!token) throw new Error('KLORIX Auto TTS ব্যবহার করতে লগইন করুন বা Personal API Key দিন।');
  const r = await fetch('/api/ai/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      text: cleanScript,
      voiceName,
      styleDesc,
      promptFallback: `Read naturally (${styleDesc}). Speak ONLY these lines:\n\n${cleanScript}`,
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.audioBase64) throw new Error(d?.error || 'ভয়েসওভার অডিও তৈরি করা যায়নি।');
  return decodeAudioToWavBytes(d.audioBase64, d.mimeType || 'audio/wav');
}

async function generateSocialSeoWithAi(title, topic, lines) {
  const token = await getCurrentIdToken();
  const body = {
    title,
    topic,
    language: rt.config.lang === 'en' ? 'en' : 'bn',
    mode: rt.config.mode,
    lines,
  };
  if (usingPersonalMode()) {
    body.personalApiKey = rt.personalApiKey;
  }
  const resp = await fetch('/api/flowrix/seo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const d = await resp.json().catch(() => ({}));
  if (!resp.ok || !d.seo) {
    throw new Error(d?.error || 'AI SEO তৈরি করা যায়নি।');
  }
  return d.seo;
}

// ---------- CARTOON ANIMATION ENGINE BRIDGE ----------
function renderCartoonViaEngine(payload) {
  return new Promise((resolve, reject) => {
    const frame = document.getElementById('kxf-engine-frame');
    if (!(frame instanceof HTMLIFrameElement) || !frame.contentWindow) {
      reject(new Error('Cartoon Animation ইঞ্জিন ফ্রেম পাওয়া যায়নি। পেজ রিলোড করে আবার চেষ্টা করুন।'));
      return;
    }

    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      window.removeEventListener('message', onMsg);
      reject(new Error('ভিডিও রেন্ডার টাইমআউট হয়েছে। অনুগ্রহ করে ট্যাবটি খোলা রেখে আবার চেষ্টা করুন।'));
    }, 150_000);

    const onMsg = async (ev) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.source !== frame.contentWindow) return;
      const msg = ev.data || {};
      if (msg.type === 'klorix-token-req') {
        const token = await getCurrentIdToken();
        try {
          frame.contentWindow.postMessage({ type: 'klorix-token-res', id: msg.id, token }, window.location.origin);
        } catch {}
        return;
      }
      if (msg.jobId !== jobId) return;

      if (msg.type === 'klorix-flowrix-phase') {
        if (msg.phase === 'planning') {
          addLog('Director AI দৃশ্যের অ্যাকশন, চরিত্র ও লোকেশন পরিকল্পনা করছে...', 'info');
        } else if (msg.phase === 'rendering') {
          addLog(`1080×1920 কার্টুন অ্যানিমেশন রেকর্ড শুরু হয়েছে (${Number(msg.duration || 0).toFixed(1)}s)...`, 'info');
        }
        return;
      }
      if (msg.type === 'klorix-flowrix-progress') {
        rt.renderPct = Number(msg.pct || 0);
        const bar = document.getElementById('kxf-render-pct-bar');
        const txt = document.getElementById('kxf-render-pct-txt');
        const nBar = document.getElementById('kxf-node-render-bar');
        const nTxt = document.getElementById('kxf-node-render-pct');
        if (bar) bar.style.width = `${rt.renderPct}%`;
        if (txt) txt.textContent = `${rt.renderPct}%`;
        if (nBar) nBar.style.width = `${rt.renderPct}%`;
        if (nTxt) nTxt.textContent = `${rt.renderPct}%`;
        return;
      }
      if (msg.type === 'klorix-flowrix-rendered') {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        window.removeEventListener('message', onMsg);
        const blob = new Blob([msg.buffer], { type: msg.mimeType || 'video/mp4' });
        resolve({
          blob,
          mimeType: msg.mimeType || 'video/mp4',
          ext: msg.ext || 'mp4',
          duration: Number(msg.duration || 0),
          plan: msg.plan || null,
        });
        return;
      }
      if (msg.type === 'klorix-flowrix-error') {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        window.removeEventListener('message', onMsg);
        reject(new Error(msg.error || 'রেন্ডার ব্যর্থ হয়েছে।'));
      }
    };

    window.addEventListener('message', onMsg);

    const bytesCopy = new Uint8Array(payload.audioBytes).buffer;
    frame.contentWindow.postMessage(
      {
        type: 'klorix-flowrix-render',
        jobId,
        mode: payload.mode,
        lang: payload.lang,
        topic: payload.topic,
        scriptMeta: payload.scriptMeta,
        lines: payload.lines,
        audioBytes: bytesCopy,
        audioMime: payload.audioMime,
        audioName: 'voiceover.wav',
        showFace: payload.showFace,
        showCaption: payload.showCaption,
        aiConfig: {
          managedReady: Boolean(rt.aiStatus.managedReady && !usingPersonalMode()),
          personalKey: usingPersonalMode() ? rt.personalApiKey : '',
        },
      },
      window.location.origin,
      [bytesCopy],
    );
  });
}

// ---------- LOGGING & PIPELINE RUNNER ----------
function addLog(message, level = 'info') {
  const ts = new Date().toLocaleTimeString('en-GB', { hour12: false });
  rt.logs.unshift({ ts, message, level });
  if (rt.logs.length > 50) rt.logs.length = 50;
  updateDynamicUi();
}

function setNodeState(key, status, note) {
  rt.nodeStates[key] = { status, note };
  updateDynamicUi();
}

function computeNextScheduleIso(cfg) {
  const now = new Date();
  if (cfg.scheduleType === 'daily') {
    const [hh, mm] = String(cfg.dailyTime || '19:00').split(':').map((n) => parseInt(n, 10));
    const target = new Date(now);
    target.setHours(Number.isFinite(hh) ? hh : 19, Number.isFinite(mm) ? mm : 0, 0, 0);
    if (target.getTime() <= now.getTime() + 15_000) {
      target.setDate(target.getDate() + 1);
    }
    return target.toISOString();
  }
  const hrs = Math.max(1, Math.min(48, Number(cfg.intervalHours) || 6));
  return new Date(now.getTime() + hrs * 3600_000).toISOString();
}

function pickNextTopicForRun(isScheduled) {
  const queueLines = String(rt.config.topicQueue || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  if (isScheduled && queueLines.length) {
    const idx = Number(rt.config.queueCursor || 0) % queueLines.length;
    rt.config.queueCursor = (idx + 1) % queueLines.length;
    return queueLines[idx];
  }
  return String(rt.config.topic || '').trim();
}

async function persistWorkflowState(user, silent = true) {
  if (!user?.uid) return;
  rt.saving = true;
  if (!silent) updateDynamicUi();
  try {
    await saveAutomationWorkflow(user, {
      workflowName: rt.config.workflowName,
      configJson: JSON.stringify(rt.config),
      runsJson: JSON.stringify(rt.runs.slice(0, 30)),
      scheduleEnabled: Boolean(rt.config.scheduleEnabled),
      nextRunAt: rt.config.nextRunAt || '',
      lastRunAt: rt.config.lastRunAt || '',
    });
    if (!silent) {
      rt.saveNotice = 'Workflow ও Schedule সেভ হয়েছে ✓';
      window.setTimeout(() => {
        if (rt.mounted) {
          rt.saveNotice = '';
          updateDynamicUi();
        }
      }, 2600);
    }
  } catch (err) {
    if (!silent) addLog(err?.message || 'Workflow সেভ ব্যর্থ হয়েছে।', 'error');
  } finally {
    rt.saving = false;
    updateDynamicUi();
  }
}

async function publishVideoTargets(state) {
  const art = rt.artifacts;
  if (!art.videoBlob) throw new Error('প্রথমে একটি কার্টুন Reel ভিডিও তৈরি বা রেন্ডার করুন।');

  const cfg = rt.config;
  const doYt = Boolean(cfg.enableYoutube && rt.connections.google.connected);
  const doFb = Boolean(cfg.enableFacebook && rt.connections.facebook.connected);

  if (!doYt && !doFb) {
    throw new Error('আপলোড করার জন্য কমপক্ষে একটি সংযুক্ত প্ল্যাটফর্ম (YouTube বা Facebook Page) চালু করুন।');
  }

  const seo = art.seo || {};
  const ytTitle = String(seo.ytTitle || art.scriptMeta?.title || 'Nex8n Animated Short #Shorts').slice(0, 100);
  const ytDesc = [seo.ytDescription || '', ...(seo.ytHashtags || [])].filter(Boolean).join('\n\n');
  const fbDesc = [seo.fbCaption || seo.ytDescription || ytTitle, ...(seo.fbHashtags || [])].filter(Boolean).join('\n\n');

  const tasks = [];
  if (cfg.enableYoutube) {
    if (!rt.connections.google.connected) {
      setNodeState('youtube', 'skipped', 'Not connected');
    } else {
      setNodeState('youtube', 'running', 'Uploading Short...');
      addLog('YouTube Shorts-এ ভিডিও আপলোড শুরু হয়েছে...', 'info');
      tasks.push(
        fetch('/api/flowrix/publish/youtube', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': art.videoMime || 'video/mp4',
            'X-Flowrix-Meta': encodeMetaHeader({
              title: ytTitle,
              description: ytDesc,
              tags: seo.ytTags || [],
              privacyStatus: cfg.ytPrivacy || 'public',
            }),
          },
          body: art.videoBlob,
        })
          .then(async (r) => {
            const d = await r.json().catch(() => ({}));
            if (!r.ok || !d.ok) throw new Error(d?.error || `YouTube upload error (${r.status})`);
            art.publishResults.youtube = d;
            setNodeState('youtube', 'success', 'Published');
            addLog(`✓ YouTube Shorts প্রকাশিত হয়েছে: ${d.url}`, 'ok');
            return { platform: 'youtube', ok: true, data: d };
          })
          .catch((err) => {
            art.publishResults.youtube = { ok: false, error: err?.message || 'Upload failed' };
            setNodeState('youtube', 'error', 'Failed');
            addLog(`✕ YouTube আপলোড ব্যর্থ: ${err?.message || 'Unknown error'}`, 'error');
            return { platform: 'youtube', ok: false, error: err?.message };
          }),
      );
    }
  } else {
    setNodeState('youtube', 'skipped', 'Disabled');
  }

  if (cfg.enableFacebook) {
    if (!rt.connections.facebook.connected) {
      setNodeState('facebook', 'skipped', 'Not connected');
    } else {
      setNodeState('facebook', 'running', 'Publishing Reel...');
      addLog('Facebook Page-এ Reel আপলোড শুরু হয়েছে...', 'info');
      tasks.push(
        fetch('/api/flowrix/publish/facebook', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': art.videoMime || 'video/mp4',
            'X-Flowrix-Meta': encodeMetaHeader({
              pageId: rt.connections.facebook.selectedPageId || '',
              title: ytTitle,
              description: fbDesc,
            }),
          },
          body: art.videoBlob,
        })
          .then(async (r) => {
            const d = await r.json().catch(() => ({}));
            if (!r.ok || !d.ok) throw new Error(d?.error || `Facebook upload error (${r.status})`);
            art.publishResults.facebook = d;
            setNodeState('facebook', 'success', 'Published');
            addLog(`✓ Facebook Page (${d.pageName || 'Page'})-এ প্রকাশিত হয়েছে: ${d.url}`, 'ok');
            return { platform: 'facebook', ok: true, data: d };
          })
          .catch((err) => {
            art.publishResults.facebook = { ok: false, error: err?.message || 'Upload failed' };
            setNodeState('facebook', 'error', 'Failed');
            addLog(`✕ Facebook আপলোড ব্যর্থ: ${err?.message || 'Unknown error'}`, 'error');
            return { platform: 'facebook', ok: false, error: err?.message };
          }),
      );
    }
  } else {
    setNodeState('facebook', 'skipped', 'Disabled');
  }

  await Promise.all(tasks);
  if (state?.user) await persistWorkflowState(state.user, true);
}

async function runFullPipeline(state, { scheduled = false } = {}) {
  if (rt.running) return;
  if (!rt.engineReady) {
    addLog('Cartoon Animation ইঞ্জিন এখনো লোড হচ্ছে, ২ সেকেন্ড পর আবার চেষ্টা করুন।', 'error');
    return;
  }
  const hasAi = usingPersonalMode() || rt.aiStatus.managedReady;
  if (!hasAi) {
    rt.activeTab = 'connections';
    updateDynamicUi();
    addLog('AI সক্রিয় নয়। Connections ট্যাবে KLORIX Auto AI অথবা Personal Gemini API Key সেট করুন।', 'error');
    return;
  }

  rt.running = true;
  rt.abortRequested = false;
  rt.renderPct = 0;
  rt.artifacts.publishResults = { youtube: null, facebook: null };

  // Reset node indicators
  setNodeState('trigger', 'success', scheduled ? 'Auto Schedule' : 'Manual Test');
  setNodeState('script', 'idle', 'Queued');
  setNodeState('tts', 'idle', 'Queued');
  setNodeState('render', 'idle', 'Queued');
  setNodeState('seo', 'idle', 'Queued');
  setNodeState('youtube', rt.config.enableYoutube ? 'idle' : 'skipped', rt.config.enableYoutube ? 'Queued' : 'Disabled');
  setNodeState('facebook', rt.config.enableFacebook ? 'idle' : 'skipped', rt.config.enableFacebook ? 'Queued' : 'Disabled');

  const chosenTopic = pickNextTopicForRun(scheduled);
  rt.artifacts.topic = chosenTopic;
  let runStatus = 'failed';
  let runTitle = chosenTopic || 'AI Auto Reel';
  let runError = '';

  try {
    // STEP 1: SCRIPT
    rt.selectedNode = 'script';
    setNodeState('script', 'running', 'Writing script...');
    addLog(`Step 1/5: AI ${rt.config.mode === 'compare' ? 'Comparison' : 'Cartoon Story'} স্ক্রিপ্ট লিখছে...`, 'info');
    const scriptRes = await generateScriptWithAi(chosenTopic);
    const lines = (scriptRes.lines || []).map((s) => String(s || '').trim()).filter(Boolean);
    if (!lines.length) throw new Error('স্ক্রিপ্ট খালি এসেছে।');
    rt.artifacts.scriptMeta = scriptRes;
    rt.artifacts.lines = lines;
    runTitle = scriptRes.title || scriptRes.topic || chosenTopic || 'Animated Reel';
    setNodeState('script', 'success', `${lines.length} lines`);
    addLog(`✓ স্ক্রিপ্ট তৈরি সম্পন্ন: "${runTitle}" (${lines.length} লাইন)`, 'ok');

    // STEP 2: VOICEOVER TTS
    rt.selectedNode = 'tts';
    setNodeState('tts', 'running', `Voice: ${rt.config.voiceName}`);
    addLog(`Step 2/5: Gemini TTS দিয়ে ভয়েসওভার অডিও (${rt.config.voiceName}) তৈরি হচ্ছে...`, 'info');
    const ttsOut = await generateVoiceoverWithAi(lines);
    if (rt.artifacts.audioUrl) {
      try {
        URL.revokeObjectURL(rt.artifacts.audioUrl);
      } catch {}
    }
    rt.artifacts.audioBytes = ttsOut.bytes;
    rt.artifacts.audioMime = ttsOut.mime;
    rt.artifacts.audioUrl = URL.createObjectURL(new Blob([ttsOut.bytes], { type: ttsOut.mime }));
    setNodeState('tts', 'success', 'Audio ready');
    addLog('✓ ভয়েসওভার অডিও প্রস্তুত হয়েছে।', 'ok');

    // STEP 3: 1080x1920 CARTOON ANIMATION RENDER
    rt.selectedNode = 'render';
    setNodeState('render', 'running', 'Rendering 9:16...');
    addLog('Step 3/5: 1080×1920 কার্টুন অ্যানিমেশন ভিডিও তৈরি হচ্ছে...', 'info');
    const videoOut = await renderCartoonViaEngine({
      mode: rt.config.mode,
      lang: rt.config.lang,
      topic: scriptRes.topic || chosenTopic,
      scriptMeta: scriptRes,
      lines,
      audioBytes: ttsOut.bytes,
      audioMime: ttsOut.mime,
      showFace: rt.config.showFace,
      showCaption: rt.config.showCaption,
    });
    if (rt.artifacts.videoUrl) {
      try {
        URL.revokeObjectURL(rt.artifacts.videoUrl);
      } catch {}
    }
    rt.artifacts.videoBlob = videoOut.blob;
    rt.artifacts.videoUrl = URL.createObjectURL(videoOut.blob);
    rt.artifacts.videoMime = videoOut.mimeType;
    rt.artifacts.videoExt = videoOut.ext;
    rt.artifacts.videoDuration = videoOut.duration;
    setNodeState('render', 'success', `${videoOut.duration.toFixed(1)}s ${videoOut.ext.toUpperCase()}`);
    addLog(`✓ 1080×1920 কার্টুন Reel রেন্ডার সম্পন্ন (${(videoOut.blob.size / (1024 * 1024)).toFixed(1)} MB ${videoOut.ext.toUpperCase()})`, 'ok');

    // STEP 4: AI SOCIAL SEO
    rt.selectedNode = 'seo';
    setNodeState('seo', 'running', 'Generating SEO...');
    addLog('Step 4/5: YouTube Shorts ও Facebook Reels-এর জন্য AI SEO তৈরি হচ্ছে...', 'info');
    try {
      const seoRes = await generateSocialSeoWithAi(runTitle, scriptRes.topic || chosenTopic, lines);
      rt.artifacts.seo = seoRes;
      setNodeState('seo', 'success', 'SEO ready');
      addLog(`✓ SEO প্রস্তুত: "${seoRes.ytTitle}"`, 'ok');
    } catch (seoErr) {
      const fallbackTags = (scriptRes.hashtags || []).map((t) => String(t).replace(/^#/, ''));
      rt.artifacts.seo = {
        ytTitle: `${runTitle} #Shorts`,
        ytDescription: scriptRes.caption || runTitle,
        ytTags: fallbackTags,
        ytHashtags: scriptRes.hashtags || ['#Shorts'],
        fbCaption: scriptRes.caption || runTitle,
        fbHashtags: scriptRes.hashtags || ['#Reels'],
      };
      setNodeState('seo', 'success', 'Fallback SEO');
      addLog(`SEO AI সীমাবদ্ধতায় অটো-জেনারেটেড ক্যাপশন ব্যবহার করা হয়েছে (${seoErr?.message || ''})`, 'info');
    }

    // STEP 5: PUBLISH (IF AUTO-PUBLISH & AT LEAST ONE CONNECTED TARGET ENABLED)
    const hasConnectedTarget =
      (rt.config.enableYoutube && rt.connections.google.connected) ||
      (rt.config.enableFacebook && rt.connections.facebook.connected);

    if (rt.config.autoPublish && hasConnectedTarget) {
      addLog('Step 5/5: নির্বাচিত প্ল্যাটফর্মে অটো-পাবলিশ শুরু হচ্ছে...', 'info');
      await publishVideoTargets(state);
      const ytOk = rt.artifacts.publishResults.youtube?.ok;
      const fbOk = rt.artifacts.publishResults.facebook?.ok;
      const ytTried = rt.config.enableYoutube && rt.connections.google.connected;
      const fbTried = rt.config.enableFacebook && rt.connections.facebook.connected;
      if ((ytTried && ytOk) || (fbTried && fbOk)) {
        runStatus = (ytTried && !ytOk) || (fbTried && !fbOk) ? 'partial' : 'published';
      } else {
        runStatus = 'rendered';
        runError = rt.artifacts.publishResults.youtube?.error || rt.artifacts.publishResults.facebook?.error || 'Publish failed';
      }
    } else {
      setNodeState('youtube', rt.config.enableYoutube ? 'skipped' : 'skipped', rt.connections.google.connected ? 'Manual Review' : 'Not Connected');
      setNodeState('facebook', rt.config.enableFacebook ? 'skipped' : 'skipped', rt.connections.facebook.connected ? 'Manual Review' : 'Not Connected');
      runStatus = 'rendered';
      addLog('✓ ভিডিও ও SEO প্রস্তুত! ডান পাশ থেকে প্রিভিউ দেখে "Publish Now" বাটনে ক্লিক করে আপলোড করতে পারবেন।', 'ok');
    }
  } catch (err) {
    runStatus = 'failed';
    runError = err?.message || 'অটোমেশন রান ব্যর্থ হয়েছে।';
    addLog(`✕ ${runError}`, 'error');
    for (const k of ['script', 'tts', 'render', 'seo']) {
      if (rt.nodeStates[k]?.status === 'running') setNodeState(k, 'error', 'Failed');
    }
  } finally {
    rt.running = false;
    rt.config.lastRunAt = new Date().toISOString();
    if (rt.config.scheduleEnabled) {
      rt.config.nextRunAt = computeNextScheduleIso(rt.config);
    }
    rt.runs.unshift({
      id: `run_${Date.now()}`,
      at: new Date().toISOString(),
      title: runTitle,
      status: runStatus,
      duration: Number(rt.artifacts.videoDuration || 0),
      ytUrl: rt.artifacts.publishResults.youtube?.url || '',
      fbUrl: rt.artifacts.publishResults.facebook?.url || '',
      error: runError,
    });
    if (rt.runs.length > 30) rt.runs.length = 30;
    if (state?.user) await persistWorkflowState(state.user, true);
    updateDynamicUi();
  }
}

// ---------- OAUTH CONNECTIONS ----------
async function refreshConnections() {
  rt.connections.loading = true;
  updateDynamicUi();
  try {
    const resp = await fetch('/api/flowrix/connections', { credentials: 'include' });
    const d = await resp.json().catch(() => ({}));
    if (resp.ok && d.ok) {
      rt.connections = {
        loading: false,
        googleConfigured: Boolean(d.googleConfigured),
        facebookConfigured: Boolean(d.facebookConfigured),
        callbackUrls: d.callbackUrls || { google: '', facebook: '' },
        google: d.google || { connected: false, email: '', name: '', selectedChannelId: '', channels: [] },
        facebook: d.facebook || { connected: false, userName: '', selectedPageId: '', pages: [] },
      };
    } else {
      rt.connections.loading = false;
    }
  } catch {
    rt.connections.loading = false;
  }
  updateDynamicUi();
}

async function launchOAuthPopup(provider) {
  const endpoint = provider === 'facebook' ? '/api/flowrix/oauth/facebook/url' : '/api/flowrix/oauth/google/url';
  // Open popup synchronously inside user click so browsers never block it
  const popup = window.open('about:blank', `flowrix_oauth_${provider}`, 'width=560,height=680,menubar=no,toolbar=no');
  try {
    const resp = await fetch(endpoint, { credentials: 'include' });
    const d = await resp.json().catch(() => ({}));
    if (!resp.ok || !d.url) {
      if (popup && !popup.closed) popup.close();
      addLog(d?.error || `${provider} OAuth সেটআপ করা নেই।`, 'error');
      rt.activeTab = 'connections';
      updateDynamicUi();
      return;
    }
    if (!popup || popup.closed) {
      addLog('পপআপ ব্লক হয়েছে! অনুগ্রহ করে ব্রাউজারে popup অনুমতি দিন।', 'error');
      return;
    }
    popup.location.href = d.url;

    const cleanupPopupWatcher = () => {
      window.removeEventListener('message', onAuthMsg);
      window.clearInterval(pollTimer);
    };
    const onAuthMsg = (ev) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.source !== popup) return;
      const msg = ev.data || {};
      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        cleanupPopupWatcher();
        addLog(`✓ ${provider === 'google' ? 'Google / YouTube' : 'Facebook Page'} সফলভাবে কানেক্ট হয়েছে!`, 'ok');
        void refreshConnections();
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        cleanupPopupWatcher();
        addLog(`✕ OAuth ব্যর্থ: ${msg.error || 'Authentication cancelled'}`, 'error');
      }
    };
    window.addEventListener('message', onAuthMsg);

    const pollTimer = window.setInterval(() => {
      if (popup.closed) {
        cleanupPopupWatcher();
        void refreshConnections();
      }
    }, 550);
  } catch (err) {
    if (popup && !popup.closed) popup.close();
    addLog(err?.message || 'OAuth সংযোগ শুরু করা যায়নি।', 'error');
  }
}

// ---------- VIEW RENDERERS ----------
function statusBadgeHtml(st) {
  const s = st?.status || 'idle';
  const labels = { idle: 'READY', running: 'RUNNING', success: 'DONE', error: 'ERROR', skipped: 'SKIPPED' };
  const textCls =
    s === 'running'
      ? 'text-sky-600 dark:text-[#00D2FF]'
      : s === 'success'
        ? 'text-emerald-600 dark:text-emerald-400'
        : s === 'error'
          ? 'text-rose-600 dark:text-rose-400'
          : 'kx-subtle';
  return `
    <span class="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider ${textCls}">
      <span class="kxf-status-dot kxf-dot-${s}"></span>
      <span>${esc(st?.note || labels[s] || 'READY')}</span>
    </span>
  `;
}

function getNodePreviewHtml(id) {
  const cfg = rt.config;
  const art = rt.artifacts;
  const st = rt.nodeStates[id]?.status || 'idle';

  if (id === 'trigger') {
    const topicPreview = art.topic || cfg.topic || 'Auto Fresh AI Topic';
    return `<p class="mt-2 rounded-lg bg-slate-50 px-2 py-1.5 text-[10px] leading-snug kx-muted truncate dark:bg-[#0b132b]" title="${esc(topicPreview)}">Topic: ${esc(topicPreview)}</p>`;
  }

  if (id === 'script') {
    if (st === 'running') {
      return `<p class="mt-2 rounded-lg bg-sky-500/10 px-2 py-1.5 text-[10px] font-medium text-sky-700 dark:text-[#00D2FF]">AI স্ক্রিপ্ট জেনারেট করছে...</p>`;
    }
    if (art.lines.length) {
      const titleTxt = art.scriptMeta?.title || art.topic || 'Script Ready';
      const firstLine = art.lines[0] || '';
      return `
        <div class="mt-2 rounded-lg bg-slate-50 px-2 py-1.5 text-[10px] leading-snug dark:bg-[#0b132b]">
          <p class="truncate font-bold kx-text">${esc(titleTxt)}</p>
          <p class="mt-0.5 line-clamp-2 kx-muted">“${esc(firstLine)}”</p>
        </div>
      `;
    }
    return '';
  }

  if (id === 'tts') {
    if (st === 'running') {
      return `<p class="mt-2 rounded-lg bg-sky-500/10 px-2 py-1.5 text-[10px] font-medium text-sky-700 dark:text-[#00D2FF]">ভয়েস অডিও (${esc(cfg.voiceName)}) তৈরি হচ্ছে...</p>`;
    }
    if (art.audioBytes?.length) {
      const kb = Math.max(1, Math.round(art.audioBytes.byteLength / 1024));
      return `<p class="mt-2 rounded-lg bg-emerald-500/10 px-2 py-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">অডিও প্রস্তুত · ${kb} KB WAV</p>`;
    }
    return '';
  }

  if (id === 'render') {
    if (st === 'running') {
      return `
        <div class="mt-2 rounded-lg bg-sky-500/10 px-2 py-1.5">
          <div class="flex items-center justify-between text-[10px] font-semibold text-sky-700 dark:text-[#00D2FF]">
            <span>9:16 রেন্ডারিং</span>
            <span id="kxf-node-render-pct" class="font-mono tabular-nums">${rt.renderPct}%</span>
          </div>
          <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div id="kxf-node-render-bar" class="h-full bg-sky-600 transition-all duration-150 dark:bg-[#00D2FF]" style="width:${rt.renderPct}%"></div>
          </div>
        </div>
      `;
    }
    if (art.videoBlob) {
      const mb = (art.videoBlob.size / (1024 * 1024)).toFixed(1);
      return `<p class="mt-2 rounded-lg bg-emerald-500/10 px-2 py-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">${Number(art.videoDuration || 0).toFixed(1)}s ${esc(art.videoExt.toUpperCase())} · ${mb} MB</p>`;
    }
    return '';
  }

  if (id === 'seo') {
    if (st === 'running') {
      return `<p class="mt-2 rounded-lg bg-sky-500/10 px-2 py-1.5 text-[10px] font-medium text-sky-700 dark:text-[#00D2FF]">YouTube ও FB SEO লিখছে...</p>`;
    }
    if (art.seo?.ytTitle) {
      return `
        <div class="mt-2 rounded-lg bg-slate-50 px-2 py-1.5 text-[10px] leading-snug dark:bg-[#0b132b]">
          <p class="truncate font-semibold kx-text">${esc(art.seo.ytTitle)}</p>
          <p class="mt-0.5 truncate kx-subtle">${(art.seo.ytHashtags || []).slice(0, 3).map(esc).join(' ')}</p>
        </div>
      `;
    }
    return '';
  }

  if (id === 'youtube') {
    if (art.publishResults.youtube?.url) {
      return `<p class="mt-2 truncate rounded-lg bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">✓ Shorts লাইভ হয়েছে</p>`;
    }
    if (art.publishResults.youtube?.error) {
      return `<p class="mt-2 truncate rounded-lg bg-rose-500/10 px-2 py-1 text-[10px] text-rose-600">${esc(art.publishResults.youtube.error)}</p>`;
    }
    return '';
  }

  if (id === 'facebook') {
    if (art.publishResults.facebook?.url) {
      return `<p class="mt-2 truncate rounded-lg bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">✓ FB Reel লাইভ হয়েছে</p>`;
    }
    if (art.publishResults.facebook?.error) {
      return `<p class="mt-2 truncate rounded-lg bg-rose-500/10 px-2 py-1 text-[10px] text-rose-600">${esc(art.publishResults.facebook.error)}</p>`;
    }
    return '';
  }

  return '';
}

function renderWorkflowNodeCard({ id, stepNo, title, subtitle, icon, stateObj, toggleHtml = '' }) {
  const s = stateObj?.status || 'idle';
  const selected = rt.selectedNode === id;
  const previewHtml = getNodePreviewHtml(id);
  return `
    <div
      data-kxf-node="${id}"
      class="kxf-node kxf-st-${s} ${selected ? 'is-selected' : ''} w-full min-w-[192px] max-w-[248px] shrink-0 p-3.5 pl-4"
    >
      <div class="kxf-node-accent"></div>
      <div class="flex items-start justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border kx-border bg-slate-50 text-sky-600 dark:bg-[#0b132b] dark:text-[#00D2FF]">
            <i data-lucide="${icon}" class="h-3.5 w-3.5"></i>
          </div>
          <div class="min-w-0">
            <p class="truncate text-xs font-bold kx-text"><span class="font-mono text-[10px] kx-subtle">${stepNo}.</span> ${esc(title)}</p>
            <p class="truncate text-[11px] kx-muted">${esc(subtitle)}</p>
          </div>
        </div>
        ${toggleHtml}
      </div>
      ${previewHtml}
      <div class="mt-2.5 flex items-center justify-between border-t kx-border pt-2">
        ${statusBadgeHtml(stateObj)}
      </div>
    </div>
  `;
}

function renderStepWire(fromKey, toKeys, branch = false) {
  const fromSt = rt.nodeStates[fromKey]?.status || 'idle';
  const anyRunning = toKeys.some((k) => rt.nodeStates[k]?.status === 'running');
  const anyDone = toKeys.some((k) => rt.nodeStates[k]?.status === 'success');
  const cls = fromSt === 'success' && anyRunning ? 'flowing' : fromSt === 'success' && anyDone ? 'done' : '';
  return `<div class="kxf-wire ${cls}" title="${cls === 'flowing' ? 'ডাটা এই ধাপে যাচ্ছে...' : cls === 'done' ? 'সম্পন্ন' : ''}"><i data-lucide="${branch ? 'git-branch' : 'arrow-right'}" class="h-4 w-4 rotate-90 xl:rotate-0"></i></div>`;
}

function renderInspectorHtml() {
  const cfg = rt.config;
  const art = rt.artifacts;
  const node = rt.selectedNode;

  let settingsHtml = '';
  if (node === 'trigger') {
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">01. Trigger &amp; Schedule</p>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[11px] font-semibold kx-muted">প্ল্যাটফর্ম টার্গেট</label>
            <select id="kxf-cfg-target" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
              <option value="both" ${cfg.enableYoutube && cfg.enableFacebook ? 'selected' : ''}>YouTube + Facebook</option>
              <option value="yt" ${cfg.enableYoutube && !cfg.enableFacebook ? 'selected' : ''}>YouTube Shorts Only</option>
              <option value="fb" ${!cfg.enableYoutube && cfg.enableFacebook ? 'selected' : ''}>Facebook Reels Only</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold kx-muted">রেন্ডার শেষে অটো-পোস্ট</label>
            <select id="kxf-cfg-autopub" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
              <option value="1" ${cfg.autoPublish ? 'selected' : ''}>Auto-Publish Active</option>
              <option value="0" ${!cfg.autoPublish ? 'selected' : ''}>Review Before Publish</option>
            </select>
          </div>
        </div>
        <p class="text-[11px] leading-relaxed kx-muted">
          <strong>Schedule Status:</strong> ${cfg.scheduleEnabled ? `<span class="text-emerald-600 dark:text-emerald-400 font-semibold">Active (${cfg.scheduleType === 'daily' ? `Daily ${cfg.dailyTime}` : `Every ${cfg.intervalHours}h`})</span>` : 'Paused (Manual Test Mode)'}
        </p>
      </div>
    `;
  } else if (node === 'script') {
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">02. AI Cartoon Script Engine</p>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-[11px] font-semibold kx-muted">রিলস টাইপ</label>
            <select id="kxf-cfg-mode" class="kx-input mt-1 w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="story" ${cfg.mode === 'story' ? 'selected' : ''}>Story (গল্প)</option>
              <option value="compare" ${cfg.mode === 'compare' ? 'selected' : ''}>Compare (বনাম)</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold kx-muted">ভাষা</label>
            <select id="kxf-cfg-lang" class="kx-input mt-1 w-full rounded-lg px-2 py-1.5 text-xs">
              <option value="bn" ${cfg.lang === 'bn' ? 'selected' : ''}>বাংলা</option>
              <option value="en" ${cfg.lang === 'en' ? 'selected' : ''}>English</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold kx-muted">দৈর্ঘ্য</label>
            <select id="kxf-cfg-dur" class="kx-input mt-1 w-full rounded-lg px-2 py-1.5 text-xs">
              ${[25, 30, 40, 50].map((d) => `<option value="${d}" ${Number(cfg.durationSec) === d ? 'selected' : ''}>~${d}s</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-[11px] font-semibold kx-muted">টপিক (খালি রাখলে AI প্রতিবার একদম নতুন টপিক বানাবে)</label>
          <input id="kxf-cfg-topic" type="text" value="${esc(cfg.topic)}" placeholder="যেমন: সততার পুরস্কার বা খালি রাখুন..." class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs" />
        </div>
      </div>
    `;
  } else if (node === 'tts') {
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">03. Gemini Voiceover TTS</p>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[11px] font-semibold kx-muted">ভয়েস চরিত্র</label>
            <select id="kxf-cfg-voice" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
              ${['Puck', 'Kore', 'Aoede', 'Charon', 'Fenrir', 'Zephyr'].map((v) => `<option value="${v}" ${cfg.voiceName === v ? 'selected' : ''}>${v}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold kx-muted">বলার স্টাইল</label>
            <select id="kxf-cfg-style" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
              <option value="reels" ${cfg.ttsStyle === 'reels' ? 'selected' : ''}>Reels Energetic</option>
              <option value="story" ${cfg.ttsStyle === 'story' ? 'selected' : ''}>Warm Storytelling</option>
              <option value="dramatic" ${cfg.ttsStyle === 'dramatic' ? 'selected' : ''}>Dramatic Narrator</option>
            </select>
          </div>
        </div>
      </div>
    `;
  } else if (node === 'render') {
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">04. 1080×1920 Cartoon Render Settings</p>
        <div class="flex flex-wrap gap-4 text-xs">
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input id="kxf-cfg-face" type="checkbox" ${cfg.showFace ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
            <span>Clear-Face চরিত্র</span>
          </label>
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input id="kxf-cfg-cap" type="checkbox" ${cfg.showCaption ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
            <span>Word-Sync ক্যাপশন</span>
          </label>
        </div>
        <div class="rounded-lg border kx-border p-2.5 text-[11px] kx-muted">
          রেন্ডারিং সরাসরি নিচের <strong>Live Cartoon Stage</strong> (9:16 1080×1920)-এ চলে। তাসবিহ স্টুডিও এখানে ব্যবহার করা হয় না।
        </div>
      </div>
    `;
  } else if (node === 'seo') {
    settingsHtml = `
      <div class="space-y-2.5">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">05. Social SEO Metadata (Editable)</p>
        <div>
          <label class="block text-[11px] font-semibold kx-muted">YouTube Shorts Title</label>
          <input id="kxf-seo-yt-title" type="text" value="${esc(art.seo.ytTitle)}" placeholder="অটো তৈরি হবে..." class="kx-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-xs" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold kx-muted">YouTube Description</label>
          <textarea id="kxf-seo-yt-desc" rows="2" placeholder="অটো তৈরি হবে..." class="kx-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-xs">${esc(art.seo.ytDescription)}</textarea>
        </div>
        <div>
          <label class="block text-[11px] font-semibold kx-muted">Facebook Reels Caption</label>
          <textarea id="kxf-seo-fb-cap" rows="2" placeholder="অটো তৈরি হবে..." class="kx-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-xs">${esc(art.seo.fbCaption)}</textarea>
        </div>
      </div>
    `;
  } else if (node === 'youtube') {
    const ch = rt.connections.google.channels.find((c) => c.id === rt.connections.google.selectedChannelId);
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">06. YouTube Shorts Publisher</p>
        <div class="flex items-center justify-between text-xs">
          <span class="kx-muted">Connected Channel:</span>
          <strong class="kx-text">${esc(ch?.title || (rt.connections.google.connected ? 'Channel Found' : 'Not Connected'))}</strong>
        </div>
        <div>
          <label class="block text-[11px] font-semibold kx-muted">Video Privacy</label>
          <select id="kxf-cfg-ytpriv" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
            <option value="public" ${cfg.ytPrivacy === 'public' ? 'selected' : ''}>Public (সরাসরি পাবলিশ)</option>
            <option value="unlisted" ${cfg.ytPrivacy === 'unlisted' ? 'selected' : ''}>Unlisted (লিংক দিয়ে দেখা যাবে)</option>
            <option value="private" ${cfg.ytPrivacy === 'private' ? 'selected' : ''}>Private (নিজের জন্য)</option>
          </select>
        </div>
        ${
          !rt.connections.google.connected
            ? `<button type="button" data-kxf-switch-tab="connections" class="w-full rounded-lg bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500">Connect Google / YouTube →</button>`
            : ''
        }
      </div>
    `;
  } else if (node === 'facebook') {
    const pg = rt.connections.facebook.pages.find((p) => p.id === rt.connections.facebook.selectedPageId);
    settingsHtml = `
      <div class="space-y-3">
        <p class="text-xs font-bold uppercase tracking-wider kx-subtle">07. Facebook Reels Publisher</p>
        <div class="flex items-center justify-between text-xs">
          <span class="kx-muted">Target Page:</span>
          <strong class="kx-text">${esc(pg?.name || (rt.connections.facebook.connected ? 'Page Found' : 'Not Connected'))}</strong>
        </div>
        ${
          !rt.connections.facebook.connected
            ? `<button type="button" data-kxf-switch-tab="connections" class="w-full rounded-lg bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500">Connect Facebook Page →</button>`
            : `<p class="text-[11px] kx-muted">রেন্ডার শেষ হলে অটোমেটিক ${esc(pg?.name || 'আপনার পেজে')} Reel/Video আপলোড হবে।</p>`
        }
      </div>
    `;
  }

  let liveOutputHtml = '';
  if (node === 'script' && art.lines.length) {
    liveOutputHtml = `
      <div class="mt-3 rounded-xl border kx-border bg-slate-50 p-2.5 dark:bg-[#0b132b]">
        <p class="font-mono text-[10px] font-bold uppercase tracking-wider kx-subtle">Live Script Output (${art.lines.length} lines)</p>
        <p class="mt-1 text-xs font-bold kx-text">${esc(art.scriptMeta?.title || art.topic || 'Story')}</p>
        <div class="mt-1.5 max-h-32 overflow-y-auto space-y-1 text-[11px] kx-muted">
          ${art.lines.map((l, i) => `<p><span class="font-mono text-[10px] kx-subtle">${i + 1}.</span> ${esc(l)}</p>`).join('')}
        </div>
      </div>
    `;
  } else if (node === 'tts' && art.audioUrl) {
    liveOutputHtml = `
      <div class="mt-3 rounded-xl border kx-border bg-slate-50 p-2.5 dark:bg-[#0b132b]">
        <p class="font-mono text-[10px] font-bold uppercase tracking-wider kx-subtle">Live Voiceover Audio</p>
        <audio controls src="${art.audioUrl}" class="mt-2 h-8 w-full"></audio>
      </div>
    `;
  } else if (node === 'render' && art.videoUrl) {
    liveOutputHtml = `
      <div class="mt-3 rounded-xl border kx-border bg-slate-50 p-2.5 dark:bg-[#0b132b]">
        <div class="flex items-center justify-between">
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider kx-subtle">Rendered 9:16 Video</p>
          <a href="${art.videoUrl}" download="nex8n_reel.${esc(art.videoExt)}" class="text-[11px] font-bold text-sky-600 hover:underline dark:text-[#00D2FF]">Download ⬇</a>
        </div>
        <p class="mt-1 text-[11px] kx-muted">${Number(art.videoDuration || 0).toFixed(1)}s · ${(art.videoBlob.size / (1024 * 1024)).toFixed(1)} MB ${esc(art.videoExt.toUpperCase())}</p>
      </div>
    `;
  } else if (node === 'youtube' && art.publishResults.youtube) {
    liveOutputHtml = `
      <div class="mt-3 rounded-xl border kx-border bg-slate-50 p-2.5 text-[11px] dark:bg-[#0b132b]">
        ${
          art.publishResults.youtube.url
            ? `<p class="font-semibold text-emerald-600 dark:text-emerald-400">✓ Published: <a href="${esc(art.publishResults.youtube.url)}" target="_blank" rel="noopener noreferrer" class="underline">${esc(art.publishResults.youtube.url)}</a></p>`
            : `<p class="text-rose-600">✕ ${esc(art.publishResults.youtube.error || 'Upload failed')}</p>`
        }
      </div>
    `;
  } else if (node === 'facebook' && art.publishResults.facebook) {
    liveOutputHtml = `
      <div class="mt-3 rounded-xl border kx-border bg-slate-50 p-2.5 text-[11px] dark:bg-[#0b132b]">
        ${
          art.publishResults.facebook.url
            ? `<p class="font-semibold text-emerald-600 dark:text-emerald-400">✓ Published: <a href="${esc(art.publishResults.facebook.url)}" target="_blank" rel="noopener noreferrer" class="underline">${esc(art.publishResults.facebook.url)}</a></p>`
            : `<p class="text-rose-600">✕ ${esc(art.publishResults.facebook.error || 'Upload failed')}</p>`
        }
      </div>
    `;
  }

  return settingsHtml + liveOutputHtml;
}

function renderWorkflowTab() {
  const cfg = rt.config;
  const art = rt.artifacts;
  const ytCh = rt.connections.google.channels.find((c) => c.id === rt.connections.google.selectedChannelId);
  const fbPg = rt.connections.facebook.pages.find((p) => p.id === rt.connections.facebook.selectedPageId);

  const ytToggle = `
    <label data-kxf-toggle-label="1" class="inline-flex items-center cursor-pointer" title="Toggle YouTube Publishing">
      <input type="checkbox" data-kxf-toggle-plat="youtube" ${cfg.enableYoutube ? 'checked' : ''} class="h-3.5 w-3.5 accent-red-600" />
    </label>
  `;
  const fbToggle = `
    <label data-kxf-toggle-label="1" class="inline-flex items-center cursor-pointer" title="Toggle Facebook Publishing">
      <input type="checkbox" data-kxf-toggle-plat="facebook" ${cfg.enableFacebook ? 'checked' : ''} class="h-3.5 w-3.5 accent-sky-600" />
    </label>
  `;

  return `
    <div class="flex min-h-0 flex-1 flex-col lg:flex-row">
      <!-- LEFT: n8n VISUAL NODE CANVAS + LIVE LOG CONSOLE -->
      <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div class="kxf-dot-canvas flex-1 overflow-auto p-5 sm:p-7">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="font-display text-sm font-bold kx-text">Visual Automation Pipeline</h2>
              <p class="text-xs kx-muted">যেকোনো নোডে ক্লিক করে সেটিংস দেখুন বা উপর থেকে <strong>Run Live Test</strong> চাপুন।</p>
            </div>
            <div class="flex items-center gap-1.5 rounded-lg border kx-border bg-white/90 p-1 text-[11px] font-semibold dark:bg-[#0f172a]">
              <button type="button" data-kxf-quick-target="both" class="rounded px-2.5 py-1 whitespace-nowrap ${cfg.enableYoutube && cfg.enableFacebook ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]' : 'kx-muted'}">Both</button>
              <button type="button" data-kxf-quick-target="yt" class="rounded px-2.5 py-1 whitespace-nowrap ${cfg.enableYoutube && !cfg.enableFacebook ? 'bg-red-600 text-white' : 'kx-muted'}">YouTube Only</button>
              <button type="button" data-kxf-quick-target="fb" class="rounded px-2.5 py-1 whitespace-nowrap ${!cfg.enableYoutube && cfg.enableFacebook ? 'bg-blue-600 text-white' : 'kx-muted'}">Facebook Only</button>
            </div>
          </div>

          <!-- Pipeline Row -->
          <div class="flex flex-col items-stretch gap-3 py-4 xl:flex-row xl:items-center xl:gap-2">
            ${renderWorkflowNodeCard({
              id: 'trigger',
              stepNo: '01',
              title: 'Trigger',
              subtitle: cfg.scheduleEnabled ? 'Scheduled Timer' : 'Manual Test',
              icon: 'zap',
              stateObj: rt.nodeStates.trigger,
            })}
            ${renderStepWire('trigger', ['script'])}
            ${renderWorkflowNodeCard({
              id: 'script',
              stepNo: '02',
              title: 'AI Script',
              subtitle: `${cfg.mode === 'compare' ? 'Compare' : 'Story'} · ${cfg.lang.toUpperCase()}`,
              icon: 'file-text',
              stateObj: rt.nodeStates.script,
            })}
            ${renderStepWire('script', ['tts'])}
            ${renderWorkflowNodeCard({
              id: 'tts',
              stepNo: '03',
              title: 'Voiceover TTS',
              subtitle: `Gemini · ${cfg.voiceName}`,
              icon: 'mic',
              stateObj: rt.nodeStates.tts,
            })}
            ${renderStepWire('tts', ['render'])}
            ${renderWorkflowNodeCard({
              id: 'render',
              stepNo: '04',
              title: 'Cartoon Render',
              subtitle: '1080×1920 · 9:16',
              icon: 'clapperboard',
              stateObj: rt.nodeStates.render,
            })}
            ${renderStepWire('render', ['seo'])}
            ${renderWorkflowNodeCard({
              id: 'seo',
              stepNo: '05',
              title: 'Social SEO AI',
              subtitle: 'YT & FB Metadata',
              icon: 'sparkles',
              stateObj: rt.nodeStates.seo,
            })}
            ${renderStepWire('seo', ['youtube', 'facebook'], true)}
            <div class="flex flex-col gap-3">
              ${renderWorkflowNodeCard({
                id: 'youtube',
                stepNo: '06A',
                title: 'YouTube Shorts',
                subtitle: ytCh ? ytCh.title : (rt.connections.google.connected ? 'Channel Connected' : 'Connect Account'),
                icon: 'youtube',
                stateObj: rt.nodeStates.youtube,
                toggleHtml: ytToggle,
              })}
              ${renderWorkflowNodeCard({
                id: 'facebook',
                stepNo: '06B',
                title: 'Facebook Reels',
                subtitle: fbPg ? fbPg.name : (rt.connections.facebook.connected ? 'Page Connected' : 'Connect Page'),
                icon: 'share-2',
                stateObj: rt.nodeStates.facebook,
                toggleHtml: fbToggle,
              })}
            </div>
          </div>

          <!-- Render Progress Bar -->
          ${
            rt.running
              ? `<div class="mt-4 rounded-xl border kx-border bg-white/95 p-3 dark:bg-[#0f172a]">
                   <div class="flex items-center justify-between text-xs font-semibold">
                     <span class="kx-text">Live Cartoon Render Progress</span>
                     <span id="kxf-render-pct-txt" class="font-mono tabular-nums text-sky-600 dark:text-[#00D2FF]">${rt.renderPct}%</span>
                   </div>
                   <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                     <div id="kxf-render-pct-bar" class="h-full bg-sky-600 transition-all duration-150 dark:bg-[#00D2FF]" style="width:${rt.renderPct}%"></div>
                   </div>
                 </div>`
              : ''
          }

          <!-- Execution Output Summary Cards (Script + Video + Upload Links) -->
          ${
            art.lines.length || art.videoUrl || art.publishResults.youtube || art.publishResults.facebook
              ? `<div class="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
                   ${
                     art.lines.length
                       ? `<div class="rounded-xl border kx-border bg-white/95 p-4 dark:bg-[#0f172a]">
                            <p class="font-mono text-[11px] font-bold uppercase tracking-wider kx-subtle">Generated Script (${art.lines.length} lines)</p>
                            <p class="mt-1 text-xs font-bold kx-text">${esc(art.scriptMeta?.title || art.topic || 'Story Reel')}</p>
                            <div class="mt-2 max-h-36 overflow-y-auto space-y-1 text-xs kx-muted">
                              ${art.lines.map((l, i) => `<p><span class="font-mono text-[10px] kx-subtle">${i + 1}.</span> ${esc(l)}</p>`).join('')}
                            </div>
                            ${art.audioUrl ? `<audio controls src="${art.audioUrl}" class="mt-3 h-8 w-full"></audio>` : ''}
                          </div>`
                       : ''
                   }
                   ${
                     art.videoUrl
                       ? `<div class="rounded-xl border kx-border bg-white/95 p-4 dark:bg-[#0f172a]">
                            <div class="flex items-center justify-between gap-2">
                              <p class="font-mono text-[11px] font-bold uppercase tracking-wider kx-subtle">Rendered 9:16 Cartoon Reel</p>
                              <a href="${art.videoUrl}" download="nex8n_reel.${esc(art.videoExt)}" class="text-xs font-bold text-sky-600 hover:underline dark:text-[#00D2FF]">Download ${esc(art.videoExt.toUpperCase())} ⬇</a>
                            </div>
                            <video controls src="${art.videoUrl}" class="mt-2 max-h-56 w-full rounded-lg bg-black"></video>
                            <div class="mt-3 flex flex-wrap gap-2">
                              <button type="button" id="kxf-btn-publish-now" ${rt.running ? 'disabled' : ''} class="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-emerald-500 disabled:opacity-50">
                                Publish to Selected Targets Now →
                              </button>
                            </div>
                            ${
                              art.publishResults.youtube?.url
                                ? `<p class="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">YouTube: <a href="${esc(art.publishResults.youtube.url)}" target="_blank" rel="noopener noreferrer" class="underline">${esc(art.publishResults.youtube.url)}</a></p>`
                                : ''
                            }
                            ${
                              art.publishResults.facebook?.url
                                ? `<p class="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Facebook: <a href="${esc(art.publishResults.facebook.url)}" target="_blank" rel="noopener noreferrer" class="underline">${esc(art.publishResults.facebook.url)}</a></p>`
                                : ''
                            }
                          </div>`
                       : ''
                   }
                 </div>`
              : ''
          }
        </div>

        <!-- Bottom Console Strip -->
        <div class="h-32 flex-none overflow-y-auto border-t kx-border bg-white p-3 dark:bg-[#0f172a]">
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider kx-subtle">Live Pipeline Console</p>
          <div class="mt-1.5 space-y-1 font-mono text-[11px]">
            ${
              rt.logs.length
                ? rt.logs
                    .slice(0, 12)
                    .map(
                      (l) =>
                        `<div class="${l.level === 'error' ? 'text-rose-600 dark:text-rose-400' : l.level === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'kx-muted'}"><span class="kx-subtle">[${esc(l.ts)}]</span> ${esc(l.message)}</div>`,
                    )
                    .join('')
                : '<div class="kx-subtle">Ready. Click "▶ Run Live Test" above to generate and preview your automated cartoon Reel.</div>'
            }
          </div>
        </div>
      </div>

      <!-- RIGHT: NODE INSPECTOR + ALWAYS-ACTIVE 9:16 CARTOON MONITOR -->
      <aside class="flex w-full shrink-0 flex-col justify-between gap-4 overflow-y-auto border-t kx-border bg-white p-4 dark:bg-[#0f172a] lg:w-[340px] lg:border-t-0 lg:border-l">
        <div>
          ${renderInspectorHtml()}
        </div>

        <div class="border-t kx-border pt-3">
          <div class="mb-2 flex items-center justify-between text-[11px] font-semibold">
            <span class="kx-subtle">9:16 Cartoon Engine Monitor</span>
            <span class="font-mono ${rt.engineReady ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}">${rt.engineReady ? 'READY' : 'LOADING'}</span>
          </div>
          <!-- Kept visibly positioned at compact 9:16 aspect ratio so Chrome never throttles rAF/MediaRecorder -->
          <div id="kxf-engine-stage-placeholder" class="mx-auto w-[156px] overflow-hidden rounded-xl border kx-border bg-black shadow-sm aspect-[9/16]"></div>
        </div>
      </aside>
    </div>
  `;
}

function renderConnectionsTab() {
  const conn = rt.connections;
  const g = conn.google;
  const fb = conn.facebook;
  const cfg = rt.config;

  return `
    <div class="flex-1 overflow-y-auto p-5 sm:p-8">
      <div class="mx-auto max-w-5xl space-y-6">
        <div>
          <h2 class="font-display text-xl font-extrabold kx-text">Account Connections &amp; AI Provider</h2>
          <p class="mt-1 text-xs kx-muted">এখানে ১-ক্লিকে Google (YouTube চ্যানেল) ও Facebook (পেজ) সংযুক্ত করুন এবং AI কী মোড বেছে নিন।</p>
        </div>

        <!-- 1. AI ENGINE PROVIDER -->
        <div class="kx-card rounded-2xl p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 class="font-display text-base font-bold kx-text">1. AI Engine (Script, Voiceover TTS &amp; SEO)</h3>
              <p class="mt-0.5 text-xs kx-muted">${rt.aiStatus.isAdmin ? 'Admin-Only সার্ভার AI অথবা আপনার নিজস্ব Google AI Studio API Key ব্যবহার করুন।' : 'আপনার নিজস্ব Google AI Studio API Key যুক্ত করে AI ফিচার ব্যবহার করুন।'}</p>
            </div>
            <span class="font-mono text-xs font-bold ${usingPersonalMode() ? 'text-sky-600 dark:text-[#00D2FF]' : rt.aiStatus.isAdmin && rt.aiStatus.managedReady ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}">
              ${usingPersonalMode() ? 'PERSONAL KEY ACTIVE' : rt.aiStatus.isAdmin && rt.aiStatus.managedReady ? 'ADMIN AI READY' : 'PERSONAL KEY NEEDED'}
            </span>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-3 ${rt.aiStatus.isAdmin ? 'sm:grid-cols-2' : ''}">
            ${
              rt.aiStatus.isAdmin
                ? `<label class="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 ${cfg.aiMode === 'managed' ? 'border-sky-500 bg-sky-500/5' : 'kx-border'}">
                    <input type="radio" name="kxf_ai_mode" value="managed" ${cfg.aiMode === 'managed' ? 'checked' : ''} class="mt-0.5 accent-sky-600" />
                    <div class="text-xs">
                      <p class="font-bold kx-text">Admin-Only AI (Server Pool)</p>
                      <p class="mt-0.5 kx-muted">${esc(rt.aiStatus.message)}</p>
                    </div>
                  </label>`
                : ''
            }
            <label class="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 ${!rt.aiStatus.isAdmin || cfg.aiMode === 'personal' ? 'border-sky-500 bg-sky-500/5' : 'kx-border'}">
              <input type="radio" name="kxf_ai_mode" value="personal" ${!rt.aiStatus.isAdmin || cfg.aiMode === 'personal' ? 'checked' : ''} class="mt-0.5 accent-sky-600" />
              <div class="text-xs">
                <p class="font-bold kx-text">Personal Google AI Studio API Key</p>
                <p class="mt-0.5 kx-muted">যেকোনো ফরম্যাটের (AQ... / AIza...) নিজস্ব Gemini Key ব্যবহার করুন।</p>
              </div>
            </label>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-2.5">
            <input
              id="kxf-personal-key-input"
              type="password"
              value="${esc(rt.personalApiKey)}"
              placeholder="আপনার Google AI Studio API Key লিখুন (ঐচ্ছিক)..."
              class="kx-input min-w-[240px] flex-1 rounded-xl px-3.5 py-2 font-mono text-xs"
            />
            <button type="button" id="kxf-btn-test-key" class="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Test &amp; Save Key
            </button>
          </div>
          ${
            rt.personalKeyStatus.checked
              ? `<p class="mt-2 text-xs ${rt.personalKeyStatus.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}">
                  ${rt.personalKeyStatus.ok ? `✓ Key Active (${rt.personalKeyStatus.models.length} text models, ${rt.personalKeyStatus.ttsModels.length} TTS models)` : esc(rt.personalKeyStatus.error)}
                </p>`
              : ''
          }
        </div>

        <!-- 2 & 3: GOOGLE/YOUTUBE + FACEBOOK OAUTH CARDS -->
        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <!-- Google / YouTube -->
          <div class="kx-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-base font-bold kx-text">2. Google / YouTube Channel</h3>
                <span class="font-mono text-[11px] font-bold ${g.connected ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">
                  ${g.connected ? 'CONNECTED' : 'NOT CONNECTED'}
                </span>
              </div>
              <p class="mt-1 text-xs kx-muted">Gmail দিয়ে লগইন করলেই আপনার YouTube চ্যানেলগুলো অটোমেটিক চলে আসবে।</p>

              ${
                g.connected
                  ? `<div class="mt-4 space-y-3 rounded-xl border kx-border p-3.5 text-xs">
                       <div>
                         <span class="kx-subtle">Signed in as:</span>
                         <p class="font-semibold kx-text">${esc(g.name || g.email)} (${esc(g.email)})</p>
                       </div>
                       <div>
                         <label class="block text-[11px] font-semibold kx-muted">Target YouTube Channel (${g.channels.length})</label>
                         <select id="kxf-select-yt-channel" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
                           ${
                             g.channels.length
                               ? g.channels
                                   .map(
                                     (c) =>
                                       `<option value="${esc(c.id)}" ${c.id === g.selectedChannelId ? 'selected' : ''}>${esc(c.title)} (${Number(c.subscribers || 0).toLocaleString()} subs)</option>`,
                                   )
                                   .join('')
                               : '<option value="">এই Gmail-এ কোনো YouTube চ্যানেল তৈরি নেই</option>'
                           }
                         </select>
                       </div>
                     </div>`
                  : !conn.googleConfigured
                    ? `<div class="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/5 p-3 text-[11px] leading-relaxed kx-muted">
                         <strong class="text-amber-700 dark:text-amber-400">Admin One-Time OAuth Setup Pending:</strong>
                         AI Studio Settings &gt; Secrets-এ <code class="font-mono">GOOGLE_OAUTH_CLIENT_ID</code> ও <code class="font-mono">GOOGLE_OAUTH_CLIENT_SECRET</code> যোগ করলে ইউজাররা ১-ক্লিকে YouTube কানেক্ট করতে পারবে।
                         ${conn.callbackUrls.google ? `<div class="mt-1.5 font-mono text-[10px] break-all kx-text">Callback: ${esc(conn.callbackUrls.google)}</div>` : ''}
                       </div>`
                    : ''
              }
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="kxf-btn-connect-google" class="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-red-500">
                ${g.connected ? 'Reconnect Google / YouTube' : 'Connect Google / YouTube'}
              </button>
              ${
                g.connected
                  ? `<button type="button" data-kxf-disconnect="google" class="rounded-xl border kx-border px-3.5 py-2 text-xs font-semibold kx-muted hover:text-rose-600">Disconnect</button>`
                  : ''
              }
            </div>
          </div>

          <!-- Facebook Page -->
          <div class="kx-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-base font-bold kx-text">3. Facebook Account &amp; Pages</h3>
                <span class="font-mono text-[11px] font-bold ${fb.connected ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">
                  ${fb.connected ? 'CONNECTED' : 'NOT CONNECTED'}
                </span>
              </div>
              <p class="mt-1 text-xs kx-muted">Facebook লগইন করলে আপনার সব ম্যানেজড Facebook Page এখানে দেখাবে ও সিলেক্ট করা যাবে।</p>

              ${
                fb.connected
                  ? `<div class="mt-4 space-y-3 rounded-xl border kx-border p-3.5 text-xs">
                       <div>
                         <span class="kx-subtle">Facebook Profile:</span>
                         <p class="font-semibold kx-text">${esc(fb.userName)}</p>
                       </div>
                       <div>
                         <label class="block text-[11px] font-semibold kx-muted">Target Facebook Page (${fb.pages.length})</label>
                         <select id="kxf-select-fb-page" class="kx-input mt-1 w-full rounded-lg px-2.5 py-2 text-xs">
                           ${
                             fb.pages.length
                               ? fb.pages
                                   .map(
                                     (p) =>
                                       `<option value="${esc(p.id)}" ${p.id === fb.selectedPageId ? 'selected' : ''}>${esc(p.name)} (${esc(p.category || 'Page')})</option>`,
                                   )
                                   .join('')
                               : '<option value="">কোনো Facebook Page পাওয়া যায়নি</option>'
                           }
                         </select>
                       </div>
                     </div>`
                  : !conn.facebookConfigured
                    ? `<div class="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/5 p-3 text-[11px] leading-relaxed kx-muted">
                         <strong class="text-amber-700 dark:text-amber-400">Admin One-Time OAuth Setup Pending:</strong>
                         AI Studio Settings &gt; Secrets-এ <code class="font-mono">FACEBOOK_APP_ID</code> ও <code class="font-mono">FACEBOOK_APP_SECRET</code> যোগ করলে ইউজাররা ১-ক্লিকে পেজ কানেক্ট করতে পারবে।
                         ${conn.callbackUrls.facebook ? `<div class="mt-1.5 font-mono text-[10px] break-all kx-text">Callback: ${esc(conn.callbackUrls.facebook)}</div>` : ''}
                       </div>`
                    : ''
              }
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="kxf-btn-connect-facebook" class="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-blue-500">
                ${fb.connected ? 'Reconnect Facebook' : 'Connect Facebook'}
              </button>
              ${
                fb.connected
                  ? `<button type="button" data-kxf-disconnect="facebook" class="rounded-xl border kx-border px-3.5 py-2 text-xs font-semibold kx-muted hover:text-rose-600">Disconnect</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderScheduleTab() {
  const cfg = rt.config;
  const nextMs = cfg.nextRunAt ? new Date(cfg.nextRunAt).getTime() - Date.now() : 0;

  return `
    <div class="flex-1 overflow-y-auto p-5 sm:p-8">
      <div class="mx-auto max-w-5xl space-y-6">
        <div class="kx-card rounded-2xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b kx-border pb-4">
            <div>
              <h2 class="font-display text-lg font-extrabold kx-text">Auto-Schedule &amp; Rotating Topic Queue</h2>
              <p class="mt-0.5 text-xs kx-muted">সময় ঠিক করে রাখলে ওয়ার্কস্পেস খোলা থাকা অবস্থায় নির্ধারিত সময়ে অটোমেটিক কার্টুন Reel তৈরি ও পোস্ট হবে।</p>
            </div>
            <label class="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border kx-border px-4 py-2 text-xs font-bold kx-text">
              <input id="kxf-sched-enabled" type="checkbox" ${cfg.scheduleEnabled ? 'checked' : ''} class="h-4 w-4 accent-emerald-600" />
              <span>${cfg.scheduleEnabled ? 'Schedule Active' : 'Schedule Paused'}</span>
            </label>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label class="block text-xs font-semibold kx-muted">Schedule Type</label>
              <select id="kxf-sched-type" class="kx-input mt-1.5 w-full rounded-xl px-3 py-2 text-xs">
                <option value="interval" ${cfg.scheduleType === 'interval' ? 'selected' : ''}>Every N Hours</option>
                <option value="daily" ${cfg.scheduleType === 'daily' ? 'selected' : ''}>Daily Fixed Time</option>
              </select>
            </div>
            <div>
              ${
                cfg.scheduleType === 'daily'
                  ? `<label class="block text-xs font-semibold kx-muted">Daily Time</label>
                     <input id="kxf-sched-time" type="time" value="${esc(cfg.dailyTime || '19:00')}" class="kx-input mt-1.5 w-full rounded-xl px-3 py-2 text-xs" />`
                  : `<label class="block text-xs font-semibold kx-muted">Interval (Hours)</label>
                     <select id="kxf-sched-hours" class="kx-input mt-1.5 w-full rounded-xl px-3 py-2 text-xs">
                       ${[1, 2, 4, 6, 12, 24].map((h) => `<option value="${h}" ${Number(cfg.intervalHours) === h ? 'selected' : ''}>Every ${h} hour${h > 1 ? 's' : ''}</option>`).join('')}
                     </select>`
              }
            </div>
            <div class="rounded-xl border kx-border p-3">
              <span class="block text-[11px] font-semibold kx-subtle">Next Scheduled Run</span>
              <p id="kxf-sched-countdown" class="mt-1 font-mono text-base font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">
                ${cfg.scheduleEnabled && cfg.nextRunAt ? formatCountdown(nextMs) : 'Paused'}
              </p>
            </div>
          </div>

          <div class="mt-4">
            <label class="block text-xs font-semibold kx-muted">Rotating Topic Queue (প্রতি লাইনে ১টি টপিক — খালি রাখলে ১০০% AI অটো ফ্রেশ টপিক নেবে)</label>
            <textarea id="kxf-sched-queue" rows="3" placeholder="যেমন:&#10;সততার পুরস্কার&#10;ডেবিট বনাম ক্রেডিট কার্ড&#10;অচেনা মানুষের সাহায্য" class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-xs">${esc(cfg.topicQueue)}</textarea>
          </div>

          <div class="mt-4 flex justify-end">
            <button type="button" id="kxf-btn-save-sched" class="rounded-xl bg-sky-600 px-5 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Save Schedule &amp; Workflow
            </button>
          </div>
        </div>

        <!-- Run History Table -->
        <div class="kx-card rounded-2xl p-5">
          <h3 class="font-display text-base font-bold kx-text">Execution History (${rt.runs.length})</h3>
          ${
            rt.runs.length
              ? `<div class="mt-3 overflow-x-auto">
                   <table class="w-full text-left text-xs">
                     <thead>
                       <tr class="border-b kx-border text-[11px] uppercase kx-subtle">
                         <th class="py-2 pr-3">Time</th>
                         <th class="py-2 pr-3">Title / Topic</th>
                         <th class="py-2 pr-3">Duration</th>
                         <th class="py-2 pr-3">Status</th>
                         <th class="py-2">Published Links</th>
                       </tr>
                     </thead>
                     <tbody class="divide-y kx-border">
                       ${rt.runs
                         .map(
                           (r) => `
                         <tr>
                           <td class="py-2.5 pr-3 font-mono text-[11px] kx-subtle whitespace-nowrap">${esc(new Date(r.at).toLocaleString())}</td>
                           <td class="py-2.5 pr-3 font-semibold kx-text">${esc(r.title)}</td>
                           <td class="py-2.5 pr-3 font-mono tabular-nums kx-muted">${r.duration ? `${Number(r.duration).toFixed(1)}s` : '—'}</td>
                           <td class="py-2.5 pr-3 font-mono text-[11px] font-bold uppercase ${r.status === 'published' ? 'text-emerald-600 dark:text-emerald-400' : r.status === 'failed' ? 'text-rose-600' : 'text-sky-600'}">${esc(r.status)}</td>
                           <td class="py-2.5 space-x-2 whitespace-nowrap">
                             ${r.ytUrl ? `<a href="${esc(r.ytUrl)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-red-600 hover:underline">YouTube ↗</a>` : ''}
                             ${r.fbUrl ? `<a href="${esc(r.fbUrl)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-600 hover:underline">Facebook ↗</a>` : ''}
                             ${!r.ytUrl && !r.fbUrl && r.error ? `<span class="text-[11px] text-rose-500">${esc(r.error.slice(0, 60))}</span>` : ''}
                           </td>
                         </tr>`,
                         )
                         .join('')}
                     </tbody>
                   </table>
                 </div>`
              : '<p class="mt-3 text-xs kx-muted">এখনো কোনো অটোমেশন রান হয়নি। Workflow ট্যাব থেকে প্রথম Live Test চালান।</p>'
          }
        </div>
      </div>
    </div>
  `;
}

function syncEngineLayerPosition() {
  const layer = document.getElementById('kxf-engine-layer');
  if (!layer) return;
  const placeholder = document.getElementById('kxf-engine-stage-placeholder');
  if (rt.activeTab === 'workflow' && placeholder) {
    const r = placeholder.getBoundingClientRect();
    if (r.width > 10 && r.height > 10) {
      layer.style.left = `${Math.round(r.left)}px`;
      layer.style.top = `${Math.round(r.top)}px`;
      layer.style.width = `${Math.round(r.width)}px`;
      layer.style.height = `${Math.round(r.height)}px`;
      layer.style.opacity = '1';
      layer.style.pointerEvents = 'auto';
      return;
    }
  }
  layer.style.left = '-9999px';
  layer.style.top = '0px';
  layer.style.width = '156px';
  layer.style.height = '278px';
  layer.style.opacity = '0.01';
  layer.style.pointerEvents = 'none';
}

function updateDynamicUi() {
  const bodyEl = document.getElementById('kxf-body');
  if (!bodyEl) return;

  const tab = rt.activeTab;
  document.querySelectorAll('[data-kxf-tab]').forEach((btn) => {
    const active = btn.getAttribute('data-kxf-tab') === tab;
    btn.className = `rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
      active
        ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]'
        : 'kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]'
    }`;
  });

  const runBtn = document.getElementById('kxf-btn-run');
  if (runBtn) {
    runBtn.disabled = rt.running;
    runBtn.textContent = rt.running ? 'Running Pipeline...' : '▶ Run Live Test';
  }
  const saveNoticeEl = document.getElementById('kxf-save-notice');
  if (saveNoticeEl) {
    saveNoticeEl.textContent = rt.saveNotice || '';
  }

  if (tab === 'connections') {
    bodyEl.innerHTML = renderConnectionsTab();
  } else if (tab === 'schedule') {
    bodyEl.innerHTML = renderScheduleTab();
  } else {
    bodyEl.innerHTML = renderWorkflowTab();
  }

  syncEngineLayerPosition();
  window.requestAnimationFrame(() => syncEngineLayerPosition());

  if (typeof window.lucide?.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function unmountFlowrixStudio() {
  if (typeof activeCleanup === 'function') {
    try {
      activeCleanup();
    } catch {}
    activeCleanup = null;
  }
  rt.mounted = false;
  document.body.classList.remove('klorix-flowrix-fullscreen');
}

export function renderFlowrixWorkspaceHtml(_state, tool) {
  ensureFlowrixStyles();
  const title = esc(tool?.title || 'Nex8n');
  return `
    <div id="kxf-root" class="kxf-shell" aria-label="${title}">
      <div class="kxf-topbar">
        <div class="flex items-center gap-3 shrink-0">
          <a href="#/tools" class="inline-flex items-center gap-1.5 rounded-lg border kx-border px-3 py-1.5 text-xs font-bold kx-text whitespace-nowrap hover:border-sky-500">
            ← টুলস
          </a>
          <div class="flex items-center gap-2 whitespace-nowrap">
            <span class="font-display text-sm font-extrabold tracking-tight kx-text sm:text-base">Nex8n</span>
            <span class="hidden text-xs kx-subtle sm:inline">AI Reels Automation</span>
          </div>
        </div>

        <div class="flex items-center gap-1 rounded-xl border kx-border p-1 shrink-0">
          <button type="button" data-kxf-tab="workflow">Workflow</button>
          <button type="button" data-kxf-tab="connections">Connections</button>
          <button type="button" data-kxf-tab="schedule">Schedule &amp; Logs</button>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <span id="kxf-save-notice" class="hidden text-xs font-semibold text-emerald-600 dark:text-emerald-400 xl:inline"></span>
          <button type="button" id="kxf-btn-save" class="rounded-xl border kx-border px-3.5 py-2 text-xs font-bold whitespace-nowrap kx-text hover:border-sky-500">
            Save
          </button>
          <button type="button" id="kxf-btn-run" class="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold whitespace-nowrap text-white hover:bg-emerald-500 disabled:opacity-60">
            ▶ Run Live Test
          </button>
        </div>
      </div>

      <div id="kxf-body" class="flex min-h-0 flex-1 flex-col overflow-hidden"></div>
      <div id="kxf-engine-layer" style="position:fixed;left:-9999px;top:0;width:156px;height:278px;opacity:0.01;pointer-events:none;z-index:25;overflow:hidden;border-radius:0.75rem;background:#000;">
        <iframe
          id="kxf-engine-frame"
          title="Nex8n Cartoon Reels Renderer"
          src="about:blank"
          class="h-full w-full border-0"
          allow="autoplay"
        ></iframe>
      </div>
    </div>
  `;
}

export function mountFlowrixStudio(state) {
  unmountFlowrixStudio();
  ensureFlowrixStyles();
  const root = document.getElementById('kxf-root');
  if (!root) return;

  document.body.classList.add('klorix-flowrix-fullscreen');
  let cancelled = false;
  rt = createInitialRuntime();
  rt.mounted = true;

  updateDynamicUi();

  // Message listener for Reels Engine Ready / Progress / Token Requests
  const onWindowMessage = async (ev) => {
    if (cancelled || ev.origin !== window.location.origin) return;
    const frame = document.getElementById('kxf-engine-frame');
    if (!(frame instanceof HTMLIFrameElement) || ev.source !== frame.contentWindow) return;
    const msg = ev.data || {};
    if (msg.type === 'klorix-flowrix-engine-ready' || msg.type === 'klorix-ai-ready-ack') {
      rt.engineReady = true;
      frame.contentWindow.postMessage(
        {
          type: 'klorix-ai-config',
          managedReady: Boolean(rt.aiStatus.managedReady && (rt.aiStatus.allowUserKey === false || !usingPersonalMode())),
          allowUserKey: rt.aiStatus.allowUserKey !== false,
        },
        window.location.origin,
      );
      updateDynamicUi();
      return;
    }
    if (msg.type === 'klorix-token-req') {
      const token = await getCurrentIdToken();
      try {
        ev.source.postMessage({ type: 'klorix-token-res', id: msg.id, token }, window.location.origin);
      } catch {}
    }
  };
  window.addEventListener('message', onWindowMessage);

  // Load Reels Animation Engine iframe cleanly
  (async () => {
    let targetSrc = REELS_ENGINE_PRIMARY;
    try {
      const h = await fetch(REELS_ENGINE_PRIMARY, { method: 'HEAD', cache: 'no-store' });
      if (!h.ok || !(h.headers.get('content-type') || '').toLowerCase().includes('text/html')) {
        targetSrc = REELS_ENGINE_FALLBACK;
      }
    } catch {
      targetSrc = REELS_ENGINE_FALLBACK;
    }
    if (cancelled) return;
    rt.engineSrc = targetSrc;
    const frame = document.getElementById('kxf-engine-frame');
    if (frame instanceof HTMLIFrameElement) {
      frame.src = targetSrc;
    }
  })();

  // Hydrate Saved Workflow + AI Status + OAuth Connections
  (async () => {
    try {
      const token = await getCurrentIdToken();
      const [aiRes, wfDoc] = await Promise.all([
        fetch('/api/ai/status', { headers: token ? { Authorization: `Bearer ${token}` } : {} })
          .then((r) => r.json())
          .catch(() => ({})),
        state?.user?.uid ? fetchAutomationWorkflow(state.user.uid) : Promise.resolve(null),
      ]);
      if (cancelled) return;

      const isAdminAi = Boolean(aiRes.ok && aiRes.isAdmin === true && aiRes.managedReady === true);
      rt.aiStatus = {
        checked: true,
        isAdmin: Boolean(aiRes.isAdmin === true),
        managedReady: isAdminAi,
        autoServeEnabled: isAdminAi,
        allowUserKey: true,
        message: isAdminAi ? 'Admin-Only AI সংযুক্ত আছে' : 'নিজের Google AI Studio API Key যুক্ত করুন।',
      };
      if (!rt.aiStatus.isAdmin) {
        rt.config.aiMode = 'personal';
      }

      if (wfDoc) {
        try {
          const parsedCfg = JSON.parse(wfDoc.configJson || '{}');
          rt.config = { ...defaultConfig(), ...parsedCfg };
        } catch {}
        try {
          const parsedRuns = JSON.parse(wfDoc.runsJson || '[]');
          if (Array.isArray(parsedRuns)) rt.runs = parsedRuns;
        } catch {}
      }

      if (rt.personalApiKey) {
        testPersonalGeminiKey(rt.personalApiKey)
          .then((res) => {
            if (!cancelled) {
              rt.personalKeyStatus = { checked: true, ok: true, ...res, error: '' };
              updateDynamicUi();
            }
          })
          .catch((e) => {
            if (!cancelled) {
              rt.personalKeyStatus = { checked: true, ok: false, models: [], ttsModels: [], error: e?.message || 'Invalid Key' };
            }
          });
      }

      await refreshConnections();
    } catch {
      updateDynamicUi();
    }
  })();

  // Schedule Countdown & Auto-Trigger Ticker (1s)
  const scheduleTick = window.setInterval(() => {
    if (cancelled || !rt.mounted) return;
    if (rt.config.scheduleEnabled && rt.config.nextRunAt) {
      const rem = new Date(rt.config.nextRunAt).getTime() - Date.now();
      const cdEl = document.getElementById('kxf-sched-countdown');
      if (cdEl) cdEl.textContent = formatCountdown(rem);
      if (rem <= 0 && !rt.running && rt.engineReady) {
        addLog('নির্ধারিত সিডিউল সময় হয়েছে — অটোমেটিক Nex8n রান শুরু হচ্ছে!', 'info');
        void runFullPipeline(state, { scheduled: true });
      }
    }
  }, 1000);

  // Event Delegation on #kxf-root
  const onRootClick = async (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;

    const tabBtn = t.closest('[data-kxf-tab], [data-kxf-switch-tab]');
    if (tabBtn) {
      rt.activeTab = tabBtn.getAttribute('data-kxf-tab') || tabBtn.getAttribute('data-kxf-switch-tab') || 'workflow';
      updateDynamicUi();
      return;
    }

    if (t.closest('#kxf-btn-run')) {
      void runFullPipeline(state, { scheduled: false });
      return;
    }

    if (t.closest('#kxf-btn-save') || t.closest('#kxf-btn-save-sched')) {
      if (rt.config.scheduleEnabled && !rt.config.nextRunAt) {
        rt.config.nextRunAt = computeNextScheduleIso(rt.config);
      }
      await persistWorkflowState(state?.user, false);
      return;
    }

    if (t.closest('#kxf-btn-publish-now')) {
      if (!rt.running) {
        rt.running = true;
        updateDynamicUi();
        try {
          await publishVideoTargets(state);
        } catch (err) {
          addLog(err?.message || 'আপলোড ব্যর্থ হয়েছে।', 'error');
        } finally {
          rt.running = false;
          updateDynamicUi();
        }
      }
      return;
    }

    const qtBtn = t.closest('[data-kxf-quick-target]');
    if (qtBtn) {
      const val = qtBtn.getAttribute('data-kxf-quick-target');
      rt.config.enableYoutube = val === 'both' || val === 'yt';
      rt.config.enableFacebook = val === 'both' || val === 'fb';
      updateDynamicUi();
      return;
    }

    // Ignore clicks on inline platform toggle label/checkbox so change event handles it without double-firing
    if (t.closest('[data-kxf-toggle-label]') || t.closest('[data-kxf-toggle-plat]')) {
      return;
    }

    const nodeCard = t.closest('[data-kxf-node]');
    if (nodeCard) {
      rt.selectedNode = nodeCard.getAttribute('data-kxf-node') || 'script';
      updateDynamicUi();
      return;
    }

    if (t.closest('#kxf-btn-test-key')) {
      const inp = document.getElementById('kxf-personal-key-input');
      const raw = String(inp?.value || '').trim();
      if (!raw) {
        rt.personalApiKey = '';
        savePersonalKey('');
        rt.personalKeyStatus = { checked: false, ok: false, models: [], ttsModels: [], error: '' };
        rt.config.aiMode = 'managed';
        updateDynamicUi();
        return;
      }
      try {
        const res = await testPersonalGeminiKey(raw);
        rt.personalApiKey = raw;
        savePersonalKey(raw);
        rt.personalKeyStatus = { checked: true, ok: true, ...res, error: '' };
        rt.config.aiMode = 'personal';
      } catch (err) {
        rt.personalKeyStatus = { checked: true, ok: false, models: [], ttsModels: [], error: err?.message || 'Invalid Key' };
      }
      updateDynamicUi();
      return;
    }

    if (t.closest('#kxf-btn-connect-google')) {
      void launchOAuthPopup('google');
      return;
    }

    if (t.closest('#kxf-btn-connect-facebook')) {
      void launchOAuthPopup('facebook');
      return;
    }

    const discBtn = t.closest('[data-kxf-disconnect]');
    if (discBtn) {
      const provider = discBtn.getAttribute('data-kxf-disconnect');
      await fetch('/api/flowrix/connections/disconnect', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      }).catch(() => {});
      await refreshConnections();
      return;
    }
  };

  const onRootChange = async (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLElement)) return;
    const id = t.id;

    const plat = t.getAttribute('data-kxf-toggle-plat');
    if (plat) {
      if (plat === 'youtube') rt.config.enableYoutube = Boolean(t.checked);
      if (plat === 'facebook') rt.config.enableFacebook = Boolean(t.checked);
      updateDynamicUi();
      return;
    }

    if (id === 'kxf-cfg-target') {
      const v = t.value;
      rt.config.enableYoutube = v === 'both' || v === 'yt';
      rt.config.enableFacebook = v === 'both' || v === 'fb';
      updateDynamicUi();
    } else if (id === 'kxf-cfg-autopub') {
      rt.config.autoPublish = t.value === '1';
    } else if (id === 'kxf-cfg-mode') {
      rt.config.mode = t.value === 'compare' ? 'compare' : 'story';
      updateDynamicUi();
    } else if (id === 'kxf-cfg-lang') {
      rt.config.lang = t.value === 'en' ? 'en' : 'bn';
      updateDynamicUi();
    } else if (id === 'kxf-cfg-dur') {
      rt.config.durationSec = Number(t.value || 30);
    } else if (id === 'kxf-cfg-voice') {
      rt.config.voiceName = t.value || 'Puck';
      updateDynamicUi();
    } else if (id === 'kxf-cfg-style') {
      rt.config.ttsStyle = t.value || 'reels';
    } else if (id === 'kxf-cfg-face') {
      rt.config.showFace = Boolean(t.checked);
    } else if (id === 'kxf-cfg-cap') {
      rt.config.showCaption = Boolean(t.checked);
    } else if (id === 'kxf-cfg-ytpriv') {
      rt.config.ytPrivacy = t.value || 'public';
    } else if (t.getAttribute('name') === 'kxf_ai_mode') {
      rt.config.aiMode = t.value === 'personal' ? 'personal' : 'managed';
      updateDynamicUi();
    } else if (id === 'kxf-select-yt-channel') {
      await fetch('/api/flowrix/connections/select', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'google', id: t.value }),
      }).catch(() => {});
      rt.connections.google.selectedChannelId = t.value;
      updateDynamicUi();
    } else if (id === 'kxf-select-fb-page') {
      await fetch('/api/flowrix/connections/select', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'facebook', id: t.value }),
      }).catch(() => {});
      rt.connections.facebook.selectedPageId = t.value;
      updateDynamicUi();
    } else if (id === 'kxf-sched-enabled') {
      rt.config.scheduleEnabled = Boolean(t.checked);
      rt.config.nextRunAt = rt.config.scheduleEnabled ? computeNextScheduleIso(rt.config) : '';
      updateDynamicUi();
      void persistWorkflowState(state?.user, true);
    } else if (id === 'kxf-sched-type') {
      rt.config.scheduleType = t.value === 'daily' ? 'daily' : 'interval';
      if (rt.config.scheduleEnabled) rt.config.nextRunAt = computeNextScheduleIso(rt.config);
      updateDynamicUi();
    } else if (id === 'kxf-sched-hours') {
      rt.config.intervalHours = Number(t.value || 6);
      if (rt.config.scheduleEnabled) rt.config.nextRunAt = computeNextScheduleIso(rt.config);
      updateDynamicUi();
    } else if (id === 'kxf-sched-time') {
      rt.config.dailyTime = t.value || '19:00';
      if (rt.config.scheduleEnabled) rt.config.nextRunAt = computeNextScheduleIso(rt.config);
      updateDynamicUi();
    }
  };

  const onRootInput = (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.id === 'kxf-cfg-topic') rt.config.topic = t.value;
    else if (t.id === 'kxf-sched-queue') rt.config.topicQueue = t.value;
    else if (t.id === 'kxf-seo-yt-title') rt.artifacts.seo.ytTitle = t.value;
    else if (t.id === 'kxf-seo-yt-desc') rt.artifacts.seo.ytDescription = t.value;
    else if (t.id === 'kxf-seo-fb-cap') rt.artifacts.seo.fbCaption = t.value;
  };

  root.addEventListener('click', onRootClick);
  root.addEventListener('change', onRootChange);
  root.addEventListener('input', onRootInput);
  root.addEventListener('scroll', syncEngineLayerPosition, true);
  window.addEventListener('resize', syncEngineLayerPosition);

  activeCleanup = () => {
    cancelled = true;
    window.clearInterval(scheduleTick);
    window.removeEventListener('message', onWindowMessage);
    window.removeEventListener('resize', syncEngineLayerPosition);
    root.removeEventListener('click', onRootClick);
    root.removeEventListener('change', onRootChange);
    root.removeEventListener('input', onRootInput);
    root.removeEventListener('scroll', syncEngineLayerPosition, true);
    if (rt.artifacts.audioUrl) {
      try {
        URL.revokeObjectURL(rt.artifacts.audioUrl);
      } catch {}
    }
    if (rt.artifacts.videoUrl) {
      try {
        URL.revokeObjectURL(rt.artifacts.videoUrl);
      } catch {}
    }
  };
}
