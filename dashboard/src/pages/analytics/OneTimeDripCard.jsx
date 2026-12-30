import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useSitesData } from '@/pages/sites/useSitesData';
import {
  Play,
  Square,
  Timer,
  Send,
  Clock3,
  Layers,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fullTime } from './capiShared';
import DripSettingsPanel from './DripSettingsPanel';

const DEFAULT_FORM = {
  minLeadGapMin: '30',
  maxLeadGapMin: '120',
  minPurchaseDelayMin: '40',
  maxPurchaseDelayMin: '150',
  minOrganicGapSec: '45',
  maxOrganicGapSec: '180',
  minPvToVcSec: '60',
  maxPvToVcSec: '90',
  minVcToAtcSec: '30',
  maxVcToAtcSec: '90',
  minAtcToIcSec: '30',
  maxAtcToIcSec: '90',
  minIcToLeadSec: '20',
  maxIcToLeadSec: '60',
};

// Formats a scope key from the drip status payload into a readable button label
const formatScopeLabel = (key) => {
  if (!key) return '';
  if (key === 'all_completed_gte750_ratio') return 'All Delivered ≥750৳ (Ratio Mix)';
  if (key === 'all_completed_gt1000') return 'All Delivered >1000৳';
  if (key === 'sep_oct_1000plus_ssh') return 'Sep–Oct 1000+ (SSH26001)';
  if (key === 'completed_gte700_non_sst') return 'Completed ≥700৳ (Excl. Surokkha Store)';
  if (key === 'completed_gte1000_non_sst') return 'Completed ≥1000৳ (Excl. Surokkha Store)';
  return String(key)
    .replace(/_/g, ' ')
    .replace(/\bgte(\d+)/gi, '≥$1')
    .replace(/\bgt(\d+)/gi, '>$1')
    .replace(/\b\w/g, (c) => c.toUpperCase());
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

// Formats a short local wall-clock time string for a timestamp
const formatShortClock = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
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
  minOrganicGapSec: String(settings?.minOrganicGapSec ?? 45),
  maxOrganicGapSec: String(settings?.maxOrganicGapSec ?? 180),
  minPvToVcSec: String(settings?.minPvToVcSec ?? 60),
  maxPvToVcSec: String(settings?.maxPvToVcSec ?? 90),
  minVcToAtcSec: String(settings?.minVcToAtcSec ?? 30),
  maxVcToAtcSec: String(settings?.maxVcToAtcSec ?? 90),
  minAtcToIcSec: String(settings?.minAtcToIcSec ?? 30),
  maxAtcToIcSec: String(settings?.maxAtcToIcSec ?? 90),
  minIcToLeadSec: String(settings?.minIcToLeadSec ?? 20),
  maxIcToLeadSec: String(settings?.maxIcToLeadSec ?? 60),
});

// Converts controlled string form inputs into numeric API settings payload
const toSettingsPayload = (form) => ({
  minLeadGapMin: Number(form.minLeadGapMin),
  maxLeadGapMin: Number(form.maxLeadGapMin),
  minPurchaseDelayMin: Number(form.minPurchaseDelayMin),
  maxPurchaseDelayMin: Number(form.maxPurchaseDelayMin),
  minOrganicGapSec: Number(form.minOrganicGapSec),
  maxOrganicGapSec: Number(form.maxOrganicGapSec),
  minPvToVcSec: Number(form.minPvToVcSec),
  maxPvToVcSec: Number(form.maxPvToVcSec),
  minVcToAtcSec: Number(form.minVcToAtcSec),
  maxVcToAtcSec: Number(form.maxVcToAtcSec),
  minAtcToIcSec: Number(form.minAtcToIcSec),
  maxAtcToIcSec: Number(form.maxAtcToIcSec),
  minIcToLeadSec: Number(form.minIcToLeadSec),
  maxIcToLeadSec: Number(form.maxIcToLeadSec),
});

