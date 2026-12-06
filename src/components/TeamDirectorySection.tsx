import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { PublicMember } from '../types';

interface TeamDirectorySectionProps {
  members: PublicMember[];
  onOpenMemberPortfolio: (member: PublicMember) => void;
  onOpenMemberStudio: () => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

const ACCENT_SURFACE: Record<string, string> = {
  cyan: 'from-[#082b47] via-[#07182d] to-[#050d1d]',
  orange: 'from-[#331a0c] via-[#171629] to-[#050d1d]',
  blue: 'from-[#0d2454] via-[#081633] to-[#050d1d]',
};

export function TeamDirectorySection({
  members,
  onOpenMemberPortfolio,
  onOpenMemberStudio,
}: TeamDirectorySectionProps) {
  const [selectedDept, setSelectedDept] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // #1 Lead Admin member featured prominently at top
  const leadAdminMember = useMemo(() => {
    if (members.length === 0) return null;
    return members.find((m) => m.isAdminMember) || members[0];
  }, [members]);

  const restMembers = useMemo(() => {
    if (!leadAdminMember) return members;
    return members.filter((m) => m.id !== leadAdminMember.id);
  }, [members, leadAdminMember]);

  const departments = useMemo(() => {
    const set = new Set<string>(['All']);
    members.forEach((m) => {
      if (m.department) set.add(m.department);
    });
    return Array.from(set);
  }, [members]);

  const filteredRest = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return restMembers.filter((m) => {
      const deptMatch = selectedDept === 'All' || m.department === selectedDept;
      const queryMatch =
        !q ||
        m.displayName.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q));
      return deptMatch && queryMatch;
    });
  }, [restMembers, selectedDept, searchTerm]);

  return (
    <section id="team" className="w-full border-b border-white/[0.08] bg-[#060f20] py-20 lg:py-24">
      <div className="klorix-shell space-y-10">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
              KLORIX Core Roster &amp; Dynamic Portfolios
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Meet Our Leadership &amp; Specialist Team
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Click any team specialist to inspect their full live portfolio, verified credentials,
              projects, and direct contact details.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenMemberStudio}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20 lg:self-end"
          >
            <UserCheck className="h-4 w-4" />
            Customize My Team Portfolio
          </button>
        </div>

        {/* #1 Featured Lead Admin Spotlight Card */}
        {leadAdminMember && (
          <article className="overflow-hidden rounded-2xl border border-cyan-400/40 bg-gradient-to-r from-[#091c38] via-[#07152c] to-[#081224] shadow-[0_24px_70px_rgba(0,0,0,0.35)]">
            <div className="grid items-stretch lg:grid-cols-12">
              {/* Left Portrait Column */}
              <button
                type="button"
                onClick={() => onOpenMemberPortfolio(leadAdminMember)}
                className="group relative min-h-[280px] w-full overflow-hidden bg-gradient-to-br from-[#082c4a] via-[#07182d] to-[#040c1a] text-left lg:col-span-4"
              >
                {leadAdminMember.avatarUrl ? (
                  <img
                    src={leadAdminMember.avatarUrl}
                    alt={leadAdminMember.displayName}
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center p-8">
                    <span className="font-display text-7xl font-bold tracking-tight text-cyan-300">
                      {getInitials(leadAdminMember.displayName)}
                    </span>
                    <span className="mt-3 font-mono text-xs uppercase tracking-[0.2em] text-slate-400">
                      Lead Admin Portrait
                    </span>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040a16]/75 via-transparent to-transparent" />
              </button>

              {/* Right Content Column */}
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8 lg:p-10">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                      <ShieldCheck className="h-4 w-4 text-cyan-400" />
                      01 · Founder &amp; Lead Administrator Spotlight
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      /portfolio/{leadAdminMember.portfolioSlug}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
                    {leadAdminMember.displayName}
                  </h3>
                  <p className="mt-1 text-base font-medium text-cyan-300">
                    {leadAdminMember.roleTitle}
                  </p>

                  <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
                    {leadAdminMember.bio}
                  </p>

                  {/* Skills List */}
                  {leadAdminMember.skills.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {leadAdminMember.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-cyan-400/20 bg-cyan-400/[0.07] px-2.5 py-1 text-xs font-medium text-cyan-100"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Direct Contact Row */}
                  <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 text-xs text-slate-300 sm:grid-cols-3">
                    {leadAdminMember.publicPhone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 shrink-0 text-cyan-400" />
                        <span className="truncate font-mono">{leadAdminMember.publicPhone}</span>
                      </div>
                    )}
                    {leadAdminMember.publicEmail && (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 shrink-0 text-cyan-400" />
                        <span className="truncate">{leadAdminMember.publicEmail}</span>
                      </div>
                    )}
                    {leadAdminMember.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-orange-400" />
                        <span className="truncate">{leadAdminMember.location}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenMemberPortfolio(leadAdminMember)}
                    className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300"
                  >
                    Open Full Portfolio
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        )}

        {/* Filter & Search Bar for Remaining Team */}
        <div className="flex flex-col justify-between gap-4 border-t border-white/[0.08] pt-8 md:flex-row md:items-center">
          <div className="flex flex-wrap gap-2">
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDept(dept)}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedDept === dept
                    ? 'border-cyan-400/55 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/12 bg-white/[0.03] text-slate-300 hover:text-white'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, role, or skill..."
              className="w-full rounded-xl border border-white/15 bg-[#040a16] py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Strict 3-Per-Row Specialist Grid (lg:grid-cols-3) */}
        {filteredRest.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#081326] p-8 text-center text-sm text-slate-400">
            No matching specialists found. Try clearing your filter or search query.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredRest.map((member) => {
              const grad = ACCENT_SURFACE[member.coverAccent] || ACCENT_SURFACE.cyan;
              return (
                <article
                  key={member.id}
                  onClick={() => onOpenMemberPortfolio(member)}
                  className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#081326] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/45"
                >
                  <div>
                    {/* Portrait Header */}
                    <div
                      className={`relative h-56 w-full overflow-hidden bg-gradient-to-br ${grad}`}
                    >
                      {member.avatarUrl ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.displayName}
                          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="font-display text-5xl font-bold text-cyan-300/85">
                            {getInitials(member.displayName)}
                          </span>
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081326] via-transparent to-transparent" />
                      <span className="absolute left-4 top-4 rounded-md bg-[#040a16]/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur-sm">
                        {member.department}
                      </span>
                    </div>

                    {/* Member Body */}
                    <div className="p-6">
                      <h3 className="font-display text-xl font-bold text-white transition-colors group-hover:text-cyan-300">
                        {member.displayName}
                      </h3>
                      <p className="mt-1 text-xs font-semibold text-orange-300">
                        {member.roleTitle}
                      </p>
                      <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-300">
                        {member.bio}
                      </p>

                      {/* Key Skills */}
                      {member.skills.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {member.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Public Phone & Email */}
                      <div className="mt-5 space-y-1.5 border-t border-white/[0.08] pt-4 text-xs text-slate-300">
                        {member.publicPhone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                            <span className="truncate font-mono">{member.publicPhone}</span>
                          </div>
                        )}
                        {member.publicEmail && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                            <span className="truncate">{member.publicEmail}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#060f20]/70 px-6 py-3.5">
                    <span className="truncate font-mono text-[11px] text-slate-400">
                      /portfolio/{member.portfolioSlug}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-cyan-300 group-hover:text-cyan-200">
                      View Portfolio
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
