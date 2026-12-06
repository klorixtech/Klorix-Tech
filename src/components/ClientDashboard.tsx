import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Home,
  Package,
  PlusCircle,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Wallet,
  Wrench,
} from 'lucide-react';
import type {
  PublicMember,
  ServiceItem,
  ServiceItemType,
  ServiceOrder,
  SiteConfig,
  UserWallet,
  WalletTransaction,
} from '../types';
import {
  fetchOwnOrders,
  fetchOwnTransactions,
  purchaseServiceWithWallet,
  submitWalletDepositRequest,
} from '../lib/firestoreService';

interface ClientDashboardProps {
  user: User;
  isAdmin: boolean;
  memberProfile: PublicMember | null;
  wallet: UserWallet | null;
  services: ServiceItem[];
  siteConfig: SiteConfig;
  selectedServiceForCheckout: ServiceItem | null;
  onClearSelectedService: () => void;
  onSelectServiceForCheckout: (item: ServiceItem) => void;
  onWalletUpdated: () => Promise<void>;
  onGoHome: () => void;
  onOpenMemberStudio: () => void;
  onOpenAdmin: () => void;
}

const PAYMENT_METHODS = [
  'bKash (Personal / Merchant)',
  'Nagad',
  'Rocket',
  'Bank Transfer',
  'Card / International',
];

