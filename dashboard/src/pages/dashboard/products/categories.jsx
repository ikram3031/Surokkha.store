import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useCategories } from '@/lib/category-cache';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table-v2';
import { Plus, Search, Edit2, Trash2, FolderTree, ImagePlus, X } from 'lucide-react';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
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

// Renders the categories management page with parent-child relationships, creation dialog, and hierarchy list
const CategoriesPage = () => {
  const { t } = useTranslation();
  const { data: categories = [], isLoading, isError, refetch } = useCategories();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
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
    setEditingCategory(null);
    setName('');
    setSlug('');
    setSlugManual(false);
    setDescription('');
    setParentId('');
    setImageFile(null);
    setImagePreview('');
    setIsOpen(true);
  };

  const openEditDialog = (category) => {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setSlugManual(true);
    setDescription(category.description || '');

    const rawParent = category.parent;
    let matchedParentDid = '';
    if (rawParent) {
      if (typeof rawParent === 'object') {
        const found = categories.find(
          (c) =>
            (rawParent.did && c.did === rawParent.did) ||
            (rawParent._id && (c._id === String(rawParent._id) || c.id === String(rawParent._id))) ||
            (rawParent.id && (c.id === String(rawParent.id) || c._id === String(rawParent.id))) ||
            (rawParent.slug && c.slug === rawParent.slug)
        );
        matchedParentDid = found?.did || rawParent.did || rawParent.slug || String(rawParent._id || rawParent.id || '');
      } else if (typeof rawParent === 'string') {
        const found = categories.find(
          (c) => c.did === rawParent || c.id === rawParent || c._id === rawParent || c.slug === rawParent
        );
        matchedParentDid = found?.did || rawParent;
      }
    }
    setParentId(matchedParentDid);
    setImageFile(null);
    setImagePreview(category.imageUrl ? resolveImageUrl(category.imageUrl) : '');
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
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('slug', slug.trim());
      formData.append('description', description.trim());
      formData.append('parent', parentId || '');
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const headers = { 'Content-Type': 'multipart/form-data' };

      if (editingCategory) {
        await apiClient.put(`/api/v1/categories/${editingCategory.did}`, formData, { headers });
        toast.success(t('common.saved'));
      } else {
        await apiClient.post('/api/v1/categories', formData, { headers });
        toast.success(t('common.saved'));
      }

      queryClient.invalidateQueries({ queryKey: ['categories-cache'] });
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
      await apiClient.delete(`/api/v1/categories/${deleteTarget.did}`);
      toast.success(t('common.saved'));
      queryClient.invalidateQueries({ queryKey: ['categories-cache'] });
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error')));
    } finally {
      setIsDeleting(false);
    }
  };

  const getParentCategoryName = (cat) => {
    if (!cat.parent) return null;
    if (typeof cat.parent === 'object' && cat.parent?.name) {
      return cat.parent.name;
    }
    const parentId = typeof cat.parent === 'object' ? cat.parent.did || cat.parent._id || cat.parent.id : cat.parent;
    const found = categories.find(
      (c) => c.did === parentId || c._id === parentId || c.id === parentId || c.slug === parentId
    );
    return found?.name || null;
  };

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title={t('categories_brands.category_title')}
        description="Organize your product categories and parent-child hierarchies."
        actions={
          <>
            <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" /> {t('categories_brands.add_category')}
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
          rows={filteredCategories}
          isLoading={isLoading}
          isError={isError}
          errorDescription="Failed to load categories."
          onRetry={refetch}
          emptyTitle={t('common.no_data', 'No categories found')}
          emptyDescription="Add your first category or adjust your search query."
          renderMobileCard={(cat) => {
            const parentName = getParentCategoryName(cat);
            return (
              <MobileRecordCard key={cat.did}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {cat.imageUrl ? (
                      <img src={resolveImageUrl(cat.imageUrl)} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0 border" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted">
                        <FolderTree className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{cat.name}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{cat.slug}</p>
                    </div>
                  </div>
                  {parentName && (
                    <span className="inline-flex shrink-0 items-center px-2 py-0.5 rounded text-[11px] font-medium bg-muted text-muted-foreground border border-border/50">
                      {parentName}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1.5 border-t border-border/60 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditDialog(cat)}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    {t('common.edit', 'Edit')}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteTarget({ did: cat.did, name: cat.name })}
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
                  <TableHead>{t('categories_brands.parent_category')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((cat) => {
                  const parentName = getParentCategoryName(cat);
                  return (
                    <TableRow key={cat.did}>
                      <TableCell className="font-medium flex items-center gap-2">
                        {cat.imageUrl ? (
                          <img src={resolveImageUrl(cat.imageUrl)} alt="" className="h-8 w-8 rounded object-cover shrink-0" />
                        ) : (
                          <FolderTree className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        {cat.name}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{cat.slug}</TableCell>
                      <TableCell>
                        {parentName ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground border border-border/50">
                            {parentName}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/60">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(cat)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget({ did: cat.did, name: cat.name })}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        />
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingCategory ? t('categories_brands.edit_category') : t('categories_brands.add_category')}</DialogTitle>
            <DialogDescription>
              Create or update a product category and its optional parent hierarchy.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{t('categories_brands.category_name')}</label>
              <Input
                required
                placeholder="e.g. Fragrance"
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
                placeholder="fragrance"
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

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{t('common.image', 'Image')}</label>
              {(imagePreview || imageFile) ? (
                <div className="relative w-24 h-24 rounded-lg border border-border overflow-hidden group">
                  <img
                    src={imageFile ? URL.createObjectURL(imageFile) : imagePreview}
                    alt="Category"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => { setImageFile(null); setImagePreview(''); }}
                    className="absolute top-1 right-1 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-border cursor-pointer hover:bg-muted/50 transition-colors">
                  <ImagePlus className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{t('common.upload_image', 'Upload image')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setImageFile(file);
                    }}
                  />
                </label>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">{t('categories_brands.parent_category')}</label>
              <Select
                value={parentId || '__none__'}
                onValueChange={(val) => setParentId(val === '__none__' ? '' : (val ?? ''))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('common.select_option')}>
                    {parentId && parentId !== '__none__'
                      ? categories.find((c) => c.did === parentId || c.slug === parentId || c._id === parentId || c.id === parentId)?.name || parentId
                      : 'None'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {categories
                    .filter(
                      (c) =>
                        !c.parent &&
                        (!editingCategory || c.did !== editingCategory.did)
                    )
                    .map((c) => (
                      <SelectItem key={c.did} value={c.did}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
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

export default CategoriesPage;
