import { Check, Eye, X } from 'lucide-react'
import { Button } from '@flashSale/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@flashSale/components/ui/dialog'
import { fromPrice, variantPrice, type OfferProduct } from '@flashSale/data/offerProducts'
import { bn, taka } from '@flashSale/lib/bn'
import { ProductSlider } from './ProductMedia'
import { QtyStepper } from './QtyStepper'
import { L } from '@flashSale/lib/i18n'

interface CommonProps {
  product: OfferProduct | null
  onOpenChange: (open: boolean) => void
  qtyOf: (productId: string, variantId?: string) => number
  change: (productId: string, variantId: string | undefined, delta: number) => void
}

// Renders one quantity stepper row per variant of a variable product
const VariantRows = ({ product, qtyOf, change }: Omit<CommonProps, 'onOpenChange'> & { product: OfferProduct }) => (
  <div className="space-y-2">
    {product.variants!.map((v) => {
      const q = qtyOf(product.id, v.id)
      return (
        <div
          key={v.id}
          className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-2.5 pl-4 transition ${
            q ? 'border-primary bg-rose-50' : 'border-gray-200'
          }`}
        >
          <div>
            <p className="text-base font-semibold leading-normal">{v.label}</p>
            <p className="text-sm font-semibold text-rose-600">
              {taka(variantPrice(product, v))}
              {!v.inStock && <span className="ml-2 text-xs font-normal text-gray-500">{L('Out of stock', 'à¦¸à§à¦Ÿà¦•à§‡ à¦¨à§‡à¦‡')}</span>}
            </p>
          </div>
          <div className={`w-32 ${v.inStock ? '' : 'pointer-events-none opacity-40'}`}>
            <QtyStepper
              value={q}
              onInc={() => change(product.id, v.id, 1)}
              onDec={() => change(product.id, v.id, -1)}
              label={`${product.name} ${v.label}`}
            />
          </div>
        </div>
      )
    })}
  </div>
)

// Opens the variation picker dialog for variable offer products
export const VariantDialog = ({ product, onOpenChange, qtyOf, change }: CommonProps) => (
  <Dialog open={!!product} onOpenChange={onOpenChange}>
    {product && (
      <DialogContent className="offer-font max-h-[90dvh] overflow-y-auto rounded-3xl bg-white p-5 sm:max-w-md">
        <DialogTitle className="pr-8 text-xl leading-snug text-[#141112]">{product.name}</DialogTitle>
        <DialogDescription>
          {L(`Choose your ${product.variantLabel ?? 'variation'} and quantity`, `à¦†à¦ªà¦¨à¦¾à¦° ${product.variantLabel ?? 'à¦­à§à¦¯à¦¾à¦°à¦¿à¦¯à¦¼à§‡à¦¶à¦¨'} à¦“ à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦¬à§‡à¦›à§‡ à¦¨à¦¿à¦¨`)}
        </DialogDescription>
        <div className="mt-4">
          <VariantRows product={product} qtyOf={qtyOf} change={change} />
        </div>
        <Button className="mt-4 h-11 w-full rounded-full" onClick={() => onOpenChange(false)}>
          <Check /> {L('Done', 'à¦¸à¦®à§à¦ªà¦¨à§à¦¨')}
        </Button>
      </DialogContent>
    )}
  </Dialog>
)

// Renders the strictly view-only short product details modal
export const QuickViewDialog = ({ product, onOpenChange }: Pick<CommonProps, 'product' | 'onOpenChange'>) => {
  const currentPrice = product ? fromPrice(product) : 0
  const regularPrice = product?.regularPrice
  const hasDiscount = Boolean(regularPrice && regularPrice > currentPrice)
  const discountPct = hasDiscount && regularPrice ? Math.round(((regularPrice - currentPrice) / regularPrice) * 100) : 0
  const savings = hasDiscount && regularPrice ? regularPrice - currentPrice : 0

  return (
    <Dialog
      open={!!product}
      onOpenChange={onOpenChange}
      contentClassName="w-[80vw] h-[70vh] sm:w-[70vw] sm:h-[70vh] max-w-none flex flex-col overflow-hidden"
    >
      {product && (
        <DialogContent className="offer-font relative z-20 flex h-full flex-col overflow-hidden rounded-2xl bg-white !p-0 text-[#141112]">
          <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#FFF1F4] text-[#A81038]">
                <Eye className="size-3.5" />
              </span>
              <span className="text-xs font-extrabold text-gray-700">à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¸à¦‚à¦•à§à¦·à¦¿à¦ªà§à¦¤ à¦¬à¦¿à¦¬à¦°à¦£</span>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="à¦¬à¦¨à§à¦§ à¦•à¦°à§à¦¨"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-rose-500/20 text-rose-600 transition hover:bg-rose-500/30"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            <div className="grid h-full grid-cols-1 items-center gap-3 sm:grid-cols-12 sm:gap-6">
              <div className="relative flex h-[40vh] min-h-[220px] items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-[#15171A] sm:col-span-6 sm:h-full">
                {hasDiscount && (
                  <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-[#048A5A] px-2.5 py-1 text-xs font-extrabold text-white shadow">
                    -{discountPct}% OFF
                  </span>
                )}
                <ProductSlider product={product} compact />
              </div>

              <div className="space-y-2.5 sm:col-span-6">
                {product.pieces ? (
                  <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    Pack Size: {product.pieces} Pcs
                  </span>
                ) : null}

                <DialogTitle className="text-lg font-black leading-snug text-[#141112] sm:text-2xl">
                  {product.displayName || product.name}
                </DialogTitle>

                {product.desc ? (
                  <DialogDescription className="text-xs text-gray-500 sm:text-sm">
                    {product.desc}
                  </DialogDescription>
                ) : null}

                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <span className="text-2xl font-black tabular-nums text-[#A81038] sm:text-3xl">
                    {taka(currentPrice)}
                  </span>
                  {product.variants?.length ? (
                    <span className="text-xs font-semibold text-gray-500">from</span>
                  ) : null}
                  {hasDiscount && regularPrice && (
                    <>
                      <span className="text-base font-bold tabular-nums text-gray-500 line-through decoration-2 decoration-rose-500/75 sm:text-lg">
                        {taka(regularPrice)}
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold tabular-nums text-[#048A5A]">
                        Save {taka(savings)}
                      </span>
                    </>
                  )}
                </div>

                {product.details.length > 0 && (
                  <div className="mt-3 border-t border-gray-100 pt-3">
                    <h5 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-gray-500">
                      à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¬à§ˆà¦¶à¦¿à¦·à§à¦Ÿà§à¦¯ à¦“ à¦¬à¦¿à¦¬à¦°à¦£:
                    </h5>
                    <ul className="space-y-1.5">
                      {product.details.map((d) => (
                        <li key={d} className="flex items-start gap-2 text-xs text-gray-700 sm:text-sm">
                          <Check className="mt-0.5 size-4 shrink-0 text-[#048A5A]" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-4 py-3 sm:px-5">
            <span className="text-xs text-gray-500">à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à¦¤à§‡ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦•à¦¾à¦°à§à¦¡à§‡à¦° à¦¬à¦¾à¦Ÿà¦¨ à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à§à¦¨</span>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="shrink-0 cursor-pointer rounded-xl bg-[#141112] px-5 py-2 text-xs font-bold text-white transition hover:bg-gray-800 sm:text-sm"
            >
              à¦¬à¦¨à§à¦§ à¦•à¦°à§à¦¨
            </button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
