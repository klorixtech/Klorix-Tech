// KLORIX TECH — Cutix (AI Video Editor Studio)
// 100% Free Browser-Based CapCut-Style AI Video Editor (Zero DB · BYOK Google AI Studio Gemini API).
// Features:
//   - Single Chat-Style Brief Box with continuous Push-to-Record Mic (MediaRecorder -> Gemini Transcription)
//   - Smart 1-Click "Auto-Edit Video": scans uploaded images/video frames with Gemini Vision, writes script,
//     selects matching clips, generates AI voiceover (Male/Female + Style), and syncs word-highlighted captions
//   - CapCut-Style Multi-Track Timeline (Ruler + Playhead + V1 Video Clips, T1 Captions, A1 Voiceover, A2 Music/Logo)
//   - Optional Own Brand Logo Overlay (NO forced watermark or bottom progress line on video!)
//   - 14 Languages, 5s–120s length, 9:16 / 16:9 / 1:1 / 4:5 shapes, smooth pro transitions
//   - Free Wikimedia Commons stock photo search for any missing scene
//   - Real-time Canvas Preview + Direct MP4/WebM Video Export & SRT subtitles

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const SHARED_KEY_LS = 'rms_key';
const CV_KEY_LS = 'klorix.cvmaker.gemini_key';
const CUTIX_PREFS_LS = 'klorix.cutix.prefs.v2';

const ASPECT_PRESETS = {
  '9:16': { label: '9:16 Vertical', sub: 'Reels / Shorts', w: 720, h: 1280, exportW: 1080, exportH: 1920 },
  '16:9': { label: '16:9 Horizontal', sub: 'YouTube / TV', w: 1280, h: 720, exportW: 1920, exportH: 1080 },
  '1:1': { label: '1:1 Square', sub: 'Feed Post', w: 1080, h: 1080, exportW: 1080, exportH: 1080 },
  '4:5': { label: '4:5 Portrait', sub: 'Instagram', w: 864, h: 1080, exportW: 1080, exportH: 1350 },
};

const LANGUAGES = [
  { code: 'bn', label: 'বাংলা (Bangla)', endPunct: '।' },
  { code: 'en', label: 'English', endPunct: '.' },
  { code: 'hi', label: 'हिन्दी (Hindi)', endPunct: '।' },
  { code: 'ur', label: 'اردو (Urdu)', endPunct: '۔' },
  { code: 'ar', label: 'العربية (Arabic)', endPunct: '.' },
  { code: 'es', label: 'Español (Spanish)', endPunct: '.' },
  { code: 'fr', label: 'Français (French)', endPunct: '.' },
  { code: 'de', label: 'Deutsch (German)', endPunct: '.' },
  { code: 'pt', label: 'Português (Portuguese)', endPunct: '.' },
  { code: 'id', label: 'Bahasa Indonesia', endPunct: '.' },
  { code: 'tr', label: 'Türkçe (Turkish)', endPunct: '.' },
  { code: 'ja', label: '日本語 (Japanese)', endPunct: '。' },
  { code: 'ko', label: '한국어 (Korean)', endPunct: '.' },
  { code: 'zh', label: '中文 (Chinese)', endPunct: '。' },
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
  { id: 'dynamic', label: 'Dynamic Viral Hook' },
  { id: 'cinematic', label: 'Cinematic Story' },
  { id: 'promo', label: 'Clean Product Promo' },
  { id: 'explainer', label: 'Calm Explainer' },
];

const VOICES = [
  { id: 'Puck', label: 'Puck — Male (Energetic)' },
  { id: 'Charon', label: 'Charon — Male (Deep Cinematic)' },
  { id: 'Fenrir', label: 'Fenrir — Male (Bold Ad)' },
  { id: 'Orus', label: 'Orus — Male (Clear Narrator)' },
  { id: 'Kore', label: 'Kore — Female (Warm Natural)' },
  { id: 'Aoede', label: 'Aoede — Female (Expressive Story)' },
  { id: 'Leda', label: 'Leda — Female (Soft Clear)' },
  { id: 'Zephyr', label: 'Zephyr — Female (Bright Friendly)' },
];

const VOICE_STYLES = [
  { id: 'reels', label: 'Energetic Promo', prompt: 'Clear, energetic narrator voice with crisp pronunciation and natural short pauses between sentences.' },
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
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'whip', label: 'Whip Slide' },
  { id: 'zoom', label: 'Zoom Cut' },
  { id: 'iris', label: 'Iris Reveal' },
  { id: 'flash', label: 'Light Flash' },
  { id: 'cut', label: 'Hard Cut' },
];

const PRO_LOOKS = [
  { id: 'modern', label: 'Modern Motion FX' },
  { id: 'cinematic', label: 'Cinema Grade' },
  { id: 'neon', label: 'Neon Creator' },
  { id: 'clean', label: 'Pure Clean' },
];

const COLOR_GRADES = [
  { id: 'none', label: 'Natural', filter: 'none' },
  { id: 'vivid', label: 'Vivid Pop', filter: 'contrast(1.09) saturate(1.2) brightness(1.03)' },
  { id: 'warm', label: 'Warm Cinema', filter: 'contrast(1.07) saturate(1.12) sepia(0.14)' },
  { id: 'cool', label: 'Cool Tech', filter: 'contrast(1.08) saturate(1.08) hue-rotate(-8deg)' },
  { id: 'film', label: 'Vintage Film', filter: 'contrast(1.14) saturate(0.88) brightness(0.97)' },
];

const CALLOUT_ANIMS = [
  { id: 'pop', label: 'Bouncy Pop' },
  { id: 'slide-up', label: 'Slide Up' },
  { id: 'wipe', label: 'Left Wipe' },
  { id: 'badge', label: 'Glow Badge' },
  { id: 'none', label: 'Hidden' },
];

const VECTOR_FX = [
  { id: 'none', label: 'None' },
  { id: 'sparkles', label: 'Sparkle Burst' },
  { id: 'check-badge', label: 'Check Badge' },
  { id: 'arrow-up', label: 'Growth Arrow' },
  { id: 'pulse-ring', label: 'Focus Rings' },
  { id: 'bars-wave', label: 'Audio Wave Bars' },
  { id: 'lightning', label: 'Energy Bolt' },
  { id: 'hud-frame', label: 'Pro Frame Corners' },
  { id: 'price-tag', label: 'Promo Burst Tag' },
];

const BAND_STYLES = [
  { id: 'none', label: 'No Cover Shape' },
  { id: 'solid', label: 'Solid Bar (Hide Old Text)' },
  { id: 'glass', label: 'Dark Glass Lower-Third' },
  { id: 'accent', label: 'Pro Accent Stripe Bar' },
  { id: 'gradient', label: 'Deep Fade Band' },
];

const CHROMA_BG_MODES = [
  { id: 'gradient', label: 'Animated Studio Gradient' },
  { id: 'media', label: 'Another Video / Image' },
  { id: 'color', label: 'Solid Custom Color' },
  { id: 'black', label: 'Clean Studio Dark' },
];

const RESOLUTION_OPTS = [
  { id: '720p', label: '720p HD', shortEdge: 720 },
  { id: '1080p', label: '1080p Full HD', shortEdge: 1080 },
  { id: '1440p', label: '1440p 2K', shortEdge: 1440 },
  { id: '4k', label: '2160p 4K UHD', shortEdge: 2160 },
];

const EXPORT_PRESETS = [
  { id: 'custom', label: 'Custom Export Specs', desc: 'Pick your own resolution, FPS, Mbps & audio' },
  {
    id: 'adobe-stock-1080',
    label: 'Adobe Stock HD (1080p)',
    desc: '16:9 · 1080p · 30fps · 20 Mbps · Silent · Clean',
    aspect: '16:9', res: '1080p', fps: 30, bitrateMbps: 20, format: 'mp4',
    silent: true, cleanStock: true,
  },
  {
    id: 'adobe-stock-4k',
    label: 'Adobe Stock 4K UHD',
    desc: '16:9 · 4K · 30fps · 45 Mbps · Silent · Clean',
    aspect: '16:9', res: '4k', fps: 30, bitrateMbps: 45, format: 'mp4',
    silent: true, cleanStock: true,
  },
  {
    id: 'shutterstock-1080',
    label: 'Shutterstock / Stock HD',
    desc: '16:9 · 1080p · 30fps · 20 Mbps · Silent · Clean',
    aspect: '16:9', res: '1080p', fps: 30, bitrateMbps: 20, format: 'mp4',
    silent: true, cleanStock: true,
  },
  {
    id: 'youtube-1080',
    label: 'YouTube Full HD',
    desc: '16:9 · 1080p · 30fps · 12 Mbps · With Audio',
    aspect: '16:9', res: '1080p', fps: 30, bitrateMbps: 12, format: 'mp4',
    silent: false, cleanStock: false,
  },
  {
    id: 'reels-1080',
    label: 'Reels / Shorts / TikTok',
    desc: '9:16 · 1080p · 30fps · 10 Mbps · With Audio',
    aspect: '9:16', res: '1080p', fps: 30, bitrateMbps: 10, format: 'mp4',
    silent: false, cleanStock: false,
  },
  {
    id: 'whatsapp-compact',
    label: 'Fast Share / Compact',
    desc: '720p · 24fps · 3 Mbps · Small File',
    res: '720p', fps: 24, bitrateMbps: 3, format: 'auto',
    silent: false, cleanStock: false,
  },
];

function normalizeDigits(str) {
  const bn = '০১২৩৪৫৬৭৮৯';
  return String(str || '').replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

function computeExportDimensions(aspectKey, resId) {
  const resObj = RESOLUTION_OPTS.find((r) => r.id === resId) || RESOLUTION_OPTS[1];
  const s = resObj.shortEdge;
  const roundEven = (n) => Math.max(2, Math.round(n / 2) * 2);
  if (aspectKey === '16:9') return { w: roundEven((s * 16) / 9), h: roundEven(s) };
  if (aspectKey === '1:1') return { w: roundEven(s), h: roundEven(s) };
  if (aspectKey === '4:5') return { w: roundEven(s), h: roundEven((s * 5) / 4) };
  return { w: roundEven(s), h: roundEven((s * 16) / 9) }; // 9:16 default
}

function buildColorFilterString() {
  if (!ctxState) return 'none';
  const parts = [];
  const gradeObj = COLOR_GRADES.find((g) => g.id === ctxState.colorGrade);
  if (gradeObj?.filter && gradeObj.filter !== 'none') parts.push(gradeObj.filter);
  const br = Number(ctxState.brightness ?? 100);
  const ct = Number(ctxState.contrast ?? 100);
  const st = Number(ctxState.saturation ?? 100);
  const bl = Number(ctxState.blurPx ?? 0);
  if (br !== 100) parts.push(`brightness(${(br / 100).toFixed(2)})`);
  if (ct !== 100) parts.push(`contrast(${(ct / 100).toFixed(2)})`);
  if (st !== 100) parts.push(`saturate(${(st / 100).toFixed(2)})`);
  if (bl > 0) parts.push(`blur(${bl.toFixed(1)}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

const SPEECH_LANG_MAP = {
  bn: 'bn-BD', en: 'en-US', hi: 'hi-IN', ur: 'ur-PK', ar: 'ar-SA',
  es: 'es-ES', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', id: 'id-ID',
  tr: 'tr-TR', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN',
};

const GRADIENT_PALETTES = [
  ['#0b1120', '#312e81', '#0891b2'],
  ['#111827', '#581c87', '#be185d'],
  ['#052e16', '#0f766e', '#0ea5e9'],
  ['#1e1b4b', '#1d4ed8', '#38bdf8'],
  ['#1f1235', '#7e22ce', '#f97316'],
  ['#0f172a', '#155e75', '#6366f1'],
];

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
function lsDel(k) { try { localStorage.removeItem(k); } catch {} }

function fmtTime(sec) {
  const s = Math.max(0, Number(sec || 0));
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const ms = Math.floor((s - Math.floor(s)) * 10);
  return `${m}:${String(r).padStart(2, '0')}.${ms}`;
}
function fmtClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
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
function readStoredApiKey() { return String(lsGet(SHARED_KEY_LS) || lsGet(CV_KEY_LS) || '').trim(); }
function saveStoredApiKey(key) {
  const clean = String(key || '').trim();
  if (clean) { lsSet(SHARED_KEY_LS, clean); lsSet(CV_KEY_LS, clean); }
  else { lsDel(SHARED_KEY_LS); lsDel(CV_KEY_LS); }
}

function pcmBase64ToWavBlob(b64, sampleRate = 24000) {
  const bin = atob(b64);
  const len = bin.length;
  const pcm = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) pcm[i] = bin.charCodeAt(i);
  const wav = new ArrayBuffer(44 + len);
  const view = new DataView(wav);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i += 1) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + len, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); writeStr(36, 'data'); view.setUint32(40, len, true);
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
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(fileOrBlob);
  });
}

// Capture multiple sharp JPEG keyframes from each uploaded video (or 1 sharp frame per image)
// so Gemini Vision genuinely understands every scene inside the user's footage!
async function sampleMediaFramesBase64(mediaItem, maxVideoFrames = 3) {
  const maxDim = mediaItem.kind === 'image' ? 512 : 448;
  const quality = mediaItem.kind === 'image' ? 0.8 : 0.75;
  const captureEl = (el, sw, sh) => {
    if (!sw || !sh) return '';
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.max(32, Math.round(sw * scale));
    c.height = Math.max(32, Math.round(sh * scale));
    const cx = c.getContext('2d');
    cx.drawImage(el, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', quality);
    const idx = dataUrl.indexOf(',');
    return idx >= 0 ? dataUrl.slice(idx + 1) : '';
  };

  if (mediaItem.kind === 'image') {
    const b64 = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(captureEl(img, img.naturalWidth, img.naturalHeight));
      img.onerror = () => resolve('');
      img.src = mediaItem.url;
    });
    return b64 ? [{ timeSec: 0, b64 }] : [];
  }

  if (mediaItem.kind === 'video') {
    return new Promise((resolve) => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      let settled = false;
      const done = (frames) => {
        if (settled) return;
        settled = true;
        try { v.removeAttribute('src'); v.load(); } catch {}
        resolve(frames);
      };
      const timer = setTimeout(() => done([]), 6500);
      v.onerror = () => { clearTimeout(timer); done([]); };
      v.onloadedmetadata = async () => {
        const dur = Number(v.duration || 0);
        const ratios = dur > 5 && maxVideoFrames >= 3
          ? [0.15, 0.5, 0.85]
          : dur > 1.8 && maxVideoFrames >= 2
            ? [0.22, 0.72]
            : [0.3];
        const frames = [];
        for (const r of ratios) {
          const targetT = dur > 0 ? Math.min(Math.max(0.05, dur * r), Math.max(0.05, dur - 0.1)) : 0;
          await new Promise((resSeek) => {
            let fired = false;
            const fin = () => { if (!fired) { fired = true; resSeek(); } };
            v.onseeked = fin;
            setTimeout(fin, 1800);
            try { v.currentTime = targetT; } catch { fin(); }
          });
          const b64 = captureEl(v, v.videoWidth, v.videoHeight);
          if (b64) frames.push({ timeSec: Number(targetT.toFixed(1)), b64 });
        }
        clearTimeout(timer);
        done(frames);
      };
      v.src = mediaItem.url;
    });
  }

  return [];
}

// ---------- MODULE STATE ----------
let ctxState = null;
let rafId = null;
let activeCleanup = null;
let micRecorder = null;
let micStream = null;
let micChunks = [];
let micTimerId = null;
let micStartedMs = 0;
let liveRec = null;
let liveBaseText = '';
let liveFinalText = '';
let liveInterimText = '';
let bgmNodes = null;
let exportCancelled = false;

function createInitialState() {
  let prefs = {};
  try { prefs = JSON.parse(lsGet(CUTIX_PREFS_LS) || '{}') || {}; } catch {}
  return {
    apiKey: readStoredApiKey(),
    apiPanelOpen: !readStoredApiKey(),
    guideOpen: false,
    apiStatus: '',
    apiStatusTone: '',
    textModels: [],
    ttsModels: [],
    activeTab: 'brief', // 'brief' | 'media' | 'scene' | 'style'
    // Brief settings
    aspect: ASPECT_PRESETS[prefs.aspect] ? prefs.aspect : '9:16',
    language: LANGUAGES.some((l) => l.code === prefs.language) ? prefs.language : 'bn',
    purpose: prefs.purpose || PURPOSES[0],
    editStyle: prefs.editStyle || 'dynamic',
    targetDuration: Number(prefs.targetDuration || 30),
    briefText: '',
    // Push-to-Record continuous mic
    micRecording: false,
    micElapsedSec: 0,
    micTranscribing: false,
    // Voiceover settings
    voiceName: prefs.voiceName || 'Puck',
    voiceStyle: prefs.voiceStyle || 'reels',
    voiceMode: ['ai', 'upload', 'none'].includes(prefs.voiceMode) ? prefs.voiceMode : 'ai', // 'ai' | 'upload' | 'none'
    // Captions, Motion Graphics, Crop, Cover Shape, Color Adjust, Music & Logo
    captionStyle: prefs.captionStyle || 'hormozi',
    captionPos: prefs.captionPos || 'bottom',
    highlightColor: prefs.highlightColor || '#FACC15',
    captionScale: Number(prefs.captionScale || 1),
    proLook: PRO_LOOKS.some((p) => p.id === prefs.proLook) ? prefs.proLook : 'modern',
    colorGrade: COLOR_GRADES.some((g) => g.id === prefs.colorGrade) ? prefs.colorGrade : 'vivid',
    brightness: Number(prefs.brightness ?? 100),
    contrast: Number(prefs.contrast ?? 100),
    saturation: Number(prefs.saturation ?? 100),
    blurPx: Number(prefs.blurPx ?? 0),
    cropBottomPct: Number(prefs.cropBottomPct || 0),
    cropTopPct: Number(prefs.cropTopPct || 0),
    bottomBandStyle: BAND_STYLES.some((b) => b.id === prefs.bottomBandStyle) ? prefs.bottomBandStyle : 'none',
    bottomBandHeightPct: Number(prefs.bottomBandHeightPct || 22),
    bottomBandColor: prefs.bottomBandColor || '#070d1c',
    // Pro Export Settings & Stock Metadata (Adobe Stock / Custom Mbps / FPS / Silent)
    exportPreset: EXPORT_PRESETS.some((p) => p.id === prefs.exportPreset) ? prefs.exportPreset : 'custom',
    exportRes: RESOLUTION_OPTS.some((r) => r.id === prefs.exportRes) ? prefs.exportRes : '1080p',
    exportFps: [24, 25, 30, 60].includes(Number(prefs.exportFps)) ? Number(prefs.exportFps) : 30,
    exportBitrateMbps: Math.max(2, Math.min(80, Number(prefs.exportBitrateMbps || 12))),
    exportFormat: ['auto', 'mp4', 'webm'].includes(prefs.exportFormat) ? prefs.exportFormat : 'auto',
    exportAudio: prefs.exportAudio !== false,
    stockMeta: null, // { title, category, keywords }
    // Chroma Key Background Settings (works for BOTH images & videos!)
    chromaBgMode: CHROMA_BG_MODES.some((b) => b.id === prefs.chromaBgMode) ? prefs.chromaBgMode : 'gradient',
    chromaBgColor: prefs.chromaBgColor || '#0f172a',
    chromaBgMediaId: '',
    chromaWarned: false,
    // Paste status banner
    pasteLoading: false,
    pasteStatus: '',
    hookText: '',
    hookColor: prefs.hookColor || '#7c3aed',
    scanSummary: '',
    bgmMood: prefs.bgmMood || 'ambient',
    bgmVolume: Number(prefs.bgmVolume ?? 0.14),
    voiceVolume: Number(prefs.voiceVolume ?? 1.0),
    muteVideoAudio: true,
    autoOnlineVisuals: true,
    // Optional user brand logo (zero forced watermark!)
    logoUrl: '',
    logoName: '',
    logoPos: prefs.logoPos || 'top-right',
    logoScale: Number(prefs.logoScale || 0.13),
    logoOpacity: Number(prefs.logoOpacity ?? 0.92),
    // Media & Stock
    media: [], // { id, kind, name, url, file, duration, width, height, source }
    onlineQuery: '',
    onlineResults: [],
    onlineLoading: false,
    onlinePickSceneIdx: null,
    // Project & Scenes
    projectTitle: 'My Cutix Video',
    voiceoverScript: '',
    audioUrl: '',
    audioBlob: null,
    audioDuration: 0,
    audioSource: '', // 'tts' | 'upload' | ''
    scenes: [
      {
        id: 'sc_init_1',
        text: 'Upload or paste clips & speak how you want this video edited',
        startSec: 0,
        endSec: 4.5,
        clipStartSec: 0,
        overlayText: '',
        overlayAnim: 'pop',
        vectorFx: 'sparkles',
        chromaEnabled: false,
        chromaColor: '#00d900',
        chromaSimilarity: 0.34,
        chromaSmoothness: 0.14,
        chromaSpill: 0.4,
        mediaId: '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: 'modern creative studio video editing',
        motion: 'zoom-in',
        transition: 'fade',
        paletteIdx: 0,
        words: [],
      },
      {
        id: 'sc_init_2',
        text: 'Tap Auto-Edit to get AI hook, motion graphics & voiceover',
        startSec: 4.5,
        endSec: 9.0,
        clipStartSec: 0,
        overlayText: '',
        overlayAnim: 'slide-up',
        vectorFx: 'hud-frame',
        chromaEnabled: false,
        chromaColor: '#00d900',
        chromaSimilarity: 0.34,
        chromaSmoothness: 0.14,
        chromaSpill: 0.4,
        mediaId: '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: 'cinematic film production',
        motion: 'pan-right',
        transition: 'whip',
        paletteIdx: 1,
        words: [],
      },
    ],
    selectedSceneIdx: 0,
    selectedTrack: 'video', // 'video' | 'caption' | 'voice' | 'music' | 'logo'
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
    // Caches
    imageCache: new Map(),
    videoCache: new Map(),
    audioEl: null,
    audioCtx: null,
    audioSourceNode: null,
  };
}

function savePrefs() {
  if (!ctxState) return;
  lsSet(CUTIX_PREFS_LS, JSON.stringify({
    aspect: ctxState.aspect, language: ctxState.language, purpose: ctxState.purpose,
    editStyle: ctxState.editStyle, targetDuration: ctxState.targetDuration,
    voiceName: ctxState.voiceName, voiceStyle: ctxState.voiceStyle,
    captionStyle: ctxState.captionStyle, captionPos: ctxState.captionPos,
    highlightColor: ctxState.highlightColor, captionScale: ctxState.captionScale,
    proLook: ctxState.proLook, colorGrade: ctxState.colorGrade, hookColor: ctxState.hookColor,
    brightness: ctxState.brightness, contrast: ctxState.contrast, saturation: ctxState.saturation, blurPx: ctxState.blurPx,
    cropBottomPct: ctxState.cropBottomPct, cropTopPct: ctxState.cropTopPct,
    bottomBandStyle: ctxState.bottomBandStyle, bottomBandHeightPct: ctxState.bottomBandHeightPct,
    bottomBandColor: ctxState.bottomBandColor,
    exportPreset: ctxState.exportPreset, exportRes: ctxState.exportRes, exportFps: ctxState.exportFps,
    exportBitrateMbps: ctxState.exportBitrateMbps, exportFormat: ctxState.exportFormat, exportAudio: ctxState.exportAudio,
    chromaBgMode: ctxState.chromaBgMode, chromaBgColor: ctxState.chromaBgColor,
    bgmMood: ctxState.bgmMood, bgmVolume: ctxState.bgmVolume, voiceVolume: ctxState.voiceVolume,
    logoPos: ctxState.logoPos, logoScale: ctxState.logoScale, logoOpacity: ctxState.logoOpacity,
  }));
}

// ---------- GEMINI API HELPERS (BYOK Direct REST) ----------
async function discoverModels(apiKey) {
  const res = await fetch(`${GEMINI_API_BASE}models?pageSize=200&key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d?.error?.message || `API key check failed (${res.status})`);
  }
  const data = await res.json();
  const models = Array.isArray(data?.models) ? data.models : [];

  const textCandidates = models
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const n = String(m.name || '');
      return methods.includes('generateContent') && /flash/i.test(n) &&
        !/(tts|image|embedding|aqa|live|transcribe|robotics|computer-use|omni|banana)/i.test(n);
    })
    .map((m) => String(m.name));

  const textTier = (n) => {
    const l = n.toLowerCase();
    if (/gemini-2\.5-flash-lite|gemini-3\.5-flash-lite/.test(l)) return 0;
    if (/gemini-3\.1-flash-lite|flash-lite-latest/.test(l)) return 1;
    if (/gemini-2\.5-flash$/.test(l)) return 2;
    if (/gemini-3-flash|gemini-3\.5-flash$/.test(l)) return 3;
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
  const d = await discoverModels(ctxState.apiKey);
  ctxState.textModels = d.textModels;
  ctxState.ttsModels = d.ttsModels;
}

