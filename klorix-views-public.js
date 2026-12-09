// KLORIX TECH — Public Pages, Products Storefront, Legal Pages & Full-Scale Member Portfolio Renderer
// Supports Crisp Light Professional Theme (default) + Deep-Tech Sapphire Navy Dark Theme seamlessly.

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

// Per-Section Patterned Medium-Intensity PCB Circuit Traces (Explicitly Routed Around Text Zones — Crisp on Both Desktop & Mobile)
function renderSectionCircuit(variant = 'hero') {
  const templates = {
    hero: `
      <!-- DESKTOP HERO PATTERNED PCB LAYER (Left Text Corridor x=72..930, y=92..650 Stays 100% Clear!) -->
      <svg class="hidden h-full w-full lg:block" style="opacity: var(--kx-circuit-opacity);" viewBox="0 0 1920 760" preserveAspectRatio="xMidYMid slice" fill="none">
        <!-- 1. Top Perimeter Dual Patterned Bus (Above Headline & Portraits) -->
        <path d="M0 24 H240 L272 56 H680 L712 24 H1310 L1342 56 H1740 L1772 24 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M0 24 H240 L272 56 H680 L712 24 H1310 L1342 56 H1740 L1772 24 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.88" stroke-width="1.8" class="signal-flow-long" />

        <path d="M0 44 H206 L238 76 H638 L670 44 H1270 L1302 76 H1704 L1736 44 H1920" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.24" stroke-width="1.05" />
        <path d="M0 44 H206 L238 76 H638 L670 44 H1270 L1302 76 H1704 L1736 44 H1920" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.72" stroke-width="1.5" class="signal-flow-rev" style="animation-delay: -1.8s;" />

        <circle cx="272" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" />
        <circle cx="680" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" />
        <circle cx="1342" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.6" class="via-pulse" style="animation-delay: -1.1s;" />
        <circle cx="1740" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" />

        <!-- 2. Outer Far-Left Margin Rail (Strictly Outside Left Text Column) -->
        <path d="M18 68 V210 L42 234 V490 L18 514 V684" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.3" stroke-width="1.2" />
        <path d="M18 68 V210 L42 234 V490 L18 514 V684" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-med" style="animation-delay: -0.9s;" />
        <circle cx="42" cy="234" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />
        <circle cx="42" cy="490" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />

        <!-- 3. Right-Half Structured PCB Matrix Behind Portrait Stage (x=960..1920) -->
        <path d="M978 134 H1148 L1194 88 H1654 L1700 134 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M978 134 H1148 L1194 88 H1654 L1700 134 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.85" class="signal-flow-fast" />
        <circle cx="978" cy="134" r="3.6" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" />
        <circle cx="1654" cy="88" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.6" />

        <path d="M1012 292 H1164 L1206 250 H1644 L1686 292 H1920" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.26" stroke-width="1.15" />
        <path d="M1012 292 H1164 L1206 250 H1644 L1686 292 H1920" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.78" stroke-width="1.65" class="signal-flow-rev" style="animation-delay: -2.4s;" />
        <circle cx="1012" cy="292" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />

        <path d="M986 520 H1144 L1182 482 H1682 L1720 520 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.28" stroke-width="1.15" />
        <path d="M986 520 H1144 L1182 482 H1682 L1720 520 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.7" class="signal-flow-med" style="animation-delay: -3.1s;" />
        <circle cx="986" cy="520" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" style="animation-delay: -1.6s;" />

        <!-- Right-Edge Vertical Connector Rail -->
        <path d="M1896 64 V246 L1874 268 V492 L1896 514 V686" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.28" stroke-width="1.2" />
        <path d="M1896 64 V246 L1874 268 V492 L1896 514 V686" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.78" stroke-width="1.65" class="signal-flow-fast" style="animation-delay: -1.4s;" />

        <!-- 4. Bottom Horizon Dual Patterned Bus (Below Buttons & Portraits) -->
        <path d="M0 716 H290 L328 678 H830 L868 716 H1480 L1518 678 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M0 716 H290 L328 678 H830 L868 716 H1480 L1518 678 H1920" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.8" class="signal-flow-long" style="animation-direction: reverse; animation-delay: -2.2s;" />

        <path d="M0 736 H252 L288 700 H794 L830 736 H1538 L1574 700 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.22" stroke-width="1.05" />
        <path d="M0 736 H252 L288 700 H794 L830 736 H1538 L1574 700 H1920" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.74" stroke-width="1.5" class="signal-flow-long" style="animation-delay: -4.1s;" />

        <circle cx="328" cy="678" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" style="animation-delay: -0.6s;" />
        <circle cx="830" cy="678" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.6" />
        <circle cx="1518" cy="678" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" style="animation-delay: -2.0s;" />
      </svg>

      <!-- MOBILE & TABLET HERO PATTERNED PCB LAYER (Headline y=48..154 & Body/Buttons y=396..672 Stay 100% Clear!) -->
      <svg class="block h-full w-full lg:hidden" style="opacity: calc(var(--kx-circuit-opacity) * 0.96);" viewBox="0 0 420 740" preserveAspectRatio="none" fill="none">
        <!-- Top Perimeter Patterned Bus (Above Kicker & Headline) -->
        <path d="M0 16 H94 L114 36 H306 L326 16 H420" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.38" stroke-width="1.35" />
        <path d="M0 16 H94 L114 36 H306 L326 16 H420" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.9" stroke-width="2" class="signal-flow-fast" />
        <circle cx="114" cy="36" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />
        <circle cx="306" cy="36" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" style="animation-delay: -1.4s;" />

        <!-- Outer Edge Micro-Rails Framing Mobile Viewport (Never Cross Text!) -->
        <path d="M8 46 V176 L18 186 V362 L8 372 V688" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.28" stroke-width="1.15" />
        <path d="M8 46 V176 L18 186 V362 L8 372 V688" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.78" stroke-width="1.65" class="signal-flow-med" style="animation-delay: -0.8s;" />
        <path d="M412 46 V176 L402 186 V362 L412 372 V688" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.26" stroke-width="1.15" />
        <path d="M412 46 V176 L402 186 V362 L412 372 V688" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.76" stroke-width="1.65" class="signal-flow-rev" style="animation-delay: -2.1s;" />

        <!-- Mid Portrait-Zone Patterned Traces (Behind Team Photos Only) -->
        <path d="M0 206 H78 L104 180 H316 L342 206 H420" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M0 206 H78 L104 180 H316 L342 206 H420" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.8" class="signal-flow-med" />
        <path d="M0 326 H86 L112 300 H308 L334 326 H420" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.2" />
        <path d="M0 326 H86 L112 300 H308 L334 326 H420" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.7" class="signal-flow-rev" style="animation-delay: -1.5s;" />
        <circle cx="78" cy="206" r="3" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.45" />
        <circle cx="342" cy="206" r="3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.45" />

        <!-- Bottom Perimeter Patterned Bus (Below Buttons) -->
        <path d="M0 718 H92 L114 696 H306 L328 718 H420" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.36" stroke-width="1.35" />
        <path d="M0 718 H92 L114 696 H306 L328 718 H420" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.85" stroke-width="1.9" class="signal-flow-rev" style="animation-delay: -0.9s;" />
        <circle cx="114" cy="696" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" />
        <circle cx="306" cy="696" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" />
      </svg>
    `,
    philosophy: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 1920 460" preserveAspectRatio="none" fill="none">
        <!-- Top Right-to-Left Edge Bus (Above Cards) -->
        <path d="M1920 24 H1420 L1384 60 H980" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M1920 24 H1420 L1384 60 H980" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-med" />
        <circle cx="980" cy="60" r="3.4" fill="var(--kx-bg-band)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />

        <!-- Bottom Left-to-Right Edge Bus (Below Cards) -->
        <path d="M0 434 H460 L496 398 H940" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
        <path d="M0 434 H460 L496 398 H940" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.7" class="signal-flow-rev" style="animation-delay: -1.4s;" />
        <circle cx="940" cy="398" r="3.4" fill="var(--kx-bg-band)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.6s;" />
      </svg>
    `,
    offerings: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.72);" viewBox="0 0 1920 1400" preserveAspectRatio="none" fill="none">
        <!-- Outer Left & Right Stepped PCB Bus Rails (Zero Collision With Cards or Text) -->
        <path d="M18 0 V360 L40 382 V880 L18 902 V1400" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.35" />
        <path d="M18 0 V360 L40 382 V880 L18 902 V1400" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.85" class="signal-flow-long" />
        <circle cx="40" cy="382" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />
        <circle cx="40" cy="880" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />

        <path d="M1902 0 V460 L1880 482 V980 L1902 1002 V1400" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.35" />
        <path d="M1902 0 V460 L1880 482 V980 L1902 1002 V1400" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.85" class="signal-flow-long" style="animation-direction: reverse; animation-delay: -2.6s;" />
        <circle cx="1880" cy="482" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" style="animation-delay: -1.1s;" />
        <circle cx="1880" cy="980" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" />

        <!-- Top Perimeter Subtle Bus -->
        <path d="M0 24 H340 L374 58 H640" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.28" stroke-width="1.2" />
        <path d="M0 24 H340 L374 58 H640" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.78" stroke-width="1.65" class="signal-flow-fast" />
        <circle cx="640" cy="58" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.45" />
      </svg>
    `,
    members: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 1920 620" preserveAspectRatio="none" fill="none">
        <path d="M0 28 H360 L396 64 H760" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M0 28 H360 L396 64 H760" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-fast" />
        <circle cx="760" cy="64" r="3.4" fill="var(--kx-bg-band)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />

        <path d="M1920 588 H1520 L1484 552 H1120" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
        <path d="M1920 588 H1520 L1484 552 H1120" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.75" class="signal-flow-rev" style="animation-delay: -1.7s;" />
        <circle cx="1120" cy="552" r="3.4" fill="var(--kx-bg-band)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.2s;" />
      </svg>
    `,
    announcements: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.75);" viewBox="0 0 1920 520" preserveAspectRatio="none" fill="none">
        <path d="M1920 32 H1540 L1504 68 H1180" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M1920 32 H1540 L1504 68 H1180" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-med" />
        <circle cx="1180" cy="68" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />

        <path d="M0 486 H320 L356 450 H640" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.28" stroke-width="1.2" />
        <path d="M0 486 H320 L356 450 H640" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.76" stroke-width="1.65" class="signal-flow-rev" />
        <circle cx="640" cy="450" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />
      </svg>
    `,
    contact: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 1920 620" preserveAspectRatio="none" fill="none">
        <path d="M1920 34 H1560 L1522 72 H1220" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M1920 34 H1560 L1522 72 H1220" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-fast" />
        <circle cx="1220" cy="72" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />

        <path d="M0 584 H340 L378 546 H720" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
        <path d="M0 584 H340 L378 546 H720" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.75" class="signal-flow-rev" style="animation-delay: -1.3s;" />
        <circle cx="720" cy="546" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -0.9s;" />
      </svg>
    `,
    banner: `
      <svg class="h-full w-full" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 1200 280" preserveAspectRatio="xMaxYMid slice" fill="none">
        <path d="M1200 34 H960 L922 72 H760" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M1200 34 H960 L922 72 H760" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-fast" />
        <circle cx="760" cy="72" r="3.4" fill="var(--kx-surface)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />

        <path d="M1200 218 H1010 L974 182 H830" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.2" />
        <path d="M1200 218 H1010 L974 182 H830" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.65" class="signal-flow-rev" style="animation-delay: -1.2s;" />
        <circle cx="830" cy="182" r="3.4" fill="var(--kx-surface)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />
      </svg>
    `,
  };

  return `
    <div class="kx-section-circuit pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      ${templates[variant] || templates.banner}
    </div>
  `;
}

// Auto-Adjusting High-Tech Circuit Visual Header for Tools & Services when Admin has not uploaded a custom image
function renderAutoTechVisual(item, isExternalTool) {
  const hay = `${item.title || ''} ${item.category || ''}`.toLowerCase();
  let iconName = 'cpu';
  if (hay.includes('qr')) iconName = 'qr-code';
  else if (hay.includes('cv') || hay.includes('resume')) iconName = 'file-text';
  else if (hay.includes('seo') || hay.includes('search')) iconName = 'search';
  else if (hay.includes('ai') || hay.includes('bot') || hay.includes('agent')) iconName = 'sparkles';
  else if (hay.includes('marketing') || hay.includes('ads') || hay.includes('growth')) iconName = 'trending-up';
  else if (hay.includes('graphic') || hay.includes('design') || hay.includes('brand')) iconName = 'palette';
  else if (hay.includes('video') || hay.includes('edit') || hay.includes('motion')) iconName = 'film';
  else if (hay.includes('web') || hay.includes('software') || hay.includes('code')) iconName = 'code-2';
  else if (isExternalTool) iconName = 'globe';
  else if (item.itemType === 'tool') iconName = 'wrench';

  const isTool = item.itemType === 'tool';
  const heightCls = isTool ? 'h-40' : 'h-32';
  const moduleTag = isExternalTool ? 'EXTERNAL NODE' : isTool ? 'KLORIX MODULE' : 'AGENCY SYSTEM';
  const primaryStroke = isExternalTool ? 'var(--kx-circuit-secondary)' : 'var(--kx-circuit-stroke)';
  const secondaryStroke = isExternalTool ? 'var(--kx-circuit-stroke)' : 'var(--kx-circuit-secondary)';
  const iconTone = isExternalTool ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]';

  return `
    <a href="#/product/${encodeURIComponent(item.id)}" class="kx-card-alt group/vis relative block ${heightCls} w-full overflow-hidden border-b kx-border">
      <!-- Subtle Tech Radial Core Glow -->
      <div
        class="pointer-events-none absolute left-1/2 top-1/2 h-28 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-2xl transition-opacity duration-300 group-hover/vis:opacity-35"
        style="background: radial-gradient(circle, ${primaryStroke} 0%, transparent 72%);"
      ></div>
      <!-- Animated PCB Circuit Traces Converging Into the Tool/Service Processor Core -->
      <svg class="kx-section-circuit pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 420 160" preserveAspectRatio="xMidYMid slice" fill="none">
        <!-- Left Converging Traces -->
        <path d="M0 36 H88 L124 72 H172" stroke="${primaryStroke}" stroke-opacity="0.28" stroke-width="1.3" />
        <path d="M0 36 H88 L124 72 H172" stroke="${primaryStroke}" stroke-width="1.9" class="logo-signal-out" />
        <path d="M0 80 H172" stroke="${secondaryStroke}" stroke-opacity="0.22" stroke-width="1.15" />
        <path d="M0 80 H172" stroke="${secondaryStroke}" stroke-width="1.7" class="logo-signal-in" style="animation-delay: -1.1s;" />
        <path d="M0 124 H92 L128 88 H172" stroke="${primaryStroke}" stroke-opacity="0.24" stroke-width="1.2" />
        <circle cx="88" cy="36" r="2.6" fill="${primaryStroke}" fill-opacity="0.7" />
        <circle cx="92" cy="124" r="2.6" fill="${secondaryStroke}" fill-opacity="0.7" />

        <!-- Right Radiating Traces -->
        <path d="M248 72 H296 L332 36 H420" stroke="${primaryStroke}" stroke-opacity="0.28" stroke-width="1.3" />
        <path d="M248 72 H296 L332 36 H420" stroke="${primaryStroke}" stroke-width="1.9" class="logo-signal-out" style="animation-delay: -0.7s;" />
        <path d="M248 80 H420" stroke="${secondaryStroke}" stroke-opacity="0.22" stroke-width="1.15" />
        <path d="M248 80 H420" stroke="${secondaryStroke}" stroke-width="1.7" class="logo-signal-out" style="animation-delay: -1.9s;" />
        <path d="M248 88 H292 L328 124 H420" stroke="${primaryStroke}" stroke-opacity="0.24" stroke-width="1.2" />
        <circle cx="332" cy="36" r="2.6" fill="${primaryStroke}" fill-opacity="0.7" />
        <circle cx="328" cy="124" r="2.6" fill="${secondaryStroke}" fill-opacity="0.7" />

        <!-- Top/Bottom Microchip Pin Ticks -->
        <path d="M210 0 V42" stroke="${primaryStroke}" stroke-opacity="0.2" stroke-width="1.1" stroke-dasharray="3 4" />
        <path d="M210 118 V160" stroke="${secondaryStroke}" stroke-opacity="0.2" stroke-width="1.1" stroke-dasharray="3 4" />
      </svg>

      <!-- Central Chamfered Microchip Core Node -->
      <div class="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
        <div class="kx-card chamfer-btn flex h-14 w-14 items-center justify-center border border-sky-500/35 shadow-lg transition-transform duration-300 group-hover/vis:scale-105 dark:border-[#00D2FF]/40">
          <i data-lucide="${iconName}" class="h-6 w-6 ${iconTone}"></i>
        </div>
        <span class="mt-2.5 font-mono text-[10px] font-bold tracking-[0.22em] ${iconTone}">${moduleTag}</span>
      </div>
    </a>
  `;
}

function silhouetteSvg(accent = '#0284c7') {
  const gid = `sil_${accent.replace(/[^a-z0-9]/gi, '')}_${Math.floor(Math.random() * 999)}`;
  return `
    <svg viewBox="0 0 220 300" fill="none" class="h-full w-full drop-shadow-[0_14px_24px_rgba(15,23,42,0.22)] dark:drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)]" aria-hidden="true">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.34" />
          <stop offset="55%" stop-color="#334155" stop-opacity="0.78" />
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
        </linearGradient>
      </defs>
      <circle cx="110" cy="72" r="38" fill="url(#${gid})" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5" />
      <path d="M32 290 C36 188, 66 134, 110 134 C154 134, 184 188, 188 290 Z" fill="url(#${gid})" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5" />
    </svg>
  `;
}

// Visual left-to-right Hero Stage slot definitions — supports 5, 6, 7, 8, 9+ members cleanly!
export const HERO_STAGE_SLOTS = [
  { key: 'left-far', order: 8, label: 'Left Far Wing', short: 'Left Wing (#8)', side: 'Left Far' },
  { key: 'left-edge', order: 6, label: 'Left Edge', short: 'Left Edge (#6)', side: 'Left Edge' },
  { key: 'left-outer', order: 4, label: 'Far Left', short: 'Far Left (#4)', side: 'Left Outer' },
  { key: 'left-inner', order: 2, label: 'Left Side', short: 'Left Side (#2)', side: 'Left Inner' },
  { key: 'center', order: 1, label: 'Center Front', short: 'Center (#1)', side: 'Center Front' },
  { key: 'right-inner', order: 3, label: 'Right Side', short: 'Right Side (#3)', side: 'Right Inner' },
  { key: 'right-outer', order: 5, label: 'Far Right', short: 'Far Right (#5)', side: 'Right Outer' },
  { key: 'right-edge', order: 7, label: 'Right Edge', short: 'Right Edge (#7)', side: 'Right Edge' },
  { key: 'right-far', order: 9, label: 'Right Far Wing', short: 'Right Wing (#9)', side: 'Right Far' },
];

const HERO_SLOT_PRIORITY = [
  'center',
  'left-inner',
  'right-inner',
  'left-outer',
  'right-outer',
  'left-edge',
  'right-edge',
  'left-far',
  'right-far',
];

export function resolveHeroSquadSlots(members = []) {
  const eligible = (members || [])
    .filter((m) => m.featured !== false && m.memberTier !== 'community')
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  const slots = {
    'left-far': null,
    'left-edge': null,
    'left-outer': null,
    'left-inner': null,
    center: null,
    'right-inner': null,
    'right-outer': null,
    'right-edge': null,
    'right-far': null,
  };
  const usedUids = new Set();
  let hasExplicitSlot = false;

  // Pass 1: Honor explicit slot choices set in Admin Hero Photo Studio
  for (const m of eligible) {
    const slotKey = m.heroSlot;
    if (slotKey && slotKey !== 'auto' && slotKey in slots && !slots[slotKey]) {
      slots[slotKey] = m;
      usedUids.add(m.uid);
      hasExplicitSlot = true;
    }
  }

  // Pass 2: Auto-fill remaining named slots in priority order (#1 Center -> #2 Left -> #3 Right -> ... -> #9 Right Far)
  for (const m of eligible) {
    if (usedUids.has(m.uid)) continue;
    const openKey = HERO_SLOT_PRIORITY.find((k) => !slots[k]);
    if (!openKey) break;
    slots[openKey] = m;
    usedUids.add(m.uid);
  }

  const activeList = HERO_SLOT_PRIORITY.map((k) => ({ slotKey: k, member: slots[k] })).filter((x) => Boolean(x.member));

  // Pass 3: Support 10+ members without ever dropping a featured Core Member!
  let extraIdx = 0;
  for (const m of eligible) {
    if (usedUids.has(m.uid)) continue;
    const side = extraIdx % 2 === 0 ? 'extra-left' : 'extra-right';
    activeList.push({ slotKey: `${side}-${Math.floor(extraIdx / 2) + 1}`, member: m });
    usedUids.add(m.uid);
    extraIdx += 1;
  }

  return { slots, activeList, hasExplicitSlot, eligible };
}

function buildMemberImgTransform(m) {
  const scale = Math.max(60, Math.min(140, Number(m.heroScale ?? 100))) / 100;
  const offY = Math.max(-40, Math.min(40, Number(m.heroOffsetY ?? 0)));
  const flipX = m.heroFlip ? -1 : 1;
  if (scale === 1 && offY === 0 && flipX === 1) return '';
  return `transform: translateY(${offY}px) scaleX(${flipX}) scale(${scale}); transform-origin: bottom center;`;
}

// Viewport-Safe Dynamic Slot Geometry — Scales Effortlessly From 1 Member to 6, 7, 8, 9+ Members on Both Mobile & Desktop!
function computeHeroSlotStyle(slotKey, totalCount, hasExplicitSlot) {
  // Compact centered layouts for 1–3 auto-placed members
  if (!hasExplicitSlot && totalCount === 1) {
    return { left: 50, bottom: 0, h: 94, w: 62, z: 40, dim: 'brightness-100', accent: '#0284c7' };
  }
  if (!hasExplicitSlot && totalCount === 2) {
    return slotKey === 'center'
      ? { left: 64, bottom: 0, h: 92, w: 50, z: 40, dim: 'brightness-100', accent: '#0284c7' }
      : { left: 34, bottom: 4, h: 82, w: 44, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' };
  }
  if (!hasExplicitSlot && totalCount === 3) {
    if (slotKey === 'center') return { left: 50, bottom: 0, h: 92, w: 43, z: 40, dim: 'brightness-100', accent: '#0284c7' };
    return slotKey === 'left-inner'
      ? { left: 21, bottom: 6, h: 78, w: 36, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' }
      : { left: 79, bottom: 6, h: 78, w: 36, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' };
  }

  // Dedicated balanced 6-member stage (3 Left + Center + 2 Right — cleanly fills 9%..89% with zero clipping!)
  if (totalCount === 6 && !hasExplicitSlot) {
    const map6 = {
      'left-edge': { left: 10, bottom: 13, h: 61, w: 26, z: 12, dim: 'brightness-90 hover:brightness-105', accent: '#ea580c' },
      'left-outer': { left: 24, bottom: 9, h: 69, w: 29, z: 20, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
      'left-inner': { left: 39, bottom: 5, h: 79, w: 33, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
      center: { left: 55, bottom: 0, h: 92, w: 38, z: 40, dim: 'brightness-100', accent: '#0284c7' },
      'right-inner': { left: 72, bottom: 5, h: 79, w: 33, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
      'right-outer': { left: 88, bottom: 10, h: 68, w: 28, z: 18, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
    };
    if (map6[slotKey]) return map6[slotKey];
  }

  // 7-member symmetric pyramid
  if (totalCount === 7 && !hasExplicitSlot) {
    const map7 = {
      'left-edge': { left: 9, bottom: 14, h: 59, w: 25, z: 12, dim: 'brightness-90 hover:brightness-105', accent: '#ea580c' },
      'left-outer': { left: 22, bottom: 10, h: 68, w: 28, z: 20, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
      'left-inner': { left: 35.5, bottom: 5, h: 78, w: 32, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
      center: { left: 50, bottom: 0, h: 92, w: 37, z: 40, dim: 'brightness-100', accent: '#0284c7' },
      'right-inner': { left: 64.5, bottom: 5, h: 78, w: 32, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
      'right-outer': { left: 78, bottom: 10, h: 68, w: 28, z: 20, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
      'right-edge': { left: 91, bottom: 14, h: 59, w: 25, z: 12, dim: 'brightness-90 hover:brightness-105', accent: '#ea580c' },
    };
    if (map7[slotKey]) return map7[slotKey];
  }

  // Full 9-slot (and 8/9+ / explicit slot) geometry — viewport-safe inside 7%..93%
  const isDense = totalCount >= 8;
  const fullMap = {
    'left-far': { left: 7, bottom: 17, h: 53, w: 23, z: 8, dim: 'brightness-85 hover:brightness-105', accent: '#0284c7' },
    'left-edge': { left: isDense ? 16.5 : 10, bottom: 14, h: isDense ? 60 : 61, w: isDense ? 25 : 26, z: 14, dim: 'brightness-90 hover:brightness-105', accent: '#ea580c' },
    'left-outer': { left: isDense ? 27 : 14, bottom: 10, h: isDense ? 68 : 68, w: isDense ? 27 : 29, z: 20, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
    'left-inner': { left: isDense ? 38 : 30, bottom: 5, h: 78, w: isDense ? 31 : 33, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
    center: { left: 50, bottom: 0, h: 92, w: isDense ? 36 : 39, z: 40, dim: 'brightness-100', accent: '#0284c7' },
    'right-inner': { left: isDense ? 62 : 70, bottom: 5, h: 78, w: isDense ? 31 : 33, z: 30, dim: 'brightness-95 hover:brightness-105', accent: '#ea580c' },
    'right-outer': { left: isDense ? 73 : 86, bottom: 10, h: isDense ? 68 : 68, w: isDense ? 27 : 29, z: 20, dim: 'brightness-92 hover:brightness-105', accent: '#0284c7' },
    'right-edge': { left: isDense ? 83.5 : 90, bottom: 14, h: isDense ? 60 : 61, w: isDense ? 25 : 26, z: 14, dim: 'brightness-90 hover:brightness-105', accent: '#ea580c' },
    'right-far': { left: 93, bottom: 17, h: 53, w: 23, z: 8, dim: 'brightness-85 hover:brightness-105', accent: '#0284c7' },
  };
  if (fullMap[slotKey]) return fullMap[slotKey];

  // Overflow 10th+ wing members
  const isLeftExtra = String(slotKey).startsWith('extra-left');
  const step = Number(String(slotKey).split('-').pop()) || 1;
  return {
    left: isLeftExtra ? Math.max(5, 8 - step * 1.5) : Math.min(95, 92 + step * 1.5),
    bottom: Math.min(22, 18 + step * 2),
    h: Math.max(46, 52 - step * 3),
    w: 21,
    z: Math.max(2, 6 - step),
    dim: 'brightness-85 hover:brightness-105',
    accent: isLeftExtra ? '#0284c7' : '#ea580c',
  };
}

// Dynamic Cutout PNG Squad Formation — Supports 1 to 12+ Members Cleanly on Mobile & Desktop!
function renderHeroSquadFormation(members) {
  const { activeList, hasExplicitSlot } = resolveHeroSquadSlots(members);

  if (activeList.length === 0) {
    return `
      <div class="relative flex h-[280px] w-full items-end justify-center overflow-visible sm:h-[420px] lg:h-[460px]">
        <div class="pointer-events-none absolute bottom-6 left-1/2 h-24 w-[86%] -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-sky-500/20 to-transparent blur-2xl"></div>
        <div class="kx-section-circuit pointer-events-none absolute inset-0 flex items-center justify-center opacity-85">
          <svg class="h-full w-full max-w-[540px]" viewBox="0 0 540 420" fill="none">
            <path d="M24 120 H130 L176 74 H364 L410 120 H516" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.4" />
            <path d="M24 120 H130 L176 74 H364 L410 120 H516" stroke="var(--kx-circuit-stroke)" stroke-width="2" class="signal-flow-fast" />
            <path d="M40 245 H148 L192 201 H348 L392 245 H500" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.3" />
            <path d="M40 245 H148 L192 201 H348 L392 245 H500" stroke="var(--kx-circuit-secondary)" stroke-width="1.9" class="signal-flow-rev" />
            <circle cx="24" cy="120" r="3.5" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" />
            <circle cx="516" cy="120" r="3.5" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" />
            <circle cx="40" cy="245" r="3.5" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.6" />
            <circle cx="500" cy="245" r="3.5" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.6" class="via-pulse" />
          </svg>
        </div>

        <div class="relative z-10 flex h-full w-full items-end justify-center">
          <div class="pointer-events-none absolute bottom-6 left-[2%] z-10 h-[66%] w-[32%] opacity-45">${silhouetteSvg('#0284c7')}</div>
          <div class="pointer-events-none absolute bottom-4 left-[15%] z-20 h-[78%] w-[34%] opacity-70">${silhouetteSvg('#ea580c')}</div>
          <div class="relative z-30 flex h-[92%] w-[42%] flex-col items-center justify-end">${silhouetteSvg('#0284c7')}</div>
          <div class="pointer-events-none absolute bottom-4 right-[15%] z-20 h-[78%] w-[34%] opacity-70">${silhouetteSvg('#ea580c')}</div>
          <div class="pointer-events-none absolute bottom-6 right-[2%] z-10 h-[66%] w-[32%] opacity-45">${silhouetteSvg('#0284c7')}</div>
        </div>

        <div class="kx-hero-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 z-30 h-28"></div>
        <div class="absolute bottom-3 left-1/2 z-40 -translate-x-1/2 text-center">
          <p class="text-xs font-medium kx-muted">Upload member portraits &amp; set positions in Admin Panel → Hero &amp; Branding</p>
          <a href="#/members" class="mt-1 inline-block text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Open Members Directory →</a>
        </div>
      </div>
    `;
  }

  const totalCount = activeList.length;
  const figures = activeList
    .map(({ slotKey, member: m }) => {
      const slot = computeHeroSlotStyle(slotKey, totalCount, hasExplicitSlot);
      const hasImg = Boolean(m.avatarUrl && m.avatarUrl.trim());
      const imgTransform = buildMemberImgTransform(m);
      const posStyle = `left:${slot.left}%; bottom:${slot.bottom}%; height:${slot.h}%; width:${slot.w}%; z-index:${slot.z};`;
      return `
        <button
          type="button"
          data-open-portfolio="${esc(m.portfolioSlug)}"
          style="${posStyle}"
          class="group absolute -translate-x-1/2 flex flex-col items-center justify-end transition-all duration-300 hover:z-50 hover:scale-[1.05] focus:z-50 focus:outline-none"
          aria-label="Open ${esc(m.displayName)}'s Portfolio"
        >
          ${
            hasImg
              ? `<img
                  src="${esc(m.avatarUrl)}"
                  alt="${esc(m.displayName)}"
                  referrerpolicy="no-referrer"
                  ${imgTransform ? `style="${imgTransform}"` : ''}
                  class="png-cutout-fade h-full w-full object-contain object-bottom ${slot.dim} transition-all duration-300 drop-shadow-[0_12px_22px_rgba(15,23,42,0.22)] dark:drop-shadow-[0_16px_30px_rgba(0,0,0,0.85)]"
                />`
              : `<div class="h-full w-full ${slot.dim} transition-all duration-300">${silhouetteSvg(slot.accent)}</div>`
          }
          <span class="kx-card pointer-events-none absolute bottom-6 left-1/2 z-50 -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-center opacity-0 shadow-xl backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 sm:bottom-10 sm:px-3.5 sm:py-2">
            <span class="block font-display text-[11px] font-bold kx-text sm:text-xs">${esc(m.displayName)}</span>
            <span class="block text-[10px] font-medium text-sky-600 dark:text-[#00D2FF] sm:text-[11px]">${esc(m.roleTitle)}</span>
          </span>
        </button>
      `;
    })
    .join('');

  return `
    <div class="relative -mx-2 flex h-[245px] w-[calc(100%+1rem)] items-end justify-center overflow-visible sm:mx-0 sm:h-[385px] sm:w-full lg:h-[510px] xl:h-[540px]">
      <!-- Patterned Medium-Intensity Symmetrical Circuit Diagram Behind Squad Portraits -->
      <div class="kx-section-circuit pointer-events-none absolute -inset-x-3 -top-3 bottom-0 flex items-center justify-center sm:-inset-x-6 sm:-top-4" style="opacity: var(--kx-circuit-opacity);">
        <svg class="h-full w-full" viewBox="0 0 840 500" preserveAspectRatio="xMidYMid meet" fill="none">
          <!-- Upper Arch Patterned PCB Rail -->
          <path d="M56 126 H208 L266 68 H574 L632 126 H784" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.35" />
          <path d="M56 126 H208 L266 68 H574 L632 126 H784" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.88" stroke-width="1.95" class="signal-flow-fast" />
          <circle cx="56" cy="126" r="3.6" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" />
          <circle cx="784" cy="126" r="3.6" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" style="animation-delay: -1.4s;" />

          <!-- Secondary Parallel Top Trace -->
          <path d="M98 148 H218 L272 94 H568 L622 148 H742" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.26" stroke-width="1.15" />
          <path d="M98 148 H218 L272 94 H568 L622 148 H742" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.65" class="signal-flow-rev" style="animation-delay: -0.9s;" />

          <!-- Top-Center Vertical Pin Nodes -->
          <path d="M266 68 V34" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
          <circle cx="266" cy="34" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />
          <path d="M420 68 V24" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.3" stroke-width="1.2" />
          <circle cx="420" cy="24" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" />
          <path d="M574 68 V34" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.36" stroke-width="1.25" />
          <circle cx="574" cy="34" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.8s;" />

          <!-- Mid-Shoulder Wide Patterned Bus -->
          <path d="M18 228 H172 L228 172 H612 L668 228 H822" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.28" stroke-width="1.25" />
          <path d="M18 228 H172 L228 172 H612 L668 228 H822" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.8" class="signal-flow-rev" style="animation-delay: -2.1s;" />
          <circle cx="18" cy="228" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" />
          <circle cx="822" cy="228" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" style="animation-delay: -0.7s;" />

          <!-- Lower Framing Bus Behind Outer Wings -->
          <path d="M32 326 H162 L204 284 H636 L678 326 H808" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.26" stroke-width="1.2" />
          <path d="M32 326 H162 L204 284 H636 L678 326 H808" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.8" stroke-width="1.75" class="signal-flow-med" style="animation-delay: -1.5s;" />
          <circle cx="32" cy="326" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.45" />
          <circle cx="808" cy="326" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.45" />

          <!-- Corner Accent Micro-Traces -->
          <path d="M44 58 H134" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.2" />
          <circle cx="134" cy="58" r="3" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.45" />
          <path d="M706 58 H796" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.38" stroke-width="1.2" />
          <circle cx="706" cy="58" r="3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.45" />
        </svg>
      </div>
      <div class="pointer-events-none absolute bottom-3 left-1/2 h-20 w-[86%] -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-500/12 via-sky-500/20 to-orange-500/12 blur-3xl sm:bottom-4 sm:h-24"></div>
      ${figures}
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
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent"></div>
          ${
            hasSecondary
              ? `<div class="absolute right-5 bottom-5 h-28 w-44 overflow-hidden rounded-xl border border-sky-400/50 bg-slate-950/90 shadow-2xl sm:h-36 sm:w-56">
                  <img src="${esc(slide.secondaryImageUrl)}" alt="Showcase detail" referrerpolicy="no-referrer" class="h-full w-full object-cover" />
                </div>`
              : ''
          }
          <div class="absolute bottom-5 left-5 max-w-xs">
            <p class="font-mono text-[11px] font-semibold text-sky-300">${esc(slide.kicker)}</p>
            <p class="mt-1 font-display text-sm font-bold text-white">${esc(slide.headline)}</p>
          </div>
        </div>
      </div>
    `;
  }

  const isProductsSlide = slide.layoutStyle === 'full-feature' || String(slide.ctaHref || '').includes('products');
  const cards = isProductsSlide
    ? [
        { num: '01', title: 'Canva Pro Team', meta: 'Own Email Invite · Brand Kits', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '#/products' },
        { num: '02', title: 'AI Pro Workspaces', meta: 'Flagship AI Tools · Fast Delivery', tone: 'text-orange-600 dark:text-[#FF5500]', href: '#/products' },
        { num: '03', title: 'KLORIX In-House Utilities', meta: 'CV Maker · QR Studio · SEO Kit', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '#/tools' },
        { num: '04', title: 'Wallet & Direct TrxID', meta: 'bKash / Nagad / Wallet Checkout', tone: 'text-orange-600 dark:text-[#FF5500]', href: '#/dashboard' },
      ]
    : [
        { num: '01', title: 'Digital Marketing & Ads', meta: 'Meta Ads · Google Ads · SEO & GA4', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '#/services' },
        { num: '02', title: 'Graphic Design & Identity', meta: 'Logos · Brand Systems · Social Packs', tone: 'text-orange-600 dark:text-[#FF5500]', href: '#/services' },
        { num: '03', title: 'Video Editing & Motion', meta: 'Reels · Commercials · Color Grading', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '#/services' },
        { num: '04', title: 'Web Software & AI Bots', meta: 'Custom Sites · Dashboards · Python AI', tone: 'text-orange-600 dark:text-[#FF5500]', href: '#/services' },
      ];

  return `
    <div class="relative flex min-h-[360px] w-full flex-col justify-center sm:min-h-[440px] lg:min-h-[480px]">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        ${cards
          .map(
            (c) => `
          <a href="${c.href}" class="hud-frame group rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1">
            <span class="font-mono text-xs font-bold tabular-nums ${c.tone}">${c.num}.</span>
            <h3 class="mt-3 font-display text-lg font-bold kx-text group-hover:text-sky-600 dark:group-hover:text-[#00D2FF]">${c.title}</h3>
            <p class="mt-1.5 text-xs leading-relaxed kx-muted">${c.meta}</p>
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
  const products = catalog.filter((i) => i.itemType === 'digital-product' && i.isActive !== false).slice(0, 5);

  const headline = activeSlide.headline || 'Digital & Innovation Technology for the Future';
  const words = headline.split(' ');
  const splitIdx = Math.max(1, words.length - 2);
  const headMain = words.slice(0, splitIdx).join(' ');
  const headAccent = words.slice(splitIdx).join(' ');
  const primaryHref = activeSlide.ctaHref || '#/tools';
  const secondaryHref = primaryHref === '#/services' ? '#/tools' : '#/services';
  const secondaryLabel = primaryHref === '#/services' ? 'Explore Tools' : 'Explore Services';

  return `
    <!-- MULTI-SLIDE HERO SECTION (Mobile: Headline -> Squad Portraits -> Description & 2-Col CTAs | Desktop: 2-Column Split) -->
    <section id="hero-slider-section" class="relative overflow-hidden border-b kx-border pt-20 pb-10 sm:pt-28 sm:pb-14 lg:pt-36 lg:pb-20">
      ${renderSectionCircuit('hero')}
      <div class="klorix-container relative z-10">
        <div class="grid grid-cols-1 items-center gap-y-5 sm:gap-y-6 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-5">
          <!-- Block 1: Eyebrow + Headline (Mobile Top, Desktop Left-Top) -->
          <div class="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end">
            <p class="mb-2.5 text-[11px] font-semibold tracking-[0.18em] text-sky-600 dark:text-[#00D2FF] sm:mb-3 sm:text-xs sm:tracking-[0.22em]">
              ${esc(activeSlide.kicker || 'KLORIX TECH · DIGITAL AGENCY & INNOVATION LAB')}
            </p>
            <h1 class="font-display font-extrabold leading-[1.06] tracking-tight kx-text" style="font-size: clamp(1.9rem, 4.35vw, 4.35rem); text-wrap: balance;">
              ${esc(headMain)}
              <span class="bg-gradient-to-r from-sky-600 via-sky-500 to-orange-500 bg-clip-text text-transparent dark:from-[#00D2FF] dark:via-[#38BDF8] dark:to-[#FF5500]">
                ${esc(headAccent)}
              </span>
            </h1>
          </div>

          <!-- Block 2: Squad Portraits / Active Visual (Mobile Right Below Headline, Desktop Right Spanning Both Rows) -->
          <div class="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:self-center">
            ${renderHeroSlideVisual(activeSlide, members)}
          </div>

          <!-- Block 3: Description + Action Buttons (Mobile Below Portraits, Desktop Left-Bottom) -->
          <div class="lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start">
            <p class="max-w-2xl text-[13.5px] leading-relaxed kx-muted sm:text-base lg:text-lg">
              ${esc(activeSlide.description)}
            </p>

            <div class="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
              <a href="${esc(primaryHref)}" class="chamfer-btn inline-flex items-center justify-center gap-2 whitespace-nowrap bg-sky-600 px-3.5 py-3 text-xs font-bold text-white transition-all hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF] sm:gap-2.5 sm:px-7 sm:py-3.5 sm:text-sm">
                <span>${esc(activeSlide.ctaLabel || 'Explore Tools')}</span>
                <i data-lucide="arrow-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4"></i>
              </a>
              <a href="${secondaryHref}" class="chamfer-btn kx-card inline-flex items-center justify-center gap-2 whitespace-nowrap px-3.5 py-3 text-xs font-semibold kx-text transition-all hover:border-orange-500 hover:text-orange-600 dark:hover:text-[#FF5500] sm:gap-2.5 sm:px-7 sm:py-3.5 sm:text-sm">
                <span>${secondaryLabel}</span>
              </a>
            </div>
          </div>
        </div>

        <!-- Multi-Slide Navigation Bar -->
        ${
          slides.length > 1
            ? `
          <div class="mt-7 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-4 sm:mt-10 sm:gap-4 sm:pt-5">
            <div class="flex flex-wrap items-center gap-2">
              ${slides
                .map(
                  (s, idx) => `
                <button
                  type="button"
                  data-hero-goto="${idx}"
                  class="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all sm:px-3.5 sm:py-2 ${
                    idx === safeIdx
                      ? 'border-sky-500/60 bg-sky-500/12 text-sky-700 dark:border-[#00D2FF]/60 dark:bg-[#00D2FF]/15 dark:text-white'
                      : 'kx-card kx-muted hover:border-sky-400 hover:text-sky-600 dark:hover:text-white'
                  }"
                >
                  <span class="font-mono tabular-nums ${idx === safeIdx ? 'text-sky-600 dark:text-[#00D2FF]' : 'kx-subtle'}">0${idx + 1}</span>
                  <span class="hidden max-w-[170px] truncate sm:inline">${esc(s.headline)}</span>
                </button>
              `,
                )
                .join('')}
            </div>

            <div class="flex items-center gap-2">
              <button type="button" id="btn-hero-prev" aria-label="Previous slide" class="kx-card flex h-8 w-8 items-center justify-center rounded-lg kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF] sm:h-9 sm:w-9">
                <i data-lucide="chevron-left" class="h-4 w-4"></i>
              </button>
              <span class="px-1 font-mono text-xs tabular-nums kx-subtle">0${safeIdx + 1} / 0${slides.length}</span>
              <button type="button" id="btn-hero-next" aria-label="Next slide" class="kx-card flex h-8 w-8 items-center justify-center rounded-lg kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF] sm:h-9 sm:w-9">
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
    <section class="kx-band relative overflow-hidden border-b kx-border py-14 sm:py-20">
      ${renderSectionCircuit('philosophy')}
      <div class="klorix-container relative z-10">
        <div class="flex flex-col justify-between gap-3 md:flex-row md:items-end md:gap-4">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">BRAND PHILOSOPHY</p>
            <h2 class="mt-2 font-display text-2xl font-bold kx-text sm:text-4xl">The Meaning of KLORIX</h2>
          </div>
          <p class="max-w-lg text-xs kx-muted sm:text-sm">
            ${esc(siteConfig.tagline)}
          </p>
        </div>

        <div class="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-6">
          ${[
            ['K', 'Knowledge', 'Structured expertise in marketing, design, software, and AI.', 'text-sky-600 dark:text-[#00D2FF]'],
            ['L', 'Logic', 'Clean engineering discipline and dependable production systems.', 'text-sky-600 dark:text-[#00D2FF]'],
            ['O', 'Optimization', 'Conversion-focused campaigns, fast interfaces, and real ROI.', 'text-sky-600 dark:text-[#00D2FF]'],
            ['R', 'Research', 'Continuous R&D across audience analytics, AI, and hardware.', 'text-orange-600 dark:text-[#FF5500]'],
            ['I', 'Innovation', 'Turning bold creative ideas into scalable digital products.', 'text-orange-600 dark:text-[#FF5500]'],
            ['X', 'eXperience', 'Clear, human-centered interfaces on every device screen.', 'text-orange-600 dark:text-[#FF5500]'],
          ]
            .map(
              ([ltr, word, desc, clr]) => `
            <article class="kx-card rounded-xl p-5 transition-transform duration-200 hover:-translate-y-0.5">
              <span class="font-display text-3xl font-extrabold ${clr}">${ltr}</span>
              <h3 class="mt-2 font-display text-base font-bold kx-text">${word}</h3>
              <p class="mt-1.5 text-xs leading-relaxed kx-muted">${desc}</p>
            </article>
          `,
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- THREE SEPARATE OFFERING PILLARS OVERVIEW (Services | Tools | Digital Products) -->
    <section class="relative overflow-hidden border-b kx-border py-20 sm:py-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10 space-y-16">
        <!-- 1. Services Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">AGENCY SERVICES</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Digital Marketing, Graphic Design &amp; Video Editing</h2>
            </div>
            <a href="#/services" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">View All Services →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${services.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>

        <!-- 2. Tools Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">KLORIX TOOLS</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">External Premium Platforms &amp; In-House Tools</h2>
            </div>
            <a href="#/tools" class="text-sm font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">Open Full Tools Hub →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${tools.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>

        <!-- 3. Digital Products Storefront Preview (5 across on wide desktop!) -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">DIGITAL PRODUCTS STORE</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Canva Pro, AI Pro &amp; Software Licenses</h2>
            </div>
            <a href="#/products" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Browse Full Store →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            ${products.map((item) => renderProductCompactCard(item)).join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- DYNAMIC ADMIN-APPROVED MEMBERS SHOWCASE -->
    <section class="kx-band relative overflow-hidden border-b kx-border py-20">
      ${renderSectionCircuit('members')}
      <div class="klorix-container relative z-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">KLORIX MEMBERS</p>
            <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Verified Agency Roster</h2>
          </div>
          <a href="#/members" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Open Members Page →</a>
        </div>

        ${(() => {
          const coreTeam = members.filter((m) => m.memberTier !== 'community');
          const communityCount = members.filter((m) => m.memberTier === 'community').length;
          return coreTeam.length > 0
            ? `<div class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                ${coreTeam.slice(0, 8).map((m) => renderMemberCard(m)).join('')}
              </div>
              ${
                communityCount > 0
                  ? `<div class="mt-6 flex items-center justify-between rounded-xl border kx-border px-5 py-3.5 text-xs kx-muted">
                      <span>Plus <strong class="kx-text">${communityCount}</strong> verified creator${communityCount > 1 ? 's' : ''} inside the <strong class="text-orange-600 dark:text-[#FF5500]">KLORIX Network Community</strong>.</span>
                      <a href="#/members" class="font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Explore Community →</a>
                    </div>`
                  : ''
              }`
            : `<div class="kx-card mt-8 rounded-2xl p-8 text-center">
                <p class="font-display text-lg font-bold kx-text">Verified Members Appear Here Automatically</p>
                <p class="mx-auto mt-2 max-w-xl text-sm kx-muted">
                  When users create an account and are promoted to Core Member or Network Community from the KLORIX Admin Panel, they appear here with their own dynamic portfolio page.
                </p>
              </div>`;
        })()}
      </div>
    </section>

    <!-- HOME ANNOUNCEMENTS & POSTS SECTION (Always Visible — Updates Live From Admin Panel) -->
    <section id="announcements-section" class="relative overflow-hidden border-b kx-border py-16 sm:py-20">
      ${renderSectionCircuit('announcements')}
      <div class="klorix-container relative z-10">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">ANNOUNCEMENTS &amp; UPDATES</p>
            <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">From the KLORIX Desk</h2>
          </div>
          <span class="text-xs kx-subtle">${posts.length > 0 ? `${posts.length} live update${posts.length > 1 ? 's' : ''}` : 'Official KLORIX Noticeboard'}</span>
        </div>

        ${
          posts.length > 0
            ? `<div class="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
                ${posts
                  .slice(0, 6)
                  .map(
                    (p) => `
                  <article class="kx-card flex flex-col overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-0.5">
                    ${
                      p.imageUrl
                        ? `<div class="h-44 w-full overflow-hidden border-b kx-border">
                            <img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />
                          </div>`
                        : ''
                    }
                    <div class="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">${esc(p.category)} · ${esc(p.readTime || 'Update')}</p>
                        <h3 class="mt-2 font-display text-lg font-bold kx-text">${esc(p.title)}</h3>
                        <p class="mt-2 text-sm leading-relaxed kx-muted">${esc(p.summary || p.content)}</p>
                      </div>
                      <p class="mt-4 border-t kx-border pt-3 text-xs kx-subtle">Posted by ${esc(p.authorName || 'KLORIX Admin')}</p>
                    </div>
                  </article>
                `,
                  )
                  .join('')}
              </div>`
            : `<div class="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
                <article class="kx-card rounded-2xl p-6">
                  <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Portal Update · Live</p>
                  <h3 class="mt-2 font-display text-lg font-bold kx-text">KLORIX Wallet &amp; Direct bKash/Nagad Checkout</h3>
                  <p class="mt-2 text-sm leading-relaxed kx-muted">Order any Service, In-House Tool, or Digital Product directly with your KLORIX Wallet or bKash/Nagad TrxID and track progress in your Dashboard.</p>
                </article>
                <article class="kx-card rounded-2xl p-6">
                  <p class="text-xs font-semibold text-orange-600 dark:text-[#FF5500]">Academy · Verification</p>
                  <h3 class="mt-2 font-display text-lg font-bold kx-text">Instant Student ID Verification</h3>
                  <p class="mt-2 text-sm leading-relaxed kx-muted">Students and employers can confirm official KLORIX TECH credentials anytime on our Certificates verification page using a Student ID.</p>
                </article>
                <article class="kx-card rounded-2xl p-6">
                  <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">KLORIX Admin</p>
                  <h3 class="mt-2 font-display text-lg font-bold kx-text">Publish Announcements Anytime</h3>
                  <p class="mt-2 text-sm leading-relaxed kx-muted">New notices, offers, and tech insights published from the Admin Panel Announcements tab appear right here automatically.</p>
                </article>
              </div>`
        }
      </div>
    </section>

    <!-- BOTTOM CONTACT FORM (Submits directly to Admin & Member Inbox) -->
    <section id="contact-section" class="relative overflow-hidden py-20">
      ${renderSectionCircuit('contact')}
      <div class="klorix-container relative z-10">
        <div class="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">DIRECT DESK</p>
            <h2 class="mt-2 font-display text-3xl font-bold kx-text sm:text-4xl">Send Us a Message</h2>
            <p class="mt-3 text-sm leading-relaxed kx-muted">
              Every message submitted here goes straight into the KLORIX Inbox where Admins and Specialists reply directly to your Dashboard.
            </p>
            <div class="mt-7 space-y-3 text-sm kx-muted">
              <p><span class="kx-subtle">Domain:</span> <span class="font-medium kx-text">${esc(siteConfig.domain)}</span></p>
              <p><span class="kx-subtle">Email:</span> <a href="mailto:${esc(siteConfig.contactEmail)}" class="font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">${esc(siteConfig.contactEmail)}</a></p>
              <p><span class="kx-subtle">WhatsApp:</span> <a href="https://wa.me/8801838403958" target="_blank" rel="noopener noreferrer" class="font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">+880 1838 403958</a></p>
            </div>
          </div>

          <div class="lg:col-span-7">
            <form id="home-inquiry-form" class="hud-frame rounded-2xl p-6 sm:p-8" novalidate>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="block text-xs font-medium kx-muted">Your Name</label>
                  <input id="inq-name" type="text" required maxlength="100" value="${esc(user?.displayName || '')}" placeholder="Full name" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-medium kx-muted">Email Address</label>
                  <input id="inq-email" type="email" required maxlength="160" value="${esc(user?.email || '')}" placeholder="you@email.com" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm" />
                </div>
              </div>
              <div class="mt-4">
                <label class="block text-xs font-medium kx-muted">Service / Subject</label>
                <select id="inq-service" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm">
                  <option value="Digital Marketing">Digital Marketing</option>
                  <option value="Graphic Design">Graphic Design</option>
                  <option value="Video Editing">Video Editing</option>
                  <option value="Tools & Digital Products">Tools &amp; Digital Products</option>
                  <option value="Custom Web / AI Project">Custom Web / AI Project</option>
                  <option value="Membership Inquiry">Membership Inquiry</option>
                </select>
              </div>
              <div class="mt-4">
                <label class="block text-xs font-medium kx-muted">Message</label>
                <textarea id="inq-message" rows="4" required minlength="5" maxlength="1500" placeholder="Describe your requirements..." class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm"></textarea>
              </div>
              <div id="inq-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
              <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span class="text-xs kx-subtle">${user ? 'Signed in — track replies in Dashboard → Inbox.' : 'Sign in with Google to submit directly to KLORIX Inbox.'}</span>
                <button type="submit" class="chamfer-btn bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF]">
                  ${user ? 'Submit Message' : 'Sign In & Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}

// Reusable Card for Services & Tools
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
         class="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline dark:text-[#00D2FF]">
        <span>Open External Tool</span>
        <i data-lucide="external-link" class="h-3.5 w-3.5"></i>
      </a>
    `;
  } else {
    actionHtml = `
      <div class="flex flex-wrap items-center gap-2">
        ${
          isBuiltInTool
            ? `<button type="button" data-launch-builtin="${esc(item.actionUrl)}" class="text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">Try Live</button>`
            : `<a href="#/product/${encodeURIComponent(item.id)}" class="text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">Details</a>`
        }
        <button type="button" data-add-cart="${esc(item.id)}" class="rounded-lg border kx-border px-2.5 py-2 text-[11px] font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">
          + Cart
        </button>
        <button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF]">
          ${item.itemType === 'tool' ? 'Activate' : 'Order Now'}
        </button>
      </div>
    `;
  }

  return `
    <article class="hud-frame flex h-full flex-col justify-between overflow-hidden rounded-xl transition-transform duration-200 hover:-translate-y-1">
      <div>
        ${
          item.imageUrl && item.imageUrl.trim()
            ? `<a href="#/product/${encodeURIComponent(item.id)}" class="group/img relative block h-44 w-full overflow-hidden border-b kx-border">
                <img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105" />
                <div class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-950/35 to-transparent"></div>
              </a>`
            : renderAutoTechVisual(item, isExternalTool)
        }
        <div class="p-6">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-semibold ${isExternalTool || item.itemType === 'digital-product' ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]'}">${esc(item.category)}</span>
            <span class="font-mono font-bold tabular-nums kx-text">${priceText}${item.billingUnit && !isExternalTool ? ` / ${esc(item.billingUnit)}` : ''}</span>
          </div>
          <a href="#/product/${encodeURIComponent(item.id)}" class="mt-2.5 block font-display text-lg font-bold kx-text hover:text-sky-600 dark:hover:text-[#00D2FF]">${esc(item.title)}</a>
          <p class="mt-2 text-sm leading-relaxed kx-muted">${esc(item.description)}</p>
          ${deliverables ? `<p class="mt-3.5 text-xs kx-subtle">${deliverables}</p>` : ''}
        </div>
      </div>
      <div class="flex items-center justify-between border-t kx-border px-6 py-4">
        <span class="text-xs kx-subtle">${isExternalTool ? 'Separate domain' : 'Wallet / bKash / Nagad'}</span>
        ${actionHtml}
      </div>
    </article>
  `;
}

// Brand-Matched Crisp Vector Cover Visual Generator for Digital Products (Zero third-party watermarks)
function getProductBrandVisual(item) {
  const t = `${item.title || ''} ${item.category || ''}`.toLowerCase();
  if (t.includes('canva')) {
    return {
      bg: 'from-[#00C4CC] via-[#2D68FE] to-[#7D2AE8]',
      label: 'Canva Pro',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><circle cx="18" cy="18" r="16" fill="#00C4CC"/><text x="18" y="23" text-anchor="middle" fill="#fff" font-size="14" font-weight="800" font-style="italic" font-family="Georgia,serif">C</text></svg>`,
    };
  }
  if (t.includes('chatgpt') || t.includes('codex')) {
    return {
      bg: 'from-[#10A37F] via-[#0B7C60] to-[#064E3B]',
      label: t.includes('codex') ? 'ChatGPT Codex' : 'ChatGPT Plus',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7" fill="none" stroke="#10A37F" stroke-width="2.4"><circle cx="18" cy="18" r="6"/><circle cx="18" cy="9" r="5"/><circle cx="25.8" cy="13.5" r="5"/><circle cx="25.8" cy="22.5" r="5"/><circle cx="18" cy="27" r="5"/><circle cx="10.2" cy="22.5" r="5"/><circle cx="10.2" cy="13.5" r="5"/></svg>`,
    };
  }
  if (t.includes('claude')) {
    return {
      bg: 'from-[#D97757] via-[#B4533C] to-[#5C2A1E]',
      label: 'Claude API',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7" fill="none" stroke="#C2410C" stroke-width="2.6" stroke-linecap="round"><path d="M18 5v26M5 18h26M8.8 8.8l18.4 18.4M27.2 8.8L8.8 27.2"/></svg>`,
    };
  }
  if (t.includes('gemini')) {
    return {
      bg: 'from-[#4285F4] via-[#6366F1] to-[#8B5CF6]',
      label: 'Gemini Pro',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><path d="M18 3c1.5 9 6 13.5 15 15-9 1.5-13.5 6-15 15-1.5-9-6-13.5-15-15 9-1.5 13.5-6 15-15z" fill="#4F46E5"/></svg>`,
    };
  }
  if (t.includes('elevenlabs')) {
    return {
      bg: 'from-[#1E293B] via-[#334155] to-[#0F172A]',
      label: 'ElevenLabs',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><rect x="10" y="7" width="5.5" height="22" rx="1.5" fill="#0F172A"/><rect x="20.5" y="7" width="5.5" height="22" rx="1.5" fill="#0F172A"/></svg>`,
    };
  }
  if (t.includes('capcut')) {
    return {
      bg: 'from-[#18181B] via-[#27272A] to-[#09090B]',
      label: 'CapCut Pro',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7" fill="none" stroke="#0F172A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10l12 8-12 8"/><path d="M29 10l-12 8 12 8"/></svg>`,
    };
  }
  if (t.includes('photoshop')) {
    return {
      bg: 'from-[#001E36] via-[#0A3A63] to-[#001529]',
      label: 'Photoshop CC',
      icon: `<span class="font-display text-base font-black text-[#001E36]">Ps</span>`,
    };
  }
  if (t.includes('adobe') || t.includes('creative cloud')) {
    return {
      bg: 'from-[#DC2626] via-[#B91C1C] to-[#450A0A]',
      label: 'Creative Cloud',
      icon: `<span class="font-display text-base font-black text-[#DC2626]">Cc</span>`,
    };
  }
  if (t.includes('figma')) {
    return {
      bg: 'from-[#27272A] via-[#3F3F46] to-[#18181B]',
      label: 'Figma Pro',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><rect x="11" y="5" width="7" height="8" rx="3.5" fill="#F24E1E"/><rect x="18" y="5" width="7" height="8" rx="3.5" fill="#FF7262"/><rect x="11" y="13" width="7" height="8" rx="3.5" fill="#A259FF"/><circle cx="21.5" cy="17" r="3.8" fill="#1ABCFE"/><path d="M11 25a4 4 0 0 1 4-4h3v4a4 4 0 1 1-7 0z" fill="#0ACF83"/></svg>`,
    };
  }
  if (t.includes('notion')) {
    return {
      bg: 'from-[#1F2937] via-[#374151] to-[#111827]',
      label: 'Notion Business',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><rect x="6" y="6" width="24" height="24" rx="4" fill="#111827"/><text x="18" y="23" text-anchor="middle" fill="#fff" font-size="15" font-weight="800" font-family="Georgia,serif">N</text></svg>`,
    };
  }
  if (t.includes('nordvpn') || t.includes('hma') || t.includes('vpn')) {
    return {
      bg: 'from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A]',
      label: t.includes('nord') ? 'NordVPN' : t.includes('hma') ? 'HMA VPN' : 'Premium VPN',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7" fill="none"><path d="M18 5L7 10v8c0 6.5 4.7 12.2 11 13.5C24.3 30.2 29 24.5 29 18v-8L18 5z" fill="#1D4ED8"/><path d="M12 22l4-6 3 4 2.5-3.5L24 22H12z" fill="#fff"/></svg>`,
    };
  }
  if (t.includes('netflix')) {
    return {
      bg: 'from-[#E50914] via-[#991B1B] to-[#18181B]',
      label: 'Netflix 4K',
      icon: `<span class="font-display text-lg font-black text-[#E50914]">N</span>`,
    };
  }
  if (t.includes('office') || t.includes('windows') || t.includes('bootbox')) {
    return {
      bg: 'from-[#0284C7] via-[#0369A1] to-[#0C4A6E]',
      label: t.includes('office') ? 'MS Office' : 'Windows Suite',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><rect x="6" y="6" width="11" height="11" rx="1.5" fill="#F25022"/><rect x="19" y="6" width="11" height="11" rx="1.5" fill="#7FBA00"/><rect x="6" y="19" width="11" height="11" rx="1.5" fill="#00A4EF"/><rect x="19" y="19" width="11" height="11" rx="1.5" fill="#FFB900"/></svg>`,
    };
  }
  if (t.includes('autocad') || t.includes('autodesk')) {
    return {
      bg: 'from-[#0369A1] via-[#0284C7] to-[#0F172A]',
      label: 'Autodesk Pro',
      icon: `<span class="font-display text-sm font-black text-[#0369A1]">CAD</span>`,
    };
  }
  if (t.includes('filmora')) {
    return {
      bg: 'from-[#059669] via-[#047857] to-[#064E3B]',
      label: 'Filmora 15',
      icon: `<svg viewBox="0 0 36 36" class="h-7 w-7"><path d="M18 5l11 13-11 13L7 18z" fill="#059669"/><path d="M18 11l6 7-6 7-6-7z" fill="#A7F3D0"/></svg>`,
    };
  }
  if (t.includes('react') || t.includes('wordpress') || t.includes('landing') || t.includes('website') || t.includes('portfolio')) {
    return {
      bg: 'from-[#0284C7] via-[#0D9488] to-[#0F172A]',
      label: 'Web & UI Kit',
      icon: `<span class="font-mono text-sm font-black text-[#0284C7]">&lt;/&gt;</span>`,
    };
  }
  if (t.includes('muse')) {
    return {
      bg: 'from-[#7C3AED] via-[#5B21B6] to-[#2E1065]',
      label: 'Muse AI',
      icon: `<span class="font-display text-base font-black text-[#7C3AED]">M</span>`,
    };
  }
  if (t.includes('norton') || t.includes('iobit') || t.includes('download') || t.includes('activation')) {
    return {
      bg: 'from-[#0EA5E9] via-[#0284C7] to-[#1E293B]',
      label: 'Utility Suite',
      icon: `<span class="font-display text-xs font-black text-[#0284C7]">PRO</span>`,
    };
  }
  if (t.includes('course') || t.includes('ielts') || t.includes('python') || t.includes('ebook') || t.includes('lecture') || t.includes('tally') || t.includes('kids') || t.includes('graphic')) {
    return {
      bg: 'from-[#D97706] via-[#B45309] to-[#451A03]',
      label: 'Learning Pack',
      icon: `<span class="font-display text-xs font-black text-[#B45309]">EDU</span>`,
    };
  }
  if (t.includes('earbuds') || t.includes('mouse') || t.includes('watch') || t.includes('usb') || t.includes('charging')) {
    return {
      bg: 'from-[#EA580C] via-[#C2410C] to-[#431407]',
      label: 'Tech Gadget',
      icon: `<span class="font-display text-xs font-black text-[#C2410C]">GEAR</span>`,
    };
  }
  return {
    bg: 'from-[#0284C7] via-[#1D4ED8] to-[#0F172A]',
    label: item.category || 'KLORIX Digital',
    icon: `<span class="font-display text-sm font-black text-[#0284C7]">KX</span>`,
  };
}

// Compact Storefront Card for 4–5 per row Digital Products Grid (Clickable Detail + Add to Cart + Order Now)
export function renderProductCompactCard(item) {
  const brand = getProductBrandVisual(item);
  const deliveryLabel = String(item.billingUnit || '').toLowerCase().includes('courier') ? 'Courier Delivery' : 'Instant Delivery';

  return `
    <article class="kx-card group flex flex-col justify-between overflow-hidden rounded-xl transition-all duration-200 hover:-translate-y-1 hover:border-sky-500/50">
      <div>
        <a href="#/product/${encodeURIComponent(item.id)}" class="relative block h-36 w-full overflow-hidden border-b kx-border">
          ${
            item.imageUrl
              ? `<img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />`
              : `<div class="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${brand.bg} p-4 text-center text-white">
                  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/95 shadow-md transition-transform duration-300 group-hover:scale-105">
                    ${brand.icon}
                  </div>
                  <p class="mt-2 font-display text-xs font-bold tracking-tight text-white drop-shadow-sm">${esc(brand.label)}</p>
                  <span class="mt-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">${esc(deliveryLabel)}</span>
                  <span class="absolute bottom-2 right-2.5 font-mono text-[9px] font-semibold tracking-wider text-white/55">KLORIX</span>
                </div>`
          }
        </a>
        <div class="p-4">
          <div class="flex items-center justify-between gap-1 text-[11px]">
            <span class="truncate font-semibold text-sky-600 dark:text-[#00D2FF]">${esc(item.category)}</span>
            <span class="shrink-0 kx-subtle">${esc(item.billingUnit || 'Standard')}</span>
          </div>
          <a href="#/product/${encodeURIComponent(item.id)}" class="mt-1.5 block line-clamp-2 font-display text-sm font-bold leading-snug kx-text group-hover:text-sky-600 dark:group-hover:text-[#00D2FF]">
            ${esc(item.title)}
          </a>
          <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed kx-muted">${esc(item.description)}</p>
        </div>
      </div>

      <div class="border-t kx-border p-4 pt-3">
        <div class="flex items-baseline justify-between">
          <span class="font-mono text-base font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">৳${Number(item.price || 0).toLocaleString()}</span>
          <a href="#/product/${encodeURIComponent(item.id)}" class="text-[11px] font-semibold kx-subtle hover:text-sky-600 dark:hover:text-[#00D2FF]">Details →</a>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2">
          <button type="button" data-add-cart="${esc(item.id)}" class="rounded-lg border kx-border px-2.5 py-2 text-[11px] font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">
            + Cart
          </button>
          <button type="button" data-order-item="${esc(item.id)}" class="rounded-lg bg-sky-600 px-2.5 py-2 text-[11px] font-bold text-white transition-colors hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
            Order Now
          </button>
        </div>
      </div>
    </article>
  `;
}

// Reusable Member Card (Core Team & Network Community)
export function renderMemberCard(m) {
  const hasImg = Boolean(m.avatarUrl && m.avatarUrl.trim());
  const skills = (m.skills || []).slice(0, 3).map(esc).join(' · ');
  const isCommunity = m.memberTier === 'community';
  return `
    <article
      role="button"
      tabindex="0"
      data-open-portfolio="${esc(m.portfolioSlug)}"
      class="kx-card group cursor-pointer overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-1 hover:border-sky-500/60"
    >
      <div class="relative flex h-56 items-end justify-center overflow-hidden bg-gradient-to-b ${isCommunity ? 'from-orange-500/10 to-slate-200/40 dark:from-[#2b1a16] dark:to-[#0b132b]' : 'from-sky-500/10 to-slate-200/40 dark:from-[#16254b] dark:to-[#0b132b]'} pt-4">
        <span class="absolute top-3 left-3 z-10 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
          isCommunity
            ? 'bg-orange-600/15 text-orange-700 dark:bg-[#FF5500]/20 dark:text-[#FF5500]'
            : 'bg-sky-600/15 text-sky-700 dark:bg-[#00D2FF]/20 dark:text-[#00D2FF]'
        }">
          ${isCommunity ? 'Network Community' : 'Core Team'}
        </span>
        ${
          hasImg
            ? `<img src="${esc(m.avatarUrl)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" class="png-cutout-fade h-full w-auto max-w-full object-contain object-bottom transition-transform duration-300 group-hover:scale-105" />`
            : `<div class="mb-10 flex h-24 w-24 items-center justify-center rounded-2xl border border-sky-500/30 bg-white font-display text-2xl font-extrabold text-sky-600 dark:bg-[#0b132b] dark:text-[#00D2FF]">${esc(initialsOf(m.displayName))}</div>`
        }
        <div class="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white to-transparent dark:from-[#132042]"></div>
      </div>
      <div class="p-5">
        <p class="text-xs font-semibold ${isCommunity ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]'}">${esc(m.roleTitle)}</p>
        <h3 class="mt-1 font-display text-lg font-bold kx-text group-hover:text-sky-600 dark:group-hover:text-[#00D2FF]">${esc(m.displayName)}</h3>
        <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed kx-muted">${esc(m.bio || `${m.department} Specialist at KLORIX TECH.`)}</p>
        <div class="mt-4 flex items-center justify-between border-t kx-border pt-3 text-xs">
          <span class="truncate kx-subtle">${skills || esc(m.department)}</span>
          <span class="ml-2 shrink-0 font-semibold text-orange-600 dark:text-[#FF5500]">Portfolio →</span>
        </div>
      </div>
    </article>
  `;
}

function renderPaginationControls(currentPage, totalPages, pageAttr) {
  if (totalPages <= 1) return '';
  const nums = [];
  for (let i = 1; i <= totalPages; i += 1) {
    nums.push(`
      <button type="button" ${pageAttr}="${i}" class="h-9 min-w-[36px] rounded-lg border px-3 font-mono text-xs font-bold transition-colors ${
        i === currentPage
          ? 'border-sky-600 bg-sky-600 text-white dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
          : 'kx-card kx-text hover:border-sky-500'
      }">${i}</button>
    `);
  }
  return `
    <div class="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button type="button" ${pageAttr}="${Math.max(1, currentPage - 1)}" ${currentPage <= 1 ? 'disabled' : ''} class="kx-card rounded-lg px-3.5 py-2 text-xs font-semibold kx-text disabled:opacity-40">← Prev</button>
      ${nums.join('')}
      <button type="button" ${pageAttr}="${Math.min(totalPages, currentPage + 1)}" ${currentPage >= totalPages ? 'disabled' : ''} class="kx-card rounded-lg px-3.5 py-2 text-xs font-semibold kx-text disabled:opacity-40">Next →</button>
    </div>
  `;
}

// ==================== 2. DEDICATED SERVICES PAGE (Paginated + Custom Project Request Desk) ====================
export function renderServicesPage(state) {
  const services = state.catalog.filter((i) => i.itemType === 'service' && i.isActive !== false);
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(services.length / perPage));
  const curPage = Math.min(totalPages, Math.max(1, state.servicesPage || 1));
  const pageItems = services.slice((curPage - 1) * perPage, curPage * perPage);

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <div class="hud-frame relative overflow-hidden rounded-2xl p-8 sm:p-10">
          ${renderSectionCircuit('banner')}
          <div class="relative z-10">
            <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">KLORIX AGENCY SERVICES</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-5xl">
              Digital Marketing, Graphic Design &amp; Video Editing
            </h1>
            <p class="mt-3 max-w-2xl text-sm leading-relaxed kx-muted sm:text-base">
              Order any agency service with your KLORIX Wallet or direct bKash/Nagad payment. Our approved KLORIX Specialists can claim and deliver your project directly via your Dashboard &amp; Inbox.
            </p>
          </div>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          ${
            pageItems.length
              ? pageItems.map((item) => renderOfferingCard(item)).join('')
              : '<p class="col-span-full text-sm kx-muted">No active services published yet.</p>'
          }
        </div>

        ${renderPaginationControls(curPage, totalPages, 'data-services-page')}

        <!-- Custom Service Request Form (Sends straight to KLORIX Members & Admin Desk) -->
        <div class="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">CUSTOM BRIEF</p>
            <h2 class="mt-2 font-display text-2xl font-bold kx-text sm:text-3xl">Need a Tailored Campaign or Custom Design?</h2>
            <p class="mt-3 text-sm leading-relaxed kx-muted">
              Send your custom project requirements directly to the KLORIX Specialist Desk. Verified members and admins will review your brief and reply inside your Dashboard Inbox.
            </p>
          </div>
          <div class="lg:col-span-7">
            <form id="custom-service-brief-form" class="kx-card rounded-2xl p-6 sm:p-8">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label class="block text-xs font-medium kx-muted">Service Category</label>
                  <select id="csb-type" class="kx-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm">
                    <option value="Custom Digital Marketing">Digital Marketing</option>
                    <option value="Custom Graphic Design">Graphic Design</option>
                    <option value="Custom Video Editing">Video Editing</option>
                    <option value="Custom Web / AI Development">Web / AI Development</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-medium kx-muted">Estimated Budget (Optional)</label>
                  <input id="csb-budget" type="text" maxlength="60" placeholder="e.g. ৳5,000 - ৳15,000" class="kx-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm" />
                </div>
              </div>
              <div class="mt-4">
                <label class="block text-xs font-medium kx-muted">Project Details &amp; Deadline</label>
                <textarea id="csb-details" rows="3" required minlength="6" maxlength="1400" placeholder="Tell us about your brand, deliverables needed, and timeline..." class="kx-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"></textarea>
              </div>
              <div id="csb-feedback" class="mt-3 hidden rounded-xl border px-4 py-2.5 text-xs font-medium"></div>
              <div class="mt-4 flex justify-end">
                <button type="submit" class="chamfer-btn bg-orange-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-500">
                  ${state.user ? 'Send Custom Brief to Team' : 'Sign In & Send Brief'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 3. DEDICATED TOOLS PAGE (External Premium TOP + In-House Wallet BELOW) ====================
export function renderToolsPage(state) {
  const { toolsBanner, catalog } = state;
  const allTools = catalog.filter((i) => i.itemType === 'tool' && i.isActive !== false);
  const externalTools = allTools.filter(
    (t) =>
      String(t.category || '').toLowerCase().includes('external') ||
      (t.actionUrl && t.actionUrl.startsWith('http') && Number(t.price || 0) === 0),
  );
  const inHouseTools = allTools.filter((t) => !externalTools.includes(t));

  const hasBannerImage = Boolean(toolsBanner.primaryImageUrl && toolsBanner.primaryImageUrl.trim());

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <!-- Admin-Controllable High-Tech Tools Banner (Auto-Adjusts With Live Circuit Schematic When No Image Is Set) -->
        <div class="hud-frame relative overflow-hidden rounded-2xl p-8 sm:p-12">
          ${
            hasBannerImage
              ? `<img src="${esc(toolsBanner.primaryImageUrl)}" alt="Tools Banner" referrerpolicy="no-referrer" class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />
                 <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--kx-surface)] via-[var(--kx-surface)]/85 to-transparent"></div>`
              : `${renderSectionCircuit('banner')}`
          }
          <div class="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div class="max-w-2xl">
              <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">${esc(toolsBanner.kicker || 'KLORIX TOOLS ECOSYSTEM')}</p>
              <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-5xl">
                ${esc(toolsBanner.headline || 'Premium External Platforms & In-House Utilities')}
              </h1>
              <p class="mt-3 text-sm leading-relaxed kx-muted sm:text-base">
                ${esc(toolsBanner.description)}
              </p>
              <div class="mt-6 flex flex-wrap items-center gap-3">
                <a href="#/dashboard" class="chamfer-btn inline-flex items-center gap-2 whitespace-nowrap bg-orange-600 px-6 py-3 text-sm font-bold text-white hover:bg-orange-500">
                  <span>${esc(toolsBanner.ctaLabel || 'Recharge Wallet')}</span>
                  <i data-lucide="arrow-right" class="h-4 w-4"></i>
                </a>
                <span class="font-mono text-xs kx-subtle">${externalTools.length} External · ${inHouseTools.length} In-House Modules</span>
              </div>
            </div>

            ${
              !hasBannerImage
                ? `<div class="kx-card-alt relative hidden h-44 w-72 shrink-0 items-center justify-center overflow-hidden rounded-xl border kx-border lg:flex">
                    <svg class="kx-section-circuit pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 288 176" fill="none">
                      <path d="M0 44 H74 L102 72 H122" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.35" stroke-width="1.3" />
                      <path d="M0 44 H74 L102 72 H122" stroke="var(--kx-circuit-stroke)" stroke-width="2" class="logo-signal-out" />
                      <path d="M0 132 H74 L102 104 H122" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.32" stroke-width="1.3" />
                      <path d="M0 132 H74 L102 104 H122" stroke="var(--kx-circuit-secondary)" stroke-width="1.9" class="logo-signal-in" />
                      <path d="M166 72 H186 L214 44 H288" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.35" stroke-width="1.3" />
                      <path d="M166 72 H186 L214 44 H288" stroke="var(--kx-circuit-stroke)" stroke-width="2" class="logo-signal-out" style="animation-delay: -0.9s;" />
                      <path d="M166 104 H186 L214 132 H288" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.32" stroke-width="1.3" />
                      <path d="M166 104 H186 L214 132 H288" stroke="var(--kx-circuit-secondary)" stroke-width="1.9" class="logo-signal-out" style="animation-delay: -1.7s;" />
                      <path d="M144 0 V56" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.25" stroke-width="1.1" stroke-dasharray="3 4" />
                      <path d="M144 120 V176" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.25" stroke-width="1.1" stroke-dasharray="3 4" />
                      <circle cx="74" cy="44" r="3" fill="var(--kx-circuit-stroke)" class="via-pulse" />
                      <circle cx="214" cy="132" r="3" fill="var(--kx-circuit-secondary)" class="via-pulse" />
                    </svg>
                    <div class="kx-card chamfer-btn relative z-10 flex h-16 w-16 items-center justify-center border border-sky-500/40 shadow-lg dark:border-[#00D2FF]/50">
                      <i data-lucide="cpu" class="h-7 w-7 text-sky-600 dark:text-[#00D2FF]"></i>
                    </div>
                  </div>`
                : ''
            }
          </div>
        </div>

        <!-- Section 01: External Premium Tools (TOP) -->
        <div class="mt-14">
          <div class="flex flex-wrap items-end justify-between gap-2 border-b kx-border pb-3">
            <div>
              <h2 class="font-display text-xl font-bold kx-text sm:text-2xl">01. External Premium Tools</h2>
              <p class="mt-1 text-xs kx-muted">Hosted on dedicated external domains with separate account registration &amp; payment systems.</p>
            </div>
            <span class="text-xs font-semibold text-orange-600 dark:text-[#FF5500]">Standalone Domains</span>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            ${
              externalTools.length
                ? externalTools.map((t) => renderOfferingCard(t)).join('')
                : '<p class="col-span-full text-sm kx-muted">Add external tools from the Admin Panel.</p>'
            }
          </div>
        </div>

        <!-- Section 02: KLORIX In-House Tools (BELOW) -->
        <div class="mt-16">
          <div class="flex flex-wrap items-end justify-between gap-2 border-b kx-border pb-3">
            <div>
              <h2 class="font-display text-xl font-bold kx-text sm:text-2xl">02. KLORIX In-House Tools</h2>
              <p class="mt-1 text-xs kx-muted">Activate tools for days or months using your KLORIX Wallet or direct bKash/Nagad payment.</p>
            </div>
            <a href="#/dashboard" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Check Wallet Balance →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            ${
              inHouseTools.length
                ? inHouseTools.map((t) => renderOfferingCard(t)).join('')
                : '<p class="col-span-full text-sm kx-muted">Add in-house tools from the Admin Panel.</p>'
            }
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 4. DEDICATED DIGITAL PRODUCTS STOREFRONT (5 per row + Live Search + Category Filters + Pagination) ====================
export function renderProductsPage(state) {
  const allProducts = state.catalog.filter((i) => i.itemType === 'digital-product' && i.isActive !== false);
  const categories = ['All', ...Array.from(new Set(allProducts.map((p) => p.category).filter(Boolean)))];
  const activeCat = state.productsCategory && categories.includes(state.productsCategory) ? state.productsCategory : 'All';
  const searchQuery = String(state.productsSearch || '').trim().toLowerCase();

  let filtered = activeCat === 'All' ? allProducts : allProducts.filter((p) => p.category === activeCat);
  if (searchQuery) {
    filtered = filtered.filter((p) =>
      `${p.title || ''} ${p.category || ''} ${p.description || ''} ${(p.deliverables || []).join(' ')}`
        .toLowerCase()
        .includes(searchQuery),
    );
  }

  const perPage = 15; // 3 clean rows of 5 on wide desktop!
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const curPage = Math.min(totalPages, Math.max(1, state.productsPage || 1));
  const pageItems = filtered.slice((curPage - 1) * perPage, curPage * perPage);

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <div class="hud-frame relative overflow-hidden rounded-2xl p-7 sm:p-10">
          ${renderSectionCircuit('banner')}
          <div class="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p class="text-xs font-semibold tracking-[0.22em] text-orange-600 dark:text-[#FF5500]">KLORIX DIGITAL STORE · ${allProducts.length} PRODUCTS</p>
              <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-5xl">
                AI Pro, Canva, Software &amp; Courses
              </h1>
              <p class="mt-3 max-w-2xl text-sm leading-relaxed kx-muted sm:text-base">
                Browse verified digital subscriptions, AI API passes, software licenses, courses, and gadgets. Add to Cart or checkout instantly via KLORIX Wallet or bKash/Nagad.
              </p>
            </div>
            <div class="w-full max-w-sm">
              <label for="products-search-input" class="sr-only">Search digital products</label>
              <div class="relative">
                <i data-lucide="search" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 kx-subtle"></i>
                <input
                  id="products-search-input"
                  type="search"
                  value="${esc(state.productsSearch || '')}"
                  placeholder="Search ChatGPT, Claude, Canva, CapCut, VPN..."
                  class="kx-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
                />
              </div>
            </div>
          </div>

          <div class="relative z-10 mt-6 flex flex-wrap gap-2">
            ${categories
              .map(
                (cat) => `
              <button type="button" data-products-cat="${esc(cat)}" class="rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                cat === activeCat
                  ? 'border-sky-600 bg-sky-600 text-white dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
                  : 'kx-card kx-text hover:border-sky-500'
              }">${esc(cat)}</button>
            `,
              )
              .join('')}
          </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center justify-between gap-2 text-xs kx-subtle">
          <span>Showing ${pageItems.length} of ${filtered.length} products (${esc(activeCat)}${searchQuery ? ` · "${esc(state.productsSearch)}"` : ''})</span>
          <span>Page ${curPage} of ${totalPages}</span>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          ${
            pageItems.length
              ? pageItems.map((item) => renderProductCompactCard(item)).join('')
              : '<p class="col-span-full py-10 text-center text-sm kx-muted">No products match your filter. Try clearing the search or choosing "All".</p>'
          }
        </div>

        ${renderPaginationControls(curPage, totalPages, 'data-products-page')}
      </div>
    </section>
  `;
}

// ==================== 4B. DEDICATED PRODUCT / OFFERING DETAIL PAGE (#/product/{id}) ====================
export function renderProductDetailPage(state, item) {
  if (!item) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Item Not Found</h1>
            <p class="mt-2 text-sm kx-muted">This product or service may have been removed or updated.</p>
            <a href="#/products" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Back to Products Store</a>
          </div>
        </div>
      </section>
    `;
  }

  const backHash = item.itemType === 'service' ? '#/services' : item.itemType === 'tool' ? '#/tools' : '#/products';
  const backLabel = item.itemType === 'service' ? 'Services' : item.itemType === 'tool' ? 'Tools' : 'Digital Products';
  const related = state.catalog
    .filter((c) => c.id !== item.id && c.itemType === item.itemType && c.isActive !== false)
    .slice(0, 5);
  const isExternalTool =
    item.itemType === 'tool' &&
    (String(item.category || '').toLowerCase().includes('external') ||
      (item.actionUrl && item.actionUrl.startsWith('http') && Number(item.price || 0) === 0));
  const brand = getProductBrandVisual(item);

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <a href="${backHash}" class="inline-flex items-center gap-1.5 text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">
          <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i> Back to ${backLabel}
        </a>

        <div class="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <!-- Visual Stage -->
          <div class="lg:col-span-5">
            <div class="hud-frame flex min-h-[300px] items-center justify-center overflow-hidden rounded-2xl sm:min-h-[380px]">
              ${
                item.imageUrl
                  ? `<img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                  : `<div class="relative flex h-full min-h-[300px] w-full flex-col items-center justify-center bg-gradient-to-br ${brand.bg} p-10 text-center text-white sm:min-h-[380px]">
                      <div class="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 shadow-xl">
                        ${brand.icon}
                      </div>
                      <p class="mt-5 font-mono text-xs font-bold uppercase tracking-[0.22em] text-white/80">${esc(item.category)}</p>
                      <p class="mt-2 font-display text-2xl font-extrabold text-white">${esc(item.title)}</p>
                      <span class="mt-3 rounded-full bg-black/25 px-3.5 py-1 text-xs font-semibold text-white/90">${esc(item.billingUnit || 'Instant Delivery')}</span>
                    </div>`
              }
            </div>
          </div>

          <!-- Product / Service Specs & Checkout Actions -->
          <div class="lg:col-span-7">
            <div class="kx-card rounded-2xl p-6 sm:p-8">
              <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">${esc(item.itemType.toUpperCase())} · ${esc(item.category)}</p>
              <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-4xl">${esc(item.title)}</h1>

              <div class="mt-5 flex flex-wrap items-baseline gap-3 border-y kx-border py-4">
                <span class="font-mono text-3xl font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">
                  ${Number(item.price || 0) > 0 ? `৳${Number(item.price).toLocaleString()}` : isExternalTool ? 'External Portal' : 'Free'}
                </span>
                ${item.billingUnit ? `<span class="text-sm font-medium kx-muted">/ ${esc(item.billingUnit)}</span>` : ''}
              </div>

              <p class="mt-5 text-sm leading-relaxed kx-muted sm:text-base">${esc(item.description)}</p>

              ${
                item.deliverables && item.deliverables.length
                  ? `<div class="mt-6">
                      <h2 class="text-xs font-bold uppercase tracking-wider kx-subtle">What's Included</h2>
                      <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        ${item.deliverables
                          .map(
                            (d) => `
                          <li class="kx-card-alt flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium kx-text">
                            <i data-lucide="check-circle-2" class="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"></i>
                            <span>${esc(d)}</span>
                          </li>
                        `,
                          )
                          .join('')}
                      </ul>
                    </div>`
                  : ''
              }

              <div class="mt-8 flex flex-wrap items-center gap-3">
                ${
                  isExternalTool
                    ? `<a href="${esc(item.actionUrl || 'https://klorixtech.sites.bd')}" target="_blank" rel="noopener noreferrer" class="chamfer-btn inline-flex items-center gap-2 bg-sky-600 px-7 py-3.5 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                        <span>Open External Platform</span>
                        <i data-lucide="external-link" class="h-4 w-4"></i>
                      </a>`
                    : `<button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-sky-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF]">
                        Order Now (bKash / Nagad / Wallet)
                      </button>
                      <button type="button" data-add-cart="${esc(item.id)}" class="kx-card-alt rounded-xl px-6 py-3.5 text-sm font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">
                        + Add to Cart
                      </button>`
                }
              </div>

              <p class="mt-5 text-xs kx-subtle">
                Pay securely with your KLORIX Wallet balance or direct bKash (${esc(state.siteConfig?.bkashNumber || '+880 1838 403958')}) / Nagad (${esc(state.siteConfig?.nagadNumber || '+880 1838 403958')}) with Transaction ID. Track live status inside Dashboard → My Orders.
              </p>
            </div>
          </div>
        </div>

        ${
          related.length
            ? `<div class="mt-16">
                <h2 class="font-display text-xl font-bold kx-text">More in ${backLabel}</h2>
                <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  ${related.map((r) => renderProductCompactCard(r)).join('')}
                </div>
              </div>`
            : ''
        }
      </div>
    </section>
  `;
}

