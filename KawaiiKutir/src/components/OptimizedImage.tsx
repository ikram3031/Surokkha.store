import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ImageOff } from 'lucide-react';
import { useStore } from '../store/useStore';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  placeholderColor?: string;
  aspectRatio?: string; // e.g., "aspect-square", "aspect-[4/5]", "aspect-video"
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  placeholderColor = '#FFF5F7',
  aspectRatio = 'aspect-square',
  className = '',
  imgClassName = '',
  priority = false,
  ...props
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const startTimeRef = useRef<number>(performance.now());
  const recordImageLoadTime = useStore((s) => s.recordImageLoadTime);

  // Optimize Unsplash image URLs with webp format and optimal width
  const getOptimizedUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('images.unsplash.com')) {
      // Ensure webp, compression q=80, fit=crop
      let optimized = url;
      if (!optimized.includes('auto=format')) {
        optimized += '&auto=format';
      }
      if (!optimized.includes('q=')) {
        optimized += '&q=80';
      }
      return optimized;
    }
    return url;
  };

  const optimizedSrc = getOptimizedUrl(src);

  useEffect(() => {
    startTimeRef.current = performance.now();
    setIsLoaded(false);
    setHasError(false);
  }, [src]);

  const handleLoad = () => {
    const elapsed = performance.now() - startTimeRef.current;
    setIsLoaded(true);
    recordImageLoadTime(elapsed);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoaded(true);
  };

  return (
    <div
      className={`relative overflow-hidden ${aspectRatio} ${className}`}
      style={{ backgroundColor: placeholderColor }}
    >
      {/* Skeleton Pulse / LQIP backdrop */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-gradient-to-r from-pink-50/50 via-purple-50/50 to-pink-50/50 animate-pulse flex items-center justify-center">
          <div className="opacity-30 animate-spin text-pink-300">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      )}

      {/* Fallback View */}
      {hasError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-pink-50/80 text-pink-300 p-2 text-center">
          <ImageOff className="w-8 h-8 mb-1 opacity-70" />
          <span className="text-[11px] font-medium text-pink-400/80">Kawaii Kutir</span>
        </div>
      ) : (
        <img
          src={optimizedSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={handleLoad}
          onError={handleError}
          className={`w-full h-full object-cover transition-all duration-500 ease-out ${
            isLoaded ? 'opacity-100 blur-0' : 'opacity-0 scale-105 blur-sm'
          } ${imgClassName}`}
          {...props}
        />
      )}
    </div>
  );
};
