import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ExternalLink, Github, Linkedin, UserPlus, X } from 'lucide-react';
import type { CoverAccent, PublicMember } from '../types';

interface TeamDirectorySectionProps {
  members: PublicMember[];
  isSignedIn: boolean;
  onOpenMemberStudio: () => void;
}

const ACCENT_RING: Record<CoverAccent, string> = {
  cyan: 'from-[#00D2FF] via-[#00F2FE] to-[#0077FF]',
  orange: 'from-[#FF5500] via-[#FF884D] to-[#00D2FF]',
  blue: 'from-[#3B82F6] via-[#00D2FF] to-[#1D4ED8]',
};

const ACCENT_TEXT: Record<CoverAccent, string> = {
  cyan: 'text-[#00F2FE]',
  orange: 'text-[#FF7A33]',
  blue: 'text-[#60A5FA]',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const TeamDirectorySection: React.FC<TeamDirectorySectionProps> = ({
  members,
  isSignedIn,
  onOpenMemberStudio,
}) => {
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [activeMember, setActiveMember] = useState<PublicMember | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const departments = useMemo(() => {
    const unique = Array.from(new Set(members.map((m) => m.department).filter(Boolean)));
    return ['All', ...unique.slice(0, 6)];
  }, [members]);

  const filtered = useMemo(() => {
    if (selectedDept === 'All') return members;
    return members.filter((m) => m.department === selectedDept);
  }, [members, selectedDept]);

  return (
    <section id="team" className="bg-[#0B101A] py-16 sm:py-20 lg:py-24 border-b border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10"
        >
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono text-xs text-[#00D2FF]">KLORIX Team Roster</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight headline-balance">
              Specialists leading marketing, design, software, and AI
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenMemberStudio}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#00D2FF]/40 hover:border-[#00F2FE] bg-[#0D131F] hover:bg-[#00D2FF]/10 text-[#00F2FE] text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{isSignedIn ? 'Customize My Profile' : 'Join as a Member'}</span>
          </button>
        </motion.div>

        {/* Functional Department Filter Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-8 sm:mb-10"
          role="tablist"
          aria-label="Filter team by department"
        >
          {departments.map((dept) => {
            const active = selectedDept === dept;
            return (
              <button
                key={dept}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDept(dept)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#00D2FF] text-[#080B11] font-semibold'
                    : 'bg-[#0D131F] text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-10 text-center space-y-2">
            <p className="text-sm text-slate-300">No approved member profiles displayed yet.</p>
            <p className="text-xs text-slate-500">
              Members who register and publish their portfolios appear here automatically once approved.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map((member, idx) => {
              const hasAvatar = Boolean(member.avatarUrl) && !failedAvatars[member.id];
              const ringClass = ACCENT_RING[member.coverAccent] || ACCENT_RING.cyan;
              const roleColor = ACCENT_TEXT[member.coverAccent] || ACCENT_TEXT.cyan;

              return (
                <motion.article
                  key={member.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(idx * 0.03, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onClick={() => setActiveMember(member)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveMember(member);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  className="rounded-xl bg-[#0D131F] border border-slate-800/90 hover:border-[#00D2FF]/50 transition-all duration-200 hover:-translate-y-0.5 p-5 sm:p-6 flex flex-col justify-between gap-5 text-left cursor-pointer group"
                >
                  <div>
                    <div className="flex items-center gap-3.5 sm:gap-4 mb-4">
                      <div className={`w-14 h-14 sm:w-16 sm:h-16 hex-clip bg-gradient-to-br ${ringClass} p-[1.5px] shrink-0`}>
                        <div className="w-full h-full hex-clip bg-[#080B11] flex items-center justify-center overflow-hidden">
                          {hasAvatar ? (
                            <img
                              src={member.avatarUrl}
                              alt={member.displayName}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedAvatars((prev) => ({ ...prev, [member.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-display font-bold text-sm sm:text-base text-slate-200">
                              {getInitials(member.displayName)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-display font-semibold text-base text-white group-hover:text-[#00F2FE] transition-colors truncate">
                          {member.displayName}
                        </h3>
                        <p className={`text-xs font-medium truncate ${roleColor}`}>
                          {member.roleTitle}
                        </p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          {member.department}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                      {member.bio || 'Active contributor on the KLORIX digital innovation platform.'}
                    </p>
                  </div>

                  {member.skills.length > 0 && (
                    <div className="pt-3.5 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 truncate">
                      {member.skills.slice(0, 3).join(' · ')}
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      {/* Member Profile Detail Modal */}
      {activeMember && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeMember.displayName}
          onClick={() => setActiveMember(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-[#0D131F] border border-[#00D2FF]/30 p-6 sm:p-7 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-18 h-18 sm:w-20 sm:h-20 hex-clip bg-gradient-to-br ${
                    ACCENT_RING[activeMember.coverAccent] || ACCENT_RING.cyan
                  } p-[2px] shrink-0`}
                >
                  <div className="w-full h-full hex-clip bg-[#080B11] flex items-center justify-center overflow-hidden">
                    {activeMember.avatarUrl && !failedAvatars[activeMember.id] ? (
                      <img
                        src={activeMember.avatarUrl}
                        alt={activeMember.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display font-bold text-xl text-white">
                        {getInitials(activeMember.displayName)}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-bold text-xl text-white">
                    {activeMember.displayName}
                  </h3>
                  <p className="text-sm font-medium text-[#00F2FE]">{activeMember.roleTitle}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{activeMember.department}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveMember(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close member details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {activeMember.bio || 'Contributor at KLORIX.'}
            </p>

            {activeMember.skills.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-mono text-xs text-slate-400">Core Specializations</p>
                <p className="text-sm text-slate-200">{activeMember.skills.join(' · ')}</p>
              </div>
            )}

            {(activeMember.portfolioUrl || activeMember.githubUrl || activeMember.linkedinUrl) && (
              <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-4">
                {activeMember.portfolioUrl && (
                  <a
                    href={activeMember.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-[#00D2FF] hover:text-[#00F2FE]"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Portfolio</span>
                  </a>
                )}
                {activeMember.githubUrl && (
                  <a
                    href={activeMember.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
                  >
                    <Github className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>
                )}
                {activeMember.linkedinUrl && (
                  <a
                    href={activeMember.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
                  >
                    <Linkedin className="w-4 h-4" />
                    <span>LinkedIn</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
