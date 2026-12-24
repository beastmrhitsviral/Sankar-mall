import { DEFAULT_SITE_SETTINGS } from './bookingStore';
import { computeIsLiveEmailEnabled } from './mallConfig';
import {
  Product,
  ProductOverride,
  SectionSlug,
  SiteSettings,
  SizeOption,
} from './types';

export const VALID_SECTION_SLUGS: readonly SectionSlug[] = [
  'mens-casual-formal',
  'womens-ethnic-sarees',
  'womens-western',
  'denim-trousers',
  'kids-fashion',
  'festive-winter',
] as const;

export const CLOTHING_SIZE_PRESETS = [
  '40 Plates',
  '50 Boxes',
  '75 Guests',
  '80 Guests',
  '100 Plates',
  '100 Guests',
  '120 Guests',
  '150 Plates',
  '150 Guests',
  '200 Guests',
  '250 Boxes',
  '300 Plates',
] as const;

// Volumetric limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  slugMaxLength: 160,
  nameMaxLength: 140,
  brandMaxLength: 100,
  unitMaxLength: 60,
  imageMaxLength: 250000,
  descriptionMaxLength: 600,
  aisleMaxLength: 120,
  variantsMaxItems: 12,
  sizesMaxItems: 12,
  highlightsMaxItems: 8,
  mallNameMaxLength: 80,
  taglineMaxLength: 160,
  storeFloorsMaxItems: 12,
  floorLineMaxLength: 140,
  heroHeadlineMaxLength: 180,
  announcementMaxLength: 180,
  openingHoursMaxLength: 80,
  mallPhoneMaxLength: 40,
  mallEmailMaxLength: 160,
  mallAddressMaxLength: 320,
  customerEmailMaxLength: 160,
  notificationNoteMaxLength: 240,
  managerPinMinLength: 4,
  managerPinMaxLength: 16,
  managerPinPattern: /^[0-9]+$/,
} as const;

export interface PendingPublishState {
  customProductIds: string[];
  deletedCustomProductIds: string[];
  overrideProductIds: string[];
  siteSettingsDirty: boolean;
  liveDealIds?: string[];
  deletedLiveDealIds?: string[];
}

export const EMPTY_PENDING_PUBLISH: PendingPublishState = {
  customProductIds: [],
  deletedCustomProductIds: [],
  overrideProductIds: [],
  siteSettingsDirty: false,
  liveDealIds: [],
  deletedLiveDealIds: [],
};

export function countPendingChanges(pending: PendingPublishState): number {
  return (
    pending.customProductIds.length +
    pending.deletedCustomProductIds.length +
    pending.overrideProductIds.length +
    (pending.siteSettingsDirty ? 1 : 0) +
    (pending.liveDealIds?.length ?? 0) +
    (pending.deletedLiveDealIds?.length ?? 0)
  );
}

export function normalizeSectionSlug(slug: string | undefined): SectionSlug {
  if (slug && VALID_SECTION_SLUGS.includes(slug as SectionSlug)) {
    return slug as SectionSlug;
  }
  if (slug === 'women-dress') return 'womens-ethnic-sarees';
  if (slug === 'men-dress') return 'mens-casual-formal';
  return 'mens-casual-formal';
}

export function sanitizeSizesList(
  sizes: SizeOption[] | undefined,
  fallbackPrice: number,
  fallbackMrp: number,
  fallbackInStock: boolean,
  fallbackLabel = 'Standard'
): SizeOption[] {
  const basePrice = Math.max(1, Math.min(1000000, Math.round(Number(fallbackPrice) || 999)));
  const baseMrp = Math.max(basePrice, Math.min(1000000, Math.round(Number(fallbackMrp) || basePrice)));

  if (!Array.isArray(sizes) || sizes.length === 0) {
    return [
      {
        size: fallbackLabel.slice(0, 40) || 'Standard',
        price: basePrice,
        mrp: baseMrp,
        inStock: Boolean(fallbackInStock),
      },
    ];
  }

  const seen = new Set<string>();
  const cleaned: SizeOption[] = [];
  for (const s of sizes) {
    if (!s || typeof s.size !== 'string') continue;
    const label = s.size.trim().slice(0, 40);
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    const p = Math.max(1, Math.min(1000000, Math.round(Number(s.price) || basePrice)));
    const m = Math.max(p, Math.min(1000000, Math.round(Number(s.mrp) || p)));
    cleaned.push({
      size: label,
      price: p,
      mrp: m,
      inStock: typeof s.inStock === 'boolean' ? s.inStock : Boolean(fallbackInStock),
    });
    if (cleaned.length >= BLUEPRINT_LIMITS.sizesMaxItems) break;
  }

  if (cleaned.length === 0) {
    return [
      {
        size: fallbackLabel.slice(0, 40) || 'Standard',
        price: basePrice,
        mrp: baseMrp,
        inStock: Boolean(fallbackInStock),
      },
    ];
  }
  return cleaned;
}

