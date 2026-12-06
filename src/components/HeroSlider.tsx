import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import type { HeroSlide, PublicMember, SiteConfig } from '../types';
import { ASSETS } from '../data/defaults';

interface HeroSliderProps {
  slides: HeroSlide[];
  members: PublicMember[];
  siteConfig: SiteConfig;
  autoPlay: boolean;
  isAdmin: boolean;
  isLoggedIn: boolean;
  onNavigateCta: (href: string) => void;
  onOpenDashboardOrAuth: () => void;
  onOpenMemberPortfolio: (member: PublicMember) => void;
  onOpenAdminSlides: () => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function renderGradientHeadline(headline: string) {
  const words = headline.trim().split(/\s+/);
  if (words.length <= 2) {
    return <span className="text-white">{headline}</span>;
  }
  const splitIdx = Math.max(1, words.length - 2);
  const leading = words.slice(0, splitIdx).join(' ');
  const accent = words.slice(splitIdx).join(' ');
  return (
    <>
      <span className="text-white">{leading} </span>
      <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-orange-400 bg-clip-text text-transparent">
        {accent}
      </span>
    </>
  );
}

interface PyramidSlot {
  memberIndex: number;
  positionClass: string;
  sizeClass: string;
  zClass: string;
  ringClass: string;
  isLead?: boolean;
}

// 5-member V-Pyramid formation:
// #1 Center-Front (Admin Spotlight) | #2 Left-Back | #3 Right-Back | #4 Far-Left | #5 Far-Right
const PYRAMID_SLOTS: PyramidSlot[] = [
  {
    memberIndex: 3, // #4 Shahnaj Parvin (far left)
    positionClass: 'left-[2%] sm:left-[3%] bottom-6',
    sizeClass: 'w-[104px] h-[142px] sm:w-[138px] sm:h-[190px] xl:w-[158px] xl:h-[218px]',
    zClass: 'z-10',
    ringClass: 'border-white/15 hover:border-cyan-400/60',
  },
  {
    memberIndex: 4, // #5 Ammar Ibn Easir (far right)
    positionClass: 'right-[2%] sm:right-[3%] bottom-6',
    sizeClass: 'w-[104px] h-[142px] sm:w-[138px] sm:h-[190px] xl:w-[158px] xl:h-[218px]',
    zClass: 'z-10',
    ringClass: 'border-white/15 hover:border-cyan-400/60',
  },
  {
    memberIndex: 1, // #2 MD. Rakib Hasan Onto (inner left)
    positionClass: 'left-[14%] sm:left-[16%] bottom-10',
    sizeClass: 'w-[126px] h-[176px] sm:w-[168px] sm:h-[236px] xl:w-[196px] xl:h-[272px]',
    zClass: 'z-20',
    ringClass: 'border-orange-400/35 hover:border-orange-400',
  },
  {
    memberIndex: 2, // #3 Nowrin Akter (inner right)
    positionClass: 'right-[14%] sm:right-[16%] bottom-10',
    sizeClass: 'w-[126px] h-[176px] sm:w-[168px] sm:h-[236px] xl:w-[196px] xl:h-[272px]',
    zClass: 'z-20',
    ringClass: 'border-orange-400/35 hover:border-orange-400',
  },
  {
    memberIndex: 0, // #1 Tahasin Ahammed (pinned center front)
    positionClass: 'left-1/2 -translate-x-1/2 bottom-0',
    sizeClass: 'w-[156px] h-[222px] sm:w-[214px] sm:h-[304px] xl:w-[252px] xl:h-[354px]',
    zClass: 'z-30',
    ringClass: 'border-cyan-400/75 shadow-[0_24px_65px_rgba(0,229,255,0.22)]',
    isLead: true,
  },
];

const ACCENT_BG: Record<string, string> = {
  cyan: 'from-[#07263f] via-[#06182c] to-[#040c1a]',
  orange: 'from-[#2f1a0c] via-[#131526] to-[#040c1a]',
  blue: 'from-[#0b2049] via-[#07152e] to-[#040c1a]',
};

export function HeroSlider({
  slides,
  members,
  siteConfig,
  autoPlay,
  isAdmin,
  isLoggedIn,
  onNavigateCta,
  onOpenDashboardOrAuth,
  onOpenMemberPortfolio,
  onOpenAdminSlides,
}: HeroSliderProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(!autoPlay);

  const safeSlides = slides.length > 0 ? slides : [];
  const currentIndex = safeSlides.length > 0 ? index % safeSlides.length : 0;
  const current = safeSlides[currentIndex];
  const topFive = members.slice(0, 5);

  useEffect(() => {
    setPaused(!autoPlay);
  }, [autoPlay]);

  useEffect(() => {
    if (paused || safeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % safeSlides.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [paused, safeSlides.length]);

  if (!current) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % safeSlides.length);

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden border-b border-white/[0.08] bg-[#040a16]"
    >
      {/* Dynamic Admin Cover Photo Subtle Backdrop */}
      {siteConfig.coverImageUrl && (
        <div className="pointer-events-none absolute inset-0">
          <img
            src={siteConfig.coverImageUrl}
            alt=""
            className="h-full w-full object-cover opacity-[0.14]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040a16] via-[#040a16]/90 to-[#040a16]/75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040a16] via-transparent to-[#040a16]/70" />
        </div>
      )}

      {/* Atmospheric Grid & Glow */}
      <div className="klorix-grid-bg pointer-events-none absolute inset-0 opacity-75" />
      <div className="pointer-events-none absolute -left-36 top-12 h-[420px] w-[420px] rounded-full bg-cyan-500/[0.08] blur-[130px]" />
      <div className="pointer-events-none absolute -right-24 bottom-8 h-[420px] w-[420px] rounded-full bg-orange-500/[0.08] blur-[130px]" />

      <div className="klorix-shell relative z-10 flex min-h-[calc(100svh-74px)] flex-col justify-center py-10 lg:py-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left Copy Column */}
            <div className="space-y-6 lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
                {current.kicker}
              </p>

              <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl xl:text-[62px]">
                {renderGradientHeadline(current.headline)}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {current.description}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateCta(current.ctaHref)}
                  className="chamfer-btn inline-flex items-center gap-2.5 bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
                >
                  {current.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenDashboardOrAuth}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-medium text-white transition-colors hover:border-cyan-400/45 hover:bg-white/[0.08]"
                >
                  {isLoggedIn ? 'Open Client Dashboard' : 'Client Login / Recharge'}
                </button>
              </div>

              {/* Clean Accent Divider */}
              <div className="hidden items-center gap-2.5 pt-3 sm:flex">
                <span className="h-2 w-2 rounded-full border border-cyan-400" />
                <span className="h-px w-16 bg-gradient-to-r from-cyan-400/70 to-orange-400/70" />
                <span className="h-2 w-2 rotate-45 bg-orange-400" />
                <span className="h-px flex-1 max-w-[200px] bg-gradient-to-r from-white/15 to-transparent" />
              </div>
            </div>

            {/* Right Visual Stage */}
            <div className="relative lg:col-span-6">
              {current.layoutStyle === 'team-pyramid' && topFive.length > 0 ? (
                <div className="relative mx-auto w-full max-w-[680px]">
                  <div className="relative h-[300px] sm:h-[395px] xl:h-[445px]">
                    {/* Ambient Glow Floor */}
                    <div className="pointer-events-none absolute inset-x-8 bottom-0 h-24 rounded-full bg-cyan-400/12 blur-3xl" />

                    {PYRAMID_SLOTS.map((slot) => {
                      const member = topFive[slot.memberIndex];
                      if (!member) return null;
                      const grad = ACCENT_BG[member.coverAccent] || ACCENT_BG.cyan;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => onOpenMemberPortfolio(member)}
                          className={`group absolute ${slot.positionClass} ${slot.sizeClass} ${slot.zClass} overflow-hidden rounded-2xl border ${slot.ringClass} bg-gradient-to-b ${grad} text-left transition-all duration-300 hover:-translate-y-2 hover:z-40 focus:outline-none`}
                          title={`Open ${member.displayName}'s Portfolio`}
                        >
                          {member.avatarUrl ? (
                            <img
                              src={member.avatarUrl}
                              alt={member.displayName}
                              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center pb-10">
                              <span
                                className={`font-display font-bold tracking-tight ${
                                  slot.isLead
                                    ? 'text-5xl text-cyan-300 sm:text-6xl'
                                    : 'text-3xl text-slate-200/80 sm:text-4xl'
                                }`}
                              >
                                {getInitials(member.displayName)}
                              </span>
                            </div>
                          )}

                          {/* Bottom Gradient Caption */}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#030916] via-[#030916]/85 to-transparent px-3 pb-3 pt-10">
                            {slot.isLead && (
                              <span className="mb-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                                <UserCheck className="h-3 w-3" />
                                Founder & Admin
                              </span>
                            )}
                            <p
                              className={`truncate font-display font-semibold text-white ${
                                slot.isLead ? 'text-sm sm:text-base' : 'text-[11px] sm:text-xs'
                              }`}
                            >
                              {member.displayName}
                            </p>
                            <p className="truncate text-[10px] text-slate-300 sm:text-[11px]">
                              {member.roleTitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-4 text-center font-mono text-[11px] tracking-wider text-slate-400">
                    Click any specialist above to explore their live portfolio on {siteConfig.domain}
                  </p>
                </div>
              ) : current.layoutStyle === 'hex-split' ? (
                <div className="relative mx-auto flex min-h-[340px] max-w-[560px] items-center justify-center sm:min-h-[430px]">
                  <div className="relative h-[300px] w-[300px] sm:h-[400px] sm:w-[400px]">
                    <svg
                      viewBox="0 0 400 400"
                      className="pointer-events-none absolute -inset-4 h-[calc(100%+32px)] w-[calc(100%+32px)]"
                      aria-hidden="true"
                    >
                      <polygon
                        points="100,14 300,14 388,200 300,386 100,386 12,200"
                        fill="none"
                        stroke="#00E5FF"
                        strokeOpacity="0.45"
                        strokeWidth="1.2"
                      />
                      <circle cx="300" cy="14" r="3.5" fill="#FF6B1A" />
                      <circle cx="12" cy="200" r="3" fill="#00E5FF" />
                    </svg>

                    <div className="hex-frame h-full w-full bg-[#091830] p-[2px]">
                      <div className="hex-frame relative h-full w-full overflow-hidden bg-[#061124]">
                        <img
                          src={current.primaryImageUrl || ASSETS.heroCommandCenter}
                          alt={current.headline}
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#040a16]/65 via-transparent to-cyan-400/10" />
                      </div>
                    </div>

                    {current.secondaryImageUrl && (
                      <div className="absolute -bottom-5 -left-6 h-[132px] w-[132px] sm:-left-10 sm:h-[178px] sm:w-[178px]">
                        <div className="hex-frame h-full w-full bg-gradient-to-br from-cyan-400/75 via-sky-500/40 to-orange-400/75 p-[1.5px] shadow-2xl">
                          <div className="hex-frame h-full w-full overflow-hidden bg-[#061124]">
                            <img
                              src={current.secondaryImageUrl}
                              alt={`${current.headline} detail`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#081529] shadow-2xl">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={current.primaryImageUrl || ASSETS.heroCommandCenter}
                      alt={current.headline}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a16]/75 via-transparent to-transparent" />
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide Controls Footer */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {String(currentIndex + 1).padStart(2, '0')} / {String(safeSlides.length).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-2">
              {safeSlides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Show slide ${idx + 1}: ${s.headline}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentIndex
                      ? 'w-9 bg-cyan-400'
                      : 'w-2.5 bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminSlides}
                className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-orange-400/35 bg-orange-500/10 px-3 py-2 text-xs font-medium text-orange-300 transition-colors hover:bg-orange-500/20"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Manage Slides
              </button>
            )}
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
              aria-label={paused ? 'Resume autoplay' : 'Pause autoplay'}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={goPrev}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
