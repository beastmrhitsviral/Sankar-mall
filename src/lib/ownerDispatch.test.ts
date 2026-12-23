import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATERING_OWNER_PHONE,
  ENABLE_OWNER_PHONE_DISPATCH,
  buildOwnerDispatchPayload,
  dispatchBookingToOwnerPhone,
  loadLocalBookingContactDetails,
  saveLocalBookingContactDetails,
} from './ownerDispatch';
import type { StandardBooking } from './types';

const SAMPLE_BOOKING: StandardBooking = {
  id: '#SM-4821',
  pickupCode: '4821',
  kind: 'standard',
  customerName: 'Aarav Sharma',
  customerEmail: 'aarav@example.com',
  phone: '9876543210',
  branch: 'Hirapur - Hari Mandir Road',
  pickupSlot: 'Today Evening 5-8 PM',
  paymentMode: 'Pay at Express Counter (Cash / UPI / Card)',
  items: [
    {
      productId: 'pkg-1',
      slug: 'royal-wedding-buffet',
      name: 'Royal Wedding Buffet (100 Plates)',
      brand: 'Royal Feast',
      variant: '100 Plates',
      price: 65000,
      mrp: 72000,
      image: 'https://images.unsplash.com/photo-1',
      quantity: 1,
    },
    {
      productId: 'pkg-2',
      slug: 'live-chaat-counter',
      name: 'Live Chaat & Golgappa Counter (150 Guests)',
      brand: 'Live Counter',
      variant: '150 Guests',
      price: 14500,
      mrp: 16500,
      image: 'https://images.unsplash.com/photo-2',
      quantity: 2,
    },
  ],
  subtotal: 94000,
  totalMrp: 105000,
  savings: 11000,
  status: 'Pending',
  createdAt: '2026-12-23T00:00:00.000Z',
};

test('phone dispatch feature flag defaults to standby with blank owner number', () => {
  assert.equal(CATERING_OWNER_PHONE, '');
  assert.equal(ENABLE_OWNER_PHONE_DISPATCH, false);
});

test('buildOwnerDispatchPayload includes all items, prices, total, address, email, and phone', () => {
  const payload = buildOwnerDispatchPayload({
    booking: SAMPLE_BOOKING,
    eventAddress: 'Flat 4B, Lotus Enclave, Hirapur, Dhanbad',
    customerEmail: 'AARAV@GMAIL.COM ',
    customerPhone: '9876543210',
  });

  assert.equal(payload.orderId, 'SM-4821');
  assert.equal(payload.pickupCode, '4821');
  assert.equal(payload.customerEmail, 'aarav@gmail.com');
  assert.equal(payload.customerPhone, '9876543210');
  assert.equal(payload.eventAddress, 'Flat 4B, Lotus Enclave, Hirapur, Dhanbad');
  assert.equal(payload.totalAmount, 94000);
  assert.equal(payload.items.length, 2);
  assert.equal(payload.items[0].price, 65000);
  assert.equal(payload.items[1].lineTotal, 29000);
  assert.match(payload.formattedMessage, /Royal Wedding Buffet/);
  assert.match(payload.formattedMessage, /Live Chaat & Golgappa Counter/);
  assert.match(payload.formattedMessage, /Flat 4B, Lotus Enclave, Hirapur, Dhanbad/);
  assert.match(payload.formattedMessage, /aarav@gmail\.com/);
  assert.match(payload.formattedMessage, /9876543210/);
});

test('dispatchBookingToOwnerPhone runs safely in standby mode when flag is false', () => {
  const payload = buildOwnerDispatchPayload({
    booking: SAMPLE_BOOKING,
    eventAddress: 'Main Road, Rangatand, Dhanbad',
    customerEmail: 'guest@gmail.com',
    customerPhone: '9123456789',
  });

  const standby = dispatchBookingToOwnerPhone(payload);
  assert.equal(standby.dispatched, false);
  assert.equal(standby.mode, 'standby');

  const queued = dispatchBookingToOwnerPhone(payload, {
    enabled: true,
    ownerPhone: '9988776655',
  });
  assert.equal(queued.dispatched, true);
  assert.equal(queued.mode, 'queued');
  assert.equal(queued.targetOwnerPhone, '9988776655');
});

test('local booking contact details persist and reload without altering Firestore keys', () => {
  const map = new Map<string, string>();
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };

  saveLocalBookingContactDetails(
    '#SM-4821',
    {
      eventAddress: '21 Hari Mandir Road, Dhanbad',
      customerEmail: 'TEST@GMAIL.COM',
      customerPhone: '9876543210',
    },
    storage
  );

  const loaded = loadLocalBookingContactDetails('#SM-4821', storage);
  assert.ok(loaded);
  assert.equal(loaded.eventAddress, '21 Hari Mandir Road, Dhanbad');
  assert.equal(loaded.customerEmail, 'test@gmail.com');
  assert.equal(loaded.customerPhone, '9876543210');
});
