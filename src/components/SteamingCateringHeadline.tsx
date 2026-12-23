import { memo, useId, useMemo } from 'react';
import { getFoodWordColor, splitCateringHeadline } from '../lib/cateringHeadline';

type DishKind = 'handi' | 'tandoor' | 'chafing' | 'dosa';

const DISH_SEQUENCE: DishKind[] = ['handi', 'tandoor', 'chafing', 'dosa'];

/**
 * Zero-lag GPU-composited steam wisps using pre-feathered soft SVG ribbons.
 * Animates strictly transform: translate3d(...) scale3d(...) and opacity — zero filter blur animations.
 */
export const SteamPlume = memo(function SteamPlume({
  variant = 'mini',
  delayOffset = 0,
  className = '',
}: {
  variant?: 'mini' | 'hero';
  delayOffset?: number;
  className?: string;
}) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const softGradId = `steam-soft-${safeId}`;
  const warmGradId = `steam-warm-${safeId}`;
  const isHero = variant === 'hero';
  const w = isHero ? 104 : 44;
  const h = isHero ? 104 : 34;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none inline-block overflow-visible ${className}`}
      style={{ width: w, height: h }}
    >
      <svg
        width={w}
        height={h}
        viewBox="0 0 60 60"
        fill="none"
        className="w-full h-full overflow-visible"
      >
        <path
          d="M21 52 C14 42, 26 32, 18 20 C13 12, 20 6, 17 2"
          stroke={`url(#${softGradId})`}
          strokeWidth={isHero ? 3.8 : 4.2}
          strokeLinecap="round"
          className="catering-steam-wisp catering-steam-wisp-a"
          style={{ animationDelay: `${delayOffset - 0.15}s` }}
        />
        <path
          d="M31 54 C38 42, 26 31, 35 19 C39 11, 32 6, 36 1"
          stroke={`url(#${warmGradId})`}
          strokeWidth={isHero ? 4.3 : 4.6}
          strokeLinecap="round"
          className="catering-steam-wisp catering-steam-wisp-b"
          style={{ animationDelay: `${delayOffset - 1.15}s` }}
        />
        <path
          d="M41 52 C35 41, 46 31, 39 19 C35 11, 42 6, 39 2"
          stroke={`url(#${softGradId})`}
          strokeWidth={isHero ? 3.4 : 3.8}
          strokeLinecap="round"
          className="catering-steam-wisp catering-steam-wisp-c"
          style={{ animationDelay: `${delayOffset - 2.15}s` }}
        />
        <defs>
          <linearGradient id={softGradId} x1="0" y1="54" x2="0" y2="2" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF7ED" stopOpacity="0.12" />
            <stop offset="38%" stopColor="#FFFBEB" stopOpacity={isHero ? '0.68' : '0.88'} />
            <stop offset="75%" stopColor="#FED7AA" stopOpacity={isHero ? '0.36' : '0.52'} />
            <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={warmGradId} x1="0" y1="54" x2="0" y2="1" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.1" />
            <stop offset="34%" stopColor="#FFFFFF" stopOpacity={isHero ? '0.72' : '0.92'} />
            <stop offset="74%" stopColor="#FDE68A" stopOpacity={isHero ? '0.34' : '0.5'} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
});

