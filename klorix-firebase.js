// KLORIX TECH — Safe Firebase v10 Modular CDN Data & Auth Layer
// Works natively on GitHub Pages, Vercel, and Vite with zero build step.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  reauthenticateWithPopup,
  onAuthStateChanged,
  signOut,
  deleteUser,
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
  getFirestore,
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
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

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
  db = getFirestore(app, FIRESTORE_DB_ID);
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

          // Iteratively shrink if still above Firestore string limit
          let scale = 0.85;
          let q = quality - 0.1;
          let attempts = 0;
          while (dataUrl.length > 325000 && attempts < 6) {
            w = Math.max(240, Math.round(w * scale));
            h = Math.max(240, Math.round(h * scale));
            q = Math.max(0.45, q - 0.08);
            const fallbackMime = dataUrl.startsWith('data:image/webp')
              ? 'image/webp'
              : preserveAlpha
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
  domain: 'klorixtech.sites.bd',
  tagline: 'Knowledge. Logic. Optimization. Research. Innovation. eXperience.',
  mission:
    'A high-tech digital agency specializing in digital marketing, graphic design, video editing, web programming, AI agents, and premium digital tools.',
  logoUrl: './assets/aistudio/Logo_3bc2080d.png',
  faviconUrl: './assets/aistudio/KLogo_8b62477f.png',
  coverImageUrl: '',
  contactEmail: 'klorixtech@gmail.com',
  contactLocation: 'Comilla & Dhaka, Bangladesh · Global Remote',
  bkashNumber: '+880 1838 403958',
  nagadNumber: '+880 1838 403958',
  rocketNumber: '+880 1838 403958',
  paymentInstructions: 'Send Money (Personal) to the number above and enter your Transaction ID (TrxID) below. Admin will verify and confirm your order.',
  heroAutoPlay: true,
  autoApproveMembers: false,
  showDefaultRoster: false,
};

export const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide_hero_main',
    order: 1,
    kicker: 'KLORIX TECH · DIGITAL AGENCY & INNOVATION LAB',
    headline: 'Digital & Innovation Technology for the Future',
    description:
      'We engineer digital marketing systems, distinctive graphic branding, high-retention video editing, custom web software, AI automation, and verified digital products.',
    ctaLabel: 'Explore Tools',
    ctaHref: '#/tools',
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
    ctaHref: '#/services',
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
    ctaHref: '#/products',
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
  ctaHref: '#/dashboard',
  primaryImageUrl: '',
  secondaryImageUrl: '',
  layoutStyle: 'full-feature',
  isActive: true,
};

