import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Mail, MapPin, Minus, Phone, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useMotionNav } from '../context/MotionNavContext';
import {
  calculateBagSummary,
  formatINR,
  PAYMENT_MODE_LABEL,
  validateBookingCustomerInput,
} from '../lib/bookingStore';
import { validateCustomerEmail } from '../lib/mallConfig';
import { resolveOrderProductImage, resolveOrderProductPath } from '../lib/ordersView';
import { BagItem, BranchName, PickupSlot } from '../lib/types';
import { QrPassCard } from './QrPassCard';
import { ResilientImage } from './ResilientImage';

const BRANCHES: BranchName[] = [
  'Hirapur - Hari Mandir Road',
  'Rangatand - Near Railway Station',
];

const PICKUP_SLOTS: PickupSlot[] = [
  'Within 2 Hours',
  'Today Evening 5-8 PM',
  'Tomorrow Morning',
];

export function BagDrawer() {
  const {
    bag,
    bagSummary,
    products,
    isBagDrawerOpen,
    setBagDrawerOpen,
    updateBagQuantity,
    removeFromBag,
    submitStandardBooking,
    lastCreatedPass,
    setLastCreatedPass,
    siteSettings,
  } = useStore();

  const { animatedNavigate } = useMotionNav();
  const [isBookingFormOpen, setIsBookingFormOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [eventAddress, setEventAddress] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [emailInlineError, setEmailInlineError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState<BranchName>('Hirapur - Hari Mandir Road');
  const [pickupSlot, setPickupSlot] = useState<PickupSlot>('Within 2 Hours');
  const [error, setError] = useState<string | null>(null);

  const pendingItems = useMemo(
    () => bag.filter((item) => !item.orderPlaced),
    [bag]
  );
  const pendingSummary = useMemo(
    () => calculateBagSummary(pendingItems),
    [pendingItems]
  );
  const placedCount = bag.length - pendingItems.length;

  const closeDrawer = () => {
    setBagDrawerOpen(false);
    setError(null);
    setIsBookingFormOpen(false);
  };

  const openProductPage = (item: BagItem) => {
    const productPath = resolveOrderProductPath(item, products) ?? '/category/all';
    animatedNavigate(productPath, { onBeforeNavigate: closeDrawer });
  };

  const handleConfirmEmail = () => {
    const emailErr = validateCustomerEmail(customerEmail);
    if (emailErr) {
      setEmailConfirmed(false);
      setEmailInlineError(emailErr);
      return;
    }
    setEmailInlineError(null);
    setEmailConfirmed(true);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateBookingCustomerInput({
      customerName,
      eventAddress,
      requireEventAddress: true,
      customerEmail,
      requireEmail: true,
      phone,
      requirePhone: true,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setEmailInlineError(null);
    try {
      submitStandardBooking({
        customerName,
        eventAddress: eventAddress.trim(),
        customerEmail: customerEmail.trim(),
        phone: phone.trim(),
        branch,
        pickupSlot,
      });
      setIsBookingFormOpen(false);
      setBagDrawerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete your catering booking.');
    }
  };

  return (
    <AnimatePresence>
      {isBagDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/45 will-change-[opacity]"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 35, stiffness: 400, mass: 0.78 }}
            aria-label="Pickup Bag and Quick-Book Drawer"
            className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col z-10 will-change-transform transform-gpu"
          >
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {lastCreatedPass ? 'Booking Confirmed' : 'Your Catering Bag'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lastCreatedPass
                    ? 'Show or tell this 4-digit Booking Code at the Catering Desk'
                    : `${bagSummary.itemCount} ${bagSummary.itemCount === 1 ? 'package' : 'packages'} saved on this device`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close pickup bag"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {lastCreatedPass ? (
                <div className="space-y-4">
                  <QrPassCard
                    booking={lastCreatedPass}
                    onTrackClick={() => {
                      const code = lastCreatedPass.pickupCode;
                      animatedNavigate(`/track-order?id=${encodeURIComponent(code)}`, {
                        onBeforeNavigate: () => {
                          setLastCreatedPass(null);
                          closeDrawer();
                        },
                      });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLastCreatedPass(null)}
                      className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer transition-colors"
                    >
                      View Bag Items
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        animatedNavigate('/orders', {
                          onBeforeNavigate: () => {
                            setLastCreatedPass(null);
                            closeDrawer();
                          },
                        });
                      }}
                      className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-slate-800 hover:text-[#1E3A8A] cursor-pointer transition-colors"
                    >
                      View Orders
                    </button>
                  </div>
                </div>
              ) : bag.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                  <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="font-display text-lg font-semibold text-slate-900">
                    Your catering bag is empty
                  </p>
                  <p className="text-sm text-slate-500 mt-1 max-w-xs">
                    Select guest plates for wedding buffets, live chaat or tandoor counters, house party combos, or bulk thali packs.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5 w-full max-w-xs">
                    <button
                      type="button"
                      onClick={() => {
                        animatedNavigate('/sections', { onBeforeNavigate: closeDrawer });
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172E6E] cursor-pointer"
                    >
                      Browse Catering Menus
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        animatedNavigate('/orders', { onBeforeNavigate: closeDrawer });
                      }}
                      className="w-full py-2.5 px-4 rounded-lg border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      View My Orders
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Bag Items — tapping anywhere on a product opens its exact product page */}
                  <ul className="space-y-2.5" aria-label="Bag items">
                    {bag.map((item) => {
                      const imgSrc = resolveOrderProductImage(item, products);
                      const isPlaced = Boolean(item.orderPlaced);

                      return (
                        <li
                          key={`${item.productId}::${item.variant}`}
                          role="link"
                          tabIndex={0}
                          onClick={() => openProductPage(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openProductPage(item);
                            }
                          }}
                          aria-label={`Open ${item.name}`}
                          className={`group rounded-xl border p-3 flex items-start gap-3 cursor-pointer transition-colors ${
                            isPlaced
                              ? 'border-emerald-200 bg-emerald-50/35 hover:border-emerald-300'
                              : 'border-slate-200 bg-white hover:border-[#1E3A8A]/50'
                          }`}
                        >
                          <div className="w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                            <ResilientImage
                              src={imgSrc}
                              alt={item.name}
                              loading="eager"
                              compactFallback
                              className="w-full h-full object-cover object-[50%_20%] group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 group-hover:text-[#1E3A8A] truncate transition-colors">
                                  {item.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {item.brand} · Package{' '}
                                  <span className="font-mono font-semibold text-slate-800">
                                    {item.variant}
                                  </span>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeFromBag(item.productId, item.variant);
                                }}
                                aria-label={`Remove ${item.name}`}
                                className="p-1.5 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-end justify-between gap-2">
                              {isPlaced ? (
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                                    {formatINR(item.price * item.quantity)}
                                  </span>
                                  {item.quantity > 1 && (
                                    <span className="text-xs text-slate-500">
                                      × {item.quantity}
                                    </span>
                                  )}
                                  {item.orderPickupCode && (
                                    <span className="font-mono text-[11px] font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-md tabular-nums">
                                      PIN {item.orderPickupCode}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateBagQuantity(item.productId, item.variant, -1);
                                    }}
                                    aria-label={`Decrease quantity of ${item.name}`}
                                    className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateBagQuantity(item.productId, item.variant, 1);
                                    }}
                                    aria-label={`Increase quantity of ${item.name}`}
                                    className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}

                              {isPlaced ? (
                                <span
                                  data-testid="bag-item-order-placed"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold whitespace-nowrap shrink-0 self-end"
                                >
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Order Placed</span>
                                </span>
                              ) : (
                                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0 self-end">
                                  {formatINR(item.price * item.quantity)}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {pendingItems.length > 0 ? (
                    <>
                      {/* Summary for unplaced items */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                        {placedCount > 0 && (
                          <p className="text-xs font-medium text-emerald-700 pb-1 border-b border-slate-200">
                            Reserving {pendingSummary.itemCount} new{' '}
                            {pendingSummary.itemCount === 1 ? 'item' : 'items'} · {placedCount}{' '}
                            already placed
                          </p>
                        )}
                        <div className="flex justify-between text-slate-600">
                          <span>Total MRP</span>
                          <span className="font-mono tabular-nums">
                            {formatINR(pendingSummary.totalMrp)}
                          </span>
                        </div>
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>{siteSettings.mallName} Savings</span>
                          <span className="font-mono tabular-nums">
                            -{formatINR(pendingSummary.savings)}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-900 font-bold text-base pt-2 border-t border-slate-200">
                          <span>Total Amount</span>
                          <span className="font-mono tabular-nums">
                            {formatINR(pendingSummary.subtotal)}
                          </span>
                        </div>
                      </div>

                      {!isBookingFormOpen ? (
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setIsBookingFormOpen(true);
                          }}
                          data-testid="cart-book-btn"
                          className="w-full py-3.5 px-5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>Book</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <form
                          onSubmit={handleConfirmBooking}
                          noValidate
                          className="space-y-4 border-t border-slate-200 pt-5"
                          data-testid="catering-booking-form"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display text-base font-bold text-slate-900">
                                Booking Details
                              </h3>
                              <p className="text-xs text-slate-500">
                                All fields below are required to confirm your catering booking.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setError(null);
                                setIsBookingFormOpen(false);
                              }}
                              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                            >
                              Back
                            </button>
                          </div>

                          {error && (
                            <div
                              role="alert"
                              data-testid="booking-form-error"
                              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
                            >
                              {error}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <label htmlFor="bag-name" className="block text-xs font-semibold text-slate-700">
                              Full Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              id="bag-name"
                              type="text"
                              required
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              placeholder="Enter your full name"
                              className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#1E3A8A] text-sm outline-none"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label htmlFor="bag-address" className="block text-xs font-semibold text-slate-700">
                              Exact Event Address <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                              <textarea
                                id="bag-address"
                                rows={2}
                                required
                                value={eventAddress}
                                onChange={(e) => setEventAddress(e.target.value)}
                                placeholder="Venue / house number, street, landmark, city"
                                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 focus:border-[#1E3A8A] text-sm outline-none resize-none"
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label htmlFor="bag-email" className="block text-xs font-semibold text-slate-700">
                              Email Address <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="bag-email"
                                type="email"
                                required
                                value={customerEmail}
                                onChange={(e) => {
                                  setCustomerEmail(e.target.value);
                                  setEmailConfirmed(false);
                                  if (emailInlineError) setEmailInlineError(null);
                                }}
                                placeholder="you@example.com"
                                className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm outline-none transition-colors ${
                                  emailConfirmed
                                    ? 'border-emerald-500 bg-emerald-50/40 text-slate-900'
                                    : emailInlineError
                                    ? 'border-red-400 focus:border-red-500'
                                    : 'border-slate-300 focus:border-[#1E3A8A]'
                                }`}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={handleConfirmEmail}
                              data-testid="confirm-email-btn"
                              className={`w-full h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                                emailConfirmed
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : 'border-blue-200 bg-blue-50/60 hover:bg-blue-50 text-[#1E3A8A]'
                              }`}
                            >
                              {emailConfirmed ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>Notification Email Confirmed</span>
                                </>
                              ) : (
                                <>
                                  <Mail className="w-3.5 h-3.5 shrink-0" />
                                  <span>Send Confirmation to This Email</span>
                                </>
                              )}
                            </button>
                            {emailInlineError && (
                              <p role="alert" className="text-[11px] text-red-600 font-medium">
                                {emailInlineError}
                              </p>
                            )}
                            {emailConfirmed && !emailInlineError && (
                              <p
                                data-testid="email-confirmed-note"
                                className="text-[11px] text-emerald-700 font-medium"
                              >
                                Confirmation will be sent to {customerEmail.trim()}.
                              </p>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <label htmlFor="bag-phone" className="block text-xs font-semibold text-slate-700">
                              Phone Number <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="bag-phone"
                                type="tel"
                                inputMode="numeric"
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="10-digit phone number"
                                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 focus:border-[#1E3A8A] text-sm font-mono tabular-nums outline-none"
                              />
                            </div>
                          </div>

                          <fieldset className="space-y-2">
                            <legend className="text-xs font-semibold text-slate-700">
                              Preferred Kitchen Hub
                            </legend>
                            <div className="grid grid-cols-1 gap-2">
                              {BRANCHES.map((b) => (
                                <label
                                  key={b}
                                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                                    branch === b
                                      ? 'border-[#1E3A8A] bg-blue-50/60 text-slate-900 font-semibold'
                                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    name="bag-branch"
                                    value={b}
                                    checked={branch === b}
                                    onChange={() => setBranch(b)}
                                    className="accent-[#1E3A8A]"
                                  />
                                  <span>{b}</span>
                                </label>
                              ))}
                            </div>
                          </fieldset>

                          <div className="space-y-1.5">
                            <label htmlFor="bag-slot" className="block text-xs font-semibold text-slate-700">
                              Preferred Slot
                            </label>
                            <select
                              id="bag-slot"
                              value={pickupSlot}
                              onChange={(e) => setPickupSlot(e.target.value as PickupSlot)}
                              className="w-full h-10 px-3 rounded-lg border border-slate-300 focus:border-[#1E3A8A] text-sm bg-white outline-none"
                            >
                              {PICKUP_SLOTS.map((slot) => (
                                <option key={slot} value={slot}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-800">
                            <span className="font-semibold">Payment Mode:</span> {PAYMENT_MODE_LABEL}
                          </div>

                          <button
                            type="submit"
                            data-testid="confirm-booking-btn"
                            className="w-full py-3.5 px-5 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            <span>Confirm Booking</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </form>
                      )}
                    </>
                  ) : (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <p className="text-sm font-bold">
                          All items in your bag have orders placed
                        </p>
                      </div>
                      <p className="text-xs text-emerald-700">
                        Your items stay saved here. Tap any product to open it, or check your orders and live packing progress.
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            animatedNavigate('/orders', { onBeforeNavigate: closeDrawer });
                          }}
                          className="h-10 px-3 rounded-xl bg-[#1E3A8A] hover:bg-[#172E6E] text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          View Orders
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            animatedNavigate('/track-order', { onBeforeNavigate: closeDrawer });
                          }}
                          className="h-10 px-3 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-900 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Track Order
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          animatedNavigate('/sections', { onBeforeNavigate: closeDrawer });
                        }}
                        className="w-full h-9 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Browse More Menus
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
