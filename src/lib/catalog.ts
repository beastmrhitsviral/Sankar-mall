import { Product, Section, SectionSlug } from './types';

export const HERO_IMAGE = '/assets/images/catering_hero_banquet.jpg';

export const SECTIONS: Section[] = [
  {
    slug: 'mens-casual-formal',
    name: 'Wedding Packages',
    description:
      'Grand wedding buffets, engagement dessert bars, and full-service banquet spreads.',
    image:
      'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'womens-ethnic-sarees',
    name: 'Live Counters',
    description:
      'Live chaat, golgappa, tandoor kebab, dosa, mocktail, and cold coffee stations.',
    image:
      'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'womens-western',
    name: 'House Party',
    description:
      'Ready-to-serve feast combos and appetizer spreads for birthdays and home gatherings.',
    image:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'denim-trousers',
    name: 'Bulk Thalis',
    description:
      'Deluxe hygienic corporate thali boxes and bulk festive meal packs delivered hot.',
    image:
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=82',
  },
];

export const SEEDED_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    slug: 'royal-wedding-buffet-100-plates',
    name: 'Royal Wedding Buffet (100 Plates)',
    brand: 'Royal Feast Catering',
    sectionSlug: 'mens-casual-formal',
    price: 65000,
    mrp: 75000,
    unit: 'Live Deal: Free Chaat Counter · 2 Slots Left',
    variants: ['100 Plates', '150 Plates', '200 Plates', '300 Plates'],
    sizes: [
      { size: '100 Plates', price: 65000, mrp: 75000, inStock: true },
      { size: '150 Plates', price: 94500, mrp: 108000, inStock: true },
      { size: '200 Plates', price: 122000, mrp: 140000, inStock: true },
      { size: '300 Plates', price: 178000, mrp: 205000, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=82',
    description:
      'Grand Indian wedding buffet featuring 6 starters, 8 royal main courses, dal makhani, dum biryani, assorted tandoori breads, live salad bar, and 3 signature desserts with uniformed serving staff.',
    aisleLocation: 'Wedding Packages · Full Banquet Setup · 2 Date Slots Left',
    highlights: [
      'Live Deal: Complimentary Live Chaat Counter included',
      'Full chafing dishes, crockery & serving staff',
      '2 weekend date slots left this month',
    ],
  },
  {
    id: 'prod-2',
    slug: 'house-party-feast-combo-40-plates',
    name: 'House Party Feast Combo (40 Plates)',
    brand: 'Celebration Kitchen',
    sectionSlug: 'womens-western',
    price: 22000,
    mrp: 26000,
    unit: 'Instant Slot Reserve · 4 Slots Left',
    variants: ['40 Plates', '60 Plates', '80 Plates'],
    sizes: [
      { size: '40 Plates', price: 22000, mrp: 26000, inStock: true },
      { size: '60 Plates', price: 32000, mrp: 37500, inStock: true },
      { size: '80 Plates', price: 41500, mrp: 48500, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=82',
    description:
      'Complete house party feast with crispy veg & paneer starters, rich paneer butter masala, veg pulao, butter naan, raita, papad, and warm gulab jamun delivered in insulated hot boxes.',
    aisleLocation: 'House Party · Hot Buffet Setup · 4 Date Slots Left',
    highlights: [
      'Instant Slot Reserve with zero hidden setup fee',
      'Includes eco-friendly plates, bowls & cutlery',
      '4 date slots left for upcoming weekends',
    ],
  },
  {
    id: 'prod-3',
    slug: 'live-chaat-golgappa-counter-150-guests',
    name: 'Live Chaat & Golgappa Counter (150 Guests)',
    brand: 'Live Counter Studio',
    sectionSlug: 'womens-ethnic-sarees',
    price: 14500,
    mrp: 17500,
    unit: 'Live Deal · 3 Slots Left',
    variants: ['100 Guests', '150 Guests', '250 Guests'],
    sizes: [
      { size: '100 Guests', price: 11500, mrp: 13800, inStock: true },
      { size: '150 Guests', price: 14500, mrp: 17500, inStock: true },
      { size: '250 Guests', price: 21500, mrp: 26000, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=82',
    description:
      'Interactive live street-food stall serving crisp suji & atta golgappas with 5 chilled flavored waters, aloo tikki chole, dahi bhalla, and papdi chaat prepared fresh before guests.',
    aisleLocation: 'Live Counters · Street Food Stall · 3 Date Slots Left',
    highlights: [
      'Live Deal: 5 tangy & mint flavored pani dispensers',
      'Decorated cart stall with gloved chaat chefs',
      '3 date slots left this week',
    ],
  },
  {
    id: 'prod-4',
    slug: 'mocktail-cold-coffee-bar-120-guests',
    name: 'Mocktail & Cold Coffee Bar (120 Guests)',
    brand: 'Sip & Chill Bar',
    sectionSlug: 'womens-ethnic-sarees',
    price: 12000,
    mrp: 15000,
    unit: '2 Slots Left · Fast Setup',
    variants: ['80 Guests', '120 Guests', '200 Guests'],
    sizes: [
      { size: '80 Guests', price: 9500, mrp: 11800, inStock: true },
      { size: '120 Guests', price: 12000, mrp: 15000, inStock: true },
      { size: '200 Guests', price: 18500, mrp: 22500, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=82',
    description:
      'Refreshing illuminated mocktail & café bar featuring virgin mojitos, blue lagoon, kala khatta coolers, frothy hazelnut cold coffee, and iced latte poured fresh to order.',
    aisleLocation: 'Live Counters · Beverage Bar · 2 Date Slots Left',
    highlights: [
      'Only 2 date slots left for this weekend',
      'Trained mixologist, glassware & crushed ice included',
      '6 signature mocktails + whipped cold coffee menu',
    ],
  },
  {
    id: 'prod-5',
    slug: 'live-tandoor-kebab-station-100-guests',
    name: 'Live Tandoor & Kebab Station (100 Guests)',
    brand: 'Live Counter Studio',
    sectionSlug: 'womens-ethnic-sarees',
    price: 18500,
    mrp: 22500,
    unit: 'Fast Booking · 3 Slots Left',
    variants: ['75 Guests', '100 Guests', '150 Guests', '200 Guests'],
    sizes: [
      { size: '75 Guests', price: 14800, mrp: 18000, inStock: true },
      { size: '100 Guests', price: 18500, mrp: 22500, inStock: true },
      { size: '150 Guests', price: 26500, mrp: 31500, inStock: true },
      { size: '200 Guests', price: 34000, mrp: 40500, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=82',
    description:
      'Smoky live charcoal sigri & clay tandoor counter grilling malai paneer tikka, hara bhara kebab, tandoori mushroom, crispy corn seekh, and stuffed kulchas with mint chutney.',
    aisleLocation: 'Live Counters · Charcoal Grill Wing · 3 Date Slots Left',
    highlights: [
      'Fast Booking: Live clay tandoor & charcoal skewers',
      'House-ground spices & fresh pudina-coriander dip',
      '3 date slots left for evening receptions',
    ],
  },
  {
    id: 'prod-6',
    slug: 'deluxe-corporate-thali-pack-50-boxes',
    name: 'Deluxe Corporate Thali Pack (50 Boxes)',
    brand: 'Royal Feast Catering',
    sectionSlug: 'denim-trousers',
    price: 11000,
    mrp: 13500,
    unit: "Today's Live Deal · 4 Slots Left",
    variants: ['50 Boxes', '100 Boxes', '150 Boxes', '250 Boxes'],
    sizes: [
      { size: '50 Boxes', price: 11000, mrp: 13500, inStock: true },
      { size: '100 Boxes', price: 20500, mrp: 25000, inStock: true },
      { size: '150 Boxes', price: 29900, mrp: 36500, inStock: true },
      { size: '250 Boxes', price: 47500, mrp: 58000, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=82',
    description:
      'Individually sealed 7-compartment corporate lunch thali boxes containing shahi paneer, dal fry, jeera rice, 3 butter rotis, dry seasonal sabzi, pickle, raita, and sweet.',
    aisleLocation: 'Bulk Thalis · Express Dispatch · 4 Date Slots Left',
    highlights: [
      "Today's Live Deal: Sealed tamper-proof thali boxes",
      'On-time batch delivery for offices & seminars',
      '4 bulk dispatch slots left today',
    ],
  },
  {
    id: 'prod-7',
    slug: 'live-south-indian-dosa-counter-120-guests',
    name: 'Live South Indian Dosa Counter (120 Guests)',
    brand: 'Live Counter Studio',
    sectionSlug: 'womens-ethnic-sarees',
    price: 13500,
    mrp: 16500,
    unit: 'Weekend Deal · 3 Slots Left',
    variants: ['80 Guests', '120 Guests', '200 Guests'],
    sizes: [
      { size: '80 Guests', price: 10200, mrp: 12500, inStock: true },
      { size: '120 Guests', price: 13500, mrp: 16500, inStock: true },
      { size: '200 Guests', price: 20900, mrp: 25500, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=82',
    description:
      'Golden crisp masala dosa, ghee roast, Mysore cheese dosa, mini uttapam, and medu vada served piping hot off the tawa with coconut chutney, tomato chutney, and drumstick sambar.',
    aisleLocation: 'Live Counters · Tawa Station · 3 Date Slots Left',
    highlights: [
      'Weekend Deal: Unlimited fresh hot masala & cheese dosas',
      'Fermented stone-ground batter & fresh coconut chutneys',
      '3 weekend date slots left',
    ],
  },
  {
    id: 'prod-8',
    slug: 'engagement-dessert-rabri-bar-150-guests',
    name: 'Engagement Dessert & Rabri Bar (150 Guests)',
    brand: 'Shahi Halwai Live',
    sectionSlug: 'mens-casual-formal',
    price: 16000,
    mrp: 19500,
    unit: 'Instant Reserve · 2 Slots Left',
    variants: ['100 Guests', '150 Guests', '250 Guests'],
    sizes: [
      { size: '100 Guests', price: 11900, mrp: 14500, inStock: true },
      { size: '150 Guests', price: 16000, mrp: 19500, inStock: true },
      { size: '250 Guests', price: 24500, mrp: 29900, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=800&q=82',
    description:
      'Decadent brass-vessel live dessert bar featuring saffron malai rabri, crisp jalebi fried live in pure ghee, stuffed gulab jamun, moong dal halwa, and roasted pistachio garnish.',
    aisleLocation: 'Wedding Packages · Shahi Dessert Bar · 2 Date Slots Left',
    highlights: [
      'Instant Reserve: Live pure-ghee jalebi & kesar rabri',
      'Decorated brass urli display with warm lighting',
      '2 date slots left for engagement season',
    ],
  },
];

export function getSectionBySlug(slug: string): Section | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}

export function getProductsBySection(products: Product[], slug: string): Product[] {
  if (slug === 'all') return products;
  return products.filter((p) => p.sectionSlug === (slug as SectionSlug));
}

export function searchProducts(products: Product[], query: string): Product[] {
  const raw = query.trim().toLowerCase();
  if (!raw) return [];
  const normalizedQuery = raw.replace(/[-_&]+/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = normalizedQuery.split(' ').filter((t) => t.length > 0);
  if (tokens.length === 0) return [];

  const sectionMap = new Map(
    SECTIONS.map((s) => [s.slug, `${s.name} ${s.description}`.toLowerCase()])
  );

  const scored: { product: Product; score: number }[] = [];
  for (const p of products) {
    const sectionText = sectionMap.get(p.sectionSlug) || '';
    const sizeLabels = (p.sizes || []).map((s) => s.size);
    const haystack = [
      p.name,
      p.brand,
      p.sectionSlug.replace(/-/g, ' '),
      sectionText,
      p.unit,
      ...p.variants,
      ...sizeLabels,
      p.description,
      ...p.highlights,
    ]
      .join(' ')
      .toLowerCase();

    const nameLower = p.name.toLowerCase();
    const brandLower = p.brand.toLowerCase();

    let score = 0;
    if (nameLower.includes(normalizedQuery)) score += 100;
    else if (brandLower.includes(normalizedQuery)) score += 60;
    else if (haystack.includes(normalizedQuery)) score += 45;

    const allTokensMatch = tokens.every((t) => haystack.includes(t));
    if (allTokensMatch) {
      score += 35;
    } else {
      let matchedTokens = 0;
      for (const t of tokens) {
        if (t.length >= 2 && haystack.includes(t)) {
          matchedTokens++;
        }
      }
      if (matchedTokens > 0) {
        score += matchedTokens * 12;
      }
    }

    if (score > 0) {
      scored.push({ product: p, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.product);
}
