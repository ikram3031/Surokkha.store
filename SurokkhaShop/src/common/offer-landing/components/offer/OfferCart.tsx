import { useState } from 'react'
import { CheckCircle2, Minus, Plus, ShoppingCart, Trash2, Truck } from 'lucide-react'
import { Button } from '@offer/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@offer/components/ui/sheet'
import { FREE_DELIVERY_THRESHOLD } from '@offer/data/offerProducts'
import { bn, taka } from '@offer/lib/bn'
import { L } from '@offer/lib/i18n'

export interface CartLine {
  key: string
  name: string
  /** variant label or pack name, shown under the name */
  sub?: string
  image?: string
  qty: number
  /** line total */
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
  /** current tier percentage, if any */
  discountPercent?: number
  shipping: number
  baseShipping: number
  isFreeDelivery: boolean
  addressKnown: boolean
  total: number
  onCheckout: () => void
}

// Renders the floating cart button and slide-over order summary drawer on /offer
export const OfferCart = ({
  lines,
  count,
  subtotal,
  discount,
  discountPercent,
  shipping,
  baseShipping,
  isFreeDelivery,
  addressKnown,
  total,
  onCheckout,
}: Props) => {
  const [open, setOpen] = useState(false)
  const freeThresholdLabel = bn(FREE_DELIVERY_THRESHOLD.toLocaleString('en-IN'))

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${L('Open cart', 'কার্ট খুলুন')}${count ? `, ${count} ${L('items', 'আইটেম')}` : ''}`}
        className="offer-font fixed bottom-32 right-3 z-40 flex size-12 items-center justify-center rounded-full offer-cart-fab shadow-lg ring-1 ring-rose-200 transition-transform hover:scale-105 active:scale-95 sm:right-5"
      >
        <ShoppingCart className="size-6" />
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white">
          {bn(count)}
        </span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="offer-font flex w-full max-w-sm flex-col gap-0 bg-white p-0">
          <SheetHeader className="border-b border-gray-200 px-5 py-4">
            <SheetTitle className="text-lg font-bold">{L('Your order', 'আপনার অর্ডার')}</SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-5">
            {lines.length === 0 ? (
              <div className="py-16 text-center text-gray-500">
                <ShoppingCart className="mx-auto size-10 text-gray-300" />
                <p className="mt-3">{L('Your cart is empty.', 'আপনার কার্ট বর্তমানে খালি।')}</p>
                <Button className="mt-4 rounded-full" onClick={() => setOpen(false)}>
                  {L('Browse products', 'প্রোডাক্ট দেখুন')}
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {lines.map((l) => (
                  <li key={l.key} className="flex items-center gap-3 py-3">
                    <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                      {l.image && <img src={l.image} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{l.name}</p>
                      {l.sub && <p className="truncate text-xs text-gray-400">{l.sub}</p>}
                      <div className="mt-1.5 inline-flex items-center rounded-full border border-gray-200">
                        <button
                          type="button"
                          onClick={l.onDec}
                          aria-label={`${l.name} ${L('decrease quantity', 'পরিমাণ কমান')}`}
                          className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{bn(l.qty)}</span>
                        <button
                          type="button"
                          onClick={l.onInc}
                          aria-label={`${l.name} ${L('increase quantity', 'পরিমাণ বাড়ান')}`}
                          className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <p className="text-sm font-medium text-gray-900">{taka(l.amount)}</p>
                      <button
                        type="button"
                        onClick={l.onRemove}
                        aria-label={`${l.name} ${L('remove', 'মুছুন')}`}
                        className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="size-3.5" /> {L('Remove', 'মুছুন')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {lines.length > 0 && (
            <div className="border-t border-gray-200 bg-gray-50 px-5 py-4">
              <div
                className={`mb-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isFreeDelivery
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-emerald-200/80 bg-emerald-50/50 text-emerald-800'
                }`}
              >
                {isFreeDelivery ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Truck className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                )}
                <span>
                  {isFreeDelivery
                    ? L(
                        `Free delivery unlocked on ${taka(FREE_DELIVERY_THRESHOLD)}+ orders!`,
                        `${freeThresholdLabel} টাকার উপরে অর্ডারে ফ্রি ডেলিভারি আনলক হয়েছে!`,
                      )
                    : L(
                        `Free delivery on ${taka(FREE_DELIVERY_THRESHOLD)}+ after discount`,
                        `ছাড়ের পর ${taka(FREE_DELIVERY_THRESHOLD)}+ অর্ডারে ফ্রি ডেলিভারি`,
                      )}
                </span>
              </div>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">{L('Subtotal', 'সাবটোটাল')}</dt>
                  <dd>{taka(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-gray-500">{L('Combo discount', 'কম্বো ছাড়')}{discountPercent ? ` (${bn(discountPercent)}%)` : ''}</dt>
                    <dd className="text-emerald-600">−{taka(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-gray-500">{L('Delivery', 'ডেলিভারি')}</dt>
                  <dd className={isFreeDelivery ? 'font-semibold text-emerald-600' : addressKnown ? '' : 'text-gray-500'}>
                    {isFreeDelivery ? (
                      <span className="inline-flex items-center gap-1.5">
                        {addressKnown && baseShipping > 0 && (
                          <s className="text-xs font-normal text-gray-400">{taka(baseShipping)}</s>
                        )}
                        <span>{L('FREE', 'ফ্রি')}</span>
                      </span>
                    ) : addressKnown ? (
                      taka(shipping)
                    ) : (
                      L('Added after you choose your district', 'জেলা নির্বাচনের পর যোগ হবে')
                    )}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-semibold">
                  <dt>{addressKnown || isFreeDelivery ? L('Grand total', 'সর্বমোট প্রদেয়') : L('Total so far', 'এখন পর্যন্ত মোট')}</dt>
                  <dd className="text-[#b80f31]">{taka(total)}</dd>
                </div>
              </dl>
              <Button
                className="mt-4 h-11 w-full rounded-full text-base"
                onClick={() => {
                  setOpen(false)
                  setTimeout(onCheckout, 250)
                }}
              >
                অর্ডার করুন
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
