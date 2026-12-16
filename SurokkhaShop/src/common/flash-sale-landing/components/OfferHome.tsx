import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowRight, CheckCircle2, Loader2, Lock, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { toast } from '@flashSale/components/ui/toast'
import { Button } from '@flashSale/components/ui/button'
import { OfferCart, type CartLine } from '@flashSale/components/offer/OfferCart'
import { OfferProductCard } from '@flashSale/components/offer/OfferProductCard'
import { SearchableSelect, type SelectOption } from '@flashSale/components/offer/SearchableSelect'
import { useOfferCatalog } from '@flashSale/hooks/useCatalogProducts'
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from '@flashSale/components/offer/Turnstile'
import { QuickViewDialog, VariantDialog } from '@flashSale/components/offer/ProductDialogs'
import {
  tierFor,
  MAX_QTY_PER_ORDER,
  DELIVERY,
  deliveryZone,
  ZONE_LABEL,
  variantPrice,
  type OfferProduct,
  type OfferVariant,
} from '@flashSale/data/offerProducts'
import { api } from '@flashSale/lib/api/client'
import { checkPhone } from '@flashSale/lib/api/orders'
import { bdPhoneSuffix, normalizePhone, sanitizeBdPhoneSuffix } from '@flashSale/lib/checkout'
import { pixelTrack as track } from '@flashSale/lib/pixel'
import {
  firstTime,
  isFieldOptional,
  isFieldRequired,
  isFieldShown,
  noteAction,
  OrderConfirmModal,
  placeOrder,
  trackClickedPurchase,
  useCheckoutLead,
  validateCustomerField,
  validateCustomerForm,
  type TrackLine,
} from '@flashSale/lib/checkout-core'
import { newEventId, trackAddToCart, trackViewContent } from '@flashSale/lib/api/events'
import { trackPageView, trackProductEvents, trackProductView } from '@flashSale/lib/api/productEvents'
import { bn, taka } from '@flashSale/lib/bn'
import { L, LANG } from '@flashSale/lib/i18n'
import { STORE_WHATSAPP_NUMBER } from '@flashSale/lib/siteConfig'
import logoImg from '../../asset/surokkha_logo_dark.png'

const CHECKOUT_CAPTCHA = false && !!TURNSTILE_SITE_KEY
const FLASH_SALE_END_MS = new Date('2026-12-17T23:59:59+06:00').getTime()

// Computes remaining days, hours, minutes, and seconds until the flash sale end timestamp
const getCountdownParts = (targetMs: number) => {
  const diff = Math.max(0, targetMs - Date.now())
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  }
}

// Formats a two-digit number into Bengali numerals
const padBn = (n: number) => bn(String(n).padStart(2, '0'))

// Tracks the live second-by-second countdown to the flash sale deadline
const useFlashCountdown = (targetMs: number) => {
  const [parts, setParts] = useState(() => getCountdownParts(targetMs))
  useEffect(() => {
    const id = window.setInterval(() => setParts(getCountdownParts(targetMs)), 1000)
    return () => window.clearInterval(id)
  }, [targetMs])
  return parts
}

// Opens native WhatsApp on mobile (bypassing Facebook IAB interstitial) with web fallback
const openWhatsAppDirect = (text: string): string => {
  const encoded = encodeURIComponent(text)
  const webUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encoded}`
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
  if (!isMobile) {
    const win = window.open(webUrl, '_blank', 'noopener,noreferrer')
    if (!win) window.location.href = webUrl
    return webUrl
  }
  const appUrl = `whatsapp://send?phone=${STORE_WHATSAPP_NUMBER}&text=${encoded}`
  window.location.href = appUrl
  window.setTimeout(() => {
    if (!document.hidden) window.location.href = webUrl
  }, 1400)
  return webUrl
}

