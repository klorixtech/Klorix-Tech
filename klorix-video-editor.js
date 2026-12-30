// KLORIX TECH — KLORIX Cutix (AI Video Editor Studio)
// 100% Free Browser-Based AI Video Editor (BYOK Google AI Studio Gemini API — shared `rms_key`).
// Features:
//   1. Multi-Media Upload Bin (Videos, Images, Audio/Voiceover) with reorder & duration readout
//   2. Creative Brief Form + Live Voice Dictation (Web Speech API + Gemini Audio Transcription fallback)
//   3. AI Edit Blueprint & Script Generator (Gemini JSON scene planner matched to your uploads)
//   4. Online Visual Layer Search (Free Wikimedia Commons CORS-enabled stock visuals, no API key needed)
//   5. AI Voiceover Generator (Gemini TTS -> real WAV audio) + Audio-Synced Active-Word Highlighted Captions
//   6. Multi-Shape Output (9:16 Vertical, 16:9 Horizontal, 1:1 Square, 4:5 Portrait)
//   7. Interactive Scene Timeline (reorder, swap media, edit captions, motion, transitions, duration)
//   8. Built-in Royalty-Free WebAudio Background Music Beds
//   9. Real-Time Canvas Preview + Direct WebM/MP4 Video Export, WAV Voiceover Export & SRT Subtitles

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const SHARED_KEY_LS = 'rms_key';
const CV_KEY_LS = 'klorix.cvmaker.gemini_key';
const CUTIX_PREFS_LS = 'klorix.cutix.prefs.v1';

const ASPECT_PRESETS = {
  '9:16': { label: '9:16 Vertical', sub: 'Reels / Shorts / TikTok', w: 720, h: 1280, exportW: 1080, exportH: 1920, css: '9 / 16' },
  '16:9': { label: '16:9 Horizontal', sub: 'YouTube / Website / TV', w: 1280, h: 720, exportW: 1920, exportH: 1080, css: '16 / 9' },
  '1:1': { label: '1:1 Square', sub: 'Facebook / Instagram Feed', w: 1080, h: 1080, exportW: 1080, exportH: 1080, css: '1 / 1' },
  '4:5': { label: '4:5 Portrait', sub: 'Instagram / LinkedIn Post', w: 864, h: 1080, exportW: 1080, exportH: 1350, css: '4 / 5' },
};

const LANGUAGES = [
  { code: 'bn', label: 'বাংলা (Bangla)', speechLang: 'bn-BD', endPunct: '।' },
  { code: 'en', label: 'English', speechLang: 'en-US', endPunct: '.' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speechLang: 'hi-IN', endPunct: '।' },
  { code: 'ar', label: 'العربية (Arabic)', speechLang: 'ar-SA', endPunct: '.' },
];

const PURPOSES = [
  'Product Promo & Ad',
  'Viral Reel / Short Story',
  'Tutorial & How-To Explainer',
  'Brand Showcase & Launch',
  'Documentary & News Recap',
  'YouTube Vlog / Highlight',
  'Social Media Event Teaser',
  'Educational Lesson',
];

const EDIT_STYLES = [
  { id: 'dynamic', label: 'Dynamic Viral Hook', desc: 'Fast cuts, punchy zoom & bold captions' },
  { id: 'cinematic', label: 'Cinematic Story', desc: 'Smooth pans, warm fade transitions & mood' },
  { id: 'promo', label: 'Clean Product Promo', desc: 'Crisp pacing, clear call-to-action' },
  { id: 'explainer', label: 'Calm Explainer', desc: 'Steady rhythm, readable subtitle sync' },
];

const VOICES = [
  { id: 'Puck', label: 'Puck (Male · Energetic)' },
  { id: 'Charon', label: 'Charon (Male · Deep Cinematic)' },
  { id: 'Fenrir', label: 'Fenrir (Male · Bold Promo)' },
  { id: 'Orus', label: 'Orus (Male · Clear Narrator)' },
  { id: 'Kore', label: 'Kore (Female · Warm Natural)' },
  { id: 'Aoede', label: 'Aoede (Female · Expressive Story)' },
  { id: 'Leda', label: 'Leda (Female · Soft Clear)' },
  { id: 'Zephyr', label: 'Zephyr (Female · Bright Friendly)' },
];

const VOICE_STYLES = [
  { id: 'reels', label: 'Energetic Narrator', prompt: 'Clear, energetic narrator voice with crisp pronunciation and natural short pauses between sentences.' },
  { id: 'story', label: 'Warm Storyteller', prompt: 'Warm, expressive storytelling voice with genuine emotion and clear half-second pauses between sentences.' },
  { id: 'dramatic', label: 'Deep Cinematic', prompt: 'Deep, cinematic, dramatic narrator voice with steady pacing and impactful pauses.' },
  { id: 'teacher', label: 'Calm Explainer', prompt: 'Calm, friendly, clear educational presenter voice easy to follow word by word.' },
  { id: 'news', label: 'News Anchor', prompt: 'Professional, crisp, authoritative broadcast news anchor delivery.' },
];

const CAPTION_STYLES = [
  { id: 'hormozi', label: 'Active Word Pop (Viral)' },
  { id: 'neon-pill', label: 'Neon Pill Highlight' },
  { id: 'cinema-box', label: 'Bold Box Cinema' },
  { id: 'minimal', label: 'Clean Minimal Subtitle' },
  { id: 'none', label: 'No Captions' },
];

const BGM_MOODS = [
  { id: 'none', label: 'No Background Music' },
  { id: 'ambient', label: 'Soft Ambient Pad' },
  { id: 'cinematic', label: 'Cinematic Pulse' },
  { id: 'upbeat', label: 'Upbeat Tech Groove' },
  { id: 'lofi', label: 'Warm Lo-Fi Chill' },
];

const MOTIONS = [
  { id: 'zoom-in', label: 'Zoom In' },
  { id: 'zoom-out', label: 'Zoom Out' },
  { id: 'pan-left', label: 'Pan Left' },
  { id: 'pan-right', label: 'Pan Right' },
  { id: 'static', label: 'Static' },
];

const TRANSITIONS = [
  { id: 'fade', label: 'Crossfade' },
  { id: 'slide-left', label: 'Slide Left' },
  { id: 'zoom', label: 'Zoom Cut' },
  { id: 'cut', label: 'Hard Cut' },
];

const GRADIENT_PALETTES = [
  ['#0b1120', '#312e81', '#0891b2'],
  ['#111827', '#581c87', '#be185d'],
  ['#052e16', '#0f766e', '#0ea5e9'],
  ['#1e1b4b', '#1d4ed8', '#38bdf8'],
  ['#1f1235', '#7e22ce', '#f97316'],
  ['#0f172a', '#155e75', '#6366f1'],
];

function lsGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
}
function lsDel(k) {
  try { localStorage.removeItem(k); } catch {}
}
function fmtTime(sec) {
  const s = Math.max(0, Number(sec || 0));
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const ms = Math.floor((s - Math.floor(s)) * 10);
  return `${m}:${String(r).padStart(2, '0')}.${ms}`;
}
function fmtSrtTime(sec) {
  const totalMs = Math.max(0, Math.round(Number(sec || 0) * 1000));
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function parseJsonSafe(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const i = Math.min(...['{', '['].map((c) => { const k = t.indexOf(c); return k < 0 ? 1e9 : k; }));
  if (i < 1e9) t = t.slice(i);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (end > 0) t = t.slice(0, end + 1);
  try { return JSON.parse(t); } catch { return JSON.parse(t.replace(/,\s*([}\]])/g, '$1')); }
}
function readStoredApiKey() {
  return String(lsGet(SHARED_KEY_LS) || lsGet(CV_KEY_LS) || '').trim();
}
function saveStoredApiKey(key) {
  const clean = String(key || '').trim();
  if (clean) {
    lsSet(SHARED_KEY_LS, clean);
    lsSet(CV_KEY_LS, clean);
  } else {
    lsDel(SHARED_KEY_LS);
    lsDel(CV_KEY_LS);
  }
}

// Convert base64 raw 16-bit signed PCM (24kHz mono from Gemini TTS) into a valid WAV Blob
function pcmBase64ToWavBlob(b64, sampleRate = 24000) {
  const bin = atob(b64);
  const len = bin.length;
  const pcm = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) pcm[i] = bin.charCodeAt(i);
  const wav = new ArrayBuffer(44 + len);
  const view = new DataView(wav);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i += 1) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + len, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, len, true);
  new Uint8Array(wav, 44).set(pcm);
  return new Blob([wav], { type: 'audio/wav' });
}

function fileToBase64(fileOrBlob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.readAsDataURL(fileOrBlob);
  });
}

// ---------- MODULE STATE ----------
let ctxState = null;
let rafId = null;
let activeCleanup = null;
let recognition = null;
let micRecorder = null;
let micStream = null;
let micChunks = [];
let bgmNodes = null;
let exportCancelled = false;

function createInitialState() {
  let prefs = {};
  try { prefs = JSON.parse(lsGet(CUTIX_PREFS_LS) || '{}') || {}; } catch {}
  return {
    apiKey: readStoredApiKey(),
    apiPanelOpen: !readStoredApiKey(),
    apiStatus: '',
    apiStatusTone: '',
    textModels: [],
    ttsModels: [],
    activeTab: 'brief', // 'brief' | 'media' | 'script' | 'style'
    // Brief settings
    aspect: ASPECT_PRESETS[prefs.aspect] ? prefs.aspect : '9:16',
    language: LANGUAGES.some((l) => l.code === prefs.language) ? prefs.language : 'bn',
    purpose: prefs.purpose || PURPOSES[0],
    editStyle: prefs.editStyle || 'dynamic',
    targetDuration: Number(prefs.targetDuration || 30),
    briefText: '',
    // Voice & Dictation
    voiceName: prefs.voiceName || 'Puck',
    voiceStyle: prefs.voiceStyle || 'reels',
    voiceDictating: false,
    voiceInterim: '',
    micRecording: false,
    // Style & Captions
    captionStyle: prefs.captionStyle || 'hormozi',
    captionPos: prefs.captionPos || 'bottom',
    highlightColor: prefs.highlightColor || '#FACC15',
    captionScale: Number(prefs.captionScale || 1),
    bgmMood: prefs.bgmMood || 'ambient',
    bgmVolume: Number(prefs.bgmVolume ?? 0.16),
    voiceVolume: Number(prefs.voiceVolume ?? 1.0),
    muteVideoAudio: true,
    showBadge: true,
    autoOnlineVisuals: true,
    // Media & Online stock
    media: [], // { id, kind:'video'|'image'|'audio', name, url, file, duration, width, height, el, isOnline }
    onlineQuery: '',
    onlineResults: [],
    onlineLoading: false,
    onlinePickSceneIdx: null,
    // Project / Edit Plan
    projectTitle: 'KLORIX Cutix Video',
    voiceoverScript: '',
    audioUrl: '',
    audioBlob: null,
    audioDuration: 0,
    audioSource: '', // 'tts' | 'upload' | ''
    scenes: [
      {
        id: 'sc_init_1',
        text: 'Upload your clips or speak your idea to start editing',
        startSec: 0,
        endSec: 4.5,
        mediaId: '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: 'video editing studio neon',
        motion: 'zoom-in',
        transition: 'fade',
        badge: 'KLORIX CUTIX',
        paletteIdx: 0,
        words: [],
      },
      {
        id: 'sc_init_2',
        text: 'AI generates voiceover, highlights every spoken word & exports HD video',
        startSec: 4.5,
        endSec: 9.5,
        mediaId: '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: 'cinematic film production timeline',
        motion: 'pan-right',
        transition: 'fade',
        badge: '100% FREE',
        paletteIdx: 1,
        words: [],
      },
    ],
    selectedSceneIdx: 0,
    // Playback & Export
    playing: false,
    currentTime: 0,
    lastTickMs: 0,
    busy: false,
    busyLabel: '',
    exporting: false,
    exportProgress: 0,
    exportLabel: '',
    lastExportUrl: '',
    lastExportName: '',
    toast: '',
    toastTone: 'info',
    // Element caches
    imageCache: new Map(), // url -> HTMLImageElement
    videoCache: new Map(), // url -> HTMLVideoElement
    audioEl: null,
    audioCtx: null,
    audioSourceNode: null,
  };
}

function savePrefs() {
  if (!ctxState) return;
  lsSet(CUTIX_PREFS_LS, JSON.stringify({
    aspect: ctxState.aspect,
    language: ctxState.language,
    purpose: ctxState.purpose,
    editStyle: ctxState.editStyle,
    targetDuration: ctxState.targetDuration,
    voiceName: ctxState.voiceName,
    voiceStyle: ctxState.voiceStyle,
    captionStyle: ctxState.captionStyle,
    captionPos: ctxState.captionPos,
    highlightColor: ctxState.highlightColor,
    captionScale: ctxState.captionScale,
    bgmMood: ctxState.bgmMood,
    bgmVolume: ctxState.bgmVolume,
    voiceVolume: ctxState.voiceVolume,
  }));
}