async function callGeminiText(parts, jsonMode = false) {
  await ensureModelsDiscovered();
  let lastErr = null;
  for (const modelName of ctxState.textModels) {
    try {
      const cleanModel = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      const body = {
        contents: [{ role: 'user', parts }],
        generationConfig: jsonMode ? { responseMimeType: 'application/json', temperature: 0.7 } : { temperature: 0.5 },
      };
      const res = await fetch(`${GEMINI_API_BASE}${cleanModel}:generateContent?key=${encodeURIComponent(ctxState.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        lastErr = new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
        if ([400, 404, 429, 503].includes(res.status)) continue;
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

// Strip any speaker labels, markdown, or bracketed cues so Gemini TTS ONLY speaks the pure script text!
function cleanScriptForTts(raw) {
  return String(raw || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*(?:pause|music|sfx|tone|voice|narrator|accent|laugh|whisper|smile|beat)[^)]*\)/gi, ' ')
    .replace(/^(?:narrator|voice\s*over|voiceover|speaker(?:\s*\d+)?|vo|host|ন্যারেটর|ভয়েস\s*ওভার|বক্তা)\s*[:\-–—]\s*/gim, '')
    .replace(/^(?:language\s*accent|accent|voice\s*mood|mood|style|read\s+this[^\n:]*|instruction)\s*:.*$/gim, '')
    .replace(/[*_`#>~]+/g, '')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function callGeminiTts(text, voiceName) {
  await ensureModelsDiscovered();
  const cleanText = cleanScriptForTts(text);
  if (!cleanText) throw new Error('Voiceover script is empty after cleaning.');
  let lastErr = null;
  for (const modelName of ctxState.ttsModels) {
    try {
      const cleanModel = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      // IMPORTANT: Send ONLY the pure spoken script in parts[].text — NEVER prepend English instructions
      // like "Language accent:" or "Narrator:" because Gemini TTS reads prompt text aloud verbatim!
      const body = {
        contents: [{ role: 'user', parts: [{ text: cleanText }] }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName || 'Puck' } } },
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
        if ([400, 404, 429, 503].includes(res.status)) continue;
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
  throw lastErr || new Error('Voiceover generation failed. Try again or upload your own audio.');
}

async function fetchOnlineStockImages(query, limit = 8) {
  const q = String(query || '').trim();
  if (!q) return [];
  const params = new URLSearchParams({
    action: 'query', generator: 'search', gsrnamespace: '6',
    gsrsearch: `${q} filetype:bitmap`, gsrlimit: String(limit),
    prop: 'imageinfo', iiprop: 'url|size|mime', iiurlwidth: '960',
    format: 'json', origin: '*',
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Object.values(data?.query?.pages || {})
    .map((p) => {
      const info = p?.imageinfo?.[0];
      if (!info || !/jpeg|jpg|png|webp/i.test(String(info.mime || ''))) return null;
      const url = info.thumburl || info.url;
      return url ? { title: String(p.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').slice(0, 60), url } : null;
    })
    .filter(Boolean);
}

// ---------- TIMING & WORD HIGHLIGHT SYNC ----------
function splitWords(text) { return String(text || '').trim().split(/\s+/).filter(Boolean); }

function recomputeTimings(totalAudioDur = 0, preserveExact = null) {
  if (!ctxState?.scenes?.length) return;
  const scenes = ctxState.scenes;
  const wantExact = preserveExact === null
    ? scenes.some((s) => s.hasExactTiming)
    : Boolean(preserveExact);
  const hasLocked = wantExact && scenes.every((s) => Number.isFinite(s.endSec) && s.endSec > s.startSec);
  if (hasLocked) {
    if (totalAudioDur > 0.5) {
      const lastEnd = scenes[scenes.length - 1].endSec || totalAudioDur;
      if (Math.abs(lastEnd - totalAudioDur) > 0.6) {
        const scale = totalAudioDur / Math.max(0.5, lastEnd);
        scenes.forEach((sc, i) => {
          sc.startSec = Number((sc.startSec * scale).toFixed(3));
          sc.endSec = i === scenes.length - 1 ? totalAudioDur : Number((sc.endSec * scale).toFixed(3));
        });
      }
    }
  } else if (totalAudioDur > 0.5) {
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
  scenes.forEach((sc) => {
    const words = splitWords(sc.text);
    const dur = Math.max(0.5, sc.endSec - sc.startSec);
    if (!words.length) { sc.words = []; return; }
    const leadPad = Math.min(0.12, dur * 0.04);
    const trailPad = Math.min(0.15, dur * 0.05);
    const speakDur = Math.max(0.3, dur - leadPad - trailPad);
    const ww = words.map((w) => Math.max(2, w.replace(/[.,!?।;:'"()]/g, '').length) + (/[.,!?।;:]$/.test(w) ? 3.2 : 0));
    const totalWw = ww.reduce((a, b) => a + b, 0) || 1;
    let c = sc.startSec + leadPad;
    sc.words = words.map((word, idx) => {
      const wd = (ww[idx] / totalWw) * speakDur;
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
  img.onload = () => { img._kxReady = true; renderCanvasFrame(ctxState?.currentTime || 0); };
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
  v.src = mediaItem.url; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = true;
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

// ---------- WEBAUDIO BGM SYNTHESIZER ----------
function stopBgm() {
  if (!bgmNodes) return;
  try {
    bgmNodes.gain.gain.setTargetAtTime(0.0001, bgmNodes.ctx.currentTime, 0.08);
    const oldOscs = bgmNodes.oscs || [];
    if (bgmNodes.timer) clearInterval(bgmNodes.timer);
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
  const chords = {
    ambient: [[130.81, 196.0, 246.94], [146.83, 220.0, 261.63], [110.0, 164.81, 220.0], [98.0, 146.83, 196.0]],
    cinematic: [[82.41, 123.47, 164.81], [98.0, 146.83, 196.0], [73.42, 110.0, 146.83], [65.41, 98.0, 130.81]],
    upbeat: [[164.81, 207.65, 246.94], [146.83, 185.0, 220.0], [130.81, 164.81, 196.0], [196.0, 246.94, 293.66]],
    lofi: [[174.61, 220.0, 261.63], [164.81, 196.0, 246.94], [146.83, 174.61, 220.0], [130.81, 164.81, 196.0]],
  };
  const seq = chords[mood] || chords.ambient;
  let idx = 0;
  const oscs = seq[0].map((freq, i) => {
    const o = audioCtx.createOscillator();
    o.type = mood === 'cinematic' ? 'sawtooth' : mood === 'upbeat' ? 'triangle' : 'sine';
    o.frequency.value = freq;
    const g = audioCtx.createGain();
    g.gain.value = i === 0 ? 0.42 : 0.24;
    o.connect(g); g.connect(filter); o.start();
    return o;
  });
  const timer = setInterval(() => {
    if (!audioCtx || audioCtx.state === 'closed') { clearInterval(timer); return; }
    idx = (idx + 1) % seq.length;
    const freqs = seq[idx];
    oscs.forEach((o, i) => { if (freqs[i]) o.frequency.exponentialRampToValueAtTime(freqs[i], audioCtx.currentTime + 0.5); });
  }, mood === 'upbeat' ? 1600 : mood === 'cinematic' ? 3200 : 4000);
  bgmNodes = { ctx: audioCtx, gain: masterGain, oscs, timer };
}
function ensureAudioGraph() {
  if (!ctxState) return null;
  if (!ctxState.audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctxState.audioCtx = new AC();
  }
  if (ctxState.audioCtx.state === 'suspended') ctxState.audioCtx.resume().catch(() => {});
  // NOTE: Do NOT call createMediaElementSource on ctxState.audioEl!
  // Letting ctxState.audioEl play directly avoids WebAudio InvalidStateError/suspension silence across browsers.
  return ctxState.audioCtx;
}

// ---------- CANVAS RENDERER (Clean Cinema + Vector Engine + Real Top/Bottom Crop!) ----------
function drawCoverMedia(ctx, source, srcW, srcH, dx, dy, dw, dh, motion, progress, scene = null) {
  if (!srcW || !srcH) return;
  // Real non-destructive top/bottom cropping (e.g. removes old baked-in subtitles/watermarks cleanly!)
  const cropTop = Math.max(0, Math.min(35, Number(ctxState?.cropTopPct || 0))) / 100;
  const cropBot = Math.max(0, Math.min(45, Number(ctxState?.cropBottomPct || 0))) / 100;
  const sy = srcH * cropTop;
  const sh = Math.max(srcH * 0.25, srcH * (1 - cropTop - cropBot));

  let scale = Math.max(0.5, Math.min(2.5, Number(scene?.zoom || 1)));
  let offsetX = 0;
  const p = Math.max(0, Math.min(1, progress));
  if (motion === 'zoom-in') scale *= 1.02 + p * 0.12;
  else if (motion === 'zoom-out') scale *= 1.14 - p * 0.12;
  else if (motion === 'pan-left') { scale *= 1.12; offsetX = (0.5 - p) * 0.08 * dw; }
  else if (motion === 'pan-right') { scale *= 1.12; offsetX = (p - 0.5) * 0.08 * dw; }

  const rotDeg = Number(scene?.rotation || 0);
  const swapDims = rotDeg === 90 || rotDeg === 270;
  const cover = Math.max((swapDims ? dh : dw) / srcW, (swapDims ? dw : dh) / sh) * scale;
  const rw = srcW * cover, rh = sh * cover;

  ctx.save();
  ctx.translate(dx + dw / 2 + offsetX, dy + dh / 2);
  if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);
  if (scene?.flipH || scene?.flipV) ctx.scale(scene?.flipH ? -1 : 1, scene?.flipV ? -1 : 1);
  ctx.drawImage(source, 0, sy, srcW, sh, -rw / 2, -rh / 2, rw, rh);
  ctx.restore();
}
function drawGradientBackdrop(ctx, w, h, paletteIdx, t) {
  const pal = GRADIENT_PALETTES[Math.abs(paletteIdx || 0) % GRADIENT_PALETTES.length];
  const shift = Math.sin(t * 0.45) * 0.12;
  const g = ctx.createLinearGradient(0, h * shift, w, h * (1 - shift));
  g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.globalAlpha = 0.22;
  const rg = ctx.createRadialGradient(w * (0.3 + Math.sin(t * 0.6) * 0.14), h * 0.35, 10, w * 0.3, h * 0.35, Math.min(w, h) * 0.45);
  rg.addColorStop(0, '#38bdf8'); rg.addColorStop(1, 'transparent');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h); ctx.restore();
}
function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad); ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h); ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad); ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y); ctx.closePath();
}
// Pooled offscreen canvas for silky real-time YCbCr Chroma Key (Green/Blue/Any Color Screen Removal!)
let chromaWorkCanvas = null;
let chromaWorkCtx = null;

function hexToRgb(hex) {
  const clean = String(hex || '#00d900').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(num)) return [0, 217, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}
function rgbToHex(r, g, b) {
  const toH = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}
function rgbToYCbCr(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
}

// Auto-sample the 4 corners of an image/video frame to detect its green/blue/solid background color!
function detectDominantCornerColor(source, srcW, srcH) {
  try {
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(source, 0, 0, 48, 48);
    const d = cx.getImageData(0, 0, 48, 48).data;
    const coords = [[3, 3], [44, 3], [3, 20], [44, 20], [22, 3], [26, 3]];
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    coords.forEach(([px, py]) => {
      const i = (py * 48 + px) * 4;
      sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; cnt += 1;
    });
    if (!cnt) return '#00d900';
    return rgbToHex(sr / cnt, sg / cnt, sb / cnt);
  } catch {
    return '#00d900';
  }
}

async function detectMediaCornerColor(mediaItem) {
  if (!mediaItem?.url) return '#00d900';
  if (mediaItem.kind === 'image') {
    const img = getCachedImage(mediaItem.url);
    if (img && img._kxReady && img.naturalWidth > 0) return detectDominantCornerColor(img, img.naturalWidth, img.naturalHeight);
    return new Promise((resolve) => {
      const im = new Image();
      if (/^https?:\/\//i.test(mediaItem.url)) im.crossOrigin = 'anonymous';
      im.onload = () => resolve(detectDominantCornerColor(im, im.naturalWidth, im.naturalHeight));
      im.onerror = () => resolve('#00d900');
      im.src = mediaItem.url;
    });
  }
  if (mediaItem.kind === 'video') {
    const v = getCachedVideo(mediaItem);
    if (v && v.readyState >= 2 && v.videoWidth > 0) return detectDominantCornerColor(v, v.videoWidth, v.videoHeight);
  }
  return '#00d900';
}

function getChromaKeyedCanvas(source, srcW, srcH, sc, maxEdge = 560) {
  if (!source || !srcW || !srcH) return null;
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const cw = Math.max(32, Math.round(srcW * scale));
  const ch = Math.max(32, Math.round(srcH * scale));
  if (!chromaWorkCanvas) {
    chromaWorkCanvas = document.createElement('canvas');
    chromaWorkCtx = chromaWorkCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (chromaWorkCanvas.width !== cw) chromaWorkCanvas.width = cw;
  if (chromaWorkCanvas.height !== ch) chromaWorkCanvas.height = ch;
  if (!chromaWorkCtx) return null;

  try {
    chromaWorkCtx.clearRect(0, 0, cw, ch);
    chromaWorkCtx.drawImage(source, 0, 0, cw, ch);
    const imgData = chromaWorkCtx.getImageData(0, 0, cw, ch);
    const data = imgData.data;

    const [kr, kg, kb] = hexToRgb(sc.chromaColor || '#00d900');
    const [ky, kcb, kcr] = rgbToYCbCr(kr, kg, kb);
    const maxChroma = Math.max(kr, kg, kb) - Math.min(kr, kg, kb);
    const isNeutralKey = maxChroma < 38; // White/black/gray screen fallback uses luminance+RGB distance
    const isGreenKey = !isNeutralKey && kg >= kr && kg >= kb;
    const isBlueKey = !isNeutralKey && kb > kr && kb > kg;

    const sim = Math.max(0.05, Math.min(0.75, Number(sc.chromaSimilarity ?? 0.34)));
    const smooth = Math.max(0.02, Math.min(0.45, Number(sc.chromaSmoothness ?? 0.14)));
    const spillAmt = Math.max(0, Math.min(1, Number(sc.chromaSpill ?? 0.4)));
    const threshLow = isNeutralKey ? sim * 185 : sim * 115;
    const threshSpan = Math.max(4, isNeutralKey ? smooth * 160 : smooth * 105);

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      let dist;
      if (isNeutralKey) {
        const dr = r - kr, dg = g - kg, db = b - kb;
        dist = Math.sqrt(dr * dr + dg * dg + db * db);
      } else {
        const [py, pcb, pcr] = rgbToYCbCr(r, g, b);
        const dc = Math.hypot(pcb - kcb, pcr - kcr);
        const dy = Math.abs(py - ky) * 0.14;
        dist = dc + dy;
      }

      if (dist <= threshLow) {
        data[i + 3] = 0;
      } else if (dist < threshLow + threshSpan) {
        const alpha = (dist - threshLow) / threshSpan;
        data[i + 3] = Math.round(data[i + 3] * alpha * alpha * (3 - 2 * alpha));
        if (spillAmt > 0.01) {
          if (isGreenKey && g > Math.max(r, b)) {
            data[i + 1] = Math.round(g - (g - Math.max(r, b)) * Math.min(1, spillAmt + (1 - alpha) * 0.45));
          } else if (isBlueKey && b > Math.max(r, g)) {
            data[i + 2] = Math.round(b - (b - Math.max(r, g)) * Math.min(1, spillAmt + (1 - alpha) * 0.45));
          }
        }
      } else if (spillAmt > 0.05) {
        // Subtle foreground edge despill to remove green/blue bounce halo
        if (isGreenKey && g > Math.max(r, b) + 12) {
          data[i + 1] = Math.round(g - (g - Math.max(r, b)) * spillAmt * 0.42);
        } else if (isBlueKey && b > Math.max(r, g) + 12) {
          data[i + 2] = Math.round(b - (b - Math.max(r, g)) * spillAmt * 0.42);
        }
      }
    }
    chromaWorkCtx.putImageData(imgData, 0, 0);
    return chromaWorkCanvas;
  } catch {
    if (ctxState && !ctxState.chromaWarned) {
      ctxState.chromaWarned = true;
      showToast('This remote link blocks background removal. Copy/upload the image or video directly!', 'err');
    }
    return null;
  }
}

function drawChromaBackdrop(ctx, w, h, sc, t, progress) {
  const mode = ctxState?.chromaBgMode || 'gradient';
  ctx.save();
  ctx.filter = 'none';
  if (mode === 'color') {
    ctx.fillStyle = ctxState?.chromaBgColor || '#0f172a';
    ctx.fillRect(0, 0, w, h);
  } else if (mode === 'black') {
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
  } else if (mode === 'media' && ctxState?.chromaBgMediaId) {
    const bgMedia = ctxState.media.find((m) => m.id === ctxState.chromaBgMediaId);
    let drewBg = false;
    if (bgMedia?.kind === 'video') {
      const bv = getCachedVideo(bgMedia);
      if (bv && bv.readyState >= 2 && bv.videoWidth > 0) {
        drawCoverMedia(ctx, bv, bv.videoWidth, bv.videoHeight, 0, 0, w, h, 'static', progress);
        drewBg = true;
      }
    } else if (bgMedia?.kind === 'image') {
      const bi = getCachedImage(bgMedia.url);
      if (bi && bi._kxReady && bi.naturalWidth > 0) {
        drawCoverMedia(ctx, bi, bi.naturalWidth, bi.naturalHeight, 0, 0, w, h, 'zoom-in', progress);
        drewBg = true;
      }
    }
    if (!drewBg) drawGradientBackdrop(ctx, w, h, sc.paletteIdx ?? 0, t);
  } else {
    drawGradientBackdrop(ctx, w, h, sc.paletteIdx ?? 0, t);
  }
  ctx.restore();
}

function drawSceneVisual(ctx, w, h, sc, t, progress, offsetX = 0, offsetY = 0, extraScale = 1, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  if (offsetX !== 0 || offsetY !== 0 || extraScale !== 1) {
    ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
    ctx.scale(extraScale, extraScale);
    ctx.translate(-w / 2, -h / 2);
  }
  const vis = resolveSceneVisual(sc);
  const useChroma = Boolean(sc?.chromaEnabled && vis);
  const isExportRes = Math.max(w, h) >= 1300;

  if (useChroma) {
    drawChromaBackdrop(ctx, w, h, sc, t, progress);
  }

  const fullFilter = buildColorFilterString();
  if (fullFilter && fullFilter !== 'none') {
    try { ctx.filter = fullFilter; } catch {}
  }

  let drew = false;
  if (vis?.type === 'video' && vis.media) {
    const v = getCachedVideo(vis.media);
    if (v && v.readyState >= 2 && v.videoWidth > 0) {
      const src = useChroma ? (getChromaKeyedCanvas(v, v.videoWidth, v.videoHeight, sc, isExportRes ? 900 : 540) || v) : v;
      drawCoverMedia(ctx, src, src.width || v.videoWidth, src.height || v.videoHeight, 0, 0, w, h, sc.motion, progress, sc);
      drew = true;
    }
  } else if (vis?.type === 'image' && vis.url) {
    const img = getCachedImage(vis.url);
    if (img && img._kxReady && img.naturalWidth > 0) {
      const src = useChroma ? (getChromaKeyedCanvas(img, img.naturalWidth, img.naturalHeight, sc, isExportRes ? 960 : 600) || img) : img;
      drawCoverMedia(ctx, src, src.width || img.naturalWidth, src.height || img.naturalHeight, 0, 0, w, h, sc.motion, progress, sc);
      drew = true;
    }
  }
  if (!drew && !useChroma) drawGradientBackdrop(ctx, w, h, sc.paletteIdx ?? 0, t);
  ctx.restore();
}

// Tasteful agency-grade motion graphics overlays: vignette, light-leak sweep & deterministic floating bokeh dots
function drawProMotionAtmosphere(ctx, w, h, t, proLook, localT, sceneDur) {
  if (!proLook || proLook === 'clean') return;
  ctx.save();
  // Soft cinematic vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, proLook === 'cinematic' ? 'rgba(0,0,0,0.46)' : 'rgba(4,9,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal light-leak sweep on scene entry (first 0.9s)
  if (localT < 0.9 && sceneDur > 1) {
    const sp = localT / 0.9;
    const lx = -w * 0.4 + sp * w * 1.8;
    const sweep = ctx.createLinearGradient(lx - w * 0.18, 0, lx + w * 0.18, h * 0.6);
    const col = proLook === 'neon' ? '56,189,248' : proLook === 'cinematic' ? '251,191,36' : '168,85,247';
    sweep.addColorStop(0, `rgba(${col},0)`);
    sweep.addColorStop(0.5, `rgba(${col},${((1 - sp) * 0.22).toFixed(3)})`);
    sweep.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, w, h);
  }

  // Deterministic floating bokeh particles (modern / neon)
  if (proLook === 'modern' || proLook === 'neon') {
    const count = 12;
    for (let i = 0; i < count; i += 1) {
      const seed = i * 97.31;
      const px = ((Math.sin(seed + t * (0.18 + (i % 3) * 0.05)) * 0.5 + 0.5) * 0.92 + 0.04) * w;
      const py = (((i / count) - t * (0.045 + (i % 4) * 0.012)) % 1 + 1) % 1 * h;
      const r = Math.max(2, (Math.min(w, h) * (0.004 + (i % 3) * 0.0028)));
      const a = 0.12 + (Math.sin(t * 1.8 + seed) * 0.5 + 0.5) * 0.22;
      ctx.fillStyle = proLook === 'neon'
        ? (i % 2 === 0 ? `rgba(56,189,248,${a.toFixed(3)})` : `rgba(192,132,252,${a.toFixed(3)})`)
        : `rgba(255,255,255,${(a * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Scroll-stopping animated Hook Title (first ~3.2s of video)
function drawOpeningHook(ctx, w, h, t, totalDur) {
  const hook = String(ctxState?.hookText || '').trim();
  if (!hook) return;
  const hookDur = Math.min(3.3, Math.max(1.8, totalDur * 0.28));
  if (t > hookDur) return;

  const enterP = Math.min(1, t / 0.34);
  const exitP = t > hookDur - 0.38 ? Math.max(0, (hookDur - t) / 0.38) : 1;
  const spring = 1 - Math.pow(1 - enterP, 3) + Math.sin(enterP * Math.PI) * 0.08 * (1 - enterP);
  const alpha = Math.max(0, Math.min(1, enterP * 1.4) * exitP);
  const isWide = w > h;
  const fontSize = Math.round((isWide ? h * 0.072 : w * 0.072));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${fontSize}px "Hind Siliguri", "Space Grotesk", "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const maxW = w * (isWide ? 0.78 : 0.86);
  const words = hook.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  words.forEach((wd) => {
    const test = cur ? `${cur} ${wd}` : wd;
    if (cur && ctx.measureText(test).width > maxW) { lines.push(cur); cur = wd; }
    else cur = test;
  });
  if (cur) lines.push(cur);

  const lineH = fontSize * 1.26;
  const totalH = lines.length * lineH;
  const boxW = Math.min(maxW + fontSize * 0.9, Math.max(...lines.map((l) => ctx.measureText(l).width)) + fontSize * 1.0);
  const boxH = totalH + fontSize * 0.68;
  const cx = w / 2;
  const cy = h * (isWide ? 0.24 : 0.22);

  ctx.translate(cx, cy + (1 - enterP) * 26);
  ctx.scale(0.86 + 0.14 * spring, 0.86 + 0.14 * spring);

  // Clean glass card + accent bar sweep
  const accent = ctxState?.hookColor || '#7c3aed';
  ctx.fillStyle = 'rgba(7, 13, 28, 0.82)';
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, fontSize * 0.34);
  ctx.fill();
  ctx.stroke();

  // Animated glowing top accent bar
  const barW = boxW * Math.min(1, t / 0.45);
  ctx.fillStyle = accent;
  drawRoundedRect(ctx, -barW / 2, -boxH / 2, barW, Math.max(5, fontSize * 0.11), 99);
  ctx.fill();

  lines.forEach((ln, i) => {
    const ly = -totalH / 2 + lineH * (i + 0.5) + fontSize * 0.04;
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.fillText(ln, 0, ly);
  });
  ctx.restore();
}

// Sudden mid-scene Kinetic Motion Graphic Callout ("50% OFF", "STEP 1", "PRO TIP", key phrase!)
function drawKineticCallout(ctx, w, h, sc, localT, sceneDur) {
  const txt = String(sc?.overlayText || '').trim();
  const anim = sc?.overlayAnim || 'pop';
  if (!txt || anim === 'none' || sceneDur < 1.1) return;
  const start = 0.22;
  const end = Math.max(start + 0.9, sceneDur - 0.18);
  if (localT < start || localT > end) return;

  const tIn = Math.min(1, (localT - start) / 0.28);
  const tOut = localT > end - 0.25 ? Math.max(0, (end - localT) / 0.25) : 1;
  const ease = 1 - Math.pow(1 - tIn, 3);
  const bounce = ease + Math.sin(tIn * Math.PI) * 0.12 * (1 - ease);
  const alpha = Math.max(0, Math.min(1, tIn * 2.2) * tOut);

  const isWide = w > h;
  const fontSize = Math.round((isWide ? h * 0.056 : w * 0.054));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${fontSize}px "Hind Siliguri", "Space Grotesk", "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const tw = Math.min(w * 0.82, ctx.measureText(txt).width);
  const padX = fontSize * 0.56;
  const padY = fontSize * 0.34;
  const bw = tw + padX * 2;
  const bh = fontSize + padY * 2;
  const cx = w / 2;
  const cy = h * (ctxState?.captionPos === 'top' ? 0.44 : (isWide ? 0.24 : 0.29));

  // Avoid visual clash if opening hook is simultaneously showing on scene 0
  const hookShowing = Boolean(String(ctxState?.hookText || '').trim()) && ctxState.scenes[0]?.id === sc.id && localT < 3.2;
  if (hookShowing) { ctx.restore(); return; }

  const hl = ctxState?.highlightColor || '#FACC15';
  const accent = ctxState?.hookColor || '#7c3aed';

  let tx = 0, ty = 0, scF = 1;
  if (anim === 'pop') scF = 0.68 + 0.32 * bounce;
  else if (anim === 'slide-up') ty = (1 - ease) * 34;
  else if (anim === 'wipe') tx = (1 - ease) * -56;

  // Expanding geometric accent ring right on pop entrance!
  if (tIn < 0.95 && ctxState?.proLook !== 'clean') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = hl;
    ctx.globalAlpha = (1 - tIn) * 0.55;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(bw, bh) * (0.28 + ease * 0.35), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(cx + tx, cy + ty);
  ctx.scale(scF, scF);

  if (anim === 'badge') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(txt, 0, 1);
  } else {
    ctx.fillStyle = 'rgba(10, 16, 34, 0.86)';
    ctx.strokeStyle = hl;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, fontSize * 0.28);
    ctx.fill();
    ctx.stroke();
    // Accent corner slash bar
    ctx.fillStyle = hl;
    drawRoundedRect(ctx, -bw / 2, -bh / 2, Math.max(7, fontSize * 0.14), bh, fontSize * 0.2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(txt, fontSize * 0.06, 1);
  }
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
  ctx.font = `800 ${baseFontSize}px "Hind Siliguri", "Plus Jakarta Sans", "Space Grotesk", sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const chunkSize = isWide ? 8 : 5;
  const sliceStart = (resolvedActive >= 0 ? Math.floor(resolvedActive / chunkSize) : 0) * chunkSize;
  const visible = words.slice(sliceStart, sliceStart + chunkSize);

  const spaceW = ctx.measureText(' ').width + baseFontSize * 0.14;
  const lines = [];
  let line = [], lineW = 0;
  visible.forEach((wd, i) => {
    const ww = ctx.measureText(wd.word).width;
    if (line.length && lineW + ww > maxWidth) { lines.push({ items: line, width: lineW }); line = []; lineW = 0; }
    line.push({ word: wd.word, width: ww, start: wd.start, end: wd.end, isActive: sliceStart + i === resolvedActive });
    lineW += ww + spaceW;
  });
  if (line.length) lines.push({ items: line, width: Math.max(0, lineW - spaceW) });

  const lineH = baseFontSize * 1.42;
  const totalH = lines.length * lineH;
  const anchorY = ctxState.captionPos === 'top' ? h * 0.18 + totalH / 2
    : ctxState.captionPos === 'center' ? h * 0.52
      : h * (isWide ? 0.82 : 0.77);

  const style = ctxState.captionStyle;
  const hl = ctxState.highlightColor || '#FACC15';

  if (style === 'cinema-box') {
    const maxLineW = Math.max(...lines.map((l) => l.width));
    const padX = baseFontSize * 0.55, padY = baseFontSize * 0.3;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    drawRoundedRect(ctx, (w - maxLineW) / 2 - padX, anchorY - totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2, baseFontSize * 0.35);
    ctx.fill(); ctx.stroke(); ctx.restore();
  }

  lines.forEach((ln, li) => {
    const y = anchorY - totalH / 2 + lineH * (li + 0.5);
    let x = (w - ln.width) / 2;
    ln.items.forEach((it) => {
      ctx.save();
      const wordP = Math.max(0, Math.min(1, (t - it.start) / Math.max(0.12, it.end - it.start)));
      const springPop = 1 + Math.sin(Math.min(1, wordP * 1.6) * Math.PI) * 0.14;
      if (it.isActive && style === 'neon-pill') {
        ctx.translate(x + it.width / 2, y);
        ctx.scale(springPop * 0.98, springPop * 0.98);
        const px = baseFontSize * 0.22, ph = baseFontSize * 1.18;
        ctx.fillStyle = hl;
        drawRoundedRect(ctx, -it.width / 2 - px, -ph / 2, it.width + px * 2, ph, baseFontSize * 0.26);
        ctx.fill();
        ctx.fillStyle = '#081024';
        ctx.fillText(it.word, -it.width / 2, 0);
      } else if (it.isActive && (style === 'hormozi' || style === 'cinema-box')) {
        ctx.translate(x + it.width / 2, y);
        const pop = style === 'hormozi' ? springPop * 1.06 : 1.05;
        ctx.scale(pop, pop);
        ctx.lineWidth = Math.max(5, baseFontSize * 0.16); ctx.lineJoin = 'round';
        ctx.strokeStyle = '#000000'; ctx.strokeText(it.word, -it.width / 2, 0);
        ctx.fillStyle = hl; ctx.fillText(it.word, -it.width / 2, 0);
      } else if (it.isActive && style === 'minimal') {
        ctx.fillStyle = hl; ctx.shadowColor = 'rgba(0,0,0,0.88)'; ctx.shadowBlur = 10;
        ctx.fillText(it.word, x, y);
      } else {
        if (style === 'hormozi' || style === 'neon-pill') {
          ctx.lineWidth = Math.max(4, baseFontSize * 0.14); ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(0,0,0,0.92)'; ctx.strokeText(it.word, x, y);
        } else {
          ctx.shadowColor = 'rgba(0,0,0,0.82)'; ctx.shadowBlur = 8;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(it.word, x, y);
      }
      ctx.restore();
      x += it.width + spaceW;
    });
  });
}

function drawUserLogo(ctx, w, h) {
  if (!ctxState?.logoUrl) return;
  const img = getCachedImage(ctxState.logoUrl);
  if (!img || !img._kxReady || !img.naturalWidth) return;
  const maxW = Math.min(w, h) * (ctxState.logoScale || 0.13);
  const ratio = img.naturalHeight / img.naturalWidth;
  const lw = maxW;
  const lh = lw * ratio;
  const pad = Math.round(Math.min(w, h) * 0.045);
  let x = w - lw - pad, y = pad;
  if (ctxState.logoPos === 'top-left') { x = pad; y = pad; }
  else if (ctxState.logoPos === 'bottom-left') { x = pad; y = h - lh - pad; }
  else if (ctxState.logoPos === 'bottom-right') { x = w - lw - pad; y = h - lh - pad; }
  ctx.save();
  ctx.globalAlpha = Math.max(0.1, Math.min(1, ctxState.logoOpacity ?? 0.92));
  ctx.drawImage(img, x, y, lw, lh);
  ctx.restore();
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
  if (!scenes.length) { drawGradientBackdrop(ctx, w, h, 0, t); return; }

  let idx = scenes.findIndex((s) => t >= s.startSec && t < s.endSec);
  if (idx < 0) idx = t >= scenes[scenes.length - 1].endSec ? scenes.length - 1 : 0;
  const sc = scenes[idx];
  const dur = Math.max(0.2, sc.endSec - sc.startSec);
  const localT = Math.max(0, Math.min(dur, t - sc.startSec));
  const progress = localT / dur;

  const transDur = sc.transition === 'cut' ? 0 : Math.min(0.48, dur * 0.28);
  const prevSc = idx > 0 ? scenes[idx - 1] : null;
  if (prevSc && transDur > 0 && localT < transDur) {
    const tp = localT / transDur;
    const ease = 1 - Math.pow(1 - tp, 3);
    if (sc.transition === 'slide-left') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, -w * ease, 0, 1, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, w * (1 - ease), 0, 1, 1);
    } else if (sc.transition === 'whip') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, -w * ease * 1.15, 0, 1.08, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, w * (1 - ease) * 1.15, 0, 1.08, 1);
      ctx.save();
      ctx.fillStyle = `rgba(255,255,255,${(Math.sin(tp * Math.PI) * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (sc.transition === 'iris') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, 0, 1, 1);
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.hypot(w, h) * 0.55 * ease, 0, Math.PI * 2);
      ctx.clip();
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, 0, 1.1 - ease * 0.1, 1);
      ctx.restore();
    } else if (sc.transition === 'slide-up') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, -h * ease, 1, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, h * (1 - ease), 1, 1);
    } else if (sc.transition === 'zoom') {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, 0, 1 + ease * 0.28, 1 - ease);
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, 0, 1.18 - ease * 0.18, ease);
    } else if (sc.transition === 'flash') {
      drawSceneVisual(ctx, w, h, tp < 0.5 ? prevSc : sc, t, tp < 0.5 ? 1 : progress, 0, 0, 1, 1);
      ctx.save(); ctx.fillStyle = `rgba(255,255,255,${Math.sin(tp * Math.PI) * 0.85})`; ctx.fillRect(0, 0, w, h); ctx.restore();
    } else {
      drawSceneVisual(ctx, w, h, prevSc, t, 1, 0, 0, 1, 1);
      drawSceneVisual(ctx, w, h, sc, t, progress, 0, 0, 1, ease);
    }
  } else {
    drawSceneVisual(ctx, w, h, sc, t, progress);
  }

  // Pro atmosphere (vignette, light sweep, floating bokeh dots — NO watermark, NO progress bar!)
  drawProMotionAtmosphere(ctx, w, h, t, ctxState.proLook, localT, dur);

  // Sharp animated Vector Motion-Graphics Layer (infinite 1080p/4K crispness!)
  drawVectorGraphicLayer(ctx, w, h, sc, t, localT, dur);

  // Subtle bottom readability gradient OR Vector Bottom Cover Shape (hides old baked-in text!)
  drawBottomCoverShape(ctx, w, h);

  // User's own uploaded brand logo only (never forced!)
  drawUserLogo(ctx, w, h);

  // Scroll-stopping Opening Hook Card + Mid-Scene Kinetic Callout Pop-Ups
  drawOpeningHook(ctx, w, h, t, getTotalDuration());
  drawKineticCallout(ctx, w, h, sc, localT, dur);

  // Active Word Spring-Pop Captions
  drawActiveWordCaptions(ctx, w, h, sc, t);
}

// Vector Lower-Third / Cover Shape over bottom area to hide old subtitles & frame new captions cleanly
function drawBottomCoverShape(ctx, w, h) {
  const style = ctxState?.bottomBandStyle || 'none';
  const pct = Math.max(10, Math.min(42, Number(ctxState?.bottomBandHeightPct || 22))) / 100;
  const bandH = h * pct;
  const y = h - bandH;
  const col = ctxState?.bottomBandColor || '#070d1c';
  const accent = ctxState?.hookColor || '#7c3aed';
  const hl = ctxState?.highlightColor || '#FACC15';

  ctx.save();
  if (style === 'solid') {
    ctx.fillStyle = col;
    ctx.fillRect(0, y, w, bandH);
    ctx.fillStyle = accent;
    ctx.fillRect(0, y, w, Math.max(4, h * 0.005));
  } else if (style === 'accent') {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.94;
    ctx.fillRect(0, y, w, bandH);
    const g = ctx.createLinearGradient(0, y, w, y);
    g.addColorStop(0, accent); g.addColorStop(0.5, hl); g.addColorStop(1, '#0ea5e9');
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, Math.max(6, h * 0.007));
  } else if (style === 'glass') {
    const padX = w * 0.045;
    const padB = h * 0.03;
    const cw = w - padX * 2;
    const ch = bandH * 0.86;
    const cy = h - ch - padB;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, padX, cy, cw, ch, Math.min(28, ch * 0.24));
    ctx.fill();
    ctx.stroke();
  } else if (style === 'gradient') {
    const grad = ctx.createLinearGradient(0, y - bandH * 0.35, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.42, 'rgba(7,13,28,0.86)');
    grad.addColorStop(1, col);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y - bandH * 0.35, w, bandH * 1.35);
  } else {
    // Clean cinema readability fade (default)
    const botGrad = ctx.createLinearGradient(0, h * 0.58, 0, h);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
  }
  ctx.restore();
}

// Built-in Canvas 2D Animated Vector Motion-Graphics Engine (zero downloads, razor-sharp 1080p/4K!)
function drawVectorGraphicLayer(ctx, w, h, sc, t, localT, sceneDur) {
  const fx = sc?.vectorFx || 'none';
  if (fx === 'none' || sceneDur < 0.8) return;
  const enter = Math.min(1, localT / 0.4);
  const ease = 1 - Math.pow(1 - enter, 3);
  const fadeOut = localT > sceneDur - 0.3 ? Math.max(0, (sceneDur - localT) / 0.3) : 1;
  const alpha = ease * fadeOut;
  const unit = Math.min(w, h);
  const hl = ctxState?.highlightColor || '#FACC15';
  const accent = ctxState?.hookColor || '#7c3aed';

  ctx.save();
  ctx.globalAlpha = alpha;

  if (fx === 'sparkles') {
    const drawStar = (cx, cy, r, rot) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const rad = i % 2 === 0 ? r : r * 0.32;
        const ang = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    };
    const pts = [[0.14, 0.24], [0.86, 0.2], [0.18, 0.56], [0.84, 0.52], [0.5, 0.12]];
    pts.forEach(([px, py], i) => {
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 1.4);
      ctx.fillStyle = i % 2 === 0 ? hl : '#38bdf8';
      drawStar(w * px, h * py, unit * (0.022 + (i % 2) * 0.01) * pulse * ease, t * 0.8 + i);
    });
  } else if (fx === 'check-badge') {
    const cx = w * 0.82, cy = h * 0.22, r = unit * 0.072 * (0.5 + 0.5 * ease);
    ctx.fillStyle = '#10b981'; ctx.shadowColor = 'rgba(16,185,129,0.6)'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(5, r * 0.16);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const cp = Math.min(1, Math.max(0, (localT - 0.15) / 0.35));
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
    if (cp < 0.45) {
      const k = cp / 0.45;
      ctx.lineTo(cx - r * 0.42 + r * 0.3 * k, cy + r * 0.02 + r * 0.3 * k);
    } else {
      const k = (cp - 0.45) / 0.55;
      ctx.lineTo(cx - r * 0.12, cy + r * 0.32);
      ctx.lineTo(cx - r * 0.12 + r * 0.58 * k, cy + r * 0.32 - r * 0.62 * k);
    }
    ctx.stroke();
  } else if (fx === 'arrow-up') {
    const sx = w * 0.12, sy = h * 0.62, ex = w * 0.86, ey = h * 0.3;
    const cx = sx + (ex - sx) * ease, cy = sy + (ey - sy) * ease;
    ctx.strokeStyle = hl; ctx.lineWidth = Math.max(6, unit * 0.012); ctx.lineCap = 'round';
    ctx.shadowColor = hl; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(w * 0.48, h * 0.58, cx, cy); ctx.stroke();
    ctx.fillStyle = hl;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(8, unit * 0.018), 0, Math.PI * 2); ctx.fill();
  } else if (fx === 'pulse-ring') {
    const cx = w * 0.5, cy = h * 0.44;
    for (let i = 0; i < 3; i += 1) {
      const rp = ((t * 0.75 + i * 0.33) % 1);
      ctx.strokeStyle = i % 2 === 0 ? accent : '#38bdf8';
      ctx.globalAlpha = (1 - rp) * 0.42 * fadeOut;
      ctx.lineWidth = Math.max(3, unit * 0.006);
      ctx.beginPath(); ctx.arc(cx, cy, unit * (0.08 + rp * 0.34), 0, Math.PI * 2); ctx.stroke();
    }
  } else if (fx === 'bars-wave') {
    const count = 9, bw = unit * 0.016, gap = unit * 0.012;
    const totalW = count * bw + (count - 1) * gap;
    const bx0 = (w - totalW) / 2, by = h * 0.16;
    for (let i = 0; i < count; i += 1) {
      const bh = unit * (0.025 + Math.abs(Math.sin(t * 5.2 + i * 0.65)) * 0.068) * ease;
      ctx.fillStyle = i % 2 === 0 ? hl : '#38bdf8';
      drawRoundedRect(ctx, bx0 + i * (bw + gap), by - bh / 2, bw, bh, bw / 2);
      ctx.fill();
    }
  } else if (fx === 'lightning') {
    const lx = w * 0.84, ly = h * 0.24, s = unit * 0.085 * (0.7 + 0.3 * ease);
    ctx.fillStyle = hl; ctx.shadowColor = hl; ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(lx + s * 0.1, ly - s * 0.55);
    ctx.lineTo(lx - s * 0.36, ly + s * 0.04);
    ctx.lineTo(lx - s * 0.02, ly + s * 0.04);
    ctx.lineTo(lx - s * 0.18, ly + s * 0.58);
    ctx.lineTo(lx + s * 0.36, ly - s * 0.08);
    ctx.lineTo(lx + s * 0.02, ly - s * 0.08);
    ctx.closePath(); ctx.fill();
  } else if (fx === 'hud-frame') {
    const m = unit * (0.085 - 0.025 * ease), len = unit * 0.09;
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = Math.max(4, unit * 0.007); ctx.lineCap = 'square';
    [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m * 2.1, 1, -1], [w - m, h - m * 2.1, -1, -1]].forEach(([px, py, dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(px + dx * len, py); ctx.lineTo(px, py); ctx.lineTo(px, py + dy * len); ctx.stroke();
    });
  } else if (fx === 'price-tag') {
    const cx = w * 0.18, cy = h * 0.22;
    ctx.translate(cx, cy); ctx.rotate(-0.18 + Math.sin(t * 2.6) * 0.04); ctx.scale(ease, ease);
    ctx.fillStyle = '#ef4444'; ctx.shadowColor = 'rgba(239,68,68,0.5)'; ctx.shadowBlur = 16;
    drawRoundedRect(ctx, -unit * 0.08, -unit * 0.042, unit * 0.16, unit * 0.084, unit * 0.018);
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-unit * 0.052, 0, unit * 0.01, 0, Math.PI * 2); ctx.fill();
    ctx.font = `900 ${Math.round(unit * 0.032)}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('HOT', unit * 0.012, 1);
  }
  ctx.restore();
}

// ---------- PLAYBACK & SYNC ----------
function syncVideoElements(t, playing) {
  if (!ctxState) return;
  const scenes = ctxState.scenes;
  let activeIdx = scenes.findIndex((s) => t >= s.startSec && t < s.endSec);
  if (activeIdx < 0) activeIdx = 0;
  const activeSc = scenes[activeIdx];
  const activeVis = resolveSceneVisual(activeSc);
  const activeUrl = activeVis?.type === 'video' ? activeVis.url : '';
  const chromaBgMedia = ctxState.chromaBgMode === 'media' && ctxState.chromaBgMediaId
    ? ctxState.media.find((m) => m.id === ctxState.chromaBgMediaId && m.kind === 'video')
    : null;
  const chromaBgUrl = chromaBgMedia?.url || '';
  if (chromaBgMedia) getCachedVideo(chromaBgMedia);

  ctxState.videoCache.forEach((v, url) => {
    const shouldMute = Boolean(ctxState.muteVideoAudio) || !ctxState.exportAudio || url === chromaBgUrl;
    v.muted = shouldMute;
    v.volume = shouldMute ? 0 : 1;
    if (url === activeUrl) {
      const spd = Math.max(0.25, Math.min(2.5, Number(activeSc?.speed || 1)));
      if (Math.abs((v.playbackRate || 1) - spd) > 0.01) { try { v.playbackRate = spd; } catch {} }
      const offset = Math.max(0, Number(activeSc?.clipStartSec || 0));
      const localT = offset + Math.max(0, t - (activeSc?.startSec || 0)) * spd;
      const desired = v.duration > 0 ? localT % v.duration : localT;
      if (Math.abs((v.currentTime || 0) - desired) > 0.35) { try { v.currentTime = desired; } catch {} }
      if (playing && v.paused) v.play().catch(() => {});
      if (!playing && !v.paused) v.pause();
    } else if (url === chromaBgUrl) {
      if (Math.abs((v.playbackRate || 1) - 1) > 0.01) { try { v.playbackRate = 1; } catch {} }
      const desired = v.duration > 0 ? t % v.duration : t;
      if (Math.abs((v.currentTime || 0) - desired) > 0.45) { try { v.currentTime = desired; } catch {} }
      if (playing && v.paused) v.play().catch(() => {});
      if (!playing && !v.paused) v.pause();
    } else if (!v.paused) {
      v.pause();
    }
  });
}

function updatePlayheadUi() {
  if (!ctxState) return;
  const total = Math.max(0.1, getTotalDuration());
  const pct = Math.max(0, Math.min(100, (ctxState.currentTime / total) * 100));
  const ph = document.getElementById('cutix-tl-playhead');
  if (ph) ph.style.left = `${pct}%`;
  const timeLbl = document.getElementById('cutix-time-label');
  if (timeLbl) timeLbl.textContent = `${fmtTime(ctxState.currentTime)} / ${fmtTime(total)}`;
  const scrubber = document.getElementById('cutix-scrubber');
  if (scrubber) { scrubber.max = String(total.toFixed(2)); scrubber.value = String(Math.min(total, ctxState.currentTime).toFixed(2)); }
  const playBtn = document.getElementById('cutix-btn-play');
  if (playBtn) {
    playBtn.innerHTML = ctxState.playing
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg><span>Pause</span>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg><span>Play</span>`;
  }
}

function stopPlayback() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  if (!ctxState) return;
  ctxState.playing = false;
  if (ctxState.audioEl) { try { ctxState.audioEl.pause(); } catch {} }
  stopBgm();
  syncVideoElements(ctxState.currentTime, false);
  updatePlayheadUi();
}

function startPlayback(fromStart = false) {
  if (!ctxState) return;
  const total = getTotalDuration();
  if (total <= 0) return;
  if (fromStart || ctxState.currentTime >= total - 0.05) ctxState.currentTime = 0;
  ctxState.playing = true;
  ctxState.lastTickMs = performance.now();

  if (ctxState.audioEl && ctxState.audioUrl) {
    ctxState.audioEl.volume = Math.max(0, Math.min(1, ctxState.voiceVolume));
    try { ctxState.audioEl.currentTime = Math.min(ctxState.currentTime, ctxState.audioEl.duration || ctxState.currentTime); } catch {}
    ctxState.audioEl.play().catch(() => {});
  }
  const ac = ensureAudioGraph();
  if (ac && ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005) startBgm(ac, ac.destination, ctxState.bgmMood, ctxState.bgmVolume);
  syncVideoElements(ctxState.currentTime, true);
  updatePlayheadUi();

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
      renderCanvasFrame(endDur);
      updatePlayheadUi();
      stopPlayback();
      return;
    }
    syncVideoElements(ctxState.currentTime, true);
    renderCanvasFrame(ctxState.currentTime);
    updatePlayheadUi();
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

// ---------- PRO HELPERS: SILENT CLEAR, PRESET APPLY, SPLIT AT PLAYHEAD & STOCK METADATA ----------
function clearAllProjectAudio(keepMode = false) {
  if (!ctxState) return;
  stopPlayback();
  if (ctxState.audioUrl && ctxState.audioSource === 'tts') { try { URL.revokeObjectURL(ctxState.audioUrl); } catch {} }
  ctxState.audioUrl = '';
  ctxState.audioBlob = null;
  ctxState.audioDuration = 0;
  ctxState.audioSource = '';
  if (ctxState.audioEl) { try { ctxState.audioEl.pause(); ctxState.audioEl.removeAttribute('src'); ctxState.audioEl.load(); } catch {} }
  ctxState.muteVideoAudio = true;
  ctxState.bgmMood = 'none';
  ctxState.exportAudio = false;
  if (!keepMode) ctxState.voiceMode = 'none';
}

function applyExportPreset(presetId, silentToast = false) {
  if (!ctxState) return;
  const p = EXPORT_PRESETS.find((x) => x.id === presetId);
  if (!p) return;
  ctxState.exportPreset = p.id;
  if (p.aspect) ctxState.aspect = p.aspect;
  if (p.res) ctxState.exportRes = p.res;
  if (p.fps) ctxState.exportFps = p.fps;
  if (p.bitrateMbps) ctxState.exportBitrateMbps = p.bitrateMbps;
  if (p.format) ctxState.exportFormat = p.format;
  if (p.silent) {
    clearAllProjectAudio(false);
  } else if (p.id !== 'custom') {
    ctxState.exportAudio = true;
  }
  if (p.cleanStock) {
    ctxState.captionStyle = 'none';
    ctxState.proLook = 'clean';
    ctxState.hookText = '';
    ctxState.bottomBandStyle = 'none';
    if (ctxState.logoUrl) { try { URL.revokeObjectURL(ctxState.logoUrl); } catch {} ctxState.logoUrl = ''; ctxState.logoName = ''; }
    ctxState.scenes.forEach((sc) => {
      sc.overlayText = '';
      sc.vectorFx = 'none';
      sc.motion = 'static';
      sc.transition = 'cut';
      sc.hasExactTiming = false;
    });
    // Preserve true clip length when prepping a single stock video!
    if (ctxState.scenes.length === 1 && ctxState.scenes[0].mediaId) {
      const m = ctxState.media.find((x) => x.id === ctxState.scenes[0].mediaId);
      if (m?.kind === 'video' && m.duration >= 5) {
        const stockDur = Math.min(60, m.duration);
        ctxState.scenes[0].startSec = 0;
        ctxState.scenes[0].endSec = Number(stockDur.toFixed(2));
        ctxState.scenes[0].hasExactTiming = true;
      }
    }
    recomputeTimings(0);
  }
  savePrefs();
  if (!silentToast) showToast(`Applied ${p.label} (${ctxState.exportRes} · ${ctxState.exportFps}fps · ${ctxState.exportBitrateMbps} Mbps${p.silent ? ' · Silent' : ''})!`, 'ok');
}

function splitSelectedSceneAtPlayhead() {
  if (!ctxState?.scenes?.length) return;
  const idx = ctxState.selectedSceneIdx;
  const sc = ctxState.scenes[idx];
  if (!sc) return;
  const minPart = 0.7;
  const dur = sc.endSec - sc.startSec;
  if (dur < minPart * 2) return showToast('Scene is too short to split.', 'info');
  const t = ctxState.currentTime;
  const splitT = (t > sc.startSec + minPart && t < sc.endSec - minPart) ? t : (sc.startSec + dur / 2);
  const firstDur = splitT - sc.startSec;
  const spd = Number(sc.speed || 1);
  const rightCopy = {
    ...sc,
    id: `sc_sp_${Date.now()}`,
    startSec: Number(splitT.toFixed(3)),
    endSec: sc.endSec,
    clipStartSec: Number(((Number(sc.clipStartSec) || 0) + firstDur * spd).toFixed(2)),
    hasExactTiming: Boolean(sc.hasExactTiming),
    words: [],
  };
  sc.endSec = Number(splitT.toFixed(3));
  ctxState.scenes.splice(idx + 1, 0, rightCopy);
  ctxState.selectedSceneIdx = idx + 1;
  recomputeTimings(ctxState.audioDuration || 0);
  renderUi();
  showToast(`✂ Split into Scene #${idx + 1} & #${idx + 2}!`, 'ok');
}

async function generateStockMetadataOnly() {
  if (!ctxState) return;
  if (!ctxState.apiKey) { ctxState.apiPanelOpen = true; renderUi(); return showToast('Paste your API Key first.', 'err'); }
  const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
  if (!visuals.length && !ctxState.briefText.trim()) return showToast('Upload a video or image first to generate Adobe Stock metadata.', 'info');
  await runBusy('Generating Adobe Stock Title & 40 SEO Keywords...', async () => {
    const parts = [];
    if (visuals[0]) {
      const frames = await sampleMediaFramesBase64(visuals[0], 3);
      frames.forEach((fr, i) => {
        parts.push({ text: `Frame ${i + 1}:` });
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: fr.b64 } });
      });
    }
    parts.push({
      text: `You are an Adobe Stock Contributor SEO specialist. Based strictly on the attached visual frames${ctxState.briefText.trim() ? ` and user note "${ctxState.briefText.trim()}"` : ''}, generate commercial-ready Adobe Stock video metadata in English.
Return STRICT JSON:
{
  "title": "Concise descriptive English title (50–120 chars, NO brand names or trademarks)",
  "category": "Best matching Adobe Stock category name (e.g. Technology, Business, Nature, Lifestyle)",
  "keywords": "35 to 40 high-ranking comma-separated English keywords ordered most important first"
}`,
    });
    const { text } = await callGeminiText(parts, true);
    const parsed = parseJsonSafe(text);
    if (parsed?.title || parsed?.keywords) {
      ctxState.stockMeta = {
        title: String(parsed.title || '').trim(),
        category: String(parsed.category || 'Technology').trim(),
        keywords: String(parsed.keywords || '').trim(),
      };
      showToast('Adobe Stock Title & Keywords ready to copy!', 'ok');
    }
  });
}

// ---------- EXPORT VIDEO (Real Resolution / FPS / Bitrate Mbps / MP4-WebM / True Silent Mode!) ----------
async function exportEditedVideo() {
  if (!ctxState || ctxState.exporting) return;
  const total = getTotalDuration();
  if (total < 0.5) return showToast('Add at least one scene before exporting.', 'err');
  stopPlayback();

  const dims = computeExportDimensions(ctxState.aspect, ctxState.exportRes || '1080p');
  const targetFps = [24, 25, 30, 60].includes(Number(ctxState.exportFps)) ? Number(ctxState.exportFps) : 30;
  const targetMbps = Math.max(2, Math.min(80, Number(ctxState.exportBitrateMbps || 12)));
  const includeAudio = Boolean(ctxState.exportAudio && (ctxState.audioUrl || (ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005)));

  const expCanvas = document.createElement('canvas');
  expCanvas.width = dims.w;
  expCanvas.height = dims.h;
  if (typeof expCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    return showToast('Your browser does not support video export. Try Chrome or Edge.', 'err');
  }

  exportCancelled = false;
  ctxState.exporting = true;
  ctxState.exportProgress = 0;
  ctxState.exportLabel = `Preparing ${dims.w}×${dims.h} · ${targetFps}fps · ${targetMbps} Mbps${includeAudio ? '' : ' · Silent'}...`;
  renderUi();

  let exportAudioCtx = null;
  try {
    const canvasStream = expCanvas.captureStream(targetFps);
    const tracks = [...canvasStream.getVideoTracks()];
    const AC = window.AudioContext || window.webkitAudioContext;
    let expAudioEl = null;
    if (includeAudio && AC) {
      exportAudioCtx = new AC();
      await exportAudioCtx.resume().catch(() => {});
      const dest = exportAudioCtx.createMediaStreamDestination();
      if (ctxState.audioUrl) {
        expAudioEl = new Audio(ctxState.audioUrl);
        expAudioEl.crossOrigin = 'anonymous';
        expAudioEl.volume = Math.max(0, Math.min(1, ctxState.voiceVolume));
        await new Promise((r) => { expAudioEl.oncanplay = r; expAudioEl.onerror = r; setTimeout(r, 1500); });
        exportAudioCtx.createMediaElementSource(expAudioEl).connect(dest);
      }
      if (ctxState.bgmMood !== 'none' && ctxState.bgmVolume > 0.005) startBgm(exportAudioCtx, dest, ctxState.bgmMood, ctxState.bgmVolume);
      dest.stream.getAudioTracks().forEach((tr) => tracks.push(tr));
    }

    const mp4Candidates = includeAudio
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4']
      : ['video/mp4;codecs=avc1.42E01E', 'video/mp4'];
    const webmCandidates = includeAudio
      ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
      : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const pref = ctxState.exportFormat || 'auto';
    const mimeCandidates = pref === 'webm'
      ? [...webmCandidates, ...mp4Candidates]
      : [...mp4Candidates, ...webmCandidates];
    const pickedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
    const isMp4 = pickedMime.startsWith('video/mp4');
    const chunks = [];
    const recorder = new MediaRecorder(new MediaStream(tracks), {
      ...(pickedMime ? { mimeType: pickedMime } : {}),
      videoBitsPerSecond: Math.round(targetMbps * 1000000),
    });
    recorder.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    const donePromise = new Promise((resolve) => { recorder.onstop = () => resolve(new Blob(chunks, { type: pickedMime || 'video/webm' })); });

    ctxState.videoCache.forEach((v) => {
      v.muted = true; v.volume = 0;
      try { v.currentTime = 0; } catch {}
    });
    renderCanvasFrame(0, expCanvas, dims.w, dims.h);
    recorder.start(250);
    if (expAudioEl) expAudioEl.play().catch(() => {});

    const startedMs = performance.now();
    await new Promise((resolve) => {
      const step = () => {
        if (exportCancelled || !ctxState) return resolve();
        const elapsed = expAudioEl && !expAudioEl.paused && !expAudioEl.ended ? expAudioEl.currentTime : (performance.now() - startedMs) / 1000;
        const t = Math.min(total, elapsed);
        syncVideoElements(t, true);
        renderCanvasFrame(t, expCanvas, dims.w, dims.h);
        const pct = Math.min(99, Math.round((t / total) * 100));
        ctxState.exportProgress = pct;
        ctxState.exportLabel = `Exporting ${dims.w}×${dims.h} · ${targetFps}fps · ${targetMbps} Mbps · ${pct}%`;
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

    if (!exportCancelled && blob?.size > 0) {
      if (ctxState.lastExportUrl) URL.revokeObjectURL(ctxState.lastExportUrl);
      const ext = isMp4 ? 'mp4' : 'webm';
      const safeTitle = String(ctxState.projectTitle || 'cutix-video').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cutix-video';
      const tag = includeAudio ? '' : '-silent';
      ctxState.lastExportName = `${safeTitle}-${ctxState.exportRes}-${targetFps}fps-${targetMbps}mbps${tag}.${ext}`;
      ctxState.lastExportUrl = URL.createObjectURL(blob);
      downloadBlob(blob, ctxState.lastExportName);
      showToast(`Exported ${ctxState.lastExportName} (${(blob.size / (1024 * 1024)).toFixed(1)} MB${!isMp4 && /stock/.test(ctxState.exportPreset) ? ' · Use Chrome/Edge for MP4' : ''})!`, 'ok');
    } else if (exportCancelled) {
      showToast('Export cancelled.', 'info');
    }
  } catch (err) {
    stopBgm();
    showToast(`Export failed: ${err?.message || err}`, 'err');
  } finally {
    try { await exportAudioCtx?.close(); } catch {}
    if (ctxState) { ctxState.exporting = false; ctxState.exportLabel = ''; renderUi(); }
  }
}

// ---------- TOAST ----------
let toastTimer = null;
function showToast(msg, tone = 'info') {
  if (!ctxState) return;
  ctxState.toast = String(msg || '');
  ctxState.toastTone = tone;
  if (toastTimer) clearTimeout(toastTimer);
  const el = document.getElementById('cutix-toast');
  if (el) { el.textContent = ctxState.toast; el.className = `cutix-toast show ${tone}`; }
  toastTimer = setTimeout(() => {
    if (ctxState) ctxState.toast = '';
    const t = document.getElementById('cutix-toast');
    if (t) t.className = 'cutix-toast';
  }, 4200);
}

// ---------- HYBRID INSTANT LIVE SPEECH-TO-TEXT + CONTINUOUS MIC (Words stream LIVE into chatbox!) ----------
function stopMicTimer() {
  if (micTimerId) { clearInterval(micTimerId); micTimerId = null; }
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
  ctxState.briefText = combined;
  const ta = document.getElementById('cutix-brief-text');
  if (ta) {
    ta.value = combined;
    ta.scrollTop = ta.scrollHeight;
  }
}
function startLiveRecognition(langCode) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  stopLiveRecognition();
  liveFinalText = '';
  liveInterimText = '';
  const sr = new SR();
  sr.continuous = true;
  sr.interimResults = true;
  sr.lang = SPEECH_LANG_MAP[langCode] || 'bn-BD';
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
  sr.onerror = () => {};
  sr.onend = () => {
    // Keep live captions alive continuously while the user hasn't tapped Stop!
    if (ctxState?.micRecording && liveRec === sr) {
      liveBaseText = [liveBaseText, liveFinalText].filter(Boolean).join(' ').trim();
      liveFinalText = '';
      liveInterimText = '';
      try { sr.start(); } catch {}
    }
  };
  liveRec = sr;
  try { sr.start(); } catch {}
}

async function toggleMicRecording() {
  if (!ctxState) return;
  if (ctxState.micRecording) {
    stopMicTimer();
    stopLiveRecognition();
    try { micRecorder?.stop(); } catch {}
    return;
  }
  const hasSR = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  if (!hasSR && !ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your free Google AI Studio API Key first to use voice mic.', 'err');
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micChunks = [];
    liveBaseText = ctxState.briefText.trim();
    const origBase = liveBaseText;
    const mime = MediaRecorder.isTypeSupported?.('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    micRecorder = new MediaRecorder(micStream, { mimeType: mime });
    micRecorder.ondataavailable = (ev) => { if (ev.data?.size > 0) micChunks.push(ev.data); };
    micRecorder.onstop = async () => {
      stopMicTimer();
      stopLiveRecognition();
      micStream?.getTracks().forEach((t) => t.stop());
      micStream = null;
      const blob = new Blob(micChunks, { type: mime });
      if (!ctxState) return;
      ctxState.micRecording = false;
      ctxState.micElapsedSec = 0;
      const liveCaptured = [liveBaseText, liveFinalText, liveInterimText].filter(Boolean).join(' ').trim();
      if (liveCaptured) { ctxState.briefText = liveCaptured; }
      if (blob.size < 400) { renderUi(); return; }
      // If Gemini API key is connected, run a quick high-accuracy polish pass ONLY on the newly spoken audio
      if (ctxState.apiKey) {
        ctxState.micTranscribing = true;
        renderUi();
        try {
          const b64 = await fileToBase64(blob);
          const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
          const { text } = await callGeminiText([
            { inlineData: { mimeType: blob.type || 'audio/webm', data: b64 } },
            { text: `Transcribe this spoken video-editing instruction accurately in ${langObj.label}. Keep every detail the speaker mentioned. Return ONLY the clean transcription text with natural punctuation.` },
          ]);
          const clean = String(text || '').trim();
          if (clean) ctxState.briefText = origBase ? `${origBase} ${clean}` : clean;
          showToast('Voice ready! Review or tap Auto-Edit Video →', 'ok');
        } catch {
          if (liveCaptured) showToast('Live voice text kept! Tap Auto-Edit Video →', 'ok');
        } finally {
          if (ctxState) { ctxState.micTranscribing = false; renderUi(); }
        }
      } else {
        showToast('Live voice text captured! Connect API key for Auto-Edit.', 'ok');
        renderUi();
      }
    };
    micStartedMs = Date.now();
    ctxState.micRecording = true;
    ctxState.micElapsedSec = 0;
    micRecorder.start(250);
    startLiveRecognition(ctxState.language);
    micTimerId = setInterval(() => {
      if (!ctxState?.micRecording) return stopMicTimer();
      ctxState.micElapsedSec = Math.floor((Date.now() - micStartedMs) / 1000);
      const pill = document.getElementById('cutix-mic-pill');
      if (pill) pill.textContent = `● Live ${fmtClock(ctxState.micElapsedSec)} — Tap ✓`;
    }, 500);
    renderUi();
  } catch (err) {
    stopMicTimer();
    stopLiveRecognition();
    ctxState.micRecording = false;
    renderUi();
    showToast(`Mic permission error: ${err?.message || err}`, 'err');
  }
}

// ---------- BUSY WRAPPER ----------
async function runBusy(label, fn) {
  if (!ctxState) return;
  ctxState.busy = true; ctxState.busyLabel = label; renderUi();
  try { await fn(); }
  catch (err) { showToast(String(err?.message || err || 'Action failed.'), 'err'); }
  finally {
    if (ctxState) {
      ctxState.busy = false; ctxState.busyLabel = '';
      recomputeTimings(ctxState.audioDuration || 0);
      renderUi();
    }
  }
}

// ---------- MEDIA UPLOAD ----------
async function handleFilesUpload(fileList, asLogo = false) {
  if (!ctxState || !fileList?.length) return;
  const files = Array.from(fileList);
  if (asLogo) {
    const f = files[0];
    if (!f) return;
    if (ctxState.logoUrl) { try { URL.revokeObjectURL(ctxState.logoUrl); } catch {} }
    ctxState.logoUrl = URL.createObjectURL(f);
    ctxState.logoName = f.name;
    getCachedImage(ctxState.logoUrl);
    showToast(`Brand logo "${f.name}" added! Adjust corner in Style.`, 'ok');
    renderUi();
    return;
  }

  let addedV = 0, addedA = 0;
  for (const file of files) {
    const type = String(file.type || '');
    const name = String(file.name || 'media');
    const url = URL.createObjectURL(file);
    const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(name)) {
      const meta = await new Promise((resolve) => {
        const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = () => resolve({ duration: v.duration || 0, width: v.videoWidth || 0, height: v.videoHeight || 0 });
        v.onerror = () => resolve({ duration: 0, width: 0, height: 0 });
        v.src = url;
      });
      ctxState.media.push({ id, kind: 'video', name, url, file, ...meta });
      addedV += 1;
    } else if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name)) {
      const meta = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0, duration: 0 });
        img.onerror = () => resolve({ width: 0, height: 0, duration: 0 });
        img.src = url;
      });
      ctxState.media.push({ id, kind: 'image', name, url, file, ...meta });
      addedV += 1;
    } else if (type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/i.test(name)) {
      const dur = await new Promise((resolve) => {
        const a = new Audio(); a.preload = 'metadata';
        a.onloadedmetadata = () => resolve(a.duration || 0);
        a.onerror = () => resolve(0);
        a.src = url;
      });
      ctxState.media.push({ id, kind: 'audio', name, url, file, duration: dur, width: 0, height: 0 });
      ctxState.voiceMode = 'upload';
      setProjectAudio(url, file, dur, 'upload');
      addedA += 1;
    }
  }
  if (addedV > 0 && ctxState.scenes.every((s) => s.id.startsWith('sc_init_'))) {
    const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
    ctxState.scenes = visuals.map((m, i) => ({
      id: `sc_${Date.now()}_${i}`, text: ctxState.scenes[i]?.text || '',
      overlayText: '', overlayAnim: 'pop', vectorFx: i % 2 === 0 ? 'sparkles' : 'hud-frame',
      chromaEnabled: false, chromaColor: '#00d900', chromaSimilarity: 0.34, chromaSmoothness: 0.14, chromaSpill: 0.4,
      startSec: i * 4, endSec: (i + 1) * 4, clipStartSec: 0, mediaId: m.id, onlineUrl: '', onlineLabel: '',
      searchQuery: '', motion: i % 2 === 0 ? 'zoom-in' : 'pan-right', transition: 'fade',
      paletteIdx: i % GRADIENT_PALETTES.length, words: [],
    }));
    recomputeTimings(ctxState.audioDuration || 0);
  }
  showToast(addedV || addedA ? `Added ${addedV ? `${addedV} visual(s)` : ''}${addedV && addedA ? ' & ' : ''}${addedA ? `${addedA} audio` : ''}!` : 'No supported files.', addedV || addedA ? 'ok' : 'err');
  renderUi();
}

// ---------- DIRECT CLIPBOARD PASTE INTO MEDIA LIBRARY (Like Illustrator Ctrl+V!) ----------
let pasteStatusTimer = null;
function setPasteStatus(msg, loading = false) {
  if (!ctxState) return;
  ctxState.pasteLoading = loading;
  ctxState.pasteStatus = msg;
  if (pasteStatusTimer) clearTimeout(pasteStatusTimer);
  const badge = document.getElementById('cutix-paste-badge');
  if (badge) {
    badge.className = `cutix-paste-badge ${msg ? 'show' : ''} ${loading ? 'loading' : 'ok'}`;
    badge.innerHTML = loading
      ? `<span class="cutix-mini-spin"></span><span>${esc(msg)}</span>`
      : `<span>✓ ${esc(msg)}</span>`;
  }
  if (!loading && msg) {
    pasteStatusTimer = setTimeout(() => {
      if (ctxState) { ctxState.pasteStatus = ''; ctxState.pasteLoading = false; }
      const b = document.getElementById('cutix-paste-badge');
      if (b) b.className = 'cutix-paste-badge';
    }, 3400);
  }
}

function isMediaUrlString(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^data:(image|video)\//i.test(s)) return true;
  if (!/^https?:\/\/\S+$/i.test(s)) return false;
  return /\.(png|jpe?g|webp|gif|bmp|mp4|webm|mov|m4v)(\?.*)?$/i.test(s);
}

function makePastedFileName(mime, kind = 'image') {
  const now = new Date();
  const stamp = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  const rawExt = String(mime || '').split('/')[1]?.split(';')[0] || (kind === 'video' ? 'mp4' : 'png');
  const ext = rawExt.replace('jpeg', 'jpg').replace(/[^a-z0-9]/gi, '') || (kind === 'video' ? 'mp4' : 'png');
  return `pasted-${kind}-${stamp}.${ext}`;
}

async function ingestPastedFiles(files, label = 'media') {
  if (!ctxState || !files.length) return false;
  setPasteStatus(`Loading pasted ${label} into Media...`, true);
  await handleFilesUpload(files, false);
  // Also auto-assign the newly pasted visual onto the currently selected scene if it had no clip yet!
  const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
  const newest = visuals[visuals.length - 1];
  const curSc = ctxState.scenes[ctxState.selectedSceneIdx];
  if (newest && curSc && !curSc.mediaId && !curSc.onlineUrl) {
    curSc.mediaId = newest.id;
    renderCanvasFrame(ctxState.currentTime || 0);
  }
  setPasteStatus(`Added to Media Library (${visuals.length})!`, false);
  renderUi();
  return true;
}

async function ingestPastedUrl(url) {
  if (!ctxState || !isMediaUrlString(url)) return false;
  const cleanUrl = String(url).trim();
  const isVid = /^data:video\//i.test(cleanUrl) || /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(cleanUrl);
  setPasteStatus(`Loading copied ${isVid ? 'video' : 'image'} into Media...`, true);
  try {
    const res = await fetch(cleanUrl, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      const mime = blob.type || (isVid ? 'video/mp4' : 'image/png');
      const file = new File([blob], makePastedFileName(mime, isVid ? 'video' : 'image'), { type: mime });
      return ingestPastedFiles([file], isVid ? 'video' : 'image');
    }
  } catch {}
  // Fallback when remote host blocks fetch CORS: attach as remote image visual so it still displays on canvas!
  if (!isVid) {
    const id = `m_url_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const name = makePastedFileName('image/png', 'image');
    ctxState.media.push({ id, kind: 'image', name, url: cleanUrl, file: null, width: 0, height: 0, duration: 0, isRemoteUrl: true });
    getCachedImage(cleanUrl);
    const curSc = ctxState.scenes[ctxState.selectedSceneIdx];
    if (curSc && !curSc.mediaId && !curSc.onlineUrl) curSc.mediaId = id;
    setPasteStatus('Added copied image to Media!', false);
    showToast('Added image from link into Media Library!', 'ok');
    renderUi();
    return true;
  }
  setPasteStatus('', false);
  showToast('That site blocked direct video fetch. Download & drop it in Media.', 'err');
  return false;
}

async function handleGlobalPaste(e) {
  if (!ctxState) return;
  const cd = e.clipboardData;
  if (!cd) return;

  // 1) Binary image/video files copied directly from web, screenshot, Illustrator, etc.
  const collected = [];
  if (cd.items?.length) {
    for (const it of Array.from(cd.items)) {
      if (it.kind === 'file' && /^(image|video|audio)\//i.test(it.type || '')) {
        const f = it.getAsFile();
        if (f) {
          const kind = it.type.startsWith('video/') ? 'video' : it.type.startsWith('audio/') ? 'audio' : 'image';
          const named = (!f.name || f.name === 'image.png' || f.name === 'blob')
            ? new File([f], makePastedFileName(f.type || it.type, kind), { type: f.type || it.type })
            : f;
          collected.push(named);
        }
      }
    }
  }
  if (!collected.length && cd.files?.length) {
    for (const f of Array.from(cd.files)) {
      if (/^(image|video|audio)\//i.test(f.type || '')) collected.push(f);
    }
  }
  if (collected.length) {
    e.preventDefault();
    const hasVid = collected.some((f) => f.type.startsWith('video/'));
    await ingestPastedFiles(collected, hasVid ? 'video' : 'image');
    return;
  }

  // 2) HTML <img> tag (some browsers copy image URL inside text/html)
  const htmlStr = cd.getData('text/html') || '';
  if (htmlStr) {
    const m = htmlStr.match(/<img[^>]+src=["']([^"']+)["']/i);
    const activeTag = String(document.activeElement?.tagName || '').toLowerCase();
    if (m?.[1] && (m[1].startsWith('http') || m[1].startsWith('data:image/'))) {
      if (!['input', 'textarea'].includes(activeTag) || document.activeElement?.id === 'cutix-brief-text') {
        e.preventDefault();
        await ingestPastedUrl(m[1]);
        return;
      }
    }
  }

  // 3) Direct image/video URL string
  const plain = String(cd.getData('text/plain') || '').trim();
  const tag = String(document.activeElement?.tagName || '').toLowerCase();
  if (isMediaUrlString(plain) && (!['input', 'textarea'].includes(tag) || document.activeElement?.id === 'cutix-brief-text')) {
    e.preventDefault();
    await ingestPastedUrl(plain);
  }
}

async function handleManualClipboardRead() {
  if (!ctxState) return;
  try {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      const files = [];
      for (const item of items) {
        const mediaType = item.types.find((t) => /^(image|video)\//i.test(t));
        if (mediaType) {
          const blob = await item.getType(mediaType);
          const kind = mediaType.startsWith('video/') ? 'video' : 'image';
          files.push(new File([blob], makePastedFileName(mediaType, kind), { type: mediaType }));
        } else if (item.types.includes('text/plain')) {
          const txtBlob = await item.getType('text/plain');
          const txt = await txtBlob.text();
          if (isMediaUrlString(txt)) { await ingestPastedUrl(txt); return; }
        }
      }
      if (files.length) { await ingestPastedFiles(files, files[0].type.startsWith('video/') ? 'video' : 'image'); return; }
    }
    if (navigator.clipboard?.readText) {
      const txt = await navigator.clipboard.readText();
      if (isMediaUrlString(txt)) { await ingestPastedUrl(txt); return; }
    }
    showToast('Copy an image/video first, then press Ctrl+V right inside Cutix!', 'info');
  } catch {
    showToast('Press Ctrl+V (or Cmd+V) directly inside Cutix to paste media!', 'info');
  }
}

function setProjectAudio(url, blob, duration, source) {
  if (!ctxState) return;
  if (ctxState.audioEl) {
    try { ctxState.audioEl.pause(); ctxState.audioEl.removeAttribute('src'); ctxState.audioEl.load(); } catch {}
  }
  if (ctxState.audioUrl && ctxState.audioSource === 'tts' && ctxState.audioUrl !== url) {
    try { URL.revokeObjectURL(ctxState.audioUrl); } catch {}
  }
  ctxState.audioUrl = url; ctxState.audioBlob = blob;
  ctxState.audioDuration = Number(duration || 0); ctxState.audioSource = source;
  // Fresh Audio element every time — plays directly to speakers (never silenced by WebAudio!)
  const el = new Audio(url);
  el.preload = 'auto';
  el.volume = Math.max(0, Math.min(1, ctxState.voiceVolume ?? 1));
  el.onloadedmetadata = () => {
    if (ctxState && ctxState.audioEl === el && el.duration > 0) {
      ctxState.audioDuration = el.duration;
      recomputeTimings(ctxState.audioDuration);
      renderCanvasFrame(ctxState.currentTime || 0);
      updatePlayheadUi();
    }
  };
  ctxState.audioEl = el;
  ctxState.audioSourceNode = null;
  recomputeTimings(ctxState.audioDuration || 0);
}

// Fast Gemini timestamp aligner: locks every scene caption onto the EXACT second it is spoken in the generated audio!
async function alignScenesToGeneratedAudio(audioBlob, scenes, totalDur) {
  if (!audioBlob || !scenes?.length || audioBlob.size > 10 * 1024 * 1024 || totalDur < 1) return false;
  try {
    const b64 = await fileToBase64(audioBlob);
    const listTxt = scenes.map((s, i) => `${i}: "${s.text}"`).join('\n');
    const { text } = await callGeminiText([
      { inlineData: { mimeType: audioBlob.type || 'audio/wav', data: b64 } },
      {
        text: `Listen to this voiceover (total duration: ${totalDur.toFixed(2)}s). Return the EXACT startSec and endSec when each numbered line below is spoken.
Lines:
${listTxt}
Return STRICT JSON array: [{"i":0,"startSec":0.0,"endSec":2.8}, ...] covering 0 to ${totalDur.toFixed(2)}s in order.`,
      },
    ], true);
    const arr = parseJsonSafe(text);
    if (!Array.isArray(arr) || arr.length !== scenes.length) return false;
    let prevEnd = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const row = arr.find((x) => Number(x.i) === i) || arr[i];
      const st = i === 0 ? 0 : Math.max(prevEnd, Number(row?.startSec) || prevEnd);
      const en = i === scenes.length - 1 ? totalDur : Math.min(totalDur - 0.3, Math.max(st + 0.8, Number(row?.endSec) || st + 2.5));
      scenes[i].startSec = Number(st.toFixed(3));
      scenes[i].endSec = Number(en.toFixed(3));
      scenes[i].hasExactTiming = true;
      prevEnd = scenes[i].endSec;
    }
    return true;
  } catch {
    return false;
  }
}

// Listen deeply to user's uploaded voiceover audio so Auto-Edit matches every spoken phrase & timestamp!
async function analyzeUploadedAudioBlob(audioFile, langObj) {
  if (!audioFile) return null;
  if (audioFile.size > 14 * 1024 * 1024) {
    throw new Error('Uploaded audio is over 14 MB for AI listening. Compress or trim it, or type your brief instead.');
  }
  const b64 = await fileToBase64(audioFile);
  const durHint = ctxState?.audioDuration > 0 ? `${ctxState.audioDuration.toFixed(1)} seconds` : 'unknown length';
  const { text } = await callGeminiText([
    { inlineData: { mimeType: audioFile.type || 'audio/mp3', data: b64 } },
    {
      text: `Listen carefully to this voiceover audio (duration: ${durHint}).
Transcribe EVERY spoken word accurately in ${langObj.label} (or its actual spoken language if clearly different), and split it into natural subtitle/scene segments matching the exact timing of the speech.

Return STRICT JSON:
{
  "detectedLanguage": "language name",
  "summary": "1-sentence English summary of the message/topic",
  "fullTranscript": "exact complete spoken words",
  "segments": [
    { "startSec": 0.0, "endSec": 3.2, "text": "spoken caption phrase (4–12 words)", "searchQuery": "clean English 2-4 word visual search query matching what is being said" }
  ]
}
Rules:
- Do NOT invent words not spoken in the audio.
- Keep startSec/endSec strictly ascending and covering the spoken audio smoothly.
- NO speaker labels like "Narrator:" inside text or fullTranscript.`,
    },
  ], true);
  const parsed = parseJsonSafe(text);
  const segs = Array.isArray(parsed?.segments) ? parsed.segments.filter((x) => String(x?.text || '').trim()) : [];
  if (!segs.length && !String(parsed?.fullTranscript || '').trim()) return null;
  return {
    detectedLanguage: String(parsed?.detectedLanguage || langObj.label),
    summary: String(parsed?.summary || ''),
    fullTranscript: cleanScriptForTts(parsed?.fullTranscript || segs.map((x) => x.text).join(' ')),
    segments: segs.map((sg) => ({
      startSec: Math.max(0, Number(sg.startSec || 0)),
      endSec: Math.max(0.5, Number(sg.endSec || 0)),
      text: cleanScriptForTts(sg.text),
      searchQuery: String(sg.searchQuery || '').trim(),
    })),
  };
}

// ---------- ONE-CLICK SMART AUTO-EDIT (Scans Uploaded Videos/Images Multi-Frame + Listens to Uploaded Voiceover!) ----------
async function handleAutoEditFullVideo() {
  if (!ctxState) return;
  if (!ctxState.apiKey) {
    ctxState.apiPanelOpen = true;
    renderUi();
    return showToast('Paste your Google AI Studio API Key first.', 'err');
  }
  const brief = ctxState.briefText.trim();
  const visuals = ctxState.media.filter((m) => m.kind === 'video' || m.kind === 'image');
  if (!brief && !visuals.length && !ctxState.audioUrl) {
    return showToast('Speak or type what video you want (or upload clips first).', 'err');
  }

  await runBusy('1/3 Analyzing your video, images & voiceover...', async () => {
    const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
    const preset = ASPECT_PRESETS[ctxState.aspect] || ASPECT_PRESETS['9:16'];
    const styleObj = EDIT_STYLES.find((s) => s.id === ctxState.editStyle) || EDIT_STYLES[0];
    const voiceStyleObj = VOICE_STYLES.find((s) => s.id === ctxState.voiceStyle) || VOICE_STYLES[0];

    // Step A: Only listen to uploaded audio when user chose "My Uploaded Audio" mode!
    const useUploadedVoice = ctxState.voiceMode === 'upload' && ctxState.audioSource === 'upload' && Boolean(ctxState.audioBlob);
    let uploadedTranscript = null;
    if (useUploadedVoice) {
      ctxState.busyLabel = '1/3 Listening to your uploaded voiceover...';
      renderUi();
      try {
        uploadedTranscript = await analyzeUploadedAudioBlob(ctxState.audioBlob, langObj);
      } catch (err) {
        showToast(`Voiceover listen skipped: ${err?.message || err}`, 'info');
      }
    }

    // Step B: Deeply scan EVERY uploaded visual (multiple keyframes per video, sharp frame per image)
    ctxState.busyLabel = uploadedTranscript
      ? '2/3 Scanning your images & video frames to match your voice...'
      : '1/3 Scanning every uploaded image & video frame...';
    renderUi();

    const parts = [];
    const scannedMeta = [];
    const maxVisualsToScan = Math.min(10, visuals.length);
    let frameBudget = 18;
    for (let i = 0; i < maxVisualsToScan; i += 1) {
      const m = visuals[i];
      if (frameBudget > 0) {
        const framesPerVideo = maxVisualsToScan <= 4 ? 3 : 2;
        const frames = await sampleMediaFramesBase64(m, Math.min(framesPerVideo, frameBudget));
        if (frames.length) {
          frames.forEach((fr, fIdx) => {
            if (frameBudget <= 0) return;
            const timeLabel = m.kind === 'video' ? ` @ ${fr.timeSec}s` : '';
            parts.push({
              text: `Visual #${i} (${m.kind.toUpperCase()} "${m.name}"${m.duration ? `, total ${m.duration.toFixed(1)}s` : ''}) — frame ${fIdx + 1}/${frames.length}${timeLabel}:`,
            });
            parts.push({ inlineData: { mimeType: 'image/jpeg', data: fr.b64 } });
            frameBudget -= 1;
          });
        }
        scannedMeta.push(`index ${i}: ${m.kind.toUpperCase()} "${m.name}"${m.duration ? ` (${m.duration.toFixed(1)}s, ${frames.length} keyframe(s) scanned)` : ' (scanned)'}`);
      } else {
        scannedMeta.push(`index ${i}: ${m.kind.toUpperCase()} "${m.name}"${m.duration ? ` (${m.duration.toFixed(1)}s)` : ''}`);
      }
    }
    for (let i = maxVisualsToScan; i < visuals.length; i += 1) {
      const m = visuals[i];
      scannedMeta.push(`index ${i}: ${m.kind.toUpperCase()} "${m.name}"`);
    }

    const effectiveDur = uploadedTranscript && ctxState.audioDuration > 1
      ? ctxState.audioDuration
      : ctxState.targetDuration;
    const targetScenes = uploadedTranscript?.segments?.length
      ? uploadedTranscript.segments.length
      : Math.max(2, Math.min(14, Math.round(effectiveDur / 4)));

    const audioContextBlock = uploadedTranscript
      ? `\nUPLOADED VOICEOVER TRANSCRIPT (MATCH EVERY CUT, VISUAL & CAPTION TO THIS EXACT SPEECH!):\n- Detected Language: ${uploadedTranscript.detectedLanguage}\n- Summary: ${uploadedTranscript.summary}\n- Full Spoken Words: """${uploadedTranscript.fullTranscript}"""\n- Timed Segments:\n${uploadedTranscript.segments.map((sg, idx) => `  ${idx + 1}. [${sg.startSec.toFixed(1)}s → ${sg.endSec.toFixed(1)}s] "${sg.text}"`).join('\n')}\n`
      : '';

    parts.push({
      text: `You are Cutix, a senior commercial video editor. Carefully examine ALL attached keyframes from the user's uploaded images/videos${uploadedTranscript ? ' AND the exact uploaded voiceover transcript below' : ''}, understand precisely what is shown on screen and what the user wants, and build a cohesive, high-retention video edit plan in strict JSON.

SETTINGS:
- Shape: ${preset.label}
- Language for voiceoverScript & scene captions: ${langObj.label}
- Purpose: ${ctxState.purpose}
- Style: ${styleObj.label}
- Script Writing Tone: ${voiceStyleObj.label} (${voiceStyleObj.prompt})
- Target Total Duration: ~${effectiveDur.toFixed(1)} seconds (~${targetScenes} crisp scenes)
- Uploaded Visuals List:
${scannedMeta.length ? scannedMeta.join('\n') : 'None yet — provide English stock image searchQuery for every scene.'}
- Allow free stock photos if clips missing: ${ctxState.autoOnlineVisuals ? 'YES' : 'NO'}
${audioContextBlock}
USER INSTRUCTIONS:
"""
${brief || (uploadedTranscript ? 'Match the uploaded images/video frames accurately to every spoken segment of the uploaded voiceover audio with clean, natural cuts and transitions.' : `Create a crisp, engaging ${ctxState.purpose} video highlighting what is actually visible in the uploaded visuals with smooth transitions and a clear ending CTA.`)}
"""

RETURN STRICT JSON:
{
  "title": "Short project title",
  "scanSummary": "1 concise sentence describing what you ACTUALLY saw in the uploaded images/videos and heard in the voiceover",
  "hookText": "Scroll-stopping opening hook headline (2–6 punchy words in ${langObj.label}) shown animated over the first 3 seconds",
  "proLook": "modern",
  "colorGrade": "vivid",
  "cropBottomPct": 0,
  "cropTopPct": 0,
  "bottomBand": { "style": "none", "heightPct": 22, "color": "#070d1c" },
  "chromaKey": { "enabled": false, "color": "#00d900", "similarity": 0.34, "smoothness": 0.14 },
  "exportPreset": "custom",
  "resolution": "1080p",
  "fps": 30,
  "bitrateMbps": 12,
  "aspect": "${ctxState.aspect}",
  "removeAllAudio": false,
  "removeCaptions": false,
  "removeEffects": false,
  "removeLogo": false,
  "speed": 1.0,
  "brightness": 100,
  "contrast": 100,
  "saturation": 100,
  "flipH": false,
  "rotation": 0,
  "stockMeta": null,
  "scenes": [
    {
      "text": "Exact spoken line & caption for this scene in ${langObj.label} (4–12 words). Voiceover will speak EXACTLY these scene texts joined in order! Leave empty string if removeCaptions or Adobe Stock mode.",
      "overlayText": "Optional sudden pop-up motion graphic phrase (1–4 punchy words in ${langObj.label}, empty string if not needed)",
      "overlayAnim": "pop",
      "vectorFx": "sparkles",
      "startSec": 0.0,
      "endSec": 3.5,
      "durationSec": 3.5,
      "mediaIndex": 0,
      "clipStartSec": 0.0,
      "searchQuery": "clean English 2-4 word visual photo query if mediaIndex is -1",
      "motion": "zoom-in",
      "transition": "whip"
    }
  ]
}

STRICT RULES:
- USER INSTRUCTIONS ALWAYS COME FIRST — follow EVERY editing & technical export request precisely!
  * If user asks to prepare for Adobe Stock / Shutterstock / stock footage (e.g. "অ্যাডোবি স্টকের জন্য রেডি করো", "adobe stock ready"), set:
    - "exportPreset": "adobe-stock-4k" (if 4K mentioned) or "adobe-stock-1080"
    - "resolution": "4k" or "1080p", "fps": 30, "bitrateMbps": 45 (4K) or 20 (1080p), "aspect": "16:9"
    - "removeAllAudio": true, "removeCaptions": true, "removeEffects": true, "removeLogo": true
    - "proLook": "clean", "hookText": "", and every scene's "overlayText": "", "vectorFx": "none", "text": "", "motion": "static", "transition": "cut"
    - "stockMeta": { "title": "Descriptive commercial English title (50–120 chars, no brands)", "category": "Best category", "keywords": "35-40 comma-separated English SEO keywords" }
  * If user asks to remove sound/audio/voiceover (e.g. "সাউন্ড সরিয়ে দাও", "ভয়েস সরাও", "mute", "no audio"), set "removeAllAudio": true.
  * If user specifies Mbps / bitrate (e.g. "20 mbps", "৫০ এমবিপিএস"), set "bitrateMbps" to that exact number (2–80).
  * If user specifies FPS / frame rate (e.g. "60 fps", "24 fps", "৩০ এফপিএস"), set "fps" to 24, 25, 30, or 60.
  * If user specifies resolution (4K, 2K/1440p, 1080p, 720p), set "resolution" accurately.
  * If user specifies speed (slow motion / 0.5x / 2x), set "speed" (0.25–2.0). If flip/mirror, set "flipH": true. If brightness/contrast/saturation requested, tune them (50–160).
  * If user asks to remove background / green screen / blue screen / chroma key (e.g. "ব্যাকগ্রাউন্ড রিমুভ করো", "গ্রিন স্ক্রিন সরাও", "chroma key"), set "chromaKey": { "enabled": true, "color": "#00d900" (or "#0044ff" for blue screen), "similarity": 0.34, "smoothness": 0.14 }.
  * If user asks to crop/cut/remove the bottom of the video (e.g. "নিচের অংশ কেটে দাও", "crop bottom"), set "cropBottomPct" between 12 and 24.
  * If user asks to crop/cut the top (e.g. "উপরের অংশ কাটো", "crop top"), set "cropTopPct" between 8 and 20.
  * If user asks to put a shape/bar/band over bottom text (e.g. "নিচের লেখার ওপর শেপ বসাও", "cover bottom text", "shape bar"), set "bottomBand": { "style": "accent" (or "solid"|"glass"), "heightPct": 22, "color": "#070d1c" }.
- When removeAllAudio is false & removeCaptions is false, each scene's "text" is the SINGLE source of truth — spoken aloud AND shown as captions! Keep it pure spoken ${langObj.label} (NO "Narrator:", NO "[pause]", NO markdown).
- Assign lively "vectorFx" across scenes unless removeEffects is true: none | sparkles | check-badge | arrow-up | pulse-ring | bars-wave | lightning | hud-frame | price-tag.
- Ground every scene strictly in what you ACTUALLY SAW in the scanned keyframes and heard in the voiceover.
- If a video has multiple moments (different @ Xs timestamps), set "clipStartSec" to the exact timestamp where the matching shot begins.
- "proLook": modern | cinematic | neon | clean. "colorGrade": none | vivid | warm | cool | film.
- "motion": zoom-in | zoom-out | pan-left | pan-right | static
- "transition": fade | slide-left | slide-up | whip | zoom | iris | flash | cut`,
    });

    const { text } = await callGeminiText(parts, true);
    const parsed = parseJsonSafe(text);
    const rawScenes = Array.isArray(parsed?.scenes) ? parsed.scenes : [];
    if (!rawScenes.length) throw new Error('AI could not generate scenes. Please try again.');

    const briefNorm = normalizeDigits(brief).toLowerCase();
    const useExactUploadTiming = Boolean(uploadedTranscript?.segments?.length);

    // Bulletproof Bengali + English technical directive detection (Adobe Stock, Mbps, FPS, Res, Silent, Clean, Speed, Flip!)
    const asksAdobeStock = /(adobe\s*stock|অ্যাডোবি\s*স্টক|এডোবি\s*স্টক|স্টক\s*ভিডিও|shutterstock|শাটারস্টক|istock|stock\s*footage|stock\s*ready)/.test(briefNorm)
      || ['adobe-stock-1080', 'adobe-stock-4k', 'shutterstock-1080'].includes(parsed.exportPreset);
    const asks4k = /(\b4k\b|2160p?|৪\s*কে|৪কে|uhd)/.test(briefNorm) || parsed.resolution === '4k';
    const asks2k = /(\b2k\b|1440p?|২\s*কে|২কে)/.test(briefNorm) || parsed.resolution === '1440p';
    const asks720p = /(\b720p?\b|hd\s*ready)/.test(briefNorm) || parsed.resolution === '720p';
    const asksRemoveAudio = asksAdobeStock
      || Boolean(parsed.removeAllAudio)
      || ctxState.voiceMode === 'none'
      || /(remove\s*(all\s*)?(audio|sound|voice|music)|no\s*(audio|sound|voice)|mute\s*(video|all)?|silent|সাউন্ড\s*(সরি|সরা|বাদ|রিমুভ|বন্ধ|কেটে)|ভয়েস\s*(ওভার)?\s*(সরি|সরা|বাদ|রিমুভ|বন্ধ)|অডিও\s*(সরি|সরা|বাদ|রিমুভ|বন্ধ)|মিউট|শব্দ\s*সরা|কোনো\s*সাউন্ড\s*না)/.test(briefNorm);
    const asksRemoveCaps = asksAdobeStock
      || Boolean(parsed.removeCaptions)
      || /(remove\s*captions?|no\s*captions?|no\s*text|clean\s*video|ক্যাপশন\s*(সরি|সরা|বাদ|রিমুভ|বন্ধ)|কোনো\s*লেখা\s*না)/.test(briefNorm);
    const asksRemoveFx = asksAdobeStock || Boolean(parsed.removeEffects);
    const asksRemoveLogo = asksAdobeStock || Boolean(parsed.removeLogo);

    const mbpsMatch = briefNorm.match(/(\d{1,2})\s*(?:mbps|mb\/s|এমবিপিএস|এমবি\s*পি\s*এস|bitrate)/i);
    const fpsMatch = briefNorm.match(/(\d{2})\s*(?:fps|এফপিএস|ফ্রেম\s*রেট|frame\s*rate)/i)
      || briefNorm.match(/(?:fps|frame\s*rate|ফ্রেম\s*রেট)\s*[:=]?\s*(\d{2})/i);
    const speedMatch = briefNorm.match(/(\d(?:\.\d+)?)\s*x\b/i);

    ctxState.projectTitle = String(parsed.title || ctxState.projectTitle).slice(0, 70);
    ctxState.scanSummary = String(parsed.scanSummary || '').trim();
    ctxState.hookText = asksRemoveCaps ? '' : cleanScriptForTts(parsed.hookText || '');
    ctxState.proLook = asksRemoveFx ? 'clean' : (PRO_LOOKS.some((p) => p.id === parsed.proLook) ? parsed.proLook : ctxState.proLook);
    if (COLOR_GRADES.some((g) => g.id === parsed.colorGrade)) ctxState.colorGrade = parsed.colorGrade;
    if (ASPECT_PRESETS[parsed.aspect]) ctxState.aspect = parsed.aspect;
    else if (asksAdobeStock && !/(9:16|vertical|reel|short)/.test(briefNorm)) ctxState.aspect = '16:9';

    // Apply Export Preset & Exact Technical Specs (Resolution, FPS, Bitrate Mbps, Audio Strip)
    if (asksAdobeStock) {
      const isShutter = /shutterstock|শাটারস্টক/.test(briefNorm);
      ctxState.exportPreset = asks4k ? 'adobe-stock-4k' : (isShutter ? 'shutterstock-1080' : 'adobe-stock-1080');
      ctxState.exportRes = asks4k ? '4k' : '1080p';
      ctxState.exportFps = 30;
      ctxState.exportBitrateMbps = asks4k ? 45 : 20;
      ctxState.exportFormat = 'mp4';
      if (parsed.stockMeta?.title || parsed.stockMeta?.keywords) {
        ctxState.stockMeta = {
          title: String(parsed.stockMeta.title || '').trim(),
          category: String(parsed.stockMeta.category || 'Technology').trim(),
          keywords: String(parsed.stockMeta.keywords || '').trim(),
        };
      }
    } else if (EXPORT_PRESETS.some((p) => p.id === parsed.exportPreset) && parsed.exportPreset !== 'custom') {
      applyExportPreset(parsed.exportPreset, true);
    }

    if (asks4k) ctxState.exportRes = '4k';
    else if (asks2k) ctxState.exportRes = '1440p';
    else if (asks720p) ctxState.exportRes = '720p';
    else if (/(1080p?|full\s*hd|ফুল\s*এইচডি)/.test(briefNorm) || parsed.resolution === '1080p') ctxState.exportRes = '1080p';

    const parsedFps = fpsMatch ? Number(fpsMatch[1]) : Number(parsed.fps || 0);
    if ([24, 25, 30, 60].includes(parsedFps)) ctxState.exportFps = parsedFps;
    else if (parsedFps > 45) ctxState.exportFps = 60;
    else if (parsedFps >= 20 && parsedFps < 25) ctxState.exportFps = 24;

    const parsedMbps = mbpsMatch ? Number(mbpsMatch[1]) : Number(parsed.bitrateMbps || 0);
    if (parsedMbps >= 2 && parsedMbps <= 80) ctxState.exportBitrateMbps = Math.round(parsedMbps);

    if (asksRemoveAudio) {
      clearAllProjectAudio(false);
    } else {
      ctxState.exportAudio = true;
    }
    if (asksRemoveCaps) ctxState.captionStyle = 'none';
    if (asksRemoveLogo && ctxState.logoUrl) {
      try { URL.revokeObjectURL(ctxState.logoUrl); } catch {}
      ctxState.logoUrl = ''; ctxState.logoName = '';
    }

    // Color & Transform overrides
    if (Number.isFinite(Number(parsed.brightness)) && Number(parsed.brightness) >= 50 && Number(parsed.brightness) <= 150) ctxState.brightness = Number(parsed.brightness);
    if (Number.isFinite(Number(parsed.contrast)) && Number(parsed.contrast) >= 50 && Number(parsed.contrast) <= 160) ctxState.contrast = Number(parsed.contrast);
    if (Number.isFinite(Number(parsed.saturation)) && Number(parsed.saturation) >= 0 && Number(parsed.saturation) <= 200) ctxState.saturation = Number(parsed.saturation);

    const requestedSpeed = speedMatch
      ? Number(speedMatch[1])
      : /(slow\s*mo|স্লো\s*মোশন)/.test(briefNorm)
        ? 0.5
        : Number(parsed.speed || 1);
    const sceneSpeed = Math.max(0.25, Math.min(2, Number.isFinite(requestedSpeed) ? requestedSpeed : 1));
    const sceneFlipH = Boolean(parsed.flipH || /(flip|mirror|মিরর|ফ্লিপ)/.test(briefNorm));
    const sceneRot = [0, 90, 180, 270].includes(Number(parsed.rotation)) ? Number(parsed.rotation) : 0;

    // Apply AI-requested + keyword-guaranteed crop & bottom cover shape!
    const aiCropBot = Number(parsed.cropBottomPct || 0);
    const aiCropTop = Number(parsed.cropTopPct || 0);
    const asksCropBottom = /(crop\s*bottom|cut\s*bottom|remove\s*bottom|নিচের\s*অংশ|নিচে\s*কেটে|নিচেরটা\s*কাট|নিচ\s*কেটে)/.test(briefNorm);
    const asksShapeBand = /(shape|band|cover\s*bottom|lower\s*third|শেপ|ব্যান্ড|ঢেকে|নিচের\s*লেখা|লেখার\s*উপর|লেখার\s*ওপর)/.test(briefNorm);
    if (aiCropBot > 0 || asksCropBottom) {
      ctxState.cropBottomPct = Math.max(0, Math.min(40, aiCropBot > 0 ? aiCropBot : 16));
    }
    if (aiCropTop > 0) ctxState.cropTopPct = Math.max(0, Math.min(30, aiCropTop));
    if (asksRemoveFx && !asksShapeBand) {
      ctxState.bottomBandStyle = 'none';
    } else if (parsed.bottomBand?.style && BAND_STYLES.some((b) => b.id === parsed.bottomBand.style) && parsed.bottomBand.style !== 'none') {
      ctxState.bottomBandStyle = parsed.bottomBand.style;
      if (parsed.bottomBand.heightPct) ctxState.bottomBandHeightPct = Math.max(12, Math.min(38, Number(parsed.bottomBand.heightPct)));
      if (/^#[0-9a-f]{6}$/i.test(String(parsed.bottomBand.color || ''))) ctxState.bottomBandColor = parsed.bottomBand.color;
    } else if (asksShapeBand) {
      ctxState.bottomBandStyle = 'accent';
      ctxState.bottomBandHeightPct = 24;
    }

    // Apply AI-requested + keyword-guaranteed Chroma Key (Green/Blue Screen Background Removal!)
    const asksChroma = /(chroma|green\s*screen|blue\s*screen|remove\s*back?ground|remove\s*bg|bg\s*remove|ক্রোমা|গ্রিন\s*স্ক্রিন|ব্লু\s*স্ক্রিন|ব্যাকগ্রাউন্ড\s*রিমুভ|ব্যাকগ্রাউন্ড\s*সরা|ব্যাকগ্রাউন্ড\s*কাট)/.test(briefNorm);
    const wantsChroma = Boolean(parsed.chromaKey?.enabled || asksChroma);
    const asksBlueScreen = /(blue\s*screen|ব্লু\s*স্ক্রিন)/.test(briefNorm);
    let defaultChromaHex = /^#[0-9a-f]{6}$/i.test(String(parsed.chromaKey?.color || ''))
      ? parsed.chromaKey.color
      : (asksBlueScreen ? '#0044ff' : '#00d900');
    if (wantsChroma && visuals[0]) {
      const sampled = await detectMediaCornerColor(visuals[0]);
      if (sampled) defaultChromaHex = sampled;
    }
    const defaultChromaSim = Math.max(0.12, Math.min(0.65, Number(parsed.chromaKey?.similarity) || 0.34));
    const defaultChromaSmooth = Math.max(0.04, Math.min(0.35, Number(parsed.chromaKey?.smoothness) || 0.14));
    savePrefs();

    const nextScenes = rawScenes.slice(0, 18).map((rs, i) => {
      const mIdx = Number.isInteger(rs.mediaIndex) ? rs.mediaIndex : -1;
      const picked = mIdx >= 0 && mIdx < visuals.length ? visuals[mIdx] : (asksAdobeStock && visuals[i] ? visuals[i] : null);
      const sStart = Math.max(0, Number(rs.startSec) || 0);
      const fallbackDur = asksAdobeStock && picked?.kind === 'video' && picked.duration >= 5 ? Math.min(60, picked.duration) : 3.8;
      const sDur = Math.max(1.2, Math.min(asksAdobeStock ? 60 : 14, Number(rs.durationSec) || (Number(rs.endSec) - sStart) || fallbackDur));
      const sEnd = useExactUploadTiming && Number(rs.endSec) > sStart ? Number(rs.endSec) : sStart + sDur;
      const maxClipOffset = picked?.kind === 'video' && picked.duration > 1.5 ? Math.max(0, picked.duration - 1.2) : 0;
      return {
        id: `sc_${Date.now()}_${i}`,
        text: asksRemoveCaps ? '' : cleanScriptForTts(rs.text || ''),
        overlayText: asksRemoveFx || asksRemoveCaps ? '' : cleanScriptForTts(rs.overlayText || '').slice(0, 42),
        overlayAnim: CALLOUT_ANIMS.some((a) => a.id === rs.overlayAnim) ? rs.overlayAnim : (i % 2 === 0 ? 'pop' : 'slide-up'),
        vectorFx: asksRemoveFx ? 'none' : (VECTOR_FX.some((vf) => vf.id === rs.vectorFx) ? rs.vectorFx : (i % 2 === 0 ? 'sparkles' : 'none')),
        chromaEnabled: wantsChroma && Boolean(picked),
        chromaColor: defaultChromaHex,
        chromaSimilarity: defaultChromaSim,
        chromaSmoothness: defaultChromaSmooth,
        chromaSpill: 0.42,
        speed: sceneSpeed,
        flipH: sceneFlipH,
        flipV: false,
        rotation: sceneRot,
        zoom: 1,
        startSec: sStart,
        endSec: sEnd,
        hasExactTiming: (useExactUploadTiming && Number(rs.endSec) > sStart) || (asksAdobeStock && sDur >= 5),
        clipStartSec: Math.min(maxClipOffset, Math.max(0, Number(rs.clipStartSec) || 0)),
        mediaId: picked ? picked.id : '',
        onlineUrl: '',
        onlineLabel: '',
        searchQuery: String(rs.searchQuery || '').trim(),
        motion: asksAdobeStock ? 'static' : (MOTIONS.some((m) => m.id === rs.motion) ? rs.motion : (i % 2 === 0 ? 'zoom-in' : 'pan-right')),
        transition: asksAdobeStock ? 'cut' : (TRANSITIONS.some((t) => t.id === rs.transition) ? rs.transition : 'fade'),
        paletteIdx: i % GRADIENT_PALETTES.length,
        words: [],
      };
    });

    ctxState.scenes = nextScenes;
    // SINGLE SOURCE OF TRUTH: voiceover ALWAYS reads the EXACT scene captions joined in order — ZERO mismatch!
    ctxState.voiceoverScript = asksRemoveAudio
      ? ''
      : (useUploadedVoice && uploadedTranscript?.fullTranscript
        ? uploadedTranscript.fullTranscript
        : nextScenes.map((s) => s.text).filter(Boolean).join(' '));
    ctxState.selectedSceneIdx = 0;
    ctxState.currentTime = 0;

    // Fetch free stock photos for missing scenes (skip if Adobe Stock prepping user's own clip)
    if (ctxState.autoOnlineVisuals && !asksAdobeStock) {
      const missing = nextScenes.filter((s) => !s.mediaId && s.searchQuery);
      if (missing.length) {
        ctxState.busyLabel = '2/3 Fetching matching stock visuals...';
        renderUi();
        await Promise.all(missing.slice(0, 8).map(async (sc) => {
          try {
            const imgs = await fetchOnlineStockImages(sc.searchQuery, 4);
            if (imgs[0]?.url) { sc.onlineUrl = imgs[0].url; sc.onlineLabel = imgs[0].title; getCachedImage(imgs[0].url); }
          } catch {}
        }));
      }
    }

    // Generate clean AI voiceover only when NOT silent & NOT using uploaded audio
    let alignedOk = false;
    if (!asksRemoveAudio && !useUploadedVoice && ctxState.voiceoverScript.trim()) {
      ctxState.busyLabel = `3/3 Generating exact ${ctxState.voiceName} voiceover & syncing...`;
      renderUi();
      ctxState.muteVideoAudio = true;
      const { blob } = await callGeminiTts(ctxState.voiceoverScript, ctxState.voiceName);
      const url = URL.createObjectURL(blob);
      const dur = await new Promise((resolve) => {
        const a = new Audio(url);
        a.onloadedmetadata = () => resolve(a.duration || 0);
        a.onerror = () => resolve(0);
      });
      setProjectAudio(url, blob, dur, 'tts');
      alignedOk = await alignScenesToGeneratedAudio(blob, ctxState.scenes, dur);
    }

    recomputeTimings(ctxState.audioDuration || 0, useExactUploadTiming || alignedOk || asksAdobeStock);
    ctxState.activeTab = asksAdobeStock || asksRemoveAudio ? 'style' : 'scene';
    ctxState.selectedTrack = asksAdobeStock ? 'video' : 'caption';
    showToast(
      asksAdobeStock
        ? `Adobe Stock Ready! ${ctxState.exportRes} · ${ctxState.exportFps}fps · ${ctxState.exportBitrateMbps} Mbps · Silent${ctxState.stockMeta ? ' + Keywords' : ''}!`
        : asksRemoveAudio
          ? `Audio removed! Export set to ${ctxState.exportRes} · ${ctxState.exportFps}fps · ${ctxState.exportBitrateMbps} Mbps · Silent.`
          : useUploadedVoice
            ? `Matched ${nextScenes.length} scenes to your uploaded voiceover!`
            : `Ready! ${nextScenes.length} scenes locked 1:1 with clean ${ctxState.voiceName} voiceover & vectors.`,
      'ok',
    );
  });
}

