import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ProductArtIcon } from '@flashSale/components/icons/ArtIcons'
import type { OfferProduct } from '@flashSale/data/offerProducts'
import { L } from '@flashSale/lib/i18n'

/** Slides for a product: its photos, or the drawn art when the API has none */
function slidesOf(p: OfferProduct): ({ src: string } | { c1: string; c2: string })[] {
  return p.images.length ? p.images.map((src) => ({ src })) : [{ c1: p.c1, c2: p.c2 }]
}

/** Swipeable image slider (CSS scroll-snap) with arrows and dots */
export function ProductSlider({ product, compact = false, priority = false }: { product: OfferProduct; compact?: boolean; priority?: boolean }) {
  const slides = slidesOf(product)
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [galleryReady, setGalleryReady] = useState(!compact)

  const go = (i: number) => {
    setGalleryReady(true)
    const el = ref.current
    if (!el) return
    el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' })
  }

  return (
    <div
      className="relative"
      onPointerEnter={() => { if (!galleryReady) setGalleryReady(true) }}
      onTouchStart={() => { if (!galleryReady) setGalleryReady(true) }}
    >
      <div
        ref={ref}
        onScroll={(e) => {
          if (!galleryReady) setGalleryReady(true)
          setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }}
        className={`flex aspect-square snap-x snap-mandatory overflow-x-auto bg-white ${compact ? '' : 'rounded-2xl'} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
      >
        {slides.map((s, i) => (
          <div key={i} className="flex w-full shrink-0 snap-center items-center justify-center">
            {'src' in s ? (
              i === 0 || galleryReady ? (
                <img
                  src={s.src}
                  alt={`${product.name} ${i + 1}`}
                  loading={i === 0 && priority ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 && priority ? 'high' : 'auto'}
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="h-full w-full bg-gray-100" />
              )
            ) : (
              <div className="h-3/5 w-3/5">
                <ProductArtIcon art={product.art} c1={s.c1} c2={s.c2} />
              </div>
            )}
          </div>
        ))}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(Math.max(0, index - 1))}
            aria-label={L('Previous image', 'à¦†à¦—à§‡à¦° à¦›à¦¬à¦¿')}
            className={`absolute left-2 top-1/2 hidden ${compact ? 'size-7' : 'size-9'} -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow sm:flex`}
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => go(Math.min(slides.length - 1, index + 1))}
            aria-label={L('Next image', 'à¦ªà¦°à§‡à¦° à¦›à¦¬à¦¿')}
            className={`absolute right-2 top-1/2 hidden ${compact ? 'size-7' : 'size-9'} -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow sm:flex`}
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`${L('Image', 'à¦›à¦¬à¦¿')} ${i + 1}`}
                className={`h-2 rounded-full transition-all ${i === index ? 'w-5 bg-primary' : 'w-2 bg-primary/30'}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
