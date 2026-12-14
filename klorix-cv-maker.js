// KLORIX TECH — Full-Screen 12-Template A4 CV & Resume Maker Studio
// Features: Fit-to-Screen A4 Preview + Zoom Controls, Complete A-to-Z Editor, Section Show/Hide Toggles,
// Google AI Studio Gemini API Connect (Silent Free-Tier Failover) + Interactive AI CV Chat Box, Photo Upload, Instant Crisp PNG & A4 PDF Export.

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const CV_API_KEY_LS = 'klorix.cvmaker.gemini_key';
const REELS_SHARED_KEY_LS = 'rms_key';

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
function lsDel(k) {
  try {
    localStorage.removeItem(k);
  } catch {}
}

function buildFreeModelPriority(rawModels) {
  const eligible = (rawModels || [])
    .filter((m) => {
      const methods = m.supportedGenerationMethods || [];
      const name = String(m.name || '');
      if (!methods.includes('generateContent')) return false;
      // Silent free-tier Flash / Flash-Lite priority queue: 3.6 -> 3.5 -> 3.1 -> 3 -> 2.5
      if (!/^models\/gemini-(3\.6|3\.5|3\.1|3-|2\.5)/i.test(name)) return false;
      if (!/flash/i.test(name)) return false;
      if (/(pro|tts|image|embedding|aqa|live|audio|transcribe|vision-only|robotics|computer-use|thinking|exp|customtools)/i.test(name)) return false;
      return true;
    })
    .map((m) => String(m.name));

  const tierOf = (n) => {
    if (/gemini-3\.6/i.test(n)) return 0; // 3.6 first
    if (/gemini-3\.5/i.test(n)) return 1; // 3.5 second
    if (/gemini-3\.1/i.test(n)) return 2; // 3.1 flash-lite fallback
    if (/gemini-3-/i.test(n)) return 3; // 3 flash fallback
    if (/gemini-2\.5/i.test(n)) return 4; // 2.5 flash / flash-lite fallback
    return 9;
  };
  const subRank = (n) => {
    const low = n.toLowerCase();
    const isLite = /lite/.test(low);
    const isPreview = /preview|-\d{2}-\d{4}|-\d{3}$/.test(low);
    return (isLite ? 1 : 0) * 10 + (isPreview ? 1 : 0);
  };

  const unique = Array.from(new Set(eligible));
  unique.sort((a, b) => tierOf(a) - tierOf(b) || subRank(a) - subRank(b) || a.localeCompare(b));
  return unique;
}

function parseJsonSafe(text) {
  let t = String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  const i = Math.min(
    ...['{', '['].map((c) => {
      const k = t.indexOf(c);
      return k < 0 ? 1e9 : k;
    }),
  );
  if (i < 1e9) t = t.slice(i);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (end > 0) t = t.slice(0, end + 1);
  try {
    return JSON.parse(t);
  } catch {
    const cleaned = t.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(cleaned);
  }
}

function cleanStr(v, max = 300) {
  return String(v ?? '').trim().slice(0, max);
}

function sanitizeParsedCv(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const arr = (val) => (Array.isArray(val) ? val : []);
  return {
    name: cleanStr(src.name, 100),
    title: cleanStr(src.title, 120),
    phone: cleanStr(src.phone, 50),
    email: cleanStr(src.email, 140),
    address: cleanStr(src.address, 260),
    web: cleanStr(src.web, 220),
    about: cleanStr(src.about, 900),
    core: arr(src.core)
      .slice(0, 12)
      .map((o) => ({ n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 140) }))
      .filter((o) => o.n),
    projects: arr(src.projects)
      .slice(0, 8)
      .map((o) => ({
        n: cleanStr(o?.n || o?.name || o?.title, 140),
        d: cleanStr(Array.isArray(o?.d) ? o.d.join('\n') : o?.d || o?.desc || o?.description, 650),
      }))
      .filter((o) => o.n || o.d),
    tech: arr(src.tech)
      .slice(0, 8)
      .map((o) => ({
        n: cleanStr(o?.n || o?.category || o?.name, 120),
        d: cleanStr(Array.isArray(o?.d) ? o.d.join(', ') : o?.d || o?.items || o?.skills, 400),
      }))
      .filter((o) => o.n || o.d),
    edu: arr(src.edu)
      .slice(0, 8)
      .map((o) => ({
        deg: cleanStr(o?.deg || o?.degree, 120),
        inst: cleanStr(o?.inst || o?.institution || o?.school, 180),
        period: cleanStr(o?.period || o?.year, 50),
        note: cleanStr(o?.note || o?.gpa || o?.cgpa || o?.result, 140),
      }))
      .filter((o) => o.deg || o.inst),
    exp: arr(src.exp)
      .slice(0, 8)
      .map((o) => ({
        role: cleanStr(o?.role || o?.title || o?.position, 120),
        org: cleanStr(o?.org || o?.co || o?.company || o?.organization, 160),
        period: cleanStr(o?.period || o?.duration, 60),
        desc: cleanStr(Array.isArray(o?.desc) ? o.desc.join('\n') : o?.desc || o?.description, 650),
      }))
      .filter((o) => o.role || o.org),
    skills: arr(src.skills)
      .slice(0, 10)
      .map((o) => ({
        n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 80),
        l: Math.max(10, Math.min(100, Math.round(Number(o?.l ?? o?.p ?? o?.level ?? 75) || 75))),
      }))
      .filter((o) => o.n),
    langs: arr(src.langs)
      .slice(0, 8)
      .map((o) => ({
        n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 60),
        l: cleanStr(o?.l || o?.level || '', 60),
      }))
      .filter((o) => o.n),
    certs: arr(src.certs)
      .slice(0, 10)
      .map((o) => ({ n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name || o?.title, 180) }))
      .filter((o) => o.n),
    refs: arr(src.refs)
      .slice(0, 5)
      .map((o) => ({
        n: cleanStr(o?.n || o?.name, 100),
        t: cleanStr(o?.t || o?.title || o?.contact || o?.details, 220),
      }))
      .filter((o) => o.n || o.t),
  };
}

