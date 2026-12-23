import { memo, useMemo, useState } from 'react';
import { Check, Plus, Zap } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import { formatINR } from '../lib/bookingStore';
import { getProductSizes } from '../lib/catalogSync';
import { Product } from '../lib/types';
import { AnimatedLink } from './AnimatedLink';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  index?: number;
  compact?: boolean;
  priority?: boolean;
}

export const ProductCard = memo(function ProductCard({
  product,
  index = 0,
  compact = false,
  priority = false,
}: ProductCardProps) {
  const { addToBag, liveDeals } = useStore();
  const { animatedNavigate } = useMotionNav();
  const sizes = useMemo(() => getProductSizes(product), [product]);
  const activeLinkedDeal = useMemo(() => {
    const now = Date.now();
    return liveDeals.find(
      (d) => d.linkedProductId === product.id && d.active && !d.deleted && d.endsAt > now
    );
  }, [liveDeals, product.id]);
  const activeSize = useMemo(
    () => sizes.find((s) => s.inStock) || sizes[0],
    [sizes]
  );

  const [justAdded, setJustAdded] = useState(false);

  const activePrice = activeSize?.price ?? product.price;
  const activeMrp = Math.max(activePrice, activeSize?.mrp ?? product.mrp);
  const canReserve = Boolean(product.inStock && (activeSize ? activeSize.inStock : true));

  const handleReserve = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canReserve) return;
    addToBag(
      product,
      activeSize?.size || product.variants[0] || product.unit,
      1,
      activePrice,
      activeMrp
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const discountPct =
    activeMrp > activePrice
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : 0;

  const productPath = `/product/${product.slug}`;
  const shouldLoadEager = priority || index < 8;

  const handleCardClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    animatedNavigate(productPath);
  };

  return (
    <article
      onClick={handleCardClick}
      className="relative group bg-white border border-slate-200/90 rounded-xl overflow-hidden transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-md flex flex-col cursor-pointer"
    >
      <AnimatedLink
        to={productPath}
        className={`block relative bg-slate-100 overflow-hidden ${
          compact ? 'h-32 sm:h-40' : 'aspect-[4/3]'
        }`}
      >
        <ResilientImage
          src={product.image}
          alt={product.name}
          fallbackTitle={product.name}
          loading={shouldLoadEager ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          className={`w-full h-full object-cover object-[50%_20%] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] ${
            !canReserve ? 'opacity-65 grayscale-[25%]' : ''
          }`}
        />
        {!canReserve && (
          <span
            className={`absolute rounded-md bg-rose-600 text-white font-semibold shadow-xs ${
              compact
                ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[10px]'
                : 'top-2.5 left-2.5 px-2.5 py-1 text-[11px]'
            }`}
          >
            Out of Stock
          </span>
        )}
        {activeLinkedDeal && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-r from-[#0F172A]/95 via-[#1E3A8A]/95 to-[#0F172A]/95 border-t border-amber-400/60 px-2 py-1 flex items-center justify-between gap-1 text-white">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wide text-amber-300 uppercase truncate">
              <Zap className="w-2.5 h-2.5 fill-current shrink-0" />
              <span>DEAL IS LIVE!</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-white shrink-0">
              {formatINR(activeLinkedDeal.offerPrice)}
            </span>
          </div>
        )}
      </AnimatedLink>

      <div
        className={`flex-1 flex flex-col justify-between ${
          compact ? 'p-2.5 sm:p-3 gap-2' : 'p-4 gap-3'
        }`}
      >
        <div className="space-y-1.5">
          <div
            className={`flex items-center gap-1 text-slate-500 min-w-0 ${
              compact ? 'text-[10px] sm:text-[11px]' : 'text-xs'
            }`}
          >
            <span className="font-medium text-slate-600 truncate shrink-0 max-w-[55%]">
              {product.brand}
            </span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="truncate min-w-0">{product.unit}</span>
          </div>

          <AnimatedLink
            to={productPath}
            className={`block font-semibold text-slate-900 leading-snug line-clamp-1 group-hover:text-[#1E3A8A] transition-colors ${
              compact ? 'text-xs sm:text-sm' : 'text-base'
            }`}
          >
            {product.name}
          </AnimatedLink>
        </div>

        <div
          className={`flex items-center justify-between gap-1.5 border-t border-slate-100 ${
            compact ? 'pt-1.5' : 'pt-2 gap-2'
          }`}
        >
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`font-mono font-semibold text-slate-900 tabular-nums ${
                compact ? 'text-xs sm:text-sm' : 'text-base'
              }`}
            >
              {formatINR(activePrice)}
            </span>
            {activeMrp > activePrice && (
              <span
                className={`font-mono text-slate-400 line-through tabular-nums ${
                  compact ? 'hidden sm:inline text-[11px]' : 'text-xs'
                }`}
              >
                {formatINR(activeMrp)}
              </span>
            )}
            {discountPct > 0 && !compact && (
              <span className="text-xs font-medium text-amber-700 tabular-nums">
                -{discountPct}%
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleReserve}
            disabled={!canReserve}
            aria-label={`Add ${product.name} package ${activeSize?.size || ''} to cart`}
            className={`relative z-10 inline-flex items-center justify-center rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 ${
              compact ? 'gap-1 px-2.5 py-1.5 text-[11px]' : 'gap-1.5 px-3.5 py-2 text-xs'
            } ${
              justAdded
                ? 'bg-emerald-700 text-white cursor-pointer'
                : canReserve
                ? 'bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            {justAdded ? (
              <>
                <Check className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                <span>Added</span>
              </>
            ) : (
              <>
                {canReserve && <Plus className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />}
                <span>{canReserve ? 'Add to Cart' : compact ? 'No Stock' : 'Out of Stock'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
});
