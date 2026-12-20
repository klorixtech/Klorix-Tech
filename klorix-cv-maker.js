// KLORIX TECH — 3-Column Full-Screen A4 CV & Resume Maker Studio
// Features: AI Auto / Manual Mode Switch, Dedicated Visual Template & Color Studio (+ Custom Templates),
// Interactive Photo Crop & Face-Position Adjuster, Strict 1-Page A4 Auto-Fit, Target-Job Gemini AI Chat (BYOK),
// Crisp Zoom Controls, and 1-Page PNG & A4 PDF Export.

import { getCurrentIdToken } from './klorix-firebase.js?v=20261217b';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const CV_API_KEY_LS = 'klorix.cvmaker.gemini_key';
const REELS_SHARED_KEY_LS = 'rms_key';
const CUSTOM_TPLS_LS = 'klorix.cvmaker.custom_tpls.v1';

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
      // Quota-safe fast free-tier Flash-Lite & Flash priority queue
      if (!/^models\/gemini-(3\.8|3\.7|3\.6|3\.5|3\.1|3-|flash-lite-latest|2\.5)/i.test(name)) return false;
      if (!/flash/i.test(name)) return false;
      if (/(pro|tts|image|embedding|aqa|live|audio|transcribe|vision-only|robotics|computer-use|thinking|exp|customtools|omni|banana)/i.test(name)) return false;
      return true;
    })
    .map((m) => String(m.name));

  const tierOf = (n) => {
    const low = n.toLowerCase();
    if (/gemini-3\.5-flash-lite$/.test(low)) return 0; // fastest & safest free quota
    if (/gemini-3\.1-flash-lite$/.test(low)) return 1; // fast & safest free quota
    if (/gemini-flash-lite-latest/.test(low)) return 2; // safe fast alias
    if (/gemini-3-flash-preview/.test(low)) return 3; // fast medium-cost smart flash
    if (/gemini-3\.1-flash-lite-preview/.test(low)) return 4;
    if (/gemini-3\.5-flash$/.test(low)) return 5;
    if (/gemini-3\.7-flash$/.test(low)) return 6; // high-cost fallback
    if (/gemini-3\.8-flash$/.test(low)) return 7;
    if (/gemini-3\.6-flash/.test(low)) return 10; // slow fallback
    if (/gemini-2\.5/.test(low)) return 11;
    return 15;
  };
  const subRank = (n) => {
    const low = n.toLowerCase();
    const isLite = /lite/.test(low);
    const isPreview = /preview|-\d{2}-\d{4}|-\d{3}$/.test(low);
    return (isLite ? 0 : 1) * 10 + (isPreview ? 1 : 0);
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
    about: cleanStr(src.about, 750),
    core: arr(src.core)
      .slice(0, 10)
      .map((o) => ({ n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 160) }))
      .filter((o) => o.n),
    projects: arr(src.projects)
      .slice(0, 5)
      .map((o) => ({
        n: cleanStr(o?.n || o?.name || o?.title, 140),
        d: cleanStr(Array.isArray(o?.d) ? o.d.join('\n') : o?.d || o?.desc || o?.description, 950),
      }))
      .filter((o) => o.n || o.d),
    tech: arr(src.tech)
      .slice(0, 6)
      .map((o) => ({
        n: cleanStr(o?.n || o?.category || o?.name, 90),
        d: cleanStr(Array.isArray(o?.d) ? o.d.join(', ') : o?.d || o?.items || o?.skills, 450),
      }))
      .filter((o) => o.n || o.d),
    edu: arr(src.edu)
      .slice(0, 5)
      .map((o) => ({
        deg: cleanStr(o?.deg || o?.degree, 140),
        inst: cleanStr(o?.inst || o?.institution || o?.school, 170),
        period: cleanStr(o?.period || o?.year, 50),
        note: cleanStr(o?.note || o?.gpa || o?.cgpa || o?.result, 120),
      }))
      .filter((o) => o.deg || o.inst),
    exp: arr(src.exp)
      .slice(0, 5)
      .map((o) => ({
        role: cleanStr(o?.role || o?.title || o?.position, 130),
        org: cleanStr(o?.org || o?.co || o?.company || o?.organization, 160),
        period: cleanStr(o?.period || o?.duration, 50),
        desc: cleanStr(Array.isArray(o?.desc) ? o.desc.join('\n') : o?.desc || o?.description, 950),
      }))
      .filter((o) => o.role || o.org),
    skills: arr(src.skills)
      .slice(0, 7)
      .map((o) => ({
        n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 80),
        l: Math.max(10, Math.min(100, Math.round(Number(o?.l ?? o?.p ?? o?.level ?? 75) || 75))),
      }))
      .filter((o) => o.n),
    langs: arr(src.langs)
      .slice(0, 5)
      .map((o) => ({
        n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name, 50),
        l: cleanStr(o?.l || o?.level || '', 60),
      }))
      .filter((o) => o.n),
    certs: arr(src.certs)
      .slice(0, 8)
      .map((o) => ({ n: cleanStr(typeof o === 'string' ? o : o?.n || o?.name || o?.title, 220) }))
      .filter((o) => o.n),
    refs: arr(src.refs)
      .slice(0, 3)
      .map((o) => ({
        n: cleanStr(o?.n || o?.name, 90),
        t: cleanStr(o?.t || o?.title || o?.contact || o?.details, 180),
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
    ? `✓ ১ পেজ A4 ফরম্যাটে আপনার সিভি সাজানো হয়েছে (${parts.join(', ')})। চাইলে আরও কোনো পরিবর্তন চ্যাট করে বলুন বা ম্যানুয়াল এডিটে কাস্টমাইজ করুন।`
    : '✓ সিভির তথ্য আপডেট করা হয়েছে!';
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BUILTIN_TPLS = [
  { id: 't1', base: 't1', name: 'Slate', accent: '#5fb3d9', ats: 0, font: 'sans' },
  { id: 't2', base: 't2', name: 'Ring', accent: '#f58634', ats: 0, font: 'sans' },
  { id: 't3', base: 't3', name: 'Navy', accent: '#0b2a7a', ats: 0, font: 'sans' },
  { id: 't4', base: 't4', name: 'Banner', accent: '#f5a000', ats: 0, font: 'sans' },
  { id: 't5', base: 't5', name: 'Timeline', accent: '#e0a41a', ats: 0, font: 'sans' },
  { id: 't6', base: 't6', name: 'Diagonal', accent: '#f2a900', ats: 0, font: 'sans' },
  { id: 't7', base: 't7', name: 'Wave', accent: '#f2a900', ats: 0, font: 'sans' },
  { id: 't8', base: 't8', name: 'Clean', accent: '#0f766e', ats: 0, font: 'sans' },
  { id: 't9', base: 't9', name: 'ATS Classic', accent: '#1e3a8a', ats: 1, font: 'sans' },
  { id: 't10', base: 't10', name: 'ATS Photo', accent: '#0f4c81', ats: 1, font: 'sans' },
  { id: 't11', base: 't11', name: 'ATS Modern', accent: '#0f766e', ats: 1, font: 'sans' },
  { id: 't12', base: 't12', name: 'ATS Exec', accent: '#334155', ats: 1, font: 'sans' },
];

const COLOR_SWATCHES = [
  ['#0b2a7a', 'Navy'],
  ['#1e3a8a', 'Royal'],
  ['#0f766e', 'Teal'],
  ['#0284c7', 'Sky'],
  ['#f2a900', 'Gold'],
  ['#ea580c', 'Orange'],
  ['#be123c', 'Crimson'],
  ['#334155', 'Slate'],
];

const FONT_FAMILIES = {
  sans: "'Poppins','Hind Siliguri',sans-serif",
  editorial: "'Lora','Hind Siliguri',Georgia,serif",
  modern: "'Plus Jakarta Sans','Hind Siliguri',sans-serif",
};

function loadCustomTemplates() {
  try {
    const raw = JSON.parse(lsGet(CUSTOM_TPLS_LS) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((t) => t && t.id && t.name && BUILTIN_TPLS.some((b) => b.id === t.base))
      .slice(0, 20)
      .map((t) => ({
        id: String(t.id),
        base: String(t.base),
        name: cleanStr(t.name, 22),
        accent: /^#[0-9a-f]{3,6}$/i.test(t.accent || '') ? t.accent : '#0b2a7a',
        ats: BUILTIN_TPLS.find((b) => b.id === t.base)?.ats || 0,
        font: FONT_FAMILIES[t.font] ? t.font : 'sans',
        custom: true,
      }));
  } catch {
    return [];
  }
}

function saveCustomTemplates(list) {
  lsSet(CUSTOM_TPLS_LS, JSON.stringify(list));
}

function renderTplMiniSvg(base, accent) {
  const a = esc(accent || '#0b2a7a');
  const bars = (x, y, w, n, fill = '#cbd5e1', gap = 6.5) =>
    Array.from({ length: n })
      .map((_, i) => `<rect x="${x}" y="${y + i * gap}" width="${i === n - 1 ? Math.round(w * 0.68) : w}" height="2.8" rx="1.4" fill="${fill}"/>`)
      .join('');

  // ATS Templates (t9 - t12)
  if (base === 't9') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="10" y="10" width="52" height="5.5" rx="1.5" fill="#0f172a"/>
      <rect x="10" y="18" width="38" height="3" rx="1.2" fill="${a}"/>
      <rect x="10" y="23" width="76" height="2" rx="1" fill="#64748b"/>
      <rect x="10" y="28" width="80" height="1.4" fill="#94a3b8"/>
      <rect x="10" y="34" width="36" height="3.2" rx="1" fill="#0f172a"/>
      <rect x="10" y="38.5" width="80" height="1" fill="#cbd5e1"/>
      ${bars(10, 42.5, 80, 3, '#cbd5e1', 5)}
      <rect x="10" y="61" width="34" height="3.2" rx="1" fill="#0f172a"/>
      <rect x="10" y="65.5" width="80" height="1" fill="#cbd5e1"/>
      ${bars(10, 69.5, 80, 4, '#cbd5e1', 5)}
      <rect x="10" y="93" width="38" height="3.2" rx="1" fill="#0f172a"/>
      <rect x="10" y="97.5" width="80" height="1" fill="#cbd5e1"/>
      ${bars(10, 101.5, 80, 3, '#94a3b8', 5)}
      <rect x="10" y="120" width="32" height="3.2" rx="1" fill="#0f172a"/>
      <rect x="10" y="124.5" width="80" height="1" fill="#cbd5e1"/>
      ${bars(10, 128, 80, 2, '#94a3b8', 5)}
    </svg>`;
  }

  if (base === 't11') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="10" y="11" width="52" height="6" rx="2" fill="#0f172a"/>
      <rect x="10" y="20" width="38" height="3" rx="1.5" fill="${a}"/>
      <rect x="10" y="28" width="80" height="1.8" fill="${a}"/>
      <rect x="10" y="36" width="80" height="6" fill="#f1f5f9"/><rect x="10" y="36" width="3" height="6" fill="${a}"/>
      ${bars(10, 46, 80, 3, '#cbd5e1', 6)}
      <rect x="10" y="68" width="80" height="6" fill="#f1f5f9"/><rect x="10" y="68" width="3" height="6" fill="${a}"/>
      ${bars(10, 78, 80, 4, '#cbd5e1', 6)}
      <rect x="10" y="106" width="28" height="3.5" rx="1" fill="${a}"/>
      <rect x="10" y="111" width="80" height="1" fill="${a}"/>
      ${bars(10, 116, 36, 3, '#94a3b8', 6)}
      ${bars(54, 116, 36, 3, '#94a3b8', 6)}
    </svg>`;
  }

  if (base === 't10' || base === 't12') {
    const leftPic = base === 't12';
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      ${leftPic ? `<rect x="8" y="8" width="84" height="28" rx="4" fill="#f8fafc"/>` : ''}
      ${leftPic ? `<circle cx="21" cy="22" r="9.5" fill="#94a3b8" stroke="${a}" stroke-width="2"/>` : `<rect x="72" y="10" width="18" height="22" rx="2.5" fill="#94a3b8" stroke="${a}" stroke-width="1.6"/>`}
      <rect x="${leftPic ? 36 : 10}" y="13" width="46" height="5.5" rx="2" fill="${leftPic ? '#0f172a' : a}"/>
      <rect x="${leftPic ? 36 : 10}" y="22" width="36" height="3" rx="1.5" fill="${leftPic ? a : '#64748b'}"/>
      <rect x="10" y="38" width="80" height="1.8" fill="${a}"/>
      <rect x="10" y="45" width="34" height="3.5" rx="1" fill="${a}"/>
      ${bars(10, 52, 80, 3, '#cbd5e1', 6)}
      <rect x="10" y="74" width="30" height="3.5" rx="1" fill="${a}"/>
      ${bars(10, 81, 80, 4, '#cbd5e1', 6)}
      <rect x="10" y="109" width="28" height="3.5" rx="1" fill="${a}"/>
      ${bars(10, 116, 36, 3, '#94a3b8', 6)}
      ${bars(54, 116, 36, 3, '#94a3b8', 6)}
    </svg>`;
  }

  // t3: Navy (Top-left curved corner + card sidebar + circle icon headings)
  if (base === 't3') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <path d="M0 0H37C25 6 11 17 0 34Z" fill="${a}"/>
      <circle cx="20" cy="20" r="11.5" fill="#94a3b8" stroke="#ffffff" stroke-width="2.2"/>
      <rect x="6" y="37" width="27" height="4.5" rx="1.5" fill="${a}"/>
      <rect x="6" y="44" width="21" height="2.4" rx="1" fill="#64748b"/>
      <rect x="4.5" y="52" width="30" height="82" rx="4" fill="#f1f5fd"/>
      ${bars(8.5, 60, 22, 4, '#94a3b8', 6.5)}
      ${bars(8.5, 95, 22, 4, '#94a3b8', 6.5)}
      <circle cx="45" cy="17" r="3.4" fill="${a}"/><rect x="51" y="15" width="32" height="3.8" rx="1.5" fill="${a}"/>
      ${bars(45, 24, 47, 3, '#cbd5e1', 6)}
      <circle cx="45" cy="50" r="3.4" fill="${a}"/><rect x="51" y="48" width="29" height="3.8" rx="1.5" fill="${a}"/>
      ${bars(45, 57, 47, 5, '#cbd5e1', 6)}
      <circle cx="45" cy="96" r="3.4" fill="${a}"/><rect x="51" y="94" width="27" height="3.8" rx="1.5" fill="${a}"/>
      ${bars(45, 103, 47, 4, '#cbd5e1', 6)}
    </svg>`;
  }

  // t4: Banner (Left orange header + Right dark sidebar + Boxed sidebar titles)
  if (base === 't4') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="0" y="0" width="66" height="31" fill="${a}"/>
      <rect x="66" y="0" width="34" height="140" fill="#2b2b2b"/>
      <circle cx="83" cy="19" r="10.2" fill="#94a3b8" stroke="${a}" stroke-width="2"/>
      <rect x="8" y="10" width="45" height="5.5" rx="2" fill="#ffffff"/>
      <rect x="8" y="18.5" width="33" height="2.8" rx="1.4" fill="#ffffff" opacity="0.88"/>
      <rect x="8" y="39" width="50" height="5.5" fill="${a}"/>
      ${bars(8, 49, 50, 4, '#cbd5e1', 6.2)}
      <rect x="8" y="79" width="50" height="5.5" fill="${a}"/>
      ${bars(8, 89, 50, 5, '#cbd5e1', 6.2)}
      <rect x="71" y="40" width="24" height="4.5" fill="none" stroke="${a}" stroke-width="1"/>
      ${bars(71, 50, 24, 5, '#64748b', 6.5)}
      <rect x="71" y="90" width="24" height="4.5" fill="none" stroke="${a}" stroke-width="1"/>
      ${bars(71, 100, 24, 4, '#64748b', 6.5)}
    </svg>`;
  }

  // t1: Slate (Rounded bottom-right .ph + white gap + rounded top-right .sd)
  if (base === 't1') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <path d="M0 0H35V24Q35 35 23 35H0Z" fill="#2f3a4f"/>
      <path d="M0 40H24Q35 40 35 51V140H0Z" fill="#2f3a4f"/>
      <circle cx="17.5" cy="17.5" r="10" fill="#94a3b8" stroke="#cfd8e3" stroke-width="2"/>
      <rect x="42" y="11" width="44" height="5.5" rx="1.5" fill="#2f3a4f"/>
      <rect x="42" y="19.5" width="32" height="2.8" rx="1" fill="${a}"/>
      <rect x="6" y="48" width="21" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="52.5" width="22" height="1" fill="${a}"/>
      ${bars(6, 57, 22, 4, '#94a3b8', 6.5)}
      <rect x="6" y="90" width="21" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="94.5" width="22" height="1" fill="${a}"/>
      ${bars(6, 99, 22, 4, '#94a3b8', 6.5)}
      <rect x="42" y="38" width="30" height="3.2" rx="1" fill="#2f3a4f"/>
      <rect x="42" y="43" width="50" height="1.2" fill="${a}"/>
      ${bars(42, 48, 50, 4, '#cbd5e1', 6.2)}
      <rect x="42" y="79" width="30" height="3.2" rx="1" fill="#2f3a4f"/>
      <rect x="42" y="84" width="50" height="1.2" fill="${a}"/>
      ${bars(42, 89, 50, 5, '#cbd5e1', 6.2)}
    </svg>`;
  }

  // t2: Ring (Dark sidebar + double ring + protruding dark rounded-right heading pills)
  if (base === 't2') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="0" y="0" width="35" height="140" fill="#262626"/>
      <circle cx="17.5" cy="19" r="11.8" fill="none" stroke="${a}" stroke-width="2.2"/>
      <circle cx="17.5" cy="19" r="8.6" fill="#94a3b8"/>
      <rect x="42" y="11" width="44" height="5.5" rx="1.5" fill="#262626"/>
      <rect x="42" y="19.5" width="32" height="2.8" rx="1" fill="${a}"/>
      <rect x="6" y="40" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="44" width="22" height="1" fill="${a}"/>
      ${bars(6, 49, 23, 5, '#64748b', 6.5)}
      <rect x="6" y="89" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="93" width="22" height="1" fill="${a}"/>
      ${bars(6, 98, 23, 4, '#64748b', 6.5)}
      <path d="M35 37H73A3.5 3.5 0 0 1 73 44H35Z" fill="#262626"/>
      <rect x="42" y="48" width="1.2" height="22" fill="#d1d5db"/>
      ${bars(46, 49, 46, 4, '#cbd5e1', 5.8)}
      <path d="M35 77H71A3.5 3.5 0 0 1 71 84H35Z" fill="#262626"/>
      <rect x="42" y="88" width="1.2" height="28" fill="#d1d5db"/>
      ${bars(46, 89, 46, 5, '#cbd5e1', 5.8)}
    </svg>`;
  }

  // t5: Timeline (Dark sidebar + horizontal accent bar under photo + left-striped gray headers + timeline dots)
  if (base === 't5') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="0" y="0" width="35" height="140" fill="#2c2c2e"/>
      <circle cx="17.5" cy="18" r="10" fill="#94a3b8" stroke="${a}" stroke-width="2"/>
      <rect x="0" y="33" width="35" height="2.5" fill="${a}"/>
      <rect x="42" y="11" width="44" height="5.5" rx="1.5" fill="#2c2c2e"/>
      <rect x="42" y="19.5" width="32" height="2.8" rx="1" fill="${a}"/>
      <rect x="6" y="43" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="47" width="22" height="0.8" fill="#64748b"/>
      ${bars(6, 52, 23, 5, '#64748b', 6.5)}
      <rect x="6" y="90" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.9"/>
      <rect x="6" y="94" width="22" height="0.8" fill="#64748b"/>
      ${bars(6, 99, 23, 4, '#64748b', 6.5)}
      <rect x="42" y="37" width="50" height="6" fill="#f3f4f6"/>
      <rect x="42" y="37" width="2.8" height="6" fill="${a}"/>
      <line x1="45" y1="47" x2="45" y2="70" stroke="#d1d5db" stroke-width="1"/>
      <circle cx="45" cy="50" r="2" fill="${a}"/>
      <circle cx="45" cy="63" r="2" fill="${a}"/>
      ${bars(50, 48, 42, 4, '#cbd5e1', 6)}
      <rect x="42" y="77" width="50" height="6" fill="#f3f4f6"/>
      <rect x="42" y="77" width="2.8" height="6" fill="${a}"/>
      <line x1="45" y1="87" x2="45" y2="120" stroke="#d1d5db" stroke-width="1"/>
      <circle cx="45" cy="90" r="2" fill="${a}"/>
      <circle cx="45" cy="105" r="2" fill="${a}"/>
      ${bars(50, 88, 42, 5, '#cbd5e1', 6)}
    </svg>`;
  }

  // t6: Diagonal (38% diagonal corner on .ph + teardrop rounded-except-bottom-left photo + gray left-striped header + dot headings)
  if (base === 't6') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="0" y="0" width="35" height="140" fill="#2b2b2b"/>
      <polygon points="0,0 26,0 0,26" fill="${a}"/>
      <path d="M17.5,8.5 A10,10 0 1 1 7.5,18.5 L7.5,26.5 Q7.5,28.5 9.5,28.5 L17.5,28.5 A10,10 0 0 0 17.5,8.5Z" fill="#94a3b8" stroke="#ffffff" stroke-width="1.8"/>
      <circle cx="17.5" cy="18.5" r="10" fill="#94a3b8" stroke="#ffffff" stroke-width="1.8"/>
      <rect x="35" y="9" width="65" height="18" fill="#f1f1f1"/>
      <rect x="35" y="9" width="3" height="18" fill="${a}"/>
      <rect x="42" y="13" width="44" height="5" rx="1.5" fill="#2b2b2b"/>
      <rect x="42" y="20" width="30" height="2.6" rx="1" fill="#666666"/>
      <rect x="6" y="42" width="2.2" height="5" fill="${a}"/><rect x="10" y="43" width="19" height="2.8" rx="1" fill="#ffffff"/>
      ${bars(6, 51, 23, 5, '#64748b', 6.5)}
      <rect x="6" y="90" width="2.2" height="5" fill="${a}"/><rect x="10" y="91" width="19" height="2.8" rx="1" fill="#ffffff"/>
      ${bars(6, 99, 23, 4, '#64748b', 6.5)}
      <circle cx="44" cy="39" r="2.3" fill="${a}"/><rect x="48" y="37.5" width="30" height="3.2" rx="1" fill="#2b2b2b"/>
      <rect x="42" y="43" width="50" height="0.8" fill="#dddddd"/>
      ${bars(42, 47, 50, 4, '#cbd5e1', 6.2)}
      <circle cx="44" cy="79" r="2.3" fill="${a}"/><rect x="48" y="77.5" width="28" height="3.2" rx="1" fill="#2b2b2b"/>
      <rect x="42" y="83" width="50" height="0.8" fill="#dddddd"/>
      ${bars(42, 87, 50, 5, '#cbd5e1', 6.2)}
    </svg>`;
  }

  // t7: Wave (Dark sidebar + Dark curved-bottom-left header banner + double white/gold photo border)
  if (base === 't7') {
    return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
      <rect width="100" height="140" fill="#ffffff"/>
      <rect x="0" y="0" width="35" height="140" fill="#2b2b2b"/>
      <path d="M35 0H100V31H60Q35 31 35 7Z" fill="#2b2b2b"/>
      <circle cx="17.5" cy="19" r="11.2" fill="none" stroke="${a}" stroke-width="1.8"/>
      <circle cx="17.5" cy="19" r="9.4" fill="#94a3b8" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="43" y="10" width="44" height="5.2" rx="1.5" fill="#ffffff"/>
      <rect x="43" y="18.5" width="32" height="2.8" rx="1" fill="${a}"/>
      <rect x="6" y="42" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.92"/>
      <rect x="6" y="46" width="22" height="1" fill="${a}"/>
      ${bars(6, 51, 23, 5, '#64748b', 6.5)}
      <rect x="6" y="90" width="22" height="2.8" rx="1" fill="#ffffff" opacity="0.92"/>
      <rect x="6" y="94" width="22" height="1" fill="${a}"/>
      ${bars(6, 99, 23, 4, '#64748b', 6.5)}
      <rect x="42" y="40" width="32" height="3.2" rx="1" fill="#2b2b2b"/>
      <rect x="42" y="44.5" width="50" height="0.8" fill="#999999"/>
      ${bars(42, 49, 50, 4, '#cbd5e1', 6.2)}
      <rect x="42" y="80" width="30" height="3.2" rx="1" fill="#2b2b2b"/>
      <rect x="42" y="84.5" width="50" height="0.8" fill="#999999"/>
      ${bars(42, 89, 50, 5, '#cbd5e1', 6.2)}
    </svg>`;
  }

  // t8: Clean Light (Light gray sidebar + left teal accent bars on headings)
  return `<svg viewBox="0 0 100 140" class="kxcv-mini-svg" aria-hidden="true">
    <rect width="100" height="140" fill="#ffffff"/>
    <rect x="0" y="0" width="35" height="140" fill="#eef1f5"/>
    <circle cx="17.5" cy="19" r="10.2" fill="#94a3b8" stroke="${a}" stroke-width="1.6"/>
    <rect x="42" y="12" width="44" height="5.2" rx="1.5" fill="#0f172a"/>
    <rect x="42" y="20" width="32" height="2.8" rx="1" fill="${a}"/>
    <rect x="6" y="42" width="22" height="3" rx="1" fill="${a}"/>
    ${bars(6, 49, 23, 5, '#94a3b8', 6.5)}
    <rect x="6" y="90" width="22" height="3" rx="1" fill="${a}"/>
    ${bars(6, 97, 23, 4, '#94a3b8', 6.5)}
    <rect x="42" y="38" width="2.5" height="5" fill="${a}"/><rect x="46.5" y="39" width="28" height="3" rx="1" fill="${a}"/>
    ${bars(42, 47, 50, 4, '#cbd5e1', 6.2)}
    <rect x="42" y="78" width="2.5" height="5" fill="${a}"/><rect x="46.5" y="79" width="28" height="3" rx="1" fill="${a}"/>
    ${bars(42, 87, 50, 5, '#cbd5e1', 6.2)}
  </svg>`;
}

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

