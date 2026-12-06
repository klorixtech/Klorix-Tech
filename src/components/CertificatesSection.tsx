import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Eye, Printer, Search, ShieldCheck, X } from 'lucide-react';
import type { CourseCertificate, SiteConfig } from '../types';
import { ASSETS } from '../data/defaults';

interface CertificatesSectionProps {
  certificates: CourseCertificate[];
  siteConfig: SiteConfig;
}

export function CertificatesSection({
  certificates,
  siteConfig,
}: CertificatesSectionProps) {
  const [query, setQuery] = useState('');
  const [selectedCert, setSelectedCert] = useState<CourseCertificate | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        c.certificateCode.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.courseTitle.toLowerCase().includes(q),
    );
  }, [certificates, query]);

  return (
    <section
      id="certificates"
      className="w-full border-b border-white/[0.08] bg-[#040a16] py-20 lg:py-24"
    >
      <div className="klorix-shell space-y-10">
        {/* Header + Live Verification Search */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
              KLORIX Academy &amp; Verified Credentials
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Course Completion Certificates
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Verify authentic course completion certificates issued by {siteConfig.brandName} using
              a student&apos;s name or official certificate ID.
            </p>
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Verify by ID (e.g. KLX-2026-DM01) or Name..."
              className="w-full rounded-xl border border-white/15 bg-[#081326] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Certificates Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#081326] p-10 text-center">
            <p className="text-sm text-slate-300">
              No matching verified certificates found for &ldquo;{query}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {filtered.map((cert) => (
              <article
                key={cert.id}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#081326] p-6 transition-all hover:border-cyan-400/45"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {cert.certificateCode}
                    </span>
                    <Award className="h-5 w-5 text-cyan-400" />
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-white">
                    {cert.studentName}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {cert.courseTitle}
                  </p>

                  <div className="mt-4 space-y-1 border-t border-white/[0.08] pt-3.5 text-xs text-slate-400">
                    <p>
                      Grade: <span className="font-semibold text-cyan-300">{cert.grade}</span>
                    </p>
                    <p>Issued: {cert.issueDate}</p>
                    <p>Instructor: {cert.instructorName}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedCert(cert)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/35 bg-cyan-400/10 py-2.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400 hover:text-slate-950"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Inspect Verified Certificate
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Official Certificate Preview Modal */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-cyan-400/50 bg-gradient-to-br from-[#07152c] via-[#091c3a] to-[#040b18] p-6 shadow-2xl sm:p-10">
            <button
              type="button"
              onClick={() => setSelectedCert(null)}
              className="absolute right-4 top-4 rounded-lg border border-white/15 bg-white/[0.06] p-2 text-slate-300 hover:text-white"
              aria-label="Close certificate preview"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="rounded-2xl border border-cyan-400/25 bg-[#040b18]/75 p-6 text-center sm:p-10">
              <div className="flex justify-center">
                <img
                  src={siteConfig.logoUrl || ASSETS.brandLogo}
                  alt={siteConfig.brandName}
                  className="h-10 w-auto object-contain"
                />
              </div>

              <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.28em] text-cyan-400">
                Certificate of Achievement
              </p>

              <p className="mt-4 text-xs uppercase tracking-widest text-slate-400">
                This certifies that
              </p>

              <h3 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                {selectedCert.studentName}
              </h3>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-300">
                has successfully completed the professional training program in
              </p>

              <p className="mt-2 font-display text-xl font-bold text-cyan-300 sm:text-2xl">
                {selectedCert.courseTitle}
              </p>

              <div className="mt-8 grid gap-4 border-y border-white/10 py-5 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-slate-400">Verification ID</p>
                  <p className="mt-1 font-mono font-bold text-emerald-300">
                    {selectedCert.certificateCode}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Awarded Grade</p>
                  <p className="mt-1 font-semibold text-white">{selectedCert.grade}</p>
                </div>
                <div>
                  <p className="text-slate-400">Issue Date</p>
                  <p className="mt-1 font-semibold text-white">{selectedCert.issueDate}</p>
                </div>
              </div>

              <div className="mt-7 flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="text-left">
                  <p className="font-display text-base font-bold text-white">
                    {selectedCert.instructorName}
                  </p>
                  <p className="text-xs text-slate-400">
                    Lead Instructor · {siteConfig.brandName} ({siteConfig.domain})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    Verified Authentic
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400/50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
