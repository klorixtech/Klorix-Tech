import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import {
  clampString,
  FIELD_LIMITS,
  makePortfolioSlug,
  sanitizeDeliverables,
  sanitizeSkills,
  sanitizeUrl,
  slugifyId,
  type AdminUser,
  type AuthProviderType,
  type ClientInquiry,
  type CourseCertificate,
  type CoverAccent,
  type HeroLayoutStyle,
  type HeroSlide,
  type InquiryStatus,
  type InsightPost,
  type MemberPrivate,
  type MemberStatus,
  type OrderStatus,
  type PortfolioCertItem,
  type PortfolioProject,
  type PortfolioStat,
  type PortfolioTimelineItem,
  type PublicMember,
  type ServiceItem,
  type ServiceItemType,
  type ServiceOrder,
  type SiteConfig,
  type UserAccount,
  type UserWallet,
  type WalletTransaction,
} from '../types';
import {
  DEFAULT_CERTIFICATES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_POSTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_TEAM_MEMBERS,
} from '../data/defaults';

// --- Normalizers (ensures seamless compatibility with earlier documents) ---
function normalizeServiceItem(id: string, raw: Partial<ServiceItem>): ServiceItem {
  const itemType: ServiceItemType =
    raw.itemType === 'tool' || raw.itemType === 'digital-product' ? raw.itemType : 'service';
  return {
    id,
    order: typeof raw.order === 'number' ? raw.order : 1,
    itemType,
    title: raw.title || 'Agency Service',
    category: raw.category || 'Agency',
    description: raw.description || '',
    deliverables: Array.isArray(raw.deliverables) ? raw.deliverables : [],
    price: typeof raw.price === 'number' && raw.price >= 0 ? raw.price : 0,
    billingUnit: raw.billingUnit || 'per project',
    actionUrl: raw.actionUrl || '',
    featured: Boolean(raw.featured),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normalizePublicMember(id: string, raw: Partial<PublicMember>): PublicMember {
  const displayName = raw.displayName || 'KLORIX Member';
  const portfolioSlug = raw.portfolioSlug || makePortfolioSlug(displayName, id);
  const coverAccent: CoverAccent =
    raw.coverAccent === 'orange' || raw.coverAccent === 'blue' ? raw.coverAccent : 'cyan';
  return {
    id,
    uid: raw.uid || id,
    portfolioSlug,
    displayName,
    roleTitle: raw.roleTitle || 'Team Member',
    department: raw.department || 'Digital Marketing',
    bio: raw.bio || '',
    avatarUrl: raw.avatarUrl || '',
    coverAccent,
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    publicEmail: raw.publicEmail || '',
    publicPhone: raw.publicPhone || '',
    location: raw.location || '',
    birthDate: raw.birthDate || '',
    bloodGroup: raw.bloodGroup || '',
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    portfolioUrl: raw.portfolioUrl || '',
    githubUrl: raw.githubUrl || '',
    linkedinUrl: raw.linkedinUrl || '',
    facebookUrl: raw.facebookUrl || '',
    instagramUrl: raw.instagramUrl || '',
    behanceUrl: raw.behanceUrl || '',
    fiverrUrl: raw.fiverrUrl || '',
    upworkUrl: raw.upworkUrl || '',
    portfolioStats: Array.isArray(raw.portfolioStats) ? raw.portfolioStats : [],
    portfolioProjects: Array.isArray(raw.portfolioProjects) ? raw.portfolioProjects : [],
    portfolioTimeline: Array.isArray(raw.portfolioTimeline) ? raw.portfolioTimeline : [],
    portfolioCerts: Array.isArray(raw.portfolioCerts) ? raw.portfolioCerts : [],
    isAdminMember: Boolean(raw.isAdminMember),
    status:
      raw.status === 'pending' || raw.status === 'suspended' ? raw.status : 'approved',
    canCustomize: raw.canCustomize !== undefined ? Boolean(raw.canCustomize) : false,
    featured: Boolean(raw.featured),
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : 20,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function sanitizeLanguages(input: string[] | string): string[] {
  const raw = Array.isArray(input) ? input : input.split(',');
  return raw
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 6);
}

function sanitizeStats(items: PortfolioStat[] | undefined): PortfolioStat[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((i) => ({
      value: clampString(String(i.value || ''), 24),
      label: clampString(String(i.label || ''), 40),
    }))
    .filter((i) => i.value && i.label)
    .slice(0, 6);
}

function sanitizeProjects(items: PortfolioProject[] | undefined): PortfolioProject[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((i) => ({
      title: clampString(String(i.title || ''), 100),
      category: clampString(String(i.category || 'Project'), 50),
      description: clampString(String(i.description || ''), 360),
      link: sanitizeUrl(String(i.link || ''), 300),
    }))
    .filter((i) => i.title)
    .slice(0, 12);
}

function sanitizeTimeline(items: PortfolioTimelineItem[] | undefined): PortfolioTimelineItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((i) => ({
      year: clampString(String(i.year || ''), 30),
      title: clampString(String(i.title || ''), 100),
      org: clampString(String(i.org || ''), 100),
      description: clampString(String(i.description || ''), 360),
    }))
    .filter((i) => i.title)
    .slice(0, 8);
}

function sanitizeCerts(items: PortfolioCertItem[] | undefined): PortfolioCertItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((i) => ({
      title: clampString(String(i.title || ''), 120),
      issuer: clampString(String(i.issuer || ''), 100),
      year: clampString(String(i.year || ''), 20),
    }))
    .filter((i) => i.title)
    .slice(0, 8);
}

// --- Registered User Accounts Tracking ---
export async function syncUserAccountRecord(params: {
  uid: string;
  email: string;
  displayName: string;
  authProvider: AuthProviderType;
  photoUrl: string;
}): Promise<void> {
  const path = `userAccounts/${params.uid}`;
  try {
    const docRef = doc(db, 'userAccounts', params.uid);
    const snap = await getDoc(docRef);
    const safeEmail = clampString(params.email || 'user@klorixtech.site.bd', FIELD_LIMITS.emailMax);
    const safeName = clampString(
      params.displayName || safeEmail.split('@')[0] || 'Klorix User',
      FIELD_LIMITS.displayNameMax,
    );
    const safePhoto = sanitizeUrl(params.photoUrl || '', FIELD_LIMITS.imageUrlMax);

    if (snap.exists()) {
      await updateDoc(docRef, {
        displayName: safeName,
        email: safeEmail,
        photoUrl: safePhoto,
        authProvider: params.authProvider,
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid: params.uid,
        email: safeEmail,
        displayName: safeName,
        authProvider: params.authProvider,
        photoUrl: safePhoto,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllUserAccounts(): Promise<UserAccount[]> {
  const path = 'userAccounts';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Admin Role & Multi-Admin Delegation ---
export async function checkAdminDocExists(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminFetchAllAdmins(): Promise<AdminUser[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as AdminUser);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminGrantAdminRole(input: {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
}): Promise<void> {
  const path = `admins/${input.uid}`;
  try {
    await setDoc(doc(db, 'admins', input.uid), {
      uid: input.uid,
      email: clampString(input.email || 'admin@klorixtech.site.bd', FIELD_LIMITS.emailMax),
      displayName: clampString(input.displayName || 'KLORIX Admin', FIELD_LIMITS.displayNameMax),
      addedBy: clampString(input.addedBy || 'primary-admin', 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminRevokeAdminRole(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Client Wallets, Recharge Requests & Service Orders ---
export async function fetchOrInitOwnWallet(params: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<UserWallet> {
  const path = `wallets/${params.uid}`;
  try {
    const docRef = doc(db, 'wallets', params.uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserWallet;
    }
    const safeEmail = clampString(params.email || 'user@klorixtech.site.bd', FIELD_LIMITS.emailMax);
    const safeName = clampString(
      params.displayName || safeEmail.split('@')[0] || 'KLORIX Client',
      FIELD_LIMITS.displayNameMax,
    );
    const initial: Omit<UserWallet, 'updatedAt'> = {
      uid: params.uid,
      email: safeEmail,
      displayName: safeName,
      balance: 0,
      totalDeposited: 0,
      totalSpent: 0,
    };
    await setDoc(docRef, { ...initial, updatedAt: serverTimestamp() });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchOwnTransactions(uid: string): Promise<WalletTransaction[]> {
  const path = 'walletTransactions';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<WalletTransaction, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnOrders(uid: string): Promise<ServiceOrder[]> {
  const path = 'serviceOrders';
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceOrder, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitWalletDepositRequest(input: {
  uid: string;
  userEmail: string;
  userName: string;
  amount: number;
  paymentMethod: string;
  referenceId: string;
  note: string;
}): Promise<string> {
  const id = slugifyId('dep');
  const path = `walletTransactions/${id}`;
  const cleanAmount = Math.max(1, Math.min(10000000, Math.round(Number(input.amount) || 0)));
  try {
    await setDoc(doc(db, 'walletTransactions', id), {
      uid: input.uid,
      userEmail: clampString(input.userEmail || 'user@klorixtech.site.bd', FIELD_LIMITS.emailMax),
      userName: clampString(input.userName || 'KLORIX Client', FIELD_LIMITS.displayNameMax),
      type: 'deposit',
      amount: cleanAmount,
      paymentMethod: clampString(input.paymentMethod || 'bKash', 60),
      referenceId: clampString(input.referenceId || '', 120),
      note: clampString(input.note || 'Wallet recharge request', 300),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function purchaseServiceWithWallet(input: {
  wallet: UserWallet;
  service: ServiceItem;
  requirements: string;
}): Promise<{ orderId: string; newBalance: number; newTotalSpent: number }> {
  const price = Math.max(0, Math.round(Number(input.service.price) || 0));
  if (input.wallet.balance < price) {
    throw new Error('INSUFFICIENT_BALANCE');
  }

  const orderId = slugifyId('ord');
  const txId = slugifyId('pay');
  const newBalance = input.wallet.balance - price;
  const newTotalSpent = input.wallet.totalSpent + price;
  const path = `serviceOrders/${orderId}`;

  try {
    const batch = writeBatch(db);

    if (price > 0) {
      batch.update(doc(db, 'wallets', input.wallet.uid), {
        balance: newBalance,
        totalSpent: newTotalSpent,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'walletTransactions', txId), {
        uid: input.wallet.uid,
        userEmail: clampString(input.wallet.email, FIELD_LIMITS.emailMax),
        userName: clampString(input.wallet.displayName, FIELD_LIMITS.displayNameMax),
        type: 'purchase',
        amount: price,
        paymentMethod: 'KLORIX Wallet',
        referenceId: orderId,
        note: clampString(`Order: ${input.service.title}`, 300),
        status: 'completed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'serviceOrders', orderId), {
      uid: input.wallet.uid,
      userEmail: clampString(input.wallet.email, FIELD_LIMITS.emailMax),
      userName: clampString(input.wallet.displayName, FIELD_LIMITS.displayNameMax),
      serviceId: input.service.id,
      serviceTitle: clampString(input.service.title, 120),
      itemType: input.service.itemType,
      amountPaid: price,
      requirements: clampString(input.requirements || 'Standard delivery requested.', 1000),
      status: 'pending' as OrderStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { orderId, newBalance, newTotalSpent };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllWallets(): Promise<UserWallet[]> {
  const path = 'wallets';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs
      .map((d) => d.data() as UserWallet)
      .sort((a, b) => b.balance - a.balance);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllTransactions(): Promise<WalletTransaction[]> {
  const path = 'walletTransactions';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<WalletTransaction, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminApproveDepositTransaction(tx: WalletTransaction): Promise<void> {
  const path = `walletTransactions/${tx.id}`;
  try {
    const walletRef = doc(db, 'wallets', tx.uid);
    const walletSnap = await getDoc(walletRef);
    const existing = walletSnap.exists() ? (walletSnap.data() as UserWallet) : null;
    const batch = writeBatch(db);

    batch.update(doc(db, 'walletTransactions', tx.id), {
      status: 'approved',
      note: clampString(tx.note || 'Approved by Admin', 300),
      updatedAt: serverTimestamp(),
    });

    if (existing) {
      batch.update(walletRef, {
        balance: existing.balance + tx.amount,
        totalDeposited: existing.totalDeposited + tx.amount,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(walletRef, {
        uid: tx.uid,
        email: clampString(tx.userEmail, FIELD_LIMITS.emailMax),
        displayName: clampString(tx.userName, FIELD_LIMITS.displayNameMax),
        balance: tx.amount,
        totalDeposited: tx.amount,
        totalSpent: 0,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminRejectDepositTransaction(txId: string, reason: string): Promise<void> {
  const path = `walletTransactions/${txId}`;
  try {
    await updateDoc(doc(db, 'walletTransactions', txId), {
      status: 'rejected',
      note: clampString(reason || 'Rejected by Admin', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDirectCreditWallet(input: {
  uid: string;
  email: string;
  displayName: string;
  amount: number;
  note: string;
}): Promise<void> {
  const amount = Math.max(1, Math.min(10000000, Math.round(Number(input.amount) || 0)));
  const txId = slugifyId('crd');
  const path = `wallets/${input.uid}`;
  try {
    const walletRef = doc(db, 'wallets', input.uid);
    const walletSnap = await getDoc(walletRef);
    const existing = walletSnap.exists() ? (walletSnap.data() as UserWallet) : null;
    const batch = writeBatch(db);

    if (existing) {
      batch.update(walletRef, {
        balance: existing.balance + amount,
        totalDeposited: existing.totalDeposited + amount,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(walletRef, {
        uid: input.uid,
        email: clampString(input.email || 'user@klorixtech.site.bd', FIELD_LIMITS.emailMax),
        displayName: clampString(input.displayName || 'KLORIX Client', FIELD_LIMITS.displayNameMax),
        balance: amount,
        totalDeposited: amount,
        totalSpent: 0,
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'walletTransactions', txId), {
      uid: input.uid,
      userEmail: clampString(input.email || 'user@klorixtech.site.bd', FIELD_LIMITS.emailMax),
      userName: clampString(input.displayName || 'KLORIX Client', FIELD_LIMITS.displayNameMax),
      type: 'admin-credit',
      amount,
      paymentMethod: 'Admin Credit',
      referenceId: txId,
      note: clampString(input.note || 'Direct wallet credit by Admin', 300),
      status: 'approved',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchAllOrders(): Promise<ServiceOrder[]> {
  const path = 'serviceOrders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceOrder, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `serviceOrders/${orderId}`;
  try {
    await updateDoc(doc(db, 'serviceOrders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Site Config ---
export async function fetchSiteConfig(): Promise<SiteConfig | null> {
  const path = 'siteConfig/main';
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'main'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<SiteConfig>;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...raw,
      logoUrl: raw.logoUrl || DEFAULT_SITE_CONFIG.logoUrl,
      faviconUrl: raw.faviconUrl || DEFAULT_SITE_CONFIG.faviconUrl,
      coverImageUrl: raw.coverImageUrl || DEFAULT_SITE_CONFIG.coverImageUrl,
      autoApproveMembers:
        raw.autoApproveMembers !== undefined ? Boolean(raw.autoApproveMembers) : true,
      showDefaultRoster:
        raw.showDefaultRoster !== undefined ? Boolean(raw.showDefaultRoster) : true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminSaveSiteConfig(input: Omit<SiteConfig, 'updatedAt'>): Promise<void> {
  const path = 'siteConfig/main';
  try {
    await setDoc(doc(db, 'siteConfig', 'main'), {
      brandName: clampString(input.brandName || 'KLORIX', FIELD_LIMITS.brandNameMax),
      domain: clampString(input.domain || 'klorixtech.site.bd', FIELD_LIMITS.domainMax),
      tagline: clampString(input.tagline || DEFAULT_SITE_CONFIG.tagline, FIELD_LIMITS.taglineMax),
      mission: clampString(input.mission || DEFAULT_SITE_CONFIG.mission, FIELD_LIMITS.missionMax),
      logoUrl: sanitizeUrl(input.logoUrl || DEFAULT_SITE_CONFIG.logoUrl, FIELD_LIMITS.imageUrlMax),
      faviconUrl: sanitizeUrl(
        input.faviconUrl || DEFAULT_SITE_CONFIG.faviconUrl,
        FIELD_LIMITS.imageUrlMax,
      ),
      coverImageUrl: sanitizeUrl(input.coverImageUrl || '', FIELD_LIMITS.imageUrlMax),
      contactEmail: clampString(input.contactEmail || 'klorixtech@gmail.com', FIELD_LIMITS.emailMax),
      contactLocation: clampString(
        input.contactLocation || DEFAULT_SITE_CONFIG.contactLocation,
        FIELD_LIMITS.locationMax,
      ),
      heroAutoPlay: Boolean(input.heroAutoPlay),
      autoApproveMembers: Boolean(input.autoApproveMembers),
      showDefaultRoster: Boolean(input.showDefaultRoster),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Hero Slides ---
export async function fetchActiveHeroSlides(): Promise<HeroSlide[]> {
  const path = 'heroSlides';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<HeroSlide, 'id'>) }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllHeroSlides(): Promise<HeroSlide[]> {
  const path = 'heroSlides';
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<HeroSlide, 'id'>) }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveHeroSlide(
  slide: Omit<HeroSlide, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId && FIELD_LIMITS.idPattern.test(existingId) ? existingId : slugifyId('slide');
  const path = `heroSlides/${id}`;
  const layoutStyle: HeroLayoutStyle =
    slide.layoutStyle === 'team-pyramid' || slide.layoutStyle === 'full-feature'
      ? slide.layoutStyle
      : 'hex-split';
  const payload = {
    order: Math.max(0, Math.min(999, Number(slide.order) || 1)),
    kicker: clampString(slide.kicker || 'KLORIX', FIELD_LIMITS.kickerMax),
    headline: clampString(slide.headline || 'Future Technology', FIELD_LIMITS.headlineMax),
    description: clampString(slide.description || 'Built by KLORIX.', FIELD_LIMITS.slideDescMax),
    ctaLabel: clampString(slide.ctaLabel || 'Explore Services', FIELD_LIMITS.ctaLabelMax),
    ctaHref: sanitizeUrl(slide.ctaHref || '#capabilities', FIELD_LIMITS.ctaHrefMax) || '#capabilities',
    primaryImageUrl: sanitizeUrl(slide.primaryImageUrl || '', FIELD_LIMITS.imageUrlMax),
    secondaryImageUrl: sanitizeUrl(slide.secondaryImageUrl || '', FIELD_LIMITS.imageUrlMax),
    layoutStyle,
    isActive: Boolean(slide.isActive),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = doc(db, 'heroSlides', id);
    if (existingId) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminDeleteHeroSlide(slideId: string): Promise<void> {
  const path = `heroSlides/${slideId}`;
  try {
    await deleteDoc(doc(db, 'heroSlides', slideId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Dynamic Services, Tools & Digital Products ---
export async function fetchActiveServices(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeServiceItem(d.id, d.data() as Partial<ServiceItem>))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllServices(): Promise<ServiceItem[]> {
  const path = 'services';
  try {
    const snap = await getDocs(query(collection(db, path), limit(60)));
    return snap.docs
      .map((d) => normalizeServiceItem(d.id, d.data() as Partial<ServiceItem>))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveService(
  service: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId && FIELD_LIMITS.idPattern.test(existingId) ? existingId : slugifyId('svc');
  const path = `services/${id}`;
  const itemType: ServiceItemType =
    service.itemType === 'tool' || service.itemType === 'digital-product'
      ? service.itemType
      : 'service';
  const payload = {
    order: Math.max(0, Math.min(999, Number(service.order) || 1)),
    itemType,
    title: clampString(service.title || 'New Service', FIELD_LIMITS.serviceTitleMax),
    category: clampString(service.category || 'Agency Service', FIELD_LIMITS.serviceCategoryMax),
    description: clampString(service.description || 'Professional agency service.', FIELD_LIMITS.serviceDescMax),
    deliverables: sanitizeDeliverables(service.deliverables),
    price: Math.max(0, Math.min(10000000, Math.round(Number(service.price) || 0))),
    billingUnit: clampString(service.billingUnit || 'per project', 40),
    actionUrl: sanitizeUrl(service.actionUrl || '', 300),
    featured: Boolean(service.featured),
    isActive: Boolean(service.isActive),
    updatedAt: serverTimestamp(),
  };

  try {
    const docRef = doc(db, 'services', id);
    if (existingId) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminDeleteService(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Course Certificates ---
export async function fetchActiveCertificates(): Promise<CourseCertificate[]> {
  const path = 'certificates';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CourseCertificate, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllCertificates(): Promise<CourseCertificate[]> {
  const path = 'certificates';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<CourseCertificate, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSaveCertificate(
  cert: Omit<CourseCertificate, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId && FIELD_LIMITS.idPattern.test(existingId) ? existingId : slugifyId('cert');
  const path = `certificates/${id}`;
  const payload = {
    certificateCode: clampString(cert.certificateCode || `KLX-${Date.now().toString().slice(-4)}`, 40),
    studentName: clampString(cert.studentName || 'KLORIX Graduate', 80),
    courseTitle: clampString(cert.courseTitle || 'KLORIX Technology Program', 120),
    instructorName: clampString(cert.instructorName || 'Tahasin Ahammed', 80),
    issueDate: clampString(cert.issueDate || '2026', 40),
    grade: clampString(cert.grade || 'A+ Distinction', 40),
    isActive: Boolean(cert.isActive),
    updatedAt: serverTimestamp(),
  };
  try {
    const docRef = doc(db, 'certificates', id);
    if (existingId) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminDeleteCertificate(certId: string): Promise<void> {
  const path = `certificates/${certId}`;
  try {
    await deleteDoc(doc(db, 'certificates', certId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Public Members & Private Member PII ---
export async function fetchApprovedMembers(): Promise<PublicMember[]> {
  const path = 'publicMembers';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizePublicMember(d.id, d.data() as Partial<PublicMember>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllMembers(): Promise<PublicMember[]> {
  const path = 'publicMembers';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizePublicMember(d.id, d.data() as Partial<PublicMember>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnMemberRecords(
  uid: string,
): Promise<{ publicProfile: PublicMember | null; privateInfo: MemberPrivate | null }> {
  const pubPath = `publicMembers/${uid}`;
  const privPath = `memberPrivate/${uid}`;
  try {
    const [pubSnap, privSnap] = await Promise.all([
      getDoc(doc(db, 'publicMembers', uid)),
      getDoc(doc(db, 'memberPrivate', uid)),
    ]);
    return {
      publicProfile: pubSnap.exists()
        ? normalizePublicMember(pubSnap.id, pubSnap.data() as Partial<PublicMember>)
        : null,
      privateInfo: privSnap.exists() ? (privSnap.data() as MemberPrivate) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${pubPath} | ${privPath}`);
  }
}

export async function adminFetchAllMemberPrivate(): Promise<Record<string, MemberPrivate>> {
  const path = 'memberPrivate';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const map: Record<string, MemberPrivate> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as MemberPrivate;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildCompletePublicMemberFields(
  input: Partial<PublicMember> & { uid: string; displayName: string },
) {
  const displayName = clampString(input.displayName || 'KLORIX Member', FIELD_LIMITS.displayNameMax);
  const slug = makePortfolioSlug(input.portfolioSlug || displayName, input.uid.slice(0, 12));
  const accent: CoverAccent =
    input.coverAccent === 'orange' || input.coverAccent === 'blue' ? input.coverAccent : 'cyan';

  return {
    portfolioSlug: slug,
    displayName,
    roleTitle: clampString(input.roleTitle || 'Team Member', FIELD_LIMITS.roleTitleMax),
    department: clampString(input.department || 'Digital Marketing', FIELD_LIMITS.departmentMax),
    bio: clampString(input.bio || '', FIELD_LIMITS.bioMax),
    avatarUrl: sanitizeUrl(input.avatarUrl || '', FIELD_LIMITS.imageUrlMax),
    coverAccent: accent,
    skills: sanitizeSkills(input.skills || []),
    publicEmail: clampString(input.publicEmail || '', FIELD_LIMITS.emailMax),
    publicPhone: clampString(input.publicPhone || '', FIELD_LIMITS.phoneMax),
    location: clampString(input.location || '', FIELD_LIMITS.locationMax),
    birthDate: clampString(input.birthDate || '', 40),
    bloodGroup: clampString(input.bloodGroup || '', 16),
    languages: sanitizeLanguages(input.languages || []),
    portfolioUrl: sanitizeUrl(input.portfolioUrl || '', FIELD_LIMITS.socialUrlMax),
    githubUrl: sanitizeUrl(input.githubUrl || '', FIELD_LIMITS.socialUrlMax),
    linkedinUrl: sanitizeUrl(input.linkedinUrl || '', FIELD_LIMITS.socialUrlMax),
    facebookUrl: sanitizeUrl(input.facebookUrl || '', FIELD_LIMITS.socialUrlMax),
    instagramUrl: sanitizeUrl(input.instagramUrl || '', FIELD_LIMITS.socialUrlMax),
    behanceUrl: sanitizeUrl(input.behanceUrl || '', FIELD_LIMITS.socialUrlMax),
    fiverrUrl: sanitizeUrl(input.fiverrUrl || '', FIELD_LIMITS.socialUrlMax),
    upworkUrl: sanitizeUrl(input.upworkUrl || '', FIELD_LIMITS.socialUrlMax),
    portfolioStats: sanitizeStats(input.portfolioStats),
    portfolioProjects: sanitizeProjects(input.portfolioProjects),
    portfolioTimeline: sanitizeTimeline(input.portfolioTimeline),
    portfolioCerts: sanitizeCerts(input.portfolioCerts),
  };
}

export async function registerMemberAccount(params: {
  uid: string;
  email: string;
  displayName: string;
  roleTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  skills: string[];
  portfolioUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  phone: string;
  location: string;
  joinNote: string;
  isAdmin: boolean;
  autoApproveEnabled: boolean;
}): Promise<void> {
  const path = `publicMembers/${params.uid}`;
  const grantImmediate = params.isAdmin || params.autoApproveEnabled;

  try {
    const batch = writeBatch(db);
    const pubRef = doc(db, 'publicMembers', params.uid);
    const privRef = doc(db, 'memberPrivate', params.uid);
    const base = buildCompletePublicMemberFields({
      uid: params.uid,
      displayName: params.displayName,
      roleTitle: params.roleTitle,
      department: params.department,
      bio: params.bio,
      avatarUrl: params.avatarUrl,
      skills: params.skills,
      publicEmail: params.email,
      publicPhone: params.phone,
      location: params.location,
      languages: ['Bengali (Native)', 'English (Professional)'],
      portfolioUrl: params.portfolioUrl,
      githubUrl: params.githubUrl,
      linkedinUrl: params.linkedinUrl,
    });

    batch.set(pubRef, {
      uid: params.uid,
      ...base,
      isAdminMember: Boolean(params.isAdmin),
      status: (grantImmediate ? 'approved' : 'pending') as MemberStatus,
      canCustomize: grantImmediate,
      featured: false,
      sortOrder: params.isAdmin ? 1 : 25,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(privRef, {
      uid: params.uid,
      email: clampString(params.email, FIELD_LIMITS.emailMax),
      phone: clampString(params.phone || '', FIELD_LIMITS.phoneMax),
      location: clampString(params.location || '', FIELD_LIMITS.locationMax),
      joinNote: clampString(params.joinNote || '', FIELD_LIMITS.joinNoteMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOwnMemberProfile(
  uid: string,
  updates: Partial<PublicMember> & { displayName: string },
): Promise<void> {
  const path = `publicMembers/${uid}`;
  const clean = buildCompletePublicMemberFields({ ...updates, uid });
  try {
    await updateDoc(doc(db, 'publicMembers', uid), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOwnPrivateInfo(
  uid: string,
  info: { email: string; phone: string; location: string; joinNote: string },
): Promise<void> {
  const path = `memberPrivate/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'memberPrivate', uid));
    const payload = {
      email: clampString(info.email, FIELD_LIMITS.emailMax),
      phone: clampString(info.phone || '', FIELD_LIMITS.phoneMax),
      location: clampString(info.location || '', FIELD_LIMITS.locationMax),
      joinNote: clampString(info.joinNote || '', FIELD_LIMITS.joinNoteMax),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(doc(db, 'memberPrivate', uid), payload);
    } else {
      await setDoc(doc(db, 'memberPrivate', uid), {
        uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminUpdateMember(
  memberId: string,
  updates: Partial<PublicMember>,
): Promise<void> {
  const path = `publicMembers/${memberId}`;
  try {
    const snap = await getDoc(doc(db, 'publicMembers', memberId));
    const existing = snap.exists()
      ? normalizePublicMember(memberId, snap.data() as Partial<PublicMember>)
      : normalizePublicMember(memberId, { uid: memberId });
    const merged: PublicMember = { ...existing, ...updates };
    const clean = buildCompletePublicMemberFields(merged);
    await updateDoc(doc(db, 'publicMembers', memberId), {
      ...clean,
      isAdminMember: Boolean(merged.isAdminMember),
      status: merged.status,
      canCustomize: Boolean(merged.canCustomize),
      featured: Boolean(merged.featured),
      sortOrder: Math.max(0, Math.min(9999, Number(merged.sortOrder) || 1)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCreateOrGrantMemberForUser(input: {
  uid: string;
  email: string;
  displayName: string;
  roleTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  coverAccent: CoverAccent;
  skills: string[];
  publicPhone?: string;
  location?: string;
  isAdminMember?: boolean;
  sortOrder: number;
}): Promise<void> {
  const path = `publicMembers/${input.uid}`;
  try {
    const batch = writeBatch(db);
    const base = buildCompletePublicMemberFields({
      uid: input.uid,
      displayName: input.displayName,
      roleTitle: input.roleTitle,
      department: input.department,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
      coverAccent: input.coverAccent,
      skills: input.skills,
      publicEmail: input.email,
      publicPhone: input.publicPhone || '',
      location: input.location || 'Bangladesh · Remote',
      languages: ['Bengali (Native)', 'English (Professional)'],
    });

    batch.set(doc(db, 'publicMembers', input.uid), {
      uid: input.uid,
      ...base,
      isAdminMember: Boolean(input.isAdminMember),
      status: 'approved' as MemberStatus,
      canCustomize: true,
      featured: true,
      sortOrder: Math.max(1, Math.min(9999, Number(input.sortOrder) || 10)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'memberPrivate', input.uid),
      {
        uid: input.uid,
        email: clampString(input.email || 'member@klorixtech.site.bd', FIELD_LIMITS.emailMax),
        phone: clampString(input.publicPhone || '', FIELD_LIMITS.phoneMax),
        location: clampString(input.location || '', FIELD_LIMITS.locationMax),
        joinNote: 'Granted Team Member portfolio access by Administrator',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminCreateShowcaseMember(input: {
  displayName: string;
  roleTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  coverAccent: CoverAccent;
  skills: string[];
  publicEmail?: string;
  publicPhone?: string;
  location?: string;
  isAdminMember?: boolean;
  featured: boolean;
  sortOrder: number;
}): Promise<string> {
  const id = slugifyId('member');
  const path = `publicMembers/${id}`;
  try {
    const base = buildCompletePublicMemberFields({
      uid: id,
      displayName: input.displayName,
      roleTitle: input.roleTitle,
      department: input.department,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
      coverAccent: input.coverAccent,
      skills: input.skills,
      publicEmail: input.publicEmail || '',
      publicPhone: input.publicPhone || '',
      location: input.location || 'Bangladesh · Remote',
      languages: ['Bengali (Native)', 'English (Professional)'],
    });
    await setDoc(doc(db, 'publicMembers', id), {
      uid: id,
      ...base,
      isAdminMember: Boolean(input.isAdminMember),
      status: 'approved' as MemberStatus,
      canCustomize: true,
      featured: Boolean(input.featured),
      sortOrder: Math.max(0, Math.min(9999, Number(input.sortOrder) || 20)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteMember(memberId: string): Promise<void> {
  const path = `publicMembers/${memberId}`;
  try {
    await deleteDoc(doc(db, 'publicMembers', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Posts / Insights ---
export async function fetchPublishedPosts(): Promise<InsightPost[]> {
  const path = 'posts';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(24));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InsightPost, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminFetchAllPosts(): Promise<InsightPost[]> {
  const path = 'posts';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InsightPost, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminSavePost(
  post: Omit<InsightPost, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<string> {
  const id = existingId && FIELD_LIMITS.idPattern.test(existingId) ? existingId : slugifyId('post');
  const path = `posts/${id}`;
  const payload = {
    title: clampString(post.title || 'Untitled Insight', FIELD_LIMITS.postTitleMax),
    category: clampString(post.category || 'Digital Marketing', FIELD_LIMITS.postCategoryMax),
    summary: clampString(post.summary || 'KLORIX update.', FIELD_LIMITS.postSummaryMax),
    content: clampString(post.content || post.summary || 'Full insight.', FIELD_LIMITS.postContentMax),
    imageUrl: sanitizeUrl(post.imageUrl || '', FIELD_LIMITS.imageUrlMax),
    authorName: clampString(post.authorName || 'Tahasin Ahammed', FIELD_LIMITS.displayNameMax),
    readTime: clampString(post.readTime || '4 min read', FIELD_LIMITS.readTimeMax),
    published: Boolean(post.published),
    updatedAt: serverTimestamp(),
  };
  try {
    const docRef = doc(db, 'posts', id);
    if (existingId) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function adminDeletePost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Client Inquiries ---
export async function submitClientInquiry(input: {
  senderUid: string;
  name: string;
  email: string;
  serviceType: string;
  message: string;
}): Promise<string> {
  const id = slugifyId('inq');
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      senderUid: input.senderUid,
      name: clampString(input.name, FIELD_LIMITS.inquiryNameMax),
      email: clampString(input.email, FIELD_LIMITS.emailMax),
      serviceType: clampString(input.serviceType, FIELD_LIMITS.inquiryServiceMax),
      message: clampString(input.message, FIELD_LIMITS.inquiryMessageMax),
      status: 'new' as InquiryStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminFetchAllInquiries(): Promise<ClientInquiry[]> {
  const path = 'inquiries';
  try {
    const snap = await getDocs(query(collection(db, path), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClientInquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Explicit Admin One-Click Starter Seeding ---
export async function adminSeedStarterContent(): Promise<void> {
  const path = 'siteConfig/main';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'siteConfig', 'main'), {
      ...DEFAULT_SITE_CONFIG,
      updatedAt: serverTimestamp(),
    });

    DEFAULT_HERO_SLIDES.forEach((slide) => {
      const { id, ...rest } = slide;
      batch.set(doc(db, 'heroSlides', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_SERVICES.forEach((svc) => {
      const { id, ...rest } = svc;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_CERTIFICATES.forEach((cert) => {
      const { id, ...rest } = cert;
      batch.set(doc(db, 'certificates', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    DEFAULT_POSTS.forEach((post) => {
      const { id, ...rest } = post;
      batch.set(doc(db, 'posts', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    // Seed top 6 core ordered members (Tahasin, Rakib, Nowrin, Shahnaj, Easir, Jannat)
    DEFAULT_TEAM_MEMBERS.slice(0, 6).forEach((member) => {
      const { id, ...rest } = member;
      batch.set(doc(db, 'publicMembers', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Image Upload to Firebase Storage ---
export async function uploadAssetImage(
  file: File,
  folder: 'hero' | 'avatars' | 'posts' | 'branding',
): Promise<string> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  const storageRef = ref(storage, `klorix/${folder}/${Date.now()}_${cleanName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