// ---------- GEMINI API HELPERS (BYOK Direct REST) ----------
async function discoverModels(apiKey) {
  const res = await fetch(`${GEMINI_API_BASE}models?pageSize=200&key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d?.error?.message || `API key verification failed (${res.status})`);
  }
  const data = await res.json();
  const models = Array.isArray(data?.models) ? data.models : [];

  const textCandidates = models
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const n = String(m.name || '');
      if (!methods.includes('generateContent')) return false;
      if (!/flash/i.test(n)) return false;
      if (/(tts|image|embedding|aqa|live|transcribe|robotics|computer-use|omni|banana)/i.test(n)) return false;
      return true;
    })
    .map((m) => String(m.name));

  const textTier = (n) => {
    const l = n.toLowerCase();
    if (/gemini-2\.5-flash-lite/.test(l) || /gemini-3\.5-flash-lite/.test(l)) return 0;
    if (/gemini-3\.1-flash-lite/.test(l) || /flash-lite-latest/.test(l)) return 1;
    if (/gemini-2\.5-flash$/.test(l)) return 2;
    if (/gemini-3-flash/.test(l) || /gemini-3\.5-flash$/.test(l)) return 3;
    if (/gemini-flash-latest/.test(l)) return 4;
    if (/2\.0-flash/.test(l)) return 8;
    return 10;
  };
  textCandidates.sort((a, b) => textTier(a) - textTier(b) || a.localeCompare(b));

  const ttsCandidates = models
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const n = String(m.name || '');
      return methods.includes('generateContent') && /tts/i.test(n) && !/pro/i.test(n);
    })
    .map((m) => String(m.name));

  const ttsTier = (n) => {
    const l = n.toLowerCase();
    if (/3\.8-flash-lite-tts/.test(l)) return 0;
    if (/2\.5-flash-preview-tts/.test(l)) return 1;
    if (/3\.8-flash-tts/.test(l)) return 2;
    return 5;
  };
  ttsCandidates.sort((a, b) => ttsTier(a) - ttsTier(b) || a.localeCompare(b));

  return {
    textModels: textCandidates.length ? Array.from(new Set(textCandidates)).slice(0, 6) : ['models/gemini-2.5-flash', 'models/gemini-flash-latest'],
    ttsModels: ttsCandidates.length ? Array.from(new Set(ttsCandidates)).slice(0, 4) : ['models/gemini-2.5-flash-preview-tts', 'models/gemini-3.8-flash-lite-tts'],
  };
}

async function ensureModelsDiscovered() {
  if (!ctxState?.apiKey) throw new Error('Please paste your Google AI Studio Gemini API Key first.');
  if (ctxState.textModels.length && ctxState.ttsModels.length) return;
  const discovered = await discoverModels(ctxState.apiKey);
  ctxState.textModels = discovered.textModels;
  ctxState.ttsModels = discovered.ttsModels;
}

async function callGeminiText(parts, jsonMode = false, systemInstruction = '') {
  await ensureModelsDiscovered();
  let lastErr = null;
  for (const modelName of ctxState.textModels) {
    try {
      const cleanModel = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      const body = {
        contents: [{ role: 'user', parts }],
        generationConfig: jsonMode ? { responseMimeType: 'application/json', temperature: 0.7 } : { temperature: 0.6 },
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }
      const res = await fetch(`${GEMINI_API_BASE}${cleanModel}:generateContent?key=${encodeURIComponent(ctxState.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastErr = new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
        if (res.status === 429 || res.status === 404 || res.status === 503 || res.status === 400) continue;
        throw lastErr;
      }
      const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (text) return { text, modelUsed: cleanModel };
      lastErr = new Error('Empty response from model.');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini API call failed.');
}

async function callGeminiTts(text, voiceName, stylePrompt) {
  await ensureModelsDiscovered();
  let lastErr = null;
  const prompt = `${stylePrompt}\n\nRead the following script aloud naturally without adding extra commentary:\n\n${text}`;
  for (const modelName of ctxState.ttsModels) {
    try {
      const cleanModel = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      const body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName || 'Puck' },
            },
          },
        },
      };
      const res = await fetch(`${GEMINI_API_BASE}${cleanModel}:generateContent?key=${encodeURIComponent(ctxState.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastErr = new Error(data?.error?.message || `TTS HTTP ${res.status}`);
        if (res.status === 429 || res.status === 404 || res.status === 503 || res.status === 400) continue;
        throw lastErr;
      }
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (audioPart) {
        const mime = String(audioPart.inlineData.mimeType || 'audio/pcm');
        const b64 = audioPart.inlineData.data;
        let blob;
        if (/wav|mpeg|mp3|ogg|mp4/i.test(mime)) {
          const bin = atob(b64);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i += 1) arr[i] = bin.charCodeAt(i);
          blob = new Blob([arr], { type: mime });
        } else {
          const rateMatch = mime.match(/rate=(\d+)/i);
          blob = pcmBase64ToWavBlob(b64, rateMatch ? Number(rateMatch[1]) : 24000);
        }
        return { blob, modelUsed: cleanModel };
      }
      lastErr = new Error('No audio returned by TTS model.');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Voiceover TTS failed. Try a different API key or upload your own audio.');
}

// Free CORS-enabled Wikimedia Commons stock image search (no API key needed!)
async function fetchOnlineStockImages(query, limit = 8) {
  const q = String(query || '').trim();
  if (!q) return [];
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${q} filetype:bitmap`,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
    iiurlwidth: '960',
    format: 'json',
    origin: '*',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  const pages = Object.values(data?.query?.pages || {});
  return pages
    .map((p) => {
      const info = p?.imageinfo?.[0];
      if (!info) return null;
      const mime = String(info.mime || '');
      if (!/jpeg|jpg|png|webp/i.test(mime)) return null;
      const url = info.thumburl || info.url;
      if (!url) return null;
      return {
        title: String(p.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').slice(0, 60),
        url,
        width: info.thumbwidth || info.width || 0,
        height: info.thumbheight || info.height || 0,
      };
    })
    .filter(Boolean);
}

// ---------- TIMING & WORD HIGHLIGHT SYNC ----------
function splitWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean);
}

