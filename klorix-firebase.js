// KLORIX TECH — Safe Firebase v10 Modular CDN Data & Auth Layer
// Works natively on GitHub Pages, Vercel, and Vite with zero build step.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  linkWithPopup,
  signInWithPopup,
  reauthenticateWithPopup,
  onAuthStateChanged,
  signOut,
  deleteUser,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  initializeFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const PRIMARY_ADMIN_EMAIL = 'klorixtech@gmail.com';
export const FIRESTORE_DB_ID = 'ai-studio-5d16b6b5-c9c7-4063-9e97-75fec0416d6b';
export const MAX_IMAGE_DATA_LEN = 340000;

const firebaseConfig = {
  apiKey: 'AIzaSyBozDZ4F5r3mcWpapvZx4uW2kwF4b5rwt0',
  authDomain: 'klorix-tech.firebaseapp.com',
  projectId: 'klorix-tech',
  storageBucket: 'klorix-tech.firebasestorage.app',
  messagingSenderId: '597768796135',
  appId: '1:597768796135:web:2453cd6893ca0226622f42',
  measurementId: 'G-WYFSTNV9W4',
};

export let auth = null;
export let db = null;
export let googleProvider = null;

try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  try {
    db = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        useFetchStreams: false,
      },
      FIRESTORE_DB_ID,
    );
  } catch {
    db = getFirestore(app, FIRESTORE_DB_ID);
  }
} catch (err) {
  console.warn('Firebase initialized in offline fallback mode:', err);
}

// ---------- STRING / SCHEMA SANITIZERS (100% SYNCHRONIZED WITH firestore.rules) ----------
export function clamp(val, max, fallback = '') {
  const s = String(val ?? fallback).trim();
  return s.slice(0, max);
}

