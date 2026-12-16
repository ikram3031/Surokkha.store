import { useState } from 'react'
import { ArrowRight, CheckCircle2, Minus, Plus, ShoppingBag, ShoppingCart, Trash2, Truck, X } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@flashSale/components/ui/sheet'
import { bn, taka } from '@flashSale/lib/bn'
import { L } from '@flashSale/lib/i18n'

export interface CartLine {
  key: string
  name: string
  sub?: string
  image?: string
  qty: number
  amount: number
  onDec: () => void
  onInc: () => void
  onRemove: () => void
}

interface Props {
  lines: CartLine[]
  count: number
  subtotal: number
  discount: number
  discountPercent?: number
  shipping: number
  addressKnown: boolean
  total: number
  onCheckout: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  hideFab?: boolean
}

const FREE_DELIVERY_THRESHOLD = 1000

// Renders the slide-over offer cart drawer and optional floating trigger button
export const OfferCart = ({
  lines,
  count,
  subtotal,
  discount,
  discountPercent,
  shipping,
  addressKnown,
  total,
  onCheckout,
  open: controlledOpen,
  onOpenChange,
  hideFab = false,
}: Props) => {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = (next: boolean) => {
    if (onOpenChange) onOpenChange(next)
    else setInternalOpen(next)
  }

  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)

  return (
    <>
      {!hideFab && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${L('Open cart', 'à¦•à¦¾à¦°à§à¦Ÿ à¦–à§à¦²à§à¦¨')}${count ? `, ${count} ${L('items', 'à¦†à¦‡à¦Ÿà§‡à¦®')}` : ''}`}
          className="offer-font fixed bottom-32 right-3 z-40 flex size-12 items-center justify-center rounded-full offer-cart-fab shadow-lg ring-1 ring-rose-200 transition-transform hover:scale-105 active:scale-95 sm:right-5"
        >
          <ShoppingCart className="size-6" />
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
            {bn(count)}
          </span>
        </button>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="offer-font relative z-20 flex h-full w-full flex-col justify-between bg-white !p-0 text-[#141112]">
          <div className="flex items-center justify-between border-b border-gray-200 bg-[#F3F4F6] px-5 py-4 text-[#141112]">
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="size-5 shrink-0 text-[#A81038]" />
              <SheetTitle className="text-base font-extrabold text-[#141112] sm:text-lg">
                à¦•à¦¾à¦°à§à¦Ÿ
              </SheetTitle>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="à¦•à¦¾à¦°à§à¦Ÿ à¦¬à¦¨à§à¦§ à¦•à¦°à§à¦¨"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#A81038] text-white transition hover:bg-[#870B2B]"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {lines.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                <ShoppingBag className="mx-auto size-10 text-gray-300" />
                <p className="mt-3 text-sm font-bold text-gray-700">à¦†à¦ªà¦¨à¦¾à¦° à¦•à¦¾à¦°à§à¦Ÿ à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨à§‡ à¦–à¦¾à¦²à¦¿</p>
                <p className="mt-1 text-xs text-gray-500">à¦‰à¦ªà¦°à§‡à¦° à¦¤à¦¾à¦²à¦¿à¦•à¦¾ à¦¥à§‡à¦•à§‡ à¦ªà¦›à¦¨à§à¦¦à§‡à¦° à¦ªà§à¦¯à¦¾à¦• à¦¸à¦¿à¦²à§‡à¦•à§à¦Ÿ à¦•à¦°à§à¦¨</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#A81038] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#870B2B]"
                >
                  à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¦à§‡à¦–à§à¦¨
                </button>
              </div>
            ) : (
              lines.map((l) => {
                const unitPrice = l.qty > 0 ? Math.round(l.amount / l.qty) : l.amount
                return (
                  <div
                    key={l.key}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-2.5"
                  >
                    <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                      {l.image && <img src={l.image} alt={l.name} className="h-full w-full object-cover" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-[#141112] sm:text-sm">{l.name}</p>
                      {l.sub && <p className="truncate text-[11px] text-gray-500">{l.sub}</p>}
                      <p className="mt-0.5 text-xs font-bold tabular-nums text-[#A81038]">
                        {taka(unitPrice)} Ã— {l.qty} = {taka(l.amount)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="inline-flex items-center rounded-full border border-gray-200 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={l.onDec}
                          aria-label={`${l.name} à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦•à¦®à¦¾à¦¨`}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-full text-gray-700 transition hover:bg-rose-50 hover:text-[#A81038]"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-extrabold tabular-nums text-[#141112]">
                          {l.qty}
                        </span>
                        <button
                          type="button"
                          onClick={l.onInc}
                          aria-label={`${l.name} à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦¬à¦¾à¦¡à¦¼à¦¾à¦¨`}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-full text-gray-700 transition hover:bg-rose-50 hover:text-[#A81038]"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={l.onRemove}
                        aria-label={`${l.name} à¦®à§à¦›à§à¦¨`}
                        title="à¦®à§à¦›à§‡ à¦«à§‡à¦²à§à¦¨"
                        className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {lines.length > 0 && (
            <div className="space-y-3 border-t border-gray-200 bg-gray-50 p-5">
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-600">à¦¸à¦¾à¦¬à¦Ÿà§‹à¦Ÿà¦¾à¦²:</span>
                  <span className="text-lg font-black tabular-nums text-[#A81038]">{taka(subtotal)}</span>
                </div>

                {discount > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-500">
                      à¦•à¦®à§à¦¬à§‹ à¦›à¦¾à§œ{discountPercent ? ` (${bn(discountPercent)}%)` : ''}:
                    </span>
                    <span className="font-bold tabular-nums text-[#048A5A]">âˆ’{taka(discount)}</span>
                  </div>
                )}

                {addressKnown && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-500">à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿:</span>
                    <span className="font-bold tabular-nums text-gray-700">{taka(shipping)}</span>
                  </div>
                )}

                {(discount > 0 || addressKnown) && (
                  <div className="flex items-center justify-between border-t border-gray-200 pt-1.5 text-sm font-extrabold text-[#141112]">
                    <span>{addressKnown ? 'à¦¸à¦°à§à¦¬à¦®à§‹à¦Ÿ à¦ªà§à¦°à¦¦à§‡à§Ÿ:' : 'à¦›à¦¾à§œà§‡à¦° à¦ªà¦° à¦®à§‹à¦Ÿ:'}</span>
                    <span className="tabular-nums text-[#A81038]">{taka(total)}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onCheckout()
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A81038] px-4 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#870B2B]"
              >
                <span>à¦šà§‡à¦•à¦†à¦‰à¦Ÿ</span>
                <ArrowRight className="size-4" />
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