// Default sample CV modeled on the user's attached PDF profile (with generic demo name/contact)
const SAMPLE = {
  tpl: 't3',
  customTplId: '',
  accent: '#0b2a7a',
  fontFamily: 'sans',
  photo: '',
  fontScale: 'auto',
  show: { ...DEFAULT_SHOW },
  name: 'Tanvir Ahmed',
  title: 'AI & Machine Learning Engineer | Python Developer | Digital Marketer',
  phone: '+880 1700-000000',
  email: 'tanvir.ahmed@example.com',
  address: 'Comilla, Bangladesh',
  web: 'linkedin.com/in/tanvir-ahmed',
  about:
    'Motivated Computer Science & Engineering diploma candidate specializing in Python, Machine Learning, and AI-driven automation. Experienced in building predictive models (ANN, CNN), robotics prototypes, and data-backed digital marketing campaigns to deliver practical, measurable results.',
  core: [
    { n: 'Python Programming & Automation' },
    { n: 'Machine Learning & Deep Learning (ANN, CNN)' },
    { n: 'Digital Marketing & SEO Strategy' },
    { n: 'Graphic Design & Visual Content' },
    { n: 'Robotics & IoT Prototyping' },
  ],
  projects: [
    {
      n: 'AI-Driven Predictive Models',
      d: 'Built Student Enrollment, Salary Prediction, and ANN/CNN classification models in Python.\nApplied data preprocessing and feature analysis to improve validation accuracy.',
    },
    {
      n: 'Robotics & IoT Systems',
      d: 'Prototyped Fingerprint Security, Smart Traffic Barrier, and Robotic Hand controllers.\nIntegrated Arduino sensors with Python scripts for real-time hardware automation.',
    },
  ],
  tech: [
    { n: 'Programming & AI', d: 'Python, C++, Scikit-learn, TensorFlow, Keras, Pandas, NumPy' },
    { n: 'Web & Database', d: 'HTML, CSS, JavaScript, PHP, SQL, Firebase' },
    { n: 'Design & Tools', d: 'Adobe Illustrator, Canva, SEO, Arduino, Git, N8N' },
  ],
  edu: [
    {
      deg: 'Diploma in Engineering (Computer Science & Technology)',
      inst: 'Abul Kalam Polytechnic Institute',
      period: '2022 – 2026',
      note: 'Final Semester',
    },
  ],
  exp: [
    {
      role: 'Machine Learning Intern',
      org: 'IT Bangladesh Institute',
      period: 'Ongoing',
      desc: 'Collaborated on real-world ML model training, cleaning, and preprocessing pipelines.\nEvaluated ANN and CNN architectures for deployment-ready classification tasks.',
    },
    {
      role: 'Founder & Lead Creator',
      org: 'Tech & Robotics Studio',
      period: '2022 – Present',
      desc: 'Produced technical tutorials, robotics builds, and workflow automation demos.\nManaged content planning, visual branding, and organic audience growth.',
    },
  ],
  skills: [
    { n: 'Python & Machine Learning', l: 94 },
    { n: 'Web & Database (JS/SQL)', l: 86 },
    { n: 'Digital Marketing & SEO', l: 84 },
    { n: 'Graphic Design', l: 80 },
  ],
  langs: [
    { n: 'Bengali', l: 'Native' },
    { n: 'English', l: 'Professional' },
  ],
  certs: [
    { n: '1st Place Winner – Upazila Science Fair | 2024' },
    { n: 'Machine Learning & Deep Learning Certificate | 2024' },
  ],
  refs: [],
};

