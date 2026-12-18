import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import {
  Play,
  Square,
  Timer,
  Send,
  Clock3,
  Layers,
  CheckCircle2,
  AlertCircle,
  Save,
  SlidersHorizontal,
  Package,
  Search,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fullTime } from './capiShared';

const DEFAULT_FORM = {
  minLeadGapMin: '30',
  maxLeadGapMin: '120',
  minPurchaseDelayMin: '40',
  maxPurchaseDelayMin: '150',
};

const TARGET_META = {
  shop: {
    title: 'One-Time Mid-Range Drip (Shop Pixel)',
    defaultScope: 'unsent_43',
    scopes: [
      { id: 'unsent_43', label: 'Unsent', fallback: 43 },
      { id: 'all_75', label: 'All 500–799', fallback: 75 },
    ],
  },
  store: {
    title: 'PlexiviaStore One-Time Drip (plexivia.online)',
    defaultScope: 'mixed_gte500',
    scopes: [
      { id: 'mixed_gte500', label: 'Mixed ≥500', fallback: 209 },
      { id: 'high_gte800', label: 'High ≥800', fallback: 132 },
      { id: 'high_gt1000', label: 'High >1000', fallback: 106 },
    ],
  },
};

// Formats a past timestamp as relative minutes, hours-minutes, or days ago without full date/time
const formatRelativeAgo = (isoDate, nowMs) => {
  if (!isoDate) return 'Not sent yet';
  const diffMin = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs < 24) return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? '1 day ago' : `${days} days ago`;
};

// Formats remaining time until a future ISO timestamp as human-readable minutes and seconds
const formatCountdown = (isoDate, nowMs) => {
  if (!isoDate) return '—';
  const diffSec = Math.max(0, Math.floor((new Date(isoDate).getTime() - nowMs) / 1000));
  if (diffSec === 0) return 'Firing now...';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
};

// Returns badge styling classes based on the one-time drip lifecycle status
const statusBadgeStyle = (status) => {
  if (status === 'running') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400';
  if (status === 'completed') return 'border-sky-500/40 bg-sky-500/15 text-sky-400';
  if (status === 'stopped') return 'border-amber-500/40 bg-amber-500/15 text-amber-400';
  return 'border-muted-foreground/30 bg-muted/40 text-muted-foreground';
};

// Converts server settings object into controlled string form inputs
const toFormValues = (settings) => ({
  minLeadGapMin: String(settings?.minLeadGapMin ?? 30),
  maxLeadGapMin: String(settings?.maxLeadGapMin ?? 120),
  minPurchaseDelayMin: String(settings?.minPurchaseDelayMin ?? 40),
  maxPurchaseDelayMin: String(settings?.maxPurchaseDelayMin ?? 150),
});

// Converts controlled string form inputs into numeric API settings payload
const toSettingsPayload = (form) => ({
  minLeadGapMin: Number(form.minLeadGapMin),
  maxLeadGapMin: Number(form.maxLeadGapMin),
  minPurchaseDelayMin: Number(form.minPurchaseDelayMin),
  maxPurchaseDelayMin: Number(form.maxPurchaseDelayMin),
});

