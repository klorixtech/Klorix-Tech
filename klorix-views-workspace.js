// KLORIX TECH — Client Dashboard (Orders Breakdown, Active Tools, Live Inbox, Member Work Desk),
// Dedicated Settings Page (Light/Dark Theme + Profile Photo + Delete Account), Portfolio Studio & Full Admin Panel

import { DEFAULT_CATALOG, PRIMARY_ADMIN_EMAIL, buildWhatsAppHref, getAuthProviderFlags } from './klorix-firebase.js?v=20261230e';
import { HERO_STAGE_SLOTS, TAHASIN_PORTFOLIO_PRESET, cleanToolPath, esc, initialsOf, isInteractiveInHouseTool, isTahasinProfile, resolveHeroSquadSlots } from './klorix-views-public.js?v=20261230e';

function formatOrderStatusLabel(st) {
  const s = String(st || 'pending').toLowerCase();
  if (s === 'processing') return 'IN PROGRESS';
  if (s === 'delivered') return 'COMPLETED';
  if (s === 'cancelled') return 'CANCELLED';
  return 'PENDING';
}

function statusTone(st) {
  if (st === 'approved' || st === 'completed' || st === 'delivered' || st === 'resolved') {
    return 'text-emerald-600 dark:text-emerald-400';
  }
  if (st === 'rejected' || st === 'cancelled') {
    return 'text-rose-600 dark:text-rose-400';
  }
  if (st === 'processing' || st === 'reviewed') {
    return 'text-sky-600 dark:text-[#00D2FF]';
  }
  return 'text-orange-600 dark:text-[#FF5500]';
}