async function handleRefreshVoiceoverOnly() {
  if (!ctxState) return;
  if (!ctxState.apiKey) { ctxState.apiPanelOpen = true; renderUi(); return showToast('Paste your API Key first.', 'err'); }
  const script = cleanScriptForTts(ctxState.scenes.map((s) => s.text).join(' ') || ctxState.voiceoverScript);
  if (!script) return showToast('Add caption/script text first.', 'err');
  await runBusy(`Generating clean ${ctxState.voiceName} voiceover...`, async () => {
    const { blob } = await callGeminiTts(script, ctxState.voiceName);
    const url = URL.createObjectURL(blob);
    const dur = await new Promise((resolve) => {
      const a = new Audio(url); a.onloadedmetadata = () => resolve(a.duration || 0); a.onerror = () => resolve(0);
    });
    ctxState.voiceoverScript = script;
    ctxState.scenes.forEach((sc) => { sc.hasExactTiming = false; });
    setProjectAudio(url, blob, dur, 'tts');
    showToast(`Clean voiceover updated (${fmtTime(dur)})!`, 'ok');
  });
}

async function handleTranscribeUploadedAudio() {
  if (!ctxState) return;
  if (!ctxState.apiKey) { ctxState.apiPanelOpen = true; renderUi(); return showToast('Paste your API Key first.', 'err'); }
  const audioFile = ctxState.audioBlob || ctxState.media.find((m) => m.kind === 'audio')?.file;
  if (!audioFile) return showToast('Upload an audio file first.', 'err');
  await runBusy('Syncing your uploaded audio into caption layers...', async () => {
    const langObj = LANGUAGES.find((l) => l.code === ctxState.language) || LANGUAGES[0];
    const parsed = await analyzeUploadedAudioBlob(audioFile, langObj);
    if (!parsed?.segments?.length) throw new Error('Could not segment audio.');
    const visuals = ctxState.media.filter((m) => m.kind !== 'audio');
    ctxState.voiceoverScript = parsed.fullTranscript;
    ctxState.scenes = parsed.segments.map((rs, i) => ({
      id: `sc_tr_${Date.now()}_${i}`,
      text: rs.text,
      overlayText: '', overlayAnim: 'pop', vectorFx: i % 2 === 0 ? 'sparkles' : 'none',
      chromaEnabled: false, chromaColor: '#00d900', chromaSimilarity: 0.34, chromaSmoothness: 0.14, chromaSpill: 0.4,
      startSec: rs.startSec,
      endSec: rs.endSec,
      hasExactTiming: true,
      clipStartSec: 0,
      mediaId: visuals.length ? visuals[i % visuals.length].id : '',
      onlineUrl: '',
      onlineLabel: '',
      searchQuery: rs.searchQuery,
      motion: i % 2 === 0 ? 'zoom-in' : 'pan-left',
      transition: 'fade',
      paletteIdx: i % GRADIENT_PALETTES.length,
      words: [],
    }));
    recomputeTimings(ctxState.audioDuration || 0, true);
    ctxState.activeTab = 'scene';
    showToast(`Synced ${ctxState.scenes.length} caption layers from your audio!`, 'ok');
  });
}

