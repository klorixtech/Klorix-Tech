/* =====================================================================
   BANGLA 2D PRO — CHARACTER STORY STUDIO ENGINE (9:16 · 1080×1920 · 30fps)
   Integrates window.BANGLA_2D_ANIM (7 presets + custom characters,
   7 emotions, 8 smooth-blended gestures, walking, RMS lip-sync, camera
   wide/medium/close/shake, 7 backgrounds, 23 animated props) into
   Reels Maker Studio via window.RMS_BRIDGE without touching existing tabs.
===================================================================== */
(function () {
  'use strict';

  const B = window.RMS_BRIDGE;
  const A = window.BANGLA_2D_ANIM;
  if (!B || !A) return;

  const $ = (id) => document.getElementById(id);
  const W = 1080, H = 1920, FPS = 30;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function safeHex(val, fallback) {
    const s = String(val || '').trim();
    return /^#[0-9a-f]{3,6}$/i.test(s) ? s : fallback;
  }

  function loadCustomChars() {
    try {
      const raw = JSON.parse(B.lsGet('rms_a2d_custom_chars') || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (_) {
      return {};
    }
  }

  function saveCustomChars(map) {
    B.lsSet('rms_a2d_custom_chars', JSON.stringify(map || {}));
  }

  const BUILTIN_STORIES = [
    {
      title: 'চা-দোকানের সততার গল্প',
      bg: 'teastall',
      caption: 'ছোট্ট একটি সততার সিদ্ধান্ত কীভাবে মানুষের জীবন বদলে দেয়। শেষ পর্যন্ত দেখুন!',
      hashtags: '#BanglaStory #MoralStory #2DAnimation #Reels #Bangladesh',
      scenes: [
        {
          line: 'বিকেল বেলা গ্রামের চায়ের দোকানে জমেছিল দারুণ আড্ডা।',
          bg: 'teastall',
          camera: { zoom: 1.0, fx: 270, fy: 480, shake: 0 },
          chars: [
            { preset: 'youngMan', x: 145, y: 690, emotion: 'happy', gesture: 'wave', fromGesture: 'idle', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'elder', x: 385, y: 690, emotion: 'happy', gesture: 'explain', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Sun', x: 455, y: 180, s: 0.9, layer: 'far' },
            { type: 'Cloud', x: 130, y: 205, s: 1.0, layer: 'far' },
            { type: 'TeaStall', x: 270, y: 675, s: 1.15, layer: 'far' },
            { type: 'Tree', x: 65, y: 665, s: 1.15, layer: 'far' },
            { type: 'TeaCup', x: 255, y: 618, s: 0.85, layer: 'near' }
          ],
          rain: false
        },
        {
          line: 'হঠাৎ দাদা টেবিলের ওপর টাকার একটি বান্ডিল ফেলে চলে গেলেন।',
          bg: 'teastall',
          camera: { zoom: 1.25, fx: 270, fy: 520, shake: 0 },
          chars: [
            { preset: 'youngMan', x: 165, y: 690, emotion: 'surprised', gesture: 'point', fromGesture: 'wave', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'boy', x: 375, y: 690, emotion: 'worried', gesture: 'think', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'TeaStall', x: 270, y: 675, s: 1.15, layer: 'far' },
            { type: 'Table', x: 275, y: 700, s: 0.95, layer: 'near' },
            { type: 'Money', x: 275, y: 632, s: 0.95, layer: 'near' }
          ],
          rain: false
        },
        {
          line: 'রাকিব দৌড়ে রিকশা থামিয়ে টাকাগুলো দাদার হাতে ফিরিয়ে দিল।',
          bg: 'village',
          camera: { zoom: 1.0, fx: 270, fy: 480, shake: 0 },
          chars: [
            { preset: 'youngMan', x: 155, y: 690, emotion: 'happy', gesture: 'hold', fromGesture: 'point', speaking: false, lookAt: 1, flip: false, walking: true },
            { preset: 'elder', x: 385, y: 690, emotion: 'surprised', gesture: 'cheer', fromGesture: 'explain', speaking: true, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Cloud', x: 150, y: 195, s: 0.95, layer: 'far' },
            { type: 'Sun', x: 445, y: 185, s: 0.9, layer: 'far' },
            { type: 'Tree', x: 475, y: 660, s: 1.15, layer: 'far' },
            { type: 'Rickshaw', x: 270, y: 685, s: 1.0, layer: 'far' },
            { type: 'Money', x: 240, y: 585, s: 0.78, layer: 'near' }
          ],
          rain: false
        },
        {
          line: 'দাদা খুশি হয়ে বললেন, সততাই মানুষের সবচেয়ে বড় পুরস্কার!',
          bg: 'cream',
          camera: { zoom: 1.18, fx: 270, fy: 495, shake: 0 },
          chars: [
            { preset: 'elder', x: 180, y: 690, emotion: 'happy', gesture: 'explain', fromGesture: 'cheer', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'youngMan', x: 360, y: 690, emotion: 'happy', gesture: 'cheer', fromGesture: 'hold', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Bulb', x: 270, y: 310, s: 1.1, layer: 'far' },
            { type: 'Trophy', x: 270, y: 688, s: 1.05, layer: 'near' }
          ],
          rain: false
        }
      ]
    },
    {
      title: 'বৃষ্টির দিনে স্কুল ও স্বপ্ন',
      bg: 'rainy',
      caption: 'বৃষ্টি থামিয়ে রাখতে পারে না যে শিশুটি প্রতিদিন স্কুলে যায়।',
      hashtags: '#Bangladesh #Education #2DStory #BanglaReels',
      scenes: [
        {
          line: 'সকাল থেকেই আকাশ কালো করে ঝরছিল মুষলধারে বৃষ্টি।',
          bg: 'rainy',
          camera: { zoom: 1.0, fx: 270, fy: 480, shake: 0 },
          chars: [
            { preset: 'girl', x: 165, y: 690, emotion: 'worried', gesture: 'idle', fromGesture: 'idle', speaking: false, lookAt: 1, flip: false, walking: true },
            { preset: 'mother', x: 375, y: 690, emotion: 'happy', gesture: 'wave', fromGesture: 'idle', speaking: true, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Cloud', x: 155, y: 195, s: 1.15, layer: 'far' },
            { type: 'Cloud', x: 375, y: 215, s: 1.1, layer: 'far' },
            { type: 'House', x: 390, y: 660, s: 0.95, layer: 'far' },
            { type: 'Bag', x: 115, y: 690, s: 0.72, layer: 'near' }
          ],
          rain: true
        },
        {
          line: 'মা বললেন, আজ স্কুলে যাওয়া বাদ দাও। কিন্তু তানিয়া হাসিমুখে বের হলো।',
          bg: 'school',
          camera: { zoom: 1.15, fx: 270, fy: 500, shake: 0 },
          chars: [
            { preset: 'girl', x: 185, y: 690, emotion: 'happy', gesture: 'cheer', fromGesture: 'idle', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'hijabWoman', x: 365, y: 690, emotion: 'happy', gesture: 'point', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'School', x: 270, y: 655, s: 1.05, layer: 'far' },
            { type: 'Sun', x: 450, y: 180, s: 0.85, layer: 'far' },
            { type: 'Book', x: 270, y: 610, s: 0.8, layer: 'near' }
          ],
          rain: false
        },
        {
          line: 'নিয়মিত চেষ্টা তাকে একদিন স্কুলের সেরা ট্রফি এনে দিল!',
          bg: 'room',
          camera: { zoom: 1.22, fx: 270, fy: 500, shake: 0 },
          chars: [
            { preset: 'girl', x: 185, y: 690, emotion: 'happy', gesture: 'cheer', fromGesture: 'wave', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'youngWoman', x: 365, y: 690, emotion: 'happy', gesture: 'explain', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Clock', x: 120, y: 265, s: 0.85, layer: 'far' },
            { type: 'Table', x: 275, y: 700, s: 1.0, layer: 'near' },
            { type: 'Laptop', x: 225, y: 626, s: 0.8, layer: 'near' },
            { type: 'Trophy', x: 315, y: 626, s: 0.88, layer: 'near' }
          ],
          rain: false
        }
      ]
    },
    {
      title: 'সব ৭টি চরিত্র ও প্রপস শোরুম',
      bg: 'cream',
      caption: 'নতুন বাংলা ২ডি অ্যানিমেশন প্রো লাইব্রেরির সব চরিত্র ও প্রপস একসাথে!',
      hashtags: '#Bangla2DAnimation #Rig #CharacterDesign #Reels',
      scenes: [
        {
          line: 'তরুণ, তরুণী ও হিজাবী চরিত্রের স্মুথ হাত নাড়া ও ইশারা।',
          bg: 'cream',
          camera: { zoom: 1.0, fx: 270, fy: 480, shake: 0 },
          chars: [
            { preset: 'youngMan', x: 105, y: 690, emotion: 'happy', gesture: 'wave', fromGesture: 'idle', speaking: true, lookAt: 1, flip: false, walking: false },
            { preset: 'youngWoman', x: 270, y: 690, emotion: 'surprised', gesture: 'explain', fromGesture: 'idle', speaking: false, lookAt: 0, flip: false, walking: false },
            { preset: 'hijabWoman', x: 435, y: 690, emotion: 'happy', gesture: 'point', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
          ],
          props: [
            { type: 'Bulb', x: 270, y: 280, s: 1.05, layer: 'far' },
            { type: 'Phone', x: 140, y: 688, s: 0.85, layer: 'near' },
            { type: 'Book', x: 270, y: 688, s: 0.85, layer: 'near' },
            { type: 'Paper', x: 410, y: 688, s: 0.82, layer: 'near' }
          ],
          rain: false
        },
        {
          line: 'মা, মুরুব্বি দাদা এবং দুই শিশু — হাঁটা ও আবেগের নিখুঁত অভিনয়!',
          bg: 'village',
          camera: { zoom: 1.0, fx: 270, fy: 480, shake: 0 },
          chars: [
            { preset: 'mother', x: 110, y: 690, emotion: 'sad', gesture: 'hips', fromGesture: 'idle', speaking: false, lookAt: 1, flip: false, walking: false },
            { preset: 'elder', x: 270, y: 690, emotion: 'thinking', gesture: 'think', fromGesture: 'idle', speaking: true, lookAt: 0, flip: false, walking: false },
            { preset: 'boy', x: 400, y: 690, emotion: 'happy', gesture: 'cheer', fromGesture: 'idle', speaking: false, lookAt: -1, flip: false, walking: false },
            { preset: 'girl', x: 475, y: 690, emotion: 'worried', gesture: 'idle', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: true }
          ],
          props: [
            { type: 'Sun', x: 455, y: 185, s: 0.9, layer: 'far' },
            { type: 'Cloud', x: 145, y: 195, s: 1.0, layer: 'far' },
            { type: 'Car', x: 155, y: 688, s: 0.85, layer: 'far' },
            { type: 'Tree', x: 470, y: 660, s: 1.0, layer: 'far' }
          ],
          rain: false
        }
      ]
    }
  ];

  const A2D = {
    lang: B.lsGet('rms_a2d_lang') || 'bn',
    brand: B.lsGet('rms_a2d_brand') || '',
    optCaption: true,
    customChars: loadCustomChars(),
    presetIdx: 0,
    scenes: [],
    selectedSceneIdx: 0,
    selectedCharIdx: 0,
    meta: { title: '', caption: '', hashtags: '' },
    audioBuf: null,
    audioFile: null,
    rms: [],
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
    exporting: false,
    lastGestureChangeFrame: 0
  };

  const canvas = $('a2dStage');
  const ctx = canvas ? canvas.getContext('2d') : null;

  function getAllCharacterLooks() {
    const map = {};
    Object.keys(A.PRESETS).forEach((k) => { map[k] = A.PRESETS[k]; });
    Object.keys(A2D.customChars).forEach((k) => { map[k] = A2D.customChars[k]; });
    return map;
  }

  function getCharLabel(key) {
    const all = getAllCharacterLooks();
    const item = all[key];
    if (!item) return key;
    return item.labelBn || item.name || item.labelEn || key;
  }

  function setStatus(msg, cls = '') {
    const el = $('a2dStatus');
    if (!el) return;
    if (!msg) { el.style.display = 'none'; el.textContent = ''; el.className = 'td-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'td-status' + (cls ? ' ' + cls : '');
  }

  function setAudioStatus(msg, cls = '') {
    const el = $('a2dAudioStatus');
    if (!el) return;
    if (!msg) { el.style.display = 'none'; el.textContent = ''; el.className = 'tts-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'tts-status' + (cls ? ' ' + cls : '');
  }

  function getScriptLines() {
    const raw = ($('a2dScript')?.value || '').trim();
    return raw.split(/\n+/).map((s) => s.trim()).filter(Boolean).slice(0, 18);
  }

  function updateScriptStats() {
    const el = $('a2dScriptStats');
    if (!el) return;
    const lines = getScriptLines();
    if (!lines.length) { el.textContent = ''; return; }
    const words = lines.join(' ').split(/\s+/).filter(Boolean).length;
    el.textContent = `${lines.length} দৃশ্য · ${words} শব্দ`;
  }

  function updateSeoBox() {
    const head = $('a2dSeoHead');
    const box = $('a2dSeoBox');
    if (!head || !box) return;
    const isBn = A2D.lang === 'bn';
    const parts = [];
    if (A2D.meta.title) parts.push(`${isBn ? 'শিরোনাম' : 'Title'}: ${A2D.meta.title}`);
    if (A2D.meta.caption) parts.push(`${isBn ? 'ডেসক্রিপশন' : 'Description'}:\n${A2D.meta.caption}`);
    if (A2D.meta.hashtags) parts.push(`${isBn ? 'হ্যাশট্যাগ' : 'Hashtags'}:\n${A2D.meta.hashtags}`);
    const out = parts.join('\n\n').trim();
    if (out) {
      box.textContent = out;
      box.style.display = 'block';
      head.style.display = 'block';
    } else {
      box.style.display = 'none';
      head.style.display = 'none';
    }
  }

  function updateButtons() {
    const api = B.getApiState();
    const hasAi = Boolean(api.hasAccess);
    const hasScript = getScriptLines().length > 0;
    const hasTimeline = Boolean(A2D.timeline && A2D.timeline.scenes.length);
    if ($('btnA2dGenStory')) $('btnA2dGenStory').disabled = !hasAi || A2D.busy;
    if ($('btnA2dGenAudio')) $('btnA2dGenAudio').disabled = !hasAi || !hasScript || A2D.busy;
    if ($('btnA2dBuild')) $('btnA2dBuild').disabled = (!hasScript && !A2D.scenes.length) || A2D.busy;
    if ($('btnA2dPlay')) $('btnA2dPlay').disabled = !hasTimeline || A2D.exporting;
    if ($('a2dSeek')) $('a2dSeek').disabled = !hasTimeline || A2D.exporting;
    if ($('btnA2dExport')) $('btnA2dExport').disabled = !hasTimeline || A2D.exporting;
  }

  /* -------------------------------------------------------------------
     RMS LOUDNESS EXTRACTION FOR ACCURATE LIP-SYNC (30fps)
  ------------------------------------------------------------------- */
  function extractRms(audioBuf) {
    if (!audioBuf) return [];
    const data = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    const hop = Math.max(1, Math.floor(sr / FPS));
    const out = [];
    let maxRms = 0.001;
    for (let i = 0; i < data.length; i += hop) {
      const end = Math.min(data.length, i + hop);
      let sum = 0;
      for (let j = i; j < end; j++) sum += data[j] * data[j];
      const rms = Math.sqrt(sum / Math.max(1, end - i));
      if (rms > maxRms) maxRms = rms;
      out.push(rms);
    }
    return out.map((v) => clamp((v / maxRms) * 1.35, 0, 1));
  }

  /* -------------------------------------------------------------------
     TIMELINE BUILDER
  ------------------------------------------------------------------- */
  function buildTimeline(scenes, totalDur) {
    const safeScenes = (scenes && scenes.length) ? scenes : BUILTIN_STORIES[0].scenes;
    const weights = safeScenes.map((s) => Math.max(4, String(s.line || '').split(/\s+/).filter(Boolean).length));
    const sumW = weights.reduce((a, b) => a + b, 0) || 1;
    let cursor = 0;
    const out = safeScenes.map((sc, i) => {
      const dur = (i === safeScenes.length - 1)
        ? Math.max(1.8, totalDur - cursor)
        : Math.max(1.8, (weights[i] / sumW) * totalDur);
      const start = cursor;
      const end = i === safeScenes.length - 1 ? totalDur : start + dur;
      cursor = end;
      return {
        ...sc,
        index: i,
        start,
        end,
        dur: Math.max(0.5, end - start),
        startFrame: Math.round(start * FPS)
      };
    });
    return { scenes: out, dur: totalDur };
  }

  function rebuildTimeline(preserveOffset = false) {
    if (!A2D.scenes.length) return;
    const totalDur = A2D.audioBuf ? A2D.dur : Math.max(6, A2D.scenes.length * 4.2);
    A2D.dur = totalDur;
    A2D.timeline = buildTimeline(A2D.scenes, totalDur);
    if (!preserveOffset) A2D.playOffset = 0;
    else A2D.playOffset = clamp(A2D.playOffset, 0, totalDur);
    updateTime(A2D.playOffset);
    updateButtons();
  }

  function loadBuiltinStory(idx) {
    const st = BUILTIN_STORIES[idx % BUILTIN_STORIES.length];
    A2D.presetIdx = idx % BUILTIN_STORIES.length;
    A2D.scenes = JSON.parse(JSON.stringify(st.scenes));
    A2D.selectedSceneIdx = 0;
    A2D.selectedCharIdx = 0;
    A2D.meta = {
      title: st.title,
      caption: st.caption,
      hashtags: st.hashtags
    };
    if ($('a2dTopic')) $('a2dTopic').value = st.title;
    if ($('a2dScript')) $('a2dScript').value = A2D.scenes.map((s) => s.line).join('\n');
    updateScriptStats();
    updateSeoBox();
    rebuildTimeline(false);
    renderSceneList();
    renderInspector();
    renderFrame(0);
    setStatus(`✓ "${st.title}" লোড হয়েছে (${A2D.scenes.length} দৃশ্য)। যেকোনো চরিত্র বা প্রপস বদলে দেখতে পারেন!`, 'ok');
  }

  /* -------------------------------------------------------------------
     AI STORY & CHOREOGRAPHY GENERATOR
  ------------------------------------------------------------------- */
  async function generateStoryWithAi() {
    const api = B.getApiState();
    if (!api.hasAccess) {
      setStatus('আগে উপরে API সংযোগ বা আপনার Google AI API Key দিন।', 'err');
      return;
    }
    const topic = ($('a2dTopic')?.value || '').trim();
    const sec = Number($('a2dDuration')?.value || 40);
    const sceneCount = Math.max(4, Math.min(8, Math.round(sec / 6)));
    const isBn = A2D.lang === 'bn';
    const allLooks = getAllCharacterLooks();
    const availableChars = Object.keys(allLooks);

    const btn = $('btnA2dGenStory');
    if (btn) btn.textContent = 'গল্প ও অ্যানিমেশন তৈরি হচ্ছে...';
    A2D.busy = true;
    updateButtons();
    setStatus(topic ? `"${topic}" নিয়ে ২ডি চরিত্র ও প্রপসসহ গল্প তৈরি হচ্ছে...` : 'নতুন ২ডি অ্যানিমেটেড গল্প তৈরি হচ্ছে...');

    const prompt = `You are a director using the "bangla-2d-animation-pro" 540x960 2D jointed character animation library.
TOPIC: ${topic || 'Pick a warm, memorable Bangladeshi everyday moral/slice-of-life/educational story.'}
LANGUAGE: ${isBn ? 'Natural spoken Bangla' : 'Natural crisp English'}
NUMBER OF SCENES: EXACTLY ${sceneCount} scenes.

AVAILABLE CHARACTER PRESETS (use exact IDs): ${availableChars.join(', ')}
AVAILABLE EMOTIONS: ${A.EMOTIONS.join(', ')}
AVAILABLE GESTURES: ${A.GESTURES.join(', ')}
AVAILABLE BACKGROUNDS: ${A.BACKGROUNDS.map((b) => b.id).join(', ')}
AVAILABLE PROPS: ${A.PROP_NAMES.join(', ')}

STAGING & ACTING RULES:
- Logical stage is 540x960. Keep feet of standing characters at y=690.
- Use 1 to 3 characters per scene placed between x=110 and x=430 with clear separation.
- Only ONE character should have "speaking": true per scene. Listeners should face/lookAt the speaker (-1 left, 1 right).
- Vary camera zoom across scenes: 1.0 (wide), 1.25 (medium), 1.55 (close-up). Use fx=270, fy=480 (or speaker x for medium/close). Use shake=0 (only 5 on impact).
- Include 2 to 5 relevant props per scene with layer "far" (behind chars, e.g., House, School, TeaStall, Tree, Cloud, Sun, Bed, Clock, Rickshaw, Car) or "near" (in front of chars, e.g., Table, Book, Laptop, Phone, TeaCup, Money, Bag, Trophy, Paper).
- Set "rain": true ONLY when bg is "rainy" or narration mentions rain.

Return JSON ONLY:
{
  "title": "short catchy title",
  "caption": "2-3 line engaging social caption ending with a question",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "scenes": [
    {
      "line": "one concise spoken narration sentence (${isBn ? '8-13 Bangla words' : '9-15 English words'})",
      "bg": "teastall",
      "camera": { "zoom": 1.0, "fx": 270, "fy": 480, "shake": 0 },
      "rain": false,
      "chars": [
        { "preset": "youngMan", "x": 160, "y": 690, "emotion": "happy", "gesture": "wave", "speaking": true, "lookAt": 1, "flip": false, "walking": false }
      ],
      "props": [
        { "type": "TeaStall", "x": 270, "y": 675, "s": 1.1, "layer": "far" }
      ]
    }
  ]
}`;

    try {
      const r = await B.gemini([{ text: prompt }], { temperature: topic ? 0.72 : 0.92, maxOutputTokens: 4096, fast: false });
      if (!r || !Array.isArray(r.scenes) || !r.scenes.length) {
        throw new Error('অ্যানিমেশন সিন ফরম্যাট ঠিক পাওয়া যায়নি। আবার চেষ্টা করুন।');
      }
      const validBgs = new Set(A.BACKGROUNDS.map((b) => b.id));
      const validProps = new Set(A.PROP_NAMES);
      const validCharKeys = new Set(availableChars);

      let prevGestures = {};
      A2D.scenes = r.scenes.slice(0, 14).map((sc) => {
        const bg = validBgs.has(sc.bg) ? sc.bg : 'cream';
        const rawChars = Array.isArray(sc.chars) && sc.chars.length ? sc.chars.slice(0, 4) : [{ preset: 'youngMan', x: 270, y: 690 }];
        const chars = rawChars.map((ch, ci) => {
          const preset = validCharKeys.has(ch.preset) ? ch.preset : 'youngMan';
          const gesture = A.GESTURES.includes(ch.gesture) ? ch.gesture : 'idle';
          const fromGesture = prevGestures[preset] || 'idle';
          prevGestures[preset] = gesture;
          return {
            preset,
            x: clamp(Number(ch.x) || (160 + ci * 180), 65, 475),
            y: clamp(Number(ch.y) || 690, 520, 720),
            emotion: A.EMOTIONS.includes(ch.emotion) ? ch.emotion : 'neutral',
            gesture,
            fromGesture,
            speaking: Boolean(ch.speaking),
            lookAt: clamp(Number(ch.lookAt) || 0, -1, 1),
            flip: Boolean(ch.flip),
            walking: Boolean(ch.walking)
          };
        });
        const props = (Array.isArray(sc.props) ? sc.props.slice(0, 8) : [])
          .filter((p) => p && validProps.has(p.type))
          .map((p) => {
            const meta = A.PROP_META.find((m) => m.id === p.type);
            return {
              type: p.type,
              x: clamp(Number(p.x) || 270, 20, 520),
              y: clamp(Number(p.y) || (meta ? meta.defaultY : 680), 80, 740),
              s: clamp(Number(p.s) || (meta ? meta.defaultS : 1), 0.4, 1.8),
              layer: p.layer === 'near' ? 'near' : 'far'
            };
          });
        const camRaw = sc.camera || {};
        return {
          line: String(sc.line || '').trim(),
          bg,
          camera: {
            zoom: clamp(Number(camRaw.zoom) || 1.0, 0.95, 1.85),
            fx: clamp(Number(camRaw.fx) || 270, 80, 460),
            fy: clamp(Number(camRaw.fy) || 480, 220, 700),
            shake: clamp(Number(camRaw.shake) || 0, 0, 12)
          },
          rain: Boolean(sc.rain || bg === 'rainy'),
          chars,
          props
        };
      });

      A2D.selectedSceneIdx = 0;
      A2D.selectedCharIdx = 0;
      if ($('a2dScript')) $('a2dScript').value = A2D.scenes.map((s) => s.line).join('\n');
      A2D.meta = {
        title: String(r.title || topic || '').trim(),
        caption: String(r.caption || '').trim(),
        hashtags: Array.isArray(r.hashtags) ? r.hashtags.join(' ') : String(r.hashtags || '').trim()
      };
      if (!topic && r.title && $('a2dTopic')) $('a2dTopic').value = String(r.title);
      updateScriptStats();
      updateSeoBox();
      rebuildTimeline(false);
      renderSceneList();
      renderInspector();
      renderFrame(0);
      setStatus(`✓ ${A2D.scenes.length}টি ২ডি অ্যানিমেটেড সিন তৈরি হয়েছে! এখন ভয়েস ওভার যোগ করে প্লে বা এক্সপোর্ট করুন।`, 'ok');
    } catch (err) {
      setStatus('✕ তৈরি হয়নি: ' + (err?.message || 'অজানা ত্রুটি'), 'err');
    } finally {
      A2D.busy = false;
      if (btn) btn.textContent = 'AI দিয়ে ২ডি গল্প ও সিন তৈরি করো';
      updateButtons();
    }
  }

  /* -------------------------------------------------------------------
     VOICEOVER TTS & AUDIO UPLOAD
  ------------------------------------------------------------------- */
  async function loadAudioFile(file) {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const buf = await ac.decodeAudioData(await file.arrayBuffer());
      A2D.audioBuf = buf;
      A2D.audioFile = file;
      A2D.dur = buf.duration;
      A2D.rms = extractRms(buf);
      if ($('a2dAudioInfo')) $('a2dAudioInfo').textContent = `${file.name} · ${A2D.dur.toFixed(1)} সে. লোড হয়েছে (লিপ-সিঙ্ক চালু)`;
      rebuildTimeline(false);
      renderFrame(0);
    } finally {
      ac.close().catch(() => {});
    }
  }

  async function generateVoiceover() {
    const api = B.getApiState();
    const lines = getScriptLines();
    if (!api.hasAccess) { setAudioStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err'); return; }
    if (!lines.length) { setAudioStatus('✕ আগে বাম পাশে স্ক্রিপ্ট লিখুন বা গল্প তৈরি করুন।', 'err'); return; }

    const voiceName = ($('a2dVoice')?.value || 'Puck').trim();
    const styleKey = ($('a2dStyle')?.value || 'story').trim();
    const isBn = A2D.lang === 'bn';
    const styles = {
      story: isBn ? 'Warm, expressive Bangladeshi Bengali storyteller with natural emotion and brief pauses between sentences.' : 'Warm, expressive storyteller with natural pacing and brief pauses between lines.',
      reels: isBn ? 'Energetic, engaging Bengali Reels narrator with clear pauses between sentences.' : 'Energetic, catchy Reels narrator with crisp pacing.',
      dramatic: isBn ? 'Thoughtful, emotional Bengali narrator with gentle dramatic timing.' : 'Thoughtful, emotional narrator with subtle dramatic pauses.'
    };
    const fullText = lines.join('\n\n');
    const styleDesc = styles[styleKey] || styles.story;
    const btn = $('btnA2dGenAudio');
    A2D.busy = true;
    if (btn) btn.textContent = 'অডিও তৈরি হচ্ছে...';
    updateButtons();
    setAudioStatus('AI ভয়েস ওভার তৈরি হচ্ছে, কয়েক সেকেন্ড অপেক্ষা করুন...');

    try {
      let file;
      if (api.managed) {
        const res = await B.generateTts({
          text: fullText,
          voiceName,
          styleDesc,
          promptFallback: `${styleDesc}\nRead ONLY the following script clearly with a brief pause after each line:\n\n${fullText}`,
          fileName: 'bangla_2d_story_voiceover'
        });
        file = res.file;
      } else {
        const queue = (Array.isArray(api.ttsModels) && api.ttsModels.length)
          ? api.ttsModels
          : ['models/gemini-3.8-flash-lite-tts', 'models/gemini-3.8-flash-tts', 'models/gemini-2.5-flash-preview-tts'];
        let built = null;
        let lastErr = '';
        for (const modelName of queue) {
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
          if (r.ok) {
            const parts = d.candidates?.[0]?.content?.parts || [];
            const ap = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
            const inline = ap?.inlineData || ap?.inline_data;
            if (inline?.data) {
              B.setTtsModel(modelName);
              built = B.decodeTtsAudioToFile(inline.data, inline.mimeType || inline.mime_type || 'audio/wav', 'bangla_2d_story_voiceover');
              break;
            }
          }
          lastErr = d?.error?.message || `HTTP ${r.status}`;
        }
        if (!built) throw new Error(lastErr || 'অডিও তৈরি করা যায়নি।');
        file = built;
      }

      await loadAudioFile(file);
      if (A2D.wavUrl) URL.revokeObjectURL(A2D.wavUrl);
      A2D.wavUrl = URL.createObjectURL(file);
      const player = $('a2dAudioPlayer');
      if (player) { player.src = A2D.wavUrl; player.style.display = 'block'; }
      const dl = $('btnA2dDownloadWav');
      if (dl) {
        dl.style.display = 'inline-flex';
        dl.onclick = () => {
          const a = document.createElement('a');
          a.href = A2D.wavUrl;
          a.download = 'bangla_2d_story_voiceover.wav';
          a.click();
        };
      }
      setAudioStatus(`✓ অডিও ও লিপ-সিঙ্ক তৈরি সম্পন্ন (${A2D.dur.toFixed(1)} সে.)।`, 'ok');
    } catch (err) {
      setAudioStatus('✕ ' + (err?.message || 'অডিও তৈরি হয়নি।'), 'err');
    } finally {
      A2D.busy = false;
      if (btn) btn.textContent = 'AI দিয়ে অডিও তৈরি করো';
      updateButtons();
    }
  }

  /* -------------------------------------------------------------------
     SYNC SCRIPT LINES TO SCENES
  ------------------------------------------------------------------- */
  function syncLinesToScenes() {
    const lines = getScriptLines();
    if (!lines.length) return;
    if (!A2D.scenes.length) {
      A2D.scenes = lines.map((line, i) => ({
        line,
        bg: ['teastall', 'village', 'room', 'school', 'rainy', 'cream'][i % 6],
        camera: { zoom: i % 2 === 1 ? 1.18 : 1.0, fx: 270, fy: 490, shake: 0 },
        rain: (i % 6) === 4,
        chars: [
          { preset: 'youngMan', x: 170, y: 690, emotion: 'happy', gesture: 'explain', fromGesture: 'idle', speaking: true, lookAt: 1, flip: false, walking: false },
          { preset: 'hijabWoman', x: 370, y: 690, emotion: 'happy', gesture: 'wave', fromGesture: 'idle', speaking: false, lookAt: -1, flip: true, walking: false }
        ],
        props: [{ type: 'Tree', x: 465, y: 660, s: 1.0, layer: 'far' }]
      }));
    } else {
      lines.forEach((line, i) => {
        if (A2D.scenes[i]) A2D.scenes[i].line = line;
        else {
          const prev = A2D.scenes[A2D.scenes.length - 1];
          const clone = JSON.parse(JSON.stringify(prev));
          clone.line = line;
          A2D.scenes.push(clone);
        }
      });
      if (A2D.scenes.length > lines.length) A2D.scenes = A2D.scenes.slice(0, lines.length);
    }
    A2D.selectedSceneIdx = clamp(A2D.selectedSceneIdx, 0, Math.max(0, A2D.scenes.length - 1));
    rebuildTimeline(false);
    renderSceneList();
    renderInspector();
    renderFrame(0);
  }

  /* -------------------------------------------------------------------
     CANVAS RENDERER (1080×1920, action kept inside y=115..720 of 540×960)
  ------------------------------------------------------------------- */
  function wrapCaptionWords(g, text, maxW) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = [];
    let curW = 0;
    const spaceW = g.measureText(' ').width;
    words.forEach((w, idx) => {
      const ww = g.measureText(w).width;
      if (cur.length && curW + spaceW + ww > maxW) {
        lines.push(cur);
        cur = [{ w, ww, idx }];
        curW = ww;
      } else {
        cur.push({ w, ww, idx });
        curW += (cur.length > 1 ? spaceW : 0) + ww;
      }
    });
    if (cur.length) lines.push(cur);
    return { lines, spaceW, totalWords: words.length };
  }

  function renderFrame(t) {
    if (!ctx) return;
    if (!A2D.timeline || !A2D.timeline.scenes.length) {
      const nowF = Math.floor((performance.now() / 1000) * FPS);
      const preview = BUILTIN_STORIES[0].scenes[0];
      A.drawScene(ctx, preview, nowF, { width: W, height: H });
      return;
    }

    const scenes = A2D.timeline.scenes;
    const ct = clamp(t, 0, A2D.dur);
    const f = Math.floor(ct * FPS);
    let idx = scenes.findIndex((s) => ct >= s.start && ct < s.end);
    if (idx < 0) idx = scenes.length - 1;
    const sc = scenes[idx];
    const localT = Math.max(0, ct - sc.start);
    const localF = Math.floor(localT * FPS);
    const p = sc.dur > 0 ? clamp(localT / sc.dur, 0, 1) : 0;

    // Resolve looks (including custom characters) & RMS talk value
    const allLooks = getAllCharacterLooks();
    const rmsTalk = A2D.rms.length
      ? (A2D.rms[Math.min(A2D.rms.length - 1, f)] || 0)
      : (A2D.playing ? (0.35 + 0.45 * Math.abs(Math.sin(f * 0.45))) : 0);

    // Smooth gesture blend over first 12 frames of the scene (or after lab edit)
    const sceneBlend = A.motion.easeInOut(A.motion.prog(localF, 0, 12));
    const resolvedChars = (sc.chars || []).map((ch) => ({
      ...ch,
      look: allLooks[ch.preset] || A.PRESETS.youngMan,
      blend: ch.forceBlend != null ? ch.forceBlend : sceneBlend,
      talk: ch.speaking ? rmsTalk : 0,
      walkStart: sc.startFrame || 0
    }));

    // Subtle smooth zoom push during scene
    const baseZoom = sc.camera?.zoom || 1.0;
    const smoothZoom = baseZoom + Math.sin(p * Math.PI * 0.5) * 0.03;

    A.drawScene(ctx, {
      bg: sc.bg || 'cream',
      rain: Boolean(sc.rain),
      camera: {
        zoom: smoothZoom,
        fx: sc.camera?.fx ?? 270,
        fy: sc.camera?.fy ?? 480,
        shake: sc.camera?.shake || 0
      },
      props: sc.props || [],
      chars: resolvedChars
    }, f, { width: W, height: H });

    // Top thin progress bar
    ctx.save();
    const totalP = A2D.dur > 0 ? clamp(ct / A2D.dur, 0, 1) : 0;
    ctx.fillStyle = 'rgba(42,26,18,0.16)';
    ctx.fillRect(64, 72, W - 128, 10);
    ctx.fillStyle = '#E06D3B';
    ctx.fillRect(64, 72, (W - 128) * totalP, 10);
    ctx.restore();

    // Word-by-word highlighted captions below action zone (y=1470..1760 on 1080×1920)
    if (A2D.optCaption && sc.line) {
      ctx.save();
      ctx.font = `700 46px 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif`;
      const wrapped = wrapCaptionWords(ctx, sc.line, 880);
      const shownLines = wrapped.lines.slice(0, 3);
      const activeIdx = Math.min(Math.max(0, wrapped.totalWords - 1), Math.floor(p * wrapped.totalWords));
      const boxH = shownLines.length * 68 + 44;
      const cy = 1485;

      ctx.fillStyle = 'rgba(26, 17, 13, 0.84)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(68, cy, W - 136, boxH, 28);
      else ctx.rect(68, cy, W - 136, boxH);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      shownLines.forEach((ln, li) => {
        const lw = ln.reduce((a, b) => a + b.ww, 0) + wrapped.spaceW * (ln.length - 1);
        let lx = W / 2 - lw / 2;
        const ly = cy + 22 + 34 + li * 68;
        ln.forEach((tok) => {
          if (tok.idx === activeIdx) {
            ctx.fillStyle = '#F2B84B';
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') ctx.roundRect(lx - 10, ly - 28, tok.ww + 20, 56, 12);
            else ctx.rect(lx - 10, ly - 28, tok.ww + 20, 56);
            ctx.fill();
            ctx.fillStyle = '#2A1A12';
          } else {
            ctx.fillStyle = '#FFF9EE';
          }
          ctx.fillText(tok.w, lx, ly);
          lx += tok.ww + wrapped.spaceW;
        });
      });
      ctx.restore();
    }

    // Optional channel watermark at very bottom
    const brand = String(A2D.brand || '').trim();
    if (brand) {
      ctx.save();
      ctx.font = `700 30px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;
      ctx.fillStyle = 'rgba(42,26,18,0.68)';
      if (sc.bg === 'night' || sc.bg === 'rainy') ctx.fillStyle = 'rgba(255,248,232,0.75)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand, W / 2, 1835);
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------------
     SCENE LIST & INTERACTIVE CHARACTER / PROPS INSPECTOR
  ------------------------------------------------------------------- */
  function renderSceneList() {
    const el = $('a2dScenesList');
    if (!el) return;
    if (!A2D.scenes.length) { el.innerHTML = ''; return; }
    el.innerHTML = A2D.scenes.map((sc, i) => {
      const on = i === A2D.selectedSceneIdx;
      const charNames = (sc.chars || []).map((c) => getCharLabel(c.preset)).join(', ');
      return `
        <button type="button" class="a2d-scene-btn${on ? ' on' : ''}" data-a2d-sidx="${i}">
          <strong>দৃশ্য ${i + 1} · ${esc(sc.bg)} (${sc.camera?.zoom || 1}×)</strong>
          <span>${esc(sc.line || '')}</span>
          <small>${esc(charNames)} · ${(sc.props || []).length} প্রপস</small>
        </button>
      `;
    }).join('');
    el.querySelectorAll('[data-a2d-sidx]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.getAttribute('data-a2d-sidx'));
        A2D.selectedSceneIdx = clamp(idx, 0, A2D.scenes.length - 1);
        A2D.selectedCharIdx = 0;
        const tScene = A2D.timeline?.scenes?.[A2D.selectedSceneIdx];
        if (tScene) {
          A2D.playOffset = tScene.start + Math.min(0.45, tScene.dur * 0.25);
          updateTime(A2D.playOffset);
        }
        renderSceneList();
        renderInspector();
        renderFrame(A2D.playOffset);
      };
    });
  }

  function jumpToSelectedScene() {
    const tScene = A2D.timeline?.scenes?.[A2D.selectedSceneIdx];
    if (tScene) {
      A2D.playOffset = tScene.start + Math.min(0.45, tScene.dur * 0.25);
      updateTime(A2D.playOffset);
    }
    renderFrame(A2D.playOffset);
  }

  function renderInspector() {
    const sc = A2D.scenes[A2D.selectedSceneIdx];
    if (!sc) return;

    // Scene bg, zoom, shake, rain
    if ($('a2dSceneBg')) $('a2dSceneBg').value = sc.bg || 'cream';
    if ($('a2dSceneZoom')) $('a2dSceneZoom').value = String(sc.camera?.zoom || 1);
    if ($('a2dSceneShake')) $('a2dSceneShake').checked = Boolean((sc.camera?.shake || 0) > 0);
    if ($('a2dSceneRain')) $('a2dSceneRain').checked = Boolean(sc.rain);
    if ($('a2dInspectorTitle')) $('a2dInspectorTitle').textContent = `দৃশ্য ${A2D.selectedSceneIdx + 1} এডিটর`;

    // Characters strip inside selected scene
    const charsWrap = $('a2dSceneChars');
    const allLooks = getAllCharacterLooks();
    if (charsWrap) {
      charsWrap.innerHTML = (sc.chars || []).map((c, i) => `
        <button type="button" class="a2d-chip${i === A2D.selectedCharIdx ? ' on' : ''}" data-a2d-cidx="${i}">
          ${esc(getCharLabel(c.preset))}
        </button>
      `).join('');
      charsWrap.querySelectorAll('[data-a2d-cidx]').forEach((btn) => {
        btn.onclick = () => {
          A2D.selectedCharIdx = Number(btn.getAttribute('data-a2d-cidx'));
          renderInspector();
        };
      });
    }

    // Populate character preset dropdown (7 built-in + custom saved)
    const presetSel = $('a2dCharPreset');
    if (presetSel) {
      presetSel.innerHTML = Object.keys(allLooks).map((k) =>
        `<option value="${esc(k)}">${esc(getCharLabel(k))}</option>`
      ).join('');
    }

    const ch = sc.chars?.[A2D.selectedCharIdx];
    const controls = $('a2dCharControls');
    if (controls) controls.style.display = ch ? '' : 'none';
    if (ch) {
      if (presetSel) presetSel.value = ch.preset || 'youngMan';
      if ($('a2dCharEmotion')) $('a2dCharEmotion').value = ch.emotion || 'neutral';
      if ($('a2dCharGesture')) $('a2dCharGesture').value = ch.gesture || 'idle';
      if ($('a2dCharX')) $('a2dCharX').value = String(Math.round(ch.x ?? 270));
      if ($('a2dCharLook')) $('a2dCharLook').value = String(ch.lookAt ?? 0);
      if ($('a2dCharWalk')) $('a2dCharWalk').checked = Boolean(ch.walking);
      if ($('a2dCharFlip')) $('a2dCharFlip').checked = Boolean(ch.flip);
      if ($('a2dCharSpeak')) $('a2dCharSpeak').checked = Boolean(ch.speaking);
    }

    // Render active props list for current scene
    const activePropsEl = $('a2dActiveProps');
    if (activePropsEl) {
      const props = sc.props || [];
      if (!props.length) {
        activePropsEl.innerHTML = '<span style="font-size:11.5px;color:var(--muted)">এই দৃশ্যে কোনো প্রপস নেই — নিচে থেকে ক্লিক করে যোগ করুন।</span>';
      } else {
        activePropsEl.innerHTML = props.map((p, i) => {
          const meta = A.PROP_META.find((m) => m.id === p.type);
          return `
            <div class="a2d-prop-row">
              <strong>${esc(meta ? meta.label : p.type)}</strong>
              <div class="a2d-prop-inputs">
                <select data-prop-layer="${i}" title="লেয়ার">
                  <option value="far"${p.layer !== 'near' ? ' selected' : ''}>পিছনে</option>
                  <option value="near"${p.layer === 'near' ? ' selected' : ''}>সামনে</option>
                </select>
                <input type="number" data-prop-x="${i}" value="${Math.round(p.x)}" min="10" max="530" title="X অবস্থান">
                <input type="number" data-prop-y="${i}" value="${Math.round(p.y)}" min="80" max="740" title="Y অবস্থান">
                <input type="number" data-prop-s="${i}" value="${Number(p.s || 1).toFixed(2)}" step="0.1" min="0.4" max="1.8" title="সাইজ">
                <button type="button" class="td-mini-btn del" data-prop-del="${i}" title="মুছুন">×</button>
              </div>
            </div>
          `;
        }).join('');

        activePropsEl.querySelectorAll('[data-prop-layer]').forEach((el) => {
          el.onchange = () => {
            const idx = Number(el.getAttribute('data-prop-layer'));
            if (sc.props[idx]) sc.props[idx].layer = el.value;
            jumpToSelectedScene();
          };
        });
        activePropsEl.querySelectorAll('[data-prop-x]').forEach((el) => {
          el.oninput = () => {
            const idx = Number(el.getAttribute('data-prop-x'));
            if (sc.props[idx]) sc.props[idx].x = clamp(Number(el.value) || 270, 10, 530);
            jumpToSelectedScene();
          };
        });
        activePropsEl.querySelectorAll('[data-prop-y]').forEach((el) => {
          el.oninput = () => {
            const idx = Number(el.getAttribute('data-prop-y'));
            if (sc.props[idx]) sc.props[idx].y = clamp(Number(el.value) || 680, 80, 740);
            jumpToSelectedScene();
          };
        });
        activePropsEl.querySelectorAll('[data-prop-s]').forEach((el) => {
          el.oninput = () => {
            const idx = Number(el.getAttribute('data-prop-s'));
            if (sc.props[idx]) sc.props[idx].s = clamp(Number(el.value) || 1, 0.4, 1.8);
            jumpToSelectedScene();
          };
        });
        activePropsEl.querySelectorAll('[data-prop-del]').forEach((el) => {
          el.onclick = () => {
            const idx = Number(el.getAttribute('data-prop-del'));
            sc.props.splice(idx, 1);
            renderInspector();
            renderSceneList();
            jumpToSelectedScene();
          };
        });
      }
    }

    // Populate custom saved character list
    const savedEl = $('a2dCustomCharsList');
    if (savedEl) {
      const keys = Object.keys(A2D.customChars);
      if (!keys.length) {
        savedEl.innerHTML = '';
      } else {
        savedEl.innerHTML = keys.map((k) => {
          const lc = A2D.customChars[k];
          return `
            <span class="a2d-saved-tag">
              <i style="background:${safeHex(lc.top, '#4F86B5')}"></i>
              ${esc(lc.labelBn || k)}
              <button type="button" data-del-custom="${esc(k)}" title="মুছুন">×</button>
            </span>
          `;
        }).join('');
        savedEl.querySelectorAll('[data-del-custom]').forEach((b) => {
          b.onclick = () => {
            const k = b.getAttribute('data-del-custom');
            delete A2D.customChars[k];
            saveCustomChars(A2D.customChars);
            renderInspector();
          };
        });
      }
    }
  }

  function renderPropPalette() {
    const pal = $('a2dPropPalette');
    if (!pal) return;
    pal.innerHTML = A.PROP_META.map((m) =>
      `<button type="button" class="a2d-prop-pill" data-add-prop="${esc(m.id)}">+ ${esc(m.label)}</button>`
    ).join('');
    pal.querySelectorAll('[data-add-prop]').forEach((btn) => {
      btn.onclick = () => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        const propId = btn.getAttribute('data-add-prop');
        if (propId === 'Rain') {
          sc.rain = !sc.rain;
          renderInspector();
          jumpToSelectedScene();
          return;
        }
        const meta = A.PROP_META.find((m) => m.id === propId);
        if (!Array.isArray(sc.props)) sc.props = [];
        sc.props.push({
          type: propId,
          x: 270,
          y: meta ? meta.defaultY : 680,
          s: meta ? meta.defaultS : 1,
          layer: meta && meta.defaultLayer === 'near' ? 'near' : 'far'
        });
        renderInspector();
        renderSceneList();
        jumpToSelectedScene();
      };
    });
  }

  /* -------------------------------------------------------------------
     PLAYBACK & 1080×1920 EXPORT
  ------------------------------------------------------------------- */
  function updateTime(t) {
    const lbl = $('a2dTimeLbl');
    if (lbl) lbl.textContent = `${B.fmt(t)} / ${B.fmt(A2D.dur || 0)}`;
    const seek = $('a2dSeek');
    if (seek && A2D.dur > 0) seek.value = Math.round((clamp(t, 0, A2D.dur) / A2D.dur) * 1000);
  }

  function stopPlay() {
    A2D.playing = false;
    if (A2D.src) { try { A2D.src.stop(); } catch (_) {} A2D.src = null; }
    if (A2D.ac) { try { A2D.ac.close(); } catch (_) {} A2D.ac = null; }
    if ($('btnA2dPlay')) $('btnA2dPlay').textContent = '▶ চালাও';
  }

  function startPlay() {
    if (!A2D.timeline || A2D.playing) return;
    if (A2D.playOffset >= A2D.dur - 0.05) A2D.playOffset = 0;
    A2D.playing = true;
    if ($('btnA2dPlay')) $('btnA2dPlay').textContent = '⏸ থামাও';

    if (A2D.audioBuf) {
      A2D.ac = new (window.AudioContext || window.webkitAudioContext)();
      A2D.src = A2D.ac.createBufferSource();
      A2D.src.buffer = A2D.audioBuf;
      A2D.src.connect(A2D.ac.destination);
      A2D.playStart = A2D.ac.currentTime;
      A2D.src.start(A2D.playStart, A2D.playOffset);
    } else {
      A2D.playStart = performance.now() / 1000;
    }

    const tick = () => {
      if (!A2D.playing) return;
      const elapsed = (A2D.audioBuf && A2D.ac)
        ? A2D.playOffset + (A2D.ac.currentTime - A2D.playStart)
        : A2D.playOffset + (performance.now() / 1000 - A2D.playStart);
      if (elapsed >= A2D.dur) {
        renderFrame(A2D.dur);
        updateTime(A2D.dur);
        stopPlay();
        A2D.playOffset = 0;
        return;
      }
      renderFrame(elapsed);
      updateTime(elapsed);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  async function exportVideo() {
    if (!A2D.timeline || A2D.exporting) return;
    stopPlay();
    A2D.exporting = true;
    updateButtons();
    const barWrap = $('a2dExportBar');
    const barFill = barWrap?.querySelector('i');
    const info = $('a2dExportInfo');
    if (barWrap) barWrap.style.display = 'block';
    if (barFill) barFill.style.width = '0%';
    if (info) info.textContent = 'ভিডিও এক্সপোর্ট চলছে... ট্যাব খোলা রাখুন।';

    try {
      const mime = B.pickMime();
      const stream = canvas.captureStream(FPS);
      let ac = null, src = null;
      if (A2D.audioBuf) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const dest = ac.createMediaStreamDestination();
        src = ac.createBufferSource();
        src.buffer = A2D.audioBuf;
        src.connect(dest);
        dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      }
      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_500_000 });
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise((resolve) => { rec.onstop = resolve; });
      rec.start(100);
      if (src) src.start(0);

      const t0 = performance.now();
      const totalMs = A2D.dur * 1000;
      await new Promise((resolve) => {
        const step = () => {
          const el = performance.now() - t0;
          const sec = Math.min(A2D.dur, el / 1000);
          renderFrame(sec);
          if (barFill) barFill.style.width = `${Math.min(100, (el / totalMs) * 100).toFixed(1)}%`;
          if (el >= totalMs) return resolve();
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      rec.stop();
      await done;
      if (src) { try { src.stop(); } catch (_) {} }
      if (ac) { try { ac.close(); } catch (_) {} }

      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = (A2D.meta.title || $('a2dTopic')?.value || 'bangla_2d_reel')
        .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, '_')
        .slice(0, 36);
      a.download = `${slug || 'bangla_2d_reel'}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      if (info) info.textContent = `✓ এক্সপোর্ট সম্পন্ন! (${ext.toUpperCase()} · ${(blob.size / 1024 / 1024).toFixed(1)} MB)`;
    } catch (err) {
      if (info) info.textContent = '✕ এক্সপোর্ট ব্যর্থ: ' + (err?.message || 'অজানা ত্রুটি');
    } finally {
      A2D.exporting = false;
      updateButtons();
    }
  }

  /* -------------------------------------------------------------------
     EVENT WIRING
  ------------------------------------------------------------------- */
  function wireEvents() {
    // Language toggle
    document.querySelectorAll('#a2dLangSeg button').forEach((btn) => {
      btn.classList.toggle('on', btn.dataset.a2dlang === A2D.lang);
      btn.onclick = () => {
        A2D.lang = btn.dataset.a2dlang || 'bn';
        B.lsSet('rms_a2d_lang', A2D.lang);
        document.querySelectorAll('#a2dLangSeg button').forEach((b) => b.classList.toggle('on', b.dataset.a2dlang === A2D.lang));
        updateSeoBox();
      };
    });

    // Quick sample story pills
    document.querySelectorAll('[data-a2d-sample]').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.getAttribute('data-a2d-sample') || '';
        if ($('a2dTopic')) $('a2dTopic').value = val;
      };
    });

    if ($('btnA2dGenStory')) $('btnA2dGenStory').onclick = generateStoryWithAi;
    if ($('btnA2dLoadDemo')) $('btnA2dLoadDemo').onclick = () => loadBuiltinStory(A2D.presetIdx + 1);
    if ($('btnA2dCopyScript')) $('btnA2dCopyScript').onclick = (e) => B.copyText($('a2dScript')?.value || '', e.target);
    if ($('btnA2dCopySeo')) $('btnA2dCopySeo').onclick = (e) => B.copyText($('a2dSeoBox')?.textContent || '', e.target);
    if ($('btnA2dBuild')) $('btnA2dBuild').onclick = () => { syncLinesToScenes(); setStatus(`✓ ${A2D.scenes.length} দৃশ্য টাইমলাইনে আপডেট হয়েছে!`, 'ok'); };
    if ($('a2dScript')) $('a2dScript').oninput = () => { updateScriptStats(); updateButtons(); };

    // Audio
    if ($('btnA2dGenAudio')) $('btnA2dGenAudio').onclick = generateVoiceover;
    const drop = $('a2dDrop');
    const fileInp = $('a2dAudioFile');
    if (drop && fileInp) {
      drop.onclick = () => fileInp.click();
      drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = () => drop.classList.remove('over');
      drop.ondrop = async (e) => {
        e.preventDefault(); drop.classList.remove('over');
        const f = e.dataTransfer?.files?.[0];
        if (f) await loadAudioFile(f).catch((err) => setAudioStatus('✕ ' + err.message, 'err'));
        updateButtons();
      };
      fileInp.onchange = async (e) => {
        const f = e.target?.files?.[0];
        if (f) await loadAudioFile(f).catch((err) => setAudioStatus('✕ ' + err.message, 'err'));
        updateButtons();
      };
    }

    // Visual options
    if ($('a2dBrand')) {
      $('a2dBrand').value = A2D.brand;
      $('a2dBrand').oninput = (e) => {
        A2D.brand = e.target.value;
        B.lsSet('rms_a2d_brand', A2D.brand);
        renderFrame(A2D.playOffset);
      };
    }
    if ($('a2dOptCaption')) {
      $('a2dOptCaption').onchange = (e) => { A2D.optCaption = e.target.checked; renderFrame(A2D.playOffset); };
    }

    // Scene editor controls
    if ($('a2dSceneBg')) {
      $('a2dSceneBg').onchange = (e) => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        sc.bg = e.target.value;
        if (sc.bg === 'rainy') sc.rain = true;
        renderSceneList();
        renderInspector();
        jumpToSelectedScene();
      };
    }
    if ($('a2dSceneZoom')) {
      $('a2dSceneZoom').onchange = (e) => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        sc.camera = sc.camera || { zoom: 1, fx: 270, fy: 480, shake: 0 };
        sc.camera.zoom = Number(e.target.value) || 1;
        renderSceneList();
        jumpToSelectedScene();
      };
    }
    if ($('a2dSceneShake')) {
      $('a2dSceneShake').onchange = (e) => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        sc.camera = sc.camera || { zoom: 1, fx: 270, fy: 480, shake: 0 };
        sc.camera.shake = e.target.checked ? 5 : 0;
        jumpToSelectedScene();
      };
    }
    if ($('a2dSceneRain')) {
      $('a2dSceneRain').onchange = (e) => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        sc.rain = e.target.checked;
        jumpToSelectedScene();
      };
    }

    // Add/Remove Character in active scene
    if ($('btnA2dAddChar')) {
      $('btnA2dAddChar').onclick = () => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc) return;
        if (!Array.isArray(sc.chars)) sc.chars = [];
        if (sc.chars.length >= 4) { setStatus('এক দৃশ্যে সর্বোচ্চ ৪ জন চরিত্র রাখা যাবে।', 'err'); return; }
        const presets = Object.keys(getAllCharacterLooks());
        const nextPreset = presets[sc.chars.length % presets.length];
        sc.chars.push({
          preset: nextPreset,
          x: clamp(140 + sc.chars.length * 95, 80, 460),
          y: 690,
          emotion: 'happy',
          gesture: 'wave',
          fromGesture: 'idle',
          speaking: false,
          lookAt: 0,
          flip: sc.chars.length % 2 === 1,
          walking: false
        });
        A2D.selectedCharIdx = sc.chars.length - 1;
        renderInspector();
        renderSceneList();
        jumpToSelectedScene();
      };
    }
    if ($('btnA2dDelChar')) {
      $('btnA2dDelChar').onclick = () => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (!sc || !sc.chars || sc.chars.length <= 1) return;
        sc.chars.splice(A2D.selectedCharIdx, 1);
        A2D.selectedCharIdx = clamp(A2D.selectedCharIdx, 0, sc.chars.length - 1);
        renderInspector();
        renderSceneList();
        jumpToSelectedScene();
      };
    }

    // Selected character editors
    const updateChar = (fn) => {
      const sc = A2D.scenes[A2D.selectedSceneIdx];
      const ch = sc?.chars?.[A2D.selectedCharIdx];
      if (!ch) return;
      fn(ch, sc);
      renderInspector();
      renderSceneList();
      jumpToSelectedScene();
    };
    if ($('a2dCharPreset')) $('a2dCharPreset').onchange = (e) => updateChar((c) => { c.preset = e.target.value; });
    if ($('a2dCharEmotion')) $('a2dCharEmotion').onchange = (e) => updateChar((c) => { c.emotion = e.target.value; });
    if ($('a2dCharGesture')) {
      $('a2dCharGesture').onchange = (e) => updateChar((c) => {
        c.fromGesture = c.gesture || 'idle';
        c.gesture = e.target.value;
        c.forceBlend = 1;
      });
    }
    if ($('a2dCharX')) {
      $('a2dCharX').oninput = (e) => {
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        const ch = sc?.chars?.[A2D.selectedCharIdx];
        if (!ch) return;
        ch.x = clamp(Number(e.target.value) || 270, 50, 490);
        jumpToSelectedScene();
      };
    }
    if ($('a2dCharLook')) $('a2dCharLook').onchange = (e) => updateChar((c) => { c.lookAt = Number(e.target.value) || 0; });
    if ($('a2dCharWalk')) $('a2dCharWalk').onchange = (e) => updateChar((c) => { c.walking = e.target.checked; });
    if ($('a2dCharFlip')) $('a2dCharFlip').onchange = (e) => updateChar((c) => { c.flip = e.target.checked; });
    if ($('a2dCharSpeak')) {
      $('a2dCharSpeak').onchange = (e) => updateChar((c, sc) => {
        if (e.target.checked) sc.chars.forEach((o) => { o.speaking = false; });
        c.speaking = e.target.checked;
      });
    }

    // Create & save custom character look
    if ($('btnA2dSaveCustomChar')) {
      $('btnA2dSaveCustomChar').onclick = () => {
        const name = ($('a2dNewName')?.value || '').trim();
        if (!name) { setStatus('নতুন চরিত্রের একটি নাম দিন।', 'err'); return; }
        const id = 'custom_' + Date.now().toString(36);
        const hairStyle = $('a2dNewHairStyle')?.value || 'short';
        const look = {
          labelBn: name,
          labelEn: name,
          skin: safeHex($('a2dNewSkin')?.value, '#B7774A'),
          hair: safeHex($('a2dNewHairColor')?.value, '#1b130f'),
          top: safeHex($('a2dNewTop')?.value, '#2E86AB'),
          bottom: safeHex($('a2dNewBottom')?.value, '#263238'),
          hairStyle,
          female: Boolean($('a2dNewFemale')?.checked || hairStyle === 'long' || hairStyle === 'hijab'),
          glasses: Boolean($('a2dNewGlasses')?.checked),
          beard: $('a2dNewBeard')?.checked ? safeHex($('a2dNewHairColor')?.value, '#2a221d') : undefined,
          scale: clamp(Number($('a2dNewScale')?.value) || 1, 0.62, 1.08)
        };
        A2D.customChars[id] = look;
        saveCustomChars(A2D.customChars);
        if ($('a2dNewName')) $('a2dNewName').value = '';
        const sc = A2D.scenes[A2D.selectedSceneIdx];
        if (sc && sc.chars && sc.chars[A2D.selectedCharIdx]) {
          sc.chars[A2D.selectedCharIdx].preset = id;
        }
        renderInspector();
        renderSceneList();
        jumpToSelectedScene();
        setStatus(`✓ নতুন চরিত্র "${name}" সেভ হয়ে দৃশ্যে যুক্ত হয়েছে!`, 'ok');
      };
    }

    // Playback & export
    if ($('btnA2dPlay')) $('btnA2dPlay').onclick = () => (A2D.playing ? stopPlay() : startPlay());
    if ($('a2dSeek')) {
      $('a2dSeek').oninput = (e) => {
        if (!A2D.timeline) return;
        const t = (e.target.value / 1000) * A2D.dur;
        const was = A2D.playing;
        stopPlay();
        A2D.playOffset = t;
        renderFrame(t);
        updateTime(t);
        if (was) startPlay();
      };
    }
    if ($('btnA2dExport')) $('btnA2dExport').onclick = exportVideo;
  }

  function startIdleLoop() {
    const loop = () => {
      if (B.isActiveStudio('anim2d') && !A2D.playing && !A2D.exporting) {
        // Gentle idle animation (blink, steam, clouds, sun rays, rain) when paused on current frame
        renderFrame(A2D.playOffset);
      }
      A2D.idleRaf = requestAnimationFrame(loop);
    };
    loop();
  }

  window.A2D_STUDIO = {
    onApiStateChange: updateButtons,
    onActivate: () => {
      updateScriptStats();
      updateButtons();
      renderFrame(A2D.playOffset);
    },
    stopPlay
  };

  renderPropPalette();
  wireEvents();
  loadBuiltinStory(0);
  updateButtons();
  startIdleLoop();
})();