// Strictly separated: Services | Tools (External Top + In-House Below) | Digital Products (Rich storefront w/ pagination)
export const DEFAULT_CATALOG = [
  // === AGENCY SERVICES ===
  {
    id: 'svc_digital_marketing',
    order: 1,
    itemType: 'service',
    title: 'Digital Marketing & Performance Growth',
    category: 'Digital Marketing',
    description:
      'Full-funnel Meta & Google paid ads, social media growth campaigns, technical SEO, Google Search Console & GA4 analytics setup built for measurable revenue.',
    deliverables: ['Meta & Google Ads', 'Technical SEO', 'Social Growth', 'GA4 Reporting'],
    price: 4500,
    billingUnit: 'per campaign',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_graphic_design',
    order: 2,
    itemType: 'service',
    title: 'Graphic Design & Brand Identity',
    category: 'Graphic Design',
    description:
      'High-impact brand logos, campaign banners, social creative packs, UI/UX interfaces, packaging, and print-ready corporate identity kits.',
    deliverables: ['Brand Logo & Kit', 'Social Creatives', 'UI/UX Design', 'Source Files'],
    price: 2500,
    billingUnit: 'per brand kit',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_video_editing',
    order: 3,
    itemType: 'service',
    title: 'Video Editing & Motion Production',
    category: 'Video Editing',
    description:
      'High-retention Reels, YouTube edits, commercial promo ads, dynamic captions, color grading, and motion graphics tailored for modern brands.',
    deliverables: ['Reels & Shorts', 'Commercial Ads', 'Motion Graphics', 'Color Grading'],
    price: 3500,
    billingUnit: 'per package',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'svc_web_programming',
    order: 4,
    itemType: 'service',
    title: 'Custom Web Programming & AI Automation',
    category: 'Web & AI Engineering',
    description:
      'Full-stack business websites, SaaS dashboards, e-commerce stores, and Python AI automation pipelines engineered for speed and scale.',
    deliverables: ['Custom Websites', 'Admin Dashboards', 'Python AI Bots'],
    price: 12000,
    billingUnit: 'per project',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_seo_audit',
    order: 5,
    itemType: 'service',
    title: 'Technical SEO & Google Ranking Sprint',
    category: 'Digital Marketing',
    description:
      'Complete website speed tuning, Search Console indexing fixes, schema markup, keyword architecture, and local Bangladesh & global SEO.',
    deliverables: ['Speed Optimization', 'Schema Markup', 'Keyword Map', 'GSC Fixes'],
    price: 3000,
    billingUnit: 'per site',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'svc_social_retainer',
    order: 6,
    itemType: 'service',
    title: 'Monthly Social Media & Content Management',
    category: 'Digital Marketing',
    description:
      'End-to-end monthly creative calendar with branded static posts, short-form reels, copywriting, and page engagement optimization.',
    deliverables: ['16 Branded Posts', '6 Edited Reels', 'Ad Monitoring', 'Monthly Report'],
    price: 8500,
    billingUnit: 'per month',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },

  // === TOOLS: EXTERNAL PREMIUM PLATFORMS (Separate Domain / Account / Payment) ===
  {
    id: 'tool_ext_klorix_panel',
    order: 10,
    itemType: 'tool',
    title: 'Klorix Panel',
    category: 'External Premium',
    description:
      'Dedicated external client & SMM campaign management platform with its own account portal, automated order tracking, and independent billing.',
    deliverables: ['Separate Account', 'Live Order Sync', 'External Billing'],
    price: 0,
    billingUnit: 'External Platform',
    actionUrl: 'https://klorixtech.sites.bd',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_ext_klorix_stock',
    order: 11,
    itemType: 'tool',
    title: 'Klorix Stock',
    category: 'External Premium',
    description:
      'External commercial creative stock platform hosting curated templates, vector packs, and media assets with standalone account checkout.',
    deliverables: ['Separate Portal', 'Commercial Assets', 'Instant Downloads'],
    price: 0,
    billingUnit: 'External Platform',
    actionUrl: 'https://klorixtech.sites.bd',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_ext_ai_studio',
    order: 12,
    itemType: 'tool',
    title: 'Klorix Cloud Automation Hub',
    category: 'External Premium',
    description:
      'Standalone external automation & workflow deployment portal designed for agencies running scheduled marketing and AI tasks.',
    deliverables: ['Dedicated Server', 'Separate Login', 'API Webhooks'],
    price: 0,
    billingUnit: 'External Platform',
    actionUrl: 'https://klorixtech.sites.bd',
    imageUrl: '',
    featured: false,
    isActive: true,
  },

  // === TOOLS: IN-HOUSE KLORIX WALLET TOOLS ===
  {
    id: 'tool_inhouse_cv_maker',
    order: 20,
    itemType: 'tool',
    title: 'KLORIX CV & Resume Maker',
    category: 'In-House Tool',
    description:
      'Build ATS-ready resumes and creative CVs directly inside KLORIX with live preview and instant PDF export using your wallet pass.',
    deliverables: ['Live CV Builder', 'ATS Layouts', 'PDF Export'],
    price: 150,
    billingUnit: '30 Days',
    actionUrl: 'builtin:cv',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_qr_studio',
    order: 21,
    itemType: 'tool',
    title: 'KLORIX QR Code Studio',
    category: 'In-House Tool',
    description:
      'Generate crisp high-resolution QR codes for websites, WhatsApp cards, menus, and payment links right inside your browser.',
    deliverables: ['Instant QR', 'High-Res PNG', 'Custom Target'],
    price: 100,
    billingUnit: '30 Days',
    actionUrl: 'builtin:qr',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'tool_inhouse_seo_kit',
    order: 22,
    itemType: 'tool',
    title: 'KLORIX SEO & Ad ROAS Toolkit',
    category: 'In-House Tool',
    description:
      'Complete keyword audit tracker, Google Search Console checklist, and Meta Ads return-on-spend calculator built for digital marketers.',
    deliverables: ['SEO Checklist', 'ROAS Calculator', 'Audit Templates'],
    price: 500,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },

  // === DIGITAL PRODUCTS (Canva, AI Pro, Software — 10 items for crisp 4-5/row + Pagination) ===
  {
    id: 'prod_canva_pro',
    order: 30,
    itemType: 'digital-product',
    title: 'Canva Pro Team Access',
    category: 'Canva',
    description:
      'Verified Canva Pro invite on your own email with background remover, premium fonts, magic resize, brand kits, and full commercial template library.',
    deliverables: ['Own Email Invite', 'All Pro Templates', 'Brand Kit', 'Support'],
    price: 250,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_canva_yearly',
    order: 31,
    itemType: 'digital-product',
    title: 'Canva Pro Annual Plan',
    category: 'Canva',
    description:
      'Full 12-month Canva Pro access delivered directly to your personal email with uninterrupted team replacement warranty and Magic Studio.',
    deliverables: ['12 Months Access', 'Magic Studio', 'Replacement Guarantee'],
    price: 990,
    billingUnit: '1 Year',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_ai_pro_pack',
    order: 32,
    itemType: 'digital-product',
    title: 'AI Pro Workspace Subscription',
    category: 'AI Pro',
    description:
      'Managed access to flagship AI writing, image generation, coding, and productivity models with priority onboarding and prompt playbooks.',
    deliverables: ['Pro Model Access', 'Prompt Library', 'Fast Delivery'],
    price: 950,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_chatgpt_plus',
    order: 33,
    itemType: 'digital-product',
    title: 'AI Chat & Coding Pro Seat',
    category: 'AI Pro',
    description:
      'High-speed reasoning, code generation, document analysis, and custom workflow assistants with dedicated KLORIX technical support.',
    deliverables: ['Priority Reasoning', 'File Analysis', '24h Support'],
    price: 850,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_capcut_pro',
    order: 34,
    itemType: 'digital-product',
    title: 'CapCut Pro Video Suite',
    category: 'Software',
    description:
      'Unlock pro transitions, auto-captions, cloud sync, commercial audio, and watermark-free 4K exports across desktop and mobile.',
    deliverables: ['4K Export', 'Auto Captions', 'Desktop & Mobile'],
    price: 490,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: true,
    isActive: true,
  },
  {
    id: 'prod_software_bundle',
    order: 35,
    itemType: 'digital-product',
    title: 'Licensed Office & Productivity Suite',
    category: 'Software',
    description:
      'Genuine desktop productivity and office software activation key with official setup guide and remote activation assistance.',
    deliverables: ['Genuine Key', 'Install Guide', 'Priority Support'],
    price: 1200,
    billingUnit: '1 Year',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_adobe_assets',
    order: 36,
    itemType: 'digital-product',
    title: 'Creative Design & Vector Pack',
    category: 'Software',
    description:
      'Curated agency-grade PSD mockups, social media templates, LUTs, typography kits, and icon packs ready for client commercial work.',
    deliverables: ['500+ PSD/AI Files', 'Cinema LUTs', 'Commercial License'],
    price: 650,
    billingUnit: 'Lifetime',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_grammarly_pro',
    order: 37,
    itemType: 'digital-product',
    title: 'Grammarly Premium Writing Plan',
    category: 'AI Pro',
    description:
      'Advanced tone rewriting, plagiarism checker, clarity suggestions, and professional email polishing for freelancers and students.',
    deliverables: ['Tone Rewrite', 'Plagiarism Check', 'Browser Extension'],
    price: 380,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_envato_pass',
    order: 38,
    itemType: 'digital-product',
    title: 'Stock Media & Template Pass',
    category: 'Canva',
    description:
      'Access high-resolution stock videos, motion templates, presentation decks, and audio tracks for agency and YouTube creators.',
    deliverables: ['Stock Video', 'Motion Templates', 'Audio FX'],
    price: 550,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_win_license',
    order: 39,
    itemType: 'digital-product',
    title: 'Windows 11 Pro Digital License',
    category: 'Software',
    description:
      'Official retail digital activation key for Windows 11 Pro with lifetime motherboard binding and guided activation support.',
    deliverables: ['Retail Key', 'Instant Delivery', 'Lifetime Activation'],
    price: 900,
    billingUnit: 'Lifetime',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_ai_voice_studio',
    order: 40,
    itemType: 'digital-product',
    title: 'AI Voiceover & Dubbing Pro',
    category: 'AI Pro',
    description:
      'Realistic Bangla and English studio voice synthesis for Reels, explainers, and YouTube automation channels.',
    deliverables: ['Bangla & English', 'Studio Audio', 'Fast Activation'],
    price: 750,
    billingUnit: '1 Month',
    actionUrl: '',
    imageUrl: '',
    featured: false,
    isActive: true,
  },
  {
    id: 'prod_vpn_pro',
    order: 41,
    itemType: 'digital-product',
    title: 'High-Speed Security VPN Pro',
    category: 'Software',
    description:
      'Encrypted multi-device VPN subscription for secure remote work, global ad testing, and private browsing.',
    deliverables: ['Multi-Device', 'High Speed', 'Global Nodes'],
    price: 420,
    billingUnit: '1 Month',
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
export async function signInWithGoogle() {
  if (!auth || !googleProvider) throw new Error('Firebase Auth unavailable');
  return signInWithPopup(auth, googleProvider);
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
  const email = clamp(user.email || 'user@klorixtech.sites.bd', 160);
  const displayName = clamp(user.displayName || email.split('@')[0] || 'KLORIX User', 80);
  const defaultPhoto = clamp(user.photoURL || '', MAX_IMAGE_DATA_LEN);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const created = {
        uid: user.uid,
        email,
        displayName,
        authProvider: 'google',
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
      authProvider: 'google',
      lastLoginAt: serverTimestamp(),
    });
    return { ...existing, displayName: existing.displayName || displayName, email, photoUrl: preservedPhoto };
  } catch (err) {
    console.warn('syncUserAccount notice:', err);
    return { uid: user.uid, email, displayName, photoUrl: defaultPhoto };
  }
}

