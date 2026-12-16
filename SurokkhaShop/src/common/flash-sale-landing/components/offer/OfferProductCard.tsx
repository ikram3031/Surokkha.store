import { ShoppingCart, Zap } from 'lucide-react'
import { fromPrice, type OfferProduct } from '@flashSale/data/offerProducts'
import { taka } from '@flashSale/lib/bn'
import { ProductSlider } from './ProductMedia'
import { L } from '@flashSale/lib/i18n'

interface Props {
  product: OfferProduct
  qty: number
  onInc: () => void
  onDec: () => void
  onOrderNow: () => void
  onChooseOptions: () => void
  onQuickView: () => void
  onMediaClick: () => void
  priority?: boolean
}

// Renders a flash-sale product card with live pricing, discount ribbon, piece pill, quick view, and order/cart actions
export const OfferProductCard = ({
  product,
  qty,
  onInc,
  onOrderNow,
  onChooseOptions,
  onQuickView,
  onMediaClick,
  priority = false,
}: Props) => {
  const isVariable = !!product.variants?.length
  const shownName = product.displayName || product.name
  const currentPrice = fromPrice(product)
  const hasDiscount = !!product.regularPrice && product.regularPrice > product.price
  const discountPct = hasDiscount
    ? Math.round(((product.regularPrice! - product.price) / product.regularPrice!) * 100)
    : 0
  const perPiecePrice = product.pieces && product.pieces > 0 ? Math.round(currentPrice / product.pieces) : 0

  return (
    <article className="surakkha-card rounded-xl p-2.5 sm:p-3 flex flex-col justify-between">
      <div
        className="aspect-square w-full rounded-xl overflow-hidden relative group cursor-pointer bg-[#15171A]"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          onMediaClick()
        }}
      >
        {hasDiscount && (
          <div className="discount-ribbon pointer-events-none absolute top-0 left-3 z-10 bg-[#048A5A] text-white font-extrabold text-xs sm:text-sm px-2.5 pt-1.5 pb-2.5 shadow-md tabular-nums">
            -{discountPct}%
          </div>
        )}

        {product.pieces ? (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 bg-gradient-to-r from-[#991B1B] to-[#B45309] border border-amber-300/60 text-white text-[10px] sm:text-xs font-bold px-2.5 py-1 rounded-full shadow-md tabular-nums">
            <span>ðŸ”¥ {product.pieces} Pcs</span>
          </div>
        ) : null}

        <div className="w-full h-full">
          <ProductSlider product={product} compact priority={priority} />
        </div>

        {perPiecePrice > 0 && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex justify-center">
            <span className="rounded-full border border-gray-300/90 bg-[#E5E7EB]/95 px-3 py-1 text-[11px] font-black text-[#A81038] shadow-md backdrop-blur-xs tabular-nums sm:text-xs">
              {taka(perPiecePrice)} / pc
            </span>
          </div>
        )}

        {!product.inStock && (
          <span className="absolute inset-x-0 bottom-0 z-20 bg-gray-900/75 py-1 text-center text-xs font-semibold text-white">
            {L('Out of stock', 'à¦¸à§à¦Ÿà¦•à§‡ à¦¨à§‡à¦‡')}
          </span>
        )}
      </div>

      <div className="pt-3 px-1 pb-1 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-[14px] sm:text-[17px] font-extrabold text-[#141112] leading-snug line-clamp-1" title={shownName}>
            {shownName}
          </h3>
          {product.desc ? <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{product.desc}</p> : null}
        </div>

        <div>
          <div className="border-t border-gray-100 my-2.5" />

          <div className="flex items-baseline gap-2.5 mb-2.5">
            <span className="text-lg sm:text-2xl font-black text-[#A81038] tabular-nums">
              {taka(currentPrice)}
            </span>
            {isVariable && <span className="text-[11px] font-normal text-gray-500">from</span>}
            {hasDiscount && (
              <s className="text-sm sm:text-base font-bold text-gray-500 line-through decoration-2 decoration-rose-500/75 tabular-nums">
                {taka(product.regularPrice!)}
              </s>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOrderNow}
              disabled={!product.inStock}
              className="flex-1 bg-[#A81038] hover:bg-[#870B2B] active:scale-[0.99] text-white font-bold text-xs sm:text-sm py-2.5 px-3 sm:px-4 rounded-xl shadow-xs transition inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Zap className="size-4 text-amber-300 fill-current shrink-0" />
              <span>à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à§à¦¨</span>
            </button>

            <button
              type="button"
              onClick={isVariable ? onChooseOptions : onInc}
              disabled={!product.inStock}
              aria-label={`${shownName} à¦•à¦¾à¦°à§à¦Ÿà§‡ à¦¯à§‹à¦— à¦•à¦°à§à¦¨`}
              title="à¦•à¦¾à¦°à§à¦Ÿà§‡ à¦¯à§‹à¦— à¦•à¦°à§à¦¨"
              className="relative w-10 sm:w-11 h-10 shrink-0 rounded-xl border border-[#A81038]/30 bg-[#FFF1F4] hover:bg-[#A81038] text-[#A81038] hover:text-white active:scale-95 flex items-center justify-center transition disabled:opacity-40"
            >
              <ShoppingCart className="size-5" />
              {qty > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#A81038] text-white text-[10px] font-bold flex items-center justify-center shadow-sm tabular-nums">
                  {qty}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
