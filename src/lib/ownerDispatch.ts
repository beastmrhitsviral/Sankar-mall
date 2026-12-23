import { formatINR } from './bookingStore';
import type { StandardBooking } from './types';

/**
 * Single catering owner phone number for future automated WhatsApp / SMS dispatch.
 * Leave blank until the real owner phone number is provided.
 */
export const CATERING_OWNER_PHONE = '';

/**
 * Feature flag for owner phone dispatch.
 * When `false`, phone dispatch stays in preview/standby mode and never blocks bookings.
 * Gmail/email confirmation remains the active live channel.
 */
export const ENABLE_OWNER_PHONE_DISPATCH = false;

const LOCAL_BOOKING_CONTACT_KEY = 'shankar_mall_booking_contact_details_v1';

export interface LocalBookingContactDetails {
  eventAddress: string;
  customerEmail: string;
  customerPhone: string;
  savedAt: string;
}

export interface OwnerDispatchItem {
  name: string;
  variant: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface OwnerDispatchPayload {
  orderId: string;
  pickupCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eventAddress: string;
  items: OwnerDispatchItem[];
  totalAmount: number;
  formattedMessage: string;
  targetOwnerPhone: string;
}

export interface OwnerDispatchResult {
  dispatched: boolean;
  mode: 'standby' | 'queued';
  targetOwnerPhone: string;
  message: string;
}

interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getSafeStorage(customStorage?: StorageLike): StorageLike | null {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  return null;
}

export function saveLocalBookingContactDetails(
  bookingId: string,
  details: {
    eventAddress: string;
    customerEmail: string;
    customerPhone: string;
  },
  customStorage?: StorageLike
): void {
  const storage = getSafeStorage(customStorage);
  if (!storage || !bookingId.trim()) return;
  try {
    const existingRaw = storage.getItem(LOCAL_BOOKING_CONTACT_KEY);
    const existing = existingRaw
      ? (JSON.parse(existingRaw) as Record<string, LocalBookingContactDetails>)
      : {};
    const nextMap =
      existing && typeof existing === 'object' ? { ...existing } : {};
    nextMap[bookingId] = {
      eventAddress: details.eventAddress.trim(),
      customerEmail: details.customerEmail.trim().toLowerCase(),
      customerPhone: details.customerPhone.trim(),
      savedAt: new Date().toISOString(),
    };
    storage.setItem(LOCAL_BOOKING_CONTACT_KEY, JSON.stringify(nextMap));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalBookingContactDetails(
  bookingId: string,
  customStorage?: StorageLike
): LocalBookingContactDetails | null {
  const storage = getSafeStorage(customStorage);
  if (!storage || !bookingId.trim()) return null;
  try {
    const raw = storage.getItem(LOCAL_BOOKING_CONTACT_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, LocalBookingContactDetails>;
    const entry = map?.[bookingId];
    return entry && typeof entry === 'object' ? entry : null;
  } catch {
    return null;
  }
}

export function buildOwnerDispatchPayload(params: {
  booking: StandardBooking;
  eventAddress: string;
  customerEmail: string;
  customerPhone: string;
  ownerPhone?: string;
}): OwnerDispatchPayload {
  const { booking, ownerPhone = CATERING_OWNER_PHONE } = params;
  const eventAddress = params.eventAddress.trim();
  const customerEmail = params.customerEmail.trim().toLowerCase();
  const customerPhone = params.customerPhone.trim();

  const items: OwnerDispatchItem[] = booking.items.map((item) => ({
    name: item.name,
    variant: item.variant,
    price: item.price,
    quantity: item.quantity,
    lineTotal: item.price * item.quantity,
  }));

  const itemLines = items.map(
    (item) =>
      `• ${item.name} (${item.variant}) — ${formatINR(item.price)} x${item.quantity} = ${formatINR(item.lineTotal)}`
  );

  const formattedMessage = [
    `NEW CATERING BOOKING (${booking.id} / PIN ${booking.pickupCode})`,
    `Customer: ${booking.customerName}`,
    `Email: ${customerEmail}`,
    `Phone: ${customerPhone}`,
    `Event Address: ${eventAddress}`,
    '',
    'Selected Packages & Live Counters:',
    ...itemLines,
    '',
    `Total Amount: ${formatINR(booking.subtotal)}`,
  ].join('\n');

  return {
    orderId: booking.id.replace(/^#/, ''),
    pickupCode: booking.pickupCode,
    customerName: booking.customerName,
    customerEmail,
    customerPhone,
    eventAddress,
    items,
    totalAmount: booking.subtotal,
    formattedMessage,
    targetOwnerPhone: ownerPhone.trim(),
  };
}

export function dispatchBookingToOwnerPhone(
  payload: OwnerDispatchPayload,
  options?: {
    enabled?: boolean;
    ownerPhone?: string;
  }
): OwnerDispatchResult {
  const enabled = options?.enabled ?? ENABLE_OWNER_PHONE_DISPATCH;
  const ownerPhone = (options?.ownerPhone ?? payload.targetOwnerPhone ?? CATERING_OWNER_PHONE).trim();

  if (!enabled || !ownerPhone) {
    return {
      dispatched: false,
      mode: 'standby',
      targetOwnerPhone: ownerPhone,
      message:
        'Owner phone dispatch is in standby mode. Live Gmail confirmation remains active.',
    };
  }

  return {
    dispatched: true,
    mode: 'queued',
    targetOwnerPhone: ownerPhone,
    message: `Booking details prepared for owner dispatch to ${ownerPhone}.`,
  };
}
