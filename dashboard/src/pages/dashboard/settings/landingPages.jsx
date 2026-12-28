import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ExternalLink,
  LayoutTemplate,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/ui/page-header';
import { MobileActionBar } from '@/components/common/MobileActionBar';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { useSitesData } from '@/pages/sites/useSitesData';

const EMPTY_TIER = { minAmount: '', discountPercent: '' };

// Manages marketing landing page configurations and tiered discount thresholds
const LandingPagesSettings = () => {
  const queryClient = useQueryClient();
  const { sites } = useSitesData();
  const [selectedSlug, setSelectedSlug] = useState('offer');
  const [draft, setDraft] = useState(null);

  const siteLabels = sites.reduce((acc, s) => {
    if (s.slug) acc[s.slug] = s.name || s.domain || s.slug;
    return acc;
  }, { both: 'All Storefronts' });

  const defaultBaseUrl = sites[0]?.domain ? `https://${sites[0].domain}` : 'https://surokkha.shop';

  const siteBaseUrls = sites.reduce((acc, s) => {
    if (s.slug && s.domain) acc[s.slug] = `https://${s.domain}`;
    return acc;
  }, { both: defaultBaseUrl });

  const { data: landingPages = [], isLoading } = useQuery({
    queryKey: ['settings-landing-pages'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v2/settings/landing-pages');
      return res.data?.data?.landingPages || [];
    },
  });

  useEffect(() => {
    if (!landingPages.length) return;
    const found = landingPages.find((p) => p.slug === selectedSlug) || landingPages[0];
    if (found) {
      if (found.slug !== selectedSlug) setSelectedSlug(found.slug);
      setDraft({
        ...found,
        discountTiers: (found.discountTiers || []).map((t) => ({
          minAmount: String(t.minAmount ?? ''),
          discountPercent: String(t.discountPercent ?? ''),
        })),
      });
    }
  }, [landingPages, selectedSlug]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.put(`/api/v2/settings/landing-pages/${payload.slug}`, payload);
      return res.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['settings-landing-pages'] });
      toast.success(res?.message || 'Landing page settings saved.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to save landing page settings.');
    },
  });

  const updateTier = (index, field, value) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const nextTiers = prev.discountTiers.map((tier, idx) =>
        idx === index ? { ...tier, [field]: value } : tier
      );
      return { ...prev, discountTiers: nextTiers };
    });
  };

  const addTier = () => {
    setDraft((prev) => (prev ? { ...prev, discountTiers: [...prev.discountTiers, { ...EMPTY_TIER }] } : prev));
  };

  const removeTier = (index) => {
    setDraft((prev) =>
      prev ? { ...prev, discountTiers: prev.discountTiers.filter((_, idx) => idx !== index) } : prev
    );
  };

  const handleSave = () => {
    if (!draft) return;
    const parsedTiers = (draft.discountTiers || [])
      .map((t) => ({
        minAmount: Number(t.minAmount),
        discountPercent: Number(t.discountPercent),
      }))
      .filter((t) => Number.isFinite(t.minAmount) && t.minAmount > 0 && Number.isFinite(t.discountPercent) && t.discountPercent > 0)
      .sort((a, b) => a.minAmount - b.minAmount);

    if (draft.hasTieredDiscount && parsedTiers.length === 0) {
      toast.error('Please enter at least one valid discount threshold.');
      return;
    }

    saveMutation.mutate({
      slug: draft.slug,
      name: draft.name,
      description: draft.description,
      isActive: draft.isActive,
      hasTieredDiscount: draft.hasTieredDiscount,
      discountTiers: draft.hasTieredDiscount ? parsedTiers : [],
      badgeText: draft.badgeText,
      heroTitle: draft.heroTitle,
      heroSubtitle: draft.heroSubtitle,
    });
  };

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      <PageHeader
        back={false}
        title="Landing Pages"
        description="Manage marketing landing pages, active status, and cart discount thresholds."
        icon={LayoutTemplate}
      />

      {isLoading ? (
        <div className="flex items-center gap-2 rounded-lg border bg-card p-6 text-sm text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Loading landing page configurations...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            {landingPages.map((page) => {
              const active = page.slug === draft?.slug;
              const liveUrl = `${siteBaseUrls[page.site] || defaultBaseUrl}${page.path}`;
              return (
                <button
                  key={page.slug}
                  type="button"
                  onClick={() => setSelectedSlug(page.slug)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                      : 'border-border bg-card hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-foreground">{page.name}</div>
                      <div className="mt-0.5 font-mono text-xs text-muted-foreground">{page.path}</div>
                    </div>
                    <Badge variant={page.isActive ? 'default' : 'secondary'}>
                      {page.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-[11px]">
                      {siteLabels[page.site] || page.site}
                    </Badge>
                    {page.hasTieredDiscount && page.discountTiers?.length > 0 && (
                      <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300">
                        {page.discountTiers.length} Discount Tiers
                      </Badge>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="truncate">{page.description || 'Marketing landing page'}</span>
                    <a
                      href={liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="ml-2 inline-flex shrink-0 items-center gap-1 text-primary hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {draft && (
              <Card>
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <span>{draft.name}</span>
                      <Badge variant="outline" className="font-mono text-xs">
                        {draft.path}
                      </Badge>
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Configure discount thresholds and display settings for this landing page.
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-medium text-muted-foreground">Active</span>
                    <Switch
                      checked={draft.isActive}
                      onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, isActive: checked }))}
                    />
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  <div className="rounded-xl border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Percent className="h-4 w-4 text-primary" />
                        <div>
                          <div className="text-sm font-semibold">Cart Discount Thresholds</div>
                          <div className="text-xs text-muted-foreground">
                            Set minimum order amounts (৳) and percentage discounts (%) automatically applied on this page.
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={draft.hasTieredDiscount}
                        onCheckedChange={(checked) =>
                          setDraft((prev) => ({
                            ...prev,
                            hasTieredDiscount: checked,
                            discountTiers:
                              checked && (!prev.discountTiers || prev.discountTiers.length === 0)
                                ? [
                                    { minAmount: '400', discountPercent: '16' },
                                    { minAmount: '800', discountPercent: '24' },
                                    { minAmount: '1200', discountPercent: '32' },
                                  ]
                                : prev.discountTiers,
                          }))
                        }
                      />
                    </div>

                    {draft.hasTieredDiscount && (
                      <div className="mt-4 space-y-3">
                        <div className="grid grid-cols-12 gap-3 text-xs font-medium text-muted-foreground">
                          <div className="col-span-2">Tier</div>
                          <div className="col-span-4">Minimum Amount (৳)</div>
                          <div className="col-span-4">Discount (%)</div>
                          <div className="col-span-2 text-right">Action</div>
                        </div>

                        {draft.discountTiers.map((tier, idx) => (
                          <div key={idx} className="grid grid-cols-12 items-center gap-3">
                            <div className="col-span-2">
                              <Badge variant="secondary">Tier {idx + 1}</Badge>
                            </div>
                            <div className="col-span-4">
                              <Input
                                type="number"
                                min="0"
                                step="1"
                                value={tier.minAmount}
                                onChange={(e) => updateTier(idx, 'minAmount', e.target.value)}
                                placeholder="e.g. 400"
                              />
                            </div>
                            <div className="col-span-4">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                value={tier.discountPercent}
                                onChange={(e) => updateTier(idx, 'discountPercent', e.target.value)}
                                placeholder="e.g. 16"
                              />
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeTier(idx)}
                                disabled={draft.discountTiers.length <= 1}
                                aria-label="Remove tier"
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        ))}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                          <Button type="button" variant="outline" size="sm" onClick={addTier}>
                            <Plus className="mr-1.5 h-3.5 w-3.5" />
                            Add Threshold
                          </Button>

                          <div className="flex flex-wrap gap-1.5">
                            {draft.discountTiers
                              .filter((t) => Number(t.minAmount) > 0 && Number(t.discountPercent) > 0)
                              .sort((a, b) => Number(a.minAmount) - Number(b.minAmount))
                              .map((t, i) => (
                                <Badge key={i} variant="outline" className="text-xs tabular-nums">
                                  ৳{Number(t.minAmount).toLocaleString('en-IN')}+ → {t.discountPercent}% OFF
                                </Badge>
                              ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Page Name</label>
                      <Input
                        value={draft.name || ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Offer Landing"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Badge Text (Optional)</label>
                      <Input
                        value={draft.badgeText || ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, badgeText: e.target.value }))}
                        placeholder="Optional campaign badge"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Hero Title Override (Optional)</label>
                      <Input
                        value={draft.heroTitle || ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, heroTitle: e.target.value }))}
                        placeholder="Leave empty for default"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Hero Subtitle Override (Optional)</label>
                      <Input
                        value={draft.heroSubtitle || ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))}
                        placeholder="Leave empty for default"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-medium text-muted-foreground">Description / Internal Note</label>
                      <Input
                        value={draft.description || ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                        placeholder="Short note about this landing page"
                      />
                    </div>
                  </div>

                  <div className="hidden md:flex justify-end border-t pt-4">
                    <Button type="button" onClick={handleSave} disabled={saveMutation.isPending}>
                      <Save className="mr-2 h-4 w-4" />
                      {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {draft && (
        <MobileActionBar
          summary={
            <>
              <span className="font-medium text-foreground truncate">{draft.name}</span>
              <span className="font-mono text-[11px]">{draft.path}</span>
            </>
          }
        >
          <Button type="button" className="w-full text-xs" onClick={handleSave} disabled={saveMutation.isPending}>
            <Save className="mr-1.5 h-3.5 w-3.5" />
            {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </MobileActionBar>
      )}
    </div>
  );
};

export default LandingPagesSettings;
