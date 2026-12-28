import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { ProductCatalogGrid } from '@/components/dashboard/products/ProductCatalogGrid';
import { useProducts } from '@/hooks/use-products';
import { useSoldCounts } from '@/hooks/use-sold-counts';
import { apiClient } from '@/lib/api-client';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { clientConfig } from '@/clientConfig';

// Renders the paginated products catalog table with stock modal, duplication, and delete confirmation
export const ProductsTable = ({
  searchQuery,
  categoryFilter,
  brandFilter,
  stockStatusFilter = 'all',
  sortBy = 'default',
  page = 1,
  pageSize = 15,
  onTotalPagesChange,
  onMetaChange,
  onResetFilters,
  selectedIds,
  onSelectedIdsChange,
  fixedOnSale = false,
  isReadOnly = false,
  apiEndpoint = '/api/v1/products',
  queryKey = 'products',
  detailBaseRoute = '/dashboard/products',
  addNewRoute = '/dashboard/products/new',
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setDuplicateDraft } = useDashboardStore();
  const hasBrand = clientConfig?.features?.brand !== false && clientConfig?.features?.brands !== false;

  const [duplicatingId, setDuplicatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [stockTarget, setStockTarget] = useState(null);
  const [targetStockStatus, setTargetStockStatus] = useState('instock');
  const [targetVariants, setTargetVariants] = useState([]);
  const [isUpdatingStock, setIsUpdatingStock] = useState(false);

  const { data: soldCounts = {} } = useSoldCounts();
  const { data: responseData, isLoading, isError, error, refetch } = useProducts({
    apiEndpoint,
    queryKey,
    search: searchQuery,
    category: categoryFilter !== 'All' && categoryFilter !== 'LowStock' ? categoryFilter : undefined,
    brand: brandFilter !== 'All' ? brandFilter : undefined,
    stockStatus: stockStatusFilter !== 'all' ? stockStatusFilter : undefined,
    sort: sortBy !== 'default' ? sortBy : undefined,
    onSale: fixedOnSale ? true : undefined,
    isActive: true,
    page,
    limit: pageSize,
  });

  const rawProducts = responseData?.data ?? [];
  const totalPages = responseData?.meta?.totalPages ?? 1;
  const totalCount = responseData?.meta?.total ?? rawProducts.length;

  const products = useMemo(() => {
    if (sortBy === 'best-selling') {
      return [...rawProducts].sort(
        (a, b) => (soldCounts[b.id]?.orderCount || 0) - (soldCounts[a.id]?.orderCount || 0)
      );
    }
    return rawProducts;
  }, [rawProducts, sortBy, soldCounts]);

  useEffect(() => {
    if (onTotalPagesChange && responseData?.meta) {
      onTotalPagesChange(totalPages);
    }
    if (onMetaChange && responseData?.meta) {
      onMetaChange({ total: totalCount, totalPages, shown: rawProducts.length });
    }
  }, [totalPages, totalCount, rawProducts.length, onTotalPagesChange, onMetaChange, responseData]);

  useEffect(() => {
    if (stockTarget) {
      setTargetStockStatus(stockTarget.status === 'In Stock' ? 'instock' : 'outofstock');
      if (stockTarget.type === 'variant' && Array.isArray(stockTarget.variants)) {
        setTargetVariants(
          stockTarget.variants.map((v) => ({
            ...v,
            stockStatus: v.stockStatus || 'instock',
          }))
        );
      } else {
        setTargetVariants([]);
      }
    }
  }, [stockTarget]);

  // Duplicates an existing product into the creation draft and opens the editor
  const handleDuplicate = async (product) => {
    setDuplicatingId(product.id);
    try {
      const res = await apiClient.get(`${apiEndpoint}/${product.id}`);
      const fullProduct = res.data?.data || res.data;
      if (!fullProduct) throw new Error('No product data received');
      setDuplicateDraft(fullProduct);
      navigate(addNewRoute);
    } catch {
      toast.error(t('products.duplicate_failed', { name: product.name, defaultValue: `Failed to duplicate "${product.name}". Please try again.` }));
    } finally {
      setDuplicatingId(null);
    }
  };

  // Moves the selected product to Trash and refreshes list + tab counts
  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`${apiEndpoint}/${deleteTarget.id}`);
      toast.success(`"${deleteTarget.name}" moved to Trash.`);
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', queryKey] });
      onSelectedIdsChange(selectedIds.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsDeleting(false);
    }
  };

  // Updates an individual variant's stock status inside the stock modal
  const handleVariantStockChange = (size, newStatus) => {
    setTargetVariants((prev) =>
      prev.map((v) => (v.size === size ? { ...v, stockStatus: newStatus } : v))
    );
  };

  // Applies one availability status across all variants in the stock modal
  const handleMarkAllVariants = (status) => {
    setTargetVariants((prev) =>
      prev.map((v) => ({ ...v, stockStatus: status }))
    );
  };

  // Persists product or variant stock changes and refreshes queries
  const handleUpdateStockStatus = async () => {
    if (!stockTarget) return;
    setIsUpdatingStock(true);
    try {
      if (stockTarget.type === 'variant' && targetVariants.length > 0) {
        const anyInStock = targetVariants.some((v) => v.stockStatus === 'instock');
        await apiClient.put(`${apiEndpoint}/${stockTarget.id}`, {
          variants: targetVariants,
          stockStatus: anyInStock ? 'instock' : 'outofstock',
        });
      } else {
        await apiClient.put(`${apiEndpoint}/${stockTarget.id}`, {
          stockStatus: targetStockStatus,
        });
      }
      toast.success(t('products.stock_updated_success', { name: stockTarget.name, defaultValue: `Stock status of "${stockTarget.name}" updated successfully.` }));
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', queryKey] });
      setStockTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsUpdatingStock(false);
    }
  };

  // Toggles selection for a single product row
  const toggleProductSelection = (id, checked) => {
    if (checked) {
      onSelectedIdsChange(Array.from(new Set([...selectedIds, id])));
    } else {
      onSelectedIdsChange(selectedIds.filter((item) => item !== id));
    }
  };

  // Toggles selection for all rows currently visible on this page
  const togglePageSelection = (checked) => {
    const pageIds = products.map((p) => p.id);
    if (checked) {
      onSelectedIdsChange(Array.from(new Set([...selectedIds, ...pageIds])));
    } else {
      onSelectedIdsChange(selectedIds.filter((id) => !pageIds.includes(id)));
    }
  };

  const hasActiveFilter = Boolean(
    searchQuery ||
    (categoryFilter && categoryFilter !== 'All') ||
    (brandFilter && brandFilter !== 'All') ||
    (stockStatusFilter && stockStatusFilter !== 'all')
  );

  return (
    <>
      <ProductCatalogGrid
        rows={products}
        soldCounts={soldCounts}
        selectedIds={selectedIds}
        hasBrand={hasBrand}
        isReadOnly={isReadOnly}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : ''}
        duplicatingId={duplicatingId}
        detailBaseRoute={detailBaseRoute}
        nameColumnHeader={t('products.product_name', 'Product')}
        emptyTitle={t('products.no_products_found', 'No matching products')}
        emptyDescription={t('products.no_products_desc', 'No products match your current filters.')}
        emptyFiltered={hasActiveFilter}
        onResetFilters={onResetFilters}
        onRetry={refetch}
        onToggleRow={toggleProductSelection}
        onTogglePage={togglePageSelection}
        onChangeStock={setStockTarget}
        onDuplicate={handleDuplicate}
        onDelete={(row) => setDeleteTarget({ id: row.id, name: row.name })}
        labels={{
          actions: t('common.actions', 'Actions'),
          viewEdit: t('products.view_edit_product', 'View / Edit Product'),
          changeStock: t('products.change_stock', 'Change Stock'),
          duplicating: t('products.duplicating', 'Duplicating...'),
          duplicate: t('products.duplicate_product', 'Duplicate Product'),
          deleteLabel: t('products.delete_product', 'Delete Product'),
        }}
      />

      <Dialog open={!!stockTarget} onOpenChange={(open) => !open && setStockTarget(null)}>
        <DialogContent className={stockTarget?.type === 'variant' && targetVariants.length > 0 ? 'sm:max-w-[520px]' : 'sm:max-w-[420px]'}>
          <DialogHeader>
            <DialogTitle>
              {stockTarget?.type === 'variant' && targetVariants.length > 0 ? t('products.change_variation_stock', 'Change Variation Stock') : t('products.change_stock')}
            </DialogTitle>
            <DialogDescription>
              {t('products.update_availability_for', { name: stockTarget?.name, defaultValue: `Update availability status for ${stockTarget?.name}.` })}
            </DialogDescription>
          </DialogHeader>

          {stockTarget?.type === 'variant' && targetVariants.length > 0 ? (
            <div className="space-y-3.5 py-1">
              <div className="flex items-center justify-between bg-muted/30 px-3 py-2 rounded-lg border text-xs">
                <span className="font-medium text-muted-foreground">
                  {t('common.status')}: <span className="font-semibold text-foreground">{targetVariants.filter((v) => v.stockStatus === 'instock').length}</span> {t('common.of')} {targetVariants.length} {t('products.in_stock')}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] px-2 gap-1 text-success border-success/30 hover:bg-success/10 cursor-pointer"
                    onClick={() => handleMarkAllVariants('instock')}
                  >
                    <Check className="h-3 w-3" /> {t('products.all_in', 'All In')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] px-2 gap-1 text-destructive border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                    onClick={() => handleMarkAllVariants('outofstock')}
                  >
                    <X className="h-3 w-3" /> {t('products.all_out', 'All Out')}
                  </Button>
                </div>
              </div>

              <div className="max-h-[260px] overflow-y-auto divide-y border rounded-lg bg-background">
                {targetVariants.map((v, idx) => (
                  <div key={v.size || idx} className="flex items-center justify-between px-3 py-2.5 gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground truncate">{v.size}</p>
                      {v.sku && <p className="text-[10px] text-muted-foreground font-mono truncate">{v.sku}</p>}
                    </div>

                    <div className="w-[145px] shrink-0">
                      <Select
                        value={v.stockStatus || 'instock'}
                        onValueChange={(val) => handleVariantStockChange(v.size, val || 'instock')}
                      >
                        <SelectTrigger className="text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border shadow-md">
                          <SelectItem value="instock" className="text-xs cursor-pointer">
                            <span className="flex items-center gap-1.5 font-medium text-success">
                              <span className="h-2 w-2 rounded-full bg-current inline-block" />
                              {t('products.in_stock')}
                            </span>
                          </SelectItem>
                          <SelectItem value="outofstock" className="text-xs cursor-pointer">
                            <span className="flex items-center gap-1.5 font-medium text-destructive">
                              <span className="h-2 w-2 rounded-full bg-current inline-block" />
                              {t('products.out_of_stock')}
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground">{t('products.current_status', 'Current Status:')}</span>
                <span className="text-sm font-semibold">
                  {stockTarget?.status === 'In Stock' ? (
                    <span className="text-success">{t('products.in_stock')}</span>
                  ) : (
                    <span className="text-destructive">{t('products.out_of_stock')}</span>
                  )}
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground">{t('products.new_availability', 'New Availability:')}</span>
                <Select value={targetStockStatus} onValueChange={(val) => setTargetStockStatus(val || '')}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('common.select_option')} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border shadow-md">
                    <SelectItem value="instock" className="cursor-pointer">{t('products.in_stock')}</SelectItem>
                    <SelectItem value="outofstock" className="cursor-pointer">{t('products.out_of_stock')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="cancel"
              onClick={() => setStockTarget(null)}
              disabled={isUpdatingStock}
            >
              {t('common.cancel')}
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium cursor-pointer"
              onClick={handleUpdateStockStatus}
              disabled={isUpdatingStock}
            >
              {isUpdatingStock ? t('common.updating') : t('common.update')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDeleteProduct}
        isDeleting={isDeleting}
        title={t('products.delete_product', 'Delete Product')}
        description={`Delete "${deleteTarget?.name ?? ''}"? It moves to the Trash (hidden from the store) and can be restored from there.`}
      />
    </>
  );
};