function recomputeTimings(totalAudioDur = 0) {
  if (!ctxState) return;
  const scenes = ctxState.scenes;
  if (!scenes.length) return;

  if (totalAudioDur > 0.5) {
    // Distribute actual audio duration proportionally by word/character weight
    const weights = scenes.map((sc) => {
      const txt = String(sc.text || '').trim();
      return Math.max(8, txt.replace(/\s+/g, '').length + splitWords(txt).length * 2.2);
    });
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;
    let cursor = 0;
    scenes.forEach((sc, i) => {
      const dur = Math.max(1.2, (weights[i] / totalW) * totalAudioDur);
      sc.startSec = cursor;
      sc.endSec = i === scenes.length - 1 ? totalAudioDur : cursor + dur;
      cursor = sc.endSec;
    });
  } else {
    let cursor = 0;
    scenes.forEach((sc) => {
      const dur = Math.max(1.2, Number(sc.endSec || 0) - Number(sc.startSec || 0) || 3.5);
      sc.startSec = cursor;
      sc.endSec = cursor + dur;
      cursor = sc.endSec;
    });
  }

  // Compute word-by-word highlight timings inside each scene
  scenes.forEach((sc) => {
    const words = splitWords(sc.text);
    const dur = Math.max(0.5, sc.endSec - sc.startSec);
    if (!words.length) {
      sc.words = [];
      return;
    }
    const leadPad = Math.min(0.12, dur * 0.04);
    const trailPad = Math.min(0.15, dur * 0.05);
    const speakDur = Math.max(0.3, dur - leadPad - trailPad);
    const wWeights = words.map((w) => {
      let base = Math.max(2, w.replace(/[.,!?।;:'"()]/g, '').length);
      if (/[.,!?।;:]$/.test(w)) base += 3.2; // natural pause after punctuation
      return base;
    });
    const totalWw = wWeights.reduce((a, b) => a + b, 0) || 1;
    let c = sc.startSec + leadPad;
    sc.words = words.map((word, idx) => {
      const wd = (wWeights[idx] / totalWw) * speakDur;
      const item = { word, start: c, end: c + wd };
      c += wd;
      return item;
    });
  });
}

function getTotalDuration() {
  if (!ctxState?.scenes?.length) return 0;
  return Math.max(ctxState.audioDuration || 0, ctxState.scenes[ctxState.scenes.length - 1].endSec || 0);
}

// ---------- MEDIA CACHE ----------
function getCachedImage(url) {
  if (!url || !ctxState) return null;
  const cached = ctxState.imageCache.get(url);
  if (cached) return cached;
  const img = new Image();
  if (/^https?:\/\//i.test(url)) img.crossOrigin = 'anonymous';
  img.referrerPolicy = 'no-referrer';
  img.onload = () => {
    img._kxReady = true;
    renderCanvasFrame(ctxState?.currentTime || 0);
  };
  img.onerror = () => { img._kxError = true; };
  img.src = url;
  ctxState.imageCache.set(url, img);
  return img;
}

function getCachedVideo(mediaItem) {
  if (!mediaItem?.url || !ctxState) return null;
  let v = ctxState.videoCache.get(mediaItem.url);
  if (v) return v;
  v = document.createElement('video');
  v.src = mediaItem.url;
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.loop = true;
  ctxState.videoCache.set(mediaItem.url, v);
  return v;
}

function resolveSceneVisual(sc) {
  if (!sc || !ctxState) return null;
  if (sc.mediaId) {
    const m = ctxState.media.find((x) => x.id === sc.mediaId);
    if (m && (m.kind === 'image' || m.kind === 'video')) return { type: m.kind, media: m, url: m.url };
  }
  if (sc.onlineUrl) return { type: 'image', url: sc.onlineUrl, isOnline: true };
  return null;
}

// ---------- WEBAUDIO ROYALTY-FREE BGM SYNTHESIZER ----------
function stopBgm() {
  if (!bgmNodes) return;
  try {
    bgmNodes.gain.gain.setTargetAtTime(0.0001, bgmNodes.ctx.currentTime, 0.08);
    const oldOscs = bgmNodes.oscs || [];
    const oldTimer = bgmNodes.timer;
    if (oldTimer) clearInterval(oldTimer);
    setTimeout(() => {
      oldOscs.forEach((o) => { try { o.stop(); o.disconnect(); } catch {} });
      try { bgmNodes?.gain?.disconnect(); } catch {}
    }, 220);
  } catch {}
  bgmNodes = null;
}

function startBgm(audioCtx, destNode, mood, volume) {
  stopBgm();
  if (!audioCtx || !mood || mood === 'none' || volume <= 0.005) return;
  const masterGain = audioCtx.createGain();
  masterGain.gain.value = Math.min(0.45, Math.max(0.001, volume * 0.45));
  masterGain.connect(destNode);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = mood === 'upbeat' ? 1400 : mood === 'cinematic' ? 680 : 520;
  filter.connect(masterGain);

  const oscs = [];
  const chords = {
    ambient: [[130.81, 196.0, 246.94], [146.83, 220.0, 261.63], [110.0, 164.81, 220.0], [98.0, 146.83, 196.0]],
    cinematic: [[82.41, 123.47, 164.81], [98.0, 146.83, 196.0], [73.42, 110.0, 146.83], [65.41, 98.0, 130.81]],
    upbeat: [[164.81, 207.65, 246.94], [146.83, 185.0, 220.0], [130.81, 164.81, 196.0], [196.0, 246.94, 293.66]],
    lofi: [[174.61, 220.0, 261.63], [164.81, 196.0, 246.94], [146.83, 174.61, 220.0], [130.81, 164.81, 196.0]],
  };
  const seq = chords[mood] || chords.ambient;
  let chordIdx = 0;

  seq[0].forEach((freq, i) => {
    const o = audioCtx.createOscillator();
    o.type = mood === 'cinematic' ? 'sawtooth' : mood === 'upbeat' ? 'triangle' : 'sine';
    o.frequency.value = freq;
    const g = audioCtx.createGain();
    g.gain.value = i === 0 ? 0.42 : 0.24;
    o.connect(g);
    g.connect(filter);
    o.start();
    oscs.push(o);
  });

  const intervalMs = mood === 'upbeat' ? 1600 : mood === 'cinematic' ? 3200 : 4000;
  const timer = setInterval(() => {
    if (!audioCtx || audioCtx.state === 'closed') { clearInterval(timer); return; }
    chordIdx = (chordIdx + 1) % seq.length;
    const freqs = seq[chordIdx];
    const now = audioCtx.currentTime;
    oscs.forEach((o, i) => {
      if (freqs[i]) o.frequency.exponentialRampToValueAtTime(freqs[i], now + 0.5);
    });
  }, intervalMs);

  bgmNodes = { ctx: audioCtx, gain: masterGain, oscs, timer };
}

function ensureAudioGraph() {
  if (!ctxState) return null;
  if (!ctxState.audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctxState.audioCtx = new AC();
  }
  if (ctxState.audioCtx.state === 'suspended') {
    ctxState.audioCtx.resume().catch(() => {});
  }
  if (ctxState.audioEl && !ctxState.audioSourceNode) {
    try {
      ctxState.audioSourceNode = ctxState.audioCtx.createMediaElementSource(ctxState.audioEl);
      ctxState.audioSourceNode.connect(ctxState.audioCtx.destination);
    } catch {}
  }
  return ctxState.audioCtx;
}

// ---------- CANVAS RENDERER ----------
function drawCoverMedia(ctx, source, srcW, srcH, dx, dy, dw, dh, motion, progress) {
  if (!srcW || !srcH) return;
  let scale = 1.0;
  let offsetX = 0;
  let offsetY = 0;
  const p = Math.max(0, Math.min(1, progress));
  if (motion === 'zoom-in') scale = 1.02 + p * 0.12;
  else if (motion === 'zoom-out') scale = 1.14 - p * 0.12;
  else if (motion === 'pan-left') { scale = 1.12; offsetX = (0.5 - p) * 0.08 * dw; }
  else if (motion === 'pan-right') { scale = 1.12; offsetX = (p - 0.5) * 0.08 * dw; }

  const cover = Math.max(dw / srcW, dh / srcH) * scale;
  const rw = srcW * cover;
  const rh = srcH * cover;
  const x = dx + (dw - rw) / 2 + offsetX;
  const y = dy + (dh - rh) / 2 + offsetY;
  ctx.drawImage(source, x, y, rw, rh);
}

function drawGradientBackdrop(ctx, w, h, paletteIdx, t) {
  const pal = GRADIENT_PALETTES[Math.abs(paletteIdx || 0) % GRADIENT_PALETTES.length];
  const shift = Math.sin(t * 0.45) * 0.12;
  const g = ctx.createLinearGradient(0, h * shift, w, h * (1 - shift));
  g.addColorStop(0, pal[0]);
  g.addColorStop(0.55, pal[1]);
  g.addColorStop(1, pal[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle glowing kinetic circles
  ctx.save();
  ctx.globalAlpha = 0.22;
  const r = Math.min(w, h) * 0.42;
  const cx = w * (0.28 + Math.sin(t * 0.6) * 0.14);
  const cy = h * (0.34 + Math.cos(t * 0.45) * 0.08);
  const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
  rg.addColorStop(0, '#38bdf8');
  rg.addColorStop(1, 'transparent');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Subtle studio film grid overlay
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  const step = Math.round(Math.min(w, h) / 10);
  for (let x = step; x < w; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSceneVisual(ctx, w, h, sc, t, progress, offsetX = 0, extraScale = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  if (offsetX !== 0 || extraScale !== 1) {
    ctx.translate(w / 2 + offsetX, h / 2);
    ctx.scale(extraScale, extraScale);
    ctx.translate(-w / 2, -h / 2);
  }
  const vis = resolveSceneVisual(sc);
  let drew = false;
  if (vis?.type === 'video' && vis.media) {
    const v = getCachedVideo(vis.media);
    if (v && v.readyState >= 2 && v.videoWidth > 0) {
      drawCoverMedia(ctx, v, v.videoWidth, v.videoHeight, 0, 0, w, h, sc.motion, progress);
      drew = true;
    }
  } else if (vis?.type === 'image' && vis.url) {
    const img = getCachedImage(vis.url);
    if (img && img._kxReady && img.naturalWidth > 0) {
      drawCoverMedia(ctx, img, img.naturalWidth, img.naturalHeight, 0, 0, w, h, sc.motion, progress);
      drew = true;
    }
  }
  if (!drew) drawGradientBackdrop(ctx, w, h, sc.paletteIdx ?? 0, t);
  ctx.restore();
}

function drawActiveWordCaptions(ctx, w, h, sc, t) {
  if (!ctxState || ctxState.captionStyle === 'none' || !sc?.words?.length) return;
  const words = sc.words;
  const activeIdx = words.findIndex((wd) => t >= wd.start && t <= wd.end);
  const resolvedActive = activeIdx >= 0 ? activeIdx : (t > words[words.length - 1].end ? words.length - 1 : -1);

  const isWide = w > h;
  const baseFontSize = Math.round((isWide ? h * 0.068 : w * 0.066) * (ctxState.captionScale || 1));
  const maxWidth = w * (isWide ? 0.78 : 0.86);
  const fontFamily = '"Hind Siliguri", "Plus Jakarta Sans", "Space Grotesk", sans-serif';
  ctx.font = `800 ${baseFontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Window chunk so only ~4–7 words stay cleanly visible at once (viral reels readability)
  const chunkSize = isWide ? 8 : 5;
  const chunkIdx = resolvedActive >= 0 ? Math.floor(resolvedActive / chunkSize) : 0;
  const sliceStart = chunkIdx * chunkSize;
  const visible = words.slice(sliceStart, sliceStart + chunkSize);

  // Word wrap into lines
  const spaceW = ctx.measureText(' ').width + baseFontSize * 0.14;
  const lines = [];
  let line = [];
  let lineW = 0;
  visible.forEach((wd, i) => {
    const ww = ctx.measureText(wd.word).width;
    if (line.length && lineW + ww > maxWidth) {
      lines.push({ items: line, width: lineW });
      line = [];
      lineW = 0;
    }
    line.push({ word: wd.word, width: ww, isActive: sliceStart + i === resolvedActive });
    lineW += ww + spaceW;
  });
  if (line.length) lines.push({ items: line, width: Math.max(0, lineW - spaceW) });

  const lineH = baseFontSize * 1.42;
  const totalH = lines.length * lineH;
  let anchorY;
  if (ctxState.captionPos === 'top') anchorY = h * 0.18 + totalH / 2;
  else if (ctxState.captionPos === 'center') anchorY = h * 0.52;
  else anchorY = h * (isWide ? 0.82 : 0.76);

  const style = ctxState.captionStyle;
  const hl = ctxState.highlightColor || '#FACC15';

  // Backing box for cinema-box style
  if (style === 'cinema-box') {
    const maxLineW = Math.max(...lines.map((l) => l.width));
    const padX = baseFontSize * 0.55;
    const padY = baseFontSize * 0.32;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, (w - maxLineW) / 2 - padX, anchorY - totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2, baseFontSize * 0.35);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  lines.forEach((ln, li) => {
    const y = anchorY - totalH / 2 + lineH * (li + 0.5);
    let x = (w - ln.width) / 2;
    ln.items.forEach((it) => {
      ctx.save();
      if (it.isActive && style === 'neon-pill') {
        const px = baseFontSize * 0.22;
        const ph = baseFontSize * 1.18;
        ctx.fillStyle = hl;
        drawRoundedRect(ctx, x - px, y - ph / 2, it.width + px * 2, ph, baseFontSize * 0.26);
        ctx.fill();
        ctx.fillStyle = '#081024';
        ctx.fillText(it.word, x, y);
      } else if (it.isActive && (style === 'hormozi' || style === 'cinema-box')) {
        const cx = x + it.width / 2;
        ctx.translate(cx, y);
        const pop = style === 'hormozi' ? 1.12 : 1.04;
        ctx.scale(pop, pop);
        ctx.lineWidth = Math.max(5, baseFontSize * 0.16);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#000000';
        ctx.strokeText(it.word, -it.width / 2, 0);
        ctx.fillStyle = hl;
        ctx.fillText(it.word, -it.width / 2, 0);
      } else if (it.isActive && style === 'minimal') {
        ctx.fillStyle = hl;
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 10;
        ctx.fillText(it.word, x, y);
      } else {
        if (style === 'hormozi' || style === 'neon-pill') {
          ctx.lineWidth = Math.max(4, baseFontSize * 0.14);
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(0,0,0,0.92)';
          ctx.strokeText(it.word, x, y);
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 8;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(it.word, x, y);
      }
      ctx.restore();
      x += it.width + spaceW;
    });
  });
}

function renderCanvasFrame(t, targetCanvas = null, widthOverride = 0, heightOverride = 0) {
  if (!ctxState) return;
  const canvas = targetCanvas || document.getElementById('cutix-preview-canvas');
  if (!canvas) return;
  const preset = ASPECT_PRESETS[ctxState.aspect] || ASPECT_PRESETS['9:16'];
  const w = widthOverride || preset.w;
  const h = heightOverride || preset.h;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  const scenes = ctxState.scenes;
  if (!scenes.length) {
    drawGradientBackdrop(ctx, w, h, 0, t);
    return;
  }

  let idx = scenes.findIndex((s) => t >= s.startSec && t < s.endSec);
  if (idx < 0) idx = t >= scenes[scenes.length - 1].endSec ? scenes.length - 1 : 0;
  const sc = scenes[idx];
  const dur = Math.max(0.2, sc.endSec - sc.startSec);
  const localT = Math.max(0, Math.min(dur, t - sc.startSec));
  const progress = localT / dur;

  const transDur = sc.transition === 'cut' ? 0 : Math.min(0.45, dur * 0.25);
  const prevSc = idx > 0 ? scenes[idx - 1] : null;
  if (prevSc && transDur > 0 && localT < transDur) {
    const tp = localT / transDur;
    if (sc.transition === 'slide-left') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, -w * tp, 1, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, w * (1 - tp), 1, 1);
    } else if (sc.transition === 'zoom') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, 1 + tp * 0.25, 1 - tp);
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, 1.15 - tp * 0.15, tp);
    } else {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, 1, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, 1, tp);
    }
  } else {
    drawSceneVisual(ctx, w, h, sc, t, progress);
  }

  // Readability vignette (top & bottom soft gradient)
  const botGrad = ctx.createLinearGradient(0, h * 0.55, 0, h);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.18);
  topGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, h * 0.18);

  // Optional Top Badge / Callout
  if (ctxState.showBadge && sc.badge && String(sc.badge).trim()) {
    const label = String(sc.badge).trim().toUpperCase().slice(0, 26);
    const fs = Math.round(Math.min(w, h) * 0.028);
    ctx.save();
    ctx.font = `800 ${fs}px "Plus Jakarta Sans", sans-serif`;
    const tw = ctx.measureText(label).width;
    const bx = Math.round(w * 0.055);
    const by = Math.round(h * 0.048);
    const pw = fs * 0.9;
    const ph = fs * 0.95;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = ctxState.highlightColor || '#FACC15';
    ctx.lineWidth = Math.max(2, fs * 0.1);
    drawRoundedRect(ctx, bx, by, tw + pw * 2, ph + fs * 0.75, fs * 0.45);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + pw, by + (ph + fs * 0.75) / 2);
    ctx.restore();
  }

  // Active Word Captions
  drawActiveWordCaptions(ctx, w, h, sc, t);

  // Subtle progress bar at very bottom
  const totalDur = Math.max(0.1, getTotalDuration());
  const pct = Math.max(0, Math.min(1, t / totalDur));
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, h - 6, w, 6);
  ctx.fillStyle = ctxState.highlightColor || '#FACC15';
  ctx.fillRect(0, h - 6, w * pct, 6);
}

// Keep HTMLVideoElement playback synced with timeline time
function syncVideoElements(t, playing) {
  if (!ctxState) return;
  const scenes = ctxState.scenes;
  let activeIdx = scenes.findIndex((s) => t >= s.startSec && t < s.endSec);
  if (activeIdx < 0) activeIdx = 0;
  const activeSc = scenes[activeIdx];
  const activeVis = resolveSceneVisual(activeSc);
  const activeUrl = activeVis?.type === 'video' ? activeVis.url : '';

  ctxState.videoCache.forEach((v, url) => {
    if (url === activeUrl) {
      v.muted = ctxState.muteVideoAudio;
      const localT = Math.max(0, t - (activeSc?.startSec || 0));
      const desired = v.duration > 0 ? localT % v.duration : localT;
      if (Math.abs((v.currentTime || 0) - desired) > 0.35) {
        try { v.currentTime = desired; } catch {}
      }
      if (playing && v.paused) v.play().catch(() => {});
      if (!playing && !v.paused) v.pause();
    } else if (!v.paused) {
      v.pause();
    }
  });
}

function stopPlayback() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  if (!ctxState) return;
  ctxState.playing = false;
  if (ctxState.audioEl) {
    try { ctxState.audioEl.pause(); } catch {}
  }
  stopBgm();
  syncVideoElements(ctxState.currentTime, false);
  updateTransportUi();
}

function startPlayback(fromStart = false) {
  if (!ctxState) return;
  const total = getTotalDuration();
  if (total <= 0) return;
  if (fromStart || ctxState.currentTime >= total - 0.05) {
    ctxState.currentTime = 0;
  }
  ctxState.playing = true;
  ctxState.lastTickMs = performance.now();

  if (ctxState.audioEl && ctxState.audioUrl) {
    ctxState.audioEl.volume = Math.max(0, Math.min(1, ctxState.voiceVolume));
    try { ctxState.audioEl.currentTime = Math.min(ctxState.currentTime, ctxState.audioEl.duration || ctxState.currentTime); } catch {}
    ctxState.audioEl.play().catch(() => {});
  }
  const ac = ensureAudioGraph();
  if (ac && ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005) {
    startBgm(ac, ac.destination, ctxState.bgmMood, ctxState.bgmVolume);
  }
  syncVideoElements(ctxState.currentTime, true);
  updateTransportUi();

  const loop = (now) => {
    if (!ctxState?.playing) return;
    const dt = Math.min(0.1, (now - ctxState.lastTickMs) / 1000);
    ctxState.lastTickMs = now;

    if (ctxState.audioEl && ctxState.audioUrl && !ctxState.audioEl.paused && !ctxState.audioEl.ended) {
      ctxState.currentTime = ctxState.audioEl.currentTime;
    } else {
      ctxState.currentTime += dt;
    }

    const endDur = getTotalDuration();
    if (ctxState.currentTime >= endDur) {
      ctxState.currentTime = endDur;
      renderCanvasFrame(ctxState.currentTime);
      updateTransportUi();
      stopPlayback();
      return;
    }
    syncVideoElements(ctxState.currentTime, true);
    renderCanvasFrame(ctxState.currentTime);
    updateTransportUi();
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

function updateTransportUi() {
  const playBtn = document.getElementById('cutix-btn-play');
  const timeLbl = document.getElementById('cutix-time-label');
  const scrubber = document.getElementById('cutix-scrubber');
  if (!ctxState) return;
  const total = Math.max(0.1, getTotalDuration());
  if (playBtn) {
    playBtn.innerHTML = ctxState.playing
      ? `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg><span>Pause</span>`
      : `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg><span>Play</span>`;
  }
  if (timeLbl) timeLbl.textContent = `${fmtTime(ctxState.currentTime)} / ${fmtTime(total)}`;
  if (scrubber) {
    scrubber.max = String(total.toFixed(2));
    scrubber.value = String(Math.min(total, ctxState.currentTime).toFixed(2));
  }
}

// ---------- EXPORT FULL VIDEO (Canvas + Voiceover + BGM -> WebM/MP4) ----------
async function exportEditedVideo() {
  if (!ctxState || ctxState.exporting) return;
  const total = getTotalDuration();
  if (total < 0.5) return showToast('Add at least one scene before exporting.', 'err');
  stopPlayback();

  const preset = ASPECT_PRESETS[ctxState.aspect] || ASPECT_PRESETS['9:16'];
  const expCanvas = document.createElement('canvas');
  expCanvas.width = preset.exportW;
  expCanvas.height = preset.exportH;

  if (typeof expCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    return showToast('Your browser does not support video export. Try Chrome or Edge.', 'err');
  }

  exportCancelled = false;
  ctxState.exporting = true;
  ctxState.exportProgress = 0;
  ctxState.exportLabel = 'Preparing video & audio tracks...';
  renderUi();

  let exportAudioCtx = null;
  let recorder = null;
  let expBgmTimer = null;
  try {
    const canvasStream = expCanvas.captureStream(30);
    const tracks = [...canvasStream.getVideoTracks()];

    const AC = window.AudioContext || window.webkitAudioContext;
    let voiceSrc = null;
    let expAudioEl = null;
    if (AC && (ctxState.audioUrl || (ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005))) {
      exportAudioCtx = new AC();
      await exportAudioCtx.resume().catch(() => {});
      const dest = exportAudioCtx.createMediaStreamDestination();

      if (ctxState.audioUrl) {
        expAudioEl = new Audio(ctxState.audioUrl);
        expAudioEl.crossOrigin = 'anonymous';
        expAudioEl.volume = Math.max(0, Math.min(1, ctxState.voiceVolume));
        await new Promise((r) => { expAudioEl.oncanplay = r; expAudioEl.onerror = r; setTimeout(r, 1500); });
        voiceSrc = exportAudioCtx.createMediaElementSource(expAudioEl);
        voiceSrc.connect(dest);
      }
      if (ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005) {
        startBgm(exportAudioCtx, dest, ctxState.bgmMood, ctxState.bgmVolume);
      }
      dest.stream.getAudioTracks().forEach((tr) => tracks.push(tr));
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const pickedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
    const isMp4 = pickedMime.startsWith('video/mp4');
    const combined = new MediaStream(tracks);
    const chunks = [];
    recorder = new MediaRecorder(combined, {
      ...(pickedMime ? { mimeType: pickedMime } : {}),
      videoBitsPerSecond: 4500000,
    });
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: pickedMime || 'video/webm' }));
    });

    // Seek videos back to 0 and start rendering
    ctxState.videoCache.forEach((v) => { try { v.currentTime = 0; } catch {} });
    renderCanvasFrame(0, expCanvas, preset.exportW, preset.exportH);
    recorder.start(250);
    if (expAudioEl) expAudioEl.play().catch(() => {});

    const startedMs = performance.now();
    await new Promise((resolve) => {
      const step = () => {
        if (exportCancelled || !ctxState) return resolve();
        const elapsed = expAudioEl && !expAudioEl.paused && !expAudioEl.ended
          ? expAudioEl.currentTime
          : (performance.now() - startedMs) / 1000;
        const t = Math.min(total, elapsed);
        syncVideoElements(t, true);
        renderCanvasFrame(t, expCanvas, preset.exportW, preset.exportH);
        const pct = Math.min(99, Math.round((t / total) * 100));
        ctxState.exportProgress = pct;
        ctxState.exportLabel = `Rendering ${preset.exportW}×${preset.exportH} · ${fmtTime(t)} / ${fmtTime(total)}`;
        const bar = document.getElementById('cutix-export-bar');
        const txt = document.getElementById('cutix-export-txt');
        if (bar) bar.style.width = `${pct}%`;
        if (txt) txt.textContent = ctxState.exportLabel;

        if (elapsed >= total) return resolve();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    stopBgm();
    if (expAudioEl) { try { expAudioEl.pause(); } catch {} }
    syncVideoElements(0, false);
    if (recorder.state !== 'inactive') recorder.stop();
    const blob = await donePromise;

    if (!exportCancelled && blob && blob.size > 0) {
      if (ctxState.lastExportUrl) URL.revokeObjectURL(ctxState.lastExportUrl);
      const ext = isMp4 ? 'mp4' : 'webm';
      const safeTitle = String(ctxState.projectTitle || 'klorix-cutix-video').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'klorix-cutix-video';
      ctxState.lastExportName = `${safeTitle}-${ctxState.aspect.replace(':', 'x')}.${ext}`;
      ctxState.lastExportUrl = URL.createObjectURL(blob);
      downloadBlob(blob, ctxState.lastExportName);
      showToast(`Export complete! Downloaded ${ctxState.lastExportName} (${(blob.size / (1024 * 1024)).toFixed(1)} MB)`, 'ok');
    } else if (exportCancelled) {
      showToast('Export cancelled.', 'info');
    }
  } catch (err) {
    stopBgm();
    showToast(`Export failed: ${err?.message || err}`, 'err');
  } finally {
    if (expBgmTimer) clearInterval(expBgmTimer);
    try { await exportAudioCtx?.close(); } catch {}
    if (ctxState) {
      ctxState.exporting = false;
      ctxState.exportProgress = 100;
      ctxState.exportLabel = '';
      renderUi();
    }
  }
}

function exportSrt() {
  if (!ctxState?.scenes?.length) return;
  const lines = ctxState.scenes.map((sc, i) => `${i + 1}\n${fmtSrtTime(sc.startSec)} --> ${fmtSrtTime(sc.endSec)}\n${String(sc.text || '').trim()}\n`);
  downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), 'klorix-cutix-captions.srt');
  showToast('Downloaded .SRT caption file.', 'ok');
}

// ---------- TOAST ----------
let toastTimer = null;
function showToast(msg, tone = 'info') {
  if (!ctxState) return;
  ctxState.toast = String(msg || '');
  ctxState.toastTone = tone;
  if (toastTimer) clearTimeout(toastTimer);
  const el = document.getElementById('cutix-toast');
  if (el) {
    el.textContent = ctxState.toast;
    el.className = `cutix-toast show ${tone}`;
  }
  toastTimer = setTimeout(() => {
    if (ctxState) ctxState.toast = '';
    const t = document.getElementById('cutix-toast');
    if (t) t.className = 'cutix-toast';
  }, 4200);
}

// ---------- VOICE DICTATION (Speech-to-Text Brief + Mic Record Transcribe) ----------
function stopDictation() {
  if (recognition) {
    try { recognition.onend = null; recognition.stop(); } catch {}
    recognition = null;
  }
  if (ctxState) {
    ctxState.voiceDictating = false;
    ctxState.voiceInterim = '';
    updateVoiceButtonUi();
  }
}

function toggleDictation() {
  if (!ctxState) return;
  if (ctxState.voiceDictating) {
    stopDictation();
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast('Live browser dictation unavailable here. Use "Record Audio Note" or Chrome/Edge.', 'err');
    return;
  }
  const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
  recognition = new SR();
  recognition.lang = langObj.speechLang;
  recognition.continuous = true;
  recognition.interimResults = true;

  ctxState.voiceDictating = true;
  ctxState.voiceInterim = '';
  updateVoiceButtonUi();
  showToast(`Listening in ${langObj.label}... Speak your video editing instructions!`, 'ok');

  recognition.onresult = (ev) => {
    if (!ctxState) return;
    let interim = '';
    let finalText = '';
    for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
      const tr = ev.results[i][0]?.transcript || '';
      if (ev.results[i].isFinal) finalText += tr + ' ';
      else interim += tr;
    }
    if (finalText.trim()) {
      const cur = ctxState.briefText.trim();
      ctxState.briefText = cur ? `${cur} ${finalText.trim()}` : finalText.trim();
      const ta = document.getElementById('cutix-brief-text');
      if (ta) ta.value = ctxState.briefText;
    }
    ctxState.voiceInterim = interim.trim();
    const prev = document.getElementById('cutix-voice-interim');
    if (prev) prev.textContent = ctxState.voiceInterim ? `Hearing: "${ctxState.voiceInterim}"` : '';
  };
  recognition.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      showToast('Microphone permission denied. Please allow mic access in browser settings.', 'err');
    } else if (ev.error !== 'aborted') {
      showToast(`Mic error: ${ev.error}`, 'err');
    }
    stopDictation();
  };
  recognition.onend = () => {
    if (ctxState?.voiceDictating) {
      try { recognition.start(); } catch { stopDictation(); }
    }
  };
  try {
    recognition.start();
  } catch (err) {
    stopDictation();
    showToast(`Could not start mic: ${err?.message || err}`, 'err');
  }
}

async function toggleMicRecordTranscribe() {
  if (!ctxState) return;
  if (ctxState.micRecording) {
    try { micRecorder?.stop(); } catch {}
    return;
  }
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first to transcribe voice notes.', 'err');
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micChunks = [];
    const mime = MediaRecorder.isTypeSupported?.('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    micRecorder = new MediaRecorder(micStream, { mimeType: mime });
    micRecorder.ondataavailable = (ev) => { if (ev.data?.size > 0) micChunks.push(ev.data); };
    micRecorder.onstop = async () => {
      micStream?.getTracks().forEach((t) => t.stop());
      micStream = null;
      const blob = new Blob(micChunks, { type: mime });
      ctxState.micRecording = false;
      updateVoiceButtonUi();
      if (blob.size < 400) return;
      await runBusy('Transcribing your voice instructions with Gemini...', async () => {
        const b64 = await fileToBase64(blob);
        const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
        const { text } = await callGeminiText([
          { inlineData: { mimeType: blob.type || 'audio/webm', data: b64 } },
          { text: `Transcribe this spoken video-editing instruction clearly in ${langObj.label}. Return only the exact clean transcription text with punctuation, no extra commentary.` },
        ]);
        const cur = ctxState.briefText.trim();
        ctxState.briefText = cur ? `${cur} ${text.trim()}` : text.trim();
        showToast('Voice instructions added to your brief!', 'ok');
      });
    };
    ctxState.micRecording = true;
    updateVoiceButtonUi();
    micRecorder.start();
    showToast('Recording voice note... Click again when done.', 'ok');
  } catch (err) {
    ctxState.micRecording = false;
    updateVoiceButtonUi();
    showToast(`Microphone error: ${err?.message || err}`, 'err');
  }
}

function updateVoiceButtonUi() {
  const b1 = document.getElementById('cutix-btn-dictate');
  const b2 = document.getElementById('cutix-btn-rec-note');
  if (b1) {
    b1.className = `cutix-voice-btn ${ctxState?.voiceDictating ? 'active' : ''}`;
    b1.innerHTML = ctxState?.voiceDictating
      ? `<span class="cutix-dot"></span><span>Stop Listening</span>`
      : `<span>🎙️ Speak Your Brief</span>`;
  }
  if (b2) {
    b2.className = `cutix-voice-note-btn ${ctxState?.micRecording ? 'active' : ''}`;
    b2.innerHTML = ctxState?.micRecording
      ? `<span class="cutix-dot"></span><span>Stop &amp; Transcribe</span>`
      : `<span>● Voice Note (AI)</span>`;
  }
}

// ---------- BUSY WRAPPER ----------
async function runBusy(label, fn) {
  if (!ctxState) return;
  ctxState.busy = true;
  ctxState.busyLabel = label;
  renderUi();
  try {
    await fn();
  } catch (err) {
    showToast(String(err?.message || err || 'Action failed.'), 'err');
  } finally {
    if (ctxState) {
      ctxState.busy = false;
      ctxState.busyLabel = '';
      renderUi();
      recomputeTimings(ctxState.audioDuration || 0);
      renderCanvasFrame(ctxState.currentTime || 0);
    }
  }
}

// ---------- MEDIA UPLOAD HANDLER ----------
async function handleFilesUpload(fileList) {
  if (!ctxState || !fileList?.length) return;
  const files = Array.from(fileList);
  let addedVisual = 0;
  let addedAudio = 0;

  for (const file of files) {
    const type = String(file.type || '');
    const name = String(file.name || 'media');
    const url = URL.createObjectURL(file);
    const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(name)) {
      const meta = await new Promise((resolve) => {
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.muted = true;
        v.onloadedmetadata = () => resolve({ duration: v.duration || 0, width: v.videoWidth || 0, height: v.videoHeight || 0 });
        v.onerror = () => resolve({ duration: 0, width: 0, height: 0 });
        v.src = url;
      });
      ctxState.media.push({ id, kind: 'video', name, url, file, ...meta });
      addedVisual += 1;
    } else if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name)) {
      const meta = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0, duration: 0 });
        img.onerror = () => resolve({ width: 0, height: 0, duration: 0 });
        img.src = url;
      });
      ctxState.media.push({ id, kind: 'image', name, url, file, ...meta });
      addedVisual += 1;
    } else if (type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/i.test(name)) {
      const dur = await new Promise((resolve) => {
        const a = new Audio();
        a.preload = 'metadata';
        a.onloadedmetadata = () => resolve(a.duration || 0);
        a.onerror = () => resolve(0);
        a.src = url;
      });
      ctxState.media.push({ id, kind: 'audio', name, url, file, duration: dur, width: 0, height: 0 });
      setProjectAudio(url, file, dur, 'upload');
      addedAudio += 1;
    }
  }

  // If user still has default starter scenes and uploaded visuals, auto-attach them immediately!
  if (addedVisual > 0 && ctxState.scenes.every((s) => s.id.startsWith('sc_init_'))) {
    const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
    ctxState.scenes = visuals.map((m, i) => ({
      id: `sc_${Date.now()}_${i}`,
      text: ctxState.scenes[i]?.text || (i === 0 ? ctxState.projectTitle : ''),
      startSec: i * 4,
      endSec: (i + 1) * 4,
      mediaId: m.id,
      onlineUrl: '',
      onlineLabel: '',
      searchQuery: '',
      motion: i % 2 === 0 ? 'zoom-in' : 'pan-right',
      transition: 'fade',
      badge: i === 0 ? 'PREVIEW' : '',
      paletteIdx: i % GRADIENT_PALETTES.length,
      words: [],
    }));
    recomputeTimings(ctxState.audioDuration || 0);
  }

  const parts = [];
  if (addedVisual) parts.push(`${addedVisual} visual${addedVisual > 1 ? 's' : ''}`);
  if (addedAudio) parts.push(`${addedAudio} audio track`);
  showToast(parts.length ? `Added ${parts.join(' & ')} to your project!` : 'No supported media files found.', parts.length ? 'ok' : 'err');
  renderUi();
  renderCanvasFrame(ctxState.currentTime || 0);
}

function setProjectAudio(url, blob, duration, source) {
  if (!ctxState) return;
  if (ctxState.audioUrl && ctxState.audioSource === 'tts' && ctxState.audioUrl !== url) {
    try { URL.revokeObjectURL(ctxState.audioUrl); } catch {}
  }
  ctxState.audioUrl = url;
  ctxState.audioBlob = blob;
  ctxState.audioDuration = Number(duration || 0);
  ctxState.audioSource = source;
  if (!ctxState.audioEl) ctxState.audioEl = new Audio();
  ctxState.audioEl.src = url;
  ctxState.audioEl.preload = 'auto';
  ctxState.audioEl.onloadedmetadata = () => {
    if (ctxState && ctxState.audioEl.duration > 0) {
      ctxState.audioDuration = ctxState.audioEl.duration;
      recomputeTimings(ctxState.audioDuration);
      renderCanvasFrame(ctxState.currentTime || 0);
      updateTransportUi();
    }
  };
  ctxState.audioSourceNode = null;
  recomputeTimings(ctxState.audioDuration || 0);
}

// ---------- AI EDIT PLANNER, AUDIO TRANSCRIBER & TTS ----------
async function handleAiGeneratePlan() {
  if (!ctxState) return;
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first.', 'err');
  }
  const brief = ctxState.briefText.trim();
  if (!brief && !ctxState.media.length) {
    return showToast('Speak or type your video brief (or upload clips) first.', 'err');
  }

  await runBusy('Planning scenes, voiceover script & captions with Gemini AI...', async () => {
    const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
    const preset = ASPECT_PRESETS[ctxState.aspect] || ASPECT_PRESETS['9:16'];
    const styleObj = EDIT_STYLES.find((s) => s.id === ctxState.editStyle) || EDIT_STYLES[0];
    const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
    const mediaManifest = visuals.length
      ? visuals.map((m, i) => `index ${i}: ${m.kind.toUpperCase()} "${m.name}"${m.duration ? ` (${m.duration.toFixed(1)}s)` : ''}`).join('\n')
      : 'No uploaded videos or images yet — use relevant online stock image search queries.';

    const targetScenes = Math.max(3, Math.min(14, Math.round(ctxState.targetDuration / 4.2)));
    const prompt = `You are KLORIX Cutix, an expert social-media video director & editor.
Build a complete, high-retention video editing blueprint in strict JSON format.

SETTINGS:
- Output Shape: ${preset.label} (${preset.sub})
- Language for voiceoverScript & scene captions: ${langObj.label}
- Video Purpose: ${ctxState.purpose}
- Editing Style: ${styleObj.label} — ${styleObj.desc}
- Target Total Duration: ~${ctxState.targetDuration} seconds (~${targetScenes} crisp scenes)
- User Uploaded Visual Assets:
${mediaManifest}
- Allow Online Stock Images when asset missing: ${ctxState.autoOnlineVisuals ? 'YES' : 'NO'}

USER CREATIVE BRIEF:
"""
${brief || `Create an engaging ${ctxState.purpose} video showcasing the uploaded assets clearly with a strong hook and call to action.`}
"""

RETURN STRICT JSON WITH THIS EXACT SCHEMA:
{
  "title": "Short punchy project title",
  "voiceoverScript": "Full natural spoken script in ${langObj.label}, matching total scene texts word-for-word.",
  "scenes": [
    {
      "text": "Spoken sentence / caption for this scene in ${langObj.label} (5–14 crisp words)",
      "durationSec": 4.0,
      "mediaIndex": 0,
      "searchQuery": "clean English 2-4 word visual photo query for Wikimedia Commons if online image needed",
      "motion": "zoom-in",
      "transition": "fade",
      "badge": "SHORT HOOK"
    }
  ]
}

Rules:
- Use valid mediaIndex (0 to ${Math.max(0, visuals.length - 1)}) when user uploaded visuals exist; spread uploaded clips naturally across scenes. Set mediaIndex to -1 only when requesting an online stock image for a scene with no matching upload.
- "motion" must be one of: zoom-in, zoom-out, pan-left, pan-right, static.
- "transition" must be one of: fade, slide-left, zoom, cut.
- "badge" is optional short 1–3 word English/Bangla overlay (or empty string "").
- "searchQuery" must ALWAYS be in English for accurate stock image lookup.`;

    const { text } = await callGeminiText([{ text: prompt }], true);
    const parsed = parseJsonSafe(text);
    const rawScenes = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
    if (!rawScenes.length) throw new Error('AI did not return valid scenes. Please try again.');

    ctxState.projectTitle = String(parsed.title || ctxState.projectTitle).slice(0, 80);
    const nextScenes = rawScenes.slice(0, 18).map((rs, i) => {
      const mIdx = Number.isInteger(rs.mediaIndex) ? rs.mediaIndex : -1;
      const picked = mIdx >= 0 && mIdx < visuals.length ? visuals[mIdx] : null;
      const dur = Math.max(1.8, Math.min(12, Number(rs.durationSec) || 4));
      return {
        id: `sc_${Date.now()}_${i}`,
        text: String(rs.text || '').trim(),
        startSec: 0,
        endSec: dur,
        mediaId: picked ? picked.id : '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: String(rs.searchQuery || '').trim(),
        motion: MOTIONS.some((m) => m.id === rs.motion) ? rs.motion : (i % 2 === 0 ? 'zoom-in' : 'pan-right'),
        transition: TRANSITIONS.some((t) => t.id === rs.transition) ? rs.transition : 'fade',
        badge: String(rs.badge || '').trim().slice(0, 24),
        paletteIdx: i % GRADIENT_PALETTES.length,
        words: [],
      };
    });

    ctxState.scenes = nextScenes;
    ctxState.voiceoverScript = String(parsed.voiceoverScript || nextScenes.map((s) => s.text).join(' ')).trim();
    ctxState.selectedSceneIdx = 0;
    ctxState.currentTime = 0;
    recomputeTimings(ctxState.audioDuration || 0);

    // Auto-fetch online stock images for scenes missing local uploads
    if (ctxState.autoOnlineVisuals) {
      const missing = nextScenes.filter((s) => !s.mediaId && s.searchQuery);
      await Promise.all(
        missing.slice(0, 8).map(async (sc) => {
          try {
            const imgs = await fetchOnlineStockImages(sc.searchQuery, 4);
            if (imgs[0]?.url) {
              sc.onlineUrl = imgs[0].url;
              sc.onlineLabel = imgs[0].title;
              getCachedImage(imgs[0].url);
            }
          } catch {}
        }),
      );
    }

    ctxState.activeTab = 'script';
    showToast(`AI built ${nextScenes.length} scenes & script! Now generate voiceover or tweak captions.`, 'ok');
  });
}

async function handleGenerateVoiceover() {
  if (!ctxState) return;
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first.', 'err');
  }
  const script = String(ctxState.voiceoverScript || ctxState.scenes.map((s) => s.text).join(' ')).trim();
  if (!script) return showToast('Write or generate a voiceover script first.', 'err');

  await runBusy('Generating studio AI voiceover & syncing word highlights...', async () => {
    const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
    const styleObj = VOICE_STYLES.find((s) => s.id === ctxState.voiceStyle) || VOICE_STYLES[0];
    const stylePrompt = `Language accent: ${langObj.label}. ${styleObj.prompt}`;
    const { blob, modelUsed } = await callGeminiTts(script, ctxState.voiceName, stylePrompt);
    const url = URL.createObjectURL(blob);
    const dur = await new Promise((resolve) => {
      const a = new Audio(url);
      a.onloadedmetadata = () => resolve(a.duration || 0);
      a.onerror = () => resolve(0);
    });
    setProjectAudio(url, blob, dur, 'tts');
    ctxState.currentTime = 0;
    showToast(`Voiceover ready (${fmtTime(dur)}) via ${modelUsed.replace('models/', '')}! Captions synced word-by-word.`, 'ok');
  });
}

async function handleTranscribeUploadedAudio() {
  if (!ctxState) return;
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first.', 'err');
  }
  const audioFile = ctxState.audioBlob || ctxState.media.find((m) => m.kind === 'audio')?.file;
  if (!audioFile) return showToast('Upload an audio/voiceover file first.', 'err');

  await runBusy('Transcribing your uploaded audio into word-synced scenes...', async () => {
    const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
    const b64 = await fileToBase64(audioFile);
    const mime = audioFile.type || 'audio/mp3';
    const prompt = `Listen to this audio track carefully and transcribe it in ${langObj.label}, split into crisp natural subtitle scenes (each 4–12 words). Return strict JSON:
{ "voiceoverScript": "full transcript", "scenes": [{ "text": "scene caption", "searchQuery": "English 2-4 word visual query" }] }`;
    const { text } = await callGeminiText([
      { inlineData: { mimeType: mime, data: b64 } },
      { text: prompt },
    ], true);
    const parsed = parseJsonSafe(text);
    const arr = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
    if (!arr.length) throw new Error('Could not segment audio transcript.');

    const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
    ctxState.voiceoverScript = String(parsed.voiceoverScript || arr.map((x) => x.text).join(' ')).trim();
    ctxState.scenes = arr.map((rs, i) => ({
      id: `sc_tr_${Date.now()}_${i}`,
      text: String(rs.text || '').trim(),
      startSec: 0,
      endSec: 4,
      mediaId: visuals.length ? visuals[i % visuals.length].id : '',
      onlineUrl: '',
      onlineLabel: '',
      searchQuery: String(rs.searchQuery || '').trim(),
      motion: i % 2 === 0 ? 'zoom-in' : 'pan-left',
      transition: 'fade',
      badge: '',
      paletteIdx: i % GRADIENT_PALETTES.length,
      words: [],
    }));
    recomputeTimings(ctxState.audioDuration || 0);
    ctxState.activeTab = 'script';
    showToast(`Created ${ctxState.scenes.length} synced caption scenes from your audio!`, 'ok');
  });
}

// One-click pipeline: Plan + Auto Voiceover + Ready to Preview/Export
async function handleAutoBuildFullVideo() {
  if (!ctxState) return;
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first.', 'err');
  }
  await handleAiGeneratePlan();
  if (!ctxState.audioUrl && ctxState.voiceoverScript.trim()) {
    await handleGenerateVoiceover();
  }
}

async function handleOnlineSearch(query, forSceneIdx = null) {
  if (!ctxState) return;
  const q = String(query || '').trim();
  if (!q) return;
  ctxState.onlineQuery = q;
  ctxState.onlinePickSceneIdx = forSceneIdx;
  ctxState.onlineLoading = true;
  ctxState.activeTab = 'media';
  renderUi();
  try {
    ctxState.onlineResults = await fetchOnlineStockImages(q, 12);
    if (!ctxState.onlineResults.length) showToast('No free stock images found for that keyword. Try English words.', 'info');
  } catch (err) {
    showToast(`Stock search error: ${err?.message || err}`, 'err');
  } finally {
    if (ctxState) {
      ctxState.onlineLoading = false;
      renderUi();
    }
  }
}

// ---------- STYLES ----------
function ensureCutixStyles() {
  if (document.getElementById('klorix-cutix-styles')) return;
  const style = document.createElement('style');
  style.id = 'klorix-cutix-styles';
  style.textContent = `
body.klorix-cutix-fullscreen { overflow: hidden !important; }
body.klorix-cutix-fullscreen footer,
body.klorix-cutix-fullscreen #floating-whatsapp-btn,
body.klorix-cutix-fullscreen #site-footer,
body.klorix-cutix-fullscreen #whatsapp-float-btn,
body.klorix-cutix-fullscreen .whatsapp-float { display: none !important; }

.cutix-shell {
  position: fixed;
  top: 64px; left: 0; right: 0; bottom: 0;
  height: calc(100dvh - 64px);
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: #f1f5f9;
  color: #0f172a;
  overflow: hidden;
  font-family: "Plus Jakarta Sans", "Hind Siliguri", sans-serif;
}
html.dark .cutix-shell { background: #070d1b; color: #e2e8f0; }
@media (min-width: 640px) { .cutix-shell { top: 72px; height: calc(100dvh - 72px); } }

.cutix-topbar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 14px; flex: none;
  background: #ffffff;
  border-bottom: 2px solid #e2e8f0;
  flex-wrap: wrap;
}
html.dark .cutix-topbar { background: #0c1529; border-bottom-color: #1e293b; }

.cutix-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
.cutix-back {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 10px; border-radius: 8px;
  border: 1.5px solid #cbd5e1; background: #f8fafc; color: #0f172a;
  font-size: 12px; font-weight: 700; text-decoration: none; white-space: nowrap;
}
html.dark .cutix-back { background: #16213a; border-color: #334155; color: #e2e8f0; }
.cutix-back:hover { border-color: #7c3aed; color: #7c3aed; }

.cutix-title-badge {
  display: flex; align-items: center; gap: 8px;
  font-family: "Space Grotesk", "Plus Jakarta Sans", sans-serif;
  font-weight: 800; font-size: 15px; letter-spacing: -0.02em;
}
.cutix-pill-free {
  font-family: ui-monospace, monospace; font-size: 10px; font-weight: 800;
  padding: 2px 7px; border-radius: 6px; background: #10b981; color: #fff;
}
.cutix-api-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 9px; font-size: 12px; font-weight: 700; cursor: pointer;
  border: 1.5px solid #7c3aed; background: rgba(124,58,237,0.08); color: #6d28d9;
}
html.dark .cutix-api-toggle { background: rgba(139,92,246,0.16); color: #c4b5fd; border-color: #8b5cf6; }
.cutix-api-toggle.connected { border-color: #10b981; background: rgba(16,185,129,0.12); color: #047857; }
html.dark .cutix-api-toggle.connected { color: #6ee7b7; border-color: #34d399; }

.cutix-api-drawer {
  padding: 10px 14px; flex: none;
  background: linear-gradient(90deg, #f5f3ff, #ecfeff);
  border-bottom: 2px solid #c4b5fd;
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
}
html.dark .cutix-api-drawer { background: linear-gradient(90deg, #17122e, #0c1f35); border-bottom-color: #5b21b6; }
.cutix-api-drawer input {
  flex: 1; min-width: 220px; padding: 7px 11px; border-radius: 8px;
  border: 1.5px solid #a78bfa; background: #fff; color: #0f172a; font-size: 12.5px;
}
html.dark .cutix-api-drawer input { background: #091224; color: #f8fafc; border-color: #6d28d9; }

.cutix-main {
  flex: 1; min-height: 0;
  display: grid; grid-template-columns: 380px minmax(0, 1fr);
  overflow: hidden;
}
@media (max-width: 980px) {
  .cutix-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 72px); overflow: auto; }
  body.klorix-cutix-fullscreen { overflow: auto !important; }
  .cutix-main { grid-template-columns: 1fr; overflow: visible; }
}

.cutix-sidebar {
  display: flex; flex-direction: column; min-height: 0;
  background: #ffffff; border-right: 2px solid #e2e8f0;
}
html.dark .cutix-sidebar { background: #0b1326; border-right-color: #1e293b; }

.cutix-tabs {
  display: grid; grid-template-columns: repeat(4, 1fr);
  border-bottom: 2px solid #e2e8f0; flex: none;
}
html.dark .cutix-tabs { border-bottom-color: #1e293b; }
.cutix-tab {
  padding: 10px 4px; font-size: 11px; font-weight: 800; cursor: pointer;
  background: transparent; border: none; border-bottom: 3px solid transparent;
  color: #64748b; transition: all 0.15s;
}
.cutix-tab:hover { color: #7c3aed; }
.cutix-tab.active { color: #7c3aed; border-bottom-color: #7c3aed; background: rgba(124,58,237,0.06); }
html.dark .cutix-tab.active { color: #c4b5fd; border-bottom-color: #8b5cf6; background: rgba(139,92,246,0.12); }

.cutix-panel {
  flex: 1; min-height: 0; overflow-y: auto; padding: 14px;
  display: flex; flex-direction: column; gap: 12px;
}

.cutix-lbl { display: block; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; margin-bottom: 5px; }
html.dark .cutix-lbl { color: #94a3b8; }

.cutix-input, .cutix-select, .cutix-textarea {
  width: 100%; padding: 8px 10px; border-radius: 9px;
  border: 1.5px solid #cbd5e1; background: #f8fafc; color: #0f172a;
  font-size: 12.5px; font-family: inherit; outline: none;
}
html.dark .cutix-input, html.dark .cutix-select, html.dark .cutix-textarea {
  background: #0f1b33; border-color: #334155; color: #f1f5f9;
}
.cutix-input:focus, .cutix-select:focus, .cutix-textarea:focus { border-color: #7c3aed; }

.cutix-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }

.cutix-shape-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cutix-shape-btn {
  padding: 7px 4px; border-radius: 9px; border: 1.5px solid #cbd5e1;
  background: #f8fafc; color: #334155; cursor: pointer; text-align: center;
  font-size: 11px; font-weight: 800; transition: all 0.15s;
}
html.dark .cutix-shape-btn { background: #0f1b33; border-color: #334155; color: #cbd5e1; }
.cutix-shape-btn.active { border-color: #7c3aed; background: #7c3aed; color: #fff; }

.cutix-voice-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-bottom: 6px; }
.cutix-voice-btn, .cutix-voice-note-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 8px 10px; border-radius: 9px; font-size: 11.5px; font-weight: 800; cursor: pointer;
  border: 1.5px solid #0ea5e9; background: rgba(14,165,233,0.1); color: #0369a1;
}
.cutix-voice-note-btn { border-color: #8b5cf6; background: rgba(139,92,246,0.1); color: #6d28d9; }
html.dark .cutix-voice-btn { color: #38bdf8; }
html.dark .cutix-voice-note-btn { color: #c4b5fd; }
.cutix-voice-btn.active, .cutix-voice-note-btn.active {
  background: #dc2626 !important; border-color: #dc2626 !important; color: #fff !important;
  animation: cutixPulse 1.2s infinite;
}
.cutix-dot { width: 8px; height: 8px; border-radius: 50%; background: #fff; display: inline-block; }
@keyframes cutixPulse { 0%,100%{opacity:1} 50%{opacity:0.72} }

.cutix-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 9px 13px; border-radius: 10px; font-size: 12.5px; font-weight: 800;
  border: none; cursor: pointer; transition: transform 0.1s, opacity 0.15s;
}
.cutix-btn:active { transform: scale(0.98); }
.cutix-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.cutix-btn-primary { background: linear-gradient(135deg, #7c3aed, #0284c7); color: #fff; box-shadow: 0 6px 16px -6px rgba(124,58,237,0.55); }
.cutix-btn-violet { background: #7c3aed; color: #fff; }
.cutix-btn-emerald { background: #059669; color: #fff; }
.cutix-btn-cyan { background: #0284c7; color: #fff; }
.cutix-btn-ghost { background: #f1f5f9; color: #0f172a; border: 1.5px solid #cbd5e1; }
html.dark .cutix-btn-ghost { background: #16213a; color: #e2e8f0; border-color: #334155; }
.cutix-btn-danger { background: #dc2626; color: #fff; }

.cutix-stage {
  display: flex; flex-direction: column; min-height: 0; overflow: hidden;
  background: radial-gradient(circle at top, #e2e8f0, #cbd5e1);
}
html.dark .cutix-stage { background: radial-gradient(circle at top, #101b36, #050914); }

.cutix-canvas-wrap {
  flex: 1; min-height: 220px; padding: 14px;
  display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden;
}
#cutix-preview-canvas {
  max-width: 100%; max-height: 100%;
  border-radius: 14px; background: #020617;
  box-shadow: 0 18px 46px rgba(2,6,23,0.45), 0 0 0 2px rgba(124,58,237,0.45);
}

.cutix-transport {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 9px 14px; background: #ffffff; border-top: 2px solid #e2e8f0; flex: none;
}
html.dark .cutix-transport { background: #0c1529; border-top-color: #1e293b; }
#cutix-scrubber { flex: 1; min-width: 120px; accent-color: #7c3aed; }

.cutix-timeline {
  height: 142px; flex: none; background: #f8fafc;
  border-top: 2px solid #cbd5e1; padding: 8px 12px;
  display: flex; flex-direction: column; gap: 6px;
}
html.dark .cutix-timeline { background: #091122; border-top-color: #1e293b; }
.cutix-tl-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cutix-tl-strip {
  flex: 1; min-height: 0; display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; align-items: stretch;
}
.cutix-scene-card {
  width: 168px; flex: none; border-radius: 11px; padding: 7px;
  border: 2px solid #cbd5e1; background: #ffffff; cursor: pointer;
  display: flex; flex-direction: column; justify-content: space-between; gap: 4px;
  position: relative;
}
html.dark .cutix-scene-card { background: #101b33; border-color: #334155; }
.cutix-scene-card.selected { border-color: #7c3aed; box-shadow: 0 0 0 2px rgba(124,58,237,0.28); }
.cutix-scene-thumb {
  height: 44px; border-radius: 7px; overflow: hidden;
  background: linear-gradient(135deg, #1e1b4b, #0e7490);
  display: flex; align-items: center; justify-content: center;
  font-size: 10px; font-weight: 800; color: #fff;
}
.cutix-scene-thumb img, .cutix-scene-thumb video { width: 100%; height: 100%; object-fit: cover; }

.cutix-dropzone {
  border: 2px dashed #8b5cf6; border-radius: 12px; padding: 16px 12px; text-align: center;
  background: rgba(124,58,237,0.05); cursor: pointer; transition: background 0.15s;
}
.cutix-dropzone:hover { background: rgba(124,58,237,0.11); }

.cutix-media-item {
  display: flex; align-items: center; gap: 8px; padding: 7px;
  border-radius: 10px; border: 1.5px solid #cbd5e1; background: #f8fafc;
}
html.dark .cutix-media-item { background: #0f1b33; border-color: #334155; }
.cutix-media-thumb { width: 46px; height: 46px; border-radius: 7px; overflow: hidden; flex: none; background: #0f172a; display:flex; align-items:center; justify-content:center; color:#38bdf8; font-weight:800; font-size:10px; }
.cutix-media-thumb img, .cutix-media-thumb video { width: 100%; height: 100%; object-fit: cover; }

.cutix-stock-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.cutix-stock-card {
  border: 1.5px solid #cbd5e1; border-radius: 9px; overflow: hidden; cursor: pointer;
  background: #f8fafc; transition: border-color 0.15s;
}
html.dark .cutix-stock-card { background: #0f1b33; border-color: #334155; }
.cutix-stock-card:hover { border-color: #7c3aed; }
.cutix-stock-card img { width: 100%; height: 76px; object-fit: cover; display: block; }

.cutix-busy-overlay {
  position: absolute; inset: 0; z-index: 40;
  background: rgba(6, 12, 26, 0.78); backdrop-filter: blur(4px);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  color: #fff; text-align: center; padding: 20px;
}
.cutix-spinner {
  width: 38px; height: 38px; border-radius: 50%;
  border: 4px solid rgba(255,255,255,0.2); border-top-color: #38bdf8;
  animation: cutixSpin 0.8s linear infinite;
}
@keyframes cutixSpin { to { transform: rotate(360deg); } }

.cutix-toast {
  position: fixed; bottom: 20px; right: 20px; z-index: 99;
  padding: 10px 15px; border-radius: 11px; font-size: 12.5px; font-weight: 700;
  background: #0f172a; color: #fff; box-shadow: 0 12px 30px rgba(0,0,0,0.35);
  opacity: 0; transform: translateY(12px); pointer-events: none; transition: all 0.2s;
  max-width: min(380px, calc(100vw - 32px));
}
.cutix-toast.show { opacity: 1; transform: translateY(0); }
.cutix-toast.ok { background: #047857; }
.cutix-toast.err { background: #b91c1c; }
.cutix-toast.info { background: #1e293b; }
`;
  document.head.appendChild(style);
}

// ---------- UI RENDERERS ----------
function renderLeftPanelHtml() {
  const s = ctxState;
  if (s.activeTab === 'brief') {
    return `
      <div>
        <span class="cutix-lbl">Video Shape (Aspect Ratio)</span>
        <div class="cutix-shape-grid">
          ${Object.entries(ASPECT_PRESETS)
            .map(
              ([k, v]) => `
            <button type="button" data-cutix-aspect="${k}" class="cutix-shape-btn ${s.aspect === k ? 'active' : ''}">
              <div>${k}</div>
              <div style="font-size:9px;opacity:0.8;font-weight:600">${k === '9:16' ? 'Vertical' : k === '16:9' ? 'Horizontal' : k === '1:1' ? 'Square' : 'Portrait'}</div>
            </button>`,
            )
            .join('')}
        </div>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-lang">Language</label>
          <select id="cutix-lang" class="cutix-select">
            ${LANGUAGES.map((l) => `<option value="${l.code}" ${s.language === l.code ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-dur">Target Length</label>
          <select id="cutix-dur" class="cutix-select">
            ${[15, 30, 45, 60, 90].map((d) => `<option value="${d}" ${s.targetDuration === d ? 'selected' : ''}>~${d} seconds</option>`).join('')}
          </select>
        </div>
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-purpose">Video Purpose</label>
        <select id="cutix-purpose" class="cutix-select">
          ${PURPOSES.map((p) => `<option value="${esc(p)}" ${s.purpose === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
        </select>
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-style">Editing Style</label>
        <select id="cutix-style" class="cutix-select">
          ${EDIT_STYLES.map((st) => `<option value="${st.id}" ${s.editStyle === st.id ? 'selected' : ''}>${esc(st.label)} — ${esc(st.desc)}</option>`).join('')}
        </select>
      </div>

      <div>
        <span class="cutix-lbl">Tell Cutix How to Edit (Speak or Type)</span>
        <div class="cutix-voice-bar">
          <button type="button" id="cutix-btn-dictate" class="cutix-voice-btn ${s.voiceDictating ? 'active' : ''}">
            ${s.voiceDictating ? '<span class="cutix-dot"></span><span>Stop Listening</span>' : '<span>🎙️ Speak Your Brief</span>'}
          </button>
          <button type="button" id="cutix-btn-rec-note" class="cutix-voice-note-btn ${s.micRecording ? 'active' : ''}">
            ${s.micRecording ? '<span class="cutix-dot"></span><span>Stop &amp; Transcribe</span>' : '<span>● Voice Note (AI)</span>'}
          </button>
        </div>
        <div id="cutix-voice-interim" style="font-size:11px;color:#7c3aed;font-weight:700;min-height:14px;margin-bottom:4px;">${s.voiceInterim ? `Hearing: "${esc(s.voiceInterim)}"` : ''}</div>
        <textarea id="cutix-brief-text" class="cutix-textarea" rows="4" placeholder="Example: Make a 30s energetic promo reel for my new gadget shop in Bangla. Start with a bold hook, show my uploaded clips clearly, add yellow highlighted captions, and finish with 'Order now!'">${esc(s.briefText)}</textarea>
      </div>

      <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;">
        <input type="checkbox" id="cutix-auto-online" ${s.autoOnlineVisuals ? 'checked' : ''} style="accent-color:#7c3aed;" />
        <span>Auto-fetch free online stock images for missing scenes</span>
      </label>

      <div style="display:flex;flex-direction:column;gap:8px;">
        <button type="button" id="cutix-btn-auto-build" class="cutix-btn cutix-btn-primary">
          <span>✨ Auto-Edit Full Video (Plan + Voice)</span>
        </button>
        <div class="cutix-grid2">
          <button type="button" id="cutix-btn-gen-plan" class="cutix-btn cutix-btn-violet" style="font-size:11.5px;">1. Plan Script &amp; Scenes</button>
          <button type="button" id="cutix-btn-gen-voice" class="cutix-btn cutix-btn-cyan" style="font-size:11.5px;">2. Generate Voiceover</button>
        </div>
      </div>
    `;
  }

  if (s.activeTab === 'media') {
    const visuals = s.media.filter((m) => m.kind !== 'audio');
    const audios = s.media.filter((m) => m.kind === 'audio');
    return `
      <div class="cutix-dropzone" id="cutix-dropzone">
        <input type="file" id="cutix-file-input" multiple accept="video/*,image/*,audio/*" style="display:none;" />
        <div style="font-weight:800;font-size:13px;color:#6d28d9;">+ Upload Videos, Images &amp; Audio</div>
        <div style="font-size:11px;opacity:0.75;margin-top:3px;">Drop MP4, WEBM, PNG, JPG, MP3, WAV here</div>
      </div>

      ${
        audios.length || s.audioUrl
          ? `<div style="padding:9px;border-radius:10px;border:1.5px solid #10b981;background:rgba(16,185,129,0.08);">
               <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800;color:#047857;">
                 <span>Active Voiceover (${s.audioSource === 'tts' ? 'AI Generated' : 'Uploaded'})</span>
                 <span>${fmtTime(s.audioDuration)}</span>
               </div>
               <audio controls src="${esc(s.audioUrl)}" style="width:100%;height:32px;margin-top:6px;"></audio>
               ${
                 s.audioSource === 'upload'
                   ? `<button type="button" id="cutix-btn-transcribe-audio" class="cutix-btn cutix-btn-emerald" style="width:100%;margin-top:6px;padding:6px;font-size:11px;">Transcribe Audio → Word-Synced Captions</button>`
                   : ''
               }
             </div>`
          : ''
      }

      <div>
        <span class="cutix-lbl">Uploaded Visuals (${visuals.length})</span>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${
            visuals.length
              ? visuals
                  .map(
                    (m) => `
            <div class="cutix-media-item">
              <div class="cutix-media-thumb">
                ${m.kind === 'image' ? `<img src="${esc(m.url)}" alt="${esc(m.name)}" />` : `<video src="${esc(m.url)}" muted></video>`}
              </div>
              <div style="min-width:0;flex:1;">
                <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.name)}</div>
                <div style="font-size:10px;opacity:0.7;text-transform:uppercase;">${m.kind}${m.duration ? ` · ${fmtTime(m.duration)}` : ''}</div>
              </div>
              <button type="button" data-cutix-assign-media="${esc(m.id)}" title="Use on selected scene" class="cutix-btn cutix-btn-ghost" style="padding:5px 8px;font-size:10px;">Use</button>
              <button type="button" data-cutix-del-media="${esc(m.id)}" title="Remove" class="cutix-btn cutix-btn-ghost" style="padding:5px 8px;font-size:10px;color:#dc2626;">×</button>
            </div>`,
                  )
                  .join('')
              : `<div style="font-size:11.5px;opacity:0.65;text-align:center;padding:8px;">No uploads yet. AI can still pull free online visuals or stylish motion backdrops.</div>`
          }
        </div>
      </div>

      <div style="border-top:1.5px solid #cbd5e1;padding-top:10px;">
        <span class="cutix-lbl">Free Online Visual Layers (Wikimedia)</span>
        <div style="display:flex;gap:6px;">
          <input id="cutix-online-query" class="cutix-input" value="${esc(s.onlineQuery)}" placeholder="e.g. Dhaka city night, laptop coding..." />
          <button type="button" id="cutix-btn-online-search" class="cutix-btn cutix-btn-cyan" style="padding:7px 11px;font-size:11px;">Find</button>
        </div>
        ${
          s.onlinePickSceneIdx !== null
            ? `<div style="font-size:10.5px;color:#7c3aed;font-weight:700;margin-top:4px;">Click an image below to apply to Scene #${s.onlinePickSceneIdx + 1}</div>`
            : `<div style="font-size:10.5px;opacity:0.7;margin-top:4px;">Click any result to place on selected Scene #${s.selectedSceneIdx + 1}</div>`
        }
        ${
          s.onlineLoading
            ? `<div style="font-size:11.5px;padding:12px;text-align:center;font-weight:700;color:#7c3aed;">Searching free online visuals...</div>`
            : s.onlineResults.length
              ? `<div class="cutix-stock-grid" style="margin-top:8px;">
                  ${s.onlineResults
                    .map(
                      (r, ri) => `
                    <div class="cutix-stock-card" data-cutix-pick-stock="${ri}">
                      <img src="${esc(r.url)}" alt="${esc(r.title)}" referrerpolicy="no-referrer" crossorigin="anonymous" />
                      <div style="padding:4px 6px;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.title)}</div>
                    </div>`,
                    )
                    .join('')}
                 </div>`
              : ''
        }
      </div>
    `;
  }

  if (s.activeTab === 'script') {
    const sc = s.scenes[s.selectedSceneIdx] || s.scenes[0];
    return `
      <div>
        <label class="cutix-lbl" for="cutix-proj-title">Project Title</label>
        <input id="cutix-proj-title" class="cutix-input" value="${esc(s.projectTitle)}" />
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span class="cutix-lbl" style="margin:0;">Full Voiceover Script</span>
          <button type="button" id="cutix-btn-script-to-scenes" class="cutix-btn cutix-btn-ghost" style="padding:3px 7px;font-size:10px;">Split → Scenes</button>
        </div>
        <textarea id="cutix-vo-script" class="cutix-textarea" rows="4" placeholder="Paste or AI-generate your voiceover script here...">${esc(s.voiceoverScript)}</textarea>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-voice-name">AI Voice</label>
          <select id="cutix-voice-name" class="cutix-select">
            ${VOICES.map((v) => `<option value="${v.id}" ${s.voiceName === v.id ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-voice-style">Delivery Style</label>
          <select id="cutix-voice-style" class="cutix-select">
            ${VOICE_STYLES.map((vs) => `<option value="${vs.id}" ${s.voiceStyle === vs.id ? 'selected' : ''}>${esc(vs.label)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="cutix-grid2">
        <button type="button" id="cutix-btn-gen-voice" class="cutix-btn cutix-btn-primary" style="font-size:11.5px;">🎙️ Generate AI Voiceover</button>
        <button type="button" id="cutix-btn-dl-wav" class="cutix-btn cutix-btn-ghost" style="font-size:11.5px;" ${s.audioBlob ? '' : 'disabled'}>↓ Audio (.WAV)</button>
      </div>

      ${
        sc
          ? `<div style="border-top:2px solid #cbd5e1;padding-top:10px;display:flex;flex-direction:column;gap:8px;">
               <div style="display:flex;justify-content:space-between;align-items:center;">
                 <span class="cutix-lbl" style="margin:0;color:#7c3aed;">Editing Scene #${s.selectedSceneIdx + 1} (${fmtTime(sc.endSec - sc.startSec)})</span>
                 <div style="display:flex;gap:4px;">
                   <button type="button" data-cutix-scene-move="-1" class="cutix-btn cutix-btn-ghost" style="padding:3px 7px;font-size:11px;">←</button>
                   <button type="button" data-cutix-scene-move="1" class="cutix-btn cutix-btn-ghost" style="padding:3px 7px;font-size:11px;">→</button>
                   <button type="button" id="cutix-btn-del-scene" class="cutix-btn cutix-btn-ghost" style="padding:3px 7px;font-size:11px;color:#dc2626;">×</button>
                 </div>
               </div>
               <textarea id="cutix-scene-text" class="cutix-textarea" rows="2" placeholder="Scene caption text...">${esc(sc.text)}</textarea>
               <div class="cutix-grid2">
                 <div>
                   <label class="cutix-lbl" for="cutix-scene-motion">Motion</label>
                   <select id="cutix-scene-motion" class="cutix-select">
                     ${MOTIONS.map((m) => `<option value="${m.id}" ${sc.motion === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
                   </select>
                 </div>
                 <div>
                   <label class="cutix-lbl" for="cutix-scene-trans">Transition</label>
                   <select id="cutix-scene-trans" class="cutix-select">
                     ${TRANSITIONS.map((t) => `<option value="${t.id}" ${sc.transition === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
                   </select>
                 </div>
               </div>
               <div class="cutix-grid2">
                 <div>
                   <label class="cutix-lbl" for="cutix-scene-badge">Overlay Badge</label>
                   <input id="cutix-scene-badge" class="cutix-input" value="${esc(sc.badge || '')}" placeholder="e.g. PRO TIP" />
                 </div>
                 <div>
                   <label class="cutix-lbl" for="cutix-scene-dur">Duration (sec)</label>
                   <input id="cutix-scene-dur" type="number" min="1.2" max="20" step="0.5" class="cutix-input" value="${(sc.endSec - sc.startSec).toFixed(1)}" ${s.audioUrl ? 'disabled title="Auto-synced to active voiceover"' : ''} />
                 </div>
               </div>
               <button type="button" id="cutix-btn-scene-find-online" class="cutix-btn cutix-btn-ghost" style="font-size:11px;">🔍 Find Online Visual for This Scene</button>
             </div>`
          : ''
      }
    `;
  }

  // style tab
  return `
    <div>
      <label class="cutix-lbl" for="cutix-cap-style">Caption Style (Word Highlight)</label>
      <select id="cutix-cap-style" class="cutix-select">
        ${CAPTION_STYLES.map((c) => `<option value="${c.id}" ${s.captionStyle === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
      </select>
    </div>

    <div class="cutix-grid2">
      <div>
        <label class="cutix-lbl" for="cutix-cap-pos">Caption Position</label>
        <select id="cutix-cap-pos" class="cutix-select">
          <option value="bottom" ${s.captionPos === 'bottom' ? 'selected' : ''}>Bottom</option>
          <option value="center" ${s.captionPos === 'center' ? 'selected' : ''}>Center</option>
          <option value="top" ${s.captionPos === 'top' ? 'selected' : ''}>Top</option>
        </select>
      </div>
      <div>
        <label class="cutix-lbl" for="cutix-hl-color">Active Word Color</label>
        <input id="cutix-hl-color" type="color" value="${esc(s.highlightColor)}" class="cutix-input" style="height:36px;padding:3px;" />
      </div>
    </div>

    <div>
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;">
        <span>Caption Size</span><span>${Math.round(s.captionScale * 100)}%</span>
      </div>
      <input id="cutix-cap-scale" type="range" min="0.7" max="1.45" step="0.05" value="${s.captionScale}" style="width:100%;accent-color:#7c3aed;" />
    </div>

    <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;">
      <input type="checkbox" id="cutix-show-badge" ${s.showBadge ? 'checked' : ''} style="accent-color:#7c3aed;" />
      <span>Show Top Hook / Scene Badges</span>
    </label>

    <div style="border-top:1.5px solid #cbd5e1;padding-top:10px;display:flex;flex-direction:column;gap:8px;">
      <div>
        <label class="cutix-lbl" for="cutix-bgm-mood">Background Music (Copyright-Free)</label>
        <select id="cutix-bgm-mood" class="cutix-select">
          ${BGM_MOODS.map((b) => `<option value="${b.id}" ${s.bgmMood === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;">
          <span>Music Volume</span><span>${Math.round(s.bgmVolume * 100)}%</span>
        </div>
        <input id="cutix-bgm-vol" type="range" min="0" max="1" step="0.05" value="${s.bgmVolume}" style="width:100%;accent-color:#7c3aed;" />
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;">
          <span>Voiceover Volume</span><span>${Math.round(s.voiceVolume * 100)}%</span>
        </div>
        <input id="cutix-voice-vol" type="range" min="0" max="1" step="0.05" value="${s.voiceVolume}" style="width:100%;accent-color:#7c3aed;" />
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;">
        <input type="checkbox" id="cutix-mute-clips" ${s.muteVideoAudio ? 'checked' : ''} style="accent-color:#7c3aed;" />
        <span>Mute original sound of uploaded video clips</span>
      </label>
    </div>

    <div style="border-top:1.5px solid #cbd5e1;padding-top:10px;">
      <button type="button" id="cutix-btn-dl-srt" class="cutix-btn cutix-btn-ghost" style="width:100%;">↓ Export Subtitles (.SRT)</button>
    </div>
  `;
}

function renderTimelineHtml() {
  const s = ctxState;
  return `
    <div class="cutix-tl-head">
      <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;">
        Timeline · ${s.scenes.length} Scene${s.scenes.length === 1 ? '' : 's'} · Total ${fmtTime(getTotalDuration())}
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" id="cutix-btn-add-scene" class="cutix-btn cutix-btn-ghost" style="padding:4px 9px;font-size:11px;">+ Add Scene</button>
      </div>
    </div>
    <div class="cutix-tl-strip">
      ${s.scenes
        .map((sc, i) => {
          const vis = resolveSceneVisual(sc);
          const thumbHtml = vis?.type === 'image'
            ? `<img src="${esc(vis.url)}" alt="" referrerpolicy="no-referrer" crossorigin="anonymous" />`
            : vis?.type === 'video'
              ? `<video src="${esc(vis.url)}" muted></video>`
              : `<span>Scene ${i + 1}</span>`;
          return `
            <div class="cutix-scene-card ${i === s.selectedSceneIdx ? 'selected' : ''}" data-cutix-select-scene="${i}">
              <div class="cutix-scene-thumb">${thumbHtml}</div>
              <div style="font-size:10.5px;font-weight:700;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">
                ${esc(sc.text || '(No caption)')}
              </div>
              <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:800;opacity:0.7;">
                <span>#${i + 1} · ${esc(sc.motion)}</span>
                <span>${(sc.endSec - sc.startSec).toFixed(1)}s</span>
              </div>
            </div>`;
        })
        .join('')}
    </div>
  `;
}

function renderUi() {
  const root = document.getElementById('cutix-workspace-root');
  if (!root || !ctxState) return;
  const s = ctxState;
  const total = Math.max(0.1, getTotalDuration());
  const keyConnected = Boolean(s.apiKey);

  root.innerHTML = `
    <div class="cutix-shell">
      <div class="cutix-topbar">
        <div class="cutix-brand">
          <a href="/tools" class="cutix-back">← Tools</a>
          <div class="cutix-title-badge">
            <span style="background:linear-gradient(135deg,#7c3aed,#0284c7);-webkit-background-clip:text;background-clip:text;color:transparent;">KLORIX Cutix</span>
            <span class="cutix-pill-free">FREE</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" id="cutix-btn-api-toggle" class="cutix-api-toggle ${keyConnected ? 'connected' : ''}">
            <span>${keyConnected ? '● AI Studio API Connected' : '⚙ Add AI Studio API Key'}</span>
          </button>
          <button type="button" id="cutix-btn-export" class="cutix-btn cutix-btn-emerald" ${s.exporting ? 'disabled' : ''}>
            <span>↓ Export Video (${esc(s.aspect)})</span>
          </button>
        </div>
      </div>

      ${
        s.apiPanelOpen
          ? `<div class="cutix-api-drawer">
               <input type="password" id="cutix-api-input" value="${esc(s.apiKey)}" placeholder="Paste your Google AI Studio Gemini API Key (AIza...)" autocomplete="off" />
               <button type="button" id="cutix-btn-api-save" class="cutix-btn cutix-btn-violet" style="padding:7px 12px;font-size:12px;">Save &amp; Test</button>
               ${s.apiKey ? `<button type="button" id="cutix-btn-api-clear" class="cutix-btn cutix-btn-ghost" style="padding:7px 10px;font-size:11.5px;">Clear</button>` : ''}
               <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:800;color:#6d28d9;text-decoration:underline;white-space:nowrap;">Get Free Key ↗</a>
               ${s.apiStatus ? `<span style="width:100%;font-size:11px;font-weight:700;color:${s.apiStatusTone === 'err' ? '#b91c1c' : '#047857'};">${esc(s.apiStatus)}</span>` : ''}
             </div>`
          : ''
      }

      <div class="cutix-main">
        <aside class="cutix-sidebar">
          <div class="cutix-tabs">
            <button type="button" data-cutix-tab="brief" class="cutix-tab ${s.activeTab === 'brief' ? 'active' : ''}">Brief &amp; Voice</button>
            <button type="button" data-cutix-tab="media" class="cutix-tab ${s.activeTab === 'media' ? 'active' : ''}">Media (${s.media.length})</button>
            <button type="button" data-cutix-tab="script" class="cutix-tab ${s.activeTab === 'script' ? 'active' : ''}">Script &amp; Cuts</button>
            <button type="button" data-cutix-tab="style" class="cutix-tab ${s.activeTab === 'style' ? 'active' : ''}">Style &amp; Audio</button>
          </div>
          <div class="cutix-panel">
            ${renderLeftPanelHtml()}
          </div>
        </aside>

        <section class="cutix-stage">
          <div class="cutix-canvas-wrap">
            <canvas id="cutix-preview-canvas"></canvas>
            ${
              s.busy || s.exporting
                ? `<div class="cutix-busy-overlay">
                     <div class="cutix-spinner"></div>
                     <div style="font-size:14px;font-weight:800;">${esc(s.exporting ? (s.exportLabel || 'Rendering video...') : s.busyLabel)}</div>
                     ${
                       s.exporting
                         ? `<div style="width:min(340px,80%);height:8px;border-radius:99px;background:rgba(255,255,255,0.18);overflow:hidden;">
                              <div id="cutix-export-bar" style="height:100%;width:${s.exportProgress}%;background:linear-gradient(90deg,#38bdf8,#a855f7);"></div>
                            </div>
                            <div id="cutix-export-txt" style="font-size:11.5px;opacity:0.85;">${esc(s.exportLabel)}</div>
                            <button type="button" id="cutix-btn-cancel-export" class="cutix-btn cutix-btn-danger" style="padding:6px 14px;font-size:11.5px;">Cancel Export</button>`
                         : ''
                     }
                   </div>`
                : ''
            }
          </div>

          <div class="cutix-transport">
            <button type="button" id="cutix-btn-play" class="cutix-btn cutix-btn-violet" style="padding:7px 13px;font-size:12px;">
              ${s.playing ? '<span>Pause</span>' : '<svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg><span>Play</span>'}
            </button>
            <button type="button" id="cutix-btn-restart" class="cutix-btn cutix-btn-ghost" style="padding:7px 10px;font-size:11.5px;" title="Jump to start">↺</button>
            <input id="cutix-scrubber" type="range" min="0" max="${total.toFixed(2)}" step="0.05" value="${Math.min(total, s.currentTime).toFixed(2)}" />
            <span id="cutix-time-label" style="font-family:ui-monospace,monospace;font-size:11.5px;font-weight:700;min-width:86px;text-align:right;">${fmtTime(s.currentTime)} / ${fmtTime(total)}</span>
            ${
              s.lastExportUrl
                ? `<a href="${esc(s.lastExportUrl)}" download="${esc(s.lastExportName)}" class="cutix-btn cutix-btn-emerald" style="padding:6px 11px;font-size:11px;text-decoration:none;">↓ Re-download</a>`
                : ''
            }
          </div>

          <div class="cutix-timeline">
            ${renderTimelineHtml()}
          </div>
        </section>
      </div>
    </div>
    <div id="cutix-toast" class="cutix-toast ${s.toast ? `show ${s.toastTone}` : ''}">${esc(s.toast)}</div>
  `;

  bindEvents(root);
  renderCanvasFrame(s.currentTime || 0);
}

// ---------- EVENT BINDINGS ----------
function bindEvents(root) {
  const s = ctxState;
  if (!s) return;

  const on = (id, ev, fn) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.addEventListener(ev, fn);
  };

  on('cutix-btn-api-toggle', 'click', () => { s.apiPanelOpen = !s.apiPanelOpen; renderUi(); });
  on('cutix-btn-api-save', 'click', async () => {
    const inp = root.querySelector('#cutix-api-input');
    const key = String(inp?.value || '').trim();
    if (!key) { s.apiStatus = 'Please paste a valid Google AI Studio key.'; s.apiStatusTone = 'err'; return renderUi(); }
    s.apiStatus = 'Verifying key with Google AI Studio...';
    s.apiStatusTone = 'ok';
    renderUi();
    try {
      const discovered = await discoverModels(key);
      s.apiKey = key;
      s.textModels = discovered.textModels;
      s.ttsModels = discovered.ttsModels;
      saveStoredApiKey(key);
      s.apiStatus = `Connected! Text: ${discovered.textModels[0].replace('models/', '')} · TTS ready`;
      s.apiStatusTone = 'ok';
      showToast('Google AI Studio API Key connected & saved!', 'ok');
      setTimeout(() => { if (ctxState && ctxState.apiKey) { ctxState.apiPanelOpen = false; renderUi(); } }, 900);
    } catch (err) {
      s.apiStatus = `Failed: ${err?.message || err}`;
      s.apiStatusTone = 'err';
    }
    renderUi();
  });
  on('cutix-btn-api-clear', 'click', () => {
    s.apiKey = '';
    s.textModels = [];
    s.ttsModels = [];
    saveStoredApiKey('');
    s.apiStatus = 'API key removed from this browser.';
    s.apiStatusTone = 'info';
    renderUi();
  });

  on('cutix-btn-export', 'click', () => exportEditedVideo());
  on('cutix-btn-cancel-export', 'click', () => { exportCancelled = true; });
  on('cutix-btn-play', 'click', () => (s.playing ? stopPlayback() : startPlayback(false)));
  on('cutix-btn-restart', 'click', () => { stopPlayback(); s.currentTime = 0; renderCanvasFrame(0); updateTransportUi(); });
  on('cutix-scrubber', 'input', (e) => {
    s.currentTime = Number(e.target.value || 0);
    if (s.audioEl && s.audioUrl) {
      try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {}
    }
    syncVideoElements(s.currentTime, s.playing);
    renderCanvasFrame(s.currentTime);
    updateTransportUi();
  });

  // Tabs
  root.querySelectorAll('[data-cutix-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      s.activeTab = btn.getAttribute('data-cutix-tab') || 'brief';
      renderUi();
    });
  });

  // Aspect ratio
  root.querySelectorAll('[data-cutix-aspect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      s.aspect = btn.getAttribute('data-cutix-aspect') || '9:16';
      savePrefs();
      renderUi();
    });
  });

  // Brief inputs
  on('cutix-lang', 'change', (e) => { s.language = e.target.value; savePrefs(); if (s.voiceDictating) { stopDictation(); toggleDictation(); } });
  on('cutix-dur', 'change', (e) => { s.targetDuration = Number(e.target.value || 30); savePrefs(); });
  on('cutix-purpose', 'change', (e) => { s.purpose = e.target.value; savePrefs(); });
  on('cutix-style', 'change', (e) => { s.editStyle = e.target.value; savePrefs(); });
  on('cutix-brief-text', 'input', (e) => { s.briefText = e.target.value; });
  on('cutix-auto-online', 'change', (e) => { s.autoOnlineVisuals = e.target.checked; });
  on('cutix-btn-dictate', 'click', () => toggleDictation());
  on('cutix-btn-rec-note', 'click', () => toggleMicRecordTranscribe());
  on('cutix-btn-auto-build', 'click', () => handleAutoBuildFullVideo());
  on('cutix-btn-gen-plan', 'click', () => handleAiGeneratePlan());
  on('cutix-btn-gen-voice', 'click', () => handleGenerateVoiceover());

  // Media tab
  const dropzone = root.querySelector('#cutix-dropzone');
  const fileInp = root.querySelector('#cutix-file-input');
  if (dropzone && fileInp) {
    dropzone.addEventListener('click', () => fileInp.click());
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.style.background = 'rgba(124,58,237,0.16)'; });
    dropzone.addEventListener('dragleave', () => { dropzone.style.background = ''; });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.background = '';
      handleFilesUpload(e.dataTransfer?.files);
    });
    fileInp.addEventListener('change', (e) => handleFilesUpload(e.target.files));
  }
  on('cutix-btn-transcribe-audio', 'click', () => handleTranscribeUploadedAudio());
  root.querySelectorAll('[data-cutix-assign-media]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-cutix-assign-media');
      const sc = s.scenes[s.selectedSceneIdx];
      if (!sc) return;
      sc.mediaId = id;
      sc.onlineUrl = '';
      renderUi();
      showToast(`Applied clip to Scene #${s.selectedSceneIdx + 1}.`, 'ok');
    });
  });
  root.querySelectorAll('[data-cutix-del-media]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-cutix-del-media');
      const m = s.media.find((x) => x.id === id);
      if (m) {
        try { URL.revokeObjectURL(m.url); } catch {}
        s.imageCache.delete(m.url);
        s.videoCache.delete(m.url);
      }
      s.media = s.media.filter((x) => x.id !== id);
      s.scenes.forEach((sc) => { if (sc.mediaId === id) sc.mediaId = ''; });
      renderUi();
    });
  });
  on('cutix-btn-online-search', 'click', () => {
    const q = root.querySelector('#cutix-online-query')?.value || '';
    handleOnlineSearch(q, s.onlinePickSceneIdx);
  });
  on('cutix-online-query', 'keydown', (e) => {
    if (e.key === 'Enter') handleOnlineSearch(e.target.value, s.onlinePickSceneIdx);
  });
  root.querySelectorAll('[data-cutix-pick-stock]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-cutix-pick-stock'));
      const item = s.onlineResults[idx];
      const scIdx = s.onlinePickSceneIdx !== null ? s.onlinePickSceneIdx : s.selectedSceneIdx;
      const sc = s.scenes[scIdx];
      if (!item || !sc) return;
      sc.mediaId = '';
      sc.onlineUrl = item.url;
      sc.onlineLabel = item.title;
      getCachedImage(item.url);
      s.onlinePickSceneIdx = null;
      showToast(`Applied online visual to Scene #${scIdx + 1}!`, 'ok');
      renderUi();
    });
  });

  // Script & Scene editor
  on('cutix-proj-title', 'input', (e) => { s.projectTitle = e.target.value; });
  on('cutix-vo-script', 'input', (e) => { s.voiceoverScript = e.target.value; });
  on('cutix-voice-name', 'change', (e) => { s.voiceName = e.target.value; savePrefs(); });
  on('cutix-voice-style', 'change', (e) => { s.voiceStyle = e.target.value; savePrefs(); });
  on('cutix-btn-dl-wav', 'click', () => {
    if (s.audioBlob) downloadBlob(s.audioBlob, 'klorix-cutix-voiceover.wav');
  });
  on('cutix-btn-script-to-scenes', 'click', () => {
    const chunks = String(s.voiceoverScript || '').split(/(?<=[.!?।])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    if (!chunks.length) return showToast('Write your script first.', 'err');
    const visuals = s.media.filter((m) => m.kind !== 'audio');
    s.scenes = chunks.map((txt, i) => ({
      id: `sc_sp_${Date.now()}_${i}`,
      text: txt,
      startSec: 0,
      endSec: 4,
      mediaId: visuals.length ? visuals[i % visuals.length].id : '',
      onlineUrl: s.scenes[i]?.onlineUrl || '',
      onlineLabel: s.scenes[i]?.onlineLabel || '',
      searchQuery: '',
      motion: i % 2 === 0 ? 'zoom-in' : 'pan-right',
      transition: 'fade',
      badge: i === 0 ? (s.projectTitle || '').slice(0, 18) : '',
      paletteIdx: i % GRADIENT_PALETTES.length,
      words: [],
    }));
    s.selectedSceneIdx = 0;
    recomputeTimings(s.audioDuration || 0);
    renderUi();
    showToast(`Split into ${s.scenes.length} scenes!`, 'ok');
  });

  const activeSc = s.scenes[s.selectedSceneIdx];
  if (activeSc) {
    on('cutix-scene-text', 'input', (e) => {
      activeSc.text = e.target.value;
      recomputeTimings(s.audioDuration || 0);
      renderCanvasFrame(s.currentTime);
    });
    on('cutix-scene-motion', 'change', (e) => { activeSc.motion = e.target.value; renderCanvasFrame(s.currentTime); });
    on('cutix-scene-trans', 'change', (e) => { activeSc.transition = e.target.value; });
    on('cutix-scene-badge', 'input', (e) => { activeSc.badge = e.target.value; renderCanvasFrame(s.currentTime); });
    on('cutix-scene-dur', 'change', (e) => {
      if (s.audioUrl) return;
      const d = Math.max(1.2, Math.min(20, Number(e.target.value) || 3.5));
      activeSc.endSec = activeSc.startSec + d;
      recomputeTimings(0);
      renderUi();
    });
    on('cutix-btn-scene-find-online', 'click', () => {
      const q = activeSc.searchQuery || activeSc.text.split(' ').slice(0, 4).join(' ');
      handleOnlineSearch(q, s.selectedSceneIdx);
    });
  }
  root.querySelectorAll('[data-cutix-scene-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = Number(btn.getAttribute('data-cutix-scene-move'));
      const ni = s.selectedSceneIdx + dir;
      if (ni < 0 || ni >= s.scenes.length) return;
      const tmp = s.scenes[s.selectedSceneIdx];
      s.scenes[s.selectedSceneIdx] = s.scenes[ni];
      s.scenes[ni] = tmp;
      s.selectedSceneIdx = ni;
      recomputeTimings(s.audioDuration || 0);
      renderUi();
    });
  });
  on('cutix-btn-del-scene', 'click', () => {
    if (s.scenes.length <= 1) return showToast('Keep at least 1 scene on the timeline.', 'info');
    s.scenes.splice(s.selectedSceneIdx, 1);
    s.selectedSceneIdx = Math.max(0, s.selectedSceneIdx - 1);
    recomputeTimings(s.audioDuration || 0);
    renderUi();
  });

  // Style & Audio
  on('cutix-cap-style', 'change', (e) => { s.captionStyle = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-cap-pos', 'change', (e) => { s.captionPos = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-hl-color', 'input', (e) => { s.highlightColor = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-cap-scale', 'input', (e) => { s.captionScale = Number(e.target.value || 1); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-show-badge', 'change', (e) => { s.showBadge = e.target.checked; renderCanvasFrame(s.currentTime); });
  on('cutix-bgm-mood', 'change', (e) => {
    s.bgmMood = e.target.value; savePrefs();
    if (s.playing) {
      const ac = ensureAudioGraph();
      if (ac) startBgm(ac, ac.destination, s.bgmMood, s.bgmVolume);
    }
  });
  on('cutix-bgm-vol', 'input', (e) => {
    s.bgmVolume = Number(e.target.value || 0); savePrefs();
    if (bgmNodes) bgmNodes.gain.gain.value = Math.min(0.45, Math.max(0.001, s.bgmVolume * 0.45));
  });
  on('cutix-voice-vol', 'input', (e) => {
    s.voiceVolume = Number(e.target.value || 1); savePrefs();
    if (s.audioEl) s.audioEl.volume = Math.max(0, Math.min(1, s.voiceVolume));
  });
  on('cutix-mute-clips', 'change', (e) => { s.muteVideoAudio = e.target.checked; });
  on('cutix-btn-dl-srt', 'click', () => exportSrt());

  // Timeline selection & Add
  on('cutix-btn-add-scene', 'click', () => {
    const visuals = s.media.filter((m) => m.kind !== 'audio');
    const idx = s.scenes.length;
    s.scenes.push({
      id: `sc_new_${Date.now()}`,
      text: 'New scene caption text',
      startSec: 0,
      endSec: 3.5,
      mediaId: visuals.length ? visuals[idx % visuals.length].id : '',
      onlineUrl: '',
      onlineLabel: '',
      searchQuery: '',
      motion: 'zoom-in',
      transition: 'fade',
      badge: '',
      paletteIdx: idx % GRADIENT_PALETTES.length,
      words: [],
    });
    s.selectedSceneIdx = s.scenes.length - 1;
    recomputeTimings(s.audioDuration || 0);
    renderUi();
  });
  root.querySelectorAll('[data-cutix-select-scene]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-cutix-select-scene'));
      s.selectedSceneIdx = idx;
      const sc = s.scenes[idx];
      if (sc) {
        s.currentTime = sc.startSec + 0.05;
        if (s.audioEl && s.audioUrl) {
          try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {}
        }
      }
      renderUi();
      updateTransportUi();
    });
  });
}

// ---------- PUBLIC EXPORTS ----------
export function renderVideoEditorWorkspaceHtml() {
  return `<div id="cutix-workspace-root" style="min-height:calc(100dvh - 72px);"></div>`;
}

export function mountVideoEditorStudio() {
  unmountVideoEditorStudio();
  ensureCutixStyles();
  document.body.classList.add('klorix-cutix-fullscreen');
  ctxState = createInitialState();
  recomputeTimings(0);
  renderUi();

  const onKey = (e) => {
    const tag = String(e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (ctxState?.playing) stopPlayback();
      else startPlayback(false);
    }
  };
  window.addEventListener('keydown', onKey);
  activeCleanup = () => {
    window.removeEventListener('keydown', onKey);
    stopPlayback();
    stopDictation();
    if (micRecorder && micRecorder.state !== 'inactive') { try { micRecorder.stop(); } catch {} }
    micStream?.getTracks().forEach((t) => t.stop());
    micStream = null;
    if (ctxState) {
      ctxState.media.forEach((m) => { try { URL.revokeObjectURL(m.url); } catch {} });
      if (ctxState.audioUrl && ctxState.audioSource === 'tts') { try { URL.revokeObjectURL(ctxState.audioUrl); } catch {} }
      if (ctxState.lastExportUrl) { try { URL.revokeObjectURL(ctxState.lastExportUrl); } catch {} }
      try { ctxState.audioCtx?.close(); } catch {}
    }
    ctxState = null;
    document.body.classList.remove('klorix-cutix-fullscreen');
  };
}

export function unmountVideoEditorStudio() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  } else {
    document.body.classList.remove('klorix-cutix-fullscreen');
  }
}
