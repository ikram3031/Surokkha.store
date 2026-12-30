import { Link } from 'react-router-dom';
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
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';
import { getCategoryName, getBrandName } from '@/lib/category-cache';
import { cn } from '@/lib/utils';
import { Copy, Eye, ImageIcon, MoreHorizontal, PackageX, Pencil, Trash2 } from 'lucide-react';

// Formats currency amounts cleanly with two decimals
const formatPrice = (value) => `৳${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Renders the shared Action dropdown menu for a catalog row
const CatalogRowMenu = ({
  row,
  detailUrl,
  isReadOnly,
  duplicatingId,
  labels,
  onChangeStock,
  onDuplicate,
  onDelete,
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      }
    />
    <DropdownMenuContent align="end" className="min-w-[165px]">
      <DropdownMenuLabel className="text-xs">{labels.actions}</DropdownMenuLabel>
      <DropdownMenuItem
        render={
          <Link to={detailUrl} className="cursor-pointer text-xs flex items-center gap-2">
            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
            {labels.viewEdit}
          </Link>
        }
      />
      {!isReadOnly && (
        <DropdownMenuItem
          className="cursor-pointer text-xs flex items-center gap-2"
          onClick={() => onChangeStock(row)}
        >
          <PackageX className="h-3.5 w-3.5 text-muted-foreground" />
          {labels.changeStock}
        </DropdownMenuItem>
      )}
      {!isReadOnly && (
        <DropdownMenuItem
          className="cursor-pointer text-xs flex items-center gap-2"
          onClick={() => onDuplicate(row)}
          disabled={duplicatingId === row.id}
        >
          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
          {duplicatingId === row.id ? labels.duplicating : labels.duplicate}
        </DropdownMenuItem>
      )}
      {!isReadOnly && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive cursor-pointer text-xs flex items-center gap-2"
            onClick={() => onDelete(row)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {labels.deleteLabel}
          </DropdownMenuItem>
        </>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
);

// Renders the shared availability pill using theme success/destructive tokens
const StockStatusPill = ({ inStock, inStockLabel, outOfStockLabel }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap',
      inStock ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
    )}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />
    {inStock ? inStockLabel : outOfStockLabel}
  </span>
);

// Renders the unified products and items table/mobile cards matching the template design
export const ProductCatalogGrid = ({
  rows = [],
  soldCounts = {},
  selectedIds = [],
  hasBrand = true,
  isReadOnly = false,
  isLoading = false,
  isError = false,
  errorMessage = '',
  duplicatingId = null,
  detailBaseRoute = '/dashboard/products',
  nameColumnHeader = 'Product',
  emptyTitle = 'No matching products',
  emptyDescription = 'Try adjusting your search or filter selections.',
  emptyFiltered = false,
  onResetFilters,
  onRetry,
  onToggleRow,
  onTogglePage,
  onChangeStock,
  onDuplicate,
  onDelete,
  labels,
}) => {
  const { t } = useTranslation();
  const isAllPageSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));
  const isSomeSelected = rows.some((r) => selectedIds.includes(r.id)) && !isAllPageSelected;
  const inStockText = t('products.in_stock', 'In stock');
  const outOfStockText = t('products.out_of_stock', 'Out of stock');

  return (
    <ResponsiveDataTable
      rows={rows}
      isLoading={isLoading}
      isError={isError}
      errorTitle={t('common.error', 'Error')}
      errorDescription={errorMessage || t('common.error', 'Error')}
      onRetry={onRetry}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyFiltered={emptyFiltered}
      onResetFilters={onResetFilters}
      allowTableToggle={false}
      mobileListClassName="space-y-2.5 pt-2.5 px-0 pb-0"
      renderMobileCard={(row) => {
        const isSelected = selectedIds.includes(row.id);
        const sold = soldCounts[row.id]?.orderCount || 0;
        const hasOffer = row.offerPrice != null && row.offerPrice > 0 && row.offerPrice < row.price;
        const sellingPrice = hasOffer ? row.offerPrice : row.price;
        const categoryLabel = getCategoryName(row.category) || row.category || 'Uncategorized';
        const brandLabel = row.brand ? (getBrandName(row.brand) || row.brand) : '';
        const detailUrl = `${detailBaseRoute}/${row.id}`;
        const inStock = row.status === 'In Stock';

        return (
          <div
            key={row.id}
            className={cn(
              'relative rounded-2xl border p-3.5 transition-colors',
              isSelected ? 'border-primary/50 bg-primary/10' : 'border-border bg-card'
            )}
          >
            <div className="flex items-start gap-2.5 pr-8">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) => onToggleRow(row.id, Boolean(checked))}
                aria-label={`Select ${row.name}`}
                className="mt-1 shrink-0"
              />
              <Link to={detailUrl} className="flex min-w-0 flex-1 items-start gap-3">
                {row.image ? (
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-raised">
                    <img src={row.image} alt={row.name} className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-raised">
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-foreground line-clamp-2" title={row.name}>
                    {row.name}
                  </p>
                  {row.sku && (
                    <span className="mt-0.5 block font-mono text-[11px] tracking-wide text-muted-foreground truncate">
                      {row.sku}
                    </span>
                  )}
                </div>
              </Link>
            </div>

            <div className="absolute right-2 top-2">
              <CatalogRowMenu
                row={row}
                detailUrl={detailUrl}
                isReadOnly={isReadOnly}
                duplicatingId={duplicatingId}
                labels={labels}
                onChangeStock={onChangeStock}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
              />
            </div>

            <div className="mt-2 text-xs text-muted-foreground truncate">
              <span>{categoryLabel}</span>
              {hasBrand && brandLabel && <span> / {brandLabel}</span>}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <StockStatusPill inStock={inStock} inStockLabel={inStockText} outOfStockLabel={outOfStockText} />
                <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">{sold} sold</span>
              </div>
              <div className="text-right tabular-nums shrink-0">
                <span className="block text-[15px] font-semibold text-foreground leading-tight">
                  {formatPrice(sellingPrice)}
                </span>
                {hasOffer && (
                  <del className="block text-xs text-muted-foreground">
                    {formatPrice(row.price)}
                  </del>
                )}
              </div>
            </div>
          </div>
        );
      }}
      renderTable={() => (
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60 hover:bg-muted/60 border-t border-border">
              <TableHead className="w-11 px-4">
                <Checkbox
                  checked={isAllPageSelected}
                  indeterminate={isSomeSelected}
                  onCheckedChange={(checked) => onTogglePage(Boolean(checked))}
                  aria-label="Select page"
                />
              </TableHead>
              <TableHead className="min-w-[240px] text-xs font-semibold text-muted-foreground">
                {nameColumnHeader}
              </TableHead>
              <TableHead className="w-[185px] text-xs font-semibold text-muted-foreground">
                {t('products.category', 'Category')}{hasBrand ? ` / ${t('products.brand', 'Brand')}` : ''}
              </TableHead>
              <TableHead className="w-[75px] text-center text-xs font-semibold text-muted-foreground">
                {t('products.sold', 'Sold')}
              </TableHead>
              <TableHead className="w-[130px] text-right text-xs font-semibold text-muted-foreground">
                {t('common.price', 'Price')}
              </TableHead>
              <TableHead className="w-[130px] text-right text-xs font-semibold text-muted-foreground">
                {t('products.selling_price', 'Selling price')}
              </TableHead>
              <TableHead className="w-[135px] text-xs font-semibold text-muted-foreground">
                {t('products.availability', 'Availability')}
              </TableHead>
              <TableHead className="w-[96px] text-center text-xs font-semibold text-muted-foreground">
                {t('common.actions', 'Actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const isSelected = selectedIds.includes(row.id);
              const sold = soldCounts[row.id];
              const hasOffer = row.offerPrice != null && row.offerPrice > 0 && row.offerPrice < row.price;
              const sellingPrice = hasOffer ? row.offerPrice : row.price;
              const categoryLabel = getCategoryName(row.category) || row.category || 'Uncategorized';
              const brandLabel = row.brand ? (getBrandName(row.brand) || row.brand) : '';
              const detailUrl = `${detailBaseRoute}/${row.id}`;
              const inStock = row.status === 'In Stock';

              return (
                <TableRow
                  key={row.id}
                  className={cn(
                    'border-t border-border transition-colors',
                    isSelected ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-muted/40'
                  )}
                >
                  <TableCell className="w-11 px-4">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => onToggleRow(row.id, Boolean(checked))}
                      aria-label={`Select ${row.name}`}
                    />
                  </TableCell>
                  <TableCell className="max-w-[340px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <Link to={detailUrl} className="shrink-0">
                        {row.image ? (
                          <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-border bg-raised">
                            <img src={row.image} alt={row.name} className="h-full w-full object-cover" />
                          </div>
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-raised">
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Link
                            to={detailUrl}
                            className="text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-2 leading-snug"
                            title={row.name}
                          >
                            {row.name}
                          </Link>
                          {row.inventoryLinked && (
                            <Badge
                              variant="outline"
                              className="shrink-0 border-info/30 bg-info/10 px-1.5 text-[10px] text-info"
                              title="Linked to inventory"
                            >
                              Inventory
                            </Badge>
                          )}
                        </div>
                        {row.sku && (
                          <span className="mt-1 block font-mono text-[11px] tracking-wide text-muted-foreground truncate">
                            {row.sku}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[185px]">
                    <div className="min-w-0">
                      <span className="block truncate text-[13px] text-foreground" title={categoryLabel}>
                        {categoryLabel}
                      </span>
                      {hasBrand && brandLabel && (
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground" title={brandLabel}>
                          {brandLabel}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center tabular-nums">
                    {sold?.orderCount ? (
                      <span
                        className="text-[13px] font-medium text-foreground"
                        title={`${sold.orderCount} completed orders · ${sold.unitsSold} units`}
                      >
                        {sold.orderCount}
                      </span>
                    ) : (
                      <span className="text-[13px] text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <div>
                      <span className="block text-[15px] font-semibold text-foreground">
                        {formatPrice(sellingPrice)}
                      </span>
                      {hasOffer && (
                        <del className="mt-0.5 block text-xs text-muted-foreground">
                          {formatPrice(row.price)}
                        </del>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <span className="block text-[15px] font-semibold text-foreground">
                      {formatPrice(sellingPrice)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StockStatusPill inStock={inStock} inStockLabel={inStockText} outOfStockLabel={outOfStockText} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        nativeButton={false}
                        render={<Link to={detailUrl} />}
                        title={t('common.edit', 'Edit')}
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <CatalogRowMenu
                        row={row}
                        detailUrl={detailUrl}
                        isReadOnly={isReadOnly}
                        duplicatingId={duplicatingId}
                        labels={labels}
                        onChangeStock={onChangeStock}
                        onDuplicate={onDuplicate}
                        onDelete={onDelete}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    />
  );
};
