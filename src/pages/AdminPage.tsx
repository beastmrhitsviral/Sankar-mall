import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Lock,
  LogOut,
  Package,
  Search,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildCustomerNotifyWhatsAppUrl,
  findBookingsByQuery,
  formatINR,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from '../lib/bookingStore';
import { OrderStatus } from '../lib/types';
import { CloudPublishBanner } from '../components/CloudPublishBanner';
import { LiveDealsManagerPanel } from '../components/LiveDealsManagerPanel';
import { ManageProductsPanel } from '../components/ManageProductsPanel';

type AdminTab = 'reservations' | 'manage-products' | 'live-deals';

export function AdminPage() {
  const {
    bookings,
    liveDeals,
    siteSettings,
    updateStatus,
    isStaffUnlocked,
    unlockStaffWithPin,
    lockStaff,
  } = useStore();

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('reservations');
  const [pickupCodeQuery, setPickupCodeQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === 'Pending' || b.status === 'Packing').length,
    [bookings]
  );
  const readyCount = useMemo(
    () => bookings.filter((b) => b.status === 'Ready').length,
    [bookings]
  );
  const completedCount = useMemo(
    () => bookings.filter((b) => b.status === 'Completed').length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const base = pickupCodeQuery.trim()
      ? findBookingsByQuery(pickupCodeQuery, undefined, bookings)
      : bookings;
    if (statusFilter === 'All') return base;
    return base.filter((b) => b.status === statusFilter);
  }, [bookings, pickupCodeQuery, statusFilter]);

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
              Enter your counter or manager PIN to view orders and update packing status.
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
                Staff or Manager PIN
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN"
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
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#1E3A8A]">
            {siteSettings.mallName} · Hirapur &amp; Rangatand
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white">
          <p className="text-xs text-slate-500">Total Reservations</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {bookings.length}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60">
          <p className="text-xs text-amber-800 font-medium">Needs Packing</p>
          <p className="font-mono text-2xl font-bold text-amber-900 tabular-nums mt-1">
            {pendingCount}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60">
          <p className="text-xs text-emerald-800 font-medium">Packed &amp; Ready</p>
          <p className="font-mono text-2xl font-bold text-emerald-900 tabular-nums mt-1">
            {readyCount}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-100/70">
          <p className="text-xs text-slate-700 font-medium">Billing Completed</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {completedCount}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl w-fit">
        {(
          [
            { id: 'reservations', label: `Pickup Reservations (${bookings.length})` },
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
          <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={pickupCodeQuery}
                onChange={(e) => setPickupCodeQuery(e.target.value)}
                placeholder="Search by customer name or pickup code"
                aria-label="Search by customer name or pickup code"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 focus:border-[#1E3A8A] text-sm outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Pending', 'Packing', 'Ready', 'Completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st === 'All' ? 'All Orders' : getOrderStatusLabel(st)}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="p-10 text-center bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">
              No reservations found for that Pickup Code or status.
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const notifyHref = buildCustomerNotifyWhatsAppUrl(booking);
              const isCompleted = booking.status === 'Completed';

              return (
                <article
                  key={booking.id}
                  className="border border-slate-200 rounded-2xl bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base sm:text-lg font-bold text-slate-900">
                          {booking.customerName}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getOrderStatusBadgeClass(
                            booking.status
                          )}`}
                        >
                          {getOrderStatusLabel(booking.status)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">
                        {booking.branch} · Slot:{' '}
                        <span className="font-medium text-slate-900">{booking.pickupSlot}</span>
                        {booking.pickupCode ? (
                          <span className="text-slate-500"> · Code {booking.pickupCode}</span>
                        ) : null}
                        {booking.phone ? ` · +91 ${booking.phone}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isCompleted && booking.status !== 'Ready' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(booking.id, 'Ready')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>Mark Packed</span>
                        </button>
                      )}

                      {!isCompleted ? (
                        <button
                          type="button"
                          onClick={() => updateStatus(booking.id, 'Completed')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Completed</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Order Completed</span>
                        </span>
                      )}

                      {booking.phone && (
                        <a
                          href={notifyHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>WhatsApp</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <ul className="text-xs text-slate-700 space-y-1">
                      {booking.items.map((item) => (
                        <li key={`${item.productId}-${item.variant}`}>
                          • {item.name} (Size{' '}
                          <span className="font-mono font-bold text-[#1E3A8A]">{item.variant}</span>) ×{' '}
                          {item.quantity} —{' '}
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
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
