import { useMemo, useState } from 'react';
import {
  Camera,
  ExternalLink,
  Eye,
  Lock,
  LogOut,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildCustomerNotifyWhatsAppUrl,
  formatINR,
} from '../lib/bookingStore';
import { BookingRecord, OrderStatus } from '../lib/types';
import { CloudPublishBanner } from '../components/CloudPublishBanner';
import { LiveDealsManagerPanel } from '../components/LiveDealsManagerPanel';
import { ManageProductsPanel } from '../components/ManageProductsPanel';

type AdminTab = 'all' | 'standard' | 'photo-list' | 'manage-products' | 'live-deals';

export function AdminPage() {
  const {
    bookings,
    liveDeals,
    updateStatus,
    isStaffUnlocked,
    unlockStaffWithPin,
    lockStaff,
  } = useStore();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('all');
  const [previewBooking, setPreviewBooking] = useState<BookingRecord | null>(null);

  const photoRequestsCount = useMemo(
    () => bookings.filter((b) => b.kind === 'photo-list').length,
    [bookings]
  );
  const standardCount = useMemo(
    () => bookings.filter((b) => b.kind === 'standard').length,
    [bookings]
  );
  const readyCount = useMemo(
    () => bookings.filter((b) => b.status === 'Ready').length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    if (activeTab === 'standard') return bookings.filter((b) => b.kind === 'standard');
    if (activeTab === 'photo-list') return bookings.filter((b) => b.kind === 'photo-list');
    return bookings;
  }, [bookings, activeTab]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockStaffWithPin(pin)) {
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const handleLock = () => {
    lockStaff();
    setPin('');
  };

  if (!isStaffUnlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 sm:py-24">
        <div className="border border-slate-200 rounded-2xl p-6 sm:p-8 bg-white shadow-sm space-y-5">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Staff Express Counter
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Enter 4-digit store counter PIN to manage bookings and photo lists.
            </p>
          </div>

          {pinError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
            >
              {pinError}
            </div>
          )}

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-pin" className="block text-xs font-semibold text-slate-700">
                Counter PIN (Demo PIN: 1234)
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN (1234)"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-[#1E3A8A] font-mono text-base tracking-widest outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Unlock Counter Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#1E3A8A]">
            Shankar Mall · Hirapur &amp; Rangatand
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Express Counter Dispatch Board
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLock}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Lock Counter</span>
        </button>
      </div>

      <CloudPublishBanner />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white">
          <p className="text-xs text-slate-500">Total Bookings</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {bookings.length}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-white">
          <p className="text-xs text-slate-500">Item Bag Bookings</p>
          <p className="font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums mt-1">
            {standardCount}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60">
          <p className="text-xs text-amber-800 font-medium">Photo List Requests</p>
          <p className="font-mono text-2xl font-bold text-amber-900 tabular-nums mt-1">
            {photoRequestsCount}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60">
          <p className="text-xs text-emerald-800 font-medium">Ready at Counter</p>
          <p className="font-mono text-2xl font-bold text-emerald-900 tabular-nums mt-1">
            {readyCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl w-fit">
        {(
          [
            { id: 'all', label: `All Requests (${bookings.length})` },
            { id: 'standard', label: `Item Bookings (${standardCount})` },
            { id: 'photo-list', label: `Photo List Requests (${photoRequestsCount})` },
            { id: 'manage-products', label: 'Manage Products' },
            { id: 'live-deals', label: `Live Deals (${liveDeals.length})` },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'manage-products' ? (
        <ManageProductsPanel />
      ) : activeTab === 'live-deals' ? (
        <LiveDealsManagerPanel />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const notifyHref = buildCustomerNotifyWhatsAppUrl(booking);

            return (
              <article
                key={booking.id}
                className="border border-slate-200 rounded-2xl bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-lg font-bold text-[#1E3A8A] tabular-nums">
                        {booking.id}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-base font-bold text-slate-900">
                        {booking.customerName}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                        {booking.kind === 'photo-list' ? (
                          <>
                            <Camera className="w-3.5 h-3.5 text-amber-600" />
                            <span>Photo List Request</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5 text-[#1E3A8A]" />
                            <span>Standard Booking</span>
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600">
                      <span className="font-mono">+91 {booking.phone}</span> · {booking.branch} · Slot:{' '}
                      <span className="font-medium text-slate-900">{booking.pickupSlot}</span>
                    </p>
                  </div>

                  {/* 1-Click Status Progression + WhatsApp Notify */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200">
                      {(['Pending', 'Packing', 'Ready'] as OrderStatus[]).map((statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => updateStatus(booking.id, statusOption)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            booking.status === statusOption
                              ? statusOption === 'Ready'
                                ? 'bg-emerald-700 text-white'
                                : statusOption === 'Packing'
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {statusOption}
                        </button>
                      ))}
                    </div>

                    <a
                      href={notifyHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors"
                    >
                      <span>Notify Customer on WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Payload Details */}
                {booking.kind === 'standard' ? (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <ul className="text-xs text-slate-700 space-y-1">
                      {booking.items.map((item) => (
                        <li key={`${item.productId}-${item.variant}`}>
                          • {item.name} ({item.variant}) × {item.quantity} —{' '}
                          <span className="font-mono font-semibold tabular-nums">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Counter Total</p>
                      <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatINR(booking.subtotal)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="flex-1 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-500">
                        Customer Notes / Items
                      </p>
                      {booking.listText ? (
                        <pre className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap font-sans">
                          {booking.listText}
                        </pre>
                      ) : (
                        <p className="text-xs text-slate-500 italic">
                          Handwritten photo uploaded (no typed text).
                        </p>
                      )}
                    </div>

                    {booking.photoDataUrl && (
                      <div className="flex items-center gap-3 shrink-0 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <img
                          src={booking.photoDataUrl}
                          alt={`Photo list for ${booking.id}`}
                          className="w-16 h-20 object-cover rounded-lg border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewBooking(booking)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold hover:bg-[#172E6E] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview Photo</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Photo List Preview Modal */}
      {previewBooking && previewBooking.kind === 'photo-list' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo list preview for ${previewBooking.id}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setPreviewBooking(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-bold text-[#1E3A8A]">
                  {previewBooking.id} · {previewBooking.customerName}
                </p>
                <p className="text-xs text-slate-500">
                  {previewBooking.branch} · {previewBooking.pickupSlot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewBooking(null)}
                aria-label="Close photo preview"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 max-h-[75vh] overflow-y-auto flex justify-center">
              <img
                src={previewBooking.photoDataUrl}
                alt={`Full photo list for ${previewBooking.id}`}
                className="max-w-full max-h-[65vh] object-contain rounded-lg border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
