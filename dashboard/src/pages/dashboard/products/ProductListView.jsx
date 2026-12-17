import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ProductsTable } from '@/components/dashboard/products-table';
import { ItemsTable } from '@/components/dashboard/items-table';
import { Input } from '@/components/ui/input';
import { Search, Plus, Trash2, PackageX, X, Settings2 } from 'lucide-react';
import { useCategories, useBrands } from '@/lib/category-cache';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { apiClient } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { clientConfig } from '@/clientConfig';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess, isReadOnlyRole } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import styles from '@/styles/styles.json';
import { PageHeader } from '@/components/ui/page-header';
import { PRODUCT_COLLECTIONS, getProductCollection } from '@/config/productCollections';

// Renders the unified reusable Product List page parameterized by storefront collection config or explicit API props
const ProductListView = ({
  collectionKey = 'shop',
  collectionConfig = null,
  apiEndpoint: apiEndpointProp = null,
  queryKey: queryKeyProp = null,
  addNewRoute: addNewRouteProp = null,
  detailBaseRoute: detailBaseRouteProp = null,
  fixedCategory = null,
  pageTitle = null,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isReadOnly = isReadOnlyRole(user?.role);
  const canOpenSites = hasMenuAccess(user, 'settings.business');
  const hasBrand = clientConfig?.features?.brand !== false && clientConfig?.features?.brands !== false;
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCollection = collectionConfig || getProductCollection(collectionKey);
  const isItemsMode = activeCollection.collection === 'items' && !apiEndpointProp;
  const apiEndpoint = apiEndpointProp || activeCollection.apiEndpoint || '/api/v1/products';
  const queryKeyName = queryKeyProp || activeCollection.queryKey || 'products';
  const resolvedAddNewRoute = addNewRouteProp || activeCollection.addNewRoute || '/dashboard/products/new';
  const resolvedDetailBaseRoute = detailBaseRouteProp || activeCollection.detailBaseRoute || '/dashboard/products';

  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const categoryFilter = fixedCategory || searchParams.get('category') || 'All';
  const brandFilter = searchParams.get('brand') || 'All';
  const stockStatusFilter = searchParams.get('stock') || 'instock';
  const urlSearch = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkStockUpdating, setIsBulkStockUpdating] = useState(false);
  const [bulkStockConfirmStatus, setBulkStockConfirmStatus] = useState(null);

  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  const accessibleCollections = PRODUCT_COLLECTIONS.filter((col) => hasMenuAccess(user, col.menuKey));

  const updateParams = (updates) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === undefined ||
          val === null ||
          val === '' ||
          val === 'All' ||
          (val === 'all' && key !== 'stock') ||
          (key === 'page' && Number(val) === 1)
        ) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      });
      return next;
    });
  };

  useEffect(() => {
    setSelectedIds([]);
  }, [activeCollection.key]);

  useEffect(() => {
    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== (searchParams.get('q') || '')) {
        updateParams({ q: trimmed, page: 1 });
        setSelectedIds([]);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    if (fixedCategory && categories.length > 0) {
      const match = categories.find(
        (c) =>
          c.name?.toLowerCase() === fixedCategory.toLowerCase() ||
          c.slug?.toLowerCase() === fixedCategory.toLowerCase() ||
          c.name?.toLowerCase().includes(fixedCategory.toLowerCase()) ||
          c.slug?.toLowerCase().includes(fixedCategory.toLowerCase())
      );
      if (match?.name && categoryFilter !== match.name) {
        updateParams({ category: match.name, page: 1 });
      }
    }
  }, [fixedCategory, categories]);

  const handleCategory = (v) => {
    updateParams({ category: v ?? 'All', page: 1 });
    setSelectedIds([]);
  };

  const handleBrand = (v) => {
    updateParams({ brand: v ?? 'All', page: 1 });
    setSelectedIds([]);
  };

  const handleStockStatus = (v) => {
    updateParams({ stock: !v || v === 'instock' ? '' : v, page: 1 });
    setSelectedIds([]);
  };

  const handlePageChange = (newPage) => {
    updateParams({ page: newPage });
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      await Promise.all(selectedIds.map((id) => apiClient.delete(`${apiEndpoint}/${id}`)));
      toast.success(t('products.selected_deleted_success', 'Selected products deleted successfully.'));
      queryClient.invalidateQueries({ queryKey: [queryKeyName] });
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch {
      toast.error(t('products.selected_delete_failed', 'Failed to delete some products.'));
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleBulkStockStatus = async (status) => {
    setIsBulkStockUpdating(true);
    try {
      await Promise.all(selectedIds.map((id) => apiClient.put(`${apiEndpoint}/${id}`, { stockStatus: status })));
      toast.success(status === 'instock' ? t('products.in_stock') : t('products.out_of_stock'));
      queryClient.invalidateQueries({ queryKey: [queryKeyName] });
      setSelectedIds([]);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsBulkStockUpdating(false);
    }
  };

  const resolvedTitle = pageTitle || `${t('nav.product_list', 'Product List')}:`;
  const addNewTarget = fixedCategory
    ? `${resolvedAddNewRoute}?category=${encodeURIComponent(fixedCategory.toLowerCase())}`
    : resolvedAddNewRoute;

  const titleBadge = (
    <div className="inline-flex items-center gap-2 flex-wrap">
      <span
        className={cn(
          'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-bold tracking-wider uppercase',
          activeCollection.badgeClass
        )}
      >
        {activeCollection.prefix}
      </span>
      <span className="text-xs font-medium text-muted-foreground">
        {activeCollection.siteName}
      </span>
    </div>
  );

  return (
    <div className="page-container flex-1 space-y-6 p-4 md:p-8 pt-6">
      <PageHeader
        title={resolvedTitle}
        badge={titleBadge}
        description={
          <span className="font-mono text-xs text-muted-foreground">
            {activeCollection.domain} · collection: {activeCollection.collection}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {accessibleCollections.length > 1 && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
                {accessibleCollections.map((col) => {
                  const isCurrent = col.key === activeCollection.key;
                  return (
                    <Link
                      key={col.key}
                      to={col.route}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                        isCurrent
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                      title={`${col.siteName} (${col.domain})`}
                    >
                      <span
                        className={cn(
                          'rounded border px-1.5 py-0 font-mono text-[10px] font-bold',
                          col.badgeClass
                        )}
                      >
                        {col.prefix}
                      </span>
                      <span className="hidden sm:inline">{col.siteName}</span>
                    </Link>
                  );
                })}
              </div>
            )}

            {canOpenSites && activeCollection.settingsRoute && (
              <Link
                to={activeCollection.settingsRoute}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/60 hover:text-primary"
                title={`Configure ${activeCollection.siteName} in Sites`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Site Settings</span>
              </Link>
            )}

            {!isReadOnly && (
              <Link
                to={addNewTarget}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                {t('products.add_new_product')}
              </Link>
            )}
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t('products.search_products')}
            className="pl-8 pr-8 h-9 text-xs"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto ml-auto justify-end flex-wrap">
          {selectedIds.length === 0 && (
            <>
              <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-md border text-xs font-medium shrink-0">
                <span className="text-[11px] text-muted-foreground px-1.5 font-semibold">
                  {t('products.stock_status')}:
                </span>
                {[
                  { value: 'all', label: t('common.all'), width: 'w-[52px]' },
                  { value: 'instock', label: t('products.in_stock'), width: 'w-[84px]' },
                  { value: 'outofstock', label: t('products.out_of_stock'), width: 'w-[106px]' },
                ].map((item) => (
                  <label
                    key={item.value}
                    className={`flex items-center justify-center gap-1.5 px-2 py-1 rounded cursor-pointer transition-all select-none whitespace-nowrap ${item.width} ${
                      stockStatusFilter === item.value
                        ? 'bg-background text-foreground shadow-sm font-semibold'
                        : 'text-muted-foreground hover:text-foreground font-normal'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`dashboardStockStatus-${activeCollection.key}`}
                      value={item.value}
                      checked={stockStatusFilter === item.value}
                      onChange={() => handleStockStatus(item.value)}
                      className="h-3 w-3 accent-primary cursor-pointer shrink-0"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              {fixedCategory ? (
                <div className="flex items-center h-9 px-3 border rounded-md bg-muted/50 text-xs font-medium text-foreground shrink-0 select-none">
                  <span>{t('products.category')}: {categoryFilter}</span>
                </div>
              ) : (
                <Select value={categoryFilter} onValueChange={handleCategory}>
                  <SelectTrigger className="w-[160px] h-9 cursor-pointer text-xs">
                    <span>
                      {categoryFilter === 'All'
                        ? `${t('products.category')}: ${t('common.all')}`
                        : `${t('products.category')}: ${categoryFilter}`}
                    </span>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border shadow-md" side="bottom">
                    <SelectItem value="All">{`${t('products.category')}: ${t('common.all')}`}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.did || cat._id || cat.name} value={cat.name}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {hasBrand && (
                <Select value={brandFilter} onValueChange={handleBrand}>
                  <SelectTrigger className="w-[160px] h-9 cursor-pointer text-xs">
                    <span>
                      {brandFilter === 'All'
                        ? `${t('products.brand')}: ${t('common.all')}`
                        : `${t('products.brand')}: ${brandFilter}`}
                    </span>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border shadow-md" side="bottom">
                    <SelectItem value="All">{`${t('products.brand')}: ${t('common.all')}`}</SelectItem>
                    {brands.map((brand) => (
                      <SelectItem key={brand.did || brand._id || brand.name} value={isItemsMode ? (brand.did || brand.name) : brand.name}>
                        {brand.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </>
          )}

          {selectedIds.length > 0 && !isReadOnly && (
            <div className="flex gap-2 items-center">
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {t('products.selected_count', { count: selectedIds.length })}
              </span>
              <Select
                value=""
                onValueChange={(val) => {
                  if (val === 'instock' || val === 'outofstock') {
                    setBulkStockConfirmStatus(val);
                  }
                }}
                disabled={isBulkStockUpdating}
              >
                <SelectTrigger className="w-[145px] h-9 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 font-medium cursor-pointer text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <PackageX className="h-4 w-4 shrink-0" />
                    <span>{t('products.change_stock')}</span>
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-popover border shadow-md" side="bottom">
                  <SelectItem value="instock" className="cursor-pointer text-xs">
                    {t('products.mark_in_stock')}
                  </SelectItem>
                  <SelectItem value="outofstock" className="cursor-pointer text-xs">
                    {t('products.mark_out_of_stock')}
                  </SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="destructive"
                size="icon"
                onClick={() => setBulkDeleteOpen(true)}
                className="h-9 w-9 flex items-center justify-center shrink-0 cursor-pointer"
                title={`${t('common.delete')} (${selectedIds.length})`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className={styles.table.wrapper}>
        <div className="overflow-x-auto">
          {isItemsMode ? (
            <ItemsTable
              searchQuery={debouncedSearch}
              categoryFilter={categoryFilter}
              brandFilter={brandFilter}
              stockStatusFilter={stockStatusFilter}
              page={currentPage}
              onTotalPagesChange={setTotalPages}
              selectedIds={selectedIds}
              onSelectedIdsChange={setSelectedIds}
              isReadOnly={isReadOnly}
            />
          ) : (
            <ProductsTable
              apiEndpoint={apiEndpoint}
              queryKey={queryKeyName}
              detailBaseRoute={resolvedDetailBaseRoute}
              addNewRoute={resolvedAddNewRoute}
              searchQuery={debouncedSearch}
              categoryFilter={categoryFilter}
              brandFilter={brandFilter}
              stockStatusFilter={stockStatusFilter}
              page={currentPage}
              onTotalPagesChange={setTotalPages}
              selectedIds={selectedIds}
              onSelectedIdsChange={setSelectedIds}
              isReadOnly={isReadOnly}
            />
          )}

          {totalPages > 1 && (
            <div className="py-3">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage > 1) {
                          handlePageChange(currentPage - 1);
                        }
                      }}
                      aria-disabled={currentPage === 1}
                      className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>

                  {Array.from({ length: totalPages }).map((_, i) => {
                    const page = i + 1;
                    const showPage =
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1;

                    if (!showPage) {
                      if (page === 2 || page === totalPages - 1) {
                        return (
                          <PaginationItem key={`ellipsis-${page}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        );
                      }
                      return null;
                    }

                    return (
                      <PaginationItem key={page}>
                        <PaginationLink
                          href="#"
                          isActive={currentPage === page}
                          onClick={(e) => {
                            e.preventDefault();
                            handlePageChange(page);
                          }}
                          className="cursor-pointer"
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage < totalPages) {
                          handlePageChange(currentPage + 1);
                        }
                      }}
                      aria-disabled={currentPage === totalPages}
                      className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!bulkStockConfirmStatus} onOpenChange={(open) => !open && setBulkStockConfirmStatus(null)}>
        <DialogContent className="sm:max-w-[420px] bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle>{t('products.confirm_stock_change')}</DialogTitle>
            <DialogDescription>
              {t('products.confirm_stock_change_desc', {
                count: selectedIds.length,
                status: bulkStockConfirmStatus === 'instock' ? t('products.in_stock') : t('products.out_of_stock'),
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="cancel"
              onClick={() => setBulkStockConfirmStatus(null)}
              disabled={isBulkStockUpdating}
            >
              {t('common.cancel')}
            </Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium cursor-pointer"
              onClick={async () => {
                if (bulkStockConfirmStatus) {
                  await handleBulkStockStatus(bulkStockConfirmStatus);
                  setBulkStockConfirmStatus(null);
                }
              }}
              disabled={isBulkStockUpdating}
            >
              {isBulkStockUpdating ? t('common.updating') : t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
        isDeleting={isBulkDeleting}
        title={t('products.delete_selected_products')}
        description={t('products.delete_selected_desc', { count: selectedIds.length })}
      />
    </div>
  );
};

export default ProductListView;
