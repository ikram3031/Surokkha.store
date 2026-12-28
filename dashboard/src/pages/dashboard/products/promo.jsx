import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { MediaPickerModal } from '@/components/dashboard/media-picker-modal';
import { apiClient, resolveImageUrl } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/error-handler';
import { PageHeader } from '@/components/ui/page-header';
import { useSitesData } from '@/pages/sites/useSitesData';

const MAX_HEADER_PROMOS = 10;
const EMPTY_PROMO_LINE = { text: '', link: '' };

const EMPTY = {
  banner: { isActive: false, imageUrl: '', text: '', link: '' },
  newUserFreeDelivery: { isActive: false, minOrderAmount: 500 },
  headerPromos: [{ ...EMPTY_PROMO_LINE }],
};

// Dashboard > Promotions > Promo: the promotional banner and preset offers for configured storefronts
const PromoPage = () => {
  const queryClient = useQueryClient();
  const { sites } = useSitesData();
  const [form, setForm] = useState(EMPTY);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const storefrontNames = sites.length > 0
    ? sites.map((s) => s.domain || s.name || s.slug).filter(Boolean).join(', ')
    : 'all configured storefronts';

  const { data, isLoading } = useQuery({
    queryKey: ['promo-settings'],
    queryFn: async () => (await apiClient.get('/api/v1/promo')).data?.data,
  });

  useEffect(() => {
    if (data) {
      const promos = Array.isArray(data.headerPromos) && data.headerPromos.length > 0
        ? data.headerPromos.map((p) => ({ text: p.text || '', link: p.link || '' }))
        : [{ ...EMPTY_PROMO_LINE }];
      setForm({
        banner: { ...EMPTY.banner, ...data.banner },
        newUserFreeDelivery: { ...EMPTY.newUserFreeDelivery, ...data.newUserFreeDelivery },
        headerPromos: promos,
      });
    }
  }, [data]);

  const setBanner = (patch) => setForm((f) => ({ ...f, banner: { ...f.banner, ...patch } }));
  const setNufd = (patch) => setForm((f) => ({ ...f, newUserFreeDelivery: { ...f.newUserFreeDelivery, ...patch } }));

  const updateHeaderPromo = (index, patch) =>
    setForm((f) => ({
      ...f,
      headerPromos: f.headerPromos.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));

  const addHeaderPromo = () => {
    if (form.headerPromos.length >= MAX_HEADER_PROMOS) return;
    if (form.headerPromos.some((item) => !item.text.trim())) {
      toast.error('Please enter promo text before adding another line.');
      return;
    }
    setForm((f) => ({ ...f, headerPromos: [...f.headerPromos, { ...EMPTY_PROMO_LINE }] }));
  };

  const removeHeaderPromo = (index) =>
    setForm((f) => {
      const next = f.headerPromos.filter((_, i) => i !== index);
      return { ...f, headerPromos: next.length > 0 ? next : [{ ...EMPTY_PROMO_LINE }] };
    });

  const save = async () => {
    setSaving(true);
    try {
      await apiClient.put('/api/v1/promo', {
        ...form,
        newUserFreeDelivery: { ...form.newUserFreeDelivery, minOrderAmount: Number(form.newUserFreeDelivery.minOrderAmount) || 0 },
        headerPromos: form.headerPromos.filter((p) => p.text.trim()),
      });
      await queryClient.invalidateQueries({ queryKey: ['promo-settings'] });
      toast.success('Promo saved');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not save promo'));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading...</div>;

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PageHeader
        title="Promo"
        description={`Promotional banner and preset offers for ${storefrontNames}.`}
        actions={
          <>
            <Button onClick={save} disabled={saving} className="shadow cursor-pointer">
          {saving ? 'Saving...' : 'Save'}
        </Button>
          </>
        }
      />

      {/* Promotional banner */}
      <div className="bg-card text-card-foreground shadow-sm border rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Promo banner</h3>
            <p className="text-sm text-muted-foreground">Shown at the top of the home page while it is on.</p>
          </div>
          <Switch checked={form.banner.isActive} onCheckedChange={(v) => setBanner({ isActive: v })} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Banner image</p>
          {form.banner.imageUrl ? (
            <div className="relative w-full max-w-xl">
              <img src={resolveImageUrl(form.banner.imageUrl)} alt="" className="w-full rounded-lg border object-cover" />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute right-2 top-2 h-8 w-8 cursor-pointer"
                onClick={() => setBanner({ imageUrl: '' })}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
          <Button type="button" variant="secondary" onClick={() => setPickerOpen(true)} className="cursor-pointer">
            <ImagePlus className="mr-2 h-4 w-4" />
            {form.banner.imageUrl ? 'Change image' : 'Choose image'}
          </Button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Banner text</p>
          <Textarea
            rows={3}
            value={form.banner.text}
            onChange={(e) => setBanner({ text: e.target.value })}
            placeholder="e.g. রেজিস্টার করুন, প্রথম অর্ডারে ফ্রি ডেলিভারি!"
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Link (optional)</p>
          <Input value={form.banner.link} onChange={(e) => setBanner({ link: e.target.value })} placeholder="/account" />
        </div>
      </div>

      {/* Preset offers */}
      <div className="bg-card text-card-foreground shadow-sm border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Preset offers</h3>
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">New customer: first delivery free</p>
              <p className="text-sm text-muted-foreground">
                A customer who registers and verifies their email by code gets free delivery on their first order.
              </p>
            </div>
            <Switch checked={form.newUserFreeDelivery.isActive} onCheckedChange={(v) => setNufd({ isActive: v })} />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm">Minimum order (৳)</span>
            <Input
              type="number"
              min={0}
              className="w-32"
              value={form.newUserFreeDelivery.minOrderAmount}
              onChange={(e) => setNufd({ minOrderAmount: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Header Promo */}
      <div className="bg-card text-card-foreground shadow-sm border rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Header Promo</h3>
            <p className="text-sm text-muted-foreground">
              Scrolling notices at the very top of {storefrontNames} ({form.headerPromos.length}/{MAX_HEADER_PROMOS}).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addHeaderPromo}
            disabled={form.headerPromos.length >= MAX_HEADER_PROMOS || form.headerPromos.some((p) => !p.text.trim())}
            className="cursor-pointer"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add
          </Button>
        </div>

        <div className="space-y-3">
          {form.headerPromos.map((item, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Input
                value={item.text}
                onChange={(e) => updateHeaderPromo(idx, { text: e.target.value })}
                placeholder={`Header promo #${idx + 1} (e.g. ৫০০ টাকার উপরে যেকোনো অর্ডারে ১৫% ছাড়)`}
                className="flex-1"
              />
              <Input
                value={item.link}
                onChange={(e) => updateHeaderPromo(idx, { link: e.target.value })}
                placeholder="Link (optional, e.g. /shop)"
                className="sm:w-56"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeHeaderPromo(idx)}
                title="Remove"
                className="shrink-0 cursor-pointer text-muted-foreground hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => setBanner({ imageUrl: Array.isArray(url) ? url[0] : url })}
        multiple={false}
        title="Select promo banner"
      />
    </div>
  );
};

export default PromoPage;
