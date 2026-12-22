import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(name: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === `--${name}` && args[i + 1] && !args[i + 1].startsWith('--')) {
      return args[i + 1];
    }
    if (arg.startsWith(`--${name}=`)) {
      return arg.slice(name.length + 3);
    }
  }
  return undefined;
}

const rawPort = readCliArg('port') ?? process.env.PORT ?? '3000';
const parsedPort = Number(rawPort);
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
const HOST = readCliArg('host') ?? process.env.HOST ?? '0.0.0.0';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

function isPlaceholder(value: unknown): boolean {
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

function sanitizeHeader(value: string, maxLen = 160): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface OrderEmailItem {
  name: string;
  variant: string;
  quantity: number;
  price: number;
}

interface SendOrderReadyBody {
  orderId?: unknown;
  pickupCode?: unknown;
  customerName?: unknown;
  customerEmail?: unknown;
  branch?: unknown;
  pickupSlot?: unknown;
  items?: unknown;
  subtotal?: unknown;
  mallName?: unknown;
  mallPhone?: unknown;
  mallEmail?: unknown;
  mallAddress?: unknown;
  statusTrigger?: unknown;
}

function normalizeItems(raw: unknown): OrderEmailItem[] {
  if (!Array.isArray(raw)) return [];
  const list: OrderEmailItem[] = [];
  for (const entry of raw.slice(0, 50)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 140) : '';
    const variant =
      typeof item.variant === 'string' && item.variant.trim()
        ? item.variant.trim().slice(0, 40)
        : 'Standard';
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    const price = Math.max(0, Math.min(1000000, Math.round(Number(item.price) || 0)));
    if (!name) continue;
    list.push({ name, variant, quantity, price });
  }
  return list;
}

