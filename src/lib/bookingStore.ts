import { SEEDED_PRODUCTS } from './catalog';
import {
  mergeCatalogProducts,
  sanitizeSizesList,
} from './catalogSync';
import {
  computeIsLiveEmailEnabled,
  validateCustomerEmail,
} from './mallConfig';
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
export const MANAGER_PIN = '19800';

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'Order Placed';
    case 'Packing':
      return 'Order Packed';
    case 'Ready':
      return 'Ready to Pick Up';
    case 'Completed':
      return 'Order Completed';
    default:
      return 'Order Placed';
  }
}

export function getOrderStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-600 text-white';
    case 'Ready':
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    case 'Packing':
      return 'bg-amber-100 text-amber-900 border border-amber-200';
    default:
      return 'bg-blue-100 text-[#1E3A8A] border border-blue-200';
  }
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  mallName: 'Shankar Mall',
  tagline: 'Royal Indian Catering & Live Food Counters',
  storeFloors: [
    'Wedding Packages · Grand Buffets & Dessert Bars',
    'Live Counters · Chaat, Tandoor, Dosa & Mocktail Bars',
    'House Party · Feast Combos & Instant Slot Reserve',
    'Bulk Thalis · Deluxe Corporate & Event Meal Boxes',
  ],
  heroHeadline: 'Live Catering Counters & Wedding Buffets in Hours.',
  announcementBanner: 'Instant Slot Reserve · Wedding Buffets, Live Counters & Bulk Thalis',
  openingHours: '9:30 AM – 9:30 PM',
  mallPhone: '',
  mallEmail: 'veyrocodex@gmail.com',
  mallAddress: '',
  isLiveEmailEnabled: false,
};

const BOOKINGS_KEY = 'shankar_mall_fashion_bookings_v2';
const DEVICE_ORDER_IDS_KEY = 'shankar_mall_device_order_ids_v1';
const BAG_KEY = 'shankar_mall_bag_v1';
const CUSTOM_PRODUCTS_KEY = 'shankar_mall_custom_products_v1';
const PRODUCT_OVERRIDES_KEY = 'shankar_mall_product_overrides_v1';
const SITE_SETTINGS_KEY = 'shankar_mall_site_settings_v2';
const LIVE_DEALS_KEY = 'shankar_mall_live_deals_v1';
const SIMULATED_EMAIL_LOGS_KEY = 'shankar_mall_simulated_email_logs_v1';
const ORDERS_AND_CART_RESET_KEY = 'shankar_mall_orders_cart_reset_v1';
export const ORDERS_AND_CART_RESET_VERSION = '2026-12-22-restart-1';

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

/**
 * Runs once per browser/device for the current reset version to clear saved cart,
 * cached orders, device order IDs, and simulated email logs so everyone starts fresh.
 * Any items added or orders placed afterward persist normally across reloads.
 */
export function applyOneTimeOrdersAndCartReset(customStorage?: StorageLike): boolean {
  if (!customStorage && (typeof window === 'undefined' || typeof window.localStorage === 'undefined')) {
    return false;
  }
  const storage = getStorage(customStorage);
  try {
    if (storage.getItem(ORDERS_AND_CART_RESET_KEY) === ORDERS_AND_CART_RESET_VERSION) {
      return false;
    }
    storage.removeItem(BAG_KEY);
    storage.removeItem(BOOKINGS_KEY);
    storage.removeItem(DEVICE_ORDER_IDS_KEY);
    storage.removeItem(SIMULATED_EMAIL_LOGS_KEY);
    storage.setItem(ORDERS_AND_CART_RESET_KEY, ORDERS_AND_CART_RESET_VERSION);
    return true;
  } catch {
    return false;
  }
}

