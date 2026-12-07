// KLORIX TECH — Main Application Controller & SPA Router

import {
  DEFAULT_CATALOG,
  DEFAULT_CERTIFICATES,
  DEFAULT_HERO_SLIDE,
  DEFAULT_HERO_SLIDES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_TOOLS_BANNER,
  adminApproveDeposit,
  adminDeleteCatalogItem,
  adminDeleteCertificate,
  adminDeleteInquiry,
  adminDeletePost,
  adminDeleteSlide,
  adminGrantRole,
  adminManualCredit,
  adminRejectDeposit,
  adminRemoveMember,
  adminRevokeRole,
  adminSaveCatalogItem,
  adminSaveCertificate,
  adminSaveMember,
  adminSavePost,
  adminSaveSiteConfig,
  adminSaveSlide,
  adminUpdateInquiryStatus,
  adminUpdateOrderStatus,
  checkIsAdmin,
  deleteOwnAccount,
  fetchAdminBundle,
  fetchOrInitWallet,
  fetchPublicBundle,
  fetchUserDashboardData,
  makeValidDocId,
  placeWalletOrder,
  saveOwnPortfolio,
  signInWithGoogle,
  signOutUser,
  submitContactInquiry,
  submitRechargeRequest,
  subscribeAuth,
  syncUserAccount,
  testFirestoreConnection,
} from './klorix-firebase.js';
import {
  esc,
  renderCertificatesPage,
  renderHomeView,
  renderMemberPortfolioView,
  renderMembersPage,
  renderProductsPage,
  renderServicesPage,
  renderToolsPage,
} from './klorix-views-public.js';
import {
  renderAdminView,
  renderDashboardView,
  renderStudioView,
} from './klorix-views-workspace.js';

const state = {
  view: 'home',
  portfolioSlug: null,
  portfolioTheme: 'dark',
  dashTab: 'overview',
  adminTab: 'users',
  certQuery: '',
  certVerifiedSubmitted: false,
  deleteConfirmOpen: false,
  user: null,
  isAdmin: false,
  wallet: { balance: 0, totalDeposited: 0, totalSpent: 0 },
  orders: [],
  transactions: [],
  ownMember: null,
  siteConfig: { ...DEFAULT_SITE_CONFIG },
  heroSlides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
  heroSlide: { ...DEFAULT_HERO_SLIDE },
  heroSlideIndex: 0,
  toolsBanner: { ...DEFAULT_TOOLS_BANNER },
  catalog: [...DEFAULT_CATALOG],
  members: [],
  certificates: [...DEFAULT_CERTIFICATES],
  posts: [],
  adminData: null,
  pendingCheckoutItem: null,
  didInitialAuthRedirect: false,
};

let heroAutoTimer = null;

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
    state.view = 'portfolio';
    state.portfolioSlug = decodeURIComponent(param);
    return;
  }
  const allowed = ['home', 'services', 'tools', 'products', 'members', 'certificates', 'dashboard', 'studio', 'admin'];
  state.view = allowed.includes(clean) ? clean : 'home';
  state.portfolioSlug = null;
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

