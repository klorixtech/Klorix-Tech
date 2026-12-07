// KLORIX TECH — Client Dashboard (Orders, Wallet, Settings + Delete Account), Portfolio Studio & Full Admin Panel

import { PRIMARY_ADMIN_EMAIL } from './klorix-firebase.js';
import { esc } from './klorix-views-public.js';

function statusTone(st) {
  if (st === 'approved' || st === 'completed' || st === 'delivered' || st === 'resolved') return 'text-emerald-400';
  if (st === 'rejected' || st === 'cancelled') return 'text-rose-400';
  if (st === 'processing' || st === 'reviewed') return 'text-[#00D2FF]';
  return 'text-[#FF5500]';
}

// ==================== 1. CLIENT DASHBOARD ====================
export function renderDashboardView(state) {
  const { user, isAdmin, wallet, orders, transactions, ownMember, catalog, dashTab, deleteConfirmOpen } = state;
  if (!user) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold text-white">Sign In to Access Your Dashboard</h1>
            <p class="mt-2 text-sm text-slate-400">View your wallet balance, active tools, orders, portfolio studio, and account settings.</p>
            <button type="button" data-action="signin" class="chamfer-btn mt-6 bg-[#00D2FF] px-6 py-3 text-sm font-bold text-[#080B11] hover:bg-[#38DDFF]">
              Sign In with Google
            </button>
          </div>
        </div>
      </section>
    `;
  }

  const activeToolsOrders = orders.filter((o) => o.itemType === 'tool' && o.status !== 'cancelled');
  const activeTab = dashTab || 'overview';
  const isMember = Boolean(ownMember && ownMember.status === 'approved');
  const firstName = (user.displayName || user.email?.split('@')[0] || 'Client').split(' ')[0];

  const tabBtn = (id, label) => `
    <button type="button" data-dash-tab="${id}" class="whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
      activeTab === id ? 'bg-[#00D2FF] text-[#080B11]' : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }">${label}</button>
  `;

  let bodyHtml = '';

  if (activeTab === 'overview') {
    bodyHtml = `
      <!-- Wallet Summary Metrics -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="hud-frame rounded-xl p-6">
          <p class="text-xs text-slate-400">Available Wallet Balance</p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-[#00D2FF]">৳${Number(wallet?.balance || 0).toLocaleString()}</p>
          <button type="button" data-dash-tab="recharge" class="mt-3 text-xs font-semibold text-[#FF5500] hover:underline">+ Recharge Wallet →</button>
        </div>
        <div class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-6">
          <p class="text-xs text-slate-400">Total Added Budget</p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-white">৳${Number(wallet?.totalDeposited || 0).toLocaleString()}</p>
          <p class="mt-3 text-xs text-slate-500">Verified deposits &amp; credits</p>
        </div>
        <div class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-6">
          <p class="text-xs text-slate-400">Total Orders &amp; Spent</p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-[#FF5500]">৳${Number(wallet?.totalSpent || 0).toLocaleString()}</p>
          <p class="mt-3 text-xs text-slate-500">${orders.length} total order(s)</p>
        </div>
      </div>

      <!-- Active Tools Section -->
      <div class="mt-8 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 class="font-display text-lg font-bold text-white">Active Tools &amp; Subscriptions</h2>
            <p class="text-xs text-slate-400">Tools you have activated from KLORIX Wallet appear here ready to launch.</p>
          </div>
          <a href="#/tools" class="text-xs font-semibold text-[#00D2FF] hover:text-white">Browse More Tools →</a>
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
                        ? `<button type="button" data-launch-builtin="${esc(url)}" class="chamfer-btn bg-[#00D2FF] px-4 py-1.5 text-xs font-bold text-[#080B11]">Launch Tool</button>`
                        : url && url.startsWith('http')
                          ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="chamfer-btn bg-[#00D2FF] px-4 py-1.5 text-xs font-bold text-[#080B11]">Open Tool ↗</a>`
                          : `<span class="text-xs font-semibold uppercase ${statusTone(o.status)}">${esc(o.status)}</span>`;
                    return `
                      <div class="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#080B11] p-4">
                        <div>
                          <p class="font-display text-sm font-bold text-white">${esc(o.serviceTitle)}</p>
                          <p class="mt-0.5 text-xs text-slate-400">${esc(o.requirements || 'Active Plan')} · <span class="${statusTone(o.status)} uppercase">${esc(o.status)}</span></p>
                        </div>
                        ${launchBtn}
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : `<p class="mt-4 text-sm text-slate-400">No active tools yet. Visit the <a href="#/tools" class="text-[#00D2FF] underline">Tools page</a> to activate your first tool.</p>`
        }
      </div>

      <!-- Quick Catalog Shortcuts -->
      <div class="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        <a href="#/services" class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-5 transition-colors hover:border-[#00D2FF]/50">
          <p class="text-xs font-semibold text-[#00D2FF]">Services</p>
          <p class="mt-1 font-display text-base font-bold text-white">Order Agency Services</p>
          <p class="mt-1 text-xs text-slate-400">Digital Marketing, Graphic Design, Video Editing</p>
        </a>
        <a href="#/tools" class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-5 transition-colors hover:border-[#FF5500]/50">
          <p class="text-xs font-semibold text-[#FF5500]">Tools</p>
          <p class="mt-1 font-display text-base font-bold text-white">Premium &amp; In-House Tools</p>
          <p class="mt-1 text-xs text-slate-400">Activate tools for days or months with wallet</p>
        </a>
        <a href="#/products" class="rounded-xl border border-white/[0.08] bg-[#0D131F] p-5 transition-colors hover:border-[#00D2FF]/50">
          <p class="text-xs font-semibold text-[#00D2FF]">Digital Products</p>
          <p class="mt-1 font-display text-base font-bold text-white">Canva, AI Pro &amp; Software</p>
          <p class="mt-1 text-xs text-slate-400">Instant digital subscriptions tracked in Orders</p>
        </a>
      </div>
    `;
  } else if (activeTab === 'orders') {
    bodyHtml = `
      <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 class="font-display text-xl font-bold text-white">My Orders (${orders.length})</h2>
            <p class="text-xs text-slate-400">Every Service, Tool, and Digital Product you order is tracked here.</p>
          </div>
          <a href="#/services" class="text-xs font-semibold text-[#00D2FF] hover:text-white">+ Place New Order</a>
        </div>
        ${
          orders.length
            ? `<div class="mt-4 space-y-3">
                ${orders
                  .map(
                    (o) => `
                  <div class="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#080B11] p-4 sm:flex-row sm:items-center">
                    <div>
                      <p class="text-xs font-medium text-slate-400">${esc(o.itemType.toUpperCase())} · Order #${esc(o.id.slice(0, 12))}</p>
                      <h3 class="mt-0.5 font-display text-base font-bold text-white">${esc(o.serviceTitle)}</h3>
                      <p class="mt-1 text-xs text-slate-400">${esc(o.requirements || 'Standard delivery')}</p>
                    </div>
                    <div class="text-left sm:text-right">
                      <p class="font-mono text-base font-bold tabular-nums text-white">৳${Number(o.amountPaid || 0).toLocaleString()}</p>
                      <p class="mt-0.5 font-mono text-xs font-semibold uppercase ${statusTone(o.status)}">${esc(o.status)}</p>
                    </div>
                  </div>
                `,
                  )
                  .join('')}
              </div>`
            : `<p class="mt-6 text-sm text-slate-400">You haven't placed any orders yet. Explore <a href="#/services" class="text-[#00D2FF] underline">Services</a>, <a href="#/tools" class="text-[#00D2FF] underline">Tools</a>, or <a href="#/products" class="text-[#00D2FF] underline">Digital Products</a>.</p>`
        }
      </div>
    `;
  } else if (activeTab === 'recharge') {
    bodyHtml = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form id="dash-recharge-form" class="hud-frame rounded-2xl p-6 lg:col-span-6">
          <h2 class="font-display text-xl font-bold text-white">Recharge KLORIX Wallet</h2>
          <p class="mt-1 text-xs text-slate-400">Send money to <span class="font-mono text-white">+880 1838 403958</span> (bKash / Nagad / Rocket) and submit your TrxID. Admin verifies and credits your balance.</p>

          <div class="mt-5 space-y-4">
            <div>
              <label class="block text-xs text-slate-300">Payment Method</label>
              <select id="d-rc-method" class="mt-1 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white focus:border-[#00D2FF] focus:outline-none">
                <option value="bKash Personal">bKash Personal</option>
                <option value="Nagad Personal">Nagad Personal</option>
                <option value="Rocket Personal">Rocket Personal</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label class="block text-xs text-slate-300">Amount (৳ BDT)</label>
              <input id="d-rc-amount" type="number" min="10" max="1000000" required value="500" class="mt-1 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 font-mono text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs text-slate-300">Transaction ID (TrxID)</label>
              <input id="d-rc-trx" type="text" required maxlength="100" placeholder="e.g. BKS9X4K21M" class="mt-1 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 font-mono text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs text-slate-300">Note (Optional)</label>
              <input id="d-rc-note" type="text" maxlength="250" placeholder="e.g. For Canva Pro or Tools" class="mt-1 w-full rounded-xl border border-white/15 bg-[#080B11] px-4 py-3 text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
          </div>
          <div id="d-rc-feedback" class="mt-4 hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
          <button type="submit" class="chamfer-btn mt-5 w-full bg-[#FF5500] py-3 text-sm font-bold text-white hover:bg-orange-500">
            Submit Recharge Request
          </button>
        </form>

        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 lg:col-span-6">
          <h3 class="font-display text-lg font-bold text-white">Wallet Transaction History</h3>
          <div class="mt-4 space-y-2.5 max-h-[420px] overflow-y-auto">
            ${
              transactions.length
                ? transactions
                    .map(
                      (t) => `
                  <div class="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080B11] p-3.5 text-xs">
                    <div>
                      <p class="font-semibold text-white">${esc(t.type.toUpperCase())} · ${esc(t.paymentMethod)}</p>
                      <p class="mt-0.5 text-slate-400">Ref: <span class="font-mono">${esc(t.referenceId || '—')}</span> · ${esc(t.note || '')}</p>
                    </div>
                    <div class="text-right">
                      <p class="font-mono font-bold tabular-nums ${t.type === 'purchase' ? 'text-[#FF5500]' : 'text-emerald-400'}">${t.type === 'purchase' ? '-' : '+'}৳${Number(t.amount || 0).toLocaleString()}</p>
                      <p class="uppercase ${statusTone(t.status)}">${esc(t.status)}</p>
                    </div>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs text-slate-400">No wallet transactions yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'settings') {
    bodyHtml = `
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 lg:col-span-7">
          <h2 class="font-display text-xl font-bold text-white">Account &amp; Membership Profile</h2>
          <div class="mt-5 space-y-3 text-sm">
            <div class="flex justify-between border-b border-white/[0.06] pb-3"><span class="text-slate-400">Name</span><span class="font-semibold text-white">${esc(user.displayName || firstName)}</span></div>
            <div class="flex justify-between border-b border-white/[0.06] pb-3"><span class="text-slate-400">Email</span><span class="font-mono text-white">${esc(user.email)}</span></div>
            <div class="flex justify-between border-b border-white/[0.06] pb-3"><span class="text-slate-400">Account Role</span><span class="font-semibold text-[#00D2FF]">${isAdmin ? 'Administrator' : isMember ? 'Official KLORIX Member' : 'Client Account'}</span></div>
            <div class="flex justify-between border-b border-white/[0.06] pb-3"><span class="text-slate-400">Assigned KLORIX Post</span><span class="font-semibold text-[#FF5500]">${isMember ? esc(ownMember.roleTitle) : 'Not assigned (Standard Client)'}</span></div>
          </div>

          ${
            isMember || isAdmin
              ? `<div class="mt-6 flex flex-wrap gap-3">
                  <a href="#/studio" class="chamfer-btn bg-[#00D2FF] px-5 py-2.5 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF]">Customize My Portfolio</a>
                  ${ownMember ? `<a href="#/portfolio/${esc(ownMember.portfolioSlug)}" class="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#00D2FF]">View Live Portfolio →</a>` : ''}
                </div>`
              : `<p class="mt-5 text-xs text-slate-400">Once the KLORIX Admin promotes your account to Member and assigns your post, your Portfolio Studio will unlock automatically here.</p>`
          }
        </div>

        <!-- Danger Zone: Delete Account -->
        <div class="rounded-2xl border border-rose-500/30 bg-rose-950/15 p-6 lg:col-span-5">
          <h3 class="font-display text-lg font-bold text-rose-300">Danger Zone · Delete Account</h3>
          <p class="mt-2 text-xs leading-relaxed text-slate-300">
            Permanently remove your KLORIX user account, wallet profile, and member portfolio from our platform. This action cannot be undone.
          </p>
          ${
            deleteConfirmOpen
              ? `<div class="mt-5 rounded-xl border border-rose-500/40 bg-[#080B11] p-4">
                  <p class="text-xs font-semibold text-rose-200">Are you sure you want to permanently delete your account?</p>
                  <div class="mt-3 flex gap-2.5">
                    <button type="button" id="btn-confirm-delete-account" class="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500">Yes, Delete Permanently</button>
                    <button type="button" id="btn-cancel-delete-account" class="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white">Cancel</button>
                  </div>
                </div>`
              : `<button type="button" id="btn-open-delete-account" class="mt-5 rounded-lg border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500 hover:text-white">
                  Delete My Account
                </button>`
          }
          <div id="delete-account-feedback" class="mt-3 hidden text-xs text-rose-300"></div>
        </div>
      </div>
    `;
  }

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 lg:flex-row lg:items-end">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-[#00D2FF]">CLIENT WORKSPACE</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">Welcome, ${esc(firstName)}</h1>
            <p class="mt-1 text-xs text-slate-400">${esc(user.email)}${isMember ? ` · ${esc(ownMember.roleTitle)}` : ''}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            ${isMember || isAdmin ? `<a href="#/studio" class="rounded-lg border border-[#00D2FF]/40 bg-[#00D2FF]/10 px-4 py-2 text-xs font-semibold text-[#00D2FF] hover:bg-[#00D2FF]/20">Portfolio Studio</a>` : ''}
            ${isAdmin ? `<a href="#/admin" class="chamfer-btn bg-[#FF5500] px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">Admin Control Panel</a>` : ''}
          </div>
        </div>

        <!-- Dashboard Tabs -->
        <div class="mt-6 inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#0D131F] p-1">
          ${tabBtn('overview', 'Overview & Active Tools')}
          ${tabBtn('orders', `My Orders (${orders.length})`)}
          ${tabBtn('recharge', 'Wallet & Recharge')}
          ${tabBtn('settings', 'Account Settings')}
        </div>

        <div class="mt-8">${bodyHtml}</div>
      </div>
    </section>
  `;
}

// ==================== 2. MEMBER PORTFOLIO STUDIO (Customize index__2__ab1fc172.html) ====================
export function renderStudioView(state) {
  const { user, isAdmin, ownMember } = state;
  if (!user || (!ownMember && !isAdmin)) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold text-white">Members-Only Portfolio Studio</h1>
            <p class="mt-2 text-sm text-slate-400">Once an Admin adds your account as an official KLORIX Member, you can customize and publish your personal portfolio page here.</p>
            <a href="#/dashboard" class="chamfer-btn mt-6 inline-block bg-[#00D2FF] px-6 py-3 text-xs font-bold text-[#080B11]">Back to Dashboard</a>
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
        <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-[#FF5500]">MEMBER PORTFOLIO STUDIO</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold text-white">Customize Your Live Portfolio</h1>
            <p class="mt-1 text-xs text-slate-400">Your official KLORIX Post: <strong class="text-[#00D2FF]">${esc(m.roleTitle)}</strong> · Live URL: <span class="font-mono text-white">klorixtech.sites.bd/#/portfolio/${esc(m.portfolioSlug)}</span></p>
          </div>
          <div class="flex gap-2.5">
            ${ownMember ? `<a href="#/portfolio/${esc(m.portfolioSlug)}" class="rounded-lg border border-[#00D2FF]/40 bg-[#00D2FF]/10 px-4 py-2 text-xs font-semibold text-[#00D2FF]">Preview Live Portfolio →</a>` : ''}
            <a href="#/dashboard" class="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300">Back</a>
          </div>
        </div>

        <form id="portfolio-studio-form" class="mt-8 space-y-6">
          <div class="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 md:grid-cols-3">
            <div>
              <label class="block text-xs text-slate-300">Display Name</label>
              <input id="st-name" type="text" required value="${esc(m.displayName)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs text-slate-300">Portfolio Slug (URL Name)</label>
              <input id="st-slug" type="text" required value="${esc(m.portfolioSlug)}" placeholder="tahasin-ahammed" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 font-mono text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs text-slate-300">Official KLORIX Post ${isAdmin ? '(Editable)' : '(Set by Admin)'}</label>
              <input id="st-role" type="text" ${isAdmin ? '' : 'readonly'} value="${esc(m.roleTitle)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 text-sm text-white opacity-85 focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div class="md:col-span-2">
              <label class="block text-xs text-slate-300">Transparent PNG Portrait URL (for Hero Squad &amp; Portfolio Fade)</label>
              <input id="st-avatar" type="url" value="${esc(m.avatarUrl || '')}" placeholder="https://.../your-cutout.png" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div>
              <label class="block text-xs text-slate-300">Department</label>
              <input id="st-dept" type="text" value="${esc(m.department)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] focus:outline-none" />
            </div>
            <div class="md:col-span-3">
              <label class="block text-xs text-slate-300">About Bio</label>
              <textarea id="st-bio" rows="3" maxlength="800" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3.5 py-2.5 text-sm text-white focus:border-[#00D2FF] focus:outline-none">${esc(m.bio || '')}</textarea>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 md:grid-cols-3">
            <div><label class="block text-xs text-slate-300">Public Email</label><input id="st-email" type="email" value="${esc(m.publicEmail || '')}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div><label class="block text-xs text-slate-300">Phone / WhatsApp</label><input id="st-phone" type="text" value="${esc(m.publicPhone || '')}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div><label class="block text-xs text-slate-300">Location</label><input id="st-loc" type="text" value="${esc(m.location || '')}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div><label class="block text-xs text-slate-300">Birth Date</label><input id="st-birth" type="text" value="${esc(m.birthDate || '')}" placeholder="03 Dec 2005" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div><label class="block text-xs text-slate-300">Blood Group</label><input id="st-blood" type="text" value="${esc(m.bloodGroup || '')}" placeholder="B+" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div><label class="block text-xs text-slate-300">Languages (comma separated)</label><input id="st-langs" type="text" value="${esc((m.languages || []).join(', '))}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
            <div class="md:col-span-3"><label class="block text-xs text-slate-300">Skills (comma separated — powers Marquee &amp; Progress Bars)</label><input id="st-skills" type="text" value="${esc((m.skills || []).join(', '))}" placeholder="Python, Machine Learning, Graphic Design, Video Editing" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-sm text-white" /></div>
          </div>

          <div class="grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 md:grid-cols-2">
            <div>
              <label class="block text-xs text-slate-300">Stats Counter (one per line: Value | Label)</label>
              <textarea id="st-stats" rows="4" placeholder="15+ | Projects Done&#10;95% | Client Satisfaction" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 font-mono text-xs text-white">${esc(statsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs text-slate-300">Certifications (one per line: Year | Title | Issuer)</label>
              <textarea id="st-certs" rows="4" placeholder="2026 | ML Internship | IT Bangladesh Institute" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 font-mono text-xs text-white">${esc(certsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs text-slate-300">Projects (one per line: Category | Title | Description | Link)</label>
              <textarea id="st-projects" rows="5" placeholder="AI & ML | Enrollment Predictor | Python regression model | https://github.com/..." class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 font-mono text-xs text-white">${esc(projectsText)}</textarea>
            </div>
            <div>
              <label class="block text-xs text-slate-300">Career Timeline (one per line: Year | Role | Org | Description)</label>
              <textarea id="st-timeline" rows="5" placeholder="2024 – Present | Founder | KLORIX TECH | Leading digital innovation" class="mt-1 w-full rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 font-mono text-xs text-white">${esc(timelineText)}</textarea>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6 sm:grid-cols-2 lg:grid-cols-4">
            <input id="st-github" type="url" value="${esc(m.githubUrl || '')}" placeholder="GitHub URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-linkedin" type="url" value="${esc(m.linkedinUrl || '')}" placeholder="LinkedIn URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-facebook" type="url" value="${esc(m.facebookUrl || '')}" placeholder="Facebook URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-instagram" type="url" value="${esc(m.instagramUrl || '')}" placeholder="Instagram URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-behance" type="url" value="${esc(m.behanceUrl || '')}" placeholder="Behance URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-fiverr" type="url" value="${esc(m.fiverrUrl || '')}" placeholder="Fiverr URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-upwork" type="url" value="${esc(m.upworkUrl || '')}" placeholder="Upwork URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
            <input id="st-website" type="url" value="${esc(m.portfolioUrl || '')}" placeholder="Website / Blog URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2 text-xs text-white" />
          </div>

          <div id="studio-feedback" class="hidden rounded-xl border px-4 py-3 text-xs font-medium"></div>
          <button type="submit" class="chamfer-btn bg-[#FF5500] px-8 py-3.5 text-sm font-bold text-white hover:bg-orange-500">
            Save &amp; Publish My Portfolio
          </button>
        </form>
      </div>
    </section>
  `;
}