export function slugify(text, fallback = 'member') {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function makeValidDocId(prefix, raw = '') {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${clean || 'item'}_${rand}`.slice(0, 120);
}

export function isPrimaryAdmin(email) {
  return String(email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function handleFirestoreError(error, operationType, path) {
  const user = auth?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid || null,
      email: user?.email || null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId || null,
      providerInfo: Array.isArray(user?.providerData)
        ? user.providerData.map((p) => ({
            providerId: p?.providerId || null,
            email: p?.email || null,
          }))
        : [],
    },
    operationType,
    path: path || null,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new Error(serialized);
}

export async function getCurrentIdToken(forceRefresh = false) {
  if (!auth?.currentUser) return '';
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return '';
  }
}

// ---------- CLIENT-SIDE IMAGE UPLOAD & COMPRESSION HELPER ----------
// Produces a compact data URL (<= 330,000 chars) compatible with Firestore without external storage dependency.
export function compressImageFile(file, opts = {}) {
  const { maxWidth = 960, preserveAlpha = false, quality = 0.82 } = opts;
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas unavailable in browser.'));
            return;
          }

          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }

          const tryEncode = (targetW, targetH, mime, q) => {
            canvas.width = Math.max(1, Math.round(targetW));
            canvas.height = Math.max(1, Math.round(targetH));
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (mime === 'image/jpeg') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL(mime, q);
          };

          // Prefer WebP for transparent cutouts & logos (tiny + full alpha), with PNG/JPEG fallbacks
          const primaryMime = preserveAlpha ? 'image/webp' : 'image/webp';
          let dataUrl = tryEncode(w, h, primaryMime, quality);
          if (preserveAlpha && !dataUrl.startsWith('data:image/webp')) {
            dataUrl = tryEncode(Math.min(w, 560), Math.round((h * Math.min(w, 560)) / w), 'image/png');
          } else if (!preserveAlpha && !dataUrl.startsWith('data:image/webp')) {
            dataUrl = tryEncode(w, h, 'image/jpeg', quality);
          }

          // Iteratively shrink if still above safe Firestore ceiling (280KB)
          let scale = 0.82;
          let q = quality - 0.08;
          let attempts = 0;
          while (dataUrl.length > 280000 && attempts < 10) {
            w = Math.max(180, Math.round(w * scale));
            h = Math.max(180, Math.round(h * scale));
            q = Math.max(0.4, q - 0.06);
            const fallbackMime = dataUrl.startsWith('data:image/webp')
              ? 'image/webp'
              : preserveAlpha && attempts < 5
                ? 'image/png'
                : 'image/jpeg';
            dataUrl = tryEncode(w, h, fallbackMime, q);
            attempts += 1;
          }

          if (dataUrl.length > MAX_IMAGE_DATA_LEN) {
            reject(new Error('Image is still too large after compression. Please use a smaller image or paste an image URL.'));
            return;
          }
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

// ---------- DEFAULT SITE CONFIG & CATALOGS ----------
export const DEFAULT_SITE_CONFIG = {
  brandName: 'KLORIX',
  domain: 'klorixtech.com',
  tagline: 'Knowledge. Logic. Optimization. Research. Innovation. eXperience.',
  mission:
    'A high-tech digital agency specializing in digital marketing, graphic design, video editing, web programming, AI agents, and premium digital tools.',
  logoUrl: '/assets/aistudio/Logo_3bc2080d.png',
  faviconUrl: '/assets/aistudio/KLogo_8b62477f.png',
  coverImageUrl: '',
  contactEmail: 'klorixtech@gmail.com',
  contactLocation: 'Comilla & Dhaka, Bangladesh · Global Remote',
  bkashNumber: '+880 1838 403958',
  nagadNumber: '+880 1838 403958',
  rocketNumber: '+880 1838 403958',
  paymentInstructions: 'Send Money (Personal) to the number above and enter your Transaction ID (TrxID) below. Admin will verify and confirm your order.',
  seoTitle: 'KLORIX TECH - Free AI Tools, Video & Lead Gen Studio BD',
  seoDescription: 'Use SubFlow captions, Cutix video editor, PDFix PDF studio, LeadPilot lead finder, BuildPilot AI builder, CV Maker & Keyword Research on KLORIX TECH BD.',
  seoKeywords: 'KLORIX TECH, Klorix Tech BD, SubFlow auto caption generator, Cutix AI video editor, PDFix PDF editor converter, LeadPilot local business lead generator Bangladesh, BuildPilot AI website builder agent, free keyword research tool, free CV maker Bangladesh, Reels Maker Studio, QR Code Studio, subtitle generator Bangla, lead generation tool BD',
  youtubeUrl: 'https://www.youtube.com/@KlorixTech',
  facebookUrl: 'https://www.facebook.com/KlorixTech',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  tiktokUrl: '',
  telegramUrl: '',
  githubUrl: '',
  googleVerification: '',
  whatsappNumber: '+880 1838 403958',
  whatsappMessage: 'Hello KLORIX TECH, I would like to inquire about your services or tools.',
  whatsappLabel: 'WhatsApp',
  whatsappEnabled: true,
  aiAutoServeEnabled: true,
  aiAllowUserKey: true,
  aiUserRequestLimit: 0,
  aiUserLimitWindow: 'daily',
  aiEnvPoolEnabled: true,
  aiReelsEnabled: true,
  aiCvEnabled: true,
  aiDefaultModel: 'gemini-4-hydrogen',
  aiModerationEnabled: false,
  heroAutoPlay: true,
  autoApproveMembers: false,
  showDefaultRoster: false,
};

// Normalize phone numbers (including Bangladesh local 01XXXXXXXXX -> 8801XXXXXXXXX) into valid wa.me links
export function buildWhatsAppHref(number, message = '') {
  let digits = String(number || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('01')) {
    digits = `88${digits}`;
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  const msg = String(message || '').trim();
  return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
}

// Dynamic Portrait Color Extractor — extracts harmonious primary & secondary brand accents directly from a member's photo
// Skips stark white, stark black, neutral gray, and muddy skin tones so the portfolio matches clothing/subject colors cleanly!
function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const lig = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  const toHex = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

export function extractPaletteFromImage(imageUrl) {
  return new Promise((resolve) => {
    const src = String(imageUrl || '').trim();
    if (!src) {
      resolve(null);
      return;
    }
    try {
      const img = new Image();
      if (!src.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      const timer = window.setTimeout(() => resolve(null), 4500);
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.onload = () => {
        window.clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          const size = 72;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, size, size);
          const { data } = ctx.getImageData(0, 0, size, size);

          // 24 hue buckets (15 degrees each) to find dominant clothing/subject accents
          const buckets = Array.from({ length: 24 }, () => ({ weight: 0, hSum: 0, sSum: 0, lSum: 0, count: 0 }));

          for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a < 150) continue; // skip transparent cutout pixels
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const [h, s, l] = rgbToHsl(r, g, b);

            // Skip near-white, near-black, and neutral gray pixels
            if (l < 0.14 || l > 0.88 || s < 0.14) continue;

            // Gently de-prioritize raw warm skin/orange hues (8..34 deg) so clothing/brand colors win unless strongly dominant
            let skinPenalty = 1;
            if (h >= 8 && h <= 36 && l > 0.35 && l < 0.78 && s < 0.65) {
              skinPenalty = 0.22;
            }
            const bucketIdx = Math.floor(h / 15) % 24;
            const weight = (0.4 + s * 1.4) * (1 - Math.abs(l - 0.54) * 0.7) * skinPenalty;
            const bkt = buckets[bucketIdx];
            bkt.weight += weight;
            bkt.hSum += h * weight;
            bkt.sSum += s * weight;
            bkt.lSum += l * weight;
            bkt.count += 1;
          }

          const ranked = buckets
            .map((b, idx) => ({ ...b, idx }))
            .filter((b) => b.count >= 4 && b.weight > 0)
            .sort((a, b) => b.weight - a.weight);

          if (!ranked.length) {
            resolve(null);
            return;
          }

          const top = ranked[0];
          const primaryH = top.hSum / top.weight;
          const primaryS = Math.max(0.46, Math.min(0.76, (top.sSum / top.weight) * 1.08));
          const primaryL = Math.max(0.46, Math.min(0.64, top.lSum / top.weight));
          const primary = hslToHex(primaryH, primaryS, primaryL);

          // Pick a distinct secondary color from photo (>= 40 deg hue separation), or compute harmonious analogous complement
          const secondCandidate = ranked.find((b) => {
            const h2 = b.hSum / b.weight;
            const diff = Math.min(Math.abs(h2 - primaryH), 360 - Math.abs(h2 - primaryH));
            return diff >= 40 && b.weight >= top.weight * 0.16;
          });

          let secondary;
          if (secondCandidate) {
            const secH = secondCandidate.hSum / secondCandidate.weight;
            const secS = Math.max(0.44, Math.min(0.72, secondCandidate.sSum / secondCandidate.weight));
            const secL = Math.max(0.46, Math.min(0.64, secondCandidate.lSum / secondCandidate.weight));
            secondary = hslToHex(secH, secS, secL);
          } else {
            secondary = hslToHex((primaryH + 46) % 360, Math.max(0.46, primaryS * 0.92), Math.min(0.62, primaryL + 0.04));
          }

          resolve({ primary, secondary });
        } catch {
          resolve(null);
        }
      };
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

export const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide_hero_main',
    order: 1,
    kicker: 'KLORIX TECH · DIGITAL AGENCY & INNOVATION LAB',
    headline: 'Digital & Innovation Technology for the Future',
    description:
      'We engineer digital marketing systems, distinctive graphic branding, high-retention video editing, custom web software, AI automation, and verified digital products.',
    ctaLabel: 'Explore Tools',
    ctaHref: '/tools',
    primaryImageUrl: '',
    secondaryImageUrl: '',
    layoutStyle: 'team-pyramid',
    isActive: true,
  },
  {
    id: 'slide_hero_services',
    order: 2,
    kicker: 'GROWTH MARKETING · DESIGN · VIDEO PRODUCTION',
    headline: 'Full-Stack Creative & Performance Agency',
    description:
      'Scale your brand with conversion-focused Meta & Google Ads, commercial graphic identity kits, high-retention Reels & YouTube editing, and custom web applications.',
    ctaLabel: 'Explore Services',
    ctaHref: '/services',
    primaryImageUrl: '',
    secondaryImageUrl: '',
    layoutStyle: 'hex-split',
    isActive: true,
  },
  {
    id: 'slide_hero_products',
    order: 3,
    kicker: 'CANVA PRO · AI PRO · IN-HOUSE UTILITIES',
    headline: 'Premium Digital Products & Smart Tools Hub',
    description:
      'Order verified Canva Pro, AI Pro workspaces, licensed software, and smart in-house tools with KLORIX Wallet or direct bKash/Nagad payment.',
    ctaLabel: 'Browse Products',
    ctaHref: '/products',
    primaryImageUrl: '',
    secondaryImageUrl: '',
    layoutStyle: 'full-feature',
    isActive: true,
  },
];

export const DEFAULT_HERO_SLIDE = DEFAULT_HERO_SLIDES[0];

export const DEFAULT_TOOLS_BANNER = {
  id: 'slide_tools_banner',
  order: 99,
  kicker: 'KLORIX TOOLS ECOSYSTEM',
  headline: 'Premium External Platforms & Smart In-House Utilities',
  description:
    'Launch our standalone external partner tools or unlock KLORIX in-house utilities directly using your account wallet balance.',
  ctaLabel: 'Recharge Wallet',
  ctaHref: '/dashboard',
  primaryImageUrl: '',
  secondaryImageUrl: '',
  layoutStyle: 'full-feature',
  isActive: true,
};

// Strictly separated: Services | Tools (External Top + In-House Below) | Digital Products (Rich storefront w/ pagination)
export const DEFAULT_CATALOG = [
  // === AGENCY SERVICES (5 Clear Categories) ===
  // 1. Digital Marketing
  {
    id: 'svc_digital_marketing',
    order: 1,
    itemType: 'service',
    title: 'Facebook & Meta Ads Campaign Setup',
    category: 'Digital Marketing',
    description:
      'High-converting Facebook & Instagram ad campaigns, audience targeting, pixel/CAPI setup, and live optimization. Minimum ad spend ৳1,000 + ৳40 per ad commission.',
    deliverables: ['Min ৳1,000 Ad Spend', '৳40 Per Ad Commission', 'Pixel & Targeting', 'Live Report'],
    price: 1000,
    billingUnit: 'min ৳1,000 + ৳40/ad',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_google_ads',
    order: 2,
    itemType: 'service',
    title: 'Google Ads (Search & YouTube) Campaign',
    category: 'Digital Marketing',
    description:
      'Targeted Google Search, Display, and YouTube video ad setup with keyword bidding, conversion tracking, and ROI optimization. Minimum ad spend ৳1,000 + ৳40 per ad commission.',
    deliverables: ['Min ৳1,000 Ad Spend', '৳40 Per Ad Commission', 'Keyword & Audience', 'Conversion Tracking'],
    price: 1000,
    billingUnit: 'min ৳1,000 + ৳40/ad',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_seo_audit',
    order: 3,
    itemType: 'service',
    title: 'Technical SEO & Google Ranking Sprint',
    category: 'Digital Marketing',
    description:
      'Complete website speed tuning, Search Console indexing fixes, schema markup, keyword architecture, and local Bangladesh & global SEO.',
    deliverables: ['Speed Optimization', 'Schema Markup', 'Keyword Map', 'GSC Fixes'],
    price: 3000,
    billingUnit: 'per site',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_social_retainer',
    order: 4,
    itemType: 'service',
    title: 'Monthly Social Media & Content Management',
    category: 'Digital Marketing',
    description:
      'End-to-end monthly creative calendar with branded static posts, short-form reels, copywriting, and page engagement optimization.',
    deliverables: ['16 Branded Posts', '6 Edited Reels', 'Ad Monitoring', 'Monthly Report'],
    price: 8500,
    billingUnit: 'per month',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
    featured: false,
    isActive: true,
  },

  // 2. Graphic Design
  {
    id: 'svc_graphic_design',
    order: 5,
    itemType: 'service',
    title: 'Logo Design & Brand Identity Kit',
    category: 'Graphic Design',
    description:
      'Custom vector brand logo, color palette, typography guidelines, business card, and social profile identity kit ready for print and digital use.',
    deliverables: ['Custom Vector Logo', 'Brand Palette & Fonts', 'PNG / SVG / AI Files', 'Revisions Included'],
    price: 1500,
    billingUnit: 'per brand kit',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_thumbnail_social',
    order: 6,
    itemType: 'service',
    title: 'YouTube Thumbnail & Social Post Pack',
    category: 'Graphic Design',
    description:
      'High-CTR YouTube thumbnails, Facebook/Instagram carousel posts, and ad creatives engineered to stop scrolling and boost clicks.',
    deliverables: ['High-CTR Concepts', 'FB / IG / YT Sizes', 'HD Ready Export', 'Fast Delivery'],
    price: 350,
    billingUnit: 'per design',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_banner_poster',
    order: 7,
    itemType: 'service',
    title: 'Banner, Poster & Flyer Design',
    category: 'Graphic Design',
    description:
      'Event posters, promotional web banners, business flyers, brochures, and campaign graphics delivered in crisp print and social resolutions.',
    deliverables: ['Print CMYK & Web RGB', 'Custom Layout', 'Fast Turnaround', 'Source File Option'],
    price: 600,
    billingUnit: 'per design',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_mockup_packaging',
    order: 8,
    itemType: 'service',
    title: 'Product Mockup & Packaging Design',
    category: 'Graphic Design',
    description:
      'Photorealistic 3D product mockups, box/label packaging layouts, apparel previews, and e-commerce listing visuals that drive sales.',
    deliverables: ['Realistic 3D Mockup', 'Box & Label Layout', 'Print-Ready Die-line', 'High-Res Renders'],
    price: 1200,
    billingUnit: 'per product',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_billboard_print',
    order: 9,
    itemType: 'service',
    title: 'Billboard, Hoarding & Print Signage',
    category: 'Graphic Design',
    description:
      'Large-format outdoor billboards, shop signboards, festoons, X-banners, and backdrop designs formatted cleanly for commercial printing.',
    deliverables: ['Large-Format Scaling', 'Print-Ready PDF/TIFF', 'Bold Readable Layout', 'Proof Preview'],
    price: 2500,
    billingUnit: 'per signage',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
    featured: false,
    isActive: true,
  },

  // 3. Video Editing
  {
    id: 'svc_video_reels',
    order: 10,
    itemType: 'service',
    title: 'Reels, Shorts & TikTok Editing',
    category: 'Video Editing',
    description:
      'Punchy vertical 9:16 edits with hook pacing, dynamic Bangla/English captions, sound effects, transitions, and color grading for maximum retention.',
    deliverables: ['9:16 HD 1080×1920', 'Dynamic Captions', 'SFX & Transitions', 'Hook Pacing'],
    price: 600,
    billingUnit: 'per reel',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_video_editing',
    order: 11,
    itemType: 'service',
    title: 'Standard YouTube & Promo Video Editing',
    category: 'Video Editing',
    description:
      'Clean storytelling edits for YouTube videos, product promos, tutorials, and brand explainers with B-roll, titles, music sync, and color grading.',
    deliverables: ['Full HD / 4K Export', 'B-Roll & Titles', 'Audio Cleanup', 'Color Grading'],
    price: 1800,
    billingUnit: 'per video',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_video_vlog_doc',
    order: 12,
    itemType: 'service',
    title: 'Vlog, Documentary & Podcast Editing',
    category: 'Video Editing',
    description:
      'Long-form narrative editing for travel vlogs, documentaries, interviews, and multi-cam podcasts with pacing polish and cinematic sound design.',
    deliverables: ['Long-Form Pacing', 'Multi-Cam Sync', 'Subtitles & Chapters', 'Sound Mixing'],
    price: 3500,
    billingUnit: 'per episode',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_video_motion_ads',
    order: 13,
    itemType: 'service',
    title: 'Motion Graphics & Ad Commercial Video',
    category: 'Video Editing',
    description:
      'High-impact animated promo ads, kinetic typography, logo intros, product launch commercials, and Facebook/YouTube video ad creatives.',
    deliverables: ['Custom Motion Graphics', 'Kinetic Typography', 'Ad-Ready Formats', 'Licensed SFX'],
    price: 3000,
    billingUnit: 'per commercial',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
    featured: false,
    isActive: true,
  },

  // 4. Web & Management Systems
  {
    id: 'svc_web_static',
    order: 14,
    itemType: 'service',
    title: 'Static Portfolio & Business Website',
    category: 'Web & Management Systems',
    description:
      'Fast, mobile-responsive portfolio, personal brand, or company landing website with SEO fundamentals, WhatsApp integration, and custom domain setup.',
    deliverables: ['Responsive UI', 'SEO Ready', 'Contact & WhatsApp', 'Fast Hosting Setup'],
    price: 6000,
    billingUnit: 'per website',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_web_programming',
    order: 15,
    itemType: 'service',
    title: 'Dynamic Full-Stack Website & Admin Panel',
    category: 'Web & Management Systems',
    description:
      'Database-driven web applications with user authentication, live Admin Dashboard, CMS content editing, analytics, and custom API integrations.',
    deliverables: ['Database & Auth', 'Admin Control Panel', 'CMS & Live Updates', 'API Integration'],
    price: 15000,
    billingUnit: 'per project',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_web_ecommerce',
    order: 16,
    itemType: 'service',
    title: 'E-Commerce Online Store Development',
    category: 'Web & Management Systems',
    description:
      'Complete online store with product variations, cart, bKash/Nagad/COD checkout, order tracking, coupon engine, and inventory admin dashboard.',
    deliverables: ['Product & Cart System', 'bKash/Nagad/COD', 'Order & Stock Admin', 'Mobile Optimized'],
    price: 18000,
    billingUnit: 'per store',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_mgmt_school',
    order: 17,
    itemType: 'service',
    title: 'School Management System',
    category: 'Web & Management Systems',
    description:
      'Complete school ERP covering student admission, attendance, exam marksheets, fees collection, teacher portal, routine, and SMS/PDF notices.',
    deliverables: ['Admissions & Attendance', 'Results & Marksheet', 'Fee Collection', 'Teacher & Parent Portal'],
    price: 25000,
    billingUnit: 'per institution',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_mgmt_college',
    order: 18,
    itemType: 'service',
    title: 'College Management System',
    category: 'Web & Management Systems',
    description:
      'Multi-department college portal with HSC/Degree batch records, online admission forms, accounts ledger, library, notices, and exam controllers.',
    deliverables: ['Department & Batch ERP', 'Online Admissions', 'Accounts & Fees', 'Notices & Library'],
    price: 30000,
    billingUnit: 'per institution',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_mgmt_university',
    order: 19,
    itemType: 'service',
    title: 'University Management System',
    category: 'Web & Management Systems',
    description:
      'Scalable university-grade platform with faculty/student portals, credit registration, GPA/CGPA transcripts, thesis archives, and admin analytics.',
    deliverables: ['Course Registration', 'CGPA & Transcripts', 'Faculty & Student Portal', 'Role-Based Security'],
    price: 45000,
    billingUnit: 'per institution',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_mgmt_custom',
    order: 20,
    itemType: 'service',
    title: 'Custom Business, Hospital & Inventory System',
    category: 'Web & Management Systems',
    description:
      'Tailored ERP software for clinics, hospitals, pharmacies, POS retail shops, HR/payroll, or warehouse inventory built to your exact workflow.',
    deliverables: ['POS / Inventory / HR', 'Invoice & Reports', 'Multi-User Roles', 'Cloud Backup'],
    price: 28000,
    billingUnit: 'per system',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
    featured: false,
    isActive: true,
  },

  // 5. Mobile & Desktop Apps
  {
    id: 'svc_app_mobile',
    order: 21,
    itemType: 'service',
    title: 'Android & iOS Mobile App Development',
    category: 'Mobile & Desktop Apps',
    description:
      'Cross-platform mobile apps for Android and iOS featuring clean UI, push notifications, cloud sync, payment gateway, and Play Store release support.',
    deliverables: ['Android & iOS Ready', 'Cloud Sync & Auth', 'Push Notifications', 'Store Deployment'],
    price: 35000,
    billingUnit: 'per app',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_apps_1798638386036.jpg',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_app_desktop',
    order: 22,
    itemType: 'service',
    title: 'Windows / Desktop PC Application Development',
    category: 'Mobile & Desktop Apps',
    description:
      'Custom Windows desktop software for billing, POS counters, automation utilities, offline databases, and enterprise office productivity.',
    deliverables: ['Windows Installer (.EXE)', 'Offline + Cloud Sync', 'Printing & Reports', 'Custom Workflow'],
    price: 25000,
    billingUnit: 'per software',
    actionUrl: '',
    imageUrl: '/src/assets/images/klorix_svc_apps_1798638386036.jpg',
    featured: false,
    isActive: true,
  },

  // === TOOLS: EXTERNAL PREMIUM PLATFORMS (Direct Redirect to Standalone KLORIX Platforms) ===
  {
    id: 'tool_ext_klorix_panel',
    order: 30,
    itemType: 'tool',
    title: 'KLORIX Panel - SMM Panel',
    category: 'External Premium',
    description:
      'Dedicated external SMM Panel platform where you can order social media marketing services, including followers, views, likes, and engagement packages across Facebook, YouTube, Instagram, and TikTok.',
    deliverables: ['SMM Service Orders', 'Multi-Platform Growth', 'Live Order Tracking', 'External Portal'],
    price: 0,
    billingUnit: 'External Premium Tool',
    actionUrl: 'https://panel.klorixtech.com/',
    imageUrl: '/media/klorix-panel.png',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_ext_klorix_stock',
    order: 31,
    itemType: 'tool',
    title: 'KLORIX Stock - Adobe Stock Prep',
    category: 'External Premium',
    description:
      'Dedicated external creative preparation studio built for Adobe Stock contributors to prepare, optimize, and get images and videos ready for Adobe Stock submission.',
    deliverables: ['Adobe Stock Ready', 'Image & Video Prep', 'Metadata & Workflow', 'External Portal'],
    price: 0,
    billingUnit: 'External Premium Tool',
    actionUrl: 'https://stock.klorixtech.com/',
    imageUrl: '/media/klorix-stock.png',
    featured: true,
    isActive: true,
  },

  // === TOOLS: IN-HOUSE KLORIX TOOLS (100% Free Account-Gated Utilities) ===
  {
    id: 'tool_inhouse_keyword_research',
    order: 32,
    itemType: 'tool',
    title: 'Keyword Research Tool',
    category: 'In-House Tool',
    description:
      'Discover real present-time keywords live from Google Web, YouTube, Shopping & News with 12-month Wikimedia trend data, Search Intent, Difficulty (KD), CPC estimates, Topic Clusters, and 1-click CSV export. 100% Free with zero API keys.',
    deliverables: ['Live Multi-Engine Data', '12-Month Trend & LSI', 'KD, CPC & Quick Wins', 'Deep A–Z & CSV Export'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:keyword-research',
    imageUrl: '/media/keyword-research.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_cv_maker',
    order: 33,
    itemType: 'tool',
    title: 'CV & Resume Maker',
    category: 'In-House Tool',
    description:
      'Full-screen A4 CV & Resume Studio with 12 modern & ATS templates, complete A-to-Z live customization, photo upload, Gemini AI Auto-Fill (3 free uses per Gmail), and instant PNG & PDF export. 100% Free for KLORIX account holders.',
    deliverables: ['12 Pro & ATS Templates', 'AI Auto-Fill (3 Free)', 'Full-Screen A4 Preview', 'Instant PNG & PDF'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:cv',
    imageUrl: '/media/cv-maker.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_reels_maker',
    order: 34,
    itemType: 'tool',
    title: 'Reels Maker Studio',
    category: 'In-House Tool',
    description:
      'Full-screen 1-screen Animated Reels Studio to generate viral Bangla Story or Comparison voiceover scripts with Free Gemini AI, upload your voiceover audio, auto-sync animated characters & word-highlighted captions, and export crisp 1080×1920 MP4 Reels completely Free.',
    deliverables: ['Free Gemini AI Scripts', 'Story & Comparison Modes', 'Voice-to-Animated Reels', '1080×1920 MP4 Export'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:reels-maker',
    imageUrl: '/media/reels-maker.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_qr_studio',
    order: 35,
    itemType: 'tool',
    title: 'QR Code Studio',
    category: 'In-House Tool',
    description:
      'Clean & Dynamic 100% Free QR Code Studio: start with a crisp classic QR code with your name/brand label, or switch to modern gradients, shapes, and center logos. Save QR codes to KLORIX to update destinations anytime.',
    deliverables: ['Classic & Name Card QR', 'Pro Themes & Shapes', 'Dynamic Site Redirect', 'HD PNG & SVG Export'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:qr',
    imageUrl: '/media/qr-studio.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_pdf_studio',
    order: 36,
    itemType: 'tool',
    title: 'PDFix - PDF Editor & Converter Studio',
    category: 'In-House Tool',
    description:
      'All-in-one private browser PDF editor & converter: visually edit PDFs with text, whiteout & images, turn multiple images into crisp serial PDFs, extract PDF pages to PNG/JPG/WEBP/ZIP, merge, split, rotate, compress, lock/unlock, add watermarks & page numbers, convert Bangla/English text to PDF, and extract text & metadata.',
    deliverables: ['Visual PDF Editor (No API)', 'Images ↔ PDF & ZIP', 'Merge, Split & Rotate', 'Compress, Lock & Text'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:pdf-studio',
    imageUrl: '/src/assets/images/klorix_pdfix_banner_1798637355108.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_video_editor',
    order: 37,
    itemType: 'tool',
    title: 'Cutix - AI Video Editor Studio',
    category: 'In-House Tool',
    description:
      '100% Free AI Video Editor Studio: upload videos, images & audio, speak your editing instructions via live mic, generate Gemini AI scripts & voiceover (BYOK), auto-sync word-highlighted captions, fetch free online visuals, pick 9:16/16:9/1:1/4:5 shape, and export crisp edited video right in your browser.',
    deliverables: ['Voice Dictation Brief', 'AI Script & Voiceover', 'Word-Highlight Captions', '9:16 / 16:9 / 1:1 Export'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:video-editor',
    imageUrl: '/src/assets/images/klorix_cutix_banner_1798640822550.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_captionix',
    order: 38,
    itemType: 'tool',
    title: 'SubFlow - Auto Caption & Subtitle Generator',
    category: 'In-House Tool',
    description:
      'Free AI auto caption & subtitle generator for Reels, Shorts & YouTube: upload any video or audio (Bangla, English & 14+ languages), sync word-level timestamps, pick from 12 viral subtitle styles (Active Pop, Neon Pill, One Word, Typewriter, Karaoke Fill), drag captions anywhere on video, edit inline, and export burn-in video or .SRT / .VTT files.',
    deliverables: ['12 Viral Caption Styles', 'Drag Anywhere on Video', 'One-Word & Typewriter', 'Audio-Preserved Export + SRT'],
    price: 0,
    billingUnit: 'Free · Account Required',
    actionUrl: 'builtin:captionix',
    imageUrl: '/src/assets/images/klorix_captionix_banner_v2_1798654967435.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_leadix',
    order: 39,
    itemType: 'tool',
    title: 'LeadPilot - Local Business Lead Generator',
    category: 'In-House Tool',
    description:
      'Free-engine local business lead generator & B2B prospect finder: pick any Bangladesh district, upazila, union or worldwide address, or speak your target audience via live mic to discover real businesses with phone, WhatsApp, email, website, Facebook, Instagram, LinkedIn, YouTube, 1-click Google/FB lookup, inline edit and Excel CSV export.',
    deliverables: ['Any Area / Upazila + Voice Brief', 'Auto Website Contact Scanner', 'No-Website Hot Lead Filter', 'Excel CSV & Saved Lists'],
    price: 100,
    billingUnit: 'Per Day (24h Pass)',
    actionUrl: 'builtin:leadix',
    imageUrl: '/src/assets/images/klorix_leadix_banner_1798655738756.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_agentix',
    order: 40,
    itemType: 'tool',
    title: 'BuildPilot - AI Website & Code Builder Agent',
    category: 'In-House Tool',
    description:
      'Multi-model AI website & code builder agent: connect 3-4+ Gemini or OpenAI-compatible API keys with round-robin failover, upload and edit project files with live sandboxed preview, dictate tasks via live voice mic, connect Firebase config, run multi-pass auto-refine loops with version rollback, and export HTML or GitHub Actions worker YAML. Free for Admin & Official KLORIX Members.',
    deliverables: ['Multi-API Key Pool (3-4+ Keys)', 'File Tree + Live Preview', 'Auto-Refine Passes & Rollback', 'Firebase Config & Voice Brief'],
    price: 500,
    billingUnit: 'Per Month (30d Pass)',
    actionUrl: 'builtin:agentix',
    imageUrl: '/src/assets/images/klorix_agentix_banner_1798659108224.jpg',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_keyrush',
    order: 41,
    itemType: 'tool',
    title: 'KeyRush - Typing Speed Game & Live Ranking',
    category: 'In-House Tool',
    description:
      'Interactive typing speed game & practice arena: pop falling letters and words in Key Rain mode, train reaction speed in Reflex Hit, or take timed English & Bangla Speed Tests with live WPM, CPS (characters/sec), Accuracy %, visual keyboard guide, weak-key tracker, tier rank badges (Rookie to Legend) and Top-20 ranking leaderboard.',
    deliverables: ['Falling-Word Arcade Game', 'Reflex Hit & Speed Test', 'English & Bangla Support', 'WPM, CPS & Top-20 Ranking'],
    price: 0,
    billingUnit: 'Free Forever',
    actionUrl: 'builtin:keyrush',
    imageUrl: '',
    toolHtmlCode: '',
    featured: true,
    isActive: true,
  },

  // === DIGITAL PRODUCTS STORE (Complete KLORIX Digital Catalog + Free Templates) ===
  {
    id: 'prod_blogger_portfolio_theme_free',
    order: 29,
    itemType: 'digital-product',
    title: 'Dark Tech Portfolio - Blogger Template',
    category: 'Blogger Template',
    description:
      'Modern Dark & Light mode Blogger XML portfolio theme for developers, AI engineers, designers & freelancers. Includes hero portrait showcase, typing headline, animated skill bars, filterable projects, career timeline, online presence links, blog & contact form. 100% Free with instant 1-click download.',
    deliverables: ['Blogger XML Theme', 'Dark & Light Mode', 'Mobile Responsive', 'Easy Layout Editor'],
    price: 0,
    billingUnit: 'Free Template',
    actionUrl: 'https://drive.usercontent.google.com/download?id=1uoVDOhyzFXHxX4jzOCc37KO7rO_JVFC8&export=download&confirm=t',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_muse_ai_1m',
    order: 30,
    itemType: 'digital-product',
    title: 'Muse AI Account with 1M token',
    category: 'AI Pro',
    description: 'Verified Muse AI account pre-loaded with 1M tokens for creative generation, research, and fast AI workflows with instant delivery.',
    deliverables: ['1M AI Tokens', 'Instant Delivery', 'Lifetime Access', 'KLORIX Support'],
    price: 499,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_figma_edu_2y',
    order: 31,
    itemType: 'digital-product',
    title: 'Figma Pro Edu 2yrs',
    category: 'Design & Creative',
    description: 'Official 2-year Figma Professional Education access with unlimited design files, FigJam boards, team libraries, and dev mode.',
    deliverables: ['24-Month Validity', 'Unlimited Files', 'Dev Mode & FigJam', 'Instant Delivery'],
    price: 499,
    billingUnit: '24-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_gemini_pro_3m',
    order: 32,
    itemType: 'digital-product',
    title: 'Gemini Pro 3M CDK',
    category: 'AI Pro',
    description: '3-month Gemini Pro activation CDK unlocking advanced reasoning, long-context document analysis, coding, and multimodal tools.',
    deliverables: ['3-Month Validity', 'Official CDK Key', 'Instant Delivery', 'Setup Guide'],
    price: 350,
    billingUnit: '3-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_adobe_cc_4m',
    order: 33,
    itemType: 'digital-product',
    title: 'Adobe Creative Cloud 4M (1MW)',
    category: 'Software & Licenses',
    description: 'Full Adobe Creative Cloud All Apps 4-month plan including Photoshop, Illustrator, Premiere Pro, After Effects, and Firefly AI.',
    deliverables: ['All 20+ Adobe Apps', '4-Month Validity', '1M Warranty', 'Instant Delivery'],
    price: 1600,
    billingUnit: '4-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_canva_pro_life',
    order: 34,
    itemType: 'digital-product',
    title: 'Canva Pro (2 Years / Lifetime)',
    category: 'Canva Pro',
    description: 'Verified Canva Pro invite on your own email with background remover, Magic Studio, Brand Kit, premium fonts, and commercial templates.',
    deliverables: ['Own Email Invite', 'Magic Studio', 'Brand Kits', 'Instant Delivery'],
    price: 99,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_capcut_pro_life',
    order: 35,
    itemType: 'digital-product',
    title: 'CapCut Pro Lifetime Software',
    category: 'Software & Licenses',
    description: 'Complete CapCut Pro desktop software suite with pro transitions, auto-captions, AI effects, and watermark-free 4K export.',
    deliverables: ['Lifetime Software', '4K Export', 'Auto Captions', 'Instant Delivery'],
    price: 650,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_capcut_pro_1m_fw',
    order: 36,
    itemType: 'digital-product',
    title: 'CapCut Pro 1M FW',
    category: 'Software & Licenses',
    description: '1-month CapCut Pro account with full warranty, cloud sync, premium templates, commercial audio, and AI video editing.',
    deliverables: ['1-Month Validity', 'Full Warranty', 'Desktop & Mobile', 'Instant Delivery'],
    price: 520,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_capcut_pro_1600crd',
    order: 37,
    itemType: 'digital-product',
    title: 'CapCut Pro 1600crd',
    category: 'Software & Licenses',
    description: 'CapCut Pro access loaded with 1600 AI credits for generative effects, voiceovers, smart cutouts, and pro export.',
    deliverables: ['1600 AI Credits', 'Pro Video Suite', 'Instant Delivery'],
    price: 399,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_capcut_pro_7d_500crd',
    order: 38,
    itemType: 'digital-product',
    title: 'CapCut Pro 7D 500crd FW',
    category: 'Software & Licenses',
    description: '7-day CapCut Pro plan with 500 AI credits and full warranty—ideal for rapid campaign editing and short-form video sprints.',
    deliverables: ['7-Day Validity', '500 AI Credits', 'Full Warranty', 'Instant Delivery'],
    price: 199,
    billingUnit: '7-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_claude_api_500',
    order: 39,
    itemType: 'digital-product',
    title: '500$ Api Claude 30 days',
    category: 'AI Pro',
    description: 'High-volume $500 Claude API credit allocation valid for 30 days—built for developers, coding agents, and production automation.',
    deliverables: ['$500 API Quota', '30-Day Validity', 'Instant Key Delivery', 'Tech Support'],
    price: 3500,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_claude_api_100',
    order: 40,
    itemType: 'digital-product',
    title: '100$ Api Claude 30 days',
    category: 'AI Pro',
    description: '$100 Claude API credit plan valid for 30 days for AI coding IDEs, writing workflows, and custom agent integration.',
    deliverables: ['$100 API Quota', '30-Day Validity', 'Instant Delivery'],
    price: 2000,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_claude_api_500m_6d',
    order: 41,
    itemType: 'digital-product',
    title: 'Api Claude 500M Tokens (6 Days)',
    category: 'AI Pro',
    description: 'Massive 500M token Claude API access valid for 6 days—perfect for intensive codebases, research pipelines, and heavy workloads.',
    deliverables: ['500M Tokens', '6-Day Validity', 'Fast Endpoint', 'Instant Delivery'],
    price: 1399,
    billingUnit: '6-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_claude_api_100m_3d',
    order: 42,
    itemType: 'digital-product',
    title: 'Api Claude 100M Tokens (3 Days)',
    category: 'AI Pro',
    description: '100M token Claude API pack valid for 3 days for rapid app development, debugging, and content generation.',
    deliverables: ['100M Tokens', '3-Day Validity', 'Instant Delivery'],
    price: 999,
    billingUnit: '3-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_claude_api_50m_2d',
    order: 43,
    itemType: 'digital-product',
    title: 'Api Claude 50M Tokens (2 Days)',
    category: 'AI Pro',
    description: '50M token Claude API pass valid for 2 days with fast response latency and clean API key delivery.',
    deliverables: ['50M Tokens', '2-Day Validity', 'Instant Delivery'],
    price: 599,
    billingUnit: '2-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_claude_api_10m_1d',
    order: 44,
    itemType: 'digital-product',
    title: 'Api Claude 10M Tokens (1 Day)',
    category: 'AI Pro',
    description: '10M token Claude API day pass for quick coding sprints, prompt testing, and prototyping.',
    deliverables: ['10M Tokens', '1-Day Validity', 'Instant Delivery'],
    price: 199,
    billingUnit: '1-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_plus_1m_nw',
    order: 45,
    itemType: 'digital-product',
    title: 'ChatGPT Plus 1M NW',
    category: 'AI Pro',
    description: '1-month ChatGPT Plus subscription with flagship reasoning models, image generation, file analysis, and custom GPTs.',
    deliverables: ['1-Month Validity', 'Plus Models & Tools', 'Instant Delivery'],
    price: 850,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_plus_1m_fw',
    order: 46,
    itemType: 'digital-product',
    title: 'ChatGPT Plus 1M FW',
    category: 'AI Pro',
    description: '1-month ChatGPT Plus with Full Replacement Warranty—uninterrupted access to GPT-4o, reasoning, coding, and voice mode.',
    deliverables: ['1-Month Validity', 'Full Warranty', 'Priority Support', 'Instant Delivery'],
    price: 1550,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_codex_100m_3d',
    order: 47,
    itemType: 'digital-product',
    title: 'ChatGPT Codex 100M T 3DAY',
    category: 'AI Pro',
    description: '100M token ChatGPT Codex developer pass valid for 3 days—engineered for AI-assisted software engineering and refactoring.',
    deliverables: ['100M Codex Tokens', '3-Day Validity', 'Instant Delivery'],
    price: 999,
    billingUnit: '3-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_codex_50m_2d',
    order: 48,
    itemType: 'digital-product',
    title: 'ChatGPT Codex 50M T 2DAY',
    category: 'AI Pro',
    description: '50M token ChatGPT Codex coding pack valid for 2 days with rapid token throughput.',
    deliverables: ['50M Codex Tokens', '2-Day Validity', 'Instant Delivery'],
    price: 499,
    billingUnit: '2-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_codex_10m_1d',
    order: 49,
    itemType: 'digital-product',
    title: 'ChatGPT Codex 10M T 1DAY',
    category: 'AI Pro',
    description: '10M token ChatGPT Codex 1-day sprint pass for fast debugging, script generation, and API tests.',
    deliverables: ['10M Codex Tokens', '1-Day Validity', 'Instant Delivery'],
    price: 199,
    billingUnit: '1-day validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_muse_ai_31b',
    order: 50,
    itemType: 'digital-product',
    title: 'Muse AI 31B Token',
    category: 'AI Pro',
    description: 'High-capacity Muse AI 31B token access designed for power users, agencies, and continuous AI production.',
    deliverables: ['31B Token Tier', 'Lifetime Access', 'Instant Delivery'],
    price: 399,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_elevenlabs_131k',
    order: 51,
    itemType: 'digital-product',
    title: 'ElevenLabs API 131K',
    category: 'AI Pro',
    description: 'ElevenLabs API key with 131K character quota for studio-quality realistic AI voiceovers, dubbing, and YouTube narration.',
    deliverables: ['131K Voice Credits', 'Studio Voices', 'Instant Delivery'],
    price: 399,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_hma_vpn_30d',
    order: 52,
    itemType: 'digital-product',
    title: 'HMA VPN 30D',
    category: 'VPN & Accounts',
    description: '30-day HMA Pro VPN account with global IP locations, fast streaming speed, and encrypted browsing across devices.',
    deliverables: ['30-Day Validity', '190+ Countries', 'Multi-Device', 'Instant Delivery'],
    price: 199,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_nordvpn_3m',
    order: 53,
    itemType: 'digital-product',
    title: 'NordVPN 3M',
    category: 'VPN & Accounts',
    description: '3-month NordVPN Premium account with ultra-fast NordLynx servers, Threat Protection, and private global routing.',
    deliverables: ['3-Month Validity', 'NordLynx Speed', 'Instant Delivery'],
    price: 650,
    billingUnit: '3-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_notion_biz_12m',
    order: 54,
    itemType: 'digital-product',
    title: 'Notion Business 12M',
    category: 'Software & Licenses',
    description: '12-month Notion Business workspace with unlimited team blocks, private teamspaces, advanced analytics, and PDF exports.',
    deliverables: ['12-Month Validity', 'Business Features', 'Instant Delivery'],
    price: 399,
    billingUnit: '12-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_notion_biz_3m',
    order: 55,
    itemType: 'digital-product',
    title: 'Notion Business 3M',
    category: 'Software & Licenses',
    description: '3-month Notion Business plan for agile project management, client portals, and team wikis.',
    deliverables: ['3-Month Validity', 'Team Workspaces', 'Instant Delivery'],
    price: 199,
    billingUnit: '3-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_canva_pro_2y',
    order: 56,
    itemType: 'digital-product',
    title: 'Canva Pro 2 Year',
    category: 'Canva Pro',
    description: '24-month verified Canva Pro subscription on your personal email with replacement guarantee and full Magic Studio access.',
    deliverables: ['24-Month Validity', 'Own Email Invite', 'Warranty Included', 'Instant Delivery'],
    price: 199,
    billingUnit: '24-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_canva_pro_admin_500',
    order: 57,
    itemType: 'digital-product',
    title: 'Canva Pro Admin (500 Seats)',
    category: 'Canva Pro',
    description: 'Full Canva Pro Admin panel with up to 500 team seats—ideal for agencies, teachers, and digital resellers.',
    deliverables: ['500 Team Seats', 'Full Admin Control', 'Lifetime Access', 'Instant Delivery'],
    price: 999,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_multi_activation',
    order: 58,
    itemType: 'digital-product',
    title: 'Multi Activation Toolkit',
    category: 'Software & Licenses',
    description: 'All-in-one IT software and utility activation toolkit with clean step-by-step setup guide and lifetime access.',
    deliverables: ['Multi-Utility Suite', 'Setup Guide', 'Lifetime Access', 'Instant Delivery'],
    price: 650,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_landing_page_bundle',
    order: 59,
    itemType: 'digital-product',
    title: 'Landing Page Bundle',
    category: 'Web & Design Bundles',
    description: 'High-converting collection of responsive landing page templates ready for agencies, e-commerce funnels, and SaaS launches.',
    deliverables: ['Responsive Templates', 'Clean Source Code', 'Commercial Use', 'Instant Delivery'],
    price: 499,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_easy_download_mgr',
    order: 60,
    itemType: 'digital-product',
    title: 'Easy Download Manager Pro',
    category: 'Software & Licenses',
    description: 'High-speed multi-threaded desktop download accelerator with browser integration and lifetime license.',
    deliverables: ['Lifetime License', 'Browser Extension', 'High-Speed Engine', 'Instant Delivery'],
    price: 350,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_iobit_uninstaller_life',
    order: 61,
    itemType: 'digital-product',
    title: 'IObit Uninstaller Pro – Lifetime',
    category: 'Software & Licenses',
    description: 'Deep Windows software uninstaller that removes stubborn apps, leftover registry entries, and bundleware completely.',
    deliverables: ['Lifetime License', 'Deep Residual Clean', 'Instant Delivery'],
    price: 450,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_filmora_15_life',
    order: 62,
    itemType: 'digital-product',
    title: 'Filmora 15 – Lifetime',
    category: 'Software & Licenses',
    description: 'Wondershare Filmora 15 lifetime video editing software packed with AI copilot editing, effects, LUTs, and smooth 4K rendering.',
    deliverables: ['Lifetime Activation', 'AI Editing Suite', 'No Watermark', 'Instant Delivery'],
    price: 450,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_auto_eject_charging_sep',
    order: 63,
    itemType: 'digital-product',
    title: 'Auto Eject Type Charging Separator',
    category: 'Gadgets & Accessories',
    description: 'Smart auto-eject charging separator accessory that protects device battery health by cutting power automatically. Delivered via courier.',
    deliverables: ['Smart Auto-Eject', 'Battery Protection', 'Courier Delivery'],
    price: 1200,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_autodesk_all_premium',
    order: 64,
    itemType: 'digital-product',
    title: 'All Premium Autodesk Software',
    category: 'Software & Licenses',
    description: 'Complete Autodesk engineering & 3D software pack including AutoCAD, Revit, 3ds Max, Maya, and Civil 3D with guided install.',
    deliverables: ['Full Autodesk Suite', 'Install Support', 'Lifetime Access', 'Instant Delivery'],
    price: 550,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_business_self_dev_ebook',
    order: 65,
    itemType: 'digital-product',
    title: 'Business & Self Development Ebook',
    category: 'Courses & Learning',
    description: 'Curated library of bestselling business strategy, entrepreneurship, productivity, and mindset ebooks in clean PDF/EPUB formats.',
    deliverables: ['Curated Ebook Pack', 'Mobile & PC Ready', 'Lifetime Access', 'Instant Delivery'],
    price: 100,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_editable_lecture_sheet_2026',
    order: 66,
    itemType: 'digital-product',
    title: 'Editable Lecture Sheet – New Curriculum 2026 (Class 1 to HSC)',
    category: 'Courses & Learning',
    description: 'Fully editable MS Word & PDF lecture sheets covering Class 1 to HSC aligned with the New Curriculum 2026 for teachers and coaching centers.',
    deliverables: ['Class 1 to HSC', 'Editable Word/PDF', 'New Curriculum 2026', 'Instant Delivery'],
    price: 350,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_remote_windows_setup',
    order: 67,
    itemType: 'digital-product',
    title: 'Remote Windows Setup',
    category: 'Software & Licenses',
    description: 'Complete remote Windows installation, driver optimization, essential software setup, and speed tuning by KLORIX technicians.',
    deliverables: ['Remote Setup', 'Driver & Speed Tune', 'Essential Apps', 'Live Support'],
    price: 1100,
    billingUnit: 'Instant delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_bootbox_usb',
    order: 68,
    itemType: 'digital-product',
    title: 'BootBox USB – Multi-OS Toolkit',
    category: 'Gadgets & Accessories',
    description: 'Plug-and-play Multi-OS BootBox USB drive pre-configured with Windows installers, recovery utilities, and diagnostic tools. Courier delivery.',
    deliverables: ['Multi-OS Boot Drive', 'Recovery Tools', 'Physical USB', 'Courier Delivery'],
    price: 2100,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_visa_processing_course',
    order: 69,
    itemType: 'digital-product',
    title: 'Visa Processing Course',
    category: 'Courses & Learning',
    description: 'Step-by-step practical training on tourist, student, and work visa documentation, embassy procedures, and agency operations.',
    deliverables: ['Full Video Modules', 'Document Checklists', 'Lifetime Access', 'Instant Delivery'],
    price: 199,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_photoshop_cc_life',
    order: 70,
    itemType: 'digital-product',
    title: 'Adobe Photoshop CC – Lifetime',
    category: 'Software & Licenses',
    description: 'Pre-activated Adobe Photoshop CC lifetime desktop package with neural filters, camera raw, and step-by-step install guide.',
    deliverables: ['Lifetime Software', 'Full Features', 'Install Guide', 'Instant Delivery'],
    price: 890,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_ms_office_2021',
    order: 71,
    itemType: 'digital-product',
    title: 'Microsoft Office 2021 Pro Plus',
    category: 'Software & Licenses',
    description: 'Genuine Microsoft Office 2021 Professional Plus license key including Word, Excel, PowerPoint, Outlook, and Access.',
    deliverables: ['Genuine Retail Key', 'Word/Excel/PPT', 'Lifetime License', 'Instant Delivery'],
    price: 750,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_win11_pro_key',
    order: 72,
    itemType: 'digital-product',
    title: 'Windows 11 Pro License Key',
    category: 'Software & Licenses',
    description: 'Official Windows 11 Pro digital retail activation key with online Microsoft activation and lifetime device binding.',
    deliverables: ['Retail Digital Key', 'Online Activation', 'Lifetime License', 'Instant Delivery'],
    price: 490,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_vpn_premium_1y',
    order: 73,
    itemType: 'digital-product',
    title: 'VPN Premium Account – 1 Year',
    category: 'VPN & Accounts',
    description: '12-month encrypted high-speed VPN account supporting Windows, Mac, Android, and iOS for safe remote work and streaming.',
    deliverables: ['12-Month Validity', 'Multi-Platform', 'Global Servers', 'Instant Delivery'],
    price: 350,
    billingUnit: '12-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_portfolio_web_pkg',
    order: 74,
    itemType: 'digital-product',
    title: 'Portfolio Website Package',
    category: 'Web & Design Bundles',
    description: 'Complete personal or agency portfolio website package with custom branding, responsive mobile UI, and live deployment.',
    deliverables: ['Custom Design', 'Responsive UI', 'Deployment Setup', 'Lifetime Access'],
    price: 2500,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_react_tailwind_uikit',
    order: 75,
    itemType: 'digital-product',
    title: 'React + Tailwind UI Kit',
    category: 'Web & Design Bundles',
    description: 'Production-ready React & Tailwind CSS component library with dashboards, auth flows, pricing grids, and landing blocks.',
    deliverables: ['100+ UI Components', 'Dark & Light Ready', 'Clean Source Code', 'Instant Delivery'],
    price: 690,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_wp_theme_bundle',
    order: 76,
    itemType: 'digital-product',
    title: 'WordPress Theme Bundle',
    category: 'Web & Design Bundles',
    description: 'Mega collection of premium agency, e-commerce, news, and Elementor WordPress themes for unlimited client websites.',
    deliverables: ['50+ Premium Themes', 'Elementor Kits', 'Lifetime Updates', 'Instant Delivery'],
    price: 550,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_ielts_full_course',
    order: 77,
    itemType: 'digital-product',
    title: 'IELTS Preparation Full Course',
    category: 'Courses & Learning',
    description: 'Comprehensive IELTS Academic & General training covering Listening, Reading, Writing, and Speaking with mock tests.',
    deliverables: ['All 4 Modules', 'Practice Mock Tests', 'Band 8+ Templates', 'Instant Delivery'],
    price: 990,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_python_masterclass',
    order: 78,
    itemType: 'digital-product',
    title: 'Python Programming Masterclass',
    category: 'Courses & Learning',
    description: 'Zero-to-pro Python programming course covering core syntax, automation scripts, data analysis, and real-world projects.',
    deliverables: ['HD Video Lessons', 'Source Projects', 'Lifetime Access', 'Instant Delivery'],
    price: 450,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_graphic_design_mega',
    order: 79,
    itemType: 'digital-product',
    title: 'Graphic Design Mega Bundle',
    category: 'Courses & Learning',
    description: 'Complete graphic design asset & training bundle with PSD/AI templates, fonts, mockups, social kits, and commercial resources.',
    deliverables: ['1000+ Design Files', 'Mockups & Fonts', 'Lifetime Access', 'Instant Delivery'],
    price: 790,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_bluetooth_earbuds_pro',
    order: 80,
    itemType: 'digital-product',
    title: 'Bluetooth Earbuds Pro',
    category: 'Gadgets & Accessories',
    description: 'High-clarity wireless Bluetooth Earbuds Pro with active noise reduction, deep bass, touch controls, and charging case. Courier delivery.',
    deliverables: ['Noise Reduction', 'Charging Case', 'Fast Bluetooth', 'Courier Delivery'],
    price: 1450,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_rgb_gaming_mouse',
    order: 81,
    itemType: 'digital-product',
    title: 'RGB Gaming Mouse',
    category: 'Gadgets & Accessories',
    description: 'Ergonomic precision RGB Gaming Mouse with adjustable DPI optical sensor, silent tactile switches, and braided cable. Courier delivery.',
    deliverables: ['Adjustable DPI', 'RGB Lighting', 'Ergonomic Grip', 'Courier Delivery'],
    price: 890,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_autocad_2025_life',
    order: 82,
    itemType: 'digital-product',
    title: 'AutoCAD 2025 – Lifetime',
    category: 'Software & Licenses',
    description: 'Autodesk AutoCAD 2025 lifetime desktop version for architectural drafting, 2D/3D CAD modeling, and civil engineering.',
    deliverables: ['AutoCAD 2025', 'Lifetime Activation', 'Install Guide', 'Instant Delivery'],
    price: 650,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_nordvpn_2y',
    order: 83,
    itemType: 'digital-product',
    title: 'NordVPN 2-Year Plan',
    category: 'VPN & Accounts',
    description: '24-month NordVPN Premium subscription with high-speed encrypted global servers and multi-device login support.',
    deliverables: ['24-Month Validity', 'Encrypted Tunnel', 'Multi-Device', 'Instant Delivery'],
    price: 590,
    billingUnit: '24-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_netflix_premium_1m',
    order: 84,
    itemType: 'digital-product',
    title: 'Netflix Premium – 1 Month',
    category: 'Streaming & Accounts',
    description: '1-month 4K Ultra HD Netflix Premium private profile with PIN lock, HDR playback, and seamless TV/Mobile/PC streaming.',
    deliverables: ['4K Ultra HD', 'PIN Locked Profile', '1-Month Validity', 'Instant Delivery'],
    price: 250,
    billingUnit: '1-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_canva_pro_1y',
    order: 85,
    itemType: 'digital-product',
    title: 'Canva Pro – 1 Year',
    category: 'Canva Pro',
    description: '12-month Canva Pro team invite directly to your personal email with Magic Studio AI, Brand Kit, and full warranty.',
    deliverables: ['12-Month Validity', 'Own Email Invite', 'Magic Studio', 'Instant Delivery'],
    price: 300,
    billingUnit: '12-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_ecommerce_web_dev',
    order: 86,
    itemType: 'digital-product',
    title: 'E-commerce Website Development',
    category: 'Web & Design Bundles',
    description: 'Complete e-commerce online store development with product catalog, shopping cart, bKash/Nagad payment, and admin dashboard.',
    deliverables: ['Full Storefront', 'Cart & Checkout', 'Admin Panel', 'Project Delivery'],
    price: 4500,
    billingUnit: 'Project delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_figma_ui_course',
    order: 87,
    itemType: 'digital-product',
    title: 'Figma UI Design Course',
    category: 'Courses & Learning',
    description: 'Hands-on UI/UX design course in Figma covering auto-layout, design systems, interactive prototyping, and client handoff.',
    deliverables: ['Full UI/UX Modules', 'Practice Files', 'Lifetime Access', 'Instant Delivery'],
    price: 390,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_digital_marketing_course',
    order: 88,
    itemType: 'digital-product',
    title: 'Digital Marketing Complete Course',
    category: 'Courses & Learning',
    description: 'End-to-end digital marketing masterclass covering Meta Ads, Google Ads, technical SEO, analytics, and freelance client acquisition.',
    deliverables: ['Meta & Google Ads', 'SEO Blueprint', 'Lifetime Access', 'Instant Delivery'],
    price: 590,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_kids_activity_book',
    order: 89,
    itemType: 'digital-product',
    title: 'Kids Learning Activity Book',
    category: 'Courses & Learning',
    description: 'Engaging printed early-learning activity workbook with puzzles, alphabet tracing, math games, and creative drawing. Courier delivery.',
    deliverables: ['Illustrated Pages', 'Creative Exercises', 'Courier Delivery'],
    price: 350,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_smart_watch_s9',
    order: 90,
    itemType: 'digital-product',
    title: 'Smart Watch Series 9',
    category: 'Gadgets & Accessories',
    description: 'Edge-to-edge AMOLED Smart Watch Series 9 with Bluetooth calling, fitness & heart-rate tracking, and magnetic charger. Courier delivery.',
    deliverables: ['AMOLED Display', 'Bluetooth Calling', 'Fitness Sensors', 'Courier Delivery'],
    price: 1750,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_usbc_hub_8in1',
    order: 91,
    itemType: 'digital-product',
    title: 'USB-C Hub 8-in-1',
    category: 'Gadgets & Accessories',
    description: 'Aluminum 8-in-1 USB-C multiport hub featuring 4K HDMI, 100W PD pass-through charging, USB 3.0, Ethernet, and SD/TF slots. Courier delivery.',
    deliverables: ['4K HDMI + 100W PD', 'USB 3.0 & Ethernet', 'Aluminum Body', 'Courier Delivery'],
    price: 1200,
    billingUnit: 'Courier delivery',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_norton_av_1y',
    order: 92,
    itemType: 'digital-product',
    title: 'Norton Antivirus – 1 Year',
    category: 'Software & Licenses',
    description: '12-month Norton 360 Antivirus genuine protection key guarding against malware, ransomware, phishing, and spyware.',
    deliverables: ['12-Month License', 'Real-Time Shield', 'Official Key', 'Instant Delivery'],
    price: 450,
    billingUnit: '12-month validity',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_tally_erp9_gst',
    order: 93,
    itemType: 'digital-product',
    title: 'Tally ERP9 with GST Course',
    category: 'Courses & Learning',
    description: 'Practical accounting & business finance training in Tally ERP9 with GST, voucher entry, inventory, payroll, and balance sheets.',
    deliverables: ['Complete Modules', 'Accounting Sheets', 'Lifetime Access', 'Instant Delivery'],
    price: 690,
    billingUnit: 'Lifetime access',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
];

export const DEFAULT_CERTIFICATES = [
  {
    id: 'cert_klx_2026_dm01',
    certificateCode: 'KLX-2026-DM01',
    studentName: 'Nusrat Jahan Mim',
    courseTitle: 'Digital Marketing, Meta Ads & Technical SEO Mastery',
    instructorName: 'Tahasin Ahammed',
    issueDate: '15 March 2026',
    grade: 'A+ Distinction',
    isActive: true,
  },
  {
    id: 'cert_klx_2026_gd02',
    certificateCode: 'KLX-2026-GD02',
    studentName: 'Tanvir Ahmed Chowdhury',
    courseTitle: 'Brand Identity & Commercial Graphic Design Bootcamp',
    instructorName: 'Tahasin Ahammed',
    issueDate: '28 March 2026',
    grade: 'A+ Excellence',
    isActive: true,
  },
  {
    id: 'cert_klx_2026_ve03',
    certificateCode: 'KLX-2026-VE03',
    studentName: 'Mehedi Hasan Rony',
    courseTitle: 'Commercial Video Editing & Motion Production',
    instructorName: 'Tahasin Ahammed',
    issueDate: '10 April 2026',
    grade: 'A+ Distinction',
    isActive: true,
  },
];

// ---------- CONNECTION CHECK ----------
export async function testFirestoreConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (err) {
    if (err instanceof Error && err.message.includes('the client is offline')) {
      console.warn('Firestore offline — using graceful fallback.');
    }
  }
}

// ---------- AUTH HELPERS ----------
export function getAuthProviderFlags(user) {
  const providers = Array.isArray(user?.providerData) ? user.providerData.map((p) => p?.providerId) : [];
  const hasGoogle = providers.includes('google.com');
  const hasPassword = providers.includes('password');
  return {
    hasGoogle,
    hasPassword,
    primary: hasGoogle ? 'google' : 'password',
  };
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) throw new Error('Firebase Auth unavailable');
  return signInWithPopup(auth, googleProvider);
}

export async function signUpWithEmailPassword({ name = '', email = '', password = '' }) {
  if (!auth) throw new Error('Firebase Auth unavailable');
  const cleanEmail = String(email || '').trim();
  const cleanName = clamp(name || cleanEmail.split('@')[0] || 'KLORIX User', 80);
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (cleanName) {
    try {
      await updateProfile(cred.user, { displayName: cleanName });
    } catch {
      // non-fatal
    }
  }
  try {
    await sendEmailVerification(cred.user);
  } catch (err) {
    console.warn('sendEmailVerification notice:', err);
  }
  return cred;
}

export async function signInWithEmailPassword({ email = '', password = '' }) {
  if (!auth) throw new Error('Firebase Auth unavailable');
  return signInWithEmailAndPassword(auth, String(email || '').trim(), password);
}

export async function resetPasswordWithEmail(email) {
  if (!auth) throw new Error('Firebase Auth unavailable');
  return sendPasswordResetEmail(auth, String(email || '').trim());
}

export async function resendVerificationEmail() {
  if (!auth?.currentUser) throw new Error('Sign in required');
  return sendEmailVerification(auth.currentUser);
}

export async function connectGoogleToCurrentAccount() {
  if (!auth?.currentUser || !googleProvider) throw new Error('Sign in required');
  const result = await linkWithPopup(auth.currentUser, googleProvider);
  try {
    await auth.currentUser.reload();
  } catch {
    // non-fatal
  }
  return result;
}

export async function signOutUser() {
  if (!auth) return;
  return signOut(auth);
}

export function subscribeAuth(cb) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, cb);
}

export async function checkIsAdmin(user) {
  if (!user) return false;
  if (isPrimaryAdmin(user.email)) return true;
  if (!db) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserAccount(user) {
  if (!db || !user) return null;
  const ref = doc(db, 'userAccounts', user.uid);
  const email = clamp(user.email || 'user@klorixtech.com', 160);
  const displayName = clamp(user.displayName || email.split('@')[0] || 'KLORIX User', 80);
  const defaultPhoto = clamp(user.photoURL || '', MAX_IMAGE_DATA_LEN);
  const { primary: providerKey } = getAuthProviderFlags(user);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const created = {
        uid: user.uid,
        email,
        displayName,
        authProvider: providerKey,
        photoUrl: defaultPhoto,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      };
      await setDoc(ref, created);
      return { ...created, photoUrl: defaultPhoto };
    }
    const existing = snap.data();
    const preservedPhoto = existing.photoUrl ? clamp(existing.photoUrl, MAX_IMAGE_DATA_LEN) : defaultPhoto;
    await updateDoc(ref, {
      displayName: existing.displayName || displayName,
      email,
      photoUrl: preservedPhoto,
      authProvider: providerKey,
      lastLoginAt: serverTimestamp(),
    });
    return { ...existing, displayName: existing.displayName || displayName, email, photoUrl: preservedPhoto, authProvider: providerKey };
  } catch (err) {
    console.warn('syncUserAccount notice:', err);
    return { uid: user.uid, email, displayName, photoUrl: defaultPhoto, authProvider: providerKey };
  }
}

export async function updateUserAccountSettings(user, updates = {}) {
  if (!db || !user) throw new Error('Sign in required');
  const ref = doc(db, 'userAccounts', user.uid);
  const { primary: providerKey } = getAuthProviderFlags(user);
  const payload = {
    email: clamp(user.email || 'user@klorixtech.com', 160),
    authProvider: providerKey,
    lastLoginAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = clamp(updates.displayName || user.displayName || 'KLORIX User', 80);
  }
  if (updates.photoUrl !== undefined) {
    payload.photoUrl = clamp(updates.photoUrl || '', MAX_IMAGE_DATA_LEN);
  }
  if (updates.phone !== undefined) payload.phone = clamp(updates.phone || '', 40);
  if (updates.location !== undefined) payload.location = clamp(updates.location || '', 100);
  if (updates.headline !== undefined) payload.headline = clamp(updates.headline || '', 100);
  if (updates.bio !== undefined) payload.bio = clamp(updates.bio || '', 500);
  if (updates.themePref !== undefined && ['light', 'dark'].includes(updates.themePref)) {
    payload.themePref = updates.themePref;
  }
  if (updates.accentColor !== undefined && ['cyan', 'indigo', 'emerald', 'orange'].includes(updates.accentColor)) {
    payload.accentColor = updates.accentColor;
  }
  if (updates.circuitMode !== undefined && ['animated', 'static', 'off'].includes(updates.circuitMode)) {
    payload.circuitMode = updates.circuitMode;
  }
  if (updates.notifyOrders !== undefined) payload.notifyOrders = Boolean(updates.notifyOrders);
  if (updates.notifyInbox !== undefined) payload.notifyInbox = Boolean(updates.notifyInbox);
  if (updates.notifyNews !== undefined) payload.notifyNews = Boolean(updates.notifyNews);

  await updateDoc(ref, payload);
}

export async function updateUserProfilePhoto(user, { displayName, photoUrl }) {
  return updateUserAccountSettings(user, { displayName, photoUrl });
}

export async function fetchOrInitWallet(user) {
  if (!db || !user) return { uid: '', balance: 0, totalDeposited: 0, totalSpent: 0 };
  const ref = doc(db, 'wallets', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid: user.uid,
        email: d.email || user.email || '',
        displayName: d.displayName || user.displayName || 'Client',
        balance: Number(d.balance || 0),
        totalDeposited: Number(d.totalDeposited || 0),
        totalSpent: Number(d.totalSpent || 0),
      };
    }
    const email = clamp(user.email || 'user@klorixtech.com', 160);
    const displayName = clamp(user.displayName || email.split('@')[0] || 'Client', 80);
    await setDoc(ref, {
      uid: user.uid,
      email,
      displayName,
      balance: 0,
      totalDeposited: 0,
      totalSpent: 0,
      updatedAt: serverTimestamp(),
    });
    return { uid: user.uid, email, displayName, balance: 0, totalDeposited: 0, totalSpent: 0 };
  } catch (err) {
    console.warn('fetchOrInitWallet notice:', err);
    return { uid: user.uid, balance: 0, totalDeposited: 0, totalSpent: 0 };
  }
}

export async function deleteOwnAccount(user) {
  if (!auth || !user) throw new Error('No active account');
  if (db) {
    const deletions = [
      deleteDoc(doc(db, 'userAccounts', user.uid)).catch(() => {}),
      deleteDoc(doc(db, 'wallets', user.uid)).catch(() => {}),
      deleteDoc(doc(db, 'publicMembers', user.uid)).catch(() => {}),
      deleteDoc(doc(db, 'memberPrivate', user.uid)).catch(() => {}),
    ];
    await Promise.all(deletions);
  }
  try {
    await deleteUser(user);
  } catch (err) {
    if (err?.code === 'auth/requires-recent-login' && googleProvider) {
      await reauthenticateWithPopup(user, googleProvider);
      await deleteUser(user);
    } else {
      throw err;
    }
  }
}

// Converts Google Drive share links into instant 1-click download URLs (bypasses warning page via confirm=t)
export function normalizeDirectDownloadUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  if (/drive\.google\.com|drive\.usercontent\.google\.com/i.test(s)) {
    const mFile = s.match(/\/file\/d\/([A-Za-z0-9_-]{10,120})/);
    const mId = mFile ? mFile : s.match(/[?&]id=([A-Za-z0-9_-]{10,120})/);
    if (mId && mId[1]) {
      return `https://drive.usercontent.google.com/download?id=${mId[1]}&export=download&confirm=t`;
    }
  }
  return s;
}