const LEGACY_FAKE_BOOKINGS: Array<{ id: string; customerName: string }> = [
  { id: '#SM-4829', customerName: 'Rajesh Kumar Verma' },
  { id: '#SM-3914', customerName: 'Priya Kumari' },
  { id: '#SM-5108', customerName: 'Ankit Agarwal' },
  { id: '#SM-1146', customerName: 'Test Customer' },
  { id: '#SM-5072', customerName: 'Test Customer' },
  { id: '#SM-6507', customerName: 'Test Customer' },
  { id: '#SM-2843', customerName: 'Deployment Check Customer' },
  { id: '#SM-4537', customerName: 'Aarav Local' },
];

export function isLegacyFakeBooking(
  booking: Pick<BookingRecord, 'id' | 'customerName' | 'deleted'>
): boolean {
  if (booking.deleted === true) return true;
  const id = (booking.id || '').trim();
  const name = (booking.customerName || '').trim().toLowerCase();
  return LEGACY_FAKE_BOOKINGS.some(
    (fake) => fake.id === id && fake.customerName.toLowerCase() === name
  );
}

// No fake demo orders are ever seeded on customer devices.
export const SEEDED_BOOKINGS: BookingRecord[] = [];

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
  customerEmail?: string;
  requireEmail?: boolean;
  phone?: string;
  requirePhone?: boolean;
  eventAddress?: string;
  requireEventAddress?: boolean;
}): string | null {
  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (input.requireEventAddress) {
    const cleanAddr = (input.eventAddress || '').trim();
    if (!cleanAddr || cleanAddr.length < 5) {
      return 'Please enter the exact event address.';
    }
  }
  if (input.requireEmail || (input.customerEmail && input.customerEmail.trim().length > 0)) {
    const emailErr = validateCustomerEmail(input.customerEmail || '');
    if (emailErr) return emailErr;
  }
  if (input.requirePhone) {
    if (!input.phone || !input.phone.trim()) {
      return 'Please enter your 10-digit phone number.';
    }
    if (!validateIndianPhone(input.phone)) {
      return 'Please enter a valid 10-digit phone number.';
    }
  } else if (input.phone && input.phone.trim().length > 0 && !validateIndianPhone(input.phone)) {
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

export function loadDeviceOrderIds(customStorage?: StorageLike): string[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(DEVICE_ORDER_IDS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed
          .map((id) => (typeof id === 'string' ? id.trim() : ''))
          .filter(Boolean)
      )
    );
  } catch {
    return [];
  }
}

export function saveDeviceOrderIds(ids: string[], customStorage?: StorageLike): void {
  const storage = getStorage(customStorage);
  const clean = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
  safeSetStorageItem(storage, DEVICE_ORDER_IDS_KEY, JSON.stringify(clean));
}

export function registerDeviceOrderId(orderId: string, customStorage?: StorageLike): string[] {
  const cleanId = (orderId || '').trim();
  const current = loadDeviceOrderIds(customStorage);
  if (!cleanId) return current;
  const next = Array.from(new Set([cleanId, ...current]));
  saveDeviceOrderIds(next, customStorage);
  return next;
}

export function filterDeviceBookings(
  allBookings: BookingRecord[],
  deviceOrderIds: string[]
): BookingRecord[] {
  if (!Array.isArray(allBookings) || !Array.isArray(deviceOrderIds) || deviceOrderIds.length === 0) {
    return [];
  }
  const ownedSet = new Set(deviceOrderIds.map((id) => id.trim()).filter(Boolean));
  return allBookings
    .filter((b) => ownedSet.has(b.id) && !isLegacyFakeBooking(b))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function loadBookings(customStorage?: StorageLike): BookingRecord[] {
  const storage = getStorage(customStorage);
  const raw = storage.getItem(BOOKINGS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as BookingRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    const cleaned = parsed
      .filter((b) => b && typeof b.id === 'string' && !isLegacyFakeBooking(b))
      .map((b) => {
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
          kind: 'standard' as const,
        };
      });
    if (cleaned.length !== parsed.length) {
      saveBookings(cleaned, storage);
    }
    return cleaned;
  } catch {
    return [];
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
        ...(existing.orderPlaced || item.orderPlaced
          ? {
              orderPlaced: Boolean(item.orderPlaced ?? existing.orderPlaced),
              ...(item.orderId || existing.orderId ? { orderId: item.orderId || existing.orderId } : {}),
              ...(item.orderPickupCode || existing.orderPickupCode
                ? { orderPickupCode: item.orderPickupCode || existing.orderPickupCode }
                : {}),
            }
          : {}),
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
        ...(item.orderPlaced === true
          ? {
              orderPlaced: true,
              ...(typeof item.orderId === 'string' && item.orderId.trim()
                ? { orderId: item.orderId.trim() }
                : {}),
              ...(typeof item.orderPickupCode === 'string' && item.orderPickupCode.trim()
                ? { orderPickupCode: item.orderPickupCode.trim() }
                : {}),
            }
          : {}),
      });
    }
  }

  return Array.from(merged.values());
}

