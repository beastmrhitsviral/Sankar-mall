import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEAL_LIMITS,
  computeDiscountPct,
  computeOriginalMrpFromDiscount,
  dealToReservableProduct,
  findProductByRouteSlug,
  getActiveLiveDeals,
  getCountdownParts,
  isDealLive,
  resolveDealProductPath,
  sanitizeLiveDealPayload,
} from './dealsSync';
import { SEEDED_PRODUCTS } from './catalog';
import { LiveDeal } from './types';

function makeDeal(overrides: Partial<LiveDeal> = {}): LiveDeal {
  return {
    id: 'deal-101',
    title: 'Royal Oxford Slim Shirt Flash Offer',
    offerPrice: 999,
    originalMrp: 1899,
    discountPct: 47,
    linkedProductId: 'prod-1',
    dealSize: 'L',
    linkedSectionSlug: 'mens-casual-formal',
    badgeText: '47% OFF',
    image:
      'https://images.unsplash.com/photo-1580657018950-c7f7d6a6d990?auto=format&fit=crop&w=800&q=80',
    promoVideoUrl: '',
    endsAt: 2_000_000,
    active: true,
    deleted: false,
    ...overrides,
  };
}

test('isDealLive and getActiveLiveDeals hide inactive, deleted, and expired deals and sort soonest first', () => {
  const now = 1_000_000;
  const activeSoon = makeDeal({ id: 'deal-a', endsAt: now + 50_000 });
  const activeLater = makeDeal({ id: 'deal-b', endsAt: now + 200_000 });
  const expired = makeDeal({ id: 'deal-c', endsAt: now - 100 });
  const paused = makeDeal({ id: 'deal-d', active: false, endsAt: now + 90_000 });
  const deleted = makeDeal({ id: 'deal-e', deleted: true, endsAt: now + 90_000 });

  assert.equal(isDealLive(activeSoon, now), true);
  assert.equal(isDealLive(expired, now), false);
  assert.equal(isDealLive(paused, now), false);
  assert.equal(isDealLive(deleted, now), false);

  const list = getActiveLiveDeals([activeLater, expired, paused, activeSoon, deleted], now);
  assert.deepEqual(
    list.map((d) => d.id),
    ['deal-a', 'deal-b']
  );
});

test('getCountdownParts formats days, hours, minutes, seconds and expiration accurately', () => {
  const now = 1_000_000;
  const ends = now + (1 * 86400 + 2 * 3600 + 3 * 60 + 4) * 1000;
  const parts = getCountdownParts(ends, now);
  assert.equal(parts.expired, false);
  assert.equal(parts.hasDays, true);
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 2);
  assert.equal(parts.minutes, 3);
  assert.equal(parts.seconds, 4);

  const done = getCountdownParts(now - 1, now);
  assert.equal(done.expired, true);
  assert.equal(done.seconds, 0);
});

test('discount & MRP math helpers compute consistent pricing', () => {
  assert.equal(computeDiscountPct(175, 220), 20);
  assert.equal(computeDiscountPct(300, 200), 0);
  assert.equal(computeOriginalMrpFromDiscount(160, 20), 200);
});

test('sanitizeLiveDealPayload enforces blueprint limits, dealSize, and fallback values', () => {
  const sanitized = sanitizeLiveDealPayload(
    makeDeal({
      id: 'deal/bad id!',
      title: 'T'.repeat(200),
      offerPrice: 1299,
      originalMrp: 900, // lower than offer -> clamps to offerPrice
      badgeText: 'B'.repeat(80),
      dealSize: 'XL',
      promoVideoUrl: 'javascript:alert(1)',
    }),
    '19800'
  );

  assert.match(sanitized.id, /^[a-zA-Z0-9_\-]+$/);
  assert.equal(sanitized.title.length, DEAL_LIMITS.titleMaxLength);
  assert.equal(sanitized.originalMrp, 1299);
  assert.equal(sanitized.dealSize, 'XL');
  assert.equal(sanitized.badgeText.length, DEAL_LIMITS.badgeTextMaxLength);
  assert.equal(sanitized.promoVideoUrl, '');
  assert.equal(sanitized.managerPin, '19800');
});

test('dealToReservableProduct maps deal pricing, dealSize, and fallback clothing product fields for bag reservation', () => {
  const deal = makeDeal({
    title: 'Flash Silk Kurta Offer',
    offerPrice: 1499,
    originalMrp: 2499,
    dealSize: 'XL',
  });
  const mapped = dealToReservableProduct(deal, SEEDED_PRODUCTS);
  assert.equal(mapped.price, 1499);
  assert.equal(mapped.mrp, 2499);
  assert.equal(mapped.name, 'Flash Silk Kurta Offer');
  assert.equal(mapped.variants[0], 'XL');
  assert.equal(mapped.sizes?.[0].size, 'XL');
  assert.equal(mapped.inStock, true);
});

test('resolveDealProductPath and findProductByRouteSlug resolve linked and standalone deal product pages', () => {
  const now = 1_000_000;
  const linkedDeal = makeDeal({
    id: 'deal-linked',
    linkedProductId: 'prod-1',
    endsAt: now + 60_000,
  });
  const standaloneDeal = makeDeal({
    id: 'deal-custom-99',
    linkedProductId: '',
    title: 'Festive Nehru Jacket Deal',
    offerPrice: 1199,
    originalMrp: 1999,
    endsAt: now + 60_000,
  });

  assert.equal(
    resolveDealProductPath(linkedDeal, SEEDED_PRODUCTS),
    '/product/indigo-chambray-button-down-shirt?deal=deal-linked'
  );
  assert.equal(
    resolveDealProductPath(standaloneDeal, SEEDED_PRODUCTS),
    '/product/deal-deal-custom-99'
  );

  const resolvedCatalog = findProductByRouteSlug(
    'indigo-chambray-button-down-shirt',
    SEEDED_PRODUCTS,
    [linkedDeal, standaloneDeal],
    now
  );
  assert.equal(resolvedCatalog.product?.id, 'prod-1');
  assert.equal(resolvedCatalog.matchedDeal?.id, 'deal-linked');

  const resolvedStandalone = findProductByRouteSlug(
    'deal-deal-custom-99',
    SEEDED_PRODUCTS,
    [linkedDeal, standaloneDeal],
    now
  );
  assert.equal(resolvedStandalone.product?.name, 'Festive Nehru Jacket Deal');
  assert.equal(resolvedStandalone.product?.price, 1199);
  assert.equal(resolvedStandalone.matchedDeal?.id, 'deal-custom-99');

  const missing = findProductByRouteSlug('does-not-exist', SEEDED_PRODUCTS, [linkedDeal], now);
  assert.equal(missing.product, undefined);
});
