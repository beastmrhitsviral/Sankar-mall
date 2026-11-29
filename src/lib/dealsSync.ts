import { VALID_SECTION_SLUGS, sanitizeDocumentId, sanitizeManagerPin } from './catalogSync';
import { LiveDeal, Product, SectionSlug } from './types';

// Synchronized verbatim with firebase-blueprint.json LiveDeal & firestore.rules isValidLiveDeal
export const DEAL_LIMITS = {
  idMaxLength: 128,
  titleMaxLength: 140,
  badgeTextMaxLength: 40,
  imageMaxLength: 280000,
  promoVideoUrlMaxLength: 600,
  linkedProductIdMaxLength: 128,
} as const;

export interface CountdownParts {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  hasDays: boolean;
}

export function isDealLive(deal: LiveDeal, nowMs = Date.now()): boolean {
  if (!deal || deal.deleted || !deal.active) return false;
  return Number.isFinite(deal.endsAt) && deal.endsAt > nowMs;
}

export function getActiveLiveDeals(deals: LiveDeal[], nowMs = Date.now()): LiveDeal[] {
  return deals
    .filter((d) => isDealLive(d, nowMs))
    .sort((a, b) => a.endsAt - b.endsAt);
}

export function getCountdownParts(endsAtMs: number, nowMs = Date.now()): CountdownParts {
  const diff = Math.max(0, Math.floor(endsAtMs - nowMs));
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, hasDays: false };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    expired: false,
    days,
    hours,
    minutes,
    seconds,
    hasDays: days > 0,
  };
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function computeDiscountPct(offerPrice: number, originalMrp: number): number {
  if (!Number.isFinite(offerPrice) || !Number.isFinite(originalMrp) || originalMrp <= offerPrice || originalMrp <= 0) {
    return 0;
  }
  return Math.min(99, Math.max(0, Math.round(((originalMrp - offerPrice) / originalMrp) * 100)));
}

export function computeOriginalMrpFromDiscount(offerPrice: number, discountPct: number): number {
  const cleanOffer = Math.max(1, Math.round(Number(offerPrice) || 1));
  const cleanPct = Math.min(95, Math.max(0, Number(discountPct) || 0));
  if (cleanPct <= 0) return cleanOffer;
  return Math.max(cleanOffer, Math.round(cleanOffer / (1 - cleanPct / 100)));
}

export function defaultSectionFallbackImage(sectionSlug: SectionSlug): string {
  switch (sectionSlug) {
    case 'women-dress':
      return '/src/assets/images/cat_womens_fashion_1795533368004.jpg';
    case 'men-dress':
      return '/src/assets/images/cat_mens_fashion_1795533367001.jpg';
    case 'decorations-things':
      return '/src/assets/images/cat_decorations_things_1795655841180.jpg';
    case 'toys':
      return '/src/assets/images/cat_toys_games_1795533367181.jpg';
    case 'skin-care':
      return '/src/assets/images/cat_personal_care_1795533367785.jpg';
    case 'snacks-and-biscuits':
      return '/src/assets/images/cat_snacks_biscuits_1795655841227.jpg';
    case 'grains':
      return '/src/assets/images/cat_staples_groceries_1795533366629.jpg';
    case 'chocolate':
    default:
      return '/src/assets/images/cat_chocolate_1795655840303.jpg';
  }
}

function clampStr(val: string | undefined, fallback: string, maxLen: number): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function sanitizeLiveDealPayload(
  deal: LiveDeal,
  managerPin: string
): {
  id: string;
  title: string;
  offerPrice: number;
  originalMrp: number;
  discountPct: number;
  linkedProductId: string;
  linkedSectionSlug: SectionSlug;
  badgeText: string;
  image: string;
  promoVideoUrl: string;
  endsAt: number;
  active: boolean;
  deleted: boolean;
  managerPin: string;
} {
  const id = sanitizeDocumentId(deal.id);
  const linkedSectionSlug = VALID_SECTION_SLUGS.includes(deal.linkedSectionSlug)
    ? deal.linkedSectionSlug
    : 'chocolate';
  const offerPrice = Math.max(1, Math.min(1000000, Math.round(Number(deal.offerPrice) || 1)));
  const originalMrp = Math.max(
    offerPrice,
    Math.min(1000000, Math.round(Number(deal.originalMrp) || offerPrice))
  );
  const computedPct = computeDiscountPct(offerPrice, originalMrp);
  const discountPct =
    typeof deal.discountPct === 'number' && Number.isFinite(deal.discountPct)
      ? Math.min(99, Math.max(0, Math.round(deal.discountPct)))
      : computedPct;

  const badgeFallback = discountPct > 0 ? `${discountPct}% OFF` : 'HOT DEAL';
  const safeImage =
    deal.image && deal.image.trim().length > 0 && deal.image.trim().length <= DEAL_LIMITS.imageMaxLength
      ? deal.image.trim()
      : defaultSectionFallbackImage(linkedSectionSlug);

  const rawVideo = (deal.promoVideoUrl ?? '').trim().slice(0, DEAL_LIMITS.promoVideoUrlMaxLength);
  const promoVideoUrl = /^https?:\/\//i.test(rawVideo) ? rawVideo : '';

  const endsAt =
    typeof deal.endsAt === 'number' && Number.isFinite(deal.endsAt) && deal.endsAt > 0
      ? Math.round(deal.endsAt)
      : Date.now() + 24 * 60 * 60 * 1000;

  return {
    id,
    title: clampStr(deal.title, 'Flash Deal Special', DEAL_LIMITS.titleMaxLength),
    offerPrice,
    originalMrp,
    discountPct,
    linkedProductId: (deal.linkedProductId ?? '').trim().slice(0, DEAL_LIMITS.linkedProductIdMaxLength),
    linkedSectionSlug,
    badgeText: clampStr(deal.badgeText, badgeFallback, DEAL_LIMITS.badgeTextMaxLength),
    image: safeImage,
    promoVideoUrl,
    endsAt,
    active: Boolean(deal.active),
    deleted: Boolean(deal.deleted),
    managerPin: sanitizeManagerPin(managerPin),
  };
}

export function dealToReservableProduct(deal: LiveDeal, allProducts: Product[]): Product {
  const linked = deal.linkedProductId
    ? allProducts.find((p) => p.id === deal.linkedProductId)
    : undefined;

  if (linked) {
    return {
      ...linked,
      id: `deal-${deal.id}`,
      name: deal.title,
      price: deal.offerPrice,
      mrp: Math.max(deal.offerPrice, deal.originalMrp),
      image: deal.image || linked.image,
      inStock: true,
    };
  }

  return {
    id: `deal-${deal.id}`,
    slug: `deal-${deal.id}`,
    name: deal.title,
    brand: 'Shankar Mall Flash Deal',
    sectionSlug: deal.linkedSectionSlug,
    price: deal.offerPrice,
    mrp: Math.max(deal.offerPrice, deal.originalMrp),
    unit: deal.badgeText || 'Flash Offer',
    variants: ['Flash Deal Pack'],
    inStock: true,
    trending: true,
    image: deal.image || defaultSectionFallbackImage(deal.linkedSectionSlug),
    description: `${deal.title} — limited-time Click & Collect offer at Shankar Mall Dhanbad.`,
    aisleLocation: 'Express Flash Counter',
    highlights: ['Limited-time flash offer', 'Pay at Express Counter'],
  };
}
