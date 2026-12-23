import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_SETTINGS,
  MANAGER_PIN,
  StorageLike,
  addBagItem,
  addCustomProduct,
  applyOneTimeOrdersAndCartReset,
  buildCustomerNotifyWhatsAppUrl,
  buildStoreWhatsAppUrl,
  calculateBagSummary,
  createStandardBooking,
  filterDeviceBookings,
  findBookingsByQuery,
  generatePickupCode,
  getOrderStatusLabel,
  getStorage,
  loadBag,
  loadBookings,
  loadDeviceOrderIds,
  loadProducts,
  loadSiteSettings,
  markBagItemsOrderPlaced,
  registerDeviceOrderId,
  removeBagItem,
  removeBooking,
  resetMemoryStorageForTests,
  resetSiteSettings,
  sanitizeBagItems,
  saveBag,
  saveBookings,
  saveSiteSettings,
  toggleProductStock,
  updateBagItemQuantity,
  updateBookingNotificationState,
  updateBookingStatus,
  updateProductDetails,
  updateProductPrice,
  validateBookingCustomerInput,
  validateIndianPhone,
} from './bookingStore';
import {
  DEFAULT_MALL_LIVE_CONFIG,
  buildOrderReadyEmailPayload,
  computeIsLiveEmailEnabled,
  isPlaceholderValue,
  resolveMallLiveConfig,
  validateCustomerEmail,
} from './mallConfig';
import { searchProducts } from './catalog';
import { generateQrMatrix } from './qr';

test('fresh load has zero fake bookings and scrubs legacy fake demo records', () => {
  resetMemoryStorageForTests();
  assert.deepEqual(loadBookings(), []);

  saveBookings([
    {
      id: '#SM-4829',
      pickupCode: '4829',
      kind: 'standard',
      customerName: 'Rajesh Kumar Verma',
      branch: 'Hirapur - Hari Mandir Road',
      pickupSlot: 'Within 2 Hours',
      paymentMode: 'Pay at Express Counter (Cash / UPI / Card)',
      items: [],
      subtotal: 0,
      totalMrp: 0,
      savings: 0,
      status: 'Pending',
      createdAt: '2026-12-19T10:00:00.000Z',
    },
    {
      id: '#SM-7741',
      pickupCode: '7741',
      kind: 'standard',
      customerName: 'Real Customer',
      branch: 'Hirapur - Hari Mandir Road',
      pickupSlot: 'Within 2 Hours',
      paymentMode: 'Pay at Express Counter (Cash / UPI / Card)',
      items: [],
      subtotal: 1299,
      totalMrp: 1699,
      savings: 400,
      status: 'Pending',
      createdAt: '2026-12-20T10:00:00.000Z',
    },
  ]);

  const cleaned = loadBookings();
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, '#SM-7741');
  assert.equal(cleaned[0].customerName, 'Real Customer');
});

test('phone validation enforces 10-digit numbers when provided', () => {
  assert.equal(validateIndianPhone('9835123456'), true);
  assert.equal(validateIndianPhone('+91 9835123456'), true);
  assert.equal(validateIndianPhone('12345'), false);
  assert.equal(validateIndianPhone(''), false);
});

test('generatePickupCode returns unique 4-digit codes', () => {
  const code = generatePickupCode(['4829', '#SM-3914', '5108']);
  assert.match(code, /^\d{4}$/);
  assert.notEqual(code, '4829');
  assert.notEqual(code, '3914');
  assert.notEqual(code, '5108');
});

