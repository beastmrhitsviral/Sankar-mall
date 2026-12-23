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

const HERO_WOMAN_IMAGE = '/assets/images/hero_trendy_woman.webp';
const HERO_MAN_IMAGE = '/assets/images/hero_trendy_man.webp';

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
    warmHeroImage(HERO_WOMAN_IMAGE);
    warmHeroImage(HERO_MAN_IMAGE);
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

  // Smooth spring-damped scroll parallax on both phone and PC/tablet (gentle zoom on PC to avoid stretching)
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 140,
    damping: 26,
    mass: 0.2,
  });
  const heroY = useTransform(smoothScrollY, [0, 520], [0, isDesktop ? 38 : 42]);
  const heroScale = useTransform(smoothScrollY, [0, 520], [1, isDesktop ? 1.09 : 1.18]);
  const heroContentY = useTransform(smoothScrollY, [0, 520], [0, isDesktop ? -22 : -20]);

  // Pick 4 trending clothing items from distinct sections for a crisp showcase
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
      {/* 1. Hero Banner — Full-bleed with smooth bottom fade on mobile; unstretched natural banner on PC */}
      <div className="md:max-w-[1280px] md:mx-auto md:px-6 md:pt-3">
        <section className="relative isolate overflow-hidden bg-white md:bg-slate-900 md:rounded-3xl md:shadow-sm text-white w-full min-h-[540px] sm:min-h-[620px] flex flex-col justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1E3A8A]/90 to-[#0b1120]"
          >
            <motion.div
              style={{ y: heroY, scale: heroScale }}
              className="absolute -inset-x-6 -top-16 -bottom-16 pointer-events-none will-change-transform origin-center"
            >
              <img
                ref={heroImgRef}
                src={heroSrc}
                alt={`${siteSettings.mallName} fashion showroom in Dhanbad`}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                draggable={false}
                onLoad={handleHeroLoad}
                onError={handleHeroError}
                className="w-full h-full object-cover object-center select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/45 to-slate-950/45" />
            </motion.div>
          </div>

          {/* Left border: Stylish trendy woman grounded flush to the bottom edge */}
          <motion.div
            aria-hidden="true"
            data-testid="hero-person-left"
            initial={prefersReducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: -28, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none select-none absolute left-0 sm:left-4 md:left-10 bottom-0 z-10 origin-bottom"
          >
            <motion.img
              src={HERO_WOMAN_IMAGE}
              alt=""
              loading="eager"
              decoding="sync"
              draggable={false}
              animate={
                prefersReducedMotion
                  ? { scaleY: 1 }
                  : { scaleY: [1, 1.015, 1] }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 4.5,
                      delay: 0.75,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              className="block h-[190px] sm:h-[290px] md:h-[360px] w-auto object-contain object-bottom origin-bottom will-change-transform transform-gpu brightness-[0.92] contrast-[1.04] drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
            />
          </motion.div>

          {/* Right border: Fancy trendy man grounded flush to the bottom edge */}
          <motion.div
            aria-hidden="true"
            data-testid="hero-person-right"
            initial={prefersReducedMotion ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: 28, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none select-none absolute right-0 sm:right-4 md:right-10 bottom-0 z-10 origin-bottom"
          >
            <motion.img
              src={HERO_MAN_IMAGE}
              alt=""
              loading="eager"
              decoding="sync"
              draggable={false}
              animate={
                prefersReducedMotion
                  ? { scaleY: 1 }
                  : { scaleY: [1, 1.015, 1] }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : {
                      duration: 4.5,
                      delay: 0.85,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              className="block h-[195px] sm:h-[300px] md:h-[370px] w-auto object-contain object-bottom origin-bottom will-change-transform transform-gpu brightness-[0.92] contrast-[1.04] drop-shadow-[0_12px_24px_rgba(0,0,0,0.45)]"
            />
          </motion.div>

          {/* Smooth bottom gradient fade blending cutouts into the white section below */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/75 to-transparent z-[15] pointer-events-none"
          />

          {/* Top-only LIVE DEALS bar pinned strictly to the top when live deals are active */}
          <LiveDealsTopBar onSelectBar={scrollToFlashDeals} className="absolute inset-x-0 top-0 pt-3 sm:pt-4 md:pt-5 z-30" />

          <motion.div
            style={{ y: heroContentY }}
            className={`relative z-20 max-w-[1280px] mx-auto px-4 text-center pb-16 sm:pb-12 will-change-transform ${
              hasActiveDeals ? 'pt-24 sm:pt-24 md:pt-24' : 'pt-10 sm:pt-14 md:pt-12'
            }`}
          >
            <div
              className={`max-w-4xl md:max-w-2xl lg:max-w-4xl mx-auto text-center flex flex-col items-center space-y-4 sm:space-y-5 ${
                hasActiveDeals ? 'mt-0' : '-mt-12 sm:-mt-28 lg:mt-0'
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide">
                {siteSettings.announcementBanner}
              </p>

              <h1 className="font-display text-[2.25rem] sm:text-5xl lg:text-[4rem] font-extrabold leading-[1.06] tracking-[-0.025em] text-white drop-shadow-[0_6px_28px_rgba(2,6,23,0.65)] [text-wrap:balance]">
                {siteSettings.heroHeadline}
              </h1>

              <p className="text-xs sm:text-base text-slate-100 max-w-2xl font-medium drop-shadow-xs">
                {siteSettings.tagline}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <AnimatedLink
                  to="/sections"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-semibold text-sm shadow-lg shadow-amber-500/20 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Browse Clothing Sections</span>
                  <ArrowRight className="w-4 h-4" />
                </AnimatedLink>

                <AnimatedLink
                  to="/live-deals"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900/75 hover:bg-slate-900/90 border border-white/40 text-white font-medium text-sm shadow-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span>View Live Flash Deals 🔥</span>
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

      {/* 2. Quick Clothing Section Strip */}
      <section
        className={`max-w-[1280px] mx-auto px-4 sm:px-6 space-y-4 relative z-10 ${
          !hasActiveDeals ? '-mt-6 sm:-mt-10 md:mt-10' : ''
        }`}
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#1E3A8A]">6 Fashion Wings</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Shop by Clothing Category
            </h2>
          </div>
          <AnimatedLink
            to="/sections"
            className="text-xs sm:text-sm font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
          >
            All Sections →
          </AnimatedLink>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SECTIONS.map((sec) => (
            <AnimatedLink
              key={sec.slug}
              to={`/category/${sec.slug}`}
              className="group rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-[#1E3A8A]/40 hover:shadow-sm transition-[border-color,box-shadow] duration-200 flex flex-col"
            >
              <div className="h-28 sm:h-28 bg-slate-100 overflow-hidden">
                <ResilientImage
                  src={sec.image}
                  alt={sec.name}
                  loading="eager"
                  className="w-full h-full object-cover object-[50%_20%] group-hover:scale-105 transition-transform duration-300 ease-out"
                />
              </div>
              <div className="p-2.5">
                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1E3A8A] line-clamp-1">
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

      {/* 3. Trending Clothing Picks & Dhanbad Branch Cards */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 mt-10 sm:mt-12 space-y-10">
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-600 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Dhanbad Fashion Best-Sellers</span>
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                Trending Express Pickup Outfits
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

        {/* Dhanbad Branches */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E3A8A]">Branch 01 · Flagship</span>
              <span className="text-xs text-slate-500">{siteSettings.openingHours}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Hirapur — Hari Mandir Road
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Dedicated Fashion Express Pickup Lounge with trial rooms and instant size-swap support. Show your 4-digit Pickup Code and collect in minutes.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>Hari Mandir Rd, Hirapur, Dhanbad</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>2-Hour Ready Guarantee</span>
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#1E3A8A]">Branch 02 · Station Hub</span>
              <span className="text-xs text-slate-500">{siteSettings.openingHours}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Rangatand — Near Railway Station
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Fast wardrobe pickup desk near Station Chowk. Reserve sarees, men’s shirts, denim, or kids’ sets online and pick up with zero billing queue.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1E3A8A]" />
                <span>Rangatand Chowk, Dhanbad</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Cash / UPI / Card at Counter</span>
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
