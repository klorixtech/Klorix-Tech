import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { AppView, PublicMember, SiteConfig, UserWallet } from '../types';
import { ASSETS } from '../data/defaults';

interface NavbarProps {
  user: User | null;
  isAdmin: boolean;
  memberProfile: PublicMember | null;
  wallet: UserWallet | null;
  siteConfig: SiteConfig;
  activeView: AppView;
  onNavigate: (view: AppView, hash?: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
}

export function Navbar({
  user,
  isAdmin,
  memberProfile,
  wallet,
  siteConfig,
  activeView,
  onNavigate,
  onOpenAuth,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navLinks: Array<{ label: string; view: AppView; hash?: string }> = [
    { label: 'Home', view: 'home', hash: '#top' },
    ...(user ? [{ label: 'Dashboard', view: 'dashboard' as AppView }] : []),
    { label: 'Services & Tools', view: 'home', hash: '#capabilities' },
    { label: 'Team', view: 'home', hash: '#team' },
    { label: 'Certificates', view: 'home', hash: '#certificates' },
  ];

  const handleLinkClick = (view: AppView, hash?: string) => {
    setMobileOpen(false);
    setAccountOpen(false);
    onNavigate(view, hash);
  };

  const displayName =
    memberProfile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const logoSrc = siteConfig.logoUrl || ASSETS.brandLogo;
  const walletBalance = wallet?.balance ?? 0;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#040a16]/90 backdrop-blur-xl">
      <div className="klorix-shell flex h-[74px] items-center justify-between gap-4">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => handleLinkClick('home', '#top')}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          aria-label={`${siteConfig.brandName} Home`}
        >
          <img
            src={logoSrc}
            alt={siteConfig.brandName}
            className="h-8 w-auto max-w-[160px] object-contain sm:h-9"
          />
        </button>

        {/* Zone 2: Clean Center Navigation (max 5 items) */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {navLinks.map((item) => {
            const isActive =
              (item.view === 'dashboard' && activeView === 'dashboard') ||
              (item.label === 'Home' && activeView === 'home');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.view, item.hash)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-400/12 text-cyan-300'
                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Right Actions */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleLinkClick('dashboard')}
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20 sm:inline-flex"
                title="Open Wallet & Dashboard"
              >
                <Wallet className="h-3.5 w-3.5 text-cyan-300" />
                <span className="font-mono tabular-nums">৳{walletBalance.toLocaleString()}</span>
              </button>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:border-cyan-400/40 hover:bg-white/[0.08]"
                >
                  {memberProfile?.avatarUrl || user.photoURL ? (
                    <img
                      src={memberProfile?.avatarUrl || user.photoURL || ''}
                      alt={displayName}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400/20 text-xs font-bold text-cyan-300">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate">{displayName.split(' ')[0]}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-white/15 bg-[#081326] p-1.5 shadow-2xl">
                    <div className="border-b border-white/10 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                      <p className="truncate text-xs text-slate-400">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => handleLinkClick('dashboard')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition-colors hover:bg-white/[0.06] hover:text-cyan-300"
                      >
                        <LayoutDashboard className="h-4 w-4 text-cyan-400" />
                        Client Dashboard
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLinkClick('member-studio')}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition-colors hover:bg-white/[0.06] hover:text-cyan-300"
                      >
                        <UserCheck className="h-4 w-4 text-cyan-400" />
                        Portfolio Studio
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleLinkClick('admin')}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-orange-300 transition-colors hover:bg-orange-500/10"
                        >
                          <Shield className="h-4 w-4 text-orange-400" />
                          Admin Control Panel
                        </button>
                      )}
                    </div>

                    <div className="border-t border-white/10 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          onSignOut();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-300 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              className="chamfer-btn inline-flex items-center whitespace-nowrap bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
            >
              Sign In
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#050d1d] lg:hidden">
          <div className="klorix-shell flex flex-col gap-1 py-4">
            {navLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item.view, item.hash)}
                className="rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/[0.06] hover:text-cyan-300"
              >
                {item.label}
              </button>
            ))}
            {user && (
              <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => handleLinkClick('dashboard')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-200"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Balance: ৳{walletBalance.toLocaleString()}
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('member-studio')}
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200"
                >
                  Portfolio Studio
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleLinkClick('admin')}
                    className="rounded-lg border border-orange-400/35 bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-300"
                  >
                    Admin Panel
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
