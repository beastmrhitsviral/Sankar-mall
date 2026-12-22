import { BagItem, BookingRecord, Product } from './types.ts';

export interface OrderProductRow {
  key: string;
  booking: BookingRecord;
  item: BagItem;
  image: string;
  productPath: string | null;
  trackPath: string;
}

function findMatchingCatalogProduct(
  item: BagItem,
  products: Product[] = []
): Product | undefined {
  const byId = products.find((p) => p.id === item.productId);
  if (byId) return byId;

  const directSlug = (item.slug || '').trim().toLowerCase();
  if (directSlug) {
    const bySlug = products.find((p) => p.slug.toLowerCase() === directSlug);
    if (bySlug) return bySlug;
  }

  const normalizedName = (item.name || '').trim().toLowerCase();
  if (normalizedName) {
    return products.find((p) => p.name.trim().toLowerCase() === normalizedName);
  }

  return undefined;
}

/**
 * Resolves the best available product image URL, falling back to the live catalog.
 */
export function resolveOrderProductImage(
  item: BagItem,
  products: Product[] = []
): string {
  const matched = findMatchingCatalogProduct(item, products);
  return (item.image || matched?.image || '').trim();
}

/**
 * Resolves the exact product detail route path for an ordered item.
 * Falls back to matching by productId or name against the current catalog.
 */
export function resolveOrderProductPath(
  item: BagItem,
  products: Product[] = []
): string | null {
  const directSlug = (item.slug || '').trim();
  if (directSlug) {
    return `/product/${encodeURIComponent(directSlug)}`;
  }

  const byId = products.find((p) => p.id === item.productId && p.slug);
  if (byId) {
    return `/product/${encodeURIComponent(byId.slug)}`;
  }

  const normalizedName = (item.name || '').trim().toLowerCase();
  if (normalizedName) {
    const byName = products.find(
      (p) => p.name.trim().toLowerCase() === normalizedName && p.slug
    );
    if (byName) {
      return `/product/${encodeURIComponent(byName.slug)}`;
    }
  }

  return null;
}

/**
 * Flattens bookings into one row per ordered product while keeping newest orders first.
 */
export function flattenOrdersToProductRows(
  bookings: BookingRecord[],
  products: Product[] = []
): OrderProductRow[] {
  const rows: OrderProductRow[] = [];

  for (const booking of bookings) {
    const trackPath = booking.pickupCode
      ? `/track-order?id=${encodeURIComponent(booking.pickupCode)}`
      : '/track-order';

    booking.items.forEach((item, index) => {
      const matched = findMatchingCatalogProduct(item, products);
      rows.push({
        key: `${booking.id}-${item.productId}-${index}`,
        booking,
        item,
        image: (item.image || matched?.image || '').trim(),
        productPath: resolveOrderProductPath(item, products),
        trackPath,
      });
    });
  }

  return rows;
}
