import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Home, PackageCheck, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { findBookingsByQuery, formatINR } from '../lib/bookingStore';
import { AnimatedLink } from './AnimatedLink';

function renderBrandName(mallName: string) {
  const parts = mallName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return <span className="text-[#1E3A8A]">{parts[0] || 'Shankar'}</span>;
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
  const {
    bagSummary,
    setBagDrawerOpen,
    siteSettings,
    lastCreatedPass,
    bookings,
  } = useStore();
  const isHome = pathname === '/';
  const [isTrackDrawerOpen, setTrackDrawerOpen] = useState(false);
  const [trackCodeQuery, setTrackCodeQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    setTrackDrawerOpen(false);
  }, [pathname]);

  const drawerRecord = useMemo(() => {
    if (trackCodeQuery.trim()) {
      const hits = findBookingsByQuery(trackCodeQuery, undefined, bookings);
      return hits[0] ?? null;
    }
    return lastCreatedPass ?? bookings[0] ?? null;
  }, [bookings, lastCreatedPass, trackCodeQuery]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard blocked in some headless/iframe contexts; still display feedback
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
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

          {/* Top-Right: Track Pickup Code Drawer Trigger + Bag Drawer Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTrackDrawerOpen(true)}
              aria-label="Track 4-Digit Pickup Code"
              title="Track 4-Digit Pickup Code"
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-full bg-slate-100/90 hover:bg-blue-50 text-slate-700 hover:text-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold">Track</span>
            </button>

            <button
              type="button"
              onClick={() => setBagDrawerOpen(true)}
              aria-label={`Open Pickup Bag (${bagSummary.itemCount} items)`}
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

      {/* Top-Right Track Pickup Code Drawer */}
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
              aria-label="Track 4-Digit Pickup Code Drawer"
              className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col will-change-transform transform-gpu"
            >
              <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Express Pickup Code
                  </h2>
                  <p className="text-xs text-slate-500">
                    Check counter packing status by 4-digit code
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

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={trackCodeQuery}
                    onChange={(e) => setTrackCodeQuery(e.target.value)}
                    placeholder="Enter 4-digit Pickup Code (e.g. 4829)"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>

                {drawerRecord ? (
                  <div className="rounded-2xl border-2 border-[#1E3A8A]/20 bg-slate-50/70 p-4 space-y-4">
                    <div className="rounded-xl bg-[#0F172A] text-white p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                          4-Digit Pickup Code
                        </p>
                        <p className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.2em] mt-1 tabular-nums text-white">
                          {drawerRecord.pickupCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(drawerRecord.pickupCode)}
                        className="h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedCode === drawerRecord.pickupCode ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs font-medium text-[#1E3A8A] bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                      Show or tell this 4-digit Pickup Code at the Express Counter.
                    </p>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">
                          {drawerRecord.customerName}
                        </p>
                        <p className="text-slate-500">{drawerRecord.branch}</p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          drawerRecord.status === 'Completed'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : drawerRecord.status === 'Ready'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : drawerRecord.status === 'Packing'
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-blue-100 text-blue-800 border-blue-200'
                        }`}
                      >
                        {drawerRecord.status}
                      </span>
                    </div>

                    <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                      {drawerRecord.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.variant}`}
                          className="flex items-center justify-between gap-2"
                        >
                          {item.slug ? (
                            <AnimatedLink
                              to={`/product/${item.slug}`}
                              onBeforeNavigate={() => setTrackDrawerOpen(false)}
                              className="text-slate-700 hover:text-[#1E3A8A] hover:underline truncate"
                            >
                              {item.name} ({item.variant}) × {item.quantity}
                            </AnimatedLink>
                          ) : (
                            <span className="text-slate-700 truncate">
                              {item.name} ({item.variant}) × {item.quantity}
                            </span>
                          )}
                          <span className="font-mono font-semibold text-slate-900 shrink-0">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-semibold text-slate-900">
                        <span>Counter Payable</span>
                        <span className="font-mono">{formatINR(drawerRecord.subtotal)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500">
                    No reservation found for &ldquo;{trackCodeQuery}&rdquo;.
                  </div>
                )}

                <AnimatedLink
                  to="/track-order"
                  onBeforeNavigate={() => setTrackDrawerOpen(false)}
                  className="block w-full h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  Open Full Pickup Tracker
                </AnimatedLink>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
