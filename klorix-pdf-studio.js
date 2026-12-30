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
  { id: 'images', label: 'Images → PDF', icon: 'image' },
  { id: 'pdf2img', label: 'PDF → Images', icon: 'images' },
  { id: 'merge', label: 'Merge PDFs', icon: 'layers' },
  { id: 'split', label: 'Split / Organize', icon: 'scissors' },
  { id: 'compress', label: 'Compress', icon: 'minimize-2' },
  { id: 'protect', label: 'Lock / Password', icon: 'lock' },
  { id: 'unlock', label: 'Unlock PDF', icon: 'unlock' },
  { id: 'text2pdf', label: 'Text → PDF', icon: 'file-text' },
  { id: 'edit', label: 'Edit / Watermark', icon: 'edit-3' },
];

export function renderPdfStudioWorkspaceHtml(state, tool) {
  return `
    <section class="kpdf-shell pt-24 pb-20">
      <div class="klorix-container space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <a href="/tools" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold kx-text hover:border-sky-500">
              ← Tools
            </a>
            <div class="min-w-0">
              <p class="font-mono text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-[#00D2FF]">KLORIX IN-HOUSE TOOL · 100% PRIVATE</p>
              <h1 class="truncate font-display text-xl font-extrabold kx-text sm:text-2xl">${esc(tool?.title || 'KLORIX PDF Studio')}</h1>
            </div>
          </div>
          <div class="inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <i data-lucide="shield-check" class="h-3.5 w-3.5"></i>
            <span>Processed Locally · Never Uploaded</span>
          </div>
        </div>

        <div id="klorix-pdf-studio-root" class="kpdf-card overflow-hidden rounded-2xl border kx-border bg-white shadow-sm dark:bg-[#0f172a]">
          <div class="kpdf-tabs border-b kx-border bg-slate-50/90 px-3 py-2.5 dark:bg-[#0b1222]">
            <div class="flex gap-1.5 overflow-x-auto pb-0.5" id="kpdf-tab-bar">
              ${PDF_TABS.map(
                (t, idx) => `
                <button type="button" data-kpdf-tab="${t.id}" class="kpdf-tab-btn ${idx === 0 ? 'is-active' : ''}">
                  <i data-lucide="${t.icon}" class="h-3.5 w-3.5 shrink-0"></i>
                  <span>${esc(t.label)}</span>
                </button>`,
              ).join('')}
            </div>
          </div>

          <div id="kpdf-status-bar" class="hidden border-b kx-border bg-sky-50/80 px-5 py-2.5 text-xs font-semibold text-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
            <div class="flex items-center justify-between gap-3">
              <span id="kpdf-status-text">Working...</span>
              <span id="kpdf-status-pct" class="font-mono font-bold"></span>
            </div>
            <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sky-200/60 dark:bg-sky-900/60">
              <div id="kpdf-progress-fill" class="h-full w-0 rounded-full bg-sky-600 transition-all duration-150 dark:bg-[#00D2FF]"></div>
            </div>
          </div>

          <div id="kpdf-panel-host" class="p-5 sm:p-6"></div>
        </div>
      </div>
    </section>

    <style id="kpdf-styles">
      .kpdf-tab-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 13px;
        border-radius: 10px;
        border: 1px solid transparent;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
        color: var(--kx-muted, #475569);
        background: transparent;
        transition: all 0.15s ease;
      }
      .kpdf-tab-btn:hover {
        color: var(--kx-text, #0f172a);
        background: rgba(14, 165, 233, 0.08);
      }
      .kpdf-tab-btn.is-active {
        color: #ffffff;
        background: #0284c7;
        border-color: #0284c7;
      }
      html.dark .kpdf-tab-btn.is-active {
        background: #00D2FF;
        border-color: #00D2FF;
        color: #081024;
      }
      .kpdf-drop {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 148px;
        padding: 20px;
        border: 2px dashed #94a3b8;
        border-radius: 14px;
        background: rgba(248, 250, 252, 0.8);
        text-align: center;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      html.dark .kpdf-drop {
        border-color: #334155;
        background: rgba(15, 23, 42, 0.65);
      }
      .kpdf-drop:hover, .kpdf-drop.is-over {
        border-color: #0284c7;
        background: rgba(14, 165, 233, 0.07);
      }
      html.dark .kpdf-drop:hover, html.dark .kpdf-drop.is-over {
        border-color: #00D2FF;
        background: rgba(0, 210, 255, 0.08);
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
        border-color: #0284c7;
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
        background: #0284c7;
        color: #ffffff;
        padding: 10px 18px;
        font-size: 13px;
        font-weight: 700;
        border: 0;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .kpdf-btn-primary:hover:not(:disabled) { background: #0369a1; }
      html.dark .kpdf-btn-primary { background: #00D2FF; color: #081024; }
      html.dark .kpdf-btn-primary:hover:not(:disabled) { background: #38bdf8; }
      .kpdf-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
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
      }
      html.dark .kpdf-btn-sec {
        border-color: #334155;
        background: #131e36;
        color: #e2e8f0;
      }
      .kpdf-btn-sec:hover:not(:disabled) { border-color: #0284c7; }
      .kpdf-thumb-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 12px;
      }
      .kpdf-thumb-card {
        border: 1.5px solid #cbd5e1;
        border-radius: 12px;
        overflow: hidden;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
      }
      html.dark .kpdf-thumb-card {
        border-color: #334155;
        background: #0b1222;
      }
      .kpdf-thumb-card.is-selected {
        border-color: #0284c7;
        box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.25);
      }
      html.dark .kpdf-thumb-card.is-selected {
        border-color: #00D2FF;
        box-shadow: 0 0 0 2px rgba(0, 210, 255, 0.25);
      }
    </style>
  `;
}

