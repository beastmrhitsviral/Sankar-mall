import { Product, Section, SectionSlug } from './types';

export const HERO_IMAGE = '/src/assets/images/shankar_fashion_hero_1796139587874.jpg';

export const SECTIONS: Section[] = [
  {
    slug: 'mens-casual-formal',
    name: "Men's Casual & Formal",
    description:
      'Pure chambray shirts, 2-ply Oxford formals, combed cotton tees, and tailored blazers.',
    image:
      'https://images.unsplash.com/photo-1580657018950-c7f7d6a6d990?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'womens-ethnic-sarees',
    name: "Women's Ethnic & Sarees",
    description:
      'Handloom festive sarees, zari-bordered drapes, brocade kurtis, and bridal lehengas.',
    image:
      'https://plus.unsplash.com/premium_photo-1682092039530-584ae1d9da7f?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'womens-western',
    name: "Women's Western",
    description:
      'Belted summer midi dresses, tailored blazers, lounge co-ord sets, and modern silhouettes.',
    image:
      'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'denim-trousers',
    name: 'Denim & Trousers',
    description:
      'Raw indigo selvedge jeans, vintage-wash stretch denim, and tailored wide-leg trousers.',
    image:
      'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'kids-fashion',
    name: "Kids' Fashion",
    description:
      'Festive pleated frocks, junior wash denim jackets, and soft silk occasionwear for kids.',
    image:
      'https://images.unsplash.com/photo-1707373233231-6ad0db3ed54f?auto=format&fit=crop&w=800&q=82',
  },
  {
    slug: 'festive-winter',
    name: 'Festive & Winter Wear',
    description:
      'Checkered festive waistcoat blazers, merino knit pullovers, and quilted puffer jackets.',
    image:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=82',
  },
];