export async function updateUserAccountSettings(user, updates = {}) {
  if (!db || !user) throw new Error('Sign in required');
  const ref = doc(db, 'userAccounts', user.uid);
  const payload = {
    email: clamp(user.email || 'user@klorixtech.sites.bd', 160),
    authProvider: 'google',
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
    const email = clamp(user.email || 'user@klorixtech.sites.bd', 160);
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
  };
  if (!db) return result;

  try {
    const [cfgSnap, slideSnap, svcSnap, memSnap, certSnap, postSnap] = await Promise.all([
      getDoc(doc(db, 'siteConfig', 'main')).catch(() => null),
      getDocs(query(collection(db, 'heroSlides'), where('isActive', '==', true), limit(20))).catch(() => null),
      getDocs(query(collection(db, 'services'), where('isActive', '==', true), limit(80))).catch(() => null),
      getDocs(query(collection(db, 'publicMembers'), where('status', '==', 'approved'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'certificates'), where('isActive', '==', true), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'posts'), where('published', '==', true), limit(20))).catch(() => null),
    ]);

    if (cfgSnap && cfgSnap.exists()) {
      result.siteConfig = { ...DEFAULT_SITE_CONFIG, ...cfgSnap.data() };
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
      result.catalog = svcSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    if (memSnap && !memSnap.empty) {
      result.members = memSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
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
  const email = clamp(user.email || 'client@klorixtech.sites.bd', 160);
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

  const email = clamp(user.email || 'client@klorixtech.sites.bd', 160);
  const name = clamp(user.displayName || email.split('@')[0] || 'Client', 80);
  const batch = writeBatch(db);
  const createdIds = [];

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
      requirements: clamp(requirements || `Duration / Plan: ${item.billingUnit || 'Standard'}`, 1000),
      paymentMethod: paymentMode === 'direct' ? directMethod : 'KLORIX Wallet',
      transactionId: paymentMode === 'direct' ? directTrx : orderId,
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
  const displayName = clamp(input.displayName || existing?.displayName || 'KLORIX Member', 80);
  const slug = slugify(input.portfolioSlug || existing?.portfolioSlug || displayName, `member-${uid.slice(0, 6)}`);
  const base = {
    portfolioSlug: clamp(slug, 80),
    displayName,
    roleTitle: clamp(input.roleTitle || existing?.roleTitle || 'KLORIX Specialist', 100),
    department: clamp(input.department || existing?.department || 'Digital Marketing', 60),
    bio: clamp(input.bio ?? existing?.bio ?? '', 800),
    avatarUrl: clamp(input.avatarUrl ?? existing?.avatarUrl ?? '', MAX_IMAGE_DATA_LEN),
    coverAccent: ['cyan', 'orange', 'blue'].includes(input.coverAccent) ? input.coverAccent : (existing?.coverAccent || 'cyan'),
    skills: Array.isArray(input.skills) ? input.skills.slice(0, 12).map((s) => clamp(s, 40)).filter(Boolean) : (existing?.skills || []),
    publicEmail: clamp(input.publicEmail ?? existing?.publicEmail ?? '', 160),
    publicPhone: clamp(input.publicPhone ?? existing?.publicPhone ?? '', 40),
    location: clamp(input.location ?? existing?.location ?? 'Bangladesh', 100),
    birthDate: clamp(input.birthDate ?? existing?.birthDate ?? '', 40),
    bloodGroup: clamp(input.bloodGroup ?? existing?.bloodGroup ?? '', 16),
    languages: Array.isArray(input.languages) ? input.languages.slice(0, 6).map((s) => clamp(s, 40)).filter(Boolean) : (existing?.languages || ['Bengali (Native)', 'English']),
    portfolioUrl: clamp(input.portfolioUrl ?? existing?.portfolioUrl ?? '', 300),
    githubUrl: clamp(input.githubUrl ?? existing?.githubUrl ?? '', 300),
    linkedinUrl: clamp(input.linkedinUrl ?? existing?.linkedinUrl ?? '', 300),
    facebookUrl: clamp(input.facebookUrl ?? existing?.facebookUrl ?? '', 300),
    instagramUrl: clamp(input.instagramUrl ?? existing?.instagramUrl ?? '', 300),
    behanceUrl: clamp(input.behanceUrl ?? existing?.behanceUrl ?? '', 300),
    fiverrUrl: clamp(input.fiverrUrl ?? existing?.fiverrUrl ?? '', 300),
    upworkUrl: clamp(input.upworkUrl ?? existing?.upworkUrl ?? '', 300),
    portfolioStats: Array.isArray(input.portfolioStats) ? input.portfolioStats.slice(0, 6) : (existing?.portfolioStats || []),
    portfolioProjects: Array.isArray(input.portfolioProjects) ? input.portfolioProjects.slice(0, 12) : (existing?.portfolioProjects || []),
    portfolioTimeline: Array.isArray(input.portfolioTimeline) ? input.portfolioTimeline.slice(0, 8) : (existing?.portfolioTimeline || []),
    portfolioCerts: Array.isArray(input.portfolioCerts) ? input.portfolioCerts.slice(0, 8) : (existing?.portfolioCerts || []),
    updatedAt: serverTimestamp(),
  };

  if (isAdminOp || !existing) {
    base.isAdminMember = Boolean(input.isAdminMember ?? existing?.isAdminMember ?? false);
    base.memberTier = ['core', 'community'].includes(input.memberTier) ? input.memberTier : (existing?.memberTier || 'core');
    base.status = ['pending', 'approved', 'suspended'].includes(input.status) ? input.status : (existing?.status || 'approved');
    base.canCustomize = Boolean(input.canCustomize ?? existing?.canCustomize ?? true);
    base.featured = Boolean(input.featured ?? existing?.featured ?? (base.memberTier === 'core'));
    base.sortOrder = Math.max(0, Math.min(9999, Number(input.sortOrder ?? existing?.sortOrder ?? 10)));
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
  const payload = buildPublicMemberDoc(user.uid, input, existing, isAdminUser);
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, payload);
  }
}

// ---------- ADMIN CRUD OPERATIONS ----------
export async function fetchAdminBundle() {
  if (!db) return null;
  const [usersSnap, adminsSnap, membersSnap, walletsSnap, txSnap, ordersSnap, svcSnap, certSnap, postSnap, inqSnap, slidesSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'userAccounts'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'admins'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'publicMembers'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'wallets'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'walletTransactions'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'serviceOrders'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'services'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'certificates'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'posts'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'inquiries'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'heroSlides'), limit(20))).catch(() => null),
    ]);

  const toArr = (snap) => (snap ? snap.docs.map((d) => ({ id: d.id, ...d.data() })) : []);
  return {
    users: toArr(usersSnap),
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
  const ref = doc(db, 'publicMembers', uid);
  const payload = buildPublicMemberDoc(uid, input, existing, true);
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, payload);
  }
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
      email: clamp(tx.userEmail || 'client@klorixtech.sites.bd', 160),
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