function updateNavbarUI() {
  const signInBtn = document.getElementById('nav-signin-btn');
  const userBox = document.getElementById('nav-user-box');
  const dashLink = document.getElementById('nav-link-dashboard');
  const mobileDashLink = document.getElementById('mobile-link-dashboard');
  const navWal = document.getElementById('nav-wallet-val');
  const navName = document.getElementById('nav-user-first');
  const menuStudio = document.getElementById('menu-studio-link');
  const menuAdmin = document.getElementById('menu-admin-link');

  if (state.user) {
    signInBtn?.classList.add('hidden');
    userBox?.classList.remove('hidden');
    userBox?.classList.add('flex');
    dashLink?.classList.remove('hidden');
    mobileDashLink?.classList.remove('hidden');
    if (navWal) navWal.textContent = `৳${Number(state.wallet?.balance || 0).toLocaleString()}`;
    if (navName) {
      const fn = (state.user.displayName || state.user.email?.split('@')[0] || 'Account').split(' ')[0];
      navName.textContent = fn;
    }
    menuStudio?.classList.toggle('hidden', !(state.ownMember || state.isAdmin));
    menuAdmin?.classList.toggle('hidden', !state.isAdmin);
  } else {
    signInBtn?.classList.remove('hidden');
    userBox?.classList.add('hidden');
    userBox?.classList.remove('flex');
    dashLink?.classList.add('hidden');
    mobileDashLink?.classList.add('hidden');
  }

  // Highlight active nav link
  document.querySelectorAll('[data-nav-view]').forEach((a) => {
    const v = a.getAttribute('data-nav-view');
    const active = v === state.view;
    a.classList.toggle('text-[#00D2FF]', active);
    a.classList.toggle('text-slate-300', !active);
  });

  // Update footer domain & year
  const fy = document.getElementById('footer-year');
  if (fy) fy.textContent = String(new Date().getFullYear());
  const fd = document.getElementById('footer-domain');
  if (fd) fd.textContent = state.siteConfig.domain || 'klorixtech.sites.bd';
}

function render() {
  const root = document.getElementById('app-view-root');
  if (!root) return;

  updateNavbarUI();

  if (state.view === 'services') {
    root.innerHTML = renderServicesPage(state);
  } else if (state.view === 'tools') {
    root.innerHTML = renderToolsPage(state);
  } else if (state.view === 'products') {
    root.innerHTML = renderProductsPage(state);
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
  } else if (state.view === 'portfolio') {
    const all = [...state.members, ...(state.ownMember ? [state.ownMember] : [])];
    const found =
      all.find((m) => String(m.portfolioSlug || '').toLowerCase() === String(state.portfolioSlug || '').toLowerCase()) ||
      all[0];
    if (found) {
      root.innerHTML = renderMemberPortfolioView(state, found);
    } else {
      root.innerHTML = renderMembersPage(state);
    }
  } else {
    root.innerHTML = renderHomeView(state);
  }

  refreshIcons();
  syncHeroAutoPlay();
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
  state.certificates = bundle.certificates;
  state.posts = bundle.posts;
  render();
}

