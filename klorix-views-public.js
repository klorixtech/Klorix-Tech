// KLORIX TECH — Public Pages, Products Storefront, Legal Pages & Full-Scale Member Portfolio Renderer
// Supports Crisp Light Professional Theme (default) + Deep-Tech Sapphire Navy Dark Theme seamlessly.

import { renderCvMakerWorkspaceHtml } from './klorix-cv-maker.js?v=20261227b';
import { renderReelsMakerWorkspaceHtml } from './klorix-reels-maker.js?v=20261231r';
import { renderQrMakerWorkspaceHtml } from './klorix-qr-maker.js?v=20261227b';
import { renderPdfStudioWorkspaceHtml } from './klorix-pdf-studio.js?v=20261230e';
import { renderVideoEditorWorkspaceHtml } from './klorix-video-editor.js?v=20261230n';
import { renderCaptionStudioWorkspaceHtml } from './klorix-caption-studio.js?v=20261230t';
import { renderLeadStudioWorkspaceHtml } from './klorix-lead-studio.js?v=20261230t';
import { renderAgentStudioWorkspaceHtml } from './klorix-agent-studio.js?v=20261230u';
import { renderFlowrixWorkspaceHtml } from './klorix-flowrix.js?v=20261227b';
import { renderKeywordResearchWorkspaceHtml } from './klorix-keyword-research.js?v=20261230e';
import { renderKeyRushWorkspaceHtml } from './klorix-keyrush.js?v=20261231j';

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


const CLEAN_TOOL_SLUGS = {
  tool_inhouse_keyword_research: 'keyword-research',
  tool_inhouse_cv_maker: 'cv-maker',
  tool_inhouse_reels_maker: 'reels-maker',
  tool_inhouse_qr_studio: 'qr-code-studio',
  tool_inhouse_pdf_studio: 'pdf-studio',
  tool_inhouse_video_editor: 'cutix',
  tool_inhouse_captionix: 'subflow',
  tool_inhouse_leadix: 'leadpilot',
  tool_inhouse_agentix: 'buildpilot',
  tool_inhouse_flowrix: 'flowrix',
  tool_inhouse_keyrush: 'keyrush',
  tool_ext_klorix_panel: 'klorix-panel',
  tool_ext_klorix_stock: 'klorix-stock',
};
export function cleanToolPath(id) {
  const s = CLEAN_TOOL_SLUGS[String(id || '').trim()];
  return s ? `/tools/${s}` : `/tool/${encodeURIComponent(String(id || ''))}`;
}
export function cleanProductPath(id) {
  if (String(id || '').trim() === 'prod_blogger_portfolio_theme_free') return '/products/blogger-portfolio-theme';
  return `/product/${encodeURIComponent(String(id || ''))}`;
}

