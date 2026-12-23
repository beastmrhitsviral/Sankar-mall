export interface CateringHeadlineSplit {
  upperWords: string[];
  lowerWords: string[];
}

/**
 * Curated high-contrast Indian culinary color palette for the lower hero headline words.
 * Every color meets crisp readability over the warm dark espresso banquet backdrop.
 */
export const FOOD_WORD_COLORS = [
  '#FACC15', // Saffron Turmeric
  '#FDE68A', // Butter Naan Cream
  '#FB923C', // Tandoor Paprika
  '#4ADE80', // Fresh Mint Coriander
  '#FB7185', // Kashmiri Rose Chili
  '#FBBF24', // Mango Chutney Gold
  '#6EE7B7', // Pistachio Cardamom
  '#FDBA74', // Roasted Masala Peach
] as const;

const LOWER_START_KEYWORDS = new Set(['counters', 'counter', 'buffets', 'buffet']);

/**
 * Splits a hero headline into an upper row (with hot dishes & steam resting on top of each word)
 * and a lower row (styled word-by-word in distinct food-inspired colors, no steam/dishes).
 *
 * Examples:
 * - "Live Catering Counters & Wedding Buffets in Hours."
 *     -> upper: ["Live", "Catering"]
 *     -> lower: ["Counters", "&", "Wedding", "Buffets", "in", "Hours."]
 * - "Book live catering counters & wedding buffets in minutes."
 *     -> upper: ["Book", "live", "catering"]
 *     -> lower: ["counters", "&", "wedding", "buffets", "in", "minutes."]
 */
export function splitCateringHeadline(rawHeadline: string): CateringHeadlineSplit {
  const words = (rawHeadline || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return {
      upperWords: ['Live', 'Catering'],
      lowerWords: ['Counters', '&', 'Wedding', 'Buffets', 'in', 'Hours.'],
    };
  }

  if (words.length === 1) {
    return { upperWords: words, lowerWords: [] };
  }

  const lowerStartIdx = words.findIndex((word, idx) => {
    if (idx === 0) return false;
    const normalized = word.toLowerCase().replace(/[^a-z&]/g, '');
    return LOWER_START_KEYWORDS.has(normalized);
  });

  if (lowerStartIdx > 0) {
    return {
      upperWords: words.slice(0, lowerStartIdx),
      lowerWords: words.slice(lowerStartIdx),
    };
  }

  const ampIdx = words.findIndex((w, idx) => idx > 0 && w.includes('&'));
  if (ampIdx > 1) {
    return {
      upperWords: words.slice(0, ampIdx - 1),
      lowerWords: words.slice(ampIdx - 1),
    };
  }

  const mid = Math.max(1, Math.min(3, Math.floor(words.length / 2)));
  return {
    upperWords: words.slice(0, mid),
    lowerWords: words.slice(mid),
  };
}

/**
 * Returns a distinct food-inspired color for each word in the lower hero headline.
 * Connectors like "&" or short prepositions ("in", "of") still receive appetizing warm hues.
 */
export function getFoodWordColor(word: string, index: number): string {
  const clean = word.toLowerCase().replace(/[^a-z&]/g, '');
  if (clean === '&') return '#FFFBEB'; // Warm Cream Malai connector
  if (clean === 'counters' || clean === 'counter') return '#FACC15'; // Saffron Gold
  if (clean === 'wedding') return '#FB7185'; // Rose Marigold / Kashmiri Chili
  if (clean === 'buffets' || clean === 'buffet') return '#FB923C'; // Tandoor Tikka Coral
  if (clean === 'in') return '#FDE68A'; // Warm Butter Naan Cream
  if (clean === 'hours' || clean === 'minutes') return '#4ADE80'; // Fresh Mint Herb
  return FOOD_WORD_COLORS[index % FOOD_WORD_COLORS.length];
}
