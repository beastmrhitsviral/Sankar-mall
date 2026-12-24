import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ADMIN_PIN,
  DEFAULT_SITE_SETTINGS,
  MANAGER_PIN,
  addBagItem,
  addCustomProduct as storeAddCustomProduct,
  applyOneTimeOrdersAndCartReset,
  calculateBagSummary,
  createStandardBooking as storeCreateStandardBooking,
  deleteCustomProduct as storeDeleteCustomProduct,
  filterDeviceBookings,
  isLegacyFakeBooking,
  loadBag,
  loadBookings,
  loadCustomProducts,
  loadDeviceOrderIds,
  loadLiveDeals,
  loadProductOverrides,
  loadSiteSettings,
  markBagItemsOrderPlaced,
  removeBagItem,
  removeBooking as storeRemoveBooking,
  resetSiteSettings as storeResetSiteSettings,
  saveBag,
  saveBookings,
  saveCustomProducts,
  saveLiveDeals,
  saveProductOverrides,
  saveSiteSettings as storeSaveSiteSettings,
  toggleProductStock as storeToggleProductStock,
  updateBagItemQuantity,
  updateBookingNotificationState as storeUpdateBookingNotificationState,
  updateBookingStatus as storeUpdateBookingStatus,
  updateProductDetails as storeUpdateProductDetails,
  updateProductPrice as storeUpdateProductPrice,
} from '../lib/bookingStore';
import { SEEDED_PRODUCTS } from '../lib/catalog';
import {
  EMPTY_PENDING_PUBLISH,
  PendingPublishState,
  countPendingChanges,
  getProductSizes,
  mergeCatalogProducts,
} from '../lib/catalogSync';
import { sanitizeLiveDealPayload } from '../lib/dealsSync';
import { testConnection } from '../lib/firebase';
import {
  MallLiveConfig,
  SimulatedEmailLogEntry,
  buildBookingConfirmationEmailPayload,
  buildOrderReadyEmailPayload,
  loadSimulatedEmailLogs,
  normalizeBrandName,
  resolveMallLiveConfig,
  saveSimulatedEmailLogs,
} from '../lib/mallConfig';
import {
  buildOwnerDispatchPayload,
  dispatchBookingToOwnerPhone,
  saveLocalBookingContactDetails,
} from '../lib/ownerDispatch';
import {
  createBookingInFirestore,
  deleteCustomProductFromFirestore,
  deleteLiveDealFromFirestore,
  publishAllPendingToFirestore,
  publishCustomProductToFirestore,
  publishLiveDealToFirestore,
  publishProductOverrideToFirestore,
  publishSiteSettingsToFirestore,
  resetAndLoadClothingDemoCatalogInFirestore,
  softDeleteBookingInFirestore,
  subscribeBookings,
  subscribeLiveDeals,
  subscribePublicCatalog,
  updateBookingNotificationInFirestore,
  updateBookingStatusInFirestore,
} from '../lib/firestoreCatalog';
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
} from '../lib/types';

const MANAGER_SESSION_KEY = 'shankar_manager_unlocked_19800';
const STAFF_SESSION_KEY = 'shankar_admin_unlocked';
const PENDING_PUBLISH_KEY = 'shankar_mall_pending_publish_v1';

export type CloudSyncStatus = 'connecting' | 'live' | 'error';
export type PublishStatus = 'idle' | 'publishing' | 'published' | 'error';

function loadPendingPublish(): PendingPublishState {
  if (typeof window === 'undefined') return EMPTY_PENDING_PUBLISH;
  try {
    const raw = window.localStorage.getItem(PENDING_PUBLISH_KEY);
    if (!raw) return EMPTY_PENDING_PUBLISH;
    const parsed = JSON.parse(raw) as Partial<PendingPublishState>;
    return {
      customProductIds: Array.isArray(parsed.customProductIds) ? parsed.customProductIds : [],
      deletedCustomProductIds: Array.isArray(parsed.deletedCustomProductIds)
        ? parsed.deletedCustomProductIds
        : [],
      overrideProductIds: Array.isArray(parsed.overrideProductIds)
        ? parsed.overrideProductIds
        : [],
      siteSettingsDirty: Boolean(parsed.siteSettingsDirty),
      liveDealIds: Array.isArray(parsed.liveDealIds) ? parsed.liveDealIds : [],
      deletedLiveDealIds: Array.isArray(parsed.deletedLiveDealIds)
        ? parsed.deletedLiveDealIds
        : [],
    };
  } catch {
    return EMPTY_PENDING_PUBLISH;
  }
}

function savePendingPublish(pending: PendingPublishState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_PUBLISH_KEY, JSON.stringify(pending));
  } catch {
    // Ignore storage quota issues
  }
}

function parseReadableError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) return parsed.error;
  } catch {
    // Not JSON
  }
  return raw;
}

interface StoreContextValue {
  products: Product[];
  bag: BagItem[];
  bagSummary: ReturnType<typeof calculateBagSummary>;
  bookings: BookingRecord[];
  myBookings: BookingRecord[];
  siteSettings: SiteSettings;
  mallLiveConfig: MallLiveConfig;
  simulatedEmailLogs: SimulatedEmailLogEntry[];
  emailToast: { id: number; type: 'success' | 'error' | 'info'; message: string } | null;
  dismissEmailToast: () => void;
  confirmationModalOrder: StandardBooking | null;
  dismissConfirmationModal: () => void;
  isSectionsDrawerOpen: boolean;
  setSectionsDrawerOpen: (open: boolean) => void;
  isBagDrawerOpen: boolean;
  setBagDrawerOpen: (open: boolean) => void;
  isPinModalOpen: boolean;
  setPinModalOpen: (open: boolean) => void;
  isManagerUnlocked: boolean;
  unlockManagerWithPin: (pin: string) => boolean;
  lockManager: () => void;
  isStaffUnlocked: boolean;
  unlockStaffWithPin: (pin: string) => boolean;
  lockStaff: () => void;
  lastCreatedPass: StandardBooking | null;
  setLastCreatedPass: (pass: StandardBooking | null) => void;
  addToBag: (
    product: Product,
    variant?: string,
    quantity?: number,
    unitPrice?: number,
    unitMrp?: number
  ) => void;
  updateBagQuantity: (productId: string, variant: string, delta: number) => void;
  removeFromBag: (productId: string, variant: string) => void;
  clearBag: () => void;
  submitStandardBooking: (params: {
    customerName: string;
    customerEmail: string;
    phone?: string;
    eventAddress?: string;
    branch: BranchName;
    pickupSlot: PickupSlot;
  }) => StandardBooking;
  updateStatus: (bookingId: string, status: OrderStatus) => void;
  removeOrder: (bookingId: string) => void;
  addProduct: (input: Omit<Product, 'id' | 'slug'>) => Product;
  deleteProduct: (productId: string) => void;
  toggleStock: (productId: string, inStock: boolean) => void;
  bulkToggleStock: (productIds: string[], inStock: boolean) => void;
  editProductPrice: (productId: string, price: number, mrp?: number) => void;
  editClothingProduct: (productId: string, patch: ProductOverride) => void;
  resetClothingDemoCatalog: () => Promise<{ softDeletedCount: number; loadedCount: number }>;
  updateSiteSettings: (settings: SiteSettings) => SiteSettings;
  resetSiteDefaults: () => SiteSettings;
  liveDeals: LiveDeal[];
  saveLiveDeal: (dealInput: Omit<LiveDeal, 'id'> & { id?: string }) => LiveDeal;
  toggleLiveDealActive: (dealId: string, active: boolean) => void;
  deleteLiveDeal: (dealId: string) => void;
  refreshFromStorage: () => void;
  // Live Cloud Sync
  cloudSyncStatus: CloudSyncStatus;
  publishStatus: PublishStatus;
  publishError: string | null;
  pendingCount: number;
  lastPublishedAt: number | null;
  publishPendingNow: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [localCustomProducts, setLocalCustomProducts] = useState<Product[]>(() =>
    loadCustomProducts()
  );
  const [cloudCustomProducts, setCloudCustomProducts] = useState<Product[] | null>(null);

