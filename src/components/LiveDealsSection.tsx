import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Film, Plus, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import { formatINR } from '../lib/bookingStore';
import {
  dealToReservableProduct,
  getActiveLiveDeals,
  getCountdownParts,
  pad2,
  resolveDealProductPath,
} from '../lib/dealsSync';
import { LiveDeal } from '../lib/types';
import { AnimatedLink } from './AnimatedLink';
import { ResilientImage } from './ResilientImage';

export const DealMedia = memo(function DealMedia({
  image,
  title,
  promoVideoUrl,
}: {
  image: string;
  title: string;
  promoVideoUrl?: string;
}) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const hasVideo = Boolean(promoVideoUrl) && !videoFailed;

  useEffect(() => {
    setVideoFailed(false);
    setVideoReady(false);
  }, [promoVideoUrl]);

  return (
    <div className="relative w-full h-full min-h-[124px] sm:min-h-[144px] bg-slate-100 overflow-hidden">
      <ResilientImage
        src={image}
        alt={title}
        loading="eager"
        className="w-full h-full object-cover object-[50%_20%] group-hover:scale-105 transition-transform duration-500 ease-out"
      />

      {hasVideo && (
        <>
          <video
            src={promoVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {videoReady && (
            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/85 text-amber-300 text-[9px] font-semibold">
              <Film className="w-2.5 h-2.5" />
              <span>VIDEO</span>
            </span>
          )}
        </>
      )}
    </div>
  );
});

export function CountdownBox({ value, label }: { value: string; label: string }) {
  return (
    <span className="inline-flex items-baseline gap-0.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-slate-950/90 border border-amber-400/50 text-amber-300 font-mono text-[11px] sm:text-sm font-bold leading-none tabular-nums shadow-inner overflow-hidden">
      <span className="relative inline-flex items-center justify-center min-w-[1.05rem] sm:min-w-[1.25rem] overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="inline-block will-change-transform transform-gpu"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-amber-200/85">
        {label}
      </span>
    </span>
  );
}

export function useLiveCountdownDeals() {
  const { liveDeals } = useStore();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeDeals = useMemo(
    () => getActiveLiveDeals(liveDeals, nowMs),
    [liveDeals, nowMs]
  );

  return { activeDeals, nowMs };
}

