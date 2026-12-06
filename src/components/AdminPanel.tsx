import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  ShieldOff,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  AdminUser,
  ClientInquiry,
  CourseCertificate,
  CoverAccent,
  HeroLayoutStyle,
  HeroSlide,
  InquiryStatus,
  InsightPost,
  OrderStatus,
  PublicMember,
  ServiceItem,
  ServiceItemType,
  ServiceOrder,
  SiteConfig,
  UserAccount,
  UserWallet,
  WalletTransaction,
} from '../types';
import {
  adminApproveDepositTransaction,
  adminCreateOrGrantMemberForUser,
  adminCreateShowcaseMember,
  adminDeleteCertificate,
  adminDeleteHeroSlide,
  adminDeleteInquiry,
  adminDeleteMember,
  adminDeletePost,
  adminDeleteService,
  adminDirectCreditWallet,
  adminFetchAllAdmins,
  adminFetchAllCertificates,
  adminFetchAllHeroSlides,
  adminFetchAllInquiries,
  adminFetchAllMembers,
  adminFetchAllOrders,
  adminFetchAllPosts,
  adminFetchAllServices,
  adminFetchAllTransactions,
  adminFetchAllUserAccounts,
  adminFetchAllWallets,
  adminGrantAdminRole,
  adminRejectDepositTransaction,
  adminRevokeAdminRole,
  adminSaveCertificate,
  adminSaveHeroSlide,
  adminSavePost,
  adminSaveService,
  adminSaveSiteConfig,
  adminSeedStarterContent,
  adminUpdateInquiryStatus,
  adminUpdateMember,
  adminUpdateOrderStatus,
  uploadAssetImage,
} from '../lib/firestoreService';

export type AdminTab =
  | 'payments'
  | 'users'
  | 'services'
  | 'slides'
  | 'certificates'
  | 'insights'
  | 'requests'
  | 'settings';

interface AdminPanelProps {
  user: User;
  siteConfig: SiteConfig;
  initialTab?: AdminTab;
  onRefreshPublicData: () => Promise<void>;
  onBack: () => void;
}

const PRIMARY_ADMIN_EMAIL = 'klorixtech@gmail.com';