const DISTRICTS: SelectOption[] = [
  { value: "Cox's Bazar", label: "Cox's Bazar Â· à¦•à¦•à§à¦¸à¦¬à¦¾à¦œà¦¾à¦°" },
  { value: 'Kishoreganj', label: 'Kishoreganj Â· à¦•à¦¿à¦¶à§‹à¦°à¦—à¦žà§à¦œ' },
  { value: 'Kurigram', label: 'Kurigram Â· à¦•à§à¦¡à¦¼à¦¿à¦—à§à¦°à¦¾à¦®' },
  { value: 'Cumilla', label: 'Cumilla Â· à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾' },
  { value: 'Kushtia', label: 'Kushtia Â· à¦•à§à¦·à§à¦Ÿà¦¿à¦¯à¦¼à¦¾' },
  { value: 'Khagrachari', label: 'Khagrachari Â· à¦–à¦¾à¦—à¦¡à¦¼à¦¾à¦›à¦¡à¦¼à¦¿' },
  { value: 'Khulna', label: 'Khulna Â· à¦–à§à¦²à¦¨à¦¾' },
  { value: 'Gaibandha', label: 'Gaibandha Â· à¦—à¦¾à¦‡à¦¬à¦¾à¦¨à§à¦§à¦¾' },
  { value: 'Gazipur', label: 'Gazipur Â· à¦—à¦¾à¦œà§€à¦ªà§à¦°' },
  { value: 'Gopalgonj', label: 'Gopalgonj Â· à¦—à§‹à¦ªà¦¾à¦²à¦—à¦žà§à¦œ' },
  { value: 'Chittagong', label: 'Chittagong Â· à¦šà¦Ÿà§à¦Ÿà¦—à§à¦°à¦¾à¦®' },
  { value: 'Chandpur', label: 'Chandpur Â· à¦šà¦¾à¦à¦¦à¦ªà§à¦°' },
  { value: 'Chapainawabganj', label: 'Chapainawabganj Â· à¦šà¦¾à¦à¦ªà¦¾à¦‡à¦¨à¦¬à¦¾à¦¬à¦—à¦žà§à¦œ' },
  { value: 'Chuadanga', label: 'Chuadanga Â· à¦šà§à¦¯à¦¼à¦¾à¦¡à¦¾à¦™à§à¦—à¦¾' },
  { value: 'Joypurhat', label: 'Joypurhat Â· à¦œà¦¯à¦¼à¦ªà§à¦°à¦¹à¦¾à¦Ÿ' },
  { value: 'Jamalpur', label: 'Jamalpur Â· à¦œà¦¾à¦®à¦¾à¦²à¦ªà§à¦°' },
  { value: 'Jhalokathi', label: 'Jhalokathi Â· à¦à¦¾à¦²à¦•à¦¾à¦ à¦¿' },
  { value: 'Jhenidah', label: 'Jhenidah Â· à¦à¦¿à¦¨à¦¾à¦‡à¦¦à¦¹' },
  { value: 'Tangail', label: 'Tangail Â· à¦Ÿà¦¾à¦™à§à¦—à¦¾à¦‡à¦²' },
  { value: 'Thakurgaon', label: 'Thakurgaon Â· à¦ à¦¾à¦•à§à¦°à¦—à¦¾à¦à¦“' },
  { value: 'Dhaka', label: 'Dhaka Â· à¦¢à¦¾à¦•à¦¾' },
  { value: 'Dinajpur', label: 'Dinajpur Â· à¦¦à¦¿à¦¨à¦¾à¦œà¦ªà§à¦°' },
  { value: 'Naogaon', label: 'Naogaon Â· à¦¨à¦“à¦—à¦¾à¦' },
  { value: 'Narail', label: 'Narail Â· à¦¨à¦¡à¦¼à¦¾à¦‡à¦²' },
  { value: 'Narshingdi', label: 'Narshingdi Â· à¦¨à¦°à¦¸à¦¿à¦‚à¦¦à§€' },
  { value: 'Natore', label: 'Natore Â· à¦¨à¦¾à¦Ÿà§‹à¦°' },
  { value: 'Narayanganj', label: 'Narayanganj Â· à¦¨à¦¾à¦°à¦¾à¦¯à¦¼à¦£à¦—à¦žà§à¦œ' },
  { value: 'Nilphamari', label: 'Nilphamari Â· à¦¨à§€à¦²à¦«à¦¾à¦®à¦¾à¦°à§€' },
  { value: 'Netrakona', label: 'Netrakona Â· à¦¨à§‡à¦¤à§à¦°à¦•à§‹à¦£à¦¾' },
  { value: 'Noakhali', label: 'Noakhali Â· à¦¨à§‹à¦¯à¦¼à¦¾à¦–à¦¾à¦²à§€' },
  { value: 'Panchagarh', label: 'Panchagarh Â· à¦ªà¦žà§à¦šà¦—à¦¡à¦¼' },
  { value: 'Patuakhali', label: 'Patuakhali Â· à¦ªà¦Ÿà§à¦¯à¦¼à¦¾à¦–à¦¾à¦²à§€' },
  { value: 'Pabna', label: 'Pabna Â· à¦ªà¦¾à¦¬à¦¨à¦¾' },
  { value: 'Pirojpur', label: 'Pirojpur Â· à¦ªà¦¿à¦°à§‹à¦œà¦ªà§à¦°' },
  { value: 'Faridpur', label: 'Faridpur Â· à¦«à¦°à¦¿à¦¦à¦ªà§à¦°' },
  { value: 'Feni', label: 'Feni Â· à¦«à§‡à¦¨à§€' },
  { value: 'Bogra', label: 'Bogra Â· à¦¬à¦—à§à¦¡à¦¼à¦¾' },
  { value: 'Barguna', label: 'Barguna Â· à¦¬à¦°à¦—à§à¦¨à¦¾' },
  { value: 'Barisal', label: 'Barisal Â· à¦¬à¦°à¦¿à¦¶à¦¾à¦²' },
  { value: 'Bagerhat', label: 'Bagerhat Â· à¦¬à¦¾à¦—à§‡à¦°à¦¹à¦¾à¦Ÿ' },
  { value: 'Bandarban', label: 'Bandarban Â· à¦¬à¦¾à¦¨à§à¦¦à¦°à¦¬à¦¾à¦¨' },
  { value: 'B. Baria', label: 'Brahmanbaria Â· à¦¬à§à¦°à¦¾à¦¹à§à¦®à¦£à¦¬à¦¾à¦¡à¦¼à¦¿à¦¯à¦¼à¦¾' },
  { value: 'Bhola', label: 'Bhola Â· à¦­à§‹à¦²à¦¾' },
  { value: 'Mymensingh', label: 'Mymensingh Â· à¦®à¦¯à¦¼à¦®à¦¨à¦¸à¦¿à¦‚à¦¹' },
  { value: 'Magura', label: 'Magura Â· à¦®à¦¾à¦—à§à¦°à¦¾' },
  { value: 'Madaripur', label: 'Madaripur Â· à¦®à¦¾à¦¦à¦¾à¦°à§€à¦ªà§à¦°' },
  { value: 'Manikganj', label: 'Manikganj Â· à¦®à¦¾à¦¨à¦¿à¦•à¦—à¦žà§à¦œ' },
  { value: 'Munsiganj', label: 'Munsiganj Â· à¦®à§à¦¨à§à¦¸à§€à¦—à¦žà§à¦œ' },
  { value: 'Meherpur', label: 'Meherpur Â· à¦®à§‡à¦¹à§‡à¦°à¦ªà§à¦°' },
  { value: 'Moulvibazar', label: 'Moulvibazar Â· à¦®à§Œà¦²à¦­à§€à¦¬à¦¾à¦œà¦¾à¦°' },
  { value: 'Jashore', label: 'Jashore Â· à¦¯à¦¶à§‹à¦°' },
  { value: 'Rangpur', label: 'Rangpur Â· à¦°à¦‚à¦ªà§à¦°' },
  { value: 'Rangamati', label: 'Rangamati Â· à¦°à¦¾à¦™à§à¦—à¦¾à¦®à¦¾à¦Ÿà¦¿' },
  { value: 'Rajbari', label: 'Rajbari Â· à¦°à¦¾à¦œà¦¬à¦¾à¦¡à¦¼à§€' },
  { value: 'Rajshahi', label: 'Rajshahi Â· à¦°à¦¾à¦œà¦¶à¦¾à¦¹à§€' },
  { value: 'Lakshmipur', label: 'Lakshmipur Â· à¦²à¦•à§à¦·à§à¦®à§€à¦ªà§à¦°' },
  { value: 'Lalmonirhat', label: 'Lalmonirhat Â· à¦²à¦¾à¦²à¦®à¦¨à¦¿à¦°à¦¹à¦¾à¦Ÿ' },
  { value: 'Shariatpur', label: 'Shariatpur Â· à¦¶à¦°à§€à¦¯à¦¼à¦¤à¦ªà§à¦°' },
  { value: 'Sherpur', label: 'Sherpur Â· à¦¶à§‡à¦°à¦ªà§à¦°' },
  { value: 'Satkhira', label: 'Satkhira Â· à¦¸à¦¾à¦¤à¦•à§à¦·à§€à¦°à¦¾' },
  { value: 'Sirajganj', label: 'Sirajganj Â· à¦¸à¦¿à¦°à¦¾à¦œà¦—à¦žà§à¦œ' },
  { value: 'Sylhet', label: 'Sylhet Â· à¦¸à¦¿à¦²à§‡à¦Ÿ' },
  { value: 'Sunamganj', label: 'Sunamganj Â· à¦¸à§à¦¨à¦¾à¦®à¦—à¦žà§à¦œ' },
  { value: 'Habiganj', label: 'Habiganj Â· à¦¹à¦¬à¦¿à¦—à¦žà§à¦œ' },
]

type FieldKey = 'name' | 'phone' | 'email' | 'district' | 'thana' | 'address'
type CheckoutForm = Record<FieldKey | 'note', string>