export async function adminSaveCatalogItem(item, existing = null) {
  const id = existing?.id || makeValidDocId(item.itemType === 'digital-product' ? 'prod' : item.itemType === 'tool' ? 'tool' : 'svc', item.title);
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
    title: clamp(item.title, 100),
    category: clamp(item.category || 'General', 60),
    description: clamp(item.description, 420),
    deliverables,
    price: Math.max(0, Math.min(10000000, Number(item.price || 0))),
    billingUnit: clamp(item.billingUnit || 'per project', 40),
    actionUrl: clamp(item.actionUrl || '', 300),
    imageUrl: clamp(item.imageUrl || '', MAX_IMAGE_DATA_LEN),
    featured: Boolean(item.featured),
    isActive: item.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  if (existing) {
    await updateDoc(ref, payload);
  } else {
    await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
  }
}

export async function adminDeleteCatalogItem(id) {
  await deleteDoc(doc(db, 'services', id));
}

export async function adminSaveSlide(slideId, data, exists = false) {
  const id = slideId || makeValidDocId('slide', data.headline || 'hero');
  const ref = doc(db, 'heroSlides', id);
  const payload = {
    order: Math.max(0, Math.min(999, Number(data.order || 1))),
    kicker: clamp(data.kicker || 'KLORIX TECH', 80),
    headline: clamp(data.headline || 'KLORIX TECH', 140),
    description: clamp(data.description || 'Technology & Digital Innovation', 500),
    ctaLabel: clamp(data.ctaLabel || 'Explore', 40),
    ctaHref: clamp(data.ctaHref || '#/tools', 200),
    primaryImageUrl: clamp(data.primaryImageUrl || '', MAX_IMAGE_DATA_LEN),
    secondaryImageUrl: clamp(data.secondaryImageUrl || '', MAX_IMAGE_DATA_LEN),
    layoutStyle: ['team-pyramid', 'hex-split', 'full-feature'].includes(data.layoutStyle) ? data.layoutStyle : 'team-pyramid',
    isActive: data.isActive !== false,
    updatedAt: serverTimestamp(),
  };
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
    domain: clamp(cfg.domain || 'klorixtech.sites.bd', 100),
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
}
