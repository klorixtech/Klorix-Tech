import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  checkAdminDocExists,
  fetchActiveCertificates,
  fetchActiveHeroSlides,
  fetchActiveServices,
  fetchApprovedMembers,
  fetchOrInitOwnWallet,
  fetchOwnMemberRecords,
  fetchPublishedPosts,
  fetchSiteConfig,
  syncUserAccountRecord,
} from './lib/firestoreService';
import {
  DEFAULT_CERTIFICATES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_POSTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_TEAM_MEMBERS,
} from './data/defaults';
import type {
  AppView,
  CourseCertificate,
  HeroSlide,
  InsightPost,
  MemberPrivate,
  PublicMember,
  ServiceItem,
  SiteConfig,
  UserWallet,
} from './types';
import { Navbar } from './components/Navbar';
import { HeroSlider } from './components/HeroSlider';
import { PhilosophyAndCapabilities } from './components/PhilosophyAndCapabilities';
import { TeamDirectorySection } from './components/TeamDirectorySection';
import { CertificatesSection } from './components/CertificatesSection';
import { InsightsAndContactSection } from './components/InsightsAndContactSection';
import { ClientDashboard } from './components/ClientDashboard';
import { MemberPortfolioPage } from './components/MemberPortfolioPage';
import { MemberStudio } from './components/MemberStudio';
import { AdminPanel, type AdminTab } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';

const BOOTSTRAPPED_ADMIN_EMAIL = 'klorixtech@gmail.com';

function extractPortfolioSlugFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/portfolio\/([^/]+)\/?$/i);
  return match ? decodeURIComponent(match[1]).toLowerCase() : null;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [members, setMembers] = useState<PublicMember[]>(DEFAULT_TEAM_MEMBERS);
  const [certificates, setCertificates] = useState<CourseCertificate[]>(DEFAULT_CERTIFICATES);
  const [posts, setPosts] = useState<InsightPost[]>(DEFAULT_POSTS);

  const [ownPublicProfile, setOwnPublicProfile] = useState<PublicMember | null>(null);
  const [ownPrivateInfo, setOwnPrivateInfo] = useState<MemberPrivate | null>(null);
  const [wallet, setWallet] = useState<UserWallet | null>(null);

  const [activeView, setActiveView] = useState<AppView>(() =>
    extractPortfolioSlugFromUrl() ? 'portfolio' : 'home',
  );
  const [activePortfolioSlug, setActivePortfolioSlug] = useState<string | null>(() =>
    extractPortfolioSlugFromUrl(),
  );
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('payments');
  const [selectedServiceForCheckout, setSelectedServiceForCheckout] =
    useState<ServiceItem | null>(null);
  const [preselectedInquiryService, setPreselectedInquiryService] = useState('');

  const didAutoRedirectOnLogin = useRef(false);

  // Dynamic Tab Title & Favicon Sync from Admin SiteConfig
  useEffect(() => {
    document.title = `${siteConfig.brandName} · ${siteConfig.domain}`;
    if (siteConfig.faviconUrl) {
      let iconLink = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.href = siteConfig.faviconUrl;
    }
  }, [siteConfig.brandName, siteConfig.domain, siteConfig.faviconUrl]);

  // Browser Back/Forward Sync for /portfolio/{slug}
  useEffect(() => {
    const handlePopState = () => {
      const slug = extractPortfolioSlugFromUrl();
      if (slug) {
        setActivePortfolioSlug(slug);
        setActiveView('portfolio');
      } else {
        setActivePortfolioSlug(null);
        setActiveView((prev) => (prev === 'portfolio' ? 'home' : prev));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [cfg, slideList, serviceList, memberList, certList, postList] = await Promise.all([
        fetchSiteConfig(),
        fetchActiveHeroSlides(),
        fetchActiveServices(),
        fetchApprovedMembers(),
        fetchActiveCertificates(),
        fetchPublishedPosts(),
      ]);

      const resolvedConfig = cfg || DEFAULT_SITE_CONFIG;
      setSiteConfig(resolvedConfig);
      if (slideList.length > 0) setHeroSlides(slideList);
      if (serviceList.length > 0) setServices(serviceList);
      if (certList.length > 0) setCertificates(certList);
      if (postList.length > 0) setPosts(postList);

      if (memberList.length > 0) {
        setMembers(memberList);
      } else if (resolvedConfig.showDefaultRoster) {
        setMembers(DEFAULT_TEAM_MEMBERS);
      } else {
        setMembers([]);
      }
    } catch {
      // Fallback defaults stay visible seamlessly
    }
  }, []);

  const loadUserRecords = useCallback(async (firebaseUser: User) => {
    const emailLower = (firebaseUser.email || '').toLowerCase();
    const isBootstrapped = emailLower === BOOTSTRAPPED_ADMIN_EMAIL;
    const providerId = firebaseUser.providerData[0]?.providerId || 'password';

    try {
      await syncUserAccountRecord({
        uid: firebaseUser.uid,
        email: firebaseUser.email || 'user@klorixtech.site.bd',
        displayName:
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'KLORIX User',
        authProvider: providerId.includes('google') ? 'google' : 'password',
        photoUrl: firebaseUser.photoURL || '',
      });
    } catch {
      // Non-blocking sync
    }

    try {
      const [delegatedAdmin, memberRecs, userWallet] = await Promise.all([
        isBootstrapped ? Promise.resolve(true) : checkAdminDocExists(firebaseUser.uid),
        fetchOwnMemberRecords(firebaseUser.uid),
        fetchOrInitOwnWallet({
          uid: firebaseUser.uid,
          email: firebaseUser.email || 'user@klorixtech.site.bd',
          displayName:
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'KLORIX Client',
        }),
      ]);
      setIsAdmin(isBootstrapped || delegatedAdmin);
      setOwnPublicProfile(memberRecs.publicProfile);
      setOwnPrivateInfo(memberRecs.privateInfo);
      setWallet(userWallet);
    } catch {
      setIsAdmin(isBootstrapped);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        void loadUserRecords(firebaseUser);
        // After login, land directly on Client Dashboard unless viewing a deep-linked portfolio
        if (!didAutoRedirectOnLogin.current && !extractPortfolioSlugFromUrl()) {
          didAutoRedirectOnLogin.current = true;
          setActiveView('dashboard');
        }
      } else {
        didAutoRedirectOnLogin.current = false;
        setIsAdmin(false);
        setOwnPublicProfile(null);
        setOwnPrivateInfo(null);
        setWallet(null);
        setActiveView((prev) =>
          prev === 'dashboard' || prev === 'member-studio' || prev === 'admin' ? 'home' : prev,
        );
      }
    });
    return () => unsub();
  }, [loadUserRecords]);

  const navigateTo = useCallback((view: AppView, hash?: string) => {
    if (view !== 'portfolio' && window.location.pathname.startsWith('/portfolio/')) {
      window.history.pushState({}, '', '/');
      setActivePortfolioSlug(null);
    }
    setActiveView(view);
    if (hash) {
      window.setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openMemberPortfolio = useCallback((member: PublicMember) => {
    const slug = member.portfolioSlug;
    setActivePortfolioSlug(slug);
    setActiveView('portfolio');
    window.history.pushState({}, '', `/portfolio/${encodeURIComponent(slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activePortfolioMember = useMemo(() => {
    if (!activePortfolioSlug) return null;
    const pool = [...members, ...(ownPublicProfile ? [ownPublicProfile] : []), ...DEFAULT_TEAM_MEMBERS];
    return (
      pool.find((m) => m.portfolioSlug.toLowerCase() === activePortfolioSlug.toLowerCase()) ||
      pool[0] ||
      null
    );
  }, [activePortfolioSlug, members, ownPublicProfile]);

  const handleOrderServiceItem = (item: ServiceItem) => {
    setSelectedServiceForCheckout(item);
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    navigateTo('dashboard');
  };

  const handleInquireItem = (title: string) => {
    setPreselectedInquiryService(title);
    navigateTo('home', '#contact');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    navigateTo('home');
  };

  const handleRefreshAll = async () => {
    await loadPublicData();
    if (user) {
      await loadUserRecords(user);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#040a16] text-slate-100 selection:bg-cyan-400/30 selection:text-cyan-100">
      <Navbar
        user={user}
        isAdmin={isAdmin}
        memberProfile={ownPublicProfile}
        wallet={wallet}
        siteConfig={siteConfig}
        activeView={activeView}
        onNavigate={navigateTo}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      <main className="w-full">
        {activeView === 'dashboard' && user ? (
          <ClientDashboard
            user={user}
            isAdmin={isAdmin}
            memberProfile={ownPublicProfile}
            wallet={wallet}
            services={services}
            siteConfig={siteConfig}
            selectedServiceForCheckout={selectedServiceForCheckout}
            onClearSelectedService={() => setSelectedServiceForCheckout(null)}
            onSelectServiceForCheckout={(item) => setSelectedServiceForCheckout(item)}
            onWalletUpdated={async () => {
              if (user) await loadUserRecords(user);
            }}
            onGoHome={() => navigateTo('home', '#top')}
            onOpenMemberStudio={() => navigateTo('member-studio')}
            onOpenAdmin={() => {
              setAdminInitialTab('payments');
              navigateTo('admin');
            }}
          />
        ) : activeView === 'portfolio' && activePortfolioMember ? (
          <MemberPortfolioPage
            member={activePortfolioMember}
            siteConfig={siteConfig}
            canEdit={Boolean(user && (user.uid === activePortfolioMember.uid || isAdmin))}
            onBack={() => navigateTo('home', '#team')}
            onEditOwnPortfolio={() => navigateTo('member-studio')}
          />
        ) : activeView === 'member-studio' && user ? (
          <MemberStudio
            user={user}
            isAdmin={isAdmin}
            publicProfile={ownPublicProfile}
            privateInfo={ownPrivateInfo}
            siteConfig={siteConfig}
            onRefreshData={handleRefreshAll}
            onOpenOwnPortfolio={openMemberPortfolio}
            onBack={() => navigateTo('dashboard')}
          />
        ) : activeView === 'admin' && user && isAdmin ? (
          <AdminPanel
            user={user}
            siteConfig={siteConfig}
            initialTab={adminInitialTab}
            onRefreshPublicData={handleRefreshAll}
            onBack={() => navigateTo('dashboard')}
          />
        ) : (
          <>
            <HeroSlider
              slides={heroSlides}
              members={members}
              siteConfig={siteConfig}
              autoPlay={siteConfig.heroAutoPlay}
              isAdmin={isAdmin}
              isLoggedIn={Boolean(user)}
              onNavigateCta={(href) => {
                if (href.startsWith('#')) {
                  navigateTo('home', href);
                } else {
                  window.location.assign(href);
                }
              }}
              onOpenDashboardOrAuth={() => {
                if (user) {
                  navigateTo('dashboard');
                } else {
                  setAuthModalOpen(true);
                }
              }}
              onOpenMemberPortfolio={openMemberPortfolio}
              onOpenAdminSlides={() => {
                setAdminInitialTab('slides');
                navigateTo('admin');
              }}
            />

            <PhilosophyAndCapabilities
              services={services}
              onOrderItem={handleOrderServiceItem}
              onInquireItem={handleInquireItem}
            />

            <TeamDirectorySection
              members={members}
              onOpenMemberPortfolio={openMemberPortfolio}
              onOpenMemberStudio={() => {
                if (user) {
                  navigateTo('member-studio');
                } else {
                  setAuthModalOpen(true);
                }
              }}
            />

            <CertificatesSection certificates={certificates} siteConfig={siteConfig} />

            <InsightsAndContactSection
              posts={posts}
              siteConfig={siteConfig}
              user={user}
              preselectedService={preselectedInquiryService}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          </>
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(signedInUser) => {
          void loadUserRecords(signedInUser);
          setActiveView('dashboard');
        }}
      />
    </div>
  );
}
