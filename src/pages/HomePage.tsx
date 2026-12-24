import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, Clock, Flame, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { HERO_IMAGE, SECTIONS } from '../lib/catalog';
import {
  HERO_IMAGE_MAX_RETRIES,
  HERO_RETRY_DELAYS_MS,
  buildHeroRetryUrl,
  warmHeroImage,
} from '../lib/heroImage';
import { AnimatedLink } from '../components/AnimatedLink';
import { LiveDealsSection, LiveDealsTopBar } from '../components/LiveDealsSection';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { SteamPlume, SteamingCateringHeadline } from '../components/SteamingCateringHeadline';

const HERO_LEFT_CATERING = '/assets/images/catering_left_handi.jpg';
const HERO_RIGHT_CATERING = '/assets/images/catering_right_tandoor.jpg';

const SIDE_DISH_MASK = {
  WebkitMaskImage:
    'radial-gradient(ellipse 68% 66% at 50% 60%, #000 50%, rgba(0,0,0,0.68) 68%, transparent 94%)',
  maskImage:
    'radial-gradient(ellipse 68% 66% at 50% 60%, #000 50%, rgba(0,0,0,0.68) 68%, transparent 94%)',
} as const;

export function HomePage() {
  const { products, siteSettings, liveDeals } = useStore();
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 768px)').matches
      : false
  );
  const [heroRetryAttempt, setHeroRetryAttempt] = useState(0);
  const heroRetryTimerRef = useRef<number | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const heroSrc = buildHeroRetryUrl(HERO_IMAGE, heroRetryAttempt);

  useEffect(() => {
    warmHeroImage(HERO_IMAGE);
    warmHeroImage(HERO_LEFT_CATERING);
    warmHeroImage(HERO_RIGHT_CATERING);
  }, []);

  useEffect(() => {
    const clearTimer = () => {
      if (heroRetryTimerRef.current !== null) {
        window.clearTimeout(heroRetryTimerRef.current);
        heroRetryTimerRef.current = null;
      }
    };
    const handleOnline = () => {
      const img = heroImgRef.current;
      if (!img || !img.complete || img.naturalWidth === 0) {
        setHeroRetryAttempt((prev) => prev + 1);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      clearTimer();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleHeroError = useCallback(() => {
    if (heroRetryAttempt >= HERO_IMAGE_MAX_RETRIES) return;
    const delay =
      HERO_RETRY_DELAYS_MS[heroRetryAttempt] ?? HERO_RETRY_DELAYS_MS[HERO_RETRY_DELAYS_MS.length - 1];
    if (heroRetryTimerRef.current !== null) {
      window.clearTimeout(heroRetryTimerRef.current);
    }
    heroRetryTimerRef.current = window.setTimeout(() => {
      heroRetryTimerRef.current = null;
      setHeroRetryAttempt((prev) => prev + 1);
    }, delay);
  }, [heroRetryAttempt]);

  const handleHeroLoad = useCallback(() => {
    if (heroRetryTimerRef.current !== null) {
      window.clearTimeout(heroRetryTimerRef.current);
      heroRetryTimerRef.current = null;
    }
    warmHeroImage(HERO_IMAGE);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Smooth spring-damped scroll parallax on both phone and PC/tablet
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 140,
    damping: 26,
    mass: 0.2,
  });
  const heroY = useTransform(smoothScrollY, [0, 520], [0, isDesktop ? 38 : 42]);
  const heroScale = useTransform(smoothScrollY, [0, 520], [1, isDesktop ? 1.09 : 1.18]);
  const heroContentY = useTransform(smoothScrollY, [0, 520], [0, isDesktop ? -22 : -20]);

  // Pick 4 trending catering packages from distinct categories for a crisp showcase
  const trendingProducts = useMemo(() => {
    const allTrending = products.filter((p) => p.trending);
    const picked: typeof allTrending = [];
    const seenSections = new Set<string>();
    for (const p of allTrending) {
      if (!seenSections.has(p.sectionSlug) && picked.length < 4) {
        picked.push(p);
        seenSections.add(p.sectionSlug);
      }
    }
    return picked.length >= 4 ? picked : allTrending.slice(0, 4);
  }, [products]);

  const hasActiveDeals = useMemo(
    () => liveDeals.some((d) => d.active && !d.deleted && d.endsAt > Date.now()),
    [liveDeals]
  );

  const scrollToFlashDeals = () => {
    const el = document.getElementById('live-flash-deals');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="pb-24 md:pb-16">
      {/* 1. Hero Banner — Grand wedding & party catering banquet backdrop */}
      <div className="md:max-w-[1280px] md:mx-auto md:px-6 md:pt-3">
        <section className="relative isolate overflow-hidden bg-[#140a06] md:rounded-3xl md:shadow-lg text-white w-full min-h-[540px] sm:min-h-[620px] flex flex-col justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#140a06] via-[#2b1307] to-[#0f0704]"
          >
            <motion.div
              style={{ y: heroY, scale: heroScale }}
              className="absolute -inset-x-6 -top-16 -bottom-16 pointer-events-none will-change-transform origin-center"
            >
              <img
                ref={heroImgRef}
                src={heroSrc}
                alt="Indian wedding and party function catering banquet setup"
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                draggable={false}
                onLoad={handleHeroLoad}
                onError={handleHeroError}
                className="w-full h-full object-cover object-center select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#120804]/82 via-[#180b05]/62 to-[#120804]/76" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,rgba(12,6,3,0.72)_0%,rgba(12,6,3,0.28)_68%,transparent_100%)]" />
            </motion.div>
          </div>

          {/* Left side: Steaming Royal Dum Biryani Handi catering centerpiece */}
          <motion.div
            aria-hidden="true"
            data-testid="hero-person-left"
            initial={prefersReducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: -28, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none select-none absolute -left-8 sm:-left-2 md:left-3 bottom-0 z-10 origin-bottom"
          >
            <div className="relative flex flex-col items-center">
              <SteamPlume
                variant="hero"
                delayOffset={-0.4}
                className="absolute -top-2 sm:top-2 left-1/2 -translate-x-1/2 z-20 scale-[0.7] sm:scale-100 opacity-70 sm:opacity-90"
              />
              <motion.img
                src={HERO_LEFT_CATERING}
                alt=""
                loading="eager"
                decoding="sync"
                draggable={false}
                style={SIDE_DISH_MASK}
                animate={prefersReducedMotion ? { y: 0 } : { y: [0, -5, 0] }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 5.2,
                        delay: 0.75,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="block h-[175px] sm:h-[260px] md:h-[315px] w-auto object-contain object-bottom will-change-transform transform-gpu drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)]"
              />
            </div>
          </motion.div>

          {/* Right side: Sizzling Live Tandoor & Kebab platter catering centerpiece */}
          <motion.div
            aria-hidden="true"
            data-testid="hero-person-right"
            initial={prefersReducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: 28, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.72, delay: 0.1, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none select-none absolute -right-8 sm:-right-2 md:right-3 bottom-0 z-10 origin-bottom"
          >
            <div className="relative flex flex-col items-center">
              <SteamPlume
                variant="hero"
                delayOffset={-1.35}
                className="absolute -top-2 sm:top-2 left-1/2 -translate-x-1/2 z-20 scale-[0.7] sm:scale-100 opacity-70 sm:opacity-90"
              />
              <motion.img
                src={HERO_RIGHT_CATERING}
                alt=""
                loading="eager"
                decoding="sync"
                draggable={false}
                style={SIDE_DISH_MASK}
                animate={prefersReducedMotion ? { y: 0 } : { y: [0, -5, 0] }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: 5.2,
                        delay: 1.0,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="block h-[175px] sm:h-[260px] md:h-[315px] w-auto object-contain object-bottom will-change-transform transform-gpu drop-shadow-[0_14px_26px_rgba(0,0,0,0.65)]"
              />
            </div>
          </motion.div>

          {/* Bottom fade: clean white transition on mobile, rich warm banquet edge on desktop rounded card */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-14 sm:h-16 bg-gradient-to-t from-white via-white/70 to-transparent md:from-[#0e0603]/85 md:via-[#0e0603]/30 z-[15] pointer-events-none"
          />

          {/* Top-only LIVE DEALS bar pinned strictly to the top when live deals are active */}
          <LiveDealsTopBar onSelectBar={scrollToFlashDeals} className="absolute inset-x-0 top-0 pt-3 sm:pt-4 md:pt-5 z-30" />

          <motion.div
            style={{ y: heroContentY }}
            className={`relative z-20 max-w-[1280px] mx-auto px-4 text-center pb-20 sm:pb-16 will-change-transform ${
              hasActiveDeals ? 'pt-20 sm:pt-24 md:pt-24' : 'pt-8 sm:pt-12 md:pt-10'
            }`}
          >
            <div
              className={`max-w-4xl md:max-w-2xl lg:max-w-4xl mx-auto text-center flex flex-col items-center space-y-3 sm:space-y-4 ${
                hasActiveDeals ? 'mt-0' : '-mt-8 sm:-mt-16 lg:mt-0'
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
                {siteSettings.announcementBanner}
              </p>

              <SteamingCateringHeadline headline={siteSettings.heroHeadline} />

              <p className="text-xs sm:text-base text-amber-50/95 max-w-2xl font-medium drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] pt-1">
                {siteSettings.tagline}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <AnimatedLink
                  to="/sections"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-semibold text-sm shadow-lg shadow-amber-900/35 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Catering Menus</span>
                  <ArrowRight className="w-4 h-4" />
                </AnimatedLink>

                <AnimatedLink
                  to="/live-deals"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1a0d07]/80 hover:bg-[#1a0d07]/95 border border-amber-200/40 text-amber-50 font-medium text-sm shadow-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span>View Live Feast Deals</span>
                </AnimatedLink>
              </div>
            </div>
          </motion.div>
        </section>
      </div>

      {/* Live Flash Deals Anchor + Floating Ticker Showcase */}
      <div
        id="live-flash-deals"
        className={`scroll-mt-20 relative z-10 ${
          hasActiveDeals ? '-mt-10 sm:-mt-14 md:mt-8 mb-8 sm:mb-10' : ''
        }`}
      >
        <LiveDealsSection />
      </div>

      {/* 2. Quick Catering Categories Strip */}
      <section
        className={`max-w-[1280px] mx-auto px-4 sm:px-6 space-y-4 relative z-10 ${
          !hasActiveDeals ? '-mt-6 sm:-mt-10 md:mt-10' : ''
        }`}
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-700">{SECTIONS.length} Catering Menus</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Browse by Catering Category
            </h2>
          </div>
          <AnimatedLink
            to="/sections"
            className="text-xs sm:text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
          >
            All Menus →
          </AnimatedLink>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SECTIONS.map((sec) => (
            <AnimatedLink
              key={sec.slug}
              to={`/category/${sec.slug}`}
              className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-amber-400 hover:shadow-sm transition-[border-color,box-shadow] duration-200 flex flex-col"
            >
              <div className="h-28 sm:h-28 bg-slate-100 overflow-hidden">
                <ResilientImage
                  src={sec.image}
                  alt={sec.name}
                  loading="eager"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 ease-out"
                />
              </div>
              <div className="p-2.5">
                <p className="text-xs font-bold text-slate-900 group-hover:text-amber-700 line-clamp-1">
                  {sec.name}
                </p>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                  {sec.description}
                </p>
              </div>
            </AnimatedLink>
          ))}
        </div>
      </section>

      {/* 3. Trending Catering Packages & Dhanbad Service Kitchens */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 mt-10 sm:mt-12 space-y-10">
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-600 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Dhanbad Catering Best-Sellers</span>
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                Popular Buffets &amp; Live Food Counters
              </h2>
            </div>
            <AnimatedLink
              to="/category/all"
              className="text-xs sm:text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
            >
              Browse All →
            </AnimatedLink>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {trendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} compact priority />
            ))}
          </div>
        </div>

        {/* Dhanbad Catering Kitchens */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E3A8A]">Kitchen 01 · Flagship</span>
              <span className="text-xs text-slate-500">{siteSettings.openingHours}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Hirapur — Hari Mandir Road
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Full-scale wedding catering dispatch &amp; tasting lounge. Lock your event date with a 4-digit Booking Code and coordinate live chaat, tandoor, or dosa counters effortlessly.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>Hari Mandir Rd, Hirapur, Dhanbad</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Fresh Hot Setup Guarantee</span>
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E3A8A]">Kitchen 02 · Express Hub</span>
              <span className="text-xs text-slate-500">{siteSettings.openingHours}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Rangatand — Near Railway Station
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Fast dispatch for house party combos, corporate thali boxes, and live dessert bars near Station Chowk. Reserve online and confirm your date slot with zero hassle.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>Rangatand Chowk, Dhanbad</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Receive a call from the catering team</span>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