function summarizeCvCounts(cv) {
  const parts = [];
  if (cv.name) parts.push('ব্যক্তিগত তথ্য');
  if (cv.about) parts.push('Summary');
  if (cv.edu?.length) parts.push(`${cv.edu.length}টি শিক্ষা`);
  if (cv.exp?.length) parts.push(`${cv.exp.length}টি অভিজ্ঞতা`);
  if (cv.projects?.length) parts.push(`${cv.projects.length}টি প্রজেক্ট`);
  const skillCnt = (cv.core?.length || 0) + (cv.skills?.length || 0) + (cv.tech?.length || 0);
  if (skillCnt) parts.push('দক্ষতা');
  if (cv.certs?.length) parts.push(`${cv.certs.length}টি সার্টিফিকেট`);
  return parts.length
    ? `✓ আপনার সিভি সুন্দরভাবে সাজানো হয়েছে (${parts.join(', ')})। চাইলে চ্যাট করে আরও কিছু যোগ বা পরিবর্তন করতে পারেন।`
    : '✓ সিভির তথ্য আপডেট করা হয়েছে!';
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TPL = [
  ['t1', 'Slate', '#5fb3d9', 0],
  ['t2', 'Ring', '#f58634', 0],
  ['t3', 'Navy', '#0b2a7a', 0],
  ['t4', 'Banner', '#f5a000', 0],
  ['t5', 'Timeline', '#e0a41a', 0],
  ['t6', 'Diagonal', '#f2a900', 0],
  ['t7', 'Wave', '#f2a900', 0],
  ['t8', 'Clean', '#0f766e', 0],
  ['t9', 'ATS Classic', '#1e3a8a', 1],
  ['t10', 'ATS Photo', '#0f4c81', 1],
  ['t11', 'ATS Modern', '#0f766e', 1],
  ['t12', 'ATS Exec', '#334155', 1],
];

const TH = {
  t1: 'linear-gradient(90deg,#2f3a4f 34%,#fff 34%)',
  t2: 'radial-gradient(circle at 20% 24%,#f58634 0 19%,transparent 20%),linear-gradient(90deg,#262626 34%,#fff 34%)',
  t3: 'linear-gradient(135deg,#0b2a7a 0 28%,#fff 28%)',
  t4: 'linear-gradient(180deg,#f5a000 0 25%,#fff 25%),linear-gradient(90deg,#fff 66%,#2b2b2b 66%)',
  t5: 'linear-gradient(90deg,#2c2c2e 34%,#fff 34% 40%,#e0a41a 40% 43%,#fff 43%)',
  t6: 'linear-gradient(135deg,#f2a900 0 22%,#2b2b2b 22% 36%,#fff 36%)',
  t7: 'linear-gradient(90deg,#2b2b2b 34%,#fff 34%)',
  t8: 'linear-gradient(90deg,#eef1f5 34%,#fff 34%)',
  t9: 'linear-gradient(180deg,#fff 0 20%,#1e3a8a 20% 24%,#fff 24% 48%,#e2e8f0 48% 52%,#fff 52% 74%,#e2e8f0 74% 78%,#fff 78%)',
  t10: 'radial-gradient(circle at 80% 18%,#0f4c81 0 13%,transparent 14%),linear-gradient(180deg,#fff 0 32%,#0f4c81 32% 36%,#fff 36% 64%,#e2e8f0 64% 68%,#fff 68%)',
  t11: 'linear-gradient(180deg,#0f766e 0 14%,#fff 14% 42%,#ccfbf1 42% 52%,#fff 52% 76%,#ccfbf1 76% 86%,#fff 86%)',
  t12: 'radial-gradient(circle at 20% 18%,#334155 0 12%,transparent 13%),linear-gradient(180deg,#f1f5f9 0 32%,#334155 32% 36%,#fff 36% 66%,#e2e8f0 66% 70%,#fff 70%)',
};

const DEFAULT_SHOW = {
  photo: true,
  about: true,
  core: true,
  projects: true,
  tech: true,
  edu: true,
  exp: true,
  skills: true,
  langs: true,
  certs: true,
  refs: true,
};

const SECTION_TOGGLE_LABELS = [
  ['photo', 'ছবি (Photo)'],
  ['about', 'Summary'],
  ['core', 'Core Skills'],
  ['projects', 'Projects'],
  ['tech', 'Tech Skills'],
  ['edu', 'Education'],
  ['exp', 'Experience'],
  ['skills', 'Skill Bars'],
  ['langs', 'Languages'],
  ['certs', 'Certificates'],
  ['refs', 'References'],
];

const SAMPLE = {
  tpl: 't3',
  accent: '#0b2a7a',
  photo: '',
  fontScale: 'auto',
  show: { ...DEFAULT_SHOW },
  name: 'Ariful Islam',
  title: 'Digital Marketing & Operations Executive',
  phone: '+880 1700-000000',
  email: 'ariful.islam@example.com',
  address: 'House 14, Road 6, Dhanmondi, Dhaka-1209',
  web: 'linkedin.com/in/ariful-islam-example',
  about:
    'Results-driven business graduate with hands-on experience in digital campaign coordination, client communication, spreadsheet reporting, and operations support. Skilled in turning structured data into clear weekly insights and consistent multi-channel growth.',
  core: [
    { n: 'Digital Campaign Planning & Tracking' },
    { n: 'Business Operations & Client Support' },
    { n: 'KPI Dashboards & Excel Reporting' },
    { n: 'Brand Content & Market Research' },
  ],
  projects: [
    {
      n: 'E-Commerce Funnel & Growth Analytics',
      d: 'Audited product landing pages and structured weekly conversion tracking sheets.\nAnalyzed campaign ROAS and audience retention metrics to improve ad efficiency.',
    },
    {
      n: 'Automated Sales & Inventory Tracker',
      d: 'Built dynamic reporting templates using PivotTables, XLOOKUP, and live dashboards.\nReduced manual weekly reconciliation time by organizing raw order datasets.',
    },
  ],
  tech: [
    {
      n: 'Analytics & Productivity',
      d: 'Excel (PivotTables, XLOOKUP), Google Sheets, PowerPoint, GA4',
    },
    {
      n: 'Marketing & Design',
      d: 'Meta Business Suite, Google Ads, Canva, Notion',
    },
  ],
  edu: [
    { deg: 'MBA in Marketing', inst: 'Example University, Dhaka', period: '2023', note: 'CGPA: 3.65 / 4.00' },
    { deg: 'BBA in Management', inst: 'Example University, Dhaka', period: '2022', note: 'CGPA: 3.58 / 4.00' },
    { deg: 'HSC (Business Studies)', inst: 'Dhaka Model College', period: '2018', note: 'GPA: 4.83 / 5.00' },
  ],
  exp: [
    {
      role: 'Junior Marketing & Operations Executive',
      org: 'BrightWave Digital Ltd., Dhaka',
      period: '2023 – Present',
      desc: 'Coordinated social media & lead-generation campaigns for 12+ SME clients.\nPrepared weekly performance reports in Excel & Google Sheets for management.\nAssisted creative and sales teams with timely project delivery and onboarding.',
    },
  ],
  skills: [
    { n: 'Excel & Google Sheets', l: 90 },
    { n: 'Digital Campaign Strategy', l: 86 },
    { n: 'Client Communication', l: 88 },
    { n: 'Canva & Presentations', l: 84 },
  ],
  langs: [
    { n: 'Bengali', l: 'Native' },
    { n: 'English', l: 'Fluent (Written & Spoken)' },
  ],
  certs: [
    { n: 'Google Digital Marketing & E-Commerce (2024)' },
  ],
  refs: [],
};

const BLANK_CV = {
  tpl: 't3',
  accent: '#0b2a7a',
  photo: '',
  fontScale: 'auto',
  show: { ...DEFAULT_SHOW },
  name: '',
  title: '',
  phone: '',
  email: '',
  address: '',
  web: '',
  about: '',
  core: [],
  projects: [],
  tech: [],
  edu: [],
  exp: [],
  skills: [],
  langs: [],
  certs: [],
  refs: [],
};

const LS = {
  core: ['মূল দক্ষতা (Core Skills)', [['n', 'দক্ষতা']], { n: '' }],
  projects: [
    'একাডেমিক ও প্রজেক্টসমূহ (Projects)',
    [
      ['n', 'প্রজেক্টের নাম'],
      ['d', 'বিবরণ (প্রতি লাইনে একটি পয়েন্ট)', 'ta'],
    ],
    { n: '', d: '' },
  ],
  tech: [
    'টেকনিক্যাল ও সফটওয়্যার স্কিল',
    [
      ['n', 'ক্যাটাগরি'],
      ['d', 'স্কিলসমূহ', 'ta'],
    ],
    { n: '', d: '' },
  ],
  edu: [
    'শিক্ষাগত যোগ্যতা (Education)',
    [
      ['deg', 'ডিগ্রি / বিষয়'],
      ['inst', 'প্রতিষ্ঠান'],
      ['period', 'সাল / সময়'],
      ['note', 'ফলাফল / নোট'],
    ],
    { deg: '', inst: '', period: '', note: '' },
  ],
  exp: [
    'কাজের অভিজ্ঞতা (Experience)',
    [
      ['role', 'পদবি'],
      ['org', 'প্রতিষ্ঠান'],
      ['period', 'সময়'],
      ['desc', 'বিবরণ', 'ta'],
    ],
    { role: '', org: '', period: '', desc: '' },
  ],
  skills: [
    'দক্ষতা লেভেলসহ (Skill Bars)',
    [
      ['n', 'দক্ষতার নাম'],
      ['l', 'লেভেল', 'r'],
    ],
    { n: '', l: 75 },
  ],
  langs: [
    'ভাষা (Languages)',
    [
      ['n', 'ভাষা'],
      ['l', 'দক্ষতা (যেমন: Fluent / Native)'],
    ],
    { n: '', l: '' },
  ],
  certs: ['সার্টিফিকেট (Certifications)', [['n', 'সার্টিফিকেটের নাম']], { n: '' }],
  refs: [
    'রেফারেন্স (References)',
    [
      ['n', 'নাম'],
      ['t', 'পদবি ও যোগাযোগ'],
    ],
    { n: '', t: '' },
  ],
};

// Inject scoped CV Studio styles & Google Fonts once
let stylesInjected = false;
function ensureCvAssets() {
  if (!document.getElementById('kxcv-google-fonts')) {
    const link = document.createElement('link');
    link.id = 'kxcv-google-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&family=Poppins:wght@400;500;600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }
  if (stylesInjected) return;
  stylesInjected = true;

  const st = document.createElement('style');
  st.id = 'kxcv-studio-styles';
  st.textContent = `
    body.klorix-cv-fullscreen footer { display: none !important; }
    body.klorix-cv-fullscreen #floating-whatsapp-btn { display: none !important; }
    body.klorix-cv-fullscreen { overflow: hidden; }
    body.klorix-cv-fullscreen #app-view-root { min-height: 0 !important; }

    #kxcv-studio {
      position: fixed;
      top: 64px;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 30;
      display: grid;
      grid-template-columns: 440px 1fr;
      background: var(--kx-bg, #eef0f4);
      font-family: 'Hind Siliguri', 'Poppins', 'Inter', sans-serif;
    }
    @media (min-width: 640px) {
      #kxcv-studio { top: 72px; }
    }
    #kxcv-side {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
      border-right: 1px solid var(--kx-border, #d9dde5);
      background: var(--kx-card, #ffffff);
    }
    #kxcv-side-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 14px 16px 28px;
      overscroll-behavior: contain;
    }
    #kxcv-right {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-width: 0;
      overflow: hidden;
      background: radial-gradient(circle at 50% 25%, rgba(14,165,233,0.06), transparent 60%), var(--kx-bg, #e8edf5);
    }
    html.dark #kxcv-right {
      background: radial-gradient(circle at 50% 25%, rgba(0,210,255,0.07), transparent 60%), #070d1f;
    }
    #kxcv-stage {
      flex: 1;
      min-height: 0;
      overflow: auto;
      padding: 16px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
    }
    #kxcv-stage.is-fit {
      align-items: center;
      overflow: hidden;
      padding: 10px;
    }
    #kxcv-box {
      position: relative;
      flex: none;
    }
    #kxcv-sheet {
      transform-origin: 0 0;
      position: absolute;
      left: 0;
      top: 0;
      box-shadow: 0 14px 44px rgba(10, 20, 45, 0.24);
      border-radius: 2px;
    }
    html.dark #kxcv-sheet {
      box-shadow: 0 18px 54px rgba(0, 0, 0, 0.65);
    }

    /* Accordion & form elements inside #kxcv-side */
    #kxcv-side details.kxcv-acc {
      border: 1px solid var(--kx-border, #d9dde5);
      border-radius: 12px;
      margin-bottom: 10px;
      background: var(--kx-card, #fff);
      overflow: hidden;
    }
    #kxcv-side details.kxcv-acc > summary {
      cursor: pointer;
      padding: 10px 14px;
      font-weight: 700;
      font-size: 13px;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--kx-text, #1d2433);
      user-select: none;
    }
    #kxcv-side details.kxcv-acc > summary::-webkit-details-marker { display: none; }
    #kxcv-side details.kxcv-acc > summary::after {
      content: "+";
      font-size: 16px;
      font-weight: 600;
      color: var(--kx-subtle, #64748b);
    }
    #kxcv-side details.kxcv-acc[open] > summary::after { content: "−"; }
    #kxcv-side .kxcv-bd {
      padding: 4px 14px 14px;
      border-top: 1px solid var(--kx-border, rgba(148,163,184,0.2));
    }
    #kxcv-side label.kxcv-lbl {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: var(--kx-subtle, #64748b);
      margin: 9px 0 3px;
    }
    #kxcv-side input.kxcv-inp,
    #kxcv-side textarea.kxcv-inp,
    #kxcv-side select.kxcv-inp {
      width: 100%;
      border: 1px solid var(--kx-input-border, #cbd5e1);
      border-radius: 8px;
      padding: 7px 10px;
      font: 12.5px/1.45 'Hind Siliguri','Poppins',sans-serif;
      color: var(--kx-text, #0f172a);
      background: var(--kx-input-bg, #ffffff);
    }
    #kxcv-side textarea.kxcv-inp { min-height: 62px; resize: vertical; }
    #kxcv-side input.kxcv-inp:focus,
    #kxcv-side textarea.kxcv-inp:focus,
    #kxcv-side select.kxcv-inp:focus {
      outline: none;
      border-color: #0284c7;
      box-shadow: 0 0 0 2px rgba(2,132,199,0.18);
    }
    #kxcv-side .kxcv-row {
      border: 1px dashed var(--kx-border, #cbd5e1);
      border-radius: 10px;
      padding: 6px 10px 10px;
      margin-top: 9px;
      position: relative;
      background: var(--kx-card-alt, rgba(248,250,252,0.7));
    }
    #kxcv-side .kxcv-del {
      position: absolute;
      right: 6px;
      top: 6px;
      border: 0;
      background: rgba(239,68,68,0.14);
      color: #dc2626;
      border-radius: 6px;
      width: 24px;
      height: 24px;
      cursor: pointer;
      font-size: 15px;
      line-height: 24px;
      text-align: center;
      font-weight: 700;
    }
    html.dark #kxcv-side .kxcv-del { color: #f87171; background: rgba(239,68,68,0.2); }
    #kxcv-side .kxcv-add {
      margin-top: 10px;
      width: 100%;
      padding: 8px;
      border: 1px dashed #0284c7;
      color: #0284c7;
      background: rgba(2,132,199,0.07);
      border-radius: 8px;
      cursor: pointer;
      font: 600 12px/1.2 'Hind Siliguri','Poppins',sans-serif;
    }
    html.dark #kxcv-side .kxcv-add { color: #00D2FF; border-color: rgba(0,210,255,0.5); background: rgba(0,210,255,0.08); }

    #kxcv-side .kxcv-tpl {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-top: 6px;
    }
    #kxcv-side .kxcv-tpl button {
      border: 2px solid var(--kx-border, #d9dde5);
      background: var(--kx-card, #fff);
      color: var(--kx-text, #0f172a);
      border-radius: 8px;
      padding: 4px 2px 5px;
      cursor: pointer;
      font: 600 10.5px/1.2 'Poppins',sans-serif;
      position: relative;
      transition: border-color .15s ease, transform .12s ease;
    }
    #kxcv-side .kxcv-tpl button.on {
      border-color: #ea580c;
      background: rgba(234,88,12,0.08);
    }
    #kxcv-side .kxcv-tpl i {
      display: block;
      height: 44px;
      border-radius: 4px;
      margin-bottom: 3px;
      border: 1px solid rgba(148,163,184,0.35);
    }
    #kxcv-side .kxcv-tpl .bdg {
      position: absolute;
      top: 3px;
      right: 3px;
      background: #10b981;
      color: #fff;
      font-size: 7.5px;
      font-weight: 700;
      padding: 1px 4px;
      border-radius: 3px;
      letter-spacing: .3px;
    }

    /* AI Chat Box inside #kxcv-side */
    #kxcv-chat-log {
      max-height: 170px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding: 8px;
      border-radius: 10px;
      border: 1px solid var(--kx-border, #d9dde5);
      background: var(--kx-card-alt, rgba(248,250,252,0.8));
      overscroll-behavior: contain;
    }
    html.dark #kxcv-chat-log {
      background: rgba(8, 16, 36, 0.72);
    }
    .kxcv-msg {
      max-width: 92%;
      padding: 7px 10px;
      border-radius: 10px;
      font-size: 11.5px;
      line-height: 1.48;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .kxcv-msg-ai {
      align-self: flex-start;
      background: var(--kx-card, #ffffff);
      border: 1px solid var(--kx-border, #e2e8f0);
      color: var(--kx-text, #0f172a);
      border-bottom-left-radius: 3px;
    }
    .kxcv-msg-user {
      align-self: flex-end;
      background: #0284c7;
      color: #ffffff;
      border-bottom-right-radius: 3px;
    }
    .kxcv-msg-err {
      align-self: flex-start;
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(239, 68, 68, 0.35);
      color: #b91c1c;
    }
    html.dark .kxcv-msg-err {
      color: #fecaca;
    }

    #kxcv-mobile-tabs { display: none; }
    @media (max-width: 960px) {
      #kxcv-studio {
        display: block;
        bottom: 54px;
      }
      #kxcv-side, #kxcv-right {
        height: 100%;
        width: 100%;
        border: 0;
      }
      #kxcv-studio.mob-edit #kxcv-right { display: none; }
      #kxcv-studio.mob-view #kxcv-side { display: none; }
      #kxcv-mobile-tabs {
        display: flex;
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        height: 54px;
        z-index: 35;
        background: var(--kx-card, #fff);
        border-top: 1px solid var(--kx-border, #d9dde5);
      }
      #kxcv-mobile-tabs button {
        flex: 1;
        border: 0;
        background: transparent;
        font: 700 13px/1 'Hind Siliguri','Poppins',sans-serif;
        color: var(--kx-subtle, #64748b);
        cursor: pointer;
      }
      #kxcv-mobile-tabs button.on {
        color: #ea580c;
        box-shadow: inset 0 3px 0 #ea580c;
      }
    }

    /* ===== SCOPED 12-TEMPLATE A4 CV SHEET (EXACT USER DESIGN) ===== */
    .kx-cv {
      width: 794px;
      min-height: 1123px;
      background: #fff;
      display: grid;
      grid-template-columns: 266px 1fr;
      grid-template-rows: auto 1fr;
      font: 13.5px/1.5 'Poppins','Hind Siliguri',sans-serif;
      color: #1f2937;
      --sb: #2f3a4f;
      --sf: #fff;
      --h: #2f3a4f;
      text-align: left;
    }
    .kx-cv * { box-sizing: border-box; }
    .kx-cv .ph { grid-area: 1/1; background: var(--sb); padding: 32px 0 12px; display: flex; justify-content: center; }
    .kx-cv .hd { grid-area: 1/2; padding: 44px 36px 14px; }
    .kx-cv .sd, .kx-cv .mn { display: flex; flex-direction: column; justify-content: flex-start; font-size: calc(13.5px * var(--k, 1)); }
    .kx-cv .sd { grid-area: 2/1; background: var(--sb); color: var(--sf); padding: 12px 22px 26px; }
    .kx-cv .mn { grid-area: 2/2; padding: 14px 36px 26px; }
    .kx-cv .pic { width: 146px; height: 146px; border-radius: 50%; border: 5px solid var(--a); background: #94a3b8 center/cover no-repeat; display: flex; align-items: center; justify-content: center; font-size: 44px; font-weight: 600; color: #fff; }
    .kx-cv.no-photo .pic { display: none; }
    .kx-cv .hd h1 { font-size: 32px; line-height: 1.1; margin: 0; font-weight: 700; text-transform: uppercase; color: var(--h); }
    .kx-cv .hd p { letter-spacing: 2.5px; text-transform: uppercase; color: var(--a); margin: 8px 0 0; font-size: 12.5px; font-weight: 600; }
    .kx-cv .sec { margin-bottom: 1.25em; }
    .kx-cv .sec:last-child { margin-bottom: 0; }
    .kx-cv .sec h3 { font-size: 1.08em; text-transform: uppercase; letter-spacing: 1.4px; margin: 0 0 .62em; padding-bottom: 4px; border-bottom: 2px solid var(--a); font-weight: 600; }
    .kx-cv .sd .sec h3 { color: var(--sf); }
    .kx-cv .mn .sec h3 { color: var(--h); }
    .kx-cv .it { margin-bottom: .72em; }
    .kx-cv .it:last-child { margin-bottom: 0; }
    .kx-cv .it b { display: block; font-weight: 600; }
    .kx-cv .it i { font-style: normal; color: #555; font-size: .91em; }
    .kx-cv .it p { margin: 2px 0 0; font-size: .95em; white-space: pre-line; }
    .kx-cv .sd .it i { color: inherit; opacity: .82; }
    .kx-cv .bl { position: relative; padding-left: 1.05em; font-size: .95em; margin: .2em 0; word-break: break-word; }
    .kx-cv .bl::before { content: ""; position: absolute; left: .15em; top: .6em; width: .32em; height: .32em; border-radius: 50%; background: var(--a); }
    .kx-cv .ct div { margin-bottom: .46em; font-size: .94em; word-break: break-word; }
    .kx-cv .ct small { display: block; color: var(--a); font-size: .8em; text-transform: uppercase; letter-spacing: .9px; font-weight: 600; }
    .kx-cv .sb { height: .42em; background: rgba(128,128,128,.35); border-radius: 3px; margin-top: 4px; }
    .kx-cv .sb span { display: block; height: 100%; background: var(--a); border-radius: 3px; }
    .kx-cv .about { white-space: pre-line; font-size: .98em; line-height: 1.55; }
    .kx-cv .ic, .kx-cv .shape { display: none; }

    /* t1 rounded corners */
    .kx-cv.t1 .ph { margin-bottom: 14px; border-radius: 0 0 70px 0; }
    .kx-cv.t1 .sd { border-top-right-radius: 60px; padding-top: 24px; }
    .kx-cv.t1 .pic { border-color: #cfd8e3; }

    /* t2 dark + orange */
    .kx-cv.t2 { --sb: #262626; --h: #262626; }
    .kx-cv.t2 .ph { padding: 44px 0 32px; }
    .kx-cv.t2 .pic { border: 0; width: 146px; height: 146px; box-shadow: 0 0 0 7px var(--sb), 0 0 0 14px var(--a); }
    .kx-cv.t2 .sd { padding-top: 16px; }
    .kx-cv.t2 .mn .sec h3 { background: #262626; color: #fff; border: 0; padding: 6px 16px 6px 36px; margin-left: -36px; border-radius: 0 24px 24px 0; }
    .kx-cv.t2 .hd h1 { font-size: 34px; }
    .kx-cv.t2 .mn .it { border-left: 2px solid #d1d5db; padding-left: 14px; margin-left: 4px; }

    /* t3 navy */
    .kx-cv.t3 { --sb: #fff; --sf: #1d2433; --h: var(--a); grid-template-rows: auto auto 1fr; }
    .kx-cv.t3 .ph { grid-area: 1/1; background: #fff; position: relative; padding: 30px 0 28px; overflow: visible; }
    .kx-cv.t3 .hd { grid-area: 2/1; padding: 0 14px 14px 22px; }
    .kx-cv.t3 .sd { grid-area: 3/1; background: #f1f5fd; margin: 4px 10px 16px 8px; border-radius: 12px; padding: 16px 14px 18px 14px; }
    .kx-cv.t3 .mn { grid-area: 1/2/4/3; padding: 38px 34px 28px 22px; }
    .kx-cv.t3 .shape { display: block; position: absolute; left: 0; top: 0; width: 276px; height: 100%; z-index: 0; }
    .kx-cv .shape .n { fill: var(--h); }
    .kx-cv .shape .a { fill: none; stroke: #c7d5f2; stroke-width: 9; stroke-linecap: round; }
    .kx-cv.t3 .pic { position: relative; z-index: 1; width: 204px; height: 204px; border: 6px solid #fff; box-shadow: 0 3px 14px rgba(11,42,122,.28); }
    .kx-cv.t3 .hd h1 { font: 600 29px/1.05 'Oswald','Poppins',sans-serif; letter-spacing: .5px; color: var(--h); }
    .kx-cv.t3 .hd p { color: #667085; letter-spacing: 1.5px; font-size: 10.5px; margin: 5px 0 0; }
    .kx-cv .c3 { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
    .kx-cv .c3 div { display: flex; gap: 9px; align-items: flex-start; font-size: 11.5px; line-height: 1.35; word-break: break-word; }
    .kx-cv .c3 svg { width: 16px; height: 16px; fill: var(--h); flex: none; margin-top: 1px; }
    .kx-cv .c3 b { font-weight: 700; color: #1d2433; }
    .kx-cv.t3 .sec h3 { display: flex; align-items: center; gap: calc(var(--k,1)*9px); background: none; border: 0; padding: 0; margin: 0 0 calc(var(--k,1)*10px); color: var(--h)!important; text-align: left; font: 500 calc(var(--k,1)*18px)/1.05 'Oswald','Poppins',sans-serif; letter-spacing: .4px; }
    .kx-cv.t3 .mn .sec h3 { font-size: calc(var(--k,1)*23px); gap: calc(var(--k,1)*10px); }
    .kx-cv.t3 .ic { display: flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--h); flex: none; width: calc(var(--k,1)*29px); height: calc(var(--k,1)*29px); }
    .kx-cv.t3 .mn .ic { width: calc(var(--k,1)*35px); height: calc(var(--k,1)*35px); }
    .kx-cv.t3 .ic svg { width: 54%; height: 54%; fill: #fff; }
    .kx-cv.t3 .mn .sec > :not(h3) { margin-left: calc(var(--k,1)*45px); }
    .kx-cv.t3 .it b { color: var(--h); }
    .kx-cv.t3 .mn .it i { font-style: italic; }
    .kx-cv.t3 .sb span { background: var(--h); }

    /* t4 banner */
    .kx-cv.t4 { grid-template-columns: 1fr 260px; --sb: #2b2b2b; --h: #fff; }
    .kx-cv.t4 .ph { grid-area: 1/2; }
    .kx-cv.t4 .hd { grid-area: 1/1; background: var(--a); color: #fff; padding-top: 60px; }
    .kx-cv.t4 .hd p { color: #fff; opacity: .9; }
    .kx-cv.t4 .sd { grid-area: 2/2; }
    .kx-cv.t4 .mn { grid-area: 2/1; }
    .kx-cv.t4 .mn .sec h3 { background: var(--a); color: #2b2b2b; border: 0; padding: 5px 14px; letter-spacing: 3px; }
    .kx-cv.t4 .sd .sec h3 { border: 1px solid var(--a); padding: 6px 10px; text-align: center; }

    /* t5 timeline */
    .kx-cv.t5 { --sb: #2c2c2e; --h: #2c2c2e; }
    .kx-cv.t5 .hd h1 { letter-spacing: 2px; font-size: 32px; }
    .kx-cv.t5 .mn .sec h3 { border: 0; border-left: 5px solid var(--a); padding: 2px 0 2px 10px; background: #f3f4f6; }
    .kx-cv.t5 .mn .it { border-left: 2px solid #d1d5db; padding-left: 14px; margin-left: 5px; position: relative; }
    .kx-cv.t5 .mn .it::before { content: ""; position: absolute; left: -6px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: var(--a); }
    .kx-cv.t5 .ph { border-bottom: 6px solid var(--a); }
    .kx-cv.t5 .sd .sec h3 { border-bottom: 1px solid rgba(255,255,255,.3); }

    /* t6 diagonal */
    .kx-cv.t6 { --sb: #2b2b2b; --h: #2b2b2b; }
    .kx-cv.t6 .ph { background: linear-gradient(135deg, var(--a) 0 38%, #2b2b2b 38%); }
    .kx-cv.t6 .pic { border: 5px solid #fff; border-radius: 50% 50% 50% 10px; }
    .kx-cv.t6 .hd { background: #f1f1f1; border-left: 6px solid var(--a); margin: 44px 0 10px; padding: 18px 28px; }
    .kx-cv.t6 .hd p { color: #666; }
    .kx-cv.t6 .sd .sec h3 { border: 0; border-left: 4px solid var(--a); padding-left: 8px; }
    .kx-cv.t6 .mn .sec h3 { border: 0; border-bottom: 1px solid #ddd; display: flex; align-items: center; gap: 8px; }
    .kx-cv.t6 .mn .sec h3::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--a); }

    /* t7 wave */
    .kx-cv.t7 { --sb: #2b2b2b; --h: #fff; }
    .kx-cv.t7 .hd { background: #2b2b2b; color: #fff; border-bottom-left-radius: 90px; padding: 50px 36px 36px; }
    .kx-cv.t7 .hd p { color: var(--a); }
    .kx-cv.t7 .pic { border: 4px solid #fff; outline: 4px solid var(--a); }
    .kx-cv.t7 .mn .sec h3 { color: #2b2b2b; border-bottom: 1px solid #999; font-weight: 700; }
    .kx-cv.t7 .sd .sec h3 { border-bottom: 1px solid var(--a); }
    .kx-cv.t7 .mn { padding-top: 22px; }

    /* t8 clean light */
    .kx-cv.t8 { --sb: #eef1f5; --sf: #1d2433; --h: #0f172a; }
    .kx-cv.t8 .sd .it i { color: #555; }
    .kx-cv.t8 .pic { border-color: #fff; box-shadow: 0 0 0 3px var(--a); }
    .kx-cv.t8 .hd h1 { font-size: 34px; text-transform: none; letter-spacing: -.5px; }
    .kx-cv.t8 .mn .sec h3 { border: 0; border-left: 4px solid var(--a); padding-left: 10px; color: var(--a); }
    .kx-cv.t8 .sd .sec h3 { border: 0; color: var(--a); }

    /* ATS FRIENDLY TEMPLATES (t9 - t12) */
    .kx-cv.ats { display: flex; flex-direction: column; padding: 42px 48px; color: #111827; --h: var(--a); }
    .kx-cv.ats .sd, .kx-cv.ats .mn { background: none; color: inherit; padding: 0; display: block; }
    .kx-cv.ats .mn { order: 2; }
    .kx-cv.ats .sd { order: 3; }
    .kx-cv.ats .sec { margin-bottom: 1.15em; }
    .kx-cv.ats .sec h3 { color: var(--a); border-bottom: 1.5px solid var(--a); padding-bottom: 3px; margin-bottom: .55em; font-size: 1.05em; letter-spacing: 1.2px; font-weight: 700; }
    .kx-cv.ats .ats-c { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: .9em; color: #374151; margin-top: 8px; }
    .kx-cv.ats .ats-c span:not(:last-child)::after { content: "•"; margin-left: 14px; color: var(--a); font-weight: 700; }
    .kx-cv.ats .it-hd { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .kx-cv.ats .it-hd b { font-size: 1em; color: #111827; }
    .kx-cv.ats .it-hd span { font-size: .88em; color: #4b5563; font-weight: 600; white-space: nowrap; }
    .kx-cv.ats .it i { display: block; color: #374151; font-style: italic; margin-bottom: 2px; }
    .kx-cv.ats .sd .sec { display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: baseline; }
    .kx-cv.ats .sd .sec h3 { width: 100%; margin-bottom: .4em; }
    .kx-cv.ats .sd .sec .bl { width: calc(50% - 10px); margin: .12em 0; }
    .kx-cv.ats .sd .sec .it { margin-bottom: .4em; width: calc(50% - 10px); }
    .kx-cv.ats .sd .sec .it.fw { width: 100%; }
    .kx-cv.ats .sb { display: none; }

    .kx-cv.t9 .ph { display: none; }
    .kx-cv.t9 .hd { padding: 0 0 14px; text-align: center; border-bottom: 2px solid var(--a); margin-bottom: 16px; }
    .kx-cv.t9 .hd h1 { font-size: 28px; letter-spacing: 1px; color: var(--a); }
    .kx-cv.t9 .hd p { margin: 4px 0 0; font-size: 12px; letter-spacing: 2px; color: #374151; font-weight: 600; }
    .kx-cv.t9 .ats-c { justify-content: center; }

    .kx-cv.t10 { display: grid !important; grid-template-columns: 1fr 125px; grid-template-rows: auto auto 1fr; padding: 40px 48px; }
    .kx-cv.t10 .hd { grid-area: 1/1; padding: 0 20px 14px 0; border-bottom: 2px solid var(--a); margin-bottom: 16px; display: flex; flex-direction: column; justify-content: center; }
    .kx-cv.t10 .ph { grid-area: 1/2; background: none; padding: 0 0 14px; border-bottom: 2px solid var(--a); margin-bottom: 16px; display: flex; justify-content: flex-end; align-items: center; }
    .kx-cv.t10 .pic { width: 105px; height: 120px; border-radius: 6px; border: 2px solid var(--a); font-size: 32px; }
    .kx-cv.t10 .mn { grid-area: 2/1/3/3; }
    .kx-cv.t10 .sd { grid-area: 3/1/4/3; }
    .kx-cv.t10 .hd h1 { font-size: 28px; color: var(--a); }
    .kx-cv.t10 .hd p { margin: 4px 0 0; color: #4b5563; letter-spacing: 1.5px; }

    .kx-cv.t11 .ph { display: none; }
    .kx-cv.t11 .hd { padding: 0 0 14px; border-bottom: 3px solid var(--a); margin-bottom: 16px; }
    .kx-cv.t11 .hd h1 { font-size: 31px; text-transform: none; letter-spacing: -.5px; color: #0f172a; }
    .kx-cv.t11 .hd p { font-size: 13px; letter-spacing: 1px; color: var(--a); font-weight: 600; margin-top: 3px; }
    .kx-cv.t11 .sec h3 { background: #f1f5f9; border: 0; border-left: 4px solid var(--a); padding: 4px 10px; color: #0f172a; }

    .kx-cv.t12 { display: grid !important; grid-template-columns: 125px 1fr; grid-template-rows: auto auto 1fr; padding: 40px 48px; }
    .kx-cv.t12 .ph { grid-area: 1/1; background: #f8fafc; padding: 16px 0 16px 16px; border-radius: 10px 0 0 10px; border-bottom: 3px solid var(--a); margin-bottom: 18px; display: flex; align-items: center; justify-content: flex-start; }
    .kx-cv.t12 .pic { width: 100px; height: 100px; border-radius: 50%; border: 3px solid var(--a); font-size: 30px; }
    .kx-cv.t12 .hd { grid-area: 1/2; background: #f8fafc; padding: 16px 20px; border-radius: 0 10px 10px 0; border-bottom: 3px solid var(--a); margin-bottom: 18px; display: flex; flex-direction: column; justify-content: center; }
    .kx-cv.t12 .mn { grid-area: 2/1/3/3; }
    .kx-cv.t12 .sd { grid-area: 3/1/4/3; }
    .kx-cv.t12 .hd h1 { font-size: 26px; color: #0f172a; }
    .kx-cv.t12 .hd p { margin: 3px 0 0; color: var(--a); letter-spacing: 1.5px; font-weight: 600; }
  `;
  document.head.appendChild(st);
}

// Dynamically load html2canvas + jsPDF only when exporting (fast initial page load)
const scriptCache = {};
function loadScriptOnce(src) {
  if (scriptCache[src]) return scriptCache[src];
  scriptCache[src] = new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`Could not load export library: ${src}`));
    document.head.appendChild(el);
  });
  return scriptCache[src];
}

