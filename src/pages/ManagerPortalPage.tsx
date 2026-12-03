import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Lock,
  Package,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Type,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import { findBookingsByQuery, formatINR } from '../lib/bookingStore';
import { BookingRecord, OrderStatus } from '../lib/types';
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

  // Website Text, Mall Name, Tagline, Floors Customizer state
  const [mallName, setMallName] = useState(siteSettings.mallName);
  const [tagline, setTagline] = useState(siteSettings.tagline);
  const [storeFloors, setStoreFloors] = useState<string[]>(siteSettings.storeFloors);
  const [newFloorInput, setNewFloorInput] = useState('');
  const [heroHeadline, setHeroHeadline] = useState(siteSettings.heroHeadline);
  const [announcementBanner, setAnnouncementBanner] = useState(siteSettings.announcementBanner);
  const [openingHours, setOpeningHours] = useState(siteSettings.openingHours);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Reservations Pickup Code search & status filter
  const [codeSearch, setCodeSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  useEffect(() => {
    setMallName(siteSettings.mallName);
    setTagline(siteSettings.tagline);
    setStoreFloors(siteSettings.storeFloors);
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

  const filteredBookings = useMemo(() => {
    const base = codeSearch.trim()
      ? findBookingsByQuery(codeSearch, undefined, bookings)
      : bookings;
    if (statusFilter === 'All') return base;
    return base.filter((b) => b.status === statusFilter);
  }, [bookings, codeSearch, statusFilter]);

  if (!isManagerUnlocked) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 mx-auto flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-300" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold">
              {siteSettings.mallName} Manager Portal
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
    const saved = updateSiteSettings({
      mallName,
      tagline,
      storeFloors,
      heroHeadline,
      announcementBanner,
      openingHours,
    });
    setStoreFloors(saved.storeFloors);
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  const handleResetSettings = () => {
    const defaults = resetSiteDefaults();
    setMallName(defaults.mallName);
    setTagline(defaults.tagline);
    setStoreFloors(defaults.storeFloors);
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
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#1E3A8A] uppercase tracking-wider">
              Fashion Mall Manager Portal
            </p>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
              {siteSettings.mallName} Control Desk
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <p className="text-xs text-slate-500">Clothing Items</p>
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
            <p className="text-xs text-amber-800 font-medium">Open Pickup Codes</p>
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

        {activeTab === 'inventory' && <ManageProductsPanel />}

        {activeTab === 'deals' && <LiveDealsManagerPanel />}

        {/* WEBSITE TEXT, MALL NAME, TAGLINE & FLOOR DIRECTORY CUSTOMIZER */}
        {activeTab === 'customizer' && (
          <section className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#1E3A8A]" />
                <span>Website Text, Branding &amp; Floors Customizer</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Updates Mall Name, Tagline, Store Floors, Banner, and Headline live in Firestore.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-mall-name" className="block text-xs font-semibold text-slate-700">
                    Mall Name
                  </label>
                  <input
                    id="c-mall-name"
                    type="text"
                    required
                    value={mallName}
                    onChange={(e) => setMallName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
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
              </div>

              <div className="space-y-1.5">
                <label htmlFor="c-tagline" className="block text-xs font-semibold text-slate-700">
                  Mall Tagline
                </label>
                <input
                  id="c-tagline"
                  type="text"
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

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

              {/* Store Floors / Wings Editor */}
              <div className="space-y-2.5 pt-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Store Floors / Clothing Wings
                </label>
                <div className="space-y-2">
                  {storeFloors.map((floor, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={floor}
                        onChange={(e) =>
                          setStoreFloors((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                      />
                      {storeFloors.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setStoreFloors((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove floor line ${idx + 1}`}
                          className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFloorInput}
                    onChange={(e) => setNewFloorInput(e.target.value)}
                    placeholder="Add floor (e.g., 4th Floor · Bridal Studio)"
                    className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFloorInput.trim()) return;
                      setStoreFloors((prev) => [...prev, newFloorInput.trim()]);
                      setNewFloorInput('');
                    }}
                    className="h-10 px-3.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Floor</span>
                  </button>
                </div>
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
                      <span>Saved Live!</span>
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

        {/* CUSTOMER RESERVATIONS VIEWER — 4-DIGIT PICKUP CODE SEARCH & BILLING COUNTER ACTIONS */}
        {activeTab === 'reservations' && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={codeSearch}
                  onChange={(e) => setCodeSearch(e.target.value)}
                  placeholder="Enter 4-Digit Pickup Code (e.g. 4829) or Name"
                  aria-label="Enter 4-Digit Pickup Code"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border-2 border-slate-300 focus:border-[#1E3A8A] text-sm font-mono outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Pending', 'Packing', 'Ready', 'Completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      statusFilter === st
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'Ready' ? 'Packed & Ready' : st}
                  </button>
                ))}
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">
                No reservations match your Pickup Code or status filter.
              </div>
            ) : (
              filteredBookings.map((booking: BookingRecord) => {
                const isCompleted = booking.status === 'Completed';
                const isReady = booking.status === 'Ready';

                return (
                  <article
                    key={booking.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="px-3 py-1 rounded-lg bg-[#0F172A] text-amber-300 font-mono text-base font-extrabold tracking-widest tabular-nums">
                            #{booking.pickupCode}
                          </span>
                          <span className="text-base font-bold text-slate-900">
                            {booking.customerName}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isCompleted
                                ? 'bg-slate-900 text-white'
                                : isReady
                                ? 'bg-emerald-100 text-emerald-800'
                                : booking.status === 'Packing'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-blue-100 text-[#1E3A8A]'
                            }`}
                          >
                            {isReady ? 'Packed & Ready' : booking.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600">
                          Pass {booking.id} · Slot:{' '}
                          <span className="font-semibold text-slate-900">{booking.pickupSlot}</span> ·{' '}
                          {booking.branch}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isCompleted && !isReady && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.93 }}
                            onClick={() => updateStatus(booking.id, 'Ready')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                          >
                            <Package className="w-3.5 h-3.5" />
                            <span>Mark Packed</span>
                          </motion.button>
                        )}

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
                          <span>
                            {isCompleted ? 'Billing Completed' : 'Complete Billing & Handover'}
                          </span>
                        </motion.button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                      <ul className="text-xs text-slate-700 space-y-1">
                        {booking.items.map((item) => (
                          <li key={`${item.productId}-${item.variant}`}>
                            • {item.name} —{' '}
                            <span className="font-mono font-bold text-[#1E3A8A]">
                              Size {item.variant}
                            </span>{' '}
                            × {item.quantity} ({formatINR(item.price)} each) ={' '}
                            <span className="font-mono font-semibold tabular-nums">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="text-right">
                        <p className="text-[11px] text-slate-500">Total Counter Payable</p>
                        <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                          {formatINR(booking.subtotal)}
                        </p>
                      </div>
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
