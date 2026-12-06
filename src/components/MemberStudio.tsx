import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CoverAccent,
  MemberPrivate,
  PortfolioCertItem,
  PortfolioProject,
  PortfolioStat,
  PortfolioTimelineItem,
  PublicMember,
  SiteConfig,
} from '../types';
import { makePortfolioSlug } from '../types';
import {
  registerMemberAccount,
  updateOwnMemberProfile,
  updateOwnPrivateInfo,
  uploadAssetImage,
} from '../lib/firestoreService';

interface MemberStudioProps {
  user: User;
  isAdmin: boolean;
  publicProfile: PublicMember | null;
  privateInfo: MemberPrivate | null;
  siteConfig: SiteConfig;
  onRefreshData: () => Promise<void>;
  onOpenOwnPortfolio: (member: PublicMember) => void;
  onBack: () => void;
}

const DEPARTMENTS = [
  'Leadership & Digital',
  'Digital Marketing',
  'Graphic Design',
  'Web Programming',
  'AI, Robotics & Security',
];

export function MemberStudio({
  user,
  isAdmin,
  publicProfile,
  privateInfo,
  siteConfig,
  onRefreshData,
  onOpenOwnPortfolio,
  onBack,
}: MemberStudioProps) {
  const [displayName, setDisplayName] = useState(
    publicProfile?.displayName || user.displayName || '',
  );
  const [portfolioSlug, setPortfolioSlug] = useState(
    publicProfile?.portfolioSlug ||
      makePortfolioSlug(publicProfile?.displayName || user.displayName || 'member'),
  );
  const [roleTitle, setRoleTitle] = useState(
    publicProfile?.roleTitle || 'Digital Marketing & Creative Specialist',
  );
  const [department, setDepartment] = useState(
    publicProfile?.department || 'Digital Marketing',
  );
  const [bio, setBio] = useState(publicProfile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(
    publicProfile?.avatarUrl || user.photoURL || '',
  );
  const [coverAccent, setCoverAccent] = useState<CoverAccent>(
    publicProfile?.coverAccent || 'cyan',
  );
  const [skillsText, setSkillsText] = useState(
    (publicProfile?.skills || ['Digital Marketing', 'Graphic Design']).join(', '),
  );
  const [publicEmail, setPublicEmail] = useState(
    publicProfile?.publicEmail || user.email || '',
  );
  const [publicPhone, setPublicPhone] = useState(
    publicProfile?.publicPhone || privateInfo?.phone || '',
  );
  const [location, setLocation] = useState(
    publicProfile?.location || privateInfo?.location || 'Bangladesh',
  );
  const [birthDate, setBirthDate] = useState(publicProfile?.birthDate || '');
  const [bloodGroup, setBloodGroup] = useState(publicProfile?.bloodGroup || '');
  const [languagesText, setLanguagesText] = useState(
    (publicProfile?.languages || ['Bengali (Native)', 'English (Professional)']).join(', '),
  );
  const [portfolioUrl, setPortfolioUrl] = useState(publicProfile?.portfolioUrl || '');
  const [githubUrl, setGithubUrl] = useState(publicProfile?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(publicProfile?.linkedinUrl || '');
  const [facebookUrl, setFacebookUrl] = useState(publicProfile?.facebookUrl || '');
  const [instagramUrl, setInstagramUrl] = useState(publicProfile?.instagramUrl || '');
  const [behanceUrl, setBehanceUrl] = useState(publicProfile?.behanceUrl || '');
  const [fiverrUrl, setFiverrUrl] = useState(publicProfile?.fiverrUrl || '');
  const [upworkUrl, setUpworkUrl] = useState(publicProfile?.upworkUrl || '');

  const [stats, setStats] = useState<PortfolioStat[]>(
    publicProfile?.portfolioStats?.length
      ? publicProfile.portfolioStats
      : [
          { value: '15+', label: 'Projects Completed' },
          { value: '100%', label: 'Client Satisfaction' },
        ],
  );
  const [projects, setProjects] = useState<PortfolioProject[]>(
    publicProfile?.portfolioProjects || [],
  );
  const [timeline, setTimeline] = useState<PortfolioTimelineItem[]>(
    publicProfile?.portfolioTimeline || [],
  );
  const [certs, setCerts] = useState<PortfolioCertItem[]>(
    publicProfile?.portfolioCerts || [],
  );

  const [joinNote, setJoinNote] = useState(privateInfo?.joinNote || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const url = await uploadAssetImage(file, 'avatars');
      setAvatarUrl(url);
      setFeedback({ type: 'success', text: 'Portrait uploaded. Click Save Changes to publish.' });
    } catch {
      setFeedback({ type: 'error', text: 'Image upload failed. You can also paste an image URL.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRegisterTeamProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await registerMemberAccount({
        uid: user.uid,
        email: user.email || 'member@klorixtech.site.bd',
        displayName: displayName.trim() || user.displayName || 'KLORIX Member',
        roleTitle: roleTitle.trim() || 'Team Specialist',
        department,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        portfolioUrl: portfolioUrl.trim(),
        githubUrl: githubUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        phone: publicPhone.trim(),
        location: location.trim(),
        joinNote: joinNote.trim() || 'Requested KLORIX Team portfolio access',
        isAdmin,
        autoApproveEnabled: siteConfig.autoApproveMembers,
      });
      await onRefreshData();
      setFeedback({
        type: 'success',
        text: siteConfig.autoApproveMembers || isAdmin
          ? 'Your KLORIX Team portfolio is live! You can now customize every section below.'
          : 'Your Team Member request has been submitted for Admin approval.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Unable to create your team profile right now. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const safeSlug = makePortfolioSlug(portfolioSlug || displayName, user.uid.slice(0, 10));
      await Promise.all([
        updateOwnMemberProfile(user.uid, {
          portfolioSlug: safeSlug,
          displayName: displayName.trim() || 'KLORIX Member',
          roleTitle: roleTitle.trim() || 'Team Member',
          department,
          bio: bio.trim(),
          avatarUrl: avatarUrl.trim(),
          coverAccent,
          skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          publicEmail: publicEmail.trim(),
          publicPhone: publicPhone.trim(),
          location: location.trim(),
          birthDate: birthDate.trim(),
          bloodGroup: bloodGroup.trim(),
          languages: languagesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          portfolioUrl: portfolioUrl.trim(),
          githubUrl: githubUrl.trim(),
          linkedinUrl: linkedinUrl.trim(),
          facebookUrl: facebookUrl.trim(),
          instagramUrl: instagramUrl.trim(),
          behanceUrl: behanceUrl.trim(),
          fiverrUrl: fiverrUrl.trim(),
          upworkUrl: upworkUrl.trim(),
          portfolioStats: stats,
          portfolioProjects: projects,
          portfolioTimeline: timeline,
          portfolioCerts: certs,
        }),
        updateOwnPrivateInfo(user.uid, {
          email: user.email || publicEmail || 'member@klorixtech.site.bd',
          phone: publicPhone.trim(),
          location: location.trim(),
          joinNote: joinNote.trim(),
        }),
      ]);
      setPortfolioSlug(safeSlug);
      await onRefreshData();
      setFeedback({
        type: 'success',
        text: `Portfolio saved! Live at https://${siteConfig.domain}/portfolio/${safeSlug}`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Could not save portfolio changes. Verify your account has customization access.',
      });
    } finally {
      setSaving(false);
    }
  };

  const canCustomize = Boolean(publicProfile && publicProfile.status === 'approved' && publicProfile.canCustomize);

  return (
    <div className="min-h-screen w-full bg-[#040a16] py-10 lg:py-12">
      <div className="klorix-shell space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:flex-row sm:items-center">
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
              Team Portfolio Studio
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              Customize your live public portfolio hosted on{' '}
              <span className="font-mono text-cyan-300">
                {siteConfig.domain}/portfolio/{makePortfolioSlug(portfolioSlug || displayName)}
              </span>
            </p>
          </div>

          {publicProfile && publicProfile.status === 'approved' && (
            <button
              type="button"
              onClick={() => onOpenOwnPortfolio(publicProfile)}
              className="chamfer-btn inline-flex items-center gap-2 self-start bg-cyan-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-300 sm:self-center"
            >
              View Live Portfolio Page
              <ExternalLink className="h-4 w-4" />
            </button>
          )}
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2.5 rounded-xl border p-4 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Case 1: Not yet registered as Team Member */}
        {!publicProfile ? (
          <form
            onSubmit={handleRegisterTeamProfile}
            className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Activate Your KLORIX Team Portfolio
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Complete the fields below to claim your team card and personal dynamic portfolio
                page. (Administrators can also grant Team Member status directly from the Admin
                Panel.)
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-200">Full Name *</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-200">Role / Post *</label>
                <input
                  type="text"
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-200">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-200">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={publicPhone}
                  onChange={(e) => setPublicPhone(e.target.value)}
                  placeholder="+880 1XXX XXXXXX"
                  className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                What do you build / do? (Bio)
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your expertise, tools, and agency focus..."
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                Key Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                Note to KLORIX Admin (Optional)
              </label>
              <input
                type="text"
                value={joinNote}
                onChange={(e) => setJoinNote(e.target.value)}
                placeholder="Briefly confirm your role at KLORIX"
                className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="chamfer-btn bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
            >
              {saving ? 'Activating...' : 'Activate My Team Portfolio'}
            </button>
          </form>
        ) : !canCustomize ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-amber-400/35 bg-amber-500/10 p-8 text-center">
            <h2 className="font-display text-xl font-bold text-amber-200">
              Portfolio Status: {publicProfile.status.toUpperCase()}
            </h2>
            <p className="mt-2 text-sm text-amber-100/85">
              Your team member record is currently awaiting Administrator approval or customization
              permission. Once KLORIX Admin enables customization for your account, the full
              portfolio editor will unlock here.
            </p>
          </div>
        ) : (
          /* Case 2: Full Dynamic Portfolio Builder */
          <form onSubmit={handleSavePortfolio} className="space-y-8">
            {/* Identity & Photo */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-white">
                1. Core Identity &amp; Portrait
              </h2>
              <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">Display Name *</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Portfolio URL Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={portfolioSlug}
                    onChange={(e) => setPortfolioSlug(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 font-mono text-sm text-cyan-300 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">Post / Role Title *</label>
                  <input
                    type="text"
                    required
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">Card Accent</label>
                  <select
                    value={coverAccent}
                    onChange={(e) => setCoverAccent(e.target.value as CoverAccent)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="cyan">Cyan Electric</option>
                    <option value="orange">Vibrant Orange</option>
                    <option value="blue">Deep Cobalt</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Portrait Photo (Upload or URL)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://..."
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/12 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingPhoto ? '...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Bio &amp; What You Do
                  </label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                      Skills (comma-separated, up to 12)
                    </label>
                    <input
                      type="text"
                      value={skillsText}
                      onChange={(e) => setSkillsText(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                      Languages (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={languagesText}
                      onChange={(e) => setLanguagesText(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Public Contact, Personal Info & Socials */}
            <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-white">
                2. Contact Details &amp; Online Profiles
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Public Email</label>
                  <input
                    type="email"
                    value={publicEmail}
                    onChange={(e) => setPublicEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Public Phone</label>
                  <input
                    type="text"
                    value={publicPhone}
                    onChange={(e) => setPublicPhone(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Birth Date</label>
                    <input
                      type="text"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      placeholder="03 Dec 2005"
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Blood</label>
                    <input
                      type="text"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      placeholder="B+"
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'GitHub URL', value: githubUrl, setter: setGithubUrl },
                  { label: 'LinkedIn URL', value: linkedinUrl, setter: setLinkedinUrl },
                  { label: 'Behance URL', value: behanceUrl, setter: setBehanceUrl },
                  { label: 'Fiverr URL', value: fiverrUrl, setter: setFiverrUrl },
                  { label: 'Upwork URL', value: upworkUrl, setter: setUpworkUrl },
                  { label: 'Facebook URL', value: facebookUrl, setter: setFacebookUrl },
                  { label: 'Instagram URL', value: instagramUrl, setter: setInstagramUrl },
                  { label: 'Website URL', value: portfolioUrl, setter: setPortfolioUrl },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="mb-1 block text-xs text-slate-300">{field.label}</label>
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) => field.setter(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-3.5 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Portfolio Stats & Projects Builder */}
            <div className="grid gap-8 xl:grid-cols-2">
              {/* Stats */}
              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">3. Key Stats</h2>
                  <button
                    type="button"
                    onClick={() => setStats((prev) => [...prev, { value: '10+', label: 'New Stat' }].slice(0, 6))}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                <div className="space-y-2.5">
                  {stats.map((st, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={st.value}
                        onChange={(e) =>
                          setStats((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item)),
                          )
                        }
                        placeholder="48+"
                        className="w-24 rounded-lg border border-white/15 bg-[#040c1b] px-3 py-2 font-mono text-xs text-white"
                      />
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) =>
                          setStats((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                          )
                        }
                        placeholder="Projects Shipped"
                        className="flex-1 rounded-lg border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setStats((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg border border-rose-400/25 p-2 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Certifications */}
              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">4. Certifications</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setCerts((prev) =>
                        [...prev, { title: '', issuer: '', year: '2026' }].slice(0, 8),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                <div className="space-y-2.5">
                  {certs.map((c, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={c.title}
                        onChange={(e) =>
                          setCerts((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)),
                          )
                        }
                        placeholder="Certificate title"
                        className="col-span-5 rounded-lg border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={c.issuer}
                        onChange={(e) =>
                          setCerts((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, issuer: e.target.value } : item)),
                          )
                        }
                        placeholder="Issuer"
                        className="col-span-4 rounded-lg border border-white/15 bg-[#040c1b] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={c.year}
                        onChange={(e) =>
                          setCerts((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, year: e.target.value } : item)),
                          )
                        }
                        placeholder="2026"
                        className="col-span-2 rounded-lg border border-white/15 bg-[#040c1b] px-2 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setCerts((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 flex items-center justify-center rounded-lg border border-rose-400/25 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Projects & Timeline */}
            <div className="grid gap-8 xl:grid-cols-2">
              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">5. Showcase Projects</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setProjects((prev) =>
                        [
                          ...prev,
                          { title: '', category: department, description: '', link: '' },
                        ].slice(0, 12),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Project
                  </button>
                </div>
                <div className="space-y-4">
                  {projects.map((p, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-white/10 bg-[#040c1b] p-4"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={p.title}
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Project Title"
                          className="flex-1 rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={p.category}
                          onChange={(e) =>
                            setProjects((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, category: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Category"
                          className="w-36 rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg border border-rose-400/25 p-2 text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={p.description}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, description: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Short project summary..."
                        className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={p.link}
                        onChange={(e) =>
                          setProjects((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, link: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="https://github.com/... or live link"
                        className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">
                    6. Experience &amp; Education Timeline
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setTimeline((prev) =>
                        [...prev, { year: '2026', title: '', org: '', description: '' }].slice(0, 8),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 px-2.5 py-1 text-xs font-semibold text-cyan-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Milestone
                  </button>
                </div>
                <div className="space-y-4">
                  {timeline.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-white/10 bg-[#040c1b] p-4"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={item.year}
                          onChange={(e) =>
                            setTimeline((prev) =>
                              prev.map((t, i) => (i === idx ? { ...t, year: e.target.value } : t)),
                            )
                          }
                          placeholder="2024 - Present"
                          className="w-32 rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            setTimeline((prev) =>
                              prev.map((t, i) => (i === idx ? { ...t, title: e.target.value } : t)),
                            )
                          }
                          placeholder="Role / Degree Title"
                          className="flex-1 rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg border border-rose-400/25 p-2 text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.org}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((t, i) => (i === idx ? { ...t, org: e.target.value } : t)),
                          )
                        }
                        placeholder="Organization / Institution"
                        className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                      />
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          setTimeline((prev) =>
                            prev.map((t, i) =>
                              i === idx ? { ...t, description: e.target.value } : t,
                            ),
                          )
                        }
                        placeholder="Summary of achievements..."
                        className="w-full rounded-lg border border-white/15 bg-[#081326] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-8 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving Portfolio...' : 'Save & Publish Live Portfolio'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
