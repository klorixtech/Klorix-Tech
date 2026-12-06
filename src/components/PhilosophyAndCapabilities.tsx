import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Layers,
  Package,
  ShoppingBag,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { IMPACT_METRICS, KLORIX_PILLARS } from '../data/defaults';
import type { ServiceItem, ServiceItemType } from '../types';

interface PhilosophyAndCapabilitiesProps {
  services: ServiceItem[];
  onOrderItem: (item: ServiceItem) => void;
  onInquireItem: (title: string) => void;
}

type HubFilter = 'all' | ServiceItemType;

const TAB_OPTIONS: Array<{ id: HubFilter; label: string; icon: typeof Layers }> = [
  { id: 'all', label: 'All Offerings', icon: Layers },
  { id: 'service', label: 'Agency Services', icon: Sparkles },
  { id: 'tool', label: 'KLORIX Tools', icon: Wrench },
  { id: 'digital-product', label: 'Digital Products', icon: Package },
];

const TYPE_LABEL: Record<ServiceItemType, string> = {
  service: 'Agency Service',
  tool: 'KLORIX Tool',
  'digital-product': 'Digital Product',
};

export function PhilosophyAndCapabilities({
  services,
  onOrderItem,
  onInquireItem,
}: PhilosophyAndCapabilitiesProps) {
  const [activeTab, setActiveTab] = useState<HubFilter>('all');

  const counts = useMemo(
    () => ({
      all: services.length,
      service: services.filter((s) => s.itemType === 'service').length,
      tool: services.filter((s) => s.itemType === 'tool').length,
      'digital-product': services.filter((s) => s.itemType === 'digital-product').length,
    }),
    [services],
  );

  const visibleItems = useMemo(() => {
    if (activeTab === 'all') return services;
    return services.filter((s) => s.itemType === activeTab);
  }, [services, activeTab]);

  return (
    <>
      {/* Brand Philosophy Strip */}
      <section className="w-full border-b border-white/[0.08] bg-[#060f20] py-16 lg:py-20">
        <div className="klorix-shell">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
                Brand Architecture
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built on the Six Pillars of KLORIX
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              Every campaign, visual brand kit, software portal, and digital tool is engineered for
              clarity, speed, and measurable business growth.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {KLORIX_PILLARS.map((pillar) => (
              <div
                key={pillar.letter}
                className="flex flex-col rounded-xl border border-white/[0.08] bg-[#09152b] p-5 transition-colors hover:border-cyan-400/35"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold text-cyan-400">
                    {pillar.letter}
                  </span>
                  <h3 className="font-display text-base font-semibold text-white">{pillar.word}</h3>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Unified Services, Tools & Digital Products Hub */}
      <section id="capabilities" className="w-full border-b border-white/[0.08] bg-[#040a16] py-20 lg:py-24">
        <div className="klorix-shell">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
                Agency Services · Tools · Digital Store
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Services, KLORIX Tools &amp; Digital Products
              </h2>
              <p className="mt-3 text-base text-slate-300">
                Order flagship Digital Marketing &amp; Graphic Design retainers, launch KLORIX tools,
                or purchase verified digital subscriptions like Canva Pro directly through your
                KLORIX Wallet.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {TAB_OPTIONS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                        : 'border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">
                      ({counts[tab.id]})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#081326] p-10 text-center">
              <p className="text-sm text-slate-300">
                No items published in this category yet. Administrators can add new items from the
                Admin Control Panel.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {visibleItems.map((item, idx) => {
                const isFree = !item.price || item.price <= 0;
                const isFeatured = item.featured;
                return (
                  <article
                    key={item.id}
                    className={`group flex flex-col justify-between rounded-2xl border p-6 transition-all ${
                      isFeatured
                        ? 'border-cyan-400/35 bg-gradient-to-b from-[#0b1c38] to-[#071225]'
                        : 'border-white/[0.09] bg-[#081326] hover:border-cyan-400/35'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-400">
                            {String(idx + 1).padStart(2, '0')} · {TYPE_LABEL[item.itemType]}
                          </span>
                          <p className="text-xs text-slate-400">{item.category}</p>
                        </div>

                        <div className="text-right">
                          {isFree ? (
                            <span className="font-mono text-sm font-bold text-emerald-300">
                              Free Access
                            </span>
                          ) : (
                            <>
                              <p className="font-mono text-lg font-bold tabular-nums text-white">
                                ৳{item.price.toLocaleString()}
                              </p>
                              <p className="text-[11px] text-slate-400">{item.billingUnit}</p>
                            </>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-4 font-display text-xl font-bold text-white transition-colors group-hover:text-cyan-200">
                        {item.title}
                      </h3>

                      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                        {item.description}
                      </p>

                      {item.deliverables.length > 0 && (
                        <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-white/[0.07] pt-4 text-xs text-slate-300">
                          {item.deliverables.map((del) => (
                            <li key={del} className="flex items-center gap-1.5 truncate">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                              <span className="truncate">{del}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-white/[0.08] pt-5">
                      <button
                        type="button"
                        onClick={() => onOrderItem(item)}
                        className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {isFree
                          ? 'Claim / Launch'
                          : item.itemType === 'digital-product'
                            ? `Buy Now (৳${item.price.toLocaleString()})`
                            : `Order via Wallet`}
                      </button>

                      {item.actionUrl ? (
                        <a
                          href={item.actionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white"
                        >
                          Open
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onInquireItem(item.title)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white"
                        >
                          Discuss
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Impact Metrics Row */}
          <div className="mt-14 grid gap-4 border-t border-white/[0.08] pt-12 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACT_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-white/[0.08] bg-[#081326] p-5"
              >
                <p className="font-display text-3xl font-bold tabular-nums text-cyan-400">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">{metric.label}</p>
                <p className="mt-1 text-xs text-slate-400">{metric.context}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
