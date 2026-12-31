// KLORIX TECH — SubFlow (Auto Caption & Subtitle Generator Studio)
// 100% Free Browser-Based AI Captioning Studio (Zero DB · BYOK Google AI Studio Gemini API).
// Features:
//   - Upload any video (or audio / Ctrl+V paste) and auto-transcribe with exact timestamps via Gemini
//   - Client-side 16kHz mono WAV extraction + smart chunking so large videos transcribe reliably
//   - 12 distinct live-preview caption templates (Active Pop, Neon Pill, One Word Only, Typewriter,
//     Karaoke Fill, Cinema Box, Clean Minimal, Gradient Fire, Glass Lower-Third, Comic Punch,
//     Underline Glow, Dual Contrast)
//   - Drag-directly-on-canvas manual caption positioning + snap guides + X%/Y% sliders + presets
//   - Full styling controls (fonts incl. Bangla Hind Siliguri, size, colors, stroke, box, glow, uppercase)
//   - Live inline-editable Script/Transcript tab + timeline bar + SRT/VTT import
//   - Burn-in MP4/WebM video export preserving original video audio + .SRT / .VTT / .TXT export

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const SHARED_KEY_LS = 'rms_key';
const CV_KEY_LS = 'klorix.cvmaker.gemini_key';
const CAPIX_PREFS_LS = 'klorix.captionix.prefs.v1';

const LANGUAGES = [
  { code: 'auto', label: 'Auto Detect (সব ভাষা)' },
  { code: 'bn', label: 'বাংলা (Bangla)' },
  { code: 'en', label: 'English' },
  { code: 'bn-en', label: 'Banglish / বাংলা + English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'pt', label: 'Português (Portuguese)' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'ja', label: '日本語 (Japanese)' },
  { code: 'ko', label: '한국어 (Korean)' },
  { code: 'zh', label: '中文 (Chinese)' },
];

const FONTS = [
  { id: 'Hind Siliguri', label: 'Hind Siliguri (বাংলা + EN)' },
  { id: 'Space Grotesk', label: 'Space Grotesk (Modern Bold)' },
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans (Clean)' },
  { id: 'Poppins', label: 'Poppins (Creator)' },
  { id: 'Oswald', label: 'Oswald (Tall Impact)' },
  { id: 'JetBrains Mono', label: 'JetBrains Mono (Typewriter)' },
];

const CHUNK_PRESETS = [
  { id: 1, label: '1 Word' },
  { id: 2, label: '2 Words' },
  { id: 3, label: '3 Words' },
  { id: 5, label: '5 Words' },
  { id: 0, label: 'Full Line' },
];

const POSITION_PRESETS = [
  { id: 'top', label: 'Top', x: 50, y: 14 },
  { id: 'upper', label: 'Upper', x: 50, y: 30 },
  { id: 'center', label: 'Center', x: 50, y: 50 },
  { id: 'lower', label: 'Lower 3rd', x: 50, y: 74 },
  { id: 'bottom', label: 'Bottom', x: 50, y: 86 },
];

const TEMPLATES = [
  {
    id: 'active-pop',
    name: 'Active Pop',
    tag: 'Viral',
    desc: 'Bold pop highlight on spoken word',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 800, textColor: '#FFFFFF', highlightColor: '#FFE14D',
      strokeColor: '#090D16', strokeWidth: 9, boxOpacity: 0, boxColor: '#000000', boxRadius: 14,
      shadowBlur: 14, uppercase: false, wordsPerChunk: 3, fontScale: 1.08,
    },
  },
  {
    id: 'neon-pill',
    name: 'Neon Pill',
    tag: 'Popular',
    desc: 'Glowing pill behind active word',
    defaults: {
      fontFamily: 'Space Grotesk', fontWeight: 800, textColor: '#FFFFFF', highlightColor: '#00E5FF',
      strokeColor: '#071120', strokeWidth: 4, boxOpacity: 0, boxColor: '#071120', boxRadius: 16,
      shadowBlur: 18, uppercase: false, wordsPerChunk: 3, fontScale: 1.04,
    },
  },
  {
    id: 'one-word',
    name: 'One Word',
    tag: 'Reels',
    desc: 'Only the current spoken word pops',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 900, textColor: '#FFE14D', highlightColor: '#FFE14D',
      strokeColor: '#050810', strokeWidth: 12, boxOpacity: 0, boxColor: '#000000', boxRadius: 16,
      shadowBlur: 22, uppercase: false, wordsPerChunk: 1, fontScale: 1.48,
    },
  },
  {
    id: 'typewriter',
    name: 'Typewriter',
    tag: 'Typing',
    desc: 'Smooth letter-by-letter reveal',
    defaults: {
      fontFamily: 'JetBrains Mono', fontWeight: 700, textColor: '#F8FAFC', highlightColor: '#38BDF8',
      strokeColor: '#020617', strokeWidth: 0, boxOpacity: 0.72, boxColor: '#090F1E', boxRadius: 12,
      shadowBlur: 10, uppercase: false, wordsPerChunk: 5, fontScale: 0.9,
    },
  },
  {
    id: 'karaoke-fill',
    name: 'Karaoke Fill',
    tag: 'Smooth',
    desc: 'Color sweeps smoothly word-to-word',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 800, textColor: '#CBD5E1', highlightColor: '#22C55E',
      strokeColor: '#040812', strokeWidth: 7, boxOpacity: 0.45, boxColor: '#050A18', boxRadius: 14,
      shadowBlur: 12, uppercase: false, wordsPerChunk: 4, fontScale: 1.0,
    },
  },
  {
    id: 'cinema-box',
    name: 'Cinema Box',
    tag: 'Pro',
    desc: 'Crisp dark translucent caption bar',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 700, textColor: '#FFFFFF', highlightColor: '#FBBF24',
      strokeColor: '#000000', strokeWidth: 0, boxOpacity: 0.78, boxColor: '#060A14', boxRadius: 14,
      shadowBlur: 8, uppercase: false, wordsPerChunk: 5, fontScale: 0.96,
    },
  },
  {
    id: 'minimal',
    name: 'Clean Minimal',
    tag: 'Netflix',
    desc: 'Subtle crisp movie subtitle style',
    defaults: {
      fontFamily: 'Plus Jakarta Sans', fontWeight: 600, textColor: '#FFFFFF', highlightColor: '#FFFFFF',
      strokeColor: '#000000', strokeWidth: 3, boxOpacity: 0, boxColor: '#000000', boxRadius: 8,
      shadowBlur: 16, uppercase: false, wordsPerChunk: 0, fontScale: 0.84,
    },
  },
  {
    id: 'gradient-fire',
    name: 'Gradient Fire',
    tag: 'Hot',
    desc: 'Bold fiery gradient on active word',
    defaults: {
      fontFamily: 'Oswald', fontWeight: 700, textColor: '#FFFFFF', highlightColor: '#FF5500',
      strokeColor: '#09090B', strokeWidth: 9, boxOpacity: 0, boxColor: '#000000', boxRadius: 14,
      shadowBlur: 18, uppercase: true, wordsPerChunk: 3, fontScale: 1.12,
    },
  },
  {
    id: 'glass-pill',
    name: 'Glass Bar',
    tag: 'Modern',
    desc: 'Frosted lower-third badge card',
    defaults: {
      fontFamily: 'Plus Jakarta Sans', fontWeight: 700, textColor: '#FFFFFF', highlightColor: '#00D2FF',
      strokeColor: '#000000', strokeWidth: 0, boxOpacity: 0.52, boxColor: '#0F172A', boxRadius: 28,
      shadowBlur: 18, uppercase: false, wordsPerChunk: 4, fontScale: 0.92,
    },
  },
  {
    id: 'comic-punch',
    name: 'Comic Punch',
    tag: 'Bold',
    desc: 'Thick outline & hard pop shadow',
    defaults: {
      fontFamily: 'Poppins', fontWeight: 900, textColor: '#FFFFFF', highlightColor: '#A855F7',
      strokeColor: '#05050A', strokeWidth: 11, boxOpacity: 0, boxColor: '#000000', boxRadius: 12,
      shadowBlur: 0, uppercase: true, wordsPerChunk: 2, fontScale: 1.14,
    },
  },
  {
    id: 'underline-glow',
    name: 'Underline Glow',
    tag: 'Sleek',
    desc: 'Glowing bar beneath active word',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 800, textColor: '#F1F5F9', highlightColor: '#00D2FF',
      strokeColor: '#040914', strokeWidth: 6, boxOpacity: 0, boxColor: '#000000', boxRadius: 12,
      shadowBlur: 16, uppercase: false, wordsPerChunk: 4, fontScale: 1.0,
    },
  },
  {
    id: 'dual-contrast',
    name: 'Focus Fade',
    tag: 'Story',
    desc: 'Upcoming words softly dimmed',
    defaults: {
      fontFamily: 'Hind Siliguri', fontWeight: 800, textColor: '#FFFFFF', highlightColor: '#FFFFFF',
      strokeColor: '#060A14', strokeWidth: 6, boxOpacity: 0.35, boxColor: '#020617', boxRadius: 16,
      shadowBlur: 14, uppercase: false, wordsPerChunk: 4, fontScale: 1.04,
    },
  },
];

const DEMO_SEGMENTS = [
  {
    start: 0.0,
    end: 2.6,
    text: 'আপনার ভিডিওতে এখন অটোমেটিক',
    words: [
      { word: 'আপনার', start: 0.0, end: 0.65 },
      { word: 'ভিডিওতে', start: 0.65, end: 1.35 },
      { word: 'এখন', start: 1.35, end: 1.85 },
      { word: 'অটোমেটিক', start: 1.85, end: 2.6 },
    ],
  },
  {
    start: 2.6,
    end: 5.2,
    text: 'স্টাইলিশ ক্যাপশন বসান এক ক্লিকে!',
    words: [
      { word: 'স্টাইলিশ', start: 2.6, end: 3.3 },
      { word: 'ক্যাপশন', start: 3.3, end: 4.0 },
      { word: 'বসান', start: 4.0, end: 4.45 },
      { word: 'এক', start: 4.45, end: 4.75 },
      { word: 'ক্লিকে!', start: 4.75, end: 5.2 },
    ],
  },
  {
    start: 5.2,
    end: 8.0,
    text: 'Click any style or drag captions anywhere!',
    words: [
      { word: 'Click', start: 5.2, end: 5.6 },
      { word: 'any', start: 5.6, end: 5.9 },
      { word: 'style', start: 5.9, end: 6.35 },
      { word: 'or', start: 6.35, end: 6.55 },
      { word: 'drag', start: 6.55, end: 6.95 },
      { word: 'captions', start: 6.95, end: 7.45 },
      { word: 'anywhere!', start: 7.45, end: 8.0 },
    ],
  },
];

let ctxState = null;
let rafId = 0;
let styleInjected = false;
let pasteListenerBound = false;
let globalDragListenersBound = false;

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

function fmtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const d = Math.floor((s % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}.${d}`;
}

function fmtSrtTime(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const ms = Math.round((s % 1) * 1000);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(Math.min(999, ms)).padStart(3, '0')}`;
}

function fmtVttTime(sec) {
  return fmtSrtTime(sec).replace(',', '.');
}