const MiniCateringDish = memo(function MiniCateringDish({
  kind,
  idx,
}: {
  kind: DishKind;
  idx: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none select-none absolute left-1/2 -translate-x-1/2 bottom-[78%] sm:bottom-[80%] flex flex-col items-center z-10"
    >
      {/* Rising hot steam directly above the dish */}
      <SteamPlume variant="mini" delayOffset={-idx * 0.65} className="-mb-3" />

      {/* Crisp flat-bottomed catering dish resting directly on the word's head */}
      <svg
        width="46"
        height="26"
        viewBox="0 0 46 26"
        fill="none"
        className="w-[1.08em] h-auto max-w-[56px] min-w-[30px] drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]"
      >
        {kind === 'handi' && (
          <>
            {/* Saffron Biryani Mound */}
            <ellipse cx="23" cy="12.5" rx="13.5" ry="5.5" fill="#F59E0B" />
            <ellipse cx="21" cy="11.5" rx="8.5" ry="3.2" fill="#FDE047" />
            <circle cx="17" cy="11.5" r="1.2" fill="#78350F" />
            <circle cx="26.5" cy="11.2" r="1.1" fill="#78350F" />
            <circle cx="22.5" cy="10.2" r="1" fill="#BE123C" />
            {/* Fresh Mint Leaves */}
            <path d="M23 9.5 C20.5 6.8, 17 7.8, 18.2 10 C19.8 10.6, 22 10.2, 23 9.5Z" fill="#22C55E" />
            <path d="M23 9.5 C25.5 6.8, 29 7.8, 27.8 10 C26.2 10.6, 24 10.2, 23 9.5Z" fill="#4ADE80" />
            {/* Brass Ladle Handle */}
            <path d="M29 11 L37 4" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="37.5" cy="3.8" r="1.6" fill="#FDE68A" />
            {/* Hammered Copper Handi Body */}
            <path
              d="M7.5 13 C7.5 21.5, 13.5 24.5, 23 24.5 C32.5 24.5, 38.5 21.5, 38.5 13 Z"
              fill="url(#copper-handi)"
            />
            {/* Decorative Gold Rim */}
            <rect x="6.5" y="12" width="33" height="2.6" rx="1.3" fill="#FBBF24" />
            <rect x="11" y="18.2" width="24" height="1.4" rx="0.7" fill="#FDE68A" opacity="0.65" />
            {/* Side Handles */}
            <path d="M7.5 15.5 C4.2 15.5, 4.2 19, 8 19" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M38.5 15.5 C41.8 15.5, 41.8 19, 38 19" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
            <defs>
              <linearGradient id="copper-handi" x1="7.5" y1="13" x2="38.5" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B45309" />
                <stop offset="45%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </linearGradient>
            </defs>
          </>
        )}

        {kind === 'tandoor' && (
          <>
            {/* Skewered Tikka & Kebab */}
            <line x1="5" y1="13" x2="41" y2="10" stroke="#E2E8F0" strokeWidth="1.7" strokeLinecap="round" />
            <rect x="10" y="9" width="5.5" height="6" rx="2" fill="#EA580C" />
            <rect x="16.5" y="8.2" width="4.5" height="6" rx="1.5" fill="#22C55E" />
            <rect x="22" y="7.8" width="5.8" height="6" rx="2" fill="#F97316" />
            <rect x="28.8" y="7.5" width="4.2" height="5.5" rx="1.4" fill="#DC2626" />
            <rect x="33.8" y="7.2" width="4.8" height="5.2" rx="1.8" fill="#F59E0B" />
            {/* Second Grill Skewer */}
            <line x1="6" y1="17" x2="40" y2="14" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="12" y="13.5" width="11" height="3.8" rx="1.9" fill="#B45309" />
            <rect x="24.5" y="12.5" width="10.5" height="3.8" rx="1.9" fill="#D97706" />
            {/* Brass Platter Base */}
            <path d="M4 19.5 H42 L39 24.2 H7 Z" fill="url(#brass-tray)" />
            <rect x="15" y="17.8" width="16" height="1.8" rx="0.9" fill="#FDE047" opacity="0.55" />
            <defs>
              <linearGradient id="brass-tray" x1="4" y1="19" x2="42" y2="24.5" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#92400E" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
            </defs>
          </>
        )}

        {kind === 'chafing' && (
          <>
            {/* Tilted Gold Dome Lid */}
            <path d="M12 13 C12 6.8, 34 6.8, 34 13 Z" fill="url(#gold-dome)" />
            <circle cx="23" cy="5.5" r="2.1" fill="#FDE047" />
            {/* Rich Curry Glow */}
            <ellipse cx="23" cy="14" rx="13.5" ry="2.8" fill="#FB923C" />
            {/* Chafing Pan Body */}
            <rect x="7" y="14" width="32" height="5.5" rx="2.2" fill="#D97706" />
            <rect x="9" y="15" width="28" height="1.5" rx="0.75" fill="#FEF3C7" opacity="0.65" />
            {/* Pedestal Stand */}
            <path d="M12 19.5 H16 L15 24.2 H11 Z" fill="#92400E" />
            <path d="M30 19.5 H34 L35 24.2 H31 Z" fill="#92400E" />
            <rect x="8.5" y="23.4" width="29" height="1.8" rx="0.9" fill="#FBBF24" />
            {/* Warm Tealight Flame */}
            <path d="M23 20.5 C21.2 22.3, 21.8 23.8, 23 23.8 C24.2 23.8, 24.8 22.3, 23 20.5Z" fill="#F97316" />
            <defs>
              <linearGradient id="gold-dome" x1="12" y1="6" x2="34" y2="14" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="45%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
          </>
        )}

        {kind === 'dosa' && (
          <>
            {/* Crispy Golden Masala Dosa Cone */}
            <path d="M7 20 L25 8.5 C28 7, 32 10.5, 30 13.5 L12 22.2 Z" fill="url(#dosa-gold)" />
            <path d="M11 19 L25 10" stroke="#92400E" strokeWidth="1" opacity="0.45" />
            {/* Chutney Katori Bowls */}
            <path d="M26 17.5 C26 21, 32.5 21, 32.5 17.5 Z" fill="#B45309" />
            <ellipse cx="29.25" cy="17.5" rx="3.2" ry="1.3" fill="#4ADE80" />
            <path d="M33.5 17.5 C33.5 21, 40 21, 40 17.5 Z" fill="#B45309" />
            <ellipse cx="36.75" cy="17.5" rx="3.2" ry="1.3" fill="#FB7185" />
            {/* Brass Serving Thali Base */}
            <rect x="4" y="21" width="38" height="3.2" rx="1.6" fill="#F59E0B" />
            <rect x="7" y="21.6" width="32" height="1" rx="0.5" fill="#FEF9C3" opacity="0.65" />
            <defs>
              <linearGradient id="dosa-gold" x1="7" y1="9" x2="31" y2="21" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="55%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
          </>
        )}
      </svg>
    </span>
  );
});

