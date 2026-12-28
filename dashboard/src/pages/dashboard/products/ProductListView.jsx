import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  SlidersHorizontal,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { ProductsTable } from '@/components/dashboard/products-table';
import { ItemsTable } from '@/components/dashboard/items-table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';
import { useCategories, useBrands } from '@/lib/category-cache';
import { apiClient } from '@/lib/api-client';
import { clientConfig } from '@/clientConfig';
import { useAuth } from '@/lib/auth-context';
import { isReadOnlyRole } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import {
  ITEMS_COLLECTION_CONFIG,
  useProductCollections,
  getProductCollection,
} from '@/config/productCollections';

const PAGE_SIZE_OPTIONS = [8, 10, 15, 25, 50];

// Extracts total count metadata cleanly from list responses
const extractTotalCount = (resData) => {
  const meta = resData?.pagination || resData?.meta;
  if (meta && typeof meta === 'object') {
    return Number(meta.total_products ?? meta.total ?? 0);
  }
  return Array.isArray(resData?.data) ? resData.data.length : 0;
};

// Computes compact page number sequence with ellipsis gaps
const getPageNumbers = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  if (current > 3) pages.push('ellipsis-start');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('ellipsis-end');
  pages.push(total);
  return pages;
};

// Renders the unified Products and Items list page matching the reference design with theme tokens
const ProductListView = ({
  collectionKey = '',
  collectionConfig = null,
  apiEndpoint: apiEndpointProp = null,
  queryKey: queryKeyProp = null,
  addNewRoute: addNewRouteProp = null,
  detailBaseRoute: detailBaseRouteProp = null,
  fixedCategory = null,
  pageTitle = null,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
  const limitParam = parseInt(searchParams.get('limit') || '15', 10);
  const pageSize = PAGE_SIZE_OPTIONS.includes(limitParam) ? limitParam : 15;
  const categoryFilter = fixedCategory || searchParams.get('category') || 'All';
  const brandFilter = searchParams.get('brand') || 'All';
  const stockStatusFilter = searchParams.get('stock') || 'all';
  const sortBy = searchParams.get('sort') || 'default';
  const urlSearch = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [listMeta, setListMeta] = useState({ total: 0, totalPages: 1, shown: 0 });
  const [selectedIds, setSelectedIds] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkStockUpdating, setIsBulkStockUpdating] = useState(false);
  const [bulkStockConfirmStatus, setBulkStockConfirmStatus] = useState(null);

  const searchInputRef = useRef(null);
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: brands = [] } = useBrands();

  // Updates URL search parameters cleanly without leaving empty defaults
  const updateParams = (updates) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, val]) => {
        if (
          val === undefined ||
          val === null ||
          val === '' ||
          val === 'All' ||
          (val === 'all' && key === 'stock') ||
          (val === 'default' && key === 'sort') ||
          (key === 'page' && Number(val) === 1) ||
          (key === 'limit' && Number(val) === 15)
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

  useEffect(() => {
    const handleSlashShortcut = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const editable = document.activeElement?.isContentEditable || tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === '/' && !editable && !bulkDeleteOpen && !bulkStockConfirmStatus) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleSlashShortcut);
    return () => window.removeEventListener('keydown', handleSlashShortcut);
  }, [bulkDeleteOpen, bulkStockConfirmStatus]);

  const tabCountQueries = useQueries({
    queries: ['all', 'instock', 'outofstock'].map((tabStatus) => ({
      queryKey: ['product-tab-count', queryKeyName, apiEndpoint, debouncedSearch, categoryFilter, brandFilter, tabStatus],
      queryFn: async () => {
        const params = { skip: 0, limit: 1, isActive: true };
        if (debouncedSearch) params.q = debouncedSearch;
        if (categoryFilter && categoryFilter !== 'All' && categoryFilter !== 'LowStock') params.category = categoryFilter;
        if (brandFilter && brandFilter !== 'All') params.brand = brandFilter;
        if (tabStatus !== 'all') params.stockStatus = tabStatus;
        const res = await apiClient.get(apiEndpoint, { params });
        return extractTotalCount(res.data);
      },
      staleTime: 15000,
    })),
  });

  const [allCount, inStockCount, outStockCount] = tabCountQueries.map((q) => q.data);

  // Handles category filter selection
  const handleCategory = (v) => {
    updateParams({ category: v ?? 'All', page: 1 });
    setSelectedIds([]);
  };

  // Handles brand filter selection
  const handleBrand = (v) => {
    updateParams({ brand: v ?? 'All', page: 1 });
    setSelectedIds([]);
  };

  // Handles stock status tab switching
  const handleStockStatus = (v) => {
    updateParams({ stock: !v || v === 'all' ? '' : v, page: 1 });
    setSelectedIds([]);
  };

  // Handles product sort selection
  const handleSortChange = (v) => {
    updateParams({ sort: v ?? 'default', page: 1 });
    setSelectedIds([]);
  };

  // Handles pagination page navigation
  const handlePageChange = (newPage) => {
    updateParams({ page: newPage });
    setSelectedIds([]);
  };

  // Handles changing page size limit
  const handlePageSizeChange = (val) => {
    updateParams({ limit: Number(val) || 15, page: 1 });
    setSelectedIds([]);
  };

  // Resets all filters and search query to defaults
  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedIds([]);
    setFiltersOpen(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('q');
      next.delete('brand');
      next.delete('stock');
      next.delete('sort');
      next.delete('page');
      if (!fixedCategory) next.delete('category');
      return next;
    });
  };

  // Deletes all currently selected products/items in bulk
  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      await Promise.all(selectedIds.map((id) => apiClient.delete(`${apiEndpoint}/${id}`)));
      toast.success(t('products.selected_deleted_success', 'Selected products deleted successfully.'));
      queryClient.invalidateQueries({ queryKey: [queryKeyName] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', queryKeyName] });
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch {
      toast.error(t('products.selected_delete_failed', 'Failed to delete some products.'));
    } finally {
      setIsBulkDeleting(false);
    }
  };

  // Updates stock status across all selected products/items in bulk
  const handleBulkStockStatus = async (status) => {
    setIsBulkStockUpdating(true);
    try {
      await Promise.all(selectedIds.map((id) => apiClient.put(`${apiEndpoint}/${id}`, { stockStatus: status })));
      toast.success(status === 'instock' ? t('products.in_stock') : t('products.out_of_stock'));
      queryClient.invalidateQueries({ queryKey: [queryKeyName] });
      queryClient.invalidateQueries({ queryKey: ['product-tab-count', queryKeyName] });
      setSelectedIds([]);
    } catch {
      toast.error(t('common.error'));
    } finally {
      setIsBulkStockUpdating(false);
    }
  };

  const resolvedTitle = pageTitle || (isItemsMode ? t('nav.items', 'Items') : t('nav.products', 'Products'));
  const addNewTarget = fixedCategory
    ? `${resolvedAddNewRoute}?category=${encodeURIComponent(fixedCategory.toLowerCase())}`
    : resolvedAddNewRoute;
  const switcherCollections = [...collections, ITEMS_COLLECTION_CONFIG];
  const hasSecondaryFilters = Boolean(
    (brandFilter && brandFilter !== 'All') ||
    (!fixedCategory && categoryFilter && categoryFilter !== 'All') ||
    (sortBy && sortBy !== 'default')
  );

  const sortLabels = {
    default: t('products.sort_default', 'Default order'),
    'best-selling': t('products.sort_best_selling', 'Best selling'),
    'price-asc': t('products.sort_price_asc', 'Price ↑'),
    'price-desc': t('products.sort_price_desc', 'Price ↓'),
    'name-asc': t('products.sort_name_asc', 'Name A–Z'),
  };

  const tabs = [
    { key: 'all', label: isItemsMode ? t('items.all_items', 'All items') : t('products.all_products', 'All products'), count: allCount },
    { key: 'instock', label: t('products.in_stock', 'In stock'), count: inStockCount },
    { key: 'outofstock', label: t('products.out_of_stock', 'Out of stock'), count: outStockCount },
  ];

  const startIndex = listMeta.total > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endIndex = listMeta.total > 0 ? Math.min(listMeta.total, startIndex + Math.max(listMeta.shown, 1) - 1) : 0;
  const pageNumbers = getPageNumbers(currentPage, listMeta.totalPages);

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-5 p-0 md:p-4">
      <div className="grid grid-cols-[1fr_auto] md:flex md:items-center gap-3">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-foreground">
          {resolvedTitle}
        </h1>

        <div className="relative col-span-full md:col-span-1 w-full md:w-[235px]">
          <Store className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary z-[1]" />
          <Select
            value={activeCollection.key}
            onValueChange={(nextKey) => {
              const target = switcherCollections.find((col) => col.key === nextKey);
              if (target?.route && target.key !== activeCollection.key) {
                navigate(target.route);
              }
            }}
          >
            <SelectTrigger aria-label="Active collection" className="w-full pl-9 bg-card border-border">
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate font-medium text-foreground">{activeCollection.siteName}</span>
                {activeCollection.prefix && (
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                    {activeCollection.prefix}
                  </span>
                )}
              </div>
            </SelectTrigger>
            <SelectContent className="bg-popover border shadow-md">
              {switcherCollections.map((col) => (
                <SelectItem key={col.key} value={col.key}>
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span>{col.siteName}</span>
                    {col.prefix && (
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                        {col.prefix}
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!isReadOnly && (
          <Button
            nativeButton={false}
            render={<Link to={addNewTarget} />}
            className="md:ml-auto gap-1.5 font-semibold shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{isItemsMode ? t('items.add_item', 'Add item') : t('products.add_product', 'Add product')}</span>
          </Button>
        )}
      </div>

      <section className="md:rounded-2xl md:border md:border-border md:bg-card md:shadow-xs md:overflow-clip">
        <div className="max-md:rounded-2xl max-md:border max-md:border-border max-md:bg-card max-md:overflow-hidden">
          <nav className="flex items-center justify-between md:justify-start md:gap-7 border-b border-border px-3 md:px-5">
            {tabs.map((tab) => {
              const active = stockStatusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleStockStatus(tab.key)}
                  className={cn(
                    'flex items-center gap-1.5 md:gap-2 h-11 md:h-[52px] border-b-2 px-0.5 text-xs md:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                    active
                      ? 'border-primary text-primary font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none',
                        active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2 md:gap-2.5 p-3 md:px-4.5 md:py-4">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                type="text"
                placeholder={isItemsMode ? t('items.search_items', 'Search name or SKU') : t('products.search_products', 'Search name or SKU')}
                className="pl-9 pr-10 text-xs sm:text-sm"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search products"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label={t('common.clear', 'Clear')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none hidden md:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  /
                </kbd>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={cn(
                'md:hidden gap-1.5 text-xs shrink-0',
                (filtersOpen || hasSecondaryFilters) && 'border-primary/50 bg-primary/15 text-primary'
              )}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>{t('common.filters', 'Filters')}</span>
            </Button>

            <div
              className={cn(
                'w-full md:w-auto items-center gap-2',
                filtersOpen ? 'grid grid-cols-3 md:flex' : 'hidden md:flex'
              )}
            >
              {hasBrand && (
                <Select value={brandFilter} onValueChange={handleBrand}>
                  <SelectTrigger className="w-full md:w-[155px] text-xs cursor-pointer">
                    <span className="truncate">
                      {brandFilter === 'All' ? t('products.all_brands', 'All brands') : brandFilter}
                    </span>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border shadow-md" side="bottom">
                    <SelectItem value="All">{t('products.all_brands', 'All brands')}</SelectItem>
                    {brands.map((brand) => (
                      <SelectItem
                        key={brand.did || brand._id || brand.name}
                        value={isItemsMode ? (brand.did || brand.name) : brand.name}
                      >
                        {brand.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {fixedCategory ? (
                <div className="flex h-9 items-center rounded-md border border-border bg-raised px-3 text-xs font-medium text-foreground truncate">
                  <span className="truncate">{categoryFilter}</span>
                </div>
              ) : (
                <Select value={categoryFilter} onValueChange={handleCategory}>
                  <SelectTrigger className="w-full md:w-[165px] text-xs cursor-pointer">
                    <span className="truncate">
                      {categoryFilter === 'All' ? t('products.all_categories', 'All categories') : categoryFilter}
                    </span>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border shadow-md" side="bottom">
                    <SelectItem value="All">{t('products.all_categories', 'All categories')}</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.did || cat._id || cat.name} value={cat.name}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Select value={sortBy} onValueChange={handleSortChange}>
                <SelectTrigger className="w-full md:w-[145px] text-xs cursor-pointer">
                  <span className="truncate">{sortLabels[sortBy] || sortLabels.default}</span>
                </SelectTrigger>
                <SelectContent className="bg-popover border shadow-md" side="bottom">
                  {Object.entries(sortLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {selectedIds.length > 0 && !isReadOnly && (
          <div className="flex flex-wrap items-center gap-2 bg-primary/12 border-t border-border max-md:border max-md:rounded-2xl max-md:mt-2.5 px-3 md:px-5 py-2.5 text-xs">
            <strong className="font-semibold text-foreground">
              {t('products.selected_count', { count: selectedIds.length, defaultValue: `${selectedIds.length} selected` })}
            </strong>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto h-8 text-xs cursor-pointer"
              disabled={isBulkStockUpdating}
              onClick={() => setBulkStockConfirmStatus('instock')}
            >
              {t('products.in_stock', 'In stock')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs cursor-pointer"
              disabled={isBulkStockUpdating}
              onClick={() => setBulkStockConfirmStatus('outofstock')}
            >
              {t('products.out_of_stock', 'Out of stock')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              onClick={() => setBulkDeleteOpen(true)}
              title={`${t('common.delete')} (${selectedIds.length})`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="cancel"
              size="icon"
              className="h-8 w-8 cursor-pointer"
              aria-label="Clear selection"
              onClick={() => setSelectedIds([])}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div className="min-w-0">
          {isItemsMode ? (
            <ItemsTable
              searchQuery={debouncedSearch}
              categoryFilter={categoryFilter}
              brandFilter={brandFilter}
              stockStatusFilter={stockStatusFilter}
              sortBy={sortBy}
              page={currentPage}
              pageSize={pageSize}
              onMetaChange={setListMeta}
              onResetFilters={handleResetFilters}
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
              sortBy={sortBy}
              page={currentPage}
              pageSize={pageSize}
              onMetaChange={setListMeta}
              onResetFilters={handleResetFilters}
              selectedIds={selectedIds}
              onSelectedIdsChange={setSelectedIds}
              isReadOnly={isReadOnly}
            />
          )}
        </div>

        <footer className="flex flex-wrap items-center gap-3 border-t border-border px-3 md:px-5 py-3 text-xs text-muted-foreground max-md:mt-2.5 max-md:rounded-2xl max-md:border max-md:bg-card">
          <span className="tabular-nums">
            {startIndex}–{endIndex} of {listMeta.total} {isItemsMode ? 'items' : 'products'}
          </span>

          <div className="ml-auto flex items-center gap-2">
            <span>Rows per page</span>
            <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger aria-label="Rows per page" className="w-[68px] text-xs cursor-pointer">
                <span>{pageSize}</span>
              </SelectTrigger>
              <SelectContent className="bg-popover border shadow-md" align="end">
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-center sm:justify-end gap-1.5 md:ml-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="Previous"
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            {pageNumbers.map((item) =>
              typeof item === 'string' ? (
                <span key={item} className="px-1 text-muted-foreground select-none">
                  …
                </span>
              ) : (
                <Button
                  key={item}
                  type="button"
                  variant="outline"
                  size="icon"
                  className={cn(
                    'h-8 w-8 tabular-nums text-xs',
                    currentPage === item && 'border-primary bg-primary/15 text-primary font-semibold hover:bg-primary/20'
                  )}
                  onClick={() => handlePageChange(item)}
                >
                  {item}
                </Button>
              )
            )}

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="Next"
              disabled={currentPage >= listMeta.totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </footer>
      </section>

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
