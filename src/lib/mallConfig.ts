import type { BookingRecord, SiteSettings } from './types';

export interface MallLiveConfig {
  mallName: string;
  mallPhone: string;
  mallEmail: string;
  mallAddress: string;
  isLiveEmailEnabled: boolean;
}

export type EmailNotificationStatus =
  | 'none'
  | 'simulated_queued'
  | 'live_sent'
  | 'live_failed';

export interface OrderReadyEmailPayload {
  orderId: string;
  pickupCode: string;
  customerName: string;
  customerEmail: string;
  branch: string;
  pickupSlot: string;
  items: Array<{
    name: string;
    variant: string;
    quantity: number;
    price: number;
  }>;
  subtotal: number;
  mallName: string;
  mallPhone: string;
  mallEmail: string;
  mallAddress: string;
  subject: string;
  text: string;
  statusTrigger: 'Packing' | 'Ready';
  emailType?: 'order_ready' | 'booking_confirmation';
  eventAddress?: string;
  customerPhone?: string;
}

export interface SimulatedEmailLogEntry {
  id: string;
  orderId: string;
  to: string;
  subject: string;
  bodyPreview: string;
  queuedAt: string;
  mode: 'simulated' | 'live_sent' | 'live_failed';
  note?: string;
}

const SIMULATED_EMAIL_LOG_KEY = 'shankar_mall_simulated_email_logs_v1';

/**
 * Single central default mall live contact configuration.
 * Keep mallPhone, mallEmail, and mallAddress blank until real mall contact details are filled in
 * through the password-protected Manager Portal ("Mall Live Contact Settings").
 * As soon as all four fields (mallName, mallPhone, mallEmail, mallAddress) hold real non-placeholder
 * values, `isLiveEmailEnabled` automatically flips to `true` (Auto-Attach Failsafe).
 */
export const DEFAULT_MALL_LIVE_CONFIG: MallLiveConfig = {
  mallName: 'veyrozcatrin',
  mallPhone: '',
  mallEmail: 'veyrocodex@gmail.com',
  mallAddress: '',
  isLiveEmailEnabled: false,
};

const LEGACY_BRAND_NAMES = new Set([
  'shankar mall',
  'veyrozzmalls',
  'veyrozzmall',
  'veyrozmalls',
]);

export function normalizeBrandName(raw: string | undefined | null): string {
  const clean = (raw ?? '').trim();
  if (!clean) return DEFAULT_MALL_LIVE_CONFIG.mallName;
  if (LEGACY_BRAND_NAMES.has(clean.toLowerCase())) {
    return DEFAULT_MALL_LIVE_CONFIG.mallName;
  }
  return clean;
}

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const PLACEHOLDER_TOKENS = [
  'example.com',
  'example.org',
  'example.net',
  'placeholder',
  'your-mall',
  'your_mall',
  'yourmail',
  'yourname',
  'my-mall',
  'sample',
  'demo@',
  'test@',
  'todo',
  'tbd',
  'xxx',
  '0000000000',
  '1234567890',
  '9999999999',
];

export function isValidEmailFormat(raw: string): boolean {
  const clean = (raw || '').trim();
  if (!clean || clean.length > 160) return false;
  return EMAIL_FORMAT_REGEX.test(clean);
}

export function validateCustomerEmail(raw: string): string | null {
  const clean = (raw || '').trim();
  if (!clean) {
    return 'Please enter your email address for booking notifications.';
  }
  if (!isValidEmailFormat(clean)) {
    return 'Please enter a valid email address (for example, you@example.com).';
  }
  return null;
}

export function isPlaceholderValue(value: string | undefined | null): boolean {
  const clean = (value ?? '').trim().toLowerCase();
  if (!clean) return true;
  if (PLACEHOLDER_TOKENS.some((tok) => clean.includes(tok))) return true;
  if (/^[\d\s\-+()]+$/.test(clean)) {
    const digits = clean.replace(/\D/g, '');
    if (digits.length < 10) return true;
    if (/^(\d)\1+$/.test(digits)) return true;
  }
  return false;
}

