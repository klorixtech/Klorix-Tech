import React, { useEffect, useState } from 'react';
import { sendEmailVerification, type User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MailCheck,
  RefreshCw,
  Save,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  fetchOwnMemberRecords,
  registerMemberAccount,
  updateOwnMemberProfile,
  updateOwnPrivateInfo,
  uploadAssetImage,
} from '../lib/firestoreService';
import {
  FIELD_LIMITS,
  sanitizeSkills,
  type CoverAccent,
  type MemberPrivate,
  type PublicMember,
} from '../types';

interface MemberStudioProps {
  user: User;
  isAdmin: boolean;
  autoApproveMembers: boolean;
  onBackHome: () => void;
  onProfileChanged: () => void;
  onEmailVerifiedRefresh: () => Promise<void>;
}

const ACCENT_OPTIONS: { id: CoverAccent; label: string; swatch: string }[] = [
  { id: 'cyan', label: 'Cyber Cyan', swatch: 'from-[#00D2FF] to-[#00F2FE]' },
  { id: 'orange', label: 'Electric Orange', swatch: 'from-[#FF5500] to-[#FF884D]' },
  { id: 'blue', label: 'Deep Cobalt', swatch: 'from-[#3B82F6] to-[#00D2FF]' },
];

export const MemberStudio: React.FC<MemberStudioProps> = ({
  user,
  isAdmin,
  autoApproveMembers,
  onBackHome,
  onProfileChanged,
  onEmailVerifiedRefresh,
}) => {
  const [loading, setLoading] = useState(true);
  const [publicProfile, setPublicProfile] = useState<PublicMember | null>(null);
  const [privateInfo, setPrivateInfo] = useState<MemberPrivate | null>(null);

  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [roleTitle, setRoleTitle] = useState('Digital Marketing Specialist');
  const [department, setDepartment] = useState('Digital Marketing');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(user.photoURL || '');
  const [coverAccent, setCoverAccent] = useState<CoverAccent>('cyan');
  const [skillsText, setSkillsText] = useState('Digital Marketing, Graphic Design, Web');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [joinNote, setJoinNote] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user.emailVerified) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { publicProfile: pub, privateInfo: priv } = await fetchOwnMemberRecords(user.uid);
        if (!active) return;
        setPublicProfile(pub);
        setPrivateInfo(priv);

        if (pub) {
          setDisplayName(pub.displayName);
          setRoleTitle(pub.roleTitle);
          setDepartment(pub.department);
          setBio(pub.bio);
          setAvatarUrl(pub.avatarUrl);
          setCoverAccent(pub.coverAccent);
          setSkillsText(pub.skills.join(', '));
          setPortfolioUrl(pub.portfolioUrl);
          setGithubUrl(pub.githubUrl);
          setLinkedinUrl(pub.linkedinUrl);
        }
        if (priv) {
          setPhone(priv.phone);
          setLocation(priv.location);
          setJoinNote(priv.joinNote);
        }
      } catch (err) {
        if (active) {
          setFeedback({
            type: 'err',
            text: err instanceof Error ? err.message : 'Could not load your member record.',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user.uid, user.emailVerified]);

  const handleResendVerification = async () => {
    setVerifying(true);
    setFeedback(null);
    try {
      await sendEmailVerification(user);
      setFeedback({
        type: 'ok',
        text: `Verification email sent to ${user.email}. Click the link in your inbox, then click Refresh.`,
      });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Verification email recently sent. Please check your inbox or spam folder.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifying(true);
    setFeedback(null);
    try {
      await onEmailVerifiedRefresh();
    } finally {
      setVerifying(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'Please select an image smaller than 4 MB.' });
      return;
    }
    setUploading(true);
    setFeedback(null);
    try {
      const url = await uploadAssetImage(file, 'avatars');
      setAvatarUrl(url);
      setFeedback({ type: 'ok', text: 'Avatar uploaded. Save your profile to publish.' });
    } catch {
      setFeedback({
        type: 'err',
        text: 'Storage upload unavailable. Paste a direct image URL in the Avatar field instead.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await registerMemberAccount({
        uid: user.uid,
        email: user.email || '',
        displayName: displayName || user.displayName || 'Klorix Member',
        roleTitle,
        department,
        bio,
        avatarUrl,
        skills: sanitizeSkills(skillsText),
        portfolioUrl,
        githubUrl,
        linkedinUrl,
        phone,
        location,
        joinNote,
        isAdmin,
        autoApproveEnabled: autoApproveMembers,
      });
      const refreshed = await fetchOwnMemberRecords(user.uid);
      setPublicProfile(refreshed.publicProfile);
      setPrivateInfo(refreshed.privateInfo);
      onProfileChanged();
      setFeedback({
        type: 'ok',
        text:
          isAdmin || autoApproveMembers
            ? 'Your KLORIX member portfolio is now live on the website and ready to customize anytime.'
            : 'Member profile registered! An administrator will review and grant customization access.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to register member profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCustomization = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateOwnMemberProfile(user.uid, {
        displayName,
        roleTitle,
        department,
        bio,
        avatarUrl,
        coverAccent,
        skills: sanitizeSkills(skillsText),
        portfolioUrl,
        githubUrl,
        linkedinUrl,
      });
      await updateOwnPrivateInfo(user.uid, {
        email: user.email || privateInfo?.email || '',
        phone,
        location,
        joinNote,
      });
      const refreshed = await fetchOwnMemberRecords(user.uid);
      setPublicProfile(refreshed.publicProfile);
      setPrivateInfo(refreshed.privateInfo);
      onProfileChanged();
      setFeedback({ type: 'ok', text: 'Your public portfolio has been updated live.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrivateOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateOwnPrivateInfo(user.uid, {
        email: user.email || privateInfo?.email || '',
        phone,
        location,
        joinNote,
      });
      setFeedback({ type: 'ok', text: 'Private contact details updated.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update private details.',
      });
    } finally {
      setSaving(false);
    }
  };

  const canEditPublic =
    Boolean(publicProfile) &&
    publicProfile?.status === 'approved' &&
    publicProfile?.canCustomize === true;

  const accentGradient =
    ACCENT_OPTIONS.find((a) => a.id === coverAccent)?.swatch || ACCENT_OPTIONS[0].swatch;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#080B11] klorix-grid-bg py-10 lg:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#00F2FE] transition-colors cursor-pointer mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Website</span>
            </button>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight">
              Member Portfolio Studio
            </h1>
            <p className="text-sm text-slate-400">
              Create and customize your KLORIX public profile, skills, and portfolio links.
            </p>
          </div>

          {publicProfile && (
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span
                className={
                  publicProfile.status === 'approved'
                    ? 'text-[#00F2FE]'
                    : publicProfile.status === 'suspended'
                    ? 'text-[#FF7A33]'
                    : 'text-amber-300'
                }
              >
                Status: {publicProfile.status.toUpperCase()}
              </span>
              <span className="text-slate-600">·</span>
              <span className={publicProfile.canCustomize ? 'text-emerald-400' : 'text-slate-400'}>
                Edit Access: {publicProfile.canCustomize ? 'GRANTED' : 'AWAITING ADMIN'}
              </span>
            </div>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2.5 ${
              feedback.type === 'ok'
                ? 'bg-[#00D2FF]/10 border-[#00D2FF]/35 text-[#00F2FE]'
                : 'bg-[#FF5500]/10 border-[#FF5500]/35 text-[#FF884D]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Email verification prompt for newly registered Email/Password accounts */}
        {!user.emailVerified ? (
          <div className="rounded-2xl bg-[#0D131F] border border-[#00D2FF]/30 p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <MailCheck className="w-6 h-6 text-[#00D2FF] shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h2 className="font-display font-semibold text-lg text-white">
                  Verify your email to unlock your Member Portfolio
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  We sent a verification link to <span className="text-white font-medium">{user.email}</span>.
                  Once you confirm your email, your account will be synced and you can publish your KLORIX portfolio.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={verifying}
                onClick={handleRefreshVerification}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-4 h-4" />
                <span>I Verified My Email — Continue</span>
              </button>
              <button
                type="button"
                disabled={verifying}
                onClick={handleResendVerification}
                className="px-4 py-2.5 rounded-lg border border-slate-700 hover:border-[#00D2FF] text-xs font-medium text-slate-200 cursor-pointer"
              >
                Resend Verification Link
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="rounded-xl bg-[#0D131F] border border-slate-800 p-12 text-center text-sm text-slate-400">
            Loading your KLORIX member workspace...
          </div>
        ) : !publicProfile ? (
          /* New Member Registration */
          <form
            onSubmit={handleRegister}
            className="rounded-2xl bg-[#0D131F] border border-[#00D2FF]/20 p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-1.5 border-b border-slate-800 pb-5">
              <h2 className="font-display font-semibold text-xl text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#00D2FF]" />
                <span>Set Up Your KLORIX Member Portfolio</span>
              </h2>
              <p className="text-sm text-slate-400">
                {autoApproveMembers || isAdmin
                  ? 'Your portfolio will go live on the KLORIX team directory immediately upon submission and remain editable anytime.'
                  : 'Complete your member details. Once approved by the KLORIX Admin, your profile will appear live and unlock full customization.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Display Name</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.displayNameMax}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Role / Designation</label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.roleTitleMax}
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g., Digital Marketer, Graphic Designer, Python Developer"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                >
                  <option>Digital Marketing</option>
                  <option>Graphic Design</option>
                  <option>Web Programming</option>
                  <option>Leadership & Digital</option>
                  <option>AI, Robotics & Security</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Skills (comma separated, max 8)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Digital Marketing, Graphic Design, Python"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Short Bio</label>
              <textarea
                rows={3}
                maxLength={FIELD_LIMITS.bioMax}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your specialty, experience, and focus at KLORIX..."
                className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Portfolio URL</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.socialUrlMax}
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">GitHub URL</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.socialUrlMax}
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">LinkedIn URL</label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.socialUrlMax}
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-slate-800">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Phone Number (Private — visible only to Admin)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.phoneMax}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880..."
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  City / Location (Private)
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.locationMax}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Dhaka, Bangladesh"
                  className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Note for Administrator (Private)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.joinNoteMax}
                value={joinNote}
                onChange={(e) => setJoinNote(e.target.value)}
                placeholder="Share your role or team reference"
                className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <UserCheck className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Publish Member Profile'}</span>
            </button>
          </form>
        ) : (
          /* Existing Member Studio */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-6">
              {!canEditPublic ? (
                <div className="rounded-2xl bg-[#0D131F] border border-amber-500/30 p-6 sm:p-8 space-y-4">
                  <div className="flex items-start gap-3">
                    {publicProfile.status === 'pending' ? (
                      <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-5 h-5 text-[#FF7A33] shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1.5">
                      <h2 className="font-display font-semibold text-lg text-white">
                        {publicProfile.status === 'pending'
                          ? 'Awaiting Administrator Approval'
                          : 'Public Profile Customization Currently Locked'}
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Your account (<span className="text-white font-medium">{user.email}</span>) is registered. Once the KLORIX Administrator approves your profile and enables Edit Access, you can freely customize your portfolio here.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveCustomization}
                  className="rounded-2xl bg-[#0D131F] border border-[#00D2FF]/25 p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-[#00F2FE]" />
                      <h2 className="font-display font-semibold text-lg text-white">
                        Customize Public Member Portfolio
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-emerald-400">Live & Editable</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Display Name</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.displayNameMax}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Role / Title</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.roleTitleMax}
                        value={roleTitle}
                        onChange={(e) => setRoleTitle(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Department</label>
                      <input
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.departmentMax}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">
                        Hex Frame Accent
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {ACCENT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCoverAccent(opt.id)}
                            className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              coverAccent === opt.id
                                ? 'border-[#00F2FE] bg-[#00D2FF]/15 text-white'
                                : 'border-slate-700 bg-[#080B11] text-slate-400 hover:text-white'
                            }`}
                          >
                            {opt.label.split(' ')[1]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Profile Photo (Upload or Direct URL)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.imageUrlMax}
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://... or upload photo"
                        className="flex-1 rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                      />
                      <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 hover:border-[#00D2FF] bg-[#080B11] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Bio</label>
                    <textarea
                      rows={3}
                      maxLength={FIELD_LIMITS.bioMax}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">
                      Skills (comma separated, up to 8)
                    </label>
                    <input
                      type="text"
                      value={skillsText}
                      onChange={(e) => setSkillsText(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">Portfolio URL</label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.socialUrlMax}
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        placeholder="https://"
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">GitHub URL</label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.socialUrlMax}
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        placeholder="https://github.com/..."
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">LinkedIn URL</label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.socialUrlMax}
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        placeholder="https://linkedin.com/in/..."
                        className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3 py-2 text-xs text-white focus:border-[#00D2FF] outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Portfolio Changes'}</span>
                  </button>
                </form>
              )}

              {/* Private Contact Details */}
              <form
                onSubmit={handleSavePrivateOnly}
                className="rounded-2xl bg-[#0D131F] border border-slate-800 p-6 space-y-4"
              >
                <div>
                  <h3 className="font-display font-semibold text-base text-white">
                    Private Contact Details
                  </h3>
                  <p className="text-xs text-slate-400">
                    Visible strictly to you and KLORIX Administrators.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Phone</label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.phoneMax}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2 text-sm text-white focus:border-[#00D2FF] outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-300">Location</label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.locationMax}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700 px-3.5 py-2 text-sm text-white focus:border-[#00D2FF] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg border border-slate-700 hover:border-[#00D2FF] text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  Update Private Info
                </button>
              </form>
            </div>

            {/* Live Public Card Preview */}
            <aside className="lg:col-span-4 space-y-3">
              <p className="font-mono text-xs text-slate-400">Live Public Directory Preview</p>
              <div className="rounded-2xl bg-[#0D131F] border border-[#00D2FF]/25 p-6 space-y-5">
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 hex-clip bg-gradient-to-br ${accentGradient} p-[2px] shrink-0`}>
                    <div className="w-full h-full hex-clip bg-[#080B11] flex items-center justify-center overflow-hidden">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display font-bold text-base text-white">
                          {(displayName || 'K').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-base text-white truncate">
                      {displayName || 'Your Name'}
                    </h3>
                    <p className="text-xs font-medium text-[#00F2FE] truncate">
                      {roleTitle || 'Your Designation'}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{department}</p>
                  </div>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {bio || 'Your bio will appear here once updated.'}
                </p>

                <div className="pt-3 border-t border-slate-800 font-mono text-xs text-slate-400">
                  {sanitizeSkills(skillsText).join(' · ') || 'No skills added yet'}
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};
