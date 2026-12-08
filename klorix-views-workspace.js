// KLORIX TECH — Client Dashboard (Orders Breakdown, Active Tools, Live Inbox, Member Work Desk),
// Dedicated Settings Page (Light/Dark Theme + Profile Photo + Delete Account), Portfolio Studio & Full Admin Panel

import { PRIMARY_ADMIN_EMAIL } from './klorix-firebase.js';
import { esc } from './klorix-views-public.js';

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

// Reusable Dual-Mode Image Input (Paste URL OR Upload Image File Directly!)
function renderImageField({ id = '', name = '', value = '', placeholder = 'Paste image URL or upload file', alpha = false, compact = false }) {
  const inputId = id || `img_${Math.random().toString(36).slice(2, 9)}`;
  return `
    <div class="flex items-center gap-1.5">
      <input
        ${id ? `id="${esc(id)}"` : `id="${inputId}"`}
        ${name ? `name="${esc(name)}"` : ''}
        type="text"
        value="${esc(value || '')}"
        placeholder="${esc(placeholder)}"
        class="kx-input w-full min-w-0 rounded-lg ${compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2 text-xs'}"
      />
      <label
        class="kx-card-alt inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold text-sky-600 transition-colors hover:border-sky-500 dark:text-[#00D2FF]"
        title="Upload image from device"
      >
        <i data-lucide="upload" class="h-3.5 w-3.5"></i>
        <span class="hidden sm:inline">Upload</span>
        <input
          type="file"
          accept="image/*"
          data-upload-target="${esc(id || inputId)}"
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

// ==================== 0. DEDICATED SETTINGS PAGE (#/settings) ====================
export function renderSettingsPage(state) {
  const { user, userAccount, isAdmin, ownMember, theme, deleteConfirmOpen } = state;
  const isMember = Boolean(ownMember && ownMember.status === 'approved');
  const avatarSrc = userAccount?.photoUrl || ownMember?.avatarUrl || user?.photoURL || '';
  const displayName = userAccount?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Client';

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container max-w-5xl space-y-6">
        <div class="border-b kx-border pb-5">
          <p class="text-xs font-semibold tracking-[0.22em] text-sky-600 dark:text-[#00D2FF]">PREFERENCES &amp; ACCOUNT</p>
          <h1 class="mt-1 font-display text-3xl font-extrabold kx-text sm:text-4xl">Settings</h1>
          <p class="mt-1 text-sm kx-muted">Switch between Light and Dark interface modes, update your profile photo, or manage your KLORIX account.</p>
        </div>

        <!-- 1. Interface Theme (Available to Everyone) -->
        <div class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Interface Appearance</h2>
          <p class="mt-1 text-xs kx-muted">Your selected theme is saved automatically on this browser.</p>
          <div class="mt-4">${renderThemeSwitcherCards(theme)}</div>
        </div>

        ${
          user
            ? `
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <!-- 2. Profile Photo & Info -->
            <form id="settings-profile-form" class="kx-card rounded-2xl p-6 lg:col-span-7">
              <h2 class="font-display text-lg font-bold kx-text">Profile Photo &amp; Account Details</h2>
              <p class="mt-1 text-xs kx-muted">Upload your own photo directly or paste an image link.</p>

              <div class="mt-5 flex items-center gap-4">
                <div class="kx-card-alt flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
                  ${
                    avatarSrc
                      ? `<img src="${esc(avatarSrc)}" alt="${esc(displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                      : `<i data-lucide="user" class="h-7 w-7 kx-subtle"></i>`
                  }
                </div>
                <div class="min-w-0">
                  <p class="truncate font-display text-base font-bold kx-text">${esc(displayName)}</p>
                  <p class="truncate font-mono text-xs kx-subtle">${esc(user.email)}</p>
                  <p class="mt-0.5 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">
                    ${isAdmin ? 'Administrator' : isMember ? `Official Member · ${esc(ownMember.roleTitle)}` : 'Standard Client Account'}
                  </p>
                </div>
              </div>

              <div class="mt-5 space-y-3.5">
                <div>
                  <label class="block text-xs font-medium kx-muted">Display Name</label>
                  <input id="sp-name" type="text" required maxlength="80" value="${esc(displayName)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-medium kx-muted">Profile Photo (Upload File or Paste URL)</label>
                  <div class="mt-1">
                    ${renderImageField({ id: 'sp-photo', value: avatarSrc, placeholder: 'https://... or click Upload', alpha: true })}
                  </div>
                </div>
              </div>

              <div id="sp-feedback" class="mt-4 hidden rounded-xl border px-4 py-2.5 text-xs font-medium"></div>

              <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
                ${
                  isMember || isAdmin
                    ? `<a href="#/studio" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Open Portfolio Studio →</a>`
                    : `<span class="text-xs kx-subtle">Need member access? Contact Admin Desk.</span>`
                }
                <button type="submit" class="chamfer-btn bg-sky-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
                  Save Profile
                </button>
              </div>
            </form>

            <!-- 3. Danger Zone: Delete Account -->
            <div class="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-6 lg:col-span-5">
              <h3 class="font-display text-lg font-bold text-rose-600 dark:text-rose-300">Danger Zone · Delete Account</h3>
              <p class="mt-2 text-xs leading-relaxed kx-muted">
                Permanently remove your KLORIX user account, wallet profile, and member portfolio from our platform. Both clients and members can delete their own account at any time.
              </p>
              ${
                deleteConfirmOpen
                  ? `<div class="kx-card mt-5 rounded-xl border-rose-500/50 p-4">
                      <p class="text-xs font-semibold text-rose-600 dark:text-rose-200">Are you sure you want to permanently delete your account?</p>
                      <div class="mt-3 flex flex-wrap gap-2.5">
                        <button type="button" id="btn-confirm-delete-account" class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500">Yes, Delete Permanently</button>
                        <button type="button" id="btn-cancel-delete-account" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text">Cancel</button>
                      </div>
                    </div>`
                  : `<button type="button" id="btn-open-delete-account" class="mt-5 rounded-lg border border-rose-500/50 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:text-rose-200">
                      Delete My Account
                    </button>`
              }
              <div id="delete-account-feedback" class="mt-3 hidden text-xs text-rose-600 dark:text-rose-300"></div>
            </div>
          </div>
        `
            : `
          <div class="kx-card rounded-2xl p-8 text-center">
            <h2 class="font-display text-xl font-bold kx-text">Sign In to Manage Your Account</h2>
            <p class="mx-auto mt-2 max-w-md text-sm kx-muted">Sign in with Google to upload your profile photo, track orders, access Inbox replies, or manage your account settings.</p>
            <button type="button" data-action="signin" class="chamfer-btn mt-5 bg-sky-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">
              Sign In with Google
            </button>
          </div>
        `
        }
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
              Sign In with Google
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

  const activeTab = dashTab || 'overview';
  const isMember = Boolean(ownMember && ownMember.status === 'approved');
  const canWorkDesk = isMember || isAdmin;
  const firstName = (user.displayName || user.email?.split('@')[0] || 'Client').split(' ')[0];

  const tabBtn = (id, label) => `
    <button type="button" data-dash-tab="${id}" class="whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
      activeTab === id
        ? 'bg-sky-600 text-white dark:bg-[#00D2FF] dark:text-[#081024]'
        : 'kx-muted hover:bg-sky-500/10 hover:text-sky-600 dark:hover:text-white'
    }">${label}</button>
  `;

  let bodyHtml = '';

  if (activeTab === 'overview') {
    bodyHtml = `
      <!-- 5-Metric Dashboard KPI Strip -->
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div class="hud-frame col-span-2 rounded-xl p-5 lg:col-span-1">
          <p class="text-xs kx-subtle">Wallet Balance</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">৳${Number(wallet?.balance || 0).toLocaleString()}</p>
          <button type="button" data-dash-tab="recharge" class="mt-2.5 text-xs font-semibold text-orange-600 hover:underline dark:text-[#FF5500]">+ Recharge →</button>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Active Tools</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums kx-text">${activeToolsOrders.length}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">Ready to launch</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Active / Processing</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-[#00D2FF]">${activeOrders.length}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">In progress</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Pending Orders</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-orange-600 dark:text-[#FF5500]">${pendingOrders.length}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">Awaiting confirmation</p>
        </div>
        <div class="kx-card rounded-xl p-5">
          <p class="text-xs kx-subtle">Completed Orders</p>
          <p class="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">${completedOrders.length}</p>
          <p class="mt-2.5 text-[11px] kx-subtle">Delivered</p>
        </div>
      </div>

      <!-- Active Tools Section -->
      <div class="kx-card mt-8 rounded-2xl p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
          <div>
            <h2 class="font-display text-lg font-bold kx-text">Active Tools &amp; Subscriptions</h2>
            <p class="text-xs kx-muted">In-house tools you activated appear here ready to launch.</p>
          </div>
          <a href="#/tools" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">Browse More Tools →</a>
        </div>
        ${
          activeToolsOrders.length
            ? `<div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                ${activeToolsOrders
                  .map((o) => {
                    const matched = catalog.find((c) => c.id === o.serviceId);
                    const url = matched?.actionUrl || '';
                    const launchBtn =
                      url === 'builtin:cv' || url === 'builtin:qr'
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
            : `<p class="mt-4 text-sm kx-muted">No active tools yet. Visit the <a href="#/tools" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Tools page</a> to activate your first tool.</p>`
        }
      </div>

      <!-- Quick Catalog Shortcuts -->
      <div class="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <a href="#/services" class="kx-card rounded-xl p-5 transition-colors hover:border-sky-500">
          <p class="text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Services</p>
          <p class="mt-1 font-display text-base font-bold kx-text">Order Agency Services</p>
          <p class="mt-1 text-xs kx-muted">Digital Marketing, Graphic Design, Video Editing</p>
        </a>
        <a href="#/tools" class="kx-card rounded-xl p-5 transition-colors hover:border-orange-500">
          <p class="text-xs font-semibold text-orange-600 dark:text-[#FF5500]">Tools</p>
          <p class="mt-1 font-display text-base font-bold kx-text">Premium &amp; In-House Tools</p>
          <p class="mt-1 text-xs kx-muted">Activate tools with Wallet or bKash/Nagad</p>
        </a>
        <a href="#/products" class="kx-card rounded-xl p-5 transition-colors hover:border-sky-500">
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
            <h2 class="font-display text-xl font-bold kx-text">My Orders (${orders.length})</h2>
            <p class="text-xs kx-muted">Track Active (${activeOrders.length}), Pending (${pendingOrders.length}), and Completed (${completedOrders.length}) orders live.</p>
          </div>
          <a href="#/products" class="text-xs font-semibold text-sky-600 hover:underline dark:text-[#00D2FF]">+ Place New Order</a>
        </div>
        ${
          orders.length
            ? `<div class="mt-4 space-y-3">
                ${orders
                  .map(
                    (o) => `
                  <div class="kx-card-alt flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
                    <div>
                      <p class="text-xs font-medium kx-subtle">
                        ${esc(o.itemType.toUpperCase())} · Order #${esc(o.id.slice(0, 12))}
                        ${o.paymentMethod ? ` · ${esc(o.paymentMethod)}` : ''}
                        ${o.transactionId && o.paymentMethod !== 'KLORIX Wallet' ? ` (Trx: <span class="font-mono">${esc(o.transactionId)}</span>)` : ''}
                      </p>
                      <h3 class="mt-0.5 font-display text-base font-bold kx-text">${esc(o.serviceTitle)}</h3>
                      <p class="mt-1 text-xs kx-muted">${esc(o.requirements || 'Standard delivery')}</p>
                      ${
                        o.assignedMemberName
                          ? `<p class="mt-1.5 text-xs font-semibold text-sky-600 dark:text-[#00D2FF]">Assigned Specialist: ${esc(o.assignedMemberName)}</p>`
                          : ''
                      }
                    </div>
                    <div class="text-left sm:text-right">
                      <p class="font-mono text-base font-bold tabular-nums kx-text">৳${Number(o.amountPaid || 0).toLocaleString()}</p>
                      <p class="mt-0.5 font-mono text-xs font-bold uppercase ${statusTone(o.status)}">${esc(o.status)}</p>
                    </div>
                  </div>
                `,
                  )
                  .join('')}
              </div>`
            : `<p class="mt-6 text-sm kx-muted">You haven't placed any orders yet. Explore <a href="#/services" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Services</a>, <a href="#/tools" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Tools</a>, or <a href="#/products" class="font-semibold text-sky-600 underline dark:text-[#00D2FF]">Digital Products</a>.</p>`
        }
      </div>
    `;
  } else if (activeTab === 'inbox') {
    bodyHtml = `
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
    bodyHtml = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form id="dash-recharge-form" class="hud-frame rounded-2xl p-6 lg:col-span-6">
          <h2 class="font-display text-xl font-bold kx-text">Recharge KLORIX Wallet</h2>
          <p class="mt-1 text-xs kx-muted">Send money to <span class="font-mono font-bold text-orange-600 dark:text-[#FF5500]">+880 1838 403958</span> (bKash / Nagad / Rocket) and submit your TrxID. Admin verifies and credits your balance.</p>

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
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Name</span><span class="font-semibold kx-text">${esc(user.displayName || firstName)}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Email</span><span class="font-mono kx-text">${esc(user.email)}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Account Role</span><span class="font-semibold text-sky-600 dark:text-[#00D2FF]">${isAdmin ? 'Administrator' : isMember ? 'Official KLORIX Member' : 'Client Account'}</span></div>
              <div class="flex justify-between border-b kx-border pb-3"><span class="kx-muted">Assigned KLORIX Post</span><span class="font-semibold text-orange-600 dark:text-[#FF5500]">${isMember ? esc(ownMember.roleTitle) : 'Not assigned (Standard Client)'}</span></div>
            </div>

            <div class="mt-6 flex flex-wrap gap-3">
              <a href="#/settings" class="kx-card-alt rounded-lg px-4 py-2.5 text-xs font-semibold kx-text hover:border-sky-500">Update Photo &amp; Full Settings →</a>
              ${
                isMember || isAdmin
                  ? `<a href="#/studio" class="chamfer-btn bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Customize My Portfolio</a>`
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
            <p class="text-xs font-semibold tracking-[0.2em] text-sky-600 dark:text-[#00D2FF]">CLIENT WORKSPACE</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text sm:text-4xl">Welcome, ${esc(firstName)}</h1>
            <p class="mt-1 text-xs kx-muted">${esc(user.email)}${isMember ? ` · ${esc(ownMember.roleTitle)}` : ''}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            ${canWorkDesk ? `<a href="#/studio" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">Portfolio Studio</a>` : ''}
            ${isAdmin ? `<a href="#/admin" class="chamfer-btn bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">Admin Control Panel</a>` : ''}
          </div>
        </div>

        <div id="dash-toast" class="mt-4 hidden rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200"></div>

        <!-- Dashboard Tabs -->
        <div class="kx-card mt-6 inline-flex flex-wrap gap-1 rounded-xl p-1">
          ${tabBtn('overview', 'Overview & Active Tools')}
          ${tabBtn('orders', `My Orders (${orders.length})`)}
          ${tabBtn('inbox', `Inbox (${(inquiries || []).length})`)}
          ${tabBtn('recharge', 'Wallet & Recharge')}
          ${canWorkDesk ? tabBtn('workdesk', `Member Work Desk (${(teamOrders || []).length})`) : ''}
          ${tabBtn('settings', 'Settings')}
        </div>

        <div class="mt-8">${bodyHtml}</div>
      </div>
    </section>
  `;
}

// ==================== 2. MEMBER PORTFOLIO STUDIO (With Direct Portrait Upload!) ====================
export function renderStudioView(state) {
  const { user, isAdmin, ownMember } = state;
  if (!user || (!ownMember && !isAdmin)) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold kx-text">Members-Only Portfolio Studio</h1>
            <p class="mt-2 text-sm kx-muted">Once an Admin adds your account as an official KLORIX Member, you can customize and publish your personal portfolio page here.</p>
            <a href="#/dashboard" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Back to Dashboard</a>
          </div>
        </div>
      </section>
    `;
  }

  const m = ownMember || {
    displayName: user.displayName || 'KLORIX Member',
    portfolioSlug: (user.displayName || 'member').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    roleTitle: 'KLORIX Specialist',
    department: 'Digital Marketing',
    bio: '',
    avatarUrl: '',
    publicEmail: user.email || '',
    publicPhone: '',
    location: 'Bangladesh',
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
  };

  const statsText = (m.portfolioStats || []).map((s) => `${s.value} | ${s.label}`).join('\n');
  const projectsText = (m.portfolioProjects || []).map((p) => `${p.category || 'Project'} | ${p.title} | ${p.description} | ${p.link || ''}`).join('\n');
  const timelineText = (m.portfolioTimeline || []).map((t) => `${t.year} | ${t.title} | ${t.org} | ${t.description || ''}`).join('\n');
  const certsText = (m.portfolioCerts || []).map((c) => `${c.year} | ${c.title} | ${c.issuer}`).join('\n');

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b kx-border pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-orange-600 dark:text-[#FF5500]">MEMBER PORTFOLIO STUDIO</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold kx-text">Customize Your Live Portfolio</h1>
            <p class="mt-1 text-xs kx-muted">Your official KLORIX Post: <strong class="text-sky-600 dark:text-[#00D2FF]">${esc(m.roleTitle)}</strong> · Live URL: <span class="font-mono kx-text">klorixtech.sites.bd/#/portfolio/${esc(m.portfolioSlug)}</span></p>
          </div>
          <div class="flex gap-2.5">
            ${ownMember ? `<a href="#/portfolio/${esc(m.portfolioSlug)}" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 dark:text-[#00D2FF]">Preview Live Portfolio →</a>` : ''}
            <a href="#/dashboard" class="kx-card-alt rounded-lg px-4 py-2 text-xs font-semibold kx-text">Back</a>
          </div>
        </div>

        <form id="portfolio-studio-form" class="mt-8 space-y-6">
          <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-3">
            <div>
              <label class="block text-xs font-medium kx-muted">Display Name</label>
              <input id="st-name" type="text" required value="${esc(m.displayName)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Portfolio Slug (URL Name)</label>
              <input id="st-slug" type="text" required value="${esc(m.portfolioSlug)}" placeholder="tahasin-ahammed" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 font-mono text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Official KLORIX Post ${isAdmin ? '(Editable)' : '(Set by Admin)'}</label>
              <input id="st-role" type="text" ${isAdmin ? '' : 'readonly'} value="${esc(m.roleTitle)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm opacity-90" />
            </div>
            <div class="md:col-span-2">
              <label class="block text-xs font-medium kx-muted">Transparent PNG Portrait (Upload File OR Paste URL)</label>
              <div class="mt-1">
                ${renderImageField({ id: 'st-avatar', value: m.avatarUrl || '', placeholder: 'https://.../your-cutout.png or click Upload', alpha: true })}
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Department</label>
              <input id="st-dept" type="text" value="${esc(m.department)}" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm" />
            </div>
            <div class="md:col-span-3">
              <label class="block text-xs font-medium kx-muted">About Bio</label>
              <textarea id="st-bio" rows="3" maxlength="800" class="kx-input mt-1 w-full rounded-lg px-3.5 py-2.5 text-sm">${esc(m.bio || '')}</textarea>
            </div>
          </div>

          <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-3">
            <div><label class="block text-xs font-medium kx-muted">Public Email</label><input id="st-email" type="email" value="${esc(m.publicEmail || '')}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div><label class="block text-xs font-medium kx-muted">Phone / WhatsApp</label><input id="st-phone" type="text" value="${esc(m.publicPhone || '')}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div><label class="block text-xs font-medium kx-muted">Location</label><input id="st-loc" type="text" value="${esc(m.location || '')}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div><label class="block text-xs font-medium kx-muted">Birth Date</label><input id="st-birth" type="text" value="${esc(m.birthDate || '')}" placeholder="03 Dec 2005" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div><label class="block text-xs font-medium kx-muted">Blood Group</label><input id="st-blood" type="text" value="${esc(m.bloodGroup || '')}" placeholder="B+" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div><label class="block text-xs font-medium kx-muted">Languages (comma separated)</label><input id="st-langs" type="text" value="${esc((m.languages || []).join(', '))}" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
            <div class="md:col-span-3"><label class="block text-xs font-medium kx-muted">Skills (comma separated — powers Marquee &amp; Progress Bars)</label><input id="st-skills" type="text" value="${esc((m.skills || []).join(', '))}" placeholder="Python, Machine Learning, Graphic Design, Video Editing" class="kx-input mt-1 w-full rounded-lg px-3 py-2 text-sm" /></div>
          </div>

          <div class="kx-card grid grid-cols-1 gap-4 rounded-2xl p-6 md:grid-cols-2">
            <div>
              <label class="block text-xs font-medium kx-muted">Stats Counter (one per line: Value | Label — First 2 float on Hero Portrait!)</label>
              <textarea id="st-stats" rows="4" placeholder="15+ | Projects Done&#10;95% | Client Satisfaction" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(statsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Certifications (one per line: Year | Title | Issuer)</label>
              <textarea id="st-certs" rows="4" placeholder="2026 | ML Internship | IT Bangladesh Institute" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(certsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Projects (one per line: Category | Title | Description | Link)</label>
              <textarea id="st-projects" rows="5" placeholder="AI & ML | Enrollment Predictor | Python regression model | https://github.com/..." class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(projectsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs font-medium kx-muted">Career Timeline (one per line: Year | Role | Org | Description)</label>
              <textarea id="st-timeline" rows="5" placeholder="2024 – Present | Founder | KLORIX TECH | Leading digital innovation" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs">${esc(timelineText)}</textarea>
            </div>
          </div>

          <div class="kx-card grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-4">
            <input id="st-github" type="url" value="${esc(m.githubUrl || '')}" placeholder="GitHub URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-linkedin" type="url" value="${esc(m.linkedinUrl || '')}" placeholder="LinkedIn URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-facebook" type="url" value="${esc(m.facebookUrl || '')}" placeholder="Facebook URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-instagram" type="url" value="${esc(m.instagramUrl || '')}" placeholder="Instagram URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-behance" type="url" value="${esc(m.behanceUrl || '')}" placeholder="Behance URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-fiverr" type="url" value="${esc(m.fiverrUrl || '')}" placeholder="Fiverr URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-upwork" type="url" value="${esc(m.upworkUrl || '')}" placeholder="Upwork URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
            <input id="st-website" type="url" value="${esc(m.portfolioUrl || '')}" placeholder="Website / Blog URL" class="kx-input rounded-lg px-3 py-2 text-xs" />
          </div>

          <div id="studio-feedback" class="hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
          <button type="submit" class="chamfer-btn bg-orange-600 px-8 py-3.5 text-sm font-bold text-white hover:bg-orange-500">
            Save &amp; Publish My Portfolio
          </button>
        </form>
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
            <a href="#/home" class="chamfer-btn mt-6 inline-block bg-sky-600 px-6 py-3 text-xs font-bold text-white dark:bg-[#00D2FF] dark:text-[#081024]">Return Home</a>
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
  };
  const tab = adminTab || 'users';
  const adminUids = new Set(data.admins.map((a) => a.uid));
  const memberByUid = new Map(data.members.map((m) => [m.uid, m]));
  const walletByUid = new Map(data.wallets.map((w) => [w.uid, w]));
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

        <div class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-xl font-bold kx-text">Registered Accounts (${data.users.length}) · Members (${data.members.length})</h2>
          <p class="mt-1 text-xs kx-muted">Grant Admin access, or promote any user to KLORIX Member with their official Post, Hero Serial (#1–#5), and uploaded cutout PNG portrait.</p>
          <div class="mt-5 space-y-4">
            ${
              data.users.length
                ? data.users
                    .map((u) => {
                      const isPrim = String(u.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
                      const isDelAdmin = adminUids.has(u.uid);
                      const mem = memberByUid.get(u.uid);
                      const wal = walletByUid.get(u.uid);
                      const fieldId = `uav_${u.uid.slice(0, 10)}`;
                      return `
                      <div class="kx-card-alt rounded-xl p-4">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p class="font-display text-base font-bold kx-text">
                              ${esc(u.displayName)}
                              ${isPrim ? '<span class="ml-2 font-mono text-[11px] text-orange-600 dark:text-[#FF5500]">PRIMARY ADMIN</span>' : isDelAdmin ? '<span class="ml-2 font-mono text-[11px] text-sky-600 dark:text-[#00D2FF]">ADMIN</span>' : ''}
                              ${mem ? `<span class="ml-2 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">MEMBER #${mem.sortOrder}</span>` : ''}
                            </p>
                            <p class="text-xs kx-muted">${esc(u.email)} · Wallet: <span class="font-mono font-semibold kx-text">৳${Number(wal?.balance || 0).toLocaleString()}</span></p>
                          </div>
                          <div class="flex flex-wrap gap-2">
                            ${
                              !isPrim
                                ? isDelAdmin
                                  ? `<button type="button" data-admin-revoke="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Revoke Admin</button>`
                                  : `<button type="button" data-admin-grant="${esc(u.uid)}" class="rounded-lg border border-sky-500/40 px-3 py-1.5 text-xs font-semibold text-sky-600 hover:bg-sky-500/15 dark:text-[#00D2FF]">Make Admin</button>`
                                : ''
                            }
                            ${
                              mem
                                ? `<button type="button" data-admin-remove-member="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Remove Member</button>`
                                : ''
                            }
                          </div>
                        </div>

                        <form class="admin-member-form mt-4 grid grid-cols-1 gap-2.5 border-t kx-border pt-3 sm:grid-cols-12" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}">
                          <input name="roleTitle" type="text" required value="${esc(mem?.roleTitle || 'KLORIX Specialist')}" placeholder="Official KLORIX Post" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
                          <input name="department" type="text" value="${esc(mem?.department || 'Digital Marketing')}" placeholder="Department" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-2" />
                          <div class="sm:col-span-4">
                            ${renderImageField({ id: fieldId, name: 'avatarUrl', value: mem?.avatarUrl || u.photoUrl || '', placeholder: 'Portrait URL or Upload PNG', alpha: true, compact: true })}
                          </div>
                          <input name="sortOrder" type="number" min="1" max="999" value="${esc(mem?.sortOrder ?? 10)}" title="Hero Order (#1 Center-Front)" class="kx-input rounded-lg px-3 py-2 font-mono text-xs sm:col-span-1" />
                          <button type="submit" class="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024] sm:col-span-2">
                            ${mem ? 'Update Post' : 'Make Member'}
                          </button>
                        </form>
                      </div>
                    `;
                    })
                    .join('')
                : '<p class="text-sm kx-muted">No users registered yet.</p>'
            }
          </div>
        </div>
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
                            <button type="button" data-approve-tx="${esc(t.id)}" class="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500">${isDirect ? 'Verify Payment' : 'Approve & Credit'}</button>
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

        <!-- Service, Tool & Product Orders -->
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">All Client Orders (${data.orders.length})</h3>
          <div class="mt-4 space-y-3">
            ${
              data.orders.length
                ? data.orders
                    .map(
                      (o) => `
                  <div class="kx-card-alt flex flex-wrap items-center justify-between gap-4 rounded-xl p-4 text-xs">
                    <div>
                      <p class="font-bold kx-text">${esc(o.serviceTitle)} <span class="text-sky-600 dark:text-[#00D2FF]">(${esc(o.itemType)})</span></p>
                      <p class="kx-muted">${esc(o.userName)} (${esc(o.userEmail)}) · Paid: <span class="font-mono font-semibold kx-text">৳${Number(o.amountPaid || 0).toLocaleString()}</span> · ${esc(o.paymentMethod || 'Wallet')}${o.transactionId ? ` (Trx: ${esc(o.transactionId)})` : ''}</p>
                      <p class="mt-0.5 kx-subtle">${esc(o.requirements)}</p>
                      ${o.assignedMemberName ? `<p class="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">Assigned Specialist: ${esc(o.assignedMemberName)}</p>` : ''}
                    </div>
                    <select data-order-status="${esc(o.id)}" class="kx-input rounded-lg px-3 py-2 text-xs font-semibold">
                      ${['pending', 'processing', 'delivered', 'cancelled']
                        .map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.toUpperCase()}</option>`)
                        .join('')}
                    </select>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs kx-muted">No client orders yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'catalog') {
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

        <!-- Add Service / Tool / Digital Product (With Image Upload!) -->
        <form id="admin-catalog-form" class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Add New Service, Tool, or Digital Product</h2>
          <p class="mt-1 text-xs kx-muted">Upload a product/service thumbnail image or paste an image URL. Set Tool Category to "External Premium" (separate domain) or "In-House Tool" (Wallet/bKash).</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <select id="cat-type" class="kx-input rounded-lg px-3 py-2.5 text-xs">
              <option value="digital-product">Digital Product (Canva / AI Pro / Software)</option>
              <option value="service">Agency Service</option>
              <option value="tool">Tool (External or In-House)</option>
            </select>
            <input id="cat-title" type="text" required placeholder="Title (e.g. Canva Pro Team Access)" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cat-category" type="text" required placeholder="Category (Canva / AI Pro / Software / External Premium / In-House Tool)" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cat-price" type="number" min="0" value="0" placeholder="Price ৳ (0 for external)" class="kx-input rounded-lg px-3 py-2.5 font-mono text-xs" />
            <input id="cat-unit" type="text" placeholder="Duration / Unit (e.g. 1 Month, 30 Days, per project)" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <input id="cat-url" type="text" placeholder="Tool Launch URL (https://... or builtin:cv / builtin:qr)" class="kx-input rounded-lg px-3 py-2.5 text-xs" />
            <div class="md:col-span-3">
              <label class="mb-1 block text-[11px] kx-subtle">Product / Service Thumbnail Image (Upload File OR Paste URL)</label>
              ${renderImageField({ id: 'cat-img', value: '', placeholder: 'https://.../product-cover.jpg or click Upload', alpha: false })}
            </div>
            <input id="cat-deliv" type="text" placeholder="Deliverables / Features (comma separated, max 6)" class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-3" />
            <textarea id="cat-desc" rows="2" required placeholder="Description..." class="kx-input rounded-lg px-3 py-2.5 text-xs md:col-span-3"></textarea>
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Publish Item</button>
        </form>

        <!-- Existing Firestore Catalog Items -->
        <div class="kx-card rounded-2xl p-6">
          <h3 class="font-display text-lg font-bold kx-text">Published Firestore Items (${data.services.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${
              data.services.length
                ? data.services
                    .map(
                      (s) => `
                  <div class="kx-card-alt flex flex-wrap items-center justify-between gap-3 rounded-xl p-3.5 text-xs">
                    <div class="flex items-center gap-3">
                      ${
                        s.imageUrl
                          ? `<img src="${esc(s.imageUrl)}" alt="${esc(s.title)}" class="h-10 w-10 rounded-lg object-cover border kx-border" />`
                          : ''
                      }
                      <div>
                        <span class="font-mono font-semibold uppercase text-sky-600 dark:text-[#00D2FF]">${esc(s.itemType)}</span> · <span class="kx-subtle">${esc(s.category)}</span>
                        <p class="mt-0.5 font-bold kx-text">${esc(s.title)} — ৳${Number(s.price || 0).toLocaleString()} / ${esc(s.billingUnit || 'unit')}</p>
                      </div>
                    </div>
                    <button type="button" data-del-catalog="${esc(s.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 font-semibold text-rose-600 hover:bg-rose-500/15 dark:text-rose-300">Delete</button>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs kx-muted">Default starter catalog is active until you publish custom Firestore items above.</p>'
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
  } else if (tab === 'settings') {
    const dbHeroSlides = (data.slides || []).filter((s) => s.id !== 'slide_tools_banner').sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    const displaySlides = dbHeroSlides.length > 0 ? dbHeroSlides : state.heroSlides || [heroSlide];
    const sortedMembers = [...(data.members || [])].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    const slotLabels = ['#1 Center Front', '#2 Left Mid', '#3 Right Mid', '#4 Far Left', '#5 Far Right'];

    panelHtml = `
      <div class="space-y-8">
        <!-- 1. MULTI-SLIDE HERO CAROUSEL MANAGER (Upload OR URL!) -->
        <div class="kx-card rounded-2xl p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b kx-border pb-4">
            <div>
              <h2 class="font-display text-xl font-bold kx-text">Hero Slides Manager (${displaySlides.length} Slides)</h2>
              <p class="mt-1 text-xs kx-muted">Upload slide images directly from your device OR paste image links. Edit headlines, order, and layout anytime.</p>
            </div>
            ${
              dbHeroSlides.length === 0
                ? `<button type="button" id="btn-seed-hero-slides" class="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-[#00D2FF]">Save Default 3 Slides to Firestore</button>`
                : ''
            }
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
                        <input name="ctaHref" type="text" required value="${esc(s.ctaHref || '#/tools')}" placeholder="#/tools" class="kx-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs" />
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
              <input id="ns-href" type="text" required value="#/services" placeholder="#/services" class="kx-input rounded-lg px-3 py-2 font-mono text-xs" />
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

        <!-- 2. HERO SQUAD MEMBER IMAGES & SERIAL ORDER MANAGER (Upload OR URL!) -->
        <div class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-xl font-bold kx-text">Hero Section Member Images &amp; Serial Order</h2>
          <p class="mt-1 text-xs kx-muted">Upload transparent PNG member portraits directly or paste links. Set serial order (#1 Center-Front → #2 Left → #3 Right → #4 Far Left → #5 Far Right).</p>

          <div class="mt-5 space-y-3">
            ${
              sortedMembers.length
                ? sortedMembers
                    .map((m, idx) => {
                      const posHint = slotLabels[idx] || `Roster #${idx + 1}`;
                      const inpId = `hm_av_${m.uid.slice(0, 10)}`;
                      return `
                      <form class="admin-hero-member-form kx-card-alt flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center" data-member-id="${esc(m.uid)}">
                        <div class="flex shrink-0 items-center gap-3 lg:w-64">
                          <div class="kx-card flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-xl">
                            ${
                              m.avatarUrl
                                ? `<img src="${esc(m.avatarUrl)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-contain object-bottom" />`
                                : `<span class="mb-3 font-mono text-xs font-bold text-sky-600 dark:text-[#00D2FF]">#${esc(m.sortOrder)}</span>`
                            }
                          </div>
                          <div class="min-w-0">
                            <p class="truncate font-display text-sm font-bold kx-text">${esc(m.displayName)}</p>
                            <p class="truncate text-[11px] font-medium text-sky-600 dark:text-[#00D2FF]">${esc(m.roleTitle)}</p>
                            <p class="font-mono text-[10px] kx-subtle">${m.featured !== false ? posHint : 'Hidden from Hero'}</p>
                          </div>
                        </div>

                        <div class="grid flex-1 grid-cols-1 items-center gap-2.5 sm:grid-cols-12">
                          <div class="sm:col-span-6">
                            ${renderImageField({ id: inpId, name: 'avatarUrl', value: m.avatarUrl || '', placeholder: 'Cutout PNG URL or Upload', alpha: true, compact: true })}
                          </div>
                          <div class="flex items-center gap-1.5 sm:col-span-2">
                            <span class="text-[11px] kx-subtle">Serial</span>
                            <input name="sortOrder" type="number" min="1" max="999" value="${esc(m.sortOrder ?? idx + 1)}" class="kx-input w-full rounded-lg px-2.5 py-2 font-mono text-xs" />
                          </div>
                          <label class="flex cursor-pointer items-center gap-1.5 text-xs kx-text sm:col-span-2">
                            <input name="featured" type="checkbox" ${m.featured !== false ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
                            <span>In Hero</span>
                          </label>
                          <div class="flex items-center justify-end gap-1.5 sm:col-span-2">
                            <button type="submit" class="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500 dark:bg-[#00D2FF] dark:text-[#081024]">Save</button>
                            <button type="button" data-admin-remove-member="${esc(m.uid)}" class="rounded-lg border border-rose-500/40 px-2.5 py-2 text-xs text-rose-600 dark:text-rose-300" title="Remove">✕</button>
                          </div>
                        </div>
                      </form>
                    `;
                    })
                    .join('')
                : '<p class="text-xs kx-muted">No members in Hero lineup yet. Add a member portrait below or promote a registered user from Users &amp; Members.</p>'
            }
          </div>

          <!-- Quick Add Member Portrait Directly -->
          <form id="admin-hero-member-add-form" class="kx-card-alt mt-5 rounded-xl border-sky-500/35 p-4">
            <h3 class="font-display text-sm font-bold kx-text">+ Add Member Portrait Directly to Hero Lineup</h3>
            <div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input id="hm-name" type="text" required placeholder="Member Name" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
              <input id="hm-role" type="text" required placeholder="Official Post (e.g. Python & AI Engineer)" class="kx-input rounded-lg px-3 py-2 text-xs sm:col-span-3" />
              <div class="sm:col-span-4">
                ${renderImageField({ id: 'hm-avatar', value: '', placeholder: 'Cutout PNG URL or Upload', alpha: true, compact: true })}
              </div>
              <input id="hm-order" type="number" min="1" max="999" value="${sortedMembers.length + 1}" title="Serial Order" class="kx-input rounded-lg px-2.5 py-2 font-mono text-xs sm:col-span-1" />
              <button type="submit" class="rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-500 sm:col-span-1">Add</button>
            </div>
          </form>
        </div>

        <!-- 3. SITE LOGO UPLOAD & BRANDING SETTINGS -->
        <form id="admin-site-form" class="kx-card rounded-2xl p-6">
          <h2 class="font-display text-lg font-bold kx-text">Site Logo, Branding &amp; Auto-Slide Settings</h2>
          <p class="mt-1 text-xs kx-muted">Upload your complete brand logo PNG (transparent) directly or paste a logo link. Header &amp; footer show ONLY your uploaded logo.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Domain</label>
              <input id="sc-domain" type="text" value="${esc(siteConfig.domain)}" placeholder="klorixtech.sites.bd" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Contact Email</label>
              <input id="sc-email" type="email" value="${esc(siteConfig.contactEmail)}" placeholder="klorixtech@gmail.com" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Full Website Logo (Upload PNG OR Paste URL)</label>
              ${renderImageField({ id: 'sc-logo', value: siteConfig.logoUrl, placeholder: './assets/... or click Upload', alpha: true })}
            </div>
            <div>
              <label class="mb-1 block text-[11px] kx-subtle">Location</label>
              <input id="sc-loc" type="text" value="${esc(siteConfig.contactLocation)}" placeholder="Location" class="kx-input w-full rounded-lg px-3 py-2.5 text-xs" />
            </div>
          </div>
          <label class="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs kx-text">
            <input id="sc-autoplay" type="checkbox" ${siteConfig.heroAutoPlay !== false ? 'checked' : ''} class="h-4 w-4 accent-sky-600" />
            <span>Enable automatic Hero slide rotation (every 6 seconds)</span>
          </label>
          <div>
            <button type="submit" class="mt-4 rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-500">Save Site Settings</button>
          </div>
        </form>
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

        <div id="admin-toast" class="mt-4 hidden rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-200"></div>

        <div class="kx-card mt-6 inline-flex flex-wrap gap-1 rounded-xl p-1">
          ${tabBtn('users', `Users & Members (${data.users.length})`)}
          ${tabBtn('wallets', `Payments & Orders (${data.orders.length}${pendingDepositsCount ? ` · ${pendingDepositsCount} New` : ''})`)}
          ${tabBtn('catalog', 'Services, Tools & Products')}
          ${tabBtn('certificates', 'Certificates')}
          ${tabBtn('posts', 'Announcements')}
          ${tabBtn('inquiries', `Inbox (${data.inquiries.length})`)}
          ${tabBtn('settings', 'Hero & Branding')}
        </div>

        <div class="mt-8">${panelHtml}</div>
      </div>
    </section>
  `;
}