// Clean long AI-style em-dashes in display text so titles & descriptions read naturally
function cleanEmDashText(val, isTitle = false) {
  const s = String(val ?? '');
  if (!s.includes('—')) return s;
  return isTitle
    ? s.replace(/\s*—\s*/g, ' - ')
    : s.replace(/\s*—\s*/g, ', ');
}

function isQuotaError(err) {
  const msg = String(err?.message || err?.code || '');
  return /resource-exhausted|quota/i.test(msg);
}

// ---------- PUBLIC DATA READS ----------
export async function fetchPublicBundle() {
  const result = {
    siteConfig: { ...DEFAULT_SITE_CONFIG },
    heroSlides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
    heroSlide: { ...DEFAULT_HERO_SLIDE },
    toolsBanner: { ...DEFAULT_TOOLS_BANNER },
    catalog: [...DEFAULT_CATALOG],
    members: [], // ONLY real Admin-approved members!
    certificates: [...DEFAULT_CERTIFICATES],
    posts: [],
    _meta: {
      cfgOk: false,
      slidesOk: false,
      svcOk: false,
      memOk: false,
      certOk: false,
      postOk: false,
      quotaExceeded: false,
    },
  };
  if (!db) return result;

  const trackQuota = (err) => {
    if (isQuotaError(err)) result._meta.quotaExceeded = true;
    return null;
  };

  try {
    const [cfgSnap, slideSnap, svcSnap, memSnap, certSnap, postSnap] = await Promise.all([
      getDoc(doc(db, 'siteConfig', 'main')).catch(trackQuota),
      getDocs(query(collection(db, 'heroSlides'), where('isActive', '==', true), limit(20))).catch(trackQuota),
      getDocs(query(collection(db, 'services'), where('isActive', '==', true), limit(150))).catch(trackQuota),
      getDocs(query(collection(db, 'publicMembers'), where('status', '==', 'approved'), limit(50))).catch(trackQuota),
      getDocs(query(collection(db, 'certificates'), where('isActive', '==', true), limit(100))).catch(trackQuota),
      getDocs(query(collection(db, 'posts'), where('published', '==', true), limit(20))).catch(trackQuota),
    ]);

    result._meta.cfgOk = Boolean(cfgSnap);
    result._meta.slidesOk = Boolean(slideSnap);
    result._meta.svcOk = Boolean(svcSnap);
    result._meta.memOk = Boolean(memSnap);
    result._meta.certOk = Boolean(certSnap);
    result._meta.postOk = Boolean(postSnap);

    if (cfgSnap && cfgSnap.exists()) {
      const rawCfg = cfgSnap.data() || {};
      const migratedCfg = { ...rawCfg };
      if (!migratedCfg.domain || String(migratedCfg.domain).replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase() === 'klorixtech.sites.bd') {
        migratedCfg.domain = 'klorixtech.com';
      }
      if (typeof migratedCfg.seoDescription === 'string') {
        migratedCfg.seoDescription = migratedCfg.seoDescription.replaceAll('klorixtech.sites.bd', 'klorixtech.com');
      }
      if (typeof migratedCfg.seoKeywords === 'string') {
        migratedCfg.seoKeywords = migratedCfg.seoKeywords.replaceAll('klorixtech.sites.bd', 'klorixtech.com');
      }
      result.siteConfig = { ...DEFAULT_SITE_CONFIG, ...migratedCfg };
    }
    if (slideSnap && !slideSnap.empty) {
      const allSlides = slideSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      const banner = allSlides.find((s) => s.id === 'slide_tools_banner');
      if (banner) result.toolsBanner = { ...DEFAULT_TOOLS_BANNER, ...banner };
      const heroList = allSlides.filter((s) => s.id !== 'slide_tools_banner');
      if (heroList.length > 0) {
        result.heroSlides = heroList;
        result.heroSlide = heroList[0];
      }
    }
    if (svcSnap && !svcSnap.empty) {
      const defaultById = new Map(DEFAULT_CATALOG.map((d) => [d.id, d]));
      const HOSTED_TOOL_IMAGES = {
        tool_ext_klorix_panel: '/media/klorix-panel.png',
        tool_ext_klorix_stock: '/media/klorix-stock.png',
        tool_inhouse_keyword_research: '/media/keyword-research.jpg',
        tool_inhouse_cv_maker: '/media/cv-maker.jpg',
        tool_inhouse_reels_maker: '/media/reels-maker.jpg',
        tool_inhouse_qr_studio: '/media/qr-studio.jpg',
        tool_inhouse_pdf_studio: '/src/assets/images/klorix_pdfix_banner_1798637355108.jpg',
        tool_inhouse_video_editor: '/src/assets/images/klorix_cutix_banner_1798640822550.jpg',
        tool_inhouse_captionix: '/src/assets/images/klorix_captionix_banner_v2_1798654967435.jpg',
        tool_inhouse_leadix: '/src/assets/images/klorix_leadix_banner_1798655738756.jpg',
        tool_inhouse_agentix: '/src/assets/images/klorix_agentix_banner_1798659108224.jpg',
        // Service Banners (auto-applied to Firestore records that have empty imageUrl)
        svc_digital_marketing: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
        svc_google_ads: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
        svc_seo_audit: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
        svc_social_retainer: '/src/assets/images/klorix_svc_marketing_1798638383958.jpg',
        svc_graphic_design: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
        svc_thumbnail_social: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
        svc_banner_poster: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
        svc_mockup_packaging: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
        svc_billboard_print: '/src/assets/images/klorix_svc_design_1798638383243.jpg',
        svc_video_reels: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
        svc_video_editing: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
        svc_video_vlog_doc: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
        svc_video_motion_ads: '/src/assets/images/klorix_svc_video_1798638385588.jpg',
        svc_web_static: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
        svc_web_programming: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
        svc_web_ecommerce: '/src/assets/images/klorix_svc_web_1798638386494.jpg',
        svc_mgmt_school: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
        svc_mgmt_college: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
        svc_mgmt_university: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
        svc_mgmt_custom: '/src/assets/images/klorix_svc_erp_1798638384087.jpg',
        svc_app_mobile: '/src/assets/images/klorix_svc_apps_1798638386036.jpg',
        svc_app_desktop: '/src/assets/images/klorix_svc_apps_1798638386036.jpg',
      };
      const resolveHostedToolImage = (id, currentImg) => {
        const hosted = HOSTED_TOOL_IMAGES[id];
        if (!hosted) return currentImg;
        const cur = String(currentImg || '').trim();
        if (
          !cur ||
          cur.startsWith('data:image/') ||
          cur.startsWith('/assets/') ||
          cur.startsWith('/public/assets/') ||
          cur.includes('googleusercontent.com') ||
          cur.includes('6035906553364e97_6c621dde')
        ) {
          return hosted;
        }
        return currentImg;
      };
      const fsItems = svcSnap.docs.map((d) => {
        const raw = { id: d.id, ...d.data() };
        const hostedImg = resolveHostedToolImage(raw.id, raw.imageUrl);
        // Auto-upgrade legacy placeholder URLs for KLORIX Panel & KLORIX Stock if not manually customized yet
        const normalizedActionUrl = String(raw.actionUrl || '').replace(/\/+$/, '');
        if (
          ((raw.id === 'tool_ext_klorix_panel' || raw.id === 'tool_ext_klorix_stock') &&
            (!normalizedActionUrl || normalizedActionUrl === 'https://klorixtech.sites.bd')) ||
          (raw.id === 'tool_ext_klorix_panel' && normalizedActionUrl === 'https://klorixpanel.vercel.app') ||
          (raw.id === 'tool_ext_klorix_stock' && normalizedActionUrl === 'https://klorix-stock.vercel.app')
        ) {
          const def = defaultById.get(raw.id);
          if (def) {
            return {
              ...raw,
              title: def.title,
              description: def.description,
              deliverables: def.deliverables,
              billingUnit: def.billingUnit,
              actionUrl: def.actionUrl,
              imageUrl: hostedImg,
            };
          }
        }
        // Auto-upgrade legacy CV Maker stub to Free full-screen AI CV Maker Studio if still on legacy stub copy
        if (
          raw.id === 'tool_inhouse_cv_maker' &&
          (raw.actionUrl === 'builtin:cv' || !raw.actionUrl) &&
          String(raw.description || '').includes('using your wallet pass')
        ) {
          const def = defaultById.get('tool_inhouse_cv_maker');
          if (def) {
            return {
              ...raw,
              title: def.title,
              description: def.description,
              deliverables: def.deliverables,
              price: 0,
              billingUnit: def.billingUnit,
              actionUrl: def.actionUrl,
              imageUrl: hostedImg,
            };
          }
        }
        // Auto-upgrade legacy QR Studio stub to Free full-screen Dynamic Artistic QR Studio if still on legacy stub copy or old ৳100 seed price
        if (
          raw.id === 'tool_inhouse_qr_studio' &&
          (Number(raw.price || 0) === 100 || String(raw.description || '').includes('payment links right inside your browser'))
        ) {
          const def = defaultById.get('tool_inhouse_qr_studio');
          if (def) {
            return {
              ...raw,
              title: def.title,
              description: def.description,
              deliverables: def.deliverables,
              price: 0,
              billingUnit: def.billingUnit,
              actionUrl: def.actionUrl,
              imageUrl: hostedImg,
            };
          }
        }
        // Auto-clean legacy raw portrait screenshot from free Blogger Portfolio Theme so branded Blogger Template card graphic displays cleanly
        if (raw.id === FREE_BLOGGER_PORTFOLIO_THEME_ID) {
          const def = defaultById.get(FREE_BLOGGER_PORTFOLIO_THEME_ID);
          const hasLegacyScreenshot = String(raw.imageUrl || '').includes('image_dbb45536.png');
          const rawAction = normalizeDirectDownloadUrl(raw.actionUrl || '');
          const isLegacyLocal =
            !rawAction || rawAction.includes('Portfolio_28dca4a2.xml');
          const safeAction =
            !isLegacyLocal && /^(\.\/(?:public\/)?assets\/|https:\/\/)/.test(rawAction)
              ? rawAction
              : def?.actionUrl || 'https://drive.usercontent.google.com/download?id=1uoVDOhyzFXHxX4jzOCc37KO7rO_JVFC8&export=download&confirm=t';
          return {
            ...raw,
            title: cleanEmDashText(raw.title, true),
            description: cleanEmDashText(
              String(raw.description || '').includes('100% Free with any KLORIX account')
                ? def?.description || raw.description
                : raw.description,
              false,
            ),
            imageUrl: hasLegacyScreenshot ? '' : raw.imageUrl,
            actionUrl: safeAction,
          };
        }
        if (raw.id === 'svc_digital_marketing' && (Number(raw.price) === 4500 || Number(raw.price) === 6500)) {
          const def = defaultById.get('svc_digital_marketing');
          if (def) return { ...raw, ...def };
        }
        const rawCleanTitle = cleanEmDashText(raw.title, true);
        const defForTool = defaultById.get(raw.id);
        const isInHouseToolDoc = raw.itemType === 'tool' && String(raw.id || '').startsWith('tool_inhouse_');
        const cleanedTitle = isInHouseToolDoc
          ? (defForTool?.title || rawCleanTitle.replace(/^KLORIX\s+(?:Free\s+)?/i, '').trim() || rawCleanTitle).replace(/\s*[—–]\s*/g, ' - ')
          : rawCleanTitle.replace(/\s*[—–]\s*/g, ' - ');
        const shouldRefreshToolCopy =
          isInHouseToolDoc &&
          defForTool &&
          ['tool_inhouse_captionix', 'tool_inhouse_leadix', 'tool_inhouse_agentix', 'tool_inhouse_pdf_studio', 'tool_inhouse_video_editor'].includes(raw.id);
        const cleaned = {
          ...raw,
          title: cleanedTitle,
          description: shouldRefreshToolCopy ? defForTool.description : cleanEmDashText(raw.description, false),
          deliverables: shouldRefreshToolCopy && Array.isArray(defForTool.deliverables) ? defForTool.deliverables : raw.deliverables,
          imageUrl: hostedImg,
        };
        if (cleaned.itemType === 'digital-product' && /drive\.google\.com|drive\.usercontent\.google\.com/i.test(String(cleaned.actionUrl || ''))) {
          return { ...cleaned, actionUrl: normalizeDirectDownloadUrl(cleaned.actionUrl) };
        }
        return cleaned;
      }).filter(
        (item) =>
          item.id !== 'tool_inhouse_seo_kit' &&
          item.id !== 'tool_ext_ai_studio' &&
          item.id !== 'tool_inhouse_flowrix' &&
          !/seo\s*&\s*ad\s*roas\s*toolkit/i.test(String(item.title || '')),
      );
      const existingIds = new Set(fsItems.map((i) => i.id));
      const existingTitles = new Set(fsItems.map((i) => String(i.title || '').toLowerCase().trim()));
      const fsProductCount = fsItems.filter((i) => i.itemType === 'digital-product').length;
      if (fsProductCount >= 20) {
        // Keep all synced Firestore products, and also surface newly added built-in tools, services & free featured templates automatically
        const missingBuiltInItems = DEFAULT_CATALOG.filter(
          (d) =>
            (d.itemType === 'tool' || d.itemType === 'service' || d.id === FREE_BLOGGER_PORTFOLIO_THEME_ID) &&
            !existingIds.has(d.id) &&
            !existingTitles.has(String(d.title || '').toLowerCase().trim()),
        );
        result.catalog = [...fsItems, ...missingBuiltInItems].sort((a, b) => (a.order || 0) - (b.order || 0));
      } else {
        // Smart merge: keep every custom Firestore item + show all built-in store products, services & tools immediately
        const missingDefaults = DEFAULT_CATALOG.filter(
          (d) => !existingIds.has(d.id) && !existingTitles.has(String(d.title || '').toLowerCase().trim()),
        );
        result.catalog = [...fsItems, ...missingDefaults].sort((a, b) => (a.order || 0) - (b.order || 0));
      }
    }
    if (memSnap && !memSnap.empty) {
      const normalizeIdentity = (v) =>
        String(v || '')
          .toLowerCase()
          .replace(/[._-]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      const HOSTED_OFFICIAL_MEMBER_MEDIA = [
        {
          url: '/media/tahasin.png',
          names: ['tahasin ahammed', 'tahasin ahmed'],
          slugs: ['tahasin-ahammed', 'tahasin'],
          emails: ['klorixtech@gmail.com'],
        },
        {
          url: '/media/easir.png',
          names: ['ammar ibn easir', 'ammar ibn yasir'],
          slugs: ['ammar-ibn-easir', 'easir'],
          emails: [],
        },
        {
          url: '/media/jannat.png',
          names: ['jannat fardous', 'jannatul ferdous', 'jannat ferdous'],
          slugs: ['jannat-fardous', 'jannatul-ferdous', 'jannat'],
          emails: [],
        },
        {
          url: '/media/rakib.png',
          names: ['md rakib hasan onto', 'rakib hasan onto', 'rakib hasan'],
          slugs: ['md-rakib-hasan-onto', 'rakib-hasan-onto', 'rakib'],
          emails: [],
        },
        {
          url: '/media/shanaj.png',
          names: ['shanaj parvin', 'sahnaz parvin', 'shahnaz parvin'],
          slugs: ['shanaj-parvin', 'sahnaz-parvin', 'shahnaz-parvin', 'shanaj', 'sahnaz'],
          emails: [],
        },
        {
          url: '/media/umme-mehezarin.png',
          names: ['umme mehezarin', 'umme mehjarin sunjin', 'umme mehjarin'],
          slugs: ['umme-mehezarin', 'umme-mehjarin-sunjin', 'umme-mehjarin'],
          emails: [],
        },
        {
          url: '/media/nowrin.png',
          names: ['nowrin akter'],
          slugs: ['nowrin-akter', 'nowrin'],
          emails: [],
        },
      ];
      const resolveHostedMemberPhoto = (member) => {
        // Strictly never apply Official Team portraits to Network/community members
        if (!member || member.memberTier === 'community') return member;
        const normName = normalizeIdentity(member.displayName);
        const rawSlug = String(member.portfolioSlug || '').toLowerCase().trim();
        const normEmail = String(member.email || member.publicEmail || '').toLowerCase().trim();
        const curAv = String(member.avatarUrl || '').trim();
        const curHero = String(member.heroPhotoUrl || '').trim();
        const isExistingOfficialAsset =
          member.featured === true ||
          curAv.includes('blogger.googleusercontent.com') ||
          curHero.includes('blogger.googleusercontent.com') ||
          curAv.startsWith('/media/') ||
          curHero.startsWith('/media/') ||
          curAv.startsWith('/assets/') ||
          curHero.startsWith('/assets/');
        const hit = HOSTED_OFFICIAL_MEMBER_MEDIA.find((entry) => {
          const emailMatch = normEmail && entry.emails.includes(normEmail);
          if (emailMatch) return true;
          if (!isExistingOfficialAsset) return false;
          return (
            (normName && entry.names.includes(normName)) ||
            (rawSlug && entry.slugs.includes(rawSlug))
          );
        });
        if (!hit) return member;
        const url = hit.url;
        const shouldUseHosted = (v) =>
          !v ||
          v.startsWith('data:image/') ||
          v.startsWith('/assets/') ||
          v.startsWith('/public/assets/') ||
          v.startsWith('./assets/') ||
          v.includes('blogger.googleusercontent.com') ||
          (url === '/media/tahasin.png' && v.toLowerCase().includes('tahasin'));
        return {
          ...member,
          avatarUrl: shouldUseHosted(curAv) ? url : curAv,
          heroPhotoUrl: shouldUseHosted(curHero) ? url : curHero,
        };
      };
      result.members = memSnap.docs
        .map((d) => resolveHostedMemberPhoto({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    }
    if (certSnap && !certSnap.empty) {
      result.certificates = certSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    if (postSnap && !postSnap.empty) {
      result.posts = postSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    }
  } catch (err) {
    trackQuota(err);
    console.warn('Public fetch fallback:', err);
  }
  return result;
}

// ---------- USER DASHBOARD, INBOX & MEMBER WORK DESK READS/WRITES ----------
export async function fetchUserDashboardData(uid, canWorkDesk = false) {
  if (!db || !uid) {
    return { orders: [], transactions: [], ownMember: null, inquiries: [], teamOrders: [], teamInquiries: [] };
  }
  try {
    const [ordSnap, txSnap, memSnap, inqSnap] = await Promise.all([
      getDocs(query(collection(db, 'serviceOrders'), where('uid', '==', uid), limit(60))).catch(() => null),
      getDocs(query(collection(db, 'walletTransactions'), where('uid', '==', uid), limit(60))).catch(() => null),
      getDoc(doc(db, 'publicMembers', uid)).catch(() => null),
      getDocs(query(collection(db, 'inquiries'), where('senderUid', '==', uid), limit(40))).catch(() => null),
    ]);
    const orders = ordSnap
      ? ordSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      : [];
    const transactions = txSnap
      ? txSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      : [];
    const ownMember = memSnap && memSnap.exists() ? { id: memSnap.id, ...memSnap.data() } : null;
    const inquiries = inqSnap
      ? inqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      : [];

    let teamOrders = [];
    let teamInquiries = [];
    const isApprovedCoreMem = Boolean(ownMember && ownMember.status === 'approved' && ownMember.memberTier !== 'community');
    if (canWorkDesk || isApprovedCoreMem) {
      const [allOrdSnap, allInqSnap] = await Promise.all([
        getDocs(query(collection(db, 'serviceOrders'), limit(80))).catch(() => null),
        getDocs(query(collection(db, 'inquiries'), limit(60))).catch(() => null),
      ]);
      teamOrders = allOrdSnap
        ? allOrdSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        : [];
      teamInquiries = allInqSnap
        ? allInqSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        : [];
    }

    return { orders, transactions, ownMember, inquiries, teamOrders, teamInquiries };
  } catch {
    return { orders: [], transactions: [], ownMember: null, inquiries: [], teamOrders: [], teamInquiries: [] };
  }
}

export async function memberClaimOrder(user, memberDoc, orderId, nextStatus = 'processing') {
  if (!db || !user) throw new Error('Sign in required');
  const name = clamp(memberDoc?.displayName || user.displayName || 'KLORIX Member', 80);
  await updateDoc(doc(db, 'serviceOrders', orderId), {
    assignedMemberUid: user.uid,
    assignedMemberName: name,
    status: ['pending', 'processing', 'delivered', 'cancelled'].includes(nextStatus) ? nextStatus : 'processing',
    updatedAt: serverTimestamp(),
  });
}

export async function replyToInquiry(user, memberDoc, inquiryId, replyText, status = 'reviewed') {
  if (!db || !user) throw new Error('Sign in required');
  const cleanReply = clamp(replyText, 1500);
  if (!cleanReply) throw new Error('Please write a reply first.');
  const replier = clamp(memberDoc?.displayName || user.displayName || 'KLORIX Desk', 80);
  await updateDoc(doc(db, 'inquiries', inquiryId), {
    adminReply: cleanReply,
    repliedBy: replier,
    status: ['new', 'reviewed', 'resolved'].includes(status) ? status : 'reviewed',
    updatedAt: serverTimestamp(),
  });
}

export async function submitRechargeRequest(user, { paymentMethod, amount, referenceId, note }) {
  if (!db || !user) throw new Error('Sign in required');
  const numAmount = Math.round(Number(amount));
  if (!Number.isFinite(numAmount) || numAmount < 10 || numAmount > 10000000) {
    throw new Error('Enter a valid amount (minimum ৳10).');
  }
  const email = clamp(user.email || 'client@klorixtech.com', 160);
  const name = clamp(user.displayName || email.split('@')[0] || 'Client', 80);
  await addDoc(collection(db, 'walletTransactions'), {
    uid: user.uid,
    userEmail: email,
    userName: name,
    type: 'deposit',
    amount: numAmount,
    paymentMethod: clamp(paymentMethod || 'bKash Personal', 60),
    referenceId: clamp(referenceId, 120),
    note: clamp(note || 'Wallet Recharge', 300),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// Supports single item OR multi-item Cart checkout, AND both Wallet + Direct bKash/Nagad TrxID payment!
export async function placeOrderCheckout(user, wallet, itemsInput, options = {}) {
  if (!db || !user) throw new Error('Please sign in first.');
  const items = Array.isArray(itemsInput) ? itemsInput : [itemsInput];
  if (!items.length) throw new Error('No items selected.');

  const paymentMode = options.paymentMode === 'direct' ? 'direct' : 'wallet';
  const requirements = clamp(options.requirements || '', 1000);
  const directMethod = clamp(options.paymentMethod || 'bKash Personal', 60);
  const directTrx = clamp(options.transactionId || '', 120);

  const totalAmount = items.reduce((sum, it) => sum + Math.max(0, Math.round(Number(it.price || 0) * Math.max(1, Number(it.qty || 1)))), 0);
  const currentBal = Number(wallet?.balance || 0);

  if (paymentMode === 'wallet' && totalAmount > 0 && currentBal < totalAmount) {
    throw new Error(`Insufficient wallet balance (৳${currentBal.toLocaleString()}). Recharge or switch to Direct bKash / Nagad TrxID.`);
  }
  if (paymentMode === 'direct' && totalAmount > 0 && directTrx.length < 4) {
    throw new Error('Please enter your valid bKash / Nagad / Bank Transaction ID (TrxID).');
  }

  const email = clamp(user.email || 'client@klorixtech.com', 160);
  const name = clamp(user.displayName || email.split('@')[0] || 'Client', 80);
  const batch = writeBatch(db);
  const createdIds = [];

  const isFreeOrder = totalAmount === 0;
  for (const item of items) {
    const qty = Math.max(1, Number(item.qty || 1));
    const itemPrice = Math.max(0, Math.round(Number(item.price || 0) * qty));
    const orderId = makeValidDocId('ord', item.id || item.title);
    createdIds.push(orderId);

    const titleWithQty = qty > 1 ? `${item.title} (x${qty})` : item.title;
    batch.set(doc(db, 'serviceOrders', orderId), {
      uid: user.uid,
      userEmail: email,
      userName: name,
      serviceId: clamp(item.id || 'custom_service', 128),
      serviceTitle: clamp(titleWithQty, 120),
      itemType: ['service', 'tool', 'digital-product'].includes(item.itemType) ? item.itemType : 'service',
      amountPaid: itemPrice,
      requirements: clamp(
        requirements || (isFreeOrder ? `Free Order (${item.category || 'Template'})` : `Duration / Plan: ${item.billingUnit || 'Standard'}`),
        1000,
      ),
      paymentMethod: isFreeOrder ? 'Free Order (৳0)' : (paymentMode === 'direct' ? directMethod : 'KLORIX Wallet'),
      transactionId: isFreeOrder
        ? `FREE-${orderId.slice(-8).toUpperCase()}`
        : (paymentMode === 'direct' ? directTrx : orderId),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (paymentMode === 'wallet' && totalAmount > 0) {
    batch.update(doc(db, 'wallets', user.uid), {
      balance: currentBal - totalAmount,
      totalSpent: Number(wallet?.totalSpent || 0) + totalAmount,
      updatedAt: serverTimestamp(),
    });
    const txId = makeValidDocId('tx', createdIds[0]);
    const summaryTitles = items.map((i) => i.title).join(', ');
    batch.set(doc(db, 'walletTransactions', txId), {
      uid: user.uid,
      userEmail: email,
      userName: name,
      type: 'purchase',
      amount: totalAmount,
      paymentMethod: 'KLORIX Wallet',
      referenceId: createdIds[0],
      note: clamp(`Order: ${summaryTitles}`, 300),
      status: 'completed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (paymentMode === 'direct' && totalAmount > 0) {
    // Log pending Direct Payment alert for Admin Panel verification
    const txId = makeValidDocId('dpay', createdIds[0]);
    const summaryTitles = items.map((i) => i.title).join(', ');
    batch.set(doc(db, 'walletTransactions', txId), {
      uid: user.uid,
      userEmail: email,
      userName: name,
      type: 'deposit',
      amount: totalAmount,
      paymentMethod: directMethod,
      referenceId: directTrx,
      note: clamp(`Direct Order Payment: ${summaryTitles}`, 300),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return createdIds[0];
}

// Keep backward-compatible alias
export async function placeWalletOrder(user, wallet, item, requirements) {
  return placeOrderCheckout(user, wallet, [item], { paymentMode: 'wallet', requirements });
}

export async function submitContactInquiry(user, { name, email, serviceType, message }) {
  if (!db || !user) throw new Error('Please sign in with Google to send your message directly to our Desk.');
  await addDoc(collection(db, 'inquiries'), {
    senderUid: user.uid,
    name: clamp(name, 100),
    email: clamp(email, 160),
    serviceType: clamp(serviceType || 'General Inquiry', 100),
    message: clamp(message, 1500),
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ---------- MEMBER PORTFOLIO SCHEMA BUILDER (34 EXACT KEYS) ----------
export function buildPublicMemberDoc(uid, input, existing = null, isAdminOp = false) {
  const displayName = clamp(input.displayName || existing?.displayName || 'KLORIX Member', 80) || 'KLORIX Member';
  const slug = slugify(input.portfolioSlug || existing?.portfolioSlug || displayName, `member-${uid.slice(0, 6)}`);
  const safeAccent = ['cyan', 'orange', 'blue'].includes(input.coverAccent)
    ? input.coverAccent
    : ['cyan', 'orange', 'blue'].includes(existing?.coverAccent)
      ? existing.coverAccent
      : 'cyan';
  const base = {
    portfolioSlug: clamp(slug, 80) || `member-${uid.slice(0, 6)}`,
    displayName,
    roleTitle: clamp(input.roleTitle || existing?.roleTitle || 'KLORIX Specialist', 100) || 'KLORIX Specialist',
    department: clamp(input.department || existing?.department || 'Digital Marketing', 60) || 'Digital Marketing',
    bio: clamp(input.bio ?? existing?.bio ?? '', 800),
    avatarUrl: clamp(input.avatarUrl ?? existing?.avatarUrl ?? '', MAX_IMAGE_DATA_LEN),
    coverAccent: safeAccent,
    skills: Array.isArray(input.skills)
      ? input.skills.slice(0, 12).map((s) => clamp(s, 40)).filter(Boolean)
      : Array.isArray(existing?.skills)
        ? existing.skills.slice(0, 12).map((s) => clamp(s, 40)).filter(Boolean)
        : [],
    publicEmail: clamp(input.publicEmail ?? existing?.publicEmail ?? '', 160),
    publicPhone: clamp(input.publicPhone ?? existing?.publicPhone ?? '', 40),
    location: clamp(input.location ?? existing?.location ?? 'Bangladesh', 100),
    birthDate: clamp(input.birthDate ?? existing?.birthDate ?? '', 40),
    bloodGroup: clamp(input.bloodGroup ?? existing?.bloodGroup ?? '', 16),
    languages: Array.isArray(input.languages)
      ? input.languages.slice(0, 6).map((s) => clamp(s, 40)).filter(Boolean)
      : Array.isArray(existing?.languages)
        ? existing.languages.slice(0, 6).map((s) => clamp(s, 40)).filter(Boolean)
        : ['Bengali (Native)', 'English'],
    portfolioUrl: clamp(input.portfolioUrl ?? existing?.portfolioUrl ?? '', 300),
    githubUrl: clamp(input.githubUrl ?? existing?.githubUrl ?? '', 300),
    linkedinUrl: clamp(input.linkedinUrl ?? existing?.linkedinUrl ?? '', 300),
    facebookUrl: clamp(input.facebookUrl ?? existing?.facebookUrl ?? '', 300),
    instagramUrl: clamp(input.instagramUrl ?? existing?.instagramUrl ?? '', 300),
    behanceUrl: clamp(input.behanceUrl ?? existing?.behanceUrl ?? '', 300),
    fiverrUrl: clamp(input.fiverrUrl ?? existing?.fiverrUrl ?? '', 300),
    upworkUrl: clamp(input.upworkUrl ?? existing?.upworkUrl ?? '', 300),
    youtubeUrl: clamp(input.youtubeUrl ?? existing?.youtubeUrl ?? '', 300),
    tiktokUrl: clamp(input.tiktokUrl ?? existing?.tiktokUrl ?? '', 300),
    freelancerUrl: clamp(input.freelancerUrl ?? existing?.freelancerUrl ?? '', 300),
    shutterstockUrl: clamp(input.shutterstockUrl ?? existing?.shutterstockUrl ?? '', 300),
    pinterestUrl: clamp(input.pinterestUrl ?? existing?.pinterestUrl ?? '', 300),
    portfolioStats: Array.isArray(input.portfolioStats)
      ? input.portfolioStats.slice(0, 6)
      : Array.isArray(existing?.portfolioStats)
        ? existing.portfolioStats.slice(0, 6)
        : [],
    portfolioServices: Array.isArray(input.portfolioServices)
      ? input.portfolioServices.slice(0, 12)
      : Array.isArray(existing?.portfolioServices)
        ? existing.portfolioServices.slice(0, 12)
        : [],
    portfolioSkillGroups: Array.isArray(input.portfolioSkillGroups)
      ? input.portfolioSkillGroups.slice(0, 6)
      : Array.isArray(existing?.portfolioSkillGroups)
        ? existing.portfolioSkillGroups.slice(0, 6)
        : [],
    portfolioProjects: Array.isArray(input.portfolioProjects)
      ? input.portfolioProjects.slice(0, 12)
      : Array.isArray(existing?.portfolioProjects)
        ? existing.portfolioProjects.slice(0, 12)
        : [],
    portfolioTimeline: Array.isArray(input.portfolioTimeline)
      ? input.portfolioTimeline.slice(0, 8)
      : Array.isArray(existing?.portfolioTimeline)
        ? existing.portfolioTimeline.slice(0, 8)
        : [],
    portfolioCerts: Array.isArray(input.portfolioCerts)
      ? input.portfolioCerts.slice(0, 8)
      : Array.isArray(existing?.portfolioCerts)
        ? existing.portfolioCerts.slice(0, 8)
        : [],
    portfolioAvailability: clamp(input.portfolioAvailability ?? existing?.portfolioAvailability ?? '', 60),
    portfolioBrands: clamp(input.portfolioBrands ?? existing?.portfolioBrands ?? '', 160),
    portfolioPrimaryColor: clamp(input.portfolioPrimaryColor ?? existing?.portfolioPrimaryColor ?? '', 20),
    portfolioSecondaryColor: clamp(input.portfolioSecondaryColor ?? existing?.portfolioSecondaryColor ?? '', 20),
    portfolioThemeMode: ['auto', 'dark', 'light'].includes(input.portfolioThemeMode)
      ? input.portfolioThemeMode
      : ['auto', 'dark', 'light'].includes(existing?.portfolioThemeMode)
        ? existing.portfolioThemeMode
        : 'auto',
    portfolioAutoColor:
      input.portfolioAutoColor !== undefined ? Boolean(input.portfolioAutoColor) : (existing?.portfolioAutoColor !== false),
    portfolioShowCircuit:
      input.portfolioShowCircuit !== undefined ? Boolean(input.portfolioShowCircuit) : (existing?.portfolioShowCircuit !== false),
    updatedAt: serverTimestamp(),
  };

  if (isAdminOp || !existing) {
    if (isAdminOp) {
      base.heroPhotoUrl = clamp(input.heroPhotoUrl ?? existing?.heroPhotoUrl ?? '', MAX_IMAGE_DATA_LEN);
    }
    base.isAdminMember = Boolean(input.isAdminMember ?? existing?.isAdminMember ?? false);
    base.memberTier = ['core', 'community'].includes(input.memberTier)
      ? input.memberTier
      : ['core', 'community'].includes(existing?.memberTier)
        ? existing.memberTier
        : 'core';
    base.status = ['pending', 'approved', 'suspended'].includes(input.status)
      ? input.status
      : ['pending', 'approved', 'suspended'].includes(existing?.status)
        ? existing.status
        : 'approved';
    base.canCustomize = Boolean(input.canCustomize ?? existing?.canCustomize ?? true);
    // Hero Section visibility is strictly opt-in via Admin Hero Studio (never auto-enabled for newly approved members)
    base.featured = Boolean(input.featured ?? existing?.featured ?? false);
    const rawSort = Number(input.sortOrder ?? existing?.sortOrder ?? 10);
    base.sortOrder = Number.isFinite(rawSort) ? Math.max(0, Math.min(9999, Math.round(rawSort))) : 10;
    const validSlots = ['auto', 'center', 'left-inner', 'right-inner', 'left-outer', 'right-outer', 'left-edge', 'right-edge', 'left-far', 'right-far'];
    const slotVal = input.heroSlot ?? existing?.heroSlot ?? 'auto';
    base.heroSlot = validSlots.includes(slotVal) ? slotVal : 'auto';
    const rawScale = Number(input.heroScale ?? existing?.heroScale ?? 100);
    base.heroScale = Number.isFinite(rawScale) ? Math.max(60, Math.min(140, Math.round(rawScale))) : 100;
    const rawOffY = Number(input.heroOffsetY ?? existing?.heroOffsetY ?? 0);
    base.heroOffsetY = Number.isFinite(rawOffY) ? Math.max(-40, Math.min(40, Math.round(rawOffY))) : 0;
    base.heroFlip = Boolean(input.heroFlip ?? existing?.heroFlip ?? false);
  }

  if (!existing) {
    base.uid = uid;
    base.createdAt = serverTimestamp();
  }
  return base;
}

export async function saveOwnPortfolio(user, existing, input, isAdminUser = false) {
  if (!db || !user) throw new Error('Sign in required');
  const ref = doc(db, 'publicMembers', user.uid);
  // Portfolio Studio only edits portfolio fields — never overwrites Admin-only Hero photo, slot, or Hero visibility!
  const payload = buildPublicMemberDoc(user.uid, input, existing, existing ? false : isAdminUser);
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, payload);
  }
}

// ---------- AI CV AUTO-FILL QUOTA (3 FREE USES PER GMAIL) ----------
export async function fetchUserAiCvQuota(uid, email = '') {
  const isPrimary = isPrimaryAdmin(email);
  if (!db || !uid) {
    return { usedCount: 0, maxUses: 3, remaining: 3, isAdminUnlimited: isPrimary };
  }
  try {
    const snap = await getDoc(doc(db, 'aiCvUsage', uid));
    if (!snap.exists()) {
      return { usedCount: 0, maxUses: 3, remaining: 3, isAdminUnlimited: isPrimary };
    }
    const d = snap.data() || {};
    const usedCount = Math.max(0, Number(d.usedCount) || 0);
    const maxUses = Math.max(1, Number(d.maxUses) || 3);
    return {
      usedCount,
      maxUses,
      remaining: isPrimary ? maxUses : Math.max(0, maxUses - usedCount),
      isAdminUnlimited: isPrimary,
    };
  } catch {
    return { usedCount: 0, maxUses: 3, remaining: 3, isAdminUnlimited: isPrimary };
  }
}

export async function adminResetUserAiCvQuota(uid, email, maxUses = 3) {
  if (!db || !uid) return;
  const safeMax = Math.max(1, Math.min(100, Number(maxUses) || 3));
  await setDoc(doc(db, 'aiCvUsage', uid), {
    uid,
    email: clamp(email || 'user@klorixtech.com', 160),
    usedCount: 0,
    maxUses: safeMax,
    lastUsedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

// ---------- ADMIN CRUD OPERATIONS ----------
export async function fetchAdminBundle() {
  if (!db) return null;
  const [
    usersSnap,
    adminsSnap,
    membersSnap,
    walletsSnap,
    txSnap,
    ordersSnap,
    svcSnap,
    certSnap,
    postSnap,
    inqSnap,
    slidesSnap,
    aiUsageSnap,
    aiKeysSnap,
    aiEventsSnap,
    analyticsSnap,
    aiModConfigSnap,
    modTrashSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'userAccounts'), limit(250))).catch(() => null),
    getDocs(query(collection(db, 'admins'), limit(50))).catch(() => null),
    getDocs(query(collection(db, 'publicMembers'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'wallets'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'walletTransactions'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'serviceOrders'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'services'), limit(150))).catch(() => null),
    getDocs(query(collection(db, 'certificates'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'posts'), limit(50))).catch(() => null),
    getDocs(query(collection(db, 'inquiries'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'heroSlides'), limit(20))).catch(() => null),
    getDocs(query(collection(db, 'aiCvUsage'), limit(100))).catch(() => null),
    getDocs(query(collection(db, 'adminAiKeys'), limit(30))).catch(() => null),
    getDocs(query(collection(db, 'aiUsageEvents'), limit(250))).catch(() => null),
    getDocs(query(collection(db, 'siteAnalytics'), limit(500))).catch(() => null),
    getDoc(doc(db, 'adminConfig', 'aiModeration')).catch(() => null),
    getDocs(query(collection(db, 'moderationTrash'), limit(100))).catch(() => null),
  ]);

  const toArr = (snap) => (snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
  const toTimeMs = (val) => {
    if (!val) return 0;
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val?.toMillis === 'function') {
      try {
        return Number(val.toMillis()) || 0;
      } catch {
        return 0;
      }
    }
    if (typeof val?.seconds === 'number') return val.seconds * 1000 + Math.floor((val.nanoseconds || 0) / 1e6);
    if (typeof val === 'string') {
      const parsed = Date.parse(val);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };
  const modCfgRaw = aiModConfigSnap && aiModConfigSnap.exists() ? aiModConfigSnap.data() : null;
  return {
    users: toArr(usersSnap).sort((a, b) => {
      const ta = toTimeMs(a.createdAt) || toTimeMs(a.lastLoginAt);
      const tb = toTimeMs(b.createdAt) || toTimeMs(b.lastLoginAt);
      return tb - ta;
    }),
    admins: toArr(adminsSnap),
    members: toArr(membersSnap).sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99)),
    wallets: toArr(walletsSnap),
    transactions: toArr(txSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    orders: toArr(ordersSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    services: toArr(svcSnap).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    certificates: toArr(certSnap),
    posts: toArr(postSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    inquiries: toArr(inqSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    slides: toArr(slidesSnap).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    aiCvUsage: toArr(aiUsageSnap),
    aiKeys: toArr(aiKeysSnap).sort((a, b) => {
      if (Boolean(a.isDefault) !== Boolean(b.isDefault)) return a.isDefault ? -1 : 1;
      return (a.priority ?? 10) - (b.priority ?? 10) || (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
    }),
    aiUsageEvents: toArr(aiEventsSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    siteAnalytics: toArr(analyticsSnap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    aiModerationConfig: {
      enabled: Boolean(modCfgRaw?.enabled),
      lastScanAt: typeof modCfgRaw?.lastScanAt === 'string' ? modCfgRaw.lastScanAt : '',
      lastScanSummary: typeof modCfgRaw?.lastScanSummary === 'string' ? modCfgRaw.lastScanSummary : '',
    },
    moderationTrash: toArr(modTrashSnap).sort((a, b) => (b.trashedAt?.seconds || 0) - (a.trashedAt?.seconds || 0)),
  };
}

export async function adminGrantRole(adminUser, targetUser) {
  await setDoc(doc(db, 'admins', targetUser.uid), {
    uid: targetUser.uid,
    email: clamp(targetUser.email, 160),
    displayName: clamp(targetUser.displayName, 80),
    addedBy: adminUser.uid,
    createdAt: serverTimestamp(),
  });
}

export async function adminRevokeRole(uid) {
  await deleteDoc(doc(db, 'admins', uid));
}

export async function adminSaveMember(uid, input, existing = null) {
  if (!db) throw new Error('Database not ready.');
  const ref = doc(db, 'publicMembers', uid);
  let snap = null;
  let snapStatus = 'missing';
  try {
    snap = await getDoc(ref);
    snapStatus = snap.exists() ? 'exists' : 'missing';
  } catch (getErr) {
    snapStatus = `getErr:${getErr?.code || getErr?.message || 'unknown'}`;
  }
  const shouldUpdate = snap ? snap.exists() : Boolean(existing);
  const baseExisting = snap && snap.exists()
    ? { ...(snap.data() || {}), ...(existing || {}) }
    : existing;
  const payload = buildPublicMemberDoc(uid, input, shouldUpdate ? baseExisting : null, true);

  // Client-side mirror check of firestore.rules isValidPublicMember constraints
  const badFields = [];
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(String(uid || ''))) badFields.push(`uid=${String(uid).length}`);
  if (!payload.portfolioSlug || payload.portfolioSlug.length < 2 || payload.portfolioSlug.length > 80) {
    badFields.push(`slug=${String(payload.portfolioSlug || '').length}`);
  }
  if (!payload.displayName || payload.displayName.length < 1 || payload.displayName.length > 80) {
    badFields.push(`name=${String(payload.displayName || '').length}`);
  }
  if (!payload.roleTitle || payload.roleTitle.length < 1 || payload.roleTitle.length > 100) {
    badFields.push(`role=${String(payload.roleTitle || '').length}`);
  }
  if (!payload.department || payload.department.length < 1 || payload.department.length > 60) {
    badFields.push(`dept=${String(payload.department || '').length}`);
  }
  if (String(payload.avatarUrl || '').length > 350000) badFields.push(`avatar=${String(payload.avatarUrl).length}`);
  if (String(payload.heroPhotoUrl || '').length > 350000) badFields.push(`heroPhoto=${String(payload.heroPhotoUrl).length}`);
  if (!['cyan', 'orange', 'blue'].includes(payload.coverAccent)) badFields.push(`accent=${payload.coverAccent}`);
  if (!['core', 'community'].includes(payload.memberTier)) badFields.push(`tier=${payload.memberTier}`);
  if (!['pending', 'approved', 'suspended'].includes(payload.status)) badFields.push(`status=${payload.status}`);
  if (!Number.isFinite(payload.sortOrder) || payload.sortOrder < 0 || payload.sortOrder > 9999) {
    badFields.push(`sort=${payload.sortOrder}`);
  }

  try {
    if (shouldUpdate) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (err) {
    const rawMsg = err?.message || String(err);
    const cur = auth?.currentUser;
    const diag = [
      `op=${shouldUpdate ? 'update' : 'create'}`,
      `snap=${snapStatus}`,
      `code=${err?.code || 'none'}`,
      `auth=${cur?.email || 'none'}`,
      `ver=${String(cur?.emailVerified)}`,
      badFields.length ? `bad=${badFields.join(',')}` : 'bad=none',
    ].join(' | ');
    const tagged = new Error(`[publicMembers/${uid} · ${diag}] ${rawMsg}`);
    console.error('adminSaveMember failed:', { uid, diag, keys: Object.keys(payload), rawMsg });
    throw tagged;
  }
}

export async function adminUpdateUserAccount(uid, updates = {}) {
  if (!db || !uid) return;
  const ref = doc(db, 'userAccounts', uid);
  const snap = await getDoc(ref).catch(() => null);
  if (!snap || !snap.exists()) return;
  const payload = { lastLoginAt: serverTimestamp() };
  if (updates.displayName !== undefined && String(updates.displayName || '').trim()) {
    payload.displayName = clamp(updates.displayName, 80);
  }
  if (updates.photoUrl !== undefined) {
    payload.photoUrl = clamp(updates.photoUrl || '', MAX_IMAGE_DATA_LEN);
  }
  await updateDoc(ref, payload);
}

// Atomically connects/merges an existing standalone Hero or Member profile into a registered user's UID
// so there is ZERO duplicate profile, Hero click opens the live portfolio, and Admin keeps full control of Hero photo & slot.
export async function adminLinkAccountToMemberProfile({ targetUid, sourceMemberId, userEmail = '', userName = '', userPhotoUrl = '' }) {
  if (!db) throw new Error('Database not ready.');
  if (!targetUid || !sourceMemberId) throw new Error('Please choose both a registered account and a profile to connect.');
  if (targetUid === sourceMemberId) throw new Error('This account is already connected to that profile.');

  const sourceRef = doc(db, 'publicMembers', sourceMemberId);
  const targetRef = doc(db, 'publicMembers', targetUid);
  const [sourceSnap, targetSnap] = await Promise.all([getDoc(sourceRef), getDoc(targetRef)]);
  if (!sourceSnap.exists()) {
    throw new Error('The selected Hero / Member profile no longer exists. Refresh and try again.');
  }

  const src = sourceSnap.data() || {};
  const tgt = targetSnap.exists() ? targetSnap.data() || {} : null;

  const isDefaultGooglePic = (url) => String(url || '').includes('googleusercontent.com');
  const heroPhotoUrl = clamp(src.heroPhotoUrl || src.avatarUrl || tgt?.heroPhotoUrl || '', MAX_IMAGE_DATA_LEN);
  const preferredAvatar =
    tgt?.avatarUrl && !isDefaultGooglePic(tgt.avatarUrl)
      ? tgt.avatarUrl
      : src.avatarUrl || src.heroPhotoUrl || tgt?.avatarUrl || userPhotoUrl || '';

  const pickArr = (a, b) => (Array.isArray(a) && a.length > 0 ? a : Array.isArray(b) ? b : []);
  const pickStr = (a, b, fallback = '') => (String(a || '').trim() ? String(a).trim() : String(b || '').trim() || fallback);

  const mergedInput = {
    displayName: pickStr(src.displayName, tgt?.displayName, userName || 'KLORIX Member'),
    portfolioSlug: pickStr(src.portfolioSlug, tgt?.portfolioSlug, slugify(src.displayName || userName || 'member')),
    roleTitle: pickStr(src.roleTitle, tgt?.roleTitle, 'KLORIX Specialist'),
    department: pickStr(src.department, tgt?.department, 'KLORIX Core Team'),
    bio: pickStr(tgt?.bio, src.bio, ''),
    avatarUrl: clamp(preferredAvatar, MAX_IMAGE_DATA_LEN),
    heroPhotoUrl,
    coverAccent: tgt?.coverAccent || src.coverAccent || 'cyan',
    skills: pickArr(tgt?.skills, src.skills),
    publicEmail: pickStr(src.publicEmail, tgt?.publicEmail, userEmail),
    publicPhone: pickStr(tgt?.publicPhone, src.publicPhone, ''),
    location: pickStr(tgt?.location, src.location, 'Bangladesh'),
    birthDate: pickStr(tgt?.birthDate, src.birthDate, ''),
    bloodGroup: pickStr(tgt?.bloodGroup, src.bloodGroup, ''),
    languages: pickArr(tgt?.languages, src.languages),
    portfolioUrl: pickStr(tgt?.portfolioUrl, src.portfolioUrl, ''),
    githubUrl: pickStr(tgt?.githubUrl, src.githubUrl, ''),
    linkedinUrl: pickStr(tgt?.linkedinUrl, src.linkedinUrl, ''),
    facebookUrl: pickStr(tgt?.facebookUrl, src.facebookUrl, ''),
    instagramUrl: pickStr(tgt?.instagramUrl, src.instagramUrl, ''),
    behanceUrl: pickStr(tgt?.behanceUrl, src.behanceUrl, ''),
    fiverrUrl: pickStr(tgt?.fiverrUrl, src.fiverrUrl, ''),
    upworkUrl: pickStr(tgt?.upworkUrl, src.upworkUrl, ''),
    portfolioStats: pickArr(tgt?.portfolioStats, src.portfolioStats),
    portfolioProjects: pickArr(tgt?.portfolioProjects, src.portfolioProjects),
    portfolioTimeline: pickArr(tgt?.portfolioTimeline, src.portfolioTimeline),
    portfolioCerts: pickArr(tgt?.portfolioCerts, src.portfolioCerts),
    portfolioPrimaryColor: pickStr(tgt?.portfolioPrimaryColor, src.portfolioPrimaryColor, ''),
    portfolioSecondaryColor: pickStr(tgt?.portfolioSecondaryColor, src.portfolioSecondaryColor, ''),
    portfolioThemeMode: tgt?.portfolioThemeMode || src.portfolioThemeMode || 'auto',
    portfolioAutoColor: tgt?.portfolioAutoColor !== undefined ? Boolean(tgt.portfolioAutoColor) : (src.portfolioAutoColor !== false),
    portfolioShowCircuit: tgt?.portfolioShowCircuit !== undefined ? Boolean(tgt.portfolioShowCircuit) : (src.portfolioShowCircuit !== false),
    isAdminMember: Boolean(src.isAdminMember || tgt?.isAdminMember),
    memberTier: src.memberTier || tgt?.memberTier || 'core',
    status: 'approved',
    canCustomize: true,
    featured: Boolean(src.featured === true),
    sortOrder: src.sortOrder ?? tgt?.sortOrder ?? 10,
    heroSlot: src.heroSlot || 'auto',
    heroScale: src.heroScale ?? 100,
    heroOffsetY: src.heroOffsetY ?? 0,
    heroFlip: Boolean(src.heroFlip),
  };

  const payload = buildPublicMemberDoc(targetUid, mergedInput, tgt ? tgt : null, true);
  const batch = writeBatch(db);
  if (tgt) {
    batch.update(targetRef, payload);
  } else {
    batch.set(targetRef, payload);
  }
  batch.delete(sourceRef);
  try {
    await batch.commit();
  } catch (err) {
    const rawMsg = err?.message || String(err);
    console.error('adminLinkAccountToMemberProfile failed:', { targetUid, sourceMemberId, rawMsg });
    throw new Error(`[publicMembers/${targetUid} <- ${sourceMemberId}] ${rawMsg}`);
  }

  return {
    displayName: mergedInput.displayName,
    portfolioSlug: mergedInput.portfolioSlug,
    featured: mergedInput.featured,
  };
}

export async function adminBatchUpdateMembers(updates = []) {
  if (!db || !Array.isArray(updates) || !updates.length) return;
  const validSlots = ['auto', 'center', 'left-inner', 'right-inner', 'left-outer', 'right-outer', 'left-edge', 'right-edge', 'left-far', 'right-far'];
  const batch = writeBatch(db);
  for (const u of updates) {
    if (!u?.uid) continue;
    const patch = { updatedAt: serverTimestamp() };
    if (u.sortOrder !== undefined) patch.sortOrder = Math.max(0, Math.min(9999, Number(u.sortOrder)));
    if (u.heroSlot !== undefined && validSlots.includes(u.heroSlot)) patch.heroSlot = u.heroSlot;
    if (u.featured !== undefined) patch.featured = Boolean(u.featured);
    if (u.memberTier !== undefined && ['core', 'community'].includes(u.memberTier)) patch.memberTier = u.memberTier;
    if (u.heroScale !== undefined) patch.heroScale = Math.max(60, Math.min(140, Math.round(Number(u.heroScale) || 100)));
    if (u.heroOffsetY !== undefined) patch.heroOffsetY = Math.max(-40, Math.min(40, Math.round(Number(u.heroOffsetY) || 0)));
    if (u.heroFlip !== undefined) patch.heroFlip = Boolean(u.heroFlip);
    if (u.heroPhotoUrl !== undefined) patch.heroPhotoUrl = clamp(u.heroPhotoUrl, MAX_IMAGE_DATA_LEN);
    batch.update(doc(db, 'publicMembers', u.uid), patch);
  }
  await batch.commit();
}

export async function adminRemoveMember(uid) {
  await deleteDoc(doc(db, 'publicMembers', uid));
}

export async function adminApproveDeposit(tx, wallet, allOrders = []) {
  const isDirectOrderPay = String(tx.note || '').startsWith('Direct Order Payment:');
  if (isDirectOrderPay) {
    // Verify direct order payment AND auto-confirm matching pending service orders to 'processing'
    const batch = writeBatch(db);
    batch.update(doc(db, 'walletTransactions', tx.id), {
      status: 'approved',
      note: clamp(`${tx.note} (Verified by Admin)`, 300),
      updatedAt: serverTimestamp(),
    });
    const refId = String(tx.referenceId || '').trim();
    if (refId && Array.isArray(allOrders)) {
      allOrders
        .filter((o) => o.uid === tx.uid && o.status === 'pending' && String(o.transactionId || '').trim() === refId)
        .forEach((o) => {
          batch.update(doc(db, 'serviceOrders', o.id), {
            status: 'processing',
            updatedAt: serverTimestamp(),
          });
        });
    }
    await batch.commit();
    return;
  }

  const batch = writeBatch(db);
  const txRef = doc(db, 'walletTransactions', tx.id);
  const wRef = doc(db, 'wallets', tx.uid);
  const amt = Number(tx.amount || 0);
  batch.update(txRef, { status: 'approved', note: clamp(tx.note || 'Approved by Admin', 300), updatedAt: serverTimestamp() });
  if (wallet) {
    batch.update(wRef, {
      balance: Number(wallet.balance || 0) + amt,
      totalDeposited: Number(wallet.totalDeposited || 0) + amt,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(wRef, {
      uid: tx.uid,
      email: clamp(tx.userEmail || 'client@klorixtech.com', 160),
      displayName: clamp(tx.userName || 'Client', 80),
      balance: amt,
      totalDeposited: amt,
      totalSpent: 0,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminRejectDeposit(txId) {
  await updateDoc(doc(db, 'walletTransactions', txId), {
    status: 'rejected',
    note: 'Rejected by Admin',
    updatedAt: serverTimestamp(),
  });
}

export async function adminManualCredit(targetUser, wallet, amount, note) {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) throw new Error('Invalid amount');
  const batch = writeBatch(db);
  const wRef = doc(db, 'wallets', targetUser.uid);
  if (wallet) {
    batch.update(wRef, {
      balance: Number(wallet.balance || 0) + amt,
      totalDeposited: Number(wallet.totalDeposited || 0) + amt,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(wRef, {
      uid: targetUser.uid,
      email: clamp(targetUser.email, 160),
      displayName: clamp(targetUser.displayName, 80),
      balance: amt,
      totalDeposited: amt,
      totalSpent: 0,
      updatedAt: serverTimestamp(),
    });
  }
  const txId = makeValidDocId('credit', targetUser.uid.slice(0, 8));
  batch.set(doc(db, 'walletTransactions', txId), {
    uid: targetUser.uid,
    userEmail: clamp(targetUser.email, 160),
    userName: clamp(targetUser.displayName, 80),
    type: 'admin-credit',
    amount: amt,
    paymentMethod: 'Admin Credit',
    referenceId: txId,
    note: clamp(note || 'Direct Admin Credit', 300),
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function adminUpdateOrderStatus(orderId, status) {
  await updateDoc(doc(db, 'serviceOrders', orderId), { status, updatedAt: serverTimestamp() });
}

export async function adminSaveOrderDelivery(orderId, data) {
  const validStatuses = ['pending', 'processing', 'delivered', 'cancelled'];
  const status = validStatuses.includes(data?.status) ? data.status : 'processing';
  const payload = {
    status,
    deliveryCredentials: clamp(data?.deliveryCredentials || '', 1200),
    deliveryNote: clamp(data?.deliveryNote || '', 1500),
    deliveryImageUrl: clamp(data?.deliveryImageUrl || '', MAX_IMAGE_DATA_LEN),
    deliveryFileUrl: clamp(data?.deliveryFileUrl || '', MAX_IMAGE_DATA_LEN),
    deliveryFileName: clamp(data?.deliveryFileName || '', 160),
    updatedAt: serverTimestamp(),
  };
  await updateDoc(doc(db, 'serviceOrders', orderId), payload);
}

// ---------- FREE ৳0 DIGITAL PRODUCT AUTO-ACTIVATION (90s Pending → Active + XML Download) ----------
export const FREE_BLOGGER_PORTFOLIO_THEME_ID = 'prod_blogger_portfolio_theme_free';
export const FREE_ORDER_ACTIVATION_MS = 90 * 1000; // 1.5 minutes (inside 1–2 min pending window)

export function getOrderCreatedMs(order) {
  const ts = order?.createdAt;
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  const parsed = Date.parse(String(ts));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isFreeAutoActivatableOrder(order) {
  return Boolean(
    order &&
      order.status === 'pending' &&
      Number(order.amountPaid || 0) === 0 &&
      String(order.paymentMethod || '') === 'Free Order (৳0)',
  );
}

export async function activateFreeDigitalOrder(user, order, catalogItem = null) {
  if (!db || !user || !order?.id) return null;
  if (order.uid && order.uid !== user.uid) return null;
  const defaultItem =
    catalogItem ||
    DEFAULT_CATALOG.find((d) => d.id === order.serviceId) ||
    null;
  const rawFileUrl = String(
    defaultItem?.actionUrl || 'https://drive.usercontent.google.com/download?id=1uoVDOhyzFXHxX4jzOCc37KO7rO_JVFC8&export=download&confirm=t',
  ).trim();
  const safeFileUrl = /^(\.\/assets\/|https:\/\/)/.test(rawFileUrl)
    ? normalizeDirectDownloadUrl(rawFileUrl)
    : 'https://drive.usercontent.google.com/download?id=1uoVDOhyzFXHxX4jzOCc37KO7rO_JVFC8&export=download&confirm=t';
  const isBloggerXml =
    safeFileUrl.toLowerCase().endsWith('.xml') ||
    String(defaultItem?.category || '').toLowerCase().includes('blogger');
  const deliveryFileName = isBloggerXml
    ? 'Dark-Tech-Portfolio-Blogger-Theme.xml'
    : clamp(`${slugify(order.serviceTitle || 'klorix-free-item', 'klorix-free-item')}.zip`, 120);
  const deliveryNote = isBloggerXml
    ? [
        'Your Free Blogger Portfolio Theme is now active and ready to download!',
        '',
        'How to install on Blogger:',
        '1. Click "Download / Open File" below to download Dark-Tech-Portfolio-Blogger-Theme.xml.',
        '2. Open Blogger Dashboard → Theme → click the dropdown arrow (▼) next to Customize.',
        '3. Select "Restore" → Upload the downloaded .xml file.',
        '4. Go to Layout to customize your Name, Photo, Colors, Skills, Projects, Social Links & Contact Email easily.',
      ].join('\n')
    : 'Your Free KLORIX Order is now active and ready to download! Click the attached file button below to access your template.';

  const payload = {
    status: 'delivered',
    deliveryFileUrl: safeFileUrl,
    deliveryFileName,
    deliveryNote: clamp(deliveryNote, 1500),
    updatedAt: serverTimestamp(),
  };
  await updateDoc(doc(db, 'serviceOrders', order.id), payload);
  return {
    ...order,
    status: 'delivered',
    deliveryFileUrl: safeFileUrl,
    deliveryFileName,
    deliveryNote: payload.deliveryNote,
  };
}

export function readDeliveryFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }
    const maxBytes = 240 * 1024;
    if (file.size > maxBytes) {
      reject(
        new Error(
          `File "${file.name}" is ${Math.round(file.size / 1024)} KB (direct upload max 240 KB). For larger files, paste a Google Drive / Dropbox download link in the File URL box.`,
        ),
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl.length > MAX_IMAGE_DATA_LEN) {
        reject(new Error('Encoded file exceeds limit. Please paste a Google Drive or direct download link instead.'));
        return;
      }
      resolve({ dataUrl, fileName: clamp(file.name || 'delivery-file', 160) });
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function adminSyncDefaultCatalog(existingIds = []) {
  const existingSet = new Set(existingIds);
  const missing = DEFAULT_CATALOG.filter((item) => !existingSet.has(item.id));
  if (!missing.length) return 0;

  let synced = 0;
  const chunkSize = 40;
  for (let i = 0; i < missing.length; i += chunkSize) {
    const chunk = missing.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const ref = doc(db, 'services', item.id);
      const deliverables = Array.isArray(item.deliverables)
        ? item.deliverables.slice(0, 6).map((s) => clamp(s, 40)).filter(Boolean)
        : [];
      batch.set(ref, {
        order: Math.max(0, Math.min(999, Number(item.order || 1))),
        itemType: ['service', 'tool', 'digital-product'].includes(item.itemType) ? item.itemType : 'digital-product',
        title: clamp(item.title, 100),
        category: clamp(item.category || 'General', 60),
        description: clamp(item.description, 420),
        deliverables,
        price: Math.max(0, Math.min(10000000, Number(item.price || 0))),
        billingUnit: clamp(item.billingUnit || 'Standard', 40),
        actionUrl: clamp(item.actionUrl || '', 300),
        imageUrl: clamp(item.imageUrl || '', MAX_IMAGE_DATA_LEN),
        featured: Boolean(item.featured),
        isActive: item.isActive !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      synced += 1;
    }
    await batch.commit();
  }
  return synced;
}

export async function adminSaveCatalogItem(item, existing = null, existsInFirestore = null) {
  if (!db) throw new Error('Database not ready.');
  const id = existing?.id || item.id || makeValidDocId(item.itemType === 'digital-product' ? 'prod' : item.itemType === 'tool' ? 'tool' : 'svc', item.title);
  const ref = doc(db, 'services', id);
  const deliverables = Array.isArray(item.deliverables)
    ? item.deliverables.slice(0, 6).map((s) => clamp(s, 40)).filter(Boolean)
    : String(item.deliverables || '')
        .split(',')
        .map((s) => clamp(s, 40))
        .filter(Boolean)
        .slice(0, 6);
  const payload = {
    order: Math.max(0, Math.min(999, Number(item.order || 1))),
    itemType: ['service', 'tool', 'digital-product'].includes(item.itemType) ? item.itemType : 'service',
    title: clamp(item.title || 'KLORIX Item', 100),
    category: clamp(item.category || 'General', 60),
    description: clamp(item.description || 'KLORIX Digital Service', 420),
    deliverables,
    price: Math.max(0, Math.min(10000000, Number(item.price || 0))),
    billingUnit: clamp(item.billingUnit || 'per project', 40),
    actionUrl: clamp(normalizeDirectDownloadUrl(item.actionUrl || ''), 300),
    imageUrl: clamp(item.imageUrl || '', MAX_IMAGE_DATA_LEN),
    toolHtmlCode: String(item.toolHtmlCode || '').slice(0, MAX_IMAGE_DATA_LEN),
    featured: Boolean(item.featured),
    isActive: item.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  let exists = existsInFirestore;
  if (exists === null) {
    const snap = await getDoc(ref).catch(() => null);
    exists = snap ? snap.exists() : Boolean(existing);
  }
  try {
    if (exists) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (err) {
    const rawMsg = err?.message || String(err);
    throw new Error(`[services/${id} · ${exists ? 'update' : 'create'}] ${rawMsg}`);
  }
}

export async function adminDeleteCatalogItem(id) {
  await deleteDoc(doc(db, 'services', id));
}

export async function adminSaveSlide(slideId, data, existsHint = null) {
  if (!db) throw new Error('Database not ready.');
  const id = slideId || makeValidDocId('slide', data.headline || 'hero');
  const ref = doc(db, 'heroSlides', id);
  const payload = {
    order: Math.max(0, Math.min(999, Number(data.order || 1))),
    kicker: clamp(data.kicker || 'KLORIX TECH', 80),
    headline: clamp(data.headline || 'KLORIX TECH', 140),
    description: clamp(data.description || 'Technology & Digital Innovation', 500),
    ctaLabel: clamp(data.ctaLabel || 'Explore', 40),
    ctaHref: clamp(String(data.ctaHref || '/tools').replace(/^#\//, '/'), 200),
    primaryImageUrl: clamp(data.primaryImageUrl || '', MAX_IMAGE_DATA_LEN),
    secondaryImageUrl: clamp(data.secondaryImageUrl || '', MAX_IMAGE_DATA_LEN),
    layoutStyle: ['team-pyramid', 'hex-split', 'full-feature'].includes(data.layoutStyle) ? data.layoutStyle : 'team-pyramid',
    isActive: data.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  const snap = await getDoc(ref).catch(() => null);
  const exists = snap ? snap.exists() : Boolean(existsHint);
  if (exists) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
  }
}

export async function adminDeleteSlide(slideId) {
  await deleteDoc(doc(db, 'heroSlides', slideId));
}

export async function adminSaveCertificate(data, existing = null) {
  const id = existing?.id || makeValidDocId('cert', data.certificateCode);
  const ref = doc(db, 'certificates', id);
  const payload = {
    certificateCode: clamp(data.certificateCode, 40),
    studentName: clamp(data.studentName, 80),
    courseTitle: clamp(data.courseTitle, 120),
    instructorName: clamp(data.instructorName || 'Tahasin Ahammed', 80),
    issueDate: clamp(data.issueDate || '2026', 40),
    grade: clamp(data.grade || 'A+ Distinction', 40),
    isActive: true,
    updatedAt: serverTimestamp(),
  };
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
  }
}

export async function adminDeleteCertificate(id) {
  await deleteDoc(doc(db, 'certificates', id));
}

export async function adminSavePost(data, existing = null) {
  const id = existing?.id || makeValidDocId('post', data.title);
  const ref = doc(db, 'posts', id);
  const payload = {
    title: clamp(data.title, 140),
    category: clamp(data.category || 'Announcement', 50),
    summary: clamp(data.summary || data.content, 360),
    content: clamp(data.content, 4000),
    imageUrl: clamp(data.imageUrl || '', MAX_IMAGE_DATA_LEN),
    authorName: clamp(data.authorName || 'KLORIX Admin', 80),
    readTime: clamp(data.readTime || '2 min read', 30),
    published: true,
    updatedAt: serverTimestamp(),
  };
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
  }
}

export async function adminDeletePost(id) {
  await deleteDoc(doc(db, 'posts', id));
}

export async function adminUpdateInquiryStatus(id, status) {
  await updateDoc(doc(db, 'inquiries', id), { status, updatedAt: serverTimestamp() });
}

export async function adminDeleteInquiry(id) {
  await deleteDoc(doc(db, 'inquiries', id));
}

export async function adminSaveSiteConfig(cfg) {
  const ref = doc(db, 'siteConfig', 'main');
  const snap = await getDoc(ref);
  const payload = {
    brandName: clamp(cfg.brandName || 'KLORIX', 60),
    domain: clamp(cfg.domain || 'klorixtech.com', 100),
    tagline: clamp(cfg.tagline || DEFAULT_SITE_CONFIG.tagline, 160),
    mission: clamp(cfg.mission || DEFAULT_SITE_CONFIG.mission, 600),
    logoUrl: clamp(cfg.logoUrl || DEFAULT_SITE_CONFIG.logoUrl, MAX_IMAGE_DATA_LEN),
    faviconUrl: clamp(cfg.faviconUrl || DEFAULT_SITE_CONFIG.faviconUrl, MAX_IMAGE_DATA_LEN),
    coverImageUrl: clamp(cfg.coverImageUrl || '', MAX_IMAGE_DATA_LEN),
    contactEmail: clamp(cfg.contactEmail || 'klorixtech@gmail.com', 160),
    contactLocation: clamp(cfg.contactLocation || DEFAULT_SITE_CONFIG.contactLocation, 120),
    bkashNumber: clamp(cfg.bkashNumber || DEFAULT_SITE_CONFIG.bkashNumber, 40),
    nagadNumber: clamp(cfg.nagadNumber || DEFAULT_SITE_CONFIG.nagadNumber, 40),
    rocketNumber: clamp(cfg.rocketNumber || DEFAULT_SITE_CONFIG.rocketNumber, 40),
    paymentInstructions: clamp(cfg.paymentInstructions || DEFAULT_SITE_CONFIG.paymentInstructions, 300),
    seoTitle: clamp(cfg.seoTitle ?? DEFAULT_SITE_CONFIG.seoTitle, 120),
    seoDescription: clamp(cfg.seoDescription ?? DEFAULT_SITE_CONFIG.seoDescription, 320),
    seoKeywords: clamp(cfg.seoKeywords ?? DEFAULT_SITE_CONFIG.seoKeywords, 360),
    youtubeUrl: clamp(cfg.youtubeUrl ?? DEFAULT_SITE_CONFIG.youtubeUrl, 300),
    facebookUrl: clamp(cfg.facebookUrl ?? DEFAULT_SITE_CONFIG.facebookUrl, 300),
    instagramUrl: clamp(cfg.instagramUrl ?? '', 300),
    linkedinUrl: clamp(cfg.linkedinUrl ?? '', 300),
    twitterUrl: clamp(cfg.twitterUrl ?? '', 300),
    tiktokUrl: clamp(cfg.tiktokUrl ?? '', 300),
    telegramUrl: clamp(cfg.telegramUrl ?? '', 300),
    githubUrl: clamp(cfg.githubUrl ?? '', 300),
    googleVerification: clamp(cfg.googleVerification ?? '', 120),
    whatsappNumber: clamp(cfg.whatsappNumber ?? DEFAULT_SITE_CONFIG.whatsappNumber, 40),
    whatsappMessage: clamp(cfg.whatsappMessage ?? DEFAULT_SITE_CONFIG.whatsappMessage, 300),
    whatsappLabel: clamp(cfg.whatsappLabel || DEFAULT_SITE_CONFIG.whatsappLabel, 30),
    whatsappEnabled: cfg.whatsappEnabled !== false,
    aiAutoServeEnabled: cfg.aiAutoServeEnabled !== false,
    aiAllowUserKey: cfg.aiAllowUserKey !== false,
    aiUserRequestLimit: Math.max(0, Math.min(1000, Math.round(Number(cfg.aiUserRequestLimit) || 0))),
    aiUserLimitWindow: cfg.aiUserLimitWindow === 'total' ? 'total' : 'daily',
    aiEnvPoolEnabled: cfg.aiEnvPoolEnabled !== false,
    aiReelsEnabled: cfg.aiReelsEnabled !== false,
    aiCvEnabled: cfg.aiCvEnabled !== false,
    aiDefaultModel: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'].includes(cfg.aiDefaultModel)
      ? cfg.aiDefaultModel
      : 'gemini-4-hydrogen',
    aiModerationEnabled: Boolean(cfg.aiModerationEnabled ?? (snap.exists() ? snap.data()?.aiModerationEnabled : false)),
    heroAutoPlay: cfg.heroAutoPlay !== false,
    autoApproveMembers: Boolean(cfg.autoApproveMembers),
    showDefaultRoster: false,
    updatedAt: serverTimestamp(),
  };
  if (snap.exists()) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, payload);
  }
  await invalidateAiRuntimeCache();
}

export async function invalidateAiRuntimeCache() {
  if (!auth?.currentUser) return;
  try {
    const token = await getCurrentIdToken();
    if (!token) return;
    await fetch('/api/admin/ai-cache/invalidate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Non-blocking cache refresh
  }
}

// ---------- ADMIN MULTI-KEY AI POOL & AUDIT HELPERS ----------
function cleanApiKeyInput(raw) {
  let clean = String(raw || '').trim().replace(/^['"`]+|['"`]+$/g, '');
  if (/^[A-Z0-9_]+=\s*/i.test(clean)) {
    clean = clean.replace(/^[A-Z0-9_]+=\s*/i, '').trim().replace(/^['"`]+|['"`]+$/g, '');
  }
  return clean.replace(/\s+/g, '');
}

async function fetchJsonWithAdminAuth(url, options = {}) {
  const send = async (forceRefresh) => {
    const token = await getCurrentIdToken(forceRefresh);
    const headers = {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    return fetch(url, { ...options, headers });
  };

  let resp = await send(false);
  if ((resp.status === 401 || resp.status === 403) && auth?.currentUser) {
    resp = await send(true);
  }

  const ct = String(resp.headers.get('content-type') || '').toLowerCase();
  const rawText = await resp.text().catch(() => '');
  let data = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = {};
    }
  }

  if (!ct.includes('application/json') && !Object.keys(data).length) {
    if (resp.status === 404 || rawText.trim().startsWith('<')) {
      throw new Error(
        `AI সার্ভার এন্ডপয়েন্ট (${url}) পাওয়া যায়নি (HTTP ${resp.status})। আপনি যদি স্ট্যাটিক হোস্টিংয়ে থাকেন, অনুগ্রহ করে মূল সার্ভার/Vercel বা AI Studio Preview লিংক থেকে অ্যাডমিন প্যানেল ব্যবহার করুন।`,
      );
    }
    throw new Error(`সার্ভার থেকে সঠিক রেসপন্স পাওয়া যায়নি (HTTP ${resp.status})।`);
  }

  if (!resp.ok) {
    throw new Error(data.error || `AI সার্ভার রিকোয়েস্ট ব্যর্থ হয়েছে (HTTP ${resp.status})।`);
  }

  return data;
}

export async function adminFetchAiRuntimeStatus() {
  return fetchJsonWithAdminAuth('/api/ai/status?admin=1&refresh=1', { method: 'GET' });
}

export async function adminAskWebsiteAi(message, history = []) {
  return fetchJsonWithAdminAuth('/api/ai/admin-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: String(message || '').trim(),
      history: Array.isArray(history) ? history.slice(-8) : [],
    }),
  });
}

export async function adminTestRawAiKey(apiKey) {
  if (!auth?.currentUser) throw new Error('অ্যাডমিন অ্যাকাউন্টে লগইন নেই।');
  const cleanKey = cleanApiKeyInput(apiKey);
  return fetchJsonWithAdminAuth('/api/admin/ai-keys/seal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: cleanKey, validateOnly: true }),
  });
}

export async function adminAddManagedAiKey({ label, apiKey, isDefault = false, isActive = true, note = '' }, existingKeys = []) {
  if (!db) throw new Error('Database not ready.');
  if (!auth?.currentUser) throw new Error('অ্যাডমিন লগইন সেশন পাওয়া যায়নি। পেজ রিলোড করে আবার লগইন করুন।');
  const cleanKey = cleanApiKeyInput(apiKey);

  const sealed = await fetchJsonWithAdminAuth('/api/admin/ai-keys/seal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ label, apiKey: cleanKey, isDefault: Boolean(isDefault), isActive: isActive !== false, note }),
  });
  if (!sealed?.ok) {
    throw new Error(sealed?.error || 'API Key যাচাই করা যায়নি।');
  }

  const keyId = sealed.keyId;
  const vaultRef = doc(db, 'aiRuntimeVault', 'main');
  let prevEntries = [];
  try {
    const vaultSnap = await getDoc(vaultRef);
    if (vaultSnap.exists() && Array.isArray(vaultSnap.data()?.entries)) {
      prevEntries = vaultSnap.data().entries;
    }
  } catch {
    prevEntries = [];
  }

  if (prevEntries.length >= 25) {
    throw new Error('সর্বোচ্চ ২৫টি কাস্টম API Key যুক্ত করা যাবে। অনুগ্রহ করে পুরোনো কোনো কী মুছে তারপর নতুনটি যোগ করুন।');
  }

  const nextEntries = prevEntries.map((e) => (isDefault ? { ...e, isDefault: false } : e));
  nextEntries.push({
    id: keyId,
    label: clamp(sealed.label || label || 'Gemini API Key', 80),
    cipher: sealed.cipher,
    isDefault: Boolean(isDefault),
    isActive: sealed.isActive !== false,
    models: Array.isArray(sealed.models) ? sealed.models.slice(0, 35) : [],
    ttsModels: Array.isArray(sealed.ttsModels) ? sealed.ttsModels.slice(0, 15) : [],
  });

  const batch = writeBatch(db);
  if (isDefault && Array.isArray(existingKeys)) {
    for (const k of existingKeys) {
      if (k?.id && k.isDefault) {
        batch.update(doc(db, 'adminAiKeys', k.id), {
          isDefault: false,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  batch.set(doc(db, 'adminAiKeys', keyId), {
    keyId,
    label: clamp(sealed.label || label || 'Gemini API Key', 80),
    maskedKey: clamp(sealed.maskedKey || '••••', 40),
    isDefault: Boolean(isDefault),
    isActive: sealed.isActive !== false,
    models: Array.isArray(sealed.models) ? sealed.models.slice(0, 35) : [],
    ttsModels: Array.isArray(sealed.ttsModels) ? sealed.ttsModels.slice(0, 15) : [],
    priority: isDefault ? 1 : prevEntries.length + 2,
    note: clamp(note || '', 300),
    lastStatus: 'ok',
    lastCheckedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(vaultRef, {
    version: 1,
    entries: nextEntries,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `adminAiKeys/${keyId}`);
  }
  await invalidateAiRuntimeCache();
  return sealed;
}

export async function adminToggleManagedAiKey(keyId, patch, allKeys = []) {
  if (!db || !keyId) return;
  const vaultRef = doc(db, 'aiRuntimeVault', 'main');
  const vaultSnap = await getDoc(vaultRef).catch(() => null);
  const prevEntries = vaultSnap && vaultSnap.exists() && Array.isArray(vaultSnap.data()?.entries)
    ? vaultSnap.data().entries
    : [];

  const batch = writeBatch(db);
  const keyPatch = { updatedAt: serverTimestamp() };
  if (patch.isActive !== undefined) keyPatch.isActive = Boolean(patch.isActive);
  if (patch.isDefault !== undefined) {
    keyPatch.isDefault = Boolean(patch.isDefault);
    if (patch.isDefault) {
      keyPatch.isActive = true;
      keyPatch.priority = 1;
      for (const k of allKeys) {
        if (k?.id && k.id !== keyId && k.isDefault) {
          batch.update(doc(db, 'adminAiKeys', k.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }
  batch.update(doc(db, 'adminAiKeys', keyId), keyPatch);

  if (vaultSnap && vaultSnap.exists()) {
    const nextEntries = prevEntries.map((e) => {
      if (e.id === keyId) {
        return {
          ...e,
          isActive: patch.isDefault ? true : patch.isActive !== undefined ? Boolean(patch.isActive) : e.isActive,
          isDefault: patch.isDefault !== undefined ? Boolean(patch.isDefault) : e.isDefault,
        };
      }
      return patch.isDefault ? { ...e, isDefault: false } : e;
    });
    batch.update(vaultRef, {
      entries: nextEntries,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `adminAiKeys/${keyId}`);
  }
  await invalidateAiRuntimeCache();
}

export async function adminDeleteManagedAiKey(keyId) {
  if (!db || !keyId) return;
  const vaultRef = doc(db, 'aiRuntimeVault', 'main');
  const vaultSnap = await getDoc(vaultRef).catch(() => null);
  const prevEntries = vaultSnap && vaultSnap.exists() && Array.isArray(vaultSnap.data()?.entries)
    ? vaultSnap.data().entries
    : [];

  const batch = writeBatch(db);
  batch.delete(doc(db, 'adminAiKeys', keyId));
  if (vaultSnap && vaultSnap.exists()) {
    batch.update(vaultRef, {
      entries: prevEntries.filter((e) => e.id !== keyId),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `adminAiKeys/${keyId}`);
  }
  await invalidateAiRuntimeCache();
}

export async function adminProbeAllAiKeys(keyId = 'all') {
  if (!db) throw new Error('Database not ready.');
  if (!auth?.currentUser) throw new Error('অ্যাডমিন লগইন সেশন পাওয়া যায়নি।');

  const data = await fetchJsonWithAdminAuth('/api/admin/ai-keys/probe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyId }),
  });
  if (!data?.ok) {
    throw new Error(data?.error || 'API Key প্রোব করা যায়নি।');
  }

  const results = Array.isArray(data.results) ? data.results : [];
  const customResults = results.filter((r) => !r.isEnv && r.keyId);

  if (customResults.length > 0) {
    const vaultRef = doc(db, 'aiRuntimeVault', 'main');
    const vaultSnap = await getDoc(vaultRef).catch(() => null);
    const prevEntries = vaultSnap && vaultSnap.exists() && Array.isArray(vaultSnap.data()?.entries)
      ? vaultSnap.data().entries
      : [];
    const byId = new Map(customResults.map((r) => [r.keyId, r]));

    const batch = writeBatch(db);
    for (const r of customResults) {
      batch.update(doc(db, 'adminAiKeys', r.keyId), {
        models: Array.isArray(r.models) ? r.models.slice(0, 35) : [],
        ttsModels: Array.isArray(r.ttsModels) ? r.ttsModels.slice(0, 15) : [],
        lastStatus: r.ok ? 'ok' : 'error',
        lastCheckedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (vaultSnap && vaultSnap.exists()) {
      const nextEntries = prevEntries.map((e) => {
        const hit = byId.get(e.id);
        if (!hit) return e;
        return {
          ...e,
          models: Array.isArray(hit.models) ? hit.models.slice(0, 35) : e.models,
          ttsModels: Array.isArray(hit.ttsModels) ? hit.ttsModels.slice(0, 15) : e.ttsModels,
        };
      });
      batch.update(vaultRef, {
        entries: nextEntries,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'adminAiKeys');
    }
  }

  return results;
}

export async function adminClearAiUsageEvents(events = []) {
  if (!db || !Array.isArray(events) || !events.length) return 0;
  let cleared = 0;
  for (let i = 0; i < events.length; i += 400) {
    const chunk = events.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const ev of chunk) {
      if (ev?.id) {
        batch.delete(doc(db, 'aiUsageEvents', ev.id));
        cleared += 1;
      }
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, 'delete', 'aiUsageEvents');
    }
  }
  return cleared;
}

// ---------- DYNAMIC QR CODE STUDIO (FIRESTORE PERSISTENCE & GATEWAY) ----------
const QR_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function generateQrShortCode(len = 6) {
  let out = 'kx';
  for (let i = 0; i < len; i++) {
    out += QR_CODE_ALPHABET[Math.floor(Math.random() * QR_CODE_ALPHABET.length)];
  }
  return out;
}

export function sanitizeQrShortCode(raw) {
  const clean = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 32);
  return clean.length >= 4 ? clean : '';
}

export async function saveDynamicQrCode(user, input, existingCode = null) {
  if (!user?.uid) throw new Error('QR কোড সেভ করতে আগে আপনার অ্যাকাউন্টে লগইন করুন।');
  const allowedTypes = ['url', 'text', 'whatsapp', 'phone', 'email', 'wifi', 'vcard'];
  const qrType = allowedTypes.includes(input.qrType) ? input.qrType : 'url';
  const title = clamp(input.title || 'My KLORIX QR Code', 120) || 'My KLORIX QR Code';
  const targetValue = clamp(input.targetValue || '', 2000);
  if (!targetValue) throw new Error('দয়া করে লিংক, টেক্সট বা কনটেন্ট দিন।');
  const note = clamp(input.note || '', 500);
  const autoRedirect = Boolean(input.autoRedirect);
  const styleJson = clamp(typeof input.styleJson === 'string' ? input.styleJson : JSON.stringify(input.styleJson || {}), 4000);
  const isActive = input.isActive !== false;

  if (existingCode) {
    const code = sanitizeQrShortCode(existingCode);
    if (!code) throw new Error('অবৈধ QR কোড আইডি।');
    const ref = doc(db, 'qrCodes', code);
    try {
      await updateDoc(ref, {
        title,
        qrType,
        targetValue,
        note,
        autoRedirect,
        styleJson,
        isActive,
        updatedAt: serverTimestamp(),
      });
      return { code, updated: true };
    } catch (err) {
      handleFirestoreError(err, 'update', `qrCodes/${code}`);
      throw err;
    }
  }

  let code = sanitizeQrShortCode(input.code) || generateQrShortCode(6);
  // Ensure fresh code if auto-generated
  for (let attempt = 0; attempt < 4; attempt++) {
    const ref = doc(db, 'qrCodes', code);
    try {
      const payload = {
        code,
        ownerUid: user.uid,
        ownerName: clamp(user.displayName || 'KLORIX Member', 80) || 'KLORIX Member',
        title,
        qrType,
        targetValue,
        note,
        autoRedirect,
        styleJson,
        scanCount: 0,
        isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return { code, updated: false };
    } catch (err) {
      if (!input.code && attempt < 3 && String(err?.code || '').includes('permission')) {
        code = generateQrShortCode(7);
        continue;
      }
      handleFirestoreError(err, 'create', `qrCodes/${code}`);
      throw err;
    }
  }
  throw new Error('QR কোড সেভ করা যায়নি। আবার চেষ্টা করুন।');
}

export async function fetchMyQrCodes(uid) {
  if (!uid) return [];
  try {
    const q = query(collection(db, 'qrCodes'), where('ownerUid', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const ta = a.updatedAt?.seconds || a.createdAt?.seconds || 0;
        const tb = b.updatedAt?.seconds || b.createdAt?.seconds || 0;
        return tb - ta;
      });
  } catch (err) {
    handleFirestoreError(err, 'list', 'qrCodes');
    return [];
  }
}

export async function deleteDynamicQrCode(codeId) {
  const code = sanitizeQrShortCode(codeId);
  if (!code) return;
  try {
    await deleteDoc(doc(db, 'qrCodes', code));
  } catch (err) {
    handleFirestoreError(err, 'delete', `qrCodes/${code}`);
    throw err;
  }
}

export async function fetchPublicQrCodeById(codeId) {
  const code = sanitizeQrShortCode(codeId);
  if (!code) return null;
  try {
    const snap = await getDoc(doc(db, 'qrCodes', code));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch {
    return null;
  }
}

export async function recordQrCodeScan(codeId, currentScanCount) {
  const code = sanitizeQrShortCode(codeId);
  if (!code || !auth.currentUser) return;
  try {
    const next = (Number(currentScanCount) || 0) + 1;
    await updateDoc(doc(db, 'qrCodes', code), { scanCount: next });
  } catch {
    // Non-blocking telemetry
  }
}

// ---------- FLOWRIX MOTION AUTOMATION WORKFLOW PERSISTENCE ----------
export async function fetchAutomationWorkflow(uid) {
  if (!db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, 'automationWorkflows', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch {
    return null;
  }
}

export async function saveAutomationWorkflow(user, payload) {
  if (!db || !user?.uid) throw new Error('Workflow সেভ করতে আগে লগইন করুন।');
  const ref = doc(db, 'automationWorkflows', user.uid);
  const workflowName = clamp(payload.workflowName || 'Nex8n Pipeline', 120) || 'Nex8n Pipeline';
  const configJson = String(
    typeof payload.configJson === 'string' ? payload.configJson : JSON.stringify(payload.configJson || {}),
  ).slice(0, 11800);
  const runsJson = String(
    typeof payload.runsJson === 'string' ? payload.runsJson : JSON.stringify(payload.runsJson || []),
  ).slice(0, 59000);
  const scheduleEnabled = Boolean(payload.scheduleEnabled);
  const nextRunAt = clamp(payload.nextRunAt || '', 64);
  const lastRunAt = clamp(payload.lastRunAt || '', 64);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        workflowName,
        configJson,
        runsJson,
        scheduleEnabled,
        nextRunAt,
        lastRunAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        workflowName,
        configJson,
        runsJson,
        scheduleEnabled,
        nextRunAt,
        lastRunAt,
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `automationWorkflows/${user.uid}`);
    throw err;
  }
}

// ---------- ANONYMOUS PUBLIC SITE TRAFFIC & SEO ANALYTICS ----------
export async function recordSiteVisit(payload = {}) {
  if (!db) return false;
  try {
    const now = new Date();
    const yyyy = now.getUTCFullYear();
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(now.getUTCDate()).padStart(2, '0');
    const page = clamp(payload.page || '/home', 120) || '/home';
    const source = clamp(payload.source || 'Direct', 40) || 'Direct';
    const referrerHost = clamp(payload.referrerHost || '', 100);
    const referrerUrl = clamp(payload.referrerUrl || '', 240);
    const searchQuery = clamp(payload.searchQuery || '', 120);
    const device = payload.device === 'Mobile' ? 'Mobile' : 'Desktop';
    const country = clamp(payload.country || '', 60);
    const region = clamp(payload.region || '', 80);
    const city = clamp(payload.city || '', 80);
    const locationParts = [city, region, country].filter(Boolean);
    const locationLabel = clamp(payload.locationLabel || locationParts.join(', '), 160);
    const timezone = clamp(payload.timezone || '', 60);
    const isp = clamp(payload.isp || '', 100);
    const ipMasked = clamp(payload.ipMasked || '', 48);
    const monthKey = `${yyyy}-${mm}`;
    const dayKey = `${yyyy}-${mm}-${dd}`;
    const eventId = makeValidDocId('pv', `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`);

    await setDoc(doc(db, 'siteAnalytics', eventId), {
      page,
      source,
      referrerHost,
      referrerUrl,
      searchQuery,
      device,
      country,
      region,
      city,
      locationLabel,
      timezone,
      isp,
      ipMasked,
      monthKey,
      dayKey,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

// ---------- AI AUTOMATIC CONTENT MODERATION HELPERS ----------
const ALLOWED_MODERATION_CATS = ['hate_speech', 'nsfw', 'harassment', 'spam', 'scam'];

export async function fetchAiModerationConfig() {
  if (!db) return { enabled: false, lastScanAt: '', lastScanSummary: '' };
  const snap = await getDoc(doc(db, 'adminConfig', 'aiModeration'));
  if (!snap.exists()) return { enabled: false, lastScanAt: '', lastScanSummary: '' };
  const d = snap.data() || {};
  return {
    enabled: Boolean(d.enabled),
    lastScanAt: typeof d.lastScanAt === 'string' ? d.lastScanAt : '',
    lastScanSummary: typeof d.lastScanSummary === 'string' ? d.lastScanSummary : '',
  };
}

export async function adminSaveAiModerationConfig(partial = {}, existingCfg = null) {
  if (!db) throw new Error('Database not ready.');
  const ref = doc(db, 'adminConfig', 'aiModeration');
  let base = existingCfg;
  if (!base) {
    const snap = await getDoc(ref).catch(() => null);
    base = snap && snap.exists() ? snap.data() : {};
  }
  const next = {
    enabled: typeof partial.enabled === 'boolean' ? partial.enabled : Boolean(base?.enabled),
    lastScanAt: clamp(partial.lastScanAt ?? base?.lastScanAt ?? '', 64),
    lastScanSummary: clamp(partial.lastScanSummary ?? base?.lastScanSummary ?? '', 400),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, next);

  // Mirror ONLY the public boolean into siteConfig/main so real-time user submissions
  // know whether moderation is active without exposing adminConfig/aiModeration.
  if (typeof partial.enabled === 'boolean') {
    const siteRef = doc(db, 'siteConfig', 'main');
    const siteSnap = await getDoc(siteRef).catch(() => null);
    if (siteSnap && siteSnap.exists()) {
      await updateDoc(siteRef, {
        aiModerationEnabled: next.enabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await adminSaveSiteConfig({ ...DEFAULT_SITE_CONFIG, aiModerationEnabled: next.enabled });
    }
  }
  return {
    enabled: next.enabled,
    lastScanAt: next.lastScanAt,
    lastScanSummary: next.lastScanSummary,
  };
}

export async function fetchModerationTrash() {
  if (!db) return [];
  const snap = await getDocs(query(collection(db, 'moderationTrash'), limit(100)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.trashedAt?.seconds || 0) - (a.trashedAt?.seconds || 0));
}

export async function moderateContentItems(items) {
  if (!Array.isArray(items) || !items.length) return { ok: true, results: [], flaggedCount: 0 };
  const token = await getCurrentIdToken();
  if (!token) throw new Error('Please sign in to verify content.');
  const resp = await fetch('/api/moderate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      items: items.map((it) => ({
        id: String(it.id || '').slice(0, 128),
        type: String(it.type || 'comment').slice(0, 40),
        text: String(it.text || '').slice(0, 6000),
      })),
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.ok || !Array.isArray(data?.results)) {
    throw new Error(data?.error || `Moderation check failed (HTTP ${resp.status}).`);
  }
  return data;
}

export async function moveItemToModerationTrash({
  sourceCollection,
  sourceId,
  sourceType,
  title = '',
  text = '',
  authorUid = '',
  authorName = '',
  authorEmail = '',
  category = 'harassment',
  reason = '',
  payload = {},
  detectedBy = 'realtime',
  deleteSource = false,
}) {
  if (!db) throw new Error('Database not ready.');
  const safeCollection = sourceCollection === 'posts' ? 'posts' : 'inquiries';
  const safeType = sourceType === 'post' ? 'post' : 'comment';
  const safeCat = ALLOWED_MODERATION_CATS.includes(category) ? category : 'harassment';
  const safeDetected = detectedBy === 'batch_scan' ? 'batch_scan' : 'realtime';
  const safeSourceId = clamp(sourceId || makeValidDocId(safeType, Date.now().toString(36)), 128);
  const trashId = makeValidDocId('mod', `${safeType}_${safeSourceId}_${Date.now().toString(36).slice(-4)}`);
  const payloadJson = JSON.stringify(payload || {}).slice(0, 360000);

  await setDoc(doc(db, 'moderationTrash', trashId), {
    sourceCollection: safeCollection,
    sourceId: safeSourceId,
    sourceType: safeType,
    title: clamp(title || '', 200),
    text: clamp(text || 'Flagged content', 6000),
    authorUid: clamp(authorUid || '', 128),
    authorName: clamp(authorName || 'Unknown', 120),
    authorEmail: clamp(authorEmail || '', 160),
    category: safeCat,
    reason: clamp(reason || `Flagged for ${safeCat.replace('_', ' ')}.`, 300),
    payloadJson: payloadJson.length >= 2 ? payloadJson : '{}',
    detectedBy: safeDetected,
    trashedAt: serverTimestamp(),
  });

  if (deleteSource && safeSourceId) {
    await deleteDoc(doc(db, safeCollection, safeSourceId));
  }
  return trashId;
}

export async function adminRestoreModerationTrashItem(trashItem) {
  if (!db || !trashItem?.id) throw new Error('Invalid moderation trash item.');
  let parsed = {};
  try {
    parsed = JSON.parse(String(trashItem.payloadJson || '{}')) || {};
  } catch {
    parsed = {};
  }
  const sourceCollection = trashItem.sourceCollection === 'posts' ? 'posts' : 'inquiries';
  const targetId = makeValidDocId(
    sourceCollection === 'posts' ? 'post' : 'inq',
    trashItem.sourceId || trashItem.id,
  );

  if (sourceCollection === 'posts') {
    const content = clamp(parsed.content || trashItem.text || 'Restored post', 4000);
    await setDoc(doc(db, 'posts', targetId), {
      title: clamp(parsed.title || trashItem.title || 'Restored Announcement', 140),
      category: clamp(parsed.category || 'Announcement', 50),
      summary: clamp(parsed.summary || content, 360),
      content,
      imageUrl: clamp(parsed.imageUrl || '', MAX_IMAGE_DATA_LEN),
      authorName: clamp(parsed.authorName || trashItem.authorName || 'KLORIX Admin', 80),
      readTime: clamp(parsed.readTime || '2 min read', 30),
      published: parsed.published !== false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const message = clamp(parsed.message || trashItem.text || 'Restored message', 1500);
    const safeMsg = message.length >= 5 ? message : `${message} (restored)`;
    const senderUid = String(parsed.senderUid || trashItem.authorUid || auth?.currentUser?.uid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'restored_user';
    const docPayload = {
      senderUid,
      name: clamp(parsed.name || trashItem.authorName || 'Client', 100),
      email: clamp(parsed.email || trashItem.authorEmail || 'client@klorixtech.com', 160),
      serviceType: clamp(parsed.serviceType || 'General Inquiry', 100),
      message: clamp(safeMsg, 1500),
      status: ['new', 'reviewed', 'resolved'].includes(parsed.status) ? parsed.status : 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof parsed.adminReply === 'string' && parsed.adminReply.trim()) {
      docPayload.adminReply = clamp(parsed.adminReply, 1500);
    }
    if (typeof parsed.repliedBy === 'string' && parsed.repliedBy.trim()) {
      docPayload.repliedBy = clamp(parsed.repliedBy, 80);
    }
    await setDoc(doc(db, 'inquiries', targetId), docPayload);
  }

  await deleteDoc(doc(db, 'moderationTrash', trashItem.id));
}

export async function adminDeleteModerationTrashItem(trashId) {
  if (!db || !trashId) throw new Error('Invalid moderation trash item.');
  await deleteDoc(doc(db, 'moderationTrash', trashId));
}