test('zero-login fashion booking generates 4-digit pickupCode even without phone and supports status transitions', () => {
  resetMemoryStorageForTests();
  const booking = createStandardBooking({
    customerName: 'Priya Sinha',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [
      {
        productId: 'prod-1',
        slug: 'royal-oxford-slim-cotton-shirt',
        name: 'Royal Oxford Slim Cotton Shirt',
        brand: 'Elements Menswear',
        variant: 'L',
        price: 1349,
        mrp: 1899,
        image:
          'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=82',
        quantity: 2,
      },
    ],
  });

  assert.match(booking.pickupCode, /^\d{4}$/);
  assert.equal(booking.id, `#SM-${booking.pickupCode}`);
  assert.equal(booking.phone, undefined);
  assert.equal(booking.subtotal, 2698);
  assert.equal(booking.savings, 1100);

  const by4DigitCode = findBookingsByQuery(booking.pickupCode);
  assert.equal(by4DigitCode.length, 1);
  assert.equal(by4DigitCode[0].customerName, 'Priya Sinha');

  const byFormattedId = findBookingsByQuery(booking.id);
  assert.equal(byFormattedId.length, 1);

  const afterPacking = updateBookingStatus(booking.id, 'Packing');
  assert.equal(afterPacking.find((b) => b.id === booking.id)?.status, 'Packing');

  const afterReady = updateBookingStatus(booking.id, 'Ready');
  const readyRecord = afterReady.find((b) => b.id === booking.id);
  assert.equal(readyRecord?.status, 'Ready');

  if (readyRecord) {
    const notifyUrl = buildCustomerNotifyWhatsAppUrl(readyRecord);
    assert.ok(notifyUrl.includes(booking.pickupCode));
    assert.ok(decodeURIComponent(notifyUrl).includes('PACKED & READY'));
  }

  const afterCompleted = updateBookingStatus(booking.id, 'Completed');
  assert.equal(afterCompleted.find((b) => b.id === booking.id)?.status, 'Completed');

  const waUrl = buildStoreWhatsAppUrl(booking);
  assert.ok(waUrl.startsWith('https://wa.me/918102800129?text='));
  assert.ok(decodeURIComponent(waUrl).includes(booking.pickupCode));
});

