import React from 'react';
import { PALETTE, FONT_DISPLAY, FONT_PRODUCT, resolveImage, slideTitle, useSlideCta, isImageOnly } from './sliderShared';
import ImageOnlySlide from './ImageOnlySlide';
import { useSliderEngine } from './useSliderEngine';

const BACKDROPS = [
  `linear-gradient(130deg, ${PALETTE.crimson} 0%, ${PALETTE.wine} 55%, ${PALETTE.wine900} 100%)`,
  'linear-gradient(130deg, #2B2B2E 0%, #151012 60%, #0B0708 100%)',
  `linear-gradient(130deg, ${PALETTE.ivory200} 0%, #D8C4A0 100%)`,
];

// Bento hero: one rotating main slide beside two tiles built from the remaining slides
const HeroTemplateFive = ({ slides, settings }) => {
  const runCta = useSlideCta();
  const mainSlides = slides.length > 2 ? slides.slice(0, slides.length - 2) : slides;
  const tiles = slides.length > 2 ? slides.slice(-2) : [];
  const { index, goTo, next, prev, handlers } = useSliderEngine(mainSlides.length, settings);

  return (
    <section className="w-full px-3 py-5 sm:px-6 sm:py-8" style={{ background: PALETTE.ivory }} {...handlers}>
      <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-3">
        <div className="relative h-[440px] overflow-hidden rounded-[24px] lg:col-span-2 md:h-[500px]" style={{ background: PALETTE.wine, color: PALETTE.ivory }}>
          {mainSlides.map((slide, i) => {
            const image = resolveImage(slide.image);
            const active = i === index;
            const light = i % BACKDROPS.length === 2;
            return (
              <article
                key={slide._id || i}
                className="absolute inset-0 transition-opacity duration-700"
                style={{ opacity: active ? 1 : 0, visibility: active ? 'visible' : 'hidden', zIndex: active ? 1 : 0, color: light ? PALETTE.wine900 : PALETTE.ivory }}
                inert={!active}
              >
                {isImageOnly(slide) ? (
                  <ImageOnlySlide slide={slide} />
                ) : (
                <>
                <div className="absolute inset-0" style={{ background: BACKDROPS[i % BACKDROPS.length] }} />
                <div className="relative flex h-full flex-col justify-end p-6 sm:p-10">
                  {image && (
                    <img
                      src={image}
                      alt={slide.imageAlt || slide.titleDark || 'Hero banner'}
                      onClick={() => runCta(slide.ctaLink)}
                      draggable="false"
                      loading={active ? 'eager' : 'lazy'}
                      className={`absolute right-5 top-6 w-[34%] max-w-[190px] rotate-6 rounded-2xl object-cover shadow-2xl sm:right-10 sm:top-10 ${slide.ctaLink ? 'cursor-pointer' : ''}`}
                      style={{ aspectRatio: '1 / 1' }}
                    />
                  )}
                  {slide.badge && (
                    <p className="text-[10px] uppercase sm:text-xs" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: light ? PALETTE.crimson : PALETTE.gold300 }}>
                      {slide.badge}
                    </p>
                  )}
                  <h2 className="mt-3 max-w-md text-[26px] leading-[1.06] sm:text-4xl md:text-5xl" style={{ fontFamily: FONT_DISPLAY }}>
                    {slideTitle(slide)}
                  </h2>
                  {slide.subtitle && (
                    <p className="mt-3 max-w-md text-sm sm:text-base" style={{ opacity: 0.8 }}>{slide.subtitle}</p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {slide.ctaLabel && (
                      <button
                        type="button"
                        onClick={() => runCta(slide.ctaLink)}
                        className="cursor-pointer rounded-full px-6 py-3 text-sm font-semibold transition active:scale-95"
                        style={light ? { background: PALETTE.wine, color: PALETTE.ivory } : { background: PALETTE.ivory, color: PALETTE.wine900 }}
                      >
                        {slide.ctaLabel}
                      </button>
                    )}
                    {slide.ctaNote && <span className="text-sm font-semibold">{slide.ctaNote}</span>}
                  </div>
                </div>
                </>
                )}
              </article>
            );
          })}

          {mainSlides.length > 1 && (
            <div className="absolute bottom-5 right-5 z-10 flex items-center gap-3">
              {settings.showArrows && (
                <button type="button" onClick={prev} aria-label="Previous slide" className="h-10 w-10 cursor-pointer rounded-full text-lg" style={{ background: 'rgba(0,0,0,.25)', color: PALETTE.ivory }}>
                  ‹
                </button>
              )}
              {settings.showDots && (
                <div className="flex gap-1.5">
                  {mainSlides.map((slide, i) => (
                    <button
                      key={slide._id || i}
                      type="button"
                      onClick={() => goTo(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      className="h-1 w-7 cursor-pointer rounded-full"
                      style={{ background: i === index ? PALETTE.ivory : 'rgba(255,255,255,.3)' }}
                    />
                  ))}
                </div>
              )}
              {settings.showArrows && (
                <button type="button" onClick={next} aria-label="Next slide" className="h-10 w-10 cursor-pointer rounded-full text-lg" style={{ background: 'rgba(0,0,0,.25)', color: PALETTE.ivory }}>
                  ›
                </button>
              )}
            </div>
          )}
        </div>

        {tiles.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {tiles.map((slide, i) => {
              const dark = i === 1;
              const image = resolveImage(slide.image);
              return (
                <button
                  key={slide._id || `tile-${i}`}
                  type="button"
                  onClick={() => runCta(slide.ctaLink)}
                  className="relative flex min-h-[200px] cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] p-6 text-left"
                  style={dark ? { background: PALETTE.ink, color: PALETTE.ivory } : { background: PALETTE.ivory100, color: PALETTE.wine900, boxShadow: 'inset 0 0 0 1px rgba(26,14,16,.06)' }}
                >
                  {image && (
                    <img
                      src={image}
                      alt={slide.imageAlt || slide.titleDark || 'Hero tile'}
                      draggable="false"
                      loading="lazy"
                      className="absolute -bottom-6 -right-6 w-[42%] max-w-[140px] -rotate-12 rounded-xl object-cover opacity-90"
                      style={{ aspectRatio: '1 / 1' }}
                    />
                  )}
                  {slide.badge && (
                    <span className="relative text-[10px] uppercase" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: dark ? PALETTE.gold : PALETTE.crimson }}>
                      {slide.badge}
                    </span>
                  )}
                  <div className="relative max-w-[62%]">
                    <h3 className="text-2xl leading-tight" style={{ fontFamily: FONT_DISPLAY }}>{slideTitle(slide)}</h3>
                    {slide.ctaLabel && (
                      <span className="mt-2 inline-block text-sm font-semibold underline decoration-2 underline-offset-4">
                        {slide.ctaLabel} →
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroTemplateFive;
