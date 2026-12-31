/* =====================================================================
   ANY TOPIC CUSTOM VECTOR REELS ENGINE (9:16 · 1080×1920 · 30fps)
   Generates brand-new custom flat-vector primitives per sentence for
   ANY user-supplied topic using Gemini, renders them cleanly onto an
   animated HTML5 canvas with voiceover sync, captions & export.
===================================================================== */
(function(){
  'use strict';

  const B = window.RMS_BRIDGE;
  if(!B) return;

  const $ = id => document.getElementById(id);
  const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
  const SAFE_PATH_RE = /^[mMlLhHvVcCsSqQtTaAzZ0-9.,+\-\s]+$/;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const PALETTES = {
    neon: {
      name: 'Neon Tech',
      bgTop: '#071022',
      bgMid: '#0d203d',
      bgBot: '#050a16',
      primary: '#38bdf8',
      secondary: '#fb923c',
      tertiary: '#a78bfa',
      cardBg: 'rgba(15, 29, 54, 0.72)',
      cardStroke: 'rgba(56, 189, 248, 0.34)',
      text: '#f8fafc',
      muted: '#cbd5e1',
      particle: 'rgba(125, 211, 252, 0.34)',
      captionBg: 'rgba(5, 11, 24, 0.78)',
      isLight: false
    },
    emerald: {
      name: 'Emerald Science',
      bgTop: '#041714',
      bgMid: '#0b2e26',
      bgBot: '#030d0b',
      primary: '#34d399',
      secondary: '#fbbf24',
      tertiary: '#22d3ee',
      cardBg: 'rgba(8, 38, 32, 0.74)',
      cardStroke: 'rgba(52, 211, 153, 0.34)',
      text: '#f0fdf4',
      muted: '#bbf7d0',
      particle: 'rgba(110, 231, 183, 0.32)',
      captionBg: 'rgba(3, 18, 15, 0.78)',
      isLight: false
    },
    sunset: {
      name: 'Sunset Warm',
      bgTop: '#1f0e1a',
      bgMid: '#3a1a20',
      bgBot: '#12080d',
      primary: '#fb7185',
      secondary: '#fdba74',
      tertiary: '#facc15',
      cardBg: 'rgba(48, 22, 32, 0.72)',
      cardStroke: 'rgba(251, 113, 133, 0.35)',
      text: '#fff1f2',
      muted: '#fed7aa',
      particle: 'rgba(253, 186, 116, 0.32)',
      captionBg: 'rgba(22, 9, 14, 0.78)',
      isLight: false
    },
    midnight: {
      name: 'Midnight Gold',
      bgTop: '#0b0b10',
      bgMid: '#1d1911',
      bgBot: '#060609',
      primary: '#fbbf24',
      secondary: '#60a5fa',
      tertiary: '#f472b6',
      cardBg: 'rgba(26, 22, 16, 0.74)',
      cardStroke: 'rgba(251, 191, 36, 0.35)',
      text: '#fefce8',
      muted: '#e5e7eb',
      particle: 'rgba(253, 224, 71, 0.28)',
      captionBg: 'rgba(10, 9, 7, 0.80)',
      isLight: false
    },
    editorial: {
      name: 'Clean Light',
      bgTop: '#f8fafc',
      bgMid: '#e2e8f0',
      bgBot: '#f1f5f9',
      primary: '#0284c7',
      secondary: '#f97316',
      tertiary: '#0f766e',
      cardBg: 'rgba(255, 255, 255, 0.90)',
      cardStroke: 'rgba(15, 23, 42, 0.14)',
      text: '#0f172a',
      muted: '#334155',
      particle: 'rgba(2, 132, 199, 0.22)',
      captionBg: 'rgba(15, 23, 42, 0.86)',
      isLight: true
    }
  };

  const VT = {
    lang: B.lsGet('rms_vt_lang') || 'bn',
    palette: B.lsGet('rms_vt_palette') || 'neon',
    brand: B.lsGet('rms_vt_brand') || '',
    optCaption: true,
    optBadge: true,
    optParticles: true,
    meta: { title: '', caption: '', hashtags: '' },
    scenes: [],
    audioBuf: null,
    audioFile: null,
    wavUrl: '',
    dur: 0,
    timeline: null,
    playing: false,
    playStart: 0,
    playOffset: 0,
    ac: null,
    src: null,
    idleRaf: 0,
    busy: false,
    exporting: false
  };

  const canvas = $('vtStage');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let transCanvas = null;
  let transCtx = null;
  const pathCache = new Map();

  function setStatus(msg, cls = ''){
    const el = $('vtStatus');
    if(!el) return;
    if(!msg){ el.style.display = 'none'; el.textContent = ''; el.className = 'td-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'td-status' + (cls ? ' ' + cls : '');
  }

  function setAudioStatus(msg, cls = ''){
    const el = $('vtAudioStatus');
    if(!el) return;
    if(!msg){ el.style.display = 'none'; el.textContent = ''; el.className = 'tts-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'tts-status' + (cls ? ' ' + cls : '');
  }

  function getScriptLines(){
    const raw = ($('vtScript')?.value || '').trim();
    return raw.split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 22);
  }

  function updateScriptStats(){
    const el = $('vtScriptStats');
    if(!el) return;
    const lines = getScriptLines();
    if(!lines.length){ el.textContent = ''; return; }
    const words = lines.join(' ').split(/\s+/).filter(Boolean).length;
    el.textContent = `${lines.length} লাইন · ${words} শব্দ`;
  }

  function updateSeoBox(){
    const head = $('vtSeoHead');
    const box = $('vtSeoBox');
    if(!head || !box) return;
    const isBn = VT.lang === 'bn';
    const parts = [];
    if(VT.meta.title) parts.push(`${isBn ? 'শিরোনাম' : 'Title'}: ${VT.meta.title}`);
    if(VT.meta.caption) parts.push(`${isBn ? 'ডেসক্রিপশন' : 'Description'}:\n${VT.meta.caption}`);
    if(VT.meta.hashtags) parts.push(`${isBn ? 'হ্যাশট্যাগ' : 'Hashtags'}:\n${VT.meta.hashtags}`);
    const out = parts.join('\n\n').trim();
    if(out){
      box.textContent = out;
      box.style.display = 'block';
      head.style.display = 'block';
    } else {
      box.style.display = 'none';
      head.style.display = 'none';
    }
  }

  function updateButtons(){
    const api = B.getApiState();
    const hasScript = getScriptLines().length > 0;
    const hasAi = Boolean(api.hasAccess);
    const hasTimeline = Boolean(VT.timeline && VT.timeline.scenes.length);
    if($('btnVtGenScript')) $('btnVtGenScript').disabled = !hasAi || VT.busy;
    if($('btnVtGenAudio')) $('btnVtGenAudio').disabled = !hasAi || !hasScript || VT.busy;
    if($('btnVtBuild')) $('btnVtBuild').disabled = !hasScript || (!hasAi && !VT.scenes.length) || VT.busy;
    if($('btnVtPreviewSilent')) $('btnVtPreviewSilent').disabled = !hasScript || VT.busy;
    if($('btnVtPlay')) $('btnVtPlay').disabled = !hasTimeline || VT.exporting;
    if($('vtSeek')) $('vtSeek').disabled = !hasTimeline || VT.exporting;
    if($('btnVtExport')) $('btnVtExport').disabled = !hasTimeline || VT.exporting;
  }

  function renderScenesList(){
    const el = $('vtScenesList');
    if(!el) return;
    if(!VT.scenes.length){ el.innerHTML = ''; return; }
    el.innerHTML = VT.scenes.map((sc, i) => {
      const safeAcc = /^#[0-9a-f]{3,8}$/i.test(sc.accent || '') ? sc.accent : '#38bdf8';
      const safeBadge = String(sc.badge || `Scene ${i + 1}`).replace(/[&<>"']/g, '');
      const safeHead = String(sc.headline || sc.line || '').replace(/[&<>"']/g, '').slice(0, 72);
      const count = Array.isArray(sc.shapes) ? sc.shapes.length : 0;
      return `
        <div class="vt-scene-chip">
          <span class="vt-scene-dot" style="background:${safeAcc}"></span>
          <div class="vt-scene-meta">
            <strong>${i + 1}. ${safeBadge} · ${count} ভেক্টর শেপ</strong>
            <span>${safeHead}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  /* ===================================================================
     COLOR & GEOMETRY SANITIZATION
  =================================================================== */
  function safeColor(val, fallback){
    const s = String(val || '').trim();
    if(!s || s === 'none' || s === 'transparent') return s;
    if(/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    if(/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(s)) return s;
    return fallback;
  }

  function num(val, fallback, min = -200, max = 600){
    const n = Number(val);
    if(!Number.isFinite(n)) return fallback;
    return clamp(n, min, max);
  }

  function getCachedPath(d){
    if(pathCache.has(d)) return pathCache.get(d);
    try{
      const p = new Path2D(d);
      if(pathCache.size > 240) pathCache.clear();
      pathCache.set(d, p);
      return p;
    }catch(_){
      return null;
    }
  }

  function sanitizeShape(raw, pal, idx){
    if(!raw || typeof raw !== 'object') return null;
    const type = String(raw.type || '').toLowerCase();
    const animAllowed = ['none', 'float', 'pulse', 'spin', 'bob', 'sway', 'orbit'];
    const anim = animAllowed.includes(raw.anim) ? raw.anim : (idx % 3 === 0 ? 'float' : (idx % 3 === 1 ? 'pulse' : 'none'));
    const opacity = num(raw.opacity, 0.95, 0.08, 1);
    const fill = raw.fill === 'none' ? 'none' : safeColor(raw.fill, idx % 2 === 0 ? pal.primary : pal.secondary);
    const stroke = raw.stroke ? safeColor(raw.stroke, '') : '';
    const strokeWidth = num(raw.strokeWidth, stroke ? 4 : 0, 0, 28);

    if(type === 'circle' || type === 'ring'){
      return {
        type: type === 'ring' ? 'ring' : 'circle',
        cx: num(raw.cx, 200, 0, 400),
        cy: num(raw.cy, 200, 0, 400),
        r: num(raw.r, 48, 4, 195),
        fill: type === 'ring' ? 'none' : fill,
        stroke: type === 'ring' ? safeColor(raw.stroke || raw.fill, pal.primary) : stroke,
        strokeWidth: type === 'ring' ? num(raw.strokeWidth, 7, 2, 26) : strokeWidth,
        opacity, anim
      };
    }
    if(type === 'ellipse'){
      return {
        type: 'ellipse',
        cx: num(raw.cx, 200, 0, 400),
        cy: num(raw.cy, 200, 0, 400),
        rx: num(raw.rx, 64, 4, 195),
        ry: num(raw.ry, 36, 4, 195),
        rot: num(raw.rot, 0, -360, 360),
        fill, stroke, strokeWidth, opacity, anim
      };
    }
    if(type === 'rect'){
      return {
        type: 'rect',
        x: num(raw.x, 120, -40, 390),
        y: num(raw.y, 120, -40, 390),
        w: num(raw.w, 160, 6, 380),
        h: num(raw.h, 120, 6, 380),
        rx: num(raw.rx, 16, 0, 120),
        rot: num(raw.rot, 0, -360, 360),
        fill, stroke, strokeWidth, opacity, anim
      };
    }
    if(type === 'polygon' && Array.isArray(raw.points) && raw.points.length >= 3){
      const pts = raw.points.slice(0, 16).map(pt => {
        if(Array.isArray(pt) && pt.length >= 2) return [num(pt[0], 200, -40, 440), num(pt[1], 200, -40, 440)];
        if(pt && typeof pt === 'object') return [num(pt.x, 200, -40, 440), num(pt.y, 200, -40, 440)];
        return null;
      }).filter(Boolean);
      if(pts.length < 3) return null;
      return { type: 'polygon', points: pts, fill, stroke, strokeWidth, opacity, anim };
    }
    if(type === 'line'){
      return {
        type: 'line',
        x1: num(raw.x1, 100, 0, 400),
        y1: num(raw.y1, 200, 0, 400),
        x2: num(raw.x2, 300, 0, 400),
        y2: num(raw.y2, 200, 0, 400),
        fill: 'none',
        stroke: safeColor(raw.stroke || raw.fill, pal.primary),
        strokeWidth: num(raw.strokeWidth, 6, 2, 28),
        opacity, anim
      };
    }
    if(type === 'path' && typeof raw.d === 'string'){
      const d = raw.d.trim();
      if(d.length >= 4 && d.length <= 900 && SAFE_PATH_RE.test(d) && getCachedPath(d)){
        return {
          type: 'path',
          d,
          fill: raw.fill === 'none' ? 'none' : fill,
          stroke: stroke || (raw.fill === 'none' ? pal.primary : ''),
          strokeWidth: strokeWidth || (raw.fill === 'none' ? 5 : 0),
          opacity, anim
        };
      }
    }
    return null;
  }

  /* Clean geometric vector illustrations used strictly for offline silent preview
     (never masks AI API failures when generating AI vector scenes!) */
  function buildPreviewVectorShapes(idx, pal){
    const presets = [
      [
        { type: 'ring', cx: 200, cy: 200, r: 145, stroke: pal.primary, strokeWidth: 4, opacity: 0.35, anim: 'spin' },
        { type: 'circle', cx: 200, cy: 200, r: 82, fill: pal.primary, opacity: 0.92, anim: 'pulse' },
        { type: 'ellipse', cx: 200, cy: 200, rx: 140, ry: 42, rot: -20, fill: 'none', stroke: pal.secondary, strokeWidth: 7, opacity: 0.9, anim: 'float' },
        { type: 'circle', cx: 318, cy: 162, r: 18, fill: pal.tertiary, opacity: 1, anim: 'bob' },
        { type: 'circle', cx: 92, cy: 242, r: 12, fill: pal.secondary, opacity: 0.95, anim: 'float' },
        { type: 'circle', cx: 224, cy: 166, r: 16, fill: 'rgba(255,255,255,0.28)', opacity: 0.8, anim: 'none' }
      ],
      [
        { type: 'rect', x: 96, y: 220, w: 46, h: 110, rx: 10, fill: pal.tertiary, opacity: 0.9, anim: 'bob' },
        { type: 'rect', x: 177, y: 155, w: 46, h: 175, rx: 10, fill: pal.primary, opacity: 0.95, anim: 'pulse' },
        { type: 'rect', x: 258, y: 102, w: 46, h: 228, rx: 10, fill: pal.secondary, opacity: 0.95, anim: 'float' },
        { type: 'path', d: 'M85 190 L165 135 L235 162 L322 72', fill: 'none', stroke: pal.text, strokeWidth: 8, opacity: 0.9, anim: 'none' },
        { type: 'circle', cx: 322, cy: 72, r: 14, fill: pal.secondary, stroke: pal.text, strokeWidth: 4, opacity: 1, anim: 'pulse' },
        { type: 'line', x1: 72, y1: 334, x2: 330, y2: 334, stroke: pal.muted, strokeWidth: 6, opacity: 0.6, anim: 'none' }
      ],
      [
        { type: 'polygon', points: [[200, 62], [312, 132], [312, 268], [200, 338], [88, 268], [88, 132]], fill: pal.cardBg, stroke: pal.primary, strokeWidth: 8, opacity: 0.95, anim: 'pulse' },
        { type: 'polygon', points: [[200, 108], [272, 152], [272, 248], [200, 292], [128, 248], [128, 152]], fill: pal.primary, opacity: 0.85, anim: 'float' },
        { type: 'circle', cx: 200, cy: 200, r: 38, fill: pal.secondary, opacity: 0.98, anim: 'pulse' },
        { type: 'ring', cx: 200, cy: 200, r: 158, stroke: pal.tertiary, strokeWidth: 4, opacity: 0.45, anim: 'spin' },
        { type: 'circle', cx: 200, cy: 62, r: 12, fill: pal.secondary, anim: 'bob' },
        { type: 'circle', cx: 200, cy: 338, r: 12, fill: pal.tertiary, anim: 'bob' }
      ],
      [
        { type: 'path', d: 'M200 78 C255 78 292 122 292 172 C292 214 265 240 248 268 L152 268 C135 240 108 214 108 172 C108 122 145 78 200 78 Z', fill: pal.secondary, opacity: 0.95, anim: 'pulse' },
        { type: 'rect', x: 160, y: 274, w: 80, h: 24, rx: 10, fill: pal.muted, opacity: 0.9, anim: 'none' },
        { type: 'rect', x: 172, y: 304, w: 56, h: 20, rx: 9, fill: pal.primary, opacity: 0.9, anim: 'none' },
        { type: 'line', x1: 200, y1: 30, x2: 200, y2: 58, stroke: pal.secondary, strokeWidth: 8, anim: 'pulse' },
        { type: 'line', x1: 94, y1: 84, x2: 118, y2: 106, stroke: pal.primary, strokeWidth: 7, anim: 'bob' },
        { type: 'line', x1: 306, y1: 84, x2: 282, y2: 106, stroke: pal.primary, strokeWidth: 7, anim: 'bob' },
        { type: 'circle', cx: 200, cy: 178, r: 28, fill: 'rgba(255,255,255,0.45)', anim: 'pulse' }
      ]
    ];
    return presets[idx % presets.length];
  }

  /* ===================================================================
     AI SCRIPT & CUSTOM VECTOR OBJECT GENERATORS
  =================================================================== */
  async function generateTopicScript(){
    const api = B.getApiState();
    if(!api.hasAccess){
      setStatus('আগে উপরে API সংযোগ বা আপনার Google AI API Key দিন।', 'err');
      return;
    }
    const topic = ($('vtTopic')?.value || '').trim();
    const sec = Number($('vtDuration')?.value || 40);
    const linesCount = Math.max(6, Math.min(12, Math.round(sec / 4.2)));
    const isBn = VT.lang === 'bn';
    const targetWords = Math.round(sec * (isBn ? 1.85 : 2.15));
    const btn = $('btnVtGenScript');
    if(btn){ btn.disabled = true; btn.textContent = 'স্ক্রিপ্ট লেখা হচ্ছে...'; }
    VT.busy = true;
    updateButtons();
    setStatus(topic ? `"${topic}" টপিকের ওপর স্ক্রিপ্ট ও টাইটেল-ডেসক্রিপশন তৈরি হচ্ছে...` : 'নতুন ট্রেন্ডিং টপিকে স্ক্রিপ্ট তৈরি হচ্ছে...');

    const prompt = isBn
      ? `You write engaging short educational/explainer Reels scripts in natural spoken Bangla for Facebook Reels, YouTube Shorts, and TikTok.
TOPIC: ${topic || 'Pick an interesting, fresh everyday science, technology, health, psychology, or productivity topic.'}
REQUIREMENTS:
- Write EXACTLY ${linesCount} short punchy Bangla sentences.
- Total length around ${targetWords} Bangla words (6–9 words per line, crisp and easy to narrate).
- Line 1 MUST be a scroll-stopping hook.
- Middle lines explain clear, accurate key facts step by step with strong visual concepts suitable for flat-vector illustration.
- Last line is a crisp takeaway/summary.
- No emojis, no numbering inside lines.
Return JSON only:
{"title":"সংক্ষিপ্ত আকর্ষণীয় শিরোনাম (3-6 words)","topic":"topic name","lines":["sentence 1","sentence 2"],"caption":"2-3 line Bangla Facebook/YouTube description ending with an engaging question","hashtags":["#tag1","#tag2","... 10-12 Bangla & English tags"]}`
      : `You write engaging short educational/explainer Reels scripts in natural crisp English for YouTube Shorts, Instagram Reels, and Facebook Reels.
TOPIC: ${topic || 'Pick a fascinating, fresh science, technology, health, psychology, or productivity topic.'}
REQUIREMENTS:
- Write EXACTLY ${linesCount} short punchy sentences.
- Total length around ${targetWords} words (7–11 words per line).
- Line 1 MUST be a scroll-stopping hook.
- Middle lines explain clear, accurate visual facts step by step suitable for flat-vector illustration.
- Last line is a crisp takeaway.
- No emojis, no numbering inside lines.
Return JSON only:
{"title":"Short catchy title (3-6 words)","topic":"topic name","lines":["sentence 1","sentence 2"],"caption":"2-3 line engaging social description ending with a question","hashtags":["#tag1","#tag2","... 10-12 relevant hashtags"]}`;

    try{
      const r = await B.gemini([{ text: prompt }], { temperature: topic ? 0.72 : 0.95, maxOutputTokens: 2048, fast: true });
      if(!r || !Array.isArray(r.lines) || !r.lines.length){
        throw new Error('স্ক্রিপ্ট ফরম্যাট ঠিক পাওয়া যায়নি। আবার চেষ্টা করুন।');
      }
      if($('vtScript')) $('vtScript').value = r.lines.map(s => String(s).trim()).filter(Boolean).join('\n');
      if(!topic && (r.topic || r.title) && $('vtTopic')) $('vtTopic').value = String(r.topic || r.title);
      VT.meta = {
        title: String(r.title || topic || '').trim(),
        caption: String(r.caption || '').trim(),
        hashtags: Array.isArray(r.hashtags) ? r.hashtags.join(' ') : String(r.hashtags || '').trim()
      };
      updateSeoBox();
      updateScriptStats();
      VT.scenes = [];
      renderScenesList();
      setStatus('✓ স্ক্রিপ্ট ও ফেসবুক/ইউটিউব টাইটেল-ডেসক্রিপশন তৈরি হয়েছে! এবার ভয়েস ওভার ও ভেক্টর সিন তৈরি করুন।', 'ok');
    }catch(err){
      setStatus('✕ স্ক্রিপ্ট তৈরি হয়নি: ' + (err?.message || 'অজানা ত্রুটি'), 'err');
    }finally{
      VT.busy = false;
      if(btn){ btn.textContent = 'AI দিয়ে স্ক্রিপ্ট তৈরি করো'; }
      updateButtons();
    }
  }

  async function generateVectorScenes(){
    const lines = getScriptLines();
    if(!lines.length) throw new Error('আগে স্ক্রিপ্ট লিখুন বা তৈরি করুন।');
    const topic = ($('vtTopic')?.value || '').trim() || lines[0];
    const pal = PALETTES[VT.palette] || PALETTES.neon;
    const isBn = VT.lang === 'bn';

    const prompt = `You are a master motion-graphics vector illustrator designing custom 2D flat-vector art for a 9:16 vertical Reel.
TOPIC: ${topic}
COLOR PALETTE: primary=${pal.primary}, secondary=${pal.secondary}, tertiary=${pal.tertiary}, text=${pal.text}, background=${pal.bgMid}
SCRIPT LINES (${lines.length} scenes — generate EXACTLY ${lines.length} scene objects in the exact same order):
${lines.map((l, i) => `${i}: ${l}`).join('\n')}

For EACH scene, design a UNIQUE, recognizable, layered flat-vector illustration representing that exact sentence!
Every shape sits inside a 400×400 square coordinate space (center is x=200, y=200). Keep main objects centered within [40..360].
ALLOWED SHAPE TYPES:
- {"type":"circle","cx":200,"cy":200,"r":60,"fill":"#hex","stroke":"#hex","strokeWidth":0,"opacity":0.95,"anim":"pulse|float|bob|none"}
- {"type":"ring","cx":200,"cy":200,"r":110,"stroke":"#hex","strokeWidth":6,"opacity":0.6,"anim":"spin|pulse|none"}
- {"type":"ellipse","cx":200,"cy":200,"rx":90,"ry":32,"rot":-20,"fill":"#hex","stroke":"#hex","strokeWidth":0,"opacity":0.9,"anim":"float|spin|none"}
- {"type":"rect","x":120,"y":120,"w":160,"h":120,"rx":16,"rot":0,"fill":"#hex","stroke":"#hex","strokeWidth":0,"opacity":0.95,"anim":"bob|float|pulse|none"}
- {"type":"polygon","points":[[200,60],[310,260],[90,260]],"fill":"#hex","stroke":"","strokeWidth":0,"opacity":0.95,"anim":"pulse|float|none"}
- {"type":"line","x1":80,"y1":300,"x2":320,"y2":120,"stroke":"#hex","strokeWidth":8,"opacity":0.9,"anim":"none"}
- {"type":"path","d":"M... C... Z","fill":"#hex or none","stroke":"#hex","strokeWidth":4,"opacity":0.95,"anim":"float|pulse|bob|none"} (simple clean SVG path commands only!)

RULES:
- Each scene MUST have 6 to 11 thoughtfully composed shapes (background halo/frame + main recognizable topic object + accent highlights/details).
- Use varied, harmonious colors anchored around the palette.
- badge: short 1–3 word label in ${isBn ? 'Bangla' : 'English'}.
- headline: crisp 2–5 word visual title in ${isBn ? 'Bangla' : 'English'}.
- Return JSON ONLY:
{"title":"short overall title","caption":"2-3 line social description ending with a question","hashtags":["#tag1","#tag2"],"scenes":[{"badge":"...","headline":"...","accent":"#38bdf8","motion":"zoom_in|zoom_out|pan_left|pan_right|float","shapes":[...]}]}`;

    const r = await B.gemini([{ text: prompt }], { temperature: 0.72, maxOutputTokens: 8192, fast: false });
    if(!r || !Array.isArray(r.scenes) || !r.scenes.length){
      throw new Error('ভেক্টর সিন ডেটা সঠিক ফরম্যাটে আসেনি। আবার চেষ্টা করুন।');
    }

    if(!VT.meta.title && r.title) VT.meta.title = String(r.title).trim();
    if(!VT.meta.caption && r.caption) VT.meta.caption = String(r.caption).trim();
    if(!VT.meta.hashtags && r.hashtags){
      VT.meta.hashtags = Array.isArray(r.hashtags) ? r.hashtags.join(' ') : String(r.hashtags).trim();
    }
    updateSeoBox();

    const scenes = lines.map((line, idx) => {
      const src = r.scenes[idx] || r.scenes[r.scenes.length - 1] || {};
      const accent = safeColor(src.accent, idx % 2 === 0 ? pal.primary : pal.secondary);
      const rawShapes = Array.isArray(src.shapes) ? src.shapes.slice(0, 14) : [];
      const shapes = rawShapes.map((sh, sIdx) => sanitizeShape(sh, pal, sIdx)).filter(Boolean);
      return {
        index: idx,
        line,
        badge: String(src.badge || `${VT.lang === 'bn' ? 'দৃশ্য' : 'SCENE'} ${idx + 1}`).slice(0, 32),
        headline: String(src.headline || line).slice(0, 72),
        accent,
        motion: ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'float'].includes(src.motion) ? src.motion : 'zoom_in',
        shapes: shapes.length >= 2 ? shapes : buildPreviewVectorShapes(idx, pal)
      };
    });
    return scenes;
  }

  /* ===================================================================
     VOICEOVER TTS & AUDIO UPLOAD
  =================================================================== */
  async function generateVoiceover(){
    const api = B.getApiState();
    const lines = getScriptLines();
    if(!api.hasAccess){ setAudioStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err'); return; }
    if(!lines.length){ setAudioStatus('✕ আগে বাম পাশে স্ক্রিপ্ট লিখুন বা তৈরি করুন।', 'err'); return; }

    const voiceName = ($('vtVoice')?.value || 'Puck').trim();
    const styleKey = ($('vtStyle')?.value || 'explainer').trim();
    const isBn = VT.lang === 'bn';
    const styles = {
      explainer: isBn ? 'Clear, engaging, natural Bangladeshi Bengali explainer voiceover with crisp pauses between sentences.' : 'Clear, engaging educational explainer voiceover with crisp natural pacing.',
      reels: isBn ? 'Energetic, warm, catchy Bengali Reels narrator with natural emotion and clear pauses between lines.' : 'Energetic, warm, scroll-stopping Reels narrator with crisp pacing.',
      calm: isBn ? 'Calm, confident, trustworthy Bengali documentary narration with smooth pauses.' : 'Calm, confident documentary narrator with smooth clear pacing.'
    };
    const fullText = lines.join('\n\n');
    const styleDesc = styles[styleKey] || styles.explainer;
    const btn = $('btnVtGenAudio');
    VT.busy = true;
    if(btn){ btn.disabled = true; btn.textContent = 'অডিও তৈরি হচ্ছে...'; }
    updateButtons();
    setAudioStatus('AI ভয়েস ওভার তৈরি হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন...');

    try{
      let file;
      if(api.managed){
        const res = await B.generateTts({
          text: fullText,
          voiceName,
          styleDesc,
          promptFallback: `${styleDesc}\nRead ONLY the following script clearly with a brief pause after each line:\n\n${fullText}`,
          fileName: 'topic_vector_voiceover'
        });
        file = res.file;
      } else if(typeof B.callGeminiTtsDirect === 'function'){
        const res = await B.callGeminiTtsDirect({
          key: api.key,
          ttsModels: api.ttsModels,
          text: fullText,
          voiceName,
          styleDesc,
          promptFallback: `${styleDesc}\nRead ONLY the following script clearly with a brief pause after each line:\n\n${fullText}`,
          baseName: 'topic_vector_voiceover',
          timeoutMs: 65000
        });
        if(res?.modelUsed) B.setTtsModel(res.modelUsed);
        file = res.file;
      } else {
        const queue = (Array.isArray(api.ttsModels) && api.ttsModels.length)
          ? api.ttsModels
          : ['models/gemini-3.8-flash-lite-tts', 'models/gemini-3.8-flash-tts', 'models/gemini-2.5-flash-preview-tts'];
        let built = null;
        let lastErr = '';
        for(const modelName of queue){
          const is38 = /gemini-3\.8/i.test(modelName);
          const payload = is38
            ? {
                contents: [{ role: 'user', parts: [{ text: fullText, speechMetadata: { style: styleDesc } }] }],
                generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } }
              }
            : {
                contents: [{ role: 'user', parts: [{ text: `${styleDesc}\nRead ONLY this script:\n\n${fullText}` }] }],
                generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } }
              };
          const r = await fetch(B.API + modelName + ':generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': api.key },
            body: JSON.stringify(payload)
          });
          const d = await r.json().catch(() => ({}));
          if(r.ok){
            const parts = d.candidates?.[0]?.content?.parts || [];
            const ap = parts.find(p => p.inlineData?.data || p.inline_data?.data);
            const inline = ap?.inlineData || ap?.inline_data;
            if(inline?.data){
              B.setTtsModel(modelName);
              built = B.decodeTtsAudioToFile(inline.data, inline.mimeType || inline.mime_type || 'audio/wav', 'topic_vector_voiceover');
              break;
            }
          }
          lastErr = d?.error?.message || `HTTP ${r.status}`;
        }
        if(!built) throw new Error(lastErr || 'অডিও তৈরি করা যায়নি।');
        file = built;
      }
      await loadAudioFile(file);
      if(VT.wavUrl) URL.revokeObjectURL(VT.wavUrl);
      VT.wavUrl = URL.createObjectURL(file);
      const player = $('vtAudioPlayer');
      if(player){ player.src = VT.wavUrl; player.style.display = 'block'; }
      const dl = $('btnVtDownloadWav');
      if(dl){
        dl.style.display = 'inline-flex';
        dl.onclick = () => {
          const a = document.createElement('a');
          a.href = VT.wavUrl;
          a.download = 'topic_vector_voiceover.wav';
          a.click();
        };
      }
      setAudioStatus(`✓ অডিও তৈরি সম্পন্ন (${VT.dur.toFixed(1)} সে.)। এবার ভেক্টর অবজেক্ট ও ভিডিও তৈরি করুন।`, 'ok');
    }catch(err){
      setAudioStatus('✕ ' + (err?.message || 'অডিও তৈরি হয়নি।'), 'err');
    }finally{
      VT.busy = false;
      if(btn) btn.textContent = 'AI দিয়ে অডিও তৈরি করো';
      updateButtons();
    }
  }

  async function loadAudioFile(file){
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try{
      VT.audioBuf = await ac.decodeAudioData(await file.arrayBuffer());
      VT.audioFile = file;
      VT.dur = VT.audioBuf.duration;
      if($('vtAudioInfo')) $('vtAudioInfo').textContent = `${file.name} · ${VT.dur.toFixed(1)} সেকেন্ড লোড হয়েছে`;
    }finally{
      ac.close().catch(() => {});
    }
  }

  function buildTimeline(scenes, totalDur){
    const weights = scenes.map(s => Math.max(4, String(s.line || '').split(/\s+/).filter(Boolean).length));
    const sumW = weights.reduce((a, b) => a + b, 0) || 1;
    let cursor = 0;
    const out = scenes.map((sc, i) => {
      const dur = (i === scenes.length - 1) ? Math.max(1.2, totalDur - cursor) : Math.max(1.2, (weights[i] / sumW) * totalDur);
      const start = cursor;
      const end = i === scenes.length - 1 ? totalDur : start + dur;
      cursor = end;
      return { ...sc, start, end, dur: end - start };
    });
    return { scenes: out, dur: totalDur };
  }

  async function buildVectorVideo(withAi){
    const lines = getScriptLines();
    if(!lines.length){ setStatus('✕ আগে বাম পাশে স্ক্রিপ্ট লিখুন বা তৈরি করুন।', 'err'); return; }
    stopPlay();
    VT.busy = true;
    updateButtons();
    const pal = PALETTES[VT.palette] || PALETTES.neon;

    try{
      if(withAi){
        const api = B.getApiState();
        if(!api.hasAccess) throw new Error('AI ভেক্টর সিন বানাতে উপরে API সংযোগ দিন অথবা "ভয়েস ছাড়া ভেক্টর প্রিভিউ" চাপুন।');
        setStatus('প্রতিটি বাক্যের জন্য নতুন কাস্টম ভেক্টর অবজেক্ট জেনারেট হচ্ছে...');
        VT.scenes = await generateVectorScenes();
      } else {
        VT.scenes = lines.map((line, i) => ({
          index: i,
          line,
          badge: `${VT.lang === 'bn' ? 'দৃশ্য' : 'SCENE'} ${i + 1}`,
          headline: line.split(/\s+/).slice(0, 5).join(' '),
          accent: i % 2 === 0 ? pal.primary : pal.secondary,
          motion: ['zoom_in', 'float', 'pan_left', 'pan_right'][i % 4],
          shapes: buildPreviewVectorShapes(i, pal)
        }));
      }

      const targetDur = VT.audioBuf ? VT.dur : Math.max(6, lines.length * 3.8);
      VT.dur = targetDur;
      VT.timeline = buildTimeline(VT.scenes, targetDur);
      VT.playOffset = 0;
      renderScenesList();
      renderFrame(0);
      updateTime(0);
      if($('vtSeek')) $('vtSeek').value = 0;
      setStatus(
        withAi
          ? `✓ ${VT.scenes.length}টি কাস্টম ভেক্টর সিন তৈরি হয়েছে! এখন প্লে বা এক্সপোর্ট করুন।`
          : `✓ ${VT.scenes.length}টি প্রিভিউ ভেক্টর সিন লোড হয়েছে (${targetDur.toFixed(1)} সে.)।`,
        'ok'
      );
    }catch(err){
      setStatus('✕ ' + (err?.message || 'ভেক্টর সিন তৈরি হয়নি।'), 'err');
    }finally{
      VT.busy = false;
      updateButtons();
    }
  }

  /* ===================================================================
     CANVAS 2D VECTOR RENDERER (1080×1920)
  =================================================================== */
  function drawShape(g, sh, t){
    g.save();
    g.globalAlpha = sh.opacity ?? 1;

    // Animated transform around local center (default 200,200)
    const ox = sh.cx ?? (sh.type === 'rect' ? sh.x + sh.w / 2 : 200);
    const oy = sh.cy ?? (sh.type === 'rect' ? sh.y + sh.h / 2 : 200);
    let dx = 0, dy = 0, rotRad = (sh.rot || 0) * Math.PI / 180, sc = 1;
    if(sh.anim === 'float') dy = Math.sin(t * 2.1) * 10;
    else if(sh.anim === 'bob') dy = Math.abs(Math.sin(t * 2.6)) * -14;
    else if(sh.anim === 'pulse') sc = 1 + Math.sin(t * 2.8) * 0.06;
    else if(sh.anim === 'spin') rotRad += t * 0.45;
    else if(sh.anim === 'sway') rotRad += Math.sin(t * 1.8) * 0.14;
    else if(sh.anim === 'orbit'){ dx = Math.cos(t * 1.6) * 14; dy = Math.sin(t * 1.6) * 14; }

    g.translate(ox + dx, oy + dy);
    if(rotRad) g.rotate(rotRad);
    if(sc !== 1) g.scale(sc, sc);
    g.translate(-ox, -oy);

    g.lineCap = 'round';
    g.lineJoin = 'round';

    const paint = () => {
      if(sh.fill && sh.fill !== 'none'){
        g.fillStyle = sh.fill;
        g.fill();
      }
      if(sh.stroke && sh.stroke !== 'none' && (sh.strokeWidth || 0) > 0){
        g.strokeStyle = sh.stroke;
        g.lineWidth = sh.strokeWidth;
        g.stroke();
      }
    };

    if(sh.type === 'circle' || sh.type === 'ring'){
      g.beginPath();
      g.arc(sh.cx, sh.cy, sh.r, 0, TAU);
      paint();
    } else if(sh.type === 'ellipse'){
      g.beginPath();
      g.ellipse(sh.cx, sh.cy, sh.rx, sh.ry, 0, 0, TAU);
      paint();
    } else if(sh.type === 'rect'){
      g.beginPath();
      if(typeof g.roundRect === 'function') g.roundRect(sh.x, sh.y, sh.w, sh.h, sh.rx || 0);
      else g.rect(sh.x, sh.y, sh.w, sh.h);
      paint();
    } else if(sh.type === 'polygon'){
      g.beginPath();
      sh.points.forEach(([px, py], i) => { if(i === 0) g.moveTo(px, py); else g.lineTo(px, py); });
      g.closePath();
      paint();
    } else if(sh.type === 'line'){
      g.beginPath();
      g.moveTo(sh.x1, sh.y1);
      g.lineTo(sh.x2, sh.y2);
      g.strokeStyle = sh.stroke || '#fff';
      g.lineWidth = sh.strokeWidth || 6;
      g.stroke();
    } else if(sh.type === 'path'){
      const p2d = getCachedPath(sh.d);
      if(p2d){
        if(sh.fill && sh.fill !== 'none'){ g.fillStyle = sh.fill; g.fill(p2d); }
        if(sh.stroke && sh.stroke !== 'none' && (sh.strokeWidth || 0) > 0){
          g.strokeStyle = sh.stroke;
          g.lineWidth = sh.strokeWidth;
          g.stroke(p2d);
        }
      }
    }
    g.restore();
  }

  function wrapLines(g, text, maxW){
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if(!words.length) return [];
    const lines = [];
    let cur = '';
    for(const w of words){
      const next = cur ? cur + ' ' + w : w;
      if(cur && g.measureText(next).width > maxW){
        lines.push(cur);
        cur = w;
      } else {
        cur = next;
      }
    }
    if(cur) lines.push(cur);
    return lines;
  }

  function drawScene(g, sc, localT, globalT, pal){
    const p = sc.dur > 0 ? clamp(localT / sc.dur, 0, 1) : 0;

    // 1. Rich Background Gradient
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.bgTop);
    bg.addColorStop(0.52, pal.bgMid);
    bg.addColorStop(1, pal.bgBot);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle radial halo synced to scene accent
    const halo = g.createRadialGradient(W / 2, 790, 40, W / 2, 790, 560);
    halo.addColorStop(0, sc.accent || pal.primary);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalAlpha = pal.isLight ? 0.14 : 0.24;
    g.fillStyle = halo;
    g.fillRect(0, 0, W, H);
    g.restore();

    // 2. Ambient Motion Particles
    if(VT.optParticles){
      g.save();
      g.fillStyle = pal.particle;
      for(let i = 0; i < 22; i++){
        const px = ((i * 193 + 90 + Math.sin(globalT * 0.6 + i) * 32) % (W - 80)) + 40;
        const py = ((i * 271 + 120 - globalT * (18 + (i % 4) * 8)) % H + H) % H;
        const r = 3 + (i % 4) * 2.1;
        g.beginPath();
        g.arc(px, py, r, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    // 3. Top Story Progress Bar
    const totalP = VT.dur > 0 ? clamp(globalT / VT.dur, 0, 1) : 0;
    g.fillStyle = pal.isLight ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.14)';
    g.fillRect(64, 88, W - 128, 7);
    g.fillStyle = sc.accent || pal.primary;
    g.fillRect(64, 88, (W - 128) * totalP, 7);

    // 4. Optional Top Scene Badge
    if(VT.optBadge && sc.badge){
      g.save();
      g.font = `700 30px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
      const bw = Math.min(760, g.measureText(sc.badge).width + 64);
      const bx = W / 2 - bw / 2;
      g.fillStyle = pal.cardBg;
      g.strokeStyle = sc.accent || pal.primary;
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(bx, 152, bw, 66, 33);
      g.fill();
      g.stroke();
      g.fillStyle = sc.accent || pal.primary;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(sc.badge, W / 2, 186);
      g.restore();
    }

    // 5. Scene Headline
    if(sc.headline){
      g.save();
      g.font = `700 60px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
      g.fillStyle = pal.text;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const hLines = wrapLines(g, sc.headline, 920).slice(0, 2);
      hLines.forEach((ln, idx) => {
        g.fillText(ln, W / 2, 304 + idx * 74);
      });
      g.restore();
    }

    // 6. Central Framed Custom Vector Illustration Stage
    const boxSize = 760;
    const boxX = (W - boxSize) / 2;
    const boxY = 470;
    g.save();
    g.fillStyle = pal.cardBg;
    g.strokeStyle = pal.cardStroke;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(boxX, boxY, boxSize, boxSize, 48);
    g.fill();
    g.stroke();
    g.clip();

    // Camera motion inside vector stage
    const enter = easeOutCubic(clamp(localT / 0.45, 0, 1));
    let camScale = 0.88 + 0.12 * enter;
    let camX = 0, camY = 0;
    if(sc.motion === 'zoom_in') camScale *= 0.96 + 0.10 * p;
    else if(sc.motion === 'zoom_out') camScale *= 1.08 - 0.10 * p;
    else if(sc.motion === 'pan_left') camX = lerp(24, -24, p);
    else if(sc.motion === 'pan_right') camX = lerp(-24, 24, p);
    else camY = Math.sin(globalT * 1.8) * 10;

    g.translate(W / 2 + camX, boxY + boxSize / 2 + camY);
    g.scale(camScale, camScale);
    const vecScale = (boxSize * 0.84) / 400;
    g.scale(vecScale, vecScale);
    g.translate(-200, -200);

    (sc.shapes || []).forEach(sh => drawShape(g, sh, globalT));
    g.restore();

    // 7. Highlighted Word-by-Word Captions
    if(VT.optCaption && sc.line){
      const words = String(sc.line).trim().split(/\s+/).filter(Boolean);
      const activeIdx = Math.min(words.length - 1, Math.floor(p * words.length));
      g.save();
      g.font = `700 48px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
      const capLines = [];
      let cur = [];
      let curW = 0;
      const spaceW = g.measureText(' ').width;
      const maxCapW = 860;
      words.forEach((w, idx) => {
        const ww = g.measureText(w).width;
        if(cur.length && curW + spaceW + ww > maxCapW){
          capLines.push(cur);
          cur = [{ w, ww, idx }];
          curW = ww;
        } else {
          cur.push({ w, ww, idx });
          curW += (cur.length > 1 ? spaceW : 0) + ww;
        }
      });
      if(cur.length) capLines.push(cur);
      const shownLines = capLines.slice(0, 3);
      const boxH = shownLines.length * 70 + 48;
      const cy = 1320;

      g.fillStyle = pal.captionBg;
      g.beginPath();
      g.roundRect(70, cy, W - 140, boxH, 28);
      g.fill();

      g.textAlign = 'left';
      g.textBaseline = 'middle';
      shownLines.forEach((ln, li) => {
        const totalLW = ln.reduce((a, b) => a + b.ww, 0) + spaceW * (ln.length - 1);
        let lx = W / 2 - totalLW / 2;
        const ly = cy + 24 + 35 + li * 70;
        ln.forEach(tok => {
          const isActive = tok.idx === activeIdx;
          if(isActive){
            g.fillStyle = sc.accent || pal.primary;
            g.beginPath();
            g.roundRect(lx - 10, ly - 30, tok.ww + 20, 60, 14);
            g.fill();
            g.fillStyle = pal.isLight ? '#ffffff' : '#06101f';
          } else {
            g.fillStyle = '#f8fafc';
          }
          g.fillText(tok.w, lx, ly);
          lx += tok.ww + spaceW;
        });
      });
      g.restore();
    }

    // 8. Optional Brand Footer
    const brand = String(VT.brand || '').trim();
    if(brand){
      g.save();
      g.font = `700 32px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;
      g.fillStyle = pal.muted;
      g.globalAlpha = 0.85;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(brand, W / 2, 1785);
      g.restore();
    }
  }

  function renderFrame(t){
    if(!ctx) return;
    const pal = PALETTES[VT.palette] || PALETTES.neon;
    if(!VT.timeline || !VT.timeline.scenes.length){
      const now = performance.now() / 1000;
      const sampleTopic = ($('vtTopic')?.value || '').trim();
      drawScene(ctx, {
        badge: VT.lang === 'bn' ? 'যেকোনো টপিক ভেক্টর' : 'CUSTOM VECTOR REEL',
        headline: sampleTopic || (VT.lang === 'bn' ? 'আপনার টপিকে নতুন ভেক্টর ভিডিও' : 'Custom Vector Video for Any Topic'),
        line: VT.lang === 'bn' ? 'যেকোনো টপিক লিখুন, নতুন ভেক্টর অবজেক্ট তৈরি করে ভিডিও বানান।' : 'Type any topic to generate custom animated vector scenes.',
        accent: pal.primary,
        motion: 'float',
        dur: 8,
        shapes: buildPreviewVectorShapes(Math.floor(now / 5) % 4, pal)
      }, now % 8, now, pal);
      return;
    }

    const scenes = VT.timeline.scenes;
    const ct = clamp(t, 0, VT.dur);
    let idx = scenes.findIndex(s => ct >= s.start && ct < s.end);
    if(idx < 0) idx = scenes.length - 1;
    const sc = scenes[idx];
    const localT = ct - sc.start;
    const fadeDur = 0.38;
    const left = sc.end - ct;

    if(idx < scenes.length - 1 && left < fadeDur){
      const alpha = easeInOutCubic(1 - left / fadeDur);
      drawScene(ctx, sc, localT, ct, pal);
      if(!transCanvas){
        transCanvas = document.createElement('canvas');
        transCanvas.width = W; transCanvas.height = H;
        transCtx = transCanvas.getContext('2d');
      }
      drawScene(transCtx, scenes[idx + 1], 0, ct, pal);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(transCanvas, 0, 0);
      ctx.restore();
      return;
    }
    drawScene(ctx, sc, localT, ct, pal);
  }

  /* ===================================================================
     PLAYBACK & VIDEO EXPORT
  =================================================================== */
  function updateTime(t){
    const lbl = $('vtTimeLbl');
    if(lbl) lbl.textContent = `${B.fmt(t)} / ${B.fmt(VT.dur || 0)}`;
    const seek = $('vtSeek');
    if(seek && VT.dur > 0) seek.value = Math.round((clamp(t, 0, VT.dur) / VT.dur) * 1000);
  }

  function stopPlay(){
    VT.playing = false;
    if(VT.src){ try{ VT.src.stop(); }catch(_){} VT.src = null; }
    if(VT.ac){ try{ VT.ac.close(); }catch(_){} VT.ac = null; }
    if($('btnVtPlay')) $('btnVtPlay').textContent = '▶ চালাও';
  }

  function startPlay(){
    if(!VT.timeline || VT.playing) return;
    if(VT.playOffset >= VT.dur - 0.05) VT.playOffset = 0;
    VT.playing = true;
    if($('btnVtPlay')) $('btnVtPlay').textContent = '⏸ থামাও';

    if(VT.audioBuf){
      VT.ac = new (window.AudioContext || window.webkitAudioContext)();
      VT.src = VT.ac.createBufferSource();
      VT.src.buffer = VT.audioBuf;
      VT.src.connect(VT.ac.destination);
      VT.playStart = VT.ac.currentTime;
      VT.src.start(VT.playStart, VT.playOffset);
    } else {
      VT.playStart = performance.now() / 1000;
    }

    const tick = () => {
      if(!VT.playing) return;
      const elapsed = VT.audioBuf && VT.ac
        ? VT.playOffset + (VT.ac.currentTime - VT.playStart)
        : VT.playOffset + (performance.now() / 1000 - VT.playStart);
      if(elapsed >= VT.dur){
        renderFrame(VT.dur);
        updateTime(VT.dur);
        stopPlay();
        VT.playOffset = 0;
        return;
      }
      renderFrame(elapsed);
      updateTime(elapsed);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  async function exportVideo(){
    if(!VT.timeline || VT.exporting) return;
    stopPlay();
    VT.exporting = true;
    updateButtons();
    const barWrap = $('vtExportBar');
    const barFill = barWrap?.querySelector('i');
    const info = $('vtExportInfo');
    const btn = $('btnVtExport');
    if(barWrap) barWrap.style.display = 'block';
    if(barFill) barFill.style.width = '0%';
    if(info) info.textContent = 'সম্পূর্ণ MP4 ভিডিও তৈরি হচ্ছে... অনুগ্রহ করে অপেক্ষা করুন।';

    try{
      if(typeof B.exportVideoMp4 !== 'function'){
        throw new Error('ভিডিও এক্সপোর্ট ইঞ্জিন লোড হয়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।');
      }
      const res = await B.exportVideoMp4({
        canvas,
        audioBuf: VT.audioBuf || null,
        dur: VT.dur,
        fps: FPS,
        renderFrameFn: t => renderFrame(Math.max(0, t)),
        onProgress: pct => {
          if(barFill) barFill.style.width = `${pct}%`;
          if(btn) btn.textContent = `এক্সপোর্ট হচ্ছে... ${pct}%`;
        }
      });

      const slug = (VT.meta.title || $('vtTopic')?.value || 'vector_reel').replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_').slice(0, 36);
      const fileName = `${slug || 'vector_reel'}.${res.ext}`;
      if(typeof B.triggerDownload === 'function'){
        B.triggerDownload(res.blob, fileName);
      } else {
        const url = URL.createObjectURL(res.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      const mb = (res.blob.size / (1024 * 1024)).toFixed(1);
      if(info){
        info.textContent = res.codec === 'avc1'
          ? `✓ সম্পূর্ণ MP4 (H.264 · ${mb} MB) ডাউনলোড হয়েছে। সরাসরি ফেসবুক, ইনস্টাগ্রাম, টিকটক ও ইউটিউবে আপলোড করা যাবে।`
          : `✓ এক্সপোর্ট সম্পন্ন! (${res.ext.toUpperCase()} · ${mb} MB)`;
      }
    }catch(err){
      if(info) info.textContent = '✕ এক্সপোর্ট ব্যর্থ: ' + (err?.message || 'অজানা ত্রুটি');
    }finally{
      VT.exporting = false;
      if(btn) btn.textContent = '⬇ এক্সপোর্ট ও ডাউনলোড';
      updateButtons();
      renderFrame(0);
    }
  }

  /* ===================================================================
     EVENTS & LIFECYCLE
  =================================================================== */
  function wireEvents(){
    document.querySelectorAll('#vtLangSeg button').forEach(btn => {
      btn.classList.toggle('on', btn.dataset.vtlang === VT.lang);
      btn.onclick = () => {
        VT.lang = btn.dataset.vtlang || 'bn';
        B.lsSet('rms_vt_lang', VT.lang);
        document.querySelectorAll('#vtLangSeg button').forEach(b => b.classList.toggle('on', b.dataset.vtlang === VT.lang));
        updateSeoBox();
        if(!VT.timeline) renderFrame(0);
      };
    });

    document.querySelectorAll('[data-vt-sample]').forEach(btn => {
      btn.onclick = () => {
        const val = btn.getAttribute('data-vt-sample') || '';
        if($('vtTopic')) $('vtTopic').value = val;
        if(!VT.timeline) renderFrame(0);
      };
    });

    if($('vtPalette')){
      $('vtPalette').value = VT.palette;
      $('vtPalette').onchange = e => {
        VT.palette = e.target.value || 'neon';
        B.lsSet('rms_vt_palette', VT.palette);
        renderFrame(VT.timeline ? VT.playOffset : 0);
      };
    }
    if($('vtBrand')){
      $('vtBrand').value = VT.brand;
      $('vtBrand').oninput = e => {
        VT.brand = e.target.value;
        B.lsSet('rms_vt_brand', VT.brand);
        renderFrame(VT.timeline ? VT.playOffset : 0);
      };
    }
    if($('vtScript')) $('vtScript').oninput = () => { updateScriptStats(); updateButtons(); };
    if($('vtTopic')) $('vtTopic').oninput = () => { if(!VT.timeline) renderFrame(0); };

    if($('vtOptCaption')) $('vtOptCaption').onchange = e => { VT.optCaption = e.target.checked; renderFrame(VT.playOffset); };
    if($('vtOptBadge')) $('vtOptBadge').onchange = e => { VT.optBadge = e.target.checked; renderFrame(VT.playOffset); };
    if($('vtOptParticles')) $('vtOptParticles').onchange = e => { VT.optParticles = e.target.checked; renderFrame(VT.playOffset); };

    if($('btnVtGenScript')) $('btnVtGenScript').onclick = generateTopicScript;
    if($('btnVtCopyScript')) $('btnVtCopyScript').onclick = e => B.copyText($('vtScript')?.value || '', e.target);
    if($('btnVtCopySeo')) $('btnVtCopySeo').onclick = e => B.copyText($('vtSeoBox')?.textContent || '', e.target);
    if($('btnVtGenAudio')) $('btnVtGenAudio').onclick = generateVoiceover;
    if($('btnVtBuild')) $('btnVtBuild').onclick = () => buildVectorVideo(true);
    if($('btnVtPreviewSilent')) $('btnVtPreviewSilent').onclick = () => buildVectorVideo(false);

    const drop = $('vtDrop');
    const fileInp = $('vtAudioFile');
    if(drop && fileInp){
      drop.onclick = () => fileInp.click();
      drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = () => drop.classList.remove('over');
      drop.ondrop = async e => {
        e.preventDefault(); drop.classList.remove('over');
        const f = e.dataTransfer?.files?.[0];
        if(f) await loadAudioFile(f).catch(err => setAudioStatus('✕ ' + err.message, 'err'));
        updateButtons();
      };
      fileInp.onchange = async e => {
        const f = e.target?.files?.[0];
        if(f) await loadAudioFile(f).catch(err => setAudioStatus('✕ ' + err.message, 'err'));
        updateButtons();
      };
    }

    if($('btnVtPlay')) $('btnVtPlay').onclick = () => VT.playing ? stopPlay() : startPlay();
    if($('vtSeek')){
      $('vtSeek').oninput = e => {
        if(!VT.timeline) return;
        const t = (e.target.value / 1000) * VT.dur;
        const was = VT.playing;
        stopPlay();
        VT.playOffset = t;
        renderFrame(t);
        updateTime(t);
        if(was) startPlay();
      };
    }
    if($('btnVtExport')) $('btnVtExport').onclick = exportVideo;
  }

  function startIdleLoop(){
    const loop = () => {
      if(B.isActiveStudio('topic') && !VT.playing && !VT.exporting && !VT.timeline){
        renderFrame(0);
      }
      VT.idleRaf = requestAnimationFrame(loop);
    };
    loop();
  }

  window.VT_STUDIO = {
    onApiStateChange: updateButtons,
    onActivate: () => {
      updateScriptStats();
      updateButtons();
      renderFrame(VT.timeline ? VT.playOffset : 0);
    },
    stopPlay
  };

  wireEvents();
  updateScriptStats();
  updateButtons();
  startIdleLoop();
})();