// Returns Tailwind input styling with error state highlighting
const inputCls = (bad: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#A81038] focus:ring-2 focus:ring-rose-100 ${
    bad ? 'border-[#A81038]' : 'border-gray-300'
  }`

// Builds a unique cart key for a product or product variant
const keyOf = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId)

// Renders the Surokkha Flash Sale offer landing page with single-page checkout
export const OfferHome = () => {
  const { bestDealProducts, comboProducts, singleProducts, bestDealPct, comboPct, singlePct, loading: catalogLoading } = useOfferCatalog()
  const products = useMemo(
    () => [...bestDealProducts, ...comboProducts, ...singleProducts],
    [bestDealProducts, comboProducts, singleProducts],
  )
  const countdown = useFlashCountdown(FLASH_SALE_END_MS)
  const [qty, setQty] = useState<Record<string, number>>({})
  const [variantFor, setVariantFor] = useState<OfferProduct | null>(null)
  const [quickView, setQuickView] = useState<OfferProduct | null>(null)
  const [form, setForm] = useState<CheckoutForm>({
    name: '', phone: '', email: '', district: '', thana: '', address: '', note: '',
  })
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [thanas, setThanas] = useState<SelectOption[]>([])
  const [thanasLoading, setThanasLoading] = useState(false)
  const [captcha, setCaptcha] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [waUrl, setWaUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [placed, setPlaced] = useState<string | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const captchaRef = useRef<TurnstileHandle>(null)
  const submitLock = useRef(false)
  const checkoutRef = useRef<HTMLElement>(null)

  // Validates a single customer field using shared checkout-core rules
  const validate = (key: FieldKey, value = form[key]) => {
    const skipThana = !!(form.district && !thanasLoading && thanas.length === 0)
    const msg = validateCustomerField(key, value, { lang: LANG, skipThana })
    setErrors((e) => ({ ...e, [key]: msg }))
    return !msg
  }

  // Updates a single form field and clears its validation error
  const setField = (key: FieldKey | 'note', value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (key !== 'note') setErrors((e) => ({ ...e, [key]: undefined }))
  }

  useEffect(() => {
    trackPageView('offer')
  }, [])

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('product')
    const p = id && products.find((x) => x.id === id)
    if (p) setQuickView(p)
  }, [products])

  useEffect(() => {
    setThanas([])
    if (!form.district) return
    const controller = new AbortController()
    setThanasLoading(true)
    api
      .get<{ data?: { name: string; bnName?: string }[] }>(`/locations/districts/${encodeURIComponent(form.district)}/thanas`, undefined, {
        signal: controller.signal,
      })
      .then((res) =>
        setThanas(
          (res?.data ?? [])
            .map((t) => ({ value: t.name, label: t.bnName && t.bnName !== t.name ? `${t.name} Â· ${t.bnName}` : t.name }))
            .sort((x, y) => x.label.localeCompare(y.label)),
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted) setThanas([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setThanasLoading(false)
      })
    return () => controller.abort()
  }, [form.district])

  // Returns the selected quantity for a product or variant
  const qtyOf = (productId: string, variantId?: string) => qty[keyOf(productId, variantId)] ?? 0

  // Returns total selected quantity across all variants of a product
  const productQty = (p: OfferProduct) =>
    p.variants?.length ? p.variants.reduce((s, v) => s + qtyOf(p.id, v.id), 0) : qtyOf(p.id)

  const lines = useMemo(
    () =>
      products
        .flatMap((p): { product: OfferProduct; variant?: OfferVariant; qty: number }[] =>
          p.variants?.length
            ? p.variants.map((v) => ({ product: p, variant: v, qty: qty[keyOf(p.id, v.id)] ?? 0 }))
            : [{ product: p, variant: undefined, qty: qty[p.id] ?? 0 }],
        )
        .filter((l) => l.qty > 0)
        .map((l) => ({ ...l, unitPrice: variantPrice(l.product, l.variant) })),
    [products, qty],
  )

  const count = lines.reduce((s, l) => s + l.qty, 0)
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0)
  const hasBackendOffer = products.some((p) => p.regularPrice && p.regularPrice > p.price)
  const liveOfferPct = hasBackendOffer
    ? Math.max(...products.map((p) => (p.regularPrice && p.regularPrice > p.price ? Math.round(((p.regularPrice - p.price) / p.regularPrice) * 100) : 0)))
    : 0
  const tier = hasBackendOffer ? null : tierFor(subtotal)
  const discount = tier ? Math.round((subtotal * tier.off) / 100) : 0
  const flashSavings = lines.reduce((sum, l) => {
    const reg = l.product.regularPrice ?? 0
    return sum + (reg > l.unitPrice ? (reg - l.unitPrice) * l.qty : 0)
  }, 0)
  const totalSavings = flashSavings + discount
  const zone = deliveryZone(form.district, form.thana)
  const addressKnown = !!form.district
  const shipping = count === 0 || !addressKnown ? 0 : DELIVERY[zone]
  const total = subtotal - discount + shipping

  // Sends ViewContent once per product per session (Pixel + CAPI + dashboard view)
  const sendViewContent = (contentId: string, productKey: string, name: string, unitPrice: number): boolean => {
    if (!firstTime(`vc:${contentId}`)) return false
    const eventId = newEventId('vc')
    trackViewContent({ productDid: contentId, productName: name, price: unitPrice, eventId })
    trackProductView(productKey, name)
    track('ViewContent', { content_ids: [contentId], content_name: name, content_type: 'product', value: unitPrice, currency: 'BDT' }, eventId)
    return true
  }

  // Serializes ViewContent -> 500ms -> AddToCart asynchronously so /offer never fires AddToCart without a prior ViewContent
  const sendAddToCart = (contentId: string, productKey: string, name: string, unitPrice: number, qtyAdded: number) => {
    noteAction('cart')
    if (!firstTime(`atc:${contentId}`)) return
    const firedView = sendViewContent(contentId, productKey, name, unitPrice)
    const dispatchAtc = () => {
      const eventId = newEventId('atc')
      trackAddToCart({ productDid: contentId, productName: name, price: unitPrice, qty: qtyAdded, eventId })
      trackProductEvents([{ eventType: 'add_to_cart', productKey, productName: name, quantity: qtyAdded, value: unitPrice * qtyAdded }])
      track('AddToCart', { content_ids: [contentId], content_name: name, content_type: 'product', value: unitPrice * qtyAdded, currency: 'BDT' }, eventId)
    }
    if (firedView) {
      window.setTimeout(dispatchAtc, 500)
    } else {
      dispatchAtc()
    }
  }

  useEffect(() => {
    if (!quickView) return
    const contentId = quickView.sku || quickView.id
    sendViewContent(contentId, quickView.slug || quickView.id, quickView.name, quickView.price)
  }, [quickView])

  // Displays an error toast and returns false for guard clauses
  const fail = (message: string) => {
    toast.error(message)
    return false
  }

  // Adds or removes one unit while enforcing stock and per-order quantity limits
  const change = (productId: string, variantId: string | undefined, delta: number): boolean => {
    const k = keyOf(productId, variantId)
    const cur = qty[k] ?? 0
    if (delta > 0) {
      const p = products.find((x) => x.id === productId)!
      const v = p.variants?.find((x) => x.id === variantId)
      if (!(v ? v.inStock : p.inStock)) return fail(L('Sorry, this is out of stock right now', 'à¦¦à§à¦ƒà¦–à¦¿à¦¤, à¦à¦Ÿà¦¿ à¦à¦–à¦¨ à¦¸à§à¦Ÿà¦•à§‡ à¦¨à§‡à¦‡'))
      if (count >= MAX_QTY_PER_ORDER) {
        return fail(L(`You can order up to ${bn(MAX_QTY_PER_ORDER)} items in one order`, `à¦à¦• à¦…à¦°à§à¦¡à¦¾à¦°à§‡ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š ${bn(MAX_QTY_PER_ORDER)}à¦Ÿà¦¿ à¦†à¦‡à¦Ÿà§‡à¦® à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à¦¾ à¦¯à¦¾à¦¬à§‡`))
      }
      sendAddToCart(v?.sku || p.sku || p.id, p.slug || p.id, v ? `${p.name} (${v.label})` : p.name, variantPrice(p, v), 1)
    }
    setQty((q) => ({ ...q, [k]: Math.max(0, cur + delta) }))
    return true
  }

  // Adds a product if not already in cart and smoothly scrolls to the checkout section
  const orderNow = (p: OfferProduct) => {
    if (p.variants?.length && productQty(p) === 0) {
      setVariantFor(p)
      return
    }
    if (!p.inStock && productQty(p) === 0) {
      setQuickView(p)
      return
    }
    if (productQty(p) === 0 && !change(p.id, undefined, 1)) return
    checkoutRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Scrolls to the checkout section when at least one item is selected
  const goCheckout = () => {
    if (!count) return toast.error(L('Please select at least one product first', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦—à§‡ à¦…à¦¨à§à¦¤à¦¤ à¦à¦•à¦Ÿà¦¿ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨'))
    checkoutRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Removes an entire product or variant line from the cart
  const removeLine = (productId: string, variantId?: string) =>
    setQty((q) => {
      const next = { ...q }
      delete next[keyOf(productId, variantId)]
      return next
    })

  // Opens the product quick-view modal when a product photo is clicked
  const addFromPhoto = (p: OfferProduct) => setQuickView(p)

  const cartLines: CartLine[] = lines.map((l) => ({
    key: keyOf(l.product.id, l.variant?.id),
    name: l.product.name,
    sub: l.variant?.label,
    image: l.product.images[0],
    qty: l.qty,
    amount: l.unitPrice * l.qty,
    onDec: () => change(l.product.id, l.variant?.id, -1),
    onInc: () => change(l.product.id, l.variant?.id, 1),
    onRemove: () => removeLine(l.product.id, l.variant?.id),
  }))

  // Maps cart lines into the shape expected by Meta Pixel and funnel event trackers
  const trackLines = (): TrackLine[] =>
    lines.map((l) => ({
      id: l.variant?.sku || l.product.sku || l.product.id,
      slug: l.product.slug || l.product.id,
      name: l.product.name,
      price: l.unitPrice,
      qty: l.qty,
    }))

  const leadSubmitting = useCheckoutLead(
    () => ({
      fullName: count ? form.name : '',
      phone: count ? form.phone : '',
      email: count ? form.email : '',
      address: form.address,
      district: form.district,
      thana: form.thana,
      cartTotal: Math.max(0, subtotal - discount),
      items: lines.map((l) => ({
        slug: l.product.did,
        name: l.variant ? `${l.product.name} (${l.variant.label})` : l.product.name,
        quantity: l.qty,
        unitPrice: l.unitPrice,
      })),
    }),
    [form.name, form.phone, form.email, form.address, form.district, form.thana, subtotal, count],
  )

  // Validates form, checks spam list and captcha, fires ClickedPurchase, and opens confirmation modal
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!count) return toast.error(L('Please select at least one product first', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦—à§‡ à¦…à¦¨à§à¦¤à¦¤ à¦à¦•à¦Ÿà¦¿ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨'))
    const skipThana = !!(form.district && !thanasLoading && thanas.length === 0)
    const formErrors = validateCustomerForm(form, { lang: LANG, skipThana })
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors)
      setTimeout(() => document.querySelector('[data-error]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
      return
    }
    if (CHECKOUT_CAPTCHA && !captcha) {
      return toast.error(L('Please complete the "I am not a robot" check before ordering', 'à¦…à¦°à§à¦¡à¦¾à¦°à§‡à¦° à¦†à¦—à§‡ "à¦†à¦®à¦¿ à¦°à§‹à¦¬à¦Ÿ à¦¨à¦‡" à¦¯à¦¾à¦šà¦¾à¦‡ à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à§à¦¨'))
    }

    const phone = normalizePhone(form.phone)
    if (submitLock.current) return
    submitLock.current = true
    setSubmitting(true)
    try {
      const flagged = await checkPhone(phone.slice(-10)).catch(() => null)
      if (flagged?.isFake) {
        const msg = flagged.message || L('Please use a different valid phone number.', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦…à¦¨à§à¦¯ à¦à¦•à¦Ÿà¦¿ à¦¸à¦ à¦¿à¦• à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦¨à¦®à§à¦¬à¦° à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à§à¦¨à¥¤')
        setErrors({ phone: msg })
        throw new Error(msg)
      }
      const email = form.email.trim().toLowerCase()
      if (email) {
        const flaggedEmail = await checkPhone('', email).catch(() => null)
        if (flaggedEmail?.isFake) {
          const msg = flaggedEmail.message || L('Please use a different email.', 'à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦…à¦¨à§à¦¯ à¦à¦•à¦Ÿà¦¿ à¦‡à¦®à§‡à¦‡à¦² à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à§à¦¨à¥¤')
          setErrors({ email: msg })
          throw new Error(msg)
        }
      }
      submitLock.current = false
      setSubmitting(false)
      trackClickedPurchase(trackLines(), Math.max(0, subtotal - discount), {
        name: form.name,
        phone,
        email: form.email,
        address: form.address,
        district: form.district,
        thana: form.thana,
      })
      setConfirmOpen(true)
    } catch (err) {
      submitLock.current = false
      setSubmitting(false)
      toast.error(err instanceof Error ? err.message : L('Could not place the order, please try again', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿, à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨'))
      captchaRef.current?.reset()
    }
  }

  // Places the lead order after confirmation and redirects to WhatsApp
  const confirmPlaceOrder = async () => {
    if (submitLock.current) return
    submitLock.current = true
    leadSubmitting.current = true
    setSubmitting(true)
    try {
      const phone = normalizePhone(form.phone)
      const res = await placeOrder({
        customer: { name: form.name, phone, email: form.email, address: form.address, district: form.district, thana: form.thana },
        shipToBilling: true,
        notes: form.note,
        isLead: true,
        asLead: true,
        trackLines: trackLines(),
        honeypot,
        extra: { orderType: 'online', turnstileToken: captcha },
        items: lines.map((l) => ({
          name: l.variant ? `${l.product.name} (${l.variant.label})` : l.product.name,
          quantity: l.qty,
          unitPrice: l.unitPrice,
          size: l.variant?.label ?? '',
          productId: l.product.entity === 'product' ? l.product.apiId : '',
          itemId: l.product.entity === 'item' ? l.product.apiId : '',
          productDid: l.product.did,
          itemType: l.product.entity,
          sku: l.variant?.sku || l.product.sku,
          image: l.product.images[0] ?? '',
        })),
        subtotal,
        discount,
        shippingFee: shipping,
        total,
      })
      if (!res.ok) throw new Error(res.reason === 'contact_required' ? 'CONTACT_REQUIRED' : res.message)
      const orderNumber = res.orderNumber
      const itemSummary = lines.map((l) => `â€¢ ${l.variant ? `${l.product.name} (${l.variant.label})` : l.product.name} Ã— ${l.qty} (à§³${l.unitPrice * l.qty})`)
      const waMessage = [
        'à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦¨à¦«à¦¾à¦°à§à¦®à§‡à¦¶à¦¨:',
        orderNumber ? `à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦®à§à¦¬à¦°: ${orderNumber}` : '',
        ...itemSummary,
        discount > 0 ? `à¦•à¦®à§à¦¬à§‹ à¦›à¦¾à¦¡à¦¼: -à§³${discount}` : '',
        `à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦šà¦¾à¦°à§à¦œ: à§³${shipping}`,
        `à¦¸à¦°à§à¦¬à¦®à§‹à¦Ÿ: à§³${total}`,
        `à¦¨à¦¾à¦®: ${form.name.trim()}`,
        `à¦«à§‹à¦¨: ${phone}`,
        `à¦ à¦¿à¦•à¦¾à¦¨à¦¾: ${[form.address.trim(), form.thana, form.district].filter(Boolean).join(', ')}`,
        form.note.trim() ? `à¦¨à§‹à¦Ÿ: ${form.note.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n')
      const nextWaUrl = openWhatsAppDirect(waMessage)
      setWaUrl(nextWaUrl)
      setConfirmOpen(false)
      setPlaced(orderNumber)
      setQty({})
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setConfirmOpen(false)
      toast.error(
        err instanceof Error && err.message === 'CONTACT_REQUIRED'
          ? L('Sorry, this order cannot be placed online. Please contact us.', 'à¦¦à§à¦ƒà¦–à¦¿à¦¤, à¦à¦‡ à¦…à¦°à§à¦¡à¦¾à¦°à¦Ÿà¦¿ à¦…à¦¨à¦²à¦¾à¦‡à¦¨à§‡ à¦•à¦°à¦¾ à¦¯à¦¾à¦šà§à¦›à§‡ à¦¨à¦¾à¥¤ à¦…à¦¨à§à¦—à§à¦°à¦¹ à¦•à¦°à§‡ à¦†à¦®à¦¾à¦¦à§‡à¦° à¦¸à¦¾à¦¥à§‡ à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦— à¦•à¦°à§à¦¨à¥¤')
          : err instanceof Error
            ? err.message
            : L('Could not place the order, please try again', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿, à¦†à¦¬à¦¾à¦° à¦šà§‡à¦·à§à¦Ÿà¦¾ à¦•à¦°à§à¦¨'),
      )
      captchaRef.current?.reset()
    } finally {
      submitLock.current = false
      leadSubmitting.current = false
      setSubmitting(false)
    }
  }

  if (placed !== null) {
    return (
      <main className="offer-font flex min-h-[60dvh] items-center justify-center bg-[#F8F9FA] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-lg">
          <CheckCircle2 className="mx-auto size-14 text-[#048A5A]" />
          <h1 className="mt-4 text-2xl font-bold text-[#141112]">{L('Order placed!', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦¹à¦¯à¦¼à§‡à¦›à§‡!')}</h1>
          {placed && (
            <p className="mt-2 text-gray-600">
              {L('Order number:', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¨à¦®à§à¦¬à¦°:')} <b className="text-[#141112]">{placed}</b>
            </p>
          )}
          <p className="mt-2 text-sm text-gray-600">
            {L('Our team will call you shortly to confirm your order.', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦¨à¦«à¦¾à¦°à§à¦® à¦•à¦°à¦¤à§‡ à¦¹à§‹à¦¯à¦¼à¦¾à¦Ÿà¦¸à¦…à§à¦¯à¦¾à¦ªà§‡ à¦®à§‡à¦¸à§‡à¦œ à¦ªà¦¾à¦ à¦¾à¦¨ à¦…à¦¥à¦¬à¦¾ à¦†à¦®à¦¾à¦¦à§‡à¦° à¦Ÿà¦¿à¦® à¦¶à§€à¦˜à§à¦°à¦‡ à¦•à¦² à¦•à¦°à¦¬à§‡à¥¤')}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#048A5A] px-6 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                {L('Confirm on WhatsApp', 'WhatsApp-à¦ à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦¨à¦«à¦¾à¦°à§à¦® à¦•à¦°à§à¦¨')}
              </a>
            )}
            <Button variant="outline" className="rounded-full" onClick={() => setPlaced(null)}>
              {L('Order again', 'à¦†à¦¬à¦¾à¦° à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à§à¦¨')}
            </Button>
          </div>
        </div>
      </main>
    )
  }

  const isSubmitDisabled =
    submitting ||
    count === 0 ||
    Object.keys(validateCustomerForm(form, { lang: LANG, skipThana: !!(form.district && !thanasLoading && thanas.length === 0) })).length > 0 ||
    (CHECKOUT_CAPTCHA && !captcha)

  return (
    <>
      <header className="offer-font sticky top-0 z-40 border-b border-white/10 bg-[#141112] text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/" className="group flex shrink-0 items-center gap-2" aria-label="Surokkha Shop">
            <img src={logoImg} alt="Surokkha" className="h-7 w-auto sm:h-8" />
          </a>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-gray-200 md:flex" aria-label="Offer sections">
            <a href="#best-deals" className="border-b-2 border-transparent py-1 transition-colors hover:border-[#A81038] hover:text-white">
              Best Deals
            </a>
            <a href="#combo-pack" className="border-b-2 border-transparent py-1 transition-colors hover:border-[#A81038] hover:text-white">
              Combo Offer
            </a>
            <a href="#single-pack" className="border-b-2 border-transparent py-1 transition-colors hover:border-[#A81038] hover:text-white">
              Smart Saver
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <a
              href={`https://wa.me/${STORE_WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-10 transform items-center justify-center rounded-full bg-[#25D366] p-0 text-white shadow-md transition hover:scale-105 hover:bg-[#1EBE5D]"
              aria-label="WhatsApp Support"
              title="Message on WhatsApp"
            >
              <svg className="h-7 w-7 fill-current" viewBox="5.5 5.5 13 13" aria-hidden="true">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824z" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#A81038] text-white shadow-md transition hover:bg-[#870B2B]"
              aria-label="Open cart"
            >
              <ShoppingCart className="h-5 w-5 text-white" />
              <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold leading-none text-[#A81038] ring-2 ring-[#141112] tabular-nums">
                {count}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-around border-t border-white/15 bg-[#A81038] px-3 py-2 text-xs font-bold text-white md:hidden">
          <a href="#best-deals" className="rounded-md px-2.5 py-1 hover:bg-white/15">
            Best Deals
          </a>
          <a href="#combo-pack" className="rounded-md px-2.5 py-1 hover:bg-white/15">
            Combo Offer
          </a>
          <a href="#single-pack" className="rounded-md px-2.5 py-1 hover:bg-white/15">
            Smart Saver
          </a>
        </div>
      </header>

      <main className="offer-font bg-[#F8F9FA] pb-28 text-[#141112] antialiased">
        <section className="relative overflow-hidden border-b border-rose-200/70 bg-gradient-to-b from-[#FFF1F4] via-[#FFF8F9] to-[#F8F9FA] px-4 pb-10 pt-7 sm:px-6">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-[220px] w-[540px] -translate-x-1/2 rounded-full bg-[#A81038]/10 blur-3xl" />

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <p className="mb-1.5 text-lg font-extrabold tracking-tight text-[#141112] sm:text-2xl lg:text-3xl">
              à¦¬à¦¿à¦œà§Ÿà§‡à¦° à¦†à¦¨à¦¨à§à¦¦ à¦¦à§à¦¬à¦¿à¦—à§à¦£ à¦•à¦°à§à¦¨ à¦¸à§à¦°à¦•à§à¦·à¦¾à¦° à¦¸à¦¾à¦¥à§‡
            </p>
            <h1 className="inline-block bg-gradient-to-r from-[#7A0926] via-[#C81042] to-[#EA580C] bg-clip-text text-4xl font-black leading-none tracking-tight text-transparent drop-shadow-[0_6px_18px_rgba(168,16,56,0.2)] sm:text-5xl lg:text-[58px]">
              Flat Discount {liveOfferPct || 32}%
            </h1>
            <div className="mx-auto mt-2.5 h-1.5 w-28 rounded-full bg-gradient-to-r from-[#A81038] via-[#E11D48] to-amber-400" />

            <p className="mx-auto mt-2.5 max-w-2xl text-sm font-medium text-gray-700 sm:text-base">
              à¦¸à¦¾à¦°à¦¾ à¦¬à¦¾à¦‚à¦²à¦¾à¦¦à§‡à¦¶à§‡ à¦¦à§à¦°à§à¦¤ à¦¹à§‹à¦® à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿, à¦•à§à¦¯à¦¾à¦¶ à¦…à¦¨ à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦“{' '}
              <span className="font-extrabold text-[#048A5A] underline decoration-emerald-400 underline-offset-4">à§§à§¦à§¦% à¦—à§‹à¦ªà¦¨à§€à§Ÿ à¦ªà§à¦¯à¦¾à¦•à§‡à¦œà¦¿à¦‚</span>à¥¤
            </p>

            <div className="mx-auto mt-6 max-w-2xl rounded-2xl border-2 border-[#A81038]/30 bg-white p-4 shadow-[0_16px_40px_-12px_rgba(168,16,56,0.25)] sm:mt-7 sm:p-6">
              <div className="mb-4 flex items-center justify-center gap-2.5">
                <span className="relative flex h-3.5 w-3.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#A81038] opacity-75" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-[#A81038]" />
                </span>
                <span className="text-sm font-extrabold tracking-tight text-[#141112] sm:text-lg">
                  à¦…à¦«à¦¾à¦° à¦¶à§‡à¦· à¦¹à¦¤à§‡ à¦¬à¦¾à¦•à¦¿ à¦®à¦¾à¦¤à§à¦°:
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 sm:gap-4">
                <div className="flex flex-col items-center">
                  <div className="countdown-box flex h-[64px] min-w-[54px] flex-col items-center justify-center rounded-2xl border-2 border-[#A81038] bg-gradient-to-b from-[#24191D] to-[#141112] px-1.5 shadow-[0_10px_25px_-5px_rgba(168,16,56,0.35),inset_0_1px_0_rgba(255,255,255,0.14)] sm:h-[106px] sm:min-w-[96px] sm:px-2">
                    <span className="text-2xl font-black leading-none tracking-tight text-white tabular-nums sm:text-5xl">
                      {padBn(countdown.days)}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-extrabold text-gray-800 sm:mt-2 sm:text-sm">à¦¦à¦¿à¦¨</span>
                </div>

                <span className="-mt-5 text-xl font-black text-[#A81038] sm:-mt-6 sm:text-4xl">:</span>

                <div className="flex flex-col items-center">
                  <div className="countdown-box flex h-[64px] min-w-[54px] flex-col items-center justify-center rounded-2xl border-2 border-[#A81038] bg-gradient-to-b from-[#24191D] to-[#141112] px-1.5 shadow-[0_10px_25px_-5px_rgba(168,16,56,0.35),inset_0_1px_0_rgba(255,255,255,0.14)] sm:h-[106px] sm:min-w-[96px] sm:px-2">
                    <span className="text-2xl font-black leading-none tracking-tight text-white tabular-nums sm:text-5xl">
                      {padBn(countdown.hours)}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-extrabold text-gray-800 sm:mt-2 sm:text-sm">à¦˜à¦£à§à¦Ÿà¦¾</span>
                </div>

                <span className="-mt-5 text-xl font-black text-[#A81038] sm:-mt-6 sm:text-4xl">:</span>

                <div className="flex flex-col items-center">
                  <div className="countdown-box flex h-[64px] min-w-[54px] flex-col items-center justify-center rounded-2xl border-2 border-[#A81038] bg-gradient-to-b from-[#24191D] to-[#141112] px-1.5 shadow-[0_10px_25px_-5px_rgba(168,16,56,0.35),inset_0_1px_0_rgba(255,255,255,0.14)] sm:h-[106px] sm:min-w-[96px] sm:px-2">
                    <span className="text-2xl font-black leading-none tracking-tight text-amber-300 tabular-nums sm:text-5xl">
                      {padBn(countdown.minutes)}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-extrabold text-gray-800 sm:mt-2 sm:text-sm">à¦®à¦¿à¦¨à¦¿à¦Ÿ</span>
                </div>

                <span className="-mt-5 text-xl font-black text-[#A81038] sm:-mt-6 sm:text-4xl">:</span>

                <div className="flex flex-col items-center">
                  <div className="countdown-box flex h-[64px] min-w-[54px] flex-col items-center justify-center rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-[#24191D] to-[#141112] px-1.5 shadow-[0_10px_25px_-5px_rgba(168,16,56,0.35),inset_0_1px_0_rgba(255,255,255,0.14)] sm:h-[106px] sm:min-w-[96px] sm:px-2">
                    <span className="text-2xl font-black leading-none tracking-tight text-amber-400 tabular-nums sm:text-5xl">
                      {padBn(countdown.seconds)}
                    </span>
                  </div>
                  <span className="mt-1.5 text-[11px] font-extrabold text-[#A81038] sm:mt-2 sm:text-sm">à¦¸à§‡à¦•à§‡à¦¨à§à¦¡</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10 sm:px-6">
          <section id="best-deals" className="scroll-mt-24">
            <div className="mb-7 text-center">
              <h2 className="text-2xl font-black text-[#141112] sm:text-3xl">ðŸ”¥ Best Deals</h2>
              <p className="mt-1.5 text-sm font-bold text-[#A81038]">
                Flat {bestDealPct}% OFF on Top Picks â€” Maximum Savings Per Piece
              </p>
            </div>

            {catalogLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="aspect-[3/5] animate-pulse rounded-3xl border border-gray-200 bg-gray-100" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {bestDealProducts.map((p) => (
                  <OfferProductCard
                    key={p.id}
                    product={p}
                    priority
                    qty={productQty(p)}
                    onInc={() => change(p.id, undefined, 1)}
                    onDec={() => change(p.id, undefined, -1)}
                    onOrderNow={() => orderNow(p)}
                    onChooseOptions={() => setVariantFor(p)}
                    onQuickView={() => setQuickView(p)}
                    onMediaClick={() => addFromPhoto(p)}
                  />
                ))}
              </div>
            )}
          </section>

          <div className="border-t border-gray-200" />

          <section id="combo-pack" className="scroll-mt-24">
            <div className="mb-7 text-center">
              <h2 className="text-2xl font-black text-[#141112] sm:text-3xl">Combo Offer</h2>
              <p className="mt-1.5 text-sm font-semibold text-[#870B2B]/80">
                Save {comboPct}% on Curated Multi-Pack Combos
              </p>
            </div>

            {catalogLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="aspect-[3/5] animate-pulse rounded-3xl border border-gray-200 bg-gray-100" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {comboProducts.map((p) => (
                  <OfferProductCard
                    key={p.id}
                    product={p}
                    qty={productQty(p)}
                    onInc={() => change(p.id, undefined, 1)}
                    onDec={() => change(p.id, undefined, -1)}
                    onOrderNow={() => orderNow(p)}
                    onChooseOptions={() => setVariantFor(p)}
                    onQuickView={() => setQuickView(p)}
                    onMediaClick={() => addFromPhoto(p)}
                  />
                ))}
              </div>
            )}
          </section>

          <div className="border-t border-gray-200" />

          <section id="single-pack" className="scroll-mt-24">
            <div className="mb-7 text-center">
              <h2 className="text-2xl font-black text-[#141112] sm:text-3xl">Smart Saver</h2>
              <p className="mt-1.5 text-sm font-semibold text-[#870B2B]/80">
                Flat {singlePct}% OFF on Everyday Essential Packs
              </p>
            </div>

            {catalogLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {[0, 1].map((i) => (
                  <div key={i} className="aspect-[3/5] animate-pulse rounded-3xl border border-gray-200 bg-gray-100" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {singleProducts.map((p) => (
                  <OfferProductCard
                    key={p.id}
                    product={p}
                    qty={productQty(p)}
                    onInc={() => change(p.id, undefined, 1)}
                    onDec={() => change(p.id, undefined, -1)}
                    onOrderNow={() => orderNow(p)}
                    onChooseOptions={() => setVariantFor(p)}
                    onQuickView={() => setQuickView(p)}
                    onMediaClick={() => addFromPhoto(p)}
                  />
                ))}
              </div>
            )}
          </section>

          <section ref={checkoutRef} id="checkout-section" className="scroll-mt-24 border-t border-gray-200 pt-8">
            <div className="mb-6">
              <h2 className="text-xl font-black text-[#141112] sm:text-2xl">
                {L('Enter delivery details to confirm your order', 'à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦¤à¦¥à§à¦¯ à¦¦à¦¿à§Ÿà§‡ à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦¨à¦«à¦¾à¦°à§à¦® à¦•à¦°à§à¦¨')}
              </h2>
              <p className="mt-0.5 text-sm text-gray-600">
                à¦¨à¦¿à¦šà§‡à¦° à¦¤à¦¥à§à¦¯à¦—à§à¦²à§‹ à¦ªà§‚à¦°à¦£ à¦•à¦°à§‡ à¦•à§à¦¯à¦¾à¦¶ à¦…à¦¨ à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿à¦¤à§‡ à¦–à§à¦¬ à¦¸à¦¹à¦œà§‡à¦‡ à¦…à¦°à§à¦¡à¦¾à¦° à¦¸à¦®à§à¦ªà¦¨à§à¦¨ à¦•à¦°à§à¦¨
              </p>
            </div>

            <form onSubmit={submit} noValidate className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-7">
                <CheckoutCard step={1} title={L('Contact details', 'à¦¯à§‹à¦—à¦¾à¦¯à§‹à¦—à§‡à¦° à¦¤à¦¥à§à¦¯')}>
                  <div className="space-y-4">
                    <Field
                      label={L('Full name', 'à¦ªà§à¦°à§‹ à¦¨à¦¾à¦®')}
                      required={isFieldRequired('name')}
                      optional={isFieldOptional('name')}
                      error={errors.name}
                    >
                      <input
                        value={form.name}
                        autoComplete="name"
                        placeholder={L('Enter your full name', 'à¦†à¦ªà¦¨à¦¾à¦° à¦ªà§à¦°à§‹ à¦¨à¦¾à¦® à¦²à¦¿à¦–à§à¦¨')}
                        onChange={(e) => setField('name', e.target.value)}
                        onBlur={() => validate('name')}
                        className={inputCls(!!errors.name)}
                      />
                    </Field>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                      <Field
                        label={L('Mobile number', 'à¦®à§‹à¦¬à¦¾à¦‡à¦² à¦¨à¦®à§à¦¬à¦°')}
                        required={isFieldRequired('phone')}
                        optional={isFieldOptional('phone')}
                        error={errors.phone}
                      >
                        <div
                          className={`flex overflow-hidden rounded-xl border bg-white transition focus-within:border-[#A81038] focus-within:ring-2 focus-within:ring-rose-100 ${
                            errors.phone ? 'border-[#A81038]' : 'border-gray-300'
                          }`}
                        >
                          <span className="inline-flex select-none items-center border-r border-gray-200 bg-gray-50 px-3 font-mono text-xs font-bold text-gray-700">
                            01
                          </span>
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={9}
                            autoComplete="tel-national"
                            placeholder="7XXXXXXXX"
                            value={bdPhoneSuffix(form.phone)}
                            onChange={(e) => {
                              const suffix = sanitizeBdPhoneSuffix(e.target.value)
                              setForm((f) => ({ ...f, phone: suffix ? `01${suffix}` : '' }))
                              setErrors((cur) => ({
                                ...cur,
                                phone:
                                  suffix.length > 0 && suffix.length < 9
                                    ? L('Please enter a valid 11-digit mobile number', 'à¦†à¦ªà¦¨à¦¾à¦° à§§à§§ à¦¡à¦¿à¦œà¦¿à¦Ÿà§‡à¦° à¦­à§à¦¯à¦¾à¦²à¦¿à¦¡ à¦¨à¦¾à¦®à§à¦¬à¦¾à¦°à¦Ÿà¦¿ à¦‡à¦¨à¦ªà§à¦Ÿ à¦•à¦°à§à¦¨')
                                    : undefined,
                              }))
                            }}
                            onBlur={() => validate('phone')}
                            className="w-full min-w-0 bg-transparent px-3 py-2.5 font-mono text-sm text-gray-900 outline-none placeholder:text-gray-400"
                          />
                        </div>
                      </Field>

                      {isFieldShown('email') && (
                        <Field
                          label={L('Email', 'à¦‡à¦®à§‡à¦‡à¦²')}
                          required={isFieldRequired('email')}
                          optional={isFieldOptional('email')}
                          error={errors.email}
                        >
                          <input
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={(e) => setField('email', e.target.value)}
                            onBlur={() => validate('email')}
                            className={inputCls(!!errors.email)}
                          />
                        </Field>
                      )}
                    </div>
                  </div>
                </CheckoutCard>

                <CheckoutCard step={2} title={L('Delivery address', 'à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦ à¦¿à¦•à¦¾à¦¨à¦¾')}>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                      <Field
                        label={L('District', 'à¦œà§‡à¦²à¦¾')}
                        required={isFieldRequired('district')}
                        optional={isFieldOptional('district')}
                        error={errors.district}
                      >
                        <SearchableSelect
                          value={form.district}
                          options={DISTRICTS}
                          placeholder={L('Select district', 'à¦œà§‡à¦²à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨')}
                          invalid={!!errors.district}
                          onChange={(v) => {
                            setForm((f) => ({ ...f, district: v, thana: '' }))
                            setErrors((e) => ({ ...e, district: undefined, thana: undefined }))
                          }}
                          onClear={() => setForm((f) => ({ ...f, district: '', thana: '' }))}
                        />
                      </Field>

                      {isFieldShown('thana') && (
                        <Field
                          label={L('Thana / Upazila', 'à¦¥à¦¾à¦¨à¦¾ / à¦‰à¦ªà¦œà§‡à¦²à¦¾')}
                          required={isFieldRequired('thana')}
                          optional={isFieldOptional('thana')}
                          error={errors.thana}
                        >
                          <SearchableSelect
                            value={form.thana}
                            options={thanas}
                            invalid={!!errors.thana}
                            disabled={!form.district || thanasLoading}
                            placeholder={
                              !form.district
                                ? L('Select a district first', 'à¦†à¦—à§‡ à¦œà§‡à¦²à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨')
                                : thanasLoading
                                  ? L('Loadingâ€¦', 'à¦²à§‹à¦¡ à¦¹à¦šà§à¦›à§‡â€¦')
                                  : L('Select a thana', 'à¦¥à¦¾à¦¨à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨')
                            }
                            emptyText={thanas.length ? undefined : L('No thanas found for this district', 'à¦à¦‡ à¦œà§‡à¦²à¦¾à¦° à¦•à§‹à¦¨à§‹ à¦¥à¦¾à¦¨à¦¾ à¦ªà¦¾à¦“à¦¯à¦¼à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿')}
                            onChange={(v) => setField('thana', v)}
                            onClear={() => setField('thana', '')}
                          />
                        </Field>
                      )}
                    </div>

                    <Field
                      label={L('Full address', 'à¦¬à¦¿à¦¸à§à¦¤à¦¾à¦°à¦¿à¦¤ à¦ à¦¿à¦•à¦¾à¦¨à¦¾')}
                      required={isFieldRequired('address')}
                      optional={isFieldOptional('address')}
                      error={errors.address}
                    >
                      <textarea
                        rows={2}
                        autoComplete="street-address"
                        placeholder={L('House no., road no., area, landmarkâ€¦', 'à¦¬à¦¾à§œà¦¿ à¦¨à¦‚, à¦°à§‹à¦¡ à¦¨à¦‚, à¦à¦²à¦¾à¦•à¦¾, à¦²à§à¦¯à¦¾à¦¨à§à¦¡à¦®à¦¾à¦°à§à¦• à¦²à¦¿à¦–à§à¦¨...')}
                        value={form.address}
                        onChange={(e) => setField('address', e.target.value)}
                        onBlur={() => validate('address')}
                        className={`${inputCls(!!errors.address)} resize-none`}
                      />
                    </Field>

                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-950">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#048A5A]" />
                      <span>
                        à¦—à¦¿à¦«à¦Ÿ à¦¬à¦•à§à¦¸à§‡ à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦•à¦°à¦¾ à¦¹à¦¬à§‡à¥¤ à¦ªà¦¾à¦°à§à¦¸à§‡à¦²à§‡à¦° à¦‰à¦ªà¦°à§‡ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿà§‡à¦° à¦•à§‹à¦¨à§‹ à¦¨à¦¾à¦® à¦¬à¦¾ à¦¬à¦¿à¦¬à¦°à¦£ à¦²à§‡à¦–à¦¾ à¦¥à¦¾à¦•à¦¬à§‡ à¦¨à¦¾à¥¤
                      </span>
                    </div>
                  </div>
                </CheckoutCard>
              </div>

              <aside className="sticky top-20 rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-base font-extrabold text-[#141112] sm:text-lg">{L('Order summary', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦¸à¦¾à¦®à¦¾à¦°à¦¿')}</h3>
                  <span className="rounded-full bg-[#FFF1F4] px-2.5 py-1 text-xs font-bold text-[#A81038] tabular-nums">
                    {count} à¦Ÿà¦¿ à¦†à¦‡à¦Ÿà§‡à¦®
                  </span>
                </div>

                <div className="my-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {lines.length ? (
                    lines.map((l) => (
                      <div
                        key={keyOf(l.product.id, l.variant?.id)}
                        className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-2.5"
                      >
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-white">
                          {l.product.images[0] && <img src={l.product.images[0]} alt="" className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-[#141112]">{l.product.name}</p>
                          {l.variant && <p className="text-xs text-gray-500">{l.variant.label}</p>}
                          <div className="mt-1.5 inline-flex items-center rounded-full border border-gray-200 bg-white">
                            <button
                              type="button"
                              onClick={() => change(l.product.id, l.variant?.id, -1)}
                              aria-label={`${l.product.name} ${L('decrease quantity', 'à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦•à¦®à¦¾à¦¨')}`}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-6 text-center text-xs font-extrabold tabular-nums">{l.qty}</span>
                            <button
                              type="button"
                              onClick={() => change(l.product.id, l.variant?.id, 1)}
                              aria-label={`${l.product.name} ${L('increase quantity', 'à¦ªà¦°à¦¿à¦®à¦¾à¦£ à¦¬à¦¾à¦¡à¦¼à¦¾à¦¨')}`}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <p className="text-sm font-extrabold text-[#141112] tabular-nums">{taka(l.unitPrice * l.qty)}</p>
                          <button
                            type="button"
                            onClick={() => removeLine(l.product.id, l.variant?.id)}
                            aria-label={`${l.product.name} ${L('remove', 'à¦®à§à¦›à§à¦¨')}`}
                            className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#A81038] hover:text-[#870B2B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{L('Remove', 'à¦®à§à¦›à§à¦¨')}</span>
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl border border-dashed border-gray-200 py-5 text-center text-sm text-gray-500">
                      {L('No products selected yet.', 'à¦à¦–à¦¨à§‹ à¦•à§‹à¦¨à§‹ à¦ªà§à¦°à§‹à¦¡à¦¾à¦•à§à¦Ÿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à¦¾ à¦¹à¦¯à¦¼à¦¨à¦¿à¥¤')}
                    </p>
                  )}
                </div>

                <div className="space-y-2 border-t border-gray-100 pt-3.5 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>à¦¸à¦¾à¦¬à¦Ÿà§‹à¦Ÿà¦¾à¦²</span>
                    <span className="font-bold text-gray-900 tabular-nums">{taka(subtotal)}</span>
                  </div>
                  {totalSavings > 0 && (
                    <div className="flex justify-between text-xs font-bold text-[#048A5A]">
                      <span>à¦«à§à¦²à§à¦¯à¦¾à¦¶ à¦¸à§‡à¦² à¦¸à¦¾à¦¶à§à¦°à§Ÿ (à¦¡à¦¿à¦¸à¦•à¦¾à¦‰à¦¨à§à¦Ÿ)</span>
                      <span className="tabular-nums">- {taka(totalSavings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-600">
                    <span>
                      à¦¡à§‡à¦²à¦¿à¦­à¦¾à¦°à¦¿ à¦šà¦¾à¦°à§à¦œ{' '}
                      {form.district && <span className="text-xs text-gray-400">({ZONE_LABEL[zone]})</span>}
                    </span>
                    <span className="font-bold text-gray-900 tabular-nums">
                      {count === 0 ? (
                        'â€”'
                      ) : addressKnown ? (
                        taka(shipping)
                      ) : (
                        <span className="text-xs font-medium text-gray-500">à¦œà§‡à¦²à¦¾ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨à§‡à¦° à¦ªà¦° à¦¯à§‹à¦— à¦¹à¦¬à§‡</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-dashed border-gray-200 pt-2.5 text-base font-extrabold text-[#141112]">
                    <span>à¦¸à¦°à§à¦¬à¦®à§‹à¦Ÿ à¦ªà§à¦°à¦¦à§‡à§Ÿ</span>
                    <span className="text-xl font-black text-[#A81038] tabular-nums">{taka(total)}</span>
                  </div>
                </div>

                {CHECKOUT_CAPTCHA && <Turnstile ref={captchaRef} onToken={setCaptcha} />}

                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#A81038] px-5 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-[#870B2B] disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{submitting ? L('Placing orderâ€¦', 'à¦…à¦°à§à¦¡à¦¾à¦° à¦ªà§à¦°à¦•à§à¦°à¦¿à¦¯à¦¼à¦¾à¦§à§€à¦¨â€¦') : 'à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦¨à¦«à¦¾à¦°à§à¦® à¦•à¦°à§à¦¨'}</span>
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>

                <input
                  className="absolute -left-[9999px] size-px opacity-0"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </aside>
            </form>
          </section>
        </div>
      </main>

      <div className="offer-font fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(0,0,0,0.06)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#A81038] text-white shadow-xs transition hover:bg-[#870B2B]"
              aria-label="à¦•à¦¾à¦°à§à¦Ÿ à¦–à§à¦²à§à¦¨"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#141112] px-1 text-[11px] font-extrabold text-white tabular-nums">
                {count}
              </span>
            </button>

            <div className="min-w-0 leading-tight">
              <div className="whitespace-nowrap text-[11px] font-medium text-gray-500 tabular-nums sm:text-xs">
                à¦¸à¦°à§à¦¬à¦®à§‹à¦Ÿ ({count}):
              </div>
              <div className="text-base font-black text-[#A81038] tabular-nums sm:text-xl">{taka(total)}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={goCheckout}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#A81038] px-3.5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#870B2B] sm:gap-2 sm:px-5 sm:text-sm"
          >
            <span>à¦…à¦°à§à¦¡à¦¾à¦° à¦•à¦°à§à¦¨</span>
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      <OfferCart
        lines={cartLines}
        count={count}
        subtotal={subtotal}
        discount={discount}
        discountPercent={tier?.off}
        shipping={shipping}
        addressKnown={addressKnown}
        total={total}
        onCheckout={goCheckout}
        open={cartOpen}
        onOpenChange={setCartOpen}
        hideFab
      />

      <VariantDialog product={variantFor} onOpenChange={(o) => !o && setVariantFor(null)} qtyOf={qtyOf} change={change} />
      <QuickViewDialog product={quickView} onOpenChange={(o) => !o && setQuickView(null)} />
      <OrderConfirmModal
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false)
        }}
        onConfirm={confirmPlaceOrder}
        submitting={submitting}
        customer={{ name: form.name, phone: normalizePhone(form.phone) || form.phone, email: form.email }}
        total={total}
        lang={LANG}
      />
    </>
  )
}

// Renders a numbered step card inside the single-page checkout form
const CheckoutCard = ({ step, title, children }: { step: number; title: string; children: ReactNode }) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs sm:p-6">
    <div className="mb-4 flex items-center gap-2.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF1F4] text-xs font-extrabold text-[#A81038]">
        {bn(step)}
      </span>
      <h3 className="text-base font-extrabold text-[#141112] sm:text-lg">{title}</h3>
    </div>
    {children}
  </div>
)

// Renders a labeled form field with optional indicator and validation error
const Field = ({
  label,
  required,
  optional,
  error,
  className = '',
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  error?: string
  className?: string
  children: ReactNode
}) => (
  <div className={className}>
    <label className="mb-1.5 block text-xs font-bold text-gray-700 sm:text-sm">
      {label} {required && <span className="text-[#A81038]">*</span>}
      {optional && <span className="font-normal text-gray-400"> {L('(optional)', '(à¦à¦šà§à¦›à¦¿à¦•)')}</span>}
    </label>
    {children}
    {error && (
      <p data-error className="mt-1 text-xs font-medium text-[#A81038]">
        {error}
      </p>
    )}
  </div>
)
