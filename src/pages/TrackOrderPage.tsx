import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, CheckCircle2, Copy, PackageCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import {
  buildStoreWhatsAppUrl,
  formatINR,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { resolveOrderProductImage, resolveOrderProductPath } from '../lib/ordersView';
import { BagItem, OrderStatus } from '../lib/types';
import { AnimatedLink } from '../components/AnimatedLink';
import { ResilientImage } from '../components/ResilientImage';

const TRACK_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'Pending', label: 'Order Placed' },
  { key: 'Packing', label: 'Order Packed' },
  { key: 'Ready', label: 'Ready to Pick Up' },
];

function getStepIndex(status: OrderStatus): number {
  if (status === 'Packing') return 1;
  if (status === 'Ready' || status === 'Completed') return 2;
  return 0;
}

export function TrackOrderPage() {
  const { myBookings, products } = useStore();
  const { animatedNavigate } = useMotionNav();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusCode = (searchParams.get('id') || '').replace(/[^\d]/g, '');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const visibleBookings = useMemo(() => {
    if (!focusCode) return myBookings;
    const matched = myBookings.filter((b) => b.pickupCode === focusCode);
    return matched.length > 0 ? matched : myBookings;
  }, [focusCode, myBookings]);

  const isFiltered =
    Boolean(focusCode) &&
    myBookings.length > 1 &&
    visibleBookings.length < myBookings.length;

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard fallback
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const openProduct = (item: BagItem) => {
    const productPath = resolveOrderProductPath(item, products);
    if (productPath) {
      animatedNavigate(productPath);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#1E3A8A]">Live Order Status</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Track Your Order
          </h1>
          <p className="text-sm text-slate-600">
            Live progress for orders placed on this device.
          </p>
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:border-[#1E3A8A] text-xs font-semibold text-slate-700 hover:text-[#1E3A8A] cursor-pointer transition-colors"
          >
            Show All My Orders ({myBookings.length})
          </button>
        )}
      </div>

      {visibleBookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 mx-auto flex items-center justify-center">
            <PackageCheck className="w-6 h-6 text-[#1E3A8A]" />
          </div>
          <p className="font-display text-xl font-bold text-slate-900">
            No orders on this device yet
          </p>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            When you place an order from your bag, its Pickup PIN and live tracking progress will appear here.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <AnimatedLink
              to="/sections"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold transition-colors"
            >
              Browse Clothing
            </AnimatedLink>
            <AnimatedLink
              to="/orders"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
            >
              View Orders
            </AnimatedLink>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleBookings.map((booking) => {
            const activeStep = getStepIndex(booking.status);
            const progressPercent = activeStep === 0 ? 0 : activeStep === 1 ? 50 : 100;
            const waHref = buildStoreWhatsAppUrl(booking);
            const statusLabel = getOrderStatusLabel(booking.status);
            const isCompleted = booking.status === 'Completed';

            return (
              <div
                key={booking.id}
                className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs"
              >
                {/* Clean Status Header */}
                <div className="p-5 sm:p-6 bg-[#0F172A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          isCompleted
                            ? 'bg-emerald-500 text-white'
                            : booking.status === 'Ready'
                            ? 'bg-emerald-400 text-slate-950'
                            : booking.status === 'Packing'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-blue-400 text-slate-950'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{statusLabel}</span>
                      </span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                      {booking.customerName}
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-200">
                      {booking.branch} · {booking.pickupSlot}
                    </p>
                  </div>

                  {/* Pickup PIN Display */}
                  <div className="flex items-center gap-3 bg-white/10 border border-white/15 rounded-xl px-4 py-3 shrink-0 self-start sm:self-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">
                        Pickup PIN
                      </p>
                      <p className="font-mono text-2xl font-bold tracking-[0.18em] text-amber-300 tabular-nums leading-tight mt-0.5">
                        {booking.pickupCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(booking.pickupCode)}
                      className="h-8 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {copiedCode === booking.pickupCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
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
                </div>

                <div className="p-5 sm:p-6 space-y-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-800">
                      {isCompleted
                        ? 'Your order is completed and handed over. Thank you for shopping with us!'
                        : booking.status === 'Ready'
                        ? 'Your outfits are ready to pick up at the Express Counter.'
                        : booking.status === 'Packing'
                        ? 'Your order is packed and getting finalized for pickup.'
                        : 'Your order is placed and waiting to be packed.'}
                    </p>

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      WhatsApp Store Desk
                    </a>
                  </div>

                  {/* 3-Ball Line Tracker: Order Placed -> Order Packed -> Ready to Pick Up */}
                  <div
                    className="py-3 px-2 sm:px-6"
                    aria-label="Order tracking progress"
                    data-testid="track-progress-line"
                  >
                    <div className="relative">
                      {/* Horizontal connecting track between ball 1 and ball 3 centers */}
                      <div className="absolute top-[15px] left-[16.666%] right-[16.666%] h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: progressPercent / 100 }}
                          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                          className={`h-full origin-left rounded-full ${
                            activeStep >= 2 ? 'bg-emerald-500' : 'bg-[#1E3A8A]'
                          }`}
                        />
                      </div>

                      {/* 3 evenly spaced circular ball stops */}
                      <div className="relative z-10 grid grid-cols-3">
                        {TRACK_STEPS.map((step, idx) => {
                          const isReached = idx <= activeStep;
                          const isCurrent = !isCompleted && idx === activeStep;
                          const isFinalDone = activeStep === 2 && idx === 2;

                          return (
                            <div
                              key={step.key}
                              className="flex flex-col items-center text-center gap-2.5 px-1"
                            >
                              <motion.div
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 380,
                                  damping: 26,
                                  delay: idx * 0.08,
                                }}
                                aria-current={isCurrent ? 'step' : undefined}
                                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                                  isFinalDone || (isCompleted && isReached)
                                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200'
                                    : isReached
                                    ? isCurrent
                                      ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white ring-4 ring-blue-100'
                                      : 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                                    : 'bg-white border-slate-300 text-slate-300'
                                }`}
                              >
                                {isReached ? (
                                  <Check className="w-4 h-4 stroke-[2.8]" />
                                ) : (
                                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                                )}
                              </motion.div>

                              <span
                                className={`text-[11px] sm:text-sm font-bold leading-tight whitespace-nowrap ${
                                  isReached ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Ordered Products — tapping anywhere on a product opens its page */}
                  <div className="border-t border-slate-100 pt-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>Reserved Outfits ({booking.items.length})</span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        Counter Payable: {formatINR(booking.subtotal)}
                      </span>
                    </div>
                    <ul className="space-y-2">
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
                            className={`p-2.5 rounded-xl border border-slate-200 flex items-center gap-3 transition-colors ${
                              productPath
                                ? 'cursor-pointer hover:border-[#1E3A8A]/50 hover:bg-blue-50/20'
                                : ''
                            }`}
                          >
                            <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <ResilientImage
                                src={imgSrc}
                                alt={item.name}
                                loading="eager"
                                compactFallback
                                className="w-full h-full object-cover object-[50%_20%]"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {item.brand} · Qty {item.quantity}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