test('calculateBagSummary and addCustomProduct with size-wise pricing work cleanly', () => {
  resetMemoryStorageForTests();
  const summary = calculateBagSummary([
    {
      productId: 'p1',
      slug: 'p1',
      name: 'Cotton Linen Shirt',
      brand: 'Shankar Studio',
      variant: 'XL',
      price: 1299,
      mrp: 1799,
      image: '',
      quantity: 2,
    },
  ]);
  assert.equal(summary.itemCount, 2);
  assert.equal(summary.subtotal, 2598);
  assert.equal(summary.savings, 1000);

  const initialCount = loadProducts().length;
  assert.equal(initialCount, 8);

  const created = addCustomProduct({
    name: 'Royal Sangeet Live Chaat Package',
    brand: 'Royal Feast Catering',
    sectionSlug: 'festive-winter',
    price: 3999,
    mrp: 5499,
    unit: '50 Guests',
    variants: ['M', 'L', 'XL'],
    sizes: [
      { size: 'M', price: 3799, mrp: 5299, inStock: true },
      { size: 'L', price: 3999, mrp: 5499, inStock: true },
      { size: 'XL', price: 4199, mrp: 5699, inStock: false },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=82',
    description: 'Royal catering dessert and live counter setup for wedding evenings.',
    aisleLocation: '3rd Floor · Festive Collections',
    highlights: ['Structured shoulder'],
  });

  const nextProducts = loadProducts();
  assert.equal(nextProducts.length, 9);
  assert.equal(nextProducts[0].id, created.id);
  assert.equal(nextProducts[0].sizes?.length, 3);
  assert.equal(nextProducts[0].sizes?.[2].inStock, false);
});

test('manager stock toggle, size-wise detail edits, and site settings with storeFloors persist cleanly', () => {
  resetMemoryStorageForTests();

  const outStockList = toggleProductStock('prod-1', false);
  const p1Out = outStockList.find((p) => p.id === 'prod-1');
  assert.equal(p1Out?.inStock, false);

  const priceUpdatedList = updateProductPrice('prod-1', 1199, 1799);
  const p1Price = priceUpdatedList.find((p) => p.id === 'prod-1');
  assert.equal(p1Price?.price, 1199);
  assert.equal(p1Price?.mrp, 1799);

  const detailsUpdated = updateProductDetails('prod-1', {
    sizes: [
      { size: 'M', price: 1199, mrp: 1699, inStock: true },
      { size: 'L', price: 1299, mrp: 1799, inStock: true },
      { size: 'XL', price: 1399, mrp: 1899, inStock: false },
    ],
    inStock: true,
  });
  const p1Edited = detailsUpdated.find((p) => p.id === 'prod-1');
  assert.equal(p1Edited?.inStock, true);
  assert.equal(p1Edited?.sizes?.[1].price, 1299);
  assert.equal(p1Edited?.sizes?.[2].inStock, false);

  assert.deepEqual(loadSiteSettings(), DEFAULT_SITE_SETTINGS);
  const saved = saveSiteSettings({
    mallName: 'Shankar Fashion Galleria',
    tagline: 'Dhanbad’s Express Fashion Counter',
    storeFloors: ['Ground Floor · Sarees', '1st Floor · Menswear'],
    heroHeadline: 'Festive Weekend Pickup Open!',
    announcementBanner: 'Flat 25% Off Festive Kurtas · Show 4-Digit Code',
    openingHours: '9:00 AM – 10:00 PM',
  });
  assert.equal(saved.mallName, 'Shankar Fashion Galleria');
  assert.equal(saved.storeFloors.length, 2);
  assert.equal(loadSiteSettings().openingHours, '9:00 AM – 10:00 PM');

  const reset = resetSiteSettings();
  assert.deepEqual(reset, DEFAULT_SITE_SETTINGS);
});

test('QR matrix generator produces valid 21x21 grid with finder squares', () => {
  const matrix = generateQrMatrix('#SM-4829');
  assert.equal(matrix.length, 21);
  assert.equal(matrix[0].length, 21);
  assert.equal(matrix[0][0], true);
  assert.equal(matrix[3][3], true);
  assert.equal(matrix[1][1], false);
});

test('searchProducts matches catering queries and retains out-of-stock packages', () => {
  resetMemoryStorageForTests();
  toggleProductStock('prod-5', false);
  const products = loadProducts();

  const tandoorResults = searchProducts(products, 'tandoor kebab');
  const outItem = tandoorResults.find((p) => p.id === 'prod-5');
  assert.ok(outItem, 'Out of stock catering package should still appear in search results');
  assert.equal(outItem?.inStock, false);

  const liveCounterResults = searchProducts(products, 'live counter');
  assert.ok(liveCounterResults.length >= 2);
});

test('cart starts empty by default, supports adding when items are already in cart, and prevents duplicate or corrupt entries', () => {
  resetMemoryStorageForTests();
  assert.deepEqual(loadBag(), []);

  let bag = addBagItem([], {
    productId: 'prod-1',
    slug: 'royal-oxford-slim-cotton-shirt',
    name: 'Royal Oxford Slim Cotton Shirt',
    brand: 'Elements Menswear',
    variant: 'M',
    price: 1349,
    mrp: 1899,
    image: 'https://example.com/shirt.jpg',
    quantity: 1,
  });
  assert.equal(bag.length, 1);

  // Add second distinct garment while first is already in bag
  bag = addBagItem(bag, {
    productId: 'prod-12',
    slug: 'indigo-stretch-tapered-jeans',
    name: 'Indigo Stretch Tapered Jeans',
    brand: 'Dhanbad Denim Co.',
    variant: '32',
    price: 1599,
    mrp: 2299,
    image: 'https://example.com/jeans.jpg',
    quantity: 1,
  });
  assert.equal(bag.length, 2);

  // Add same product in a different size while both items are already in bag
  bag = addBagItem(bag, {
    productId: 'prod-1',
    slug: 'royal-oxford-slim-cotton-shirt',
    name: 'Royal Oxford Slim Cotton Shirt',
    brand: 'Elements Menswear',
    variant: 'L',
    price: 1399,
    mrp: 1899,
    image: 'https://example.com/shirt.jpg',
    quantity: 2,
  });
  assert.equal(bag.length, 3);

  // Add same product + same size increments quantity rather than creating duplicate line
  bag = addBagItem(bag, {
    productId: 'prod-1',
    slug: 'royal-oxford-slim-cotton-shirt',
    name: 'Royal Oxford Slim Cotton Shirt',
    brand: 'Elements Menswear',
    variant: 'M',
    price: 1349,
    mrp: 1899,
    image: 'https://example.com/shirt.jpg',
    quantity: 1,
  });
  assert.equal(bag.length, 3);
  assert.equal(bag.find((i) => i.productId === 'prod-1' && i.variant === 'M')?.quantity, 2);
  assert.equal(calculateBagSummary(bag).itemCount, 5);

  // Update quantity down to 0 removes the entry
  bag = updateBagItemQuantity(bag, 'prod-12', '32', -1);
  assert.equal(bag.length, 2);
  bag = removeBagItem(bag, 'prod-1', 'L');
  assert.equal(bag.length, 1);

  // sanitizeBagItems cleans up corrupt/zero-qty entries and merges duplicates
  const sanitized = sanitizeBagItems([
    { productId: 'prod-1', variant: 'M', price: 1349, mrp: 1899, quantity: 1 },
    { productId: 'prod-1', variant: 'M', price: 1349, mrp: 1899, quantity: 2 },
    { productId: 'bad-zero', variant: 'S', price: 500, mrp: 700, quantity: 0 },
    { productId: '', variant: 'L', price: 500, mrp: 700, quantity: 1 },
    null,
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].quantity, 3);
});

test('saveBag falls back gracefully when localStorage quota is exceeded with large data URI images', () => {
  const store = new Map<string, string>();
  const quotaStorage: StorageLike = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      if (value.length > 3000) {
        throw new Error('QuotaExceededError');
      }
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };

  const hugeBase64Image = `data:image/jpeg;base64,${'A'.repeat(5000)}`;
  saveBag(
    [
      {
        productId: 'custom-1',
        slug: 'custom-1',
        name: 'Custom Silk Kurta',
        brand: 'Shankar Studio',
        variant: 'L',
        price: 1999,
        mrp: 2499,
        image: hugeBase64Image,
        quantity: 1,
      },
    ],
    quotaStorage
  );

  const reloaded = loadBag(quotaStorage);
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].productId, 'custom-1');
  assert.equal(reloaded[0].image, '');
});

