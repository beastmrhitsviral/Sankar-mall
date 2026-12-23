import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Clock, Flame, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SECTIONS } from '../lib/catalog';
import {
  dealToReservableProduct,
  getCountdownParts,
  pad2,
} from '../lib/dealsSync';
import { LiveDeal, SectionSlug } from '../lib/types';
import { AnimatedLink } from '../components/AnimatedLink';
import {
  CountdownBox,
  DealProductCard,
  useLiveCountdownDeals,
} from '../components/LiveDealsSection';

export function LiveDealsPage() {
  const { products, addToBag, siteSettings } = useStore();
  const { activeDeals, nowMs } = useLiveCountdownDeals();
  const [selectedSection, setSelectedSection] = useState<'all' | SectionSlug>('all');
  const [addedDealId, setAddedDealId] = useState<string | null>(null);
  const [popKey, setPopKey] = useState(0);

  const availableSections = useMemo(() => {
    const slugs = new Set(activeDeals.map((d) => d.linkedSectionSlug));
    return SECTIONS.filter((s) => slugs.has(s.slug));
  }, [activeDeals]);

  const filteredDeals = useMemo(() => {
    if (selectedSection === 'all') return activeDeals;
    return activeDeals.filter((d) => d.linkedSectionSlug === selectedSection);
  }, [activeDeals, selectedSection]);

  const soonestDeal = activeDeals[0];
  const soonestCountdown = soonestDeal
    ? getCountdownParts(soonestDeal.endsAt, nowMs)
    : null;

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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 sm:space-y-8">
      {/* Live Deals Hero Banner Bar */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B173D] via-[#1E3A8A] to-[#0B173D] border border-amber-400/50 p-5 sm:p-7 text-white shadow-md"
      >
        <div
          aria-hidden="true"
          className="deal-shimmer-layer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent"
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2">
              <motion.span
                animate={{ scale: [1, 1.15, 1], opacity: [1, 0.85, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-slate-950 shrink-0"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
              </motion.span>
              <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-amber-300 uppercase">
                LIVE FLASH DEALS · {siteSettings.mallName}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {activeDeals.length > 0
                ? `${activeDeals.length} Live Catering Feast ${activeDeals.length === 1 ? 'Offer' : 'Offers'}`
                : 'Live Feast Deals'}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
              Tap any deal card to inspect full menu details, or tap Add to Cart to lock flash catering pricing with your 4-digit Booking Code.
            </p>
          </div>

          {soonestCountdown && (
            <div className="shrink-0 rounded-xl bg-slate-950/60 border border-amber-400/35 px-4 py-3 flex flex-col items-start md:items-end gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                <Clock className="w-3.5 h-3.5" />
                <span>Next Offer Ends In</span>
              </span>
              <div className="flex items-center gap-1">
                {soonestCountdown.hasDays && (
                  <>
                    <CountdownBox value={pad2(soonestCountdown.days)} label="d" />
                    <span className="text-amber-300/70 font-mono text-xs">:</span>
                  </>
                )}
                <CountdownBox value={pad2(soonestCountdown.hours)} label="h" />
                <span className="text-amber-300/70 font-mono text-xs">:</span>
                <CountdownBox value={pad2(soonestCountdown.minutes)} label="m" />
                <span className="text-amber-300/70 font-mono text-xs">:</span>
                <CountdownBox value={pad2(soonestCountdown.seconds)} label="s" />
              </div>
            </div>
          )}
        </div>
      </motion.section>

      {/* Section Filter Pills when active deals span 2+ catering categories */}
      {availableSections.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSection('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedSection === 'all'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({activeDeals.length})
          </button>
          {availableSections.map((sec) => (
            <button
              key={sec.slug}
              type="button"
              onClick={() => setSelectedSection(sec.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedSection === sec.slug
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sec.name}
            </button>
          ))}
        </div>
      )}

      {/* Only Live Deals Grid / Empty State */}
      {filteredDeals.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 py-14 px-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-slate-900">
              No flash deals are active right now
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              New live feast offers are published from the {siteSettings.mallName} Manager Portal. Explore all catering menus in the meantime.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <AnimatedLink
              to="/sections"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold transition-colors"
            >
              <span>Browse Catering Menus</span>
              <ArrowRight className="w-4 h-4" />
            </AnimatedLink>
            <AnimatedLink
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
            >
              <span>Back to Home</span>
            </AnimatedLink>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-display text-sm font-extrabold tracking-wide text-[#1E3A8A] uppercase">
                DEAL IS LIVE!
              </span>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Showing {filteredDeals.length} active {filteredDeals.length === 1 ? 'deal' : 'deals'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filteredDeals.map((deal, idx) => (
              <DealProductCard
                key={deal.id}
                deal={deal}
                nowMs={nowMs}
                cardIdx={idx}
                isAdded={addedDealId === deal.id}
                popKey={popKey}
                onReserve={handleReserveDeal}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