// Displays live one-time CAPI drip counters, controls, purchase queue, catalog product tweak, and gap settings
const OneTimeDripCard = ({ target = '', site = null, showSettings = false }) => {
  const { sites } = useSitesData();
  const activeSite = useMemo(
    () => site || sites.find((s) => s.slug === target) || sites[0] || null,
    [site, sites, target]
  );
  const normalizedTarget = target || activeSite?.slug || '';
  const cardTitle = activeSite
    ? `${activeSite.domain || activeSite.name || activeSite.slug} One-Time Drip`
    : 'One-Time Drip';
  const queryClient = useQueryClient();
  const [scope, setScope] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [form, setForm] = useState(DEFAULT_FORM);
  const [selectedDids, setSelectedDids] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const queryKey = ['capi-one-time-drip', normalizedTarget];

  useEffect(() => {
    setScope('');
    setActiveTab('overview');
    setDirty(false);
    setSavedNotice(false);
  }, [normalizedTarget]);

  const statusQuery = useQuery({
    queryKey,
    enabled: Boolean(normalizedTarget),
    queryFn: async () =>
      (await apiClient.get(`/api/v1/capi-events/one-time-drip/status?target=${normalizedTarget}`)).data?.data,
    refetchInterval: (q) => (q.state.data?.status === 'running' ? 5 * 1000 : 15 * 1000),
  });

  const data = statusQuery.data;
  const scopeOptions = useMemo(() => {
    if (Array.isArray(data?.scopes) && data.scopes.length > 0) return data.scopes;
    const entries = Object.entries(data?.availableCounts || {});
    return entries.map(([id, count]) => ({
      id,
      label: formatScopeLabel(id),
      count,
    }));
  }, [data?.scopes, data?.availableCounts]);

  useEffect(() => {
    if (scopeOptions.length > 0 && (!scope || !scopeOptions.some((opt) => opt.id === scope))) {
      setScope(data?.defaultScope || scopeOptions[0].id);
    }
  }, [scopeOptions, scope, data?.defaultScope]);
  const settings = data?.settings || {
    minLeadGapMin: 30,
    maxLeadGapMin: 120,
    minPurchaseDelayMin: 40,
    maxPurchaseDelayMin: 150,
    minOrganicGapSec: 45,
    maxOrganicGapSec: 180,
    minPvToVcSec: 60,
    maxPvToVcSec: 90,
    minVcToAtcSec: 30,
    maxVcToAtcSec: 90,
    minAtcToIcSec: 30,
    maxAtcToIcSec: 90,
    minIcToLeadSec: 20,
    maxIcToLeadSec: 60,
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

  const startMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/api/v1/capi-events/one-time-drip/start', {
          target: normalizedTarget,
          scope,
          settings: toSettingsPayload(form),
          ...(catalogProducts.length > 0 || selectedDids.length > 0 ? { selectedProductDids: selectedDids } : {}),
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
          ...(catalogProducts.length > 0 || selectedDids.length > 0 ? { selectedProductDids: selectedDids } : {}),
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
  const upcomingQueue = Array.isArray(data?.upcomingQueueItems) && data.upcomingQueueItems.length > 0
    ? data.upcomingQueueItems
    : (Array.isArray(data?.upcomingQueue) ? data.upcomingQueue.map((orderNumber) => ({ orderNumber, outboundOrderNumber: orderNumber })) : []);
  const lastLeadAt = data?.lastLeadSentAt || (data?.lastSentEvent === 'Lead' ? data?.lastSentAt : null);
  const lastPurchaseAt = data?.lastPurchaseSentAt || (data?.lastSentEvent === 'Purchase' ? data?.lastSentAt : null);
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
                <CardTitle className="text-base">{cardTitle}</CardTitle>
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
                {catalogProducts.length > 0 && (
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

              {isIdle && scopeOptions.length > 0 && (
                <div className="flex rounded-md border bg-muted/30 p-0.5 text-xs">
                  {scopeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScope(opt.id)}
                      className={`rounded px-2.5 py-1 font-medium transition ${
                        scope === opt.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label} ({data?.availableCounts?.[opt.id] ?? opt.count ?? 0})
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
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/15">
                <div className="border-b px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                  Pending Purchases ({pendingPurchases.length})
                </div>
                {pendingPurchases.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    No purchases waiting in queue right now.
                  </p>
                ) : (
                  <div className="divide-y">
                    {pendingPurchases.map((item, idx) => (
                      <div key={`${item.orderNumber}-${idx}`} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-muted-foreground">#{idx + 1}</span>
                          <span className="font-semibold text-foreground">{item.outboundOrderNumber || item.orderNumber}</span>
                          {item.outboundOrderNumber && item.outboundOrderNumber !== item.orderNumber && (
                            <span className="font-mono text-[11px] text-muted-foreground">({item.orderNumber})</span>
                          )}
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

              {upcomingQueue.length > 0 && (
                <div className="rounded-lg border bg-muted/15">
                  <div className="border-b px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Next Leads in Queue ({leadsRemaining} remaining)
                  </div>
                  <div className="divide-y">
                    {upcomingQueue.map((item, idx) => (
                      <div key={`${item.orderNumber}-${idx}`} className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-muted-foreground">#{(data?.cursor ?? 0) + idx + 1}</span>
                          <span className="font-semibold text-foreground">{item.outboundOrderNumber || item.orderNumber}</span>
                          {item.outboundOrderNumber && item.outboundOrderNumber !== item.orderNumber && (
                            <span className="font-mono text-[11px] text-muted-foreground">({item.orderNumber})</span>
                          )}
                          <Badge variant="outline" className="border-emerald-500/35 bg-emerald-500/10 text-[10px] text-emerald-400">
                            {idx === 0 ? 'Next Lead' : 'Queued'}
                          </Badge>
                        </div>
                        <span className="font-mono text-muted-foreground">
                          {idx === 0 && isRunning && data?.nextLeadAt ? `${formatCountdown(data.nextLeadAt, nowMs)} (${formatShortClock(data.nextLeadAt)})` : 'Waiting'}
                        </span>
                      </div>
                    ))}
                  </div>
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
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="font-medium text-foreground">Next Lead:</span>
                    <span className="font-mono font-semibold text-emerald-400">
                      {isRunning && data?.nextLeadAt
                        ? `${formatCountdown(data.nextLeadAt, nowMs)} (${formatShortClock(data.nextLeadAt)})`
                        : isStopped ? 'Paused' : '—'}
                    </span>
                    {(data?.nextOutboundOrderNumber || data?.nextOrderNumber) && (
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                        {data?.nextOutboundOrderNumber || data?.nextOrderNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span>Last:</span>
                    <span className="font-medium text-foreground" title={lastLeadAt ? fullTime(lastLeadAt) : ''}>
                      {lastLeadAt ? `${formatRelativeAgo(lastLeadAt, nowMs)} (${formatShortClock(lastLeadAt)})` : 'Not sent yet'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/20 bg-sky-500/[0.04] px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5 text-sky-400" />
                    <span className="font-medium text-foreground">Next Purchase:</span>
                    <span className="font-mono font-semibold text-sky-400">
                      {isRunning && data?.nextPurchaseAt
                        ? `${formatCountdown(data.nextPurchaseAt, nowMs)} (${formatShortClock(data.nextPurchaseAt)})`
                        : isStopped && purchasesPending > 0 ? 'Paused' : '—'}
                    </span>
                    {(pendingPurchases[0]?.outboundOrderNumber || pendingPurchases[0]?.orderNumber) && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[11px] text-sky-300">
                        {pendingPurchases[0]?.outboundOrderNumber || pendingPurchases[0]?.orderNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span>Last:</span>
                    <span className="font-medium text-foreground" title={lastPurchaseAt ? fullTime(lastPurchaseAt) : ''}>
                      {lastPurchaseAt ? `${formatRelativeAgo(lastPurchaseAt, nowMs)} (${formatShortClock(lastPurchaseAt)})` : 'Not sent yet'}
                    </span>
                  </div>
                </div>
              </div>

              {Boolean(data?.organicStats) && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-violet-500/20 bg-violet-500/[0.04] px-3.5 py-2 text-xs">
                  <span className="font-semibold text-violet-400">
                    Organic & Funnel
                    {data?.lastSentOrder ? ` · Last: ${data.lastSentOrder} (${data.lastSentEvent})` : ''}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                    <span>
                      PV:{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {data?.organicStats?.pageViewsSent ?? 0}
                      </span>
                    </span>
                    <span>
                      VC:{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {data?.organicStats?.viewContentsSent ?? 0}
                      </span>
                    </span>
                    <span>
                      ATC:{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {data?.organicStats?.addToCartsSent ?? 0}
                      </span>
                    </span>
                    <span>
                      Steps:{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {data?.pendingStepsCount ?? 0}
                      </span>
                      {isRunning && data?.nextStep ? (
                        <span className="ml-1 font-mono text-amber-400">
                          ({data.nextStep.step} {data.nextStep.orderNumber} in {formatCountdown(data.nextStep.fireAt, nowMs)})
                        </span>
                      ) : null}
                    </span>
                    <span>
                      Next Organic:{' '}
                      <span className="font-mono font-semibold text-violet-400">
                        {isRunning && data?.nextOrganicAt ? formatCountdown(data.nextOrganicAt, nowMs) : '—'}
                      </span>
                    </span>
                  </div>
                </div>
              )}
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
        <DripSettingsPanel
          target={normalizedTarget}
          form={form}
          settings={settings}
          onFieldChange={handleFieldChange}
          onSubmit={handleSaveSettings}
          isSaving={saveSettingsMutation.isPending}
          savedNotice={savedNotice}
          catalogProducts={catalogProducts}
          selectedDids={selectedDids}
          onToggleProductDid={toggleProductDid}
          onClearSelectedDids={() => {
            setSelectedDids([]);
            setDirty(true);
          }}
        />
      )}
    </div>
  );
};

export default OneTimeDripCard;
