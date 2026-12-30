// KLORIX TECH — KLORIX PDF Studio (All-in-One Client-Side PDF Editor & Converter)
// 100% Browser-Side & Private (Zero server uploads). Powered by local pdf-lib, pdf.js, jsPDF & JSZip.
// Features:
//   1. Images → PDF (multi-image serial reorder, rotate, A4/Letter/Fit-to-Image, margins, lossless/HD quality, optional password)
//   2. PDF → Images (PNG/JPEG/WEBP, 1.5x–3x DPI, page range, individual download & ZIP archive)
//   3. Merge PDFs (lossless vector merge with serial reordering)
//   4. Split / Organize / Rotate / Delete PDF pages (visual thumbnail grid + ZIP split)
//   5. Compress PDF (Light / Balanced / Strong presets with live size reduction meter)
//   6. Protect / Lock PDF (Real Adobe/Chrome-compatible password encryption + permissions)
//   7. Unlock PDF (decrypt & export unlocked copy using known password)
//   8. Text → PDF (Full Bangla, Hindi, Arabic & English Unicode support via crisp typography renderer!)
//   9. Edit & Annotate PDF (add text, signature/draw, watermark, page numbers across pages)

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const fmtBytes = (b) => {
  const n = Number(b || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
};

const LIB_BASE = '/assets/pdf-libs';
let libsPromise = null;
let pdfjsMod = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-kpdf-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') return resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.kpdfSrc = src;
    s.onload = () => {
      s.dataset.loaded = '1';
      resolve();
    };
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

async function ensurePdfLibs() {
  if (libsPromise) return libsPromise;
  libsPromise = (async () => {
    await Promise.all([
      loadScriptOnce(`${LIB_BASE}/pdf-lib.min.js`),
      loadScriptOnce(`${LIB_BASE}/jspdf.umd.min.js`),
      loadScriptOnce(`${LIB_BASE}/jszip.min.js`),
    ]);
    if (!pdfjsMod) {
      pdfjsMod = await import(`${LIB_BASE}/pdf.min.mjs`);
      pdfjsMod.GlobalWorkerOptions.workerSrc = `${LIB_BASE}/pdf.worker.min.mjs`;
    }
    return {
      PDFLib: window.PDFLib,
      jsPDF: window.jspdf?.jsPDF,
      JSZip: window.JSZip,
      pdfjsLib: pdfjsMod,
    };
  })().catch((err) => {
    libsPromise = null;
    throw err;
  });
  return libsPromise;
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

function parsePageRange(str, maxPages) {
  const raw = String(str || '').trim().toLowerCase();
  if (!raw || raw === 'all') return Array.from({ length: maxPages }, (_, i) => i + 1);
  const set = new Set();
  for (const part of raw.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, Math.min(maxPages, parseInt(m[1], 10)));
      const b = Math.max(1, Math.min(maxPages, parseInt(m[2], 10)));
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let i = lo; i <= hi; i++) set.add(i);
    } else if (/^\d+$/.test(p)) {
      const n = parseInt(p, 10);
      if (n >= 1 && n <= maxPages) set.add(n);
    }
  }
  const out = Array.from(set).sort((a, b) => a - b);
  return out.length ? out : Array.from({ length: maxPages }, (_, i) => i + 1);
}

function loadImageEl(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image file.'));
    img.src = src;
  });
}

function renderRotatedImageToCanvas(img, rotDeg, maxSide = 0, bgWhite = true) {
  const rad = ((rotDeg % 360) + 360) % 360;
  const swap = rad === 90 || rad === 270;
  let nw = swap ? img.naturalHeight : img.naturalWidth;
  let nh = swap ? img.naturalWidth : img.naturalHeight;
  if (maxSide > 0 && Math.max(nw, nh) > maxSide) {
    const s = maxSide / Math.max(nw, nh);
    nw = Math.round(nw * s);
    nh = Math.round(nh * s);
  }
  const c = document.createElement('canvas');
  c.width = Math.max(1, nw);
  c.height = Math.max(1, nh);
  const ctx = c.getContext('2d');
  if (bgWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((rad * Math.PI) / 180);
  const dw = swap ? c.height : c.width;
  const dh = swap ? c.width : c.height;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  return c;
}

const PDF_TABS = [
  { id: 'edit', label: 'Edit PDF', icon: 'mouse-pointer-click' },
  { id: 'images', label: 'Images → PDF', icon: 'image' },
  { id: 'pdf2img', label: 'PDF → Images', icon: 'images' },
  { id: 'merge', label: 'Merge PDFs', icon: 'layers' },
  { id: 'split', label: 'Split / Organize', icon: 'scissors' },
  { id: 'compress', label: 'Compress', icon: 'minimize-2' },
  { id: 'watermark', label: 'Watermark & Pages', icon: 'stamp' },
  { id: 'protect', label: 'Lock / Password', icon: 'lock' },
  { id: 'unlock', label: 'Unlock PDF', icon: 'unlock' },
  { id: 'text2pdf', label: 'Text → PDF', icon: 'file-text' },
  { id: 'extract', label: 'Extract Text & Info', icon: 'file-search' },
];

export function renderPdfStudioWorkspaceHtml(state, tool) {
  return `
    <section class="kpdf-shell pt-24 pb-20">
      <div class="klorix-container space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <a href="/tools" class="kx-card-alt inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold kx-text hover:border-red-500">
              ← Tools
            </a>
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-[10px] font-black tracking-wider text-white shadow-md shadow-red-600/25">
              .PDF
            </div>
            <div class="min-w-0">
              <p class="font-mono text-[10px] font-bold uppercase tracking-widest text-red-600 dark:text-red-400">KLORIX IN-HOUSE · ALL-IN-ONE RED PDF SUITE</p>
              <h1 class="truncate font-display text-xl font-extrabold kx-text sm:text-2xl">${esc(tool?.title || 'KLORIX PDFix')}</h1>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <i data-lucide="shield-check" class="h-3.5 w-3.5"></i>
              <span>100% Local · No API Needed</span>
            </div>
            <div class="inline-flex items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-700 dark:text-red-300">
              <i data-lucide="sparkles" class="h-3.5 w-3.5"></i>
              <span>11 Free PDF Tools</span>
            </div>
          </div>
        </div>

        <div id="klorix-pdf-studio-root" class="kpdf-card overflow-hidden rounded-2xl border-2 border-red-500/25 bg-white shadow-sm dark:border-red-500/30 dark:bg-[#0f172a]">
          <div class="kpdf-tabs border-b border-red-500/15 bg-gradient-to-r from-red-50/75 via-slate-50 to-slate-50 px-3 py-2.5 dark:from-[#210d14] dark:via-[#0b1222] dark:to-[#0b1222]">
            <div class="flex gap-1.5 overflow-x-auto pb-0.5" id="kpdf-tab-bar">
              ${PDF_TABS.map(
                (t) => `
                <button type="button" data-kpdf-tab="${t.id}" class="kpdf-tab-btn ${t.id === 'edit' ? 'is-active' : ''}">
                  <i data-lucide="${t.icon}" class="h-3.5 w-3.5 shrink-0"></i>
                  <span>${esc(t.label)}</span>
                </button>`,
              ).join('')}
            </div>
          </div>

          <div id="kpdf-status-bar" class="hidden border-b kx-border bg-red-50/80 px-5 py-2.5 text-xs font-semibold text-red-800 dark:bg-red-950/40 dark:text-red-200">
            <div class="flex items-center justify-between gap-3">
              <span id="kpdf-status-text">Working...</span>
              <span id="kpdf-status-pct" class="font-mono font-bold"></span>
            </div>
            <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-red-200/70 dark:bg-red-900/60">
              <div id="kpdf-progress-fill" class="h-full w-0 rounded-full bg-red-600 transition-all duration-150 dark:bg-red-500"></div>
            </div>
          </div>

          <div id="kpdf-panel-host" class="p-4 sm:p-6"></div>
        </div>
      </div>
    </section>

    <style id="kpdf-styles">
      .kpdf-tab-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid transparent;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        color: var(--kx-muted, #475569);
        background: transparent;
        transition: all 0.15s ease;
      }
      .kpdf-tab-btn:hover {
        color: #b91c1c;
        background: rgba(220, 38, 38, 0.08);
      }
      html.dark .kpdf-tab-btn:hover {
        color: #fca5a5;
        background: rgba(239, 68, 68, 0.14);
      }
      .kpdf-tab-btn.is-active {
        color: #ffffff;
        background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
        border-color: #b91c1c;
        box-shadow: 0 4px 12px -2px rgba(220, 38, 38, 0.35);
      }
      html.dark .kpdf-tab-btn.is-active {
        background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        border-color: #ef4444;
        color: #ffffff;
      }
      .kpdf-drop {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 142px;
        padding: 20px;
        border: 2px dashed rgba(220, 38, 38, 0.38);
        border-radius: 14px;
        background: rgba(254, 242, 242, 0.45);
        text-align: center;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      html.dark .kpdf-drop {
        border-color: rgba(239, 68, 68, 0.35);
        background: rgba(30, 14, 22, 0.55);
      }
      .kpdf-drop:hover, .kpdf-drop.is-over {
        border-color: #dc2626;
        background: rgba(220, 38, 38, 0.08);
      }
      html.dark .kpdf-drop:hover, html.dark .kpdf-drop.is-over {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.12);
      }
      .kpdf-input, .kpdf-select, .kpdf-textarea {
        width: 100%;
        border-radius: 10px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        padding: 8px 11px;
        font-size: 13px;
        font-weight: 500;
        outline: none;
      }
      html.dark .kpdf-input, html.dark .kpdf-select, html.dark .kpdf-textarea {
        border-color: #334155;
        background: #0b1222;
        color: #f1f5f9;
      }
      .kpdf-input:focus, .kpdf-select:focus, .kpdf-textarea:focus {
        border-color: #dc2626;
      }
      .kpdf-label {
        display: block;
        margin-bottom: 5px;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--kx-muted, #475569);
      }
      .kpdf-btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        border-radius: 10px;
        background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
        color: #ffffff;
        padding: 10px 18px;
        font-size: 13px;
        font-weight: 700;
        border: 0;
        cursor: pointer;
        box-shadow: 0 4px 12px -3px rgba(220, 38, 38, 0.35);
        transition: all 0.15s ease;
      }
      .kpdf-btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, #b91c1c 0%, #991b1b 100%); }
      html.dark .kpdf-btn-primary { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: #ffffff; }
      html.dark .kpdf-btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, #f87171 0%, #ef4444 100%); }
      .kpdf-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
      .kpdf-btn-sec {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        border-radius: 9px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      html.dark .kpdf-btn-sec {
        border-color: #334155;
        background: #131e36;
        color: #e2e8f0;
      }
      .kpdf-btn-sec:hover:not(:disabled) { border-color: #dc2626; color: #b91c1c; }
      html.dark .kpdf-btn-sec:hover:not(:disabled) { border-color: #ef4444; color: #fca5a5; }
      .kpdf-btn-sec:disabled { opacity: 0.38; cursor: not-allowed; }
      .kpdf-thumb-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
        gap: 12px;
      }
      @media (max-width: 480px) {
        .kpdf-thumb-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
      }
      .kpdf-thumb-card {
        border: 1.5px solid #cbd5e1;
        border-radius: 12px;
        overflow: hidden;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      html.dark .kpdf-thumb-card {
        border-color: #334155;
        background: #0b1222;
      }
      .kpdf-thumb-card.is-selected {
        border-color: #dc2626;
        box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.22);
      }
      html.dark .kpdf-thumb-card.is-selected {
        border-color: #ef4444;
        box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.28);
      }
      .kpdf-thumb-actions {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 4px;
        padding: 6px;
        background: rgba(241, 245, 249, 0.8);
        border-top: 1px solid #e2e8f0;
      }
      html.dark .kpdf-thumb-actions {
        background: rgba(15, 23, 42, 0.85);
        border-top-color: #1e293b;
      }
      .kpdf-thumb-act-btn {
        min-width: 0;
        width: 100%;
        height: 28px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 7px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 12px;
        font-weight: 800;
        line-height: 1;
        padding: 0;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      html.dark .kpdf-thumb-act-btn {
        border-color: #334155;
        background: #131e36;
        color: #e2e8f0;
      }
      .kpdf-thumb-act-btn:hover:not(:disabled) { border-color: #dc2626; color: #dc2626; background: #fef2f2; }
      html.dark .kpdf-thumb-act-btn:hover:not(:disabled) { border-color: #ef4444; color: #fca5a5; background: rgba(239, 68, 68, 0.15); }
      .kpdf-thumb-act-btn.is-del { color: #dc2626; border-color: rgba(220, 38, 38, 0.35); background: #fef2f2; }
      html.dark .kpdf-thumb-act-btn.is-del { color: #fca5a5; border-color: rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.12); }
      .kpdf-thumb-act-btn.is-del:hover { background: #dc2626; color: #ffffff; border-color: #dc2626; }
      .kpdf-thumb-act-btn:disabled { opacity: 0.32; cursor: not-allowed; }
      .kpdf-ed-tool-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 8px 8px;
        border-radius: 9px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.12s ease;
      }
      html.dark .kpdf-ed-tool-btn {
        border-color: #334155;
        background: #131e36;
        color: #e2e8f0;
      }
      .kpdf-ed-tool-btn.is-active {
        border-color: #dc2626;
        background: rgba(220, 38, 38, 0.1);
        color: #b91c1c;
      }
      html.dark .kpdf-ed-tool-btn.is-active {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.2);
        color: #fca5a5;
      }
    </style>
  `;
}

// ---------- STUDIO RUNTIME STATE ----------
let studioState = null;

function createInitialState() {
  return {
    tab: 'edit',
    images: [], // { id, name, url, img, size, rot }
    mergeFiles: [], // { id, name, bytes, pageCount, size }
    pdf2img: { file: null, name: '', bytes: null, pageCount: 0, outputs: [] },
    split: { file: null, name: '', bytes: null, pages: [] }, // pages: { num, thumb, rot, selected }
    compress: { file: null, name: '', bytes: null, size: 0, pageCount: 0, result: null },
    protect: { file: null, name: '', bytes: null, pageCount: 0 },
    unlock: { file: null, name: '', bytes: null },
    watermark: {
      file: null, name: '', bytes: null, pageCount: 0,
      text: 'CONFIDENTIAL', color: '#dc2626', opacity: 0.22, angle: -35, size: 68,
      tiled: false, pageNums: true, numPos: 'bottom-center',
    },
    extract: {
      file: null, name: '', bytes: null, pageCount: 0, text: '',
      title: '', author: '', subject: '', keywords: '',
    },
    edit: {
      file: null, name: '', bytes: null, pageCount: 0, curPage: 1, zoom: 1.0,
      mode: 'text', // 'select' | 'text' | 'whiteout' | 'image' | 'draw' | 'highlight' | 'box'
      items: {}, // pageNum -> [{ id, type, x, y, w, h, text, size, bold, color, bg, src, img, opacity, strokeColor, lineWidth }]
      strokes: {}, // pageNum -> [{ color, width, pts }]
      selectedId: null,
      textValue: 'Your Text Here', textSize: 28, textBold: true, textColor: '#0f172a', textBg: '',
      whiteoutColor: '#ffffff',
      highlightColor: '#facc15',
      boxColor: '#dc2626',
      drawColor: '#dc2626', drawWidth: 4,
      pendingImage: null, // { dataUrl, img, natW, natH }
      cachedPages: {}, // pageNum -> HTMLCanvasElement
    },
  };
}

function setStatus(msg, pct = null, tone = 'info') {
  const bar = document.getElementById('kpdf-status-bar');
  const txt = document.getElementById('kpdf-status-text');
  const pctEl = document.getElementById('kpdf-status-pct');
  const fill = document.getElementById('kpdf-progress-fill');
  if (!bar || !txt) return;
  if (!msg) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  txt.textContent = msg;
  bar.className =
    tone === 'err'
      ? 'border-b kx-border bg-rose-50 px-5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
      : tone === 'ok'
        ? 'border-b kx-border bg-emerald-50 px-5 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
        : 'border-b kx-border bg-sky-50/80 px-5 py-2.5 text-xs font-semibold text-sky-800 dark:bg-sky-950/40 dark:text-sky-200';
  if (pctEl) pctEl.textContent = typeof pct === 'number' ? `${Math.round(pct)}%` : '';
  if (fill) fill.style.width = typeof pct === 'number' ? `${Math.max(2, Math.min(100, pct))}%` : '100%';
}

function refreshIconsSafe() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
  } catch {}
}

