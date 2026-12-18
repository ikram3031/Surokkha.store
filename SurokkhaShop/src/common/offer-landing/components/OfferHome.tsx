import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, CheckCircle2, Loader2, Lock, Truck, Wallet, Minus, Plus, Trash2 } from 'lucide-react'
import { toast } from '@offer/components/ui/toast'
import { Button } from '@offer/components/ui/button'
import { TrialPackSection } from '@offer/components/offer/TrialPackSection'
import { OfferCart, type CartLine } from '@offer/components/offer/OfferCart'
import { getTrialPack, type GroupOffer } from '@offer/lib/api/groupOffers'
import { OfferProductCard } from '@offer/components/offer/OfferProductCard'
import { SearchableSelect, type SelectOption } from '@offer/components/offer/SearchableSelect'
import { useOfferCatalog } from '@offer/hooks/useCatalogProducts'
import { useLandingPageConfig } from '@offer/hooks/useLandingPageConfig'
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from '@offer/components/offer/Turnstile'

// Turnstile is off on checkout for now (it blocked real buyers); the backend check is off too
const CHECKOUT_CAPTCHA = false && !!TURNSTILE_SITE_KEY
import { QuickViewDialog, VariantDialog } from '@offer/components/offer/ProductDialogs'
import {
  READY_COMBOS_TITLE,
  DISCOUNT_TIERS,
  FREE_DELIVERY_THRESHOLD,
  qualifiesForFreeDelivery,
  nextTier,
  tierFor,
  MAX_QTY_PER_ORDER,
  DELIVERY,
  deliveryZone,
  ZONE_LABEL,
  variantPrice,
  type OfferProduct,
  type OfferVariant,
} from '@offer/data/offerProducts'

import { api } from '@offer/lib/api/client'
import { checkPhone } from '@offer/lib/api/orders'
import { bdPhoneSuffix, normalizePhone, sanitizeBdPhoneSuffix } from '@offer/lib/checkout'
import { pixelTrack as track } from '@offer/lib/pixel'
import { firstTime, isFieldOptional, isFieldRequired, isFieldShown, noteAction, OrderConfirmModal, placeOrder, trackClickedPurchase, useCheckoutLead, validateCustomerField, validateCustomerForm, type TrackLine } from '@offer/lib/checkout-core'
import { newEventId, trackAddToCart, trackViewContent } from '@offer/lib/api/events'
import { trackProductEvents, trackProductView } from '@offer/lib/api/productEvents'
import { bn, taka } from '@offer/lib/bn'
import { L, LANG } from '@offer/lib/i18n'
import { STORE_WHATSAPP_NUMBER } from '@offer/lib/siteConfig'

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

// value: Pathao spelling the thana API and orders use; label: Bangla name from the store DB
const DISTRICTS: SelectOption[] = [
  { value: "Cox's Bazar", label: "Cox's Bazar · কক্সবাজার" },
  { value: 'Kishoreganj', label: 'Kishoreganj · কিশোরগঞ্জ' },
  { value: 'Kurigram', label: 'Kurigram · কুড়িগ্রাম' },
  { value: 'Cumilla', label: 'Cumilla · কুমিল্লা' },
  { value: 'Kushtia', label: 'Kushtia · কুষ্টিয়া' },
  { value: 'Khagrachari', label: 'Khagrachari · খাগড়াছড়ি' },
  { value: 'Khulna', label: 'Khulna · খুলনা' },
  { value: 'Gaibandha', label: 'Gaibandha · গাইবান্ধা' },
  { value: 'Gazipur', label: 'Gazipur · গাজীপুর' },
  { value: 'Gopalgonj', label: 'Gopalgonj · গোপালগঞ্জ' },
  { value: 'Chittagong', label: 'Chittagong · চট্টগ্রাম' },
  { value: 'Chandpur', label: 'Chandpur · চাঁদপুর' },
  { value: 'Chapainawabganj', label: 'Chapainawabganj · চাঁপাইনবাবগঞ্জ' },
  { value: 'Chuadanga', label: 'Chuadanga · চুয়াডাঙ্গা' },
  { value: 'Joypurhat', label: 'Joypurhat · জয়পুরহাট' },
  { value: 'Jamalpur', label: 'Jamalpur · জামালপুর' },
  { value: 'Jhalokathi', label: 'Jhalokathi · ঝালকাঠি' },
  { value: 'Jhenidah', label: 'Jhenidah · ঝিনাইদহ' },
  { value: 'Tangail', label: 'Tangail · টাঙ্গাইল' },
  { value: 'Thakurgaon', label: 'Thakurgaon · ঠাকুরগাঁও' },
  { value: 'Dhaka', label: 'Dhaka · ঢাকা' },
  { value: 'Dinajpur', label: 'Dinajpur · দিনাজপুর' },
  { value: 'Naogaon', label: 'Naogaon · নওগাঁ' },
  { value: 'Narail', label: 'Narail · নড়াইল' },
  { value: 'Narshingdi', label: 'Narshingdi · নরসিংদী' },
  { value: 'Natore', label: 'Natore · নাটোর' },
  { value: 'Narayanganj', label: 'Narayanganj · নারায়ণগঞ্জ' },
  { value: 'Nilphamari', label: 'Nilphamari · নীলফামারী' },
  { value: 'Netrakona', label: 'Netrakona · নেত্রকোণা' },
  { value: 'Noakhali', label: 'Noakhali · নোয়াখালী' },
  { value: 'Panchagarh', label: 'Panchagarh · পঞ্চগড়' },
  { value: 'Patuakhali', label: 'Patuakhali · পটুয়াখালী' },
  { value: 'Pabna', label: 'Pabna · পাবনা' },
  { value: 'Pirojpur', label: 'Pirojpur · পিরোজপুর' },
  { value: 'Faridpur', label: 'Faridpur · ফরিদপুর' },
  { value: 'Feni', label: 'Feni · ফেনী' },
  { value: 'Bogra', label: 'Bogra · বগুড়া' },
  { value: 'Barguna', label: 'Barguna · বরগুনা' },
  { value: 'Barisal', label: 'Barisal · বরিশাল' },
  { value: 'Bagerhat', label: 'Bagerhat · বাগেরহাট' },
  { value: 'Bandarban', label: 'Bandarban · বান্দরবান' },
  { value: 'B. Baria', label: 'Brahmanbaria · ব্রাহ্মণবাড়িয়া' },
  { value: 'Bhola', label: 'Bhola · ভোলা' },
  { value: 'Mymensingh', label: 'Mymensingh · ময়মনসিংহ' },
  { value: 'Magura', label: 'Magura · মাগুরা' },
  { value: 'Madaripur', label: 'Madaripur · মাদারীপুর' },
  { value: 'Manikganj', label: 'Manikganj · মানিকগঞ্জ' },
  { value: 'Munsiganj', label: 'Munsiganj · মুন্সীগঞ্জ' },
  { value: 'Meherpur', label: 'Meherpur · মেহেরপুর' },
  { value: 'Moulvibazar', label: 'Moulvibazar · মৌলভীবাজার' },
  { value: 'Jashore', label: 'Jashore · যশোর' },
  { value: 'Rangpur', label: 'Rangpur · রংপুর' },
  { value: 'Rangamati', label: 'Rangamati · রাঙ্গামাটি' },
  { value: 'Rajbari', label: 'Rajbari · রাজবাড়ী' },
  { value: 'Rajshahi', label: 'Rajshahi · রাজশাহী' },
  { value: 'Lakshmipur', label: 'Lakshmipur · লক্ষ্মীপুর' },
  { value: 'Lalmonirhat', label: 'Lalmonirhat · লালমনিরহাট' },
  { value: 'Shariatpur', label: 'Shariatpur · শরীয়তপুর' },
  { value: 'Sherpur', label: 'Sherpur · শেরপুর' },
  { value: 'Satkhira', label: 'Satkhira · সাতক্ষীরা' },
  { value: 'Sirajganj', label: 'Sirajganj · সিরাজগঞ্জ' },
  { value: 'Sylhet', label: 'Sylhet · সিলেট' },
  { value: 'Sunamganj', label: 'Sunamganj · সুনামগঞ্জ' },
  { value: 'Habiganj', label: 'Habiganj · হবিগঞ্জ' },
]