export function getProductSizes(product: Product): SizeOption[] {
  if (Array.isArray(product.sizes) && product.sizes.length > 0) {
    return sanitizeSizesList(
      product.sizes,
      product.price,
      product.mrp,
      product.inStock,
      product.variants[0] || product.unit
    );
  }
  const labels =
    Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : [product.unit || 'Standard'];
  return labels.slice(0, BLUEPRINT_LIMITS.sizesMaxItems).map((label) => ({
    size: String(label).slice(0, 40),
    price: product.price,
    mrp: Math.max(product.price, product.mrp),
    inStock: product.inStock,
  }));
}

export function getDefaultSizeOption(product: Product): SizeOption {
  const sizes = getProductSizes(product);
  return sizes.find((s) => s.inStock) || sizes[0];
}

export function mergeCatalogProducts(
  seeded: Product[],
  customProducts: Product[],
  overrides: Record<string, ProductOverride>
): Product[] {
  const seen = new Set<string>();
  const combined: Product[] = [];

  for (const p of customProducts) {
    if (!p || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    combined.push(p);
  }
  for (const p of seeded) {
    if (!p || !p.id || seen.has(p.id)) continue;
    seen.add(p.id);
    combined.push(p);
  }

  const result: Product[] = [];
  for (const p of combined) {
    const ov = overrides[p.id];
    if (ov?.deleted) continue;

    const nextSection = ov?.sectionSlug
      ? normalizeSectionSlug(ov.sectionSlug)
      : normalizeSectionSlug(p.sectionSlug);
    const nextInStock = typeof ov?.inStock === 'boolean' ? ov.inStock : p.inStock;
    const nextPrice =
      typeof ov?.price === 'number' && Number.isFinite(ov.price) && ov.price > 0
        ? Math.round(ov.price)
        : p.price;
    const rawMrp =
      typeof ov?.mrp === 'number' && Number.isFinite(ov.mrp) && ov.mrp > 0
        ? Math.round(ov.mrp)
        : p.mrp;
    const nextMrp = Math.max(nextPrice, rawMrp);

    const nextSizes =
      Array.isArray(ov?.sizes) && ov.sizes.length > 0
        ? sanitizeSizesList(ov.sizes, nextPrice, nextMrp, nextInStock)
        : Array.isArray(p.sizes) && p.sizes.length > 0
        ? sanitizeSizesList(p.sizes, nextPrice, nextMrp, nextInStock)
        : getProductSizes({ ...p, price: nextPrice, mrp: nextMrp, inStock: nextInStock });

    // Keep primary price/mrp aligned with first active size if sizes override is present
    const displaySize = nextSizes.find((s) => s.inStock) || nextSizes[0];
    const effectivePrice =
      Array.isArray(ov?.sizes) && ov.sizes.length > 0 && displaySize
        ? displaySize.price
        : nextPrice;
    const effectiveMrp =
      Array.isArray(ov?.sizes) && ov.sizes.length > 0 && displaySize
        ? Math.max(displaySize.price, displaySize.mrp)
        : nextMrp;
    const effectiveInStock =
      typeof ov?.inStock === 'boolean'
        ? ov.inStock
        : Array.isArray(ov?.sizes) && ov.sizes.length > 0
        ? nextSizes.some((s) => s.inStock)
        : nextInStock;

    result.push({
      ...p,
      name: ov?.name && ov.name.trim() ? ov.name.trim() : p.name,
      brand: ov?.brand && ov.brand.trim() ? ov.brand.trim() : p.brand,
      sectionSlug: nextSection,
      image: ov?.image && ov.image.trim() ? ov.image.trim() : p.image,
      inStock: effectiveInStock,
      price: effectivePrice,
      mrp: effectiveMrp,
      sizes: nextSizes,
      variants: nextSizes.map((s) => s.size),
    });
  }

  return result;
}

function clampString(val: string | undefined, fallback: string, maxLen: number): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback.slice(0, maxLen);
  return trimmed.slice(0, maxLen);
}

