import { SEEDED_PRODUCTS } from './catalog';
import {
  mergeCatalogProducts,
  sanitizeSizesList,
} from './catalogSync';
import {
  BagItem,
  BookingRecord,
  BranchName,
  LiveDeal,
  OrderStatus,
  PickupSlot,
  Product,
  ProductOverride,
  SiteSettings,
  StandardBooking,
} from './types';

export const STORE_WHATSAPP_NUMBER = '918102800129';
export const PAYMENT_MODE_LABEL = 'Pay at Express Counter (Cash / UPI / Card)' as const;
export const ADMIN_PIN = '1234';
export const MANAGER_PIN = '2014';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  mallName: 'Shankar Mall',
  tagline: "Dhanbad's Fashion & Express Pickup Destination",
  storeFloors: [
    'Ground Floor · Women’s Ethnic & Bridal Studio',
    '1st Floor · Men’s Casual, Formal & Denim Wing',
    '2nd Floor · Women’s Western & Kids’ Fashion',
    '3rd Floor · Festive Collections & Winter Wear',
  ],
  heroHeadline: 'Reserve your size online. Walk in & pick up in minutes.',
  announcementBanner: 'Hirapur & Rangatand · 4-Digit Express Counter Pickup',
  openingHours: '9:30 AM – 9:30 PM',
};

const BOOKINGS_KEY = 'shankar_mall_fashion_bookings_v2';
const BAG_KEY = 'shankar_mall_bag_v1';
const CUSTOM_PRODUCTS_KEY = 'shankar_mall_custom_products_v1';
const PRODUCT_OVERRIDES_KEY = 'shankar_mall_product_overrides_v1';
const SITE_SETTINGS_KEY = 'shankar_mall_site_settings_v2';
const LIVE_DEALS_KEY = 'shankar_mall_live_deals_v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memoryMap = new Map<string, string>();
const memoryStorage: StorageLike = {
  getItem: (key) => memoryMap.get(key) ?? null,
  setItem: (key, value) => {
    memoryMap.set(key, value);
  },
  removeItem: (key) => {
    memoryMap.delete(key);
  },
};

export function getStorage(customStorage?: StorageLike): StorageLike {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  return memoryStorage;
}

export function resetMemoryStorageForTests(): void {
  memoryMap.clear();
}

export const SEEDED_BOOKINGS: BookingRecord[] = [
  {
    id: '#SM-4829',
    pickupCode: '4829',
    kind: 'standard',
    customerName: 'Rajesh Kumar Verma',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    paymentMode: PAYMENT_MODE_LABEL,
    items: [
      {
        productId: 'prod-1',
        slug: 'royal-oxford-slim-cotton-shirt',
        name: 'Royal Oxford Slim Cotton Shirt',
        brand: 'Elements Menswear',
        variant: 'L',
        price: 1349,
        mrp: 1899,
        image:
          'https://images.unsplash.com/photo-1580657018950-c7f7d6a6d990?auto=format&fit=crop&w=800&q=80',
        quantity: 1,
      },
      {
        productId: 'prod-12',
        slug: 'indigo-stretch-tapered-jeans',
        name: 'Indigo Stretch Tapered Jeans',
        brand: 'Dhanbad Denim Co.',
        variant: '32',
        price: 1599,
        mrp: 2299,
        image:
          'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80',
        quantity: 1,
      },
    ],
    subtotal: 2948,
    totalMrp: 4198,
    savings: 1250,
    status: 'Ready',
    createdAt: '2026-11-28T09:15:00.000Z',
  },
  {
    id: '#SM-3914',
    pickupCode: '3914',
    kind: 'standard',
    customerName: 'Priya Kumari',
    branch: 'Rangatand - Near Railway Station',
    pickupSlot: 'Today Evening 5-8 PM',
    paymentMode: PAYMENT_MODE_LABEL,
    items: [
      {
        productId: 'prod-5',
        slug: 'banarasi-zari-silk-saree',
        name: 'Banarasi Zari Border Silk Saree',
        brand: 'Kashi Weaves Studio',
        variant: 'Free Size (6.3m)',
        price: 3499,
        mrp: 4999,
        image:
          'https://plus.unsplash.com/premium_photo-1682092039530-584ae1d9da7f?auto=format&fit=crop&w=800&q=80',
        quantity: 1,
      },
    ],
    subtotal: 3499,
    totalMrp: 4999,
    savings: 1500,
    status: 'Packing',
    createdAt: '2026-11-28T10:30:00.000Z',
  },
  {
    id: '#SM-5108',
    pickupCode: '5108',
    kind: 'standard',
    customerName: 'Ankit Agarwal',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Tomorrow Morning',
    paymentMode: PAYMENT_MODE_LABEL,
    items: [
      {
        productId: 'prod-18',
        slug: 'festive-silk-kurta-nehru-jacket-set',
        name: 'Festive Silk Kurta & Nehru Jacket Set',
        brand: 'Shankar Heritage',
        variant: 'XL',
        price: 2999,
        mrp: 4199,
        image:
          'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
        quantity: 1,
      },
    ],
    subtotal: 2999,
    totalMrp: 4199,
    savings: 1200,
    status: 'Pending',
    createdAt: '2026-11-28T11:45:00.000Z',
  },
];

