import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useProducts } from "@/hooks/use-products";
import { useItems } from "@/hooks/use-items";
import { useProductCollections } from "@/config/productCollections";
import { CustomOrderSiteModal } from "./CustomOrderSiteModal";
import { useDistricts, useThanas } from "@/hooks/use-locations";
import { apiClient, baseURL, getApiBaseUrl } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { useCategories, useBrands } from "@/lib/category-cache";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowLeft,
  CheckCircle,
  Package,
  Boxes,
  X,
  Layers,
  Tag,
  Truck,
  FileText,
  Percent,
  CircleDollarSign,
  User,
  Mail,
  AlertTriangle,
  UserCheck,
  RotateCcw,
  MessageCircle,
  Loader2,
} from "lucide-react";

import { effectivePrice, formatBDT } from "@/utils/orderHelper";
import { clientConfig } from "@/clientConfig";
import { resolvePaymentOptions, getPaymentMethodLabel } from "@/utils/orderDetailsHelper";
import { DistrictCombobox, ThanaCombobox } from "@/components/orders/LocationCombobox";
import { useCustomerSearch, formatPhoneForOrderInput } from "@/hooks/use-customers";
import {
  CustomerSuggestionsDropdown,
  SelectedCustomerBanner,
} from "@/components/orders/CustomerLookup";
import { SendOrderInvoiceModal } from "@/components/dashboard/orders/SendOrderInvoiceModal";
import { useSitesData } from "@/pages/sites/useSitesData";
import { CartPriceInput, CustomItemCard } from "@/components/orders/CartLineEditors";
import { shareInvoiceOnWhatsApp, completePendingWhatsAppShare } from "@/utils/invoiceImage";
import { PageHeader } from '@/components/ui/page-header';
import { MobileActionBar } from '@/components/common/MobileActionBar';

