import type { Timestamp } from 'firebase/firestore';

export type CoverAccent = 'cyan' | 'orange' | 'blue';
export type MemberStatus = 'pending' | 'approved' | 'suspended';
export type InquiryStatus = 'new' | 'reviewed' | 'resolved';
export type HeroLayoutStyle = 'team-pyramid' | 'hex-split' | 'full-feature';
export type AuthProviderType = 'google' | 'password';
export type ServiceItemType = 'service' | 'tool' | 'digital-product';
export type WalletTxType = 'deposit' | 'purchase' | 'admin-credit';
export type WalletTxStatus = 'pending' | 'approved' | 'completed' | 'rejected';
export type OrderStatus = 'pending' | 'processing' | 'delivered' | 'cancelled';
export type AppView = 'home' | 'dashboard' | 'portfolio' | 'member-studio' | 'admin';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  authProvider: AuthProviderType;
  photoUrl: string;
  createdAt?: Timestamp;
  lastLoginAt?: Timestamp;
}

export interface UserWallet {
  uid: string;
  email: string;
  displayName: string;
  balance: number;
  totalDeposited: number;
  totalSpent: number;
  updatedAt?: Timestamp;
}

export interface WalletTransaction {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  type: WalletTxType;
  amount: number;
  paymentMethod: string;
  referenceId: string;
  note: string;
  status: WalletTxStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServiceOrder {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  serviceId: string;
  serviceTitle: string;
  itemType: ServiceItemType;
  amountPaid: number;
  requirements: string;
  status: OrderStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HeroSlide {
  id: string;
  order: number;
  kicker: string;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  primaryImageUrl: string;
  secondaryImageUrl: string;
  layoutStyle: HeroLayoutStyle;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServiceItem {
  id: string;
  order: number;
  itemType: ServiceItemType;
  title: string;
  category: string;
  description: string;
  deliverables: string[];
  price: number;
  billingUnit: string;
  actionUrl: string;
  featured: boolean;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseCertificate {
  id: string;
  certificateCode: string;
  studentName: string;
  courseTitle: string;
  instructorName: string;
  issueDate: string;
  grade: string;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PortfolioStat {
  label: string;
  value: string;
}

export interface PortfolioProject {
  title: string;
  category: string;
  description: string;
  link: string;
}

export interface PortfolioTimelineItem {
  year: string;
  title: string;
  org: string;
  description: string;
}

export interface PortfolioCertItem {
  title: string;
  issuer: string;
  year: string;
}

export interface PublicMember {
  id: string;
  uid: string;
  portfolioSlug: string;
  displayName: string;
  roleTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  coverAccent: CoverAccent;
  skills: string[];
  publicEmail: string;
  publicPhone: string;
  location: string;
  birthDate: string;
  bloodGroup: string;
  languages: string[];
  portfolioUrl: string;
  githubUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  behanceUrl: string;
  fiverrUrl: string;
  upworkUrl: string;
  portfolioStats: PortfolioStat[];
  portfolioProjects: PortfolioProject[];
  portfolioTimeline: PortfolioTimelineItem[];
  portfolioCerts: PortfolioCertItem[];
  isAdminMember: boolean;
  status: MemberStatus;
  canCustomize: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MemberPrivate {
  uid: string;
  email: string;
  phone: string;
  location: string;
  joinNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InsightPost {
  id: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  imageUrl: string;
  authorName: string;
  readTime: string;
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClientInquiry {
  id: string;
  senderUid: string;
  name: string;
  email: string;
  serviceType: string;
  message: string;
  status: InquiryStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SiteConfig {
  brandName: string;
  domain: string;
  tagline: string;
  mission: string;
  logoUrl: string;
  faviconUrl: string;
  coverImageUrl: string;
  contactEmail: string;
  contactLocation: string;
  heroAutoPlay: boolean;
  autoApproveMembers: boolean;
  showDefaultRoster: boolean;
  updatedAt?: Timestamp;
}

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export const FIELD_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  kickerMax: 80,
  headlineMax: 140,
  slideDescMax: 500,
  ctaLabelMax: 40,
  ctaHrefMax: 200,
  imageUrlMax: 1000,
  serviceTitleMax: 100,
  serviceCategoryMax: 60,
  serviceDescMax: 420,
  deliverablesMaxCount: 6,
  deliverableItemMax: 40,
  displayNameMax: 80,
  roleTitleMax: 100,
  departmentMax: 60,
  bioMax: 800,
  skillsMaxCount: 12,
  skillItemMax: 40,
  socialUrlMax: 300,
  emailMax: 160,
  phoneMax: 40,
  locationMax: 100,
  joinNoteMax: 400,
  postTitleMax: 140,
  postCategoryMax: 50,
  postSummaryMax: 360,
  postContentMax: 4000,
  readTimeMax: 30,
  inquiryNameMax: 100,
  inquiryServiceMax: 100,
  inquiryMessageMax: 1500,
  brandNameMax: 60,
  domainMax: 100,
  taglineMax: 160,
  missionMax: 600,
} as const;

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function sanitizeUrl(value: string, max: number): string {
  const trimmed = value.trim().slice(0, max);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }
  return `https://${trimmed}`.slice(0, max);
}

export function makePortfolioSlug(name: string, fallback = 'member'): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug.length >= 2 ? slug : fallback;
}

export function sanitizeSkills(input: string[] | string): string[] {
  const raw = Array.isArray(input) ? input : input.split(',');
  return raw
    .map((item) => item.trim().slice(0, FIELD_LIMITS.skillItemMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.skillsMaxCount);
}

export function sanitizeDeliverables(input: string[] | string): string[] {
  const raw = Array.isArray(input) ? input : input.split(',');
  return raw
    .map((item) => item.trim().slice(0, FIELD_LIMITS.deliverableItemMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.deliverablesMaxCount);
}

export function slugifyId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}