test('MANAGER_PIN is updated to 19800 and order status labels use direct words without numbers', () => {
  assert.equal(MANAGER_PIN, '19800');
  assert.equal(getOrderStatusLabel('Pending'), 'Order Placed');
  assert.equal(getOrderStatusLabel('Packing'), 'Order Packed');
  assert.equal(getOrderStatusLabel('Ready'), 'Ready to Pick Up');
  assert.equal(getOrderStatusLabel('Completed'), 'Order Completed');
  for (const status of ['Pending', 'Packing', 'Ready', 'Completed'] as const) {
    assert.equal(getOrderStatusLabel(status).includes('#'), false);
  }
});

test('filterDeviceBookings strictly returns only orders created on this device', () => {
  resetMemoryStorageForTests();
  const ownBooking = createStandardBooking({
    customerName: 'Local Buyer',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [
      {
        productId: 'prod-1',
        slug: 'royal-oxford-slim-cotton-shirt',
        name: 'Royal Oxford Slim Cotton Shirt',
        brand: 'Elements Menswear',
        variant: 'L',
        price: 1349,
        mrp: 1899,
        image: 'https://example.com/shirt.jpg',
        quantity: 1,
      },
    ],
  });

  const deviceIds = loadDeviceOrderIds();
  assert.ok(deviceIds.includes(ownBooking.id));

  const otherDeviceBooking = {
    ...ownBooking,
    id: '#SM-9999',
    pickupCode: '9999',
    customerName: 'Another Person',
  };

  const visible = filterDeviceBookings([ownBooking, otherDeviceBooking], deviceIds);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, ownBooking.id);
  assert.equal(visible[0].customerName, 'Local Buyer');

  const extraIds = registerDeviceOrderId('#SM-8888');
  assert.ok(extraIds.includes('#SM-8888'));
  assert.ok(extraIds.includes(ownBooking.id));
});

