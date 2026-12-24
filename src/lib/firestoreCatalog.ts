import {
  Unsubscribe,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_SITE_SETTINGS, PAYMENT_MODE_LABEL } from './bookingStore';
import { computeIsLiveEmailEnabled, normalizeBrandName } from './mallConfig';
import {
  PendingPublishState,
  normalizeSectionSlug,
  sanitizeCustomProductPayload,
  sanitizeDocumentId,
  sanitizeManagerPin,
  sanitizeProductOverridePayload,
  sanitizeSiteSettingsPayload,
  sanitizeSizesList,
} from './catalogSync';
import { sanitizeLiveDealPayload } from './dealsSync';
import { OperationType, db, handleFirestoreError } from './firebase';
import {
  BagItem,
  BookingRecord,
  LiveDeal,
  OrderStatus,
  Product,
  ProductOverride,
  SiteSettings,
  SizeOption,
  StandardBooking,
} from './types';

const CUSTOM_PRODUCTS_COL = 'custom_products';
const PRODUCT_OVERRIDES_COL = 'product_overrides';
const SITE_SETTINGS_COL = 'site_settings';
const SITE_SETTINGS_DOC_ID = 'storefront';
const LIVE_DEALS_COL = 'live_deals';
const BOOKINGS_COL = 'bookings';
const LEGACY_PRODUCTS_COL = 'products';

export interface PublicCatalogSnapshot {
  customProducts: Product[];
  overrides: Record<string, ProductOverride>;
  siteSettings: SiteSettings | null;
}

function parseRawSizes(raw: unknown, price: number, mrp: number, inStock: boolean): SizeOption[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const parsed: SizeOption[] = raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      size: String(entry.size || 'Standard'),
      price: typeof entry.price === 'number' && entry.price > 0 ? Math.round(entry.price) : price,
      mrp: typeof entry.mrp === 'number' && entry.mrp > 0 ? Math.round(entry.mrp) : mrp,
      inStock: typeof entry.inStock === 'boolean' ? entry.inStock : inStock,
    }));
  return parsed.length > 0 ? sanitizeSizesList(parsed, price, mrp, inStock) : undefined;
}

