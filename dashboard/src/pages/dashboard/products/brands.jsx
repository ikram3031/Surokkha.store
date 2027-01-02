import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBrands, getBrandName } from '@/lib/category-cache';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import { Plus, Search, Edit2, Trash2, Tag, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { getApiErrorMessage } from '@/lib/error-handler';
import { PageHeader } from '@/components/ui/page-header';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Renders the brands management page with search, creation dialog, and paginated brands table
const BrandsPage = () => {
  const { t } = useTranslation();
  const { data: brands = [], isLoading, isError, refetch } = useBrands();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;
  const [isOpen, setIsOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNameChange = useCallback(
    (value) => {
      setName(value);
      if (!slugManual) {
        setSlug(slugify(value));
      }
    },
    [slugManual]
  );

  const openAddDialog = () => {
    setEditingBrand(null);
    setName('');
    setSlug('');
    setSlugManual(false);
    setDescription('');
    setIsOpen(true);
  };

  const openEditDialog = (brand) => {
    setEditingBrand(brand);
    setName(brand.name);
    setSlug(brand.slug);
    setSlugManual(true);
    setDescription(brand.description || '');
    setIsOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error(t('common.required'));
      return;
    }

    setIsSubmitting(true);
    try {
      const body = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
      };

      if (editingBrand) {
        await apiClient.put(`/api/v1/brands/${editingBrand.did}`, body);
        toast.success(t('common.saved'));
      } else {
        await apiClient.post('/api/v1/brands', body);
        toast.success(t('common.saved'));
      }

      queryClient.invalidateQueries({ queryKey: ['brands-cache'] });
      setIsOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/api/v1/brands/${deleteTarget.did}`);
      toast.success(t('common.saved'));
      queryClient.invalidateQueries({ queryKey: ['brands-cache'] });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')));
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredBrands = brands.filter((b) =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => { setCurrentPage(1); }, [searchQuery]);

  const totalPages = Math.ceil(filteredBrands.length / PAGE_SIZE);
  const paginatedBrands = filteredBrands.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title={t('categories_brands.brand_title')}
        description="Manage product brands, URL slugs, and parent brand relationships."
        actions={
          <>
            <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" /> {t('categories_brands.add_brand')}
        </Button>
          </>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder={t('common.search_placeholder')}
          className="pl-8 pr-8"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('common.clear', 'Clear')}
            className="absolute right-2 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-destructive hover:bg-destructive/15"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
        <ResponsiveDataTable
          rows={paginatedBrands}
          isLoading={isLoading}
          isError={isError}
          errorDescription="Failed to load brands."
          onRetry={refetch}
          emptyTitle={t('common.no_data', 'No brands found')}
          emptyDescription="Add your first brand or adjust your search query."
          renderMobileCard={(brand) => {
            const parentBrand = brand.parent ? (getBrandName(brand.parent) ?? brand.parent) : '';
            return (
              <MobileRecordCard key={brand.did}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-muted">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{brand.name}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{brand.slug}</p>
                    </div>
                  </div>
                  {parentBrand && (
                    <span className="inline-flex shrink-0 items-center rounded border border-border/60 bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                      {parentBrand}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1.5 border-t border-border/60 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditDialog(brand)}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    {t('common.edit', 'Edit')}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget({ did: brand.did, name: brand.name })}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('common.delete', 'Delete')}
                  </Button>
                </div>
              </MobileRecordCard>
            );
          }}
          renderTable={() => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common.name')}</TableHead>
                  <TableHead>{t('products.slug')}</TableHead>
                  <TableHead>Parent Brand</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedBrands.map((brand) => (
                  <TableRow key={brand.did}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      {brand.name}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{brand.slug}</TableCell>
                    <TableCell className="font-mono text-xs">{brand.parent ? getBrandName(brand.parent) ?? brand.parent : ''}</TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(brand)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget({ did: brand.did, name: brand.name })}
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          pagination={
            totalPages > 1 ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground tabular-nums">
                  {((currentPage - 1) * PAGE_SIZE) + 1}–{Math.min(currentPage * PAGE_SIZE, filteredBrands.length)} {t('common.of')} {filteredBrands.length}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium px-2 tabular-nums">{currentPage} / {totalPages}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null
          }
        />
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingBrand ? t('categories_brands.edit_brand') : t('categories_brands.add_brand')}</DialogTitle>
            <DialogDescription>
              Create or update a brand name, URL slug, and description.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{t('categories_brands.brand_name')}</label>
              <Input
                required
                placeholder="e.g. Creed"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">{t('products.slug')}</label>
                <button
                  type="button"
                  className="inline-flex min-h-8 items-center rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
                  onClick={() => setSlugManual(!slugManual)}
                >
                  {slugManual ? 'Auto-generate' : 'Edit manually'}
                </button>
              </div>
              <Input
                required
                placeholder="creed"
                value={slug}
                onChange={(e) => {
                  setSlugManual(true);
                  setSlug(e.target.value);
                }}
                disabled={!slugManual}
                className={!slugManual ? 'opacity-60' : ''}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{t('common.description')}</label>
              <Textarea
                placeholder={t('common.description')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="cancel" onClick={() => setIsOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title={t('common.delete')}
        description={`${t('common.confirm_delete')} (${deleteTarget?.name ?? ''})`}
      />
    </div>
  );
};

export default BrandsPage;