// Per-Section Crisp Aspect-Preserving Open-Ended PCB Circuit Traces
// Uses corner-pinned fixed-aspect SVGs (preserveAspectRatio="x*Y* meet") so solder-via circles stay 100% round
// and 45° corners never warp or squish on ANY viewport height/width, while keeping all headings 100% clear!
function renderSectionCircuit(variant = 'hero') {
  const topRightCorner = (fillVar = 'var(--kx-bg)', primaryVar = 'var(--kx-circuit-stroke)') => `
    <svg class="pointer-events-none absolute top-0 right-0 h-[84px] w-[260px] sm:h-[108px] sm:w-[390px] lg:h-[120px] lg:w-[460px]" style="opacity: calc(var(--kx-circuit-opacity) * 0.82);" viewBox="0 0 460 120" preserveAspectRatio="xMaxYMin meet" fill="none">
      <path d="M460 22 H256 L224 54 H72" stroke="${primaryVar}" stroke-opacity="0.32" stroke-width="1.25" />
      <path d="M460 22 H256 L224 54 H72" stroke="${primaryVar}" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-med" />
      <circle cx="72" cy="54" r="3.5" fill="${fillVar}" stroke="${primaryVar}" stroke-width="1.55" class="via-pulse" />

      <path d="M460 66 H344 L318 92 H214" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.26" stroke-width="1.15" />
      <path d="M460 66 H344 L318 92 H214" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.76" stroke-width="1.55" class="signal-flow-fast" style="animation-delay: -1.8s;" />
      <circle cx="214" cy="92" r="3.2" fill="${fillVar}" stroke="var(--kx-circuit-secondary)" stroke-width="1.45" />
    </svg>
  `;

  const bottomLeftCorner = (fillVar = 'var(--kx-bg)', strokeVar = 'var(--kx-circuit-secondary)') => `
    <svg class="pointer-events-none absolute bottom-0 left-0 h-[76px] w-[240px] sm:h-[96px] sm:w-[360px] lg:h-[110px] lg:w-[430px]" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 430 110" preserveAspectRatio="xMinYMax meet" fill="none">
      <path d="M0 84 H186 L218 52 H356" stroke="${strokeVar}" stroke-opacity="0.3" stroke-width="1.25" />
      <path d="M0 84 H186 L218 52 H356" stroke="${strokeVar}" stroke-opacity="0.82" stroke-width="1.7" class="signal-flow-fast" style="animation-delay: -1.2s;" />
      <circle cx="356" cy="52" r="3.4" fill="${fillVar}" stroke="${strokeVar}" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.1s;" />
    </svg>
  `;

  const bottomRightCorner = (fillVar = 'var(--kx-bg)', strokeVar = 'var(--kx-circuit-secondary)') => `
    <svg class="pointer-events-none absolute right-0 bottom-0 h-[76px] w-[240px] sm:h-[96px] sm:w-[360px] lg:h-[110px] lg:w-[430px]" style="opacity: calc(var(--kx-circuit-opacity) * 0.78);" viewBox="0 0 430 110" preserveAspectRatio="xMaxYMax meet" fill="none">
      <path d="M430 84 H244 L212 52 H74" stroke="${strokeVar}" stroke-opacity="0.3" stroke-width="1.25" />
      <path d="M430 84 H244 L212 52 H74" stroke="${strokeVar}" stroke-opacity="0.82" stroke-width="1.7" class="signal-flow-med" style="animation-delay: -1.6s;" />
      <circle cx="74" cy="52" r="3.4" fill="${fillVar}" stroke="${strokeVar}" stroke-width="1.55" class="via-pulse" style="animation-delay: -0.9s;" />
    </svg>
  `;

  const templates = {
    hero: `
      <!-- DESKTOP HERO OPEN-ENDED PCB TRACES (Balanced on BOTH Left/Top & Right/Bottom — Text & Portrait Zones Clear!) -->
      <svg class="hidden h-full w-full lg:block" style="opacity: var(--kx-circuit-opacity);" viewBox="0 0 1920 760" preserveAspectRatio="xMidYMid slice" fill="none">
        <!-- TOP-LEFT Trace 1 -->
        <path d="M0 54 H210 L246 90 H470" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M0 54 H210 L246 90 H470" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.88" stroke-width="1.8" class="signal-flow-med" />
        <circle cx="470" cy="90" r="3.6" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" />

        <!-- TOP-LEFT Trace 2 -->
        <path d="M680 0 V46 L724 90 H910" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.28" stroke-width="1.2" />
        <path d="M680 0 V46 L724 90 H910" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.65" class="signal-flow-fast" style="animation-delay: -1.4s;" />
        <circle cx="910" cy="90" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" />

        <!-- CENTER-TOP Open-Ended Dropper -->
        <path d="M980 0 V74 L946 108 V168" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.26" stroke-width="1.15" />
        <path d="M980 0 V74 L946 108 V168" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.8" stroke-width="1.6" class="signal-flow-med" style="animation-delay: -2.2s;" />
        <circle cx="946" cy="168" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" style="animation-delay: -1.1s;" />

        <!-- BOTTOM-LEFT Trace 1 (Blue) -->
        <path d="M0 618 H158 L196 656 H488" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M0 618 H158 L196 656 H488" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.8" class="signal-flow-fast" style="animation-delay: -0.7s;" />
        <circle cx="488" cy="656" r="3.6" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.6" class="via-pulse" style="animation-delay: -0.6s;" />

        <!-- BOTTOM-LEFT Trace 2 (Orange — 42px Below Blue Trace, Zero Overlap) -->
        <path d="M58 760 V726 L86 698 H286" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.2" />
        <path d="M58 760 V726 L86 698 H286" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.65" class="signal-flow-med" style="animation-delay: -2.8s;" />
        <circle cx="286" cy="698" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />

        <!-- TOP-RIGHT Open-Ended Trace -->
        <path d="M1920 48 H1690 L1652 86 H1480" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
        <path d="M1920 48 H1690 L1652 86 H1480" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-fast" style="animation-delay: -1.9s;" />
        <circle cx="1480" cy="86" r="3.5" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.5s;" />

        <!-- BOTTOM-CENTER Open-Ended Accent -->
        <path d="M770 760 V716 L806 680 H958" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.28" stroke-width="1.2" />
        <path d="M770 760 V716 L806 680 H958" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.65" class="signal-flow-fast" style="animation-delay: -3.5s;" />
        <circle cx="958" cy="680" r="3.3" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" style="animation-delay: -0.9s;" />
      </svg>

      <!-- MOBILE & TABLET HERO TRACES (Aspect-Preserving Top & Bottom Strips — Zero Stretching!) -->
      <svg class="pointer-events-none absolute top-0 left-0 block h-[78px] w-full lg:hidden" style="opacity: calc(var(--kx-circuit-opacity) * 0.9);" viewBox="0 0 420 78" preserveAspectRatio="xMidYMin meet" fill="none">
        <path d="M0 18 H84 L106 40 H184" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M0 18 H84 L106 40 H184" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.75" class="signal-flow-fast" />
        <circle cx="184" cy="40" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />

        <path d="M420 24 H332 L310 46 H242" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.32" stroke-width="1.2" />
        <path d="M420 24 H332 L310 46 H242" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.84" stroke-width="1.7" class="signal-flow-med" style="animation-delay: -1.4s;" />
        <circle cx="242" cy="46" r="3.1" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.45" />
      </svg>
      <svg class="pointer-events-none absolute bottom-0 left-0 block h-[74px] w-full lg:hidden" style="opacity: calc(var(--kx-circuit-opacity) * 0.88);" viewBox="0 0 420 74" preserveAspectRatio="xMidYMax meet" fill="none">
        <path d="M0 54 H84 L106 32 H188" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M0 54 H84 L106 32 H188" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-med" style="animation-delay: -1.8s;" />
        <circle cx="188" cy="32" r="3.2" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" class="via-pulse" />

        <path d="M420 44 H334 L312 62 H238" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M420 44 H334 L312 62 H238" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-fast" style="animation-delay: -0.6s;" />
        <circle cx="238" cy="62" r="3.1" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.45" />
      </svg>
    `,
    philosophy: `${topRightCorner('var(--kx-bg-band)', 'var(--kx-circuit-stroke)')}${bottomLeftCorner('var(--kx-bg-band)', 'var(--kx-circuit-secondary)')}`,
    offerings: `${topRightCorner('var(--kx-bg)', 'var(--kx-circuit-stroke)')}${bottomLeftCorner('var(--kx-bg)', 'var(--kx-circuit-secondary)')}`,
    members: `${topRightCorner('var(--kx-bg-band)', 'var(--kx-circuit-stroke)')}${bottomRightCorner('var(--kx-bg-band)', 'var(--kx-circuit-secondary)')}`,
    announcements: `${topRightCorner('var(--kx-bg)', 'var(--kx-circuit-stroke)')}${bottomLeftCorner('var(--kx-bg)', 'var(--kx-circuit-secondary)')}`,
    contact: `${topRightCorner('var(--kx-bg)', 'var(--kx-circuit-stroke)')}${bottomLeftCorner('var(--kx-bg)', 'var(--kx-circuit-secondary)')}`,
    banner: `
      <svg class="pointer-events-none absolute top-0 right-0 h-full w-[380px] sm:w-[480px]" style="opacity: calc(var(--kx-circuit-opacity) * 0.8);" viewBox="0 0 480 280" preserveAspectRatio="xMaxYMid meet" fill="none">
        <path d="M480 34 H260 L222 72 H72" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M480 34 H260 L222 72 H72" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.84" stroke-width="1.75" class="signal-flow-fast" />
        <circle cx="72" cy="72" r="3.4" fill="var(--kx-surface)" stroke="var(--kx-circuit-stroke)" stroke-width="1.5" class="via-pulse" />

        <path d="M480 218 H292 L256 182 H130" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.2" />
        <path d="M480 218 H292 L256 182 H130" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.8" stroke-width="1.65" class="signal-flow-med" style="animation-delay: -1.2s;" />
        <circle cx="130" cy="182" r="3.4" fill="var(--kx-surface)" stroke="var(--kx-circuit-secondary)" stroke-width="1.5" />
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
function renderAutoTechVisual(item, isExternalTool, targetHref = '', extraAttrs = '') {
  const hay = `${item.title || ''} ${item.category || ''}`.toLowerCase();
  let iconName = 'cpu';
  if (hay.includes('qr')) iconName = 'qr-code';
  else if (hay.includes('cv') || hay.includes('resume')) iconName = 'file-text';
  else if (hay.includes('keyword') || hay.includes('seo') || hay.includes('search')) iconName = 'search';
  else if (hay.includes('panel') || hay.includes('smm')) iconName = 'trending-up';
  else if (hay.includes('stock') || hay.includes('adobe')) iconName = 'images';
  else if (hay.includes('ai') || hay.includes('bot') || hay.includes('agent')) iconName = 'sparkles';
  else if (hay.includes('marketing') || hay.includes('ads') || hay.includes('growth')) iconName = 'trending-up';
  else if (hay.includes('graphic') || hay.includes('design') || hay.includes('brand')) iconName = 'palette';
  else if (hay.includes('video') || hay.includes('edit') || hay.includes('motion')) iconName = 'film';
  else if (hay.includes('web') || hay.includes('software') || hay.includes('code')) iconName = 'code-2';
  else if (isExternalTool) iconName = 'globe';
  else if (item.itemType === 'tool') iconName = 'wrench';

  const isTool = item.itemType === 'tool';
  const heightCls = isTool ? 'h-40' : 'h-32';
  const moduleTag = isExternalTool ? 'EXTERNAL PREMIUM' : isTool ? 'KLORIX MODULE' : 'AGENCY SYSTEM';
  const primaryStroke = isExternalTool ? 'var(--kx-circuit-secondary)' : 'var(--kx-circuit-stroke)';
  const secondaryStroke = isExternalTool ? 'var(--kx-circuit-stroke)' : 'var(--kx-circuit-secondary)';
  const iconTone = isExternalTool ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]';
  const resolvedHref = targetHref || cleanProductPath(item.id);

  return `
    <a href="${resolvedHref}" ${extraAttrs} class="kx-card-alt group/vis relative block ${heightCls} w-full overflow-hidden border-b kx-border">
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
    .filter((m) => m.featured === true && m.memberTier !== 'community')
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
  const rawScale = Number(m.heroScale ?? 100);
  const photo = String(m.heroPhotoUrl || m.avatarUrl || '');
  const isTahasinHosted = photo.includes('/media/tahasin.png');
  const effectiveScale = isTahasinHosted ? rawScale * 1.12 : rawScale;
  const scale = Math.max(60, Math.min(145, effectiveScale)) / 100;
  const offY = Math.max(-40, Math.min(40, Number(m.heroOffsetY ?? 0)));
  const flipX = m.heroFlip ? -1 : 1;
  if (scale === 1 && offY === 0 && flipX === 1) return '';
  return `transform: translateY(${offY}px) scaleX(${flipX}) scale(${scale.toFixed(3)}); transform-origin: bottom center;`;
}

// Tight, Cohesive Executive-Team Slot Geometry — Keeps Portraits Proportional, Close Together & Never Buries #6+ in the Back!
function computeHeroSlotStyle(slotKey, occupiedKeys, totalCount, hasExplicitSlot) {
  // Compact centered layouts for 1–3 auto-placed members
  if (!hasExplicitSlot && totalCount === 1) {
    return { left: 50, bottom: 0, h: 94, w: 62, z: 40, dim: 'brightness-100', accent: '#0284c7' };
  }
  if (!hasExplicitSlot && totalCount === 2) {
    return slotKey === 'center'
      ? { left: 63, bottom: 0, h: 92, w: 50, z: 40, dim: 'brightness-100', accent: '#0284c7' }
      : { left: 35, bottom: 2, h: 84, w: 44, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' };
  }
  if (!hasExplicitSlot && totalCount === 3) {
    if (slotKey === 'center') return { left: 50, bottom: 0, h: 93, w: 44, z: 40, dim: 'brightness-100', accent: '#0284c7' };
    return slotKey === 'left-inner'
      ? { left: 24, bottom: 3, h: 82, w: 37, z: 28, dim: 'brightness-[0.97]', accent: '#ea580c' }
      : { left: 76, bottom: 3, h: 82, w: 37, z: 28, dim: 'brightness-[0.97]', accent: '#ea580c' };
  }

  const hasLeftFar = occupiedKeys.has('left-far');
  const hasRightFar = occupiedKeys.has('right-far');
  const hasLeftEdge = occupiedKeys.has('left-edge');
  const hasRightEdge = occupiedKeys.has('right-edge');

  // 8–9+ Member Full Wing Formation (Uniformly Distributed, Cohesive Heights, Clear Faces!)
  if (hasLeftFar || hasRightFar || totalCount >= 8) {
    const map9 = {
      'left-far': { left: 6.5, bottom: 5, h: 68, w: 22, z: 10, dim: 'brightness-[0.95]', accent: '#0284c7' },
      'left-edge': { left: 17, bottom: 4, h: 73, w: 24, z: 16, dim: 'brightness-[0.96]', accent: '#ea580c' },
      'left-outer': { left: 27.5, bottom: 3, h: 78, w: 26, z: 22, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'left-inner': { left: 38.5, bottom: 1.5, h: 84, w: 28, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      center: { left: 50, bottom: 0, h: 91, w: 32, z: 40, dim: 'brightness-100', accent: '#0284c7' },
      'right-inner': { left: 61.5, bottom: 1.5, h: 84, w: 28, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      'right-outer': { left: 72.5, bottom: 3, h: 78, w: 26, z: 22, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'right-edge': { left: 83, bottom: 4, h: 73, w: 24, z: 16, dim: 'brightness-[0.96]', accent: '#ea580c' },
      'right-far': { left: 93.5, bottom: 5, h: 68, w: 22, z: 10, dim: 'brightness-[0.95]', accent: '#0284c7' },
    };
    if (map9[slotKey]) return map9[slotKey];
  }

  // 7-Member Symmetric Studio Lineup (Generous Breathing Room Around Center So Every Face & Shoulder Is Crystal Clear!)
  if ((hasLeftEdge && hasRightEdge) || totalCount === 7) {
    const map7 = {
      'left-edge': { left: 7.5, bottom: 4.5, h: 73, w: 24, z: 14, dim: 'brightness-[0.96]', accent: '#ea580c' },
      'left-outer': { left: 20.5, bottom: 3, h: 78, w: 26, z: 20, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'left-inner': { left: 34.5, bottom: 1.5, h: 84, w: 29, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      center: { left: 50, bottom: 0, h: 91, w: 33, z: 40, dim: 'brightness-100', accent: '#0284c7' },
      'right-inner': { left: 65.5, bottom: 1.5, h: 84, w: 29, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      'right-outer': { left: 79.5, bottom: 3, h: 78, w: 26, z: 20, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'right-edge': { left: 92.5, bottom: 4.5, h: 73, w: 24, z: 14, dim: 'brightness-[0.96]', accent: '#ea580c' },
    };
    if (map7[slotKey]) return map7[slotKey];
  }

  // 6-Member Balanced Lineup (Clear Breathing Room Around Center — Zero Crowding!)
  if (hasLeftEdge || hasRightEdge || totalCount === 6) {
    const shiftRight = hasLeftEdge && !hasRightEdge ? 4.5 : !hasLeftEdge && hasRightEdge ? -4.5 : 0;
    const map6 = {
      'left-edge': { left: 8.5 + shiftRight * 0.2, bottom: 4, h: 74, w: 25, z: 14, dim: 'brightness-[0.96]', accent: '#ea580c' },
      'left-outer': { left: 22 + shiftRight * 0.4, bottom: 2.5, h: 79, w: 28, z: 20, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'left-inner': { left: 36 + shiftRight * 0.7, bottom: 1.2, h: 85, w: 30, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      center: { left: 51 + shiftRight, bottom: 0, h: 91, w: 35, z: 40, dim: 'brightness-100', accent: '#0284c7' },
      'right-inner': { left: 67.5 + shiftRight * 0.85, bottom: 1.2, h: 85, w: 30, z: 30, dim: 'brightness-[0.98]', accent: '#ea580c' },
      'right-outer': { left: 83 + shiftRight * 0.85, bottom: 2.5, h: 79, w: 28, z: 20, dim: 'brightness-[0.97]', accent: '#0284c7' },
      'right-edge': { left: 91.5 + shiftRight * 0.2, bottom: 4, h: 74, w: 25, z: 14, dim: 'brightness-[0.96]', accent: '#ea580c' },
    };
    if (map6[slotKey]) return map6[slotKey];
  }

  // Classic Tight 4–5 Member Studio Pyramid (Shoulder-to-Shoulder, Crisp Proportions)
  const map5 = {
    'left-outer': { left: 15.5, bottom: 3.5, h: 76, w: 31, z: 16, dim: 'brightness-[0.96]', accent: '#0284c7' },
    'left-inner': { left: 32, bottom: 1.5, h: 84, w: 34, z: 28, dim: 'brightness-[0.98]', accent: '#ea580c' },
    center: { left: 50, bottom: 0, h: 93, w: 39, z: 40, dim: 'brightness-100', accent: '#0284c7' },
    'right-inner': { left: 68, bottom: 1.5, h: 84, w: 34, z: 28, dim: 'brightness-[0.98]', accent: '#ea580c' },
    'right-outer': { left: 84.5, bottom: 3.5, h: 76, w: 31, z: 16, dim: 'brightness-[0.96]', accent: '#0284c7' },
  };
  if (map5[slotKey]) return map5[slotKey];

  // Overflow 10th+ wing members
  const isLeftExtra = String(slotKey).startsWith('extra-left');
  const step = Number(String(slotKey).split('-').pop()) || 1;
  return {
    left: isLeftExtra ? Math.max(5, 8 - step * 1.5) : Math.min(95, 92 + step * 1.5),
    bottom: Math.min(10, 6 + step * 1.2),
    h: Math.max(60, 66 - step * 2),
    w: 22,
    z: Math.max(4, 9 - step),
    dim: 'brightness-[0.93]',
    accent: isLeftExtra ? '#0284c7' : '#ea580c',
  };
}

// Dynamic Cutout PNG Squad Formation — Supports 1 to 12+ Members Cleanly With True Foreground Hover Highlight!
function renderHeroSquadFormation(members) {
  const { activeList, hasExplicitSlot } = resolveHeroSquadSlots(members);
  const photoList = activeList.filter(({ member: m }) => Boolean(String(m.heroPhotoUrl || m.avatarUrl || '').trim()));

  if (photoList.length === 0) {
    return `
      <div class="relative -mx-2 flex h-[250px] w-[calc(100%+1rem)] items-end justify-center overflow-visible sm:mx-0 sm:h-[390px] sm:w-full lg:h-[510px] xl:h-[540px]">
        <!-- Clean Airy Open-Ended Framing Traces While Portraits Load (Zero Odd Silhouettes!) -->
        <div class="kx-section-circuit pointer-events-none absolute -inset-x-3 -top-6 bottom-0 flex items-center justify-center sm:-inset-x-6 sm:-top-8" style="opacity: calc(var(--kx-circuit-opacity) * 0.9);">
          <svg class="h-full w-full" viewBox="0 0 840 500" preserveAspectRatio="xMidYMid meet" fill="none">
            <path d="M12 104 H168 L216 56 H322" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
            <path d="M12 104 H168 L216 56 H322" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.8" class="signal-flow-med" />
            <circle cx="322" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />
            <path d="M828 114 H672 L624 66 H530" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
            <path d="M828 114 H672 L624 66 H530" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-fast" style="animation-delay: -1.6s;" />
            <circle cx="530" cy="66" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.1s;" />
          </svg>
        </div>
        <div class="pointer-events-none absolute bottom-3 left-1/2 h-20 w-[86%] -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-500/12 via-sky-500/20 to-orange-500/12 blur-3xl sm:bottom-4 sm:h-24"></div>
      </div>
    `;
  }

  const totalCount = photoList.length;
  const occupiedKeys = new Set(photoList.map((x) => x.slotKey));

  const figures = photoList
    .map(({ slotKey, member: m }) => {
      const slot = computeHeroSlotStyle(slotKey, occupiedKeys, totalCount, hasExplicitSlot);
      const heroPhoto = String(m.heroPhotoUrl || m.avatarUrl || '').trim();
      const imgTransform = buildMemberImgTransform(m);
      const posStyle = `left:${slot.left}%; bottom:${slot.bottom}%; height:${slot.h}%; width:${slot.w}%; --kx-z:${slot.z};`;
      return `
        <button
          type="button"
          data-open-portfolio="${esc(m.portfolioSlug)}"
          style="${posStyle}"
          class="hero-squad-member group absolute flex flex-col items-center justify-end focus:outline-none"
          aria-label="Open ${esc(m.displayName)}'s Portfolio"
        >
          <img
            src="${esc(heroPhoto)}"
            alt="${esc(m.displayName)}"
            referrerpolicy="no-referrer"
            ${imgTransform ? `style="${imgTransform}"` : ''}
            class="hero-member-visual png-cutout-fade h-full w-full object-contain object-bottom ${slot.dim} transition-all duration-300 drop-shadow-[0_12px_22px_rgba(15,23,42,0.2)] dark:drop-shadow-[0_16px_30px_rgba(0,0,0,0.82)]"
          />
          <span class="kx-card pointer-events-none absolute bottom-6 left-1/2 z-[70] -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-center opacity-0 shadow-2xl backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:bottom-10 sm:px-3.5 sm:py-2">
            <span class="block font-display text-[11px] font-bold kx-text sm:text-xs">${esc(m.displayName)}</span>
            <span class="block text-[10px] font-medium text-sky-600 dark:text-[#00D2FF] sm:text-[11px]">${esc(m.roleTitle)}</span>
          </span>
        </button>
      `;
    })
    .join('');

  return `
    <div class="relative -mx-2 flex h-[250px] w-[calc(100%+1rem)] items-end justify-center overflow-visible sm:mx-0 sm:h-[390px] sm:w-full lg:h-[510px] xl:h-[540px]">
      <!-- Minimal Airy Open-Ended Framing Traces High Above Portraits (Zero Lines Behind/Under Faces or Bottom Fade!) -->
      <div class="kx-section-circuit pointer-events-none absolute -inset-x-3 -top-6 bottom-0 flex items-center justify-center sm:-inset-x-6 sm:-top-8" style="opacity: calc(var(--kx-circuit-opacity) * 0.9);">
        <svg class="h-full w-full" viewBox="0 0 840 500" preserveAspectRatio="xMidYMid meet" fill="none">
          <!-- Left Upper Open-Ended Trace High Above Left Portraits -->
          <path d="M12 104 H168 L216 56 H322" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.32" stroke-width="1.25" />
          <path d="M12 104 H168 L216 56 H322" stroke="var(--kx-circuit-stroke)" stroke-opacity="0.86" stroke-width="1.8" class="signal-flow-med" />
          <circle cx="322" cy="56" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-stroke)" stroke-width="1.55" class="via-pulse" />

          <!-- Right Upper Open-Ended Trace High Above Right Portraits -->
          <path d="M828 114 H672 L624 66 H530" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.3" stroke-width="1.25" />
          <path d="M828 114 H672 L624 66 H530" stroke="var(--kx-circuit-secondary)" stroke-opacity="0.82" stroke-width="1.75" class="signal-flow-fast" style="animation-delay: -1.6s;" />
          <circle cx="530" cy="66" r="3.4" fill="var(--kx-bg)" stroke="var(--kx-circuit-secondary)" stroke-width="1.55" class="via-pulse" style="animation-delay: -1.1s;" />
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
        { num: '01', title: 'Canva Pro Team', meta: 'Own Email Invite · Brand Kits', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '/products' },
        { num: '02', title: 'AI Pro Workspaces', meta: 'Flagship AI Tools · Fast Delivery', tone: 'text-orange-600 dark:text-[#FF5500]', href: '/products' },
        { num: '03', title: 'KLORIX In-House Utilities', meta: 'CV Maker · QR Studio · SEO Kit', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '/tools' },
        { num: '04', title: 'Wallet & Direct TrxID', meta: 'bKash / Nagad / Wallet Checkout', tone: 'text-orange-600 dark:text-[#FF5500]', href: '/dashboard' },
      ]
    : [
        { num: '01', title: 'Digital Marketing & Ads', meta: 'Meta Ads · Google Ads · SEO & GA4', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '/services' },
        { num: '02', title: 'Graphic Design & Identity', meta: 'Logos · Brand Systems · Social Packs', tone: 'text-orange-600 dark:text-[#FF5500]', href: '/services' },
        { num: '03', title: 'Video Editing & Motion', meta: 'Reels · Commercials · Color Grading', tone: 'text-sky-600 dark:text-[#00D2FF]', href: '/services' },
        { num: '04', title: 'Web Software & AI Bots', meta: 'Custom Sites · Dashboards · Python AI', tone: 'text-orange-600 dark:text-[#FF5500]', href: '/services' },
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
  const primaryHref = String(activeSlide.ctaHref || '/tools').replace(/^#\//, '/');
  const secondaryHref = (primaryHref === '/services' || primaryHref === '/services') ? '/tools' : '/services';
  const secondaryLabel = (primaryHref === '/services' || primaryHref === '/services') ? 'Explore Tools' : 'Explore Services';

  return `
    <!-- MULTI-SLIDE HERO SECTION (Mobile: Headline -> Squad Portraits -> Description & 2-Col CTAs | Desktop: 2-Column Split) -->
    <section id="hero-slider-section" class="relative overflow-hidden border-b kx-border pt-20 pb-10 sm:pt-28 sm:pb-14 lg:pt-36 lg:pb-20">
      ${renderSectionCircuit('hero')}
      <div class="klorix-container relative z-10">
        <div class="grid grid-cols-1 items-center gap-y-5 sm:gap-y-6 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-5 xl:gap-x-10">
          <!-- Block 1: Eyebrow + Headline (Mobile Top, Desktop Left-Top) -->
          <div class="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end xl:col-span-5">
            <p class="mb-2.5 text-[11px] font-semibold tracking-[0.18em] text-sky-600 dark:text-[#00D2FF] sm:mb-3 sm:text-xs sm:tracking-[0.22em]">
              ${esc(activeSlide.kicker || 'KLORIX TECH · DIGITAL AGENCY & INNOVATION LAB')}
            </p>
            <h1 class="font-display font-extrabold leading-[1.06] tracking-tight kx-text" style="font-size: clamp(1.9rem, 4.1vw, 4.15rem); text-wrap: balance;">
              ${esc(headMain)}
              <span class="bg-gradient-to-r from-sky-600 via-sky-500 to-orange-500 bg-clip-text text-transparent dark:from-[#00D2FF] dark:via-[#38BDF8] dark:to-[#FF5500]">
                ${esc(headAccent)}
              </span>
            </h1>
          </div>

          <!-- Block 2: Squad Portraits / Active Visual (Mobile Right Below Headline, Wide Desktop Right Stage) -->
          <div class="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:self-center xl:col-span-7 xl:col-start-6">
            ${renderHeroSlideVisual(activeSlide, members)}
          </div>

          <!-- Block 3: Description + Action Buttons (Mobile Below Portraits, Desktop Left-Bottom) -->
          <div class="lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start xl:col-span-5">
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
          <div class="flex flex-wrap items-end justify-between gap-4 border-b-2 border-sky-300/80 pb-4 dark:border-[#00D2FF]/35">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">AGENCY SERVICES</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Digital Marketing, Graphic Design &amp; Video Editing</h2>
            </div>
            <a href="/services" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">View All Services →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${services.map((item) => renderOfferingCard(item)).join('')}
          </div>
        </div>

        <!-- 2. Tools Preview -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b-2 border-orange-300/80 pb-4 dark:border-orange-500/35">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">KLORIX TOOLS</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">External Premium Platforms &amp; In-House Tools</h2>
            </div>
            <a href="/tools" class="text-sm font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">Open Full Tools Hub →</a>
          </div>
          <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            ${tools.map((item) => renderOfferingCard(item, state)).join('')}
          </div>
        </div>

        <!-- 3. Digital Products Storefront Preview (5 across on wide desktop!) -->
        <div>
          <div class="flex flex-wrap items-end justify-between gap-4 border-b-2 border-sky-300/80 pb-4 dark:border-[#00D2FF]/35">
            <div>
              <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">DIGITAL PRODUCTS STORE</p>
              <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Canva Pro, AI Pro &amp; Software Licenses</h2>
            </div>
            <a href="/products" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Browse Full Store →</a>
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
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">KLORIX OFFICIAL TEAM</p>
            <h2 class="mt-1.5 font-display text-2xl font-bold kx-text sm:text-3xl">Verified Agency Roster</h2>
          </div>
          <a href="/members" class="text-sm font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Official Members →</a>
        </div>

        ${(() => {
          const coreTeam = members.filter((m) => m.memberTier !== 'community');
          const communityCount = members.filter((m) => m.memberTier === 'community').length;
          return coreTeam.length > 0
            ? `<div class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                ${coreTeam.slice(0, 8).map((m) => renderMemberCard(m, state.isAdmin)).join('')}
              </div>
              ${
                communityCount > 0
                  ? `<div class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border kx-border px-5 py-3.5 text-xs kx-muted">
                      <span>Plus <strong class="kx-text">${communityCount}</strong> creator${communityCount > 1 ? 's' : ''} with portfolios in <strong class="text-orange-600 dark:text-[#FF5500]">KLORIX Network</strong> (kept separate from the official agency roster).</span>
                      <a href="/network" class="font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">Explore Network →</a>
                    </div>`
                  : ''
              }`
            : `<div class="kx-card mt-8 rounded-2xl p-8 text-center">
                <p class="font-display text-lg font-bold kx-text">Official Members Appear Here Automatically</p>
                <p class="mx-auto mt-2 max-w-xl text-sm kx-muted">
                  Only accounts assigned as <strong>Official Member</strong> in the KLORIX Admin Panel appear in this Verified Agency Roster. Network portfolio accounts appear separately under Team → Network.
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
              ${(() => {
                const waNum = String(siteConfig.whatsappNumber || '+880 1838 403958').trim();
                let waDigits = waNum.replace(/\D+/g, '');
                if (waDigits.length === 11 && waDigits.startsWith('01')) waDigits = `88${waDigits}`;
                const waMsg = String(siteConfig.whatsappMessage || '').trim();
                const waHref = waDigits
                  ? `https://wa.me/${waDigits}${waMsg ? `?text=${encodeURIComponent(waMsg)}` : ''}`
                  : '';
                return waHref && siteConfig.whatsappEnabled !== false
                  ? `<p><span class="kx-subtle">WhatsApp:</span> <a href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">${esc(waNum)}</a></p>`
                  : '';
              })()}
              <div class="flex flex-wrap items-center gap-2.5 pt-2">
                ${
                  siteConfig.youtubeUrl
                    ? `<a href="${esc(siteConfig.youtubeUrl)}" target="_blank" rel="noopener noreferrer me" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text transition-colors hover:border-red-500/60 hover:text-red-600 dark:hover:text-red-400">
                        <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14C4.5 20.5 12 20.5 12 20.5s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.27 3.6-6.27 3.6z"/></svg>
                        <span>YouTube</span>
                      </a>`
                    : ''
                }
                ${
                  siteConfig.facebookUrl
                    ? `<a href="${esc(siteConfig.facebookUrl)}" target="_blank" rel="noopener noreferrer me" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text transition-colors hover:border-sky-500/60 hover:text-sky-600 dark:hover:text-[#00D2FF]">
                        <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24h11.495v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z"/></svg>
                        <span>Facebook</span>
                      </a>`
                    : ''
                }
              </div>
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
                <span class="text-xs kx-subtle">${user ? 'Signed in. Track replies in Dashboard → Inbox.' : 'Sign in with Google to submit directly to KLORIX Inbox.'}</span>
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

export function isInteractiveInHouseTool(item) {
  if (!item || item.itemType !== 'tool') return false;
  const hasCustomCode = Boolean(String(item.toolHtmlCode || '').trim());
  const isBuiltIn =
    item.actionUrl === 'builtin:keyword-research' ||
    item.actionUrl === 'builtin:cv' ||
    item.actionUrl === 'builtin:reels-maker' ||
    item.actionUrl === 'builtin:qr' ||
    item.actionUrl === 'builtin:pdf-studio' ||
    item.actionUrl === 'builtin:video-editor' ||
    item.actionUrl === 'builtin:captionix' ||
    item.actionUrl === 'builtin:leadix' ||
    item.actionUrl === 'builtin:agentix' ||
    item.actionUrl === 'builtin:flowrix' ||
    item.actionUrl === 'builtin:keyrush';
  return hasCustomCode || isBuiltIn;
}

export function isOfficialKlorixMember(state) {
  if (!state?.user) return false;
  if (state.isAdmin) return true;
  if (state.ownMember && state.ownMember.status === 'approved' && state.ownMember.memberTier !== 'community') {
    return true;
  }
  const uid = String(state.user.uid || '').trim();
  const email = String(state.user.email || '').trim().toLowerCase();
  return (Array.isArray(state.members) ? state.members : []).some((m) => {
    if (!m || m.memberTier === 'community' || (m.status && m.status !== 'approved')) return false;
    return (uid && (m.id === uid || m.uid === uid)) || (email && String(m.email || '').trim().toLowerCase() === email);
  });
}

export function hasUnlockedToolAccess(state, tool) {
  if (!state?.user || !tool) return false;
  if (state.isAdmin) return true;
  if (Number(tool.price || 0) <= 0) return true;
  const isMemberFreeTool =
    tool.id === 'tool_inhouse_leadix' ||
    tool.id === 'tool_inhouse_agentix' ||
    tool.actionUrl === 'builtin:leadix' ||
    tool.actionUrl === 'builtin:agentix';
  if (isMemberFreeTool && isOfficialKlorixMember(state)) return true;
  const orders = Array.isArray(state.orders) ? state.orders : [];
  const isDayPassTool = tool.id === 'tool_inhouse_leadix' || /per\s*day|24\s*h/i.test(String(tool.billingUnit || ''));
  const isMonthPassTool = tool.id === 'tool_inhouse_agentix' || /per\s*month|30\s*d/i.test(String(tool.billingUnit || ''));
  const nowMs = Date.now();
  return orders.some((o) => {
    if (String(o.serviceId || '') !== String(tool.id || '')) return false;
    if (!['delivered', 'processing', 'paid'].includes(String(o.status || '').toLowerCase())) return false;
    if (!isDayPassTool && !isMonthPassTool) return true;
    const raw = o.updatedAt || o.createdAt;
    const tsMs = raw?.toMillis ? raw.toMillis() : (raw?.seconds ? raw.seconds * 1000 : Date.parse(raw || '') || 0);
    const durationMs = isMonthPassTool ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    return tsMs > 0 && nowMs - tsMs < durationMs;
  });
}

// Distinct bold box-border theme for Service & Home Offering cards
function getOfferingCardTheme(item, isExternalTool, isFreeInHouse, isFreeDigital) {
  const txt = `${item.id || ''} ${item.category || ''} ${item.title || ''}`.toLowerCase();
  if (isExternalTool) {
    return {
      frame:
        'border-[3px] border-orange-500/85 shadow-[0_8px_22px_-6px_rgba(234,88,12,0.22)] hover:border-orange-600 hover:shadow-[0_16px_32px_-6px_rgba(234,88,12,0.32)] dark:border-orange-400/85 dark:shadow-[0_8px_24px_-6px_rgba(255,122,51,0.26)] dark:hover:border-[#FF7A33]',
      divider: 'border-orange-200/90 dark:border-orange-500/30',
      catText: 'text-orange-600 dark:text-[#FF7A33]',
    };
  }
  if (txt.includes('pdfix') || (item.itemType === 'tool' && txt.includes('pdf'))) {
    return {
      frame:
        'border-[3px] border-red-500/90 shadow-[0_8px_22px_-6px_rgba(220,38,38,0.24)] hover:border-red-600 hover:shadow-[0_16px_32px_-6px_rgba(220,38,38,0.34)] dark:border-red-500/85 dark:shadow-[0_8px_24px_-6px_rgba(239,68,68,0.28)] dark:hover:border-red-400',
      divider: 'border-red-200/90 dark:border-red-500/30',
      catText: 'text-red-600 dark:text-red-400',
    };
  }
  if (txt.includes('cutix') || txt.includes('tool_inhouse_video_editor')) {
    return {
      frame:
        'border-[3px] border-violet-500/90 shadow-[0_8px_22px_-6px_rgba(124,58,237,0.26)] hover:border-violet-600 hover:shadow-[0_16px_32px_-6px_rgba(124,58,237,0.36)] dark:border-violet-400/85 dark:shadow-[0_8px_24px_-6px_rgba(139,92,246,0.3)] dark:hover:border-violet-300',
      divider: 'border-violet-200/90 dark:border-violet-500/30',
      catText: 'text-violet-600 dark:text-violet-400',
    };
  }
  if (txt.includes('subflow') || txt.includes('captionix') || txt.includes('tool_inhouse_captionix')) {
    return {
      frame:
        'border-[3px] border-cyan-500/90 shadow-[0_8px_22px_-6px_rgba(6,182,212,0.26)] hover:border-cyan-600 hover:shadow-[0_16px_32px_-6px_rgba(6,182,212,0.36)] dark:border-cyan-400/85 dark:shadow-[0_8px_24px_-6px_rgba(0,210,255,0.3)] dark:hover:border-cyan-300',
      divider: 'border-cyan-200/90 dark:border-cyan-500/30',
      catText: 'text-cyan-600 dark:text-cyan-400',
    };
  }
  if (txt.includes('leadpilot') || txt.includes('leadix') || txt.includes('tool_inhouse_leadix')) {
    return {
      frame:
        'border-[3px] border-emerald-500/95 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.28)] hover:border-emerald-600 hover:shadow-[0_16px_32px_-6px_rgba(16,185,129,0.38)] dark:border-emerald-400/90 dark:shadow-[0_8px_24px_-6px_rgba(16,185,129,0.32)] dark:hover:border-emerald-300',
      divider: 'border-emerald-200/90 dark:border-emerald-500/30',
      catText: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (txt.includes('buildpilot') || txt.includes('agentix') || txt.includes('tool_inhouse_agentix')) {
    return {
      frame:
        'border-[3px] border-indigo-500/95 shadow-[0_8px_22px_-6px_rgba(99,102,241,0.28)] hover:border-indigo-600 hover:shadow-[0_16px_32px_-6px_rgba(99,102,241,0.38)] dark:border-indigo-400/90 dark:shadow-[0_8px_24px_-6px_rgba(99,102,241,0.32)] dark:hover:border-indigo-300',
      divider: 'border-indigo-200/90 dark:border-indigo-500/30',
      catText: 'text-indigo-600 dark:text-indigo-400',
    };
  }
  if (txt.includes('keyrush') || txt.includes('tool_inhouse_keyrush')) {
    return {
      frame:
        'border-[3px] border-fuchsia-500/95 shadow-[0_8px_22px_-6px_rgba(217,70,239,0.28)] hover:border-fuchsia-600 hover:shadow-[0_16px_32px_-6px_rgba(217,70,239,0.38)] dark:border-fuchsia-400/90 dark:shadow-[0_8px_24px_-6px_rgba(217,70,239,0.32)] dark:hover:border-fuchsia-300',
      divider: 'border-fuchsia-200/90 dark:border-fuchsia-500/30',
      catText: 'text-fuchsia-600 dark:text-fuchsia-400',
    };
  }
  if (isFreeInHouse || isFreeDigital) {
    return {
      frame:
        'border-[3px] border-emerald-500/85 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.22)] hover:border-emerald-600 hover:shadow-[0_16px_32px_-6px_rgba(16,185,129,0.32)] dark:border-emerald-400/85 dark:shadow-[0_8px_24px_-6px_rgba(16,185,129,0.26)] dark:hover:border-emerald-300',
      divider: 'border-emerald-200/90 dark:border-emerald-500/30',
      catText: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (txt.includes('graphic') || txt.includes('design') || txt.includes('logo') || txt.includes('banner') || txt.includes('mockup') || txt.includes('billboard')) {
    return {
      frame:
        'border-[3px] border-fuchsia-500/80 shadow-[0_8px_22px_-6px_rgba(192,38,211,0.2)] hover:border-fuchsia-600 hover:shadow-[0_16px_32px_-6px_rgba(192,38,211,0.3)] dark:border-fuchsia-400/80 dark:shadow-[0_8px_24px_-6px_rgba(232,121,249,0.24)] dark:hover:border-fuchsia-300',
      divider: 'border-fuchsia-200/90 dark:border-fuchsia-500/30',
      catText: 'text-fuchsia-600 dark:text-fuchsia-400',
    };
  }
  if (txt.includes('video') || txt.includes('reel') || txt.includes('vlog') || txt.includes('motion')) {
    return {
      frame:
        'border-[3px] border-amber-500/85 shadow-[0_8px_22px_-6px_rgba(217,119,6,0.2)] hover:border-amber-600 hover:shadow-[0_16px_32px_-6px_rgba(217,119,6,0.3)] dark:border-amber-400/85 dark:shadow-[0_8px_24px_-6px_rgba(251,191,36,0.24)] dark:hover:border-amber-300',
      divider: 'border-amber-200/90 dark:border-amber-500/30',
      catText: 'text-amber-600 dark:text-amber-400',
    };
  }
  if (txt.includes('mobile') || txt.includes('desktop') || txt.includes('app_')) {
    return {
      frame:
        'border-[3px] border-indigo-500/85 shadow-[0_8px_22px_-6px_rgba(79,70,229,0.22)] hover:border-indigo-600 hover:shadow-[0_16px_32px_-6px_rgba(79,70,229,0.32)] dark:border-indigo-400/85 dark:shadow-[0_8px_24px_-6px_rgba(129,140,248,0.26)] dark:hover:border-indigo-300',
      divider: 'border-indigo-200/90 dark:border-indigo-500/30',
      catText: 'text-indigo-600 dark:text-indigo-400',
    };
  }
  if (txt.includes('management') || txt.includes('web') || txt.includes('erp') || txt.includes('school') || txt.includes('college') || txt.includes('university')) {
    return {
      frame:
        'border-[3px] border-teal-500/85 shadow-[0_8px_22px_-6px_rgba(13,148,136,0.22)] hover:border-teal-600 hover:shadow-[0_16px_32px_-6px_rgba(13,148,136,0.32)] dark:border-teal-400/85 dark:shadow-[0_8px_24px_-6px_rgba(45,212,191,0.26)] dark:hover:border-teal-300',
      divider: 'border-teal-200/90 dark:border-teal-500/30',
      catText: 'text-teal-600 dark:text-teal-400',
    };
  }
  if (item.itemType === 'digital-product') {
    return {
      frame:
        'border-[3px] border-orange-500/80 shadow-[0_8px_22px_-6px_rgba(234,88,12,0.2)] hover:border-orange-600 hover:shadow-[0_16px_32px_-6px_rgba(234,88,12,0.3)] dark:border-[#FF5500]/80 dark:shadow-[0_8px_24px_-6px_rgba(255,85,0,0.24)] dark:hover:border-[#FF7A33]',
      divider: 'border-orange-200/90 dark:border-orange-500/30',
      catText: 'text-orange-600 dark:text-[#FF5500]',
    };
  }
  return {
    frame:
      'border-[3px] border-sky-500/85 shadow-[0_8px_22px_-6px_rgba(2,132,199,0.22)] hover:border-sky-600 hover:shadow-[0_16px_32px_-6px_rgba(2,132,199,0.32)] dark:border-[#00D2FF]/85 dark:shadow-[0_8px_24px_-6px_rgba(0,210,255,0.26)] dark:hover:border-[#38DDFF]',
    divider: 'border-sky-200/90 dark:border-[#00D2FF]/30',
    catText: 'text-sky-600 dark:text-[#00D2FF]',
  };
}

// Reusable Card for Services & Tools
export function renderOfferingCard(item, state = null) {
  const hasCustomCode = Boolean(String(item.toolHtmlCode || '').trim());
  const isExternalTool =
    item.itemType === 'tool' &&
    !hasCustomCode &&
    !String(item.actionUrl || '').startsWith('builtin:') &&
    (String(item.category || '').toLowerCase().includes('external') ||
      (item.actionUrl && item.actionUrl.startsWith('http') && Number(item.price || 0) === 0));
  const isLegacyModalBuiltIn = false;
  const isWorkspaceTool = isInteractiveInHouseTool(item) && !isLegacyModalBuiltIn;
  const isFreeInHouse = item.itemType === 'tool' && !isExternalTool && Number(item.price || 0) === 0;
  const isUnlocked = Boolean(state && hasUnlockedToolAccess(state, item));
  const priceText =
    Number(item.price || 0) > 0
      ? `৳${Number(item.price).toLocaleString()}`
      : isExternalTool
        ? 'External Portal'
        : 'FREE';
  const deliverables = (item.deliverables || []).slice(0, 4).map(esc).join(' · ');

  let actionHtml = '';
  const externalHref = esc(item.actionUrl || 'https://klorixtech.com');
  if (isExternalTool) {
    actionHtml = `
      <a href="${externalHref}" target="_blank" rel="noopener noreferrer"
         class="chamfer-btn inline-flex items-center gap-1.5 bg-orange-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-500">
        <span>Open Tool</span>
        <i data-lucide="external-link" class="h-3.5 w-3.5"></i>
      </a>
    `;
  } else if (isFreeInHouse && isWorkspaceTool) {
    actionHtml = `
      <button type="button" data-open-inhouse-tool="${esc(item.id)}" class="chamfer-btn inline-flex items-center gap-1.5 bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">
        <span>Open Free Tool</span>
        <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
      </button>
    `;
  } else if (isWorkspaceTool && isUnlocked) {
    actionHtml = `
      <button type="button" data-open-inhouse-tool="${esc(item.id)}" class="chamfer-btn inline-flex items-center gap-1.5 bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">
        <span>Launch Tool</span>
        <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
      </button>
    `;
  } else if (isWorkspaceTool && Number(item.price || 0) > 0) {
    actionHtml = `
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" data-open-inhouse-tool="${esc(item.id)}" class="text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">Preview</button>
        <button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-500">
          Unlock · ৳${Number(item.price).toLocaleString()}
        </button>
      </div>
    `;
  } else {
    actionHtml = `
      <div class="flex flex-wrap items-center gap-2">
        ${
          isLegacyModalBuiltIn
            ? `<button type="button" data-launch-builtin="${esc(item.actionUrl)}" class="text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">Try Live</button>`
            : `<a href="${cleanProductPath(item.id)}" class="text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">Details</a>`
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

  const cardTargetHref = isExternalTool
    ? externalHref
    : isWorkspaceTool
      ? cleanToolPath(item.id)
      : cleanProductPath(item.id);
  const cardTargetAttrs = isExternalTool
    ? 'target="_blank" rel="noopener noreferrer"'
    : isWorkspaceTool
      ? `data-open-inhouse-tool="${esc(item.id)}"`
      : '';

  const isFreeDigital = item.itemType === 'digital-product' && Number(item.price || 0) === 0;
  const directFreeDl = getDirectFreeDownloadInfo(item);
  if (directFreeDl) {
    const extAttrs = directFreeDl.isExternal ? 'rel="noopener noreferrer"' : `download="${esc(directFreeDl.filename)}"`;
    actionHtml = `
      <div class="flex flex-wrap items-center gap-2">
        <a href="${cleanProductPath(item.id)}" class="text-xs font-semibold kx-muted hover:text-emerald-600 dark:hover:text-emerald-400">Preview</a>
        <a href="${esc(directFreeDl.url)}" ${extAttrs} data-direct-dl-url="${esc(directFreeDl.url)}" data-direct-dl-fallback="${esc(directFreeDl.fallbackUrl)}" data-direct-dl-name="${esc(directFreeDl.filename)}" class="chamfer-btn inline-flex items-center gap-1.5 bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-500">
          <span>Get Free</span>
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    `;
  }
  const hasPreview = Boolean(item.imageUrl && item.imageUrl.trim());
  const isBloggerTpl = String(item.category || '').toLowerCase().includes('blogger');
  const isLogoBanner = item.id === 'tool_ext_klorix_stock' || item.id === 'tool_ext_klorix_panel' || /Gemini_Generated_Image_p6i9bkp6i9bkp6i9/i.test(String(item.imageUrl || ''));
  const cardBrand = !hasPreview && isFreeDigital ? getProductBrandVisual(item) : null;
  const theme = getOfferingCardTheme(item, isExternalTool, isFreeInHouse, isFreeDigital);
  return `
    <article class="flex h-full flex-col justify-between overflow-hidden rounded-[18px] bg-white transition-all duration-200 hover:-translate-y-1 dark:bg-[#0d162b] ${theme.frame}">
      <div>
        ${
          hasPreview
            ? `<a href="${cardTargetHref}" ${cardTargetAttrs} class="group/img relative block h-48 w-full overflow-hidden border-b-2 ${theme.divider} ${isBloggerTpl ? 'bg-[#080808]' : isLogoBanner ? 'bg-gradient-to-br from-white via-sky-50 to-slate-100 p-4 dark:from-[#0b152a] dark:via-[#0d1b36] dark:to-[#081022]' : 'bg-[#041022]'}">
                <img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full ${isBloggerTpl ? 'object-cover object-top' : isLogoBanner ? 'object-contain drop-shadow-sm' : 'object-cover object-center'} transition-transform duration-300 group-hover/img:scale-105" />
                ${isLogoBanner ? '' : '<div class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/35 to-transparent"></div>'}
                ${
                  isFreeInHouse || isFreeDigital
                    ? `<span class="absolute top-3 left-3 rounded-md bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">FREE</span>`
                    : isWorkspaceTool && isUnlocked
                      ? `<span class="absolute top-3 left-3 rounded-md bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">UNLOCKED</span>`
                      : isExternalTool
                        ? `<span class="absolute top-3 left-3 rounded-md bg-orange-600 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">EXTERNAL PREMIUM</span>`
                        : ''
                }
              </a>`
            : cardBrand
              ? `<a href="${cardTargetHref}" ${cardTargetAttrs} class="group/img relative flex h-48 w-full flex-col items-center justify-center overflow-hidden border-b-2 ${theme.divider} bg-gradient-to-br ${cardBrand.bg} p-4 text-center text-white">
                  <span class="absolute top-3 left-3 rounded-md bg-emerald-600 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">FREE</span>
                  <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/95 shadow-lg transition-transform duration-300 group-hover/img:scale-105">
                    ${cardBrand.icon}
                  </div>
                  <p class="mt-2.5 font-display text-sm font-extrabold tracking-tight text-white drop-shadow-sm">${esc(cardBrand.label)}</p>
                  <span class="mt-1 rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-semibold text-white/95 backdrop-blur-sm">${esc(cardBrand.sublabel || 'Free Download')}</span>
                  <span class="absolute bottom-2 right-3 font-mono text-[9px] font-semibold tracking-wider text-white/60">KLORIX</span>
                </a>`
              : renderAutoTechVisual(item, isExternalTool, cardTargetHref, cardTargetAttrs)
        }
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-bold ${theme.catText}">${esc(item.category)}</span>
            ${
              isFreeInHouse || isFreeDigital
                ? `<span class="rounded-md bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">FREE · ৳0</span>`
                : isWorkspaceTool && isUnlocked
                  ? `<span class="rounded-md bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">UNLOCKED</span>`
                  : `<span class="font-mono font-bold tabular-nums kx-text">${priceText}${item.billingUnit && !isExternalTool ? ` / ${esc(item.billingUnit)}` : ''}</span>`
            }
          </div>
          <a href="${cardTargetHref}" ${cardTargetAttrs} class="mt-2.5 block font-display text-lg font-bold kx-text hover:text-sky-600 dark:hover:text-[#00D2FF]">${esc(item.title)}</a>
          <p class="mt-2 text-sm leading-relaxed kx-muted">${esc(item.description)}</p>
          ${deliverables ? `<p class="mt-3.5 text-xs kx-subtle">${deliverables}</p>` : ''}
        </div>
      </div>
      <div class="flex items-center justify-between border-t-2 ${theme.divider} px-5 py-4 sm:px-6">
        <span class="text-xs kx-subtle">${directFreeDl ? 'Instant 1-Click XML Download' : isExternalTool ? 'Opens External Site ↗' : isFreeInHouse ? 'Free · Account Required' : isWorkspaceTool && isUnlocked ? 'Ready in Workspace' : 'Wallet / bKash / Nagad'}</span>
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
  const catLower = String(item.category || '').toLowerCase();
  if (t.includes('blogger') || catLower.includes('blogger')) {
    return {
      bg: 'from-[#FF6A2B] via-[#E64A19] to-[#7C2D12]',
      label: 'Blogger Template',
      sublabel: 'Portfolio Theme',
      icon: `<svg viewBox="0 0 36 36" class="h-8 w-8" aria-label="Blogger logo"><rect x="2" y="2" width="32" height="32" rx="8" fill="#FF5722"/><path d="M14.2 9.5h4.9c2.9 0 5.2 2.2 5.4 5 .1.9.7 1.5 1.5 1.6 1 .1 1.8 1 1.8 2v2.8c0 3.7-3 6.6-6.7 6.6h-6.9c-3.3 0-6-2.7-6-6v-6c0-3.3 2.7-6 6-6Zm0 5.2c-.6 0-1.1.5-1.1 1.1s.5 1.1 1.1 1.1h4.1c.6 0 1.1-.5 1.1-1.1s-.5-1.1-1.1-1.1h-4.1Zm0 5.6c-.6 0-1.1.5-1.1 1.1s.5 1.1 1.1 1.1h6.3c.6 0 1.1-.5 1.1-1.1s-.5-1.1-1.1-1.1h-6.3Z" fill="#FFFFFF"/></svg>`,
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

// Converts Google Drive share links into instant 1-click download URLs (bypasses warning page via confirm=t)
function normalizeDirectDownloadUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  if (/drive\.google\.com|drive\.usercontent\.google\.com/i.test(s)) {
    const mFile = s.match(/\/file\/d\/([A-Za-z0-9_-]{10,120})/);
    const mId = mFile ? mFile : s.match(/[?&]id=([A-Za-z0-9_-]{10,120})/);
    if (mId && mId[1]) {
      return `https://drive.usercontent.google.com/download?id=${mId[1]}&export=download&confirm=t`;
    }
  }
  return s;
}

const DEFAULT_BLOGGER_DRIVE_DL_URL =
  'https://drive.usercontent.google.com/download?id=1uoVDOhyzFXHxX4jzOCc37KO7rO_JVFC8&export=download&confirm=t';

// Safe direct 1-click download metadata for free digital XML templates (supports Google Drive, Vite & GitHub Pages)
function getDirectFreeDownloadInfo(item) {
  if (!item || item.itemType !== 'digital-product' || Number(item.price || 0) !== 0) return null;
  const rawUrl = normalizeDirectDownloadUrl(item.actionUrl || '');
  const isBloggerTpl =
    String(item.category || '').toLowerCase().includes('blogger') ||
    String(item.title || '').toLowerCase().includes('blogger') ||
    String(item.id || '') === 'prod_blogger_portfolio_theme_free';
  const useDefaultDrive = isBloggerTpl && (!rawUrl || rawUrl.includes('Portfolio_28dca4a2.xml'));
  let safeUrl = useDefaultDrive
    ? DEFAULT_BLOGGER_DRIVE_DL_URL
    : /^((?:\.\/|\/)(?:public\/)?assets\/|https:\/\/)/.test(rawUrl)
      ? rawUrl
      : isBloggerTpl
        ? DEFAULT_BLOGGER_DRIVE_DL_URL
        : '';
  if (!safeUrl) return null;
  const isExternal = safeUrl.startsWith('https://');
  if (
    !isBloggerTpl &&
    !/\.xml(\?|$)/i.test(safeUrl) &&
    !/drive\.usercontent\.google\.com\/download|drive\.google\.com\/uc\?export=download/i.test(safeUrl)
  ) {
    return null;
  }
  let fallbackUrl = '';
  if (!isExternal) {
    if (safeUrl.startsWith('./assets/')) {
      safeUrl = safeUrl.slice(1);
      fallbackUrl = safeUrl.replace('/assets/', '/public/assets/');
    } else if (safeUrl.startsWith('/assets/')) {
      fallbackUrl = safeUrl.replace('/assets/', '/public/assets/');
    } else if (safeUrl.startsWith('./public/assets/')) {
      safeUrl = safeUrl.slice(1);
      fallbackUrl = safeUrl.replace('/public/assets/', '/assets/');
    } else if (safeUrl.startsWith('/public/assets/')) {
      fallbackUrl = safeUrl.replace('/public/assets/', '/assets/');
    }
  }
  const filename = isBloggerTpl
    ? 'Dark-Tech-Portfolio-Blogger-Theme.xml'
    : (safeUrl.split('/').pop() || 'template.xml').split('?')[0];
  return { url: safeUrl, fallbackUrl, filename, isExternal };
}

// Compact Storefront Card for 4–5 per row Digital Products Grid (Clickable Detail + Add to Cart + Order Now / Direct Free Download)
export function renderProductCompactCard(item) {
  const brand = getProductBrandVisual(item);
  const deliveryLabel = String(item.billingUnit || '').toLowerCase().includes('courier') ? 'Courier Delivery' : 'Instant Delivery';
  const isFreeProduct = Number(item.price || 0) === 0;
  const directDl = getDirectFreeDownloadInfo(item);
  const badgePill = brand.sublabel || deliveryLabel;

  return `
    <article class="group flex flex-col justify-between overflow-hidden rounded-[18px] border-[3px] bg-white transition-all duration-200 hover:-translate-y-1 dark:bg-[#0d162b] ${
      isFreeProduct
        ? 'border-emerald-500/85 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.22)] hover:border-emerald-600 hover:shadow-[0_14px_28px_-6px_rgba(16,185,129,0.32)] dark:border-emerald-400/80 dark:shadow-[0_8px_22px_-6px_rgba(16,185,129,0.26)]'
        : 'border-sky-500/80 shadow-[0_8px_20px_-6px_rgba(2,132,199,0.18)] hover:border-sky-600 hover:shadow-[0_14px_28px_-6px_rgba(2,132,199,0.28)] dark:border-[#00D2FF]/75 dark:shadow-[0_8px_22px_-6px_rgba(0,210,255,0.22)] dark:hover:border-[#38DDFF]'
    }">
      <div>
        <a href="${cleanProductPath(item.id)}" class="relative block h-36 w-full overflow-hidden border-b-2 ${isFreeProduct ? 'border-emerald-200/90 dark:border-emerald-500/30' : 'border-sky-200/90 dark:border-[#00D2FF]/25'}">
          ${
            item.imageUrl
              ? `<img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                 ${isFreeProduct ? `<span class="absolute top-2.5 left-2.5 rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">FREE</span>` : ''}`
              : `<div class="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${brand.bg} p-4 text-center text-white">
                  ${isFreeProduct ? `<span class="absolute top-2.5 left-2.5 rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">FREE</span>` : ''}
                  <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white/95 shadow-md transition-transform duration-300 group-hover:scale-105">
                    ${brand.icon}
                  </div>
                  <p class="mt-2 font-display text-xs font-bold tracking-tight text-white drop-shadow-sm">${esc(brand.label)}</p>
                  <span class="mt-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-medium text-white/95 backdrop-blur-sm">${esc(badgePill)}</span>
                  <span class="absolute bottom-2 right-2.5 font-mono text-[9px] font-semibold tracking-wider text-white/55">KLORIX</span>
                </div>`
          }
        </a>
        <div class="p-4">
          <div class="flex items-center justify-between gap-1 text-[11px]">
            <span class="truncate font-semibold ${isFreeProduct ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-[#00D2FF]'}">${esc(item.category)}</span>
            <span class="shrink-0 kx-subtle">${esc(item.billingUnit || 'Standard')}</span>
          </div>
          <a href="${cleanProductPath(item.id)}" class="mt-1.5 block line-clamp-2 font-display text-sm font-bold leading-snug kx-text group-hover:text-sky-600 dark:group-hover:text-[#00D2FF]">
            ${esc(item.title)}
          </a>
          <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed kx-muted">${esc(item.description)}</p>
        </div>
      </div>

      <div class="border-t-2 ${isFreeProduct ? 'border-emerald-200/90 dark:border-emerald-500/30' : 'border-sky-200/90 dark:border-[#00D2FF]/25'} p-4 pt-3">
        <div class="flex items-baseline justify-between">
          ${
            isFreeProduct
              ? `<span class="font-mono text-base font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">FREE <span class="text-xs font-semibold opacity-80">৳0</span></span>`
              : `<span class="font-mono text-base font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">৳${Number(item.price || 0).toLocaleString()}</span>`
          }
          <a href="${cleanProductPath(item.id)}" class="text-[11px] font-semibold kx-subtle hover:text-sky-600 dark:hover:text-[#00D2FF]">Preview →</a>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2">
          ${
            directDl
              ? `<a href="${cleanProductPath(item.id)}" class="inline-flex items-center justify-center rounded-lg border kx-border px-2.5 py-2 text-[11px] font-semibold kx-text transition-colors hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400">
                  Details
                </a>
                <a href="${esc(directDl.url)}" ${directDl.isExternal ? 'rel="noopener noreferrer"' : `download="${esc(directDl.filename)}"`} data-direct-dl-url="${esc(directDl.url)}" data-direct-dl-fallback="${esc(directDl.fallbackUrl)}" data-direct-dl-name="${esc(directDl.filename)}" class="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] font-bold text-white transition-colors hover:bg-emerald-500">
                  Get Free <span aria-hidden="true">↓</span>
                </a>`
              : `<button type="button" data-add-cart="${esc(item.id)}" class="rounded-lg border kx-border px-2.5 py-2 text-[11px] font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">
                  + Cart
                </button>
                <button type="button" data-order-item="${esc(item.id)}" class="rounded-lg ${isFreeProduct ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-sky-600 text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]'} px-2.5 py-2 text-[11px] font-bold transition-colors">
                  ${isFreeProduct ? 'Get Free' : 'Order Now'}
                </button>`
          }
        </div>
      </div>
    </article>
  `;
}

// Reusable Member Card (Core Team & Network Community)
export function renderMemberCard(m, isAdmin = false) {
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
          ${isCommunity ? 'Network' : 'Official Member'}
        </span>
        ${
          isAdmin
            ? `<button
                type="button"
                data-admin-edit-member="${esc(m.uid)}"
                title="Edit ${esc(m.displayName)}'s Profile & Photo (Admin)"
                class="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-md border border-orange-500/40 bg-white/95 px-2 py-1 font-mono text-[10px] font-bold text-orange-600 shadow-sm transition-colors hover:bg-orange-600 hover:text-white dark:bg-[#0d1733]/95 dark:text-[#FF5500] dark:hover:bg-[#FF5500] dark:hover:text-white"
              >
                <i data-lucide="pencil" class="h-3 w-3"></i>
                <span>Edit</span>
              </button>`
            : ''
        }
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

// ==================== 2. DEDICATED SERVICES PAGE (Live Search + Category Filters + Paginated + Custom Project Desk) ====================
export function renderServicesPage(state) {
  const allServices = state.catalog.filter((i) => i.itemType === 'service' && i.isActive !== false);
  const categories = ['All', ...Array.from(new Set(allServices.map((s) => s.category).filter(Boolean)))];
  const activeCat =
    state.servicesCategory && categories.includes(state.servicesCategory) ? state.servicesCategory : 'All';
  const searchQuery = String(state.servicesSearch || '').trim().toLowerCase();

  let services = activeCat === 'All' ? allServices : allServices.filter((s) => s.category === activeCat);
  if (searchQuery) {
    services = services.filter((s) =>
      `${s.title || ''} ${s.category || ''} ${s.description || ''} ${(s.deliverables || []).join(' ')}`
        .toLowerCase()
        .includes(searchQuery),
    );
  }

  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(services.length / perPage));
  const curPage = Math.min(totalPages, Math.max(1, state.servicesPage || 1));
  const pageItems = services.slice((curPage - 1) * perPage, curPage * perPage);

  return `
    <section class="relative overflow-hidden pt-24 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <!-- Clean Compact Search & Category Toolbar (No Clutter Banner) -->
        <div class="flex flex-col gap-3 rounded-2xl border-2 border-sky-400/75 bg-white p-4 shadow-sm ring-1 ring-sky-100 dark:border-[#00D2FF]/50 dark:bg-[#0d162b] dark:ring-[#00D2FF]/15">
          <div class="relative w-full">
            <label for="services-search-input" class="sr-only">Search services</label>
            <i data-lucide="search" class="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 kx-subtle"></i>
            <input
              id="services-search-input"
              type="search"
              value="${esc(state.servicesSearch || '')}"
              placeholder="Search Digital Marketing, Meta Ads, Logo, Video Editing, Website, School ERP, App..."
              class="kx-input w-full rounded-xl py-3 pl-11 pr-4 text-sm"
            />
          </div>
          ${
            categories.length > 2
              ? `<div class="flex flex-wrap items-center gap-2">
                  ${categories
                    .map(
                      (cat) => `
                    <button type="button" data-services-cat="${esc(cat)}" class="rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      cat === activeCat
                        ? 'border-sky-600 bg-sky-600 text-white shadow-sm dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2FF] dark:hover:text-[#00D2FF]'
                    }">${esc(cat)}</button>
                  `,
                    )
                    .join('')}
                  ${
                    searchQuery || activeCat !== 'All'
                      ? `<button type="button" id="btn-reset-services-filter" class="px-2 py-1 text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Reset</button>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs kx-subtle">
          <span>Showing ${pageItems.length} of ${services.length} services${activeCat !== 'All' ? ` · ${esc(activeCat)}` : ''}${searchQuery ? ` · "${esc(state.servicesSearch)}"` : ''}</span>
          ${
            searchQuery || activeCat !== 'All'
              ? `<button type="button" id="btn-reset-services-filter" class="font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Clear filters</button>`
              : `<span>Page ${curPage} of ${totalPages}</span>`
          }
        </div>

        <div class="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          ${
            pageItems.length
              ? pageItems.map((item) => renderOfferingCard(item)).join('')
              : `<div class="kx-card col-span-full rounded-2xl p-10 text-center">
                  <p class="text-sm font-semibold kx-text">No services match your search.</p>
                  <p class="mt-1 text-xs kx-muted">Try another keyword or clear your search filter to see all KLORIX services.</p>
                  <button type="button" id="btn-reset-services-filter" class="mt-4 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500">Show All Services</button>
                </div>`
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
                    <option value="Custom Web / Management System">Web &amp; Management Systems</option>
                    <option value="Custom Mobile / Desktop App">Mobile &amp; Desktop Apps</option>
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

// Compact Square Card specifically for the Tools Page (4 cards/row on desktop, unmistakable highlighted borders)
function getToolSquareVisualMeta(item, isExternalTool, isFreeInHouse) {
  const text = `${item.id || ''} ${item.title || ''} ${item.category || ''} ${item.actionUrl || ''}`.toLowerCase();
  let icon = isExternalTool ? 'globe' : 'wrench';
  if (text.includes('nex8n') || text.includes('flowrix') || text.includes('automation') || text.includes('workflow')) icon = 'workflow';
  else if (text.includes('keyword')) icon = 'search';
  else if (text.includes('cv') || text.includes('resume')) icon = 'file-text';
  else if (text.includes('reel') || text.includes('video') || text.includes('short')) icon = 'clapperboard';
  else if (text.includes('qr')) icon = 'qr-code';
  else if (text.includes('seo') || text.includes('audit') || text.includes('rank')) icon = 'bar-chart-3';
  else if (text.includes('image') || text.includes('photo') || text.includes('design')) icon = 'image';
  else if (text.includes('ai') || text.includes('prompt') || text.includes('chat')) icon = 'sparkles';
  else if (text.includes('pdf') || text.includes('doc')) icon = 'file-check';
  else if (text.includes('keyrush') || text.includes('typing')) icon = 'keyboard';
  else if (text.includes('calc') || text.includes('invoice') || text.includes('price')) icon = 'calculator';

  if (isExternalTool) {
    return {
      icon,
      cardFrame:
        'border-[3px] border-orange-500/85 shadow-[0_8px_22px_-6px_rgba(234,88,12,0.22)] hover:border-orange-600 hover:shadow-[0_16px_32px_-6px_rgba(234,88,12,0.32)] dark:border-orange-400/85 dark:shadow-[0_8px_24px_-6px_rgba(255,122,51,0.26)] dark:hover:border-[#FF7A33]',
      topBg: 'bg-gradient-to-br from-orange-50 via-amber-50/70 to-white dark:from-[#23150e] dark:via-[#17192b] dark:to-[#0f172a]',
      iconBox: 'border border-orange-300 bg-white text-orange-600 shadow-sm dark:border-orange-400/50 dark:bg-orange-500/15 dark:text-[#FF7A33]',
      accentText: 'text-orange-600 dark:text-[#FF7A33]',
      divider: 'border-orange-200/90 dark:border-orange-500/30',
    };
  }
  if (text.includes('pdf') || text.includes('pdfix')) {
    return {
      icon: 'file-text',
      cardFrame:
        'border-[3px] border-red-500/90 shadow-[0_8px_22px_-6px_rgba(220,38,38,0.26)] hover:border-red-600 hover:shadow-[0_16px_32px_-6px_rgba(220,38,38,0.36)] dark:border-red-500/85 dark:shadow-[0_8px_24px_-6px_rgba(239,68,68,0.3)] dark:hover:border-red-400',
      topBg: 'bg-gradient-to-br from-red-50 via-rose-50/70 to-white dark:from-[#260d14] dark:via-[#1b1224] dark:to-[#0f172a]',
      iconBox: 'border border-red-300 bg-white text-red-600 shadow-sm dark:border-red-400/50 dark:bg-red-500/15 dark:text-red-400',
      accentText: 'text-red-600 dark:text-red-400',
      divider: 'border-red-200/90 dark:border-red-500/30',
    };
  }
  if (text.includes('cutix') || text.includes('video_editor') || text.includes('video-editor')) {
    return {
      icon: 'scissors',
      cardFrame:
        'border-[3px] border-violet-500/90 shadow-[0_8px_22px_-6px_rgba(124,58,237,0.26)] hover:border-violet-600 hover:shadow-[0_16px_32px_-6px_rgba(124,58,237,0.36)] dark:border-violet-400/85 dark:shadow-[0_8px_24px_-6px_rgba(139,92,246,0.3)] dark:hover:border-violet-300',
      topBg: 'bg-gradient-to-br from-violet-50 via-indigo-50/70 to-white dark:from-[#1b1236] dark:via-[#101830] dark:to-[#0f172a]',
      iconBox: 'border border-violet-300 bg-white text-violet-600 shadow-sm dark:border-violet-400/50 dark:bg-violet-500/15 dark:text-violet-300',
      accentText: 'text-violet-600 dark:text-violet-400',
      divider: 'border-violet-200/90 dark:border-violet-500/30',
    };
  }
  if (text.includes('subflow') || text.includes('captionix') || text.includes('caption_generator') || text.includes('caption-generator')) {
    return {
      icon: 'subtitles',
      cardFrame:
        'border-[3px] border-cyan-500/90 shadow-[0_8px_22px_-6px_rgba(6,182,212,0.26)] hover:border-cyan-600 hover:shadow-[0_16px_32px_-6px_rgba(6,182,212,0.36)] dark:border-cyan-400/85 dark:shadow-[0_8px_24px_-6px_rgba(0,210,255,0.3)] dark:hover:border-cyan-300',
      topBg: 'bg-gradient-to-br from-cyan-50 via-sky-50/70 to-white dark:from-[#082233] dark:via-[#0d1930] dark:to-[#0f172a]',
      iconBox: 'border border-cyan-300 bg-white text-cyan-600 shadow-sm dark:border-cyan-400/50 dark:bg-cyan-500/15 dark:text-cyan-300',
      accentText: 'text-cyan-600 dark:text-cyan-400',
      divider: 'border-cyan-200/90 dark:border-cyan-500/30',
    };
  }
  if (text.includes('leadpilot') || text.includes('leadix') || text.includes('lead_generator') || text.includes('lead-generator')) {
    return {
      icon: 'target',
      cardFrame:
        'border-[3px] border-emerald-500/95 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.28)] hover:border-emerald-600 hover:shadow-[0_16px_32px_-6px_rgba(16,185,129,0.38)] dark:border-emerald-400/90 dark:shadow-[0_8px_24px_-6px_rgba(16,185,129,0.32)] dark:hover:border-emerald-300',
      topBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/70 to-white dark:from-[#072620] dark:via-[#0b1f2a] dark:to-[#0f172a]',
      iconBox: 'border border-emerald-300 bg-white text-emerald-600 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      divider: 'border-emerald-200/90 dark:border-emerald-500/30',
    };
  }
  if (text.includes('buildpilot') || text.includes('agentix') || text.includes('ai_builder') || text.includes('ai-agent')) {
    return {
      icon: 'bot',
      cardFrame:
        'border-[3px] border-indigo-500/95 shadow-[0_8px_22px_-6px_rgba(99,102,241,0.28)] hover:border-indigo-600 hover:shadow-[0_16px_32px_-6px_rgba(99,102,241,0.38)] dark:border-indigo-400/90 dark:shadow-[0_8px_24px_-6px_rgba(99,102,241,0.32)] dark:hover:border-indigo-300',
      topBg: 'bg-gradient-to-br from-indigo-50 via-sky-50/70 to-white dark:from-[#12163b] dark:via-[#0d1930] dark:to-[#0f172a]',
      iconBox: 'border border-indigo-300 bg-white text-indigo-600 shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:text-indigo-300',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      divider: 'border-indigo-200/90 dark:border-indigo-500/30',
    };
  }
  if (text.includes('keyrush') || text.includes('typing')) {
    return {
      icon: 'keyboard',
      cardFrame:
        'border-[3px] border-fuchsia-500/95 shadow-[0_8px_22px_-6px_rgba(217,70,239,0.28)] hover:border-fuchsia-600 hover:shadow-[0_16px_32px_-6px_rgba(217,70,239,0.38)] dark:border-fuchsia-400/90 dark:shadow-[0_8px_24px_-6px_rgba(217,70,239,0.32)] dark:hover:border-fuchsia-300',
      topBg: 'bg-gradient-to-br from-fuchsia-50 via-violet-50/70 to-white dark:from-[#260e33] dark:via-[#171130] dark:to-[#0f172a]',
      iconBox: 'border border-fuchsia-300 bg-white text-fuchsia-600 shadow-sm dark:border-fuchsia-400/50 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
      accentText: 'text-fuchsia-600 dark:text-fuchsia-400',
      divider: 'border-fuchsia-200/90 dark:border-fuchsia-500/30',
    };
  }
  if (isFreeInHouse) {
    return {
      icon,
      cardFrame:
        'border-[3px] border-emerald-500/85 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.22)] hover:border-emerald-600 hover:shadow-[0_16px_32px_-6px_rgba(16,185,129,0.32)] dark:border-emerald-400/85 dark:shadow-[0_8px_24px_-6px_rgba(16,185,129,0.26)] dark:hover:border-emerald-300',
      topBg: 'bg-gradient-to-br from-emerald-50 via-teal-50/65 to-white dark:from-[#0a2320] dark:via-[#101c2d] dark:to-[#0f172a]',
      iconBox: 'border border-emerald-300 bg-white text-emerald-600 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-300',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      divider: 'border-emerald-200/90 dark:border-emerald-500/30',
    };
  }
  return {
    icon,
    cardFrame:
      'border-[3px] border-sky-500/85 shadow-[0_8px_22px_-6px_rgba(2,132,199,0.22)] hover:border-sky-600 hover:shadow-[0_16px_32px_-6px_rgba(2,132,199,0.32)] dark:border-[#00D2FF]/85 dark:shadow-[0_8px_24px_-6px_rgba(0,210,255,0.26)] dark:hover:border-[#38DDFF]',
    topBg: 'bg-gradient-to-br from-sky-50 via-cyan-50/65 to-white dark:from-[#0b1f38] dark:via-[#101a30] dark:to-[#0f172a]',
    iconBox: 'border border-sky-300 bg-white text-sky-600 shadow-sm dark:border-[#00D2FF]/50 dark:bg-[#00D2FF]/15 dark:text-[#00D2FF]',
    accentText: 'text-sky-600 dark:text-[#00D2FF]',
    divider: 'border-sky-200/90 dark:border-[#00D2FF]/30',
  };
}

function renderToolSquareCard(item, state = null) {
  const hasCustomCode = Boolean(String(item.toolHtmlCode || '').trim());
  const isExternalTool =
    !hasCustomCode &&
    !String(item.actionUrl || '').startsWith('builtin:') &&
    (String(item.category || '').toLowerCase().includes('external') ||
      (item.actionUrl && item.actionUrl.startsWith('http') && Number(item.price || 0) === 0));
  const isWorkspaceTool = isInteractiveInHouseTool(item);
  const isFreeInHouse = !isExternalTool && Number(item.price || 0) === 0;
  const isUnlocked = Boolean(state && hasUnlockedToolAccess(state, item));
  const numericPrice = Number(item.price || 0);
  const externalHref = esc(item.actionUrl || 'https://klorixtech.com');
  const visual = getToolSquareVisualMeta(item, isExternalTool, isFreeInHouse);

  const cardTargetHref = isExternalTool
    ? externalHref
    : isWorkspaceTool
      ? cleanToolPath(item.id)
      : cleanProductPath(item.id);
  const cardTargetAttrs = isExternalTool
    ? 'target="_blank" rel="noopener noreferrer"'
    : isWorkspaceTool
      ? `data-open-inhouse-tool="${esc(item.id)}"`
      : '';

  const priceOrStatusHtml = isFreeInHouse
    ? `<span class="font-mono text-[10px] font-extrabold tracking-wider text-emerald-600 dark:text-emerald-400">FREE</span>`
    : isWorkspaceTool && isUnlocked
      ? `<span class="font-mono text-[10px] font-extrabold tracking-wider text-emerald-600 dark:text-emerald-400">UNLOCKED</span>`
      : isExternalTool
        ? `<span class="font-mono text-[10px] font-bold tracking-wider text-orange-600 dark:text-[#FF7A33]">EXTERNAL</span>`
        : `<span class="font-mono text-[11px] font-extrabold tabular-nums kx-text">৳${numericPrice.toLocaleString()}</span>`;

  let footerActionHtml = '';
  if (isExternalTool) {
    footerActionHtml = `
      <a href="${externalHref}" target="_blank" rel="noopener noreferrer"
         class="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-orange-500">
        <span>Open Tool</span>
        <i data-lucide="external-link" class="h-3.5 w-3.5"></i>
      </a>
    `;
  } else if (isFreeInHouse && isWorkspaceTool) {
    footerActionHtml = `
      <button type="button" data-open-inhouse-tool="${esc(item.id)}"
        class="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-emerald-500">
        <span>Open Free Tool</span>
        <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
      </button>
    `;
  } else if (isWorkspaceTool && isUnlocked) {
    footerActionHtml = `
      <button type="button" data-open-inhouse-tool="${esc(item.id)}"
        class="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold whitespace-nowrap text-white transition-colors hover:bg-emerald-500">
        <span>Launch Tool</span>
        <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
      </button>
    `;
  } else if (isWorkspaceTool && numericPrice > 0) {
    footerActionHtml = `
      <div class="flex w-full items-center gap-1.5">
        <button type="button" data-open-inhouse-tool="${esc(item.id)}"
          class="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2FF] dark:hover:text-[#00D2FF]">
          Preview
        </button>
        <button type="button" data-order-item="${esc(item.id)}"
          class="flex flex-1 items-center justify-center rounded-lg bg-orange-600 px-2.5 py-2 text-[11px] font-bold whitespace-nowrap text-white transition-colors hover:bg-orange-500">
          <span>Unlock · ৳${numericPrice.toLocaleString()}</span>
        </button>
      </div>
    `;
  } else {
    footerActionHtml = `
      <div class="flex w-full items-center gap-1.5">
        <button type="button" data-add-cart="${esc(item.id)}"
          class="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] font-semibold whitespace-nowrap text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2FF] dark:hover:text-[#00D2FF]">
          + Cart
        </button>
        <button type="button" data-order-item="${esc(item.id)}"
          class="flex flex-1 items-center justify-center rounded-lg bg-sky-600 px-2.5 py-2 text-[11px] font-bold whitespace-nowrap text-white transition-colors hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF]">
          Activate
        </button>
      </div>
    `;
  }

  return `
    <article class="group mx-auto flex aspect-square w-full max-w-[320px] flex-col overflow-hidden rounded-[18px] bg-white transition-all duration-200 hover:-translate-y-1 dark:bg-[#0d162b] sm:max-w-none ${visual.cardFrame}">
      ${
        item.imageUrl && item.imageUrl.trim()
          ? (() => {
              const isLogo = item.id === 'tool_ext_klorix_stock' || item.id === 'tool_ext_klorix_panel' || /Gemini_Generated_Image_p6i9bkp6i9bkp6i9/i.test(String(item.imageUrl || ''));
              return `<a href="${cardTargetHref}" ${cardTargetAttrs} class="relative block h-[45%] w-full shrink-0 overflow-hidden border-b-2 ${visual.divider} ${isLogo ? 'bg-gradient-to-br from-white via-sky-50 to-slate-100 p-3 dark:from-[#0b152a] dark:via-[#0d1b36] dark:to-[#081022]' : 'bg-[#041022]'}">
                <img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full ${isLogo ? 'object-contain' : 'object-cover object-center scale-[1.03]'} transition-transform duration-300 group-hover:scale-110" />
              </a>`;
            })()
          : `<a href="${cardTargetHref}" ${cardTargetAttrs} class="relative flex h-[45%] w-full shrink-0 items-center justify-center overflow-hidden border-b-2 ${visual.divider} ${visual.topBg}">
              <div class="flex h-11 w-11 items-center justify-center rounded-xl ${visual.iconBox} transition-transform duration-200 group-hover:scale-105">
                <i data-lucide="${visual.icon}" class="h-5 w-5"></i>
              </div>
            </a>`
      }
      <div class="flex min-h-0 flex-1 flex-col justify-between p-3.5 xl:p-4">
        <div class="min-h-0">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate text-[10px] font-bold tracking-wide uppercase ${visual.accentText}">${esc(item.category || (isExternalTool ? 'External' : 'In-House'))}</span>
            ${priceOrStatusHtml}
          </div>
          <a href="${cardTargetHref}" ${cardTargetAttrs} class="mt-1.5 block font-display text-[14px] leading-snug font-bold kx-text line-clamp-2 transition-colors group-hover:text-sky-600 dark:group-hover:text-[#00D2FF] xl:text-[15px]">
            ${esc(item.title)}
          </a>
          <p class="mt-1 text-[11px] leading-snug kx-muted line-clamp-1 xl:line-clamp-2 xl:text-xs">${esc(item.description)}</p>
        </div>
        <div class="mt-2 shrink-0">
          ${footerActionHtml}
        </div>
      </div>
    </article>
  `;
}

// ==================== 3. DEDICATED TOOLS PAGE (Clean Direct Search + Filter Bar + Compact 4-Column Square Cards) ====================
export function renderToolsPage(state) {
  const { catalog } = state;
  const allTools = catalog.filter((i) => i.itemType === 'tool' && i.isActive !== false);
  const allExternal = allTools.filter(
    (t) =>
      !String(t.toolHtmlCode || '').trim() &&
      !String(t.actionUrl || '').startsWith('builtin:') &&
      (String(t.category || '').toLowerCase().includes('external') ||
        (t.actionUrl && t.actionUrl.startsWith('http') && Number(t.price || 0) === 0)),
  );
  const allInHouse = allTools.filter((t) => !allExternal.includes(t));

  const searchQuery = String(state.toolsSearch || '').trim().toLowerCase();
  const activeFilter = state.toolsFilter || 'all'; // 'all' | 'inhouse' | 'external' | 'free'

  const matchesTool = (t) => {
    if (activeFilter === 'free' && Number(t.price || 0) > 0) return false;
    if (!searchQuery) return true;
    return `${t.title || ''} ${t.category || ''} ${t.description || ''} ${(t.deliverables || []).join(' ')}`
      .toLowerCase()
      .includes(searchQuery);
  };

  const externalTools = activeFilter === 'inhouse' ? [] : allExternal.filter(matchesTool);
  const inHouseTools = activeFilter === 'external' ? [] : allInHouse.filter(matchesTool);
  const totalMatched = externalTools.length + inHouseTools.length;
  const isFiltering = Boolean(searchQuery || activeFilter !== 'all');

  const filterTab = (id, label) => `
    <button
      type="button"
      data-tools-filter="${id}"
      class="rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
        activeFilter === id
          ? 'border-sky-600 bg-sky-600 text-white shadow-sm dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
          : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2FF] dark:hover:text-[#00D2FF]'
      }"
    >${label}</button>
  `;

  return `
    <section class="relative overflow-hidden pt-24 pb-24">
      <div class="klorix-container relative z-10">
        <!-- Direct Top Search & Filter Toolbar (Zero Clutter Banner) -->
        <div class="flex flex-col gap-3 rounded-2xl border-2 border-sky-400/75 bg-white p-4 shadow-sm ring-1 ring-sky-100 dark:border-[#00D2FF]/50 dark:bg-[#0d162b] dark:ring-[#00D2FF]/15 sm:flex-row sm:items-center sm:justify-between">
          <div class="relative w-full sm:max-w-md">
            <label for="tools-search-input" class="sr-only">Search KLORIX tools</label>
            <i data-lucide="search" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 kx-subtle"></i>
            <input
              id="tools-search-input"
              type="search"
              value="${esc(state.toolsSearch || '')}"
              placeholder="Search CV Maker, Keyword Research, Reels, QR Code, SEO..."
              class="kx-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${filterTab('all', 'All Tools')}
            ${filterTab('inhouse', 'In-House')}
            ${filterTab('external', 'External')}
            ${filterTab('free', 'Free')}
            ${
              isFiltering
                ? `<button type="button" id="btn-reset-tools-filter" class="px-2 py-1 text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Reset</button>`
                : ''
            }
          </div>
        </div>

        ${
          isFiltering && totalMatched === 0
            ? `
          <div class="mt-8 rounded-2xl border-2 border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0d162b]">
            <p class="text-sm font-semibold kx-text">No tools match "${esc(state.toolsSearch || activeFilter)}".</p>
            <p class="mt-1 text-xs kx-muted">Try searching another keyword like CV, Keyword, Reels, QR, or SEO.</p>
            <button type="button" id="btn-reset-tools-filter" class="mt-4 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500">Show All Tools</button>
          </div>
        `
            : `
          ${
            !isFiltering || externalTools.length > 0
              ? `
            <!-- Section 01: External Premium Tools (TOP) -->
            <div class="mt-9">
              <div class="flex flex-wrap items-end justify-between gap-2 border-b-2 border-orange-400/75 pb-3 dark:border-orange-400/45">
                <div>
                  <h2 class="font-display text-lg font-bold kx-text sm:text-xl">01. External Premium Tools</h2>
                  <p class="mt-0.5 text-xs kx-muted">Dedicated external platforms with separate account &amp; billing access.</p>
                </div>
                <span class="text-xs font-semibold text-orange-600 dark:text-[#FF7A33]">${externalTools.length} ${externalTools.length === 1 ? 'Tool' : 'Tools'}</span>
              </div>
              <div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                ${
                  externalTools.length
                    ? externalTools.map((t) => renderToolSquareCard(t, state)).join('')
                    : '<p class="col-span-full text-sm kx-muted">Add external tools from the Admin Panel.</p>'
                }
              </div>
            </div>
          `
              : ''
          }

          ${
            !isFiltering || inHouseTools.length > 0
              ? `
            <!-- Section 02: KLORIX In-House Tools (BELOW) -->
            <div class="${!isFiltering || externalTools.length > 0 ? 'mt-14' : 'mt-9'}">
              <div class="flex flex-wrap items-end justify-between gap-2 border-b-2 border-sky-400/80 pb-3 dark:border-[#00D2FF]/50">
                <div>
                  <h2 class="font-display text-lg font-bold kx-text sm:text-xl">02. KLORIX In-House Tools</h2>
                  <p class="mt-0.5 text-xs kx-muted">Free tools ready after sign-in, or unlock premium utilities with Wallet / bKash / Nagad.</p>
                </div>
                <a href="/dashboard" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Check Wallet Balance →</a>
              </div>
              <div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                ${
                  inHouseTools.length
                    ? inHouseTools.map((t) => renderToolSquareCard(t, state)).join('')
                    : '<p class="col-span-full text-sm kx-muted">Add in-house tools from the Admin Panel.</p>'
                }
              </div>
            </div>
          `
              : ''
          }
        `
        }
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
    <section class="relative overflow-hidden pt-24 pb-24">
      ${renderSectionCircuit('offerings')}
      <div class="klorix-container relative z-10">
        <!-- Clean Compact Search & Category Toolbar (Matches Tools Page) -->
        <div class="flex flex-col gap-3 rounded-2xl border-2 border-sky-400/75 bg-white p-4 shadow-sm ring-1 ring-sky-100 dark:border-[#00D2FF]/50 dark:bg-[#0d162b] dark:ring-[#00D2FF]/15 lg:flex-row lg:items-center lg:justify-between">
          <div class="relative w-full lg:max-w-md">
            <label for="products-search-input" class="sr-only">Search digital products</label>
            <i data-lucide="search" class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 kx-subtle"></i>
            <input
              id="products-search-input"
              type="search"
              value="${esc(state.productsSearch || '')}"
              placeholder="Search Blogger Theme, Canva, CapCut, Gemini, Claude..."
              class="kx-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
            />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${categories
              .map(
                (cat) => `
              <button type="button" data-products-cat="${esc(cat)}" class="rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                cat === activeCat
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#00D2FF] dark:hover:text-[#00D2FF]'
              }">${esc(cat)}</button>
            `,
              )
              .join('')}
          </div>
        </div>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs kx-subtle">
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

// ==================== 4B. DEDICATED PRODUCT / OFFERING DETAIL PAGE (/product/{id}) ====================
export function renderProductDetailPage(state, item) {
  if (!item) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Item Not Found</h1>
            <p class="mt-2 text-sm kx-muted">This product or service may have been removed or updated.</p>
            <a href="/products" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Back to Products Store</a>
          </div>
        </div>
      </section>
    `;
  }

  const backHash = item.itemType === 'service' ? '/services' : item.itemType === 'tool' ? '/tools' : '/products';
  const backLabel = item.itemType === 'service' ? 'Services' : item.itemType === 'tool' ? 'Tools' : 'Digital Products';
  const related = state.catalog
    .filter((c) => c.id !== item.id && c.itemType === item.itemType && c.isActive !== false)
    .slice(0, 5);
  const isExternalTool =
    item.itemType === 'tool' &&
    (String(item.category || '').toLowerCase().includes('external') ||
      (item.actionUrl && item.actionUrl.startsWith('http') && Number(item.price || 0) === 0));
  const isFreeProduct = !isExternalTool && Number(item.price || 0) === 0;
  const directDl = getDirectFreeDownloadInfo(item);
  const brand = getProductBrandVisual(item);

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <a href="${backHash}" class="inline-flex items-center gap-1.5 text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">
          <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i> Back to ${backLabel}
        </a>

        <div class="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <!-- Visual Stage -->
          <div class="lg:col-span-6">
            <div class="hud-frame overflow-hidden rounded-2xl">
              ${
                item.imageUrl
                  ? `<div class="relative flex min-h-[260px] items-center justify-center sm:min-h-[380px]">
                      <img src="${esc(item.imageUrl)}" alt="${esc(item.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />
                      ${isFreeProduct ? `<span class="absolute top-4 left-4 rounded-md bg-emerald-600 px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">FREE</span>` : ''}
                    </div>`
                  : `<div class="relative flex h-full min-h-[300px] w-full flex-col items-center justify-center bg-gradient-to-br ${brand.bg} p-10 text-center text-white sm:min-h-[380px]">
                      ${isFreeProduct ? `<span class="absolute top-4 left-4 rounded-md bg-emerald-600 px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider text-white shadow-sm">FREE</span>` : ''}
                      <div class="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 shadow-xl">
                        ${brand.icon}
                      </div>
                      <p class="mt-5 font-mono text-xs font-bold uppercase tracking-[0.22em] text-white/85">${esc(brand.label || item.category)}</p>
                      <p class="mt-2 font-display text-2xl font-extrabold text-white">${esc(item.title)}</p>
                      <span class="mt-3 rounded-full bg-black/25 px-4 py-1 text-xs font-semibold text-white/95 backdrop-blur-sm">${esc(brand.sublabel || item.billingUnit || 'Instant Delivery')}</span>
                    </div>`
              }
            </div>
          </div>

          <!-- Product / Service Specs & Checkout Actions -->
          <div class="lg:col-span-6">
            <div class="kx-card rounded-2xl p-6 sm:p-8">
              <p class="text-xs font-semibold tracking-[0.2em] ${isFreeProduct ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-[#00D2FF]'}">${esc(item.itemType.toUpperCase())} · ${esc(item.category)}${isFreeProduct ? ' · FREE' : ''}</p>
              <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-4xl">${esc(item.title)}</h1>

              <div class="mt-5 flex flex-wrap items-baseline gap-3 border-y kx-border py-4">
                <span class="font-mono text-3xl font-extrabold tabular-nums ${isFreeProduct ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600 dark:text-[#FF5500]'}">
                  ${Number(item.price || 0) > 0 ? `৳${Number(item.price).toLocaleString()}` : isExternalTool ? 'External Portal' : 'FREE (৳0)'}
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
                    ? `<a href="${esc(item.actionUrl || 'https://klorixtech.com')}" target="_blank" rel="noopener noreferrer" class="chamfer-btn inline-flex items-center gap-2 bg-sky-600 px-7 py-3.5 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                        <span>Open External Platform</span>
                        <i data-lucide="external-link" class="h-4 w-4"></i>
                      </a>`
                    : directDl
                      ? `<a href="${esc(directDl.url)}" ${directDl.isExternal ? 'rel="noopener noreferrer"' : `download="${esc(directDl.filename)}"`} data-direct-dl-url="${esc(directDl.url)}" data-direct-dl-fallback="${esc(directDl.fallbackUrl)}" data-direct-dl-name="${esc(directDl.filename)}" class="chamfer-btn inline-flex items-center gap-2 bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white transition-colors hover:bg-emerald-500">
                          <span>Download Free (.XML)</span>
                          <span aria-hidden="true">↓</span>
                        </a>`
                      : isFreeProduct
                        ? `<button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-emerald-500">
                            Get Free Template (৳0) →
                          </button>
                          <button type="button" data-add-cart="${esc(item.id)}" class="kx-card-alt rounded-xl px-6 py-3.5 text-sm font-semibold kx-text transition-colors hover:border-emerald-500 hover:text-emerald-600">
                            + Add to Cart
                          </button>`
                        : `<button type="button" data-order-item="${esc(item.id)}" class="chamfer-btn bg-sky-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] dark:hover:bg-[#38DDFF]">
                            Order Now (bKash / Nagad / Wallet)
                          </button>
                          <button type="button" data-add-cart="${esc(item.id)}" class="kx-card-alt rounded-xl px-6 py-3.5 text-sm font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">
                            + Add to Cart
                          </button>`
                }
              </div>

              <p class="mt-5 text-xs kx-subtle">
                ${
                  directDl
                    ? '100% Free: click Get Free / Download Free to get the .xml template file instantly (no checkout or wait needed). Upload via Blogger Dashboard → Theme → Restore.'
                    : isFreeProduct
                      ? '100% Free with any KLORIX account (no money charged and no TrxID needed). After placing your order, it stays Pending for ~1–2 minutes and then activates automatically inside Dashboard → My Orders with the downloadable .xml template file.'
                      : `Pay securely with your KLORIX Wallet balance or direct bKash (${esc(state.siteConfig?.bkashNumber || '+880 1838 403958')}) / Nagad (${esc(state.siteConfig?.nagadNumber || '+880 1838 403958')}) with Transaction ID. Track live status inside Dashboard → My Orders.`
                }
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

// ==================== 5. DEDICATED OFFICIAL MEMBERS & COMMUNITY PAGES ====================
export function renderMembersPage(state, activeTier = 'core') {
  const { members, isAdmin } = state;
  const isCommunityView = activeTier === 'community';
  const coreMembers = members.filter((m) => m.memberTier !== 'community');
  const communityMembers = members.filter((m) => m.memberTier === 'community');

  return `
    <section class="relative overflow-hidden pt-28 pb-24">
      ${renderSectionCircuit('members')}
      <div class="klorix-container relative z-10 space-y-10">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.22em] ${isCommunityView ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]'}">
              ${isCommunityView ? 'KLORIX NETWORK' : 'KLORIX OFFICIAL TEAM'}
            </p>
            <h1 class="mt-2 font-display text-3xl font-extrabold kx-text sm:text-5xl">
              ${isCommunityView ? 'Network Portfolios' : 'Official Members'}
            </h1>
            <p class="mt-2 max-w-2xl text-sm kx-muted">
              ${
                isCommunityView
                  ? 'Explore registered creators and users connected to KLORIX whose personal Portfolio Studio has been activated by Admin. Network members stay separate from the official agency roster.'
                  : 'Meet the official KLORIX TECH agency roster and specialists. Click any card to open their custom shareable portfolio.'
              }
            </p>
          </div>
          ${
            isAdmin
              ? `<a href="/admin" class="chamfer-btn bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Manage Roster &amp; Network</a>`
              : ''
          }
        </div>

        <!-- Clean Switcher between Official Members & Network -->
        <div class="flex flex-wrap items-center gap-2">
          <a
            href="/members"
            class="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
              !isCommunityView
                ? 'border-sky-600 bg-sky-600 text-white shadow-sm dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
                : 'kx-card kx-text hover:border-sky-500/60'
            }"
          >
            <i data-lucide="shield-check" class="h-4 w-4"></i>
            <span>Official Members (${coreMembers.length})</span>
          </a>
          <a
            href="/network"
            class="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
              isCommunityView
                ? 'border-orange-600 bg-orange-600 text-white shadow-sm dark:border-[#FF5500] dark:bg-[#FF5500] dark:text-white'
                : 'kx-card kx-text hover:border-orange-500/60'
            }"
          >
            <i data-lucide="users" class="h-4 w-4"></i>
            <span>Network (${communityMembers.length})</span>
          </a>
        </div>

        ${
          isCommunityView
            ? `
          <div>
            ${
              communityMembers.length > 0
                ? `<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    ${communityMembers.map((m) => renderMemberCard(m, state.isAdmin)).join('')}
                  </div>`
                : `<div class="kx-card rounded-2xl p-10 text-center">
                    <h2 class="font-display text-lg font-bold kx-text">No Network Portfolios Yet</h2>
                    <p class="mx-auto mt-2 max-w-lg text-sm kx-muted">
                      When Admin activates Portfolio Studio for a registered account as <strong>Network</strong>, their custom portfolio appears here without entering the Home Verified Agency Roster.
                    </p>
                  </div>`
            }
          </div>
        `
            : `
          <div>
            ${
              coreMembers.length > 0
                ? `<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    ${coreMembers.map((m) => renderMemberCard(m, state.isAdmin)).join('')}
                  </div>`
                : `<div class="kx-card rounded-2xl p-10 text-center">
                    <h2 class="font-display text-lg font-bold kx-text">No Official Members Published Yet</h2>
                    <p class="mx-auto mt-2 max-w-lg text-sm kx-muted">
                      Accounts promoted as <strong>Official Member</strong> from the KLORIX Admin Panel appear here and on the Home Verified Agency Roster automatically.
                    </p>
                  </div>`
            }
          </div>
        `
        }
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
            <span class="text-xs kx-subtle">Authentic credential confirmed on klorixtech.com</span>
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

// ==================== 7. DYNAMIC COLOR MEMBER PORTFOLIO PAGE (Photo-Matched Palette, Centered Layout, Circuit Art & Works Showcase) ====================
function isValidHexColor(val) {
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(String(val || '').trim());
}

function normalizeHex(val, fallback) {
  const s = String(val || '').trim();
  if (!isValidHexColor(s)) return fallback;
  if (s.length === 4) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  return s.toLowerCase();
}

function hexToRgba(hex, alpha = 1) {
  const clean = normalizeHex(hex, '#6366f1').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function safePortfolioUrl(val) {
  const raw = String(val || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return '';
}

export function isTahasinProfile(member) {
  if (!member) return false;
  const slug = String(member.portfolioSlug || '').toLowerCase();
  const email = String(member.publicEmail || '').toLowerCase();
  const name = String(member.displayName || '').toLowerCase();
  return (
    slug.includes('tahasin') ||
    email === 'tahasinahammed58@gmail.com' ||
    email === 'klorixtech@gmail.com' ||
    /^tahasin\b/.test(name)
  );
}

export const TAHASIN_PORTFOLIO_PRESET = {
  roleTitle: 'AI Engineer & Robotics Specialist',
  department: 'AI & Robotics Engineering',
  bio: 'AI Engineer & Robotics Specialist. Founder of Tiger Tronix and Tree Pen. Passionate Python programmer and Machine Learning enthusiast with hands-on experience building AI models, deep learning systems, and real-world robotics projects. Pursuing Diploma in Computer Science & Technology at Abul Kalam Polytechnic Institute, Comilla (2022–2026).',
  location: 'Comilla, Bangladesh',
  birthDate: '03 Dec 2005',
  bloodGroup: 'B+',
  availability: 'Open to Work ✓',
  brands: ['Tiger Tronix', 'Tree Pen'],
  publicEmail: 'tahasinahammed58@gmail.com',
  publicPhone: '+880 1838 403958',
  languages: ['Bengali (Native)', 'English (Proficient)', 'Hindi', 'Urdu'],
  skills: [
    'Python Programming',
    'Machine Learning',
    'Deep Learning (ANN & CNN)',
    'Robotics & IoT (Arduino)',
    'Data Preprocessing & Analysis',
    'Natural Language Processing',
    'TensorFlow / Keras',
    'Scikit-Learn',
    'HTML / CSS / JavaScript',
    'PHP & SQL',
    'N8N Automation',
    'Digital Marketing & SEO',
  ],
  portfolioStats: [
    { value: '15+', label: 'Projects Done' },
    { value: '95%', label: 'Python Expert' },
    { value: '8+', label: 'ML Models' },
    { value: '7+', label: 'Robotics Projects' },
    { value: '2+', label: 'Brands Founded' },
    { value: '1+', label: 'Science Fair 1st' },
  ],
  portfolioSkillGroups: [
    {
      group: 'Core Skills',
      type: 'bars',
      items: [
        { name: 'Python Programming', level: 95 },
        { name: 'Machine Learning', level: 90 },
        { name: 'Deep Learning — ANN & CNN', level: 80 },
        { name: 'Robotics & IoT (Arduino)', level: 85 },
        { name: 'Data Preprocessing & Analysis', level: 88 },
        { name: 'Natural Language Processing', level: 75 },
      ],
    },
    {
      group: 'Tools & Tech',
      type: 'bars',
      items: [
        { name: 'TensorFlow / Keras', level: 82 },
        { name: 'Scikit-Learn', level: 88 },
        { name: 'HTML / CSS / JavaScript', level: 78 },
        { name: 'PHP & SQL', level: 70 },
        { name: 'N8N Automation', level: 72 },
        { name: 'Digital Marketing & SEO', level: 80 },
      ],
    },
    {
      group: 'Creative',
      type: 'chips',
      items: [
        { name: 'Graphic Design' },
        { name: 'Digital Marketing' },
        { name: 'Robotics' },
        { name: 'Video Editing' },
        { name: 'UI/UX Design' },
        { name: 'Photography' },
        { name: 'Eco Branding' },
        { name: 'Content Strategy' },
      ],
    },
    {
      group: 'Soft Skills',
      type: 'bars',
      items: [
        { name: 'Problem Solving', level: 95 },
        { name: 'Team Leadership', level: 85 },
        { name: 'Entrepreneurship', level: 88 },
        { name: 'Communication', level: 82 },
      ],
    },
  ],
  portfolioServices: [
    {
      title: 'AI & ML Development',
      description: 'Predictive models, classification systems, and intelligent automation tools using Python, TensorFlow, and Scikit-Learn.',
    },
    {
      title: 'Robotics & IoT',
      description: 'Custom Arduino and sensor-based hardware automation — from smart barriers to biometric security systems.',
    },
    {
      title: 'AI Web Applications',
      description: 'Intelligent web apps powered by ML backends with clean, functional frontends using HTML/CSS/JS.',
    },
    {
      title: 'Digital Branding',
      description: 'Comprehensive marketing and brand strategy through Tiger Tronix — SEO, content creation, and digital growth.',
    },
    {
      title: 'Data Analysis',
      description: 'Extracting insights from raw data using Python — preprocessing, visualization, and statistical analysis workflows.',
    },
    {
      title: 'Workflow Automation',
      description: 'Streamlining business processes using N8N automation and custom Python scripting solutions.',
    },
  ],
  portfolioProjects: [
    {
      category: 'Machine Learning',
      title: 'Student Enrollment Predictor',
      description: 'ML regression model predicting student growth based on historical institutional data.',
      link: 'https://github.com/Tahasin2005/ML-Model-1',
    },
    {
      category: 'Deep Learning',
      title: 'CNN Image Classifier',
      description: 'Convolutional Neural Network for automated image recognition and multi-class dataset classification.',
      link: 'https://github.com/Tahasin2005/ML-Model-4',
    },
    {
      category: 'Python / AI',
      title: 'Python Voice Assistant',
      description: 'AI-powered voice-activated assistant built with Python NLP libraries for smart device control.',
      link: '',
    },
    {
      category: 'Robotics / Arduino',
      title: 'Smart Traffic Barrier',
      description: 'Sensor-based automated traffic control system using Arduino and ultrasonic sensor modules.',
      link: '',
    },
    {
      category: 'Biometrics',
      title: 'Fingerprint Security System',
      description: 'Biometric access control system using Arduino and optical fingerprint sensor modules.',
      link: '',
    },
    {
      category: 'IoT',
      title: 'Auto Plant Watering System',
      description: 'Sensor-based automatic plant watering using soil moisture detection and relay control.',
      link: '',
    },
    {
      category: 'NLP',
      title: 'Spam Message Classifier',
      description: 'Text classification model using NLP techniques to distinguish spam from legitimate messages.',
      link: '',
    },
    {
      category: 'Machine Learning',
      title: 'Student Performance Predictor',
      description: 'Predicting academic outcomes using feature analysis and ML regression techniques on real data.',
      link: 'https://github.com/Tahasin2005/ML-Model-5',
    },
    {
      category: 'Deep Learning',
      title: 'ANN Classification Model',
      description: 'Artificial Neural Network for multi-class category prediction on structured industry datasets.',
      link: 'https://github.com/Tahasin2005/ML-Model-3',
    },
  ],
  portfolioCerts: [
    { year: '2023', title: 'Machine Learning Internship', issuer: 'IT Bangladesh Institute' },
    { year: '2024', title: '1st Place — Science Fair', issuer: 'Polytechnic Science Fair' },
    { year: '2023', title: 'Python for Data Science', issuer: 'Online Certification' },
    { year: '2024', title: 'Deep Learning Foundations', issuer: 'Self-Directed & Coursework' },
    { year: '2024', title: 'Arduino & Robotics Award', issuer: 'Abul Kalam Polytechnic Institute' },
    { year: '2023', title: 'Founder — Tiger Tronix', issuer: 'Entrepreneurship Recognition' },
  ],
  portfolioTimeline: [
    {
      year: '2022 – 2026',
      title: 'Diploma in Computer Science & Technology',
      org: 'Abul Kalam Polytechnic Institute, Comilla',
      description: 'Studying core CS subjects including programming, networking, database systems, and applied AI. Final semester ongoing.',
    },
    {
      year: '2026',
      title: 'Machine Learning Intern',
      org: 'IT Bangladesh Institute',
      description: 'Built and trained ML pipelines for real-world prediction tasks. Focused on data preprocessing, model selection, and performance optimization.',
    },
    {
      year: '2023 – Present',
      title: 'Founder & CEO — Tiger Tronix',
      org: 'Technology Brand, Bangladesh',
      description: 'Leading a tech brand specializing in AI solutions, digital marketing, web development, and product design. Also founded Tree Pen — an eco-conscious stationery brand.',
    },
    {
      year: '2024 – Present',
      title: 'Freelance AI & Robotics Developer',
      org: 'Upwork · Fiverr · Freelancer',
      description: 'Delivering custom AI models, Python scripts, and Arduino-based hardware solutions to clients worldwide.',
    },
  ],
  githubUrl: 'https://github.com/Tahasin2005',
  linkedinUrl: 'https://linkedin.com/in/tahasin-ahammed',
  youtubeUrl: 'https://youtube.com/@tahasinahammed',
  facebookUrl: 'https://facebook.com/tahasinahammed8',
  instagramUrl: 'https://instagram.com/tahasin_ahammed58',
  tiktokUrl: 'https://tiktok.com/@tahasin_ahammed58',
  fiverrUrl: 'https://www.fiverr.com/tahasin3122005',
  upworkUrl: 'https://www.upwork.com/freelancers/~0195914844be6d7d1f',
  freelancerUrl: 'https://www.freelancer.com/u/tahasin3122005',
  portfolioUrl: 'https://tahasinahammed.blogspot.com',
  behanceUrl: 'https://www.behance.net/tahasinahammed',
  shutterstockUrl: 'https://www.shutterstock.com/g/TahasinAhammed',
  pinterestUrl: 'https://www.pinterest.com/tahasinahammed58',
};

function getDefaultPaletteForMember(member) {
  const presets = [
    { primary: '#6366f1', secondary: '#0ea5e9' }, // Indigo & Ocean Sky
    { primary: '#8b5cf6', secondary: '#ec4899' }, // Soft Lavender Violet & Rose
    { primary: '#0ea5e9', secondary: '#14b8a6' }, // Sky Blue & Emerald Teal
    { primary: '#10b981', secondary: '#3b82f6' }, // Emerald & Royal Blue
    { primary: '#a855f7', secondary: '#38bdf8' }, // Amethyst & Cyan
    { primary: '#0284c7', secondary: '#6366f1' }, // Deep Azure & Indigo
  ];
  const seed = String(member?.displayName || member?.uid || 'klorix');
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return presets[hash % presets.length];
}

function renderPortfolioCircuit(primary, secondary, fillBg) {
  return `
    <div class="kx-section-circuit pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <!-- Top-Right Aspect-Preserving Dynamic Circuit Trace -->
      <svg class="pointer-events-none absolute top-0 right-0 h-[94px] w-[260px] sm:h-[120px] sm:w-[400px] lg:h-[136px] lg:w-[480px]" style="opacity: 0.78;" viewBox="0 0 480 136" preserveAspectRatio="xMaxYMin meet" fill="none">
        <path d="M480 26 H276 L240 62 H76" stroke="${primary}" stroke-opacity="0.34" stroke-width="1.25" />
        <path d="M480 26 H276 L240 62 H76" stroke="${primary}" stroke-opacity="0.9" stroke-width="1.85" class="signal-flow-med" style="filter: drop-shadow(0 0 3px ${primary});" />
        <circle cx="76" cy="62" r="3.6" fill="${fillBg}" stroke="${primary}" stroke-width="1.6" class="via-pulse" />

        <path d="M480 76 H358 L328 106 H210" stroke="${secondary}" stroke-opacity="0.3" stroke-width="1.15" />
        <path d="M480 76 H358 L328 106 H210" stroke="${secondary}" stroke-opacity="0.84" stroke-width="1.65" class="signal-flow-fast" style="animation-delay: -1.5s; filter: drop-shadow(0 0 3px ${secondary});" />
        <circle cx="210" cy="106" r="3.2" fill="${fillBg}" stroke="${secondary}" stroke-width="1.5" />
      </svg>

      <!-- Bottom-Left Aspect-Preserving Dynamic Circuit Trace -->
      <svg class="pointer-events-none absolute bottom-0 left-0 h-[86px] w-[240px] sm:h-[112px] sm:w-[370px] lg:h-[124px] lg:w-[440px]" style="opacity: 0.76;" viewBox="0 0 440 124" preserveAspectRatio="xMinYMax meet" fill="none">
        <path d="M0 94 H192 L228 58 H366" stroke="${secondary}" stroke-opacity="0.32" stroke-width="1.25" />
        <path d="M0 94 H192 L228 58 H366" stroke="${secondary}" stroke-opacity="0.86" stroke-width="1.75" class="signal-flow-fast" style="animation-delay: -0.9s; filter: drop-shadow(0 0 3px ${secondary});" />
        <circle cx="366" cy="58" r="3.5" fill="${fillBg}" stroke="${secondary}" stroke-width="1.55" class="via-pulse" style="animation-delay: -0.8s;" />

        <path d="M0 44 H98 L126 16 H224" stroke="${primary}" stroke-opacity="0.25" stroke-width="1.1" />
        <path d="M0 44 H98 L126 16 H224" stroke="${primary}" stroke-opacity="0.74" stroke-width="1.5" class="signal-flow-med" style="animation-delay: -2.4s; filter: drop-shadow(0 0 3px ${primary});" />
        <circle cx="224" cy="16" r="3" fill="${fillBg}" stroke="${primary}" stroke-width="1.45" />
      </svg>
    </div>
  `;
}

export function renderMemberPortfolioView(state, member) {
  const { user, isAdmin, portfolioTheme, portfolioThemeOverride, portfolioColorCache } = state;

  // Respect member's chosen portfolio default mode unless viewer manually toggled Light/Dark preview
  const resolvedMode = portfolioThemeOverride
    ? portfolioTheme
    : member.portfolioThemeMode === 'light'
      ? 'light'
      : member.portfolioThemeMode === 'dark'
        ? 'dark'
        : state.theme || 'dark';
  const isLight = resolvedMode === 'light';
  const canEdit = Boolean(user && (user.uid === member.uid || isAdmin));
  const nameParts = String(member.displayName || 'KLORIX Member').trim().split(/\s+/);
  const firstName = nameParts[0] || 'Member';
  const restName = nameParts.slice(1).join(' ');
  const shareUrl = `${window.location.origin}/portfolio/${encodeURIComponent(member.portfolioSlug)}`;

  // Resolve Dynamic Color Palette (Manual Custom Colors -> Auto-Extracted Photo Colors -> Tasteful Non-Orange Fallback)
  const fallbackPalette = getDefaultPaletteForMember(member);
  const extracted = portfolioColorCache?.[member.uid] || null;
  const useAuto = member.portfolioAutoColor !== false;
  const primary = isValidHexColor(member.portfolioPrimaryColor)
    ? normalizeHex(member.portfolioPrimaryColor, fallbackPalette.primary)
    : useAuto && extracted?.primary
      ? normalizeHex(extracted.primary, fallbackPalette.primary)
      : fallbackPalette.primary;
  const secondary = isValidHexColor(member.portfolioSecondaryColor)
    ? normalizeHex(member.portfolioSecondaryColor, fallbackPalette.secondary)
    : useAuto && extracted?.secondary
      ? normalizeHex(extracted.secondary, fallbackPalette.secondary)
      : fallbackPalette.secondary;

  // Balanced, refined background surfaces (tinted gently with member's palette — never stark pure black/white glare)
  const bg = isLight ? '#f4f6fb' : '#0c111e';
  const surface = isLight ? '#ffffff' : '#121a2d';
  const surface2 = isLight ? '#edf1f8' : '#18233c';
  const text = isLight ? '#111827' : '#edf2fa';
  const dim = isLight ? '#4b5563' : '#9aa6bf';
  const border = isLight ? hexToRgba(primary, 0.16) : hexToRgba(primary, 0.22);
  const softPrimaryBg = hexToRgba(primary, isLight ? 0.09 : 0.14);
  const softSecondaryBg = hexToRgba(secondary, isLight ? 0.09 : 0.14);
  const showCircuit = member.portfolioShowCircuit !== false;

  const useTahasinPreset = isTahasinProfile(member);
  const preset = useTahasinPreset ? TAHASIN_PORTFOLIO_PRESET : null;
  const pickStr = (saved, fallback) => (saved && String(saved).trim() ? String(saved).trim() : fallback || '');
  const pickArr = (saved, fallback) => (Array.isArray(saved) && saved.length ? saved : fallback || []);

  const effectiveBio = pickStr(member.bio, preset?.bio || '');
  const effectiveLocation = pickStr(member.location, preset?.location || 'Bangladesh');
  const effectiveBirthDate = pickStr(member.birthDate, preset?.birthDate || '');
  const effectiveBloodGroup = pickStr(member.bloodGroup, preset?.bloodGroup || '');
  const effectiveEmail = pickStr(
    member.publicEmail && member.publicEmail.toLowerCase() !== 'klorixtech@gmail.com' ? member.publicEmail : '',
    preset?.publicEmail || member.publicEmail || '',
  );
  const effectivePhone = pickStr(member.publicPhone, preset?.publicPhone || '');
  const effectiveAvailability = pickStr(member.portfolioAvailability, preset?.availability || '');
  const rawBrandsStr = pickStr(
    member.portfolioBrands,
    preset?.brands ? preset.brands.join(', ') : '',
  );
  const effectiveBrands = rawBrandsStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const waDigits = String(effectivePhone || '').replace(/[^\d]/g, '');

  const stats =
    pickArr(
      member.portfolioStats,
      preset?.portfolioStats || [
        { value: '15+', label: 'Projects Done' },
        { value: '95%', label: 'Client Satisfaction' },
        { value: 'KLORIX', label: 'Verified Member' },
      ],
    );
  const skills = pickArr(member.skills, preset?.skills || [member.department || 'Digital Innovation']);
  const skillGroups = pickArr(member.portfolioSkillGroups, preset?.portfolioSkillGroups || []);
  const services = pickArr(member.portfolioServices, preset?.portfolioServices || []);
  const projects = pickArr(member.portfolioProjects, preset?.portfolioProjects || []);
  const timeline = pickArr(member.portfolioTimeline, preset?.portfolioTimeline || []);
  const certs = pickArr(member.portfolioCerts, preset?.portfolioCerts || []);
  const langs = pickArr(member.languages, preset?.languages || ['Bengali (Native)', 'English']);

  const socialCandidates = [
    ['GitHub', pickStr(member.githubUrl, preset?.githubUrl), 'Tahasin2005'],
    ['LinkedIn', pickStr(member.linkedinUrl, preset?.linkedinUrl), 'tahasin-ahammed'],
    ['YouTube', pickStr(member.youtubeUrl, preset?.youtubeUrl), '@tahasinahammed'],
    ['Facebook', pickStr(member.facebookUrl, preset?.facebookUrl), 'tahasinahammed8'],
    ['Instagram', pickStr(member.instagramUrl, preset?.instagramUrl), '@tahasin_ahammed58'],
    ['TikTok', pickStr(member.tiktokUrl, preset?.tiktokUrl), '@tahasin_ahammed58'],
    ['Fiverr', pickStr(member.fiverrUrl, preset?.fiverrUrl), 'tahasin3122005'],
    ['Upwork', pickStr(member.upworkUrl, preset?.upworkUrl), 'Tahasin Ahammed'],
    ['Freelancer', pickStr(member.freelancerUrl, preset?.freelancerUrl), 'tahasin3122005'],
    ['Blog / Website', pickStr(member.portfolioUrl, preset?.portfolioUrl), 'tahasinahammed.blogspot.com'],
    ['Behance', pickStr(member.behanceUrl, preset?.behanceUrl), 'tahasinahammed'],
    ['Shutterstock', pickStr(member.shutterstockUrl, preset?.shutterstockUrl), 'TahasinAhammed'],
    ['Pinterest', pickStr(member.pinterestUrl, preset?.pinterestUrl), 'tahasinahammed58'],
  ];
  const socials = socialCandidates
    .map(([label, url, handle]) => [label, safePortfolioUrl(url), useTahasinPreset ? handle : 'Open Profile'])
    .filter(([, url]) => Boolean(url));

  const badge1 = stats[0] || { value: '15+', label: 'Projects Done' };
  const badge2 = stats[1] || { value: '95%', label: 'Client Satisfaction' };

  return `
    <div
      id="member-portfolio-root"
      style="background:${bg}; color:${text}; min-height:100vh; --pf-primary:${primary}; --pf-secondary:${secondary};"
      class="pt-[64px] transition-colors duration-300 sm:pt-[74px]"
    >
      <!-- Portfolio Sub-Toolbar -->
      <div style="background:${isLight ? 'rgba(255,255,255,0.88)' : 'rgba(18,26,45,0.88)'}; border-bottom:1px solid ${border};" class="sticky top-[64px] z-30 backdrop-blur-xl sm:top-[74px]">
        <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div class="flex items-center gap-3.5">
            <a href="${member.memberTier === 'community' ? '/network' : '/members'}" style="color:${dim};" class="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80">
              <i data-lucide="arrow-left" class="h-3.5 w-3.5"></i> ${member.memberTier === 'community' ? 'Back to Network' : 'Back to Official Members'}
            </a>
            <span style="color:${dim};" class="hidden font-mono text-xs sm:inline">/portfolio/${esc(member.portfolioSlug)}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="btn-copy-portfolio-url" data-copy-url="${esc(shareUrl)}" style="border:1px solid ${border}; color:${text}; background:${surface};" class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85">
              Copy Portfolio URL
            </button>
            <button type="button" id="btn-toggle-portfolio-theme" style="border:1px solid ${border}; color:${text}; background:${surface};" class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85">
              ${isLight ? 'Dark Mode' : 'Light Mode'}
            </button>
            ${
              canEdit
                ? user && user.uid === member.uid
                  ? `<a href="/studio" style="background:${primary};" class="rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90">Edit My Portfolio</a>`
                  : `<button type="button" data-admin-edit-member="${esc(member.uid)}" style="background:${primary};" class="rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90">Edit Member Portfolio (Admin)</button>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- BALANCED CENTERED DYNAMIC-COLOR HERO (Zero Awkward Gap, Photo-Matched Colors & Crisp Circuit Art) -->
      <section class="relative overflow-hidden py-10 sm:py-14 lg:py-16">
        <!-- Soft Photo-Matched Ambient Gradient Wash -->
        <div
          class="pointer-events-none absolute inset-0 z-0"
          style="background: radial-gradient(circle at 75% 45%, ${hexToRgba(primary, isLight ? 0.14 : 0.2)} 0%, transparent 52%), radial-gradient(circle at 18% 82%, ${hexToRgba(secondary, isLight ? 0.1 : 0.14)} 0%, transparent 48%);"
        ></div>
        ${showCircuit ? renderPortfolioCircuit(primary, secondary, bg) : ''}

        <div class="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8">
          <div class="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="order-2 lg:order-1 lg:col-span-6">
              <div class="inline-flex items-center gap-2 rounded-lg px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.18em]" style="background:${softPrimaryBg}; color:${primary}; border:1px solid ${border};">
                <span class="h-1.5 w-1.5 rounded-full" style="background:${primary};"></span>
                <span>${member.memberTier === 'community' ? 'KLORIX NETWORK' : `KLORIX MEMBER · ${esc(member.department)}`}</span>
              </div>

              <h1 style="font-family:'Syne','Outfit',sans-serif; font-size:clamp(2.5rem, 5.4vw, 4.7rem); line-height:0.96; letter-spacing:-0.03em;" class="mt-4 font-extrabold">
                <span>${esc(firstName)}</span>${restName ? `<br/><span style="color:${primary};">${esc(restName)}</span>` : ''}
              </h1>

              <p class="mt-4 font-display text-lg font-semibold sm:text-2xl" style="color:${dim};">
                ${esc(member.roleTitle)}
              </p>

              <p class="mt-5 max-w-lg text-sm leading-relaxed sm:text-base" style="color:${dim}; border-left:3px solid ${primary}; padding-left:16px;">
                ${esc(member.bio || (member.memberTier === 'community' ? `${member.displayName} is a creator in KLORIX Network.` : `${member.displayName} is an official specialist at KLORIX TECH.`))}
              </p>

              <!-- Personal Quick Info Strip -->
              <div class="mt-7 flex flex-wrap gap-x-7 gap-y-3.5">
                <div>
                  <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Location</span>
                  <span class="font-display text-sm font-bold">${esc(effectiveLocation)}</span>
                </div>
                ${
                  effectiveBirthDate
                    ? `<div><span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Born</span><span class="font-display text-sm font-bold">${esc(effectiveBirthDate)}</span></div>`
                    : ''
                }
                ${
                  effectiveBloodGroup
                    ? `<div><span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Blood</span><span class="font-display text-sm font-bold">${esc(effectiveBloodGroup)}</span></div>`
                    : ''
                }
                <div>
                  <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">${member.memberTier === 'community' ? 'Role' : 'Official Post'}</span>
                  <span class="font-display text-sm font-bold" style="color:${primary};">${esc(member.roleTitle)}</span>
                </div>
              </div>

              <div class="mt-8 flex flex-wrap gap-3">
                <a href="#pf-projects" style="background:linear-gradient(135deg, ${primary}, ${secondary});" class="chamfer-btn px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-opacity hover:opacity-90">
                  View My Works
                </a>
                <a href="#pf-contact" style="border:1px solid ${border}; color:${text}; background:${surface};" class="rounded-lg px-6 py-3 text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-85">
                  Contact Me
                </a>
              </div>
            </div>

            <!-- CENTERED TIGHT PORTRAIT FRAME + DYNAMIC FLOATING STAT BADGES -->
            <div class="order-1 flex justify-center lg:order-2 lg:col-span-6 lg:justify-center">
              <div class="relative flex h-[340px] w-full max-w-[440px] items-end justify-center sm:h-[450px] lg:h-[520px]">
                <!-- Photo-Matched Radial Glow Halo -->
                <div
                  class="pointer-events-none absolute top-1/2 left-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px] sm:h-[340px] sm:w-[340px]"
                  style="background: radial-gradient(circle, ${hexToRgba(primary, isLight ? 0.28 : 0.34)} 0%, ${hexToRgba(secondary, 0.12)} 60%, transparent 100%);"
                ></div>

                <!-- Subtle Geometric Tech Frame Behind Portrait -->
                <div
                  class="pointer-events-none absolute inset-x-10 top-10 bottom-4 rounded-3xl"
                  style="border:1px solid ${hexToRgba(primary, isLight ? 0.22 : 0.28)}; background:linear-gradient(160deg, ${hexToRgba(primary, isLight ? 0.06 : 0.08)}, ${hexToRgba(secondary, isLight ? 0.03 : 0.05)});"
                ></div>

                ${
                  member.avatarUrl
                    ? `<img src="${esc(member.avatarUrl)}" alt="${esc(member.displayName)}" referrerpolicy="no-referrer" class="png-cutout-fade relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_22px_36px_rgba(0,0,0,0.34)]" />`
                    : `<div class="relative z-10 flex h-full w-[78%] items-center justify-center rounded-3xl" style="background:${softPrimaryBg}; border:1px solid ${border};">
                        <span class="font-display text-6xl font-extrabold" style="color:${primary};">${esc(initialsOf(member.displayName))}</span>
                      </div>`
                }

                <!-- Floating Stat Badge 1 (Top-Left of Portrait) -->
                <div style="background:${isLight ? 'rgba(255,255,255,0.94)' : 'rgba(18,26,45,0.9)'}; border:1px solid ${border};" class="absolute top-6 left-1 z-20 rounded-xl px-3.5 py-2.5 shadow-xl backdrop-blur-md sm:top-10 sm:left-0 sm:px-4 sm:py-3">
                  <span class="block font-display text-xl font-extrabold tabular-nums sm:text-2xl" style="color:${primary};">${esc(badge1.value)}</span>
                  <span class="block font-mono text-[10px] uppercase tracking-wider" style="color:${dim};">${esc(badge1.label)}</span>
                </div>

                <!-- Floating Stat Badge 2 (Bottom-Right of Portrait) -->
                <div style="background:${isLight ? 'rgba(255,255,255,0.94)' : 'rgba(18,26,45,0.9)'}; border:1px solid ${hexToRgba(secondary, 0.28)};" class="absolute right-1 bottom-6 z-20 rounded-xl px-3.5 py-2.5 shadow-xl backdrop-blur-md sm:right-0 sm:bottom-12 sm:px-4 sm:py-3">
                  <span class="block font-display text-xl font-extrabold tabular-nums sm:text-2xl" style="color:${secondary};">${esc(badge2.value)}</span>
                  <span class="block font-mono text-[10px] uppercase tracking-wider" style="color:${dim};">${esc(badge2.label)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- STATS COUNTER BAR -->
      <div style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};">
        <div class="mx-auto grid w-full max-w-6xl grid-cols-2 px-4 sm:grid-cols-3 sm:px-8 ${stats.length >= 6 ? 'lg:grid-cols-6' : stats.length >= 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'}">
          ${stats
            .map(
              (s, idx) => `
            <div style="border-right:1px solid ${border};" class="py-5 text-center last:border-r-0">
              <span class="block font-display text-2xl font-extrabold tabular-nums sm:text-3xl" style="color:${idx % 2 === 0 ? primary : secondary};">${esc(s.value)}</span>
              <span class="mt-1 block font-mono text-[11px] uppercase tracking-widest" style="color:${dim};">${esc(s.label)}</span>
            </div>
          `,
            )
            .join('')}
        </div>
      </div>

      <!-- DYNAMIC GRADIENT SKILLS MARQUEE STRIP -->
      <div class="overflow-hidden py-3.5 text-white" style="background:linear-gradient(90deg, ${primary}, ${secondary});">
        <div class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-x-7 gap-y-2 px-4 font-display text-xs font-bold uppercase tracking-[0.2em] sm:px-8">
          ${skills.map((s) => `<span>★ ${esc(s)}</span>`).join('')}
        </div>
      </div>

      <!-- ABOUT & PROFILE DETAILS -->
      <section class="py-14 lg:py-18">
        <div class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 sm:px-8 lg:grid-cols-12">
          <div class="lg:col-span-6">
            <div class="flex flex-wrap items-center gap-2.5">
              <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${primary};">About &amp; Profile</p>
              ${
                effectiveAvailability
                  ? `<span class="inline-flex items-center rounded-md px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider" style="background:${hexToRgba('#10b981', isLight ? 0.12 : 0.2)}; color:${isLight ? '#047857' : '#6ee7b7'}; border:1px solid ${hexToRgba('#10b981', 0.35)};">${esc(effectiveAvailability)}</span>`
                  : ''
              }
            </div>
            <h2 class="mt-2 font-display text-3xl font-extrabold">Background &amp; Expertise</h2>
            <p class="mt-4 text-sm leading-relaxed sm:text-base" style="color:${dim};">
              ${esc(effectiveBio || `${member.displayName} specializes in ${member.department} at KLORIX TECH.`)}
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              ${langs.map((l) => `<span style="background:${softPrimaryBg}; border:1px solid ${border}; color:${text};" class="rounded-lg px-3.5 py-1.5 text-xs font-medium">${esc(l)}</span>`).join('')}
            </div>
            ${
              effectiveBrands.length
                ? `<div class="mt-5 flex flex-wrap items-center gap-2">
                    <span class="font-mono text-[10px] font-bold uppercase tracking-widest" style="color:${dim};">Founded Brands:</span>
                    ${effectiveBrands.map((b) => `<span style="background:${softSecondaryBg}; border:1px solid ${hexToRgba(secondary, 0.3)}; color:${secondary};" class="rounded-lg px-3 py-1 text-xs font-bold">${esc(b)}</span>`).join('')}
                  </div>`
                : ''
            }
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
            <div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Email</span>
              <p class="mt-1 break-all font-display text-sm font-bold">${
                effectiveEmail
                  ? `<a href="mailto:${esc(effectiveEmail)}" class="hover:underline" style="color:${text};">${esc(effectiveEmail)}</a>`
                  : 'klorixtech@gmail.com'
              }</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Phone / WhatsApp</span>
              <p class="mt-1 font-display text-sm font-bold">${
                effectivePhone
                  ? `<a href="tel:${esc(effectivePhone.replace(/[^\d+]/g, ''))}" class="hover:underline" style="color:${text};">${esc(effectivePhone)}</a>`
                  : 'Available on request'
              }</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Location</span>
              <p class="mt-1 font-display text-sm font-bold">${esc(effectiveLocation)}</p>
            </div>
            <div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
              <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">KLORIX Department</span>
              <p class="mt-1 font-display text-sm font-bold" style="color:${primary};">${esc(member.department)}</p>
            </div>
            ${
              effectiveBirthDate
                ? `<div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
                    <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Date of Birth</span>
                    <p class="mt-1 font-display text-sm font-bold">${esc(effectiveBirthDate)}</p>
                  </div>`
                : ''
            }
            ${
              effectiveBloodGroup
                ? `<div style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-4">
                    <span class="font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Blood Group</span>
                    <p class="mt-1 font-display text-sm font-bold" style="color:${secondary};">${esc(effectiveBloodGroup)}</p>
                  </div>`
                : ''
            }
          </div>
        </div>
      </section>

      <!-- SERVICES OFFERED (When Present) -->
      ${
        services.length
          ? `<section class="py-12 lg:py-16" style="background:${surface}; border-top:1px solid ${border};">
              <div class="mx-auto w-full max-w-6xl px-4 sm:px-8">
                <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${secondary};">Capabilities</p>
                <h2 class="mt-2 font-display text-3xl font-extrabold">Services &amp; Specialties</h2>
                <div class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  ${services
                    .map(
                      (srv, idx) => `
                    <div style="background:${surface2}; border:1px solid ${border};" class="rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-0.5">
                      <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-extrabold text-white" style="background:${idx % 2 === 0 ? primary : secondary};">0${idx + 1}</span>
                      <h3 class="mt-4 font-display text-base font-bold">${esc(srv.title)}</h3>
                      <p class="mt-2 text-xs leading-relaxed sm:text-sm" style="color:${dim};">${esc(srv.description)}</p>
                    </div>
                  `,
                    )
                    .join('')}
                </div>
              </div>
            </section>`
          : ''
      }

      <!-- SELECTED WORKS & PROJECTS SHOWCASE (Prominent & Dynamic) -->
      <section id="pf-projects" class="relative overflow-hidden py-14 lg:py-18" style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};">
        ${showCircuit ? renderPortfolioCircuit(secondary, primary, surface) : ''}
        <div class="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${primary};">Portfolio Showcase</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold">Selected Works &amp; Projects</h2>
            </div>
            ${
              canEdit
                ? `<a href="/studio" style="border:1px solid ${border}; color:${primary}; background:${softPrimaryBg};" class="rounded-lg px-4 py-2 text-xs font-bold transition-opacity hover:opacity-85">+ Add / Edit My Works</a>`
                : ''
            }
          </div>

          ${
            projects.length
              ? `<div class="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  ${projects
                    .map(
                      (p) => `
                    <article style="background:${surface2}; border:1px solid ${border};" class="flex flex-col justify-between overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-1">
                      <div>
                        ${
                          p.imageUrl && String(p.imageUrl).trim()
                            ? `<div class="h-44 w-full overflow-hidden border-b" style="border-color:${border};">
                                <img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />
                              </div>`
                            : `<div class="h-1.5 w-full" style="background:linear-gradient(90deg, ${primary}, ${secondary});"></div>`
                        }
                        <div class="p-6">
                          <span class="inline-block rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest" style="background:${softPrimaryBg}; color:${primary};">${esc(p.category || member.department)}</span>
                          <h3 class="mt-3 font-display text-lg font-bold">${esc(p.title)}</h3>
                          <p class="mt-2 text-xs leading-relaxed sm:text-sm" style="color:${dim};">${esc(p.description)}</p>
                        </div>
                      </div>
                      ${
                        safePortfolioUrl(p.link)
                          ? `<div class="border-t px-6 py-3.5" style="border-color:${border};">
                              <a href="${esc(safePortfolioUrl(p.link))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider hover:underline" style="color:${primary};">
                                View Project ↗
                              </a>
                            </div>`
                          : ''
                      }
                    </article>
                  `,
                    )
                    .join('')}
                </div>`
              : `<div style="background:${surface2}; border:1px dashed ${border};" class="mt-8 rounded-2xl p-8 text-center">
                  <p class="font-display text-base font-bold">Work Samples Coming Soon</p>
                  <p class="mx-auto mt-1.5 max-w-md text-xs leading-relaxed" style="color:${dim};">
                    ${
                      canEdit
                        ? 'Open Portfolio Studio to add your completed works, case studies, project links, and sample thumbnails.'
                        : `${esc(member.displayName)} has not published individual project cards yet.`
                    }
                  </p>
                  ${
                    canEdit
                      ? `<a href="/studio" style="background:${primary};" class="chamfer-btn mt-4 inline-block px-5 py-2.5 text-xs font-bold text-white hover:opacity-90">Add My Works in Studio →</a>`
                      : ''
                  }
                </div>`
          }
        </div>
      </section>

      <!-- SKILLS BARS & CATEGORIZED TECHNICAL STACK -->
      <section class="py-14 lg:py-18">
        <div class="mx-auto w-full max-w-6xl px-4 sm:px-8">
          <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${secondary};">Technical Stack</p>
          <h2 class="mt-2 font-display text-3xl font-extrabold">Skills &amp; Proficiency</h2>
          ${
            skillGroups.length
              ? `<div class="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  ${skillGroups
                    .map((grp) => {
                      const items = Array.isArray(grp.items) ? grp.items : [];
                      if (grp.type === 'chips') {
                        return `
                          <div style="background:${surface}; border:1px solid ${border};" class="rounded-2xl p-6">
                            <h3 class="font-display text-base font-bold" style="color:${secondary};">${esc(grp.group)}</h3>
                            <div class="mt-4 flex flex-wrap gap-2">
                              ${items
                                .map(
                                  (it) => `<span style="background:${softPrimaryBg}; border:1px solid ${border}; color:${text};" class="rounded-lg px-3.5 py-2 text-xs font-semibold">${esc(it.name)}</span>`,
                                )
                                .join('')}
                            </div>
                          </div>
                        `;
                      }
                      return `
                        <div style="background:${surface}; border:1px solid ${border};" class="rounded-2xl p-6">
                          <h3 class="font-display text-base font-bold" style="color:${primary};">${esc(grp.group)}</h3>
                          <div class="mt-5 space-y-4">
                            ${items
                              .map((it, idx) => {
                                const pct = Math.max(10, Math.min(100, Number(it.level) || 80));
                                return `
                                  <div>
                                    <div class="mb-1.5 flex justify-between text-xs font-semibold sm:text-sm">
                                      <span>${esc(it.name)}</span>
                                      <span class="font-mono" style="color:${idx % 2 === 0 ? primary : secondary};">${pct}%</span>
                                    </div>
                                    <div style="background:${border};" class="h-1.5 w-full overflow-hidden rounded-full">
                                      <div style="width:${pct}%; background:linear-gradient(90deg, ${primary}, ${secondary});" class="h-full rounded-full"></div>
                                    </div>
                                  </div>
                                `;
                              })
                              .join('')}
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : `<div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  ${skills
                    .map((sk, idx) => {
                      const pct = Math.max(75, 96 - idx * 3);
                      return `
                        <div>
                          <div class="mb-2 flex justify-between text-sm font-semibold">
                            <span>${esc(sk)}</span>
                            <span class="font-mono" style="color:${idx % 2 === 0 ? primary : secondary};">${pct}%</span>
                          </div>
                          <div style="background:${border};" class="h-1.5 w-full overflow-hidden rounded-full">
                            <div style="width:${pct}%; background:linear-gradient(90deg, ${primary}, ${secondary});" class="h-full rounded-full"></div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </section>

      <!-- TIMELINE & CERTIFICATIONS -->
      ${
        timeline.length || certs.length
          ? `
        <section style="background:${surface}; border-top:1px solid ${border}; border-bottom:1px solid ${border};" class="py-14 lg:py-18">
          <div class="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${primary};">Journey</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold">Career Timeline</h2>
              <div class="mt-8 space-y-6 border-l-2 pl-6" style="border-color:${hexToRgba(primary, 0.35)};">
                ${timeline
                  .map(
                    (t) => `
                  <div>
                    <span class="font-mono text-xs font-bold" style="color:${primary};">${esc(t.year)}</span>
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
              <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${secondary};">Achievements</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold">Certifications</h2>
              <div class="mt-8 space-y-3">
                ${certs
                  .map(
                    (c) => `
                  <div style="background:${surface2}; border:1px solid ${border};" class="flex items-start justify-between gap-4 rounded-xl p-4">
                    <div>
                      <h4 class="font-display text-sm font-bold">${esc(c.title)}</h4>
                      <p class="mt-0.5 text-xs" style="color:${dim};">${esc(c.issuer)}</p>
                    </div>
                    <span class="shrink-0 font-mono text-xs font-bold" style="color:${secondary};">${esc(c.year)}</span>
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
        <section class="py-14">
          <div class="mx-auto w-full max-w-6xl px-4 sm:px-8">
            <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${primary};">Online Presence</p>
            <h2 class="mt-2 font-display text-3xl font-extrabold">Connect Online</h2>
            <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              ${socials
                .map(
                  ([label, url, handle]) => `
                <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="background:${surface}; border:1px solid ${border};" class="rounded-xl p-5 text-center transition-transform hover:-translate-y-0.5">
                  <span class="block font-display text-sm font-bold">${esc(label)}</span>
                  <span class="mt-1 block truncate font-mono text-[11px] font-semibold" style="color:${primary};">${esc(handle || 'Open Profile')} ↗</span>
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
      <!-- CONTACT ME SECTION (Available on Every Member Portfolio Above Footer) -->
      <section id="pf-contact" style="background:${surface}; border-top:1px solid ${border};" class="relative overflow-hidden py-16 lg:py-20">
        ${showCircuit ? renderPortfolioCircuit(primary, secondary, surface) : ''}
        <div class="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-8">
          <div class="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <!-- Left: Direct Contact Info -->
            <div class="lg:col-span-5">
              <p class="font-mono text-xs font-semibold uppercase tracking-[0.22em]" style="color:${primary};">Get In Touch</p>
              <h2 class="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Let&apos;s Work Together</h2>
              <p class="mt-3 text-sm leading-relaxed" style="color:${dim};">
                Have a project, collaboration, or question for <strong style="color:${text};">${esc(member.displayName)}</strong>? Reach out directly via email, WhatsApp, or the message form.
              </p>

              <div class="mt-7 space-y-3">
                ${
                  effectiveEmail
                    ? `<a href="mailto:${esc(effectiveEmail)}" style="background:${surface2}; border:1px solid ${border};" class="flex items-center justify-between gap-3 rounded-xl p-4 transition-transform hover:-translate-y-0.5">
                        <div class="min-w-0">
                          <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Email</span>
                          <span class="mt-0.5 block truncate font-display text-sm font-bold" style="color:${text};">${esc(effectiveEmail)}</span>
                        </div>
                        <span class="shrink-0 font-mono text-xs font-bold" style="color:${primary};">Send ↗</span>
                      </a>`
                    : ''
                }
                ${
                  effectivePhone
                    ? `<div style="background:${surface2}; border:1px solid ${border};" class="flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
                        <div class="min-w-0">
                          <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Phone / WhatsApp</span>
                          <a href="tel:${esc(effectivePhone.replace(/[^\d+]/g, ''))}" class="mt-0.5 block font-display text-sm font-bold hover:underline" style="color:${text};">${esc(effectivePhone)}</a>
                        </div>
                        ${
                          waDigits
                            ? `<a href="https://wa.me/${esc(waDigits)}" target="_blank" rel="noopener noreferrer" class="shrink-0 rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold text-white" style="background:#10b981;">WhatsApp ↗</a>`
                            : ''
                        }
                      </div>`
                    : ''
                }
                <div style="background:${surface2}; border:1px solid ${border};" class="flex items-center justify-between gap-3 rounded-xl p-4">
                  <div>
                    <span class="block font-mono text-[10px] uppercase tracking-widest" style="color:${dim};">Location</span>
                    <span class="mt-0.5 block font-display text-sm font-bold" style="color:${text};">${esc(effectiveLocation)}</span>
                  </div>
                  ${
                    effectiveAvailability
                      ? `<span class="rounded-md px-2.5 py-1 font-mono text-[10px] font-bold" style="background:${hexToRgba('#10b981', isLight ? 0.14 : 0.2)}; color:${isLight ? '#047857' : '#6ee7b7'};">${esc(effectiveAvailability)}</span>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <!-- Right: Live Message Form -->
            <div class="lg:col-span-7">
              <form
                id="portfolio-contact-form"
                data-member-name="${esc(member.displayName)}"
                data-member-email="${esc(effectiveEmail || 'klorixtech@gmail.com')}"
                data-member-phone="${esc(waDigits)}"
                style="background:${surface2}; border:1px solid ${border};"
                class="rounded-2xl p-6 sm:p-8"
              >
                <h3 class="font-display text-lg font-bold" style="color:${text};">Send a Direct Message</h3>
                <p class="mt-1 text-xs" style="color:${dim};">
                  ${user ? 'Your message goes to KLORIX Desk Inbox and you can also open WhatsApp or Email instantly.' : 'Send directly via Email or WhatsApp, or sign in to message via KLORIX Desk Inbox.'}
                </p>

                <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label class="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider" style="color:${dim};">Your Name</label>
                    <input id="pfc-name" type="text" required maxlength="100" value="${esc(user?.displayName || '')}" placeholder="Your full name" style="background:${surface}; border:1px solid ${border}; color:${text};" class="w-full rounded-lg px-3.5 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label class="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider" style="color:${dim};">Your Email</label>
                    <input id="pfc-email" type="email" required maxlength="160" value="${esc(user?.email || '')}" placeholder="you@example.com" style="background:${surface}; border:1px solid ${border}; color:${text};" class="w-full rounded-lg px-3.5 py-2.5 text-sm outline-none" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider" style="color:${dim};">Subject / Service Needed</label>
                    <input id="pfc-subject" type="text" maxlength="120" placeholder="e.g. AI Project, Website, Design, Collaboration" style="background:${surface}; border:1px solid ${border}; color:${text};" class="w-full rounded-lg px-3.5 py-2.5 text-sm outline-none" />
                  </div>
                  <div class="sm:col-span-2">
                    <label class="mb-1 block font-mono text-[10px] font-bold uppercase tracking-wider" style="color:${dim};">Message</label>
                    <textarea id="pfc-message" rows="4" required maxlength="1200" placeholder="Write your project details, timeline, or question..." style="background:${surface}; border:1px solid ${border}; color:${text};" class="w-full rounded-lg px-3.5 py-2.5 text-sm outline-none"></textarea>
                  </div>
                </div>

                <div id="pfc-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-semibold"></div>

                <div class="mt-5 flex flex-wrap gap-3">
                  <button type="submit" style="background:linear-gradient(135deg, ${primary}, ${secondary});" class="chamfer-btn px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-opacity hover:opacity-90">
                    Send Message
                  </button>
                  ${
                    waDigits
                      ? `<button type="button" id="btn-pfc-whatsapp" data-wa-digits="${esc(waDigits)}" data-member-name="${esc(member.displayName)}" class="rounded-lg px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-90" style="background:#10b981;">
                          Send via WhatsApp
                        </button>`
                      : ''
                  }
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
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
          <p class="mt-2 text-xs kx-subtle">Effective 2026 · ${esc(siteConfig.domain || 'klorixtech.com')}</p>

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
          <p class="mt-2 text-xs kx-subtle">Effective 2026 · ${esc(siteConfig.domain || 'klorixtech.com')}</p>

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
              <p class="mt-2">For order assistance, contact our desk through your Dashboard Inbox, WhatsApp (${esc(siteConfig.whatsappNumber || '+880 1838 403958')}), or <a href="mailto:${esc(siteConfig.contactEmail)}" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">${esc(siteConfig.contactEmail)}</a>.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 8. DEDICATED ORDER NOW / CHECKOUT PAGE (/checkout) ====================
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
            <p class="mt-2 text-sm kx-muted">Sign in with your email &amp; password or Google so your order, bKash/Nagad payment verification, and delivered credentials appear safely in your Dashboard.</p>
            <button type="button" data-action="signin" class="chamfer-btn mt-6 bg-sky-600 px-7 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Sign In / Create Account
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
              <a href="/products" class="chamfer-btn bg-sky-600 px-6 py-3 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Browse Digital Products</a>
              <a href="/services" class="kx-card-alt rounded-lg px-6 py-3 text-xs font-semibold kx-text">Explore Services</a>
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
          <a href="/products" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text hover:border-sky-500">← Continue Shopping</a>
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

            ${
              total === 0
                ? `<div class="hud-frame rounded-2xl border-emerald-500/40 p-6 text-xs">
                    <p class="font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Free Order (৳0) · Account Required</p>
                    <p class="mt-2 leading-relaxed kx-muted">No bKash, Nagad, or Wallet balance is needed. After confirming, your order appears in <strong>Dashboard → My Orders</strong> as Pending for about 1–2 minutes and then activates automatically with your downloadable file.</p>
                  </div>`
                : `<!-- Live Payment Numbers Card -->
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
            </div>`
            }
          </div>

          <!-- Right: Payment Method & Order Submission Form -->
          <div class="lg:col-span-7">
            <form id="page-checkout-form" class="kx-card rounded-2xl p-6 sm:p-8">
              ${
                total === 0
                  ? `<h2 class="font-display text-xl font-bold kx-text">Confirm Your Free Order (৳0)</h2>
                     <p class="mt-1 text-xs kx-muted">No payment required. Just confirm to add this free Blogger template to your Dashboard Orders.</p>
                     <div class="mt-5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-200">
                       <p class="font-bold">Total Payable: FREE (৳0)</p>
                       <p class="mt-1 leading-relaxed opacity-90">Your order will show as <strong>Pending</strong> for about <strong>1–2 minutes</strong> in Dashboard → My Orders, then become <strong>Active</strong> automatically with your <strong>.xml template download link</strong>.</p>
                     </div>`
                  : `<h2 class="font-display text-xl font-bold kx-text">Select Payment Method</h2>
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
              }`
              }

              <div class="mt-5">
                <label class="block text-xs font-medium kx-muted">Delivery Email / Account Info / Instructions</label>
                <textarea id="pco-req" rows="3" maxlength="1100" placeholder="Enter your Gmail for Canva/AI invite, WhatsApp number, or project instructions..." class="kx-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm">${esc(user.email || '')}</textarea>
              </div>

              <div id="pco-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-semibold"></div>

              <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-5">
                <span class="text-xs kx-subtle">Track live status &amp; downloads inside Dashboard → My Orders.</span>
                ${
                  total === 0
                    ? `<button type="submit" id="btn-pco-submit" class="chamfer-btn bg-emerald-600 px-8 py-3 text-sm font-bold text-white hover:bg-emerald-500">
                        Claim Free Order (৳0) →
                      </button>`
                    : !isDirect && !sufficient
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

// ==================== 10. IN-HOUSE INTERACTIVE TOOL WORKSPACE (/tool/<id>) ====================
// Supports: (a) Built-in Ad-Free KLORIX Keyword Research Studio, (b) Admin-published Single-File HTML/CSS/JS Tools
// Enforces: Free tools require an active KLORIX account (zero payment); Premium tools require verified purchase.
export function renderToolWorkspacePage(state, tool) {
  if (!tool) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <p class="font-mono text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-[#FF5500]">Tool Not Found</p>
            <h1 class="mt-2 font-display text-2xl font-extrabold kx-text">This tool is no longer available</h1>
            <p class="mt-2 text-sm kx-muted">Browse our full collection of free and premium in-house KLORIX tools.</p>
            <a href="/tools" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">
              ← Back to Tools
            </a>
          </div>
        </div>
      </section>
    `;
  }

  const isFree = Number(tool.price || 0) <= 0;
  const hasAccess = hasUnlockedToolAccess(state, tool);
  const isKeywordTool = tool.actionUrl === 'builtin:keyword-research' || tool.id === 'tool_inhouse_keyword_research';
  const isCvMakerTool = tool.actionUrl === 'builtin:cv' || tool.id === 'tool_inhouse_cv_maker';
  const isReelsMakerTool = tool.actionUrl === 'builtin:reels-maker' || tool.id === 'tool_inhouse_reels_maker';
  const isQrMakerTool = tool.actionUrl === 'builtin:qr' || tool.id === 'tool_inhouse_qr_studio';
  const isPdfStudioTool = tool.actionUrl === 'builtin:pdf-studio' || tool.id === 'tool_inhouse_pdf_studio';
  const isVideoEditorTool = tool.actionUrl === 'builtin:video-editor' || tool.id === 'tool_inhouse_video_editor';
  const isCaptionStudioTool = tool.actionUrl === 'builtin:captionix' || tool.id === 'tool_inhouse_captionix';
  const isLeadStudioTool = tool.actionUrl === 'builtin:leadix' || tool.id === 'tool_inhouse_leadix';
  const isAgentStudioTool = tool.actionUrl === 'builtin:agentix' || tool.id === 'tool_inhouse_agentix';
  const isFlowrixTool = tool.actionUrl === 'builtin:flowrix' || tool.id === 'tool_inhouse_flowrix';
  const isKeyRushTool = tool.actionUrl === 'builtin:keyrush' || tool.id === 'tool_inhouse_keyrush';
  const hasCustomHtml = Boolean(String(tool.toolHtmlCode || '').trim());

  // 1. ACCOUNT-REQUIRED GATE (Applies to ALL Free & Paid In-House Tools!)
  if (!state.user) {
    return `
      <section class="pt-28 pb-24">
        <div class="klorix-container max-w-2xl">
          <a href="/tools" class="inline-flex items-center gap-1.5 text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">
            ← Back to KLORIX Tools
          </a>

          <div class="hud-frame mt-5 overflow-hidden rounded-2xl">
            ${
              tool.imageUrl
                ? (() => {
                    const isLogo = tool.id === 'tool_ext_klorix_stock' || tool.id === 'tool_ext_klorix_panel' || /Gemini_Generated_Image_p6i9bkp6i9bkp6i9/i.test(String(tool.imageUrl || ''));
                    return `<div class="relative h-52 w-full overflow-hidden border-b kx-border ${isLogo ? 'bg-gradient-to-br from-white via-sky-50 to-slate-100 p-6 dark:from-[#0b152a] dark:via-[#0d1b36] dark:to-[#081022]' : 'bg-slate-100 dark:bg-[#081024]'}">
                              <img src="${esc(tool.imageUrl)}" alt="${esc(tool.title)}" class="h-full w-full ${isLogo ? 'object-contain' : 'object-cover'}" />
                            </div>`;
                  })()
                : ''
            }
            <div class="p-7 text-center sm:p-10">
              <div class="inline-flex items-center gap-2 rounded-lg border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${
                isFree
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-orange-500/40 bg-orange-500/12 text-orange-700 dark:text-[#FF5500]'
              }">
                <i data-lucide="${isFree ? 'sparkles' : 'lock'}" class="h-3.5 w-3.5"></i>
                <span>${isFree ? 'FREE IN-HOUSE TOOL · ACCOUNT REQUIRED' : `PREMIUM TOOL · ৳${Number(tool.price).toLocaleString()}`}</span>
              </div>

              <h1 class="mt-4 font-display text-2xl font-extrabold kx-text sm:text-3xl">${esc(tool.title)}</h1>
              <p class="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed kx-muted">${esc(tool.description)}</p>

              <div class="kx-card-alt mx-auto mt-6 max-w-md rounded-xl p-4 text-left text-xs">
                <p class="font-bold kx-text">${isFree ? '100% Free Forever, Just Sign In to Unlock' : 'Sign In First to Unlock & Activate'}</p>
                <p class="mt-1 leading-relaxed kx-muted">
                  ${
                    isFree
                      ? 'Create a free KLORIX account with Google in one click to use this tool completely ad-free. No payment or card is ever required.'
                      : 'Sign in with your KLORIX account to purchase and launch this premium tool via KLORIX Wallet, bKash, or Nagad.'
                  }
                </p>
              </div>

              <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  id="btn-tool-signin-gate"
                  data-pending-tool="${esc(tool.id)}"
                  class="chamfer-btn inline-flex items-center gap-2 bg-sky-600 px-7 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]"
                >
                  <i data-lucide="log-in" class="h-4 w-4"></i>
                  <span>${isFree ? 'Sign In / Create Free Account' : 'Sign In with Google'}</span>
                </button>
                <a href="/tools" class="kx-card-alt rounded-lg px-5 py-3 text-xs font-semibold kx-text hover:border-sky-500">
                  Browse All Tools
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // 2. PREMIUM PAYMENT GATE (Signed in, Paid Tool, Not Yet Purchased & Not Admin)
  if (!hasAccess) {
    const deliverables = Array.isArray(tool.deliverables) ? tool.deliverables : [];
    return `
      <section class="pt-28 pb-24">
        <div class="klorix-container max-w-2xl">
          <a href="/tools" class="inline-flex items-center gap-1.5 text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">
            ← Back to KLORIX Tools
          </a>

          <div class="hud-frame mt-5 overflow-hidden rounded-2xl">
            ${
              tool.imageUrl
                ? (() => {
                    const isLogo = tool.id === 'tool_ext_klorix_stock' || tool.id === 'tool_ext_klorix_panel' || /Gemini_Generated_Image_p6i9bkp6i9bkp6i9/i.test(String(tool.imageUrl || ''));
                    return `<div class="relative h-56 w-full overflow-hidden border-b kx-border ${isLogo ? 'bg-gradient-to-br from-white via-sky-50 to-slate-100 p-6 dark:from-[#0b152a] dark:via-[#0d1b36] dark:to-[#081022]' : 'bg-slate-100 dark:bg-[#081024]'}">
                              <img src="${esc(tool.imageUrl)}" alt="${esc(tool.title)}" class="h-full w-full ${isLogo ? 'object-contain' : 'object-cover'}" />
                            </div>`;
                  })()
                : ''
            }
            <div class="p-7 sm:p-10">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <span class="rounded-lg border border-orange-500/40 bg-orange-500/12 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-[#FF5500]">
                  PREMIUM IN-HOUSE TOOL
                </span>
                <span class="font-mono text-2xl font-extrabold text-sky-600 dark:text-[#00D2FF]">
                  ৳${Number(tool.price || 0).toLocaleString()}
                  <span class="text-xs font-medium kx-subtle">/ ${esc(tool.billingUnit || 'Lifetime')}</span>
                </span>
              </div>

              <h1 class="mt-4 font-display text-2xl font-extrabold kx-text sm:text-3xl">${esc(tool.title)}</h1>
              <p class="mt-2.5 text-sm leading-relaxed kx-muted">${esc(tool.description)}</p>

              ${
                deliverables.length
                  ? `<ul class="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                       ${deliverables
                         .map(
                           (d) => `
                         <li class="kx-card-alt flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium kx-text">
                           <i data-lucide="check-circle-2" class="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"></i>
                           <span>${esc(d)}</span>
                         </li>
                       `,
                         )
                         .join('')}
                     </ul>`
                  : ''
              }

              <div class="mt-7 flex flex-wrap items-center gap-3 border-t kx-border pt-6">
                <button
                  type="button"
                  data-order-item="${esc(tool.id)}"
                  class="chamfer-btn bg-orange-600 px-7 py-3 text-sm font-bold text-white hover:bg-orange-500"
                >
                  Unlock &amp; Pay ৳${Number(tool.price || 0).toLocaleString()} →
                </button>
                <button
                  type="button"
                  data-add-cart="${esc(tool.id)}"
                  class="kx-card-alt rounded-lg px-5 py-3 text-xs font-bold kx-text hover:border-sky-500"
                >
                  + Add to Cart
                </button>
              </div>
              <p class="mt-3 text-[11px] kx-subtle">Instant activation via KLORIX Wallet, or pay via bKash / Nagad / Rocket and unlock right after verification.</p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // 3A. BUILT-IN FULL-SCREEN 12-TEMPLATE KLORIX CV & RESUME MAKER STUDIO
  if (isCvMakerTool) {
    return renderCvMakerWorkspaceHtml(state, tool);
  }

  // 3B. BUILT-IN FULL-SCREEN 1-SCREEN KLORIX REELS MAKER STUDIO
  if (isReelsMakerTool) {
    return renderReelsMakerWorkspaceHtml(state, tool);
  }

  // 3B-2. BUILT-IN FULL-SCREEN DYNAMIC ARTISTIC KLORIX QR CODE STUDIO
  if (isQrMakerTool) {
    return renderQrMakerWorkspaceHtml(state, tool);
  }

  // 3B-2b. BUILT-IN ALL-IN-ONE PRIVATE BROWSER KLORIX PDF STUDIO
  if (isPdfStudioTool) {
    return renderPdfStudioWorkspaceHtml(state, tool);
  }

  // 3B-2c. BUILT-IN 100% FREE AI VIDEO EDITOR STUDIO (KLORIX Cutix)
  if (isVideoEditorTool) {
    return renderVideoEditorWorkspaceHtml(state, tool);
  }

  // 3B-2d. BUILT-IN 100% FREE AUTO CAPTION & SUBTITLE GENERATOR (SubFlow)
  if (isCaptionStudioTool) {
    return renderCaptionStudioWorkspaceHtml(state, tool);
  }

  // 3B-2e. BUILT-IN LEAD GENERATOR (LeadPilot - Free for Admin & Official Members, ৳100/24h Day Pass for Clients)
  if (isLeadStudioTool) {
    return renderLeadStudioWorkspaceHtml(state, tool);
  }
  // 3B-2f. BUILT-IN AI BUILDER AGENT (BuildPilot - Free for Admin & Official Members, ৳500/30d Month Pass for Clients)
  if (isAgentStudioTool) {
    return renderAgentStudioWorkspaceHtml(state, tool);
  }

  // 3B-3. BUILT-IN n8n-STYLE FLOWRIX MOTION AI REELS AUTOMATION STUDIO
  if (isFlowrixTool) {
    return renderFlowrixWorkspaceHtml(state, tool);
  }

  // 3C. BUILT-IN LIVE ZERO-API-KEY KLORIX KEYWORD RESEARCH STUDIO
  if (isKeywordTool) {
    return renderKeywordResearchWorkspaceHtml(state, tool);
  }

  // 3D. BUILT-IN INTERACTIVE TYPING SPEED GAME & LIVE RANKING (KeyRush)
  if (isKeyRushTool) {
    return renderKeyRushWorkspaceHtml(state, tool);
  }

  // 4. ADMIN CUSTOM SINGLE-FILE HTML/CSS/JS TOOL WORKSPACE (Securely Sandboxed Iframe)
  if (hasCustomHtml) {
    return `
      <section class="pt-28 pb-20">
        <div class="klorix-container space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <a href="/tools" class="inline-flex items-center gap-1.5 text-xs font-semibold kx-muted hover:text-sky-600 dark:hover:text-[#00D2FF]">
              ← Back to KLORIX Tools
            </a>
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-lg border px-3 py-1 font-mono text-[11px] font-bold uppercase ${
                isFree
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-[#00D2FF]'
              }">
                ${isFree ? 'FREE · IN-HOUSE TOOL' : 'UNLOCKED PREMIUM TOOL'}
              </span>
              <button type="button" id="btn-custom-tool-fullscreen" class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-sky-500">
                <i data-lucide="maximize-2" class="h-3.5 w-3.5"></i>
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          <div id="custom-tool-container" class="kx-card overflow-hidden rounded-2xl">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border px-5 py-4">
              <div class="min-w-0">
                <p class="font-mono text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-[#00D2FF]">${esc(tool.category || 'KLORIX IN-HOUSE TOOL')}</p>
                <h1 class="truncate font-display text-xl font-extrabold kx-text">${esc(tool.title)}</h1>
              </div>
              <p class="max-w-md text-xs kx-muted">${esc(tool.description)}</p>
            </div>
            <iframe
              id="custom-tool-frame"
              data-tool-id="${esc(tool.id)}"
              title="${esc(tool.title)}"
              sandbox="allow-scripts allow-forms allow-downloads allow-modals"
              referrerpolicy="no-referrer"
              class="block min-h-[760px] w-full border-0 bg-white"
            ></iframe>
          </div>
        </div>
      </section>
    `;
  }

  // Fallback for external/other tools
  return `
    <section class="pt-32 pb-24">
      <div class="klorix-container max-w-xl text-center">
        <div class="hud-frame rounded-2xl p-10">
          <h1 class="font-display text-2xl font-extrabold kx-text">${esc(tool.title)}</h1>
          <p class="mt-2 text-sm kx-muted">${esc(tool.description)}</p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            ${
              tool.actionUrl && tool.actionUrl.startsWith('http')
                ? `<a href="${esc(tool.actionUrl)}" target="_blank" rel="noopener noreferrer" class="chamfer-btn bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Open Tool ↗</a>`
                : ''
            }
            <a href="/tools" class="kx-card-alt rounded-lg px-5 py-3 text-xs font-semibold kx-text">← Back to Tools</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