// ==================== 5. DEDICATED MEMBERS & NETWORK COMMUNITY PAGE ====================
export function renderMembersPage(state) {
  const { members, isAdmin } = state;
  const coreMembers = members.filter((m) => m.memberTier !== 'community');
  const communityMembers = members.filter((m) => m.memberTier === 'community');

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('members')}
      <div class="klorix-container relative z-10 space-y-16">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">KLORIX ECOSYSTEM DIRECTORY</p>
            <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-5xl">Core Team &amp; Network Community</h1>
            <p class="mt-2 max-w-2xl text-sm kx-muted">
              Explore our official KLORIX Core Team roster and our verified KLORIX Network Community creators. Click any profile card to open their custom shareable portfolio.
            </p>
          </div>
          ${
            isAdmin
              ? `<a href="#/admin" class="chamfer-btn bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Manage Roster &amp; Community</a>`
              : ''
          }
        </div>

        <!-- 01. OFFICIAL KLORIX CORE TEAM -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-2 border-b kx-border pb-3">
            <div>
              <p class="text-xs font-semibold tracking-[0.18em] text-sky-600 dark:text-[#00D2FF]">01. OFFICIAL TEAM</p>
              <h2 class="mt-1 font-display text-2xl font-bold kx-text">KLORIX Core Members (${coreMembers.length})</h2>
            </div>
            <span class="text-xs kx-subtle">Agency Specialists &amp; Project Desk</span>
          </div>

          ${
            coreMembers.length > 0
              ? `<div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  ${coreMembers.map((m) => renderMemberCard(m)).join('')}
                </div>`
              : `<div class="kx-card mt-6 rounded-2xl p-10 text-center">
                  <h3 class="font-display text-lg font-bold kx-text">No Core Members Published Yet</h3>
                  <p class="mx-auto mt-2 max-w-lg text-sm kx-muted">
                    Registered accounts assigned as Official Core Member in the KLORIX Admin Panel appear here automatically.
                  </p>
                </div>`
          }
        </div>

        <!-- 02. KLORIX NETWORK COMMUNITY -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-2 border-b kx-border pb-3">
            <div>
              <p class="text-xs font-semibold tracking-[0.18em] text-orange-600 dark:text-[#FF5500]">02. NETWORK COMMUNITY</p>
              <h2 class="mt-1 font-display text-2xl font-bold kx-text">KLORIX Network Community (${communityMembers.length})</h2>
            </div>
            <span class="text-xs kx-subtle">Verified Creators &amp; Independent Portfolios</span>
          </div>

          ${
            communityMembers.length > 0
              ? `<div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  ${communityMembers.map((m) => renderMemberCard(m)).join('')}
                </div>`
              : `<div class="kx-card mt-6 rounded-2xl p-10 text-center">
                  <h3 class="font-display text-lg font-bold kx-text">KLORIX Network Community Growing</h3>
                  <p class="mx-auto mt-2 max-w-lg text-sm kx-muted">
                    Community members approved from the Admin Panel appear here with their own customizable, shareable portfolio pages.
                  </p>
                </div>`
          }
        </div>
      </div>
    </section>
  `;
}

// ==================== 6. CERTIFICATES VERIFICATION PAGE (Student ID Verification Only) ====================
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
        <div class="kx-card mx-auto mt-8 max-w-2xl rounded-2xl border-emerald-500/50 p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div class="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
              <i data-lucide="badge-check" class="h-5 w-5"></i>
              <span class="font-display text-base font-bold">Verified · Registered in KLORIX TECH Official Records</span>
            </div>
            <span class="font-mono text-xs font-bold text-sky-600 dark:text-[#00D2FF]">${esc(matched.certificateCode)}</span>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <p class="text-xs kx-subtle">Student Name</p>
              <p class="mt-1 font-display text-lg font-bold kx-text">${esc(matched.studentName)}</p>
            </div>
            <div>
              <p class="text-xs kx-subtle">Course / Program</p>
              <p class="mt-1 font-semibold kx-text">${esc(matched.courseTitle)}</p>
            </div>
            <div>
              <p class="text-xs kx-subtle">Achievement / Grade</p>
              <p class="mt-1 font-semibold text-orange-600 dark:text-[#FF5500]">${esc(matched.grade)}</p>
            </div>
            <div>
              <p class="text-xs kx-subtle">Issue Date &amp; Instructor</p>
              <p class="mt-1 kx-muted">${esc(matched.issueDate)} · ${esc(matched.instructorName || 'Tahasin Ahammed')}</p>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-4">
            <span class="text-xs kx-subtle">Authentic credential confirmed on klorixtech.sites.bd</span>
            <button type="button" data-view-cert="${esc(matched.certificateCode)}" class="chamfer-btn bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              View &amp; Print Certificate →
            </button>
          </div>
        </div>
      `;
    } else {
      resultHtml = `
        <div class="mx-auto mt-8 max-w-2xl rounded-2xl border border-rose-500/40 bg-rose-500/5 p-6 sm:p-8">
          <div class="flex items-center gap-2.5 text-rose-600 dark:text-rose-300">
            <i data-lucide="shield-alert" class="h-5 w-5"></i>
            <span class="font-display text-base font-bold">Not Verified · No Record Found</span>
          </div>
          <p class="mt-2 text-sm kx-muted">
            No active KLORIX TECH certificate was found for Student ID <span class="font-mono font-semibold kx-text">${esc(rawQuery)}</span>. Please check the exact Student ID and try again.
          </p>
        </div>
      `;
    }
  }

  return `
    <section class="relative overflow-hidden pt-32 pb-28">
      ${renderSectionCircuit('contact')}
      <div class="klorix-container relative z-10">
        <div class="hud-frame mx-auto max-w-2xl rounded-2xl p-8 text-center sm:p-12">
          <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">KLORIX CREDENTIAL VERIFICATION</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-4xl">Verify Student Certificate</h1>
          <p class="mx-auto mt-3 max-w-lg text-sm leading-relaxed kx-muted">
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
              class="kx-input w-full rounded-xl px-4 py-3.5 font-mono text-sm"
            />
            <button id="btn-cert-search" type="submit" class="chamfer-btn shrink-0 whitespace-nowrap bg-sky-600 px-7 py-3.5 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Verify ID
            </button>
          </form>
        </div>

        ${resultHtml}
      </div>
    </section>
  `;
}