function uid() {
  return `cp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function ensureFontsAndStyles() {
  if (!document.getElementById('capix-google-fonts')) {
    const link = document.createElement('link');
    link.id = 'capix-google-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;600;700&family=Oswald:wght@600;700&family=Poppins:wght@600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap';
    document.head.appendChild(link);
  }
  if (styleInjected) return;
  styleInjected = true;
  const st = document.createElement('style');
  st.id = 'capix-styles';
  st.textContent = `
    body.klorix-captionix-fullscreen { overflow: hidden !important; }
    body.klorix-captionix-fullscreen footer,
    body.klorix-captionix-fullscreen #site-footer,
    body.klorix-captionix-fullscreen #floating-whatsapp-btn,
    body.klorix-captionix-fullscreen #whatsapp-float-btn,
    body.klorix-captionix-fullscreen .whatsapp-float { display: none !important; }
    .capix-shell {
      position: fixed; top: 64px; left: 0; right: 0; bottom: 0; height: calc(100dvh - 64px);
      z-index: 30; display: flex; flex-direction: column; overflow: hidden;
      background: #f1f5f9; color: #0f172a; font-family: 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif;
    }
    @media (min-width: 640px) { .capix-shell { top: 74px; height: calc(100dvh - 74px); } }
    html.dark .capix-shell { background: #050a18; color: #f1f5f9; }
    .capix-topbar {
      height: 52px; flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between;
      gap: 10px; padding: 0 14px; border-bottom: 1px solid rgba(15,23,42,.1);
      background: rgba(255,255,255,.97); backdrop-filter: blur(14px);
    }
    html.dark .capix-topbar { background: rgba(9,16,36,.97); border-color: rgba(148,163,184,.16); }
    .capix-body {
      flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 368px minmax(0, 1fr);
      overflow: hidden;
    }
    .capix-sidebar {
      display: flex; flex-direction: column; min-height: 0; overflow: hidden;
      background: #ffffff; border-right: 1px solid rgba(15,23,42,.1);
    }
    html.dark .capix-sidebar { background: #0b1328; border-color: rgba(148,163,184,.16); }
    .capix-tabs {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 8px;
      border-bottom: 1px solid rgba(15,23,42,.08); flex: 0 0 auto;
    }
    html.dark .capix-tabs { border-color: rgba(148,163,184,.14); }
    .capix-tab {
      border-radius: 10px; padding: 7px 4px; font-size: 10.5px; font-weight: 700; line-height: 1.2;
      display: flex; flex-direction: column; align-items: center; gap: 3px; cursor: pointer;
      color: #475569; background: transparent; border: 1px solid transparent; transition: all .15s;
    }
    html.dark .capix-tab { color: #94a3b8; }
    .capix-tab:hover { background: rgba(2,132,199,.07); color: #0284c7; }
    .capix-tab.active {
      background: linear-gradient(135deg, rgba(0,210,255,.16), rgba(16,185,129,.12));
      border-color: rgba(0,180,230,.45); color: #0369a1;
    }
    html.dark .capix-tab.active { color: #38bdf8; border-color: rgba(56,189,248,.45); }
    .capix-panel-scroll {
      flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px;
    }
    .capix-stage {
      display: flex; flex-direction: column; min-height: 0; overflow: hidden; padding: 10px 14px 10px; gap: 9px;
      background: radial-gradient(circle at 50% 25%, rgba(0,210,255,.08), transparent 62%), #e2e8f0;
    }
    html.dark .capix-stage {
      background: radial-gradient(circle at 50% 25%, rgba(0,210,255,.10), transparent 62%), #040814;
    }
    .capix-canvas-wrap {
      flex: 1 1 auto; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center;
      position: relative; overflow: hidden; padding: 4px;
    }
    #capix-preview-canvas {
      max-width: 100%; max-height: 100%; width: auto; height: auto; display: block; border-radius: 14px;
      box-shadow: 0 22px 54px -18px rgba(2,6,23,.55), 0 0 0 1px rgba(148,163,184,.25);
      cursor: grab; touch-action: none; background: #070d1d;
    }
    #capix-preview-canvas.dragging { cursor: grabbing; }
    .capix-card {
      background: #f8fafc; border: 1px solid rgba(15,23,42,.09); border-radius: 12px; padding: 11px;
    }
    html.dark .capix-card { background: rgba(15,23,42,.75); border-color: rgba(148,163,184,.16); }
    .capix-label {
      display: flex; justify-content: space-between; align-items: center;
      font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
      color: #475569; margin-bottom: 5px;
    }
    html.dark .capix-label { color: #94a3b8; }
    .capix-input, .capix-select {
      width: 100%; border-radius: 9px; border: 1px solid rgba(15,23,42,.14);
      background: #fff; color: #0f172a; padding: 7px 10px; font-size: 12px; font-weight: 600;
      outline: none; transition: border-color .15s;
    }
    html.dark .capix-input, html.dark .capix-select {
      background: #0f172a; color: #f1f5f9; border-color: rgba(148,163,184,.24);
    }
    .capix-input:focus, .capix-select:focus { border-color: #0ea5e9; }
    .capix-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      border-radius: 10px; padding: 8px 13px; font-size: 12px; font-weight: 700;
      border: 1px solid transparent; cursor: pointer; transition: all .15s; white-space: nowrap;
    }
    .capix-btn:disabled { opacity: .52; cursor: not-allowed; }
    .capix-btn-primary {
      background: linear-gradient(135deg, #0284c7, #06b6d4); color: #fff;
      box-shadow: 0 8px 20px -8px rgba(2,132,199,.65);
    }
    .capix-btn-primary:hover:not(:disabled) { filter: brightness(1.07); transform: translateY(-1px); }
    .capix-btn-accent {
      background: linear-gradient(135deg, #059669, #10b981); color: #fff;
      box-shadow: 0 8px 20px -8px rgba(16,185,129,.6);
    }
    .capix-btn-accent:hover:not(:disabled) { filter: brightness(1.07); }
    .capix-btn-ghost {
      background: rgba(15,23,42,.05); color: #1e293b; border-color: rgba(15,23,42,.12);
    }
    html.dark .capix-btn-ghost {
      background: rgba(148,163,184,.1); color: #e2e8f0; border-color: rgba(148,163,184,.2);
    }
    .capix-btn-ghost:hover:not(:disabled) { border-color: #0ea5e9; color: #0284c7; }
    html.dark .capix-btn-ghost:hover:not(:disabled) { color: #38bdf8; }
    .capix-tpl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .capix-tpl-card {
      border-radius: 12px; border: 2px solid rgba(15,23,42,.1); padding: 6px;
      background: #fff; cursor: pointer; text-align: left; transition: all .15s;
    }
    html.dark .capix-tpl-card { background: #0d162e; border-color: rgba(148,163,184,.16); }
    .capix-tpl-card:hover { border-color: #38bdf8; transform: translateY(-1px); }
    .capix-tpl-card.active {
      border-color: #00b8e6; box-shadow: 0 0 0 3px rgba(0,210,255,.22);
    }
    .capix-tpl-preview {
      height: 58px; border-radius: 8px; background: linear-gradient(135deg, #0b1224, #17254a);
      display: flex; align-items: center; justify-content: center; padding: 6px;
      overflow: hidden; position: relative; margin-bottom: 5px;
    }
    .capix-controls-bar {
      flex: 0 0 auto; display: flex; flex-direction: column; gap: 7px;
      padding: 10px 12px; border-radius: 14px; background: rgba(255,255,255,.92);
      border: 1px solid rgba(15,23,42,.1); backdrop-filter: blur(12px);
    }
    html.dark .capix-controls-bar { background: rgba(11,19,40,.92); border-color: rgba(148,163,184,.16); }
    .capix-timeline {
      position: relative; height: 32px; border-radius: 8px;
      background: rgba(15,23,42,.08); overflow: hidden; cursor: pointer; user-select: none;
    }
    html.dark .capix-timeline { background: rgba(148,163,184,.12); }
    .capix-tl-seg {
      position: absolute; top: 4px; bottom: 4px; border-radius: 5px;
      background: rgba(14,165,233,.28); border: 1px solid rgba(14,165,233,.55);
      font-size: 9.5px; font-weight: 700; color: #0c4a6e; padding: 0 5px;
      display: flex; align-items: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    html.dark .capix-tl-seg { color: #e0f2fe; background: rgba(56,189,248,.24); border-color: rgba(56,189,248,.52); }
    .capix-tl-seg.active {
      background: rgba(250,204,21,.36); border-color: #eab308; color: #422006;
    }
    html.dark .capix-tl-seg.active { color: #fef08a; background: rgba(250,204,21,.28); }
    .capix-playhead {
      position: absolute; top: 0; bottom: 0; width: 2.5px; background: #ef4444;
      pointer-events: none; z-index: 5; box-shadow: 0 0 8px rgba(239,68,68,.7);
    }
    .capix-seg-row {
      border-radius: 10px; border: 1px solid rgba(15,23,42,.1); padding: 8px; background: #fff;
      display: flex; flex-direction: column; gap: 6px; transition: border-color .15s;
    }
    html.dark .capix-seg-row { background: #0f172a; border-color: rgba(148,163,184,.16); }
    .capix-seg-row.active { border-color: #0ea5e9; box-shadow: 0 0 0 2px rgba(14,165,233,.18); }
    .capix-toast {
      position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
      z-index: 9999; padding: 9px 16px; border-radius: 12px; font-size: 12px; font-weight: 700;
      box-shadow: 0 16px 38px rgba(2,6,23,.38); pointer-events: none; max-width: 92vw; text-align: center;
    }
    .capix-chip-row { display: flex; flex-wrap: wrap; gap: 5px; }
    .capix-chip {
      border-radius: 8px; padding: 5px 9px; font-size: 11px; font-weight: 700; cursor: pointer;
      background: rgba(15,23,42,.06); color: #334155; border: 1px solid rgba(15,23,42,.1);
      transition: all .14s;
    }
    html.dark .capix-chip { background: rgba(148,163,184,.1); color: #cbd5e1; border-color: rgba(148,163,184,.18); }
    .capix-chip.active {
      background: #0284c7; color: #fff; border-color: #0284c7;
    }
    @media (max-width: 920px) {
      body.klorix-captionix-fullscreen { overflow: auto !important; }
      .capix-shell { position: relative; top: 0; height: auto; min-height: calc(100dvh - 64px); margin-top: 64px; overflow: visible; }
      .capix-body { grid-template-columns: 1fr; overflow: visible; }
      .capix-stage { order: -1; min-height: 50vh; }
      .capix-sidebar { border-right: 0; border-top: 1px solid rgba(15,23,42,.12); overflow: visible; }
      .capix-panel-scroll { max-height: none; overflow: visible; }
      .capix-canvas-wrap { min-height: 280px; max-height: 56vh; }
    }
  `;
  document.head.appendChild(st);
}

function loadPrefs() {
  try { return JSON.parse(lsGet(CAPIX_PREFS_LS) || '{}') || {}; } catch { return {}; }
}

function savePrefs() {
  if (!ctxState) return;
  lsSet(CAPIX_PREFS_LS, JSON.stringify({
    templateId: ctxState.templateId,
    language: ctxState.language,
    wordsPerChunk: ctxState.wordsPerChunk,
    posX: ctxState.posX,
    posY: ctxState.posY,
    fontFamily: ctxState.fontFamily,
    fontWeight: ctxState.fontWeight,
    fontScale: ctxState.fontScale,
    maxWidthPct: ctxState.maxWidthPct,
    textColor: ctxState.textColor,
    highlightColor: ctxState.highlightColor,
    strokeColor: ctxState.strokeColor,
    strokeWidth: ctxState.strokeWidth,
    boxColor: ctxState.boxColor,
    boxOpacity: ctxState.boxOpacity,
    boxRadius: ctxState.boxRadius,
    shadowBlur: ctxState.shadowBlur,
    uppercase: ctxState.uppercase,
    timingOffsetSec: ctxState.timingOffsetSec,
    exportFps: ctxState.exportFps,
    exportMbps: ctxState.exportMbps,
  }));
}

function createInitialState() {
  const p = loadPrefs();
  const tpl = TEMPLATES.find((t) => t.id === p.templateId) || TEMPLATES[0];
  return {
    apiKey: loadSharedKey(),
    showKeyPanel: false,
    textModels: [],
    activeTab: 'generate', // generate | templates | style | script
    language: p.language || 'auto',
    // Media
    mediaFile: null,
    mediaUrl: '',
    mediaName: '',
    mediaType: '', // 'video' | 'audio'
    videoEl: null,
    audioOnlyEl: null,
    videoW: 720,
    videoH: 1280,
    duration: 8.0,
    // Segments
    rawWords: DEMO_SEGMENTS.flatMap((s) => s.words.map((w) => ({ ...w }))),
    segments: DEMO_SEGMENTS.map((s) => ({ id: uid(), start: s.start, end: s.end, text: s.text, words: s.words.map((w) => ({ ...w })) })),
    isDemo: true,
    // Template & Style
    templateId: tpl.id,
    wordsPerChunk: Number.isFinite(p.wordsPerChunk) ? p.wordsPerChunk : tpl.defaults.wordsPerChunk,
    posX: Number.isFinite(p.posX) ? p.posX : 50,
    posY: Number.isFinite(p.posY) ? p.posY : 76,
    fontFamily: p.fontFamily || tpl.defaults.fontFamily,
    fontWeight: Number(p.fontWeight || tpl.defaults.fontWeight),
    fontScale: Number(p.fontScale || tpl.defaults.fontScale),
    maxWidthPct: Number(p.maxWidthPct || 86),
    textColor: p.textColor || tpl.defaults.textColor,
    highlightColor: p.highlightColor || tpl.defaults.highlightColor,
    strokeColor: p.strokeColor || tpl.defaults.strokeColor,
    strokeWidth: Number.isFinite(p.strokeWidth) ? p.strokeWidth : tpl.defaults.strokeWidth,
    boxColor: p.boxColor || tpl.defaults.boxColor,
    boxOpacity: Number.isFinite(p.boxOpacity) ? p.boxOpacity : tpl.defaults.boxOpacity,
    boxRadius: Number.isFinite(p.boxRadius) ? p.boxRadius : tpl.defaults.boxRadius,
    shadowBlur: Number.isFinite(p.shadowBlur) ? p.shadowBlur : tpl.defaults.shadowBlur,
    uppercase: Boolean(p.uppercase ?? tpl.defaults.uppercase),
    timingOffsetSec: Number.isFinite(p.timingOffsetSec) ? p.timingOffsetSec : 0,
    // Playback & Drag
    playing: false,
    currentTime: 0.9,
    lastTickMs: 0,
    draggingCaption: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    // Processing & Export
    busy: false,
    busyLabel: '',
    busyPct: 0,
    exporting: false,
    exportPct: 0,
    exportLabel: '',
    exportFps: Number(p.exportFps || 30),
    exportMbps: Number(p.exportMbps || 12),
    toast: '',
    toastTone: 'info',
  };
}

let toastTimer = null;
function showToast(msg, tone = 'info', ms = 3800) {
  if (!ctxState) return;
  ctxState.toast = String(msg || '');
  ctxState.toastTone = tone;
  let el = document.getElementById('capix-toast-el');
  if (!el) {
    el = document.createElement('div');
    el.id = 'capix-toast-el';
    el.className = 'capix-toast';
    document.body.appendChild(el);
  }
  const palette = tone === 'error'
    ? 'background:#dc2626;color:#fff;'
    : tone === 'success'
      ? 'background:#059669;color:#fff;'
      : 'background:#0f172a;color:#f8fafc;border:1px solid rgba(56,189,248,.4);';
  el.setAttribute('style', palette);
  el.textContent = ctxState.toast;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const e2 = document.getElementById('capix-toast-el');
    if (e2) e2.style.display = 'none';
  }, ms);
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
  const candidates = models
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const n = String(m.name || '');
      return methods.includes('generateContent') && /flash/i.test(n) &&
        !/(tts|image|embedding|aqa|live|robotics|computer-use|omni|banana)/i.test(n);
    })
    .map((m) => String(m.name));
  const tier = (n) => {
    const l = n.toLowerCase();
    // Prefer full Gemini 2.5 Flash / 3 Flash for highest Bangla & multilingual speech timing accuracy
    if (/gemini-2\.5-flash$/.test(l)) return 0;
    if (/gemini-3-flash|gemini-3\.5-flash$/.test(l)) return 1;
    if (/gemini-flash-latest/.test(l)) return 2;
    if (/gemini-2\.5-flash-lite|gemini-3\.5-flash-lite/.test(l)) return 3;
    if (/2\.0-flash/.test(l)) return 6;
    return 10;
  };
  candidates.sort((a, b) => tier(a) - tier(b) || a.localeCompare(b));
  return candidates.length
    ? Array.from(new Set(candidates)).slice(0, 6)
    : ['models/gemini-2.5-flash', 'models/gemini-flash-latest'];
}

async function callGeminiAudioTranscribe(base64Data, mimeType, durationSec, language) {
  if (!ctxState.apiKey) throw new Error('প্রথমে Google AI Studio Gemini API Key দিন।');
  if (!ctxState.textModels.length) {
    ctxState.textModels = await discoverModels(ctxState.apiKey);
  }
  const langHint = language === 'auto'
    ? 'Detect the spoken language automatically and transcribe verbatim in its native script (keep Bangla in Bangla script, English in English, etc.).'
    : language === 'bn-en'
      ? 'The speaker uses Bangla mixed with English words. Keep Bangla words in natural Bangla script and English tech/brand words in English script.'
      : `Transcribe verbatim in language code "${language}" using its native script.`;

  const prompt = [
    `You are a precision speech-to-subtitle transcriber. Listen carefully to this ${durationSec.toFixed(1)}-second audio clip and transcribe EVERY spoken word accurately with exact timestamps.`,
    langHint,
    `Rules:`,
    `- Do NOT translate, do NOT summarize, do NOT add speaker labels or descriptions of music/noise.`,
    `- Output ONLY valid JSON array of caption segments:`,
    `  [{"start":0.0,"end":2.4,"text":"exact spoken phrase","words":[{"word":"exact","start":0.0,"end":0.6}]}]`,
    `- Keep each segment short (3 to 7 spoken words, around 1.2s–3.5s) with strictly increasing timestamps between 0.0 and ${durationSec.toFixed(2)}.`,
    `- Include accurate word-level timestamps in "words" matching "text" word for word.`,
    `- If there is silence or no speech at all, return [].`,
  ].join('\n');

  let lastErr = null;
  for (const modelName of ctxState.textModels) {
    try {
      const cleanModel = modelName.startsWith('models/') ? modelName : `models/${modelName}`;
      const body = {
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: prompt },
          ],
        }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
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
      const raw = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (raw) return { raw, modelUsed: cleanModel };
      lastErr = new Error('Empty transcription response.');
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Caption generation failed.');
}

function parseJsonSafe(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try { return JSON.parse(s); } catch {}
  const a = s.indexOf('[');
  const b = s.lastIndexOf(']');
  if (a >= 0 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch {}
  }
  return [];
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  let bin = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

// Downsample decoded AudioBuffer slice to compact 16kHz mono 16-bit PCM WAV
function audioBufferSliceToWavBase64(audioBuf, startSec, endSec, targetRate = 16000) {
  const sr = audioBuf.sampleRate;
  const startSample = Math.max(0, Math.floor(startSec * sr));
  const endSample = Math.min(audioBuf.length, Math.ceil(endSec * sr));
  const len = Math.max(1, endSample - startSample);
  const ratio = sr / targetRate;
  const outLen = Math.max(1, Math.floor(len / ratio));
  const numCh = audioBuf.numberOfChannels;
  const channels = [];
  for (let c = 0; c < numCh; c += 1) channels.push(audioBuf.getChannelData(c));

  const wavBuf = new ArrayBuffer(44 + outLen * 2);
  const view = new DataView(wavBuf);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i += 1) view.setUint8(off + i, str.charCodeAt(i)); };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + outLen * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, outLen * 2, true);

  let offset = 44;
  for (let i = 0; i < outLen; i += 1) {
    const srcIdx = Math.min(audioBuf.length - 1, startSample + Math.floor(i * ratio));
    let sum = 0;
    for (let c = 0; c < numCh; c += 1) sum += channels[c][srcIdx];
    const sample = Math.max(-1, Math.min(1, sum / numCh));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return arrayBufferToBase64(wavBuf);
}

// ---------- WORD TIMING & DYNAMIC RE-CHUNKING ----------
function buildWordsForText(text, start, end) {
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const totalDur = Math.max(0.25, end - start);
  const weights = tokens.map((w) => Math.max(2, w.length));
  const sumW = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = start;
  return tokens.map((word, idx) => {
    const dur = idx === tokens.length - 1 ? Math.max(0.08, end - cursor) : (totalDur * weights[idx]) / sumW;
    const wObj = { word, start: Number(cursor.toFixed(3)), end: Number((cursor + dur).toFixed(3)) };
    cursor += dur;
    return wObj;
  });
}

function normalizeWordsList(rawSegments, maxDur) {
  const allWords = [];
  rawSegments.forEach((seg) => {
    const sStart = Math.max(0, Math.min(maxDur, Number(seg.start) || 0));
    const sEnd = Math.max(sStart + 0.18, Math.min(maxDur + 0.1, Number(seg.end) || sStart + 1.6));
    const text = String(seg.text || '').trim();
    if (!text) return;
    const textTokens = text.split(/\s+/).filter(Boolean);
    const hasValidWordTimings =
      Array.isArray(seg.words) &&
      seg.words.length === textTokens.length &&
      seg.words.every((w) => Number.isFinite(Number(w.start)) && Number.isFinite(Number(w.end)) && Number(w.end) > Number(w.start));
    if (hasValidWordTimings) {
      // Ensure word timings stay tightly anchored inside [sStart, sEnd] without drifting
      let prevEnd = sStart;
      seg.words.forEach((w, idx) => {
        const wt = String(w.word || w.text || textTokens[idx] || '').trim();
        if (!wt) return;
        const rawS = Number(w.start);
        const rawE = Number(w.end);
        const ws = Math.max(prevEnd, Math.min(sEnd - 0.04, rawS));
        const we = Math.max(ws + 0.05, Math.min(sEnd, rawE));
        allWords.push({ word: wt, start: Number(ws.toFixed(3)), end: Number(we.toFixed(3)) });
        prevEnd = ws + 0.02;
      });
    } else {
      allWords.push(...buildWordsForText(text, sStart, sEnd));
    }
  });
  // Strictly order and eliminate backward drift
  allWords.sort((a, b) => a.start - b.start);
  for (let i = 0; i < allWords.length; i += 1) {
    if (i > 0 && allWords[i].start < allWords[i - 1].start) {
      allWords[i].start = allWords[i - 1].start;
    }
    if (allWords[i].end <= allWords[i].start) {
      allWords[i].end = allWords[i].start + 0.2;
    }
    if (i < allWords.length - 1 && allWords[i].end > allWords[i + 1].start + 0.04) {
      allWords[i].end = Math.max(allWords[i].start + 0.06, allWords[i + 1].start);
    }
  }
  return allWords;
}

// Keep Gemini's exact segment boundaries & voice timestamps intact when first generated
function buildSyncedSegmentsFromRaw(rawSegments, maxDur) {
  const out = [];
  rawSegments.forEach((seg) => {
    const text = String(seg.text || '').trim();
    if (!text) return;
    const sStart = Math.max(0, Math.min(maxDur, Number(seg.start) || 0));
    const sEnd = Math.max(sStart + 0.2, Math.min(maxDur + 0.1, Number(seg.end) || sStart + 1.8));
    const textTokens = text.split(/\s+/).filter(Boolean);
    const hasValidWordTimings =
      Array.isArray(seg.words) &&
      seg.words.length === textTokens.length &&
      seg.words.every((w) => Number.isFinite(Number(w.start)) && Number.isFinite(Number(w.end)) && Number(w.end) > Number(w.start));
    const words = hasValidWordTimings
      ? seg.words.map((w, idx) => ({
        word: String(w.word || w.text || textTokens[idx]).trim(),
        start: Math.max(sStart, Math.min(sEnd - 0.03, Number(w.start))),
        end: Math.max(sStart + 0.05, Math.min(sEnd, Number(w.end))),
      }))
      : buildWordsForText(text, sStart, sEnd);
    out.push({ id: uid(), start: Number(sStart.toFixed(3)), end: Number(sEnd.toFixed(3)), text, words });
  });
  out.sort((a, b) => a.start - b.start);
  for (let i = 0; i < out.length - 1; i += 1) {
    if (out[i].end > out[i + 1].start) {
      out[i].end = Math.max(out[i].start + 0.12, out[i + 1].start);
      out[i].words = buildWordsForText(out[i].text, out[i].start, out[i].end);
    }
  }
  return out;
}

function regroupSegmentsFromWords(words, wordsPerChunk) {
  if (!words.length) return [];
  if (wordsPerChunk === 0) {
    // Natural phrase / line grouping (~7 words or pause > 0.65s)
    const out = [];
    let group = [];
    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      const prev = group[group.length - 1];
      const pause = prev ? (w.start - prev.end) : 0;
      const hitPunct = prev && /[।!?.;:]$/.test(prev.word);
      if (group.length && (group.length >= 8 || pause > 0.65 || (hitPunct && group.length >= 3))) {
        out.push({
          id: uid(),
          start: group[0].start,
          end: group[group.length - 1].end,
          text: group.map((x) => x.word).join(' '),
          words: group.map((x) => ({ ...x })),
        });
        group = [];
      }
      group.push(w);
    }
    if (group.length) {
      out.push({
        id: uid(),
        start: group[0].start,
        end: group[group.length - 1].end,
        text: group.map((x) => x.word).join(' '),
        words: group.map((x) => ({ ...x })),
      });
    }
    return out;
  }

  const size = Math.max(1, Number(wordsPerChunk) || 3);
  const out = [];
  let group = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    const prev = group[group.length - 1];
    const pause = prev ? (w.start - prev.end) : 0;
    if (group.length && (group.length >= size || (size > 1 && pause > 0.85))) {
      out.push({
        id: uid(),
        start: group[0].start,
        end: group[group.length - 1].end,
        text: group.map((x) => x.word).join(' '),
        words: group.map((x) => ({ ...x })),
      });
      group = [];
    }
    group.push(w);
  }
  if (group.length) {
    out.push({
      id: uid(),
      start: group[0].start,
      end: group[group.length - 1].end,
      text: group.map((x) => x.word).join(' '),
      words: group.map((x) => ({ ...x })),
    });
  }
  return out;
}

function syncRawWordsFromSegments() {
  if (!ctxState) return;
  const all = [];
  ctxState.segments.forEach((seg) => {
    if (!seg.words || !seg.words.length) {
      seg.words = buildWordsForText(seg.text, seg.start, seg.end);
    }
    seg.words.forEach((w) => all.push({ ...w }));
  });
  ctxState.rawWords = all;
}

// ---------- SRT / VTT / TXT PARSE & EXPORT ----------
function parseTimeToken(str) {
  const m = String(str || '').trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0').slice(0, 3)) / 1000;
  const m2 = String(str || '').trim().match(/(\d+):(\d+)[,.](\d+)/);
  if (m2) return Number(m2[1]) * 60 + Number(m2[2]) + Number(m2[3].padEnd(3, '0').slice(0, 3)) / 1000;
  return 0;
}

function parseSrtOrVtt(content) {
  const blocks = String(content || '').replace(/\r/g, '').replace(/^WEBVTT.*?\n\n/i, '').split(/\n{2,}/);
  const segs = [];
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx < 0) continue;
    const [a, c] = lines[timeIdx].split('-->');
    const start = parseTimeToken(a);
    const end = Math.max(start + 0.25, parseTimeToken(c));
    const text = lines.slice(timeIdx + 1).join(' ').replace(/<[^>]+>/g, '').trim();
    if (!text) continue;
    segs.push({ id: uid(), start, end, text, words: buildWordsForText(text, start, end) });
  }
  return segs;
}

function buildSrtText() {
  return ctxState.segments
    .map((s, i) => `${i + 1}\n${fmtSrtTime(s.start)} --> ${fmtSrtTime(s.end)}\n${s.text.trim()}\n`)
    .join('\n');
}

function buildVttText() {
  return `WEBVTT\n\n` + ctxState.segments
    .map((s) => `${fmtVttTime(s.start)} --> ${fmtVttTime(s.end)}\n${s.text.trim()}\n`)
    .join('\n');
}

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

// ---------- MEDIA LOADING ----------
function handleLoadMediaFile(file) {
  if (!file || !ctxState) return;
  const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v|avi)$/i.test(file.name);
  const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name);
  if (!isVideo && !isAudio) {
    showToast('দয়া করে একটি ভিডিও বা অডিও ফাইল আপলোড করুন।', 'error');
    return;
  }
  stopPlayback();
  if (ctxState.mediaUrl) {
    try { URL.revokeObjectURL(ctxState.mediaUrl); } catch {}
  }
  const url = URL.createObjectURL(file);
  ctxState.mediaFile = file;
  ctxState.mediaUrl = url;
  ctxState.mediaName = file.name;
  ctxState.mediaType = isVideo ? 'video' : 'audio';
  ctxState.videoEl = null;
  ctxState.audioOnlyEl = null;
  ctxState.currentTime = 0;

  if (isVideo) {
    const v = document.createElement('video');
    v.src = url;
    v.playsInline = true;
    v.preload = 'auto';
    v.muted = false;
    v.crossOrigin = 'anonymous';
    v.addEventListener('loadedmetadata', () => {
      if (!ctxState || ctxState.mediaUrl !== url) return;
      ctxState.videoW = Math.max(320, v.videoWidth || 720);
      ctxState.videoH = Math.max(320, v.videoHeight || 1280);
      ctxState.duration = Math.max(0.5, Number(v.duration) || 8);
      ctxState.videoEl = v;
      try { v.currentTime = 0.01; } catch {}
      showToast(`ভিডিও লোড হয়েছে (${ctxState.videoW}×${ctxState.videoH} · ${fmtTime(ctxState.duration)})`, 'success');
      renderUi();
      drawPreviewFrame(ctxState.currentTime);
    });
    v.addEventListener('seeked', () => {
      if (ctxState && !ctxState.playing) drawPreviewFrame(ctxState.currentTime);
    });
    v.addEventListener('error', () => {
      showToast('এই ভিডিও ফরম্যাট ব্রাউজারে সাপোর্ট করছে না। MP4 (H.264) ব্যবহার করুন।', 'error');
    });
    v.load();
  } else {
    const a = document.createElement('audio');
    a.src = url;
    a.preload = 'auto';
    a.addEventListener('loadedmetadata', () => {
      if (!ctxState || ctxState.mediaUrl !== url) return;
      ctxState.videoW = 1080;
      ctxState.videoH = 1080;
      ctxState.duration = Math.max(0.5, Number(a.duration) || 8);
      ctxState.audioOnlyEl = a;
      showToast(`অডিও লোড হয়েছে (${fmtTime(ctxState.duration)})`, 'success');
      renderUi();
      drawPreviewFrame(ctxState.currentTime);
    });
    a.load();
  }
}

// ---------- AUTO-TRANSCRIBE WITH CHUNKING ----------
async function handleGenerateCaptions() {
  if (!ctxState || ctxState.busy) return;
  if (!ctxState.apiKey) {
    ctxState.showKeyPanel = true;
    showToast('প্রথমে আপনার ফ্রি Google AI Studio Gemini API Key দিন।', 'error');
    renderUi();
    return;
  }
  if (!ctxState.mediaFile) {
    showToast('প্রথমে একটি ভিডিও বা অডিও ফাইল আপলোড করুন।', 'error');
    return;
  }

  stopPlayback();
  ctxState.busy = true;
  ctxState.busyPct = 8;
  ctxState.busyLabel = 'অডিও এক্সট্রাক্ট হচ্ছে...';
  renderUi();

  try {
    const file = ctxState.mediaFile;
    let decoded = null;
    try {
      const ab = await file.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      decoded = await ac.decodeAudioData(ab.slice(0));
      try { await ac.close(); } catch {}
    } catch {
      decoded = null;
    }

    const collected = [];
    if (decoded && decoded.duration > 0.1) {
      const totalDur = decoded.duration;
      const chunkLen = 55; // ~1.76 MB WAV per chunk at 16kHz mono
      const chunks = [];
      for (let t = 0; t < totalDur; t += chunkLen) {
        chunks.push({ start: t, end: Math.min(totalDur, t + chunkLen) });
      }
      for (let i = 0; i < chunks.length; i += 1) {
        const ch = chunks[i];
        ctxState.busyPct = Math.round(18 + ((i) / chunks.length) * 74);
        ctxState.busyLabel = chunks.length > 1
          ? `AI ক্যাপশন তৈরি হচ্ছে (${i + 1}/${chunks.length})...`
          : 'AI ক্যাপশন তৈরি হচ্ছে...';
        renderUi();

        const wavB64 = audioBufferSliceToWavBase64(decoded, ch.start, ch.end, 16000);
        const { raw } = await callGeminiAudioTranscribe(wavB64, 'audio/wav', ch.end - ch.start, ctxState.language);
        const parsed = parseJsonSafe(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((seg) => {
            const shifted = {
              start: (Number(seg.start) || 0) + ch.start,
              end: (Number(seg.end) || 0) + ch.start,
              text: String(seg.text || '').trim(),
              words: Array.isArray(seg.words)
                ? seg.words.map((w) => ({
                  word: String(w.word || w.text || '').trim(),
                  start: (Number(w.start) || 0) + ch.start,
                  end: (Number(w.end) || 0) + ch.start,
                }))
                : undefined,
            };
            if (shifted.text) collected.push(shifted);
          });
        }
      }
    } else if (file.size <= 14 * 1024 * 1024) {
      ctxState.busyPct = 40;
      ctxState.busyLabel = 'AI অডিও স্ক্যান করছে...';
      renderUi();
      const ab = await file.arrayBuffer();
      const b64 = arrayBufferToBase64(ab);
      const mime = file.type || (ctxState.mediaType === 'audio' ? 'audio/mp3' : 'video/mp4');
      const { raw } = await callGeminiAudioTranscribe(b64, mime, ctxState.duration, ctxState.language);
      const parsed = parseJsonSafe(raw);
      if (Array.isArray(parsed)) collected.push(...parsed);
    } else {
      throw new Error('বড় ভিডিওটি ডিকোড করা যায়নি। দয়া করে ছোট MP4 অথবা MP3/WAV অডিও ফাইল আপলোড করুন।');
    }

    const syncedSegs = buildSyncedSegmentsFromRaw(collected, ctxState.duration);
    const words = normalizeWordsList(collected, ctxState.duration);
    if (!syncedSegs.length || !words.length) {
      showToast('ভিডিওতে কোনো স্পষ্ট কথা পাওয়া যায়নি। অন্য ভিডিও বা ভাষা চেক করুন।', 'error', 4600);
      return;
    }

    ctxState.rawWords = words;
    // Keep Gemini's exact phrase-to-voice timing by default; only re-chunk if user explicitly clicked 1/2/3/5 words
    ctxState.segments = syncedSegs;
    ctxState.isDemo = false;
    ctxState.currentTime = ctxState.segments[0]?.start || 0;
    if (ctxState.videoEl) {
      try { ctxState.videoEl.currentTime = ctxState.currentTime; } catch {}
    }
    ctxState.activeTab = 'templates';
    showToast(`সফল! ${ctxState.segments.length} টি ভয়েস-সিঙ্কড ক্যাপশন তৈরি হয়েছে — যেকোনো স্টাইল সিলেক্ট করুন।`, 'success', 4800);
  } catch (err) {
    showToast(err?.message || 'ক্যাপশন তৈরি করতে সমস্যা হয়েছে।', 'error', 5200);
  } finally {
    if (ctxState) {
      ctxState.busy = false;
      ctxState.busyPct = 0;
      ctxState.busyLabel = '';
      renderUi();
      drawPreviewFrame(ctxState.currentTime);
    }
  }
}

// ---------- CANVAS 2D CAPTION RENDERER ----------
function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function getActiveSegment(t) {
  if (!ctxState?.segments?.length) return null;
  for (let i = 0; i < ctxState.segments.length; i += 1) {
    const s = ctxState.segments[i];
    if (t >= s.start - 0.04 && t <= s.end + 0.08) return { seg: s, idx: i };
  }
  return null;
}

function getActiveWordIdx(seg, t) {
  const words = seg.words || [];
  if (!words.length) return -1;
  for (let i = 0; i < words.length; i += 1) {
    if (t >= words[i].start - 0.03 && t <= words[i].end + 0.05) return i;
  }
  // Between words inside same segment — highlight most recent word started
  let last = 0;
  for (let i = 0; i < words.length; i += 1) {
    if (t >= words[i].start) last = i;
  }
  return last;
}

function hexToRgba(hex, alpha) {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

function renderCaptionOverlay(ctx, cw, ch, rawT, opts) {
  // Apply optional user timing offset so every single template shares the exact same synced timestamp
  const t = Math.max(0, rawT - (Number(opts.timingOffsetSec) || 0));
  const found = getActiveSegment(t);
  if (!found) return null;
  const seg = found.seg;
  const tpl = opts.templateId;
  const minDim = Math.min(cw, ch);
  const baseFontPx = Math.max(18, Math.round(minDim * 0.068 * opts.fontScale));
  const family = opts.fontFamily === 'Hind Siliguri'
    ? `'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`
    : `'${opts.fontFamily}', 'Hind Siliguri', sans-serif`;
  ctx.font = `${opts.fontWeight} ${baseFontPx}px ${family}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const words = (seg.words && seg.words.length ? seg.words : buildWordsForText(seg.text, seg.start, seg.end)).map((w) => ({
    ...w,
    display: opts.uppercase ? w.word.toUpperCase() : w.word,
  }));
  if (!words.length) return null;

  const activeIdx = getActiveWordIdx(seg, t);
  const cx = (opts.posX / 100) * cw;
  const cy = (opts.posY / 100) * ch;
  const maxLineW = cw * (opts.maxWidthPct / 100);
  const spaceW = ctx.measureText(' ').width * 1.12;
  const lineH = baseFontPx * 1.28;

  // --- TEMPLATE: ONE WORD ONLY ---
  if (tpl === 'one-word') {
    const wObj = words[Math.max(0, Math.min(words.length - 1, activeIdx))];
    const elapsed = Math.max(0, t - wObj.start);
    const pop = elapsed < 0.12 ? 0.72 + (elapsed / 0.12) * 0.36 : Math.max(1.0, 1.08 - (elapsed - 0.12) * 0.4);
    const text = wObj.display;
    const tw = ctx.measureText(text).width;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    if (opts.shadowBlur > 0) {
      ctx.shadowColor = hexToRgba(opts.highlightColor, 0.55);
      ctx.shadowBlur = opts.shadowBlur * (cw / 720);
      ctx.shadowOffsetY = 4 * (cw / 720);
    }
    if (opts.strokeWidth > 0) {
      ctx.strokeStyle = opts.strokeColor;
      ctx.lineWidth = opts.strokeWidth * (cw / 720);
      ctx.strokeText(text, -tw / 2, 0);
    }
    ctx.fillStyle = opts.highlightColor;
    ctx.fillText(text, -tw / 2, 0);
    ctx.restore();
    return { x: cx - (tw * pop) / 2 - 16, y: cy - (lineH * pop) / 2 - 10, w: tw * pop + 32, h: lineH * pop + 20 };
  }

  // --- TEMPLATE: TYPEWRITER (Word-timestamp synced!) ---
  if (tpl === 'typewriter') {
    const built = [];
    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      if (t < w.start - 0.02) break;
      const wDur = Math.max(0.08, w.end - w.start);
      const wProg = Math.max(0, Math.min(1, (t - w.start) / (wDur * 0.78)));
      const chars = Math.max(1, Math.round(w.display.length * wProg));
      built.push(w.display.slice(0, chars));
    }
    const shown = built.length ? built.join(' ') : words[0].display.slice(0, 1);
    const showCursor = Math.floor(t * 3.8) % 2 === 0;
    const displayWords = shown.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const dw of displayWords) {
      const next = cur ? `${cur} ${dw}` : dw;
      if (ctx.measureText(next).width > maxLineW && cur) {
        lines.push(cur);
        cur = dw;
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
    const boxPadX = baseFontPx * 0.6;
    const boxPadY = baseFontPx * 0.4;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l + (showCursor ? '|' : '')).width), baseFontPx * 2);
    const totalH = lines.length * lineH;
    const boxW = widest + boxPadX * 2;
    const boxH = totalH + boxPadY * 2;
    const bx = cx - boxW / 2;
    const by = cy - boxH / 2;

    if (opts.boxOpacity > 0.01) {
      ctx.save();
      roundRectPath(ctx, bx, by, boxW, boxH, opts.boxRadius * (cw / 720));
      ctx.fillStyle = hexToRgba(opts.boxColor, opts.boxOpacity);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(opts.highlightColor, 0.35);
      ctx.lineWidth = Math.max(1.5, 2 * (cw / 720));
      ctx.stroke();
      ctx.restore();
    }
    lines.forEach((line, li) => {
      const lw = ctx.measureText(line).width;
      const lx = cx - lw / 2 - (li === lines.length - 1 && showCursor ? baseFontPx * 0.12 : 0);
      const ly = by + boxPadY + li * lineH + lineH / 2;
      if (opts.shadowBlur > 0) {
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = opts.shadowBlur * (cw / 720);
      }
      ctx.fillStyle = opts.textColor;
      ctx.fillText(line, lx, ly);
      if (li === lines.length - 1 && showCursor) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = opts.highlightColor;
        ctx.fillRect(lx + lw + 4 * (cw / 720), ly - baseFontPx * 0.42, Math.max(2.5, 4 * (cw / 720)), baseFontPx * 0.84);
      }
    });
    return { x: bx, y: by, w: boxW, h: boxH };
  }

  // --- WRAP WORDS INTO LINES FOR MULTI-WORD TEMPLATES ---
  const lines = [];
  let curLine = [];
  let curW = 0;
  words.forEach((w, idx) => {
    const ww = ctx.measureText(w.display).width;
    const item = { ...w, idx, w: ww };
    if (curLine.length && curW + spaceW + ww > maxLineW) {
      lines.push({ items: curLine, width: curW });
      curLine = [item];
      curW = ww;
    } else {
      curW += (curLine.length ? spaceW : 0) + ww;
      curLine.push(item);
    }
  });
  if (curLine.length) lines.push({ items: curLine, width: curW });

  const totalH = lines.length * lineH;
  const maxLineMeasured = Math.max(...lines.map((l) => l.width), baseFontPx * 2);
  const padX = baseFontPx * 0.56;
  const padY = baseFontPx * 0.34;
  const boxW = maxLineMeasured + padX * 2;
  const boxH = totalH + padY * 2;
  const bx = cx - boxW / 2;
  const by = cy - boxH / 2;

  // Optional background box (cinema-box, glass-pill, karaoke-fill, dual-contrast, custom opacity)
  if (opts.boxOpacity > 0.01) {
    ctx.save();
    roundRectPath(ctx, bx, by, boxW, boxH, opts.boxRadius * (cw / 720));
    ctx.fillStyle = hexToRgba(opts.boxColor, opts.boxOpacity);
    ctx.fill();
    if (tpl === 'glass-pill') {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1.5, 2 * (cw / 720));
      ctx.stroke();
      // Accent bar on left
      roundRectPath(ctx, bx + 10 * (cw / 720), by + boxH * 0.24, Math.max(4, 5 * (cw / 720)), boxH * 0.52, 4);
      ctx.fillStyle = opts.highlightColor;
      ctx.fill();
    }
    ctx.restore();
  }

  const scaleFactor = cw / 720;
  lines.forEach((line, li) => {
    let cursorX = cx - line.width / 2;
    const ly = cy - totalH / 2 + li * lineH + lineH / 2;
    line.items.forEach((item) => {
      const isActive = item.idx === activeIdx;
      const isPast = item.idx < activeIdx;
      const wordElapsed = Math.max(0, t - item.start);
      const wordDur = Math.max(0.08, item.end - item.start);
      const wordProg = Math.max(0, Math.min(1, wordElapsed / wordDur));

      ctx.save();
      const wordCenterX = cursorX + item.w / 2;

      // Active Word Pop scale
      if (isActive && (tpl === 'active-pop' || tpl === 'gradient-fire' || tpl === 'comic-punch')) {
        const sc = wordElapsed < 0.1 ? 1.0 + (wordElapsed / 0.1) * 0.16 : Math.max(1.06, 1.16 - (wordElapsed - 0.1) * 0.28);
        ctx.translate(wordCenterX, ly);
        ctx.scale(sc, sc);
        ctx.translate(-wordCenterX, -ly);
      }

      // Neon Pill behind active word
      if (isActive && tpl === 'neon-pill') {
        const ppX = baseFontPx * 0.24;
        const ppY = baseFontPx * 0.12;
        ctx.save();
        roundRectPath(ctx, cursorX - ppX, ly - baseFontPx * 0.56 - ppY, item.w + ppX * 2, baseFontPx * 1.12 + ppY * 2, baseFontPx * 0.34);
        ctx.fillStyle = opts.highlightColor;
        ctx.shadowColor = hexToRgba(opts.highlightColor, 0.72);
        ctx.shadowBlur = Math.max(12, opts.shadowBlur * scaleFactor);
        ctx.fill();
        ctx.restore();
      }

      // Comic Punch hard offset shadow
      if (tpl === 'comic-punch') {
        const off = Math.max(3, 5 * scaleFactor);
        ctx.fillStyle = '#05050a';
        ctx.fillText(item.display, cursorX + off, ly + off);
      }

      // Drop shadow / glow
      if (opts.shadowBlur > 0 && tpl !== 'comic-punch') {
        ctx.shadowColor = isActive && tpl !== 'minimal' ? hexToRgba(opts.highlightColor, 0.45) : 'rgba(0,0,0,0.72)';
        ctx.shadowBlur = opts.shadowBlur * scaleFactor;
        ctx.shadowOffsetY = 3 * scaleFactor;
      }

      // Stroke
      if (opts.strokeWidth > 0 && !(isActive && tpl === 'neon-pill')) {
        ctx.strokeStyle = opts.strokeColor;
        ctx.lineWidth = opts.strokeWidth * scaleFactor;
        ctx.strokeText(item.display, cursorX, ly);
      }

      // Dual-contrast alpha
      if (tpl === 'dual-contrast') {
        ctx.globalAlpha = isActive ? 1 : (isPast ? 0.85 : 0.34);
      }

      // Fill logic per template
      if (tpl === 'karaoke-fill') {
        ctx.fillStyle = isPast ? opts.highlightColor : opts.textColor;
        ctx.fillText(item.display, cursorX, ly);
        if (isActive) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(cursorX - 2, ly - lineH, item.w * wordProg + 4, lineH * 2);
          ctx.clip();
          ctx.fillStyle = opts.highlightColor;
          ctx.fillText(item.display, cursorX, ly);
          ctx.restore();
        }
      } else if (tpl === 'gradient-fire' && isActive) {
        const grad = ctx.createLinearGradient(cursorX, ly - baseFontPx * 0.5, cursorX + item.w, ly + baseFontPx * 0.5);
        grad.addColorStop(0, '#FFE14D');
        grad.addColorStop(0.55, opts.highlightColor);
        grad.addColorStop(1, '#FF006E');
        ctx.fillStyle = grad;
        ctx.fillText(item.display, cursorX, ly);
      } else if (tpl === 'neon-pill' && isActive) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#071120';
        ctx.fillText(item.display, cursorX, ly);
      } else if (tpl === 'minimal') {
        ctx.fillStyle = opts.textColor;
        ctx.fillText(item.display, cursorX, ly);
      } else if (tpl === 'underline-glow') {
        ctx.fillStyle = isActive ? opts.highlightColor : opts.textColor;
        ctx.fillText(item.display, cursorX, ly);
        if (isActive) {
          ctx.save();
          ctx.shadowColor = opts.highlightColor;
          ctx.shadowBlur = 12 * scaleFactor;
          ctx.fillStyle = opts.highlightColor;
          const uw = Math.max(8, item.w * Math.min(1, wordProg * 1.4 + 0.15));
          roundRectPath(ctx, cursorX, ly + baseFontPx * 0.44, uw, Math.max(3, 5 * scaleFactor), 4);
          ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = isActive ? opts.highlightColor : opts.textColor;
        ctx.fillText(item.display, cursorX, ly);
      }

      ctx.restore();
      cursorX += item.w + spaceW;
    });
  });

  return { x: bx, y: by, w: boxW, h: boxH };
}

function drawBackdropDemo(ctx, cw, ch, t) {
  const g = ctx.createLinearGradient(0, 0, cw, ch);
  g.addColorStop(0, '#071126');
  g.addColorStop(0.52, '#10244a');
  g.addColorStop(1, '#091a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle ambient orbs
  const ox = cw * (0.3 + 0.15 * Math.sin(t * 0.55));
  const oy = ch * (0.28 + 0.08 * Math.cos(t * 0.45));
  const rg = ctx.createRadialGradient(ox, oy, 10, ox, oy, Math.max(cw, ch) * 0.5);
  rg.addColorStop(0, 'rgba(0,210,255,0.22)');
  rg.addColorStop(1, 'rgba(0,210,255,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle waveform bars near bottom
  const bars = 28;
  const bw = (cw * 0.62) / bars;
  const startX = cw * 0.19;
  const baseY = ch * 0.42;
  ctx.fillStyle = 'rgba(56,189,248,0.24)';
  for (let i = 0; i < bars; i += 1) {
    const h = (0.25 + 0.75 * Math.abs(Math.sin(t * 3.2 + i * 0.55))) * Math.min(cw, ch) * 0.12;
    roundRectPath(ctx, startX + i * bw, baseY - h / 2, bw * 0.55, h, 4);
    ctx.fill();
  }

  // Subtle helper text
  ctx.save();
  ctx.fillStyle = 'rgba(226,232,240,0.48)';
  ctx.font = `600 ${Math.max(13, Math.round(Math.min(cw, ch) * 0.032))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(ctxState.mediaType === 'audio' ? ctxState.mediaName : 'DEMO PREVIEW · Upload any video to start', cw / 2, ch * 0.2);
  ctx.restore();
}

function drawPreviewFrame(t) {
  if (!ctxState) return;
  const canvas = document.getElementById('capix-preview-canvas');
  if (!canvas) return;
  const cw = ctxState.videoW || 720;
  const ch = ctxState.videoH || 1280;
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, cw, ch);

  if (ctxState.videoEl && ctxState.videoEl.readyState >= 2) {
    ctx.drawImage(ctxState.videoEl, 0, 0, cw, ch);
  } else {
    drawBackdropDemo(ctx, cw, ch, t);
  }

  // Draw placement snap crosshair guides while dragging
  if (ctxState.draggingCaption) {
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(0,229,255,0.65)';
    ctx.lineWidth = Math.max(1.5, cw / 480);
    if (Math.abs(ctxState.posX - 50) <= 2.5) {
      ctx.beginPath(); ctx.moveTo(cw / 2, 0); ctx.lineTo(cw / 2, ch); ctx.stroke();
    }
    if (Math.abs(ctxState.posY - 50) <= 2.5) {
      ctx.beginPath(); ctx.moveTo(0, ch / 2); ctx.lineTo(cw, ch / 2); ctx.stroke();
    }
    ctx.restore();
  }

  const box = renderCaptionOverlay(ctx, cw, ch, t, ctxState);

  if (ctxState.draggingCaption && box) {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, cw / 360);
    roundRectPath(ctx, box.x - 6, box.y - 6, box.w + 12, box.h + 12, 10);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- PLAYBACK LOOP ----------
function updatePlaybackUi() {
  if (!ctxState) return;
  const pct = ctxState.duration > 0 ? Math.min(100, Math.max(0, (ctxState.currentTime / ctxState.duration) * 100)) : 0;
  const ph = document.getElementById('capix-playhead');
  if (ph) ph.style.left = `${pct}%`;
  const tc = document.getElementById('capix-timecode');
  if (tc) tc.textContent = `${fmtTime(ctxState.currentTime)} / ${fmtTime(ctxState.duration)}`;
  const active = getActiveSegment(ctxState.currentTime - (Number(ctxState.timingOffsetSec) || 0));
  const segEls = document.querySelectorAll('[data-capix-seg-id]');
  segEls.forEach((el) => {
    const isAct = active && el.getAttribute('data-capix-seg-id') === active.seg.id;
    el.classList.toggle('active', Boolean(isAct));
  });
}

function tickLoop(now) {
  if (!ctxState) return;
  if (ctxState.playing) {
    const dt = Math.min(0.1, Math.max(0, (now - (ctxState.lastTickMs || now)) / 1000));
    ctxState.lastTickMs = now;
    if (ctxState.videoEl && ctxState.mediaType === 'video') {
      ctxState.currentTime = ctxState.videoEl.currentTime;
      if (ctxState.videoEl.ended || ctxState.currentTime >= ctxState.duration - 0.02) {
        stopPlayback();
        ctxState.currentTime = ctxState.duration;
      }
    } else if (ctxState.audioOnlyEl && ctxState.mediaType === 'audio') {
      ctxState.currentTime = ctxState.audioOnlyEl.currentTime;
      if (ctxState.audioOnlyEl.ended) {
        stopPlayback();
        ctxState.currentTime = ctxState.duration;
      }
    } else {
      ctxState.currentTime += dt;
      if (ctxState.currentTime >= ctxState.duration) {
        ctxState.currentTime = 0;
      }
    }
    drawPreviewFrame(ctxState.currentTime);
    updatePlaybackUi();
    rafId = requestAnimationFrame(tickLoop);
  }
}

function startPlayback() {
  if (!ctxState || ctxState.playing) return;
  if (ctxState.currentTime >= ctxState.duration - 0.08) ctxState.currentTime = 0;
  ctxState.playing = true;
  ctxState.lastTickMs = performance.now();
  if (ctxState.videoEl && ctxState.mediaType === 'video') {
    try {
      ctxState.videoEl.currentTime = ctxState.currentTime;
      ctxState.videoEl.muted = false;
      ctxState.videoEl.play().catch(() => {});
    } catch {}
  } else if (ctxState.audioOnlyEl && ctxState.mediaType === 'audio') {
    try {
      ctxState.audioOnlyEl.currentTime = ctxState.currentTime;
      ctxState.audioOnlyEl.play().catch(() => {});
    } catch {}
  }
  const btn = document.getElementById('capix-btn-play');
  if (btn) btn.innerHTML = '⏸ Pause';
  rafId = requestAnimationFrame(tickLoop);
}

function stopPlayback() {
  if (!ctxState) return;
  ctxState.playing = false;
  cancelAnimationFrame(rafId);
  if (ctxState.videoEl) { try { ctxState.videoEl.pause(); } catch {} }
  if (ctxState.audioOnlyEl) { try { ctxState.audioOnlyEl.pause(); } catch {} }
  const btn = document.getElementById('capix-btn-play');
  if (btn) btn.innerHTML = '▶ Play';
}

function seekTo(sec) {
  if (!ctxState) return;
  const clamped = Math.max(0, Math.min(ctxState.duration, Number(sec) || 0));
  ctxState.currentTime = clamped;
  if (ctxState.videoEl && ctxState.mediaType === 'video') {
    try { ctxState.videoEl.currentTime = clamped; } catch {}
  } else if (ctxState.audioOnlyEl && ctxState.mediaType === 'audio') {
    try { ctxState.audioOnlyEl.currentTime = clamped; } catch {}
  }
  drawPreviewFrame(clamped);
  updatePlaybackUi();
}

// ---------- BURN-IN VIDEO EXPORT (PRESERVES ORIGINAL VIDEO AUDIO!) ----------
async function handleExportVideo() {
  if (!ctxState || ctxState.exporting) return;
  if (!ctxState.mediaUrl) {
    showToast('ভিডিও এক্সপোর্ট করতে আগে একটি ভিডিও আপলোড করুন।', 'error');
    return;
  }
  stopPlayback();
  ctxState.exporting = true;
  ctxState.exportPct = 2;
  ctxState.exportLabel = 'এক্সপোর্ট প্রস্তুত হচ্ছে...';
  renderUi();

  const srcW = ctxState.videoW || 720;
  const srcH = ctxState.videoH || 1280;
  const maxEdge = 1920;
  const scale = Math.max(srcW, srcH) > maxEdge ? maxEdge / Math.max(srcW, srcH) : 1;
  const expW = Math.round((srcW * scale) / 2) * 2;
  const expH = Math.round((srcH * scale) / 2) * 2;
  const fps = Math.max(24, Math.min(60, Number(ctxState.exportFps) || 30));
  const bitrate = Math.max(2, Math.min(36, Number(ctxState.exportMbps) || 12)) * 1_000_000;

  const expCanvas = document.createElement('canvas');
  expCanvas.width = expW;
  expCanvas.height = expH;
  const expCtx = expCanvas.getContext('2d');

  // Fresh hidden media element so preview playback element NEVER loses audio!
  let expMedia = null;
  let audioCtx = null;
  let mediaDest = null;

  try {
    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const chosenMime = mimeCandidates.find((m) => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    const canvasStream = expCanvas.captureStream(fps);
    const combinedTracks = [...canvasStream.getVideoTracks()];

    expMedia = document.createElement(ctxState.mediaType === 'audio' ? 'audio' : 'video');
    expMedia.src = ctxState.mediaUrl;
    expMedia.muted = false;
    expMedia.playsInline = true;
    expMedia.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      expMedia.addEventListener('loadeddata', resolve, { once: true });
      expMedia.addEventListener('error', () => reject(new Error('Export media failed to load.')), { once: true });
      expMedia.load();
    });

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const srcNode = audioCtx.createMediaElementSource(expMedia);
      mediaDest = audioCtx.createMediaStreamDestination();
      srcNode.connect(mediaDest);
      const audioTracks = mediaDest.stream.getAudioTracks();
      if (audioTracks.length) combinedTracks.push(...audioTracks);
      if (audioCtx.state === 'suspended') await audioCtx.resume();
    } catch {
      // Fallback: if audio context unavailable, proceed silently
    }

    const outStream = new MediaStream(combinedTracks);
    const recOpts = { videoBitsPerSecond: bitrate };
    if (chosenMime) recOpts.mimeType = chosenMime;
    const recorder = new MediaRecorder(outStream, recOpts);
    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => resolve();
    });

    const totalDur = Math.max(0.5, Number(expMedia.duration) || ctxState.duration);
    recorder.start(200);
    expMedia.currentTime = 0;
    await expMedia.play();

    const styleSnapshot = { ...ctxState };
    let drawRunning = true;
    const renderExportTick = () => {
      if (!drawRunning || !expMedia) return;
      const t = expMedia.currentTime || 0;
      expCtx.clearRect(0, 0, expW, expH);
      if (ctxState.mediaType === 'video' && expMedia.readyState >= 2) {
        expCtx.drawImage(expMedia, 0, 0, expW, expH);
      } else {
        drawBackdropDemo(expCtx, expW, expH, t);
      }
      renderCaptionOverlay(expCtx, expW, expH, t, styleSnapshot);
      const pct = Math.min(99, Math.round((t / totalDur) * 100));
      if (ctxState) {
        ctxState.exportPct = pct;
        ctxState.exportLabel = `রেন্ডার হচ্ছে... ${pct}%`;
        const bar = document.getElementById('capix-exp-bar');
        const lbl = document.getElementById('capix-exp-lbl');
        if (bar) bar.style.width = `${pct}%`;
        if (lbl) lbl.textContent = ctxState.exportLabel;
      }
      if (!expMedia.ended && t < totalDur - 0.03) {
        requestAnimationFrame(renderExportTick);
      }
    };
    requestAnimationFrame(renderExportTick);

    await new Promise((resolve) => {
      const checkEnd = () => {
        if (!expMedia || expMedia.ended || expMedia.currentTime >= totalDur - 0.03) {
          resolve();
        } else {
          setTimeout(checkEnd, 120);
        }
      };
      expMedia.addEventListener('ended', resolve, { once: true });
      checkEnd();
    });

    drawRunning = false;
    await new Promise((r) => setTimeout(r, 180));
    try { recorder.stop(); } catch {}
    await donePromise;

    const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: chosenMime || 'video/webm' });
    const baseName = (ctxState.mediaName || 'captionix-video').replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${baseName}-captioned.${ext}`);
    showToast(`এক্সপোর্ট সফল! ${baseName}-captioned.${ext} ডাউনলোড হচ্ছে।`, 'success', 4800);
  } catch (err) {
    showToast(err?.message || 'ভিডিও এক্সপোর্ট করতে সমস্যা হয়েছে।', 'error', 5000);
  } finally {
    if (expMedia) { try { expMedia.pause(); expMedia.src = ''; } catch {} }
    if (audioCtx) { try { await audioCtx.close(); } catch {} }
    if (ctxState) {
      ctxState.exporting = false;
      ctxState.exportPct = 0;
      ctxState.exportLabel = '';
      renderUi();
      drawPreviewFrame(ctxState.currentTime);
    }
  }
}

// ---------- TEMPLATE CARD MINI PREVIEW HTML ----------
function renderTemplateMiniPreview(tpl) {
  const c = tpl.defaults;
  const baseStyle = `font-family:'${c.fontFamily}','Hind Siliguri',sans-serif;font-weight:${c.fontWeight};line-height:1.15;font-size:13px;`;
  switch (tpl.id) {
    case 'active-pop':
      return `<div style="${baseStyle}text-shadow:0 2px 0 #090d16,0 0 8px rgba(0,0,0,.8);"><span style="color:#fff">Say </span><span style="color:#ffe14d;display:inline-block;transform:scale(1.16);">WOW</span></div>`;
    case 'neon-pill':
      return `<div style="${baseStyle}color:#fff;">Go <span style="background:#00e5ff;color:#071120;padding:2px 7px;border-radius:999px;box-shadow:0 0 12px rgba(0,229,255,.75);">LIVE</span> now</div>`;
    case 'one-word':
      return `<div style="${baseStyle}font-size:18px;color:#ffe14d;text-shadow:0 3px 0 #050810,0 0 12px rgba(255,225,77,.55);">FOCUS</div>`;
    case 'typewriter':
      return `<div style="font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:700;color:#f8fafc;background:rgba(9,15,30,.85);padding:5px 9px;border-radius:7px;border:1px solid rgba(56,189,248,.4);">Typing<span style="color:#38bdf8;">|</span></div>`;
    case 'karaoke-fill':
      return `<div style="${baseStyle}background:rgba(5,10,24,.6);padding:4px 8px;border-radius:8px;"><span style="color:#22c55e;">Sing </span><span style="background:linear-gradient(90deg,#22c55e 55%,#cbd5e1 55%);-webkit-background-clip:text;color:transparent;">along</span></div>`;
    case 'cinema-box':
      return `<div style="${baseStyle}background:rgba(6,10,20,.88);padding:5px 10px;border-radius:8px;color:#fff;">Clean <span style="color:#fbbf24;">Story</span></div>`;
    case 'minimal':
      return `<div style="${baseStyle}font-size:11.5px;font-weight:600;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.9);">Simple subtitle line</div>`;
    case 'gradient-fire':
      return `<div style="${baseStyle}letter-spacing:.03em;color:#fff;">NEXT <span style="background:linear-gradient(135deg,#ffe14d,#ff5500,#ff006e);-webkit-background-clip:text;color:transparent;">LEVEL</span></div>`;
    case 'glass-pill':
      return `<div style="${baseStyle}font-size:11.5px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(6px);padding:5px 10px;border-radius:999px;color:#fff;display:flex;align-items:center;gap:5px;"><span style="width:4px;height:12px;border-radius:4px;background:#00d2ff;"></span>Modern <span style="color:#00d2ff;">Tag</span></div>`;
    case 'comic-punch':
      return `<div style="${baseStyle}color:#fff;text-shadow:3px 3px 0 #05050a;">BOOM <span style="color:#a855f7;">POP</span></div>`;
    case 'underline-glow':
      return `<div style="${baseStyle}color:#f1f5f9;">Read <span style="color:#00d2ff;border-bottom:3px solid #00d2ff;padding-bottom:1px;box-shadow:0 4px 10px -4px #00d2ff;">THIS</span></div>`;
    case 'dual-contrast':
    default:
      return `<div style="${baseStyle}background:rgba(2,6,23,.45);padding:4px 8px;border-radius:8px;"><span style="color:#fff;">Now </span><span style="color:rgba(255,255,255,.32);">next words</span></div>`;
  }
}

// ---------- UI RENDERER ----------
function renderSidebarBody() {
  const s = ctxState;

  if (s.activeTab === 'generate') {
    return `
      <div class="capix-card" style="border:2px dashed rgba(14,165,233,.45);text-align:center;cursor:pointer;" id="capix-drop-zone">
        <input id="capix-file-input" type="file" accept="video/*,audio/*" style="display:none" />
        <div style="font-size:26px;line-height:1;margin-bottom:6px;">🎬</div>
        <div style="font-size:13px;font-weight:800;">
          ${s.mediaName ? esc(s.mediaName) : 'ভিডিও বা অডিও আপলোড করুন'}
        </div>
        <div style="font-size:11px;opacity:.7;margin-top:3px;">
          ${s.mediaUrl
            ? `${s.videoW}×${s.videoH} · ${fmtTime(s.duration)} · ক্লিক করে পরিবর্তন করুন`
            : 'Drag & Drop · Click · অথবা Ctrl+V পেস্ট করুন'}
        </div>
      </div>

      <div class="capix-card">
        <div class="capix-label"><span>ভাষা (Language)</span></div>
        <select id="capix-lang" class="capix-select">
          ${LANGUAGES.map((l) => `<option value="${l.code}" ${s.language === l.code ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}
        </select>
      </div>

      <div class="capix-card">
        <div class="capix-label"><span>একবারে কয়টি শব্দ দেখাবে?</span><span>${s.wordsPerChunk === 0 ? 'Full Line' : s.wordsPerChunk + ' word'}</span></div>
        <div class="capix-chip-row">
          ${CHUNK_PRESETS.map((cp) => `<button type="button" class="capix-chip ${s.wordsPerChunk === cp.id ? 'active' : ''}" data-capix-chunk="${cp.id}">${cp.label}</button>`).join('')}
        </div>
        <div style="font-size:10.5px;opacity:.68;margin-top:6px;">
          * “1 Word” দিলে ঠিক যা বলছে শুধু সেই একটি শব্দই সাথে সাথে পপ করবে।
        </div>
      </div>

      <button type="button" id="capix-btn-generate" class="capix-btn capix-btn-primary" style="width:100%;padding:12px;font-size:13px;" ${s.busy || s.exporting ? 'disabled' : ''}>
        ${s.busy ? `⏳ ${esc(s.busyLabel)}` : '✨ Auto-Generate Captions'}
      </button>
      ${s.busy ? `
        <div style="height:7px;border-radius:99px;background:rgba(14,165,233,.16);overflow:hidden;">
          <div style="height:100%;width:${s.busyPct}%;background:linear-gradient(90deg,#0284c7,#10b981);transition:width .2s;"></div>
        </div>
      ` : ''}

      <div class="capix-card">
        <div class="capix-label"><span>আগে থেকেই SRT / VTT আছে?</span></div>
        <input id="capix-srt-input" type="file" accept=".srt,.vtt,.txt" style="display:none" />
        <button type="button" id="capix-btn-import-srt" class="capix-btn capix-btn-ghost" style="width:100%;">
          📄 Import .SRT / .VTT সাবটাইটেল
        </button>
      </div>

      <div class="capix-card">
        <div class="capix-label"><span>ডাউনলোড ও এক্সপোর্ট</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
          <div>
            <div style="font-size:10px;opacity:.7;margin-bottom:3px;">FPS</div>
            <select id="capix-exp-fps" class="capix-select">
              <option value="24" ${s.exportFps === 24 ? 'selected' : ''}>24 FPS</option>
              <option value="30" ${s.exportFps === 30 ? 'selected' : ''}>30 FPS</option>
              <option value="60" ${s.exportFps === 60 ? 'selected' : ''}>60 FPS</option>
            </select>
          </div>
          <div>
            <div style="font-size:10px;opacity:.7;margin-bottom:3px;">Bitrate</div>
            <select id="capix-exp-mbps" class="capix-select">
              <option value="6" ${s.exportMbps === 6 ? 'selected' : ''}>6 Mbps</option>
              <option value="12" ${s.exportMbps === 12 ? 'selected' : ''}>12 Mbps</option>
              <option value="20" ${s.exportMbps === 20 ? 'selected' : ''}>20 Mbps</option>
              <option value="30" ${s.exportMbps === 30 ? 'selected' : ''}>30 Mbps</option>
            </select>
          </div>
        </div>
        <button type="button" id="capix-btn-export-video" class="capix-btn capix-btn-accent" style="width:100%;padding:11px;" ${s.exporting || s.busy ? 'disabled' : ''}>
          ${s.exporting ? `⏳ ${esc(s.exportLabel)}` : '↓ Export Video (Burn-In Audio সহ)'}
        </button>
        ${s.exporting ? `
          <div style="height:7px;border-radius:99px;background:rgba(16,185,129,.18);overflow:hidden;margin-top:6px;">
            <div id="capix-exp-bar" style="height:100%;width:${s.exportPct}%;background:linear-gradient(90deg,#059669,#00d2ff);transition:width .12s;"></div>
          </div>
          <div id="capix-exp-lbl" style="font-size:10.5px;font-weight:700;margin-top:3px;text-align:center;">${esc(s.exportLabel)}</div>
        ` : ''}
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:7px;">
          <button type="button" id="capix-btn-srt" class="capix-btn capix-btn-ghost" style="padding:7px 4px;font-size:11px;">↓ .SRT</button>
          <button type="button" id="capix-btn-vtt" class="capix-btn capix-btn-ghost" style="padding:7px 4px;font-size:11px;">↓ .VTT</button>
          <button type="button" id="capix-btn-txt" class="capix-btn capix-btn-ghost" style="padding:7px 4px;font-size:11px;">↓ .TXT</button>
        </div>
      </div>

      ${s.showKeyPanel || !s.apiKey ? `
        <div class="capix-card" style="border-color:rgba(245,158,11,.5);background:rgba(245,158,11,.08);">
          <div class="capix-label"><span>🔑 Google AI Studio Gemini Key (BYOK)</span></div>
          <input id="capix-key-input" type="password" class="capix-input" placeholder="AIza..." value="${esc(s.apiKey)}" />
          <div style="display:flex;gap:6px;margin-top:7px;">
            <button type="button" id="capix-btn-save-key" class="capix-btn capix-btn-primary" style="flex:1;padding:7px;">Save Key</button>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="capix-btn capix-btn-ghost" style="padding:7px 10px;text-decoration:none;">Get Free Key ↗</a>
          </div>
          <div style="font-size:10px;opacity:.75;margin-top:5px;">
            * আপনার কী শুধু আপনার ব্রাউজারেই সেভ থাকে (Zero Database)। Cutix ও Reels Maker-এর সাথে শেয়ার হয়।
          </div>
        </div>
      ` : ''}
    `;
  }

  if (s.activeTab === 'templates') {
    return `
      <div style="font-size:11.5px;opacity:.75;">যেকোনো স্টাইলে ক্লিক করুন — ভিডিওতে সাথে সাথে ক্যাপশন চেঞ্জ হবে:</div>
      <div class="capix-tpl-grid">
        ${TEMPLATES.map((tpl) => `
          <button type="button" class="capix-tpl-card ${s.templateId === tpl.id ? 'active' : ''}" data-capix-tpl="${tpl.id}">
            <div class="capix-tpl-preview">${renderTemplateMiniPreview(tpl)}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
              <span style="font-size:11.5px;font-weight:800;">${esc(tpl.name)}</span>
              <span style="font-size:9px;font-weight:800;padding:1px 5px;border-radius:5px;background:rgba(14,165,233,.14);color:#0284c7;">${esc(tpl.tag)}</span>
            </div>
            <div style="font-size:9.5px;opacity:.68;margin-top:1px;">${esc(tpl.desc)}</div>
          </button>
        `).join('')}
      </div>
      <div class="capix-card">
        <div class="capix-label"><span>শব্দ সংখ্যা (Words Per Caption)</span></div>
        <div class="capix-chip-row">
          ${CHUNK_PRESETS.map((cp) => `<button type="button" class="capix-chip ${s.wordsPerChunk === cp.id ? 'active' : ''}" data-capix-chunk="${cp.id}">${cp.label}</button>`).join('')}
        </div>
      </div>
    `;
  }

  if (s.activeTab === 'style') {
    return `
      <div class="capix-card">
        <div class="capix-label"><span>📍 ক্যাপশন পজিশন (ড্র্যাগ বা স্লাইডার)</span><span>${Math.round(s.posX)}%, ${Math.round(s.posY)}%</span></div>
        <div class="capix-chip-row" style="margin-bottom:8px;">
          ${POSITION_PRESETS.map((pp) => `<button type="button" class="capix-chip ${Math.abs(s.posX - pp.x) < 2 && Math.abs(s.posY - pp.y) < 3 ? 'active' : ''}" data-capix-pos="${pp.x},${pp.y}">${pp.label}</button>`).join('')}
        </div>
        <div style="font-size:10.5px;font-weight:700;opacity:.75;">Left ↔ Right (X): ${Math.round(s.posX)}%</div>
        <input id="capix-pos-x" type="range" min="10" max="90" step="1" value="${s.posX}" style="width:100%;" />
        <div style="font-size:10.5px;font-weight:700;opacity:.75;margin-top:4px;">Top ↕ Bottom (Y): ${Math.round(s.posY)}%</div>
        <input id="capix-pos-y" type="range" min="8" max="92" step="1" value="${s.posY}" style="width:100%;" />
        <div style="font-size:10px;opacity:.65;margin-top:4px;">💡 টিপস: ভিডিওর ওপর সরাসরি মাউস/আঙুল দিয়ে ধরে যেকোনো জায়গায় সরাতে পারবেন!</div>
      </div>

      <div class="capix-card">
        <div class="capix-label"><span>ফন্ট ও সাইজ</span></div>
        <select id="capix-font" class="capix-select" style="margin-bottom:8px;">
          ${FONTS.map((f) => `<option value="${f.id}" ${s.fontFamily === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
        </select>
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;opacity:.75;"><span>Font Size</span><span id="capix-sz-lbl">${Math.round(s.fontScale * 100)}%</span></div>
        <input id="capix-font-scale" type="range" min="0.5" max="2.0" step="0.02" value="${s.fontScale}" style="width:100%;" />
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;opacity:.75;margin-top:5px;"><span>Max Line Width</span><span>${Math.round(s.maxWidthPct)}%</span></div>
        <input id="capix-max-w" type="range" min="48" max="96" step="2" value="${s.maxWidthPct}" style="width:100%;" />
        <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;opacity:.75;margin-top:6px;">
          <span>Voice Sync Offset</span>
          <span id="capix-off-lbl">${(Number(s.timingOffsetSec) >= 0 ? '+' : '') + Number(s.timingOffsetSec || 0).toFixed(2)}s</span>
        </div>
        <input id="capix-sync-offset" type="range" min="-1" max="1" step="0.05" value="${Number(s.timingOffsetSec || 0)}" style="width:100%;" />
        <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;font-weight:700;margin-top:7px;cursor:pointer;">
          <input id="capix-uppercase" type="checkbox" ${s.uppercase ? 'checked' : ''} />
          <span>UPPERCASE (English বড় হাতের অক্ষর)</span>
        </label>
      </div>

      <div class="capix-card">
        <div class="capix-label"><span>কালার, আউটলাইন ও ব্যাকগ্রাউন্ড</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:8px;">
          <label style="font-size:10px;font-weight:700;">Text<br/><input id="capix-col-text" type="color" value="${s.textColor}" style="width:100%;height:30px;border-radius:6px;border:0;cursor:pointer;" /></label>
          <label style="font-size:10px;font-weight:700;">Highlight<br/><input id="capix-col-hl" type="color" value="${s.highlightColor}" style="width:100%;height:30px;border-radius:6px;border:0;cursor:pointer;" /></label>
          <label style="font-size:10px;font-weight:700;">Stroke<br/><input id="capix-col-stroke" type="color" value="${s.strokeColor}" style="width:100%;height:30px;border-radius:6px;border:0;cursor:pointer;" /></label>
        </div>
        <div style="font-size:10.5px;font-weight:700;opacity:.75;">Stroke Width: ${s.strokeWidth}</div>
        <input id="capix-stroke-w" type="range" min="0" max="16" step="1" value="${s.strokeWidth}" style="width:100%;" />
        <div style="font-size:10.5px;font-weight:700;opacity:.75;margin-top:5px;">Shadow / Glow: ${s.shadowBlur}</div>
        <input id="capix-shadow" type="range" min="0" max="32" step="1" value="${s.shadowBlur}" style="width:100%;" />
        <div style="display:grid;grid-template-columns:64px 1fr;gap:8px;align-items:center;margin-top:7px;">
          <label style="font-size:10px;font-weight:700;">Box<br/><input id="capix-col-box" type="color" value="${s.boxColor}" style="width:100%;height:28px;border-radius:6px;border:0;cursor:pointer;" /></label>
          <div>
            <div style="font-size:10.5px;font-weight:700;opacity:.75;">Box Opacity: ${Math.round(s.boxOpacity * 100)}%</div>
            <input id="capix-box-op" type="range" min="0" max="1" step="0.05" value="${s.boxOpacity}" style="width:100%;" />
          </div>
        </div>
      </div>
    `;
  }

  // Script tab
  return `
    <div style="display:flex;gap:6px;">
      <button type="button" id="capix-btn-add-seg" class="capix-btn capix-btn-primary" style="flex:1;padding:7px;">+ Add Line</button>
      <button type="button" id="capix-btn-copy-txt" class="capix-btn capix-btn-ghost" style="padding:7px 10px;">📋 Copy All</button>
    </div>
    ${s.segments.length ? s.segments.map((seg, i) => `
      <div class="capix-seg-row" data-capix-seg-id="${seg.id}">
        <div style="display:flex;align-items:center;gap:5px;">
          <button type="button" class="capix-chip" style="padding:2px 6px;font-size:10px;" data-capix-seek="${seg.start}">#${i + 1}</button>
          <input type="number" step="0.1" min="0" class="capix-input" style="padding:3px 6px;font-size:11px;width:68px;" data-capix-start="${i}" value="${Number(seg.start).toFixed(1)}" />
          <span style="font-size:10px;opacity:.6;">→</span>
          <input type="number" step="0.1" min="0" class="capix-input" style="padding:3px 6px;font-size:11px;width:68px;" data-capix-end="${i}" value="${Number(seg.end).toFixed(1)}" />
          <div style="margin-left:auto;display:flex;gap:3px;">
            <button type="button" class="capix-btn capix-btn-ghost" style="padding:3px 6px;font-size:10px;" title="Split" data-capix-split="${i}">✂</button>
            <button type="button" class="capix-btn capix-btn-ghost" style="padding:3px 6px;font-size:10px;color:#dc2626;" title="Delete" data-capix-del="${i}">🗑</button>
          </div>
        </div>
        <textarea rows="2" class="capix-input" style="resize:vertical;font-size:12px;" data-capix-text="${i}">${esc(seg.text)}</textarea>
      </div>
    `).join('') : `<div style="text-align:center;opacity:.6;padding:24px 10px;font-size:12px;">কোনো ক্যাপশন নেই। ভিডিও আপলোড করে Auto-Generate করুন।</div>`}
  `;
}

function renderUi() {
  const root = document.getElementById('captionix-workspace-root');
  if (!root || !ctxState) return;
  const s = ctxState;
  const playPct = s.duration > 0 ? Math.min(100, Math.max(0, (s.currentTime / s.duration) * 100)) : 0;

  root.innerHTML = `
    <div class="capix-shell">
      <div class="capix-topbar">
        <div style="display:flex;align-items:center;gap:9px;min-width:0;">
          <a href="/tools" class="capix-btn capix-btn-ghost" style="padding:6px 10px;font-size:11.5px;text-decoration:none;">← Tools</a>
          <div style="display:flex;align-items:center;gap:7px;min-width:0;">
            <span style="width:28px;height:28px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0284c7,#00d2ff);color:#fff;font-weight:900;font-size:13px;">CC</span>
            <div style="min-width:0;">
              <div style="font-size:14px;font-weight:900;letter-spacing:-.02em;line-height:1.1;">SubFlow</div>
              <div style="font-size:10px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">SubFlow - Auto Caption &amp; Subtitle Generator</div>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" id="capix-btn-key-toggle" class="capix-btn capix-btn-ghost" style="padding:6px 10px;font-size:11px;">
            ${s.apiKey ? '🔑 Key Ready' : '🔑 Set API Key'}
          </button>
          <button type="button" id="capix-top-export" class="capix-btn capix-btn-accent" style="padding:6px 12px;font-size:11.5px;" ${s.exporting || s.busy ? 'disabled' : ''}>
            ${s.exporting ? `${s.exportPct}%` : '↓ Export Video'}
          </button>
        </div>
      </div>

      <div class="capix-body">
        <aside class="capix-sidebar">
          <div class="capix-tabs">
            <button type="button" class="capix-tab ${s.activeTab === 'generate' ? 'active' : ''}" data-capix-tab="generate"><span>⚡</span><span>Generate</span></button>
            <button type="button" class="capix-tab ${s.activeTab === 'templates' ? 'active' : ''}" data-capix-tab="templates"><span>🎨</span><span>Templates</span></button>
            <button type="button" class="capix-tab ${s.activeTab === 'style' ? 'active' : ''}" data-capix-tab="style"><span>🎛</span><span>Position &amp; Style</span></button>
            <button type="button" class="capix-tab ${s.activeTab === 'script' ? 'active' : ''}" data-capix-tab="script"><span>📝</span><span>Script</span></button>
          </div>
          <div class="capix-panel-scroll" id="capix-panel-scroll">
            ${renderSidebarBody()}
          </div>
        </aside>

        <main class="capix-stage">
          <div class="capix-canvas-wrap">
            <canvas id="capix-preview-canvas" width="${s.videoW}" height="${s.videoH}"></canvas>
          </div>

          <div class="capix-controls-bar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" id="capix-btn-play" class="capix-btn capix-btn-primary" style="padding:6px 14px;min-width:86px;">
                ${s.playing ? '⏸ Pause' : '▶ Play'}
              </button>
              <button type="button" id="capix-btn-back5" class="capix-btn capix-btn-ghost" style="padding:6px 9px;font-size:11px;">-2s</button>
              <button type="button" id="capix-btn-fwd5" class="capix-btn capix-btn-ghost" style="padding:6px 9px;font-size:11px;">+2s</button>
              <span id="capix-timecode" style="font-family:'JetBrains Mono',monospace;font-size:11.5px;font-weight:700;opacity:.85;">
                ${fmtTime(s.currentTime)} / ${fmtTime(s.duration)}
              </span>
              <div style="margin-left:auto;display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;opacity:.75;">
                <span>↕ ক্যাপশন ধরে যেকোনো জায়গায় ড্র্যাগ করুন</span>
              </div>
            </div>
            <div class="capix-timeline" id="capix-timeline">
              ${s.segments.map((seg) => {
                const left = s.duration > 0 ? Math.max(0, (seg.start / s.duration) * 100) : 0;
                const width = s.duration > 0 ? Math.max(1.2, ((seg.end - seg.start) / s.duration) * 100) : 4;
                return `<div class="capix-tl-seg" data-capix-seg-id="${seg.id}" style="left:${left}%;width:${width}%;" title="${esc(seg.text)}">${esc(seg.text)}</div>`;
              }).join('')}
              <div class="capix-playhead" id="capix-playhead" style="left:${playPct}%;"></div>
            </div>
          </div>
        </main>
      </div>
    </div>
  `;

  bindEvents(root);
  drawPreviewFrame(s.currentTime);
  updatePlaybackUi();
}

function bindEvents(root) {
  const s = ctxState;
  const on = (id, ev, fn) => {
    const el = root.querySelector(`#${id}`);
    if (el) el.addEventListener(ev, fn);
  };

  // Tabs
  root.querySelectorAll('[data-capix-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      s.activeTab = b.getAttribute('data-capix-tab');
      renderUi();
    });
  });

  // Top bar
  on('capix-btn-key-toggle', 'click', () => {
    s.activeTab = 'generate';
    s.showKeyPanel = !s.showKeyPanel;
    renderUi();
  });
  on('capix-top-export', 'click', handleExportVideo);

  // Drop zone / File input
  const drop = root.querySelector('#capix-drop-zone');
  const fin = root.querySelector('#capix-file-input');
  if (drop && fin) {
    drop.addEventListener('click', () => fin.click());
    fin.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) handleLoadMediaFile(f);
    });
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.style.borderColor = '#0284c7'; });
    drop.addEventListener('dragleave', () => { drop.style.borderColor = 'rgba(14,165,233,.45)'; });
    drop.addEventListener('drop', (e) => {
      e.preventDefault();
      drop.style.borderColor = 'rgba(14,165,233,.45)';
      const f = e.dataTransfer?.files?.[0];
      if (f) handleLoadMediaFile(f);
    });
  }

  on('capix-lang', 'change', (e) => { s.language = e.target.value; savePrefs(); });

  // Words per chunk
  root.querySelectorAll('[data-capix-chunk]').forEach((b) => {
    b.addEventListener('click', () => {
      const n = Number(b.getAttribute('data-capix-chunk'));
      s.wordsPerChunk = n;
      if (!s.rawWords.length) syncRawWordsFromSegments();
      s.segments = regroupSegmentsFromWords(s.rawWords, n);
      savePrefs();
      renderUi();
    });
  });

  on('capix-btn-generate', 'click', handleGenerateCaptions);
  on('capix-btn-export-video', 'click', handleExportVideo);
  on('capix-exp-fps', 'change', (e) => { s.exportFps = Number(e.target.value || 30); savePrefs(); });
  on('capix-exp-mbps', 'change', (e) => { s.exportMbps = Number(e.target.value || 12); savePrefs(); });

  // SRT / VTT Import
  const srtIn = root.querySelector('#capix-srt-input');
  on('capix-btn-import-srt', 'click', () => srtIn?.click());
  if (srtIn) {
    srtIn.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const txt = await f.text();
      const segs = parseSrtOrVtt(txt);
      if (!segs.length) {
        showToast('ফাইলটিতে সঠিক সাবটাইটেল টাইমস্ট্যাম্প পাওয়া যায়নি।', 'error');
        return;
      }
      s.segments = segs;
      syncRawWordsFromSegments();
      s.isDemo = false;
      s.activeTab = 'templates';
      showToast(`${segs.length} টি সাবটাইটেল ইম্পোর্ট হয়েছে!`, 'success');
      renderUi();
    });
  }

  // Export subtitle files
  on('capix-btn-srt', 'click', () => {
    downloadBlob(new Blob([buildSrtText()], { type: 'text/plain;charset=utf-8' }), 'subflow-subtitles.srt');
  });
  on('capix-btn-vtt', 'click', () => {
    downloadBlob(new Blob([buildVttText()], { type: 'text/vtt;charset=utf-8' }), 'subflow-subtitles.vtt');
  });
  on('capix-btn-txt', 'click', () => {
    downloadBlob(new Blob([s.segments.map((x) => x.text).join('\n')], { type: 'text/plain;charset=utf-8' }), 'subflow-transcript.txt');
  });

  // Save Gemini key
  on('capix-btn-save-key', 'click', async () => {
    const val = String(root.querySelector('#capix-key-input')?.value || '').trim();
    if (!val) {
      showToast('API Key লিখুন।', 'error');
      return;
    }
    s.apiKey = val;
    s.textModels = [];
    saveSharedKey(val);
    s.showKeyPanel = false;
    showToast('API Key সেভ হয়েছে! এবার Auto-Generate Captions ক্লিক করুন।', 'success');
    renderUi();
  });

  // Templates — STRICTLY switch visual styling ONLY, NEVER mutate segment/word timestamps!
  root.querySelectorAll('[data-capix-tpl]').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-capix-tpl');
      const tpl = TEMPLATES.find((t) => t.id === id);
      if (!tpl) return;
      s.templateId = tpl.id;
      const { wordsPerChunk: _ignoreChunk, ...visualDefaults } = tpl.defaults;
      Object.assign(s, visualDefaults);
      // If playhead is currently sitting outside any spoken caption (e.g. at end of video), preview the nearest segment
      if (s.segments.length && !getActiveSegment(s.currentTime - (Number(s.timingOffsetSec) || 0))) {
        seekTo(s.segments[0].start + 0.08);
      }
      savePrefs();
      renderUi();
    });
  });

  // Timing offset slider
  on('capix-sync-offset', 'input', (e) => {
    s.timingOffsetSec = Number(e.target.value || 0);
    const l = root.querySelector('#capix-off-lbl');
    if (l) l.textContent = `${(s.timingOffsetSec >= 0 ? '+' : '') + s.timingOffsetSec.toFixed(2)}s`;
    savePrefs();
    drawPreviewFrame(s.currentTime);
    updatePlaybackUi();
  });

  // Position presets & sliders
  root.querySelectorAll('[data-capix-pos]').forEach((b) => {
    b.addEventListener('click', () => {
      const [px, py] = String(b.getAttribute('data-capix-pos')).split(',').map(Number);
      s.posX = px;
      s.posY = py;
      savePrefs();
      renderUi();
    });
  });
  on('capix-pos-x', 'input', (e) => { s.posX = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-pos-y', 'input', (e) => { s.posY = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-font', 'change', (e) => { s.fontFamily = e.target.value; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-font-scale', 'input', (e) => {
    s.fontScale = Number(e.target.value);
    const l = root.querySelector('#capix-sz-lbl');
    if (l) l.textContent = `${Math.round(s.fontScale * 100)}%`;
    savePrefs();
    drawPreviewFrame(s.currentTime);
  });
  on('capix-max-w', 'input', (e) => { s.maxWidthPct = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-uppercase', 'change', (e) => { s.uppercase = e.target.checked; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-col-text', 'input', (e) => { s.textColor = e.target.value; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-col-hl', 'input', (e) => { s.highlightColor = e.target.value; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-col-stroke', 'input', (e) => { s.strokeColor = e.target.value; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-stroke-w', 'input', (e) => { s.strokeWidth = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-shadow', 'input', (e) => { s.shadowBlur = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-col-box', 'input', (e) => { s.boxColor = e.target.value; savePrefs(); drawPreviewFrame(s.currentTime); });
  on('capix-box-op', 'input', (e) => { s.boxOpacity = Number(e.target.value); savePrefs(); drawPreviewFrame(s.currentTime); });

  // Script editing
  on('capix-btn-add-seg', 'click', () => {
    const start = Number(s.currentTime.toFixed(2));
    const end = Math.min(s.duration, Number((start + 2).toFixed(2)));
    const text = 'নতুন ক্যাপশন লাইন';
    s.segments.push({ id: uid(), start, end: Math.max(start + 0.5, end), text, words: buildWordsForText(text, start, Math.max(start + 0.5, end)) });
    s.segments.sort((a, b) => a.start - b.start);
    syncRawWordsFromSegments();
    renderUi();
  });
  on('capix-btn-copy-txt', 'click', async () => {
    try {
      await navigator.clipboard.writeText(s.segments.map((x) => x.text).join('\n'));
      showToast('সম্পূর্ণ ট্রান্সক্রিপ্ট কপি হয়েছে!', 'success');
    } catch {
      showToast('কপি করা যায়নি।', 'error');
    }
  });
  root.querySelectorAll('[data-capix-seek]').forEach((b) => {
    b.addEventListener('click', () => seekTo(Number(b.getAttribute('data-capix-seek'))));
  });
  root.querySelectorAll('[data-capix-start]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const i = Number(inp.getAttribute('data-capix-start'));
      const seg = s.segments[i];
      if (!seg) return;
      seg.start = Math.max(0, Number(e.target.value) || 0);
      if (seg.end <= seg.start) seg.end = seg.start + 0.4;
      seg.words = buildWordsForText(seg.text, seg.start, seg.end);
      syncRawWordsFromSegments();
      drawPreviewFrame(s.currentTime);
    });
  });
  root.querySelectorAll('[data-capix-end]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const i = Number(inp.getAttribute('data-capix-end'));
      const seg = s.segments[i];
      if (!seg) return;
      seg.end = Math.max(seg.start + 0.2, Number(e.target.value) || seg.start + 1);
      seg.words = buildWordsForText(seg.text, seg.start, seg.end);
      syncRawWordsFromSegments();
      drawPreviewFrame(s.currentTime);
    });
  });
  root.querySelectorAll('[data-capix-text]').forEach((ta) => {
    ta.addEventListener('input', (e) => {
      const i = Number(ta.getAttribute('data-capix-text'));
      const seg = s.segments[i];
      if (!seg) return;
      seg.text = e.target.value;
      seg.words = buildWordsForText(seg.text, seg.start, seg.end);
      syncRawWordsFromSegments();
      drawPreviewFrame(s.currentTime);
    });
  });
  root.querySelectorAll('[data-capix-split]').forEach((b) => {
    b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-capix-split'));
      const seg = s.segments[i];
      if (!seg) return;
      const parts = seg.text.trim().split(/\s+/);
      if (parts.length < 2) return;
      const half = Math.ceil(parts.length / 2);
      const mid = Number(((seg.start + seg.end) / 2).toFixed(2));
      const t1 = parts.slice(0, half).join(' ');
      const t2 = parts.slice(half).join(' ');
      s.segments.splice(i, 1,
        { id: uid(), start: seg.start, end: mid, text: t1, words: buildWordsForText(t1, seg.start, mid) },
        { id: uid(), start: mid, end: seg.end, text: t2, words: buildWordsForText(t2, mid, seg.end) },
      );
      syncRawWordsFromSegments();
      renderUi();
    });
  });
  root.querySelectorAll('[data-capix-del]').forEach((b) => {
    b.addEventListener('click', () => {
      const i = Number(b.getAttribute('data-capix-del'));
      s.segments.splice(i, 1);
      syncRawWordsFromSegments();
      renderUi();
    });
  });

  // Playback controls
  on('capix-btn-play', 'click', () => (s.playing ? stopPlayback() : startPlayback()));
  on('capix-btn-back5', 'click', () => seekTo(s.currentTime - 2));
  on('capix-btn-fwd5', 'click', () => seekTo(s.currentTime + 2));

  // Timeline click/scrub
  const tl = root.querySelector('#capix-timeline');
  if (tl) {
    const scrub = (ev) => {
      const rect = tl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      seekTo(ratio * s.duration);
    };
    tl.addEventListener('pointerdown', (ev) => {
      scrub(ev);
      const move = (e2) => scrub(e2);
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }

  // DIRECT DRAG-ON-CANVAS CAPTION POSITIONING!
  const canvas = root.querySelector('#capix-preview-canvas');
  if (canvas) {
    canvas.addEventListener('pointerdown', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const py = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      s.draggingCaption = true;
      // Smoothly move relative if grabbing near caption, otherwise jump nicely to click point
      const near = Math.abs(px - s.posX) < 28 && Math.abs(py - s.posY) < 18;
      s.dragOffsetX = near ? s.posX - px : 0;
      s.dragOffsetY = near ? s.posY - py : 0;
      if (!near) {
        s.posX = Math.max(10, Math.min(90, px));
        s.posY = Math.max(8, Math.min(92, py));
      }
      canvas.classList.add('dragging');
      canvas.setPointerCapture?.(ev.pointerId);
      drawPreviewFrame(s.currentTime);
    });
  }
}

function handleGlobalPointerMove(ev) {
  if (!ctxState || !ctxState.draggingCaption) return;
  const canvas = document.getElementById('capix-preview-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  let nx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100 + ctxState.dragOffsetX;
  let ny = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100 + ctxState.dragOffsetY;
  // Gentle center snap
  if (Math.abs(nx - 50) <= 2.2) nx = 50;
  if (Math.abs(ny - 50) <= 2.2) ny = 50;
  ctxState.posX = Math.max(10, Math.min(90, nx));
  ctxState.posY = Math.max(8, Math.min(92, ny));
  const sx = document.getElementById('capix-pos-x');
  const sy = document.getElementById('capix-pos-y');
  if (sx) sx.value = String(Math.round(ctxState.posX));
  if (sy) sy.value = String(Math.round(ctxState.posY));
  drawPreviewFrame(ctxState.currentTime);
}

function handleGlobalPointerUp() {
  if (!ctxState || !ctxState.draggingCaption) return;
  ctxState.draggingCaption = false;
  const canvas = document.getElementById('capix-preview-canvas');
  if (canvas) canvas.classList.remove('dragging');
  savePrefs();
  drawPreviewFrame(ctxState.currentTime);
}

function handlePaste(ev) {
  if (!ctxState) return;
  const items = Array.from(ev.clipboardData?.items || []);
  const fileItem = items.find((it) => it.kind === 'file' && (it.type.startsWith('video/') || it.type.startsWith('audio/')));
  if (fileItem) {
    const f = fileItem.getAsFile();
    if (f) {
      ev.preventDefault();
      handleLoadMediaFile(f);
    }
  }
}

export function renderCaptionStudioWorkspaceHtml() {
  return `<div id="captionix-workspace-root" style="min-height:calc(100dvh - 72px);"></div>`;
}

export function mountCaptionStudio() {
  ensureFontsAndStyles();
  document.body.classList.add('klorix-captionix-fullscreen');
  if (!ctxState) {
    ctxState = createInitialState();
  } else {
    ctxState.apiKey = loadSharedKey();
  }
  if (!pasteListenerBound) {
    pasteListenerBound = true;
    window.addEventListener('paste', handlePaste);
  }
  if (!globalDragListenersBound) {
    globalDragListenersBound = true;
    window.addEventListener('pointermove', handleGlobalPointerMove);
    window.addEventListener('pointerup', handleGlobalPointerUp);
  }
  renderUi();
}

export function unmountCaptionStudio() {
  stopPlayback();
  document.body.classList.remove('klorix-captionix-fullscreen');
  if (pasteListenerBound) {
    pasteListenerBound = false;
    window.removeEventListener('paste', handlePaste);
  }
  if (globalDragListenersBound) {
    globalDragListenersBound = false;
    window.removeEventListener('pointermove', handleGlobalPointerMove);
    window.removeEventListener('pointerup', handleGlobalPointerUp);
  }
  const tEl = document.getElementById('capix-toast-el');
  if (tEl) tEl.style.display = 'none';
}