type FieldKey = 'name' | 'phone' | 'email' | 'district' | 'thana' | 'address'
type CheckoutForm = Record<FieldKey | 'note', string>

const inputCls = (bad: boolean) =>
  `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#dc143c] ${
    bad ? 'border-[#dc143c]' : 'border-gray-300'
  }`


// Selection key: product id, plus variant id on variable products
const keyOf = (productId: string, variantId?: string) => (variantId ? `${productId}:${variantId}` : productId)

// The "Surokkha Trial Pack" group product (Dashboard → Products → Group Offers). Only its products and the
// minimum pieces are used here; the page's common tier discount applies to everything.
const TRIAL_GROUP_SLUG = 'surokkha-trial-pack'
/** Trial Pack pieces are added one at a time; the order needs this many in total */
const TRIAL_MIN_PIECES = 6



export function OfferHome() {
  const { singleProducts, focusedProducts, comboProducts, loading: catalogLoading } = useOfferCatalog()
  const products = useMemo(
    () => [...singleProducts, ...focusedProducts, ...comboProducts],
    [singleProducts, focusedProducts, comboProducts],
  )
  const [trial, setTrial] = useState<GroupOffer | null>(null)
  const [trialQty, setTrialQty] = useState<Record<string, number>>({})
  const { tiers: discountTiers } = useLandingPageConfig('offer')
  const [trialPick, setTrialPick] = useState<Record<string, number>>({})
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
  const captchaRef = useRef<TurnstileHandle>(null)

  // Validates a single customer field using shared checkout-core rules
  const validate = (key: FieldKey, value = form[key]) => {
    const skipThana = !!(form.district && !thanasLoading && thanas.length === 0)
    const msg = validateCustomerField(key, value, { lang: LANG, skipThana })
    setErrors((e) => ({ ...e, [key]: msg }))
    return !msg
  }
  const setField = (key: FieldKey | 'note', value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (key !== 'note') setErrors((e) => ({ ...e, [key]: undefined }))
  }

  useEffect(() => {
    const controller = new AbortController()
    getTrialPack(TRIAL_GROUP_SLUG, { signal: controller.signal })
      .then((offer) => setTrial(offer))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  // Catalog ad links (?product=<did>) open that product's Details on arrival
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('product')
    const p = id && products.find((x) => x.id === id)
    if (p) setQuickView(p)
  }, [products])

  // Thanas come from the store's Pathao-synced location API
  useEffect(() => {
    setThanas([])
    if (!form.district) return
    const controller = new AbortController()
    setThanasLoading(true)
    api
      .get<{ data?: { name: string; bnName?: string }[] }>(`/locations/districts/${encodeURIComponent(form.district)}/thanas`, undefined, {
        signal: controller.signal,
      })
      .then((res) => setThanas((res?.data ?? []).map((t) => ({ value: t.name, label: t.bnName && t.bnName !== t.name ? `${t.name} · ${t.bnName}` : t.name })).sort((x, y) => x.label.localeCompare(y.label))))
      .catch(() => {
        if (!controller.signal.aborted) setThanas([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setThanasLoading(false)
      })
    return () => controller.abort()
  }, [form.district])
  const [submitting, setSubmitting] = useState(false)
  const submitLock = useRef(false)
  const [placed, setPlaced] = useState<string | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const checkoutRef = useRef<HTMLElement>(null)

  const qtyOf = (productId: string, variantId?: string) => qty[keyOf(productId, variantId)] ?? 0
  const productQty = (p: OfferProduct) =>
    p.variants?.length ? p.variants.reduce((s, v) => s + qtyOf(p.id, v.id), 0) : qtyOf(p.id)

  const lines = useMemo(
    () =>
      products.flatMap((p): { product: OfferProduct; variant?: OfferVariant; qty: number }[] =>
        p.variants?.length
          ? p.variants.map((v) => ({ product: p, variant: v, qty: qty[keyOf(p.id, v.id)] ?? 0 }))
          : [{ product: p, variant: undefined, qty: qty[p.id] ?? 0 }],
      )
        .filter((l) => l.qty > 0)
        .map((l) => ({ ...l, unitPrice: variantPrice(l.product, l.variant) })),
    [products, qty],
  )

  // Trial Pack pieces live in the same order; the tiered discount below counts them like any other product
  const trialLines = (trial?.products ?? [])
    .filter((p) => (trialQty[p.id] ?? 0) > 0)
    .map((p) => ({ product: p, qty: trialQty[p.id] }))
  const trialCount = trialLines.reduce((s, l) => s + l.qty, 0)
  const trialSubtotal = trialLines.reduce((s, l) => s + l.product.unitPrice * l.qty, 0)
  const count = lines.reduce((s, l) => s + l.qty, 0) + trialCount
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0) + trialSubtotal
  const activeTiers = discountTiers.length ? discountTiers : DISCOUNT_TIERS
  const comboSubtotal = subtotal
  const tier = tierFor(comboSubtotal, activeTiers)
  const next = nextTier(comboSubtotal, activeTiers)
  const discount = tier ? Math.round((comboSubtotal * tier.off) / 100) : 0
  const discountedSubtotal = Math.max(0, subtotal - discount)
  const isFreeDelivery = count > 0 && qualifiesForFreeDelivery(discountedSubtotal)
  const zone = deliveryZone(form.district, form.thana)
  const addressKnown = !!form.district
  const baseShipping = count === 0 || !addressKnown ? 0 : DELIVERY[zone]
  const shipping = isFreeDelivery ? 0 : baseShipping
  const total = discountedSubtotal + shipping
  const topTier = activeTiers[activeTiers.length - 1]
  const freeThresholdLabel = bn(FREE_DELIVERY_THRESHOLD.toLocaleString('en-IN'))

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

  // Opening a product's quick view counts as a product view, deduplicated against AddToCart's ViewContent
  useEffect(() => {
    if (!quickView) return
    const contentId = quickView.sku || quickView.id
    sendViewContent(contentId, quickView.slug || quickView.id, quickView.name, quickView.price)
  }, [quickView])

  const fail = (message: string) => {
    toast.error(message)
    return false
  }

  /** Adds/removes one piece; returns false when the change was refused (stock or order limits). */
  const change = (productId: string, variantId: string | undefined, delta: number): boolean => {
    const k = keyOf(productId, variantId)
    const cur = qty[k] ?? 0
    if (delta > 0) {
      const p = products.find((x) => x.id === productId)!
      const v = p.variants?.find((x) => x.id === variantId)
      if (!(v ? v.inStock : p.inStock)) return fail(L('Sorry, this is out of stock right now', 'দুঃখিত, এটি এখন স্টকে নেই'))
      if (count >= MAX_QTY_PER_ORDER) return fail(L(`You can order up to ${bn(MAX_QTY_PER_ORDER)} items in one order`, `এক অর্ডারে সর্বোচ্চ ${bn(MAX_QTY_PER_ORDER)}টি আইটেম অর্ডার করা যাবে`))
    }
    if (delta > 0) {
      const p = products.find((x) => x.id === productId)!
      const v = p.variants?.find((x) => x.id === variantId)
      sendAddToCart(v?.sku || p.sku || p.id, p.slug || p.id, v ? `${p.name} (${v.label})` : p.name, variantPrice(p, v), 1)
    }
    setQty((q) => ({ ...q, [k]: Math.max(0, cur + delta) }))
    return true
  }


  const goCheckout = () => {
    if (!count) return toast.error(L('Please select at least one product first', 'অনুগ্রহ করে আগে অন্তত একটি প্রোডাক্ট নির্বাচন করুন'))
    checkoutRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Take a whole line (a product, or one variant of it) out of the order
  const removeLine = (productId: string, variantId?: string) =>
    setQty((q) => {
      const next = { ...q }
      delete next[keyOf(productId, variantId)]
      return next
    })

  // Click on a product photo: add it; products that need options or are out of stock open their view instead
  const addFromPhoto = (p: OfferProduct) => {
    if (p.variants?.length) return setVariantFor(p)
    if (!p.inStock) return setQuickView(p)
    if (change(p.id, undefined, 1)) toast.success(L(`${p.name} added to your order`, `${p.name} অর্ডারে যোগ করা হয়েছে`))
  }

  const trialMin = Math.max(1, trial?.minPerProduct || 1)

  /** Steps one Trial Pack product: the first piece jumps to the minimum, going below the minimum clears it. */
  const stepTrial = (id: string, delta: 1 | -1): boolean => {
    const p = trial?.products.find((x) => x.id === id)
    if (!p) return false
    const cur = trialQty[id] ?? 0
    let n = cur
    if (delta === 1) {
      if (!p.inStock) return fail(L('Sorry, this is out of stock right now', 'দুঃখিত, এটি এখন স্টকে নেই'))
      n = cur === 0 ? trialMin : cur + 1
      if (count - cur + n > MAX_QTY_PER_ORDER) return fail(L(`You can order up to ${bn(MAX_QTY_PER_ORDER)} items in one order`, `এক অর্ডারে সর্বোচ্চ ${bn(MAX_QTY_PER_ORDER)}টি আইটেম অর্ডার করা যাবে`))
      sendAddToCart(p.did, p.slug || p.did, p.name, p.unitPrice, n - cur)
    } else n = cur <= trialMin ? 0 : cur - 1
    setTrialQty((q) => ({ ...q, [id]: n }))
    return true
  }

  const pickedPieces = Object.values(trialPick).reduce((s, n) => s + n, 0)
  const pickedAmount = (trial?.products ?? []).reduce((s, p) => s + (trialPick[p.id] ?? 0) * p.unitPrice, 0)

  /** Choosing pieces inside the Trial Pack section only; nothing reaches the cart yet. */
  const pickTrial = (id: string, delta: 1 | -1) => {
    const p = trial?.products.find((x) => x.id === id)
    if (!p) return
    if (delta === 1) {
      if (!p.inStock) return void fail(L('Sorry, this is out of stock right now', 'দুঃখিত, এটি এখন স্টকে নেই'))
    }
    setTrialPick((q) => {
      const c = q[id] ?? 0
      // First Add puts the minimum in; stepping below the minimum takes the piece out
      const n = delta === 1 ? (c === 0 ? trialMin : c + 1) : c <= trialMin ? 0 : c - 1
      const next = { ...q }
      if (n === 0) delete next[id]
      else next[id] = n
      return next
    })
  }

  /** The Trial Pack's single Add to cart: needs the minimum pieces, then moves the whole pick into the cart. */
  const addTrialPackToCart = () => {
    if (!trial) return false
    if (pickedPieces < TRIAL_MIN_PIECES)
      return fail(L(`Pick at least ${bn(TRIAL_MIN_PIECES)} pieces for the Trial Pack (you have ${bn(pickedPieces)})`, `ট্রায়াল প্যাকের জন্য কমপক্ষে ${bn(TRIAL_MIN_PIECES)} পিস বাছাই করুন (আপনি নিয়েছেন ${bn(pickedPieces)})`))
    if (count + pickedPieces > MAX_QTY_PER_ORDER) return fail(L(`You can order up to ${bn(MAX_QTY_PER_ORDER)} items in one order`, `এক অর্ডারে সর্বোচ্চ ${bn(MAX_QTY_PER_ORDER)}টি আইটেম অর্ডার করা যাবে`))
    setTrialQty((q) => {
      const next = { ...q }
      for (const [id, n] of Object.entries(trialPick)) next[id] = (next[id] ?? 0) + n
      return next
    })
    sendAddToCart(trial.did, `combo:${trial.slug}`, trial.name, pickedAmount, 1)
    setTrialPick({})
    toast.success(L(`${trial.name} added to your order`, `${trial.name} অর্ডারে যোগ করা হয়েছে`))
    return true
  }

  const removeTrialLine = (id: string) =>
    setTrialQty((q) => {
      const next = { ...q }
      delete next[id]
      return next
    })

  // One list for the floating cart: ordinary products and Trial Pack pieces
  const cartLines: CartLine[] = [
    ...lines.map((l) => ({
      key: keyOf(l.product.id, l.variant?.id),
      name: l.product.name,
      sub: l.variant?.label,
      image: l.product.images[0],
      qty: l.qty,
      amount: l.unitPrice * l.qty,
      onDec: () => change(l.product.id, l.variant?.id, -1),
      onInc: () => change(l.product.id, l.variant?.id, 1),
      onRemove: () => removeLine(l.product.id, l.variant?.id),
    })),
    ...trialLines.map(({ product: p, qty: q }) => ({
      key: `trial:${p.id}`,
      name: p.name,
      sub: trial?.name,
      image: undefined,
      qty: q,
      amount: p.unitPrice * q,
      onDec: () => stepTrial(p.id, -1),
      onInc: () => stepTrial(p.id, 1),
      onRemove: () => removeTrialLine(p.id),
    })),
  ]

  // Lists the order lines for the pixel and product funnel events
  const trackLines = (): TrackLine[] => [
    ...lines.map((l) => ({ id: l.variant?.sku || l.product.sku || l.product.id, slug: l.product.slug || l.product.id, name: l.product.name, price: l.unitPrice, qty: l.qty })),
    ...trialLines.map((l) => ({ id: l.product.did, slug: l.product.slug || l.product.did, name: l.product.name, price: l.product.unitPrice, qty: l.qty })),
  ]

  // Abandoned-checkout capture, shared with every checkout through the checkout core
  const leadSubmitting = useCheckoutLead(() => ({
    fullName: count ? form.name : '',
    phone: count ? form.phone : '',
    email: count ? form.email : '',
    address: form.address,
    district: form.district,
    thana: form.thana,
    cartTotal: Math.max(0, subtotal - discount),
    items: [
      ...lines.map((l) => ({
        slug: l.product.did,
        name: l.variant ? `${l.product.name} (${l.variant.label})` : l.product.name,
        quantity: l.qty,
        unitPrice: l.unitPrice,
      })),
      ...trialLines.map(({ product: p, qty: q }) => ({ slug: p.did, name: p.name, quantity: q, unitPrice: p.unitPrice })),
    ],
  }), [form.name, form.phone, form.email, form.address, form.district, form.thana, subtotal, count])

  // Validates form, checks spam list and captcha, fires ClickedPurchase, and opens confirmation modal
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!count) return toast.error(L('Please select at least one product first', 'অনুগ্রহ করে আগে অন্তত একটি প্রোডাক্ট নির্বাচন করুন'))
    if (trial && trialCount > 0 && trialCount < TRIAL_MIN_PIECES)
      return toast.error(L(`Take at least ${bn(TRIAL_MIN_PIECES)} pieces of ${trial.name}, or remove them`, `${trial.name}-এর কমপক্ষে ${bn(TRIAL_MIN_PIECES)} পিস নিন, অথবা মুছে ফেলুন`))
    const skipThana = !!(form.district && !thanasLoading && thanas.length === 0)
    const formErrors = validateCustomerForm(form, { lang: LANG, skipThana })
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors)
      setTimeout(() => document.querySelector('[data-error]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
      return
    }
    if (CHECKOUT_CAPTCHA && !captcha) return toast.error(L('Please complete the "I am not a robot" check before ordering', 'অর্ডারের আগে "আমি রোবট নই" যাচাই সম্পন্ন করুন'))

    const phone = normalizePhone(form.phone)
    if (submitLock.current) return
    submitLock.current = true
    setSubmitting(true)
    try {
      const flagged = await checkPhone(phone.slice(-10)).catch(() => null)
      if (flagged?.isFake) {
        const msg = flagged.message || L('Please use a different valid phone number.', 'অনুগ্রহ করে অন্য একটি সঠিক মোবাইল নম্বর ব্যবহার করুন।')
        setErrors({ phone: msg })
        throw new Error(msg)
      }
      const email = form.email.trim().toLowerCase()
      if (email) {
        const flaggedEmail = await checkPhone('', email).catch(() => null)
        if (flaggedEmail?.isFake) {
          const msg = flaggedEmail.message || L('Please use a different email.', 'অনুগ্রহ করে অন্য একটি ইমেইল ব্যবহার করুন।')
          setErrors({ email: msg })
          throw new Error(msg)
        }
      }
      submitLock.current = false
      setSubmitting(false)
      // Delivery charge stays out of the tracked value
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
      toast.error(err instanceof Error ? err.message : L('Could not place the order, please try again', 'অর্ডার সম্পন্ন করা যায়নি, আবার চেষ্টা করুন'))
      captchaRef.current?.reset()
    }
  }

  // Places the order after the user confirms inside the modal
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
        items: [
          ...lines.map((l) => ({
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
          ...trialLines.map(({ product: p, qty: q }) => ({
            name: p.name,
            quantity: q,
            unitPrice: p.unitPrice,
            size: `Group Offer: ${trial!.name}`,
            productId: p.id,
            itemId: '',
            productDid: p.did,
            itemType: 'product' as const,
            sku: p.did,
            image: p.image,
          })),
        ],
        subtotal,
        discount,
        shippingFee: shipping,
        total,
      })
      if (!res.ok) throw new Error(res.reason === 'contact_required' ? 'CONTACT_REQUIRED' : res.message)
      const orderNumber = res.orderNumber
      const itemSummary = [
        ...lines.map((l) => `• ${l.variant ? `${l.product.name} (${l.variant.label})` : l.product.name} × ${l.qty} (৳${l.unitPrice * l.qty})`),
        ...trialLines.map(({ product: p, qty: q }) => `• ${p.name} × ${q} (৳${p.unitPrice * q})`),
      ]
      const waMessage = [
        'অর্ডার কনফার্মেশন:',
        orderNumber ? `অর্ডার নম্বর: ${orderNumber}` : '',
        ...itemSummary,
        discount > 0 ? `কম্বো ছাড়: -৳${discount}` : '',
        isFreeDelivery ? 'ডেলিভারি চার্জ: ফ্রি' : `ডেলিভারি চার্জ: ৳${shipping}`,
        `সর্বমোট: ৳${total}`,
        `নাম: ${form.name.trim()}`,
        `ফোন: ${phone}`,
        `ঠিকানা: ${[form.address.trim(), form.thana, form.district].filter(Boolean).join(', ')}`,
        form.note.trim() ? `নোট: ${form.note.trim()}` : '',
      ].filter(Boolean).join('\n')
      const nextWaUrl = openWhatsAppDirect(waMessage)
      setWaUrl(nextWaUrl)
      setConfirmOpen(false)
      setPlaced(orderNumber)
      setQty({})
      setTrialQty({})
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setConfirmOpen(false)
      toast.error(
        err instanceof Error && err.message === 'CONTACT_REQUIRED'
          ? L('Sorry, this order cannot be placed online. Please contact us.', 'দুঃখিত, এই অর্ডারটি অনলাইনে করা যাচ্ছে না। অনুগ্রহ করে আমাদের সাথে যোগাযোগ করুন।')
          : err instanceof Error ? err.message : L('Could not place the order, please try again', 'অর্ডার সম্পন্ন করা যায়নি, আবার চেষ্টা করুন'),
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
      <main className="offer-font flex min-h-[60dvh] items-center justify-center bg-white px-4 py-12">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
          <CheckCircle2 className="mx-auto size-14 text-primary" />
          <h1 className="mt-4 text-2xl font-bold">{L('Order placed!', 'অর্ডার সম্পন্ন হয়েছে!')}</h1>
          {placed && <p className="mt-2 text-gray-600">{L('Order number:', 'অর্ডার নম্বর:')} <b className="text-foreground">{placed}</b></p>}
          <p className="mt-2 text-sm text-gray-600">{L('Our team will call you shortly to confirm your order.', 'অর্ডার কনফার্ম করতে হোয়াটসঅ্যাপে মেসেজ পাঠান অথবা আমাদের টিম শীঘ্রই কল করবে।')}</p>
          <div className="mt-6 flex flex-col gap-3">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                {L('Confirm on WhatsApp', 'WhatsApp-এ অর্ডার কনফার্ম করুন')}
              </a>
            )}
            <Button variant="outline" className="rounded-full" onClick={() => setPlaced(null)}>{L('Order again', 'আবার অর্ডার করুন')}</Button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <>
      <main className="bg-white pb-40 leading-relaxed antialiased offer-font">
        <section className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
          <div className="mx-auto mb-6 max-w-3xl text-center sm:mb-8">
            <h1 className="text-2xl font-bold leading-snug sm:text-4xl lg:text-5xl">
              <span className="text-black">{L('Build your own ', 'নিজের পছন্দে ')}</span>
              <span className="offer-combo">{L('combo', 'কম্বো')}</span>
              <span className="text-black">{L(' your way', ' বানান')}</span>
            </h1>
            <p className="mt-2 text-sm text-gray-600 sm:text-base">
              {L(`Discounts start at ${taka(activeTiers[0].min)} — the more you buy, the more you save, up to`, `${taka(activeTiers[0].min)} থেকে ছাড় শুরু — যত বেশি কিনবেন, তত বেশি সাশ্রয়, সর্বোচ্চ`)}{' '}
              <b className="text-emerald-600">{bn(topTier.off)}%</b>!
            </p>
            <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2 sm:gap-3">
              {activeTiers.map((t) => {
                const on = tier && t.min <= tier.min
                return (
                  <div key={t.min}
                    className={`rounded-xl border-2 px-1 py-2 transition ${on ? 'border-emerald-500 bg-emerald-50' : 'border-dashed border-gray-200'}`}>
                    <p className={`text-base font-bold sm:text-lg ${on ? 'text-emerald-600' : 'text-rose-600'}`}>{bn(t.off)}% {L('off', 'ছাড়')}</p>
                    <p className="text-[11px] text-gray-600 sm:text-xs">{L(`on orders of ${taka(t.min)}+`, `${taka(t.min)}+ অর্ডারে`)}</p>
                  </div>
                )
              })}
            </div>
            <div
              className={`mx-auto mt-3 inline-flex max-w-md items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-xs font-bold transition sm:text-sm ${
                isFreeDelivery
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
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
                      `Free delivery unlocked on orders over ${taka(FREE_DELIVERY_THRESHOLD)}!`,
                      `${freeThresholdLabel} টাকার উপরে অর্ডারে ফ্রি ডেলিভারি আনলক হয়েছে!`,
                    )
                  : L(
                      `Free delivery on orders over ${taka(FREE_DELIVERY_THRESHOLD)}`,
                      `${freeThresholdLabel} টাকার উপরে অর্ডারে ফ্রি ডেলিভারি`,
                    )}
              </span>
            </div>
          </div>
          {catalogLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="aspect-[3/5] animate-pulse rounded-3xl border border-gray-200 bg-gray-100" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
              {singleProducts.map((p) => (
                <OfferProductCard
                  key={p.id}
                  product={p}
                  priority
                  qty={productQty(p)}
                  onInc={() => change(p.id, undefined, 1)}
                  onDec={() => change(p.id, undefined, -1)}
                  onChooseOptions={() => setVariantFor(p)}
                  onQuickView={() => setQuickView(p)}
                  onMediaClick={() => addFromPhoto(p)}
                />
              ))}
            </div>
          )}
        </section>

        {trial && (
          <TrialPackSection
            offer={trial}
            qty={trialPick}
            onStep={pickTrial}
            onConfirm={addTrialPackToCart}
            onReset={() => setTrialPick({})}
            subtotal={pickedAmount}
            minPieces={TRIAL_MIN_PIECES}
          />
        )}

        <section className="bg-rose-50">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-3 px-4 py-8 sm:grid-cols-3">
            {[
              { icon: Lock, t: L('Secure packaging', 'নিরাপদ প্যাকেজিং'), d: L('Sealed so it arrives intact', 'সিল করা, অক্ষত অবস্থায় পৌঁছাবে') },
              { icon: Truck, t: L('Nationwide delivery', 'সারা দেশে ডেলিভারি'), d: L(`${taka(DELIVERY.dhakaCity)} in Dhaka, ${taka(DELIVERY.outsideDhaka)} elsewhere · Free over ${taka(FREE_DELIVERY_THRESHOLD)}`, `ঢাকায় ${taka(DELIVERY.dhakaCity)}, অন্যত্র ${taka(DELIVERY.outsideDhaka)} · ${taka(FREE_DELIVERY_THRESHOLD)}+ অর্ডারে ফ্রি`) },
              { icon: Wallet, t: L('Cash on delivery', 'ক্যাশ অন ডেলিভারি'), d: L('Pay when you receive the product', 'পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন') },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
                <Icon className="size-6 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="text-sm text-gray-600">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {(catalogLoading || focusedProducts.length > 0 || comboProducts.length > 0) && (
          <section className="bg-white">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
              <div className="mx-auto mb-6 max-w-2xl text-center">
                <h2 className="text-2xl font-bold text-black sm:text-3xl">{READY_COMBOS_TITLE}</h2>
                <p className="mt-2 text-sm text-gray-600 sm:text-base">বাছাই করা কম্বো প্যাক — এক ক্লিকেই যোগ করুন।</p>
              </div>
              <div className="space-y-4 sm:space-y-5">
                {focusedProducts.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
                    {focusedProducts.map((p) => (
                      <OfferProductCard
                        key={p.id}
                        product={p}
                        qty={productQty(p)}
                        onInc={() => change(p.id, undefined, 1)}
                        onDec={() => change(p.id, undefined, -1)}
                        onChooseOptions={() => setVariantFor(p)}
                        onQuickView={() => setQuickView(p)}
                        onMediaClick={() => addFromPhoto(p)}
                      />
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
                  {catalogLoading &&
                    [0, 1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="aspect-[3/5] animate-pulse rounded-3xl border border-gray-200 bg-gray-100" />
                    ))}
                  {comboProducts.map((p) => (
                    <OfferProductCard
                      key={p.id}
                      product={p}
                      qty={productQty(p)}
                      onInc={() => change(p.id, undefined, 1)}
                      onDec={() => change(p.id, undefined, -1)}
                      onChooseOptions={() => setVariantFor(p)}
                      onQuickView={() => setQuickView(p)}
                      onMediaClick={() => addFromPhoto(p)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Checkout: always the last block on the page */}
        <section ref={checkoutRef} id="checkout" className="scroll-mt-4 border-t border-gray-200 bg-gray-50">
          <div className="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-8 lg:py-12">
            <div className="mb-4 sm:mb-6">
              <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{L('Enter delivery details to confirm your order', 'ডেলিভারি তথ্য দিয়ে অর্ডার কনফার্ম করুন')}</h2>
            </div>

            <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
              <div className="min-w-0 space-y-4 sm:space-y-6">
                <CheckoutCard step={1} title={L('Contact details', 'যোগাযোগের তথ্য')}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                    <Field label={L('Full name', 'পূর্ণ নাম')} required={isFieldRequired('name')} optional={isFieldOptional('name')} error={errors.name} className="sm:col-span-2">
                      <input value={form.name} autoComplete="name" placeholder={L('Enter your full name', 'আপনার পূর্ণ নাম লিখুন')}
                        onChange={(e) => setField('name', e.target.value)} onBlur={() => validate('name')}
                        className={inputCls(!!errors.name)} />
                    </Field>
                    <Field label={L('Mobile number', 'মোবাইল নম্বর')} required={isFieldRequired('phone')} optional={isFieldOptional('phone')} error={errors.phone}>
                      <div className={`flex rounded-lg border bg-white transition focus-within:border-[#dc143c] ${
                        errors.phone ? 'border-[#dc143c]' : 'border-gray-300'}`}>
                        <span className="flex select-none items-center border-r border-gray-300 px-3 font-mono text-sm font-semibold text-gray-700">01</span>
                        <input type="tel" inputMode="numeric" maxLength={9} autoComplete="tel-national" placeholder="7XXXXXXXX"
                          value={bdPhoneSuffix(form.phone)} onChange={(e) => {
                            const suffix = sanitizeBdPhoneSuffix(e.target.value)
                            setForm((f) => ({ ...f, phone: suffix ? `01${suffix}` : '' }))
                            setErrors((cur) => ({
                              ...cur,
                              phone: suffix.length > 0 && suffix.length < 9
                                ? L('Please enter a valid 11-digit mobile number', 'আপনার ১১ ডিজিটের ভ্যালিড নাম্বারটি ইনপুট করুন')
                                : undefined,
                            }))
                          }}
                          onBlur={() => validate('phone')}
                          className="w-full min-w-0 bg-transparent px-3.5 py-2.5 font-mono text-sm text-gray-900 outline-none placeholder:text-gray-400" />
                      </div>
                    </Field>
                    {isFieldShown('email') && (
                      <Field label={L('Email', 'ইমেইল')} required={isFieldRequired('email')} optional={isFieldOptional('email')} error={errors.email}>
                        <input type="email" autoComplete="email" placeholder="you@example.com" value={form.email}
                          onChange={(e) => setField('email', e.target.value)} onBlur={() => validate('email')}
                          className={inputCls(!!errors.email)} />
                        <p className="mt-1 text-xs font-medium text-emerald-700">
                          {L('Register for membership to enjoy an extra 5% discount', 'মেম্বারশিপ রেজিস্ট্রেশন করে অতিরিক্ত ৫% ছাড় উপভোগ করুন')}
                        </p>
                      </Field>
                    )}
                  </div>
                </CheckoutCard>

                <CheckoutCard step={2} title={L('Delivery address', 'ডেলিভারি ঠিকানা')}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                    <Field label={L('District', 'জেলা')} required={isFieldRequired('district')} optional={isFieldOptional('district')} error={errors.district}>
                      <SearchableSelect value={form.district} options={DISTRICTS} placeholder={L('Select district', 'জেলা নির্বাচন করুন')}
                        invalid={!!errors.district}
                        onChange={(v) => {
                          setForm((f) => ({ ...f, district: v, thana: '' }))
                          setErrors((e) => ({ ...e, district: undefined, thana: undefined }))
                        }}
                        onClear={() => setForm((f) => ({ ...f, district: '', thana: '' }))} />
                    </Field>
                    {isFieldShown('thana') && (
                      <Field label={L('Thana / Upazila', 'থানা / উপজেলা')} required={isFieldRequired('thana')} optional={isFieldOptional('thana')} error={errors.thana}>
                        <SearchableSelect value={form.thana} options={thanas} invalid={!!errors.thana}
                          disabled={!form.district || thanasLoading}
                          placeholder={!form.district ? L('Select a district first', 'আগে জেলা নির্বাচন করুন') : thanasLoading ? L('Loading…', 'লোড হচ্ছে…') : L('Select a thana', 'থানা নির্বাচন করুন')}
                          emptyText={thanas.length ? undefined : L('No thanas found for this district', 'এই জেলার কোনো থানা পাওয়া যায়নি')}
                          onChange={(v) => setField('thana', v)}
                          onClear={() => setField('thana', '')} />
                      </Field>
                    )}
                    <Field label={L('Full address', 'বিস্তারিত ঠিকানা')} required={isFieldRequired('address')} optional={isFieldOptional('address')} error={errors.address} className="sm:col-span-2">
                      <textarea rows={3} autoComplete="street-address" placeholder={L('House no., road no., area, landmark…', 'বাড়ি নং, রোড নং, এলাকা, পরিচিত স্থান…')}
                        value={form.address} onChange={(e) => setField('address', e.target.value)} onBlur={() => validate('address')}
                        className={`${inputCls(!!errors.address)} resize-none`} />
                    </Field>
                  </div>
                </CheckoutCard>
              </div>

              <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                  <h3 className="mb-2 text-base font-semibold text-gray-900">{L('Order summary', 'অর্ডার সামারি')}</h3>
                  {lines.length || trialLines.length ? (
                    <ul className="divide-y divide-gray-200">
                      {lines.map((l) => (
                        <li key={keyOf(l.product.id, l.variant?.id)} className="flex items-center gap-3 py-3">
                          <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                            {l.product.images[0] && <img src={l.product.images[0]} alt="" className="h-full w-full object-cover" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">{l.product.name}</p>
                            {l.variant && <p className="text-xs text-gray-400">{l.variant.label}</p>}
                            <div className="mt-1.5 inline-flex items-center rounded-full border border-gray-200">
                              <button
                                type="button"
                                onClick={() => change(l.product.id, l.variant?.id, -1)}
                                aria-label={`${l.product.name} ${L('decrease quantity', 'পরিমাণ কমান')}`}
                                className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{bn(l.qty)}</span>
                              <button
                                type="button"
                                onClick={() => change(l.product.id, l.variant?.id, 1)}
                                aria-label={`${l.product.name} ${L('increase quantity', 'পরিমাণ বাড়ান')}`}
                                className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                              >
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <p className="text-sm font-medium text-gray-900">{taka(l.unitPrice * l.qty)}</p>
                            <button
                              type="button"
                              onClick={() => removeLine(l.product.id, l.variant?.id)}
                              aria-label={`${l.product.name} ${L('remove', 'মুছুন')}`}
                              className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="size-3.5" /> {L('Remove', 'মুছুন')}
                            </button>
                          </div>
                        </li>
                      ))}
                      {trialLines.map(({ product: p, qty: q }) => (
                        <li key={`trial:${p.id}`} className="flex items-center gap-3 py-3">
                          <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-rose-50" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-gray-900">{p.name}</p>
                            <p className="text-xs text-gray-400">{trial!.name}</p>
                            <div className="mt-1.5 inline-flex items-center rounded-full border border-gray-200">
                              <button
                                type="button"
                                onClick={() => stepTrial(p.id, -1)}
                                aria-label={`${p.name} ${L('decrease quantity', 'পরিমাণ কমান')}`}
                                className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                              >
                                <Minus className="size-3.5" />
                              </button>
                              <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{bn(q)}</span>
                              <button
                                type="button"
                                onClick={() => stepTrial(p.id, 1)}
                                aria-label={`${p.name} ${L('increase quantity', 'পরিমাণ বাড়ান')}`}
                                className="flex size-7 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
                              >
                                <Plus className="size-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <p className="text-sm font-medium text-gray-900">{taka(p.unitPrice * q)}</p>
                            <button
                              type="button"
                              onClick={() => removeTrialLine(p.id)}
                              aria-label={`${p.name} ${L('remove', 'মুছুন')}`}
                              className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="size-3.5" /> {L('Remove', 'মুছুন')}
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-3 text-sm text-gray-500">{L('No products selected yet.', 'এখনো কোনো প্রোডাক্ট নির্বাচন করা হয়নি।')}</p>
                  )}

                  <dl className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm">
                    <div className="flex justify-between"><dt className="text-gray-500">{L('Subtotal', 'সাবটোটাল')}</dt><dd>{taka(subtotal)}</dd></div>
                    {tier && (
                      <div className="flex justify-between">
                        <dt className="text-gray-500">{L('Combo discount', 'কম্বো ছাড়')} ({bn(tier.off)}%)</dt>
                        <dd className="text-emerald-600">−{taka(discount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt className="text-gray-500">
                        {L('Delivery charge', 'ডেলিভারি চার্জ')}{' '}
                        {form.district && <span className="text-xs text-gray-400">({ZONE_LABEL[zone]})</span>}
                      </dt>
                      <dd>
                        {!count ? (
                          '—'
                        ) : isFreeDelivery ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                            {addressKnown && baseShipping > 0 && (
                              <s className="text-xs font-normal text-gray-400">{taka(baseShipping)}</s>
                            )}
                            <span>{L('FREE', 'ফ্রি')}</span>
                          </span>
                        ) : addressKnown ? (
                          taka(shipping)
                        ) : (
                          <span className="text-gray-500">{L('Added after you choose your district', 'জেলা নির্বাচনের পর যোগ হবে')}</span>
                        )}
                      </dd>
                    </div>
                    {count > 0 && (
                      <div
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          isFreeDelivery ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-50 text-gray-600'
                        }`}
                      >
                        <Truck className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        <span>
                          {isFreeDelivery
                            ? L('Free delivery applied on this order!', 'এই অর্ডারে ফ্রি ডেলিভারি প্রযোজ্য হয়েছে!')
                            : L(
                                `Free delivery on ${taka(FREE_DELIVERY_THRESHOLD)}+ after discount`,
                                `ছাড়ের পর ${taka(FREE_DELIVERY_THRESHOLD)}+ অর্ডারে ফ্রি ডেলিভারি`,
                              )}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-semibold">
                      <dt>{L('Grand total', 'সর্বমোট প্রদেয়')}</dt><dd className="text-[#b80f31]">{taka(total)}</dd>
                    </div>
                  </dl>

                  {CHECKOUT_CAPTCHA && <Turnstile ref={captchaRef} onToken={setCaptcha} />}

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      count === 0 ||
                      (!!trial && trialCount > 0 && trialCount < TRIAL_MIN_PIECES) ||
                      Object.keys(validateCustomerForm(form, { lang: LANG, skipThana: !!(form.district && !thanasLoading && thanas.length === 0) })).length > 0 ||
                      (CHECKOUT_CAPTCHA && !captcha)
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#dc143c] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#b80f31] focus:outline-none focus:ring-2 focus:ring-[#dc143c]/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    {submitting ? L('Placing order…', 'অর্ডার প্রক্রিয়াধীন…') : L('Order now', 'অর্ডার করুন')}
                  </button>
                  <input className="absolute -left-[9999px] size-px opacity-0" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>
              </aside>
            </form>
          </div>
        </section>
      </main>

      {/* Fixed bottom bar: discount-tier progress + jump to checkout */}
      <div className="offer-font fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.08)] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <p className="truncate text-xs text-foreground sm:text-sm">
            {next ? (
              <>
                {L('Add', 'আরও')} <b className="text-rose-600">{taka(next.min - comboSubtotal)}</b> {L('more to get', 'যোগ করলে পাবেন')}{' '}
                <b className="rounded bg-emerald-100 px-1 text-emerald-700">{bn(next.off)}% {L('off', 'ছাড়')}</b>
                {tier && <> · {L('you now get', 'এখন পাচ্ছেন')} <b className="text-emerald-600">{bn(tier.off)}%</b></>}
              </>
            ) : (
              <>🎉 {L('You get the maximum', 'আপনি পাচ্ছেন সর্বোচ্চ')} <b className="rounded bg-emerald-100 px-1 text-emerald-700">{bn(topTier.off)}% {L('off', 'ছাড়')}</b>!</>
            )}
          </p>
          <div className="relative mt-2 h-2.5 rounded-full bg-gray-200">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-300"
              style={{ width: `${Math.min(comboSubtotal / topTier.min, 1) * 100}%` }} />
            {activeTiers.map((t) => (
              <span key={t.min} style={{ left: `${(t.min / topTier.min) * 100}%` }}
                className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${
                  comboSubtotal >= t.min ? 'bg-emerald-600' : 'bg-gray-300'}`} />
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="leading-tight">
              <p className="text-xs text-gray-600">
                {bn(count)} {count === 1 ? L('item', 'টি আইটেম') : L('items', 'টি আইটেম')}
                {discount > 0 && <span className="ml-1.5 font-semibold text-emerald-600">{L('You save', 'সাশ্রয়')} {taka(discount)}</span>}
              </p>
              {/* Product price only (after the discount); delivery is shown separately and added in the checkout summary */}
              <p className="text-xl font-bold text-rose-600">
                {taka(discountedSubtotal)}
                {discount > 0 && <s className="ml-1.5 text-sm font-normal text-gray-600">{taka(subtotal)}</s>}
                {count > 0 && (
                  isFreeDelivery ? (
                    <span className="ml-2 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 align-middle text-xs font-semibold text-emerald-700">
                      {L('Free delivery', 'ফ্রি ডেলিভারি')}
                    </span>
                  ) : (
                    <span className="ml-2 hidden text-xs font-normal text-gray-600 sm:inline">
                      {addressKnown ? `+ ${taka(shipping)} ${L('delivery', 'ডেলিভারি')}` : L('+ delivery (added at checkout)', '+ ডেলিভারি (চেকআউটে যোগ হবে)')}
                    </span>
                  )
                )}
              </p>
            </div>
            <Button onClick={goCheckout} disabled={count === 0} className="h-11 rounded-full px-6">
              অর্ডার করুন <ArrowRight />
            </Button>
          </div>
        </div>
      </div>

      <OfferCart
        lines={cartLines}
        count={count}
        subtotal={subtotal}
        discount={discount}
        discountPercent={tier?.off}
        shipping={shipping}
        baseShipping={baseShipping}
        isFreeDelivery={isFreeDelivery}
        addressKnown={addressKnown}
        total={total}
        onCheckout={goCheckout}
      />

      <VariantDialog product={variantFor} onOpenChange={(o) => !o && setVariantFor(null)} qtyOf={qtyOf} change={change} />
      <QuickViewDialog product={quickView} onOpenChange={(o) => !o && setQuickView(null)} />
      <OrderConfirmModal
        open={confirmOpen}
        onClose={() => { if (!submitting) setConfirmOpen(false) }}
        onConfirm={confirmPlaceOrder}
        submitting={submitting}
        customer={{ name: form.name, phone: normalizePhone(form.phone) || form.phone, email: form.email }}
        total={total}
        lang={LANG}
      />
    </>
  )
}

function CheckoutCard({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-5 flex items-center gap-2 text-base font-semibold text-gray-900">
        <span className="grid size-6 place-items-center rounded-full bg-[#dc143c]/15 text-xs text-[#b80f31]">{bn(step)}</span>
        {title}
      </h3>
      {children}
    </div>
  )
}

function Field({ label, required, optional, error, className = '', children }: {
  label: string
  required?: boolean
  optional?: boolean
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-gray-900">
        {label} {required && <span className="text-[#b80f31]">*</span>}
        {optional && <span className="text-xs font-normal text-gray-400">{L('(optional)', '(ঐচ্ছিক)')}</span>}
      </label>
      {children}
      {error && <p data-error className="mt-1 text-xs text-[#b80f31]">{error}</p>}
    </div>
  )
}
