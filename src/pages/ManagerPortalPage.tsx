import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Lock,
  Package,
  RotateCcw,
  Save,
  Sparkles,
  Type,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import { formatINR } from '../lib/bookingStore';
import { BookingRecord } from '../lib/types';
import { CloudPublishBanner } from '../components/CloudPublishBanner';
import { LiveDealsManagerPanel } from '../components/LiveDealsManagerPanel';
import { ManageProductsPanel } from '../components/ManageProductsPanel';

type PortalTab = 'inventory' | 'deals' | 'customizer' | 'reservations';

export function ManagerPortalPage() {
  const {
    products,
    liveDeals,
    bookings,
    siteSettings,
    isManagerUnlocked,
    setPinModalOpen,
    lockManager,
    updateSiteSettings,
    resetSiteDefaults,
    updateStatus,
  } = useStore();
  const { animatedNavigate } = useMotionNav();

  const [activeTab, setActiveTab] = useState<PortalTab>('inventory');

  // Website Text & Banner Customizer state
  const [heroHeadline, setHeroHeadline] = useState(siteSettings.heroHeadline);
  const [announcementBanner, setAnnouncementBanner] = useState(siteSettings.announcementBanner);
  const [openingHours, setOpeningHours] = useState(siteSettings.openingHours);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Sync draft customizer fields if storage settings change
  useEffect(() => {
    setHeroHeadline(siteSettings.heroHeadline);
    setAnnouncementBanner(siteSettings.announcementBanner);
    setOpeningHours(siteSettings.openingHours);
  }, [siteSettings]);

  const inStockCount = useMemo(
    () => products.filter((p) => p.inStock).length,
    [products]
  );
  const outOfStockCount = products.length - inStockCount;
  const activeReservationsCount = useMemo(
    () => bookings.filter((b) => b.status !== 'Completed').length,
    [bookings]
  );

  // Gate unauthorized access until Manager PIN is verified
  if (!isManagerUnlocked) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-300" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold">
              Shankar Mall Manager Portal
            </h1>
            <p className="text-xs text-white/75">
              Authorized manager verification required to continue.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => setPinModalOpen(true)}
              className="w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 text-sm font-semibold cursor-pointer transition-colors"
            >
              Enter Manager PIN
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => animatedNavigate('/')}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-medium cursor-pointer transition-colors"
            >
              Exit to Website
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSiteSettings({
      heroHeadline,
      announcementBanner,
      openingHours,
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  const handleResetSettings = () => {
    const defaults = resetSiteDefaults();
    setHeroHeadline(defaults.heroHeadline);
    setAnnouncementBanner(defaults.announcementBanner);
    setOpeningHours(defaults.openingHours);
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  const handleExitToWebsite = () => {
    animatedNavigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Portal Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#1E3A8A] uppercase tracking-wider">
              Manager &amp; Customizing Portal
            </p>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
              Shankar Mall Control Desk
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => {
                lockManager();
                animatedNavigate('/');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Portal</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={handleExitToWebsite}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Exit to Website</span>
            </motion.button>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        <CloudPublishBanner />

        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <p className="text-xs text-slate-500">Catalog Items</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {products.length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-xs text-emerald-800 font-medium">In Stock</p>
            <p className="font-mono text-2xl font-bold text-emerald-900 tabular-nums mt-1">
              {inStockCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
            <p className="text-xs text-rose-800 font-medium">Out of Stock</p>
            <p className="font-mono text-2xl font-bold text-rose-900 tabular-nums mt-1">
              {outOfStockCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <p className="text-xs text-amber-800 font-medium">Open Reservations</p>
            <p className="font-mono text-2xl font-bold text-amber-900 tabular-nums mt-1">
              {activeReservationsCount}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 rounded-2xl w-fit">
          {(
            [
              { id: 'inventory', label: 'Manage Products', icon: Package },
              { id: 'deals', label: `Live Deals (${liveDeals.length})`, icon: Zap },
              { id: 'customizer', label: 'Website Text & Banner', icon: Type },
              {
                id: 'reservations',
                label: `Customer Reservations (${bookings.length})`,
                icon: ClipboardList,
              },
            ] as { id: PortalTab; label: string; icon: typeof Package }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#1E3A8A] text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* TAB 1: MANAGE PRODUCTS */}
        {activeTab === 'inventory' && <ManageProductsPanel />}

        {/* TAB 2: LIVE DEALS */}
        {activeTab === 'deals' && <LiveDealsManagerPanel />}

        {/* TAB 2: WEBSITE TEXT & BANNER CUSTOMIZER */}
        {activeTab === 'customizer' && (
          <section className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#1E3A8A]" />
                <span>Website Text &amp; Banner Customizer</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Updates the live Shankar Mall storefront for all visitors.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="c-banner" className="block text-xs font-semibold text-slate-700">
                  Announcement Banner
                </label>
                <input
                  id="c-banner"
                  type="text"
                  required
                  value={announcementBanner}
                  onChange={(e) => setAnnouncementBanner(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="c-headline" className="block text-xs font-semibold text-slate-700">
                  Main Hero Headline
                </label>
                <textarea
                  id="c-headline"
                  rows={2}
                  required
                  value={heroHeadline}
                  onChange={(e) => setHeroHeadline(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A] resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="c-hours" className="block text-xs font-semibold text-slate-700">
                  Mall Opening Hours
                </label>
                <input
                  id="c-hours"
                  type="text"
                  required
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.94 }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold cursor-pointer"
                >
                  {settingsSaved ? (
                    <>
                      <Check className="w-4 h-4 text-amber-300" />
                      <span>Saved to Website!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Website Changes</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleResetSettings}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Defaults</span>
                </motion.button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 3: CUSTOMER RESERVATIONS VIEWER */}
        {activeTab === 'reservations' && (
          <section className="space-y-4">
            {bookings.length === 0 ? (
              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">
                No customer reservations recorded yet.
              </div>
            ) : (
              bookings.map((booking: BookingRecord) => {
                const isCompleted = booking.status === 'Completed';
                return (
                  <article
                    key={booking.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-base font-bold text-[#1E3A8A] tabular-nums">
                            {booking.id}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-base font-bold text-slate-900">
                            {booking.customerName}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-800'
                                : booking.status === 'Ready'
                                ? 'bg-blue-100 text-[#1E3A8A]'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600">
                          Phone: <span className="font-mono font-semibold text-slate-900">+91 {booking.phone}</span> ·
                          Arrival Time: <span className="font-semibold text-slate-900">{booking.pickupSlot}</span> ·
                          Branch: {booking.branch}
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        disabled={isCompleted}
                        onClick={() => updateStatus(booking.id, 'Completed')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                          isCompleted
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-[#1E3A8A] hover:bg-[#172E6E] text-white cursor-pointer'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isCompleted ? 'Completed' : 'Mark Completed'}</span>
                      </motion.button>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      {booking.kind === 'standard' ? (
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <ul className="text-xs text-slate-700 space-y-1">
                            {booking.items.map((item) => (
                              <li key={`${item.productId}-${item.variant}`}>
                                • {item.name} ({item.variant}) × {item.quantity} —{' '}
                                <span className="font-mono font-semibold tabular-nums">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="text-right">
                            <p className="text-[11px] text-slate-500">Total at Counter</p>
                            <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                              {formatINR(booking.subtotal)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                          <div className="flex-1 space-y-1">
                            <p className="text-[11px] font-semibold text-slate-500">
                              Handwritten / Quick List Items
                            </p>
                            <pre className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3 whitespace-pre-wrap font-sans">
                              {booking.listText || 'Handwritten list image attached.'}
                            </pre>
                          </div>
                          {booking.photoDataUrl && (
                            <img
                              src={booking.photoDataUrl}
                              alt={`List for ${booking.id}`}
                              className="w-20 h-24 object-cover rounded-xl border border-slate-200 bg-white shrink-0"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}
      </div>
    </div>
  );
}
