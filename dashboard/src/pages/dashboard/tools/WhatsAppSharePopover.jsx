import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  FileText,
  Image as ImageIcon,
  Loader2,
  Package,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  ShoppingBag,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/api-client';
import { useProducts } from '@/hooks/use-products';
import { useItems } from '@/hooks/use-items';
import {
  useProductCollections,
  ITEMS_COLLECTION_CONFIG,
} from '@/config/productCollections';

const STATUS_BADGE_STYLES = {
  pending: 'border-amber-500/40 bg-amber-500/15 text-amber-500',
  confirmed: 'border-sky-500/40 bg-sky-500/15 text-sky-500',
  processing: 'border-blue-500/40 bg-blue-500/15 text-blue-500',
  shipped: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-500',
  delivered: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500',
  completed: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500',
  cancelled: 'border-destructive/40 bg-destructive/15 text-destructive',
  returned: 'border-destructive/40 bg-destructive/15 text-destructive',
};

// Formats a numeric amount into Bangladeshi Taka currency text
const formatBdt = (amount) => {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '৳0';
  return `৳${num.toLocaleString('en-BD')}`;
};

// Formats an ISO date string into a short readable date label
const formatOrderDate = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// Resolves the Tailwind badge classes for a given order status string
const getStatusBadgeClass = (status) => {
  const key = String(status || '').trim().toLowerCase();
  return STATUS_BADGE_STYLES[key] || 'border-border bg-muted text-muted-foreground';
};

// Resolves the best display price and optional struck-through regular price for a product
const getProductPriceDisplay = (product) => {
  const price = Number(product?.price ?? 0);
  const offerPrice = product?.offerPrice != null ? Number(product.offerPrice) : null;
  const hasDiscount = offerPrice != null && !Number.isNaN(offerPrice) && offerPrice < price;
  return { price, offerPrice, hasDiscount };
};

// Fetches orders belonging to the active WhatsApp chat JID
const fetchChatOrders = async (jid) => {
  const res = await apiClient.get(`/api/v1/whatsapp/chats/${encodeURIComponent(jid)}/orders`);
  const payload = res.data?.data ?? res.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.orders)) return payload.orders;
  return [];
};