export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function validateIndianPhone(raw: string): boolean {
  const clean = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(clean) || /^\d{10}$/.test(clean);
}

export function validateBookingCustomerInput(input: {
  customerName: string;
  phone?: string;
}): string | null {
  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (input.phone && input.phone.trim().length > 0 && !validateIndianPhone(input.phone)) {
    return 'Please enter a valid 10-digit WhatsApp number or leave it blank.';
  }
  return null;
}

export function generatePickupCode(existingCodesOrIds: string[] = []): string {
  const used = new Set(
    existingCodesOrIds.map((val) => {
      const m = String(val).match(/(\d{4})/);
      return m ? m[1] : String(val).trim();
    })
  );
  for (let i = 0; i < 30; i++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!used.has(code)) return code;
  }
  return String(Date.now()).slice(-4).padStart(4, '1');
}

export function generateBookingId(existingIds: string[] = []): string {
  const code = generatePickupCode(existingIds);
  return `#SM-${code}`;
}

export function calculateBagSummary(items: BagItem[]): {
  itemCount: number;
  subtotal: number;
  totalMrp: number;
  savings: number;
} {
  let itemCount = 0;
  let subtotal = 0;
  let totalMrp = 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    itemCount += qty;
    subtotal += item.price * qty;
    totalMrp += item.mrp * qty;
  }

  return {
    itemCount,
    subtotal,
    totalMrp,
    savings: Math.max(0, totalMrp - subtotal),
  };
}

export function loadBookings(customStorage?: StorageLike): BookingRecord[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(BOOKINGS_KEY);
  if (!raw) {
    storage.setItem(BOOKINGS_KEY, JSON.stringify(SEEDED_BOOKINGS));
    return [...SEEDED_BOOKINGS];
  }
  try {
    const parsed = JSON.parse(raw) as BookingRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      storage.setItem(BOOKINGS_KEY, JSON.stringify(SEEDED_BOOKINGS));
      return [...SEEDED_BOOKINGS];
    }
    return parsed.map((b) => {
      const match = String(b.id || '').match(/(\d{4})/);
      const pickupCode =
        typeof b.pickupCode === 'string' && /^\d{4}$/.test(b.pickupCode)
          ? b.pickupCode
          : match
          ? match[1]
          : '1000';
      return {
        ...b,
        pickupCode,
        kind: 'standard',
      };
    });
  } catch {
    storage.setItem(BOOKINGS_KEY, JSON.stringify(SEEDED_BOOKINGS));
    return [...SEEDED_BOOKINGS];
  }
}

