import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_LIMITS,
  EMPTY_PENDING_PUBLISH,
  countPendingChanges,
  getDefaultSizeOption,
  getProductSizes,
  mergeCatalogProducts,
  normalizeSectionSlug,
  sanitizeCustomProductPayload,
  sanitizeProductOverridePayload,
  sanitizeSiteSettingsPayload,
} from './catalogSync';
import { SEEDED_PRODUCTS } from './catalog';

test('SEEDED_PRODUCTS contains 8 catering packages with unique food images and package-tier pricing', () => {
  assert.equal(SEEDED_PRODUCTS.length, 8);
  const uniqueImages = new Set(SEEDED_PRODUCTS.map((p) => p.image));
  assert.equal(uniqueImages.size, 8);
  for (const product of SEEDED_PRODUCTS) {
    const sizes = getProductSizes(product);
    assert.ok(sizes.length >= 1);
    const defSize = getDefaultSizeOption(product);
    assert.ok(defSize.price > 0);
  }
});

test('mergeCatalogProducts merges custom clothing items first, deduplicates IDs, and applies size overrides', () => {
  const custom = {
    ...SEEDED_PRODUCTS[0],
    id: 'custom-999',
    slug: 'custom-kurta-999',
    name: 'Emerald Embroidered Kurta',
    inStock: true,
    price: 1599,
    mrp: 2199,
  };

  const merged = mergeCatalogProducts(SEEDED_PRODUCTS, [custom], {
    'prod-1': {
      inStock: true,
      sizes: [
        { size: 'M', price: 1199, mrp: 1699, inStock: true },
        { size: 'L', price: 1399, mrp: 1899, inStock: false },
      ],
    },
    'custom-999': { inStock: false },
  });

  assert.equal(merged.length, SEEDED_PRODUCTS.length + 1);
  assert.equal(merged[0].id, 'custom-999');
  assert.equal(merged[0].inStock, false);

  const prod1 = merged.find((p) => p.id === 'prod-1');
  assert.equal(prod1?.inStock, true);
  assert.equal(prod1?.price, 1199);
  assert.equal(prod1?.sizes?.length, 2);
  assert.equal(prod1?.sizes?.[1].inStock, false);
});

test('normalizeSectionSlug migrates legacy section slugs safely to clothing sections', () => {
  assert.equal(normalizeSectionSlug('chocolate'), 'mens-casual-formal');
  assert.equal(normalizeSectionSlug('women-dress'), 'womens-ethnic-sarees');
  assert.equal(normalizeSectionSlug('womens-western'), 'womens-western');
});

test('sanitizeCustomProductPayload enforces blueprint bounds, valid sectionSlug, and size-wise pricing', () => {
  const sanitized = sanitizeCustomProductPayload(
    {
      id: 'custom/invalid id!@#',
      slug: 'my-slug',
      name: '  ' + 'X'.repeat(200),
      brand: 'Brand',
      sectionSlug: 'womens-ethnic-sarees',
      price: 1499,
      mrp: 900, // Lower than price — must clamp >= price
      unit: 'Pure Cotton',
      variants: ['S', 'M', 'L'],
      sizes: [
        { size: 'S', price: 1499, mrp: 900, inStock: true },
        { size: 'M', price: 1599, mrp: 1999, inStock: true },
      ],
      inStock: true,
      trending: true,
      image:
        'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=82',
      description: 'D'.repeat(800),
      aisleLocation: 'Ground Floor · Ethnic Wing',
      highlights: [],
    },
    '19800'
  );

  assert.match(sanitized.id, BLUEPRINT_LIMITS.idPattern);
  assert.equal(sanitized.name.length, BLUEPRINT_LIMITS.nameMaxLength);
  assert.equal(sanitized.mrp, 1499);
  assert.equal(sanitized.sizes.length, 2);
  assert.equal(sanitized.sizes[0].mrp, 1499);
  assert.equal(sanitized.description.length, BLUEPRINT_LIMITS.descriptionMaxLength);
  assert.equal(sanitized.highlights.length, 1);
  assert.equal(sanitized.deleted, false);
  assert.match(sanitized.managerPin, BLUEPRINT_LIMITS.managerPinPattern);
});

test('sanitizeProductOverridePayload and sanitizeSiteSettingsPayload enforce defaults and bounds', () => {
  const ov = sanitizeProductOverridePayload(
    'prod-1',
    {
      price: 1199,
      mrp: 950,
      sizes: [{ size: 'M', price: 1199, mrp: 1599, inStock: true }],
    },
    false,
    '19800'
  );
  assert.equal(ov.productId, 'prod-1');
  assert.equal(ov.inStock, false);
  assert.equal(ov.price, 1199);
  assert.equal(ov.mrp, 1199);
  assert.equal(ov.sizes?.length, 1);
  assert.equal(ov.managerPin, '19800');

  const settings = sanitizeSiteSettingsPayload(
    {
      mallName: 'Shankar Mall',
      tagline: 'Fashion Express Pickup',
      storeFloors: ['Ground Floor · Ethnic', '1st Floor · Menswear'],
      heroHeadline: '   ',
      announcementBanner: 'Live Banner',
      openingHours: '9 AM - 9 PM',
    },
    '19800'
  );
  assert.ok(settings.heroHeadline.length > 0);
  assert.equal(settings.mallName, 'Shankar Mall');
  assert.equal(settings.storeFloors.length, 2);
  assert.equal(settings.announcementBanner, 'Live Banner');
  assert.equal(settings.managerPin, '19800');

  assert.equal(countPendingChanges(EMPTY_PENDING_PUBLISH), 0);
  assert.equal(
    countPendingChanges({
      customProductIds: ['c1'],
      deletedCustomProductIds: [],
      overrideProductIds: ['p1', 'p2'],
      siteSettingsDirty: true,
    }),
    4
  );
});
