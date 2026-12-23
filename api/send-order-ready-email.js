import nodemailer from 'nodemailer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_MALL_NAME = 'Shankar Mall';
const DEFAULT_MALL_ADDRESS = 'Dhanbad Express Pickup Counter';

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

function isPlaceholder(value) {
  const clean = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!clean) return true;
  if (PLACEHOLDER_TOKENS.some((tok) => clean.includes(tok))) return true;
  if (/^[\d\s\-+()]+$/.test(clean)) {
    const digits = clean.replace(/\D/g, '');
    if (digits.length < 10) return true;
    if (/^(\d)\1+$/.test(digits)) return true;
  }
  return false;
}

function sanitizeHeader(value, maxLen = 160) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeSecret(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

function normalizeItems(raw) {
  if (!Array.isArray(raw)) return [];
  const list = [];
  for (const entry of raw.slice(0, 50)) {
    if (!entry || typeof entry !== 'object') continue;
    const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 140) : '';
    const variant =
      typeof entry.variant === 'string' && entry.variant.trim()
        ? entry.variant.trim().slice(0, 40)
        : 'Standard';
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(entry.quantity) || 1)));
    const price = Math.max(0, Math.min(1000000, Math.round(Number(entry.price) || 0)));
    if (!name) continue;
    list.push({ name, variant, quantity, price });
  }
  return list;
}