async function ensureExportLibs() {
  if (typeof window.html2canvas !== 'function') {
    await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
  }
  if (!window.jspdf || typeof window.jspdf.jsPDF !== 'function') {
    await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  }
}

let activeCleanup = null;

export function unmountCvMakerStudio() {
  document.body.classList.remove('klorix-cv-fullscreen');
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
}

export function renderCvMakerWorkspaceHtml(state, tool) {
  ensureCvAssets();
  return `
    <div id="kxcv-studio" class="mob-edit" data-tool-id="${esc(tool?.id || 'tool_inhouse_cv_maker')}">
      <!-- LEFT PANEL: AI AUTO-FILL + FULL A-TO-Z CUSTOMIZER -->
      <aside id="kxcv-side">
        <div class="flex shrink-0 items-center justify-between gap-2 border-b kx-border px-4 py-2.5">
          <div class="flex min-w-0 items-center gap-2.5">
            <a href="#/tools" class="kx-card-alt inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold kx-text hover:border-sky-500" title="Back to KLORIX Tools">
              ← Tools
            </a>
            <span class="truncate font-display text-sm font-extrabold kx-text">CV Maker</span>
          </div>
          <span id="kxcv-save-pill" class="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">Auto-Saved</span>
        </div>

        <div id="kxcv-side-scroll">
          <!-- GEMINI API CONNECT + INTERACTIVE AI CV CHAT BOX -->
          <div id="kxcv-ai-card" class="mb-3 rounded-xl border border-sky-500/35 bg-gradient-to-br from-sky-500/8 via-transparent to-orange-500/8 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <span class="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-600 to-orange-500 text-xs font-bold text-white">✦</span>
                <h3 class="font-display text-[13px] font-extrabold kx-text">AI সিভি চ্যাট (Gemini API)</h3>
              </div>
              <span id="kxcv-api-pill" class="inline-flex items-center gap-1.5 rounded-full border border-slate-400/30 bg-slate-500/10 px-2.5 py-0.5 text-[10.5px] font-bold kx-muted">
                <span class="h-1.5 w-1.5 rounded-full bg-slate-400"></span>
                <span>API সংযুক্ত নয়</span>
              </span>
            </div>

            <!-- API KEY CONNECT BAR (SAME AS REELS MAKER STUDIO) -->
            <div id="kxcv-api-bar" class="mt-2.5 rounded-lg border kx-border bg-white/75 p-2.5 dark:bg-[#081024]/75">
              <div class="flex items-center gap-1.5">
                <input
                  type="password"
                  id="kxcv-api-key"
                  autocomplete="off"
                  placeholder="AIza... Google AI Studio API Key দিন"
                  title="কী শুধু আপনার ব্রাউজারে থাকে এবং সরাসরি Google-এর সার্ভারে পাঠানো হয়।"
                  class="kxcv-inp !py-1.5 !text-[12px] flex-1"
                />
                <button
                  type="button"
                  id="kxcv-api-connect-btn"
                  class="shrink-0 rounded-lg bg-sky-600 px-3 py-1.5 text-[11.5px] font-bold text-white shadow-sm transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  কানেক্ট
                </button>
              </div>
              <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] kx-muted">
                <label class="inline-flex cursor-pointer items-center gap-1.5 font-semibold kx-text">
                  <input type="checkbox" id="kxcv-api-remember" checked class="h-3.5 w-3.5 accent-sky-600" />
                  <span>মনে রাখো</span>
                </label>
                <span>কী শুধু আপনার ব্রাউজারে থাকে</span>
              </div>
            </div>

            <!-- COMPACT CONNECTED BAR (SHOWN ONCE API IS CONNECTED) -->
            <div id="kxcv-api-connected-bar" class="mt-2 hidden items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px]">
              <span class="font-semibold text-emerald-700 dark:text-emerald-300">✓ আপনার AI Studio API কানেক্ট আছে</span>
              <div class="flex items-center gap-1.5">
                <button type="button" id="kxcv-api-change-btn" class="rounded px-1.5 py-0.5 text-[10.5px] font-bold text-sky-700 hover:bg-sky-500/15 dark:text-[#00D2FF]">কী বদলান</button>
                <button type="button" id="kxcv-api-disconnect-btn" class="rounded px-1.5 py-0.5 text-[10.5px] font-bold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">ডিসকানেক্ট</button>
              </div>
            </div>

            <!-- CHAT MESSAGES LOG -->
            <div id="kxcv-chat-log" class="mt-2.5"></div>

            <!-- CHAT INPUT -->
            <textarea
              id="kxcv-ai-input"
              rows="3"
              maxlength="14000"
              placeholder="আপনার সব তথ্য একসাথে লিখুন বা পেস্ট করুন (নাম, ফোন, ঠিকানা, পড়াশোনা, স্কিল, প্রজেক্ট, অভিজ্ঞতা) — অথবা সিভি বদলাতে চ্যাট করুন..."
              class="kxcv-inp mt-2"
            ></textarea>
            <div class="mt-2 flex flex-wrap items-center gap-1.5">
              <select id="kxcv-ai-lang" class="kxcv-inp !w-auto flex-1 !py-1.5 text-[11px] font-semibold">
                <option value="en">ভাষা: English (ATS Best)</option>
                <option value="bn">ভাষা: বাংলা (Bengali CV)</option>
                <option value="auto">ভাষা: অটো (ইনপুট অনুযায়ী)</option>
              </select>
              <button
                type="button"
                id="kxcv-chat-clear"
                title="চ্যাট হিস্ট্রি মুছে নতুন করে শুরু করুন"
                class="kx-card-alt rounded-lg px-2.5 py-1.5 text-[11px] font-bold kx-muted hover:border-sky-500 hover:text-sky-600"
              >
                নতুন চ্যাট
              </button>
              <button
                type="button"
                id="kxcv-ai-run-btn"
                disabled
                class="inline-flex items-center justify-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>✦ পাঠান ও সাজান</span>
              </button>
            </div>
            <div id="kxcv-ai-status" class="mt-2 hidden rounded-lg px-2.5 py-2 text-[11px] font-semibold"></div>
          </div>

          <!-- DYNAMIC FORM CONTAINER (TEMPLATES, SECTION TOGGLES, PERSONAL INFO & ALL LISTS) -->
          <div id="kxcv-form"></div>
        </div>
      </aside>

      <!-- RIGHT PANEL: FIT-TO-SCREEN A4 LIVE PREVIEW + ZOOM + PNG/PDF DOWNLOAD -->
      <section id="kxcv-right">
        <div class="kx-card flex shrink-0 flex-wrap items-center justify-between gap-2 border-x-0 border-t-0 px-3.5 py-2 sm:px-5">
          <div class="flex items-center gap-2">
            <span class="rounded-md bg-sky-500/12 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-700 dark:text-[#00D2FF]">A4 Paper</span>
            <span id="kxcv-active-tpl-label" class="text-xs font-bold kx-text">Navy</span>
          </div>

          <!-- ZOOM & CV TEXT SIZE CONTROLS -->
          <div class="flex flex-wrap items-center gap-2">
            <div class="flex items-center gap-1 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]" title="সিভির লেখার সাইজ কমান বা বাড়ান">
              <button type="button" id="kxcv-font-dec" class="rounded-md px-2 py-1 text-[11px] font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="লেখা ছোট করুন">A−</button>
              <button type="button" id="kxcv-font-auto" class="rounded-md bg-orange-600 px-2 py-1 font-mono text-[10.5px] font-bold text-white" title="অটো ফন্ট সাইজ">Auto</button>
              <button type="button" id="kxcv-font-inc" class="rounded-md px-2 py-1 text-[11px] font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="লেখা বড় করুন">A+</button>
            </div>

            <div class="flex items-center gap-1 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]">
              <button type="button" id="kxcv-zoom-fit" class="rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]" title="Fit entire A4 page on screen">Fit</button>
              <button type="button" id="kxcv-zoom-out" class="rounded-md px-2 py-1 text-xs font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="Zoom Out">−</button>
              <span id="kxcv-zoom-pct" class="min-w-[42px] text-center font-mono text-[11px] font-bold kx-text">Fit</span>
              <button type="button" id="kxcv-zoom-in" class="rounded-md px-2 py-1 text-xs font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="Zoom In">+</button>
              <button type="button" id="kxcv-zoom-100" class="rounded-md px-2 py-1 text-[11px] font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]" title="Actual 100% size">100%</button>
            </div>
          </div>

          <!-- DOWNLOAD BUTTONS RIGHT NEXT TO A4 PREVIEW -->
          <div class="flex items-center gap-2">
            <button type="button" id="kxcv-exp-png" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold kx-text transition-colors hover:border-sky-500">
              <span>PNG ডাউনলোড</span>
            </button>
            <button type="button" id="kxcv-exp-pdf" class="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-orange-500">
              <span>PDF ডাউনলোড</span>
            </button>
          </div>
        </div>

        <div id="kxcv-export-toast" class="hidden border-b border-emerald-500/30 bg-emerald-500/12 px-4 py-1.5 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-200"></div>

        <div id="kxcv-stage" class="is-fit">
          <div id="kxcv-box">
            <div id="kxcv-sheet" class="kx-cv"></div>
          </div>
        </div>
      </section>
    </div>

    <!-- MOBILE BOTTOM TAB BAR -->
    <div id="kxcv-mobile-tabs">
      <button type="button" id="kxcv-tab-edit" class="on">তথ্য এডিট</button>
      <button type="button" id="kxcv-tab-view">A4 প্রিভিউ ও ডাউনলোড</button>
    </div>
  `;
}

