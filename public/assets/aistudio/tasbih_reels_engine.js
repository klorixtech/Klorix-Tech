/* =====================================================================
   TASBIH & DHIKR REELS STUDIO ENGINE (1080x1920 · 30fps · Studio Audio)
   Plug-in module for Reels Maker Studio (reads shared API bridge from window.RMS_BRIDGE)
===================================================================== */
(function(){
  'use strict';

  const B = window.RMS_BRIDGE;
  if(!B) return;

  const $ = id => document.getElementById(id);
  const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
  const RING_CX = 540, RING_CY = 1175, RING_R = 352;
  const RECENT_DHIKR_LS = 'rms_td_recent_v1';

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  /* ===================================================================
     1. GEMSTONE BEAD & AMBIENCE PALETTES (8 Luxury Themes)
  =================================================================== */
  const GEM_THEMES = {
    emerald: {
      name: 'Emerald Green',
      swatch: '#16a36b',
      bgCenter: '#0a1f16',
      bgEdge: '#040806',
      patternTint: 'rgba(134, 239, 172, 0.055)',
      beadDark: '#043824',
      beadMid: '#0e7c51',
      beadLight: '#49d89c',
      beadVein: '#7ef3bf',
      beadSpec: '#e6fff4',
      lanternGlow: '#5eead4',
      lanternCore: '#fef9c3',
      ripple: '#6ee7b7'
    },
    carnelian: {
      name: 'Carnelian Coral',
      swatch: '#d9573b',
      bgCenter: '#20100a',
      bgEdge: '#080504',
      patternTint: 'rgba(253, 186, 116, 0.055)',
      beadDark: '#5b190d',
      beadMid: '#c24127',
      beadLight: '#f3835c',
      beadVein: '#fbc09d',
      beadSpec: '#fff1e6',
      lanternGlow: '#fbbf24',
      lanternCore: '#fef3c7',
      ripple: '#fdba74'
    },
    sapphire: {
      name: 'Sapphire Ice',
      swatch: '#5fa4d4',
      bgCenter: '#0a1924',
      bgEdge: '#04070a',
      patternTint: 'rgba(186, 230, 253, 0.055)',
      beadDark: '#16354d',
      beadMid: '#4f8cb8',
      beadLight: '#a9d6f5',
      beadVein: '#dff2ff',
      beadSpec: '#ffffff',
      lanternGlow: '#7dd3fc',
      lanternCore: '#fef9c3',
      ripple: '#93c5fd'
    },
    gold: {
      name: 'Imperial Gold',
      swatch: '#d4a33b',
      bgCenter: '#1d1608',
      bgEdge: '#070604',
      patternTint: 'rgba(253, 224, 71, 0.05)',
      beadDark: '#573b08',
      beadMid: '#b8831f',
      beadLight: '#f2cc6b',
      beadVein: '#fce7a8',
      beadSpec: '#fffbeb',
      lanternGlow: '#facc15',
      lanternCore: '#fefce8',
      ripple: '#fde047'
    },
    amethyst: {
      name: 'Royal Amethyst',
      swatch: '#8b5cf6',
      bgCenter: '#170d24',
      bgEdge: '#06040a',
      patternTint: 'rgba(216, 180, 254, 0.055)',
      beadDark: '#361466',
      beadMid: '#733bc7',
      beadLight: '#b993f7',
      beadVein: '#e2d0ff',
      beadSpec: '#f8f5ff',
      lanternGlow: '#d8b4fe',
      lanternCore: '#fef9c3',
      ripple: '#c4b5fd'
    },
    turquoise: {
      name: 'Persian Jade',
      swatch: '#14b8a6',
      bgCenter: '#081d1d',
      bgEdge: '#040808',
      patternTint: 'rgba(153, 246, 228, 0.055)',
      beadDark: '#0b4444',
      beadMid: '#178f8c',
      beadLight: '#6de3dc',
      beadVein: '#b5f7f2',
      beadSpec: '#f0fdfa',
      lanternGlow: '#5eead4',
      lanternCore: '#fef9c3',
      ripple: '#5eead4'
    },
    rose: {
      name: 'Rose Quartz',
      swatch: '#e06c88',
      bgCenter: '#200e14',
      bgEdge: '#080406',
      patternTint: 'rgba(251, 207, 232, 0.05)',
      beadDark: '#631d33',
      beadMid: '#be4b6e',
      beadLight: '#f39cb7',
      beadVein: '#ffd1df',
      beadSpec: '#fff1f5',
      lanternGlow: '#fda4af',
      lanternCore: '#fef3c7',
      ripple: '#fbcfe8'
    },
    obsidian: {
      name: 'Midnight Pearl',
      swatch: '#64748b',
      bgCenter: '#11161f',
      bgEdge: '#050608',
      patternTint: 'rgba(226, 232, 240, 0.05)',
      beadDark: '#171d29',
      beadMid: '#435066',
      beadLight: '#94a3b8',
      beadVein: '#cbd5e1',
      beadSpec: '#f8fafc',
      lanternGlow: '#fbbf24',
      lanternCore: '#fef9c3',
      ripple: '#cbd5e1'
    }
  };
  const GEM_KEYS = Object.keys(GEM_THEMES);

  /* ===================================================================
     2. BUILT-IN CURATED VIRAL DHIKR PACKS (Instant Templates)
  =================================================================== */
  const PRESET_PACKS = [
    {
      title: 'Peace & Blessings Dhikr',
      caption: 'Take 1 minute to pause and recite these 3 powerful Adhkar with a calm heart. Share to earn ongoing reward (Sadaqah Jariyah).',
      hashtags: '#dhikr #tasbih #islamicreels #allah #peace #sunnah #muslim #bismillah',
      items: [
        {
          arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
          transliteration: "HasbunAllahu wa ni'mal-wakeel",
          en: 'Allah is enough for us, and He is the best Disposer of affairs',
          bn: 'আমাদের জন্য আল্লাহই যথেষ্ট এবং তিনিই উত্তম কর্মবিধায়ক',
          theme: 'emerald'
        },
        {
          arabic: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ',
          transliteration: "Allahumma salli 'ala Muhammad",
          en: 'O Allah, send Your blessings upon Muhammad',
          bn: 'হে আল্লাহ, মুহাম্মদ (সা.)-এর ওপর আপনার রহমত বর্ষণ করুন',
          theme: 'carnelian'
        },
        {
          arabic: 'سُبْحَانَ الْمَلِكِ الْقُدُّوسِ',
          transliteration: 'Subhanal-Malikil-Quddus',
          en: 'Glory be to the King, the Most Holy',
          bn: 'পবিত্রতা সেই অধিপতির, যিনি পরম পবিত্র',
          theme: 'sapphire'
        }
      ]
    },
    {
      title: 'Istighfar & Relief Trio',
      caption: 'Feeling heavy or anxious? Recite these 3 short Adhkar gently and let your heart find stillness.',
      hashtags: '#istighfar #dhikr #islamicreminder #tawakkul #tasbih #quran #dua',
      items: [
        {
          arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
          transliteration: "Astaghfirullaha al-'Azim",
          en: 'I seek forgiveness from Allah the Almighty',
          bn: 'আমি মহান আল্লাহর কাছে ক্ষমা প্রার্থনা করছি',
          theme: 'sapphire'
        },
        {
          arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
          transliteration: 'La hawla wa la quwwata illa billah',
          en: 'There is no might nor power except with Allah',
          bn: 'আল্লাহর সাহায্য ছাড়া কোনো শক্তি ও সামর্থ্য নেই',
          theme: 'emerald'
        },
        {
          arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
          transliteration: 'Ya Hayyu Ya Qayyum bi-rahmatika astaghith',
          en: 'O Ever-Living, O Sustainer, in Your mercy I seek relief',
          bn: 'হে চিরঞ্জীব, হে চিরস্থায়ী, আপনার রহমতের উসিলায় সাহায্য চাই',
          theme: 'gold'
        }
      ]
    },
    {
      title: 'Tasbih Fatimah',
      caption: 'The timeless prophetic Tasbih that fills the heart with light and gratitude. Recite along with every bead.',
      hashtags: '#subhanallah #alhamdulillah #allahuakbar #tasbih #dhikr #islamicvideo',
      items: [
        {
          arabic: 'سُبْحَانَ اللَّهِ',
          transliteration: 'SubhanAllah',
          en: 'Glory be to Allah',
          bn: 'আল্লাহ অতি পবিত্র ও মহিমাময়',
          theme: 'turquoise'
        },
        {
          arabic: 'الْحَمْدُ لِلَّهِ',
          transliteration: 'Alhamdulillah',
          en: 'All praise and thanks be to Allah',
          bn: 'সমস্ত প্রশংসা একমাত্র আল্লাহর জন্য',
          theme: 'emerald'
        },
        {
          arabic: 'اللَّهُ أَكْبَرُ',
          transliteration: 'Allahu Akbar',
          en: 'Allah is the Greatest',
          bn: 'আল্লাহ সর্বশ্রেষ্ঠ',
          theme: 'gold'
        }
      ]
    },
    {
      title: 'Heavy on the Scales',
      caption: 'Words light on the tongue, heavy on the Scale, and beloved to the Most Merciful.',
      hashtags: '#subhanallahwabihamdihi #sunnah #dhikr #islamicreels #barakah #peace',
      items: [
        {
          arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
          transliteration: 'SubhanAllahi wa bihamdihi',
          en: 'Glory be to Allah and praise Him',
          bn: 'আল্লাহর পবিত্রতা ও প্রশংসা বর্ণনা করছি',
          theme: 'amethyst'
        },
        {
          arabic: 'سُبْحَانَ اللَّهِ الْعَظِيمِ',
          transliteration: "SubhanAllahil-'Azim",
          en: 'Glory be to Allah the Supreme',
          bn: 'মহান আল্লাহর পবিত্রতা ঘোষণা করছি',
          theme: 'sapphire'
        },
        {
          arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
          transliteration: 'La ilaha illAllahu wahdahu la sharika lah',
          en: 'None has the right to be worshipped but Allah alone',
          bn: 'এক আল্লাহ ছাড়া কোনো উপাস্য নেই, তাঁর কোনো শরিক নেই',
          theme: 'rose'
        }
      ]
    },
    {
      title: 'Rizq & Protection Adhkar',
      caption: 'Start your day with barakah, gratitude, and divine protection. Recite along and save for daily reminder.',
      hashtags: '#rizq #barakah #morningadhkar #dua #islamicreels #tasbih #dhikr',
      items: [
        {
          arabic: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
          transliteration: 'Rabbi inni lima anzalta ilayya min khayrin faqir',
          en: 'My Lord, indeed I am in need of whatever good You send down',
          bn: 'হে আমার রব, আপনি যে কল্যাণই নাজিল করুন আমি তার মুখাপেক্ষী',
          theme: 'gold'
        },
        {
          arabic: 'اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي',
          transliteration: 'Allahummaghfir li warhamni',
          en: 'O Allah, forgive me and have mercy upon me',
          bn: 'হে আল্লাহ, আমাকে ক্ষমা করুন এবং আমার প্রতি দয়া করুন',
          theme: 'emerald'
        },
        {
          arabic: 'رَبِّ زِدْنِي عِلْمًا',
          transliteration: 'Rabbi zidni ilma',
          en: 'My Lord, increase me in knowledge',
          bn: 'হে আমার রব, আমার জ্ঞান বৃদ্ধি করে দিন',
          theme: 'carnelian'
        }
      ]
    }
  ];

  /* ===================================================================
     3. STUDIO STATE
  =================================================================== */
  const TD = {
    transLang: B.lsGet('rms_td_tlang') || 'en',
    presetIdx: 0,
    items: [],
    reps: 10,
    brand: B.lsGet('rms_td_brand') || 'Bismillah Stories',
    bgStyle: 'lattice',
    optLanterns: true,
    optDots: false,
    optClick: true,
    optChime: true,
    optAmbient: true,
    pace: 2.45,
    voice: 'Charon',
    meta: { title: 'Tasbih_Dhikr_Reel', caption: '', hashtags: '' },
    timeline: null,
    audioBuf: null,
    wavUrl: '',
    dur: 0,
    playing: false,
    playStart: 0,
    playOffset: 0,
    ac: null,
    src: null,
    idleRaf: 0,
    busy: false
  };

  const canvas = $('tdStage');
  const ctx = canvas ? canvas.getContext('2d') : null;

  /* Offscreen Caches (Bead Sprites + Geometric Pattern Tile) */
  const beadSpriteCache = {};
  const patternTileCache = {};
  let transitionCanvas = null;
  let transitionCtx = null;

  /* ===================================================================
     4. UI HELPERS & DHIKR LIST EDITOR
  =================================================================== */
  function setStatus(msg, cls = ''){
    const el = $('tdStatus');
    if(!el) return;
    if(!msg){ el.style.display = 'none'; el.textContent = ''; el.className = 'td-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'td-status' + (cls ? ' ' + cls : '');
  }

  function updateSummary(){
    const el = $('tdListSummary');
    if(!el) return;
    const n = TD.items.length;
    const totalBeads = n * TD.reps;
    el.textContent = `${n}টি জিকির · মোট ${totalBeads}টি তাসবিহ`;
  }

  function updateButtons(){
    const api = B.getApiState();
    const hasKey = Boolean(api.hasAccess || api.key || api.managed);
    const hasItems = TD.items.length > 0 && TD.items.some(it => (it.arabic || '').trim().length > 0);
    if($('btnTdGenPack')) $('btnTdGenPack').disabled = !hasKey || TD.busy;
    if($('btnTdBuildVoice')) $('btnTdBuildVoice').disabled = !hasKey || !hasItems || TD.busy;
    if($('btnTdBuildSilent')) $('btnTdBuildSilent').disabled = !hasItems || TD.busy;
    const ready = Boolean(TD.timeline && TD.audioBuf && TD.dur > 0) && !TD.busy;
    if($('btnTdPlay')) $('btnTdPlay').disabled = !ready;
    if($('tdSeek')) $('tdSeek').disabled = !ready;
    if($('btnTdExport')) $('btnTdExport').disabled = !ready;
  }

  function setSeoBox(caption, hashtags){
    TD.meta.caption = caption || '';
    TD.meta.hashtags = hashtags || '';
    const box = $('tdSeoBox');
    const head = $('tdSeoHead');
    if(!box || !head) return;
    const parts = [];
    if(TD.meta.title) parts.push(`শিরোনাম: ${TD.meta.title}`);
    if(TD.meta.caption) parts.push(`ডেসক্রিপশন:\n${TD.meta.caption}`);
    if(TD.meta.hashtags) parts.push(`হ্যাশট্যাগ:\n${TD.meta.hashtags}`);
    const combined = parts.join('\n\n').trim();
    if(combined){
      box.textContent = combined;
      box.style.display = 'block';
      head.style.display = 'block';
    } else {
      box.style.display = 'none';
      head.style.display = 'none';
    }
  }

  function loadPresetPack(index){
    const pack = PRESET_PACKS[((index % PRESET_PACKS.length) + PRESET_PACKS.length) % PRESET_PACKS.length];
    TD.presetIdx = ((index % PRESET_PACKS.length) + PRESET_PACKS.length) % PRESET_PACKS.length;
    const targetCount = parseInt($('tdDhikrCount')?.value || '3', 10) || 3;
    TD.items = pack.items.slice(0, Math.min(targetCount, pack.items.length)).map(it => ({
      arabic: it.arabic,
      transliteration: it.transliteration,
      meaning: TD.transLang === 'bn' ? it.bn : it.en,
      en: it.en,
      bn: it.bn,
      theme: it.theme
    }));
    // If user asked for 4 items and preset has 3, pull 1 from next preset
    if(TD.items.length < targetCount){
      const nextPack = PRESET_PACKS[(TD.presetIdx + 1) % PRESET_PACKS.length];
      const extra = nextPack.items[0];
      if(extra){
        TD.items.push({
          arabic: extra.arabic,
          transliteration: extra.transliteration,
          meaning: TD.transLang === 'bn' ? extra.bn : extra.en,
          en: extra.en,
          bn: extra.bn,
          theme: GEM_KEYS[TD.items.length % GEM_KEYS.length]
        });
      }
    }
    TD.meta.title = pack.title || 'Tasbih_Dhikr_Reel';
    setSeoBox(pack.caption, pack.hashtags);
    invalidateBuiltReel();
    renderDhikrList();
    renderPreviewNow();
  }

  function invalidateBuiltReel(){
    stopPlay();
    TD.timeline = null;
    TD.audioBuf = null;
    TD.dur = 0;
    TD.playOffset = 0;
    if($('tdTimeLbl')) $('tdTimeLbl').textContent = '0:00 / 0:00';
    if($('tdSeek')) $('tdSeek').value = 0;
    updateButtons();
  }

  function renderDhikrList(){
    const list = $('tdList');
    if(!list) return;
    list.innerHTML = '';
    TD.items.forEach((item, idx) => {
      const theme = GEM_THEMES[item.theme] || GEM_THEMES.emerald;
      const card = document.createElement('div');
      card.className = 'td-item';

      const colorOpts = GEM_KEYS.map(k =>
        `<option value="${k}" ${k === item.theme ? 'selected' : ''}>${GEM_THEMES[k].name}</option>`
      ).join('');

      card.innerHTML = `
        <div class="td-item-head">
          <div class="td-item-title">
            <span class="td-color-dot" style="background:${theme.swatch}"></span>
            <span>জিকির ${idx + 1}</span>
          </div>
          <div class="td-item-tools">
            <select class="td-color-sel" data-field="theme" title="তাসবিহ দানার রঙ">${colorOpts}</select>
            <button type="button" class="td-mini-btn" data-act="up" title="উপরে নিন" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="td-mini-btn" data-act="down" title="নিচে নিন" ${idx === TD.items.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="td-mini-btn del" data-act="del" title="মুছুন" ${TD.items.length <= 1 ? 'disabled' : ''}>✕</button>
          </div>
        </div>
        <input type="text" class="td-arabic-inp" data-field="arabic" placeholder="আরবি জিকির (তাশকীলসহ)" value="">
        <input type="text" class="td-sub-inp" data-field="transliteration" placeholder="উচ্চারণ (Transliteration)" value="">
        <input type="text" class="td-sub-inp" data-field="meaning" placeholder="${TD.transLang === 'bn' ? 'বাংলা অর্থ' : 'English meaning'}" value="">
      `;

      const arInp = card.querySelector('[data-field="arabic"]');
      const trInp = card.querySelector('[data-field="transliteration"]');
      const mnInp = card.querySelector('[data-field="meaning"]');
      const thSel = card.querySelector('[data-field="theme"]');
      const dot = card.querySelector('.td-color-dot');

      arInp.value = item.arabic || '';
      trInp.value = item.transliteration || '';
      mnInp.value = item.meaning || '';

      arInp.oninput = e => { item.arabic = e.target.value; invalidateBuiltReel(); renderPreviewNow(); };
      trInp.oninput = e => { item.transliteration = e.target.value; renderPreviewNow(); };
      mnInp.oninput = e => {
        item.meaning = e.target.value;
        if(TD.transLang === 'bn') item.bn = e.target.value; else item.en = e.target.value;
        renderPreviewNow();
      };
      thSel.onchange = e => {
        item.theme = e.target.value;
        dot.style.background = (GEM_THEMES[item.theme] || GEM_THEMES.emerald).swatch;
        renderPreviewNow();
      };

      card.querySelector('[data-act="up"]').onclick = () => {
        if(idx <= 0) return;
        const tmp = TD.items[idx - 1]; TD.items[idx - 1] = TD.items[idx]; TD.items[idx] = tmp;
        invalidateBuiltReel(); renderDhikrList(); renderPreviewNow();
      };
      card.querySelector('[data-act="down"]').onclick = () => {
        if(idx >= TD.items.length - 1) return;
        const tmp = TD.items[idx + 1]; TD.items[idx + 1] = TD.items[idx]; TD.items[idx] = tmp;
        invalidateBuiltReel(); renderDhikrList(); renderPreviewNow();
      };
      card.querySelector('[data-act="del"]').onclick = () => {
        if(TD.items.length <= 1) return;
        TD.items.splice(idx, 1);
        invalidateBuiltReel(); renderDhikrList(); renderPreviewNow();
      };

      list.appendChild(card);
    });
    updateSummary();
    updateButtons();
  }

  /* ===================================================================
     5. AI FRESH DHIKR PACK GENERATOR (Gemini API)
  =================================================================== */
  function getRecentDhikrs(){
    try{ return JSON.parse(B.lsGet(RECENT_DHIKR_LS) || '[]'); }catch(_){ return []; }
  }
  function rememberDhikrs(items){
    try{
      const prev = getRecentDhikrs();
      const added = items.map(i => (i.transliteration || i.arabic || '').trim()).filter(Boolean);
      const merged = Array.from(new Set([...added, ...prev])).slice(0, 24);
      B.lsSet(RECENT_DHIKR_LS, JSON.stringify(merged));
    }catch(_){}
  }

  async function generateAiDhikrPack(){
    const api = B.getApiState();
    if(!api.hasAccess && !api.key && !api.managed){ setStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err'); return; }
    const count = parseInt($('tdDhikrCount')?.value || '3', 10) || 3;
    const cat = $('tdCategory')?.value || 'any';
    const catMap = {
      any: 'any authentic, short, deeply loved Quranic or Sunnah Dhikr/Tasbih phrases',
      peace: 'peace of heart, tawakkul (trust in Allah), relief from anxiety and worry',
      morning: 'authentic morning and evening Adhkar (Adhkar al-Sabah wal-Masa)',
      istighfar: 'seeking forgiveness (Istighfar), repentance, and Allah’s mercy',
      salawat: 'sending blessings and peace upon Prophet Muhammad (Salawat / Durood)',
      rizq: 'barakah, halal sustenance (Rizq), gratitude, and protection from harm',
      praise: 'glorifying and praising Allah (Tasbih, Tahmid, Tahlil, Takbir)'
    };
    const recent = getRecentDhikrs();
    const isBn = TD.transLang === 'bn';
    const pickedThemes = GEM_KEYS.slice().sort(() => Math.random() - 0.5).slice(0, count);

    TD.busy = true;
    updateButtons();
    const btn = $('btnTdGenPack');
    if(btn) btn.textContent = 'জিকির তৈরি হচ্ছে...';
    setStatus('নতুন ও সহীহ জিকির তৈরি হচ্ছে...');

    const prompt = `You are an Islamic scholar and viral short-form Dhikr Reels creator.
Create a fresh set of exactly ${count} authentic, short, rhythmic Quranic or Sunnah Dhikr phrases suitable for a 10-bead Tasbih Reels video.
Theme focus: ${catMap[cat] || catMap.any}.
${recent.length ? `Avoid repeating these recently used Dhikrs if possible: ${recent.slice(0, 14).join(' | ')}.` : ''}

Rules:
1. Each Arabic phrase MUST be 100% authentic, accurate, concise (2 to 7 Arabic words so it recites smoothly in 1.5-2.8 seconds), and written with COMPLETE, accurate Arabic Tashkeel/Harakat vowel marks.
2. Provide clean, easy-to-read Latin transliteration (e.g., "Subhanal-Malikil-Quddus").
3. Provide BOTH a concise, poetic English meaning ("en") AND a natural, accurate Bengali meaning ("bn"), each max 11 words.
4. Assign a distinct gemstone theme key to each item from: ${GEM_KEYS.join(', ')} (suggested distinct palette: ${pickedThemes.join(', ')}).
5. Also generate a short engaging ${isBn ? 'Bengali' : 'English'} Reels post caption and 6-8 relevant hashtags.

Return strictly valid JSON ONLY:
{
  "title": "short 3-5 word title",
  "caption": "2-line engaging Reels caption",
  "hashtags": "#dhikr #tasbih ...",
  "items": [
    {
      "arabic": "Arabic with full tashkeel",
      "transliteration": "Clean Latin transliteration",
      "en": "Concise English meaning",
      "bn": "সহজ বাংলা অর্থ",
      "theme": "emerald"
    }
  ]
}`;

    try{
      const res = await B.gemini([{ text: prompt }], {
        json: true,
        temperature: 0.9,
        fast: true,
        validate: d => d && Array.isArray(d.items) && d.items.length >= 1 && d.items.every(x => x.arabic)
      });
      const usedThemes = new Set();
      TD.items = res.items.slice(0, count).map((it, idx) => {
        let th = GEM_THEMES[it.theme] ? it.theme : pickedThemes[idx % pickedThemes.length];
        if(usedThemes.has(th)) th = GEM_KEYS.find(k => !usedThemes.has(k)) || th;
        usedThemes.add(th);
        return {
          arabic: String(it.arabic || '').trim(),
          transliteration: String(it.transliteration || '').trim(),
          en: String(it.en || '').trim(),
          bn: String(it.bn || '').trim(),
          meaning: isBn ? String(it.bn || it.en || '').trim() : String(it.en || it.bn || '').trim(),
          theme: th
        };
      });
      TD.meta.title = String(res.title || 'Tasbih_Dhikr_Reel').trim();
      setSeoBox(res.caption || '', res.hashtags || '');
      rememberDhikrs(TD.items);
      invalidateBuiltReel();
      renderDhikrList();
      renderPreviewNow();
      setStatus(`✓ ${TD.items.length}টি নতুন জিকির তৈরি হয়েছে। এখন "AI ভয়েস ওভার ও ভিডিও তৈরি করো" চাপুন।`, 'ok');
    }catch(e){
      setStatus('✕ ' + (e?.message || 'জিকির তৈরি করা যায়নি। আবার চেষ্টা করুন।'), 'err');
    }
    TD.busy = false;
    if(btn) btn.textContent = 'AI দিয়ে নতুন জিকির তৈরি করো';
    updateButtons();
  }

  /* ===================================================================
     6. AI ARABIC RECITATION TTS SYNTHESIZER (Reuses Connected API)
  =================================================================== */
  async function synthesizeSingleArabicDhikr(arabicText, voiceName){
    const api = B.getApiState();
    if(!api.hasAccess && !api.key && !api.managed) throw new Error('আগে উপরে API সংযোগ বা API Key দিন।');

    const isFemale = voiceName === 'Zephyr' || voiceName === 'Kore';
    const styleDesc = isFemale
      ? 'Calm, serene, respectful Classical Arabic female recitation voice with clear Tajweed pronunciation, warm devotional tone, steady peaceful cadence. Speak ONLY the Arabic phrase once cleanly.'
      : 'Deep, calm, resonant Classical Arabic male recitation voice (like an Imam reciting Dhikr peacefully) with crisp Tajweed pronunciation, warm devotional tone, steady cadence. Speak ONLY the Arabic phrase once cleanly.';

    if(api.managed && !api.key && typeof B.generateTts === 'function'){
      const res = await B.generateTts({
        text: arabicText,
        voiceName,
        styleDesc,
        promptFallback: `Recite ONLY this exact Classical Arabic Dhikr phrase once slowly and clearly in a calm devotional voice, with zero extra words:\n\n${arabicText}`,
        fileName: 'dhikr_clip'
      });
      if(res?.modelUsed) B.setTtsModel(res.modelUsed);
      return res.file;
    }

    if(typeof B.callGeminiTtsDirect === 'function'){
      const res = await B.callGeminiTtsDirect({
        key: api.key,
        ttsModels: api.ttsModels,
        text: arabicText,
        voiceName,
        styleDesc,
        promptFallback: `Recite ONLY this exact Classical Arabic Dhikr phrase once slowly and clearly in a calm devotional voice, with zero extra words:\n\n${arabicText}`,
        baseName: 'dhikr_clip',
        timeoutMs: 55000
      });
      if(res?.modelUsed) B.setTtsModel(res.modelUsed);
      return res.file;
    }

    const queue = (Array.isArray(api.ttsModels) && api.ttsModels.length)
      ? api.ttsModels
      : ['models/gemini-3.8-flash-lite-tts', 'models/gemini-3.8-flash-tts', 'models/gemini-2.5-flash-preview-tts'];

    for(const modelName of queue){
      const is38 = /gemini-3\.8/i.test(modelName);
      const attempts = is38
        ? [
            {
              contents: [{ role: 'user', parts: [{ text: arabicText, speechMetadata: { style: styleDesc } }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
              }
            },
            {
              contents: [{ role: 'user', parts: [{ text: arabicText }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
              }
            }
          ]
        : [
            {
              contents: [{ role: 'user', parts: [{ text: `Recite ONLY this exact Classical Arabic Dhikr phrase once slowly and clearly in a calm devotional voice, with zero extra words:\n\n${arabicText}` }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
              }
            }
          ];

      for(const payload of attempts){
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 50000);
        try{
          const r = await fetch(B.API + modelName + ':generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': api.key },
            body: JSON.stringify(payload),
            signal: ctrl.signal
          });
          clearTimeout(timer);
          const d = await r.json().catch(() => ({}));
          if(r.ok){
            const parts = d.candidates?.[0]?.content?.parts || [];
            const audioPart = parts.find(p => (p.inlineData && p.inlineData.data) || (p.inline_data && p.inline_data.data));
            const inline = audioPart?.inlineData || audioPart?.inline_data;
            if(inline?.data){
              B.setTtsModel(modelName);
              return B.decodeTtsAudioToFile(inline.data, inline.mimeType || inline.mime_type || 'audio/wav', 'dhikr_clip');
            }
          }
          const errMsg = String(d.error?.message || '');
          if((r.status === 401 || r.status === 403) && /API_KEY_INVALID|key not valid/i.test(errMsg)){
            throw new Error('API Key সঠিক নয়। উপরে সঠিক API Key দিয়ে আবার কানেক্ট করুন।');
          }
          if(r.status === 400 && is38) continue;
          break;
        }catch(err){
          clearTimeout(timer);
          if(err && /API Key সঠিক নয়/.test(err.message)) throw err;
          break;
        }
      }
    }
    throw new Error('ভয়েস ওভার তৈরি করা যায়নি। একটু পর আবার চেষ্টা করুন।');
  }

  /* Trim silence & add clean micro fade-in/out to an AudioBuffer */
  function trimAudioBuffer(ac, buf){
    const sr = buf.sampleRate;
    const ch0 = buf.getChannelData(0);
    const len = ch0.length;
    const thr = 0.012;
    let start = 0;
    let end = len - 1;
    while(start < len && Math.abs(ch0[start]) < thr) start++;
    while(end > start && Math.abs(ch0[end]) < thr) end--;
    // Add tiny breathable padding
    start = Math.max(0, start - Math.floor(sr * 0.035));
    end = Math.min(len - 1, end + Math.floor(sr * 0.065));
    const outLen = Math.max(Math.floor(sr * 0.35), end - start + 1);
    const out = ac.createBuffer(buf.numberOfChannels, outLen, sr);
    const fadeSamples = Math.min(Math.floor(sr * 0.018), Math.floor(outLen / 4));
    for(let c = 0; c < buf.numberOfChannels; c++){
      const src = buf.getChannelData(c);
      const dst = out.getChannelData(c);
      for(let i = 0; i < outLen; i++){
        let v = src[start + i] || 0;
        if(i < fadeSamples) v *= i / fadeSamples;
        else if(i > outLen - fadeSamples) v *= (outLen - i) / fadeSamples;
        dst[i] = v;
      }
    }
    return out;
  }

  /* ===================================================================
     7. PROCEDURAL STUDIO SOUND DESIGN & OFFLINE AUDIO MIXDOWN
  =================================================================== */
  function createShortReverbImpulse(ctxAudio, duration = 0.85, decay = 2.8){
    const sr = ctxAudio.sampleRate;
    const len = Math.floor(sr * duration);
    const imp = ctxAudio.createBuffer(2, len, sr);
    for(let c = 0; c < 2; c++){
      const ch = imp.getChannelData(c);
      for(let i = 0; i < len; i++){
        const env = Math.pow(1 - i / len, decay);
        ch[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
    }
    return imp;
  }

  /* Delicate natural gemstone/wooden tasbih bead click ("tok") */
  function scheduleBeadClick(offCtx, dest, time, seed = 0){
    const pitchVar = 0.96 + ((seed * 37) % 9) * 0.01;
    // Resonant stone/wood body
    const osc = offCtx.createOscillator();
    const g = offCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420 * pitchVar, time);
    osc.frequency.exponentialRampToValueAtTime(620 * pitchVar, time + 0.036);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.18, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.048);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.055);

    // Subtle crisp tap harmonic
    const osc2 = offCtx.createOscillator();
    const g2 = offCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2850 * pitchVar, time);
    osc2.frequency.exponentialRampToValueAtTime(1650 * pitchVar, time + 0.022);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(0.07, time + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + 0.028);
    osc2.connect(g2);
    g2.connect(dest);
    osc2.start(time);
    osc2.stop(time + 0.035);
  }

  /* Warm spiritual completion bell/chime chord at end of each Dhikr */
  function scheduleCompletionChime(offCtx, dest, time){
    const freqs = [587.33, 880.0, 1174.66, 1760.0]; // D5, A5, D6, A6 open spiritual chime
    const gains = [0.13, 0.085, 0.055, 0.028];
    const decays = [1.85, 1.55, 1.25, 0.95];
    freqs.forEach((f, idx) => {
      const osc = offCtx.createOscillator();
      const g = offCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time + idx * 0.025);
      g.gain.setValueAtTime(0.0001, time + idx * 0.025);
      g.gain.linearRampToValueAtTime(gains[idx], time + idx * 0.025 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + idx * 0.025 + decays[idx]);
      osc.connect(g);
      g.connect(dest);
      osc.start(time + idx * 0.025);
      osc.stop(time + idx * 0.025 + decays[idx] + 0.05);
    });
  }

  /* Subtle serene spiritual vocal-like ambient drone pad */
  function scheduleAmbientPad(offCtx, dest, totalDur){
    const master = offCtx.createGain();
    const filter = offCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, 0);
    filter.Q.setValueAtTime(0.8, 0);

    master.gain.setValueAtTime(0.0001, 0);
    master.gain.linearRampToValueAtTime(0.055, Math.min(1.4, totalDur * 0.15));
    master.gain.setValueAtTime(0.055, Math.max(1.5, totalDur - 1.6));
    master.gain.linearRampToValueAtTime(0.0001, totalDur);

    filter.connect(master);
    master.connect(dest);

    // Gentle peaceful D-minor / warm open fifth drone
    const voices = [
      { f: 146.83, type: 'sine', g: 0.45 },     // D3
      { f: 220.00, type: 'triangle', g: 0.24 }, // A3
      { f: 293.66, type: 'sine', g: 0.18 },     // D4
      { f: 349.23, type: 'sine', g: 0.09 }      // F4 subtle warmth
    ];
    voices.forEach(v => {
      const osc = offCtx.createOscillator();
      const vg = offCtx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.f, 0);
      vg.gain.setValueAtTime(v.g, 0);
      osc.connect(vg);
      vg.connect(filter);
      osc.start(0);
      osc.stop(totalDur + 0.05);
    });
  }

  function audioBufferToWavBlob(buffer){
    const numCh = buffer.numberOfChannels;
    const sr = buffer.sampleRate;
    const len = buffer.length;
    const pcm = new Int16Array(len * numCh);
    for(let i = 0; i < len; i++){
      for(let c = 0; c < numCh; c++){
        const sample = clamp(buffer.getChannelData(c)[i], -1, 1);
        pcm[i * numCh + c] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
      }
    }
    const wavBytes = B.wrapPcmAsWav(new Uint8Array(pcm.buffer), sr, numCh, 16);
    return new Blob([wavBytes], { type: 'audio/wav' });
  }

  /* ===================================================================
     8. TIMELINE BUILDER + FULL REEL GENERATOR (Voice or SFX-Only)
  =================================================================== */
  function buildTimelineAndMix(voiceBuffers){
    const validItems = TD.items.filter(it => (it.arabic || '').trim().length > 0);
    const reps = TD.reps;
    const pace = TD.pace;
    const sections = [];
    let cursor = 0;

    validItems.forEach((item, sIdx) => {
      const clip = voiceBuffers ? voiceBuffers[sIdx] : null;
      const clipDur = clip ? clip.duration : 0;
      const introHold = 0.58;
      // Ensure each bead repetition has generous breathing room so recitation never clips
      const beatDur = clipDur > 0 ? Math.max(pace, clipDur + 0.34) : pace;
      const beats = [];

      for(let k = 0; k < reps; k++){
        const beatStart = cursor + introHold + k * beatDur;
        const glideDur = Math.min(0.56, beatDur * 0.34);
        beats.push({
          k,
          count: k + 1,
          start: beatStart,
          voiceAt: beatStart + 0.04,
          glideStart: beatStart + 0.14,
          glideEnd: beatStart + 0.14 + glideDur,
          flipAt: beatStart + 0.14 + glideDur * 0.80,
          clickAt: beatStart + 0.14 + glideDur * 0.94
        });
      }

      const lastBeat = beats[beats.length - 1];
      const lastContentEnd = Math.max(lastBeat.glideEnd + 0.25, lastBeat.voiceAt + clipDur);
      const chimeAt = lastBeat.clickAt + 0.08;
      const outroHold = 1.45;
      const secEnd = Math.max(lastContentEnd + 0.95, chimeAt + outroHold);

      sections.push({
        index: sIdx,
        item: { ...item },
        theme: GEM_THEMES[item.theme] || GEM_THEMES.emerald,
        reps,
        start: cursor,
        end: secEnd,
        chimeAt,
        beats,
        clip
      });
      cursor = secEnd;
    });

    const totalDur = Math.max(2, cursor);
    return { sections, totalDur, reps };
  }

  async function renderMixedAudio(timeline){
    const sr = 44100;
    const totalSamples = Math.ceil((timeline.totalDur + 0.2) * sr);
    const offCtx = new OfflineAudioContext(2, totalSamples, sr);

    // Master gentle compressor/limiter to guarantee clean broadcast loudness
    const comp = offCtx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, 0);
    comp.knee.setValueAtTime(12, 0);
    comp.ratio.setValueAtTime(4, 0);
    comp.attack.setValueAtTime(0.005, 0);
    comp.release.setValueAtTime(0.15, 0);
    comp.connect(offCtx.destination);

    // Subtle serene room reverb bus for recitation warmth
    const convolver = offCtx.createConvolver();
    convolver.buffer = createShortReverbImpulse(offCtx, 0.9, 3.0);
    const wetGain = offCtx.createGain();
    wetGain.gain.setValueAtTime(0.16, 0);
    convolver.connect(wetGain);
    wetGain.connect(comp);

    if(TD.optAmbient){
      scheduleAmbientPad(offCtx, comp, timeline.totalDur);
    }

    timeline.sections.forEach((sec, sIdx) => {
      sec.beats.forEach((bt, bIdx) => {
        if(sec.clip){
          const src = offCtx.createBufferSource();
          src.buffer = sec.clip;
          const vg = offCtx.createGain();
          vg.gain.setValueAtTime(0.95, bt.voiceAt);
          src.connect(vg);
          vg.connect(comp);
          vg.connect(convolver);
          src.start(bt.voiceAt);
        }
        if(TD.optClick){
          scheduleBeadClick(offCtx, comp, bt.clickAt, sIdx * 31 + bIdx);
        }
      });
      if(TD.optChime){
        scheduleCompletionChime(offCtx, comp, sec.chimeAt);
      }
    });

    return await offCtx.startRendering();
  }

  async function buildTasbihReel(withVoice = true){
    const validItems = TD.items.filter(it => (it.arabic || '').trim().length > 0);
    if(!validItems.length){
      alert('কমপক্ষে ১টি আরবি জিকির লিখুন বা তৈরি করুন।');
      return;
    }
    const apiState = B.getApiState();
    if(withVoice && !apiState.hasAccess && !apiState.key && !apiState.managed){
      setStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err');
      return;
    }

    stopPlay();
    TD.busy = true;
    updateButtons();
    const btnV = $('btnTdBuildVoice');
    const btnS = $('btnTdBuildSilent');
    if(btnV) btnV.textContent = withVoice ? 'ভয়েস ও ভিডিও তৈরি হচ্ছে...' : 'AI ভয়েস ওভার ও ভিডিও তৈরি করো';
    if(btnS) btnS.disabled = true;

    try{
      let voiceBuffers = null;
      if(withVoice){
        voiceBuffers = [];
        const tempAc = new (window.AudioContext || window.webkitAudioContext)();
        try{
          for(let i = 0; i < validItems.length; i++){
            setStatus(`আরবি ভয়েস ওভার তৈরি হচ্ছে (${i + 1}/${validItems.length})...`);
            if(i > 0) await new Promise(r => setTimeout(r, 350)); // Gentle spacing for free-tier rate limits
            const audioFile = await synthesizeSingleArabicDhikr(validItems[i].arabic, TD.voice);
            const arrBuf = await audioFile.arrayBuffer();
            const decoded = await tempAc.decodeAudioData(arrBuf.slice(0));
            voiceBuffers.push(trimAudioBuffer(tempAc, decoded));
          }
        } finally {
          try{ await tempAc.close(); }catch(_){}
        }
      }

      setStatus('তাসবিহ অ্যানিমেশন ও স্টুডিও অডিও সিঙ্ক হচ্ছে...');
      const timeline = buildTimelineAndMix(voiceBuffers);
      const mixedBuf = await renderMixedAudio(timeline);

      TD.timeline = timeline;
      TD.audioBuf = mixedBuf;
      TD.dur = timeline.totalDur;
      TD.playOffset = 0;

      // Wire audio preview player + WAV download
      if(TD.wavUrl){ try{ URL.revokeObjectURL(TD.wavUrl); }catch(_){} }
      const wavBlob = audioBufferToWavBlob(mixedBuf);
      TD.wavUrl = URL.createObjectURL(wavBlob);
      const player = $('tdAudioPlayer');
      if(player){ player.src = TD.wavUrl; player.style.display = 'block'; }
      const dlWav = $('btnTdDownloadWav');
      if(dlWav){
        dlWav.style.display = 'inline-flex';
        dlWav.onclick = () => {
          const safe = (TD.meta.title || 'tasbih_dhikr').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_');
          if(typeof B.triggerDownload === 'function'){
            B.triggerDownload(TD.wavUrl, `${safe}.wav`);
          } else {
            const a = document.createElement('a');
            a.href = TD.wavUrl;
            a.download = `${safe}.wav`;
            document.body.appendChild(a); a.click(); a.remove();
          }
        };
      }

      renderTasbihFrame(0);
      updateTime(0);
      setStatus(
        withVoice
          ? `✓ আরবি ভয়েস ওভার ও ভিডিও প্রস্তুত (${B.fmt(TD.dur)})। প্রিভিউ চালান বা এক্সপোর্ট করুন।`
          : `✓ সাউন্ড ইফেক্টসহ প্রিভিউ প্রস্তুত (${B.fmt(TD.dur)})। চাইলে এখন AI ভয়েস ওভার যোগ করতে পারেন।`,
        'ok'
      );
    }catch(e){
      setStatus('✕ ' + (e?.message || 'ভিডিও তৈরি করা যায়নি। আবার চেষ্টা করুন।'), 'err');
    }

    TD.busy = false;
    if(btnV) btnV.textContent = 'AI ভয়েস ওভার ও ভিডিও তৈরি করো';
    updateButtons();
  }

  /* ===================================================================
     9. HIGH-CRAFT 1080x1920 CANVAS RENDERER
  =================================================================== */

  /* Pre-render Islamic 8-pointed star & octagonal lattice tile */
  function getGeometricPattern(tint){
    const key = TD.bgStyle + '|' + tint;
    if(patternTileCache[key]) return patternTileCache[key];

    const size = 180;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    g.strokeStyle = tint;
    g.lineWidth = 1.6;

    const mid = size / 2;
    const rOuter = 68;
    const rInner = 34;

    if(TD.bgStyle === 'lattice' || TD.bgStyle === 'stars'){
      // 8-pointed Islamic Rub el Hizb star
      const drawSquare = (rot, rad) => {
        g.save();
        g.translate(mid, mid);
        g.rotate(rot);
        g.strokeRect(-rad, -rad, rad * 2, rad * 2);
        g.restore();
      };
      drawSquare(0, rOuter * 0.66);
      drawSquare(Math.PI / 4, rOuter * 0.66);

      // Connecting diamond lattice to corners
      g.beginPath();
      g.moveTo(mid, 0); g.lineTo(size, mid); g.lineTo(mid, size); g.lineTo(0, mid); g.closePath();
      g.stroke();

      // Inner delicate octagon star
      g.beginPath();
      for(let i = 0; i < 8; i++){
        const a = (i * TAU) / 8;
        const x = mid + Math.cos(a) * rInner;
        const y = mid + Math.sin(a) * rInner;
        if(i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.stroke();

      // Corner accent nodes
      g.fillStyle = tint;
      [[0, 0], [size, 0], [0, size], [size, size], [mid, mid]].forEach(([x, y]) => {
        g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill();
      });
    }

    patternTileCache[key] = c;
    return c;
  }

  /* Pre-render glossy 3D marbled gemstone bead sprite */
  function getBeadSprite(themeKey){
    if(beadSpriteCache[themeKey]) return beadSpriteCache[themeKey];
    const th = GEM_THEMES[themeKey] || GEM_THEMES.emerald;
    const S = 160, cx = S / 2, cy = S / 2, r = 68;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');

    g.save();
    // Soft ambient drop shadow behind sphere
    g.shadowColor = 'rgba(0,0,0,0.62)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.fillStyle = th.beadDark;
    g.fill();
    g.restore();

    // Clip to sphere for internal mineral shading & marbling
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.clip();

    // Base 3D sphere shading (light from top-left)
    const base = g.createRadialGradient(cx - r * 0.34, cy - r * 0.36, r * 0.08, cx + r * 0.08, cy + r * 0.12, r * 1.18);
    base.addColorStop(0, th.beadLight);
    base.addColorStop(0.45, th.beadMid);
    base.addColorStop(0.84, th.beadDark);
    base.addColorStop(1, '#040606');
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);

    // Organic marbled mineral bands (like malachite / carnelian / pearl agate)
    g.save();
    g.globalAlpha = 0.24;
    g.strokeStyle = th.beadVein;
    g.lineCap = 'round';
    for(let i = 0; i < 4; i++){
      g.lineWidth = 7 - i * 1.1;
      g.beginPath();
      const oy = cy - 36 + i * 24;
      g.moveTo(cx - r - 10, oy + 14);
      g.bezierCurveTo(cx - 24, oy - 22, cx + 22, oy + 26, cx + r + 10, oy - 10);
      g.stroke();
    }
    // Darker mineral swirl
    g.globalAlpha = 0.26;
    g.strokeStyle = th.beadDark;
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(cx - r, cy + 20);
    g.bezierCurveTo(cx - 10, cy - 8, cx + 18, cy + 44, cx + r, cy + 8);
    g.stroke();
    g.restore();

    // Warm translucent subsurface glow along bottom-right edge
    const bounce = g.createRadialGradient(cx + r * 0.36, cy + r * 0.42, 2, cx + r * 0.34, cy + r * 0.38, r * 0.56);
    bounce.addColorStop(0, th.beadLight);
    bounce.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalAlpha = 0.36;
    g.fillStyle = bounce;
    g.fillRect(0, 0, S, S);
    g.restore();

    // Crisp specular glossy highlight (upper-left polished dome)
    g.save();
    g.translate(cx - r * 0.31, cy - r * 0.33);
    g.rotate(-0.55);
    const spec = g.createRadialGradient(0, 0, 1, 0, 0, r * 0.34);
    spec.addColorStop(0, th.beadSpec);
    spec.addColorStop(0.55, 'rgba(255,255,255,0.28)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = spec;
    g.beginPath();
    g.ellipse(0, 0, r * 0.34, r * 0.21, 0, 0, TAU);
    g.fill();
    g.restore();

    // Tiny secondary crisp glint pinpoint
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.arc(cx - r * 0.36, cy - r * 0.38, 4.5, 0, TAU);
    g.fill();

    // Subtle rim darkening for crisp separation
    const rim = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    rim.addColorStop(0, 'rgba(0,0,0,0)');
    rim.addColorStop(1, 'rgba(0,0,0,0.42)');
    g.fillStyle = rim;
    g.fillRect(0, 0, S, S);

    g.restore();
    beadSpriteCache[themeKey] = c;
    return c;
  }

  /* Draw ornate hanging Islamic Fanoos lantern */
  function drawLantern(g, x, cordLen, litAmount, sway, theme){
    g.save();
    // Hanging golden cord from top edge
    g.strokeStyle = litAmount > 0.1 ? 'rgba(232, 194, 108, 0.85)' : 'rgba(155, 122, 62, 0.55)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, cordLen);
    g.stroke();

    // Pivot gently at the attachment ring
    g.translate(x, cordLen);
    g.rotate(sway);

    // Outer ambient warm bloom when lit
    if(litAmount > 0.01){
      const bloom = g.createRadialGradient(0, 66, 8, 0, 66, 118);
      bloom.addColorStop(0, theme.lanternCore);
      bloom.addColorStop(0.32, theme.lanternGlow);
      bloom.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.globalAlpha = litAmount * 0.58;
      g.fillStyle = bloom;
      g.beginPath();
      g.arc(0, 66, 118, 0, TAU);
      g.fill();
      g.restore();
    }

    const metalCol = litAmount > 0.35 ? '#e4be6d' : '#7b5c2c';
    const metalDark = litAmount > 0.35 ? '#9e7830' : '#4a3619';

    // Top ring
    g.strokeStyle = metalCol;
    g.lineWidth = 2.6;
    g.beginPath(); g.arc(0, 6, 5.5, 0, TAU); g.stroke();

    // Dome cap
    g.fillStyle = metalDark;
    g.strokeStyle = metalCol;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-18, 30);
    g.quadraticCurveTo(-18, 13, 0, 10);
    g.quadraticCurveTo(18, 13, 18, 30);
    g.closePath();
    g.fill();
    g.stroke();

    // Upper collar
    g.fillStyle = metalCol;
    g.fillRect(-23, 30, 46, 5);

    // Tapered hexagonal glass lantern body
    g.beginPath();
    g.moveTo(-26, 35);
    g.lineTo(26, 35);
    g.lineTo(19, 98);
    g.lineTo(-19, 98);
    g.closePath();

    if(litAmount > 0.02){
      const glassGrad = g.createRadialGradient(0, 64, 4, 0, 66, 42);
      glassGrad.addColorStop(0, '#ffffff');
      glassGrad.addColorStop(0.38, theme.lanternCore);
      glassGrad.addColorStop(0.85, theme.lanternGlow);
      glassGrad.addColorStop(1, '#8c6222');
      g.fillStyle = glassGrad;
      g.globalAlpha = 0.25 + 0.75 * litAmount;
      g.fill();
      g.globalAlpha = 1;
    } else {
      g.fillStyle = 'rgba(20, 28, 26, 0.72)';
      g.fill();
    }

    // Metal outline & vertical glass lattice ribs
    g.strokeStyle = metalCol;
    g.lineWidth = 2.2;
    g.stroke();

    g.beginPath();
    g.moveTo(-9, 35); g.lineTo(-7, 98);
    g.moveTo(9, 35); g.lineTo(7, 98);
    // Pointed arch detail inside glass
    g.moveTo(-18, 52); g.quadraticCurveTo(0, 38, 18, 52);
    g.strokeStyle = litAmount > 0.35 ? 'rgba(130, 92, 28, 0.72)' : 'rgba(135, 102, 48, 0.52)';
    g.lineWidth = 1.6;
    g.stroke();

    // Base collar + pointed finial tip
    g.fillStyle = metalCol;
    g.fillRect(-21, 98, 42, 5);
    g.beginPath();
    g.moveTo(-15, 103);
    g.lineTo(15, 103);
    g.lineTo(0, 120);
    g.closePath();
    g.fillStyle = metalDark;
    g.fill();
    g.strokeStyle = metalCol;
    g.lineWidth = 1.6;
    g.stroke();

    g.restore();
  }

  /* Draw silky golden tassel at 6 o'clock on the Tasbih ring */
  function drawGoldenTassel(g, x, y, sway){
    g.save();
    g.translate(x, y);
    g.rotate(sway);

    // Ornate golden Imam bead seated on ring
    const imamGrad = g.createLinearGradient(-15, -16, 15, 16);
    imamGrad.addColorStop(0, '#fff2ba');
    imamGrad.addColorStop(0.45, '#d6a447');
    imamGrad.addColorStop(1, '#755117');
    g.fillStyle = imamGrad;
    g.beginPath();
    g.ellipse(0, 0, 14, 18, 0, 0, TAU);
    g.fill();

    // Small decorative rings
    g.fillStyle = '#f3d17b';
    g.fillRect(-10, 16, 20, 5);
    g.fillStyle = '#9c7124';
    g.fillRect(-13, 21, 26, 6);

    // Tassel bell cap
    const capGrad = g.createLinearGradient(-16, 27, 16, 52);
    capGrad.addColorStop(0, '#f8de93');
    capGrad.addColorStop(0.5, '#c69334');
    capGrad.addColorStop(1, '#6f4b14');
    g.fillStyle = capGrad;
    g.beginPath();
    g.moveTo(-11, 27);
    g.lineTo(11, 27);
    g.lineTo(17, 50);
    g.lineTo(-17, 50);
    g.closePath();
    g.fill();

    // Silky golden hanging tassel strands
    const strandCount = 21;
    const tasselLen = 152;
    for(let i = 0; i < strandCount; i++){
      const u = i / (strandCount - 1) - 0.5; // -0.5 to 0.5
      const topX = u * 26;
      const botX = u * 44;
      const lenVar = tasselLen - Math.abs(u) * 14 + ((i % 3) - 1) * 3;
      const sGrad = g.createLinearGradient(topX, 50, botX, 50 + lenVar);
      if(i % 2 === 0){
        sGrad.addColorStop(0, '#f4d582');
        sGrad.addColorStop(0.6, '#c7973c');
        sGrad.addColorStop(1, '#7c581c');
      } else {
        sGrad.addColorStop(0, '#d3a243');
        sGrad.addColorStop(0.6, '#9c7224');
        sGrad.addColorStop(1, '#583c10');
      }
      g.strokeStyle = sGrad;
      g.lineWidth = 2.5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(topX, 50);
      g.quadraticCurveTo(topX + u * 8, 50 + lenVar * 0.55, botX, 50 + lenVar);
      g.stroke();
    }

    // Wrapped gold thread knot band at neck of strands
    g.fillStyle = '#f6db8f';
    g.fillRect(-15, 48, 30, 6);
    g.fillStyle = '#8b621c';
    g.fillRect(-15, 54, 30, 3);

    g.restore();
  }

  /* Auto-fit single-line text horizontally */
  function drawFittedText(g, text, x, y, maxW, baseSize, fontSpec, color, shadow = false){
    if(!text) return;
    g.save();
    let sz = baseSize;
    g.font = fontSpec(sz);
    while(sz > 22 && g.measureText(text).width > maxW){
      sz -= 2;
      g.font = fontSpec(sz);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if(shadow){
      g.shadowColor = 'rgba(0,0,0,0.55)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 4;
    }
    g.fillStyle = color;
    g.fillText(text, x, y);
    g.restore();
  }

  /* Auto-wrap up to 2 clean lines for meaning text */
  function drawWrappedMeaning(g, text, x, y, maxW, size, color){
    if(!text) return;
    const isBn = /[\u0980-\u09FF]/.test(text);
    const fontStr = isBn
      ? `500 ${size}px 'Hind Siliguri', sans-serif`
      : `italic 400 ${size}px 'Amiri', 'Plus Jakarta Sans', Georgia, serif`;
    g.save();
    g.font = fontStr;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    if(g.measureText(text).width <= maxW){
      g.fillText(text, x, y);
      g.restore();
      return;
    }

    const words = text.split(/\s+/);
    let line1 = '', line2 = '';
    for(const w of words){
      const test = line1 ? line1 + ' ' + w : w;
      if(!line2 && g.measureText(test).width <= maxW){
        line1 = test;
      } else {
        line2 = line2 ? line2 + ' ' + w : w;
      }
    }
    if(line2){
      g.fillText(line1, x, y - size * 0.56);
      // Shrink line2 slightly if still wide
      let sz2 = size;
      while(sz2 > 22 && g.measureText(line2).width > maxW){
        sz2 -= 2;
        g.font = isBn
          ? `500 ${sz2}px 'Hind Siliguri', sans-serif`
          : `italic 400 ${sz2}px 'Amiri', 'Plus Jakarta Sans', Georgia, serif`;
      }
      g.fillText(line2, x, y + size * 0.62);
    } else {
      g.fillText(line1, x, y);
    }
    g.restore();
  }

  /* Render a single Dhikr section state onto a 1080x1920 2D context */
  function drawSectionToCtx(g, sec, localTime, globalTime, totalSections){
    const themeKey = sec.item.theme && GEM_THEMES[sec.item.theme] ? sec.item.theme : 'emerald';
    const th = GEM_THEMES[themeKey];
    const reps = sec.reps || 10;

    // 1. Background radial gradient tinted gently with gemstone theme
    const bg = g.createRadialGradient(RING_CX, RING_CY - 120, 40, RING_CX, RING_CY, 1280);
    bg.addColorStop(0, th.bgCenter);
    bg.addColorStop(0.62, '#070a09');
    bg.addColorStop(1, th.bgEdge);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // 2. Islamic geometric star-octagon lattice overlay
    if(TD.bgStyle !== 'velvet'){
      const tile = getGeometricPattern(th.patternTint);
      const pat = g.createPattern(tile, 'repeat');
      if(pat){
        g.save();
        g.fillStyle = pat;
        g.fillRect(0, 0, W, H);
        g.restore();
      }
    }

    // Optional soft floating ambient starlight specks for 'stars' mode
    if(TD.bgStyle === 'stars'){
      g.save();
      for(let i = 0; i < 24; i++){
        const sx = ((i * 197 + 83) % 980) + 50;
        const sy = ((i * 311 + 290) % 1420) + 220;
        const pulse = 0.14 + 0.16 * Math.sin(globalTime * 1.4 + i * 1.7);
        g.fillStyle = `rgba(255, 245, 214, ${pulse.toFixed(3)})`;
        g.beginPath();
        g.arc(sx, sy, 1.5 + (i % 3) * 0.8, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    // Soft vignette around frame edges
    const vig = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1180);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.62)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // Compute count, bead motion & lantern states from localTime
    const absTime = sec.start + localTime;
    let displayCount = 0;
    let prevCount = 0;
    let countFlipP = 1;
    let movingBeadIdx = -1;
    let movingBeadP = 0;
    const completedBeads = new Set();

    if(sec.beats && sec.beats.length){
      for(let i = 0; i < sec.beats.length; i++){
        const bt = sec.beats[i];
        if(absTime >= bt.flipAt){
          prevCount = i;
          displayCount = bt.count;
          countFlipP = clamp((absTime - bt.flipAt) / 0.24, 0, 1);
        }
        if(absTime >= bt.glideEnd){
          completedBeads.add(i);
        } else if(absTime >= bt.glideStart){
          movingBeadIdx = i;
          movingBeadP = clamp((absTime - bt.glideStart) / (bt.glideEnd - bt.glideStart), 0, 1);
        }
      }
    }

    // 3. Top Hanging Ramadan Lanterns (10 lanterns by default, lighting up 1-by-1!)
    if(TD.optLanterns){
      const lanternCount = reps <= 11 ? reps : 10;
      const padX = 76;
      const spanW = W - padX * 2;
      for(let i = 0; i < lanternCount; i++){
        const lx = lanternCount === 1 ? W / 2 : padX + (i / (lanternCount - 1)) * spanW;
        // Symmetrical alternating cord lengths just like reference video
        const cordLen = (i % 2 === 0) ? 168 : 96;
        const sway = Math.sin(globalTime * 1.15 + i * 0.85) * 0.022;

        // Determine smooth lit progress for lantern i
        let lit = 0;
        if(sec.beats && sec.beats.length){
          const targetBeatIdx = reps <= 11 ? i : Math.min(reps - 1, Math.floor(((i + 1) / lanternCount) * reps) - 1);
          const bt = sec.beats[targetBeatIdx];
          if(bt && absTime >= bt.flipAt){
            lit = easeOutCubic(clamp((absTime - bt.flipAt) / 0.36, 0, 1));
          }
        }
        drawLantern(g, lx, cordLen, lit, sway, th);
      }
    }

    // 4. Optional Progress Indicator Dots (disabled by default to keep top area clean)
    if(TD.optDots && totalSections > 1){
      const dotCount = totalSections;
      const dotGap = 24;
      const dotStartX = W / 2 - ((dotCount - 1) * dotGap) / 2;
      const dotY = 468;
      for(let i = 0; i < dotCount; i++){
        const active = i === sec.index;
        g.fillStyle = active ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.30)';
        g.beginPath();
        g.arc(dotStartX + i * dotGap, dotY, active ? 6.5 : 4.5, 0, TAU);
        g.fill();
      }
    }

    // 5. Arabic Calligraphy + Transliteration + Translation
    drawFittedText(
      g,
      sec.item.arabic || '',
      W / 2,
      572,
      940,
      96,
      sz => `700 ${sz}px 'Amiri', serif`,
      '#f7f4ec',
      true
    );

    drawFittedText(
      g,
      sec.item.transliteration || '',
      W / 2,
      674,
      940,
      40,
      sz => `500 ${sz}px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`,
      '#e5e9e7',
      false
    );

    drawWrappedMeaning(
      g,
      sec.item.meaning || '',
      W / 2,
      738,
      910,
      32,
      '#9da7a2'
    );

    // 6. Completion Pulse Ripple Rings (when final count lands!)
    if(sec.chimeAt && absTime >= sec.chimeAt){
      const rp = clamp((absTime - sec.chimeAt) / 1.15, 0, 1);
      if(rp < 1){
        [0, 0.16].forEach(delay => {
          const p = clamp((rp - delay) / (1 - delay), 0, 1);
          if(p > 0 && p < 1){
            g.save();
            g.strokeStyle = th.ripple;
            g.globalAlpha = (1 - p) * 0.48;
            g.lineWidth = 3.2 * (1 - p * 0.5);
            g.beginPath();
            g.arc(RING_CX, RING_CY, RING_R + easeOutCubic(p) * 96, 0, TAU);
            g.stroke();
            g.restore();
          }
        });
      }
    }

    // 7. Metallic Golden Tasbih Ring
    g.save();
    const ringGrad = g.createLinearGradient(RING_CX - RING_R, RING_CY - RING_R, RING_CX + RING_R, RING_CY + RING_R);
    ringGrad.addColorStop(0, '#f3d88c');
    ringGrad.addColorStop(0.32, '#c89a42');
    ringGrad.addColorStop(0.65, '#f6de99');
    ringGrad.addColorStop(1, '#8c6724');
    g.strokeStyle = ringGrad;
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(RING_CX, RING_CY, RING_R, 0, TAU);
    g.stroke();
    g.restore();

    // 8. 3D Marbled Gemstone Beads (Right arc -> counter-clockwise across top -> Left arc)
    // For reps <= 15 we render all reps beads; for 33 we render a rich 11-bead visual cycle so every bead stays bold & 3D!
    const visualN = reps <= 15 ? reps : 11;
    const beadR = visualN <= 8 ? 43 : (visualN <= 10 ? 39 : (visualN <= 11 ? 36 : 27));
    const stepA = (beadR * 2.08) / RING_R;

    // Right arc starts near bottom-right (just right of tassel) and stacks UPWARD toward top-right:
    // Bead 0 is at TOP of right stack; Bead (visualN-1) is at BOTTOM-RIGHT near tassel.
    const bottomGap = 0.24; // clean clearance next to the 6 o'clock golden tassel
    const rightBottomA = Math.PI / 2 - bottomGap;
    const leftBottomA = Math.PI / 2 + bottomGap;

    const rightSlotAngle = idx => rightBottomA - (visualN - 1 - idx) * stepA;
    // Left arc builds from bottom-left (near tassel) UPWARD: bead 0 lands at bottom-left!
    const leftSlotAngle = idx => leftBottomA + idx * stepA;

    // Map cycle index for 33-count mode cleanly
    const cycleSize = visualN;
    const currentCycle = reps <= 15 ? 0 : Math.floor(Math.min(reps - 1, Math.max(0, movingBeadIdx >= 0 ? movingBeadIdx : completedBeads.size)) / cycleSize);
    const sprite = getBeadSprite(themeKey);

    for(let vi = 0; vi < visualN; vi++){
      const realIdx = currentCycle * cycleSize + vi;
      let angle;
      let isGliding = false;
      let glideProgress = 0;

      if(realIdx === movingBeadIdx){
        isGliding = true;
        glideProgress = easeInOutCubic(movingBeadP);
        // Glide COUNTER-CLOCKWISE across the top (-PI/2) from rightSlotAngle to leftSlotAngle - 2*PI!
        const a0 = rightSlotAngle(vi);
        const a1 = leftSlotAngle(vi) - TAU; // going negative = counter-clockwise across top!
        angle = lerp(a0, a1, glideProgress);
      } else if(completedBeads.has(realIdx)){
        angle = leftSlotAngle(vi);
      } else {
        angle = rightSlotAngle(vi);
      }

      // Subtle golden sparkle trail behind gliding bead
      if(isGliding && glideProgress > 0.05 && glideProgress < 0.96){
        g.save();
        const trailLen = 0.28;
        g.strokeStyle = 'rgba(255, 236, 173, 0.72)';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(RING_CX, RING_CY, RING_R, angle, angle + trailLen, false);
        g.stroke();
        g.restore();
      }

      const bx = RING_CX + Math.cos(angle) * RING_R;
      const by = RING_CY + Math.sin(angle) * RING_R;
      const scale = isGliding ? 1 + Math.sin(glideProgress * Math.PI) * 0.075 : 1;
      const drawSize = beadR * 2.34 * scale; // matches sprite padding (160/68 ≈ 2.35)
      g.drawImage(sprite, bx - drawSize / 2, by - drawSize / 2, drawSize, drawSize);
    }

    // 9. Bottom Golden Silk Tassel (6 o'clock)
    const tasselSway = Math.sin(globalTime * 1.45) * 0.016;
    drawGoldenTassel(g, RING_CX, RING_CY + RING_R, tasselSway);

    // 10. Center Counter Numeral ("0" / "of 10")
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const numY = RING_CY - 22;

    if(countFlipP < 1 && prevCount !== displayCount){
      // Smooth vertical cross-fade between previous & new count
      const p = easeOutCubic(countFlipP);
      g.save();
      g.globalAlpha = 1 - p;
      g.font = `300 198px 'Plus Jakarta Sans', sans-serif`;
      g.fillStyle = '#ffffff';
      g.fillText(String(prevCount), RING_CX, numY - p * 26);
      g.restore();

      g.save();
      g.globalAlpha = p;
      const sc = 0.92 + 0.08 * p;
      g.translate(RING_CX, numY + (1 - p) * 26);
      g.scale(sc, sc);
      g.font = `300 198px 'Plus Jakarta Sans', sans-serif`;
      g.fillStyle = '#ffffff';
      g.fillText(String(displayCount), 0, 0);
      g.restore();
    } else {
      g.font = `300 198px 'Plus Jakarta Sans', sans-serif`;
      g.fillStyle = '#ffffff';
      g.fillText(String(displayCount), RING_CX, numY);
    }

    // Subtitle "of 10"
    g.font = `400 42px 'Plus Jakarta Sans', sans-serif`;
    g.fillStyle = '#adb6b1';
    g.fillText(`of ${reps}`, RING_CX, RING_CY + 114);
    g.restore();

    // 11. Bottom Channel / Brand Signature + Delicate Hairline Rule
    const brandText = (TD.brand || '').trim();
    if(brandText){
      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `500 36px 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif`;
      g.fillStyle = 'rgba(232, 236, 232, 0.82)';
      // Subtle elegant letter spacing by canvas letterSpacing if supported
      if('letterSpacing' in g) g.letterSpacing = '4px';
      g.fillText(brandText, W / 2, 1732);
      if('letterSpacing' in g) g.letterSpacing = '0px';

      const lineGrad = g.createLinearGradient(W / 2 - 220, 1768, W / 2 + 220, 1768);
      lineGrad.addColorStop(0, 'rgba(218, 198, 146, 0)');
      lineGrad.addColorStop(0.25, 'rgba(218, 198, 146, 0.42)');
      lineGrad.addColorStop(0.5, 'rgba(244, 224, 170, 0.65)');
      lineGrad.addColorStop(0.75, 'rgba(218, 198, 146, 0.42)');
      lineGrad.addColorStop(1, 'rgba(218, 198, 146, 0)');
      g.strokeStyle = lineGrad;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(W / 2 - 220, 1768);
      g.lineTo(W / 2 + 220, 1768);
      g.stroke();
      g.restore();
    }
  }

  /* Master frame renderer (handles smooth cross-fade between Dhikrs & idle preview) */
  function renderTasbihFrame(t){
    if(!ctx) return;

    if(!TD.timeline || !TD.timeline.sections.length){
      // Render live idle preview of the first Dhikr item with gentle sway!
      const now = performance.now() / 1000;
      const firstItem = TD.items[0] || PRESET_PACKS[0].items[0];
      const previewSec = {
        index: 0,
        item: firstItem,
        reps: TD.reps,
        start: 0,
        end: 10,
        chimeAt: 999,
        beats: []
      };
      drawSectionToCtx(ctx, previewSec, 0, now, Math.max(1, TD.items.length));
      return;
    }

    const sections = TD.timeline.sections;
    const clampedT = clamp(t, 0, TD.dur);
    let secIdx = sections.findIndex(s => clampedT >= s.start && clampedT < s.end);
    if(secIdx < 0) secIdx = sections.length - 1;
    const sec = sections[secIdx];
    const localT = clampedT - sec.start;

    // Cross-fade smoothly into next Dhikr during final 0.55s of a section
    const fadeDur = 0.55;
    const timeToEnd = sec.end - clampedT;
    if(secIdx < sections.length - 1 && timeToEnd < fadeDur){
      const p = easeInOutCubic(1 - timeToEnd / fadeDur);
      drawSectionToCtx(ctx, sec, localT, clampedT, sections.length);

      if(!transitionCanvas){
        transitionCanvas = document.createElement('canvas');
        transitionCanvas.width = W; transitionCanvas.height = H;
        transitionCtx = transitionCanvas.getContext('2d');
      }
      const nextSec = sections[secIdx + 1];
      drawSectionToCtx(transitionCtx, nextSec, 0, clampedT, sections.length);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.drawImage(transitionCanvas, 0, 0);
      ctx.restore();
      return;
    }

    drawSectionToCtx(ctx, sec, localT, clampedT, sections.length);
  }

  function renderPreviewNow(){
    if(TD.timeline && TD.timeline.sections && TD.timeline.sections.length){
      const validItems = TD.items.filter(it => (it.arabic || '').trim().length > 0);
      TD.timeline.sections.forEach((sec, idx) => {
        const live = validItems[idx];
        if(live){
          sec.item.transliteration = live.transliteration;
          sec.item.meaning = live.meaning;
          sec.item.theme = live.theme;
          sec.theme = GEM_THEMES[live.theme] || GEM_THEMES.emerald;
        }
      });
    }
    renderTasbihFrame(TD.timeline ? curTime() : 0);
  }

  /* ===================================================================
     10. PLAYBACK & MP4/WEBM EXPORT
  =================================================================== */
  function curTime(){
    return TD.playing ? Math.max(0, TD.ac.currentTime - TD.playStart + TD.playOffset) : Math.max(0, TD.playOffset);
  }

  function updateTime(t){
    const safeT = Math.max(0, Math.min(TD.dur || 0, Number(t) || 0));
    if($('tdTimeLbl')) $('tdTimeLbl').textContent = B.fmt(safeT) + ' / ' + B.fmt(TD.dur);
    if($('tdSeek') && TD.dur > 0) $('tdSeek').value = Math.round(clamp(safeT / TD.dur) * 1000);
  }

  async function startPlay(){
    if(!TD.timeline || !TD.audioBuf) return;
    if(!TD.ac) TD.ac = new (window.AudioContext || window.webkitAudioContext)();
    try{ await TD.ac.resume(); }catch(_){}
    if(TD.playOffset >= TD.dur - 0.05) TD.playOffset = 0;
    TD.src = TD.ac.createBufferSource();
    TD.src.buffer = TD.audioBuf;
    TD.src.connect(TD.ac.destination);
    TD.playStart = TD.ac.currentTime + 0.05;
    TD.src.start(TD.playStart, TD.playOffset);
    TD.playing = true;
    if($('btnTdPlay')) $('btnTdPlay').textContent = '❚❚ থামাও';

    const loop = () => {
      if(!TD.playing) return;
      const t = curTime();
      renderTasbihFrame(Math.max(0, t));
      updateTime(t);
      if(t >= TD.dur){
        stopPlay();
        TD.playOffset = 0;
        renderTasbihFrame(0);
        updateTime(0);
        return;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  function stopPlay(){
    if(!TD.playing) return;
    TD.playOffset = Math.min(TD.dur, curTime());
    try{ TD.src.stop(); }catch(_){}
    TD.playing = false;
    if($('btnTdPlay')) $('btnTdPlay').textContent = '▶ চালাও';
  }

  async function exportTasbihVideo(){
    if(!TD.timeline || !TD.audioBuf) return;
    stopPlay();

    const btn = $('btnTdExport');
    const playBtn = $('btnTdPlay');
    const bar = $('tdExportBar');
    const info = $('tdExportInfo');
    if(btn) btn.disabled = true;
    if(playBtn) playBtn.disabled = true;
    if(bar){ bar.style.display = 'block'; if(bar.firstElementChild) bar.firstElementChild.style.width = '0%'; }
    if(info) info.textContent = 'সম্পূর্ণ MP4 ভিডিও তৈরি হচ্ছে... অনুগ্রহ করে অপেক্ষা করুন।';

    try{
      if(typeof B.exportVideoMp4 !== 'function'){
        throw new Error('ভিডিও এক্সপোর্ট ইঞ্জিন লোড হয়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।');
      }
      const res = await B.exportVideoMp4({
        canvas,
        audioBuf: TD.audioBuf,
        dur: TD.dur,
        fps: FPS,
        renderFrameFn: t => renderTasbihFrame(Math.max(0, t)),
        onProgress: pct => {
          if(bar && bar.firstElementChild) bar.firstElementChild.style.width = pct + '%';
          if(btn) btn.textContent = 'এক্সপোর্ট হচ্ছে... ' + pct + '%';
        }
      });

      const safeName = (TD.meta.title || 'tasbih_dhikr_reel').replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '_') + '.' + res.ext;
      if(typeof B.triggerDownload === 'function'){
        B.triggerDownload(res.blob, safeName);
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(res.blob);
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      const mb = (res.blob.size / (1024 * 1024)).toFixed(1);
      if(info){
        info.textContent = res.codec === 'avc1'
          ? `✓ সম্পূর্ণ MP4 (H.264 · ${mb} MB) ডাউনলোড হয়েছে। সরাসরি ফেসবুক, ইনস্টাগ্রাম, টিকটক ও ইউটিউবে আপলোড করা যাবে।`
          : res.ext === 'mp4'
            ? `✓ MP4 (${mb} MB) ডাউনলোড হয়েছে।`
            : `✓ WebM (${mb} MB) ডাউনলোড হয়েছে (এই ব্রাউজারে H.264 MP4 এনকোডার নেই)। MP4-এর জন্য Chrome বা Edge ব্যবহার করুন।`;
      }
    }catch(err){
      if(info) info.textContent = '✕ এক্সপোর্ট ব্যর্থ: ' + (err?.message || 'আবার চেষ্টা করুন।');
    }finally{
      if(btn){ btn.disabled = false; btn.textContent = '⬇ এক্সপোর্ট ও ডাউনলোড'; }
      if(playBtn) playBtn.disabled = false;
      renderTasbihFrame(0);
    }
  }

  /* ===================================================================
     11. EVENT WIRING & INITIALIZATION
  =================================================================== */
  function startIdleLoop(){
    if(TD.idleRaf) return;
    const tick = () => {
      if(B.isActiveStudio('tasbih') && !TD.timeline){
        renderTasbihFrame(0);
      }
      TD.idleRaf = requestAnimationFrame(tick);
    };
    TD.idleRaf = requestAnimationFrame(tick);
  }

  function wireEvents(){
    // Translation language switch (English / Bangla)
    const seg = $('tdTransLangSeg');
    if(seg){
      seg.querySelectorAll('button').forEach(btn => {
        btn.classList.toggle('on', btn.dataset.tlang === TD.transLang);
        btn.onclick = () => {
          TD.transLang = btn.dataset.tlang || 'en';
          B.lsSet('rms_td_tlang', TD.transLang);
          seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tlang === TD.transLang));
          // Swap cached en/bn meanings on current items cleanly if available
          TD.items.forEach(it => {
            if(TD.transLang === 'bn' && it.bn) it.meaning = it.bn;
            else if(TD.transLang === 'en' && it.en) it.meaning = it.en;
          });
          renderDhikrList();
          renderPreviewNow();
        };
      });
    }

    if($('tdReps')){
      $('tdReps').onchange = e => {
        TD.reps = parseInt(e.target.value, 10) || 10;
        invalidateBuiltReel();
        updateSummary();
        renderPreviewNow();
      };
    }

    if($('tdDhikrCount')){
      $('tdDhikrCount').onchange = () => {
        const want = parseInt($('tdDhikrCount').value, 10) || 3;
        if(TD.items.length > want){
          TD.items = TD.items.slice(0, want);
          invalidateBuiltReel();
          renderDhikrList();
          renderPreviewNow();
        } else if(TD.items.length < want){
          const pack = PRESET_PACKS[(TD.presetIdx + 1) % PRESET_PACKS.length];
          while(TD.items.length < want){
            const srcItem = pack.items[TD.items.length % pack.items.length];
            TD.items.push({
              arabic: srcItem.arabic,
              transliteration: srcItem.transliteration,
              en: srcItem.en,
              bn: srcItem.bn,
              meaning: TD.transLang === 'bn' ? srcItem.bn : srcItem.en,
              theme: GEM_KEYS[TD.items.length % GEM_KEYS.length]
            });
          }
          invalidateBuiltReel();
          renderDhikrList();
          renderPreviewNow();
        }
      };
    }

    if($('btnTdGenPack')) $('btnTdGenPack').onclick = generateAiDhikrPack;
    if($('btnTdPreset')) $('btnTdPreset').onclick = () => loadPresetPack(TD.presetIdx + 1);
    if($('btnTdAddItem')){
      $('btnTdAddItem').onclick = () => {
        if(TD.items.length >= 6){ alert('সর্বোচ্চ ৬টি জিকির যোগ করা যাবে।'); return; }
        const used = new Set(TD.items.map(i => i.theme));
        const nextTheme = GEM_KEYS.find(k => !used.has(k)) || GEM_KEYS[TD.items.length % GEM_KEYS.length];
        TD.items.push({
          arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
          transliteration: 'SubhanAllahi wa bihamdihi',
          en: 'Glory be to Allah and praise Him',
          bn: 'আল্লাহর পবিত্রতা ও প্রশংসা বর্ণনা করছি',
          meaning: TD.transLang === 'bn' ? 'আল্লাহর পবিত্রতা ও প্রশংসা বর্ণনা করছি' : 'Glory be to Allah and praise Him',
          theme: nextTheme
        });
        invalidateBuiltReel();
        renderDhikrList();
        renderPreviewNow();
      };
    }

    if($('tdVoice')) $('tdVoice').onchange = e => { TD.voice = e.target.value || 'Charon'; };
    if($('tdPace')) $('tdPace').onchange = e => {
      TD.pace = parseFloat(e.target.value) || 2.45;
      if(TD.timeline) invalidateBuiltReel();
    };

    if($('tdBrand')){
      $('tdBrand').value = TD.brand;
      $('tdBrand').oninput = e => {
        TD.brand = e.target.value;
        B.lsSet('rms_td_brand', TD.brand);
        renderPreviewNow();
      };
    }
    if($('tdBgStyle')){
      $('tdBgStyle').onchange = e => {
        TD.bgStyle = e.target.value || 'lattice';
        renderPreviewNow();
      };
    }
    if($('tdOptLanterns')){
      $('tdOptLanterns').onchange = e => { TD.optLanterns = e.target.checked; renderPreviewNow(); };
    }
    if($('tdOptDots')){
      $('tdOptDots').onchange = e => { TD.optDots = e.target.checked; renderPreviewNow(); };
    }
    if($('tdOptClick')) $('tdOptClick').onchange = e => { TD.optClick = e.target.checked; if(TD.timeline) invalidateBuiltReel(); };
    if($('tdOptChime')) $('tdOptChime').onchange = e => { TD.optChime = e.target.checked; if(TD.timeline) invalidateBuiltReel(); };
    if($('tdOptAmbient')) $('tdOptAmbient').onchange = e => { TD.optAmbient = e.target.checked; if(TD.timeline) invalidateBuiltReel(); };

    if($('btnTdBuildVoice')) $('btnTdBuildVoice').onclick = () => buildTasbihReel(true);
    if($('btnTdBuildSilent')) $('btnTdBuildSilent').onclick = () => buildTasbihReel(false);
    if($('btnTdCopySeo')) $('btnTdCopySeo').onclick = e => B.copyText($('tdSeoBox').textContent, e.target);

    if($('btnTdPlay')) $('btnTdPlay').onclick = () => TD.playing ? stopPlay() : startPlay();
    if($('tdSeek')){
      $('tdSeek').oninput = e => {
        if(!TD.timeline) return;
        const t = (e.target.value / 1000) * TD.dur;
        const was = TD.playing;
        stopPlay();
        TD.playOffset = t;
        renderTasbihFrame(t);
        updateTime(t);
        if(was) startPlay();
      };
    }
    if($('btnTdExport')) $('btnTdExport').onclick = exportTasbihVideo;
  }

  /* Expose lifecycle hooks for the studio switcher & shared API bar */
  window.TD_STUDIO = {
    onApiStateChange: updateButtons,
    onActivate: () => {
      updateButtons();
      renderPreviewNow();
    },
    stopPlay
  };

  /* Boot */
  wireEvents();
  loadPresetPack(0);
  startIdleLoop();
})();
