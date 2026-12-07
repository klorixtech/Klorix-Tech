// KLORIX TECH — Public Pages & Member Portfolio Renderer (index__2__ab1fc172.html faithful theme)

export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function initialsOf(name) {
  const parts = String(name || 'KT').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function silhouetteSvg(accent = '#00D2FF') {
  return `
    <svg viewBox="0 0 220 300" fill="none" class="h-full w-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)]" aria-hidden="true">
      <defs>
        <linearGradient id="sil_${accent.replace('#', '')}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.32" />
          <stop offset="55%" stop-color="#1e293b" stop-opacity="0.88" />
          <stop offset="100%" stop-color="#080B11" stop-opacity="0" />
        </linearGradient>
      </defs>
      <circle cx="110" cy="72" r="38" fill="url(#sil_${accent.replace('#', '')})" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5" />
      <path d="M32 290 C36 188, 66 134, 110 134 C154 134, 184 188, 188 290 Z" fill="url(#sil_${accent.replace('#', '')})" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5" />
    </svg>
  `;
}

// Layered Transparent PNG Cutout Squad Formation (NO boxes around portraits, smooth bottom shadow fade)
function renderHeroSquadFormation(members) {
  const topFive = members
    .filter((m) => m.featured !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
    .slice(0, 5);

  if (topFive.length === 0) {
    // Sleek futuristic open holographic silhouette preview until Admin adds real members with PNGs
    return `
      <div class="relative flex h-[380px] w-full items-end justify-center overflow-visible sm:h-[460px]">
        <div class="pointer-events-none absolute bottom-4 left-1/2 h-24 w-[88%] -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-[#00D2FF]/20 to-transparent blur-2xl"></div>
        <div class="pointer-events-none absolute inset-0 flex items-center justify-center opacity-35">
          <svg class="h-[340px] w-[340px]" viewBox="0 0 360 360" fill="none">
            <polygon points="180,14 322,96 322,264 180,346 38,264 38,96" stroke="#00D2FF" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="5 6"/>
            <polygon points="180,48 290,126 248,256 112,256 70,126" stroke="#FF5500" stroke-opacity="0.3" stroke-width="1"/>
          </svg>
        </div>

        <div class="relative z-10 flex h-full w-full items-end justify-center">
          <div class="pointer-events-none absolute bottom-0 left-[6%] z-10 h-[62%] w-[28%] opacity-45">${silhouetteSvg('#00D2FF')}</div>
          <div class="pointer-events-none absolute bottom-0 left-[18%] z-20 h-[76%] w-[34%] opacity-70">${silhouetteSvg('#FF5500')}</div>
          <div class="relative z-30 flex h-[92%] w-[44%] flex-col items-center justify-end">
            ${silhouetteSvg('#00D2FF')}
          </div>
          <div class="pointer-events-none absolute bottom-0 right-[18%] z-20 h-[76%] w-[34%] opacity-70">${silhouetteSvg('#FF5500')}</div>
          <div class="pointer-events-none absolute bottom-0 right-[6%] z-10 h-[62%] w-[28%] opacity-45">${silhouetteSvg('#00D2FF')}</div>
        </div>

        <!-- Bottom horizon seamless fade -->
        <div class="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28 bg-gradient-to-t from-[#080B11] via-[#080B11]/75 to-transparent"></div>
        <div class="absolute bottom-3 left-1/2 z-40 -translate-x-1/2 text-center">
          <p class="text-xs font-medium text-slate-300">Add member portraits &amp; serial order in Admin Panel → Hero &amp; Branding</p>
          <a href="#/members" class="mt-1 inline-block text-xs font-semibold text-[#00D2FF] hover:text-white">Open Members Directory →</a>
        </div>
      </div>
    `;
  }

  // Exact V-Pyramid Z-Depth Slots in Serial Order: [0]=#1 Center Front, [1]=#2 Left Mid, [2]=#3 Right Mid, [3]=#4 Far Left, [4]=#5 Far Right
  const slotStyles = [
    { pos: 'left-1/2 -translate-x-1/2 bottom-0 z-30 h-[94%] w-[48%] sm:w-[44%]', scale: 'hover:scale-[1.03]', dim: 'brightness-100', accent: '#00D2FF' },
    { pos: 'left-[13%] bottom-2 z-20 h-[78%] w-[38%] sm:w-[35%]', scale: 'hover:scale-[1.05] hover:z-40', dim: 'brightness-90 hover:brightness-105', accent: '#FF5500' },
    { pos: 'right-[13%] bottom-2 z-20 h-[78%] w-[38%] sm:w-[35%]', scale: 'hover:scale-[1.05] hover:z-40', dim: 'brightness-90 hover:brightness-105', accent: '#FF5500' },
    { pos: 'left-0 bottom-5 z-10 h-[66%] w-[32%] sm:w-[29%]', scale: 'hover:scale-[1.06] hover:z-40', dim: 'brightness-75 hover:brightness-105', accent: '#00D2FF' },
    { pos: 'right-0 bottom-5 z-10 h-[66%] w-[32%] sm:w-[29%]', scale: 'hover:scale-[1.06] hover:z-40', dim: 'brightness-75 hover:brightness-105', accent: '#00D2FF' },
  ];

  const figures = topFive
    .map((m, idx) => {
      const slot = slotStyles[idx];
      const hasImg = Boolean(m.avatarUrl && m.avatarUrl.trim());
      return `
        <button
          type="button"
          data-open-portfolio="${esc(m.portfolioSlug)}"
          class="group absolute ${slot.pos} ${slot.scale} flex flex-col items-center justify-end transition-all duration-300 focus:outline-none"
          aria-label="Open ${esc(m.displayName)}'s Portfolio"
        >
          ${
            hasImg
              ? `<img
                  src="${esc(m.avatarUrl)}"
                  alt="${esc(m.displayName)}"
                  referrerpolicy="no-referrer"
                  class="png-cutout-fade h-full w-full object-contain object-bottom ${slot.dim} transition-all duration-300 drop-shadow-[0_18px_32px_rgba(0,0,0,0.85)]"
                />`
              : `<div class="h-full w-full ${slot.dim} transition-all duration-300">${silhouetteSvg(slot.accent)}</div>`
          }
          <span class="pointer-events-none absolute bottom-10 left-1/2 z-50 -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-lg border border-white/15 bg-[#080B11]/95 px-3.5 py-2 text-center opacity-0 shadow-2xl backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <span class="block font-display text-xs font-bold text-white">${esc(m.displayName)}</span>
            <span class="block text-[11px] text-[#00D2FF]">${esc(m.roleTitle)}</span>
          </span>
        </button>
      `;
    })
    .join('');

  return `
    <div class="relative flex h-[390px] w-full items-end justify-center overflow-visible sm:h-[480px] lg:h-[520px]">
      <div class="pointer-events-none absolute inset-0 flex items-center justify-center opacity-40">
        <svg class="h-[360px] w-[360px] sm:h-[430px] sm:w-[430px]" viewBox="0 0 400 400" fill="none">
          <polygon points="200,16 360,108 360,292 200,384 40,292 40,108" stroke="#00D2FF" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="6 6"/>
          <polygon points="200,56 322,144 276,288 124,288 78,144" stroke="#FF5500" stroke-opacity="0.28" stroke-width="1"/>
        </svg>
      </div>
      <div class="pointer-events-none absolute bottom-2 left-1/2 h-24 w-[90%] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#00D2FF]/15 via-[#00D2FF]/25 to-[#FF5500]/15 blur-2xl"></div>
      ${figures}
      <div class="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28 bg-gradient-to-t from-[#080B11] via-[#080B11]/80 to-transparent"></div>
    </div>
  `;
}

// Renders the right-hand visual stage for any Hero Slide layoutStyle
function renderHeroSlideVisual(slide, members) {
  if (slide.layoutStyle === 'team-pyramid') {
    return renderHeroSquadFormation(members);
  }

  const hasPrimary = Boolean(slide.primaryImageUrl && slide.primaryImageUrl.trim());
  const hasSecondary = Boolean(slide.secondaryImageUrl && slide.secondaryImageUrl.trim());

  if (hasPrimary) {
    return `
      <div class="relative flex h-[380px] w-full items-center justify-center sm:h-[460px] lg:h-[500px]">
        <div class="hud-frame relative h-full w-full overflow-hidden rounded-2xl">
          <img
            src="${esc(slide.primaryImageUrl)}"
            alt="${esc(slide.headline)}"
            referrerpolicy="no-referrer"
            class="h-full w-full object-cover"
          />
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B11]/90 via-[#080B11]/20 to-transparent"></div>
          ${
            hasSecondary
              ? `<div class="absolute right-5 bottom-5 h-28 w-44 overflow-hidden rounded-xl border border-[#00D2FF]/40 bg-[#080B11]/90 shadow-2xl sm:h-36 sm:w-56">
                  <img src="${esc(slide.secondaryImageUrl)}" alt="Showcase detail" referrerpolicy="no-referrer" class="h-full w-full object-cover" />
                </div>`
              : ''
          }
          <div class="absolute bottom-5 left-5 max-w-xs">
            <p class="font-mono text-[11px] font-semibold text-[#00D2FF]">${esc(slide.kicker)}</p>
            <p class="mt-1 font-display text-sm font-bold text-white">${esc(slide.headline)}</p>
          </div>
        </div>
      </div>
    `;
  }

  // Clean high-tech graphic showcase when Admin hasn't uploaded a custom slide image yet
  const isProductsSlide = slide.layoutStyle === 'full-feature' || String(slide.ctaHref || '').includes('products');
  const cards = isProductsSlide
    ? [
        { num: '01', title: 'Canva Pro Team', meta: 'Own Email Invite · Brand Kits', accent: '#00D2FF', href: '#/products' },
        { num: '02', title: 'AI Pro Workspaces', meta: 'Flagship AI Tools · Fast Delivery', accent: '#FF5500', href: '#/products' },
        { num: '03', title: 'KLORIX In-House Utilities', meta: 'CV Maker · QR Studio · SEO Kit', accent: '#00D2FF', href: '#/tools' },
        { num: '04', title: 'KLORIX Wallet Checkout', meta: 'One Balance · Tracked in My Orders', accent: '#FF5500', href: '#/dashboard' },
      ]
    : [
        { num: '01', title: 'Digital Marketing & Ads', meta: 'Meta Ads · Google Ads · SEO & GA4', accent: '#00D2FF', href: '#/services' },
        { num: '02', title: 'Graphic Design & Identity', meta: 'Logos · Brand Systems · Social Packs', accent: '#FF5500', href: '#/services' },
        { num: '03', title: 'Video Editing & Motion', meta: 'Reels · Commercials · Color Grading', accent: '#00D2FF', href: '#/services' },
        { num: '04', title: 'Web Software & AI Bots', meta: 'Custom Sites · Dashboards · Python AI', accent: '#FF5500', href: '#/services' },
      ];

  return `
    <div class="relative flex min-h-[380px] w-full flex-col justify-center sm:min-h-[460px] lg:min-h-[500px]">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        ${cards
          .map(
            (c) => `
          <a href="${c.href}" class="hud-frame group rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1">
            <span class="font-mono text-xs font-bold tabular-nums" style="color:${c.accent}">${c.num}.</span>
            <h3 class="mt-3 font-display text-lg font-bold text-white group-hover:text-[#00D2FF]">${c.title}</h3>
            <p class="mt-1.5 text-xs leading-relaxed text-slate-400">${c.meta}</p>
          </a>
        `,
          )
          .join('')}
      </div>
    </div>
  `;
}

// ==================== 1. HOME PAGE ====================
export function renderHomeView(state) {
  const { siteConfig, heroSlides, heroSlideIndex, catalog, members, posts, user } = state;
  const slides = Array.isArray(heroSlides) && heroSlides.length > 0 ? heroSlides : [state.heroSlide];
  const safeIdx = ((heroSlideIndex || 0) % slides.length + slides.length) % slides.length;
  const activeSlide = slides[safeIdx];

  const services = catalog.filter((i) => i.itemType === 'service' && i.isActive !== false).slice(0, 3);
  const tools = catalog.filter((i) => i.itemType === 'tool' && i.isActive !== false).slice(0, 3);
  const products = catalog.filter((i) => i.itemType === 'digital-product' && i.isActive !== false).slice(0, 3);

  const headline = activeSlide.headline || 'Digital & Innovation Technology for the Future';
  const words = headline.split(' ');
  const splitIdx = Math.max(1, words.length - 2);
  const headMain = words.slice(0, splitIdx).join(' ');
  const headAccent = words.slice(splitIdx).join(' ');
  const primaryHref = activeSlide.ctaHref || '#/tools';
  const secondaryHref = primaryHref === '#/services' ? '#/tools' : '#/services';
  const secondaryLabel = primaryHref === '#/services' ? 'Explore Tools' : 'Explore Services';

  return `
    <!-- MULTI-SLIDE HERO SECTION -->
    <section id="hero-slider-section" class="relative overflow-hidden border-b border-white/[0.07] pt-28 pb-14 sm:pt-32 lg:pt-36 lg:pb-20">
      <div class="klorix-container relative z-10">
        <div class="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <!-- Left Copy -->
          <div class="lg:col-span-6">
            <p class="mb-4 text-xs font-semibold tracking-[0.22em] text-[#00D2FF]">
              ${esc(activeSlide.kicker || 'KLORIX TECH · DIGITAL AGENCY & INNOVATION LAB')}
            </p>
            <h1 class="font-display font-extrabold leading-[1.06] tracking-tight text-white" style="font-size: clamp(2.4rem, 4.4vw, 4.1rem); text-wrap: balance;">
              ${esc(headMain)}
              <span class="bg-gradient-to-r from-[#00D2FF] via-[#38BDF8] to-[#FF5500] bg-clip-text text-transparent">
                ${esc(headAccent)}
              </span>
            </h1>
            <p class="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              ${esc(activeSlide.description)}
            </p>

            <div class="mt-9 flex flex-wrap items-center gap-4">
              <a href="${esc(primaryHref)}" class="chamfer-btn inline-flex items-center gap-2.5 whitespace-nowrap bg-[#00D2FF] px-7 py-3.5 text-sm font-bold text-[#080B11] transition-all hover:bg-[#38DDFF] hover:shadow-[0_0_28px_rgba(0,210,255,0.32)]">
                <span>${esc(activeSlide.ctaLabel || 'Explore Tools')}</span>
                <i data-lucide="arrow-right" class="h-4 w-4"></i>
              </a>
              <a href="${secondaryHref}" class="chamfer-btn inline-flex items-center gap-2.5 whitespace-nowrap border border-white/20 bg-[#0D131F]/80 px-7 py-3.5 text-sm font-semibold text-white transition-all hover:border-[#FF5500] hover:text-[#FF5500]">
                <span>${secondaryLabel}</span>
              </a>
            </div>

            <div class="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
              <span>${esc(siteConfig.domain)}</span>
              <span aria-hidden="true">·</span>
              <span>${esc(siteConfig.contactLocation)}</span>
            </div>
          </div>

          <!-- Right: Active Slide Visual (Layered PNG Member Squad or Custom Admin Image Stage) -->
          <div class="lg:col-span-6">
            ${renderHeroSlideVisual(activeSlide, members)}
          </div>
        </div>

        <!-- Multi-Slide Navigation Bar (Shown when 2+ slides exist) -->
        ${
          slides.length > 1
            ? `
          <div class="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-5">
            <div class="flex flex-wrap items-center gap-2">
              ${slides
                .map(
                  (s, idx) => `
                <button
                  type="button"
                  data-hero-goto="${idx}"
                  class="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                    idx === safeIdx
                      ? 'border-[#00D2FF]/60 bg-[#00D2FF]/15 text-white'
                      : 'border-white/10 bg-[#0D131F]/60 text-slate-400 hover:border-white/25 hover:text-white'
                  }"
                >
                  <span class="font-mono tabular-nums ${idx === safeIdx ? 'text-[#00D2FF]' : 'text-slate-500'}">0${idx + 1}</span>
                  <span class="hidden max-w-[170px] truncate sm:inline">${esc(s.headline)}</span>
                </button>
              `,
                )
                .join('')}
            </div>

            <div class="flex items-center gap-2">
              <button type="button" id="btn-hero-prev" aria-label="Previous slide" class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0D131F]/80 text-slate-200 transition-colors hover:border-[#00D2FF] hover:text-[#00D2FF]">
                <i data-lucide="chevron-left" class="h-4 w-4"></i>
              </button>
              <span class="px-1 font-mono text-xs tabular-nums text-slate-400">0${safeIdx + 1} / 0${slides.length}</span>
              <button type="button" id="btn-hero-next" aria-label="Next slide" class="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0D131F]/80 text-slate-200 transition-colors hover:border-[#00D2FF] hover:text-[#00D2FF]">
                <i data-lucide="chevron-right" class="h-4 w-4"></i>
              </button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    </section>

    <!-- KLORIX MEANING / ACRONYM PILLARS -->
    <section class="border-b border-white/[0.07] bg-[#0B101A]/60 py-16 sm:py-20">
      <div class="klorix-container">
        <div class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">BRAND PHILOSOPHY</p>
            <h2 class="mt-2 font-display text-2xl font-bold text-white sm:text-4xl">The Meaning of KLORIX</h2>
          </div>
          <p class="max-w-lg text-sm text-slate-400">
            ${esc(siteConfig.tagline)}
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          ${[
            ['K', 'Knowledge', 'Structured expertise in marketing, design, software, and AI.', '#00D2FF'],
            ['L', 'Logic', 'Clean engineering discipline and dependable production systems.', '#00D2FF'],
            ['O', 'Optimization', 'Conversion-focused campaigns, fast interfaces, and real ROI.', '#00D2FF'],
            ['R', 'Research', 'Continuous R&D across audience analytics, AI, and hardware.', '#FF5500'],
            ['I', 'Innovation', 'Turning bold creative ideas into scalable digital products.', '#FF5500'],
            ['X', 'eXperience', 'Clear, human-centered interfaces on every device screen.', '#FF5500'],
          ]
            .map(
              ([ltr, word, desc, clr]) => `
            <article class="rounded-xl border border-white/[0.07] bg-[#0D131F]/80 p-5 transition-colors hover:border-white/20">
              <span class="font-display text-3xl font-extrabold" style="color:${clr}">${ltr}</span>
              <h3 class="mt-2 font-display text-base font-bold text-white">${word}</h3>
              <p class="mt-1.5 text-xs leading-relaxed text-slate-400">${desc}</p>
            </article>
          `,
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- THREE SEPARATE OFFERING PILLARS OVERVIEW (Services | Tools | Digital Products) -->
    <section class="border-b border-white/[0.07] py-20 sm:py-24">
      <div class="klorix-container space-y-16">
        <!-- 1. Services Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">AGENCY SERVICES</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">Digital Marketing, Graphic Design &amp; Video Editing</h2>
            </div>
            <a href="#/services" class="text-sm font-semibold text-[#00D2FF] hover:text-white">View All Services →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${services.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>

        <!-- 2. Tools Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-[#FF5500]">KLORIX TOOLS</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">External Premium Platforms &amp; In-House Tools</h2>
            </div>
            <a href="#/tools" class="text-sm font-semibold text-[#FF5500] hover:text-orange-300">Open Full Tools Hub →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${tools.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>

        <!-- 3. Digital Products Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">DIGITAL PRODUCTS</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">Canva Pro, AI Pro &amp; Software Licenses</h2>
            </div>
            <a href="#/products" class="text-sm font-semibold text-[#00D2FF] hover:text-white">Browse All Products →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${products.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- DYNAMIC ADMIN-APPROVED MEMBERS SHOWCASE (ONLY shows real approved members!) -->
    <section class="border-b border-white/[0.07] bg-[#0B101A]/50 py-20">
      <div class="klorix-container">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">KLORIX MEMBERS</p>
            <h2 class="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">Verified Agency Roster</h2>
          </div>
          <a href="#/members" class="text-sm font-semibold text-[#00D2FF] hover:text-white">Open Members Page →</a>
        </div>

        ${
          members.length > 0
            ? `<div class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                ${members.slice(0, 8).map((m) => renderMemberCard(m)).join('')}
              </div>`
            : `<div class="mt-8 rounded-2xl border border-white/[0.08] bg-[#0D131F]/70 p-8 text-center">
                <p class="font-display text-lg font-bold text-white">Verified Members Appear Here Automatically</p>
                <p class="mx-auto mt-2 max-w-xl text-sm text-slate-400">
                  When users create an account and are promoted to Member from the KLORIX Admin Panel with their official post and portrait, they appear here with their own dynamic portfolio page.
                </p>
              </div>`
        }
      </div>
    </section>

    <!-- ADMIN ANNOUNCEMENTS & POSTS (Only rendered when Admin has published posts) -->
    ${
      posts.length > 0
        ? `
      <section class="border-b border-white/[0.07] py-16">
        <div class="klorix-container">
          <p class="text-xs font-semibold tracking-[0.2em] text-[#FF5500]">LATEST ANNOUNCEMENTS &amp; UPDATES</p>
          <h2 class="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">From the KLORIX Desk</h2>
          <div class="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${posts
              .slice(0, 3)
              .map(
                (p) => `
              <article class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-6">
                <p class="text-xs text-[#00D2FF]">${esc(p.category)} · ${esc(p.readTime || 'Update')}</p>
                <h3 class="mt-2 font-display text-lg font-bold text-white">${esc(p.title)}</h3>
                <p class="mt-2 text-sm leading-relaxed text-slate-400">${esc(p.summary || p.content)}</p>
                <p class="mt-4 text-xs text-slate-500">By ${esc(p.authorName || 'KLORIX Admin')}</p>
              </article>
            `,
              )
              .join('')}
          </div>
        </div>
      </section>
    `
        : ''
    }

    <!-- BOTTOM CONTACT FORM (Submits directly to Admin Panel Inquiries Inbox) -->
    <section id="contact-section" class="py-20">
      <div class="klorix-container">
        <div class="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">DIRECT DESK</p>
            <h2 class="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Send Us a Message</h2>
            <p class="mt-3 text-sm leading-relaxed text-slate-400">
              Every message submitted here goes straight into the KLORIX Admin Panel inbox so our team can respond promptly.
            </p>
            <div class="mt-7 space-y-3 text-sm text-slate-300">
              <p><span class="text-slate-500">Domain:</span> ${esc(siteConfig.domain)}</p>
              <p><span class="text-slate-500">Email:</span> <a href="mailto:${esc(siteConfig.contactEmail)}" class="text-[#00D2FF] hover:underline">${esc(siteConfig.contactEmail)}</a></p>
              <p><span class="text-slate-500">WhatsApp:</span> <a href="https://wa.me/8801838403958" target="_blank" rel="noopener noreferrer" class="text-[#FF5500] hover:underline">+880 1838 403958</a></p>
            </div>
          </div>

          <div class="lg:col-span-7">
            <form id="home-inquiry-form" class="hud-frame rounded-2xl p-6 sm:p-8" novalidate>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="block text-xs font-medium text-slate-300">Your Name</label>
                  <input id="inq-name" type="text" required maxlength="100" value="${esc(user?.displayName || '')}" placeholder="Full name" class="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00D2FF] focus:outline-none" />
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-300">Email Address</label>
                  <input id="inq-email" type="email" required maxlength="160" value="${esc(user?.email || '')}" placeholder="you@email.com" class="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00D2FF] focus:outline-none" />
                </div>
              </div>
              <div class="mt-4">
                <label class="block text-xs font-medium text-slate-300">Service / Subject</label>
                <select id="inq-service" class="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white focus:border-[#00D2FF] focus:outline-none">
                  <option value="Digital Marketing">Digital Marketing</option>
                  <option value="Graphic Design">Graphic Design</option>
                  <option value="Video Editing">Video Editing</option>
                  <option value="Tools & Digital Products">Tools &amp; Digital Products</option>
                  <option value="Custom Web / AI Project">Custom Web / AI Project</option>
                  <option value="Membership Inquiry">Membership Inquiry</option>
                </select>
              </div>
              <div class="mt-4">
                <label class="block text-xs font-medium text-slate-300">Message</label>
                <textarea id="inq-message" rows="4" required minlength="5" maxlength="1500" placeholder="Describe your requirements..." class="mt-1.5 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-[#00D2FF] focus:outline-none"></textarea>
              </div>
              <div id="inq-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
              <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span class="text-xs text-slate-500">${user ? 'Signed in — submits directly to Admin Panel.' : 'Sign in with Google to submit directly to Admin Panel.'}</span>
                <button type="submit" class="chamfer-btn bg-[#00D2FF] px-6 py-3 text-sm font-bold text-[#080B11] hover:bg-[#38DDFF]">
                  ${user ? 'Submit to Admin Desk' : 'Sign In & Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}

// Reusable Card for Services, Tools, and Digital Products
export function renderOfferingCard(item) {
  const isExternalTool =
    item.itemType === 'tool' &&
    (String(item.category || '').toLowerCase().includes('external') ||
      (item.actionUrl && item.actionUrl.startsWith('http') && Number(item.price || 0) === 0));
  const isBuiltInTool = item.actionUrl === 'builtin:cv' || item.actionUrl === 'builtin:qr';
  const priceText = Number(item.price || 0) > 0 ? `৳${Number(item.price).toLocaleString()}` : isExternalTool ? 'External Portal' : 'Free';
  const deliverables = (item.deliverables || []).slice(0, 4).map(esc).join(' · ');

  let actionHtml = '';
  if (isExternalTool) {
    actionHtml = `
      <a href="${esc(item.actionUrl || 'https://klorixtech.sites.bd')}" target="_blank" rel="noopener noreferrer"
         class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#00D2FF] hover:text-white">
        <span>Open External Tool</span>
        <i data-lucide="external-link" class="h-4 w-4"></i>
      </a>
    `;
  } else {
    actionHtml = `
      <div class="flex items-center gap-3">
        ${
          isBuiltInTool
            ? `<button type="button" data-launch-builtin="${esc(item.actionUrl)}" class="text-xs font-semibold text-slate-300 hover:text-[#00D2FF]">Try Live</button>`
            : ''
        }
        <button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-[#00D2FF] px-4 py-2 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF]">
          ${item.itemType === 'tool' ? 'Buy / Activate' : 'Order Now'}
        </button>
      </div>
    `;
  }

  return `
    <article class="hud-frame flex flex-col justify-between rounded-xl p-6 transition-transform duration-200 hover:-translate-y-1">
      <div>
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="font-medium ${isExternalTool || item.itemType === 'digital-product' ? 'text-[#FF5500]' : 'text-[#00D2FF]'}">${esc(item.category)}</span>
          <span class="font-mono font-semibold tabular-nums text-white">${priceText}${item.billingUnit && !isExternalTool ? ` / ${esc(item.billingUnit)}` : ''}</span>
        </div>
        <h3 class="mt-3 font-display text-lg font-bold text-white">${esc(item.title)}</h3>
        <p class="mt-2 text-sm leading-relaxed text-slate-400">${esc(item.description)}</p>
        ${deliverables ? `<p class="mt-4 text-xs text-slate-500">${deliverables}</p>` : ''}
      </div>
      <div class="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
        <span class="text-xs text-slate-500">${isExternalTool ? 'Separate domain & billing' : 'Tracked in My Orders'}</span>
        ${actionHtml}
      </div>
    </article>
  `;
}

// Reusable Member Card
export function renderMemberCard(m) {
  const hasImg = Boolean(m.avatarUrl && m.avatarUrl.trim());
  const skills = (m.skills || []).slice(0, 3).map(esc).join(' · ');
  return `
    <article
      role="button"
      tabindex="0"
      data-open-portfolio="${esc(m.portfolioSlug)}"
      class="group cursor-pointer overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0D131F] transition-all duration-200 hover:-translate-y-1 hover:border-[#00D2FF]/50"
    >
      <div class="relative flex h-56 items-end justify-center overflow-hidden bg-gradient-to-b from-[#111B2E] to-[#080B11] pt-4">
        ${
          hasImg
            ? `<img src="${esc(m.avatarUrl)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" class="png-cutout-fade h-full w-auto max-w-full object-contain object-bottom transition-transform duration-300 group-hover:scale-105" />`
            : `<div class="flex h-24 w-24 mb-10 items-center justify-center rounded-2xl border border-[#00D2FF]/30 bg-[#080B11] font-display text-2xl font-extrabold text-[#00D2FF]">${esc(initialsOf(m.displayName))}</div>`
        }
        <div class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0D131F] to-transparent"></div>
      </div>
      <div class="p-5">
        <p class="text-xs font-medium text-[#00D2FF]">${esc(m.roleTitle)}</p>
        <h3 class="mt-1 font-display text-lg font-bold text-white group-hover:text-[#00D2FF]">${esc(m.displayName)}</h3>
        <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">${esc(m.bio || `${m.department} Specialist at KLORIX TECH.`)}</p>
        <div class="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
          <span class="truncate text-slate-500">${skills || esc(m.department)}</span>
          <span class="ml-2 shrink-0 font-semibold text-[#FF5500]">Portfolio →</span>
        </div>
      </div>
    </article>
  `;
}

// ==================== 2. DEDICATED SERVICES PAGE ====================
export function renderServicesPage(state) {
  const services = state.catalog.filter((i) => i.itemType === 'service' && i.isActive !== false);
  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="hud-frame rounded-2xl p-8 sm:p-10">
          <p class="text-xs font-semibold tracking-[0.22em] text-[#00D2FF]">KLORIX AGENCY SERVICES</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Digital Marketing, Graphic Design &amp; Video Editing
          </h1>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Order any agency service directly using your KLORIX Wallet. Every placed order appears live in your Dashboard's My Orders section.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          ${
            services.length
              ? services.map((item) => renderOfferingCard(item)).join('')
              : '<p class="col-span-full text-sm text-slate-400">No active services published yet.</p>'
          }
        </div>
      </div>
    </section>
  `;
}

// ==================== 3. DEDICATED TOOLS PAGE (Editable Banner + External Premium + In-House Wallet) ====================
export function renderToolsPage(state) {
  const { toolsBanner, catalog } = state;
  const allTools = catalog.filter((i) => i.itemType === 'tool' && i.isActive !== false);
  const externalTools = allTools.filter(
    (t) =>
      String(t.category || '').toLowerCase().includes('external') ||
      (t.actionUrl && t.actionUrl.startsWith('http') && Number(t.price || 0) === 0),
  );
  const inHouseTools = allTools.filter((t) => !externalTools.includes(t));

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <!-- Admin-Controllable Tools Banner -->
        <div class="hud-frame relative overflow-hidden rounded-2xl p-8 sm:p-12">
          ${
            toolsBanner.primaryImageUrl
              ? `<img src="${esc(toolsBanner.primaryImageUrl)}" alt="Tools Banner" referrerpolicy="no-referrer" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />`
              : ''
          }
          <div class="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p class="text-xs font-semibold tracking-[0.22em] text-[#00D2FF]">${esc(toolsBanner.kicker || 'KLORIX TOOLS ECOSYSTEM')}</p>
              <h1 class="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">
                ${esc(toolsBanner.headline || 'Premium External Platforms & In-House Utilities')}
              </h1>
              <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                ${esc(toolsBanner.description)}
              </p>
            </div>
            <a href="#/dashboard" class="chamfer-btn shrink-0 whitespace-nowrap bg-[#FF5500] px-6 py-3 text-sm font-bold text-white hover:bg-orange-500">
              ${esc(toolsBanner.ctaLabel || 'Recharge Wallet')}
            </a>
          </div>
        </div>

        <!-- Section 1: External Premium Tools (Separate Domain / Account / Payment) -->
        <div class="mt-14">
          <div class="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h2 class="font-display text-xl font-bold text-white sm:text-2xl">01. External Premium Tools</h2>
              <p class="mt-1 text-xs text-slate-400">Hosted on dedicated external domains with separate account registration &amp; payment systems.</p>
            </div>
            <span class="text-xs font-medium text-[#FF5500]">Standalone Domains</span>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            ${
              externalTools.length
                ? externalTools.map((t) => renderOfferingCard(t)).join('')
                : '<p class="col-span-full text-sm text-slate-400">Add external tools from the Admin Panel.</p>'
            }
          </div>
        </div>

        <!-- Section 2: KLORIX In-House Tools (Buy with KLORIX Wallet Balance) -->
        <div class="mt-16">
          <div class="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h2 class="font-display text-xl font-bold text-white sm:text-2xl">02. KLORIX In-House Tools</h2>
              <p class="mt-1 text-xs text-slate-400">Recharge your KLORIX Wallet and activate tools for days or months directly from your account.</p>
            </div>
            <a href="#/dashboard" class="text-xs font-semibold text-[#00D2FF] hover:text-white">Check Wallet Balance →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            ${
              inHouseTools.length
                ? inHouseTools.map((t) => renderOfferingCard(t)).join('')
                : '<p class="col-span-full text-sm text-slate-400">Add in-house tools from the Admin Panel.</p>'
            }
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 4. DEDICATED DIGITAL PRODUCTS PAGE (Canva, AI Pro, Software) ====================
export function renderProductsPage(state) {
  const products = state.catalog.filter((i) => i.itemType === 'digital-product' && i.isActive !== false);
  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="hud-frame rounded-2xl p-8 sm:p-10">
          <p class="text-xs font-semibold tracking-[0.22em] text-[#FF5500]">KLORIX DIGITAL STORE</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">
            Canva Pro, AI Pro &amp; Licensed Software
          </h1>
          <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Purchase genuine digital subscriptions and software licenses directly with your KLORIX Wallet balance and track fulfillment inside My Orders.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          ${
            products.length
              ? products.map((item) => renderOfferingCard(item)).join('')
              : '<p class="col-span-full text-sm text-slate-400">No digital products published yet.</p>'
          }
        </div>
      </div>
    </section>
  `;
}

// ==================== 5. DEDICATED MEMBERS PAGE (Real Admin-Approved Members Only) ====================
export function renderMembersPage(state) {
  const { members, isAdmin } = state;
  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.22em] text-[#00D2FF]">KLORIX OFFICIAL ROSTER</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold text-white sm:text-5xl">Our Team &amp; Members</h1>
            <p class="mt-2 max-w-2xl text-sm text-slate-400">
              Select any KLORIX member below to view their custom interactive portfolio page.
            </p>
          </div>
          ${
            isAdmin
              ? `<a href="#/admin" class="chamfer-btn bg-[#FF5500] px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Manage Members in Admin Panel</a>`
              : ''
          }
        </div>

        ${
          members.length > 0
            ? `<div class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                ${members.map((m) => renderMemberCard(m)).join('')}
              </div>`
            : `<div class="mt-12 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-12 text-center">
                <h2 class="font-display text-xl font-bold text-white">No Members Published Yet</h2>
                <p class="mx-auto mt-2 max-w-lg text-sm text-slate-400">
                  Registered users appear here as soon as the KLORIX Admin promotes them to Member and sets their official post.
                </p>
              </div>`
        }
      </div>
    </section>
  `;
}

// ==================== 6. DEDICATED CERTIFICATES VERIFICATION PAGE (Student ID Verification Only) ====================
export function renderCertificatesPage(state) {
  const { certificates, certQuery, certVerifiedSubmitted } = state;
  const rawQuery = String(certQuery || '').trim();
  const normalized = rawQuery.toLowerCase();
  const matched =
    certVerifiedSubmitted && normalized
      ? certificates.find((c) => String(c.certificateCode || '').trim().toLowerCase() === normalized)
      : null;

  let resultHtml = '';
  if (certVerifiedSubmitted && rawQuery) {
    if (matched) {
      resultHtml = `
        <div class="mx-auto mt-8 max-w-2xl rounded-2xl border border-emerald-500/40 bg-[#0D131F] p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div class="flex items-center gap-2.5 text-emerald-400">
              <i data-lucide="badge-check" class="h-5 w-5"></i>
              <span class="font-display text-base font-bold">Verified · Registered in KLORIX TECH Official Records</span>
            </div>
            <span class="font-mono text-xs font-bold text-[#00D2FF]">${esc(matched.certificateCode)}</span>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <p class="text-xs text-slate-500">Student Name</p>
              <p class="mt-1 font-display text-lg font-bold text-white">${esc(matched.studentName)}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">Course / Program</p>
              <p class="mt-1 font-semibold text-slate-200">${esc(matched.courseTitle)}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">Achievement / Grade</p>
              <p class="mt-1 font-semibold text-[#FF5500]">${esc(matched.grade)}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500">Issue Date &amp; Instructor</p>
              <p class="mt-1 text-slate-300">${esc(matched.issueDate)} · ${esc(matched.instructorName || 'Tahasin Ahammed')}</p>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <span class="text-xs text-slate-400">Authentic credential confirmed on klorixtech.sites.bd</span>
            <button type="button" data-view-cert="${esc(matched.certificateCode)}" class="chamfer-btn bg-[#00D2FF] px-5 py-2.5 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF]">
              View &amp; Print Certificate →
            </button>
          </div>
        </div>
      `;
    } else {
      resultHtml = `
        <div class="mx-auto mt-8 max-w-2xl rounded-2xl border border-rose-500/40 bg-rose-950/20 p-6 sm:p-8">
          <div class="flex items-center gap-2.5 text-rose-300">
            <i data-lucide="shield-alert" class="h-5 w-5"></i>
            <span class="font-display text-base font-bold">Not Verified · No Record Found</span>
          </div>
          <p class="mt-2 text-sm text-slate-300">
            No active KLORIX TECH certificate was found for Student ID <span class="font-mono font-semibold text-white">${esc(rawQuery)}</span>. Please check the exact Student ID and try again.
          </p>
        </div>
      `;
    }
  }

  return `
    <section class="pt-32 pb-28">
      <div class="klorix-container">
        <div class="hud-frame mx-auto max-w-2xl rounded-2xl p-8 text-center sm:p-12">
          <p class="text-xs font-semibold tracking-[0.22em] text-[#00D2FF]">KLORIX CREDENTIAL VERIFICATION</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">Verify Student Certificate</h1>
          <p class="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-300">
            Enter your official Student ID / Certificate ID below to verify whether the credential exists in KLORIX TECH official records.
          </p>

          <form id="cert-verify-form" class="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:flex-row">
            <input
              id="cert-page-search"
              type="text"
              required
              autocomplete="off"
              value="${esc(certQuery || '')}"
              placeholder="Enter Student ID (e.g. KLX-2026-DM01)"
              class="w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3.5 font-mono text-sm text-white placeholder-slate-500 focus:border-[#00D2FF] focus:outline-none"
            />
            <button id="btn-cert-search" type="submit" class="chamfer-btn shrink-0 whitespace-nowrap bg-[#00D2FF] px-7 py-3.5 text-sm font-bold text-[#080B11] hover:bg-[#38DDFF]">
              Verify ID
            </button>
          </form>
        </div>

        ${resultHtml}
      </div>
    </section>
  `;
}

// ==================== 7. FULL MEMBER PORTFOLIO PAGE (Faithful index__2__ab1fc172.html Theme) ====================
export function renderMemberPortfolioView(state, member) {
  const { user, isAdmin, portfolioTheme } = state;
  const isLight = portfolioTheme === 'light';
  const canEdit = Boolean(user && (user.uid === member.uid || isAdmin));
  const nameParts = String(member.displayName || 'KLORIX Member').trim().split(' ');
  const firstName = nameParts[0] || 'Member';
  const restName = nameParts.slice(1).join(' ');
  const shareUrl = `${window.location.origin}${window.location.pathname}#/portfolio/${encodeURIComponent(member.portfolioSlug)}`;

  const bg = isLight ? '#f5f0eb' : '#080808';
  const surface = isLight ? '#ffffff' : '#111111';
  const surface2 = isLight ? '#ede8e2' : '#181818';
  const text = isLight ? '#0f0f0f' : '#f0ece4';
  const dim = isLight ? '#555555' : '#949494';
  const border = isLight ? 'rgba(0,0,0,0.09)' : 'rgba(255,255,255,0.08)';

  const stats =
    Array.isArray(member.portfolioStats) && member.portfolioStats.length
      ? member.portfolioStats
      : [
          { value: '15+', label: 'Projects' },
          { value: '100%', label: 'Client Focus' },
          { value: 'KLORIX', label: 'Verified Member' },
        ];
  const skills = Array.isArray(member.skills) && member.skills.length ? member.skills : [member.department || 'Digital Innovation'];
  const projects = Array.isArray(member.portfolioProjects) ? member.portfolioProjects : [];
  const timeline = Array.isArray(member.portfolioTimeline) ? member.portfolioTimeline : [];
  const certs = Array.isArray(member.portfolioCerts) ? member.portfolioCerts : [];
  const langs = Array.isArray(member.languages) && member.languages.length ? member.languages : ['Bengali (Native)', 'English'];

  const socials = [
    ['GitHub', member.githubUrl],
    ['LinkedIn', member.linkedinUrl],
    ['Facebook', member.facebookUrl],
    ['Instagram', member.instagramUrl],
    ['Behance', member.behanceUrl],
    ['Fiverr', member.fiverrUrl],
    ['Upwork', member.upworkUrl],
    ['Website / Blog', member.portfolioUrl],
  ].filter(([, url]) => Boolean(url && String(url).trim()));

  return `
    <div id="member-portfolio-root" style="background:${bg}; color:${text}; min-height:100vh;" class="pt-20 transition-colors duration-300">
      <!-- Portfolio Sub-Toolbar -->
      <div style="background:${surface}; border-bottom:1px solid ${border};" class="sticky top-[74px] z-30">
        <div class="klorix-container flex flex-wrap items-center justify-between gap-3 py-3">
          <div class="flex items-center gap-4">
            <a href="#/members" style="color:${dim};" class="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[#ff5500]">
              <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i> Back to Members
            </a>
            <span style="color:${dim};" class="hidden text-xs sm:inline">/portfolio/${esc(member.portfolioSlug)}</span>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" id="btn-copy-portfolio-url" data-copy-url="${esc(shareUrl)}" style="border:1px solid ${border}; color:${text};" class="rounded-lg px-3 py-1.5 text-xs font-semibold hover:border-[#ff5500]">
              Copy Portfolio URL
            </button>
            <button type="button" id="btn-toggle-portfolio-theme" style="border:1px solid ${border}; color:${text};" class="rounded-lg px-3 py-1.5 text-xs font-semibold hover:border-[#ff5500]">
              ${isLight ? 'Dark Theme' : 'Light Theme'}
            </button>
            ${
              canEdit
                ? `<a href="#/studio" class="rounded-lg bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90">Edit My Portfolio</a>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- HERO (Exact Syne + #ff5500 + Floating Cutout PNG Fade Aesthetic from index__2__ab1fc172.html) -->
      <section class="relative overflow-hidden py-16 lg:py-20">
        <div class="klorix-container">
          <div class="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <p class="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#ff5500]">
                KLORIX TECH MEMBER · ${esc(member.department)}
              </p>
              <h1 style="font-family:'Syne','Outfit',sans-serif; font-size:clamp(2.8rem, 6.2vw, 5.4rem); line-height:0.92; letter-spacing:-0.03em;" class="font-extrabold">
                ${esc(firstName)}<br/>
                <span class="text-[#ff5500]">${esc(restName)}</span>
              </h1>
              <p class="mt-5 font-display text-lg font-semibold sm:text-xl" style="color:${dim};">
                ${esc(member.roleTitle)}
              </p>
              <p class="mt-6 max-w-xl text-sm leading-relaxed sm:text-base" style="color:${dim}; border-left:2px solid #ff5500; padding-left:16px;">
                ${esc(member.bio || `${member.displayName} is an official specialist at KLORIX TECH.`)}
              </p>

              <!-- Personal Quick Info Strip -->
              <div class="mt-8 flex flex-wrap gap-x-8 gap-y-4">
                <div>
                  <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Location</span>
                  <span class="font-display text-sm font-bold">${esc(member.location || 'Bangladesh')}</span>
                </div>
                ${
                  member.birthDate
                    ? `<div><span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Born</span><span class="font-display text-sm font-bold">${esc(member.birthDate)}</span></div>`
                    : ''
                }
                ${
                  member.bloodGroup
                    ? `<div><span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Blood</span><span class="font-display text-sm font-bold">${esc(member.bloodGroup)}</span></div>`
                    : ''
                }
                <div>
                  <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Official Post</span>
                  <span class="font-display text-sm font-bold text-[#ff5500]">${esc(member.roleTitle)}</span>
                </div>
              </div>

              <div class="mt-9 flex flex-wrap gap-3.5">
                <a href="#pf-projects" class="chamfer-btn bg-[#ff5500] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90">View My Work</a>
                ${
                  member.publicEmail
                    ? `<a href="mailto:${esc(member.publicEmail)}" style="border:1px solid ${border}; color:${text};" class="px-7 py-3.5 text-xs font-bold uppercase tracking-wider hover:border-[#ff5500] hover:text-[#ff5500]">Contact Me</a>`
                    : ''
                }
              </div>
            </div>

            <!-- Floating Cutout PNG Portrait (Exact fade mask from index__2__ab1fc172.html) -->
            <div class="flex justify-center lg:col-span-5 lg:justify-end">
              <div class="relative flex h-[380px] w-[320px] items-end justify-center sm:h-[460px] sm:w-[380px]">
                <div class="pointer-events-none absolute bottom-3 left-1/2 h-10 w-52 -translate-x-1/2 rounded-full bg-[#ff5500]/35 blur-2xl"></div>
                ${
                  member.avatarUrl
                    ? `<img src="${esc(member.avatarUrl)}" alt="${esc(member.displayName)}" referrerpolicy="no-referrer" class="png-cutout-fade h-full w-full object-contain object-bottom" />`
                    : `<div class="h-full w-full">${silhouetteSvg('#ff5500')}</div>`
                }
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- STATS COUNTER BAR -->
      <div style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};">
        <div class="klorix-container grid grid-cols-2 md:grid-cols-${Math.min(4, Math.max(2, stats.length))}">
          ${stats
            .map(
              (s) => `
            <div style="border-right:1px solid ${border};" class="py-6 text-center last:border-r-0">
              <span class="block font-display text-3xl font-extrabold text-[#ff5500] tabular-nums">${esc(s.value)}</span>
              <span class="mt-1 block font-mono text-[11px] uppercase tracking-widest" style="color:${dim};">${esc(s.label)}</span>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>

      <!-- SKILLS MARQUEE STRIP -->
      <div class="overflow-hidden bg-[#ff5500] py-3.5 text-white">
        <div class="klorix-container flex flex-wrap items-center justify-center gap-x-8 gap-y-2 font-display text-xs font-bold uppercase tracking-[0.2em]">
          ${skills.map((s) => `<span>★ ${esc(s)}</span>`).join('')}
        </div>
      </div>

      <!-- ABOUT & INFO GRID -->
      <section class="py-16 lg:py-20">
        <div class="klorix-container grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div class="lg:col-span-6">
            <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">About &amp; Profile</p>
            <h2 class="mt-2 font-display text-3xl font-extrabold">Background &amp; Expertise</h2>
            <p class="mt-4 text-sm leading-relaxed sm:text-base" style="color:${dim};">
              ${esc(member.bio || `${member.displayName} specializes in ${member.department} at KLORIX TECH.`)}
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              ${langs.map((l) => `<span style="border:1px solid ${border}; color:${dim};" class="px-3.5 py-1.5 text-xs">${esc(l)}</span>`).join('')}
            </div>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
            <div style="background:${surface}; border:1px solid ${border};" class="p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Email</span>
              <p class="mt-1 break-all font-display text-sm font-bold">${esc(member.publicEmail || 'klorixtech@gmail.com')}</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Phone</span>
              <p class="mt-1 font-display text-sm font-bold">${esc(member.publicPhone || 'Available on request')}</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Location</span>
              <p class="mt-1 font-display text-sm font-bold">${esc(member.location || 'Bangladesh')}</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">KLORIX Department</span>
              <p class="mt-1 font-display text-sm font-bold text-[#ff5500]">${esc(member.department)}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- SKILLS BARS -->
      <section style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};" class="py-16 lg:py-20">
        <div class="klorix-container">
          <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">Technical Stack</p>
          <h2 class="mt-2 font-display text-3xl font-extrabold">Core Skills</h2>
          <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            ${skills
              .map((sk, idx) => {
                const pct = Math.max(75, 96 - idx * 3);
                return `
                  <div>
                    <div class="mb-2 flex justify-between text-sm font-semibold">
                      <span>${esc(sk)}</span>
                      <span class="font-mono text-[#ff5500]">${pct}%</span>
                    </div>
                    <div style="background:${border};" class="h-[3px] w-full overflow-hidden">
                      <div style="width:${pct}%; background:#ff5500;" class="h-full"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </section>

      <!-- PROJECTS -->
      ${
        projects.length
          ? `
        <section id="pf-projects" class="py-16 lg:py-20">
          <div class="klorix-container">
            <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">Portfolio</p>
            <h2 class="mt-2 font-display text-3xl font-extrabold">Selected Works</h2>
            <div class="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              ${projects
                .map(
                  (p) => `
                <article style="background:${surface}; border:1px solid ${border};" class="p-6 transition-transform hover:-translate-y-1">
                  <span class="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff5500]">${esc(p.category || member.department)}</span>
                  <h3 class="mt-2 font-display text-lg font-bold">${esc(p.title)}</h3>
                  <p class="mt-2 text-xs leading-relaxed" style="color:${dim};">${esc(p.description)}</p>
                  ${
                    p.link
                      ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer" class="mt-4 inline-block font-mono text-xs font-bold uppercase tracking-wider text-[#ff5500] hover:underline">View Project →</a>`
                      : ''
                  }
                </article>
              `,
                )
                .join('')}
            </div>
          </div>
        </section>
      `
          : ''
      }

      <!-- TIMELINE & CERTIFICATIONS -->
      ${
        timeline.length || certs.length
          ? `
        <section style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};" class="py-16 lg:py-20">
          <div class="klorix-container grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">Journey</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold">Career Timeline</h2>
              <div class="mt-8 space-y-6 border-l pl-6" style="border-color:${border};">
                ${timeline
                  .map(
                    (t) => `
                  <div>
                    <span class="font-mono text-xs font-bold text-[#ff5500]">${esc(t.year)}</span>
                    <h3 class="mt-1 font-display text-lg font-bold">${esc(t.title)}</h3>
                    <p class="text-xs font-medium" style="color:${dim};">${esc(t.org)}</p>
                    ${t.description ? `<p class="mt-1.5 text-xs leading-relaxed" style="color:${dim};">${esc(t.description)}</p>` : ''}
                  </div>
                `,
                  )
                  .join('')}
              </div>
            </div>
            <div class="lg:col-span-5">
              <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">Achievements</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold">Certifications</h2>
              <div class="mt-8 space-y-3">
                ${certs
                  .map(
                    (c) => `
                  <div style="background:${surface2}; border:1px solid ${border};" class="flex items-start justify-between gap-4 p-4">
                    <div>
                      <h4 class="font-display text-sm font-bold">${esc(c.title)}</h4>
                      <p class="mt-0.5 text-xs" style="color:${dim};">${esc(c.issuer)}</p>
                    </div>
                    <span class="font-mono text-xs font-bold text-[#ff5500]">${esc(c.year)}</span>
                  </div>
                `,
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </section>
      `
          : ''
      }

      <!-- ONLINE PRESENCE -->
      ${
        socials.length
          ? `
        <section class="py-16">
          <div class="klorix-container">
            <p class="font-mono text-xs uppercase tracking-[0.22em] text-[#ff5500]">Online Presence</p>
            <h2 class="mt-2 font-display text-3xl font-extrabold">Connect Online</h2>
            <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              ${socials
                .map(
                  ([label, url]) => `
                <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="background:${surface}; border:1px solid ${border};" class="p-5 text-center transition-colors hover:border-[#ff5500]">
                  <span class="block font-display text-sm font-bold">${esc(label)}</span>
                  <span class="mt-1 block truncate font-mono text-[11px] text-[#ff5500]">Open Profile ↗</span>
                </a>
              `,
                )
                .join('')}
            </div>
          </div>
        </section>
      `
          : ''
      }
    </div>
  `;
}