  const [localOverrides, setLocalOverrides] = useState<Record<string, ProductOverride>>(() =>
    loadProductOverrides()
  );
  const [cloudOverrides, setCloudOverrides] = useState<Record<string, ProductOverride> | null>(
    null
  );

  const [localSiteSettings, setLocalSiteSettings] = useState<SiteSettings>(() =>
    loadSiteSettings()
  );
  const [cloudSiteSettings, setCloudSiteSettings] = useState<SiteSettings | null>(null);

  const [localLiveDeals, setLocalLiveDeals] = useState<LiveDeal[]>(() => loadLiveDeals());
  const [cloudLiveDeals, setCloudLiveDeals] = useState<LiveDeal[] | null>(null);

  const [pendingPublish, setPendingPublish] = useState<PendingPublishState>(() =>
    loadPendingPublish()
  );

  // Optimistic in-flight trackers so UI never snaps back while Firestore write completes
  const [inFlightCustomIds, setInFlightCustomIds] = useState<string[]>([]);
  const [inFlightDeletedIds, setInFlightDeletedIds] = useState<string[]>([]);
  const [inFlightOverrideIds, setInFlightOverrideIds] = useState<string[]>([]);
  const [inFlightSettings, setInFlightSettings] = useState(false);
  const [inFlightDealIds, setInFlightDealIds] = useState<string[]>([]);
  const [inFlightDeletedDealIds, setInFlightDeletedDealIds] = useState<string[]>([]);
  const [inFlightBookingIds, setInFlightBookingIds] = useState<string[]>([]);
  const [inFlightDeletedBookingIds, setInFlightDeletedBookingIds] = useState<string[]>([]);

  // Run the one-time orders & cart restart once per device before reading saved state
  useState(() => {
    applyOneTimeOrdersAndCartReset();
    return true;
  });

  const [bag, setBag] = useState<BagItem[]>(() => loadBag());
  const isInitialBagMount = useRef(true);
  const [localBookings, setLocalBookings] = useState<BookingRecord[]>(() => loadBookings());
  const [deviceOrderIds, setDeviceOrderIds] = useState<string[]>(() => loadDeviceOrderIds());
  const [cloudBookings, setCloudBookings] = useState<BookingRecord[] | null>(null);

  useEffect(() => {
    if (isInitialBagMount.current) {
      isInitialBagMount.current = false;
      return;
    }
    saveBag(bag);
  }, [bag]);

