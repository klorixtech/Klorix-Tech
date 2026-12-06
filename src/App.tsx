import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, isBootstrappedAdminEmail } from './lib/firebase';
import {
  checkAdminDocExists,
  fetchActiveHeroSlides,
  fetchActiveServices,
  fetchApprovedMembers,
  fetchPublishedPosts,
  fetchSiteConfig,
  syncUserAccountRecord,
} from './lib/firestoreService';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_POSTS,
  DEFAULT_SERVICES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_TEAM_MEMBERS,
} from './data/defaults';
import type {
  AppView,
  AuthProviderType,
  HeroSlide,
  InsightPost,
  PublicMember,
  ServiceItem,
  SiteConfig,
} from './types';
import { Navbar } from './components/Navbar';
import { HeroSlider } from './components/HeroSlider';
import { PhilosophyAndCapabilities } from './components/PhilosophyAndCapabilities';
import { TeamDirectorySection } from './components/TeamDirectorySection';
import { InsightsAndContactSection } from './components/InsightsAndContactSection';
import { MemberStudio } from './components/MemberStudio';
import { AdminPanel, type AdminTab } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [postAuthTarget, setPostAuthTarget] = useState<AppView | null>(null);

  const [activeView, setActiveView] = useState<AppView>('home');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('slides');
  const [preselectedService, setPreselectedService] = useState('');

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [teamMembers, setTeamMembers] = useState<PublicMember[]>(DEFAULT_TEAM_MEMBERS);
  const [posts, setPosts] = useState<InsightPost[]>(DEFAULT_POSTS);

  const syncedUidRef = useRef<string | null>(null);

  const loadPublicContent = useCallback(async () => {
    try {
      const [cfg, slides, liveServices, members, publishedPosts] = await Promise.all([
        fetchSiteConfig().catch(() => null),
        fetchActiveHeroSlides().catch(() => []),
        fetchActiveServices().catch(() => []),
        fetchApprovedMembers().catch(() => []),
        fetchPublishedPosts().catch(() => []),
      ]);

      const activeCfg = cfg ?? DEFAULT_SITE_CONFIG;
      setSiteConfig(activeCfg);

      setHeroSlides(slides.length > 0 ? slides : DEFAULT_HERO_SLIDES);
      setServices(liveServices.length > 0 ? liveServices : DEFAULT_SERVICES);

      if (members.length > 0) {
        if (activeCfg.showDefaultRoster) {
          const liveNames = new Set(members.map((m) => m.displayName.toLowerCase()));
          const fallbackFill = DEFAULT_TEAM_MEMBERS.filter(
            (d) => !liveNames.has(d.displayName.toLowerCase()),
          );
          const merged = [...members, ...fallbackFill].sort((a, b) => a.sortOrder - b.sortOrder);
          setTeamMembers(merged);
        } else {
          setTeamMembers(members);
        }
      } else {
        setTeamMembers(activeCfg.showDefaultRoster ? DEFAULT_TEAM_MEMBERS : []);
      }

      setPosts(publishedPosts.length > 0 ? publishedPosts : DEFAULT_POSTS);
    } catch {
      // Defaults remain active for public view
    }
  }, []);

  useEffect(() => {
    void loadPublicContent();
  }, [loadPublicContent]);

  const syncVerifiedUser = useCallback(async (nextUser: User) => {
    if (!nextUser.emailVerified) return;
    if (syncedUidRef.current === nextUser.uid) return;
    syncedUidRef.current = nextUser.uid;

    const providerId = nextUser.providerData[0]?.providerId || 'password';
    const authProvider: AuthProviderType = providerId.includes('google') ? 'google' : 'password';

    try {
      await syncUserAccountRecord({
        uid: nextUser.uid,
        email: nextUser.email || '',
        displayName: nextUser.displayName || nextUser.email?.split('@')[0] || 'KLORIX Member',
        authProvider,
        photoUrl: nextUser.photoURL || '',
      });
    } catch {
      // Non-blocking login telemetry sync
    }
  }, []);

  const evaluateAdminStatus = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setIsAdmin(false);
      return;
    }
    let adminFlag = Boolean(
      nextUser.emailVerified && isBootstrappedAdminEmail(nextUser.email),
    );
    if (!adminFlag && nextUser.emailVerified) {
      try {
        adminFlag = await checkAdminDocExists(nextUser.uid);
      } catch {
        adminFlag = false;
      }
    }
    setIsAdmin(adminFlag);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        syncedUidRef.current = null;
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      await evaluateAdminStatus(nextUser);
      await syncVerifiedUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [evaluateAdminStatus, syncVerifiedUser]);

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    setUser(refreshed);
    await evaluateAdminStatus(refreshed);
    await syncVerifiedUser(refreshed);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('home');
  };

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleHeroNavigate = (href: string) => {
    if (href.startsWith('#')) {
      scrollToSection(href.slice(1));
    } else if (href.startsWith('http://') || href.startsWith('https://')) {
      window.location.href = href;
    }
  };

  const handleOpenMemberPortal = () => {
    if (user) {
      setActiveView('member-studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setPostAuthTarget('member-studio');
    setAuthModalOpen(true);
  };

  const handleOpenAuthForContact = () => {
    setPostAuthTarget(null);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (signedInUser: User, isNewRegistration: boolean) => {
    setUser(signedInUser);
    void evaluateAdminStatus(signedInUser);
    void syncVerifiedUser(signedInUser);
    if (postAuthTarget === 'member-studio' || isNewRegistration) {
      setActiveView('member-studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPostAuthTarget(null);
  };

  const handleSelectServiceForContact = (serviceTitle: string) => {
    setPreselectedService(serviceTitle);
    scrollToSection('contact');
  };

  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col">
      <Navbar
        brandName={siteConfig.brandName}
        user={user}
        isAdmin={isAdmin}
        activeView={activeView}
        onNavigateView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onScrollToSection={scrollToSection}
        onOpenAuth={() => {
          setPostAuthTarget('member-studio');
          setAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      {activeView === 'admin' && authReady && user && isAdmin ? (
        <AdminPanel
          initialTab={adminInitialTab}
          siteConfig={siteConfig}
          onBackHome={() => setActiveView('home')}
          onDataMutated={() => void loadPublicContent()}
        />
      ) : activeView === 'member-studio' && authReady && user ? (
        <MemberStudio
          user={user}
          isAdmin={isAdmin}
          autoApproveMembers={siteConfig.autoApproveMembers}
          onBackHome={() => setActiveView('home')}
          onProfileChanged={() => void loadPublicContent()}
          onEmailVerifiedRefresh={handleRefreshVerification}
        />
      ) : (
        <main className="flex-1">
          <HeroSlider
            slides={heroSlides}
            autoPlay={siteConfig.heroAutoPlay}
            isAdmin={isAdmin}
            onOpenAdminSlides={() => {
              setAdminInitialTab('slides');
              setActiveView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMemberPortal={handleOpenMemberPortal}
            onNavigateHref={handleHeroNavigate}
          />

          <PhilosophyAndCapabilities
            mission={siteConfig.mission}
            tagline={siteConfig.tagline}
            services={services}
            onSelectServiceForContact={handleSelectServiceForContact}
          />

          <TeamDirectorySection
            members={teamMembers}
            isSignedIn={Boolean(user)}
            onOpenMemberStudio={handleOpenMemberPortal}
          />

          <InsightsAndContactSection
            posts={posts}
            services={services}
            siteConfig={siteConfig}
            user={user}
            preselectedService={preselectedService}
            onOpenAuth={handleOpenAuthForContact}
          />
        </main>
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPostAuthTarget(null);
        }}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
