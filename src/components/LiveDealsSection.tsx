import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Clock, Film, Plus, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';
import {
  dealToReservableProduct,
  getActiveLiveDeals,
  getCountdownParts,
  pad2,
} from '../lib/dealsSync';
import { LiveDeal } from '../lib/types';
import { ResilientImage } from './ResilientImage';

function DealMedia({ deal }: { deal: LiveDeal }) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const hasVideo = Boolean(deal.promoVideoUrl) && !videoFailed;

  useEffect(() => {
    setVideoFailed(false);
    setVideoReady(false);
  }, [deal.promoVideoUrl]);

  return (
    <div className="relative w-full h-full min-h-[112px] sm:min-h-[136px] bg-slate-100 overflow-hidden">
      <ResilientImage
        src={deal.image}
        alt={deal.title}
        loading="eager"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
      />

      {hasVideo && (
        <>
          <video
            src={deal.promoVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-500 ease-out ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {videoReady && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-amber-300 text-[9px] font-semibold backdrop-blur-xs">
              <Film className="w-2.5 h-2.5" />
              <span>VIDEO</span>
            </span>
          )}
        </>
      )}
    </div>
  );
}

function CountdownBox({ value, label }: { value: string; label: string }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-slate-950/85 border border-amber-400/45 text-amber-300 font-mono text-[11px] sm:text-sm font-bold tabular-nums shadow-inner overflow-hidden">
      <span className="relative inline-block min-w-[1.05rem] sm:min-w-[1.25rem] text-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -7 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block will-change-transform"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-amber-200/80">
        {label}
      </span>
    </span>
  );
}