export function DealProductCard({
  deal,
  nowMs,
  cardIdx = 0,
  isAdded,
  popKey,
  onReserve,
}: {
  deal: LiveDeal;
  nowMs: number;
  cardIdx?: number;
  isAdded: boolean;
  popKey: number;
  onReserve: (deal: LiveDeal) => void;
}) {
  const { products } = useStore();
  const { animatedNavigate } = useMotionNav();
  const cd = getCountdownParts(deal.endsAt, nowMs);
  const hasMrpSavings = deal.originalMrp > deal.offerPrice;
  const linkedProduct = useMemo(
    () => (deal.linkedProductId ? products.find((p) => p.id === deal.linkedProductId) : undefined),
    [deal.linkedProductId, products]
  );
  const productUrl = useMemo(
    () => resolveDealProductPath(deal, products),
    [deal, products]
  );

  const handleDealCardClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    animatedNavigate(productUrl);
  };

  return (
    <motion.article
      onClick={handleDealCardClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: Math.min(cardIdx * 0.05, 0.14),
        ease: [0.16, 1, 0.3, 1],
      }}
      className="relative group rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-amber-300/80 transition-[box-shadow,border-color] duration-200 overflow-hidden grid grid-cols-12 items-stretch cursor-pointer"
    >
      <AnimatedLink
        to={productUrl}
        aria-label={`View ${deal.title}`}
        className="col-span-4 sm:col-span-5 relative overflow-hidden block"
      >
        <DealMedia
          image={deal.image}
          title={deal.title}
          promoVideoUrl={deal.promoVideoUrl}
        />
      </AnimatedLink>

      <div className="col-span-8 sm:col-span-7 p-3 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
        <div className="space-y-1.5">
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

          <h3 className="font-display text-xs sm:text-base font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors leading-snug line-clamp-2">
            <AnimatedLink to={productUrl} className="focus:outline-none">
              {deal.title}
            </AnimatedLink>
          </h3>

          {(linkedProduct?.brand || linkedProduct?.unit) && (
            <p className="text-[11px] text-slate-500 truncate">
              {linkedProduct?.brand ? (
                <span className="font-medium text-slate-600">{linkedProduct.brand}</span>
              ) : null}
              {linkedProduct?.brand && linkedProduct?.unit ? ' · ' : null}
              {linkedProduct?.unit ? <span>{linkedProduct.unit}</span> : null}
            </p>
          )}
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

          <div
            className="relative z-10 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatePresence>
              {isAdded && (
                <motion.span
                  key={`pop-${popKey}`}
                  initial={{ opacity: 0, y: 4, scale: 0.85 }}
                  animate={{ opacity: 1, y: -16, scale: 1 }}
                  exit={{ opacity: 0, y: -26, scale: 0.9 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute -top-2 right-0 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm whitespace-nowrap z-10"
                >
                  +1 Added!
                </motion.span>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onReserve(deal);
              }}
              aria-label={`Add ${deal.title} to cart`}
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
                  <span className="relative">Added</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 relative" />
                  <span className="relative">Add to Cart</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function LiveDealsTopBar({
  onSelectBar,
  className = '',
}: {
  onSelectBar?: () => void;
  className?: string;
}) {
  const { activeDeals, nowMs } = useLiveCountdownDeals();
  const [tickerIndex, setTickerIndex] = useState(0);

  useEffect(() => {
    if (activeDeals.length <= 1) return;
    const timer = window.setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % activeDeals.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activeDeals.length]);

  useEffect(() => {
    if (tickerIndex >= activeDeals.length) {
      setTickerIndex(0);
    }
  }, [tickerIndex, activeDeals.length]);

  if (activeDeals.length === 0) {
    return null;
  }

  const tickerDeal = activeDeals[tickerIndex] || activeDeals[0];
  const tickerCountdown = getCountdownParts(tickerDeal.endsAt, nowMs);
  const positioningClass = className.includes('absolute') || className.includes('fixed') || className.includes('sticky')
    ? ''
    : 'relative';

  return (
    <div
      data-testid="live-deals-top-bar"
      className={`max-w-[1280px] mx-auto px-3.5 sm:px-6 ${positioningClass} z-30 ${className}`}
    >
      <motion.button
        type="button"
        onClick={onSelectBar}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        aria-label={`Live Deals active: ${tickerDeal.title} — tap to view deal offers`}
        className="w-full md:max-w-3xl md:mx-auto relative overflow-hidden rounded-2xl sm:rounded-full bg-gradient-to-r from-[#0B173D] via-[#1E3A8A] to-[#0B173D] border border-amber-400/55 shadow-md shadow-blue-950/25 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 sm:gap-3 text-white text-left cursor-pointer hover:border-amber-300 transition-colors"
      >
        <div
          aria-hidden="true"
          className="deal-shimmer-layer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/25 to-transparent"
        />

        <div className="relative flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <motion.span
            animate={{ scale: [1, 1.15, 1], opacity: [1, 0.85, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400 text-slate-950 shrink-0 will-change-transform"
          >
            <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
          </motion.span>
          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-display text-[10px] sm:text-xs font-extrabold tracking-wide text-amber-300 uppercase whitespace-nowrap">
                LIVE DEALS
              </span>
              {activeDeals.length > 1 && (
                <span className="text-[10px] text-blue-200/90 font-semibold whitespace-nowrap">
                  ({tickerIndex + 1}/{activeDeals.length})
                </span>
              )}
            </div>
            <span className="hidden sm:inline text-blue-200/70 shrink-0">•</span>
            <span
              data-testid="live-deals-top-bar-title"
              className="text-[11px] sm:text-xs font-semibold text-white truncate"
            >
              {tickerDeal.title}
            </span>
            {tickerDeal.badgeText && (
              <span className="hidden md:inline-block px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-[10px] font-bold text-amber-200 whitespace-nowrap shrink-0">
                {tickerDeal.badgeText}
              </span>
            )}
          </div>
        </div>

        <div className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden lg:inline-flex items-center gap-1 text-xs font-semibold text-blue-100">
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
      </motion.button>
    </div>
  );
}

export function LiveDealsSection({ className = '' }: { className?: string }) {
  const { products, addToBag } = useStore();
  const { activeDeals, nowMs } = useLiveCountdownDeals();
  const [pageIndex, setPageIndex] = useState(0);
  const [addedDealId, setAddedDealId] = useState<string | null>(null);
  const [popKey, setPopKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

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

  const isSingleDealOnly = activeDeals.length === 1;

  const handleReserveDeal = (deal: LiveDeal) => {
    const reservable = dealToReservableProduct(deal, products);
    const chosenSize = deal.dealSize || reservable.variants[0] || reservable.unit;
    addToBag(
      reservable,
      chosenSize,
      1,
      deal.offerPrice,
      Math.max(deal.offerPrice, deal.originalMrp)
    );
    setAddedDealId(deal.id);
    setPopKey((k) => k + 1);
    window.setTimeout(() => {
      setAddedDealId((cur) => (cur === deal.id ? null : cur));
    }, 1500);
  };

  return (
    <section
      aria-label="Deal Is Live"
      className={`max-w-[1280px] mx-auto px-4 sm:px-6 space-y-3 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Bar inside deal products written DEAL IS LIVE! */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] border border-amber-400/50 px-3.5 sm:px-5 py-2 flex items-center justify-between gap-2 text-white shadow-sm"
      >
        <div
          aria-hidden="true"
          className="deal-shimmer-layer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent"
        />
        <div className="relative flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 fill-current shrink-0" />
          <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-amber-300 uppercase whitespace-nowrap">
            DEAL IS LIVE!
          </span>
        </div>

        <AnimatedLink
          to="/live-deals"
          className="relative inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-amber-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <span className="sm:hidden">All Deals</span>
          <span className="hidden sm:inline">View All Live Deals</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </AnimatedLink>
      </motion.div>

      {/* Horizontal Split Deal Cards */}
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
          transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.78 }}
          className="flex will-change-transform transform-gpu"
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
              {pair.map((deal, cardIdx) => (
                <DealProductCard
                  key={`${slideIdx}-${deal.id}`}
                  deal={deal}
                  nowMs={nowMs}
                  cardIdx={cardIdx}
                  isAdded={addedDealId === deal.id}
                  popKey={popKey}
                  onReserve={handleReserveDeal}
                />
              ))}
            </div>
          ))}
        </motion.div>
      </div>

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
                className={`h-1.5 sm:h-2 rounded-full transition-[width,background-color] duration-200 ease-out cursor-pointer ${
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
