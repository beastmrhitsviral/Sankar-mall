export type SectionSlug =
  | 'mens-casual-formal'
  | 'womens-ethnic-sarees'
  | 'womens-western'
  | 'denim-trousers'
  | 'kids-fashion'
  | 'festive-winter';

export interface Section {
  slug: SectionSlug;
  name: string;
  description: string;
  image: string;
}

export interface SizeOption {
  size: string;
  price: number;
  mrp: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  sectionSlug: SectionSlug;
  price: number;
  mrp: number;
  unit: string;
  variants: string[];
  sizes?: SizeOption[];
  inStock: boolean;
  trending?: boolean;
  image: string;
  description: string;
  aisleLocation: string;
  highlights: string[];
}

export interface BagItem {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  variant: string;
  price: number;
  mrp: number;
  image: string;
  quantity: number;
  orderPlaced?: boolean;
  orderId?: string;
  orderPickupCode?: string;
}

export type BranchName =
  | 'Hirapur - Hari Mandir Road'
  | 'Rangatand - Near Railway Station';

export type PickupSlot =
  | 'Within 2 Hours'
  | 'Today Evening 5-8 PM'
  | 'Tomorrow Morning';

export type OrderStatus = 'Pending' | 'Packing' | 'Ready' | 'Completed';

export interface SiteSettings {
  mallName: string;
  tagline: string;
  storeFloors: string[];
  heroHeadline: string;
  announcementBanner: string;
  openingHours: string;
  mallPhone?: string;
  mallEmail?: string;
  mallAddress?: string;
  isLiveEmailEnabled?: boolean;
}

export interface ProductOverride {
  inStock?: boolean;
  price?: number;
  mrp?: number;
  name?: string;
  brand?: string;
  sectionSlug?: SectionSlug;
  image?: string;
  sizes?: SizeOption[];
  deleted?: boolean;
}

export interface StandardBooking {
  id: string;
  pickupCode: string;
  kind: 'standard';
  customerName: string;
  customerEmail?: string;
  phone?: string;
  branch: BranchName;
  pickupSlot: PickupSlot;
  paymentMode: 'Pay at Express Counter (Cash / UPI / Card)';
  items: BagItem[];
  subtotal: number;
  totalMrp: number;
  savings: number;
  status: OrderStatus;
  emailNotificationStatus?: 'none' | 'simulated_queued' | 'live_sent' | 'live_failed';
  emailNotificationNote?: string;
  emailNotificationUpdatedAt?: string;
  deleted?: boolean;
  createdAt: string;
}

export type BookingRecord = StandardBooking;

export interface LiveDeal {
  id: string;
  title: string;
  offerPrice: number;
  originalMrp: number;
  discountPct: number;
  linkedProductId: string;
  dealSize?: string;
  linkedSectionSlug: SectionSlug;
  badgeText: string;
  image: string;
  promoVideoUrl: string;
  endsAt: number;
  active: boolean;
  deleted?: boolean;
}
