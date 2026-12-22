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
  mallName: 'Shankar Mall',
  mallPhone: '',
  mallEmail: 'veyrocodex@gmail.com',
  mallAddress: '',
  isLiveEmailEnabled: false,
};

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
    return 'Please enter your email address for pickup notifications.';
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
 * Returns `true` ONLY when mallName, mallPhone, mallEmail, and mallAddress are ALL
 * filled with real, non-placeholder values.
 */
export function computeIsLiveEmailEnabled(input: {
  mallName?: string | null;
  mallPhone?: string | null;
  mallEmail?: string | null;
  mallAddress?: string | null;
}): boolean {
  const nameOk = !isPlaceholderValue(input.mallName) && (input.mallName ?? '').trim().length >= 2;
  const phoneOk = isValidRealPhone(input.mallPhone);
  const emailOk = isValidRealEmail(input.mallEmail);
  const addressOk =
    !isPlaceholderValue(input.mallAddress) && (input.mallAddress ?? '').trim().length >= 8;

  return nameOk && phoneOk && emailOk && addressOk;
}

/**
 * Auto-Attach Failsafe resolver: derives the active MallLiveConfig from store settings
 * (or any partial override), automatically enabling live email notifications the moment
 * complete real mall contact info is supplied anywhere.
 */
export function resolveMallLiveConfig(
  settings?: Partial<Pick<SiteSettings, 'mallName' | 'mallPhone' | 'mallEmail' | 'mallAddress'>> | null
): MallLiveConfig {
  const mallName = (settings?.mallName ?? DEFAULT_MALL_LIVE_CONFIG.mallName).trim() || DEFAULT_MALL_LIVE_CONFIG.mallName;
  const mallPhone = (settings?.mallPhone ?? '').trim();
  const mallEmail = (settings?.mallEmail ?? '').trim() || DEFAULT_MALL_LIVE_CONFIG.mallEmail;
  const mallAddress = (settings?.mallAddress ?? '').trim();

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
  const mallName = config.mallName.trim() || 'Shankar Mall';
  const mallAddress = config.mallAddress.trim() || booking.branch;
  const mallPhone = config.mallPhone.trim() || 'Contact mall desk';

  const itemLines = booking.items.map(
    (item) =>
      `- ${item.name} (Size: ${item.variant}) x${item.quantity} = Rs. ${item.price * item.quantity}`
  );

  const subject = `Your product is ready for pickup at ${mallName}`;
  const text = [
    `Hello ${booking.customerName},`,
    ``,
    `Good news! Your order (#${displayOrderId}) is packed and ready for pickup at ${mallName}.`,
    `Express Pickup PIN: ${booking.pickupCode}`,
    `Pickup Window: ${booking.pickupSlot}`,
    ``,
    `Order Summary:`,
    ...itemLines,
    ``,
    `Total Payable at Counter: Rs. ${booking.subtotal}`,
    ``,
    `Pickup Address: ${mallAddress}`,
    `For directions or help, call/WhatsApp: ${mallPhone}`,
    ``,
    `Please show your 4-digit Pickup PIN (${booking.pickupCode}) at the Express Counter.`,
    `Thank you for shopping with ${mallName}!`,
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