export function ClientDashboard({
  user,
  isAdmin,
  memberProfile,
  wallet,
  services,
  siteConfig,
  selectedServiceForCheckout,
  onClearSelectedService,
  onSelectServiceForCheckout,
  onWalletUpdated,
  onGoHome,
  onOpenMemberStudio,
  onOpenAdmin,
}: ClientDashboardProps) {
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loadingLedger, setLoadingLedger] = useState(true);
  const [catalogFilter, setCatalogFilter] = useState<'all' | ServiceItemType>('all');

  // Recharge Form State
  const [depositAmount, setDepositAmount] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [referenceId, setReferenceId] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  // Order Checkout State
  const [requirements, setRequirements] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Feedback Banner
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const rechargeSectionRef = useRef<HTMLDivElement>(null);

  const loadLedger = async () => {
    setLoadingLedger(true);
    try {
      const [txList, orderList] = await Promise.all([
        fetchOwnTransactions(user.uid),
        fetchOwnOrders(user.uid),
      ]);
      setTransactions(txList);
      setOrders(orderList);
    } catch {
      // Handled by Firestore error pipeline if needed
    } finally {
      setLoadingLedger(false);
    }
  };

  useEffect(() => {
    void loadLedger();
  }, [user.uid]);

  const balance = wallet?.balance ?? 0;
  const totalDeposited = wallet?.totalDeposited ?? 0;
  const totalSpent = wallet?.totalSpent ?? 0;
  const displayName =
    memberProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Client';

  const scrollToRecharge = (recommendedAmount?: number) => {
    if (recommendedAmount && recommendedAmount > 0) {
      setDepositAmount(String(recommendedAmount));
    }
    rechargeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    const numAmount = Math.round(Number(depositAmount) || 0);
    if (numAmount < 50) {
      setStatusMessage({ type: 'error', text: 'Please enter at least ৳50 to recharge your account.' });
      return;
    }
    if (!referenceId.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Please provide your payment Transaction ID (TrxID) or sender reference.',
      });
      return;
    }

    setSubmittingDeposit(true);
    try {
      await submitWalletDepositRequest({
        uid: user.uid,
        userEmail: user.email || 'user@klorixtech.site.bd',
        userName: displayName,
        amount: numAmount,
        paymentMethod,
        referenceId: referenceId.trim(),
        note: depositNote.trim() || `Recharge via ${paymentMethod}`,
      });
      setReferenceId('');
      setDepositNote('');
      setStatusMessage({
        type: 'success',
        text: `Recharge request of ৳${numAmount.toLocaleString()} submitted! Once KLORIX Admin verifies your TrxID, your balance updates automatically.`,
      });
      await loadLedger();
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not submit recharge request. Please check your connection and try again.',
      });
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleConfirmOrder = async () => {
    if (!selectedServiceForCheckout || !wallet) return;
    setStatusMessage(null);

    const price = Math.max(0, Math.round(Number(selectedServiceForCheckout.price) || 0));
    if (balance < price) {
      const shortfall = price - balance;
      setStatusMessage({
        type: 'error',
        text: `Insufficient wallet balance (৳${balance.toLocaleString()} available). Add at least ৳${shortfall.toLocaleString()} to complete this order.`,
      });
      scrollToRecharge(shortfall);
      return;
    }

    setSubmittingOrder(true);
    try {
      await purchaseServiceWithWallet({
        wallet,
        service: selectedServiceForCheckout,
        requirements:
          requirements.trim() ||
          `Ordered ${selectedServiceForCheckout.title} from Client Dashboard.`,
      });
      setStatusMessage({
        type: 'success',
        text: `Order confirmed for "${selectedServiceForCheckout.title}"! ৳${price.toLocaleString()} was deducted from your KLORIX Wallet and our team has received your order.`,
      });
      setRequirements('');
      onClearSelectedService();
      await Promise.all([onWalletUpdated(), loadLedger()]);
    } catch (err) {
      const msg =
        err instanceof Error && err.message === 'INSUFFICIENT_BALANCE'
          ? 'Your wallet balance is insufficient. Please recharge first.'
          : 'Unable to complete your order right now. Please try again.';
      setStatusMessage({ type: 'error', text: msg });
    } finally {
      setSubmittingOrder(false);
    }
  };

  const filteredCatalog =
    catalogFilter === 'all'
      ? services
      : services.filter((item) => item.itemType === catalogFilter);

  const selectedPrice = selectedServiceForCheckout
    ? Math.max(0, Math.round(Number(selectedServiceForCheckout.price) || 0))
    : 0;
  const insufficientForSelected =
    Boolean(selectedServiceForCheckout) && balance < selectedPrice;

  return (
    <div className="min-h-screen w-full bg-[#040a16] py-10 lg:py-12">
      <div className="klorix-shell space-y-8">
        {/* Top Welcome & Action Header */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/[0.09] bg-gradient-to-r from-[#091730] via-[#071327] to-[#081529] p-6 sm:p-8 lg:flex-row lg:items-center">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-cyan-400">
              {siteConfig.brandName} Client Portal · {siteConfig.domain}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              Welcome back, {displayName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Manage your KLORIX wallet balance, recharge funds, order services &amp; digital tools,
              and track live delivery status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white"
            >
              <Home className="h-4 w-4" />
              View Website
            </button>
            <button
              type="button"
              onClick={onOpenMemberStudio}
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400/20"
            >
              <UserCheck className="h-4 w-4" />
              Portfolio Studio
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-2 rounded-lg border border-orange-400/40 bg-orange-500/15 px-4 py-2.5 text-xs font-semibold text-orange-200 transition-colors hover:bg-orange-500/25"
              >
                <Shield className="h-4 w-4" />
                Admin Control Panel
              </button>
            )}
          </div>
        </div>

        {/* Status Toast / Feedback */}
        {statusMessage && (
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            )}
            <p>{statusMessage.text}</p>
          </div>
        )}

        {/* Wallet Overview KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-cyan-400/35 bg-[#091832] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Available Balance
              </span>
              <Wallet className="h-5 w-5 text-cyan-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums text-white">
              ৳{balance.toLocaleString()}
            </p>
            <button
              type="button"
              onClick={() => scrollToRecharge()}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Recharge Wallet
            </button>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Added Budget
              </span>
              <ArrowDownLeft className="h-5 w-5 text-emerald-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums text-white">
              ৳{totalDeposited.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-400">Approved wallet deposits</p>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Spent
              </span>
              <ArrowUpRight className="h-5 w-5 text-orange-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums text-white">
              ৳{totalSpent.toLocaleString()}
            </p>
            <p className="mt-2 text-xs text-slate-400">Services, tools &amp; products</p>
          </div>

          <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Orders
              </span>
              <ShoppingBag className="h-5 w-5 text-sky-400" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums text-white">
              {orders.length}
            </p>
            <p className="mt-2 text-xs text-slate-400">Tracked in your workspace</p>
          </div>
        </div>

        {/* Selected Item Checkout Card (shown when user clicks Order/Buy on any service/tool/product) */}
        {selectedServiceForCheckout && (
          <div className="rounded-2xl border border-cyan-400/45 bg-[#091a36] p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
                  Instant Wallet Checkout
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedServiceForCheckout.title}
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  {selectedServiceForCheckout.category} ·{' '}
                  {selectedPrice === 0
                    ? 'Free Access'
                    : `৳${selectedPrice.toLocaleString()} (${selectedServiceForCheckout.billingUnit})`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClearSelectedService}
                className="self-start rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
              >
                Cancel
              </button>
            </div>

            {insufficientForSelected ? (
              <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="font-semibold text-amber-200">
                      Your Wallet Balance is Empty or Insufficient
                    </p>
                    <p className="mt-1 text-xs text-amber-100/85">
                      Item cost is <strong className="tabular-nums">৳{selectedPrice.toLocaleString()}</strong>,
                      and your current balance is{' '}
                      <strong className="tabular-nums">৳{balance.toLocaleString()}</strong>. Please
                      add at least{' '}
                      <strong className="tabular-nums">
                        ৳{(selectedPrice - balance).toLocaleString()}
                      </strong>{' '}
                      to recharge your account before ordering.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scrollToRecharge(selectedPrice - balance)}
                  className="shrink-0 rounded-lg bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
                >
                  Recharge ৳{(selectedPrice - balance).toLocaleString()} Now
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Order Notes / Account Email / Project Requirements
                  </label>
                  <textarea
                    rows={3}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="For Canva Pro, enter your invite email. For marketing/design/web orders, share your brand link and goals..."
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs text-slate-300">
                    Remaining balance after payment:{' '}
                    <span className="font-mono font-bold text-cyan-300 tabular-nums">
                      ৳{(balance - selectedPrice).toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={handleConfirmOrder}
                    className="chamfer-btn inline-flex items-center gap-2 bg-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {submittingOrder
                      ? 'Processing Order...'
                      : selectedPrice === 0
                        ? 'Confirm Free Order'
                        : `Confirm & Pay ৳${selectedPrice.toLocaleString()}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main 2-Column Workspace: Services/Tools Storefront + Recharge Form */}
        <div className="grid gap-8 xl:grid-cols-12">
          {/* Left 7 Cols: Quick Order Services, Tools & Digital Products */}
          <div className="space-y-5 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Order Services, Tools &amp; Digital Products
                </h2>
                <p className="text-xs text-slate-400">
                  Select any offering to purchase directly using your KLORIX Wallet.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'service', label: 'Services' },
                    { id: 'tool', label: 'Tools' },
                    { id: 'digital-product', label: 'Digital Products' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCatalogFilter(tab.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      catalogFilter === tab.id
                        ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {filteredCatalog.map((item) => {
                const Icon =
                  item.itemType === 'tool'
                    ? Wrench
                    : item.itemType === 'digital-product'
                      ? Package
                      : Sparkles;
                const isSelected = selectedServiceForCheckout?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      isSelected
                        ? 'border-cyan-400 bg-[#0b1f3f]'
                        : 'border-white/[0.08] bg-[#081326] hover:border-cyan-400/35'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                          <Icon className="h-3.5 w-3.5" />
                          {item.category}
                        </span>
                        <span className="font-mono text-sm font-bold tabular-nums text-white">
                          {item.price > 0 ? `৳${item.price.toLocaleString()}` : 'Free'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectServiceForCheckout(item);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="mt-4 w-full rounded-lg border border-cyan-400/35 bg-cyan-400/12 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-400 hover:text-slate-950"
                    >
                      {item.price > 0
                        ? `Order for ৳${item.price.toLocaleString()}`
                        : 'Claim Free Access'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Recharge Account Form */}
          <div ref={rechargeSectionRef} className="xl:col-span-5">
            <div className="rounded-2xl border border-white/[0.1] bg-[#081326] p-6">
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-5 w-5 text-cyan-400" />
                <h2 className="font-display text-xl font-bold text-white">
                  Add Funds / Recharge Account
                </h2>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Send your budget via bKash, Nagad, Rocket, or Bank Transfer and submit the
                Transaction ID below. Admin will verify and credit your KLORIX Wallet.
              </p>

              <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] p-3.5 text-xs text-slate-200">
                <p className="font-semibold text-cyan-300">Official Payment Support</p>
                <p className="mt-1">
                  bKash / Nagad / WhatsApp Help:{' '}
                  <span className="font-mono font-semibold text-white">+880 1838 403958</span>
                </p>
                <p className="mt-0.5 text-slate-400">Email: {siteConfig.contactEmail}</p>
              </div>

              <form onSubmit={handleDepositSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Recharge Amount (৳ BDT)
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {[250, 500, 1000, 2500, 5000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDepositAmount(String(preset))}
                        className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                          Number(depositAmount) === preset
                            ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                            : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        ৳{preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={50}
                    max={10000000}
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Transaction ID (TrxID) / Sender Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={referenceId}
                    onChange={(e) => setReferenceId(e.target.value)}
                    placeholder="e.g., BKH84K92X1 / 017XXXXXXXX"
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={depositNote}
                    onChange={(e) => setDepositNote(e.target.value)}
                    placeholder="e.g., Recharge for Canva Pro / Marketing campaign"
                    className="w-full rounded-xl border border-white/15 bg-[#040c1b] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingDeposit}
                  className="chamfer-btn w-full bg-cyan-400 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60"
                >
                  {submittingDeposit ? 'Submitting Request...' : 'Submit Recharge Request'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Orders & Wallet Ledger Tables */}
        <div className="grid gap-8 xl:grid-cols-2">
          {/* Orders History */}
          <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Your Service &amp; Tool Orders</h2>
              <button
                type="button"
                onClick={() => void loadLedger()}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>

            {loadingLedger ? (
              <p className="py-6 text-center text-xs text-slate-400">Loading orders...</p>
            ) : orders.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#040c1b] p-5 text-center text-xs text-slate-400">
                No service or digital product orders yet. Pick any offering above to place your
                first order.
              </p>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{ord.serviceTitle}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{ord.requirements}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold tabular-nums text-cyan-300">
                          ৳{ord.amountPaid.toLocaleString()}
                        </p>
                        <span className="mt-1 inline-block font-mono text-[11px] uppercase text-slate-300">
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Wallet Transactions History */}
          <div className="rounded-2xl border border-white/[0.09] bg-[#081326] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Wallet Transaction Ledger</h2>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {transactions.length} records
              </span>
            </div>

            {loadingLedger ? (
              <p className="py-6 text-center text-xs text-slate-400">Loading ledger...</p>
            ) : transactions.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#040c1b] p-5 text-center text-xs text-slate-400">
                No wallet transactions yet. Submit a recharge request to add funds.
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => {
                  const isCredit = tx.type === 'deposit' || tx.type === 'admin-credit';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#040c1b] p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {tx.type === 'deposit'
                            ? `Recharge via ${tx.paymentMethod}`
                            : tx.type === 'admin-credit'
                              ? 'Admin Wallet Credit'
                              : tx.note || 'Service Purchase'}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                          Ref: {tx.referenceId || tx.id} · Status: {tx.status.toUpperCase()}
                        </p>
                      </div>
                      <p
                        className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                          isCredit ? 'text-emerald-300' : 'text-orange-300'
                        }`}
                      >
                        {isCredit ? '+' : '-'}৳{tx.amount.toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
