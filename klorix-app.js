// KLORIX TECH — Main Application Controller, Dual-Theme Engine, Cart, Dual-Payment Checkout & SPA Router

import {
  DEFAULT_CATALOG,
  DEFAULT_CERTIFICATES,
  DEFAULT_HERO_SLIDE,
  DEFAULT_HERO_SLIDES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_TOOLS_BANNER,
  adminApproveDeposit,
  adminBatchUpdateMembers,
  adminDeleteCatalogItem,
  adminDeleteCertificate,
  adminDeleteInquiry,
  adminDeletePost,
  adminDeleteSlide,
  adminGrantRole,
  adminLinkAccountToMemberProfile,
  adminManualCredit,
  adminRejectDeposit,
  adminRemoveMember,
  adminResetUserAiCvQuota,
  adminRevokeRole,
  adminSaveCatalogItem,
  adminSaveCertificate,
  adminSaveMember,
  adminSaveOrderDelivery,
  adminSavePost,
  adminSaveSiteConfig,
  adminSaveSlide,
  adminSyncDefaultCatalog,
  adminUpdateInquiryStatus,
  adminUpdateOrderStatus,
  adminUpdateUserAccount,
  buildWhatsAppHref,
  checkIsAdmin,
  compressImageFile,
  deleteOwnAccount,
  extractPaletteFromImage,
  fetchAdminBundle,
  fetchOrInitWallet,
  fetchPublicBundle,
  fetchUserDashboardData,
  makeValidDocId,
  memberClaimOrder,
  placeOrderCheckout,
  readDeliveryFile,
  replyToInquiry,
  saveOwnPortfolio,
  signInWithGoogle,
  signOutUser,
  submitContactInquiry,
  submitRechargeRequest,
  subscribeAuth,
  syncUserAccount,
  testFirestoreConnection,
  updateUserAccountSettings,
  updateUserProfilePhoto,
} from './klorix-firebase.js?v=20261213f';
import {
  esc,
  hasUnlockedToolAccess,
  renderCertificatesPage,
  renderCheckoutPage,
  renderHomeView,
  renderMemberPortfolioView,
  renderMembersPage,
  renderPrivacyPage,
  renderProductDetailPage,
  renderProductsPage,
  renderServicesPage,
  renderTermsPage,
  renderToolWorkspacePage,
  renderToolsPage,
  resolveHeroSquadSlots,
} from './klorix-views-public.js?v=20261213f';
import {
  renderAdminView,
  renderDashboardView,
  renderSettingsPage,
  renderStudioView,
} from './klorix-views-workspace.js?v=20261213f';
import { mountCvMakerStudio, unmountCvMakerStudio } from './klorix-cv-maker.js?v=20261213f';
import { mountReelsMakerStudio, unmountReelsMakerStudio } from './klorix-reels-maker.js?v=20261213f';

