import React from 'react';
import { PALETTE, FONT_DISPLAY, FONT_PRODUCT, resolveImage, slideTitle, useSlideCta, isImageOnly } from './sliderShared';
import ImageOnlySlide from './ImageOnlySlide';
import { useSliderEngine } from './useSliderEngine';

// Side index hero: a dark table of contents on the left, the product stage on the right
const HeroTemplateFour = ({ slides, settings }) => {
  const runCta = useSlideCta();
  const { index, goTo, handlers } = useSliderEngine(slides.length, settings);

  return (
    <section className="w-full px-3 py-5 sm:px-6 sm:py-8" style={{ background: PALETTE.ivory }} {...handlers}>
      <div className="mx-auto max-w-7xl overflow-hidden rounded-[24px] sm:rounded-[28px]" style={{ boxShadow: 'inset 0 0 0 1px rgba(26,14,16,.06)' }}>
        <div className="grid md:grid-cols-[300px_1fr]">
          <aside className="order-2 flex flex-col justify-between p-6 sm:p-8 md:order-1" style={{ background: PALETTE.wine900, color: PALETTE.ivory }}>
            <div className="hidden md:block">
              <div className="text-2xl" style={{ fontFamily: FONT_DISPLAY }}>Surokkha</div>
              <p className="mt-2 text-sm" style={{ color: 'rgba(250,246,239,.6)' }}>Care, delivered quietly.</p>
            </div>
            <ol className="space-y-1 md:mt-8">
              {slides.map((slide, i) => (
                <li key={slide._id || i}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    className="w-full cursor-pointer py-3.5 text-left"
                    style={{ borderBottom: '1px solid rgba(250,246,239,.12)' }}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="text-[11px]" style={{ fontFamily: FONT_PRODUCT, color: i === index ? PALETTE.gold : 'rgba(250,246,239,.4)' }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate text-lg" style={{ fontFamily: FONT_DISPLAY, color: i === index ? PALETTE.ivory : 'rgba(250,246,239,.55)' }}>
                        {slide.badge || slideTitle(slide) || `Slide ${i + 1}`}
                      </span>
                    </div>
                    <span className="mt-3 block h-px" style={{ background: i === index ? PALETTE.gold : 'rgba(250,246,239,.1)' }} />
                  </button>
                </li>
              ))}
            </ol>
            <p className="hidden text-xs md:block" style={{ fontFamily: FONT_PRODUCT, color: 'rgba(250,246,239,.5)' }}>
              Cash on delivery · Nationwide
            </p>
          </aside>

          <div className="relative order-1 h-[560px] md:order-2 md:h-[560px]" style={{ background: PALETTE.ivory100 }}>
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
                  <div className="flex h-full flex-col items-center justify-center gap-6 px-6 py-8 sm:px-10 md:flex-row md:gap-10 md:px-14">
                    {image && (
                      <div className="relative shrink-0">
                        <div className="absolute -inset-8 rounded-full blur-2xl" style={{ background: 'rgba(155,27,48,.12)' }} />
                        <img
                          src={image}
                          alt={slide.imageAlt || slide.titleDark || 'Hero banner'}
                          onClick={() => runCta(slide.ctaLink)}
                          draggable="false"
                          loading={active ? 'eager' : 'lazy'}
                          className={`relative w-[200px] rounded-2xl object-cover shadow-2xl sm:w-[240px] ${slide.ctaLink ? 'cursor-pointer' : ''}`}
                          style={{ aspectRatio: '1 / 1' }}
                        />
                      </div>
                    )}
                    <div className="max-w-sm text-center md:text-left">
                      {slide.badge && (
                        <p className="text-[10px] uppercase sm:text-xs" style={{ fontFamily: FONT_PRODUCT, letterSpacing: '0.28em', color: PALETTE.crimson }}>
                          {slide.badge}
                        </p>
                      )}
                      <h2 className="mt-3 text-[24px] leading-tight sm:text-3xl md:text-4xl" style={{ fontFamily: FONT_DISPLAY, color: PALETTE.wine900 }}>
                        {slideTitle(slide)}
                      </h2>
                      {slide.subtitle && (
                        <p className="mt-3 text-sm sm:text-base" style={{ color: 'rgba(26,14,16,.75)' }}>
                          {slide.subtitle}
                        </p>
                      )}
                      {(slide.chips || []).length > 0 && (
                        <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
                          {slide.chips.map((chip, k) => (
                            <span key={`${chip.label}-${k}`} className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold" style={{ background: PALETTE.ivory, color: PALETTE.wine, boxShadow: 'inset 0 0 0 1px rgba(91,14,30,.12)' }}>
                              <span className="h-2 w-2 rounded-full" style={{ background: chip.color || PALETTE.crimson }} />
                              {chip.label}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-6 flex flex-col items-center gap-3 md:flex-row">
                        {slide.ctaLabel && (
                          <button
                            type="button"
                            onClick={() => runCta(slide.ctaLink)}
                            className="w-full cursor-pointer rounded-full px-6 py-3 text-sm font-semibold transition active:scale-95 md:w-auto"
                            style={{ background: PALETTE.wine, color: PALETTE.ivory }}
                          >
                            {slide.ctaLabel}
                          </button>
                        )}
                        {slide.ctaNote && (
                          <span className="text-sm font-semibold" style={{ color: PALETTE.wine }}>{slide.ctaNote}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroTemplateFour;
