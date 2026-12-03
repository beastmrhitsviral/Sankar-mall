import {
  normalizeSectionSlug,
  sanitizeDocumentId,
  sanitizeManagerPin,
} from './catalogSync';
import { LiveDeal, Product, SectionSlug } from './types';

// Synchronized verbatim with firebase-blueprint.json LiveDeal & firestore.rules isValidLiveDeal
export const DEAL_LIMITS = {
  idMaxLength: 128,
  titleMaxLength: 140,
  badgeTextMaxLength: 40,
  dealSizeMaxLength: 40,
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
  if (
    !Number.isFinite(offerPrice) ||
    !Number.isFinite(originalMrp) ||
    originalMrp <= offerPrice ||
    originalMrp <= 0
  ) {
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
  switch (normalizeSectionSlug(sectionSlug)) {
    case 'womens-ethnic-sarees':
      return 'https://plus.unsplash.com/premium_photo-1682092039530-584ae1d9da7f?auto=format&fit=crop&w=800&q=80';
    case 'womens-western':
      return 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80';
    case 'denim-trousers':
      return 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80';
    case 'kids-fashion':
      return 'https://images.unsplash.com/photo-1707373233231-6ad0db3ed54f?auto=format&fit=crop&w=800&q=80';
    case 'festive-winter':
      return 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80';
    case 'mens-casual-formal':
    default:
      return 'https://images.unsplash.com/photo-1580657018950-c7f7d6a6d990?auto=format&fit=crop&w=800&q=80';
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
  dealSize: string;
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
  const linkedSectionSlug = normalizeSectionSlug(deal.linkedSectionSlug);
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
    title: clampStr(deal.title, 'Flash Fashion Deal', DEAL_LIMITS.titleMaxLength),
    offerPrice,
    originalMrp,
    discountPct,
    linkedProductId: (deal.linkedProductId ?? '').trim().slice(0, DEAL_LIMITS.linkedProductIdMaxLength),
    dealSize: (deal.dealSize ?? '').trim().slice(0, DEAL_LIMITS.dealSizeMaxLength),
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

  const chosenSize = deal.dealSize?.trim() || linked?.variants?.[0] || 'Free Size';

  if (linked) {
    return {
      ...linked,
      id: `deal-${deal.id}`,
      name: deal.title,
      price: deal.offerPrice,
      mrp: Math.max(deal.offerPrice, deal.originalMrp),
      variants: [chosenSize],
      sizes: [
        {
          size: chosenSize,
          price: deal.offerPrice,
          mrp: Math.max(deal.offerPrice, deal.originalMrp),
          inStock: true,
        },
      ],
      image: deal.image || linked.image,
      inStock: true,
    };
  }

  return {
    id: `deal-${deal.id}`,
    slug: `deal-${deal.id}`,
    name: deal.title,
    brand: 'Shankar Mall Flash Deal',
    sectionSlug: normalizeSectionSlug(deal.linkedSectionSlug),
    price: deal.offerPrice,
    mrp: Math.max(deal.offerPrice, deal.originalMrp),
    unit: deal.badgeText || 'Flash Offer',
    variants: [chosenSize],
    sizes: [
      {
        size: chosenSize,
        price: deal.offerPrice,
        mrp: Math.max(deal.offerPrice, deal.originalMrp),
        inStock: true,
      },
    ],
    inStock: true,
    trending: true,
    image: deal.image || defaultSectionFallbackImage(deal.linkedSectionSlug),
    description: `${deal.title} — limited-time Click & Collect offer at Shankar Mall Dhanbad.`,
    aisleLocation: 'Express Fashion Counter',
    highlights: ['Limited-time flash offer', 'Pay at Express Counter'],
  };
}

export function resolveDealProductPath(deal: LiveDeal, allProducts: Product[]): string {
  const linked = deal.linkedProductId
    ? allProducts.find((p) => p.id === deal.linkedProductId)
    : undefined;
  if (linked) {
    return `/product/${linked.slug}?deal=${encodeURIComponent(deal.id)}`;
  }
  return `/product/deal-${encodeURIComponent(deal.id)}`;
}

export function findProductByRouteSlug(
  slug: string | undefined,
  allProducts: Product[],
  liveDeals: LiveDeal[],
  nowMs = Date.now()
): { product: Product | undefined; matchedDeal?: LiveDeal } {
  if (!slug) return { product: undefined };

  const direct = allProducts.find((p) => p.slug === slug);
  if (direct) {
    const matchedDeal = liveDeals.find(
      (d) => d.linkedProductId === direct.id && isDealLive(d, nowMs)
    );
    return { product: direct, matchedDeal };
  }

  if (slug.startsWith('deal-')) {
    const dealId = decodeURIComponent(slug.slice(5));
    const dealMatch = liveDeals.find((d) => d.id === dealId && !d.deleted);
    if (dealMatch) {
      return {
        product: dealToReservableProduct(dealMatch, allProducts),
        matchedDeal: isDealLive(dealMatch, nowMs) ? dealMatch : undefined,
      };
    }
  }

  return { product: undefined };
}