export function mountCvMakerStudio(state) {
  unmountCvMakerStudio();
  const studio = document.getElementById('kxcv-studio');
  if (!studio) return;

  ensureCvAssets();
  document.body.classList.add('klorix-cv-fullscreen');

  const uid = state.user?.uid || 'guest';
  const email = state.user?.email || '';
  const STORAGE_KEY = `klorix.cvmaker.v3.${uid}`;
  try {
    localStorage.removeItem(`klorix.cvmaker.v2.${uid}`);
  } catch {}

  let D = null;
  try {
    D = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    D = null;
  }
  if (!D) {
    D = JSON.parse(JSON.stringify(SAMPLE));
  } else if (
    D.name === 'Ariful Islam' &&
    D.email === 'ariful.islam@example.com' &&
    Array.isArray(D.exp) &&
    D.exp[0] &&
    D.exp[0].co &&
    !D.exp[0].org
  ) {
    // Seamlessly upgrade untouched old default sample to balanced proportions while keeping user's chosen template & color
    const keepTpl = D.tpl || SAMPLE.tpl;
    const keepAccent = D.accent || SAMPLE.accent;
    const keepPhoto = D.photo || '';
    D = JSON.parse(JSON.stringify(SAMPLE));
    D.tpl = keepTpl;
    D.accent = keepAccent;
    D.photo = keepPhoto;
  }
  D.show = { ...DEFAULT_SHOW, ...(D.show || {}) };
  if (D.fontScale !== 'auto' && !(typeof D.fontScale === 'number' && Number.isFinite(D.fontScale))) {
    D.fontScale = 'auto';
  }
  for (const k in LS) D[k] = Array.isArray(D[k]) ? D[k] : [];
  // Normalize any legacy exp.co -> org and skills.p -> l fields
  D.exp = D.exp.map((e) => (e && !e.org && e.co ? { ...e, org: e.co } : e));
  D.skills = D.skills.map((s) => (s && s.l == null && s.p != null ? { ...s, l: s.p } : s));

  let zoomMode = 'fit'; // 'fit' | 'manual'
  let manualZoom = 0.85;
  let confirmAction = null; // 'sample' | 'blank' | null

  // BYOK Google AI Studio Gemini state (mirrors Reels Maker Studio silent failover)
  const apiState = {
    key: '',
    models: [],
    model: '',
    busy: false,
    editingKey: false,
  };
  let hasAiBuiltOnce = false;
  const WELCOME_MSG =
    'আসসালামু আলাইকুম! প্রথমে উপরে Google AI Studio-এর ফ্রি API Key কানেক্ট করুন। এরপর এখানে আপনার নাম, ঠিকানা, পড়াশোনা, স্কিল, প্রজেক্ট ও অভিজ্ঞতা সব এলোমেলো করে দিলেই আমি পুরো সিভি সাজিয়ে দিব—পরে চ্যাট করে যেকোনো অংশ বদলাতেও পারবেন।';
  let chatHistory = [{ role: 'ai', text: WELCOME_MSG }];

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(D));
      const pill = document.getElementById('kxcv-save-pill');
      if (pill) {
        pill.textContent = 'Saved ✓';
        clearTimeout(pill._t);
        pill._t = setTimeout(() => {
          pill.textContent = 'Auto-Saved';
        }, 1200);
      }
    } catch {
      // Ignore storage quota issues
    }
  };

  const setAiStatus = (msg, tone = 'info') => {
    const el = document.getElementById('kxcv-ai-status');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      return;
    }
    el.className = `mt-2 rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
      tone === 'error'
        ? 'border border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200'
        : tone === 'success'
          ? 'border border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
          : 'border border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-200'
    }`;
    el.textContent = msg;
  };

  const renderChatLog = () => {
    const logEl = document.getElementById('kxcv-chat-log');
    if (!logEl) return;
    logEl.innerHTML = chatHistory
      .map((m) => {
        const cls =
          m.role === 'user'
            ? 'kxcv-msg kxcv-msg-user'
            : m.role === 'err'
              ? 'kxcv-msg kxcv-msg-err'
              : 'kxcv-msg kxcv-msg-ai';
        return `<div class="${cls}">${esc(m.text)}</div>`;
      })
      .join('');
    logEl.scrollTop = logEl.scrollHeight;
  };

  const syncApiUi = (statusKind = 'idle') => {
    const pill = document.getElementById('kxcv-api-pill');
    const apiBar = document.getElementById('kxcv-api-bar');
    const connBar = document.getElementById('kxcv-api-connected-bar');
    const runBtn = document.getElementById('kxcv-ai-run-btn');
    const connected = Boolean(apiState.key && apiState.models.length);

    if (pill) {
      if (connected && statusKind !== 'error') {
        pill.className =
          'inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300';
        pill.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span><span>API সংযুক্ত</span>';
      } else if (statusKind === 'error') {
        pill.className =
          'inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-rose-700 dark:text-rose-300';
        pill.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-rose-500"></span><span>API কাজ করছে না</span>';
      } else {
        pill.className =
          'inline-flex items-center gap-1.5 rounded-full border border-slate-400/30 bg-slate-500/10 px-2.5 py-0.5 text-[10.5px] font-bold kx-muted';
        pill.innerHTML = '<span class="h-1.5 w-1.5 rounded-full bg-slate-400"></span><span>API সংযুক্ত নয়</span>';
      }
    }
    if (apiBar && connBar) {
      const showCompact = connected && !apiState.editingKey;
      apiBar.classList.toggle('hidden', showCompact);
      connBar.classList.toggle('hidden', !showCompact);
      connBar.classList.toggle('flex', showCompact);
    }
    if (runBtn && !apiState.busy) {
      runBtn.disabled = !connected;
    }
  };

  const connectGeminiApi = async (silent = false) => {
    const keyInput = document.getElementById('kxcv-api-key');
    const connBtn = document.getElementById('kxcv-api-connect-btn');
    const remChk = document.getElementById('kxcv-api-remember');
    const key = String(keyInput?.value || '').trim();
    if (!key) {
      if (!silent) setAiStatus('অনুগ্রহ করে আপনার Google AI Studio API Key দিন।', 'error');
      return false;
    }
    if (connBtn) {
      connBtn.disabled = true;
      connBtn.textContent = 'যাচাই হচ্ছে...';
    }
    if (!silent) setAiStatus('API Key যাচাই করা হচ্ছে...', 'info');
    try {
      const r = await fetch(`${GEMINI_API_BASE}models?pageSize=1000`, {
        headers: { 'x-goog-api-key': key },
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error('API কাজ করছে না');
      const ordered = buildFreeModelPriority(d.models || []);
      if (!ordered.length) throw new Error('API কাজ করছে না');
      apiState.key = key;
      apiState.models = ordered;
      apiState.model = ordered[0];
      apiState.editingKey = false;
      if (remChk?.checked !== false) lsSet(CV_API_KEY_LS, key);
      else lsDel(CV_API_KEY_LS);
      syncApiUi('ok');
      if (!silent) {
        setAiStatus('✓ API সফলভাবে সংযুক্ত হয়েছে! এখন নিচের চ্যাট বক্সে আপনার সব তথ্য দিয়ে সিভি সাজান।', 'success');
      }
      return true;
    } catch {
      apiState.key = '';
      apiState.models = [];
      apiState.model = '';
      syncApiUi('error');
      if (!silent) {
        setAiStatus('API কাজ করছে না। অনুগ্রহ করে সঠিক Google AI Studio API Key দিন।', 'error');
      }
      return false;
    } finally {
      if (connBtn) {
        connBtn.disabled = false;
        connBtn.textContent = 'কানেক্ট';
      }
    }
  };

  const callGeminiJson = async (promptText, systemInstruction) => {
    if (!apiState.key) throw new Error('আগে আপনার Google AI Studio API Key কানেক্ট করুন।');
    const queue = apiState.models.length ? apiState.models : apiState.model ? [apiState.model] : [];
    if (!queue.length) throw new Error('API কাজ করছে না।');

    const body = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    };

    for (const modelName of queue) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(`${GEMINI_API_BASE}${modelName}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiState.key },
            body: JSON.stringify(body),
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok) {
            const txt = (d.candidates?.[0]?.content?.parts || [])
              .filter((p) => !p.thought)
              .map((p) => p.text || '')
              .join('');
            if (!txt) break;
            const parsed = parseJsonSafe(txt);
            if (!parsed || typeof parsed !== 'object') {
              if (attempt === 0) continue;
              break;
            }
            apiState.model = modelName;
            return parsed;
          }
          const errMsg = String(d.error?.message || '');
          if ((r.status === 401 || r.status === 403) && /API_KEY_INVALID|key not valid|permission/i.test(errMsg)) {
            syncApiUi('error');
            throw new Error('API কাজ করছে না। অনুগ্রহ করে সঠিক API Key দিন।');
          }
          if (r.status >= 500 && attempt === 0) {
            await new Promise((res) => setTimeout(res, 1100));
            continue;
          }
          break; // Silent failover to next free model (3.6 -> 3.5 -> 3.1/3 -> 2.5)
        } catch (err) {
          if (err && /API কাজ করছে না/.test(err.message)) throw err;
          break;
        }
      }
    }
    syncApiUi('error');
    throw new Error('API কাজ করছে না। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা অন্য API Key ব্যবহার করুন।');
  };

  const showExportToast = (msg, isErr = false) => {
    const el = document.getElementById('kxcv-export-toast');
    if (!el) return;
    el.className = isErr
      ? 'border-b border-rose-500/35 bg-rose-500/12 px-4 py-1.5 text-center text-xs font-semibold text-rose-700 dark:text-rose-200'
      : 'border-b border-emerald-500/30 bg-emerald-500/12 px-4 py-1.5 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-200';
    el.textContent = msg;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 3200);
  };

  // Auto-restore saved API key (also seamlessly picks up key saved in Reels Maker Studio if user hasn't explicitly disconnected)
  renderChatLog();
  syncApiUi('idle');
  const storedCvKey = lsGet(CV_API_KEY_LS);
  const savedKey =
    storedCvKey === '__disconnected__'
      ? ''
      : storedCvKey || lsGet(REELS_SHARED_KEY_LS) || '';
  if (savedKey) {
    const keyInput = document.getElementById('kxcv-api-key');
    if (keyInput) keyInput.value = savedKey;
    connectGeminiApi(true);
  }

  // Track which accordions are currently open so re-renders preserve user scroll/state
  const openAccordions = new Set(['tpl', 'personal']);

  const renderForm = () => {
    const formEl = document.getElementById('kxcv-form');
    if (!formEl) return;

    const f = (k, l, ta) =>
      `<label class="kxcv-lbl">${l}</label>${
        ta
          ? `<textarea class="kxcv-inp" data-k="${k}">${esc(D[k])}</textarea>`
          : `<input class="kxcv-inp" data-k="${k}" value="${esc(D[k])}" />`
      }`;
    const noPh = ['t9', 't11'].includes(D.tpl);

    let html = `
      <details class="kxcv-acc" data-acc="tpl" ${openAccordions.has('tpl') ? 'open' : ''}>
        <summary>১. টেমপ্লেট ও রং (12 Templates)</summary>
        <div class="kxcv-bd">
          <div class="kxcv-tpl">
            ${TPL.map(
              (t) => `
              <button type="button" data-t="${t[0]}" class="${D.tpl === t[0] ? 'on' : ''}">
                ${t[3] ? '<span class="bdg">ATS</span>' : ''}
                <i style="background:${TH[t[0]]}"></i>
                ${t[1]}
              </button>
            `,
            ).join('')}
          </div>
          <label class="kxcv-lbl">অ্যাকসেন্ট রং (Accent Color)</label>
          <div class="flex items-center gap-2">
            <input type="color" data-k="accent" value="${esc(D.accent)}" class="h-9 w-14 cursor-pointer rounded-lg border kx-border bg-transparent p-0.5" />
            <span class="font-mono text-xs kx-muted">${esc(D.accent)}</span>
          </div>
        </div>
      </details>

      <details class="kxcv-acc" data-acc="visibility" ${openAccordions.has('visibility') ? 'open' : ''}>
        <summary>২. সিভিতে কোন সেকশন থাকবে / না থাকবে</summary>
        <div class="kxcv-bd">
          <p class="mt-1 text-[11px] kx-subtle">যেকোনো সেকশন এক ক্লিকে অন বা অফ করুন — ডাটা না মুছেই সিভি থেকে লুকাতে পারবেন।</p>
          <div class="mt-2.5 grid grid-cols-2 gap-2">
            ${SECTION_TOGGLE_LABELS.map(
              ([key, label]) => `
              <label class="kx-card-alt flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold kx-text">
                <input type="checkbox" data-toggle-sec="${key}" ${D.show[key] !== false ? 'checked' : ''} class="h-3.5 w-3.5 accent-orange-600" />
                <span class="truncate">${label}</span>
              </label>
            `,
            ).join('')}
          </div>
        </div>
      </details>

      <details class="kxcv-acc" data-acc="personal" ${openAccordions.has('personal') ? 'open' : ''}>
        <summary>৩. ব্যক্তিগত তথ্য ও ছবি (Personal Info)</summary>
        <div class="kxcv-bd">
          <label class="kxcv-lbl">প্রোফাইল ছবি ${noPh ? '<span style="color:#d97706">(এই ATS থিমে ছবি দেখানো হয় না)</span>' : ''}</label>
          <div class="flex items-center gap-2">
            ${
              D.photo
                ? `<img src="${esc(D.photo)}" alt="CV Photo" class="h-10 w-10 shrink-0 rounded-full border kx-border object-cover" />`
                : `<div class="kx-card-alt flex h-10 w-10 shrink-0 items-center justify-center rounded-full border kx-border text-[10px] font-bold kx-subtle">IMG</div>`
            }
            <label class="kx-card-alt flex-1 cursor-pointer rounded-lg border border-dashed border-sky-500/50 px-3 py-2 text-center text-xs font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">
              <span>ছবি আপলোড করুন</span>
              <input type="file" id="kxcv-pf" accept="image/*" class="hidden" />
            </label>
            ${D.photo ? `<button type="button" data-rp class="rounded-lg border border-rose-500/40 px-2.5 py-2 text-xs font-bold text-rose-600 dark:text-rose-300">মুছুন</button>` : ''}
          </div>
          ${f('name', 'পুরো নাম (Full Name)')}
          ${f('title', 'পদবি / পেশা (Job Title / Headline)')}
          ${f('phone', 'ফোন নাম্বার (Phone)')}
          ${f('email', 'ইমেইল (Email)')}
          ${f('address', 'পূর্ণ ঠিকানা (Address)')}
          ${f('web', 'ওয়েবসাইট / পোর্টফোলিও / লিংকডইন')}
          ${f('about', 'Professional Summary (নিজের সম্পর্কে)', true)}
        </div>
      </details>
    `;

    let secNum = 4;
    for (const k in LS) {
      const [title, fields] = LS[k];
      const count = D[k].length;
      const isHidden = D.show[k] === false;
      html += `
        <details class="kxcv-acc" data-acc="${k}" ${openAccordions.has(k) ? 'open' : ''}>
          <summary>
            <span>${secNum}. ${title} <span class="ml-1 font-mono text-[11px] kx-subtle">(${count})</span>${isHidden ? ' <span class="ml-1 text-[10px] text-amber-600">[Hidden]</span>' : ''}</span>
          </summary>
          <div class="kxcv-bd">
            ${D[k]
              .map(
                (o, i) => `
              <div class="kxcv-row">
                <button type="button" class="kxcv-del" data-del="${k}:${i}" title="মুছুন" aria-label="মুছুন">×</button>
                ${fields
                  .map(([a, lbl, ty]) =>
                    ty === 'ta'
                      ? `<label class="kxcv-lbl">${lbl}</label><textarea class="kxcv-inp" data-l="${k}" data-i="${i}" data-k="${a}">${esc(o[a])}</textarea>`
                      : ty === 'r'
                        ? `<label class="kxcv-lbl">${lbl}: <span data-range-val="${k}:${i}">${Number(o[a]) || 0}</span>%</label><input type="range" min="10" max="100" step="5" data-l="${k}" data-i="${i}" data-k="${a}" value="${Number(o[a]) || 70}" class="w-full accent-orange-600" />`
                        : `<label class="kxcv-lbl">${lbl}</label><input class="kxcv-inp" data-l="${k}" data-i="${i}" data-k="${a}" value="${esc(o[a])}" />`,
                  )
                  .join('')}
              </div>
            `,
              )
              .join('')}
            <button type="button" class="kxcv-add" data-add="${k}">+ নতুন যোগ করুন</button>
          </div>
        </details>
      `;
      secNum += 1;
    }

    html += `
      <div class="mt-3 grid grid-cols-2 gap-2">
        <button type="button" data-reset="blank" class="rounded-lg border border-slate-400/40 bg-slate-500/8 px-3 py-2 text-[11.5px] font-bold kx-text hover:border-orange-500">
          ${confirmAction === 'blank' ? 'নিশ্চিত? আবার ক্লিক করুন' : 'নতুন খালি সিভি'}
        </button>
        <button type="button" data-reset="sample" class="rounded-lg border border-rose-500/35 bg-rose-500/8 px-3 py-2 text-[11.5px] font-bold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">
          ${confirmAction === 'sample' ? 'নিশ্চিত? আবার ক্লিক করুন' : 'ডিফল্ট নমুনা'}
        </button>
      </div>
    `;

    formEl.innerHTML = html;
  };

  const A4H = 1123;
  const A4W = 794;

  const syncZoomUi = (scaleUsed) => {
    const pctEl = document.getElementById('kxcv-zoom-pct');
    const fitBtn = document.getElementById('kxcv-zoom-fit');
    const stageEl = document.getElementById('kxcv-stage');
    if (pctEl) pctEl.textContent = `${Math.round(scaleUsed * 100)}%`;
    if (fitBtn) {
      fitBtn.className =
        zoomMode === 'fit'
          ? 'rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]'
          : 'rounded-md px-2.5 py-1 text-[11px] font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]';
    }
    if (stageEl) {
      stageEl.classList.toggle('is-fit', zoomMode === 'fit');
    }
  };

  const fit = () => {
    const c = document.getElementById('kxcv-sheet');
    const stage = document.getElementById('kxcv-stage');
    const box = document.getElementById('kxcv-box');
    if (!c || !stage || !box) return;

    const availW = Math.max(240, stage.clientWidth - 32);
    const availH = Math.max(240, stage.clientHeight - 32);
    const sheetH = Math.max(A4H, c.offsetHeight || A4H);

    // FIT-TO-SCREEN: scales by BOTH width AND height so the entire A4 sheet is visible with zero cut-off!
    const fitScale = Math.min(1, availW / A4W, availH / sheetH);
    const s = zoomMode === 'fit' ? Math.max(0.25, fitScale) : Math.max(0.3, Math.min(1.8, manualZoom));

    c.style.transform = `scale(${s})`;
    box.style.width = `${Math.round(A4W * s)}px`;
    box.style.height = `${Math.round(sheetH * s)}px`;
    syncZoomUi(s);
  };

  const renderCv = () => {
    const c = document.getElementById('kxcv-sheet');
    if (!c) return;
    const d = D;
    const show = d.show || DEFAULT_SHOW;
    const isATS = ['t9', 't10', 't11', 't12'].includes(d.tpl);
    c.className = `kx-cv ${d.tpl}${isATS ? ' ats' : ''}${show.photo === false ? ' no-photo' : ''}`;
    c.style.setProperty('--a', d.accent || '#0b2a7a');
    c.style.setProperty('--k', '1');

    const tplMeta = TPL.find((t) => t[0] === d.tpl);
    const tplLabelEl = document.getElementById('kxcv-active-tpl-label');
    if (tplLabelEl && tplMeta) tplLabelEl.textContent = tplMeta[1];

    const ok = (o) => Object.values(o).some((v) => String(v ?? '').trim());
    const L = (a, fn) => (Array.isArray(a) ? a.filter(ok).map(fn).join('') : '');
    const IC = {
      sum: 'M12 2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8V2Zm0 5a5 5 0 1 0 5 5h-2a3 3 0 1 1-3-3V7Zm0 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
      mon: 'M3 4h18v12H3V4Zm2 2v8h14V6H5Zm4 12h6v2H9v-2Z',
      grad: 'M12 3 1 9l11 6 9-4.9V17h2V9L12 3ZM5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8-7-3.8Z',
      case: 'M9 3a2 2 0 0 0-2 2v2H3a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a1 1 0 0 0-1-1h-4V5a2 2 0 0 0-2-2H9Zm0 2h6v2H9V5Z',
      globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 2.1V11H5.1A7 7 0 0 1 11 4.1ZM13 4.1A7 7 0 0 1 18.9 11H13V4.1ZM5.1 13H11v6.9A7 7 0 0 1 5.1 13Zm7.9 6.9V13h5.9A7 7 0 0 1 13 19.9Z',
      ppl: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 13c-3 0-7 1.5-7 4v3h14v-3c0-2.5-4-4-7-4Zm7.5.1c.4 0 .8-.1 1.2-.1 2.8 0 6.3 1.4 6.3 3.8V20h-6v-3c0-1.5-.7-2.9-1.5-3.9Z',
    };
    const S = (t, b, ic) =>
      b
        ? `<div class="sec"><h3><span class="ic"><svg viewBox="0 0 24 24"><path d="${IC[ic] || ''}"/></svg></span><span>${t}</span></h3>${b}</div>`
        : '';
    const T3 = d.tpl === 't3';
    const P = {
      pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z',
      mail: 'M2 5h20v14H2V5Zm2 2v.5l8 5 8-5V7H4Zm16 10V10l-8 5-8-5v7h16Z',
      tel: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z',
      web: 'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12ZM8 13h8v-2H8v2Zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10Z',
    };
    const r3 = (ic, l, v) =>
      v ? `<div><svg viewBox="0 0 24 24"><path d="${P[ic]}"/></svg><span><b>${l}:</b> ${esc(v)}</span></div>` : '';
    const c3 = `<div class="c3">${r3('pin', 'Address', d.address)}${r3('mail', 'Email', d.email)}${r3('tel', 'Phone', d.phone)}${r3('web', 'Web', d.web)}</div>`;
    const atsC = `<div class="ats-c">${[d.phone, d.email, d.address, d.web]
      .filter(Boolean)
      .map((v) => `<span>${esc(v)}</span>`)
      .join('')}</div>`;
    const bl = (t) =>
      String(t || '')
        .split('\n')
        .map((s) => s.replace(/^[\s·•\-]+/, '').trim())
        .filter(Boolean)
        .map((s) => `<div class="bl">${esc(s)}</div>`)
        .join('');
    const ini = (d.name || '?')
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
    const ct = [
      ['Phone', d.phone],
      ['Email', d.email],
      ['Address', d.address],
      ['Web', d.web],
    ]
      .filter((a) => a[1])
      .map((a) => `<div><small>${a[0]}</small>${esc(a[1])}</div>`)
      .join('');

    const expH =
      show.exp !== false
        ? L(d.exp, (e) =>
            isATS
              ? `<div class="it"><div class="it-hd"><b>${esc(e.role)}</b><span>${esc(e.period)}</span></div>${e.org ? `<i>${esc(e.org)}</i>` : ''}${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div>`
              : `<div class="it"><b>${esc(e.role)}</b><i>${[e.org, e.period].filter(Boolean).map(esc).join(' | ')}</i>${e.desc ? `<p>${esc(e.desc)}</p>` : ''}</div>`,
          )
        : '';
    const eduH =
      show.edu !== false
        ? L(d.edu, (e) =>
            isATS
              ? `<div class="it"><div class="it-hd"><b>${esc(e.deg)}</b><span>${esc(e.period)}</span></div>${e.inst ? `<i>${esc(e.inst)}</i>` : ''}${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`
              : `<div class="it"><b>${esc(e.deg)}</b><i>${[e.inst, e.period].filter(Boolean).map(esc).join(' | ')}</i>${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`,
          )
        : '';
    const sklH =
      show.skills !== false
        ? L(d.skills, (s) =>
            isATS
              ? `<div class="bl"><b>${esc(s.n)}</b> (${Number(s.l) || 0}%)</div>`
              : `<div class="it"><b>${esc(s.n)}</b><div class="sb"><span style="width:${Number(s.l) || 0}%"></span></div></div>`,
          )
        : '';
    const tchH =
      show.tech !== false
        ? L(d.tech, (s) => `<div class="it${isATS ? ' fw' : ''}"><b>${esc(s.n)}</b>${s.d ? `<p>${esc(s.d)}</p>` : ''}</div>`)
        : '';
    const coreH = show.core !== false ? L(d.core, (s) => `<div class="bl">${esc(s.n)}</div>`) : '';
    const projH =
      show.projects !== false
        ? L(d.projects, (p) => `<div class="it"><b>${esc(p.n)}</b>${bl(p.d)}</div>`)
        : '';
    const langH =
      show.langs !== false
        ? L(d.langs, (s) => `<div class="it"><b>${esc(s.n)}</b><i>${esc(s.l)}</i></div>`)
        : '';
    const certH = show.certs !== false ? L(d.certs, (s) => `<div class="it">${esc(s.n)}</div>`) : '';
    const refH =
      show.refs !== false
        ? L(d.refs, (e) => `<div class="it"><b>${esc(e.n)}</b><i>${esc(e.t)}</i></div>`)
        : '';

    const safePhotoStyle = d.photo && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.photo) ? `background-image:url('${d.photo}')` : '';

    c.innerHTML = `
      <div class="ph">
        <svg class="shape" viewBox="0 0 276 262" preserveAspectRatio="none">
          <path class="n" d="M0 0H276C190 8 70 60 0 205Z"/>
          <path class="a" d="M0 236C12 218 34 204 58 197"/>
        </svg>
        <div class="pic" style="${safePhotoStyle}">${safePhotoStyle ? '' : esc(ini)}</div>
      </div>
      <div class="hd">
        <h1>${esc(d.name || 'Your Name')}</h1>
        ${d.title ? `<p>${esc(d.title)}</p>` : ''}
        ${T3 ? c3 : isATS ? atsC : ''}
      </div>
      <div class="sd">
        ${T3 || isATS ? '' : S('Contact', ct ? `<div class="ct">${ct}</div>` : '')}
        ${S('Core Skills', coreH, 'mon')}
        ${S('Skills', sklH, 'mon')}
        ${S('Technical &amp; Software Skills', tchH, 'mon')}
        ${S('Languages', langH, 'globe')}
        ${S('Certifications', certH, 'grad')}
      </div>
      <div class="mn">
        ${show.about !== false && String(d.about || '').trim() ? S('Professional Summary', `<div class="about">${esc(d.about)}</div>`, 'sum') : ''}
        ${S('Academic Projects', projH, 'case')}
        ${S('Experience', expH, 'case')}
        ${S('Education', eduH, 'grad')}
        ${S('References', refH, 'ppl')}
      </div>
    `;

    // Auto-fit or manual text scale: keep typography crisp and readable on ONE A4 page
    const syncFontUi = (scaleVal, isManual) => {
      const autoBtn = document.getElementById('kxcv-font-auto');
      if (!autoBtn) return;
      autoBtn.textContent = isManual ? `${Math.round(scaleVal * 100)}%` : 'Auto';
      autoBtn.className = isManual
        ? 'rounded-md px-2 py-1 font-mono text-[10.5px] font-bold text-orange-600 dark:text-orange-300'
        : 'rounded-md bg-orange-600 px-2 py-1 font-mono text-[10.5px] font-bold text-white';
    };

    if (typeof d.fontScale === 'number' && Number.isFinite(d.fontScale)) {
      const kManual = Math.max(0.82, Math.min(1.38, Math.round(d.fontScale * 100) / 100));
      c.style.setProperty('--k', String(kManual));
      syncFontUi(kManual, true);
    } else {
      let k = 1.14;
      c.style.setProperty('--k', String(k));
      while (k > 0.781 && c.offsetHeight > A4H + 1) {
        k = Math.round((k - 0.01) * 100) / 100;
        c.style.setProperty('--k', String(k));
      }
      syncFontUi(k, false);
    }
    fit();
  };

  // --- EXPORT PNG / PDF ---
  const exportCv = async (type) => {
    const btnPng = document.getElementById('kxcv-exp-png');
    const btnPdf = document.getElementById('kxcv-exp-pdf');
    if (btnPng) btnPng.disabled = true;
    if (btnPdf) btnPdf.disabled = true;
    showExportToast(type === 'pdf' ? 'হাই-কোয়ালিটি A4 PDF তৈরি হচ্ছে...' : 'হাই-রেজোলিউশন PNG তৈরি হচ্ছে...');

    let wrap = null;
    try {
      await ensureExportLibs();
      const src = document.getElementById('kxcv-sheet');
      if (!src) throw new Error('CV sheet not found');
      const clone = src.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.cssText += ';transform:none;position:static;box-shadow:none;width:794px;min-height:1123px;';
      wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px;pointer-events:none;z-index:-1;';
      wrap.appendChild(clone);
      document.body.appendChild(wrap);

      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 150));

      const canvas = await window.html2canvas(clone, {
        scale: window.innerWidth < 900 ? 1.8 : 2.2,
        useCORS: true,
        backgroundColor: '#ffffff',
        width: 794,
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
      });
      const nm = (D.name || 'KLORIX_CV').trim().replace(/[^a-zA-Z0-9\u0980-\u09FF]+/g, '_') + '_CV';
      if (type === 'png') {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `${nm}.png`;
        a.click();
        showExportToast('PNG সিভি সফলভাবে ডাউনলোড হয়েছে!');
      } else {
        const pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
        const W = 210;
        const H = 297;
        const img = canvas.toDataURL('image/jpeg', 0.95);
        const h = (canvas.height * W) / canvas.width;
        if (h <= H + 0.5) {
          pdf.addImage(img, 'JPEG', 0, 0, W, Math.min(h, H));
        } else {
          const w2 = (canvas.width * H) / canvas.height;
          pdf.addImage(img, 'JPEG', (W - w2) / 2, 0, w2, H);
        }
        pdf.save(`${nm}.pdf`);
        showExportToast('A4 PDF সিভি সফলভাবে ডাউনলোড হয়েছে!');
      }
    } catch (err) {
      showExportToast(`ডাউনলোড করা যায়নি: ${err?.message || err}`, true);
    } finally {
      if (wrap) wrap.remove();
      if (btnPng) btnPng.disabled = false;
      if (btnPdf) btnPdf.disabled = false;
    }
  };

  // --- GEMINI AI CV CHAT & AUTO-FORMATTER HANDLER (DIRECT CLIENT API KEY) ---
  const handleAiChatSend = async () => {
    const inputEl = document.getElementById('kxcv-ai-input');
    const langEl = document.getElementById('kxcv-ai-lang');
    const runBtn = document.getElementById('kxcv-ai-run-btn');
    const rawText = String(inputEl?.value || '').trim();

    if (!apiState.key || !apiState.models.length) {
      setAiStatus('প্রথমে উপরে আপনার Google AI Studio API Key দিয়ে কানেক্ট করুন।', 'error');
      document.getElementById('kxcv-api-key')?.focus();
      return;
    }
    if (rawText.length < 4) {
      setAiStatus('দয়া করে আপনার সিভির তথ্য লিখুন বা কী পরিবর্তন করতে চান তা চ্যাটে লিখুন।', 'error');
      return;
    }
    if (apiState.busy) return;

    const outputLang = langEl?.value || 'en';
    const looksLikeEditCmd =
      hasAiBuiltOnce ||
      (rawText.length < 220 &&
        /(বদলা|পরিবর্তন|যোগ\s*কর|অ্যাড|মুছ|সরা|আপডেট|ঠিক\s*কর|বাংলায়|ইংরেজি|আরেকটা|summary|change|update|add|remove|delete|edit|rewrite|fix|translate|polish)/i.test(
          rawText,
        ));

    chatHistory.push({ role: 'user', text: rawText });
    if (inputEl) inputEl.value = '';
    renderChatLog();

    apiState.busy = true;
    const origLabel = runBtn?.innerHTML || '<span>✦ পাঠান ও সাজান</span>';
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = 'সাজাচ্ছে...';
    }
    setAiStatus('Gemini AI আপনার তথ্য বিশ্লেষণ করে সিভি সাজাচ্ছে...', 'info');

    try {
      const langDirective =
        outputLang === 'bn'
          ? 'Write all section descriptions, job titles, skills, and Professional Summary in clean, formal Bengali (keep emails, URLs, and standard technical tool names accurate).'
          : outputLang === 'auto'
            ? 'Match the primary language of the user input (formal Bengali if mostly Bengali, or crisp ATS-friendly English if English/Banglish).'
            : 'Write all section descriptions, job titles, skills, and Professional Summary in crisp, ATS-friendly professional English (translate Bengali or Banglish input cleanly into polished English while keeping names, institutions, and contact details accurate).';

      const cvSchemaHint = `{
  "reply": "Short 1-2 sentence friendly Bangla confirmation summarizing what was arranged or updated",
  "cv": {
    "name": "Full Name",
    "title": "Professional Headline / Job Title",
    "phone": "+880 ...",
    "email": "name@example.com",
    "address": "City, Country",
    "web": "linkedin.com/in/...",
    "about": "2-3 sentence ATS-ready Professional Summary",
    "core": [{"n": "Core Skill"}],
    "projects": [{"n": "Project Title", "d": "Impact line 1\\nImpact line 2"}],
    "tech": [{"n": "Category", "d": "Tool 1, Tool 2"}],
    "edu": [{"deg": "Degree", "inst": "Institution", "period": "Year", "note": "CGPA/GPA"}],
    "exp": [{"role": "Job Title", "org": "Company", "period": "Duration", "desc": "Achievement 1\\nAchievement 2"}],
    "skills": [{"n": "Skill Name", "l": 85}],
    "langs": [{"n": "Bengali", "l": "Native"}],
    "certs": [{"n": "Certificate Name (Year)"}],
    "refs": [{"n": "Reference Name", "t": "Designation & Contact"}]
  }
}`;

      const systemInstruction = [
        'You are a professional ATS Resume & CV Architect.',
        langDirective,
        'Always return VALID JSON ONLY matching this exact top-level shape:',
        cvSchemaHint,
        'Strict Rules:',
        '1. Extract EVERY real detail into the right CV section (name, title, phone, email, address, web, about, core, projects, tech, edu, exp, skills, langs, certs, refs).',
        '2. NEVER invent fake universities, companies, phone numbers, emails, or degrees not present in the user input or existing CV. Leave truly missing sections as [] or "".',
        '3. Write a strong 2-3 sentence Professional Summary in "about" strictly grounded in the candidate facts.',
        '4. Format projects[].d and exp[].desc with 2-3 concise achievement lines separated by a single newline (\\n).',
        '5. Order education and work experience newest first. Keep skills[].l as an integer between 50 and 100.',
        '6. When updating an existing CV, preserve all untouched existing fields accurately and apply ONLY the requested additions, edits, removals, or language changes.',
      ].join('\n');

      let userPrompt = '';
      if (looksLikeEditCmd) {
        const snapshot = {
          name: D.name,
          title: D.title,
          phone: D.phone,
          email: D.email,
          address: D.address,
          web: D.web,
          about: D.about,
          core: D.core,
          projects: D.projects,
          tech: D.tech,
          edu: D.edu,
          exp: D.exp,
          skills: D.skills,
          langs: D.langs,
          certs: D.certs,
          refs: D.refs,
        };
        userPrompt = `CURRENT CV JSON:\n${JSON.stringify(snapshot)}\n\nUSER NEW MESSAGE / INSTRUCTION:\n${rawText}\n\nReturn the COMPLETE updated JSON object with "reply" (in Bangla) and "cv".`;
      } else {
        userPrompt = `RAW CANDIDATE INFORMATION (organize everything into a complete, ATS-ready CV):\n\n${rawText}\n\nReturn the JSON object with "reply" (in Bangla) and "cv".`;
      }

      const out = await callGeminiJson(userPrompt, systemInstruction);
      const rawCv = out && typeof out.cv === 'object' && out.cv ? out.cv : out;
      const parsed = sanitizeParsedCv(rawCv);

      const hasUsefulData = Boolean(
        parsed.name ||
          parsed.title ||
          parsed.about ||
          parsed.edu.length ||
          parsed.exp.length ||
          parsed.core.length ||
          parsed.projects.length ||
          parsed.skills.length ||
          parsed.tech.length,
      );
      if (!hasUsefulData) {
        throw new Error('তথ্য থেকে সিভির অংশ বের করা যায়নি। আরেকটু বিস্তারিত তথ্য লিখে আবার পাঠান।');
      }

      // Preserve user's chosen template, accent color, photo, fontScale, and visibility preferences
      const nextShow = { ...DEFAULT_SHOW, ...(D.show || {}) };
      ['about', 'core', 'projects', 'tech', 'edu', 'exp', 'skills', 'langs', 'certs', 'refs'].forEach((k) => {
        const val = parsed[k];
        if ((Array.isArray(val) && val.length > 0) || (typeof val === 'string' && val.trim())) {
          nextShow[k] = true;
        }
      });

      D = {
        ...D,
        name: parsed.name || (looksLikeEditCmd ? D.name : ''),
        title: parsed.title,
        phone: parsed.phone,
        email: parsed.email || (!looksLikeEditCmd && email ? email : ''),
        address: parsed.address,
        web: parsed.web,
        about: parsed.about,
        core: parsed.core,
        projects: parsed.projects,
        tech: parsed.tech,
        edu: parsed.edu,
        exp: parsed.exp,
        skills: parsed.skills,
        langs: parsed.langs,
        certs: parsed.certs,
        refs: parsed.refs,
        show: nextShow,
      };

      hasAiBuiltOnce = true;
      openAccordions.add('personal');
      ['core', 'projects', 'tech', 'edu', 'exp'].forEach((k) => {
        if (D[k].length > 0) openAccordions.add(k);
      });

      renderForm();
      renderCv();
      save();

      const replyText = cleanStr(out?.reply, 320) || summarizeCvCounts(parsed);
      chatHistory.push({ role: 'ai', text: replyText });
      renderChatLog();
      setAiStatus('✓ সিভি সফলভাবে সাজানো হয়েছে! ডানপাশে লাইভ প্রিভিউ দেখুন এবং চাইলে আরও পরিবর্তন করতে চ্যাট করুন।', 'success');
    } catch (err) {
      const msg = err?.message || 'API কাজ করছে না। আবার চেষ্টা করুন।';
      chatHistory.push({ role: 'err', text: msg });
      renderChatLog();
      setAiStatus(msg, 'error');
    } finally {
      apiState.busy = false;
      if (runBtn) {
        runBtn.innerHTML = origLabel;
      }
      syncApiUi(apiState.key && apiState.models.length ? 'ok' : 'error');
    }
  };

  // --- EVENT LISTENERS (Cleanly scoped & torn down on unmount) ---
  const formEl = document.getElementById('kxcv-form');
  const onFormInput = (e) => {
    const t = e.target;
    if (!t || t.type === 'file' || t.type === 'checkbox') return;
    if (t.dataset.l) {
      D[t.dataset.l][Number(t.dataset.i)][t.dataset.k] = t.value;
    } else if (t.dataset.k) {
      D[t.dataset.k] = t.value;
    } else {
      return;
    }
    if (t.type === 'range') {
      const sp = formEl.querySelector(`[data-range-val="${t.dataset.l}:${t.dataset.i}"]`);
      if (sp) sp.textContent = t.value;
    }
    renderCv();
    save();
  };

  const onFormChange = (e) => {
    const t = e.target;
    if (!t) return;
    if (t.hasAttribute('data-toggle-sec')) {
      const secKey = t.getAttribute('data-toggle-sec');
      D.show[secKey] = Boolean(t.checked);
      renderForm();
      renderCv();
      save();
      return;
    }
    if (t.id === 'kxcv-pf') {
      const fl = t.files?.[0];
      if (!fl || !fl.type.startsWith('image/')) return;
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const m = Math.min(1, 520 / Math.max(im.width, im.height));
          const cn = document.createElement('canvas');
          cn.width = Math.round(im.width * m);
          cn.height = Math.round(im.height * m);
          cn.getContext('2d').drawImage(im, 0, 0, cn.width, cn.height);
          D.photo = cn.toDataURL('image/jpeg', 0.88);
          D.show.photo = true;
          renderForm();
          renderCv();
          save();
        };
        im.src = String(r.result || '');
      };
      r.readAsDataURL(fl);
    }
  };

  const onFormClick = (e) => {
    const accSummary = e.target.closest('details.kxcv-acc > summary');
    if (accSummary) {
      const det = accSummary.parentElement;
      const key = det?.getAttribute('data-acc');
      if (key) {
        // Toggle runs right after click
        setTimeout(() => {
          if (det.open) openAccordions.add(key);
          else openAccordions.delete(key);
        }, 0);
      }
      return;
    }

    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.t) {
      D.tpl = btn.dataset.t;
      const found = TPL.find((a) => a[0] === D.tpl);
      if (found) D.accent = found[2];
      confirmAction = null;
      renderForm();
      renderCv();
      save();
    } else if (btn.dataset.add) {
      const k = btn.dataset.add;
      D[k].push({ ...LS[k][2] });
      openAccordions.add(k);
      confirmAction = null;
      renderForm();
      renderCv();
      save();
    } else if (btn.dataset.del) {
      const [k, i] = btn.dataset.del.split(':');
      D[k].splice(Number(i), 1);
      confirmAction = null;
      renderForm();
      renderCv();
      save();
    } else if ('rp' in btn.dataset) {
      D.photo = '';
      renderForm();
      renderCv();
      save();
    } else if (btn.dataset.reset) {
      const kind = btn.dataset.reset;
      if (confirmAction !== kind) {
        confirmAction = kind;
        renderForm();
        return;
      }
      confirmAction = null;
      hasAiBuiltOnce = false;
      D = JSON.parse(JSON.stringify(kind === 'blank' ? BLANK_CV : SAMPLE));
      if (kind === 'blank' && email) D.email = email;
      renderForm();
      renderCv();
      save();
    }
  };

  const onStudioClick = (e) => {
    const id = e.target.closest('button')?.id;
    if (!id) return;
    if (id === 'kxcv-api-connect-btn') {
      connectGeminiApi(false);
    } else if (id === 'kxcv-api-change-btn') {
      apiState.editingKey = true;
      syncApiUi('ok');
      document.getElementById('kxcv-api-key')?.focus();
    } else if (id === 'kxcv-api-disconnect-btn') {
      apiState.key = '';
      apiState.models = [];
      apiState.model = '';
      apiState.editingKey = false;
      lsSet(CV_API_KEY_LS, '__disconnected__');
      const keyInput = document.getElementById('kxcv-api-key');
      if (keyInput) keyInput.value = '';
      syncApiUi('idle');
      setAiStatus('API সংযোগ বিচ্ছিন্ন করা হয়েছে। নতুন API Key দিয়ে আবার কানেক্ট করতে পারবেন।', 'info');
    } else if (id === 'kxcv-chat-clear') {
      hasAiBuiltOnce = false;
      chatHistory = [{ role: 'ai', text: WELCOME_MSG }];
      renderChatLog();
      setAiStatus('');
    } else if (id === 'kxcv-ai-run-btn') {
      handleAiChatSend();
    } else if (id === 'kxcv-font-auto') {
      D.fontScale = 'auto';
      renderCv();
      save();
    } else if (id === 'kxcv-font-inc' || id === 'kxcv-font-dec') {
      const sheet = document.getElementById('kxcv-sheet');
      const curK =
        typeof D.fontScale === 'number'
          ? D.fontScale
          : parseFloat(sheet?.style.getPropertyValue('--k') || '1') || 1;
      const nextK = id === 'kxcv-font-inc' ? Math.min(1.38, curK + 0.06) : Math.max(0.82, curK - 0.06);
      D.fontScale = Math.round(nextK * 100) / 100;
      renderCv();
      save();
    } else if (id === 'kxcv-zoom-fit') {
      zoomMode = 'fit';
      fit();
    } else if (id === 'kxcv-zoom-100') {
      zoomMode = 'manual';
      manualZoom = 1.0;
      fit();
    } else if (id === 'kxcv-zoom-in') {
      const curPct = parseInt(document.getElementById('kxcv-zoom-pct')?.textContent || '80', 10) / 100;
      zoomMode = 'manual';
      manualZoom = Math.min(1.8, Math.round((curPct + 0.12) * 100) / 100);
      fit();
    } else if (id === 'kxcv-zoom-out') {
      const curPct = parseInt(document.getElementById('kxcv-zoom-pct')?.textContent || '80', 10) / 100;
      zoomMode = 'manual';
      manualZoom = Math.max(0.35, Math.round((curPct - 0.12) * 100) / 100);
      fit();
    } else if (id === 'kxcv-exp-png') {
      exportCv('png');
    } else if (id === 'kxcv-exp-pdf') {
      exportCv('pdf');
    }
  };

  const tabEditBtn = document.getElementById('kxcv-tab-edit');
  const tabViewBtn = document.getElementById('kxcv-tab-view');
  const setMobTab = (mode) => {
    studio.classList.toggle('mob-edit', mode === 'edit');
    studio.classList.toggle('mob-view', mode === 'view');
    tabEditBtn?.classList.toggle('on', mode === 'edit');
    tabViewBtn?.classList.toggle('on', mode === 'view');
    if (mode === 'view') setTimeout(fit, 30);
  };
  const onMobEdit = () => setMobTab('edit');
  const onMobView = () => setMobTab('view');

  const apiKeyEl = document.getElementById('kxcv-api-key');
  const apiRememberEl = document.getElementById('kxcv-api-remember');
  const aiInputEl = document.getElementById('kxcv-ai-input');
  const onApiKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      connectGeminiApi(false);
    }
  };
  const onRememberChange = () => {
    if (apiRememberEl && !apiRememberEl.checked) {
      lsDel(CV_API_KEY_LS);
    } else if (apiState.key) {
      lsSet(CV_API_KEY_LS, apiState.key);
    }
  };
  const onAiInputKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleAiChatSend();
    }
  };

  formEl?.addEventListener('input', onFormInput);
  formEl?.addEventListener('change', onFormChange);
  formEl?.addEventListener('click', onFormClick);
  studio.addEventListener('click', onStudioClick);
  apiKeyEl?.addEventListener('keydown', onApiKeyDown);
  apiRememberEl?.addEventListener('change', onRememberChange);
  aiInputEl?.addEventListener('keydown', onAiInputKeyDown);
  tabEditBtn?.addEventListener('click', onMobEdit);
  tabViewBtn?.addEventListener('click', onMobView);

  const stageEl = document.getElementById('kxcv-stage');
  let ro = null;
  if (typeof ResizeObserver === 'function' && stageEl) {
    ro = new ResizeObserver(() => fit());
    ro.observe(stageEl);
  }
  window.addEventListener('resize', fit);

  renderForm();
  renderCv();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (document.getElementById('kxcv-sheet')) renderCv();
    });
  }

  activeCleanup = () => {
    formEl?.removeEventListener('input', onFormInput);
    formEl?.removeEventListener('change', onFormChange);
    formEl?.removeEventListener('click', onFormClick);
    studio.removeEventListener('click', onStudioClick);
    apiKeyEl?.removeEventListener('keydown', onApiKeyDown);
    apiRememberEl?.removeEventListener('change', onRememberChange);
    aiInputEl?.removeEventListener('keydown', onAiInputKeyDown);
    tabEditBtn?.removeEventListener('click', onMobEdit);
    tabViewBtn?.removeEventListener('click', onMobView);
    window.removeEventListener('resize', fit);
    if (ro) ro.disconnect();
  };
}