export function isValidRealPhone(raw: string | undefined | null): boolean {
  const clean = (raw ?? '').trim();
  if (isPlaceholderValue(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidRealEmail(raw: string | undefined | null): boolean {
  const clean = (raw ?? '').trim();
  if (isPlaceholderValue(clean)) return false;
  return isValidEmailFormat(clean);
}

/**
 * Gatekeeper that automatically computes `isLiveEmailEnabled`.
 * Returns `true` whenever `mallPhone` and `mallEmail` are filled with real,
 * non-placeholder values. Sensible defaults are used if `mallName` or `mallAddress`
 * are left blank or unchanged.
 */
export function computeIsLiveEmailEnabled(input: {
  mallName?: string | null;
  mallPhone?: string | null;
  mallEmail?: string | null;
  mallAddress?: string | null;
}): boolean {
  const phoneOk = isValidRealPhone(input.mallPhone);
  const emailOk = isValidRealEmail(input.mallEmail);
  return phoneOk && emailOk;
}

/**
 * Auto-Attach Failsafe resolver: derives the active MallLiveConfig from store settings
 * (or any partial override), automatically enabling live email notifications the moment
 * real mallEmail and mallPhone are supplied anywhere.
 */
export function resolveMallLiveConfig(
  settings?: Partial<Pick<SiteSettings, 'mallName' | 'mallPhone' | 'mallEmail' | 'mallAddress'>> | null
): MallLiveConfig {
  const rawName = (settings?.mallName ?? '').trim();
  const mallName =
    rawName && !isPlaceholderValue(rawName)
      ? normalizeBrandName(rawName)
      : DEFAULT_MALL_LIVE_CONFIG.mallName;
  const mallPhone = (settings?.mallPhone ?? '').trim();
  const mallEmail = (settings?.mallEmail ?? '').trim() || DEFAULT_MALL_LIVE_CONFIG.mallEmail;
  const rawAddress = (settings?.mallAddress ?? '').trim();
  const mallAddress = rawAddress && !isPlaceholderValue(rawAddress) ? rawAddress : '';

  return {
    mallName,
    mallPhone,
    mallEmail,
    mallAddress,
    isLiveEmailEnabled: computeIsLiveEmailEnabled({
      mallName,
      mallPhone,
      mallEmail,
      mallAddress,
    }),
  };
}

export function buildOrderReadyEmailPayload(params: {
  booking: BookingRecord;
  config: MallLiveConfig;
  statusTrigger: 'Packing' | 'Ready';
}): OrderReadyEmailPayload {
  const { booking, config, statusTrigger } = params;
  const displayOrderId = booking.id.replace(/^#/, '');
  const mallName = normalizeBrandName(config.mallName);
  const mallAddress = config.mallAddress.trim() || booking.branch;
  const mallPhone = config.mallPhone.trim() || 'Contact catering team';

  const itemLines = booking.items.map(
    (item) =>
      `- ${item.name} (Package: ${item.variant}) x${item.quantity} = Rs. ${item.price * item.quantity}`
  );

  const subject = `Your product is ready for pickup at ${mallName}`;
  const text = [
    `Hello ${booking.customerName},`,
    ``,
    `Good news! Your catering booking (#${displayOrderId}) is confirmed and ready with ${mallName}.`,
    `Booking Code: ${booking.pickupCode}`,
    ``,
    `Booking Summary:`,
    ...itemLines,
    ``,
    `Total Amount: Rs. ${booking.subtotal}`,
    ``,
    `Venue / Hub Address: ${mallAddress}`,
    `For help, call/WhatsApp: ${mallPhone}`,
    ``,
    `You will receive a call from the catering team shortly.`,
    `Thank you for booking with ${mallName}!`,
  ].join('\n');

  return {
    orderId: displayOrderId,
    pickupCode: booking.pickupCode,
    customerName: booking.customerName,
    customerEmail: (booking.customerEmail || '').trim(),
    branch: booking.branch,
    pickupSlot: booking.pickupSlot,
    items: booking.items.map((item) => ({
      name: item.name,
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
    })),
    subtotal: booking.subtotal,
    mallName,
    mallPhone,
    mallEmail: config.mallEmail.trim(),
    mallAddress,
    subject,
    text,
    statusTrigger,
  };
}

export function buildBookingConfirmationEmailPayload(params: {
  booking: BookingRecord;
  config: MallLiveConfig;
  eventAddress: string;
  customerPhone: string;
}): OrderReadyEmailPayload {
  const { booking, config, eventAddress, customerPhone } = params;
  const displayOrderId = booking.id.replace(/^#/, '');
  const mallName = normalizeBrandName(config.mallName);
  const mallAddress = config.mallAddress.trim() || booking.branch;
  const mallPhone = config.mallPhone.trim() || 'Contact catering team';
  const cleanEventAddress = eventAddress.trim() || mallAddress;
  const cleanCustomerPhone = customerPhone.trim();

  const itemLines = booking.items.map(
    (item) =>
      `- ${item.name} (${item.variant}) x${item.quantity} = Rs. ${item.price * item.quantity}`
  );

  const subject = `Your catering booking is confirmed at ${mallName}`;
  const text = [
    `Hello ${booking.customerName},`,
    ``,
    `Your catering booking (#${displayOrderId}) has been received!`,
    `Booking Code: ${booking.pickupCode}`,
    `Event Address: ${cleanEventAddress}`,
    `Phone Number: ${cleanCustomerPhone}`,
    `Email: ${(booking.customerEmail || '').trim()}`,
    ``,
    `Selected Catering Packages & Live Counters:`,
    ...itemLines,
    ``,
    `Total Amount: Rs. ${booking.subtotal}`,
    ``,
    `You'll receive a confirmation call from the catering team shortly.`,
    `For help, contact: ${mallPhone}`,
  ].join('\n');

  return {
    orderId: displayOrderId,
    pickupCode: booking.pickupCode,
    customerName: booking.customerName,
    customerEmail: (booking.customerEmail || '').trim(),
    branch: booking.branch,
    pickupSlot: booking.pickupSlot,
    items: booking.items.map((item) => ({
      name: item.name,
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
    })),
    subtotal: booking.subtotal,
    mallName,
    mallPhone,
    mallEmail: config.mallEmail.trim(),
    mallAddress,
    subject,
    text,
    statusTrigger: 'Ready',
    emailType: 'booking_confirmation',
    eventAddress: cleanEventAddress,
    customerPhone: cleanCustomerPhone,
  };
}

export function loadSimulatedEmailLogs(): SimulatedEmailLogEntry[] {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(SIMULATED_EMAIL_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SimulatedEmailLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSimulatedEmailLogs(entries: SimulatedEmailLogEntry[]): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SIMULATED_EMAIL_LOG_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // Ignore storage quota issues
  }
}
