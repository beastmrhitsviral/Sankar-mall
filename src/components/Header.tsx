import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ClipboardList, Copy, Home, PackageCheck, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import {
  formatINR,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { resolveOrderProductImage, resolveOrderProductPath } from '../lib/ordersView';
import { BagItem } from '../lib/types';
import { AnimatedLink } from './AnimatedLink';
import { ResilientImage } from './ResilientImage';

function renderBrandName(mallName: string) {
  const parts = mallName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return <span className="text-[#1E3A8A]">{parts[0] || 'veyrozcatrin'}</span>;
  }
  const [first, ...rest] = parts;
  return (
    <>
      <span className="text-[#1E3A8A]">{first}</span>
      <span>{rest.join(' ')}</span>
    </>
  );
}

export function Header() {
  const { pathname } = useLocation();
  const { animatedNavigate } = useMotionNav();
  const {
    bagSummary,
    setBagDrawerOpen,
    siteSettings,
    myBookings,
    products,
  } = useStore();
  const isHome = pathname === '/';
  const [isTrackDrawerOpen, setTrackDrawerOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    setTrackDrawerOpen(false);
  }, [pathname]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard blocked in some headless/iframe contexts; still display feedback
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const openProduct = (item: BagItem) => {
    const productPath = resolveOrderProductPath(item, products);
    if (!productPath) return;
    animatedNavigate(productPath, {
      onBeforeNavigate: () => setTrackDrawerOpen(false),
    });
  };

  if (!isHome) {
    return (
      <div className="relative z-30 bg-white">
        <div className="max-w-[1280px] mx-auto px-3.5 sm:px-6 pt-3 pb-1.5 flex items-center">
          <motion.div
            key="home-oval-bubble"
            initial={{ opacity: 0, scale: 0.94, x: -4 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.65 }}
            whileTap={{ scale: 0.92 }}
            data-motion-tap
          >
            <AnimatedLink
              to="/"
              aria-label="Home"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-100/90 hover:bg-blue-50 text-slate-800 hover:text-[#1E3A8A] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4 text-[#1E3A8A] shrink-0" />
              <span>Home</span>
            </AnimatedLink>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="relative z-30 h-16 bg-white">
        <div className="max-w-[1280px] mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
          {/* Top-Left: Mall Brand on Homepage */}
          <div className="flex items-center shrink-0 min-w-0">
            <AnimatedLink
              to="/"
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              {renderBrandName(siteSettings.mallName)}
            </AnimatedLink>
          </div>

          {/* Top-Right: Orders Link + Track Pickup Code Drawer Trigger + Bag Drawer Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <AnimatedLink
              to="/orders"
              aria-label="View Orders"
              title="Orders"
              className="h-9 px-2.5 sm:px-3.5 inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 hover:bg-blue-50 text-slate-700 hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold">Orders</span>
            </AnimatedLink>

            <button
              type="button"
              onClick={() => setTrackDrawerOpen(true)}
              aria-label="Track My Orders"
              title="Track"
              className="h-9 px-2.5 sm:px-3.5 inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 hover:bg-blue-50 text-slate-700 hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold">Track</span>
            </button>

            <button
              type="button"
              onClick={() => setBagDrawerOpen(true)}
              aria-label={`Open Catering Bag (${bagSummary.itemCount} items)`}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Bag</span>
              <span
                data-testid="bag-count"
                className="font-mono tabular-nums bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none"
              >
                {bagSummary.itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Top-Right Track Drawer — strictly shows only this device's orders, no PIN search */}
      <AnimatePresence>
        {isTrackDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => setTrackDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/45 will-change-[opacity]"
              aria-hidden="true"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 36, stiffness: 420, mass: 0.75 }}
              aria-label="Track My Orders Drawer"
              className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col will-change-transform transform-gpu"
            >
              <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Track Your Orders
                  </h2>
                  <p className="text-xs text-slate-500">
                    Orders placed on this device
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTrackDrawerOpen(false)}
                  aria-label="Close Track drawer"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {myBookings.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-7 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 mx-auto flex items-center justify-center">
                      <PackageCheck className="w-5 h-5 text-[#1E3A8A]" />
                    </div>
                    <p className="font-display text-base font-bold text-slate-900">
                      No orders on this device yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Place a booking from your bag to track your status and view your Booking Code here.
                    </p>
                    <AnimatedLink
                      to="/sections"
                      onBeforeNavigate={() => setTrackDrawerOpen(false)}
                      className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs font-semibold transition-colors"
                    >
                      Browse Menus
                    </AnimatedLink>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myBookings.map((booking) => (
                      <div
                        key={booking.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5"
                      >
                        <div className="rounded-xl bg-[#0F172A] text-white p-3.5 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                              Booking Code
                            </p>
                            <p className="font-mono text-2xl font-extrabold tracking-[0.2em] mt-0.5 tabular-nums text-white">
                              {booking.pickupCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyCode(booking.pickupCode)}
                            className="h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            {copiedCode === booking.pickupCode ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 text-sm truncate">
                              {booking.customerName}
                            </p>
                            <p className="text-slate-500 truncate">{booking.branch}</p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${getOrderStatusBadgeClass(
                              booking.status
                            )}`}
                          >
                            {getOrderStatusLabel(booking.status)}
                          </span>
                        </div>

                        <ul className="border-t border-slate-200 pt-2.5 space-y-2">
                          {booking.items.map((item, idx) => {
                            const productPath = resolveOrderProductPath(item, products);
                            const imgSrc = resolveOrderProductImage(item, products);

                            return (
                              <li
                                key={`${booking.id}-${item.productId}-${idx}`}
                                role={productPath ? 'link' : undefined}
                                tabIndex={productPath ? 0 : undefined}
                                onClick={() => openProduct(item)}
                                onKeyDown={(e) => {
                                  if (productPath && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    openProduct(item);
                                  }
                                }}
                                className={`flex items-center gap-2.5 rounded-xl p-1.5 -mx-1.5 transition-colors ${
                                  productPath ? 'cursor-pointer hover:bg-white' : ''
                                }`}
                              >
                                <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                                  <ResilientImage
                                    src={imgSrc}
                                    alt={item.name}
                                    loading="eager"
                                    compactFallback
                                    className="w-full h-full object-cover object-[50%_20%]"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-slate-800 truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    Qty {item.quantity}
                                  </p>
                                </div>
                                <span className="font-mono text-xs font-semibold text-slate-900 shrink-0">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-900">
                          <span>Counter Payable</span>
                          <span className="font-mono">{formatINR(booking.subtotal)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <AnimatedLink
                  to="/track-order"
                  onBeforeNavigate={() => setTrackDrawerOpen(false)}
                  className="w-full h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  Open Full Tracker
                </AnimatedLink>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