export function LiveDealsSection({ className = '' }: { className?: string }) {
  const { liveDeals, products, addToBag } = useStore();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pageIndex, setPageIndex] = useState(0);
  const [addedDealId, setAddedDealId] = useState<string | null>(null);
  const [popKey, setPopKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeDeals = useMemo(
    () => getActiveLiveDeals(liveDeals, nowMs),
    [liveDeals, nowMs]
  );

  // Build balanced 2-card slides (wrapping cleanly for >=3 deals so no slide is half-empty)
  const slides = useMemo(() => {
    if (activeDeals.length === 0) return [];
    if (activeDeals.length === 1) return [[activeDeals[0]]];
    if (activeDeals.length === 2) return [[activeDeals[0], activeDeals[1]]];
    return activeDeals.map((_, idx) => [
      activeDeals[idx],
      activeDeals[(idx + 1) % activeDeals.length],
    ]);
  }, [activeDeals]);

  useEffect(() => {
    if (pageIndex >= slides.length) {
      setPageIndex(0);
    }
  }, [pageIndex, slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setPageIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  if (activeDeals.length === 0) {
    return null;
  }

  const tickerDeal = slides[pageIndex]?.[0] || activeDeals[0];
  const tickerCountdown = getCountdownParts(tickerDeal.endsAt, nowMs);
  const isSingleDealOnly = activeDeals.length === 1;

  const handleReserveDeal = (deal: LiveDeal) => {
    const reservable = dealToReservableProduct(deal, products);
    addToBag(reservable, reservable.variants[0] || reservable.unit, 1);
    setAddedDealId(deal.id);
    setPopKey((k) => k + 1);
    window.setTimeout(() => {
      setAddedDealId((cur) => (cur === deal.id ? null : cur));
    }, 1500);
  };

  return (
    <section
      aria-label="Live Flash Deals"
      className={`max-w-[1280px] mx-auto px-4 sm:px-6 space-y-3 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Floating Navy & Gold Ticker Strip — sleek single-line on mobile & desktop */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl sm:rounded-full bg-gradient-to-r from-[#0B173D] via-[#1E3A8A] to-[#0B173D] border border-amber-400/55 shadow-md shadow-blue-950/15 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-white"
      >
        <div
          aria-hidden="true"
          className="deal-shimmer-layer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/25 to-transparent"
        />

        <div className="relative flex items-center gap-1.5 sm:gap-2 min-w-0">
          <motion.span
            animate={{ scale: [1, 1.15, 1], opacity: [1, 0.85, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400 text-slate-950 shrink-0 will-change-transform"
          >
            <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
          </motion.span>
          <span className="font-display text-[11px] sm:text-sm font-extrabold tracking-wide text-amber-300 uppercase whitespace-nowrap truncate">
            LIVE FLASH DEALS
          </span>
          <span className="hidden md:inline text-blue-200/80">•</span>
          <span className="hidden md:inline text-xs font-medium text-blue-100 truncate">
            {activeDeals.length} active {activeDeals.length === 1 ? 'offer' : 'offers'} ready for Express Pickup
          </span>
        </div>

        <div className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-blue-100">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>Ends in</span>
          </span>

          <div className="flex items-center gap-0.5 sm:gap-1">
            {tickerCountdown.hasDays && (
              <>
                <CountdownBox value={pad2(tickerCountdown.days)} label="d" />
                <span className="text-amber-300/70 font-mono text-[10px] sm:text-xs">:</span>
              </>
            )}
            <CountdownBox value={pad2(tickerCountdown.hours)} label="h" />
            <span className="text-amber-300/70 font-mono text-[10px] sm:text-xs">:</span>
            <CountdownBox value={pad2(tickerCountdown.minutes)} label="m" />
            <span className="text-amber-300/70 font-mono text-[10px] sm:text-xs">:</span>
            <CountdownBox value={pad2(tickerCountdown.seconds)} label="s" />
          </div>
        </div>
      </motion.div>

      {/* Compact Horizontal Split Deal Cards (2-Column on Desktop/Tablet, Clean Split Row on Mobile) */}
      <div
        className="relative overflow-hidden"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || slides.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 42) {
            setPageIndex((prev) =>
              delta < 0
                ? (prev + 1) % slides.length
                : (prev - 1 + slides.length) % slides.length
            );
          }
        }}
      >
        <motion.div
          animate={{ x: `-${pageIndex * 100}%` }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          className="flex will-change-transform"
        >
          {slides.map((pair, slideIdx) => (
            <div
              key={slideIdx}
              className={`w-full shrink-0 grid gap-3 sm:gap-4 ${
                isSingleDealOnly
                  ? 'grid-cols-1 max-w-2xl mx-auto'
                  : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {pair.map((deal, cardIdx) => {
                const cd = getCountdownParts(deal.endsAt, nowMs);
                const isAdded = addedDealId === deal.id;
                const hasMrpSavings = deal.originalMrp > deal.offerPrice;

                return (
                  <motion.article
                    key={`${slideIdx}-${deal.id}`}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.34,
                      delay: Math.min(cardIdx * 0.08, 0.2),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-amber-300/80 transition-all overflow-hidden grid grid-cols-12 items-stretch"
                  >
                    <div className="col-span-4 sm:col-span-5 relative overflow-hidden">
                      <DealMedia deal={deal} />
                    </div>

                    <div className="col-span-8 sm:col-span-7 p-3 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="deal-badge-glow relative overflow-hidden inline-flex items-center px-2 py-0.5 rounded-full bg-[#F59E0B] text-slate-950 font-bold text-[10px] sm:text-[11px] tracking-wide uppercase">
                            <span
                              aria-hidden="true"
                              className="deal-shimmer-layer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                            />
                            <span className="relative">{deal.badgeText}</span>
                          </span>

                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-[10px] sm:text-[11px] font-mono font-semibold text-[#1E3A8A] tabular-nums">
                            {cd.hasDays
                              ? `${pad2(cd.days)}d:${pad2(cd.hours)}h:${pad2(cd.minutes)}m:${pad2(cd.seconds)}s`
                              : `${pad2(cd.hours)}h:${pad2(cd.minutes)}m:${pad2(cd.seconds)}s`}
                          </span>
                        </div>

                        <h3 className="font-display text-xs sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">
                          {deal.title}
                        </h3>
                      </div>

                      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-mono text-base sm:text-xl font-extrabold text-slate-900 tabular-nums">
                            {formatINR(deal.offerPrice)}
                          </span>
                          {hasMrpSavings && (
                            <span className="font-mono text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
                              {formatINR(deal.originalMrp)}
                            </span>
                          )}
                        </div>

                        <div className="relative shrink-0">
                          <AnimatePresence>
                            {isAdded && (
                              <motion.span
                                key={`pop-${popKey}`}
                                initial={{ opacity: 0, y: 4, scale: 0.85 }}
                                animate={{ opacity: 1, y: -16, scale: 1 }}
                                exit={{ opacity: 0, y: -26, scale: 0.9 }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className="pointer-events-none absolute -top-2 right-0 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm whitespace-nowrap z-10"
                              >
                                +1 Reserved!
                              </motion.span>
                            )}
                          </AnimatePresence>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                            onClick={() => handleReserveDeal(deal)}
                            className={`relative overflow-hidden inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isAdded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#1E3A8A] hover:bg-[#172E6E] text-white reserve-deal-pulse'
                            }`}
                          >
                            {!isAdded && (
                              <span
                                aria-hidden="true"
                                className="deal-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                              />
                            )}
                            {isAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5 relative" />
                                <span className="relative">Reserved</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5 relative" />
                                <span className="relative">Reserve</span>
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Carousel Controls & Indicator Dots when >2 active deals */}
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-3 pt-0.5">
          <button
            type="button"
            aria-label="Previous live deals"
            onClick={() =>
              setPageIndex((prev) => (prev - 1 + slides.length) % slides.length)
            }
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Show deal slide ${idx + 1}`}
                onClick={() => setPageIndex(idx)}
                className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                  idx === pageIndex ? 'w-5 sm:w-6 bg-[#1E3A8A]' : 'w-1.5 sm:w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            aria-label="Next live deals"
            onClick={() => setPageIndex((prev) => (prev + 1) % slides.length)}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
