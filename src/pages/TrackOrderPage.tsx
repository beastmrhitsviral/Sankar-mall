import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, CheckCircle2, Clock, Copy, Package, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildStoreWhatsAppUrl, findBookingsByQuery, formatINR } from '../lib/bookingStore';
import { BookingRecord, OrderStatus } from '../lib/types';
import { AnimatedLink } from '../components/AnimatedLink';

const STEPS: { key: OrderStatus; label: string; description: string }[] = [
  {
    key: 'Pending',
    label: 'Code Generated',
    description: 'Confirmed at Fashion Express Pickup desk',
  },
  {
    key: 'Packing',
    label: 'Packing Outfits',
    description: 'Counter staff is picking & quality-checking your sizes',
  },
  {
    key: 'Ready',
    label: 'Ready at Counter',
    description: 'Packed at Express Counter — show your 4-digit code',
  },
];

function getStepIndex(status: OrderStatus): number {
  if (status === 'Packing') return 1;
  if (status === 'Ready' || status === 'Completed') return 2;
  return 0;
}

export function TrackOrderPage() {
  const { bookings } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('id') || '';

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<BookingRecord[]>(() =>
    initialQuery ? findBookingsByQuery(initialQuery, undefined, bookings) : []
  );
  const [searched, setSearched] = useState(Boolean(initialQuery));
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (query.trim()) {
      setResults(findBookingsByQuery(query, undefined, bookings));
    }
  }, [bookings, query]);

  const runSearch = (value: string) => {
    setQuery(value);
    setSearched(true);
    setResults(findBookingsByQuery(value, undefined, bookings));
    if (value.trim()) {
      setSearchParams({ id: value.trim() });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard fallback
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#1E3A8A]">Live Express Counter Lookup</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Track Your 4-Digit Pickup Code
        </h1>
        <p className="text-sm text-slate-600">
          Enter your 4-digit Pickup Code (e.g. 4829), Pass ID (#SM-4829), or your name.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter 4-digit Pickup Code (e.g. 4829) or Customer Name"
            aria-label="4-Digit Pickup Code or Name"
            className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-300 focus:border-[#1E3A8A] text-sm font-mono outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-12 px-6 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white font-semibold text-sm transition-colors cursor-pointer shrink-0"
        >
          Check Status
        </button>
      </form>

      {/* Quick Live Pass Selectors */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 font-medium">Active counter codes:</span>
        {bookings.slice(0, 4).map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => runSearch(b.pickupCode)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#1E3A8A] font-mono text-slate-800 cursor-pointer transition-colors"
          >
            #{b.pickupCode} · {b.status}
          </button>
        ))}
      </div>

      {searched && results.length === 0 && (
        <div className="p-8 rounded-2xl border border-slate-200 bg-slate-50 text-center space-y-2">
          <p className="font-display text-lg font-semibold text-slate-900">
            No reservation found for &ldquo;{query}&rdquo;
          </p>
          <p className="text-sm text-slate-600">
            Check the 4-digit Pickup Code shown on your confirmation screen.
          </p>
        </div>
      )}

      <div className="space-y-6">
        {results.map((booking) => {
          const activeStep = getStepIndex(booking.status);
          const waHref = buildStoreWhatsAppUrl(booking);

          return (
            <div
              key={booking.id}
              className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs"
            >
              {/* Bold 4-Digit Pickup Code Banner */}
              <div className="p-5 sm:p-6 bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                    4-Digit Express Pickup Code
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="font-mono text-4xl font-extrabold tracking-[0.2em] tabular-nums">
                      {booking.pickupCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(booking.pickupCode)}
                      className="h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode === booking.pickupCode ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-blue-200 mt-1.5">
                    Show or tell this 4-digit Pickup Code at the Express Counter.
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <p className="text-sm font-bold text-white">{booking.customerName}</p>
                  <p className="text-xs text-blue-200">{booking.branch}</p>
                  <p className="text-xs text-amber-300 font-mono">{booking.pickupSlot}</p>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500">Current Status:</span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold ${
                        booking.status === 'Completed'
                          ? 'bg-slate-900 text-white'
                          : booking.status === 'Ready'
                          ? 'bg-emerald-100 text-emerald-800'
                          : booking.status === 'Packing'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {booking.status === 'Completed'
                        ? 'Completed · Handed Over'
                        : booking.status === 'Ready'
                        ? 'Packed & Ready at Counter'
                        : booking.status}
                    </span>
                  </div>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors"
                  >
                    WhatsApp Store Desk
                  </a>
                </div>

                {/* Animated 3-Step Tracker */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative">
                  {STEPS.map((step, idx) => {
                    const completed = idx <= activeStep;
                    const isCurrent = idx === activeStep;
                    const Icon =
                      idx === 0 ? Clock : idx === 1 ? Package : CheckCircle2;

                    return (
                      <motion.div
                        key={step.key}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: idx * 0.08 }}
                        className={`p-4 rounded-xl border transition-colors ${
                          isCurrent
                            ? 'border-[#1E3A8A] bg-blue-50/60'
                            : completed
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-slate-200 bg-white opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 mb-1.5">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isCurrent
                                ? 'text-[#1E3A8A]'
                                : completed
                                ? 'text-emerald-700'
                                : 'text-slate-400'
                            }`}
                          />
                          <span className="text-sm font-bold text-slate-900">
                            {step.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{step.description}</p>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Reserved Outfits ({booking.items.length})</span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      Counter Payable: {formatINR(booking.subtotal)}
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {booking.items.map((item) => (
                      <li
                        key={`${item.productId}-${item.variant}`}
                        className="py-2 flex items-center justify-between text-sm gap-2"
                      >
                        {item.slug ? (
                          <AnimatedLink
                            to={`/product/${item.slug}`}
                            className="text-slate-800 hover:text-[#1E3A8A] hover:underline truncate"
                          >
                            {item.name} (Size {item.variant}) × {item.quantity}
                          </AnimatedLink>
                        ) : (
                          <span className="text-slate-800 truncate">
                            {item.name} (Size {item.variant}) × {item.quantity}
                          </span>
                        )}
                        <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