test('markBagItemsOrderPlaced keeps items in cart with persistent Order Placed state and resets on explicit re-add', () => {
  resetMemoryStorageForTests();
  const initialBag = addBagItem([], {
    productId: 'prod-1',
    slug: 'royal-oxford-slim-cotton-shirt',
    name: 'Royal Oxford Slim Cotton Shirt',
    brand: 'Elements Menswear',
    variant: 'M',
    price: 1349,
    mrp: 1899,
    image: 'https://example.com/shirt.jpg',
    quantity: 1,
  });

  const placedBag = markBagItemsOrderPlaced(initialBag, initialBag, '#SM-6123', '6123');
  saveBag(placedBag);

  const reloaded = loadBag();
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].orderPlaced, true);
  assert.equal(reloaded[0].orderId, '#SM-6123');
  assert.equal(reloaded[0].orderPickupCode, '6123');

  const reAdded = addBagItem(reloaded, {
    productId: 'prod-1',
    slug: 'royal-oxford-slim-cotton-shirt',
    name: 'Royal Oxford Slim Cotton Shirt',
    brand: 'Elements Menswear',
    variant: 'M',
    price: 1349,
    mrp: 1899,
    image: 'https://example.com/shirt.jpg',
    quantity: 1,
  });
  assert.equal(reAdded.length, 1);
  assert.equal(reAdded[0].orderPlaced, false);
  assert.equal(reAdded[0].orderPickupCode, undefined);
});

test('removeBooking removes unwanted orders and loadBookings hides deleted or fake test records', () => {
  resetMemoryStorageForTests();
  const realOrder = createStandardBooking({
    customerName: 'Real Customer',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [
      {
        productId: 'prod-1',
        slug: 'royal-oxford-slim-cotton-shirt',
        name: 'Royal Oxford Slim Cotton Shirt',
        brand: 'Elements Menswear',
        variant: 'L',
        price: 1349,
        mrp: 1899,
        image: 'https://example.com/shirt.jpg',
        quantity: 1,
      },
    ],
  });

  saveBookings([
    realOrder,
    { ...realOrder, id: '#SM-1146', pickupCode: '1146', customerName: 'Test Customer' },
    { ...realOrder, id: '#SM-2843', pickupCode: '2843', customerName: 'Deployment Check Customer' },
    { ...realOrder, id: '#SM-4537', pickupCode: '4537', customerName: 'Aarav Local' },
    { ...realOrder, id: '#SM-9001', pickupCode: '9001', customerName: 'Soft Deleted', deleted: true },
  ]);

  const active = loadBookings();
  assert.equal(active.length, 1);
  assert.equal(active[0].id, realOrder.id);

  const afterRemove = removeBooking(realOrder.id);
  assert.equal(afterRemove.length, 0);
  assert.deepEqual(loadBookings(), []);
});