export function subscribePublicCatalog(callbacks: {
  onCustomProducts: (items: Product[]) => void;
  onOverrides: (overrides: Record<string, ProductOverride>) => void;
  onSiteSettings: (settings: SiteSettings) => void;
  onConnected?: () => void;
  onError?: (err: Error) => void;
}): Unsubscribe {
  const unsubCustom = onSnapshot(
    collection(db, CUSTOM_PRODUCTS_COL),
    (snapshot) => {
      const items: Product[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.deleted === true) return;
        if (d && typeof d.name === 'string' && typeof d.price === 'number') {
          const mrp = typeof d.mrp === 'number' ? d.mrp : d.price;
          const inStock = Boolean(d.inStock);
          const sizes = parseRawSizes(d.sizes, d.price, mrp, inStock);
          items.push({
            id: String(d.id || docSnap.id),
            slug: String(d.slug || docSnap.id),
            name: d.name,
            brand: String(d.brand || 'veyrozcatrin'),
            sectionSlug: normalizeSectionSlug(typeof d.sectionSlug === 'string' ? d.sectionSlug : undefined),
            price: d.price,
            mrp,
            unit: String(d.unit || '100% Cotton'),
            variants: Array.isArray(d.variants)
              ? d.variants.map(String)
              : sizes
              ? sizes.map((s) => s.size)
              : ['Standard'],
            ...(sizes ? { sizes } : {}),
            inStock,
            trending: Boolean(d.trending),
            image: String(d.image || ''),
            description: String(d.description || ''),
            aisleLocation: String(d.aisleLocation || ''),
            highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
          });
        }
      });
      items.sort((a, b) => b.id.localeCompare(a.id));
      callbacks.onCustomProducts(items);
      callbacks.onConnected?.();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CUSTOM_PRODUCTS_COL);
      } catch (wrapped) {
        callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const unsubOverrides = onSnapshot(
    collection(db, PRODUCT_OVERRIDES_COL),
    (snapshot) => {
      const next: Record<string, ProductOverride> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && typeof d.inStock === 'boolean') {
          const price = typeof d.price === 'number' ? d.price : 999;
          const mrp = typeof d.mrp === 'number' ? d.mrp : price;
          const sizes = parseRawSizes(d.sizes, price, mrp, d.inStock);
          next[docSnap.id] = {
            inStock: d.inStock,
            ...(typeof d.price === 'number' ? { price: d.price } : {}),
            ...(typeof d.mrp === 'number' ? { mrp: d.mrp } : {}),
            ...(typeof d.name === 'string' && d.name.trim() ? { name: d.name.trim() } : {}),
            ...(typeof d.brand === 'string' && d.brand.trim() ? { brand: d.brand.trim() } : {}),
            ...(typeof d.sectionSlug === 'string'
              ? { sectionSlug: normalizeSectionSlug(d.sectionSlug) }
              : {}),
            ...(typeof d.image === 'string' && d.image.trim() ? { image: d.image.trim() } : {}),
            ...(sizes ? { sizes } : {}),
            ...(typeof d.deleted === 'boolean' ? { deleted: d.deleted } : {}),
          };
        }
      });
      callbacks.onOverrides(next);
      callbacks.onConnected?.();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCT_OVERRIDES_COL);
      } catch (wrapped) {
        callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const settingsPath = `${SITE_SETTINGS_COL}/${SITE_SETTINGS_DOC_ID}`;
  const unsubSettings = onSnapshot(
    doc(db, SITE_SETTINGS_COL, SITE_SETTINGS_DOC_ID),
    (docSnap) => {
      if (docSnap.exists()) {
        const d = docSnap.data();
        if (
          typeof d.heroHeadline === 'string' &&
          typeof d.announcementBanner === 'string' &&
          typeof d.openingHours === 'string'
        ) {
          const mallName =
            typeof d.mallName === 'string' && d.mallName.trim()
              ? normalizeBrandName(d.mallName)
              : DEFAULT_SITE_SETTINGS.mallName;
          const mallPhone = typeof d.mallPhone === 'string' ? d.mallPhone.trim() : '';
          const mallEmail =
            typeof d.mallEmail === 'string' && d.mallEmail.trim()
              ? d.mallEmail.trim()
              : DEFAULT_SITE_SETTINGS.mallEmail || '';
          const mallAddress = typeof d.mallAddress === 'string' ? d.mallAddress.trim() : '';
          callbacks.onSiteSettings({
            mallName,
            tagline:
              typeof d.tagline === 'string' && d.tagline.trim()
                ? d.tagline
                : DEFAULT_SITE_SETTINGS.tagline,
            storeFloors:
              Array.isArray(d.storeFloors) && d.storeFloors.length > 0
                ? d.storeFloors.map((f: unknown) => String(f).trim()).filter(Boolean)
                : [...DEFAULT_SITE_SETTINGS.storeFloors],
            heroHeadline: d.heroHeadline,
            announcementBanner: d.announcementBanner,
            openingHours: d.openingHours,
            mallPhone,
            mallEmail,
            mallAddress,
            isLiveEmailEnabled: computeIsLiveEmailEnabled({
              mallName,
              mallPhone,
              mallEmail,
              mallAddress,
            }),
          });
        }
      }
      callbacks.onConnected?.();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      } catch (wrapped) {
        callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    unsubCustom();
    unsubOverrides();
    unsubSettings();
  };
}

export async function publishCustomProductToFirestore(
  product: Product,
  managerPin: string
): Promise<void> {
  const payload = sanitizeCustomProductPayload(product, managerPin);
  const path = `${CUSTOM_PRODUCTS_COL}/${payload.id}`;
  const ref = doc(db, CUSTOM_PRODUCTS_COL, payload.id);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        name: payload.name,
        brand: payload.brand,
        sectionSlug: payload.sectionSlug,
        price: payload.price,
        mrp: payload.mrp,
        unit: payload.unit,
        variants: payload.variants,
        sizes: payload.sizes,
        inStock: payload.inStock,
        trending: payload.trending,
        deleted: false,
        image: payload.image,
        description: payload.description,
        aisleLocation: payload.aisleLocation,
        highlights: payload.highlights,
        managerPin: payload.managerPin,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomProductFromFirestore(
  productId: string,
  managerPin: string
): Promise<void> {
  const cleanId = sanitizeDocumentId(productId);
  const cleanPin = sanitizeManagerPin(managerPin);
  const path = `${CUSTOM_PRODUCTS_COL}/${cleanId}`;
  const ref = doc(db, CUSTOM_PRODUCTS_COL, cleanId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    const d = existing.data();
    const safeSection = normalizeSectionSlug(typeof d.sectionSlug === 'string' ? d.sectionSlug : undefined);
    await updateDoc(ref, {
      sectionSlug: safeSection,
      deleted: true,
      managerPin: cleanPin,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function publishProductOverrideToFirestore(
  productId: string,
  override: ProductOverride,
  fallbackInStock: boolean,
  managerPin: string
): Promise<void> {
  const payload = sanitizeProductOverridePayload(
    productId,
    override,
    fallbackInStock,
    managerPin
  );
  const path = `${PRODUCT_OVERRIDES_COL}/${payload.productId}`;
  const ref = doc(db, PRODUCT_OVERRIDES_COL, payload.productId);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const updatePatch: Record<string, unknown> = {
        inStock: payload.inStock,
        managerPin: payload.managerPin,
        updatedAt: serverTimestamp(),
      };
      if (typeof payload.price === 'number') updatePatch.price = payload.price;
      if (typeof payload.mrp === 'number') updatePatch.mrp = payload.mrp;
      if (typeof payload.name === 'string') updatePatch.name = payload.name;
      if (typeof payload.brand === 'string') updatePatch.brand = payload.brand;
      if (typeof payload.sectionSlug === 'string') updatePatch.sectionSlug = payload.sectionSlug;
      if (typeof payload.image === 'string') updatePatch.image = payload.image;
      if (Array.isArray(payload.sizes)) updatePatch.sizes = payload.sizes;
      if (typeof payload.deleted === 'boolean') updatePatch.deleted = payload.deleted;
      await updateDoc(ref, updatePatch);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishSiteSettingsToFirestore(
  settings: SiteSettings,
  managerPin: string
): Promise<void> {
  const payload = sanitizeSiteSettingsPayload(settings, managerPin);
  const path = `${SITE_SETTINGS_COL}/${SITE_SETTINGS_DOC_ID}`;
  const ref = doc(db, SITE_SETTINGS_COL, SITE_SETTINGS_DOC_ID);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        mallName: payload.mallName,
        tagline: payload.tagline,
        storeFloors: payload.storeFloors,
        heroHeadline: payload.heroHeadline,
        announcementBanner: payload.announcementBanner,
        openingHours: payload.openingHours,
        mallPhone: payload.mallPhone ?? '',
        mallEmail: payload.mallEmail ?? '',
        mallAddress: payload.mallAddress ?? '',
        isLiveEmailEnabled: Boolean(payload.isLiveEmailEnabled),
        managerPin: payload.managerPin,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeLiveDeals(callbacks: {
  onDeals: (deals: LiveDeal[]) => void;
  onConnected?: () => void;
  onError?: (err: Error) => void;
}): Unsubscribe {
  return onSnapshot(
    collection(db, LIVE_DEALS_COL),
    (snapshot) => {
      const deals: LiveDeal[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (!d || d.deleted === true) return;
        if (typeof d.title === 'string' && typeof d.offerPrice === 'number') {
          deals.push({
            id: String(d.id || docSnap.id),
            title: d.title,
            offerPrice: d.offerPrice,
            originalMrp: typeof d.originalMrp === 'number' ? d.originalMrp : d.offerPrice,
            discountPct: typeof d.discountPct === 'number' ? d.discountPct : 0,
            linkedProductId: String(d.linkedProductId || ''),
            ...(typeof d.dealSize === 'string' && d.dealSize.trim()
              ? { dealSize: d.dealSize.trim() }
              : {}),
            linkedSectionSlug: normalizeSectionSlug(
              typeof d.linkedSectionSlug === 'string' ? d.linkedSectionSlug : undefined
            ),
            badgeText: String(d.badgeText || 'HOT DEAL'),
            image: String(d.image || ''),
            promoVideoUrl: String(d.promoVideoUrl || ''),
            endsAt: typeof d.endsAt === 'number' ? d.endsAt : Date.now() + 86400000,
            active: Boolean(d.active),
            deleted: Boolean(d.deleted),
          });
        }
      });
      deals.sort((a, b) => a.endsAt - b.endsAt);
      callbacks.onDeals(deals);
      callbacks.onConnected?.();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LIVE_DEALS_COL);
      } catch (wrapped) {
        callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function publishLiveDealToFirestore(
  deal: LiveDeal,
  managerPin: string
): Promise<void> {
  const payload = sanitizeLiveDealPayload(deal, managerPin);
  const path = `${LIVE_DEALS_COL}/${payload.id}`;
  const ref = doc(db, LIVE_DEALS_COL, payload.id);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        title: payload.title,
        offerPrice: payload.offerPrice,
        originalMrp: payload.originalMrp,
        discountPct: payload.discountPct,
        linkedProductId: payload.linkedProductId,
        dealSize: payload.dealSize ?? '',
        linkedSectionSlug: payload.linkedSectionSlug,
        badgeText: payload.badgeText,
        image: payload.image,
        promoVideoUrl: payload.promoVideoUrl,
        endsAt: payload.endsAt,
        active: payload.active,
        deleted: false,
        managerPin: payload.managerPin,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLiveDealFromFirestore(
  dealId: string,
  managerPin: string
): Promise<void> {
  const cleanId = sanitizeDocumentId(dealId);
  const cleanPin = sanitizeManagerPin(managerPin);
  const path = `${LIVE_DEALS_COL}/${cleanId}`;
  const ref = doc(db, LIVE_DEALS_COL, cleanId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    const d = existing.data();
    const safeSection = normalizeSectionSlug(
      typeof d.linkedSectionSlug === 'string' ? d.linkedSectionSlug : undefined
    );
    await updateDoc(ref, {
      linkedSectionSlug: safeSection,
      deleted: true,
      active: false,
      managerPin: cleanPin,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeBookings(callbacks: {
  onBookings: (bookings: BookingRecord[]) => void;
  onConnected?: () => void;
  onError?: (err: Error) => void;
}): Unsubscribe {
  const bookingsQuery = query(
    collection(db, BOOKINGS_COL),
    where('pickupCode', '>=', '0000'),
    where('pickupCode', '<=', '9999')
  );
  return onSnapshot(
    bookingsQuery,
    (snapshot) => {
      const records: BookingRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (!d || d.deleted === true || typeof d.pickupCode !== 'string' || d.pickupCode.length !== 4) return;
        const rawItems = Array.isArray(d.items) ? d.items : [];
        const items: BagItem[] = rawItems
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => ({
            productId: String(item.productId || 'item'),
            slug: String(item.slug || 'item'),
            name: String(item.name || 'Catering Package'),
            brand: String(item.brand || 'veyrozcatrin'),
            variant: String(item.variant || 'M'),
            price: typeof item.price === 'number' ? item.price : 0,
            mrp: typeof item.mrp === 'number' ? item.mrp : 0,
            image: String(item.image || ''),
            quantity: typeof item.quantity === 'number' ? item.quantity : 1,
          }));
        const createdAtIso =
          d.createdAt && typeof d.createdAt.toDate === 'function'
            ? (d.createdAt.toDate() as Date).toISOString()
            : typeof d.createdAt === 'string'
            ? d.createdAt
            : new Date().toISOString();

        const validStatus: OrderStatus =
          d.status === 'Packing' || d.status === 'Ready' || d.status === 'Completed'
            ? d.status
            : 'Pending';

        const emailStatus =
          d.emailNotificationStatus === 'simulated_queued' ||
          d.emailNotificationStatus === 'live_sent' ||
          d.emailNotificationStatus === 'live_failed'
            ? d.emailNotificationStatus
            : 'none';

        records.push({
          id: String(d.id || `#SM-${d.pickupCode}`),
          pickupCode: d.pickupCode,
          kind: 'standard',
          customerName: String(d.customerName || 'Guest'),
          ...(typeof d.customerEmail === 'string' && d.customerEmail.trim()
            ? { customerEmail: d.customerEmail.trim() }
            : {}),
          branch:
            d.branch === 'Rangatand - Near Railway Station'
              ? 'Rangatand - Near Railway Station'
              : 'Hirapur - Hari Mandir Road',
          pickupSlot:
            d.pickupSlot === 'Today Evening 5-8 PM' || d.pickupSlot === 'Tomorrow Morning'
              ? d.pickupSlot
              : 'Within 2 Hours',
          paymentMode: PAYMENT_MODE_LABEL,
          items,
          subtotal: typeof d.subtotal === 'number' ? d.subtotal : 0,
          totalMrp: typeof d.totalMrp === 'number' ? d.totalMrp : 0,
          savings: typeof d.savings === 'number' ? d.savings : 0,
          status: validStatus,
          emailNotificationStatus: emailStatus,
          ...(typeof d.emailNotificationNote === 'string' && d.emailNotificationNote.trim()
            ? { emailNotificationNote: d.emailNotificationNote.trim() }
            : {}),
          ...(typeof d.emailNotificationUpdatedAt === 'string' &&
          d.emailNotificationUpdatedAt.trim()
            ? { emailNotificationUpdatedAt: d.emailNotificationUpdatedAt.trim() }
            : {}),
          createdAt: createdAtIso,
        });
      });
      records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onBookings(records);
      callbacks.onConnected?.();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, BOOKINGS_COL);
      } catch (wrapped) {
        callbacks.onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function compactFirestoreBookingItemImage(image: string): string {
  if (!image) return '';
  if (image.startsWith('data:') && image.length > 2048) return '';
  return image.slice(0, 600);
}

export async function createBookingInFirestore(booking: StandardBooking): Promise<void> {
  const docId = sanitizeDocumentId(booking.id.replace(/^#/, ''));
  const path = `${BOOKINGS_COL}/${docId}`;
  const ref = doc(db, BOOKINGS_COL, docId);
  try {
    await setDoc(ref, {
      id: booking.id,
      pickupCode: booking.pickupCode,
      kind: 'standard',
      customerName: booking.customerName.slice(0, 100),
      ...(booking.customerEmail ? { customerEmail: booking.customerEmail.slice(0, 160) } : {}),
      branch: booking.branch,
      pickupSlot: booking.pickupSlot,
      paymentMode: PAYMENT_MODE_LABEL,
      status: booking.status,
      emailNotificationStatus: booking.emailNotificationStatus ?? 'none',
      items: booking.items.slice(0, 50).map((i) => ({
        productId: i.productId,
        slug: i.slug,
        name: i.name,
        brand: i.brand,
        variant: i.variant,
        price: i.price,
        mrp: i.mrp,
        image: compactFirestoreBookingItemImage(i.image),
        quantity: i.quantity,
      })),
      subtotal: booking.subtotal,
      totalMrp: booking.totalMrp,
      savings: booking.savings,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateBookingStatusInFirestore(
  booking: BookingRecord,
  nextStatus: OrderStatus,
  staffOrManagerPin: string
): Promise<void> {
  const docId = sanitizeDocumentId(booking.id.replace(/^#/, ''));
  const cleanPin = sanitizeManagerPin(staffOrManagerPin);
  const path = `${BOOKINGS_COL}/${docId}`;
  const ref = doc(db, BOOKINGS_COL, docId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        status: nextStatus,
        managerPin: cleanPin,
        updatedAt: serverTimestamp(),
      });
    } else {
      // Seeded demo orders may not yet exist in Firestore: create as Pending first if needed
      await setDoc(ref, {
        id: booking.id,
        pickupCode: booking.pickupCode,
        kind: 'standard',
        customerName: booking.customerName.slice(0, 100),
        ...(booking.customerEmail ? { customerEmail: booking.customerEmail.slice(0, 160) } : {}),
        branch: booking.branch,
        pickupSlot: booking.pickupSlot,
        paymentMode: PAYMENT_MODE_LABEL,
        status: 'Pending',
        emailNotificationStatus: booking.emailNotificationStatus ?? 'none',
        items: booking.items.slice(0, 50).map((i) => ({
          ...i,
          image: compactFirestoreBookingItemImage(i.image),
        })),
        subtotal: booking.subtotal,
        totalMrp: booking.totalMrp,
        savings: booking.savings,
        managerPin: cleanPin,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (nextStatus !== 'Pending') {
        await updateDoc(ref, {
          status: nextStatus,
          managerPin: cleanPin,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateBookingNotificationInFirestore(
  booking: BookingRecord,
  patch: {
    emailNotificationStatus: 'none' | 'simulated_queued' | 'live_sent' | 'live_failed';
    emailNotificationNote?: string;
    emailNotificationUpdatedAt?: string;
  },
  staffOrManagerPin: string
): Promise<void> {
  const docId = sanitizeDocumentId(booking.id.replace(/^#/, ''));
  const cleanPin = sanitizeManagerPin(staffOrManagerPin);
  const path = `${BOOKINGS_COL}/${docId}`;
  const ref = doc(db, BOOKINGS_COL, docId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    await updateDoc(ref, {
      emailNotificationStatus: patch.emailNotificationStatus,
      emailNotificationNote: (patch.emailNotificationNote || '').slice(0, 240),
      emailNotificationUpdatedAt: (
        patch.emailNotificationUpdatedAt || new Date().toISOString()
      ).slice(0, 64),
      managerPin: cleanPin,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softDeleteBookingInFirestore(
  booking: BookingRecord,
  managerPin: string
): Promise<void> {
  const docId = sanitizeDocumentId(booking.id.replace(/^#/, ''));
  const cleanPin = sanitizeManagerPin(managerPin);
  const path = `${BOOKINGS_COL}/${docId}`;
  const ref = doc(db, BOOKINGS_COL, docId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    await updateDoc(ref, {
      deleted: true,
      managerPin: cleanPin,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetAndLoadClothingDemoCatalogInFirestore(params: {
  seededProducts: Product[];
  defaultSettings: SiteSettings;
  managerPin: string;
}): Promise<{ softDeletedCount: number; loadedCount: number }> {
  const { seededProducts, defaultSettings, managerPin } = params;
  const cleanPin = sanitizeManagerPin(managerPin);
  const seededIds = new Set(seededProducts.map((p) => p.id));
  let softDeletedCount = 0;

  // 1. Soft-delete legacy docs in 'products' collection (if present)
  try {
    const legacySnap = await getDocs(collection(db, LEGACY_PRODUCTS_COL));
    for (const d of legacySnap.docs) {
      if (d.data()?.deleted === true) continue;
      await updateDoc(doc(db, LEGACY_PRODUCTS_COL, d.id), {
        deleted: true,
        managerPin: cleanPin,
        updatedAt: serverTimestamp(),
      });
      softDeletedCount += 1;
    }
  } catch {
    // Ignore if collection does not exist
  }

  // 2. Soft-delete non-clothing / old docs in 'custom_products'
  const customSnap = await getDocs(collection(db, CUSTOM_PRODUCTS_COL));
  for (const d of customSnap.docs) {
    if (!seededIds.has(d.id) && d.data()?.deleted !== true) {
      const safeSection = normalizeSectionSlug(
        typeof d.data()?.sectionSlug === 'string' ? d.data().sectionSlug : undefined
      );
      await updateDoc(doc(db, CUSTOM_PRODUCTS_COL, d.id), {
        sectionSlug: safeSection,
        deleted: true,
        managerPin: cleanPin,
        updatedAt: serverTimestamp(),
      });
      softDeletedCount += 1;
    }
  }

  // 3. Clean up stale overrides not in the 20 seeded clothing items
  const overrideSnap = await getDocs(collection(db, PRODUCT_OVERRIDES_COL));
  for (const d of overrideSnap.docs) {
    if (!seededIds.has(d.id) && d.data()?.deleted !== true) {
      await updateDoc(doc(db, PRODUCT_OVERRIDES_COL, d.id), {
        deleted: true,
        inStock: false,
        managerPin: cleanPin,
        updatedAt: serverTimestamp(),
      });
      softDeletedCount += 1;
    }
  }

  // 4. Deactivate & soft-delete old live_deals
  const dealsSnap = await getDocs(collection(db, LIVE_DEALS_COL));
  for (const d of dealsSnap.docs) {
    if (d.data()?.deleted !== true) {
      const safeSection = normalizeSectionSlug(
        typeof d.data()?.linkedSectionSlug === 'string'
          ? d.data().linkedSectionSlug
          : undefined
      );
      await updateDoc(doc(db, LIVE_DEALS_COL, d.id), {
        linkedSectionSlug: safeSection,
        deleted: true,
        active: false,
        managerPin: cleanPin,
        updatedAt: serverTimestamp(),
      });
      softDeletedCount += 1;
    }
  }

  // 5. Populate all 20 clothing items cleanly into custom_products & reset product_overrides
  for (const prod of seededProducts) {
    await publishCustomProductToFirestore(prod, cleanPin);
    await publishProductOverrideToFirestore(
      prod.id,
      {
        inStock: prod.inStock,
        price: prod.price,
        mrp: prod.mrp,
        name: prod.name,
        brand: prod.brand,
        sectionSlug: prod.sectionSlug,
        image: prod.image,
        sizes: prod.sizes,
        deleted: false,
      },
      prod.inStock,
      cleanPin
    );
  }

  // 6. Reset storefront text/floors to clothing defaults
  await publishSiteSettingsToFirestore(defaultSettings, cleanPin);

  return { softDeletedCount, loadedCount: seededProducts.length };
}

export async function publishAllPendingToFirestore(params: {
  pending: PendingPublishState;
  customProducts: Product[];
  overrides: Record<string, ProductOverride>;
  allProducts: Product[];
  siteSettings: SiteSettings;
  liveDeals?: LiveDeal[];
  managerPin: string;
}): Promise<void> {
  const { pending, customProducts, overrides, allProducts, siteSettings, liveDeals = [], managerPin } = params;

  for (const id of pending.customProductIds) {
    const product = customProducts.find((p) => p.id === id);
    if (product) {
      await publishCustomProductToFirestore(product, managerPin);
    }
  }

  for (const id of pending.deletedCustomProductIds) {
    await deleteCustomProductFromFirestore(id, managerPin);
  }

  for (const id of pending.overrideProductIds) {
    const ov = overrides[id];
    const currentProduct = allProducts.find((p) => p.id === id);
    if (ov) {
      await publishProductOverrideToFirestore(
        id,
        ov,
        currentProduct?.inStock ?? true,
        managerPin
      );
    }
  }

  if (pending.siteSettingsDirty) {
    await publishSiteSettingsToFirestore(siteSettings, managerPin);
  }

  for (const id of pending.liveDealIds ?? []) {
    const deal = liveDeals.find((d) => d.id === id);
    if (deal) {
      await publishLiveDealToFirestore(deal, managerPin);
    }
  }

  for (const id of pending.deletedLiveDealIds ?? []) {
    await deleteLiveDealFromFirestore(id, managerPin);
  }
}
