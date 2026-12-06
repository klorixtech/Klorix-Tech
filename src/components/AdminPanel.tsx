import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Database,
  FileText,
  Inbox,
  Layers,
  Lock,
  Plus,
  Save,
  Settings,
  Shield,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  adminCreateOrGrantMemberForUser,
  adminCreateShowcaseMember,
  adminDeleteHeroSlide,
  adminDeleteInquiry,
  adminDeleteMember,
  adminDeletePost,
  adminDeleteService,
  adminFetchAllHeroSlides,
  adminFetchAllInquiries,
  adminFetchAllMemberPrivate,
  adminFetchAllMembers,
  adminFetchAllPosts,
  adminFetchAllServices,
  adminFetchAllUserAccounts,
  adminSaveHeroSlide,
  adminSavePost,
  adminSaveService,
  adminSaveSiteConfig,
  adminSeedStarterContent,
  adminUpdateInquiryStatus,
  adminUpdateMember,
  uploadAssetImage,
} from '../lib/firestoreService';
import { ASSETS } from '../data/defaults';
import {
  FIELD_LIMITS,
  sanitizeDeliverables,
  sanitizeSkills,
  type ClientInquiry,
  type CoverAccent,
  type HeroLayoutStyle,
  type HeroSlide,
  type InquiryStatus,
  type InsightPost,
  type MemberPrivate,
  type MemberStatus,
  type PublicMember,
  type ServiceItem,
  type SiteConfig,
  type UserAccount,
} from '../types';

export type AdminTab = 'slides' | 'services' | 'members' | 'posts' | 'inquiries' | 'settings';

interface AdminPanelProps {
  initialTab?: AdminTab;
  siteConfig: SiteConfig;
  onBackHome: () => void;
  onDataMutated: () => void;
}