const BLANK_CV = {
  tpl: 't3',
  customTplId: '',
  accent: '#0b2a7a',
  fontFamily: 'sans',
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
  exp: [
    'কাজের অভিজ্ঞতা (Experience)',
    [
      ['role', 'পদবি'],
      ['org', 'প্রতিষ্ঠান'],
      ['period', 'সময়'],
      ['desc', 'বিবরণ (প্রতি লাইনে একটি পয়েন্ট)', 'ta'],
    ],
    { role: '', org: '', period: '', desc: '' },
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
  projects: [
    'একাডেমিক ও প্রজেক্টসমূহ (Projects)',
    [
      ['n', 'প্রজেক্টের নাম'],
      ['d', 'বিবরণ (প্রতি লাইনে একটি পয়েন্ট)', 'ta'],
    ],
    { n: '', d: '' },
  ],
  core: ['মূল দক্ষতা (Core Skills)', [['n', 'দক্ষতা']], { n: '' }],
  tech: [
    'টেকনিক্যাল ও সফটওয়্যার স্কিল',
    [
      ['n', 'ক্যাটাগরি'],
      ['d', 'স্কিলসমূহ', 'ta'],
    ],
    { n: '', d: '' },
  ],
  skills: [
    'দক্ষতা লেভেলসহ (Skill Bars)',
    [
      ['n', 'দক্ষতার নাম'],
      ['l', 'লেভেল', 'r'],
    ],
    { n: '', l: 80 },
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

let stylesInjected = false;
function ensureCvAssets() {
  if (!document.getElementById('kxcv-google-fonts')) {
    const link = document.createElement('link');
    link.id = 'kxcv-google-fonts';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&family=Oswald:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap';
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

    /* ===== FULL-VIEWPORT 3-COLUMN STUDIO SHELL ===== */
    #kxcv-studio {
      position: fixed;
      top: 64px;
      left: 0;
      right: 0;
      bottom: 0;
      max-width: 100%;
      overflow: hidden;
      z-index: 30;
      display: flex;
      flex-direction: column;
      background: var(--kx-bg, #eef1f6);
      font-family: 'Hind Siliguri', 'Plus Jakarta Sans', sans-serif;
    }
    @media (min-width: 640px) {
      #kxcv-studio { top: 74px; }
    }

    #kxcv-topbar {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 12px;
      border-bottom: 1px solid var(--kx-border, #d8dee8);
      background: var(--kx-card, #ffffff);
      overflow-x: auto;
      scrollbar-width: none;
    }
    #kxcv-topbar::-webkit-scrollbar { display: none; }
    .kxcv-seg {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px;
      border-radius: 10px;
      background: var(--kx-card-alt, #f1f5f9);
      border: 1px solid var(--kx-border, #e2e8f0);
      flex: none;
    }
    html.dark .kxcv-seg { background: #0a142a; }
    .kxcv-seg button {
      border: 0;
      background: transparent;
      color: var(--kx-muted, #475569);
      padding: 6px 10px;
      border-radius: 7px;
      font: 700 12px/1.38 'Hind Siliguri','Plus Jakarta Sans',sans-serif;
      cursor: pointer;
      white-space: nowrap;
      transition: background .15s ease, color .15s ease;
    }
    .kxcv-seg button.on {
      background: #0284c7;
      color: #ffffff;
    }
    html.dark .kxcv-seg button.on {
      background: #00d2ff;
      color: #071022;
    }

    #kxcv-body {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(360px, 435px) minmax(0, 1fr);
    }

    #kxcv-col-editor {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      border-right: 1px solid var(--kx-border, #d8dee8);
      background: var(--kx-card, #ffffff);
    }

    /* Exclusive Tab Panes (100% immune to Tailwind specificity conflicts) */
    #kxcv-pane-ai,
    #kxcv-pane-manual,
    #kxcv-col-design {
      display: none !important;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      overflow: hidden;
    }
    #kxcv-pane-ai.is-active {
      display: flex !important;
      padding: 12px 14px 14px;
      gap: 9px;
    }
    #kxcv-pane-manual.is-active {
      display: block !important;
      overflow-y: auto;
      padding: 14px 14px 28px;
      overscroll-behavior: contain;
    }
    #kxcv-col-design.is-active {
      display: flex !important;
      background: var(--kx-card-alt, #f8fafc);
    }
    html.dark #kxcv-col-design.is-active {
      background: #0b152b;
    }

    .kxcv-pane-scroll {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 14px 14px 24px;
      overscroll-behavior: contain;
    }
    #kxcv-chat-log {
      flex: 1;
      min-height: 150px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border-radius: 10px;
      border: 1px solid var(--kx-border, #d9dde5);
      background: var(--kx-card-alt, #f8fafc);
      overscroll-behavior: contain;
    }
    html.dark #kxcv-chat-log { background: rgba(8, 16, 36, 0.78); }
    .kxcv-msg {
      max-width: 92%;
      padding: 8px 11px;
      border-radius: 10px;
      font-size: 12px;
      line-height: 1.5;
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
    html.dark .kxcv-msg-err { color: #fecaca; }

    /* Right Preview Column */
    #kxcv-right {
      display: flex;
      flex-direction: column;
      min-height: 0;
      min-width: 0;
      overflow: hidden;
      background: var(--kx-bg, #e6ebf2);
    }
    html.dark #kxcv-right { background: #060c1c; }

    #kxcv-stage-wrap {
      position: relative;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #kxcv-ats-corner {
      position: absolute;
      top: 10px;
      right: 12px;
      z-index: 20;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    #kxcv-ats-score-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 30px;
      padding: 0 10px;
      border-radius: 9px;
      border: 1px solid var(--kx-border, #cbd5e1);
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(8px);
      color: #0f172a;
      font: 700 11.5px/1 'Plus Jakarta Sans','Hind Siliguri',sans-serif;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
      cursor: pointer;
      transition: transform .12s ease, border-color .12s ease;
    }
    #kxcv-ats-score-btn:hover { transform: translateY(-1px); border-color: #0284c7; }
    html.dark #kxcv-ats-score-btn {
      background: rgba(11, 21, 43, 0.92);
      border-color: rgba(148, 163, 184, 0.28);
      color: #f8fafc;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
    }
    #kxcv-ats-score-btn .ats-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      flex: none;
    }
    #kxcv-ats-score-btn.is-mid .ats-dot { background: #f59e0b; }
    #kxcv-ats-score-btn.is-low .ats-dot { background: #ef4444; }
    #kxcv-ats-popover {
      display: none;
      margin-top: 6px;
      width: min(270px, calc(100vw - 28px));
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px solid var(--kx-border, #cbd5e1);
      background: rgba(255, 255, 255, 0.98);
      backdrop-filter: blur(12px);
      color: #0f172a;
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18);
      font-size: 11.5px;
      line-height: 1.4;
    }
    #kxcv-ats-popover.open { display: block; }
    html.dark #kxcv-ats-popover {
      background: rgba(11, 21, 43, 0.97);
      border-color: rgba(148, 163, 184, 0.25);
      color: #f1f5f9;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55);
    }

    #kxcv-stage {
      flex: 1;
      min-height: 0;
      overflow: auto;
      padding: 16px 20px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
    }
    #kxcv-stage.is-fit {
      align-items: center;
      overflow: hidden;
      padding: 10px 14px;
    }
    #kxcv-stage.is-manual {
      display: grid;
      place-items: safe center;
      overflow: auto;
      padding: 20px;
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
      box-shadow: 0 12px 36px rgba(15, 23, 42, 0.22);
      border-radius: 2px;
    }
    html.dark #kxcv-sheet { box-shadow: 0 18px 50px rgba(0, 0, 0, 0.65); }

    /* Form Controls inside Editor & Design Columns */
    #kxcv-studio details.kxcv-acc {
      border: 1px solid var(--kx-border, #d9dde5);
      border-radius: 10px;
      margin-bottom: 9px;
      background: var(--kx-card, #fff);
      overflow: hidden;
    }
    #kxcv-studio details.kxcv-acc > summary {
      cursor: pointer;
      padding: 10px 12px;
      font-weight: 700;
      font-size: 12.5px;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--kx-text, #1d2433);
      user-select: none;
    }
    #kxcv-studio details.kxcv-acc > summary::-webkit-details-marker { display: none; }
    #kxcv-studio details.kxcv-acc > summary::after {
      content: "+";
      font-size: 16px;
      font-weight: 600;
      color: var(--kx-subtle, #64748b);
    }
    #kxcv-studio details.kxcv-acc[open] > summary::after { content: "−"; }
    #kxcv-studio .kxcv-bd {
      padding: 4px 12px 12px;
      border-top: 1px solid var(--kx-border, rgba(148,163,184,0.2));
    }
    #kxcv-studio label.kxcv-lbl {
      display: block;
      font-size: 11px;
      font-weight: 600;
      color: var(--kx-subtle, #64748b);
      margin: 8px 0 3px;
    }
    #kxcv-studio input.kxcv-inp,
    #kxcv-studio textarea.kxcv-inp,
    #kxcv-studio select.kxcv-inp {
      width: 100%;
      border: 1px solid var(--kx-input-border, #cbd5e1);
      border-radius: 8px;
      padding: 7px 10px;
      font: 12.5px/1.45 'Hind Siliguri','Plus Jakarta Sans',sans-serif;
      color: var(--kx-text, #0f172a);
      background: var(--kx-input-bg, #ffffff);
    }
    #kxcv-studio textarea.kxcv-inp { min-height: 58px; resize: vertical; }
    #kxcv-studio input.kxcv-inp:focus,
    #kxcv-studio textarea.kxcv-inp:focus,
    #kxcv-studio select.kxcv-inp:focus {
      outline: none;
      border-color: #0284c7;
      box-shadow: 0 0 0 2px rgba(2,132,199,0.18);
    }
    #kxcv-studio .kxcv-row {
      border: 1px dashed var(--kx-border, #cbd5e1);
      border-radius: 9px;
      padding: 6px 10px 10px;
      margin-top: 8px;
      position: relative;
      background: var(--kx-card-alt, rgba(248,250,252,0.7));
    }
    #kxcv-studio .kxcv-del {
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
    html.dark #kxcv-studio .kxcv-del { color: #f87171; background: rgba(239,68,68,0.2); }
    #kxcv-studio .kxcv-add {
      margin-top: 9px;
      width: 100%;
      padding: 7px;
      border: 1px dashed #0284c7;
      color: #0284c7;
      background: rgba(2,132,199,0.06);
      border-radius: 8px;
      cursor: pointer;
      font: 600 12px/1.2 'Hind Siliguri','Plus Jakarta Sans',sans-serif;
    }
    html.dark #kxcv-studio .kxcv-add { color: #00D2FF; border-color: rgba(0,210,255,0.5); background: rgba(0,210,255,0.08); }

    /* Visual Template Gallery (Large Realistic Mini-A4 Previews) */
    .kxcv-tpl-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 9px;
    }
    .kxcv-tpl-card {
      position: relative;
      border: 2px solid var(--kx-border, #d8dee8);
      background: var(--kx-card, #ffffff);
      border-radius: 9px;
      padding: 5px;
      cursor: pointer;
      text-align: left;
      transition: border-color .15s ease, transform .15s ease;
    }
    .kxcv-tpl-card:hover {
      border-color: #0284c7;
      transform: translateY(-1px);
    }
    .kxcv-tpl-card.on {
      border-color: #ea580c;
      box-shadow: 0 0 0 2px rgba(234, 88, 12, 0.16);
    }
    .kxcv-mini-svg {
      display: block;
      width: 100%;
      aspect-ratio: 100 / 140;
      border-radius: 5px;
      border: 1px solid rgba(148, 163, 184, 0.35);
      background: #fff;
    }
    .kxcv-tpl-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      margin-top: 5px;
      padding: 0 2px;
      font-size: 11px;
      font-weight: 700;
      color: var(--kx-text, #0f172a);
    }
    .kxcv-tpl-del {
      position: absolute;
      top: 7px;
      left: 7px;
      width: 19px;
      height: 19px;
      border: 0;
      border-radius: 50%;
      background: rgba(15,23,42,0.75);
      color: #fff;
      font-size: 12px;
      line-height: 19px;
      cursor: pointer;
    }

    /* Interactive Photo Crop Modal */
    #kxcv-crop-modal {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: rgba(8, 15, 32, 0.72);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    #kxcv-crop-modal.open { display: flex; }
    .kxcv-crop-card {
      width: 100%;
      max-width: min(400px, calc(100vw - 24px));
      max-height: 90dvh;
      overflow-y: auto;
      border-radius: 14px;
      border: 1px solid var(--kx-border, #d8dee8);
      background: var(--kx-card, #ffffff);
      padding: 16px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }
    #kxcv-crop-cv {
      display: block;
      width: min(244px, calc(100vw - 88px));
      height: min(244px, calc(100vw - 88px));
      margin: 10px auto 0;
      border-radius: 12px;
      border: 1px solid var(--kx-border, #cbd5e1);
      cursor: grab;
      touch-action: none;
      background: #0f172a;
    }
    #kxcv-crop-cv:active { cursor: grabbing; }

    /* Responsive Breakpoints (Tablet & Mobile) */
    #kxcv-mobile-tabs { display: none; }
    #kxcv-mob-preview-bar { display: none; }
    .kxcv-mob-only { display: none; }
    @media (max-width: 980px) {
      .kxcv-desk-only { display: none !important; }
      .kxcv-mob-only { display: inline-flex; }
      #kxcv-studio { bottom: calc(56px + env(safe-area-inset-bottom, 0px)); }
      #kxcv-topbar {
        padding: 6px 10px;
        gap: 8px;
      }
      #kxcv-topbar .kxcv-seg { display: none !important; }
      #kxcv-body {
        position: relative;
        display: block;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      /* Keep preview sheet in layout (visibility:hidden instead of display:none) so A4 auto-fit math stays 100% identical to desktop */
      #kxcv-col-editor, #kxcv-right {
        position: absolute;
        inset: 0;
        height: 100%;
        width: 100%;
        border: 0;
      }
      #kxcv-studio.mob-edit #kxcv-right {
        visibility: hidden;
        pointer-events: none;
        z-index: 0;
      }
      #kxcv-studio.mob-edit #kxcv-col-editor {
        visibility: visible;
        pointer-events: auto;
        z-index: 2;
      }
      #kxcv-studio.mob-view #kxcv-col-editor {
        visibility: hidden;
        pointer-events: none;
        z-index: 0;
      }
      #kxcv-studio.mob-view #kxcv-right {
        visibility: visible;
        pointer-events: auto;
        z-index: 2;
      }
      #kxcv-pane-ai.is-active {
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 12px 12px 24px;
        gap: 10px;
      }
      #kxcv-chat-log {
        flex: none;
        min-height: 145px;
        max-height: 36vh;
      }
      #kxcv-pane-manual.is-active,
      .kxcv-pane-scroll {
        padding: 12px 12px 28px;
      }
      #kxcv-studio input.kxcv-inp,
      #kxcv-studio textarea.kxcv-inp,
      #kxcv-studio select.kxcv-inp {
        font-size: 14px;
        padding: 9px 11px;
        min-height: 40px;
      }
      #kxcv-studio details.kxcv-acc > summary {
        min-height: 44px;
        font-size: 13px;
      }
      #kxcv-mob-preview-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 10px;
        border-bottom: 1px solid var(--kx-border, #d8dee8);
        background: var(--kx-card, #ffffff);
        overflow-x: auto;
        scrollbar-width: none;
      }
      #kxcv-mob-preview-bar::-webkit-scrollbar { display: none; }
      #kxcv-stage.is-fit { padding: 8px; }
      #kxcv-stage.is-manual { padding: 12px; }
      #kxcv-mobile-tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        height: calc(56px + env(safe-area-inset-bottom, 0px));
        padding-bottom: env(safe-area-inset-bottom, 0px);
        z-index: 35;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(10px);
        border-top: 1px solid var(--kx-border, #d9dde5);
      }
      html.dark #kxcv-mobile-tabs {
        background: rgba(11, 21, 43, 0.96);
      }
      #kxcv-mobile-tabs button {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        min-height: 48px;
        border: 0;
        background: transparent;
        font: 700 10.5px/1.1 'Hind Siliguri','Plus Jakarta Sans',sans-serif;
        color: var(--kx-subtle, #64748b);
        cursor: pointer;
        transition: color .15s ease, background .15s ease;
      }
      #kxcv-mobile-tabs button svg {
        width: 18px;
        height: 18px;
        stroke: currentColor;
        fill: none;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      #kxcv-mobile-tabs button.on {
        color: #ea580c;
        background: rgba(234, 88, 12, 0.07);
        box-shadow: inset 0 2.5px 0 #ea580c;
      }
      html.dark #kxcv-mobile-tabs button.on {
        color: #fb923c;
        background: rgba(251, 146, 60, 0.1);
        box-shadow: inset 0 2.5px 0 #fb923c;
      }
    }

    /* ===== STRICT 1-PAGE A4 CV SHEET (794 x 1123 px) ===== */
    .kx-cv {
      width: 794px;
      height: 1123px;
      min-height: 1123px;
      max-height: 1123px;
      overflow: hidden;
      background: #fff;
      display: grid;
      grid-template-columns: 264px 1fr;
      grid-template-rows: auto 1fr;
      font: 13.2px/1.48 var(--f, 'Poppins','Hind Siliguri',sans-serif);
      color: #1f2937;
      --sb: #2f3a4f;
      --sf: #fff;
      --h: #2f3a4f;
      --k: 1;
      text-align: left;
    }
    .kx-cv * { box-sizing: border-box; }
    .kx-cv .ph { grid-area: 1/1; background: var(--sb); padding: 26px 0 12px; display: flex; justify-content: center; }
    .kx-cv .hd { grid-area: 1/2; padding: 32px 34px 14px; }
    .kx-cv .sd, .kx-cv .mn { display: flex; flex-direction: column; justify-content: flex-start; font-size: calc(13px * var(--k, 1)); }
    .kx-cv .sd { grid-area: 2/1; background: var(--sb); color: var(--sf); padding: 10px 20px 22px; }
    .kx-cv .mn { grid-area: 2/2; padding: 12px 34px 22px; }
    .kx-cv .pic { width: 136px; height: 136px; border-radius: 50%; border: 5px solid var(--a); background: #94a3b8; display: flex; align-items: center; justify-content: center; font-size: 40px; font-weight: 600; color: #fff; overflow: hidden; }
    .kx-cv .pic img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit; image-rendering: auto; }
    .kx-cv.no-photo .pic { display: none; }
    .kx-cv:not(.t3):not(.ats).no-photo .ph { padding: 14px 0 4px; }
    .kx-cv .hd h1 { font-size: calc(29px * var(--hk, 1)); line-height: 1.2; margin: 0; font-weight: 700; text-transform: uppercase; color: var(--h); word-break: break-word; overflow-wrap: anywhere; }
    .kx-cv .hd p { letter-spacing: 1.4px; text-transform: uppercase; color: var(--a); margin: 7px 0 0; font-size: calc(11.6px * var(--hk, 1)); line-height: 1.38; font-weight: 600; word-break: break-word; overflow-wrap: anywhere; }
    .kx-cv .sec { margin-bottom: 1.08em; }
    .kx-cv .sec:last-child { margin-bottom: 0; }
    .kx-cv .sec h3 { font-size: 1.05em; line-height: 1.28; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 .58em; padding-top: 1px; padding-bottom: 6px; border-bottom: 2px solid var(--a); font-weight: 600; }
    .kx-cv .sd .sec h3 { color: var(--sf); }
    .kx-cv .mn .sec h3 { color: var(--h); }
    .kx-cv .it { margin-bottom: .64em; }
    .kx-cv .it:last-child { margin-bottom: 0; }
    .kx-cv .it b { display: block; font-weight: 600; line-height: 1.35; margin-bottom: 1px; word-break: break-word; }
    .kx-cv .it i { display: block; font-style: normal; color: #555; font-size: .91em; line-height: 1.36; margin-top: 1px; word-break: break-word; }
    .kx-cv .it p { margin: 3px 0 0; font-size: .94em; line-height: 1.46; white-space: pre-line; word-break: break-word; }
    .kx-cv .sd .it i { color: inherit; opacity: .84; }
    .kx-cv .bl { display: flex; align-items: flex-start; gap: 7px; font-size: .94em; line-height: 1.44; margin: .18em 0; word-break: break-word; }
    .kx-cv .bl > span:last-child { flex: 1; min-width: 0; }
    .kx-cv .bl .bl-dot { flex: none; margin-top: .5em; width: 4.5px; height: 4.5px; border-radius: 50%; background: var(--a); pointer-events: none; }
    .kx-cv .ct div { margin-bottom: .42em; font-size: .92em; line-height: 1.38; word-break: break-word; }
    .kx-cv .ct small { display: block; color: var(--a); font-size: .78em; line-height: 1.3; text-transform: uppercase; letter-spacing: .6px; font-weight: 600; margin-bottom: 1px; }
    .kx-cv .sb { height: 5px; background: rgba(128,128,128,.35); border-radius: 3px; margin-top: 6px; overflow: hidden; }
    .kx-cv .sb span { display: block; height: 100%; background: var(--a); border-radius: 3px; }
    .kx-cv .about { white-space: pre-line; font-size: .96em; line-height: 1.52; word-break: break-word; }
    .kx-cv .ic, .kx-cv .shape { display: none; }

    /* Protect Bengali script ligatures & prevent letter-spacing/line collisions */
    .kx-cv.is-bn h1,
    .kx-cv.is-bn .hd p,
    .kx-cv.is-bn .sec h3,
    .kx-cv.is-bn .ct small { letter-spacing: 0 !important; text-transform: none !important; line-height: 1.34 !important; }
    .kx-cv.is-bn .it b,
    .kx-cv.is-bn .it i,
    .kx-cv.is-bn .it p,
    .kx-cv.is-bn .bl,
    .kx-cv.is-bn .about { line-height: 1.52; }

    .kx-cv .it .bl { margin-top: 3px; }

    /* Balanced Airy Density Mode when concise CVs have generous vertical space */
    .kx-cv.is-airy { line-height: 1.54; }
    .kx-cv.is-airy .sec { margin-bottom: 1.28em; }
    .kx-cv.is-airy .it { margin-bottom: .76em; }
    .kx-cv.is-airy .about { line-height: 1.58; }
    .kx-cv.is-airy.ats { padding: 36px 46px; }
    .kx-cv.is-airy.ats .sec { margin-bottom: 1.15em; }

    /* Automatic 1-Page Compact Density Modes (triggered smoothly by auto-fit when content is rich) */
    .kx-cv.is-dense { line-height: 1.42; --hk: 0.92; }
    .kx-cv.is-dense .ph { padding: 18px 0 10px; }
    .kx-cv.is-dense .hd { padding: 24px 30px 12px; }
    .kx-cv.is-dense .sd { padding: 8px 18px 16px; }
    .kx-cv.is-dense .mn { padding: 8px 30px 16px; }
    .kx-cv.is-dense .pic { width: 116px; height: 116px; border-width: 4px; }
    .kx-cv.is-dense .sec { margin-bottom: .84em; }
    .kx-cv.is-dense .sec h3 { padding-bottom: 5px; margin-bottom: .5em; }
    .kx-cv.is-dense .it { margin-bottom: .48em; }
    .kx-cv.is-dense .ct div { margin-bottom: .28em; }

    .kx-cv.is-ultra { line-height: 1.36; --hk: 0.85; }
    .kx-cv.is-ultra .ph { padding: 14px 0 8px; }
    .kx-cv.is-ultra .hd { padding: 18px 26px 10px; }
    .kx-cv.is-ultra .sd { padding: 6px 16px 14px; }
    .kx-cv.is-ultra .mn { padding: 6px 26px 14px; }
    .kx-cv.is-ultra .pic { width: 98px; height: 98px; border-width: 3px; font-size: 30px; }
    .kx-cv.is-ultra .sec { margin-bottom: .68em; }
    .kx-cv.is-ultra .sec h3 { margin-bottom: .44em; padding-bottom: 5px; }
    .kx-cv.is-ultra .it { margin-bottom: .38em; }
    .kx-cv.is-ultra .bl { margin: .14em 0; }

    /* t1 rounded corners */
    .kx-cv.t1 .ph { margin-bottom: 10px; border-radius: 0 0 64px 0; }
    .kx-cv.t1 .sd { border-top-right-radius: 54px; padding-top: 22px; padding-right: 22px; }
    .kx-cv.t1 .pic { border-color: #cfd8e3; }

    /* t2 dark + orange */
    .kx-cv.t2 { --sb: #262626; --h: #262626; }
    .kx-cv.t2 .ph { padding: 34px 0 24px; }
    .kx-cv.t2.is-dense .ph { padding: 22px 0 16px; }
    .kx-cv.t2 .pic { border: 0; box-shadow: 0 0 0 6px var(--sb), 0 0 0 12px var(--a); }
    .kx-cv.t2 .sd { padding-top: 14px; }
    .kx-cv.t2 .mn .sec h3 { background: #262626; color: #fff; border: 0; padding: 6px 18px 8px 34px; margin-left: -34px; border-radius: 0 22px 22px 0; line-height: 1.28; }
    .kx-cv.t2 .mn .it { border-left: 2px solid #d1d5db; padding-left: 14px; margin-left: 4px; }

    /* t3 navy */
    .kx-cv.t3 { --sb: #fff; --sf: #1d2433; --h: var(--a); grid-template-rows: auto auto 1fr; }
    .kx-cv.t3 .ph { grid-area: 1/1; background: #fff; position: relative; padding: 22px 0 18px; overflow: hidden; }
    .kx-cv.t3.is-dense .ph { padding: 14px 0 12px; }
    .kx-cv.t3 .hd { grid-area: 2/1; padding: 0 14px 12px 20px; }
    .kx-cv.t3 .sd { grid-area: 3/1; background: #f1f5fd; margin: 2px 10px 16px 8px; border-radius: 12px; padding: 15px 14px 16px; }
    .kx-cv.t3 .mn { grid-area: 1/2/4/3; padding: 28px 32px 22px 20px; }
    .kx-cv.t3.is-dense .mn { padding: 20px 28px 16px 18px; }
    .kx-cv.t3 .shape { display: block; position: absolute; left: 0; top: 0; width: 274px; height: 100%; z-index: 0; }
    .kx-cv.t3.no-photo .ph { min-height: 82px; padding: 0; }
    .kx-cv.t3.no-photo .shape { height: 82px; }
    .kx-cv.t3.no-photo .hd { padding-top: 8px; }
    .kx-cv .shape .n { fill: var(--h); }
    .kx-cv .shape .a { fill: none; stroke: #c7d5f2; stroke-width: 9; stroke-linecap: round; }
    .kx-cv.t3 .pic { position: relative; z-index: 1; width: 174px; height: 174px; border: 5px solid #fff; box-shadow: 0 3px 14px rgba(11,42,122,.26); }
    .kx-cv.t3.is-dense .pic { width: 144px; height: 144px; }
    .kx-cv.t3.is-ultra .pic { width: 118px; height: 118px; }
    .kx-cv.t3 .hd h1 { font-family: 'Oswald',var(--f, 'Poppins',sans-serif); font-weight: 600; font-size: calc(25px * var(--hk, 1)); line-height: 1.18; letter-spacing: .4px; color: var(--h); }
    .kx-cv.t3 .hd p { color: #667085; letter-spacing: .9px; font-size: 10px; line-height: 1.38; margin: 5px 0 0; }
    .kx-cv .c3 { display: flex; flex-direction: column; gap: 7px; margin-top: 11px; }
    .kx-cv.is-dense .c3 { gap: 5px; margin-top: 8px; }
    .kx-cv .c3 div { display: flex; gap: 8px; align-items: flex-start; font-size: 10.8px; line-height: 1.38; word-break: break-word; }
    .kx-cv .c3 svg { width: 14px; height: 14px; fill: var(--h); flex: none; margin-top: 2px; }
    .kx-cv .c3 b { font-weight: 700; color: #1d2433; }
    .kx-cv.t3 .sec h3 { display: flex; align-items: center; gap: 0.48em; background: none; border: 0; padding: 0; margin: 0 0 0.52em; color: var(--h)!important; text-align: left; font-family: 'Oswald',var(--f, 'Poppins',sans-serif); font-weight: 500; font-size: 1.28em; line-height: 1.26; letter-spacing: .3px; }
    .kx-cv.t3 .mn .sec h3 { font-size: 1.56em; gap: 0.46em; }
    .kx-cv.t3 .ic { display: flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--h); flex: none; width: 1.5em; height: 1.5em; }
    .kx-cv.t3 .mn .ic { width: 1.5em; height: 1.5em; }
    .kx-cv.t3 .ic svg { width: 54%; height: 54%; fill: #fff; }
    .kx-cv.t3 .mn .sec > :not(h3) { margin-left: 2.95em; }
    .kx-cv.t3 .it b { color: var(--h); }
    .kx-cv.t3 .mn .it i { font-style: italic; }
    .kx-cv.t3 .sb span { background: var(--h); }

    /* t4 banner */
    .kx-cv.t4 { grid-template-columns: 1fr 258px; --sb: #2b2b2b; --h: #fff; }
    .kx-cv.t4 .ph { grid-area: 1/2; }
    .kx-cv.t4 .hd { grid-area: 1/1; background: var(--a); color: #fff; padding-top: 40px; padding-bottom: 18px; }
    .kx-cv.t4.is-dense .hd { padding-top: 26px; padding-bottom: 14px; }
    .kx-cv.t4 .hd p { color: #fff; opacity: .94; }
    .kx-cv.t4 .sd { grid-area: 2/2; }
    .kx-cv.t4 .mn { grid-area: 2/1; }
    .kx-cv.t4 .mn .sec h3 { background: var(--a); color: #1f2937; border: 0; padding: 5px 12px 7px; letter-spacing: 1.6px; line-height: 1.28; }
    .kx-cv.t4 .sd .sec h3 { border: 1px solid var(--a); padding: 5px 10px 7px; text-align: center; line-height: 1.28; }

    /* t5 timeline */
    .kx-cv.t5 { --sb: #2c2c2e; --h: #2c2c2e; }
    .kx-cv.t5 .hd h1 { letter-spacing: 1px; }
    .kx-cv.t5 .mn .sec h3 { border: 0; border-left: 5px solid var(--a); padding: 5px 10px 7px 13px; background: #f3f4f6; line-height: 1.28; }
    .kx-cv.t5 .mn .it { border-left: 2px solid #d1d5db; padding-left: 16px; margin-left: 6px; position: relative; }
    .kx-cv.t5 .mn .it::before { content: ""; position: absolute; left: -6px; top: .44em; width: 10px; height: 10px; border-radius: 50%; background: var(--a); }
    .kx-cv.t5 .mn .sec.no-tl .it { border-left: 0; padding-left: 0; margin-left: 0; }
    .kx-cv.t5 .mn .sec.no-tl .it::before { display: none; }
    .kx-cv.t5 .ph { padding-bottom: 15px; border-bottom: 5px solid var(--a); }
    .kx-cv.t5.is-dense .ph { padding-bottom: 11px; }
    .kx-cv.t5 .sd .sec h3 { border-bottom: 1px solid rgba(255,255,255,.32); padding-bottom: 6px; }

    /* t6 diagonal */
    .kx-cv.t6 { --sb: #2b2b2b; --h: #2b2b2b; }
    .kx-cv.t6 .ph { background: linear-gradient(135deg, var(--a) 0 38%, #2b2b2b 38%); }
    .kx-cv.t6 .pic { border: 4px solid #fff; border-radius: 50% 50% 50% 10px; }
    .kx-cv.t6 .hd { background: #f1f1f1; border-left: 6px solid var(--a); margin: 28px 0 8px; padding: 14px 24px 16px; }
    .kx-cv.t6.is-dense .hd { margin: 18px 0 6px; padding: 11px 20px 13px; }
    .kx-cv.t6 .hd p { color: #555; }
    .kx-cv.t6 .sd .sec h3 { border: 0; border-left: 4px solid var(--a); padding: 2px 0 4px 12px; line-height: 1.28; }
    .kx-cv.t6 .mn .sec h3 { border: 0; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 6px; display: flex; align-items: center; gap: 9px; line-height: 1.28; }
    .kx-cv.t6 .mn .sec h3::before { content: ""; flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--a); }

    /* t7 wave */
    .kx-cv.t7 { --sb: #2b2b2b; --h: #fff; }
    .kx-cv.t7 .hd { background: #2b2b2b; color: #fff; border-bottom-left-radius: 80px; padding: 34px 32px 26px; }
    .kx-cv.t7.is-dense .hd { padding: 24px 28px 18px; }
    .kx-cv.t7 .hd p { color: var(--a); }
    .kx-cv.t7 .pic { border: 4px solid #fff; outline: 4px solid var(--a); }
    .kx-cv.t7 .mn .sec h3 { color: #2b2b2b; border-bottom: 1.5px solid #9ca3af; padding-bottom: 6px; font-weight: 700; line-height: 1.28; }
    .kx-cv.t7 .sd .sec h3 { border-bottom: 1.5px solid var(--a); padding-bottom: 6px; line-height: 1.28; }
    .kx-cv.t7 .mn { padding-top: 16px; }

    /* t8 clean light */
    .kx-cv.t8 { --sb: #eef1f5; --sf: #1d2433; --h: #0f172a; }
    .kx-cv.t8 .sd .it i { color: #555; }
    .kx-cv.t8 .pic { border-color: #fff; box-shadow: 0 0 0 3px var(--a); }
    .kx-cv.t8 .hd h1 { text-transform: none; letter-spacing: -.3px; }
    .kx-cv.t8 .mn .sec h3 { border: 0; border-left: 4px solid var(--a); padding: 2px 0 4px 12px; color: var(--a); line-height: 1.28; }
    .kx-cv.t8 .sd .sec h3 { border: 0; color: var(--a); padding-bottom: 2px; }

    /* ATS FRIENDLY TEMPLATES (t9 - t12) */
    .kx-cv.ats { display: flex; flex-direction: column; padding: 32px 44px; color: #111827; --h: var(--a); }
    .kx-cv.ats.is-dense { padding: 24px 40px; }
    .kx-cv.ats.is-ultra { padding: 18px 36px; }
    .kx-cv.ats .sd, .kx-cv.ats .mn { background: none; color: inherit; padding: 0; display: block; }
    .kx-cv.ats .mn { order: 2; }
    .kx-cv.ats .sd { order: 3; }
    .kx-cv.ats .sec { margin-bottom: .95em; }
    .kx-cv.ats.is-dense .sec { margin-bottom: .72em; }
    .kx-cv.ats.is-ultra .sec { margin-bottom: .54em; }
    .kx-cv.ats .sec h3 { color: var(--a); border-bottom: 1.5px solid var(--a); padding-top: 1px; padding-bottom: 6px; margin-bottom: .52em; font-size: 1.02em; line-height: 1.28; letter-spacing: .9px; font-weight: 700; }
    .kx-cv.ats .ats-c { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: .88em; line-height: 1.4; color: #374151; margin-top: 7px; }
    .kx-cv.ats .ats-c .ats-sep { color: var(--a); font-weight: 700; }
    .kx-cv.ats .it-hd { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }
    .kx-cv.ats .it-hd b { font-size: 1.02em; color: #0f172a; line-height: 1.35; }
    .kx-cv.ats .it-hd span { font-size: .86em; line-height: 1.35; color: #4b5563; font-weight: 600; white-space: nowrap; flex: none; }
    .kx-cv.ats .it i { display: block; color: #374151; font-style: italic; line-height: 1.36; margin-top: 1px; margin-bottom: 2px; }
    .kx-cv.ats .sd .sec { display: flex; flex-wrap: wrap; gap: 5px 20px; align-items: flex-start; }
    .kx-cv.ats .sd .sec h3 { width: 100%; margin-bottom: .42em; }
    .kx-cv.ats .sd .sec .bl { width: calc(50% - 10px); margin: .12em 0; }
    .kx-cv.ats .sd .sec .it { margin-bottom: .34em; width: calc(50% - 10px); }
    .kx-cv.ats .sd .sec .it.fw { width: 100%; }
    .kx-cv.ats .sb { display: none; }

    .kx-cv.t9 { padding: 28px 42px; color: #1f2937; }
    .kx-cv.t9.is-dense { padding: 22px 38px; }
    .kx-cv.t9.is-ultra { padding: 17px 34px; }
    .kx-cv.t9.is-airy { padding: 34px 44px; }
    .kx-cv.t9 .ph, .kx-cv.t9 .sd { display: none; }
    .kx-cv.t9 .hd { padding: 0 0 10px; text-align: left; border-bottom: 1.8px solid #94a3b8; margin-bottom: 11px; }
    .kx-cv.t9 .hd h1 { font-size: calc(24px * var(--hk, 1)); line-height: 1.15; letter-spacing: .3px; color: #0f172a; font-weight: 800; }
    .kx-cv.t9 .hd p { margin: 2px 0 0; font-size: 11.8px; line-height: 1.32; letter-spacing: .6px; color: var(--a); font-weight: 700; }
    .kx-cv.t9 .ats-c { justify-content: flex-start; gap: 2px 8px; margin-top: 5px; font-size: .88em; color: #374151; }
    .kx-cv.t9 .ats-c .ats-sep { color: #94a3b8; font-weight: 400; }
    .kx-cv.t9 .sec { margin-bottom: .78em; }
    .kx-cv.t9.is-dense .sec { margin-bottom: .62em; }
    .kx-cv.t9.is-ultra .sec { margin-bottom: .46em; }
    .kx-cv.t9 .sec h3 { color: #0f172a; border-bottom: 1.4px solid #cbd5e1; padding-top: 0; padding-bottom: 4px; margin-bottom: .42em; font-size: 1em; line-height: 1.25; letter-spacing: .5px; font-weight: 800; }
    .kx-cv.t9 .about { font-size: .93em; line-height: 1.46; color: #1f2937; }
    .kx-cv.t9 .bl { font-size: .92em; line-height: 1.42; margin: .14em 0; gap: 7px; }
    .kx-cv.t9 .bl .bl-dot { background: #1f2937; width: 4px; height: 4px; margin-top: .54em; }
    .kx-cv.t9 .it { margin-bottom: .48em; }
    .kx-cv.t9 .it-hd b { font-size: .98em; font-weight: 700; color: #0f172a; }
    .kx-cv.t9 .it-hd span { font-size: .86em; color: #475569; font-weight: 600; }
    .kx-cv.t9 .inline-line { font-size: .92em; line-height: 1.44; margin-bottom: .28em; color: #1f2937; word-break: break-word; }
    .kx-cv.t9 .inline-line:last-child { margin-bottom: 0; }
    .kx-cv.t9 .inline-line b { color: #0f172a; font-weight: 700; }
    .kx-cv.t9 .inline-edu { font-size: .92em; line-height: 1.44; margin-bottom: .24em; color: #1f2937; word-break: break-word; }
    .kx-cv.t9 .inline-edu:last-child { margin-bottom: 0; }
    .kx-cv.t9 .inline-edu b { color: #0f172a; font-weight: 700; }
    .kx-cv.t9 .inline-edu .pipe { color: #64748b; margin: 0 5px; }

    .kx-cv.t10 { display: grid !important; grid-template-columns: 1fr 118px; grid-template-rows: auto auto 1fr; padding: 30px 42px; }
    .kx-cv.t10.is-dense { padding: 22px 38px; }
    .kx-cv.t10 .hd { grid-area: 1/1; padding: 0 18px 14px 0; border-bottom: 2px solid var(--a); margin-bottom: 14px; display: flex; flex-direction: column; justify-content: center; }
    .kx-cv.t10 .ph { grid-area: 1/2; background: none; padding: 0 0 14px; border-bottom: 2px solid var(--a); margin-bottom: 14px; display: flex; justify-content: flex-end; align-items: center; }
    .kx-cv.t10 .pic { width: 96px; height: 110px; border-radius: 6px; border: 2px solid var(--a); font-size: 30px; }
    .kx-cv.t10 .mn { grid-area: 2/1/3/3; }
    .kx-cv.t10 .sd { grid-area: 3/1/4/3; }
    .kx-cv.t10 .hd h1 { font-size: calc(25px * var(--hk, 1)); line-height: 1.2; color: var(--a); }
    .kx-cv.t10 .hd p { margin: 4px 0 0; line-height: 1.38; color: #4b5563; letter-spacing: .9px; }

    .kx-cv.t11 .ph { display: none; }
    .kx-cv.t11 .hd { padding: 0 0 14px; border-bottom: 3px solid var(--a); margin-bottom: 14px; }
    .kx-cv.t11 .hd h1 { font-size: calc(27px * var(--hk, 1)); line-height: 1.2; text-transform: none; letter-spacing: -.3px; color: #0f172a; }
    .kx-cv.t11 .hd p { font-size: 12px; line-height: 1.38; letter-spacing: .6px; color: var(--a); font-weight: 600; margin-top: 4px; }
    .kx-cv.t11 .sec h3 { background: #f1f5f9; border: 0; border-left: 4px solid var(--a); padding: 5px 10px 7px 12px; color: #0f172a; line-height: 1.28; }

    .kx-cv.t12 { display: grid !important; grid-template-columns: 114px 1fr; grid-template-rows: auto auto 1fr; padding: 30px 42px; }
    .kx-cv.t12.is-dense { padding: 22px 38px; }
    .kx-cv.t12 .ph { grid-area: 1/1; background: #f8fafc; padding: 13px 0 15px 12px; border-radius: 10px 0 0 10px; border-bottom: 3px solid var(--a); margin-bottom: 14px; display: flex; align-items: center; justify-content: flex-start; }
    .kx-cv.t12 .pic { width: 90px; height: 90px; border-radius: 50%; border: 3px solid var(--a); font-size: 28px; }
    .kx-cv.t12 .hd { grid-area: 1/2; background: #f8fafc; padding: 13px 18px 15px; border-radius: 0 10px 10px 0; border-bottom: 3px solid var(--a); margin-bottom: 14px; display: flex; flex-direction: column; justify-content: center; }
    .kx-cv.t12 .mn { grid-area: 2/1/3/3; }
    .kx-cv.t12 .sd { grid-area: 3/1/4/3; }
    .kx-cv.t12 .hd h1 { font-size: calc(24px * var(--hk, 1)); line-height: 1.2; color: #0f172a; }
    .kx-cv.t12 .hd p { margin: 4px 0 0; line-height: 1.38; color: var(--a); letter-spacing: .9px; font-weight: 600; }
  `;
  document.head.appendChild(st);
}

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
      <!-- TOP STUDIO TOOLBAR (CLEAN MODE TABS + TEXT SIZE + ZOOM + DOWNLOAD) -->
      <header id="kxcv-topbar">
        <div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <a href="#/tools" class="kx-card-alt inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold kx-text hover:border-sky-500">
            ← Tools
          </a>
          <span class="whitespace-nowrap font-display text-[13.5px] font-extrabold kx-text sm:text-sm">CV Maker</span>

          <div class="kxcv-seg" role="tablist" aria-label="ওয়ার্কস্পেস সেকশন">
            <button type="button" id="kxcv-mode-ai" class="on" role="tab" aria-selected="true">AI অটো সাজান</button>
            <button type="button" id="kxcv-mode-manual" role="tab" aria-selected="false">ম্যানুয়াল এডিট</button>
            <button type="button" id="kxcv-mode-design" role="tab" aria-selected="false">টেমপ্লেট ও ডিজাইন</button>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <!-- TEXT SIZE (Desktop topbar; on mobile lives inside A4 Preview bar) -->
          <div class="kxcv-desk-only flex items-center gap-0.5 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]" title="সিভির লেখার সাইজ কমান বা বাড়ান">
            <button type="button" id="kxcv-font-dec" data-cv-act="font-dec" class="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="লেখা ছোট করুন">A−</button>
            <button type="button" id="kxcv-font-auto" data-cv-act="font-auto" data-cv-font-auto class="whitespace-nowrap rounded-md bg-orange-600 px-2 py-1 font-mono text-[10.5px] font-bold text-white" title="অটো ১ পেজ ফিট">Auto</button>
            <button type="button" id="kxcv-font-inc" data-cv-act="font-inc" class="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="লেখা বড় করুন">A+</button>
          </div>

          <!-- ZOOM CONTROLS (Desktop topbar; on mobile lives inside A4 Preview bar) -->
          <div class="kxcv-desk-only flex items-center gap-0.5 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]" title="A4 প্রিভিউ জুম ইন / জুম আউট">
            <button type="button" id="kxcv-zoom-fit" data-cv-act="zoom-fit" data-cv-zoom-fit class="whitespace-nowrap rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Fit</button>
            <button type="button" id="kxcv-zoom-out" data-cv-act="zoom-out" class="rounded-md px-2 py-1 text-xs font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="Zoom Out">−</button>
            <span id="kxcv-zoom-pct" data-cv-zoom-pct class="min-w-[40px] text-center font-mono text-[11px] font-bold tabular-nums kx-text">Fit</span>
            <button type="button" id="kxcv-zoom-in" data-cv-act="zoom-in" class="rounded-md px-2 py-1 text-xs font-bold kx-text hover:bg-white/70 dark:hover:bg-white/10" title="Zoom In">+</button>
            <button type="button" id="kxcv-zoom-100" data-cv-act="zoom-100" class="whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">100%</button>
          </div>

          <!-- EXPORT -->
          <button type="button" id="kxcv-exp-png" class="kx-card-alt whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold kx-text transition-colors hover:border-sky-500">
            PNG সেভ
          </button>
          <button type="button" id="kxcv-exp-pdf" class="whitespace-nowrap rounded-lg bg-orange-600 px-2.5 py-1.5 text-[11.5px] font-bold text-white shadow-sm transition-colors hover:bg-orange-500">
            PDF সেভ
          </button>
        </div>
      </header>

      <div id="kxcv-export-toast" class="hidden border-b border-emerald-500/30 bg-emerald-500/12 px-4 py-1.5 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-200"></div>

      <!-- CLEAN 2-COLUMN WORKSPACE (LEFT PANEL SWITCHES CLEANLY BETWEEN AI AUTO / MANUAL / TEMPLATES) -->
      <div id="kxcv-body">
        <aside id="kxcv-col-editor">
          <!-- MODE A: AI AUTO (API CONNECT + PHOTO UPLOAD/ADJUST + TARGET JOB + CHAT) -->
          <div id="kxcv-pane-ai" class="is-active">
            <div class="flex shrink-0 items-center justify-between gap-2">
              <span class="font-display text-[13px] font-extrabold kx-text">AI সিভি চ্যাট (Gemini API)</span>
              <span id="kxcv-api-pill" class="text-[11px] font-bold kx-muted">API সংযুক্ত নয়</span>
            </div>

            <!-- API KEY CONNECT BAR -->
            <div id="kxcv-api-bar" class="shrink-0 rounded-lg border kx-border bg-slate-50/80 p-2.5 dark:bg-[#081024]/75">
              <div class="flex items-center gap-1.5">
                <input
                  type="password"
                  id="kxcv-api-key"
                  autocomplete="off"
                  placeholder="Google AI Studio API Key দিন (AQ... / AIza...)"
                  title="কী শুধু আপনার ব্রাউজারে থাকে এবং সরাসরি Google-এর সার্ভারে পাঠানো হয়।"
                  class="kxcv-inp !py-1.5 !text-[12px] flex-1"
                />
                <button
                  type="button"
                  id="kxcv-api-connect-btn"
                  class="shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  কানেক্ট
                </button>
              </div>
              <div class="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] kx-muted">
                <label class="inline-flex cursor-pointer items-center gap-1.5 font-semibold kx-text">
                  <input type="checkbox" id="kxcv-api-remember" checked class="h-3.5 w-3.5 accent-sky-600" />
                  <span>মনে রাখো</span>
                </label>
                <span>কী শুধু আপনার ব্রাউজারে থাকে</span>
              </div>
            </div>

            <!-- COMPACT CONNECTED BAR -->
            <div id="kxcv-api-connected-bar" class="hidden shrink-0 items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px]">
              <span id="kxcv-api-conn-label" class="font-semibold text-emerald-700 dark:text-emerald-300">✓ API সংযুক্ত আছে</span>
              <div class="flex items-center gap-2">
                <button type="button" id="kxcv-api-change-btn" class="text-[11px] font-bold text-sky-700 hover:underline dark:text-[#00D2FF]">কী বদলান</button>
                <button type="button" id="kxcv-api-disconnect-btn" class="text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-300">ডিসকানেক্ট</button>
              </div>
            </div>

            <!-- QUICK PHOTO UPLOAD & FACE-POSITION ADJUSTER INSIDE AI TAB -->
            <div id="kxcv-ai-photo-bar" class="shrink-0 rounded-lg border kx-border bg-slate-50/70 px-2.5 py-2 dark:bg-[#081024]/70">
              <div id="kxcv-ai-photo-row" class="flex items-center gap-2"></div>
            </div>

            <!-- TARGET JOB + OUTPUT LANGUAGE -->
            <div class="grid shrink-0 grid-cols-1 gap-1.5 sm:grid-cols-2">
              <div>
                <label class="kxcv-lbl !mt-0" for="kxcv-target-job">টার্গেট জব / পদবি (ঐচ্ছিক)</label>
                <input
                  type="text"
                  id="kxcv-target-job"
                  maxlength="120"
                  placeholder="যেমন: Graphics Designer / Developer"
                  class="kxcv-inp !py-1.5 !text-[12px]"
                />
              </div>
              <div>
                <label class="kxcv-lbl !mt-0" for="kxcv-ai-lang">সিভির ভাষা</label>
                <select id="kxcv-ai-lang" class="kxcv-inp !py-1.5 !text-[12px] font-semibold">
                  <option value="en">English (ATS Best)</option>
                  <option value="bn">বাংলা (Bengali CV)</option>
                  <option value="auto">অটো (ইনপুট অনুযায়ী)</option>
                </select>
              </div>
            </div>

            <!-- CHAT MESSAGES -->
            <div id="kxcv-chat-log"></div>

            <!-- CHAT COMPOSER -->
            <div class="shrink-0">
              <textarea
                id="kxcv-ai-input"
                rows="3"
                maxlength="14000"
                placeholder="আপনার সব তথ্য একসাথে পেস্ট করুন (নাম, পড়াশোনা, স্কিল, প্রজেক্ট, অভিজ্ঞতা) — অথবা বলুন কী বদলাতে চান..."
                class="kxcv-inp"
              ></textarea>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" id="kxcv-chat-clear" class="kx-card-alt whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold kx-muted hover:border-sky-500 hover:text-sky-600">
                    নতুন চ্যাট
                  </button>
                  <button type="button" id="kxcv-jump-manual" class="kx-card-alt whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:border-sky-500 dark:text-[#00D2FF]">
                    ম্যানুয়াল →
                  </button>
                  <button type="button" id="kxcv-mob-jump-preview" class="kxcv-mob-only kx-card-alt whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:border-emerald-500 dark:text-emerald-300">
                    প্রিভিউ →
                  </button>
                </div>
                <button
                  type="button"
                  id="kxcv-ai-run-btn"
                  disabled
                  class="whitespace-nowrap rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  পাঠান ও সাজান
                </button>
              </div>
              <div id="kxcv-ai-status" class="mt-2 hidden rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"></div>
            </div>
          </div>

          <!-- MODE B: MANUAL SECTION-BY-SECTION EDITOR (NO CHAT BOX INSIDE!) -->
          <div id="kxcv-pane-manual">
            <div id="kxcv-form"></div>
          </div>

          <!-- MODE C: TEMPLATES & DESIGN STUDIO (CLOSED UNLESS USER CLICKS TEMPLATES TAB) -->
          <div id="kxcv-col-design">
            <div class="kxcv-pane-scroll">
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display text-[13px] font-extrabold kx-text">টেমপ্লেট ও ডিজাইন</h3>
                <div class="flex items-center gap-1.5">
                  <button type="button" id="kxcv-toggle-add-tpl" class="whitespace-nowrap rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">
                    + নতুন টেমপ্লেট
                  </button>
                  <button type="button" id="kxcv-close-design-btn" class="kxcv-desk-only kx-card whitespace-nowrap rounded-md border kx-border px-2 py-1 text-[11px] font-bold kx-muted hover:text-sky-600" title="টেমপ্লেট বন্ধ করে এডিটরে ফিরুন">
                    ✕ বন্ধ করুন
                  </button>
                </div>
              </div>

              <!-- INLINE CUSTOM TEMPLATE CREATOR -->
              <div id="kxcv-add-tpl-box" class="mt-2.5 hidden rounded-xl border border-sky-500/35 bg-white p-3 dark:bg-[#081024]">
                <div class="text-xs font-bold kx-text">নিজের নতুন টেমপ্লেট সেভ করুন</div>
                <label class="kxcv-lbl">টেমপ্লেটের নাম</label>
                <input type="text" id="kxcv-new-tpl-name" maxlength="22" placeholder="যেমন: My Tech Blue" class="kxcv-inp !py-1.5" />
              <div class="mt-1 grid grid-cols-2 gap-2">
                <div>
                  <label class="kxcv-lbl">বেস লেআউট</label>
                  <select id="kxcv-new-tpl-base" class="kxcv-inp !py-1.5">
                    ${BUILTIN_TPLS.map((t) => `<option value="${t.id}">${t.name}${t.ats ? ' (ATS)' : ''}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="kxcv-lbl">ফন্ট স্টাইল</label>
                  <select id="kxcv-new-tpl-font" class="kxcv-inp !py-1.5">
                    <option value="sans">Modern Sans</option>
                    <option value="modern">Clean Geometric</option>
                    <option value="editorial">Executive Serif</option>
                  </select>
                </div>
              </div>
              <div class="mt-2 flex items-center justify-between gap-2">
                <label class="inline-flex items-center gap-2 text-[11px] font-semibold kx-muted">
                  <span>রঙ:</span>
                  <input type="color" id="kxcv-new-tpl-color" value="#0b2a7a" class="h-7 w-10 cursor-pointer rounded border kx-border bg-transparent p-0.5" />
                </label>
                <div class="flex items-center gap-1.5">
                  <button type="button" id="kxcv-cancel-add-tpl" class="rounded-lg border kx-border px-2.5 py-1 text-[11px] font-bold kx-muted">বাতিল</button>
                  <button type="button" id="kxcv-save-add-tpl" class="rounded-lg bg-sky-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-sky-500">সেভ করুন</button>
                </div>
              </div>
            </div>

            <!-- TEMPLATE FILTER TABS -->
            <div class="mt-2.5 flex items-center gap-1 rounded-lg border kx-border bg-white/80 p-1 dark:bg-[#081024]" id="kxcv-tpl-filters">
              <button type="button" data-tpl-filter="all" class="flex-1 rounded-md bg-sky-600 px-2 py-1 text-[11px] font-bold text-white">সব</button>
              <button type="button" data-tpl-filter="creative" class="flex-1 rounded-md px-2 py-1 text-[11px] font-bold kx-muted">ক্রিয়েটিভ</button>
              <button type="button" data-tpl-filter="ats" class="flex-1 rounded-md px-2 py-1 text-[11px] font-bold kx-muted">ATS</button>
            </div>

            <!-- REALISTIC VISUAL TEMPLATE GALLERY -->
            <div id="kxcv-tpl-gallery" class="kxcv-tpl-grid mt-2.5"></div>

            <!-- ACCENT COLOR PALETTE + FONT FAMILY -->
            <div class="mt-4 border-t kx-border pt-3.5">
              <div class="text-xs font-extrabold kx-text">রঙ ও ফন্ট কাস্টমাইজ</div>
              <div id="kxcv-swatches" class="mt-2 flex flex-wrap items-center gap-1.5"></div>
              <div class="mt-2.5 flex items-center gap-2">
                <input type="color" id="kxcv-accent-picker" value="#0b2a7a" class="h-8 w-11 cursor-pointer rounded-lg border kx-border bg-transparent p-0.5" title="কাস্টম কালার বেছে নিন" />
                <select id="kxcv-font-select" class="kxcv-inp !py-1.5 flex-1 !text-[11.5px] font-semibold">
                  <option value="sans">ফন্ট: Poppins (Balanced)</option>
                  <option value="modern">ফন্ট: Plus Jakarta (Modern)</option>
                  <option value="editorial">ফন্ট: Lora (Executive Serif)</option>
                </select>
              </div>
            </div>

            <!-- QUICK PHOTO UPLOAD / ADJUST SHORTCUT -->
            <div class="mt-4 border-t kx-border pt-3.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold kx-text">প্রোফাইল ছবি</span>
                <button type="button" id="kxcv-open-crop-design" class="hidden text-[11px] font-bold text-sky-700 hover:underline dark:text-[#00D2FF]">
                  মুখ অ্যাডজাস্ট করুন
                </button>
              </div>
              <div id="kxcv-design-photo-row" class="mt-2 flex items-center gap-2"></div>
            </div>

            <!-- SECTION VISIBILITY TOGGLES -->
            <div class="mt-4 border-t kx-border pt-3.5">
              <div class="text-xs font-extrabold kx-text">সেকশন দেখান / লুকান</div>
              <p class="mt-0.5 text-[10.5px] kx-muted">অপ্রয়োজনীয় সেকশন বন্ধ রাখলে ১ পেজ A4 আরও পরিষ্কার থাকে।</p>
              <div id="kxcv-visibility-grid" class="mt-2 grid grid-cols-2 gap-1.5"></div>
            </div>
            </div>
          </div>
        </aside>

        <!-- COLUMN 2: LIVE STRICT 1-PAGE A4 PREVIEW -->
        <section id="kxcv-right">
          <div class="flex shrink-0 items-center justify-between gap-2 border-b kx-border bg-white/70 px-3 py-1.5 text-[11.5px] dark:bg-[#0b152b]/90 sm:px-4">
            <div class="flex min-w-0 items-center gap-2 kx-muted">
              <span class="shrink-0 font-bold kx-text" id="kxcv-active-tpl-label">Navy</span>
              <span aria-hidden="true">·</span>
              <span id="kxcv-page-fit-status" class="truncate font-semibold text-emerald-700 dark:text-emerald-300">১ পেজ A4 ফিট ✓</span>
            </div>
            <span id="kxcv-save-pill" class="shrink-0 font-mono text-[10.5px] font-semibold kx-muted">Auto-Saved</span>
          </div>

          <!-- MOBILE PREVIEW CONTROLS (TEXT SIZE + ZOOM) -->
          <div id="kxcv-mob-preview-bar">
            <div class="flex shrink-0 items-center gap-0.5 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]">
              <button type="button" data-cv-act="font-dec" class="rounded-md px-2.5 py-1 text-[11px] font-bold kx-text">A−</button>
              <button type="button" data-cv-act="font-auto" data-cv-font-auto class="rounded-md bg-orange-600 px-2.5 py-1 font-mono text-[10.5px] font-bold text-white">Auto</button>
              <button type="button" data-cv-act="font-inc" class="rounded-md px-2.5 py-1 text-[11px] font-bold kx-text">A+</button>
            </div>
            <div class="flex shrink-0 items-center gap-0.5 rounded-lg border kx-border bg-slate-100/80 p-0.5 dark:bg-[#081024]">
              <button type="button" data-cv-act="zoom-fit" data-cv-zoom-fit class="rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Fit</button>
              <button type="button" data-cv-act="zoom-out" class="rounded-md px-2 py-1 text-xs font-bold kx-text">−</button>
              <span data-cv-zoom-pct class="min-w-[38px] text-center font-mono text-[11px] font-bold tabular-nums kx-text">Fit</span>
              <button type="button" data-cv-act="zoom-in" class="rounded-md px-2 py-1 text-xs font-bold kx-text">+</button>
              <button type="button" data-cv-act="zoom-100" class="rounded-md px-2 py-1 text-[11px] font-semibold kx-muted">100%</button>
            </div>
          </div>

          <div id="kxcv-stage-wrap">
            <div id="kxcv-ats-corner">
              <button type="button" id="kxcv-ats-score-btn" aria-expanded="false" aria-controls="kxcv-ats-popover">
                <span class="ats-dot" aria-hidden="true"></span>
                <span id="kxcv-ats-score-txt">ATS: --/100</span>
                <span aria-hidden="true">▾</span>
              </button>
              <div id="kxcv-ats-popover" role="region" aria-label="ATS Score Breakdown"></div>
            </div>
            <div id="kxcv-stage" class="is-fit">
              <div id="kxcv-box">
                <div id="kxcv-sheet" class="kx-cv"></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- INTERACTIVE PHOTO CROP & FACE POSITION MODAL -->
    <div id="kxcv-crop-modal" role="dialog" aria-modal="true" aria-label="ছবি অ্যাডজাস্ট ও ক্রপ">
      <div class="kxcv-crop-card">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-sm font-extrabold kx-text">প্রোফাইল ছবি অ্যাডজাস্ট করুন</h3>
            <p class="text-[11px] kx-muted">ছবি ড্র্যাগ করে অথবা নিচের স্লাইডার দিয়ে মুখ ঠিক মাঝখানে আনুন।</p>
          </div>
          <button type="button" id="kxcv-crop-close" class="rounded-lg px-2 py-1 text-base font-bold kx-muted hover:bg-slate-500/10" aria-label="বন্ধ করুন">×</button>
        </div>

        <canvas id="kxcv-crop-cv" width="244" height="244"></canvas>

        <div class="mt-3 space-y-2">
          <div>
            <div class="flex justify-between text-[11px] font-semibold kx-muted">
              <span>উপর-নিচ (মুখ ফোকাস)</span>
              <span id="kxcv-crop-y-val" class="font-mono tabular-nums">0%</span>
            </div>
            <input type="range" id="kxcv-crop-y" min="-100" max="100" step="1" value="0" class="w-full accent-orange-600" />
          </div>
          <div>
            <div class="flex justify-between text-[11px] font-semibold kx-muted">
              <span>ডান-বাম পজিশন</span>
              <span id="kxcv-crop-x-val" class="font-mono tabular-nums">0%</span>
            </div>
            <input type="range" id="kxcv-crop-x" min="-100" max="100" step="1" value="0" class="w-full accent-sky-600" />
          </div>
          <div>
            <div class="flex justify-between text-[11px] font-semibold kx-muted">
              <span>জুম (Zoom)</span>
              <span id="kxcv-crop-z-val" class="font-mono tabular-nums">115%</span>
            </div>
            <input type="range" id="kxcv-crop-z" min="100" max="300" step="2" value="115" class="w-full accent-sky-600" />
          </div>
        </div>

        <div class="mt-3 flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5">
            <button type="button" id="kxcv-crop-face-up" class="kx-card-alt rounded-lg px-2.5 py-1.5 text-[11px] font-bold kx-text hover:border-sky-500">মুখ উপরে</button>
            <button type="button" id="kxcv-crop-center" class="kx-card-alt rounded-lg px-2.5 py-1.5 text-[11px] font-bold kx-muted hover:border-sky-500">সেন্টার</button>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" id="kxcv-crop-cancel" class="rounded-lg border kx-border px-3 py-1.5 text-xs font-bold kx-muted">বাতিল</button>
            <button type="button" id="kxcv-crop-apply" class="rounded-lg bg-orange-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-orange-500">সেভ ও বসান</button>
          </div>
        </div>
      </div>
    </div>

    <!-- MOBILE BOTTOM TAB BAR -->
    <div id="kxcv-mobile-tabs" role="tablist" aria-label="মোবাইল নেভিগেশন">
      <button type="button" id="kxcv-tab-ai" class="on">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z"/><path d="M5 18l.8 1.8L7.5 20.5l-1.7.7L5 23l-.8-1.8-1.7-.7 1.7-.7L5 18z"/></svg>
        <span>AI অটো</span>
      </button>
      <button type="button" id="kxcv-tab-manual">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        <span>ম্যানুয়াল</span>
      </button>
      <button type="button" id="kxcv-tab-design">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
        <span>টেমপ্লেট</span>
      </button>
      <button type="button" id="kxcv-tab-view">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h4"/></svg>
        <span>প্রিভিউ</span>
      </button>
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
  const STORAGE_KEY = `klorix.cvmaker.v4.${uid}`;
  const LEGACY_V3_KEY = `klorix.cvmaker.v3.${uid}`;

  let D = null;
  try {
    D = JSON.parse(lsGet(STORAGE_KEY) || 'null');
    if (!D) {
      const legacy = JSON.parse(lsGet(LEGACY_V3_KEY) || 'null');
      // Migrate customized v3 CVs, but replace untouched old Ariful sample with the new default sample
      if (legacy && !(legacy.name === 'Ariful Islam' && legacy.email === 'ariful.islam@example.com')) {
        D = legacy;
      }
    }
  } catch {
    D = null;
  }
  // Refresh untouched legacy Tanvir sample smoothly if user hasn't customized personal data
  if (!D || (D.name === 'Tanvir Ahmed' && D.email === 'tanvir.ahmed@example.com' && !D.photo && (D.exp || []).length === 3 && (D.tech || []).length === 4)) {
    const keepTpl = D?.tpl || SAMPLE.tpl;
    const keepAccent = D?.accent || SAMPLE.accent;
    const keepFont = D?.fontFamily || SAMPLE.fontFamily;
    D = { ...JSON.parse(JSON.stringify(SAMPLE)), tpl: keepTpl, accent: keepAccent, fontFamily: keepFont };
  }
  D.show = { ...DEFAULT_SHOW, ...(D.show || {}) };
  if (!FONT_FAMILIES[D.fontFamily]) D.fontFamily = 'sans';
  if (D.fontScale !== 'auto' && !(typeof D.fontScale === 'number' && Number.isFinite(D.fontScale))) {
    D.fontScale = 'auto';
  }
  for (const k in LS) D[k] = Array.isArray(D[k]) ? D[k] : [];
  D.exp = D.exp.map((e) => (e && !e.org && e.co ? { ...e, org: e.co } : e));
  D.skills = D.skills.map((s) => (s && s.l == null && s.p != null ? { ...s, l: s.p } : s));

  let customTpls = loadCustomTemplates();
  let tplFilter = 'all'; // 'all' | 'creative' | 'ats'
  let editorMode = 'ai'; // 'ai' | 'manual'
  let zoomMode = 'fit'; // 'fit' | 'manual'
  let manualZoom = 0.85;
  let currentScale = 0.72;
  let confirmAction = null;
  let sessionRawPhoto = ''; // Keeps full uploaded source image in memory so user can re-crop anytime
  let sessionHiResCroppedPhoto = ''; // Keeps lossless 1200px cropped photo in memory for razor-sharp PNG/PDF export
  let sessionCropParams = null; // Keeps exact { x, y, zoom } so export renders directly from raw source without double resampling

  // Managed Auto-Serve + BYOK Google AI Studio Gemini state (silent failover)
  const apiState = {
    key: '',
    models: [],
    model: '',
    managedReady: false,
    allowUserKey: true,
    useManaged: false,
    busy: false,
    editingKey: false,
  };
  let hasAiBuiltOnce = false;
  const WELCOME_MSG =
    'আসসালামু আলাইকুম! প্রথমে উপরে Google AI Studio API Key কানেক্ট করুন। এরপর টার্গেট জব (চাইলে) লিখে নিচে আপনার সব তথ্য পেস্ট করলেই আমি ১ পেজ A4 ফরম্যাটে পুরো সিভি সাজিয়ে দিব—পরে চ্যাট করে যেকোনো অংশ বদলাতে পারবেন।';
  const MANAGED_WELCOME_MSG =
    'আসসালামু আলাইকুম! KLORIX Auto AI সংযুক্ত আছে (নিজস্ব API কী ছাড়াই)। টার্গেট জব (চাইলে) লিখে নিচে আপনার সব তথ্য পেস্ট করলেই আমি ১ পেজ A4 ফরম্যাটে পুরো সিভি সাজিয়ে দিব—পরে চ্যাট করে যেকোনো অংশ বদলাতে পারবেন।';
  let chatHistory = [{ role: 'ai', text: WELCOME_MSG }];

  const getAllTemplates = () => [...BUILTIN_TPLS, ...customTpls];
  const getActiveTplObj = () => {
    const all = getAllTemplates();
    if (D.customTplId) {
      const found = all.find((t) => t.id === D.customTplId);
      if (found) return found;
    }
    return BUILTIN_TPLS.find((t) => t.id === D.tpl) || BUILTIN_TPLS[2];
  };

  const save = () => {
    try {
      lsSet(STORAGE_KEY, JSON.stringify(D));
      const pill = document.getElementById('kxcv-save-pill');
      if (pill) {
        pill.textContent = 'Saved ✓';
        clearTimeout(pill._t);
        pill._t = setTimeout(() => {
          pill.textContent = 'Auto-Saved';
        }, 1200);
      }
    } catch {}
  };

  let lastContentMode = 'ai'; // 'ai' | 'manual'
  const setEditorMode = (mode) => {
    editorMode = mode === 'manual' ? 'manual' : mode === 'design' ? 'design' : 'ai';
    if (editorMode === 'ai' || editorMode === 'manual') lastContentMode = editorMode;
    const aiBtn = document.getElementById('kxcv-mode-ai');
    const manBtn = document.getElementById('kxcv-mode-manual');
    const desBtn = document.getElementById('kxcv-mode-design');
    const paneAi = document.getElementById('kxcv-pane-ai');
    const paneMan = document.getElementById('kxcv-pane-manual');
    const paneDes = document.getElementById('kxcv-col-design');
    aiBtn?.classList.toggle('on', editorMode === 'ai');
    manBtn?.classList.toggle('on', editorMode === 'manual');
    desBtn?.classList.toggle('on', editorMode === 'design');
    aiBtn?.setAttribute('aria-selected', String(editorMode === 'ai'));
    manBtn?.setAttribute('aria-selected', String(editorMode === 'manual'));
    desBtn?.setAttribute('aria-selected', String(editorMode === 'design'));
    paneAi?.classList.toggle('is-active', editorMode === 'ai');
    paneMan?.classList.toggle('is-active', editorMode === 'manual');
    paneDes?.classList.toggle('is-active', editorMode === 'design');
    if (!studio.classList.contains('mob-view')) {
      document.getElementById('kxcv-tab-ai')?.classList.toggle('on', editorMode === 'ai');
      document.getElementById('kxcv-tab-manual')?.classList.toggle('on', editorMode === 'manual');
      document.getElementById('kxcv-tab-design')?.classList.toggle('on', editorMode === 'design');
      document.getElementById('kxcv-tab-view')?.classList.remove('on');
    }
  };

  const setAiStatus = (msg, tone = 'info') => {
    const el = document.getElementById('kxcv-ai-status');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      return;
    }
    el.className = `mt-2 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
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
    const connLabel = document.getElementById('kxcv-api-conn-label');
    const changeBtn = document.getElementById('kxcv-api-change-btn');
    const discBtn = document.getElementById('kxcv-api-disconnect-btn');
    const runBtn = document.getElementById('kxcv-ai-run-btn');
    const hasOwnKey = Boolean(apiState.key && apiState.models.length);
    const forceAutoOnly = Boolean(apiState.managedReady && apiState.allowUserKey === false);
    if (forceAutoOnly) apiState.editingKey = false;
    const isManaged = Boolean(apiState.useManaged && apiState.managedReady && (forceAutoOnly || !hasOwnKey));
    const connected = (hasOwnKey && !forceAutoOnly) || isManaged;

    if (pill) {
      if (isManaged && statusKind !== 'error') {
        pill.className = 'text-[11px] font-bold text-emerald-700 dark:text-emerald-300';
        pill.textContent = '✓ Auto AI সংযুক্ত';
      } else if (hasOwnKey && !forceAutoOnly && statusKind !== 'error') {
        pill.className = 'text-[11px] font-bold text-emerald-700 dark:text-emerald-300';
        pill.textContent = 'API সংযুক্ত';
      } else if (statusKind === 'error') {
        pill.className = 'text-[11px] font-bold text-rose-600 dark:text-rose-300';
        pill.textContent = 'API কাজ করছে না';
      } else {
        pill.className = 'text-[11px] font-bold kx-muted';
        pill.textContent = 'API সংযুক্ত নয়';
      }
    }
    if (connLabel) {
      connLabel.textContent = isManaged
        ? forceAutoOnly
          ? '✓ KLORIX অটো AI সংযুক্ত (কী লাগবে না)'
          : '✓ KLORIX অটো AI সংযুক্ত (ডুয়েল মোড)'
        : '✓ API সংযুক্ত আছে';
    }
    if (changeBtn) {
      changeBtn.classList.toggle('hidden', forceAutoOnly);
      changeBtn.textContent = isManaged ? 'নিজের কী দিন' : 'কী বদলান';
    }
    if (discBtn) {
      discBtn.classList.toggle('hidden', isManaged || forceAutoOnly);
    }
    if (apiBar && connBar) {
      const showCompact = connected && (forceAutoOnly || !apiState.editingKey);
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
    const raw = String(keyInput?.value || '').trim().replace(/^['"`]+|['"`]+$/g, '');
    const key = raw.replace(/^[A-Z0-9_]+=\s*/i, '').replace(/^['"`]+|['"`]+$/g, '').replace(/\s+/g, '');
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
      apiState.useManaged = false;
      apiState.editingKey = false;
      if (remChk?.checked !== false) lsSet(CV_API_KEY_LS, key);
      else lsDel(CV_API_KEY_LS);
      syncApiUi('ok');
      if (!silent) {
        setAiStatus('✓ আপনার নিজস্ব API সংযুক্ত হয়েছে! এখন ১ পেজ সিভি সাজান।', 'success');
      }
      return true;
    } catch {
      apiState.key = '';
      apiState.models = [];
      apiState.model = '';
      if (apiState.managedReady) {
        apiState.useManaged = true;
      }
      syncApiUi(apiState.useManaged ? 'ok' : 'error');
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
    if (!apiState.key && apiState.useManaged && apiState.managedReady) {
      const token = await getCurrentIdToken();
      if (!token) {
        throw new Error('KLORIX Auto AI ব্যবহার করতে অনুগ্রহ করে আপনার অ্যাকাউন্ট দিয়ে লগইন করুন অথবা নিজের API Key দিন।');
      }
      const r = await fetch('/api/ai/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tool: 'cv-maker',
          systemInstruction,
          contents: [{ role: 'user', parts: [{ text: promptText }] }],
          json: true,
          temperature: 0.35,
          maxOutputTokens: 8192,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (d.code === 'AUTO_SERVE_OFF' || d.code === 'TOOL_DISABLED' || d.code === 'NO_ACTIVE_KEYS') {
          apiState.managedReady = false;
          apiState.useManaged = false;
          syncApiUi('idle');
        }
        throw new Error(d.error || 'KLORIX Auto AI এই মুহূর্তে রেসপন্স করতে পারেনি।');
      }
      const parsed = d.parsed || parseJsonSafe(d.text || '');
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('AI আউটপুট ফরম্যাট করা যায়নি। আবার চেষ্টা করুন।');
      }
      apiState.model = d.modelUsed || 'auto-pool';
      return parsed;
    }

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

  // ===== INTERACTIVE PHOTO CROP & FACE-POSITION ENGINE =====
  const cropState = {
    img: null,
    x: 0, // -100..100
    y: 0, // -100..100 (positive shifts image DOWN to reveal top/face, negative shifts UP)
    zoom: 1.15,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    baseX: 0,
    baseY: 0,
  };

  // Progressive multi-step downscaler prevents Canvas 2D single-pass bilinear blur on high-res portraits
  const renderProgressivePhotoTile = (im, targetW, targetH, cropParams = null, clarityAmount = 0) => {
    const tw = Math.max(1, Math.round(targetW));
    const th = Math.max(1, Math.round(targetH));
    const iw = im.naturalWidth || im.width || 1;
    const ih = im.naturalHeight || im.height || 1;

    // 1. Compute source crop rectangle in natural image pixels (zero upscale blur, exact framing)
    const zoom = cropParams ? Math.max(1, Number(cropParams.zoom || 1)) : 1;
    const posX = cropParams ? Number(cropParams.x || 0) : 0;
    const posY = cropParams ? Number(cropParams.y || 0) : 0;

    const targetAspect = tw / th;
    const imgAspect = iw / ih;
    let baseCropW = iw;
    let baseCropH = ih;
    if (imgAspect > targetAspect) {
      baseCropW = ih * targetAspect;
    } else {
      baseCropH = iw / targetAspect;
    }
    const cropW = Math.max(1, baseCropW / zoom);
    const cropH = Math.max(1, baseCropH / zoom);
    const maxOffsetX = Math.max(0, (iw - cropW) / 2);
    const maxOffsetY = Math.max(0, (ih - cropH) / 2);
    const sx = (iw - cropW) / 2 - (posX / 100) * maxOffsetX;
    const sy = (ih - cropH) / 2 - (posY / 100) * maxOffsetY;

    // 2. Extract exact cropped region at native resolution (capped at 2400px for memory safety)
    let curW = Math.min(2400, Math.max(tw, Math.round(cropW)));
    let curH = Math.max(1, Math.round(curW / targetAspect));
    let curCanvas = document.createElement('canvas');
    curCanvas.width = curW;
    curCanvas.height = curH;
    let curCtx = curCanvas.getContext('2d');
    if (curCtx) {
      curCtx.imageSmoothingEnabled = true;
      curCtx.imageSmoothingQuality = 'high';
      curCtx.fillStyle = '#0f172a';
      curCtx.fillRect(0, 0, curW, curH);
      curCtx.drawImage(im, sx, sy, cropW, cropH, 0, 0, curW, curH);
    }

    // 3. Step-down by ~50% per pass whenever source > 1.75x target (eliminates Canvas 2D downscale blur)
    while (curW > tw * 1.75 && curH > th * 1.75) {
      const nextW = Math.max(tw, Math.round(curW * 0.5));
      const nextH = Math.max(th, Math.round(curH * 0.5));
      const nextCanvas = document.createElement('canvas');
      nextCanvas.width = nextW;
      nextCanvas.height = nextH;
      const ng = nextCanvas.getContext('2d');
      if (ng) {
        ng.imageSmoothingEnabled = true;
        ng.imageSmoothingQuality = 'high';
        ng.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
      }
      curCanvas = nextCanvas;
      curW = nextW;
      curH = nextH;
    }

    // 4. Final exact target size canvas
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = tw;
    finalCanvas.height = th;
    const fg = finalCanvas.getContext('2d');
    if (fg) {
      fg.imageSmoothingEnabled = true;
      fg.imageSmoothingQuality = 'high';
      fg.drawImage(curCanvas, 0, 0, curW, curH, 0, 0, tw, th);

      // 5. Gentle edge-preserving unsharp clarity pass so faces/eyes/collars stay print-sharp
      if (clarityAmount > 0 && tw <= 1200 && th <= 1200) {
        try {
          const imgData = fg.getImageData(0, 0, tw, th);
          const srcData = imgData.data;
          const outData = new Uint8ClampedArray(srcData);
          const a = clarityAmount;
          const center = 1 + 4 * a;
          for (let y = 1; y < th - 1; y += 1) {
            const row = y * tw;
            for (let x = 1; x < tw - 1; x += 1) {
              const i = (row + x) * 4;
              const up = i - tw * 4;
              const dn = i + tw * 4;
              const lf = i - 4;
              const rt = i + 4;
              for (let c = 0; c < 3; c += 1) {
                const v =
                  srcData[i + c] * center -
                  (srcData[up + c] + srcData[dn + c] + srcData[lf + c] + srcData[rt + c]) * a;
                outData[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
              }
            }
          }
          imgData.data.set(outData);
          fg.putImageData(imgData, 0, 0);
        } catch {
          // Ignore if tainted canvas
        }
      }
    }
    return finalCanvas;
  };

  const drawCropCanvas = (targetCanvas, outSize, showGuide = true, clarityAmount = 0) => {
    if (!targetCanvas || !cropState.img) return;
    const g = targetCanvas.getContext('2d');
    if (!g) return;
    const tile = renderProgressivePhotoTile(
      cropState.img,
      outSize,
      outSize,
      { x: cropState.x, y: cropState.y, zoom: cropState.zoom },
      clarityAmount,
    );
    g.clearRect(0, 0, outSize, outSize);
    g.drawImage(tile, 0, 0);

    if (showGuide) {
      const isRect = D.tpl === 't10';
      g.save();
      g.fillStyle = 'rgba(8, 15, 32, 0.48)';
      g.beginPath();
      g.rect(0, 0, outSize, outSize);
      if (isRect) {
        g.rect(18, 10, outSize - 36, outSize - 20);
      } else {
        g.arc(outSize / 2, outSize / 2, outSize * 0.46, 0, Math.PI * 2, true);
      }
      g.fill('evenodd');

      g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      g.lineWidth = 2;
      g.beginPath();
      if (isRect) {
        g.rect(18, 10, outSize - 36, outSize - 20);
      } else {
        g.arc(outSize / 2, outSize / 2, outSize * 0.46, 0, Math.PI * 2);
      }
      g.stroke();
      g.restore();
    }
  };

  const syncCropControls = () => {
    const yEl = document.getElementById('kxcv-crop-y');
    const xEl = document.getElementById('kxcv-crop-x');
    const zEl = document.getElementById('kxcv-crop-z');
    const yVal = document.getElementById('kxcv-crop-y-val');
    const xVal = document.getElementById('kxcv-crop-x-val');
    const zVal = document.getElementById('kxcv-crop-z-val');
    if (yEl) yEl.value = String(Math.round(cropState.y));
    if (xEl) xEl.value = String(Math.round(cropState.x));
    if (zEl) zEl.value = String(Math.round(cropState.zoom * 100));
    if (yVal) yVal.textContent = `${Math.round(cropState.y)}%`;
    if (xVal) xVal.textContent = `${Math.round(cropState.x)}%`;
    if (zVal) zVal.textContent = `${Math.round(cropState.zoom * 100)}%`;
    drawCropCanvas(document.getElementById('kxcv-crop-cv'), 244, true, 0);
  };

  const openPhotoCropModal = (srcDataUrl) => {
    const src = srcDataUrl || sessionRawPhoto || D.photo;
    if (!src) return;
    const im = new Image();
    im.onload = () => {
      cropState.img = im;
      if (sessionCropParams && !srcDataUrl) {
        cropState.x = sessionCropParams.x;
        cropState.y = sessionCropParams.y;
        cropState.zoom = sessionCropParams.zoom;
      } else {
        cropState.x = 0;
        // Smart face framing: for tall portraits, automatically shift framing toward upper face instead of chest!
        const isPortrait = (im.naturalHeight || im.height) > (im.naturalWidth || im.width) * 1.12;
        cropState.y = isPortrait ? 55 : 15;
        cropState.zoom = isPortrait ? 1.2 : 1.1;
      }
      document.getElementById('kxcv-crop-modal')?.classList.add('open');
      syncCropControls();
    };
    im.src = src;
  };

  const closePhotoCropModal = () => {
    document.getElementById('kxcv-crop-modal')?.classList.remove('open');
    cropState.dragging = false;
  };

  const applyPhotoCrop = () => {
    if (!cropState.img) return;
    sessionCropParams = { x: cropState.x, y: cropState.y, zoom: cropState.zoom };

    // Render lossless 1200x1200 progressive PNG copy in memory for crisp live preview & fallback
    const hiCanvas = document.createElement('canvas');
    hiCanvas.width = 1200;
    hiCanvas.height = 1200;
    drawCropCanvas(hiCanvas, 1200, false, 0.14);
    sessionHiResCroppedPhoto = hiCanvas.toDataURL('image/png');

    // Persist crisp 960x960 JPEG 0.96 in CV data (razor-sharp even after browser reload)
    const out = document.createElement('canvas');
    out.width = 960;
    out.height = 960;
    drawCropCanvas(out, 960, false, 0.14);
    D.photo = out.toDataURL('image/jpeg', 0.96);
    D.show.photo = true;
    closePhotoCropModal();
    renderDesignPanel();
    renderForm();
    renderCv();
    save();
    showExportToast('প্রোফাইল ছবি ক্রিস্টাল-ক্লিয়ার রেজোলিউশনে সেভ করা হয়েছে!');
  };

  const handlePhotoFileSelected = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => {
      const dataUrl = String(r.result || '');
      if (!dataUrl) return;
      sessionRawPhoto = dataUrl;
      openPhotoCropModal(dataUrl);
    };
    r.readAsDataURL(file);
  };

  // ===== DESIGN PANEL RENDERER (TEMPLATES + COLORS + PHOTO + VISIBILITY) =====
  const renderDesignPanel = () => {
    const galEl = document.getElementById('kxcv-tpl-gallery');
    const swEl = document.getElementById('kxcv-swatches');
    const visEl = document.getElementById('kxcv-visibility-grid');
    const photoRow = document.getElementById('kxcv-design-photo-row');
    const adjBtn = document.getElementById('kxcv-open-crop-design');
    const accPicker = document.getElementById('kxcv-accent-picker');
    const fontSel = document.getElementById('kxcv-font-select');

    const allTpls = getAllTemplates();
    const filtered = allTpls.filter((t) => {
      if (tplFilter === 'creative') return !t.ats;
      if (tplFilter === 'ats') return Boolean(t.ats);
      return true;
    });

    if (galEl) {
      const activeId = D.customTplId || D.tpl;
      galEl.innerHTML = filtered
        .map((t) => {
          const isOn = activeId === t.id;
          const previewColor = isOn ? D.accent : t.accent;
          return `
            <div class="kxcv-tpl-card ${isOn ? 'on' : ''}" data-select-tpl="${esc(t.id)}" role="button" tabindex="0">
              ${t.custom ? `<button type="button" class="kxcv-tpl-del" data-del-tpl="${esc(t.id)}" title="মুছুন">×</button>` : ''}
              ${renderTplMiniSvg(t.base, previewColor)}
              <div class="kxcv-tpl-meta">
                <span class="truncate">${esc(t.name)}</span>
                <span class="shrink-0 font-mono text-[9.5px] font-semibold ${t.ats ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">
                  ${t.custom ? 'Custom' : t.ats ? 'ATS' : ''}
                </span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    if (swEl) {
      swEl.innerHTML = COLOR_SWATCHES.map(
        ([hex, label]) => `
        <button
          type="button"
          data-swatch="${hex}"
          title="${label}"
          class="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
            String(D.accent || '').toLowerCase() === hex.toLowerCase()
              ? 'border-slate-900 ring-2 ring-orange-500/50 dark:border-white'
              : 'border-white/80 dark:border-slate-700'
          }"
          style="background:${hex}"
        ></button>
      `,
      ).join('');
    }

    if (accPicker) accPicker.value = /^#[0-9a-f]{6}$/i.test(D.accent || '') ? D.accent : '#0b2a7a';
    if (fontSel) fontSel.value = D.fontFamily || 'sans';

    if (adjBtn) adjBtn.classList.toggle('hidden', !D.photo);
    if (photoRow) {
      photoRow.innerHTML = `
        ${
          D.photo
            ? `<img src="${esc(D.photo)}" alt="Profile" class="h-10 w-10 shrink-0 rounded-full border kx-border object-cover" />`
            : `<div class="kx-card flex h-10 w-10 shrink-0 items-center justify-center rounded-full border kx-border text-[10px] font-bold kx-subtle">IMG</div>`
        }
        <label class="kx-card flex-1 cursor-pointer rounded-lg border border-dashed border-sky-500/50 px-2.5 py-2 text-center text-[11.5px] font-bold text-sky-700 hover:border-sky-500 dark:text-[#00D2FF]">
          <span>${D.photo ? 'ছবি বদলান' : 'ছবি আপলোড করুন'}</span>
          <input type="file" id="kxcv-pf-design" accept="image/*" class="hidden" />
        </label>
        ${
          D.photo
            ? `<button type="button" id="kxcv-rm-photo-design" class="rounded-lg border border-rose-500/35 px-2 py-2 text-[11px] font-bold text-rose-600 dark:text-rose-300">মুছুন</button>`
            : ''
        }
      `;
    }

    const aiPhotoRow = document.getElementById('kxcv-ai-photo-row');
    if (aiPhotoRow) {
      aiPhotoRow.innerHTML = `
        ${
          D.photo
            ? `<img src="${esc(D.photo)}" alt="Profile" class="h-9 w-9 shrink-0 rounded-full border kx-border object-cover" />`
            : `<div class="kx-card flex h-9 w-9 shrink-0 items-center justify-center rounded-full border kx-border text-[9.5px] font-bold kx-subtle">ছবি</div>`
        }
        <label class="kx-card flex-1 cursor-pointer rounded-lg border border-dashed border-sky-500/50 px-2.5 py-1.5 text-center text-[11px] font-bold text-sky-700 hover:border-sky-500 dark:text-[#00D2FF]">
          <span>${D.photo ? 'ছবি বদলান' : 'ছবি আপলোড করুন (ঐচ্ছিক)'}</span>
          <input type="file" id="kxcv-pf-ai" accept="image/*" class="hidden" />
        </label>
        ${
          D.photo
            ? `<button type="button" id="kxcv-open-crop-ai" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 dark:text-[#00D2FF]">অ্যাডজাস্ট</button>
               <button type="button" id="kxcv-rm-photo-ai" class="rounded-lg border border-rose-500/35 px-2 py-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">মুছুন</button>`
            : ''
        }
      `;
    }

    if (visEl) {
      visEl.innerHTML = SECTION_TOGGLE_LABELS.map(
        ([key, label]) => `
        <label class="kx-card flex cursor-pointer items-center gap-1.5 rounded-lg border kx-border px-2 py-1.5 text-[11px] font-semibold kx-text">
          <input type="checkbox" data-toggle-sec="${key}" ${D.show[key] !== false ? 'checked' : ''} class="h-3.5 w-3.5 accent-orange-600" />
          <span class="truncate">${label}</span>
        </label>
      `,
      ).join('');
    }
  };

  // ===== MANUAL EDITOR FORM RENDERER =====
  const openAccordions = new Set(['personal', 'exp', 'edu']);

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
      <details class="kxcv-acc" data-acc="personal" ${openAccordions.has('personal') ? 'open' : ''}>
        <summary>১. ব্যক্তিগত তথ্য ও ছবি (Personal Info)</summary>
        <div class="kxcv-bd">
          <label class="kxcv-lbl">প্রোফাইল ছবি ${noPh ? '<span style="color:#d97706">(এই ATS থিমে ছবি দেখানো হয় না)</span>' : ''}</label>
          <div class="flex flex-wrap items-center gap-2">
            ${
              D.photo
                ? `<img src="${esc(D.photo)}" alt="CV Photo" class="h-10 w-10 shrink-0 rounded-full border kx-border object-cover" />`
                : `<div class="kx-card-alt flex h-10 w-10 shrink-0 items-center justify-center rounded-full border kx-border text-[10px] font-bold kx-subtle">IMG</div>`
            }
            <label class="kx-card-alt flex-1 cursor-pointer rounded-lg border border-dashed border-sky-500/50 px-2.5 py-2 text-center text-[11.5px] font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">
              <span>${D.photo ? 'নতুন ছবি' : 'ছবি আপলোড করুন'}</span>
              <input type="file" id="kxcv-pf" accept="image/*" class="hidden" />
            </label>
            ${
              D.photo
                ? `<button type="button" data-crop-open class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-2 text-[11px] font-bold text-sky-700 dark:text-[#00D2FF]">অ্যাডজাস্ট</button>
                   <button type="button" data-rp class="rounded-lg border border-rose-500/40 px-2 py-2 text-[11px] font-bold text-rose-600 dark:text-rose-300">মুছুন</button>`
                : ''
            }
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

    let secNum = 2;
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
                        ? `<label class="kxcv-lbl">${lbl}: <span data-range-val="${k}:${i}">${Number(o[a]) || 0}</span>%</label><input type="range" min="10" max="100" step="5" data-l="${k}" data-i="${i}" data-k="${a}" value="${Number(o[a]) || 75}" class="w-full accent-orange-600" />`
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

  // ===== STRICT 1-PAGE A4 PREVIEW & WORKING ZOOM =====
  const A4H = 1123;
  const A4W = 794;

  const syncZoomUi = (scaleUsed) => {
    currentScale = scaleUsed;
    const stageEl = document.getElementById('kxcv-stage');
    document.querySelectorAll('[data-cv-zoom-pct]').forEach((pctEl) => {
      pctEl.textContent = `${Math.round(scaleUsed * 100)}%`;
    });
    document.querySelectorAll('[data-cv-zoom-fit]').forEach((fitBtn) => {
      fitBtn.className =
        zoomMode === 'fit'
          ? 'whitespace-nowrap rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]'
          : 'whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]';
    });
    if (stageEl) {
      stageEl.classList.toggle('is-fit', zoomMode === 'fit');
      stageEl.classList.toggle('is-manual', zoomMode === 'manual');
    }
  };

  const fit = () => {
    const c = document.getElementById('kxcv-sheet');
    const stage = document.getElementById('kxcv-stage');
    const box = document.getElementById('kxcv-box');
    if (!c || !stage || !box) return;

    const padX = window.innerWidth <= 980 ? 16 : 28;
    const padY = window.innerWidth <= 980 ? 16 : 24;
    const availW = Math.max(220, (stage.clientWidth || Math.max(260, window.innerWidth - 20)) - padX);
    const availH = Math.max(220, (stage.clientHeight || Math.max(300, window.innerHeight - 210)) - padY);
    const fitScale = Math.min(1, availW / A4W, availH / A4H);
    const s = zoomMode === 'fit' ? Math.max(0.28, fitScale) : Math.max(0.32, Math.min(2.0, manualZoom));

    c.style.transform = `scale(${s})`;
    box.style.width = `${Math.round(A4W * s)}px`;
    box.style.height = `${Math.round(A4H * s)}px`;
    syncZoomUi(s);
  };

  const computeAtsScore = (d, finalH) => {
    const isATS = ['t9', 't10', 't11', 't12'].includes(d.tpl);
    const show = d.show || DEFAULT_SHOW;
    const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

    // 1. Contact Info (15)
    let contactPts = 0;
    if (String(d.name || '').trim()) contactPts += 3;
    if (String(d.title || '').trim()) contactPts += 3;
    if (/@/.test(String(d.email || ''))) contactPts += 3;
    if (String(d.phone || '').replace(/\D/g, '').length >= 6) contactPts += 3;
    if (String(d.address || '').trim() || String(d.web || '').trim()) contactPts += 3;

    // 2. Summary Quality (15)
    let summaryPts = 0;
    const aboutWords = show.about !== false ? words(d.about) : 0;
    if (aboutWords >= 12) summaryPts += 5;
    if (aboutWords >= 28 && aboutWords <= 125) summaryPts += 5;
    else if (aboutWords > 12) summaryPts += 2;
    if (aboutWords >= 42) summaryPts += 5;
    else if (aboutWords >= 25) summaryPts += 3;

    // 3. Experience & Projects (25)
    const expList = show.exp !== false && Array.isArray(d.exp) ? d.exp.filter((e) => e?.role || e?.org || e?.desc) : [];
    const projList = show.projects !== false && Array.isArray(d.projects) ? d.projects.filter((p) => p?.n || p?.d) : [];
    let expPts = 0;
    if (expList.length + projList.length >= 2) expPts += 8;
    else if (expList.length + projList.length === 1) expPts += 5;
    const bulletLines = [
      ...expList.flatMap((e) => String(e.desc || '').split('\n').map((x) => x.trim()).filter(Boolean)),
      ...projList.flatMap((p) => String(p.d || '').split('\n').map((x) => x.trim()).filter(Boolean)),
    ];
    if (bulletLines.length >= 5) expPts += 7;
    else if (bulletLines.length >= 2) expPts += 4;
    const combinedExpText = bulletLines.join(' ');
    const hasImpact = /\d+%|\b(led|built|created|managed|designed|developed|researched|planned|optimized|grew|increased|supported|executed|carried|published|analyzed|prepared)\b/i.test(
      combinedExpText,
    );
    if (hasImpact) expPts += 6;
    else if (bulletLines.length >= 2) expPts += 3;
    if (expList.some((e) => e.org || e.period) || projList.length >= 2) expPts += 4;
    else if (expList.length || projList.length) expPts += 2;

    // 4. Skills & Digital Tools (20)
    const coreCount = show.core !== false && Array.isArray(d.core) ? d.core.filter((x) => x?.n).length : 0;
    const sklCount = show.skills !== false && Array.isArray(d.skills) ? d.skills.filter((x) => x?.n).length : 0;
    const techCount = show.tech !== false && Array.isArray(d.tech) ? d.tech.filter((x) => x?.n || x?.d).length : 0;
    const langCount = show.langs !== false && Array.isArray(d.langs) ? d.langs.filter((x) => x?.n).length : 0;
    let skillPts = 0;
    if (coreCount + sklCount >= 5) skillPts += 8;
    else if (coreCount + sklCount >= 2) skillPts += 5;
    if (techCount >= 2) skillPts += 7;
    else if (techCount === 1) skillPts += 4;
    if (langCount >= 1) skillPts += 5;

    // 5. Education & Certifications (15)
    const eduList = show.edu !== false && Array.isArray(d.edu) ? d.edu.filter((e) => e?.deg || e?.inst) : [];
    const certCount = show.certs !== false && Array.isArray(d.certs) ? d.certs.filter((c) => c?.n).length : 0;
    let eduPts = 0;
    if (eduList.length >= 1) eduPts += 8;
    if (eduList.some((e) => e.period || e.note)) eduPts += 3;
    if (certCount >= 1) eduPts += 4;

    // 6. ATS Format & 1-Page A4 Fit (10)
    let fmtPts = isATS ? 5 : 2;
    if (finalH <= A4H - 4) fmtPts += 5;
    else fmtPts += 1;

    const total = Math.max(0, Math.min(100, contactPts + summaryPts + expPts + skillPts + eduPts + fmtPts));
    const rows = [
      { label: 'Contact & Header', val: contactPts, max: 15 },
      { label: 'Summary', val: summaryPts, max: 15 },
      { label: 'Experience & Projects', val: expPts, max: 25 },
      { label: 'Skills & Tools', val: skillPts, max: 20 },
      { label: 'Education & Training', val: eduPts, max: 15 },
      { label: 'ATS Format & 1-Page Fit', val: fmtPts, max: 10 },
    ];
    const tips = [];
    if (!isATS) tips.push('সর্বোচ্চ ATS স্কোরের জন্য ATS Classic টেমপ্লেট ব্যবহার করুন।');
    if (contactPts < 12) tips.push('ফোন, ইমেইল, ঠিকানা ও পোর্টফোলিও লিংক দিন।');
    if (summaryPts < 12) tips.push('Professional Summary ৪৫–৮০ শব্দে আরও স্পষ্ট লিখুন।');
    if (expPts < 18) tips.push('অভিজ্ঞতা/প্রজেক্টে অ্যাকশন ভার্বসহ ৪+ বুলেট পয়েন্ট যোগ করুন।');
    if (skillPts < 15) tips.push('Core Skills ও Technical Tools ক্যাটাগরি আকারে যোগ করুন।');
    if (eduPts < 12) tips.push('ডিগ্রির সাল/CGPA এবং ট্রেনিং সার্টিফিকেট যুক্ত করুন।');
    if (finalH > A4H - 4) tips.push('কিছু অংশ সংক্ষিপ্ত করে ১ পেজ A4-এ ফিট করুন।');

    return { total, rows, tips: tips.slice(0, 2) };
  };

  const renderAtsCornerUi = (d, finalH) => {
    const btn = document.getElementById('kxcv-ats-score-btn');
    const txt = document.getElementById('kxcv-ats-score-txt');
    const pop = document.getElementById('kxcv-ats-popover');
    if (!btn || !txt || !pop) return;
    const { total, rows, tips } = computeAtsScore(d, finalH);
    const tierClass = total >= 80 ? 'is-high' : total >= 60 ? 'is-mid' : 'is-low';
    btn.classList.remove('is-high', 'is-mid', 'is-low');
    btn.classList.add(tierClass);
    txt.textContent = `ATS: ${total}/100`;

    const verdict = total >= 85 ? 'চমৎকার ATS স্কোর' : total >= 70 ? 'ভালো — আরও একটু উন্নত করা যায়' : 'তথ্য বাড়িয়ে স্কোর উন্নত করুন';
    const barColor = total >= 80 ? '#10b981' : total >= 60 ? '#f59e0b' : '#ef4444';
    pop.innerHTML = `
      <div class="flex items-center justify-between gap-2 border-b pb-2 mb-2 border-slate-200 dark:border-slate-700">
        <div>
          <div class="font-extrabold text-xs">ATS Score</div>
          <div class="text-[10.5px] opacity-75">${verdict}</div>
        </div>
        <div class="font-mono text-base font-extrabold" style="color:${barColor}">${total}<span class="text-[11px] font-semibold opacity-65">/100</span></div>
      </div>
      <div class="space-y-1.5">
        ${rows
          .map((r) => {
            const pct = Math.round((r.val / r.max) * 100);
            return `<div>
              <div class="flex justify-between text-[10.5px] font-semibold"><span>${r.label}</span><span class="font-mono">${r.val}/${r.max}</span></div>
              <div class="mt-0.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><span class="block h-full rounded-full" style="width:${pct}%;background:${pct >= 80 ? '#10b981' : pct >= 55 ? '#f59e0b' : '#ef4444'}"></span></div>
            </div>`;
          })
          .join('')}
      </div>
      ${
        tips.length
          ? `<div class="mt-2.5 border-t pt-2 border-slate-200 dark:border-slate-700 space-y-1 text-[10.5px] text-amber-700 dark:text-amber-300">
              ${tips.map((t) => `<div>• ${esc(t)}</div>`).join('')}
            </div>`
          : `<div class="mt-2.5 border-t pt-2 border-slate-200 dark:border-slate-700 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">✓ চাকরিতে আবেদনের জন্য সিভিটি প্রস্তুত!</div>`
      }
    `;
  };

  const renderCv = () => {
    const c = document.getElementById('kxcv-sheet');
    if (!c) return;
    const d = D;
    const show = d.show || DEFAULT_SHOW;
    const isT9 = d.tpl === 't9';
    const isATS = ['t9', 't10', 't11', 't12'].includes(d.tpl);
    const hasBengali = /[\u0980-\u09FF]/.test(
      [d.name, d.title, d.about, d.address, ...(d.exp || []).map((e) => `${e.role} ${e.org} ${e.desc}`), ...(d.edu || []).map((e) => `${e.deg} ${e.inst}`)].join(' '),
    );
    c.className = `kx-cv ${d.tpl}${isATS ? ' ats' : ''}${show.photo === false ? ' no-photo' : ''}${hasBengali ? ' is-bn' : ''}`;
    c.style.setProperty('--a', d.accent || '#0b2a7a');
    c.style.setProperty('--f', FONT_FAMILIES[d.fontFamily] || FONT_FAMILIES.sans);
    c.style.setProperty('--k', '1');

    const activeTpl = getActiveTplObj();
    const tplLabelEl = document.getElementById('kxcv-active-tpl-label');
    if (tplLabelEl && activeTpl) tplLabelEl.textContent = activeTpl.name;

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
    const S = (t, b, ic, cls = '') =>
      b
        ? `<div class="sec${cls ? ` ${cls}` : ''}"><h3><span class="ic"><svg width="16" height="16" viewBox="0 0 24 24"><path d="${IC[ic] || ''}"/></svg></span><span>${t}</span></h3>${b}</div>`
        : '';
    const T3 = d.tpl === 't3';
    const P = {
      pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z',
      mail: 'M2 5h20v14H2V5Zm2 2v.5l8 5 8-5V7H4Zm16 10V10l-8 5-8-5v7h16Z',
      tel: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z',
      web: 'M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12ZM8 13h8v-2H8v2Zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10Z',
    };
    const r3 = (ic, l, v) =>
      v ? `<div><svg width="14" height="14" viewBox="0 0 24 24"><path d="${P[ic]}"/></svg><span><b>${l}:</b> ${esc(v)}</span></div>` : '';
    const c3 = `<div class="c3">${r3('pin', 'Address', d.address)}${r3('mail', 'Email', d.email)}${r3('tel', 'Phone', d.phone)}${r3('web', 'Web', d.web)}</div>`;
    const atsItems = (isT9 ? [d.address, d.phone, d.email, d.web] : [d.phone, d.email, d.address, d.web]).filter(Boolean);
    const atsSepChar = isT9 ? '|' : '•';
    const atsC = `<div class="ats-c">${atsItems
      .map((v) => `<span>${esc(v)}</span>`)
      .join(`<span class="ats-sep" aria-hidden="true">${atsSepChar}</span>`)}</div>`;
    const bl = (t) =>
      String(t || '')
        .split('\n')
        .map((s) => s.replace(/^[\s·•\-*]+/, '').trim())
        .filter(Boolean)
        .map((s) => `<div class="bl"><span class="bl-dot" aria-hidden="true"></span><span>${esc(s)}</span></div>`)
        .join('');
    const renderItemDesc = (t) => {
      const txt = String(t || '').trim();
      if (!txt) return '';
      if (txt.includes('\n') || /^[\s]*[•\-*]/.test(txt)) return bl(txt);
      return `<p>${esc(txt)}</p>`;
    };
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
              ? `<div class="it"><div class="it-hd"><b>${esc(e.role)}</b><span>${esc(e.period)}</span></div>${e.org ? `<i>${esc(e.org)}</i>` : ''}${renderItemDesc(e.desc)}</div>`
              : `<div class="it"><b>${esc(e.role)}</b><i>${[e.org, e.period].filter(Boolean).map(esc).join(' | ')}</i>${renderItemDesc(e.desc)}</div>`,
          )
        : '';
    const eduH =
      show.edu !== false
        ? L(d.edu, (e) =>
            isT9
              ? `<div class="inline-edu">${[
                  e.deg ? `<b>${esc(e.deg)}</b>` : '',
                  e.inst ? esc(e.inst) : '',
                  e.period ? esc(e.period) : '',
                  e.note ? esc(e.note) : '',
                ]
                  .filter(Boolean)
                  .join('<span class="pipe">|</span>')}</div>`
              : isATS
                ? `<div class="it"><div class="it-hd"><b>${esc(e.deg)}</b><span>${esc(e.period)}</span></div>${e.inst ? `<i>${esc(e.inst)}</i>` : ''}${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`
                : `<div class="it"><b>${esc(e.deg)}</b><i>${[e.inst, e.period].filter(Boolean).map(esc).join(' | ')}</i>${e.note ? `<p>${esc(e.note)}</p>` : ''}</div>`,
          )
        : '';
    const sklH =
      show.skills !== false
        ? L(d.skills, (s) =>
            isATS
              ? `<div class="bl"><span class="bl-dot" aria-hidden="true"></span><span><b>${esc(s.n)}</b></span></div>`
              : `<div class="it"><b>${esc(s.n)}</b><div class="sb"><span style="width:${Number(s.l) || 0}%"></span></div></div>`,
          )
        : '';
    const tchH =
      show.tech !== false
        ? L(d.tech, (s) =>
            isT9
              ? `<div class="inline-line">${s.n ? `<b>${esc(s.n)}:</b> ` : ''}${esc(s.d || '')}</div>`
              : `<div class="it${isATS ? ' fw' : ''}"><b>${esc(s.n)}</b>${s.d ? `<p>${esc(s.d)}</p>` : ''}</div>`,
          )
        : '';
    const coreH =
      show.core !== false
        ? L(d.core, (s) => `<div class="bl"><span class="bl-dot" aria-hidden="true"></span><span>${esc(s.n)}</span></div>`)
        : '';
    const projH =
      show.projects !== false
        ? L(d.projects, (p) => `<div class="it"><b>${esc(p.n)}</b>${renderItemDesc(p.d)}</div>`)
        : '';
    const langH =
      show.langs !== false
        ? isT9
          ? (() => {
              const items = (d.langs || []).filter(ok).map((s) => `${esc(s.n)}${s.l ? ` (${esc(s.l)})` : ''}`);
              return items.length ? `<div class="inline-line"><b>Languages:</b> ${items.join('; ')}</div>` : '';
            })()
          : L(d.langs, (s) => `<div class="it"><b>${esc(s.n)}</b><i>${esc(s.l)}</i></div>`)
        : '';
    const certH =
      show.certs !== false
        ? L(d.certs, (s) =>
            isT9
              ? `<div class="inline-edu">${esc(s.n).replace(/\s*\|\s*/g, '<span class="pipe">|</span>')}</div>`
              : `<div class="it">${esc(s.n)}</div>`,
          )
        : '';
    const refH =
      show.refs !== false
        ? L(d.refs, (e) => `<div class="it${isATS ? ' fw' : ''}"><b>${esc(e.n)}</b>${e.t ? `<i>${esc(e.t)}</i>` : ''}</div>`)
        : '';

    const safePhotoSrc =
      d.photo && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.photo) ? d.photo : '';
    const displayPhotoSrc = safePhotoSrc ? sessionHiResCroppedPhoto || safePhotoSrc : '';

    // Avoid redundant duplicate Core + Skills block on ATS if both hold overlapping items
    const coreArrLower = (d.core || []).map((x) => String(x?.n || '').trim().toLowerCase()).filter(Boolean);
    const skillsUniqueAts = (d.skills || []).filter((x) => {
      const sLow = String(x?.n || '').trim().toLowerCase();
      return sLow && !coreArrLower.some((coreStr) => coreStr === sLow || coreStr.includes(sLow) || sLow.includes(coreStr));
    });
    const atsSkillH =
      isATS && show.skills !== false && skillsUniqueAts.length
        ? L(skillsUniqueAts, (s) => `<div class="bl"><span class="bl-dot" aria-hidden="true"></span><span>${esc(s.n)}</span></div>`)
        : '';

    // For ATS Classic (t9), match exact executive single-column order of the reference sample
    const t9CoreMerged = isT9 ? `${coreH}${atsSkillH}` : '';

    c.innerHTML = isT9
      ? `
      <div class="ph"></div>
      <div class="hd">
        <h1>${esc(d.name || 'Your Name')}</h1>
        ${d.title ? `<p>${esc(d.title)}</p>` : ''}
        ${atsC}
      </div>
      <div class="sd"></div>
      <div class="mn">
        ${show.about !== false && String(d.about || '').trim() ? S('Professional Summary', `<div class="about">${esc(d.about)}</div>`, 'sum') : ''}
        ${S('Core Skills &amp; Competencies', t9CoreMerged, 'mon')}
        ${S('Technical Skills &amp; Digital Tools', tchH, 'mon')}
        ${S('Experience', expH, 'case')}
        ${S('Projects &amp; Portfolio Highlights', projH, 'case')}
        ${S('Educational Qualifications', eduH, 'grad')}
        ${S('Professional Training &amp; Certifications', certH, 'grad')}
        ${S('Languages &amp; Additional Details', langH, 'globe')}
        ${S('References', refH, 'ppl')}
      </div>
    `
      : `
      <div class="ph">
        <svg class="shape" width="274" height="220" viewBox="0 0 276 262" preserveAspectRatio="none">
          <path class="n" d="M0 0H276C190 8 70 60 0 205Z"/>
          <path class="a" d="M0 236C12 218 34 204 58 197"/>
        </svg>
        <div class="pic">${displayPhotoSrc ? `<img src="${displayPhotoSrc}" alt="Profile Photo" />` : esc(ini)}</div>
      </div>
      <div class="hd">
        <h1>${esc(d.name || 'Your Name')}</h1>
        ${d.title ? `<p>${esc(d.title)}</p>` : ''}
        ${T3 ? c3 : isATS ? atsC : ''}
      </div>
      <div class="sd">
        ${T3 || isATS ? '' : S('Contact', ct ? `<div class="ct">${ct}</div>` : '')}
        ${S('Core Skills', coreH, 'mon')}
        ${isATS ? S('Technical &amp; Software Skills', tchH, 'mon') : S('Skills', sklH, 'mon')}
        ${isATS ? S('Additional Proficiencies', atsSkillH, 'mon') : ''}
        ${isATS ? S('Certifications', certH, 'grad') : S('Languages', langH, 'globe')}
        ${isATS ? S('Languages', langH, 'globe') : ''}
        ${isATS ? S('References', refH, 'ppl') : ''}
      </div>
      <div class="mn">
        ${show.about !== false && String(d.about || '').trim() ? S('Professional Summary', `<div class="about">${esc(d.about)}</div>`, 'sum') : ''}
        ${isATS ? S('Experience', expH, 'case') : S('Academic Projects', projH, 'case')}
        ${isATS ? S('Academic Projects', projH, 'case') : S('Experience', expH, 'case')}
        ${isATS ? '' : S('Technical &amp; Software Skills', tchH, 'mon', 'no-tl')}
        ${S('Education', eduH, 'grad')}
        ${isATS ? '' : S('Certifications', certH, 'grad', 'no-tl')}
        ${isATS ? '' : S('References', refH, 'ppl', 'no-tl')}
      </div>
    `;

    // Measure natural height cleanly across grid tracks (.sd & .mn) as well as root container
    const syncFontUi = (scaleVal, isManual) => {
      document.querySelectorAll('[data-cv-font-auto]').forEach((autoBtn) => {
        autoBtn.textContent = isManual ? `${Math.round(scaleVal * 100)}%` : 'Auto';
        autoBtn.className = isManual
          ? 'whitespace-nowrap rounded-md px-2 py-1 font-mono text-[10.5px] font-bold text-orange-600 dark:text-orange-300'
          : 'whitespace-nowrap rounded-md bg-orange-600 px-2 py-1 font-mono text-[10.5px] font-bold text-white';
      });
    };

    const clearBalanceGaps = () => {
      c.querySelectorAll('.sd > .sec, .mn > .sec').forEach((sec) => {
        sec.style.marginBottom = '';
      });
    };

    const getColContentBottom = (col) => {
      if (!col || window.getComputedStyle(col).display === 'none') return 0;
      const lastChild = col.lastElementChild;
      if (!lastChild) return 0;
      let top = 0;
      let cur = lastChild;
      while (cur && cur !== c) {
        top += cur.offsetTop;
        cur = cur.offsetParent;
      }
      const cs = window.getComputedStyle(col);
      const padBot = parseFloat(cs.paddingBottom) || 0;
      const marBot = parseFloat(cs.marginBottom) || 0;
      return Math.ceil(top + lastChild.offsetHeight + padBot + marBot);
    };

    const measureNaturalHeight = () => {
      c.style.height = 'auto';
      c.style.minHeight = '0px';
      c.style.maxHeight = 'none';
      const sdEl = c.querySelector('.sd');
      const mnEl = c.querySelector('.mn');
      const sdBot = getColContentBottom(sdEl);
      const mnBot = getColContentBottom(mnEl);
      const sheetPadBot = isATS ? parseFloat(window.getComputedStyle(c).paddingBottom) || 0 : 0;
      const contentBot = Math.max(sdBot, mnBot) + sheetPadBot;
      const h = Math.max(c.scrollHeight || 0, c.offsetHeight || 0, contentBot);
      c.style.height = `${A4H}px`;
      c.style.minHeight = `${A4H}px`;
      c.style.maxHeight = `${A4H}px`;
      return { h, sdBot, mnBot };
    };

    // Distribute extra bottom space evenly so left & right columns (or stacked ATS sections) fill 90-96% of A4 gracefully
    const balanceColumnRhythm = () => {
      clearBalanceGaps();
      if (isATS) {
        const sheetPadBot = parseFloat(window.getComputedStyle(c).paddingBottom) || 0;
        const targetBot = A4H - Math.max(24, sheetPadBot);
        const secs = isT9
          ? Array.from(c.querySelectorAll('.mn > .sec'))
          : Array.from(c.querySelectorAll('.mn > .sec, .sd > .sec'));
        if (secs.length < 2) return;
        const sdEl = !isT9 ? c.querySelector('.sd') : null;
        const mnEl = c.querySelector('.mn');
        const bot = Math.max(getColContentBottom(mnEl), getColContentBottom(sdEl));
        const extra = targetBot - bot;
        if (extra > 20) {
          const addPx = Math.min(18, Math.floor(extra / (secs.length - 1)));
          if (addPx >= 2) {
            for (let i = 0; i < secs.length - 1; i++) {
              const curMb = parseFloat(window.getComputedStyle(secs[i]).marginBottom) || 0;
              secs[i].style.marginBottom = `${Math.round(curMb + addPx)}px`;
            }
          }
        }
        return;
      }

      const targetBot = A4H - 22;
      ['.sd', '.mn'].forEach((sel) => {
        const col = c.querySelector(sel);
        if (!col) return;
        const secs = Array.from(col.querySelectorAll(':scope > .sec'));
        if (secs.length < 2) return;
        const bot = getColContentBottom(col);
        const extra = targetBot - bot;
        if (extra > 18) {
          const addPx = Math.min(28, Math.floor(extra / (secs.length - 1)));
          if (addPx >= 2) {
            for (let i = 0; i < secs.length - 1; i++) {
              const curMb = parseFloat(window.getComputedStyle(secs[i]).marginBottom) || 0;
              secs[i].style.marginBottom = `${Math.round(curMb + addPx)}px`;
            }
          }
        }
      });
    };

    let finalH = A4H;
    let clampedFromManual = false;
    clearBalanceGaps();
    if (typeof d.fontScale === 'number' && Number.isFinite(d.fontScale)) {
      let kManual = Math.max(0.58, Math.min(1.24, Math.round(d.fontScale * 100) / 100));
      c.classList.remove('is-airy');
      c.classList.toggle('is-dense', kManual <= 0.9);
      c.classList.toggle('is-ultra', kManual <= 0.76);
      c.style.setProperty('--k', String(kManual));
      finalH = measureNaturalHeight().h;

      // Never allow manual A+ scale to clip off the bottom: compress spacing first, then clamp inside 1 page A4
      if (finalH > A4H - 14) {
        c.classList.add('is-dense');
        finalH = measureNaturalHeight().h;
      }
      if (finalH > A4H - 14) {
        c.classList.add('is-ultra');
        finalH = measureNaturalHeight().h;
      }
      if (finalH > A4H - 12) {
        clampedFromManual = true;
        while (kManual > 0.56 && finalH > A4H - 14) {
          kManual = Math.round((kManual - 0.02) * 100) / 100;
          c.style.setProperty('--k', String(kManual));
          finalH = measureNaturalHeight().h;
        }
        d.fontScale = kManual;
      }
      balanceColumnRhythm();
      finalH = measureNaturalHeight().h;
      syncFontUi(kManual, true);
    } else {
      let k = 1.02;
      c.classList.remove('is-airy', 'is-dense', 'is-ultra');
      c.style.setProperty('--k', String(k));
      finalH = measureNaturalHeight().h;
      if (finalH > A4H - 22) {
        while (k > 0.56 && finalH > A4H - 22) {
          k = Math.round((k - 0.02) * 100) / 100;
          c.classList.toggle('is-dense', k <= 0.92);
          c.classList.toggle('is-ultra', k <= 0.78);
          c.style.setProperty('--k', String(k));
          finalH = measureNaturalHeight().h;
        }
      } else if (finalH > 0 && finalH < A4H - 150) {
        c.classList.add('is-airy');
        finalH = measureNaturalHeight().h;
        while (k < 1.12 && finalH < A4H - 48) {
          const nextK = Math.round((k + 0.02) * 100) / 100;
          c.style.setProperty('--k', String(nextK));
          const nextH = measureNaturalHeight().h;
          if (nextH > A4H - 32) {
            c.style.setProperty('--k', String(k));
            finalH = measureNaturalHeight().h;
            break;
          }
          k = nextK;
          finalH = nextH;
        }
      }
      balanceColumnRhythm();
      finalH = measureNaturalHeight().h;
      syncFontUi(k, false);
    }

    const fitStatusEl = document.getElementById('kxcv-page-fit-status');
    if (fitStatusEl) {
      if (finalH <= A4H - 6) {
        fitStatusEl.className = 'truncate font-semibold text-emerald-700 dark:text-emerald-300';
        fitStatusEl.textContent = clampedFromManual ? '১ পেজ A4 সর্বোচ্চ সাইজে ফিট ✓' : '১ পেজ A4 ফিট ✓';
      } else {
        fitStatusEl.className = 'truncate font-semibold text-amber-600 dark:text-amber-300';
        fitStatusEl.textContent = 'তথ্য একটু বেশি — কিছু অংশ সংক্ষিপ্ত করুন';
      }
    }

    renderAtsCornerUi(d, finalH);
    fit();
  };

  // --- Prepare export clone so html2canvas renders exact text/border separation without baseline collisions ---
  const prepareExportCloneMetrics = (root) => {
    const uppercaseTextNodes = (el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        if (node.nodeValue && !/[\u0980-\u09FF]/.test(node.nodeValue)) {
          node.nodeValue = node.nodeValue.toUpperCase();
        }
        node = walker.nextNode();
      }
    };

    const allEls = [root, ...root.querySelectorAll('*')];
    const snapshots = allEls.map((el) => {
      const cs = window.getComputedStyle(el);
      const isSvg = el instanceof SVGElement;
      return {
        el,
        isSvg,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        letterSpacing: cs.letterSpacing,
        textTransform: cs.textTransform,
        borderBottomWidth: parseFloat(cs.borderBottomWidth) || 0,
        paddingBottom: parseFloat(cs.paddingBottom) || 0,
        marginLeft: cs.marginLeft,
        gap: cs.gap,
      };
    });

    snapshots.forEach((s) => {
      const { el, isSvg } = s;
      if (isSvg) return;

      // Bake computed pixel font metrics so html2canvas never trips on CSS calc(var(--k)*...)
      if (s.fontSize && s.fontSize.endsWith('px')) el.style.fontSize = s.fontSize;
      if (s.lineHeight && s.lineHeight !== 'normal') el.style.lineHeight = s.lineHeight;
      if (s.marginLeft && s.marginLeft !== '0px' && !s.marginLeft.startsWith('-')) {
        el.style.marginLeft = s.marginLeft;
      }
      if (s.gap && s.gap !== 'normal' && s.gap !== '0px') el.style.gap = s.gap;

      // Eliminate html2canvas's uppercase + letter-spacing bounding-box & overlap bug
      if (s.textTransform === 'uppercase') {
        uppercaseTextNodes(el);
        el.style.textTransform = 'none';
      }

      // Guard Bengali glyphs & keep Latin letter-spacing safe against glyph collision
      if (/[\u0980-\u09FF]/.test(el.textContent || '')) {
        el.style.letterSpacing = '0px';
      } else {
        const lsPx = parseFloat(s.letterSpacing);
        if (Number.isFinite(lsPx) && lsPx > 1.1) {
          el.style.letterSpacing = `${Math.min(1.0, lsPx * 0.72).toFixed(2)}px`;
        }
      }

      // Optical baseline cushion on elements with bottom borders (prevents html2canvas text touching underlines)
      if (s.borderBottomWidth > 0 && !el.classList.contains('kx-cv')) {
        const boosted = Math.max(s.paddingBottom + 3, 7);
        el.style.paddingBottom = `${boosted}px`;
      }
    });
  };

  // --- EXPORT STRICT 1-PAGE A4 PNG / PDF ---
  const exportCv = async (type) => {
    const btnPng = document.getElementById('kxcv-exp-png');
    const btnPdf = document.getElementById('kxcv-exp-pdf');
    if (btnPng) btnPng.disabled = true;
    if (btnPdf) btnPdf.disabled = true;
    showExportToast(type === 'pdf' ? 'হাই-কোয়ালিটি ১ পেজ A4 PDF তৈরি হচ্ছে...' : 'হাই-রেজোলিউশন A4 PNG তৈরি হচ্ছে...');

    let wrap = null;
    try {
      await ensureExportLibs();
      renderCv();
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
        try {
          await Promise.all([
            document.fonts.load(`400 13px 'Poppins'`, 'Abc'),
            document.fonts.load(`600 14px 'Poppins'`, 'Abc'),
            document.fonts.load(`600 22px 'Oswald'`, 'ABC'),
            document.fonts.load(`400 14px 'Hind Siliguri'`, 'অআক'),
          ]);
        } catch {}
      }

      const src = document.getElementById('kxcv-sheet');
      if (!src) throw new Error('CV sheet not found');
      const clone = src.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.cssText += ';transform:none;position:static;box-shadow:none;width:794px;min-width:794px;max-width:794px;height:1123px;min-height:1123px;max-height:1123px;overflow:hidden;';
      wrap = document.createElement('div');
      wrap.setAttribute('data-kxcv-export-wrap', '1');
      wrap.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px;height:1123px;background:#ffffff;pointer-events:none;z-index:-1;';
      wrap.appendChild(clone);
      document.body.appendChild(wrap);

      // Let Chromium compute exact unscaled layout, then lock pixel metrics + border cushions for html2canvas
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      prepareExportCloneMetrics(clone);

      const cloneImg = clone.querySelector('.pic img');
      if (cloneImg && typeof cloneImg.decode === 'function') {
        try {
          await cloneImg.decode();
        } catch {
          // Proceed even if already decoded
        }
      }
      await new Promise((r) => setTimeout(r, 90));

      const exportScale = window.innerWidth < 900 ? 2.6 : 3;
      const canvas = await window.html2canvas(clone, {
        scale: exportScale,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        width: 794,
        height: 1123,
        windowWidth: 794,
        scrollX: 0,
        scrollY: 0,
        logging: false,
        onclone: (clonedDoc) => {
          clonedDoc.documentElement.classList.remove('dark');
        },
      });

      // Composite the profile photo directly onto the print-DPI export canvas using progressive
      // multi-step downscaling + subtle clarity sharpening + exact CSS roundRect clipping.
      const useRawDirect = Boolean(D.photo && sessionRawPhoto && sessionCropParams);
      const hiSrc = useRawDirect ? sessionRawPhoto : D.photo ? sessionHiResCroppedPhoto || D.photo : '';
      const picEl = clone.querySelector('.pic');
      if (hiSrc && picEl && D.show?.photo !== false) {
        const picRect = picEl.getBoundingClientRect();
        const cloneRect = clone.getBoundingClientRect();
        const cs = window.getComputedStyle(picEl);
        if (picRect.width > 0 && picRect.height > 0 && cs.display !== 'none') {
          const bL = parseFloat(cs.borderLeftWidth) || 0;
          const bT = parseFloat(cs.borderTopWidth) || 0;
          const bR = parseFloat(cs.borderRightWidth) || 0;
          const bB = parseFloat(cs.borderBottomWidth) || 0;
          const ix = (picRect.left - cloneRect.left + bL) * exportScale;
          const iy = (picRect.top - cloneRect.top + bT) * exportScale;
          const iw = Math.max(1, (picRect.width - bL - bR) * exportScale);
          const ih = Math.max(1, (picRect.height - bT - bB) * exportScale);

          const parseCorner = (val, dim) => {
            const s = String(val || '0').trim().split(/\s+/)[0];
            if (s.endsWith('%')) return (parseFloat(s) / 100) * dim;
            return Math.max(0, ((parseFloat(s) || 0) - Math.max(bL, bT) * 0.5) * exportScale);
          };
          const minDim = Math.min(iw, ih);
          const rTL = Math.min(minDim / 2, parseCorner(cs.borderTopLeftRadius, minDim));
          const rTR = Math.min(minDim / 2, parseCorner(cs.borderTopRightRadius, minDim));
          const rBR = Math.min(minDim / 2, parseCorner(cs.borderBottomRightRadius, minDim));
          const rBL = Math.min(minDim / 2, parseCorner(cs.borderBottomLeftRadius, minDim));

          await new Promise((resolve) => {
            const fullIm = new Image();
            fullIm.onload = () => {
              const g = canvas.getContext('2d');
              if (g) {
                const sharpTile = renderProgressivePhotoTile(
                  fullIm,
                  Math.ceil(iw),
                  Math.ceil(ih),
                  useRawDirect ? sessionCropParams : null,
                  0.2,
                );
                g.save();
                g.imageSmoothingEnabled = true;
                g.imageSmoothingQuality = 'high';
                g.beginPath();
                if (typeof g.roundRect === 'function') {
                  g.roundRect(ix, iy, iw, ih, [rTL, rTR, rBR, rBL]);
                } else {
                  g.moveTo(ix + rTL, iy);
                  g.arcTo(ix + iw, iy, ix + iw, iy + ih, rTR);
                  g.arcTo(ix + iw, iy + ih, ix, iy + ih, rBR);
                  g.arcTo(ix, iy + ih, ix, iy, rBL);
                  g.arcTo(ix, iy, ix + iw, iy, rTL);
                  g.closePath();
                }
                g.clip();
                g.drawImage(sharpTile, ix, iy, iw, ih);
                g.restore();
              }
              resolve();
            };
            fullIm.onerror = () => resolve();
            fullIm.src = hiSrc;
          });
        }
      }

      const rawName = (D.name || 'KLORIX_CV').trim().replace(/[^a-zA-Z0-9\u0980-\u09FF]+/g, '_').replace(/^_+|_+$/g, '') || 'KLORIX_CV';
      const nm = `${rawName}_CV`;
      if (type === 'png') {
        await new Promise((resolve, reject) => {
          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob((blob) => {
              if (!blob) {
                reject(new Error('PNG তৈরি করা যায়নি'));
                return;
              }
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${nm}.png`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 5000);
              resolve();
            }, 'image/png');
          } else {
            const a = document.createElement('a');
            a.href = canvas.toDataURL('image/png');
            a.download = `${nm}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            resolve();
          }
        });
        showExportToast('ক্রিস্টাল-ক্লিয়ার হাই-রেজোলিউশন A4 PNG সিভি ডাউনলোড হয়েছে!');
      } else {
        const pdf = new window.jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
        const img = canvas.toDataURL('image/png');
        pdf.addImage(img, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
        pdf.save(`${nm}.pdf`);
        showExportToast('ক্রিস্টাল-ক্লিয়ার ১ পেজ A4 PDF সিভি ডাউনলোড হয়েছে!');
      }
    } catch (err) {
      showExportToast(`ডাউনলোড করা যায়নি: ${err?.message || err}`, true);
    } finally {
      if (wrap) wrap.remove();
      if (btnPng) btnPng.disabled = false;
      if (btnPdf) btnPdf.disabled = false;
    }
  };

  // --- GEMINI AI CV CHAT & TARGET-JOB 1-PAGE AUTO-FORMATTER ---
  const handleAiChatSend = async () => {
    const inputEl = document.getElementById('kxcv-ai-input');
    const langEl = document.getElementById('kxcv-ai-lang');
    const jobEl = document.getElementById('kxcv-target-job');
    const runBtn = document.getElementById('kxcv-ai-run-btn');
    const rawText = String(inputEl?.value || '').trim();
    const targetJob = String(jobEl?.value || '').trim();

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

    chatHistory.push({
      role: 'user',
      text: targetJob && !looksLikeEditCmd ? `[টার্গেট জব: ${targetJob}]\n${rawText}` : rawText,
    });
    if (inputEl) inputEl.value = '';
    renderChatLog();

    apiState.busy = true;
    const origLabel = runBtn?.innerHTML || 'পাঠান ও সাজান';
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = 'সাজাচ্ছে...';
    }
    setAiStatus('Gemini AI আপনার তথ্য ১ পেজ A4 সিভিতে সাজাচ্ছে...', 'info');

    try {
      const langDirective =
        outputLang === 'bn'
          ? 'Write all section descriptions, job titles, skills, and Professional Summary in clean, formal Bengali (keep emails, URLs, and standard technical tool names accurate).'
          : outputLang === 'auto'
            ? 'Match the primary language of the user input (formal Bengali if mostly Bengali, or crisp ATS-friendly English if English/Banglish).'
            : 'Write all section descriptions, job titles, skills, and Professional Summary in crisp, ATS-friendly professional English (translate Bengali or Banglish input cleanly into polished English while keeping names, institutions, and contact details accurate).';

      const targetDirective = targetJob
        ? `TARGET JOB ROLE: "${targetJob}". Tailor the headline ("title"), Professional Summary ("about"), prioritized skills, and bullet framing specifically to match ATS keywords and strengths for "${targetJob}" using ONLY the candidate's real background (never fabricate degrees/jobs).`
        : 'Craft a sharp, recruiter-ready headline ("title") and ATS-friendly skills matching the candidate background.';

      const cvSchemaHint = `{
  "reply": "Short 1-2 sentence friendly Bangla confirmation summarizing what was arranged or updated",
  "cv": {
    "name": "Full Name",
    "title": "Concise Job Headline",
    "phone": "+880 ...",
    "email": "name@example.com",
    "address": "City, Country",
    "web": "linkedin.com/in/...",
    "about": "Rich 3-4 sentence executive ATS Professional Summary (55-85 words) covering education/training, practical domains, key tools, and target value",
    "core": [{"n": "Descriptive Core Competency Phrase (e.g. Social Media Marketing, Content Planning, and Organic Distribution)"}],
    "projects": [{"n": "Project or Portfolio Title", "d": "Detailed action-verb bullet 1\\nDetailed action-verb bullet 2\\nDetailed action-verb bullet 3"}],
    "tech": [{"n": "Category Name (e.g. Design, Digital Marketing, Productivity)", "d": "Tool 1 (scope), Tool 2 (scope), Tool 3 (scope)"}],
    "edu": [{"deg": "Degree Name", "inst": "Institution Name", "period": "Year", "note": "CGPA: X.XX/4.00"}],
    "exp": [{"role": "Role or Practical Work Title", "org": "Company or Context Subtitle", "period": "Duration or Present", "desc": "Strong action-verb bullet 1\\nStrong action-verb bullet 2\\nStrong action-verb bullet 3\\nStrong action-verb bullet 4"}],
    "skills": [{"n": "Distinct Specialized Proficiency", "l": 88}],
    "langs": [{"n": "Bangla", "l": "Native"}],
    "certs": [{"n": "Course / Certificate Name | Issuing Authority | Batch/Year"}],
    "refs": []
  }
}`;

      const systemInstruction = [
        'You are an executive 1-Page ATS Resume Architect crafting polished, recruiter-ready single-page A4 resumes for real job applications.',
        langDirective,
        targetDirective,
        'Always return VALID JSON ONLY matching this exact top-level shape:',
        cvSchemaHint,
        'STRICT EXECUTIVE DEPTH & 1-PAGE A4 BUDGET RULES (CRITICAL):',
        '1. Fill 85%-95% of ONE SINGLE A4 page cleanly with rich, authentic professional substance—never sparse 2-word fragments and never overflowing past 1 page.',
        '2. Write "about" as a strong 55-85 word Professional Summary weaving together academic background, training, hands-on practical experience, core digital tools/software, and what value the candidate brings.',
        '3. Expand candidate strengths and activities into rich, concrete, truthful ATS phrasing:',
        '   - "core": 5-7 descriptive multi-word competency phrases tailored to the target job (e.g. "Pinterest Marketing, board organization, pin publishing, and pin optimization").',
        '   - "tech": 2-4 clean categorized tool groups with brief context in parentheses where helpful (e.g., n: "Design", d: "Canva (design and layouts), Adobe Illustrator (vector artwork), Adobe Photoshop (social assets)").',
        '   - "exp": Write 3-5 strong, clear action-verb bullet lines separated by \\n per role (10-16 words per bullet) showing real execution and workflows.',
        '   - "projects": Summarize portfolio highlights or 1-3 concrete projects with crisp deliverables and tools used.',
        '   - "skills": 0-4 distinct extra specialized skills ONLY if they do NOT duplicate "core" items (avoid repetition!).',
        '4. Format "edu" newest degree first with clean GPA/CGPA labels ("CGPA: X.XX/4.00"). Format "certs" cleanly with training name and issuing organization separated by " | ".',
        '5. "refs": Keep "refs": [] unless the candidate explicitly provided actual named referee details—do NOT add "Available upon request" filler.',
        '6. NEVER invent fake employers, universities, phone numbers, emails, or degrees not grounded in the user input or existing CV.',
        '7. When updating an existing CV, preserve all untouched accurate details.',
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
        userPrompt = `CURRENT CV JSON:\n${JSON.stringify(snapshot)}\n\n${targetJob ? `TARGET JOB: ${targetJob}\n\n` : ''}USER NEW MESSAGE / INSTRUCTION:\n${rawText}\n\nReturn the COMPLETE updated 1-page A4 JSON object with "reply" (in Bangla) and "cv".`;
      } else {
        userPrompt = `${targetJob ? `TARGET JOB: ${targetJob}\n\n` : ''}RAW CANDIDATE INFORMATION (curate and organize into a sharp, balanced 1-page A4 CV):\n\n${rawText}\n\nReturn the JSON object with "reply" (in Bangla) and "cv".`;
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

      const nextShow = { ...DEFAULT_SHOW, ...(D.show || {}) };
      ['about', 'core', 'projects', 'tech', 'edu', 'exp', 'skills', 'langs', 'certs', 'refs'].forEach((k) => {
        const val = parsed[k];
        if ((Array.isArray(val) && val.length > 0) || (typeof val === 'string' && val.trim())) {
          nextShow[k] = true;
        }
      });

      D = {
        ...D,
        fontScale: 'auto',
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
      ['exp', 'edu', 'projects', 'core', 'tech'].forEach((k) => {
        if (D[k].length > 0) openAccordions.add(k);
      });

      renderDesignPanel();
      renderForm();
      renderCv();
      save();

      const replyText = cleanStr(out?.reply, 320) || summarizeCvCounts(parsed);
      chatHistory.push({ role: 'ai', text: replyText });
      renderChatLog();
      setAiStatus(
        window.innerWidth <= 980
          ? '✓ ১ পেজ A4 সিভি সাজানো হয়েছে! নিচের "প্রিভিউ" ট্যাবে দেখুন বা PDF ডাউনলোড করুন।'
          : '✓ ১ পেজ A4 সিভি সাজানো হয়েছে! ডানপাশে প্রিভিউ দেখুন।',
        'success',
      );
    } catch (err) {
      const msg = err?.message || 'API কাজ করছে না। আবার চেষ্টা করুন।';
      chatHistory.push({ role: 'err', text: msg });
      renderChatLog();
      setAiStatus(msg, 'error');
    } finally {
      apiState.busy = false;
      if (runBtn) runBtn.innerHTML = origLabel;
      syncApiUi(apiState.key && apiState.models.length ? 'ok' : 'error');
    }
  };

  // ===== EVENT LISTENERS =====
  const formEl = document.getElementById('kxcv-form');
  const designEl = document.getElementById('kxcv-col-design');
  const cropModal = document.getElementById('kxcv-crop-modal');
  const cropCv = document.getElementById('kxcv-crop-cv');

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
    if (t.id === 'kxcv-pf') {
      handlePhotoFileSelected(t.files?.[0]);
      t.value = '';
    }
  };

  const onFormClick = (e) => {
    const accSummary = e.target.closest('details.kxcv-acc > summary');
    if (accSummary) {
      const det = accSummary.parentElement;
      const key = det?.getAttribute('data-acc');
      if (key) {
        setTimeout(() => {
          if (det.open) openAccordions.add(key);
          else openAccordions.delete(key);
        }, 0);
      }
      return;
    }

    const btn = e.target.closest('button');
    if (!btn) return;
    if ('cropOpen' in btn.dataset) {
      openPhotoCropModal();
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
      sessionRawPhoto = '';
      sessionHiResCroppedPhoto = '';
      sessionCropParams = null;
      renderDesignPanel();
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
      sessionRawPhoto = '';
      sessionHiResCroppedPhoto = '';
      sessionCropParams = null;
      D = JSON.parse(JSON.stringify(kind === 'blank' ? BLANK_CV : SAMPLE));
      if (kind === 'blank' && email) D.email = email;
      renderDesignPanel();
      renderForm();
      renderCv();
      save();
    }
  };

  const onDesignClick = (e) => {
    const delTplBtn = e.target.closest('[data-del-tpl]');
    if (delTplBtn) {
      e.stopPropagation();
      const delId = delTplBtn.getAttribute('data-del-tpl');
      customTpls = customTpls.filter((t) => t.id !== delId);
      saveCustomTemplates(customTpls);
      if (D.customTplId === delId) D.customTplId = '';
      renderDesignPanel();
      renderCv();
      save();
      return;
    }

    const tplCard = e.target.closest('[data-select-tpl]');
    if (tplCard) {
      const selId = tplCard.getAttribute('data-select-tpl');
      const found = getAllTemplates().find((t) => t.id === selId);
      if (found) {
        D.tpl = found.base;
        D.customTplId = found.custom ? found.id : '';
        D.accent = found.accent;
        D.fontScale = 'auto';
        if (found.font && FONT_FAMILIES[found.font]) D.fontFamily = found.font;
        renderDesignPanel();
        renderForm();
        renderCv();
        save();
      }
      return;
    }

    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-tpl-filter')) {
      tplFilter = btn.getAttribute('data-tpl-filter') || 'all';
      designEl.querySelectorAll('[data-tpl-filter]').forEach((b) => {
        const on = b.getAttribute('data-tpl-filter') === tplFilter;
        b.className = on
          ? 'flex-1 rounded-md bg-sky-600 px-2 py-1 text-[11px] font-bold text-white'
          : 'flex-1 rounded-md px-2 py-1 text-[11px] font-bold kx-muted';
      });
      renderDesignPanel();
    } else if (btn.hasAttribute('data-swatch')) {
      D.accent = btn.getAttribute('data-swatch') || '#0b2a7a';
      renderDesignPanel();
      renderCv();
      save();
    } else if (btn.id === 'kxcv-toggle-add-tpl') {
      document.getElementById('kxcv-add-tpl-box')?.classList.toggle('hidden');
      document.getElementById('kxcv-new-tpl-name')?.focus();
    } else if (btn.id === 'kxcv-cancel-add-tpl') {
      document.getElementById('kxcv-add-tpl-box')?.classList.add('hidden');
    } else if (btn.id === 'kxcv-save-add-tpl') {
      const nameEl = document.getElementById('kxcv-new-tpl-name');
      const baseEl = document.getElementById('kxcv-new-tpl-base');
      const fontEl = document.getElementById('kxcv-new-tpl-font');
      const colEl = document.getElementById('kxcv-new-tpl-color');
      const nm = cleanStr(nameEl?.value, 22) || `Custom ${customTpls.length + 1}`;
      const base = BUILTIN_TPLS.some((b) => b.id === baseEl?.value) ? baseEl.value : 't3';
      const font = FONT_FAMILIES[fontEl?.value] ? fontEl.value : 'sans';
      const accent = /^#[0-9a-f]{3,6}$/i.test(colEl?.value || '') ? colEl.value : '#0b2a7a';
      const baseMeta = BUILTIN_TPLS.find((b) => b.id === base);
      const newTpl = {
        id: `custom_${Date.now()}`,
        base,
        name: nm,
        accent,
        ats: baseMeta?.ats || 0,
        font,
        custom: true,
      };
      customTpls = [newTpl, ...customTpls].slice(0, 20);
      saveCustomTemplates(customTpls);
      D.tpl = newTpl.base;
      D.customTplId = newTpl.id;
      D.accent = newTpl.accent;
      D.fontFamily = newTpl.font;
      if (nameEl) nameEl.value = '';
      document.getElementById('kxcv-add-tpl-box')?.classList.add('hidden');
      renderDesignPanel();
      renderCv();
      save();
      showExportToast(`নতুন টেমপ্লেট "${nm}" সেভ ও চালু করা হয়েছে!`);
    } else if (btn.id === 'kxcv-open-crop-design') {
      openPhotoCropModal();
    } else if (btn.id === 'kxcv-rm-photo-design') {
      D.photo = '';
      sessionRawPhoto = '';
      sessionHiResCroppedPhoto = '';
      sessionCropParams = null;
      renderDesignPanel();
      renderForm();
      renderCv();
      save();
    }
  };

  const onDesignInputOrChange = (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'kxcv-accent-picker') {
      D.accent = t.value;
      renderDesignPanel();
      renderCv();
      save();
    } else if (t.id === 'kxcv-font-select') {
      D.fontFamily = FONT_FAMILIES[t.value] ? t.value : 'sans';
      renderCv();
      save();
    } else if (t.id === 'kxcv-pf-design') {
      handlePhotoFileSelected(t.files?.[0]);
      t.value = '';
    } else if (t.hasAttribute('data-toggle-sec')) {
      const secKey = t.getAttribute('data-toggle-sec');
      D.show[secKey] = Boolean(t.checked);
      renderForm();
      renderCv();
      save();
    }
  };

  const onStudioChange = (e) => {
    const t = e.target;
    if (t?.id === 'kxcv-pf-ai') {
      handlePhotoFileSelected(t.files?.[0]);
      t.value = '';
    }
  };

  const onStudioClick = (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.id;
    const act = btn.getAttribute('data-cv-act');
    if (act === 'font-auto' || id === 'kxcv-font-auto') {
      D.fontScale = 'auto';
      renderCv();
      save();
      return;
    }
    if (act === 'font-inc' || act === 'font-dec' || id === 'kxcv-font-inc' || id === 'kxcv-font-dec') {
      const isInc = act === 'font-inc' || id === 'kxcv-font-inc';
      const sheet = document.getElementById('kxcv-sheet');
      const curK =
        typeof D.fontScale === 'number'
          ? D.fontScale
          : parseFloat(sheet?.style.getPropertyValue('--k') || '1') || 1;
      const nextK = isInc ? Math.min(1.28, curK + 0.05) : Math.max(0.62, curK - 0.05);
      D.fontScale = Math.round(nextK * 100) / 100;
      renderCv();
      save();
      return;
    }
    if (act === 'zoom-fit' || id === 'kxcv-zoom-fit') {
      zoomMode = 'fit';
      fit();
      return;
    }
    if (act === 'zoom-100' || id === 'kxcv-zoom-100') {
      zoomMode = 'manual';
      manualZoom = 1.0;
      fit();
      return;
    }
    if (act === 'zoom-in' || id === 'kxcv-zoom-in') {
      zoomMode = 'manual';
      manualZoom = Math.min(2.0, Math.round((currentScale + 0.1) * 100) / 100);
      fit();
      return;
    }
    if (act === 'zoom-out' || id === 'kxcv-zoom-out') {
      zoomMode = 'manual';
      manualZoom = Math.max(0.32, Math.round((currentScale - 0.1) * 100) / 100);
      fit();
      return;
    }
    if (!id) return;
    if (id === 'kxcv-mode-ai') {
      setEditorMode('ai');
    } else if (id === 'kxcv-mode-manual' || id === 'kxcv-jump-manual') {
      setEditorMode('manual');
    } else if (id === 'kxcv-mob-jump-preview') {
      setMobTab('view');
    } else if (id === 'kxcv-mode-design') {
      setEditorMode(editorMode === 'design' ? lastContentMode : 'design');
    } else if (id === 'kxcv-close-design-btn') {
      setEditorMode(lastContentMode);
    } else if (id === 'kxcv-open-crop-ai') {
      openPhotoCropModal();
    } else if (id === 'kxcv-rm-photo-ai') {
      D.photo = '';
      sessionRawPhoto = '';
      sessionHiResCroppedPhoto = '';
      sessionCropParams = null;
      renderDesignPanel();
      renderForm();
      renderCv();
      save();
    } else if (id === 'kxcv-api-connect-btn') {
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
      if (apiState.managedReady) {
        apiState.useManaged = true;
        syncApiUi('ok');
        setAiStatus('নিজস্ব কী সরানো হয়েছে — এখন KLORIX Auto AI চালু আছে।', 'info');
      } else {
        syncApiUi('idle');
        setAiStatus('API সংযোগ বিচ্ছিন্ন করা হয়েছে। নতুন API Key দিয়ে আবার কানেক্ট করতে পারবেন।', 'info');
      }
    } else if (id === 'kxcv-chat-clear') {
      hasAiBuiltOnce = false;
      chatHistory = [{ role: 'ai', text: apiState.useManaged && !apiState.key ? MANAGED_WELCOME_MSG : WELCOME_MSG }];
      renderChatLog();
      setAiStatus('');
    } else if (id === 'kxcv-ai-run-btn') {
      handleAiChatSend();
    } else if (id === 'kxcv-ats-score-btn') {
      const pop = document.getElementById('kxcv-ats-popover');
      if (pop) {
        const isOpen = pop.classList.toggle('open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }
    } else if (id === 'kxcv-exp-png') {
      exportCv('png');
    } else if (id === 'kxcv-exp-pdf') {
      exportCv('pdf');
    }
  };

  const onDocAtsOutsideClick = (e) => {
    const corner = document.getElementById('kxcv-ats-corner');
    const pop = document.getElementById('kxcv-ats-popover');
    const btn = document.getElementById('kxcv-ats-score-btn');
    if (pop?.classList.contains('open') && corner && !corner.contains(e.target)) {
      pop.classList.remove('open');
      btn?.setAttribute('aria-expanded', 'false');
    }
  };

  // Photo Crop Modal Events (Drag + Sliders + Wheel + Buttons)
  const onCropClick = (e) => {
    if (e.target === cropModal) {
      closePhotoCropModal();
      return;
    }
    const id = e.target.closest('button')?.id;
    if (!id) return;
    if (id === 'kxcv-crop-close' || id === 'kxcv-crop-cancel') {
      closePhotoCropModal();
    } else if (id === 'kxcv-crop-face-up') {
      cropState.x = 0;
      cropState.y = 65;
      cropState.zoom = Math.max(1.2, cropState.zoom);
      syncCropControls();
    } else if (id === 'kxcv-crop-center') {
      cropState.x = 0;
      cropState.y = 0;
      cropState.zoom = 1.1;
      syncCropControls();
    } else if (id === 'kxcv-crop-apply') {
      applyPhotoCrop();
    }
  };

  const onCropInput = (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === 'kxcv-crop-y') cropState.y = Number(t.value) || 0;
    else if (t.id === 'kxcv-crop-x') cropState.x = Number(t.value) || 0;
    else if (t.id === 'kxcv-crop-z') cropState.zoom = Math.max(1, Math.min(3, (Number(t.value) || 115) / 100));
    else return;
    syncCropControls();
  };

  const onCropPointerDown = (e) => {
    cropState.dragging = true;
    cropState.dragStartX = e.clientX;
    cropState.dragStartY = e.clientY;
    cropState.baseX = cropState.x;
    cropState.baseY = cropState.y;
    cropCv?.setPointerCapture?.(e.pointerId);
  };
  const onCropPointerMove = (e) => {
    if (!cropState.dragging) return;
    const dx = e.clientX - cropState.dragStartX;
    const dy = e.clientY - cropState.dragStartY;
    cropState.x = Math.max(-100, Math.min(100, cropState.baseX + dx * 0.9));
    cropState.y = Math.max(-100, Math.min(100, cropState.baseY + dy * 0.9));
    syncCropControls();
  };
  const onCropPointerUp = () => {
    cropState.dragging = false;
  };
  const onCropWheel = (e) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    cropState.zoom = Math.max(1.0, Math.min(3.0, Math.round((cropState.zoom + step) * 100) / 100));
    syncCropControls();
  };

  const stageEl = document.getElementById('kxcv-stage');
  const onStageWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoomMode = 'manual';
      const step = e.deltaY < 0 ? 0.08 : -0.08;
      manualZoom = Math.max(0.35, Math.min(2.0, Math.round((currentScale + step) * 100) / 100));
      fit();
    }
  };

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

  const tabAiBtn = document.getElementById('kxcv-tab-ai');
  const tabManualBtn = document.getElementById('kxcv-tab-manual');
  const tabDesignBtn = document.getElementById('kxcv-tab-design');
  const tabViewBtn = document.getElementById('kxcv-tab-view');
  const setMobTab = (mode) => {
    const isView = mode === 'view';
    studio.classList.toggle('mob-edit', !isView);
    studio.classList.toggle('mob-view', isView);
    if (!isView) setEditorMode(mode);
    tabAiBtn?.classList.toggle('on', mode === 'ai');
    tabManualBtn?.classList.toggle('on', mode === 'manual');
    tabDesignBtn?.classList.toggle('on', mode === 'design');
    tabViewBtn?.classList.toggle('on', isView);
    if (isView) {
      requestAnimationFrame(() => fit());
      setTimeout(fit, 50);
    }
  };
  const onMobAi = () => setMobTab('ai');
  const onMobManual = () => setMobTab('manual');
  const onMobDesign = () => setMobTab('design');
  const onMobView = () => setMobTab('view');

  formEl?.addEventListener('input', onFormInput);
  formEl?.addEventListener('change', onFormChange);
  formEl?.addEventListener('click', onFormClick);
  designEl?.addEventListener('click', onDesignClick);
  designEl?.addEventListener('input', onDesignInputOrChange);
  designEl?.addEventListener('change', onDesignInputOrChange);
  studio.addEventListener('click', onStudioClick);
  studio.addEventListener('change', onStudioChange);
  cropModal?.addEventListener('click', onCropClick);
  cropModal?.addEventListener('input', onCropInput);
  cropCv?.addEventListener('pointerdown', onCropPointerDown);
  window.addEventListener('pointermove', onCropPointerMove);
  window.addEventListener('pointerup', onCropPointerUp);
  cropCv?.addEventListener('wheel', onCropWheel, { passive: false });
  stageEl?.addEventListener('wheel', onStageWheel, { passive: false });
  apiKeyEl?.addEventListener('keydown', onApiKeyDown);
  apiRememberEl?.addEventListener('change', onRememberChange);
  aiInputEl?.addEventListener('keydown', onAiInputKeyDown);
  tabAiBtn?.addEventListener('click', onMobAi);
  tabManualBtn?.addEventListener('click', onMobManual);
  tabDesignBtn?.addEventListener('click', onMobDesign);
  tabViewBtn?.addEventListener('click', onMobView);

  let ro = null;
  if (typeof ResizeObserver === 'function' && stageEl) {
    ro = new ResizeObserver(() => fit());
    ro.observe(stageEl);
  }
  window.addEventListener('resize', fit);
  document.addEventListener('click', onDocAtsOutsideClick);

  // Initial render & silent API key restore
  setEditorMode('ai');
  renderChatLog();
  syncApiUi('idle');
  renderDesignPanel();
  renderForm();
  renderCv();

  const storedCvKey = lsGet(CV_API_KEY_LS);
  const savedKey = storedCvKey === '__disconnected__' ? '' : storedCvKey || lsGet(REELS_SHARED_KEY_LS) || '';
  if (savedKey) {
    if (apiKeyEl) apiKeyEl.value = savedKey;
    connectGeminiApi(true);
  }

  const hydrateCvAiStatus = async (attempt = 0) => {
    try {
      const token = await getCurrentIdToken();
      const resp = await fetch('/api/ai/status?refresh=1', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const st = await resp.json().catch(() => ({}));
      const siteCfg = state.siteConfig || {};
      const autoOn = st.autoServeEnabled !== false && siteCfg.aiAutoServeEnabled !== false;
      const allowOwn = st.allowUserKey !== false && siteCfg.aiAllowUserKey !== false;
      const cvOn = st.cvEnabled !== false && siteCfg.aiCvEnabled !== false;
      const ready = Boolean(st.ok && st.managedReady && autoOn && cvOn);
      apiState.managedReady = ready;
      apiState.allowUserKey = allowOwn;
      if (ready && (!allowOwn || (!apiState.key && !apiState.editingKey))) {
        apiState.useManaged = true;
        if (!allowOwn) apiState.editingKey = false;
        if (chatHistory.length === 1 && chatHistory[0].text === WELCOME_MSG) {
          chatHistory[0].text = MANAGED_WELCOME_MSG;
          renderChatLog();
        }
        syncApiUi('ok');
      } else if (!ready && autoOn && !token && attempt < 2) {
        setTimeout(() => {
          void hydrateCvAiStatus(attempt + 1);
        }, attempt === 0 ? 700 : 1600);
      }
    } catch {
      // Keep manual BYOK fallback smoothly
    }
  };
  void hydrateCvAiStatus(0);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (document.getElementById('kxcv-sheet')) renderCv();
    });
  }

  activeCleanup = () => {
    formEl?.removeEventListener('input', onFormInput);
    formEl?.removeEventListener('change', onFormChange);
    formEl?.removeEventListener('click', onFormClick);
    designEl?.removeEventListener('click', onDesignClick);
    designEl?.removeEventListener('input', onDesignInputOrChange);
    designEl?.removeEventListener('change', onDesignInputOrChange);
    studio.removeEventListener('click', onStudioClick);
    studio.removeEventListener('change', onStudioChange);
    cropModal?.removeEventListener('click', onCropClick);
    cropModal?.removeEventListener('input', onCropInput);
    cropCv?.removeEventListener('pointerdown', onCropPointerDown);
    window.removeEventListener('pointermove', onCropPointerMove);
    window.removeEventListener('pointerup', onCropPointerUp);
    cropCv?.removeEventListener('wheel', onCropWheel);
    stageEl?.removeEventListener('wheel', onStageWheel);
    apiKeyEl?.removeEventListener('keydown', onApiKeyDown);
    apiRememberEl?.removeEventListener('change', onRememberChange);
    aiInputEl?.removeEventListener('keydown', onAiInputKeyDown);
    tabAiBtn?.removeEventListener('click', onMobAi);
    tabManualBtn?.removeEventListener('click', onMobManual);
    tabDesignBtn?.removeEventListener('click', onMobDesign);
    tabViewBtn?.removeEventListener('click', onMobView);
    window.removeEventListener('resize', fit);
    document.removeEventListener('click', onDocAtsOutsideClick);
    if (ro) ro.disconnect();
  };
}
