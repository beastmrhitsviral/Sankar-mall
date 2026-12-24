import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, PackageCheck, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatINR,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { flattenOrdersToProductRows } from '../lib/ordersView';
import { AnimatedLink } from '../components/AnimatedLink';
import { ResilientImage } from '../components/ResilientImage';

export function OrdersPage() {
  const { myBookings, products } = useStore();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const orderRows = useMemo(
    () => flattenOrdersToProductRows(myBookings, products),
    [myBookings, products]
  );

  const handleToggleRow = (key: string) => {
    setSelectedKey((prev) => (prev === key ? null : key));
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-5">
      <div className="flex items-baseline justify-between gap-3 md:w-[540px] md:max-w-full">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Orders
        </h1>
        {orderRows.length > 0 && (
          <span className="text-xs sm:text-sm font-medium text-slate-500 whitespace-nowrap">
            {orderRows.length} {orderRows.length === 1 ? 'item' : 'items'}
          </span>
        )}
      </div>

      {orderRows.length === 0 ? (
        <div className="w-full md:w-[540px] md:max-w-full rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 mx-auto flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-[#1E3A8A]" />
          </div>
          <p className="font-display text-lg font-bold text-slate-900">
            No orders yet
          </p>
          <p className="text-sm text-slate-600">
            Orders placed on this device will appear here.
          </p>
          <div className="pt-1">
            <AnimatedLink
              to="/sections"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-sm font-semibold transition-colors"
            >
              Browse Menus
            </AnimatedLink>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 items-start" role="list" aria-label="Orders list">
          {orderRows.map((row) => {
            const isSelected = selectedKey === row.key;
            const statusLabel = getOrderStatusLabel(row.booking.status);
            const statusClass = getOrderStatusBadgeClass(row.booking.status);
            const lineTotal = row.item.price * row.item.quantity;

            return (
              <div
                key={row.key}
                role="listitem"
                className="w-full md:w-[540px] md:max-w-full"
              >
                <div
                  className={`w-full rounded-2xl border bg-white overflow-hidden transition-[border-color,box-shadow] duration-150 ${
                    isSelected
                      ? 'border-[#1E3A8A] shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                <button
                  type="button"
                  onClick={() => handleToggleRow(row.key)}
                  aria-expanded={isSelected}
                  className="w-full p-3.5 sm:p-4 flex items-center gap-3.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A]"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <ResilientImage
                      src={row.image}
                      alt={row.item.name}
                      loading="eager"
                      compactFallback
                      className="w-full h-full object-cover object-[50%_20%]"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-slate-500 truncate">
                        {row.item.brand}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                      {row.item.name}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatINR(lineTotal)}
                        {row.item.quantity > 1 && (
                          <span className="font-sans text-xs font-medium text-slate-500 ml-1.5">
                            × {row.item.quantity}
                          </span>
                        )}
                      </span>
                      <span
                        data-testid="order-pickup-pin"
                        className="font-mono text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md tabular-nums whitespace-nowrap shrink-0"
                      >
                        Code {row.booking.pickupCode}
                      </span>
                    </div>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                        {row.productPath ? (
                          <AnimatedLink
                            to={row.productPath}
                            className="flex-1 md:flex-none h-10 px-4 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span>Open Product</span>
                          </AnimatedLink>
                        ) : (
                          <span
                            aria-disabled="true"
                            className="flex-1 md:flex-none h-10 px-4 rounded-xl bg-slate-100 text-slate-400 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span>Open Product</span>
                          </span>
                        )}

                        <AnimatedLink
                          to={row.trackPath}
                          className="flex-1 md:flex-none h-10 px-4 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#1E3A8A] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Track Order</span>
                        </AnimatedLink>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                </div>

                <p className="text-xs font-medium text-slate-600 px-1.5 pt-1.5">
                  You will get a call from the catering team.
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
