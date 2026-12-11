import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { resolveMediaUrl } from '../../services/api';
import { PageView } from '../../types';

const DEFAULT_SLIDES = [
  {
    badge: 'NEW ARRIVALS 2026',
    title: 'Style Meets Everyday Essentials',
    subtitle:
      'Discover unique bags, wallets, keychains and t-shirts crafted for your lifestyle with effortless modern minimalism.',
    image:
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1600&q=80',
    ctaText: 'Shop Now',
    ctaLink: 'shop',
  },
  {
    badge: 'DIGITAL CRAFTSMANSHIP',
    title: 'Precision Design For Modern Living',
    subtitle:
      'Engineered with immaculate aesthetic balance, tactile materials, and forward-thinking digital commerce experiences.',
    image:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1600&q=80',
    ctaText: 'Shop Now',
    ctaLink: 'shop',
  },
  {
    badge: 'CURATED COLLECTION',
    title: 'Elevated Everyday Carry',
    subtitle:
      'Explore our signature bags, wallets, keychains, and streetwear essentials crafted for daily comfort.',
    image:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80',
    ctaText: 'Shop Now',
    ctaLink: 'shop',
  },
];

const VALID_PAGES: PageView[] = [
  'home',
  'shop',
  'product-details',
  'offers',
  'contact',
  'wishlist',
  'checkout',
  'profile',
];

// Renders the full-bleed homepage hero carousel driven by tenant SiteConfig slides
export const HeroSlider: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const slidesData =
    siteConfig.slides && siteConfig.slides.length > 0 ? siteConfig.slides : DEFAULT_SLIDES;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const navigateTo = useStore((state) => state.navigateTo);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setCurrentIndex((prev) => (prev >= slidesData.length ? 0 : prev));
  }, [slidesData.length]);

  useEffect(() => {
    if (slidesData.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slidesData.length);
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [slidesData.length]);

  // Restarts the slide auto-advance interval after manual navigation
  const resetTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (slidesData.length <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slidesData.length);
    }, 6000);
  };

  // Advances to the previous slide
  const handlePrev = () => {
    resetTimer();
    setCurrentIndex((prev) => (prev - 1 + slidesData.length) % slidesData.length);
  };

  // Advances to the next slide
  const handleNext = () => {
    resetTimer();
    setCurrentIndex((prev) => (prev + 1) % slidesData.length);
  };

  // Records touch start coordinate for swipe gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  // Tracks touch move coordinate for swipe gestures
  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  // Evaluates swipe direction on touch end
  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > 50) {
      handleNext();
    } else if (distance < -50) {
      handlePrev();
    }
  };

  // Navigates to an internal storefront page or opens an external CTA link
  const handleCtaClick = (ctaLink?: string) => {
    const clean = (ctaLink || 'shop').trim();
    if (/^https?:\/\//i.test(clean)) {
      window.open(clean, '_blank', 'noopener,noreferrer');
      return;
    }
    const pageCandidate = clean.replace(/^\//, '') as PageView;
    if (VALID_PAGES.includes(pageCandidate)) {
      navigateTo(pageCandidate);
      return;
    }
    navigateTo('shop');
  };

  return (
    <section
      id="hero-slider-section"
      className="relative w-full overflow-hidden bg-[var(--color-plexivia-dark)] select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-label="Homepage Hero Carousel"
    >
      <div className="relative w-full h-[480px] sm:h-[540px] md:h-[600px] lg:h-[650px]">
        {slidesData.map((slide, index) => {
          const isActive = index === currentIndex;
          const imageSrc = resolveMediaUrl(slide.image) || DEFAULT_SLIDES[0].image;
          return (
            <div
              key={index}
              className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <div className="absolute inset-0 w-full h-full">
                <img
                  src={imageSrc}
                  alt={slide.title || siteConfig.name}
                  className="w-full h-full object-cover object-center scale-105 transition-transform duration-1000 ease-out"
                />
                <div className="absolute inset-0 bg-[var(--color-plexivia-dark)]/70" />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-plexivia-dark)] via-transparent to-[var(--color-plexivia-dark)]/60" />
                <div className="absolute -top-24 -left-24 w-96 h-96 bg-[var(--color-plexivia-cyan)]/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 right-10 w-96 h-96 bg-[var(--color-plexivia-green)]/10 rounded-full blur-3xl pointer-events-none" />
              </div>

              <div className="relative h-full max-w-[1240px] mx-auto px-6 sm:px-10 lg:px-12 flex flex-col items-center justify-center">
                <div className="max-w-2xl mx-auto text-center flex flex-col items-center">
                  {slide.badge && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-plexivia-card)]/80 border border-[var(--color-plexivia-cyan)]/30 text-[var(--color-plexivia-cyan)] text-[11px] font-bold tracking-widest uppercase mb-4 sm:mb-6 backdrop-blur-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-plexivia-green)] animate-pulse" />
                      <span>{slide.badge}</span>
                    </div>
                  )}

                  <h1
                    style={{ fontFamily: 'var(--font-display)' }}
                    className="text-3xl sm:text-5xl lg:text-6xl font-black text-[var(--color-plexivia-white)] tracking-tight leading-[1.1] mb-4 sm:mb-6 text-balance"
                  >
                    {slide.title}
                  </h1>

                  {slide.subtitle && (
                    <p className="text-sm sm:text-lg text-[var(--color-plexivia-muted)] leading-relaxed mb-6 sm:mb-8 max-w-xl mx-auto font-normal">
                      {slide.subtitle}
                    </p>
                  )}

                  <div className="flex items-center justify-center">
                    <button
                      id="hero-shop-now-btn"
                      onClick={() => handleCtaClick(slide.ctaLink)}
                      className="px-8 py-3.5 rounded-full bg-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-dark)] hover:bg-[var(--color-plexivia-green)] font-bold text-sm sm:text-base transition-all duration-300 shadow-lg flex items-center gap-2 cursor-pointer transform active:scale-95"
                    >
                      <span>{slide.ctaText || 'Shop Now'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {slidesData.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--color-plexivia-surface)]/80 hover:bg-[var(--color-plexivia-cyan)] border border-[var(--color-plexivia-border)] hover:border-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-white)] hover:text-[var(--color-plexivia-dark)] flex items-center justify-center transition-all duration-300 backdrop-blur-sm group"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:-translate-x-0.5" />
            </button>

            <button
              onClick={handleNext}
              className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--color-plexivia-surface)]/80 hover:bg-[var(--color-plexivia-cyan)] border border-[var(--color-plexivia-border)] hover:border-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-white)] hover:text-[var(--color-plexivia-dark)] flex items-center justify-center transition-all duration-300 backdrop-blur-sm group"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:translate-x-0.5" />
            </button>

            <div className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
              {slidesData.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  onClick={() => {
                    resetTimer();
                    setCurrentIndex(dotIdx);
                  }}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    dotIdx === currentIndex
                      ? 'w-8 bg-[var(--color-plexivia-cyan)]'
                      : 'w-2 bg-[var(--color-plexivia-border)] hover:bg-[var(--color-plexivia-muted)]'
                  }`}
                  aria-label={`Go to slide ${dotIdx + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