function slugImageName(label = '', ext = 'webp') {
  const clean = String(label || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${clean || 'klorix-image'}.${ext}`;
}

function describeDataImage(dataUrl = '', label = '') {
  const raw = String(dataUrl || '');
  const mimeMatch = raw.match(/^data:image\/([a-z0-9+.-]+);base64,/i);
  const rawExt = (mimeMatch?.[1] || 'webp').toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt.replace(/[^a-z0-9]/g, '') || 'webp';
  const b64Len = raw.includes(',') ? raw.length - raw.indexOf(',') - 1 : raw.length;
  const kb = Math.max(1, Math.round((b64Len * 0.75) / 1024));
  return { name: slugImageName(label, ext), kb, ext };
}

// Reusable Dual-Mode Image Input (Paste URL OR Upload Image File Directly — hides ugly base64 behind clean preview chip!)
function renderImageField({ id = '', name = '', value = '', placeholder = 'Paste image URL or upload file', alpha = false, compact = false, label = '' }) {
  const inputId = id || `img_${Math.random().toString(36).slice(2, 9)}`;
  const val = String(value || '');
  const isDataUrl = /^data:image\//i.test(val);
  const meta = isDataUrl ? describeDataImage(val, label || id || 'klorix-image') : null;
  return `
    <div class="flex items-center gap-1.5" data-img-field-wrap="${esc(inputId)}" data-img-label="${esc(label || '')}">
      <input
        id="${esc(inputId)}"
        ${name ? `name="${esc(name)}"` : ''}
        type="text"
        value="${esc(val)}"
        placeholder="${esc(placeholder)}"
        class="kx-input w-full min-w-0 rounded-lg ${compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2 text-xs'} ${isDataUrl ? 'hidden' : ''}"
      />
      <div
        data-img-preview="${esc(inputId)}"
        class="${isDataUrl ? 'flex' : 'hidden'} min-w-0 flex-1 items-center gap-2 rounded-lg border kx-border bg-white px-2 py-1 dark:bg-[#0D162B]"
      >
        <img
          data-img-thumb
          src="${isDataUrl ? esc(val) : ''}"
          alt="${esc(meta?.name || 'Uploaded image')}"
          class="${compact ? 'h-6 w-6' : 'h-7 w-7'} shrink-0 rounded border kx-border bg-slate-100 object-cover dark:bg-slate-900"
        />
        <div class="min-w-0 flex-1 leading-tight">
          <p data-img-name class="truncate font-mono text-[11px] font-semibold kx-text">${meta ? esc(meta.name) : ''}</p>
          <p data-img-meta class="truncate text-[10px] kx-subtle">${meta ? `${meta.kb} KB · Uploaded` : ''}</p>
        </div>
        <button
          type="button"
          data-img-clear="${esc(inputId)}"
          title="Remove uploaded image or switch to URL"
          class="shrink-0 rounded-md px-1.5 py-1 text-xs font-bold text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
        >×</button>
      </div>
      <label
        class="kx-card-alt inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-sky-600 transition-colors hover:border-sky-500 dark:text-[#00D2FF]"
        title="Upload image from device"
      >
        <i data-lucide="upload" class="h-3.5 w-3.5"></i>
        <span class="hidden sm:inline">Upload</span>
        <input
          type="file"
          accept="image/*"
          data-upload-target="${esc(inputId)}"
          data-upload-alpha="${alpha ? '1' : '0'}"
          class="hidden"
        />
      </label>
    </div>
  `;
}

// Reusable Theme Switcher Cards
function renderThemeSwitcherCards(theme) {
  const isDark = theme === 'dark';
  return `
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button
        type="button"
        data-set-theme="light"
        class="flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
          !isDark
            ? 'border-sky-600 bg-sky-500/10 ring-1 ring-sky-600/30'
            : 'kx-card-alt hover:border-sky-500/60'
        }"
      >
        <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sky-600 shadow-sm border border-slate-200">
          <i data-lucide="sun" class="h-4 w-4"></i>
        </span>
        <div>
          <p class="font-display text-sm font-bold kx-text">Light Professional ${!isDark ? '· Active' : ''}</p>
          <p class="mt-0.5 text-xs kx-muted">Crisp daylight agency interface with soft circuit aesthetics.</p>
        </div>
      </button>

      <button
        type="button"
        data-set-theme="dark"
        class="flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
          isDark
            ? 'border-[#00D2FF] bg-[#00D2FF]/12 ring-1 ring-[#00D2FF]/30'
            : 'kx-card-alt hover:border-sky-500/60'
        }"
      >
        <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B132B] text-[#00D2FF] border border-sky-400/30">
          <i data-lucide="moon" class="h-4 w-4"></i>
        </span>
        <div>
          <p class="font-display text-sm font-bold kx-text">Deep-Tech Dark ${isDark ? '· Active' : ''}</p>
          <p class="mt-0.5 text-xs kx-muted">Sapphire navy night mode with glowing cyan &amp; orange accents.</p>
        </div>
      </button>
    </div>
  `;
}

// ==================== 0. COMPREHENSIVE 4-TAB SETTINGS HUB (/settings) ====================
export function renderSettingsPage(state) {
  const { user, userAccount, isAdmin, ownMember, theme, accentColor, circuitMode, settingsTab, deleteConfirmOpen, siteConfig } = state;
  const activeTab = user ? settingsTab || 'profile' : 'customization';
  const isApprovedMember = Boolean(ownMember && ownMember.status === 'approved');
  const isCoreMember = isApprovedMember && ownMember.memberTier !== 'community';
  const isCommunityMember = isApprovedMember && ownMember.memberTier === 'community';
  const canCustomizePortfolio = Boolean(isAdmin || (isApprovedMember && ownMember.canCustomize !== false));

  const avatarSrc = userAccount?.photoUrl || ownMember?.avatarUrl || user?.photoURL || '';
  const displayName = userAccount?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Client';
  const currentAccent = accentColor || userAccount?.accentColor || 'cyan';
  const currentCircuit = circuitMode || userAccount?.circuitMode || 'animated';
  const notifyOrders = userAccount?.notifyOrders !== false;
  const notifyInbox = userAccount?.notifyInbox !== false;
  const notifyNews = userAccount?.notifyNews !== false;

  const roleBadge = isAdmin
    ? 'Administrator'
    : isCoreMember
      ? `Core Member · ${ownMember.roleTitle}`
      : isCommunityMember
        ? `KLORIX Network · ${ownMember.roleTitle}`
        : 'Client Account';

  const navItem = (id, icon, label, sub, danger = false) => {
    const active = activeTab === id;
    return `
      <button
        type="button"
        data-settings-tab="${id}"
        class="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
          active
            ? danger
              ? 'border-rose-500/60 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              : 'border-sky-500/60 bg-sky-500/10 text-sky-700 dark:border-[#00D2FF]/60 dark:bg-[#00D2FF]/12 dark:text-white'
            : 'kx-card-alt border-transparent kx-muted hover:border-sky-500/40 hover:text-sky-600 dark:hover:text-white'
        }"
      >
        <i data-lucide="${icon}" class="h-4 w-4 shrink-0"></i>
        <div class="min-w-0">
          <p class="font-display text-xs font-bold">${label}</p>
          <p class="truncate text-[11px] opacity-75">${sub}</p>
        </div>
      </button>
    `;
  };

  let tabContent = '';

  if (activeTab === 'profile') {
    if (!user) {
      tabContent = `
        <div class="kx-card rounded-2xl p-8 text-center">
          <h2 class="font-display text-xl font-bold kx-text">Sign In to Edit Your Profile</h2>
          <p class="mx-auto mt-2 max-w-md text-sm kx-muted">Sign in with your email &amp; password or Google to update your display name, profile photo, contact info, headline, and bio.</p>
          <button type="button" data-action="signin" class="chamfer-btn mt-5 bg-sky-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
            Sign In / Create Account
          </button>
        </div>
      `;
    } else {
      const portfolioShareUrl = ownMember
        ? `${window.location.origin}/portfolio/${encodeURIComponent(ownMember.portfolioSlug)}`
        : '';
      tabContent = `
        <form id="settings-profile-form" class="kx-card rounded-2xl p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b kx-border pb-5">
            <div class="flex items-center gap-4">
              <div class="kx-card-alt flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border kx-border">
                ${
                  avatarSrc
                    ? `<img src="${esc(avatarSrc)}" alt="${esc(displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                    : `<i data-lucide="user" class="h-7 w-7 kx-subtle"></i>`
                }
              </div>
              <div class="min-w-0">
                <p class="truncate font-display text-lg font-bold kx-text">${esc(displayName)}</p>
                <p class="truncate font-mono text-xs kx-subtle">${esc(user.email)}</p>
                <p class="mt-0.5 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">${esc(roleBadge)}</p>
              </div>
            </div>
            ${
              canCustomizePortfolio
                ? `<a href="/studio" class="chamfer-btn bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500">Open Portfolio Studio →</a>`
                : ''
            }
          </div>

          <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-medium kx-muted">Display Name</label>
              <input id="sp-name" type="text" required maxlength="80" value="${esc(displayName)}" class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Phone / WhatsApp</label>
              <input id="sp-phone" type="text" maxlength="40" value="${esc(userAccount?.phone || ownMember?.publicPhone || '')}" placeholder="+880 1XXX-XXXXXX" class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Location / City</label>
              <input id="sp-location" type="text" maxlength="100" value="${esc(userAccount?.location || ownMember?.location || '')}" placeholder="Dhaka, Bangladesh" class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Headline / Role</label>
              <input id="sp-headline" type="text" maxlength="100" value="${esc(userAccount?.headline || ownMember?.roleTitle || '')}" placeholder="e.g. Digital Marketer · Graphic Designer" class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium kx-muted">Profile Photo (Upload File or Paste URL)</label>
              <div class="mt-1.5">
                ${renderImageField({ id: 'sp-photo', value: avatarSrc, placeholder: 'https://... or click Upload', alpha: true })}
              </div>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium kx-muted">Short Bio</label>
              <textarea id="sp-bio" rows="3" maxlength="500" placeholder="Tell clients or teammates a bit about yourself..." class="kx-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm">${esc(userAccount?.bio || ownMember?.bio || '')}</textarea>
            </div>
          </div>

          ${
            portfolioShareUrl && canCustomizePortfolio
              ? `<div class="kx-card-alt mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-xs">
                  <div class="min-w-0">
                    <span class="block text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-[#FF5500]">Your Shareable Portfolio Link</span>
                    <span class="mt-0.5 block truncate font-mono kx-text">${esc(portfolioShareUrl)}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <button type="button" data-copy-text="${esc(portfolioShareUrl)}" class="kx-card rounded-lg px-3 py-1.5 text-xs font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy Link</button>
                    <a href="/portfolio/${esc(ownMember.portfolioSlug)}" class="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">View Live</a>
                  </div>
                </div>`
              : ''
          }

          <div id="sp-feedback" class="mt-4 hidden rounded-xl border px-4 py-2.5 text-xs font-medium"></div>

          <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-5">
            <span class="text-xs kx-subtle">Saved securely to your KLORIX account profile.</span>
            <button type="submit" class="chamfer-btn bg-sky-600 px-7 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Save Profile Changes
            </button>
          </div>
        </form>
      `;
    }
  } else if (activeTab === 'customization') {
    const accents = [
      { id: 'cyan', label: 'Cyan Tech', swatch: '#0284c7', desc: 'Signature KLORIX blue-cyan' },
      { id: 'indigo', label: 'Indigo Pro', swatch: '#4f46e5', desc: 'Deep royal indigo glow' },
      { id: 'emerald', label: 'Emerald Matrix', swatch: '#059669', desc: 'Clean circuit emerald' },
      { id: 'orange', label: 'Solar Orange', swatch: '#ea580c', desc: 'High-contrast orange pulse' },
    ];
    const circuitModes = [
      { id: 'animated', label: 'Live Circuit Signals', desc: 'Animated high-tech signal pulses moving across PCB nodes' },
      { id: 'static', label: 'Static Circuit Grid', desc: 'Subtle architectural circuit paths without motion' },
      { id: 'off', label: 'Minimal Clean', desc: 'Hide circuit background completely for minimal focus' },
    ];

    tabContent = `
      <form id="settings-customization-form" class="space-y-6">
        <div class="kx-card rounded-2xl p-6 sm:p-7">
          <h2 class="font-display text-lg font-bold kx-text">Interface Theme</h2>
          <p class="mt-1 text-xs kx-muted">Switch between Light Professional and Deep-Tech Dark mode anytime.</p>
          <div class="mt-4">${renderThemeSwitcherCards(theme)}</div>
        </div>

        <div class="kx-card rounded-2xl p-6 sm:p-7">
          <h2 class="font-display text-lg font-bold kx-text">Accent Color &amp; Signal Palette</h2>
          <p class="mt-1 text-xs kx-muted">Personalize your circuit glow and highlight color across KLORIX.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            ${accents
              .map(
                (a) => `
              <button
                type="button"
                data-set-accent="${a.id}"
                class="flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  currentAccent === a.id
                    ? 'border-sky-600 bg-sky-500/10 ring-1 ring-sky-500/30 dark:border-[#00D2FF]'
                    : 'kx-card-alt hover:border-sky-500/50'
                }"
              >
                <span class="h-7 w-7 shrink-0 rounded-lg shadow-sm" style="background:${a.swatch};"></span>
                <div class="min-w-0">
                  <p class="font-display text-xs font-bold kx-text">${a.label}</p>
                  <p class="truncate text-[11px] kx-subtle">${a.desc}</p>
                </div>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>

        <div class="kx-card rounded-2xl p-6 sm:p-7">
          <h2 class="font-display text-lg font-bold kx-text">High-Tech Circuit Signal Background</h2>
          <p class="mt-1 text-xs kx-muted">Control the live PCB signal animation running behind the interface.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            ${circuitModes
              .map(
                (cm) => `
              <button
                type="button"
                data-set-circuit="${cm.id}"
                class="rounded-xl border p-4 text-left transition-all ${
                  currentCircuit === cm.id
                    ? 'border-sky-600 bg-sky-500/10 ring-1 ring-sky-500/30 dark:border-[#00D2FF]'
                    : 'kx-card-alt hover:border-sky-500/50'
                }"
              >
                <p class="font-display text-xs font-bold kx-text">${cm.label}${currentCircuit === cm.id ? ' · Active' : ''}</p>
                <p class="mt-1 text-[11px] leading-relaxed kx-muted">${cm.desc}</p>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>

        ${
          user
            ? `<div class="kx-card rounded-2xl p-6 sm:p-7">
                <h2 class="font-display text-lg font-bold kx-text">Notification Preferences</h2>
                <p class="mt-1 text-xs kx-muted">Choose which workspace updates you want prioritized in your Dashboard.</p>
                <div class="mt-4 space-y-3">
                  <label class="kx-card-alt flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
                    <div>
                      <p class="font-semibold kx-text">Order &amp; Payment Status Updates</p>
                      <p class="kx-subtle">Alerts when Admin confirms your bKash/Nagad payment or delivers an order.</p>
                    </div>
                    <input id="sc-not-orders" type="checkbox" ${notifyOrders ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                  </label>
                  <label class="kx-card-alt flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
                    <div>
                      <p class="font-semibold kx-text">Inbox &amp; Desk Replies</p>
                      <p class="kx-subtle">Updates when KLORIX Admins or Core Specialists reply to your brief.</p>
                    </div>
                    <input id="sc-not-inbox" type="checkbox" ${notifyInbox ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                  </label>
                  <label class="kx-card-alt flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
                    <div>
                      <p class="font-semibold kx-text">New Tools &amp; Product Announcements</p>
                      <p class="kx-subtle">Feature launches, Canva/AI Pro offers, and KLORIX community notices.</p>
                    </div>
                    <input id="sc-not-news" type="checkbox" ${notifyNews ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                  </label>
                </div>

                <div id="scust-feedback" class="mt-4 hidden rounded-xl border px-4 py-2.5 text-xs font-medium"></div>
                <div class="mt-5 flex justify-end">
                  <button type="submit" class="chamfer-btn bg-sky-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                    Save Preferences to Account
                  </button>
                </div>
              </div>`
            : ''
        }
      </form>
    `;
  } else if (activeTab === 'security') {
    if (!user) {
      tabContent = `
        <div class="kx-card rounded-2xl p-8 text-center">
          <h2 class="font-display text-xl font-bold kx-text">Sign In to View Account &amp; Security</h2>
          <p class="mx-auto mt-2 max-w-md text-sm kx-muted">Access your verified membership tier, export your account data, or manage your session.</p>
          <button type="button" data-action="signin" class="chamfer-btn mt-5 bg-sky-600 px-6 py-2.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Sign In / Create Account</button>
        </div>
      `;
    } else {
      const { hasGoogle, hasPassword } = getAuthProviderFlags(user);
      const providerLabel =
        hasGoogle && hasPassword
          ? 'Google + Email & Password'
          : hasGoogle
            ? 'Google Verified'
            : 'Email & Password';
      const isEmailVerified = Boolean(user.emailVerified || hasGoogle);
      tabContent = `
        <div class="space-y-6">
          <div id="settings-toast" class="hidden rounded-xl border px-4 py-3 text-xs font-semibold"></div>

          ${
            !isEmailVerified
              ? `<div class="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-5 text-xs leading-relaxed text-amber-900 dark:text-amber-100">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p class="font-display text-sm font-bold">Email Verification Pending</p>
                      <p class="mt-1 opacity-90">Please check your inbox/spam to verify <strong>${esc(user.email)}</strong>, or connect your Google account below to verify immediately.</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                      <button type="button" id="btn-resend-verify" class="rounded-lg border border-amber-600/40 bg-white px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-50 dark:bg-[#0b132b] dark:text-amber-200">
                        Resend Verification Email
                      </button>
                    </div>
                  </div>
                </div>`
              : ''
          }

          <div class="kx-card rounded-2xl p-6 sm:p-7">
            <h2 class="font-display text-lg font-bold kx-text">Account Identity &amp; Access Summary</h2>
            <div class="mt-5 space-y-3 text-sm">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-3">
                <span class="kx-muted">Email Address</span>
                <span class="font-mono font-semibold kx-text">${esc(user.email)}</span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-3">
                <span class="kx-muted">Sign-In Methods</span>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-semibold ${hasGoogle ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-[#00D2FF]'}">${esc(providerLabel)}</span>
                  ${
                    !hasGoogle
                      ? `<button type="button" id="btn-link-google" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-[11px] font-bold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">
                          Connect Google Account
                        </button>`
                      : ''
                  }
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-3">
                <span class="kx-muted">Membership Tier</span>
                <span class="font-semibold text-sky-600 dark:text-[#00D2FF]">${esc(roleBadge)}</span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-3">
                <span class="kx-muted">Portfolio Studio Access</span>
                <span class="font-semibold ${canCustomizePortfolio ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">${canCustomizePortfolio ? 'Enabled (Shareable Link Active)' : 'Not Assigned Yet'}</span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 pb-1">
                <span class="kx-muted">Account UID</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs kx-subtle">${esc(user.uid)}</span>
                  <button type="button" data-copy-text="${esc(user.uid)}" class="kx-card-alt rounded-md px-2.5 py-1 text-[11px] font-semibold text-sky-600 dark:text-[#00D2FF]">Copy</button>
                </div>
              </div>
            </div>
          </div>

          <div class="kx-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <h3 class="font-display text-base font-bold kx-text">Export My Account Data</h3>
              <p class="mt-1 text-xs kx-muted">Download a portable JSON copy of your profile, wallet summary, orders, and portfolio settings.</p>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <button type="button" id="btn-export-my-data" class="kx-card-alt rounded-lg px-4 py-2.5 text-xs font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">
                Download JSON Backup
              </button>
              <button type="button" id="btn-signout-action" class="rounded-lg border border-rose-500/40 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-500/10 dark:text-rose-300">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      `;
    }
  } else if (activeTab === 'danger') {
    tabContent = user
      ? `
        <div class="rounded-2xl border border-rose-500/40 bg-rose-500/5 p-6 sm:p-8">
          <h2 class="font-display text-xl font-bold text-rose-600 dark:text-rose-300">Danger Zone · Permanently Delete Account</h2>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed kx-muted">
            Deleting your account permanently removes your KLORIX profile, wallet record, and any public member or network portfolio page linked to <strong class="kx-text">${esc(user.email)}</strong>. Clients, Network members, and Core Members can delete their own account at any time.
          </p>
          ${
            deleteConfirmOpen
              ? `<div class="kx-card mt-6 max-w-lg rounded-xl border-rose-500/50 p-5">
                  <p class="text-xs font-bold text-rose-600 dark:text-rose-200">Confirm permanent deletion? This action cannot be reversed.</p>
                  <div class="mt-4 flex flex-wrap gap-2.5">
                    <button type="button" id="btn-confirm-delete-account" class="rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-500">Yes, Delete Permanently</button>
                    <button type="button" id="btn-cancel-delete-account" class="kx-card-alt rounded-lg px-4 py-2.5 text-xs font-semibold kx-text">Cancel</button>
                  </div>
                </div>`
              : `<button type="button" id="btn-open-delete-account" class="mt-6 rounded-lg border border-rose-500/50 bg-rose-500/10 px-5 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:text-rose-200">
                  Delete My Account
                </button>`
          }
          <div id="delete-account-feedback" class="mt-3 hidden text-xs text-rose-600 dark:text-rose-300"></div>
        </div>
      `
      : `<div class="kx-card rounded-2xl p-8 text-center">
          <p class="text-sm kx-muted">Sign in first to manage account deletion.</p>
          <button type="button" data-action="signin" class="chamfer-btn mt-4 bg-sky-600 px-6 py-2.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Sign In / Create Account</button>
        </div>`;
  }

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-5">
          <div>
            <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">ACCOUNT &amp; PREFERENCES</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text sm:text-4xl">Settings Hub</h1>
            <p class="mt-1 text-sm kx-muted">Manage your profile details, theme &amp; circuit customization, account security, or account removal.</p>
          </div>
          ${
            user
              ? `<a href="/dashboard" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text hover:border-sky-500">← Back to Dashboard</a>`
              : `<span class="text-xs kx-subtle">${esc(siteConfig?.domain || 'klorixtech.com')}</span>`
          }
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside class="space-y-2 lg:col-span-3">
            ${
              user
                ? `${navItem('profile', 'user', 'Profile', 'Name, photo, phone & bio')}
                   ${navItem('customization', 'sliders', 'Account Customization', 'Theme, accent, circuit & alerts')}
                   ${navItem('security', 'shield-check', 'Account & Security', 'Role, tier, UID & JSON export')}
                   ${navItem('danger', 'trash-2', 'Delete Account', 'Permanent account removal', true)}`
                : `${navItem('customization', 'sliders', 'Appearance & Theme', 'Light/Dark mode, accent & circuit')}
                   <div class="kx-card mt-3 rounded-xl p-4 text-xs">
                     <p class="font-display font-bold kx-text">Account Settings Locked</p>
                     <p class="mt-1 leading-relaxed kx-muted">Sign in or create an account to manage your Profile, Wallet, Orders, Security, and Portfolio.</p>
                     <button type="button" data-action="signin" class="chamfer-btn mt-3 w-full bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                       Sign In / Create Account
                     </button>
                   </div>`
            }
          </aside>

          <div class="lg:col-span-9">
            ${tabContent}
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== 1. CLIENT DASHBOARD (KPIs, Active Tools, Orders, Inbox, Member Work Desk) ====================
export function renderDashboardView(state) {
  const {
    user,
    isAdmin,
    wallet,
    orders,
    transactions,
    ownMember,
    inquiries,
    teamOrders,
    teamInquiries,
    catalog,
    dashTab,
    theme,
    deleteConfirmOpen,
  } = state;

  if (!user) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Sign In to Access Your Dashboard</h1>
            <p class="mt-2 text-sm kx-muted">View your wallet balance, active tools, orders, inbox replies, portfolio studio, and account settings.</p>
            <button type="button" data-action="signin" class="chamfer-btn mt-6 bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Sign In / Create Account
            </button>
          </div>
        </div>
      </section>
    `;
  }

  const activeToolsOrders = orders.filter((o) => o.itemType === 'tool' && o.status !== 'cancelled');
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const activeOrders = orders.filter((o) => o.status === 'processing');
  const completedOrders = orders.filter((o) => o.status === 'delivered');

  const activeTab = isAdmin && dashTab === 'recharge' ? 'overview' : dashTab || 'overview';
  const isApprovedMember = Boolean(ownMember && ownMember.status === 'approved');
  const isCoreMember = isApprovedMember && ownMember.memberTier !== 'community';
  const isCommunityMember = isApprovedMember && ownMember.memberTier === 'community';
  const canCustomizePortfolio = Boolean(isAdmin || (isApprovedMember && ownMember.canCustomize !== false));
  const canWorkDesk = Boolean(isCoreMember || isAdmin);
  const firstName = (state.userAccount?.displayName || user.displayName || user.email?.split('@')[0] || 'Client').split(' ')[0];
  const shareUrl = ownMember
    ? `${window.location.origin}/portfolio/${encodeURIComponent(ownMember.portfolioSlug)}`
    : '';

  const tabBtn = (id, label) => `
    <button type="button" data-dash-tab="${id}" class="whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
      activeTab === id
        ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]'
        : 'kx-muted hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-white'
    }">${label}</button>
  `;

  let bodyHtml = '';

  if (activeTab === 'overview') {
    const totalAdded = Number(wallet?.totalDeposited || 0);
    const orderSpendSum = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.amountPaid || 0), 0);
    const totalSpent = Math.max(Number(wallet?.totalSpent || 0), orderSpendSum);

    bodyHtml = `
      <!-- 5-Metric Dashboard Financial & Order KPI Strip -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-5">
        ${
          isAdmin
            ? `<div class="hud-frame col-span-2 rounded-xl p-5 lg:col-span-1">
                <p class="text-xs kx-subtle">Access Tier</p>
                <p class="mt-1.5 font-display text-xl font-extrabold text-orange-600 dark:text-[#FF5500]">Admin · Free</p>
                <a href="/admin" class="mt-2.5 inline-block text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Control Panel →</a>
              </div>`
            : `<div class="hud-frame col-span-2 rounded-xl p-5 lg:col-span-1">
                <p class="text-xs kx-subtle">Wallet Balance</p>
                <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">৳${Number(wallet?.balance || 0).toLocaleString()}</p>
                <button type="button" data-dash-tab="recharge" class="mt-2.5 text-xs font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">+ Add Money →</button>
              </div>`
        }
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Total Added</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">৳${totalAdded.toLocaleString()}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">Deposited to wallet</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Total Spent</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">৳${totalSpent.toLocaleString()}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">Across ${orders.length} order${orders.length === 1 ? '' : 's'}</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Pending / Active</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">${pendingOrders.length + activeOrders.length}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">${pendingOrders.length} pending · ${activeOrders.length} processing</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Delivered Orders</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">${completedOrders.length}</p>
          <button type="button" data-dash-tab="orders" class="mt-2.5 text-[11px] font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Open Deliveries →</button>
        </div>
      </div>

      ${
        canCustomizePortfolio
          ? `
        <!-- Portfolio Creator & Shareable Link Card (For Core Members, Network Community & Admin-Approved Users) -->
        <div class="hud-frame mt-6 flex flex-col justify-between gap-4 rounded-2xl p-6 lg:flex-row lg:items-center">
          <div class="min-w-0">
            <p class="text-xs font-bold tracking-[0.18em] text-orange-600 dark:text-[#FF5500]">
              ${isCommunityMember ? 'KLORIX NETWORK PORTFOLIO' : isCoreMember ? 'KLORIX CORE MEMBER PORTFOLIO' : 'PORTFOLIO STUDIO ENABLED'}
            </p>
            <h2 class="mt-1 font-display text-lg font-bold kx-text">
              ${ownMember ? `${esc(ownMember.displayName)} — ${esc(ownMember.roleTitle)}` : 'Build & Publish Your Personal Portfolio'}
            </h2>
            ${
              shareUrl
                ? `<p class="mt-1 truncate font-mono text-xs kx-muted">Shareable Link: <span class="kx-text">${esc(shareUrl)}</span></p>`
                : `<p class="mt-1 text-xs kx-muted">Customize your bio, skills, project showcase, and get a public shareable link.</p>`
            }
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            ${
              shareUrl
                ? `<button type="button" data-copy-text="${esc(shareUrl)}" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy Share Link</button>
                   <a href="/portfolio/${esc(ownMember.portfolioSlug)}" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text hover:border-orange-500">View Live Page ↗</a>`
                : ''
            }
            <a href="/studio" class="chamfer-btn bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">
              Customize Portfolio →
            </a>
          </div>
        </div>
      `
          : ''
      }

      <!-- Active Tools Section -->
      <div class="kx-card mt-8 rounded-2xl p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
          <div>
            <h2 class="font-display text-lg font-bold kx-text">Active Tools &amp; Subscriptions</h2>
            <p class="text-xs kx-muted">In-house tools you activated appear here ready to launch.</p>
          </div>
          <a href="/tools" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Browse More Tools →</a>
        </div>
        ${
          activeToolsOrders.length
            ? `<div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                ${activeToolsOrders
                  .map((o) => {
                    const matched = catalog.find((c) => c.id === o.serviceId);
                    const url = matched?.actionUrl || '';
                    const launchBtn =
                      matched && isInteractiveInHouseTool(matched)
                        ? `<a href="${cleanToolPath(matched.id)}" class="chamfer-btn bg-sky-600 px-4 py-1.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Launch Tool →</a>`
                        : url === 'builtin:qr'
                          ? `<button type="button" data-launch-builtin="${esc(url)}" class="chamfer-btn bg-sky-600 px-4 py-1.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Launch Tool</button>`
                          : url && url.startsWith('http')
                            ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="chamfer-btn bg-sky-600 px-4 py-1.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Open Tool ↗</a>`
                            : `<span class="text-xs font-semibold uppercase ${statusTone(o.status)}">${esc(o.status)}</span>`;
                    return `
                      <div class="kx-card-alt flex items-center justify-between gap-4 rounded-xl p-4">
                        <div>
                          <p class="font-display text-sm font-bold kx-text">${esc(o.serviceTitle)}</p>
                          <p class="mt-0.5 text-xs kx-muted">${esc(o.requirements || 'Active Plan')} · <span class="${statusTone(o.status)} font-semibold uppercase">${esc(o.status)}</span></p>
                        </div>
                        ${launchBtn}
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : `<p class="mt-4 text-sm kx-muted">No active tools yet. Visit the <a href="/tools" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Tools page</a> to activate your first tool.</p>`
        }
      </div>

      <!-- Quick Catalog Shortcuts -->
      <div class="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <a href="/services" class="kx-card rounded-xl p-5 transition-colors hover:border-sky-500">
          <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Services</p>
          <p class="mt-1 font-display text-base font-bold kx-text">Order Agency Services</p>
          <p class="mt-1 text-xs kx-muted">Digital Marketing, Graphic Design, Video Editing</p>
        </a>
        <a href="/tools" class="kx-card rounded-xl p-5 transition-colors hover:border-orange-500">
          <p class="text-xs font-semibold text-orange-600 dark:text-[#FF5500]">Tools</p>
          <p class="mt-1 font-display text-base font-bold kx-text">Premium &amp; In-House Tools</p>
          <p class="mt-1 text-xs kx-muted">Activate tools with Wallet or bKash/Nagad</p>
        </a>
        <a href="/products" class="kx-card rounded-xl p-5 transition-colors hover:border-sky-500">
          <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Digital Products</p>
          <p class="mt-1 font-display text-base font-bold kx-text">Canva, AI Pro &amp; Software</p>
          <p class="mt-1 text-xs kx-muted">Browse full store with Cart &amp; instant checkout</p>
        </a>
      </div>
    `;
  } else if (activeTab === 'orders') {
    bodyHtml = `
      <div class="kx-card rounded-2xl p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
          <div>
            <h2 class="font-display text-xl font-bold kx-text">My Orders &amp; Deliveries (${orders.length})</h2>
            <p class="text-xs kx-muted">Click any order to view delivered account credentials, license keys, Admin instructions, or delivery screenshots.</p>
          </div>
          <a href="/products" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">+ Order New Product</a>
        </div>
        ${
          orders.length
            ? `<div class="mt-4 space-y-3">
                ${orders
                  .map((o) => {
                    const isFreeOrder = Number(o.amountPaid || 0) === 0 && String(o.paymentMethod || '') === 'Free Order (৳0)';
                    const isFreePending = isFreeOrder && o.status === 'pending';
                    const hasDelivery = Boolean(
                      (o.deliveryCredentials && o.deliveryCredentials.trim()) ||
                        (o.deliveryNote && o.deliveryNote.trim()) ||
                        (o.deliveryImageUrl && o.deliveryImageUrl.trim()) ||
                        (o.deliveryFileUrl && o.deliveryFileUrl.trim()) ||
                        o.status === 'delivered',
                    );
                    const createdMs = o.createdAt?.toMillis
                      ? o.createdAt.toMillis()
                      : typeof o.createdAt?.seconds === 'number'
                        ? o.createdAt.seconds * 1000
                        : 0;
                    const remSec = createdMs ? Math.max(0, Math.ceil((createdMs + 90000 - Date.now()) / 1000)) : 90;
                    const mm = Math.floor(remSec / 60);
                    const ss = String(remSec % 60).padStart(2, '0');
                    return `
                  <div
                    role="button"
                    tabindex="0"
                    data-open-order="${esc(o.id)}"
                    class="kx-card-alt group flex cursor-pointer flex-col justify-between gap-3 rounded-xl p-4 transition-all hover:border-sky-500/60 sm:flex-row sm:items-center"
                  >
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2 text-xs font-medium kx-subtle">
                        <span>${esc(o.itemType.toUpperCase())} · #${esc(o.id.slice(0, 12))}</span>
                        ${o.paymentMethod ? `<span>· ${esc(o.paymentMethod)}</span>` : ''}
                        ${o.transactionId && o.paymentMethod !== 'KLORIX Wallet' && !isFreeOrder ? `<span>(Trx: <span class="font-mono">${esc(o.transactionId)}</span>)</span>` : ''}
                        ${
                          hasDelivery
                            ? `<span class="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">${isFreeOrder ? 'Active · Ready' : 'Delivery Ready'}</span>`
                            : isFreePending
                              ? `<span data-free-order-countdown="${esc(o.id)}" data-created-ms="${createdMs}" class="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">${remSec > 0 ? `Activating in ${mm}:${ss}` : 'Activating...'}</span>`
                              : ''
                        }
                      </div>
                      <h3 class="mt-1 font-display text-base font-bold kx-text group-hover:text-sky-600 dark:group-hover:text-[#00D2FF]">${esc(o.serviceTitle)}</h3>
                      <p class="mt-1 line-clamp-1 text-xs kx-muted">${esc(o.requirements || 'Standard delivery')}</p>
                      ${
                        o.assignedMemberName
                          ? `<p class="mt-1 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Assigned Specialist: ${esc(o.assignedMemberName)}</p>`
                          : ''
                      }
                    </div>
                    <div class="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <div class="text-left sm:text-right">
                        <p class="font-mono text-base font-bold tabular-nums ${isFreeOrder ? 'text-emerald-600 dark:text-emerald-400' : 'kx-text'}">${isFreeOrder ? 'FREE (৳0)' : `৳${Number(o.amountPaid || 0).toLocaleString()}`}</p>
                        <p class="mt-0.5 font-mono text-xs font-bold uppercase ${statusTone(o.status)}">${esc(isFreeOrder && o.status === 'delivered' ? 'Active' : formatOrderStatusLabel(o.status))}</p>
                      </div>
                      <span class="rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                        hasDelivery
                          ? 'bg-emerald-600 text-white group-hover:bg-emerald-500'
                          : 'kx-card text-sky-600 dark:text-[#00D2FF]'
                      }">
                        ${hasDelivery ? (o.deliveryFileUrl ? 'Download Template →' : 'Open Delivery & Files →') : 'View Details →'}
                      </span>
                    </div>
                  </div>
                `;
                  })
                  .join('')}
              </div>`
            : `<p class="mt-6 text-sm kx-muted">You haven't placed any orders yet. Explore <a href="/services" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Services</a>, <a href="/tools" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Tools</a>, or <a href="/products" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Digital Products</a>.</p>`
        }
      </div>
    `;
  } else if (activeTab === 'inbox') {
    bodyHtml = `
      ${
        isAdmin
          ? `<div class="kx-card mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border-orange-500/35 bg-orange-500/5 p-4 text-xs">
              <p class="kx-text"><strong>Admin Notice:</strong> All public website contact messages and client inquiries appear inside <strong>Admin Control Panel → Inbox</strong>.</p>
              <a href="/admin" class="rounded-lg bg-orange-600 px-3.5 py-1.5 font-bold text-white hover:bg-orange-500">Open Admin Panel →</a>
            </div>`
          : ''
      }
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form id="dash-inbox-send-form" class="hud-frame rounded-2xl p-6 lg:col-span-5">
          <h2 class="font-display text-lg font-bold kx-text">Message KLORIX Desk</h2>
          <p class="mt-1 text-xs kx-muted">Send a direct message, order question, or project brief. Replies from Admin or KLORIX Members appear right in your Inbox.</p>
          <div class="mt-4 space-y-3.5">
            <div>
              <label class="block text-xs font-medium kx-muted">Topic / Service</label>
              <select id="di-topic" class="kx-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm">
                <option value="Order Support">Order Support</option>
                <option value="Digital Marketing">Digital Marketing</option>
                <option value="Graphic Design">Graphic Design</option>
                <option value="Video Editing">Video Editing</option>
                <option value="Tools & Products">Tools &amp; Products</option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Your Message</label>
              <textarea id="di-message" rows="4" required minlength="5" maxlength="1400" placeholder="Write your message..." class="kx-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"></textarea>
            </div>
          </div>
          <div id="di-feedback" class="mt-3 hidden rounded-xl border px-4 py-2.5 text-xs font-medium"></div>
          <button type="submit" class="chamfer-btn mt-4 w-full bg-sky-600 py-3 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
            Send to Inbox
          </button>
        </form>

        <div class="kx-card rounded-2xl p-6 lg:col-span-7">
          <h3 class="font-display text-lg font-bold kx-text">My Inbox &amp; Team Replies (${(inquiries || []).length})</h3>
          <div class="mt-4 space-y-3 max-h-[500px] overflow-y-auto pr-1">
            ${
              inquiries && inquiries.length
                ? inquiries
                    .map(
                      (inq) => `
                  <div class="kx-card-alt rounded-xl p-4 text-xs">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-bold text-sky-600 dark:text-[#00D2FF]">${esc(inq.serviceType)}</span>
                      <span class="font-mono font-bold uppercase ${statusTone(inq.status)}">${esc(inq.status)}</span>
                    </div>
                    <p class="mt-2 leading-relaxed kx-text">${esc(inq.message)}</p>
                    ${
                      inq.adminReply
                        ? `<div class="mt-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3">
                            <p class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Reply from ${esc(inq.repliedBy || 'KLORIX Team')}:</p>
                            <p class="mt-1 leading-relaxed kx-text">${esc(inq.adminReply)}</p>
                          </div>`
                        : `<p class="mt-2 text-[11px] kx-subtle">Awaiting reply from KLORIX Team...</p>`
                    }
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs kx-muted">No messages yet. Send your first message using the form on the left.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'workdesk' && canWorkDesk) {
    bodyHtml = `
      <div class="space-y-6">
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div>
              <p class="text-xs font-semibold tracking-[0.18em] text-orange-600 dark:text-[#FF5500]">KLORIX MEMBER WORK DESK</p>
              <h2 class="mt-1 font-display text-xl font-bold kx-text">Client Orders &amp; Project Queue (${(teamOrders || []).length})</h2>
              <p class="text-xs kx-muted">Claim client service/product orders to assign yourself and update project progress.</p>
            </div>
          </div>

          <div class="mt-4 space-y-3">
            ${
              teamOrders && teamOrders.length
                ? teamOrders
                    .map((o) => {
                      const isMine = o.assignedMemberUid === user.uid;
                      return `
                        <div class="kx-card-alt flex flex-col justify-between gap-3 rounded-xl p-4 text-xs lg:flex-row lg:items-center">
                          <div class="min-w-0">
                            <p class="font-bold kx-text">${esc(o.serviceTitle)} <span class="text-sky-600 dark:text-[#00D2FF]">(${esc(o.itemType)})</span></p>
                            <p class="mt-0.5 kx-muted">Client: ${esc(o.userName)} (${esc(o.userEmail)}) · ৳${Number(o.amountPaid || 0).toLocaleString()}</p>
                            <p class="mt-1 kx-subtle">${esc(o.requirements || 'Standard brief')}</p>
                            ${
                              o.assignedMemberName
                                ? `<p class="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">Assigned to: ${esc(o.assignedMemberName)}${isMine ? ' (You)' : ''}</p>`
                                : `<p class="mt-1 font-semibold text-orange-600 dark:text-[#FF5500]">Unassigned — Open for claim</p>`
                            }
                          </div>
                          <div class="flex flex-wrap items-center gap-2 shrink-0">
                            ${
                              !isMine
                                ? `<button type="button" data-claim-order="${esc(o.id)}" class="chamfer-btn bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Claim Project</button>`
                                : ''
                            }
                            <select data-member-order-status="${esc(o.id)}" class="kx-input rounded-lg px-3 py-2 text-xs font-semibold">
                              ${['pending', 'processing', 'delivered', 'cancelled']
                                .map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.toUpperCase()}</option>`)
                                .join('')}
                            </select>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
                : '<p class="text-xs kx-muted">No client orders in queue yet.</p>'
            }
          </div>
        </div>

        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Client Inbox Messages (${(teamInquiries || []).length})</h3>
          <div class="mt-4 space-y-3">
            ${
              teamInquiries && teamInquiries.length
                ? teamInquiries
                    .map(
                      (inq) => `
                  <div class="kx-card-alt rounded-xl p-4 text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <p class="font-bold kx-text">${esc(inq.name)} <span class="font-normal kx-subtle">(${esc(inq.email)})</span> · <span class="text-sky-600 dark:text-[#00D2FF]">${esc(inq.serviceType)}</span></p>
                      <span class="font-mono font-bold uppercase ${statusTone(inq.status)}">${esc(inq.status)}</span>
                    </div>
                    <p class="mt-2 leading-relaxed kx-muted">${esc(inq.message)}</p>
                    ${
                      inq.adminReply
                        ? `<p class="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300"><strong>Last Reply (${esc(inq.repliedBy || 'Team')}):</strong> ${esc(inq.adminReply)}</p>`
                        : ''
                    }
                    <form class="inbox-reply-form mt-3 flex flex-col gap-2 sm:flex-row" data-inquiry-id="${esc(inq.id)}">
                      <input name="replyText" type="text" required maxlength="1400" placeholder="Write a reply to this client..." class="kx-input flex-1 rounded-lg px-3 py-2 text-xs" />
                      <select name="status" class="kx-input rounded-lg px-2.5 py-2 text-xs">
                        <option value="reviewed" ${inq.status === 'reviewed' ? 'selected' : ''}>REVIEWED</option>
                        <option value="resolved" ${inq.status === 'resolved' ? 'selected' : ''}>RESOLVED</option>
                      </select>
                      <button type="submit" class="rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Send Reply</button>
                    </form>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs kx-muted">No client messages yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'recharge') {
    const cfg = state.siteConfig || {};
    const bkashNum = cfg.bkashNumber || '+880 1838 403958';
    const nagadNum = cfg.nagadNumber || '+880 1838 403958';
    const rocketNum = cfg.rocketNumber || '+880 1838 403958';
    const payInstr =
      cfg.paymentInstructions ||
      'Send Money (Personal) to the number above and enter your Transaction ID (TrxID) below. Admin verifies and credits your balance.';

    bodyHtml = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form id="dash-recharge-form" class="hud-frame rounded-2xl p-6 lg:col-span-6">
          <h2 class="font-display text-xl font-bold kx-text">Recharge KLORIX Wallet</h2>
          <p class="mt-1 text-xs kx-muted">${esc(payInstr)}</p>

          <!-- Live Admin-Configured Payment Numbers -->
          <div class="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            ${[
              ['bKash Personal', bkashNum],
              ['Nagad Personal', nagadNum],
              ['Rocket Personal', rocketNum],
            ]
              .map(
                ([lbl, num]) => `
              <div class="kx-card-alt rounded-xl p-3 text-xs">
                <span class="block text-[10px] font-bold uppercase tracking-wider kx-subtle">${lbl}</span>
                <span class="mt-1 block font-mono text-xs font-extrabold text-orange-600 dark:text-[#FF5500]">${esc(num)}</span>
                <button type="button" data-copy-text="${esc(num)}" class="mt-1.5 text-[11px] font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Copy Number</button>
              </div>
            `,
              )
              .join('')}
          </div>

          <div class="mt-5 space-y-4">
            <div>
              <label class="block text-xs font-medium kx-muted">Payment Method</label>
              <select id="d-rc-method" class="kx-input mt-1 w-full rounded-xl px-4 py-3 text-sm">
                <option value="bKash Personal">bKash Personal</option>
                <option value="Nagad Personal">Nagad Personal</option>
                <option value="Rocket Personal">Rocket Personal</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Amount (৳ BDT)</label>
              <input id="d-rc-amount" type="number" min="10" max="1000000" required value="500" class="kx-input mt-1 w-full rounded-xl px-4 py-3 font-mono text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Transaction ID (TrxID)</label>
              <input id="d-rc-trx" type="text" required maxlength="100" placeholder="e.g. BKS9X4K21M" class="kx-input mt-1 w-full rounded-xl px-4 py-3 font-mono text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Note (Optional)</label>
              <input id="d-rc-note" type="text" maxlength="250" placeholder="e.g. For Canva Pro or Tools" class="kx-input mt-1 w-full rounded-xl px-4 py-3 text-sm" />
            </div>
          </div>
          <div id="d-rc-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
          <button type="submit" class="chamfer-btn mt-5 w-full bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-500">
            Submit Recharge Request
          </button>
        </form>

        <div class="kx-card rounded-2xl p-6 lg:col-span-6">
          <h3 class="font-display text-lg font-bold kx-text">Wallet &amp; Payment History</h3>
          <div class="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            ${
              transactions.length
                ? transactions
                    .map(
                      (t) => `
                  <div class="kx-card-alt flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
                    <div>
                      <p class="font-semibold kx-text">${esc(t.type.toUpperCase())} · ${esc(t.paymentMethod)}</p>
                      <p class="mt-0.5 kx-muted">Ref: <span class="font-mono">${esc(t.referenceId || '—')}</span> · ${esc(t.note || '')}</p>
                    </div>
                    <div class="text-right">
                      <p class="font-mono font-bold tabular-nums ${t.type === 'purchase' ? 'text-orange-600 dark:text-[#FF5500]' : 'text-emerald-600 dark:text-emerald-400'}">${t.type === 'purchase' ? '-' : '+'}৳${Number(t.amount || 0).toLocaleString()}</p>
                      <p class="font-mono font-semibold uppercase ${statusTone(t.status)}">${esc(t.status)}</p>
                    </div>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs kx-muted">No wallet transactions yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'settings') {
    bodyHtml = `
      <div class="space-y-6">
        <div class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Interface Theme (Light / Dark)</h2>
          <div class="mt-4">${renderThemeSwitcherCards(theme)}</div>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div class="kx-card rounded-2xl p-6 lg:col-span-7">
            <h2 class="font-display text-xl font-bold kx-text">Account &amp; Membership Profile</h2>
            <div class="mt-5 space-y-3 text-sm">
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Name</span><span class="font-semibold kx-text">${esc(state.userAccount?.displayName || user.displayName || firstName)}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Email</span><span class="font-mono kx-text">${esc(user.email)}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Account Tier</span><span class="font-semibold text-sky-600 dark:text-[#00D2FF]">${isAdmin ? 'Administrator' : isCoreMember ? 'Official Core Member' : isCommunityMember ? 'KLORIX Network' : 'Client Account'}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Assigned Post</span><span class="font-semibold text-orange-600 dark:text-[#FF5500]">${isApprovedMember ? esc(ownMember.roleTitle) : 'Standard Client'}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Portfolio Access</span><span class="font-semibold ${canCustomizePortfolio ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">${canCustomizePortfolio ? 'Enabled' : 'Not Assigned'}</span></div>
            </div>

            <div class="mt-6 flex flex-wrap gap-3">
              <a href="/settings" class="kx-card-alt rounded-lg px-4 py-2.5 text-xs font-semibold kx-text hover:border-sky-500">Open Full Settings Hub →</a>
              ${
                canCustomizePortfolio
                  ? `<a href="/studio" class="chamfer-btn bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Customize My Portfolio</a>`
                  : ''
              }
            </div>
          </div>

          <div class="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-6 lg:col-span-5">
            <h3 class="font-display text-lg font-bold text-rose-600 dark:text-rose-300">Danger Zone · Delete Account</h3>
            <p class="mt-2 text-xs leading-relaxed kx-muted">
              Permanently remove your KLORIX user account, wallet profile, and member portfolio. This action cannot be undone.
            </p>
            ${
              deleteConfirmOpen
                ? `<div class="kx-card mt-5 rounded-xl border-rose-500/50 p-4">
                    <p class="text-xs font-semibold text-rose-600 dark:text-rose-200">Are you sure you want to permanently delete your account?</p>
                    <div class="mt-3 flex gap-2.5">
                      <button type="button" id="btn-confirm-delete-account" class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500">Yes, Delete Permanently</button>
                      <button type="button" id="btn-cancel-delete-account" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text">Cancel</button>
                    </div>
                  </div>`
                : `<button type="button" id="btn-open-delete-account" class="mt-5 rounded-lg border border-rose-500/50 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-200">
                    Delete My Account
                  </button>`
            }
            <div id="delete-account-feedback" class="mt-3 hidden text-xs text-rose-600 dark:text-rose-300"></div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-col justify-between gap-4 border-b kx-border pb-6 lg:flex-row lg:items-end">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">
              ${isAdmin ? 'ADMIN & CLIENT WORKSPACE' : isCoreMember ? 'CORE MEMBER WORKSPACE' : isCommunityMember ? 'KLORIX NETWORK WORKSPACE' : 'CLIENT WORKSPACE'}
            </p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text sm:text-4xl">Welcome, ${esc(firstName)}</h1>
            <p class="mt-1 text-xs kx-muted">${esc(user.email)}${isApprovedMember ? ` · ${esc(ownMember.roleTitle)}` : ''}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            ${canCustomizePortfolio ? `<a href="/studio" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">My Portfolio Studio</a>` : ''}
            ${isAdmin ? `<a href="/admin" class="chamfer-btn bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">Admin Control Panel</a>` : ''}
          </div>
        </div>

        <div id="dash-toast" class="mt-4 hidden rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200"></div>

        <!-- Dashboard Tabs -->
        <div class="kx-card mt-6 inline-flex flex-wrap gap-1 rounded-xl p-1">
          ${tabBtn('overview', 'Overview & Active Tools')}
          ${tabBtn('orders', `My Orders (${orders.length})`)}
          ${tabBtn('inbox', `Inbox (${(inquiries || []).length})`)}
          ${!isAdmin ? tabBtn('recharge', 'Wallet & Recharge') : ''}
          ${canWorkDesk ? tabBtn('workdesk', `Member Work Desk (${(teamOrders || []).length})`) : ''}
          ${tabBtn('settings', 'Settings')}
        </div>

        <div class="mt-8">${bodyHtml}</div>
      </div>
    </section>
  `;
}

// ==================== 2. PORTFOLIO STUDIO (For Core Members, Network Community & Full Admin Editing of ANY Member) ====================
export function renderStudioView(state) {
  const { user, isAdmin, ownMember, siteConfig } = state;
  const canCustomizePortfolio = Boolean(user && (isAdmin || (ownMember && ownMember.status === 'approved' && ownMember.canCustomize !== false)));

  if (!canCustomizePortfolio) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <p class="text-xs font-bold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">PORTFOLIO ACCESS</p>
            <h1 class="mt-2 font-display text-2xl font-bold kx-text">KLORIX Portfolio Studio</h1>
            <p class="mt-2 text-sm kx-muted">
              Once an Admin approves your account as a <strong>Core Member</strong> or <strong>KLORIX Network</strong> member with Portfolio Access enabled, you can build your portfolio here and share your custom link anywhere.
            </p>
            <a href="/dashboard" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Back to Dashboard</a>
          </div>
        </div>
      </section>
    `;
  }

  const adminMembers = Array.isArray(state.adminData?.members) ? state.adminData.members : [];
  const adminUsers = Array.isArray(state.adminData?.users) ? state.adminData.users : [];
  const allKnownMembersMap = new Map();
  [...(state.members || []), ...adminMembers, ...(ownMember ? [ownMember] : [])].forEach((mem) => {
    if (mem && mem.uid) allKnownMembersMap.set(mem.uid, mem);
  });
  const allKnownMembers = Array.from(allKnownMembersMap.values()).sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

  const targetUid = isAdmin && state.adminEditMemberUid ? String(state.adminEditMemberUid) : user.uid;
  const isEditingOther = Boolean(isAdmin && targetUid !== user.uid);
  const existingTargetMember = allKnownMembersMap.get(targetUid) || (targetUid === user.uid ? ownMember : null);
  const targetUserAccount = isEditingOther ? adminUsers.find((u) => u.uid === targetUid) || null : state.userAccount;

  const fallbackName = targetUserAccount?.displayName || (isEditingOther ? 'KLORIX Member' : user.displayName || 'KLORIX Member');
  const m = existingTargetMember || {
    uid: targetUid,
    displayName: fallbackName,
    portfolioSlug: fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'member',
    roleTitle: 'KLORIX Specialist',
    department: 'Digital Marketing',
    memberTier: 'core',
    bio: '',
    avatarUrl: targetUserAccount?.photoUrl || '',
    heroPhotoUrl: '',
    publicEmail: targetUserAccount?.email || (isEditingOther ? '' : user.email || ''),
    publicPhone: targetUserAccount?.phone || '',
    location: targetUserAccount?.location || 'Bangladesh',
    birthDate: '',
    bloodGroup: '',
    languages: ['Bengali (Native)', 'English'],
    skills: [],
    portfolioStats: [],
    portfolioProjects: [],
    portfolioTimeline: [],
    portfolioCerts: [],
    githubUrl: '',
    linkedinUrl: '',
    facebookUrl: '',
    instagramUrl: '',
    behanceUrl: '',
    fiverrUrl: '',
    upworkUrl: '',
    portfolioUrl: '',
    portfolioPrimaryColor: '',
    portfolioSecondaryColor: '',
    portfolioThemeMode: 'auto',
    portfolioAutoColor: true,
    portfolioShowCircuit: true,
  };

  const isCommunity = m.memberTier === 'community';
  const hasPublishedProfile = Boolean(existingTargetMember);
  const liveShareUrl = `${window.location.origin}/portfolio/${encodeURIComponent(m.portfolioSlug)}`;
  const cleanDomainUrl = `https://${(siteConfig?.domain || 'www.klorixtech.com').replace(/^klorixtech\.com$/i, 'www.klorixtech.com')}/portfolio/${m.portfolioSlug}`;

  const rawIsTahasin = isTahasinProfile(m) || String(targetUserAccount?.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
  const preset = rawIsTahasin ? TAHASIN_PORTFOLIO_PRESET : null;
  const pickStr = (saved, fallback) => (saved && String(saved).trim() ? String(saved).trim() : fallback || '');
  const pickArr = (saved, fallback) => (Array.isArray(saved) && saved.length ? saved : fallback || []);

  // Pre-fill empty below-hero fields for Tahasin so Portfolio Studio mirrors the live portfolio 1:1
  const effBio = pickStr(m.bio, preset?.bio || '');
  const effEmail = pickStr(
    m.publicEmail && m.publicEmail.toLowerCase() !== PRIMARY_ADMIN_EMAIL ? m.publicEmail : '',
    preset?.publicEmail || m.publicEmail || '',
  );
  const effPhone = pickStr(m.publicPhone, preset?.publicPhone || '');
  const effLoc = pickStr(m.location && m.location !== 'Bangladesh' ? m.location : '', preset?.location || m.location || 'Bangladesh');
  const effBirth = pickStr(m.birthDate, preset?.birthDate || '');
  const effBlood = pickStr(m.bloodGroup, preset?.bloodGroup || '');
  const effAvailability = pickStr(m.portfolioAvailability, preset?.availability || '');
  const effBrands = pickStr(m.portfolioBrands, preset?.brands ? preset.brands.join(', ') : '');
  const effLangs = pickArr(
    Array.isArray(m.languages) && !(m.languages.length === 2 && m.languages[0] === 'Bengali (Native)' && m.languages[1] === 'English' && preset)
      ? m.languages
      : [],
    preset?.languages || m.languages || ['Bengali (Native)', 'English'],
  );
  const effSkills = pickArr(m.skills, preset?.skills || []);
  const effSkillGroups = pickArr(m.portfolioSkillGroups, preset?.portfolioSkillGroups || []);
  const effStats = pickArr(m.portfolioStats, preset?.portfolioStats || []);
  const effServices = pickArr(m.portfolioServices, preset?.portfolioServices || []);
  const effProjects = pickArr(m.portfolioProjects, preset?.portfolioProjects || []);
  const effTimeline = pickArr(m.portfolioTimeline, preset?.portfolioTimeline || []);
  const effCerts = pickArr(m.portfolioCerts, preset?.portfolioCerts || []);

  const effGithub = pickStr(m.githubUrl, preset?.githubUrl || '');
  const effLinkedin = pickStr(m.linkedinUrl, preset?.linkedinUrl || '');
  const effYoutube = pickStr(m.youtubeUrl, preset?.youtubeUrl || '');
  const effFacebook = pickStr(m.facebookUrl, preset?.facebookUrl || '');
  const effInstagram = pickStr(m.instagramUrl, preset?.instagramUrl || '');
  const effTiktok = pickStr(m.tiktokUrl, preset?.tiktokUrl || '');
  const effFiverr = pickStr(m.fiverrUrl, preset?.fiverrUrl || '');
  const effUpwork = pickStr(m.upworkUrl, preset?.upworkUrl || '');
  const effFreelancer = pickStr(m.freelancerUrl, preset?.freelancerUrl || '');
  const effWebsite = pickStr(m.portfolioUrl, preset?.portfolioUrl || '');
  const effBehance = pickStr(m.behanceUrl, preset?.behanceUrl || '');
  const effShutterstock = pickStr(m.shutterstockUrl, preset?.shutterstockUrl || '');
  const effPinterest = pickStr(m.pinterestUrl, preset?.pinterestUrl || '');

  const statsText = effStats.map((s) => `${s.value} | ${s.label}`).join('\n');
  const servicesText = effServices.map((s) => `${s.title} | ${s.description}`).join('\n');
  const skillGroupsText = effSkillGroups
    .flatMap((g) =>
      (Array.isArray(g.items) ? g.items : []).map((it) =>
        it.level ? `${g.group} | ${it.name} | ${it.level}` : `${g.group} | ${it.name}`,
      ),
    )
    .join('\n');
  const projectsText = effProjects
    .map((p) =>
      p.imageUrl
        ? `${p.category || 'Project'} | ${p.title} | ${p.description} | ${p.link || ''} | ${p.imageUrl}`
        : `${p.category || 'Project'} | ${p.title} | ${p.description} | ${p.link || ''}`,
    )
    .join('\n');
  const timelineText = effTimeline.map((t) => `${t.year} | ${t.title} | ${t.org} | ${t.description || ''}`).join('\n');
  const certsText = effCerts.map((c) => `${c.year} | ${c.title} | ${c.issuer}`).join('\n');
  const showTahasinLoader = isAdmin && rawIsTahasin;
  const effLinksCount = [
    effGithub, effLinkedin, effYoutube, effFacebook, effInstagram, effTiktok,
    effFiverr, effUpwork, effFreelancer, effWebsite, effBehance, effShutterstock, effPinterest,
  ].filter(Boolean).length;
  const primaryHex = /^#[0-9a-fA-F]{6}$/.test(String(m.portfolioPrimaryColor || '')) ? m.portfolioPrimaryColor : '#7c3aed';
  const secondaryHex = /^#[0-9a-fA-F]{6}$/.test(String(m.portfolioSecondaryColor || '')) ? m.portfolioSecondaryColor : '#0ea5e9';

  // Admin Profile Switcher Options (Every Member + Every Registered User)
  const switcherOptions = [];
  const seenSwitchUids = new Set();
  allKnownMembers.forEach((mem) => {
    seenSwitchUids.add(mem.uid);
    switcherOptions.push({
      uid: mem.uid,
      label: `#${mem.sortOrder ?? 10} ${mem.displayName} — ${mem.roleTitle}${mem.uid === user.uid ? ' (My Profile)' : ''}`,
    });
  });
  adminUsers.forEach((u) => {
    if (!seenSwitchUids.has(u.uid)) {
      seenSwitchUids.add(u.uid);
      switcherOptions.push({
        uid: u.uid,
        label: `${u.displayName} (${u.email}) — Client Account${u.uid === user.uid ? ' (My Account)' : ''}`,
      });
    }
  });

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        ${
          isAdmin
            ? `
          <!-- ADMIN FULL PROFILE & PORTFOLIO SWITCHER BAR -->
          <div class="kx-card mb-6 flex flex-col gap-3 rounded-2xl border-orange-500/45 bg-orange-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0">
              <p class="font-mono text-[10px] font-bold uppercase tracking-widest text-orange-600 dark:text-[#FF5500]">
                ADMIN FULL MEMBER ACCESS ${isEditingOther ? '· EDITING MEMBER PROFILE' : '· EDITING OWN PROFILE'}
              </p>
              <p class="mt-0.5 text-xs kx-muted">
                Switch to any member or registered user below to update their profile photo, bio, skills, colors, or portfolio instantly.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2 sm:shrink-0">
              <select id="admin-studio-target-select" class="kx-input max-w-xs rounded-lg px-3 py-2 text-xs font-semibold">
                ${switcherOptions
                  .map((opt) => `<option value="${esc(opt.uid)}" ${opt.uid === targetUid ? 'selected' : ''}>${esc(opt.label)}</option>`)
                  .join('')}
              </select>
              ${
                isEditingOther
                  ? `<button type="button" id="btn-studio-edit-own" class="kx-card-alt rounded-lg px-3 py-2 text-xs font-semibold kx-text hover:border-sky-500">My Own Profile</button>`
                  : ''
              }
              <a href="/admin" class="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-500">← Admin Panel</a>
            </div>
          </div>
        `
            : ''
        }

        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">
              ${isEditingOther ? 'ADMIN EDITING MEMBER PROFILE & PORTFOLIO' : isCommunity ? 'KLORIX NETWORK PORTFOLIO STUDIO' : 'MEMBER PORTFOLIO STUDIO'}
            </p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text">
              ${isEditingOther ? `Edit Profile: ${esc(m.displayName)}` : 'Build &amp; Share Your Portfolio'}
            </h1>
            <p class="mt-1 text-xs kx-muted">
              Role: <strong class="text-sky-600 dark:text-[#00D2FF]">${esc(m.roleTitle)}</strong> · Update profile picture, bio, skills, colors, and project showcase live.
            </p>
          </div>
          <div class="flex flex-wrap gap-2.5">
            ${
              showTahasinLoader
                ? `<button type="button" id="btn-studio-load-tahasin" class="rounded-lg border border-emerald-500/50 bg-emerald-500/12 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">Load Full HTML Portfolio Data (1 Click)</button>`
                : ''
            }
            ${hasPublishedProfile ? `<button type="button" data-copy-text="${esc(liveShareUrl)}" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Copy Share Link</button>` : ''}
            ${hasPublishedProfile ? `<a href="/portfolio/${esc(m.portfolioSlug)}" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 dark:text-[#00D2FF]">Preview Live Portfolio →</a>` : ''}
            <a href="${isEditingOther ? '/admin' : '/dashboard'}" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text">Back</a>
          </div>
        </div>

        <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <!-- Main Portfolio Form -->
          <form id="portfolio-studio-form" data-target-uid="${esc(targetUid)}" class="space-y-6 lg:col-span-8">
            <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-3">
              <div>
                <label class="block text-xs font-medium kx-muted">Display Name</label>
                <input id="st-name" type="text" required value="${esc(m.displayName)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-medium kx-muted">Custom Portfolio Link Slug</label>
                <input id="st-slug" type="text" required value="${esc(m.portfolioSlug)}" placeholder="your-name" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 font-mono text-sm" />
              </div>
              <div>
                <label class="block text-xs font-medium kx-muted">Official Title / Role ${isAdmin ? '(Editable)' : '(Set by Admin)'}</label>
                <input id="st-role" type="text" ${isAdmin ? '' : 'readonly'} value="${esc(m.roleTitle)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm opacity-90" />
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-medium kx-muted">Portfolio &amp; Card Profile Photo (Upload PNG/JPG OR Paste URL)</label>
                <div class="mt-1 flex items-center gap-3">
                  <div class="kx-card-alt flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-xl border kx-border">
                    <img
                      id="st-avatar-preview"
                      src="${esc(m.avatarUrl || '')}"
                      alt="${esc(m.displayName)}"
                      referrerpolicy="no-referrer"
                      class="${m.avatarUrl ? 'h-full w-full object-contain object-bottom' : 'hidden'}"
                    />
                    <span class="${m.avatarUrl ? 'hidden' : 'mb-3 font-display text-xs font-bold text-sky-600 dark:text-[#00D2FF]'}">${esc(initialsOf(m.displayName))}</span>
                  </div>
                  <div class="min-w-0 flex-1">
                    ${renderImageField({ id: 'st-avatar', value: m.avatarUrl || '', placeholder: 'https://.../portrait-cutout.png or click Upload', alpha: true })}
                  </div>
                </div>
                <div class="mt-2 flex flex-wrap items-center gap-2">
                  ${
                    m.heroPhotoUrl && m.heroPhotoUrl !== m.avatarUrl
                      ? `<button type="button" id="btn-studio-use-hero-photo" data-hero-photo="${esc(m.heroPhotoUrl)}" class="rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
                           ✨ Copy Clean Transparent Cutout from Hero Studio
                         </button>`
                      : ''
                  }
                  ${
                    isAdmin
                      ? `<label class="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium kx-muted">
                           <input id="st-sync-account-photo" type="checkbox" checked class="h-3.5 w-3.5 accent-sky-600" />
                           <span>Also sync photo &amp; name to member's Account Profile</span>
                         </label>`
                      : `<p class="text-[11px] kx-subtle">Updates your Portfolio page &amp; Members card. Tip: Transparent PNG portraits look cleanest!</p>`
                  }
                </div>
              </div>
              <div>
                <label class="block text-xs font-medium kx-muted">Department / Specialty</label>
                <input id="st-dept" type="text" value="${esc(m.department)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm" />
              </div>
              <div class="md:col-span-3">
                <label class="block text-xs font-medium kx-muted">About Bio &amp; Work Summary</label>
                <textarea id="st-bio" rows="3" maxlength="800" placeholder="Write a clear introduction about your experience, services, and creative specialty..." class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm">${esc(effBio)}</textarea>
              </div>
            </div>

            <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-3">
              <div><label class="block text-xs font-medium kx-muted">Public Email</label><input id="st-email" type="email" value="${esc(effEmail)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Phone / WhatsApp</label><input id="st-phone" type="text" value="${esc(effPhone)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Location</label><input id="st-loc" type="text" value="${esc(effLoc)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Birth Date (Optional)</label><input id="st-birth" type="text" value="${esc(effBirth)}" placeholder="03 Dec 2005" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Blood Group (Optional)</label><input id="st-blood" type="text" value="${esc(effBlood)}" placeholder="B+" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Languages (comma separated)</label><input id="st-langs" type="text" value="${esc(effLangs.join(', '))}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div><label class="block text-xs font-medium kx-muted">Availability Badge (Optional)</label><input id="st-availability" type="text" maxlength="60" value="${esc(effAvailability)}" placeholder="Open to Work ✓" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div class="md:col-span-2"><label class="block text-xs font-medium kx-muted">Founded Brands / Organizations (comma separated, optional)</label><input id="st-brands" type="text" maxlength="160" value="${esc(effBrands)}" placeholder="Tiger Tronix, Tree Pen" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div class="md:col-span-3"><label class="block text-xs font-medium kx-muted">Core Skills (comma separated — powers Skills Marquee &amp; Progress Bars)</label><input id="st-skills" type="text" value="${esc(effSkills.join(', '))}" placeholder="Digital Marketing, Graphic Design, Video Editing, React, Python" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
              <div class="md:col-span-3">
                <label class="block text-xs font-medium kx-muted">Categorized Skills &amp; Exact Percentages (Optional — one per line: <span class="font-mono">Group | Skill Name | %</span> — leave % blank for chip)</label>
                <textarea id="st-skill-groups" rows="5" placeholder="Core Skills | Python Programming | 95&#10;Creative | Graphic Design" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(skillGroupsText)}</textarea>
              </div>
            </div>

            <!-- DYNAMIC PORTFOLIO COLORS, THEME & CIRCUIT CUSTOMIZER -->
            <div class="kx-card rounded-2xl p-6">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="font-display text-base font-bold kx-text">Dynamic Portfolio Colors &amp; Circuit Style</h2>
                  <p class="mt-0.5 text-xs kx-muted">Automatically extract harmonious colors from your portrait photo, or pick any custom color palette you love.</p>
                </div>
                <button
                  type="button"
                  id="btn-studio-extract-colors"
                  class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]"
                >
                  Auto-Detect Colors from Photo
                </button>
              </div>

              <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label class="block text-xs font-medium kx-muted">Primary Accent Color</label>
                  <div class="mt-1.5 flex items-center gap-2">
                    <input id="st-color-primary-picker" type="color" value="${esc(primaryHex)}" class="h-10 w-12 cursor-pointer rounded-lg border kx-border bg-transparent p-0.5" />
                    <input id="st-color-primary" type="text" maxlength="20" value="${esc(m.portfolioPrimaryColor || '')}" placeholder="Auto from photo (e.g. #7c3aed)" class="kx-input w-full rounded-lg px-3 py-2 font-mono text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-medium kx-muted">Secondary Accent Color</label>
                  <div class="mt-1.5 flex items-center gap-2">
                    <input id="st-color-secondary-picker" type="color" value="${esc(secondaryHex)}" class="h-10 w-12 cursor-pointer rounded-lg border kx-border bg-transparent p-0.5" />
                    <input id="st-color-secondary" type="text" maxlength="20" value="${esc(m.portfolioSecondaryColor || '')}" placeholder="Auto from photo (e.g. #0ea5e9)" class="kx-input w-full rounded-lg px-3 py-2 font-mono text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-medium kx-muted">Default Portfolio Mode</label>
                  <select id="st-theme-mode" class="kx-input mt-1.5 w-full rounded-lg px-3 py-2.5 text-xs font-semibold">
                    <option value="auto" ${m.portfolioThemeMode === 'auto' || !m.portfolioThemeMode ? 'selected' : ''}>Match Viewer Theme (Auto)</option>
                    <option value="dark" ${m.portfolioThemeMode === 'dark' ? 'selected' : ''}>Dark Portfolio</option>
                    <option value="light" ${m.portfolioThemeMode === 'light' ? 'selected' : ''}>Light Portfolio</option>
                  </select>
                </div>
              </div>

              <!-- Quick Curated Non-Orange Swatch Presets -->
              <div class="mt-4 flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-semibold kx-subtle">Quick Palettes:</span>
                ${[
                  ['Lavender & Rose', '#8b5cf6', '#ec4899'],
                  ['Ocean & Teal', '#0284c7', '#14b8a6'],
                  ['Royal Indigo', '#6366f1', '#38bdf8'],
                  ['Emerald Mint', '#10b981', '#0ea5e9'],
                  ['Plum & Violet', '#a855f7', '#6366f1'],
                  ['Auto Photo Match', '', ''],
                ]
                  .map(
                    ([label, pHex, sHex]) => `
                  <button
                    type="button"
                    data-studio-swatch-p="${esc(pHex)}"
                    data-studio-swatch-s="${esc(sHex)}"
                    class="kx-card-alt inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500"
                  >
                    ${
                      pHex
                        ? `<span class="h-3 w-3 rounded-full" style="background:linear-gradient(135deg, ${pHex}, ${sHex});"></span>`
                        : `<i data-lucide="sparkles" class="h-3 w-3 text-sky-600 dark:text-[#00D2FF]"></i>`
                    }
                    <span>${esc(label)}</span>
                  </button>
                `,
                  )
                  .join('')}
              </div>

              <div class="mt-4 flex flex-wrap items-center gap-5 text-xs kx-text">
                <label class="inline-flex cursor-pointer items-center gap-2">
                  <input id="st-auto-color" type="checkbox" ${m.portfolioAutoColor !== false ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                  <span>Auto-extract colors from my portrait photo when custom colors are blank</span>
                </label>
                <label class="inline-flex cursor-pointer items-center gap-2">
                  <input id="st-show-circuit" type="checkbox" ${m.portfolioShowCircuit !== false ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                  <span>Show matching circuit design in my portfolio</span>
                </label>
              </div>
              <p id="st-color-status" class="mt-2 hidden text-[11px] font-semibold text-sky-600 dark:text-[#00D2FF]"></p>
            </div>

            <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-2">
              <div class="md:col-span-2">
                <label class="block text-xs font-bold kx-text">Work &amp; Projects Showcase</label>
                <p class="mt-0.5 text-[11px] kx-subtle">Use the quick form below to add any completed work or edit lines directly (<span class="font-mono">Category | Title | Description | URL | Optional Image URL</span>).</p>

                <!-- Intuitive Quick Work Item Adder -->
                <div class="kx-card-alt mt-3 grid grid-cols-1 gap-2.5 rounded-xl p-3.5 sm:grid-cols-12">
                  <input id="st-work-cat" type="text" placeholder="Category (e.g. Graphic Design)" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-4" />
                  <input id="st-work-title" type="text" placeholder="Project / Work Title" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-4" />
                  <input id="st-work-link" type="url" placeholder="Live Link / Behance / YouTube (optional)" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-4" />
                  <input id="st-work-desc" type="text" placeholder="Short description of what you built or delivered..." class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-6" />
                  <div class="sm:col-span-4">
                    ${renderImageField({ id: 'st-work-img', value: '', placeholder: 'Optional Work Thumbnail URL / Upload', compact: true })}
                  </div>
                  <button type="button" id="btn-studio-add-work" class="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] sm:col-span-2">
                    + Add Work
                  </button>
                </div>

                <textarea id="st-projects" rows="5" placeholder="Graphic Design | Brand Identity for NovaCafe | Complete logo, packaging & social kit | https://behance.net/...&#10;Video Editing | 30-Day Reels Campaign | High-retention motion edits reaching 2M+ views | https://youtube.com/..." class="kx-input mt-2.5 w-full rounded-lg px-3 py-2.5 font-mono text-xs">${esc(projectsText)}</textarea>
              </div>
              <div>
                <label class="block text-xs font-medium kx-muted">Key Stats (One per line: Value | Label)</label>
                <textarea id="st-stats" rows="4" placeholder="25+ | Projects Done&#10;98% | Client Rating" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(statsText)}</textarea>
              </div>
              <div>
                <label class="block text-xs font-medium kx-muted">Certifications (One per line: Year | Title | Issuer)</label>
                <textarea id="st-certs" rows="4" placeholder="2026 | Digital Marketing Mastery | KLORIX Academy" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(certsText)}</textarea>
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-medium kx-muted">Career / Experience Timeline (One per line: Year | Role | Company | Details)</label>
                <textarea id="st-timeline" rows="4" placeholder="2025 – Present | Creative Designer | KLORIX Network | Delivering brand kits & ad creatives" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(timelineText)}</textarea>
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-medium kx-muted">Services &amp; Specialties (One per line: Title | Short Description)</label>
                <textarea id="st-services" rows="4" placeholder="AI & ML Development | Predictive models and automation using Python & TensorFlow" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(servicesText)}</textarea>
              </div>
            </div>

            <div class="kx-card grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-4">
              <div class="sm:col-span-2 lg:col-span-4">
                <h3 class="font-display text-sm font-bold kx-text">Social, Freelance &amp; Online Presence Links</h3>
              </div>
              <input id="st-github" type="url" value="${esc(effGithub)}" placeholder="GitHub URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-linkedin" type="url" value="${esc(effLinkedin)}" placeholder="LinkedIn URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-youtube" type="url" value="${esc(effYoutube)}" placeholder="YouTube URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-facebook" type="url" value="${esc(effFacebook)}" placeholder="Facebook URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-instagram" type="url" value="${esc(effInstagram)}" placeholder="Instagram URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-tiktok" type="url" value="${esc(effTiktok)}" placeholder="TikTok URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-fiverr" type="url" value="${esc(effFiverr)}" placeholder="Fiverr URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-upwork" type="url" value="${esc(effUpwork)}" placeholder="Upwork URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-freelancer" type="url" value="${esc(effFreelancer)}" placeholder="Freelancer URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-website" type="url" value="${esc(effWebsite)}" placeholder="Website / Blog URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-behance" type="url" value="${esc(effBehance)}" placeholder="Behance URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-shutterstock" type="url" value="${esc(effShutterstock)}" placeholder="Shutterstock URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="st-pinterest" type="url" value="${esc(effPinterest)}" placeholder="Pinterest URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            </div>

            <div id="studio-feedback" class="hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
            <button type="submit" class="chamfer-btn bg-orange-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-orange-500">
              ${isEditingOther ? `Save &amp; Publish ${esc(m.displayName)}'s Profile (Admin)` : 'Save &amp; Publish My Portfolio'}
            </button>
          </form>

          <!-- Sticky Right-Side Shareable Link & Live Status Card -->
          <aside class="lg:col-span-4">
            <div class="hud-frame sticky top-24 space-y-5 rounded-2xl p-6">
              <div class="flex items-center gap-3.5">
                <div class="kx-card-alt flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border kx-border">
                  ${
                    m.avatarUrl
                      ? `<img src="${esc(m.avatarUrl)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                      : `<i data-lucide="sparkles" class="h-6 w-6 text-sky-600 dark:text-[#00D2FF]"></i>`
                  }
                </div>
                <div class="min-w-0">
                  <span class="font-mono text-[10px] font-bold uppercase tracking-wider ${isCommunity ? 'text-orange-600 dark:text-[#FF5500]' : 'text-sky-600 dark:text-[#00D2FF]'}">
                    ${isCommunity ? 'KLORIX Network' : 'Official Core Team'}
                  </span>
                  <p class="truncate font-display text-base font-bold kx-text">${esc(m.displayName)}</p>
                  <p class="truncate text-xs kx-muted">${esc(m.roleTitle)}</p>
                </div>
              </div>

              <div class="kx-card-alt rounded-xl p-4">
                <p class="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-[#FF5500]">Shareable Portfolio Link</p>
                <p class="mt-1.5 break-all font-mono text-xs kx-text">${esc(cleanDomainUrl)}</p>
                <p class="mt-2 text-[11px] kx-subtle">Send this link to clients, recruiters, or social profiles — anyone can view this live portfolio without signing in.</p>
                <div class="mt-4 flex flex-col gap-2">
                  <button type="button" data-copy-text="${esc(liveShareUrl)}" class="chamfer-btn w-full bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                    Copy Live Share Link
                  </button>
                  ${
                    hasPublishedProfile
                      ? `<a href="/portfolio/${esc(m.portfolioSlug)}" class="kx-card w-full rounded-lg py-2.5 text-center text-xs font-semibold kx-text hover:border-orange-500">
                          Open Live Portfolio Page ↗
                        </a>`
                      : ''
                  }
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5 text-center text-xs">
                <div class="kx-card-alt rounded-xl p-3">
                  <span class="block font-mono text-lg font-extrabold text-sky-600 dark:text-[#00D2FF]">${effSkills.length}</span>
                  <span class="kx-subtle">Skills</span>
                </div>
                <div class="kx-card-alt rounded-xl p-3">
                  <span class="block font-mono text-lg font-extrabold text-orange-600 dark:text-[#FF5500]">${effProjects.length}</span>
                  <span class="kx-subtle">Projects</span>
                </div>
                <div class="kx-card-alt rounded-xl p-3">
                  <span class="block font-mono text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${effServices.length}</span>
                  <span class="kx-subtle">Services</span>
                </div>
                <div class="kx-card-alt rounded-xl p-3">
                  <span class="block font-mono text-lg font-extrabold text-violet-600 dark:text-violet-400">${effLinksCount}</span>
                  <span class="kx-subtle">Links</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;
}

// ==================== 3. FULL ADMIN CONTROL PANEL (Direct Upload + URL Everywhere, Dual-Theme) ====================
export function renderAdminView(state) {
  const { user, isAdmin, adminData, adminTab, siteConfig, heroSlide, toolsBanner } = state;
  if (!user || !isAdmin) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Admin Access Required</h1>
            <p class="mt-2 text-sm kx-muted">Sign in with ${PRIMARY_ADMIN_EMAIL} or a delegated admin account to access the KLORIX Control Panel.</p>
            <a href="/" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Return Home</a>
          </div>
        </div>
      </section>
    `;
  }

  const data = adminData || {
    users: [],
    admins: [],
    members: [],
    wallets: [],
    transactions: [],
    orders: [],
    services: [],
    certificates: [],
    posts: [],
    inquiries: [],
    slides: [],
    aiCvUsage: [],
    aiKeys: [],
    aiUsageEvents: [],
    siteAnalytics: [],
  };
  const tab = adminTab || 'users';
  const adminUids = new Set(data.admins.map((a) => a.uid));
  const memberByUid = new Map(data.members.map((m) => [m.uid, m]));
  const walletByUid = new Map(data.wallets.map((w) => [w.uid, w]));
  const aiUsageByUid = new Map((data.aiCvUsage || []).map((a) => [a.uid, a]));
  const pendingDepositsCount = data.transactions.filter((t) => t.type === 'deposit' && t.status === 'pending').length;

  const tabBtn = (id, label) => `
    <button type="button" data-admin-tab="${id}" class="whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
      tab === id
        ? 'bg-orange-600 text-white'
        : 'kx-muted hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-white'
    }">${label}</button>
  `;

  let panelHtml = '';

  if (tab === 'users') {
    panelHtml = `
      <div class="space-y-6">
        <div class="kx-card rounded-2xl border-sky-500/35 p-5">
          <h2 class="font-display text-base font-bold kx-text">Active Administrators (${data.admins.length + 1})</h2>
          <p class="mt-0.5 text-xs kx-muted">Primary Admin: <span class="font-mono font-semibold text-orange-600 dark:text-[#FF5500]">${PRIMARY_ADMIN_EMAIL}</span> · Grant or revoke Admin Panel access for any registered user below.</p>
          ${
            data.admins.length
              ? `<div class="mt-3 flex flex-wrap gap-2">
                  ${data.admins
                    .map(
                      (a) => `
                    <div class="kx-card-alt flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs">
                      <span class="font-semibold kx-text">${esc(a.displayName)}</span>
                      <span class="font-mono text-[11px] kx-subtle">${esc(a.email)}</span>
                      <button type="button" data-admin-revoke="${esc(a.uid)}" class="ml-1 font-semibold text-rose-600 hover:underline dark:text-rose-400">Revoke</button>
                    </div>
                  `,
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        ${(() => {
          const toUserTs = (val) => {
            if (!val) return 0;
            if (typeof val === 'number' && Number.isFinite(val)) return val;
            if (typeof val?.toMillis === 'function') {
              try {
                return Number(val.toMillis()) || 0;
              } catch {
                return 0;
              }
            }
            if (typeof val?.seconds === 'number') return val.seconds * 1000 + Math.floor((val.nanoseconds || 0) / 1e6);
            if (typeof val === 'string') {
              const parsed = Date.parse(val);
              return Number.isFinite(parsed) ? parsed : 0;
            }
            return 0;
          };
          const formatShortDate = (ms) => {
            if (!ms) return '';
            try {
              return new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            } catch {
              return '';
            }
          };
          const NEW_USER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
          const nowMs = Date.now();
          const sortedUsers = [...data.users].sort((a, b) => {
            const ta = toUserTs(a.createdAt) || toUserTs(a.lastLoginAt);
            const tb = toUserTs(b.createdAt) || toUserTs(b.lastLoginAt);
            return tb - ta;
          });
          const userByUid = new Map(sortedUsers.map((x) => [x.uid, x]));
          const standaloneProfiles = [...data.members]
            .filter((m) => !userByUid.has(m.uid) && m.memberTier !== 'community')
            .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
          const coreCount = sortedUsers.filter((u) => {
            const m = memberByUid.get(u.uid);
            return m && m.memberTier !== 'community';
          }).length;
          const communityCount = sortedUsers.filter((u) => memberByUid.get(u.uid)?.memberTier === 'community').length;
          const clientCount = sortedUsers.filter((u) => !memberByUid.get(u.uid)).length;
          const activeUserFilter = ['all', 'core', 'community', 'client'].includes(state.adminUserFilter)
            ? state.adminUserFilter
            : 'all';
          const userQuery = String(state.adminUserSearch || '').trim().toLowerCase();
          const matchesUserQuery = (u, m) => {
            if (!userQuery) return true;
            const hay = `${u?.displayName || ''} ${u?.email || ''} ${m?.displayName || ''} ${m?.publicEmail || ''} ${m?.roleTitle || ''} ${m?.department || ''} ${m?.portfolioSlug || ''}`.toLowerCase();
            return hay.includes(userQuery);
          };
          const filteredUsers = sortedUsers.filter((u) => {
            const m = memberByUid.get(u.uid);
            if (activeUserFilter === 'core' && !(m && m.memberTier !== 'community')) return false;
            if (activeUserFilter === 'community' && !(m && m.memberTier === 'community')) return false;
            if (activeUserFilter === 'client' && m) return false;
            return matchesUserQuery(u, m);
          });
          const showStandaloneInTab = activeUserFilter === 'all' || activeUserFilter === 'core';
          const standaloneFiltered = standaloneProfiles.filter((pm) => matchesUserQuery(null, pm));
          const filterChips = [
            { id: 'all', label: `All (${sortedUsers.length})`, activeCls: 'bg-slate-900 text-white dark:bg-white dark:text-[#081024]' },
            {
              id: 'core',
              label: `Official Members (${coreCount}${standaloneProfiles.length ? ` + ${standaloneProfiles.length} unlinked` : ''})`,
              activeCls: 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]',
            },
            { id: 'community', label: `Network (${communityCount})`, activeCls: 'bg-orange-600 text-white dark:bg-[#FF5500] dark:text-white' },
            { id: 'client', label: `Clients (${clientCount})`, activeCls: 'bg-slate-600 text-white dark:bg-slate-300 dark:text-[#081024]' },
          ];
          return `
        <div class="kx-admin-section-box rounded-2xl p-6">
          <div class="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-300 pb-4 dark:border-slate-600">
            <div>
              <h2 class="font-display text-xl font-bold kx-text">Registered Accounts (${sortedUsers.length}) · Official Members (${coreCount}) · Network (${communityCount})</h2>
              <p class="mt-1 text-xs kx-muted">Newest accounts appear at the <strong>top</strong>. Accounts are <strong>never</strong> auto-linked by name. Link a registered account manually using <strong>Connect Profile</strong>, or click <strong>+ Add to Network</strong>.</p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${filterChips
                .map(
                  (fc) => `
                <button
                  type="button"
                  data-admin-user-filter="${fc.id}"
                  class="rounded-lg border-2 px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    activeUserFilter === fc.id
                      ? `border-transparent ${fc.activeCls}`
                      : 'border-slate-300 bg-transparent kx-muted hover:border-sky-500 hover:kx-text dark:border-slate-600'
                  }"
                >
                  ${fc.label}
                </button>
              `,
                )
                .join('')}
            </div>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-2">
            <div class="relative min-w-[240px] flex-1">
              <input
                id="admin-user-search"
                type="search"
                value="${esc(state.adminUserSearch || '')}"
                placeholder="Search members or accounts by name, email, role, or slug..."
                class="kx-input w-full rounded-xl border-2 px-4 py-2.5 text-sm"
              />
            </div>
            ${
              userQuery
                ? `<button type="button" data-admin-clear-user-search="1" class="kx-card rounded-xl px-3.5 py-2.5 text-xs font-bold kx-muted hover:border-sky-500 hover:kx-text">Clear</button>`
                : ''
            }
          </div>

          ${
            activeUserFilter === 'core'
              ? `<div class="mt-5 flex items-center justify-between rounded-xl border-2 border-sky-500/70 bg-sky-500/10 px-4 py-2.5 dark:border-[#00D2FF]/60 dark:bg-[#00D2FF]/10">
                  <h3 class="font-display text-sm font-bold uppercase tracking-wide text-sky-800 dark:text-[#00D2FF]">Connected Official Members (${filteredUsers.length})</h3>
                  <span class="text-[11px] font-semibold text-sky-700 dark:text-sky-200">Linked to a registered account</span>
                </div>`
              : ''
          }

          <div class="mt-5 space-y-5">
            ${
              filteredUsers.length
                ? filteredUsers
                    .map((u) => {
                      const isPrim = String(u.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
                      const isDelAdmin = adminUids.has(u.uid);
                      const mem = memberByUid.get(u.uid);
                      const wal = walletByUid.get(u.uid);
                      const aiRow = aiUsageByUid.get(u.uid);
                      const aiUsed = Number(aiRow?.usedCount || 0);
                      const aiMax = Number(aiRow?.maxUses || 3);
                      const fieldId = `uav_${u.uid.slice(0, 10)}`;
                      const isComm = mem?.memberTier === 'community';
                      const isOfficial = Boolean(mem && !isComm);
                      const canPf = mem ? mem.canCustomize !== false : true;
                      const isInHero = isOfficial && mem?.featured === true;
                      const previewPic = mem?.avatarUrl || mem?.heroPhotoUrl || u.photoUrl || '';
                      const createdMs = toUserTs(u.createdAt);
                      const lastLoginMs = toUserTs(u.lastLoginAt);
                      const isNewUser = createdMs > 0 && nowMs - createdMs <= NEW_USER_WINDOW_MS;
                      const dateLabel = createdMs
                        ? `Joined ${formatShortDate(createdMs)}`
                        : lastLoginMs
                          ? `Active ${formatShortDate(lastLoginMs)}`
                          : '';
                      const cardToneClass = isOfficial
                        ? 'is-official'
                        : isComm
                          ? 'is-network'
                          : isNewUser
                            ? 'is-new'
                            : '';
                      return `
                      <div class="kx-admin-user-card ${cardToneClass} rounded-xl p-4 sm:p-5">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                          <div class="flex items-center gap-3">
                            <div class="kx-card flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 kx-border">
                              ${
                                previewPic
                                  ? `<img src="${esc(previewPic)}" alt="${esc(u.displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                                  : `<span class="font-display text-xs font-bold text-sky-600 dark:text-[#00D2FF]">${esc(initialsOf(u.displayName))}</span>`
                              }
                            </div>
                            <div>
                              <p class="flex flex-wrap items-center gap-1.5 font-display text-base font-bold kx-text">
                                <span>${esc(u.displayName)}</span>
                                ${isNewUser ? '<span class="rounded bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">NEW</span>' : ''}
                                ${isPrim ? '<span class="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-600 dark:text-[#FF5500]">PRIMARY ADMIN</span>' : isDelAdmin ? '<span class="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-600 dark:text-[#00D2FF]">ADMIN</span>' : ''}
                                ${
                                  mem
                                    ? isComm
                                      ? '<span class="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-700 dark:text-[#FF5500]">NETWORK</span>'
                                      : `<span class="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">OFFICIAL MEMBER #${mem.sortOrder}</span>`
                                    : '<span class="rounded bg-slate-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold kx-subtle">CLIENT</span>'
                                }
                                ${
                                  isComm
                                    ? canPf
                                      ? '<span class="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-[#00D2FF]">PORTFOLIO ON</span>'
                                      : '<span class="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300">PORTFOLIO OFF</span>'
                                    : ''
                                }
                                ${
                                  isOfficial
                                    ? isInHero
                                      ? '<span class="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-[#00D2FF]">IN HERO</span>'
                                      : '<span class="rounded bg-slate-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold kx-subtle">NOT IN HERO</span>'
                                    : ''
                                }
                              </p>
                              <p class="mt-0.5 text-xs kx-muted">${esc(u.email)}${dateLabel ? ` · <span class="font-semibold text-emerald-700 dark:text-emerald-400">${esc(dateLabel)}</span>` : ''} · Wallet: <span class="font-mono font-semibold kx-text">৳${Number(wal?.balance || 0).toLocaleString()}</span> · AI CV: <span class="font-mono font-semibold ${isPrim ? 'text-emerald-600 dark:text-emerald-400' : aiUsed >= aiMax ? 'text-rose-600 dark:text-rose-400' : 'kx-text'}">${isPrim ? 'Unlimited' : `${aiUsed}/${aiMax}`}</span>${mem ? ` · Slug: <span class="font-mono">${esc(mem.portfolioSlug)}</span>` : ''}</p>
                            </div>
                          </div>
                          <div class="flex flex-wrap gap-2">
                            ${
                              !mem
                                ? `
                                  <button type="button" data-admin-quick-tier="community" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}" data-photo="${esc(u.photoUrl || '')}" class="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500">
                                    + Add to Network
                                  </button>
                                  <button type="button" data-admin-quick-tier="core" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}" data-photo="${esc(u.photoUrl || '')}" class="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                                    + Add as Official Member
                                  </button>
                                `
                                : isComm
                                  ? `
                                    <button type="button" data-admin-toggle-portfolio="${esc(u.uid)}" class="rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                                      canPf
                                        ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 hover:bg-rose-500/10 hover:text-rose-600 hover:border-rose-500/40 dark:text-[#00D2FF]'
                                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                                    }">
                                      ${canPf ? 'Portfolio: ON' : 'Portfolio: OFF'}
                                    </button>
                                    <button type="button" data-admin-quick-tier="core" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}" data-photo="${esc(u.photoUrl || '')}" class="rounded-lg border border-sky-500/40 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/15 dark:text-[#00D2FF]">Move to Official Members</button>
                                  `
                                  : ''
                            }
                            <button type="button" data-admin-edit-member="${esc(u.uid)}" class="kx-card rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-orange-500">
                              Edit Full Profile
                            </button>
                            ${
                              !isPrim && aiUsed > 0
                                ? `<button type="button" data-reset-ai-cv="${esc(u.uid)}" data-reset-ai-email="${esc(u.email)}" class="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300">Reset AI CV (3)</button>`
                                : ''
                            }
                            ${
                              mem
                                ? `<a href="/portfolio/${esc(mem.portfolioSlug)}" class="kx-card rounded-lg px-3 py-1.5 text-xs font-semibold kx-text hover:border-sky-500">View Live ↗</a>`
                                : ''
                            }
                            ${
                              !isPrim
                                ? isDelAdmin
                                  ? `<button type="button" data-admin-revoke="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Revoke Admin</button>`
                                  : `<button type="button" data-admin-grant="${esc(u.uid)}" class="rounded-lg border border-sky-500/40 px-3 py-1.5 text-xs font-semibold text-sky-600 hover:bg-sky-500/15 dark:text-[#00D2FF]">Make Admin</button>`
                                : ''
                            }
                            ${
                              mem
                                ? `<button type="button" data-admin-remove-member="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Delete Profile</button>`
                                : ''
                            }
                          </div>
                        </div>

                        <form class="admin-member-form mt-4 grid grid-cols-1 gap-2.5 border-t-2 border-slate-300 pt-3.5 sm:grid-cols-12 dark:border-slate-600/80" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}">
                          ${
                            isOfficial
                              ? `<input type="hidden" name="memberTier" value="core" />
                                 <input name="roleTitle" type="text" required value="${esc(mem?.roleTitle || 'KLORIX Specialist')}" placeholder="Official Post / Title" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-4" />
                                 <input name="department" type="text" value="${esc(mem?.department || 'KLORIX Core Team')}" placeholder="Department / Specialty" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
                                 <div class="sm:col-span-5">
                                   ${renderImageField({ id: fieldId, name: 'avatarUrl', value: mem?.avatarUrl || u.photoUrl || '', placeholder: 'Portfolio Photo URL or Upload', alpha: true, compact: true })}
                                 </div>`
                              : `<select name="memberTier" class="kx-input rounded-lg px-2.5 py-2 text-xs font-semibold sm:col-span-3">
                                   <option value="community" ${!mem || isComm ? 'selected' : ''}>Network (Portfolio Included)</option>
                                   <option value="core">Official Member (Team Roster)</option>
                                 </select>
                                 <input name="roleTitle" type="text" required value="${esc(mem?.roleTitle || 'Network Creator')}" placeholder="Official Post / Title" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
                                 <input name="department" type="text" value="${esc(mem?.department || 'KLORIX Network')}" placeholder="Department / Specialty" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-2" />
                                 <div class="sm:col-span-4">
                                   ${renderImageField({ id: fieldId, name: 'avatarUrl', value: mem?.avatarUrl || u.photoUrl || '', placeholder: 'Portfolio Photo URL or Upload', alpha: true, compact: true })}
                                 </div>`
                          }
                          <div class="flex flex-wrap items-center justify-between gap-3 sm:col-span-12">
                            <div class="flex flex-wrap items-center gap-4 text-xs">
                              ${
                                isOfficial
                                  ? `<span class="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">Official Team Member · Roster &amp; Portfolio enabled automatically</span>`
                                  : `<label class="flex cursor-pointer items-center gap-1.5 kx-text">
                                       <input name="canCustomize" type="checkbox" ${canPf ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                                       <span>Allow Portfolio Editing</span>
                                     </label>`
                              }
                              <label class="flex items-center gap-1.5 kx-subtle">
                                <span>Serial #</span>
                                <input name="sortOrder" type="number" min="1" max="999" value="${esc(mem?.sortOrder ?? 10)}" class="kx-input w-16 rounded-md px-2 py-1 font-mono text-xs" />
                              </label>
                            </div>
                            <button type="submit" class="rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                              ${mem ? 'Save Role & Photo' : 'Activate Account'}
                            </button>
                          </div>
                        </form>

                        ${
                          !isOfficial && standaloneProfiles.length
                            ? `
                          <form class="admin-link-profile-form mt-3.5 flex flex-col gap-2 rounded-lg border-2 border-orange-500/60 bg-orange-500/10 p-3 sm:flex-row sm:items-center" data-target-uid="${esc(u.uid)}" data-user-name="${esc(u.displayName)}" data-user-email="${esc(u.email)}" data-user-photo="${esc(u.photoUrl || '')}">
                            <div class="min-w-0 flex-1">
                              <p class="text-[11px] font-bold text-orange-700 dark:text-[#FF5500]">Connect Existing Official Member Profile (Manual Link Only)</p>
                              <p class="text-[11px] kx-muted">Manually link this account to an unconnected Official Member profile so they can edit it from their dashboard.</p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2 sm:shrink-0">
                              <select name="sourceMemberId" required class="kx-input rounded-lg px-2.5 py-2 text-xs font-semibold">
                                <option value="">— Select Existing Profile —</option>
                                ${standaloneProfiles
                                  .map(
                                    (pm) =>
                                      `<option value="${esc(pm.uid)}">#${esc(pm.sortOrder ?? 10)} ${esc(pm.displayName)} — ${esc(pm.roleTitle)}${pm.featured === true ? ' (In Hero)' : ''}</option>`,
                                  )
                                  .join('')}
                              </select>
                              <button type="submit" class="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-500">
                                Connect Profile
                              </button>
                            </div>
                          </form>
                        `
                            : ''
                        }
                      </div>
                    `;
                    })
                    .join('')
                : `<p class="rounded-xl border-2 border-dashed kx-border p-6 text-center text-sm kx-muted">No accounts match${userQuery ? ` "<strong>${esc(userQuery)}</strong>"` : ` the <strong>${esc(activeUserFilter)}</strong> filter`}.</p>`
            }
          </div>
        </div>

        ${
          showStandaloneInTab && standaloneFiltered.length
            ? `
          <div class="kx-admin-section-box is-unlinked-section rounded-2xl p-6">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-500/60 pb-3 dark:border-amber-400/50">
              <div>
                <h3 class="font-display text-lg font-bold text-amber-800 dark:text-amber-300">Unconnected Official Member Profiles (${standaloneFiltered.length})</h3>
                <p class="mt-0.5 text-xs kx-muted">Not linked to any registered account yet. When they sign up, choose their profile in <strong>Connect Profile</strong> on their account card above.</p>
              </div>
              <span class="rounded-lg border-2 border-amber-500/60 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-bold text-amber-800 dark:text-amber-300">SEPARATE SECTION</span>
            </div>
            <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              ${standaloneFiltered
                .map((pm) => {
                  const pic = pm.avatarUrl || pm.heroPhotoUrl || '';
                  return `
                    <div class="kx-admin-user-card is-unlinked flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
                      <div class="flex min-w-0 items-center gap-3">
                        <div class="kx-card flex h-12 w-12 shrink-0 items-end justify-center overflow-hidden rounded-xl border-2 border-amber-500/50">
                          ${
                            pic
                              ? `<img src="${esc(pic)}" alt="${esc(pm.displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-contain object-bottom" />`
                              : `<span class="mb-3 font-display text-xs font-bold text-sky-600 dark:text-[#00D2FF]">${esc(initialsOf(pm.displayName))}</span>`
                          }
                        </div>
                        <div class="min-w-0">
                          <p class="truncate font-display text-sm font-bold kx-text">
                            #${esc(pm.sortOrder ?? 10)} ${esc(pm.displayName)}
                            ${pm.featured === true ? '<span class="ml-1.5 rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-700 dark:text-[#00D2FF]">IN HERO</span>' : ''}
                            <span class="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-800 dark:text-amber-300">UNLINKED</span>
                          </p>
                          <p class="truncate text-xs kx-muted">${esc(pm.roleTitle)} · <span class="font-mono text-[11px]">/${esc(pm.portfolioSlug)}</span></p>
                        </div>
                      </div>
                      <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" data-admin-edit-member="${esc(pm.uid)}" class="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500">Edit Profile</button>
                        <a href="/portfolio/${esc(pm.portfolioSlug)}" class="kx-card rounded-lg px-2.5 py-1.5 text-xs font-semibold kx-text hover:border-sky-500">View ↗</a>
                        <button type="button" data-admin-remove-member="${esc(pm.uid)}" class="rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Delete Profile</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
            : ''
        }
        `;
        })()}
      </div>
    `;
  } else if (tab === 'wallets') {
    const pendingDeposits = data.transactions.filter((t) => t.type === 'deposit' && t.status === 'pending');
    panelHtml = `
      <div class="space-y-6">
        <!-- Pending Payment & Recharge Alerts -->
        <div class="kx-card rounded-2xl border-orange-500/45 p-6">
          <h2 class="font-display text-xl font-bold kx-text">Pending bKash / Nagad Payment &amp; Recharge Alerts (${pendingDeposits.length})</h2>
          <p class="mt-1 text-xs kx-muted">Includes both Wallet Recharges and Direct Order TrxID payments submitted by clients.</p>
          <div class="mt-4 space-y-3">
            ${
              pendingDeposits.length
                ? pendingDeposits
                    .map((t) => {
                      const isDirect = String(t.note || '').startsWith('Direct Order Payment:');
                      return `
                        <div class="kx-card-alt flex flex-wrap items-center justify-between gap-4 rounded-xl p-4">
                          <div>
                            <p class="font-display text-sm font-bold kx-text">
                              ${esc(t.userName)}
                              <span class="font-mono text-sky-600 dark:text-[#00D2FF]">৳${Number(t.amount).toLocaleString()}</span>
                              <span class="ml-2 font-mono text-[11px] font-bold ${isDirect ? 'text-orange-600 dark:text-[#FF5500]' : 'text-emerald-600 dark:text-emerald-400'}">${isDirect ? 'DIRECT ORDER TRX' : 'WALLET RECHARGE'}</span>
                            </p>
                            <p class="text-xs kx-muted">${esc(t.userEmail)} · ${esc(t.paymentMethod)} · TrxID: <span class="font-mono font-semibold kx-text">${esc(t.referenceId)}</span></p>
                            ${t.note ? `<p class="mt-0.5 text-xs kx-subtle">${esc(t.note)}</p>` : ''}
                          </div>
                          <div class="flex gap-2">
                            <button type="button" data-approve-tx="${esc(t.id)}" class="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500">${isDirect ? 'Verify & Confirm Order' : 'Approve & Credit'}</button>
                            <button type="button" data-reject-tx="${esc(t.id)}" class="rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Reject</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')
                : '<p class="text-xs kx-muted">No pending payment alerts right now.</p>'
            }
          </div>
        </div>

        <!-- Direct Manual Credit -->
        <form id="admin-credit-form" class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Direct Wallet Credit</h3>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select id="ac-uid" required class="kx-input rounded-lg px-3 py-2.5 text-xs">
              ${data.users.map((u) => `<option value="${esc(u.uid)}">${esc(u.displayName)} (${esc(u.email)})</option>`).join('')}
            </select>
            <input id="ac-amount" type="number" min="10" required placeholder="Amount ৳" class="kx-input rounded-lg px-3 py-2.5 font-mono text-xs" />
            <input id="ac-note" type="text" placeholder="Credit Reason" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <button type="submit" class="rounded-lg bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Credit Wallet</button>
          </div>
        </form>

        <!-- Manual Payment Accounts (bKash, Nagad, Rocket) -->
        <form id="admin-payment-config-form" class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-lg font-bold text-orange-600 dark:text-[#FF5500]">Manual Payment Accounts (bKash · Nagad · Rocket)</h3>
              <p class="mt-0.5 text-xs kx-muted">Clients see these numbers automatically when checking out via TrxID or recharging their KLORIX Wallet.</p>
            </div>
            <button type="submit" class="rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500">Save Payment Numbers</button>
          </div>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">bKash Personal Number</label>
              <input id="sc-bkash" type="text" maxlength="40" value="${esc(siteConfig.bkashNumber || '+880 1838 403958')}" placeholder="+880 1XXX-XXXXXX" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Nagad Personal Number</label>
              <input id="sc-nagad" type="text" maxlength="40" value="${esc(siteConfig.nagadNumber || '+880 1838 403958')}" placeholder="+880 1XXX-XXXXXX" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Rocket Personal Number</label>
              <input id="sc-rocket" type="text" maxlength="40" value="${esc(siteConfig.rocketNumber || '+880 1838 403958')}" placeholder="+880 1XXX-XXXXXX" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div class="md:col-span-3">
              <label class="mb-1 block text-[11px] kx-subtle">Payment Instructions Note</label>
              <input id="sc-pay-note" type="text" maxlength="300" value="${esc(siteConfig.paymentInstructions || '')}" placeholder="Send Money (Personal) and enter your Transaction ID (TrxID) below." class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>
        </form>

        <!-- Service, Tool & Product Orders (With Full Credential, Note, File & Image Delivery + Email Client) -->
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">All Client Orders &amp; Delivery Desk (${data.orders.length})</h3>
          <p class="mt-1 text-xs kx-muted">Set status (Pending / In Progress / Completed), send username/password, license keys, setup notes, files, or delivery screenshots directly to the client's Dashboard → My Orders.</p>
          <div class="mt-4 space-y-4">
            ${
              data.orders.length
                ? data.orders
                    .map((o) => {
                      const safeKey = o.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
                      const imgFieldId = `odimg_${safeKey}`;
                      const fileUrlId = `odfile_${safeKey}`;
                      const fileNameId = `odfname_${safeKey}`;
                      const hasDel = Boolean(o.deliveryCredentials || o.deliveryNote || o.deliveryImageUrl || o.deliveryFileUrl);
                      const mailSubject = encodeURIComponent(`KLORIX TECH Order Delivery: ${o.serviceTitle || 'Your Order'}`);
                      const mailBody = encodeURIComponent(
                        `Hello ${o.userName || 'Client'},\n\nYour KLORIX TECH order "${o.serviceTitle}" is ${formatOrderStatusLabel(o.status)}.\n\n${o.deliveryCredentials ? `Credentials / Access:\n${o.deliveryCredentials}\n\n` : ''}${o.deliveryNote ? `Instructions:\n${o.deliveryNote}\n\n` : ''}You can also view your delivery & attachments anytime inside your KLORIX Dashboard → My Orders.\n\n— KLORIX TECH Team`,
                      );
                      return `
                  <div class="kx-card-alt rounded-xl p-4 text-xs">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="font-bold kx-text">
                          ${esc(o.serviceTitle)}
                          <span class="text-sky-600 dark:text-[#00D2FF]">(${esc(o.itemType)})</span>
                          <span class="ml-1.5 font-mono text-[10px] font-bold uppercase ${statusTone(o.status)}">[${esc(formatOrderStatusLabel(o.status))}]</span>
                          ${hasDel ? '<span class="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">DELIVERY SENT</span>' : ''}
                        </p>
                        <p class="mt-0.5 kx-muted">${esc(o.userName)} (${esc(o.userEmail)}) · Paid: <span class="font-mono font-semibold kx-text">৳${Number(o.amountPaid || 0).toLocaleString()}</span> · ${esc(o.paymentMethod || 'Wallet')}${o.transactionId ? ` (Trx: <span class="font-mono">${esc(o.transactionId)}</span>)` : ''}</p>
                        <p class="mt-1 kx-subtle">Brief: ${esc(o.requirements || 'Standard')}</p>
                        ${o.assignedMemberName ? `<p class="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">Assigned Specialist: ${esc(o.assignedMemberName)}</p>` : ''}
                      </div>
                      <div class="flex flex-wrap items-center gap-2 shrink-0">
                        <button type="button" data-open-order="${esc(o.id)}" class="kx-card rounded-lg px-3 py-1.5 text-[11px] font-semibold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">Preview Delivery</button>
                        <a href="mailto:${esc(o.userEmail)}?subject=${mailSubject}&body=${mailBody}" class="kx-card rounded-lg px-3 py-1.5 text-[11px] font-semibold text-orange-600 hover:border-orange-500 dark:text-[#FF5500]">Email Client ✉</a>
                        ${
                          o.status === 'pending'
                            ? `<button type="button" data-quick-confirm-order="${esc(o.id)}" class="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500">Quick Confirm</button>`
                            : ''
                        }
                      </div>
                    </div>

                    <form class="admin-order-delivery-form mt-3.5 grid grid-cols-1 gap-2.5 border-t kx-border pt-3.5 md:grid-cols-12" data-order-id="${esc(o.id)}">
                      <div class="md:col-span-3">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Order Status</label>
                        <select name="status" class="kx-input w-full rounded-lg px-2.5 py-2 text-xs font-semibold">
                          <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>PENDING</option>
                          <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>IN PROGRESS</option>
                          <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>COMPLETED</option>
                          <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>CANCELLED</option>
                        </select>
                      </div>
                      <div class="md:col-span-9">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Delivery Message / Setup Instructions</label>
                        <input name="deliveryNote" type="text" maxlength="1500" value="${esc(o.deliveryNote || '')}" placeholder="e.g. Login via browser, change recovery settings or invite sent to your Gmail..." class="kx-input w-full rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div class="md:col-span-6">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Username / Password / License Key / Access Text</label>
                        <textarea name="deliveryCredentials" rows="2" maxlength="1200" placeholder="Email / Username: ...&#10;Password / Key / Invite Link: ..." class="kx-input w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(o.deliveryCredentials || '')}</textarea>
                      </div>
                      <div class="md:col-span-6">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Delivery Screenshot / Image (Upload or URL)</label>
                        ${renderImageField({ id: imgFieldId, name: 'deliveryImageUrl', value: o.deliveryImageUrl || '', placeholder: 'Paste screenshot URL or Upload', alpha: false, compact: true })}
                      </div>
                      <div class="md:col-span-5">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Attach File (Upload <=240KB or Google Drive Link)</label>
                        <div class="flex items-center gap-1.5">
                          <input id="${fileUrlId}" name="deliveryFileUrl" type="text" value="${esc(o.deliveryFileUrl || '')}" placeholder="Paste Drive/file URL or Upload file" class="kx-input w-full min-w-0 rounded-lg px-2.5 py-2 text-xs" />
                          <label class="kx-card inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-orange-600 hover:border-orange-500 dark:text-[#FF5500]" title="Upload PDF, TXT, ZIP, DOCX (max 240KB)">
                            <i data-lucide="paperclip" class="h-3.5 w-3.5"></i>
                            <span class="hidden sm:inline">File</span>
                            <input type="file" data-file-upload-target="${fileUrlId}" data-file-name-target="${fileNameId}" class="hidden" />
                          </label>
                        </div>
                      </div>
                      <div class="md:col-span-4">
                        <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">File Label / Filename</label>
                        <input id="${fileNameId}" name="deliveryFileName" type="text" maxlength="160" value="${esc(o.deliveryFileName || '')}" placeholder="e.g. License-Guide.pdf or Course-Pack.zip" class="kx-input w-full rounded-lg px-2.5 py-2 text-xs" />
                      </div>
                      <div class="md:col-span-3 flex items-end">
                        <button type="submit" class="w-full rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                          Save &amp; Send Delivery
                        </button>
                      </div>
                    </form>
                  </div>
                `;
                    })
                    .join('')
                : '<p class="text-xs kx-muted">No client orders yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'catalog') {
    const cloudMap = new Map((data.services || []).map((s) => [s.id, s]));
    const mergedCatalog = [
      ...(data.services || []).map((s) => ({ ...s, _inCloud: true })),
      ...DEFAULT_CATALOG.filter((d) => !cloudMap.has(d.id)).map((d) => ({ ...d, _inCloud: false })),
    ].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

    const editItem = state.adminEditCatalogId ? mergedCatalog.find((c) => c.id === state.adminEditCatalogId) || null : null;
    const catFilter = state.adminCatalogFilter || 'all';
    const catQuery = String(state.adminCatalogSearch || '').trim().toLowerCase();
    const filteredCatalog = mergedCatalog.filter((s) => {
      if (catFilter !== 'all' && s.itemType !== catFilter) return false;
      if (catQuery && !`${s.title} ${s.category} ${s.description}`.toLowerCase().includes(catQuery)) return false;
      return true;
    });

    panelHtml = `
      <div class="space-y-6">
        <!-- Tools Banner Editor -->
        <form id="admin-tools-banner-form" class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Tools Page Banner Settings</h2>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input id="tb-kicker" type="text" value="${esc(toolsBanner.kicker)}" placeholder="Banner Kicker" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="tb-headline" type="text" value="${esc(toolsBanner.headline)}" placeholder="Banner Headline" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <div>
              ${renderImageField({ id: 'tb-image', value: toolsBanner.primaryImageUrl || '', placeholder: 'Optional Banner Image URL or Upload', alpha: false })}
            </div>
            <input id="tb-cta" type="text" value="${esc(toolsBanner.ctaLabel || 'Recharge Wallet')}" placeholder="Button Label" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <textarea id="tb-desc" rows="2" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-2">${esc(toolsBanner.description)}</textarea>
          </div>
          <button type="submit" class="mt-3 rounded-lg bg-sky-600 px-5 py-2 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Save Tools Banner</button>
        </form>

        <!-- Add OR Edit Service / Tool / Digital Product (With Image Upload & Serial Order!) -->
        <form id="admin-catalog-form" class="kx-card rounded-2xl p-6 ${editItem ? 'border-orange-500/60 ring-1 ring-orange-500/25' : ''}">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="font-display text-lg font-bold kx-text">
                ${editItem ? `Editing Product: ${esc(editItem.title)}` : 'Add New Service, Tool, or Digital Product'}
              </h2>
              <p class="mt-1 text-xs kx-muted">
                ${editItem ? 'Update image, title, description, price, or serial order below and click Update Product.' : 'Upload a product/service thumbnail image or paste an image URL, set price & details, and publish live.'}
              </p>
            </div>
            ${
              editItem
                ? `<button type="button" id="btn-cancel-edit-catalog" class="kx-card-alt rounded-lg px-3.5 py-2 text-xs font-semibold kx-text hover:border-rose-500">Cancel Edit ✕</button>`
                : ''
            }
          </div>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-6">
            <select id="cat-type" class="kx-input rounded-lg px-3 py-2.5 text-xs font-semibold md:col-span-2">
              <option value="digital-product" ${(editItem?.itemType || 'digital-product') === 'digital-product' ? 'selected' : ''}>Digital Product (Canva / AI Pro / Software)</option>
              <option value="service" ${editItem?.itemType === 'service' ? 'selected' : ''}>Agency Service</option>
              <option value="tool" ${editItem?.itemType === 'tool' ? 'selected' : ''}>Tool (In-House Free/Premium or External)</option>
            </select>
            <input id="cat-title" type="text" required value="${esc(editItem?.title || '')}" placeholder="Title (e.g. Keyword Research Tool or Canva Pro)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-2" />
            <input id="cat-category" type="text" required value="${esc(editItem?.category || '')}" placeholder="Category (SEO Tool / AI Pro / Canva / Software)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-2" />
            <select id="cat-access-mode" class="kx-input rounded-lg px-3 py-2.5 text-xs font-semibold md:col-span-2" title="Choose Free (Account Required) or Premium Paid">
              <option value="free" ${Number(editItem?.price ?? 0) <= 0 ? 'selected' : ''}>Free Access (৳0 · Account Required)</option>
              <option value="premium" ${Number(editItem?.price ?? 0) > 0 ? 'selected' : ''}>Paid / Premium (Payment Required)</option>
            </select>
            <input id="cat-price" type="number" min="0" value="${esc(editItem?.price ?? 0)}" placeholder="Price ৳ (0 = Free)" class="kx-input rounded-lg px-3 py-2.5 font-mono text-xs" />
            <input id="cat-unit" type="text" value="${esc(editItem?.billingUnit || '')}" placeholder="Unit (e.g. Free · Account Required, 1 Month, Lifetime)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-2" />
            <input id="cat-order" type="number" min="1" max="999" value="${esc(editItem?.order ?? mergedCatalog.length + 1)}" placeholder="Order #" title="Display Serial Order" class="kx-input rounded-lg px-3 py-2.5 font-mono text-xs" />
            <input id="cat-url" type="text" value="${esc(editItem?.actionUrl || '')}" placeholder="External URL or Google Drive share link (auto-converts to direct 1-click download)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-6" />
            <div class="md:col-span-6">
              <label class="mb-1 block text-[11px] kx-subtle">Tool Banner / Product Thumbnail Image (Upload File OR Paste URL — Optional)</label>
              ${renderImageField({ id: 'cat-img', value: editItem?.imageUrl || '', placeholder: 'https://.../tool-banner.jpg or click Upload', alpha: false, label: editItem?.title || 'klorix-tool-banner' })}
            </div>
            <input id="cat-deliv" type="text" value="${esc(Array.isArray(editItem?.deliverables) ? editItem.deliverables.join(', ') : '')}" placeholder="Deliverables / Features (comma separated, max 6)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-6" />
            <textarea id="cat-desc" rows="2" required placeholder="Short description of what this tool, service, or product does..." class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-6">${esc(editItem?.description || '')}</textarea>

            <!-- ADMIN SINGLE-FILE HTML + CSS + JS IN-HOUSE TOOL BUILDER -->
            <div class="kx-card-alt rounded-xl border border-sky-500/35 p-4 md:col-span-6">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="font-display text-xs font-bold text-sky-700 dark:text-[#00D2FF]">
                    In-House Tool Code Box (Paste Single-File HTML + CSS + JS)
                  </p>
                  <p class="mt-0.5 text-[11px] kx-muted">
                    Select <strong>Tool</strong> above and paste any complete single-file HTML/CSS/JS tool below (or upload an <code>.html</code> file). If Price is <strong>৳0</strong> it opens <strong>FREE</strong> after sign-in; if Price &gt; 0 users pay before opening!
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <label class="kx-card inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">
                    <i data-lucide="file-code-2" class="h-3.5 w-3.5"></i>
                    <span>Upload .html File</span>
                    <input id="cat-tool-file" type="file" accept=".html,.htm,.txt" class="hidden" />
                  </label>
                  <button type="button" id="btn-clear-tool-code" class="rounded-lg border border-rose-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-300">
                    Clear Code
                  </button>
                </div>
              </div>
              <textarea
                id="cat-tool-code"
                rows="8"
                spellcheck="false"
                placeholder="<!DOCTYPE html>&#10;<html>&#10;  <head><style>/* Your CSS here */</style></head>&#10;  <body>&#10;    <!-- Paste your complete single-file HTML + CSS + JS tool code here -->&#10;    <script>/* Your JS here */</script>&#10;  </body>&#10;</html>"
                class="kx-input mt-3 w-full rounded-xl px-3.5 py-3 font-mono text-xs leading-relaxed"
              >${esc(editItem?.toolHtmlCode || '')}</textarea>
              <p class="mt-1.5 text-[10px] kx-subtle">
                Runs securely inside an isolated sandboxed tool workspace on KLORIX (supports JavaScript, CSS, forms &amp; CSV/file downloads; max 350 KB).
              </p>
            </div>
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" class="rounded-lg bg-orange-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-500">
              ${editItem ? 'Update Offering Live' : 'Publish New Offering'}
            </button>
            ${editItem ? '<span class="text-xs kx-subtle">Edits are saved to Firestore Cloud and update the live storefront immediately.</span>' : ''}
          </div>
        </form>

        <!-- All Products, Services & Tools (Cloud + Built-in — Every Single Item Editable!) -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-display text-lg font-bold kx-text">All Store Products, Services &amp; Tools (${mergedCatalog.length})</h3>
              <p class="mt-0.5 text-xs kx-muted">Click <strong>Edit</strong> on any item below to change its banner photo, Free/Premium price, title, description, or HTML/CSS/JS tool code.</p>
            </div>
            ${
              data.services.length < DEFAULT_CATALOG.length
                ? `<button type="button" id="btn-sync-default-catalog" class="rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                    Sync All Built-in Products to Cloud
                  </button>`
                : ''
            }
          </div>

          <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex flex-wrap gap-1.5">
              ${[
                ['all', `All (${mergedCatalog.length})`],
                ['digital-product', `Digital Products (${mergedCatalog.filter((x) => x.itemType === 'digital-product').length})`],
                ['service', `Services (${mergedCatalog.filter((x) => x.itemType === 'service').length})`],
                ['tool', `Tools (${mergedCatalog.filter((x) => x.itemType === 'tool').length})`],
              ]
                .map(
                  ([key, label]) => `
                <button type="button" data-admin-cat-filter="${key}" class="rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  catFilter === key
                    ? 'border-sky-600 bg-sky-600 text-white dark:border-[#00D2FF] dark:bg-[#00D2FF] dark:text-[#081024]'
                    : 'kx-card-alt kx-text hover:border-sky-500'
                }">${label}</button>
              `,
                )
                .join('')}
            </div>
            <input
              id="admin-catalog-search"
              type="search"
              value="${esc(state.adminCatalogSearch || '')}"
              placeholder="Search products or tools..."
              class="kx-input w-full rounded-lg px-3 py-2 text-xs sm:w-64"
            />
          </div>

          <div class="mt-4 max-h-[560px] space-y-2.5 overflow-y-auto pr-1">
            ${
              filteredCatalog.length
                ? filteredCatalog
                    .map((s) => {
                      const isFreeItem = Number(s.price || 0) <= 0;
                      const isInteractive = isInteractiveInHouseTool(s);
                      const hasCode = Boolean(String(s.toolHtmlCode || '').trim());
                      return `
                  <div class="kx-card-alt flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs ${state.adminEditCatalogId === s.id ? 'border-orange-500/60 bg-orange-500/5' : ''}">
                    <div class="flex min-w-0 items-center gap-3">
                      <span class="font-mono text-[11px] font-bold kx-subtle">#${esc(s.order ?? '—')}</span>
                      ${
                        s.imageUrl
                          ? `<img src="${esc(s.imageUrl)}" alt="${esc(s.title)}" class="h-10 w-10 shrink-0 rounded-lg object-cover border kx-border" />`
                          : `<div class="kx-card flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-[10px] font-bold text-sky-600 dark:text-[#00D2FF]">${esc((s.category || 'KX').slice(0, 3).toUpperCase())}</div>`
                      }
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-mono font-semibold uppercase text-sky-600 dark:text-[#00D2FF]">${esc(s.itemType)}</span>
                          <span class="kx-subtle">· ${esc(s.category)}</span>
                          <span class="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${s._inCloud ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-slate-500/15 kx-subtle'}">${s._inCloud ? 'Cloud' : 'Built-in'}</span>
                          ${isFreeItem ? '<span class="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">FREE</span>' : ''}
                          ${hasCode ? '<span class="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-sky-700 dark:text-[#00D2FF]">HTML/JS CODE</span>' : ''}
                        </div>
                        <p class="mt-0.5 truncate font-bold kx-text">${esc(s.title)} — <span class="font-mono ${isFreeItem ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600 dark:text-[#FF5500]'}">${isFreeItem ? 'FREE' : `৳${Number(s.price || 0).toLocaleString()}`}</span> / ${esc(s.billingUnit || 'unit')}</p>
                      </div>
                    </div>
                    <div class="flex shrink-0 items-center gap-2">
                      ${isInteractive ? `<a href="${cleanToolPath(s.id)}" class="kx-card rounded-lg px-3 py-1.5 font-semibold text-emerald-600 hover:border-emerald-500 dark:text-emerald-400">Open ↗</a>` : ''}
                      <button type="button" data-edit-catalog="${esc(s.id)}" class="rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Edit</button>
                      ${
                        s._inCloud
                          ? `<button type="button" data-del-catalog="${esc(s.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Delete</button>`
                          : ''
                      }
                    </div>
                  </div>
                `;
                    })
                    .join('')
                : '<p class="py-6 text-center text-xs kx-muted">No matching products found.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'certificates') {
    panelHtml = `
      <div class="space-y-6">
        <form id="admin-cert-form" class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Register Student ID &amp; Certificate Record</h2>
          <p class="mt-1 text-xs kx-muted">Public visitors only see verification confirmation when they enter the exact Student ID on the Certificates page.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input id="cf-code" type="text" required placeholder="Student ID / Certificate ID (e.g. KLX-2026-09)" class="kx-input rounded-lg px-3 py-2.5 font-mono text-xs" />
            <input id="cf-student" type="text" required placeholder="Student Full Name" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cf-course" type="text" required placeholder="Course / Program Title" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cf-instructor" type="text" value="Tahasin Ahammed" placeholder="Instructor" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cf-date" type="text" value="2026" placeholder="Issue Date" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cf-grade" type="text" value="A+ Distinction" placeholder="Grade / Achievement" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Save Student ID Record</button>
        </form>
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Registered Student IDs &amp; Certificates (${data.certificates.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${data.certificates
              .map(
                (c) => `
              <div class="kx-card-alt flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
                <div><span class="font-mono font-bold text-sky-600 dark:text-[#00D2FF]">${esc(c.certificateCode)}</span> · <strong class="kx-text">${esc(c.studentName)}</strong> — <span class="kx-muted">${esc(c.courseTitle)} (${esc(c.issueDate)})</span></div>
                <div class="flex items-center gap-2">
                  <button type="button" data-view-cert="${esc(c.certificateCode)}" class="rounded-lg border border-sky-500/40 px-3 py-1 font-semibold text-sky-600 hover:bg-sky-500/15 dark:text-[#00D2FF]">Preview</button>
                  <button type="button" data-del-cert="${esc(c.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1 font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Delete</button>
                </div>
              </div>
            `,
              )
              .join('') || '<p class="text-xs kx-muted">No Firestore Student IDs added yet.</p>'}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'posts') {
    panelHtml = `
      <div class="space-y-6">
        <form id="admin-post-form" class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Publish Home Page Announcement or Post</h2>
          <p class="mt-1 text-xs kx-muted">Every post published here immediately appears in the Announcements section on the Home page.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input id="ps-title" type="text" required placeholder="Post / Announcement Title" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="ps-cat" type="text" value="Announcement" placeholder="Category" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <div class="md:col-span-2">
              <label class="mb-1 block text-[11px] kx-subtle">Optional Cover Image (Upload File OR Paste URL)</label>
              ${renderImageField({ id: 'ps-img', value: '', placeholder: 'https://.../announcement.jpg or click Upload', alpha: false })}
            </div>
            <textarea id="ps-content" rows="3" required placeholder="Announcement message or article content..." class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-2"></textarea>
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Publish Post</button>
        </form>
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Published Posts (${data.posts.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${data.posts
              .map(
                (p) => `
              <div class="kx-card-alt flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
                <div><strong class="kx-text">${esc(p.title)}</strong> <span class="text-sky-600 dark:text-[#00D2FF]">(${esc(p.category)})</span><p class="mt-0.5 kx-muted">${esc(p.summary)}</p></div>
                <button type="button" data-del-post="${esc(p.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1 font-semibold text-rose-600 dark:text-rose-300">Delete</button>
              </div>
            `,
              )
              .join('') || '<p class="text-xs kx-muted">No announcements published yet.</p>'}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'inquiries') {
    panelHtml = `
      <div class="kx-card rounded-2xl p-6">
        <h2 class="font-display text-xl font-bold kx-text">Client Inquiries &amp; Inbox (${data.inquiries.length})</h2>
        <p class="mt-1 text-xs kx-muted">Reply directly here — your answer appears immediately inside the client's Dashboard Inbox.</p>
        <div class="mt-4 space-y-3">
          ${data.inquiries
            .map(
              (inq) => `
            <div class="kx-card-alt rounded-xl p-4 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-bold kx-text">${esc(inq.name)} <span class="font-normal kx-subtle">(${esc(inq.email)})</span> · <span class="text-sky-600 dark:text-[#00D2FF]">${esc(inq.serviceType)}</span></p>
                <div class="flex items-center gap-2">
                  <select data-inq-status="${esc(inq.id)}" class="kx-input rounded-lg px-2.5 py-1 text-xs">
                    ${['new', 'reviewed', 'resolved'].map((s) => `<option value="${s}" ${inq.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}
                  </select>
                  <button type="button" data-del-inq="${esc(inq.id)}" class="rounded-lg border border-rose-500/40 px-2.5 py-1 text-rose-600 dark:text-rose-300">Delete</button>
                </div>
              </div>
              <p class="mt-2 leading-relaxed kx-muted">${esc(inq.message)}</p>
              ${
                inq.adminReply
                  ? `<div class="mt-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-emerald-700 dark:text-emerald-300"><strong>Replied by ${esc(inq.repliedBy || 'Admin')}:</strong> ${esc(inq.adminReply)}</div>`
                  : ''
              }
              <form class="inbox-reply-form mt-3 flex flex-col gap-2 sm:flex-row" data-inquiry-id="${esc(inq.id)}">
                <input name="replyText" type="text" required maxlength="1400" placeholder="Type reply to client..." class="kx-input flex-1 rounded-lg px-3 py-2 text-xs" />
                <select name="status" class="kx-input rounded-lg px-2.5 py-2 text-xs">
                  <option value="reviewed" ${inq.status === 'reviewed' ? 'selected' : ''}>REVIEWED</option>
                  <option value="resolved" ${inq.status === 'resolved' ? 'selected' : ''}>RESOLVED</option>
                </select>
                <button type="submit" class="rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Send Reply</button>
              </form>
            </div>
          `,
            )
            .join('') || '<p class="text-xs kx-muted">No contact inquiries submitted yet.</p>'}
        </div>
      </div>
    `;
  } else if (tab === 'hero' || tab === 'settings') {
    const dbHeroSlides = (data.slides || []).filter((s) => s.id !== 'slide_tools_banner').sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    const displaySlides = dbHeroSlides.length > 0 ? dbHeroSlides : state.heroSlides || [heroSlide];
    const sortedMembers = [...(data.members || [])].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    panelHtml = `
      <div class="space-y-8">
        <!-- 1. MULTI-SLIDE HERO CAROUSEL MANAGER (Upload OR URL!) -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div>
              <h2 class="font-display text-xl font-bold kx-text">Hero Slides Manager (${displaySlides.length} Slides)</h2>
              <p class="mt-1 text-xs kx-muted">Upload slide images directly from your device OR paste image links. Edit headlines, order, and layout anytime.</p>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <label class="kx-card-alt inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold kx-text">
                <input id="hero-autoplay-toggle" type="checkbox" ${siteConfig.heroAutoPlay !== false ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                <span>Auto-rotate slides (6s)</span>
              </label>
              ${
                dbHeroSlides.length === 0
                  ? `<button type="button" id="btn-seed-hero-slides" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">Save Default 3 Slides to Firestore</button>`
                  : ''
              }
            </div>
          </div>

          <div class="mt-5 space-y-4">
            ${displaySlides
              .map((s, i) => {
                const isSavedInDb = Boolean(dbHeroSlides.find((x) => x.id === s.id));
                const pId = `sl_p_${i}_${s.id.slice(0, 6)}`;
                const sId = `sl_s_${i}_${s.id.slice(0, 6)}`;
                return `
                  <form class="admin-slide-edit-form kx-card-alt rounded-xl p-4" data-slide-id="${esc(s.id)}" data-exists="${isSavedInDb ? '1' : '0'}">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-3">
                      <span class="font-mono text-xs font-bold text-sky-600 dark:text-[#00D2FF]">SLIDE 0${i + 1} · ${isSavedInDb ? 'LIVE IN FIRESTORE' : 'DEFAULT TEMPLATE'}</span>
                      <div class="flex items-center gap-2">
                        <button type="submit" class="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Save Slide</button>
                        ${
                          isSavedInDb
                            ? `<button type="button" data-del-slide="${esc(s.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300">Delete</button>`
                            : ''
                        }
                      </div>
                    </div>

                    <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6">
                      <div>
                        <label class="block text-[11px] kx-subtle">Serial Order</label>
                        <input name="order" type="number" min="1" max="99" value="${esc(s.order ?? i + 1)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs" />
                      </div>
                      <div class="md:col-span-2">
                        <label class="block text-[11px] kx-subtle">Slide Visual Layout</label>
                        <select name="layoutStyle" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs">
                          <option value="team-pyramid" ${s.layoutStyle === 'team-pyramid' ? 'selected' : ''}>Member Cutout PNG Squad (Serial Order)</option>
                          <option value="hex-split" ${s.layoutStyle === 'hex-split' ? 'selected' : ''}>Split Showcase / Custom Images</option>
                          <option value="full-feature" ${s.layoutStyle === 'full-feature' ? 'selected' : ''}>Feature Visual / Products Showcase</option>
                        </select>
                      </div>
                      <div class="md:col-span-3">
                        <label class="block text-[11px] kx-subtle">Top Kicker Label</label>
                        <input name="kicker" type="text" required value="${esc(s.kicker)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div class="md:col-span-4">
                        <label class="block text-[11px] kx-subtle">Slide Headline</label>
                        <input name="headline" type="text" required value="${esc(s.headline)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label class="block text-[11px] kx-subtle">Button Label</label>
                        <input name="ctaLabel" type="text" required value="${esc(s.ctaLabel)}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs" />
                      </div>
                      <div>
                        <label class="block text-[11px] kx-subtle">Button Link</label>
                        <input name="ctaHref" type="text" required value="${esc(s.ctaHref || '/tools')}" placeholder="/tools" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs" />
                      </div>
                      <div class="md:col-span-6">
                        <label class="block text-[11px] kx-subtle">Description</label>
                        <textarea name="description" rows="2" required class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-xs">${esc(s.description)}</textarea>
                      </div>
                      <div class="md:col-span-3">
                        <label class="mb-1 block text-[11px] kx-subtle">Primary Slide Image (Upload OR URL)</label>
                        ${renderImageField({ id: pId, name: 'primaryImageUrl', value: s.primaryImageUrl || '', placeholder: 'https://... or click Upload', alpha: false, compact: true })}
                      </div>
                      <div class="md:col-span-3">
                        <label class="mb-1 block text-[11px] kx-subtle">Secondary Overlay Image (Upload OR URL)</label>
                        ${renderImageField({ id: sId, name: 'secondaryImageUrl', value: s.secondaryImageUrl || '', placeholder: 'https://... or click Upload', alpha: false, compact: true })}
                      </div>
                    </div>
                  </form>
                `;
              })
              .join('')}
          </div>

          <!-- Add New Hero Slide Form -->
          <form id="admin-add-slide-form" class="kx-card-alt mt-6 rounded-xl border-orange-500/35 p-5">
            <h3 class="font-display text-base font-bold kx-text">+ Add Another Hero Slide</h3>
            <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6">
              <input id="ns-order" type="number" min="1" max="99" value="${displaySlides.length + 1}" placeholder="Order #" class="kx-input rounded-lg px-3 py-2 font-mono text-xs" />
              <select id="ns-layout" class="kx-input rounded-lg px-3 py-2 text-xs md:col-span-2">
                <option value="hex-split">Split Showcase / Custom Images</option>
                <option value="full-feature">Feature Visual / Products Showcase</option>
                <option value="team-pyramid">Member Cutout PNG Squad</option>
              </select>
              <input id="ns-kicker" type="text" required placeholder="Kicker (e.g. AI & WEB SYSTEMS)" class="kx-input rounded-lg px-3 py-2 text-xs md:col-span-3" />
              <input id="ns-headline" type="text" required placeholder="Slide Headline" class="kx-input rounded-lg px-3 py-2 text-xs md:col-span-4" />
              <input id="ns-cta" type="text" required value="Explore Now" placeholder="CTA Label" class="kx-input rounded-lg px-3 py-2 text-xs" />
              <input id="ns-href" type="text" required value="/services" placeholder="/services" class="kx-input rounded-lg px-3 py-2 font-mono text-xs" />
              <textarea id="ns-desc" rows="2" required placeholder="Slide description..." class="kx-input rounded-lg px-3 py-2 text-xs md:col-span-6"></textarea>
              <div class="md:col-span-3">
                ${renderImageField({ id: 'ns-img1', value: '', placeholder: 'Primary Slide Image (Upload OR URL)', alpha: false, compact: true })}
              </div>
              <div class="md:col-span-3">
                ${renderImageField({ id: 'ns-img2', value: '', placeholder: 'Secondary Image (Upload OR URL)', alpha: false, compact: true })}
              </div>
            </div>
            <button type="submit" class="mt-4 rounded-lg bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">Add Hero Slide</button>
          </form>
        </div>

        <!-- 2. HERO SQUAD PHOTO STUDIO (Admin-Only Hero Cutout Photos, Slot Picker & Account Linking!) -->
        <div class="kx-card rounded-2xl p-5 sm:p-6">
          ${(() => {
            const userByUid = new Map(data.users.map((u) => [u.uid, u]));
            const officialHeroPool = sortedMembers.filter((m) => m.memberTier !== 'community');
            const heroActiveCount = officialHeroPool.filter((m) => m.featured === true).length;
            const { slots } = resolveHeroSquadSlots(officialHeroPool);
            const hasFar = Boolean(slots['left-far'] || slots['right-far'] || heroActiveCount >= 8);
            const hasEdge = Boolean(hasFar || slots['left-edge'] || slots['right-edge'] || heroActiveCount >= 6);
            const visibleSlots = hasFar
              ? HERO_STAGE_SLOTS
              : hasEdge
                ? HERO_STAGE_SLOTS.filter((s) => s.key !== 'left-far' && s.key !== 'right-far')
                : HERO_STAGE_SLOTS.filter((s) => !['left-far', 'right-far', 'left-edge', 'right-edge'].includes(s.key));
            const gridColsCls =
              visibleSlots.length >= 9
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9'
                : visibleSlots.length >= 7
                  ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
            return `
              <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
                <div>
                  <h2 class="font-display text-xl font-bold kx-text">Hero Squad Photo Editor &amp; Position Studio (Admin Only)</h2>
                  <p class="mt-1 text-xs kx-muted">Only profiles checked <strong>"Show in Hero"</strong> appear on the Home Hero Section. Members can edit their own Portfolio Studio, but <strong>only Admin</strong> can edit Hero cutout photos, visibility, or stage positions.</p>
                </div>
                <span class="rounded-lg bg-sky-500/12 px-3 py-1 font-mono text-[11px] font-bold text-sky-700 dark:text-[#00D2FF]">${heroActiveCount} In Hero · ${sortedMembers.length} Total</span>
              </div>

              <!-- LIVE DYNAMIC VISUAL HERO STAGE MAP (Left -> Center -> Right, Automatically Expands for 6-9+ Members!) -->
              <div class="mt-5">
                <p class="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-[#FF5500]">Visual Stage Placement (Left → Center → Right · ${visibleSlots.length} Active Slots)</p>
                <div class="mt-3 grid ${gridColsCls} gap-2.5 sm:gap-3">
                  ${visibleSlots.map((slot, sIdx) => {
                    const occupant = slots[slot.key];
                    const occupantHeroPic = occupant ? occupant.heroPhotoUrl || occupant.avatarUrl || '' : '';
                    const leftNeighbor = sIdx > 0 ? visibleSlots[sIdx - 1].key : '';
                    const rightNeighbor = sIdx < visibleSlots.length - 1 ? visibleSlots[sIdx + 1].key : '';
                    const scalePct = Number(occupant?.heroScale ?? 100);
                    const offY = Number(occupant?.heroOffsetY ?? 0);
                    const flip = occupant?.heroFlip ? -1 : 1;
                    const tfStyle = `transform: translateY(${Math.round(offY * 0.4)}px) scaleX(${flip}) scale(${scalePct / 100}); transform-origin: bottom center;`;
                    return `
                      <div class="kx-card-alt flex flex-col justify-between rounded-xl border p-2.5 text-center ${slot.key === 'center' ? 'border-sky-500/60 ring-1 ring-sky-500/20' : 'kx-border'}">
                        <div>
                          <span class="inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${slot.key === 'center' ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]' : 'bg-slate-500/15 kx-muted'}">
                            ${esc(slot.short)}
                          </span>
                          <div class="kx-card relative mt-2 flex h-24 items-end justify-center overflow-hidden rounded-lg border kx-border sm:h-28">
                            ${
                              occupantHeroPic
                                ? `<img src="${esc(occupantHeroPic)}" alt="${esc(occupant.displayName)}" style="${tfStyle}" referrerpolicy="no-referrer" class="h-full w-full object-contain object-bottom" />`
                                : occupant
                                  ? `<span class="mb-8 font-display text-sm font-extrabold text-sky-600 dark:text-[#00D2FF]">${esc(initialsOf(occupant.displayName))}</span>`
                                  : `<span class="mb-9 text-[11px] kx-subtle">Empty</span>`
                            }
                          </div>
                          <p class="mt-2 truncate font-display text-xs font-bold kx-text">${occupant ? esc(occupant.displayName) : 'Unassigned'}</p>
                          <p class="truncate text-[10px] kx-subtle">${occupant ? esc(occupant.roleTitle) : 'Choose below'}</p>
                        </div>

                        <div class="mt-2.5 space-y-1.5">
                          <select data-assign-hero-slot="${esc(slot.key)}" class="kx-input w-full rounded-lg px-2 py-1.5 text-[11px] font-semibold">
                            <option value="">— Empty / Auto —</option>
                            ${officialHeroPool
                              .map(
                                (m) => `<option value="${esc(m.uid)}" ${occupant?.uid === m.uid ? 'selected' : ''}>#${esc(m.sortOrder ?? 10)} ${esc(m.displayName)}${m.featured === true ? '' : ' (Hidden)'}</option>`,
                              )
                              .join('')}
                          </select>
                          <div class="flex items-center justify-between gap-1">
                            <button type="button" ${leftNeighbor ? `data-swap-hero-slots="${esc(slot.key)}|${esc(leftNeighbor)}"` : 'disabled'} class="kx-card flex-1 rounded-md py-1 text-[10px] font-bold kx-text hover:border-sky-500 disabled:opacity-30" title="Swap with Left">◀</button>
                            <button type="button" ${rightNeighbor ? `data-swap-hero-slots="${esc(slot.key)}|${esc(rightNeighbor)}"` : 'disabled'} class="kx-card flex-1 rounded-md py-1 text-[10px] font-bold kx-text hover:border-sky-500 disabled:opacity-30" title="Swap with Right">▶</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>

              <!-- INDIVIDUAL PHOTO FULL EDITOR CARDS -->
              <div class="mt-6 space-y-3">
                ${
                  sortedMembers.length
                    ? sortedMembers
                        .map((m, idx) => {
                          const inpId = `hm_av_${m.uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;
                          const heroPhoto = m.heroPhotoUrl || m.avatarUrl || '';
                          const isShownInHero = m.featured === true;
                          const curSlot = m.heroSlot || 'auto';
                          const curScale = Number(m.heroScale ?? 100);
                          const curOffY = Number(m.heroOffsetY ?? 0);
                          const curFlip = Boolean(m.heroFlip);
                          const linkedUser = userByUid.get(m.uid) || null;
                          return `
                          <form class="admin-hero-member-form kx-card-alt rounded-xl p-4" data-member-id="${esc(m.uid)}">
                            <div class="flex flex-col gap-4 lg:flex-row lg:items-start">
                              <!-- Preview Thumbnail + Reorder Up/Down -->
                              <div class="flex shrink-0 items-center gap-3 lg:w-60">
                                <div class="flex flex-col gap-1">
                                  <button type="button" data-member-move="${esc(m.uid)}|up" ${idx === 0 ? 'disabled' : ''} class="kx-card flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold kx-text hover:border-sky-500 disabled:opacity-30" title="Move Serial Up">▲</button>
                                  <button type="button" data-member-move="${esc(m.uid)}|down" ${idx === sortedMembers.length - 1 ? 'disabled' : ''} class="kx-card flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold kx-text hover:border-sky-500 disabled:opacity-30" title="Move Serial Down">▼</button>
                                </div>
                                <div class="kx-card flex h-16 w-16 shrink-0 items-end justify-center overflow-hidden rounded-xl border kx-border">
                                  ${
                                    heroPhoto
                                      ? `<img src="${esc(heroPhoto)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" style="transform: scaleX(${curFlip ? -1 : 1});" class="h-full w-full object-contain object-bottom" />`
                                      : `<span class="mb-4 font-mono text-xs font-bold text-sky-600 dark:text-[#00D2FF]">#${esc(m.sortOrder)}</span>`
                                  }
                                </div>
                                <div class="min-w-0">
                                  <p class="truncate font-display text-sm font-bold kx-text">${esc(m.displayName)}</p>
                                  <p class="truncate text-[11px] font-medium text-sky-600 dark:text-[#00D2FF]">${esc(m.roleTitle)}</p>
                                  <p class="font-mono text-[10px] ${isShownInHero ? 'text-emerald-600 dark:text-emerald-400' : 'kx-subtle'}">Serial #${esc(m.sortOrder ?? idx + 1)} · ${isShownInHero ? esc(curSlot.toUpperCase()) : 'NOT IN HERO'}</p>
                                  ${
                                    linkedUser
                                      ? `<p class="mt-0.5 truncate font-mono text-[10px] text-emerald-600 dark:text-emerald-400" title="${esc(linkedUser.email)}">✓ Linked: ${esc(linkedUser.email)}</p>`
                                      : `<p class="mt-0.5 font-mono text-[10px] text-orange-600 dark:text-[#FF5500]">Not linked to any account</p>`
                                  }
                                </div>
                              </div>

                              <!-- Full Photo & Position Edit Fields -->
                              <div class="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-12">
                                <div class="sm:col-span-4">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Display Name</label>
                                  <input name="displayName" type="text" required maxlength="80" value="${esc(m.displayName)}" class="kx-input w-full rounded-lg px-2.5 py-2 text-xs" />
                                </div>
                                <div class="sm:col-span-4">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Role / Post</label>
                                  <input name="roleTitle" type="text" required maxlength="100" value="${esc(m.roleTitle)}" class="kx-input w-full rounded-lg px-2.5 py-2 text-xs" />
                                </div>
                                <div class="sm:col-span-4">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Side / Hero Position</label>
                                  <select name="heroSlot" class="kx-input w-full rounded-lg px-2.5 py-2 text-xs font-semibold">
                                    <option value="auto" ${curSlot === 'auto' ? 'selected' : ''}>Auto (By Serial #)</option>
                                    <option value="center" ${curSlot === 'center' ? 'selected' : ''}>Center Front (মাঝখানে #1)</option>
                                    <option value="left-inner" ${curSlot === 'left-inner' ? 'selected' : ''}>Left Side (বাম পাশ #2)</option>
                                    <option value="right-inner" ${curSlot === 'right-inner' ? 'selected' : ''}>Right Side (ডান পাশ #3)</option>
                                    <option value="left-outer" ${curSlot === 'left-outer' ? 'selected' : ''}>Far Left (বাম ২য় #4)</option>
                                    <option value="right-outer" ${curSlot === 'right-outer' ? 'selected' : ''}>Far Right (ডান ২য় #5)</option>
                                    <option value="left-edge" ${curSlot === 'left-edge' ? 'selected' : ''}>Left Edge (বাম ৩য় #6)</option>
                                    <option value="right-edge" ${curSlot === 'right-edge' ? 'selected' : ''}>Right Edge (ডান ৩য় #7)</option>
                                    <option value="left-far" ${curSlot === 'left-far' ? 'selected' : ''}>Left Far Wing (বাম শেষ #8)</option>
                                    <option value="right-far" ${curSlot === 'right-far' ? 'selected' : ''}>Right Far Wing (ডান শেষ #9)</option>
                                  </select>
                                </div>

                                <div class="sm:col-span-6">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Hero Cutout Photo (Admin Only — Members Cannot Change)</label>
                                  ${renderImageField({ id: inpId, name: 'heroPhotoUrl', value: heroPhoto, placeholder: 'Cutout PNG URL or Upload', alpha: true, compact: true })}
                                </div>
                                <div class="sm:col-span-2">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Serial #</label>
                                  <input name="sortOrder" type="number" min="1" max="999" value="${esc(m.sortOrder ?? idx + 1)}" class="kx-input w-full rounded-lg px-2.5 py-2 font-mono text-xs" />
                                </div>
                                <div class="sm:col-span-2">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Size %</label>
                                  <input name="heroScale" type="number" min="60" max="140" step="5" value="${esc(curScale)}" title="60% to 140%" class="kx-input w-full rounded-lg px-2.5 py-2 font-mono text-xs" />
                                </div>
                                <div class="sm:col-span-2">
                                  <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider kx-subtle">Up/Down px</label>
                                  <input name="heroOffsetY" type="number" min="-40" max="40" step="4" value="${esc(curOffY)}" title="-40 (up) to +40 (down)" class="kx-input w-full rounded-lg px-2.5 py-2 font-mono text-xs" />
                                </div>

                                <div class="flex flex-wrap items-center justify-between gap-3 pt-1 sm:col-span-12">
                                  <div class="flex flex-wrap items-center gap-4 text-xs">
                                    <label class="flex cursor-pointer items-center gap-1.5 kx-text">
                                      <input name="featured" type="checkbox" ${isShownInHero ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                                      <span>Show in Hero</span>
                                    </label>
                                    <label class="flex cursor-pointer items-center gap-1.5 kx-text">
                                      <input name="heroFlip" type="checkbox" ${curFlip ? 'checked' : ''} class="h-4 w-4 accent-orange-600" />
                                      <span>Flip Left / Right</span>
                                    </label>
                                  </div>
                                  <div class="flex items-center gap-2">
                                    <button type="submit" class="rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Save Photo</button>
                                    <button type="button" data-admin-remove-member="${esc(m.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300" title="Remove">Remove</button>
                                  </div>
                                </div>

                                ${
                                  !linkedUser && data.users.length
                                    ? `
                                  <div class="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/25 bg-sky-500/5 px-3 py-2 sm:col-span-12">
                                    <span class="text-[11px] font-semibold kx-muted">Connect this Hero photo to a registered member account (links their Portfolio Studio &amp; removes duplicates):</span>
                                    <div class="flex flex-wrap items-center gap-2">
                                      <select data-hero-link-select="${esc(m.uid)}" class="kx-input rounded-lg px-2.5 py-1.5 text-xs font-semibold">
                                        <option value="">— Choose Registered Account —</option>
                                        ${data.users
                                          .map((u) => `<option value="${esc(u.uid)}">${esc(u.displayName)} (${esc(u.email)})</option>`)
                                          .join('')}
                                      </select>
                                      <button type="button" data-link-hero-to-user="${esc(m.uid)}" class="rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-500">Connect Account</button>
                                    </div>
                                  </div>
                                `
                                    : ''
                                }
                              </div>
                            </div>
                          </form>
                        `;
                        })
                        .join('')
                    : '<p class="text-xs kx-muted">No members in Hero lineup yet. Add a member portrait below or promote a registered user from Users &amp; Members.</p>'
                }
              </div>
            `;
          })()}

          <!-- Quick Add Member Portrait Directly to Any Side/Slot -->
          <form id="admin-hero-member-add-form" class="kx-card-alt mt-5 rounded-xl border-sky-500/35 p-4">
            <h3 class="font-display text-sm font-bold kx-text">+ Add New Photo Directly to Hero Lineup</h3>
            <div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input id="hm-name" type="text" required placeholder="Member Name" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
              <input id="hm-role" type="text" required placeholder="Official Post (e.g. Digital Marketer)" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
              <select id="hm-slot" class="kx-input rounded-lg px-2.5 py-2 text-xs font-semibold sm:col-span-3">
                <option value="auto">Position: Auto (By Serial #)</option>
                <option value="center">Position: Center Front (#1)</option>
                <option value="left-inner">Position: Left Side (#2)</option>
                <option value="right-inner">Position: Right Side (#3)</option>
                <option value="left-outer">Position: Far Left (#4)</option>
                <option value="right-outer">Position: Far Right (#5)</option>
                <option value="left-edge">Position: Left Edge (#6)</option>
                <option value="right-edge">Position: Right Edge (#7)</option>
                <option value="left-far">Position: Left Wing (#8)</option>
                <option value="right-far">Position: Right Wing (#9)</option>
              </select>
              <input id="hm-order" type="number" min="1" max="999" value="${sortedMembers.length + 1}" title="Serial Order" placeholder="Serial #" class="kx-input rounded-lg px-2.5 py-2 font-mono text-xs sm:col-span-3" />
              <div class="sm:col-span-9">
                ${renderImageField({ id: 'hm-avatar', value: '', placeholder: 'Cutout PNG URL or Click Upload', alpha: true, compact: true })}
              </div>
              <button type="submit" class="rounded-lg bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-500 sm:col-span-3">Add &amp; Save Photo</button>
            </div>
          </form>
        </div>
      </div>
    `;
  } else if (tab === 'seo') {
    const rawPreviewDomain = String(siteConfig.domain || 'www.klorixtech.com').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    const previewDomain = rawPreviewDomain.toLowerCase() === 'klorixtech.com' ? 'www.klorixtech.com' : rawPreviewDomain;
    const previewTitle = siteConfig.seoTitle || 'KLORIX TECH | Klorix — Digital Agency, AI Tools & Innovation Lab';
    const previewDesc =
      siteConfig.seoDescription ||
      'KLORIX TECH — Official digital agency & innovation lab for Digital Marketing, Graphic Design, Video Editing, AI Tools, and Software.';
    const previewFav = siteConfig.faviconUrl || '/assets/aistudio/KLogo_8b62477f.png';
    const previewLogo = siteConfig.logoUrl || '/assets/aistudio/Logo_3bc2080d.png';

    panelHtml = `
      <form id="admin-seo-form" class="space-y-6">
        <!-- 1. WEBSITE LOGO, BROWSER FAVICON & OPENGRAPH SHARE COVER -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600 dark:text-[#00D2FF]">SEO &amp; BRAND ASSETS</p>
              <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Website Logo, Favicon &amp; Social Share Cover</h2>
              <p class="mt-1 text-xs kx-muted">Upload your header/footer brand logo, browser tab favicon icon, and link preview image for Google &amp; social shares.</p>
            </div>
            <button type="submit" class="rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Save SEO, Logo &amp; Favicon</button>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <!-- Website Logo Upload Card -->
            <div class="kx-card-alt rounded-xl p-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <label class="block text-xs font-bold kx-text">Website Logo (Navbar &amp; Footer)</label>
                  <p class="mt-0.5 text-[11px] kx-subtle">Transparent PNG or WebP recommended.</p>
                </div>
                <div class="kx-card flex h-12 min-w-[110px] items-center justify-center rounded-lg border kx-border px-3">
                  <img src="${esc(previewLogo)}" alt="Current Website Logo" class="max-h-8 max-w-[120px] object-contain" />
                </div>
              </div>
              <div class="mt-3">
                ${renderImageField({ id: 'sc-logo', value: siteConfig.logoUrl || '', placeholder: './assets/... or click Upload', alpha: true })}
              </div>
            </div>

            <!-- Browser Favicon Upload Card -->
            <div class="kx-card-alt rounded-xl p-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <label class="block text-xs font-bold kx-text">Website Favicon (Browser Tab &amp; Google Icon)</label>
                  <p class="mt-0.5 text-[11px] kx-subtle">Square PNG/ICO (64×64 or 192×192) recommended.</p>
                </div>
                <div class="kx-card inline-flex max-w-[190px] items-center gap-2 rounded-lg border kx-border px-2.5 py-1.5">
                  <img src="${esc(previewFav)}" alt="Current Favicon" class="h-4 w-4 shrink-0 rounded object-contain" />
                  <span class="truncate text-[11px] font-semibold kx-text">${esc(previewTitle)}</span>
                </div>
              </div>
              <div class="mt-3">
                ${renderImageField({ id: 'sc-favicon', value: siteConfig.faviconUrl || '', placeholder: '/assets/aistudio/KLogo_8b62477f.png or Upload', alpha: true })}
              </div>
            </div>

            <!-- OpenGraph Share Cover -->
            <div class="kx-card-alt rounded-xl p-4 lg:col-span-2">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label class="block text-xs font-bold kx-text">Social Share / OpenGraph Cover Image (1200×630)</label>
                  <p class="mt-0.5 text-[11px] kx-subtle">Shown when your website link is shared on Facebook, WhatsApp, LinkedIn, or Messenger.</p>
                </div>
                ${
                  siteConfig.coverImageUrl
                    ? `<img src="${esc(siteConfig.coverImageUrl)}" alt="OG Preview" class="h-12 w-24 rounded-lg border kx-border object-cover" />`
                    : `<span class="rounded-lg border kx-border px-2.5 py-1 text-[10px] font-semibold kx-subtle">Default Brand Preview</span>`
                }
              </div>
              <div class="mt-3">
                ${renderImageField({ id: 'sc-cover', value: siteConfig.coverImageUrl || '', placeholder: 'Optional share preview image URL or Upload' })}
              </div>
            </div>
          </div>
        </div>

        <!-- 2. GOOGLE SEARCH SEO & INDEXING SETTINGS -->
        <div class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-xl font-bold kx-text">Google Search SEO &amp; Indexing</h2>
          <p class="mt-1 text-xs kx-muted">Configure how <strong>KLORIX TECH / ক্লোরিক্স</strong> appears in Google Search, Bing, and social previews.</p>

          <!-- Live Google Search Snippet Preview -->
          <div class="kx-card-alt mt-4 rounded-xl border border-sky-500/25 p-4">
            <p class="text-[10px] font-bold uppercase tracking-wider kx-subtle">Live Google Search Result Preview</p>
            <div class="mt-2.5 flex items-center gap-2.5">
              <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border kx-border bg-white p-1 dark:bg-slate-900">
                <img src="${esc(previewFav)}" alt="Favicon" class="h-4 w-4 object-contain" />
              </div>
              <div class="min-w-0 leading-tight">
                <p class="truncate text-xs font-semibold kx-text">KLORIX TECH</p>
                <p class="truncate text-[11px] kx-subtle">https://${esc(previewDomain)}</p>
              </div>
            </div>
            <p class="mt-1.5 truncate font-display text-base font-bold text-sky-700 dark:text-[#60a5fa]">${esc(previewTitle)}</p>
            <p class="mt-1 line-clamp-2 text-xs leading-relaxed kx-muted">${esc(previewDesc)}</p>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Primary Website Domain</label>
              <input id="sc-domain" type="text" value="${esc(siteConfig.domain || 'klorixtech.com')}" placeholder="klorixtech.com" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Google Search Console Verification Code (Optional)</label>
              <input id="sc-gsc-verify" type="text" maxlength="120" value="${esc(siteConfig.googleVerification || '')}" placeholder="Paste meta content token from Search Console" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div class="md:col-span-2">
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">SEO Title Tag (Shown in Browser Tab &amp; Google Results)</label>
              <input id="sc-seo-title" type="text" maxlength="120" value="${esc(previewTitle)}" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div class="md:col-span-2">
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">SEO Meta Description (120–160 characters ideal)</label>
              <textarea id="sc-seo-desc" rows="3" maxlength="320" class="kx-input w-full rounded-lg px-3 py-2 text-xs">${esc(siteConfig.seoDescription || '')}</textarea>
            </div>
            <div class="md:col-span-2">
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Target Search Keywords (English + Bengali, comma-separated)</label>
              <input id="sc-seo-keywords" type="text" maxlength="360" value="${esc(siteConfig.seoKeywords || 'Klorix, Klorix Tech, KLORIX TECH, ক্লোরিক্স, ক্লোরিক্স টেক')}" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-4">
            <button type="button" data-admin-tab="analytics" class="kx-card-alt rounded-lg px-4 py-2.5 text-xs font-semibold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">
              View Traffic Sources &amp; Locations →
            </button>
            <button type="submit" class="rounded-lg bg-orange-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Save SEO, Logo &amp; Favicon Settings</button>
          </div>
        </div>
      </form>

      <!-- 3. ROBOTS.TXT, SITEMAP.XML & GOOGLE SEARCH CONSOLE VERIFICATION HUB -->
      ${(() => {
        const todayIso = new Date().toISOString().slice(0, 10);
        const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${previewDomain}/sitemap.xml\n`;
        const baseUrls = [
          { loc: `https://${previewDomain}/`, freq: 'daily', pri: '1.0' },
          { loc: `https://${previewDomain}/tools`, freq: 'weekly', pri: '0.95' },
          { loc: `https://${previewDomain}/tools/keyword-research`, freq: 'weekly', pri: '0.95' },
          { loc: `https://${previewDomain}/tools/cv-maker`, freq: 'weekly', pri: '0.95' },
          { loc: `https://${previewDomain}/tools/reels-maker`, freq: 'weekly', pri: '0.95' },
          { loc: `https://${previewDomain}/tools/qr-code-studio`, freq: 'weekly', pri: '0.95' },
          { loc: `https://${previewDomain}/tools/klorix-panel`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/tools/klorix-stock`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services/digital-marketing`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services/graphic-design`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services/video-editing`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services/web-development`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/services/app-development`, freq: 'weekly', pri: '0.85' },
          { loc: `https://${previewDomain}/products`, freq: 'weekly', pri: '0.9' },
          { loc: `https://${previewDomain}/products/blogger-portfolio-theme`, freq: 'monthly', pri: '0.9' },
          { loc: `https://${previewDomain}/products/ai-creative-subscriptions`, freq: 'weekly', pri: '0.85' },
          { loc: `https://${previewDomain}/members`, freq: 'weekly', pri: '0.8' },
          { loc: `https://${previewDomain}/network`, freq: 'weekly', pri: '0.8' },
          { loc: `https://${previewDomain}/certificates`, freq: 'monthly', pri: '0.7' },
        ];
        const liveMembers = Array.isArray(data.members) && data.members.length ? data.members : state.members || [];
        liveMembers
          .filter((m) => m && m.status === 'approved' && m.portfolioSlug)
          .slice(0, 40)
          .forEach((m) => {
            const slug = String(m.portfolioSlug);
            const loc =
              slug === 'tahasin-ahammed'
                ? `https://${previewDomain}/portfolio/tahasin-ahammed`
                : `https://${previewDomain}/portfolio/${encodeURIComponent(slug)}`;
            baseUrls.push({ loc, freq: 'weekly', pri: '0.85' });
          });
        const sitemapXml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...baseUrls.map(
            (u) =>
              `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${todayIso}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.pri}</priority>\n  </url>`,
          ),
          '</urlset>',
        ].join('\n');
        const gscTokenRaw = String(siteConfig.googleVerification || '').trim();
        const gscMetaSnippet = `<meta name="google-site-verification" content="${gscTokenRaw || 'YOUR_TOKEN_HERE'}" />`;

        return `
          <div class="mt-6 space-y-6">
            <div class="kx-card rounded-2xl p-6">
              <div class="flex flex-wrap items-start justify-between gap-3 border-b kx-border pb-4">
                <div>
                  <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">GOOGLE SEARCH CONSOLE &amp; INDEXING</p>
                  <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Robots.txt, Sitemap.xml &amp; Verification</h2>
                  <p class="mt-1 text-xs kx-muted">
                    আপনার সাইটের <span class="font-mono font-semibold">robots.txt</span> ও <span class="font-mono font-semibold">sitemap.xml</span> ফাইল তৈরি করা আছে। নিচের ২টি ভেরিফিকেশন পদ্ধতির মধ্যে <strong>যেকোনো একটি</strong> ব্যবহার করলেই হবে (দুটি একসাথে লাগবে না)।
                  </p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <a href="https://${esc(previewDomain)}/robots.txt" target="_blank" rel="noopener" class="kx-card-alt rounded-lg px-3 py-2 font-mono text-[11px] font-semibold text-sky-600 hover:border-sky-500 dark:text-[#00D2FF]">/robots.txt ↗</a>
                  <a href="https://${esc(previewDomain)}/sitemap.xml" target="_blank" rel="noopener" class="kx-card-alt rounded-lg px-3 py-2 font-mono text-[11px] font-semibold text-emerald-600 hover:border-emerald-500 dark:text-emerald-400">/sitemap.xml ↗</a>
                </div>
              </div>

              <!-- 3-Step Quick Guide -->
              <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div class="kx-card-alt rounded-xl p-4 text-xs">
                  <span class="font-mono text-[10px] font-bold text-sky-600 dark:text-[#00D2FF]">STEP 01 · VERIFY</span>
                  <p class="mt-1 font-bold kx-text">Search Console ভেরিফাই করুন</p>
                  <p class="mt-1 leading-relaxed kx-muted"><strong>Method A (HTML Meta Tag)</strong> ব্যবহার করুন — সবচেয়ে সহজ। কোনো ফাইল আপলোড করা ছাড়াই কোডটি উপরে Save করে Verify চাপবেন।</p>
                </div>
                <div class="kx-card-alt rounded-xl p-4 text-xs">
                  <span class="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">STEP 02 · SITEMAP</span>
                  <p class="mt-1 font-bold kx-text">Sitemap সাবমিট করুন</p>
                  <p class="mt-1 leading-relaxed kx-muted">Search Console → <strong>Sitemaps</strong>-এ গিয়ে <span class="font-mono font-semibold kx-text">sitemap.xml</span> লিখে Submit চাপুন। (<span class="font-mono">robots.txt</span> নিজেই সাইটম্যাপ খুঁজে নেয়।)</p>
                </div>
                <div class="kx-card-alt rounded-xl p-4 text-xs">
                  <span class="font-mono text-[10px] font-bold text-orange-600 dark:text-[#FF5500]">STEP 03 · INDEX</span>
                  <p class="mt-1 font-bold kx-text">দ্রুত Google ইনডেক্স</p>
                  <p class="mt-1 leading-relaxed kx-muted"><strong>URL Inspection</strong>-এ গিয়ে <span class="font-mono font-semibold kx-text">https://${esc(previewDomain)}/</span> দিয়ে <strong>Request Indexing</strong> চাপুন।</p>
                </div>
              </div>

              <!-- Verification Helper (HTML File + Meta Tag) -->
              <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div class="kx-card-alt rounded-xl p-4">
                  <p class="text-xs font-bold kx-text">Method A: HTML Meta Tag (সবচেয়ে সহজ — Recommended)</p>
                  <p class="mt-1 text-[11px] kx-muted">Search Console-এ <strong>Other verification methods → HTML tag</strong> সিলেক্ট করে যে কোডটি পাবেন, সেটি এই পেজের উপরের <strong>Google Site Verification</strong> বক্সে পেস্ট করে Save করুন। ফাইল ডাউনলোড বা GitHub-এ আপলোড লাগবে না!</p>
                  <div class="mt-2.5 flex items-center gap-2">
                    <code id="gsc-meta-preview" class="flex-1 overflow-x-auto whitespace-nowrap rounded-lg border kx-border bg-white px-3 py-2 font-mono text-[11px] kx-text dark:bg-slate-950">${esc(gscMetaSnippet)}</code>
                    <button type="button" data-copy-text="${esc(gscMetaSnippet)}" class="shrink-0 rounded-lg border kx-border bg-white px-3 py-2 text-[11px] font-bold kx-text hover:border-sky-500 dark:bg-slate-900">Copy</button>
                  </div>
                </div>

                <div class="kx-card-alt rounded-xl p-4">
                  <p class="text-xs font-bold kx-text">Method B: HTML Verification File (ঐচ্ছিক বিকল্প)</p>
                  <p class="mt-1 text-[11px] kx-muted">Method A কাজ করলে <strong>এটি দরকার নেই</strong>। যদি ফাইল পদ্ধতি ব্যবহার করতে চান, তবে Search Console যে <span class="font-mono">googleXXXX.html</span> নাম দেবে তা লিখে <strong>Download .HTML</strong> চাপুন এবং ফাইলটি GitHub repo-এর মূল ফোল্ডারে আপলোড করুন।</p>
                  <div class="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <input id="seo-gsc-filename" type="text" placeholder="google1234567890abcdef.html" class="kx-input flex-1 rounded-lg px-3 py-2 font-mono text-xs" />
                    <button type="button" id="btn-dl-gsc-file" class="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500">Download .HTML</button>
                  </div>
                </div>
              </div>

              <!-- robots.txt & dynamic sitemap.xml -->
              <div class="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div class="kx-card-alt rounded-xl p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p class="text-xs font-bold kx-text">robots.txt <span class="font-mono text-[10px] font-normal text-emerald-600 dark:text-emerald-400">· Ready</span></p>
                      <p class="text-[11px] kx-subtle">URL: https://${esc(previewDomain)}/robots.txt (কানেক্ট করার কিছু নেই, অটো কাজ করে)</p>
                    </div>
                    <div class="flex gap-1.5">
                      <button type="button" data-copy-text="https://${esc(previewDomain)}/robots.txt" class="rounded-lg border kx-border bg-white px-2.5 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500 dark:bg-slate-900">Copy URL</button>
                      <button type="button" id="btn-dl-robots" class="rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#060d1f]">Download</button>
                    </div>
                  </div>
                  <textarea id="seo-robots-preview" rows="5" readonly class="kx-input mt-2.5 w-full rounded-lg p-3 font-mono text-[11px]">${esc(robotsTxt)}</textarea>
                </div>

                <div class="kx-card-alt rounded-xl p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p class="text-xs font-bold kx-text">sitemap.xml <span class="font-mono text-[10px] font-normal text-emerald-600 dark:text-emerald-400">· ${baseUrls.length} URLs</span></p>
                      <p class="text-[11px] kx-subtle">নতুন মেম্বার পোর্টফোলিও অ্যাপ্রুভ হলে নিচে অটো যোগ হবে — তখন Download করে GitHub-এ রিপ্লেস করবেন।</p>
                    </div>
                    <div class="flex gap-1.5">
                      <button type="button" data-copy-text="https://${esc(previewDomain)}/sitemap.xml" class="rounded-lg border kx-border bg-white px-2.5 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500 dark:bg-slate-900">Copy URL</button>
                      <button type="button" id="btn-copy-sitemap" class="rounded-lg border kx-border bg-white px-2.5 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500 dark:bg-slate-900">Copy XML</button>
                      <button type="button" id="btn-dl-sitemap" class="rounded-lg bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-orange-500">Download</button>
                    </div>
                  </div>
                  <textarea id="seo-sitemap-preview" rows="5" readonly class="kx-input mt-2.5 w-full rounded-lg p-3 font-mono text-[11px]">${esc(sitemapXml)}</textarea>
                </div>
              </div>
            </div>
          </div>
        `;
      })()}
    `;
  } else if (tab === 'analytics') {
    const events = Array.isArray(data.siteAnalytics) ? data.siteAnalytics : [];
    const now = new Date();
    const curMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const curDay = `${curMonth}-${String(now.getUTCDate()).padStart(2, '0')}`;
    const monthEvents = events.filter((e) => e.monthKey === curMonth);
    const todayEvents = events.filter((e) => e.dayKey === curDay);
    const mobileCount = events.filter((e) => e.device === 'Mobile').length;
    const desktopCount = Math.max(0, events.length - mobileCount);
    const mobilePct = events.length ? Math.round((mobileCount * 100) / events.length) : 0;

    const countBy = (arr, fn) => {
      const map = new Map();
      arr.forEach((item) => {
        const key = String(fn(item) || '').trim();
        if (!key) return;
        map.set(key, (map.get(key) || 0) + 1);
      });
      return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    };

    const resolveLoc = (e) => {
      if (e.locationLabel) return String(e.locationLabel);
      const parts = [e.city, e.region, e.country].filter(Boolean);
      if (parts.length) return parts.join(', ');
      if (e.timezone) return String(e.timezone);
      return '';
    };

    const topSources = countBy(events, (e) => e.source || 'Direct').slice(0, 8);
    const topLocations = countBy(events, resolveLoc).slice(0, 8);
    const topCountries = countBy(events, (e) => e.country || '').slice(0, 6);
    const topReferrerUrls = countBy(events, (e) => e.referrerUrl || e.referrerHost || '').slice(0, 8);
    const topPages = countBy(events, (e) => e.page || '/home').slice(0, 10);
    const topKeywords = countBy(events, (e) => e.searchQuery).slice(0, 10);
    const maxSource = topSources[0]?.[1] || 1;
    const maxLocation = topLocations[0]?.[1] || 1;
    const maxPage = topPages[0]?.[1] || 1;

    // Last 14 days trend
    const dailyMap = new Map();
    events.forEach((e) => {
      if (e.dayKey) dailyMap.set(e.dayKey, (dailyMap.get(e.dayKey) || 0) + 1);
    });
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dk = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      days.push({ key: dk, label: dk.slice(5), count: dailyMap.get(dk) || 0 });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    const barRow = (label, count, maxVal, tone = 'bg-sky-600 dark:bg-[#00D2FF]') => {
      const pct = Math.max(4, Math.round((count * 100) / Math.max(1, maxVal)));
      return `
        <div>
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="truncate font-semibold kx-text">${esc(label)}</span>
            <span class="shrink-0 font-mono font-bold tabular-nums kx-muted">${count.toLocaleString()}</span>
          </div>
          <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div class="h-full rounded-full ${tone}" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    };

    const fmtVisitTime = (ev) => {
      if (ev.createdAt?.seconds) {
        try {
          const dt = new Date(ev.createdAt.seconds * 1000);
          return dt.toLocaleString('en-GB', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true });
        } catch {
          // fallback
        }
      }
      return ev.dayKey || '—';
    };

    // Zero-extra-read Firestore payload footprint & daily quota estimate
    // (Firestore Enterprise resets daily at midnight America/Los_Angeles and bills 1 read unit per 4 KiB)
    const byteSizeOf = (val) => {
      try {
        return new TextEncoder().encode(JSON.stringify(val || '')).length;
      } catch {
        return String(JSON.stringify(val || '')).length;
      }
    };
    const toPacificDayKey = (ms) => {
      try {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/Los_Angeles',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(ms));
      } catch {
        return new Date(ms).toISOString().slice(0, 10);
      }
    };
    const pacificTodayKey = toPacificDayKey(Date.now());
    const todayPacificVisits = events.filter((e) => {
      if (e.createdAt?.seconds) {
        return toPacificDayKey(e.createdAt.seconds * 1000) === pacificTodayKey;
      }
      return e.dayKey === curDay;
    }).length;

    const memBytes = byteSizeOf(state.members);
    const catBytes = byteSizeOf(state.catalog);
    const otherBytes = byteSizeOf(state.heroSlides) + byteSizeOf(state.posts) + byteSizeOf(state.siteConfig);
    const totalPayloadBytes = memBytes + catBytes + otherBytes;
    const totalPayloadKB = Math.round(totalPayloadBytes / 1024);
    const estUnitsPerDocLoad =
      Math.max(1, Math.ceil(memBytes / 4096)) +
      Math.max(1, Math.ceil(catBytes / 4096)) +
      Math.max(1, Math.ceil(otherBytes / 4096));
    const DAILY_READ_LIMIT = 50000;
    const DAILY_WRITE_LIMIT = 40000;
    const estVisitsPerDay = Math.max(1, Math.floor(DAILY_READ_LIMIT / Math.max(1, estUnitsPerDocLoad)));
    const estReadsUsedToday = todayPacificVisits * estUnitsPerDocLoad;
    const estReadsRemaining = Math.max(0, DAILY_READ_LIMIT - estReadsUsedToday);
    const estReadPct = Math.min(100, Math.round((estReadsUsedToday * 100) / DAILY_READ_LIMIT));
    const estRemainingVisits = Math.floor(estReadsRemaining / Math.max(1, estUnitsPerDocLoad));
    const estWritesUsedToday = todayPacificVisits;
    const estWritesRemaining = Math.max(0, DAILY_WRITE_LIMIT - estWritesUsedToday);
    const estWritePct = Math.min(100, Math.round((estWritesUsedToday * 100) / DAILY_WRITE_LIMIT));
    const memKB = Math.round(memBytes / 1024);
    const catKB = Math.round(catBytes / 1024);
    const quotaAlert = Boolean(state.firestoreQuotaExceeded);
    const readBarTone =
      quotaAlert || estReadPct >= 90
        ? 'bg-red-500'
        : estReadPct >= 60
          ? 'bg-orange-500'
          : 'bg-sky-600 dark:bg-[#00D2FF]';

    panelHtml = `
      <div class="space-y-6">
        <div class="kx-card rounded-2xl p-6 ${quotaAlert ? 'border-red-500/60' : ''}">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] ${quotaAlert ? 'text-red-600 dark:text-red-400' : 'text-sky-600 dark:text-[#00D2FF]'}">
                ${quotaAlert ? 'FIRESTORE QUOTA EXCEEDED (429)' : 'FIRESTORE DAILY QUOTA ESTIMATE (NO EXTRA READS)'}
              </p>
              <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Database Quota Meter (Used vs Remaining)</h2>
              <p class="mt-1 text-xs kx-muted">
                ${
                  quotaAlert
                    ? 'আজকের ৫০,০০০ ফ্রি Read Units শেষ হয়ে গেছে। প্রতিদিন বাংলাদেশ সময় দুপুর ~২:০০ PM (মধ্যরাত Pacific সময়) কোটা রিসেট হয়।'
                    : 'Google Cloud নিরাপত্তার কারণে অফিসিয়াল সার্ভার কোটা কাউন্টার সরাসরি ব্রাউজারে আসে না; তাই এখানে আজকের ট্র্যাক করা ভিজিট (Pacific সময়: ' + esc(pacificTodayKey) + ') ও প্রতি পেজ লোডের ডাটা সাইজ হিসাব করে <strong>আনুমানিক কোটা খরচ</strong> দেখানো হয়েছে।'
                }
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <a
                href="https://console.firebase.google.com/project/klorix-tech/settings/usage"
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]"
              >Official Firebase Usage →</a>
              <a
                href="https://console.firebase.google.com/project/klorix-tech/firestore/databases/ai-studio-5d16b6b5-c9c7-4063-9e97-75fec0416d6b/data?openUpgradeDialog=true"
                target="_blank"
                rel="noopener noreferrer"
                class="kx-card-alt rounded-lg px-3.5 py-2 text-xs font-semibold kx-text hover:border-sky-500"
              >Open Database →</a>
            </div>
          </div>

          <!-- Daily Read & Write Progress Bars -->
          <div class="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div class="kx-card-alt rounded-xl p-4">
              <div class="flex items-baseline justify-between gap-2">
                <p class="text-xs font-bold kx-text">Estimated Read Units Today</p>
                <span class="font-mono text-xs font-extrabold tabular-nums ${quotaAlert || estReadPct >= 90 ? 'text-red-600 dark:text-red-400' : 'text-sky-600 dark:text-[#00D2FF]'}">
                  ${quotaAlert ? '50,000+ / 50,000 (100%)' : `${estReadsUsedToday.toLocaleString()} / 50,000 (${estReadPct}%)`}
                </span>
              </div>
              <div class="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div class="h-full rounded-full transition-all duration-500 ${readBarTone}" style="width:${quotaAlert ? 100 : Math.max(estReadsUsedToday > 0 ? 2 : 0, estReadPct)}%"></div>
              </div>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] kx-muted">
                <span>বাকি আছে (আনুমানিক): <strong class="font-mono kx-text">${(quotaAlert ? 0 : estReadsRemaining).toLocaleString()}</strong> units</span>
                <span>আরও ~<strong class="font-mono kx-text">${(quotaAlert ? 0 : estRemainingVisits).toLocaleString()}</strong>টি ফ্রেশ ভিজিট</span>
              </div>
            </div>

            <div class="kx-card-alt rounded-xl p-4">
              <div class="flex items-baseline justify-between gap-2">
                <p class="text-xs font-bold kx-text">Tracked Analytics Writes Today</p>
                <span class="font-mono text-xs font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  ${estWritesUsedToday.toLocaleString()} / 40,000 (${estWritePct}%)
                </span>
              </div>
              <div class="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div class="h-full rounded-full bg-emerald-500 transition-all duration-500" style="width:${Math.max(estWritesUsedToday > 0 ? 2 : 0, estWritePct)}%"></div>
              </div>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] kx-muted">
                <span>বাকি আছে (আনুমানিক): <strong class="font-mono kx-text">${estWritesRemaining.toLocaleString()}</strong> writes</span>
                <span>আজকের ভিজিট (Pacific): <strong class="font-mono kx-text">${todayPacificVisits.toLocaleString()}</strong></span>
              </div>
            </div>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div class="kx-card-alt rounded-xl p-3.5">
              <p class="text-[11px] font-semibold kx-subtle">Stored Data Limit</p>
              <p class="mt-0.5 font-mono text-lg font-extrabold kx-text">1 GiB</p>
              <p class="text-[10px] kx-subtle">Free tier (Spark)</p>
            </div>
            <div class="kx-card-alt rounded-xl p-3.5">
              <p class="text-[11px] font-semibold kx-subtle">Read Units / Visit</p>
              <p class="mt-0.5 font-mono text-lg font-extrabold text-orange-600 dark:text-[#FF5500]">~${estUnitsPerDocLoad.toLocaleString()}</p>
              <p class="text-[10px] kx-subtle">~${totalPayloadKB.toLocaleString()} KB payload (4 KiB/unit)</p>
            </div>
            <div class="kx-card-alt rounded-xl p-3.5">
              <p class="text-[11px] font-semibold kx-subtle">Daily Full-Load Capacity</p>
              <p class="mt-0.5 font-mono text-lg font-extrabold text-sky-600 dark:text-[#00D2FF]">~${estVisitsPerDay.toLocaleString()}</p>
              <p class="text-[10px] kx-subtle">visits / day before 50k cap</p>
            </div>
            <div class="kx-card-alt rounded-xl p-3.5">
              <p class="text-[11px] font-semibold kx-subtle">Real-time Updates / Day</p>
              <p class="mt-0.5 font-mono text-lg font-extrabold kx-text">50,000</p>
              <p class="text-[10px] kx-subtle">Resets 2:00 PM BST</p>
            </div>
          </div>

          <p class="mt-3 text-[11px] leading-relaxed kx-muted">
            Team photos: <span class="font-mono font-semibold kx-text">${memKB.toLocaleString()} KB</span> ·
            Tools/Products: <span class="font-mono font-semibold kx-text">${catKB.toLocaleString()} KB</span> ·
            নোট: অ্যাডমিন প্যানেল, বট বা রিফ্রেশের রিড এতে সবসময় ধরা পড়ে না, তাই আসল অফিসিয়াল কাউন্টার দেখতে ওপরের <strong>Official Firebase Usage →</strong> বাটনে ক্লিক করুন। বিস্তারিত: <a href="https://firebase.google.com/pricing#cloud-firestore" target="_blank" rel="noopener noreferrer" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Firestore Pricing &amp; Quotas</a>।
          </p>
        </div>

        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600 dark:text-[#00D2FF]">LIVE TRAFFIC, SOURCES &amp; LOCATIONS</p>
              <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Website Reach, Traffic Sources &amp; Visitor Locations</h2>
              <p class="mt-1 text-xs kx-muted">ভিজিটররা কোন মাধ্যম (Google, Facebook, Direct), কোন লিংক এবং কোন শহর/এলাকা/দেশ থেকে আসছেন তা এখানে দেখা যায় (সর্বশেষ ৫০০টি ভিজিট; নিরাপত্তার জন্য শুধু শহর/বিভাগ/দেশ, নেটওয়ার্ক ও মাস্কড IP সংরক্ষিত হয় — ব্যক্তিগত বাসার ঠিকানা নয়)।</p>
            </div>
            <button type="button" data-admin-tab="seo" class="kx-card-alt rounded-lg px-3.5 py-2 text-xs font-semibold kx-text hover:border-sky-500">Edit SEO Settings →</button>
          </div>

          <div class="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold kx-subtle">Total Visits Tracked</p>
              <p class="mt-1 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">${events.length.toLocaleString()}</p>
            </div>
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold kx-subtle">This Month (${esc(curMonth)})</p>
              <p class="mt-1 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">${monthEvents.length.toLocaleString()}</p>
            </div>
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold kx-subtle">Today (${esc(curDay.slice(5))})</p>
              <p class="mt-1 font-mono text-2xl font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">${todayEvents.length.toLocaleString()}</p>
            </div>
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold kx-subtle">Locations · Countries</p>
              <p class="mt-1 font-mono text-2xl font-extrabold tabular-nums kx-text">${topLocations.length} · ${topCountries.length}</p>
            </div>
          </div>

          ${
            topCountries.length
              ? `<div class="mt-4 flex flex-wrap items-center gap-2 border-t kx-border pt-4">
                  <span class="text-[11px] font-semibold kx-subtle">Top Countries:</span>
                  ${topCountries
                    .map(
                      ([country, cnt]) =>
                        `<span class="inline-flex items-center gap-1.5 rounded-lg border kx-border bg-white px-2.5 py-1 text-[11px] font-semibold kx-text dark:bg-slate-900">${esc(country)} <span class="font-mono text-sky-600 dark:text-[#00D2FF]">${cnt}</span></span>`,
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <!-- Last 14 Days Trend -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-base font-bold kx-text">Last 14 Days Visit Trend</h3>
            <span class="text-xs font-semibold kx-muted">Mobile ${mobilePct}% (${mobileCount}) · Desktop ${events.length ? 100 - mobilePct : 0}% (${desktopCount})</span>
          </div>
          <div class="mt-5 grid grid-cols-14 items-end gap-1.5" style="grid-template-columns: repeat(14, minmax(0, 1fr)); height: 120px;">
            ${days
              .map((d) => {
                const hPct = d.count ? Math.max(10, Math.round((d.count * 100) / maxDay)) : 3;
                return `
                  <div class="flex h-full flex-col items-center justify-end gap-1" title="${esc(d.key)}: ${d.count} visits">
                    <span class="font-mono text-[10px] font-bold tabular-nums kx-subtle">${d.count || ''}</span>
                    <div class="w-full rounded-t-md ${d.count ? 'bg-sky-600 dark:bg-[#00D2FF]' : 'bg-slate-200 dark:bg-slate-800'}" style="height:${hPct}%"></div>
                    <span class="truncate font-mono text-[9px] kx-subtle">${esc(d.label)}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Visitor Locations & Exact Referrer URLs -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div class="kx-card rounded-2xl p-6">
            <h3 class="font-display text-base font-bold kx-text">Visitor Locations (শহর / বিভাগ / দেশ)</h3>
            <p class="mt-0.5 text-[11px] kx-subtle">কোন এলাকা ও দেশ থেকে সবচেয়ে বেশি ভিজিটর আসছেন (নতুন ভিজিট থেকেই লোকেশন রেকর্ড হবে)</p>
            <div class="mt-4 space-y-3">
              ${
                topLocations.length
                  ? topLocations.map(([loc, cnt]) => barRow(loc, cnt, maxLocation, 'bg-orange-500')).join('')
                  : '<p class="text-xs kx-muted">এখনো লোকেশন ডাটা আসেনি। নতুন ভিজিটর সাইটে এলেই শহর, বিভাগ ও দেশ এখানে অটো দেখা যাবে।</p>'
              }
            </div>
          </div>

          <div class="kx-card rounded-2xl p-6">
            <h3 class="font-display text-base font-bold kx-text">Referrer Addresses (যেই লিংক থেকে এসেছে)</h3>
            <p class="mt-0.5 text-[11px] kx-subtle">Direct ছাড়া অন্য ওয়েবসাইট বা সোশ্যাল মিডিয়ার exact URL অ্যাড্রেস</p>
            <div class="mt-4 space-y-2.5">
              ${
                topReferrerUrls.length
                  ? topReferrerUrls
                      .map(
                        ([url, cnt]) => `
                    <div class="kx-card-alt flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs">
                      <span class="truncate font-mono text-[11px] kx-text" title="${esc(url)}">${esc(url)}</span>
                      <span class="shrink-0 font-mono font-bold text-emerald-600 dark:text-emerald-400">${cnt}</span>
                    </div>
                  `,
                      )
                      .join('')
                  : '<p class="text-xs kx-muted">এখনো বাইরের কোনো ওয়েবসাইট লিংক (Referrer URL) রেকর্ড হয়নি। Facebook, Google বা অন্য সাইট থেকে ক্লিক এলে লিংকটি এখানে দেখা যাবে।</p>'
              }
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div class="kx-card rounded-2xl p-6">
            <h3 class="font-display text-base font-bold kx-text">Top Traffic Sources</h3>
            <p class="mt-0.5 text-[11px] kx-subtle">Google, Facebook, WhatsApp, Direct, etc.</p>
            <div class="mt-4 space-y-3">
              ${
                topSources.length
                  ? topSources.map(([src, cnt]) => barRow(src, cnt, maxSource, 'bg-emerald-500')).join('')
                  : '<p class="text-xs kx-muted">No traffic recorded yet. Public visits will appear here automatically.</p>'
              }
            </div>
          </div>

          <div class="kx-card rounded-2xl p-6">
            <h3 class="font-display text-base font-bold kx-text">Top Pages &amp; Portfolios</h3>
            <p class="mt-0.5 text-[11px] kx-subtle">Most viewed pages, services, tools &amp; member portfolios</p>
            <div class="mt-4 space-y-3">
              ${
                topPages.length
                  ? topPages.map(([pg, cnt]) => barRow(pg, cnt, maxPage, 'bg-sky-600 dark:bg-[#00D2FF]')).join('')
                  : '<p class="text-xs kx-muted">No page views recorded yet.</p>'
              }
            </div>
          </div>

          <div class="kx-card rounded-2xl p-6">
            <h3 class="font-display text-base font-bold kx-text">Search Keywords &amp; Campaigns</h3>
            <p class="mt-0.5 text-[11px] kx-subtle">Captured from search links (?q=, utm_term, utm_campaign)</p>
            <div class="mt-4 space-y-2.5">
              ${
                topKeywords.length
                  ? topKeywords
                      .map(
                        ([kw, cnt]) => `
                    <div class="kx-card-alt flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs">
                      <span class="truncate font-medium kx-text">${esc(kw)}</span>
                      <span class="shrink-0 font-mono font-bold text-orange-600 dark:text-[#FF5500]">${cnt}</span>
                    </div>
                  `,
                      )
                      .join('')
                  : '<p class="text-xs kx-muted">No search queries or UTM keywords logged yet. Tip: add <span class="font-mono">?utm_source=facebook&amp;utm_campaign=offer</span> to ad links to track them cleanly.</p>'
              }
            </div>
          </div>
        </div>

        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-base font-bold kx-text">Recent Public Visits Log (Address &amp; Source)</h3>
            <span class="text-[11px] kx-subtle">Showing latest ${Math.min(50, events.length)} visits</span>
          </div>
          <div class="mt-4 overflow-x-auto">
            ${
              events.length
                ? `<table class="w-full text-left text-xs">
                    <thead>
                      <tr class="border-b kx-border text-[10px] uppercase tracking-wider kx-subtle">
                        <th class="pb-2 pr-3">Date / Time</th>
                        <th class="pb-2 pr-3">Page</th>
                        <th class="pb-2 pr-3">Source &amp; Referrer Address</th>
                        <th class="pb-2 pr-3">Location / Network</th>
                        <th class="pb-2 pr-3">Keyword / Campaign</th>
                        <th class="pb-2">Device</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-200/70 dark:divide-slate-800">
                      ${events
                        .slice(0, 50)
                        .map((ev) => {
                          const locStr = resolveLoc(ev);
                          const refDisplay = ev.referrerUrl || ev.referrerHost || '';
                          return `
                        <tr>
                          <td class="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] kx-subtle">${esc(fmtVisitTime(ev))}</td>
                          <td class="max-w-[180px] truncate py-2.5 pr-3 font-mono font-semibold kx-text" title="${esc(ev.page || '/home')}">${esc(ev.page || '/home')}</td>
                          <td class="max-w-[230px] py-2.5 pr-3">
                            <p class="font-semibold kx-text">${esc(ev.source || 'Direct')}</p>
                            ${refDisplay ? `<p class="truncate font-mono text-[10px] kx-subtle" title="${esc(refDisplay)}">${esc(refDisplay)}</p>` : ''}
                          </td>
                          <td class="max-w-[230px] py-2.5 pr-3">
                            <p class="font-medium kx-text">${esc(locStr || '—')}</p>
                            ${
                              ev.isp || ev.ipMasked
                                ? `<p class="truncate font-mono text-[10px] kx-subtle" title="${esc([ev.isp, ev.ipMasked].filter(Boolean).join(' · '))}">${esc([ev.isp, ev.ipMasked].filter(Boolean).join(' · '))}</p>`
                                : ''
                            }
                          </td>
                          <td class="max-w-[160px] truncate py-2.5 pr-3 kx-muted">${esc(ev.searchQuery || '—')}</td>
                          <td class="whitespace-nowrap py-2.5 font-semibold kx-text">${esc(ev.device || 'Desktop')}</td>
                        </tr>
                      `;
                        })
                        .join('')}
                    </tbody>
                  </table>`
                : '<p class="text-xs kx-muted">No recent visits recorded yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'social') {
    const waNum = siteConfig.whatsappNumber ?? '+880 1838 403958';
    const waMsg = siteConfig.whatsappMessage ?? 'Hello KLORIX TECH, I would like to inquire about your services or tools.';
    const waLabel = siteConfig.whatsappLabel || 'WhatsApp';
    const waPreviewHref = buildWhatsAppHref(waNum, waMsg);

    panelHtml = `
      <form id="admin-social-form" class="space-y-6">
        <!-- 1. FLOATING WHATSAPP BUTTON CUSTOMIZER -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">DIRECT MESSAGING</p>
              <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Floating WhatsApp Button</h2>
              <p class="mt-1 text-xs kx-muted">Customize the WhatsApp phone number, button label, default greeting message, or show/hide the button across the website.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              ${
                waPreviewHref
                  ? `<a href="${esc(waPreviewHref)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1ebe5d]">
                      <span>${esc(waLabel)}</span>
                      <span class="opacity-85">↗</span>
                    </a>`
                  : ''
              }
              <button type="submit" class="rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Save WhatsApp &amp; Social</button>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">WhatsApp Phone Number (e.g. +880 1XXX-XXXXXX or 01XXXXXXXXX)</label>
              <input id="sc-wa-number" type="text" maxlength="40" value="${esc(waNum)}" placeholder="+880 1XXX-XXXXXX" class="kx-input w-full rounded-lg px-3 py-2.5 font-mono text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Button Text Label (Desktop Pill)</label>
              <input id="sc-wa-label" type="text" maxlength="30" value="${esc(waLabel)}" placeholder="WhatsApp" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div class="md:col-span-2">
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Default Pre-filled WhatsApp Message (Optional)</label>
              <input id="sc-wa-message" type="text" maxlength="300" value="${esc(waMsg)}" placeholder="Hello KLORIX TECH, I would like to inquire about your services..." class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>

          <label class="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs font-medium kx-text">
            <input id="sc-wa-enabled" type="checkbox" ${siteConfig.whatsappEnabled !== false ? 'checked' : ''} class="h-4 w-4 accent-emerald-600" />
            <span>Show floating WhatsApp button on screen</span>
          </label>
        </div>

        <!-- 2. OFFICIAL SOCIAL MEDIA CHANNELS -->
        <div class="kx-card rounded-2xl p-6">
          <div class="border-b kx-border pb-4">
            <p class="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600 dark:text-[#00D2FF]">SOCIAL PROFILES</p>
            <h2 class="mt-0.5 font-display text-xl font-bold kx-text">Official Social Media Channels</h2>
            <p class="mt-1 text-xs kx-muted">Any link you fill in below automatically appears in your Website Footer and connects to Google's official brand profile. Leave a field blank to hide it.</p>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">YouTube Channel URL</label>
              <input id="sc-youtube" type="url" maxlength="300" value="${esc(siteConfig.youtubeUrl ?? 'https://www.youtube.com/@KlorixTech')}" placeholder="https://www.youtube.com/@KlorixTech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Facebook Page URL</label>
              <input id="sc-facebook" type="url" maxlength="300" value="${esc(siteConfig.facebookUrl ?? 'https://www.facebook.com/KlorixTech')}" placeholder="https://www.facebook.com/KlorixTech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Instagram Profile URL</label>
              <input id="sc-instagram" type="url" maxlength="300" value="${esc(siteConfig.instagramUrl || '')}" placeholder="https://www.instagram.com/klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">LinkedIn Page URL</label>
              <input id="sc-linkedin" type="url" maxlength="300" value="${esc(siteConfig.linkedinUrl || '')}" placeholder="https://www.linkedin.com/company/klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">X (Twitter) Profile URL</label>
              <input id="sc-twitter" type="url" maxlength="300" value="${esc(siteConfig.twitterUrl || '')}" placeholder="https://x.com/klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">TikTok Profile URL</label>
              <input id="sc-tiktok" type="url" maxlength="300" value="${esc(siteConfig.tiktokUrl || '')}" placeholder="https://www.tiktok.com/@klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Telegram Channel / Support URL</label>
              <input id="sc-telegram" type="url" maxlength="300" value="${esc(siteConfig.telegramUrl || '')}" placeholder="https://t.me/klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">GitHub Organization / Profile URL</label>
              <input id="sc-github" type="url" maxlength="300" value="${esc(siteConfig.githubUrl || '')}" placeholder="https://github.com/klorixtech" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>
        </div>

        <!-- 3. OFFICIAL CONTACT INFO -->
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Official Contact Email &amp; Location</h3>
          <p class="mt-0.5 text-xs kx-muted">Shown in the website footer, Privacy Policy, and Contact section.</p>
          <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Contact Email</label>
              <input id="sc-email" type="email" value="${esc(siteConfig.contactEmail || 'klorixtech@gmail.com')}" placeholder="klorixtech@gmail.com" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Location</label>
              <input id="sc-loc" type="text" value="${esc(siteConfig.contactLocation || '')}" placeholder="Comilla & Dhaka, Bangladesh · Global Remote" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>

          <div class="mt-5 flex justify-end border-t kx-border pt-4">
            <button type="submit" class="rounded-lg bg-orange-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Save WhatsApp &amp; Social Media Settings</button>
          </div>
        </div>
      </form>
    `;
  } else if (tab === 'ai') {
    const aiKeys = Array.isArray(data.aiKeys) ? data.aiKeys : [];
    const aiEvents = Array.isArray(data.aiUsageEvents) ? data.aiUsageEvents : [];
    const envKeys = Array.isArray(state.adminAiRuntime?.envKeys) ? state.adminAiRuntime.envKeys : [];
    const probeResultsById = new Map(
      (Array.isArray(state.adminAiProbeResults) ? state.adminAiProbeResults : []).map((r) => [r.keyId, r]),
    );
    const envPoolEnabled = state.adminAiRuntime?.envPoolEnabled ?? siteConfig.aiEnvPoolEnabled !== false;
    const activeCustomCount = aiKeys.filter((k) => k.isActive !== false).length;
    const activeEnvCount = envPoolEnabled ? envKeys.filter((ek) => ek.isActive !== false).length : 0;
    const totalActivePoolCount = activeCustomCount + activeEnvCount;
    const autoServeOn = siteConfig.aiAutoServeEnabled !== false;
    const allowUserKeyOn = siteConfig.aiAllowUserKey !== false;
    const userRequestLimit = Math.max(0, Math.min(1000, Math.floor(Number(siteConfig.aiUserRequestLimit) || 0)));
    const userLimitWindow = siteConfig.aiUserLimitWindow === 'total' ? 'total' : 'daily';
    const activeAiMode = !autoServeOn ? 'byok' : allowUserKeyOn ? 'dual' : 'auto';
    const cvEnabledOn = siteConfig.aiCvEnabled !== false;
    const reelsEnabledOn = siteConfig.aiReelsEnabled !== false;
    const vaultDecryptFailedCount = Number(state.adminAiRuntime?.vaultDecryptFailedCount || 0);

    const fmtTs = (ts) => {
      const sec = ts?.seconds || 0;
      if (!sec) return 'Never';
      try {
        return new Date(sec * 1000).toLocaleString('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return '—';
      }
    };

    const startOfTodaySec = Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);
    let totalCalls = 0;
    let todayCalls = 0;
    let totalCredits = 0;
    let totalTokens = 0;
    let cvCalls = 0;
    let reelsCalls = 0;
    let ttsCalls = 0;
    const statsByKeyId = new Map();

    for (const ev of aiEvents) {
      const credits = Number(ev.credits || 0);
      const tokens = Number(ev.tokensUsed || 0);
      const sec = ev.createdAt?.seconds || 0;
      totalCalls += 1;
      if (sec >= startOfTodaySec) todayCalls += 1;
      totalCredits += credits;
      totalTokens += tokens;
      if (ev.tool === 'cv-maker') cvCalls += 1;
      else if (ev.tool === 'reels-tts') ttsCalls += 1;
      else reelsCalls += 1;

      const kid = ev.keyId || 'env_default';
      const prev = statsByKeyId.get(kid) || { calls: 0, okCalls: 0, errCalls: 0, credits: 0, tokens: 0, lastUsedAt: null, cv: 0, reels: 0, tts: 0 };
      prev.calls += 1;
      if (ev.status === 'error') prev.errCalls += 1;
      else prev.okCalls += 1;
      prev.credits += credits;
      prev.tokens += tokens;
      if (!prev.lastUsedAt || sec > (prev.lastUsedAt?.seconds || 0)) prev.lastUsedAt = ev.createdAt || null;
      if (ev.tool === 'cv-maker') prev.cv += 1;
      else if (ev.tool === 'reels-tts') prev.tts += 1;
      else prev.reels += 1;
      statsByKeyId.set(kid, prev);
    }

    const logFilter = state.adminAiLogFilter || 'all';
    const filteredEvents = aiEvents.filter((ev) => {
      if (logFilter === 'all') return true;
      if (logFilter.startsWith('tool:')) return ev.tool === logFilter.slice(5);
      if (logFilter.startsWith('key:')) return (ev.keyId || 'env_default') === logFilter.slice(4);
      return true;
    });

    const toolBadge = (t) => {
      if (t === 'cv-maker') return 'CV Maker';
      if (t === 'reels-tts') return 'Reels Voice (TTS)';
      if (t === 'reels-plan') return 'Reels Scene Plan';
      if (t === 'reels-transcribe') return 'Audio Transcribe';
      return 'Reels Script';
    };

    const filterKeyOptions = [
      ...envKeys.map((e) => ({ id: e.keyId, label: e.label })),
      ...aiKeys.map((k) => ({ id: k.keyId || k.id, label: k.label })),
    ];

    const runtimeErr = String(state.adminAiRuntimeError || '').trim();
    const serverAdminRejected = Boolean(state.adminAiRuntime && state.adminAiRuntime.isAdmin === false);
    const fb = state.adminAiFeedback || null;
    const renderFeedbackBanner = (feedback) => {
      if (!feedback || !feedback.message) return '';
      const cls =
        feedback.type === 'ok'
          ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
          : feedback.type === 'info'
            ? 'border-sky-500/45 bg-sky-500/12 text-sky-800 dark:text-sky-200'
            : 'border-rose-500/45 bg-rose-500/12 text-rose-800 dark:text-rose-200';
      return `
        <div class="rounded-xl border px-4 py-3 text-xs ${cls}">
          ${feedback.title ? `<p class="font-bold">${esc(feedback.title)}</p>` : ''}
          <p class="${feedback.title ? 'mt-1' : ''} whitespace-pre-line leading-relaxed">${esc(feedback.message)}</p>
        </div>
      `;
    };

    panelHtml = `
      <div class="space-y-6">
        ${
          runtimeErr || serverAdminRejected
            ? `<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 px-5 py-4 text-xs text-amber-900 dark:text-amber-200">
                <div class="min-w-0 flex-1">
                  <p class="font-bold">AI Server Runtime Status Warning</p>
                  <p class="mt-1 leading-relaxed">${
                    runtimeErr
                      ? `${esc(runtimeErr)}${
                          /404|405|not found|method not allowed/i.test(runtimeErr)
                            ? ' — স্ট্যাটিক হোস্টিং (যেমন GitHub Pages)-এ /api/* সার্ভারলেস রুট চলে না; লাইভ ডোমেইনে API চালু রাখতে প্রোজেক্টটি Vercel-এ ডিপ্লয় করুন।'
                            : ''
                        }`
                      : 'সার্ভার আপনার অ্যাডমিন টোকেন যাচাই করতে পারেনি (Admin session not verified on /api/ai/status)। দয়া করে Retry বাটনে ক্লিক করুন বা পুনরায় লগইন করুন।'
                  }</p>
                </div>
                <button type="button" id="btn-ai-retry-status" class="rounded-lg border border-amber-500/50 bg-amber-500/20 px-3.5 py-2 text-xs font-bold hover:bg-amber-500/30">
                  Retry Server Connection
                </button>
              </div>`
            : ''
        }

        ${
          vaultDecryptFailedCount > 0
            ? `<div class="rounded-2xl border border-rose-500/45 bg-rose-500/10 px-5 py-4 text-xs text-rose-800 dark:text-rose-200">
                <p class="font-bold">⚠️ ${vaultDecryptFailedCount} টি সেভ করা API Key এই সার্ভারে ডিক্রিপ্ট করা যায়নি</p>
                <p class="mt-1 leading-relaxed">AI Studio ও লাইভ ডোমেইন (Vercel)-এ আলাদা <code>GEMINI_API_KEY</code> বা <code>AI_VAULT_SECRET</code> থাকার কারণে এটি হতে পারে। সমাধান: দুই জায়গায় একই <code>AI_VAULT_SECRET</code> সেট করুন অথবা এই লাইভ প্যানেল থেকেই কীটি আবার যুক্ত করুন।</p>
              </div>`
            : ''
        }

        <!-- 1. ADMIN-ONLY AI STATUS + LIVE WEBSITE SCANNER CHATBOX -->
        <div class="kx-card rounded-2xl border-sky-500/35 p-6">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-lg font-bold kx-text">Admin-Only AI Website Scanner &amp; Chat</h2>
                <span class="rounded-md px-2.5 py-0.5 text-[10px] font-bold uppercase ${totalActivePoolCount > 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}">
                  ${totalActivePoolCount > 0 ? 'ADMIN-ONLY · CONNECTED' : 'ADMIN-ONLY · KEY NEEDED'}
                </span>
              </div>
              <p class="mt-1 text-xs kx-muted">
                এই AI সিস্টেম <strong>শুধুমাত্র অ্যাডমিন প্যানেলের জন্য</strong>। সাধারণ ইউজাররা এটি দেখতে বা ব্যবহার করতে পারবে না — তারা নিজেদের Google AI Studio API Key দিয়ে টুলস ব্যবহার করবে। নিচের চ্যাটবক্সে প্রশ্ন করে পুরো ওয়েবসাইটের লাইভ রিপোর্ট (ইউজার, অর্ডার, সার্ভিস, মেম্বার, ওয়ালেট, ইনবক্স) জেনে নিন।
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="btn-ai-probe-all" class="rounded-lg border kx-border bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300">
                Test All Keys
              </button>
              <button type="button" id="btn-ai-chat-clear" class="kx-card-alt rounded-lg px-3.5 py-2 text-xs font-semibold kx-text hover:border-rose-500">
                Clear Chat
              </button>
            </div>
          </div>

          <!-- LIVE SCANNED SITE SNAPSHOT STRIP -->
          <div class="mt-4 flex flex-wrap gap-2 text-[11px] font-bold">
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 kx-text">Users: ${(data.users || []).length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 text-sky-600 dark:text-[#00D2FF]">Official: ${(data.members || []).filter((mem) => mem.memberTier !== 'community').length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 text-orange-600 dark:text-[#FF5500]">Network: ${(data.members || []).filter((mem) => mem.memberTier === 'community').length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 kx-text">Catalog: ${(data.services || []).length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 text-emerald-600 dark:text-emerald-400">Orders: ${(data.orders || []).length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 text-amber-600 dark:text-amber-300">Pending Tx: ${(data.transactions || []).filter((t) => t.type === 'deposit' && t.status === 'pending').length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 kx-text">Inquiries: ${(data.inquiries || []).length}</span>
            <span class="rounded-lg border kx-border kx-card-alt px-2.5 py-1 kx-text">Certs: ${(data.certificates || []).length}</span>
          </div>

          <!-- 1-CLICK QUICK ASK PROMPTS -->
          <div class="mt-4 flex flex-wrap gap-1.5">
            ${[
              'পুরো ওয়েবসাইটের সংক্ষিপ্ত রিপোর্ট দাও',
              'মোট কতগুলো অর্ডার ও পেন্ডিং অর্ডার আছে?',
              'কয়জন অ্যাকাউন্ট খুলেছে এবং মেম্বার/কমিউনিটি কয়জন?',
              'কয়টি সার্ভিস, টুলস ও ডিজিটাল প্রোডাক্ট আছে?',
              'ওয়ালেট রিচার্জ ও ইনবক্সের পেন্ডিং অবস্থা কী?',
              'সার্টিফিকেট, পোস্ট ও হিরো স্লাইডের অবস্থা দেখাও',
            ]
              .map(
                (q) =>
                  `<button type="button" data-ai-quick-ask="${esc(q)}" class="rounded-lg border kx-border kx-card-alt px-2.5 py-1.5 text-[11px] font-semibold kx-text transition-colors hover:border-sky-500 hover:text-sky-600 dark:hover:text-[#00D2FF]">${esc(q)}</button>`,
              )
              .join('')}
          </div>

          <!-- CHAT TRANSCRIPT -->
          <div id="admin-ai-chat-log" class="mt-4 max-h-[380px] min-h-[200px] space-y-3 overflow-y-auto rounded-xl border kx-border kx-card-alt p-4">
            ${
              Array.isArray(state.adminAiChatMessages) && state.adminAiChatMessages.length
                ? state.adminAiChatMessages
                    .map((msg) => {
                      const isUser = msg.role === 'user';
                      return `
                        <div class="flex ${isUser ? 'justify-end' : 'justify-start'}">
                          <div class="max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                            isUser
                              ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]'
                              : msg.isError
                                ? 'border border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                                : 'kx-card kx-text'
                          }">
                            <p class="whitespace-pre-line">${esc(msg.text)}</p>
                            ${
                              !isUser && msg.meta
                                ? `<p class="mt-1.5 font-mono text-[10px] opacity-65">${esc(msg.meta)}</p>`
                                : ''
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join('')
                : `<div class="flex h-[168px] flex-col items-center justify-center text-center">
                    <p class="font-display text-sm font-bold kx-text">KLORIX Website AI Scanner প্রস্তুত</p>
                    <p class="mt-1 max-w-md text-xs kx-muted">ওয়েবসাইটের যেকোনো তথ্য বাংলায় বা ইংরেজিতে জিজ্ঞেস করুন — যেমন: “মোট কয়টা অর্ডার পড়েছে?”, “কয়জন ইউজার আছে?”, “কোন কোন সার্ভিস লাইভ?”।</p>
                  </div>`
            }
            ${
              state.adminAiChatBusy
                ? `<div class="flex justify-start">
                    <div class="kx-card rounded-2xl px-4 py-3 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">ওয়েবসাইট স্ক্যান করে উত্তর তৈরি হচ্ছে...</div>
                  </div>`
                : ''
            }
          </div>

          <!-- CHAT INPUT FORM -->
          <form id="admin-ai-chat-form" class="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              id="admin-ai-chat-input"
              type="text"
              maxlength="2000"
              placeholder="ওয়েবসাইট সম্পর্কে যেকোনো প্রশ্ন লিখুন..."
              ${state.adminAiChatBusy ? 'disabled' : ''}
              class="kx-input flex-1 rounded-xl px-4 py-3 text-xs sm:text-sm"
            />
            <button
              type="submit"
              ${state.adminAiChatBusy ? 'disabled' : ''}
              class="chamfer-btn shrink-0 bg-orange-600 px-6 py-3 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60"
            >
              ${state.adminAiChatBusy ? 'Scanning...' : 'জিজ্ঞেস করুন'}
            </button>
          </form>

          <!-- Compact Built-in Env Backup Toggle -->
          <form id="admin-ai-config-form" class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t kx-border pt-3">
            <label class="inline-flex cursor-pointer items-center gap-2 text-xs kx-muted">
              <input id="ai-cfg-envpool" type="checkbox" ${envPoolEnabled ? 'checked' : ''} class="h-3.5 w-3.5 rounded accent-sky-500" />
              <span>Use Built-in Server Env API Key as Backup (অ্যাডমিন চ্যাট ও টাস্কের জন্য)</span>
            </label>
            <button type="submit" class="kx-card-alt rounded-lg px-3.5 py-1.5 text-[11px] font-bold kx-text hover:border-sky-500">Save Backup Setting</button>
          </form>
        </div>

        <!-- 2. LIVE USAGE SUMMARY CARDS -->
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div class="kx-card rounded-xl p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Active Key Pool</p>
            <p class="mt-1 font-display text-2xl font-extrabold kx-text">${totalActivePoolCount} <span class="text-xs font-medium kx-muted">(${activeCustomCount} Custom + ${activeEnvCount} Env${envKeys.length && !envPoolEnabled ? ' Off' : ''})</span></p>
          </div>
          <div class="kx-card rounded-xl p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Total Requests</p>
            <p class="mt-1 font-display text-2xl font-extrabold text-sky-600 dark:text-[#00D2FF]">${totalCalls} <span class="text-xs font-medium kx-muted">(${todayCalls} today)</span></p>
          </div>
          <div class="kx-card rounded-xl p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Credits &amp; Tokens</p>
            <p class="mt-1 font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">${totalCredits} cr <span class="text-xs font-medium kx-muted">· ${totalTokens.toLocaleString()} tok</span></p>
          </div>
          <div class="kx-card rounded-xl p-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Tool Breakdown</p>
            <p class="mt-1 text-xs font-bold kx-text">CV: ${cvCalls} · Reels: ${reelsCalls} · TTS: ${ttsCalls}</p>
          </div>
        </div>

        <!-- 3. ADD MULTIPLE GOOGLE AI STUDIO KEYS -->
        <form id="admin-ai-add-key-form" novalidate class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-base font-bold kx-text">Add Google AI Studio API Key (অনেকগুলো API একসাথে রাখা যাবে)</h3>
          <p class="mt-0.5 text-xs kx-muted">যেকোনো বৈধ Google AI Studio API Key (যেমন AQ... বা AIza...) দিন — কী-এর নাম বা শুরুর অক্ষর না দেখে সার্ভার সরাসরি কাজ করছে কিনা যাচাই করে সচল ফ্রি মডেলগুলো (Text + TTS) অটোমেটিক অ্যাক্টিভ করবে।</p>
          <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Key Label (পরিচিত নাম)</label>
              <input id="ai-key-label" type="text" maxlength="80" placeholder="e.g. Primary Gmail Key #1" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Google AI Studio API Key</label>
              <div class="relative flex items-center">
                <input id="ai-key-secret" type="password" maxlength="200" placeholder="AQ... বা AIza... কী পেস্ট করুন" autocomplete="off" class="kx-input w-full rounded-lg py-2.5 pl-3 pr-16 text-xs font-mono" />
                <button type="button" id="btn-toggle-ai-secret" class="absolute right-2 rounded px-2 py-1 text-[10px] font-bold kx-subtle hover:kx-text">Show</button>
              </div>
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold kx-subtle">Optional Note</label>
              <input id="ai-key-note" type="text" maxlength="300" placeholder="e.g. Free Tier Pool A" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>

          <div id="admin-ai-add-feedback" class="mt-4 ${fb ? '' : 'hidden'}">
            ${fb ? renderFeedbackBanner(fb) : ''}
          </div>

          <div class="mt-4 flex flex-wrap items-center justify-between gap-4 border-t kx-border pt-4">
            <label class="flex cursor-pointer items-center gap-2 text-xs font-semibold kx-text">
              <input id="ai-key-default" type="checkbox" ${aiKeys.length === 0 ? 'checked' : ''} class="h-4 w-4 rounded accent-orange-500" />
              <span>Set as Primary Default Key (ডিফল্ট API হিসেবে ব্যবহার করুন)</span>
            </label>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="btn-ai-test-draft-key" class="rounded-lg border kx-border px-4 py-2.5 text-xs font-bold kx-text hover:border-sky-500">
                Test Key Only
              </button>
              <button type="submit" class="rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                Verify &amp; Activate API Key
              </button>
            </div>
          </div>
        </form>

        <!-- 4. CONNECTED API KEYS & PER-KEY USAGE -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-display text-base font-bold kx-text">Connected API Key Pool (${aiKeys.length + envKeys.length})</h3>
              <p class="mt-0.5 text-xs kx-muted">প্রতিটি API Key এখান থেকে Activate বা Deactivate করুন। অ্যাক্টিভ করলে সবাই এটি ব্যবহার করতে পারবে, আর সব ডিঅ্যাক্টিভ করলে ইউজারদের নিজের পার্সোনাল API Key দিতে হবে।</p>
            </div>
            ${
              envKeys.length
                ? `<button type="button" id="btn-ai-toggle-env-pool" data-next-env-active="${envPoolEnabled ? '0' : '1'}" class="rounded-lg border px-3.5 py-2 text-xs font-bold ${
                    envPoolEnabled
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300'
                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                  }">${envPoolEnabled ? 'Deactivate Env Keys' : 'Activate Env Keys'}</button>`
                : ''
            }
          </div>

          <div class="mt-4 space-y-3">
            ${envKeys
              .map((ek) => {
                const st = statsByKeyId.get(ek.keyId) || { calls: 0, credits: 0, tokens: 0, lastUsedAt: null, cv: 0, reels: 0, tts: 0 };
                const probe = probeResultsById.get(ek.keyId);
                const hasCustomDefault = aiKeys.some((k) => k.isDefault && k.isActive !== false);
                const modelList = probe?.models || (state.adminAiRuntime?.models || []).map((m) => m.id);
                return `
                  <div class="rounded-xl border ${envPoolEnabled ? 'border-sky-500/30 bg-sky-500/5' : 'border-rose-500/25 bg-slate-500/5 opacity-70'} p-4">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-display text-sm font-bold kx-text">${esc(ek.label)}</span>
                          <span class="rounded bg-slate-500/20 px-2 py-0.5 font-mono text-[10px] font-bold kx-muted">${esc(ek.maskedKey)}</span>
                          <span class="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">${hasCustomDefault ? 'BUILT-IN FAILOVER' : 'BUILT-IN DEFAULT'}</span>
                          <span class="rounded px-2 py-0.5 text-[10px] font-bold ${
                            !envPoolEnabled
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : probe && !probe.ok
                                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }">${!envPoolEnabled ? 'DEACTIVATED' : probe ? (probe.ok ? 'VERIFIED OK' : 'CHECK FAILED') : 'ENV ACTIVE'}</span>
                        </div>
                        <p class="mt-1 text-[11px] kx-muted">Calls: <strong>${st.calls}</strong> · Credits: <strong>${st.credits}</strong> · Tokens: <strong>${st.tokens.toLocaleString()}</strong> · CV: ${st.cv} · Reels: ${st.reels} · TTS: ${st.tts} · Last Used: <strong>${esc(fmtTs(st.lastUsedAt))}</strong></p>
                        ${modelList.length ? `<p class="mt-1 text-[10px] kx-subtle">Models: ${modelList.slice(0, 5).map((m) => esc(String(m).replace(/^models\//, ''))).join(', ')}</p>` : ''}
                      </div>
                      <button type="button" data-ai-key-probe="${esc(ek.keyId)}" class="rounded-lg border kx-border px-3 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500">Test Key</button>
                    </div>
                  </div>
                `;
              })
              .join('')}

            ${aiKeys.length === 0
              ? `<div class="rounded-xl border border-dashed kx-border p-5 text-center text-xs kx-muted">এখনো কোনো কাস্টম API Key যোগ করা হয়নি। উপরে ফর্ম থেকে একাধিক Google AI Studio API Key যোগ করলে সেগুলো এখানে দেখাবে ও ব্যাকআপ/ডিফল্ট হিসেবে কাজ করবে।</div>`
              : aiKeys
                  .map((k) => {
                    const kid = k.keyId || k.id;
                    const st = statsByKeyId.get(kid) || { calls: 0, credits: 0, tokens: 0, lastUsedAt: null, cv: 0, reels: 0, tts: 0 };
                    const isActive = k.isActive !== false;
                    const models = Array.isArray(k.models) ? k.models : [];
                    const ttsModels = Array.isArray(k.ttsModels) ? k.ttsModels : [];
                    return `
                      <div class="rounded-xl border ${isActive ? 'border-emerald-500/35' : 'border-rose-500/30 opacity-75'} p-4">
                        <div class="flex flex-wrap items-start justify-between gap-3">
                          <div class="min-w-0 flex-1">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="font-display text-sm font-bold kx-text">${esc(k.label)}</span>
                              <span class="rounded bg-slate-500/15 px-2 py-0.5 font-mono text-[10px] font-bold kx-muted">${esc(k.maskedKey)}</span>
                              ${k.isDefault ? '<span class="rounded bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-300">PRIMARY DEFAULT</span>' : ''}
                              <span class="rounded px-2 py-0.5 text-[10px] font-bold ${isActive ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'}">${isActive ? 'ACTIVE' : 'DEACTIVATED'}</span>
                              <span class="rounded px-2 py-0.5 text-[10px] font-bold ${k.lastStatus === 'error' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'}">${esc(String(k.lastStatus || 'ok').toUpperCase())}</span>
                            </div>
                            ${k.note ? `<p class="mt-0.5 text-[11px] kx-muted">${esc(k.note)}</p>` : ''}
                            <p class="mt-1.5 text-[11px] kx-text">
                              Calls: <strong>${st.calls}</strong> · Credits: <strong>${st.credits}</strong> · Tokens: <strong>${st.tokens.toLocaleString()}</strong>
                              <span class="kx-muted"> (CV: ${st.cv}, Reels: ${st.reels}, TTS: ${st.tts})</span>
                              · Last Used: <strong>${esc(fmtTs(st.lastUsedAt))}</strong>
                            </p>
                            <p class="mt-1 text-[10px] kx-subtle">
                              Auto-Detected Free Models (${models.length} text / ${ttsModels.length} TTS):
                              ${models.slice(0, 4).map((m) => esc(String(m).replace(/^models\//, ''))).join(', ') || 'None'}
                              ${ttsModels.length ? ` | Voice: ${ttsModels.slice(0, 2).map((m) => esc(String(m).replace(/^models\//, ''))).join(', ')}` : ''}
                              · Checked: ${esc(fmtTs(k.lastCheckedAt))}
                            </p>
                          </div>
                          <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" data-ai-key-probe="${esc(kid)}" class="rounded-lg border kx-border px-2.5 py-1.5 text-[11px] font-semibold kx-text hover:border-sky-500">Test</button>
                            ${!k.isDefault ? `<button type="button" data-ai-key-default="${esc(kid)}" class="rounded-lg border border-orange-500/40 bg-orange-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 hover:bg-orange-500/20 dark:text-orange-300">Make Default</button>` : ''}
                            <button type="button" data-ai-key-toggle="${esc(kid)}" data-ai-next-active="${isActive ? '0' : '1'}" class="rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${isActive ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300' : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'}">${isActive ? 'Deactivate' : 'Activate'}</button>
                            <button type="button" data-ai-key-delete="${esc(kid)}" class="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300">Delete</button>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
          </div>
        </div>

        <!-- 5. USAGE AUDIT LOG (WHEN / WHICH KEY / HOW MUCH) -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="font-display text-base font-bold kx-text">AI API Usage History (${filteredEvents.length})</h3>
              <p class="mt-0.5 text-xs kx-muted">কখন, কোন API Key, কোন টুলস (CV / Reels / TTS) এবং কত টোকেন ও ক্রেডিট খরচ হয়েছে তার রিয়েল-টাইম হিসাব।</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select id="ai-usage-filter" class="kx-input rounded-lg px-3 py-1.5 text-xs">
                <option value="all" ${logFilter === 'all' ? 'selected' : ''}>All Keys &amp; Tools</option>
                <option value="tool:cv-maker" ${logFilter === 'tool:cv-maker' ? 'selected' : ''}>Tool: CV Maker</option>
                <option value="tool:reels-script" ${logFilter === 'tool:reels-script' ? 'selected' : ''}>Tool: Reels Script</option>
                <option value="tool:reels-plan" ${logFilter === 'tool:reels-plan' ? 'selected' : ''}>Tool: Reels Scene Plan</option>
                <option value="tool:reels-tts" ${logFilter === 'tool:reels-tts' ? 'selected' : ''}>Tool: Reels Voice (TTS)</option>
                ${filterKeyOptions.map((ko) => `<option value="key:${esc(ko.id)}" ${logFilter === `key:${ko.id}` ? 'selected' : ''}>Key: ${esc(ko.label)}</option>`).join('')}
              </select>
              ${aiEvents.length ? `<button type="button" id="btn-ai-clear-logs" class="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:text-rose-300">Clear Logs</button>` : ''}
            </div>
          </div>

          <div class="mt-4 overflow-x-auto">
            ${
              filteredEvents.length === 0
                ? '<p class="py-6 text-center text-xs kx-muted">এখনো কোনো AI ব্যবহারের লগ রেকর্ড হয়নি। ক্লায়েন্ট বা আপনি টুলস ব্যবহার করলেই এখানে লাইভ হিসাব দেখাবে।</p>'
                : `<table class="w-full min-w-[680px] text-left text-xs">
                    <thead>
                      <tr class="border-b kx-border text-[11px] font-semibold uppercase kx-subtle">
                        <th class="py-2 pr-3">Time</th>
                        <th class="py-2 pr-3">API Key</th>
                        <th class="py-2 pr-3">Tool</th>
                        <th class="py-2 pr-3">Client</th>
                        <th class="py-2 pr-3">Model</th>
                        <th class="py-2 pr-3">Tokens / Credits</th>
                        <th class="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y kx-border">
                      ${filteredEvents
                        .slice(0, 80)
                        .map(
                          (ev) => `
                            <tr>
                              <td class="whitespace-nowrap py-2.5 pr-3 kx-muted">${esc(fmtTs(ev.createdAt))}</td>
                              <td class="py-2.5 pr-3 font-semibold kx-text">${esc(ev.keyLabel || ev.keyId || 'Default')}</td>
                              <td class="whitespace-nowrap py-2.5 pr-3 kx-text">${esc(toolBadge(ev.tool))}</td>
                              <td class="py-2.5 pr-3 kx-muted">${esc(ev.userEmail || ev.userName || 'User')}</td>
                              <td class="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] kx-subtle">${esc(ev.model || '—')}</td>
                              <td class="whitespace-nowrap py-2.5 pr-3 font-semibold kx-text">${Number(ev.tokensUsed || 0).toLocaleString()} tok · ${Number(ev.credits || 0)} cr</td>
                              <td class="whitespace-nowrap py-2.5">
                                <span class="rounded px-2 py-0.5 text-[10px] font-bold ${ev.status === 'error' ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}">${ev.status === 'error' ? esc(ev.errorCode || 'ERROR') : 'OK'}</span>
                              </td>
                            </tr>
                          `,
                        )
                        .join('')}
                    </tbody>
                  </table>`
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'moderation') {
    const modCfg = data.aiModerationConfig || { enabled: false, lastScanAt: '', lastScanSummary: '' };
    const trashItems = Array.isArray(data.moderationTrash) ? data.moderationTrash : [];
    const postCount = (data.posts || []).length;
    const inquiryCount = (data.inquiries || []).length;
    const fmtModTime = (val) => {
      if (!val) return 'Never scanned';
      try {
        const d = val?.seconds ? new Date(val.seconds * 1000) : new Date(val);
        if (Number.isNaN(d.getTime())) return String(val);
        return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      } catch {
        return String(val);
      }
    };
    const catMeta = (cat) => {
      const map = {
        hate_speech: { label: 'Hate Speech', cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35' },
        nsfw: { label: 'Explicit / NSFW', cls: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/35' },
        harassment: { label: 'Harassment', cls: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35' },
        spam: { label: 'Spam', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35' },
        scam: { label: 'Scam / Phishing', cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35' },
      };
      return map[cat] || { label: String(cat || 'Flagged'), cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35' };
    };
    const totalBatchCount = postCount + inquiryCount;

    panelHtml = `
      <div class="space-y-6">
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-start justify-between gap-4 border-b kx-border pb-5">
            <div>
              <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-600 dark:text-[#00D2FF]">Server-Side AI Protection</p>
              <h2 class="mt-1 font-display text-xl font-bold kx-text">AI Content Moderation</h2>
              <p class="mt-1 max-w-2xl text-xs leading-relaxed kx-muted">
                Automatically screens new and existing posts and user comments/inquiries in <strong>Bengali &amp; English</strong> for hate speech, explicit/NSFW content, harassment, spam, and scams. Flagged items are quarantined in Moderation Trash instead of appearing live.
              </p>
            </div>
            <label class="inline-flex cursor-pointer items-center gap-3 rounded-xl border kx-border kx-card-alt px-4 py-2.5 select-none">
              <span class="text-xs font-bold kx-text">Enable Auto-Moderation</span>
              <span class="relative inline-flex h-6 w-11 shrink-0 items-center">
                <input id="toggle-auto-moderation" type="checkbox" ${modCfg.enabled ? 'checked' : ''} class="peer sr-only" />
                <span class="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 peer-focus:ring-2 peer-focus:ring-sky-500/40 dark:bg-slate-700"></span>
                <span class="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"></span>
              </span>
            </label>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Auto-Moderation</p>
              <p class="mt-1 font-display text-lg font-extrabold ${modCfg.enabled ? 'text-emerald-600 dark:text-emerald-400' : 'kx-muted'}">${modCfg.enabled ? 'ENABLED' : 'DISABLED'}</p>
              <p class="mt-0.5 text-[11px] kx-subtle">Stored in adminConfig/aiModeration</p>
            </div>
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Last Scan</p>
              <p class="mt-1 text-sm font-bold kx-text">${esc(fmtModTime(modCfg.lastScanAt))}</p>
              <p class="mt-0.5 text-[11px] kx-subtle">${esc(modCfg.lastScanSummary || 'No scan summary recorded yet.')}</p>
            </div>
            <div class="kx-card-alt rounded-xl p-4">
              <p class="text-[11px] font-semibold uppercase tracking-wider kx-subtle">Moderation Trash</p>
              <p class="mt-1 font-display text-lg font-extrabold ${trashItems.length ? 'text-rose-600 dark:text-rose-400' : 'kx-text'}">${trashItems.length}</p>
              <p class="mt-0.5 text-[11px] kx-subtle">${postCount} live posts · ${inquiryCount} user messages</p>
            </div>
          </div>

          <div class="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" id="btn-scan-existing-moderation" ${totalBatchCount === 0 ? 'disabled' : ''} class="rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#00D2FF] dark:text-[#081024]">
              Scan Existing Posts &amp; Comments Now (${totalBatchCount})
            </button>
            <p id="mod-scan-status" class="text-xs font-medium kx-muted">Runs in batches of 10 via secure server route.</p>
          </div>
        </div>

        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b kx-border pb-4">
            <div>
              <h3 class="font-display text-lg font-bold kx-text">Moderation Trash (${trashItems.length})</h3>
              <p class="mt-0.5 text-xs kx-muted">Automatically removed or blocked items awaiting review. Only admins can view, restore, or permanently delete these items.</p>
            </div>
          </div>

          <div class="mt-4 space-y-3">
            ${trashItems.length
              ? trashItems
                  .map((item) => {
                    const cm = catMeta(item.category);
                    const typeLabel = item.sourceType === 'post' ? 'Post' : 'Comment / Inquiry';
                    const detectedLabel = item.detectedBy === 'batch_scan' ? 'Batch Scan' : 'Real-Time';
                    return `
                      <div class="kx-card-alt rounded-xl border border-rose-500/20 p-4 text-xs">
                        <div class="flex flex-wrap items-start justify-between gap-3">
                          <div class="space-y-1">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${cm.cls}">${esc(cm.label)}</span>
                              <span class="rounded border kx-border px-2 py-0.5 text-[10px] font-semibold kx-muted">${esc(typeLabel)}</span>
                              <span class="text-[11px] kx-subtle">${esc(detectedLabel)} · ${esc(fmtModTime(item.trashedAt))}</span>
                            </div>
                            <p class="text-[11px] kx-muted">
                              <strong class="kx-text">${esc(item.authorName || 'Unknown')}</strong>${item.authorEmail ? ` (${esc(item.authorEmail)})` : ''}
                            </p>
                          </div>
                          <div class="flex flex-wrap items-center gap-2">
                            <button type="button" data-mod-restore="${esc(item.id)}" class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300">Restore</button>
                            <button type="button" data-mod-delete="${esc(item.id)}" class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300">Delete Permanently</button>
                          </div>
                        </div>
                        ${item.title ? `<p class="mt-2.5 font-bold kx-text">${esc(item.title)}</p>` : ''}
                        <p class="mt-1.5 whitespace-pre-wrap rounded-lg border kx-border bg-white/50 p-3 leading-relaxed kx-text dark:bg-slate-950/40">${esc(item.text)}</p>
                        <p class="mt-2 text-[11px] text-rose-700 dark:text-rose-300"><strong>Reason:</strong> ${esc(item.reason || 'Flagged by AI moderation.')}</p>
                      </div>
                    `;
                  })
                  .join('')
              : '<div class="kx-card-alt rounded-xl p-8 text-center text-xs kx-muted">Moderation Trash is clean. No flagged posts or comments are currently quarantined.</div>'}
          </div>
        </div>
      </div>
    `;
  }

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">ADMINISTRATION</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text">KLORIX Control Panel</h1>
          </div>
          <button type="button" id="btn-admin-refresh" class="kx-card rounded-lg px-4 py-2 text-xs font-semibold kx-text hover:border-sky-500">Refresh Live Data</button>
        </div>

        <div id="admin-toast" class="fixed top-20 right-4 left-4 sm:left-auto sm:w-[440px] z-[70] hidden rounded-xl border border-emerald-500/40 bg-emerald-500/95 px-4 py-3 text-xs font-semibold text-white shadow-2xl backdrop-blur-md"></div>

        <div class="kx-card mt-6 flex w-full gap-1 overflow-x-auto rounded-xl p-1 sm:inline-flex sm:w-auto sm:flex-wrap">
          ${tabBtn('users', `Users & Members (${data.users.length})`)}
          ${tabBtn('wallets', `Payments & Orders (${data.orders.length}${pendingDepositsCount ? ` · ${pendingDepositsCount} New` : ''})`)}
          ${tabBtn('catalog', 'Services, Tools & Products')}
          ${tabBtn('certificates', 'Certificates')}
          ${tabBtn('posts', 'Announcements')}
          ${tabBtn('inquiries', `Inbox (${data.inquiries.length})`)}
          ${tabBtn('hero', 'Hero')}
          ${tabBtn('seo', 'SEO')}
          ${tabBtn('analytics', 'Traffic & Analytics')}
          ${tabBtn('social', 'WhatsApp & Social')}
          ${tabBtn('ai', `AI System${(data.aiKeys || []).length ? ` (${data.aiKeys.length})` : ''}`)}
          ${tabBtn('moderation', `AI Moderation${(data.moderationTrash || []).length ? ` (${data.moderationTrash.length})` : ''}`)}
        </div>

        <div class="mt-8">${panelHtml}</div>
      </div>
    </section>
  `;
}