async function loadUserContext(user) {
  if (!user) return;
  await syncUserAccount(user);
  const [isAdm, wal, dash] = await Promise.all([
    checkIsAdmin(user),
    fetchOrInitWallet(user),
    fetchUserDashboardData(user.uid),
  ]);
  state.isAdmin = isAdm;
  state.wallet = wal;
  state.orders = dash.orders;
  state.transactions = dash.transactions;
  state.ownMember = dash.ownMember;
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

// ---------- MODALS ----------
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

function openCheckoutModal(itemId) {
  const item = state.catalog.find((c) => c.id === itemId);
  if (!item) return;
  if (!state.user) {
    void handleSignIn();
    return;
  }
  state.pendingCheckoutItem = item;
  const price = Number(item.price || 0);
  const bal = Number(state.wallet?.balance || 0);
  const sufficient = bal >= price;

  document.getElementById('co-title').textContent = item.title;
  document.getElementById('co-meta').textContent = `${item.itemType.toUpperCase()} · ${item.category} · ${item.billingUnit || 'Standard'}`;
  document.getElementById('co-price').textContent = price > 0 ? `৳${price.toLocaleString()}` : 'Free';
  document.getElementById('co-balance').textContent = `৳${bal.toLocaleString()}`;
  const reqEl = document.getElementById('co-req');
  if (reqEl) reqEl.value = '';
  const fb = document.getElementById('co-feedback');
  if (fb) fb.classList.add('hidden');

  const btnPay = document.getElementById('btn-co-confirm');
  const btnRecharge = document.getElementById('btn-co-recharge');
  btnPay?.classList.toggle('hidden', !sufficient);
  btnRecharge?.classList.toggle('hidden', sufficient);

  openModal('modal-checkout');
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

function showAdminToast(msg) {
  const el = document.getElementById('admin-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  window.setTimeout(() => el.classList.add('hidden'), 4000);
}

async function handleSignIn() {
  try {
    await signInWithGoogle();
  } catch (err) {
    console.warn('Sign-in notice:', err);
  }
}

// ---------- GLOBAL CLICK & FORM DELEGATION ----------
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

  // Modal close buttons & backdrop clicks
  const closeBtn = target.closest('[data-close-modal]');
  if (closeBtn) {
    closeModal(closeBtn.getAttribute('data-close-modal'));
    return;
  }
  ['modal-checkout', 'modal-qr', 'modal-cv', 'modal-certificate'].forEach((id) => {
    const m = document.getElementById(id);
    if (m && target === m) closeModal(id);
  });

  // Open Member Portfolio
  const pfBtn = target.closest('[data-open-portfolio]');
  if (pfBtn) {
    const slug = pfBtn.getAttribute('data-open-portfolio');
    if (slug) navigate(`#/portfolio/${encodeURIComponent(slug)}`);
    return;
  }

  // Toggle Portfolio Theme
  if (target.closest('#btn-toggle-portfolio-theme')) {
    state.portfolioTheme = state.portfolioTheme === 'dark' ? 'light' : 'dark';
    render();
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

  // Built-in Live Tools (CV / QR)
  const builtInBtn = target.closest('[data-launch-builtin]');
  if (builtInBtn) {
    const kind = builtInBtn.getAttribute('data-launch-builtin');
    if (kind === 'builtin:cv') openModal('modal-cv');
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

  // Delete Own Account Flow (Settings)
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
      state.isAdmin = false;
      state.ownMember = null;
      state.orders = [];
      state.transactions = [];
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

  const remMemUid = target.closest('[data-admin-remove-member]')?.getAttribute('data-admin-remove-member');
  if (remMemUid) {
    await adminRemoveMember(remMemUid);
    await refreshAdmin();
    showAdminToast('Member removed from public directory.');
    return;
  }

  const appTxId = target.closest('[data-approve-tx]')?.getAttribute('data-approve-tx');
  if (appTxId && state.adminData) {
    const tx = state.adminData.transactions.find((t) => t.id === appTxId);
    if (tx) {
      const wal = state.adminData.wallets.find((w) => w.uid === tx.uid) || null;
      await adminApproveDeposit(tx, wal);
      await refreshAdmin();
      if (state.user) await loadUserContext(state.user);
      showAdminToast(`Approved ৳${tx.amount} for ${tx.userName}.`);
    }
    return;
  }

  const rejTxId = target.closest('[data-reject-tx]')?.getAttribute('data-reject-tx');
  if (rejTxId) {
    await adminRejectDeposit(rejTxId);
    await refreshAdmin();
    showAdminToast('Recharge request rejected.');
    return;
  }

  const delCatId = target.closest('[data-del-catalog]')?.getAttribute('data-del-catalog');
  if (delCatId) {
    await adminDeleteCatalogItem(delCatId);
    await refreshAdmin();
    showAdminToast('Item deleted.');
    return;
  }

  const delCertId = target.closest('[data-del-cert]')?.getAttribute('data-del-cert');
  if (delCertId) {
    await adminDeleteCertificate(delCertId);
    await refreshAdmin();
    showAdminToast('Certificate deleted.');
    return;
  }

  const delPostId = target.closest('[data-del-post]')?.getAttribute('data-del-post');
  if (delPostId) {
    await adminDeletePost(delPostId);
    await refreshAdmin();
    showAdminToast('Announcement deleted.');
    return;
  }

  const delInqId = target.closest('[data-del-inq]')?.getAttribute('data-del-inq');
  if (delInqId) {
    await adminDeleteInquiry(delInqId);
    await refreshAdmin();
    showAdminToast('Inquiry deleted.');
    return;
  }

  const delSlideId = target.closest('[data-del-slide]')?.getAttribute('data-del-slide');
  if (delSlideId) {
    await adminDeleteSlide(delSlideId);
    await refreshAdmin();
    showAdminToast('Hero slide deleted.');
    return;
  }

  if (target.closest('#btn-seed-hero-slides')) {
    await Promise.all(DEFAULT_HERO_SLIDES.map((s) => adminSaveSlide(s.id, s, false)));
    await refreshAdmin();
    showAdminToast('Default 3 Hero Slides saved to Firestore — now editable live!');
    return;
  }
});

// Status Dropdown Changes (Admin Orders & Inquiries)
document.addEventListener('change', async (e) => {
  const target = e.target;
  if (!(target instanceof HTMLSelectElement)) return;
  if (target.hasAttribute('data-order-status')) {
    const oid = target.getAttribute('data-order-status');
    await adminUpdateOrderStatus(oid, target.value);
    await refreshAdmin();
    showAdminToast('Order status updated.');
  } else if (target.hasAttribute('data-inq-status')) {
    const iid = target.getAttribute('data-inq-status');
    await adminUpdateInquiryStatus(iid, target.value);
    await refreshAdmin();
    showAdminToast('Inquiry status updated.');
  }
});

// Form Submissions
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;

  // 1. Home Bottom Contact Form -> Admin Panel Inbox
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
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200';
      fb.textContent = 'Please enter your name, valid email, and message (at least 5 characters).';
      return;
    }
    try {
      await submitContactInquiry(state.user, { name, email, serviceType, message });
      fb.className = 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200';
      fb.textContent = 'Message sent directly to the KLORIX Admin Panel inbox!';
      form.reset();
    } catch (err) {
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200';
      fb.textContent = err?.message || 'Could not submit inquiry.';
    }
    return;
  }

  // 2. Checkout Order Confirm -> My Orders
  if (form.id === 'checkout-form') {
    e.preventDefault();
    const item = state.pendingCheckoutItem;
    const fb = document.getElementById('co-feedback');
    if (!item || !state.user) return;
    try {
      const req = document.getElementById('co-req')?.value?.trim() || '';
      await placeWalletOrder(state.user, state.wallet, item, req);
      await loadUserContext(state.user);
      closeModal('modal-checkout');
      state.dashTab = 'orders';
      navigate('#/dashboard');
    } catch (err) {
      fb.className = 'mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200';
      fb.textContent = err?.message || 'Order failed.';
    }
    return;
  }

  // 3. Dashboard Recharge Form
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
      fb.className = 'mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200';
      fb.textContent = 'Recharge request submitted! Admin will verify your TrxID and credit your wallet.';
      form.reset();
    } catch (err) {
      fb.className = 'mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200';
      fb.textContent = err?.message || 'Submission failed.';
    }
    return;
  }

  // 4. Member Portfolio Studio Save
  if (form.id === 'portfolio-studio-form') {
    e.preventDefault();
    const fb = document.getElementById('studio-feedback');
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
      portfolioProjects: parseLines('st-projects', ([category, title, description, link]) => ({
        category: category || 'Project',
        title: title || 'Featured Project',
        description: description || '',
        link: link || '',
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
      await saveOwnPortfolio(state.user, state.ownMember, input, state.isAdmin);
      await loadUserContext(state.user);
      await loadPublic();
      fb.className = 'rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200';
      fb.textContent = 'Portfolio published live! Click "Preview Live Portfolio" above to view it.';
    } catch (err) {
      fb.className = 'rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200';
      fb.textContent = err?.message || 'Could not save portfolio.';
    }
    return;
  }

  // 5. Admin: Promote User to Member & Assign KLORIX Post / PNG Cutout / Order
  if (form.classList.contains('admin-member-form')) {
    e.preventDefault();
    const uid = form.getAttribute('data-uid');
    const existing = state.adminData?.members.find((m) => m.uid === uid) || null;
    const fd = new FormData(form);
    await adminSaveMember(
      uid,
      {
        displayName: existing?.displayName || form.getAttribute('data-name'),
        publicEmail: existing?.publicEmail || form.getAttribute('data-email'),
        roleTitle: fd.get('roleTitle'),
        department: fd.get('department'),
        avatarUrl: fd.get('avatarUrl'),
        sortOrder: Number(fd.get('sortOrder') || 10),
        status: 'approved',
        canCustomize: true,
        featured: true,
      },
      existing,
    );
    await refreshAdmin();
    showAdminToast(`Updated KLORIX Member & Post for ${form.getAttribute('data-name')}.`);
    return;
  }

  // 6. Admin: Manual Credit
  if (form.id === 'admin-credit-form') {
    e.preventDefault();
    const uid = document.getElementById('ac-uid')?.value;
    const amt = document.getElementById('ac-amount')?.value;
    const note = document.getElementById('ac-note')?.value;
    const u = state.adminData?.users.find((x) => x.uid === uid);
    const w = state.adminData?.wallets.find((x) => x.uid === uid) || null;
    if (u) {
      await adminManualCredit(u, w, amt, note);
      await refreshAdmin();
      showAdminToast(`Credited ৳${amt} to ${u.displayName}.`);
      form.reset();
    }
    return;
  }

  // 7. Admin: Tools Page Banner
  if (form.id === 'admin-tools-banner-form') {
    e.preventDefault();
    const exists = Boolean(state.adminData?.slides.find((s) => s.id === 'slide_tools_banner'));
    await adminSaveSlide(
      'slide_tools_banner',
      {
        order: 2,
        kicker: document.getElementById('tb-kicker')?.value,
        headline: document.getElementById('tb-headline')?.value,
        description: document.getElementById('tb-desc')?.value,
        ctaLabel: document.getElementById('tb-cta')?.value,
        ctaHref: '#/dashboard',
        primaryImageUrl: document.getElementById('tb-image')?.value,
        layoutStyle: 'full-feature',
      },
      exists,
    );
    await refreshAdmin();
    showAdminToast('Tools page banner updated.');
    return;
  }

  // 8. Admin: Add Service / Tool / Digital Product
  if (form.id === 'admin-catalog-form') {
    e.preventDefault();
    await adminSaveCatalogItem({
      order: (state.adminData?.services.length || 0) + 1,
      itemType: document.getElementById('cat-type')?.value,
      title: document.getElementById('cat-title')?.value,
      category: document.getElementById('cat-category')?.value,
      price: Number(document.getElementById('cat-price')?.value || 0),
      billingUnit: document.getElementById('cat-unit')?.value,
      actionUrl: document.getElementById('cat-url')?.value,
      deliverables: document.getElementById('cat-deliv')?.value,
      description: document.getElementById('cat-desc')?.value,
      featured: true,
      isActive: true,
    });
    await refreshAdmin();
    form.reset();
    showAdminToast('New offering published to catalog!');
    return;
  }

  // 9. Admin: Issue Certificate
  if (form.id === 'admin-cert-form') {
    e.preventDefault();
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
    showAdminToast('Certificate issued and verifiable live.');
    return;
  }

  // 10. Admin: Publish Announcement / Post
  if (form.id === 'admin-post-form') {
    e.preventDefault();
    await adminSavePost({
      title: document.getElementById('ps-title')?.value,
      category: document.getElementById('ps-cat')?.value,
      content: document.getElementById('ps-content')?.value,
      summary: document.getElementById('ps-content')?.value,
      authorName: state.user?.displayName || 'KLORIX Admin',
    });
    await refreshAdmin();
    form.reset();
    showAdminToast('Announcement published.');
    return;
  }

  // 10b. Public Certificate Student ID Verification Form
  if (form.id === 'cert-verify-form') {
    e.preventDefault();
    const inp = document.getElementById('cert-page-search');
    state.certQuery = inp?.value?.trim() || '';
    state.certVerifiedSubmitted = Boolean(state.certQuery);
    render();
    return;
  }

  // 11. Admin: Edit Any Hero Slide
  if (form.classList.contains('admin-slide-edit-form')) {
    e.preventDefault();
    const slideId = form.getAttribute('data-slide-id');
    const exists = form.getAttribute('data-exists') === '1';
    const fd = new FormData(form);
    await adminSaveSlide(
      slideId,
      {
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
      },
      exists,
    );
    await refreshAdmin();
    showAdminToast('Hero slide saved live!');
    return;
  }

  // 11b. Admin: Add New Hero Slide
  if (form.id === 'admin-add-slide-form') {
    e.preventDefault();
    await adminSaveSlide(
      null,
      {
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
      },
      false,
    );
    await refreshAdmin();
    form.reset();
    showAdminToast('New Hero slide added!');
    return;
  }

  // 11c. Admin: Update Member Portrait Image & Hero Serial Order
  if (form.classList.contains('admin-hero-member-form')) {
    e.preventDefault();
    const uid = form.getAttribute('data-member-id');
    const existing = state.adminData?.members.find((m) => m.uid === uid);
    if (!existing) return;
    const fd = new FormData(form);
    const featuredInput = form.querySelector('input[name="featured"]');
    await adminSaveMember(
      uid,
      {
        avatarUrl: String(fd.get('avatarUrl') || ''),
        sortOrder: Number(fd.get('sortOrder') || existing.sortOrder || 10),
        featured: Boolean(featuredInput?.checked),
      },
      existing,
    );
    await refreshAdmin();
    showAdminToast(`Updated Hero image & serial # for ${existing.displayName}.`);
    return;
  }

  // 11d. Admin: Quick Add Member Portrait Directly to Hero Lineup
  if (form.id === 'admin-hero-member-add-form') {
    e.preventDefault();
    const name = document.getElementById('hm-name')?.value?.trim() || 'KLORIX Member';
    const role = document.getElementById('hm-role')?.value?.trim() || 'KLORIX Specialist';
    const avatarUrl = document.getElementById('hm-avatar')?.value?.trim() || '';
    const sortOrder = Number(document.getElementById('hm-order')?.value || 1);
    const docId = makeValidDocId('mem', name);
    await adminSaveMember(
      docId,
      {
        displayName: name,
        roleTitle: role,
        department: 'KLORIX Core Team',
        avatarUrl,
        sortOrder,
        status: 'approved',
        canCustomize: true,
        featured: true,
      },
      null,
    );
    await refreshAdmin();
    form.reset();
    showAdminToast(`Added ${name} at Hero Serial #${sortOrder}!`);
    return;
  }

  // 12. Admin: Site Branding & Auto-Slide Settings
  if (form.id === 'admin-site-form') {
    e.preventDefault();
    await adminSaveSiteConfig({
      ...state.siteConfig,
      domain: document.getElementById('sc-domain')?.value,
      contactEmail: document.getElementById('sc-email')?.value,
      logoUrl: document.getElementById('sc-logo')?.value,
      contactLocation: document.getElementById('sc-loc')?.value,
      heroAutoPlay: Boolean(document.getElementById('sc-autoplay')?.checked),
    });
    await refreshAdmin();
    showAdminToast('Site branding & Hero Auto-Slide settings saved.');
    return;
  }
});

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

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['modal-checkout', 'modal-qr', 'modal-cv', 'modal-certificate'].forEach(closeModal);
  }
});

window.addEventListener('hashchange', () => {
  parseRoute();
  render();
});

// ---------- BOOTSTRAP ----------
parseRoute();
render();
void testFirestoreConnection();
void loadPublic();

subscribeAuth((firebaseUser) => {
  state.user = firebaseUser;
  if (firebaseUser) {
    void loadUserContext(firebaseUser);
    if (!state.didInitialAuthRedirect && state.view === 'home') {
      state.didInitialAuthRedirect = true;
      navigate('#/dashboard');
    }
  } else {
    state.didInitialAuthRedirect = false;
    state.isAdmin = false;
    state.ownMember = null;
    state.orders = [];
    state.transactions = [];
    state.adminData = null;
    state.wallet = { balance: 0, totalDeposited: 0, totalSpent: 0 };
    if (['dashboard', 'studio', 'admin'].includes(state.view)) {
      navigate('#/home');
    } else {
      render();
    }
  }
});