export function sanitizeManagerPin(rawPin: string): string {
  const digitsOnly = rawPin.replace(/[^0-9]/g, '').slice(0, BLUEPRINT_LIMITS.managerPinMaxLength);
  return digitsOnly.length >= BLUEPRINT_LIMITS.managerPinMinLength ? digitsOnly : '0000';
}

export function sanitizeDocumentId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, BLUEPRINT_LIMITS.idMaxLength);
  return cleaned || `item-${Date.now()}`;
}

function defaultImageForSection(sectionSlug: SectionSlug): string {
  switch (sectionSlug) {
    case 'womens-ethnic-sarees':
      return 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=82';
    case 'womens-western':
      return 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=82';
    case 'denim-trousers':
      return 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=82';
    case 'kids-fashion':
      return 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=82';
    case 'festive-winter':
      return 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=82';
    case 'mens-casual-formal':
    default:
      return 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=82';
  }
}

export function sanitizeCustomProductPayload(
  product: Product,
  managerPin: string
): {
  id: string;
  slug: string;
  name: string;
  brand: string;
  sectionSlug: SectionSlug;
  price: number;
  mrp: number;
  unit: string;
  variants: string[];
  sizes: SizeOption[];
  inStock: boolean;
  trending: boolean;
  deleted: boolean;
  image: string;
  description: string;
  aisleLocation: string;
  highlights: string[];
  managerPin: string;
} {
  const id = sanitizeDocumentId(product.id);
  const sectionSlug = normalizeSectionSlug(product.sectionSlug);
  const rawPrice = Math.max(1, Math.min(1000000, Math.round(Number(product.price) || 1)));
  const rawMrp = Math.max(rawPrice, Math.min(1000000, Math.round(Number(product.mrp) || rawPrice)));
  const unit = clampString(product.unit, 'Instant Slot Reserve', BLUEPRINT_LIMITS.unitMaxLength);

  const sizes = sanitizeSizesList(
    product.sizes,
    rawPrice,
    rawMrp,
    Boolean(product.inStock),
    product.variants?.[0] || unit
  );
  const firstActive = sizes.find((s) => s.inStock) || sizes[0];
  const price = firstActive ? firstActive.price : rawPrice;
  const mrp = firstActive ? Math.max(firstActive.price, firstActive.mrp) : rawMrp;

  const rawVariants = Array.isArray(product.variants) && product.variants.length > 0
    ? product.variants
    : sizes.map((s) => s.size);
  const variants = rawVariants
    .map((v) => clampString(String(v), '', BLUEPRINT_LIMITS.unitMaxLength))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.variantsMaxItems);
  if (variants.length === 0) variants.push(sizes[0].size);

  const rawHighlights = Array.isArray(product.highlights) ? product.highlights : [];
  const highlights = rawHighlights
    .map((h) => clampString(String(h), '', BLUEPRINT_LIMITS.aisleMaxLength))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.highlightsMaxItems);
  if (highlights.length === 0) highlights.push('Available for catering booking & live setup');

  const safeImage =
    product.image && product.image.length <= BLUEPRINT_LIMITS.imageMaxLength
      ? product.image
      : defaultImageForSection(sectionSlug);

  return {
    id,
    slug: clampString(product.slug, id, BLUEPRINT_LIMITS.slugMaxLength),
    name: clampString(product.name, 'Catering Package', BLUEPRINT_LIMITS.nameMaxLength),
    brand: clampString(product.brand, 'Royal Feast Catering', BLUEPRINT_LIMITS.brandMaxLength),
    sectionSlug,
    price,
    mrp,
    unit,
    variants,
    sizes,
    inStock: Boolean(product.inStock),
    trending: Boolean(product.trending ?? true),
    deleted: false,
    image: safeImage,
    description: clampString(
      product.description,
      'Freshly prepared Indian catering package and live food counter with full setup.',
      BLUEPRINT_LIMITS.descriptionMaxLength
    ),
    aisleLocation: clampString(
      product.aisleLocation,
      'Live Counter · Event Slot Ready',
      BLUEPRINT_LIMITS.aisleMaxLength
    ),
    highlights,
    managerPin: sanitizeManagerPin(managerPin),
  };
}