// ==================== 3. FULL ADMIN CONTROL PANEL ====================
export function renderAdminView(state) {
  const { user, isAdmin, adminData, adminTab, siteConfig, heroSlide, toolsBanner } = state;
  if (!user || !isAdmin) {
    return `
      <section class="pt-32 pb-24">
        <div class="klorix-container max-w-xl text-center">
          <div class="hud-frame rounded-2xl p-10">
            <h1 class="font-display text-2xl font-bold text-white">Admin Access Required</h1>
            <p class="mt-2 text-sm text-slate-400">Sign in with ${PRIMARY_ADMIN_EMAIL} or a delegated admin account to access the KLORIX Control Panel.</p>
            <a href="#/home" class="chamfer-btn mt-6 inline-block bg-[#00D2FF] px-6 py-3 text-xs font-bold text-[#080B11]">Return Home</a>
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
  };
  const tab = adminTab || 'users';
  const adminUids = new Set(data.admins.map((a) => a.uid));
  const memberByUid = new Map(data.members.map((m) => [m.uid, m]));
  const walletByUid = new Map(data.wallets.map((w) => [w.uid, w]));

  const tabBtn = (id, label) => `
    <button type="button" data-admin-tab="${id}" class="whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
      tab === id ? 'bg-[#FF5500] text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }">${label}</button>
  `;

  let panelHtml = '';

  if (tab === 'users') {
    panelHtml = `
      <div class="space-y-6">
        <!-- Active Admins Overview -->
        <div class="rounded-2xl border border-[#00D2FF]/30 bg-[#0D131F] p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-base font-bold text-white">Active Administrators (${data.admins.length + 1})</h2>
              <p class="mt-0.5 text-xs text-slate-400">Primary Admin: <span class="font-mono text-[#FF5500]">${PRIMARY_ADMIN_EMAIL}</span> · Grant or revoke Admin Panel access for any registered user below.</p>
            </div>
          </div>
          ${
            data.admins.length
              ? `<div class="mt-3 flex flex-wrap gap-2">
                  ${data.admins
                    .map(
                      (a) => `
                    <div class="flex items-center gap-2 rounded-lg border border-white/10 bg-[#080B11] px-3 py-1.5 text-xs">
                      <span class="font-semibold text-white">${esc(a.displayName)}</span>
                      <span class="font-mono text-[11px] text-slate-400">${esc(a.email)}</span>
                      <button type="button" data-admin-revoke="${esc(a.uid)}" class="ml-1 font-semibold text-rose-400 hover:text-rose-300">Revoke</button>
                    </div>
                  `,
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-xl font-bold text-white">Registered Accounts (${data.users.length}) · Members (${data.members.length})</h2>
          <p class="mt-1 text-xs text-slate-400">Click <strong>Make Admin</strong> to give any user full Admin Panel access, or promote them to KLORIX Member with their official Post, Hero Serial (#1–#5), and cutout PNG image URL.</p>
          <div class="mt-5 space-y-4">
            ${
              data.users.length
                ? data.users
                    .map((u) => {
                      const isPrim = String(u.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
                      const isDelAdmin = adminUids.has(u.uid);
                      const mem = memberByUid.get(u.uid);
                      const wal = walletByUid.get(u.uid);
                      return `
                      <div class="rounded-xl border border-white/10 bg-[#080B11] p-4">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p class="font-display text-base font-bold text-white">
                              ${esc(u.displayName)}
                              ${isPrim ? '<span class="ml-2 font-mono text-[11px] text-[#FF5500]">PRIMARY ADMIN</span>' : isDelAdmin ? '<span class="ml-2 font-mono text-[11px] text-[#00D2FF]">ADMIN</span>' : ''}
                              ${mem ? `<span class="ml-2 font-mono text-[11px] text-emerald-400">MEMBER #${mem.sortOrder}</span>` : ''}
                            </p>
                          <p class="text-xs text-slate-400">${esc(u.email)} · Wallet: <span class="font-mono text-white">৳${Number(wal?.balance || 0).toLocaleString()}</span></p>
                        </div>
                        <div class="flex flex-wrap gap-2">
                          ${
                            !isPrim
                              ? isDelAdmin
                                ? `<button type="button" data-admin-revoke="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20">Revoke Admin</button>`
                                : `<button type="button" data-admin-grant="${esc(u.uid)}" class="rounded-lg border border-[#00D2FF]/40 px-3 py-1.5 text-xs font-semibold text-[#00D2FF] hover:bg-[#00D2FF]/15">Make Admin</button>`
                              : ''
                          }
                          ${
                            mem
                              ? `<button type="button" data-admin-remove-member="${esc(u.uid)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20">Remove Member</button>`
                              : ''
                          }
                        </div>
                      </div>

                      <!-- Inline Member Promotion / KLORIX Post & Cutout PNG Controls -->
                      <form class="admin-member-form mt-4 grid grid-cols-1 gap-2.5 border-t border-white/[0.06] pt-3 sm:grid-cols-12" data-uid="${esc(u.uid)}" data-name="${esc(u.displayName)}" data-email="${esc(u.email)}">
                        <input name="roleTitle" type="text" required value="${esc(mem?.roleTitle || 'KLORIX Specialist')}" placeholder="Official KLORIX Post (e.g. Graphic Designer)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-3" />
                        <input name="department" type="text" value="${esc(mem?.department || 'Digital Marketing')}" placeholder="Department" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-2" />
                        <input name="avatarUrl" type="url" value="${esc(mem?.avatarUrl || u.photoUrl || '')}" placeholder="Cutout PNG Image URL" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-4" />
                        <input name="sortOrder" type="number" min="1" max="999" value="${esc(mem?.sortOrder ?? 10)}" title="Hero Order (#1 Center-Front)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 font-mono text-xs text-white sm:col-span-1" />
                        <button type="submit" class="rounded-lg bg-[#00D2FF] px-3 py-2 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF] sm:col-span-2">
                          ${mem ? 'Update Post' : 'Make Member'}
                        </button>
                      </form>
                    </div>
                  `;
                  })
                  .join('')
              : '<p class="text-sm text-slate-400">No users registered yet.</p>'
          }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'wallets') {
    const pendingDeposits = data.transactions.filter((t) => t.type === 'deposit' && t.status === 'pending');
    panelHtml = `
      <div class="space-y-6">
        <!-- Pending Recharges -->
        <div class="rounded-2xl border border-[#FF5500]/35 bg-[#0D131F] p-6">
          <h2 class="font-display text-xl font-bold text-white">Pending Recharge Approvals (${pendingDeposits.length})</h2>
          <div class="mt-4 space-y-3">
            ${
              pendingDeposits.length
                ? pendingDeposits
                    .map(
                      (t) => `
                  <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#080B11] p-4">
                    <div>
                      <p class="font-display text-sm font-bold text-white">${esc(t.userName)} <span class="font-mono text-[#00D2FF]">+৳${Number(t.amount).toLocaleString()}</span></p>
                      <p class="text-xs text-slate-400">${esc(t.userEmail)} · ${esc(t.paymentMethod)} · TrxID: <span class="font-mono text-white">${esc(t.referenceId)}</span></p>
                      ${t.note ? `<p class="mt-0.5 text-xs text-slate-500">${esc(t.note)}</p>` : ''}
                    </div>
                    <div class="flex gap-2">
                      <button type="button" data-approve-tx="${esc(t.id)}" class="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400">Approve &amp; Credit</button>
                      <button type="button" data-reject-tx="${esc(t.id)}" class="rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20">Reject</button>
                    </div>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs text-slate-400">No pending recharge requests.</p>'
            }
          </div>
        </div>

        <!-- Direct Manual Credit -->
        <form id="admin-credit-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h3 class="font-display text-lg font-bold text-white">Direct Wallet Credit</h3>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select id="ac-uid" required class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white">
              ${data.users.map((u) => `<option value="${esc(u.uid)}">${esc(u.displayName)} (${esc(u.email)})</option>`).join('')}
            </select>
            <input id="ac-amount" type="number" min="10" required placeholder="Amount ৳" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 font-mono text-xs text-white" />
            <input id="ac-note" type="text" placeholder="Credit Reason" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <button type="submit" class="rounded-lg bg-[#00D2FF] px-4 py-2.5 text-xs font-bold text-[#080B11]">Credit Wallet</button>
          </div>
        </form>

        <!-- Service, Tool & Product Orders -->
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h3 class="font-display text-lg font-bold text-white">All Client Orders (${data.orders.length})</h3>
          <div class="mt-4 space-y-3">
            ${
              data.orders.length
                ? data.orders
                    .map(
                      (o) => `
                  <div class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#080B11] p-4 text-xs">
                    <div>
                      <p class="font-semibold text-white">${esc(o.serviceTitle)} <span class="text-[#00D2FF]">(${esc(o.itemType)})</span></p>
                      <p class="text-slate-400">${esc(o.userName)} (${esc(o.userEmail)}) · Paid: <span class="font-mono text-white">৳${Number(o.amountPaid || 0).toLocaleString()}</span></p>
                      <p class="mt-0.5 text-slate-500">${esc(o.requirements)}</p>
                    </div>
                    <select data-order-status="${esc(o.id)}" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white">
                      ${['pending', 'processing', 'delivered', 'cancelled']
                        .map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st.toUpperCase()}</option>`)
                        .join('')}
                    </select>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs text-slate-400">No client orders yet.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'catalog') {
    panelHtml = `
      <div class="space-y-6">
        <!-- Tools Banner Editor -->
        <form id="admin-tools-banner-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-lg font-bold text-white">Tools Page Banner Settings</h2>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input id="tb-kicker" type="text" value="${esc(toolsBanner.kicker)}" placeholder="Banner Kicker" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="tb-headline" type="text" value="${esc(toolsBanner.headline)}" placeholder="Banner Headline" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="tb-image" type="url" value="${esc(toolsBanner.primaryImageUrl || '')}" placeholder="Optional Banner Background Image URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="tb-cta" type="text" value="${esc(toolsBanner.ctaLabel || 'Recharge Wallet')}" placeholder="Button Label" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <textarea id="tb-desc" rows="2" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white md:col-span-2">${esc(toolsBanner.description)}</textarea>
          </div>
          <button type="submit" class="mt-3 rounded-lg bg-[#00D2FF] px-5 py-2 text-xs font-bold text-[#080B11]">Save Tools Banner</button>
        </form>

        <!-- Add Service / Tool / Digital Product -->
        <form id="admin-catalog-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-lg font-bold text-white">Add New Service, Tool, or Digital Product</h2>
          <p class="mt-1 text-xs text-slate-400">Set Type to Service (Digital Marketing, Graphic Design, Video Editing), Tool (Category "External Premium" with URL, or "In-House Tool" with ৳ price &amp; duration like "30 Days" / "1 Month"), or Digital Product (Canva, AI Pro, Software).</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <select id="cat-type" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white">
              <option value="service">Agency Service</option>
              <option value="tool">Tool (External or In-House)</option>
              <option value="digital-product">Digital Product (Canva / AI Pro / Software)</option>
            </select>
            <input id="cat-title" type="text" required placeholder="Title (e.g. Canva Pro Team Access)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cat-category" type="text" required placeholder="Category (External Premium / In-House Tool / Canva / Video Editing)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cat-price" type="number" min="0" value="0" placeholder="Price ৳ (0 for external)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 font-mono text-xs text-white" />
            <input id="cat-unit" type="text" placeholder="Duration / Unit (e.g. 30 Days, 1 Month, per project)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cat-url" type="text" placeholder="Tool Launch URL (https://... or builtin:cv / builtin:qr)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cat-deliv" type="text" placeholder="Features (comma separated, max 6)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white md:col-span-3" />
            <textarea id="cat-desc" rows="2" required placeholder="Description..." class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white md:col-span-3"></textarea>
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-bold text-white">Publish Item</button>
        </form>

        <!-- Existing Firestore Catalog Items -->
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h3 class="font-display text-lg font-bold text-white">Published Firestore Items (${data.services.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${
              data.services.length
                ? data.services
                    .map(
                      (s) => `
                  <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080B11] p-3.5 text-xs">
                    <div>
                      <span class="font-mono uppercase text-[#00D2FF]">${esc(s.itemType)}</span> · <span class="text-slate-400">${esc(s.category)}</span>
                      <p class="mt-0.5 font-bold text-white">${esc(s.title)} — ৳${Number(s.price || 0).toLocaleString()} / ${esc(s.billingUnit || 'unit')}</p>
                    </div>
                    <button type="button" data-del-catalog="${esc(s.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 font-semibold text-rose-300 hover:bg-rose-500/20">Delete</button>
                  </div>
                `,
                    )
                    .join('')
                : '<p class="text-xs text-slate-400">Default starter catalog is active until you publish custom Firestore items above.</p>'
            }
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'certificates') {
    panelHtml = `
      <div class="space-y-6">
        <form id="admin-cert-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-lg font-bold text-white">Register Student ID &amp; Certificate Record</h2>
          <p class="mt-1 text-xs text-slate-400">Public visitors only see a verification confirmation when they enter the exact Student ID on the Certificates page. Nothing else is listed publicly.</p>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input id="cf-code" type="text" required placeholder="Student ID / Certificate ID (e.g. KLX-2026-09)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 font-mono text-xs text-white" />
            <input id="cf-student" type="text" required placeholder="Student Full Name" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cf-course" type="text" required placeholder="Course / Program Title" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cf-instructor" type="text" value="Tahasin Ahammed" placeholder="Instructor" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cf-date" type="text" value="2026" placeholder="Issue Date" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="cf-grade" type="text" value="A+ Distinction" placeholder="Grade / Achievement" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-[#00D2FF] px-5 py-2.5 text-xs font-bold text-[#080B11]">Save Student ID Record</button>
        </form>
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h3 class="font-display text-lg font-bold text-white">Registered Student IDs &amp; Certificates (${data.certificates.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${data.certificates
              .map(
                (c) => `
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080B11] p-3.5 text-xs">
                <div><span class="font-mono font-bold text-[#00D2FF]">${esc(c.certificateCode)}</span> · <strong class="text-white">${esc(c.studentName)}</strong> — ${esc(c.courseTitle)} <span class="text-slate-500">(${esc(c.issueDate)})</span></div>
                <div class="flex items-center gap-2">
                  <button type="button" data-view-cert="${esc(c.certificateCode)}" class="rounded-lg border border-[#00D2FF]/40 px-3 py-1 font-semibold text-[#00D2FF] hover:bg-[#00D2FF]/15">Preview</button>
                  <button type="button" data-del-cert="${esc(c.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1 font-semibold text-rose-300 hover:bg-rose-500/20">Delete</button>
                </div>
              </div>
            `,
              )
              .join('') || '<p class="text-xs text-slate-400">No Firestore Student IDs added yet (built-in sample IDs remain verifiable until you add your own).</p>'}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'posts') {
    panelHtml = `
      <div class="space-y-6">
        <form id="admin-post-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-lg font-bold text-white">Publish Announcement or Post</h2>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input id="ps-title" type="text" required placeholder="Post / Announcement Title" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="ps-cat" type="text" value="Announcement" placeholder="Category" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <textarea id="ps-content" rows="3" required placeholder="Announcement message or article content..." class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white md:col-span-2"></textarea>
          </div>
          <button type="submit" class="mt-4 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-bold text-white">Publish Post</button>
        </form>
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h3 class="font-display text-lg font-bold text-white">Published Posts (${data.posts.length})</h3>
          <div class="mt-4 space-y-2.5">
            ${data.posts
              .map(
                (p) => `
              <div class="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080B11] p-3.5 text-xs">
                <div><strong class="text-white">${esc(p.title)}</strong> <span class="text-[#00D2FF]">(${esc(p.category)})</span><p class="mt-0.5 text-slate-400">${esc(p.summary)}</p></div>
                <button type="button" data-del-post="${esc(p.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1 font-semibold text-rose-300">Delete</button>
              </div>
            `,
              )
              .join('') || '<p class="text-xs text-slate-400">No announcements published yet.</p>'}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'inquiries') {
    panelHtml = `
      <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
        <h2 class="font-display text-xl font-bold text-white">Contact Form Inquiries (${data.inquiries.length})</h2>
        <div class="mt-4 space-y-3">
          ${data.inquiries
            .map(
              (inq) => `
            <div class="rounded-xl border border-white/10 bg-[#080B11] p-4 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="font-bold text-white">${esc(inq.name)} <span class="font-normal text-slate-400">(${esc(inq.email)})</span> · <span class="text-[#00D2FF]">${esc(inq.serviceType)}</span></p>
                <div class="flex items-center gap-2">
                  <select data-inq-status="${esc(inq.id)}" class="rounded-lg border border-white/15 bg-[#0D131F] px-2.5 py-1 text-xs text-white">
                    ${['new', 'reviewed', 'resolved'].map((s) => `<option value="${s}" ${inq.status === s ? 'selected' : ''}>${s.toUpperCase()}</option>`).join('')}
                  </select>
                  <button type="button" data-del-inq="${esc(inq.id)}" class="rounded-lg border border-rose-500/40 px-2.5 py-1 text-rose-300">Delete</button>
                </div>
              </div>
              <p class="mt-2 leading-relaxed text-slate-300">${esc(inq.message)}</p>
            </div>
          `,
            )
            .join('') || '<p class="text-xs text-slate-400">No contact inquiries submitted yet.</p>'}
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
        <!-- 1. MULTI-SLIDE HERO CAROUSEL MANAGER -->
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 class="font-display text-xl font-bold text-white">Hero Slides Manager (${displaySlides.length} Slides)</h2>
              <p class="mt-1 text-xs text-slate-400">Add 2, 3, or more hero slides, control their slide order, choose Member Squad or Custom Image layout, and edit headlines/buttons anytime.</p>
            </div>
            ${
              dbHeroSlides.length === 0
                ? `<button type="button" id="btn-seed-hero-slides" class="rounded-lg border border-[#00D2FF]/40 bg-[#00D2FF]/10 px-4 py-2 text-xs font-semibold text-[#00D2FF] hover:bg-[#00D2FF]/20">Save Default 3 Slides to Firestore</button>`
                : ''
            }
          </div>

          <div class="mt-5 space-y-4">
            ${displaySlides
              .map((s, i) => {
                const isSavedInDb = Boolean(dbHeroSlides.find((x) => x.id === s.id));
                return `
                  <form class="admin-slide-edit-form rounded-xl border border-white/10 bg-[#080B11] p-4" data-slide-id="${esc(s.id)}" data-exists="${isSavedInDb ? '1' : '0'}">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
                      <span class="font-mono text-xs font-bold text-[#00D2FF]">SLIDE 0${i + 1} · ${isSavedInDb ? 'LIVE IN FIRESTORE' : 'DEFAULT TEMPLATE'}</span>
                      <div class="flex items-center gap-2">
                        <button type="submit" class="rounded-lg bg-[#00D2FF] px-3.5 py-1.5 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF]">Save Slide</button>
                        ${
                          isSavedInDb
                            ? `<button type="button" data-del-slide="${esc(s.id)}" class="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20">Delete</button>`
                            : ''
                        }
                      </div>
                    </div>

                    <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6">
                      <div>
                        <label class="block text-[11px] text-slate-400">Serial Order</label>
                        <input name="order" type="number" min="1" max="99" value="${esc(s.order ?? i + 1)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 font-mono text-xs text-white" />
                      </div>
                      <div class="md:col-span-2">
                        <label class="block text-[11px] text-slate-400">Slide Visual Layout</label>
                        <select name="layoutStyle" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white">
                          <option value="team-pyramid" ${s.layoutStyle === 'team-pyramid' ? 'selected' : ''}>Member Cutout PNG Squad (Serial Order)</option>
                          <option value="hex-split" ${s.layoutStyle === 'hex-split' ? 'selected' : ''}>Split Showcase / Custom Images</option>
                          <option value="full-feature" ${s.layoutStyle === 'full-feature' ? 'selected' : ''}>Feature Visual / Products Showcase</option>
                        </select>
                      </div>
                      <div class="md:col-span-3">
                        <label class="block text-[11px] text-slate-400">Top Kicker Label</label>
                        <input name="kicker" type="text" required value="${esc(s.kicker)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
                      </div>
                      <div class="md:col-span-4">
                        <label class="block text-[11px] text-slate-400">Slide Headline</label>
                        <input name="headline" type="text" required value="${esc(s.headline)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
                      </div>
                      <div>
                        <label class="block text-[11px] text-slate-400">Button Label</label>
                        <input name="ctaLabel" type="text" required value="${esc(s.ctaLabel)}" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
                      </div>
                      <div>
                        <label class="block text-[11px] text-slate-400">Button Link</label>
                        <input name="ctaHref" type="text" required value="${esc(s.ctaHref || '#/tools')}" placeholder="#/tools" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 font-mono text-xs text-white" />
                      </div>
                      <div class="md:col-span-6">
                        <label class="block text-[11px] text-slate-400">Description</label>
                        <textarea name="description" rows="2" required class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white">${esc(s.description)}</textarea>
                      </div>
                      <div class="md:col-span-3">
                        <label class="block text-[11px] text-slate-400">Primary Slide Image URL (for Split / Feature slides)</label>
                        <input name="primaryImageUrl" type="url" value="${esc(s.primaryImageUrl || '')}" placeholder="https://.../slide-image.png" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
                      </div>
                      <div class="md:col-span-3">
                        <label class="block text-[11px] text-slate-400">Secondary Overlay Image URL (Optional)</label>
                        <input name="secondaryImageUrl" type="url" value="${esc(s.secondaryImageUrl || '')}" placeholder="https://.../secondary-image.png" class="mt-1 w-full rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
                      </div>
                    </div>
                  </form>
                `;
              })
              .join('')}
          </div>

          <!-- Add New Hero Slide Form -->
          <form id="admin-add-slide-form" class="mt-6 rounded-xl border border-[#FF5500]/30 bg-[#080B11] p-5">
            <h3 class="font-display text-base font-bold text-white">+ Add Another Hero Slide</h3>
            <div class="mt-3 grid grid-cols-1 gap-3 md:grid-cols-6">
              <input id="ns-order" type="number" min="1" max="99" value="${displaySlides.length + 1}" placeholder="Order #" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 font-mono text-xs text-white" />
              <select id="ns-layout" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-2">
                <option value="hex-split">Split Showcase / Custom Images</option>
                <option value="full-feature">Feature Visual / Products Showcase</option>
                <option value="team-pyramid">Member Cutout PNG Squad</option>
              </select>
              <input id="ns-kicker" type="text" required placeholder="Kicker (e.g. AI & WEB SYSTEMS)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-3" />
              <input id="ns-headline" type="text" required placeholder="Slide Headline" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-4" />
              <input id="ns-cta" type="text" required value="Explore Now" placeholder="CTA Label" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white" />
              <input id="ns-href" type="text" required value="#/services" placeholder="#/services" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 font-mono text-xs text-white" />
              <textarea id="ns-desc" rows="2" required placeholder="Slide description..." class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-6"></textarea>
              <input id="ns-img1" type="url" placeholder="Primary Slide Image URL (optional)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-3" />
              <input id="ns-img2" type="url" placeholder="Secondary Image URL (optional)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white md:col-span-3" />
            </div>
            <button type="submit" class="mt-4 rounded-lg bg-[#FF5500] px-5 py-2 text-xs font-bold text-white hover:bg-orange-500">Add Hero Slide</button>
          </form>
        </div>

        <!-- 2. HERO SQUAD MEMBER IMAGES & SERIAL ORDER MANAGER -->
        <div class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-xl font-bold text-white">Hero Section Member Images &amp; Serial Order</h2>
          <p class="mt-1 text-xs text-slate-400">Control exactly which member cutout PNG images appear in the Hero Squad slide and their serial order (#1 Center-Front → #2 Left Mid → #3 Right Mid → #4 Far Left → #5 Far Right).</p>

          <div class="mt-5 space-y-3">
            ${
              sortedMembers.length
                ? sortedMembers
                    .map((m, idx) => {
                      const posHint = slotLabels[idx] || `Roster #${idx + 1}`;
                      return `
                      <form class="admin-hero-member-form flex flex-col gap-3 rounded-xl border border-white/10 bg-[#080B11] p-4 lg:flex-row lg:items-center" data-member-id="${esc(m.uid)}">
                        <div class="flex items-center gap-3 lg:w-64 shrink-0">
                          <div class="flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0D131F]">
                            ${
                              m.avatarUrl
                                ? `<img src="${esc(m.avatarUrl)}" alt="${esc(m.displayName)}" referrerpolicy="no-referrer" class="h-full w-full object-contain object-bottom" />`
                                : `<span class="mb-3 font-mono text-xs font-bold text-[#00D2FF]">#${esc(m.sortOrder)}</span>`
                            }
                          </div>
                          <div class="min-w-0">
                            <p class="truncate font-display text-sm font-bold text-white">${esc(m.displayName)}</p>
                            <p class="truncate text-[11px] text-[#00D2FF]">${esc(m.roleTitle)}</p>
                            <p class="font-mono text-[10px] text-slate-400">${m.featured !== false ? posHint : 'Hidden from Hero'}</p>
                          </div>
                        </div>

                        <div class="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-12 items-center">
                          <input name="avatarUrl" type="url" value="${esc(m.avatarUrl || '')}" placeholder="Cutout PNG Image URL (https://...)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-6" />
                          <div class="flex items-center gap-1.5 sm:col-span-2">
                            <span class="text-[11px] text-slate-400">Serial</span>
                            <input name="sortOrder" type="number" min="1" max="999" value="${esc(m.sortOrder ?? idx + 1)}" class="w-full rounded-lg border border-white/15 bg-[#0D131F] px-2.5 py-2 font-mono text-xs text-white" />
                          </div>
                          <label class="flex items-center gap-1.5 text-xs text-slate-300 sm:col-span-2 cursor-pointer">
                            <input name="featured" type="checkbox" ${m.featured !== false ? 'checked' : ''} class="h-4 w-4 accent-[#00D2FF]" />
                            <span>In Hero</span>
                          </label>
                          <div class="flex items-center gap-1.5 sm:col-span-2 justify-end">
                            <button type="submit" class="rounded-lg bg-[#00D2FF] px-3.5 py-2 text-xs font-bold text-[#080B11] hover:bg-[#38DDFF]">Save</button>
                            <button type="button" data-admin-remove-member="${esc(m.uid)}" class="rounded-lg border border-rose-500/40 px-2.5 py-2 text-xs text-rose-300 hover:bg-rose-500/20" title="Remove">✕</button>
                          </div>
                        </div>
                      </form>
                    `;
                    })
                    .join('')
                : '<p class="text-xs text-slate-400">No members in Hero lineup yet. Add a member portrait below or promote a registered user from the Users &amp; Members tab.</p>'
            }
          </div>

          <!-- Quick Add Member Portrait Directly for Hero Serial Lineup -->
          <form id="admin-hero-member-add-form" class="mt-5 rounded-xl border border-[#00D2FF]/25 bg-[#080B11] p-4">
            <h3 class="font-display text-sm font-bold text-white">+ Add Member Portrait Directly to Hero Lineup</h3>
            <div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input id="hm-name" type="text" required placeholder="Member Name" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-3" />
              <input id="hm-role" type="text" required placeholder="Official Post (e.g. Python & AI Engineer)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-3" />
              <input id="hm-avatar" type="url" required placeholder="Cutout PNG Image URL (https://...)" class="rounded-lg border border-white/15 bg-[#0D131F] px-3 py-2 text-xs text-white sm:col-span-4" />
              <input id="hm-order" type="number" min="1" max="999" value="${sortedMembers.length + 1}" title="Serial Order" class="rounded-lg border border-white/15 bg-[#0D131F] px-2.5 py-2 font-mono text-xs text-white sm:col-span-1" />
              <button type="submit" class="rounded-lg bg-[#FF5500] px-3 py-2 text-xs font-bold text-white hover:bg-orange-500 sm:col-span-1">Add</button>
            </div>
          </form>
        </div>

        <!-- 3. SITE BRANDING & AUTO-SLIDE SETTINGS -->
        <form id="admin-site-form" class="rounded-2xl border border-white/[0.08] bg-[#0D131F] p-6">
          <h2 class="font-display text-lg font-bold text-white">Site Branding, Auto-Slide &amp; Contact Settings</h2>
          <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input id="sc-domain" type="text" value="${esc(siteConfig.domain)}" placeholder="Domain (klorixtech.sites.bd)" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="sc-email" type="email" value="${esc(siteConfig.contactEmail)}" placeholder="Contact Email" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="sc-logo" type="text" value="${esc(siteConfig.logoUrl)}" placeholder="Logo URL" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
            <input id="sc-loc" type="text" value="${esc(siteConfig.contactLocation)}" placeholder="Location" class="rounded-lg border border-white/15 bg-[#080B11] px-3 py-2.5 text-xs text-white" />
          </div>
          <label class="mt-4 inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input id="sc-autoplay" type="checkbox" ${siteConfig.heroAutoPlay !== false ? 'checked' : ''} class="h-4 w-4 accent-[#00D2FF]" />
            <span>Enable automatic Hero slide rotation (every 6 seconds)</span>
          </label>
          <div>
            <button type="submit" class="mt-4 rounded-lg bg-[#FF5500] px-5 py-2.5 text-xs font-bold text-white">Save Site Settings</button>
          </div>
        </form>
      </div>
    `;
  }

  return `
    <section class="pt-28 pb-24">
      <div class="klorix-container">
        <div class="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p class="text-xs font-semibold tracking-[0.2em] text-[#FF5500]">ADMINISTRATION</p>
            <h1 class="mt-1 font-display text-3xl font-extrabold text-white">KLORIX Control Panel</h1>
          </div>
          <button type="button" id="btn-admin-refresh" class="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-[#00D2FF]">Refresh Live Data</button>
        </div>

        <div id="admin-toast" class="mt-4 hidden rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200"></div>

        <div class="mt-6 inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#0D131F] p-1">
          ${tabBtn('users', `Users & Members (${data.users.length})`)}
          ${tabBtn('wallets', `Wallets & Orders (${data.orders.length})`)}
          ${tabBtn('catalog', 'Services, Tools & Products')}
          ${tabBtn('certificates', 'Certificates')}
          ${tabBtn('posts', 'Announcements')}
          ${tabBtn('inquiries', `Inquiries (${data.inquiries.length})`)}
          ${tabBtn('settings', 'Hero & Branding')}
        </div>

        <div class="mt-8">${panelHtml}</div>
      </div>
    </section>
  `;
}