function safeSetStorageItem(storage: StorageLike, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function compactBookingItemImage(image: string): string {
  if (!image) return '';
  if (image.startsWith('data:') && image.length > 2048) {
    return '';
  }
  return image;
}

export function sanitizeBagItems(rawItems: unknown): BagItem[] {
  if (!Array.isArray(rawItems)) return [];
  const merged = new Map<string, BagItem>();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<BagItem>;
    const productId = typeof item.productId === 'string' ? item.productId.trim() : '';
    const variant = typeof item.variant === 'string' && item.variant.trim() ? item.variant.trim() : 'Standard';
    const rawQty = Number(item.quantity);
    const quantity = Number.isFinite(rawQty) ? Math.floor(rawQty) : 0;
    const rawPrice = Number(item.price);
    if (!productId || quantity <= 0 || !Number.isFinite(rawPrice) || rawPrice <= 0) continue;

    const price = Math.max(1, Math.round(rawPrice));
    const rawMrp = Number(item.mrp);
    const mrp = Number.isFinite(rawMrp) && rawMrp >= price ? Math.round(rawMrp) : price;
    const key = `${productId}::${variant}`;
    const existing = merged.get(key);

    if (existing) {
      merged.set(key, {
        ...existing,
        price,
        mrp,
        quantity: existing.quantity + quantity,
      });
    } else {
      merged.set(key, {
        productId,
        slug: typeof item.slug === 'string' && item.slug.trim() ? item.slug.trim() : productId,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Clothing Item',
        brand: typeof item.brand === 'string' && item.brand.trim() ? item.brand.trim() : 'Shankar Mall',
        variant,
        price,
        mrp,
        image: typeof item.image === 'string' ? item.image : '',
        quantity,
      });
    }
  }

  return Array.from(merged.values());
}

export function addBagItem(prev: BagItem[], incoming: BagItem): BagItem[] {
  const safeQty = Math.max(1, Math.floor(Number(incoming.quantity) || 1));
  const safePrice = Math.max(1, Math.round(Number(incoming.price) || 1));
  const safeMrp = Math.max(safePrice, Math.round(Number(incoming.mrp) || safePrice));
  const variant = (incoming.variant || 'Standard').trim() || 'Standard';

  const normalizedIncoming: BagItem = {
    productId: incoming.productId,
    slug: incoming.slug || incoming.productId,
    name: incoming.name || 'Clothing Item',
    brand: incoming.brand || 'Shankar Mall',
    variant,
    price: safePrice,
    mrp: safeMrp,
    image: incoming.image || '',
    quantity: safeQty,
  };

  const base = sanitizeBagItems(prev);
  const idx = base.findIndex(
    (i) => i.productId === normalizedIncoming.productId && i.variant === normalizedIncoming.variant
  );

  if (idx >= 0) {
    return base.map((item, i) =>
      i === idx
        ? {
            ...item,
            name: normalizedIncoming.name,
            brand: normalizedIncoming.brand,
            image: normalizedIncoming.image || item.image,
            price: normalizedIncoming.price,
            mrp: normalizedIncoming.mrp,
            quantity: item.quantity + normalizedIncoming.quantity,
          }
        : item
    );
  }

  return [...base, normalizedIncoming];
}

export function updateBagItemQuantity(
  prev: BagItem[],
  productId: string,
  variant: string,
  delta: number
): BagItem[] {
  const cleanVariant = (variant || 'Standard').trim() || 'Standard';
  const step = Math.trunc(Number(delta) || 0);
  if (step === 0) return sanitizeBagItems(prev);

  return sanitizeBagItems(prev)
    .map((item) =>
      item.productId === productId && item.variant === cleanVariant
        ? { ...item, quantity: item.quantity + step }
        : item
    )
    .filter((item) => item.quantity > 0);
}

export function removeBagItem(
  prev: BagItem[],
  productId: string,
  variant: string
): BagItem[] {
  const cleanVariant = (variant || 'Standard').trim() || 'Standard';
  return sanitizeBagItems(prev).filter(
    (item) => !(item.productId === productId && item.variant === cleanVariant)
  );
}

