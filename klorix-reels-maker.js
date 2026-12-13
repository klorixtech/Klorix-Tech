// KLORIX TECH — Full-Screen 1-Screen Reels Maker Studio
// Features: Server-Side Free Gemini Models (Story & Comparison Script, Audio Transcription, Scene Director),
// DP Pause-Synced Word Timing, 10 Flat-Vector Animated Scenes, 8 Expressive Lip-Synced Characters,
// Word-Highlighted Bangla Captions, Live 9:16 Fit-to-Screen Preview, and 1080x1920 30fps MP4/WebM Export.

import { auth } from './klorix-firebase.js?v=20261213g';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let activeCleanup = null;

function ensureReelsAssets() {
  if (!document.getElementById('klorix-reels-fonts')) {
    const link = document.createElement('link');
    link.id = 'klorix-reels-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }
  if (!document.getElementById('klorix-reels-styles')) {
    const style = document.createElement('style');
    style.id = 'klorix-reels-styles';
    style.textContent = `
body.klorix-reels-fullscreen { overflow: hidden !important; }
body.klorix-reels-fullscreen footer,
body.klorix-reels-fullscreen #floating-whatsapp-btn,
body.klorix-reels-fullscreen #site-footer,
body.klorix-reels-fullscreen #whatsapp-float-btn,
body.klorix-reels-fullscreen .whatsapp-float { display: none !important; }
body.klorix-reels-fullscreen #app-view-root { min-height: 0 !important; }

.kxr-shell {
  position: fixed;
  top: 64px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: var(--kx-bg, #eef2f7);
  color: var(--kx-text, #0f172a);
  font-family: 'Hind Siliguri', 'Plus Jakarta Sans', system-ui, sans-serif;
  overflow: hidden;
}
@media (min-width: 640px) {
  .kxr-shell { top: 72px; }
}

/* Top Single-Row Studio Bar */
.kxr-topbar {
  height: 54px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 18px;
  background: var(--kx-card, #ffffff);
  border-bottom: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
}
.kxr-top-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-shrink: 0;
}
.kxr-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 700;
  color: var(--kx-text, #0f172a);
  text-decoration: none;
  white-space: nowrap;
  padding: 6px 11px;
  border-radius: 8px;
  background: var(--kx-card-alt, #f1f5f9);
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  transition: border-color .15s, color .15s;
}
.kxr-back:hover {
  border-color: #0284c7;
  color: #0284c7;
}
.dark .kxr-back:hover {
  border-color: #00D2FF;
  color: #00D2FF;
}
.kxr-brand-logo {
  height: 20px;
  width: auto;
  max-width: 78px;
  object-fit: contain;
}
.kxr-title {
  font-size: 14.5px;
  font-weight: 800;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

/* Step Switcher (Center) */
.kxr-steps {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background: var(--kx-card-alt, #f1f5f9);
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
  flex-shrink: 0;
}
.kxr-step-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  color: var(--kx-muted, #475569);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 13px;
  border-radius: 7px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, color .15s;
}
.kxr-step-btn:hover { color: var(--kx-text, #0f172a); }
.kxr-step-btn.on {
  background: #0284c7;
  color: #ffffff;
}
.dark .kxr-step-btn.on {
  background: #00D2FF;
  color: #081024;
}
.kxr-step-num {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  opacity: .9;
}

/* API Status & Free Model Selector (Right) */
.kxr-top-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-shrink: 0;
}
.kxr-api-state {
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--kx-muted, #64748b);
}
.kxr-api-state.ok { color: #16a34a; }
.dark .kxr-api-state.ok { color: #34d399; }
.kxr-api-state.warn { color: #d97706; }
.dark .kxr-api-state.warn { color: #fbbf24; }
.kxr-api-state.err { color: #dc2626; }
.dark .kxr-api-state.err { color: #f87171; }
.kxr-model-sel {
  max-width: 210px;
  height: 33px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.14));
  background: var(--kx-input-bg, #f8fafc);
  color: var(--kx-text, #0f172a);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  outline: none;
  cursor: pointer;
}
.kxr-model-sel:focus { border-color: #0284c7; }
.kxr-icon-btn {
  width: 33px;
  height: 33px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.14));
  background: var(--kx-card-alt, transparent);
  color: var(--kx-muted, #475569);
  cursor: pointer;
  font-size: 14px;
  transition: border-color .15s, color .15s;
}
.kxr-icon-btn:hover { border-color: #0284c7; color: #0284c7; }

/* Balanced 2-Column Creator Studio Split */
.kxr-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(470px, 1.08fr) minmax(390px, 0.92fr);
  overflow: hidden;
}

/* Left Workspace Pane */
.kxr-left {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  border-right: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
  background: var(--kx-card, #ffffff);
  overflow: hidden;
}
.kxr-banner {
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 18px;
  font-size: 12.5px;
  font-weight: 600;
  border-bottom: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
  flex: none;
}
.kxr-banner.show { display: flex; }
.kxr-banner.ok { background: rgba(22, 163, 74, 0.1); color: #15803d; }
.dark .kxr-banner.ok { color: #4ade80; }
.kxr-banner.err { background: rgba(220, 38, 38, 0.1); color: #b91c1c; }
.dark .kxr-banner.err { color: #fca5a5; }
.kxr-banner button {
  background: none;
  border: 0;
  color: inherit;
  font-size: 16px;
  cursor: pointer;
  padding: 0 4px;
}

.kxr-pane {
  display: none;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  padding: 16px 20px 14px;
  gap: 14px;
  overflow-y: auto;
}
.kxr-pane.active { display: flex; }

.kxr-controls-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--kx-border, rgba(15, 23, 42, 0.08));
}

/* Form Elements */
.kxr-row {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 10px;
  align-items: end;
}
.kxr-col-3 { grid-column: span 3; }
.kxr-col-4 { grid-column: span 4; }
.kxr-col-5 { grid-column: span 5; }
.kxr-col-6 { grid-column: span 6; }
.kxr-col-7 { grid-column: span 7; }
.kxr-col-8 { grid-column: span 8; }
.kxr-col-12 { grid-column: span 12; }

.kxr-lbl {
  display: block;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--kx-muted, #475569);
  margin-bottom: 5px;
}
.kxr-input, .kxr-select, .kxr-textarea {
  width: 100%;
  border-radius: 9px;
  border: 1px solid var(--kx-input-border, rgba(15, 23, 42, 0.16));
  background: var(--kx-input-bg, #f8fafc);
  color: var(--kx-text, #0f172a);
  font-family: inherit;
  font-size: 13.5px;
  padding: 8px 12px;
  outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.kxr-input:focus, .kxr-select:focus, .kxr-textarea:focus {
  border-color: #0284c7;
  box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
}
.dark .kxr-input:focus, .dark .kxr-select:focus, .dark .kxr-textarea:focus {
  border-color: #00D2FF;
  box-shadow: 0 0 0 3px rgba(0, 210, 255, 0.14);
}
.kxr-seg {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 3px;
  border-radius: 9px;
  background: var(--kx-card-alt, #f1f5f9);
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
}
.kxr-seg button {
  border: 0;
  background: transparent;
  color: var(--kx-muted, #475569);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, color .15s;
}
.kxr-seg button.on {
  background: #0284c7;
  color: #ffffff;
}
.dark .kxr-seg button.on {
  background: #00D2FF;
  color: #081024;
}

.kxr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 9px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.15));
  background: var(--kx-card-alt, #f8fafc);
  color: var(--kx-text, #0f172a);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  padding: 8px 14px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, border-color .15s, opacity .15s;
}
.kxr-btn:hover:not(:disabled) { border-color: #0284c7; }
.kxr-btn.primary {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}
.kxr-btn.primary:hover:not(:disabled) { background: #0369a1; }
.dark .kxr-btn.primary {
  background: #00D2FF;
  border-color: #00D2FF;
  color: #081024;
}
.dark .kxr-btn.primary:hover:not(:disabled) { background: #38ddff; }
.kxr-btn.accent {
  background: #ea580c;
  border-color: #ea580c;
  color: #ffffff;
}
.kxr-btn.accent:hover:not(:disabled) { background: #c2410c; }
.kxr-btn.sm {
  font-size: 12px;
  padding: 5px 10px;
}
.kxr-btn:disabled { opacity: .48; cursor: not-allowed; }

/* Script Area fills remaining height cleanly */
.kxr-script-wrap {
  flex: 1;
  min-height: 160px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.kxr-script-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.kxr-script-stats {
  font-size: 12px;
  font-weight: 600;
  color: var(--kx-subtle, #64748b);
  font-variant-numeric: tabular-nums;
}
.kxr-textarea.script-box {
  flex: 1;
  min-height: 140px;
  resize: none;
  line-height: 1.8;
  font-size: 14px;
  padding: 12px 14px;
}
.kxr-seo-panel {
  display: none;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
}
.kxr-seo-panel.show { display: flex; }
.kxr-seo-box {
  max-height: 88px;
  overflow-y: auto;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  background: var(--kx-card-alt, #f8fafc);
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre-wrap;
}

/* Audio Dropzone */
.kxr-drop {
  border: 1.5px dashed rgba(2, 132, 199, 0.45);
  border-radius: 14px;
  padding: 28px 20px;
  text-align: center;
  cursor: pointer;
  background: var(--kx-card-alt, #f8fafc);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  transition: border-color .15s, background .15s;
}
.kxr-drop:hover, .kxr-drop.over {
  border-color: #0284c7;
  background: rgba(2, 132, 199, 0.06);
}
.dark .kxr-drop:hover, .dark .kxr-drop.over {
  border-color: #00D2FF;
  background: rgba(0, 210, 255, 0.08);
}
.kxr-wave {
  width: 100%;
  height: 104px;
  border-radius: 10px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.14));
  background: #0f172a;
  display: none;
}
.kxr-meta-line {
  font-size: 12.5px;
  color: var(--kx-muted, #64748b);
  font-variant-numeric: tabular-nums;
}

/* Options, Log & Details */
.kxr-checks {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.kxr-check {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  background: var(--kx-card-alt, #f8fafc);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.kxr-check input {
  width: 16px;
  height: 16px;
  accent-color: #ea580c;
}
.kxr-log {
  display: none;
  border-radius: 9px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  background: var(--kx-card-alt, #f8fafc);
  padding: 10px 12px;
  font-size: 12.5px;
  line-height: 1.65;
  max-height: 140px;
  overflow-y: auto;
}
.kxr-log .ok { color: #16a34a; font-weight: 600; }
.dark .kxr-log .ok { color: #4ade80; }
.kxr-log .err { color: #dc2626; font-weight: 600; }
.dark .kxr-log .err { color: #f87171; }

.kxr-details {
  border-top: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
  padding-top: 10px;
}
.kxr-details summary {
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  color: var(--kx-text, #0f172a);
}
.kxr-table-wrap {
  max-height: 180px;
  overflow-y: auto;
  margin-top: 8px;
}
.kxr-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.kxr-table th, .kxr-table td {
  padding: 5px 6px;
  border-bottom: 1px solid var(--kx-border, rgba(15, 23, 42, 0.08));
  text-align: left;
}
.kxr-table input {
  width: 68px;
  padding: 4px 6px;
  font-size: 12px;
  font-family: 'JetBrains Mono', monospace;
  border-radius: 6px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.16));
  background: var(--kx-input-bg, #f8fafc);
  color: var(--kx-text, #0f172a);
}

/* Left Bottom Action Bar */
.kxr-left-foot {
  flex: none;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 20px;
  border-top: 1px solid var(--kx-border, rgba(15, 23, 42, 0.1));
  background: var(--kx-card-alt, #f8fafc);
}

/* Right 9:16 Live Preview Stage — Harmonious Dual-Theme & Zero Clipping */
.kxr-right {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  min-width: 0;
  padding: 12px 18px 14px;
  gap: 10px;
  background: radial-gradient(circle at 50% 28%, rgba(14, 165, 233, 0.09), transparent 62%), var(--kx-bg, #e8edf5);
  overflow: hidden;
}
html.dark .kxr-right {
  background: radial-gradient(circle at 50% 28%, rgba(0, 210, 255, 0.08), transparent 62%), #070d1f;
}
.kxr-stage-head {
  flex: none;
  width: 100%;
  max-width: 410px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
  color: var(--kx-muted, #475569);
}
.kxr-stage-box {
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.kxr-phone {
  flex: none;
  padding: 6px;
  border-radius: 22px;
  background: #0b1120;
  border: 1px solid rgba(15, 23, 42, 0.22);
  box-shadow: 0 18px 42px rgba(15, 23, 42, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
html.dark .kxr-phone {
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 22px 52px rgba(0, 0, 0, 0.65);
}
#kxr-stage {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 16px;
  background: #111827;
}

.kxr-player {
  flex: none;
  width: 100%;
  max-width: 410px;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--kx-card, #ffffff);
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.kxr-play-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.kxr-play-btn {
  height: 33px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--kx-border, rgba(15, 23, 42, 0.15));
  background: var(--kx-card-alt, #f1f5f9);
  color: var(--kx-text, #0f172a);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.kxr-play-btn:disabled { opacity: .45; cursor: not-allowed; }
.kxr-seek {
  flex: 1;
  accent-color: #0284c7;
  cursor: pointer;
}
.dark .kxr-seek { accent-color: #00D2FF; }
.kxr-time {
  font-family: 'JetBrains Mono', monospace;
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  color: var(--kx-muted, #64748b);
  min-width: 78px;
  text-align: right;
  white-space: nowrap;
}
.kxr-export-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.kxr-export-btn {
  flex: 1;
  height: 37px;
  border-radius: 8px;
  border: 0;
  background: #ea580c;
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s, opacity .15s;
}
.kxr-export-btn:hover:not(:disabled) { background: #c2410c; }
.kxr-export-btn:disabled { opacity: .45; cursor: not-allowed; }
.kxr-bar {
  display: none;
  height: 6px;
  border-radius: 4px;
  background: rgba(148, 163, 184, 0.25);
  overflow: hidden;
}
.kxr-bar i {
  display: block;
  height: 100%;
  width: 0;
  background: linear-gradient(90deg, #0284c7, #ea580c);
}
.kxr-export-hint {
  font-size: 11px;
  color: var(--kx-subtle, #64748b);
  text-align: center;
  line-height: 1.35;
}

/* Mobile Responsive Bottom Switcher */
.kxr-mob-bar { display: none; }
@media (max-width: 940px) {
  .kxr-topbar { padding: 0 10px; gap: 6px; }
  .kxr-brand-logo, .kxr-title { display: none; }
  .kxr-api-state { display: none; }
  .kxr-model-sel { max-width: 140px; }
  .kxr-body {
    grid-template-columns: 1fr;
    padding-bottom: 50px;
  }
  .kxr-shell[data-mob="edit"] .kxr-right { display: none; }
  .kxr-shell[data-mob="preview"] .kxr-left { display: none; }
  .kxr-mob-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    height: 50px;
    z-index: 35;
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--kx-card, #ffffff);
    border-top: 1px solid var(--kx-border, rgba(15, 23, 42, 0.12));
  }
  .kxr-mob-bar button {
    border: 0;
    background: transparent;
    color: var(--kx-muted, #475569);
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }
  .kxr-mob-bar button.on {
    color: #ea580c;
    box-shadow: inset 0 3px 0 #ea580c;
  }
  .kxr-row { grid-template-columns: 1fr 1fr; }
  .kxr-col-3, .kxr-col-4, .kxr-col-5, .kxr-col-6, .kxr-col-7, .kxr-col-8, .kxr-col-12 { grid-column: span 2; }
  .kxr-checks { grid-template-columns: 1fr; }
}
    `;
    document.head.appendChild(style);
  }
}

export function unmountReelsMakerStudio() {
  if (typeof activeCleanup === 'function') {
    try {
      activeCleanup();
    } catch {}
    activeCleanup = null;
  }
  document.body.classList.remove('klorix-reels-fullscreen');
}

export function renderReelsMakerWorkspaceHtml(state, tool) {
  const title = esc(tool?.title || 'KLORIX Reels Maker Studio');
  const logo = esc(state?.siteConfig?.logoUrl || './assets/aistudio/Logo_3bc2080d.png');
  return `
    <div id="kxr-root" class="kxr-shell" data-mob="edit" aria-label="${title}">
      <div class="kxr-topbar">
        <div class="kxr-top-left">
          <a href="#/tools" class="kxr-back">← টুলস</a>
          <img src="${logo}" alt="KLORIX" class="kxr-brand-logo" />
          <span class="kxr-title">Reels Studio</span>
        </div>

        <div class="kxr-steps" role="tablist" aria-label="Reels Workflow Steps">
          <button type="button" class="kxr-step-btn on" data-kxr-tab="script" role="tab" aria-selected="true">
            <span class="kxr-step-num">১.</span> স্ক্রিপ্ট ও AI
          </button>
          <button type="button" class="kxr-step-btn" data-kxr-tab="audio" role="tab" aria-selected="false">
            <span class="kxr-step-num">২.</span> ভয়েস অডিও
          </button>
          <button type="button" class="kxr-step-btn" data-kxr-tab="video" role="tab" aria-selected="false">
            <span class="kxr-step-num">৩.</span> ভিডিও রেন্ডার
          </button>
        </div>

        <div class="kxr-top-right">
          <span id="kxr-api-state" class="kxr-api-state">যাচাই হচ্ছে...</span>
          <select id="kxr-model-sel" class="kxr-model-sel" title="Free Gemini Model">
            <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Free)</option>
            <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Free)</option>
          </select>
          <button type="button" id="kxr-refresh-api" class="kxr-icon-btn" title="API সংযোগ পুনরায় যাচাই করুন">↻</button>
        </div>
      </div>

      <div class="kxr-body">
        <!-- LEFT PANEL: 1-Screen Tabbed Creator Studio -->
        <div class="kxr-left">
          <div id="kxr-banner" class="kxr-banner" role="status" aria-live="polite">
            <span id="kxr-banner-msg"></span>
            <button type="button" id="kxr-banner-close" aria-label="Close">×</button>
          </div>

          <!-- TAB 1: SCRIPT & AI -->
          <div id="kxr-pane-script" class="kxr-pane active">
            <div class="kxr-controls-block">
              <div class="kxr-row">
                <div class="kxr-col-5">
                  <span class="kxr-lbl">ভিডিওর ধরন</span>
                  <div class="kxr-seg" id="kxr-mode-seg">
                    <button type="button" data-mode="story" class="on">গল্প</button>
                    <button type="button" data-mode="compare">তফাৎ (তুলনা)</button>
                  </div>
                </div>
                <div class="kxr-col-3">
                  <label class="kxr-lbl" for="kxr-duration">দৈর্ঘ্য</label>
                  <select id="kxr-duration" class="kxr-select">
                    <option value="30">৩০ সেকেন্ড</option>
                    <option value="40" selected>৪০ সেকেন্ড</option>
                    <option value="50">৫০ সেকেন্ড</option>
                    <option value="60">৬০ সেকেন্ড</option>
                  </select>
                </div>
                <div class="kxr-col-4">
                  <label class="kxr-lbl" for="kxr-page-name">পেজের নাম (ফলো কার্ড)</label>
                  <input type="text" id="kxr-page-name" class="kxr-input" value="KLORIX" placeholder="আপনার পেজের নাম" />
                </div>
              </div>

              <div class="kxr-row">
                <div class="kxr-col-7">
                  <label class="kxr-lbl" for="kxr-topic">টপিক (খালি রাখলে AI নিজে বেছে নেবে)</label>
                  <input type="text" id="kxr-topic" class="kxr-input" placeholder="যেমন: সততার পুরস্কার / ভাইরাস বনাম ব্যাকটেরিয়া" />
                </div>
                <div class="kxr-col-5">
                  <button type="button" id="kxr-btn-script" class="kxr-btn accent" style="width:100%;height:39px;">
                    ✦ AI দিয়ে স্ক্রিপ্ট তৈরি করুন
                  </button>
                </div>
              </div>
            </div>

            <div class="kxr-script-wrap">
              <div class="kxr-script-head">
                <div>
                  <span class="kxr-lbl" style="margin:0;">ভয়েস ওভার স্ক্রিপ্ট</span>
                  <span id="kxr-script-stats" class="kxr-script-stats">০ লাইন · ০ শব্দ · প্রতি লাইনে ১টি বাক্য</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" id="kxr-btn-sample-script" class="kxr-btn sm">নমুনা স্ক্রিপ্ট</button>
                  <button type="button" id="kxr-btn-copy-script" class="kxr-btn sm">কপি</button>
                  <button type="button" id="kxr-btn-clear-script" class="kxr-btn sm">খালি করুন</button>
                </div>
              </div>
              <textarea id="kxr-script" class="kxr-textarea script-box" placeholder="AI দিয়ে স্ক্রিপ্ট তৈরি করুন অথবা নিজে এখানে প্রতি লাইনে ১টি বাক্য লিখুন। এরপর স্ক্রিপ্ট কপি করে ভয়েস জেনারেটরে অডিও বানিয়ে '২. ভয়েস অডিও' ধাপে আপলোড দিন।"></textarea>
            </div>

            <div id="kxr-seo-panel" class="kxr-seo-panel">
              <div class="kxr-script-head">
                <span class="kxr-lbl" style="margin:0;">পোস্টের ক্যাপশন ও হ্যাশট্যাগ</span>
                <button type="button" id="kxr-btn-copy-seo" class="kxr-btn sm">ক্যাপশন কপি</button>
              </div>
              <div id="kxr-seo-box" class="kxr-seo-box"></div>
            </div>
          </div>

          <!-- TAB 2: AUDIO UPLOAD -->
          <div id="kxr-pane-audio" class="kxr-pane">
            <div>
              <div style="font-size:15px;font-weight:800;">ভয়েস ওভার অডিও আপলোড করুন</div>
              <p class="kxr-meta-line" style="margin-top:3px;">
                প্রতিটি লাইনের মাঝে আধা সেকেন্ড বিরতি রেখে ভয়েস বানালে অ্যানিমেশন ও শব্দ-ধরে ক্যাপশন সবচেয়ে নিখুঁতভাবে সিঙ্ক হয়।
              </p>
            </div>

            <div id="kxr-drop" class="kxr-drop" role="button" tabindex="0">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color:#0284c7;">
                <path d="M12 3v18M8 7v10M4 10v4M16 7v10M20 10v4" stroke-linecap="round"/>
              </svg>
              <div style="font-size:14.5px;font-weight:700;">অডিও ফাইল এখানে ছেড়ে দিন অথবা ক্লিক করে বেছে নিন</div>
              <div class="kxr-meta-line">সমর্থিত ফরম্যাট: MP3 · WAV · M4A · OGG (সর্বোচ্চ ১২MB)</div>
            </div>
            <input type="file" id="kxr-audio-file" accept="audio/*" hidden />

            <canvas id="kxr-wave" class="kxr-wave" width="1000" height="160"></canvas>
            <div id="kxr-audio-info" class="kxr-meta-line">এখনো কোনো অডিও যোগ করা হয়নি।</div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:10px;border-top:1px solid var(--kx-border, rgba(15,23,42,0.08));">
              <button type="button" id="kxr-btn-goto-script" class="kxr-btn sm">← স্ক্রিপ্ট এডিট</button>
              <button type="button" id="kxr-btn-goto-video" class="kxr-btn primary sm">পরবর্তী ধাপ: ভিডিও রেন্ডার →</button>
            </div>
          </div>

          <!-- TAB 3: VIDEO GENERATE & TIMING -->
          <div id="kxr-pane-video" class="kxr-pane">
            <div class="kxr-checks">
              <label class="kxr-check">
                <input type="checkbox" id="kxr-opt-face" checked />
                <span>চরিত্রের চোখ-মুখ ও লিপ-সিঙ্ক</span>
              </label>
              <label class="kxr-check">
                <input type="checkbox" id="kxr-opt-caption" checked />
                <span>শব্দ ধরে হাইলাইট ক্যাপশন</span>
              </label>
            </div>

            <button type="button" id="kxr-btn-generate" class="kxr-btn accent" style="width:100%;min-height:44px;font-size:14.5px;" disabled>
              ভয়েস থেকে অ্যানিমেটেড ভিডিও তৈরি করুন
            </button>

            <div id="kxr-log" class="kxr-log"></div>

            <details id="kxr-timing-box" class="kxr-details" style="display:none;">
              <summary>টাইমিং দেখুন ও সূক্ষ্মভাবে ঠিক করুন</summary>
              <div class="kxr-table-wrap">
                <table id="kxr-timing-table" class="kxr-table"></table>
              </div>
              <button type="button" id="kxr-btn-apply-timing" class="kxr-btn sm" style="margin-top:8px;">টাইমিং আপডেট করুন</button>
            </details>

            <details id="kxr-plan-box" class="kxr-details" style="display:none;">
              <summary>দৃশ্যের পরিকল্পনা (JSON এডিটর)</summary>
              <textarea id="kxr-plan-json" class="kxr-textarea" style="min-height:150px;margin-top:8px;font-family:'JetBrains Mono',monospace;font-size:12px;"></textarea>
              <button type="button" id="kxr-btn-apply-plan" class="kxr-btn sm" style="margin-top:8px;">পরিকল্পনা প্রয়োগ করুন</button>
            </details>
          </div>

          <!-- PERSISTENT BOTTOM STATUS & QUICK ACTION BAR -->
          <div class="kxr-left-foot">
            <span id="kxr-ready-meta" class="kxr-meta-line">স্ক্রিপ্ট: ০ লাইন · অডিও: নেই</span>
            <button type="button" id="kxr-quick-next" class="kxr-btn primary sm">পরবর্তী: অডিও যোগ করুন →</button>
          </div>
        </div>

        <!-- RIGHT PANEL: AUTO-FIT 9:16 REELS STAGE + PLAYBACK & EXPORT DECK -->
        <div class="kxr-right">
          <div class="kxr-stage-head">
            <span>9:16 Reels Live Preview</span>
            <span style="font-family:'JetBrains Mono',monospace;font-size:11px;">1080×1920 · 30fps</span>
          </div>

          <div id="kxr-stage-box" class="kxr-stage-box">
            <div id="kxr-phone" class="kxr-phone">
              <canvas id="kxr-stage" width="1080" height="1920"></canvas>
            </div>
          </div>

          <div class="kxr-player">
            <div class="kxr-play-row">
              <button type="button" id="kxr-btn-play" class="kxr-play-btn" disabled>▶ চালাও</button>
              <input type="range" id="kxr-seek" class="kxr-seek" min="0" max="1000" value="0" disabled />
              <span id="kxr-time" class="kxr-time">0:00 / 0:00</span>
            </div>
            <div class="kxr-export-row">
              <button type="button" id="kxr-btn-export" class="kxr-export-btn" disabled>⬇ MP4 / ভিডিও ডাউনলোড (1080×1920)</button>
            </div>
            <div id="kxr-export-bar" class="kxr-bar"><i></i></div>
            <div id="kxr-export-info" class="kxr-export-hint">ফেসবুক রিলস, ইনস্টাগ্রাম ও টিকটকের জন্য ফুল HD রেন্ডার</div>
          </div>
        </div>
      </div>

      <div class="kxr-mob-bar">
        <button type="button" class="on" data-kxr-mob="edit">১-৩. স্টুডিও এডিটর</button>
        <button type="button" data-kxr-mob="preview">রিলস প্রিভিউ ও ডাউনলোড</button>
      </div>
    </div>
  `;
}

export function mountReelsMakerStudio(state) {
  unmountReelsMakerStudio();

  const root = document.getElementById('kxr-root');
  if (!root) return;

  ensureReelsAssets();
  document.body.classList.add('klorix-reels-fullscreen');

  const $ = (id) => document.getElementById(id);
  const stage = $('kxr-stage');
  if (!(stage instanceof HTMLCanvasElement)) return;
  let ctx = stage.getContext('2d');
  if (!ctx) return;

  let destroyed = false;
  let idleRafId = 0;
  let playRafId = 0;

  const S = {
    connected: false,
    model: 'gemini-4-hydrogen',
    mode: 'story',
    activeTab: 'script',
    audioBuf: null,
    audioFile: null,
    dur: 0,
    rms: null,
    pauses: [],
    speechStart: 0,
    speechEnd: 0,
    env: null,
    plan: null,
    times: null,
    T: null,
    playing: false,
    playStart: 0,
    playOffset: 0,
    ac: null,
    src: null,
    scriptMeta: null,
  };

  const W = 1080;
  const H = 1920;
  const FPS = 30;
  const TAU = Math.PI * 2;
  const GROUND = 1260;

  // ---------- INLINE FEEDBACK & TAB HELPERS ----------
  function showBanner(msg, type = 'ok') {
    const b = $('kxr-banner');
    const m = $('kxr-banner-msg');
    if (!b || !m) return;
    m.textContent = msg;
    b.className = `kxr-banner show ${type}`;
  }
  function hideBanner() {
    const b = $('kxr-banner');
    if (b) b.className = 'kxr-banner';
  }
  function log(msg, cls = '') {
    const el = $('kxr-log');
    if (!el) return;
    el.style.display = 'block';
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = msg;
    el.appendChild(d);
    el.scrollTop = el.scrollHeight;
  }
  function clearLog() {
    const el = $('kxr-log');
    if (el) el.innerHTML = '';
  }
  function fmt(t) {
    const x = Math.max(0, t || 0);
    return `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  }
  function lsGet(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  }
  function lsSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  }
  function copyText(txt, btn) {
    if (!txt) return;
    navigator.clipboard.writeText(txt).then(() => {
      const orig = btn.textContent;
      btn.textContent = 'কপি হয়েছে ✓';
      setTimeout(() => {
        if (!destroyed) btn.textContent = orig;
      }, 1500);
    });
  }

  function getLines() {
    const el = $('kxr-script');
    if (!(el instanceof HTMLTextAreaElement)) return [];
    return el.value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function setTab(tab) {
    S.activeTab = tab;
    root.querySelectorAll('[data-kxr-tab]').forEach((b) => {
      const on = b.getAttribute('data-kxr-tab') === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['script', 'audio', 'video'].forEach((id) => {
      const pane = $(`kxr-pane-${id}`);
      if (pane) pane.classList.toggle('active', id === tab);
    });
    updateReadinessUI();
  }

  const adminAiAllowed = state?.siteConfig?.aiReelsEnabled !== false;
  const adminDefaultModel = state?.siteConfig?.aiDefaultModel === 'gemini-3.5-flash-lite' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';

  function fitPhone() {
    const stageBox = $('kxr-stage-box');
    const phoneEl = $('kxr-phone');
    if (!stageBox || !phoneEl) return;
    const availW = Math.max(140, stageBox.clientWidth - 16);
    const availH = Math.max(220, stageBox.clientHeight - 8);
    const h = Math.min(availH, availW * (16 / 9));
    const w = h * (9 / 16);
    phoneEl.style.width = `${Math.round(w)}px`;
    phoneEl.style.height = `${Math.round(h)}px`;
  }

  function updateReadinessUI() {
    const lines = getLines();
    const linesCount = lines.length;
    const wordCount = lines.reduce((acc, l) => acc + l.split(/\s+/).filter(Boolean).length, 0);
    const statsEl = $('kxr-script-stats');
    if (statsEl) {
      statsEl.textContent = `${linesCount} লাইন · ${wordCount} শব্দ · প্রতি লাইনে ১টি বাক্য`;
    }
    const metaEl = $('kxr-ready-meta');
    if (metaEl) {
      metaEl.textContent = `স্ক্রিপ্ট: ${linesCount} লাইন · অডিও: ${S.audioBuf ? `${S.dur.toFixed(1)}s` : 'নেই'}`;
    }
    const genBtn = $('kxr-btn-generate');
    if (genBtn) genBtn.disabled = !S.audioBuf;

    const scriptBtn = $('kxr-btn-script');
    if (scriptBtn && !scriptBtn.dataset.busy) {
      scriptBtn.disabled = !adminAiAllowed || !S.connected;
    }

    const qBtn = $('kxr-quick-next');
    if (qBtn) {
      if (S.activeTab === 'script') {
        qBtn.textContent = 'পরবর্তী: অডিও যোগ করুন →';
        qBtn.disabled = false;
      } else if (S.activeTab === 'audio') {
        qBtn.textContent = 'পরবর্তী: ভিডিও রেন্ডার →';
        qBtn.disabled = !S.audioBuf;
      } else {
        qBtn.textContent = S.T ? 'ভিডিও প্রিভিউ চালান ▶' : 'ভিডিও তৈরি করুন →';
        qBtn.disabled = !S.audioBuf;
      }
    }
  }

  // ---------- SERVER-SIDE GEMINI API PROXY ----------
  async function getAuthHeader() {
    const user = auth?.currentUser || state.user;
    if (!user || typeof user.getIdToken !== 'function') {
      throw new Error('আপনার জিমেইল অ্যাকাউন্ট দিয়ে সাইন-ইন করা প্রয়োজন।');
    }
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }

  async function checkApiStatus(forceRefresh = false) {
    const stEl = $('kxr-api-state');
    const sel = $('kxr-model-sel');
    if (!adminAiAllowed) {
      S.connected = false;
      if (stEl) {
        stEl.textContent = 'AI বিরতিতে (Admin)';
        stEl.className = 'kxr-api-state warn';
      }
      showBanner('অ্যাডমিন প্যানেল থেকে Reels Maker AI বর্তমানে বিরতিতে রাখা হয়েছে। আপনি ম্যানুয়ালি স্ক্রিপ্ট লিখে ও অডিও আপলোড করে কাজ করতে পারবেন।', 'err');
      updateReadinessUI();
      return;
    }
    if (stEl) {
      stEl.textContent = 'যাচাই হচ্ছে...';
      stEl.className = 'kxr-api-state';
    }
    const VERCEL_API_FALLBACK_BASE = 'https://klorixtech.vercel.app';
    let resolvedApiBase = S.apiBase || '';
    const tryStatus = async (base) => {
      const r = await fetch(`${base}/api/reels/status${forceRefresh ? '?refresh=1' : ''}`);
      const ct = r.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('Non-JSON response');
      return r.json();
    };
    try {
      let data;
      try {
        data = await tryStatus(resolvedApiBase);
      } catch {
        if (window.location.origin !== VERCEL_API_FALLBACK_BASE) {
          data = await tryStatus(VERCEL_API_FALLBACK_BASE);
          resolvedApiBase = VERCEL_API_FALLBACK_BASE;
        } else {
          throw new Error('Server API unavailable');
        }
      }
      if (destroyed) return;
      S.apiBase = resolvedApiBase;
      S.connected = Boolean(data.connected);
      if (stEl) {
        stEl.textContent = S.connected ? '✓ Gemini AI সংযুক্ত' : '✕ API সংযুক্ত নয়';
        stEl.className = `kxr-api-state ${S.connected ? 'ok' : 'err'}`;
        stEl.title = data.message || '';
      }
      if (sel instanceof HTMLSelectElement && Array.isArray(data.models) && data.models.length) {
        sel.innerHTML = '';
        for (const m of data.models) {
          const opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = `${m.label} (${m.tag || 'Free'})`;
          sel.appendChild(opt);
        }
        const saved = lsGet('klorix_reels_model') || adminDefaultModel;
        const matched = data.models.find((m) => m.id === saved) || data.models.find((m) => m.recommended) || data.models[0];
        if (matched) {
          sel.value = matched.id;
          S.model = matched.id;
        }
      }
      if (!S.connected && data.message) {
        showBanner(data.message, 'err');
      } else if (forceRefresh && S.connected) {
        showBanner('Gemini API সফলভাবে সংযুক্ত আছে (ফ্রি মডেল রেডি)।', 'ok');
      }
    } catch {
      if (destroyed) return;
      S.connected = false;
      if (stEl) {
        stEl.textContent = '✕ সার্ভার সংযোগ নেই';
        stEl.className = 'kxr-api-state err';
      }
    }
    updateReadinessUI();
  }

  async function callServerApi(endpoint, payload) {
    const authHeader = await getAuthHeader();
    const base = S.apiBase || '';
    const resp = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(payload),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || `সার্ভার ত্রুটি (${resp.status})`);
    }
    return data;
  }

  function fileToB64(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result || '').split(',')[1] || '');
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
  }

  // ---------- STEP 1: GENERATE SCRIPT ----------
  async function genScript() {
    const btn = $('kxr-btn-script');
    if (!btn) return;
    hideBanner();
    btn.dataset.busy = '1';
    btn.disabled = true;
    btn.textContent = 'AI স্ক্রিপ্ট লিখছে...';

    try {
      const duration = Number($('kxr-duration')?.value || 40);
      const topic = String($('kxr-topic')?.value || '').trim();
      const pageName = String($('kxr-page-name')?.value || '').trim() || 'KLORIX';

      const resp = await callServerApi('/api/reels/script', {
        mode: S.mode,
        duration,
        topic,
        pageName,
        model: S.model,
      });

      if (destroyed) return;
      const r = resp.data || {};
      S.scriptMeta = r;
      const scriptEl = $('kxr-script');
      if (scriptEl instanceof HTMLTextAreaElement) {
        scriptEl.value = (r.lines || []).join('\n');
      }
      const topicEl = $('kxr-topic');
      if (topicEl instanceof HTMLInputElement && r.topic && !topic) {
        topicEl.placeholder = `AI বাছাই: ${r.topic}`;
      }
      const seo =
        (r.title ? `শিরোনাম: ${r.title}\n\n` : '') +
        (r.caption || '') +
        (r.hashtags?.length ? `\n\n${r.hashtags.join(' ')}` : '');
      const seoBox = $('kxr-seo-box');
      const seoPanel = $('kxr-seo-panel');
      if (seoBox && seoPanel) {
        seoBox.textContent = seo.trim();
        seoPanel.classList.toggle('show', Boolean(seo.trim()));
      }
      showBanner(`স্ক্রিপ্ট তৈরি হয়েছে (${r.lines?.length || 0} লাইন · মডেল: ${resp.modelUsed})। এবার কপি করে অডিও বানান।`, 'ok');
    } catch (err) {
      if (!destroyed) showBanner(err?.message || 'স্ক্রিপ্ট তৈরি করা যায়নি।', 'err');
    } finally {
      if (!destroyed) {
        delete btn.dataset.busy;
        btn.disabled = !S.connected;
        btn.textContent = 'AI দিয়ে ভয়েস স্ক্রিপ্ট তৈরি করুন';
        updateReadinessUI();
      }
    }
  }

  // ---------- STEP 2: AUDIO ANALYSIS ----------
  async function loadAudio(file) {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      showBanner('অডিও ফাইল ১২MB-এর বেশি বড়। একটু ছোট MP3/WAV দিন।', 'err');
      return;
    }
    hideBanner();
    S.audioFile = file;
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try {
      S.audioBuf = await ac.decodeAudioData(await file.arrayBuffer());
    } catch {
      ac.close();
      showBanner('অডিও ফাইলটি ডিকোড করা যায়নি। বৈধ MP3, WAV, M4A বা OGG ফাইল দিন।', 'err');
      return;
    }
    ac.close();
    S.dur = S.audioBuf.duration;
    analyzeAudio();
    const info = $('kxr-audio-info');
    if (info) {
      info.textContent = `✓ ${file.name} · দৈর্ঘ্য: ${S.dur.toFixed(1)} সেকেন্ড · শনাক্তকৃত বিরতি: ${S.pauses.length} টি`;
    }
    const drop = $('kxr-drop');
    if (drop) {
      drop.innerHTML = `<div style="font-size:15px;font-weight:700;color:#16a34a;">✓ ${esc(file.name)} লোড হয়েছে</div><div class="kxr-meta-line" style="margin-top:4px;">অন্য অডিও দিতে এখানে আবার ক্লিক করুন</div>`;
    }
    drawWave();
    updateReadinessUI();
    showBanner(`অডিও প্রস্তুত (${S.dur.toFixed(1)} সেকেন্ড)। এবার "৩. ভিডিও ও টাইমিং" ধাপে গিয়ে ভিডিও তৈরি করুন।`, 'ok');
  }

  function analyzeAudio() {
    const b = S.audioBuf;
    const sr = b.sampleRate;
    const n = b.length;
    const data = new Float32Array(n);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const ch = b.getChannelData(c);
      for (let i = 0; i < n; i++) data[i] += ch[i] / b.numberOfChannels;
    }
    const hop = Math.floor(sr / 100);
    const frames = Math.floor(n / hop);
    const rms = new Float32Array(frames);
    for (let f = 0; f < frames; f++) {
      let s = 0;
      const o = f * hop;
      for (let i = 0; i < hop * 2 && o + i < n; i++) s += data[o + i] * data[o + i];
      rms[f] = Math.sqrt(s / (hop * 2));
    }
    const sorted = Array.from(rms).sort((a, b2) => a - b2);
    const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0.1;
    const thr = Math.max(0.006, p95 * 0.07);
    S.rms = rms;
    const pauses = [];
    let st = -1;
    for (let f = 0; f <= frames; f++) {
      const silent = f < frames && rms[f] < thr;
      if (silent && st < 0) st = f;
      if (!silent && st >= 0) {
        if (f - st >= 8) pauses.push({ s: st / 100, e: f / 100 });
        st = -1;
      }
    }
    let first = 0;
    let last = frames - 1;
    while (first < frames && rms[first] < thr) first++;
    while (last > 0 && rms[last] < thr) last--;
    S.speechStart = first / 100;
    S.speechEnd = Math.min(S.dur, (last + 1) / 100);
    S.pauses = pauses.filter((p) => p.s > S.speechStart + 0.05 && p.e < S.speechEnd - 0.05);

    const nf = Math.ceil(S.dur * FPS) + 2;
    const env = new Float32Array(nf);
    const step = sr / FPS;
    for (let f = 0; f < nf; f++) {
      let s = 0;
      let c = 0;
      const o = Math.floor(f * step);
      for (let i = 0; i < step && o + i < n; i += 2) {
        s += data[o + i] * data[o + i];
        c++;
      }
      env[f] = c ? Math.sqrt(s / c) : 0;
    }
    const es = Array.from(env).sort((a, b2) => a - b2);
    const mx = es[Math.floor(es.length * 0.95)] || 0.1;
    S.env = env.map((v, i) => Math.min(1, Math.max(0, (((v + (env[i - 1] || v) + (env[i + 1] || v)) / 3) / mx - 0.12) / 0.75)));
  }

  function drawWave() {
    const c = $('kxr-wave');
    if (!(c instanceof HTMLCanvasElement) || !S.rms) return;
    const g = c.getContext('2d');
    if (!g) return;
    c.style.display = 'block';
    g.clearRect(0, 0, c.width, c.height);
    const rms = S.rms;
    const n = rms.length;
    let mx = 0;
    for (let i = 0; i < n; i++) if (rms[i] > mx) mx = rms[i];
    mx = mx || 1;
    for (const p of S.pauses) {
      g.fillStyle = 'rgba(255, 213, 74, 0.22)';
      g.fillRect(((p.s * 100) / n) * c.width, 0, (((p.e - p.s) * 100) / n) * c.width, c.height);
    }
    g.fillStyle = '#00D2FF';
    for (let x = 0; x < c.width; x++) {
      const v = rms[Math.floor((x / c.width) * n)] / mx;
      const h = v * c.height * 0.88;
      g.fillRect(x, (c.height - h) / 2, 1, h);
    }
  }

  // ---------- TIMING (DP PAUSE ALIGNMENT) ----------
  function cleanWords(text) {
    return text.replace(/[,"“”‘’'—–\-:;]/g, ' ').split(/\s+/).filter(Boolean);
  }

  function computeTiming(lines) {
    const N = lines.length;
    const a0 = S.speechStart;
    const a1 = S.speechEnd;
    const chars = lines.map((l) => Math.max(4, l.replace(/\s/g, '').length));
    const tot = chars.reduce((x, y) => x + y, 0);
    const span = Math.max(0.2, a1 - a0);
    const exp = chars.map((c) => (span * c) / tot);
    const C = S.pauses;
    const M = C.length;
    let bounds = [];
    if (N === 1) {
      bounds = [];
    } else if (M >= N - 1) {
      const INF = 1e18;
      const startOf = (k) => (k < 0 ? a0 : C[k].e);
      const endOf = (k) => (k >= M ? a1 : C[k].s);
      const dp = Array.from({ length: N }, () => new Float64Array(M + 1).fill(INF));
      const bk = Array.from({ length: N }, () => new Int32Array(M + 1).fill(-2));
      const segCost = (i, ks, ke) => {
        const d = endOf(ke) - startOf(ks);
        if (d <= 0.05) return INF;
        const r = (d - exp[i]) / exp[i];
        return r * r;
      };
      const bonus = (k) => (k >= M ? 0 : 2.2 * Math.min(C[k].e - C[k].s, 0.6));
      for (let k = 0; k < M; k++) dp[0][k] = segCost(0, -1, k) - bonus(k);
      for (let i = 1; i < N - 1; i++) {
        for (let k = i; k < M; k++) {
          let best = INF;
          let arg = -2;
          for (let j = i - 1; j < k; j++) {
            if (dp[i - 1][j] >= INF) continue;
            const v = dp[i - 1][j] + segCost(i, j, k) - bonus(k);
            if (v < best) {
              best = v;
              arg = j;
            }
          }
          dp[i][k] = best;
          bk[i][k] = arg;
        }
      }
      let best = INF;
      let arg = -1;
      for (let j = N - 2; j < M; j++) {
        if (dp[N - 2][j] >= INF) continue;
        const v = dp[N - 2][j] + segCost(N - 1, j, M);
        if (v < best) {
          best = v;
          arg = j;
        }
      }
      const ks = [];
      let k = arg;
      for (let i = N - 2; i >= 0; i--) {
        ks.unshift(k);
        k = bk[i][k];
      }
      bounds = ks.map((kk) => ({ s: C[kk]?.s ?? a0, e: C[kk]?.e ?? a1 }));
    } else {
      let acc = a0;
      for (let i = 0; i < N - 1; i++) {
        acc += exp[i];
        let b = { s: acc - 0.05, e: acc + 0.05 };
        const near = C.find((p) => Math.abs((p.s + p.e) / 2 - acc) < 0.6);
        if (near) b = { s: near.s, e: near.e };
        bounds.push(b);
      }
    }
    const out = [];
    for (let i = 0; i < N; i++) {
      out.push({ s: i === 0 ? a0 : bounds[i - 1].e, e: i === N - 1 ? a1 : bounds[i].s });
    }
    return out;
  }

  function wordsFor(text, s, e) {
    const ws = cleanWords(text);
    const wt = ws.map((w) => w.length + 2);
    const tot = wt.reduce((a, b) => a + b, 0) || 1;
    let acc = s;
    return ws.map((w, i) => {
      const d = ((e - s) * wt[i]) / tot;
      const o = { w, t0: acc, t1: acc + d };
      acc += d;
      return o;
    });
  }

  // ---------- SCENE PLAN SANITIZATION & TIMELINE ----------
  const SCENES = ['bedroom', 'street', 'office', 'boss_room', 'classroom', 'park', 'village', 'home', 'hospital', 'studio', 'endcard'];
  const TYPES = ['young_man', 'man', 'old_man', 'woman', 'woman_hijab', 'boy', 'girl', 'doctor'];
  const ACTIONS = ['stand', 'talk', 'walk_in', 'walk_out', 'run_in', 'run_out', 'point', 'wave', 'think', 'shock', 'sit', 'fall', 'handshake', 'give', 'phone', 'jump', 'cry'];
  const EXPRS = ['neutral', 'happy', 'laugh', 'shock', 'sad', 'worried', 'angry', 'think', 'determined', 'pain'];
  const POSN = ['far_left', 'left', 'center', 'right', 'far_right'];
  const CAMS = ['wide', 'medium', 'close', 'zoom_in'];
  const pick = (v, list, def) => (list.includes(v) ? v : def);

  function sanitizePlan(p, lines) {
    const N = lines.length;
    p = p && typeof p === 'object' ? p : {};
    p.mode = S.mode;
    let chars = Array.isArray(p.characters) ? p.characters : [];
    chars = chars.slice(0, 5).map((c, i) => ({
      id: String(c?.id || `c${i + 1}`),
      name: c?.name || '',
      type: pick(c?.type, TYPES, 'young_man'),
      shirt: /^#[0-9a-f]{3,6}$/i.test(c?.shirt || '') ? c.shirt : null,
    }));
    if (!chars.length) chars = [{ id: 'c1', name: '', type: 'young_man', shirt: null }];
    p.characters = chars;
    const ids = chars.map((c) => c.id);
    const L = Array.isArray(p.lines) ? p.lines : [];
    const out = [];
    for (let i = 0; i < N; i++) {
      const l = L[i] || L[L.length - 1] || {};
      const o = {};
      o.scene = pick(l.scene, SCENES, S.mode === 'compare' ? 'studio' : 'home');
      if (S.mode === 'compare' && o.scene !== 'endcard') o.scene = 'studio';
      if (S.mode === 'compare' && i === N - 1) o.scene = 'endcard';
      o.camera = pick(l.camera, CAMS, 'wide');
      o.emoji = typeof l.emoji === 'string' ? [...l.emoji].slice(0, 2).join('') : '';
      o.sign = typeof l.sign === 'string' ? l.sign.slice(0, 28) : '';
      o.side = pick(l.side, ['intro', 'left', 'right', 'both', 'none'], 'none');
      o.left_point = typeof l.left_point === 'string' ? l.left_point.slice(0, 40) : '';
      o.right_point = typeof l.right_point === 'string' ? l.right_point.slice(0, 40) : '';
      const acts = Array.isArray(l.actors) ? l.actors : [];
      o.actors = acts
        .filter((a) => a && ids.includes(String(a.id)))
        .slice(0, 3)
        .map((a) => ({
          id: String(a.id),
          pos: pick(a.pos, POSN, 'center'),
          action: pick(a.action, ACTIONS, 'stand'),
          expr: pick(a.expr, EXPRS, 'neutral'),
          speaking: Boolean(a.speaking),
          hold: typeof a.hold === 'string' ? [...a.hold].slice(0, 2).join('') : '',
          facing: pick(a.facing, ['left', 'right', 'auto'], 'auto'),
        }));
      o.focus = ids.includes(l.focus) ? l.focus : o.actors[0]?.id || ids[0];
      out.push(o);
    }
    p.lines = out;
    if (S.mode === 'compare') {
      const cmp = p.compare || {};
      const m = S.scriptMeta || {};
      const side = (x, def, col, emo) => ({
        name: (x && x.name) || def,
        emoji: (x && x.emoji) || emo,
        color: /^#[0-9a-f]{3,6}$/i.test((x && x.color) || '') ? x.color : col,
      });
      p.compare = {
        left: side(cmp.left, m.left || 'প্রথমটি', '#e63946', '🅰️'),
        right: side(cmp.right, m.right || 'দ্বিতীয়টি', '#2a9d8f', '🅱️'),
      };
      if (!p.title) p.title = `${p.compare.left.name} বনাম ${p.compare.right.name}`;
    }
    return p;
  }

  function autoPlan(lines) {
    const N = lines.length;
    if (S.mode === 'compare') {
      const m = S.scriptMeta || {};
      let l = 'প্রথমটি';
      let r = 'দ্বিতীয়টি';
      const tt = (m.title || String($('kxr-topic')?.value || '')).split(/\s+(?:বনাম|vs|VS|ও|আর)\s+/);
      if (tt.length === 2) {
        l = tt[0].trim();
        r = tt[1].trim();
      }
      return {
        mode: 'compare',
        title: `${l} বনাম ${r}`,
        compare: { left: { name: l, emoji: '🔴', color: '#e63946' }, right: { name: r, emoji: '🔵', color: '#2a9d8f' } },
        characters: [{ id: 'p', type: 'young_man', shirt: '#e76f51' }],
        lines: lines.map((t, i) => {
          const side = i < 2 ? 'intro' : i === N - 1 ? 'none' : i % 2 ? 'right' : 'left';
          const pt = cleanWords(t).slice(0, 5).join(' ');
          return {
            scene: i === N - 1 ? 'endcard' : 'studio',
            side,
            left_point: side === 'left' ? pt : '',
            right_point: side === 'right' ? pt : '',
            actors: [{ id: 'p', action: side === 'intro' ? 'talk' : 'point', expr: i === 0 ? 'think' : 'happy' }],
          };
        }),
      };
    }
    return {
      mode: 'story',
      title: '',
      characters: [{ id: 'c1', type: 'young_man' }],
      lines: lines.map((_t, i) => ({
        scene: i === N - 1 ? 'endcard' : 'home',
        camera: i % 3 === 1 ? 'close' : i % 3 === 2 ? 'zoom_in' : 'wide',
        focus: 'c1',
        actors: [{ id: 'c1', pos: 'center', action: i % 2 ? 'talk' : 'stand', expr: ['neutral', 'think', 'happy', 'worried'][i % 4] }],
        emoji: '',
        sign: '',
      })),
    };
  }

  const POS = { far_left: 170, left: 300, center: 540, right: 780, far_right: 910 };

  function buildTimeline(lines, times) {
    const P = S.plan;
    const N = lines.length;
    const T = { lines: [], chars: {} };
    for (const c of P.characters) T.chars[c.id] = makeLook(c);
    for (let i = 0; i < N; i++) {
      const pl = P.lines[i];
      T.lines.push(Object.assign({}, pl, { text: lines[i], start: times[i].s, end: times[i].e, words: wordsFor(lines[i], times[i].s, times[i].e) }));
    }
    for (let i = 0; i < N; i++) {
      const L = T.lines[i];
      L.a = i === 0 ? 0 : Math.max(T.lines[i - 1].end, L.start - 0.15);
      L.b = i === N - 1 ? S.dur + 0.5 : Math.max(L.end, T.lines[i + 1].start - 0.15);
    }
    let present = {};
    let prevScene = null;
    for (let i = 0; i < N; i++) {
      const L = T.lines[i];
      const sc = L.scene;
      const dur = L.b - L.a;
      if (sc !== prevScene) present = {};
      const st = {};
      for (const id in present) {
        const p = present[id];
        const keep = p.action === 'sit' || p.action === 'fall' ? p.action : 'stand';
        st[id] = { id, x0: p.x, x1: p.x, mT0: 0, mT1: 0, mv: null, action: keep, expr: p.expr, speaking: false, hold: '', facing: p.facingPref || 'auto', exit: false };
      }
      for (const a of L.actors || []) {
        const tx = POS[a.pos] || 540;
        const prev = present[a.id];
        const o = { id: a.id, x0: tx, x1: tx, mT0: 0, mT1: 0, mv: null, action: a.action, expr: a.expr, speaking: a.speaking, hold: a.hold, facing: a.facing, exit: false };
        if (a.action === 'walk_in' || a.action === 'run_in') {
          o.x0 = prev ? prev.x : tx < 540 ? -200 : 1280;
          o.mv = a.action === 'run_in' ? 'run' : 'walk';
          o.mT0 = L.a;
          o.mT1 = L.a + Math.min(a.action === 'run_in' ? 1.0 : 1.5, dur * 0.6);
        } else if (a.action === 'walk_out' || a.action === 'run_out') {
          const sx = prev ? prev.x : tx;
          o.x0 = sx;
          o.x1 = sx < 540 ? -220 : 1300;
          o.mv = a.action === 'run_out' ? 'run' : 'walk';
          o.mT0 = L.a + Math.min(0.4, dur * 0.2);
          o.mT1 = o.mT0 + Math.min(a.action === 'run_out' ? 1.1 : 1.6, dur * 0.75);
          o.exit = true;
        } else if (prev && Math.abs(prev.x - tx) > 20 && a.action !== 'fall') {
          o.x0 = prev.x;
          o.mv = 'walk';
          o.mT0 = L.a;
          o.mT1 = L.a + Math.min(1.1, Math.abs(prev.x - tx) / 280, dur * 0.6);
        }
        st[a.id] = o;
      }
      const pair = Object.values(st).filter((o) => o.action === 'handshake' || o.action === 'give');
      if (pair.length >= 2) {
        pair.sort((p, q) => p.x1 - q.x1);
        const lft = pair[0];
        const rgt = pair[pair.length - 1];
        for (const [o, nx] of [
          [lft, 330],
          [rgt, 750],
        ]) {
          if (Math.abs(o.x1 - nx) > 10 && !o.mv) {
            o.x1 = nx;
            o.mv = 'walk';
            o.mT0 = L.a;
            o.mT1 = L.a + Math.min(0.55, dur * 0.35);
          } else {
            o.x1 = nx;
          }
        }
        lft.facing = 'right';
        rgt.facing = 'left';
      }
      const vals = Object.values(st);
      for (const o of vals) {
        if (o.facing === 'left') {
          o.f = -1;
          continue;
        }
        if (o.facing === 'right') {
          o.f = 1;
          continue;
        }
        const others = vals.filter((q) => q !== o && !q.exit);
        if (others.length) {
          const m = others.reduce((s, q) => s + q.x1, 0) / others.length;
          o.f = m >= o.x1 ? 1 : -1;
        } else {
          o.f = o.x1 > 600 ? -1 : 1;
        }
      }
      L.st = st;
      const np = {};
      for (const o of vals) {
        if (!o.exit) np[o.id] = { x: o.x1, expr: o.expr, action: o.action, facingPref: o.facing };
      }
      present = np;
      prevScene = sc;
    }
    if (S.plan.mode === 'compare') {
      const lp = [];
      const rp = [];
      T.lines.forEach((L, i) => {
        if (L.left_point) lp.push({ text: L.left_point, i, t: L.start });
        if (L.right_point) rp.push({ text: L.right_point, i, t: L.start });
        L.lp = lp.slice();
        L.rp = rp.slice();
      });
      T.compare = S.plan.compare;
      T.title = S.plan.title;
    }
    return T;
  }

  // ---------- 2D VECTOR DRAWING PRIMITIVES ----------
  const CC = {};
  function hx(h) {
    if (CC[h]) return CC[h];
    let s = String(h).replace('#', '');
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    return (CC[h] = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]);
  }
  function sh(h, f = 1, a = 1) {
    const c = hx(h);
    return `rgba(${Math.min(255, (c[0] * f) | 0)},${Math.min(255, (c[1] * f) | 0)},${Math.min(255, (c[2] * f) | 0)},${a})`;
  }
  const rad = (d) => (d * Math.PI) / 180;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const smooth = (x) => {
    const v = clamp(x);
    return v * v * (3 - 2 * v);
  };
  const ramp = (t, a, b) => (b > a ? smooth((t - a) / (b - a)) : t >= a ? 1 : 0);
  const lerp = (a, b, k) => a + (b - a) * k;
  const B = () => ctx.beginPath();
  const F = (s) => {
    ctx.fillStyle = s;
    ctx.fill();
  };
  const E = (x, y, rx, ry) => {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), 0, 0, TAU);
  };
  const RR = (x, y, w, h, r) => {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const Ln = (pts, w, s) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = s;
    ctx.stroke();
  };
  const M = (x, y) => ctx.moveTo(x, y);
  const Lt = (x, y) => ctx.lineTo(x, y);
  const Bz = (a, b, c, d, e, f) => ctx.bezierCurveTo(a, b, c, d, e, f);
  const grad = (x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  };
  const FONT = "'Hind Siliguri', sans-serif";
  const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  const txt = (s, x, y, size, color = '#fff', align = 'center', weight = 700, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  const emoji = (e, x, y, size, alpha = 1) => {
    if (!e) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${size}px ${EMOJI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, x, y);
    ctx.restore();
  };
  const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // ---------- CHARACTERS ----------
  const LOOKS = {
    young_man: { skin: '#e2a982', hair: '#1e1716', style: 'short', shirt: '#4a8ae8', pants: '#24324f', shoe: '#4a2f1d', top: 'shirt', tie: '#1c2a55' },
    man: { skin: '#c98c62', hair: '#201814', style: 'short', shirt: '#3aa676', pants: '#3b3b46', shoe: '#222222', top: 'tshirt' },
    old_man: { skin: '#d49a72', hair: '#e9e8e4', style: 'bald', shirt: '#efe4cb', pants: '#f3f1ea', shoe: '#6a4a2d', top: 'panjabi', beard: 1, glasses: 1 },
    woman: { skin: '#e4ad88', hair: '#2b1d18', style: 'long', shirt: '#d9527a', pants: '#f1d7df', shoe: '#5a2b2b', top: 'kameez', dupatta: '#f6c94e' },
    woman_hijab: { skin: '#e6b18d', hair: '#2a1c18', style: 'hijab', hijab: '#2a9d8f', shirt: '#25475a', pants: '#25475a', shoe: '#222222', top: 'kameez' },
    boy: { skin: '#dca57c', hair: '#1a1412', style: 'short', shirt: '#f2a541', pants: '#2d3d5c', shoe: '#333333', top: 'tshirt', scale: 0.74 },
    girl: { skin: '#e6b08a', hair: '#2b1d18', style: 'long', shirt: '#9b5de5', pants: '#f1d7df', shoe: '#5a2b2b', top: 'kameez', scale: 0.74 },
    doctor: { skin: '#d9a07a', hair: '#1e1716', style: 'short', shirt: '#7fb3d5', pants: '#2e3a4f', shoe: '#222222', top: 'shirt', coat: 1, glasses: 1 },
  };
  function makeLook(c) {
    const lk = Object.assign({}, LOOKS[c.type] || LOOKS.young_man);
    if (c.shirt) {
      if (lk.style === 'hijab') lk.hijab = c.shirt;
      else lk.shirt = c.shirt;
    }
    lk.iris = '#3a2312';
    lk.name = c.name || '';
    return lk;
  }
  function P(o) {
    return Object.assign(
      { legs: [[0, 0], [0, 0]], arms: [[-6, 14], [6, 16]], lean: 0, tilt: 0, hipH: 340, look: [0.3, 0], brow: 0, btilt: 0, wide: 0, open: 0, smile: 0.25, happy: 0, blink: 0, sweat: 0, tear: 0 },
      o || {},
    );
  }
  function plerp(a, b, k) {
    const o = {};
    for (const key in a) {
      const va = a[key];
      const vb = b[key];
      if (Array.isArray(va)) {
        o[key] = Array.isArray(va[0]) ? va.map((p, i) => p.map((x, j) => lerp(x, vb[i][j], k))) : va.map((x, i) => lerp(x, vb[i], k));
      } else if (typeof va === 'number') {
        o[key] = lerp(va, vb, k);
      } else {
        o[key] = k < 0.5 ? va : vb;
      }
    }
    return o;
  }
  function gait(ph, run) {
    const A = run ? 38 : 24;
    const K = run ? 75 : 40;
    const legs = [];
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI;
      legs.push([A * Math.sin(p), -K * (0.5 - 0.5 * Math.cos(p + 0.6)) - 4]);
    }
    const arms = [
      [-A * 0.9 * Math.sin(ph), run ? 70 : 22],
      [-A * 0.9 * Math.sin(ph + Math.PI), run ? 70 : 22],
    ];
    return { legs, arms, bob: Math.abs(Math.cos(ph)) * (run ? 12 : 6) };
  }
  function blinkAt(t, seed) {
    const per = 3 + seed * 0.7;
    const ph = (t + seed * 1.37) % per;
    return ph < 0.16 ? Math.sin((Math.PI * ph) / 0.16) : 0;
  }
  const UL = 122;
  const FL = 112;
  const TH = 162;
  const SHN = 165;
  function armPts(shp, a, e) {
    const el = [shp[0] + UL * Math.sin(rad(a)), shp[1] + UL * Math.cos(rad(a))];
    const wr = [el[0] + FL * Math.sin(rad(a + e)), el[1] + FL * Math.cos(rad(a + e))];
    return [el, wr];
  }
  function rotp(p, ang) {
    const c = Math.cos(rad(ang));
    const s = Math.sin(rad(ang));
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  function handWorld(x, ground, s, f, p, which = 1) {
    const shp = which === 0 ? [-48, -236] : [48, -236];
    const [, wr] = armPts(shp, p.arms[which][0], p.arms[which][1]);
    const [lx, ly] = rotp(wr, p.lean);
    return [x + f * s * lx, ground - p.hipH * s + s * ly];
  }
  function drawLeg(lk, hip, a, k, dk) {
    const kn = [hip[0] + TH * Math.sin(rad(a)), hip[1] + TH * Math.cos(rad(a))];
    const b = a + k;
    const an = [kn[0] + SHN * Math.sin(rad(b)), kn[1] + SHN * Math.cos(rad(b))];
    Ln([hip, kn, an], 46, sh(lk.pants, dk));
    const d = [Math.sin(rad(b)), Math.cos(rad(b))];
    const f = [d[1], -d[0]];
    ctx.save();
    ctx.translate(an[0] + f[0] * 16 + d[0] * 8, an[1] + f[1] * 16 + d[1] * 8);
    ctx.rotate(Math.atan2(f[1], f[0]));
    RR(-30, -14, 62, 26, 13);
    F(sh(lk.shoe, dk));
    RR(-30, 6, 62, 7, 3);
    F(sh(lk.shoe, dk * 0.6));
    ctx.restore();
  }
  function drawArm(lk, shp, a, e, dk) {
    const [el, wr] = armPts(shp, a, e);
    const col = lk.coat ? '#f4f7fa' : lk.shirt;
    const sc = sh(col, dk);
    if (lk.top === 'tshirt') {
      const mid = [shp[0] + (el[0] - shp[0]) * 0.55, shp[1] + (el[1] - shp[1]) * 0.55];
      Ln([mid, el, wr], 28, sh(lk.skin, dk));
      Ln([shp, mid], 38, sc);
    } else {
      Ln([shp, el, wr], 34, sc);
      const cu = [el[0] + (wr[0] - el[0]) * 0.86, el[1] + (wr[1] - el[1]) * 0.86];
      Ln([cu, wr], 34, sh(col, dk * 0.86));
    }
    E(wr[0], wr[1], 19, 19);
    F(sh(lk.skin, dk));
  }
  function facePath() {
    B();
    M(-70, -10);
    Bz(-72, -70, -30, -94, 8, -94);
    Bz(50, -94, 76, -62, 73, -10);
    Bz(73, 30, 62, 62, 36, 82);
    Bz(18, 93, -10, 92, -30, 80);
    Bz(-58, 62, -70, 30, -70, -10);
    ctx.closePath();
  }
  function drawHead(lk, p, t) {
    const sk = lk.skin;
    const hc = lk.hair;
    const st = lk.style;
    if (st === 'long') {
      B();
      M(-74, -20);
      Bz(-96, 60, -86, 150, -60, 190);
      Lt(30, 120);
      Bz(70, 60, 80, 0, 70, -20);
      ctx.closePath();
      F(sh(hc));
    }
    if (st === 'hijab') {
      E(0, -6, 92, 108);
      F(sh(lk.hijab));
      B();
      M(-88, 10);
      Bz(-110, 120, -100, 180, -90, 210);
      Lt(96, 210);
      Bz(104, 160, 100, 100, 86, 10);
      ctx.closePath();
      F(sh(lk.hijab));
      B();
      M(-88, 10);
      Bz(-110, 120, -100, 180, -90, 210);
      Lt(-40, 210);
      Bz(-60, 120, -70, 60, -60, 10);
      ctx.closePath();
      F(sh(lk.hijab, 0.85));
    } else {
      E(-66, 8, 14, 21);
      F(sh(sk, 0.95));
      E(-66, 8, 6, 11);
      F(sh(sk, 0.8));
    }
    facePath();
    F(sh(sk));
    ctx.save();
    facePath();
    ctx.clip();
    E(-78, 10, 34, 110);
    F(sh(sk, 0.82, 0.55));
    ctx.restore();
    if (st === 'short' || st === 'long') {
      B();
      M(-71, 16);
      Bz(-88, -52, -52, -114, 10, -110);
      Bz(62, -108, 88, -70, 74, -26);
      Bz(62, -50, 44, -58, 24, -50);
      Bz(10, -64, -10, -62, -28, -50);
      Bz(-46, -40, -54, -18, -56, 16);
      ctx.closePath();
      F(sh(hc));
      B();
      M(-20, -98);
      Bz(10, -106, 40, -100, 56, -84);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,.14)';
      ctx.stroke();
    }
    if (st === 'bald') {
      B();
      M(-72, 24);
      Bz(-82, -20, -72, -62, -44, -74);
      Bz(-54, -40, -56, -6, -52, 28);
      ctx.closePath();
      F(sh(hc));
      B();
      M(52, -56);
      Bz(66, -50, 74, -36, 74, -18);
      Bz(66, -30, 58, -40, 50, -44);
      ctx.closePath();
      F(sh(hc));
      E(10, -74, 30, 9);
      F(sh(sk, 1.15, 0.45));
    }
    if (st === 'hijab') {
      B();
      M(-72, 4);
      Bz(-72, -76, -26, -104, 10, -102);
      Bz(56, -102, 80, -64, 74, -4);
      Bz(60, -48, 34, -60, 6, -60);
      Bz(-30, -60, -58, -42, -72, 4);
      ctx.closePath();
      F(sh(lk.hijab));
      B();
      M(-72, 4);
      Bz(-80, 60, -40, 100, 6, 104);
      Bz(50, 104, 80, 70, 76, 0);
      Bz(80, 60, 50, 120, 6, 122);
      Bz(-50, 122, -86, 70, -72, 4);
      ctx.closePath();
      F(sh(lk.hijab));
    }
    if (lk.faceless) return;
    const bc = st === 'bald' ? '#dcdad4' : st === 'hijab' ? '#2a1c18' : sh(hc, 0.85);
    const by = -32 - p.brow * 9;
    const bt = p.btilt * 7;
    Ln([[-30, by + 3], [-6, by - bt]], 6.5, bc);
    Ln([[22, by - bt], [50, by + 3]], 7, bc);
    const bl = Math.max(0, p.blink);
    for (const [ex, ey, rx0, ry0] of [
      [-16, -4, 10, 13],
      [35, -4, 12, 14.5],
    ]) {
      const sc = 1 + 0.22 * p.wide;
      const rx = rx0 * sc;
      const ry = ry0 * sc;
      if (p.happy > 0.5) {
        B();
        M(ex - rx, ey + 3);
        Bz(ex - rx * 0.5, ey - ry, ex + rx * 0.5, ey - ry, ex + rx, ey + 3);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#2a1a14';
        ctx.stroke();
        continue;
      }
      const ryb = ry * (1 - bl);
      if (ryb < 2.5) {
        Ln([[ex - rx, ey], [ex + rx, ey]], 4, '#2a1a14');
        continue;
      }
      E(ex, ey, rx, ryb);
      F('#fff');
      ctx.save();
      E(ex, ey, rx, ryb);
      ctx.clip();
      const ix = ex + p.look[0] * rx * 0.45;
      const iy = ey + p.look[1] * ry * 0.4;
      E(ix, iy, rx * 0.72, rx * 0.72);
      F(lk.iris);
      E(ix, iy, rx * 0.38, rx * 0.38);
      F('#0d0806');
      E(ix - rx * 0.25, iy - rx * 0.3, rx * 0.2, rx * 0.2);
      F('#fff');
      ctx.restore();
      B();
      ctx.ellipse(ex, ey, rx, ryb, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1e120d';
      ctx.stroke();
    }
    B();
    M(44, 0);
    Bz(52, 14, 58, 24, 47, 29);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = sh(sk, 0.72);
    ctx.stroke();
    E(54, 20, 7, 6);
    F(sh(sk, 1.08, 0.5));
    E(52, 30, 11, 6);
    F('rgba(232,120,106,.22)');
    E(-36, 30, 9, 6);
    F('rgba(232,120,106,.16)');
    if (lk.beard) {
      B();
      M(-60, 26);
      Bz(-52, 92, -12, 118, 18, 114);
      Bz(52, 110, 74, 74, 72, 18);
      Bz(64, 54, 52, 66, 32, 70);
      Bz(12, 74, -24, 66, -60, 26);
      ctx.closePath();
      F(sh(hc));
    }
    const mx = 30;
    const my = 52;
    const op = p.open;
    const sm = p.smile;
    if (op > 0.06) {
      const w = 15 + op * 3 + Math.max(sm, 0) * 4;
      const h = 4 + op * 17;
      const mp = () => {
        B();
        M(mx - w, my - 2);
        Bz(mx - w * 0.6, my - 4 - sm * 3, mx + w * 0.6, my - 4 - sm * 3, mx + w, my - 2);
        Bz(mx + w * 0.7, my + h * 1.1 + sm * 2, mx - w * 0.7, my + h * 1.1 + sm * 2, mx - w, my - 2);
        ctx.closePath();
      };
      mp();
      F('#5c1c1c');
      ctx.save();
      mp();
      ctx.clip();
      E(mx, my + h * 0.9, w * 0.6, h * 0.45);
      F('#e07a7a');
      if (sm > 0.3) {
        RR(mx - w, my - 6, 2 * w, 7, 2);
        F('#fff');
      }
      ctx.restore();
    } else {
      B();
      M(mx - 15, my - sm * 2);
      Bz(mx - 6, my + sm * 12, mx + 8, my + sm * 12, mx + 16, my - sm * 3);
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7a2e2a';
      ctx.stroke();
    }
    if (lk.beard) {
      B();
      M(mx - 22, my - 6);
      Bz(mx - 10, my - 18, mx + 6, my - 16, mx + 4, my - 10);
      Bz(mx + 10, my - 18, mx + 26, my - 18, mx + 30, my - 4);
      Bz(mx + 14, my - 8, mx + 4, my - 4, mx + 4, my - 4);
      Bz(mx - 4, my - 6, mx - 14, my - 8, mx - 22, my - 6);
      ctx.closePath();
      F(sh(hc));
    }
    if (lk.glasses) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#3b2a1c';
      E(-16, -4, 19, 17);
      ctx.stroke();
      E(35, -4, 21, 18);
      ctx.stroke();
      Ln([[3, -6], [14, -6]], 4, '#3b2a1c');
      Ln([[-35, -6], [-64, -2]], 4, '#3b2a1c');
    }
    if (p.sweat > 0.05) {
      for (const [sx, sy, sz] of [
        [-60, -40, 1],
        [70, -60, 0.8],
      ]) {
        const dy = (t * 40 + sx + 200) % 30;
        ctx.save();
        ctx.translate(sx, sy + dy);
        ctx.scale(sz, sz);
        B();
        M(0, -14);
        Bz(8, -2, 9, 4, 0, 8);
        Bz(-9, 4, -8, -2, 0, -14);
        ctx.closePath();
        F(`rgba(143,211,244,${p.sweat})`);
        ctx.restore();
      }
    }
    if (p.tear > 0.05) {
      const dy = (t * 60) % 50;
      E(40, 12 + dy, 5, 8);
      F(`rgba(120,200,250,${p.tear})`);
      E(-14, 12 + ((dy + 25) % 50), 4, 7);
      F(`rgba(120,200,250,${p.tear * 0.8})`);
    }
  }
  function drawTorso(lk) {
    const c = lk.shirt;
    if (lk.top === 'panjabi' || lk.top === 'kameez') {
      B();
      M(-58, -246);
      Bz(-70, -150, -64, 0, -74, 150);
      Lt(74, 150);
      Bz(64, 0, 70, -150, 58, -246);
      ctx.closePath();
      F(sh(c));
      B();
      M(-58, -246);
      Bz(-70, -150, -64, 0, -74, 150);
      Lt(-40, 150);
      Bz(-40, 0, -40, -150, -30, -246);
      ctx.closePath();
      F(sh(c, 0.9));
      if (lk.top === 'panjabi') {
        Ln([[8, -258], [8, -170]], 4, sh(c, 0.78));
        for (const yy of [-225, -200, -178]) {
          E(8, yy, 3.5, 3.5);
          F('#b08d57');
        }
      } else if (lk.dupatta) {
        B();
        M(-62, -240);
        Bz(0, -150, 40, -150, 70, -246);
        Lt(76, -200);
        Bz(40, -110, -20, -110, -66, -180);
        ctx.closePath();
        F(sh(lk.dupatta));
      }
      return;
    }
    B();
    M(-46, 14);
    Bz(-50, -80, -52, -170, -60, -228);
    Bz(-58, -250, -40, -256, -20, -258);
    Lt(20, -258);
    Bz(40, -256, 58, -250, 60, -228);
    Bz(52, -170, 50, -80, 46, 14);
    ctx.closePath();
    F(sh(c));
    B();
    M(-46, 14);
    Bz(-50, -80, -52, -170, -60, -228);
    Lt(-36, -228);
    Bz(-30, -150, -30, -60, -28, 14);
    ctx.closePath();
    F(sh(c, 0.88));
    if (lk.top === 'shirt') {
      Ln([[6, -250], [6, 10]], 3, sh(c, 0.8));
      for (const xx of [-1, 1]) {
        B();
        M(6, -246);
        Lt(6 + xx * 30, -262);
        Lt(6 + xx * 24, -228);
        ctx.closePath();
        F(sh(c, 1.12));
      }
      if (lk.tie) {
        B();
        M(0, -244);
        Lt(12, -244);
        Lt(16, -60);
        Lt(6, -44);
        Lt(-4, -60);
        ctx.closePath();
        F(sh(lk.tie));
        for (const yy of [-200, -160, -120, -80]) Ln([[-2, yy], [14, yy - 10]], 3, '#3e5aa8');
        RR(-1, -250, 14, 14, 4);
        F(sh(lk.tie, 0.8));
      }
      RR(-48, -4, 96, 18, 5);
      F('#2b1d14');
      RR(0, -2, 16, 14, 3);
      F('#c8a24a');
    } else {
      B();
      M(-22, -256);
      Bz(-6, -236, 20, -236, 34, -256);
      ctx.lineWidth = 5;
      ctx.strokeStyle = sh(c, 0.8);
      ctx.stroke();
    }
    if (lk.coat) {
      for (const sd of [-1, 1]) {
        B();
        M(sd * 14, -258);
        Lt(sd * 62, -246);
        Bz(sd * 58, -150, sd * 60, 0, sd * 70, 130);
        Lt(sd * 22, 130);
        Lt(sd * 20, -140);
        ctx.closePath();
        F(sd < 0 ? '#e3e8ee' : '#f4f7fa');
      }
      B();
      M(-30, -200);
      Bz(-40, -120, 30, -120, 22, -180);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#444';
      ctx.stroke();
      E(22, -176, 8, 8);
      F('#888');
    }
  }
  function drawPerson(lk, p, x, ground, s, f, t, opts = {}) {
    s *= lk.scale || 1;
    if (opts.shadow !== false) {
      E(x, ground, 95 * s, 16 * s);
      F('rgba(0,0,0,.16)');
    }
    ctx.save();
    ctx.translate(x, ground - p.hipH * s);
    ctx.scale(s * f, s);
    ctx.save();
    ctx.rotate(rad(p.lean));
    if (opts.bag) {
      RR(-96, -70, 72, 84, 12);
      F('#7a4a2b');
      RR(-96, -70, 72, 34, 12);
      F('#5f3820');
    }
    drawArm(lk, [-48, -236], p.arms[0][0], p.arms[0][1], 0.82);
    ctx.restore();
    drawLeg(lk, [-16, 0], p.legs[0][0], p.legs[0][1], 0.82);
    drawLeg(lk, [16, 0], p.legs[1][0], p.legs[1][1], 1);
    ctx.save();
    ctx.rotate(rad(p.lean));
    RR(-16, -290, 36, 50, 10);
    F(sh(lk.skin, 0.86));
    drawTorso(lk);
    ctx.save();
    ctx.translate(2, -268);
    ctx.rotate(rad(p.tilt));
    ctx.translate(6, -88);
    drawHead(lk, p, t);
    ctx.restore();
    drawArm(lk, [48, -236], p.arms[1][0], p.arms[1][1], 1);
    ctx.restore();
    ctx.restore();
    if (opts.hold) {
      const [hx_, hy_] = handWorld(x, ground, s, f, p, 1);
      emoji(opts.hold, hx_ + f * 10 * s, hy_ - 30 * s, 90 * s);
    }
    if (opts.phone) {
      const [hx_, hy_] = handWorld(x, ground, s, f, p, 1);
      RR(hx_ - 14 * s * 1.4, hy_ - 55 * s, 28 * s * 1.4, 48 * s * 1.4, 6);
      F('#222');
      RR(hx_ - 10 * s * 1.4, hy_ - 50 * s, 20 * s * 1.4, 38 * s * 1.4, 3);
      F('#6fd3ff');
    }
  }

  function exprPose(ex) {
    switch (ex) {
      case 'happy': return { smile: 0.8, brow: 0.3 };
      case 'laugh': return { smile: 1, happy: 1, open: 0.45, brow: 0.5 };
      case 'shock': return { brow: 1.1, wide: 1.1, open: 0.55, smile: -0.2 };
      case 'sad': return { brow: 0.4, btilt: 1, smile: -0.6, look: [0.2, 0.6], tilt: 7 };
      case 'worried': return { brow: 0.5, btilt: 0.9, smile: -0.35 };
      case 'angry': return { brow: -0.5, btilt: -1.1, smile: -0.5 };
      case 'think': return { brow: 0.3, btilt: -0.3, look: [0.6, -0.8], smile: 0, tilt: -4 };
      case 'determined': return { brow: -0.3, btilt: -0.6, smile: 0.1 };
      case 'pain': return { brow: 0.4, btilt: 1, smile: -0.6, open: 0.18 };
      default: return { smile: 0.3 };
    }
  }
  function actionPose(act, _lt, t) {
    switch (act) {
      case 'talk': {
        const g = Math.sin(t * 4.2);
        return { arms: [[-6, 18], [30 + 14 * g, 60 + 22 * g]] };
      }
      case 'point': return { arms: [[-6, 14], [100, -10]], lean: 3 };
      case 'wave': return { arms: [[-6, 14], [160, -20 + 35 * Math.sin(t * 9)]] };
      case 'think': return { arms: [[-10, 60], [35, 138]], look: [0.6, -0.8], tilt: -5 };
      case 'shock': return { arms: [[-25, 32], [25, 32]], lean: -3 };
      case 'sit': return { hipH: 185, legs: [[88, -88], [84, -82]], arms: [[20, 60], [35, 70]] };
      case 'fall': return { hipH: 24, lean: -14, legs: [[85, 5], [128, -96]], arms: [[-35, 10], [60, 70]], tilt: 6 };
      case 'handshake': {
        const sh_ = t > 0 ? Math.sin(t * 16) * 4 : 0;
        return { arms: [[-6, 14], [86 + sh_, 2]], lean: 5 };
      }
      case 'give': return { arms: [[-6, 14], [72, 8]], lean: 4 };
      case 'phone': return { arms: [[-6, 14], [40, 112]], look: [0.7, 0.9], tilt: 10 };
      case 'jump': {
        const j = Math.abs(Math.sin(t * 6));
        return { hipH: 340 + 60 * j, arms: [[-150, 10], [150, -10]], legs: [[-10, -30 * j], [10, -30 * j]] };
      }
      case 'cry': return { arms: [[-6, 14], [150, -128]], tilt: 10, look: [0.3, 0.8] };
      default: return {};
    }
  }
  function envAt(t) {
    if (!S.env) return 0;
    const i = Math.round(t * FPS);
    return S.env[Math.max(0, Math.min(S.env.length - 1, i))] || 0;
  }
  function computeActor(L, o, t, seed) {
    const lt = t - L.a;
    const p = P(Object.assign({}, exprPose(o.expr), actionPose(o.action, lt, t)));
    if (o.expr === 'sad' || o.action === 'cry') p.tear = o.action === 'cry' ? 1 : 0;
    if (o.expr === 'worried' || o.expr === 'pain') p.sweat = 0.6;
    if (o.expr === 'think' && o.action !== 'think') p.look = [0.6, -0.8];
    p.blink = blinkAt(t, seed);
    let x = o.x1;
    let f = o.f;
    if (o.mv && t < o.mT1) {
      const k = clamp((t - o.mT0) / (o.mT1 - o.mT0));
      x = lerp(o.x0, o.x1, o.mv === 'run' ? 1 - (1 - k) * (1 - k) : smooth(k));
      if (t >= o.mT0) {
        const g = gait(t * (o.mv === 'run' ? 15 : 10), o.mv === 'run');
        p.legs = g.legs;
        p.arms = g.arms;
        p.hipH = 340 + g.bob;
        p.lean = o.mv === 'run' ? 12 : 4;
        f = o.x1 > o.x0 ? 1 : -1;
      } else {
        x = o.x0;
      }
    }
    if (o.speaking && t >= L.start - 0.05 && t <= L.end + 0.05) {
      const v = envAt(t);
      if (v > 0.04) p.open = Math.max(p.open * 0.3, v * 0.9);
    }
    return { p, x, f };
  }

  // ---------- 10 VECTOR BACKGROUNDS ----------
  function sky(top, bot) {
    ctx.fillStyle = grad(0, -600, 0, 1100, [[0, top], [1, bot]]);
    ctx.fillRect(-700, -700, 2500, 1900);
  }
  function clouds(t) {
    for (const [cx, cy, s] of [
      [180, 300, 1],
      [820, 220, 0.8],
      [1300, 340, 1.1],
      [-200, 260, 0.9],
    ]) {
      const ox = (t * 6) % 400;
      for (const [dx, dy, r] of [
        [0, 0, 50],
        [50, -20, 60],
        [110, 0, 48],
      ]) {
        E(cx + dx * s + ox, cy + dy * s, r * s, r * s * 0.7);
        F('rgba(255,255,255,.85)');
      }
    }
  }
  function floor(y, top, bot, lines) {
    ctx.fillStyle = grad(0, y, 0, 1920, [[0, top], [1, bot]]);
    ctx.fillRect(-700, y, 2500, 1400);
    if (lines) {
      for (let i = -6; i < 20; i++) Ln([[i * 130, y], [i * 170 - 260, 1960]], 2, lines);
    }
  }
  function windowBox(x, y, w, h) {
    RR(x - 14, y - 14, w + 28, h + 28, 10);
    F('#fffaf0');
    ctx.fillStyle = grad(0, y, 0, y + h, [[0, '#7cc6f2'], [1, '#d9f1ff']]);
    ctx.fillRect(x, y, w, h);
    E(x + w * 0.75, y + h * 0.22, 32, 32);
    F('#ffd56b');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(x + w / 2 - 4, y, 8, h);
    ctx.fillRect(x, y + h / 2 - 4, w, 8);
  }
  function plant(x, y, s = 1) {
    RR(x - 45 * s, y - 90 * s, 90 * s, 90 * s, 12);
    F('#d9783f');
    for (const a of [-50, -25, 0, 25, 50]) {
      ctx.save();
      ctx.translate(x, y - 85 * s);
      ctx.rotate(rad(a));
      E(0, -60 * s, 18 * s, 60 * s);
      F('#3f9b5a');
      ctx.restore();
    }
  }
  function tree(x, y, s = 1) {
    RR(x - 12 * s, y - 150 * s, 24 * s, 150 * s, 8);
    F('#6b4a2d');
    for (const [dx, dy, r] of [
      [0, -200, 80],
      [-55, -150, 62],
      [55, -150, 62],
      [0, -140, 60],
    ]) {
      E(x + dx * s, y + dy * s, r * s, r * s);
      F('#4caf6a');
    }
    E(x - 25 * s, y - 230 * s, 32 * s, 28 * s);
    F('rgba(140,220,160,.6)');
  }
  function clockFace(x, y, r, hh, mm, ss) {
    E(x, y, r, r);
    F('#2c3e50');
    E(x, y, r * 0.88, r * 0.88);
    F('#fff');
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const L = i % 3 === 0 ? 0.14 : 0.07;
      Ln(
        [
          [x + Math.sin(a) * r * 0.78, y - Math.cos(a) * r * 0.78],
          [x + Math.sin(a) * r * (0.78 - L), y - Math.cos(a) * r * (0.78 - L)],
        ],
        i % 3 === 0 ? 6 : 3,
        '#2c3e50',
      );
    }
    const ha = ((hh % 12) + mm / 60) * (Math.PI / 6);
    const ma = (mm * Math.PI) / 30;
    const sa = (ss * Math.PI) / 30;
    Ln([[x, y], [x + Math.sin(ha) * r * 0.45, y - Math.cos(ha) * r * 0.45]], 10, '#2c3e50');
    Ln([[x, y], [x + Math.sin(ma) * r * 0.66, y - Math.cos(ma) * r * 0.66]], 7, '#2c3e50');
    Ln([[x, y], [x + Math.sin(sa) * r * 0.7, y - Math.cos(sa) * r * 0.7]], 3, '#e74c3c');
    E(x, y, 8, 8);
    F('#e74c3c');
  }

  const BG = {
    bedroom(t) {
      ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#f6e7cf'], [1, '#ecd3b0']]);
      ctx.fillRect(-700, -700, 2500, 1960);
      for (let i = -6; i < 16; i++) {
        ctx.fillStyle = 'rgba(227,201,162,.5)';
        ctx.fillRect(i * 120, 0, 2, 1060);
      }
      ctx.fillStyle = '#e0c49c';
      ctx.fillRect(-700, 1060, 2500, 200);
      floor(1260, '#b9814f', '#8c5a33', 'rgba(122,75,42,.35)');
      windowBox(80, 560, 280, 330);
      for (const x0 of [40, 330]) {
        B();
        M(x0, 540);
        Lt(x0 + 70, 540);
        Bz(x0 + 55, 700, x0 + 65, 860, x0 + 45, 950);
        Lt(x0, 950);
        ctx.closePath();
        F('#d96c4f');
      }
      RR(-80, 1010, 380, 220, 18);
      F('#6b4a2d');
      RR(-80, 1090, 440, 130, 20);
      F('#f2f2f2');
      RR(-80, 1120, 440, 110, 20);
      F('#5d7fc4');
      RR(-40, 1060, 150, 60, 26);
      F('#fff');
      clockFace(540, 420, 100, 8, (t * 2) % 60, Math.floor(t) % 60);
      RR(830, 620, 230, 640, 6);
      F('#5a3a22');
      ctx.fillStyle = '#8a5a35';
      ctx.fillRect(845, 635, 200, 625);
      E(1020, 960, 11, 11);
      F('#e8c25a');
      plant(745, 1260);
    },
    street(t) {
      sky('#5fb3ec', '#d7efff');
      clouds(t);
      for (let i = 0; i < 14; i++) {
        const bx = -500 + i * 170;
        const bw = 120 + hash(i) * 100;
        const bh = 260 + hash(i + 9) * 300;
        const cols = ['#9fb4c9', '#b7c6d6', '#8ea5bd', '#c4cfdb', '#a8b9cc'];
        const c = cols[i % 5];
        ctx.fillStyle = c;
        ctx.fillRect(bx, 1000 - bh, bw, bh);
        ctx.fillStyle = sh(c, 0.88);
        ctx.fillRect(bx + bw - 18, 1000 - bh, 18, bh);
        ctx.fillStyle = 'rgba(234,244,255,.75)';
        for (let wy = 1000 - bh + 30; wy < 960; wy += 52)
          for (let wx = bx + 18; wx < bx + bw - 40; wx += 40) ctx.fillRect(wx, wy, 22, 30);
      }
      for (const tx of [-150, 250, 1100, 1500]) tree(tx, 1010, 0.9);
      ctx.fillStyle = grad(0, 1000, 0, 1300, [[0, '#d9cbb5'], [1, '#c9b89e']]);
      ctx.fillRect(-700, 1000, 2500, 300);
      ctx.fillStyle = '#9b9b9b';
      ctx.fillRect(-700, 1300, 2500, 26);
      ctx.fillStyle = grad(0, 1326, 0, 1920, [[0, '#5a5f66'], [1, '#43474d']]);
      ctx.fillRect(-700, 1326, 2500, 700);
      ctx.fillStyle = 'rgba(241,241,241,.8)';
      for (let i = -6; i < 20; i++) ctx.fillRect(i * 200, 1640, 110, 14);
      RR(1010, 560, 16, 450, 6);
      F('#3b4048');
      RR(930, 538, 60, 18, 8);
      F('#3b4048');
      B();
      M(1018, 570);
      Bz(1018, 520, 980, 520, 960, 540);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#3b4048';
      ctx.stroke();
    },
    office(t) {
      ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#dfe9ef'], [1, '#c9d8e1']]);
      ctx.fillRect(-700, -700, 2500, 1960);
      ctx.fillStyle = '#3f6f84';
      ctx.fillRect(-700, 890, 2500, 370);
      ctx.fillStyle = '#2f566a';
      ctx.fillRect(-700, 890, 2500, 12);
      floor(1260, '#d8d2c6', '#b9b1a2', 'rgba(165,156,140,.6)');
      RR(60, 560, 260, 700, 6);
      F('#2d3e48');
      ctx.fillStyle = '#7a5236';
      ctx.fillRect(76, 576, 228, 684);
      E(280, 930, 12, 12);
      F('#e8c25a');
      RR(560, 560, 440, 110, 14);
      F('#1f3b4d');
      RR(590, 590, 60, 50, 10);
      F('#ffd54a');
      RR(670, 600, 300, 12, 6);
      F('rgba(255,255,255,.7)');
      RR(670, 622, 200, 10, 5);
      F('rgba(255,255,255,.4)');
      clockFace(780, 330, 80, 9, (t * 2) % 60, Math.floor(t) % 60);
      plant(440, 1260, 0.9);
    },
    boss_room() {
      ctx.fillStyle = grad(0, 0, 0, 1280, [[0, '#2f4858'], [1, '#3e5c6e']]);
      ctx.fillRect(-700, -700, 2500, 1980);
      ctx.fillStyle = 'rgba(41,64,80,.6)';
      for (let i = -6; i < 16; i++) ctx.fillRect(i * 110, 0, 3, 1280);
      floor(1260, '#6b4a35', '#4b3122');
      RR(80, 420, 240, 380, 8);
      F('#1e2f3a');
      ctx.fillStyle = grad(0, 435, 0, 785, [[0, '#8ec9ef'], [1, '#e2f4ff']]);
      ctx.fillRect(95, 435, 210, 350);
      RR(740, 380, 260, 420, 8);
      F('#5a3b26');
      const cols = ['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#f4a261', '#8ab17d'];
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = '#3e2817';
        ctx.fillRect(755, 515 + r * 135, 230, 10);
        for (let b = 0; b < 7; b++) {
          ctx.fillStyle = cols[(b + r) % 6];
          ctx.fillRect(760 + b * 32, 430 + r * 135 + (b % 3) * 8, 26, 85 - (b % 3) * 8);
        }
      }
      RR(480, 470, 200, 150, 6);
      F('#d4af37');
      RR(492, 482, 176, 126, 4);
      F('#a8d5ba');
    },
    classroom(t) {
      ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#fdf1d6'], [1, '#f3e0b8']]);
      ctx.fillRect(-700, -700, 2500, 1960);
      RR(120, 380, 840, 420, 14);
      F('#6b4a2d');
      RR(140, 400, 800, 380, 8);
      F('#2f5d4a');
      txt('ক খ গ   ১ ২ ৩', 540, 520, 70, 'rgba(255,255,255,.85)');
      Ln([[220, 640], [560, 640]], 6, 'rgba(255,255,255,.6)');
      Ln([[220, 700], [440, 700]], 6, 'rgba(255,255,255,.5)');
      floor(1260, '#c79a6b', '#9c6f45', 'rgba(110,70,40,.3)');
      clockFace(980, 300, 60, 10, (t * 2) % 60, Math.floor(t) % 60);
    },
    park(t) {
      sky('#6cc0f0', '#e0f4ff');
      clouds(t);
      for (let i = 0; i < 8; i++) {
        E(-300 + i * 260, 1020, 220, 120);
        F(i % 2 ? '#7cc47f' : '#6ab86d');
      }
      tree(-60, 1080, 1.1);
      tree(960, 1060, 1.2);
      tree(1300, 1070, 1);
      ctx.fillStyle = grad(0, 1000, 0, 1920, [[0, '#84c96e'], [1, '#4f9a49']]);
      ctx.fillRect(-700, 1040, 2500, 900);
      ctx.fillStyle = '#d9c59a';
      B();
      M(300, 1920);
      Bz(420, 1500, 560, 1300, 640, 1050);
      Lt(720, 1050);
      Bz(700, 1300, 760, 1500, 820, 1920);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 20; i++) {
        E(hash(i) * 1400 - 200, 1150 + hash(i + 3) * 700, 6, 6);
        F(['#ff6b6b', '#ffd54a', '#fff'][i % 3]);
      }
    },
    village() {
      sky('#f7c873', '#fde8c2');
      E(820, 520, 90, 90);
      F('rgba(255,170,60,.9)');
      for (let i = 0; i < 6; i++) {
        E(-200 + i * 300, 980, 260, 90);
        F('#8bbf6a');
      }
      ctx.fillStyle = '#7fb2d9';
      ctx.fillRect(-700, 1000, 2500, 70);
      ctx.fillStyle = grad(0, 1070, 0, 1920, [[0, '#9ccc65'], [1, '#689f38']]);
      ctx.fillRect(-700, 1070, 2500, 900);
      RR(60, 830, 300, 240, 6);
      F('#c8955a');
      B();
      M(30, 850);
      Lt(210, 700);
      Lt(390, 850);
      ctx.closePath();
      F('#8d6e3f');
      RR(170, 930, 80, 140, 4);
      F('#5d4025');
      for (const px of [520, 1000]) {
        Ln([[px, 1080], [px + 20, 720]], 16, '#8a6a3d');
        for (let k = 0; k < 6; k++) {
          ctx.save();
          ctx.translate(px + 20, 720);
          ctx.rotate(rad(k * 60 + 10));
          E(0, -60, 16, 70);
          F('#3f8f4a');
          ctx.restore();
        }
      }
    },
    home() {
      ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#e8eef3'], [1, '#d5e0e8']]);
      ctx.fillRect(-700, -700, 2500, 1960);
      floor(1260, '#c9a27a', '#9d7650', 'rgba(120,80,50,.3)');
      windowBox(640, 520, 300, 330);
      RR(620, 500, 340, 16, 8);
      F('#6b4a2d');
      RR(60, 560, 220, 160, 8);
      F('#e9c46a');
      RR(72, 572, 196, 136, 4);
      F('#8ab17d');
      RR(-40, 1000, 520, 200, 30);
      F('#3d5a80');
      RR(-40, 950, 520, 90, 30);
      F('#4f6d94');
      RR(-40, 1180, 30, 80, 6);
      F('#2c3e55');
      RR(450, 1180, 30, 80, 6);
      F('#2c3e55');
      RR(820, 1150, 180, 110, 10);
      F('#8d6748');
      plant(910, 1150, 0.7);
    },
    hospital() {
      ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#f2f7fa'], [1, '#dde9ef']]);
      ctx.fillRect(-700, -700, 2500, 1960);
      ctx.fillStyle = '#bfe3e0';
      ctx.fillRect(-700, 900, 2500, 360);
      floor(1260, '#e7eef2', '#c3d1d8', 'rgba(150,170,180,.4)');
      RR(470, 400, 140, 140, 20);
      F('#e63946');
      ctx.fillStyle = '#fff';
      ctx.fillRect(522, 425, 36, 90);
      ctx.fillRect(495, 452, 90, 36);
      RR(700, 950, 360, 150, 16);
      F('#fff');
      RR(700, 1100, 360, 30, 8);
      F('#9fb3c8');
      RR(720, 900, 110, 70, 20);
      F('#f4f7fa');
      RR(1040, 1100, 16, 160, 4);
      F('#9fb3c8');
      Ln([[140, 1260], [140, 820]], 8, '#9fb3c8');
      RR(110, 800, 60, 80, 12);
      F('rgba(140,200,240,.8)');
    },
    studio() {
      ctx.fillStyle = grad(0, 0, 0, 1920, [[0, '#121a2b'], [1, '#1e2b45']]);
      ctx.fillRect(-700, -700, 2500, 3300);
    },
  };

  function sittingProp(sceneName, x) {
    if (['office', 'boss_room', 'classroom', 'hospital'].includes(sceneName)) {
      RR(x - 120, 900, 240, 300, 40);
      F('#1c1c1c');
    } else {
      RR(x - 160, 1050, 320, 26, 8);
      F('#a0623a');
      RR(x - 170, 1110, 340, 30, 8);
      F('#b8743f');
      RR(x - 150, 1110, 16, 150, 4);
      F('#3b4048');
      RR(x + 134, 1110, 16, 150, 4);
      F('#3b4048');
    }
  }
  function deskFront(x) {
    RR(x - 230, 1030, 460, 240, 10);
    F('#6e4127');
    RR(x - 250, 1010, 500, 32, 8);
    F('#8a5634');
  }

  // ---------- FRAME RENDERING ----------
  function lineIndexAt(t) {
    const L = S.T.lines;
    for (let i = L.length - 1; i >= 0; i--) if (t >= L[i].a) return i;
    return 0;
  }
  function camFor(L, t) {
    const lt = t - L.a;
    const dur = Math.max(0.5, L.b - L.a);
    let c = [540, 960, 1];
    const o = L.st && L.st[L.focus];
    let fx = 540;
    let hy = 760;
    if (o) {
      const r = computeActor(L, o, t, 1);
      const lk = S.T.chars[o.id];
      const s = 0.72 * (lk.scale || 1);
      fx = r.x + r.f * 12 * s;
      hy = GROUND - (r.p.hipH + 360) * s;
    }
    if (L.camera === 'medium') c = [clamp(fx, 420, 660), 900, 1.3];
    else if (L.camera === 'close') c = [clamp(fx, 300, 780), hy + 80, 1.95];
    else if (L.camera === 'zoom_in') {
      const k = smooth(lt / dur);
      c = [lerp(540, clamp(fx, 380, 700), k), lerp(960, hy + 180, k), lerp(1, 1.55, k)];
    }
    c[2] *= 1 + 0.012 * Math.sin(t * 0.7);
    return c;
  }

  function renderStoryLine(i, t) {
    const T = S.T;
    const L = T.lines[i];
    const prev = T.lines[i - 1];
    const sameScene = prev && prev.scene === L.scene;
    let c = camFor(L, t);
    if (sameScene && prev.camera !== 'zoom_in') {
      const k = ramp(t, L.a, L.a + 0.6);
      const pc = camFor(prev, t);
      c = [lerp(pc[0], c[0], k), lerp(pc[1], c[1], k), lerp(pc[2], c[2], k)];
    }
    if (sameScene && prev.camera === 'zoom_in') {
      const k = ramp(t, L.a, L.a + 0.7);
      const pc = camFor(prev, L.a - 0.001);
      c = [lerp(pc[0], c[0], k), lerp(pc[1], c[1], k), lerp(pc[2], c[2], k)];
    }
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(c[2], c[2]);
    ctx.translate(-c[0], -c[1]);
    (BG[L.scene] || BG.home)(t);
    const actors = Object.values(L.st).sort((a, b) => Number(a.action === 'fall') - Number(b.action === 'fall'));
    const drawn = [];
    for (const o of actors) {
      const lk = S.T.chars[o.id];
      if (!lk) continue;
      const r = computeActor(L, o, t, o.id.length + ([...o.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 5));
      const po = prev && sameScene && prev.st[o.id];
      if (po && !o.mv) {
        const k = ramp(t, L.a, L.a + 0.35);
        if (k < 1) {
          const rp = computeActor(prev, po, t, 1);
          r.p = plerp(rp.p, r.p, k);
        }
      }
      if (o.action === 'sit') sittingProp(L.scene, r.x);
      drawn.push([o, r, lk]);
    }
    for (const [o, r, lk] of drawn) {
      const p = r.p;
      if (o.action === 'sit' && ['office', 'boss_room', 'classroom', 'hospital'].includes(L.scene)) p.hipH = 330;
      drawPerson(lk, p, r.x, GROUND, 0.72, r.f, t, { hold: o.hold, phone: o.action === 'phone', shadow: o.action !== 'sit' });
      if (o.action === 'sit' && ['office', 'boss_room', 'classroom'].includes(L.scene)) deskFront(r.x + r.f * -10);
    }
    ctx.restore();

    const a = ramp(t, L.a + 0.05, L.a + 0.3) * (1 - ramp(t, L.b - 0.2, L.b));
    if (L.emoji && a > 0) {
      const pop = 0.6 + 0.4 * Math.min(1, (t - L.a - 0.05) / 0.25) + 0.08 * Math.sin(clamp(t - L.a - 0.3) * 12) * (1 - clamp(t - L.a - 0.3));
      const y = 300 + 8 * Math.sin(t * 2.2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(540, y);
      ctx.scale(pop, pop);
      E(0, 0, 105, 105);
      F('rgba(255,255,255,.95)');
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255,213,74,.9)';
      ctx.stroke();
      B();
      M(-20, 98);
      Lt(0, 135);
      Lt(20, 98);
      ctx.closePath();
      F('rgba(255,255,255,.95)');
      emoji(L.emoji, 0, 6, 120);
      ctx.restore();
    }
    if (L.sign && a > 0) {
      const y = L.emoji ? 480 : 300;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 52px ${FONT}`;
      const w = ctx.measureText(L.sign).width + 80;
      const sc = 0.7 + 0.3 * Math.min(1, (t - L.a) / 0.2);
      ctx.translate(540, y);
      ctx.scale(sc, sc);
      RR(-w / 2, -50, w, 100, 50);
      F('#e63946');
      txt(L.sign, 0, 4, 52, '#fff');
      ctx.restore();
    }
  }

  function wrapWords(words, size, maxw, gap) {
    ctx.font = `700 ${size}px ${FONT}`;
    const lines = [[]];
    let lw = 0;
    for (const w of words) {
      const ww = ctx.measureText(w.w).width;
      if (lines[lines.length - 1].length && lw + gap + ww > maxw) {
        lines.push([]);
        lw = 0;
      }
      lines[lines.length - 1].push(Object.assign({ ww }, w));
      lw += (lw ? gap : 0) + ww;
    }
    return lines;
  }

  function renderEndcard(i, t) {
    const L = S.T.lines[i];
    ctx.fillStyle = grad(0, 0, 0, H, [[0, '#0f1d3d'], [1, '#1f4e6e']]);
    ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 26; k++) {
      const x = hash(k) * 1080;
      const y = (((hash(k + 50) * 1920 - t * 25) % 2100) + 2100) % 2100 - 90;
      const r = 20 + hash(k + 9) * 70;
      E(x, y, r, r);
      F('rgba(255,213,74,.07)');
    }
    const kin = ramp(t, L.a, L.a + 0.5);
    const g = ctx.createRadialGradient(540, 520, 10, 540, 520, 260);
    g.addColorStop(0, `rgba(255,214,107,${0.35 * kin})`);
    g.addColorStop(1, 'rgba(255,214,107,0)');
    ctx.fillStyle = g;
    ctx.fillRect(280, 260, 520, 520);
    ctx.save();
    ctx.translate(540, 520);
    ctx.scale(0.7 + 0.3 * kin, 0.7 + 0.3 * kin);
    if (L.emoji) emoji(L.emoji, 0, 0, 190);
    else if (S.T.compare) {
      emoji(S.T.compare.left.emoji, -110, 0, 150);
      emoji(S.T.compare.right.emoji, 110, 0, 150);
    } else emoji('✨', 0, 0, 180);
    ctx.restore();
    const lines = wrapWords(L.words, 90, 900, 26);
    const lh = 130;
    const y0 = 1000 - ((lines.length - 1) * lh) / 2;
    lines.forEach((ln, li) => {
      const tot = ln.reduce((s, w) => s + w.ww, 0) + 26 * (ln.length - 1);
      let x = 540 - tot / 2;
      for (const w of ln) {
        const a = ramp(t, w.t0 - 0.12, w.t0 + 0.08);
        const cur = t >= w.t0 && t < w.t1 + 0.05;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(x + w.ww / 2, y0 + li * lh + 30 * (1 - a));
        if (cur) ctx.scale(1.08, 1.08);
        txt(w.w, 0, 0, 90, cur ? '#ffd54a' : '#ffffff');
        ctx.restore();
        x += w.ww + 26;
      }
    });
    const page = String($('kxr-page-name')?.value || '').trim();
    if (page) {
      const a = ramp(t, L.start + 0.4, L.start + 0.8);
      const sc = 0.6 + 0.4 * a;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(540, 1560);
      ctx.scale(sc, sc);
      ctx.font = `700 50px ${FONT}`;
      const w = ctx.measureText(page).width + 250;
      RR(-w / 2, -62, w, 124, 62);
      F('#e63946');
      txt('ফলো করুন', -w / 2 + 130, 4, 40, '#ffe5e5', 'center', 600);
      txt(page, -w / 2 + 250 + (w - 250) / 2 - 10, 4, 50, '#fff', 'center');
      ctx.restore();
    }
  }

  function renderCompare(i, t) {
    const T = S.T;
    const L = T.lines[i];
    const cmp = T.compare;
    BG.studio();
    const lc = cmp.left.color;
    const rc = cmp.right.color;
    let g = ctx.createRadialGradient(150, 700, 50, 150, 700, 700);
    g.addColorStop(0, sh(lc, 1, 0.35));
    g.addColorStop(1, sh(lc, 1, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(930, 700, 50, 930, 700, 700);
    g.addColorStop(0, sh(rc, 1, 0.35));
    g.addColorStop(1, sh(rc, 1, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    E(540, 1340, 330, 50);
    F('rgba(255,255,255,.06)');

    const hk = ramp(t, 0, 0.5);
    ctx.save();
    ctx.globalAlpha = hk;
    RR(80, 110, 920, 120, 60);
    F('rgba(255,255,255,.08)');
    ctx.font = `700 58px ${FONT}`;
    const ln_ = ctx.measureText(cmp.left.name).width;
    const rn_ = ctx.measureText(cmp.right.name).width;
    const totw = ln_ + rn_ + 130;
    const hx_ = 540 - totw / 2;
    txt(cmp.left.name, hx_, 172, 58, sh(lc, 1.25), 'left');
    txt('বনাম', hx_ + ln_ + 65, 172, 40, '#cfd8e3', 'center', 600);
    txt(cmp.right.name, hx_ + ln_ + 130, 172, 58, sh(rc, 1.25), 'left');
    ctx.restore();

    const side = L.side;
    const activeL = side === 'left' || side === 'both' || side === 'intro';
    const activeR = side === 'right' || side === 'both' || side === 'intro';
    for (const [sd, cx, item, act] of [
      [-1, 220, cmp.left, activeL],
      [1, 860, cmp.right, activeR],
    ]) {
      const ink = ramp(t, 0.1 + (sd > 0 ? 0.25 : 0), 0.7 + (sd > 0 ? 0.25 : 0));
      const pulse = act && side !== 'intro' ? 1 + 0.03 * Math.sin(t * 6) : 1;
      ctx.save();
      ctx.translate(cx + sd * (1 - ink) * 500, 500);
      ctx.scale(pulse, pulse);
      ctx.globalAlpha = act || side === 'none' ? 1 : 0.55;
      if (act && side !== 'intro') {
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 50;
      }
      RR(-170, -190, 340, 380, 34);
      F('#ffffff');
      ctx.shadowBlur = 0;
      RR(-170, -190, 340, 70, 34);
      F(item.color);
      ctx.fillStyle = item.color;
      ctx.fillRect(-170, -150, 340, 30);
      emoji(item.emoji, 0, 10, 150);
      ctx.font = `700 46px ${FONT}`;
      const nm = item.name;
      txt(nm, 0, 140, nm.length > 10 ? 36 : 46, '#1a2233');
      ctx.restore();
    }

    const vk = ramp(t, 0.6, 0.9);
    const vs = (0.5 + 0.5 * vk) * (1 + 0.05 * Math.sin(t * 3));
    ctx.save();
    ctx.translate(540, 500);
    ctx.scale(vs, vs);
    ctx.globalAlpha = vk;
    E(0, 0, 72, 72);
    ctx.fillStyle = grad(-72, -72, 72, 72, [[0, '#ffb703'], [1, '#e63946']]);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    txt('VS', 0, 6, 58, '#fff');
    ctx.restore();

    for (const [sd, x0, list, col] of [
      [-1, 40, L.lp, lc],
      [1, 680, L.rp, rc],
    ]) {
      const show = list.slice(-4);
      show.forEach((c, k) => {
        const a = ramp(t, c.t - 0.05, c.t + 0.25);
        const cur = c.i === i;
        const y = 740 + k * 128;
        ctx.save();
        ctx.globalAlpha = a * (cur ? 1 : 0.82);
        ctx.translate(x0 + 180 + sd * (1 - a) * 120, y + 54);
        RR(-180, -54, 360, 108, 22);
        F(cur ? '#ffffff' : 'rgba(255,255,255,.88)');
        RR(-180, -54, 14, 108, 7);
        F(col);
        ctx.font = `700 34px ${FONT}`;
        const words = c.text.split(/\s+/);
        let lines = [''];
        for (const w of words) {
          const tst = `${lines[lines.length - 1]} ${w}`.trim();
          if (ctx.measureText(tst).width > 300 && lines[lines.length - 1]) lines.push(w);
          else lines[lines.length - 1] = tst;
        }
        lines = lines.slice(0, 2);
        lines.forEach((s, li) => txt(s, -150, (li - (lines.length - 1) / 2) * 42 + 3, 34, '#1a2233', 'left'));
        ctx.restore();
      });
    }

    const o = L.st && Object.values(L.st)[0];
    const lk = S.T.chars[(o && o.id) || Object.keys(S.T.chars)[0]];
    if (lk) {
      const act = o ? o.action : 'talk';
      const ex = o ? o.expr : 'happy';
      const f = side === 'left' ? -1 : 1;
      const p = P(
        Object.assign({}, exprPose(ex), actionPose(act === 'point' && (side === 'intro' || side === 'both' || side === 'none') ? 'talk' : act, t - L.a, t)),
      );
      if (act === 'point' && (side === 'left' || side === 'right')) p.arms = [[-6, 14], [105, -25]];
      p.blink = blinkAt(t, 2);
      p.look = [0.6, -0.1];
      const v = envAt(t);
      if (v > 0.04) p.open = v * 0.85;
      const pv = S.T.lines[i - 1];
      const pf = pv ? (pv.side === 'left' ? -1 : 1) : f;
      const tk = ramp(t, L.a, L.a + 0.25);
      const fx = pf !== f ? (tk < 0.5 ? pf * (1 - tk * 2) : f * (tk * 2 - 1)) : f;
      drawPerson(lk, p, 540, 1340, 0.6, Math.abs(fx) < 0.08 ? 0.08 * Math.sign(fx || 1) : fx, t, {});
    }
  }

  let BUF = null;
  function renderFrame(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!S.T) {
      drawIdle();
      return;
    }
    const i = lineIndexAt(t);
    const L = S.T.lines[i];
    const draw = (k, tt) => {
      const LL = S.T.lines[k];
      if (LL.scene === 'endcard') renderEndcard(k, tt);
      else if (S.plan.mode === 'compare') renderCompare(k, tt);
      else renderStoryLine(k, tt);
    };
    draw(i, t);
    const prev = S.T.lines[i - 1];
    if (prev && prev.scene !== L.scene && t < L.a + 0.3) {
      if (!BUF) {
        BUF = document.createElement('canvas');
        BUF.width = W;
        BUF.height = H;
      }
      const main = ctx;
      ctx = BUF.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      draw(i - 1, t);
      ctx = main;
      ctx.save();
      ctx.globalAlpha = 1 - (t - L.a) / 0.3;
      ctx.drawImage(BUF, 0, 0);
      ctx.restore();
    }
    const g = ctx.createRadialGradient(540, 900, 500, 540, 960, 1250);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.32)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if ($('kxr-opt-caption')?.checked && L.scene !== 'endcard') drawCaption(t);
  }

  function drawCaption(t) {
    const L = S.T.lines;
    let si = -1;
    for (let i = 0; i < L.length; i++) {
      const nx = i + 1 < L.length ? L[i + 1].start : 1e9;
      if (t >= L[i].start - 0.1 && t < nx - 0.1) si = i;
    }
    if (si < 0 || L[si].scene === 'endcard') return;
    const ln = L[si];
    const size = 60;
    const gap = 18;
    const lh = 84;
    const rows = wrapWords(ln.words, size, 860, gap);
    const boxw = Math.max(...rows.map((r) => r.reduce((s, w) => s + w.ww, 0) + gap * (r.length - 1))) + 70;
    const boxh = lh * rows.length + 34;
    const yc = 1480;
    const a = ramp(t, ln.start - 0.1, ln.start + 0.05);
    ctx.save();
    ctx.translate(0, 18 * (1 - a));
    ctx.globalAlpha = a;
    RR(540 - boxw / 2, yc - boxh / 2, boxw, boxh, 30);
    F('rgba(10,14,20,.62)');
    rows.forEach((r, ri) => {
      const tot = r.reduce((s, w) => s + w.ww, 0) + gap * (r.length - 1);
      let x = 540 - tot / 2;
      const y = yc - boxh / 2 + 17 + lh * ri + lh / 2;
      for (const w of r) {
        const cur = t >= w.t0 && t < w.t1;
        if (cur) {
          RR(x - 8, y - 38, w.ww + 16, 76, 14);
          F('#ffd54a');
          txt(w.w, x + w.ww / 2, y + 3, size, '#1a1a1a');
        } else {
          txt(w.w, x + w.ww / 2, y + 3, size, '#ffffff', 'center', 700, t >= w.t1 ? 1 : 0.6);
        }
        x += w.ww + gap;
      }
    });
    ctx.restore();
  }

  function drawIdle() {
    ctx.fillStyle = grad(0, 0, 0, H, [[0, '#0f172a'], [1, '#1e293b']]);
    ctx.fillRect(0, 0, W, H);
    const lk = makeLook({ type: 'young_man' });
    lk.faceless = !$('kxr-opt-face')?.checked;
    const t = performance.now() / 1000;
    drawPerson(lk, P({ smile: 0.6, blink: blinkAt(t, 1), arms: [[-6, 14], [160, -20 + 35 * Math.sin(t * 5)]] }), 540, 1260, 0.8, 1, t);
    txt('KLORIX Reels Studio', 540, 320, 74, '#ffd54a');
    txt('১. স্ক্রিপ্ট তৈরি · ২. অডিও দিন · ৩. ভিডিও বানান', 540, 425, 38, '#cbd5e1', 'center', 500);
  }

  // ---------- STEP 3: GENERATE VIDEO ----------
  async function generate() {
    if (!S.audioBuf) {
      showBanner('আগে "২. ভয়েস অডিও" ধাপে একটি অডিও ফাইল আপলোড দিন।', 'err');
      return;
    }
    stopPlay();
    clearLog();
    hideBanner();
    const btn = $('kxr-btn-generate');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'AI দৃশ্য সাজাচ্ছে...';
    }
    try {
      let lines = getLines();
      if (!lines.length) {
        if (!S.connected) {
          throw new Error('স্ক্রিপ্ট খালি আছে। স্ক্রিপ্ট লিখুন অথবা Gemini API সংযুক্ত থাকুন।');
        }
        log('অডিও থেকে স্বয়ংক্রিয়ভাবে বাংলা লেখা বের করা হচ্ছে...');
        const b64 = await fileToB64(S.audioFile);
        const tr = await callServerApi('/api/reels/transcribe', {
          audioBase64: b64,
          mimeType: S.audioFile.type || 'audio/mpeg',
          model: S.model,
        });
        lines = (tr.lines || []).map((s) => String(s).trim()).filter(Boolean);
        if (!lines.length) throw new Error('অডিও থেকে লেখা বের করা যায়নি।');
        const scriptEl = $('kxr-script');
        if (scriptEl instanceof HTMLTextAreaElement) scriptEl.value = lines.join('\n');
        log(`✓ অডিও ট্রান্সক্রিপশন সম্পন্ন: ${lines.length} লাইন (${tr.modelUsed})`, 'ok');
      }

      log('অডিওর বিরতি বিশ্লেষণ করে প্রতি লাইনের সময় মেলানো হচ্ছে...');
      S.times = computeTiming(lines);
      log(`✓ ${lines.length} লাইন ও ${S.pauses.length} বিরতি থেকে নিখুঁত টাইমিং তৈরি`, 'ok');

      let plan = null;
      if (S.connected) {
        log('AI প্রতিটি দৃশ্য, চরিত্র, এক্সপ্রেশন ও ক্যামেরা পরিচালনা করছে...');
        try {
          const pr = await callServerApi('/api/reels/plan', {
            mode: S.mode,
            lines,
            meta: S.scriptMeta || {},
            model: S.model,
          });
          plan = pr.plan;
          log(`✓ দৃশ্য পরিকল্পনা তৈরি (${pr.modelUsed})`, 'ok');
        } catch (err) {
          log(`AI পরিকল্পনা পাওয়া যায়নি (${err?.message || 'Error'})। সাধারণ পরিকল্পনা ব্যবহার করা হচ্ছে।`, 'err');
        }
      } else {
        log('AI অফলাইন, তাই সাধারণ অ্যানিমেশন পরিকল্পনা ব্যবহার করা হচ্ছে।', 'err');
      }

      if (destroyed) return;
      S.plan = sanitizePlan(plan || autoPlan(lines), lines);
      const planJsonEl = $('kxr-plan-json');
      if (planJsonEl instanceof HTMLTextAreaElement) {
        planJsonEl.value = JSON.stringify(S.plan, null, 2);
      }
      rebuild(lines);
      log('✓ ভিডিও সম্পূর্ণ প্রস্তুত! ডান পাশে প্লে করে দেখুন ও MP4 ডাউনলোড করুন।', 'ok');
      showBanner('ভিডিও প্রস্তুত! ডান পাশের প্রিভিউ চালিয়ে দেখুন ও ডাউনলোড করুন।', 'ok');
    } catch (err) {
      if (!destroyed) {
        log(`ত্রুটি: ${err?.message || 'অজানা সমস্যা'}`, 'err');
        showBanner(err?.message || 'ভিডিও তৈরি ব্যর্থ হয়েছে।', 'err');
      }
    } finally {
      if (!destroyed && btn) {
        btn.disabled = !S.audioBuf;
        btn.textContent = 'ভয়েস থেকে অ্যানিমেটেড ভিডিও তৈরি করো';
        updateReadinessUI();
      }
    }
  }

  function rebuild(lines) {
    lines = lines || getLines();
    if (!lines.length || !S.times || !S.plan) return;
    S.T = buildTimeline(lines, S.times);
    const faceless = !$('kxr-opt-face')?.checked;
    for (const id in S.T.chars) S.T.chars[id].faceless = faceless;
    fillTimingTable(lines);
    const tb = $('kxr-timing-box');
    const pb = $('kxr-plan-box');
    if (tb) tb.style.display = 'block';
    if (pb) pb.style.display = 'block';
    ['kxr-btn-play', 'kxr-seek', 'kxr-btn-export'].forEach((id) => {
      const el = $(id);
      if (el) el.disabled = false;
    });
    S.playOffset = 0;
    renderFrame(0);
    updateTime(0);
    updateReadinessUI();
  }

  function fillTimingTable(lines) {
    const tb = $('kxr-timing-table');
    if (!tb) return;
    tb.innerHTML = '<tr><th>#</th><th>লাইন</th><th>শুরু (s)</th><th>শেষ (s)</th></tr>';
    lines.forEach((l, i) => {
      const tr = document.createElement('tr');
      const shortLine = l.length > 32 ? `${l.slice(0, 32)}…` : l;
      tr.innerHTML = `<td>${i + 1}</td><td>${esc(shortLine)}</td><td><input type="number" step="0.05" value="${(S.times[i]?.s ?? 0).toFixed(2)}" data-i="${i}" data-k="s" /></td><td><input type="number" step="0.05" value="${(S.times[i]?.e ?? 0).toFixed(2)}" data-i="${i}" data-k="e" /></td>`;
      tb.appendChild(tr);
    });
  }

  // ---------- PLAYBACK ----------
  function curTime() {
    return S.playing && S.ac ? S.ac.currentTime - S.playStart + S.playOffset : S.playOffset;
  }
  function updateTime(t) {
    const lbl = $('kxr-time');
    const seek = $('kxr-seek');
    if (lbl) lbl.textContent = `${fmt(t)} / ${fmt(S.dur)}`;
    if (seek instanceof HTMLInputElement && S.dur > 0) {
      seek.value = String(Math.round((t / S.dur) * 1000));
    }
  }
  function startPlay() {
    if (!S.T || !S.audioBuf) return;
    if (!S.ac) S.ac = new (window.AudioContext || window.webkitAudioContext)();
    S.ac.resume();
    if (S.playOffset >= S.dur - 0.05) S.playOffset = 0;
    S.src = S.ac.createBufferSource();
    S.src.buffer = S.audioBuf;
    S.src.connect(S.ac.destination);
    S.playStart = S.ac.currentTime + 0.05;
    S.src.start(S.playStart, S.playOffset);
    S.playing = true;
    const btn = $('kxr-btn-play');
    if (btn) btn.textContent = '❚❚ থামাও';
    const loop = () => {
      if (destroyed || !S.playing) return;
      const t = curTime();
      renderFrame(Math.max(0, t));
      updateTime(t);
      if (t >= S.dur) {
        stopPlay();
        S.playOffset = 0;
        return;
      }
      playRafId = requestAnimationFrame(loop);
    };
    playRafId = requestAnimationFrame(loop);
  }
  function stopPlay() {
    if (!S.playing) return;
    S.playOffset = Math.min(S.dur, curTime());
    try {
      S.src?.stop();
    } catch {}
    S.playing = false;
    if (playRafId) cancelAnimationFrame(playRafId);
    const btn = $('kxr-btn-play');
    if (btn) btn.textContent = '▶ চালাও';
  }

  // ---------- VIDEO EXPORT (MP4 / WebM) ----------
  function pickMime() {
    const list = [
      'video/mp4;codecs=avc1.640028,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    return list.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  }

  async function exportVideo() {
    if (!S.T || !S.audioBuf) return;
    stopPlay();
    const mime = pickMime();
    if (!mime) {
      showBanner('এই ব্রাউজারে ভিডিও এক্সপোর্ট সমর্থিত নয়। সর্বশেষ Chrome বা Edge ব্যবহার করুন।', 'err');
      return;
    }
    const btn = $('kxr-btn-export');
    const playBtn = $('kxr-btn-play');
    const bar = $('kxr-export-bar');
    const info = $('kxr-export-info');
    if (btn) btn.disabled = true;
    if (playBtn) playBtn.disabled = true;
    if (bar) bar.style.display = 'block';

    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try {
      await ac.resume();
      const dest = ac.createMediaStreamDestination();
      const src = ac.createBufferSource();
      src.buffer = S.audioBuf;
      src.connect(dest);
      src.connect(ac.destination);
      const vstream = stage.captureStream(FPS);
      const stream = new MediaStream([...vstream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000, audioBitsPerSecond: 192_000 });
      const chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      const done = new Promise((res) => {
        rec.onstop = res;
      });
      renderFrame(0);
      rec.start(500);
      const t0 = ac.currentTime + 0.25;
      src.start(t0);
      await new Promise((res) => {
        const loop = () => {
          if (destroyed) {
            res();
            return;
          }
          const t = ac.currentTime - t0;
          renderFrame(Math.max(0, t));
          const pct = Math.round(clamp(t / S.dur) * 100);
          if (bar?.firstElementChild) bar.firstElementChild.style.width = `${pct}%`;
          if (btn) btn.textContent = `এক্সপোর্ট হচ্ছে... ${pct}%`;
          if (t >= S.dur + 0.25) {
            res();
            return;
          }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });
      rec.stop();
      await done;
      if (destroyed) return;

      const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mime.split(';')[0] });
      const rawTitle = (S.plan && S.plan.title) || S.scriptMeta?.title || 'klorix_reel';
      const fileName = `${rawTitle.replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '_') || 'klorix_reel'}.${ext}`;
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);

      if (info) {
        info.textContent = /avc1/.test(mime)
          ? '✓ MP4 (H.264) ডাউনলোড হয়েছে — সরাসরি ফেসবুক, ইনস্টাগ্রাম ও টিকটকে আপলোড করা যাবে।'
          : ext === 'mp4'
            ? '✓ MP4 ডাউনলোড হয়েছে।'
            : '✓ WebM ডাউনলোড হয়েছে (ফেসবুকে সরাসরি চলবে; MP4 চাইলে সর্বশেষ Chrome ব্যবহার করুন)।';
      }
      showBanner(`ভিডিও ডাউনলোড সম্পন্ন (${fileName})!`, 'ok');
    } catch (err) {
      if (!destroyed) showBanner(err?.message || 'ভিডিও এক্সপোর্ট ব্যর্থ হয়েছে।', 'err');
    } finally {
      try {
        ac.close();
      } catch {}
      if (!destroyed) {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '⬇ MP4 / ভিডিও ডাউনলোড (1080×1920)';
        }
        if (playBtn) playBtn.disabled = false;
        renderFrame(0);
      }
    }
  }

  // ---------- WIRE EVENTS ----------
  root.querySelectorAll('[data-kxr-tab]').forEach((b) => {
    b.addEventListener('click', () => setTab(b.getAttribute('data-kxr-tab') || 'script'));
  });
  root.querySelectorAll('[data-kxr-mob]').forEach((b) => {
    b.addEventListener('click', () => {
      const m = b.getAttribute('data-kxr-mob') || 'edit';
      root.setAttribute('data-mob', m);
      root.querySelectorAll('[data-kxr-mob]').forEach((x) => x.classList.toggle('on', x === b));
    });
  });

  $('kxr-banner-close')?.addEventListener('click', hideBanner);
  $('kxr-refresh-api')?.addEventListener('click', () => checkApiStatus(true));
  $('kxr-model-sel')?.addEventListener('change', (e) => {
    S.model = e.target.value;
    lsSet('klorix_reels_model', S.model);
  });

  $('kxr-mode-seg')?.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      $('kxr-mode-seg')?.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      S.mode = b.getAttribute('data-mode') || 'story';
    });
  });

  $('kxr-btn-script')?.addEventListener('click', genScript);
  $('kxr-btn-sample-script')?.addEventListener('click', () => {
    const el = $('kxr-script');
    if (!(el instanceof HTMLTextAreaElement)) return;
    const pg = String($('kxr-page-name')?.value || '').trim() || 'KLORIX';
    const sampleLines =
      S.mode === 'compare'
        ? [
            'আপনি কি জানেন ভাইরাস আর ব্যাকটেরিয়ার মধ্যে আসল পার্থক্য কী?',
            'চলুন আজ মাত্র ত্রিশ সেকেন্ডে এদের আসল তফাৎ জেনে নিই।',
            'ব্যাকটেরিয়া হলো জীবিত এককোষী জীব, যা নিজেই বংশবিস্তার করতে পারে।',
            'কিন্তু ভাইরাস জীবিত কোষ ছাড়া একা বেঁচে থাকতে পারে না।',
            'বেশিরভাগ ব্যাকটেরিয়া আমাদের শরীরের জন্য উপকারী, যেমন দইয়ের ভালো ব্যাকটেরিয়া।',
            'অন্যদিকে ভাইরাস সাধারণত শরীরের কোষে ঢুকে রোগ তৈরি করে।',
            'ব্যাকটেরিয়ার সংক্রমণে অ্যান্টিবায়োটিক কাজ করে, কিন্তু ভাইরাসে করে না।',
            `এমন আরও তফাৎ জানতে ফলো করুন ${pg}।`,
          ]
        : [
            'বৃষ্টির রাতে রাস্তায় পড়ে থাকা একটি মানিব্যাগ বদলে দিল রাফির পুরো জীবন।',
            'রাফি একজন সাধারণ ছাত্র, টিউশনির টাকা দিয়ে কোনোমতে সংসার চালাত।',
            'রাস্তায় মানিব্যাগটি খুলে সে দেখল ভেতরে পঞ্চাশ হাজার টাকা আর একটি ভিজিটিং কার্ড।',
            'রাফি এক মুহূর্তও না ভেবে কার্ডের নাম্বারে ফোন দিল।',
            'এক ঘণ্টা পর হন্তদন্ত হয়ে ছুটে এলেন এক বৃদ্ধ ভদ্রলোক।',
            'তিনি বললেন, "বাবা, এই টাকাটা আমার স্ত্রীর অপারেশনের জন্য ছিল!"',
            'রাফি হাসিমুখে পুরো টাকাটা ফিরিয়ে দিল, পুরস্কারের টাকাও নিল না।',
            'সততা কখনো হারিয়ে যায় না, সঠিক সময়ে তা দ্বিগুণ হয়ে ফিরে আসে।',
          ];
    el.value = sampleLines.join('\n');
    updateReadinessUI();
    showBanner('নমুনা স্ক্রিপ্ট বসানো হয়েছে। এবার কপি করে ভয়েস বানান বা নিজের মতো এডিট করুন।', 'ok');
  });
  $('kxr-btn-copy-script')?.addEventListener('click', (e) => copyText($('kxr-script')?.value || '', e.currentTarget));
  $('kxr-btn-clear-script')?.addEventListener('click', () => {
    const el = $('kxr-script');
    if (el instanceof HTMLTextAreaElement) el.value = '';
    updateReadinessUI();
  });
  $('kxr-btn-copy-seo')?.addEventListener('click', (e) => copyText($('kxr-seo-box')?.textContent || '', e.currentTarget));
  $('kxr-script')?.addEventListener('input', updateReadinessUI);

  const dropEl = $('kxr-drop');
  const fileEl = $('kxr-audio-file');
  dropEl?.addEventListener('click', () => fileEl?.click());
  dropEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileEl?.click();
    }
  });
  fileEl?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) loadAudio(f);
  });
  dropEl?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropEl.classList.add('over');
  });
  dropEl?.addEventListener('dragleave', () => dropEl.classList.remove('over'));
  dropEl?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropEl.classList.remove('over');
    const f = e.dataTransfer?.files?.[0];
    if (f) loadAudio(f);
  });

  $('kxr-btn-goto-script')?.addEventListener('click', () => setTab('script'));
  $('kxr-btn-goto-video')?.addEventListener('click', () => setTab('video'));
  $('kxr-btn-generate')?.addEventListener('click', generate);

  $('kxr-quick-next')?.addEventListener('click', () => {
    if (S.activeTab === 'script') setTab('audio');
    else if (S.activeTab === 'audio') setTab('video');
    else if (S.T) {
      root.setAttribute('data-mob', 'preview');
      S.playing ? stopPlay() : startPlay();
    } else {
      generate();
    }
  });

  $('kxr-btn-play')?.addEventListener('click', () => (S.playing ? stopPlay() : startPlay()));
  $('kxr-seek')?.addEventListener('input', (e) => {
    if (!S.dur) return;
    const t = (Number(e.target.value) / 1000) * S.dur;
    const was = S.playing;
    stopPlay();
    S.playOffset = t;
    renderFrame(t);
    updateTime(t);
    if (was) startPlay();
  });
  $('kxr-btn-export')?.addEventListener('click', exportVideo);

  $('kxr-btn-apply-timing')?.addEventListener('click', () => {
    root.querySelectorAll('#kxr-timing-table input').forEach((inp) => {
      const idx = Number(inp.getAttribute('data-i'));
      const key = inp.getAttribute('data-k');
      if (S.times?.[idx] && (key === 's' || key === 'e')) {
        S.times[idx][key] = parseFloat(inp.value) || 0;
      }
    });
    rebuild();
    showBanner('টাইমিং আপডেট করা হয়েছে।', 'ok');
  });

  $('kxr-btn-apply-plan')?.addEventListener('click', () => {
    try {
      const lines = getLines();
      const parsed = JSON.parse($('kxr-plan-json')?.value || '{}');
      S.plan = sanitizePlan(parsed, lines);
      rebuild(lines);
      showBanner('কাস্টম দৃশ্য পরিকল্পনা প্রয়োগ হয়েছে।', 'ok');
    } catch (err) {
      showBanner(`JSON ফরম্যাট সঠিক নয়: ${err?.message || 'Invalid JSON'}`, 'err');
    }
  });

  $('kxr-opt-face')?.addEventListener('change', () => {
    if (S.T) {
      for (const id in S.T.chars) S.T.chars[id].faceless = !$('kxr-opt-face')?.checked;
      renderFrame(curTime());
    }
  });
  $('kxr-opt-caption')?.addEventListener('change', () => {
    if (S.T) renderFrame(curTime());
  });

  // ---------- AUTO-FIT 9:16 PHONE FRAME + INIT & IDLE LOOP ----------
  const stageBoxEl = $('kxr-stage-box');
  let stageRo = null;
  if (typeof ResizeObserver === 'function' && stageBoxEl) {
    stageRo = new ResizeObserver(() => fitPhone());
    stageRo.observe(stageBoxEl);
  }
  window.addEventListener('resize', fitPhone);
  fitPhone();
  setTimeout(fitPhone, 60);

  activeCleanup = () => {
    destroyed = true;
    stopPlay();
    if (idleRafId) cancelAnimationFrame(idleRafId);
    if (playRafId) cancelAnimationFrame(playRafId);
    window.removeEventListener('resize', fitPhone);
    if (stageRo) stageRo.disconnect();
    try {
      S.ac?.close();
    } catch {}
  };

  (async () => {
    try {
      await document.fonts.load(`700 60px 'Hind Siliguri'`, 'অআক');
      await document.fonts.load(`600 40px 'Hind Siliguri'`, 'অআক');
    } catch {}
    const idle = () => {
      if (destroyed) return;
      if (!S.T) {
        renderFrame(0);
        idleRafId = requestAnimationFrame(idle);
      }
    };
    idle();
    fitPhone();
    checkApiStatus(false);
    updateReadinessUI();
  })();
}