function wireDropZone(el, inputEl, onFiles) {
  if (!el || !inputEl) return;
  el.onclick = () => inputEl.click();
  inputEl.onchange = () => {
    if (inputEl.files?.length) onFiles(Array.from(inputEl.files));
    inputEl.value = '';
  };
  el.ondragover = (e) => {
    e.preventDefault();
    el.classList.add('is-over');
  };
  el.ondragleave = () => el.classList.remove('is-over');
  el.ondrop = (e) => {
    e.preventDefault();
    el.classList.remove('is-over');
    if (e.dataTransfer?.files?.length) onFiles(Array.from(e.dataTransfer.files));
  };
}

// ============================================================================
// PANEL 1: IMAGES → PDF (Multi-image serial reorder, zero blur, optional lock)
// ============================================================================
function renderImagesPanel(host) {
  const s = studioState;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_310px]">
      <div class="space-y-4">
        <div id="kpdf-img-drop" class="kpdf-drop">
          <i data-lucide="image-plus" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
          <p class="text-sm font-bold kx-text">Drop 2 or more images here, or click to select</p>
          <p class="text-xs kx-muted">JPG · PNG · WEBP · GIF · BMP — Arrange in exact serial order below</p>
          <input id="kpdf-img-input" type="file" accept="image/*" multiple hidden />
        </div>

        ${
          s.images.length
            ? `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold kx-text">${s.images.length} image(s) ready in serial order</span>
            <button type="button" id="kpdf-img-clear" class="kpdf-btn-sec text-rose-600 dark:text-rose-400">Clear All</button>
          </div>
          <div class="kpdf-thumb-grid">
            ${s.images
              .map(
                (it, idx) => `
              <div class="kpdf-thumb-card">
                <div class="relative flex h-32 items-center justify-center overflow-hidden bg-slate-200/70 p-1.5 dark:bg-slate-900">
                  <img src="${it.url}" alt="${esc(it.name)}" class="max-h-full max-w-full object-contain transition-transform" style="transform:rotate(${it.rot}deg)" />
                  <span class="absolute left-1.5 top-1.5 rounded bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">#${idx + 1}</span>
                </div>
                <div class="p-2 pb-1">
                  <p class="truncate text-[11px] font-semibold kx-text" title="${esc(it.name)}">${esc(it.name)}</p>
                </div>
                <div class="kpdf-thumb-actions">
                  <button type="button" data-img-act="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="kpdf-thumb-act-btn" title="Move left">←</button>
                  <button type="button" data-img-act="down" data-idx="${idx}" ${idx === s.images.length - 1 ? 'disabled' : ''} class="kpdf-thumb-act-btn" title="Move right">→</button>
                  <button type="button" data-img-act="rot" data-idx="${idx}" class="kpdf-thumb-act-btn" title="Rotate 90°">↻</button>
                  <button type="button" data-img-act="del" data-idx="${idx}" class="kpdf-thumb-act-btn is-del" title="Delete">✕</button>
                </div>
              </div>`,
              )
              .join('')}
          </div>`
            : `<p class="rounded-xl border kx-border bg-slate-50 px-4 py-3 text-xs kx-muted dark:bg-[#0b1222]">Tip: You can upload 2 images (like front &amp; back of an ID card) or dozens of pages and reorder them in sequence before converting to a sharp, lossless PDF.</p>`
        }
      </div>

      <div class="space-y-3.5 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">PDF Page Settings</h3>
        <div>
          <label class="kpdf-label" for="kpdf-img-size">Page Size</label>
          <select id="kpdf-img-size" class="kpdf-select">
            <option value="a4" selected>A4 (Standard Print)</option>
            <option value="letter">US Letter</option>
            <option value="legal">Legal</option>
            <option value="fit">Fit to Image (Zero Crop)</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-img-orient">Orientation</label>
          <select id="kpdf-img-orient" class="kpdf-select">
            <option value="auto" selected>Auto (Matches Each Image)</option>
            <option value="p">Portrait</option>
            <option value="l">Landscape</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-img-margin">Margin</label>
          <select id="kpdf-img-margin" class="kpdf-select">
            <option value="0" selected>None (Full Bleed)</option>
            <option value="8">Compact (8 mm)</option>
            <option value="16">Standard (16 mm)</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-img-quality">Image Clarity</label>
          <select id="kpdf-img-quality" class="kpdf-select">
            <option value="0.98" selected>Ultra Crisp (98% — No Blur)</option>
            <option value="0.90">High Quality (90%)</option>
            <option value="0.78">Balanced Smaller Size (78%)</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-img-pw">Optional Password Lock</label>
          <input id="kpdf-img-pw" type="password" class="kpdf-input" placeholder="Leave blank for unlocked PDF" />
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-img-fname">Output File Name</label>
          <input id="kpdf-img-fname" type="text" class="kpdf-input" value="klorix-images.pdf" />
        </div>
        <button type="button" id="kpdf-img-build" class="kpdf-btn-primary w-full" ${s.images.length ? '' : 'disabled'}>
          <i data-lucide="download" class="h-4 w-4"></i>
          <span>Convert &amp; Download PDF</span>
        </button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-img-drop'), document.getElementById('kpdf-img-input'), async (files) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setStatus('Loading images...', 30);
    for (const f of imgs) {
      const url = URL.createObjectURL(f);
      try {
        const img = await loadImageEl(url);
        s.images.push({ id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, name: f.name, url, img, size: f.size, rot: 0 });
      } catch {
        URL.revokeObjectURL(url);
      }
    }
    setStatus('');
    renderImagesPanel(host);
    refreshIconsSafe();
  });

  document.getElementById('kpdf-img-clear')?.addEventListener('click', () => {
    s.images.forEach((x) => URL.revokeObjectURL(x.url));
    s.images = [];
    renderImagesPanel(host);
    refreshIconsSafe();
  });

  host.querySelectorAll('[data-img-act]').forEach((btn) => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const act = btn.dataset.imgAct;
      if (act === 'del') {
        URL.revokeObjectURL(s.images[idx].url);
        s.images.splice(idx, 1);
      } else if (act === 'rot') {
        s.images[idx].rot = (s.images[idx].rot + 90) % 360;
      } else if (act === 'up' && idx > 0) {
        [s.images[idx - 1], s.images[idx]] = [s.images[idx], s.images[idx - 1]];
      } else if (act === 'down' && idx < s.images.length - 1) {
        [s.images[idx + 1], s.images[idx]] = [s.images[idx], s.images[idx + 1]];
      }
      renderImagesPanel(host);
      refreshIconsSafe();
    };
  });

  document.getElementById('kpdf-img-build')?.addEventListener('click', async () => {
    if (!s.images.length) return;
    try {
      setStatus('Initializing PDF engine...', 10);
      const { jsPDF } = await ensurePdfLibs();
      const pageSize = document.getElementById('kpdf-img-size')?.value || 'a4';
      const orientPref = document.getElementById('kpdf-img-orient')?.value || 'auto';
      const marginMm = Number(document.getElementById('kpdf-img-margin')?.value || 0);
      const quality = Number(document.getElementById('kpdf-img-quality')?.value || 0.98);
      const pw = (document.getElementById('kpdf-img-pw')?.value || '').trim();
      const fnameRaw = (document.getElementById('kpdf-img-fname')?.value || 'klorix-images.pdf').trim();
      const fname = fnameRaw.toLowerCase().endsWith('.pdf') ? fnameRaw : `${fnameRaw}.pdf`;

      const encOpt = pw
        ? {
            encryption: {
              userPassword: pw,
              ownerPassword: pw + '_klorix_owner',
              userPermissions: ['print'],
            },
          }
        : {};

      let doc = null;
      for (let i = 0; i < s.images.length; i++) {
        setStatus(`Embedding image ${i + 1} of ${s.images.length}...`, ((i + 1) / s.images.length) * 90);
        const it = s.images[i];
        const canvas = renderRotatedImageToCanvas(it.img, it.rot, quality >= 0.95 ? 0 : 2200, true);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const iw = canvas.width;
        const ih = canvas.height;
        const orient = orientPref === 'auto' ? (iw > ih ? 'l' : 'p') : orientPref;

        let fmt = pageSize;
        if (pageSize === 'fit') {
          // Convert px to mm at 150 DPI
          fmt = [Math.max(40, (iw / 150) * 25.4), Math.max(40, (ih / 150) * 25.4)];
        }

        if (!doc) {
          doc = new jsPDF({ orientation: pageSize === 'fit' ? (iw > ih ? 'l' : 'p') : orient, unit: 'mm', format: fmt, compress: true, ...encOpt });
        } else {
          doc.addPage(fmt, pageSize === 'fit' ? (iw > ih ? 'l' : 'p') : orient);
        }

        const pwMm = doc.internal.pageSize.getWidth();
        const phMm = doc.internal.pageSize.getHeight();
        const availW = Math.max(10, pwMm - marginMm * 2);
        const availH = Math.max(10, phMm - marginMm * 2);
        const ratio = Math.min(availW / iw, availH / ih);
        const drawW = iw * ratio;
        const drawH = ih * ratio;
        const x = (pwMm - drawW) / 2;
        const y = (phMm - drawH) / 2;
        doc.addImage(dataUrl, 'JPEG', x, y, drawW, drawH, undefined, quality >= 0.95 ? 'SLOW' : 'MEDIUM');
      }

      const blob = doc.output('blob');
      downloadBlob(blob, fname);
      setStatus(`✓ Created ${fname} (${fmtBytes(blob.size)}) with ${s.images.length} crisp page(s)${pw ? ' · Password Locked' : ''}!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Failed to build PDF.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 2: PDF → IMAGES (PNG/JPEG/WEBP, DPI selector, ZIP export)
// ============================================================================
function renderPdf2ImgPanel(host) {
  const st = studioState.pdf2img;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div class="space-y-4">
        <div id="kpdf-p2i-drop" class="kpdf-drop">
          <i data-lucide="file-up" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
          <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a PDF file here to extract pages as Images'}</p>
          <p class="text-xs kx-muted">${st.pageCount ? `${st.pageCount} page(s) ready to convert` : 'Supports crisp PNG, JPEG & WEBP exports'}</p>
          <input id="kpdf-p2i-input" type="file" accept="application/pdf" hidden />
        </div>

        ${
          st.outputs.length
            ? `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold kx-text">${st.outputs.length} rendered image(s)</span>
            <button type="button" id="kpdf-p2i-zip" class="kpdf-btn-primary py-2 text-xs">
              <i data-lucide="archive" class="h-3.5 w-3.5"></i>
              <span>Download All as ZIP</span>
            </button>
          </div>
          <div class="kpdf-thumb-grid">
            ${st.outputs
              .map(
                (o, idx) => `
              <div class="kpdf-thumb-card">
                <img src="${o.url}" alt="Page ${o.page}" class="h-36 w-full object-contain bg-slate-200/70 p-1.5 dark:bg-slate-900" />
                <div class="flex items-center justify-between gap-1 p-2">
                  <span class="font-mono text-[10px] font-bold kx-text">Page ${o.page}</span>
                  <button type="button" data-p2i-dl="${idx}" class="kpdf-btn-sec px-2 py-1 text-[10px]">Save</button>
                </div>
              </div>`,
              )
              .join('')}
          </div>`
            : ''
        }
      </div>

      <div class="space-y-3.5 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Export Options</h3>
        <div>
          <label class="kpdf-label" for="kpdf-p2i-fmt">Image Format</label>
          <select id="kpdf-p2i-fmt" class="kpdf-select">
            <option value="png" selected>PNG (Lossless Sharp)</option>
            <option value="jpeg">JPEG (Compact HD)</option>
            <option value="webp">WEBP (Modern Web)</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-p2i-scale">Resolution / DPI</label>
          <select id="kpdf-p2i-scale" class="kpdf-select">
            <option value="1.5">Standard (1.5×)</option>
            <option value="2.0" selected>Crisp HD (2.0×)</option>
            <option value="3.0">Ultra Print (3.0×)</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-p2i-range">Pages (e.g. all or 1-3, 5)</label>
          <input id="kpdf-p2i-range" type="text" class="kpdf-input" value="all" />
        </div>
        <button type="button" id="kpdf-p2i-go" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>
          <i data-lucide="images" class="h-4 w-4"></i>
          <span>Convert PDF to Images</span>
        </button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-p2i-drop'), document.getElementById('kpdf-p2i-input'), async (files) => {
    const f = files[0];
    if (!f) return;
    try {
      setStatus('Reading PDF...', 25);
      const { pdfjsLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      st.outputs.forEach((o) => URL.revokeObjectURL(o.url));
      st.file = f;
      st.name = f.name;
      st.bytes = bytes;
      st.pageCount = doc.numPages;
      st.outputs = [];
      setStatus(`Loaded ${f.name} (${doc.numPages} pages).`, 100, 'ok');
      renderPdf2ImgPanel(host);
      refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not read PDF (check if password-locked).'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-p2i-go')?.addEventListener('click', async () => {
    if (!st.bytes) return;
    try {
      const { pdfjsLib } = await ensurePdfLibs();
      const fmt = document.getElementById('kpdf-p2i-fmt')?.value || 'png';
      const scale = Number(document.getElementById('kpdf-p2i-scale')?.value || 2.0);
      const range = document.getElementById('kpdf-p2i-range')?.value || 'all';
      const doc = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      const pages = parsePageRange(range, doc.numPages);
      st.outputs.forEach((o) => URL.revokeObjectURL(o.url));
      st.outputs = [];
      const mime = fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';

      for (let i = 0; i < pages.length; i++) {
        const pnum = pages[i];
        setStatus(`Rendering page ${pnum}...`, ((i + 1) / pages.length) * 95);
        const page = await doc.getPage(pnum);
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        const blob = await new Promise((res) => c.toBlob(res, mime, fmt === 'png' ? undefined : 0.94));
        st.outputs.push({ page: pnum, blob, url: URL.createObjectURL(blob), ext: fmt });
      }
      setStatus(`✓ Converted ${st.outputs.length} page(s) to ${fmt.toUpperCase()}!`, 100, 'ok');
      renderPdf2ImgPanel(host);
      refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Conversion failed.'}`, null, 'err');
    }
  });

  host.querySelectorAll('[data-p2i-dl]').forEach((btn) => {
    btn.onclick = () => {
      const o = st.outputs[parseInt(btn.dataset.p2iDl, 10)];
      if (!o) return;
      const base = st.name.replace(/\.pdf$/i, '') || 'page';
      downloadBlob(o.blob, `${base}-page-${o.page}.${o.ext}`);
    };
  });

  document.getElementById('kpdf-p2i-zip')?.addEventListener('click', async () => {
    const { JSZip } = await ensurePdfLibs();
    const zip = new JSZip();
    const base = st.name.replace(/\.pdf$/i, '') || 'klorix-pages';
    st.outputs.forEach((o) => zip.file(`${base}-page-${o.page}.${o.ext}`, o.blob));
    setStatus('Packaging ZIP...', 70);
    const zblob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zblob, `${base}-images.zip`);
    setStatus(`✓ Downloaded ${base}-images.zip`, 100, 'ok');
  });
}