export function saveBookings(bookings: BookingRecord[], customStorage?: StorageLike): void {
  const storage = getStorage(customStorage);
  const compactBookings = bookings.map((b) => ({
    ...b,
    items: b.items.map((i) => ({ ...i, image: compactBookingItemImage(i.image) })),
  }));
  if (!safeSetStorageItem(storage, BOOKINGS_KEY, JSON.stringify(compactBookings))) {
    safeSetStorageItem(storage, BOOKINGS_KEY, JSON.stringify(compactBookings.slice(0, 25)));
  }
}

export function loadBag(customStorage?: StorageLike): BagItem[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(BAG_KEY);
  if (!raw) return [];
  try {
    return sanitizeBagItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveBag(items: BagItem[], customStorage?: StorageLike): void {
  const storage = getStorage(customStorage);
  const sanitized = sanitizeBagItems(items);
  if (!safeSetStorageItem(storage, BAG_KEY, JSON.stringify(sanitized))) {
    const compacted = sanitized.map((item) => ({
      ...item,
      image: compactBookingItemImage(item.image),
    }));
    safeSetStorageItem(storage, BAG_KEY, JSON.stringify(compacted));
  }
}

export function loadProductOverrides(
  customStorage?: StorageLike
): Record<string, ProductOverride> {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(PRODUCT_OVERRIDES_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, ProductOverride>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProductOverrides(
  overrides: Record<string, ProductOverride>,
  customStorage?: StorageLike
): void {
  const storage = getStorage(customStorage);
  safeSetStorageItem(storage, PRODUCT_OVERRIDES_KEY, JSON.stringify(overrides));
}

export function loadCustomProducts(customStorage?: StorageLike): Product[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(CUSTOM_PRODUCTS_KEY);
  if (!raw) return [];
  try {
    const custom = JSON.parse(raw) as Product[];
    return Array.isArray(custom) ? custom : [];
  } catch {
    return [];
  }
}

export function saveCustomProducts(
  products: Product[],
  customStorage?: StorageLike
): void {
  const storage = getStorage(customStorage);
  safeSetStorageItem(storage, CUSTOM_PRODUCTS_KEY, JSON.stringify(products));
}

export function loadProducts(customStorage?: StorageLike): Product[] {
  const custom = loadCustomProducts(customStorage);
  const overrides = loadProductOverrides(customStorage);
  return mergeCatalogProducts(SEEDED_PRODUCTS, custom, overrides);
}

export function toggleProductStock(
  productId: string,
  inStock: boolean,
  customStorage?: StorageLike
): Product[] {
  const overrides = loadProductOverrides(customStorage);
  const existingSizes = overrides[productId]?.sizes;
  overrides[productId] = {
    ...(overrides[productId] || {}),
    inStock,
    ...(Array.isArray(existingSizes)
      ? { sizes: existingSizes.map((s) => ({ ...s, inStock })) }
      : {}),
  };
  saveProductOverrides(overrides, customStorage);
  return loadProducts(customStorage);
}

export function updateProductPrice(
  productId: string,
  price: number,
  mrp?: number,
  customStorage?: StorageLike
): Product[] {
  const overrides = loadProductOverrides(customStorage);
  const cleanPrice = Math.max(1, Math.round(price));
  const cleanMrp = mrp !== undefined ? Math.max(cleanPrice, Math.round(mrp)) : undefined;
  overrides[productId] = {
    ...(overrides[productId] || {}),
    price: cleanPrice,
    ...(cleanMrp !== undefined ? { mrp: cleanMrp } : {}),
  };
  saveProductOverrides(overrides, customStorage);
  return loadProducts(customStorage);
}

export function updateProductDetails(
  productId: string,
  patch: ProductOverride,
  customStorage?: StorageLike
): Product[] {
  const custom = loadCustomProducts(customStorage);
  const isCustom = custom.some((c) => c.id === productId);

  if (isCustom) {
    const nextCustom = custom.map((p) => {
      if (p.id !== productId) return p;
      const nextSizes = patch.sizes
        ? sanitizeSizesList(patch.sizes, patch.price ?? p.price, patch.mrp ?? p.mrp, patch.inStock ?? p.inStock)
        : p.sizes;
      const firstActive = nextSizes?.find((s) => s.inStock) || nextSizes?.[0];
      return {
        ...p,
        ...(patch.name ? { name: patch.name } : {}),
        ...(patch.brand ? { brand: patch.brand } : {}),
        ...(patch.sectionSlug ? { sectionSlug: patch.sectionSlug } : {}),
        ...(patch.image ? { image: patch.image } : {}),
        ...(typeof patch.inStock === 'boolean' ? { inStock: patch.inStock } : {}),
        ...(nextSizes ? { sizes: nextSizes, variants: nextSizes.map((s) => s.size) } : {}),
        price: firstActive ? firstActive.price : patch.price ?? p.price,
        mrp: firstActive ? Math.max(firstActive.price, firstActive.mrp) : patch.mrp ?? p.mrp,
      };
    });
    saveCustomProducts(nextCustom, customStorage);
  }

  const overrides = loadProductOverrides(customStorage);
  const currentOverride = overrides[productId] || {};
  const nextSizes = patch.sizes
    ? sanitizeSizesList(
        patch.sizes,
        patch.price ?? currentOverride.price ?? 999,
        patch.mrp ?? currentOverride.mrp ?? 1299,
        patch.inStock ?? currentOverride.inStock ?? true
      )
    : currentOverride.sizes;
  const firstActive = nextSizes?.find((s) => s.inStock) || nextSizes?.[0];

  overrides[productId] = {
    ...currentOverride,
    ...patch,
    ...(nextSizes ? { sizes: nextSizes } : {}),
    ...(firstActive
      ? {
          price: firstActive.price,
          mrp: Math.max(firstActive.price, firstActive.mrp),
        }
      : {}),
  };
  saveProductOverrides(overrides, customStorage);
  return loadProducts(customStorage);
}

export function loadSiteSettings(customStorage?: StorageLike): SiteSettings {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(SITE_SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SITE_SETTINGS, storeFloors: [...DEFAULT_SITE_SETTINGS.storeFloors] };
  try {
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      mallName:
        typeof parsed.mallName === 'string' && parsed.mallName.trim()
          ? parsed.mallName
          : DEFAULT_SITE_SETTINGS.mallName,
      tagline:
        typeof parsed.tagline === 'string' && parsed.tagline.trim()
          ? parsed.tagline
          : DEFAULT_SITE_SETTINGS.tagline,
      storeFloors:
        Array.isArray(parsed.storeFloors) && parsed.storeFloors.length > 0
          ? parsed.storeFloors.map((f) => String(f).trim()).filter(Boolean)
          : [...DEFAULT_SITE_SETTINGS.storeFloors],
      heroHeadline:
        typeof parsed.heroHeadline === 'string' && parsed.heroHeadline.trim()
          ? parsed.heroHeadline
          : DEFAULT_SITE_SETTINGS.heroHeadline,
      announcementBanner:
        typeof parsed.announcementBanner === 'string' && parsed.announcementBanner.trim()
          ? parsed.announcementBanner
          : DEFAULT_SITE_SETTINGS.announcementBanner,
      openingHours:
        typeof parsed.openingHours === 'string' && parsed.openingHours.trim()
          ? parsed.openingHours
          : DEFAULT_SITE_SETTINGS.openingHours,
    };
  } catch {
    return { ...DEFAULT_SITE_SETTINGS, storeFloors: [...DEFAULT_SITE_SETTINGS.storeFloors] };
  }
}

export function saveSiteSettings(
  settings: SiteSettings,
  customStorage?: StorageLike
): SiteSettings {
  const storage = getStorage(customStorage);
  const floors = Array.isArray(settings.storeFloors)
    ? settings.storeFloors.map((f) => String(f).trim()).filter(Boolean)
    : [];
  const normalized: SiteSettings = {
    mallName: settings.mallName.trim() || DEFAULT_SITE_SETTINGS.mallName,
    tagline: settings.tagline.trim() || DEFAULT_SITE_SETTINGS.tagline,
    storeFloors: floors.length > 0 ? floors : [...DEFAULT_SITE_SETTINGS.storeFloors],
    heroHeadline: settings.heroHeadline.trim() || DEFAULT_SITE_SETTINGS.heroHeadline,
    announcementBanner:
      settings.announcementBanner.trim() || DEFAULT_SITE_SETTINGS.announcementBanner,
    openingHours: settings.openingHours.trim() || DEFAULT_SITE_SETTINGS.openingHours,
  };
  storage.setItem(SITE_SETTINGS_KEY, JSON.stringify(normalized));
  return normalized;
}

export function resetSiteSettings(customStorage?: StorageLike): SiteSettings {
  const storage = getStorage(customStorage);
  storage.removeItem(SITE_SETTINGS_KEY);
  return { ...DEFAULT_SITE_SETTINGS, storeFloors: [...DEFAULT_SITE_SETTINGS.storeFloors] };
}

export function loadLiveDeals(customStorage?: StorageLike): LiveDeal[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(LIVE_DEALS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as LiveDeal[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (d) => d && typeof d.id === 'string' && typeof d.title === 'string' && !d.deleted
    );
  } catch {
    return [];
  }
}

export function saveLiveDeals(
  deals: LiveDeal[],
  customStorage?: StorageLike
): void {
  const storage = getStorage(customStorage);
  const clean = deals.filter((d) => d && typeof d.id === 'string' && !d.deleted);
  storage.setItem(LIVE_DEALS_KEY, JSON.stringify(clean));
}

export function addCustomProduct(
  productInput: Omit<Product, 'id' | 'slug'>,
  customStorage?: StorageLike
): Product {
  const custom = loadCustomProducts(customStorage);

  const baseSlug = productInput.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = `custom-${Date.now()}`;
  const sizes = sanitizeSizesList(
    productInput.sizes,
    productInput.price,
    productInput.mrp,
    productInput.inStock,
    productInput.variants?.[0] || productInput.unit
  );
  const firstActive = sizes.find((s) => s.inStock) || sizes[0];
  const newProduct: Product = {
    ...productInput,
    id,
    slug: `${baseSlug || 'item'}-${String(Date.now()).slice(-4)}`,
    sizes,
    variants: sizes.map((s) => s.size),
    price: firstActive ? firstActive.price : productInput.price,
    mrp: firstActive ? Math.max(firstActive.price, firstActive.mrp) : productInput.mrp,
  };

  custom.unshift(newProduct);
  saveCustomProducts(custom, customStorage);
  return newProduct;
}

export function deleteCustomProduct(
  productId: string,
  customStorage?: StorageLike
): Product[] {
  const nextCustom = loadCustomProducts(customStorage).filter((p) => p.id !== productId);
  saveCustomProducts(nextCustom, customStorage);
  const overrides = loadProductOverrides(customStorage);
  if (overrides[productId]) {
    delete overrides[productId];
    saveProductOverrides(overrides, customStorage);
  }
  return loadProducts(customStorage);
}

export function createStandardBooking(
  params: {
    customerName: string;
    phone?: string;
    branch: BranchName;
    pickupSlot: PickupSlot;
    items: BagItem[];
  },
  customStorage?: StorageLike,
  extraExistingCodes: string[] = []
): StandardBooking {
  const err = validateBookingCustomerInput(params);
  if (err) throw new Error(err);
  if (!params.items.length) {
    throw new Error('Your Pickup Bag is empty.');
  }

  const existing = loadBookings(customStorage);
  const pickupCode = generatePickupCode([
    ...existing.map((b) => b.pickupCode || b.id),
    ...extraExistingCodes,
  ]);
  const id = `#SM-${pickupCode}`;
  const summary = calculateBagSummary(params.items);
  const cleanPhone = params.phone ? normalizeIndianPhone(params.phone) : '';

  const record: StandardBooking = {
    id,
    pickupCode,
    kind: 'standard',
    customerName: params.customerName.trim(),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    branch: params.branch,
    pickupSlot: params.pickupSlot,
    paymentMode: PAYMENT_MODE_LABEL,
    items: params.items.map((i) => ({ ...i })),
    subtotal: summary.subtotal,
    totalMrp: summary.totalMrp,
    savings: summary.savings,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  saveBookings([record, ...existing], customStorage);
  return record;
}

export function findBookingsByQuery(
  query: string,
  customStorage?: StorageLike,
  sourceBookings?: BookingRecord[]
): BookingRecord[] {
  const bookings = sourceBookings ?? loadBookings(customStorage);
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const qClean = q.replace(/^#/, '');
  const qDigits = q.replace(/\D/g, '');

  return bookings.filter((b) => {
    const code = (b.pickupCode || '').toLowerCase();
    const idClean = b.id.toLowerCase().replace(/^#/, '');
    const codeMatch =
      (qDigits.length === 4 && code === qDigits) ||
      (qClean.length >= 4 && code === qClean);
    const idMatch = b.id.toLowerCase() === q || idClean === qClean || idClean === `sm-${qClean}`;
    const nameMatch = qClean.length >= 2 && b.customerName.toLowerCase().includes(qClean);
    const phoneMatch = Boolean(b.phone && qDigits.length >= 4 && b.phone.includes(qDigits));
    return codeMatch || idMatch || nameMatch || phoneMatch;
  });
}

export function updateBookingStatus(
  bookingId: string,
  nextStatus: OrderStatus,
  customStorage?: StorageLike
): BookingRecord[] {
  const bookings = loadBookings(customStorage);
  const updated = bookings.map((b) =>
    b.id === bookingId ? { ...b, status: nextStatus } : b
  );
  saveBookings(updated, customStorage);
  return updated;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildStoreWhatsAppUrl(booking: StandardBooking): string {
  const itemLines = booking.items
    .map((i) => `• ${i.name} (Size: ${i.variant}) x${i.quantity} = ₹${i.price * i.quantity}`)
    .join('\n');

  const message = [
    `*SHANKAR MALL FASHION — EXPRESS PICKUP CODE ${booking.pickupCode} (${booking.id})*`,
    `Name: ${booking.customerName}`,
    booking.phone ? `WhatsApp: +91 ${booking.phone}` : '',
    `Branch: ${booking.branch}`,
    `Pickup Slot: ${booking.pickupSlot}`,
    `Payment: ${booking.paymentMode}`,
    ``,
    `*Reserved Outfits:*`,
    itemLines,
    ``,
    `*Counter Payable: ₹${booking.subtotal}* (Saved ₹${booking.savings})`,
    `Please keep my outfits packed at the Express Pickup Counter.`,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerNotifyWhatsAppUrl(booking: BookingRecord): string {
  const statusText =
    booking.status === 'Completed'
      ? `has been *COMPLETED & HANDED OVER* at ${booking.branch}.`
      : booking.status === 'Ready'
      ? `is *PACKED & READY FOR PICKUP* at our Express Counter (${booking.branch}).`
      : booking.status === 'Packing'
      ? `is currently *BEING PACKED* by our fashion counter staff at ${booking.branch}.`
      : `has been *RESERVED* at ${booking.branch}.`;

  const message = [
    `Namaste ${booking.customerName} ji!`,
    `Your Shankar Mall Pickup Code *#${booking.pickupCode}* (${booking.id}) ${statusText}`,
    `Pickup Slot: ${booking.pickupSlot}`,
    `Counter Payable: ₹${booking.subtotal} (Cash / UPI / Card).`,
    `Show Pickup Code *${booking.pickupCode}* at the Express Counter.`,
  ].join('\n');

  const phone = booking.phone ? `91${booking.phone}` : STORE_WHATSAPP_NUMBER;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