// Renders the Order Invoice tab content for the active WhatsApp contact
const OrderInvoiceTab = ({
  open,
  activeChat,
  onShareInvoiceImage,
  onShareInvoicePdf,
  busyOrderId,
}) => {
  const jid = activeChat?.jid;
  const {
    data: orders = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['whatsapp-chat-orders', jid],
    queryFn: () => fetchChatOrders(jid),
    enabled: Boolean(open && jid),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-[#00a884]" />
        <span>Loading customer orders...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-destructive">
        <AlertCircle className="h-5 w-5" />
        <span>Failed to load orders for this contact.</span>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-muted-foreground">
        <Receipt className="h-8 w-8 opacity-40" />
        <p className="text-sm font-medium text-foreground">No orders found</p>
        <p className="text-xs max-w-xs">
          There are no orders linked to {activeChat?.name || activeChat?.phone || 'this contact'} yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
      {orders.map((order) => {
        const orderKey = String(order._id || order.id || order.orderNumber);
        const orderNum = order.orderNumber || order.orderId || orderKey.slice(-6);
        const total = order.total ?? order.grandTotal ?? order.totalAmount ?? 0;
        const status = order.status || order.orderStatus || 'pending';
        const isBusy = Boolean(busyOrderId) && String(busyOrderId) === orderKey;

        return (
          <div
            key={orderKey}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border bg-card/60 p-3 hover:bg-muted/40 transition-colors"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold tracking-tight">#{orderNum}</span>
                <Badge
                  variant="outline"
                  className={`text-[10px] h-5 px-1.5 capitalize ${getStatusBadgeClass(status)}`}
                >
                  {status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">
                  {formatBdt(total)}
                </span>
                <span>•</span>
                <span>{formatOrderDate(order.createdAt || order.orderDate)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => onShareInvoiceImage?.(order)}
                className="h-8 px-2.5 text-xs gap-1.5"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-[#00a884]" />
                )}
                <span>Invoice Image</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={() => onShareInvoicePdf?.(order)}
                className="h-8 px-2.5 text-xs gap-1.5"
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-sky-500" />
                )}
                <span>Invoice PDF</span>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Renders a single selectable product or item row with thumbnail and formatted pricing
const ProductPickerRow = ({ product, onSelect }) => {
  const { price, offerPrice, hasDiscount } = getProductPriceDisplay(product);
  const thumb = product.image || product.imageUrl || product.thumbnailUrl;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left flex items-center gap-3 rounded-lg border bg-card/60 p-2 hover:bg-muted/60 hover:border-[#00a884]/40 transition-colors cursor-pointer"
    >
      <div className="h-11 w-11 rounded-md border bg-muted/40 overflow-hidden shrink-0 flex items-center justify-center">
        {thumb ? (
          <img src={thumb} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <Package className="h-4 w-4 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs sm:text-sm font-medium truncate">{product.name}</p>
        <div className="flex items-center gap-2 mt-0.5 tabular-nums">
          {hasDiscount ? (
            <>
              <span className="text-xs font-semibold text-[#00a884]">{formatBdt(offerPrice)}</span>
              <span className="text-[11px] text-muted-foreground line-through">
                {formatBdt(price)}
              </span>
            </>
          ) : (
            <span className="text-xs font-semibold text-foreground">{formatBdt(price)}</span>
          )}
        </div>
      </div>
    </button>
  );
};

// Renders the paginated list body and Prev/Next controls for products or items
const ProductListBody = ({
  items,
  meta,
  page,
  isLoading,
  isError,
  onPageChange,
  onPick,
}) => {
  const totalPages = meta?.totalPages || 1;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-[#00a884]" />
        <span>Loading catalog...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-destructive">
        <AlertCircle className="h-5 w-5" />
        <span>Failed to load products.</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center text-muted-foreground">
        <ShoppingBag className="h-7 w-7 opacity-40" />
        <p className="text-xs font-medium text-foreground">No in-stock products found</p>
        <p className="text-[11px]">Try a different search term or switch site catalog.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
        {items.map((product) => (
          <ProductPickerRow
            key={product.id || product._id}
            product={product}
            onSelect={() => onPick(product)}
          />
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 border-t text-xs text-muted-foreground">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="h-7 px-2 text-xs gap-1"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            className="h-7 px-2 text-xs gap-1"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

// Queries a storefront product collection via useProducts and renders the picker list
const StorefrontProductsList = ({ collection, search, page, onPageChange, onPick }) => {
  const { data, isLoading, isError } = useProducts({
    page,
    limit: 8,
    search,
    stockStatus: 'instock',
    apiEndpoint: collection.apiEndpoint,
    queryKey: collection.queryKey,
  });

  return (
    <ProductListBody
      items={data?.data || []}
      meta={data?.meta}
      page={page}
      isLoading={isLoading}
      isError={isError}
      onPageChange={onPageChange}
      onPick={onPick}
    />
  );
};

// Queries the shared items catalog via useItems and renders the picker list
const SharedItemsList = ({ search, page, onPageChange, onPick }) => {
  const { data, isLoading, isError } = useItems({
    page,
    limit: 8,
    search,
    stockStatus: 'instock',
  });

  return (
    <ProductListBody
      items={data?.data || []}
      meta={data?.meta}
      page={page}
      isLoading={isLoading}
      isError={isError}
      onPageChange={onPageChange}
      onPick={onPick}
    />
  );
};

// Renders the Share Product tab with multi-site pills, search, and paginated results
const ShareProductTab = ({ onSelectProduct, onClose }) => {
  const { collections } = useProductCollections();
  const allCollections = useMemo(
    () => [...collections, ITEMS_COLLECTION_CONFIG],
    [collections]
  );

  const [activeKey, setActiveKey] = useState(() => allCollections[0]?.key || 'ssh');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const activeCollection = useMemo(
    () => allCollections.find((c) => c.key === activeKey) || allCollections[0],
    [allCollections, activeKey]
  );

  // Switches the active site collection pill and resets pagination
  const handleSelectCollection = (key) => {
    setActiveKey(key);
    setPage(1);
  };

  // Forwards the selected product and active collection to the caller and closes the modal
  const handlePickProduct = (product) => {
    onSelectProduct?.(product, activeCollection);
    onClose?.();
  };

  const isItems = activeCollection?.collection === 'items';

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 flex-wrap">
        {allCollections.map((col) => {
          const isActive = col.key === activeCollection?.key;
          return (
            <button
              key={col.key}
              type="button"
              title={col.siteName}
              onClick={() => handleSelectCollection(col.key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                isActive
                  ? col.badgeClass || 'border-[#00a884]/40 bg-[#00a884]/15 text-[#00a884]'
                  : 'border-border bg-muted/40 text-muted-foreground hover:bg-muted'
              }`}
            >
              {col.prefix}
            </button>
          );
        })}
        {activeCollection?.siteName && (
          <span className="text-[11px] text-muted-foreground ml-1 truncate">
            {activeCollection.siteName}
          </span>
        )}
      </div>

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={`Search ${activeCollection?.siteName || 'products'}...`}
          className="pl-9 h-9 text-sm"
        />
      </div>

      {isItems ? (
        <SharedItemsList
          search={debouncedSearch}
          page={page}
          onPageChange={setPage}
          onPick={handlePickProduct}
        />
      ) : (
        <StorefrontProductsList
          collection={activeCollection}
          search={debouncedSearch}
          page={page}
          onPageChange={setPage}
          onPick={handlePickProduct}
        />
      )}
    </div>
  );
};

// Renders the WhatsApp Share modal with Order Invoice and Share Product tabs
export const WhatsAppShareModal = ({
  open,
  onOpenChange,
  activeChat,
  onShareInvoiceImage,
  onShareInvoicePdf,
  onSelectProduct,
  busyOrderId,
}) => {
  const [activeTab, setActiveTab] = useState('orders');

  useEffect(() => {
    if (open) {
      setActiveTab('orders');
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share in WhatsApp</DialogTitle>
          <DialogDescription>
            Send an order invoice or pick a product to share with{' '}
            {activeChat?.name || activeChat?.phone || 'this contact'}.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted/60 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-background text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Order Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'products'
                ? 'bg-background text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Share Product</span>
          </button>
        </div>

        {open && activeTab === 'orders' && (
          <OrderInvoiceTab
            open={open}
            activeChat={activeChat}
            onShareInvoiceImage={onShareInvoiceImage}
            onShareInvoicePdf={onShareInvoicePdf}
            busyOrderId={busyOrderId}
          />
        )}

        {open && activeTab === 'products' && (
          <ShareProductTab
            onSelectProduct={onSelectProduct}
            onClose={() => onOpenChange?.(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

// Renders a compact cart-style product preview card above the WhatsApp chat input bar
export const WhatsAppProductPreviewCard = ({ product, collection, onRemove }) => {
  if (!product) return null;

  const { price, offerPrice, hasDiscount } = getProductPriceDisplay(product);
  const thumb = product.image || product.imageUrl || product.thumbnailUrl;

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 shadow-2xs">
      <div className="h-11 w-11 rounded-md border bg-muted/40 overflow-hidden shrink-0 flex items-center justify-center">
        {thumb ? (
          <img src={thumb} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <Package className="h-4 w-4 text-muted-foreground" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="text-xs sm:text-sm font-medium truncate">{product.name}</p>
          {collection?.prefix && (
            <Badge
              variant="outline"
              className={`text-[10px] h-4 px-1.5 shrink-0 ${
                collection.badgeClass || 'border-border bg-muted text-muted-foreground'
              }`}
            >
              {collection.prefix}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5 tabular-nums">
          {hasDiscount ? (
            <>
              <span className="text-xs font-semibold text-[#00a884]">{formatBdt(offerPrice)}</span>
              <span className="text-[11px] text-muted-foreground line-through">
                {formatBdt(price)}
              </span>
            </>
          ) : (
            <span className="text-xs font-semibold text-foreground">{formatBdt(price)}</span>
          )}
        </div>
      </div>

      <Button
        type="button"
        size="icon"
        variant="ghost"
        onClick={onRemove}
        title="Remove product"
        className="h-7 w-7 shrink-0 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:border-destructive/60 hover:text-destructive cursor-pointer"
      >
        <X className="h-3.5 w-3.5 stroke-[2.5]" />
      </Button>
    </div>
  );
};