// Displays live one-time CAPI drip counters, controls, purchase queue, catalog product tweak, and gap settings
const OneTimeDripCard = ({ target = 'shop', showSettings = false }) => {
  const normalizedTarget = target === 'store' ? 'store' : 'shop';
  const meta = TARGET_META[normalizedTarget];
  const queryClient = useQueryClient();
  const [scope, setScope] = useState(meta.defaultScope);
  const [activeTab, setActiveTab] = useState('overview');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [form, setForm] = useState(DEFAULT_FORM);
  const [selectedDids, setSelectedDids] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [dirty, setDirty] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const queryKey = ['capi-one-time-drip', normalizedTarget];

  useEffect(() => {
    setScope(meta.defaultScope);
    setActiveTab('overview');
    setDirty(false);
    setSavedNotice(false);
    setProductSearch('');
  }, [normalizedTarget, meta.defaultScope]);

  const statusQuery = useQuery({
    queryKey,
    queryFn: async () =>
      (await apiClient.get(`/api/v1/capi-events/one-time-drip/status?target=${normalizedTarget}`)).data?.data,
    refetchInterval: 15 * 1000,
  });

  const data = statusQuery.data;
  const settings = data?.settings || {
    minLeadGapMin: 30,
    maxLeadGapMin: 120,
    minPurchaseDelayMin: 40,
    maxPurchaseDelayMin: 150,
  };
  const catalogProducts = Array.isArray(data?.catalogProducts) ? data.catalogProducts : [];
  const isRunning = data?.status === 'running';
  const isStopped = data?.status === 'stopped';
  const isIdle = !data || data.status === 'idle';

  useEffect(() => {
    if (!dirty && data) {
      if (data.settings) setForm(toFormValues(data.settings));
      if (Array.isArray(data.selectedProductDids)) setSelectedDids(data.selectedProductDids);
    }
  }, [data, dirty]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return catalogProducts;
    return catalogProducts.filter(
      (p) => p.name.toLowerCase().includes(q) || p.did.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [catalogProducts, productSearch]);

  const startMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/api/v1/capi-events/one-time-drip/start', {
          target: normalizedTarget,
          scope,
          settings: toSettingsPayload(form),
          ...(normalizedTarget === 'store' ? { selectedProductDids: selectedDids } : {}),
        })
      ).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(queryKey, next);
      queryClient.invalidateQueries({ queryKey: ['capi-report'] });
      setDirty(false);
    },
  });

  const stopMutation = useMutation({
    mutationFn: async () =>
      (await apiClient.post('/api/v1/capi-events/one-time-drip/stop', { target: normalizedTarget })).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(queryKey, next);
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.patch('/api/v1/capi-events/one-time-drip/settings', {
          target: normalizedTarget,
          ...toSettingsPayload(form),
          ...(normalizedTarget === 'store' ? { selectedProductDids: selectedDids } : {}),
        })
      ).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(queryKey, next);
      setForm(toFormValues(next?.settings));
      if (Array.isArray(next?.selectedProductDids)) setSelectedDids(next.selectedProductDids);
      setDirty(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    },
  });

  // Updates a single gap setting input field and marks the form dirty
  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSavedNotice(false);
  };

  // Toggles a catalog product DID inside the selected tweak list
  const toggleProductDid = (did) => {
    setSelectedDids((prev) => (prev.includes(did) ? prev.filter((id) => id !== did) : [...prev, did]));
    setDirty(true);
    setSavedNotice(false);
  };

  // Submits updated lead/purchase gap settings and catalog product selection to the backend
  const handleSaveSettings = (event) => {
    event.preventDefault();
    saveSettingsMutation.mutate();
  };

  const activeTotal = isIdle
    ? (data?.availableCounts?.[scope] ?? data?.total ?? 0)
    : (data?.total ?? 0);
  const leadsSent = data?.leadsSent ?? 0;
  const leadsRemaining = isIdle ? activeTotal : (data?.leadsRemaining ?? 0);
  const purchasesSent = data?.purchasesSent ?? 0;
  const purchasesPending = data?.purchasesPending ?? 0;
  const pendingPurchases = Array.isArray(data?.pendingPurchases) ? data.pendingPurchases : [];
  const canResume = isStopped && (leadsRemaining > 0 || purchasesPending > 0);
  const activeError =
    saveSettingsMutation.error?.response?.data?.message ||
    saveSettingsMutation.error?.message ||
    startMutation.error?.response?.data?.message ||
    startMutation.error?.message ||
    data?.lastError;

  return (
    <div className="space-y-4">
      <Card className="border-primary/25 bg-card">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base">{meta.title}</CardTitle>
                <Badge variant="outline" className={`text-[11px] uppercase tracking-wider ${statusBadgeStyle(data?.status)}`}>
                  {data?.status || 'idle'}
                </Badge>
                {data?.pixelId && (
                  <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                    Pixel {data.pixelId}
                  </Badge>
                )}
              </div>
              <CardDescription>
                Fires each Lead at a random {settings.minLeadGapMin}–{settings.maxLeadGapMin} min gap, followed by its Purchase {settings.minPurchaseDelayMin}–{settings.maxPurchaseDelayMin} min later.
                {normalizedTarget === 'store' && (
                  <span className="ml-1 text-foreground/80">
                    {selectedDids.length > 0
                      ? `Mapped to ${selectedDids.length} selected catalog product(s).`
                      : `Auto-matched across ${catalogProducts.length} active catalog products.`}
                  </span>
                )}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md border bg-muted/30 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`rounded px-2.5 py-1 font-medium transition ${
                    activeTab === 'overview' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('queue')}
                  className={`rounded px-2.5 py-1 font-medium transition ${
                    activeTab === 'queue' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Purchase Queue ({purchasesPending})
                </button>
              </div>

              {isIdle && (
                <div className="flex rounded-md border bg-muted/30 p-0.5 text-xs">
                  {meta.scopes.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScope(opt.id)}
                      className={`rounded px-2.5 py-1 font-medium transition ${
                        scope === opt.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label} ({data?.availableCounts?.[opt.id] ?? opt.fallback})
                    </button>
                  ))}
                </div>
              )}

              {(isIdle || canResume) && (
                <Button
                  size="sm"
                  onClick={() => startMutation.mutate()}
                  disabled={startMutation.isPending || (isIdle && activeTotal === 0)}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {startMutation.isPending ? 'Starting...' : canResume ? 'Resume Drip' : 'Start One-Time'}
                </Button>
              )}

              {isRunning && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => stopMutation.mutate()}
                  disabled={stopMutation.isPending}
                >
                  <Square className="mr-1.5 h-3.5 w-3.5" />
                  {stopMutation.isPending ? 'Stopping...' : 'Stop'}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {activeTab === 'queue' ? (
            <div className="rounded-lg border bg-muted/15">
              {pendingPurchases.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No purchases waiting in queue right now.
                </p>
              ) : (
                <div className="divide-y">
                  {pendingPurchases.map((item, idx) => (
                    <div key={`${item.orderNumber}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-muted-foreground">#{idx + 1}</span>
                        <span className="font-semibold text-foreground">{item.orderNumber}</span>
                        <Badge variant="outline" className="border-sky-500/35 bg-sky-500/10 text-[10px] text-sky-400">
                          Purchase
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground" title={fullTime(item.fireAt)}>
                          {fullTime(item.fireAt)}
                        </span>
                        <span className="font-mono font-semibold text-sky-400">
                          {formatCountdown(item.fireAt, nowMs)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border bg-muted/20 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Total Queue</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{activeTotal}</p>
                </div>

                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                    <Send className="h-3.5 w-3.5" />
                    <span>Leads Sent</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">{leadsSent}</p>
                </div>

                <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-amber-400">
                    <Clock3 className="h-3.5 w-3.5" />
                    <span>Leads Remaining</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-400">{leadsRemaining}</p>
                </div>

                <div className="rounded-lg border border-sky-500/25 bg-sky-500/[0.06] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-sky-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Purchases Sent</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-sky-400">
                    {purchasesSent}
                    {purchasesPending > 0 && (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        ({purchasesPending} queued)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-medium text-foreground">Next Lead in:</span>
                    <span className="font-mono font-semibold text-emerald-400">
                      {isRunning && data?.nextLeadAt ? formatCountdown(data.nextLeadAt, nowMs) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span>Last sent:</span>
                    <span className="font-medium text-foreground">
                      {formatRelativeAgo(
                        data?.lastLeadSentAt || (data?.lastSentEvent === 'Lead' ? data?.lastSentAt : null),
                        nowMs,
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/20 bg-sky-500/[0.04] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-medium text-foreground">Next Purchase in:</span>
                    <span className="font-mono font-semibold text-sky-400">
                      {isRunning && data?.nextPurchaseAt ? formatCountdown(data.nextPurchaseAt, nowMs) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span>Last sent:</span>
                    <span className="font-medium text-foreground">
                      {formatRelativeAgo(
                        data?.lastPurchaseSentAt || (data?.lastSentEvent === 'Purchase' ? data?.lastSentAt : null),
                        nowMs,
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeError && (
            <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{activeError}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {showSettings && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Drip Timing &amp; Catalog Settings</CardTitle>
                </div>
                <CardDescription>
                  Random gap ranges in minutes. Saving while running updates the next scheduled Lead immediately if outside the new range.
                </CardDescription>
              </div>
              {savedNotice && (
                <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
                  Saved
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.03] p-4 space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-emerald-400">Lead Gap (Minutes)</p>
                    <p className="text-xs text-muted-foreground">Random interval between consecutive Lead fires.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`minLeadGapMin-${normalizedTarget}`} className="text-xs">Min (min)</Label>
                      <Input
                        id={`minLeadGapMin-${normalizedTarget}`}
                        type="number"
                        min={1}
                        max={1440}
                        required
                        value={form.minLeadGapMin}
                        onChange={(e) => handleFieldChange('minLeadGapMin', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`maxLeadGapMin-${normalizedTarget}`} className="text-xs">Max (min)</Label>
                      <Input
                        id={`maxLeadGapMin-${normalizedTarget}`}
                        type="number"
                        min={1}
                        max={1440}
                        required
                        value={form.maxLeadGapMin}
                        onChange={(e) => handleFieldChange('maxLeadGapMin', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.03] p-4 space-y-3">
                  <div>
                    <p className="text-sm font-semibold text-sky-400">Purchase Gap After Lead (Minutes)</p>
                    <p className="text-xs text-muted-foreground">Random delay after each Lead before firing its Purchase.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`minPurchaseDelayMin-${normalizedTarget}`} className="text-xs">Min (min)</Label>
                      <Input
                        id={`minPurchaseDelayMin-${normalizedTarget}`}
                        type="number"
                        min={1}
                        max={1440}
                        required
                        value={form.minPurchaseDelayMin}
                        onChange={(e) => handleFieldChange('minPurchaseDelayMin', e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`maxPurchaseDelayMin-${normalizedTarget}`} className="text-xs">Max (min)</Label>
                      <Input
                        id={`maxPurchaseDelayMin-${normalizedTarget}`}
                        type="number"
                        min={1}
                        max={1440}
                        required
                        value={form.maxPurchaseDelayMin}
                        onChange={(e) => handleFieldChange('maxPurchaseDelayMin', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {normalizedTarget === 'store' && (
                <div className="rounded-lg border bg-muted/15 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-sm font-semibold">
                        <Package className="h-4 w-4 text-primary" />
                        <span>Catalog Product Mapping (plexi_products)</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Leave empty to auto-match across all active products, or select specific products to tweak content_ids &amp; URLs onto.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {selectedDids.length > 0 ? `${selectedDids.length} selected` : 'Auto-match all'}
                      </Badge>
                      {selectedDids.length > 0 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedDids([]);
                            setDirty(true);
                          }}
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter plexi_products by name or DID..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>

                  <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((p) => {
                      const active = selectedDids.includes(p.did);
                      return (
                        <button
                          key={p.did}
                          type="button"
                          onClick={() => toggleProductDid(p.did)}
                          className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? 'border-primary bg-primary/15 text-foreground'
                              : 'border-border/60 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
                          }`}
                        >
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="shrink-0 font-mono text-[11px] opacity-80">৳{p.price}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  Active defaults: Lead {settings.minLeadGapMin}–{settings.maxLeadGapMin}m · Purchase {settings.minPurchaseDelayMin}–{settings.maxPurchaseDelayMin}m
                </p>
                <Button type="submit" size="sm" disabled={saveSettingsMutation.isPending}>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  {saveSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default OneTimeDripCard;
