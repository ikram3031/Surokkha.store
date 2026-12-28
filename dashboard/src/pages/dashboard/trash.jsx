import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Search,
  Trash2,
  RotateCcw,
  Package,
  ShoppingBag,
  AlertCircle,
  Eye,
  CheckCircle2,
  ImageIcon,
  Truck,
} from 'lucide-react';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { useCategories, useBrands, getCategoryName, getBrandName } from '@/lib/category-cache';
import { clientConfig } from '@/clientConfig';
import { toast } from 'sonner';
import { useNavigate, Link } from 'react-router-dom';
import { formatDate, formatDateTime } from '@/utils/dateHelper';
import { StatusChip } from '@/pages/dashboard/orders/orderList/view2/StatusChip';
import { PageHeader } from '@/components/ui/page-header';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';
import { useProductCollections, ITEMS_COLLECTION_CONFIG } from '@/config/productCollections';

const formatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

const TrashPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const hasBrand = clientConfig?.features?.brand !== false && clientConfig?.features?.brands !== false;

  const { collections: productCollections } = useProductCollections();
  const [trashType, setTrashType] = useState('products');

  const catalogTabs = useMemo(() => {
    const seen = new Set();
    const tabs = [];
    for (const col of productCollections) {
      if (!col?.collection || seen.has(col.collection)) continue;
      seen.add(col.collection);
      tabs.push({
        value: col.collection,
        label: col.collection === 'products' ? 'Deleted Products' : col.siteName,
        noun: 'Product',
        pluralLabel: 'products',
        endpoint: col.apiEndpoint,
        queryKey: col.queryKey,
      });
    }
    tabs.push({
      value: ITEMS_COLLECTION_CONFIG.collection,
      label: 'Deleted Items',
      noun: 'Item',
      pluralLabel: 'items',
      endpoint: ITEMS_COLLECTION_CONFIG.apiEndpoint,
      queryKey: ITEMS_COLLECTION_CONFIG.queryKey,
    });
    return tabs;
  }, [productCollections]);

  const activeCatalog = catalogTabs.find((tab) => tab.value === trashType) || null;
  const isCatalog = Boolean(activeCatalog);
  const catalogPath = activeCatalog?.pluralLabel || 'products';
  const catalogNoun = activeCatalog?.noun || 'Product';

  // Common Filter / Pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  // Product specific filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [brandFilter, setBrandFilter] = useState('All');

  // Order specific filters
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');

  // Dialog states
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bulkActionTarget, setBulkActionTarget] = useState(null); // 'restore' | 'delete'

  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  // Reset page & selection on mode switch
  const handleTypeSwitch = (type) => {
    setTrashType(type);
    setCurrentPage(1);
    setSelectedIds([]);
    setSearchQuery('');
  };

  // 1. Fetch Inactive Products
  const {
    data: productsData,
    isLoading: isProductsLoading,
    isError: isProductsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: [
      'trash-products',
      { type: activeCatalog?.value || trashType, search: searchQuery, category: categoryFilter, brand: brandFilter, page: currentPage },
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('isActive', 'false');
      params.append('page', String(currentPage));
      params.append('limit', '15');
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (categoryFilter !== 'All') params.append('category', categoryFilter);
      if (brandFilter !== 'All') params.append('brand', brandFilter);

      const res = await apiClient.get(`${activeCatalog.endpoint}?${params.toString()}`);
      return res.data;
    },
    enabled: isCatalog,
  });

  // 2. Fetch Inactive / Deleted Orders
  const {
    data: ordersData,
    isLoading: isOrdersLoading,
    isError: isOrdersError,
    refetch: refetchOrders,
  } = useQuery({
    queryKey: [
      'trash-orders',
      { search: searchQuery, status: orderStatusFilter, page: currentPage },
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('active', 'false');
      params.append('page', String(currentPage));
      params.append('limit', '15');
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (orderStatusFilter !== 'All') params.append('status', orderStatusFilter);

      const res = await apiClient.get(`/api/v1/orders?${params.toString()}`);
      return res.data;
    },
    enabled: trashType === 'orders',
  });

  const products = productsData?.data ?? [];
  const productTotalPages = productsData?.meta?.totalPages ?? 1;

  const orders = ordersData?.data ?? [];
  const orderTotalPages = ordersData?.meta?.totalPages ?? ordersData?.pagination?.pages ?? 1;

  const totalPages = isCatalog ? productTotalPages : orderTotalPages;

  // Single Actions
  const handleRestoreProduct = async (product) => {
    setIsProcessing(true);
    try {
      await apiClient.put(`${activeCatalog.endpoint}/${product.id || product._id}`, { isActive: true });
      toast.success(`${catalogNoun} "${product.name}" restored successfully!`);
      queryClient.invalidateQueries({ queryKey: ['trash-products'] });
      queryClient.invalidateQueries({ queryKey: [activeCatalog.queryKey] });
      setRestoreTarget(null);
    } catch {
      toast.error('Failed to restore product.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePermanentDeleteProduct = async (product) => {
    setIsProcessing(true);
    try {
      await apiClient.delete(`${activeCatalog.endpoint}/${product.id || product._id}?permanent=true`);
      toast.success(`${catalogNoun} "${product.name}" permanently deleted.`);
      queryClient.invalidateQueries({ queryKey: ['trash-products'] });
      queryClient.invalidateQueries({ queryKey: [activeCatalog.queryKey] });
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete product permanently.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestoreOrder = async (order) => {
    setIsProcessing(true);
    try {
      await apiClient.put(`/api/v1/orders/${order.id || order._id}`, { active: true });
      toast.success(`Order #${order.orderNumber} restored successfully!`);
      queryClient.invalidateQueries({ queryKey: ['trash-orders'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setRestoreTarget(null);
    } catch {
      toast.error('Failed to restore order.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Bulk Actions
  const handleBulkRestore = async () => {
    setIsProcessing(true);
    try {
      if (isCatalog) {
        await Promise.all(
          selectedIds.map((id) => apiClient.put(`${activeCatalog.endpoint}/${id}`, { isActive: true }))
        );
        toast.success(`${selectedIds.length} ${catalogPath} restored successfully!`);
        queryClient.invalidateQueries({ queryKey: ['trash-products'] });
        queryClient.invalidateQueries({ queryKey: [activeCatalog.queryKey] });
      } else {
        await Promise.all(
          selectedIds.map((id) => apiClient.put(`/api/v1/orders/${id}`, { active: true }))
        );
        toast.success(`${selectedIds.length} orders restored successfully!`);
        queryClient.invalidateQueries({ queryKey: ['trash-orders'] });
        queryClient.invalidateQueries({ queryKey: ['orders'] });
      }
      setSelectedIds([]);
      setBulkActionTarget(null);
    } catch {
      toast.error('Failed to restore selected items.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    setIsProcessing(true);
    try {
      if (isCatalog) {
        await Promise.all(
          selectedIds.map((id) => apiClient.delete(`${activeCatalog.endpoint}/${id}?permanent=true`))
        );
        toast.success(`${selectedIds.length} ${catalogPath} permanently deleted.`);
        queryClient.invalidateQueries({ queryKey: ['trash-products'] });
        queryClient.invalidateQueries({ queryKey: [activeCatalog.queryKey] });
      } else {
        await apiClient.post('/api/v1/orders/bulk-delete', { ids: selectedIds });
        toast.success(`${selectedIds.length} orders permanently deleted.`);
        queryClient.invalidateQueries({ queryKey: ['trash-orders'] });
      }
      setSelectedIds([]);
      setBulkActionTarget(null);
    } catch {
      toast.error('Failed to delete selected items.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Checkbox helpers
  const handleSelectAll = (checked, items) => {
    if (checked) {
      setSelectedIds(items.map((item) => item.id || item._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title="Trash & Inactive Archive"
        description="Restore or permanently remove deleted (inactive) products, items and orders."
        actions={
          <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1.5 rounded-xl border border-border">
            {catalogTabs.map((tab) => (
              <label
                key={tab.value}
                onClick={() => handleTypeSwitch(tab.value)}
                className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  trashType === tab.value
                    ? 'bg-background text-foreground shadow-xs border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <input
                  type="radio"
                  name="trashType"
                  value={tab.value}
                  checked={trashType === tab.value}
                  onChange={() => handleTypeSwitch(tab.value)}
                  className="sr-only"
                />
                <Package className="h-3.5 w-3.5 text-primary" />
                <span>{tab.label}</span>
              </label>
            ))}

            <label
              onClick={() => handleTypeSwitch('orders')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                trashType === 'orders'
                  ? 'bg-background text-foreground shadow-xs border border-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <input
                type="radio"
                name="trashType"
                value="orders"
                checked={trashType === 'orders'}
                onChange={() => handleTypeSwitch('orders')}
                className="sr-only"
              />
              <ShoppingBag className="h-3.5 w-3.5 text-primary" />
              <span>Deleted Orders</span>
            </label>
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={
              isCatalog
                ? `Search deleted ${catalogPath} by name, SKU...`
                : 'Search deleted orders by number, phone...'
            }
            className="pl-8 h-9 text-xs"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
          />
        </div>

        {/* Product Filters */}
        {isCatalog && (
          <div className="flex items-center gap-2 w-full sm:w-auto ml-auto justify-end flex-wrap">
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
                setSelectedIds([]);
              }}
            >
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.did || c.slug} value={c.slug || c.did}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={brandFilter}
              onValueChange={(val) => {
                setBrandFilter(val);
                setCurrentPage(1);
                setSelectedIds([]);
              }}
            >
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Brands</SelectItem>
                {brands.map((b) => (
                  <SelectItem key={b.did || b.slug} value={b.slug || b.did}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Order Filters */}
        {trashType === 'orders' && (
          <div className="flex items-center gap-2 w-full sm:w-auto ml-auto justify-end flex-wrap">
            <Select
              value={orderStatusFilter}
              onValueChange={(val) => {
                setOrderStatusFilter(val);
                setCurrentPage(1);
                setSelectedIds([]);
              }}
            >
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Statuses</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/10 border border-primary/20 rounded-xl px-4 py-2.5 animate-in fade-in">
          <span className="text-xs font-semibold text-primary tabular-nums">
            {selectedIds.length} item{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBulkActionTarget('restore')}
              disabled={isProcessing}
              className="h-8 text-xs font-semibold flex items-center gap-1.5 text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Selected
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setBulkActionTarget('delete')}
              disabled={isProcessing}
              className="h-8 text-xs font-semibold flex items-center gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Permanently
            </Button>
          </div>
        </div>
      )}

      {isCatalog && (
        <ResponsiveDataTable
          rows={products}
          isLoading={isProductsLoading}
          isError={isProductsError}
          errorTitle={`Failed to load deleted ${catalogPath}.`}
          onRetry={refetchProducts}
          emptyTitle="Trash is empty"
          emptyDescription={`There are no deleted ${catalogPath} right now.`}
          renderMobileCard={(product) => {
            const id = product.id || product._id;
            const isSelected = selectedIds.includes(id);
            const img = product.imageUrl || product.thumbnailUrl;
            const price = product.price || product.basePrice || product.variants?.[0]?.price || '—';

            return (
              <MobileRecordCard key={id} selected={isSelected}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer shrink-0"
                    checked={isSelected}
                    onChange={() => handleToggleSelect(id)}
                  />
                  <div className="h-12 w-12 rounded-md border bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
                    {img ? (
                      <img src={resolveImageUrl(img)} alt={product.name} className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground truncate">{product.name}</p>
                      <Badge variant="destructive" className="text-[10px] uppercase font-bold shrink-0">
                        Inactive
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono truncate">/{product.slug}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold tabular-nums">৳{price}</span>
                      <Badge variant="outline" className="capitalize text-[10px]">
                        {product.type || 'simple'}
                      </Badge>
                      {product.sku && (
                        <span className="text-[11px] font-mono text-muted-foreground">SKU: {product.sku}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-border/60">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRestoreTarget(product)}
                    className="h-8 px-3 text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setDeleteTarget(product)}
                    className="h-8 px-3 text-xs cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Delete Permanently
                  </Button>
                </div>
              </MobileRecordCard>
            );
          }}
          renderTable={() => (
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">
                      <input
                        type="checkbox"
                        className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                        checked={products.length > 0 && selectedIds.length === products.length}
                        onChange={(e) => handleSelectAll(e.target.checked, products)}
                      />
                    </TableHead>
                    <TableHead className="w-16">Image</TableHead>
                    <TableHead>{catalogNoun} Name</TableHead>
                    <TableHead className="hidden md:table-cell">SKU</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead className="hidden lg:table-cell">{hasBrand ? 'Category & Brand' : 'Category'}</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const id = product.id || product._id;
                    const isSelected = selectedIds.includes(id);
                    const img = product.imageUrl || product.thumbnailUrl;

                    return (
                      <TableRow
                        key={id}
                        className={isSelected ? 'bg-muted/40' : 'hover:bg-muted/20'}
                      >
                        <TableCell className="text-center">
                          <input
                            type="checkbox"
                            className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="h-10 w-10 rounded-md border bg-muted/40 flex items-center justify-center overflow-hidden shrink-0">
                            {img ? (
                              <img src={resolveImageUrl(img)} alt={product.name} className="h-full w-full object-cover" />
                            ) : (
                              <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-foreground truncate max-w-[220px]">
                              {product.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono">
                              /{product.slug}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-xs font-mono text-muted-foreground">
                          {product.sku || '—'}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline" className="capitalize text-[10px]">
                            {product.type || 'simple'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-semibold tabular-nums">
                          ৳{product.price || product.basePrice || (product.variants?.[0]?.price) || '—'}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                          <div className="space-y-0.5">
                            <p className="font-medium truncate max-w-[150px]">
                              📁 {getCategoryName(product.category || product.categories?.[0], categories)}
                            </p>
                            {hasBrand && (
                              <p className="text-[11px] truncate max-w-[150px]">
                                🏷️ {getBrandName(product.brand || product.brands?.[0], brands)}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="destructive" className="text-[10px] uppercase font-bold">
                            Inactive
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setRestoreTarget(product)}
                              title={`Restore ${catalogNoun} (Set Active)`}
                              className="h-8 px-2.5 text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              Restore
                            </Button>
                            <Button
                              size="sm"
                              variant="cancel"
                              onClick={() => setDeleteTarget(product)}
                              title={`Permanently Delete ${catalogNoun}`}
                              className="h-8 px-2 text-xs cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        />
      )}

      {trashType === 'orders' && (
        <ResponsiveDataTable
          rows={orders}
          isLoading={isOrdersLoading}
          isError={isOrdersError}
          errorTitle="Failed to load deleted orders."
          onRetry={refetchOrders}
          emptyTitle="No deleted orders"
          emptyDescription="There are no soft-deleted orders in the archive."
          renderMobileCard={(order) => {
            const id = order.id || order._id;
            const isSelected = selectedIds.includes(id);
            const customer = order.billingInfo || order.shippingInfo || {};
            const courier = order.courier || {};
            const hasConsignment = Boolean(courier.consignmentId);

            return (
              <MobileRecordCard
                key={id}
                selected={isSelected}
                onClick={() => navigate(`/dashboard/orders/${id}`)}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer shrink-0"
                    checked={isSelected}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => handleToggleSelect(id)}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-primary">
                        #{order.orderNumber || id.slice(-6)}
                      </span>
                      <StatusChip kind="order" status={order.status || 'cancelled'} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {customer.fullName || 'Anonymous'}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {customer.phone || customer.email || '—'}
                        </p>
                      </div>
                      <span className="text-sm font-bold tabular-nums shrink-0">
                        ৳{order.totals?.total ?? order.total ?? 0}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
                      <span>{order.createdAt ? `${formatDate(order.createdAt)} · ${formatTime(order.createdAt)}` : '—'}</span>
                      <span>{order.items?.length || 1} item(s)</span>
                    </div>
                    {hasConsignment && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#082F49] px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
                        <Truck className="size-2.5" />
                        {courier.provider ? courier.provider.toUpperCase() : 'PATHAO'} · {courier.consignmentId}
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-border/60"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/dashboard/orders/${id}`)}
                    className="h-8 px-3 text-xs cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5 mr-1.5" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRestoreTarget(order)}
                    className="h-8 px-3 text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Restore
                  </Button>
                </div>
              </MobileRecordCard>
            );
          }}
          renderTable={() => (
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">
                      <input
                        type="checkbox"
                        className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                        checked={orders.length > 0 && selectedIds.length === orders.length}
                        onChange={(e) => handleSelectAll(e.target.checked, orders)}
                      />
                    </TableHead>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead className="hidden sm:table-cell">Items</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead className="hidden lg:table-cell">Courier</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => {
                    const id = order.id || order._id;
                    const isSelected = selectedIds.includes(id);
                    const customer = order.billingInfo || order.shippingInfo || {};
                    const courier = order.courier || {};
                    const hasConsignment = Boolean(courier.consignmentId);

                    return (
                      <TableRow
                        key={id}
                        onClick={() => navigate(`/dashboard/orders/${id}`)}
                        className={`cursor-pointer ${isSelected ? 'bg-muted/40' : 'hover:bg-muted/20'}`}
                      >
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className="rounded border-input text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(id)}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-foreground">
                          <Link
                            to={`/dashboard/orders/${id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-primary hover:underline"
                          >
                            #{order.orderNumber || id.slice(-6)}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="text-xs font-medium text-foreground">
                              {customer.fullName || 'Anonymous'}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {customer.phone || customer.email || '—'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell
                          className="text-xs text-muted-foreground whitespace-nowrap tabular-nums"
                          title={order.createdAt ? formatDateTime(order.createdAt) : ''}
                        >
                          {order.createdAt ? (
                            <div className="space-y-0.5">
                              <span className="block text-foreground font-medium">{formatDate(order.createdAt)}</span>
                              <span className="block text-[11px] text-muted-foreground">{formatTime(order.createdAt)}</span>
                            </div>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-xs font-semibold tabular-nums">
                          {order.items?.length || 1} item(s)
                        </TableCell>
                        <TableCell className="text-xs font-bold tabular-nums">
                          ৳{order.totals?.total ?? order.total ?? 0}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {hasConsignment ? (
                            <div className="space-y-1">
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-[#082F49] px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8] ring-1 ring-[#0369A1] ring-inset"
                                title={`Pathao consignment: ${courier.consignmentId}`}
                              >
                                <Truck className="size-2.5" />
                                {courier.provider ? courier.provider.toUpperCase() : 'PATHAO'}
                                {courier.orderStatus ? ` · ${courier.orderStatus}` : ''}
                              </span>
                              <p className="text-[10px] font-mono text-muted-foreground truncate max-w-[140px]">
                                {courier.consignmentId}
                              </p>
                            </div>
                          ) : courier.provider ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">
                              <Truck className="size-2.5" />
                              {courier.provider} · Not dispatched
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusChip kind="order" status={order.status || 'cancelled'} />
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/dashboard/orders/${id}`)}
                              title="View Order Details"
                              className="h-8 px-2.5 text-xs hover:bg-muted cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setRestoreTarget(order)}
                              title="Restore Order"
                              className="h-8 px-2.5 text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              Restore
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination className="justify-center">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (currentPage > 1) setCurrentPage((p) => p - 1);
                }}
                className={currentPage <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
              />
            </PaginationItem>
            <PaginationItem>
              <span className="px-3 text-xs font-medium text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (currentPage < totalPages) setCurrentPage((p) => p + 1);
                }}
                className={currentPage >= totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Single Restore Confirm Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
        onConfirm={() => {
          if (isCatalog) handleRestoreProduct(restoreTarget);
          else handleRestoreOrder(restoreTarget);
        }}
        title={`Restore ${isCatalog ? catalogNoun : 'Order'}?`}
        description={`Are you sure you want to restore "${
          isCatalog
            ? restoreTarget?.name
            : '#' + (restoreTarget?.orderNumber || restoreTarget?.id)
        }" back to active status?`}
        confirmText="Restore"
        variant="default"
      />

      {/* Single Delete Confirm Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => handlePermanentDeleteProduct(deleteTarget)}
        title={`Permanently Delete ${catalogNoun}?`}
        description={`This action CANNOT be undone. "${deleteTarget?.name}" will be completely removed from the database.`}
        confirmText="Delete Forever"
        variant="destructive"
      />

      {/* Bulk Action Confirm Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(bulkActionTarget)}
        onOpenChange={(open) => !open && setBulkActionTarget(null)}
        onConfirm={() => {
          if (bulkActionTarget === 'restore') handleBulkRestore();
          else handleBulkDelete();
        }}
        title={
          bulkActionTarget === 'restore'
            ? `Restore ${selectedIds.length} ${isCatalog ? catalogPath : 'orders'}?`
            : `Permanently Delete ${selectedIds.length} ${isCatalog ? catalogPath : 'orders'}?`
        }
        description={
          bulkActionTarget === 'restore'
            ? `All selected ${isCatalog ? catalogPath : 'orders'} will be reactivated and restored.`
            : `This action CANNOT be undone. All selected ${isCatalog ? catalogPath : 'orders'} will be permanently removed.`
        }
        confirmText={bulkActionTarget === 'restore' ? 'Restore All' : 'Delete Forever'}
        variant={bulkActionTarget === 'restore' ? 'default' : 'destructive'}
      />
    </div>
  );
};

export default TrashPage;