export function SteamingCateringHeadline({ headline }: { headline: string }) {
  const { upperWords, lowerWords } = useMemo(
    () => splitCateringHeadline(headline),
    [headline]
  );

  return (
    <h1 className="font-display text-[2.15rem] sm:text-5xl lg:text-[3.85rem] font-extrabold leading-[1.12] tracking-[-0.025em] text-center [text-wrap:balance] pt-10 sm:pt-12">
      {/* Upper Bold Words ONLY — each with a steaming hot catering dish touching its top edge */}
      <span className="flex flex-wrap items-end justify-center gap-x-[0.34em] gap-y-12 text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.8)]">
        {upperWords.map((word, idx) => (
          <span
            key={`upper-${idx}-${word}`}
            className="relative inline-block whitespace-nowrap"
          >
            <MiniCateringDish
              kind={DISH_SEQUENCE[idx % DISH_SEQUENCE.length]}
              idx={idx}
            />
            <span className="relative z-0">{word}</span>
          </span>
        ))}
      </span>

      {/* Lower Bold Words — distinct appetizing food-inspired colors, NO food items or steam */}
      {lowerWords.length > 0 && (
        <span className="mt-2 sm:mt-3 flex flex-wrap items-baseline justify-center gap-x-[0.28em] gap-y-1">
          {lowerWords.map((word, idx) => (
            <span
              key={`lower-${idx}-${word}`}
              style={{ color: getFoodWordColor(word, idx) }}
              className="inline-block whitespace-nowrap drop-shadow-[0_4px_20px_rgba(0,0,0,0.88)]"
            >
              {word}
            </span>
          ))}
        </span>
      )}
    </h1>
  );
}
