import { useEffect, useRef, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  compactFallback?: boolean;
}

function optimizeImageSrc(src: string, fetchPriority: 'high' | 'low' | 'auto'): string {
  if (!src || !src.includes('unsplash.com') || !src.includes('w=')) {
    return src;
  }
  const targetWidth = fetchPriority === 'high' ? '1200' : '680';
  return src.replace(/([?&])w=\d+/, `$1w=${targetWidth}`);
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  fetchPriority = 'auto',
  compactFallback = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const retryTimerRef = useRef<number | null>(null);
  const resolvedSrc = optimizeImageSrc(src, fetchPriority);
  const activeSrc =
    retryCount > 0 && resolvedSrc
      ? `${resolvedSrc}${resolvedSrc.includes('?') ? '&' : '?'}imgRetry=${retryCount}`
      : resolvedSrc;

  useEffect(() => {
    setFailed(false);
    setRetryCount(0);
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [resolvedSrc]);

  const handleError = () => {
    if (retryCount < 1 && resolvedSrc) {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        setRetryCount((prev) => prev + 1);
      }, 350);
      return;
    }
    setFailed(true);
  };

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/60 text-slate-500 text-center ${
          compactFallback ? 'p-2' : 'p-4'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className={compactFallback ? 'w-6 h-6 text-amber-700/60' : 'w-7 h-7 text-amber-700/60 mb-2'} />
        {!compactFallback && (
          <span className="text-xs font-medium text-slate-600 line-clamp-2">
            {fallbackTitle || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      decoding={loading === 'eager' ? 'sync' : 'async'}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
