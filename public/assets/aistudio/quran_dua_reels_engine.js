/* =====================================================================
   DUA, AYAH & SURAH REELS STUDIO ENGINE (1080x1920 · 30fps · Minimal Black)
   Plug-in module for Reels Maker Studio (reads shared API bridge from window.RMS_BRIDGE)
   Strict Video Language Rule: Arabic + English Transliteration + English Meaning ONLY.
   Zero Bengali characters are ever rendered on the video canvas.
===================================================================== */
(function(){
  'use strict';

  const B = window.RMS_BRIDGE;
  if(!B) return;

  const $ = id => document.getElementById(id);
  const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
  const RECENT_QD_LS = 'rms_qd_recent_v1';

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  /* Remove any Bengali unicode characters from video-facing text */
  function stripBengali(str){
    return String(str || '').replace(/[\u0980-\u09FF]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ===================================================================
     1. MINIMAL BLACK HIGHLIGHT ACCENTS (Clean Spiritual Themes)
  =================================================================== */
  const ACCENTS = {
    gold: {
      name: 'Warm Gold',
      activeWord: '#f5c563',
      activeGlow: 'rgba(245, 197, 99, 0.45)',
      passedWord: '#ffffff',
      upcomingWord: 'rgba(255, 255, 255, 0.46)',
      translitActive: '#f5c563',
      ambientHalo: 'rgba(245, 197, 99, 0.065)',
      beadLit: '#f5c563',
      beadDim: 'rgba(255, 255, 255, 0.16)',
      emblem: '#c8a96e'
    },
    emerald: {
      name: 'Soft Emerald',
      activeWord: '#4ade80',
      activeGlow: 'rgba(74, 222, 128, 0.42)',
      passedWord: '#ffffff',
      upcomingWord: 'rgba(255, 255, 255, 0.46)',
      translitActive: '#6ee7b7',
      ambientHalo: 'rgba(52, 211, 153, 0.06)',
      beadLit: '#4ade80',
      beadDim: 'rgba(255, 255, 255, 0.16)',
      emblem: '#5ec99a'
    },
    ivory: {
      name: 'Pure Ivory Glow',
      activeWord: '#ffffff',
      activeGlow: 'rgba(255, 255, 255, 0.55)',
      passedWord: 'rgba(245, 245, 247, 0.88)',
      upcomingWord: 'rgba(255, 255, 255, 0.34)',
      translitActive: '#ffffff',
      ambientHalo: 'rgba(255, 255, 255, 0.045)',
      beadLit: '#ffffff',
      beadDim: 'rgba(255, 255, 255, 0.15)',
      emblem: '#d4cfc4'
    },
    sky: {
      name: 'Moonlight Blue',
      activeWord: '#7dd3fc',
      activeGlow: 'rgba(125, 211, 252, 0.42)',
      passedWord: '#ffffff',
      upcomingWord: 'rgba(255, 255, 255, 0.46)',
      translitActive: '#93c5fd',
      ambientHalo: 'rgba(125, 211, 252, 0.06)',
      beadLit: '#7dd3fc',
      beadDim: 'rgba(255, 255, 255, 0.16)',
      emblem: '#9cc8e2'
    }
  };

  /* ===================================================================
     2. CURATED PRESET PACKS (Separate Pools for Short Dua & Ayah/Surah)
  =================================================================== */
  const SHORT_DUA_PRESETS = [
    {
      title: 'Istighfar & Tawakkul',
      caption: 'Pause for a moment of remembrance. Recite with presence of heart and share for Sadaqah Jariyah.',
      hashtags: '#dua #istighfar #dhikr #islamicreels #remembrance #tawakkul #allah',
      items: [
        {
          arabic: 'أَسْتَغْفِرُ اللَّهَ',
          transliteration: 'Astaghfirullah',
          meaning: 'I seek forgiveness from Allah.',
          ref: ''
        },
        {
          arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
          transliteration: "HasbunAllahu wa ni'mal-wakeel",
          meaning: 'Allah is sufficient for us, and He is the best Disposer of affairs.',
          ref: ''
        }
      ]
    },
    {
      title: 'Relief & Mercy Dua',
      caption: 'When your heart feels heavy, whisper these blessed words of relief and trust.',
      hashtags: '#dua #dhikr #allah #peace #islamicreminder #muslim',
      items: [
        {
          arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
          transliteration: 'Ya Hayyu Ya Qayyum bi-rahmatika astaghith',
          meaning: 'O Ever-Living, O Sustainer, in Your mercy I seek relief.',
          ref: ''
        },
        {
          arabic: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
          transliteration: 'La ilaha illa Anta subhanaka inni kuntu minaz-zalimin',
          meaning: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
          ref: 'Surah Al-Anbiya 21:87'
        }
      ]
    },
    {
      title: 'Prophetic Peace & Sustenance',
      caption: 'A short daily Dua for sustenance, goodness, and divine care.',
      hashtags: '#rizq #dua #barakah #dhikr #islamicvideo #sunnah',
      items: [
        {
          arabic: 'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
          transliteration: 'Rabbi inni lima anzalta ilayya min khayrin faqir',
          meaning: 'My Lord, indeed I am in need of whatever good You send down to me.',
          ref: 'Surah Al-Qasas 28:24'
        },
        {
          arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا',
          transliteration: "Allahumma inni as'aluka 'ilman nafi'an wa rizqan tayyiban",
          meaning: 'O Allah, I ask You for beneficial knowledge and pure sustenance.',
          ref: ''
        }
      ]
    },
    {
      title: 'Praise & Gratitude',
      caption: 'Light on the tongue, heavy on the scale of good deeds.',
      hashtags: '#subhanallah #alhamdulillah #dhikr #islamicreels #tasbih',
      items: [
        {
          arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ',
          transliteration: "SubhanAllahi wa bihamdihi, SubhanAllahil-'Azim",
          meaning: 'Glory be to Allah and praise Him; Glory be to Allah the Supreme.',
          ref: ''
        },
        {
          arabic: 'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
          transliteration: "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatik",
          meaning: 'O Allah, help me to remember You, thank You, and worship You well.',
          ref: ''
        }
      ]
    }
  ];

  const AYAH_SURAH_PRESETS = [
    {
      title: 'Surah Al-Ikhlas (112)',
      caption: 'Recite Surah Al-Ikhlas and reflect on the pure oneness of Allah. Save and share for ongoing reward.',
      hashtags: '#quran #surahikhlas #quranrecitation #islamicreels #allah #tilawah',
      items: [
        {
          arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
          transliteration: 'Qul HuwAllahu Ahad',
          meaning: 'Say, He is Allah, the One.',
          ref: 'Al-Ikhlas 112:1'
        },
        {
          arabic: 'اللَّهُ الصَّمَدُ',
          transliteration: 'Allahus-Samad',
          meaning: 'Allah, the Eternal Refuge.',
          ref: 'Al-Ikhlas 112:2'
        },
        {
          arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
          transliteration: 'Lam yalid wa lam yulad',
          meaning: 'He neither begets nor is born.',
          ref: 'Al-Ikhlas 112:3'
        },
        {
          arabic: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
          transliteration: 'Wa lam yakun lahu kufuwan ahad',
          meaning: 'Nor is there to Him any equivalent.',
          ref: 'Al-Ikhlas 112:4'
        }
      ]
    },
    {
      title: 'Surah Al-Asr (103)',
      caption: 'By time, indeed mankind is in loss — except those who believe, do good, and counsel truth and patience.',
      hashtags: '#surahalasr #quran #quranverses #islamicreminder #tilawah',
      items: [
        {
          arabic: 'وَالْعَصْرِ',
          transliteration: "Wal-'Asr",
          meaning: 'By time,',
          ref: 'Al-Asr 103:1'
        },
        {
          arabic: 'إِنَّ الْإِنْسَانَ لَفِي خُسْرٍ',
          transliteration: 'Innal-insana lafi khusr',
          meaning: 'Indeed, mankind is in loss,',
          ref: 'Al-Asr 103:2'
        },
        {
          arabic: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ',
          transliteration: "Illalladhina amanu wa 'amilus-salihat",
          meaning: 'Except for those who have believed and done righteous deeds,',
          ref: 'Al-Asr 103:3a'
        },
        {
          arabic: 'وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
          transliteration: 'Wa tawasaw bil-haqqi wa tawasaw bis-sabr',
          meaning: 'And advised each other to truth and advised each other to patience.',
          ref: 'Al-Asr 103:3b'
        }
      ]
    },
    {
      title: 'Surah Al-Kawthar (108)',
      caption: 'Verily, with every hardship comes ease. Reflect upon Surah Al-Kawthar.',
      hashtags: '#surahalkawthar #quran #islamicreels #islam #recitation',
      items: [
        {
          arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
          transliteration: "Inna a'taynakal-Kawthar",
          meaning: 'Indeed, We have granted you Al-Kawthar.',
          ref: 'Al-Kawthar 108:1'
        },
        {
          arabic: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
          transliteration: 'Fasalli li-Rabbika wanhar',
          meaning: 'So pray to your Lord and sacrifice to Him alone.',
          ref: 'Al-Kawthar 108:2'
        },
        {
          arabic: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ',
          transliteration: 'Inna shani-aka huwal-abtar',
          meaning: 'Indeed, your enemy is the one cut off.',
          ref: 'Al-Kawthar 108:3'
        }
      ]
    },
    {
      title: 'Surah Ash-Sharh — Hope & Ease',
      caption: 'A timeless reminder from the Quran when life feels overwhelming.',
      hashtags: '#quran #ease #patience #islamicreminder #allah #ayah',
      items: [
        {
          arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
          transliteration: "Fa-inna ma'al-'usri yusra",
          meaning: 'For indeed, with hardship will be ease.',
          ref: 'Ash-Sharh 94:5'
        },
        {
          arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
          transliteration: "Inna ma'al-'usri yusra",
          meaning: 'Indeed, with hardship will be ease.',
          ref: 'Ash-Sharh 94:6'
        },
        {
          arabic: 'فَإِذَا فَرَغْتَ فَانْصَبْ',
          transliteration: 'Fa-idha faraghta fansab',
          meaning: 'So when you have finished your duties, then stand up for worship.',
          ref: 'Ash-Sharh 94:7'
        },
        {
          arabic: 'وَإِلَىٰ رَبِّكَ فَارْغَبْ',
          transliteration: 'Wa ila Rabbika farghab',
          meaning: 'And to your Lord direct your longing.',
          ref: 'Ash-Sharh 94:8'
        }
      ]
    },
    {
      title: 'Dua of Guidance & Mercy (Al-Baqarah 2:286)',
      caption: 'Allah does not burden a soul beyond that it can bear.',
      hashtags: '#baqarah286 #quran #dua #mercy #islamicreels #ramadan',
      items: [
        {
          arabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
          transliteration: "La yukallifullahu nafsan illa wus'aha",
          meaning: 'Allah does not charge a soul except with that within its capacity.',
          ref: 'Al-Baqarah 2:286a'
        },
        {
          arabic: 'رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا',
          transliteration: "Rabbana la tu'akhidhna in nasina aw akhta'na",
          meaning: 'Our Lord, do not impose blame upon us if we have forgotten or erred.',
          ref: 'Al-Baqarah 2:286b'
        },
        {
          arabic: 'رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ',
          transliteration: 'Rabbana wa la tuhammilna ma la taqata lana bih',
          meaning: 'Our Lord, and burden us not with that which we have no ability to bear.',
          ref: 'Al-Baqarah 2:286c'
        },
        {
          arabic: 'وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا',
          transliteration: "Wa'fu 'anna waghfir lana warhamna",
          meaning: 'And pardon us, and forgive us, and have mercy upon us.',
          ref: 'Al-Baqarah 2:286d'
        }
      ]
    }
  ];

  /* ===================================================================
     3. STUDIO STATE
  =================================================================== */
  const QD = {
    mode: B.lsGet('rms_qd_mode') || 'short_dua', // 'short_dua' | 'ayah_surah'
    shortPresetIdx: 0,
    ayahPresetIdx: 0,
    items: [],
    reps: (() => {
      const saved = parseInt(B.lsGet('rms_qd_reps') || '33', 10);
      return Number.isFinite(saved) && saved >= 0 ? saved : 33;
    })(),
    accent: B.lsGet('rms_qd_accent') || 'gold',
    targetDuration: B.lsGet('rms_qd_duration') || 'auto',
    bgStyle: B.lsGet('rms_qd_bgstyle') || 'black',
    voice: 'Charon',
    pauseBetween: 0.42,
    showRef: true,
    showBrand: B.lsGet('rms_qd_show_brand') !== '0',
    showDefaultEmblem: B.lsGet('rms_qd_show_emblem') !== '0',
    brandName: B.lsGet('rms_qd_brand') || 'Sada al Dhikr',
    brandSub: B.lsGet('rms_qd_brand_sub') ?? 'Echoes of Remembrance',
    logoDataUrl: B.lsGet('rms_qd_logo') || '',
    logoImg: null,
    optClick: B.lsGet('rms_qd_click') !== '0',
    optChime: B.lsGet('rms_qd_chime') !== '0',
    optReverb: B.lsGet('rms_qd_reverb') !== '0',
    meta: { title: 'Quran_Dua_Reel', caption: '', hashtags: '' },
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

  const canvas = $('qdStage');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let transitionCanvas = null;
  let transitionCtx = null;

  /* Load cached logo image if present */
  function loadLogoImageFromUrl(url){
    if(!url){ QD.logoImg = null; updateLogoPreviewUI(); renderPreviewNow(); return; }
    const img = new Image();
    img.onload = () => {
      QD.logoImg = img;
      updateLogoPreviewUI();
      renderPreviewNow();
    };
    img.onerror = () => {
      QD.logoImg = null;
      QD.logoDataUrl = '';
      B.lsSet('rms_qd_logo', '');
      updateLogoPreviewUI();
      renderPreviewNow();
    };
    img.src = url;
  }

  /* ===================================================================
     4. UI HELPERS & EDITOR LIST
  =================================================================== */
  function setStatus(msg, cls = ''){
    const el = $('qdStatus');
    if(!el) return;
    if(!msg){ el.style.display = 'none'; el.textContent = ''; el.className = 'td-status'; return; }
    el.style.display = 'block';
    el.textContent = msg;
    el.className = 'td-status' + (cls ? ' ' + cls : '');
  }

  function effectiveReps(){
    // Strict rule: Ayah / Short Surah mode NEVER uses Tasbih counter
    return QD.mode === 'short_dua' ? Math.max(0, QD.reps | 0) : 1;
  }

  function updateSummary(){
    const el = $('qdListSummary');
    if(!el) return;
    const n = QD.items.length;
    if(QD.mode === 'ayah_surah'){
      el.textContent = `${n}টি অংশ / আয়াত · তাসবিহ ছাড়া ধারাবাহিক তেলাওয়াত`;
    } else {
      const r = effectiveReps();
      if(r > 0){
        const estSec = Math.round(n * r * 2.6);
        el.textContent = `${n}টি আলাদা দোয়া · প্রতিটি ${r} বার (~${B.fmt(estSec)})`;
      } else {
        el.textContent = `${n}টি আলাদা দোয়া · তাসবিহ ছাড়া ১ বার করে`;
      }
    }
  }

  function updateLogoPreviewUI(){
    const thumb = $('qdLogoThumb');
    const clearBtn = $('btnQdClearLogo');
    const nameLbl = $('qdLogoLabel');
    if(thumb){
      if(QD.logoDataUrl){
        thumb.src = QD.logoDataUrl;
        thumb.style.display = 'block';
      } else {
        thumb.removeAttribute('src');
        thumb.style.display = 'none';
      }
    }
    if(clearBtn) clearBtn.style.display = QD.logoDataUrl ? 'inline-flex' : 'none';
    if(nameLbl) nameLbl.textContent = QD.logoDataUrl ? 'নিজস্ব লোগো যুক্ত আছে' : 'ঐচ্ছিক: পেইজ লোগো আপলোড করুন (PNG/JPG)';
  }

  function syncModeUI(){
    const isDua = QD.mode === 'short_dua';
    const seg = $('qdModeSeg');
    if(seg){
      seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.qmode === QD.mode));
    }
    if($('qdTasbihBox')) $('qdTasbihBox').style.display = isDua ? '' : 'none';
    if($('qdDuaCountWrap')) $('qdDuaCountWrap').style.display = isDua ? '' : 'none';
    if($('qdClickOptWrap')) $('qdClickOptWrap').style.display = isDua && effectiveReps() > 0 ? '' : 'none';
    if($('qdCustomRepsWrap')){
      const selVal = $('qdReps')?.value || '';
      $('qdCustomRepsWrap').style.display = (isDua && selVal === 'custom') ? '' : 'none';
    }
    const catSel = $('qdCategory');
    if(catSel){
      Array.from(catSel.options).forEach(opt => {
        const forMode = opt.dataset.for || 'both';
        const show = forMode === 'both' || forMode === QD.mode;
        opt.hidden = !show;
        opt.disabled = !show;
      });
      if(catSel.selectedOptions[0]?.hidden){
        const firstVisible = Array.from(catSel.options).find(o => !o.hidden);
        if(firstVisible) catSel.value = firstVisible.value;
      }
    }
    const genBtn = $('btnQdGenPack');
    if(genBtn && !QD.busy){
      genBtn.textContent = isDua ? 'AI দিয়ে নতুন দোয়া তৈরি করো' : 'AI দিয়ে আয়াত / সূরা আনো';
    }
    const addBtn = $('btnQdAddItem');
    if(addBtn){
      addBtn.textContent = isDua ? '+ দোয়া যোগ' : '+ আয়াত / অংশ যোগ';
    }
    updateSummary();
  }

  function updateButtons(){
    const api = B.getApiState();
    const hasKey = Boolean(api.hasAccess || api.key || api.managed);
    const hasItems = QD.items.length > 0 && QD.items.some(it => (it.arabic || '').trim().length > 0);
    if($('btnQdGenPack')) $('btnQdGenPack').disabled = !hasKey || QD.busy;
    if($('btnQdBuildVoice')) $('btnQdBuildVoice').disabled = !hasKey || !hasItems || QD.busy;
    if($('btnQdBuildSilent')) $('btnQdBuildSilent').disabled = !hasItems || QD.busy;
    const ready = Boolean(QD.timeline && QD.audioBuf && QD.dur > 0) && !QD.busy;
    if($('btnQdPlay')) $('btnQdPlay').disabled = !ready;
    if($('qdSeek')) $('qdSeek').disabled = !ready;
    if($('btnQdExport')) $('btnQdExport').disabled = !ready;
  }

  function setSeoBox(caption, hashtags){
    QD.meta.caption = stripBengali(caption || '');
    QD.meta.hashtags = stripBengali(hashtags || '');
    const box = $('qdSeoBox');
    const head = $('qdSeoHead');
    if(!box || !head) return;
    const parts = [];
    if(QD.meta.title) parts.push(`Title: ${stripBengali(QD.meta.title)}`);
    if(QD.meta.caption) parts.push(`Description:\n${QD.meta.caption}`);
    if(QD.meta.hashtags) parts.push(`Hashtags:\n${QD.meta.hashtags}`);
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

  function invalidateBuiltReel(){
    stopPlay();
    QD.timeline = null;
    QD.audioBuf = null;
    QD.dur = 0;
    QD.playOffset = 0;
    if($('qdTimeLbl')) $('qdTimeLbl').textContent = '0:00 / 0:00';
    if($('qdSeek')) $('qdSeek').value = 0;
    updateButtons();
  }

  function loadPresetPack(index){
    const pool = QD.mode === 'short_dua' ? SHORT_DUA_PRESETS : AYAH_SURAH_PRESETS;
    const safeIdx = ((index % pool.length) + pool.length) % pool.length;
    if(QD.mode === 'short_dua') QD.shortPresetIdx = safeIdx;
    else QD.ayahPresetIdx = safeIdx;

    const pack = pool[safeIdx];
    let items = pack.items.map(it => ({
      arabic: it.arabic,
      transliteration: stripBengali(it.transliteration),
      meaning: stripBengali(it.meaning),
      ref: stripBengali(it.ref || '')
    }));

    if(QD.mode === 'short_dua'){
      const want = parseInt($('qdDuaCount')?.value || '1', 10) || 1;
      items = items.slice(0, Math.min(want, items.length));
      while(items.length < want){
        const extraPack = pool[(safeIdx + items.length) % pool.length];
        const extra = extraPack.items[0];
        if(!extra) break;
        items.push({ ...extra });
      }
    }

    QD.items = items;
    QD.meta.title = pack.title || 'Quran_Dua_Reel';
    setSeoBox(pack.caption, pack.hashtags);
    invalidateBuiltReel();
    renderItemList();
    renderPreviewNow();
  }

  function renderItemList(){
    const list = $('qdList');
    if(!list) return;
    list.innerHTML = '';
    const isDua = QD.mode === 'short_dua';

    QD.items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'td-item';

      const head = document.createElement('div');
      head.className = 'td-item-head';

      const title = document.createElement('div');
      title.className = 'td-item-title';
      const label = document.createElement('span');
      label.textContent = isDua ? `দোয়া ${idx + 1}` : `অংশ / আয়াত ${idx + 1}`;
      title.appendChild(label);

      const tools = document.createElement('div');
      tools.className = 'td-item-tools';

      const mkBtn = (txt, titleAttr, act, disabled) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'td-mini-btn' + (act === 'del' ? ' del' : '');
        b.textContent = txt;
        b.title = titleAttr;
        b.disabled = disabled;
        b.dataset.act = act;
        return b;
      };
      const upBtn = mkBtn('↑', 'উপরে নিন', 'up', idx === 0);
      const dnBtn = mkBtn('↓', 'নিচে নিন', 'down', idx === QD.items.length - 1);
      const delBtn = mkBtn('✕', 'মুছুন', 'del', QD.items.length <= 1);
      tools.append(upBtn, dnBtn, delBtn);

      head.append(title, tools);

      const arInp = document.createElement('input');
      arInp.type = 'text';
      arInp.className = 'td-arabic-inp';
      arInp.placeholder = 'Arabic text with Tashkeel (e.g. أَسْتَغْفِرُ اللَّهَ)';
      arInp.value = item.arabic || '';

      const trInp = document.createElement('input');
      trInp.type = 'text';
      trInp.className = 'td-sub-inp';
      trInp.placeholder = 'English Transliteration ONLY (e.g. Astaghfirullah)';
      trInp.value = item.transliteration || '';

      const mnInp = document.createElement('input');
      mnInp.type = 'text';
      mnInp.className = 'td-sub-inp';
      mnInp.placeholder = 'English Meaning ONLY (e.g. I seek forgiveness from Allah.)';
      mnInp.value = item.meaning || '';

      const refInp = document.createElement('input');
      refInp.type = 'text';
      refInp.className = 'td-sub-inp';
      refInp.placeholder = 'Optional English reference (e.g. Al-Ikhlas 112:1)';
      refInp.value = item.ref || '';

      arInp.oninput = e => { item.arabic = e.target.value; invalidateBuiltReel(); renderPreviewNow(); };
      trInp.oninput = e => { item.transliteration = stripBengali(e.target.value); renderPreviewNow(); };
      mnInp.oninput = e => { item.meaning = stripBengali(e.target.value); renderPreviewNow(); };
      refInp.oninput = e => { item.ref = stripBengali(e.target.value); renderPreviewNow(); };

      upBtn.onclick = () => {
        if(idx <= 0) return;
        const t = QD.items[idx - 1]; QD.items[idx - 1] = QD.items[idx]; QD.items[idx] = t;
        invalidateBuiltReel(); renderItemList(); renderPreviewNow();
      };
      dnBtn.onclick = () => {
        if(idx >= QD.items.length - 1) return;
        const t = QD.items[idx + 1]; QD.items[idx + 1] = QD.items[idx]; QD.items[idx] = t;
        invalidateBuiltReel(); renderItemList(); renderPreviewNow();
      };
      delBtn.onclick = () => {
        if(QD.items.length <= 1) return;
        QD.items.splice(idx, 1);
        invalidateBuiltReel(); renderItemList(); renderPreviewNow();
      };

      card.append(head, arInp, trInp, mnInp, refInp);
      list.appendChild(card);
    });

    updateSummary();
    updateButtons();
  }

  /* ===================================================================
     5. AI FRESH DUA / AYAH / SURAH GENERATOR
  =================================================================== */
  function getRecentHistory(){
    try{ return JSON.parse(B.lsGet(RECENT_QD_LS) || '[]'); }catch(_){ return []; }
  }
  function rememberItems(items){
    try{
      const prev = getRecentHistory();
      const added = items.map(i => (i.transliteration || i.arabic || '').trim()).filter(Boolean);
      const merged = Array.from(new Set([...added, ...prev])).slice(0, 28);
      B.lsSet(RECENT_QD_LS, JSON.stringify(merged));
    }catch(_){}
  }

  async function generateAiContent(){
    const api = B.getApiState();
    if(!api.hasAccess && !api.key && !api.managed){
      setStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err');
      return;
    }

    const isDua = QD.mode === 'short_dua';
    const cat = $('qdCategory')?.value || 'any';
    const customTopic = stripBengali($('qdCustomTopic')?.value || '');
    const recent = getRecentHistory();

    const duaCount = parseInt($('qdDuaCount')?.value || '1', 10) || 1;

    const catDescMap = {
      any: isDua
        ? 'a fresh, authentic, deeply comforting short Prophetic or Quranic Dua'
        : 'a fresh, beloved short Quranic Surah (like Al-Fatihah, Al-Ikhlas, Al-Falaq, An-Nas, Al-Kawthar, Al-Asr, Al-Fil, Quraysh, Al-Qadr, Al-Inshirah) or famous Quranic passage like Ayat al-Kursi / Rabbana verses',
      forgive: 'authentic Duas for seeking Allah’s forgiveness (Istighfar), mercy, and turning back to Him',
      peace: 'authentic Duas for peace of heart, anxiety relief, patience, and trust in Allah (Tawakkul)',
      protection: 'authentic Morning/Evening Duas for protection, health, and refuge with Allah',
      rizq: 'authentic Duas for halal Rizq, barakah, gratitude, and ease in life',
      parents_ummah: 'authentic Duas for parents, family righteousness, and guidance',
      short_surah: 'a complete short Quranic Surah divided verse-by-verse cleanly (3 to 7 verses)',
      long_ayah: 'a powerful, well-known longer Quranic Ayah (such as Ayat al-Kursi 2:255 or Al-Baqarah 2:286 or Nur 24:35) split into 4 to 6 clean, natural recitation phrases',
      rabbana: '3 to 5 consecutive or thematic Quranic Rabbana Duas'
    };

    const focusDesc = customTopic
      ? `Specific user request/topic: "${customTopic}"`
      : (catDescMap[cat] || catDescMap.any);

    const durGoalSec = QD.targetDuration && QD.targetDuration !== 'auto' ? parseInt(QD.targetDuration, 10) : 0;
    const durHint = durGoalSec > 0
      ? `TARGET VIDEO DURATION: around ${durGoalSec} seconds total. Adjust the concise length/number of segments so natural recitation fits comfortably in ~${durGoalSec}s.`
      : '';

    QD.busy = true;
    updateButtons();
    const btn = $('btnQdGenPack');
    if(btn) btn.textContent = 'তৈরি হচ্ছে...';
    setStatus(isDua ? 'নতুন দোয়া ও ইংরেজি অর্থ তৈরি হচ্ছে...' : 'কোরআনের আয়াত/সূরা ও অর্থ তৈরি হচ্ছে...');

    const prompt = isDua
      ? `You are a qualified Islamic scholar and minimalist Islamic Reels creator.
Generate ${duaCount} distinct, 100% authentic, separate Islamic Dua(s) (each Dua completely independent from the next).
Topic focus: ${focusDesc}.
${durHint}
${recent.length ? `IMPORTANT: Do NOT repeat these recently generated items if possible: ${recent.slice(0, 14).join(' | ')}.` : ''}

STRICT RULES:
1. Arabic MUST be 100% authentic Quran or authentic Sunnah/Hadith text with COMPLETE, accurate Arabic Tashkeel (Harakat). Keep each Dua concise (3 to 12 Arabic words).
2. "transliteration" MUST be clean, accurate English/Latin phonetics ONLY (no Bengali anywhere!).
3. "meaning" MUST be natural, clear, poetic English translation ONLY (max 16 words, ending cleanly with punctuation. NO Bengali anywhere!).
4. "ref" is brief English source if applicable (e.g. "Surah Al-Anbiya 21:87" or "Sahih Muslim" or "").
5. Also generate an English "title", English "caption" (1-2 lines), and English "hashtags".

Return strictly valid JSON ONLY:
{
  "title": "Short English Title",
  "caption": "Short calm English caption",
  "hashtags": "#dua #islamicreels #dhikr #allah",
  "items": [
    {
      "arabic": "Arabic with full tashkeel",
      "transliteration": "English transliteration only",
      "meaning": "English meaning only.",
      "ref": ""
    }
  ]
}`
      : `You are a qualified Quran scholar and minimalist Islamic Reels creator.
Prepare a sequential verse-by-verse (or phrase-by-phrase) Quranic recitation reel (3 to 6 segments in order).
Focus: ${focusDesc}.
${durHint}
${recent.length ? `Try to pick a fresh Surah/Ayah different from these recently used ones unless explicitly requested: ${recent.slice(0, 12).join(' | ')}.` : ''}

STRICT RULES:
1. Every "arabic" segment MUST be 100% exact Quranic Arabic text in Uthmani/standard spelling with COMPLETE, accurate Tashkeel (Harakat). Split long Ayahs cleanly at natural Waqf/recitation stops so each segment has 3 to 11 Arabic words.
2. "transliteration" MUST be clean English/Latin phonetics matching that exact Arabic segment ONLY (NO Bengali anywhere!).
3. "meaning" MUST be accurate, clear Sahih International style English translation for that exact segment ONLY (NO Bengali anywhere!).
4. "ref" MUST be concise English Surah/Ayah reference (e.g. "Al-Ikhlas 112:1").
5. Generate an English "title", English "caption", and English "hashtags".

Return strictly valid JSON ONLY:
{
  "title": "Surah or Ayah English Title",
  "caption": "Short calm English caption",
  "hashtags": "#quran #tilawah #islamicreels #allah",
  "items": [
    {
      "arabic": "Arabic with full tashkeel",
      "transliteration": "English transliteration only",
      "meaning": "English meaning only.",
      "ref": "Surah X:Y"
    }
  ]
}`;

    try{
      const res = await B.gemini([{ text: prompt }], {
        json: true,
        temperature: 0.85,
        fast: false,
        validate: d => d && Array.isArray(d.items) && d.items.length >= 1 && d.items.every(x => x.arabic && x.meaning)
      });

      const sliced = isDua ? res.items.slice(0, duaCount) : res.items.slice(0, 8);
      QD.items = sliced.map(it => ({
        arabic: String(it.arabic || '').trim(),
        transliteration: stripBengali(it.transliteration || ''),
        meaning: stripBengali(it.meaning || ''),
        ref: stripBengali(it.ref || '')
      }));
      QD.meta.title = stripBengali(res.title || 'Quran_Dua_Reel') || 'Quran_Dua_Reel';
      setSeoBox(res.caption || '', res.hashtags || '');
      rememberItems(QD.items);
      invalidateBuiltReel();
      renderItemList();
      renderPreviewNow();
      setStatus(`✓ ${QD.items.length}টি ${isDua ? 'আলাদা দোয়া' : 'আয়াত/অংশ'} তৈরি হয়েছে। এখন নিচে থেকে অডিও ও ভিডিও তৈরি করুন।`, 'ok');
    }catch(e){
      setStatus('✕ ' + (e?.message || 'তৈরি করা যায়নি। আবার চেষ্টা করুন।'), 'err');
    }

    QD.busy = false;
    syncModeUI();
    updateButtons();
  }

  /* ===================================================================
     6. AI ARABIC RECITATION TTS SYNTHESIS
  =================================================================== */
  async function synthesizeArabicClip(arabicText, voiceName, isAyah){
    const api = B.getApiState();
    if(!api.hasAccess && !api.key && !api.managed) throw new Error('আগে উপরে API সংযোগ বা API Key দিন।');

    const isFemale = voiceName === 'Zephyr' || voiceName === 'Kore';
    const baseStyle = isAyah
      ? (isFemale
          ? 'Serene, measured Classical Arabic Quranic style clear recitation with accurate Tajweed pronunciation, calm devotional tone, steady unhurried cadence. Recite ONLY the exact Arabic text cleanly.'
          : 'Deep, calm, dignified Classical Arabic Imam-style measured recitation with crisp Tajweed pronunciation, spiritual warmth, steady unhurried cadence. Recite ONLY the exact Arabic text cleanly.')
      : (isFemale
          ? 'Gentle, clear, peaceful Classical Arabic female devotional voice reciting a Dua with crisp pronunciation and calm cadence. Recite ONLY the Arabic phrase once cleanly.'
          : 'Deep, calm, resonant Classical Arabic male devotional voice reciting a Dua with crisp pronunciation and steady peaceful cadence. Recite ONLY the Arabic phrase once cleanly.');

    const fallbackPrompt = `Recite ONLY this exact Classical Arabic text once clearly and calmly with accurate Arabic pronunciation and zero extra words or commentary:\n\n${arabicText}`;

    if(api.managed && !api.key && typeof B.generateTts === 'function'){
      const res = await B.generateTts({
        text: arabicText,
        voiceName,
        styleDesc: baseStyle,
        promptFallback: fallbackPrompt,
        fileName: 'qd_clip'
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
              contents: [{ role: 'user', parts: [{ text: arabicText, speechMetadata: { style: baseStyle } }] }],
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
              contents: [{ role: 'user', parts: [{ text: fallbackPrompt }] }],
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
              return B.decodeTtsAudioToFile(inline.data, inline.mimeType || inline.mime_type || 'audio/wav', 'qd_clip');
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
    throw new Error('আরবি ভয়েস তৈরি করা যায়নি। একটু পর আবার চেষ্টা করুন।');
  }

  function trimAudioBuffer(ac, buf){
    const sr = buf.sampleRate;
    const ch0 = buf.getChannelData(0);
    const len = ch0.length;
    const thr = 0.011;
    let start = 0;
    let end = len - 1;
    while(start < len && Math.abs(ch0[start]) < thr) start++;
    while(end > start && Math.abs(ch0[end]) < thr) end--;
    start = Math.max(0, start - Math.floor(sr * 0.028));
    end = Math.min(len - 1, end + Math.floor(sr * 0.055));
    const outLen = Math.max(Math.floor(sr * 0.35), end - start + 1);
    const out = ac.createBuffer(buf.numberOfChannels, outLen, sr);
    const fade = Math.min(Math.floor(sr * 0.016), Math.floor(outLen / 4));
    for(let c = 0; c < buf.numberOfChannels; c++){
      const src = buf.getChannelData(c);
      const dst = out.getChannelData(c);
      for(let i = 0; i < outLen; i++){
        let v = src[start + i] || 0;
        if(i < fade) v *= i / fade;
        else if(i > outLen - fade) v *= (outLen - i) / fade;
        dst[i] = v;
      }
    }
    return out;
  }

  /* ===================================================================
     7. PHONETIC ARABIC WORD TIMING + ACOUSTIC ENVELOPE MAPPING
  =================================================================== */
  function estimateArabicWordWeight(word){
    const clean = String(word || '').trim();
    if(!clean) return 1;
    // Strip tashkeel to count base letters, then add extra weight for shadda, madd, elongation
    const base = clean.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    const shaddas = (clean.match(/\u0651/g) || []).length;
    const madds = (clean.match(/[\u0627\u0648\u064A\u0622\u0649\u0670\u0671\u06E5\u06E6]/g) || []).length;
    const punct = /[،؛؟۔۝۞]/.test(clean) ? 0.6 : 0;
    return Math.max(1.2, base.length * 1.0 + shaddas * 0.45 + madds * 0.55 + punct);
  }

  /* Compute active [tStart, tEnd] within [0 .. clipDur] for every word using
     weighted Arabic syllable length refined against real audio energy density */
  function computeWordIntervals(arabicText, clipBuf, fallbackDur){
    const words = String(arabicText || '').trim().split(/\s+/).filter(Boolean);
    if(!words.length) return [];
    const dur = clipBuf ? clipBuf.duration : Math.max(1.2, fallbackDur);

    const weights = words.map(estimateArabicWordWeight);
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;

    // If real AudioBuffer is available, compute cumulative acoustic speech activity curve
    // so natural recitation pauses subtly pause/stretch word boundaries!
    let cumCurve = null;
    if(clipBuf && clipBuf.length > 0){
      const ch = clipBuf.getChannelData(0);
      const bins = 120;
      const step = Math.max(1, Math.floor(ch.length / bins));
      const energy = new Float32Array(bins);
      let sumE = 0;
      for(let b = 0; b < bins; b++){
        const i0 = b * step;
        const i1 = Math.min(ch.length, i0 + step);
        let acc = 0;
        for(let i = i0; i < i1; i++) acc += Math.abs(ch[i]);
        const avg = acc / Math.max(1, i1 - i0);
        // Floor prevents flat silent spots from collapsing a word to 0ms, while weighting voiced regions naturally
        const act = Math.max(0.18, Math.pow(avg * 14, 0.72));
        energy[b] = act;
        sumE += act;
      }
      cumCurve = new Float32Array(bins + 1);
      let run = 0;
      for(let b = 0; b < bins; b++){
        run += energy[b] / (sumE || 1);
        cumCurve[b + 1] = run;
      }
      cumCurve[bins] = 1;
    }

    const fracToTime = (frac) => {
      if(!cumCurve) return clamp(frac, 0, 1) * dur;
      const target = clamp(frac, 0, 1);
      const bins = cumCurve.length - 1;
      for(let b = 0; b < bins; b++){
        if(cumCurve[b + 1] >= target){
          const span = Math.max(1e-6, cumCurve[b + 1] - cumCurve[b]);
          const sub = (target - cumCurve[b]) / span;
          return ((b + sub) / bins) * dur;
        }
      }
      return dur;
    };

    const intervals = [];
    let accW = 0;
    for(let i = 0; i < words.length; i++){
      const f0 = accW / totalW;
      accW += weights[i];
      const f1 = accW / totalW;
      intervals.push({
        index: i,
        word: words[i],
        t0: fracToTime(f0),
        t1: fracToTime(f1)
      });
    }
    return intervals;
  }

  /* ===================================================================
     8. AUDIO MIXER & TIMELINE BUILDER
  =================================================================== */
  function createShortReverbImpulse(ctxAudio, duration = 0.75, decay = 3.0){
    const sr = ctxAudio.sampleRate;
    const len = Math.floor(sr * duration);
    const imp = ctxAudio.createBuffer(2, len, sr);
    for(let c = 0; c < 2; c++){
      const ch = imp.getChannelData(c);
      for(let i = 0; i < len; i++){
        const env = Math.pow(1 - i / len, decay);
        ch[i] = (Math.random() * 2 - 1) * env * 0.28;
      }
    }
    return imp;
  }

  function scheduleSubtleClick(offCtx, dest, time, seed = 0){
    const p = 0.96 + ((seed * 31) % 9) * 0.01;
    const osc = offCtx.createOscillator();
    const g = offCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1360 * p, time);
    osc.frequency.exponentialRampToValueAtTime(590 * p, time + 0.032);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.11, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
    osc.connect(g); g.connect(dest);
    osc.start(time); osc.stop(time + 0.05);
  }

  function scheduleCompletionChime(offCtx, dest, time){
    const freqs = [587.33, 880.0, 1174.66];
    const gains = [0.09, 0.06, 0.035];
    freqs.forEach((f, idx) => {
      const osc = offCtx.createOscillator();
      const g = offCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time + idx * 0.025);
      g.gain.setValueAtTime(0.0001, time + idx * 0.025);
      g.gain.linearRampToValueAtTime(gains[idx], time + idx * 0.025 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + idx * 0.025 + 1.4);
      osc.connect(g); g.connect(dest);
      osc.start(time + idx * 0.025);
      osc.stop(time + idx * 0.025 + 1.45);
    });
  }

  function audioBufferToWavBlob(buffer){
    const numCh = buffer.numberOfChannels;
    const sr = buffer.sampleRate;
    const len = buffer.length;
    const pcm = new Int16Array(len * numCh);
    for(let i = 0; i < len; i++){
      for(let c = 0; c < numCh; c++){
        const s = clamp(buffer.getChannelData(c)[i], -1, 1);
        pcm[i * numCh + c] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
    }
    const wavBytes = B.wrapPcmAsWav(new Uint8Array(pcm.buffer), sr, numCh, 16);
    return new Blob([wavBytes], { type: 'audio/wav' });
  }

  function buildTimeline(voiceBuffers){
    const validItems = QD.items.filter(it => (it.arabic || '').trim().length > 0);
    const isDua = QD.mode === 'short_dua';
    const reps = isDua ? effectiveReps() : 1;
    const sections = [];
    let cursor = 0;

    validItems.forEach((rawItem, sIdx) => {
      const item = {
        arabic: String(rawItem.arabic || '').trim(),
        transliteration: stripBengali(rawItem.transliteration || ''),
        meaning: stripBengali(rawItem.meaning || ''),
        ref: stripBengali(rawItem.ref || '')
      };
      const clip = voiceBuffers ? voiceBuffers[sIdx] : null;
      const wordCount = Math.max(1, item.arabic.split(/\s+/).filter(Boolean).length);
      const targetSec = QD.targetDuration && QD.targetDuration !== 'auto' ? parseInt(QD.targetDuration, 10) : 0;
      const rawFallbackDur = Math.max(1.8, wordCount * 0.48);
      const totalLoopsEst = Math.max(1, reps);
      let fallbackDur = rawFallbackDur;
      if(!clip && targetSec > 0 && validItems.length > 0){
        const perSecBudget = (targetSec - 1.2) / validItems.length;
        const gapEst = Math.max(0.24, Math.min(0.65, QD.pauseBetween));
        fallbackDur = Math.max(1.1, (perSecBudget - gapEst * Math.max(0, totalLoopsEst - 1) - 0.5) / totalLoopsEst);
      }
      const clipDur = clip ? clip.duration : fallbackDur;
      const wordIntervals = computeWordIntervals(item.arabic, clip, clipDur);

      const introHold = isDua ? 0.36 : 0.24;
      const totalLoops = Math.max(1, reps);
      const gap = isDua
        ? (totalLoops > 1 ? Math.max(0.24, Math.min(0.65, QD.pauseBetween)) : 0.65)
        : Math.max(0.22, Math.min(0.85, QD.pauseBetween));

      const runs = [];
      let secCursor = cursor + introHold;
      for(let k = 0; k < totalLoops; k++){
        const runStart = secCursor;
        const voiceEnd = runStart + clipDur;
        runs.push({
          k,
          count: k + 1,
          start: runStart,
          voiceEnd,
          end: voiceEnd + (k < totalLoops - 1 ? gap : 0),
          clickAt: (isDua && reps > 0) ? voiceEnd + 0.04 : -1
        });
        secCursor = voiceEnd + gap;
      }

      const lastRun = runs[runs.length - 1];
      const chimeAt = (isDua && reps > 0) ? lastRun.voiceEnd + 0.08 : -1;
      const tailHold = (sIdx === validItems.length - 1) ? 1.15 : (isDua ? 0.72 : 0.45);
      const secEnd = lastRun.voiceEnd + tailHold;

      sections.push({
        index: sIdx,
        item,
        isDua,
        reps, // 0 if "No Tasbih", else >=1
        start: cursor,
        end: secEnd,
        chimeAt,
        clipDur,
        clip,
        wordIntervals,
        runs
      });
      cursor = secEnd;
    });

    const totalDur = Math.max(1.8, cursor);
    return { sections, totalDur, mode: QD.mode };
  }

  async function renderMixedAudio(timeline, withVoice){
    const sr = 44100;
    const totalSamples = Math.ceil((timeline.totalDur + 0.25) * sr);
    const offCtx = new OfflineAudioContext(2, totalSamples, sr);

    const comp = offCtx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-12, 0);
    comp.knee.setValueAtTime(10, 0);
    comp.ratio.setValueAtTime(3.5, 0);
    comp.attack.setValueAtTime(0.005, 0);
    comp.release.setValueAtTime(0.16, 0);
    comp.connect(offCtx.destination);

    let convolver = null;
    if(QD.optReverb){
      convolver = offCtx.createConvolver();
      convolver.buffer = createShortReverbImpulse(offCtx, 0.78, 3.1);
      const wet = offCtx.createGain();
      wet.gain.setValueAtTime(0.15, 0);
      convolver.connect(wet);
      wet.connect(comp);
    }

    timeline.sections.forEach((sec, sIdx) => {
      sec.runs.forEach((run, rIdx) => {
        if(withVoice && sec.clip){
          const src = offCtx.createBufferSource();
          src.buffer = sec.clip;
          const g = offCtx.createGain();
          g.gain.setValueAtTime(0.96, run.start);
          src.connect(g);
          g.connect(comp);
          if(convolver) g.connect(convolver);
          src.start(run.start);
        }
        if(sec.isDua && sec.reps > 0 && QD.optClick && run.clickAt > 0){
          scheduleSubtleClick(offCtx, comp, run.clickAt, sIdx * 37 + rIdx);
        }
      });
      if(sec.isDua && sec.reps > 0 && QD.optChime && sec.chimeAt > 0){
        scheduleCompletionChime(offCtx, comp, sec.chimeAt);
      }
    });

    return await offCtx.startRendering();
  }

  async function buildQuranDuaReel(withVoice = true){
    const validItems = QD.items.filter(it => (it.arabic || '').trim().length > 0);
    if(!validItems.length){
      alert('কমপক্ষে ১টি আরবি দোয়া বা আয়াত দিন।');
      return;
    }
    const apiState = B.getApiState();
    if(withVoice && !apiState.hasAccess && !apiState.key && !apiState.managed){
      setStatus('✕ আগে উপরে API সংযোগ বা আপনার API Key দিন।', 'err');
      return;
    }

    stopPlay();
    QD.busy = true;
    updateButtons();
    const btnV = $('btnQdBuildVoice');
    if(btnV && withVoice) btnV.textContent = 'আরবি তেলাওয়াত তৈরি হচ্ছে...';

    try{
      let voiceBuffers = null;
      if(withVoice){
        voiceBuffers = [];
        const tempAc = new (window.AudioContext || window.webkitAudioContext)();
        const isAyah = QD.mode === 'ayah_surah';
        for(let i = 0; i < validItems.length; i++){
          setStatus(`AI আরবি তেলাওয়াত তৈরি হচ্ছে (${i + 1}/${validItems.length})...`);
          const audioFile = await synthesizeArabicClip(validItems[i].arabic, QD.voice, isAyah);
          const arrBuf = await audioFile.arrayBuffer();
          const decoded = await tempAc.decodeAudioData(arrBuf.slice(0));
          voiceBuffers.push(trimAudioBuffer(tempAc, decoded));
        }
        try{ await tempAc.close(); }catch(_){}
      }

      setStatus('শব্দ-হাইলাইট ও অডিও সিঙ্ক হচ্ছে...');
      const timeline = buildTimeline(voiceBuffers);
      const mixedBuf = await renderMixedAudio(timeline, withVoice);

      QD.timeline = timeline;
      QD.audioBuf = mixedBuf;
      QD.dur = timeline.totalDur;
      QD.playOffset = 0;

      if(QD.wavUrl){ try{ URL.revokeObjectURL(QD.wavUrl); }catch(_){} }
      const wavBlob = audioBufferToWavBlob(mixedBuf);
      QD.wavUrl = URL.createObjectURL(wavBlob);
      const player = $('qdAudioPlayer');
      if(player){ player.src = QD.wavUrl; player.style.display = 'block'; }
      const dlWav = $('btnQdDownloadWav');
      if(dlWav){
        dlWav.style.display = 'inline-flex';
        dlWav.onclick = () => {
          const a = document.createElement('a');
          a.href = QD.wavUrl;
          const safe = (QD.meta.title || 'quran_dua_reel').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_');
          a.download = `${safe}.wav`;
          document.body.appendChild(a); a.click(); a.remove();
        };
      }

      renderQdFrame(0);
      updateTime(0);
      setStatus(
        withVoice
          ? `✓ আরবি তেলাওয়াত ও ভিডিও প্রস্তুত (${B.fmt(QD.dur)})। প্রিভিউ চালান বা এক্সপোর্ট করুন।`
          : `✓ ভয়েস ছাড়া হাইলাইট প্রিভিউ প্রস্তুত (${B.fmt(QD.dur)})। চাইলে এখন AI ভয়েস যোগ করতে পারেন।`,
        'ok'
      );
    }catch(e){
      setStatus('✕ ' + (e?.message || 'ভিডিও তৈরি করা যায়নি। আবার চেষ্টা করুন।'), 'err');
    }

    QD.busy = false;
    if(btnV) btnV.textContent = 'AI আরবি তেলাওয়াত ও ভিডিও তৈরি করো';
    updateButtons();
  }

  /* ===================================================================
     9. CLEAN PURE-BLACK 1080x1920 CANVAS RENDERER
     Order (top -> center -> bottom matching user's spec & reference):
       - Optional subtle English Ref / Tasbih bead counter at top (ONLY in Dua+Tasbih mode; NEVER in Ayah/Surah)
       - 1. ARABIC (RTL wrapped, live word-by-word sync highlight)
       - 2. ENGLISH TRANSLITERATION (wrapped, synchronized subtle word highlight)
       - 3. ENGLISH MEANING (clean italic serif, zero Bengali)
       - 4. BOTTOM PAGE BRAND: Optional Logo + Page Name + Optional Subtitle
  =================================================================== */

  /* Measure & layout RTL Arabic words into centered lines, preserving natural word order
     and intra-word Arabic letter joining! */
  function layoutArabicLines(g, words, maxW, fontSize){
    g.font = `700 ${fontSize}px 'Amiri', serif`;
    const spaceW = g.measureText(' ').width * 1.18;
    const measured = words.map((w, idx) => ({
      idx,
      text: w,
      w: g.measureText(w).width
    }));

    const lines = [];
    let curLine = [];
    let curWidth = 0;

    for(const token of measured){
      const addW = curLine.length ? spaceW + token.w : token.w;
      if(curLine.length && curWidth + addW > maxW){
        lines.push({ tokens: curLine, width: curWidth });
        curLine = [token];
        curWidth = token.w;
      } else {
        curLine.push(token);
        curWidth += addW;
      }
    }
    if(curLine.length) lines.push({ tokens: curLine, width: curWidth });
    return { lines, spaceW, fontSize };
  }

  function layoutLatinLines(g, text, maxW, fontSize, fontSpec){
    const words = stripBengali(text).split(/\s+/).filter(Boolean);
    if(!words.length) return { lines: [], spaceW: 0, fontSize };
    g.font = fontSpec(fontSize);
    const spaceW = g.measureText(' ').width;
    const measured = words.map((w, idx) => ({ idx, text: w, w: g.measureText(w).width }));
    const lines = [];
    let curLine = [];
    let curWidth = 0;
    for(const token of measured){
      const addW = curLine.length ? spaceW + token.w : token.w;
      if(curLine.length && curWidth + addW > maxW){
        lines.push({ tokens: curLine, width: curWidth });
        curLine = [token];
        curWidth = token.w;
      } else {
        curLine.push(token);
        curWidth += addW;
      }
    }
    if(curLine.length) lines.push({ tokens: curLine, width: curWidth });
    return { lines, spaceW, fontSize };
  }

  /* Draw refined minimalist crescent + mihrab dome emblem (inspired by reference image) */
  function drawDefaultEmblem(g, cx, cy, color){
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    // Delicate arched mihrab sweep
    g.beginPath();
    g.moveTo(-34, 16);
    g.quadraticCurveTo(-10, 6, 0, -14);
    g.quadraticCurveTo(10, 6, 34, 16);
    g.stroke();

    // Inner small dome accent
    g.beginPath();
    g.globalAlpha = 0.55;
    g.moveTo(-20, 20);
    g.quadraticCurveTo(0, 4, 20, 20);
    g.stroke();
    g.globalAlpha = 1;

    // Tiny refined crescent at top apex
    g.beginPath();
    g.arc(0, -28, 7.5, 0.35 * Math.PI, 1.85 * Math.PI, false);
    g.arc(2.8, -29.2, 6.0, 1.82 * Math.PI, 0.38 * Math.PI, true);
    g.closePath();
    g.fill();

    g.restore();
  }

  /* Minimal clean Tasbih bead progress indicator (ONLY for short_dua with reps > 0) */
  function drawMinimalTasbihCounter(g, sec, activeRunIdx, completedCount, reps, accent){
    const y = 300;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    // Sleek counter numbers (e.g. 7 / 33)
    const shownCount = Math.min(reps, activeRunIdx >= 0 ? activeRunIdx + 1 : completedCount);
    g.font = `500 32px 'Cormorant Garamond', 'Plus Jakarta Sans', serif`;
    g.fillStyle = 'rgba(255, 255, 255, 0.88)';
    if('letterSpacing' in g) g.letterSpacing = '3px';
    g.fillText(`${shownCount} / ${reps}`, W / 2, y);
    if('letterSpacing' in g) g.letterSpacing = '0px';

    // Minimalist horizontal glowing bead dots (up to 11 clean dots or segmented thin track)
    if(reps <= 12){
      const gap = 30;
      const startX = W / 2 - ((reps - 1) * gap) / 2;
      const dotY = y + 48;
      for(let i = 0; i < reps; i++){
        const lit = i < completedCount;
        const active = i === activeRunIdx;
        g.beginPath();
        g.arc(startX + i * gap, dotY, active ? 7.2 : (lit ? 5.6 : 4.2), 0, TAU);
        if(active){
          g.shadowColor = accent.activeGlow;
          g.shadowBlur = 14;
          g.fillStyle = accent.beadLit;
        } else if(lit){
          g.shadowBlur = 0;
          g.fillStyle = accent.beadLit;
        } else {
          g.shadowBlur = 0;
          g.fillStyle = accent.beadDim;
        }
        g.fill();
      }
      g.shadowBlur = 0;
    } else {
      // Clean thin minimal progress line + moving luminous bead for 33 / 50 / 100
      const trackW = 360;
      const trackX = W / 2 - trackW / 2;
      const trackY = y + 46;
      const frac = clamp(shownCount / reps, 0, 1);

      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.beginPath();
      g.roundRect(trackX, trackY - 2, trackW, 4, 2);
      g.fill();

      if(frac > 0){
        g.fillStyle = accent.beadLit;
        g.beginPath();
        g.roundRect(trackX, trackY - 2, trackW * frac, 4, 2);
        g.fill();

        g.shadowColor = accent.activeGlow;
        g.shadowBlur = 14;
        g.beginPath();
        g.arc(trackX + trackW * frac, trackY, 6.5, 0, TAU);
        g.fill();
        g.shadowBlur = 0;
      }
    }
    g.restore();
  }

  function drawSectionToCtx(g, sec, absTime){
    const accent = ACCENTS[QD.accent] || ACCENTS.gold;
    const item = sec.item;

    // 1. Theme Background (keeps 'black' 100% identical to original minimal black)
    const bgStyle = QD.bgStyle || 'black';
    if(bgStyle === 'emerald'){
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#021512');
      bg.addColorStop(0.55, '#042a22');
      bg.addColorStop(1, '#010d0b');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const rim = g.createRadialGradient(W / 2, 760, 40, W / 2, 760, 680);
      rim.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
      rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rim;
      g.fillRect(0, 0, W, H);
    } else if(bgStyle === 'midnight_gold'){
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#09070e');
      bg.addColorStop(0.55, '#191309');
      bg.addColorStop(1, '#050406');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const rim = g.createRadialGradient(W / 2, 820, 30, W / 2, 820, 660);
      rim.addColorStop(0, 'rgba(234, 179, 8, 0.20)');
      rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rim;
      g.fillRect(0, 0, W, H);
    } else if(bgStyle === 'sapphire'){
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#03081a');
      bg.addColorStop(0.55, '#081b3a');
      bg.addColorStop(1, '#02050f');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      const rim = g.createRadialGradient(W / 2, 800, 30, W / 2, 800, 680);
      rim.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rim;
      g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = '#030304';
      g.fillRect(0, 0, W, H);
    }

    const halo = g.createRadialGradient(W / 2, 860, 20, W / 2, 860, 620);
    halo.addColorStop(0, accent.ambientHalo);
    halo.addColorStop(0.55, 'rgba(10, 10, 14, 0.25)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, W, H);

    // Determine active run & normalized recitation progress [0..1] for word highlighting
    let activeRunIdx = -1;
    let completedCount = 0;
    let voiceElapsed = -1;
    let isCurrentlyReciting = false;

    if(sec.runs && sec.runs.length){
      for(let i = 0; i < sec.runs.length; i++){
        const r = sec.runs[i];
        if(absTime >= r.start && absTime <= r.voiceEnd){
          activeRunIdx = i;
          voiceElapsed = absTime - r.start;
          isCurrentlyReciting = true;
          completedCount = i + 1;
          break;
        }
        if(absTime > r.voiceEnd){
          completedCount = i + 1;
        }
      }
    }

    // Active word index from real wordIntervals
    const arWords = (item.arabic || '').trim().split(/\s+/).filter(Boolean);
    let activeWordIdx = -1;
    let passedAll = false;
    if(isCurrentlyReciting && sec.wordIntervals && sec.wordIntervals.length){
      for(let i = 0; i < sec.wordIntervals.length; i++){
        const iv = sec.wordIntervals[i];
        if(voiceElapsed >= iv.t0 && voiceElapsed <= iv.t1 + 0.04){
          activeWordIdx = i;
          break;
        }
      }
      if(activeWordIdx < 0 && voiceElapsed >= 0){
        activeWordIdx = sec.wordIntervals.length - 1;
      }
    } else if(sec.runs && sec.runs.length && absTime > sec.runs[0].voiceEnd && !sec.isDua){
      passedAll = true;
    }

    // Compute progress ratio [0..1] for synced transliteration subtle highlight
    const reciteFrac = (isCurrentlyReciting && sec.clipDur > 0)
      ? clamp(voiceElapsed / sec.clipDur, 0, 1)
      : (passedAll ? 1 : -1);

    // 2. Top Optional Minimal Indicator
    if(sec.isDua && sec.reps > 0){
      // Tasbih counter ONLY when short_dua has bead count > 0
      drawMinimalTasbihCounter(g, sec, activeRunIdx, completedCount, sec.reps, accent);
    } else if(!sec.isDua && QD.showRef && item.ref){
      // Pure English Surah / Ayah reference cleanly at top (ZERO Bengali)
      const refClean = stripBengali(item.ref);
      if(refClean){
        g.save();
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `500 28px 'Cormorant Garamond', Georgia, serif`;
        g.fillStyle = 'rgba(255, 255, 255, 0.48)';
        if('letterSpacing' in g) g.letterSpacing = '2.5px';
        g.fillText(refClean.toUpperCase(), W / 2, 320);
        if('letterSpacing' in g) g.letterSpacing = '0px';
        g.restore();
      }
    }

    // 3. Layout the 3 Vertical Stack Typography Blocks Centered around Optical Middle (y ≈ 880)
    const maxW = 900;

    // A) Arabic font size adapts cleanly to word count & verse length
    let arFontSize = arWords.length <= 4 ? 102 : (arWords.length <= 8 ? 84 : (arWords.length <= 13 ? 72 : 62));
    let arLayout = layoutArabicLines(g, arWords, maxW, arFontSize);
    while(arLayout.lines.length > 4 && arFontSize > 44){
      arFontSize -= 4;
      arLayout = layoutArabicLines(g, arWords, maxW, arFontSize);
    }
    const arLineH = arFontSize * 1.48;
    const arBlockH = arLayout.lines.length * arLineH;

    // B) English Transliteration
    const trText = stripBengali(item.transliteration);
    const trFontSpec = sz => `500 ${sz}px 'Cormorant Garamond', Georgia, serif`;
    let trSize = trText.length <= 28 ? 46 : (trText.length <= 56 ? 40 : 35);
    let trLayout = layoutLatinLines(g, trText, maxW, trSize, trFontSpec);
    while(trLayout.lines.length > 3 && trSize > 26){
      trSize -= 2;
      trLayout = layoutLatinLines(g, trText, maxW, trSize, trFontSpec);
    }
    const trLineH = trSize * 1.32;
    const trBlockH = trLayout.lines.length ? trLayout.lines.length * trLineH : 0;

    // C) English Meaning (italic matching reference image!)
    const mnText = stripBengali(item.meaning);
    const mnFontSpec = sz => `italic 400 ${sz}px 'Cormorant Garamond', Georgia, serif`;
    let mnSize = mnText.length <= 48 ? 38 : (mnText.length <= 95 ? 34 : 30);
    let mnLayout = layoutLatinLines(g, mnText, maxW - 40, mnSize, mnFontSpec);
    while(mnLayout.lines.length > 4 && mnSize > 24){
      mnSize -= 2;
      mnLayout = layoutLatinLines(g, mnText, maxW - 40, mnSize, mnFontSpec);
    }
    const mnLineH = mnSize * 1.35;
    const mnBlockH = mnLayout.lines.length ? mnLayout.lines.length * mnLineH : 0;

    const gapArToTr = trBlockH ? 34 : 0;
    const gapTrToMn = (trBlockH && mnBlockH) ? 24 : (mnBlockH ? 34 : 0);
    const totalContentH = arBlockH + gapArToTr + trBlockH + gapTrToMn + mnBlockH;

    // Center block comfortably around y = 860 (leaving ample headroom & bottom space for brand)
    const centerY = 865;
    let curY = centerY - totalContentH / 2;

    // --- DRAW 1: ARABIC WITH WORD-BY-WORD SYNC HIGHLIGHT ---
    g.save();
    g.font = `700 ${arLayout.fontSize}px 'Amiri', serif`;
    g.textBaseline = 'middle';
    g.direction = 'rtl';
    g.textAlign = 'right';

    arLayout.lines.forEach((line, lIdx) => {
      const ly = curY + lIdx * arLineH + arLineH / 2;
      let cursorX = W / 2 + line.width / 2;

      line.tokens.forEach(tok => {
        const isCurrent = isCurrentlyReciting && tok.idx === activeWordIdx;
        const isPassed = passedAll || (isCurrentlyReciting && tok.idx < activeWordIdx);

        g.save();
        if(isCurrent){
          g.shadowColor = accent.activeGlow;
          g.shadowBlur = 24;
          g.fillStyle = accent.activeWord;
          // Slight subtle scale emphasis centered on the active word
          const wordMidX = cursorX - tok.w / 2;
          g.translate(wordMidX, ly);
          g.scale(1.045, 1.045);
          g.translate(-wordMidX, -ly);
        } else if(isPassed){
          g.fillStyle = accent.passedWord;
        } else if(isCurrentlyReciting){
          g.fillStyle = accent.upcomingWord;
        } else {
          // Idle / pause frame: crisp full luminous Arabic
          g.fillStyle = '#f8f7f4';
        }
        g.fillText(tok.text, cursorX, ly);
        g.restore();

        cursorX -= tok.w + arLayout.spaceW;
      });
    });
    g.restore();

    curY += arBlockH + gapArToTr;

    // --- DRAW 2: ENGLISH TRANSLITERATION ---
    if(trLayout.lines.length){
      g.save();
      g.font = trFontSpec(trLayout.fontSize);
      g.textBaseline = 'middle';
      g.textAlign = 'left';

      const totalTrWords = trLayout.lines.reduce((acc, l) => acc + l.tokens.length, 0) || 1;
      const trActiveIdx = reciteFrac >= 0
        ? Math.min(totalTrWords - 1, Math.floor(reciteFrac * totalTrWords))
        : -1;

      trLayout.lines.forEach((line, lIdx) => {
        const ly = curY + lIdx * trLineH + trLineH / 2;
        let lx = W / 2 - line.width / 2;
        line.tokens.forEach(tok => {
          const isCur = isCurrentlyReciting && tok.idx === trActiveIdx;
          const isPass = passedAll || (isCurrentlyReciting && tok.idx < trActiveIdx);
          if(isCur){
            g.fillStyle = accent.translitActive;
          } else if(isPass || !isCurrentlyReciting){
            g.fillStyle = '#e5e7eb';
          } else {
            g.fillStyle = 'rgba(229, 231, 235, 0.50)';
          }
          g.fillText(tok.text, lx, ly);
          lx += tok.w + trLayout.spaceW;
        });
      });
      g.restore();
      curY += trBlockH + gapTrToMn;
    }

    // --- DRAW 3: ENGLISH MEANING ---
    if(mnLayout.lines.length){
      g.save();
      g.font = mnFontSpec(mnLayout.fontSize);
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillStyle = '#c4c7ce';
      mnLayout.lines.forEach((line, lIdx) => {
        const ly = curY + lIdx * mnLineH + mnLineH / 2;
        const txt = line.tokens.map(t => t.text).join(' ');
        g.fillText(txt, W / 2, ly);
      });
      g.restore();
    }

    // --- DRAW 4: BOTTOM PAGE NAME + LOGO + OPTIONAL SUBTITLE (strictly English/Arabic) ---
    if(QD.showBrand){
      const brandClean = stripBengali(QD.brandName);
      const subClean = stripBengali(QD.brandSub);
      const hasLogo = Boolean(QD.logoImg || QD.showDefaultEmblem);

      if(brandClean || subClean || hasLogo){
        const brandY = subClean ? 1712 : 1732;
        if(QD.logoImg){
          const maxLogo = 74;
          const ratio = Math.min(maxLogo / QD.logoImg.width, maxLogo / QD.logoImg.height);
          const lw = QD.logoImg.width * ratio;
          const lh = QD.logoImg.height * ratio;
          g.save();
          // Soft rounded clip if square photo uploaded
          const lx = W / 2 - lw / 2;
          const ly = brandY - 62 - lh / 2;
          g.beginPath();
          g.roundRect(lx, ly, lw, lh, 14);
          g.clip();
          g.drawImage(QD.logoImg, lx, ly, lw, lh);
          g.restore();
        } else if(QD.showDefaultEmblem){
          drawDefaultEmblem(g, W / 2, brandY - 56, accent.emblem);
        }

        if(brandClean){
          g.save();
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = `600 40px 'Cormorant Garamond', Georgia, serif`;
          g.fillStyle = '#f3f4f6';
          g.fillText(brandClean, W / 2, brandY);
          g.restore();
        }

        if(subClean){
          g.save();
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.font = `400 22px 'Cormorant Garamond', Georgia, serif`;
          g.fillStyle = 'rgba(209, 213, 219, 0.56)';
          if('letterSpacing' in g) g.letterSpacing = '1.2px';
          g.fillText(subClean, W / 2, brandY + 38);
          if('letterSpacing' in g) g.letterSpacing = '0px';
          g.restore();
        }
      }
    }
  }

  function renderQdFrame(t){
    if(!ctx) return;

    if(!QD.timeline || !QD.timeline.sections.length){
      const first = QD.items[0] || SHORT_DUA_PRESETS[0].items[0];
      const previewSec = {
        index: 0,
        isDua: QD.mode === 'short_dua',
        reps: effectiveReps(),
        item: {
          arabic: first.arabic || '',
          transliteration: stripBengali(first.transliteration),
          meaning: stripBengali(first.meaning),
          ref: stripBengali(first.ref || '')
        },
        wordIntervals: [],
        runs: []
      };
      drawSectionToCtx(ctx, previewSec, 0);
      return;
    }

    const sections = QD.timeline.sections;
    const clampedT = clamp(t, 0, QD.dur);
    let secIdx = sections.findIndex(s => clampedT >= s.start && clampedT < s.end);
    if(secIdx < 0) secIdx = sections.length - 1;
    const sec = sections[secIdx];

    // Smooth cross-fade between verses / distinct Duas
    const fadeDur = 0.42;
    const timeToEnd = sec.end - clampedT;
    if(secIdx < sections.length - 1 && timeToEnd < fadeDur){
      const p = easeInOutCubic(1 - timeToEnd / fadeDur);
      drawSectionToCtx(ctx, sec, clampedT);

      if(!transitionCanvas){
        transitionCanvas = document.createElement('canvas');
        transitionCanvas.width = W; transitionCanvas.height = H;
        transitionCtx = transitionCanvas.getContext('2d');
      }
      const nextSec = sections[secIdx + 1];
      drawSectionToCtx(transitionCtx, nextSec, nextSec.start);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.drawImage(transitionCanvas, 0, 0);
      ctx.restore();
      return;
    }

    drawSectionToCtx(ctx, sec, clampedT);
  }

  function renderPreviewNow(){
    if(QD.timeline && QD.timeline.sections && QD.timeline.sections.length){
      const valid = QD.items.filter(it => (it.arabic || '').trim().length > 0);
      QD.timeline.sections.forEach((sec, idx) => {
        const live = valid[idx];
        if(live){
          sec.item.transliteration = stripBengali(live.transliteration);
          sec.item.meaning = stripBengali(live.meaning);
          sec.item.ref = stripBengali(live.ref || '');
        }
      });
    }
    renderQdFrame(QD.timeline ? curTime() : 0);
  }

  /* ===================================================================
     10. PLAYBACK & 1080x1920 MP4/WEBM EXPORT
  =================================================================== */
  function curTime(){
    return QD.playing ? QD.ac.currentTime - QD.playStart + QD.playOffset : QD.playOffset;
  }

  function updateTime(t){
    if($('qdTimeLbl')) $('qdTimeLbl').textContent = B.fmt(t) + ' / ' + B.fmt(QD.dur);
    if($('qdSeek') && QD.dur > 0) $('qdSeek').value = Math.round(clamp(t / QD.dur) * 1000);
  }

  function startPlay(){
    if(!QD.timeline || !QD.audioBuf) return;
    if(!QD.ac) QD.ac = new (window.AudioContext || window.webkitAudioContext)();
    QD.ac.resume();
    if(QD.playOffset >= QD.dur - 0.05) QD.playOffset = 0;
    QD.src = QD.ac.createBufferSource();
    QD.src.buffer = QD.audioBuf;
    QD.src.connect(QD.ac.destination);
    QD.playStart = QD.ac.currentTime + 0.05;
    QD.src.start(QD.playStart, QD.playOffset);
    QD.playing = true;
    if($('btnQdPlay')) $('btnQdPlay').textContent = '❚❚ থামাও';

    const loop = () => {
      if(!QD.playing) return;
      const t = curTime();
      renderQdFrame(Math.max(0, t));
      updateTime(t);
      if(t >= QD.dur){
        stopPlay();
        QD.playOffset = 0;
        renderQdFrame(0);
        updateTime(0);
        return;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  function stopPlay(){
    if(!QD.playing) return;
    QD.playOffset = Math.min(QD.dur, curTime());
    try{ QD.src.stop(); }catch(_){}
    QD.playing = false;
    if($('btnQdPlay')) $('btnQdPlay').textContent = '▶ চালাও';
  }

  async function exportQdVideo(){
    if(!QD.timeline || !QD.audioBuf) return;
    stopPlay();
    const mime = B.pickMime();
    if(!mime){
      alert('এই ব্রাউজারে ভিডিও রেকর্ড করা যায় না। Chrome ব্যবহার করুন।');
      return;
    }

    const btn = $('btnQdExport');
    const playBtn = $('btnQdPlay');
    const bar = $('qdExportBar');
    btn.disabled = true;
    if(playBtn) playBtn.disabled = true;
    if(bar) bar.style.display = 'block';

    const ac = new (window.AudioContext || window.webkitAudioContext)();
    await ac.resume();
    const dest = ac.createMediaStreamDestination();
    const src = ac.createBufferSource();
    src.buffer = QD.audioBuf;
    src.connect(dest);
    const muteGain = ac.createGain();
    muteGain.gain.value = 0;
    src.connect(muteGain);
    muteGain.connect(ac.destination);

    const vstream = canvas.captureStream(FPS);
    const stream = new MediaStream([...vstream.getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12000000, audioBitsPerSecond: 192000 });
    const chunks = [];
    rec.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
    const done = new Promise(res => { rec.onstop = res; });

    renderQdFrame(0);
    rec.start(500);
    const t0 = ac.currentTime + 0.25;
    src.start(t0);

    await new Promise(res => {
      let finished = false;
      const loop = () => {
        if(finished) return;
        const t = ac.currentTime - t0;
        renderQdFrame(Math.max(0, t));
        const pct = clamp(t / QD.dur);
        if(bar && bar.firstElementChild) bar.firstElementChild.style.width = (pct * 100) + '%';
        btn.textContent = 'এক্সপোর্ট হচ্ছে... ' + Math.round(pct * 100) + '%';
        if(t >= QD.dur + 0.25){ finished = true; res(); return; }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });

    rec.stop();
    await done;
    try{ await ac.close(); }catch(_){}

    const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime.split(';')[0] });
    const safeName = (QD.meta.title || 'quran_dua_reel').replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '_') + '.' + ext;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();

    if($('qdExportInfo')){
      $('qdExportInfo').textContent = /avc1/.test(mime)
        ? '✓ MP4 (H.264) ডাউনলোড হয়েছে। সরাসরি ফেসবুক, ইনস্টাগ্রাম আর টিকটকে আপলোড করা যাবে।'
        : ext === 'mp4'
          ? '✓ MP4 ডাউনলোড হয়েছে। কোনো অ্যাপ আপলোড না নিলে Chrome আপডেট করে আবার এক্সপোর্ট করুন।'
          : '✓ WebM ডাউনলোড হয়েছে। ফেসবুকে চলবে; ইনস্টাগ্রাম/টিকটকের জন্য Chrome ব্যবহার করুন।';
    }
    btn.disabled = false;
    btn.textContent = '⬇ এক্সপোর্ট ও ডাউনলোড';
    if(playBtn) playBtn.disabled = false;
    renderQdFrame(0);
  }

  /* ===================================================================
     11. EVENT WIRING & BOOT
  =================================================================== */
  function startIdleLoop(){
    if(QD.idleRaf) return;
    const tick = () => {
      if(B.isActiveStudio('quran') && !QD.timeline){
        renderQdFrame(0);
      }
      QD.idleRaf = requestAnimationFrame(tick);
    };
    QD.idleRaf = requestAnimationFrame(tick);
  }

  function wireEvents(){
    const seg = $('qdModeSeg');
    if(seg){
      seg.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => {
          const next = btn.dataset.qmode === 'ayah_surah' ? 'ayah_surah' : 'short_dua';
          if(next === QD.mode) return;
          QD.mode = next;
          B.lsSet('rms_qd_mode', QD.mode);
          syncModeUI();
          loadPresetPack(QD.mode === 'short_dua' ? QD.shortPresetIdx : QD.ayahPresetIdx);
        };
      });
    }

    const repSel = $('qdReps');
    const customRep = $('qdCustomReps');
    if(repSel){
      const presets = ['0', '7', '10', '33', '50', '100'];
      if(presets.includes(String(QD.reps))){
        repSel.value = String(QD.reps);
      } else {
        repSel.value = 'custom';
        if(customRep) customRep.value = String(QD.reps);
      }
      repSel.onchange = e => {
        if(e.target.value === 'custom'){
          if($('qdCustomRepsWrap')) $('qdCustomRepsWrap').style.display = '';
          const v = Math.max(1, Math.min(300, parseInt(customRep?.value || '33', 10) || 33));
          QD.reps = v;
        } else {
          if($('qdCustomRepsWrap')) $('qdCustomRepsWrap').style.display = 'none';
          QD.reps = Math.max(0, parseInt(e.target.value, 10) || 0);
        }
        B.lsSet('rms_qd_reps', String(QD.reps));
        invalidateBuiltReel();
        syncModeUI();
        renderPreviewNow();
      };
    }
    if(customRep){
      customRep.oninput = e => {
        const v = Math.max(1, Math.min(300, parseInt(e.target.value, 10) || 1));
        QD.reps = v;
        B.lsSet('rms_qd_reps', String(QD.reps));
        invalidateBuiltReel();
        syncModeUI();
        renderPreviewNow();
      };
    }

    if($('qdDuaCount')){
      $('qdDuaCount').onchange = () => {
        if(QD.mode !== 'short_dua') return;
        const want = parseInt($('qdDuaCount').value, 10) || 1;
        if(QD.items.length > want){
          QD.items = QD.items.slice(0, want);
        } else if(QD.items.length < want){
          let safety = 0;
          while(QD.items.length < want && safety < 10){
            const pack = SHORT_DUA_PRESETS[(QD.shortPresetIdx + safety) % SHORT_DUA_PRESETS.length];
            const srcIt = pack.items[QD.items.length % pack.items.length];
            if(srcIt) QD.items.push({ ...srcIt });
            safety++;
          }
        }
        invalidateBuiltReel();
        renderItemList();
        renderPreviewNow();
      };
    }

    if($('btnQdGenPack')) $('btnQdGenPack').onclick = generateAiContent;
    if($('btnQdPreset')) $('btnQdPreset').onclick = () => {
      const idx = QD.mode === 'short_dua' ? QD.shortPresetIdx + 1 : QD.ayahPresetIdx + 1;
      loadPresetPack(idx);
    };
    if($('btnQdAddItem')){
      $('btnQdAddItem').onclick = () => {
        if(QD.items.length >= 10){ alert('সর্বোচ্চ ১০টি আইটেম যোগ করা যাবে।'); return; }
        QD.items.push(QD.mode === 'short_dua'
          ? { arabic: 'أَسْتَغْفِرُ اللَّهَ', transliteration: 'Astaghfirullah', meaning: 'I seek forgiveness from Allah.', ref: '' }
          : { arabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', transliteration: "Alhamdu lillahi Rabbil-'alamin", meaning: 'All praise is due to Allah, Lord of the worlds.', ref: 'Al-Fatihah 1:2' }
        );
        invalidateBuiltReel();
        renderItemList();
        renderPreviewNow();
      };
    }

    if($('qdVoice')) $('qdVoice').onchange = e => { QD.voice = e.target.value || 'Charon'; };
    if($('qdAccent')){
      $('qdAccent').value = QD.accent;
      $('qdAccent').onchange = e => {
        QD.accent = e.target.value || 'gold';
        B.lsSet('rms_qd_accent', QD.accent);
        renderPreviewNow();
      };
    }
    if($('qdPause')){
      $('qdPause').onchange = e => { QD.pauseBetween = parseFloat(e.target.value) || 0.42; };
    }
    if($('qdDuration')){
      $('qdDuration').value = QD.targetDuration;
      $('qdDuration').onchange = e => {
        QD.targetDuration = e.target.value || 'auto';
        B.lsSet('rms_qd_duration', QD.targetDuration);
        invalidateBuiltReel();
      };
    }
    if($('qdBgStyle')){
      $('qdBgStyle').value = QD.bgStyle;
      $('qdBgStyle').onchange = e => {
        QD.bgStyle = e.target.value || 'black';
        B.lsSet('rms_qd_bgstyle', QD.bgStyle);
        renderPreviewNow();
      };
    }

    if($('qdShowBrand')){
      $('qdShowBrand').checked = QD.showBrand;
      $('qdShowBrand').onchange = e => {
        QD.showBrand = e.target.checked;
        B.lsSet('rms_qd_show_brand', QD.showBrand ? '1' : '0');
        renderPreviewNow();
      };
    }
    if($('qdShowEmblem')){
      $('qdShowEmblem').checked = QD.showDefaultEmblem;
      $('qdShowEmblem').onchange = e => {
        QD.showDefaultEmblem = e.target.checked;
        B.lsSet('rms_qd_show_emblem', QD.showDefaultEmblem ? '1' : '0');
        renderPreviewNow();
      };
    }
    if($('qdBrandName')){
      $('qdBrandName').value = QD.brandName;
      $('qdBrandName').oninput = e => {
        QD.brandName = stripBengali(e.target.value);
        B.lsSet('rms_qd_brand', QD.brandName);
        renderPreviewNow();
      };
    }
    if($('qdBrandSub')){
      $('qdBrandSub').value = QD.brandSub;
      $('qdBrandSub').oninput = e => {
        QD.brandSub = stripBengali(e.target.value);
        B.lsSet('rms_qd_brand_sub', QD.brandSub);
        renderPreviewNow();
      };
    }

    if($('qdLogoFile')){
      $('qdLogoFile').onchange = e => {
        const file = e.target.files?.[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
          const img = new Image();
          img.onload = () => {
            // Downscale nicely to <= 240px PNG so localStorage remains fast & tiny
            const maxS = 240;
            const sc = Math.min(1, maxS / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * sc));
            c.height = Math.max(1, Math.round(img.height * sc));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const dataUrl = c.toDataURL('image/png');
            QD.logoDataUrl = dataUrl;
            B.lsSet('rms_qd_logo', dataUrl);
            loadLogoImageFromUrl(dataUrl);
          };
          img.src = String(ev.target?.result || '');
        };
        reader.readAsDataURL(file);
        e.target.value = '';
      };
    }
    if($('btnQdClearLogo')){
      $('btnQdClearLogo').onclick = () => {
        QD.logoDataUrl = '';
        QD.logoImg = null;
        B.lsSet('rms_qd_logo', '');
        updateLogoPreviewUI();
        renderPreviewNow();
      };
    }

    if($('qdOptClick')){
      $('qdOptClick').checked = QD.optClick;
      $('qdOptClick').onchange = e => { QD.optClick = e.target.checked; B.lsSet('rms_qd_click', QD.optClick ? '1' : '0'); };
    }
    if($('qdOptChime')){
      $('qdOptChime').checked = QD.optChime;
      $('qdOptChime').onchange = e => { QD.optChime = e.target.checked; B.lsSet('rms_qd_chime', QD.optChime ? '1' : '0'); };
    }
    if($('qdOptReverb')){
      $('qdOptReverb').checked = QD.optReverb;
      $('qdOptReverb').onchange = e => { QD.optReverb = e.target.checked; B.lsSet('rms_qd_reverb', QD.optReverb ? '1' : '0'); };
    }
    if($('qdShowRef')){
      $('qdShowRef').checked = QD.showRef;
      $('qdShowRef').onchange = e => { QD.showRef = e.target.checked; renderPreviewNow(); };
    }

    if($('btnQdBuildVoice')) $('btnQdBuildVoice').onclick = () => buildQuranDuaReel(true);
    if($('btnQdBuildSilent')) $('btnQdBuildSilent').onclick = () => buildQuranDuaReel(false);
    if($('btnQdCopySeo')) $('btnQdCopySeo').onclick = e => B.copyText($('qdSeoBox').textContent, e.target);
    if($('btnQdPlay')) $('btnQdPlay').onclick = () => QD.playing ? stopPlay() : startPlay();
    if($('qdSeek')){
      $('qdSeek').oninput = e => {
        if(!QD.timeline) return;
        const t = (e.target.value / 1000) * QD.dur;
        const was = QD.playing;
        stopPlay();
        QD.playOffset = t;
        renderQdFrame(t);
        updateTime(t);
        if(was) startPlay();
      };
    }
    if($('btnQdExport')) $('btnQdExport').onclick = exportQdVideo;
  }

  window.QD_STUDIO = {
    onApiStateChange: updateButtons,
    onActivate: () => {
      updateButtons();
      syncModeUI();
      renderPreviewNow();
    },
    stopPlay
  };

  /* Boot */
  wireEvents();
  syncModeUI();
  loadLogoImageFromUrl(QD.logoDataUrl);
  updateLogoPreviewUI();
  loadPresetPack(0);
  startIdleLoop();
})();
