import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Globe, Mail, MapPin, Send, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { ASSETS } from '../data/defaults';
import { submitClientInquiry } from '../lib/firestoreService';
import type { InsightPost, ServiceItem, SiteConfig } from '../types';

interface InsightsAndContactSectionProps {
  posts: InsightPost[];
  services: ServiceItem[];
  siteConfig: SiteConfig;
  user: User | null;
  preselectedService: string;
  onOpenAuth: () => void;
}

export const InsightsAndContactSection: React.FC<InsightsAndContactSectionProps> = ({
  posts,
  services,
  siteConfig,
  user,
  preselectedService,
  onOpenAuth,
}) => {
  const [selectedPost, setSelectedPost] = useState<InsightPost | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [footerLogoFailed, setFooterLogoFailed] = useState(false);

  const serviceTitles = services.map((s) => s.title);
  const [name, setName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [serviceType, setServiceType] = useState(
    preselectedService || serviceTitles[0] || 'Digital Marketing & Performance Growth',
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (preselectedService) {
      setServiceType(preselectedService);
    }
  }, [preselectedService]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmittedOk(false);

    if (!user) {
      onOpenAuth();
      return;
    }

    if (!user.emailVerified) {
      setFormError(
        'Please verify your email address (check your inbox) before submitting a service request.',
      );
      return;
    }

    if (name.trim().length < 2) {
      setFormError('Please enter your name.');
      return;
    }
    if (!email.includes('@') || email.trim().length < 5) {
      setFormError('Please provide a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please share a brief project description (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitClientInquiry({
        senderUid: user.uid,
        name: name.trim(),
        email: email.trim(),
        serviceType,
        message: message.trim(),
      });

      setSubmittedOk(true);
      setMessage('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to send your request right now. Please retry.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Insights & Technical Publications */}
      <section id="insights" className="bg-[#080B11] py-16 sm:py-20 lg:py-24 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-xs text-[#00D2FF]">Insights & Technical Notes</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight headline-balance">
                Marketing playbooks, design systems, and tech briefs
              </h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Practical guides authored by KLORIX specialists covering digital marketing, branding, web coding, and applied AI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post, idx) => {
              const imgOk = Boolean(post.imageUrl) && !failedImages[post.id];
              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.34, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setSelectedPost(post)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPost(post);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  className="rounded-xl bg-[#0D131F] border border-slate-800/90 hover:border-[#00D2FF]/45 overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#080B11] overflow-hidden relative">
                      {imgOk ? (
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [post.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#0D131F] via-[#132238] to-[#080B11] flex items-center justify-center p-6">
                          <span className="font-display font-semibold text-sm text-[#00D2FF]">
                            {post.category}
                          </span>
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D131F] via-transparent to-transparent opacity-60" />
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                        <span className="text-[#00D2FF]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.readTime}</span>
                      </div>

                      <h3 className="font-display font-semibold text-lg text-white group-hover:text-[#00F2FE] transition-colors leading-snug">
                        {post.title}
                      </h3>

                      <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {post.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
                    <span>By {post.authorName}</span>
                    <span className="inline-flex items-center gap-1 text-[#00D2FF] font-medium">
                      Read brief
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Service Request & Contact Us */}
      <section id="contact" className="bg-[#0B101A] py-16 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="font-mono text-xs text-[#00D2FF]">Request a Service</p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight headline-balance">
                  Start your marketing, design, or software project
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Choose any KLORIX service and share your project goals. Every request routes straight to our Admin Panel for fast response.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-800/80 text-sm">
                <div className="flex items-start gap-3 text-slate-300">
                  <Globe className="w-4 h-4 text-[#00D2FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Official Platform</p>
                    <p className="font-medium text-white">{siteConfig.domain}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-slate-300">
                  <Mail className="w-4 h-4 text-[#00D2FF] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Direct Inquiries</p>
                    <p className="font-medium text-white">{siteConfig.contactEmail}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-slate-300">
                  <MapPin className="w-4 h-4 text-[#FF5500] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Operations</p>
                    <p className="font-medium text-white">{siteConfig.contactLocation}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleInquirySubmit}
                className="rounded-xl bg-[#0D131F] border border-slate-800/90 p-5 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700/80 focus:border-[#00D2FF] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-lg bg-[#080B11] border border-slate-700/80 focus:border-[#00D2FF] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-service" className="block text-xs font-medium text-slate-300">
                    Select Service
                  </label>
                  <select
                    id="contact-service"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700/80 focus:border-[#00D2FF] px-3.5 py-2.5 text-sm text-white outline-none transition-colors"
                  >
                    {serviceTitles.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300">
                    Project Scope & Requirements
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your campaign goals, graphic design needs, or software requirements..."
                    className="w-full rounded-lg bg-[#080B11] border border-slate-700/80 focus:border-[#00D2FF] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors resize-y"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-[#FF7A33]" role="alert">
                    {formError}
                  </p>
                )}

                {submittedOk && (
                  <div className="flex items-center gap-2 text-sm text-[#00F2FE]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Service request received. Our team will reach out shortly.</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-slate-400">
                    {user
                      ? `Submitting as ${user.email}`
                      : 'Sign in with Google or Email to submit a verified service request.'}
                  </p>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#00D2FF] hover:bg-[#00F2FE] text-[#080B11] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'Sending...'
                        : user
                        ? 'Submit Service Request'
                        : 'Sign In to Request Service'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Footer with Official KLORIX Logo */}
      <footer className="bg-[#080B11] border-t border-slate-800/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            {!footerLogoFailed ? (
              <img
                src={ASSETS.brandLogo}
                alt={siteConfig.brandName}
                referrerPolicy="no-referrer"
                onError={() => setFooterLogoFailed(true)}
                className="h-7 w-auto object-contain"
              />
            ) : (
              <p className="font-display font-bold text-base text-white">{siteConfig.brandName}</p>
            )}
            <p className="text-xs text-slate-400">{siteConfig.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            <a href="#hero" className="hover:text-white transition-colors">
              Home
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors">
              Services
            </a>
            <a href="#team" className="hover:text-white transition-colors">
              Team
            </a>
            <a href="#insights" className="hover:text-white transition-colors">
              Insights
            </a>
            <span className="text-slate-600">·</span>
            <span>
              © {new Date().getFullYear()} {siteConfig.brandName} ({siteConfig.domain})
            </span>
          </div>
        </div>
      </footer>

      {/* Article Reader Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          onClick={() => setSelectedPost(null)}
        >
          <article
            className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl bg-[#0D131F] border border-[#00D2FF]/25 p-6 sm:p-8 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="font-mono text-xs text-[#00D2FF]">
                  {selectedPost.category} · {selectedPost.readTime} · By {selectedPost.authorName}
                </p>
                <h3 className="font-display font-bold text-2xl text-white leading-snug">
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                aria-label="Close article"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedPost.imageUrl && !failedImages[selectedPost.id] && (
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#080B11]">
                <img
                  src={selectedPost.imageUrl}
                  alt={selectedPost.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
              {selectedPost.content}
            </div>
          </article>
        </div>
      )}
    </>
  );
};
