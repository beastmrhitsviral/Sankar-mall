import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  Film,
  Package,
  Plus,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';
import { SECTIONS } from '../lib/catalog';
import { getProductSizes } from '../lib/catalogSync';
import {
  computeDiscountPct,
  computeOriginalMrpFromDiscount,
  defaultSectionFallbackImage,
  getCountdownParts,
  isDealLive,
  pad2,
} from '../lib/dealsSync';
import { LiveDeal, Product, SectionSlug } from '../lib/types';
import { ProductImageUploadBox } from './ProductImageUploadBox';
import { ResilientImage } from './ResilientImage';

function toDatetimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultExpiryValue(hoursFromNow = 24): string {
  return toDatetimeLocalValue(Date.now() + hoursFromNow * 60 * 60 * 1000);
}

export function LiveDealsManagerPanel() {
  const {
    products,
    liveDeals,
    saveLiveDeal,
    toggleLiveDealActive,
    deleteLiveDeal,
  } = useStore();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showForm, setShowForm] = useState(false);
  const [editingDealId, setEditingDealId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Deal form fields
  const [title, setTitle] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [originalMrp, setOriginalMrp] = useState('');
  const [discountPct, setDiscountPct] = useState('');
  const [linkedProductId, setLinkedProductId] = useState('');
  const [dealSize, setDealSize] = useState('');
  const [linkedSectionSlug, setLinkedSectionSlug] = useState<SectionSlug>('mens-casual-formal');
  const [badgeText, setBadgeText] = useState('HOT DEAL');
  const [uploadedImageDataUrl, setUploadedImageDataUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [fallbackDealImage, setFallbackDealImage] = useState('');
  const [promoVideoUrl, setPromoVideoUrl] = useState('');
  const [endsAtInput, setEndsAtInput] = useState(() => defaultExpiryValue(24));
  const [active, setActive] = useState(true);

  // Product chooser modal state
  const [isProductPickerOpen, setProductPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerSection, setPickerSection] = useState<'all' | SectionSlug>('all');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedProduct = useMemo(
    () => (linkedProductId ? products.find((p) => p.id === linkedProductId) || null : null),
    [linkedProductId, products]
  );

  const selectedProductSizes = useMemo(
    () => (selectedProduct ? getProductSizes(selectedProduct) : []),
    [selectedProduct]
  );

  const pickerProducts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSection = pickerSection === 'all' || p.sectionSlug === pickerSection;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sectionSlug.toLowerCase().includes(q);
      return matchesSection && matchesQuery;
    });
  }, [pickerSearch, pickerSection, products]);

  const resetForm = () => {
    setEditingDealId(null);
    setTitle('');
    setOfferPrice('');
    setOriginalMrp('');
    setDiscountPct('');
    setLinkedProductId('');
    setDealSize('');
    setLinkedSectionSlug('mens-casual-formal');
    setBadgeText('HOT DEAL');
    setUploadedImageDataUrl('');
    setUploadedFileName('');
    setFallbackDealImage('');
    setPromoVideoUrl('');
    setEndsAtInput(defaultExpiryValue(24));
    setActive(true);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (deal: LiveDeal) => {
    setEditingDealId(deal.id);
    setTitle(deal.title);
    setOfferPrice(String(deal.offerPrice));
    setOriginalMrp(String(deal.originalMrp));
    setDiscountPct(String(deal.discountPct));
    setLinkedProductId(deal.linkedProductId || '');
    setDealSize(deal.dealSize || '');
    setLinkedSectionSlug(deal.linkedSectionSlug);
    setBadgeText(deal.badgeText || 'HOT DEAL');
    if (deal.image.startsWith('data:')) {
      setUploadedImageDataUrl(deal.image);
      setUploadedFileName('Saved uploaded photo');
      setFallbackDealImage('');
    } else {
      setUploadedImageDataUrl('');
      setUploadedFileName('');
      setFallbackDealImage(deal.image || '');
    }
    setPromoVideoUrl(deal.promoVideoUrl || '');
    setEndsAtInput(toDatetimeLocalValue(deal.endsAt));
    setActive(deal.active);
    setShowForm(true);
  };

  const handleSelectProduct = (product: Product | null) => {
    if (!product) {
      setLinkedProductId('');
      setDealSize('');
      setFallbackDealImage('');
      setProductPickerOpen(false);
      return;
    }

    const prevLinkedName = selectedProduct?.name;
    const pSizes = getProductSizes(product);
    const firstSize = pSizes.find((s) => s.inStock) || pSizes[0];
    setLinkedProductId(product.id);
    setDealSize(firstSize?.size || '');
    setLinkedSectionSlug(product.sectionSlug);
    if (!title.trim() || title.trim() === prevLinkedName) {
      setTitle(product.name);
    }
    const basePrice = firstSize?.price ?? product.price;
    const baseMrp = firstSize?.mrp ?? product.mrp;
    setOfferPrice(String(basePrice));
    setOriginalMrp(String(baseMrp));
    const pct = computeDiscountPct(basePrice, baseMrp);
    setDiscountPct(String(pct));
    if (pct > 0) {
      setBadgeText(`${pct}% OFF`);
    }
    setFallbackDealImage(product.image || '');
    setProductPickerOpen(false);
  };

  const handleOfferPriceChange = (val: string) => {
    setOfferPrice(val);
    const offerNum = Number(val);
    const mrpNum = Number(originalMrp);
    if (offerNum > 0 && mrpNum >= offerNum) {
      const pct = computeDiscountPct(offerNum, mrpNum);
      setDiscountPct(String(pct));
      if (pct > 0 && (badgeText === 'HOT DEAL' || /^\d+%\s*OFF$/i.test(badgeText))) {
        setBadgeText(`${pct}% OFF`);
      }
    }
  };

  const handleMrpChange = (val: string) => {
    setOriginalMrp(val);
    const offerNum = Number(offerPrice);
    const mrpNum = Number(val);
    if (offerNum > 0 && mrpNum >= offerNum) {
      const pct = computeDiscountPct(offerNum, mrpNum);
      setDiscountPct(String(pct));
      if (pct > 0 && (badgeText === 'HOT DEAL' || /^\d+%\s*OFF$/i.test(badgeText))) {
        setBadgeText(`${pct}% OFF`);
      }
    }
  };

  const handleDiscountPctChange = (val: string) => {
    setDiscountPct(val);
    const pctNum = Number(val);
    const offerNum = Number(offerPrice);
    if (offerNum > 0 && Number.isFinite(pctNum) && pctNum >= 0 && pctNum <= 95) {
      const nextMrp = computeOriginalMrpFromDiscount(offerNum, pctNum);
      setOriginalMrp(String(nextMrp));
      if (pctNum > 0 && (badgeText === 'HOT DEAL' || /^\d+%\s*OFF$/i.test(badgeText))) {
        setBadgeText(`${Math.round(pctNum)}% OFF`);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOffer = Math.max(1, Math.round(Number(offerPrice) || 0));
    if (!title.trim() || cleanOffer <= 0) return;

    const cleanMrp = Math.max(
      cleanOffer,
      Math.round(Number(originalMrp) || cleanOffer)
    );
    const computedPct =
      discountPct !== ''
        ? Math.min(99, Math.max(0, Math.round(Number(discountPct) || 0)))
        : computeDiscountPct(cleanOffer, cleanMrp);

    const parsedEnd = Date.parse(endsAtInput);
    const endsAt =
      Number.isFinite(parsedEnd) && parsedEnd > 0
        ? parsedEnd
        : Date.now() + 24 * 60 * 60 * 1000;

    const resolvedImage =
      uploadedImageDataUrl.trim() ||
      fallbackDealImage.trim() ||
      selectedProduct?.image ||
      defaultSectionFallbackImage(linkedSectionSlug);

    const saved = saveLiveDeal({
      ...(editingDealId ? { id: editingDealId } : {}),
      title: title.trim(),
      offerPrice: cleanOffer,
      originalMrp: cleanMrp,
      discountPct: computedPct,
      linkedProductId,
      ...(dealSize ? { dealSize } : {}),
      linkedSectionSlug,
      badgeText: badgeText.trim() || (computedPct > 0 ? `${computedPct}% OFF` : 'HOT DEAL'),
      image: resolvedImage,
      promoVideoUrl: promoVideoUrl.trim(),
      endsAt,
      active,
      deleted: false,
    });

    setFeedbackMsg(
      editingDealId
        ? `Updated deal "${saved.title}" live in Firestore.`
        : `Published live deal "${saved.title}" across all phones.`
    );
    resetForm();
    setShowForm(false);
    window.setTimeout(() => setFeedbackMsg(null), 3200);
  };

  const activeCount = liveDeals.filter((d) => isDealLive(d, nowMs)).length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#F59E0B]" />
            <span>Live Flash Deals Manager</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeCount} active on homepage right now · Expired deals hide automatically.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Hide Deal Form' : '+ Create Live Deal'}</span>
        </motion.button>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {showForm && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingDealId ? 'Edit Live Flash Deal' : 'Create New Live Flash Deal'}
              </h3>
              <p className="text-xs text-slate-500">
                Saves directly to Firebase Firestore and updates every visitor&apos;s screen live.
              </p>
            </div>
            {editingDealId && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Interactive Catering Package Chooser */}
          <div className="space-y-1 sm:col-span-2 lg:col-span-2">
            <span className="block text-xs font-semibold text-slate-700">
              Choose Catering Package (Optional)
            </span>
            <button
              type="button"
              onClick={() => {
                setPickerSearch('');
                setPickerSection('all');
                setProductPickerOpen(true);
              }}
              aria-label="Choose catering package for deal"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 hover:border-[#1E3A8A] bg-slate-50/70 hover:bg-blue-50/40 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              {selectedProduct ? (
                <span className="flex items-center gap-2.5 min-w-0">
                  <ResilientImage
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {selectedProduct.name}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      {selectedProduct.brand} · {formatINR(selectedProduct.price)}
                    </span>
                  </span>
                </span>
              ) : (
                <span className="flex items-center gap-2.5 text-slate-600">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E3A8A] inline-flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4" />
                  </span>
                  <span>
                    <span className="block text-xs sm:text-sm font-semibold text-slate-800">
                      Tap to choose package from menu
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Auto-fills name, plate price, MRP, and food image
                    </span>
                  </span>
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {selectedProductSizes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Deal Tier:</span>
                {selectedProductSizes.map((sz) => (
                  <button
                    key={sz.size}
                    type="button"
                    onClick={() => {
                      setDealSize(sz.size);
                      setOfferPrice(String(sz.price));
                      setOriginalMrp(String(sz.mrp));
                      const pct = computeDiscountPct(sz.price, sz.mrp);
                      setDiscountPct(String(pct));
                    }}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-semibold border cursor-pointer ${
                      dealSize === sz.size
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {sz.size} ({formatINR(sz.price)})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="deal-section" className="block text-xs font-semibold text-slate-700">
              Catering Category
            </label>
            <select
              id="deal-section"
              value={linkedSectionSlug}
              onChange={(e) => setLinkedSectionSlug(e.target.value as SectionSlug)}
              className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
            >
              {SECTIONS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="deal-title" className="block text-xs font-semibold text-slate-700">
              Offer Name / Deal Title{' '}
              <span className="font-normal text-slate-500">(shown in top Live Deals bar)</span>
            </label>
            <input
              id="deal-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Royal Wedding Buffet — Free Chaat Counter"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="deal-badge" className="block text-xs font-semibold text-slate-700">
              Badge Text
            </label>
            <input
              id="deal-badge"
              type="text"
              required
              value={badgeText}
              onChange={(e) => setBadgeText(e.target.value)}
              placeholder="e.g., 30% OFF or HOT DEAL"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-semibold outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="deal-offer-price" className="block text-xs font-semibold text-slate-700">
              Offer Price (₹)
            </label>
            <input
              id="deal-offer-price"
              type="number"
              min={1}
              required
              value={offerPrice}
              onChange={(e) => handleOfferPriceChange(e.target.value)}
              placeholder="999"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="deal-mrp" className="block text-xs font-semibold text-slate-700">
              Original MRP (₹)
            </label>
            <input
              id="deal-mrp"
              type="number"
              min={1}
              value={originalMrp}
              onChange={(e) => handleMrpChange(e.target.value)}
              placeholder="1599"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="deal-discount-pct" className="block text-xs font-semibold text-slate-700">
              Discount Percentage (%)
            </label>
            <input
              id="deal-discount-pct"
              type="number"
              min={0}
              max={95}
              value={discountPct}
              onChange={(e) => handleDiscountPctChange(e.target.value)}
              placeholder="35"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1 sm:col-span-2 lg:col-span-2">
            <label htmlFor="deal-ends-at" className="block text-xs font-semibold text-slate-700">
              End Date &amp; Time
            </label>
            <input
              id="deal-ends-at"
              type="datetime-local"
              required
              value={endsAtInput}
              onChange={(e) => setEndsAtInput(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {[
                { label: '+6h', hours: 6 },
                { label: '+24h', hours: 24 },
                { label: '+3 Days', hours: 72 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setEndsAtInput(defaultExpiryValue(preset.hours))}
                  className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 sm:col-span-2 lg:col-span-1">
            <label htmlFor="deal-video-url" className="block text-xs font-semibold text-slate-700">
              Optional Promo Video URL (.mp4)
            </label>
            <div className="relative">
              <Film className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="deal-video-url"
                type="url"
                value={promoVideoUrl}
                onChange={(e) => setPromoVideoUrl(e.target.value)}
                placeholder="https://example.com/catering-reel.mp4"
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <ProductImageUploadBox
              value={uploadedImageDataUrl}
              fileName={uploadedFileName}
              onChange={(dataUrl, fileName) => {
                setUploadedImageDataUrl(dataUrl);
                setUploadedFileName(fileName);
              }}
              fallbackPreviewSrc={
                fallbackDealImage ||
                selectedProduct?.image ||
                defaultSectionFallbackImage(linkedSectionSlug)
              }
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-[#1E3A8A] rounded cursor-pointer"
              />
              <span>Publish Live Immediately on Website</span>
            </label>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>{editingDealId ? 'Save Deal Changes' : 'Publish Live Deal'}</span>
            </motion.button>
          </div>
        </motion.form>
      )}

      {/* Existing Live Deals List */}
      {liveDeals.length === 0 ? (
        <div className="p-10 text-center bg-white border border-slate-200 rounded-2xl space-y-2">
          <Zap className="w-7 h-7 text-amber-500 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            No Live Deals created yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &ldquo;+ Create Live Deal&rdquo; to launch a live catering feast offer directly on the homepage.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          {liveDeals.map((deal) => {
            const liveNow = isDealLive(deal, nowMs);
            const expired = deal.endsAt <= nowMs;
            const cd = getCountdownParts(deal.endsAt, nowMs);

            return (
              <div
                key={deal.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <ResilientImage
                    src={deal.image}
                    alt={deal.title}
                    className="w-16 h-14 rounded-xl object-cover shrink-0 bg-slate-100 border border-slate-200"
                  />

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                        {deal.badgeText}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          liveNow
                            ? 'bg-emerald-100 text-emerald-800'
                            : expired
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {liveNow ? 'Live Now' : expired ? 'Expired' : 'Paused'}
                      </span>
                      {deal.dealSize && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-mono font-semibold">
                          {deal.dealSize}
                        </span>
                      )}
                      {deal.promoVideoUrl && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-[10px] font-semibold">
                          <Film className="w-3 h-3" />
                          <span>Video</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-slate-900 truncate">
                      {deal.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                      <span className="font-mono font-bold text-slate-900">
                        {formatINR(deal.offerPrice)}
                      </span>
                      {deal.originalMrp > deal.offerPrice && (
                        <span className="font-mono line-through text-slate-400">
                          {formatINR(deal.originalMrp)}
                        </span>
                      )}
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#1E3A8A]">
                        <Clock className="w-3 h-3" />
                        {expired
                          ? 'Ended'
                          : cd.hasDays
                          ? `${pad2(cd.days)}d ${pad2(cd.hours)}h ${pad2(cd.minutes)}m left`
                          : `${pad2(cd.hours)}h ${pad2(cd.minutes)}m ${pad2(cd.seconds)}s left`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <motion.button
                    type="button"
                    role="switch"
                    aria-checked={deal.active}
                    aria-label={`Toggle active status for ${deal.title}`}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => toggleLiveDealActive(deal.id, !deal.active)}
                    className={`inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                      deal.active
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-slate-100 border-slate-300 text-slate-700'
                    }`}
                  >
                    <span>{deal.active ? 'Active' : 'Paused'}</span>
                    <span
                      className={`w-8 h-4 rounded-full p-0.5 flex items-center transition-colors ${
                        deal.active ? 'bg-emerald-600' : 'bg-slate-400'
                      }`}
                    >
                      <motion.span
                        animate={{ x: deal.active ? 14 : 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                        className="w-3 h-3 rounded-full bg-white shadow-xs will-change-transform"
                      />
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => openEditForm(deal)}
                    aria-label={`Edit deal ${deal.title}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#1E3A8A] text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => deleteLiveDeal(deal.id)}
                    aria-label={`Delete deal ${deal.title}`}
                    className="p-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Catering Package Chooser Modal */}
      <AnimatePresence>
        {isProductPickerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductPickerOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Choose Catering Package for Live Deal"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-xl max-h-[82vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900">
                    Choose a Catering Package
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tap any package below to load its name, plate price, MRP, and photo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProductPickerOpen(false)}
                  aria-label="Close package chooser"
                  className="w-8 h-8 rounded-lg hover:bg-slate-100 inline-flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 border-b border-slate-100 space-y-2.5 bg-slate-50/70">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Search package name or dish..."
                      aria-label="Search catering packages to link"
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <select
                    aria-label="Filter catering chooser by category"
                    value={pickerSection}
                    onChange={(e) => setPickerSection(e.target.value as 'all' | SectionSlug)}
                    className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:border-[#1E3A8A]"
                  >
                    <option value="all">All</option>
                    {SECTIONS.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {linkedProductId && (
                  <button
                    type="button"
                    onClick={() => handleSelectProduct(null)}
                    className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                  >
                    Clear linked package (use custom category deal)
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {pickerProducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No matching catering packages found.
                  </div>
                ) : (
                  pickerProducts.map((product) => {
                    const isSelected = product.id === linkedProductId;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className={`w-full p-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-11 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {product.brand} · {product.variants.slice(0, 4).join(', ')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {formatINR(product.price)}
                          </p>
                          {product.mrp > product.price && (
                            <p className="font-mono text-[11px] text-slate-400 line-through tabular-nums">
                              {formatINR(product.mrp)}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
