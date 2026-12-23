import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Mail,
  MapPin,
} from 'lucide-react';
import { generateQrMatrix } from '../lib/qr';
import {
  buildStoreWhatsAppUrl,
  formatINR,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { BookingRecord } from '../lib/types';

interface QrPassCardProps {
  booking: BookingRecord;
  onTrackClick?: () => void;
}

export function QrPassCard({ booking, onTrackClick }: QrPassCardProps) {
  const [copied, setCopied] = useState(false);

  const qrPayload = useMemo(
    () => `${booking.pickupCode}|${booking.id}|${booking.branch}`,
    [booking.branch, booking.id, booking.pickupCode]
  );
  const matrix = useMemo(() => generateQrMatrix(qrPayload), [qrPayload]);
  const whatsappHref = buildStoreWhatsAppUrl(booking);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(booking.pickupCode);
    } catch {
      // Clipboard fallback in non-HTTPS/iframe environments
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* High-Contrast 4-Digit Express Pickup Code Header */}
      <div className="bg-[#0F172A] text-white px-5 py-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
            Catering Booking Code
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-white/10 px-2.5 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Reserved</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 bg-white/10 border border-white/15 rounded-xl px-4 py-3">
          <div>
            <p
              data-testid="pickup-code-display"
              className="font-mono text-4xl font-extrabold tracking-[0.22em] text-white tabular-nums leading-none"
            >
              {booking.pickupCode}
            </p>
            <p className="text-xs text-blue-200 mt-1.5 font-medium">
              Status: {getOrderStatusLabel(booking.status)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="h-10 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs font-medium text-blue-100">
          Show or tell this 4-digit Booking Code at our Catering Dispatch Desk.
        </p>
      </div>

      <div className="p-5 space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-slate-100">
          <div
            className="bg-white p-3 rounded-lg border border-slate-200 shrink-0"
            aria-label={`QR Code for Pickup Code ${booking.pickupCode}`}
          >
            <svg
              width="116"
              height="116"
              viewBox="0 0 21 21"
              shapeRendering="crispEdges"
              className="block"
            >
              <rect width="21" height="21" fill="#FFFFFF" />
              {matrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c}
                      y={r}
                      width="1"
                      height="1"
                      fill="#0F172A"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>

          <div className="space-y-2 text-sm text-slate-700 w-full">
            <p className="font-semibold text-slate-900 text-base">{booking.customerName}</p>
            {booking.customerEmail && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5 break-all">
                <Mail className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                <span>{booking.customerEmail}</span>
              </p>
            )}
            {booking.phone && (
              <p className="font-mono text-xs text-slate-500 tabular-nums">+91 {booking.phone}</p>
            )}
            <div className="flex items-start gap-2 pt-1">
              <MapPin className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
              <span className="text-slate-800 font-medium">{booking.branch}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>Pickup: {booking.pickupSlot}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{booking.paymentMode}</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reserved Packages ({booking.items.length})</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">
              Total {formatINR(booking.subtotal)}
            </span>
          </div>
          <ul className="divide-y divide-slate-100 max-h-40 overflow-y-auto pr-1">
            {booking.items.map((item) => (
              <li
                key={`${item.productId}-${item.variant}`}
                className="py-2 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    Package {item.variant} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm font-medium text-slate-900 tabular-nums shrink-0">
                  {formatINR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          {booking.savings > 0 && (
            <p className="text-xs text-emerald-700 font-medium pt-1">
              Total Catering Savings: {formatINR(booking.savings)}
            </p>
          )}
        </div>

        <div className="pt-2 space-y-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm transition-colors"
          >
            <span>Send Pickup Code to Store WhatsApp</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>
          {onTrackClick && (
            <button
              type="button"
              onClick={onTrackClick}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 font-medium text-sm transition-colors cursor-pointer"
            >
              Track Order Live
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