function isLiveMallContactReady({ mallPhone, mallEmail }) {
  const phoneDigits = String(mallPhone || '').replace(/\D/g, '');
  return (
    !isPlaceholder(mallPhone) &&
    phoneDigits.length >= 10 &&
    phoneDigits.length <= 15 &&
    !isPlaceholder(mallEmail) &&
    EMAIL_REGEX.test(mallEmail)
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    const rawOrderId =
      typeof body.orderId === 'string' ? body.orderId.trim().replace(/^#/, '') : '';
    const orderId = sanitizeHeader(rawOrderId, 32);
    const pickupCode =
      typeof body.pickupCode === 'string' && /^\d{4}$/.test(body.pickupCode.trim())
        ? body.pickupCode.trim()
        : '';
    const customerName =
      typeof body.customerName === 'string' && body.customerName.trim()
        ? sanitizeHeader(body.customerName, 100)
        : 'Customer';
    const customerEmail =
      typeof body.customerEmail === 'string'
        ? body.customerEmail.trim().toLowerCase()
        : '';
    const branch =
      typeof body.branch === 'string' && body.branch.trim()
        ? sanitizeHeader(body.branch, 120)
        : '';
    const pickupSlot =
      typeof body.pickupSlot === 'string' && body.pickupSlot.trim()
        ? sanitizeHeader(body.pickupSlot, 60)
        : 'Within 2 Hours';
    const subtotal = Math.max(0, Math.min(5000000, Math.round(Number(body.subtotal) || 0)));
    const items = normalizeItems(body.items);

    const rawMallName =
      typeof body.mallName === 'string' ? sanitizeHeader(body.mallName, 80) : '';
    const mallName = rawMallName && !isPlaceholder(rawMallName) ? rawMallName : DEFAULT_MALL_NAME;
    const mallPhone =
      typeof body.mallPhone === 'string' ? sanitizeHeader(body.mallPhone, 40) : '';
    const mallEmail =
      typeof body.mallEmail === 'string'
        ? body.mallEmail.trim().toLowerCase().slice(0, 160)
        : '';
    const rawMallAddress =
      typeof body.mallAddress === 'string' ? sanitizeHeader(body.mallAddress, 320) : '';
    const mallAddress =
      rawMallAddress && !isPlaceholder(rawMallAddress)
        ? rawMallAddress
        : branch || DEFAULT_MALL_ADDRESS;

    if (!orderId || !customerEmail || !EMAIL_REGEX.test(customerEmail) || customerEmail.length > 160) {
      return res.status(400).json({
        ok: false,
        error: 'Valid orderId and customerEmail are required.',
      });
    }

    if (items.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Order must contain at least one item.',
      });
    }

    if (!isLiveMallContactReady({ mallPhone, mallEmail })) {
      return res.status(200).json({
        ok: false,
        simulated: true,
        error:
          'Sample / Simulated Mode is active because real mallEmail and mallPhone are missing or placeholders.',
      });
    }

    // Set GMAIL_USER and GMAIL_APP_PASSWORD in Vercel Environment Variables / server Secrets.
    const gmailUser = normalizeSecret(process.env.GMAIL_USER).trim();
    const gmailAppPassword = normalizeSecret(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');

    if (!gmailUser || !gmailAppPassword) {
      return res.status(500).json({
        ok: false,
        error:
          'Missing server credentials: set GMAIL_USER and GMAIL_APP_PASSWORD in environment variables.',
      });
    }

    const isBookingConfirmation = body.emailType === 'booking_confirmation';
    const eventAddress =
      typeof body.eventAddress === 'string' && body.eventAddress.trim()
        ? sanitizeHeader(body.eventAddress, 320)
        : mallAddress;
    const customerPhone =
      typeof body.customerPhone === 'string' && body.customerPhone.trim()
        ? sanitizeHeader(body.customerPhone, 30)
        : '';

    const subject = sanitizeHeader(
      isBookingConfirmation
        ? `Your catering booking is confirmed at ${mallName}`
        : `Your product is ready for pickup at ${mallName}`,
      180
    );
    const itemTextLines = items.map(
      (item) =>
        `- ${item.name} (${isBookingConfirmation ? 'Package' : 'Size'}: ${item.variant}) x${item.quantity} = Rs. ${item.price * item.quantity}`
    );
    const plainText = isBookingConfirmation
      ? [
          `Hello ${customerName},`,
          '',
          `Your catering booking (#${orderId}) has been received at ${mallName}!`,
          pickupCode ? `Booking Code: ${pickupCode}` : '',
          `Event Address: ${eventAddress}`,
          customerPhone ? `Phone Number: ${customerPhone}` : '',
          `Email: ${customerEmail}`,
          '',
          'Selected Catering Packages & Live Counters:',
          ...itemTextLines,
          '',
          `Total Amount: Rs. ${subtotal}`,
          '',
          `You'll receive a confirmation call from the catering team shortly.`,
          `For help, contact: ${mallPhone}`,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Hello ${customerName},`,
          '',
          `Your order (#${orderId}) is packed and ready for pickup at ${mallName}.`,
          pickupCode ? `Express Pickup PIN: ${pickupCode}` : '',
          `Pickup Window: ${pickupSlot}`,
          '',
          'Order Summary:',
          ...itemTextLines,
          '',
          `Total Payable at Counter: Rs. ${subtotal}`,
          '',
          `Pickup Address: ${mallAddress}`,
          `For directions or help, contact: ${mallPhone}`,
          '',
          `Thank you for shopping at ${mallName}!`,
        ]
          .filter(Boolean)
          .join('\n');

    const itemHtmlRows = items
      .map(
        (item) => `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;">
            <strong>${escapeHtml(item.name)}</strong><br/>
            <span style="color:#475569;font-size:12px;">${isBookingConfirmation ? 'Package' : 'Size'}: ${escapeHtml(item.variant)} &middot; Qty: ${item.quantity}</span>
          </td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:14px;text-align:right;font-family:monospace;">
            Rs. ${item.price * item.quantity}
          </td>
        </tr>`
      )
      .join('');

    const htmlBody = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;">
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <div style="background:#1E3A8A;color:#ffffff;padding:20px 24px;">
            <p style="margin:0;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#FCD34D;font-weight:700;">
              ${escapeHtml(mallName)}
            </p>
            <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">
              ${
                isBookingConfirmation
                  ? 'Your Catering Has Been Booked!'
                  : 'Your order is packed &amp; ready for pickup!'
              }
            </h1>
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 12px;color:#0f172a;font-size:15px;">
              Hello <strong>${escapeHtml(customerName)}</strong>,
            </p>
            <p style="margin:0 0 18px;color:#334155;font-size:14px;line-height:1.6;">
              ${
                isBookingConfirmation
                  ? `Your catering booking (<strong>#${escapeHtml(orderId)}</strong>) has been received. You'll receive a confirmation call from the catering team shortly.`
                  : `Your order (<strong>#${escapeHtml(orderId)}</strong>) is packed and ready for collection at our Express Counter.`
              }
            </p>
            ${
              pickupCode
                ? `<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px 16px;margin-bottom:18px;">
                    <p style="margin:0;font-size:11px;color:#1E3A8A;text-transform:uppercase;font-weight:700;letter-spacing:0.05em;">${isBookingConfirmation ? 'Booking Code' : 'Pickup PIN'}</p>
                    <p style="margin:4px 0 0;font-size:24px;font-weight:800;font-family:monospace;color:#0f172a;letter-spacing:0.16em;">${escapeHtml(pickupCode)}</p>
                  </div>`
                : ''
            }
            <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
              ${itemHtmlRows}
              <tr>
                <td style="padding:10px;font-size:14px;font-weight:700;color:#0f172a;">${isBookingConfirmation ? 'Total Amount' : 'Total Payable at Counter'}</td>
                <td style="padding:10px;font-size:15px;font-weight:700;color:#1E3A8A;text-align:right;font-family:monospace;">Rs. ${subtotal}</td>
              </tr>
            </table>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;font-size:13px;color:#334155;line-height:1.6;">
              ${
                isBookingConfirmation
                  ? `<p style="margin:0 0 6px;"><strong>Event Address:</strong> ${escapeHtml(eventAddress)}</p>
                     ${customerPhone ? `<p style="margin:0 0 6px;"><strong>Phone Number:</strong> ${escapeHtml(customerPhone)}</p>` : ''}
                     <p style="margin:0;"><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>`
                  : `<p style="margin:0 0 6px;"><strong>Pickup Window:</strong> ${escapeHtml(pickupSlot)}</p>
                     <p style="margin:0 0 6px;"><strong>Address:</strong> ${escapeHtml(mallAddress)}</p>
                     <p style="margin:0;"><strong>Directions / Help:</strong> ${escapeHtml(mallPhone)}</p>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    const info = await transporter.sendMail({
      from: `"${mallName.replace(/"/g, '')}" <${gmailUser}>`,
      replyTo: mallEmail,
      to: customerEmail,
      subject,
      text: plainText,
      html: htmlBody,
    });

    return res.status(200).json({
      ok: true,
      messageId: info.messageId,
      sentTo: customerEmail,
      subject,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err || 'Failed to send email.');
    return res.status(500).json({ ok: false, error: message });
  }
}