function isLiveMallConfigComplete(params: {
  mallName: string;
  mallPhone: string;
  mallEmail: string;
  mallAddress: string;
}): boolean {
  const phoneDigits = params.mallPhone.replace(/\D/g, '');
  return (
    !isPlaceholder(params.mallName) &&
    params.mallName.length >= 2 &&
    !isPlaceholder(params.mallPhone) &&
    phoneDigits.length >= 10 &&
    phoneDigits.length <= 15 &&
    !isPlaceholder(params.mallEmail) &&
    EMAIL_REGEX.test(params.mallEmail) &&
    !isPlaceholder(params.mallAddress) &&
    params.mallAddress.length >= 8
  );
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    // Only expose boolean readiness, never credential values.
    const smtpConfigured = Boolean(
      process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()
    );
    res.json({ ok: true, smtpConfigured });
  });

  /**
   * POST /api/send-order-ready-email
   *
   * ── WHERE TO PLUG IN GMAIL SMTP CREDENTIALS ─────────────────────────────────
   * Once real mall details are entered in Manager Portal -> Mall Live Contact Settings:
   * Set the following server-side environment variables (e.g. in Settings -> Secrets or .env):
   *   GMAIL_USER         = your-real-mall-gmail@gmail.com
   *   GMAIL_APP_PASSWORD = 16-character Google App Password (NOT your regular Gmail password)
   *
   * Note: Enable 2-Step Verification on the Gmail account, then generate an App Password at
   * https://myaccount.google.com/apppasswords
   * ────────────────────────────────────────────────────────────────────────────
   */
  app.post('/api/send-order-ready-email', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as SendOrderReadyBody;
      const rawOrderId = typeof body.orderId === 'string' ? body.orderId.trim().replace(/^#/, '') : '';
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
        typeof body.customerEmail === 'string' ? body.customerEmail.trim().toLowerCase() : '';
      const pickupSlot =
        typeof body.pickupSlot === 'string' && body.pickupSlot.trim()
          ? sanitizeHeader(body.pickupSlot, 60)
          : 'Within 2 Hours';
      const subtotal = Math.max(0, Math.min(5000000, Math.round(Number(body.subtotal) || 0)));
      const items = normalizeItems(body.items);

      const mallName =
        typeof body.mallName === 'string' ? sanitizeHeader(body.mallName, 80) : '';
      const mallPhone =
        typeof body.mallPhone === 'string' ? sanitizeHeader(body.mallPhone, 40) : '';
      const mallEmail =
        typeof body.mallEmail === 'string' ? body.mallEmail.trim().toLowerCase().slice(0, 160) : '';
      const mallAddress =
        typeof body.mallAddress === 'string' ? sanitizeHeader(body.mallAddress, 320) : '';

      if (!orderId || !customerEmail || !EMAIL_REGEX.test(customerEmail) || customerEmail.length > 160) {
        res.status(400).json({
          ok: false,
          error: 'Valid orderId and customerEmail are required.',
        });
        return;
      }

      if (items.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Order must contain at least one item.',
        });
        return;
      }

      if (!isLiveMallConfigComplete({ mallName, mallPhone, mallEmail, mallAddress })) {
        res.status(200).json({
          ok: false,
          simulated: true,
          reason:
            'Sample / Simulated Mode is active because real mall contact details are incomplete or still placeholders.',
        });
        return;
      }

      const gmailUser = (process.env.GMAIL_USER || '').trim();
      const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

      if (!gmailUser || !gmailAppPassword) {
        res.status(200).json({
          ok: false,
          simulated: false,
          missingCredentials: true,
          reason:
            'Gmail SMTP credentials (GMAIL_USER and GMAIL_APP_PASSWORD) are not configured on the server yet.',
        });
        return;
      }

      const subject = sanitizeHeader(`Your product is ready for pickup at ${mallName}`, 180);

      const itemTextLines = items.map(
        (item) =>
          `- ${item.name} (Size: ${item.variant}) x${item.quantity} = Rs. ${item.price * item.quantity}`
      );
      const plainText = [
        `Hello ${customerName},`,
        ``,
        `Your order (#${orderId}) is packed and ready for pickup at ${mallName}.`,
        pickupCode ? `Express Pickup PIN: ${pickupCode}` : '',
        `Pickup Window: ${pickupSlot}`,
        ``,
        `Order Summary:`,
        ...itemTextLines,
        ``,
        `Total Payable at Counter: Rs. ${subtotal}`,
        ``,
        `Pickup Address: ${mallAddress}`,
        `For directions or help, contact: ${mallPhone}`,
        ``,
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
              <span style="color:#475569;font-size:12px;">Size: ${escapeHtml(item.variant)} &middot; Qty: ${item.quantity}</span>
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
                Your order is packed &amp; ready for pickup!
              </h1>
            </div>
            <div style="padding:24px;">
              <p style="margin:0 0 12px;color:#0f172a;font-size:15px;">
                Hello <strong>${escapeHtml(customerName)}</strong>,
              </p>
              <p style="margin:0 0 18px;color:#334155;font-size:14px;line-height:1.6;">
                Your order (<strong>#${escapeHtml(orderId)}</strong>) is packed and ready for collection at our Express Counter.
              </p>
              ${
                pickupCode
                  ? `<div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px 16px;margin-bottom:18px;">
                      <p style="margin:0;font-size:11px;color:#1E3A8A;text-transform:uppercase;font-weight:700;letter-spacing:0.05em;">Pickup PIN</p>
                      <p style="margin:4px 0 0;font-size:24px;font-weight:800;font-family:monospace;color:#0f172a;letter-spacing:0.16em;">${escapeHtml(pickupCode)}</p>
                    </div>`
                  : ''
              }
              <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
                ${itemHtmlRows}
                <tr>
                  <td style="padding:10px;font-size:14px;font-weight:700;color:#0f172a;">Total Payable at Counter</td>
                  <td style="padding:10px;font-size:15px;font-weight:700;color:#1E3A8A;text-align:right;font-family:monospace;">Rs. ${subtotal}</td>
                </tr>
              </table>
              <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;font-size:13px;color:#334155;line-height:1.6;">
                <p style="margin:0 0 6px;"><strong>Pickup Window:</strong> ${escapeHtml(pickupSlot)}</p>
                <p style="margin:0 0 6px;"><strong>Address:</strong> ${escapeHtml(mallAddress)}</p>
                <p style="margin:0;"><strong>Directions / Help:</strong> ${escapeHtml(mallPhone)}</p>
              </div>
            </div>
          </div>
        </div>
      `;

      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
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

      res.status(200).json({
        ok: true,
        messageId: info.messageId,
        sentTo: customerEmail,
        subject,
      });
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
          ? err.code
          : 'SMTP_ERROR';
      console.error('Failed to send order-ready email:', code, err instanceof Error ? err.message : err);
      res.status(502).json({
        ok: false,
        error:
          code === 'EAUTH'
            ? 'Gmail rejected the login. Check GMAIL_USER and your 16-character Google App Password.'
            : 'Unable to send email through Gmail SMTP. Please verify credentials and try again.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    viteServer = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : undefined,
        ws: disableHmr ? false : undefined,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const httpServer = app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });

  httpServer.on('error', (err) => {
    console.error('Server failed to start:', err instanceof Error ? err.message : err);
    process.exit(1);
  });

  const shutdown = () => {
    httpServer.close(() => {
      if (viteServer) {
        void viteServer.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

void createApp();