async function handleOnlineSearch(query, forSceneIdx = null) {
  if (!ctxState) return;
  const q = String(query || '').trim();
  if (!q) return;
  ctxState.onlineQuery = q; ctxState.onlinePickSceneIdx = forSceneIdx;
  ctxState.onlineLoading = true; ctxState.activeTab = 'media'; renderUi();
  try {
    ctxState.onlineResults = await fetchOnlineStockImages(q, 12);
    if (!ctxState.onlineResults.length) showToast('No free stock images found. Try simple English keywords.', 'info');
  } catch (err) { showToast(`Search failed: ${err?.message || err}`, 'err'); }
  finally { if (ctxState) { ctxState.onlineLoading = false; renderUi(); } }
}

// ---------- STYLES (Clean CapCut-Inspired Studio + Mobile-First Responsive) ----------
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
  position: fixed; top: 64px; left: 0; right: 0; bottom: 0; height: calc(100dvh - 64px);
  z-index: 30; display: flex; flex-direction: column;
  background: #f1f5f9; color: #0f172a; overflow: hidden;
  font-family: "Plus Jakarta Sans", "Hind Siliguri", sans-serif;
}
html.dark .cutix-shell { background: #070d1b; color: #e2e8f0; }
@media (min-width: 640px) { .cutix-shell { top: 72px; height: calc(100dvh - 72px); } }

.cutix-topbar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 14px; flex: none; background: #fff; border-bottom: 2px solid #e2e8f0; flex-wrap: wrap;
}
html.dark .cutix-topbar { background: #0c1529; border-bottom-color: #1e293b; }

.cutix-back {
  display: inline-flex; align-items: center; gap: 4px; padding: 5px 10px; border-radius: 8px;
  border: 1.5px solid #cbd5e1; background: #f8fafc; color: #0f172a; font-size: 12px; font-weight: 700; text-decoration: none;
}
html.dark .cutix-back { background: #16213a; border-color: #334155; color: #e2e8f0; }
.cutix-pill-free { font-family: ui-monospace, monospace; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: #10b981; color: #fff; }
.cutix-api-toggle {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 9px; font-size: 11.5px; font-weight: 700; cursor: pointer;
  border: 1.5px solid #7c3aed; background: rgba(124,58,237,0.08); color: #6d28d9;
}
.cutix-api-toggle.connected { border-color: #10b981; background: rgba(16,185,129,0.12); color: #047857; }
html.dark .cutix-api-toggle { color: #c4b5fd; }
html.dark .cutix-api-toggle.connected { color: #6ee7b7; }

.cutix-drawer {
  padding: 10px 14px; flex: none; background: linear-gradient(90deg, #f5f3ff, #ecfeff);
  border-bottom: 2px solid #c4b5fd; display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
}
html.dark .cutix-drawer { background: linear-gradient(90deg, #17122e, #0c1f35); border-bottom-color: #5b21b6; }
.cutix-drawer input {
  flex: 1; min-width: 200px; padding: 7px 11px; border-radius: 8px;
  border: 1.5px solid #a78bfa; background: #fff; color: #0f172a; font-size: 12.5px;
}
html.dark .cutix-drawer input { background: #091224; color: #f8fafc; border-color: #6d28d9; }

.cutix-main { flex: 1; min-height: 0; display: grid; grid-template-columns: 375px minmax(0, 1fr); overflow: hidden; }
.cutix-sidebar { display: flex; flex-direction: column; min-height: 0; background: #fff; border-right: 2px solid #e2e8f0; }
html.dark .cutix-sidebar { background: #0b1326; border-right-color: #1e293b; }

.cutix-tabs { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 2px solid #e2e8f0; flex: none; }
html.dark .cutix-tabs { border-bottom-color: #1e293b; }
.cutix-tab {
  padding: 10px 4px; font-size: 11px; font-weight: 800; cursor: pointer; background: transparent;
  border: none; border-bottom: 3px solid transparent; color: #64748b;
}
.cutix-tab.active { color: #7c3aed; border-bottom-color: #7c3aed; background: rgba(124,58,237,0.06); }
html.dark .cutix-tab.active { color: #c4b5fd; border-bottom-color: #8b5cf6; background: rgba(139,92,246,0.12); }

.cutix-panel { flex: 1; min-height: 0; overflow-y: auto; padding: 13px; display: flex; flex-direction: column; gap: 11px; }
.cutix-lbl { display: block; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; margin-bottom: 4px; }
html.dark .cutix-lbl { color: #94a3b8; }
.cutix-input, .cutix-select {
  width: 100%; padding: 8px 10px; border-radius: 9px; border: 1.5px solid #cbd5e1;
  background: #f8fafc; color: #0f172a; font-size: 12.5px; font-family: inherit; outline: none;
}
html.dark .cutix-input, html.dark .cutix-select { background: #0f1b33; border-color: #334155; color: #f1f5f9; }
.cutix-input:focus, .cutix-select:focus { border-color: #7c3aed; }
.cutix-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cutix-shape-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cutix-shape-btn {
  padding: 7px 3px; border-radius: 9px; border: 1.5px solid #cbd5e1; background: #f8fafc;
  color: #334155; cursor: pointer; text-align: center; font-size: 11px; font-weight: 800;
}
html.dark .cutix-shape-btn { background: #0f1b33; border-color: #334155; color: #cbd5e1; }
.cutix-shape-btn.active { border-color: #7c3aed; background: #7c3aed; color: #fff; }

/* Chat-Style Prompt Box with Corner Mic & Send Arrow */
.cutix-chatbox {
  position: relative; border-radius: 14px; border: 2px solid #cbd5e1; background: #f8fafc;
  padding: 10px 10px 46px 12px; transition: border-color 0.15s;
}
html.dark .cutix-chatbox { background: #0f1b33; border-color: #334155; }
.cutix-chatbox:focus-within, .cutix-chatbox.recording { border-color: #7c3aed; box-shadow: 0 0 0 3px rgba(124,58,237,0.14); }
.cutix-chatbox.recording { border-color: #dc2626; box-shadow: 0 0 0 3px rgba(220,38,38,0.18); }
.cutix-chatbox textarea {
  width: 100%; border: none; background: transparent; color: inherit; resize: vertical;
  font-size: 12.5px; line-height: 1.45; font-family: inherit; outline: none; min-height: 82px;
}
.cutix-chatbox-bar {
  position: absolute; left: 8px; right: 8px; bottom: 7px;
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
}
.cutix-mic-btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 99px;
  border: 1.5px solid #0284c7; background: rgba(2,132,199,0.1); color: #0369a1;
  font-size: 11.5px; font-weight: 800; cursor: pointer;
}
html.dark .cutix-mic-btn { color: #38bdf8; }
.cutix-mic-btn.recording { background: #dc2626; border-color: #dc2626; color: #fff; animation: cutixPulse 1.1s infinite; }
.cutix-send-btn {
  width: 34px; height: 34px; border-radius: 50%; border: none; cursor: pointer;
  background: linear-gradient(135deg, #7c3aed, #0284c7); color: #fff;
  display: inline-flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 900;
  box-shadow: 0 4px 12px rgba(124,58,237,0.4);
}
@keyframes cutixPulse { 0%,100%{opacity:1} 50%{opacity:0.75} }

.cutix-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 9px 13px; border-radius: 10px; font-size: 12px; font-weight: 800; border: none; cursor: pointer;
}
.cutix-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cutix-btn-primary { background: linear-gradient(135deg, #7c3aed, #0284c7); color: #fff; box-shadow: 0 6px 16px -6px rgba(124,58,237,0.55); }
.cutix-btn-violet { background: #7c3aed; color: #fff; }
.cutix-btn-emerald { background: #059669; color: #fff; }
.cutix-btn-ghost { background: #f1f5f9; color: #0f172a; border: 1.5px solid #cbd5e1; }
html.dark .cutix-btn-ghost { background: #16213a; color: #e2e8f0; border-color: #334155; }
.cutix-btn-danger { background: #dc2626; color: #fff; }

.cutix-stage { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: radial-gradient(circle at top, #e2e8f0, #cbd5e1); }
html.dark .cutix-stage { background: radial-gradient(circle at top, #101b36, #050914); }
.cutix-canvas-wrap { flex: 1; min-height: 190px; padding: 12px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
#cutix-preview-canvas { max-width: 100%; max-height: 100%; border-radius: 12px; background: #020617; box-shadow: 0 18px 46px rgba(2,6,23,0.45); }

.cutix-transport { display: flex; align-items: center; gap: 8px; padding: 7px 12px; background: #fff; border-top: 2px solid #e2e8f0; flex: none; flex-wrap: wrap; }
html.dark .cutix-transport { background: #0c1529; border-top-color: #1e293b; }
#cutix-scrubber { flex: 1; min-width: 110px; accent-color: #7c3aed; }

/* CapCut-Style Multi-Track Layered Timeline */
.cutix-mt { flex: none; height: 214px; background: #f8fafc; border-top: 2px solid #cbd5e1; display: flex; flex-direction: column; overflow: hidden; }
html.dark .cutix-mt { background: #091122; border-top-color: #1e293b; }
.cutix-mt-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 10px;
  border-bottom: 1.5px solid #cbd5e1; flex: none; flex-wrap: wrap;
}
html.dark .cutix-mt-head { border-bottom-color: #1e293b; }
.cutix-mt-body { flex: 1; min-height: 0; overflow-x: auto; overflow-y: hidden; position: relative; display: grid; grid-template-columns: 96px minmax(520px, 1fr); }
.cutix-mt-labels { background: #e2e8f0; border-right: 1.5px solid #cbd5e1; display: flex; flex-direction: column; position: sticky; left: 0; z-index: 6; }
html.dark .cutix-mt-labels { background: #0f172a; border-right-color: #1e293b; }
.cutix-mt-lbl-row {
  height: 36px; display: flex; align-items: center; justify-content: space-between; padding: 0 7px;
  font-size: 10px; font-weight: 800; border-bottom: 1px solid rgba(100,116,139,0.22);
}
.cutix-mt-lbl-ruler { height: 20px; border-bottom: 1px solid rgba(100,116,139,0.25); font-size: 9px; font-weight: 800; color: #64748b; display: flex; align-items: center; padding-left: 7px; }
.cutix-mt-lanes { position: relative; display: flex; flex-direction: column; cursor: pointer; }
.cutix-mt-ruler { height: 20px; position: relative; border-bottom: 1px solid rgba(100,116,139,0.25); background: rgba(148,163,184,0.1); }
.cutix-mt-tick { position: absolute; top: 0; bottom: 0; border-left: 1px solid rgba(100,116,139,0.35); font-size: 9px; font-family: ui-monospace, monospace; font-weight: 700; color: #64748b; padding: 2px 0 0 3px; pointer-events: none; }
.cutix-mt-lane { height: 36px; position: relative; border-bottom: 1px solid rgba(100,116,139,0.18); display: flex; align-items: center; }
.cutix-mt-clip {
  position: absolute; top: 3px; bottom: 3px; border-radius: 6px; overflow: hidden;
  display: flex; align-items: center; gap: 4px; padding: 0 7px 0 6px; font-size: 10px; font-weight: 800;
  color: #fff; cursor: grab; border: 1.5px solid rgba(255,255,255,0.28); white-space: nowrap;
  user-select: none; touch-action: none; transition: box-shadow 0.14s, transform 0.12s, opacity 0.14s;
}
.cutix-mt-clip:active { cursor: grabbing; }
.cutix-mt-clip.sel { outline: 2.5px solid #facc15; z-index: 3; }
.cutix-mt-clip.dragging { z-index: 25; opacity: 0.92; transform: translateY(-2px) scale(1.03); box-shadow: 0 10px 24px rgba(0,0,0,0.42); outline: 2.5px solid #38bdf8; }
.cutix-mt-drop-line {
  position: absolute; top: 18px; bottom: 0; width: 4px; margin-left: -2px; border-radius: 99px;
  background: #facc15; box-shadow: 0 0 12px rgba(250,204,21,0.95); z-index: 22; pointer-events: none; display: none;
}
.cutix-mt-resize-r {
  position: absolute; top: 0; right: 0; bottom: 0; width: 8px; cursor: ew-resize;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35)); opacity: 0; transition: opacity 0.12s;
}
.cutix-mt-clip.sel .cutix-mt-resize-r, .cutix-mt-clip:hover .cutix-mt-resize-r { opacity: 1; }
.cutix-mt-clip img, .cutix-mt-clip video { height: 100%; width: 26px; object-fit: cover; border-radius: 3px; flex: none; margin-left: -3px; pointer-events: none; }
.cutix-mt-clip-v { background: linear-gradient(90deg, #4f46e5, #0284c7); }
.cutix-mt-clip-c { background: linear-gradient(90deg, #7c3aed, #a855f7); }
.cutix-mt-clip-a { background: linear-gradient(90deg, #059669, #0d9488); cursor: pointer; }
.cutix-mt-clip-m { background: linear-gradient(90deg, #d97706, #ea580c); cursor: pointer; }
.cutix-mt-playhead { position: absolute; top: 0; bottom: 0; width: 2px; background: #ef4444; z-index: 5; pointer-events: none; }
.cutix-mt-playhead::before { content: ''; position: absolute; top: 0; left: -5px; width: 12px; height: 12px; border-radius: 3px 3px 50% 50%; background: #ef4444; }
.cutix-paste-badge {
  position: fixed; top: 82px; left: 50%; transform: translateX(-50%) translateY(-10px);
  z-index: 98; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 99px;
  font-size: 12px; font-weight: 800; color: #fff; background: #0f172a;
  box-shadow: 0 12px 28px rgba(0,0,0,0.35); opacity: 0; pointer-events: none; transition: all 0.2s;
}
.cutix-paste-badge.show { opacity: 1; transform: translateX(-50%) translateY(0); }
.cutix-paste-badge.loading { background: #6d28d9; }
.cutix-paste-badge.ok { background: #047857; }
.cutix-mini-spin { width: 14px; height: 14px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.35); border-top-color: #fff; animation: cutixSpin 0.7s linear infinite; }
.cutix-paste-btn {
  display: inline-flex; align-items: center; gap: 4px; padding: 5px 9px; border-radius: 99px;
  border: 1.5px solid #8b5cf6; background: rgba(139,92,246,0.1); color: #6d28d9;
  font-size: 11px; font-weight: 800; cursor: pointer;
}
html.dark .cutix-paste-btn { color: #c4b5fd; }

.cutix-dropzone { border: 2px dashed #8b5cf6; border-radius: 12px; padding: 13px 10px; text-align: center; background: rgba(124,58,237,0.05); cursor: pointer; }
.cutix-media-item { display: flex; align-items: center; gap: 8px; padding: 6px; border-radius: 9px; border: 1.5px solid #cbd5e1; background: #f8fafc; }
html.dark .cutix-media-item { background: #0f1b33; border-color: #334155; }
.cutix-media-thumb { width: 42px; height: 42px; border-radius: 6px; overflow: hidden; flex: none; background: #0f172a; display: flex; align-items: center; justify-content: center; color: #38bdf8; font-size: 9.5px; font-weight: 800; }
.cutix-media-thumb img, .cutix-media-thumb video { width: 100%; height: 100%; object-fit: cover; }
.cutix-stock-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; }
.cutix-stock-card { border: 1.5px solid #cbd5e1; border-radius: 8px; overflow: hidden; cursor: pointer; background: #f8fafc; }
html.dark .cutix-stock-card { background: #0f1b33; border-color: #334155; }
.cutix-stock-card img { width: 100%; height: 70px; object-fit: cover; display: block; }

.cutix-busy-overlay { position: absolute; inset: 0; z-index: 40; background: rgba(6,12,26,0.8); backdrop-filter: blur(4px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #fff; text-align: center; padding: 18px; }
.cutix-spinner { width: 36px; height: 36px; border-radius: 50%; border: 4px solid rgba(255,255,255,0.2); border-top-color: #38bdf8; animation: cutixSpin 0.8s linear infinite; }
@keyframes cutixSpin { to { transform: rotate(360deg); } }

.cutix-toast {
  position: fixed; bottom: 20px; right: 20px; z-index: 99; padding: 10px 15px; border-radius: 11px;
  font-size: 12.5px; font-weight: 700; background: #0f172a; color: #fff;
  box-shadow: 0 12px 30px rgba(0,0,0,0.35); opacity: 0; transform: translateY(12px); pointer-events: none; transition: all 0.2s;
  max-width: min(380px, calc(100vw - 32px));
}
.cutix-toast.show { opacity: 1; transform: translateY(0); }
.cutix-toast.ok { background: #047857; }
.cutix-toast.err { background: #b91c1c; }

@media (max-width: 980px) {
  .cutix-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 64px); overflow: visible; padding-top: 64px; }
  body.klorix-cutix-fullscreen { overflow: auto !important; }
  .cutix-main { display: flex; flex-direction: column; overflow: visible; }
  .cutix-stage { order: 1; overflow: visible; }
  .cutix-canvas-wrap { min-height: 250px; max-height: 48dvh; }
  #cutix-preview-canvas { max-height: 44dvh; width: auto; }
  .cutix-mt { height: auto; }
  .cutix-sidebar { order: 2; border-right: none; border-top: 2px solid #cbd5e1; }
  html.dark .cutix-sidebar { border-top-color: #1e293b; }
  .cutix-panel { overflow-y: visible; }
}
@media (max-width: 480px) {
  .cutix-shape-grid { grid-template-columns: repeat(2, 1fr); }
  .cutix-grid2 { grid-template-columns: 1fr; }
}
`;
  document.head.appendChild(style);
}

// ---------- UI RENDERERS ----------
function renderLeftPanelHtml() {
  const s = ctxState;
  if (s.activeTab === 'brief') {
    return `
      <div>
        <span class="cutix-lbl">Video Shape</span>
        <div class="cutix-shape-grid">
          ${Object.entries(ASPECT_PRESETS)
            .map(([k]) => `<button type="button" data-cutix-aspect="${k}" class="cutix-shape-btn ${s.aspect === k ? 'active' : ''}"><div>${k}</div><div style="font-size:9px;opacity:0.8;font-weight:600">${k === '9:16' ? 'Vertical' : k === '16:9' ? 'Horizontal' : k === '1:1' ? 'Square' : 'Portrait'}</div></button>`)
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
            ${[5, 10, 15, 30, 45, 60, 90, 120].map((d) => `<option value="${d}" ${s.targetDuration === d ? 'selected' : ''}>~${d} sec</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-purpose">Video Purpose</label>
          <select id="cutix-purpose" class="cutix-select">
            ${PURPOSES.map((p) => `<option value="${esc(p)}" ${s.purpose === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-style">Editing Style</label>
          <select id="cutix-style" class="cutix-select">
            ${EDIT_STYLES.map((st) => `<option value="${st.id}" ${s.editStyle === st.id ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-voice-mode">Voiceover Source</label>
          <select id="cutix-voice-mode" class="cutix-select">
            <option value="ai" ${s.voiceMode === 'ai' ? 'selected' : ''}>AI Voiceover (Fresh)</option>
            <option value="upload" ${s.voiceMode === 'upload' ? 'selected' : ''}>My Uploaded Audio</option>
            <option value="none" ${s.voiceMode === 'none' ? 'selected' : ''}>No Voice / Silent Video</option>
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-voice-name">AI Voice</label>
          <select id="cutix-voice-name" class="cutix-select" ${s.voiceMode !== 'ai' ? 'disabled' : ''}>
            ${VOICES.map((v) => `<option value="${v.id}" ${s.voiceName === v.id ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-voice-style">Script Tone / Mood</label>
        <select id="cutix-voice-style" class="cutix-select">
          ${VOICE_STYLES.map((vs) => `<option value="${vs.id}" ${s.voiceStyle === vs.id ? 'selected' : ''}>${esc(vs.label)}</option>`).join('')}
        </select>
      </div>

      <div>
        <span class="cutix-lbl">Describe Your Video (Type or Tap Mic)</span>
        <div class="cutix-chatbox ${s.micRecording ? 'recording' : ''}">
          <textarea id="cutix-brief-text" placeholder="Tell Cutix how to edit your video, tone, hook, logo placement, call-to-action...">${esc(s.briefText)}</textarea>
          <div class="cutix-chatbox-bar">
            <div style="display:flex;align-items:center;gap:5px;">
              <button type="button" id="cutix-btn-mic" class="cutix-mic-btn ${s.micRecording ? 'recording' : ''}" ${s.micTranscribing ? 'disabled' : ''}>
                <span id="cutix-mic-pill">${s.micTranscribing ? 'Polishing text...' : s.micRecording ? `● Live ${fmtClock(s.micElapsedSec)} — Tap ✓` : '🎙 Speak'}</span>
              </button>
              <button type="button" id="cutix-btn-paste-brief" class="cutix-paste-btn" title="Paste copied image/video from clipboard (Ctrl+V)">📋 Paste</button>
            </div>
            <button type="button" id="cutix-btn-send-auto" class="cutix-send-btn" title="Auto-Edit Video">→</button>
          </div>
        </div>
        <div style="font-size:10.5px;opacity:0.7;margin-top:4px;">Tip: Press <b>Ctrl+V</b> anywhere to paste copied images/videos right into Media.</div>
      </div>

      <label style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:600;cursor:pointer;">
        <input type="checkbox" id="cutix-auto-online" ${s.autoOnlineVisuals ? 'checked' : ''} style="accent-color:#7c3aed;" />
        <span>Auto-add free stock photos if any scene needs a visual</span>
      </label>

      <button type="button" id="cutix-btn-auto-build" class="cutix-btn cutix-btn-primary" style="padding:11px;font-size:13px;">
        <span>✨ Auto-Edit Video</span>
      </button>
    `;
  }

  if (s.activeTab === 'media') {
    const visuals = s.media.filter((m) => m.kind !== 'audio');
    return `
      <div class="cutix-dropzone" id="cutix-dropzone">
        <input type="file" id="cutix-file-input" multiple accept="video/*,image/*,audio/*" style="display:none;" />
        <div style="font-weight:800;font-size:13px;color:#6d28d9;">+ Add Videos, Images &amp; Audio</div>
        <div style="font-size:10.5px;opacity:0.72;margin-top:3px;">Drop files, click to browse, or press <b>Ctrl+V</b> to paste directly</div>
      </div>
      <button type="button" id="cutix-btn-paste-media" class="cutix-btn cutix-btn-ghost" style="width:100%;padding:7px;font-size:11.5px;border-color:#8b5cf6;color:#6d28d9;">
        <span>📋 Paste Image / Video from Clipboard (Ctrl+V)</span>
      </button>

      <div style="padding:9px;border-radius:10px;border:1.5px dashed #0284c7;background:rgba(2,132,199,0.05);">
        <input type="file" id="cutix-logo-input" accept="image/*" style="display:none;" />
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="min-width:0;">
            <div style="font-size:11.5px;font-weight:800;color:#0369a1;">Your Brand Logo (Optional)</div>
            <div style="font-size:10px;opacity:0.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${s.logoName ? esc(s.logoName) : 'No watermark unless you upload your logo'}</div>
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" id="cutix-btn-upload-logo" class="cutix-btn cutix-btn-ghost" style="padding:5px 9px;font-size:10.5px;">${s.logoUrl ? 'Change' : '+ Logo'}</button>
            ${s.logoUrl ? `<button type="button" id="cutix-btn-clear-logo" class="cutix-btn cutix-btn-ghost" style="padding:5px 8px;font-size:10.5px;color:#dc2626;">×</button>` : ''}
          </div>
        </div>
      </div>

      ${
        s.audioUrl
          ? `<div style="padding:8px;border-radius:10px;border:1.5px solid #10b981;background:rgba(16,185,129,0.08);">
               <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#047857;">
                 <span>Voiceover (${s.audioSource === 'tts' ? 'AI Generated' : 'Uploaded'})</span>
                 <span>${fmtTime(s.audioDuration)}</span>
               </div>
               <audio controls src="${esc(s.audioUrl)}" style="width:100%;height:30px;margin-top:5px;"></audio>
               ${s.audioSource === 'upload' ? `<button type="button" id="cutix-btn-transcribe-audio" class="cutix-btn cutix-btn-emerald" style="width:100%;margin-top:6px;padding:6px;font-size:11px;">Generate Captions From This Audio</button>` : ''}
             </div>`
          : ''
      }

      <div>
        <span class="cutix-lbl">Project Clips &amp; Photos (${visuals.length})</span>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${visuals.length
            ? visuals.map((m) => `
                <div class="cutix-media-item">
                  <div class="cutix-media-thumb">${m.kind === 'image' ? `<img src="${esc(m.url)}" alt="" />` : `<video src="${esc(m.url)}" muted></video>`}</div>
                  <div style="min-width:0;flex:1;">
                    <div style="font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.name)}</div>
                    <div style="font-size:10px;opacity:0.68;text-transform:uppercase;">${m.kind}${m.duration ? ` · ${fmtTime(m.duration)}` : ''}</div>
                  </div>
                  <button type="button" data-cutix-assign-media="${esc(m.id)}" class="cutix-btn cutix-btn-ghost" style="padding:4px 8px;font-size:10px;">Use</button>
                  <button type="button" data-cutix-del-media="${esc(m.id)}" class="cutix-btn cutix-btn-ghost" style="padding:4px 8px;font-size:10px;color:#dc2626;">×</button>
                </div>`).join('')
            : `<div style="font-size:11px;opacity:0.65;text-align:center;padding:8px;">Upload videos or images here to edit them.</div>`}
        </div>
      </div>

      <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;">
        <span class="cutix-lbl">Free Stock Photos (Wikimedia Commons)</span>
        <div style="display:flex;gap:6px;">
          <input id="cutix-online-query" class="cutix-input" value="${esc(s.onlineQuery)}" placeholder="Search in English..." />
          <button type="button" id="cutix-btn-online-search" class="cutix-btn cutix-btn-violet" style="padding:7px 11px;font-size:11px;">Find</button>
        </div>
        ${s.onlineLoading ? `<div style="font-size:11px;padding:10px;text-align:center;font-weight:700;color:#7c3aed;">Searching...</div>` : ''}
        ${!s.onlineLoading && s.onlineResults.length ? `<div class="cutix-stock-grid" style="margin-top:8px;">${s.onlineResults.map((r, ri) => `<div class="cutix-stock-card" data-cutix-pick-stock="${ri}"><img src="${esc(r.url)}" alt="${esc(r.title)}" referrerpolicy="no-referrer" crossorigin="anonymous" /><div style="padding:4px;font-size:9.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.title)}</div></div>`).join('')}</div>` : ''}
      </div>
    `;
  }

  if (s.activeTab === 'scene') {
    const sc = s.scenes[s.selectedSceneIdx] || s.scenes[0];
    const scMedia = sc?.mediaId ? s.media.find((m) => m.id === sc.mediaId) : null;
    return sc ? `
      ${s.scanSummary ? `<div style="padding:7px 9px;border-radius:9px;border:1.5px solid #38bdf8;background:rgba(14,165,233,0.08);font-size:10.5px;line-height:1.45;">
        <b style="color:#0284c7;">AI Scanned:</b> ${esc(s.scanSummary)}
      </div>` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span class="cutix-lbl" style="margin:0;color:#7c3aed;">Layer #${s.selectedSceneIdx + 1} / ${s.scenes.length}</span>
        <div style="display:flex;gap:4px;">
          <button type="button" data-cutix-scene-move="-1" class="cutix-btn cutix-btn-ghost" title="Move Earlier" style="padding:4px 8px;font-size:11px;">◀</button>
          <button type="button" data-cutix-scene-move="1" class="cutix-btn cutix-btn-ghost" title="Move Later" style="padding:4px 8px;font-size:11px;">▶</button>
          <button type="button" id="cutix-btn-dup-scene" class="cutix-btn cutix-btn-ghost" title="Duplicate Layer" style="padding:4px 8px;font-size:11px;">⧉</button>
          <button type="button" id="cutix-btn-del-scene" class="cutix-btn cutix-btn-ghost" title="Delete Layer" style="padding:4px 8px;font-size:11px;color:#dc2626;">🗑</button>
        </div>
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-hook-text">Opening Hook Card (First 3 sec)</label>
        <input id="cutix-hook-text" class="cutix-input" value="${esc(s.hookText)}" placeholder="e.g. ৩০ সেকেন্ডে আপনার ভিডিও হবে প্রো!" />
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-scene-text">Spoken Caption (T1 Layer)</label>
        <textarea id="cutix-scene-text" class="cutix-input" rows="2" style="resize:vertical;">${esc(sc.text)}</textarea>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-scene-overlay">Pop-Up Graphic Text</label>
          <input id="cutix-scene-overlay" class="cutix-input" value="${esc(sc.overlayText || '')}" placeholder="e.g. ৫০% ছাড়!" />
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-scene-overlay-anim">Pop-Up Animation</label>
          <select id="cutix-scene-overlay-anim" class="cutix-select">
            ${CALLOUT_ANIMS.map((a) => `<option value="${a.id}" ${(sc.overlayAnim || 'pop') === a.id ? 'selected' : ''}>${a.label}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-scene-motion">Camera Motion</label>
          <select id="cutix-scene-motion" class="cutix-select">
            ${MOTIONS.map((m) => `<option value="${m.id}" ${sc.motion === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-scene-trans">Transition In</label>
          <select id="cutix-scene-trans" class="cutix-select">
            ${TRANSITIONS.map((t) => `<option value="${t.id}" ${sc.transition === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
      </div>

      <div>
        <label class="cutix-lbl" for="cutix-scene-vfx">Animated Vector Graphic Layer</label>
        <select id="cutix-scene-vfx" class="cutix-select">
          ${VECTOR_FX.map((vf) => `<option value="${vf.id}" ${(sc.vectorFx || 'none') === vf.id ? 'selected' : ''}>${esc(vf.label)}</option>`).join('')}
        </select>
      </div>

      <div style="padding:9px;border-radius:10px;border:1.5px solid ${sc.chromaEnabled ? '#10b981' : '#cbd5e1'};background:${sc.chromaEnabled ? 'rgba(16,185,129,0.08)' : 'rgba(148,163,184,0.07)'};display:flex;flex-direction:column;gap:7px;">
        <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;">
          <span style="font-size:11px;font-weight:800;color:${sc.chromaEnabled ? '#047857' : '#475569'};">Chroma Key (Remove Background)</span>
          <input type="checkbox" id="cutix-chroma-en" ${sc.chromaEnabled ? 'checked' : ''} style="accent-color:#10b981;width:16px;height:16px;" />
        </label>
        ${sc.chromaEnabled ? `
          <div class="cutix-grid2">
            <div>
              <label class="cutix-lbl" for="cutix-chroma-color">Screen Color</label>
              <div style="display:flex;gap:4px;">
                <input id="cutix-chroma-color" type="color" value="${esc(sc.chromaColor || '#00d900')}" class="cutix-input" style="height:34px;padding:2px;flex:1;" />
                <button type="button" id="cutix-btn-chroma-auto" class="cutix-btn cutix-btn-ghost" title="Auto-detect green/blue color from corners" style="padding:4px 7px;font-size:10px;">Auto</button>
              </div>
            </div>
            <div>
              <label class="cutix-lbl" for="cutix-chroma-bg">New Background</label>
              <select id="cutix-chroma-bg" class="cutix-select" style="height:34px;padding:4px 6px;font-size:11px;">
                ${CHROMA_BG_MODES.map((b) => `<option value="${b.id}" ${s.chromaBgMode === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
              </select>
            </div>
          </div>
          ${s.chromaBgMode === 'color' ? `<input id="cutix-chroma-bg-col" type="color" value="${esc(s.chromaBgColor)}" class="cutix-input" style="height:32px;padding:2px;" />` : ''}
          ${s.chromaBgMode === 'media' ? `<select id="cutix-chroma-bg-media" class="cutix-select" style="font-size:11px;">
            <option value="">-- Pick background clip/photo --</option>
            ${s.media.filter((m) => m.kind !== 'audio' && m.id !== sc.mediaId).map((m) => `<option value="${esc(m.id)}" ${s.chromaBgMediaId === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
          </select>` : ''}
          <div>
            <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Sensitivity</span><span>${Math.round((sc.chromaSimilarity ?? 0.34) * 100)}%</span></div>
            <input id="cutix-chroma-sim" type="range" min="0.08" max="0.7" step="0.01" value="${sc.chromaSimilarity ?? 0.34}" style="width:100%;accent-color:#10b981;" />
          </div>
          <div class="cutix-grid2">
            <div>
              <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Edge Soft</span><span>${Math.round((sc.chromaSmoothness ?? 0.14) * 100)}%</span></div>
              <input id="cutix-chroma-smooth" type="range" min="0.02" max="0.4" step="0.01" value="${sc.chromaSmoothness ?? 0.14}" style="width:100%;accent-color:#10b981;" />
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Despill</span><span>${Math.round((sc.chromaSpill ?? 0.4) * 100)}%</span></div>
              <input id="cutix-chroma-spill" type="range" min="0" max="1" step="0.05" value="${sc.chromaSpill ?? 0.4}" style="width:100%;accent-color:#10b981;" />
            </div>
          </div>
          <button type="button" id="cutix-btn-chroma-all" class="cutix-btn cutix-btn-ghost" style="padding:5px;font-size:10.5px;">Apply Chroma Key to All Scenes</button>
        ` : `<div style="font-size:10px;opacity:0.7;">Works on both green/blue screen <b>videos &amp; images</b>!</div>`}
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-scene-speed">Clip Speed</label>
          <select id="cutix-scene-speed" class="cutix-select">
            ${[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => `<option value="${sp}" ${Number(sc.speed || 1) === sp ? 'selected' : ''}>${sp}x${sp === 0.5 ? ' (Slow Mo)' : sp === 1 ? ' (Normal)' : sp === 2 ? ' (Fast)' : ''}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-scene-zoom">Manual Zoom (${Math.round(Number(sc.zoom || 1) * 100)}%)</label>
          <input id="cutix-scene-zoom" type="range" min="0.8" max="2" step="0.05" value="${Number(sc.zoom || 1)}" style="width:100%;accent-color:#7c3aed;margin-top:8px;" />
        </div>
      </div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button type="button" id="cutix-btn-flip-h" class="cutix-btn cutix-btn-ghost" style="flex:1;padding:6px;font-size:10.5px;${sc.flipH ? 'border-color:#7c3aed;color:#6d28d9;' : ''}">⇄ Flip H</button>
        <button type="button" id="cutix-btn-flip-v" class="cutix-btn cutix-btn-ghost" style="flex:1;padding:6px;font-size:10.5px;${sc.flipV ? 'border-color:#7c3aed;color:#6d28d9;' : ''}">⇅ Flip V</button>
        <button type="button" id="cutix-btn-rotate" class="cutix-btn cutix-btn-ghost" style="flex:1;padding:6px;font-size:10.5px;">↻ ${Number(sc.rotation || 0)}°</button>
        <button type="button" id="cutix-btn-split-scene" class="cutix-btn cutix-btn-ghost" style="flex:1;padding:6px;font-size:10.5px;">✂ Split</button>
      </div>

      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-scene-dur">Duration (sec)</label>
          <input id="cutix-scene-dur" type="number" min="1.2" max="60" step="0.5" class="cutix-input" value="${(sc.endSec - sc.startSec).toFixed(1)}" ${s.audioUrl ? 'disabled title="Auto-synced to active voiceover"' : ''} />
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-scene-clipstart">Video Clip Start (sec)</label>
          <input id="cutix-scene-clipstart" type="number" min="0" max="${Math.max(0, (scMedia?.duration || 60) - 0.5).toFixed(1)}" step="0.5" class="cutix-input" value="${Number(sc.clipStartSec || 0).toFixed(1)}" ${scMedia?.kind === 'video' ? '' : 'disabled'} />
        </div>
      </div>

      <div class="cutix-grid2">
        <button type="button" id="cutix-btn-scene-find-online" class="cutix-btn cutix-btn-ghost" style="font-size:11px;">🔍 Stock Photo</button>
        <button type="button" id="cutix-btn-regen-voice" class="cutix-btn cutix-btn-violet" style="font-size:11px;">↻ Update Voice</button>
      </div>
    ` : '';
  }

  // style tab (Pro Motion FX, Color Grade, Captions, Music & Logo Overlay)
  return `
    <div class="cutix-grid2">
      <div>
        <label class="cutix-lbl" for="cutix-pro-look">Motion Graphics FX</label>
        <select id="cutix-pro-look" class="cutix-select">
          ${PRO_LOOKS.map((p) => `<option value="${p.id}" ${s.proLook === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="cutix-lbl" for="cutix-color-grade">Color Grade</label>
        <select id="cutix-color-grade" class="cutix-select">
          ${COLOR_GRADES.map((g) => `<option value="${g.id}" ${s.colorGrade === g.id ? 'selected' : ''}>${esc(g.label)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="cutix-grid2">
      <div>
        <label class="cutix-lbl" for="cutix-cap-style">Caption Animation</label>
        <select id="cutix-cap-style" class="cutix-select">
          ${CAPTION_STYLES.map((c) => `<option value="${c.id}" ${s.captionStyle === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="cutix-lbl" for="cutix-hook-color">Hook Accent</label>
        <input id="cutix-hook-color" type="color" value="${esc(s.hookColor)}" class="cutix-input" style="height:36px;padding:3px;" />
      </div>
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
        <label class="cutix-lbl" for="cutix-hl-color">Highlight Color</label>
        <input id="cutix-hl-color" type="color" value="${esc(s.highlightColor)}" class="cutix-input" style="height:36px;padding:3px;" />
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;"><span>Caption Size</span><span>${Math.round(s.captionScale * 100)}%</span></div>
      <input id="cutix-cap-scale" type="range" min="0.7" max="1.45" step="0.05" value="${s.captionScale}" style="width:100%;accent-color:#7c3aed;" />
    </div>

    <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;display:flex;flex-direction:column;gap:8px;">
      <span class="cutix-lbl" style="margin:0;color:#7c3aed;">Video Crop &amp; Bottom Cover Shape</span>
      <div class="cutix-grid2">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;"><span>Crop Bottom</span><span>${s.cropBottomPct}%</span></div>
          <input id="cutix-crop-bot" type="range" min="0" max="40" step="1" value="${s.cropBottomPct}" style="width:100%;accent-color:#7c3aed;" />
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;"><span>Crop Top</span><span>${s.cropTopPct}%</span></div>
          <input id="cutix-crop-top" type="range" min="0" max="30" step="1" value="${s.cropTopPct}" style="width:100%;accent-color:#7c3aed;" />
        </div>
      </div>
      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-band-style">Bottom Shape / Bar</label>
          <select id="cutix-band-style" class="cutix-select">
            ${BAND_STYLES.map((b) => `<option value="${b.id}" ${s.bottomBandStyle === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-band-color">Shape Color</label>
          <input id="cutix-band-color" type="color" value="${esc(s.bottomBandColor)}" class="cutix-input" style="height:36px;padding:3px;" />
        </div>
      </div>
      ${s.bottomBandStyle !== 'none' ? `<div>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;"><span>Shape Height</span><span>${s.bottomBandHeightPct}%</span></div>
        <input id="cutix-band-h" type="range" min="10" max="42" step="1" value="${s.bottomBandHeightPct}" style="width:100%;accent-color:#7c3aed;" />
      </div>` : ''}
    </div>

    <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;display:flex;flex-direction:column;gap:8px;">
      <div>
        <label class="cutix-lbl" for="cutix-bgm-mood">Background Music</label>
        <select id="cutix-bgm-mood" class="cutix-select">${BGM_MOODS.map((b) => `<option value="${b.id}" ${s.bgmMood === b.id ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}</select>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;"><span>Music Volume</span><span>${Math.round(s.bgmVolume * 100)}%</span></div>
        <input id="cutix-bgm-vol" type="range" min="0" max="1" step="0.05" value="${s.bgmVolume}" style="width:100%;accent-color:#7c3aed;" />
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;"><span>Voiceover Volume</span><span>${Math.round(s.voiceVolume * 100)}%</span></div>
        <input id="cutix-voice-vol" type="range" min="0" max="1" step="0.05" value="${s.voiceVolume}" style="width:100%;accent-color:#7c3aed;" />
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:600;cursor:pointer;">
        <input type="checkbox" id="cutix-mute-clips" ${s.muteVideoAudio ? 'checked' : ''} style="accent-color:#7c3aed;" />
        <span>Mute original sound of uploaded clips</span>
      </label>
    </div>

    ${s.logoUrl ? `
      <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;display:flex;flex-direction:column;gap:7px;">
        <span class="cutix-lbl" style="margin:0;">Logo Overlay</span>
        <select id="cutix-logo-pos" class="cutix-select">
          <option value="top-right" ${s.logoPos === 'top-right' ? 'selected' : ''}>Top Right</option>
          <option value="top-left" ${s.logoPos === 'top-left' ? 'selected' : ''}>Top Left</option>
          <option value="bottom-right" ${s.logoPos === 'bottom-right' ? 'selected' : ''}>Bottom Right</option>
          <option value="bottom-left" ${s.logoPos === 'bottom-left' ? 'selected' : ''}>Bottom Left</option>
        </select>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;"><span>Logo Size</span><span>${Math.round(s.logoScale * 100)}%</span></div>
        <input id="cutix-logo-scale" type="range" min="0.06" max="0.28" step="0.01" value="${s.logoScale}" style="width:100%;accent-color:#7c3aed;" />
      </div>` : ''}

    <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;display:flex;flex-direction:column;gap:7px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="cutix-lbl" style="margin:0;color:#7c3aed;">Color &amp; Tone Adjust</span>
        <button type="button" id="cutix-btn-color-reset" class="cutix-btn cutix-btn-ghost" style="padding:2px 7px;font-size:9.5px;">Reset</button>
      </div>
      <div class="cutix-grid2">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Brightness</span><span>${s.brightness}%</span></div>
          <input id="cutix-adj-bright" type="range" min="50" max="150" step="2" value="${s.brightness}" style="width:100%;accent-color:#7c3aed;" />
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Contrast</span><span>${s.contrast}%</span></div>
          <input id="cutix-adj-contrast" type="range" min="50" max="160" step="2" value="${s.contrast}" style="width:100%;accent-color:#7c3aed;" />
        </div>
      </div>
      <div class="cutix-grid2">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Saturation</span><span>${s.saturation}%</span></div>
          <input id="cutix-adj-sat" type="range" min="0" max="200" step="4" value="${s.saturation}" style="width:100%;accent-color:#7c3aed;" />
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Soft Blur</span><span>${s.blurPx}px</span></div>
          <input id="cutix-adj-blur" type="range" min="0" max="10" step="0.5" value="${s.blurPx}" style="width:100%;accent-color:#7c3aed;" />
        </div>
      </div>
    </div>

    <div style="border-top:1.5px solid #cbd5e1;padding-top:9px;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:10px;border:1.5px solid #059669;background:rgba(16,185,129,0.06);">
      <span class="cutix-lbl" style="margin:0;color:#047857;">Export Specs &amp; Adobe Stock Ready</span>
      <select id="cutix-export-preset" class="cutix-select">
        ${EXPORT_PRESETS.map((p) => `<option value="${p.id}" ${s.exportPreset === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
      </select>
      <div class="cutix-grid2">
        <div>
          <label class="cutix-lbl" for="cutix-export-res">Resolution</label>
          <select id="cutix-export-res" class="cutix-select">
            ${RESOLUTION_OPTS.map((r) => `<option value="${r.id}" ${s.exportRes === r.id ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-export-fps">Frame Rate</label>
          <select id="cutix-export-fps" class="cutix-select">
            ${[24, 25, 30, 60].map((f) => `<option value="${f}" ${Number(s.exportFps) === f ? 'selected' : ''}>${f} FPS</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="cutix-grid2">
        <div>
          <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;"><span>Bitrate (Mbps)</span><span>${s.exportBitrateMbps} Mbps</span></div>
          <input id="cutix-export-mbps" type="range" min="2" max="80" step="1" value="${s.exportBitrateMbps}" style="width:100%;accent-color:#059669;" />
        </div>
        <div>
          <label class="cutix-lbl" for="cutix-export-fmt">Format</label>
          <select id="cutix-export-fmt" class="cutix-select">
            <option value="auto" ${s.exportFormat === 'auto' ? 'selected' : ''}>Auto (MP4 first)</option>
            <option value="mp4" ${s.exportFormat === 'mp4' ? 'selected' : ''}>MP4 (H.264)</option>
            <option value="webm" ${s.exportFormat === 'webm' ? 'selected' : ''}>WebM (VP9)</option>
          </select>
        </div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;cursor:pointer;">
        <input type="checkbox" id="cutix-export-audio" ${s.exportAudio ? 'checked' : ''} style="accent-color:#059669;" />
        <span>Include audio track in export (uncheck = Silent!)</span>
      </label>
      ${['adobe-stock-1080', 'adobe-stock-4k', 'shutterstock-1080'].includes(s.exportPreset) ? (() => {
        const dur = getTotalDuration();
        const checks = [
          [s.exportRes === '1080p' || s.exportRes === '1440p' || s.exportRes === '4k', `${s.exportRes.toUpperCase()} resolution`],
          [s.exportBitrateMbps >= 15, `${s.exportBitrateMbps} Mbps bitrate`],
          [dur >= 5 && dur <= 60, `Duration ${dur.toFixed(1)}s (5–60s)`],
          [!s.exportAudio, 'Silent (no audio track)'],
          [s.captionStyle === 'none' && !s.logoUrl && s.proLook === 'clean', 'Clean (no text/logo/FX)'],
        ];
        return `<div style="font-size:10px;line-height:1.5;background:rgba(255,255,255,0.65);border-radius:8px;padding:6px 8px;color:#0f172a;">
          ${checks.map(([ok, lbl]) => `<div>${ok ? '✅' : '⚠️'} ${esc(lbl)}</div>`).join('')}
        </div>`;
      })() : ''}
      <button type="button" id="cutix-btn-gen-stock-meta" class="cutix-btn cutix-btn-ghost" style="font-size:11px;border-color:#059669;color:#047857;">🏷 Generate Stock Title &amp; Keywords</button>
      ${s.stockMeta ? `<div style="font-size:10.5px;display:flex;flex-direction:column;gap:5px;padding:7px;border-radius:8px;background:rgba(255,255,255,0.75);color:#0f172a;border:1px solid #a7f3d0;">
        <div><b>Title:</b> ${esc(s.stockMeta.title)}</div>
        <div><b>Category:</b> ${esc(s.stockMeta.category)}</div>
        <div style="word-break:break-word;"><b>Keywords:</b> ${esc(s.stockMeta.keywords)}</div>
        <button type="button" id="cutix-btn-copy-stock" class="cutix-btn cutix-btn-emerald" style="padding:5px;font-size:10.5px;">Copy Title + Keywords</button>
      </div>` : ''}
    </div>

    <button type="button" id="cutix-btn-dl-srt" class="cutix-btn cutix-btn-ghost" style="width:100%;margin-top:4px;">↓ Export Subtitles (.SRT)</button>
  `;
}

function renderMultiTrackTimelineHtml() {
  const s = ctxState;
  const total = Math.max(4, getTotalDuration());
  const pct = (sec) => `${Math.max(0, Math.min(100, (sec / total) * 100)).toFixed(2)}%`;
  const widthPct = (dur) => `${Math.max(2, Math.min(100, (dur / total) * 100)).toFixed(2)}%`;

  const stepSec = total <= 12 ? 2 : total <= 30 ? 5 : total <= 70 ? 10 : 15;
  const ticks = [];
  for (let t = 0; t <= Math.floor(total); t += stepSec) {
    ticks.push(`<div class="cutix-mt-tick" style="left:${pct(t)};">${t}s</div>`);
  }

  const isSceneSel = s.selectedTrack === 'video' || s.selectedTrack === 'caption';
  return `
    <div class="cutix-mt-head">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span style="font-size:11px;font-weight:800;letter-spacing:0.03em;">TIMELINE · ${s.scenes.length} Scenes · ${fmtTime(total)}</span>
        <span style="font-size:9.5px;font-weight:700;opacity:0.65;">(Drag layers left/right to reorder)</span>
        ${isSceneSel && s.scenes[s.selectedSceneIdx] ? `
          <div style="display:inline-flex;align-items:center;gap:3px;padding-left:6px;border-left:1.5px solid #cbd5e1;">
            <button type="button" data-cutix-scene-move="-1" class="cutix-btn cutix-btn-ghost" title="Move Layer Earlier" style="padding:2px 7px;font-size:10.5px;">◀ Earlier</button>
            <button type="button" data-cutix-scene-move="1" class="cutix-btn cutix-btn-ghost" title="Move Layer Later" style="padding:2px 7px;font-size:10.5px;">Later ▶</button>
            <button type="button" id="cutix-tl-split-scene" class="cutix-btn cutix-btn-ghost" title="Split Layer at Playhead" style="padding:2px 7px;font-size:10.5px;">✂ Split</button>
            <button type="button" id="cutix-tl-dup-scene" class="cutix-btn cutix-btn-ghost" title="Duplicate Selected Layer" style="padding:2px 7px;font-size:10.5px;">⧉</button>
            <button type="button" id="cutix-tl-del-scene" class="cutix-btn cutix-btn-ghost" title="Delete Selected Layer" style="padding:2px 7px;font-size:10.5px;color:#dc2626;">🗑</button>
          </div>` : ''}
        ${s.selectedTrack === 'voice' && s.audioUrl ? `
          <button type="button" id="cutix-tl-del-voice" class="cutix-btn cutix-btn-ghost" style="padding:2px 8px;font-size:10.5px;color:#dc2626;">🗑 Remove Voice</button>` : ''}
        ${s.selectedTrack === 'logo' && s.logoUrl ? `
          <button type="button" id="cutix-tl-del-logo" class="cutix-btn cutix-btn-ghost" style="padding:2px 8px;font-size:10.5px;color:#dc2626;">🗑 Remove Logo</button>` : ''}
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">
        <button type="button" id="cutix-btn-add-scene" class="cutix-btn cutix-btn-ghost" style="padding:3px 9px;font-size:10.5px;">+ Clip / Text</button>
        <button type="button" id="cutix-tl-add-audio" class="cutix-btn cutix-btn-ghost" style="padding:3px 9px;font-size:10.5px;">+ Audio</button>
        <button type="button" id="cutix-tl-add-logo" class="cutix-btn cutix-btn-ghost" style="padding:3px 9px;font-size:10.5px;">+ Logo</button>
      </div>
    </div>
    <div class="cutix-mt-body">
      <div class="cutix-mt-labels">
        <div class="cutix-mt-lbl-ruler">TIME</div>
        <div class="cutix-mt-lbl-row" style="color:#0284c7;"><span>V1 Clips</span></div>
        <div class="cutix-mt-lbl-row" style="color:#7c3aed;"><span>T1 Captions</span></div>
        <div class="cutix-mt-lbl-row" style="color:#059669;"><span>A1 Voice</span></div>
        <div class="cutix-mt-lbl-row" style="color:#d97706;"><span>A2 Music/Logo</span></div>
      </div>
      <div class="cutix-mt-lanes" id="cutix-mt-lanes">
        <div class="cutix-mt-ruler">${ticks.join('')}</div>
        <div class="cutix-mt-lane" data-cutix-lane="video">
          ${s.scenes.map((sc, i) => {
            const vis = resolveSceneVisual(sc);
            const th = vis?.type === 'image' ? `<img src="${esc(vis.url)}" alt="" referrerpolicy="no-referrer" crossorigin="anonymous" />` : vis?.type === 'video' ? `<video src="${esc(vis.url)}" muted></video>` : '';
            return `<div class="cutix-mt-clip cutix-mt-clip-v ${s.selectedSceneIdx === i && s.selectedTrack === 'video' ? 'sel' : ''}" data-cutix-tl-clip="video:${i}" data-cutix-drag-idx="${i}" style="left:${pct(sc.startSec)};width:${widthPct(sc.endSec - sc.startSec)};">${th}<span style="overflow:hidden;text-overflow:ellipsis;pointer-events:none;">⋮⋮ #${i + 1}${sc.chromaEnabled ? ' ◈' : ''} ${esc(sc.transition)}</span>${!s.audioUrl ? `<span class="cutix-mt-resize-r" data-cutix-resize-idx="${i}" title="Drag edge to trim duration"></span>` : ''}</div>`;
          }).join('')}
        </div>
        <div class="cutix-mt-lane" data-cutix-lane="caption">
          ${s.scenes.map((sc, i) => `
            <div class="cutix-mt-clip cutix-mt-clip-c ${s.selectedSceneIdx === i && s.selectedTrack === 'caption' ? 'sel' : ''}" data-cutix-tl-clip="caption:${i}" data-cutix-drag-idx="${i}" style="left:${pct(sc.startSec)};width:${widthPct(sc.endSec - sc.startSec)};">
              <span style="overflow:hidden;text-overflow:ellipsis;pointer-events:none;">⋮⋮ ${sc.overlayText ? `✦ ` : ''}${esc(sc.text || '(Tap to edit)')}</span>
              ${!s.audioUrl ? `<span class="cutix-mt-resize-r" data-cutix-resize-idx="${i}" title="Drag edge to trim duration"></span>` : ''}
            </div>`).join('')}
        </div>
        <div class="cutix-mt-lane">
          ${s.audioUrl
            ? `<div class="cutix-mt-clip cutix-mt-clip-a ${s.selectedTrack === 'voice' ? 'sel' : ''}" data-cutix-tl-clip="voice:0" style="left:0%;width:${widthPct(s.audioDuration || total)};">🎙 ${s.audioSource === 'tts' ? `${esc(s.voiceName)} AI Voiceover` : 'Uploaded Audio'} · ${fmtTime(s.audioDuration || total)}</div>`
            : `<div style="padding-left:10px;font-size:10px;opacity:0.55;font-weight:700;">Tap Auto-Edit or "+ Audio" to add voiceover</div>`}
        </div>
        <div class="cutix-mt-lane">
          ${s.bgmMood !== 'none'
            ? `<div class="cutix-mt-clip cutix-mt-clip-m" data-cutix-tl-clip="music:0" style="left:0%;width:100%;opacity:0.82;">♪ ${esc(BGM_MOODS.find((b) => b.id === s.bgmMood)?.label || s.bgmMood)} (${Math.round(s.bgmVolume * 100)}%)</div>`
            : ''}
          ${s.logoUrl
            ? `<div class="cutix-mt-clip" data-cutix-tl-clip="logo:0" style="left:2%;width:24%;background:rgba(15,23,42,0.85);z-index:2;">Logo: ${esc(s.logoPos)}</div>`
            : ''}
        </div>
        <div id="cutix-mt-drop-line" class="cutix-mt-drop-line"></div>
        <div id="cutix-tl-playhead" class="cutix-mt-playhead" style="left:${pct(s.currentTime)};"></div>
      </div>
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
        <div style="display:flex;align-items:center;gap:8px;">
          <a href="/tools" class="cutix-back">← Tools</a>
          <span style="font-family:'Space Grotesk',sans-serif;font-weight:800;font-size:15px;background:linear-gradient(135deg,#7c3aed,#0284c7);-webkit-background-clip:text;background-clip:text;color:transparent;">Cutix</span>
          <span class="cutix-pill-free">FREE</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="cutix-btn-guide" class="cutix-btn cutix-btn-ghost" style="padding:6px 10px;font-size:11.5px;">? Guide</button>
          <button type="button" id="cutix-btn-api-toggle" class="cutix-api-toggle ${keyConnected ? 'connected' : ''}"><span>${keyConnected ? '● API Ready' : '⚙ API Key'}</span></button>
          <span style="font-family:ui-monospace,monospace;font-size:10.5px;font-weight:800;padding:5px 8px;border-radius:8px;background:rgba(16,185,129,0.1);color:#047857;border:1px solid rgba(16,185,129,0.35);">${esc(s.exportRes)} · ${s.exportFps}fps · ${s.exportBitrateMbps}Mbps${s.exportAudio ? '' : ' · Silent'}</span>
          <button type="button" id="cutix-btn-export" class="cutix-btn cutix-btn-emerald" style="padding:7px 12px;" ${s.exporting ? 'disabled' : ''}><span>↓ Export (${esc(s.aspect)})</span></button>
        </div>
      </div>

      ${s.guideOpen ? `<div class="cutix-drawer" style="display:block;font-size:12px;line-height:1.55;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong style="color:#6d28d9;">How to Use Cutix (Zero Database · 100% Private)</strong><button type="button" id="cutix-btn-guide-close" class="cutix-btn cutix-btn-ghost" style="padding:3px 9px;font-size:11px;">Close</button></div>
        <div>1) Add your free <b>Google AI Studio API Key</b> once (stored only on your device).</div>
        <div>2) Upload your videos, images, audio or optional <b>brand logo</b> in <b>Media</b>.</div>
        <div>3) Pick shape, language &amp; male/female voice in <b>Brief</b>, <b>speak or type</b> what you want, and tap <b>Auto-Edit Video</b>.</div>
        <div>4) Click any clip or caption block in the <b>Multi-Layer Timeline</b> below to customize, then tap <b>↓ Export</b>!</div>
      </div>` : ''}

      ${s.apiPanelOpen ? `<div class="cutix-drawer">
        <input type="password" id="cutix-api-input" value="${esc(s.apiKey)}" placeholder="Paste your Google AI Studio Gemini API Key (AIza...)" autocomplete="off" />
        <button type="button" id="cutix-btn-api-save" class="cutix-btn cutix-btn-violet" style="padding:7px 12px;">Save &amp; Test</button>
        ${s.apiKey ? `<button type="button" id="cutix-btn-api-clear" class="cutix-btn cutix-btn-ghost" style="padding:7px 10px;">Clear</button>` : ''}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="font-size:11.5px;font-weight:800;color:#6d28d9;text-decoration:underline;">Get Free Key ↗</a>
        ${s.apiStatus ? `<span style="width:100%;font-size:11px;font-weight:700;color:${s.apiStatusTone === 'err' ? '#b91c1c' : '#047857'};">${esc(s.apiStatus)}</span>` : ''}
      </div>` : ''}

      <div class="cutix-main">
        <aside class="cutix-sidebar">
          <div class="cutix-tabs">
            <button type="button" data-cutix-tab="brief" class="cutix-tab ${s.activeTab === 'brief' ? 'active' : ''}">Brief</button>
            <button type="button" data-cutix-tab="media" class="cutix-tab ${s.activeTab === 'media' ? 'active' : ''}">Media (${s.media.length})</button>
            <button type="button" data-cutix-tab="scene" class="cutix-tab ${s.activeTab === 'scene' ? 'active' : ''}">Scene</button>
            <button type="button" data-cutix-tab="style" class="cutix-tab ${s.activeTab === 'style' ? 'active' : ''}">Style</button>
          </div>
          <div class="cutix-panel">${renderLeftPanelHtml()}</div>
        </aside>

        <section class="cutix-stage">
          <div class="cutix-canvas-wrap">
            <canvas id="cutix-preview-canvas"></canvas>
            ${s.busy || s.exporting ? `<div class="cutix-busy-overlay">
              <div class="cutix-spinner"></div>
              <div id="cutix-export-txt" style="font-size:14px;font-weight:800;">${esc(s.exporting ? (s.exportLabel || 'Exporting video...') : s.busyLabel)}</div>
              ${s.exporting ? `<div style="width:min(320px,80%);height:8px;border-radius:99px;background:rgba(255,255,255,0.2);overflow:hidden;"><div id="cutix-export-bar" style="height:100%;width:${s.exportProgress}%;background:linear-gradient(90deg,#38bdf8,#a855f7);"></div></div>
                <button type="button" id="cutix-btn-cancel-export" class="cutix-btn cutix-btn-danger" style="padding:6px 14px;">Cancel</button>` : ''}
            </div>` : ''}
          </div>
          <div class="cutix-transport">
            <button type="button" id="cutix-btn-play" class="cutix-btn cutix-btn-violet" style="padding:6px 12px;">
              ${s.playing ? '<span>Pause</span>' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg><span>Play</span>'}
            </button>
            <button type="button" id="cutix-btn-restart" class="cutix-btn cutix-btn-ghost" style="padding:6px 10px;">↺</button>
            <input id="cutix-scrubber" type="range" min="0" max="${total.toFixed(2)}" step="0.05" value="${Math.min(total, s.currentTime).toFixed(2)}" />
            <span id="cutix-time-label" style="font-family:ui-monospace,monospace;font-size:11.5px;font-weight:700;min-width:86px;text-align:right;">${fmtTime(s.currentTime)} / ${fmtTime(total)}</span>
            ${s.lastExportUrl ? `<a href="${esc(s.lastExportUrl)}" download="${esc(s.lastExportName)}" class="cutix-btn cutix-btn-emerald" style="padding:6px 10px;font-size:11px;text-decoration:none;">↓ Save Again</a>` : ''}
          </div>
          <div class="cutix-mt">${renderMultiTrackTimelineHtml()}</div>
        </section>
      </div>
    </div>
    <div id="cutix-paste-badge" class="cutix-paste-badge ${s.pasteStatus ? `show ${s.pasteLoading ? 'loading' : 'ok'}` : ''}">${s.pasteLoading ? `<span class="cutix-mini-spin"></span>` : '✓ '}<span>${esc(s.pasteStatus)}</span></div>
    <div id="cutix-toast" class="cutix-toast ${s.toast ? `show ${s.toastTone}` : ''}">${esc(s.toast)}</div>
  `;

  bindEvents(root);
  renderCanvasFrame(s.currentTime || 0);
}

// ---------- EVENTS ----------
function bindEvents(root) {
  const s = ctxState; if (!s) return;
  const on = (id, ev, fn) => { const el = root.querySelector(`#${id}`); if (el) el.addEventListener(ev, fn); };

  on('cutix-btn-guide', 'click', () => { s.guideOpen = !s.guideOpen; renderUi(); });
  on('cutix-btn-guide-close', 'click', () => { s.guideOpen = false; renderUi(); });
  on('cutix-btn-api-toggle', 'click', () => { s.apiPanelOpen = !s.apiPanelOpen; renderUi(); });
  on('cutix-btn-api-save', 'click', async () => {
    const key = String(root.querySelector('#cutix-api-input')?.value || '').trim();
    if (!key) { s.apiStatus = 'Paste a valid Google AI Studio key.'; s.apiStatusTone = 'err'; return renderUi(); }
    s.apiStatus = 'Checking key...'; s.apiStatusTone = 'ok'; renderUi();
    try {
      const d = await discoverModels(key);
      s.apiKey = key; s.textModels = d.textModels; s.ttsModels = d.ttsModels; saveStoredApiKey(key);
      s.apiStatus = `Connected! (${d.textModels[0].replace('models/', '')})`; s.apiStatusTone = 'ok';
      showToast('API Key connected!', 'ok');
      setTimeout(() => { if (ctxState?.apiKey) { ctxState.apiPanelOpen = false; renderUi(); } }, 800);
    } catch (err) { s.apiStatus = `Failed: ${err?.message || err}`; s.apiStatusTone = 'err'; }
    renderUi();
  });
  on('cutix-btn-api-clear', 'click', () => {
    s.apiKey = ''; s.textModels = []; s.ttsModels = []; saveStoredApiKey('');
    s.apiStatus = 'Key removed.'; s.apiStatusTone = 'info'; renderUi();
  });

  on('cutix-btn-export', 'click', () => exportEditedVideo());
  on('cutix-btn-cancel-export', 'click', () => { exportCancelled = true; });
  on('cutix-btn-play', 'click', () => (s.playing ? stopPlayback() : startPlayback(false)));
  on('cutix-btn-restart', 'click', () => { stopPlayback(); s.currentTime = 0; renderCanvasFrame(0); updatePlayheadUi(); });
  on('cutix-scrubber', 'input', (e) => {
    s.currentTime = Number(e.target.value || 0);
    if (s.audioEl && s.audioUrl) { try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {} }
    syncVideoElements(s.currentTime, s.playing);
    renderCanvasFrame(s.currentTime);
    updatePlayheadUi();
  });

  root.querySelectorAll('[data-cutix-tab]').forEach((b) => b.addEventListener('click', () => { s.activeTab = b.getAttribute('data-cutix-tab') || 'brief'; renderUi(); }));
  root.querySelectorAll('[data-cutix-aspect]').forEach((b) => b.addEventListener('click', () => { s.aspect = b.getAttribute('data-cutix-aspect') || '9:16'; savePrefs(); renderUi(); }));

  on('cutix-lang', 'change', (e) => { s.language = e.target.value; savePrefs(); });
  on('cutix-dur', 'change', (e) => { s.targetDuration = Number(e.target.value || 30); savePrefs(); });
  on('cutix-purpose', 'change', (e) => { s.purpose = e.target.value; savePrefs(); });
  on('cutix-style', 'change', (e) => { s.editStyle = e.target.value; savePrefs(); });
  on('cutix-voice-mode', 'change', (e) => {
    s.voiceMode = e.target.value;
    if (s.voiceMode === 'none') clearAllProjectAudio(true);
    savePrefs(); renderUi();
  });
  on('cutix-voice-name', 'change', (e) => { s.voiceName = e.target.value; savePrefs(); });
  on('cutix-voice-style', 'change', (e) => { s.voiceStyle = e.target.value; savePrefs(); });
  on('cutix-brief-text', 'input', (e) => { s.briefText = e.target.value; });
  on('cutix-auto-online', 'change', (e) => { s.autoOnlineVisuals = e.target.checked; });
  on('cutix-btn-mic', 'click', () => toggleMicRecording());
  on('cutix-btn-paste-brief', 'click', () => handleManualClipboardRead());
  on('cutix-btn-paste-media', 'click', () => handleManualClipboardRead());
  on('cutix-btn-send-auto', 'click', () => handleAutoEditFullVideo());
  on('cutix-btn-auto-build', 'click', () => handleAutoEditFullVideo());

  // Media tab + Logo upload
  const dz = root.querySelector('#cutix-dropzone'), fi = root.querySelector('#cutix-file-input');
  if (dz && fi) {
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('dragover', (e) => { e.preventDefault(); });
    dz.addEventListener('drop', (e) => { e.preventDefault(); handleFilesUpload(e.dataTransfer?.files); });
    fi.addEventListener('change', (e) => handleFilesUpload(e.target.files));
  }
  const logoInp = root.querySelector('#cutix-logo-input');
  if (logoInp) logoInp.addEventListener('change', (e) => handleFilesUpload(e.target.files, true));
  on('cutix-btn-upload-logo', 'click', () => logoInp?.click());
  on('cutix-btn-clear-logo', 'click', () => {
    if (s.logoUrl) { try { URL.revokeObjectURL(s.logoUrl); } catch {} }
    s.logoUrl = ''; s.logoName = ''; renderUi();
  });
  on('cutix-btn-transcribe-audio', 'click', () => handleTranscribeUploadedAudio());
  root.querySelectorAll('[data-cutix-assign-media]').forEach((b) => b.addEventListener('click', () => {
    const sc = s.scenes[s.selectedSceneIdx]; if (!sc) return;
    sc.mediaId = b.getAttribute('data-cutix-assign-media'); sc.onlineUrl = ''; renderUi();
    showToast(`Applied clip to Scene #${s.selectedSceneIdx + 1}!`, 'ok');
  }));
  root.querySelectorAll('[data-cutix-del-media]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-cutix-del-media');
    const m = s.media.find((x) => x.id === id);
    if (m) { try { URL.revokeObjectURL(m.url); } catch {} s.imageCache.delete(m.url); s.videoCache.delete(m.url); }
    s.media = s.media.filter((x) => x.id !== id);
    s.scenes.forEach((sc) => { if (sc.mediaId === id) sc.mediaId = ''; });
    if (s.chromaBgMediaId === id) s.chromaBgMediaId = '';
    renderUi();
  }));
  on('cutix-btn-online-search', 'click', () => handleOnlineSearch(root.querySelector('#cutix-online-query')?.value || '', s.onlinePickSceneIdx));
  on('cutix-online-query', 'keydown', (e) => { if (e.key === 'Enter') handleOnlineSearch(e.target.value, s.onlinePickSceneIdx); });
  root.querySelectorAll('[data-cutix-pick-stock]').forEach((el) => el.addEventListener('click', () => {
    const item = s.onlineResults[Number(el.getAttribute('data-cutix-pick-stock'))];
    const scIdx = s.onlinePickSceneIdx !== null ? s.onlinePickSceneIdx : s.selectedSceneIdx;
    const sc = s.scenes[scIdx]; if (!item || !sc) return;
    sc.mediaId = ''; sc.onlineUrl = item.url; sc.onlineLabel = item.title; getCachedImage(item.url);
    s.onlinePickSceneIdx = null; showToast(`Applied stock photo to Scene #${scIdx + 1}!`, 'ok'); renderUi();
  }));

  // Scene Inspector + Timeline Layer Actions
  on('cutix-hook-text', 'input', (e) => { s.hookText = e.target.value; renderCanvasFrame(s.currentTime); });
  const sc = s.scenes[s.selectedSceneIdx];
  if (sc) {
    on('cutix-scene-text', 'input', (e) => {
      sc.text = e.target.value; recomputeTimings(s.audioDuration || 0); renderCanvasFrame(s.currentTime);
    });
    on('cutix-scene-overlay', 'input', (e) => {
      sc.overlayText = e.target.value; renderCanvasFrame(s.currentTime);
    });
    on('cutix-scene-overlay-anim', 'change', (e) => {
      sc.overlayAnim = e.target.value; renderCanvasFrame(s.currentTime);
    });
    on('cutix-scene-motion', 'change', (e) => { sc.motion = e.target.value; renderCanvasFrame(s.currentTime); });
    on('cutix-scene-trans', 'change', (e) => { sc.transition = e.target.value; });
    on('cutix-scene-vfx', 'change', (e) => { sc.vectorFx = e.target.value; renderCanvasFrame(s.currentTime); });
    on('cutix-chroma-en', 'change', async (e) => {
      sc.chromaEnabled = e.target.checked;
      s.chromaWarned = false;
      if (sc.chromaEnabled && sc.mediaId) {
        const m = s.media.find((x) => x.id === sc.mediaId);
        if (m && (!sc.chromaColor || sc.chromaColor === '#00d900')) {
          sc.chromaColor = await detectMediaCornerColor(m);
        }
      }
      renderUi();
    });
    on('cutix-chroma-color', 'input', (e) => { sc.chromaColor = e.target.value; s.chromaWarned = false; renderCanvasFrame(s.currentTime); });
    on('cutix-btn-chroma-auto', 'click', async () => {
      const m = sc.mediaId ? s.media.find((x) => x.id === sc.mediaId) : null;
      if (!m) return showToast('Assign an image or video to this scene first.', 'info');
      sc.chromaColor = await detectMediaCornerColor(m);
      showToast(`Detected screen color ${sc.chromaColor}!`, 'ok');
      renderUi();
    });
    on('cutix-chroma-bg', 'change', (e) => { s.chromaBgMode = e.target.value; savePrefs(); renderUi(); });
    on('cutix-chroma-bg-col', 'input', (e) => { s.chromaBgColor = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
    on('cutix-chroma-bg-media', 'change', (e) => { s.chromaBgMediaId = e.target.value; syncVideoElements(s.currentTime, s.playing); renderCanvasFrame(s.currentTime); });
    on('cutix-chroma-sim', 'input', (e) => { sc.chromaSimilarity = Number(e.target.value || 0.34); renderCanvasFrame(s.currentTime); });
    on('cutix-chroma-smooth', 'input', (e) => { sc.chromaSmoothness = Number(e.target.value || 0.14); renderCanvasFrame(s.currentTime); });
    on('cutix-chroma-spill', 'input', (e) => { sc.chromaSpill = Number(e.target.value || 0.4); renderCanvasFrame(s.currentTime); });
    on('cutix-btn-chroma-all', 'click', () => {
      s.scenes.forEach((item) => {
        item.chromaEnabled = sc.chromaEnabled;
        item.chromaColor = sc.chromaColor;
        item.chromaSimilarity = sc.chromaSimilarity;
        item.chromaSmoothness = sc.chromaSmoothness;
        item.chromaSpill = sc.chromaSpill;
      });
      showToast('Applied Chroma Key settings to all scenes!', 'ok');
      renderUi();
    });
    on('cutix-scene-dur', 'change', (e) => {
      if (s.audioUrl) return;
      sc.hasExactTiming = false;
      sc.endSec = sc.startSec + Math.max(1.2, Math.min(20, Number(e.target.value) || 3.5));
      recomputeTimings(0); renderUi();
    });
    on('cutix-scene-clipstart', 'change', (e) => {
      sc.clipStartSec = Math.max(0, Number(e.target.value) || 0);
      syncVideoElements(s.currentTime, false);
      renderCanvasFrame(s.currentTime);
    });
    on('cutix-scene-speed', 'change', (e) => { sc.speed = Number(e.target.value || 1); syncVideoElements(s.currentTime, s.playing); showToast(`Clip speed set to ${sc.speed}x`, 'ok'); });
    on('cutix-scene-zoom', 'input', (e) => {
      sc.zoom = Number(e.target.value || 1);
      const lbl = e.target.previousElementSibling;
      if (lbl) lbl.textContent = `Manual Zoom (${Math.round(sc.zoom * 100)}%)`;
      renderCanvasFrame(s.currentTime);
    });
    on('cutix-btn-flip-h', 'click', () => { sc.flipH = !sc.flipH; renderUi(); });
    on('cutix-btn-flip-v', 'click', () => { sc.flipV = !sc.flipV; renderUi(); });
    on('cutix-btn-rotate', 'click', () => { sc.rotation = (Number(sc.rotation || 0) + 90) % 360; renderUi(); });
    on('cutix-btn-split-scene', 'click', () => splitSelectedSceneAtPlayhead());
    on('cutix-btn-scene-find-online', 'click', () => handleOnlineSearch(sc.searchQuery || sc.text.split(' ').slice(0, 4).join(' '), s.selectedSceneIdx));
    on('cutix-btn-regen-voice', 'click', () => handleRefreshVoiceoverOnly());
  }
  const duplicateSelectedScene = () => {
    const cur = s.scenes[s.selectedSceneIdx]; if (!cur) return;
    const copy = { ...cur, id: `sc_dup_${Date.now()}`, hasExactTiming: false, words: [] };
    s.scenes.splice(s.selectedSceneIdx + 1, 0, copy);
    s.selectedSceneIdx += 1;
    recomputeTimings(s.audioDuration || 0);
    renderUi();
    showToast('Layer duplicated!', 'ok');
  };
  const deleteSelectedScene = () => {
    if (s.scenes.length <= 1) return showToast('Keep at least 1 scene.', 'info');
    s.scenes.splice(s.selectedSceneIdx, 1);
    s.scenes.forEach((x) => { x.hasExactTiming = false; });
    s.selectedSceneIdx = Math.max(0, s.selectedSceneIdx - 1);
    recomputeTimings(s.audioDuration || 0);
    renderUi();
    showToast('Layer removed.', 'info');
  };
  root.querySelectorAll('[data-cutix-scene-move]').forEach((b) => b.addEventListener('click', () => {
    const ni = s.selectedSceneIdx + Number(b.getAttribute('data-cutix-scene-move'));
    if (ni < 0 || ni >= s.scenes.length) return;
    [s.scenes[s.selectedSceneIdx], s.scenes[ni]] = [s.scenes[ni], s.scenes[s.selectedSceneIdx]];
    s.scenes.forEach((x) => { x.hasExactTiming = false; });
    s.selectedSceneIdx = ni; recomputeTimings(s.audioDuration || 0);
    s.currentTime = s.scenes[ni].startSec + 0.05;
    renderUi();
  }));
  on('cutix-btn-dup-scene', 'click', duplicateSelectedScene);
  on('cutix-tl-split-scene', 'click', () => splitSelectedSceneAtPlayhead());
  on('cutix-tl-dup-scene', 'click', duplicateSelectedScene);
  on('cutix-btn-del-scene', 'click', deleteSelectedScene);
  on('cutix-tl-del-scene', 'click', deleteSelectedScene);
  on('cutix-tl-del-voice', 'click', () => {
    stopPlayback();
    if (s.audioUrl && s.audioSource === 'tts') { try { URL.revokeObjectURL(s.audioUrl); } catch {} }
    s.audioUrl = ''; s.audioBlob = null; s.audioDuration = 0; s.audioSource = '';
    if (s.audioEl) { s.audioEl.removeAttribute('src'); s.audioEl.load(); }
    s.selectedTrack = 'video';
    recomputeTimings(0, false);
    renderUi();
    showToast('Voiceover removed.', 'info');
  });
  on('cutix-tl-del-logo', 'click', () => {
    if (s.logoUrl) { try { URL.revokeObjectURL(s.logoUrl); } catch {} }
    s.logoUrl = ''; s.logoName = ''; s.selectedTrack = 'video';
    renderUi();
    showToast('Brand logo removed.', 'info');
  });

  // Style
  on('cutix-pro-look', 'change', (e) => { s.proLook = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-color-grade', 'change', (e) => { s.colorGrade = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-hook-color', 'input', (e) => { s.hookColor = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-cap-style', 'change', (e) => { s.captionStyle = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-cap-pos', 'change', (e) => { s.captionPos = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-hl-color', 'input', (e) => { s.highlightColor = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-cap-scale', 'input', (e) => { s.captionScale = Number(e.target.value || 1); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-crop-bot', 'input', (e) => { s.cropBottomPct = Number(e.target.value || 0); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-crop-top', 'input', (e) => { s.cropTopPct = Number(e.target.value || 0); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-band-style', 'change', (e) => { s.bottomBandStyle = e.target.value; savePrefs(); renderUi(); });
  on('cutix-band-color', 'input', (e) => { s.bottomBandColor = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-band-h', 'input', (e) => { s.bottomBandHeightPct = Number(e.target.value || 22); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-bgm-mood', 'change', (e) => { s.bgmMood = e.target.value; savePrefs(); if (s.playing) { const ac = ensureAudioGraph(); if (ac) startBgm(ac, ac.destination, s.bgmMood, s.bgmVolume); } });
  on('cutix-bgm-vol', 'input', (e) => { s.bgmVolume = Number(e.target.value || 0); savePrefs(); if (bgmNodes) bgmNodes.gain.gain.value = Math.min(0.45, Math.max(0.001, s.bgmVolume * 0.45)); });
  on('cutix-voice-vol', 'input', (e) => { s.voiceVolume = Number(e.target.value || 1); savePrefs(); if (s.audioEl) s.audioEl.volume = Math.max(0, Math.min(1, s.voiceVolume)); });
  on('cutix-mute-clips', 'change', (e) => { s.muteVideoAudio = e.target.checked; syncVideoElements(s.currentTime, s.playing); });
  on('cutix-logo-pos', 'change', (e) => { s.logoPos = e.target.value; savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-logo-scale', 'input', (e) => { s.logoScale = Number(e.target.value || 0.13); savePrefs(); renderCanvasFrame(s.currentTime); });
  on('cutix-btn-color-reset', 'click', () => {
    s.brightness = 100; s.contrast = 100; s.saturation = 100; s.blurPx = 0; s.colorGrade = 'none';
    savePrefs(); renderUi();
  });
  on('cutix-adj-bright', 'input', (e) => {
    s.brightness = Number(e.target.value || 100); savePrefs();
    const sp = e.target.previousElementSibling?.querySelector('span:last-child');
    if (sp) sp.textContent = `${s.brightness}%`;
    renderCanvasFrame(s.currentTime);
  });
  on('cutix-adj-contrast', 'input', (e) => {
    s.contrast = Number(e.target.value || 100); savePrefs();
    const sp = e.target.previousElementSibling?.querySelector('span:last-child');
    if (sp) sp.textContent = `${s.contrast}%`;
    renderCanvasFrame(s.currentTime);
  });
  on('cutix-adj-sat', 'input', (e) => {
    s.saturation = Number(e.target.value || 100); savePrefs();
    const sp = e.target.previousElementSibling?.querySelector('span:last-child');
    if (sp) sp.textContent = `${s.saturation}%`;
    renderCanvasFrame(s.currentTime);
  });
  on('cutix-adj-blur', 'input', (e) => {
    s.blurPx = Number(e.target.value || 0); savePrefs();
    const sp = e.target.previousElementSibling?.querySelector('span:last-child');
    if (sp) sp.textContent = `${s.blurPx}px`;
    renderCanvasFrame(s.currentTime);
  });
  on('cutix-export-preset', 'change', (e) => { applyExportPreset(e.target.value, false); renderUi(); });
  on('cutix-export-res', 'change', (e) => { s.exportRes = e.target.value; s.exportPreset = 'custom'; savePrefs(); renderUi(); });
  on('cutix-export-fps', 'change', (e) => { s.exportFps = Number(e.target.value || 30); s.exportPreset = 'custom'; savePrefs(); renderUi(); });
  on('cutix-export-mbps', 'input', (e) => { s.exportBitrateMbps = Number(e.target.value || 12); s.exportPreset = 'custom'; savePrefs(); const lbl = e.target.previousElementSibling?.querySelector('span:last-child'); if (lbl) lbl.textContent = `${s.exportBitrateMbps} Mbps`; });
  on('cutix-export-mbps', 'change', () => renderUi());
  on('cutix-export-fmt', 'change', (e) => { s.exportFormat = e.target.value; savePrefs(); });
  on('cutix-export-audio', 'change', (e) => { s.exportAudio = e.target.checked; if (!s.exportAudio) s.muteVideoAudio = true; savePrefs(); renderUi(); });
  on('cutix-btn-gen-stock-meta', 'click', () => generateStockMetadataOnly());
  on('cutix-btn-copy-stock', 'click', async () => {
    if (!s.stockMeta) return;
    const txt = `Title: ${s.stockMeta.title}\nCategory: ${s.stockMeta.category}\nKeywords: ${s.stockMeta.keywords}`;
    try { await navigator.clipboard.writeText(txt); showToast('Copied Adobe Stock Title & Keywords!', 'ok'); }
    catch { showToast('Select & copy the text box manually.', 'info'); }
  });
  on('cutix-btn-dl-srt', 'click', () => {
    const lines = s.scenes.map((scItem, i) => `${i + 1}\n${fmtSrtTime(scItem.startSec)} --> ${fmtSrtTime(scItem.endSec)}\n${String(scItem.text || '').trim()}\n`);
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }), 'cutix-captions.srt');
    showToast('Downloaded .SRT captions.', 'ok');
  });

  // Timeline buttons & track clip selection
  on('cutix-btn-add-scene', 'click', () => {
    const visuals = s.media.filter((m) => m.kind !== 'audio');
    const idx = s.scenes.length;
    s.scenes.push({
      id: `sc_new_${Date.now()}`, text: 'New caption text', overlayText: '', overlayAnim: 'pop', vectorFx: 'none',
      chromaEnabled: false, chromaColor: '#00d900', chromaSimilarity: 0.34, chromaSmoothness: 0.14, chromaSpill: 0.4,
      startSec: 0, endSec: 3.5, clipStartSec: 0,
      mediaId: visuals.length ? visuals[idx % visuals.length].id : '', onlineUrl: '', onlineLabel: '',
      searchQuery: '', motion: 'zoom-in', transition: 'whip', paletteIdx: idx % GRADIENT_PALETTES.length, words: [],
    });
    s.selectedSceneIdx = idx; s.selectedTrack = 'caption'; s.activeTab = 'scene';
    recomputeTimings(s.audioDuration || 0); renderUi();
  });
  on('cutix-tl-add-audio', 'click', () => { s.activeTab = 'media'; renderUi(); setTimeout(() => document.getElementById('cutix-file-input')?.click(), 60); });
  on('cutix-tl-add-logo', 'click', () => { s.activeTab = 'media'; renderUi(); setTimeout(() => document.getElementById('cutix-logo-input')?.click(), 60); });

  root.querySelectorAll('[data-cutix-tl-clip]').forEach((el) => {
    const [track, rawIdx] = String(el.getAttribute('data-cutix-tl-clip') || '').split(':');
    const idx = Number(rawIdx || 0);
    const isDraggable = (track === 'video' || track === 'caption') && el.hasAttribute('data-cutix-drag-idx');

    if (!isDraggable) {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        s.selectedTrack = track;
        s.activeTab = track === 'voice' ? 'media' : 'style';
        renderUi();
      });
      return;
    }

    el.addEventListener('pointerdown', (e) => {
      // Right-edge trim handle (when audio isn't locking durations)
      if (e.target?.hasAttribute?.('data-cutix-resize-idx') && !s.audioUrl) {
        e.stopPropagation();
        e.preventDefault();
        const lanesEl = root.querySelector('#cutix-mt-lanes');
        const total = Math.max(4, getTotalDuration());
        const startX = e.clientX;
        const origDur = Math.max(1.2, s.scenes[idx].endSec - s.scenes[idx].startSec);
        const lanesW = Math.max(1, lanesEl?.getBoundingClientRect().width || 500);
        const onMove = (mv) => {
          const dSec = ((mv.clientX - startX) / lanesW) * total;
          const nextDur = Math.max(1.2, Math.min(20, origDur + dSec));
          el.style.width = `${Math.max(2, Math.min(100, (nextDur / total) * 100)).toFixed(2)}%`;
          s.scenes[idx].endSec = s.scenes[idx].startSec + nextDur;
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          s.scenes[idx].hasExactTiming = false;
          s.selectedSceneIdx = idx; s.selectedTrack = track;
          recomputeTimings(0);
          renderUi();
          showToast(`Layer #${idx + 1} duration set to ${(s.scenes[idx].endSec - s.scenes[idx].startSec).toFixed(1)}s`, 'ok');
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (e.button && e.button !== 0) return;
      e.stopPropagation();
      const lanesEl = root.querySelector('#cutix-mt-lanes');
      const dropLine = root.querySelector('#cutix-mt-drop-line');
      const startX = e.clientX;
      let dragged = false;
      let targetInsertIdx = idx;
      const laneRect = lanesEl?.getBoundingClientRect();

      const onMove = (mv) => {
        const dx = mv.clientX - startX;
        if (!dragged && Math.abs(dx) < 7) return;
        dragged = true;
        el.classList.add('dragging');
        el.style.transform = `translateX(${dx}px) translateY(-2px) scale(1.03)`;
        if (laneRect && dropLine) {
          const total = Math.max(0.1, getTotalDuration());
          const ratio = Math.max(0, Math.min(1, (mv.clientX - laneRect.left) / Math.max(1, laneRect.width)));
          const hoverT = ratio * total;
          let ins = s.scenes.length;
          for (let k = 0; k < s.scenes.length; k += 1) {
            const mid = (s.scenes[k].startSec + s.scenes[k].endSec) / 2;
            if (hoverT < mid) { ins = k; break; }
          }
          targetInsertIdx = ins;
          const markerT = ins >= s.scenes.length ? total : s.scenes[ins].startSec;
          dropLine.style.display = 'block';
          dropLine.style.left = `${Math.max(0, Math.min(100, (markerT / total) * 100)).toFixed(2)}%`;
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        el.classList.remove('dragging');
        el.style.transform = '';
        if (dropLine) dropLine.style.display = 'none';

        if (!dragged) {
          s.selectedTrack = track;
          s.selectedSceneIdx = idx;
          s.activeTab = 'scene';
          if (s.scenes[idx]) {
            s.currentTime = s.scenes[idx].startSec + 0.05;
            if (s.audioEl && s.audioUrl) { try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {} }
          }
          renderUi();
          return;
        }

        const finalIdx = targetInsertIdx > idx ? targetInsertIdx - 1 : targetInsertIdx;
        if (finalIdx !== idx && finalIdx >= 0 && finalIdx < s.scenes.length) {
          const [moved] = s.scenes.splice(idx, 1);
          s.scenes.splice(finalIdx, 0, moved);
          s.scenes.forEach((x) => { x.hasExactTiming = false; });
          s.selectedSceneIdx = finalIdx;
          s.selectedTrack = track;
          s.activeTab = 'scene';
          recomputeTimings(s.audioDuration || 0);
          s.currentTime = s.scenes[finalIdx].startSec + 0.05;
          if (s.audioEl && s.audioUrl) { try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {} }
          renderUi();
          showToast(`Moved Layer #${idx + 1} → #${finalIdx + 1}!`, 'ok');
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });

  const lanes = root.querySelector('#cutix-mt-lanes');
  if (lanes) {
    lanes.addEventListener('click', (e) => {
      if (e.target?.closest?.('[data-cutix-tl-clip]')) return;
      const rect = lanes.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      s.currentTime = ratio * getTotalDuration();
      if (s.audioEl && s.audioUrl) { try { s.audioEl.currentTime = Math.min(s.currentTime, s.audioEl.duration || s.currentTime); } catch {} }
      syncVideoElements(s.currentTime, s.playing);
      renderCanvasFrame(s.currentTime);
      updatePlayheadUi();
    });
  }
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
    if (['input', 'textarea', 'select'].includes(tag)) return;
    if (e.code === 'Space') { e.preventDefault(); if (ctxState?.playing) stopPlayback(); else startPlayback(false); }
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('paste', handleGlobalPaste);
  activeCleanup = () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('paste', handleGlobalPaste);
    stopPlayback(); stopMicTimer(); stopLiveRecognition();
    if (micRecorder && micRecorder.state !== 'inactive') { try { micRecorder.stop(); } catch {} }
    micStream?.getTracks().forEach((t) => t.stop()); micStream = null;
    if (ctxState) {
      ctxState.media.forEach((m) => { try { URL.revokeObjectURL(m.url); } catch {} });
      if (ctxState.audioUrl && ctxState.audioSource === 'tts') { try { URL.revokeObjectURL(ctxState.audioUrl); } catch {} }
      if (ctxState.logoUrl) { try { URL.revokeObjectURL(ctxState.logoUrl); } catch {} }
      if (ctxState.lastExportUrl) { try { URL.revokeObjectURL(ctxState.lastExportUrl); } catch {} }
      try { ctxState.audioCtx?.close(); } catch {}
    }
    ctxState = null;
    document.body.classList.remove('klorix-cutix-fullscreen');
  };
}
export function unmountVideoEditorStudio() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  else document.body.classList.remove('klorix-cutix-fullscreen');
}
