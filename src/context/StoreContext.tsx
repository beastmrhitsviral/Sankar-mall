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
  addCustomProduct as storeAddCustomProduct,
  calculateBagSummary,
  createPhotoListRequest as storeCreatePhotoListRequest,
  createStandardBooking as storeCreateStandardBooking,
  deleteCustomProduct as storeDeleteCustomProduct,
  loadBag,
  loadBookings,
  loadCustomProducts,
  loadLiveDeals,
  loadProductOverrides,
  loadSiteSettings,
  resetSiteSettings as storeResetSiteSettings,
  saveBag,
  saveLiveDeals,
  saveSiteSettings as storeSaveSiteSettings,
  toggleProductStock as storeToggleProductStock,
  updateBookingStatus as storeUpdateBookingStatus,
  updateProductPrice as storeUpdateProductPrice,
} from '../lib/bookingStore';
import { SEEDED_PRODUCTS } from '../lib/catalog';
import {
  EMPTY_PENDING_PUBLISH,
  PendingPublishState,
  countPendingChanges,
  mergeCatalogProducts,
} from '../lib/catalogSync';
import { sanitizeLiveDealPayload } from '../lib/dealsSync';
import { testConnection } from '../lib/firebase';
import {
  deleteCustomProductFromFirestore,
  deleteLiveDealFromFirestore,
  publishAllPendingToFirestore,
  publishCustomProductToFirestore,
  publishLiveDealToFirestore,
  publishProductOverrideToFirestore,
  publishSiteSettingsToFirestore,
  subscribeLiveDeals,
  subscribePublicCatalog,
} from '../lib/firestoreCatalog';
import {
  BagItem,
  BookingRecord,
  BranchName,
  LiveDeal,
  OrderStatus,
  PhotoListRequest,
  PickupSlot,
  Product,
  ProductOverride,
  SiteSettings,
  StandardBooking,
} from '../lib/types';

const MANAGER_SESSION_KEY = 'shankar_manager_unlocked_2014';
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
  siteSettings: SiteSettings;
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
  addToBag: (product: Product, variant?: string, quantity?: number) => void;
  updateBagQuantity: (productId: string, variant: string, delta: number) => void;
  removeFromBag: (productId: string, variant: string) => void;
  clearBag: () => void;
  submitStandardBooking: (params: {
    customerName: string;
    phone: string;
    branch: BranchName;
    pickupSlot: PickupSlot;
  }) => StandardBooking;
  submitPhotoList: (params: {
    customerName: string;
    phone: string;
    branch: BranchName;
    pickupSlot: PickupSlot;
    listText: string;
    photoDataUrl?: string;
    photoFileName?: string;
  }) => PhotoListRequest;
  updateStatus: (bookingId: string, status: OrderStatus) => void;
  addProduct: (input: Omit<Product, 'id' | 'slug'>) => Product;
  deleteProduct: (productId: string) => void;
  toggleStock: (productId: string, inStock: boolean) => void;
  editProductPrice: (productId: string, price: number, mrp?: number) => void;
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

  const [bag, setBag] = useState<BagItem[]>(() => loadBag());
  const [localBookings, setLocalBookings] = useState<BookingRecord[]>(() => loadBookings());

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
    if (pendingPublish.siteSettingsDirty || inFlightSettings) return localSiteSettings;
    return cloudSiteSettings ?? localSiteSettings ?? DEFAULT_SITE_SETTINGS;
  }, [cloudSiteSettings, inFlightSettings, localSiteSettings, pendingPublish.siteSettingsDirty]);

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

  const bookings = localBookings;

  const latestRef = useRef({
    pendingPublish,
    localCustomProducts,
    localOverrides,
    products,
    localSiteSettings,
    localLiveDeals,
    isPortalAuthorized,
  });
  latestRef.current = {
    pendingPublish,
    localCustomProducts,
    localOverrides,
    products,
    localSiteSettings,
    localLiveDeals,
    isPortalAuthorized,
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

  // 1. Validate Firestore connectivity & subscribe to real-time public storefront catalog & live deals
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
    return () => {
      unsubscribeCatalog();
      unsubscribeDeals();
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
    (product: Product, variant?: string, quantity = 1) => {
      if (!product.inStock) return;
      const chosenVariant = variant || product.variants[0] || product.unit;
      setLastCreatedPass(null);
      setBag((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.variant === chosenVariant
        );
        let next: BagItem[];
        if (idx >= 0) {
          next = prev.map((item, i) =>
            i === idx ? { ...item, quantity: item.quantity + quantity } : item
          );
        } else {
          next = [
            ...prev,
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              brand: product.brand,
              variant: chosenVariant,
              price: product.price,
              mrp: product.mrp,
              image: product.image,
              quantity,
            },
          ];
        }
        saveBag(next);
        return next;
      });
    },
    []
  );

  const updateBagQuantity = useCallback((productId: string, variant: string, delta: number) => {
    setBag((prev) => {
      const next = prev
        .map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0);
      saveBag(next);
      return next;
    });
  }, []);

  const removeFromBag = useCallback((productId: string, variant: string) => {
    setBag((prev) => {
      const next = prev.filter(
        (item) => !(item.productId === productId && item.variant === variant)
      );
      saveBag(next);
      return next;
    });
  }, []);

  const clearBag = useCallback(() => {
    saveBag([]);
    setBag([]);
  }, []);

  const submitStandardBooking = useCallback(
    (params: {
      customerName: string;
      phone: string;
      branch: BranchName;
      pickupSlot: PickupSlot;
    }) => {
      const record = storeCreateStandardBooking({
        ...params,
        items: bag,
      });
      setLocalBookings(loadBookings());
      clearBag();
      setLastCreatedPass(record);
      return record;
    },
    [bag, clearBag]
  );

  const submitPhotoList = useCallback(
    (params: {
      customerName: string;
      phone: string;
      branch: BranchName;
      pickupSlot: PickupSlot;
      listText: string;
      photoDataUrl?: string;
      photoFileName?: string;
    }) => {
      const record = storeCreatePhotoListRequest(params);
      setLocalBookings(loadBookings());
      return record;
    },
    []
  );

  const updateStatus = useCallback((bookingId: string, status: OrderStatus) => {
    const updated = storeUpdateBookingStatus(bookingId, status);
    setLocalBookings(updated);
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
      const override = nextOverrides[productId] || { inStock };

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
      siteSettings,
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
      submitPhotoList,
      updateStatus,
      addProduct,
      deleteProduct,
      toggleStock,
      editProductPrice,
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
      siteSettings,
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
      submitPhotoList,
      updateStatus,
      addProduct,
      deleteProduct,
      toggleStock,
      editProductPrice,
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