function getInitialTheme() {
  try {
    return localStorage.getItem('klorix_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function getInitialAccent() {
  try {
    const v = localStorage.getItem('klorix_accent') || 'cyan';
    return ['cyan', 'indigo', 'emerald', 'orange'].includes(v) ? v : 'cyan';
  } catch {
    return 'cyan';
  }
}

function getInitialCircuitMode() {
  try {
    const v = localStorage.getItem('klorix_circuit') || 'animated';
    return ['animated', 'static', 'off'].includes(v) ? v : 'animated';
  } catch {
    return 'animated';
  }
}

function loadSavedCart() {
  try {
    const raw = localStorage.getItem('klorix_cart');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCart(cart) {
  try {
    localStorage.setItem('klorix_cart', JSON.stringify(cart));
  } catch {
    // Ignore storage quota issues
  }
}

function loadCachedHeroMembers() {
  try {
    const raw = localStorage.getItem('klorix_hero_members_v1');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistHeroMembersCache(members) {
  try {
    const heroOnly = (members || [])
      .filter((m) => m && m.featured === true && Boolean(String(m.heroPhotoUrl || m.avatarUrl || '').trim()))
      .map((m) => ({
        uid: m.uid,
        portfolioSlug: m.portfolioSlug || '',
        displayName: m.displayName || '',
        roleTitle: m.roleTitle || '',
        avatarUrl: m.avatarUrl || '',
        heroPhotoUrl: m.heroPhotoUrl || '',
        featured: true,
        sortOrder: m.sortOrder ?? 10,
        heroSlot: m.heroSlot || 'auto',
        heroScale: m.heroScale ?? 100,
        heroOffsetY: m.heroOffsetY ?? 0,
        heroFlip: Boolean(m.heroFlip),
        memberTier: m.memberTier || 'core',
        status: 'approved',
      }));
    localStorage.setItem('klorix_hero_members_v1', JSON.stringify(heroOnly));
  } catch {
    // Ignore storage quota limits gracefully
  }
}

const state = {
  view: 'home',
  theme: getInitialTheme(),
  accentColor: getInitialAccent(),
  circuitMode: getInitialCircuitMode(),
  settingsTab: 'profile',
  portfolioSlug: null,
  portfolioTheme: 'dark',
  portfolioThemeOverride: false,
  portfolioColorCache: {},
  adminEditMemberUid: null,
  toolId: null,
  pendingToolId: null,
  kwTool: {
    topic: '',
    results: [],
    intentFilter: 'All',
    searchFilter: '',
  },
  productId: null,
  productsPage: 1,
  productsCategory: 'All',
  productsSearch: '',
  servicesPage: 1,
  cart: loadSavedCart(),
  checkoutMode: 'wallet', // 'wallet' | 'direct'
  pendingCheckoutItems: [],
  dashTab: 'overview',
  adminTab: 'users',
  adminEditCatalogId: null,
  adminCatalogSearch: '',
  adminCatalogFilter: 'all',
  certQuery: '',
  certVerifiedSubmitted: false,
  deleteConfirmOpen: false,
  user: null,
  userAccount: null,
  isAdmin: false,
  wallet: { balance: 0, totalDeposited: 0, totalSpent: 0 },
  orders: [],
  transactions: [],
  inquiries: [],
  teamOrders: [],
  teamInquiries: [],
  ownMember: null,
  siteConfig: { ...DEFAULT_SITE_CONFIG },
  heroSlides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
  heroSlide: { ...DEFAULT_HERO_SLIDE },
  heroSlideIndex: 0,
  toolsBanner: { ...DEFAULT_TOOLS_BANNER },
  catalog: [...DEFAULT_CATALOG],
  members: loadCachedHeroMembers(),
  certificates: [...DEFAULT_CERTIFICATES],
  posts: [],
  adminData: null,
  didInitialAuthRedirect: false,
};

let heroAutoTimer = null;

function applyTheme(nextTheme) {
  const mode = nextTheme === 'dark' ? 'dark' : 'light';
  state.theme = mode;
  document.documentElement.classList.toggle('dark', mode === 'dark');
  try {
    localStorage.setItem('klorix_theme', mode);
  } catch {
    // Ignore
  }
}

function applyAccentColor(nextAccent) {
  const acc = ['cyan', 'indigo', 'emerald', 'orange'].includes(nextAccent) ? nextAccent : 'cyan';
  state.accentColor = acc;
  if (acc === 'cyan') document.documentElement.removeAttribute('data-accent');
  else document.documentElement.setAttribute('data-accent', acc);
  try {
    localStorage.setItem('klorix_accent', acc);
  } catch {
    // Ignore
  }
}

function applyCircuitMode(nextMode) {
  const cm = ['animated', 'static', 'off'].includes(nextMode) ? nextMode : 'animated';
  state.circuitMode = cm;
  if (cm === 'animated') document.documentElement.removeAttribute('data-circuit');
  else document.documentElement.setAttribute('data-circuit', cm);
  try {
    localStorage.setItem('klorix_circuit', cm);
  } catch {
    // Ignore
  }
}

function syncHeroAutoPlay() {
  if (heroAutoTimer) {
    window.clearInterval(heroAutoTimer);
    heroAutoTimer = null;
  }
  if (state.view !== 'home') return;
  if (state.siteConfig.heroAutoPlay === false) return;
  if (!Array.isArray(state.heroSlides) || state.heroSlides.length <= 1) return;

  heroAutoTimer = window.setInterval(() => {
    if (state.view !== 'home') return;
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) {
      return;
    }
    const sec = document.getElementById('hero-slider-section');
    if (sec && sec.matches(':hover')) return;
    state.heroSlideIndex = (state.heroSlideIndex + 1) % state.heroSlides.length;
    render();
  }, 6000);
}

function refreshIcons() {
  try {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  } catch {
    // No-op if offline
  }
}

function parseRoute() {
  const hash = (window.location.hash || '#/home').replace(/^#\/?/, '');
  const [route, param] = hash.split('/');
  const clean = (route || 'home').toLowerCase();
  if (clean === 'portfolio' && param) {
    const nextSlug = decodeURIComponent(param);
    if (state.portfolioSlug !== nextSlug) {
      state.portfolioThemeOverride = false;
    }
    state.view = 'portfolio';
    state.portfolioSlug = nextSlug;
    state.productId = null;
    state.toolId = null;
    return;
  }
  if (clean === 'product' && param) {
    state.view = 'product';
    state.productId = decodeURIComponent(param);
    state.portfolioSlug = null;
    state.toolId = null;
    return;
  }
  if (clean === 'tool' && param) {
    state.view = 'tool';
    state.toolId = decodeURIComponent(param);
    state.portfolioSlug = null;
    state.productId = null;
    return;
  }
  if (clean === 'studio') {
    state.view = 'studio';
    state.adminEditMemberUid = param ? decodeURIComponent(param) : null;
    state.portfolioSlug = null;
    state.productId = null;
    state.toolId = null;
    return;
  }
  const allowed = [
    'home',
    'services',
    'tools',
    'products',
    'checkout',
    'members',
    'certificates',
    'dashboard',
    'studio',
    'admin',
    'settings',
    'privacy',
    'terms',
  ];
  state.view = allowed.includes(clean) ? clean : 'home';
  state.portfolioSlug = null;
  state.productId = null;
  state.toolId = null;
}

function navigate(hash) {
  if (window.location.hash === hash) {
    parseRoute();
    render();
  } else {
    window.location.hash = hash;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const pendingPaletteExtractions = new Set();

function ensurePortfolioPalette(member) {
  if (!member || !member.uid || !member.avatarUrl) return;
  if (member.portfolioAutoColor === false) return;
  if (String(member.portfolioPrimaryColor || '').trim()) return;
  const cached = state.portfolioColorCache[member.uid];
  if (cached && cached.avatarUrl === member.avatarUrl) return;
  const key = `${member.uid}::${member.avatarUrl}`;
  if (pendingPaletteExtractions.has(key)) return;
  pendingPaletteExtractions.add(key);

  extractPaletteFromImage(member.avatarUrl)
    .then((palette) => {
      pendingPaletteExtractions.delete(key);
      state.portfolioColorCache[member.uid] = {
        primary: palette.primary,
        secondary: palette.secondary,
        avatarUrl: member.avatarUrl,
      };
      if (
        state.view === 'portfolio' &&
        String(member.portfolioSlug || '').toLowerCase() === String(state.portfolioSlug || '').toLowerCase()
      ) {
        render();
      }
    })
    .catch(() => {
      pendingPaletteExtractions.delete(key);
    });
}

function syncDynamicSeoAndSocial(activeMember = null, activeTool = null) {
  const cfg = state.siteConfig || DEFAULT_SITE_CONFIG;
  const baseTitle = cfg.seoTitle || DEFAULT_SITE_CONFIG.seoTitle;
  const baseDesc = cfg.seoDescription || DEFAULT_SITE_CONFIG.seoDescription;
  const baseKeywords = cfg.seoKeywords || DEFAULT_SITE_CONFIG.seoKeywords;
  const domain = cfg.domain || DEFAULT_SITE_CONFIG.domain || 'klorixtech.sites.bd';
  const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const originUrl = `https://${cleanDomain}/`;
  const yt = String(cfg.youtubeUrl ?? DEFAULT_SITE_CONFIG.youtubeUrl ?? '').trim();
  const fb = String(cfg.facebookUrl ?? DEFAULT_SITE_CONFIG.facebookUrl ?? '').trim();
  const ig = String(cfg.instagramUrl || '').trim();
  const li = String(cfg.linkedinUrl || '').trim();
  const tw = String(cfg.twitterUrl || '').trim();
  const tt = String(cfg.tiktokUrl || '').trim();
  const tg = String(cfg.telegramUrl || '').trim();
  const gh = String(cfg.githubUrl || '').trim();
  const email = cfg.contactEmail || DEFAULT_SITE_CONFIG.contactEmail;
  const ogImg = cfg.coverImageUrl || DEFAULT_SITE_CONFIG.coverImageUrl;

  let pageTitle = baseTitle;
  let pageDesc = baseDesc;
  if (state.view === 'portfolio' && activeMember) {
    pageTitle = `${activeMember.displayName} — ${activeMember.roleTitle || 'Member'} | KLORIX TECH`;
    pageDesc = activeMember.bio || `${activeMember.displayName} — Official ${activeMember.roleTitle || 'Specialist'} at KLORIX TECH (${domain}).`;
  } else if (state.view === 'tool' && activeTool) {
    pageTitle = `${activeTool.title} | KLORIX TECH Tools`;
    pageDesc = activeTool.description || baseDesc;
  } else if (state.view === 'services') {
    pageTitle = `Services | ${baseTitle}`;
  } else if (state.view === 'tools') {
    pageTitle = `Free & Pro Tools | ${baseTitle}`;
  } else if (state.view === 'products') {
    pageTitle = `Digital Store | ${baseTitle}`;
  } else if (state.view === 'members') {
    pageTitle = `Team & Network Community | ${baseTitle}`;
  } else if (state.view === 'certificates') {
    pageTitle = `Verify Certificates | ${baseTitle}`;
  }

  if (document.title !== pageTitle) document.title = pageTitle;

  const setMeta = (id, value) => {
    const el = document.getElementById(id);
    if (el && value && el.getAttribute('content') !== value) {
      el.setAttribute('content', value);
    }
  };
  setMeta('meta-description', pageDesc);
  setMeta('meta-keywords', baseKeywords);
  setMeta('og-title', pageTitle);
  setMeta('og-description', pageDesc);
  setMeta('tw-title', pageTitle);
  setMeta('tw-description', pageDesc);
  if (ogImg && !ogImg.startsWith('data:')) {
    setMeta('og-image', ogImg);
    setMeta('tw-image', ogImg);
  }
  const gscEl = document.getElementById('google-site-verification');
  if (gscEl && cfg.googleVerification) {
    gscEl.setAttribute('content', String(cfg.googleVerification).trim());
  }

  const footerDomainEl = document.getElementById('footer-domain');
  if (footerDomainEl && cleanDomain) footerDomainEl.textContent = cleanDomain;

  const emailLink = document.getElementById('footer-email-link');
  if (emailLink && email) {
    emailLink.href = `mailto:${email}`;
    emailLink.textContent = email;
  }

  // Render configured official social media links dynamically in Footer
  const footerSocialBox = document.getElementById('footer-social-links');
  if (footerSocialBox) {
    const socialSpecs = [
      {
        label: 'YouTube',
        href: yt,
        hoverCls: 'hover:border-red-500/60 hover:text-red-600 dark:hover:text-red-400',
        svg: '<path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14C4.5 20.5 12 20.5 12 20.5s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.27 3.6-6.27 3.6z"/>',
      },
      {
        label: 'Facebook',
        href: fb,
        hoverCls: 'hover:border-sky-500/60 hover:text-sky-600 dark:hover:text-[#00D2FF]',
        svg: '<path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24h11.495v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z"/>',
      },
      {
        label: 'Instagram',
        href: ig,
        hoverCls: 'hover:border-pink-500/60 hover:text-pink-600 dark:hover:text-pink-400',
        svg: '<path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1.1.4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1.1.4-2.2.4-1.3.1-1.6.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4a3.9 3.9 0 0 1-1.4-.9c-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1.1-.4-2.2-.1-1.3-.1-1.6-.1-4.9s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1.1-.4 2.2-.4 1.3-.1 1.6-.1 4.9-.1zm0-2.2C8.7 0 8.3 0 7 .1 5.7.1 4.8.3 4.1.6c-.8.3-1.5.7-2.2 1.4A6.1 6.1 0 0 0 .6 4.1C.3 4.8.1 5.7.1 7 0 8.3 0 8.7 0 12s0 3.7.1 5c.1 1.3.3 2.2.6 2.9.3.8.7 1.5 1.4 2.2.7.7 1.4 1.1 2.2 1.4.7.3 1.6.5 2.9.6 1.3.1 1.7.1 5 .1s3.7 0 5-.1c1.3-.1 2.2-.3 2.9-.6a6.1 6.1 0 0 0 2.2-1.4c.7-.7 1.1-1.4 1.4-2.2.3-.7.5-1.6.6-2.9.1-1.3.1-1.7.1-5s0-3.7-.1-5c-.1-1.3-.3-2.2-.6-2.9a6.1 6.1 0 0 0-1.4-2.2A6.1 6.1 0 0 0 19.9.6C19.2.3 18.3.1 17 .1 15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z"/>',
      },
      {
        label: 'LinkedIn',
        href: li,
        hoverCls: 'hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400',
        svg: '<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z"/>',
      },
      {
        label: 'X',
        href: tw,
        hoverCls: 'hover:border-slate-500/60 hover:text-slate-900 dark:hover:text-white',
        svg: '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>',
      },
      {
        label: 'TikTok',
        href: tt,
        hoverCls: 'hover:border-cyan-500/60 hover:text-cyan-600 dark:hover:text-cyan-400',
        svg: '<path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>',
      },
      {
        label: 'Telegram',
        href: tg,
        hoverCls: 'hover:border-sky-500/60 hover:text-sky-500 dark:hover:text-sky-400',
        svg: '<path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0h-.056zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>',
      },
      {
        label: 'GitHub',
        href: gh,
        hoverCls: 'hover:border-slate-500/60 hover:text-slate-900 dark:hover:text-white',
        svg: '<path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0 0 12 .3z"/>',
      },
    ].filter((s) => /^https?:\/\//i.test(s.href));

    footerSocialBox.innerHTML = socialSpecs
      .map(
        (s) => `
        <a
          href="${esc(s.href)}"
          target="_blank"
          rel="noopener noreferrer me"
          aria-label="KLORIX TECH ${esc(s.label)}"
          title="${esc(s.label)}"
          class="inline-flex items-center gap-1.5 rounded-lg border kx-border px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors ${s.hoverCls} dark:text-slate-200"
        >
          <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">${s.svg}</svg>
          <span>${esc(s.label)}</span>
        </a>
      `,
      )
      .join('');
  }

  // Sync Floating WhatsApp Button (Number, Pre-filled Message, Label & Visibility)
  const waBtn = document.getElementById('floating-whatsapp-btn');
  const waLabelEl = document.getElementById('floating-whatsapp-label');
  if (waBtn) {
    const waNum = cfg.whatsappNumber ?? DEFAULT_SITE_CONFIG.whatsappNumber;
    const waMsg = cfg.whatsappMessage ?? DEFAULT_SITE_CONFIG.whatsappMessage;
    const waLabel = String(cfg.whatsappLabel || DEFAULT_SITE_CONFIG.whatsappLabel || 'WhatsApp').trim();
    const waHref = buildWhatsAppHref(waNum, waMsg);
    const showWa = cfg.whatsappEnabled !== false && Boolean(waHref);
    waBtn.classList.toggle('hidden', !showWa);
    waBtn.classList.toggle('inline-flex', showWa);
    if (waHref) {
      waBtn.href = waHref;
      waBtn.setAttribute('aria-label', `Chat on ${waLabel}`);
    }
    if (waLabelEl) {
      waLabelEl.textContent = waLabel;
    }
  }

  const jsonLdEl = document.getElementById('klorix-jsonld');
  if (jsonLdEl) {
    try {
      const parsed = JSON.parse(jsonLdEl.textContent || '{}');
      if (Array.isArray(parsed['@graph'])) {
        const sameAs = [yt, fb, ig, li, tw, tt, tg, gh].filter((u) => /^https?:\/\//i.test(u));
        parsed['@graph'].forEach((node) => {
          if (node['@type'] === 'Organization' || node['@type'] === 'ProfessionalService') {
            node.url = originUrl;
            node.sameAs = sameAs;
            if (email) node.email = email;
          } else if (node['@type'] === 'WebSite') {
            node.url = originUrl;
          }
        });
        jsonLdEl.textContent = JSON.stringify(parsed);
      }
    } catch {
      // Preserve initial static JSON-LD if parse fails
    }
  }
}

function syncBrandLogos() {
  const logo = state.siteConfig.logoUrl || DEFAULT_SITE_CONFIG.logoUrl;
  const fav = state.siteConfig.faviconUrl || DEFAULT_SITE_CONFIG.faviconUrl;
  const headerLogo = document.getElementById('site-header-logo');
  const footerLogo = document.getElementById('site-footer-logo');
  const favLink = document.getElementById('site-favicon');
  const shortcutFav = document.getElementById('site-shortcut-icon');
  const appleFav = document.getElementById('site-apple-icon');
  const fbText = document.getElementById('logo-text-fb');

  if (headerLogo && logo && headerLogo.getAttribute('src') !== logo) {
    headerLogo.style.display = '';
    headerLogo.dataset.fb = '';
    headerLogo.src = logo;
    fbText?.classList.add('hidden');
  }
  if (footerLogo && logo && footerLogo.getAttribute('src') !== logo) {
    footerLogo.style.display = '';
    footerLogo.dataset.fb = '';
    footerLogo.src = logo;
  }
  if (fav) {
    if (favLink && favLink.getAttribute('href') !== fav) favLink.href = fav;
    if (shortcutFav && shortcutFav.getAttribute('href') !== fav) shortcutFav.href = fav;
    if (appleFav && appleFav.getAttribute('href') !== fav) appleFav.href = fav;
  }
}

function updateCartBadge() {
  const countEl = document.getElementById('nav-cart-count');
  const totalQty = state.cart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
  if (countEl) countEl.textContent = String(totalQty);
}

function updateNavbarUI() {
  syncBrandLogos();
  updateCartBadge();

  const signInBtn = document.getElementById('nav-signin-btn');
  const userBox = document.getElementById('nav-user-box');
  const cartBtn = document.getElementById('nav-cart-btn');
  const dashLink = document.getElementById('nav-link-dashboard');
  const settingsLink = document.getElementById('nav-link-settings');
  const mobileDashLink = document.getElementById('mobile-link-dashboard');
  const mobileSettingsLink = document.getElementById('mobile-link-settings');
  const navWal = document.getElementById('nav-wallet-val');
  const navName = document.getElementById('nav-user-first');
  const menuStudio = document.getElementById('menu-studio-link');
  const menuAdmin = document.getElementById('menu-admin-link');

  if (state.user) {
    signInBtn?.classList.add('hidden');
    userBox?.classList.remove('hidden');
    userBox?.classList.add('flex');
    cartBtn?.classList.remove('hidden');
    cartBtn?.classList.add('inline-flex');
    dashLink?.classList.remove('hidden');
    settingsLink?.classList.remove('hidden');
    mobileDashLink?.classList.remove('hidden');
    mobileSettingsLink?.classList.remove('hidden');
    if (navWal) navWal.textContent = `৳${Number(state.wallet?.balance || 0).toLocaleString()}`;
    if (navName) {
      const display = state.userAccount?.displayName || state.user.displayName || state.user.email?.split('@')[0] || 'Account';
      navName.textContent = display.split(' ')[0];
    }
    const canStudio = Boolean(
      state.isAdmin || (state.ownMember && state.ownMember.status === 'approved' && state.ownMember.canCustomize !== false),
    );
    menuStudio?.classList.toggle('hidden', !canStudio);
    menuAdmin?.classList.toggle('hidden', !state.isAdmin);
  } else {
    signInBtn?.classList.remove('hidden');
    userBox?.classList.add('hidden');
    userBox?.classList.remove('flex');
    cartBtn?.classList.add('hidden');
    cartBtn?.classList.remove('inline-flex');
    dashLink?.classList.add('hidden');
    settingsLink?.classList.add('hidden');
    mobileDashLink?.classList.add('hidden');
    mobileSettingsLink?.classList.add('hidden');
  }

  // Highlight active nav link cleanly for both Light and Dark themes
  document.querySelectorAll('[data-nav-view]').forEach((a) => {
    const v = a.getAttribute('data-nav-view');
    const active = v === state.view || (state.view === 'product' && v === 'products') || (state.view === 'tool' && v === 'tools');
    a.classList.toggle('text-sky-600', active);
    a.classList.toggle('dark:text-[#00D2FF]', active);
    a.classList.toggle('font-semibold', active);
    a.classList.toggle('text-slate-600', !active);
    a.classList.toggle('dark:text-slate-300', !active);
    a.classList.toggle('font-medium', !active);
  });

  const fy = document.getElementById('footer-year');
  if (fy) fy.textContent = String(new Date().getFullYear());
  const fd = document.getElementById('footer-domain');
  if (fd) fd.textContent = state.siteConfig.domain || 'klorixtech.sites.bd';
}

// ---------- IN-HOUSE KEYWORD RESEARCH ENGINE (100% AD-FREE, SEEDED 100 KEYWORDS + CSV EXPORT) ----------
const KW_MODIFIERS = [
  { prefix: 'how to ', suffix: '', intent: 'Informational', cluster: 'Tutorials & Guides', aeo: 'Step-by-step HowTo', page: 'Blog / Guide', note: 'Target featured snippet' },
  { prefix: 'what is ', suffix: '', intent: 'Informational', cluster: 'Core Concepts', aeo: 'Definition Box', page: 'Glossary / Pillar', note: 'Include clear 40-word answer' },
  { prefix: 'best ', suffix: '', intent: 'Commercial', cluster: 'Top Lists & Reviews', aeo: 'Comparison Table', page: 'Listicle / Review', note: 'High affiliate & conversion intent' },
  { prefix: 'top ', suffix: ' trends', intent: 'Informational', cluster: 'Industry Insights', aeo: 'Bullet Summary', page: 'Thought Leadership', note: 'Update annually for freshness' },
  { prefix: 'easy ', suffix: ' methods', intent: 'Informational', cluster: 'Beginner Guides', aeo: 'Numbered List', page: 'Tutorial Blog', note: 'Great for beginner engagement' },
  { prefix: 'why is ', suffix: ' important', intent: 'Informational', cluster: 'Core Concepts', aeo: 'Direct FAQ Answer', page: 'Educational Post', note: 'Link directly to pillar page' },
  { prefix: 'affordable ', suffix: ' options', intent: 'Commercial', cluster: 'Pricing & Value', aeo: 'Price Breakdown', page: 'Comparison Page', note: 'Budget-conscious buyer audience' },
  { prefix: 'cheap ', suffix: '', intent: 'Transactional', cluster: 'Pricing & Value', aeo: 'Product Card', page: 'Landing / Pricing', note: 'Highlight discount & value props' },
  { prefix: '', suffix: ' for beginners', intent: 'Informational', cluster: 'Beginner Guides', aeo: 'Quick Start List', page: 'Starter Guide', note: 'Strong top-of-funnel volume' },
  { prefix: '', suffix: ' strategy', intent: 'Informational', cluster: 'Strategy & Growth', aeo: 'Framework List', page: 'Pillar Article', note: 'Include downloadable template' },
  { prefix: '', suffix: ' services', intent: 'Transactional', cluster: 'Service Offerings', aeo: 'Service Schema', page: 'Service Landing Page', note: 'Core money keyword — add CTA' },
  { prefix: '', suffix: ' course online', intent: 'Commercial', cluster: 'Education & Training', aeo: 'Course Summary', page: 'Course Landing Page', note: 'Strong lead-magnet opportunity' },
  { prefix: '', suffix: ' near me', intent: 'Transactional', cluster: 'Local Discovery', aeo: 'Local Pack / Map', page: 'Local Landing Page', note: 'Optimize GBP & local citations' },
  { prefix: '', suffix: ' checklist', intent: 'Informational', cluster: 'Templates & Tools', aeo: 'Actionable Checklist', page: 'Resource / Lead Magnet', note: 'Ideal for email list growth' },
  { prefix: '', suffix: ' vs competitors', intent: 'Commercial', cluster: 'Comparisons', aeo: 'Versus Table', page: 'Comparison Landing', note: 'Bottom-of-funnel buyer research' },
  { prefix: 'hire ', suffix: ' consultant', intent: 'Transactional', cluster: 'Service Offerings', aeo: 'Consultant FAQ', page: 'Hire / Contact Page', note: 'High-ticket agency conversion' },
  { prefix: '', suffix: ' tools free', intent: 'Commercial', cluster: 'Tools & Software', aeo: 'Tool List', page: 'Tool Hub / Roundup', note: 'High traffic & backlink magnet' },
  { prefix: '', suffix: ' pricing structure', intent: 'Commercial', cluster: 'Pricing & Value', aeo: 'Pricing Table', page: 'Pricing Page', note: 'Be transparent to win trust' },
  { prefix: 'professional ', suffix: '', intent: 'Transactional', cluster: 'Service Offerings', aeo: 'Service Overview', page: 'Core Service Page', note: 'Showcase case studies & proof' },
  { prefix: 'how does ', suffix: ' work', intent: 'Informational', cluster: 'Core Concepts', aeo: 'Process Steps', page: 'Explainer Article', note: 'Add clear diagram or video' },
  { prefix: 'is ', suffix: ' worth it', intent: 'Commercial', cluster: 'Top Lists & Reviews', aeo: 'Pros & Cons Box', page: 'Review / Case Study', note: 'Address buyer objections directly' },
  { prefix: 'complete guide to ', suffix: '', intent: 'Informational', cluster: 'Tutorials & Guides', aeo: 'Pillar TOC', page: 'Ultimate Pillar Page', note: 'Internal-link hub for entire cluster' },
  { prefix: '', suffix: ' requirements', intent: 'Informational', cluster: 'Planning & Specs', aeo: 'Spec List', page: 'Documentation / Blog', note: 'Clear structured checklist format' },
  { prefix: '', suffix: ' templates', intent: 'Commercial', cluster: 'Templates & Tools', aeo: 'Template Gallery', page: 'Templates Hub', note: 'High bookmark & share potential' },
  { prefix: 'custom ', suffix: '', intent: 'Transactional', cluster: 'Service Offerings', aeo: 'Custom Quote FAQ', page: 'Custom Solution Page', note: 'Direct consultation form CTA' },
];

function cyrb128(str) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0, k; i < str.length; i += 1) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

function makeSeededPrng(seedStr) {
  let [a, b, c, d] = cyrb128(seedStr);
  return () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

function generateKeywordDataset(rawTopic) {
  const cleanTopic = String(rawTopic || '').trim();
  if (!cleanTopic) return [];
  const topicLower = cleanTopic.toLowerCase();
  const rand = makeSeededPrng(topicLower);
  const generated = [];
  const used = new Set();

  for (let i = 0; i < 100; i += 1) {
    const mod = KW_MODIFIERS[i % KW_MODIFIERS.length];
    const cycle = Math.floor(i / KW_MODIFIERS.length);
    let kw = '';
    if (cycle === 0) kw = `${mod.prefix}${topicLower}${mod.suffix}`.trim();
    else if (cycle === 1) kw = `${mod.prefix}${topicLower} strategies${mod.suffix}`.trim();
    else if (cycle === 2) kw = `${mod.prefix}digital ${topicLower}${mod.suffix}`.trim();
    else kw = `${mod.prefix}${topicLower} tips ${cycle}${mod.suffix}`.trim();

    if (used.has(kw)) kw = `${kw} ${i + 1}`;
    used.add(kw);

    const baseVol = Math.floor(rand() * 4800) + 120;
    const volMultiplier = mod.intent === 'Informational' ? 1.5 : mod.intent === 'Commercial' ? 1.15 : 0.85;
    const volume = Math.round((baseVol * volMultiplier) / 10) * 10;

    const baseCpc = rand() * 5.2 + 0.35;
    const cpcMultiplier = mod.intent === 'Transactional' ? 1.75 : mod.intent === 'Commercial' ? 1.35 : 0.7;
    const cpc = (baseCpc * cpcMultiplier).toFixed(2);

    const rawKd = Math.floor(rand() * 72) + 8;
    const kdBoost = mod.intent === 'Transactional' ? 14 : mod.intent === 'Commercial' ? 6 : -4;
    const kd = Math.min(98, Math.max(5, rawKd + kdBoost));

    const geo = kw.includes('near me') ? 'Local / City' : rand() > 0.65 ? 'US / UK / BD' : 'Global';
    const oppScore = volume * (100 - kd);

    generated.push({
      keyword: kw,
      volume,
      cpc,
      kd,
      intent: mod.intent,
      cluster: mod.cluster,
      geo,
      aeo: mod.aeo,
      page: mod.page,
      note: mod.note,
      oppScore,
    });
  }

  generated.sort((a, b) => b.oppScore - a.oppScore);
  return generated;
}

function exportKeywordCsv() {
  const rows = state.kwTool?.results || [];
  if (!rows.length) return;
  const headers = ['Keyword', 'Monthly Vol', 'CPC ($)', 'KD', 'Intent', 'Cluster', 'GEO', 'AEO', 'Target Page', 'Strategic Note'];
  const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(csvEsc).join(','),
    ...rows.map((r) =>
      [r.keyword, r.volume, r.cpc, r.kd, r.intent, r.cluster, r.geo, r.aeo, r.page, r.note].map(csvEsc).join(','),
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeSlug = String(state.kwTool.topic || 'keywords')
    .trim()
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40) || 'report';
  const a = document.createElement('a');
  a.href = url;
  a.download = `Klorix_Keyword_Report_${safeSlug}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function mountCustomToolFrame(tool) {
  if (!tool) return;
  const code = String(tool.toolHtmlCode || '').trim();
  if (!code) return;
  if (!hasUnlockedToolAccess(state, tool)) return;
  const frame = document.getElementById('custom-tool-frame');
  if (frame instanceof HTMLIFrameElement) {
    frame.srcdoc = code;
  }
}

function render() {
  const root = document.getElementById('app-view-root');
  if (!root) return;

  unmountCvMakerStudio();
  unmountReelsMakerStudio();
  updateNavbarUI();

  let activePortfolioMember = null;
  let activeTool = null;

  if (state.view === 'services') {
    root.innerHTML = renderServicesPage(state);
  } else if (state.view === 'tools') {
    root.innerHTML = renderToolsPage(state);
  } else if (state.view === 'tool') {
    activeTool = state.catalog.find((c) => c.id === state.toolId) || null;
    root.innerHTML = renderToolWorkspacePage(state, activeTool);
  } else if (state.view === 'products') {
    root.innerHTML = renderProductsPage(state);
  } else if (state.view === 'product') {
    const foundItem = state.catalog.find((c) => c.id === state.productId) || null;
    root.innerHTML = renderProductDetailPage(state, foundItem);
  } else if (state.view === 'checkout') {
    root.innerHTML = renderCheckoutPage(state);
  } else if (state.view === 'members') {
    root.innerHTML = renderMembersPage(state);
  } else if (state.view === 'certificates') {
    root.innerHTML = renderCertificatesPage(state);
  } else if (state.view === 'dashboard') {
    root.innerHTML = renderDashboardView(state);
  } else if (state.view === 'studio') {
    root.innerHTML = renderStudioView(state);
  } else if (state.view === 'admin') {
    root.innerHTML = renderAdminView(state);
    if (state.adminTab === 'ai') {
      void checkAdminAiServerStatus(false);
    }
  } else if (state.view === 'settings') {
    root.innerHTML = renderSettingsPage(state);
  } else if (state.view === 'privacy') {
    root.innerHTML = renderPrivacyPage(state);
  } else if (state.view === 'terms') {
    root.innerHTML = renderTermsPage(state);
  } else if (state.view === 'portfolio') {
    const all = [...state.members, ...(state.ownMember ? [state.ownMember] : [])];
    const found =
      all.find((m) => String(m.portfolioSlug || '').toLowerCase() === String(state.portfolioSlug || '').toLowerCase()) ||
      all[0];
    activePortfolioMember = found || null;
    if (found) ensurePortfolioPalette(found);
    root.innerHTML = found ? renderMemberPortfolioView(state, found) : renderMembersPage(state);
  } else {
    root.innerHTML = renderHomeView(state);
  }

  if (state.view === 'tool' && activeTool) {
    const isCvMakerTool = activeTool.actionUrl === 'builtin:cv' || activeTool.id === 'tool_inhouse_cv_maker';
    const isReelsMakerTool = activeTool.actionUrl === 'builtin:reels-maker' || activeTool.id === 'tool_inhouse_reels_maker';
    if (isCvMakerTool && state.user && hasUnlockedToolAccess(state, activeTool)) {
      mountCvMakerStudio(state);
    } else if (isReelsMakerTool && state.user && hasUnlockedToolAccess(state, activeTool)) {
      mountReelsMakerStudio(state);
    } else {
      mountCustomToolFrame(activeTool);
    }
  }

  syncDynamicSeoAndSocial(activePortfolioMember, activeTool);
  refreshIcons();
  syncHeroAutoPlay();
}

// ---------- CART ENGINE ----------
function addToCart(itemId) {
  if (!state.user) {
    void handleSignIn();
    return;
  }
  const item = state.catalog.find((c) => c.id === itemId);
  if (!item) return;
  const existing = state.cart.find((c) => c.id === item.id);
  if (existing) {
    existing.qty = Math.min(20, Number(existing.qty || 1) + 1);
  } else {
    state.cart.push({
      id: item.id,
      title: item.title,
      category: item.category,
      itemType: item.itemType,
      price: Number(item.price || 0),
      billingUnit: item.billingUnit || 'Standard',
      qty: 1,
    });
  }
  persistCart(state.cart);
  updateCartBadge();
  renderCartDrawer();
  openModal('modal-cart');
}

function renderCartDrawer() {
  const listEl = document.getElementById('cart-items-list');
  const totalEl = document.getElementById('cart-total-val');
  const checkoutBtn = document.getElementById('btn-cart-checkout');
  if (!listEl || !totalEl) return;

  if (!state.cart.length) {
    listEl.innerHTML = '<p class="py-10 text-center text-sm kx-muted">Your cart is empty. Add products from the Digital Store!</p>';
    totalEl.textContent = '৳0';
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  let total = 0;
  listEl.innerHTML = state.cart
    .map((item) => {
      const sub = Number(item.price || 0) * Number(item.qty || 1);
      total += sub;
      return `
        <div class="kx-card-alt flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
          <div class="min-w-0">
            <p class="truncate font-display text-sm font-bold kx-text">${esc(item.title)}</p>
            <p class="mt-0.5 kx-subtle">${esc(item.category)} · ৳${Number(item.price || 0).toLocaleString()} × ${Number(item.qty || 1)}</p>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button type="button" data-cart-dec="${esc(item.id)}" class="kx-card h-7 w-7 rounded-md font-bold kx-text">−</button>
            <span class="w-4 text-center font-mono font-bold kx-text">${Number(item.qty || 1)}</span>
            <button type="button" data-cart-inc="${esc(item.id)}" class="kx-card h-7 w-7 rounded-md font-bold kx-text">+</button>
            <button type="button" data-cart-rem="${esc(item.id)}" class="ml-1 text-rose-600 hover:underline dark:text-rose-400" title="Remove">✕</button>
          </div>
        </div>
      `;
    })
    .join('');

  totalEl.textContent = `৳${total.toLocaleString()}`;
  if (checkoutBtn) checkoutBtn.disabled = false;
  refreshIcons();
}

// ---------- DATA LOADERS ----------
async function loadPublic() {
  const bundle = await fetchPublicBundle();
  state.siteConfig = bundle.siteConfig;
  state.heroSlides = bundle.heroSlides;
  state.heroSlide = bundle.heroSlide;
  if (state.heroSlideIndex >= state.heroSlides.length) state.heroSlideIndex = 0;
  state.toolsBanner = bundle.toolsBanner;
  state.catalog = bundle.catalog;
  state.members = bundle.members;
  persistHeroMembersCache(bundle.members);
  state.certificates = bundle.certificates;
  state.posts = bundle.posts;
  render();
}

async function loadUserContext(user) {
  if (!user) return;
  const accountDoc = await syncUserAccount(user);
  state.userAccount = accountDoc;
  if (accountDoc?.themePref) applyTheme(accountDoc.themePref);
  if (accountDoc?.accentColor) applyAccentColor(accountDoc.accentColor);
  if (accountDoc?.circuitMode) applyCircuitMode(accountDoc.circuitMode);
  const [isAdm, wal] = await Promise.all([checkIsAdmin(user), fetchOrInitWallet(user)]);
  state.isAdmin = isAdm;
  state.wallet = wal;
  const dash = await fetchUserDashboardData(user.uid, isAdm);
  state.orders = dash.orders;
  state.transactions = dash.transactions;
  state.ownMember = dash.ownMember;
  state.inquiries = dash.inquiries || [];
  state.teamOrders = dash.teamOrders || [];
  state.teamInquiries = dash.teamInquiries || [];
  if (isAdm) {
    state.adminData = await fetchAdminBundle();
  }
  render();
}

async function refreshAdmin() {
  if (!state.isAdmin) return;
  state.adminData = await fetchAdminBundle();
  await loadPublic();
}

// ---------- MODALS & DUAL-PAYMENT CHECKOUT ----------
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
  document.body.style.overflow = 'hidden';
  refreshIcons();
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
  document.body.style.overflow = '';
}

function syncCheckoutPaymentNumberUI() {
  const methodEl = document.getElementById('co-pay-method');
  const labelEl = document.getElementById('co-pay-method-label');
  const numEl = document.getElementById('co-pay-number');
  const instrEl = document.getElementById('co-pay-instructions');
  const method = methodEl?.value || 'bKash Personal';
  const cfg = state.siteConfig || DEFAULT_SITE_CONFIG;

  let activeNum = cfg.bkashNumber || DEFAULT_SITE_CONFIG.bkashNumber;
  if (method.toLowerCase().includes('nagad')) activeNum = cfg.nagadNumber || activeNum;
  else if (method.toLowerCase().includes('rocket')) activeNum = cfg.rocketNumber || activeNum;
  else if (method.toLowerCase().includes('bank')) activeNum = cfg.contactEmail || 'Contact KLORIX Desk for Bank Details';

  if (labelEl) labelEl.textContent = method;
  if (numEl) numEl.textContent = activeNum;
  if (instrEl) {
    instrEl.textContent = cfg.paymentInstructions || DEFAULT_SITE_CONFIG.paymentInstructions;
  }
}

function syncCheckoutPaymentModeUI() {
  const items = state.pendingCheckoutItems || [];
  const total = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 1), 0);
  const bal = Number(state.wallet?.balance || 0);
  const isDirect = state.checkoutMode === 'direct';
  const sufficient = bal >= total;

  const btnWalletTab = document.getElementById('co-mode-wallet');
  const btnDirectTab = document.getElementById('co-mode-direct');
  const directBox = document.getElementById('co-direct-box');
  const trxInput = document.getElementById('co-trx-id');
  const btnPay = document.getElementById('btn-co-confirm');
  const btnRecharge = document.getElementById('btn-co-recharge');

  if (btnWalletTab) {
    btnWalletTab.className = !isDirect
      ? 'rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]'
      : 'rounded-lg px-3 py-2 text-xs font-semibold kx-muted hover:text-sky-600';
  }
  if (btnDirectTab) {
    btnDirectTab.className = isDirect
      ? 'rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white'
      : 'rounded-lg px-3 py-2 text-xs font-semibold kx-muted hover:text-orange-600';
  }

  directBox?.classList.toggle('hidden', !isDirect);
  if (trxInput) trxInput.required = isDirect && total > 0;
  syncCheckoutPaymentNumberUI();

  if (isDirect) {
    btnPay?.classList.remove('hidden');
    btnRecharge?.classList.add('hidden');
    if (btnPay) btnPay.textContent = 'Submit Order & TrxID';
  } else {
    btnPay?.classList.toggle('hidden', !sufficient);
    btnRecharge?.classList.toggle('hidden', sufficient);
    if (btnPay) btnPay.textContent = 'Confirm & Pay from Wallet';
  }
}

function openCheckoutForItems(items) {
  if (!items || !items.length) return;
  if (!state.user) {
    void handleSignIn();
    return;
  }
  state.pendingCheckoutItems = items.map((it) => ({
    ...it,
    qty: Math.max(1, Number(it.qty || 1)),
  }));
  const total = state.pendingCheckoutItems.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 1), 0);
  const bal = Number(state.wallet?.balance || 0);

  // Auto-select Direct bKash/Nagad mode if wallet doesn't cover the total, otherwise default to Wallet
  state.checkoutMode = bal >= total ? 'wallet' : 'direct';
  navigate('#/checkout');
}

function openCheckoutModal(itemId) {
  const item = state.catalog.find((c) => c.id === itemId);
  if (!item) return;
  openCheckoutForItems([{ ...item, qty: 1 }]);
}

function openCertificateModal(code) {
  const pool = [...state.certificates, ...(state.adminData?.certificates || [])];
  const c = pool.find((x) => String(x.certificateCode || '').toLowerCase() === String(code || '').toLowerCase());
  if (!c) return;
  document.getElementById('cert-modal-student').textContent = c.studentName;
  document.getElementById('cert-modal-course').textContent = c.courseTitle;
  document.getElementById('cert-modal-code').textContent = c.certificateCode;
  document.getElementById('cert-modal-grade').textContent = c.grade;
  document.getElementById('cert-modal-date').textContent = c.issueDate;
  document.getElementById('cert-modal-instructor').textContent = c.instructorName || 'Tahasin Ahammed';
  openModal('modal-certificate');
}

function openOrderDetailModal(orderId) {
  const pool = [...(state.orders || []), ...(state.adminData?.orders || []), ...(state.teamOrders || [])];
  const o = pool.find((x) => x.id === orderId);
  if (!o) return;

  const badge = document.getElementById('od-status-badge');
  if (badge) {
    const st = String(o.status || 'pending').toLowerCase();
    const label = st === 'delivered' ? 'COMPLETED' : st === 'processing' ? 'IN PROGRESS' : st === 'cancelled' ? 'CANCELLED' : 'PENDING';
    badge.textContent = label;
    badge.className =
      st === 'delivered'
        ? 'rounded-md bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300'
        : st === 'processing'
          ? 'rounded-md bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-sky-700 dark:text-[#00D2FF]'
          : st === 'cancelled'
            ? 'rounded-md bg-rose-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300'
            : 'rounded-md bg-orange-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-orange-700 dark:text-[#FF5500]';
  }

  document.getElementById('od-title').textContent = o.serviceTitle || 'KLORIX Order';
  document.getElementById('od-meta').textContent = `${String(o.itemType || 'order').toUpperCase()} · Order #${o.id.slice(0, 14)}${o.assignedMemberName ? ` · Specialist: ${o.assignedMemberName}` : ''}`;
  document.getElementById('od-amount').textContent = `৳${Number(o.amountPaid || 0).toLocaleString()}`;
  document.getElementById('od-payment').textContent = o.paymentMethod || 'KLORIX Wallet';
  document.getElementById('od-trx').textContent = o.transactionId || o.id.slice(0, 14);
  document.getElementById('od-requirements').textContent = o.requirements || 'Standard delivery';

  const creds = String(o.deliveryCredentials || '').trim();
  const note = String(o.deliveryNote || '').trim();
  const img = String(o.deliveryImageUrl || '').trim();
  const fileUrl = String(o.deliveryFileUrl || '').trim();
  const fileName = String(o.deliveryFileName || '').trim() || 'KLORIX-Delivery-File';

  const credsWrap = document.getElementById('od-credentials-wrap');
  const credsEl = document.getElementById('od-credentials');
  if (credsWrap && credsEl) {
    credsWrap.classList.toggle('hidden', !creds);
    credsEl.textContent = creds;
  }

  const noteWrap = document.getElementById('od-note-wrap');
  const noteEl = document.getElementById('od-note');
  if (noteWrap && noteEl) {
    noteWrap.classList.toggle('hidden', !note);
    noteEl.textContent = note;
  }

  const imgWrap = document.getElementById('od-image-wrap');
  const imgPreview = document.getElementById('od-image-preview');
  const imgDl = document.getElementById('od-image-download');
  if (imgWrap && imgPreview && imgDl) {
    imgWrap.classList.toggle('hidden', !img);
    imgPreview.src = img || '';
    imgDl.href = img || '#';
  }

  const fileWrap = document.getElementById('od-file-wrap');
  const fileNameEl = document.getElementById('od-file-name');
  const fileDl = document.getElementById('od-file-download');
  if (fileWrap && fileNameEl && fileDl) {
    fileWrap.classList.toggle('hidden', !fileUrl);
    fileNameEl.textContent = fileName;
    fileDl.href = fileUrl || '#';
    if (fileUrl.startsWith('data:')) {
      fileDl.setAttribute('download', fileName);
      fileDl.removeAttribute('target');
    } else {
      fileDl.removeAttribute('download');
      fileDl.setAttribute('target', '_blank');
    }
  }

  const emptyNotice = document.getElementById('od-empty-delivery');
  if (emptyNotice) {
    emptyNotice.classList.toggle('hidden', Boolean(creds || note || img || fileUrl));
  }

  openModal('modal-order-detail');
}

function showToast(id, msg, isError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = isError
    ? 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200'
    : 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200';
  el.classList.remove('hidden');
  window.setTimeout(() => el.classList.add('hidden'), 4200);
}

function showAdminToast(msg, isError = false) {
  showToast('admin-toast', msg, isError);
}

function showDashToast(msg, isError = false) {
  showToast('dash-toast', msg, isError);
}

async function handleSignIn() {
  try {
    await signInWithGoogle();
  } catch (err) {
    console.warn('Sign-in notice:', err);
  }
}

// ---------- GLOBAL CLICK DELEGATION ----------
document.addEventListener('click', async (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;

  // Close Account Dropdown when clicking outside
  const dd = document.getElementById('nav-account-dropdown');
  if (dd && !target.closest('#nav-user-box')) {
    dd.classList.add('hidden');
  }

  if (target.closest('#nav-account-trigger')) {
    dd?.classList.toggle('hidden');
    return;
  }

  if (target.closest('#nav-mobile-btn')) {
    document.getElementById('nav-mobile-drawer')?.classList.toggle('hidden');
    return;
  }

  if (target.closest('#nav-mobile-drawer a')) {
    document.getElementById('nav-mobile-drawer')?.classList.add('hidden');
    return;
  }

  if (target.closest('#nav-signin-btn') || target.closest('[data-action="signin"]')) {
    void handleSignIn();
    return;
  }

  if (target.closest('#btn-signout-action')) {
    dd?.classList.add('hidden');
    await signOutUser();
    navigate('#/home');
    return;
  }

  // Theme, Accent, Circuit & Settings Hub Tabs (Persisted per account in Firestore!)
  const themeBtn = target.closest('[data-set-theme]');
  if (themeBtn) {
    const next = themeBtn.getAttribute('data-set-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(next);
    if (state.user) {
      if (state.userAccount) state.userAccount.themePref = next;
      updateUserAccountSettings(state.user, { themePref: next }).catch(() => {});
    }
    render();
    return;
  }
  const accentBtn = target.closest('[data-set-accent]');
  if (accentBtn) {
    const nextAcc = accentBtn.getAttribute('data-set-accent') || 'cyan';
    applyAccentColor(nextAcc);
    if (state.user) {
      if (state.userAccount) state.userAccount.accentColor = nextAcc;
      updateUserAccountSettings(state.user, { accentColor: nextAcc }).catch(() => {});
    }
    render();
    return;
  }
  const circuitBtn = target.closest('[data-set-circuit]');
  if (circuitBtn) {
    const nextCircuit = circuitBtn.getAttribute('data-set-circuit') || 'animated';
    applyCircuitMode(nextCircuit);
    if (state.user) {
      if (state.userAccount) state.userAccount.circuitMode = nextCircuit;
      updateUserAccountSettings(state.user, { circuitMode: nextCircuit }).catch(() => {});
    }
    render();
    return;
  }
  const settingsTabBtn = target.closest('[data-settings-tab]');
  if (settingsTabBtn) {
    state.settingsTab = settingsTabBtn.getAttribute('data-settings-tab') || 'profile';
    state.deleteConfirmOpen = false;
    render();
    return;
  }

  // Universal Copy Text Button (Payment Numbers, Portfolio Share Links, UID)
  const copyTextBtn = target.closest('[data-copy-text]');
  if (copyTextBtn) {
    const val = copyTextBtn.getAttribute('data-copy-text') || '';
    if (val) {
      const orig = copyTextBtn.textContent;
      try {
        await navigator.clipboard.writeText(val);
        copyTextBtn.textContent = 'Copied ✓';
        window.setTimeout(() => {
          copyTextBtn.textContent = orig;
        }, 1800);
      } catch {
        // Ignore clipboard errors
      }
    }
    return;
  }

  // Copy Checkout Payment Number
  const copyCoNumBtn = target.closest('#btn-copy-co-number');
  if (copyCoNumBtn) {
    const num = document.getElementById('co-pay-number')?.textContent?.trim() || '';
    if (num) {
      try {
        await navigator.clipboard.writeText(num);
        copyCoNumBtn.textContent = 'Copied ✓';
        window.setTimeout(() => {
          copyCoNumBtn.textContent = 'Copy Number';
        }, 1800);
      } catch {
        // Ignore
      }
    }
    return;
  }

  // Export My Account Data (JSON Download from Settings -> Security)
  if (target.closest('#btn-export-my-data') && state.user) {
    const exportObj = {
      exportedAt: new Date().toISOString(),
      account: {
        uid: state.user.uid,
        email: state.user.email,
        displayName: state.userAccount?.displayName || state.user.displayName || '',
        phone: state.userAccount?.phone || '',
        location: state.userAccount?.location || '',
        headline: state.userAccount?.headline || '',
        bio: state.userAccount?.bio || '',
        themePref: state.theme,
        accentColor: state.accentColor,
        circuitMode: state.circuitMode,
      },
      wallet: state.wallet,
      orders: state.orders,
      transactions: state.transactions,
      portfolio: state.ownMember || null,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `klorix-account-${state.user.uid.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }

  // Cart Drawer Open & Controls
  if (target.closest('#nav-cart-btn')) {
    renderCartDrawer();
    openModal('modal-cart');
    return;
  }
  const addCartBtn = target.closest('[data-add-cart]');
  if (addCartBtn) {
    addToCart(addCartBtn.getAttribute('data-add-cart'));
    return;
  }
  const cartInc = target.closest('[data-cart-inc]');
  if (cartInc) {
    const id = cartInc.getAttribute('data-cart-inc');
    const found = state.cart.find((c) => c.id === id);
    if (found) {
      found.qty = Math.min(20, Number(found.qty || 1) + 1);
      persistCart(state.cart);
      updateCartBadge();
      renderCartDrawer();
    }
    return;
  }
  const cartDec = target.closest('[data-cart-dec]');
  if (cartDec) {
    const id = cartDec.getAttribute('data-cart-dec');
    const idx = state.cart.findIndex((c) => c.id === id);
    if (idx >= 0) {
      if (Number(state.cart[idx].qty || 1) <= 1) state.cart.splice(idx, 1);
      else state.cart[idx].qty -= 1;
      persistCart(state.cart);
      updateCartBadge();
      renderCartDrawer();
    }
    return;
  }
  const cartRem = target.closest('[data-cart-rem]');
  if (cartRem) {
    const id = cartRem.getAttribute('data-cart-rem');
    state.cart = state.cart.filter((c) => c.id !== id);
    persistCart(state.cart);
    updateCartBadge();
    renderCartDrawer();
    return;
  }
  if (target.closest('#btn-cart-checkout')) {
    if (!state.cart.length) return;
    closeModal('modal-cart');
    openCheckoutForItems([...state.cart]);
    return;
  }

  // Dedicated Checkout Page (#/checkout) Quantity & Payment Mode Controls
  const coInc = target.closest('[data-co-inc]');
  if (coInc) {
    const id = coInc.getAttribute('data-co-inc');
    const found = state.pendingCheckoutItems.find((c) => c.id === id);
    if (found) {
      found.qty = Math.min(20, Number(found.qty || 1) + 1);
      render();
    }
    return;
  }
  const coDec = target.closest('[data-co-dec]');
  if (coDec) {
    const id = coDec.getAttribute('data-co-dec');
    const idx = state.pendingCheckoutItems.findIndex((c) => c.id === id);
    if (idx >= 0) {
      if (Number(state.pendingCheckoutItems[idx].qty || 1) <= 1) state.pendingCheckoutItems.splice(idx, 1);
      else state.pendingCheckoutItems[idx].qty -= 1;
      render();
    }
    return;
  }
  const coRem = target.closest('[data-co-rem]');
  if (coRem) {
    const id = coRem.getAttribute('data-co-rem');
    state.pendingCheckoutItems = state.pendingCheckoutItems.filter((c) => c.id !== id);
    render();
    return;
  }
  if (target.closest('#page-co-mode-wallet')) {
    state.checkoutMode = 'wallet';
    render();
    return;
  }
  if (target.closest('#page-co-mode-direct')) {
    state.checkoutMode = 'direct';
    render();
    return;
  }
  if (target.closest('#btn-pco-recharge')) {
    state.dashTab = 'recharge';
    navigate('#/dashboard');
    return;
  }

  // Checkout Modal Payment Mode Switch (Wallet vs Direct bKash/Nagad)
  if (target.closest('#co-mode-wallet')) {
    state.checkoutMode = 'wallet';
    syncCheckoutPaymentModeUI();
    return;
  }
  if (target.closest('#co-mode-direct')) {
    state.checkoutMode = 'direct';
    syncCheckoutPaymentModeUI();
    return;
  }

  // Open Order Delivery & Credentials Modal
  const openOrderEl = target.closest('[data-open-order]');
  if (openOrderEl) {
    openOrderDetailModal(openOrderEl.getAttribute('data-open-order'));
    return;
  }

  // Copy Order Delivery Credentials
  const copyCredsBtn = target.closest('#btn-copy-od-creds');
  if (copyCredsBtn) {
    const txt = document.getElementById('od-credentials')?.textContent || '';
    if (txt) {
      try {
        await navigator.clipboard.writeText(txt);
        copyCredsBtn.textContent = 'Copied ✓';
        window.setTimeout(() => {
          copyCredsBtn.textContent = 'Copy Credentials';
        }, 1800);
      } catch {
        // Ignore
      }
    }
    return;
  }

  // Modal close buttons & backdrop clicks
  const closeBtn = target.closest('[data-close-modal]');
  if (closeBtn) {
    closeModal(closeBtn.getAttribute('data-close-modal'));
    return;
  }
  ['modal-cart', 'modal-checkout', 'modal-qr', 'modal-cv', 'modal-certificate', 'modal-order-detail'].forEach((id) => {
    const m = document.getElementById(id);
    if (m && target === m) closeModal(id);
  });

  // Products Category Filter & Pagination
  const prodCatBtn = target.closest('[data-products-cat]');
  if (prodCatBtn) {
    state.productsCategory = prodCatBtn.getAttribute('data-products-cat') || 'All';
    state.productsPage = 1;
    render();
    return;
  }
  const prodPageBtn = target.closest('[data-products-page]');
  if (prodPageBtn) {
    state.productsPage = Number(prodPageBtn.getAttribute('data-products-page') || 1);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const svcPageBtn = target.closest('[data-services-page]');
  if (svcPageBtn) {
    state.servicesPage = Number(svcPageBtn.getAttribute('data-services-page') || 1);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  // Admin: Open Full Member Profile & Portfolio Studio for ANY Member (MUST run before [data-open-portfolio]!)
  const adminEditMemBtn = target.closest('[data-admin-edit-member]');
  if (adminEditMemBtn && state.isAdmin) {
    e.stopPropagation();
    const uid = adminEditMemBtn.getAttribute('data-admin-edit-member');
    if (uid) {
      state.adminEditMemberUid = uid;
      navigate(`#/studio/${encodeURIComponent(uid)}`);
    }
    return;
  }

  // Admin Studio: Switch back to Own Profile
  if (target.closest('#btn-studio-edit-own')) {
    state.adminEditMemberUid = null;
    navigate('#/studio');
    return;
  }

  // Studio: 1-Click Copy Clean Transparent Cutout Photo from Hero Studio
  const useHeroPhotoBtn = target.closest('#btn-studio-use-hero-photo');
  if (useHeroPhotoBtn) {
    const heroPhoto = useHeroPhotoBtn.getAttribute('data-hero-photo') || '';
    const avatarInp = document.getElementById('st-avatar');
    const previewImg = document.getElementById('st-avatar-preview');
    if (heroPhoto && avatarInp) {
      avatarInp.value = heroPhoto;
      if (previewImg instanceof HTMLImageElement) {
        previewImg.src = heroPhoto;
        previewImg.classList.remove('hidden');
        previewImg.nextElementSibling?.classList.add('hidden');
      }
      useHeroPhotoBtn.textContent = 'Copied Hero Cutout ✓ — Click Save Below!';
    }
    return;
  }

  // Open Interactive In-House Tool Workspace (#/tool/<id>)
  const inHouseToolBtn = target.closest('[data-open-inhouse-tool]');
  if (inHouseToolBtn) {
    const tid = inHouseToolBtn.getAttribute('data-open-inhouse-tool');
    if (tid) navigate(`#/tool/${encodeURIComponent(tid)}`);
    return;
  }

  // In-House Tool Sign-In Gate Button (Stays on the Tool Page after Google Sign-In!)
  const toolSignInBtn = target.closest('#btn-tool-signin-gate');
  if (toolSignInBtn) {
    state.pendingToolId = toolSignInBtn.getAttribute('data-pending-tool') || state.toolId;
    void handleSignIn();
    return;
  }

  // Custom HTML/CSS/JS Tool Fullscreen Toggle
  if (target.closest('#btn-custom-tool-fullscreen')) {
    const container = document.getElementById('custom-tool-container');
    if (container && typeof container.requestFullscreen === 'function') {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        container.requestFullscreen().catch(() => {});
      }
    }
    return;
  }

  // Keyword Research Studio: Instant Sample Topics, Intent Filters & CSV Export
  const kwSampleBtn = target.closest('[data-kw-sample]');
  if (kwSampleBtn) {
    const sample = kwSampleBtn.getAttribute('data-kw-sample') || '';
    if (sample) {
      state.kwTool.topic = sample;
      state.kwTool.results = generateKeywordDataset(sample);
      state.kwTool.intentFilter = 'All';
      state.kwTool.searchFilter = '';
      render();
    }
    return;
  }
  const kwIntentBtn = target.closest('[data-kw-intent]');
  if (kwIntentBtn) {
    state.kwTool.intentFilter = kwIntentBtn.getAttribute('data-kw-intent') || 'All';
    render();
    return;
  }
  if (target.closest('#kw-download-csv-btn')) {
    exportKeywordCsv();
    return;
  }

  // Admin Catalog: Clear Single-File HTML/CSS/JS Tool Code Box
  if (target.closest('#btn-clear-tool-code')) {
    const codeEl = document.getElementById('cat-tool-code');
    if (codeEl) codeEl.value = '';
    return;
  }

  // Open Member Portfolio
  const pfBtn = target.closest('[data-open-portfolio]');
  if (pfBtn) {
    const slug = pfBtn.getAttribute('data-open-portfolio');
    if (slug) navigate(`#/portfolio/${encodeURIComponent(slug)}`);
    return;
  }

  // Toggle Portfolio Theme (Live Preview Override)
  if (target.closest('#btn-toggle-portfolio-theme')) {
    const all = [...state.members, ...(state.ownMember ? [state.ownMember] : [])];
    const active = all.find(
      (m) => String(m.portfolioSlug || '').toLowerCase() === String(state.portfolioSlug || '').toLowerCase(),
    );
    const currentEffective = state.portfolioThemeOverride
      ? state.portfolioTheme
      : active?.portfolioThemeMode === 'light'
        ? 'light'
        : active?.portfolioThemeMode === 'dark'
          ? 'dark'
          : 'dark';
    state.portfolioTheme = currentEffective === 'dark' ? 'light' : 'dark';
    state.portfolioThemeOverride = true;
    render();
    return;
  }

  // Portfolio Studio: Extract Matching Colors From Portrait Photo
  if (target.closest('#btn-studio-extract-colors')) {
    const avatarVal = String(document.getElementById('st-avatar')?.value || '').trim();
    const statusEl = document.getElementById('st-color-status');
    if (!avatarVal) {
      if (statusEl) statusEl.textContent = 'Upload or paste a portrait photo URL first to extract colors.';
      return;
    }
    if (statusEl) statusEl.textContent = 'Analyzing portrait colors...';
    const pal = await extractPaletteFromImage(avatarVal);
    const pHex = document.getElementById('st-color-primary');
    const pPick = document.getElementById('st-color-primary-picker');
    const sHex = document.getElementById('st-color-secondary');
    const sPick = document.getElementById('st-color-secondary-picker');
    if (pHex) pHex.value = pal.primary;
    if (pPick) pPick.value = pal.primary;
    if (sHex) sHex.value = pal.secondary;
    if (sPick) sPick.value = pal.secondary;
    if (statusEl) {
      statusEl.textContent = `Extracted photo colors: ${pal.primary} & ${pal.secondary} — click "Save & Publish Portfolio" to apply!`;
    }
    return;
  }

  // Portfolio Studio: Preset Swatch Buttons (Including Auto Photo Match)
  const swatchBtn = target.closest('[data-studio-swatch-p]');
  if (swatchBtn) {
    const p = swatchBtn.getAttribute('data-studio-swatch-p') || '';
    const s = swatchBtn.getAttribute('data-studio-swatch-s') || '';
    const pHex = document.getElementById('st-color-primary');
    const pPick = document.getElementById('st-color-primary-picker');
    const sHex = document.getElementById('st-color-secondary');
    const sPick = document.getElementById('st-color-secondary-picker');
    const autoCheck = document.getElementById('st-auto-color');
    const statusEl = document.getElementById('st-color-status');
    if (pHex) pHex.value = p;
    if (sHex) sHex.value = s;
    if (pPick && /^#[0-9a-f]{6}$/i.test(p)) pPick.value = p;
    if (sPick && /^#[0-9a-f]{6}$/i.test(s)) sPick.value = s;
    if (autoCheck && !p) autoCheck.checked = true;
    if (statusEl) {
      statusEl.textContent = p
        ? `Selected custom palette (${p} & ${s}) — click "Save & Publish Portfolio" to save!`
        : 'Auto Photo Match enabled — portfolio will dynamically match your portrait photo colors!';
    }
    return;
  }

  // Portfolio Studio: Quick Add Completed Work / Project
  const addWorkBtn = target.closest('#btn-studio-add-work');
  if (addWorkBtn) {
    const cat = String(document.getElementById('st-work-cat')?.value || 'Project').trim().replace(/\|/g, '/');
    const title = String(document.getElementById('st-work-title')?.value || '').trim().replace(/\|/g, '/');
    const desc = String(document.getElementById('st-work-desc')?.value || '').trim().replace(/\|/g, '/');
    const link = String(document.getElementById('st-work-link')?.value || '').trim().replace(/\|/g, '');
    const img = String(document.getElementById('st-work-img')?.value || '').trim().replace(/\|/g, '');
    const projBox = document.getElementById('st-projects');
    if (!title || !projBox) {
      addWorkBtn.textContent = 'Enter a Work Title First';
      window.setTimeout(() => {
        addWorkBtn.textContent = '+ Add to Portfolio Works List';
      }, 1800);
      return;
    }
    const lineParts = [cat || 'Project', title, desc || 'Featured client work.', link || ''];
    if (img) lineParts.push(img);
    const newLine = lineParts.join(' | ');
    const cur = String(projBox.value || '').trim();
    projBox.value = cur ? `${cur}\n${newLine}` : newLine;
    ['st-work-cat', 'st-work-title', 'st-work-desc', 'st-work-link', 'st-work-img'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    addWorkBtn.textContent = 'Added ✓ — Remember to Save Portfolio';
    window.setTimeout(() => {
      addWorkBtn.textContent = '+ Add to Portfolio Works List';
    }, 2200);
    return;
  }

  // Copy Portfolio URL
  const copyBtn = target.closest('#btn-copy-portfolio-url');
  if (copyBtn) {
    const url = copyBtn.getAttribute('data-copy-url') || window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      copyBtn.textContent = 'Copied Link ✓';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy Portfolio URL';
      }, 2000);
    } catch {
      // Ignore
    }
    return;
  }

  // Order Service / Tool / Digital Product
  const orderBtn = target.closest('[data-order-item]');
  if (orderBtn) {
    openCheckoutModal(orderBtn.getAttribute('data-order-item'));
    return;
  }

  // Built-in Live Tools (CV / Reels Workspace / QR Modal)
  const builtInBtn = target.closest('[data-launch-builtin]');
  if (builtInBtn) {
    const kind = builtInBtn.getAttribute('data-launch-builtin');
    if (kind === 'builtin:cv') navigate('#/tool/tool_inhouse_cv_maker');
    if (kind === 'builtin:reels-maker') navigate('#/tool/tool_inhouse_reels_maker');
    if (kind === 'builtin:qr') openModal('modal-qr');
    return;
  }

  // Checkout -> Go to Recharge
  if (target.closest('#btn-co-recharge')) {
    closeModal('modal-checkout');
    state.dashTab = 'recharge';
    navigate('#/dashboard');
    return;
  }

  // Multi-Slide Hero Controls
  const heroGoto = target.closest('[data-hero-goto]');
  if (heroGoto) {
    state.heroSlideIndex = Number(heroGoto.getAttribute('data-hero-goto') || 0);
    render();
    return;
  }
  if (target.closest('#btn-hero-prev')) {
    const len = state.heroSlides.length || 1;
    state.heroSlideIndex = (state.heroSlideIndex - 1 + len) % len;
    render();
    return;
  }
  if (target.closest('#btn-hero-next')) {
    const len = state.heroSlides.length || 1;
    state.heroSlideIndex = (state.heroSlideIndex + 1) % len;
    render();
    return;
  }

  // Certificate Preview / Print
  const certBtn = target.closest('[data-view-cert]');
  if (certBtn) {
    openCertificateModal(certBtn.getAttribute('data-view-cert'));
    return;
  }
  if (target.closest('#btn-print-cert')) {
    window.print();
    return;
  }

  // Dashboard Tabs
  const dTab = target.closest('[data-dash-tab]');
  if (dTab) {
    state.dashTab = dTab.getAttribute('data-dash-tab') || 'overview';
    state.deleteConfirmOpen = false;
    render();
    return;
  }

  // Member Work Desk: Claim Client Order
  const claimBtn = target.closest('[data-claim-order]');
  if (claimBtn && state.user) {
    const orderId = claimBtn.getAttribute('data-claim-order');
    try {
      await memberClaimOrder(state.user, state.ownMember, orderId, 'processing');
      await loadUserContext(state.user);
      showDashToast('Project claimed! Client can now see your name on their order.');
    } catch (err) {
      showDashToast(err?.message || 'Could not claim order.', true);
    }
    return;
  }

  // Delete Own Account Flow (Settings / Dashboard)
  if (target.closest('#btn-open-delete-account')) {
    state.deleteConfirmOpen = true;
    render();
    return;
  }
  if (target.closest('#btn-cancel-delete-account')) {
    state.deleteConfirmOpen = false;
    render();
    return;
  }
  if (target.closest('#btn-confirm-delete-account')) {
    const fb = document.getElementById('delete-account-feedback');
    try {
      await deleteOwnAccount(state.user);
      state.user = null;
      state.userAccount = null;
      state.isAdmin = false;
      state.ownMember = null;
      state.orders = [];
      state.transactions = [];
      state.inquiries = [];
      state.teamOrders = [];
      state.teamInquiries = [];
      state.deleteConfirmOpen = false;
      navigate('#/home');
    } catch (err) {
      if (fb) {
        fb.textContent = err?.message || 'Could not delete account. Try signing in freshly and retrying.';
        fb.classList.remove('hidden');
      }
    }
    return;
  }

  // Admin Tabs & Actions
  const aTab = target.closest('[data-admin-tab]');
  if (aTab) {
    state.adminTab = aTab.getAttribute('data-admin-tab') || 'users';
    render();
    return;
  }
  if (target.closest('#btn-admin-refresh')) {
    await refreshAdmin();
    showAdminToast('Live Firestore data refreshed.');
    return;
  }
  if (target.closest('#btn-admin-ai-check')) {
    await checkAdminAiServerStatus(true);
    return;
  }

  const grantUid = target.closest('[data-admin-grant]')?.getAttribute('data-admin-grant');
  if (grantUid && state.adminData) {
    const u = state.adminData.users.find((x) => x.uid === grantUid);
    if (u) {
      await adminGrantRole(state.user, u);
      await refreshAdmin();
      showAdminToast(`${u.displayName} is now an Admin.`);
    }
    return;
  }

  const revokeUid = target.closest('[data-admin-revoke]')?.getAttribute('data-admin-revoke');
  if (revokeUid) {
    await adminRevokeRole(revokeUid);
    await refreshAdmin();
    showAdminToast('Admin access revoked.');
    return;
  }

  const resetAiBtn = target.closest('[data-reset-ai-cv]');
  if (resetAiBtn && state.isAdmin) {
    const uid = resetAiBtn.getAttribute('data-reset-ai-cv') || '';
    const email = resetAiBtn.getAttribute('data-reset-ai-email') || '';
    if (uid) {
      resetAiBtn.disabled = true;
      try {
        await adminResetUserAiCvQuota(uid, email, 3);
        await refreshAdmin();
        showAdminToast(`AI CV quota reset to 3/3 for ${email || uid}.`);
      } catch (err) {
        showAdminToast(err?.message || 'Could not reset AI CV quota.', true);
      }
    }
    return;
  }

  const remMemUid = target.closest('[data-admin-remove-member]')?.getAttribute('data-admin-remove-member');
  if (remMemUid) {
    try {
      await adminRemoveMember(remMemUid);
      await refreshAdmin();
      showAdminToast('Member removed from directory & Hero lineup.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not remove member.', true);
    }
    return;
  }

  // Admin Hero Photo Studio: Connect Standalone Hero Profile Directly to a Registered Account (Merges Duplicates!)
  const linkHeroBtn = target.closest('[data-link-hero-to-user]');
  if (linkHeroBtn && state.isAdmin && state.adminData) {
    const sourceMemberId = linkHeroBtn.getAttribute('data-link-hero-to-user');
    const selectEl = document.querySelector(`[data-hero-link-select="${sourceMemberId}"]`);
    const targetUid = selectEl instanceof HTMLSelectElement ? selectEl.value : '';
    if (!targetUid) {
      showAdminToast('Please choose a registered account from the dropdown first.', true);
      return;
    }
    const targetUser = (state.adminData.users || []).find((u) => u.uid === targetUid);
    if (!targetUser) {
      showAdminToast('Selected user account was not found.', true);
      return;
    }
    const origText = linkHeroBtn.textContent || 'Connect Account';
    linkHeroBtn.disabled = true;
    linkHeroBtn.textContent = 'Connecting...';
    try {
      const linked = await adminLinkAccountToMemberProfile({
        targetUid,
        sourceMemberId,
        userEmail: targetUser.email || '',
        userName: targetUser.displayName || '',
        userPhotoUrl: targetUser.photoUrl || '',
      });
      await refreshAdmin();
      if (state.user) await loadUserContext(state.user);
      showAdminToast(`Connected "${linked.displayName}" to ${targetUser.email}! Duplicate removed & Portfolio Studio linked.`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not connect account to Hero profile.', true);
    } finally {
      linkHeroBtn.disabled = false;
      linkHeroBtn.textContent = origText;
    }
    return;
  }

  // Admin Hero Photo Studio: Swap Left / Right Stage Slots
  const swapSpec = target.closest('[data-swap-hero-slots]')?.getAttribute('data-swap-hero-slots');
  if (swapSpec && state.isAdmin && state.adminData) {
    const [slotA, slotB] = swapSpec.split('|');
    if (slotA && slotB) {
      try {
        const sortedMembers = [...(state.adminData.members || [])].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        const { slots } = resolveHeroSquadSlots(sortedMembers);
        const memA = slots[slotA];
        const memB = slots[slotB];
        const updates = [];
        if (memA) updates.push({ uid: memA.uid, heroSlot: slotB, featured: true, memberTier: 'core' });
        if (memB) updates.push({ uid: memB.uid, heroSlot: slotA, featured: true, memberTier: 'core' });
        if (updates.length) {
          await adminBatchUpdateMembers(updates);
          await refreshAdmin();
          showAdminToast('Hero photo positions swapped live!');
        }
      } catch (err) {
        showAdminToast(err?.message || 'Could not swap Hero slots.', true);
      }
    }
    return;
  }

  // Admin Hero Photo Studio: Move Member Serial Up / Down
  const moveSpec = target.closest('[data-member-move]')?.getAttribute('data-member-move');
  if (moveSpec && state.isAdmin && state.adminData) {
    const [uid, dir] = moveSpec.split('|');
    const sorted = [...(state.adminData.members || [])].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const idx = sorted.findIndex((m) => m.uid === uid);
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (idx >= 0 && swapIdx >= 0 && swapIdx < sorted.length) {
      try {
        const a = sorted[idx];
        const b = sorted[swapIdx];
        const orderA = Number(a.sortOrder ?? idx + 1);
        const orderB = Number(b.sortOrder ?? swapIdx + 1);
        const nextA = orderA === orderB ? swapIdx + 1 : orderB;
        const nextB = orderA === orderB ? idx + 1 : orderA;
        await adminBatchUpdateMembers([
          { uid: a.uid, sortOrder: nextA },
          { uid: b.uid, sortOrder: nextB },
        ]);
        await refreshAdmin();
        showAdminToast(`Updated serial order for ${a.displayName}.`);
      } catch (err) {
        showAdminToast(err?.message || 'Could not change serial order.', true);
      }
    }
    return;
  }

  const appTxId = target.closest('[data-approve-tx]')?.getAttribute('data-approve-tx');
  if (appTxId && state.adminData) {
    const tx = state.adminData.transactions.find((t) => t.id === appTxId);
    if (tx) {
      try {
        const wal = state.adminData.wallets.find((w) => w.uid === tx.uid) || null;
        await adminApproveDeposit(tx, wal, state.adminData.orders || []);
        await refreshAdmin();
        if (state.user) await loadUserContext(state.user);
        const isDirect = String(tx.note || '').startsWith('Direct Order Payment:');
        showAdminToast(
          isDirect
            ? `Verified ৳${tx.amount} TrxID & confirmed order for ${tx.userName}!`
            : `Approved ৳${tx.amount} recharge & credited ${tx.userName}'s wallet.`,
        );
      } catch (err) {
        showAdminToast(err?.message || 'Could not approve payment.', true);
      }
    }
    return;
  }

  const quickConfirmOrderId = target.closest('[data-quick-confirm-order]')?.getAttribute('data-quick-confirm-order');
  if (quickConfirmOrderId) {
    try {
      await adminUpdateOrderStatus(quickConfirmOrderId, 'processing');
      await refreshAdmin();
      showAdminToast('Order confirmed & moved to IN PROGRESS!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not confirm order.', true);
    }
    return;
  }

  const rejTxId = target.closest('[data-reject-tx]')?.getAttribute('data-reject-tx');
  if (rejTxId) {
    try {
      await adminRejectDeposit(rejTxId);
      await refreshAdmin();
      showAdminToast('Payment request rejected.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not reject payment.', true);
    }
    return;
  }

  // Admin Catalog: Edit Any Product / Service / Tool, Cancel Edit, Filter
  const editCatId = target.closest('[data-edit-catalog]')?.getAttribute('data-edit-catalog');
  if (editCatId) {
    state.adminEditCatalogId = editCatId;
    if (state.view !== 'admin') {
      state.adminTab = 'catalog';
      navigate('#/admin');
    } else {
      render();
    }
    window.setTimeout(() => {
      document.getElementById('admin-catalog-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    return;
  }
  if (target.closest('#btn-cancel-edit-catalog')) {
    state.adminEditCatalogId = null;
    render();
    return;
  }
  const adminCatFilterBtn = target.closest('[data-admin-cat-filter]');
  if (adminCatFilterBtn) {
    state.adminCatalogFilter = adminCatFilterBtn.getAttribute('data-admin-cat-filter') || 'all';
    render();
    return;
  }

  const delCatId = target.closest('[data-del-catalog]')?.getAttribute('data-del-catalog');
  if (delCatId) {
    try {
      await adminDeleteCatalogItem(delCatId);
      if (state.adminEditCatalogId === delCatId) state.adminEditCatalogId = null;
      await refreshAdmin();
      showAdminToast('Item deleted.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not delete item.', true);
    }
    return;
  }

  const syncCatBtn = target.closest('#btn-sync-default-catalog');
  if (syncCatBtn && state.isAdmin) {
    syncCatBtn.disabled = true;
    const orig = syncCatBtn.textContent;
    syncCatBtn.textContent = 'Syncing products...';
    try {
      const existingIds = (state.adminData?.services || []).map((s) => s.id);
      const count = await adminSyncDefaultCatalog(existingIds);
      await refreshAdmin();
      showAdminToast(count > 0 ? `Synced ${count} store items to Firestore Cloud!` : 'All store items are already synced.');
    } catch (err) {
      syncCatBtn.disabled = false;
      syncCatBtn.textContent = orig;
      showAdminToast(err?.message || 'Could not sync catalog.', true);
    }
    return;
  }

  const delCertId = target.closest('[data-del-cert]')?.getAttribute('data-del-cert');
  if (delCertId) {
    try {
      await adminDeleteCertificate(delCertId);
      await refreshAdmin();
      showAdminToast('Certificate deleted.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not delete certificate.', true);
    }
    return;
  }

  const delPostId = target.closest('[data-del-post]')?.getAttribute('data-del-post');
  if (delPostId) {
    try {
      await adminDeletePost(delPostId);
      await refreshAdmin();
      showAdminToast('Announcement deleted.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not delete announcement.', true);
    }
    return;
  }

  const delInqId = target.closest('[data-del-inq]')?.getAttribute('data-del-inq');
  if (delInqId) {
    try {
      await adminDeleteInquiry(delInqId);
      await refreshAdmin();
      showAdminToast('Inquiry deleted.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not delete inquiry.', true);
    }
    return;
  }

  const delSlideId = target.closest('[data-del-slide]')?.getAttribute('data-del-slide');
  if (delSlideId) {
    try {
      await adminDeleteSlide(delSlideId);
      await refreshAdmin();
      showAdminToast('Hero slide deleted.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not delete Hero slide.', true);
    }
    return;
  }

  if (target.closest('#btn-seed-hero-slides')) {
    try {
      await Promise.all(DEFAULT_HERO_SLIDES.map((s) => adminSaveSlide(s.id, s)));
      await refreshAdmin();
      showAdminToast('Default 3 Hero Slides saved to Firestore — now editable live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save default Hero slides.', true);
    }
    return;
  }
});

// ---------- UNIVERSAL IMAGE UPLOAD + STATUS DROPDOWN HANDLERS ----------
document.addEventListener('change', async (e) => {
  const target = e.target;

  // 1. Direct Image File Upload (Compresses & writes data URL into paired URL input!)
  if (target instanceof HTMLInputElement && target.type === 'file' && target.hasAttribute('data-upload-target')) {
    const file = target.files?.[0];
    const targetId = target.getAttribute('data-upload-target');
    const preserveAlpha = target.getAttribute('data-upload-alpha') === '1';
    const urlInput = targetId ? document.getElementById(targetId) : null;
    if (!file || !urlInput) return;

    const prevPlaceholder = urlInput.placeholder;
    urlInput.placeholder = 'Compressing image...';
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: preserveAlpha ? 680 : 1080,
        preserveAlpha,
        quality: 0.82,
      });
      urlInput.value = dataUrl;
      urlInput.placeholder = prevPlaceholder;
      if (targetId === 'st-avatar') {
        const previewImg = document.getElementById('st-avatar-preview');
        if (previewImg instanceof HTMLImageElement) {
          previewImg.src = dataUrl;
          previewImg.classList.remove('hidden');
          previewImg.nextElementSibling?.classList.add('hidden');
        }
        const autoEl = document.getElementById('st-auto-color');
        const pHex = document.getElementById('st-color-primary');
        if (autoEl?.checked && pHex && !pHex.value.trim()) {
          extractPaletteFromImage(dataUrl)
            .then((pal) => {
              const pPick = document.getElementById('st-color-primary-picker');
              const sPick = document.getElementById('st-color-secondary-picker');
              const statusEl = document.getElementById('st-color-status');
              if (pPick) pPick.value = pal.primary;
              if (sPick) sPick.value = pal.secondary;
              if (statusEl) {
                statusEl.textContent = `Auto-matched portrait palette: ${pal.primary} & ${pal.secondary} — save portfolio to publish!`;
              }
            })
            .catch(() => {});
        }
      }
      if (state.view === 'admin') {
        showAdminToast(`Uploaded "${file.name}" (${Math.round(dataUrl.length / 1024)} KB) — click Save to publish!`);
      } else if (state.view === 'dashboard') {
        showDashToast(`Uploaded "${file.name}" — click Save!`);
      }
    } catch (err) {
      urlInput.placeholder = prevPlaceholder;
      const msg = err?.message || 'Image upload failed.';
      if (state.view === 'admin') showAdminToast(msg, true);
      else if (state.view === 'dashboard') showDashToast(msg, true);
      else {
        const fb = document.getElementById('sp-feedback') || document.getElementById('studio-feedback');
        if (fb) {
          fb.className = 'mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-200';
          fb.textContent = msg;
          fb.classList.remove('hidden');
        }
      }
    }
    target.value = '';
    return;
  }

  // 1b. Direct Order Delivery File Attachment Upload (<=240 KB Data URL + auto filename)
  if (target instanceof HTMLInputElement && target.type === 'file' && target.hasAttribute('data-file-upload-target')) {
    const file = target.files?.[0];
    const urlTargetId = target.getAttribute('data-file-upload-target');
    const nameTargetId = target.getAttribute('data-file-name-target');
    const urlInput = urlTargetId ? document.getElementById(urlTargetId) : null;
    const nameInput = nameTargetId ? document.getElementById(nameTargetId) : null;
    if (!file || !urlInput) return;
    try {
      const { dataUrl, fileName } = await readDeliveryFile(file);
      urlInput.value = dataUrl;
      if (nameInput) nameInput.value = fileName;
      showAdminToast(`Attached "${fileName}" (${Math.round(file.size / 1024)} KB) — click Save & Send Delivery!`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not attach file.', true);
    }
    target.value = '';
    return;
  }

  // 1c. Admin Single-File HTML/CSS/JS Tool File Uploader (.html / .htm / .txt -> #cat-tool-code)
  if (target instanceof HTMLInputElement && target.type === 'file' && target.id === 'cat-tool-file') {
    const file = target.files?.[0];
    const codeArea = document.getElementById('cat-tool-code');
    if (!file || !codeArea) return;
    if (file.size > 345000) {
      showAdminToast('HTML tool file is too large (max 340 KB). Minify or trim unused assets and retry.', true);
      target.value = '';
      return;
    }
    try {
      const text = await file.text();
      codeArea.value = text;
      const typeSel = document.getElementById('cat-type');
      if (typeSel instanceof HTMLSelectElement) typeSel.value = 'tool';
      showAdminToast(`Loaded "${file.name}" (${Math.round(text.length / 1024)} KB) into Tool Code Box — click Publish/Update!`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not read HTML file.', true);
    }
    target.value = '';
    return;
  }

  // 2. Admin Studio Target Switcher + Access Mode + Hero Stage Slot + Checkout Payment Method + Status Dropdowns
  if (!(target instanceof HTMLSelectElement)) return;
  if (target.id === 'admin-studio-target-select' && state.isAdmin) {
    const chosen = target.value;
    if (!chosen || chosen === state.user?.uid) {
      state.adminEditMemberUid = null;
      navigate('#/studio');
    } else {
      state.adminEditMemberUid = chosen;
      navigate(`#/studio/${encodeURIComponent(chosen)}`);
    }
    return;
  }
  if (target.id === 'cat-access-mode') {
    const priceEl = document.getElementById('cat-price');
    const unitEl = document.getElementById('cat-unit');
    if (target.value === 'free') {
      if (priceEl) priceEl.value = '0';
      if (unitEl && !String(unitEl.value || '').trim()) unitEl.value = 'Free · Account Required';
    } else if (priceEl && Number(priceEl.value || 0) <= 0) {
      priceEl.focus();
    }
    return;
  }
  if (target.hasAttribute('data-assign-hero-slot') && state.isAdmin && state.adminData) {
    const slotKey = target.getAttribute('data-assign-hero-slot');
    const chosenUid = target.value;
    try {
      const members = state.adminData.members || [];
      const updates = [];
      // Clear any member currently locked into this slot
      members
        .filter((m) => m.heroSlot === slotKey && m.uid !== chosenUid)
        .forEach((m) => updates.push({ uid: m.uid, heroSlot: 'auto' }));
      if (chosenUid) {
        updates.push({ uid: chosenUid, heroSlot: slotKey, featured: true, memberTier: 'core' });
      }
      if (updates.length) {
        await adminBatchUpdateMembers(updates);
        await refreshAdmin();
        showAdminToast(chosenUid ? `Assigned photo to ${slotKey.toUpperCase()} slot!` : `Cleared ${slotKey.toUpperCase()} slot to Auto.`);
      }
    } catch (err) {
      showAdminToast(err?.message || 'Could not update Hero slot.', true);
    }
    return;
  }
  if (target.id === 'hero-autoplay-toggle' && state.isAdmin) {
    const enabled = Boolean(target.checked);
    try {
      await adminSaveSiteConfig({
        ...state.siteConfig,
        heroAutoPlay: enabled,
      });
      await refreshAdmin();
      showAdminToast(enabled ? 'Hero slide auto-rotation enabled (6s).' : 'Hero slide auto-rotation paused.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not update Hero auto-play setting.', true);
    }
    return;
  }
  if (target.id === 'co-pay-method') {
    syncCheckoutPaymentNumberUI();
    return;
  }
  if (target.hasAttribute('data-order-status')) {
    const oid = target.getAttribute('data-order-status');
    try {
      await adminUpdateOrderStatus(oid, target.value);
      await refreshAdmin();
      showAdminToast('Order status updated.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not update order status.', true);
    }
  } else if (target.hasAttribute('data-member-order-status') && state.user) {
    const oid = target.getAttribute('data-member-order-status');
    try {
      await memberClaimOrder(state.user, state.ownMember, oid, target.value);
      await loadUserContext(state.user);
      showDashToast(`Order updated to ${target.value.toUpperCase()}.`);
    } catch (err) {
      showDashToast(err?.message || 'Could not update order status.', true);
    }
  } else if (target.hasAttribute('data-inq-status')) {
    const iid = target.getAttribute('data-inq-status');
    try {
      await adminUpdateInquiryStatus(iid, target.value);
      await refreshAdmin();
      showAdminToast('Inquiry status updated.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not update inquiry status.', true);
    }
  }
});

// ---------- FORM SUBMISSIONS ----------
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;

  // 1. Home Bottom Contact Form -> Inbox
  if (form.id === 'home-inquiry-form') {
    e.preventDefault();
    const fb = document.getElementById('inq-feedback');
    if (!state.user) {
      await handleSignIn();
      return;
    }
    const name = document.getElementById('inq-name')?.value?.trim() || '';
    const email = document.getElementById('inq-email')?.value?.trim() || '';
    const serviceType = document.getElementById('inq-service')?.value || 'General';
    const message = document.getElementById('inq-message')?.value?.trim() || '';
    if (!name || !email.includes('@') || message.length < 5) {
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-200';
      fb.textContent = 'Please enter your name, valid email, and message (at least 5 characters).';
      return;
    }
    try {
      await submitContactInquiry(state.user, { name, email, serviceType, message });
      await loadUserContext(state.user);
      fb.className = 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-200';
      fb.textContent = 'Message sent! Track replies anytime inside Dashboard → Inbox.';
      form.reset();
    } catch (err) {
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-200';
      fb.textContent = err?.message || 'Could not submit inquiry.';
    }
    return;
  }

  // 1b. Services Page Custom Project Brief Form -> Inbox
  if (form.id === 'custom-service-brief-form') {
    e.preventDefault();
    const fb = document.getElementById('csb-feedback');
    if (!state.user) {
      await handleSignIn();
      return;
    }
    const serviceType = document.getElementById('csb-type')?.value || 'Custom Service';
    const budget = document.getElementById('csb-budget')?.value?.trim() || '';
    const details = document.getElementById('csb-details')?.value?.trim() || '';
    if (details.length < 6) {
      fb.className = 'mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = 'Please provide a brief description of your project.';
      return;
    }
    try {
      const fullMsg = budget ? `Budget: ${budget} — ${details}` : details;
      await submitContactInquiry(state.user, {
        name: state.userAccount?.displayName || state.user.displayName || 'Client',
        email: state.user.email || 'client@klorixtech.sites.bd',
        serviceType,
        message: fullMsg,
      });
      await loadUserContext(state.user);
      fb.className = 'mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-200';
      fb.textContent = 'Custom service brief sent to KLORIX Specialists! Check Dashboard → Inbox for replies.';
      form.reset();
    } catch (err) {
      fb.className = 'mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = err?.message || 'Could not submit brief.';
    }
    return;
  }

  // 1c. Dashboard Inbox Send Form
  if (form.id === 'dash-inbox-send-form') {
    e.preventDefault();
    const fb = document.getElementById('di-feedback');
    const topic = document.getElementById('di-topic')?.value || 'Order Support';
    const msg = document.getElementById('di-message')?.value?.trim() || '';
    if (msg.length < 5) {
      fb.className = 'mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = 'Please enter at least 5 characters.';
      return;
    }
    try {
      await submitContactInquiry(state.user, {
        name: state.userAccount?.displayName || state.user.displayName || 'Client',
        email: state.user.email || 'client@klorixtech.sites.bd',
        serviceType: topic,
        message: msg,
      });
      await loadUserContext(state.user);
      showDashToast('Message sent to KLORIX Desk!');
    } catch (err) {
      fb.className = 'mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = err?.message || 'Could not send message.';
    }
    return;
  }

  // 1d. Admin or Member Reply to Client Inbox Thread
  if (form.classList.contains('inbox-reply-form')) {
    e.preventDefault();
    const inquiryId = form.getAttribute('data-inquiry-id');
    const fd = new FormData(form);
    const replyText = String(fd.get('replyText') || '').trim();
    const status = String(fd.get('status') || 'reviewed');
    if (!inquiryId || !replyText) return;
    try {
      await replyToInquiry(state.user, state.ownMember, inquiryId, replyText, status);
      if (state.view === 'admin') {
        await refreshAdmin();
        showAdminToast('Reply sent to client Dashboard Inbox!');
      } else {
        await loadUserContext(state.user);
        showDashToast('Reply sent to client Dashboard Inbox!');
      }
    } catch (err) {
      if (state.view === 'admin') showAdminToast(err?.message || 'Reply failed.', true);
      else showDashToast(err?.message || 'Reply failed.', true);
    }
    return;
  }

  // 2a. Dedicated Order Now / Checkout Page (#/checkout) Submission -> My Orders
  if (form.id === 'page-checkout-form') {
    e.preventDefault();
    const items = state.pendingCheckoutItems;
    const fb = document.getElementById('pco-feedback');
    const submitBtn = document.getElementById('btn-pco-submit');
    if (!items.length || !state.user) return;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Order...';
    }
    try {
      const rawReq = document.getElementById('pco-req')?.value?.trim() || '';
      const senderNum = document.getElementById('pco-sender')?.value?.trim() || '';
      const paymentMethod = document.getElementById('pco-method')?.value || 'bKash Personal';
      const transactionId = document.getElementById('pco-trx')?.value?.trim() || '';
      const requirements = senderNum ? `Sender: ${senderNum}${rawReq ? ` · ${rawReq}` : ''}` : rawReq;

      await placeOrderCheckout(state.user, state.wallet, items, {
        paymentMode: state.checkoutMode,
        paymentMethod,
        transactionId,
        requirements,
      });

      const checkedIds = new Set(items.map((i) => i.id));
      state.cart = state.cart.filter((c) => !checkedIds.has(c.id));
      persistCart(state.cart);
      updateCartBadge();
      state.pendingCheckoutItems = [];

      await loadUserContext(state.user);
      state.dashTab = 'orders';
      navigate('#/dashboard');
      showDashToast(
        state.checkoutMode === 'direct'
          ? 'Order submitted with TrxID! Admin will verify your payment and deliver right here in My Orders.'
          : 'Order confirmed & paid from KLORIX Wallet! Track your delivery in My Orders.',
      );
    } catch (err) {
      if (fb) {
        fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200';
        fb.textContent = err?.message || 'Could not submit order.';
        fb.classList.remove('hidden');
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = state.checkoutMode === 'direct' ? 'Confirm & Submit Order' : 'Confirm & Pay from Wallet';
      }
    }
    return;
  }

  // 2. Modal Dual-Payment Checkout Confirm (Wallet OR Direct bKash/Nagad TrxID) -> My Orders
  if (form.id === 'checkout-form') {
    e.preventDefault();
    const items = state.pendingCheckoutItems;
    const fb = document.getElementById('co-feedback');
    if (!items.length || !state.user) return;
    try {
      const requirements = document.getElementById('co-req')?.value?.trim() || '';
      const paymentMethod = document.getElementById('co-pay-method')?.value || 'bKash Personal';
      const transactionId = document.getElementById('co-trx-id')?.value?.trim() || '';

      await placeOrderCheckout(state.user, state.wallet, items, {
        paymentMode: state.checkoutMode,
        paymentMethod,
        transactionId,
        requirements,
      });

      // Clear cart if we just checked out the cart items
      if (items.length > 1 || (state.cart.length === 1 && state.cart[0].id === items[0].id)) {
        state.cart = [];
        persistCart(state.cart);
        updateCartBadge();
      }

      await loadUserContext(state.user);
      closeModal('modal-checkout');
      state.dashTab = 'orders';
      navigate('#/dashboard');
      showDashToast(
        state.checkoutMode === 'direct'
          ? 'Order placed with TrxID! Admin has been notified to verify your payment.'
          : 'Order confirmed and paid from KLORIX Wallet!',
      );
    } catch (err) {
      fb.className = 'mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = err?.message || 'Order failed.';
      fb.classList.remove('hidden');
    }
    return;
  }

  // 3. Settings Page Profile Save
  if (form.id === 'settings-profile-form') {
    e.preventDefault();
    const fb = document.getElementById('sp-feedback');
    try {
      const displayName = document.getElementById('sp-name')?.value?.trim() || state.user.displayName || 'Client';
      const photoUrl = document.getElementById('sp-photo')?.value?.trim() || '';
      const phone = document.getElementById('sp-phone')?.value?.trim() || '';
      const location = document.getElementById('sp-location')?.value?.trim() || '';
      const headline = document.getElementById('sp-headline')?.value?.trim() || '';
      const bio = document.getElementById('sp-bio')?.value?.trim() || '';
      await updateUserAccountSettings(state.user, { displayName, photoUrl, phone, location, headline, bio });
      await loadUserContext(state.user);
      const fbAfter = document.getElementById('sp-feedback');
      if (fbAfter) {
        fbAfter.className = 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200';
        fbAfter.textContent = 'Profile details and photo updated!';
        fbAfter.classList.remove('hidden');
      }
    } catch (err) {
      if (fb) {
        fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200';
        fb.textContent = err?.message || 'Could not save profile.';
        fb.classList.remove('hidden');
      }
    }
    return;
  }

  // 3b. Settings Page Account Customization Save
  if (form.id === 'settings-customization-form') {
    e.preventDefault();
    const fb = document.getElementById('scust-feedback');
    if (!state.user) return;
    try {
      await updateUserAccountSettings(state.user, {
        themePref: state.theme,
        accentColor: state.accentColor,
        circuitMode: state.circuitMode,
        notifyOrders: Boolean(document.getElementById('sc-not-orders')?.checked),
        notifyInbox: Boolean(document.getElementById('sc-not-inbox')?.checked),
        notifyNews: Boolean(document.getElementById('sc-not-news')?.checked),
      });
      await loadUserContext(state.user);
      const fbAfter = document.getElementById('scust-feedback');
      if (fbAfter) {
        fbAfter.className = 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200';
        fbAfter.textContent = 'Account customization & notification preferences saved!';
        fbAfter.classList.remove('hidden');
      }
    } catch (err) {
      if (fb) {
        fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200';
        fb.textContent = err?.message || 'Could not save preferences.';
        fb.classList.remove('hidden');
      }
    }
    return;
  }

  // 4. Dashboard Recharge Form
  if (form.id === 'dash-recharge-form') {
    e.preventDefault();
    const fb = document.getElementById('d-rc-feedback');
    try {
      await submitRechargeRequest(state.user, {
        paymentMethod: document.getElementById('d-rc-method')?.value,
        amount: document.getElementById('d-rc-amount')?.value,
        referenceId: document.getElementById('d-rc-trx')?.value,
        note: document.getElementById('d-rc-note')?.value,
      });
      await loadUserContext(state.user);
      showDashToast('Recharge request submitted! Admin will verify your TrxID and credit your wallet.');
    } catch (err) {
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-200';
      fb.textContent = err?.message || 'Submission failed.';
      fb.classList.remove('hidden');
    }
    return;
  }

  // 4b. In-House Keyword Research Studio Form Submit
  if (form.id === 'kw-research-form') {
    e.preventDefault();
    const topic = String(document.getElementById('kw-topic-input')?.value || '').trim();
    if (!topic) return;
    state.kwTool.topic = topic;
    state.kwTool.results = generateKeywordDataset(topic);
    state.kwTool.intentFilter = 'All';
    state.kwTool.searchFilter = '';
    render();
    return;
  }

  // 5. Member Portfolio Studio Save (Supports Own Profile + Full Admin Editing of ANY Member Profile!)
  if (form.id === 'portfolio-studio-form') {
    e.preventDefault();
    const fb = document.getElementById('studio-feedback');
    const targetUid = form.getAttribute('data-target-uid') || state.user?.uid || '';
    const isAdminEditingAny = Boolean(state.isAdmin && targetUid);

    const parseLines = (id, mapper) =>
      String(document.getElementById(id)?.value || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => mapper(l.split('|').map((p) => p.trim())));

    const input = {
      displayName: document.getElementById('st-name')?.value,
      portfolioSlug: document.getElementById('st-slug')?.value,
      roleTitle: state.isAdmin ? document.getElementById('st-role')?.value : state.ownMember?.roleTitle,
      avatarUrl: document.getElementById('st-avatar')?.value,
      department: document.getElementById('st-dept')?.value,
      bio: document.getElementById('st-bio')?.value,
      publicEmail: document.getElementById('st-email')?.value,
      publicPhone: document.getElementById('st-phone')?.value,
      location: document.getElementById('st-loc')?.value,
      birthDate: document.getElementById('st-birth')?.value,
      bloodGroup: document.getElementById('st-blood')?.value,
      languages: String(document.getElementById('st-langs')?.value || '').split(',').map((s) => s.trim()).filter(Boolean),
      skills: String(document.getElementById('st-skills')?.value || '').split(',').map((s) => s.trim()).filter(Boolean),
      portfolioStats: parseLines('st-stats', ([value, label]) => ({ value: value || '1+', label: label || 'Metric' })),
      portfolioProjects: parseLines('st-projects', ([category, title, description, link, imageUrl]) => ({
        category: category || 'Project',
        title: title || 'Featured Project',
        description: description || '',
        link: link || '',
        imageUrl: imageUrl || '',
      })),
      portfolioTimeline: parseLines('st-timeline', ([year, title, org, description]) => ({
        year: year || '2026',
        title: title || 'Role',
        org: org || 'KLORIX TECH',
        description: description || '',
      })),
      portfolioCerts: parseLines('st-certs', ([year, title, issuer]) => ({
        year: year || '2026',
        title: title || 'Certification',
        issuer: issuer || 'KLORIX',
      })),
      portfolioPrimaryColor: String(document.getElementById('st-color-primary')?.value || '').trim(),
      portfolioSecondaryColor: String(document.getElementById('st-color-secondary')?.value || '').trim(),
      portfolioThemeMode: document.getElementById('st-theme-mode')?.value || 'auto',
      portfolioAutoColor: Boolean(document.getElementById('st-auto-color')?.checked),
      portfolioShowCircuit: Boolean(document.getElementById('st-show-circuit')?.checked),
      githubUrl: document.getElementById('st-github')?.value,
      linkedinUrl: document.getElementById('st-linkedin')?.value,
      facebookUrl: document.getElementById('st-facebook')?.value,
      instagramUrl: document.getElementById('st-instagram')?.value,
      behanceUrl: document.getElementById('st-behance')?.value,
      fiverrUrl: document.getElementById('st-fiverr')?.value,
      upworkUrl: document.getElementById('st-upwork')?.value,
      portfolioUrl: document.getElementById('st-website')?.value,
    };

    try {
      if (isAdminEditingAny && targetUid !== state.user?.uid) {
        const pool = [...(state.adminData?.members || []), ...(state.members || [])];
        const existingTarget = pool.find((mem) => mem.uid === targetUid) || null;
        await adminSaveMember(
          targetUid,
          {
            ...input,
            featured: existingTarget?.featured === true,
            heroPhotoUrl: existingTarget?.heroPhotoUrl || '',
            heroSlot: existingTarget?.heroSlot || 'auto',
            heroScale: existingTarget?.heroScale ?? 100,
            heroOffsetY: existingTarget?.heroOffsetY ?? 0,
            heroFlip: Boolean(existingTarget?.heroFlip),
            sortOrder: existingTarget?.sortOrder ?? 10,
            memberTier: existingTarget?.memberTier || 'core',
            status: 'approved',
            canCustomize: existingTarget?.canCustomize !== false,
          },
          existingTarget,
        );
        const shouldSyncAccount = Boolean(document.getElementById('st-sync-account-photo')?.checked);
        const hasRegisteredAccount = Boolean((state.adminData?.users || []).find((u) => u.uid === targetUid));
        if (shouldSyncAccount && hasRegisteredAccount) {
          await adminUpdateUserAccount(targetUid, {
            displayName: input.displayName,
            photoUrl: input.avatarUrl,
          }).catch(() => {});
        }
        delete state.portfolioColorCache[targetUid];
        state.portfolioThemeOverride = false;
        await refreshAdmin();
        if (state.user) await loadUserContext(state.user);
      } else {
        await saveOwnPortfolio(state.user, state.ownMember, input, state.isAdmin);
        const shouldSyncAccount = Boolean(state.isAdmin && document.getElementById('st-sync-account-photo')?.checked);
        if (shouldSyncAccount && state.user?.uid) {
          await adminUpdateUserAccount(state.user.uid, {
            displayName: input.displayName,
            photoUrl: input.avatarUrl,
          }).catch(() => {});
        }
        if (state.user?.uid) delete state.portfolioColorCache[state.user.uid];
        state.portfolioThemeOverride = false;
        await loadUserContext(state.user);
        await loadPublic();
      }
      const fbAfter = document.getElementById('studio-feedback');
      if (fbAfter) {
        fbAfter.className = 'rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200';
        fbAfter.textContent =
          isAdminEditingAny && targetUid !== state.user?.uid
            ? `Saved & published ${input.displayName || 'member'}'s profile, photo & portfolio live!`
            : 'Portfolio published live! Click "Preview Live Portfolio" above to view it.';
        fbAfter.classList.remove('hidden');
      }
    } catch (err) {
      if (fb) {
        fb.className = 'rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200';
        fb.textContent = err?.message || 'Could not save portfolio.';
        fb.classList.remove('hidden');
      }
    }
    return;
  }

  // 6. Admin: Assign User as Core Member OR Network Community + Portfolio Access (Strictly does NOT auto-add to Hero!)
  if (form.classList.contains('admin-member-form')) {
    e.preventDefault();
    const uid = form.getAttribute('data-uid');
    const existing = state.adminData?.members.find((m) => m.uid === uid) || null;
    const fd = new FormData(form);
    const memberTier = String(fd.get('memberTier') || 'core') === 'community' ? 'community' : 'core';
    const canCustomizeInput = form.querySelector('input[name="canCustomize"]');
    const canCustomize = canCustomizeInput ? Boolean(canCustomizeInput.checked) : true;
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveMember(
        uid,
        {
          displayName: existing?.displayName || form.getAttribute('data-name'),
          publicEmail: existing?.publicEmail || form.getAttribute('data-email'),
          memberTier,
          roleTitle: fd.get('roleTitle'),
          department: fd.get('department'),
          avatarUrl: fd.get('avatarUrl'),
          sortOrder: Number(fd.get('sortOrder') || 10),
          status: 'approved',
          canCustomize,
          // Preserve existing Hero visibility if already in Hero, otherwise keep OFF (Admin-only via Hero & Branding!)
          featured: existing ? Boolean(existing.featured === true) : false,
        },
        existing,
      );
      await refreshAdmin();
      showAdminToast(
        `Saved ${form.getAttribute('data-name')} as ${memberTier === 'community' ? 'Network Community' : 'Official Core Member'} (Portfolio ${canCustomize ? 'ON' : 'OFF'}${existing?.featured === true ? '' : ' · Not added to Hero'}).`,
      );
    } catch (err) {
      showAdminToast(err?.message || 'Could not save member.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 6b. Admin: Connect / Merge Registered Account to Existing Hero or Member Profile (Zero Duplicates!)
  if (form.classList.contains('admin-link-profile-form')) {
    e.preventDefault();
    const targetUid = form.getAttribute('data-target-uid');
    const userName = form.getAttribute('data-user-name') || '';
    const userEmail = form.getAttribute('data-user-email') || '';
    const userPhotoUrl = form.getAttribute('data-user-photo') || '';
    const fd = new FormData(form);
    const sourceMemberId = String(fd.get('sourceMemberId') || '').trim();
    if (!sourceMemberId) {
      showAdminToast('Please choose an existing Hero or Member profile first.', true);
      return;
    }
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || 'Connect Profile';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Connecting...';
    }
    try {
      const linked = await adminLinkAccountToMemberProfile({
        targetUid,
        sourceMemberId,
        userEmail,
        userName,
        userPhotoUrl,
      });
      await refreshAdmin();
      if (state.user) await loadUserContext(state.user);
      showAdminToast(`Connected ${userEmail} to "${linked.displayName}"! Any duplicate was merged cleanly — Hero photo stays Admin-only.`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not connect profile.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 7. Admin: Manual Credit
  if (form.id === 'admin-credit-form') {
    e.preventDefault();
    const uid = document.getElementById('ac-uid')?.value;
    const amt = document.getElementById('ac-amount')?.value;
    const note = document.getElementById('ac-note')?.value;
    const u = state.adminData?.users.find((x) => x.uid === uid);
    const w = state.adminData?.wallets.find((x) => x.uid === uid) || null;
    if (u) {
      try {
        await adminManualCredit(u, w, amt, note);
        await refreshAdmin();
        showAdminToast(`Credited ৳${amt} to ${u.displayName}.`);
        form.reset();
      } catch (err) {
        showAdminToast(err?.message || 'Could not credit wallet.', true);
      }
    }
    return;
  }

  // 7b. Admin: Save & Send Order Delivery (Status, Credentials, Note, Screenshot, File Attachment)
  if (form.classList.contains('admin-order-delivery-form')) {
    e.preventDefault();
    const orderId = form.getAttribute('data-order-id');
    const fd = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveOrderDelivery(orderId, {
        status: String(fd.get('status') || 'delivered'),
        deliveryCredentials: String(fd.get('deliveryCredentials') || ''),
        deliveryNote: String(fd.get('deliveryNote') || ''),
        deliveryImageUrl: String(fd.get('deliveryImageUrl') || ''),
        deliveryFileUrl: String(fd.get('deliveryFileUrl') || ''),
        deliveryFileName: String(fd.get('deliveryFileName') || ''),
      });
      await refreshAdmin();
      if (state.user) await loadUserContext(state.user);
      showAdminToast('Order delivery, file & status saved! Client can now view it in Dashboard → My Orders.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save order delivery.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 8. Admin: Tools Page Banner
  if (form.id === 'admin-tools-banner-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveSlide('slide_tools_banner', {
        order: 99,
        kicker: document.getElementById('tb-kicker')?.value,
        headline: document.getElementById('tb-headline')?.value,
        description: document.getElementById('tb-desc')?.value,
        ctaLabel: document.getElementById('tb-cta')?.value,
        ctaHref: '#/dashboard',
        primaryImageUrl: document.getElementById('tb-image')?.value,
        layoutStyle: 'full-feature',
      });
      await refreshAdmin();
      showAdminToast('Tools page banner updated.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save Tools banner.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 9. Admin: Add OR Edit Service / Tool (Including Free/Premium Single-File HTML/CSS/JS Tools!) / Digital Product
  if (form.id === 'admin-catalog-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    const toolHtmlCode = String(document.getElementById('cat-tool-code')?.value || '');
    if (toolHtmlCode.length > 350000) {
      showAdminToast('Tool HTML/CSS/JS code exceeds 350 KB limit. Please trim unused code and retry.', true);
      return;
    }
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      const editId = state.adminEditCatalogId;
      const existingCloud = editId ? state.adminData?.services.find((s) => s.id === editId) || null : null;
      const existingBuiltIn = editId && !existingCloud ? DEFAULT_CATALOG.find((d) => d.id === editId) || null : null;
      const existing = existingCloud || existingBuiltIn;
      const orderNum = Number(document.getElementById('cat-order')?.value || existing?.order || (state.adminData?.services.length || 0) + 1);
      const accessMode = document.getElementById('cat-access-mode')?.value || 'premium';
      const rawPrice = Number(document.getElementById('cat-price')?.value || 0);
      const finalPrice = accessMode === 'free' ? 0 : Math.max(0, rawPrice);
      const itemType = document.getElementById('cat-type')?.value || 'digital-product';
      const unitVal =
        String(document.getElementById('cat-unit')?.value || '').trim() ||
        (finalPrice === 0 ? 'Free · Account Required' : 'Standard');

      await adminSaveCatalogItem(
        {
          id: existing?.id,
          order: orderNum,
          itemType,
          title: document.getElementById('cat-title')?.value,
          category: document.getElementById('cat-category')?.value,
          price: finalPrice,
          billingUnit: unitVal,
          actionUrl: document.getElementById('cat-url')?.value,
          imageUrl: document.getElementById('cat-img')?.value || '',
          toolHtmlCode,
          deliverables: document.getElementById('cat-deliv')?.value,
          description: document.getElementById('cat-desc')?.value,
          featured: existing?.featured ?? true,
          isActive: true,
        },
        existing,
        null,
      );
      state.adminEditCatalogId = null;
      await refreshAdmin();
      showAdminToast(
        toolHtmlCode.trim()
          ? existing
            ? 'In-House HTML/JS Tool updated live!'
            : 'New In-House HTML/JS Tool published to Tools page!'
          : existing
            ? 'Offering updated live in storefront!'
            : 'New offering published to catalog!',
      );
    } catch (err) {
      showAdminToast(err?.message || 'Could not save offering.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 10. Admin: Issue Certificate
  if (form.id === 'admin-cert-form') {
    e.preventDefault();
    try {
      await adminSaveCertificate({
        certificateCode: document.getElementById('cf-code')?.value,
        studentName: document.getElementById('cf-student')?.value,
        courseTitle: document.getElementById('cf-course')?.value,
        instructorName: document.getElementById('cf-instructor')?.value,
        issueDate: document.getElementById('cf-date')?.value,
        grade: document.getElementById('cf-grade')?.value,
      });
      await refreshAdmin();
      form.reset();
      showAdminToast('Student ID & Certificate saved live.');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save certificate.', true);
    }
    return;
  }

  // 11. Admin: Publish Announcement / Post (with Cover Image)
  if (form.id === 'admin-post-form') {
    e.preventDefault();
    try {
      await adminSavePost({
        title: document.getElementById('ps-title')?.value,
        category: document.getElementById('ps-cat')?.value,
        imageUrl: document.getElementById('ps-img')?.value || '',
        content: document.getElementById('ps-content')?.value,
        summary: document.getElementById('ps-content')?.value,
        authorName: state.userAccount?.displayName || state.user?.displayName || 'KLORIX Admin',
      });
      await refreshAdmin();
      form.reset();
      showAdminToast('Announcement published live on Home page!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not publish announcement.', true);
    }
    return;
  }

  // 11b. Public Certificate Student ID Verification Form
  if (form.id === 'cert-verify-form') {
    e.preventDefault();
    const inp = document.getElementById('cert-page-search');
    state.certQuery = inp?.value?.trim() || '';
    state.certVerifiedSubmitted = Boolean(state.certQuery);
    render();
    return;
  }

  // 12. Admin: Edit Any Hero Slide
  if (form.classList.contains('admin-slide-edit-form')) {
    e.preventDefault();
    const slideId = form.getAttribute('data-slide-id');
    const fd = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveSlide(slideId, {
        order: Number(fd.get('order') || 1),
        layoutStyle: String(fd.get('layoutStyle') || 'team-pyramid'),
        kicker: String(fd.get('kicker') || 'KLORIX TECH'),
        headline: String(fd.get('headline') || 'KLORIX TECH'),
        description: String(fd.get('description') || ''),
        ctaLabel: String(fd.get('ctaLabel') || 'Explore'),
        ctaHref: String(fd.get('ctaHref') || '#/tools'),
        primaryImageUrl: String(fd.get('primaryImageUrl') || ''),
        secondaryImageUrl: String(fd.get('secondaryImageUrl') || ''),
        isActive: true,
      });
      await refreshAdmin();
      showAdminToast('Hero slide saved live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save Hero slide. If using a very large photo, try a smaller image.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 12b. Admin: Add New Hero Slide
  if (form.id === 'admin-add-slide-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveSlide(null, {
        order: Number(document.getElementById('ns-order')?.value || 4),
        layoutStyle: document.getElementById('ns-layout')?.value || 'hex-split',
        kicker: document.getElementById('ns-kicker')?.value || 'KLORIX TECH',
        headline: document.getElementById('ns-headline')?.value || 'New Feature Slide',
        description: document.getElementById('ns-desc')?.value || '',
        ctaLabel: document.getElementById('ns-cta')?.value || 'Explore',
        ctaHref: document.getElementById('ns-href')?.value || '#/services',
        primaryImageUrl: document.getElementById('ns-img1')?.value || '',
        secondaryImageUrl: document.getElementById('ns-img2')?.value || '',
        isActive: true,
      });
      await refreshAdmin();
      form.reset();
      showAdminToast('New Hero slide added live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not add Hero slide.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 12c. Admin: Hero Photo Studio — Update Portrait, Position Slot, Serial, Size, Offset & Flip
  if (form.classList.contains('admin-hero-member-form')) {
    e.preventDefault();
    const uid = form.getAttribute('data-member-id');
    const existing = state.adminData?.members.find((m) => m.uid === uid);
    if (!existing) return;
    const fd = new FormData(form);
    const featuredInput = form.querySelector('input[name="featured"]');
    const flipInput = form.querySelector('input[name="heroFlip"]');
    const chosenSlot = String(fd.get('heroSlot') || 'auto');
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      // Clear any previous occupant explicitly pinned to chosenSlot so there are zero slot collisions
      if (chosenSlot !== 'auto') {
        const conflicting = (state.adminData?.members || []).filter((m) => m.uid !== uid && m.heroSlot === chosenSlot);
        if (conflicting.length) {
          await adminBatchUpdateMembers(conflicting.map((m) => ({ uid: m.uid, heroSlot: 'auto' })));
        }
      }
      const nextHeroPhotoUrl = String(fd.get('heroPhotoUrl') || '').trim();
      const shouldSyncAvatar = !existing.avatarUrl || existing.avatarUrl === existing.heroPhotoUrl;
      await adminSaveMember(
        uid,
        {
          displayName: String(fd.get('displayName') || existing.displayName || 'KLORIX Member'),
          roleTitle: String(fd.get('roleTitle') || existing.roleTitle || 'KLORIX Specialist'),
          heroPhotoUrl: nextHeroPhotoUrl,
          avatarUrl: shouldSyncAvatar ? nextHeroPhotoUrl : existing.avatarUrl,
          sortOrder: Number(fd.get('sortOrder') || existing.sortOrder || 10),
          heroSlot: chosenSlot,
          heroScale: Number(fd.get('heroScale') || 100),
          heroOffsetY: Number(fd.get('heroOffsetY') || 0),
          heroFlip: Boolean(flipInput?.checked),
          featured: Boolean(featuredInput?.checked),
          memberTier: Boolean(featuredInput?.checked) ? 'core' : existing.memberTier || 'core',
        },
        existing,
      );
      await refreshAdmin();
      showAdminToast(`Saved Hero photo & position for ${String(fd.get('displayName') || existing.displayName)}!`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not save Hero photo. Try uploading a smaller image or retrying.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 12d. Admin: Quick Add Member Portrait Directly to Any Hero Side / Slot
  if (form.id === 'admin-hero-member-add-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      const name = document.getElementById('hm-name')?.value?.trim() || 'KLORIX Member';
      const role = document.getElementById('hm-role')?.value?.trim() || 'KLORIX Specialist';
      const photoUrl = document.getElementById('hm-avatar')?.value?.trim() || '';
      const sortOrder = Number(document.getElementById('hm-order')?.value || 1);
      const heroSlot = document.getElementById('hm-slot')?.value || 'auto';
      const docId = makeValidDocId('mem', name);

      if (heroSlot !== 'auto') {
        const conflicting = (state.adminData?.members || []).filter((m) => m.heroSlot === heroSlot);
        if (conflicting.length) {
          await adminBatchUpdateMembers(conflicting.map((m) => ({ uid: m.uid, heroSlot: 'auto' })));
        }
      }

      await adminSaveMember(
        docId,
        {
          displayName: name,
          roleTitle: role,
          department: 'KLORIX Core Team',
          memberTier: 'core',
          avatarUrl: photoUrl,
          heroPhotoUrl: photoUrl,
          sortOrder,
          heroSlot,
          heroScale: 100,
          heroOffsetY: 0,
          heroFlip: false,
          status: 'approved',
          canCustomize: true,
          featured: true,
        },
        null,
      );
      await refreshAdmin();
      form.reset();
      showAdminToast(`Added ${name} to Hero lineup (#${sortOrder})!`);
    } catch (err) {
      showAdminToast(err?.message || 'Could not add Hero photo. Check image size or try again.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 13A. Admin: Dedicated SEO, Website Logo & Browser Favicon Settings
  if (form.id === 'admin-seo-form') {
    e.preventDefault();
    const submitBtns = Array.from(form.querySelectorAll('button[type="submit"]'));
    const origTexts = submitBtns.map((b) => b.textContent || '');
    submitBtns.forEach((b) => {
      b.disabled = true;
      b.textContent = 'Saving...';
    });
    try {
      await adminSaveSiteConfig({
        ...state.siteConfig,
        domain: document.getElementById('sc-domain')?.value,
        logoUrl: document.getElementById('sc-logo')?.value,
        faviconUrl: document.getElementById('sc-favicon')?.value,
        coverImageUrl: document.getElementById('sc-cover')?.value,
        seoTitle: document.getElementById('sc-seo-title')?.value,
        seoDescription: document.getElementById('sc-seo-desc')?.value,
        seoKeywords: document.getElementById('sc-seo-keywords')?.value,
        googleVerification: document.getElementById('sc-gsc-verify')?.value,
      });
      await refreshAdmin();
      syncBrandLogos();
      syncDynamicSeoAndSocial();
      showAdminToast('SEO settings, Website Logo & Browser Favicon saved live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save SEO settings.', true);
    } finally {
      submitBtns.forEach((b, i) => {
        b.disabled = false;
        b.textContent = origTexts[i] || 'Save SEO, Logo & Favicon';
      });
    }
    return;
  }

  // 13B. Admin: Dedicated WhatsApp & Social Media Channels Settings
  if (form.id === 'admin-social-form') {
    e.preventDefault();
    const submitBtns = Array.from(form.querySelectorAll('button[type="submit"]'));
    const origTexts = submitBtns.map((b) => b.textContent || '');
    submitBtns.forEach((b) => {
      b.disabled = true;
      b.textContent = 'Saving...';
    });
    try {
      await adminSaveSiteConfig({
        ...state.siteConfig,
        whatsappNumber: document.getElementById('sc-wa-number')?.value,
        whatsappLabel: document.getElementById('sc-wa-label')?.value,
        whatsappMessage: document.getElementById('sc-wa-message')?.value,
        whatsappEnabled: Boolean(document.getElementById('sc-wa-enabled')?.checked),
        youtubeUrl: document.getElementById('sc-youtube')?.value ?? '',
        facebookUrl: document.getElementById('sc-facebook')?.value ?? '',
        instagramUrl: document.getElementById('sc-instagram')?.value ?? '',
        linkedinUrl: document.getElementById('sc-linkedin')?.value ?? '',
        twitterUrl: document.getElementById('sc-twitter')?.value ?? '',
        tiktokUrl: document.getElementById('sc-tiktok')?.value ?? '',
        telegramUrl: document.getElementById('sc-telegram')?.value ?? '',
        githubUrl: document.getElementById('sc-github')?.value ?? '',
        contactEmail: document.getElementById('sc-email')?.value,
        contactLocation: document.getElementById('sc-loc')?.value,
      });
      await refreshAdmin();
      syncDynamicSeoAndSocial();
      showAdminToast('WhatsApp button & Official Social Media links saved live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save WhatsApp & Social settings.', true);
    } finally {
      submitBtns.forEach((b, i) => {
        b.disabled = false;
        b.textContent = origTexts[i] || 'Save WhatsApp & Social';
      });
    }
    return;
  }

  // 13C. Admin: Manual Payment Accounts (bKash, Nagad, Rocket) inside Payments & Orders
  if (form.id === 'admin-payment-config-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveSiteConfig({
        ...state.siteConfig,
        bkashNumber: document.getElementById('sc-bkash')?.value,
        nagadNumber: document.getElementById('sc-nagad')?.value,
        rocketNumber: document.getElementById('sc-rocket')?.value,
        paymentInstructions: document.getElementById('sc-pay-note')?.value,
      });
      await refreshAdmin();
      showAdminToast('Manual payment accounts (bKash / Nagad / Rocket) saved live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save payment accounts.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }

  // 13D. Admin: Dedicated AI Tools & Free Gemini Model Settings
  if (form.id === 'admin-ai-form') {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn?.textContent || '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }
    try {
      await adminSaveSiteConfig({
        ...state.siteConfig,
        aiReelsEnabled: Boolean(document.getElementById('sc-ai-reels-enabled')?.checked),
        aiCvEnabled: Boolean(document.getElementById('sc-ai-cv-enabled')?.checked),
        aiDefaultModel: document.getElementById('sc-ai-default-model')?.value || 'gemini-4-hydrogen',
      });
      await refreshAdmin();
      showAdminToast('AI Tools settings & default free Gemini model saved live!');
    } catch (err) {
      showAdminToast(err?.message || 'Could not save AI Tools settings.', true);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
    return;
  }
});

async function checkAdminAiServerStatus(forceRefresh = false) {
  const detailEl = document.getElementById('admin-ai-live-detail');
  const stateEl = document.getElementById('admin-ai-live-state');
  if (!detailEl || !stateEl) return;
  stateEl.textContent = 'Checking...';
  stateEl.className = 'font-mono text-xs font-bold kx-muted';
  try {
    const resp = await fetch(`/api/ai/status${forceRefresh ? '?refresh=1' : ''}`);
    const ct = resp.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      throw new Error('Static host detected');
    }
    const data = await resp.json();
    if (data.connected) {
      const modelNames = Array.isArray(data.models) ? data.models.map((m) => m.label).join(', ') : 'Gemini 4 Hydrogen, Gemini 3.5 Flash Lite';
      const totalKeys = Number(data.keyCount) || 1;
      const activeKeys = Number(data.activeKeyCount) || totalKeys;
      const keyLabel = totalKeys > 1 ? ` · ${activeKeys}/${totalKeys} Keys (Auto-Rotation)` : '';
      stateEl.textContent = totalKeys > 1 ? `Connected (${activeKeys} Keys)` : 'Connected';
      stateEl.className = 'font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400';
      detailEl.textContent = `Server Gemini API active${keyLabel} · Free models: ${modelNames} · Audio: ${data.audioModel || 'gemini-3.5-transcribe'}`;
    } else {
      stateEl.textContent = 'API Key Needed';
      stateEl.className = 'font-mono text-xs font-bold text-amber-600 dark:text-amber-400';
      detailEl.textContent = data.message || 'Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables (or AI Studio Settings → Secrets) and redeploy.';
    }
  } catch {
    stateEl.textContent = 'Server Offline';
    stateEl.className = 'font-mono text-xs font-bold text-rose-600 dark:text-rose-400';
    detailEl.textContent = 'Backend /api/* serverless function did not respond. Redeploy latest code to Vercel with GEMINI_API_KEY in Environment Variables.';
  }
}

// Live QR & CV Modal Bindings
document.getElementById('btn-qr-generate')?.addEventListener('click', () => {
  const val = (document.getElementById('qr-input')?.value || 'https://klorixtech.sites.bd').trim();
  const enc = encodeURIComponent(val || 'https://klorixtech.sites.bd');
  const img = document.getElementById('qr-preview-img');
  const dl = document.getElementById('btn-qr-download');
  if (img) img.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${enc}`;
  if (dl) dl.href = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${enc}`;
});

['cv-name:cv-out-name', 'cv-role:cv-out-role', 'cv-contact:cv-out-contact', 'cv-summary:cv-out-summary', 'cv-skills:cv-out-skills'].forEach(
  (pair) => {
    const [inpId, outId] = pair.split(':');
    document.getElementById(inpId)?.addEventListener('input', (ev) => {
      const out = document.getElementById(outId);
      if (out) out.textContent = ev.target.value;
    });
  },
);

// Live Digital Store, Admin Catalog Search & Portfolio Color Picker Sync
document.addEventListener('input', (e) => {
  const target = e.target;
  if (!(target instanceof HTMLInputElement)) return;

  if (target.id === 'st-color-primary-picker') {
    const hex = document.getElementById('st-color-primary');
    if (hex) hex.value = target.value;
    return;
  }
  if (target.id === 'st-color-secondary-picker') {
    const hex = document.getElementById('st-color-secondary');
    if (hex) hex.value = target.value;
    return;
  }
  if (target.id === 'st-color-primary' && /^#[0-9a-f]{6}$/i.test(target.value.trim())) {
    const pick = document.getElementById('st-color-primary-picker');
    if (pick) pick.value = target.value.trim();
    return;
  }
  if (target.id === 'st-color-secondary' && /^#[0-9a-f]{6}$/i.test(target.value.trim())) {
    const pick = document.getElementById('st-color-secondary-picker');
    if (pick) pick.value = target.value.trim();
    return;
  }

  if (target.id === 'cat-price') {
    const modeSel = document.getElementById('cat-access-mode');
    if (modeSel instanceof HTMLSelectElement) {
      modeSel.value = Number(target.value || 0) > 0 ? 'premium' : 'free';
    }
    return;
  }

  if (target.id === 'products-search-input' || target.id === 'admin-catalog-search' || target.id === 'kw-filter-input') {
    const id = target.id;
    const pos = target.selectionStart ?? target.value.length;
    if (id === 'products-search-input') {
      state.productsSearch = target.value;
      state.productsPage = 1;
    } else if (id === 'admin-catalog-search') {
      state.adminCatalogSearch = target.value;
    } else {
      state.kwTool.searchFilter = target.value;
    }
    render();
    const fresh = document.getElementById(id);
    if (fresh) {
      fresh.focus();
      try {
        fresh.setSelectionRange(pos, pos);
      } catch {
        // Ignore on search input types if unsupported
      }
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['modal-cart', 'modal-checkout', 'modal-qr', 'modal-cv', 'modal-certificate', 'modal-order-detail'].forEach(closeModal);
  }
});

window.addEventListener('hashchange', () => {
  parseRoute();
  render();
});

// ---------- BOOTSTRAP ----------
applyTheme(state.theme);
applyAccentColor(state.accentColor);
applyCircuitMode(state.circuitMode);
parseRoute();
render();
void testFirestoreConnection();
void loadPublic();

subscribeAuth((firebaseUser) => {
  state.user = firebaseUser;
  if (firebaseUser) {
    void loadUserContext(firebaseUser);
    if (state.pendingToolId) {
      const targetTid = state.pendingToolId;
      state.pendingToolId = null;
      state.didInitialAuthRedirect = true;
      navigate(`#/tool/${encodeURIComponent(targetTid)}`);
    } else if (!state.didInitialAuthRedirect && state.view === 'home') {
      state.didInitialAuthRedirect = true;
      navigate('#/dashboard');
    } else {
      state.didInitialAuthRedirect = true;
    }
  } else {
    state.didInitialAuthRedirect = false;
    state.userAccount = null;
    state.isAdmin = false;
    state.ownMember = null;
    state.orders = [];
    state.transactions = [];
    state.inquiries = [];
    state.teamOrders = [];
    state.teamInquiries = [];
    state.adminData = null;
    state.wallet = { balance: 0, totalDeposited: 0, totalSpent: 0 };
    if (['dashboard', 'studio', 'admin'].includes(state.view)) {
      navigate('#/home');
    } else {
      render();
    }
  }
});
