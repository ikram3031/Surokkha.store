import React from 'react';
import { PALETTE, FONT_DISPLAY, FONT_PRODUCT, resolveImage, slideTitle, useSlideCta, isImageOnly } from './sliderShared';
import ImageOnlySlide from './ImageOnlySlide';
import { useSliderEngine } from './useSliderEngine';

const BACKDROPS = [
  `radial-gradient(60% 60% at 50% 45%, ${PALETTE.crimson} 0%, ${PALETTE.wine700} 45%, ${PALETTE.wine900} 100%)`,
  'radial-gradient(55% 70% at 70% 50%, #2B2B2E 0%, #151012 50%, #0B0708 100%)',
  `radial-gradient(60% 70% at 30% 50%, #7A1427 0%, ${PALETTE.wine700} 50%, ${PALETTE.wine900} 100%)`,
];

// Cinematic hero: full-bleed dark stage with centred copy and labelled tabs
const HeroTemplateTwo = ({ slides, settings }) => {
  const runCta = useSlideCta();
  const { index, goTo, handlers } = useSliderEngine(slides.length, settings);

  return (
    <section className="relative w-full overflow-hidden" style={{ background: PALETTE.wine900, color: PALETTE.ivory }} {...handlers}>
      <div className="relative h-[560px] sm:h-[600px] md:h-[640px]">
        {slides.map((slide, i) => {
          const image = resolveImage(slide.image);
          const active = i === index;
          return (
            <article
              key={slide._id || i}
              className="absolute inset-0 transition-opacity duration-700"
              style={{ opacity: active ? 1 : 0, visibility: active ? 'visible' : 'hidden', zIndex: active ? 1 : 0 }}
              inert={!active}
            >
              {isImageOnly(slide) ? (
                <ImageOnlySlide slide={slide} />
              ) : (
              <>
              <div className="absolute inset-0" style={{ background: BACKDROPS[i % BACKDROPS.length] }} />
              <div className="relative mx-auto grid h-full max-w-6xl grid-cols-1 items-center gap-6 px-5 pb-24 pt-10 text-center md:px-8">
                {image && (
                  <img
                    src={image}
                    alt={slide.imageAlt || slide.titleDark || 'Hero banner'}
                    onClick={() => runCta(slide.ctaLink)}
                    draggable="false"
                    loading={active ? 'eager' : 'lazy'}
                    className={`mx-auto w-[46%] max-w-[220px] rounded-2xl object-cover shadow-2xl ${slide.ctaLink ? 'cursor-pointer' : ''}`}
                    style={{ aspectRatio: '1 / 1', boxShadow: '0 30px 60px -20px rgba(0,0,0,.6)' }}
                  />
                )}
                <div>
                  {slide.badge && (
                    <p className="text-[10px] uppercase sm:text-xs" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: PALETTE.gold300 }}>
                      {slide.badge}
                    </p>
                  )}
                  <h2 className="mx-auto mt-4 max-w-3xl text-[28px] leading-[1.06] sm:text-5xl md:text-6xl" style={{ fontFamily: FONT_DISPLAY }}>
                    {slideTitle(slide)}
                  </h2>
                  {slide.subtitle && (
                    <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base" style={{ color: 'rgba(250,246,239,.8)' }}>
                      {slide.subtitle}
                    </p>
                  )}
                  <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    {slide.ctaLabel && (
                      <button
                        type="button"
                        onClick={() => runCta(slide.ctaLink)}
                        className="w-full cursor-pointer rounded-full px-8 py-3.5 text-sm font-semibold transition active:scale-95 sm:w-auto"
                        style={{ background: PALETTE.ivory, color: PALETTE.wine900 }}
                      >
                        {slide.ctaLabel}
                      </button>
                    )}
                    {slide.ctaNote && (
                      <span className="rounded-full px-6 py-3 text-sm font-semibold" style={{ boxShadow: 'inset 0 0 0 1px rgba(250,246,239,.3)' }}>
                        {slide.ctaNote}
                      </span>
                    )}
                  </div>
                  {(slide.chips || []).length > 0 && (
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                      {slide.chips.map((chip, k) => (
                        <span key={`${chip.label}-${k}`} className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold" style={{ background: 'rgba(250,246,239,.08)', color: 'rgba(250,246,239,.9)' }}>
                          <span className="h-2 w-2 rounded-full" style={{ background: chip.color || PALETTE.gold }} />
                          {chip.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {slide.footnote && <p className="mt-4 text-xs" style={{ color: 'rgba(250,246,239,.55)' }}>{slide.footnote}</p>}
                </div>
              </div>
              </>
              )}
            </article>
          );
        })}

        {slides.length > 1 && settings.showDots && (
          <div className="absolute inset-x-0 bottom-0 z-10" style={{ borderTop: '1px solid rgba(250,246,239,.12)', background: 'rgba(34,5,11,.5)', backdropFilter: 'blur(8px)' }}>
            <div className="mx-auto grid max-w-6xl" style={{ gridTemplateColumns: `repeat(${Math.min(slides.length, 4)}, minmax(0, 1fr))` }}>
              {slides.slice(0, 4).map((slide, i) => (
                <button
                  key={slide._id || i}
                  type="button"
                  onClick={() => goTo(i)}
                  className="cursor-pointer px-4 py-3.5 text-left sm:px-6 sm:py-5"
                  style={{ borderRight: i < Math.min(slides.length, 4) - 1 ? '1px solid rgba(250,246,239,.12)' : 'none', borderTop: i === index ? `2px solid ${PALETTE.gold}` : '2px solid transparent' }}
                >
                  <span className="block text-[10px] uppercase" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: i === index ? PALETTE.gold300 : 'rgba(250,246,239,.45)' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="mt-1 block truncate text-xs font-semibold sm:text-sm" style={{ color: i === index ? PALETTE.ivory : 'rgba(250,246,239,.55)' }}>
                    {slide.badge || slideTitle(slide) || `Slide ${i + 1}`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroTemplateTwo;