// ==================== 7. FULL-SCALE MEMBER PORTFOLIO PAGE (1:1 Match with tahasinahammed.sites.bd) ====================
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
  const border = isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.09)';

  const stats =
    Array.isArray(member.portfolioStats) && member.portfolioStats.length
      ? member.portfolioStats
      : [
          { value: '15+', label: 'Projects Done' },
          { value: '95%', label: 'Client Satisfaction' },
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

  const badge1 = stats[0] || { value: '15+', label: 'Projects Done' };
  const badge2 = stats[1] || { value: '95%', label: 'Accuracy' };

  return `
    <div id="member-portfolio-root" style="background:${bg}; color:${text}; min-height:100vh;" class="pt-[74px] transition-colors duration-300">
      <!-- Portfolio Sub-Toolbar -->
      <div style="background:${surface}; border-bottom:1px solid ${border};" class="sticky top-[74px] z-30">
        <div class="klorix-container flex flex-wrap items-center justify-between gap-3 py-3">
          <div class="flex items-center gap-4">
            <a href="#/members" style="color:${dim};" class="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[#ff5500]">
              <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i> Back to Members
            </a>
            <span style="color:${dim};" class="hidden font-mono text-xs sm:inline">/portfolio/${esc(member.portfolioSlug)}</span>
          </div>
          <div class="flex items-center gap-2.5">
            <button type="button" id="btn-copy-portfolio-url" data-copy-url="${esc(shareUrl)}" style="border:1px solid ${border}; color:${text};" class="rounded-lg px-3 py-1.5 text-xs font-semibold hover:border-[#ff5500]">
              Copy Portfolio URL
            </button>
            <button type="button" id="btn-toggle-portfolio-theme" style="border:1px solid ${border}; color:${text};" class="rounded-lg px-3 py-1.5 text-xs font-semibold hover:border-[#ff5500]">
              ${isLight ? 'Dark Mode' : 'Light Mode'}
            </button>
            ${
              canEdit
                ? `<a href="#/studio" class="rounded-lg bg-[#ff5500] px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-90">Edit My Portfolio</a>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- FULL-SCALE HERO (1:1 Viewport Scale Match with tahasinahammed.sites.bd) -->
      <section class="relative flex min-h-[calc(100vh-126px)] items-center overflow-hidden py-10 lg:py-12">
        <div class="klorix-container">
          <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div class="lg:col-span-6">
              <p class="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#ff5500]">
                KLORIX TECH MEMBER · ${esc(member.department)}
              </p>
              <h1 style="font-family:'Syne','Outfit',sans-serif; font-size:clamp(3.1rem, 6.8vw, 5.8rem); line-height:0.93; letter-spacing:-0.03em;" class="font-extrabold">
                ${esc(firstName)}<br/>
                <span class="text-[#ff5500]">${esc(restName)}</span>
              </h1>
              <p class="mt-5 font-display text-xl font-semibold sm:text-2xl" style="color:${dim};">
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

            <!-- LARGE HEROIC CUTOUT PNG PORTRAIT + FLOATING STAT CARDS (Matches tahasinahammed.sites.bd) -->
            <div class="flex justify-center lg:col-span-6 lg:justify-end">
              <div class="relative flex h-[460px] w-full max-w-[540px] items-end justify-center sm:h-[580px] lg:h-[650px]">
                <!-- Radial Ambient Orange Halo -->
                <div class="pointer-events-none absolute top-1/2 left-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff5500]/20 blur-[110px] sm:h-[440px] sm:w-[440px]"></div>

                ${
                  member.avatarUrl
                    ? `<img src="${esc(member.avatarUrl)}" alt="${esc(member.displayName)}" referrerpolicy="no-referrer" class="png-cutout-fade relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_24px_40px_rgba(0,0,0,0.45)]" />`
                    : `<div class="relative z-10 h-full w-[85%]">${silhouetteSvg('#ff5500')}</div>`
                }

                <!-- Floating Stat Badge 1 (Top-Left of Portrait) -->
                <div style="background:${isLight ? 'rgba(255,255,255,0.92)' : 'rgba(17,17,17,0.88)'}; border:1px solid ${border};" class="absolute top-12 left-0 z-20 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md sm:top-16 sm:left-2">
                  <span class="block font-display text-2xl font-extrabold text-[#ff5500] tabular-nums">${esc(badge1.value)}</span>
                  <span class="block font-mono text-[10px] uppercase tracking-wider" style="color:${dim};">${esc(badge1.label)}</span>
                </div>

                <!-- Floating Stat Badge 2 (Bottom-Right of Portrait) -->
                <div style="background:${isLight ? 'rgba(255,255,255,0.92)' : 'rgba(17,17,17,0.88)'}; border:1px solid ${border};" class="absolute right-0 bottom-14 z-20 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md sm:right-2 sm:bottom-20">
                  <span class="block font-display text-2xl font-extrabold text-[#ff5500] tabular-nums">${esc(badge2.value)}</span>
                  <span class="block font-mono text-[10px] uppercase tracking-wider" style="color:${dim};">${esc(badge2.label)}</span>
                </div>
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

// ==================== 8. LEGAL PAGES (Privacy Policy & Terms & Conditions) ====================
export function renderPrivacyPage(state) {
  const { siteConfig } = state;
  return `
    <section class="pt-32 pb-24">
      <div class="klorix-container max-w-4xl">
        <div class="hud-frame rounded-2xl p-8 sm:p-12">
          <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">LEGAL DOCUMENTATION</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-4xl">Privacy Policy</h1>
          <p class="mt-2 text-xs kx-subtle">Effective 2026 · ${esc(siteConfig.domain || 'klorixtech.sites.bd')}</p>

          <div class="mt-8 space-y-6 text-sm leading-relaxed kx-muted">
            <div>
              <h2 class="font-display text-lg font-bold kx-text">1. Information We Collect</h2>
              <p class="mt-2">When you sign in with Google, submit a project brief, recharge your KLORIX Wallet, or place an order on KLORIX TECH, we store your name, email address, order details, transaction reference IDs (TrxID), and any optional profile or portfolio media you explicitly upload.</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">2. How We Use Your Data</h2>
              <p class="mt-2">We use your information strictly to verify payments, deliver digital products and agency services, activate in-house tools, verify academy Student IDs, and allow approved KLORIX Members to showcase their portfolios.</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">3. Data Security &amp; Account Deletion</h2>
              <p class="mt-2">All records are protected by strict Firebase Authentication and Firestore security rules. You may permanently delete your account and associated profile records at any time from the Settings page.</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">4. Contact Privacy Desk</h2>
              <p class="mt-2">For privacy inquiries or data removal assistance, email <a href="mailto:${esc(siteConfig.contactEmail)}" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">${esc(siteConfig.contactEmail)}</a>.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderTermsPage(state) {
  const { siteConfig } = state;
  return `
    <section class="pt-32 pb-24">
      <div class="klorix-container max-w-4xl">
        <div class="hud-frame rounded-2xl p-8 sm:p-12">
          <p class="text-xs font-semibold tracking-[0.22em] text-orange-600 dark:text-[#FF5500]">LEGAL DOCUMENTATION</p>
          <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-4xl">Terms &amp; Conditions</h1>
          <p class="mt-2 text-xs kx-subtle">Effective 2026 · ${esc(siteConfig.domain || 'klorixtech.sites.bd')}</p>

          <div class="mt-8 space-y-6 text-sm leading-relaxed kx-muted">
            <div>
              <h2 class="font-display text-lg font-bold kx-text">1. Services, Tools &amp; Digital Products</h2>
              <p class="mt-2">KLORIX TECH provides agency services (Digital Marketing, Graphic Design, Video Editing, Web &amp; AI Engineering), in-house wallet utilities, external partner platforms, and verified digital subscriptions (Canva Pro, AI Pro, Licensed Software).</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">2. Payments, Wallet &amp; Verification</h2>
              <p class="mt-2">Orders may be paid via KLORIX Wallet balance or direct bKash/Nagad/Rocket transfer with a valid Transaction ID (TrxID). Direct TrxID payments and wallet recharges are verified manually by KLORIX Administrators before fulfillment.</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">3. External Platforms</h2>
              <p class="mt-2">Tools listed under "External Premium Tools" operate on standalone domains with their own user registration, billing, and service policies.</p>
            </div>
            <div>
              <h2 class="font-display text-lg font-bold kx-text">4. Support &amp; Disputes</h2>
              <p class="mt-2">For order assistance, contact our desk through your Dashboard Inbox, WhatsApp (+880 1838 403958), or <a href="mailto:${esc(siteConfig.contactEmail)}" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">${esc(siteConfig.contactEmail)}</a>.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 8. DEDICATED ORDER NOW / CHECKOUT PAGE (#/checkout) ====================
export function renderCheckoutPage(state) {
  const { user, wallet, siteConfig, pendingCheckoutItems, checkoutMode } = state;
  const items = Array.isArray(pendingCheckoutItems) ? pendingCheckoutItems : [];

  if (!user) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">KLORIX CHECKOUT</p>
            <h1 class="mt-2 font-display text-2xl font-bold kx-text">Sign In to Complete Your Order</h1>
            <p class="mt-2 text-sm kx-muted">Sign in with Google so your order, bKash/Nagad payment verification, and delivered credentials appear safely in your Dashboard.</p>
            <button type="button" data-action="signin" class="chamfer-btn mt-6 bg-sky-600 px-7 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Sign In with Google
            </button>
          </div>
        </div>
      </section>
    `;
  }

  if (!items.length) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Your Checkout is Empty</h1>
            <p class="mt-2 text-sm kx-muted">Select any Digital Product, Tool, or Agency Service and click Order Now to proceed to checkout.</p>
            <div class="mt-6 flex flex-wrap justify-center gap-3">
              <a href="#/products" class="chamfer-btn bg-sky-600 px-6 py-3 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Browse Digital Products</a>
              <a href="#/services" class="kx-card-alt rounded-lg px-6 py-3 text-xs font-semibold kx-text">Explore Services</a>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  const total = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 1), 0);
  const bal = Number(wallet?.balance || 0);
  const isDirect = checkoutMode === 'direct';
  const sufficient = bal >= total;
  const bkash = siteConfig?.bkashNumber || '+880 1838 403958';
  const nagad = siteConfig?.nagadNumber || '+880 1838 403958';
  const rocket = siteConfig?.rocketNumber || '+880 1838 403958';
  const payNote = siteConfig?.paymentInstructions || 'Send Money (Personal) to the number below and enter your Transaction ID (TrxID) to submit your order.';

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-5">
          <div>
            <p class="text-xs font-semibold tracking-[0.22em] text-orange-600 dark:text-[#FF5500]">SECURE ORDER CHECKOUT</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text sm:text-4xl">Complete Your Order</h1>
          </div>
          <a href="#/products" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text hover:border-sky-500">← Continue Shopping</a>
        </div>

        <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <!-- Left: Order Items & Summary -->
          <div class="space-y-4 lg:col-span-5">
            <div class="kx-card rounded-2xl p-6">
              <h2 class="font-display text-lg font-bold kx-text">Order Summary (${items.length} ${items.length === 1 ? 'Item' : 'Items'})</h2>
              <div class="mt-4 space-y-3">
                ${items
                  .map((it) => {
                    const brand = getProductBrandVisual(it);
                    const sub = Number(it.price || 0) * Number(it.qty || 1);
                    return `
                      <div class="kx-card-alt flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
                        <div class="flex min-w-0 items-center gap-3">
                          <div class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br ${brand.bg}">
                            ${
                              it.imageUrl
                                ? `<img src="${esc(it.imageUrl)}" alt="${esc(it.title)}" class="h-full w-full object-cover" />`
                                : `<div class="flex h-8 w-8 items-center justify-center rounded-md bg-white/95">${brand.icon}</div>`
                            }
                          </div>
                          <div class="min-w-0">
                            <p class="truncate font-display text-sm font-bold kx-text">${esc(it.title)}</p>
                            <p class="mt-0.5 kx-subtle">${esc(it.category || 'Digital')} · ৳${Number(it.price || 0).toLocaleString()} / ${esc(it.billingUnit || 'unit')}</p>
                          </div>
                        </div>
                        <div class="flex shrink-0 flex-col items-end gap-1.5">
                          <span class="font-mono text-sm font-extrabold text-orange-600 dark:text-[#FF5500]">৳${sub.toLocaleString()}</span>
                          <div class="flex items-center gap-1.5">
                            <button type="button" data-co-dec="${esc(it.id)}" class="kx-card h-6 w-6 rounded font-bold kx-text">−</button>
                            <span class="w-4 text-center font-mono font-bold kx-text">${Number(it.qty || 1)}</span>
                            <button type="button" data-co-inc="${esc(it.id)}" class="kx-card h-6 w-6 rounded font-bold kx-text">+</button>
                            <button type="button" data-co-rem="${esc(it.id)}" class="ml-1 text-rose-600 hover:underline dark:text-rose-400" title="Remove">✕</button>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>

              <div class="mt-5 space-y-2 border-t kx-border pt-4 text-sm">
                <div class="flex items-center justify-between">
                  <span class="kx-muted">Your KLORIX Wallet Balance</span>
                  <span class="font-mono font-bold text-sky-600 dark:text-[#00D2FF]">৳${bal.toLocaleString()}</span>
                </div>
                <div class="flex items-center justify-between text-base">
                  <span class="font-display font-bold kx-text">Total Payable</span>
                  <span class="font-mono text-2xl font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">${total > 0 ? `৳${total.toLocaleString()}` : 'Free'}</span>
                </div>
              </div>
            </div>

            <!-- Live Payment Numbers Card -->
            <div class="hud-frame rounded-2xl p-6 text-xs">
              <p class="font-bold uppercase tracking-wider text-orange-600 dark:text-[#FF5500]">Official KLORIX Payment Numbers</p>
              <p class="mt-1 leading-relaxed kx-muted">${esc(payNote)}</p>
              <div class="mt-4 space-y-2.5">
                <div class="kx-card-alt flex items-center justify-between rounded-xl px-3.5 py-2.5">
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-pink-600 dark:text-pink-400">bKash Personal</span>
                    <span class="font-mono text-sm font-extrabold kx-text">${esc(bkash)}</span>
                  </div>
                  <button type="button" data-copy-text="${esc(bkash)}" class="kx-card rounded-lg px-3 py-1.5 text-[11px] font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy</button>
                </div>
                <div class="kx-card-alt flex items-center justify-between rounded-xl px-3.5 py-2.5">
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-orange-600 dark:text-[#FF5500]">Nagad Personal</span>
                    <span class="font-mono text-sm font-extrabold kx-text">${esc(nagad)}</span>
                  </div>
                  <button type="button" data-copy-text="${esc(nagad)}" class="kx-card rounded-lg px-3 py-1.5 text-[11px] font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy</button>
                </div>
                <div class="kx-card-alt flex items-center justify-between rounded-xl px-3.5 py-2.5">
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">Rocket Personal</span>
                    <span class="font-mono text-sm font-extrabold kx-text">${esc(rocket)}</span>
                  </div>
                  <button type="button" data-copy-text="${esc(rocket)}" class="kx-card rounded-lg px-3 py-1.5 text-[11px] font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Payment Method & Order Submission Form -->
          <div class="lg:col-span-7">
            <form id="page-checkout-form" class="kx-card rounded-2xl p-6 sm:p-8">
              <h2 class="font-display text-xl font-bold kx-text">Select Payment Method</h2>
              <p class="mt-1 text-xs kx-muted">Pay directly via bKash / Nagad / Rocket TrxID, or pay instantly from your KLORIX Wallet balance.</p>

              <div class="kx-card-alt mt-5 grid grid-cols-2 gap-2 rounded-xl p-1.5">
                <button type="button" id="page-co-mode-direct" class="rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${isDirect ? 'bg-orange-600 text-white shadow-sm' : 'kx-muted hover:text-orange-600'}">
                  bKash / Nagad / Rocket
                </button>
                <button type="button" id="page-co-mode-wallet" class="rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${!isDirect ? 'bg-sky-600 text-white shadow-sm dark:bg-[#00D2FF] dark:text-[#081024]' : 'kx-muted hover:text-sky-600'}">
                  KLORIX Wallet (৳${bal.toLocaleString()})
                </button>
              </div>

              ${
                isDirect
                  ? `<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label class="block text-xs font-medium kx-muted">Payment Method</label>
                        <select id="pco-method" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm font-semibold">
                          <option value="bKash Personal">bKash Personal</option>
                          <option value="Nagad Personal">Nagad Personal</option>
                          <option value="Rocket Personal">Rocket Personal</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                        </select>
                      </div>
                      <div>
                        <label class="block text-xs font-medium kx-muted">Your Sender Number</label>
                        <input id="pco-sender" type="text" maxlength="40" placeholder="01XXXXXXXXX" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 font-mono text-sm" />
                      </div>
                      <div class="sm:col-span-2">
                        <label class="block text-xs font-medium kx-muted">Transaction ID (TrxID) <span class="text-rose-500">*</span></label>
                        <input id="pco-trx" type="text" ${total > 0 ? 'required' : ''} maxlength="120" placeholder="e.g. BK9X4T2M8Q" class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 font-mono text-sm" />
                      </div>
                    </div>`
                  : `<div class="kx-card-alt mt-5 rounded-xl p-4 text-xs">
                      <p class="font-bold ${sufficient ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
                        ${sufficient ? 'Wallet balance is ready for instant checkout!' : `Insufficient wallet balance (Need ৳${(total - bal).toLocaleString()} more).`}
                      </p>
                      <p class="mt-1 kx-muted">
                        ${sufficient ? `৳${total.toLocaleString()} will be deducted from your KLORIX Wallet immediately upon confirmation.` : 'Switch to bKash / Nagad / Rocket above OR add money to your wallet in Dashboard.'}
                      </p>
                    </div>`
              }

              <div class="mt-5">
                <label class="block text-xs font-medium kx-muted">Delivery Email / Account Info / Instructions</label>
                <textarea id="pco-req" rows="3" maxlength="1100" placeholder="Enter your Gmail for Canva/AI invite, WhatsApp number, or project instructions..." class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm">${esc(user.email || '')}</textarea>
              </div>

              <div id="pco-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-semibold"></div>

              <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-5">
                <span class="text-xs kx-subtle">Track live status &amp; downloads inside Dashboard → My Orders.</span>
                ${
                  !isDirect && !sufficient
                    ? `<button type="button" id="btn-pco-recharge" class="chamfer-btn bg-orange-600 px-7 py-3 text-sm font-bold text-white hover:bg-orange-500">
                        Add Money to Wallet →
                      </button>`
                    : `<button type="submit" id="btn-pco-submit" class="chamfer-btn bg-sky-600 px-8 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                        ${isDirect ? 'Confirm & Submit Order' : 'Confirm & Pay from Wallet'}
                      </button>`
                }
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}
