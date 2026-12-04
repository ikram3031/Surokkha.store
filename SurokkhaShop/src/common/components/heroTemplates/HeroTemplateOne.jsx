import React from 'react';
import { PALETTE, FONT_DISPLAY, FONT_PRODUCT, resolveImage, useSlideCta, isImageOnly } from './sliderShared';
import ImageOnlySlide from './ImageOnlySlide';
import { useSliderEngine } from './useSliderEngine';

// Editorial split hero: ivory stage on the left, arch-framed product on the right
const HeroTemplateOne = ({ slides, settings }) => {
  const runCta = useSlideCta();
  const { index, goTo, next, prev, handlers } = useSliderEngine(slides.length, settings);

  return (
    <section className="w-full px-3 sm:px-6 py-5 sm:py-8" style={{ background: PALETTE.ivory }} {...handlers}>
      <div
        className="relative mx-auto max-w-7xl overflow-hidden rounded-[24px] sm:rounded-[28px]"
        style={{ background: PALETTE.ivory100, boxShadow: 'inset 0 0 0 1px rgba(26,14,16,.06)' }}
      >
        <div className="relative h-[560px] sm:h-[520px] md:h-[560px]">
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
                <div className="grid h-full md:grid-cols-2">
                  <div className="flex flex-col justify-center px-6 pt-8 sm:px-10 md:px-14 md:pt-0">
                    {slide.badge && (
                      <p className="text-[10px] sm:text-xs uppercase" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: PALETTE.crimson }}>
                        {slide.badge}
                      </p>
                    )}
                    <h2
                      className="mt-4 text-[26px] leading-[1.08] sm:text-4xl md:text-5xl"
                      style={{ fontFamily: FONT_DISPLAY, color: PALETTE.wine900 }}
                    >
                      {slide.titleDark && <span>{slide.titleDark} </span>}
                      {slide.titleAccent && <span style={{ color: PALETTE.crimson }}>{slide.titleAccent}</span>}
                    </h2>
                    {slide.subtitle && (
                      <p className="mt-4 max-w-md text-sm leading-relaxed sm:text-base" style={{ color: 'rgba(26,14,16,.75)' }}>
                        {slide.subtitle}
                      </p>
                    )}
                    {(slide.tagline || []).length > 0 && (
                      <p className="mt-3 flex flex-wrap items-center gap-2 text-[11px] uppercase" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.2em', color: 'rgba(26,14,16,.6)' }}>
                        {slide.tagline.map((word, k) => (
                          <React.Fragment key={`${word}-${k}`}>
                            {k > 0 && <span className="h-1 w-1 rounded-full" style={{ background: PALETTE.crimson }} />}
                            <span>{word}</span>
                          </React.Fragment>
                        ))}
                      </p>
                    )}
                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      {slide.ctaLabel && (
                        <button
                          type="button"
                          onClick={() => runCta(slide.ctaLink)}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition active:scale-95"
                          style={{ background: PALETTE.wine, color: PALETTE.ivory }}
                        >
                          <span>{slide.ctaLabel}</span>
                          <span aria-hidden>→</span>
                        </button>
                      )}
                      {slide.ctaNote && (
                        <span className="text-sm font-semibold" style={{ color: PALETTE.wine }}>
                          {slide.ctaNote}
                        </span>
                      )}
                    </div>
                    {(slide.chips || []).length > 0 && (
                      <div className="mt-6 flex flex-wrap gap-2">
                        {slide.chips.map((chip, k) => (
                          <span
                            key={`${chip.label}-${k}`}
                            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold sm:text-xs"
                            style={{ background: PALETTE.ivory, color: PALETTE.wine, boxShadow: 'inset 0 0 0 1px rgba(91,14,30,.15)' }}
                          >
                            <span className="h-2 w-2 rounded-full" style={{ background: chip.color || PALETTE.crimson }} />
                            {chip.label}
                          </span>
                        ))}
                      </div>
                    )}
                    {slide.footnote && <p className="mt-5 text-xs" style={{ color: 'rgba(26,14,16,.5)' }}>{slide.footnote}</p>}
                  </div>

                  <div className="relative flex items-end justify-center">
                    <div
                      className="absolute bottom-0 h-[86%] w-[78%] rounded-t-full"
                      style={{ background: `linear-gradient(to bottom, ${PALETTE.wine}, ${PALETTE.wine900})` }}
                    />
                    {image && (
                      <img
                        src={image}
                        alt={slide.imageAlt || slide.titleDark || 'Hero banner'}
                        onClick={() => runCta(slide.ctaLink)}
                        draggable="false"
                        loading={active ? 'eager' : 'lazy'}
                        className={`relative mb-10 w-[62%] max-w-[300px] rounded-2xl object-cover shadow-2xl md:mb-16 ${slide.ctaLink ? 'cursor-pointer' : ''}`}
                        style={{ aspectRatio: '1 / 1' }}
                      />
                    )}
                  </div>
                </div>
                )}
              </article>
            );
          })}

          {slides.length > 1 && settings.showDots && (
            <div className="absolute bottom-5 left-6 z-10 flex gap-3 sm:left-10 md:left-14">
              {slides.map((slide, i) => (
                <button
                  key={slide._id || i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className="w-12 cursor-pointer text-left sm:w-16"
                >
                  <span className="mb-1.5 block text-[11px]" style={{ fontFamily: FONT_PRODUCT, color: i === index ? PALETTE.wine : 'rgba(26,14,16,.45)' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="block h-[2px]" style={{ background: i === index ? PALETTE.wine : 'rgba(26,14,16,.12)' }} />
                </button>
              ))}
            </div>
          )}

          {slides.length > 1 && settings.showArrows && (
            <div className="absolute right-5 top-5 z-10 hidden gap-2 md:flex">
              <button type="button" onClick={prev} aria-label="Previous slide" className="h-11 w-11 cursor-pointer rounded-full text-xl" style={{ background: 'rgba(250,246,239,.85)', color: PALETTE.wine }}>
                ‹
              </button>
              <button type="button" onClick={next} aria-label="Next slide" className="h-11 w-11 cursor-pointer rounded-full text-xl" style={{ background: 'rgba(250,246,239,.85)', color: PALETTE.wine }}>
                ›
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroTemplateOne;
