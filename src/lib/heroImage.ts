export const HERO_IMAGE_MAX_RETRIES = 3;

export const HERO_RETRY_DELAYS_MS = [250, 750, 1600] as const;

let pinnedHeroImage: HTMLImageElement | null = null;
let pinnedHeroSrc = '';

/**
 * Returns the hero image URL for a given retry attempt (0 = canonical cached URL).
 */
export function buildHeroRetryUrl(baseUrl: string, attempt: number): string {
  const safeBase = (baseUrl || '').trim();
  if (!safeBase || attempt <= 0) return safeBase;
  const separator = safeBase.includes('?') ? '&' : '?';
  return `${safeBase}${separator}r=${attempt}`;
}

/**
 * Keeps a strong reference to a decoded HTMLImageElement so browsers preserve
 * the decoded hero bitmap across SPA route unmounts on PC, tablet, and phone.
 */
export function warmHeroImage(src: string): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  const safeSrc = (src || '').trim();
  if (!safeSrc) return;
  if (pinnedHeroImage && pinnedHeroSrc === safeSrc && pinnedHeroImage.complete && pinnedHeroImage.naturalWidth > 0) {
    return;
  }

  const img = new Image();
  img.decoding = 'sync';
  img.src = safeSrc;
  pinnedHeroImage = img;
  pinnedHeroSrc = safeSrc;

  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Allow the visible <img> retry logic to handle transient network errors.
    });
  }
}

export function isHeroImageWarmed(src: string): boolean {
  return Boolean(
    pinnedHeroImage &&
      pinnedHeroSrc === src &&
      pinnedHeroImage.complete &&
      pinnedHeroImage.naturalWidth > 0
  );
}