export function AdminPanel({
  user,
  siteConfig,
  initialTab = 'payments',
  onRefreshPublicData,
  onBack,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Collections State
  const [wallets, setWallets] = useState<UserWallet[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [certificates, setCertificates] = useState<CourseCertificate[]>([]);
  const [posts, setPosts] = useState<InsightPost[]>([]);
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);

  // Direct Credit State
  const [creditUid, setCreditUid] = useState('');
  const [creditAmount, setCreditAmount] = useState('500');
  const [creditNote, setCreditNote] = useState('Admin direct balance credit');

  // New Showcase Member Form
  const [newMember, setNewMember] = useState({
    displayName: '',
    roleTitle: '',
    department: 'Digital Marketing',
    bio: '',
    avatarUrl: '',
    coverAccent: 'cyan' as CoverAccent,
    skills: 'Digital Marketing, Graphic Design',
    publicEmail: '',
    publicPhone: '+880 ',
    location: 'Bangladesh',
    sortOrder: 10,
    isAdminMember: false,
  });

  // Service/Tool/Product Editor Form
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcForm, setSvcForm] = useState({
    order: 1,
    itemType: 'service' as ServiceItemType,
    title: '',
    category: 'Primary Service',
    description: '',
    deliverables: 'Strategy, Execution, Reporting',
    price: 1500,
    billingUnit: 'per project',
    actionUrl: '',
    featured: false,
    isActive: true,
  });

  // Hero Slide Editor Form
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideForm, setSlideForm] = useState({
    order: 1,
    kicker: 'KLORIX · DIGITAL AGENCY',
    headline: '',
    description: '',
    ctaLabel: 'Explore Services',
    ctaHref: '#capabilities',
    primaryImageUrl: '',
    secondaryImageUrl: '',
    layoutStyle: 'hex-split' as HeroLayoutStyle,
    isActive: true,
  });

  // Certificate Editor Form
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certForm, setCertForm] = useState({
    certificateCode: 'KLX-2026-NEW1',
    studentName: '',
    courseTitle: 'Digital Marketing & Brand Design Mastery',
    instructorName: 'Tahasin Ahammed',
    issueDate: 'May 2026',
    grade: 'A+ Distinction',
    isActive: true,
  });

  // Insight Post Editor Form
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Digital Marketing',
    summary: '',
    content: '',
    imageUrl: '',
    authorName: 'Tahasin Ahammed',
    readTime: '4 min read',
    published: true,
  });

  // Brand & Settings Form
  const [configForm, setConfigForm] = useState<Omit<SiteConfig, 'updatedAt'>>({
    brandName: siteConfig.brandName,
    domain: siteConfig.domain,
    tagline: siteConfig.tagline,
    mission: siteConfig.mission,
    logoUrl: siteConfig.logoUrl,
    faviconUrl: siteConfig.faviconUrl,
    coverImageUrl: siteConfig.coverImageUrl,
    contactEmail: siteConfig.contactEmail,
    contactLocation: siteConfig.contactLocation,
    heroAutoPlay: siteConfig.heroAutoPlay,
    autoApproveMembers: siteConfig.autoApproveMembers,
    showDefaultRoster: siteConfig.showDefaultRoster,
  });

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 5000);
  };

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [
        walletList,
        txList,
        orderList,
        accountList,
        adminList,
        memberList,
        serviceList,
        slideList,
        certList,
        postList,
        inqList,
      ] = await Promise.all([
        adminFetchAllWallets(),
        adminFetchAllTransactions(),
        adminFetchAllOrders(),
        adminFetchAllUserAccounts(),
        adminFetchAllAdmins(),
        adminFetchAllMembers(),
        adminFetchAllServices(),
        adminFetchAllHeroSlides(),
        adminFetchAllCertificates(),
        adminFetchAllPosts(),
        adminFetchAllInquiries(),
      ]);
      setWallets(walletList);
      setTransactions(txList);
      setOrders(orderList);
      setUserAccounts(accountList);
      setAdmins(adminList);
      setMembers(memberList);
      setServices(serviceList);
      setSlides(slideList);
      setCertificates(certList);
      setPosts(postList);
      setInquiries(inqList);
    } catch {
      showNotice('error', 'Failed to load some admin collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllAdminData();
  }, []);

  useEffect(() => {
    setConfigForm({
      brandName: siteConfig.brandName,
      domain: siteConfig.domain,
      tagline: siteConfig.tagline,
      mission: siteConfig.mission,
      logoUrl: siteConfig.logoUrl,
      faviconUrl: siteConfig.faviconUrl,
      coverImageUrl: siteConfig.coverImageUrl,
      contactEmail: siteConfig.contactEmail,
      contactLocation: siteConfig.contactLocation,
      heroAutoPlay: siteConfig.heroAutoPlay,
      autoApproveMembers: siteConfig.autoApproveMembers,
      showDefaultRoster: siteConfig.showDefaultRoster,
    });
  }, [siteConfig]);

  const handleImageUpload = async (
    file: File | undefined,
    folder: 'hero' | 'avatars' | 'posts' | 'branding',
    key: string,
    onDone: (url: string) => void,
  ) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const url = await uploadAssetImage(file, folder);
      onDone(url);
      showNotice('success', 'Image uploaded successfully. Click Save to apply.');
    } catch {
      showNotice('error', 'Upload failed. You can also paste an image URL directly.');
    } finally {
      setUploadingKey(null);
    }
  };

  // --- Handlers: Payments & Wallets ---
  const handleApproveDeposit = async (tx: WalletTransaction) => {
    setBusyAction(true);
    try {
      await adminApproveDepositTransaction(tx);
      showNotice(
        'success',
        `Approved ৳${tx.amount.toLocaleString()} deposit for ${tx.userName}. Wallet credited!`,
      );
      await loadAllAdminData();
    } catch {
      showNotice('error', 'Could not approve deposit.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRejectDeposit = async (tx: WalletTransaction) => {
    setBusyAction(true);
    try {
      await adminRejectDepositTransaction(tx.id, 'Transaction ID could not be verified');
      showNotice('success', `Marked deposit from ${tx.userName} as rejected.`);
      await loadAllAdminData();
    } catch {
      showNotice('error', 'Could not reject deposit.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDirectCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAcc = userAccounts.find((u) => u.uid === creditUid);
    const targetWal = wallets.find((w) => w.uid === creditUid);
    const email = targetAcc?.email || targetWal?.email;
    const displayName = targetAcc?.displayName || targetWal?.displayName || 'KLORIX Client';
    if (!creditUid || !email) {
      showNotice('error', 'Select a registered user to credit.');
      return;
    }
    setBusyAction(true);
    try {
      await adminDirectCreditWallet({
        uid: creditUid,
        email,
        displayName,
        amount: Number(creditAmount) || 0,
        note: creditNote,
      });
      showNotice('success', `Credited ৳${Number(creditAmount).toLocaleString()} to ${displayName}.`);
      await loadAllAdminData();
    } catch {
      showNotice('error', 'Could not credit wallet.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await adminUpdateOrderStatus(orderId, status);
      showNotice('success', `Order updated to ${status.toUpperCase()}.`);
      await loadAllAdminData();
    } catch {
      showNotice('error', 'Could not update order status.');
    }
  };

  // --- Handlers: Users, Multi-Admin & Team ---
  const adminUidSet = new Set(admins.map((a) => a.uid));
  const memberUidSet = new Set(members.map((m) => m.uid));
  const walletByUid = new Map(wallets.map((w) => [w.uid, w]));

  const handleToggleAdmin = async (acc: UserAccount) => {
    if (acc.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
      showNotice('error', 'Primary founder admin cannot be revoked.');
      return;
    }
    setBusyAction(true);
    try {
      if (adminUidSet.has(acc.uid)) {
        await adminRevokeAdminRole(acc.uid);
        showNotice('success', `Revoked Admin access for ${acc.displayName}.`);
      } else {
        await adminGrantAdminRole({
          uid: acc.uid,
          email: acc.email,
          displayName: acc.displayName,
          addedBy: user.email || user.uid,
        });
        showNotice('success', `${acc.displayName} is now a Full KLORIX Admin!`);
      }
      await loadAllAdminData();
    } catch {
      showNotice('error', 'Failed to update admin role.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleMakeTeamMember = async (acc: UserAccount) => {
    setBusyAction(true);
    try {
      await adminCreateOrGrantMemberForUser({
        uid: acc.uid,
        email: acc.email,
        displayName: acc.displayName,
        roleTitle: 'KLORIX Team Specialist',
        department: 'Digital Marketing',
        bio: `Official KLORIX team member. Customize this bio and portfolio anytime in Portfolio Studio.`,
        avatarUrl: acc.photoUrl || '',
        coverAccent: 'cyan',
        skills: ['Digital Marketing', 'Graphic Design'],
        sortOrder: members.length + 1,
      });
      showNotice(
        'success',
        `${acc.displayName} is now a KLORIX Team Member with full Portfolio Studio access!`,
      );
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not assign Team Member role.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateShowcaseMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminCreateShowcaseMember({
        displayName: newMember.displayName,
        roleTitle: newMember.roleTitle,
        department: newMember.department,
        bio: newMember.bio,
        avatarUrl: newMember.avatarUrl,
        coverAccent: newMember.coverAccent,
        skills: newMember.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        publicEmail: newMember.publicEmail,
        publicPhone: newMember.publicPhone,
        location: newMember.location,
        isAdminMember: newMember.isAdminMember,
        featured: true,
        sortOrder: Number(newMember.sortOrder) || 10,
      });
      setNewMember({
        displayName: '',
        roleTitle: '',
        department: 'Digital Marketing',
        bio: '',
        avatarUrl: '',
        coverAccent: 'cyan',
        skills: 'Digital Marketing, Graphic Design',
        publicEmail: '',
        publicPhone: '+880 ',
        location: 'Bangladesh',
        sortOrder: members.length + 2,
        isAdminMember: false,
      });
      showNotice('success', 'Team member added to public directory.');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not create team member.');
    } finally {
      setBusyAction(false);
    }
  };

  // --- Handlers: Services / Tools / Digital Products ---
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSaveService(
        {
          order: Number(svcForm.order) || 1,
          itemType: svcForm.itemType,
          title: svcForm.title,
          category: svcForm.category,
          description: svcForm.description,
          deliverables: svcForm.deliverables
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          price: Number(svcForm.price) || 0,
          billingUnit: svcForm.billingUnit,
          actionUrl: svcForm.actionUrl,
          featured: svcForm.featured,
          isActive: svcForm.isActive,
        },
        editingServiceId || undefined,
      );
      setEditingServiceId(null);
      setSvcForm({
        order: services.length + 1,
        itemType: 'service',
        title: '',
        category: 'Primary Service',
        description: '',
        deliverables: '',
        price: 1000,
        billingUnit: 'per project',
        actionUrl: '',
        featured: false,
        isActive: true,
      });
      showNotice('success', 'Offering saved and published.');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not save service/tool.');
    } finally {
      setBusyAction(false);
    }
  };

  // --- Handlers: Hero Slides ---
  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSaveHeroSlide(slideForm, editingSlideId || undefined);
      setEditingSlideId(null);
      setSlideForm({
        order: slides.length + 1,
        kicker: 'KLORIX · DIGITAL AGENCY',
        headline: '',
        description: '',
        ctaLabel: 'Explore Services',
        ctaHref: '#capabilities',
        primaryImageUrl: '',
        secondaryImageUrl: '',
        layoutStyle: 'hex-split',
        isActive: true,
      });
      showNotice('success', 'Hero slide saved.');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not save slide.');
    } finally {
      setBusyAction(false);
    }
  };

  // --- Handlers: Certificates ---
  const handleSaveCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSaveCertificate(certForm, editingCertId || undefined);
      setEditingCertId(null);
      setCertForm({
        certificateCode: `KLX-2026-${Math.floor(100 + Math.random() * 900)}`,
        studentName: '',
        courseTitle: 'Digital Marketing & Brand Design Mastery',
        instructorName: 'Tahasin Ahammed',
        issueDate: 'May 2026',
        grade: 'A+ Distinction',
        isActive: true,
      });
      showNotice('success', 'Course certificate saved and verifiable live.');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not save certificate.');
    } finally {
      setBusyAction(false);
    }
  };

  // --- Handlers: Insights ---
  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSavePost(postForm, editingPostId || undefined);
      setEditingPostId(null);
      setPostForm({
        title: '',
        category: 'Digital Marketing',
        summary: '',
        content: '',
        imageUrl: '',
        authorName: 'Tahasin Ahammed',
        readTime: '4 min read',
        published: true,
      });
      showNotice('success', 'Insight published.');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not save insight.');
    } finally {
      setBusyAction(false);
    }
  };

  // --- Handlers: Brand & Settings ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction(true);
    try {
      await adminSaveSiteConfig(configForm);
      showNotice('success', 'Brand Logo, Favicon, Cover Photo & Site Settings saved live!');
      await onRefreshPublicData();
    } catch {
      showNotice('error', 'Could not save site settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSeedStarter = async () => {
    setBusyAction(true);
    try {
      await adminSeedStarterContent();
      showNotice('success', 'Starter slides, services, tools, certificates & top roster synced to Firestore!');
      await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
    } catch {
      showNotice('error', 'Could not seed starter content.');
    } finally {
      setBusyAction(false);
    }
  };

  const pendingDeposits = transactions.filter((t) => t.type === 'deposit' && t.status === 'pending');

  const TABS: Array<{ id: AdminTab; label: string; icon: typeof Wallet; count?: number }> = [
    { id: 'payments', label: 'Payments & Wallets', icon: Wallet, count: pendingDeposits.length },
    { id: 'users', label: 'Users, Admins & Team', icon: Users, count: userAccounts.length },
    { id: 'services', label: 'Services & Tools', icon: Layers, count: services.length },
    { id: 'slides', label: 'Hero Slides', icon: SlidersHorizontal, count: slides.length },
    { id: 'certificates', label: 'Certificates', icon: Award, count: certificates.length },
    { id: 'insights', label: 'Insights', icon: BookOpen, count: posts.length },
    { id: 'requests', label: 'Inquiries', icon: MessageSquare, count: inquiries.length },
    { id: 'settings', label: 'Logo, Cover & Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen w-full bg-[#040a16] py-10 lg:py-12">
      <div className="klorix-shell space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-400/30 bg-gradient-to-r from-[#171225] via-[#09152a] to-[#081326] p-6 sm:flex-row sm:items-center">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </button>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {siteConfig.brandName} Admin Control Center
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Signed in as <span className="font-mono text-orange-300">{user.email}</span> · Full
              governance over wallets, admins, team portfolios, branding, and certificates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAllAdminData()}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 sm:self-center"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Live Data
          </button>
        </div>

        {/* Notice */}
        {toast && (
          <div
            className={`rounded-xl border p-4 text-sm ${
              toast.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="font-mono text-[11px] opacity-80 tabular-nums">
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PAYMENTS, WALLETS & SERVICE ORDERS */}
        {activeTab === 'payments' && (
          <div className="space-y-8">
            {/* Pending Recharge Approval Queue */}
            <section className="rounded-2xl border border-amber-400/30 bg-[#081326] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                Pending Wallet Recharge Approvals ({pendingDeposits.length})
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Verify the client&apos;s bKash/Nagad/Bank Transaction ID and approve to credit their
                KLORIX Wallet automatically.
              </p>

              {pendingDeposits.length === 0 ? (
                <p className="mt-4 rounded-xl border border-white/10 bg-[#040c1b] p-5 text-center text-xs text-slate-400">
                  No pending recharge requests right now.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {pendingDeposits.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-amber-400/25 bg-[#040c1b] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {tx.userName}{' '}
                          <span className="font-mono text-xs text-slate-400">({tx.userEmail})</span>
                        </p>
                        <p className="mt-1 text-xs text-slate-300">
                          Method: <strong>{tx.paymentMethod}</strong> · TrxID:{' '}
                          <span className="font-mono text-cyan-300">{tx.referenceId}</span>
                        </p>
                        {tx.note && <p className="mt-0.5 text-xs text-slate-400">{tx.note}</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-lg font-bold tabular-nums text-emerald-300">
                          ৳{tx.amount.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleApproveDeposit(tx)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Credit
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleRejectDeposit(tx)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* All User Budgets / Wallets + Direct Credit */}
            <div className="grid gap-8 xl:grid-cols-12">
              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-7">
                <h2 className="font-display text-xl font-bold text-white">
                  Client Wallets &amp; Added Budgets ({wallets.length})
                </h2>
                <div className="mt-4 space-y-2.5">
                  {wallets.length === 0 ? (
                    <p className="text-xs text-slate-400">No client wallets initialized yet.</p>
                  ) : (
                    wallets.map((w) => (
                      <div
                        key={w.uid}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">{w.displayName}</p>
                          <p className="font-mono text-slate-400">{w.email}</p>
                        </div>
                        <div className="flex items-center gap-5 font-mono tabular-nums">
                          <div>
                            <span className="block text-[10px] text-slate-400">Balance</span>
                            <span className="font-bold text-cyan-300">
                              ৳{w.balance.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-400">Added</span>
                            <span className="text-emerald-300">
                              ৳{w.totalDeposited.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-400">Spent</span>
                            <span className="text-orange-300">৳{w.totalSpent.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-5">
                <h2 className="font-display text-xl font-bold text-white">Direct Admin Credit</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Manually credit budget directly to any signed-up client account.
                </p>
                <form onSubmit={handleDirectCredit} className="mt-4 space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Select User Account</label>
                    <select
                      required
                      value={creditUid}
                      onChange={(e) => setCreditUid(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                    >
                      <option value="">-- Choose user --</option>
                      {userAccounts.map((acc) => (
                        <option key={acc.uid} value={acc.uid}>
                          {acc.displayName} ({acc.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Credit Amount (৳ BDT)</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={creditAmount}
                      onChange={(e) => setCreditAmount(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 font-mono text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Reference Note</label>
                    <input
                      type="text"
                      value={creditNote}
                      onChange={(e) => setCreditNote(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="chamfer-btn w-full bg-cyan-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
                  >
                    Credit User Wallet
                  </button>
                </form>
              </section>
            </div>

            {/* Client Service & Digital Product Orders */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                Service, Tool &amp; Digital Product Orders ({orders.length})
              </h2>
              <div className="mt-4 space-y-3">
                {orders.length === 0 ? (
                  <p className="text-xs text-slate-400">No client orders placed yet.</p>
                ) : (
                  orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {ord.serviceTitle}{' '}
                          <span className="font-mono text-xs text-cyan-300">
                            (৳{ord.amountPaid.toLocaleString()})
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Client: {ord.userName} ({ord.userEmail})
                        </p>
                        <p className="mt-1 text-xs text-slate-300">{ord.requirements}</p>
                      </div>
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          void handleOrderStatusChange(ord.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs font-semibold text-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: USERS, MULTI-ADMIN DELEGATION & TEAM DIRECTORY */}
        {activeTab === 'users' && (
          <div className="space-y-8">
            {/* Registered Users with Make Admin & Make Team Member buttons */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                Registered Users — Grant Admin or Team Member Access ({userAccounts.length})
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Promote any trusted user (such as your personal email) to Full Admin, or assign
                anyone as a KLORIX Team Member so they can customize their own{' '}
                <span className="font-mono text-cyan-300">/portfolio/slug</span> page.
              </p>

              <div className="mt-4 space-y-3">
                {userAccounts.length === 0 ? (
                  <p className="text-xs text-slate-400">No registered users recorded yet.</p>
                ) : (
                  userAccounts.map((acc) => {
                    const isPrimary = acc.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
                    const isDelegatedAdmin = adminUidSet.has(acc.uid);
                    const isTeam = memberUidSet.has(acc.uid);
                    const w = walletByUid.get(acc.uid);
                    return (
                      <div
                        key={acc.uid}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4 lg:flex-row lg:items-center"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {acc.displayName}{' '}
                            {isPrimary && (
                              <span className="ml-1 font-mono text-[11px] text-orange-300">
                                [Primary Founder Admin]
                              </span>
                            )}
                            {!isPrimary && isDelegatedAdmin && (
                              <span className="ml-1 font-mono text-[11px] text-orange-300">
                                [Delegated Admin]
                              </span>
                            )}
                            {isTeam && (
                              <span className="ml-1 font-mono text-[11px] text-cyan-300">
                                [Team Member]
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">
                            {acc.email} · Wallet: ৳{(w?.balance ?? 0).toLocaleString()} (Added: ৳
                            {(w?.totalDeposited ?? 0).toLocaleString()})
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isPrimary && (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => void handleToggleAdmin(acc)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                isDelegatedAdmin
                                  ? 'border-rose-400/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                                  : 'border-orange-400/40 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25'
                              }`}
                            >
                              {isDelegatedAdmin ? (
                                <>
                                  <ShieldOff className="h-3.5 w-3.5" /> Revoke Admin
                                </>
                              ) : (
                                <>
                                  <Shield className="h-3.5 w-3.5" /> Make Admin
                                </>
                              )}
                            </button>
                          )}

                          {!isTeam && (
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => void handleMakeTeamMember(acc)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/12 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Make Team Member
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Add Manual Showcase Member */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                Add Team Member Manually to Directory
              </h2>
              <form
                onSubmit={handleCreateShowcaseMember}
                className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3"
              >
                <input
                  type="text"
                  required
                  value={newMember.displayName}
                  onChange={(e) => setNewMember({ ...newMember, displayName: e.target.value })}
                  placeholder="Full Name *"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={newMember.roleTitle}
                  onChange={(e) => setNewMember({ ...newMember, roleTitle: e.target.value })}
                  placeholder="Post / Role Title *"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={newMember.department}
                  onChange={(e) => setNewMember({ ...newMember, department: e.target.value })}
                  placeholder="Department"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="email"
                  value={newMember.publicEmail}
                  onChange={(e) => setNewMember({ ...newMember, publicEmail: e.target.value })}
                  placeholder="Public Email"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={newMember.publicPhone}
                  onChange={(e) => setNewMember({ ...newMember, publicPhone: e.target.value })}
                  placeholder="Public Phone"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMember.avatarUrl}
                    onChange={(e) => setNewMember({ ...newMember, avatarUrl: e.target.value })}
                    placeholder="Portrait Image URL"
                    className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2.5 text-xs text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-400/12 px-3 py-2 text-xs font-semibold text-cyan-200">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'newMember' ? '...' : 'Up'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e.target.files?.[0], 'avatars', 'newMember', (url) =>
                          setNewMember((p) => ({ ...p, avatarUrl: url })),
                        )
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={newMember.skills}
                  onChange={(e) => setNewMember({ ...newMember, skills: e.target.value })}
                  placeholder="Skills (comma-separated)"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white md:col-span-2"
                />
                <input
                  type="number"
                  value={newMember.sortOrder}
                  onChange={(e) =>
                    setNewMember({ ...newMember, sortOrder: Number(e.target.value) || 10 })
                  }
                  placeholder="Sort Order (1 = Top)"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 font-mono text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={newMember.bio}
                  onChange={(e) => setNewMember({ ...newMember, bio: e.target.value })}
                  placeholder="Short bio / what they do..."
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white md:col-span-2 lg:col-span-3"
                />
                <div className="flex items-center justify-between md:col-span-2 lg:col-span-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={newMember.isAdminMember}
                      onChange={(e) =>
                        setNewMember({ ...newMember, isAdminMember: e.target.checked })
                      }
                    />
                    Pin as Lead Admin Spotlight
                  </label>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="chamfer-btn inline-flex items-center gap-1.5 bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950"
                  >
                    <Plus className="h-4 w-4" /> Add Member
                  </button>
                </div>
              </form>
            </section>

            {/* Manage Existing Team Directory Members */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
              <h2 className="font-display text-xl font-bold text-white">
                Firestore Team Directory ({members.length})
              </h2>
              <div className="mt-4 space-y-3">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4 lg:flex-row lg:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400/15 font-mono text-xs font-bold text-cyan-300">
                        #{m.sortOrder}
                      </span>
                      <div>
                        <p className="font-semibold text-white">
                          {m.displayName}{' '}
                          {m.isAdminMember && (
                            <span className="font-mono text-[11px] text-cyan-300">
                              [Lead Spotlight]
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400">
                          {m.roleTitle} · /portfolio/{m.portfolioSlug} · Status: {m.status}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateMember(m.id, {
                            status: m.status === 'approved' ? 'suspended' : 'approved',
                          });
                          await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                        }}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                      >
                        {m.status === 'approved' ? 'Suspend' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateMember(m.id, { canCustomize: !m.canCustomize });
                          await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                        }}
                        className="rounded-lg border border-cyan-400/30 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                      >
                        {m.canCustomize ? 'Studio: ON' : 'Studio: OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateMember(m.id, { isAdminMember: !m.isAdminMember });
                          await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                        }}
                        className="rounded-lg border border-orange-400/30 px-3 py-1.5 text-xs font-semibold text-orange-200"
                      >
                        {m.isAdminMember ? 'Unpin Spotlight' : 'Pin Spotlight'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteMember(m.id);
                          await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                        }}
                        className="rounded-lg border border-rose-400/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                        aria-label="Delete member"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: SERVICES, KLORIX TOOLS & DIGITAL PRODUCTS */}
        {activeTab === 'services' && (
          <div className="grid gap-8 xl:grid-cols-12">
            <form
              onSubmit={handleSaveService}
              className="space-y-4 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-5"
            >
              <h2 className="font-display text-xl font-bold text-white">
                {editingServiceId ? 'Edit Service / Tool / Product' : 'Add New Service, Tool or Product'}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Offering Type</label>
                  <select
                    value={svcForm.itemType}
                    onChange={(e) =>
                      setSvcForm({ ...svcForm, itemType: e.target.value as ServiceItemType })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                  >
                    <option value="service">Agency Service</option>
                    <option value="tool">KLORIX Tool</option>
                    <option value="digital-product">Digital Product (e.g. Canva Pro)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Sort Order</label>
                  <input
                    type="number"
                    value={svcForm.order}
                    onChange={(e) => setSvcForm({ ...svcForm, order: Number(e.target.value) || 1 })}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 font-mono text-xs text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                required
                value={svcForm.title}
                onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })}
                placeholder="Title (e.g., Canva Pro Team Access)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                required
                value={svcForm.category}
                onChange={(e) => setSvcForm({ ...svcForm, category: e.target.value })}
                placeholder="Category (e.g., Digital Subscription / Primary Flagship)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Price (৳ BDT, 0 = Free)</label>
                  <input
                    type="number"
                    min={0}
                    value={svcForm.price}
                    onChange={(e) => setSvcForm({ ...svcForm, price: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Billing Unit</label>
                  <input
                    type="text"
                    value={svcForm.billingUnit}
                    onChange={(e) => setSvcForm({ ...svcForm, billingUnit: e.target.value })}
                    placeholder="per month / one-time"
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                required
                value={svcForm.description}
                onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                placeholder="Description..."
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                value={svcForm.deliverables}
                onChange={(e) => setSvcForm({ ...svcForm, deliverables: e.target.value })}
                placeholder="Deliverables (comma-separated, max 6)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                value={svcForm.actionUrl}
                onChange={(e) => setSvcForm({ ...svcForm, actionUrl: e.target.value })}
                placeholder="Optional External Tool URL (https://...)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <div className="flex items-center gap-5 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={svcForm.featured}
                    onChange={(e) => setSvcForm({ ...svcForm, featured: e.target.checked })}
                  />
                  Highlight Card
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={svcForm.isActive}
                    onChange={(e) => setSvcForm({ ...svcForm, isActive: e.target.checked })}
                  />
                  Active
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busyAction}
                  className="chamfer-btn flex-1 bg-cyan-400 py-2.5 text-xs font-bold text-slate-950"
                >
                  {editingServiceId ? 'Update Offering' : 'Publish Offering'}
                </button>
                {editingServiceId && (
                  <button
                    type="button"
                    onClick={() => setEditingServiceId(null)}
                    className="rounded-lg border border-white/15 px-4 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-7">
              <h2 className="font-display text-xl font-bold text-white">
                Published Services, Tools &amp; Products ({services.length})
              </h2>
              {services.map((svc) => (
                <div
                  key={svc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                >
                  <div>
                    <p className="font-semibold text-white">
                      #{svc.order} {svc.title}{' '}
                      <span className="font-mono text-xs text-cyan-300">
                        · ৳{svc.price.toLocaleString()}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      [{svc.itemType}] {svc.category} · {svc.billingUnit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingServiceId(svc.id);
                        setSvcForm({
                          order: svc.order,
                          itemType: svc.itemType,
                          title: svc.title,
                          category: svc.category,
                          description: svc.description,
                          deliverables: svc.deliverables.join(', '),
                          price: svc.price,
                          billingUnit: svc.billingUnit,
                          actionUrl: svc.actionUrl,
                          featured: svc.featured,
                          isActive: svc.isActive,
                        });
                      }}
                      className="rounded-lg border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteService(svc.id);
                        await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                      }}
                      className="rounded-lg border border-rose-400/35 p-1.5 text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: HERO SLIDES */}
        {activeTab === 'slides' && (
          <div className="grid gap-8 xl:grid-cols-12">
            <form
              onSubmit={handleSaveSlide}
              className="space-y-3.5 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-5"
            >
              <h2 className="font-display text-xl font-bold text-white">
                {editingSlideId ? 'Edit Hero Slide' : 'Create Hero Slide'}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={slideForm.order}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, order: Number(e.target.value) || 1 })
                  }
                  placeholder="Order"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 font-mono text-xs text-white"
                />
                <select
                  value={slideForm.layoutStyle}
                  onChange={(e) =>
                    setSlideForm({ ...slideForm, layoutStyle: e.target.value as HeroLayoutStyle })
                  }
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                >
                  <option value="team-pyramid">5-Member Team Pyramid</option>
                  <option value="hex-split">Hex Split Showcase</option>
                  <option value="full-feature">Full Feature Frame</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={slideForm.kicker}
                onChange={(e) => setSlideForm({ ...slideForm, kicker: e.target.value })}
                placeholder="Kicker label"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                required
                value={slideForm.headline}
                onChange={(e) => setSlideForm({ ...slideForm, headline: e.target.value })}
                placeholder="Headline *"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <textarea
                rows={3}
                required
                value={slideForm.description}
                onChange={(e) => setSlideForm({ ...slideForm, description: e.target.value })}
                placeholder="Slide Description *"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={slideForm.ctaLabel}
                  onChange={(e) => setSlideForm({ ...slideForm, ctaLabel: e.target.value })}
                  placeholder="CTA Label"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={slideForm.ctaHref}
                  onChange={(e) => setSlideForm({ ...slideForm, ctaHref: e.target.value })}
                  placeholder="#capabilities"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={slideForm.primaryImageUrl}
                  onChange={(e) => setSlideForm({ ...slideForm, primaryImageUrl: e.target.value })}
                  placeholder="Primary Image URL"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-400/12 px-3 py-2 text-xs font-semibold text-cyan-200">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === 'slidePrimary' ? '...' : 'Up'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleImageUpload(e.target.files?.[0], 'hero', 'slidePrimary', (url) =>
                        setSlideForm((p) => ({ ...p, primaryImageUrl: url })),
                      )
                    }
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busyAction}
                className="chamfer-btn w-full bg-cyan-400 py-2.5 text-xs font-bold text-slate-950"
              >
                {editingSlideId ? 'Update Slide' : 'Add Hero Slide'}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-7">
              <h2 className="font-display text-xl font-bold text-white">
                Hero Slides ({slides.length})
              </h2>
              {slides.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                >
                  <div>
                    <p className="font-semibold text-white">
                      #{s.order} {s.headline}
                    </p>
                    <p className="font-mono text-xs text-slate-400">Layout: {s.layoutStyle}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlideId(s.id);
                        setSlideForm({
                          order: s.order,
                          kicker: s.kicker,
                          headline: s.headline,
                          description: s.description,
                          ctaLabel: s.ctaLabel,
                          ctaHref: s.ctaHref,
                          primaryImageUrl: s.primaryImageUrl,
                          secondaryImageUrl: s.secondaryImageUrl,
                          layoutStyle: s.layoutStyle,
                          isActive: s.isActive,
                        });
                      }}
                      className="rounded-lg border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteHeroSlide(s.id);
                        await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                      }}
                      className="rounded-lg border border-rose-400/35 p-1.5 text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: COURSE CERTIFICATES */}
        {activeTab === 'certificates' && (
          <div className="grid gap-8 xl:grid-cols-12">
            <form
              onSubmit={handleSaveCertificate}
              className="space-y-3.5 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-5"
            >
              <h2 className="font-display text-xl font-bold text-white">
                {editingCertId ? 'Edit Certificate' : 'Issue New Course Certificate'}
              </h2>
              <input
                type="text"
                required
                value={certForm.certificateCode}
                onChange={(e) => setCertForm({ ...certForm, certificateCode: e.target.value })}
                placeholder="Verification Code (e.g., KLX-2026-DM05)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 font-mono text-xs text-emerald-300"
              />
              <input
                type="text"
                required
                value={certForm.studentName}
                onChange={(e) => setCertForm({ ...certForm, studentName: e.target.value })}
                placeholder="Student Full Name *"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                required
                value={certForm.courseTitle}
                onChange={(e) => setCertForm({ ...certForm, courseTitle: e.target.value })}
                placeholder="Course Title *"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={certForm.instructorName}
                  onChange={(e) => setCertForm({ ...certForm, instructorName: e.target.value })}
                  placeholder="Instructor Name"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={certForm.grade}
                  onChange={(e) => setCertForm({ ...certForm, grade: e.target.value })}
                  placeholder="Grade (A+ Distinction)"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                required
                value={certForm.issueDate}
                onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })}
                placeholder="Issue Date (e.g., 12 May 2026)"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyAction}
                className="chamfer-btn w-full bg-cyan-400 py-2.5 text-xs font-bold text-slate-950"
              >
                {editingCertId ? 'Update Certificate' : 'Issue Verified Certificate'}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-7">
              <h2 className="font-display text-xl font-bold text-white">
                Issued Certificates ({certificates.length})
              </h2>
              {certificates.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {c.studentName}{' '}
                      <span className="font-mono text-xs text-emerald-300">
                        ({c.certificateCode})
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {c.courseTitle} · {c.grade} · {c.issueDate}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCertId(c.id);
                        setCertForm({
                          certificateCode: c.certificateCode,
                          studentName: c.studentName,
                          courseTitle: c.courseTitle,
                          instructorName: c.instructorName,
                          issueDate: c.issueDate,
                          grade: c.grade,
                          isActive: c.isActive,
                        });
                      }}
                      className="rounded-lg border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteCertificate(c.id);
                        await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                      }}
                      className="rounded-lg border border-rose-400/35 p-1.5 text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: INSIGHTS */}
        {activeTab === 'insights' && (
          <div className="grid gap-8 xl:grid-cols-12">
            <form
              onSubmit={handleSavePost}
              className="space-y-3.5 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-5"
            >
              <h2 className="font-display text-xl font-bold text-white">
                {editingPostId ? 'Edit Insight Note' : 'Publish New Insight'}
              </h2>
              <input
                type="text"
                required
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                placeholder="Article Title *"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={postForm.category}
                  onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
                  placeholder="Category"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={postForm.authorName}
                  onChange={(e) => setPostForm({ ...postForm, authorName: e.target.value })}
                  placeholder="Author"
                  className="rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                />
              </div>
              <textarea
                rows={2}
                required
                value={postForm.summary}
                onChange={(e) => setPostForm({ ...postForm, summary: e.target.value })}
                placeholder="Short summary..."
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <textarea
                rows={4}
                required
                value={postForm.content}
                onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                placeholder="Full article content..."
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={busyAction}
                className="chamfer-btn w-full bg-cyan-400 py-2.5 text-xs font-bold text-slate-950"
              >
                {editingPostId ? 'Update Insight' : 'Publish Insight'}
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 xl:col-span-7">
              <h2 className="font-display text-xl font-bold text-white">
                Published Notes ({posts.length})
              </h2>
              {posts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                >
                  <div>
                    <p className="font-semibold text-white">{p.title}</p>
                    <p className="text-xs text-slate-400">
                      {p.category} · {p.authorName}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPostId(p.id);
                        setPostForm({
                          title: p.title,
                          category: p.category,
                          summary: p.summary,
                          content: p.content,
                          imageUrl: p.imageUrl,
                          authorName: p.authorName,
                          readTime: p.readTime,
                          published: p.published,
                        });
                      }}
                      className="rounded-lg border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeletePost(p.id);
                        await Promise.all([loadAllAdminData(), onRefreshPublicData()]);
                      }}
                      className="rounded-lg border border-rose-400/35 p-1.5 text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: CLIENT INQUIRIES */}
        {activeTab === 'requests' && (
          <section className="space-y-3 rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <h2 className="font-display text-xl font-bold text-white">
              Client Contact Inquiries ({inquiries.length})
            </h2>
            {inquiries.length === 0 ? (
              <p className="text-xs text-slate-400">No inquiries yet.</p>
            ) : (
              inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {inq.name} <span className="font-mono text-xs text-cyan-300">({inq.email})</span>
                    </p>
                    <p className="text-xs text-orange-300">{inq.serviceType}</p>
                    <p className="mt-1 text-xs text-slate-300">{inq.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={inq.status}
                      onChange={async (e) => {
                        await adminUpdateInquiryStatus(inq.id, e.target.value as InquiryStatus);
                        await loadAllAdminData();
                      }}
                      className="rounded-lg border border-white/15 bg-[#081326] px-3 py-1.5 text-xs text-white"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteInquiry(inq.id);
                        await loadAllAdminData();
                      }}
                      className="rounded-lg border border-rose-400/35 p-1.5 text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 8: LOGO, FAVICON, COVER PHOTO & PLATFORM SETTINGS */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="space-y-6">
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-cyan-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Brand Assets: Logo, Favicon &amp; Hero Cover Photo
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Upload or update your official KLORIX logo, browser tab favicon, and hero cover
                backdrop anytime without touching code.
              </p>

              <div className="mt-6 grid gap-6 lg:grid-cols-3">
                {/* Logo Control */}
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#040c1b] p-4">
                  <p className="text-xs font-semibold text-white">Navbar &amp; Footer Logo</p>
                  <div className="flex h-20 items-center justify-center rounded-lg border border-white/10 bg-[#081326] p-3">
                    {configForm.logoUrl && (
                      <img
                        src={configForm.logoUrl}
                        alt="Logo preview"
                        className="max-h-14 max-w-full object-contain"
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    value={configForm.logoUrl}
                    onChange={(e) => setConfigForm({ ...configForm, logoUrl: e.target.value })}
                    className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/12 py-2 text-xs font-semibold text-cyan-200">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'logo' ? 'Uploading...' : 'Upload New Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e.target.files?.[0], 'branding', 'logo', (url) =>
                          setConfigForm((p) => ({ ...p, logoUrl: url })),
                        )
                      }
                    />
                  </label>
                </div>

                {/* Favicon Control */}
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#040c1b] p-4">
                  <p className="text-xs font-semibold text-white">Browser Tab Favicon</p>
                  <div className="flex h-20 items-center justify-center rounded-lg border border-white/10 bg-[#081326] p-3">
                    {configForm.faviconUrl && (
                      <img
                        src={configForm.faviconUrl}
                        alt="Favicon preview"
                        className="h-12 w-12 object-contain"
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    value={configForm.faviconUrl}
                    onChange={(e) => setConfigForm({ ...configForm, faviconUrl: e.target.value })}
                    className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/12 py-2 text-xs font-semibold text-cyan-200">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'favicon' ? 'Uploading...' : 'Upload New Favicon'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e.target.files?.[0], 'branding', 'favicon', (url) =>
                          setConfigForm((p) => ({ ...p, faviconUrl: url })),
                        )
                      }
                    />
                  </label>
                </div>

                {/* Cover Photo Control */}
                <div className="space-y-3 rounded-xl border border-white/10 bg-[#040c1b] p-4">
                  <p className="text-xs font-semibold text-white">Hero Cover Photo Backdrop</p>
                  <div className="h-20 overflow-hidden rounded-lg border border-white/10 bg-[#081326]">
                    {configForm.coverImageUrl && (
                      <img
                        src={configForm.coverImageUrl}
                        alt="Cover preview"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    value={configForm.coverImageUrl}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, coverImageUrl: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                  />
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/12 py-2 text-xs font-semibold text-cyan-200">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'cover' ? 'Uploading...' : 'Upload New Cover Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e.target.files?.[0], 'branding', 'cover', (url) =>
                          setConfigForm((p) => ({ ...p, coverImageUrl: url })),
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* General Platform Config */}
            <section className="space-y-4 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-white">
                Platform Identity &amp; Controls
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Brand Name</label>
                  <input
                    type="text"
                    required
                    value={configForm.brandName}
                    onChange={(e) => setConfigForm({ ...configForm, brandName: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Official Domain</label>
                  <input
                    type="text"
                    required
                    value={configForm.domain}
                    onChange={(e) => setConfigForm({ ...configForm, domain: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 font-mono text-sm text-cyan-300"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Contact Email</label>
                  <input
                    type="email"
                    required
                    value={configForm.contactEmail}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, contactEmail: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Contact Location</label>
                  <input
                    type="text"
                    required
                    value={configForm.contactLocation}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, contactLocation: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-xs text-slate-200">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.heroAutoPlay}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, heroAutoPlay: e.target.checked })
                    }
                  />
                  Auto-play Hero Slider
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.autoApproveMembers}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, autoApproveMembers: e.target.checked })
                    }
                  />
                  Auto-approve self-registered Team Members
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={configForm.showDefaultRoster}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, showDefaultRoster: e.target.checked })
                    }
                  />
                  Show Default Starter Roster when Firestore is empty
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleSeedStarter()}
                  className="inline-flex items-center gap-2 rounded-lg border border-orange-400/40 bg-orange-500/12 px-4 py-2.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/20"
                >
                  <Database className="h-4 w-4" />
                  Sync Default Slides, Services, Tools &amp; Certificates to Cloud
                </button>

                <button
                  type="submit"
                  disabled={busyAction}
                  className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-300"
                >
                  <Save className="h-4 w-4" />
                  Save Brand &amp; Settings
                </button>
              </div>
            </section>
          </form>
        )}
      </div>
    </div>
  );
}