// ============================================================================
// PANEL 3: MERGE PDFs (Lossless vector combine)
// ============================================================================
function renderMergePanel(host) {
  const list = studioState.mergeFiles;
  host.innerHTML = `
    <div class="space-y-4">
      <div id="kpdf-mrg-drop" class="kpdf-drop">
        <i data-lucide="layers" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
        <p class="text-sm font-bold kx-text">Drop 2 or more PDF files to merge in exact order</p>
        <p class="text-xs kx-muted">100% lossless vector merge — text &amp; graphics remain razor sharp</p>
        <input id="kpdf-mrg-input" type="file" accept="application/pdf" multiple hidden />
      </div>

      ${
        list.length
          ? `
        <div class="space-y-2">
          ${list
            .map(
              (f, idx) => `
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border kx-border bg-slate-50 px-3.5 py-2.5 dark:bg-[#0b1222]">
              <div class="min-w-0">
                <p class="truncate text-xs font-bold kx-text">#${idx + 1} · ${esc(f.name)}</p>
                <p class="font-mono text-[10px] kx-muted">${f.pageCount} page(s) · ${fmtBytes(f.size)}</p>
              </div>
              <div class="flex items-center gap-1">
                <button type="button" data-mrg="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="kpdf-btn-sec px-2 py-1 text-xs">↑</button>
                <button type="button" data-mrg="down" data-idx="${idx}" ${idx === list.length - 1 ? 'disabled' : ''} class="kpdf-btn-sec px-2 py-1 text-xs">↓</button>
                <button type="button" data-mrg="del" data-idx="${idx}" class="kpdf-btn-sec px-2 py-1 text-xs text-rose-600">✕</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <input id="kpdf-mrg-name" type="text" class="kpdf-input max-w-xs" value="klorix-merged.pdf" />
          <button type="button" id="kpdf-mrg-go" class="kpdf-btn-primary" ${list.length >= 2 ? '' : 'disabled'}>
            <i data-lucide="download" class="h-4 w-4"></i>
            <span>Merge &amp; Download PDF</span>
          </button>
        </div>`
          : ''
      }
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-mrg-drop'), document.getElementById('kpdf-mrg-input'), async (files) => {
    setStatus('Reading PDF files...', 30);
    const { PDFLib } = await ensurePdfLibs();
    for (const f of files) {
      try {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const d = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
        list.push({ id: `${Date.now()}_${Math.random()}`, name: f.name, bytes, pageCount: d.getPageCount(), size: f.size });
      } catch (err) {
        setStatus(`✕ Skipped ${f.name}: encrypted or invalid PDF.`, null, 'err');
      }
    }
    setStatus('');
    renderMergePanel(host);
    refreshIconsSafe();
  });

  host.querySelectorAll('[data-mrg]').forEach((btn) => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const act = btn.dataset.mrg;
      if (act === 'del') list.splice(idx, 1);
      else if (act === 'up' && idx > 0) [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
      else if (act === 'down' && idx < list.length - 1) [list[idx + 1], list[idx]] = [list[idx], list[idx + 1]];
      renderMergePanel(host);
      refreshIconsSafe();
    };
  });

  document.getElementById('kpdf-mrg-go')?.addEventListener('click', async () => {
    try {
      setStatus('Merging PDFs losslessly...', 45);
      const { PDFLib } = await ensurePdfLibs();
      const out = await PDFLib.PDFDocument.create();
      for (const f of list) {
        const src = await PDFLib.PDFDocument.load(f.bytes);
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
      }
      const saved = await out.save();
      const nameRaw = (document.getElementById('kpdf-mrg-name')?.value || 'klorix-merged.pdf').trim();
      const fname = nameRaw.toLowerCase().endsWith('.pdf') ? nameRaw : `${nameRaw}.pdf`;
      downloadBlob(new Blob([saved], { type: 'application/pdf' }), fname);
      setStatus(`✓ Merged ${list.length} PDFs (${fmtBytes(saved.byteLength)})!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Merge failed.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 4: SPLIT / ORGANIZE / ROTATE / DELETE PAGES
// ============================================================================
function renderSplitPanel(host) {
  const st = studioState.split;
  host.innerHTML = `
    <div class="space-y-4">
      <div id="kpdf-spl-drop" class="kpdf-drop">
        <i data-lucide="scissors" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
        <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a PDF to Split, Reorder, Rotate or Delete pages'}</p>
        <p class="text-xs kx-muted">Click any page thumbnail to select/deselect pages to extract</p>
        <input id="kpdf-spl-input" type="file" accept="application/pdf" hidden />
      </div>

      ${
        st.pages.length
          ? `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-2">
            <button type="button" id="kpdf-spl-all" class="kpdf-btn-sec">Select All</button>
            <button type="button" id="kpdf-spl-none" class="kpdf-btn-sec">Clear Selection</button>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="kpdf-spl-zip" class="kpdf-btn-sec">Split Every Page → ZIP</button>
            <button type="button" id="kpdf-spl-go" class="kpdf-btn-primary py-2 text-xs">Export Selected PDF</button>
          </div>
        </div>
        <div class="kpdf-thumb-grid">
          ${st.pages
            .map(
              (pg, idx) => `
            <div class="kpdf-thumb-card ${pg.selected ? 'is-selected' : ''}">
              <button type="button" data-spl-toggle="${idx}" class="relative flex h-36 w-full items-center justify-center overflow-hidden bg-slate-200/70 p-1.5 dark:bg-slate-900">
                <img src="${pg.thumb}" alt="Page ${pg.num}" class="max-h-full max-w-full object-contain transition-transform" style="transform:rotate(${pg.rot}deg)" />
                <span class="absolute left-1.5 top-1.5 rounded bg-slate-900/85 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">P${pg.num}</span>
                ${pg.selected ? '<span class="absolute right-1.5 top-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">✓</span>' : ''}
              </button>
              <div class="kpdf-thumb-actions">
                <button type="button" data-spl-act="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="kpdf-thumb-act-btn" title="Move left">←</button>
                <button type="button" data-spl-act="down" data-idx="${idx}" ${idx === st.pages.length - 1 ? 'disabled' : ''} class="kpdf-thumb-act-btn" title="Move right">→</button>
                <button type="button" data-spl-act="rot" data-idx="${idx}" class="kpdf-thumb-act-btn" title="Rotate 90°">↻</button>
                <button type="button" data-spl-act="del" data-idx="${idx}" class="kpdf-thumb-act-btn is-del" title="Delete page">✕</button>
              </div>
            </div>`,
            )
            .join('')}
        </div>`
          : ''
      }
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-spl-drop'), document.getElementById('kpdf-spl-input'), async (files) => {
    const f = files[0];
    if (!f) return;
    try {
      setStatus('Rendering page thumbnails...', 20);
      const { pdfjsLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      const pages = [];
      for (let i = 1; i <= doc.numPages; i++) {
        setStatus(`Thumbnail ${i}/${doc.numPages}...`, (i / doc.numPages) * 90);
        const pg = await doc.getPage(i);
        const vp = pg.getViewport({ scale: 0.35 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        pages.push({ num: i, thumb: c.toDataURL('image/jpeg', 0.72), rot: 0, selected: true });
      }
      st.file = f; st.name = f.name; st.bytes = bytes; st.pages = pages;
      setStatus(`✓ Loaded ${pages.length} page(s).`, 100, 'ok');
      renderSplitPanel(host);
      refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not load PDF.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-spl-all')?.addEventListener('click', () => { st.pages.forEach((p) => (p.selected = true)); renderSplitPanel(host); refreshIconsSafe(); });
  document.getElementById('kpdf-spl-none')?.addEventListener('click', () => { st.pages.forEach((p) => (p.selected = false)); renderSplitPanel(host); refreshIconsSafe(); });

  host.querySelectorAll('[data-spl-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const i = parseInt(btn.dataset.splToggle, 10);
      st.pages[i].selected = !st.pages[i].selected;
      renderSplitPanel(host);
      refreshIconsSafe();
    };
  });
  host.querySelectorAll('[data-spl-act]').forEach((btn) => {
    btn.onclick = () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const act = btn.dataset.splAct;
      if (act === 'del') st.pages.splice(idx, 1);
      else if (act === 'rot') st.pages[idx].rot = (st.pages[idx].rot + 90) % 360;
      else if (act === 'up' && idx > 0) [st.pages[idx - 1], st.pages[idx]] = [st.pages[idx], st.pages[idx - 1]];
      else if (act === 'down' && idx < st.pages.length - 1) [st.pages[idx + 1], st.pages[idx]] = [st.pages[idx], st.pages[idx + 1]];
      renderSplitPanel(host);
      refreshIconsSafe();
    };
  });

  document.getElementById('kpdf-spl-go')?.addEventListener('click', async () => {
    const picked = st.pages.filter((p) => p.selected);
    if (!picked.length) return setStatus('Select at least 1 page to export.', null, 'err');
    try {
      setStatus('Exporting organized PDF...', 50);
      const { PDFLib } = await ensurePdfLibs();
      const src = await PDFLib.PDFDocument.load(st.bytes);
      const out = await PDFLib.PDFDocument.create();
      for (const p of picked) {
        const [copied] = await out.copyPages(src, [p.num - 1]);
        if (p.rot) copied.setRotation(PDFLib.degrees((copied.getRotation().angle + p.rot) % 360));
        out.addPage(copied);
      }
      const saved = await out.save();
      downloadBlob(new Blob([saved], { type: 'application/pdf' }), `${st.name.replace(/\.pdf$/i, '')}-edited.pdf`);
      setStatus(`✓ Exported ${picked.length} page(s) (${fmtBytes(saved.byteLength)})!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Export failed.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-spl-zip')?.addEventListener('click', async () => {
    try {
      setStatus('Splitting every page into ZIP...', 25);
      const { PDFLib, JSZip } = await ensurePdfLibs();
      const src = await PDFLib.PDFDocument.load(st.bytes);
      const zip = new JSZip();
      const base = st.name.replace(/\.pdf$/i, '') || 'pdf';
      for (let i = 0; i < st.pages.length; i++) {
        const p = st.pages[i];
        const out = await PDFLib.PDFDocument.create();
        const [copied] = await out.copyPages(src, [p.num - 1]);
        if (p.rot) copied.setRotation(PDFLib.degrees((copied.getRotation().angle + p.rot) % 360));
        out.addPage(copied);
        zip.file(`${base}-page-${i + 1}.pdf`, await out.save());
      }
      downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}-split.zip`);
      setStatus(`✓ Split into ${st.pages.length} single-page PDFs inside ZIP!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Split failed.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 5: COMPRESS PDF (Adjustable quality + live savings meter)
// ============================================================================
function renderCompressPanel(host) {
  const st = studioState.compress;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_310px]">
      <div class="space-y-4">
        <div id="kpdf-cmp-drop" class="kpdf-drop">
          <i data-lucide="minimize-2" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
          <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a large PDF file here to compress'}</p>
          <p class="text-xs kx-muted">${st.size ? `Original size: ${fmtBytes(st.size)} · ${st.pageCount} page(s)` : 'Reduce file size cleanly for email, portals & WhatsApp'}</p>
          <input id="kpdf-cmp-input" type="file" accept="application/pdf" hidden />
        </div>
        ${
          st.result
            ? `
          <div class="rounded-xl border border-emerald-500/40 bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
              <span>Original: ${fmtBytes(st.size)} → Compressed: ${fmtBytes(st.result.size)}</span>
              <span class="rounded-lg bg-emerald-600 px-2.5 py-0.5 text-white">${st.result.savedPct > 0 ? `Saved ${st.result.savedPct}%` : 'Optimized'}</span>
            </div>
            <button type="button" id="kpdf-cmp-dl" class="kpdf-btn-primary mt-3 py-2 text-xs">Download Compressed PDF</button>
          </div>`
            : ''
        }
      </div>

      <div class="space-y-3.5 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Compression Level</h3>
        <div>
          <label class="kpdf-label" for="kpdf-cmp-preset">Preset</label>
          <select id="kpdf-cmp-preset" class="kpdf-select">
            <option value="light">Light — High Print Clarity</option>
            <option value="balanced" selected>Balanced — Best Quality / Size</option>
            <option value="strong">Strong — Smallest File Size</option>
          </select>
        </div>
        <button type="button" id="kpdf-cmp-go" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>
          <i data-lucide="zap" class="h-4 w-4"></i>
          <span>Compress PDF</span>
        </button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-cmp-drop'), document.getElementById('kpdf-cmp-input'), async (files) => {
    const f = files[0]; if (!f) return;
    try {
      const { pdfjsLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      st.file = f; st.name = f.name; st.bytes = bytes; st.size = f.size; st.pageCount = doc.numPages; st.result = null;
      renderCompressPanel(host); refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not read PDF.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-cmp-go')?.addEventListener('click', async () => {
    if (!st.bytes) return;
    try {
      const preset = document.getElementById('kpdf-cmp-preset')?.value || 'balanced';
      const scale = preset === 'light' ? 1.8 : preset === 'strong' ? 1.15 : 1.45;
      const q = preset === 'light' ? 0.80 : preset === 'strong' ? 0.48 : 0.65;
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Compressing page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const wMm = (vp.width / scale) * 0.352778;
        const hMm = (vp.height / scale) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [wMm, hMm], compress: true });
        else doc.addPage([wMm, hMm], orient);
        doc.addImage(c.toDataURL('image/jpeg', q), 'JPEG', 0, 0, wMm, hMm, undefined, 'FAST');
      }
      const blob = doc.output('blob');
      const savedPct = Math.round(((st.size - blob.size) / st.size) * 100);
      st.result = { blob, size: blob.size, savedPct };
      setStatus(`✓ Compression complete!`, 100, 'ok');
      renderCompressPanel(host); refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Compression failed.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-cmp-dl')?.addEventListener('click', () => {
    if (st.result?.blob) downloadBlob(st.result.blob, `${st.name.replace(/\.pdf$/i, '')}-compressed.pdf`);
  });
}

// ============================================================================
// PANEL 6: PROTECT / LOCK PDF WITH PASSWORD (Real Standard PDF Encryption)
// ============================================================================
function renderProtectPanel(host) {
  const st = studioState.protect;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div id="kpdf-lock-drop" class="kpdf-drop">
        <i data-lucide="lock" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
        <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a PDF file here to lock with a Password'}</p>
        <p class="text-xs kx-muted">${st.pageCount ? `${st.pageCount} page(s) ready to encrypt` : 'Real password prompt in Chrome, Adobe Acrobat, Edge & Mobile'}</p>
        <input id="kpdf-lock-input" type="file" accept="application/pdf" hidden />
      </div>
      <div class="space-y-3 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Password &amp; Permissions</h3>
        <div>
          <label class="kpdf-label" for="kpdf-lock-pw">Open Password (Required)</label>
          <input id="kpdf-lock-pw" type="password" class="kpdf-input" placeholder="Enter strong password" />
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-lock-pw2">Confirm Password</label>
          <input id="kpdf-lock-pw2" type="password" class="kpdf-input" placeholder="Re-enter password" />
        </div>
        <div class="space-y-1.5 text-xs font-semibold kx-text">
          <label class="flex items-center gap-2"><input id="kpdf-perm-print" type="checkbox" checked /> Allow Printing</label>
          <label class="flex items-center gap-2"><input id="kpdf-perm-copy" type="checkbox" /> Allow Copying Text</label>
        </div>
        <button type="button" id="kpdf-lock-go" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>
          <i data-lucide="shield" class="h-4 w-4"></i>
          <span>Lock &amp; Download PDF</span>
        </button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-lock-drop'), document.getElementById('kpdf-lock-input'), async (files) => {
    const f = files[0]; if (!f) return;
    try {
      const { pdfjsLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      st.file = f; st.name = f.name; st.bytes = bytes; st.pageCount = doc.numPages;
      renderProtectPanel(host); refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not read PDF.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-lock-go')?.addEventListener('click', async () => {
    const pw = (document.getElementById('kpdf-lock-pw')?.value || '').trim();
    const pw2 = (document.getElementById('kpdf-lock-pw2')?.value || '').trim();
    if (!pw) return setStatus('Enter a password first.', null, 'err');
    if (pw !== pw2) return setStatus('Passwords do not match.', null, 'err');
    const perms = [];
    if (document.getElementById('kpdf-perm-print')?.checked) perms.push('print');
    if (document.getElementById('kpdf-perm-copy')?.checked) perms.push('copy');

    try {
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Encrypting page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const wMm = (vp.width / 2.0) * 0.352778;
        const hMm = (vp.height / 2.0) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) {
          doc = new jsPDF({
            orientation: orient,
            unit: 'mm',
            format: [wMm, hMm],
            compress: true,
            encryption: { userPassword: pw, ownerPassword: `${pw}_klorix_admin`, userPermissions: perms },
          });
        } else {
          doc.addPage([wMm, hMm], orient);
        }
        doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, wMm, hMm);
      }
      const blob = doc.output('blob');
      downloadBlob(blob, `${st.name.replace(/\.pdf$/i, '')}-locked.pdf`);
      setStatus(`✓ Locked & downloaded (${fmtBytes(blob.size)})! Open requires your password.`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Encryption failed.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 7: UNLOCK PDF
// ============================================================================
function renderUnlockPanel(host) {
  const st = studioState.unlock;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div id="kpdf-unl-drop" class="kpdf-drop">
        <i data-lucide="unlock" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
        <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a password-protected PDF to unlock'}</p>
        <p class="text-xs kx-muted">Enter its current password to save a clean unlocked copy</p>
        <input id="kpdf-unl-input" type="file" accept="application/pdf" hidden />
      </div>
      <div class="space-y-3 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Current Password</h3>
        <input id="kpdf-unl-pw" type="password" class="kpdf-input" placeholder="Enter PDF password" />
        <button type="button" id="kpdf-unl-go" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>
          <i data-lucide="unlock" class="h-4 w-4"></i>
          <span>Unlock &amp; Download PDF</span>
        </button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-unl-drop'), document.getElementById('kpdf-unl-input'), async (files) => {
    const f = files[0]; if (!f) return;
    st.file = f; st.name = f.name; st.bytes = new Uint8Array(await f.arrayBuffer());
    renderUnlockPanel(host); refreshIconsSafe();
  });

  document.getElementById('kpdf-unl-go')?.addEventListener('click', async () => {
    const pw = (document.getElementById('kpdf-unl-pw')?.value || '').trim();
    if (!st.bytes || !pw) return setStatus('Upload PDF and enter its password.', null, 'err');
    try {
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice(), password: pw }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Unlocking page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const wMm = (vp.width / 2.0) * 0.352778;
        const hMm = (vp.height / 2.0) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [wMm, hMm], compress: true });
        else doc.addPage([wMm, hMm], orient);
        doc.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, wMm, hMm);
      }
      downloadBlob(doc.output('blob'), `${st.name.replace(/\.pdf$/i, '')}-unlocked.pdf`);
      setStatus(`✓ Unlocked ${pdf.numPages} page(s)!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ Incorrect password or invalid PDF.`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 8: TEXT → PDF (Full Bangla, Hindi, Arabic & English Unicode Support!)
// ============================================================================
function renderText2PdfPanel(host) {
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div class="space-y-3">
        <div>
          <label class="kpdf-label" for="kpdf-txt-title">Document Title (Optional)</label>
          <input id="kpdf-txt-title" type="text" class="kpdf-input" placeholder="e.g. Project Proposal / গল্প / Notes" />
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-txt-body">Text Content (Supports Bangla, English, Hindi &amp; Unicode)</label>
          <textarea id="kpdf-txt-body" class="kpdf-textarea min-h-[300px]" placeholder="Type or paste any text here... বাংলা, English, हिन्दी — সব ভাষাতেই একদম নিখুঁত PDF তৈরি হবে!"></textarea>
        </div>
      </div>
      <div class="space-y-3 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Document Settings</h3>
        <div>
          <label class="kpdf-label" for="kpdf-txt-size">Paper Size</label>
          <select id="kpdf-txt-size" class="kpdf-select">
            <option value="a4" selected>A4</option>
            <option value="letter">US Letter</option>
          </select>
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-txt-fsize">Font Size (px)</label>
          <input id="kpdf-txt-fsize" type="number" min="14" max="60" value="28" class="kpdf-input" />
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-txt-pw">Optional Password</label>
          <input id="kpdf-txt-pw" type="password" class="kpdf-input" placeholder="Leave blank for unlocked" />
        </div>
        <div>
          <label class="kpdf-label" for="kpdf-txt-fname">File Name</label>
          <input id="kpdf-txt-fname" type="text" class="kpdf-input" value="klorix-document.pdf" />
        </div>
        <button type="button" id="kpdf-txt-go" class="kpdf-btn-primary w-full">
          <i data-lucide="file-text" class="h-4 w-4"></i>
          <span>Generate PDF</span>
        </button>
      </div>
    </div>
  `;

  document.getElementById('kpdf-txt-go')?.addEventListener('click', async () => {
    const title = (document.getElementById('kpdf-txt-title')?.value || '').trim();
    const body = document.getElementById('kpdf-txt-body')?.value || '';
    if (!title && !body.trim()) return setStatus('Enter some text first.', null, 'err');
    try {
      setStatus('Rendering crisp Unicode typography...', 30);
      await document.fonts.ready;
      const { jsPDF } = await ensurePdfLibs();
      const fmt = document.getElementById('kpdf-txt-size')?.value || 'a4';
      const fontSize = Math.max(14, Math.min(60, Number(document.getElementById('kpdf-txt-fsize')?.value || 28)));
      const pw = (document.getElementById('kpdf-txt-pw')?.value || '').trim();
      const fnameRaw = (document.getElementById('kpdf-txt-fname')?.value || 'klorix-document.pdf').trim();
      const fname = fnameRaw.toLowerCase().endsWith('.pdf') ? fnameRaw : `${fnameRaw}.pdf`;

      // High-res A4/Letter canvas (1654×2339 px ≈ 200 DPI) so Bangla/Hindi/Arabic NEVER break!
      const cw = fmt === 'letter' ? 1700 : 1654;
      const ch = fmt === 'letter' ? 2200 : 2339;
      const margin = 120;
      const maxW = cw - margin * 2;
      const lh = Math.round(fontSize * 1.65);

      const measureC = document.createElement('canvas');
      const mctx = measureC.getContext('2d');
      mctx.font = `500 ${fontSize}px 'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif`;

      const wrapped = [];
      if (title) wrapped.push({ type: 'title', text: title });
      for (const rawLine of body.split('\n')) {
        if (!rawLine.trim()) {
          wrapped.push({ type: 'blank', text: '' });
          continue;
        }
        const words = rawLine.split(/\s+/);
        let cur = '';
        for (const w of words) {
          const test = cur ? `${cur} ${w}` : w;
          if (cur && mctx.measureText(test).width > maxW) {
            wrapped.push({ type: 'line', text: cur });
            cur = w;
          } else {
            cur = test;
          }
        }
        if (cur) wrapped.push({ type: 'line', text: cur });
      }

      const encOpt = pw
        ? { encryption: { userPassword: pw, ownerPassword: `${pw}_klorix_owner`, userPermissions: ['print'] } }
        : {};
      const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: fmt, compress: true, ...encOpt });
      const pwMm = doc.internal.pageSize.getWidth();
      const phMm = doc.internal.pageSize.getHeight();

      let pageCanvas = null;
      let pctx = null;
      let y = margin;
      let pageNum = 0;

      const startPage = () => {
        if (pageCanvas) {
          doc.addImage(pageCanvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, pwMm, phMm);
          doc.addPage(fmt, 'p');
        }
        pageNum++;
        pageCanvas = document.createElement('canvas');
        pageCanvas.width = cw;
        pageCanvas.height = ch;
        pctx = pageCanvas.getContext('2d');
        pctx.fillStyle = '#ffffff';
        pctx.fillRect(0, 0, cw, ch);
        y = margin;
      };

      startPage();
      for (const row of wrapped) {
        const needed = row.type === 'title' ? Math.round(fontSize * 2.2) : row.type === 'blank' ? Math.round(lh * 0.65) : lh;
        if (y + needed > ch - margin - 40) startPage();
        if (row.type === 'title') {
          pctx.font = `800 ${Math.round(fontSize * 1.45)}px 'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif`;
          pctx.fillStyle = '#0f172a';
          pctx.fillText(row.text, margin, y + Math.round(fontSize * 1.2));
          y += Math.round(fontSize * 1.9);
          pctx.fillStyle = '#dc2626';
          pctx.fillRect(margin, y, maxW, 4);
          y += Math.round(fontSize * 1.1);
        } else if (row.type === 'blank') {
          y += Math.round(lh * 0.65);
        } else {
          pctx.font = `500 ${fontSize}px 'Hind Siliguri','Plus Jakarta Sans',system-ui,sans-serif`;
          pctx.fillStyle = '#1e293b';
          pctx.fillText(row.text, margin, y + fontSize);
          y += lh;
        }
      }
      if (pageCanvas) doc.addImage(pageCanvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, pwMm, phMm);
      const blob = doc.output('blob');
      downloadBlob(blob, fname);
      setStatus(`✓ Created ${fname} (${pageNum} page(s), ${fmtBytes(blob.size)})!`, 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Text to PDF failed.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 9: INTERACTIVE VISUAL PDF EDITOR (No API Required!)
// Click/drag anywhere to add Text, Whiteout/Replace, Images/Logos, Draw/Sign, Highlight & Boxes
// ============================================================================
function renderEditPanel(host) {
  const st = studioState.edit;
  const pageItems = st.items[st.curPage] || [];
  const selectedItem = pageItems.find((it) => it.id === st.selectedId) || null;

  host.innerHTML = `
    <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
      <div class="min-w-0 space-y-3">
        ${
          !st.bytes
            ? `
          <div id="kpdf-ed-drop" class="kpdf-drop min-h-[300px]">
            <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 text-sm font-black tracking-wider text-white shadow-lg shadow-red-600/25">.PDF</div>
            <p class="mt-2 text-base font-extrabold kx-text">Upload Any PDF to Edit Visually</p>
            <p class="max-w-md text-xs kx-muted">Click anywhere to add Bangla/English text, whiteout &amp; replace mistakes, insert photos/logos/stamps, draw signatures, or highlight — <strong>100% Free, No API Needed!</strong></p>
            <input id="kpdf-ed-input" type="file" accept="application/pdf" hidden />
          </div>`
            : `
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/20 bg-slate-50 px-3 py-2 dark:bg-[#0b1222]">
            <div class="flex items-center gap-1.5">
              <button type="button" id="kpdf-ed-prev" class="kpdf-btn-sec px-2.5 py-1 text-xs" ${st.curPage <= 1 ? 'disabled' : ''}>←</button>
              <span class="px-1 font-mono text-xs font-bold kx-text">Page ${st.curPage} / ${st.pageCount}</span>
              <button type="button" id="kpdf-ed-next" class="kpdf-btn-sec px-2.5 py-1 text-xs" ${st.curPage >= st.pageCount ? 'disabled' : ''}>→</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" id="kpdf-ed-zout" class="kpdf-btn-sec px-2 py-1 text-xs" title="Zoom out">−</button>
              <span class="font-mono text-[11px] font-bold kx-muted">${Math.round(st.zoom * 100)}%</span>
              <button type="button" id="kpdf-ed-zin" class="kpdf-btn-sec px-2 py-1 text-xs" title="Zoom in">+</button>
              <button type="button" id="kpdf-ed-undo" class="kpdf-btn-sec py-1 text-xs" title="Undo last action">Undo</button>
              <button type="button" id="kpdf-ed-clear" class="kpdf-btn-sec py-1 text-xs text-red-600 dark:text-red-400">Clear Page</button>
              <button type="button" id="kpdf-ed-replace" class="kpdf-btn-sec py-1 text-xs">New PDF</button>
            </div>
          </div>
          <div class="max-h-[70vh] overflow-auto rounded-xl border kx-border bg-slate-200/80 p-3 text-center dark:bg-slate-900">
            <canvas id="kpdf-ed-canvas" class="mx-auto max-w-none rounded bg-white shadow-lg" style="touch-action:none; cursor:${st.mode === 'select' ? 'move' : 'crosshair'};"></canvas>
          </div>
          <p class="text-[11px] kx-subtle">
            ${
              st.mode === 'select'
                ? 'Drag any placed text, image, or box to move it. Drag the red corner square to resize.'
                : st.mode === 'text'
                  ? 'Click anywhere on the PDF page to place your text. Switch to Select/Move to drag or edit it.'
                  : st.mode === 'whiteout'
                    ? 'Click and drag over old text or typos to cover them cleanly with a solid box.'
                    : st.mode === 'image'
                      ? (st.pendingImage ? 'Click anywhere on the PDF page to place your uploaded image/logo.' : 'Upload an image/logo/signature on the right panel first.')
                      : st.mode === 'highlight' || st.mode === 'box'
                        ? 'Click and drag on the PDF page to draw the highlight / rectangle.'
                        : 'Draw freely anywhere on the PDF page to sign or annotate.'
            }
          </p>`
        }
      </div>

      <div class="space-y-3 rounded-xl border border-red-500/20 bg-slate-50/75 p-4 dark:bg-[#0b1222]">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-extrabold kx-text">Visual Editor Tools</h3>
          <span class="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">No API</span>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-ed-mode="select" class="kpdf-ed-tool-btn ${st.mode === 'select' ? 'is-active' : ''}">↖ Select / Move</button>
          <button type="button" data-ed-mode="text" class="kpdf-ed-tool-btn ${st.mode === 'text' ? 'is-active' : ''}">T+ Add Text</button>
          <button type="button" data-ed-mode="whiteout" class="kpdf-ed-tool-btn ${st.mode === 'whiteout' ? 'is-active' : ''}">▭ Whiteout Cover</button>
          <button type="button" data-ed-mode="image" class="kpdf-ed-tool-btn ${st.mode === 'image' ? 'is-active' : ''}">🖼 Add Image</button>
          <button type="button" data-ed-mode="draw" class="kpdf-ed-tool-btn ${st.mode === 'draw' ? 'is-active' : ''}">✎ Draw / Sign</button>
          <button type="button" data-ed-mode="highlight" class="kpdf-ed-tool-btn ${st.mode === 'highlight' ? 'is-active' : ''}">▰ Highlight</button>
          <button type="button" data-ed-mode="box" class="kpdf-ed-tool-btn col-span-2 ${st.mode === 'box' ? 'is-active' : ''}">□ Border Rectangle Box</button>
        </div>

        <hr class="border-slate-200 dark:border-slate-800" />

        ${
          st.mode === 'text' || (st.mode === 'select' && selectedItem?.type === 'text')
            ? `
          <div class="space-y-2.5">
            <div>
              <label class="kpdf-label">${selectedItem?.type === 'text' && st.mode === 'select' ? 'Edit Selected Text' : 'New Text (Bangla / English)'}</label>
              <textarea id="kpdf-ed-txt" rows="2" class="kpdf-textarea">${esc(selectedItem?.type === 'text' && st.mode === 'select' ? selectedItem.text : st.textValue)}</textarea>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="kpdf-label">Font Size</label>
                <input id="kpdf-ed-tsize" type="number" min="10" max="140" value="${selectedItem?.type === 'text' && st.mode === 'select' ? selectedItem.size : st.textSize}" class="kpdf-input" />
              </div>
              <div>
                <label class="kpdf-label">Text Color</label>
                <input id="kpdf-ed-tcol" type="color" value="${selectedItem?.type === 'text' && st.mode === 'select' ? selectedItem.color : st.textColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 items-end">
              <label class="flex h-[38px] items-center gap-2 rounded-lg border kx-border bg-white px-2.5 text-xs font-semibold kx-text dark:bg-slate-900">
                <input id="kpdf-ed-tbold" type="checkbox" ${(selectedItem?.type === 'text' && st.mode === 'select' ? selectedItem.bold : st.textBold) ? 'checked' : ''} /> Bold
              </label>
              <label class="flex h-[38px] items-center gap-2 rounded-lg border kx-border bg-white px-2.5 text-xs font-semibold kx-text dark:bg-slate-900">
                <input id="kpdf-ed-tbg" type="checkbox" ${(selectedItem?.type === 'text' && st.mode === 'select' ? selectedItem.bg : st.textBg) ? 'checked' : ''} /> White BG
              </label>
            </div>
          </div>`
            : ''
        }

        ${
          st.mode === 'image'
            ? `
          <div class="space-y-2">
            <label class="kpdf-label">Upload Image / Logo / Scanned Sign</label>
            <input id="kpdf-ed-imgfile" type="file" accept="image/*" class="block w-full text-xs kx-muted file:mr-2 file:rounded-lg file:border-0 file:bg-red-600 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-red-700" />
            ${st.pendingImage ? `<div class="rounded-lg border kx-border bg-white p-2 text-center dark:bg-slate-900"><img src="${st.pendingImage.dataUrl}" class="mx-auto max-h-20 object-contain" /><p class="mt-1 text-[10px] font-semibold text-emerald-600">Ready — click anywhere on the PDF!</p></div>` : ''}
          </div>`
            : ''
        }

        ${
          st.mode === 'whiteout'
            ? `
          <div>
            <label class="kpdf-label">Cover Color (Whiteout)</label>
            <input id="kpdf-ed-wcol" type="color" value="${st.whiteoutColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
          </div>`
            : ''
        }

        ${
          st.mode === 'highlight'
            ? `
          <div>
            <label class="kpdf-label">Highlight Color</label>
            <input id="kpdf-ed-hcol" type="color" value="${st.highlightColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
          </div>`
            : ''
        }

        ${
          st.mode === 'box'
            ? `
          <div>
            <label class="kpdf-label">Border Color</label>
            <input id="kpdf-ed-bcol" type="color" value="${st.boxColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
          </div>`
            : ''
        }

        ${
          st.mode === 'draw'
            ? `
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="kpdf-label">Pen Color</label>
              <input id="kpdf-ed-dcol" type="color" value="${st.drawColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
            </div>
            <div>
              <label class="kpdf-label">Thickness</label>
              <input id="kpdf-ed-dw" type="number" min="1" max="24" value="${st.drawWidth}" class="kpdf-input" />
            </div>
          </div>`
            : ''
        }

        ${
          selectedItem
            ? `
          <button type="button" id="kpdf-ed-del-item" class="kpdf-btn-sec w-full border-red-400 text-red-600 dark:text-red-400">
            Delete Selected Item
          </button>`
            : ''
        }

        <div class="rounded-lg border kx-border bg-white/80 px-3 py-2 text-[11px] kx-muted dark:bg-slate-900/70">
          Page ${st.curPage}: <strong>${pageItems.length}</strong> overlay(s), <strong>${(st.strokes[st.curPage] || []).length}</strong> drawing(s)
        </div>

        <button type="button" id="kpdf-ed-save" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>
          <i data-lucide="download" class="h-4 w-4"></i>
          <span>Export Edited PDF</span>
        </button>
      </div>
    </div>
  `;

  if (!st.bytes) {
    wireDropZone(document.getElementById('kpdf-ed-drop'), document.getElementById('kpdf-ed-input'), async (files) => {
      const f = files[0]; if (!f) return;
      try {
        setStatus('Loading PDF for editing...', 35);
        const { pdfjsLib } = await ensurePdfLibs();
        const bytes = new Uint8Array(await f.arrayBuffer());
        const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
        st.file = f; st.name = f.name; st.bytes = bytes; st.pageCount = doc.numPages; st.curPage = 1;
        st.items = {}; st.strokes = {}; st.selectedId = null; st.cachedPages = {}; st.zoom = 1.0;
        setStatus('');
        renderEditPanel(host);
        refreshIconsSafe();
      } catch (err) {
        setStatus(`✕ ${err?.message || 'Could not load PDF.'}`, null, 'err');
      }
    });
    return;
  }

  const getBasePageCanvas = async (pageNum, scale = 1.5) => {
    if (scale === 1.5 && st.cachedPages[pageNum]) return st.cachedPages[pageNum];
    const { pdfjsLib } = await ensurePdfLibs();
    const doc = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
    const page = await doc.getPage(pageNum);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width);
    c.height = Math.round(vp.height);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    if (scale === 1.5) st.cachedPages[pageNum] = c;
    return c;
  };

  let curDraft = null;
  const paintEdCanvas = async () => {
    const canvas = document.getElementById('kpdf-ed-canvas');
    if (!canvas) return;
    const base = await getBasePageCanvas(st.curPage, 1.5);
    canvas.width = base.width;
    canvas.height = base.height;
    const wrapW = Math.max(300, (canvas.parentElement?.clientWidth || 720) - 28);
    canvas.style.width = `${Math.round(Math.min(wrapW, base.width * 0.9) * st.zoom)}px`;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    drawVisualEdLayers(ctx, canvas.width, canvas.height, st.curPage, st, { showSelection: true, draft: curDraft });
  };
  void paintEdCanvas();

  host.querySelectorAll('[data-ed-mode]').forEach((b) => {
    b.onclick = () => {
      st.mode = b.dataset.edMode;
      renderEditPanel(host);
      refreshIconsSafe();
    };
  });

  const applySelectedTextEdit = (patch) => {
    const cur = (st.items[st.curPage] || []).find((it) => it.id === st.selectedId && it.type === 'text');
    if (cur && st.mode === 'select') {
      Object.assign(cur, patch);
      void paintEdCanvas();
    }
  };
  document.getElementById('kpdf-ed-txt')?.addEventListener('input', (e) => {
    st.textValue = e.target.value;
    applySelectedTextEdit({ text: e.target.value });
  });
  document.getElementById('kpdf-ed-tsize')?.addEventListener('input', (e) => {
    const v = Math.max(10, Math.min(140, Number(e.target.value || 28)));
    st.textSize = v;
    applySelectedTextEdit({ size: v });
  });
  document.getElementById('kpdf-ed-tcol')?.addEventListener('input', (e) => {
    st.textColor = e.target.value;
    applySelectedTextEdit({ color: e.target.value });
  });
  document.getElementById('kpdf-ed-tbold')?.addEventListener('change', (e) => {
    st.textBold = e.target.checked;
    applySelectedTextEdit({ bold: e.target.checked });
  });
  document.getElementById('kpdf-ed-tbg')?.addEventListener('change', (e) => {
    const bg = e.target.checked ? '#ffffff' : '';
    st.textBg = bg;
    applySelectedTextEdit({ bg });
  });
  document.getElementById('kpdf-ed-wcol')?.addEventListener('input', (e) => { st.whiteoutColor = e.target.value; });
  document.getElementById('kpdf-ed-hcol')?.addEventListener('input', (e) => { st.highlightColor = e.target.value; });
  document.getElementById('kpdf-ed-bcol')?.addEventListener('input', (e) => { st.boxColor = e.target.value; });
  document.getElementById('kpdf-ed-dcol')?.addEventListener('input', (e) => { st.drawColor = e.target.value; });
  document.getElementById('kpdf-ed-dw')?.addEventListener('input', (e) => { st.drawWidth = Number(e.target.value || 4); });

  document.getElementById('kpdf-ed-imgfile')?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const img = await loadImageEl(dataUrl);
      st.pendingImage = { dataUrl, img, natW: img.naturalWidth, natH: img.naturalHeight };
      renderEditPanel(host);
      refreshIconsSafe();
    };
    reader.readAsDataURL(f);
  });

  document.getElementById('kpdf-ed-del-item')?.addEventListener('click', () => {
    if (!st.selectedId) return;
    st.items[st.curPage] = (st.items[st.curPage] || []).filter((it) => it.id !== st.selectedId);
    st.selectedId = null;
    renderEditPanel(host);
    refreshIconsSafe();
  });

  document.getElementById('kpdf-ed-prev')?.addEventListener('click', () => { if (st.curPage > 1) { st.curPage--; st.selectedId = null; renderEditPanel(host); refreshIconsSafe(); } });
  document.getElementById('kpdf-ed-next')?.addEventListener('click', () => { if (st.curPage < st.pageCount) { st.curPage++; st.selectedId = null; renderEditPanel(host); refreshIconsSafe(); } });
  document.getElementById('kpdf-ed-zout')?.addEventListener('click', () => { st.zoom = Math.max(0.5, Number((st.zoom - 0.15).toFixed(2))); renderEditPanel(host); refreshIconsSafe(); });
  document.getElementById('kpdf-ed-zin')?.addEventListener('click', () => { st.zoom = Math.min(2.2, Number((st.zoom + 0.15).toFixed(2))); renderEditPanel(host); refreshIconsSafe(); });
  document.getElementById('kpdf-ed-undo')?.addEventListener('click', () => {
    const arr = st.items[st.curPage] || [];
    const str = st.strokes[st.curPage] || [];
    if (st.mode === 'draw' && str.length) str.pop();
    else if (arr.length) arr.pop();
    else if (str.length) str.pop();
    st.selectedId = null;
    renderEditPanel(host);
    refreshIconsSafe();
  });
  document.getElementById('kpdf-ed-clear')?.addEventListener('click', () => {
    delete st.items[st.curPage];
    delete st.strokes[st.curPage];
    st.selectedId = null;
    renderEditPanel(host);
    refreshIconsSafe();
  });
  document.getElementById('kpdf-ed-replace')?.addEventListener('click', () => {
    st.bytes = null; st.name = ''; st.cachedPages = {}; st.selectedId = null;
    renderEditPanel(host);
    refreshIconsSafe();
  });

  const canvas = document.getElementById('kpdf-ed-canvas');
  if (canvas) {
    let dragState = null;
    const getNorm = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
        y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
      };
    };
    const hitItem = (pt) => {
      const list = st.items[st.curPage] || [];
      const ctx = canvas.getContext('2d');
      for (let i = list.length - 1; i >= 0; i--) {
        const it = list[i];
        const b = measureVisualItemBox(ctx, canvas.width, canvas.height, it);
        const nx = b.x / canvas.width;
        const ny = b.y / canvas.height;
        const nw = b.w / canvas.width;
        const nh = b.h / canvas.height;
        const hSizeX = 18 / canvas.getBoundingClientRect().width;
        const hSizeY = 18 / canvas.getBoundingClientRect().height;
        if (Math.abs(pt.x - (nx + nw)) <= hSizeX && Math.abs(pt.y - (ny + nh)) <= hSizeY) {
          return { item: it, kind: 'resize' };
        }
        if (pt.x >= nx && pt.x <= nx + nw && pt.y >= ny && pt.y <= ny + nh) {
          return { item: it, kind: 'move' };
        }
      }
      return null;
    };

    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture?.(e.pointerId);
      const pt = getNorm(e);
      st.items[st.curPage] = st.items[st.curPage] || [];
      if (st.mode === 'select') {
        const hit = hitItem(pt);
        if (hit) {
          st.selectedId = hit.item.id;
          dragState = {
            kind: hit.kind,
            item: hit.item,
            startX: pt.x, startY: pt.y,
            origX: hit.item.x, origY: hit.item.y,
            origW: hit.item.w || 0.2, origH: hit.item.h || 0.08,
            origSize: hit.item.size || 28,
          };
        } else {
          st.selectedId = null;
        }
        void paintEdCanvas();
        return;
      }
      if (st.mode === 'text') {
        if (!st.textValue.trim()) return;
        const it = {
          id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'text', x: pt.x, y: pt.y,
          text: st.textValue, size: st.textSize, bold: st.textBold,
          color: st.textColor, bg: st.textBg,
        };
        st.items[st.curPage].push(it);
        st.selectedId = it.id;
        void paintEdCanvas();
        return;
      }
      if (st.mode === 'image') {
        if (!st.pendingImage) {
          setStatus('Upload an image/logo/signature on the right panel first.', null, 'err');
          return;
        }
        const ratio = st.pendingImage.natH / Math.max(1, st.pendingImage.natW);
        const w = 0.22;
        const h = w * ratio * (canvas.width / canvas.height);
        const it = {
          id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'image', x: Math.max(0, pt.x - w / 2), y: Math.max(0, pt.y - h / 2),
          w, h, src: st.pendingImage.dataUrl, img: st.pendingImage.img,
        };
        st.items[st.curPage].push(it);
        st.selectedId = it.id;
        st.mode = 'select';
        renderEditPanel(host);
        refreshIconsSafe();
        return;
      }
      if (st.mode === 'whiteout' || st.mode === 'highlight' || st.mode === 'box') {
        curDraft = {
          type: st.mode,
          x: pt.x, y: pt.y, w: 0, h: 0,
          color: st.mode === 'whiteout' ? st.whiteoutColor : st.mode === 'highlight' ? st.highlightColor : st.boxColor,
        };
        dragState = { kind: 'draft', startX: pt.x, startY: pt.y };
        return;
      }
      if (st.mode === 'draw') {
        const stroke = { color: st.drawColor, width: st.drawWidth, pts: [pt] };
        st.strokes[st.curPage] = st.strokes[st.curPage] || [];
        st.strokes[st.curPage].push(stroke);
        dragState = { kind: 'draw', stroke };
      }
    };

    canvas.onpointermove = (e) => {
      if (!dragState) return;
      const pt = getNorm(e);
      if (dragState.kind === 'move') {
        dragState.item.x = Math.max(0, Math.min(0.96, dragState.origX + (pt.x - dragState.startX)));
        dragState.item.y = Math.max(0, Math.min(0.96, dragState.origY + (pt.y - dragState.startY)));
        void paintEdCanvas();
      } else if (dragState.kind === 'resize') {
        if (dragState.item.type === 'text') {
          const delta = (pt.x - dragState.startX) * 140;
          dragState.item.size = Math.max(10, Math.min(140, Math.round(dragState.origSize + delta)));
        } else {
          dragState.item.w = Math.max(0.03, dragState.origW + (pt.x - dragState.startX));
          dragState.item.h = Math.max(0.02, dragState.origH + (pt.y - dragState.startY));
        }
        void paintEdCanvas();
      } else if (dragState.kind === 'draft' && curDraft) {
        curDraft.x = Math.min(dragState.startX, pt.x);
        curDraft.y = Math.min(dragState.startY, pt.y);
        curDraft.w = Math.abs(pt.x - dragState.startX);
        curDraft.h = Math.abs(pt.y - dragState.startY);
        void paintEdCanvas();
      } else if (dragState.kind === 'draw' && dragState.stroke) {
        dragState.stroke.pts.push(pt);
        void paintEdCanvas();
      }
    };

    canvas.onpointerup = () => {
      if (dragState?.kind === 'draft' && curDraft && curDraft.w > 0.01 && curDraft.h > 0.01) {
        const it = { id: `ed_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ...curDraft };
        st.items[st.curPage] = st.items[st.curPage] || [];
        st.items[st.curPage].push(it);
        st.selectedId = it.id;
      }
      const needReRender = dragState?.kind === 'move' || dragState?.kind === 'resize' || dragState?.kind === 'draft';
      curDraft = null;
      dragState = null;
      if (needReRender) {
        renderEditPanel(host);
        refreshIconsSafe();
      }
    };
  }

  document.getElementById('kpdf-ed-save')?.addEventListener('click', async () => {
    try {
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Exporting edited page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        drawVisualEdLayers(ctx, c.width, c.height, i, st, { showSelection: false });
        const wMm = (vp.width / 2.0) * 0.352778;
        const hMm = (vp.height / 2.0) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [wMm, hMm], compress: true });
        else doc.addPage([wMm, hMm], orient);
        doc.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, wMm, hMm);
      }
      downloadBlob(doc.output('blob'), `${st.name.replace(/\.pdf$/i, '')}-edited.pdf`);
      setStatus('✓ Edited PDF downloaded cleanly!', 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Export failed.'}`, null, 'err');
    }
  });
}

function measureVisualItemBox(ctx, w, h, it) {
  if (it.type === 'text') {
    const px = Math.round((it.size || 28) * (w / 800));
    ctx.font = `${it.bold ? 700 : 500} ${px}px 'Hind Siliguri','Plus Jakarta Sans',sans-serif`;
    const lines = String(it.text || '').split('\n');
    const maxLineW = Math.max(40, ...lines.map((l) => ctx.measureText(l).width));
    const lh = px * 1.3;
    return { x: it.x * w, y: it.y * h, w: maxLineW + (it.bg ? 14 : 4), h: lines.length * lh + (it.bg ? 8 : 2), px, lh, lines };
  }
  return { x: it.x * w, y: it.y * h, w: (it.w || 0.2) * w, h: (it.h || 0.1) * h };
}

function drawVisualEdLayers(ctx, w, h, pageNum, st, { showSelection = false, draft = null } = {}) {
  const list = st.items[pageNum] || [];
  const all = draft ? [...list, draft] : list;
  for (const it of all) {
    ctx.save();
    if (it.type === 'whiteout') {
      ctx.fillStyle = it.color || '#ffffff';
      ctx.fillRect(it.x * w, it.y * h, it.w * w, it.h * h);
    } else if (it.type === 'highlight') {
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = it.color || '#facc15';
      ctx.fillRect(it.x * w, it.y * h, it.w * w, it.h * h);
    } else if (it.type === 'box') {
      ctx.strokeStyle = it.color || '#dc2626';
      ctx.lineWidth = Math.max(2, Math.round(3 * (w / 800)));
      ctx.strokeRect(it.x * w, it.y * h, it.w * w, it.h * h);
    } else if (it.type === 'image' && it.img) {
      ctx.drawImage(it.img, it.x * w, it.y * h, it.w * w, it.h * h);
    } else if (it.type === 'text') {
      const m = measureVisualItemBox(ctx, w, h, it);
      if (it.bg) {
        ctx.fillStyle = it.bg;
        ctx.fillRect(m.x - 4, m.y - 2, m.w, m.h);
      }
      ctx.font = `${it.bold ? 700 : 500} ${m.px}px 'Hind Siliguri','Plus Jakarta Sans',sans-serif`;
      ctx.fillStyle = it.color || '#0f172a';
      ctx.textBaseline = 'top';
      m.lines.forEach((line, idx) => ctx.fillText(line, m.x + (it.bg ? 3 : 0), m.y + idx * m.lh + (it.bg ? 2 : 0)));
    }
    if (showSelection && it.id && it.id === st.selectedId) {
      const m = measureVisualItemBox(ctx, w, h, it);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(m.x - 4, m.y - 4, m.w + 8, m.h + 8);
      ctx.setLineDash([]);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(m.x + m.w - 3, m.y + m.h - 3, 12, 12);
    }
    ctx.restore();
  }
  const strs = st.strokes[pageNum] || [];
  for (const s of strs) {
    if (s.pts.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width * (w / 800);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.pts[0].x * w, s.pts[0].y * h);
    for (let k = 1; k < s.pts.length; k++) ctx.lineTo(s.pts[k].x * w, s.pts[k].y * h);
    ctx.stroke();
    ctx.restore();
  }
}

// ============================================================================
// PANEL 10: DEDICATED WATERMARK & PAGE NUMBERS
// ============================================================================
function renderWatermarkPanel(host) {
  const st = studioState.watermark;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="space-y-4">
        <div id="kpdf-wm-drop" class="kpdf-drop">
          <i data-lucide="stamp" class="h-8 w-8 text-red-600 dark:text-red-400"></i>
          <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a PDF to Stamp Watermark & Page Numbers'}</p>
          <p class="text-xs kx-muted">${st.pageCount ? `${st.pageCount} page(s) loaded` : 'Supports Bangla, English, diagonal or tiled pattern watermarks'}</p>
          <input id="kpdf-wm-input" type="file" accept="application/pdf" hidden />
        </div>
        <div class="rounded-xl border kx-border bg-slate-50/70 p-4 text-xs kx-muted dark:bg-[#0b1222]">
          <p class="font-bold kx-text">Tip</p>
          <p class="mt-1">Add a single bold diagonal watermark like <strong>CONFIDENTIAL</strong> or turn on <strong>Tiled Pattern</strong> to protect invoices, certificates, or proposals across every page.</p>
        </div>
      </div>

      <div class="space-y-3 rounded-xl border border-red-500/20 bg-slate-50/75 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Watermark &amp; Numbering</h3>
        <div>
          <label class="kpdf-label">Watermark Text (Optional)</label>
          <input id="kpdf-wm-text" type="text" class="kpdf-input" value="${esc(st.text)}" placeholder="CONFIDENTIAL / KLORIX" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="kpdf-label">Color</label>
            <input id="kpdf-wm-col" type="color" value="${st.color}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
          </div>
          <div>
            <label class="kpdf-label">Font Size</label>
            <input id="kpdf-wm-size" type="number" min="18" max="160" value="${st.size}" class="kpdf-input" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="kpdf-label">Opacity (${Math.round(st.opacity * 100)}%)</label>
            <input id="kpdf-wm-op" type="range" min="0.06" max="0.8" step="0.02" value="${st.opacity}" class="w-full accent-red-600" />
          </div>
          <div>
            <label class="kpdf-label">Angle (${st.angle}°)</label>
            <input id="kpdf-wm-ang" type="range" min="-60" max="60" step="5" value="${st.angle}" class="w-full accent-red-600" />
          </div>
        </div>
        <label class="flex items-center gap-2 text-xs font-semibold kx-text">
          <input id="kpdf-wm-tile" type="checkbox" ${st.tiled ? 'checked' : ''} /> Tiled repeating watermark
        </label>
        <hr class="border-slate-200 dark:border-slate-800" />
        <label class="flex items-center gap-2 text-xs font-semibold kx-text">
          <input id="kpdf-wm-pnum" type="checkbox" ${st.pageNums ? 'checked' : ''} /> Add Page Numbers (1 / N)
        </label>
        <select id="kpdf-wm-pos" class="kpdf-select">
          <option value="bottom-center" ${st.numPos === 'bottom-center' ? 'selected' : ''}>Bottom Center</option>
          <option value="bottom-right" ${st.numPos === 'bottom-right' ? 'selected' : ''}>Bottom Right</option>
          <option value="top-right" ${st.numPos === 'top-right' ? 'selected' : ''}>Top Right</option>
        </select>
        <button type="button" id="kpdf-wm-go" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>Apply &amp; Download PDF</button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-wm-drop'), document.getElementById('kpdf-wm-input'), async (files) => {
    const f = files[0]; if (!f) return;
    try {
      const { pdfjsLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      st.file = f; st.name = f.name; st.bytes = bytes; st.pageCount = doc.numPages;
      setStatus(`✓ Loaded ${doc.numPages} page(s).`, 100, 'ok');
      renderWatermarkPanel(host);
      refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not load PDF.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-wm-text')?.addEventListener('input', (e) => { st.text = e.target.value; });
  document.getElementById('kpdf-wm-col')?.addEventListener('input', (e) => { st.color = e.target.value; });
  document.getElementById('kpdf-wm-size')?.addEventListener('input', (e) => { st.size = Number(e.target.value || 68); });
  document.getElementById('kpdf-wm-op')?.addEventListener('input', (e) => { st.opacity = Number(e.target.value); });
  document.getElementById('kpdf-wm-ang')?.addEventListener('input', (e) => { st.angle = Number(e.target.value); });
  document.getElementById('kpdf-wm-tile')?.addEventListener('change', (e) => { st.tiled = e.target.checked; });
  document.getElementById('kpdf-wm-pnum')?.addEventListener('change', (e) => { st.pageNums = e.target.checked; });
  document.getElementById('kpdf-wm-pos')?.addEventListener('change', (e) => { st.numPos = e.target.value; });

  document.getElementById('kpdf-wm-go')?.addEventListener('click', async () => {
    try {
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Stamping page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        if (st.text.trim()) {
          ctx.save();
          ctx.globalAlpha = st.opacity;
          ctx.fillStyle = st.color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const px = Math.round(st.size * (c.width / 800));
          ctx.font = `800 ${px}px 'Hind Siliguri','Plus Jakarta Sans',sans-serif`;
          if (st.tiled) {
            for (let y = 0; y < c.height + 240; y += Math.max(260, px * 3.8)) {
              for (let x = 0; x < c.width + 240; x += Math.max(360, px * 5.2)) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate((st.angle * Math.PI) / 180);
                ctx.fillText(st.text.trim(), 0, 0);
                ctx.restore();
              }
            }
          } else {
            ctx.translate(c.width / 2, c.height / 2);
            ctx.rotate((st.angle * Math.PI) / 180);
            ctx.fillText(st.text.trim(), 0, 0);
          }
          ctx.restore();
        }
        if (st.pageNums) {
          ctx.save();
          ctx.font = `700 ${Math.round(c.width * 0.02)}px 'Plus Jakarta Sans',sans-serif`;
          ctx.fillStyle = '#334155';
          const label = `Page ${i} of ${pdf.numPages}`;
          if (st.numPos === 'bottom-right') { ctx.textAlign = 'right'; ctx.fillText(label, c.width - 44, c.height - 32); }
          else if (st.numPos === 'top-right') { ctx.textAlign = 'right'; ctx.fillText(label, c.width - 44, 42); }
          else { ctx.textAlign = 'center'; ctx.fillText(label, c.width / 2, c.height - 32); }
          ctx.restore();
        }
        const wMm = (vp.width / 2.0) * 0.352778;
        const hMm = (vp.height / 2.0) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [wMm, hMm], compress: true });
        else doc.addPage([wMm, hMm], orient);
        doc.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, wMm, hMm);
      }
      downloadBlob(doc.output('blob'), `${st.name.replace(/\.pdf$/i, '')}-watermarked.pdf`);
      setStatus('✓ Watermarked PDF ready!', 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Failed.'}`, null, 'err');
    }
  });
}

// ============================================================================
// PANEL 11: EXTRACT TEXT (PDF → TXT) & EDIT PDF METADATA
// ============================================================================
function renderExtractPanel(host) {
  const st = studioState.extract;
  host.innerHTML = `
    <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="space-y-4">
        <div id="kpdf-ext-drop" class="kpdf-drop">
          <i data-lucide="file-search" class="h-8 w-8 text-red-600 dark:text-red-400"></i>
          <p class="text-sm font-bold kx-text">${st.name ? esc(st.name) : 'Drop a PDF to Extract Text & Edit Properties'}</p>
          <p class="text-xs kx-muted">${st.pageCount ? `${st.pageCount} page(s) · Text extracted locally` : 'Copy all selectable text or download as a clean .txt file'}</p>
          <input id="kpdf-ext-input" type="file" accept="application/pdf" hidden />
        </div>
        <div>
          <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label class="kpdf-label mb-0">Extracted Text</label>
            <div class="flex gap-2">
              <button type="button" id="kpdf-ext-copy" class="kpdf-btn-sec py-1 text-xs" ${st.text ? '' : 'disabled'}>Copy Text</button>
              <button type="button" id="kpdf-ext-dl" class="kpdf-btn-sec py-1 text-xs" ${st.text ? '' : 'disabled'}>Download .TXT</button>
            </div>
          </div>
          <textarea id="kpdf-ext-area" class="kpdf-textarea min-h-[260px] font-mono text-xs" placeholder="Upload a PDF above to extract all selectable text...">${esc(st.text)}</textarea>
        </div>
      </div>

      <div class="space-y-3 rounded-xl border border-red-500/20 bg-slate-50/75 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">PDF Metadata Editor</h3>
        <div>
          <label class="kpdf-label">Title</label>
          <input id="kpdf-meta-title" type="text" class="kpdf-input" value="${esc(st.title)}" placeholder="Document Title" />
        </div>
        <div>
          <label class="kpdf-label">Author</label>
          <input id="kpdf-meta-author" type="text" class="kpdf-input" value="${esc(st.author)}" placeholder="Author Name" />
        </div>
        <div>
          <label class="kpdf-label">Subject</label>
          <input id="kpdf-meta-subj" type="text" class="kpdf-input" value="${esc(st.subject)}" placeholder="Subject / Topic" />
        </div>
        <div>
          <label class="kpdf-label">Keywords (comma separated)</label>
          <input id="kpdf-meta-kw" type="text" class="kpdf-input" value="${esc(st.keywords)}" placeholder="pdf, invoice, klorix" />
        </div>
        <button type="button" id="kpdf-meta-save" class="kpdf-btn-primary w-full" ${st.bytes ? '' : 'disabled'}>Save Metadata &amp; Export PDF</button>
      </div>
    </div>
  `;

  wireDropZone(document.getElementById('kpdf-ext-drop'), document.getElementById('kpdf-ext-input'), async (files) => {
    const f = files[0]; if (!f) return;
    try {
      setStatus('Extracting text & metadata...', 25);
      const { pdfjsLib, PDFLib } = await ensurePdfLibs();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      let out = '';
      for (let i = 1; i <= doc.numPages; i++) {
        setStatus(`Reading page ${i}/${doc.numPages}...`, 25 + (i / doc.numPages) * 65);
        const pg = await doc.getPage(i);
        const tc = await pg.getTextContent();
        out += `--- Page ${i} ---\n` + tc.items.map((it) => it.str).join(' ') + '\n\n';
      }
      const pdoc = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
      st.file = f; st.name = f.name; st.bytes = bytes; st.pageCount = doc.numPages;
      st.text = out.trim();
      st.title = pdoc.getTitle() || '';
      st.author = pdoc.getAuthor() || '';
      st.subject = pdoc.getSubject() || '';
      st.keywords = pdoc.getKeywords() || '';
      setStatus(`✓ Extracted text from ${doc.numPages} page(s).`, 100, 'ok');
      renderExtractPanel(host);
      refreshIconsSafe();
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Could not read PDF.'}`, null, 'err');
    }
  });

  document.getElementById('kpdf-ext-copy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(st.text);
      setStatus('✓ Copied extracted text to clipboard!', 100, 'ok');
    } catch {
      setStatus('Select the text box and press Ctrl+C.', null, 'err');
    }
  });
  document.getElementById('kpdf-ext-dl')?.addEventListener('click', () => {
    downloadBlob(new Blob([st.text], { type: 'text/plain;charset=utf-8' }), `${st.name.replace(/\.pdf$/i, '')}.txt`);
  });
  document.getElementById('kpdf-meta-save')?.addEventListener('click', async () => {
    try {
      const { PDFLib } = await ensurePdfLibs();
      const pdoc = await PDFLib.PDFDocument.load(st.bytes);
      pdoc.setTitle(document.getElementById('kpdf-meta-title')?.value || '');
      pdoc.setAuthor(document.getElementById('kpdf-meta-author')?.value || '');
      pdoc.setSubject(document.getElementById('kpdf-meta-subj')?.value || '');
      const kw = (document.getElementById('kpdf-meta-kw')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      pdoc.setKeywords(kw);
      const saved = await pdoc.save();
      downloadBlob(new Blob([saved], { type: 'application/pdf' }), `${st.name.replace(/\.pdf$/i, '')}-updated.pdf`);
      setStatus('✓ Updated PDF metadata & downloaded!', 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Metadata save failed.'}`, null, 'err');
    }
  });
}

function renderActiveTab() {
  const host = document.getElementById('kpdf-panel-host');
  if (!host || !studioState) return;
  setStatus('');
  document.querySelectorAll('#kpdf-tab-bar .kpdf-tab-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.kpdfTab === studioState.tab);
  });
  switch (studioState.tab) {
    case 'edit': renderEditPanel(host); break;
    case 'images': renderImagesPanel(host); break;
    case 'pdf2img': renderPdf2ImgPanel(host); break;
    case 'merge': renderMergePanel(host); break;
    case 'split': renderSplitPanel(host); break;
    case 'compress': renderCompressPanel(host); break;
    case 'watermark': renderWatermarkPanel(host); break;
    case 'protect': renderProtectPanel(host); break;
    case 'unlock': renderUnlockPanel(host); break;
    case 'text2pdf': renderText2PdfPanel(host); break;
    case 'extract': renderExtractPanel(host); break;
    default: renderEditPanel(host);
  }
  refreshIconsSafe();
}

export function mountPdfStudio() {
  const root = document.getElementById('klorix-pdf-studio-root');
  if (!root) return;
  if (!studioState) studioState = createInitialState();
  document.querySelectorAll('#kpdf-tab-bar .kpdf-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      studioState.tab = btn.dataset.kpdfTab || 'edit';
      renderActiveTab();
    };
  });
  renderActiveTab();
  // Warm up libraries quietly in the background
  void ensurePdfLibs().catch(() => {});
}

export function unmountPdfStudio() {
  // Keep lightweight state while navigating or clean up object URLs on unmount if needed
}
