import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ProductsTable } from '@/components/dashboard/products-table';
import { ItemsTable } from '@/components/dashboard/items-table';
import { Input } from '@/components/ui/input';
import { Search, Plus, Trash2, PackageX, X } from 'lucide-react';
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
import { SiteBadge } from '@/components/common/SiteBadge';
import { ITEMS_COLLECTION_CONFIG, useProductCollections, getProductCollection } from '@/config/productCollections';

// Renders the unified reusable Product List page parameterized by storefront collection config or explicit API props
const ProductListView = ({
  collectionKey = 'ssh',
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
  const hasBrand = clientConfig?.features?.brand !== false && clientConfig?.features?.brands !== false;
  const [searchParams, setSearchParams] = useSearchParams();
  const { collections } = useProductCollections();

  const activeCollection = collectionConfig || getProductCollection(collectionKey, collections);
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
  const resolvedDescription = isItemsMode
    ? 'Manage the shared Items (IT) catalog reusable across storefronts and combo packs.'
    : `Manage products, pricing, and stock for ${activeCollection.siteName} (${activeCollection.prefix}).`;
  const addNewTarget = fixedCategory
    ? `${resolvedAddNewRoute}?category=${encodeURIComponent(fixedCategory.toLowerCase())}`
    : resolvedAddNewRoute;
  const switcherCollections = [...collections, ITEMS_COLLECTION_CONFIG];

  const titleBadge = (
    <SiteBadge siteKey={activeCollection.key} showName />
  );

  return (
    <div className="page-container flex-1 space-y-6 p-4 md:p-8 pt-6">
      <PageHeader
        back={false}
        className="flex-row items-center justify-between gap-3 pb-2.5"
        title={resolvedTitle}
        badge={titleBadge}
        description={resolvedDescription}
        actions={
          !isReadOnly && (
            <Link
              to={addNewTarget}
              className="inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 sm:px-4"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">{isItemsMode ? t('items.add_new_item', 'Add New Item') : t('products.add_new_product')}</span>
            </Link>
          )
        }
      />

      <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SiteBadge siteKey={activeCollection.key} showName />
          <span className="text-xs text-muted-foreground">
            {isItemsMode
              ? 'Shared Catalog (IT): items managed here can be linked across all storefronts.'
              : `${activeCollection.domain || activeCollection.siteName} · Collection: ${activeCollection.collection}`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {switcherCollections.map((col) => {
            const isCurrent = col.key === activeCollection.key;
            return (
              <Link
                key={col.key}
                to={col.route}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                  isCurrent
                    ? 'border-primary bg-primary text-primary-foreground shadow-2xs'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <span className="font-mono text-[10px] font-bold">{col.prefix}</span>
                <span className="hidden sm:inline">{col.siteName}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 w-full md:flex-1 md:max-w-xl">
          <div className="relative flex-1 min-w-0">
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
                aria-label={t('common.clear', 'Clear')}
                className="absolute right-2 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {selectedIds.length === 0 && (
            <Select value={stockStatusFilter} onValueChange={handleStockStatus}>
              <SelectTrigger className="w-[130px] sm:w-[160px] h-9 cursor-pointer text-xs shrink-0">
                <span className="truncate">
                  {stockStatusFilter === 'all'
                    ? `${t('products.stock_status')}: ${t('common.all')}`
                    : stockStatusFilter === 'instock'
                      ? t('products.in_stock')
                      : t('products.out_of_stock')}
                </span>
              </SelectTrigger>
              <SelectContent className="bg-popover border shadow-md" side="bottom">
                <SelectItem value="all">{`${t('products.stock_status')}: ${t('common.all')}`}</SelectItem>
                <SelectItem value="instock">{t('products.in_stock')}</SelectItem>
                <SelectItem value="outofstock">{t('products.out_of_stock')}</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto md:justify-end flex-wrap">
          {selectedIds.length === 0 && (
            <>
              {hasBrand && (
                <Select value={brandFilter} onValueChange={handleBrand}>
                  <SelectTrigger className="flex-1 md:w-[160px] md:flex-none h-9 cursor-pointer text-xs">
                    <span className="truncate">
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

              {fixedCategory ? (
                <div className="flex flex-1 md:flex-none items-center h-9 px-3 border rounded-md bg-muted/50 text-xs font-medium text-foreground shrink-0 select-none">
                  <span className="truncate">{t('products.category')}: {categoryFilter}</span>
                </div>
              ) : (
                <Select value={categoryFilter} onValueChange={handleCategory}>
                  <SelectTrigger className="flex-1 md:w-[160px] md:flex-none h-9 cursor-pointer text-xs">
                    <span className="truncate">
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
