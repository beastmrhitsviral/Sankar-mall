import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, MapPin, Minus, Plus, ShieldCheck, ShoppingBag, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/bookingStore';
import { getSectionBySlug } from '../lib/catalog';
import { getProductSizes } from '../lib/catalogSync';
import { dealToReservableProduct, findProductByRouteSlug } from '../lib/dealsSync';
import { AnimatedLink } from '../components/AnimatedLink';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const dealParam = searchParams.get('deal');
  const { products, liveDeals, addToBag, setBagDrawerOpen } = useStore();

  const { product, matchedDeal } = useMemo(
    () => findProductByRouteSlug(slug, products, liveDeals),
    [slug, products, liveDeals]
  );

  const activeLinkedDeal = useMemo(() => {
    if (dealParam) {
      const explicit = liveDeals.find(
        (d) => d.id === dealParam && d.active && !d.deleted && d.endsAt > Date.now()
      );
      if (explicit) return explicit;
    }
    return matchedDeal;
  }, [dealParam, liveDeals, matchedDeal]);

  const sizes = useMemo(() => (product ? getProductSizes(product) : []), [product]);
  const [selectedSizeLabel, setSelectedSizeLabel] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) {
      const productSizes = getProductSizes(product);
      const dealSizeMatch =
        dealParam && activeLinkedDeal?.dealSize
          ? productSizes.find((s) => s.size === activeLinkedDeal.dealSize && s.inStock)
          : undefined;
      const firstAvailable =
        dealSizeMatch || productSizes.find((s) => s.inStock) || productSizes[0];
      setSelectedSizeLabel(firstAvailable?.size || product.variants[0] || product.unit);
      setQuantity(1);
      setAdded(false);
    }
    // Only reset size/quantity when navigating to a different product or deal link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, dealParam, activeLinkedDeal?.dealSize]);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Package not found</h1>
        <p className="text-sm text-slate-600">
          This catering package may have moved or been updated by our kitchen team.
        </p>
        <AnimatedLink
          to="/category/all"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold"
        >
          Browse All Menus
        </AnimatedLink>
      </div>
    );
  }

  const section = getSectionBySlug(product.sectionSlug);
  const sameSection = products.filter(
    (p) => p.sectionSlug === product.sectionSlug && p.id !== product.id
  );
  const otherStyles = products.filter(
    (p) => p.id !== product.id && p.sectionSlug !== product.sectionSlug
  );
  const related = [...sameSection, ...otherStyles].slice(0, 4);

  const activeSize =
    sizes.find((s) => s.size === selectedSizeLabel) || sizes[0];
  const activePrice = activeSize?.price ?? product.price;
  const activeMrp = Math.max(activePrice, activeSize?.mrp ?? product.mrp);
  const canReserve = Boolean(product.inStock && (activeSize ? activeSize.inStock : true));
  const savings = Math.max(0, activeMrp - activePrice);
  const discountPct = activeMrp > activePrice ? Math.round((savings / activeMrp) * 100) : 0;

  const handleReserve = () => {
    if (!canReserve) return;
    addToBag(
      product,
      activeSize?.size || product.variants[0] || product.unit,
      quantity,
      activePrice,
      activeMrp
    );
    setAdded(true);
    setBagDrawerOpen(true);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-16">
      <div>
        <AnimatedLink
          to={section ? `/category/${section.slug}` : '/category/all'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1E3A8A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {section?.name || 'Catalog'}</span>
        </AnimatedLink>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
              <ResilientImage
                src={product.image}
                alt={product.name}
                fallbackTitle={product.name}
                loading="eager"
                fetchPriority="high"
                className={`w-full h-full object-cover object-[50%_20%] ${
                  !canReserve ? 'opacity-65 grayscale-[25%]' : ''
                }`}
              />
              {!canReserve && (
                <span className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold shadow-sm">
                  {product.inStock ? `${activeSize?.size} Slot Booked Out` : 'Slots Booked Out'}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#1E3A8A]">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.aisleLocation}</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
                {product.name}
              </h1>

              <p className="text-sm text-slate-600 leading-relaxed pt-1">
                {product.description}
              </p>
            </div>

            {activeLinkedDeal && (
              <div className="rounded-xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] border border-amber-400/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-white shadow-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Zap className="w-4 h-4 text-amber-300 fill-current shrink-0" />
                  <div className="min-w-0">
                    <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide text-amber-300 uppercase">
                      DEAL IS LIVE!
                    </span>
                    <span className="ml-2 font-mono text-xs sm:text-sm font-bold text-white">
                      {formatINR(activeLinkedDeal.offerPrice)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const reservable = dealToReservableProduct(activeLinkedDeal, products);
                    const dealSize =
                      activeLinkedDeal.dealSize ||
                      activeSize?.size ||
                      reservable.variants[0] ||
                      reservable.unit;
                    addToBag(
                      reservable,
                      dealSize,
                      quantity,
                      activeLinkedDeal.offerPrice,
                      Math.max(activeLinkedDeal.offerPrice, activeLinkedDeal.originalMrp)
                    );
                    setAdded(true);
                    setBagDrawerOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer shrink-0"
                >
                  Add Deal to Cart {formatINR(activeLinkedDeal.offerPrice)}
                </button>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatINR(activePrice)}
                </span>
                {activeMrp > activePrice && (
                  <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                    {formatINR(activeMrp)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                  Save {formatINR(savings)} ({discountPct}% OFF)
                </span>
              )}
            </div>

            {/* Size-Wise Price Selector */}
            {sizes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <p className="font-semibold text-slate-700">
                    Select Plate Tier / Guest Count
                  </p>
                  {activeSize && (
                    <span className="font-mono text-slate-500">
                      {activeSize.size} · {formatINR(activePrice)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((sz) => {
                    const isSelected = activeSize?.size === sz.size;
                    return (
                      <button
                        key={sz.size}
                        type="button"
                        onClick={() => {
                          setSelectedSizeLabel(sz.size);
                          setAdded(false);
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                            : sz.inStock && product.inStock
                            ? 'border-slate-300 bg-white text-slate-700 hover:border-[#1E3A8A]/50'
                            : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        <span>{sz.size}</span>
                        <span className={`font-mono text-[11px] ${isSelected ? 'text-amber-300' : 'text-slate-500'}`}>
                          {formatINR(sz.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Primary Reserve CTA */}
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 rounded-xl h-12 bg-white">
                <button
                  type="button"
                  disabled={!canReserve}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-full inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 rounded-l-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={!canReserve}
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-11 h-full inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 rounded-r-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!canReserve}
                onClick={handleReserve}
                className={`flex-1 sm:flex-none sm:min-w-[220px] sm:px-8 h-12 px-5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  !canReserve
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-[#1E3A8A] hover:bg-[#172E6E] text-white cursor-pointer'
                }`}
              >
                {!canReserve ? (
                  <span>Out of Stock</span>
                ) : added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart ({activeSize?.size})</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 text-xs text-slate-600">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0" />
                <span>Serving Hirapur (Hari Mandir Rd), Rangatand &amp; Dhanbad Venues</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>4-Digit Booking Code · Receive a call from the catering team after some time</span>
              </p>
            </div>

            {product.highlights.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-semibold text-slate-800">Menu &amp; Service Highlights</p>
                <ul className="space-y-1.5 text-sm text-slate-600 list-disc pl-5">
                  {product.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-8 border-t border-slate-200 space-y-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            More Packages from {section?.name || 'Our Kitchen'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {related.map((item, idx) => (
              <ProductCard key={item.id} product={item} index={idx} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
