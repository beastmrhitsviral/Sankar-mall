import { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ExternalLink, Mail, Package, Trash2 } from 'lucide-react';
import {
  buildCustomerNotifyWhatsAppUrl,
  formatINR,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { resolveOrderProductImage } from '../lib/ordersView';
import { BookingRecord, OrderStatus, Product } from '../lib/types';
import { ResilientImage } from './ResilientImage';

interface ManageOrderCardProps {
  booking: BookingRecord;
  products: Product[];
  onUpdateStatus: (bookingId: string, status: OrderStatus) => void;
  onRemoveOrder: (bookingId: string) => void;
  showWhatsApp?: boolean;
}

export function ManageOrderCard({
  booking,
  products,
  onUpdateStatus,
  onRemoveOrder,
  showWhatsApp = false,
}: ManageOrderCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isCompleted = booking.status === 'Completed';
  const isReady = booking.status === 'Ready';
  const notifyHref = buildCustomerNotifyWhatsAppUrl(booking);

  return (
    <article
      data-testid="manage-order-card"
      className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 flex flex-col justify-between gap-3 sm:gap-4 min-w-0 shadow-xs"
    >
      <div className="space-y-3 min-w-0">
        {/* Order Header */}
        <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {booking.customerName}
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold whitespace-nowrap shrink-0 ${getOrderStatusBadgeClass(
                  booking.status
                )}`}
              >
                {getOrderStatusLabel(booking.status)}
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-500 leading-snug break-words">
              <span className="font-mono font-bold text-[#1E3A8A]">
                PIN {booking.pickupCode}
              </span>
              {' · '}
              <span>{booking.branch.split(' - ')[0]}</span>
              {' · '}
              <span>{booking.pickupSlot}</span>
              {booking.phone ? ` · +91 ${booking.phone}` : ''}
            </p>
            {booking.customerEmail && (
              <p className="text-[11px] text-slate-600 flex items-center gap-1 min-w-0">
                <Mail className="w-3 h-3 text-[#1E3A8A] shrink-0" />
                <span className="truncate">{booking.customerEmail}</span>
              </p>
            )}
            {booking.emailNotificationStatus === 'simulated_queued' && (
              <div
                data-testid="simulated-email-queued-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-semibold"
              >
                <Mail className="w-3 h-3 text-amber-600 shrink-0" />
                <span>{booking.emailNotificationNote || 'Simulated: Packed notification queued'}</span>
              </div>
            )}
            {booking.emailNotificationStatus === 'live_sent' && (
              <div
                data-testid="live-email-sent-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold"
              >
                <Mail className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {booking.emailNotificationNote || `Email sent to ${booking.customerEmail}`}
                </span>
              </div>
            )}
            {booking.emailNotificationStatus === 'live_failed' && (
              <div
                data-testid="live-email-failed-badge"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-semibold"
              >
                <Mail className="w-3 h-3 text-rose-600 shrink-0" />
                <span className="truncate">
                  {booking.emailNotificationNote || 'Live email pending Gmail SMTP setup'}
                </span>
              </div>
            )}
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Remove order for ${booking.customerName}`}
              title="Remove order"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRemoveOrder(booking.id);
                  setConfirmDelete(false);
                }}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Attached Products — Product on top, Size & Price line-wise underneath */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          {booking.items.map((item, idx) => {
            const imgSrc = resolveOrderProductImage(item, products);
            const lineTotal = item.price * item.quantity;

            return (
              <div
                key={`${booking.id}-${item.productId}-${item.variant}-${idx}`}
                className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 rounded-xl bg-slate-50 border border-slate-100 p-2 sm:p-2.5 min-w-0"
              >
                <div className="w-full h-24 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                  <ResilientImage
                    src={imgSrc}
                    alt={item.name}
                    loading="eager"
                    compactFallback
                    className="w-full h-full object-cover object-[50%_20%]"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                  <p className="font-bold text-slate-900 leading-snug line-clamp-2">
                    {item.name}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-600">
                    Package:{' '}
                    <span className="font-mono font-bold text-[#1E3A8A]">
                      {item.variant}
                    </span>
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-700 font-mono tabular-nums">
                    <span className="font-sans text-slate-600">Price: </span>
                    <span className="font-bold text-slate-900">
                      {formatINR(lineTotal)}
                    </span>
                    {item.quantity > 1 && (
                      <span className="font-sans text-slate-500">
                        {' '}
                        ({formatINR(item.price)} × {item.quantity})
                      </span>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Counter Total + Actions */}
      <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs text-slate-500">Counter Total</span>
          <span className="font-mono text-sm sm:text-base font-bold text-slate-900 tabular-nums">
            {formatINR(booking.subtotal)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {!isCompleted && !isReady && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onUpdateStatus(booking.id, 'Ready')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Mark Packed</span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={isCompleted}
            onClick={() => onUpdateStatus(booking.id, 'Completed')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
              isCompleted
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                : 'bg-[#1E3A8A] hover:bg-[#172E6E] text-white cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{isCompleted ? 'Completed' : 'Complete'}</span>
          </motion.button>

          {showWhatsApp && booking.phone && (
            <a
              href={notifyHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>WhatsApp</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
