import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Mail,
  MapPin,
  Send,
  X,
} from 'lucide-react';
import type { InsightPost, SiteConfig } from '../types';
import { ASSETS } from '../data/defaults';
import { submitClientInquiry } from '../lib/firestoreService';

interface InsightsAndContactSectionProps {
  posts: InsightPost[];
  siteConfig: SiteConfig;
  user: User | null;
  preselectedService: string;
  onRequireAuth: () => void;
}

export function InsightsAndContactSection({
  posts,
  siteConfig,
  user,
  preselectedService,
  onRequireAuth,
}: InsightsAndContactSectionProps) {
  const [activePost, setActivePost] = useState<InsightPost | null>(null);
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [serviceType, setServiceType] = useState(
    preselectedService || 'Digital Marketing & Performance Growth',
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const effectiveService = preselectedService || serviceType;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!user) {
      onRequireAuth();
      return;
    }
    if (message.trim().length < 5) {
      setErrorMsg('Please share a brief project description (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await submitClientInquiry({
        senderUid: user.uid,
        name: name.trim() || user.displayName || 'KLORIX Client',
        email: email.trim() || user.email || 'client@klorixtech.site.bd',
        serviceType: effectiveService,
        message: message.trim(),
      });
      setSubmitted(true);
      setMessage('');
    } catch {
      setErrorMsg('Could not submit inquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Insights & Agency Notes */}
      <section id="insights" className="w-full border-b border-white/[0.08] bg-[#060f20] py-20 lg:py-24">
        <div className="klorix-shell space-y-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
              Engineering &amp; Growth Notes
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Latest Insights from {siteConfig.brandName}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article
                key={post.id}
                onClick={() => setActivePost(post)}
                className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#081326] transition-all hover:-translate-y-1 hover:border-cyan-400/45"
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#040a16]">
                    <img
                      src={post.imageUrl || ASSETS.showcaseDigitalStudio}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono font-semibold text-cyan-400">{post.category}</span>
                      <span>{post.readTime}</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-300">
                      {post.summary}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.08] px-6 py-3.5 text-xs">
                  <span className="text-slate-400">By {post.authorName}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-cyan-300">
                    Read Note <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Project Briefing */}
      <section id="contact" className="w-full border-b border-white/[0.08] bg-[#040a16] py-20 lg:py-24">
        <div className="klorix-shell grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
              Start a Project
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Build with {siteConfig.brandName}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Need a custom digital marketing campaign, brand graphic system, responsive web
              platform, or AI automation workflow? Send your brief directly to our team.
            </p>

            <div className="space-y-3 pt-2 text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-cyan-400" />
                <span>{siteConfig.contactEmail}</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-orange-400" />
                <span>{siteConfig.contactLocation}</span>
              </div>
              <div className="flex items-center gap-3">
                <BookOpen className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-cyan-300">{siteConfig.domain}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6 sm:p-8">
              {submitted ? (
                <div className="space-y-3 py-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                  <h3 className="font-display text-xl font-bold text-white">
                    Project Inquiry Received
                  </h3>
                  <p className="text-sm text-slate-300">
                    Our lead team will respond within 24 hours with a tailored scope and timeline.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-2 rounded-lg border border-cyan-400/35 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/15"
                  >
                    Send Another Brief
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                      Service / Tool Focus
                    </label>
                    <input
                      type="text"
                      required
                      value={effectiveService}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                      Project Brief
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe your goals, timeline, and deliverables..."
                      className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  {errorMsg && <p className="text-xs text-rose-300">{errorMsg}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {!user
                      ? 'Sign In to Send Brief'
                      : submitting
                        ? 'Sending...'
                        : 'Send Project Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Footer with Dynamic Brand Logo */}
      <footer className="w-full bg-[#030711] py-10">
        <div className="klorix-shell flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <img
              src={siteConfig.logoUrl || ASSETS.brandLogo}
              alt={siteConfig.brandName}
              className="h-8 w-auto object-contain"
            />
            <p className="text-xs text-slate-400">{siteConfig.tagline}</p>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-xs text-cyan-300">
              Official Platform · {siteConfig.domain}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              &copy; {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

      {/* Insight Reader Modal */}
      {activePost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#081326] p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setActivePost(null)}
              className="absolute right-4 top-4 rounded-lg border border-white/15 bg-white/[0.06] p-2 text-slate-300 hover:text-white"
              aria-label="Close article"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
              {activePost.category} · {activePost.readTime}
            </span>
            <h3 className="mt-2 font-display text-2xl font-bold text-white">{activePost.title}</h3>
            <p className="mt-1 text-xs text-slate-400">By {activePost.authorName}</p>
            {activePost.imageUrl && (
              <img
                src={activePost.imageUrl}
                alt={activePost.title}
                className="mt-5 aspect-[16/9] w-full rounded-xl object-cover"
              />
            )}
            <div className="mt-5 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {activePost.content}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
