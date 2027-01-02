import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/error-handler';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { useProductCollections } from '@/config/productCollections';
import { MobileRecordCard, ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';

const ALL_CATEGORIES = '__all__';

const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const initialForm = (offer, defaultSiteKeys = []) => ({
  name: offer?.name || '',
  isActive: offer ? offer.isActive !== false : true,
  siteWide: !!offer?.siteWide,
  sites: Array.isArray(offer?.sites) && offer.sites.length > 0 ? offer.sites : defaultSiteKeys,
  discountPercent: offer?.discountPercent ? String(offer.discountPercent) : '',
  freeDelivery: !!offer?.freeDelivery,
  minOrderAmount: offer?.minOrderAmount ? String(offer.minOrderAmount) : '',
  validFrom: toDateInput(offer?.validFrom),
  validTo: toDateInput(offer?.validTo),
  products: offer?.products || [],
  excludedProducts: offer?.excludedProducts || [],
});

// Short label for what an offer gives, e.g. "10% off · Free delivery · Min ৳500"
const describeOffer = (o) =>
  [
    o.discountPercent > 0 ? `${o.discountPercent}% off` : '',
    o.freeDelivery ? 'Free delivery' : '',
    o.minOrderAmount > 0 ? `Min ৳${o.minOrderAmount}` : '',
  ].filter(Boolean).join(' · ');

// One catalog row (product or item) in the shape the picker needs
const toCatalogRow = (p, siteConfig) => {
  const id = String(p._id || p.id || '');
  const cats = (Array.isArray(p.categories) ? p.categories : [p.category]).filter((c) => c && typeof c === 'object');
  const firstVariant = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants[0] : null;
  return {
    id,
    kind: siteConfig?.siteName || 'Product',
    siteKey: siteConfig?.key || '',
    sitePrefix: siteConfig?.prefix || '',
    badgeClass: siteConfig?.badgeClass || '',
    name: p.name || 'Untitled',
    price: Number(p.price ?? firstVariant?.price ?? 0),
    image: resolveImageUrl(p.thumbnailUrl || p.imageUrl || (Array.isArray(p.gallery) ? p.gallery[0] : '') || ''),
    categories: cats.map((c) => c.name).filter(Boolean),
  };
};

// Fetches all active products for one storefront endpoint using skip/limit pagination
const fetchCollectionProducts = async (siteConfig) => {
  const pageSize = 100;
  let skip = 0;
  const rows = [];
  while (true) {
    const res = await apiClient.get(siteConfig.apiEndpoint, {
      params: { skip, limit: pageSize, isActive: true },
    });
    const batch = res.data?.data || [];
    const total = Number(res.data?.pagination?.total ?? batch.length);
    for (const p of batch) {
      if (p.isActive !== false) {
        const row = toCatalogRow(p, siteConfig);
        if (row.id) rows.push(row);
      }
    }
    skip += batch.length;
    if (batch.length === 0 || skip >= total) break;
  }
  return rows;
};

// Active products across the selected storefronts, for picking the offer's products
const useCatalog = (enabled, selectedCollections) =>
  useQuery({
    queryKey: ['direct-offer-catalog', selectedCollections.map((c) => c.key).join(',')],
    enabled: enabled && selectedCollections.length > 0,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const lists = await Promise.all(selectedCollections.map((c) => fetchCollectionProducts(c)));
      const seen = new Set();
      return lists.flat().filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });
    },
  });

