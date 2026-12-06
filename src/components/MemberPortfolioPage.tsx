import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  Check,
  Copy,
  Droplets,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Moon,
  Pencil,
  Phone,
  Sun,
} from 'lucide-react';
import type { PublicMember, SiteConfig } from '../types';

interface MemberPortfolioPageProps {
  member: PublicMember;
  siteConfig: SiteConfig;
  canEdit: boolean;
  onBack: () => void;
  onEditOwnPortfolio: () => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function MemberPortfolioPage({
  member,
  siteConfig,
  canEdit,
  onBack,
  onEditOwnPortfolio,
}: MemberPortfolioPageProps) {
  const [lightMode, setLightMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [roleIdx, setRoleIdx] = useState(0);

  const rotatingRoles = useMemo(() => {
    const parts = [member.roleTitle, member.department, ...member.skills.slice(0, 3)].filter(Boolean);
    return Array.from(new Set(parts));
  }, [member]);

  useEffect(() => {
    if (rotatingRoles.length <= 1) return;
    const timer = window.setInterval(() => {
      setRoleIdx((prev) => (prev + 1) % rotatingRoles.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [rotatingRoles.length]);

  const projectCategories = useMemo(() => {
    const cats = new Set<string>(['All']);
    member.portfolioProjects.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [member.portfolioProjects]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return member.portfolioProjects;
    return member.portfolioProjects.filter((p) => p.category === activeCategory);
  }, [member.portfolioProjects, activeCategory]);

  const shareUrl = `https://${siteConfig.domain}/portfolio/${member.portfolioSlug}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const socialProfiles = [
    { label: 'GitHub', url: member.githubUrl },
    { label: 'LinkedIn', url: member.linkedinUrl },
    { label: 'Behance', url: member.behanceUrl },
    { label: 'Fiverr', url: member.fiverrUrl },
    { label: 'Upwork', url: member.upworkUrl },
    { label: 'Facebook', url: member.facebookUrl },
    { label: 'Instagram', url: member.instagramUrl },
    { label: 'Website', url: member.portfolioUrl },
  ].filter((item) => Boolean(item.url));

  const marqueeItems =
    member.skills.length > 0
      ? [...member.skills, ...member.skills, ...member.skills]
      : [member.department, member.roleTitle, siteConfig.brandName];

  const surfacePage = lightMode
    ? 'bg-slate-50 text-slate-900'
    : 'bg-[#040a16] text-slate-100';
  const surfaceCard = lightMode
    ? 'border-slate-200 bg-white shadow-sm'
    : 'border-white/[0.09] bg-[#081326]';
  const surfaceSubtle = lightMode
    ? 'border-slate-200 bg-slate-100/80'
    : 'border-white/[0.08] bg-[#050e1f]';
  const textMuted = lightMode ? 'text-slate-600' : 'text-slate-300';
  const textAccent = lightMode ? 'text-sky-700' : 'text-cyan-400';

  return (
    <div className={`min-h-screen w-full transition-colors duration-300 ${surfacePage}`}>
      {/* Sticky Portfolio Utility Bar */}
      <div
        className={`sticky top-[74px] z-30 border-b backdrop-blur-xl ${
          lightMode
            ? 'border-slate-200 bg-white/90'
            : 'border-white/[0.08] bg-[#040a16]/90'
        }`}
      >
        <div className="klorix-shell flex flex-wrap items-center justify-between gap-3 py-3">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
              lightMode ? 'text-slate-700 hover:text-sky-700' : 'text-slate-200 hover:text-cyan-300'
            }`}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {siteConfig.brandName} Team
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyUrl}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                lightMode
                  ? 'border-slate-300 bg-slate-100 text-slate-700 hover:border-sky-500'
                  : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-cyan-400/50'
              }`}
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="max-w-[200px] truncate sm:max-w-none">{shareUrl}</span>
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={onEditOwnPortfolio}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-300"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Portfolio
              </button>
            )}

            <button
              type="button"
              onClick={() => setLightMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                lightMode
                  ? 'border-slate-300 bg-slate-900 text-white'
                  : 'border-white/15 bg-white/[0.06] text-slate-200 hover:text-white'
              }`}
              aria-label="Toggle Light or Dark Portfolio Theme"
            >
              {lightMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              {lightMode ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>
      </div>

      {/* HERO SECTION: Portrait Photo on the LEFT + Identity & Quick Info on the RIGHT */}
      <section className="w-full py-12 lg:py-16">
        <div className="klorix-shell">
          <div className={`overflow-hidden rounded-3xl border p-6 sm:p-10 lg:p-12 ${surfaceCard}`}>
            <div className="grid items-center gap-10 lg:grid-cols-12">
              {/* LEFT SIDE: Portrait Photo */}
              <div className="lg:col-span-5">
                <div className="relative mx-auto max-w-[380px]">
                  <div
                    className={`aspect-[4/5] w-full overflow-hidden rounded-3xl border-2 ${
                      lightMode
                        ? 'border-sky-500/35 bg-gradient-to-br from-sky-100 via-slate-100 to-cyan-50'
                        : 'border-cyan-400/50 bg-gradient-to-br from-[#082c4b] via-[#07182d] to-[#040c1a]'
                    } shadow-2xl`}
                  >
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.displayName}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                        <span className={`font-display text-8xl font-bold ${textAccent}`}>
                          {getInitials(member.displayName)}
                        </span>
                        <span className={`mt-4 font-mono text-xs uppercase tracking-[0.2em] ${textMuted}`}>
                          {member.department}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE: Name, Rotating Role, Bio, Quick Contact Strip */}
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <p className={`font-mono text-xs font-semibold uppercase tracking-[0.22em] ${textAccent}`}>
                    {member.isAdminMember ? 'KLORIX Founder & Lead Admin' : `KLORIX · ${member.department}`}
                  </p>
                  <h1 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl xl:text-6xl">
                    {member.displayName}
                  </h1>
                  <p className={`mt-3 font-mono text-base font-semibold sm:text-lg ${textAccent}`}>
                    {rotatingRoles[roleIdx] || member.roleTitle}
                  </p>
                </div>

                <p className={`max-w-2xl text-base leading-relaxed ${textMuted}`}>{member.bio}</p>

                {/* Quick Contact & Info Strip */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {member.publicEmail && (
                    <a
                      href={`mailto:${member.publicEmail}`}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-xs transition-colors ${surfaceSubtle} hover:border-cyan-400/50`}
                    >
                      <Mail className={`h-4 w-4 shrink-0 ${textAccent}`} />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider opacity-65">Email</p>
                        <p className="truncate font-semibold">{member.publicEmail}</p>
                      </div>
                    </a>
                  )}
                  {member.publicPhone && (
                    <a
                      href={`tel:${member.publicPhone.replace(/\s+/g, '')}`}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-xs transition-colors ${surfaceSubtle} hover:border-cyan-400/50`}
                    >
                      <Phone className={`h-4 w-4 shrink-0 ${textAccent}`} />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider opacity-65">Phone / WhatsApp</p>
                        <p className="truncate font-mono font-semibold">{member.publicPhone}</p>
                      </div>
                    </a>
                  )}
                  {member.location && (
                    <div className={`flex items-center gap-3 rounded-xl border p-3.5 text-xs ${surfaceSubtle}`}>
                      <MapPin className={`h-4 w-4 shrink-0 ${textAccent}`} />
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider opacity-65">Location</p>
                        <p className="truncate font-semibold">{member.location}</p>
                      </div>
                    </div>
                  )}
                  {(member.birthDate || member.bloodGroup) && (
                    <div className={`flex items-center gap-3 rounded-xl border p-3.5 text-xs ${surfaceSubtle}`}>
                      {member.bloodGroup ? (
                        <Droplets className="h-4 w-4 shrink-0 text-rose-400" />
                      ) : (
                        <Calendar className={`h-4 w-4 shrink-0 ${textAccent}`} />
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider opacity-65">
                          {member.birthDate && member.bloodGroup
                            ? 'Born · Blood Group'
                            : member.bloodGroup
                              ? 'Blood Group'
                              : 'Born'}
                        </p>
                        <p className="truncate font-semibold">
                          {[member.birthDate, member.bloodGroup ? `Blood ${member.bloodGroup}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {member.publicEmail && (
                    <a
                      href={`mailto:${member.publicEmail}`}
                      className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300"
                    >
                      Hire / Contact Directly
                      <Mail className="h-4 w-4" />
                    </a>
                  )}
                  {member.githubUrl && (
                    <a
                      href={member.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-colors ${surfaceSubtle} hover:border-cyan-400/50`}
                    >
                      GitHub Profile
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          {member.portfolioStats.length > 0 && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {member.portfolioStats.map((st, idx) => (
                <div key={`${st.label}_${idx}`} className={`rounded-2xl border p-6 ${surfaceCard}`}>
                  <p className={`font-display text-3xl font-bold tabular-nums ${textAccent}`}>
                    {st.value}
                  </p>
                  <p className={`mt-1 text-xs font-semibold uppercase tracking-wider ${textMuted}`}>
                    {st.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Scrolling Tech & Skills Marquee */}
      <div
        className={`w-full overflow-hidden border-y py-4 ${
          lightMode ? 'border-slate-200 bg-white' : 'border-white/[0.08] bg-[#071225]'
        }`}
      >
        <div className="animate-klorix-marquee flex items-center gap-8">
          {marqueeItems.map((item, idx) => (
            <span
              key={`${item}_${idx}`}
              className={`inline-flex items-center gap-4 font-mono text-xs font-semibold uppercase tracking-[0.2em] ${textMuted}`}
            >
              <span>{item}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            </span>
          ))}
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="klorix-shell space-y-16 py-16">
        {/* About + Languages + Skills Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className={`space-y-5 rounded-2xl border p-7 lg:col-span-6 ${surfaceCard}`}>
            <p className={`font-mono text-xs font-semibold uppercase tracking-[0.2em] ${textAccent}`}>
              Profile &amp; Background
            </p>
            <h2 className="font-display text-2xl font-bold">About {member.displayName}</h2>
            <p className={`text-sm leading-relaxed ${textMuted}`}>{member.bio}</p>

            {member.languages.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider opacity-75">
                  Languages
                </p>
                <div className="flex flex-wrap gap-2">
                  {member.languages.map((lang) => (
                    <span
                      key={lang}
                      className={`rounded-lg border px-3 py-1 text-xs font-medium ${surfaceSubtle}`}
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`space-y-5 rounded-2xl border p-7 lg:col-span-6 ${surfaceCard}`}>
            <p className={`font-mono text-xs font-semibold uppercase tracking-[0.2em] ${textAccent}`}>
              Technical &amp; Creative Stack
            </p>
            <h2 className="font-display text-2xl font-bold">Core Competencies</h2>
            <div className="space-y-3.5">
              {member.skills.map((skill, idx) => {
                const pct = Math.max(78, 96 - idx * 3);
                return (
                  <div key={skill}>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                      <span>{skill}</span>
                      <span className={`font-mono tabular-nums ${textAccent}`}>{pct}%</span>
                    </div>
                    <div
                      className={`h-2 w-full overflow-hidden rounded-full ${
                        lightMode ? 'bg-slate-200' : 'bg-white/10'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Filterable Projects Showcase */}
        {member.portfolioProjects.length > 0 && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className={`font-mono text-xs font-semibold uppercase tracking-[0.2em] ${textAccent}`}>
                  Featured Work
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold">Projects &amp; Builds</h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {projectCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeCategory === cat
                        ? 'border-cyan-400 bg-cyan-400/15 text-cyan-400'
                        : `${surfaceSubtle} ${textMuted}`
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((proj, idx) => (
                <article
                  key={`${proj.title}_${idx}`}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition-all hover:border-cyan-400/50 ${surfaceCard}`}
                >
                  <div>
                    <span className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${textAccent}`}>
                      {proj.category}
                    </span>
                    <h3 className="mt-2 font-display text-xl font-bold">{proj.title}</h3>
                    <p className={`mt-2.5 text-xs leading-relaxed ${textMuted}`}>
                      {proj.description}
                    </p>
                  </div>
                  {proj.link && (
                    <a
                      href={proj.link}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-5 inline-flex items-center gap-1.5 text-xs font-semibold ${textAccent} hover:underline`}
                    >
                      Inspect Project
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Experience Timeline & Certifications */}
        <div className="grid gap-8 lg:grid-cols-12">
          {member.portfolioTimeline.length > 0 && (
            <section className={`space-y-5 rounded-2xl border p-7 lg:col-span-7 ${surfaceCard}`}>
              <div className="flex items-center gap-2">
                <Briefcase className={`h-5 w-5 ${textAccent}`} />
                <h2 className="font-display text-2xl font-bold">Experience &amp; Education</h2>
              </div>
              <div className="space-y-4">
                {member.portfolioTimeline.map((item, idx) => (
                  <div
                    key={`${item.title}_${idx}`}
                    className={`rounded-xl border p-4 ${surfaceSubtle}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold">{item.title}</h3>
                      <span className={`font-mono text-xs font-semibold ${textAccent}`}>
                        {item.year}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold opacity-80">{item.org}</p>
                    <p className={`mt-2 text-xs leading-relaxed ${textMuted}`}>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {member.portfolioCerts.length > 0 && (
            <section className={`space-y-5 rounded-2xl border p-7 lg:col-span-5 ${surfaceCard}`}>
              <div className="flex items-center gap-2">
                <Award className={`h-5 w-5 ${textAccent}`} />
                <h2 className="font-display text-2xl font-bold">Certifications</h2>
              </div>
              <div className="space-y-3">
                {member.portfolioCerts.map((cert, idx) => (
                  <div
                    key={`${cert.title}_${idx}`}
                    className={`rounded-xl border p-4 ${surfaceSubtle}`}
                  >
                    <p className="font-semibold">{cert.title}</p>
                    <p className={`mt-1 text-xs ${textMuted}`}>
                      {cert.issuer} · {cert.year}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Online Presence & Direct Contact Footer */}
        {socialProfiles.length > 0 && (
          <section className={`rounded-2xl border p-7 ${surfaceCard}`}>
            <div className="mb-5 flex items-center gap-2">
              <Globe className={`h-5 w-5 ${textAccent}`} />
              <h2 className="font-display text-2xl font-bold">Online Presence &amp; Platforms</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {socialProfiles.map((sp) => (
                <a
                  key={sp.label}
                  href={sp.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${surfaceSubtle} hover:border-cyan-400/50`}
                >
                  <span>{sp.label}</span>
                  <ExternalLink className={`h-4 w-4 ${textAccent}`} />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