export function sanitizeProductOverridePayload(
  productId: string,
  override: ProductOverride,
  fallbackInStock: boolean,
  managerPin: string
): {
  productId: string;
  inStock: boolean;
  price?: number;
  mrp?: number;
  name?: string;
  brand?: string;
  sectionSlug?: SectionSlug;
  image?: string;
  sizes?: SizeOption[];
  deleted?: boolean;
  managerPin: string;
} {
  const cleanId = sanitizeDocumentId(productId);
  const inStock = typeof override.inStock === 'boolean' ? override.inStock : fallbackInStock;
  const payload: {
    productId: string;
    inStock: boolean;
    price?: number;
    mrp?: number;
    name?: string;
    brand?: string;
    sectionSlug?: SectionSlug;
    image?: string;
    sizes?: SizeOption[];
    deleted?: boolean;
    managerPin: string;
  } = {
    productId: cleanId,
    inStock,
    managerPin: sanitizeManagerPin(managerPin),
  };

  if (typeof override.price === 'number' && Number.isFinite(override.price) && override.price > 0) {
    payload.price = Math.max(1, Math.min(1000000, Math.round(override.price)));
  }
  if (typeof override.mrp === 'number' && Number.isFinite(override.mrp) && override.mrp > 0) {
    const minMrp = payload.price ?? 1;
    payload.mrp = Math.max(minMrp, Math.min(1000000, Math.round(override.mrp)));
  }
  if (typeof override.name === 'string' && override.name.trim()) {
    payload.name = clampString(override.name, 'Catering Package', BLUEPRINT_LIMITS.nameMaxLength);
  }
  if (typeof override.brand === 'string' && override.brand.trim()) {
    payload.brand = clampString(override.brand, 'Royal Feast Catering', BLUEPRINT_LIMITS.brandMaxLength);
  }
  if (override.sectionSlug && VALID_SECTION_SLUGS.includes(override.sectionSlug)) {
    payload.sectionSlug = override.sectionSlug;
  }
  if (
    typeof override.image === 'string' &&
    override.image.trim() &&
    override.image.trim().length <= BLUEPRINT_LIMITS.imageMaxLength
  ) {
    payload.image = override.image.trim();
  }
  if (Array.isArray(override.sizes) && override.sizes.length > 0) {
    payload.sizes = sanitizeSizesList(
      override.sizes,
      payload.price ?? override.sizes[0].price,
      payload.mrp ?? override.sizes[0].mrp,
      inStock
    );
  }
  if (typeof override.deleted === 'boolean') {
    payload.deleted = override.deleted;
  }
  return payload;
}

export function sanitizeSiteSettingsPayload(
  settings: SiteSettings,
  managerPin: string
): SiteSettings & { managerPin: string } {
  const rawFloors = Array.isArray(settings.storeFloors)
    ? settings.storeFloors
        .map((f) => clampString(String(f), '', BLUEPRINT_LIMITS.floorLineMaxLength))
        .filter(Boolean)
        .slice(0, BLUEPRINT_LIMITS.storeFloorsMaxItems)
    : [];

  const mallName = clampString(
    settings.mallName,
    DEFAULT_SITE_SETTINGS.mallName,
    BLUEPRINT_LIMITS.mallNameMaxLength
  );
  const mallPhone = (settings.mallPhone ?? '').trim().slice(0, BLUEPRINT_LIMITS.mallPhoneMaxLength);
  const mallEmail = (settings.mallEmail ?? '').trim().slice(0, BLUEPRINT_LIMITS.mallEmailMaxLength);
  const mallAddress = (settings.mallAddress ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.mallAddressMaxLength);

  return {
    mallName,
    tagline: clampString(
      settings.tagline,
      DEFAULT_SITE_SETTINGS.tagline,
      BLUEPRINT_LIMITS.taglineMaxLength
    ),
    storeFloors:
      rawFloors.length > 0 ? rawFloors : [...DEFAULT_SITE_SETTINGS.storeFloors],
    heroHeadline: clampString(
      settings.heroHeadline,
      DEFAULT_SITE_SETTINGS.heroHeadline,
      BLUEPRINT_LIMITS.heroHeadlineMaxLength
    ),
    announcementBanner: clampString(
      settings.announcementBanner,
      DEFAULT_SITE_SETTINGS.announcementBanner,
      BLUEPRINT_LIMITS.announcementMaxLength
    ),
    openingHours: clampString(
      settings.openingHours,
      DEFAULT_SITE_SETTINGS.openingHours,
      BLUEPRINT_LIMITS.openingHoursMaxLength
    ),
    mallPhone,
    mallEmail,
    mallAddress,
    isLiveEmailEnabled: computeIsLiveEmailEnabled({
      mallName,
      mallPhone,
      mallEmail,
      mallAddress,
    }),
    managerPin: sanitizeManagerPin(managerPin),
  };
}
