import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEAL_LIMITS,
  computeDiscountPct,
  computeOriginalMrpFromDiscount,
  dealToReservableProduct,
  getActiveLiveDeals,
  getCountdownParts,
  isDealLive,
  sanitizeLiveDealPayload,
} from './dealsSync';
import { SEEDED_PRODUCTS } from './catalog';
import { LiveDeal } from './types';

function makeDeal(overrides: Partial<LiveDeal> = {}): LiveDeal {
  return {
    id: 'deal-101',
    title: 'Cadbury Celebration Box',
    offerPrice: 175,
    originalMrp: 220,
    discountPct: 20,
    linkedProductId: 'prod-1',
    linkedSectionSlug: 'chocolate',
    badgeText: '20% OFF',
    image: '/src/assets/images/cat_chocolate_1795655840303.jpg',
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
  const ends = now + ((1 * 86400 + 2 * 3600 + 3 * 60 + 4) * 1000);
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

test('sanitizeLiveDealPayload enforces blueprint limits and fallback values', () => {
  const sanitized = sanitizeLiveDealPayload(
    makeDeal({
      id: 'deal/bad id!',
      title: 'T'.repeat(200),
      offerPrice: 250,
      originalMrp: 100, // lower than offer -> clamps to offerPrice
      badgeText: 'B'.repeat(80),
      promoVideoUrl: 'javascript:alert(1)',
    }),
    '2014'
  );

  assert.match(sanitized.id, /^[a-zA-Z0-9_\-]+$/);
  assert.equal(sanitized.title.length, DEAL_LIMITS.titleMaxLength);
  assert.equal(sanitized.originalMrp, 250);
  assert.equal(sanitized.badgeText.length, DEAL_LIMITS.badgeTextMaxLength);
  assert.equal(sanitized.promoVideoUrl, '');
  assert.equal(sanitized.managerPin, '2014');
});

test('dealToReservableProduct maps deal pricing and fallback product fields for bag reservation', () => {
  const deal = makeDeal({ title: 'Flash Truffle Offer', offerPrice: 175, originalMrp: 220 });
  const mapped = dealToReservableProduct(deal, SEEDED_PRODUCTS);
  assert.equal(mapped.price, 175);
  assert.equal(mapped.mrp, 220);
  assert.equal(mapped.name, 'Flash Truffle Offer');
  assert.equal(mapped.inStock, true);
});
