import React from 'react';
import { PALETTE, FONT_DISPLAY, FONT_PRODUCT, resolveImage, useSlideCta, isImageOnly } from './sliderShared';
import ImageOnlySlide from './ImageOnlySlide';
import { useSliderEngine } from './useSliderEngine';

const CARD_THEMES = [
  { bg: PALETTE.wine, text: PALETTE.ivory, accent: PALETTE.gold300, cta: PALETTE.ivory, ctaText: PALETTE.wine900, panel: 'rgba(54,8,18,.6)' },
  { bg: PALETTE.ivory200, text: PALETTE.wine900, accent: PALETTE.crimson, cta: PALETTE.wine, ctaText: PALETTE.ivory, panel: 'rgba(201,164,106,.35)' },
  { bg: PALETTE.ink, text: PALETTE.ivory, accent: PALETTE.gold, cta: PALETTE.gold, ctaText: PALETTE.ink, panel: 'rgba(255,255,255,.06)' },
  { bg: PALETTE.crimson, text: PALETTE.ivory, accent: PALETTE.gold300, cta: PALETTE.ivory, ctaText: PALETTE.wine900, panel: 'rgba(0,0,0,.15)' },
];

// Peek carousel hero: wide cards slide sideways while the next card peeks in
const HeroTemplateThree = ({ slides, settings }) => {
  const runCta = useSlideCta();
  const { index, goTo, next, prev, handlers } = useSliderEngine(slides.length, settings);

  return (
    <section className="w-full overflow-hidden px-3 py-6 sm:px-6 sm:py-10" style={{ background: PALETTE.ivory }} {...handlers}>
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl md:text-4xl" style={{ fontFamily: FONT_DISPLAY, color: PALETTE.wine900 }}>
            This week at Surokkha
          </h2>
          {slides.length > 1 && settings.showArrows && (
            <div className="flex gap-2">
              <button type="button" onClick={prev} aria-label="Previous slide" className="h-11 w-11 cursor-pointer rounded-full text-xl" style={{ color: PALETTE.wine, boxShadow: 'inset 0 0 0 1px rgba(91,14,30,.25)' }}>
                ‹
              </button>
              <button type="button" onClick={next} aria-label="Next slide" className="h-11 w-11 cursor-pointer rounded-full text-xl" style={{ background: PALETTE.wine, color: PALETTE.ivory }}>
                ›
              </button>
            </div>
          )}
        </div>

        <div className="overflow-visible">
          <div
            className="flex gap-4"
            style={{
              transform: `translateX(calc(${-index} * (var(--card-w) + 1rem)))`,
              transition: `transform ${settings.transitionMs}ms cubic-bezier(.2,.7,.2,1)`,
              '--card-w': '88%',
            }}
          >
            {slides.map((slide, i) => {
              const theme = CARD_THEMES[i % CARD_THEMES.length];
              const image = resolveImage(slide.image);
              const active = i === index;
              return (
                <article
                  key={slide._id || i}
                  className="relative h-[420px] shrink-0 overflow-hidden rounded-[24px] transition-opacity duration-500 sm:h-[460px] md:w-[78%]"
                  style={{ width: '88%', background: theme.bg, color: theme.text, opacity: active ? 1 : 0.45 }}
                >
                  {isImageOnly(slide) ? (
                    <ImageOnlySlide slide={slide} />
                  ) : (
                  <div className="grid h-full md:grid-cols-[1.1fr_1fr]">
                    <div className="flex flex-col justify-between p-6 sm:p-10 md:p-12">
                      {slide.badge && (
                        <span className="text-[10px] uppercase sm:text-xs" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: theme.accent }}>
                          {slide.badge}
                        </span>
                      )}
                      <div>
                        <h3 className="text-[26px] leading-[1.06] sm:text-4xl md:text-5xl" style={{ fontFamily: FONT_DISPLAY }}>
                          {slide.titleDark} {slide.titleAccent}
                        </h3>
                        {slide.subtitle && (
                          <p className="mt-3 max-w-sm text-sm sm:text-base" style={{ opacity: 0.8 }}>
                            {slide.subtitle}
                          </p>
                        )}
                        <div className="mt-6 flex flex-wrap items-center gap-4">
                          {slide.ctaLabel && (
                            <button
                              type="button"
                              onClick={() => runCta(slide.ctaLink)}
                              className="cursor-pointer rounded-full px-6 py-3 text-sm font-semibold transition active:scale-95"
                              style={{ background: theme.cta, color: theme.ctaText }}
                            >
                              {slide.ctaLabel}
                            </button>
                          )}
                          {slide.ctaNote && (
                            <span className="text-base font-semibold" style={{ fontFamily: FONT_PRODUCT }}>
                              {slide.ctaNote}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="hidden items-center justify-center md:flex" style={{ background: theme.panel }}>
                      {image && (
                        <img
                          src={image}
                          alt={slide.imageAlt || slide.titleDark || 'Hero banner'}
                          onClick={() => runCta(slide.ctaLink)}
                          draggable="false"
                          loading={active ? 'eager' : 'lazy'}
                          className={`w-[70%] max-w-[260px] rounded-2xl object-cover shadow-2xl ${slide.ctaLink ? 'cursor-pointer' : ''}`}
                          style={{ aspectRatio: '1 / 1' }}
                        />
                      )}
                    </div>
                  </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {slides.length > 1 && settings.showDots && (
          <div className="mt-6 flex gap-2">
            {slides.map((slide, i) => (
              <button
                key={slide._id || i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="h-1.5 w-8 cursor-pointer rounded-full"
                style={{ background: i === index ? PALETTE.wine : 'rgba(91,14,30,.18)' }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default HeroTemplateThree;