const PRESET_VISUALS = [
  { label: 'Digital Studio', url: ASSETS.showcaseDigitalStudio },
  { label: 'Command Center', url: ASSETS.heroCommandCenter },
  { label: 'Spatial Visor', url: ASSETS.heroVrInnovation },
  { label: 'Robotics Lab', url: ASSETS.heroRoboticsLab },
  { label: 'Cyber Network', url: ASSETS.heroCyberNetwork },
  { label: 'AI Platform', url: ASSETS.showcaseAiPlatform },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  initialTab = 'slides',
  siteConfig,
  onBackHome,
  onDataMutated,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [members, setMembers] = useState<PublicMember[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<UserAccount[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, MemberPrivate>>({});
  const [posts, setPosts] = useState<InsightPost[]>([]);
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);

  // Hero Slide Editor state
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [slideOrder, setSlideOrder] = useState(1);
  const [slideKicker, setSlideKicker] = useState('KLORIX · DIGITAL MARKETING & DESIGN');
  const [slideHeadline, setSlideHeadline] = useState('');
  const [slideDesc, setSlideDesc] = useState('');
  const [slideCtaLabel, setSlideCtaLabel] = useState('Explore Services');
  const [slideCtaHref, setSlideCtaHref] = useState('#capabilities');
  const [slidePrimaryImg, setSlidePrimaryImg] = useState<string>(ASSETS.showcaseDigitalStudio);
  const [slideSecondaryImg, setSlideSecondaryImg] = useState<string>(ASSETS.heroCommandCenter);
  const [slideLayout, setSlideLayout] = useState<HeroLayoutStyle>('hex-split');
  const [slideActive, setSlideActive] = useState(true);

  // Service Editor state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcOrder, setSvcOrder] = useState(1);
  const [svcTitle, setSvcTitle] = useState('');
  const [svcCategory, setSvcCategory] = useState('Primary Flagship Service');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcDeliverables, setSvcDeliverables] = useState('Campaign Setup, Strategy, Analytics');
  const [svcFeatured, setSvcFeatured] = useState(false);
  const [svcActive, setSvcActive] = useState(true);

  // Add Member quick form state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [newMemberDept, setNewMemberDept] = useState('Digital Marketing');
  const [newMemberSkills, setNewMemberSkills] = useState('Digital Marketing, Graphic Design');
  const [newMemberOrder, setNewMemberOrder] = useState(10);
  const [newMemberAccent, setNewMemberAccent] = useState<CoverAccent>('cyan');

  // Post Editor state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState('Digital Marketing');
  const [postAuthor, setPostAuthor] = useState('Tahasin Ahammed');
  const [postReadTime, setPostReadTime] = useState('5 min read');
  const [postImage, setPostImage] = useState<string>(ASSETS.showcaseDigitalStudio);
  const [postSummary, setPostSummary] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postPublished, setPostPublished] = useState(true);

  // Site Config Editor state
  const [cfgBrand, setCfgBrand] = useState(siteConfig.brandName);
  const [cfgDomain, setCfgDomain] = useState(siteConfig.domain);
  const [cfgTagline, setCfgTagline] = useState(siteConfig.tagline);
  const [cfgMission, setCfgMission] = useState(siteConfig.mission);
  const [cfgEmail, setCfgEmail] = useState(siteConfig.contactEmail);
  const [cfgLocation, setCfgLocation] = useState(siteConfig.contactLocation);
  const [cfgAutoPlay, setCfgAutoPlay] = useState(siteConfig.heroAutoPlay);
  const [cfgAutoApprove, setCfgAutoApprove] = useState(siteConfig.autoApproveMembers);
  const [cfgShowDefaultRoster, setCfgShowDefaultRoster] = useState(siteConfig.showDefaultRoster);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setCfgBrand(siteConfig.brandName);
    setCfgDomain(siteConfig.domain);
    setCfgTagline(siteConfig.tagline);
    setCfgMission(siteConfig.mission);
    setCfgEmail(siteConfig.contactEmail);
    setCfgLocation(siteConfig.contactLocation);
    setCfgAutoPlay(siteConfig.heroAutoPlay);
    setCfgAutoApprove(siteConfig.autoApproveMembers);
    setCfgShowDefaultRoster(siteConfig.showDefaultRoster);
  }, [siteConfig]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, svcs, m, users, priv, p, inq] = await Promise.all([
        adminFetchAllHeroSlides(),
        adminFetchAllServices(),
        adminFetchAllMembers(),
        adminFetchAllUserAccounts(),
        adminFetchAllMemberPrivate(),
        adminFetchAllPosts(),
        adminFetchAllInquiries(),
      ]);
      setSlides(s);
      setServices(svcs);
      setMembers(m);
      setRegisteredUsers(users);
      setPrivateMap(priv);
      setPosts(p);
      setInquiries(inq);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load admin collections.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedStarter = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await adminSeedStarterContent();
      await loadAll();
      onDataMutated();
      setNotice({
        type: 'ok',
        text: 'Starter hero slides, flagship services, ordered core team, insights, and settings initialized in Firestore.',
      });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Seeding failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadForField = async (
    file: File | undefined,
    folder: 'hero' | 'avatars' | 'posts',
    setter: (url: string) => void,
  ) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setNotice({ type: 'err', text: 'File size must be under 5 MB.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const url = await uploadAssetImage(file, folder);
      setter(url);
      setNotice({ type: 'ok', text: 'Image uploaded to Firebase Storage.' });
    } catch {
      setNotice({
        type: 'err',
        text: 'Direct upload unavailable. Paste a hosted image URL or select a preset visual below.',
      });
    } finally {
      setBusy(false);
    }
  };

  // --- Hero Slide Handlers ---
  const resetSlideForm = () => {
    setEditingSlideId(null);
    setSlideOrder(slides.length + 1);
    setSlideKicker('KLORIX · DIGITAL MARKETING & DESIGN');
    setSlideHeadline('');
    setSlideDesc('');
    setSlideCtaLabel('Explore Services');
    setSlideCtaHref('#capabilities');
    setSlidePrimaryImg(ASSETS.showcaseDigitalStudio);
    setSlideSecondaryImg(ASSETS.heroCommandCenter);
    setSlideLayout('hex-split');
    setSlideActive(true);
  };

  const startEditSlide = (slide: HeroSlide) => {
    setEditingSlideId(slide.id);
    setSlideOrder(slide.order);
    setSlideKicker(slide.kicker);
    setSlideHeadline(slide.headline);
    setSlideDesc(slide.description);
    setSlideCtaLabel(slide.ctaLabel);
    setSlideCtaHref(slide.ctaHref);
    setSlidePrimaryImg(slide.primaryImageUrl);
    setSlideSecondaryImg(slide.secondaryImageUrl);
    setSlideLayout(slide.layoutStyle);
    setSlideActive(slide.isActive);
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await adminSaveHeroSlide(
        {
          order: slideOrder,
          kicker: slideKicker,
          headline: slideHeadline,
          description: slideDesc,
          ctaLabel: slideCtaLabel,
          ctaHref: slideCtaHref,
          primaryImageUrl: slidePrimaryImg,
          secondaryImageUrl: slideSecondaryImg,
          layoutStyle: slideLayout,
          isActive: slideActive,
        },
        editingSlideId ?? undefined,
      );
      await loadAll();
      onDataMutated();
      resetSlideForm();
      setNotice({ type: 'ok', text: 'Hero slide saved and published.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Slide save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSlide = async (id: string) => {
    setBusy(true);
    try {
      await adminDeleteHeroSlide(id);
      await loadAll();
      onDataMutated();
      if (editingSlideId === id) resetSlideForm();
      setNotice({ type: 'ok', text: 'Hero slide deleted.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  // --- Service Handlers ---
  const resetServiceForm = () => {
    setEditingServiceId(null);
    setSvcOrder(services.length + 1);
    setSvcTitle('');
    setSvcCategory('Agency Service');
    setSvcDesc('');
    setSvcDeliverables('');
    setSvcFeatured(false);
    setSvcActive(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await adminSaveService(
        {
          order: svcOrder,
          title: svcTitle,
          category: svcCategory,
          description: svcDesc,
          deliverables: sanitizeDeliverables(svcDeliverables),
          featured: svcFeatured,
          isActive: svcActive,
        },
        editingServiceId ?? undefined,
      );
      await loadAll();
      onDataMutated();
      resetServiceForm();
      setNotice({ type: 'ok', text: 'Service saved and synced to the website & request form.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Service save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    setBusy(true);
    try {
      await adminDeleteService(id);
      await loadAll();
      onDataMutated();
      if (editingServiceId === id) resetServiceForm();
      setNotice({ type: 'ok', text: 'Service deleted.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  // --- Member Governance Handlers ---
  const handleQuickMemberUpdate = async (
    memberId: string,
    patch: Partial<{ status: MemberStatus; canCustomize: boolean; featured: boolean; sortOrder: number }>,
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      await adminUpdateMember(memberId, patch);
      await loadAll();
      onDataMutated();
      setNotice({ type: 'ok', text: 'Member settings updated.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleGrantAccessToRegisteredUser = async (acct: UserAccount) => {
    setBusy(true);
    setNotice(null);
    try {
      await adminCreateOrGrantMemberForUser({
        uid: acct.uid,
        email: acct.email,
        displayName: acct.displayName,
        roleTitle: 'KLORIX Team Member',
        department: 'Digital Marketing',
        bio: 'Verified team member at KLORIX.',
        avatarUrl: acct.photoUrl || '',
        coverAccent: 'cyan',
        skills: ['Digital Marketing', 'Graphic Design'],
        sortOrder: members.length + 1,
      });
      await loadAll();
      onDataMutated();
      setNotice({
        type: 'ok',
        text: `Granted live portfolio & customization access to ${acct.displayName} (${acct.email}).`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Grant failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberRole.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      await adminCreateShowcaseMember({
        displayName: newMemberName,
        roleTitle: newMemberRole,
        department: newMemberDept,
        bio: `${newMemberRole} at KLORIX.`,
        avatarUrl: '',
        coverAccent: newMemberAccent,
        skills: sanitizeSkills(newMemberSkills),
        featured: true,
        sortOrder: newMemberOrder,
      });
      setNewMemberName('');
      setNewMemberRole('');
      await loadAll();
      onDataMutated();
      setNotice({ type: 'ok', text: 'Team member added to public roster.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Could not add member.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    setBusy(true);
    try {
      await adminDeleteMember(memberId);
      await loadAll();
      onDataMutated();
      setNotice({ type: 'ok', text: 'Member removed.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  // --- Post Handlers ---
  const resetPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostCategory('Digital Marketing');
    setPostAuthor('Tahasin Ahammed');
    setPostReadTime('5 min read');
    setPostImage(ASSETS.showcaseDigitalStudio);
    setPostSummary('');
    setPostContent('');
    setPostPublished(true);
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await adminSavePost(
        {
          title: postTitle,
          category: postCategory,
          authorName: postAuthor,
          readTime: postReadTime,
          imageUrl: postImage,
          summary: postSummary,
          content: postContent,
          published: postPublished,
        },
        editingPostId ?? undefined,
      );
      await loadAll();
      onDataMutated();
      resetPostForm();
      setNotice({ type: 'ok', text: 'Insight article saved.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    setBusy(true);
    try {
      await adminDeletePost(id);
      await loadAll();
      onDataMutated();
      setNotice({ type: 'ok', text: 'Post deleted.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  // --- Inquiry Handlers ---
  const handleInquiryStatus = async (id: string, status: InquiryStatus) => {
    setBusy(true);
    try {
      await adminUpdateInquiryStatus(id, status);
      await loadAll();
      setNotice({ type: 'ok', text: `Request marked as ${status}.` });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setBusy(true);
    try {
      await adminDeleteInquiry(id);
      await loadAll();
      setNotice({ type: 'ok', text: 'Request deleted.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  // --- Site Settings Handler ---
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await adminSaveSiteConfig({
        brandName: cfgBrand,
        domain: cfgDomain,
        tagline: cfgTagline,
        mission: cfgMission,
        contactEmail: cfgEmail,
        contactLocation: cfgLocation,
        heroAutoPlay: cfgAutoPlay,
        autoApproveMembers: cfgAutoApprove,
        showDefaultRoster: cfgShowDefaultRoster,
      });
      onDataMutated();
      setNotice({ type: 'ok', text: 'Platform configuration saved.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Config save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const pendingCount = members.filter((m) => m.status === 'pending').length;
  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;
  const memberUidSet = new Set(members.map((m) => m.uid));

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#080B11] klorix-grid-bg py-8 sm:py-10 lg:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Admin Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#00F2FE] transition-colors cursor-pointer mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Website</span>
            </button>
            <div className="flex items-center gap-2.5">
              <Shield className="w-6 h-6 text-[#FF5500]" />
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
                KLORIX Admin Control Panel
              </h1>
            </div>
            <p className="text-sm text-slate-400">
              Monitor registered users, control hero slides, manage services, approve member portfolios, and handle client requests.
            </p>
          </div>

          {slides.length === 0 && !loading && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedStarter}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF5500] hover:bg-[#FF6B22] text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Database className="w-4 h-4" />
              <span>{busy ? 'Initializing...' : 'Initialize Starter Content in Firestore'}</span>
            </button>
          )}
        </div>

        {/* Summary KPI Strip (including Registered / Logged-In Users count!) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          <div className="rounded-xl bg-[#0D131F] border border-[#00D2FF]/25 p-4 sm:p-5">
            <p className="text-xs text-slate-400">Registered / Logged-In</p>
            <p className="font-display font-bold text-2xl text-[#00F2FE] tabular-nums mt-1">
              {registeredUsers.length}
            </p>
          </div>
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 sm:p-5">
            <p className="text-xs text-slate-400">Member Portfolios</p>
            <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
              {members.length}{' '}
              {pendingCount > 0 && (
                <span className="text-xs font-mono text-amber-400 font-normal">
                  ({pendingCount} pending)
                </span>
              )}
            </p>
          </div>
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 sm:p-5">
            <p className="text-xs text-slate-400">Hero Slides</p>
            <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
              {slides.length}
            </p>
          </div>
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 sm:p-5">
            <p className="text-xs text-slate-400">Active Services</p>
            <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
              {services.length}
            </p>
          </div>
          <div className="col-span-2 lg:col-span-1 rounded-xl bg-[#0D131F] border border-slate-800 p-4 sm:p-5">
            <p className="text-xs text-slate-400">Service Requests</p>
            <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
              {inquiries.length}{' '}
              {newInquiryCount > 0 && (
                <span className="text-xs font-mono text-[#00F2FE] font-normal">
                  ({newInquiryCount} new)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 border-b border-slate-800">
          {(
            [
              { id: 'slides', label: 'Hero Slides', icon: Layers },
              { id: 'services', label: 'Services', icon: Briefcase },
              { id: 'members', label: 'Users & Members', icon: Users },
              { id: 'posts', label: 'Insights', icon: FileText },
              { id: 'inquiries', label: 'Requests', icon: Inbox },
              { id: 'settings', label: 'Settings', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#00D2FF] text-[#00F2FE]'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {notice && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm border ${
              notice.type === 'ok'
                ? 'bg-[#00D2FF]/10 border-[#00D2FF]/35 text-[#00F2FE]'
                : 'bg-[#FF5500]/10 border-[#FF5500]/35 text-[#FF884D]'
            }`}
          >
            {notice.text}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-12 text-center text-sm text-slate-400">
            Loading Firestore collections...
          </div>
        ) : (
          <>
            {/* TAB 1: HERO SLIDES MANAGER */}
            {activeTab === 'slides' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={handleSaveSlide}
                  className="lg:col-span-7 rounded-2xl bg-[#0D131F] border border-[#00D2FF]/20 p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <h2 className="font-display font-semibold text-lg text-white">
                      {editingSlideId ? 'Edit Hero Slide' : 'Create New Hero Slide'}
                    </h2>
                    {editingSlideId && (
                      <button
                        type="button"
                        onClick={resetSlideForm}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Slide Order</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={slideOrder}
                        onChange={(e) => setSlideOrder(Number(e.target.value))}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Top Kicker</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.kickerMax}
                        value={slideKicker}
                        onChange={(e) => setSlideKicker(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Slide Headline (Left Side)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.headlineMax}
                      value={slideHeadline}
                      onChange={(e) => setSlideHeadline(e.target.value)}
                      placeholder="Digital Marketing & Graphic Design Built to Scale Brands"
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Description</label>
                    <textarea
                      rows={3}
                      required
                      maxLength={FIELD_LIMITS.slideDescMax}
                      value={slideDesc}
                      onChange={(e) => setSlideDesc(e.target.value)}
                      placeholder="Describe this highlight..."
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Button Label</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.ctaLabelMax}
                        value={slideCtaLabel}
                        onChange={(e) => setSlideCtaLabel(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Button Target</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.ctaHrefMax}
                        value={slideCtaHref}
                        onChange={(e) => setSlideCtaHref(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Visual Frame</label>
                      <select
                        value={slideLayout}
                        onChange={(e) => setSlideLayout(e.target.value as HeroLayoutStyle)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                      >
                        <option value="hex-split">Hexagon HUD Split</option>
                        <option value="full-feature">Wide HUD Frame</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-800">
                    <label className="block text-xs font-medium text-[#00F2FE]">
                      Right-Side Main Image (Your Photo / Featured Visual)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.imageUrlMax}
                        value={slidePrimaryImg}
                        onChange={(e) => setSlidePrimaryImg(e.target.value)}
                        placeholder="Paste image URL or upload"
                        className="flex-1 rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-[#00D2FF] bg-[#080B11] text-xs text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleUploadForField(e.target.files?.[0], 'hero', setSlidePrimaryImg)
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_VISUALS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setSlidePrimaryImg(preset.url)}
                          className="px-2.5 py-1 rounded border border-slate-800 hover:border-[#00D2FF]/60 bg-[#080B11] text-[11px] text-slate-300 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Secondary Overlapping Hex Image
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.imageUrlMax}
                        value={slideSecondaryImg}
                        onChange={(e) => setSlideSecondaryImg(e.target.value)}
                        className="flex-1 rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 hover:border-[#00D2FF] bg-[#080B11] text-xs text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleUploadForField(e.target.files?.[0], 'hero', setSlideSecondaryImg)
                          }
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={slideActive}
                        onChange={(e) => setSlideActive(e.target.checked)}
                        className="accent-[#00D2FF]"
                      />
                      <span>Active on homepage slider</span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingSlideId ? 'Update Slide' : 'Publish Slide'}</span>
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-5 space-y-3">
                  <h3 className="font-mono text-xs text-slate-400">
                    Active Firestore Slides ({slides.length})
                  </h3>
                  {slides.length === 0 ? (
                    <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-6 text-sm text-slate-400">
                      No custom slides in Firestore yet. Click "Initialize Starter Content in Firestore" above to manage the 3 default slides directly.
                    </div>
                  ) : (
                    slides.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 flex items-start gap-4"
                      >
                        <div className="w-16 h-16 hex-clip bg-[#080B11] overflow-hidden shrink-0 border border-[#00D2FF]/30">
                          {s.primaryImageUrl && (
                            <img
                              src={s.primaryImageUrl}
                              alt={s.headline}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-mono text-[11px] text-[#00D2FF]">
                            Slide #{s.order} · {s.isActive ? 'Active' : 'Hidden'}
                          </p>
                          <h4 className="font-display font-semibold text-sm text-white truncate">
                            {s.headline}
                          </h4>
                          <div className="pt-2 flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => startEditSlide(s)}
                              className="text-[#00F2FE] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSlide(s.id)}
                              className="text-slate-400 hover:text-[#FF7A33] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: DYNAMIC SERVICES MANAGER */}
            {activeTab === 'services' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={handleSaveService}
                  className="lg:col-span-7 rounded-2xl bg-[#0D131F] border border-[#00D2FF]/20 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h2 className="font-display font-semibold text-lg text-white">
                      {editingServiceId ? 'Edit Agency Service' : 'Add New Agency Service'}
                    </h2>
                    {editingServiceId && (
                      <button
                        type="button"
                        onClick={resetServiceForm}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Order #</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={svcOrder}
                        onChange={(e) => setSvcOrder(Number(e.target.value))}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-medium text-slate-300">Category Label</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.serviceCategoryMax}
                        value={svcCategory}
                        onChange={(e) => setSvcCategory(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Service Title</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.serviceTitleMax}
                      placeholder="e.g., Video Editing & Social Reels Production"
                      value={svcTitle}
                      onChange={(e) => setSvcTitle(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Description</label>
                    <textarea
                      rows={3}
                      required
                      maxLength={FIELD_LIMITS.serviceDescMax}
                      value={svcDesc}
                      onChange={(e) => setSvcDesc(e.target.value)}
                      placeholder="Explain what clients receive when they request this service..."
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">
                      Deliverables (comma separated, max 6)
                    </label>
                    <input
                      type="text"
                      value={svcDeliverables}
                      onChange={(e) => setSvcDeliverables(e.target.value)}
                      placeholder="SEO Audit, Meta Ads, Monthly Reporting"
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex items-center gap-5 text-xs text-slate-300">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={svcFeatured}
                          onChange={(e) => setSvcFeatured(e.target.checked)}
                          className="accent-[#FF5500]"
                        />
                        <span>Highlight in Top Row</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={svcActive}
                          onChange={(e) => setSvcActive(e.target.checked)}
                          className="accent-[#00D2FF]"
                        />
                        <span>Active</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingServiceId ? 'Update Service' : 'Add Service'}</span>
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-5 space-y-3">
                  <h3 className="font-mono text-xs text-slate-400">
                    Firestore Services ({services.length})
                  </h3>
                  {services.length === 0 ? (
                    <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-6 text-sm text-slate-400">
                      Using default KLORIX services (Digital Marketing & Graphic Design highlighted first). Initialize Starter Content or add new services on the left to manage them dynamically.
                    </div>
                  ) : (
                    services.map((svc) => (
                      <div
                        key={svc.id}
                        className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 space-y-1.5"
                      >
                        <p className="font-mono text-[11px] text-[#00D2FF]">
                          #{svc.order} · {svc.featured ? 'Highlighted Top Row' : 'Standard'} ·{' '}
                          {svc.isActive ? 'Active' : 'Hidden'}
                        </p>
                        <h4 className="font-display font-semibold text-sm text-white">
                          {svc.title}
                        </h4>
                        <div className="pt-2 flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingServiceId(svc.id);
                              setSvcOrder(svc.order);
                              setSvcTitle(svc.title);
                              setSvcCategory(svc.category);
                              setSvcDesc(svc.description);
                              setSvcDeliverables(svc.deliverables.join(', '));
                              setSvcFeatured(svc.featured);
                              setSvcActive(svc.isActive);
                            }}
                            className="text-[#00F2FE] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(svc.id)}
                            className="text-slate-400 hover:text-[#FF7A33] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: REGISTERED USERS & MEMBER ACCESS CONTROL */}
            {activeTab === 'members' && (
              <div className="space-y-8">
                {/* Section 1: Registered / Logged-In Users Tracker */}
                <div className="rounded-2xl bg-[#0D131F] border border-[#00D2FF]/25 p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display font-semibold text-base text-white">
                        Registered & Logged-In Accounts ({registeredUsers.length})
                      </h2>
                      <p className="text-xs text-slate-400">
                        Everyone who has logged in via Google or Email/Password. Grant any account direct portfolio access with one click.
                      </p>
                    </div>
                  </div>

                  {registeredUsers.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3">
                      Verified user sign-ins will automatically appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/80">
                      {registeredUsers.map((acct) => {
                        const alreadyMember = memberUidSet.has(acct.uid);
                        return (
                          <div
                            key={acct.uid}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {acct.displayName}
                              </p>
                              <p className="font-mono text-xs text-slate-400 truncate">
                                {acct.email} · Provider: {acct.authProvider}
                              </p>
                            </div>

                            <div className="shrink-0">
                              {alreadyMember ? (
                                <span className="font-mono text-xs text-emerald-400">
                                  Has Member Portfolio
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleGrantAccessToRegisteredUser(acct)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00D2FF]/15 border border-[#00D2FF]/45 text-[#00F2FE] hover:bg-[#00D2FF]/25 text-xs font-medium cursor-pointer"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Grant Portfolio Access</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Section 2: Quick Add Team Member */}
                <form
                  onSubmit={handleCreateMember}
                  className="rounded-2xl bg-[#0D131F] border border-slate-800 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#00D2FF]" />
                    <h2 className="font-display font-semibold text-base text-white">
                      Add Team Member Manually
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Role / Title"
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      placeholder="Department"
                      value={newMemberDept}
                      onChange={(e) => setNewMemberDept(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      placeholder="Skills (comma separated)"
                      value={newMemberSkills}
                      onChange={(e) => setNewMemberSkills(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      max={999}
                      placeholder="Serial #"
                      value={newMemberOrder}
                      onChange={(e) => setNewMemberOrder(Number(e.target.value))}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white tabular-nums"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newMemberAccent}
                        onChange={(e) => setNewMemberAccent(e.target.value as CoverAccent)}
                        className="rounded-lg bg-[#080B11] border border-slate-700 px-2 py-2 text-xs text-white"
                      >
                        <option value="cyan">Cyan</option>
                        <option value="orange">Orange</option>
                        <option value="blue">Blue</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex-1 px-3 py-2 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </form>

                {/* Section 3: Member Portfolio Governance */}
                <div className="space-y-3">
                  <h3 className="font-mono text-xs text-slate-400">
                    Member Portfolios & Access Controls ({members.length})
                  </h3>

                  {members.length === 0 ? (
                    <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-8 text-center text-sm text-slate-400">
                      No Firestore member portfolios yet. Initialize Starter Content or wait for team members to register via Member Portal.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {members.map((m) => {
                        const priv = privateMap[m.uid];
                        return (
                          <div
                            key={m.id}
                            className="rounded-xl bg-[#0D131F] border border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                <span className="font-mono text-xs text-slate-500 tabular-nums">
                                  #{m.sortOrder}
                                </span>
                                <h4 className="font-display font-semibold text-base text-white">
                                  {m.displayName}
                                </h4>
                                <span className="text-xs text-[#00F2FE]">{m.roleTitle}</span>
                                <span className="text-slate-600">·</span>
                                <span className="text-xs text-slate-400">{m.department}</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
                                <span
                                  className={
                                    m.status === 'approved'
                                      ? 'text-emerald-400'
                                      : m.status === 'pending'
                                      ? 'text-amber-400'
                                      : 'text-[#FF7A33]'
                                  }
                                >
                                  Status: {m.status}
                                </span>
                                <span className="text-slate-600">·</span>
                                <span
                                  className={m.canCustomize ? 'text-[#00F2FE]' : 'text-slate-500'}
                                >
                                  Edit Access: {m.canCustomize ? 'Granted' : 'Locked'}
                                </span>
                                {priv?.email && (
                                  <>
                                    <span className="text-slate-600">·</span>
                                    <span className="text-slate-400">{priv.email}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busy || m.sortOrder <= 1}
                                onClick={() =>
                                  handleQuickMemberUpdate(m.id, {
                                    sortOrder: Math.max(1, m.sortOrder - 1),
                                  })
                                }
                                className="px-2.5 py-2 rounded-lg border border-slate-700 hover:border-[#00D2FF] text-xs text-slate-300 cursor-pointer disabled:opacity-40"
                                title="Move higher in serial order"
                              >
                                Move Up
                              </button>

                              {m.status !== 'approved' ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickMemberUpdate(m.id, {
                                      status: 'approved',
                                      canCustomize: true,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-xs font-medium cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickMemberUpdate(m.id, { status: 'suspended' })
                                  }
                                  className="px-3 py-2 rounded-lg border border-slate-700 hover:border-[#FF5500] text-xs text-slate-300 hover:text-[#FF7A33] cursor-pointer"
                                >
                                  Hide
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleQuickMemberUpdate(m.id, {
                                    canCustomize: !m.canCustomize,
                                  })
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                                  m.canCustomize
                                    ? 'border-[#00D2FF]/50 bg-[#00D2FF]/10 text-[#00F2FE]'
                                    : 'border-slate-700 bg-[#080B11] text-slate-300'
                                }`}
                              >
                                {m.canCustomize ? (
                                  <>
                                    <Unlock className="w-3.5 h-3.5" />
                                    <span>Edit: ON</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Grant Edit</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteMember(m.id)}
                                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-[#FF7A33] hover:border-[#FF5500]/50 cursor-pointer"
                                aria-label={`Delete ${m.displayName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: INSIGHTS & POSTS */}
            {activeTab === 'posts' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <form
                  onSubmit={handleSavePost}
                  className="lg:col-span-7 rounded-2xl bg-[#0D131F] border border-slate-800 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h2 className="font-display font-semibold text-lg text-white">
                      {editingPostId ? 'Edit Insight Article' : 'Publish New Insight'}
                    </h2>
                    {editingPostId && (
                      <button
                        type="button"
                        onClick={resetPostForm}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.postTitleMax}
                    placeholder="Article Headline"
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Category"
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Author"
                      value={postAuthor}
                      onChange={(e) => setPostAuthor(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Read time"
                      value={postReadTime}
                      onChange={(e) => setPostReadTime(e.target.value)}
                      className="rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-sm text-white"
                    />
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Cover Image URL"
                      value={postImage}
                      onChange={(e) => setPostImage(e.target.value)}
                      className="flex-1 rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#080B11] text-xs text-slate-200 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleUploadForField(e.target.files?.[0], 'posts', setPostImage)
                        }
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <textarea
                    rows={2}
                    required
                    maxLength={FIELD_LIMITS.postSummaryMax}
                    placeholder="Short card summary..."
                    value={postSummary}
                    onChange={(e) => setPostSummary(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2 text-sm text-white"
                  />

                  <textarea
                    rows={5}
                    required
                    maxLength={FIELD_LIMITS.postContentMax}
                    placeholder="Full technical brief or marketing guide..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2 text-sm text-white"
                  />

                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={postPublished}
                        onChange={(e) => setPostPublished(e.target.checked)}
                        className="accent-[#00D2FF]"
                      />
                      <span>Published</span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingPostId ? 'Update Post' : 'Publish Post'}</span>
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-5 space-y-3">
                  <h3 className="font-mono text-xs text-slate-400">
                    Firestore Articles ({posts.length})
                  </h3>
                  {posts.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-[#0D131F] border border-slate-800 p-4 space-y-1.5"
                    >
                      <p className="font-mono text-[11px] text-[#00D2FF]">
                        {p.category} · {p.published ? 'Published' : 'Draft'}
                      </p>
                      <h4 className="font-display font-semibold text-sm text-white">{p.title}</h4>
                      <div className="pt-2 flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(p.id);
                            setPostTitle(p.title);
                            setPostCategory(p.category);
                            setPostAuthor(p.authorName);
                            setPostReadTime(p.readTime);
                            setPostImage(p.imageUrl);
                            setPostSummary(p.summary);
                            setPostContent(p.content);
                            setPostPublished(p.published);
                          }}
                          className="text-[#00F2FE] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(p.id)}
                          className="text-slate-400 hover:text-[#FF7A33] cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: CLIENT SERVICE REQUESTS */}
            {activeTab === 'inquiries' && (
              <div className="space-y-3">
                {inquiries.length === 0 ? (
                  <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-10 text-center text-sm text-slate-400">
                    No client service requests received yet.
                  </div>
                ) : (
                  inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl bg-[#0D131F] border border-slate-800 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="font-display font-semibold text-base text-white">
                            {inq.name}{' '}
                            <span className="text-xs font-normal text-slate-400">
                              ({inq.email})
                            </span>
                          </h4>
                          <p className="font-mono text-xs text-[#00D2FF]">
                            {inq.serviceType} · Status: {inq.status.toUpperCase()}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {(['new', 'reviewed', 'resolved'] as InquiryStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={busy}
                              onClick={() => handleInquiryStatus(inq.id, st)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                                inq.status === st
                                  ? 'bg-[#00D2FF]/15 border-[#00D2FF] text-[#00F2FE]'
                                  : 'bg-[#080B11] border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-[#FF7A33] cursor-pointer"
                            aria-label="Delete request"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                        {inq.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 6: SITE & MEMBER ONBOARDING SETTINGS */}
            {activeTab === 'settings' && (
              <form
                onSubmit={handleSaveConfig}
                className="max-w-3xl rounded-2xl bg-[#0D131F] border border-slate-800 p-5 sm:p-8 space-y-5"
              >
                <h2 className="font-display font-semibold text-lg text-white">
                  Platform, Domain & Member Onboarding Settings
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Brand Name</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.brandNameMax}
                      value={cfgBrand}
                      onChange={(e) => setCfgBrand(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Official Domain</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.domainMax}
                      value={cfgDomain}
                      onChange={(e) => setCfgDomain(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Brand Tagline</label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.taglineMax}
                    value={cfgTagline}
                    onChange={(e) => setCfgTagline(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-300">Official Mission</label>
                  <textarea
                    rows={3}
                    required
                    maxLength={FIELD_LIMITS.missionMax}
                    value={cfgMission}
                    onChange={(e) => setCfgMission(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Contact Email</label>
                    <input
                      type="email"
                      required
                      maxLength={FIELD_LIMITS.emailMax}
                      value={cfgEmail}
                      onChange={(e) => setCfgEmail(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-300">Location</label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.locationMax}
                      value={cfgLocation}
                      onChange={(e) => setCfgLocation(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <label className="flex items-start gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgAutoApprove}
                      onChange={(e) => setCfgAutoApprove(e.target.checked)}
                      className="accent-[#00D2FF] mt-1"
                    />
                    <span>
                      Auto-approve verified members so their portfolio updates appear live immediately (uncheck to require manual Admin approval first)
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgShowDefaultRoster}
                      onChange={(e) => setCfgShowDefaultRoster(e.target.checked)}
                      className="accent-[#00D2FF] mt-1"
                    />
                    <span>
                      Show built-in KLORIX team roster alongside registered accounts (uncheck to show ONLY manually added or self-registered Firestore members)
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgAutoPlay}
                      onChange={(e) => setCfgAutoPlay(e.target.checked)}
                      className="accent-[#00D2FF]"
                    />
                    <span>Auto-advance Hero Slider automatically</span>
                  </label>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Site Settings</span>
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
};