export const SEEDED_PRODUCTS: Product[] = [
  // Men's Casual & Formal (4)
  {
    id: 'prod-1',
    slug: 'indigo-chambray-button-down-shirt',
    name: 'Indigo Chambray Button-Down Shirt',
    brand: 'Elements Menswear',
    sectionSlug: 'mens-casual-formal',
    price: 1299,
    mrp: 1799,
    unit: '100% Cotton Chambray',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 1249, mrp: 1799, inStock: true },
      { size: 'M', price: 1299, mrp: 1799, inStock: true },
      { size: 'L', price: 1349, mrp: 1849, inStock: true },
      { size: 'XL', price: 1399, mrp: 1899, inStock: true },
      { size: 'XXL', price: 1499, mrp: 1999, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=82',
    description:
      'Soft garment-washed indigo chambray shirt cut in a breathable tailored fit for Dhanbad summers and weekend outings.',
    aisleLocation: "1st Floor · Men's Casual Wing · Rack M1",
    highlights: [
      'Pre-washed zero shrinkage fabric',
      'Mother-of-pearl buttons',
      'Instant size exchange at Express Counter',
    ],
  },
  {
    id: 'prod-2',
    slug: 'classic-2-ply-oxford-formal-shirt',
    name: 'Classic 2-Ply Oxford Formal Shirt',
    brand: 'Shankar Formals',
    sectionSlug: 'mens-casual-formal',
    price: 1499,
    mrp: 1999,
    unit: '2-Ply Combed Cotton',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 1449, mrp: 1999, inStock: true },
      { size: 'M', price: 1499, mrp: 1999, inStock: true },
      { size: 'L', price: 1549, mrp: 2049, inStock: true },
      { size: 'XL', price: 1599, mrp: 2099, inStock: true },
      { size: 'XXL', price: 1699, mrp: 2199, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=82',
    description:
      'Crisp office-ready Oxford weave formal shirt with reinforced collar stays and easy-iron finish.',
    aisleLocation: "1st Floor · Men's Formal Bay · Rack M2",
    highlights: [
      'Wrinkle-resistant easy-care finish',
      'Crisp semi-spread formal collar',
      'Includes spare collar stays',
    ],
  },
  {
    id: 'prod-3',
    slug: 'pure-combed-cotton-crewneck-tee',
    name: 'Pure Combed Cotton Crewneck Tee',
    brand: 'Urban Threads',
    sectionSlug: 'mens-casual-formal',
    price: 599,
    mrp: 899,
    unit: '220 GSM Compact Cotton',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 549, mrp: 849, inStock: true },
      { size: 'M', price: 599, mrp: 899, inStock: true },
      { size: 'L', price: 599, mrp: 899, inStock: true },
      { size: 'XL', price: 649, mrp: 949, inStock: true },
      { size: 'XXL', price: 699, mrp: 999, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=82',
    description:
      'Heavyweight breathable jersey knit t-shirt with stay-flat ribbed neckline for everyday layering.',
    aisleLocation: "1st Floor · Men's Casual Wing · Rack M4",
    highlights: [
      'Bio-washed anti-pilling cotton',
      'Hold-shape ribbed collar',
      'Soft tagless neck print',
    ],
  },
  {
    id: 'prod-4',
    slug: 'tailored-navy-slim-fit-blazer',
    name: 'Tailored Navy Slim-Fit Blazer',
    brand: 'Shankar Formals',
    sectionSlug: 'mens-casual-formal',
    price: 3899,
    mrp: 5499,
    unit: 'Structured Poly-Viscose',
    variants: ['S (38)', 'M (40)', 'L (42)', 'XL (44)'],
    sizes: [
      { size: 'S (38)', price: 3799, mrp: 5499, inStock: true },
      { size: 'M (40)', price: 3899, mrp: 5499, inStock: true },
      { size: 'L (42)', price: 3999, mrp: 5699, inStock: true },
      { size: 'XL (44)', price: 4199, mrp: 5899, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=82',
    description:
      'Sharp double-vented navy single-breasted blazer with satin inner lining and internal pocket.',
    aisleLocation: "1st Floor · Men's Suit Studio · Rack M6",
    highlights: [
      'Delivered on hanger with garment cover',
      'Trial room hold at Express Counter',
      'Free sleeve length hem support',
    ],
  },

  // Women's Ethnic & Sarees (4)
  {
    id: 'prod-5',
    slug: 'saffron-crimson-festive-silk-saree',
    name: 'Saffron & Crimson Festive Silk Saree',
    brand: 'Shankar Vastra',
    sectionSlug: 'womens-ethnic-sarees',
    price: 3490,
    mrp: 4890,
    unit: '6.3 m with Unstitched Blouse',
    variants: ['Free Size'],
    sizes: [
      { size: 'Free Size', price: 3490, mrp: 4890, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1640745691800-b711465051e3?auto=format&fit=crop&w=800&q=82',
    description:
      'Rich saffron-gold and crimson festive silk saree woven with traditional floral motifs and ornate contrast pallu.',
    aisleLocation: 'Ground Floor · Ethnic Studio · Rack E1',
    highlights: [
      'Includes 0.85m matching blouse piece',
      'Featherlight ceremonial drape',
      'Packed in protective saree box',
    ],
  },
  {
    id: 'prod-6',
    slug: 'peacock-teal-zari-drape-saree',
    name: 'Peacock Teal Zari Drape Saree',
    brand: 'Shankar Vastra',
    sectionSlug: 'womens-ethnic-sarees',
    price: 2990,
    mrp: 4190,
    unit: '6.3 m Banarasi Blend',
    variants: ['Free Size'],
    sizes: [
      { size: 'Free Size', price: 2990, mrp: 4190, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1757351122515-21a7b61d682e?auto=format&fit=crop&w=800&q=82',
    description:
      'Luminous peacock-teal drape accented with antique gold zari borders suited for weddings and evening receptions.',
    aisleLocation: 'Ground Floor · Ethnic Studio · Rack E2',
    highlights: [
      'Hand-knotted pallu tassels',
      'Soft crease-resistant drape',
      'Ready for Express Counter inspection',
    ],
  },
  {
    id: 'prod-7',
    slug: 'brocade-embroidered-festive-kurti',
    name: 'Brocade Embroidered Festive Kurti',
    brand: 'Aanya Ethnic',
    sectionSlug: 'womens-ethnic-sarees',
    price: 1690,
    mrp: 2290,
    unit: 'Chanderi Silk-Cotton',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 1640, mrp: 2290, inStock: true },
      { size: 'M', price: 1690, mrp: 2290, inStock: true },
      { size: 'L', price: 1740, mrp: 2390, inStock: true },
      { size: 'XL', price: 1790, mrp: 2490, inStock: true },
      { size: 'XXL', price: 1890, mrp: 2590, inStock: true },
    ],
    inStock: true,
    image:
      'https://plus.unsplash.com/premium_photo-1682097935697-2ed1efce421a?auto=format&fit=crop&w=800&q=82',
    description:
      'Straight-silhouette festive kurti featuring delicate brocade yoke embroidery and breathable cotton mulmul lining.',
    aisleLocation: 'Ground Floor · Kurti Gallery · Rack E4',
    highlights: [
      'Breathable pure cotton inner lining',
      'Hand-finished golden piping',
      'Easy size swap at billing counter',
    ],
  },
  {
    id: 'prod-8',
    slug: 'gold-mirror-work-wedding-lehenga',
    name: 'Gold Mirror-Work Wedding Lehenga Set',
    brand: 'Shankar Bridal',
    sectionSlug: 'womens-ethnic-sarees',
    price: 5490,
    mrp: 7990,
    unit: '3-Piece Lehenga, Choli & Dupatta',
    variants: ['S', 'M', 'L', 'XL'],
    sizes: [
      { size: 'S', price: 5290, mrp: 7790, inStock: true },
      { size: 'M', price: 5490, mrp: 7990, inStock: true },
      { size: 'L', price: 5690, mrp: 8190, inStock: true },
      { size: 'XL', price: 5890, mrp: 8490, inStock: true },
    ],
    inStock: true,
    image:
      'https://plus.unsplash.com/premium_photo-1682096060450-6ac06a3a0478?auto=format&fit=crop&w=800&q=82',
    description:
      'Flared festive lehenga crafted with shimmering mirror-work embroidery, tailored choli, and sheer scalloped dupatta.',
    aisleLocation: 'Ground Floor · Bridal Wing · Rack E6',
    highlights: [
      'Built-in can-can volume skirt',
      'Complimentary trial room hold',
      'Rigid bridal keepsake box included',
    ],
  },

  // Women's Western (3)
  {
    id: 'prod-9',
    slug: 'crimson-belted-summer-midi-dress',
    name: 'Crimson Belted Summer Midi Dress',
    brand: 'Verve Studio',
    sectionSlug: 'womens-western',
    price: 1890,
    mrp: 2590,
    unit: 'Soft Flowing Viscose',
    variants: ['XS', 'S', 'M', 'L', 'XL'],
    sizes: [
      { size: 'XS', price: 1790, mrp: 2490, inStock: true },
      { size: 'S', price: 1890, mrp: 2590, inStock: true },
      { size: 'M', price: 1890, mrp: 2590, inStock: true },
      { size: 'L', price: 1990, mrp: 2690, inStock: true },
      { size: 'XL', price: 2090, mrp: 2790, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=82',
    description:
      'Effortless A-line crimson midi dress with detachable waist tie belt and concealed side pockets.',
    aisleLocation: "2nd Floor · Women's Western · Rack W1",
    highlights: [
      'Deep functional side pockets',
      'Breathable all-day drape',
      'Detachable fabric waist belt',
    ],
  },
  {
    id: 'prod-10',
    slug: 'midnight-tailored-blazer-camisole',
    name: 'Midnight Tailored Blazer & Top Set',
    brand: 'Verve Studio',
    sectionSlug: 'womens-western',
    price: 2690,
    mrp: 3590,
    unit: 'Stretch Crepe Suiting',
    variants: ['S', 'M', 'L', 'XL'],
    sizes: [
      { size: 'S', price: 2590, mrp: 3490, inStock: true },
      { size: 'M', price: 2690, mrp: 3590, inStock: true },
      { size: 'L', price: 2790, mrp: 3690, inStock: true },
      { size: 'XL', price: 2890, mrp: 3790, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1581963765745-769185072249?auto=format&fit=crop&w=800&q=82',
    description:
      'Smart structured open-front blazer paired with a matching satin-finish inner camisole for work and dinners.',
    aisleLocation: "2nd Floor · Women's Western · Rack W2",
    highlights: [
      '2-piece coordinated set',
      'Stretch comfort sleeve lining',
      'Trial room swap ready',
    ],
  },
  {
    id: 'prod-11',
    slug: 'sunshine-athleisure-lounge-coord',
    name: 'Sunshine Athleisure Lounge Co-ord',
    brand: 'Kinetix Active',
    sectionSlug: 'womens-western',
    price: 1590,
    mrp: 2190,
    unit: 'French Terry Cotton',
    variants: ['XS', 'S', 'M', 'L', 'XL'],
    sizes: [
      { size: 'XS', price: 1490, mrp: 2090, inStock: true },
      { size: 'S', price: 1590, mrp: 2190, inStock: true },
      { size: 'M', price: 1590, mrp: 2190, inStock: true },
      { size: 'L', price: 1690, mrp: 2290, inStock: true },
      { size: 'XL', price: 1740, mrp: 2390, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=82',
    description:
      'Relaxed drop-shoulder top and high-waist drawstring joggers in soft combed French terry cotton.',
    aisleLocation: "2nd Floor · Women's Western · Rack W4",
    highlights: [
      '2-piece top + jogger set',
      'Elasticated ankle cuffs',
      'Colourfast pre-shrunk fleece',
    ],
  },

  // Denim & Trousers (3)
  {
    id: 'prod-12',
    slug: 'raw-indigo-tapered-selvedge-jeans',
    name: 'Raw Indigo Tapered Selvedge Jeans',
    brand: 'Dhanbad Denim Co.',
    sectionSlug: 'denim-trousers',
    price: 1990,
    mrp: 2790,
    unit: '12.5 oz Comfort Stretch Denim',
    variants: ['28', '30', '32', '34', '36'],
    sizes: [
      { size: '28', price: 1890, mrp: 2690, inStock: true },
      { size: '30', price: 1990, mrp: 2790, inStock: true },
      { size: '32', price: 1990, mrp: 2790, inStock: true },
      { size: '34', price: 2090, mrp: 2890, inStock: true },
      { size: '36', price: 2190, mrp: 2990, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=82',
    description:
      'Deep indigo tapered selvedge jeans engineered with 2% elastane stretch and reinforced copper rivets.',
    aisleLocation: '1st Floor · Denim Bar · Rack D1',
    highlights: [
      'Free same-day length alteration',
      'Heavy YKK brass zip fly',
      '2% stretch all-day mobility',
    ],
  },
  {
    id: 'prod-13',
    slug: 'vintage-wash-distressed-stretch-denim',
    name: 'Vintage Wash Stretch Slim Denim',
    brand: 'Dhanbad Denim Co.',
    sectionSlug: 'denim-trousers',
    price: 1790,
    mrp: 2490,
    unit: '11.5 oz Mid-Wash Denim',
    variants: ['28', '30', '32', '34', '36'],
    sizes: [
      { size: '28', price: 1690, mrp: 2390, inStock: true },
      { size: '30', price: 1790, mrp: 2490, inStock: true },
      { size: '32', price: 1790, mrp: 2490, inStock: true },
      { size: '34', price: 1890, mrp: 2590, inStock: true },
      { size: '36', price: 1940, mrp: 2690, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=82',
    description:
      'Enzyme-washed mid-blue slim jeans with subtle whiskering and soft peached hand-feel.',
    aisleLocation: '1st Floor · Denim Bar · Rack D2',
    highlights: [
      'Mid-rise contoured waistband',
      'Enzyme stone-washed finish',
      'Quick waist exchange at counter',
    ],
  },
  {
    id: 'prod-14',
    slug: 'striped-high-waist-wide-leg-trousers',
    name: 'Tailored High-Waist Wide Trousers',
    brand: 'Verve Studio',
    sectionSlug: 'denim-trousers',
    price: 1590,
    mrp: 2190,
    unit: 'Woven Viscose Linen Blend',
    variants: ['28', '30', '32', '34'],
    sizes: [
      { size: '28', price: 1540, mrp: 2190, inStock: true },
      { size: '30', price: 1590, mrp: 2190, inStock: true },
      { size: '32', price: 1640, mrp: 2290, inStock: true },
      { size: '34', price: 1690, mrp: 2390, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=82',
    description:
      'Elongating pleated wide-leg trousers with tailored front crease and concealed side zip.',
    aisleLocation: '1st Floor · Denim & Trousers · Rack D4',
    highlights: [
      'Breathable linen-viscose drape',
      'Tailored double front pleats',
      'Two deep side pockets',
    ],
  },

  // Kids' Fashion (3)
  {
    id: 'prod-15',
    slug: 'girls-festive-pleated-frock',
    name: 'Girls Festive Pleated Party Frock',
    brand: 'Little Looms',
    sectionSlug: 'kids-fashion',
    price: 1190,
    mrp: 1590,
    unit: 'Soft Cotton & Tulle Lining',
    variants: ['2-4Y', '4-6Y', '6-8Y', '8-10Y'],
    sizes: [
      { size: '2-4Y', price: 1090, mrp: 1490, inStock: true },
      { size: '4-6Y', price: 1190, mrp: 1590, inStock: true },
      { size: '6-8Y', price: 1290, mrp: 1690, inStock: true },
      { size: '8-10Y', price: 1390, mrp: 1790, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1566454544259-f4b94c3d758c?auto=format&fit=crop&w=800&q=82',
    description:
      'Charming pleated occasion dress lined in ultra-soft 100% cotton for comfortable all-evening birthday wear.',
    aisleLocation: "2nd Floor · Kids' Pavilion · Rack K1",
    highlights: [
      '100% cotton skin-friendly inner lining',
      'Back tie ribbon for custom fit',
      'Zero scratchy seams',
    ],
  },
  {
    id: 'prod-16',
    slug: 'junior-classic-wash-denim-jacket',
    name: 'Junior Classic Wash Denim Jacket',
    brand: 'Little Looms',
    sectionSlug: 'kids-fashion',
    price: 1390,
    mrp: 1890,
    unit: 'Soft Washed Cotton Denim',
    variants: ['4-6Y', '6-8Y', '8-10Y', '10-12Y'],
    sizes: [
      { size: '4-6Y', price: 1290, mrp: 1790, inStock: true },
      { size: '6-8Y', price: 1390, mrp: 1890, inStock: true },
      { size: '8-10Y', price: 1490, mrp: 1990, inStock: true },
      { size: '10-12Y', price: 1590, mrp: 2090, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1649399045748-ebf700457ff2?auto=format&fit=crop&w=800&q=82',
    description:
      'Lightweight enzyme-washed junior denim trucker jacket with snap chest pockets for easy layering.',
    aisleLocation: "2nd Floor · Kids' Pavilion · Rack K2",
    highlights: [
      'Easy kid-friendly snap closures',
      'Soft pre-washed denim',
      'Two chest + two hand pockets',
    ],
  },
  {
    id: 'prod-17',
    slug: 'boys-ivory-silk-festive-kurta',
    name: 'Boys Ivory Silk Festive Kurta Set',
    brand: 'Little Looms',
    sectionSlug: 'kids-fashion',
    price: 1490,
    mrp: 1990,
    unit: 'Silk-Cotton Kurta + Pyjama',
    variants: ['2-4Y', '4-6Y', '6-8Y', '8-10Y'],
    sizes: [
      { size: '2-4Y', price: 1390, mrp: 1890, inStock: true },
      { size: '4-6Y', price: 1490, mrp: 1990, inStock: true },
      { size: '6-8Y', price: 1590, mrp: 2090, inStock: true },
      { size: '8-10Y', price: 1690, mrp: 2190, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1686823982616-ed159963f571?auto=format&fit=crop&w=800&q=82',
    description:
      'Traditional ivory silk-blend boys kurta paired with breathable drawstring pyjama for weddings and pooja celebrations.',
    aisleLocation: "2nd Floor · Kids' Ethnic · Rack K4",
    highlights: [
      'Includes matching cotton-silk pyjama',
      'Mandarin collar with gold buttons',
      'Gift wrap available at counter',
    ],
  },

  // Festive & Winter Wear (3)
  {
    id: 'prod-18',
    slug: 'royal-checkered-festive-waistcoat-blazer',
    name: 'Royal Checkered Festive Blazer Set',
    brand: 'Shankar Formals',
    sectionSlug: 'festive-winter',
    price: 3590,
    mrp: 4990,
    unit: 'Textured Wool-Blend Tweed',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 3490, mrp: 4890, inStock: true },
      { size: 'M', price: 3590, mrp: 4990, inStock: true },
      { size: 'L', price: 3690, mrp: 5190, inStock: true },
      { size: 'XL', price: 3790, mrp: 5290, inStock: true },
      { size: 'XXL', price: 3990, mrp: 5490, inStock: true },
    ],
    inStock: true,
    trending: true,
    image:
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=82',
    description:
      'Heritage windowpane check jacket tailored for winter weddings, sangeet nights, and formal celebrations.',
    aisleLocation: '3rd Floor · Festive & Winter · Rack F1',
    highlights: [
      'Tailored notch-lapel silhouette',
      'Breathable viscose-satin lining',
      'Garment carrier bag included',
    ],
  },
  {
    id: 'prod-19',
    slug: 'ribbed-cream-merino-knit-pullover',
    name: 'Ribbed Cream Merino Knit Pullover',
    brand: 'Himalayan Loom',
    sectionSlug: 'festive-winter',
    price: 1690,
    mrp: 2290,
    unit: 'Pure Merino Wool Blend',
    variants: ['S', 'M', 'L', 'XL'],
    sizes: [
      { size: 'S', price: 1590, mrp: 2190, inStock: true },
      { size: 'M', price: 1690, mrp: 2290, inStock: true },
      { size: 'L', price: 1740, mrp: 2390, inStock: true },
      { size: 'XL', price: 1840, mrp: 2490, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1519244703995-f4e0f30006d5?auto=format&fit=crop&w=800&q=82',
    description:
      'Cozy fisherman-ribbed cream sweater knitted from itch-free merino wool blend for cool winter evenings.',
    aisleLocation: '3rd Floor · Winter Knits · Rack F3',
    highlights: [
      'Soft anti-itch merino yarn',
      'Warm ribbed cuffs and hem',
      'Retains shape after gentle wash',
    ],
  },
  {
    id: 'prod-20',
    slug: 'quilted-colourblock-winter-puffer-jacket',
    name: 'Quilted Colourblock Puffer Jacket',
    brand: 'Himalayan Loom',
    sectionSlug: 'festive-winter',
    price: 2490,
    mrp: 3490,
    unit: 'Windproof Micro-Fibre Fill',
    variants: ['S', 'M', 'L', 'XL', 'XXL'],
    sizes: [
      { size: 'S', price: 2390, mrp: 3390, inStock: true },
      { size: 'M', price: 2490, mrp: 3490, inStock: true },
      { size: 'L', price: 2590, mrp: 3590, inStock: true },
      { size: 'XL', price: 2690, mrp: 3690, inStock: true },
      { size: 'XXL', price: 2790, mrp: 3790, inStock: true },
    ],
    inStock: true,
    image:
      'https://images.unsplash.com/photo-1563452965085-2e77e5bf2607?auto=format&fit=crop&w=800&q=82',
    description:
      'Lightweight high-loft quilted puffer jacket with fleece-lined stand collar and zippered pockets.',
    aisleLocation: '3rd Floor · Winter Outerwear · Rack F5',
    highlights: [
      'Water-repellent outer shell',
      'Fleece-lined hand warmer pockets',
      'Packable lightweight insulation',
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
