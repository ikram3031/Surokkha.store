import { Eye, Minus, Plus } from 'lucide-react'
import { fromPrice, type OfferProduct } from '@offer/data/offerProducts'
import { bn, taka } from '@offer/lib/bn'
import { ProductSlider } from './ProductMedia'
import { L } from '@offer/lib/i18n'

interface Props {
  product: OfferProduct
  qty: number
  onInc: () => void
  onDec: () => void
  onChooseOptions: () => void
  onQuickView: () => void
  /** Click on the photo: adds the product, or opens its view when it needs options / is out of stock */
  onMediaClick: () => void
  /** Above-the-fold cards fetch their primary image eagerly with high priority */
  priority?: boolean
  /** Active tier discount percentage applied to the displayed card price */
  tierDiscountPct?: number
}

export function OfferProductCard({ product, qty, onInc, onDec, onChooseOptions, onQuickView, onMediaClick, priority = false, tierDiscountPct = 0 }: Props) {
  const isVariable = !!product.variants?.length
  const shownName = product.displayName || product.name
  const basePrice = fromPrice(product)
  const displayPrice = tierDiscountPct > 0 ? Math.round(basePrice * (1 - tierDiscountPct / 100)) : basePrice
  const strikePrice = product.regularPrice && product.regularPrice > basePrice ? product.regularPrice : basePrice

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-3xl border-2 bg-white transition ${
        qty ? 'border-primary shadow-lg' : 'border-gray-200'
      }`}
    >
      <div
        className="group/media relative cursor-pointer"
        onClick={(e) => {
          // Slider arrows, dots and the Details buttons keep their own behaviour
          if ((e.target as HTMLElement).closest('button')) return
          onMediaClick()
        }}
      >
        <ProductSlider product={product} compact priority={priority} />
        {/* Hover overlay with a view icon; only the icon takes clicks so the slider arrows keep working */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-200 group-hover/media:opacity-100">
          <button
            type="button"
            onClick={onQuickView}
            aria-label={`${shownName} বিস্তারিত দেখুন`}
            className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-white text-gray-900 shadow-lg transition hover:scale-110"
          >
            <Eye className="size-6" />
          </button>
        </div>
        {product.pieces ? (
          <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            {bn(product.pieces)} {L('Pcs', 'পিস')}
          </span>
        ) : null}
        {!product.inStock && (
          <span className="absolute inset-x-0 bottom-0 bg-gray-900/70 py-1 text-center text-xs font-semibold text-white">
            {L('Out of stock', 'স্টকে নেই')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <h3 className="truncate text-sm font-semibold leading-snug sm:text-base">{shownName}</h3>
        <div className="mt-auto flex flex-col gap-2 pt-1 sm:flex-row sm:items-end sm:justify-between">
          <p className="leading-tight">
            <span className="text-base font-bold text-rose-600 sm:text-lg">{taka(displayPrice)}</span>
            {isVariable && <span className="ml-1 text-[11px] font-normal text-gray-600">{L('from', 'থেকে')}</span>}
            {strikePrice > displayPrice && (
              <s className="ml-1 text-xs font-normal text-gray-400">{taka(strikePrice)}</s>
            )}
          </p>
          {qty > 0 && !isVariable ? (
            // Already in the order: a compact stepper in the same spot as "Add"
            <div className="flex h-9 w-full shrink-0 items-center justify-between gap-1 rounded-full bg-primary p-0.5 text-primary-foreground sm:h-8 sm:w-auto">
              <button type="button" onClick={onDec} aria-label={`${product.name} ${L('decrease quantity', 'পরিমাণ কমান')}`}
                className="flex size-8 items-center justify-center rounded-full hover:bg-white/15 sm:size-7">
                <Minus className="size-3.5" />
              </button>
              <span className="min-w-4 text-center text-sm font-semibold tabular-nums">{bn(qty)}</span>
              <button type="button" onClick={onInc} aria-label={`${product.name} ${L('increase quantity', 'পরিমাণ বাড়ান')}`}
                className="flex size-8 items-center justify-center rounded-full hover:bg-white/15 sm:size-7">
                <Plus className="size-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={isVariable ? onChooseOptions : onInc}
              disabled={!product.inStock}
              aria-label={`${product.name} ${L('increase quantity', 'পরিমাণ বাড়ান')}`}
              className="flex h-9 w-full shrink-0 items-center justify-center gap-1 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40 sm:h-8 sm:w-auto"
            >
              {isVariable && qty > 0 ? bn(qty) : L('Add', 'যোগ করুন')} <Plus className="size-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
