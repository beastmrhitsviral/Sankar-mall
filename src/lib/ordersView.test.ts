import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { flattenOrdersToProductRows, resolveOrderProductPath } from './ordersView.ts';
import { SEEDED_PRODUCTS } from './catalog.ts';
import { BookingRecord } from './types.ts';

describe('ordersView helpers', () => {
  const sampleBookings: BookingRecord[] = [
    {
      id: 'ord-1',
      pickupCode: '4829',
      kind: 'standard',
      customerName: 'Aarav Sharma',
      branch: 'Hirapur - Hari Mandir Road',
      pickupSlot: 'Within 2 Hours',
      paymentMode: 'Pay at Express Counter (Cash / UPI / Card)',
      items: [
        {
          productId: SEEDED_PRODUCTS[0].id,
          slug: SEEDED_PRODUCTS[0].slug,
          name: SEEDED_PRODUCTS[0].name,
          brand: SEEDED_PRODUCTS[0].brand,
          variant: 'M',
          price: 1299,
          mrp: 1799,
          image: SEEDED_PRODUCTS[0].image,
          quantity: 1,
        },
        {
          productId: SEEDED_PRODUCTS[1].id,
          slug: '',
          name: SEEDED_PRODUCTS[1].name,
          brand: SEEDED_PRODUCTS[1].brand,
          variant: 'L',
          price: 1499,
          mrp: 1999,
          image: SEEDED_PRODUCTS[1].image,
          quantity: 2,
        },
      ],
      subtotal: 4297,
      totalMrp: 5797,
      savings: 1500,
      status: 'Packing',
      createdAt: '2026-12-20T12:00:00.000Z',
    },
  ];

  it('flattens bookings into one row per ordered product with unique keys and tracking links', () => {
    const rows = flattenOrdersToProductRows(sampleBookings, SEEDED_PRODUCTS);
    assert.equal(rows.length, 2);
    assert.notEqual(rows[0].key, rows[1].key);
    assert.equal(rows[0].productPath, `/product/${SEEDED_PRODUCTS[0].slug}`);
    assert.equal(rows[0].trackPath, '/track-order?id=4829');
    assert.equal(rows[1].productPath, `/product/${SEEDED_PRODUCTS[1].slug}`);
    assert.equal(rows[1].trackPath, '/track-order?id=4829');
    assert.equal(rows[0].image, SEEDED_PRODUCTS[0].image);
  });

  it('falls back to catalog image when stored order item image is empty', () => {
    const withEmptyImg: BookingRecord[] = [
      {
        ...sampleBookings[0],
        items: [{ ...sampleBookings[0].items[0], image: '' }],
      },
    ];
    const rows = flattenOrdersToProductRows(withEmptyImg, SEEDED_PRODUCTS);
    assert.equal(rows[0].image, SEEDED_PRODUCTS[0].image);
  });

  it('resolves product path by name fallback and returns null when unknown', () => {
    const byName = resolveOrderProductPath(
      {
        productId: 'unknown-id',
        slug: '',
        name: SEEDED_PRODUCTS[0].name,
        brand: 'Test',
        variant: 'M',
        price: 100,
        mrp: 150,
        image: '',
        quantity: 1,
      },
      SEEDED_PRODUCTS
    );
    assert.equal(byName, `/product/${SEEDED_PRODUCTS[0].slug}`);

    const missing = resolveOrderProductPath(
      {
        productId: 'missing-id',
        slug: '',
        name: 'Nonexistent Outfit',
        brand: 'Test',
        variant: 'M',
        price: 100,
        mrp: 150,
        image: '',
        quantity: 1,
      },
      SEEDED_PRODUCTS
    );
    assert.equal(missing, null);
  });

  it('returns an empty list when there are no bookings', () => {
    assert.deepEqual(flattenOrdersToProductRows([], SEEDED_PRODUCTS), []);
  });
});