// Modal dialog for selecting product variation & quantity
const ProductAddDialog = ({ product, onClose, onAddToCart }) => {
  const { t } = useTranslation();
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const isVariant = product.type === "variant" && (product?.variants?.length ?? 0) > 0;
  const simplePrice = effectivePrice(product.price, product.offerPrice ?? null);
  const variantPrice = selectedVariant
    ? effectivePrice(selectedVariant.price, selectedVariant.offerPrice ?? null)
    : null;

  const displayPrice = isVariant ? variantPrice : simplePrice;
  const lineTotal = displayPrice != null ? displayPrice * quantity : null;
  const canAdd = isVariant ? selectedVariant !== null : true;

  const handleAdd = () => {
    if (!canAdd || displayPrice === null) return;

    const cartKey = isVariant
      ? `${product.id}__${selectedVariant.size}`
      : product.id;

    const rawId = product.id || product._id || "";
    const isItem = product.itemType === "item" || product.entityType === "item";

    onAddToCart({
      id: cartKey,
      name: isVariant
        ? `${product.name} (${selectedVariant.size})`
        : product.name,
      price: displayPrice,
      quantity,
      image: product.image,
      sku: isVariant ? selectedVariant.sku || product.sku : product.sku,
      size: isVariant ? selectedVariant.size : "",
      productId: !isItem ? rawId : "",
      itemId: isItem ? rawId : "",
      itemType: isItem ? "item" : "product",
      productDid: product.did || product.sku || "",
    });

    setSelectedVariant(null);
    setQuantity(1);
    onClose();
  };

  return (
    <Dialog
      open={product !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold leading-snug pr-6">
            {product.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isVariant
              ? t("products.attributes_variations", "Select a size / variation to add to cart")
              : t("orders.select_product", "Confirm quantity to add")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 -mt-1">
          <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0 border border-border">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Package className="h-6 w-6 text-muted-foreground/30" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <p className="text-xs text-muted-foreground">{product.sku}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <Badge
                variant="secondary"
                className="text-[10px] px-1.5 py-0 gap-1"
              >
                {isVariant ? (
                  <>
                    <Layers className="h-2.5 w-2.5" /> {t("products.attributes_variations", "Variable")}
                  </>
                ) : (
                  <>
                    <Tag className="h-2.5 w-2.5" /> {t("products.stock_status", "Simple")}
                  </>
                )}
              </Badge>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {product.category}
              </Badge>
            </div>
          </div>
        </div>

        {!isVariant && (
          <div className="bg-muted/50 rounded-lg px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">{formatBDT(simplePrice)}</p>
              {product.offerPrice != null &&
                product.offerPrice < product.price && (
                  <p className="text-xs text-muted-foreground line-through">
                    {formatBDT(product.price)}
                  </p>
                )}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium mr-2">{t("products.stock_status", "Stock Status")}</p>
              {(() => {
                const resolvedStock = product.stock ?? product.stockQuantity ?? null;
                const outOfStock =
                  product.status === "Out of Stock" ||
                  isOutOfStockStatus(product.stockStatus) ||
                  (resolvedStock !== null && Number(resolvedStock) <= 0);
                return (
                  <Badge variant={outOfStock ? "destructive" : "secondary"} className="text-xs">
                    {outOfStock
                      ? t("products.out_of_stock", "Out of Stock")
                      : resolvedStock !== null && Number(resolvedStock) > 0
                        ? `${resolvedStock} ${t("products.in_stock", "in stock")}`
                        : t("products.in_stock", "In Stock")}
                  </Badge>
                );
              })()}
            </div>
          </div>
        )}

        {isVariant && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t("products.attributes_variations", "Select Size / Variation")}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {[...(product.variants || [])]
                .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
                .map((v) => {
                  const vPrice = effectivePrice(v.price, v.offerPrice ?? null);
                  const isSelected = selectedVariant?.size === v.size;
                  const manageVarStock = clientConfig?.stockManagement?.variableProduct !== false;
                  const hasNoStock = manageVarStock && (v.stockQuantity === 0 || v.stock === 0);

                  return (
                    <button
                      key={v.size}
                      type="button"
                      disabled={hasNoStock}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (hasNoStock) return;
                        setSelectedVariant(isSelected ? null : v);
                      }}
                      className={`
                        w-full flex items-center justify-between px-4 py-2.5 rounded-lg border text-sm transition-all
                        ${hasNoStock
                          ? "opacity-50 cursor-not-allowed border-border bg-muted/20"
                          : isSelected
                            ? "border-primary bg-primary/8 ring-1 ring-primary/30 cursor-pointer"
                            : "border-border bg-background hover:border-primary/60 hover:bg-primary/5 cursor-pointer"
                        }
                      `}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`
                          h-4 w-4 rounded-full border-2 flex items-center justify-center flex-shrink-0
                          ${hasNoStock ? "border-muted-foreground/30 bg-muted/40" : isSelected ? "border-primary bg-primary" : "border-muted-foreground/40"}
                        `}
                        >
                          {isSelected && !hasNoStock && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </span>
                        <span className="font-medium">{v.size}</span>
                        {hasNoStock && (
                          <Badge
                            variant="destructive"
                            className="text-[10px] px-1.5 py-0 font-medium"
                          >
                            {t("products.out_of_stock", "Out of Stock")}
                          </Badge>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">
                          {formatBDT(vPrice)}
                        </p>
                        {v.offerPrice != null && v.offerPrice < v.price && (
                          <p className="text-[10px] text-muted-foreground line-through">
                            {formatBDT(v.price)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        <div className="border-t border-border pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{t("common.quantity", "Quantity")}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-7 w-7 rounded-md border border-border flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="h-7 w-7 rounded-md border border-border flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          {lineTotal !== null && (
            <div className="flex items-center justify-between bg-primary/5 rounded-lg px-3 py-2">
              <p className="text-sm text-muted-foreground">{t("common.subtotal", "Subtotal")}</p>
              <p className="text-base font-bold text-primary">
                {formatBDT(lineTotal)}
              </p>
            </div>
          )}
        </div>

        <DialogFooter showCloseButton>
          <Button disabled={!canAdd} onClick={handleAdd} className="gap-2 cursor-pointer">
            <ShoppingBag className="h-4 w-4" />
            {t("orders.add_to_cart", "Add to Cart")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const LEAD_REASONS = {
  not_found: "Product not found in catalogue",
  inactive: "Product is not active",
  out_of_stock: "Out of stock",
  variation_missing: "Selected variation is not available",
  bundle: "Bundle offer, add it manually",
};

// Resolves which storefront slug a checkout belongs to from the page URL it was started on
const siteFromUrl = (url, sites = []) => {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    const match = sites.find((s) => {
      const domain = String(s.domain || "").toLowerCase().replace(/^www\./, "");
      return domain && (host === domain || host.endsWith(`.${domain}`));
    });
    if (match?.slug) return match.slug;
    if (sites[0]?.slug) return sites[0].slug;
    return "";
  } catch (_) {
    return "";
  }
};

const isOutOfStockStatus = (s) => s === "outofstock" || s === "out_of_stock";

const resolveImageUrl = (raw) => {
  if (!raw) return undefined;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  const base = (baseURL || "").replace(/\/$/, "");
  return `${base}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

// A saved checkout's slug may belong to a product or an item, products are tried first like the storefront does
const fetchCatalogEntry = async (slug) => {
  for (const [path, itemType] of [["products", "product"], ["items", "item"]]) {
    try {
      const res = await apiClient.get(`/api/v1/${path}/${encodeURIComponent(slug)}`);
      const entry = res.data?.data || res.data;
      if (entry && (entry.id || entry._id)) return { entry, itemType };
    } catch (_) {
      // try the next catalogue
    }
  }
  return null;
};

// Turns one saved checkout line into a cart line, or says why it can't be ordered right now
const resolveLeadItem = async (leadItem) => {
  const [baseSlug, variantSize = ""] = String(leadItem.slug || "").split(":::");
  const label = variantSize ? `${leadItem.name || baseSlug} (${variantSize})` : leadItem.name || baseSlug;
  const unavailable = (reason) => ({ unavailable: { name: label, reason } });

  const found = baseSlug ? await fetchCatalogEntry(baseSlug) : null;
  if (!found) return unavailable("not_found");

  const { entry, itemType } = found;
  if (entry.type === "group") return unavailable("bundle");
  if (entry.isActive === false) return unavailable("inactive");
  if (isOutOfStockStatus(entry.stockStatus)) return unavailable("out_of_stock");

  let variant = null;
  if (entry.type === "variant" && (entry.variants?.length ?? 0) > 0) {
    variant = entry.variants.find((v) => String(v.size).toLowerCase() === variantSize.toLowerCase());
    if (!variant) return unavailable("variation_missing");
    if (isOutOfStockStatus(variant.stockStatus)) return unavailable("out_of_stock");
  }

  const source = variant || entry;
  const price = effectivePrice(Number(source.price) || 0, source.offerPrice ?? null);
  const rawId = entry.id || entry._id || "";
  const isItem = itemType === "item";
  const quantity = Math.max(1, Number(leadItem.quantity) || 1);

  return {
    line: {
      id: variant ? `${rawId}__${variant.size}` : rawId,
      name: variant ? `${entry.name} (${variant.size})` : entry.name,
      price,
      quantity,
      image: resolveImageUrl(entry.imageUrl || entry.thumbnailUrl),
      sku: (variant && variant.sku) || entry.sku || "",
      size: variant ? variant.size : "",
      productId: !isItem ? rawId : "",
      itemId: isItem ? rawId : "",
      itemType: isItem ? "item" : "product",
      productDid: entry.did || entry.sku || "",
    },
    priceChanged: Number(leadItem.unitPrice) > 0 && Number(leadItem.unitPrice) !== price
      ? { name: label, from: Number(leadItem.unitPrice), to: price }
      : null,
  };
};

const DHAKA_SUBURB_KEYWORDS = ["savar", "ashulia", "dhamrai", "keraniganj", "nawabganj", "dohar", "সাভার", "আশুলিয়া", "ধামরাই", "কেরানীগঞ্জ", "নবাবগঞ্জ", "দোহার"];
const DHAKA_SUBURB_ZONES = [
  "jamgora", "shimultola jamgora", "baipail", "hemayetpur", "zirabo", "zirani",
  "nischintapur", "nobinagar", "amin bazar", "akran bazar", "bakurta", "epz",
  "kalampur", "kholamura",
];

// Computes fallback delivery fee tier (70/90/120) when DB thana records omit deliveryCharge
const computeDeliveryChargeByLocation = (districtName, thanaName) => {
  const district = String(districtName || "").trim().toLowerCase();
  if (!district) return 0;
  const thana = String(thanaName || "").trim().toLowerCase();
  if (district === "dhaka" || district === "ঢাকা" || district.startsWith("dhaka ")) {
    const isSuburb =
      DHAKA_SUBURB_KEYWORDS.some((k) => thana.includes(k)) || DHAKA_SUBURB_ZONES.includes(thana);
    return isSuburb ? 90 : 70;
  }
  if (district === "gazipur" || district === "narayanganj" || district === "গাজীপুর" || district === "নারায়ণগঞ্জ") {
    return 90;
  }
  return 120;
};

// Matches a raw thana value against DB thanas by zoneId/id or exact English/Bangla name
const matchThanaFromList = (rawValue, thanas = []) => {
  const key = String(rawValue ?? "").trim();
  if (!key || !Array.isArray(thanas) || thanas.length === 0) return null;
  const lowerKey = key.toLowerCase();
  return (
    thanas.find(
      (t) =>
        (t.zoneId != null && String(t.zoneId) === key) ||
        (t.id != null && String(t.id) === key) ||
        (t._id != null && String(t._id) === key) ||
        (t.did != null && String(t.did) === key) ||
        String(t.name || "").trim().toLowerCase() === lowerKey ||
        String(t.bnName || "").trim().toLowerCase() === lowerKey,
    ) || null
  );
};

// Main container component for Creating Custom Orders
const NewCustomOrderPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const { collections: siteCollections, sites } = useProductCollections();
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("lead");

  const [selectedSiteKey, setSelectedSiteKey] = useState(null);
  const [siteModalOpen, setSiteModalOpen] = useState(!leadId);
  const [catalogType, setCatalogType] = useState("products");
  const [catalogPage, setCatalogPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [brandFilter, setBrandFilter] = useState("All");

  const isOtherSite = selectedSiteKey === "other";
  const selectedCollection = useMemo(() => {
    if (!selectedSiteKey || selectedSiteKey === "other") return null;
    return siteCollections.find((col) => col.key === selectedSiteKey) || siteCollections[0] || null;
  }, [selectedSiteKey, siteCollections]);

  const selectedSiteObj = useMemo(() => {
    if (!selectedSiteKey || selectedSiteKey === "other") return null;
    return sites.find((s) => String(s.slug || "").toLowerCase() === String(selectedSiteKey).toLowerCase()) || null;
  }, [selectedSiteKey, sites]);

  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  const { data: productsResponse, isLoading: productsLoading } = useProducts({
    apiEndpoint: selectedCollection?.apiEndpoint,
    queryKey: selectedCollection?.queryKey,
    search: searchQuery || undefined,
    category: categoryFilter !== "All" ? categoryFilter : undefined,
    brand: brandFilter !== "All" ? brandFilter : undefined,
    stockStatus: "instock",
    page: catalogPage,
    limit: 50,
  });
  const isInStock = (p) => !(p.status === "Out of Stock" || p.stockStatus === "outofstock" || p.stockStatus === "out_of_stock");
  const products = Array.isArray(productsResponse?.data)
    ? productsResponse.data.filter(isInStock)
    : [];
  const productsMeta = productsResponse?.meta || { page: catalogPage, totalPages: 1, total: products.length };

  const { data: itemsResponse, isLoading: itemsLoading } = useItems({
    search: searchQuery || undefined,
    category: categoryFilter !== "All" ? categoryFilter : undefined,
    brand: brandFilter !== "All" ? brandFilter : undefined,
    stockStatus: "instock",
    page: catalogPage,
    limit: 50,
  });
  const { data: combos = [], isLoading: combosLoading } = useQuery({
    queryKey: ["combos", { status: "active", search: searchQuery || undefined, forOrder: true }],
    queryFn: async () => (await apiClient.get("/api/v1/combos", { params: { status: "active", search: searchQuery || undefined } })).data?.data || [],
    staleTime: 15000,
  });

  const items = Array.isArray(itemsResponse?.data)
    ? itemsResponse.data.filter(isInStock)
    : [];
  const itemsMeta = itemsResponse?.meta || { page: catalogPage, totalPages: 1, total: items.length };

  useEffect(() => {
    setCatalogPage(1);
  }, [searchQuery, categoryFilter, brandFilter, catalogType, selectedSiteKey]);

  // Cart & Dialog state
  const [cart, setCart] = useState([]);
  const [dialogProduct, setDialogProduct] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [sendEmailModalOpen, setSendEmailModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Customer & Billing State (Matching Surokkha Checkout Architecture)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [billingDistrict, setBillingDistrict] = useState("");
  const [billingThana, setBillingThana] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [activeLookupField, setActiveLookupField] = useState(null);

  // Shipping State (Conditional if "Ship to a different address" is checked)
  const [shipToDifferent, setShipToDifferent] = useState(false);
  const [shipRecipientName, setShipRecipientName] = useState("");
  const [shipPhone, setShipPhone] = useState("");
  const [shipAddress, setShipAddress] = useState("");
  const [shipDistrict, setShipDistrict] = useState("");
  const [shipThana, setShipThana] = useState("");

  const [orderNotes, setOrderNotes] = useState("");
  const [reportToMeta, setReportToMeta] = useState(false);
  const [metaSite, setMetaSite] = useState("");

  // Handles selecting a storefront or Other from the initial site picker dialog
  const handleSelectSite = (siteKey) => {
    setSelectedSiteKey(siteKey);
    setSiteModalOpen(false);
    setCatalogPage(1);
    if (siteKey === "other") {
      setCatalogType("items");
      setReportToMeta(false);
      setMetaSite("");
    } else {
      setCatalogType("products");
      setMetaSite(siteKey);
    }
  };
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [paidAmount, setPaidAmount] = useState("");
  const [useCustomDelivery, setUseCustomDelivery] = useState(false);
  const [customDeliveryFee, setCustomDeliveryFee] = useState("");

  // Custom Discount State (Percentage vs Fixed Amount)
  const [discountType, setDiscountType] = useState("fixed"); // 'fixed' or 'percent'
  const [discountValue, setDiscountValue] = useState("");

  const customerLookupQuery =
    activeLookupField === "phone"
      ? customerPhone
      : activeLookupField === "email"
      ? customerEmail
      : activeLookupField === "name"
      ? customerName
      : "";

  const { customers: customerSuggestions, isLoading: isSearchingCustomers } = useCustomerSearch(
    customerLookupQuery,
    Boolean(activeLookupField)
  );

  const handleSelectCustomer = useCallback((c) => {
    if (!c) return;
    setSelectedCustomer(c);
    const fullName = c.fullName || [c.firstName, c.lastName].filter(Boolean).join(" ");
    if (fullName) setCustomerName(fullName);
    if (c.phone) setCustomerPhone(formatPhoneForOrderInput(c.phone, 11));
    if (c.email) setCustomerEmail(c.email);
    if (c.address) setBillingAddress(c.address);
    if (c.district) setBillingDistrict(c.district);
    if (c.thana !== undefined) setBillingThana(c.thana || "");
    setActiveLookupField(null);
    toast.success(`Auto-filled customer: ${fullName || c.phone}`);
  }, []);

  const paymentOptions = useMemo(() => resolvePaymentOptions(false), []);

  // Opened from an abandoned checkout: ?lead=<id> prefills the customer and the cart
  const [leadInfo, setLeadInfo] = useState(null);
  const leadLoadedRef = useRef(false);

  useEffect(() => {
    if (!leadId || leadLoadedRef.current) return;
    leadLoadedRef.current = true;
    setLeadInfo({ loading: true, unavailable: [], priceChanged: [] });

    const loadLead = async () => {
      try {
        const res = await apiClient.get(`/api/v1/checkout-leads/${leadId}`);
        const lead = res.data?.data;
        if (!lead) throw new Error("missing");

        if (lead.fullName) setCustomerName(lead.fullName);
        if (lead.phone) setCustomerPhone(formatPhoneForOrderInput(lead.phone, 11));
        if (lead.email) setCustomerEmail(lead.email);
        if (lead.address) setBillingAddress(lead.address);
        if (lead.district) setBillingDistrict(lead.district);
        if (lead.thana) setBillingThana(lead.thana);

        setReportToMeta(true);
        const leadSite = siteFromUrl(lead.sourceUrl, sites);
        if (leadSite) {
          setSelectedSiteKey(leadSite);
          setMetaSite(leadSite);
          setSiteModalOpen(false);
        }

        if (lead.customer?.phone) {
          try {
            const lookup = await apiClient.get("/api/v1/customers/lookup", { params: { phone: lead.customer.phone } });
            if (lookup.data?.data) setSelectedCustomer(lookup.data.data);
          } catch (_) {
            setSelectedCustomer(lead.customer);
          }
        }

        const resolved = await Promise.all((lead.items || []).map(resolveLeadItem));
        const lines = [];
        const merged = new Map();
        resolved.forEach((r) => {
          if (!r.line) return;
          const existing = merged.get(r.line.id);
          if (existing) existing.quantity += r.line.quantity;
          else {
            merged.set(r.line.id, r.line);
            lines.push(r.line);
          }
        });
        setCart(lines);

        const unavailable = resolved.filter((r) => r.unavailable).map((r) => r.unavailable);
        const priceChanged = resolved.map((r) => r.priceChanged).filter(Boolean);
        setLeadInfo({
          loading: false,
          leadId,
          customerName: lead.fullName || lead.phone || "",
          customer: lead.customer || null,
          total: lines.length,
          unavailable,
          priceChanged,
        });

        if (unavailable.length > 0) {
          toast.warning(`${unavailable.length} product(s) from this checkout are not available`);
        } else {
          toast.success("Checkout loaded into the order");
        }
      } catch (err) {
        setLeadInfo({ loading: false, failed: true, unavailable: [], priceChanged: [] });
        toast.error("Could not load the abandoned checkout.");
      }
    };

    loadLead();
  }, [leadId]);

  // Opened with "Reorder": ?reorder=<orderId> loads only that order's customer, with their latest saved info
  const reorderId = searchParams.get("reorder");
  const [reorderInfo, setReorderInfo] = useState(null);
  const reorderLoadedRef = useRef(false);

  useEffect(() => {
    if (!reorderId || leadId || reorderLoadedRef.current) return;
    reorderLoadedRef.current = true;
    setReorderInfo({ loading: true });

    const loadReorder = async () => {
      try {
        const res = await apiClient.get(`/api/v1/orders/${encodeURIComponent(reorderId)}`);
        const source = res.data?.data || res.data;
        if (!source?.orderNumber) throw new Error("missing");

        const orderBill = source.billingInfo || {};
        const ship = source.shippingInfo || {};
        let saved = null;
        if (orderBill.phone || orderBill.email) {
          try {
            const lookup = await apiClient.get("/api/v1/customers/lookup", { params: { phone: orderBill.phone || "", email: orderBill.email || "" } });
            saved = lookup.data?.data || null;
          } catch (_) {
            saved = null;
          }
        }
        if (saved) setSelectedCustomer(saved);

        const bill = {
          fullName: saved?.fullName || orderBill.fullName || "",
          phone: saved?.phone || orderBill.phone || "",
          email: saved?.email || orderBill.email || "",
          address: saved?.address || orderBill.address || "",
          district: saved?.district || orderBill.district || "",
          thana: saved?.thana || orderBill.thana || "",
        };
        if (bill.fullName) setCustomerName(bill.fullName);
        if (bill.phone) setCustomerPhone(formatPhoneForOrderInput(bill.phone, 11));
        if (bill.email && !String(bill.email).includes("instore@") && !String(bill.email).includes("@local")) setCustomerEmail(bill.email);
        if (bill.address && bill.address !== "In-Store") setBillingAddress(bill.address);
        if (bill.district) setBillingDistrict(bill.district);
        if (bill.thana) setBillingThana(bill.thana);

        const differentShipping =
          ship.address &&
          (String(ship.address).trim() !== String(orderBill.address || "").trim() ||
            String(ship.phone || "").replace(/\D/g, "").slice(-10) !== String(orderBill.phone || "").replace(/\D/g, "").slice(-10) ||
            String(ship.fullName || "").trim() !== String(orderBill.fullName || "").trim());
        if (differentShipping) {
          setShipToDifferent(true);
          setShipRecipientName(ship.fullName || "");
          setShipPhone(formatPhoneForOrderInput(ship.phone || "", 11));
          setShipAddress(ship.address || "");
          if (ship.district) setShipDistrict(ship.district);
          setShipThana(ship.thana || "");
        }

        setReorderInfo({
          loading: false,
          orderId: source.id || source._id || reorderId,
          orderNumber: source.orderNumber,
          customerName: bill.fullName || bill.phone || "",
        });
        toast.success(`Customer from order #${source.orderNumber} loaded into a new order`);
      } catch (err) {
        setReorderInfo({ loading: false, failed: true });
        toast.error("Could not load the order to reorder.");
      }
    };

    loadReorder();
  }, [reorderId, leadId]);

  const addToCart = useCallback((item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id ? { ...c, quantity: c.quantity + item.quantity } : c,
        );
      }
      return [...prev, item];
    });
    toast.success(`${item.name} ${t("orders.add_to_cart", "added to cart")}`);
  }, [t]);

  // Unit price is editable per cart line; line totals and the subtotal follow automatically
  const updatePrice = useCallback((id, price) => {
    setCart((prev) => prev.map((c) => (c.id === id ? { ...c, price } : c)));
  }, []);

  const updateQty = useCallback((id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const activeDeliveryDistrict = (shipToDifferent ? shipDistrict : billingDistrict).trim();
  const activeDeliveryThana = (shipToDifferent ? shipThana : billingThana).trim();
  const { districts: locationDistricts } = useDistricts();
  const { thanas: billingDistrictThanas, isLoading: billingThanasLoading } = useThanas(
    billingDistrict.trim(),
    locationDistricts,
  );
  const { thanas: shipDistrictThanas, isLoading: shipThanasLoading } = useThanas(
    shipDistrict.trim(),
    locationDistricts,
  );
  const activeDistrictThanas = shipToDifferent ? shipDistrictThanas : billingDistrictThanas;

  useEffect(() => {
    if (!billingThana || !billingDistrict.trim() || billingThanasLoading || billingDistrictThanas.length === 0) return;
    const matched = matchThanaFromList(billingThana, billingDistrictThanas);
    if (!matched) {
      setBillingThana("");
    } else if (matched.name && matched.name !== billingThana) {
      setBillingThana(matched.name);
    }
  }, [billingThana, billingDistrict, billingDistrictThanas, billingThanasLoading]);

  useEffect(() => {
    if (!shipThana || !shipDistrict.trim() || shipThanasLoading || shipDistrictThanas.length === 0) return;
    const matched = matchThanaFromList(shipThana, shipDistrictThanas);
    if (!matched) {
      setShipThana("");
    } else if (matched.name && matched.name !== shipThana) {
      setShipThana(matched.name);
    }
  }, [shipThana, shipDistrict, shipDistrictThanas, shipThanasLoading]);

  const autoDeliveryFee = useMemo(() => {
    if (cart.length === 0 || !activeDeliveryDistrict) return 0;
    const matched = matchThanaFromList(activeDeliveryThana, activeDistrictThanas);
    if (matched && typeof matched.deliveryCharge === "number") return matched.deliveryCharge;
    if (!activeDeliveryThana && activeDistrictThanas.length > 0) {
      const charges = new Set(
        activeDistrictThanas
          .map((t) => t.deliveryCharge)
          .filter((c) => typeof c === "number"),
      );
      if (charges.size === 1) return [...charges][0];
    }
    return computeDeliveryChargeByLocation(activeDeliveryDistrict, activeDeliveryThana);
  }, [cart.length, activeDeliveryDistrict, activeDeliveryThana, activeDistrictThanas]);

  const deliveryFee = useMemo(() => {
    if (cart.length === 0) return 0;
    if (useCustomDelivery) {
      const parsed = parseFloat(customDeliveryFee);
      return !isNaN(parsed) && parsed >= 0 ? parsed : 0;
    }
    return autoDeliveryFee;
  }, [cart.length, useCustomDelivery, customDeliveryFee, autoDeliveryFee]);

  // Calculate discount amount based on type
  const discountAmount = useMemo(() => {
    const raw = parseFloat(discountValue);
    if (isNaN(raw) || raw <= 0) return 0;

    if (discountType === "percent") {
      const pct = Math.min(100, raw);
      return Math.round((subtotal * pct) / 100);
    }
    return Math.min(raw, subtotal);
  }, [discountType, discountValue, subtotal]);

  const finalTotal = useMemo(
    () => Math.max(0, subtotal + deliveryFee - discountAmount),
    [subtotal, deliveryFee, discountAmount],
  );

  const paidValue = useMemo(
    () => Math.min(finalTotal, Math.max(0, Number(paidAmount) || 0)),
    [paidAmount, finalTotal],
  );
  const pendingAmount = Math.max(0, finalTotal - paidValue);

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isEmailInvalid = Boolean(customerEmail.trim() && !isValidEmail(customerEmail.trim()));

  const handleSubmit = async () => {
    if (cart.length === 0) {
      toast.error(t("orders.cart_empty", "Cart is empty. Add at least one product."));
      return;
    }
    if (reportToMeta && !metaSite) {
      toast.error("Choose a storefront for the Meta report.");
      return;
    }
    const outOfStockLines = cart.filter((c) => c.outOfStock);
    if (outOfStockLines.length > 0) {
      toast.error(`Out of stock: ${outOfStockLines.map((c) => c.name).join(", ")}. Remove them or restock first.`);
      return;
    }
    if (!customerName.trim()) {
      toast.error("Customer Full Name is required.");
      return;
    }
    if (![10, 11].includes(customerPhone.trim().length)) {
      toast.error("Please enter a valid Phone Number.");
      return;
    }
    if (customerEmail.trim() && !isValidEmail(customerEmail.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!billingAddress.trim()) {
      toast.error("Billing street address is required.");
      return;
    }
    if (!billingDistrict.trim()) {
      toast.error("Billing District is required.");
      return;
    }

    const subDistricts = ["dhaka", "gazipur", "narayanganj"];
    if (subDistricts.includes(billingDistrict.toLowerCase()) && !billingThana.trim()) {
      toast.error(`Thana is required for ${billingDistrict}.`);
      return;
    }

    if (shipToDifferent) {
      if (!shipRecipientName.trim()) {
        toast.error("Shipping Recipient Name is required.");
        return;
      }
      if (shipPhone.trim().length < 10) {
        toast.error("Shipping Recipient Phone is invalid.");
        return;
      }
      if (!shipAddress.trim()) {
        toast.error("Shipping Street Address is required.");
        return;
      }
      if (!shipDistrict.trim()) {
        toast.error("Shipping District is required.");
        return;
      }
      if (subDistricts.includes(shipDistrict.toLowerCase()) && !shipThana.trim()) {
        toast.error(`Shipping Thana is required for ${shipDistrict}.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const fullPaymentMethod = getPaymentMethodLabel(paymentMethod);

      const billingInfo = {
        fullName: customerName.trim(),
        phone: customerPhone.startsWith("+") ? customerPhone.trim() : (customerPhone.startsWith("0") ? `+88${customerPhone.trim()}` : `+880${customerPhone.trim()}`),
        email: customerEmail.trim() || "",
        address: billingAddress.trim(),
        thana: billingThana.trim(),
        district: billingDistrict.trim(),
        zip: "",
      };

      const shippingInfo = shipToDifferent
        ? {
          fullName: shipRecipientName.trim(),
          phone: shipPhone.startsWith("+") ? shipPhone.trim() : (shipPhone.startsWith("0") ? `+88${shipPhone.trim()}` : `+880${shipPhone.trim()}`),
          address: shipAddress.trim(),
          thana: shipThana.trim(),
          district: shipDistrict.trim(),
          zip: "",
        }
        : { ...billingInfo };

      const orderPayload = {
        orderType: "custom",
        status: "processing",
        paymentMethod: fullPaymentMethod,
        billingInfo,
        shippingInfo,
        shipToDifferentAddress: shipToDifferent,
        orderNotes: orderNotes.trim(),
        reportToMeta,
        metaSite: reportToMeta ? metaSite : null,
        // Reported orders send Meta Lead now and Purchase once the order is confirmed
        setNewOrderAsLead: reportToMeta,
        checkoutLeadId: reportToMeta && leadId ? leadId : undefined,
        giftWrap: false,
        items: cart.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          size: item.size || "",
          concentration: item.concentration || "",
          productId: item.productId || "",
          itemId: item.itemId || "",
          itemType: item.itemType || "product",
          productDid: item.productDid || "",
          sku: item.sku || "",
          image: item.image || "",
          ...(item.pieces?.length ? { pieces: item.pieces } : {}),
        })),
        subtotal,
        discountTotalAmount: discountAmount,
        shippingFee: deliveryFee,
        shippingTotalAmount: deliveryFee,
        tax: 0,
        total: finalTotal,
        paidAmount: paidValue,
        createdBy: user?.did || "staff",
      };

      const orderResponse = await apiClient.post(
        "/api/v1/orders/new-order",
        orderPayload,
      );

      const order = orderResponse.data.data;
      const orderId = order.id || order._id;
      const orderNumber = order.orderNumber;

      const invoiceUrl = `https://${clientConfig?.domain || 'example.com'}/invoice/${orderNumber}`;
      const invoiceItems = cart.map((item) => ({
        description: item.name,
        price: formatBDT(item.price),
        quantity: item.quantity,
        total: formatBDT(item.price * item.quantity),
      }));

      setCompletedOrder({
        order,
        orderNumber,
        invoiceUrl,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || "",
        customerPhone: billingInfo.phone,
        deliveryAddress: shippingInfo.address,
        district: shippingInfo.district,
        thana: shippingInfo.thana,
        subtotalAmount: subtotal,
        shippingFee: deliveryFee,
        discountAmount,
        totalAmount: finalTotal,
        paidAmount: paidValue,
        dueAmount: pendingAmount,
        paymentMethod: fullPaymentMethod,
        items: invoiceItems,
      });

      if (leadId) {
        apiClient
          .patch(`/api/v1/checkout-leads/${leadId}/convert`, { orderNumber })
          .catch(() => {});
      }

      toast.success(
        t("orders.order_created_success", `Custom order #${orderNumber} created successfully.`),
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.join(", ") ||
        t("common.error", "Failed to create custom order.");
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!completedOrder) return;
    const apiBase = (baseURL || getApiBaseUrl() || 'https://admin.plexivia.online').replace(/\/$/, '');
    const orderIdentifier = completedOrder?.order?._id || completedOrder?.order?.id || completedOrder?.order?.did || completedOrder?.orderNumber;
    window.open(`${apiBase}/api/v1/orders/${orderIdentifier}/invoice`, '_blank', 'noopener,noreferrer');
  };

  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [pendingWhatsAppShare, setPendingWhatsAppShare] = useState(null);

  const triggerPendingWhatsAppShare = async (payload) => {
    setPendingWhatsAppShare(null);
    const status = await completePendingWhatsAppShare(payload);
    if (status === "downloaded") toast.success("Invoice image downloaded — attach it in the WhatsApp chat.");
  };

  const handleSendWhatsApp = async () => {
    if (!completedOrder || sendingWhatsApp) return;
    if (pendingWhatsAppShare) {
      await triggerPendingWhatsAppShare(pendingWhatsAppShare);
      return;
    }
    const apiBase = (baseURL || getApiBaseUrl() || 'https://admin.plexivia.online').replace(/\/$/, '');
    const orderIdentifier = completedOrder?.order?._id || completedOrder?.order?.id || completedOrder?.order?.did || completedOrder?.orderNumber;
    setSendingWhatsApp(true);
    try {
      const result = await shareInvoiceOnWhatsApp({
        invoiceUrl: `${apiBase}/api/v1/orders/${orderIdentifier}/invoice`,
        phone: completedOrder.customerPhone,
        orderNumber: completedOrder.orderNumber,
        message: `Invoice for order #${completedOrder.orderNumber}`,
      });
      if (result?.status === "needs_gesture") {
        setPendingWhatsAppShare(result);
        toast.info("Invoice ready — tap to share on WhatsApp", {
          duration: 15000,
          action: {
            label: "Share on WhatsApp",
            onClick: () => triggerPendingWhatsAppShare(result),
          },
        });
      } else if (result?.status === "downloaded") {
        toast.success("Invoice image downloaded — attach it in the WhatsApp chat.");
      }
    } catch (err) {
      toast.error(err?.message || "Could not create invoice image.");
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const closeCompletedDialog = () => {
    setPendingWhatsAppShare(null);
    setCompletedOrder(null);
    setCart([]);
    setSelectedCustomer(null);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setBillingAddress("");
    setBillingDistrict("");
    setBillingThana("");
    setShipRecipientName("");
    setShipPhone("");
    setShipAddress("");
    setShipDistrict("");
    setShipThana("");
    setShipToDifferent(false);
    setUseCustomDelivery(false);
    setCustomDeliveryFee("");
    setDiscountValue("");
    setPaidAmount("");
    setOrderNotes("");
    setReportToMeta(false);
    setMetaSite(selectedSiteKey && selectedSiteKey !== "other" ? selectedSiteKey : "");
  };

  return (
    <div className="page-container flex-1 space-y-4 p-0 pb-24 md:p-4 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title={t("nav.new_custom_order", "New Custom Order")}
          description={<>{t("orders.custom_orders_subtitle", "Create a tailored customer order with automated delivery charge & custom discount")} •{" "} <span className="font-mono font-semibold text-primary">CO</span> ID Prefix</>}
        />
        {selectedSiteKey && (
          <div className="flex items-center gap-2">
            {isOtherSite ? (
              <Badge variant="outline" className="text-xs px-2.5 py-1">
                Other (Items Only)
              </Badge>
            ) : selectedCollection ? (
              <Badge variant="outline" className={`text-xs px-2.5 py-1 ${selectedCollection.badgeClass}`}>
                {selectedCollection.prefix} · {selectedCollection.siteName}
              </Badge>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSiteModalOpen(true)}
              className="h-8 text-xs cursor-pointer"
            >
              Change Site
            </Button>
          </div>
        )}
      </div>

      {leadInfo && !leadInfo.loading && !leadInfo.failed && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-primary" />
            <span className="font-semibold">From abandoned checkout: {leadInfo.customerName}</span>
            {leadInfo.customer && (
              <Link
                to={`/dashboard/customers/${leadInfo.customer.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Existing customer · {leadInfo.customer.totalOrders} orders
              </Link>
            )}
          </div>
          {leadInfo.unavailable.length > 0 && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {leadInfo.unavailable.length} product(s) are not available and were not added
              </div>
              <ul className="list-disc pl-6 text-xs text-destructive">
                {leadInfo.unavailable.map((u, idx) => (
                  <li key={`${u.name}-${idx}`}>
                    {u.name} — {LEAD_REASONS[u.reason] || "Not available"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {leadInfo.priceChanged.length > 0 && (
            <ul className="list-disc pl-6 text-xs text-muted-foreground">
              {leadInfo.priceChanged.map((p, idx) => (
                <li key={`${p.name}-${idx}`}>
                  {p.name}: price is now {formatBDT(p.to)} (was {formatBDT(p.from)} at checkout)
                </li>
              ))}
            </ul>
          )}
          {leadInfo.total === 0 && leadInfo.unavailable.length > 0 && (
            <p className="text-xs text-muted-foreground">Pick other products from the catalogue below.</p>
          )}
        </div>
      )}

      {reorderInfo && !reorderInfo.loading && !reorderInfo.failed && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <RotateCcw className="h-4 w-4 text-primary" />
            <span className="font-semibold">
              Reorder of{" "}
              <Link to={`/dashboard/orders/${reorderInfo.orderId}`} className="text-primary hover:underline">#{reorderInfo.orderNumber}</Link>
              {reorderInfo.customerName ? ` · ${reorderInfo.customerName}` : ""}
            </span>
            <span className="text-xs text-muted-foreground">Customer details are loaded with their latest saved info. Add the products for this order below.</span>
          </div>
        </div>
      )}

      {/* =========================================================================
          SECTION 1 (TOP): PRODUCT SELECTION & CART ITEMS (Matched Fixed Height)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Product / Item Catalogue (Fixed Height) */}
        <div className="lg:col-span-7 bg-card border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col min-h-[200px] lg:h-[480px] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {catalogType === "products" ? (
                <Package className="h-4 w-4 shrink-0 text-primary" />
              ) : catalogType === "combos" ? (
                <Layers className="h-4 w-4 shrink-0 text-primary" />
              ) : (
                <Boxes className="h-4 w-4 shrink-0 text-primary" />
              )}
              <h3 className="font-semibold text-base truncate">
                {catalogType === "products"
                  ? t("nav.products", "Product Catalogue")
                  : catalogType === "combos"
                  ? "Group Products"
                  : t("nav.items", "Item Catalogue")}
              </h3>
            </div>

            <div className="flex items-center gap-2 max-w-full overflow-x-auto">
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border/60 shrink-0">
                {!isOtherSite && (
                  <button
                    type="button"
                    onClick={() => setCatalogType("products")}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${catalogType === "products"
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    <Package className="h-3.5 w-3.5" />
                    <span>Products</span>
                    {productsMeta.total > 0 && (
                      <Badge variant="secondary" className="text-[10px] px-1 py-0 h-3.5 ml-0.5">
                        {productsMeta.total}
                      </Badge>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCatalogType("items")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${catalogType === "items"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  <Boxes className="h-3.5 w-3.5" />
                  <span>Items</span>
                  {itemsMeta.total > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-3.5 ml-0.5">
                      {itemsMeta.total}
                    </Badge>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogType("combos")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${catalogType === "combos"
                      ? "bg-background text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Combos</span>
                  {combos.length > 0 && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 h-3.5 ml-0.5">
                      {combos.length}
                    </Badge>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 shrink-0">
            <Select
              value={categoryFilter}
              onValueChange={(v) => setCategoryFilter(v ?? "All")}
            >
              <SelectTrigger className="w-full text-xs cursor-pointer">
                <SelectValue placeholder={t("products.category", "Category")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All" className="text-xs">{t("common.all", "All Categories")}</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.did} value={cat.slug || cat.did} className="text-xs">
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder={catalogType === "products" ? t("products.search_products", "Search by name / SKU...") : "Search items by name / SKU..."}
                className="pl-8 text-xs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Cards Scrollable List */}
          <div className="flex-1 overflow-y-auto pr-1">
            {catalogType === "products" ? (
              productsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                  <Package className="h-10 w-10 mb-2 opacity-30" />
                  <p className="text-xs">{t("common.no_data", "No products found")}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {products.map((product) => {
                    const inCart = cart.filter((c) => c.id.startsWith(product.id));
                    const cartQty = inCart.reduce((s, c) => s + c.quantity, 0);
                    const isOutOfStock = product.status === "Out of Stock";
                    const isVariant = product.type === "variant";
                    const displayPrice = isVariant
                      ? Math.min(
                        ...(product.variants || []).map((v) =>
                          effectivePrice(v.price, v.offerPrice ?? null),
                        ),
                      )
                      : effectivePrice(product.price, product.offerPrice ?? null);

                    return (
                      <div
                        key={product.id}
                        className={`
                          flex items-center gap-2.5 p-2.5 rounded-xl border bg-background transition-all
                          ${isOutOfStock ? "opacity-50" : "hover:border-primary/40 hover:shadow-xs"}
                          ${cartQty > 0 ? "border-primary/50 bg-primary/[0.02]" : "border-border"}
                        `}
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 relative border border-border/50">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="h-5 w-5 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-xs leading-tight line-clamp-2" title={product.name}>
                            {product.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {product.sku || product.category || "Item"}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs font-bold text-primary">
                              {formatBDT(displayPrice)}
                            </span>
                            {isVariant && (
                              <Badge
                                variant="secondary"
                                className="text-[9px] px-1 py-0 h-4"
                              >
                                <Layers className="h-2 w-2 mr-0.5" />
                                {product.variants?.length ?? 0}
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-center gap-0.5">
                          {cartQty > 0 && (
                            <span className="text-[10px] font-bold text-primary">
                              ×{cartQty}
                            </span>
                          )}
                          <button
                            disabled={isOutOfStock}
                            onClick={() => !isOutOfStock && setDialogProduct(product)}
                            className={`
                              h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer
                              ${isOutOfStock
                                ? "bg-muted cursor-not-allowed text-muted-foreground"
                                : "bg-primary text-primary-foreground hover:bg-primary/80 active:scale-95 shadow-xs"
                              }
                            `}
                            title={isOutOfStock ? t("products.out_of_stock", "Out of Stock") : t("orders.add_to_cart", "Add to cart")}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : catalogType === "items" ? (
              itemsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                  <Boxes className="h-10 w-10 mb-2 opacity-30" />
                  <p className="text-xs">No items found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {items.map((item) => {
                    const inCart = cart.filter((c) => c.id.startsWith(item.id));
                    const cartQty = inCart.reduce((s, c) => s + c.quantity, 0);
                    const isOutOfStock = item.status === "Out of Stock" || item.stockStatus === "outofstock";
                    const isVariant = item.type === "variant" && (item.variants?.length ?? 0) > 0;
                    const displayPrice = isVariant
                      ? Math.min(
                        ...(item.variants || []).map((v) =>
                          effectivePrice(v.price, v.offerPrice ?? null),
                        ),
                      )
                      : effectivePrice(item.price, item.offerPrice ?? null);

                    return (
                      <div
                        key={item.id}
                        className={`
                          flex items-center gap-2.5 p-2.5 rounded-xl border bg-background transition-all
                          ${isOutOfStock ? "opacity-50" : "hover:border-primary/40 hover:shadow-xs"}
                          ${cartQty > 0 ? "border-primary/50 bg-primary/[0.02]" : "border-border"}
                        `}
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 relative border border-border/50">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Boxes className="h-5 w-5 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-xs leading-tight line-clamp-2" title={item.name}>
                            {item.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {item.sku || item.category || "Item"}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs font-bold text-primary">
                              {formatBDT(displayPrice)}
                            </span>
                            {isVariant ? (
                              <Badge
                                variant="secondary"
                                className="text-[9px] px-1 py-0 h-4"
                              >
                                <Layers className="h-2 w-2 mr-0.5" />
                                {item.variants?.length ?? 0}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[9px] px-1 py-0 h-4 border-border/60 text-muted-foreground"
                              >
                                Item
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-center gap-0.5">
                          {cartQty > 0 && (
                            <span className="text-[10px] font-bold text-primary">
                              ×{cartQty}
                            </span>
                          )}
                          <button
                            disabled={isOutOfStock}
                            onClick={() => !isOutOfStock && setDialogProduct({ ...item, itemType: "item" })}
                            className={`
                              h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer
                              ${isOutOfStock
                                ? "bg-muted cursor-not-allowed text-muted-foreground"
                                : "bg-primary text-primary-foreground hover:bg-primary/80 active:scale-95 shadow-xs"
                              }
                            `}
                            title={isOutOfStock ? t("products.out_of_stock", "Out of Stock") : t("orders.add_to_cart", "Add to cart")}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : combosLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : combos.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                <Layers className="h-10 w-10 mb-2 opacity-30" />
                <p className="text-xs">No active group products</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {combos.map((combo) => {
                  const cartQty = cart.filter((c) => c.id === combo.id).reduce((s, c) => s + c.quantity, 0);
                  const problem = combo.pieces.find((p) => p.problem);
                  return (
                    <div
                      key={combo.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border bg-background transition-all ${problem ? "opacity-50" : "hover:border-primary/40 hover:shadow-xs"} ${cartQty > 0 ? "border-primary/50 bg-primary/[0.02]" : "border-border"}`}
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 border border-border/50">
                        {combo.imageUrl ? (
                          <img src={resolveImageUrl(combo.imageUrl)} alt={combo.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Layers className="h-5 w-5 text-muted-foreground/30" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs leading-tight line-clamp-2" title={combo.name}>{combo.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate" title={combo.pieces.map((p) => `${p.quantity} × ${p.name}`).join(", ")}>
                          {combo.pieces.map((p) => `${p.quantity}× ${p.name}`).join(", ")}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs font-bold text-primary">{formatBDT(combo.price)}</span>
                          {combo.discount > 0 && <span className="text-[10px] text-muted-foreground line-through">{formatBDT(combo.total)}</span>}
                          {problem && <span className="text-[10px] text-red-600 truncate">{problem.name}: {problem.problem}</span>}
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-0.5">
                        {cartQty > 0 && <span className="text-[10px] font-bold text-primary">×{cartQty}</span>}
                        <button
                          type="button"
                          disabled={Boolean(problem)}
                          onClick={() =>
                            !problem &&
                            addToCart({
                              id: combo.id,
                              name: combo.name,
                              price: combo.price,
                              quantity: 1,
                              image: resolveImageUrl(combo.imageUrl),
                              sku: combo.sku || "",
                              size: "",
                              productId: "",
                              itemId: combo.id,
                              itemType: "item",
                              productDid: combo.did || "",
                              isCombo: true,
                            })
                          }
                          className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${problem ? "bg-muted cursor-not-allowed text-muted-foreground" : "bg-primary text-primary-foreground hover:bg-primary/80 active:scale-95 shadow-xs"}`}
                          title={problem ? `${problem.name}: ${problem.problem}` : t("orders.add_to_cart", "Add to cart")}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {((catalogType === "products" && productsMeta.totalPages > 1) || (catalogType === "items" && itemsMeta.totalPages > 1)) && (
            <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/60 shrink-0 text-xs">
              <span className="text-muted-foreground">
                Page {catalogPage} of {catalogType === "products" ? productsMeta.totalPages : itemsMeta.totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={catalogPage <= 1}
                  onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2.5 text-xs cursor-pointer"
                >
                  Prev
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={catalogPage >= (catalogType === "products" ? productsMeta.totalPages : itemsMeta.totalPages)}
                  onClick={() => setCatalogPage((p) => p + 1)}
                  className="h-7 px-2.5 text-xs cursor-pointer"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Cart Items List (Matched Fixed Height) */}
        <div className="lg:col-span-5 bg-card border rounded-2xl p-5 shadow-xs flex flex-col min-h-[200px] lg:h-[480px]">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="font-semibold text-base flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" />
              {t("orders.cart_items", "Cart Items")}
            </h3>
            {cart.length > 0 && (
              <Badge variant="secondary" className="text-xs font-semibold">
                {cart.reduce((s, c) => s + c.quantity, 0)} {t("orders.items", "items")}
              </Badge>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground py-10">
              <ShoppingBag className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-xs font-medium">{t("orders.cart_empty", "No items added yet")}</p>
              <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                {t("orders.select_product", "Click + on any product from catalogue")}
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 space-y-2">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0 relative border border-border/50">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-4 w-4 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-semibold line-clamp-2 leading-tight" title={item.name}>
                        {item.name}
                      </p>
                      {(item.isCustom || item.itemType === "custom") && (
                        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 font-normal">
                          Custom
                        </Badge>
                      )}
                      {item.pieces?.length > 0 && (
                        <p className="basis-full text-[10px] text-muted-foreground truncate" title={item.pieces.map((p) => `${p.quantity} × ${p.name}`).join(", ")}>
                          From stock: {item.pieces.map((p) => `${p.quantity}× ${p.name}`).join(", ")}
                        </p>
                      )}
                      {item.itemType === "item" && (
                        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-normal">
                          Item
                        </Badge>
                      )}
                      {item.isCombo && (
                        <Badge variant="outline" className="text-[9px] px-1 py-0 h-3.5 border-primary/30 bg-primary/10 text-primary font-normal">
                          Combo
                        </Badge>
                      )}
                      {item.outOfStock && (
                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5 font-normal">
                          Out of stock
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                      <CartPriceInput value={item.price} onChange={(price) => updatePrice(item.id, price)} />
                      <span>× {item.quantity} =</span>
                      <span className="font-bold text-foreground">
                        {formatBDT(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQty(item.id, -1)}
                      className="h-6 w-6 rounded-md border border-border flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQty(item.id, 1)}
                      className="h-6 w-6 rounded-md border border-border flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="h-6 w-6 rounded-md flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors ml-0.5 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {cart.length > 0 && (
            <div className="pt-3 border-t border-border mt-2 shrink-0 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t("common.subtotal", "Cart Subtotal")}:</span>
              <span className="font-bold text-sm text-foreground">{formatBDT(subtotal)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Custom product: anything not in the catalogue, in its own container */}
      <CustomItemCard onAdd={addToCart} />

      {/* =========================================================================
          SECTION 2 (BOTTOM): CUSTOMER INFORMATION & CHECKOUT SUMMARY
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Surokkha-Style Delivery & Customer Address Form */}
        <div className="lg:col-span-7 space-y-5">
          {/* Customer & Billing Address Card */}
          <div className="bg-card border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="border-b border-border/60 pb-3 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  {t("checkout.billing_title", "Customer & Billing Information")}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Search existing customer by phone/email or enter new customer address
                </p>
              </div>
              <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md">
                Step 1
              </span>
            </div>

            <SelectedCustomerBanner
              customer={selectedCustomer}
              onClear={() => setSelectedCustomer(null)}
              currentValues={{
                name: customerName,
                phone: customerPhone,
                email: customerEmail,
                address: billingAddress,
                district: billingDistrict,
                thana: billingThana,
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Customer Full Name */}
              <div className="sm:col-span-2 relative">
                <label className="block text-xs font-bold text-foreground mb-1">
                  Customer Full Name <span className="text-destructive">*</span>
                </label>
                <Input
                  placeholder="e.g. Rahat Ahmed (type name to search existing)"
                  value={customerName}
                  onFocus={() => setActiveLookupField("name")}
                  onBlur={() => setTimeout(() => setActiveLookupField(null), 180)}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setActiveLookupField("name");
                  }}
                  className="h-9 text-xs"
                />
                <CustomerSuggestionsDropdown
                  open={activeLookupField === "name" && customerLookupQuery.length >= 2}
                  customers={customerSuggestions}
                  isLoading={isSearchingCustomers}
                  selectedCustomerId={selectedCustomer?._id}
                  onSelect={handleSelectCustomer}
                  onClose={() => setActiveLookupField(null)}
                />
              </div>

              {/* Mobile Phone Number */}
              <div className="relative">
                <label className="block text-xs font-bold text-foreground mb-1">
                  Phone Number <span className="text-destructive">*</span>
                </label>
                <div className="flex items-center h-9 w-full rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40 overflow-hidden">
                  <span className="bg-muted/60 h-full flex items-center px-2.5 text-xs text-muted-foreground border-r border-input font-medium select-none">
                    +88
                  </span>
                  <input
                    type="text"
                    className="flex-1 h-full bg-transparent px-2.5 text-xs outline-none font-mono placeholder:text-muted-foreground"
                    placeholder="01XXXXXXXXX"
                    maxLength={11}
                    value={customerPhone}
                    onFocus={() => setActiveLookupField("phone")}
                    onBlur={() => setTimeout(() => setActiveLookupField(null), 180)}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                      setCustomerPhone(val);
                      setActiveLookupField("phone");
                    }}
                  />
                </div>
                <CustomerSuggestionsDropdown
                  open={activeLookupField === "phone" && customerLookupQuery.length >= 2}
                  customers={customerSuggestions}
                  isLoading={isSearchingCustomers}
                  selectedCustomerId={selectedCustomer?._id}
                  onSelect={handleSelectCustomer}
                  onClose={() => setActiveLookupField(null)}
                />
              </div>

              {/* Email Address */}
              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-foreground block">
                    Email Address ({t("common.optional", "Optional")})
                  </label>
                  {isEmailInvalid && (
                    <span className="text-[10px] text-destructive font-semibold">
                      Invalid email
                    </span>
                  )}
                </div>
                <Input
                  type="email"
                  placeholder="customer@example.com"
                  value={customerEmail}
                  onFocus={() => setActiveLookupField("email")}
                  onBlur={() => setTimeout(() => setActiveLookupField(null), 180)}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    setActiveLookupField("email");
                  }}
                  className={`h-9 text-xs ${isEmailInvalid ? "border-destructive" : ""}`}
                />
                <CustomerSuggestionsDropdown
                  open={activeLookupField === "email" && customerLookupQuery.length >= 2}
                  customers={customerSuggestions}
                  isLoading={isSearchingCustomers}
                  selectedCustomerId={selectedCustomer?._id}
                  onSelect={handleSelectCustomer}
                  onClose={() => setActiveLookupField(null)}
                />
              </div>

              {/* Street Address */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-foreground mb-1">
                  Street Address & House / Flat / Road <span className="text-destructive">*</span>
                </label>
                <textarea
                  rows={2}
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  placeholder="House #, Road #, Area / Landmark..."
                  className="w-full text-xs bg-background border border-input rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition resize-y"
                />
              </div>

              {/* District Searchable Combobox */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  District <span className="text-destructive">*</span>
                </label>
                <DistrictCombobox
                  value={billingDistrict}
                  onChange={(val) => {
                    setBillingDistrict(val);
                    setBillingThana("");
                  }}
                  placeholder="Select district..."
                />
              </div>

              {/* Thana Searchable Combobox */}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Thana / Area{" "}
                  {["Dhaka", "Gazipur", "Narayanganj"].includes(billingDistrict) && (
                    <span className="text-destructive">*</span>
                  )}
                </label>
                <ThanaCombobox
                  district={billingDistrict}
                  value={billingThana}
                  onChange={(val) => setBillingThana(val)}
                  allowCustom={false}
                  placeholder={
                    ["Dhaka", "Gazipur", "Narayanganj"].includes(billingDistrict)
                      ? "Select thana..."
                      : "Select thana / upazila"
                  }
                />
              </div>
            </div>

            {/* Ship to Different Address Checkbox Toggle */}
            <div className="pt-3 border-t border-border/50">
              <label className="flex items-center gap-2.5 text-xs text-foreground font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shipToDifferent}
                  onChange={(e) => setShipToDifferent(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span className="uppercase tracking-wider text-xs">
                  Ship to a different recipient address
                </span>
              </label>
            </div>
          </div>

          {/* Conditional Shipping Address Section */}
          {shipToDifferent && (
            <div className="bg-primary/[0.03] border-2 border-primary/30 rounded-2xl p-6 shadow-xs space-y-4 animate-in fade-in duration-200">
              <div className="border-b border-primary/20 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-foreground">
                    <Truck className="h-4 w-4 text-primary" />
                    Recipient Shipping Address
                  </h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Package will be dispatched directly to this recipient
                  </p>
                </div>
                <span className="text-xs font-semibold text-rose-600 bg-rose-500/10 px-2.5 py-0.5 rounded-md">
                  Shipping Info
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Recipient Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="Recipient Full Name"
                    value={shipRecipientName}
                    onChange={(e) => setShipRecipientName(e.target.value)}
                    className="h-9 text-xs bg-background"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Recipient Phone <span className="text-destructive">*</span>
                  </label>
                  <div className="flex items-center h-9 w-full rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40 overflow-hidden">
                    <span className="bg-muted/60 h-full flex items-center px-2.5 text-xs text-muted-foreground border-r border-input font-medium select-none">
                      +88
                    </span>
                    <input
                      type="text"
                      className="flex-1 h-full bg-transparent px-2.5 text-xs outline-none font-mono placeholder:text-muted-foreground"
                      placeholder="01XXXXXXXXX"
                      maxLength={11}
                      value={shipPhone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 11);
                        setShipPhone(val);
                      }}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Shipping Street Address <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={shipAddress}
                    onChange={(e) => setShipAddress(e.target.value)}
                    placeholder="Recipient Street, House #, Flat, Landmark..."
                    className="w-full text-xs bg-background border border-input rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition resize-y"
                  />
                </div>

                {/* Shipping District */}
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Shipping District <span className="text-destructive">*</span>
                  </label>
                  <DistrictCombobox
                    value={shipDistrict}
                    onChange={(val) => {
                      setShipDistrict(val);
                      setShipThana("");
                    }}
                    placeholder="Select shipping district..."
                  />
                </div>

                {/* Shipping Thana */}
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Shipping Thana / Area{" "}
                    {["Dhaka", "Gazipur", "Narayanganj"].includes(shipDistrict) && (
                      <span className="text-destructive">*</span>
                    )}
                  </label>
                  <ThanaCombobox
                    district={shipDistrict}
                    value={shipThana}
                    onChange={(val) => setShipThana(val)}
                    allowCustom={false}
                    placeholder={
                      ["Dhaka", "Gazipur", "Narayanganj"].includes(shipDistrict)
                        ? "Select thana..."
                        : "Select thana / upazila"
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* Order Notes */}
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" /> Order Special Instructions / Notes
              </span>
              <span className="text-[10px] text-muted-foreground font-normal">Optional</span>
            </label>
            <textarea
              rows={2}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="e.g. Call before delivery, confidential packaging required..."
              className="w-full text-xs bg-background border border-input rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition resize-y"
            />
          </div>

          {!isOtherSite && selectedCollection && (
            <div className="bg-card border rounded-2xl p-5 shadow-xs">
              <label className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={reportToMeta}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setReportToMeta(checked);
                    if (checked && selectedSiteKey && selectedSiteKey !== "other") {
                      setMetaSite(selectedSiteKey);
                    }
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>
                  <span className="block font-semibold uppercase tracking-wider">Report to Meta</span>
                  <span className="block text-[11px] text-muted-foreground mt-0.5">
                    Sends a Lead event when the order is created, then Purchase (server only) once it is confirmed (processing).
                    {leadInfo?.leadId ? " Uses the customer's checkout details and time from the abandoned checkout." : ""}
                  </span>
                </span>
              </label>
              {reportToMeta && (
                <div className="mt-3 pl-6">
                  <div className="rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs text-foreground">
                    Will report to <span className="font-semibold">{selectedCollection.siteName}</span> Meta Pixel
                    {selectedSiteObj?.pixel?.pixelId ? (
                      <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                        ({selectedSiteObj.pixel.pixelId})
                      </span>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Delivery Tier, Custom Discount, Payment & Order Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <Truck className="h-4 w-4 text-primary" /> Delivery Charges Tier
              </h4>
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-medium">
                {useCustomDelivery ? "Custom Override" : "Auto Calculated"}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div
                className={`p-2.5 rounded-xl border text-center transition-all ${!useCustomDelivery && autoDeliveryFee === 70
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40 text-primary font-bold shadow-xs"
                    : "border-border/60 bg-muted/20 opacity-50"
                  }`}
              >
                <p className="text-[11px] font-bold">Inside Dhaka</p>
                <p className="text-xs font-mono font-extrabold mt-0.5">৳70</p>
              </div>

              <div
                className={`p-2.5 rounded-xl border text-center transition-all ${!useCustomDelivery && autoDeliveryFee === 90
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40 text-primary font-bold shadow-xs"
                    : "border-border/60 bg-muted/20 opacity-50"
                  }`}
              >
                <p className="text-[11px] font-bold">Suburbs</p>
                <p className="text-xs font-mono font-extrabold mt-0.5">৳90</p>
              </div>

              <div
                className={`p-2.5 rounded-xl border text-center transition-all ${!useCustomDelivery && autoDeliveryFee === 120
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40 text-primary font-bold shadow-xs"
                    : "border-border/60 bg-muted/20 opacity-50"
                  }`}
              >
                <p className="text-[11px] font-bold">Outside Dhaka</p>
                <p className="text-xs font-mono font-extrabold mt-0.5">৳120</p>
              </div>
            </div>

            <div className="pt-2 border-t border-border/50 space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={useCustomDelivery}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setUseCustomDelivery(checked);
                    if (checked && customDeliveryFee === "") {
                      setCustomDeliveryFee(String(autoDeliveryFee));
                    }
                  }}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>Custom Delivery Charge</span>
              </label>

              {useCustomDelivery && (
                <div className="flex items-center h-9 w-full rounded-lg border border-input bg-transparent overflow-hidden focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40">
                  <span className="bg-muted/60 h-full flex items-center px-3 text-xs text-muted-foreground border-r border-input font-bold select-none">
                    ৳
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 90"
                    value={customDeliveryFee}
                    onChange={(e) => setCustomDeliveryFee(e.target.value)}
                    className="flex-1 h-full bg-transparent px-3 text-xs outline-none font-semibold"
                  />
                  {customDeliveryFee !== "" && (
                    <button
                      type="button"
                      onClick={() => setCustomDeliveryFee("")}
                      className="px-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Custom Discount Card (Percentage vs Fixed Amount Radio) */}
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider flex items-center justify-between text-foreground border-b border-border/60 pb-2">
              <span className="flex items-center gap-1.5">
                <Percent className="h-4 w-4 text-primary" /> Custom Discount
              </span>
              {discountAmount > 0 && (
                <span className="text-xs font-bold text-emerald-600 font-mono">
                  - {formatBDT(discountAmount)}
                </span>
              )}
            </h4>

            {/* Discount Type Radio Selection */}
            <div className="flex items-center gap-4 pt-0.5">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="radio"
                  name="discountType"
                  value="fixed"
                  checked={discountType === "fixed"}
                  onChange={() => setDiscountType("fixed")}
                  className="text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>Fixed Amount (৳)</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="radio"
                  name="discountType"
                  value="percent"
                  checked={discountType === "percent"}
                  onChange={() => setDiscountType("percent")}
                  className="text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>Percentage Discount (%)</span>
              </label>
            </div>

            {/* Discount Value Input */}
            <div className="relative mt-1">
              <div className="flex items-center h-9 w-full rounded-lg border border-input bg-transparent overflow-hidden focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40">
                <span className="bg-muted/60 h-full flex items-center px-3 text-xs text-muted-foreground border-r border-input font-bold select-none">
                  {discountType === "percent" ? "%" : "৳"}
                </span>
                <input
                  type="number"
                  min="0"
                  max={discountType === "percent" ? "100" : undefined}
                  step="any"
                  placeholder={discountType === "percent" ? "e.g. 10%" : "e.g. 150"}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="flex-1 h-full bg-transparent px-3 text-xs outline-none font-semibold"
                />
                {discountValue && (
                  <button
                    type="button"
                    onClick={() => setDiscountValue("")}
                    className="px-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground border-b border-border/60 pb-2">
              <CircleDollarSign className="h-4 w-4 text-primary" /> Payment Method
            </h4>

            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v ?? "cod")}
            >
              <SelectTrigger className="h-9 w-full text-xs cursor-pointer">
                <SelectValue placeholder="Select Payment Method">
                  {(val) => getPaymentMethodLabel(val || paymentMethod)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cod" className="text-xs font-medium">Cash on Delivery (COD)</SelectItem>
                {paymentOptions
                  .filter((opt) => opt.value !== "cod")
                  .map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <div className="grid grid-cols-2 items-center gap-2 pt-2">
              <label className="text-xs font-semibold text-foreground">Paid Amount (৳)</label>
              <Input
                type="number"
                className="h-8 text-right font-medium text-xs"
                min={0}
                max={finalTotal}
                placeholder="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Due:</span>
              <span className={`font-bold ${pendingAmount > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                {formatBDT(pendingAmount)}
              </span>
            </div>
          </div>

          <div className="bg-card border rounded-2xl p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground border-b border-border/60 pb-2">
              Final Order Summary
            </h4>

            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-foreground">{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charge{useCustomDelivery ? " (Custom)" : ""}:</span>
                <span className="font-semibold text-foreground">{formatBDT(deliveryFee)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>
                    Discount {discountType === "percent" ? `(${discountValue}%)` : "(Custom)"}:
                  </span>
                  <span>- {formatBDT(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-foreground pt-2.5 border-t border-border">
                <span>Grand Total:</span>
                <span className="text-primary font-mono text-lg">{formatBDT(finalTotal)}</span>
              </div>
              {paidValue > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold pt-1">
                  <span>Paid Amount:</span>
                  <span className="font-mono">- {formatBDT(paidValue)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-sm font-bold pt-1.5 border-t border-border/60">
                <span className="text-foreground">Due:</span>
                <span className={`font-mono text-base ${pendingAmount > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                  {formatBDT(pendingAmount)}
                </span>
              </div>
            </div>

            {/* Custom Order ID Info Badge */}
            <div className="bg-muted/50 rounded-xl p-3 text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Order ID Prefix:</span>
              <span className="font-mono font-bold text-primary">CO (Custom Order)</span>
            </div>

            {/* Create Order Submit Button */}
            <Button
              className="w-full h-12 text-sm font-bold cursor-pointer mt-2"
              onClick={handleSubmit}
              disabled={isSubmitting || cart.length === 0}
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 mr-2 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Creating Custom Order...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirm & Create Custom Order
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Variation Selection Dialog */}
      <ProductAddDialog
        product={dialogProduct}
        onClose={() => setDialogProduct(null)}
        onAddToCart={addToCart}
      />

      {/* Order Completion Dialog */}
      <Dialog
        open={Boolean(completedOrder)}
        onOpenChange={(open) => {
          if (!open) closeCompletedDialog();
        }}
      >
        <DialogContent className="sm:max-w-md" showCloseButton>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold leading-snug">
              Custom Order Placed Successfully
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Order has been created with custom pricing and delivery charge.
            </DialogDescription>
          </DialogHeader>

          {completedOrder && (
            <div className="space-y-3.5 py-2">
              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Order ID
                    </p>
                    <p className="font-mono font-bold text-sm text-primary">
                      {completedOrder.orderNumber}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Grand Total
                    </p>
                    <p className="font-bold text-base text-primary">
                      {formatBDT(completedOrder.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Customer</p>
                    <p className="font-medium truncate">{completedOrder.customerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Phone</p>
                    <p className="font-mono">{completedOrder.customerPhone}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Payment Method</p>
                    <p className="font-medium">{completedOrder.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Delivery District</p>
                    <p className="font-medium">{completedOrder.district} {completedOrder.thana ? `(${completedOrder.thana})` : ""}</p>
                  </div>
                </div>

                {completedOrder.discountAmount > 0 && (
                  <div className="pt-2 border-t border-border/60 flex justify-between text-xs text-emerald-600 font-medium">
                    <span>Discount Applied:</span>
                    <span>- {formatBDT(completedOrder.discountAmount)}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-border/60 space-y-1 text-xs">
                  {completedOrder.paidAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Paid Amount:</span>
                      <span className="font-mono">- {formatBDT(completedOrder.paidAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold">
                    <span className="text-foreground">Due:</span>
                    <span className={`font-mono ${completedOrder.dueAmount > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                      {formatBDT(completedOrder.dueAmount ?? completedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  className="w-full cursor-pointer text-xs font-semibold gap-1.5"
                  disabled={sendingWhatsApp}
                  onClick={handleSendWhatsApp}
                >
                  {sendingWhatsApp ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5 text-primary" />}
                  {pendingWhatsAppShare ? "Share on WhatsApp" : "Send WhatsApp"}
                </Button>
                <Button
                  variant="default"
                  className="w-full cursor-pointer text-xs font-semibold"
                  onClick={handleDownloadInvoice}
                >
                  Download / Print
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CustomOrderSiteModal
        open={siteModalOpen}
        onOpenChange={setSiteModalOpen}
        collections={siteCollections}
        selectedSiteKey={selectedSiteKey}
        onSelectSite={handleSelectSite}
        allowDismiss={Boolean(selectedSiteKey)}
      />

      <SendOrderInvoiceModal
        open={sendEmailModalOpen}
        onOpenChange={setSendEmailModalOpen}
        order={completedOrder?.order || (completedOrder ? {
          ...completedOrder,
          _id: completedOrder?.order?._id,
          orderNumber: completedOrder?.orderNumber,
          billingInfo: {
            fullName: completedOrder.customerName,
            email: completedOrder.customerEmail,
            phone: completedOrder.customerPhone,
            address: completedOrder.deliveryAddress,
            district: completedOrder.district,
            thana: completedOrder.thana,
          },
        } : null)}
      />
      <MobileActionBar
        summary={
          <>
            <span>Grand Total ({cart.reduce((s, c) => s + c.quantity, 0)} items)</span>
            <span className="font-mono text-sm font-bold tabular-nums text-primary">{formatBDT(finalTotal)}</span>
          </>
        }
      >
        <Button
          type="button"
          className="w-full h-11 text-sm font-bold cursor-pointer"
          onClick={handleSubmit}
          disabled={isSubmitting || cart.length === 0}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Creating Custom Order...
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4 mr-2" />
              Confirm & Create Custom Order
            </>
          )}
        </Button>
      </MobileActionBar>
    </div>
  );
};

export default NewCustomOrderPage;