// Create / edit dialog: storefront selection, discount, free delivery, dates and product selection
const DirectOfferDialog = ({ open, onOpenChange, offerToEdit }) => {
  const isEdit = !!offerToEdit;
  const queryClient = useQueryClient();
  const { collections } = useProductCollections();
  const defaultSiteKeys = useMemo(() => collections.map((c) => c.key), [collections]);
  const [form, setForm] = useState(() => initialForm(offerToEdit, defaultSiteKeys));
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [onlySelected, setOnlySelected] = useState(false);

  const selectedCollections = useMemo(
    () => collections.filter((c) => form.sites.includes(c.key)),
    [collections, form.sites]
  );
  const { data: catalog = [], isLoading } = useCatalog(open, selectedCollections);

  const patch = (changes) => setForm((f) => ({ ...f, ...changes }));

  useEffect(() => {
    if (!open) return;
    setForm(initialForm(offerToEdit, defaultSiteKeys));
    setQuery('');
    setCategory(ALL_CATEGORIES);
    setOnlySelected(false);
  }, [open, offerToEdit, defaultSiteKeys]);

  const activeList = form.siteWide ? form.excludedProducts : form.products;
  const listKey = form.siteWide ? 'excludedProducts' : 'products';
  const selected = useMemo(() => new Set(activeList), [activeList]);
  const categories = useMemo(() => [...new Set(catalog.flatMap((r) => r.categories))].sort(), [catalog]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter(
      (r) =>
        (!q || r.name.toLowerCase().includes(q)) &&
        (category === ALL_CATEGORIES || r.categories.includes(category)) &&
        (!onlySelected || selected.has(r.id))
    );
  }, [catalog, query, category, onlySelected, selected]);

  const allShownSelected = shown.length > 0 && shown.every((r) => selected.has(r.id));

  const toggle = (id) => patch({ [listKey]: selected.has(id) ? activeList.filter((p) => p !== id) : [...activeList, id] });

  const toggleShown = () => {
    const ids = new Set(shown.map((r) => r.id));
    patch({ [listKey]: allShownSelected ? activeList.filter((p) => !ids.has(p)) : [...new Set([...activeList, ...ids])] });
  };

  const toggleSite = (key) =>
    patch({
      sites: form.sites.includes(key) ? form.sites.filter((k) => k !== key) : [...form.sites, key],
    });

  const allSitesSelected = collections.length > 0 && collections.every((c) => form.sites.includes(c.key));
  const toggleAllSites = () => patch({ sites: allSitesSelected ? [] : collections.map((c) => c.key) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const discountPercent = parseFloat(form.discountPercent) || 0;
    const minOrderAmount = parseFloat(form.minOrderAmount) || 0;
    if (form.sites.length === 0) return toast.error('Select at least one storefront.');
    if (!form.name.trim()) return toast.error('Name is required.');
    if (discountPercent < 0 || discountPercent > 100) return toast.error('Discount must be between 0 and 100%.');
    if (minOrderAmount < 0) return toast.error('Minimum order amount cannot be negative.');
    if (!(discountPercent > 0) && !form.freeDelivery) return toast.error('Give a percentage discount, free delivery, or both.');
    if (!form.siteWide && form.products.length === 0) return toast.error('Select at least one product.');
    if (form.validFrom && form.validTo && form.validTo < form.validFrom) return toast.error('End date must be after the start date.');

    const body = {
      name: form.name.trim(),
      isActive: form.isActive,
      siteWide: form.siteWide,
      sites: allSitesSelected ? [] : form.sites,
      discountPercent,
      freeDelivery: form.freeDelivery,
      minOrderAmount,
      validFrom: form.validFrom ? new Date(`${form.validFrom}T00:00:00`).toISOString() : null,
      validTo: form.validTo ? new Date(`${form.validTo}T23:59:59`).toISOString() : null,
      products: form.siteWide ? [] : form.products,
      excludedProducts: form.siteWide ? form.excludedProducts : [],
    };

    setSaving(true);
    try {
      if (isEdit) await apiClient.put(`/api/v1/direct-offers/${offerToEdit.id}`, body);
      else await apiClient.post('/api/v1/direct-offers', body);
      toast.success(`Direct offer "${body.name}" saved.`);
      queryClient.invalidateQueries({ queryKey: ['direct-offers'] });
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save direct offer.'));
    } finally {
      setSaving(false);
    }
  };

  const label = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';
  const percent = parseFloat(form.discountPercent) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto" showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Direct Offer' : 'Create Direct Offer'}</DialogTitle>
          <DialogDescription>
            The selected products show the discounted price on the selected storefronts, and any order that contains one of
            them gets free delivery when that is on.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="min-w-0 space-y-5 py-2">
          <div className="space-y-2 rounded-lg border p-3 bg-muted/15">
            <div className="flex items-center justify-between gap-2">
              <label className={label}>Storefronts</label>
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-border"
                  checked={allSitesSelected}
                  onChange={toggleAllSites}
                  disabled={saving}
                />
                All Sites
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {collections.map((c) => {
                const checked = form.sites.includes(c.key);
                return (
                  <label
                    key={c.key}
                    className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      checked ? 'border-primary/50 bg-primary/10 text-foreground' : 'border-border bg-background text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="rounded border-border"
                      checked={checked}
                      onChange={() => toggleSite(c.key)}
                      disabled={saving}
                    />
                    <span>{c.siteName}</span>
                    <Badge variant="outline" className={`text-[10px] h-4 px-1 ${c.badgeClass}`}>
                      {c.prefix}
                    </Badge>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-end">
            <div className="space-y-1">
              <label className={label}>Name</label>
              <Input value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Eid Sale" disabled={saving} />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
              <span className={label}>Active</span>
              <Switch checked={form.isActive} onCheckedChange={(v) => patch({ isActive: v })} disabled={saving} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 bg-muted/20">
            <div>
              <p className="text-sm font-medium">Apply throughout the site</p>
              <p className="text-xs text-muted-foreground">
                Applies at checkout across the whole cart (with optional minimum order and excluded products).
              </p>
            </div>
            <Switch checked={form.siteWide} onCheckedChange={(v) => patch({ siteWide: v })} disabled={saving} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label className={label}>Discount (%)</label>
              <Input
                type="number"
                min="0"
                max="100"
                step="any"
                placeholder="0 = no discount"
                value={form.discountPercent}
                onChange={(e) => patch({ discountPercent: e.target.value })}
                disabled={saving}
              />
            </div>
            <div className="space-y-1">
              <label className={label}>Min order (৳)</label>
              <Input
                type="number"
                min="0"
                step="any"
                placeholder="0 = no min"
                value={form.minOrderAmount}
                onChange={(e) => patch({ minOrderAmount: e.target.value })}
                disabled={saving}
              />
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
              <span className={label}>Free delivery</span>
              <Switch checked={form.freeDelivery} onCheckedChange={(v) => patch({ freeDelivery: v })} disabled={saving} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className={label}>Starts (optional)</label>
              <Input type="date" value={form.validFrom} onChange={(e) => patch({ validFrom: e.target.value })} disabled={saving} />
            </div>
            <div className="space-y-1">
              <label className={label}>Ends (optional)</label>
              <Input type="date" value={form.validTo} onChange={(e) => patch({ validTo: e.target.value })} disabled={saving} />
            </div>
          </div>

          <div className="space-y-3 border rounded-lg p-3 bg-muted/10">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <span className={label}>
                {form.siteWide ? `Excluded products (${activeList.length} excluded)` : `Products (${activeList.length} selected)`}
              </span>
              {activeList.length > 0 && (
                <Button type="button" variant="reset" size="sm" onClick={() => patch({ [listKey]: [] })} disabled={saving}>
                  Clear selection
                </Button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input type="search" className="pl-8" placeholder="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <Select value={category} onValueChange={(v) => setCategory(v ?? ALL_CATEGORIES)}>
                <SelectTrigger className="sm:w-[200px]">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded border-border" checked={allShownSelected} onChange={toggleShown} disabled={saving || shown.length === 0} />
                Select all shown ({shown.length})
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded border-border" checked={onlySelected} onChange={(e) => setOnlySelected(e.target.checked)} />
                Show selected only
              </label>
            </div>

            <div className="max-h-[320px] overflow-y-auto rounded-md border bg-background divide-y">
              {isLoading ? (
                <p className="p-3 text-sm text-muted-foreground">Loading products...</p>
              ) : shown.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">No products match.</p>
              ) : (
                shown.map((r) => (
                  <label key={r.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-muted/40">
                    <input type="checkbox" className="rounded border-border" checked={selected.has(r.id)} onChange={() => toggle(r.id)} disabled={saving} />
                    {r.image ? (
                      <img src={r.image} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
                    ) : (
                      <div className="h-9 w-9 shrink-0 rounded bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium">{r.name}</p>
                        {r.sitePrefix && (
                          <Badge variant="outline" className={`text-[10px] h-4 px-1 shrink-0 ${r.badgeClass}`}>
                            {r.sitePrefix}
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {r.kind}
                        {r.categories.length > 0 ? ` · ${r.categories.join(', ')}` : ''}
                      </p>
                    </div>
                    <div className="text-right text-xs whitespace-nowrap">
                      {percent > 0 && r.price > 0 ? (
                        <>
                          <span className="text-muted-foreground line-through mr-1">৳{r.price}</span>
                          <span className="font-semibold">৳{Math.round(r.price * (1 - Math.min(percent, 100) / 100))}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">৳{r.price}</span>
                      )}
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="cancel" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Direct Offer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Shows an offer's date window, e.g. "12 Nov – 30 Nov" or "Always"
const describeDates = (o) => {
  const fmt = (v) => new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!o.validFrom && !o.validTo) return 'Always';
  return `${o.validFrom ? fmt(o.validFrom) : '…'} – ${o.validTo ? fmt(o.validTo) : '…'}`;
};

// Direct Offers: a percentage discount and/or free delivery on many selected products at once
const DirectOffersPage = () => {
  const queryClient = useQueryClient();
  const { collections } = useProductCollections();
  const collectionMap = useMemo(() => Object.fromEntries(collections.map((c) => [c.key, c])), [collections]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const { data: offers = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['direct-offers'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/direct-offers');
      return res.data?.data ?? [];
    },
  });

  const allSelected = offers.length > 0 && offers.every((o) => selectedIds.includes(o.id));
  const toggleAll = () => setSelectedIds(allSelected ? [] : offers.map((o) => o.id));
  const toggleRow = (id) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleToggleStatus = async (offer) => {
    try {
      await apiClient.put(`/api/v1/direct-offers/${offer.id}`, { isActive: !offer.isActive });
      toast.success(`"${offer.name}" ${!offer.isActive ? 'activated' : 'deactivated'}.`);
      queryClient.invalidateQueries({ queryKey: ['direct-offers'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await apiClient.delete(`/api/v1/direct-offers/${toDelete.id}`);
      toast.success('Direct offer deleted.');
      setSelectedIds((prev) => prev.filter((id) => id !== toDelete.id));
      queryClient.invalidateQueries({ queryKey: ['direct-offers'] });
      setToDelete(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete direct offer.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      await Promise.all(selectedIds.map((id) => apiClient.delete(`/api/v1/direct-offers/${id}`)));
      toast.success(`Deleted ${selectedIds.length} direct offer(s).`);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      queryClient.invalidateQueries({ queryKey: ['direct-offers'] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete selected offers.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        back={false}
        title="Direct Offers"
        description="Discount many products at once, or give them free delivery."
        actions={
          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <Button variant="destructive" onClick={() => setBulkDeleteOpen(true)} className="shadow cursor-pointer">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete ({selectedIds.length})
              </Button>
            )}
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              className="shadow cursor-pointer"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Direct Offer
            </Button>
          </div>
        }
      />

      <div className="bg-card text-card-foreground shadow-sm border rounded-xl overflow-hidden">
        <ResponsiveDataTable
          rows={offers}
          isLoading={isLoading}
          isError={isError}
          errorDescription="Failed to load direct offers."
          onRetry={refetch}
          emptyTitle="No direct offers yet"
          emptyDescription="Create a direct offer to discount selected products or offer free delivery."
          renderMobileCard={(o) => (
            <MobileRecordCard key={o.id} selected={selectedIds.includes(o.id)}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  {!o.systemKey && (
                    <input
                      type="checkbox"
                      className="mt-1 rounded border-border shrink-0"
                      checked={selectedIds.includes(o.id)}
                      onChange={() => toggleRow(o.id)}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-semibold text-foreground">{o.name}</span>
                      {o.systemKey && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                          Default
                        </span>
                      )}
                      {o.membersOnly && (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                          Members only
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-primary tabular-nums">{describeOffer(o)}</p>
                  </div>
                </div>
                <Switch checked={!!o.isActive} onCheckedChange={() => handleToggleStatus(o)} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-1">
                  {!Array.isArray(o.sites) || o.sites.length === 0 ? (
                    <Badge variant="outline" className="text-[10px] h-5 px-1.5">All Sites</Badge>
                  ) : (
                    o.sites.map((siteKey) => {
                      const cfg = collectionMap[siteKey];
                      return (
                        <Badge
                          key={siteKey}
                          variant="outline"
                          className={`text-[10px] h-5 px-1.5 ${cfg?.badgeClass || ''}`}
                        >
                          {cfg?.prefix || siteKey.toUpperCase()}
                        </Badge>
                      );
                    })
                  )}
                </div>
                <span className="text-muted-foreground tabular-nums">
                  {o.siteWide
                    ? `Site-wide${(o.excludedProducts || []).length > 0 ? ` (${o.excludedProducts.length} excl.)` : ''}`
                    : `${(o.products || []).length} product(s)`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs">
                <span className="text-muted-foreground">{describeDates(o)}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditing(o);
                      setDialogOpen(true);
                    }}
                    className="h-8 gap-1 px-2.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  {!o.systemKey && (
                    <Button variant="destructive" size="sm" onClick={() => setToDelete(o)} className="h-8 gap-1 px-2.5 text-xs">
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            </MobileRecordCard>
          )}
          renderTable={() => (
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-3 w-8">
                      <input type="checkbox" className="rounded border-border" checked={allSelected} onChange={toggleAll} />
                    </th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Storefronts</th>
                    <th className="py-2 pr-4">Scope</th>
                    <th className="py-2 pr-4">Offer</th>
                    <th className="py-2 pr-4">Dates</th>
                    <th className="py-2 pr-4">Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {offers.map((o) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-3 pr-3">
                        {!o.systemKey && (
                          <input type="checkbox" className="rounded border-border" checked={selectedIds.includes(o.id)} onChange={() => toggleRow(o.id)} />
                        )}
                      </td>
                      <td className="py-3 font-medium">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{o.name}</span>
                          {o.systemKey && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                              Default
                            </span>
                          )}
                          {o.membersOnly && (
                            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                              Members only
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {!Array.isArray(o.sites) || o.sites.length === 0 ? (
                            <Badge variant="outline" className="text-[10px] h-5 px-1.5">
                              All Sites
                            </Badge>
                          ) : (
                            o.sites.map((siteKey) => {
                              const cfg = collectionMap[siteKey];
                              return (
                                <Badge
                                  key={siteKey}
                                  variant="outline"
                                  className={`text-[10px] h-5 px-1.5 ${cfg?.badgeClass || ''}`}
                                >
                                  {cfg?.prefix || siteKey.toUpperCase()}
                                </Badge>
                              );
                            })
                          )}
                        </div>
                      </td>
                      <td className="tabular-nums">
                        {o.siteWide
                          ? `Site-wide${(o.excludedProducts || []).length > 0 ? ` (${o.excludedProducts.length} excl.)` : ''}`
                          : `${(o.products || []).length} product(s)`}
                      </td>
                      <td className="tabular-nums">{describeOffer(o)}</td>
                      <td className="whitespace-nowrap">{describeDates(o)}</td>
                      <td>
                        <Switch checked={!!o.isActive} onCheckedChange={() => handleToggleStatus(o)} />
                      </td>
                      <td className="text-right whitespace-nowrap space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditing(o);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {!o.systemKey && (
                          <Button variant="destructive" size="icon" onClick={() => setToDelete(o)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        />
      </div>

      <DirectOfferDialog open={dialogOpen} onOpenChange={setDialogOpen} offerToEdit={editing} />

      <ConfirmDeleteDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        onConfirm={handleDelete}
        isDeleting={deleting}
        title="Delete direct offer"
        description={`Delete "${toDelete?.name ?? ''}"? This cannot be undone.`}
      />

      <ConfirmDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
        isDeleting={deleting}
        title="Delete selected offers"
        description={`Delete ${selectedIds.length} selected direct offer(s)? This cannot be undone.`}
      />
    </div>
  );
};

export default DirectOffersPage;
