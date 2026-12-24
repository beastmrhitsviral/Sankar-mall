import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Lock,
  Mail,
  MapPin,
  Package,
  Phone,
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
import {
  findBookingsByQuery,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { computeIsLiveEmailEnabled } from '../lib/mallConfig';
import { BookingRecord, OrderStatus } from '../lib/types';
import { CloudPublishBanner } from '../components/CloudPublishBanner';
import { EmailStatusToast } from '../components/EmailStatusToast';
import { LiveDealsManagerPanel } from '../components/LiveDealsManagerPanel';
import { LiveDealsTopBar } from '../components/LiveDealsSection';
import { ManageOrderCard } from '../components/ManageOrderCard';
import { ManageProductsPanel } from '../components/ManageProductsPanel';

type PortalTab = 'inventory' | 'deals' | 'customizer' | 'reservations';

export function ManagerPortalPage() {
  const {
    products,
    liveDeals,
    bookings,
    siteSettings,
    mallLiveConfig,
    simulatedEmailLogs,
    isManagerUnlocked,
    setPinModalOpen,
    lockManager,
    updateSiteSettings,
    resetSiteDefaults,
    updateStatus,
    removeOrder,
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
  const [mallPhone, setMallPhone] = useState(siteSettings.mallPhone ?? '');
  const [mallEmail, setMallEmail] = useState(siteSettings.mallEmail ?? '');
  const [mallAddress, setMallAddress] = useState(siteSettings.mallAddress ?? '');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [liveContactSaved, setLiveContactSaved] = useState(false);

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
    setMallPhone(siteSettings.mallPhone ?? '');
    setMallEmail(siteSettings.mallEmail ?? '');
    setMallAddress(siteSettings.mallAddress ?? '');
  }, [siteSettings]);

  const draftIsLiveEmailEnabled = useMemo(
    () =>
      computeIsLiveEmailEnabled({
        mallName,
        mallPhone,
        mallEmail,
        mallAddress,
      }),
    [mallAddress, mallEmail, mallName, mallPhone]
  );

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
      mallPhone,
      mallEmail,
      mallAddress,
    });
    setStoreFloors(saved.storeFloors);
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  const handleSaveLiveContact = (e: React.FormEvent) => {
    e.preventDefault();
    updateSiteSettings({
      mallName,
      tagline,
      storeFloors,
      heroHeadline,
      announcementBanner,
      openingHours,
      mallPhone,
      mallEmail,
      mallAddress,
    });
    setLiveContactSaved(true);
    window.setTimeout(() => setLiveContactSaved(false), 2400);
  };

  const handleResetSettings = () => {
    const defaults = resetSiteDefaults();
    setMallName(defaults.mallName);
    setTagline(defaults.tagline);
    setStoreFloors(defaults.storeFloors);
    setHeroHeadline(defaults.heroHeadline);
    setAnnouncementBanner(defaults.announcementBanner);
    setOpeningHours(defaults.openingHours);
    setMallPhone(defaults.mallPhone ?? '');
    setMallEmail(defaults.mallEmail ?? '');
    setMallAddress(defaults.mallAddress ?? '');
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
              Catering Manager Portal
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
        <LiveDealsTopBar onSelectBar={() => setActiveTab('deals')} className="!px-0 !max-w-none" />
        <CloudPublishBanner />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <p className="text-xs text-slate-500">Catering Packages</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {products.length}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-xs text-emerald-800 font-medium">Available</p>
            <p className="font-mono text-2xl font-bold text-emerald-900 tabular-nums mt-1">
              {inStockCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
            <p className="text-xs text-rose-800 font-medium">Booked Out</p>
            <p className="font-mono text-2xl font-bold text-rose-900 tabular-nums mt-1">
              {outOfStockCount}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <p className="text-xs text-amber-800 font-medium">Open Booking Codes</p>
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
              { id: 'reservations', label: `Orders (${bookings.length})`, icon: ClipboardList },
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
                <span>Website Text, Branding &amp; Kitchen Stations</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Updates Brand Name, Tagline, Kitchen Hubs, Banner, and Headline live in Firestore.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="c-mall-name" className="block text-xs font-semibold text-slate-700">
                    Catering Brand Name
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
                    Kitchen Opening Hours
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
                  Catering Tagline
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

              {/* Kitchen Stations / Counters Editor */}
              <div className="space-y-2.5 pt-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Kitchen Stations / Live Counters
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
                          aria-label={`Remove station line ${idx + 1}`}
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
                    placeholder="Add station (e.g., Live Counter · Tandoor & Kebab Bar)"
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
                    <span>Add Station</span>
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

            {/* MALL LIVE CONTACT SETTINGS — Persistent Gate between Sample Mode and Live Gmail SMTP Mode */}
            <div
              data-testid="mall-live-contact-settings"
              className="pt-6 border-t border-slate-200 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#1E3A8A]" />
                    <span>Live Contact &amp; Email Settings</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Stored in Firebase with local fallback. Saving real non-placeholder contact details activates live booking emails.
                  </p>
                </div>

                <span
                  data-testid="live-email-gate-status"
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                    draftIsLiveEmailEnabled
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                  }`}
                >
                  {draftIsLiveEmailEnabled
                    ? 'Live Email Mode: Active'
                    : 'Sample / Simulated Mode'}
                </span>
              </div>

              <form onSubmit={handleSaveLiveContact} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="live-mall-name" className="block text-xs font-semibold text-slate-700">
                      Official Catering Name
                    </label>
                    <input
                      id="live-mall-name"
                      type="text"
                      value={mallName}
                      onChange={(e) => setMallName(e.target.value)}
                      placeholder="Official display name"
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="live-mall-phone" className="block text-xs font-semibold text-slate-700">
                      Live Phone / WhatsApp
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="live-mall-phone"
                        type="tel"
                        value={mallPhone}
                        onChange={(e) => setMallPhone(e.target.value)}
                        placeholder="+91 XXXXX XXXXX"
                        className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="live-mall-email" className="block text-xs font-semibold text-slate-700">
                    Sender Gmail Address (Reply-To)
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="live-mall-email"
                      type="email"
                      value={mallEmail}
                      onChange={(e) => setMallEmail(e.target.value)}
                      placeholder="kitchen@gmail.com"
                      className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="live-mall-address" className="block text-xs font-semibold text-slate-700">
                    Kitchen Dispatch Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <textarea
                      id="live-mall-address"
                      rows={2}
                      value={mallAddress}
                      onChange={(e) => setMallAddress(e.target.value)}
                      placeholder="Full street address, landmark, city, and PIN code"
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:border-[#1E3A8A] resize-none"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 space-y-1">
                  <p>
                    <span className="font-semibold text-slate-900">isLiveEmailEnabled:</span>{' '}
                    <span className="font-mono font-bold text-[#1E3A8A]">
                      {String(draftIsLiveEmailEnabled)}
                    </span>{' '}
                    (saved: <span className="font-mono">{String(mallLiveConfig.isLiveEmailEnabled)}</span>)
                  </p>
                  <p>
                    {draftIsLiveEmailEnabled
                      ? 'Real contact email and phone are saved. Saving switches packed/ready bookings to send via /api/send-order-ready-email (configure GMAIL_USER and GMAIL_APP_PASSWORD in server environment variables).'
                      : 'Sample mode stays active until a real (non-placeholder) contact email and phone number are saved. Default name and address are used if left blank.'}
                  </p>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.94 }}
                  data-testid="save-live-contact-btn"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {liveContactSaved ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Live Contact Settings Saved</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Live Contact Settings</span>
                    </>
                  )}
                </motion.button>
              </form>

              {simulatedEmailLogs.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-800">
                    Recent Notification Queue ({simulatedEmailLogs.length})
                  </p>
                  <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {simulatedEmailLogs.slice(0, 8).map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 truncate">
                            {entry.orderId} · {entry.to}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                              entry.mode === 'live_sent'
                                ? 'bg-emerald-100 text-emerald-800'
                                : entry.mode === 'live_failed'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {entry.mode === 'live_sent'
                              ? 'Sent'
                              : entry.mode === 'live_failed'
                              ? 'Pending SMTP'
                              : 'Simulated'}
                          </span>
                        </div>
                        <p className="text-slate-600 truncate">{entry.subject}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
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
                  placeholder="Search by customer name or booking code"
                  aria-label="Search by customer name or booking code"
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 focus:border-[#1E3A8A] text-sm outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Pending', 'Packing', 'Ready', 'Completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'All' ? 'All Orders' : getOrderStatusLabel(st)}
                  </button>
                ))}
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">
                No real customer orders match your Booking Code or status filter.
              </div>
            ) : (
              <div
                data-testid="manage-orders-grid"
                className="grid grid-cols-2 gap-2.5 sm:gap-4"
              >
                {filteredBookings.map((booking: BookingRecord) => (
                  <ManageOrderCard
                    key={booking.id}
                    booking={booking}
                    products={products}
                    onUpdateStatus={updateStatus}
                    onRemoveOrder={removeOrder}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      <EmailStatusToast />
    </div>
  );
}
