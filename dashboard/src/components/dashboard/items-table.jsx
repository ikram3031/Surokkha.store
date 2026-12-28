import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { useItems } from '@/hooks/use-items';
import { useSoldCounts } from '@/hooks/use-sold-counts';
import { apiClient } from '@/lib/api-client';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { clientConfig } from '@/clientConfig';

// Renders the paginated shared items catalog table matching the products layout
export const ItemsTable = ({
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
  const { data: responseData, isLoading, isError, error, refetch } = useItems({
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

  const rawItems = responseData?.data ?? [];
  const totalPages = responseData?.meta?.totalPages ?? 1;
  const totalCount = responseData?.meta?.total ?? rawItems.length;

  const items = useMemo(() => {
    if (sortBy === 'best-selling') {
      return [...rawItems].sort(
        (a, b) => (soldCounts[b.id]?.orderCount || 0) - (soldCounts[a.id]?.orderCount || 0)
      );
    }
    return rawItems;
  }, [rawItems, sortBy, soldCounts]);

  useEffect(() => {
    if (onTotalPagesChange && responseData?.meta) {
      onTotalPagesChange(totalPages);
    }
    if (onMetaChange && responseData?.meta) {
      onMetaChange({ total: totalCount, totalPages, shown: rawItems.length });
    }
  }, [totalPages, totalCount, rawItems.length, onTotalPagesChange, onMetaChange, responseData]);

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

  // Duplicates an existing shared item into the creation draft and opens the editor
  const handleDuplicate = async (item) => {
    setDuplicatingId(item.id);
    try {
      const res = await apiClient.get(`/api/v1/items/${item.id}`);
      const fullItem = res.data?.data || res.data;
      if (!fullItem) throw new Error('No item data received');
      setDuplicateDraft(fullItem);
      navigate('/dashboard/items/new');
    } catch {
      toast.error(t('items.duplicate_failed', { name: item.name, defaultValue: `Failed to duplicate "${item.name}". Please try again.` }));
    } finally {
      setDuplicatingId(null);
    }
  };

  // Moves the selected item to Trash and refreshes list + tab counts
  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/v1/items/${deleteTarget.id}`);
      toast.success(`"${deleteTarget.name}" moved to Trash.`);
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', 'items'] });
      onSelectedIdsChange(selectedIds.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsDeleting(false);
    }
  };

  // Persists item or variant stock changes and refreshes queries
  const handleSaveStock = async () => {
    if (!stockTarget) return;
    setIsUpdatingStock(true);
    try {
      if (stockTarget.type === 'variant' && targetVariants.length > 0) {
        const anyInStock = targetVariants.some((v) => v.stockStatus === 'instock');
        await apiClient.put(`/api/v1/items/${stockTarget.id}`, {
          variants: targetVariants,
          stockStatus: anyInStock ? 'instock' : 'outofstock',
        });
      } else {
        await apiClient.put(`/api/v1/items/${stockTarget.id}`, {
          stockStatus: targetStockStatus,
        });
      }
      toast.success(t('items.stock_updated_success', { name: stockTarget.name, defaultValue: `Stock status of "${stockTarget.name}" updated successfully.` }));
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', 'items'] });
      setStockTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsUpdatingStock(false);
    }
  };

  // Toggles selection for a single shared item row
  const toggleItemSelection = (id, checked) => {
    if (checked) {
      onSelectedIdsChange(Array.from(new Set([...selectedIds, id])));
    } else {
      onSelectedIdsChange(selectedIds.filter((item) => item !== id));
    }
  };

  // Toggles selection for all rows currently visible on this page
  const togglePageSelection = (checked) => {
    const pageIds = items.map((p) => p.id);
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
        rows={items}
        soldCounts={soldCounts}
        selectedIds={selectedIds}
        hasBrand={hasBrand}
        isReadOnly={isReadOnly}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : ''}
        duplicatingId={duplicatingId}
        detailBaseRoute="/dashboard/items"
        nameColumnHeader={t('items.item_name', 'Item')}
        emptyTitle={t('items.no_items_found', 'No matching items')}
        emptyDescription={t('items.no_items_desc', 'No shared items match your current filters.')}
        emptyFiltered={hasActiveFilter}
        onResetFilters={onResetFilters}
        onRetry={refetch}
        onToggleRow={toggleItemSelection}
        onTogglePage={togglePageSelection}
        onChangeStock={setStockTarget}
        onDuplicate={handleDuplicate}
        onDelete={setDeleteTarget}
        labels={{
          actions: t('common.actions', 'Actions'),
          viewEdit: t('items.view_edit_item', 'View / Edit Item'),
          changeStock: t('items.change_stock', 'Change Stock'),
          duplicating: t('items.duplicating', 'Duplicating...'),
          duplicate: t('items.duplicate_item', 'Duplicate Item'),
          deleteLabel: t('common.delete', 'Delete'),
        }}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('items.delete_item_title', 'Delete Item')}
        description={`Delete "${deleteTarget?.name ?? ''}"? It moves to the Trash (hidden from the store) and can be restored from there.`}
        onConfirm={handleDeleteItem}
        isDeleting={isDeleting}
      />

      {stockTarget && (
        <Dialog open={!!stockTarget} onOpenChange={(open) => !open && setStockTarget(null)}>
          <DialogContent className="sm:max-w-[420px] bg-card text-card-foreground">
            <DialogHeader>
              <DialogTitle>{t('items.update_stock_status', 'Update Stock Status')}</DialogTitle>
              <DialogDescription>{stockTarget.name}</DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-4">
              {stockTarget.type === 'variant' && targetVariants.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('items.variant_stock_title', 'Variant Stock')}
                  </p>
                  {targetVariants.map((v, i) => (
                    <div key={i} className="flex items-center justify-between text-sm py-1 border-b last:border-0">
                      <span className="font-medium">{v.size}</span>
                      <Select
                        value={v.stockStatus || 'instock'}
                        onValueChange={(val) => {
                          const updated = [...targetVariants];
                          updated[i] = { ...updated[i], stockStatus: val };
                          setTargetVariants(updated);
                        }}
                      >
                        <SelectTrigger className="w-[140px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="instock">{t('items.in_stock', 'In Stock')}</SelectItem>
                          <SelectItem value="outofstock">{t('items.out_of_stock', 'Out of Stock')}</SelectItem>
                          <SelectItem value="preorder">{t('items.preorder', 'Pre-order')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('items.stock_status', 'Stock Status')}
                  </label>
                  <Select value={targetStockStatus} onValueChange={setTargetStockStatus}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instock">{t('items.in_stock', 'In Stock')}</SelectItem>
                      <SelectItem value="outofstock">{t('items.out_of_stock', 'Out of Stock')}</SelectItem>
                      <SelectItem value="preorder">{t('items.preorder', 'Pre-order')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="cancel" onClick={() => setStockTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button onClick={handleSaveStock} disabled={isUpdatingStock}>
                {isUpdatingStock ? t('common.saving', 'Saving...') : t('common.save', 'Save Changes')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