export function markBagItemsOrderPlaced(
  prev: BagItem[],
  orderedItems: BagItem[],
  orderId: string,
  pickupCode: string
): BagItem[] {
  const orderedKeys = new Set(
    orderedItems.map((i) => `${i.productId}::${(i.variant || 'Standard').trim() || 'Standard'}`)
  );
  return sanitizeBagItems(prev).map((item) => {
    const key = `${item.productId}::${item.variant}`;
    if (!orderedKeys.has(key)) return item;
    return {
      ...item,
      orderPlaced: true,
      orderId,
      orderPickupCode: pickupCode,
    };
  });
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
            orderPlaced: false,
            orderId: undefined,
            orderPickupCode: undefined,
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
  if (!raw) {
    return {
      ...DEFAULT_SITE_SETTINGS,
      storeFloors: [...DEFAULT_SITE_SETTINGS.storeFloors],
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    const mallName =
      typeof parsed.mallName === 'string' && parsed.mallName.trim()
        ? parsed.mallName
        : DEFAULT_SITE_SETTINGS.mallName;
    const mallPhone = typeof parsed.mallPhone === 'string' ? parsed.mallPhone.trim() : '';
    const mallEmail =
      typeof parsed.mallEmail === 'string' && parsed.mallEmail.trim()
        ? parsed.mallEmail.trim()
        : DEFAULT_SITE_SETTINGS.mallEmail || '';
    const mallAddress = typeof parsed.mallAddress === 'string' ? parsed.mallAddress.trim() : '';
    return {
      mallName,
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
      mallPhone,
      mallEmail,
      mallAddress,
      isLiveEmailEnabled: computeIsLiveEmailEnabled({
        mallName,
        mallPhone,
        mallEmail,
        mallAddress,
      }),
    };
  } catch {
    return {
      ...DEFAULT_SITE_SETTINGS,
      storeFloors: [...DEFAULT_SITE_SETTINGS.storeFloors],
    };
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
  const mallName = settings.mallName.trim() || DEFAULT_SITE_SETTINGS.mallName;
  const mallPhone = (settings.mallPhone ?? '').trim();
  const mallEmail = (settings.mallEmail ?? '').trim();
  const mallAddress = (settings.mallAddress ?? '').trim();
  const normalized: SiteSettings = {
    mallName,
    tagline: settings.tagline.trim() || DEFAULT_SITE_SETTINGS.tagline,
    storeFloors: floors.length > 0 ? floors : [...DEFAULT_SITE_SETTINGS.storeFloors],
    heroHeadline: settings.heroHeadline.trim() || DEFAULT_SITE_SETTINGS.heroHeadline,
    announcementBanner:
      settings.announcementBanner.trim() || DEFAULT_SITE_SETTINGS.announcementBanner,
    openingHours: settings.openingHours.trim() || DEFAULT_SITE_SETTINGS.openingHours,
    mallPhone,
    mallEmail,
    mallAddress,
    isLiveEmailEnabled: computeIsLiveEmailEnabled({
      mallName,
      mallPhone,
      mallEmail,
      mallAddress,
    }),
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
    customerEmail?: string;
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
  const cleanEmail = (params.customerEmail || '').trim().toLowerCase();

  const record: StandardBooking = {
    id,
    pickupCode,
    kind: 'standard',
    customerName: params.customerName.trim(),
    ...(cleanEmail ? { customerEmail: cleanEmail } : {}),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    branch: params.branch,
    pickupSlot: params.pickupSlot,
    paymentMode: PAYMENT_MODE_LABEL,
    items: params.items.map((i) => ({ ...i })),
    subtotal: summary.subtotal,
    totalMrp: summary.totalMrp,
    savings: summary.savings,
    status: 'Pending',
    emailNotificationStatus: 'none',
    createdAt: new Date().toISOString(),
  };

  saveBookings([record, ...existing], customStorage);
  registerDeviceOrderId(record.id, customStorage);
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

export function updateBookingNotificationState(
  bookingId: string,
  patch: {
    emailNotificationStatus: 'none' | 'simulated_queued' | 'live_sent' | 'live_failed';
    emailNotificationNote?: string;
    emailNotificationUpdatedAt?: string;
  },
  customStorage?: StorageLike
): BookingRecord[] {
  const bookings = loadBookings(customStorage);
  const updated = bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          emailNotificationStatus: patch.emailNotificationStatus,
          emailNotificationNote: patch.emailNotificationNote,
          emailNotificationUpdatedAt:
            patch.emailNotificationUpdatedAt || new Date().toISOString(),
        }
      : b
  );
  saveBookings(updated, customStorage);
  return updated;
}

export function removeBooking(
  bookingId: string,
  customStorage?: StorageLike
): BookingRecord[] {
  const bookings = loadBookings(customStorage);
  const updated = bookings.filter((b) => b.id !== bookingId);
  saveBookings(updated, customStorage);
  return updated;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function buildStoreWhatsAppUrl(booking: StandardBooking): string {
  const itemLines = booking.items
    .map((i) => `• ${i.name} (Package: ${i.variant}) x${i.quantity} = ₹${i.price * i.quantity}`)
    .join('\n');

  const message = [
    `*CATERING BOOKING — CODE ${booking.pickupCode} (${booking.id})*`,
    `Name: ${booking.customerName}`,
    booking.phone ? `WhatsApp: +91 ${booking.phone}` : '',
    `Kitchen Hub: ${booking.branch}`,
    `Slot: ${booking.pickupSlot}`,
    `Payment: ${booking.paymentMode}`,
    ``,
    `*Reserved Catering Packages:*`,
    itemLines,
    ``,
    `*Booking Payable: ₹${booking.subtotal}* (Saved ₹${booking.savings})`,
    `Please keep my catering slot & packages confirmed.`,
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerNotifyWhatsAppUrl(booking: BookingRecord): string {
  const statusText =
    booking.status === 'Completed'
      ? `has been *COMPLETED & DELIVERED* from ${booking.branch}.`
      : booking.status === 'Ready'
      ? `is *PACKED & READY* at our Catering Dispatch Desk (${booking.branch}).`
      : booking.status === 'Packing'
      ? `is currently *BEING PREPARED* by our catering kitchen team at ${booking.branch}.`
      : `has been *RESERVED* at ${booking.branch}.`;

  const message = [
    `Namaste ${booking.customerName} ji!`,
    `Your Catering Booking Code *#${booking.pickupCode}* (${booking.id}) ${statusText}`,
    `Event / Pickup Slot: ${booking.pickupSlot}`,
    `Total Payable: ₹${booking.subtotal} (Cash / UPI / Card).`,
    `Show Booking Code *${booking.pickupCode}* at the Catering Desk.`,
  ].join('\n');

  const phone = booking.phone ? `91${booking.phone}` : STORE_WHATSAPP_NUMBER;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
