import { Eye, ShoppingCart, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ProductArtIcon } from '@/components/icons/ArtIcons'
import { catBg, categoryNameOf, type Product } from '@/data/products'
import { bn, taka } from '@/lib/bn'
import { useCart } from '@/context/CartContext'
import { navigate, productPath } from '@/lib/router'
import { L } from '@/lib/i18n'

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const soldOut = product.inStock === false
  const onSale = !!product.regularPrice && product.regularPrice > product.price
  const discountPercent = onSale ? Math.round((1 - product.price / product.regularPrice!) * 100) : 0

  return (
    <Card
      className={`group h-full gap-0 overflow-hidden p-0 ${product.slug ? 'cursor-pointer' : ''}`}
      onClick={product.slug ? () => navigate(productPath(product.slug!)) : undefined}
    >
      <div className={`relative flex aspect-square items-center justify-center ${catBg(product.cat)}`}>
        {product.badge && (
          <Badge className="absolute left-3 top-3 bg-card text-primary hover:bg-card">
            {product.badge}
          </Badge>
        )}
        {product.freeDelivery && !soldOut && (
          <Badge className="absolute bottom-3 left-3 z-10 bg-emerald-600 text-white hover:bg-emerald-600">{L('Free Delivery', 'ফ্রি ডেলিভারি')}</Badge>
        )}
        {soldOut && (
          <Badge className="absolute bottom-3 left-3 z-10 bg-background text-white hover:bg-background">{L('Out of stock', 'স্টকে নেই')}</Badge>
        )}
        {discountPercent > 0 && (
          <Badge className="absolute right-3 top-3 z-10 bg-primary text-primary-foreground hover:bg-primary">
            -{bn(discountPercent)}%
          </Badge>
        )}
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-3/5 w-3/5">
            <ProductArtIcon art={product.art} c1={product.c1} c2={product.c2} />
          </div>
        )}
        {/* Hover overlay with a white view icon */}
        {product.slug && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          >
            <span className="flex h-12 w-12 translate-y-2 items-center justify-center rounded-full bg-white text-foreground shadow-lg transition-transform duration-300 group-hover:translate-y-0">
              <Eye className="h-5 w-5" />
            </span>
          </div>
        )}
      </div>
      {/* Fixed-height title block + mt-auto footer keeps every card the same height, whatever the name length */}
      <CardContent className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-xs font-medium text-zinc-800">{categoryNameOf(product)}</p>
        <h3 className="mt-1 line-clamp-2 min-h-[2.5em] font-product text-sm font-semibold leading-snug text-zinc-950 sm:text-[15px]" title={product.name}>
          {product.name}
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="flex min-w-0 items-baseline gap-x-2 tabular-nums">
            <span className="font-price text-lg font-bold text-zinc-950">{taka(product.price)}</span>
            {onSale && <s className="truncate font-price text-sm font-semibold text-zinc-800 line-through decoration-red-600 decoration-2">{taka(product.regularPrice!)}</s>}
          </span>
          <Button
            size="icon"
            variant="outline"
            className="size-9 shrink-0 rounded-full border-primary/50 bg-transparent text-primary hover:bg-primary/15 hover:text-primary"
            disabled={soldOut}
            onClick={(e) => {
              e.stopPropagation()
              add(product)
            }}
            aria-label={`${product.name} ${L('add to cart', 'কার্টে যোগ করুন')}`}
          >
            <ShoppingCart className="h-4 w-4" />
          </Button>
        </div>
        {/* Straight to checkout with just this product */}
        <Button
          className="mt-2 h-9 w-full text-sm font-semibold"
          disabled={soldOut}
          onClick={(e) => {
            e.stopPropagation()
            add(product)
            navigate('/checkout')
          }}
        >
          {soldOut ? L('Out of stock', 'স্টকে নেই') : (<><Zap className="h-4 w-4" />{L('Order now', 'অর্ডার করুন')}</>)}
        </Button>
      </CardContent>
    </Card>
  )
}
