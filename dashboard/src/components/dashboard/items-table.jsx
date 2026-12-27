import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useItems } from '@/hooks/use-items';
import { useSoldCounts } from '@/hooks/use-sold-counts';
import { getCategoryName, getBrandName } from '@/lib/category-cache';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, ImageIcon, PackageX, Trash2, Eye, Copy, Pencil } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';
import { SiteBadge } from '@/components/common/SiteBadge';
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
import { apiClient } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';

import { clientConfig } from '@/clientConfig';

// Renders the items data table with status badges, variant stock controls, quick actions, and pagination
export const ItemsTable = ({
  searchQuery,
  categoryFilter,
  brandFilter,
  stockStatusFilter = 'all',
  page = 1,
  onTotalPagesChange,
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

  // Completed-order counts replace the SKU column (cancelled, fake and returned orders never count)
  const { data: soldCounts = {} } = useSoldCounts();
  const { data: responseData, isLoading, isError, error, refetch } = useItems({
    search: searchQuery,
    category: categoryFilter !== 'All' && categoryFilter !== 'LowStock' ? categoryFilter : undefined,
    brand: brandFilter !== 'All' ? brandFilter : undefined,
    stockStatus: stockStatusFilter !== 'all' ? stockStatusFilter : undefined,
    onSale: fixedOnSale ? true : undefined,
    // Deleted (inactive) items live in the Trash
    isActive: true,
    page,
    limit: 15,
  });

  const items = responseData?.data ?? [];
  const totalPages = responseData?.meta?.totalPages ?? 1;

  useEffect(() => {
    if (onTotalPagesChange && responseData?.meta) {
      onTotalPagesChange(totalPages);
    }
  }, [totalPages, onTotalPagesChange, responseData]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/v1/items/${deleteTarget.id}`);
      toast.success(`"${deleteTarget.name}" moved to Trash.`);
      queryClient.invalidateQueries({ queryKey: ['items'] });
      onSelectedIdsChange(selectedIds.filter(id => id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsDeleting(false);
    }
  };

  const [stockTarget, setStockTarget] = useState(null);
  const [targetStockStatus, setTargetStockStatus] = useState('instock');
  const [targetVariants, setTargetVariants] = useState([]);
  const [isUpdatingStock, setIsUpdatingStock] = useState(false);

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
      setStockTarget(null);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsUpdatingStock(false);
    }
  };

  const isAllPageSelected = items.length > 0 && items.every(p => selectedIds.includes(p.id));

  // Toggles selection for a single shared item row
  const toggleItemSelection = (id, checked) => {
    if (checked) {
      onSelectedIdsChange(Array.from(new Set([...selectedIds, id])));
    } else {
      onSelectedIdsChange(selectedIds.filter((item) => item !== id));
    }
  };

  return (
    <>
      <ResponsiveDataTable
        rows={items}
        isLoading={isLoading}
        isError={isError}
        errorTitle={t('common.error')}
        errorDescription={error instanceof Error ? error.message : t('common.error')}
        onRetry={refetch}
        emptyTitle={t('items.no_items_found', 'No items found.')}
        emptyDescription={t('items.no_items_desc', 'No shared items match your current filters.')}
        renderMobileCard={(item) => {
          const isSelected = selectedIds.includes(item.id);
          const sold = soldCounts[item.id];
          const hasOffer = item.offerPrice != null && item.offerPrice > 0;
          return (
            <MobileRecordCard key={item.id} selected={isSelected}>
              <div className="flex items-start gap-2.5">
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) => toggleItemSelection(item.id, Boolean(checked))}
                  aria-label={`Select ${item.name}`}
                  className="mt-1 shrink-0"
                />
                <Link to={`/dashboard/items/${item.id}`} className="flex min-w-0 flex-1 items-start gap-2.5">
                  {item.image ? (
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border">
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border bg-muted">
                      <ImageIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <p className="text-sm font-semibold leading-snug text-foreground line-clamp-2" title={item.name}>
                        {item.name}
                      </p>
                      <SiteBadge siteKey="items" className="shrink-0 mt-0.5" />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      {item.sku && <span className="font-mono">{item.sku}</span>}
                      <span>{getCategoryName(item.category) || item.category}</span>
                      {sold?.orderCount ? <span className="tabular-nums">· {sold.orderCount} sold</span> : null}
                    </div>
                  </div>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-bold tabular-nums text-foreground">
                      ৳{(hasOffer ? item.offerPrice : item.price).toFixed(2)}
                    </span>
                    {hasOffer && (
                      <span className="text-xs tabular-nums text-muted-foreground line-through">
                        ৳{item.price.toFixed(2)}
                      </span>
                    )}
                  </div>
                  {item.status === 'In Stock' ? (
                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px]" variant="outline">
                      {t('items.in_stock', 'In Stock')}
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20 text-[10px]">
                      {t('items.out_of_stock', 'Out of Stock')}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link to={`/dashboard/items/${item.id}`} />}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {t('common.edit', 'Edit')}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={
                      <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    } />
                    <DropdownMenuContent align="end" className="min-w-[150px]">
                      <DropdownMenuLabel className="text-xs">{t('common.actions')}</DropdownMenuLabel>
                      <DropdownMenuItem render={
                        <Link to={`/dashboard/items/${item.id}`} className="cursor-pointer text-xs flex items-center gap-2">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          {t('items.view_edit_item', 'View / Edit Item')}
                        </Link>
                      } />
                      {!isReadOnly && (
                        <DropdownMenuItem
                          className="cursor-pointer text-xs flex items-center gap-2"
                          onClick={() => setStockTarget(item)}
                        >
                          <PackageX className="h-3.5 w-3.5 text-muted-foreground" />
                          {t('items.change_stock', 'Change Stock')}
                        </DropdownMenuItem>
                      )}
                      {!isReadOnly && (
                        <DropdownMenuItem
                          className="cursor-pointer text-xs flex items-center gap-2"
                          onClick={() => handleDuplicate(item)}
                          disabled={duplicatingId === item.id}
                        >
                          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                          {duplicatingId === item.id ? t('items.duplicating', 'Duplicating...') : t('items.duplicate_item', 'Duplicate Item')}
                        </DropdownMenuItem>
                      )}
                      {!isReadOnly && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="cursor-pointer text-xs flex items-center gap-2 text-destructive focus:text-destructive"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('common.delete')}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </MobileRecordCard>
          );
        }}
        renderTable={() => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px] px-4">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                    checked={isAllPageSelected}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const pageIds = items.map(p => p.id);
                        const newSelected = Array.from(new Set([...selectedIds, ...pageIds]));
                        onSelectedIdsChange(newSelected);
                      } else {
                        const pageIds = items.map(p => p.id);
                        onSelectedIdsChange(selectedIds.filter(id => !pageIds.includes(id)));
                      }
                    }}
                  />
                </TableHead>
                <TableHead className="w-[280px] min-w-[180px]">{t('items.item_name', 'Item Name')}</TableHead>
                <TableHead className="w-[90px] text-center">{t('products.sold', 'Sold')}</TableHead>
                <TableHead className="w-[140px]">{t('items.category', 'Category')}</TableHead>
                {hasBrand && <TableHead className="w-[120px]">{t('items.brand', 'Brand')}</TableHead>}
                <TableHead className="w-[100px]">{t('common.price')}</TableHead>
                <TableHead className="w-[100px]">{t('items.offer_price', 'Offer Price')}</TableHead>
                <TableHead className="w-[120px] min-w-[120px]">{t('common.status')}</TableHead>
                <TableHead className="w-[60px] text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="w-[50px] px-4">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                      checked={selectedIds.includes(item.id)}
                      onChange={(e) => toggleItemSelection(item.id, e.target.checked)}
                    />
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <Link to={`/dashboard/items/${item.id}`} className="flex items-center gap-3 min-w-0 hover:underline">
                      {item.image ? (
                        <div className="relative h-9 w-9 overflow-hidden rounded-md border flex-shrink-0">
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        </div>
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border bg-muted flex-shrink-0">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <span className="font-medium truncate" title={item.name}>{item.name}</span>
                      {item.inventoryLinked && (
                        <Badge variant="outline" className="shrink-0 border-sky-500/30 bg-sky-500/10 px-1.5 text-[10px] text-sky-600 dark:text-sky-400" title="Linked to inventory">
                          Inventory
                        </Badge>
                      )}
                    </Link>
                  </TableCell>

                  <TableCell className="text-center">
                    {(() => {
                      const sold = soldCounts[item.id];
                      return sold?.orderCount ? (
                        <span className="font-semibold tabular-nums" title={`${sold.orderCount} completed orders · ${sold.unitsSold} units`}>{sold.orderCount}</span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      );
                    })()}
                  </TableCell>

                  <TableCell className="max-w-[140px]">
                    <span className="truncate block" title={getCategoryName(item.category) || item.category}>
                      {getCategoryName(item.category) || item.category}
                    </span>
                  </TableCell>

                  {hasBrand && (
                    <TableCell className="max-w-[120px]">
                      <span className="truncate block text-muted-foreground" title={item.brand ? (getBrandName(item.brand) || item.brand) : '—'}>
                        {item.brand ? (getBrandName(item.brand) || item.brand) : '—'}
                      </span>
                    </TableCell>
                  )}

                  <TableCell className="w-[100px] font-medium tabular-nums">৳{item.price.toFixed(2)}</TableCell>

                  <TableCell className="w-[100px] font-medium tabular-nums text-muted-foreground">
                    {item.offerPrice != null && item.offerPrice > 0
                      ? `৳${item.offerPrice.toFixed(2)}`
                      : '—'}
                  </TableCell>

                  <TableCell className="w-[120px] min-w-[120px]">
                    {item.status === 'In Stock' ? (
                      <Badge className="w-[100px] inline-flex items-center justify-center text-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 whitespace-nowrap shrink-0" variant="outline">
                        {t('items.in_stock', 'In Stock')}
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="w-[100px] inline-flex items-center justify-center text-center bg-destructive/10 text-destructive border-destructive/20 whitespace-nowrap shrink-0">
                        {t('items.out_of_stock', 'Out of Stock')}
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell className="text-right w-[60px]">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      } />
                      <DropdownMenuContent align="end" className="min-w-[150px]">
                        <DropdownMenuLabel className="text-xs">{t('common.actions')}</DropdownMenuLabel>
                        <DropdownMenuItem render={
                          <Link to={`/dashboard/items/${item.id}`} className="cursor-pointer text-xs flex items-center gap-2">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {t('items.view_edit_item', 'View / Edit Item')}
                          </Link>
                        } />
                        {!isReadOnly && (
                          <DropdownMenuItem
                            className="cursor-pointer text-xs flex items-center gap-2"
                            onClick={() => setStockTarget(item)}
                          >
                            <PackageX className="h-3.5 w-3.5 text-muted-foreground" />
                            {t('items.change_stock', 'Change Stock')}
                          </DropdownMenuItem>
                        )}
                        {!isReadOnly && (
                          <DropdownMenuItem
                            className="cursor-pointer text-xs flex items-center gap-2"
                            onClick={() => handleDuplicate(item)}
                            disabled={duplicatingId === item.id}
                          >
                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                            {duplicatingId === item.id ? t('items.duplicating', 'Duplicating...') : t('items.duplicate_item', 'Duplicate Item')}
                          </DropdownMenuItem>
                        )}
                        {!isReadOnly && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="cursor-pointer text-xs flex items-center gap-2 text-destructive focus:text-destructive"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {t('common.delete')}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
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
                        <SelectTrigger className="w-[140px] h-8 text-xs">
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