test('mallConfig defaults to Sample Mode and auto-computes isLiveEmailEnabled only with real non-placeholder details', () => {
  assert.equal(DEFAULT_MALL_LIVE_CONFIG.isLiveEmailEnabled, false);
  assert.equal(isPlaceholderValue(''), true);
  assert.equal(isPlaceholderValue('demo@example.com'), true);
  assert.equal(isPlaceholderValue('1234567890'), true);
  assert.equal(isPlaceholderValue('Veyrozmall Dhanbad'), false);

  assert.equal(
    computeIsLiveEmailEnabled({
      mallName: 'Veyrozmall',
      mallPhone: '1234567890',
      mallEmail: 'mall@veyroz.in',
      mallAddress: 'Hari Mandir Road, Hirapur, Dhanbad',
    }),
    false
  );

  assert.equal(
    computeIsLiveEmailEnabled({
      mallName: 'Veyrozmall',
      mallPhone: '+91 98351 22334',
      mallEmail: 'orders@example.com',
      mallAddress: 'Hari Mandir Road, Hirapur, Dhanbad',
    }),
    false
  );

  assert.equal(
    computeIsLiveEmailEnabled({
      mallName: 'Veyrozmall',
      mallPhone: '+91 98351 22334',
      mallEmail: 'orders@veyrozmall.in',
      mallAddress: 'Hari Mandir Road, Hirapur, Dhanbad 826001',
    }),
    true
  );

  const resolved = resolveMallLiveConfig({
    mallName: 'Veyrozmall',
    mallPhone: '+91 98351 22334',
    mallEmail: 'orders@veyrozmall.in',
    mallAddress: 'Hari Mandir Road, Hirapur, Dhanbad 826001',
  });
  assert.equal(resolved.isLiveEmailEnabled, true);

  // Sensible defaults allow live emails whenever real mallEmail and mallPhone are saved
  const minimalReal = resolveMallLiveConfig({
    mallName: '',
    mallPhone: '+91 98351 22334',
    mallEmail: 'orders@veyrozmall.in',
    mallAddress: '',
  });
  assert.equal(minimalReal.isLiveEmailEnabled, true);
  assert.equal(minimalReal.mallName, 'Shankar Mall');
});

test('customer email validation, booking persistence, payload formatting, and notification status updates work cleanly', () => {
  resetMemoryStorageForTests();

  assert.ok(validateCustomerEmail(''));
  assert.ok(validateCustomerEmail('not-an-email'));
  assert.equal(validateCustomerEmail('buyer@dhanbad.in'), null);

  assert.ok(
    validateBookingCustomerInput({
      customerName: 'Aarav',
      customerEmail: 'bad-email',
      requireEmail: true,
    })
  );
  assert.equal(
    validateBookingCustomerInput({
      customerName: 'Aarav',
      customerEmail: 'aarav@dhanbad.in',
      requireEmail: true,
    }),
    null
  );

  const savedSettings = saveSiteSettings({
    ...DEFAULT_SITE_SETTINGS,
    mallName: 'Veyrozmall',
    mallPhone: '+91 98351 22334',
    mallEmail: 'orders@veyrozmall.in',
    mallAddress: 'Hari Mandir Road, Hirapur, Dhanbad 826001',
  });
  assert.equal(savedSettings.isLiveEmailEnabled, true);

  const booking = createStandardBooking({
    customerName: 'Ananya Verma',
    customerEmail: 'Ananya@Dhanbad.in',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [
      {
        productId: 'prod-1',
        slug: 'royal-oxford-slim-cotton-shirt',
        name: 'Royal Oxford Slim Cotton Shirt',
        brand: 'Elements Menswear',
        variant: 'M',
        price: 1349,
        mrp: 1899,
        image: 'https://example.com/shirt.jpg',
        quantity: 2,
      },
    ],
  });
  assert.equal(booking.customerEmail, 'ananya@dhanbad.in');
  assert.equal(booking.emailNotificationStatus, 'none');

  const payload = buildOrderReadyEmailPayload({
    booking,
    config: resolveMallLiveConfig(savedSettings),
    statusTrigger: 'Ready',
  });
  assert.equal(payload.subject, 'Your product is ready for pickup at Veyrozmall');
  assert.ok(payload.text.includes(`#${booking.id.replace(/^#/, '')}`));
  assert.ok(payload.text.includes('Hari Mandir Road, Hirapur, Dhanbad 826001'));
  assert.ok(payload.text.includes('+91 98351 22334'));
  assert.ok(payload.text.includes('Royal Oxford Slim Cotton Shirt'));

  const updated = updateBookingNotificationState(booking.id, {
    emailNotificationStatus: 'simulated_queued',
    emailNotificationNote: 'Simulated: Packed notification queued',
  });
  const stored = updated.find((b) => b.id === booking.id);
  assert.equal(stored?.emailNotificationStatus, 'simulated_queued');
  assert.equal(stored?.emailNotificationNote, 'Simulated: Packed notification queued');
  assert.ok(stored?.emailNotificationUpdatedAt);
});