  const [isSectionsDrawerOpen, setSectionsDrawerOpen] = useState(false);
  const [isBagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [isPinModalOpen, setPinModalOpen] = useState(false);
  const [isManagerUnlocked, setManagerUnlocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(MANAGER_SESSION_KEY) === '1';
    }
    return false;
  });
  const [isStaffUnlocked, setStaffUnlocked] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.sessionStorage.getItem(STAFF_SESSION_KEY) === '1';
    }
    return false;
  });
  const [lastCreatedPass, setLastCreatedPass] = useState<StandardBooking | null>(null);
  const [confirmationModalOrder, setConfirmationModalOrder] = useState<StandardBooking | null>(null);
  const [simulatedEmailLogs, setSimulatedEmailLogs] = useState<SimulatedEmailLogEntry[]>(() =>
    loadSimulatedEmailLogs()
  );
  const [emailToast, setEmailToast] = useState<{
    id: number;
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const dismissEmailToast = useCallback(() => {
    setEmailToast(null);
  }, []);

  const showEmailToast = useCallback(
    (type: 'success' | 'error' | 'info', message: string) => {
      setEmailToast({ id: Date.now() + Math.floor(Math.random() * 1000), type, message });
    },
    []
  );

  const dismissConfirmationModal = useCallback(() => {
    setConfirmationModalOrder(null);
  }, []);

  // Live Firestore Sync states
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('connecting');
  const [publishStatus, setPublishStatus] = useState<PublishStatus>('idle');
  const [publishError, setPublishError] = useState<string | null>(null);
  const [lastPublishedAt, setLastPublishedAt] = useState<number | null>(null);

  const pendingCount = useMemo(() => countPendingChanges(pendingPublish), [pendingPublish]);
  const isPortalAuthorized = isManagerUnlocked || isStaffUnlocked;

  const updatePending = useCallback(
    (updater: (prev: PendingPublishState) => PendingPublishState) => {
      setPendingPublish((prev) => {
        const next = updater(prev);
        savePendingPublish(next);
        return next;
      });
    },
    []
  );

  // Effective public catalog merges cloud state + optimistic in-flight + pending edits
  const products = useMemo(() => {
    const baseCustom = cloudCustomProducts ?? localCustomProducts;
    const deletedSet = new Set([
      ...pendingPublish.deletedCustomProductIds,
      ...inFlightDeletedIds,
    ]);
    const activeLocalCustomSet = new Set([
      ...pendingPublish.customProductIds,
      ...inFlightCustomIds,
    ]);

    const customMerged: Product[] = [];
    const seenCustom = new Set<string>();

    for (const p of localCustomProducts) {
      if (activeLocalCustomSet.has(p.id) && !deletedSet.has(p.id)) {
        customMerged.push(p);
        seenCustom.add(p.id);
      }
    }
    for (const p of baseCustom) {
      if (!seenCustom.has(p.id) && !deletedSet.has(p.id)) {
        customMerged.push(p);
        seenCustom.add(p.id);
      }
    }

    const baseOverrides: Record<string, ProductOverride> = {
      ...(cloudOverrides ?? localOverrides),
    };
    const activeLocalOverrides = new Set([
      ...pendingPublish.overrideProductIds,
      ...inFlightOverrideIds,
    ]);
    for (const id of activeLocalOverrides) {
      if (localOverrides[id]) {
        baseOverrides[id] = localOverrides[id];
      }
    }

    return mergeCatalogProducts(SEEDED_PRODUCTS, customMerged, baseOverrides);
  }, [
    cloudCustomProducts,
    cloudOverrides,
    inFlightCustomIds,
    inFlightDeletedIds,
    inFlightOverrideIds,
    localCustomProducts,
    localOverrides,
    pendingPublish,
  ]);

  const siteSettings = useMemo(() => {
    const raw =
      pendingPublish.siteSettingsDirty || inFlightSettings
        ? localSiteSettings
        : cloudSiteSettings ?? localSiteSettings ?? DEFAULT_SITE_SETTINGS;
    return {
      ...raw,
      mallName: normalizeBrandName(raw.mallName),
    };
  }, [cloudSiteSettings, inFlightSettings, localSiteSettings, pendingPublish.siteSettingsDirty]);

  const mallLiveConfig = useMemo(() => resolveMallLiveConfig(siteSettings), [siteSettings]);

  const liveDeals = useMemo(() => {
    const baseDeals = cloudLiveDeals ?? localLiveDeals;
    const deletedSet = new Set([
      ...(pendingPublish.deletedLiveDealIds ?? []),
      ...inFlightDeletedDealIds,
    ]);
    const localPrioritySet = new Set([
      ...(pendingPublish.liveDealIds ?? []),
      ...inFlightDealIds,
    ]);

    const merged: LiveDeal[] = [];
    const seen = new Set<string>();

    for (const d of localLiveDeals) {
      if (localPrioritySet.has(d.id) && !deletedSet.has(d.id) && !d.deleted) {
        merged.push(d);
        seen.add(d.id);
      }
    }
    for (const d of baseDeals) {
      if (!seen.has(d.id) && !deletedSet.has(d.id) && !d.deleted) {
        merged.push(d);
        seen.add(d.id);
      }
    }
    return merged.sort((a, b) => a.endsAt - b.endsAt);
  }, [
    cloudLiveDeals,
    inFlightDealIds,
    inFlightDeletedDealIds,
    localLiveDeals,
    pendingPublish.deletedLiveDealIds,
    pendingPublish.liveDealIds,
  ]);

  // Use live Firestore bookings as authoritative once loaded; keep only in-flight local orders
  // while their write completes so deleted/stale orders never linger on storefront or manager pages.
  const bookings = useMemo(() => {
    const localMap = new Map<string, BookingRecord>();
    for (const b of localBookings) {
      if (!isLegacyFakeBooking(b)) {
        localMap.set(b.id, b);
      }
    }

    const deletedSet = new Set(inFlightDeletedBookingIds);
    const inFlightSet = new Set(inFlightBookingIds);

    if (cloudBookings === null) {
      return Array.from(localMap.values())
        .filter((b) => !deletedSet.has(b.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    const map = new Map<string, BookingRecord>();
    for (const cb of cloudBookings) {
      if (isLegacyFakeBooking(cb) || deletedSet.has(cb.id)) continue;
      const localMatch = localMap.get(cb.id);
      map.set(cb.id, {
        ...cb,
        ...(localMatch?.phone && !cb.phone ? { phone: localMatch.phone } : {}),
        ...(localMatch?.customerEmail && !cb.customerEmail
          ? { customerEmail: localMatch.customerEmail }
          : {}),
        ...(localMatch?.emailNotificationStatus &&
        (!cb.emailNotificationStatus || cb.emailNotificationStatus === 'none')
          ? {
              emailNotificationStatus: localMatch.emailNotificationStatus,
              emailNotificationNote: localMatch.emailNotificationNote,
              emailNotificationUpdatedAt: localMatch.emailNotificationUpdatedAt,
            }
          : {}),
      });
    }
    for (const lb of localMap.values()) {
      if (inFlightSet.has(lb.id) && !deletedSet.has(lb.id) && !map.has(lb.id)) {
        map.set(lb.id, lb);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [cloudBookings, inFlightBookingIds, inFlightDeletedBookingIds, localBookings]);

  // Customer-facing orders strictly scoped to orders placed on this device
  const myBookings = useMemo(
    () => filterDeviceBookings(bookings, deviceOrderIds),
    [bookings, deviceOrderIds]
  );

  const latestRef = useRef({
    pendingPublish,
    localCustomProducts,
    localOverrides,
    products,
    localSiteSettings,
    siteSettings,
    mallLiveConfig,
    localLiveDeals,
    isPortalAuthorized,
    bookings,
  });
  latestRef.current = {
    pendingPublish,
    localCustomProducts,
    localOverrides,
    products,
    localSiteSettings,
    siteSettings,
    mallLiveConfig,
    localLiveDeals,
    isPortalAuthorized,
    bookings,
  };

  const publishPendingNow = useCallback(async () => {
    const snap = latestRef.current;
    if (!snap.isPortalAuthorized) return;
    if (countPendingChanges(snap.pendingPublish) === 0) {
      setPublishStatus('published');
      return;
    }
    setPublishStatus('publishing');
    setPublishError(null);
    try {
      await publishAllPendingToFirestore({
        pending: snap.pendingPublish,
        customProducts: snap.localCustomProducts,
        overrides: snap.localOverrides,
        allProducts: snap.products,
        siteSettings: snap.localSiteSettings,
        liveDeals: snap.localLiveDeals,
        managerPin: MANAGER_PIN,
      });
      updatePending(() => EMPTY_PENDING_PUBLISH);
      setPublishStatus('published');
      setLastPublishedAt(Date.now());
    } catch (err) {
      setPublishStatus('error');
      setPublishError(parseReadableError(err, 'Failed to publish changes to live store.'));
    }
  }, [updatePending]);

  // 1. Validate Firestore connectivity & subscribe to real-time catalog, deals, and Express Counter bookings
  useEffect(() => {
    void testConnection().then((ok) => {
      if (ok) {
        setCloudSyncStatus((prev) => (prev === 'connecting' ? 'live' : prev));
      }
    });
    const unsubscribeCatalog = subscribePublicCatalog({
      onCustomProducts: (items) => setCloudCustomProducts(items),
      onOverrides: (overrides) => setCloudOverrides(overrides),
      onSiteSettings: (settings) => setCloudSiteSettings(settings),
      onConnected: () => setCloudSyncStatus('live'),
      onError: () => setCloudSyncStatus('error'),
    });
    const unsubscribeDeals = subscribeLiveDeals({
      onDeals: (deals) => setCloudLiveDeals(deals),
      onConnected: () => setCloudSyncStatus('live'),
      onError: () => setCloudSyncStatus('error'),
    });
    const unsubscribeBookings = subscribeBookings({
      onBookings: (remote) => setCloudBookings(remote),
      onConnected: () => setCloudSyncStatus('live'),
      onError: () => setCloudSyncStatus('error'),
    });
    return () => {
      unsubscribeCatalog();
      unsubscribeDeals();
      unsubscribeBookings();
    };
  }, []);

  // 2. Automatically sync any queued changes as soon as portal PIN is unlocked
  useEffect(() => {
    if (isPortalAuthorized) {
      void testConnection().then((ok) => {
        if (ok) setCloudSyncStatus('live');
      });
      if (pendingCount > 0) {
        void publishPendingNow();
      }
    }
  }, [isPortalAuthorized, pendingCount, publishPendingNow]);

  const refreshFromStorage = useCallback(() => {
    setLocalCustomProducts(loadCustomProducts());
    setLocalOverrides(loadProductOverrides());
    setBag(loadBag());
    setLocalBookings(loadBookings());
    setDeviceOrderIds(loadDeviceOrderIds());
    setLocalSiteSettings(loadSiteSettings());
    setLocalLiveDeals(loadLiveDeals());
  }, []);

  useEffect(() => {
    const onStorage = () => refreshFromStorage();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshFromStorage]);

  const unlockManagerWithPin = useCallback((pin: string): boolean => {
    if (pin.trim() === MANAGER_PIN) {
      setManagerUnlocked(true);
      setStaffUnlocked(true);
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(MANAGER_SESSION_KEY, '1');
        window.sessionStorage.setItem(STAFF_SESSION_KEY, '1');
      }
      void testConnection().then((ok) => {
        if (ok) setCloudSyncStatus('live');
      });
      return true;
    }
    return false;
  }, []);

  const lockManager = useCallback(() => {
    setManagerUnlocked(false);
    setStaffUnlocked(false);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(MANAGER_SESSION_KEY);
      window.sessionStorage.removeItem(STAFF_SESSION_KEY);
    }
  }, []);

  const unlockStaffWithPin = useCallback((pin: string): boolean => {
    const clean = pin.trim();
    if (clean === MANAGER_PIN) {
      setStaffUnlocked(true);
      setManagerUnlocked(true);
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(STAFF_SESSION_KEY, '1');
        window.sessionStorage.setItem(MANAGER_SESSION_KEY, '1');
      }
      void testConnection().then((ok) => {
        if (ok) setCloudSyncStatus('live');
      });
      return true;
    }
    if (clean === ADMIN_PIN) {
      setStaffUnlocked(true);
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(STAFF_SESSION_KEY, '1');
      }
      void testConnection().then((ok) => {
        if (ok) setCloudSyncStatus('live');
      });
      return true;
    }
    return false;
  }, []);

  const lockStaff = useCallback(() => {
    setStaffUnlocked(false);
    setManagerUnlocked(false);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STAFF_SESSION_KEY);
      window.sessionStorage.removeItem(MANAGER_SESSION_KEY);
    }
  }, []);

  const addToBag = useCallback(
    (
      product: Product,
      variant?: string,
      quantity = 1,
      unitPrice?: number,
      unitMrp?: number
    ) => {
      if (!product.inStock) return;
      const productSizes = getProductSizes(product);
      const matchedSize = variant
        ? productSizes.find((s) => s.size === variant)
        : productSizes.find((s) => s.inStock) || productSizes[0];
      if (matchedSize && !matchedSize.inStock) return;

      const chosenVariant =
        (variant || matchedSize?.size || product.variants?.[0] || product.unit || 'Standard').trim() ||
        'Standard';
      const resolvedPrice = Math.max(
        1,
        typeof unitPrice === 'number' && Number.isFinite(unitPrice) && unitPrice > 0
          ? Math.round(unitPrice)
          : Math.round(matchedSize?.price ?? product.price) || 1
      );
      const resolvedMrp = Math.max(
        resolvedPrice,
        typeof unitMrp === 'number' && Number.isFinite(unitMrp) && unitMrp > 0
          ? Math.round(unitMrp)
          : Math.round(matchedSize?.mrp ?? product.mrp) || resolvedPrice
      );
      const safeQuantity = Math.max(1, Math.floor(Number(quantity) || 1));

      setLastCreatedPass(null);
      setBag((prev) => {
        const next = addBagItem(prev, {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          variant: chosenVariant,
          price: resolvedPrice,
          mrp: resolvedMrp,
          image: product.image,
          quantity: safeQuantity,
        });
        saveBag(next);
        return next;
      });
    },
    []
  );

  const updateBagQuantity = useCallback((productId: string, variant: string, delta: number) => {
    setBag((prev) => {
      const next = updateBagItemQuantity(prev, productId, variant, delta);
      saveBag(next);
      return next;
    });
  }, []);

  const removeFromBag = useCallback((productId: string, variant: string) => {
    setBag((prev) => {
      const next = removeBagItem(prev, productId, variant);
      saveBag(next);
      return next;
    });
  }, []);

  const clearBag = useCallback(() => {
    saveBag([]);
    setBag([]);
  }, []);

  const appendEmailLog = useCallback((entry: SimulatedEmailLogEntry) => {
    setSimulatedEmailLogs((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      saveSimulatedEmailLogs(next);
      return next;
    });
  }, []);

  const submitStandardBooking = useCallback(
    (params: {
      customerName: string;
      customerEmail: string;
      phone?: string;
      eventAddress?: string;
      branch: BranchName;
      pickupSlot: PickupSlot;
    }) => {
      const itemsToOrder = bag.filter((item) => !item.orderPlaced);
      if (!itemsToOrder.length) {
        throw new Error('All items in your bag already have an order placed.');
      }
      const existingCodes = [
        ...(cloudBookings ?? []).map((b) => b.pickupCode || b.id),
        ...localBookings.map((b) => b.pickupCode || b.id),
      ];
      const { eventAddress = '', ...bookingParams } = params;
      const record = storeCreateStandardBooking(
        {
          ...bookingParams,
          items: itemsToOrder,
        },
        undefined,
        existingCodes
      );
      if (eventAddress.trim() || params.phone?.trim()) {
        saveLocalBookingContactDetails(record.id, {
          eventAddress: eventAddress.trim(),
          customerEmail: params.customerEmail,
          customerPhone: params.phone?.trim() || '',
        });
      }
      setLocalBookings(loadBookings());
      setDeviceOrderIds(loadDeviceOrderIds());
      // Keep items in the cart and mark the ordered items as "Order Placed"
      setBag((prev) => {
        const next = markBagItemsOrderPlaced(prev, itemsToOrder, record.id, record.pickupCode);
        saveBag(next);
        return next;
      });
      setLastCreatedPass(record);
      setConfirmationModalOrder(record);
      setInFlightBookingIds((prev) => Array.from(new Set([...prev, record.id])));
      void createBookingInFirestore(record)
        .then(() => {
          setCloudSyncStatus('live');
        })
        .catch(() => {
          // Already persisted locally in localStorage as fallback
        })
        .finally(() => {
          setInFlightBookingIds((prev) => prev.filter((id) => id !== record.id));
        });

      // Prepare single-owner phone dispatch (standby while ENABLE_OWNER_PHONE_DISPATCH is false)
      const ownerPayload = buildOwnerDispatchPayload({
        booking: record,
        eventAddress: eventAddress.trim(),
        customerEmail: params.customerEmail,
        customerPhone: params.phone?.trim() || '',
      });
      const dispatchOutcome = dispatchBookingToOwnerPhone(ownerPayload);
      if (dispatchOutcome.mode === 'standby') {
        console.info('[Catering Owner Phone Dispatch - Standby]', {
          orderId: ownerPayload.orderId,
          message: dispatchOutcome.message,
        });
      }

      // Trigger immediate booking confirmation email via existing Gmail/email flow
      const email = (record.customerEmail || '').trim();
      if (email) {
        const config = resolveMallLiveConfig(latestRef.current.siteSettings);
        const emailPayload = buildBookingConfirmationEmailPayload({
          booking: record,
          config,
          eventAddress: eventAddress.trim(),
          customerPhone: params.phone?.trim() || '',
        });
        const nowIso = new Date().toISOString();
        if (!config.isLiveEmailEnabled) {
          appendEmailLog({
            id: `sim-book-${Date.now()}-${record.pickupCode}`,
            orderId: record.id,
            to: emailPayload.customerEmail,
            subject: emailPayload.subject,
            bodyPreview: emailPayload.text.slice(0, 220),
            queuedAt: nowIso,
            mode: 'simulated',
            note: 'Simulated: Booking confirmation email queued',
          });
        } else {
          void fetch('/api/send-order-ready-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(emailPayload),
          })
            .then(async (response) => {
              const result = (await response.json()) as {
                ok?: boolean;
                error?: string;
                simulated?: boolean;
              };
              if (response.ok && result.ok) {
                appendEmailLog({
                  id: `live-book-${Date.now()}-${record.pickupCode}`,
                  orderId: record.id,
                  to: emailPayload.customerEmail,
                  subject: emailPayload.subject,
                  bodyPreview: emailPayload.text.slice(0, 220),
                  queuedAt: nowIso,
                  mode: 'live_sent',
                  note: `Email sent to ${emailPayload.customerEmail}`,
                });
              } else if (!result.simulated) {
                appendEmailLog({
                  id: `fail-book-${Date.now()}-${record.pickupCode}`,
                  orderId: record.id,
                  to: emailPayload.customerEmail,
                  subject: emailPayload.subject,
                  bodyPreview: emailPayload.text.slice(0, 220),
                  queuedAt: nowIso,
                  mode: 'live_failed',
                  note: result.error || 'Failed to send booking confirmation email.',
                });
              }
            })
            .catch(() => {
              // Never block booking confirmation UX on background email transport error
            });
        }
      }

      return record;
    },
    [appendEmailLog, bag, cloudBookings, localBookings]
  );

  const dispatchOrderReadyNotification = useCallback(
    async (
      booking: BookingRecord,
      statusTrigger: 'Packing' | 'Ready',
      pinToUse: string
    ) => {
      const email = (booking.customerEmail || '').trim();
      if (!email) return;

      const config = resolveMallLiveConfig(latestRef.current.siteSettings);
      const payload = buildOrderReadyEmailPayload({
        booking,
        config,
        statusTrigger,
      });
      const nowIso = new Date().toISOString();

      // Sample / Simulated Mode gate: never invoke live SMTP when isLiveEmailEnabled is false
      if (!config.isLiveEmailEnabled) {
        const simulatedNote = 'Simulated: Packed notification queued';
        console.info('[Simulated Order Notification Email]', {
          to: payload.customerEmail,
          subject: payload.subject,
          orderId: payload.orderId,
          pickupCode: payload.pickupCode,
          mode: 'simulated',
          text: payload.text,
        });
        appendEmailLog({
          id: `sim-${Date.now()}-${booking.pickupCode}`,
          orderId: booking.id,
          to: payload.customerEmail,
          subject: payload.subject,
          bodyPreview: payload.text.slice(0, 220),
          queuedAt: nowIso,
          mode: 'simulated',
          note: simulatedNote,
        });
        const nextLocal = storeUpdateBookingNotificationState(booking.id, {
          emailNotificationStatus: 'simulated_queued',
          emailNotificationNote: simulatedNote,
          emailNotificationUpdatedAt: nowIso,
        });
        setLocalBookings(nextLocal);
        void updateBookingNotificationInFirestore(
          booking,
          {
            emailNotificationStatus: 'simulated_queued',
            emailNotificationNote: simulatedNote,
            emailNotificationUpdatedAt: nowIso,
          },
          pinToUse
        ).catch(() => {
          // Local state already updated
        });
        showEmailToast('info', simulatedNote);
        return;
      }

      // Live Gmail SMTP Mode: dispatch through secure backend endpoint
      try {
        const response = await fetch('/api/send-order-ready-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const result = (await response.json()) as {
          ok?: boolean;
          simulated?: boolean;
          missingCredentials?: boolean;
          reason?: string;
          error?: string;
        };

        if (response.ok && result.ok) {
          const sentNote = `Email sent to ${payload.customerEmail}`;
          appendEmailLog({
            id: `live-${Date.now()}-${booking.pickupCode}`,
            orderId: booking.id,
            to: payload.customerEmail,
            subject: payload.subject,
            bodyPreview: payload.text.slice(0, 220),
            queuedAt: nowIso,
            mode: 'live_sent',
            note: sentNote,
          });
          setLocalBookings(
            storeUpdateBookingNotificationState(booking.id, {
              emailNotificationStatus: 'live_sent',
              emailNotificationNote: sentNote,
              emailNotificationUpdatedAt: nowIso,
            })
          );
          void updateBookingNotificationInFirestore(
            booking,
            {
              emailNotificationStatus: 'live_sent',
              emailNotificationNote: sentNote,
              emailNotificationUpdatedAt: nowIso,
            },
            pinToUse
          ).catch(() => {});
          showEmailToast('success', sentNote);
        } else if (result.simulated) {
          const simulatedNote = 'Simulated: Packed notification queued';
          setLocalBookings(
            storeUpdateBookingNotificationState(booking.id, {
              emailNotificationStatus: 'simulated_queued',
              emailNotificationNote: simulatedNote,
              emailNotificationUpdatedAt: nowIso,
            })
          );
          void updateBookingNotificationInFirestore(
            booking,
            {
              emailNotificationStatus: 'simulated_queued',
              emailNotificationNote: simulatedNote,
              emailNotificationUpdatedAt: nowIso,
            },
            pinToUse
          ).catch(() => {});
          showEmailToast('info', simulatedNote);
        } else {
          const failNote =
            result.error ||
            result.reason ||
            'Failed to send order-ready email.';
          appendEmailLog({
            id: `fail-${Date.now()}-${booking.pickupCode}`,
            orderId: booking.id,
            to: payload.customerEmail,
            subject: payload.subject,
            bodyPreview: payload.text.slice(0, 220),
            queuedAt: nowIso,
            mode: 'live_failed',
            note: failNote,
          });
          setLocalBookings(
            storeUpdateBookingNotificationState(booking.id, {
              emailNotificationStatus: 'live_failed',
              emailNotificationNote: failNote.slice(0, 240),
              emailNotificationUpdatedAt: nowIso,
            })
          );
          void updateBookingNotificationInFirestore(
            booking,
            {
              emailNotificationStatus: 'live_failed',
              emailNotificationNote: failNote.slice(0, 240),
              emailNotificationUpdatedAt: nowIso,
            },
            pinToUse
          ).catch(() => {});
          showEmailToast('error', failNote);
        }
      } catch (err) {
        const failNote =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach email server route (/api/send-order-ready-email).';
        setLocalBookings(
          storeUpdateBookingNotificationState(booking.id, {
            emailNotificationStatus: 'live_failed',
            emailNotificationNote: failNote.slice(0, 240),
            emailNotificationUpdatedAt: nowIso,
          })
        );
        showEmailToast('error', failNote);
      }
    },
    [appendEmailLog, showEmailToast]
  );

  const updateStatus = useCallback(
    (bookingId: string, status: OrderStatus) => {
      const updated = storeUpdateBookingStatus(bookingId, status);
      setLocalBookings(updated);
      const target =
        latestRef.current.bookings.find((b) => b.id === bookingId) ||
        updated.find((b) => b.id === bookingId);
      if (target) {
        const pinToUse = isManagerUnlocked ? MANAGER_PIN : ADMIN_PIN;
        setPublishStatus('publishing');
        setPublishError(null);
        void updateBookingStatusInFirestore(target, status, pinToUse)
          .then(() => {
            setCloudSyncStatus('live');
            setPublishStatus('published');
            setLastPublishedAt(Date.now());
            if (
              (status === 'Packing' || status === 'Ready') &&
              target.customerEmail &&
              target.emailNotificationStatus !== 'live_sent'
            ) {
              void dispatchOrderReadyNotification(
                { ...target, status },
                status,
                pinToUse
              );
            }
          })
          .catch((err) => {
            setPublishStatus('error');
            setPublishError(
              err instanceof Error ? err.message : 'Unable to sync order status to Firebase.'
            );
            if (
              (status === 'Packing' || status === 'Ready') &&
              target.customerEmail &&
              target.emailNotificationStatus !== 'live_sent'
            ) {
              void dispatchOrderReadyNotification(
                { ...target, status },
                status,
                pinToUse
              );
            }
          });
      }
    },
    [dispatchOrderReadyNotification, isManagerUnlocked]
  );

  const removeOrder = useCallback((bookingId: string) => {
    const target = latestRef.current.bookings.find((b) => b.id === bookingId);
    const updated = storeRemoveBooking(bookingId);
    setLocalBookings(updated);
    setCloudBookings((prev) => (prev ? prev.filter((b) => b.id !== bookingId) : prev));
    if (target) {
      setInFlightDeletedBookingIds((prev) => Array.from(new Set([...prev, bookingId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void softDeleteBookingInFirestore(target, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          setPublishStatus('error');
          setPublishError(
            err instanceof Error ? err.message : 'Unable to remove order from Firebase.'
          );
        })
        .finally(() => {
          setInFlightDeletedBookingIds((prev) => prev.filter((id) => id !== bookingId));
        });
    }
  }, []);

  const addProduct = useCallback(
    (input: Omit<Product, 'id' | 'slug'>) => {
      const created = storeAddCustomProduct(input);
      setLocalCustomProducts(loadCustomProducts());

      setInFlightCustomIds((prev) => Array.from(new Set([...prev, created.id])));
      setPublishStatus('publishing');
      setPublishError(null);
      void publishCustomProductToFirestore(created, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            customProductIds: Array.from(new Set([...prev.customProductIds, created.id])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish new product.'));
        })
        .finally(() => {
          setInFlightCustomIds((prev) => prev.filter((id) => id !== created.id));
        });

      return created;
    },
    [updatePending]
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      storeDeleteCustomProduct(productId);
      setLocalCustomProducts(loadCustomProducts());
      setLocalOverrides(loadProductOverrides());

      setInFlightDeletedIds((prev) => Array.from(new Set([...prev, productId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void deleteCustomProductFromFirestore(productId, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            customProductIds: prev.customProductIds.filter((id) => id !== productId),
            deletedCustomProductIds: Array.from(
              new Set([...prev.deletedCustomProductIds, productId])
            ),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not delete product from live store.'));
        })
        .finally(() => {
          setInFlightDeletedIds((prev) => prev.filter((id) => id !== productId));
        });
    },
    [updatePending]
  );

  const toggleStock = useCallback(
    (productId: string, inStock: boolean) => {
      storeToggleProductStock(productId, inStock);
      const nextOverrides = loadProductOverrides();
      setLocalOverrides(nextOverrides);
      const currentProduct = products.find((p) => p.id === productId);
      const updatedSizes = currentProduct?.sizes?.map((s) => ({ ...s, inStock }));
      const override: ProductOverride = {
        ...(nextOverrides[productId] || {}),
        inStock,
        ...(updatedSizes ? { sizes: updatedSizes } : {}),
      };
      nextOverrides[productId] = override;
      saveProductOverrides(nextOverrides);
      setLocalOverrides(nextOverrides);

      setInFlightOverrideIds((prev) => Array.from(new Set([...prev, productId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void publishProductOverrideToFirestore(
        productId,
        override,
        currentProduct?.inStock ?? inStock,
        MANAGER_PIN
      )
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            overrideProductIds: Array.from(new Set([...prev.overrideProductIds, productId])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish stock status.'));
        })
        .finally(() => {
          setInFlightOverrideIds((prev) => prev.filter((id) => id !== productId));
        });
    },
    [products, updatePending]
  );

  const bulkToggleStock = useCallback(
    (productIds: string[], inStock: boolean) => {
      if (productIds.length === 0) return;
      const nextOverrides = { ...loadProductOverrides() };
      const targetUpdates: Array<{ id: string; override: ProductOverride }> = [];

      for (const id of productIds) {
        const currentProduct = products.find((p) => p.id === id);
        const updatedSizes = currentProduct?.sizes?.map((s) => ({ ...s, inStock }));
        const override: ProductOverride = {
          ...(nextOverrides[id] || {}),
          inStock,
          ...(updatedSizes ? { sizes: updatedSizes } : {}),
        };
        nextOverrides[id] = override;
        targetUpdates.push({ id, override });
      }
      saveProductOverrides(nextOverrides);
      setLocalOverrides(nextOverrides);

      setInFlightOverrideIds((prev) => Array.from(new Set([...prev, ...productIds])));
      setPublishStatus('publishing');
      setPublishError(null);

      void Promise.all(
        targetUpdates.map(({ id, override }) =>
          publishProductOverrideToFirestore(id, override, inStock, MANAGER_PIN)
        )
      )
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            overrideProductIds: Array.from(new Set([...prev.overrideProductIds, ...productIds])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish bulk stock status.'));
        })
        .finally(() => {
          setInFlightOverrideIds((prev) => prev.filter((id) => !productIds.includes(id)));
        });
    },
    [products, updatePending]
  );

  const editProductPrice = useCallback(
    (productId: string, price: number, mrp?: number) => {
      storeUpdateProductPrice(productId, price, mrp);
      const nextOverrides = loadProductOverrides();
      setLocalOverrides(nextOverrides);
      const currentProduct = products.find((p) => p.id === productId);
      const override = nextOverrides[productId] || {
        inStock: currentProduct?.inStock ?? true,
        price,
        mrp,
      };

      setInFlightOverrideIds((prev) => Array.from(new Set([...prev, productId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void publishProductOverrideToFirestore(
        productId,
        override,
        currentProduct?.inStock ?? true,
        MANAGER_PIN
      )
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            overrideProductIds: Array.from(new Set([...prev.overrideProductIds, productId])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish price update.'));
        })
        .finally(() => {
          setInFlightOverrideIds((prev) => prev.filter((id) => id !== productId));
        });
    },
    [products, updatePending]
  );

  const editClothingProduct = useCallback(
    (productId: string, patch: ProductOverride) => {
      storeUpdateProductDetails(productId, patch);
      const nextOverrides = loadProductOverrides();
      const nextCustom = loadCustomProducts();
      setLocalOverrides(nextOverrides);
      setLocalCustomProducts(nextCustom);

      const customProduct = nextCustom.find((p) => p.id === productId);
      const currentProduct = products.find((p) => p.id === productId);
      const override = nextOverrides[productId] || patch;

      setInFlightOverrideIds((prev) => Array.from(new Set([...prev, productId])));
      setPublishStatus('publishing');
      setPublishError(null);

      const cloudPromise = customProduct
        ? publishCustomProductToFirestore(customProduct, MANAGER_PIN)
        : publishProductOverrideToFirestore(
            productId,
            override,
            currentProduct?.inStock ?? true,
            MANAGER_PIN
          );

      void cloudPromise
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            ...(customProduct
              ? { customProductIds: Array.from(new Set([...prev.customProductIds, productId])) }
              : {
                  overrideProductIds: Array.from(
                    new Set([...prev.overrideProductIds, productId])
                  ),
                }),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish catering menu updates.'));
        })
        .finally(() => {
          setInFlightOverrideIds((prev) => prev.filter((id) => id !== productId));
        });
    },
    [products, updatePending]
  );

  const resetClothingDemoCatalog = useCallback(async () => {
    setPublishStatus('publishing');
    setPublishError(null);
    try {
      const mergedSettings: SiteSettings = {
        ...DEFAULT_SITE_SETTINGS,
        mallName: siteSettings.mallName || DEFAULT_SITE_SETTINGS.mallName,
        mallPhone: siteSettings.mallPhone ?? DEFAULT_SITE_SETTINGS.mallPhone,
        mallEmail: siteSettings.mallEmail ?? DEFAULT_SITE_SETTINGS.mallEmail,
        mallAddress: siteSettings.mallAddress ?? DEFAULT_SITE_SETTINGS.mallAddress,
        isLiveEmailEnabled:
          siteSettings.isLiveEmailEnabled ?? DEFAULT_SITE_SETTINGS.isLiveEmailEnabled,
      };
      const result = await resetAndLoadClothingDemoCatalogInFirestore({
        seededProducts: SEEDED_PRODUCTS,
        defaultSettings: mergedSettings,
        managerPin: MANAGER_PIN,
      });
      saveCustomProducts([]);
      saveProductOverrides({});
      saveLiveDeals([]);
      const cleanSettings = storeSaveSiteSettings(mergedSettings);
      setLocalCustomProducts([]);
      setLocalOverrides({});
      setLocalLiveDeals([]);
      setLocalSiteSettings(cleanSettings);
      saveBookings([]);
      setLocalBookings(loadBookings());
      updatePending(() => EMPTY_PENDING_PUBLISH);
      setCloudSyncStatus('live');
      setPublishStatus('published');
      setLastPublishedAt(Date.now());
      return result;
    } catch (err) {
      setPublishStatus('error');
      const msg = parseReadableError(err, 'Could not sync catering packages in Firestore.');
      setPublishError(msg);
      throw new Error(msg);
    }
  }, [siteSettings, updatePending]);

  const updateSiteSettings = useCallback(
    (settings: SiteSettings) => {
      const saved = storeSaveSiteSettings(settings);
      setLocalSiteSettings(saved);

      setInFlightSettings(true);
      setPublishStatus('publishing');
      setPublishError(null);
      void publishSiteSettingsToFirestore(saved, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({ ...prev, siteSettingsDirty: true }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish storefront text.'));
        })
        .finally(() => {
          setInFlightSettings(false);
        });

      return saved;
    },
    [updatePending]
  );

  const resetSiteDefaults = useCallback(() => {
    const defaults = storeResetSiteSettings();
    setLocalSiteSettings(defaults);

    setInFlightSettings(true);
    setPublishStatus('publishing');
    setPublishError(null);
    void publishSiteSettingsToFirestore(defaults, MANAGER_PIN)
      .then(() => {
        setCloudSyncStatus('live');
        setPublishStatus('published');
        setLastPublishedAt(Date.now());
      })
      .catch((err) => {
        updatePending((prev) => ({ ...prev, siteSettingsDirty: true }));
        setPublishStatus('error');
        setPublishError(parseReadableError(err, 'Could not publish default storefront text.'));
      })
      .finally(() => {
        setInFlightSettings(false);
      });

    return defaults;
  }, [updatePending]);

  const saveLiveDeal = useCallback(
    (dealInput: Omit<LiveDeal, 'id'> & { id?: string }): LiveDeal => {
      const id = dealInput.id && dealInput.id.trim() ? dealInput.id.trim() : `deal-${Date.now()}`;
      const sanitized = sanitizeLiveDealPayload({ ...dealInput, id, deleted: false }, MANAGER_PIN);
      const savedDeal: LiveDeal = {
        id: sanitized.id,
        title: sanitized.title,
        offerPrice: sanitized.offerPrice,
        originalMrp: sanitized.originalMrp,
        discountPct: sanitized.discountPct,
        linkedProductId: sanitized.linkedProductId,
        ...(sanitized.dealSize ? { dealSize: sanitized.dealSize } : {}),
        linkedSectionSlug: sanitized.linkedSectionSlug,
        badgeText: sanitized.badgeText,
        image: sanitized.image,
        promoVideoUrl: sanitized.promoVideoUrl,
        endsAt: sanitized.endsAt,
        active: sanitized.active,
        deleted: false,
      };

      setLocalLiveDeals((prev) => {
        const idx = prev.findIndex((d) => d.id === savedDeal.id);
        const next =
          idx >= 0
            ? prev.map((d, i) => (i === idx ? savedDeal : d))
            : [savedDeal, ...prev];
        saveLiveDeals(next);
        return next;
      });

      setInFlightDealIds((prev) => Array.from(new Set([...prev, savedDeal.id])));
      setPublishStatus('publishing');
      setPublishError(null);
      void publishLiveDealToFirestore(savedDeal, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            liveDealIds: Array.from(new Set([...(prev.liveDealIds ?? []), savedDeal.id])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not publish live deal.'));
        })
        .finally(() => {
          setInFlightDealIds((prev) => prev.filter((item) => item !== savedDeal.id));
        });

      return savedDeal;
    },
    [updatePending]
  );

  const toggleLiveDealActive = useCallback(
    (dealId: string, active: boolean) => {
      const current = liveDeals.find((d) => d.id === dealId);
      if (!current) return;
      const updated: LiveDeal = { ...current, active };

      setLocalLiveDeals((prev) => {
        const exists = prev.some((d) => d.id === dealId);
        const next = exists
          ? prev.map((d) => (d.id === dealId ? updated : d))
          : [updated, ...prev];
        saveLiveDeals(next);
        return next;
      });

      setInFlightDealIds((prev) => Array.from(new Set([...prev, dealId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void publishLiveDealToFirestore(updated, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            liveDealIds: Array.from(new Set([...(prev.liveDealIds ?? []), dealId])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not toggle live deal status.'));
        })
        .finally(() => {
          setInFlightDealIds((prev) => prev.filter((item) => item !== dealId));
        });
    },
    [liveDeals, updatePending]
  );

  const deleteLiveDeal = useCallback(
    (dealId: string) => {
      setLocalLiveDeals((prev) => {
        const next = prev.filter((d) => d.id !== dealId);
        saveLiveDeals(next);
        return next;
      });

      setInFlightDeletedDealIds((prev) => Array.from(new Set([...prev, dealId])));
      setPublishStatus('publishing');
      setPublishError(null);
      void deleteLiveDealFromFirestore(dealId, MANAGER_PIN)
        .then(() => {
          setCloudSyncStatus('live');
          setPublishStatus('published');
          setLastPublishedAt(Date.now());
        })
        .catch((err) => {
          updatePending((prev) => ({
            ...prev,
            liveDealIds: (prev.liveDealIds ?? []).filter((id) => id !== dealId),
            deletedLiveDealIds: Array.from(new Set([...(prev.deletedLiveDealIds ?? []), dealId])),
          }));
          setPublishStatus('error');
          setPublishError(parseReadableError(err, 'Could not delete live deal from store.'));
        })
        .finally(() => {
          setInFlightDeletedDealIds((prev) => prev.filter((item) => item !== dealId));
        });
    },
    [updatePending]
  );

  const bagSummary = useMemo(() => calculateBagSummary(bag), [bag]);

  const contextValue = useMemo<StoreContextValue>(
    () => ({
      products,
      bag,
      bagSummary,
      bookings,
      myBookings,
      siteSettings,
      mallLiveConfig,
      simulatedEmailLogs,
      emailToast,
      dismissEmailToast,
      confirmationModalOrder,
      dismissConfirmationModal,
      isSectionsDrawerOpen,
      setSectionsDrawerOpen,
      isBagDrawerOpen,
      setBagDrawerOpen,
      isPinModalOpen,
      setPinModalOpen,
      isManagerUnlocked,
      unlockManagerWithPin,
      lockManager,
      isStaffUnlocked,
      unlockStaffWithPin,
      lockStaff,
      lastCreatedPass,
      setLastCreatedPass,
      addToBag,
      updateBagQuantity,
      removeFromBag,
      clearBag,
      submitStandardBooking,
      updateStatus,
      removeOrder,
      addProduct,
      deleteProduct,
      toggleStock,
      bulkToggleStock,
      editProductPrice,
      editClothingProduct,
      resetClothingDemoCatalog,
      updateSiteSettings,
      resetSiteDefaults,
      liveDeals,
      saveLiveDeal,
      toggleLiveDealActive,
      deleteLiveDeal,
      refreshFromStorage,
      cloudSyncStatus,
      publishStatus,
      publishError,
      pendingCount,
      lastPublishedAt,
      publishPendingNow,
    }),
    [
      products,
      bag,
      bagSummary,
      bookings,
      myBookings,
      siteSettings,
      mallLiveConfig,
      simulatedEmailLogs,
      emailToast,
      dismissEmailToast,
      confirmationModalOrder,
      dismissConfirmationModal,
      isSectionsDrawerOpen,
      isBagDrawerOpen,
      isPinModalOpen,
      isManagerUnlocked,
      unlockManagerWithPin,
      lockManager,
      isStaffUnlocked,
      unlockStaffWithPin,
      lockStaff,
      lastCreatedPass,
      addToBag,
      updateBagQuantity,
      removeFromBag,
      clearBag,
      submitStandardBooking,
      updateStatus,
      removeOrder,
      addProduct,
      deleteProduct,
      toggleStock,
      bulkToggleStock,
      editProductPrice,
      editClothingProduct,
      resetClothingDemoCatalog,
      updateSiteSettings,
      resetSiteDefaults,
      liveDeals,
      saveLiveDeal,
      toggleLiveDealActive,
      deleteLiveDeal,
      refreshFromStorage,
      cloudSyncStatus,
      publishStatus,
      publishError,
      pendingCount,
      lastPublishedAt,
      publishPendingNow,
    ]
  );

  return <StoreContext.Provider value={contextValue}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
