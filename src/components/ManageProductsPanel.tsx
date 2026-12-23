import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Edit3,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';
import { SECTIONS, searchProducts } from '../lib/catalog';
import {
  CLOTHING_SIZE_PRESETS,
  getProductSizes,
  sanitizeSizesList,
} from '../lib/catalogSync';
import { Product, SectionSlug, SizeOption } from '../lib/types';
import { ProductImageUploadBox } from './ProductImageUploadBox';
import { ResilientImage } from './ResilientImage';

function SizePriceBuilder({
  sizes,
  onChange,
  idPrefix,
}: {
  sizes: SizeOption[];
  onChange: (next: SizeOption[]) => void;
  idPrefix: string;
}) {
  const [customSize, setCustomSize] = useState('');

  const togglePreset = (label: string) => {
    const exists = sizes.some((s) => s.size === label);
    if (exists) {
      if (sizes.length <= 1) return;
      onChange(sizes.filter((s) => s.size !== label));
    } else {
      const base = sizes[sizes.length - 1] || { price: 999, mrp: 1399, inStock: true };
      onChange([
        ...sizes,
        { size: label, price: base.price, mrp: base.mrp, inStock: true },
      ]);
    }
  };

  const addCustomSize = () => {
    const clean = customSize.trim();
    if (!clean) return;
    if (!sizes.some((s) => s.size.toLowerCase() === clean.toLowerCase())) {
      const base = sizes[sizes.length - 1] || { price: 999, mrp: 1399, inStock: true };
      onChange([
        ...sizes,
        { size: clean, price: base.price, mrp: base.mrp, inStock: true },
      ]);
    }
    setCustomSize('');
  };

  const copyFirstPriceToAll = () => {
    if (sizes.length === 0) return;
    const first = sizes[0];
    onChange(
      sizes.map((s) => ({
        ...s,
        price: first.price,
        mrp: Math.max(first.price, first.mrp),
      }))
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-800">
            Plate Tier &amp; Price Builder ({sizes.length} tiers)
          </p>
          <p className="text-[11px] text-slate-500">
            Select plate/guest tiers and set individual prices or copy one price across all tiers.
          </p>
        </div>

        <button
          type="button"
          onClick={copyFirstPriceToAll}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#1E3A8A] text-[11px] font-semibold text-[#1E3A8A] cursor-pointer"
        >
          <Copy className="w-3 h-3" />
          <span>Copy price to all tiers</span>
        </button>
      </div>

      {/* Size Preset Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CLOTHING_SIZE_PRESETS.map((preset) => {
          const active = sizes.some((s) => s.size === preset);
          return (
            <button
              key={preset}
              type="button"
              onClick={() => togglePreset(preset)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
              }`}
            >
              {preset}
            </button>
          );
        })}

        <div className="inline-flex items-center gap-1 ml-1">
          <input
            type="text"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomSize();
              }
            }}
            placeholder="Custom tier"
            aria-label="Custom plate or guest tier label"
            className="w-24 h-7 px-2 rounded-lg border border-slate-300 bg-white text-xs outline-none focus:border-[#1E3A8A]"
          />
          <button
            type="button"
            onClick={addCustomSize}
            className="h-7 px-2 rounded-lg bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Individual Size Rows */}
      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
        {sizes.map((row, idx) => (
          <div
            key={`${row.size}-${idx}`}
            className="grid grid-cols-12 items-center gap-2 bg-white border border-slate-200 rounded-lg p-2"
          >
            <span className="col-span-3 font-mono text-xs font-bold text-slate-900 truncate">
              {row.size}
            </span>

            <div className="col-span-3">
              <label htmlFor={`${idPrefix}-price-${idx}`} className="sr-only">
                Price for {row.size}
              </label>
              <input
                id={`${idPrefix}-price-${idx}`}
                type="number"
                min={1}
                value={row.price}
                onChange={(e) => {
                  const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                  onChange(
                    sizes.map((s, i) =>
                      i === idx ? { ...s, price: val, mrp: Math.max(val, s.mrp) } : s
                    )
                  );
                }}
                placeholder="Price ₹"
                className="w-full h-8 px-2 rounded border border-slate-300 font-mono text-xs outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="col-span-3">
              <label htmlFor={`${idPrefix}-mrp-${idx}`} className="sr-only">
                MRP for {row.size}
              </label>
              <input
                id={`${idPrefix}-mrp-${idx}`}
                type="number"
                min={1}
                value={row.mrp}
                onChange={(e) => {
                  const val = Math.max(row.price, Math.round(Number(e.target.value) || row.price));
                  onChange(sizes.map((s, i) => (i === idx ? { ...s, mrp: val } : s)));
                }}
                placeholder="MRP ₹"
                className="w-full h-8 px-2 rounded border border-slate-300 font-mono text-xs outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="col-span-3 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChange(
                    sizes.map((s, i) =>
                      i === idx ? { ...s, inStock: !s.inStock } : s
                    )
                  )
                }
                className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                  row.inStock
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {row.inStock ? 'In' : 'Out'}
              </button>

              {sizes.length > 1 && (
                <button
                  type="button"
                  onClick={() => onChange(sizes.filter((_, i) => i !== idx))}
                  aria-label={`Remove tier ${row.size}`}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ManageProductsPanel() {
  const {
    products,
    toggleStock,
    bulkToggleStock,
    editProductPrice,
    editClothingProduct,
    addProduct,
    deleteProduct,
    resetClothingDemoCatalog,
  } = useStore();

  const [isSyncingCatering, setIsSyncingCatering] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [isPanelExpanded, setIsPanelExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [sectionFilter, setSectionFilter] = useState<'all' | SectionSlug>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock' | 'out-of-stock'>('all');

  // Quick inline price edit
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [draftMrp, setDraftMrp] = useState('');
  const [savedPriceId, setSavedPriceId] = useState<string | null>(null);

  // Add new clothing item state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [newSection, setNewSection] = useState<SectionSlug>('mens-casual-formal');
  const [newUnit, setNewUnit] = useState('Instant Slot Reserve');
  const [newSizes, setNewSizes] = useState<SizeOption[]>([
    { size: '40 Plates', price: 22000, mrp: 26000, inStock: true },
    { size: '100 Plates', price: 65000, mrp: 75000, inStock: true },
    { size: '150 Guests', price: 14500, mrp: 17500, inStock: true },
  ]);
  const [newImageDataUrl, setNewImageDataUrl] = useState('');
  const [newImageFileName, setNewImageFileName] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Edit Clothing & Size Prices Drawer state
  const [editingDrawerProduct, setEditingDrawerProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editSection, setEditSection] = useState<SectionSlug>('mens-casual-formal');
  const [editImageDataUrl, setEditImageDataUrl] = useState('');
  const [editImageFileName, setEditImageFileName] = useState('');
  const [editSizes, setEditSizes] = useState<SizeOption[]>([]);
  const [editInStock, setEditInStock] = useState(true);

  const availableSizesInCatalog = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      for (const s of getProductSizes(p)) {
        set.add(s.size);
      }
    }
    return Array.from(set);
  }, [products]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const relatableMatches = useMemo(
    () => (searchQuery.trim().length > 0 ? searchProducts(products, searchQuery) : []),
    [products, searchQuery]
  );

  const filteredProducts = useMemo(() => {
    if (selectedProductId) {
      return products.filter((p) => p.id === selectedProductId);
    }
    const base = searchQuery.trim().length > 0 ? relatableMatches : products;
    return base.filter((p) => {
      const matchesSection = sectionFilter === 'all' || p.sectionSlug === sectionFilter;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'in-stock' ? p.inStock : !p.inStock);
      const pSizes = getProductSizes(p);
      const matchesSize =
        sizeFilter === 'all' || pSizes.some((s) => s.size === sizeFilter && s.inStock);
      return matchesSection && matchesStock && matchesSize;
    });
  }, [
    products,
    relatableMatches,
    searchQuery,
    sectionFilter,
    selectedProductId,
    sizeFilter,
    stockFilter,
  ]);

  const handleSelectSuggestion = (item: Product) => {
    setSelectedProductId(item.id);
    setSearchQuery(item.name);
    setSectionFilter('all');
    setSizeFilter('all');
    setStockFilter('all');
    setIsSearchDropdownOpen(false);
  };

  const openEditDrawer = (product: Product) => {
    setEditingDrawerProduct(product);
    setEditName(product.name);
    setEditBrand(product.brand);
    setEditSection(product.sectionSlug);
    setEditImageDataUrl(product.image.startsWith('data:') ? product.image : '');
    setEditImageFileName(product.image.startsWith('data:') ? 'Uploaded photo' : '');
    setEditSizes(getProductSizes(product));
    setEditInStock(product.inStock);
  };

  const handleSaveEditDrawer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDrawerProduct) return;
    const cleanSizes = sanitizeSizesList(
      editSizes,
      editingDrawerProduct.price,
      editingDrawerProduct.mrp,
      editInStock
    );
    const firstActive = cleanSizes.find((s) => s.inStock) || cleanSizes[0];
    editClothingProduct(editingDrawerProduct.id, {
      name: editName.trim() || editingDrawerProduct.name,
      brand: editBrand.trim() || editingDrawerProduct.brand,
      sectionSlug: editSection,
      image: editImageDataUrl || editingDrawerProduct.image,
      inStock: editInStock && cleanSizes.some((s) => s.inStock),
      sizes: cleanSizes,
      price: firstActive.price,
      mrp: firstActive.mrp,
    });
    setStatusBanner(`Updated "${editName.trim() || editingDrawerProduct.name}" live in Firestore.`);
    setEditingDrawerProduct(null);
    window.setTimeout(() => setStatusBanner(null), 3200);
  };

  const startPriceEdit = (p: Product) => {
    setEditingPriceId(p.id);
    setDraftPrice(String(p.price));
    setDraftMrp(String(p.mrp));
  };

  const commitPriceEdit = (productId: string) => {
    const pNum = Number(draftPrice);
    const mNum = Number(draftMrp);
    if (!Number.isFinite(pNum) || pNum <= 0) return;
    editProductPrice(productId, pNum, Number.isFinite(mNum) && mNum > 0 ? mNum : undefined);
    setEditingPriceId(null);
    setSavedPriceId(productId);
    window.setTimeout(() => setSavedPriceId(null), 1600);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const sectionMeta = SECTIONS.find((s) => s.slug === newSection) || SECTIONS[0];
    if (!newName.trim() || !newBrand.trim() || newSizes.length === 0) return;

    const cleanSizes = sanitizeSizesList(newSizes, 14500, 17500, true);
    const primary = cleanSizes.find((s) => s.inStock) || cleanSizes[0];

    const created = addProduct({
      name: newName.trim(),
      brand: newBrand.trim(),
      sectionSlug: newSection,
      price: primary.price,
      mrp: Math.max(primary.price, primary.mrp),
      unit: newUnit.trim() || 'Instant Slot Reserve',
      variants: cleanSizes.map((s) => s.size),
      sizes: cleanSizes,
      inStock: cleanSizes.some((s) => s.inStock),
      trending: true,
      image: newImageDataUrl || sectionMeta.image,
      description: `${newName.trim()} freshly prepared with live catering counter setup.`,
      aisleLocation: `${sectionMeta.name} · Live Counter Setup`,
      highlights: ['Multiple guest plate tiers available', 'Instant slot reservation'],
    });

    setStatusBanner(`Published "${created.name}" (${cleanSizes.length} packages) to ${sectionMeta.name}.`);
    setNewName('');
    setNewBrand('');
    setNewUnit('Instant Slot Reserve');
    setNewSizes([
      { size: '40 Plates', price: 22000, mrp: 26000, inStock: true },
      { size: '100 Plates', price: 65000, mrp: 75000, inStock: true },
      { size: '150 Guests', price: 14500, mrp: 17500, inStock: true },
    ]);
    setNewImageDataUrl('');
    setNewImageFileName('');
    setShowAddForm(false);
    window.setTimeout(() => setStatusBanner(null), 3200);
  };

  const handleSyncCateringCatalog = async () => {
    setIsSyncingCatering(true);
    setSyncError(null);
    try {
      const res = await resetClothingDemoCatalog();
      setStatusBanner(
        `Synced ${res.loadedCount} catering packages & live counters to Firestore (soft-deleted ${res.softDeletedCount} older items).`
      );
      window.setTimeout(() => setStatusBanner(null), 5000);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to sync catering packages.');
    } finally {
      setIsSyncingCatering(false);
    }
  };


  return (
    <section className="space-y-4">
      {/* Collapsible Panel Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={isPanelExpanded}
          onClick={() => setIsPanelExpanded((v) => !v)}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1E3A8A] inline-flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              Catering Menu &amp; Plate Tier Manager ({products.length})
            </h2>
            <p className="text-xs text-slate-500">
              Manage plate tiers, guest counts, prices, and slot availability synced live with Firestore.
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform ${
              isPanelExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSyncingCatering}
            onClick={() => void handleSyncCateringCatalog()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCatering ? 'animate-spin' : ''}`} />
            <span>{isSyncingCatering ? 'Syncing Catering...' : 'Sync Catering Packages (8)'}</span>
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              setIsPanelExpanded(true);
              setShowAddForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? 'Hide Add Form' : 'Add Catering Package'}</span>
          </motion.button>
        </div>
      </div>

      {statusBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {syncError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800"
        >
          {syncError}
        </div>
      )}


      {isPanelExpanded && (
        <div className="space-y-4">
          {showAddForm && (
            <motion.form
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              onSubmit={handleAddItem}
              className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="sm:col-span-2 lg:col-span-4">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Add New Catering Package
                </h3>
                <p className="text-xs text-slate-500">
                  Set per-tier pricing and publish straight to Firestore.
                </p>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="m-name" className="block text-xs font-semibold text-slate-700">
                  Package / Counter Name
                </label>
                <input
                  id="m-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Live Chaat & Golgappa Counter"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="m-brand" className="block text-xs font-semibold text-slate-700">
                  Kitchen / Counter Label
                </label>
                <input
                  id="m-brand"
                  type="text"
                  required
                  value={newBrand}
                  onChange={(e) => setNewBrand(e.target.value)}
                  placeholder="e.g., Royal Feast"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="m-section" className="block text-xs font-semibold text-slate-700">
                  Catering Category
                </label>
                <select
                  id="m-section"
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value as SectionSlug)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
                >
                  {SECTIONS.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                <label htmlFor="m-unit" className="block text-xs font-semibold text-slate-700">
                  Deal Tag / Slot Note
                </label>
                <input
                  id="m-unit"
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="e.g., Instant Slot Reserve · 2 Slots Left"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <SizePriceBuilder
                  sizes={newSizes}
                  onChange={setNewSizes}
                  idPrefix="add-size"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <ProductImageUploadBox
                  value={newImageDataUrl}
                  fileName={newImageFileName}
                  onChange={(dataUrl, fileName) => {
                    setNewImageDataUrl(dataUrl);
                    setNewImageFileName(fileName);
                  }}
                  fallbackPreviewSrc={
                    (SECTIONS.find((s) => s.slug === newSection) || SECTIONS[0]).image
                  }
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-4 pt-1">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.94 }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publish Catering Package</span>
                </motion.button>
              </div>
            </motion.form>
          )}

          {/* Filter & Bulk Action Toolbar */}
          <div ref={searchContainerRef} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  enterKeyHint="search"
                  value={searchQuery}
                  onFocus={() => {
                    if (searchQuery.trim().length > 0) setIsSearchDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedProductId(null);
                    setSearchQuery(next);
                    setIsSearchDropdownOpen(next.trim().length > 0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsSearchDropdownOpen(false);
                    }
                  }}
                  placeholder="Filter packages, counters, plates..."
                  aria-label="Filter catering packages"
                  aria-expanded={isSearchDropdownOpen && searchQuery.trim().length > 0}
                  aria-controls="manage-products-search-suggestions"
                  autoComplete="off"
                  className="w-full h-10 pl-9 pr-9 rounded-xl border border-slate-300 focus:border-[#1E3A8A] bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductId(null);
                      setSearchQuery('');
                      setIsSearchDropdownOpen(false);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search text"
                    className="absolute right-2 w-6 h-6 rounded-full inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <AnimatePresence>
                {isSearchDropdownOpen && searchQuery.trim().length > 0 && (
                  <motion.div
                    id="manage-products-search-suggestions"
                    role="region"
                    aria-label="Matching catering packages"
                    data-testid="manage-search-suggestions"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="sm:col-span-2 lg:col-span-4 sm:order-last rounded-2xl bg-white border border-slate-200 shadow-lg overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Matching Packages ({relatableMatches.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSearchDropdownOpen(false)}
                        className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Done
                      </button>
                    </div>

                    {relatableMatches.length === 0 ? (
                      <div className="p-4 text-xs sm:text-sm text-slate-500">
                        No direct matches for &ldquo;{searchQuery.trim()}&rdquo;.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                        {relatableMatches.slice(0, 6).map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectSuggestion(item)}
                              className="w-full text-left px-4 py-2.5 flex items-center gap-3 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              <ResilientImage
                                src={item.image}
                                alt={item.name}
                                loading="lazy"
                                className={`w-11 h-11 rounded-lg object-cover shrink-0 bg-slate-100 border border-slate-200/70 ${
                                  !item.inStock ? 'opacity-65 grayscale-[25%]' : ''
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
                                  {item.brand} · {item.unit}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {!item.inStock && (
                                  <span className="px-2 py-0.5 rounded-md bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                                    Out of Stock
                                  </span>
                                )}
                                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                                  {formatINR(item.price)}
                                </span>
                              </div>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <select
                aria-label="Filter by catering category"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value as 'all' | SectionSlug)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
              >
                <option value="all">All ({products.length})</option>
                {SECTIONS.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by plate tier availability"
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
              >
                <option value="all">All Plate Tiers</option>
                {availableSizesInCatalog.map((sz) => (
                  <option key={sz} value={sz}>
                    Available: {sz}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by availability status"
                value={stockFilter}
                onChange={(e) =>
                  setStockFilter(e.target.value as 'all' | 'in-stock' | 'out-of-stock')
                }
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
              >
                <option value="all">All Slot Statuses</option>
                <option value="in-stock">Available Only</option>
                <option value="out-of-stock">Booked Out Only</option>
              </select>
            </div>

            {filteredProducts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">
                  Showing {filteredProducts.length} of {products.length} packages
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      bulkToggleStock(
                        filteredProducts.map((p) => p.id),
                        true
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-semibold cursor-pointer"
                  >
                    Mark Shown In Stock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      bulkToggleStock(
                        filteredProducts.map((p) => p.id),
                        false
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-semibold cursor-pointer"
                  >
                    Mark Shown Out of Stock
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Catering Catalog Rows */}
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
            {filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No catering packages match your current filters.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const isEditing = editingPriceId === product.id;
                const justSavedPrice = savedPriceId === product.id;
                const pSizes = getProductSizes(product);
                const minPrice = Math.min(...pSizes.map((s) => s.price));
                const maxPrice = Math.max(...pSizes.map((s) => s.price));

                return (
                  <div
                    key={product.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-16 h-14 rounded-xl object-cover shrink-0 bg-slate-100 border border-slate-200"
                      />
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {product.brand} · {product.sectionSlug}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          {pSizes.slice(0, 6).map((sz) => (
                            <span
                              key={sz.size}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                                sz.inStock && product.inStock
                                  ? 'bg-slate-50 border-slate-200 text-slate-700'
                                  : 'bg-rose-50 border-rose-200 text-rose-500 line-through'
                              }`}
                            >
                              {sz.size}:{formatINR(sz.price)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            aria-label={`New price for ${product.name}`}
                            value={draftPrice}
                            onChange={(e) => setDraftPrice(e.target.value)}
                            className="w-20 h-9 px-2 rounded-lg border border-[#1E3A8A] font-mono text-xs outline-none"
                          />
                          <input
                            type="number"
                            min={1}
                            aria-label={`New MRP for ${product.name}`}
                            value={draftMrp}
                            onChange={(e) => setDraftMrp(e.target.value)}
                            className="w-20 h-9 px-2 rounded-lg border border-slate-300 font-mono text-xs outline-none"
                          />
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => commitPriceEdit(product.id)}
                            className="h-9 px-3 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => setEditingPriceId(null)}
                            className="h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </motion.button>
                        </div>
                      ) : (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.93 }}
                          onClick={() => startPriceEdit(product)}
                          aria-label={`Quick edit base price for ${product.name}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#1E3A8A] text-xs font-mono font-semibold text-slate-800 cursor-pointer transition-colors"
                        >
                          <span>
                            {minPrice === maxPrice
                              ? formatINR(minPrice)
                              : `${formatINR(minPrice)}–${formatINR(maxPrice)}`}
                          </span>
                          {justSavedPrice ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Edit3 className="w-3 h-3 text-slate-400" />
                          )}
                        </motion.button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditDrawer(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-[#1E3A8A] hover:text-[#1E3A8A] text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Tiers</span>
                      </button>

                      <motion.button
                        type="button"
                        role="switch"
                        aria-checked={product.inStock}
                        aria-label={`Toggle stock status for ${product.name}`}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => toggleStock(product.id, !product.inStock)}
                        className={`inline-flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer min-w-[130px] justify-between ${
                          product.inStock
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-rose-50 border-rose-300 text-rose-800'
                        }`}
                      >
                        <span>{product.inStock ? 'In Stock' : 'Out of Stock'}</span>
                        <span
                          className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                            product.inStock ? 'bg-emerald-600' : 'bg-rose-500'
                          }`}
                        >
                          <motion.span
                            animate={{ x: product.inStock ? 16 : 0 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                            className="w-4 h-4 rounded-full bg-white shadow-xs will-change-transform"
                          />
                        </span>
                      </motion.button>

                      {product.id.startsWith('custom-') && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.9 }}
                          onClick={() => deleteProduct(product.id)}
                          aria-label={`Delete custom product ${product.name}`}
                          className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Edit Catering Package & Plate Tier Prices Drawer */}
      <AnimatePresence>
        {editingDrawerProduct && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingDrawerProduct(null)}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`Edit Catering Package & Tier Prices for ${editingDrawerProduct.name}`}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Edit Package &amp; Tier Prices
                  </h3>
                  <p className="text-xs text-slate-500">
                    Saves directly to Firebase Firestore across all devices
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDrawerProduct(null)}
                  aria-label="Close edit drawer"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEditDrawer} className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="space-y-1">
                  <label htmlFor="edit-c-name" className="block text-xs font-semibold text-slate-700">
                    Package / Counter Name
                  </label>
                  <input
                    id="edit-c-name"
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="edit-c-brand" className="block text-xs font-semibold text-slate-700">
                      Kitchen / Counter Label
                    </label>
                    <input
                      id="edit-c-brand"
                      type="text"
                      required
                      value={editBrand}
                      onChange={(e) => setEditBrand(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="edit-c-section" className="block text-xs font-semibold text-slate-700">
                      Catering Category
                    </label>
                    <select
                      id="edit-c-section"
                      value={editSection}
                      onChange={(e) => setEditSection(e.target.value as SectionSlug)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
                    >
                      {SECTIONS.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editInStock}
                    onChange={(e) => setEditInStock(e.target.checked)}
                    className="w-4 h-4 accent-[#1E3A8A] rounded cursor-pointer"
                  />
                  <span>Package Available for Booking</span>
                </label>

                <SizePriceBuilder
                  sizes={editSizes}
                  onChange={setEditSizes}
                  idPrefix="edit-size"
                />

                <ProductImageUploadBox
                  value={editImageDataUrl}
                  fileName={editImageFileName}
                  onChange={(dataUrl, fileName) => {
                    setEditImageDataUrl(dataUrl);
                    setEditImageFileName(fileName);
                  }}
                  fallbackPreviewSrc={editingDrawerProduct.image}
                />

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    className="flex-1 h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Package &amp; Tier Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDrawerProduct(null)}
                    className="h-11 px-4 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