// ---------- STUDIO RUNTIME STATE ----------
let studioState = null;

function createInitialState() {
  return {
    tab: 'images',
    images: [], // { id, name, url, img, size, rot }
    mergeFiles: [], // { id, name, bytes, pageCount, size }
    pdf2img: { file: null, name: '', bytes: null, pageCount: 0, outputs: [] },
    split: { file: null, name: '', bytes: null, pages: [] }, // pages: { num, thumb, rot, selected }
    compress: { file: null, name: '', bytes: null, size: 0, pageCount: 0, result: null },
    protect: { file: null, name: '', bytes: null, pageCount: 0 },
    unlock: { file: null, name: '', bytes: null },
    edit: { file: null, name: '', bytes: null, pageCount: 0, curPage: 1, overlays: {}, strokes: {}, watermark: '', wmOpacity: 0.22, wmColor: '#dc2626', addPageNums: false, mode: 'text', drawColor: '#0284c7', drawWidth: 4, textValue: 'Approved', textSize: 32, textColor: '#0f172a' },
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
                <div class="space-y-1.5 p-2">
                  <p class="truncate text-[11px] font-semibold kx-text" title="${esc(it.name)}">${esc(it.name)}</p>
                  <div class="flex items-center justify-between gap-1">
                    <button type="button" data-img-act="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="kpdf-btn-sec px-1.5 py-1 text-[10px]" title="Move earlier">←</button>
                    <button type="button" data-img-act="down" data-idx="${idx}" ${idx === s.images.length - 1 ? 'disabled' : ''} class="kpdf-btn-sec px-1.5 py-1 text-[10px]" title="Move later">→</button>
                    <button type="button" data-img-act="rot" data-idx="${idx}" class="kpdf-btn-sec px-1.5 py-1 text-[10px]" title="Rotate 90°">↻</button>
                    <button type="button" data-img-act="del" data-idx="${idx}" class="kpdf-btn-sec px-1.5 py-1 text-[10px] text-rose-600" title="Remove">✕</button>
                  </div>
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
                ${pg.selected ? '<span class="absolute right-1.5 top-1.5 rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">✓</span>' : ''}
              </button>
              <div class="flex items-center justify-between gap-1 p-2">
                <button type="button" data-spl-act="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="kpdf-btn-sec px-1.5 py-1 text-[10px]">←</button>
                <button type="button" data-spl-act="down" data-idx="${idx}" ${idx === st.pages.length - 1 ? 'disabled' : ''} class="kpdf-btn-sec px-1.5 py-1 text-[10px]">→</button>
                <button type="button" data-spl-act="rot" data-idx="${idx}" class="kpdf-btn-sec px-1.5 py-1 text-[10px]">↻</button>
                <button type="button" data-spl-act="del" data-idx="${idx}" class="kpdf-btn-sec px-1.5 py-1 text-[10px] text-rose-600">✕</button>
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
          pctx.fillStyle = '#0284c7';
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
// PANEL 9: EDIT / ANNOTATE / WATERMARK / SIGN PDF
// ============================================================================
function renderEditPanel(host) {
  const st = studioState.edit;
  host.innerHTML = `
    <div class="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div class="space-y-3">
        ${
          !st.bytes
            ? `
          <div id="kpdf-ed-drop" class="kpdf-drop min-h-[260px]">
            <i data-lucide="edit-3" class="h-8 w-8 text-sky-600 dark:text-[#00D2FF]"></i>
            <p class="text-sm font-bold kx-text">Drop a PDF to Edit, Add Text, Sign, or Watermark</p>
            <p class="text-xs kx-muted">Click on the page to place Bangla/English text or draw your signature</p>
            <input id="kpdf-ed-input" type="file" accept="application/pdf" hidden />
          </div>`
            : `
          <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border kx-border bg-slate-50 px-3 py-2 dark:bg-[#0b1222]">
            <div class="flex items-center gap-2">
              <button type="button" id="kpdf-ed-prev" class="kpdf-btn-sec px-2 py-1" ${st.curPage <= 1 ? 'disabled' : ''}>←</button>
              <span class="font-mono text-xs font-bold kx-text">Page ${st.curPage} / ${st.pageCount}</span>
              <button type="button" id="kpdf-ed-next" class="kpdf-btn-sec px-2 py-1" ${st.curPage >= st.pageCount ? 'disabled' : ''}>→</button>
            </div>
            <div class="flex gap-2">
              <button type="button" id="kpdf-ed-undo" class="kpdf-btn-sec py-1 text-xs">Clear Page Edits</button>
              <button type="button" id="kpdf-ed-replace" class="kpdf-btn-sec py-1 text-xs">New PDF</button>
            </div>
          </div>
          <div class="overflow-auto rounded-xl border kx-border bg-slate-200/70 p-3 text-center dark:bg-slate-900">
            <canvas id="kpdf-ed-canvas" class="mx-auto max-w-full cursor-crosshair rounded bg-white shadow-md"></canvas>
          </div>`
        }
      </div>

      <div class="space-y-3 rounded-xl border kx-border bg-slate-50/70 p-4 dark:bg-[#0b1222]">
        <h3 class="text-sm font-extrabold kx-text">Edit Tools</h3>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" data-ed-mode="text" class="kpdf-btn-sec ${st.mode === 'text' ? 'border-sky-600 bg-sky-600/10 text-sky-700 dark:text-[#00D2FF]' : ''}">+ Add Text</button>
          <button type="button" data-ed-mode="draw" class="kpdf-btn-sec ${st.mode === 'draw' ? 'border-sky-600 bg-sky-600/10 text-sky-700 dark:text-[#00D2FF]' : ''}">✎ Draw / Sign</button>
        </div>

        ${
          st.mode === 'text'
            ? `
          <div>
            <label class="kpdf-label">Text to Place (Click on PDF)</label>
            <input id="kpdf-ed-txt" type="text" class="kpdf-input" value="${esc(st.textValue)}" />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="kpdf-label">Size</label>
              <input id="kpdf-ed-tsize" type="number" min="12" max="120" value="${st.textSize}" class="kpdf-input" />
            </div>
            <div>
              <label class="kpdf-label">Color</label>
              <input id="kpdf-ed-tcol" type="color" value="${st.textColor}" class="h-[38px] w-full cursor-pointer rounded-lg border kx-border" />
            </div>
          </div>`
            : `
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
        }

        <hr class="border-slate-200 dark:border-slate-800" />
        <div>
          <label class="kpdf-label">Diagonal Watermark (All Pages)</label>
          <input id="kpdf-ed-wm" type="text" class="kpdf-input" placeholder="e.g. CONFIDENTIAL / KLORIX" value="${esc(st.watermark)}" />
        </div>
        <label class="flex items-center gap-2 text-xs font-semibold kx-text">
          <input id="kpdf-ed-pnum" type="checkbox" ${st.addPageNums ? 'checked' : ''} /> Add Page Numbers (1 / N)
        </label>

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
        st.overlays = {}; st.strokes = {};
        setStatus('');
        renderEditPanel(host);
        refreshIconsSafe();
      } catch (err) {
        setStatus(`✕ ${err?.message || 'Could not load PDF.'}`, null, 'err');
      }
    });
    return;
  }

  const paintEdCanvas = async () => {
    const canvas = document.getElementById('kpdf-ed-canvas');
    if (!canvas) return;
    const { pdfjsLib } = await ensurePdfLibs();
    const doc = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
    const page = await doc.getPage(st.curPage);
    const vp = page.getViewport({ scale: 1.5 });
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    drawEdAnnotations(ctx, canvas.width, canvas.height, st.curPage, st);
  };
  void paintEdCanvas();

  host.querySelectorAll('[data-ed-mode]').forEach((b) => {
    b.onclick = () => { st.mode = b.dataset.edMode; renderEditPanel(host); refreshIconsSafe(); };
  });
  document.getElementById('kpdf-ed-txt')?.addEventListener('input', (e) => { st.textValue = e.target.value; });
  document.getElementById('kpdf-ed-tsize')?.addEventListener('input', (e) => { st.textSize = Number(e.target.value || 32); });
  document.getElementById('kpdf-ed-tcol')?.addEventListener('input', (e) => { st.textColor = e.target.value; });
  document.getElementById('kpdf-ed-dcol')?.addEventListener('input', (e) => { st.drawColor = e.target.value; });
  document.getElementById('kpdf-ed-dw')?.addEventListener('input', (e) => { st.drawWidth = Number(e.target.value || 4); });
  document.getElementById('kpdf-ed-wm')?.addEventListener('input', (e) => { st.watermark = e.target.value; void paintEdCanvas(); });
  document.getElementById('kpdf-ed-pnum')?.addEventListener('change', (e) => { st.addPageNums = e.target.checked; void paintEdCanvas(); });

  document.getElementById('kpdf-ed-prev')?.addEventListener('click', () => { if (st.curPage > 1) { st.curPage--; renderEditPanel(host); refreshIconsSafe(); } });
  document.getElementById('kpdf-ed-next')?.addEventListener('click', () => { if (st.curPage < st.pageCount) { st.curPage++; renderEditPanel(host); refreshIconsSafe(); } });
  document.getElementById('kpdf-ed-undo')?.addEventListener('click', () => { delete st.overlays[st.curPage]; delete st.strokes[st.curPage]; void paintEdCanvas(); });
  document.getElementById('kpdf-ed-replace')?.addEventListener('click', () => { st.bytes = null; st.name = ''; renderEditPanel(host); refreshIconsSafe(); });

  const canvas = document.getElementById('kpdf-ed-canvas');
  if (canvas) {
    let drawing = false;
    let curStroke = null;
    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: (cx - r.left) * sx, y: (cy - r.top) * sy };
    };
    canvas.onpointerdown = (e) => {
      const pt = getPos(e);
      if (st.mode === 'text') {
        if (!st.textValue.trim()) return;
        st.overlays[st.curPage] = st.overlays[st.curPage] || [];
        st.overlays[st.curPage].push({ x: pt.x / canvas.width, y: pt.y / canvas.height, text: st.textValue, size: st.textSize, color: st.textColor });
        void paintEdCanvas();
      } else {
        drawing = true;
        curStroke = { color: st.drawColor, width: st.drawWidth, pts: [{ x: pt.x / canvas.width, y: pt.y / canvas.height }] };
        st.strokes[st.curPage] = st.strokes[st.curPage] || [];
        st.strokes[st.curPage].push(curStroke);
      }
    };
    canvas.onpointermove = (e) => {
      if (!drawing || !curStroke) return;
      const pt = getPos(e);
      curStroke.pts.push({ x: pt.x / canvas.width, y: pt.y / canvas.height });
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = curStroke.color;
      ctx.lineWidth = curStroke.width * (canvas.width / 800);
      ctx.lineCap = 'round';
      const n = curStroke.pts.length;
      if (n >= 2) {
        ctx.beginPath();
        ctx.moveTo(curStroke.pts[n - 2].x * canvas.width, curStroke.pts[n - 2].y * canvas.height);
        ctx.lineTo(curStroke.pts[n - 1].x * canvas.width, curStroke.pts[n - 1].y * canvas.height);
        ctx.stroke();
      }
    };
    window.addEventListener('pointerup', () => { drawing = false; curStroke = null; });
  }

  document.getElementById('kpdf-ed-save')?.addEventListener('click', async () => {
    try {
      const { pdfjsLib, jsPDF } = await ensurePdfLibs();
      const pdf = await pdfjsLib.getDocument({ data: st.bytes.slice() }).promise;
      let doc = null;
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Flattening page ${i}/${pdf.numPages}...`, (i / pdf.numPages) * 95);
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 2.0 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width);
        c.height = Math.round(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        drawEdAnnotations(ctx, c.width, c.height, i, st);
        const wMm = (vp.width / 2.0) * 0.352778;
        const hMm = (vp.height / 2.0) * 0.352778;
        const orient = wMm > hMm ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ orientation: orient, unit: 'mm', format: [wMm, hMm], compress: true });
        else doc.addPage([wMm, hMm], orient);
        doc.addImage(c.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, wMm, hMm);
      }
      downloadBlob(doc.output('blob'), `${st.name.replace(/\.pdf$/i, '')}-edited.pdf`);
      setStatus('✓ Edited PDF downloaded!', 100, 'ok');
    } catch (err) {
      setStatus(`✕ ${err?.message || 'Export failed.'}`, null, 'err');
    }
  });
}

function drawEdAnnotations(ctx, w, h, pageNum, st) {
  ctx.save();
  if (st.watermark && st.watermark.trim()) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 5);
    ctx.font = `800 ${Math.round(w * 0.085)}px 'Plus Jakarta Sans','Hind Siliguri',sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(220,38,38,0.20)';
    ctx.fillText(st.watermark.trim(), 0, 0);
    ctx.restore();
  }
  const ovs = st.overlays[pageNum] || [];
  for (const o of ovs) {
    ctx.font = `700 ${Math.round(o.size * (w / 800))}px 'Hind Siliguri','Plus Jakarta Sans',sans-serif`;
    ctx.fillStyle = o.color || '#0f172a';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.text, o.x * w, o.y * h);
  }
  const strs = st.strokes[pageNum] || [];
  for (const s of strs) {
    if (s.pts.length < 2) continue;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = s.width * (w / 800);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.pts[0].x * w, s.pts[0].y * h);
    for (let k = 1; k < s.pts.length; k++) ctx.lineTo(s.pts[k].x * w, s.pts[k].y * h);
    ctx.stroke();
  }
  if (st.addPageNums) {
    ctx.font = `700 ${Math.round(w * 0.022)}px 'Plus Jakarta Sans',sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.fillText(`${pageNum} / ${st.pageCount}`, w / 2, h - Math.round(h * 0.028));
  }
  ctx.restore();
}

function renderActiveTab() {
  const host = document.getElementById('kpdf-panel-host');
  if (!host || !studioState) return;
  setStatus('');
  document.querySelectorAll('#kpdf-tab-bar .kpdf-tab-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.kpdfTab === studioState.tab);
  });
  switch (studioState.tab) {
    case 'images': renderImagesPanel(host); break;
    case 'pdf2img': renderPdf2ImgPanel(host); break;
    case 'merge': renderMergePanel(host); break;
    case 'split': renderSplitPanel(host); break;
    case 'compress': renderCompressPanel(host); break;
    case 'protect': renderProtectPanel(host); break;
    case 'unlock': renderUnlockPanel(host); break;
    case 'text2pdf': renderText2PdfPanel(host); break;
    case 'edit': renderEditPanel(host); break;
    default: renderImagesPanel(host);
  }
  refreshIconsSafe();
}

export function mountPdfStudio() {
  const root = document.getElementById('klorix-pdf-studio-root');
  if (!root) return;
  if (!studioState) studioState = createInitialState();
  document.querySelectorAll('#kpdf-tab-bar .kpdf-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      studioState.tab = btn.dataset.kpdfTab || 'images';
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