test('applyOneTimeOrdersAndCartReset clears stale cart and orders once while preserving subsequent saves', () => {
  resetMemoryStorageForTests();
  const sampleItem = {
    productId: 'prod-reset-1',
    slug: 'sample-tee',
    name: 'Sample Tee',
    brand: 'Veyrozmall',
    variant: 'M',
    price: 799,
    mrp: 999,
    image: '',
    quantity: 1,
  };
  saveBag([sampleItem]);
  createStandardBooking({
    customerName: 'Old Customer',
    customerEmail: 'old@example.com',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [sampleItem],
  });
  assert.equal(loadBag().length, 1);
  assert.equal(loadBookings().length, 1);
  assert.equal(loadDeviceOrderIds().length, 1);

  const testStorage = getStorage();
  assert.equal(applyOneTimeOrdersAndCartReset(testStorage), true);
  assert.deepEqual(loadBag(), []);
  assert.deepEqual(loadBookings(), []);
  assert.deepEqual(loadDeviceOrderIds(), []);

  // Subsequent cart items and orders must persist normally on second invocation
  saveBag([sampleItem]);
  createStandardBooking({
    customerName: 'New Customer',
    customerEmail: 'new@dhanbad.in',
    branch: 'Hirapur - Hari Mandir Road',
    pickupSlot: 'Within 2 Hours',
    items: [sampleItem],
  });
  assert.equal(applyOneTimeOrdersAndCartReset(testStorage), false);
  assert.equal(loadBag().length, 1);
  assert.equal(loadBookings().length, 1);
  assert.equal(loadDeviceOrderIds().length, 1);
});

test('validateBookingCustomerInput enforces required exact event address, email, and phone', () => {
  assert.match(
    validateBookingCustomerInput({
      customerName: 'Riya Verma',
      eventAddress: '   ',
      requireEventAddress: true,
      customerEmail: 'riya@gmail.com',
      requireEmail: true,
      phone: '9876543210',
      requirePhone: true,
    }) || '',
    /event address/i
  );

  assert.match(
    validateBookingCustomerInput({
      customerName: 'Riya Verma',
      eventAddress: '24 Shastri Nagar, Dhanbad',
      requireEventAddress: true,
      customerEmail: '',
      requireEmail: true,
      phone: '9876543210',
      requirePhone: true,
    }) || '',
    /email/i
  );

  assert.match(
    validateBookingCustomerInput({
      customerName: 'Riya Verma',
      eventAddress: '24 Shastri Nagar, Dhanbad',
      requireEventAddress: true,
      customerEmail: 'riya@gmail.com',
      requireEmail: true,
      phone: '',
      requirePhone: true,
    }) || '',
    /phone/i
  );

  assert.equal(
    validateBookingCustomerInput({
      customerName: 'Riya Verma',
      eventAddress: '24 Shastri Nagar, Dhanbad',
      requireEventAddress: true,
      customerEmail: 'riya@gmail.com',
      requireEmail: true,
      phone: '9876543210',
      requirePhone: true,
    }),
    null
  );
});


