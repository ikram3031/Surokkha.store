import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Edit3,
  ListChecks,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Smartphone,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

import { apiClient } from '@/lib/api-client';
import { useSitesData } from '@/pages/sites/useSitesData';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

// Formats a timestamp into a short local clock string
const formatClock = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

// Formats a past timestamp as relative minutes, hours, or days ago
const formatRelativeAgo = (iso, nowMs) => {
  if (!iso) return 'Never';
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h ${diffMin % 60}m ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

// Formats remaining time until a future ISO timestamp as countdown text
const formatCountdown = (iso, nowMs) => {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.floor((new Date(iso).getTime() - nowMs) / 1000));
  if (diffSec === 0) return 'Sending now...';
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
};

// Returns Tailwind badge classes for a campaign status
const campaignBadgeClass = (status) => {
  if (status === 'running') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400';
  if (status === 'paused') return 'border-amber-500/40 bg-amber-500/15 text-amber-400';
  if (status === 'completed') return 'border-sky-500/40 bg-sky-500/15 text-sky-400';
  return 'border-border bg-muted text-muted-foreground';
};

// Returns Tailwind badge classes for a recipient delivery status
const recipientBadgeClass = (status) => {
  if (status === 'sent') return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400';
  if (status === 'processing') return 'border-sky-500/40 bg-sky-500/15 text-sky-400';
  if (status === 'failed') return 'border-rose-500/40 bg-rose-500/15 text-rose-400';
  return 'border-amber-500/35 bg-amber-500/10 text-amber-400';
};

// Renders the WhatsApp Marketing Campaigns workspace with pool builder and live timers
const MarketingCampaignsPage = () => {
  const queryClient = useQueryClient();
  const { sites } = useSitesData();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [mode, setMode] = useState('list');
  const [editingId, setEditingId] = useState('');
  const [detailId, setDetailId] = useState('');
  const [detailStatusFilter, setDetailStatusFilter] = useState('');
  const [detailPage, setDetailPage] = useState(1);

  const [form, setForm] = useState({
    name: '',
    siteKey: 'all',
    messageTemplate: 'আসসালামু আলাইকুম {{name}}, ',
    minGapSec: '25',
    maxGapSec: '55',
  });

  const [poolSource, setPoolSource] = useState('completed');
  const [poolSearch, setPoolSearch] = useState('');
  const [poolSite, setPoolSite] = useState('');
  const [rangeLimit, setRangeLimit] = useState('50');
  const [selectedMap, setSelectedMap] = useState(() => new Map());

  const campaignsQuery = useQuery({
    queryKey: ['wa-marketing-campaigns'],
    queryFn: async () => (await apiClient.get('/api/v1/whatsapp/campaigns')).data?.data,
    refetchInterval: (q) => {
      const list = q.state.data?.campaigns || [];
      return list.some((c) => c.status === 'running') ? 4000 : 15000;
    },
  });

  const detailQuery = useQuery({
    queryKey: ['wa-marketing-campaign-detail', detailId, detailStatusFilter, detailPage],
    enabled: mode === 'detail' && Boolean(detailId),
    queryFn: async () =>
      (
        await apiClient.get(`/api/v1/whatsapp/campaigns/${detailId}`, {
          params: {
            ...(detailStatusFilter ? { status: detailStatusFilter } : {}),
            page: detailPage,
            limit: 50,
          },
        })
      ).data?.data,
    refetchInterval: (q) => (q.state.data?.campaign?.status === 'running' ? 4000 : 15000),
  });

  const poolQuery = useQuery({
    queryKey: ['wa-marketing-pool', poolSource, poolSite, poolSearch],
    enabled: mode === 'editor',
    queryFn: async () =>
      (
        await apiClient.get('/api/v1/whatsapp/marketing-recipients', {
          params: {
            source: poolSource,
            ...(poolSite ? { siteKey: poolSite } : {}),
            ...(poolSearch.trim() ? { search: poolSearch.trim() } : {}),
            skip: 0,
            limit: 300,
          },
        })
      ).data?.data,
  });

  const campaigns = useMemo(() => campaignsQuery.data?.campaigns || [], [campaignsQuery.data]);
  const waInfo = campaignsQuery.data?.whatsapp || { status: 'disconnected', connectedPhone: '' };
  const isWaConnected = waInfo.status === 'connected';
  const anyRunning = campaigns.some((c) => c.status === 'running');

  useEffect(() => {
    if (!anyRunning && mode !== 'detail') return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [anyRunning, mode]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['wa-marketing-campaigns'] });
    if (detailId) queryClient.invalidateQueries({ queryKey: ['wa-marketing-campaign-detail', detailId] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const recipients = Array.from(selectedMap.values());
      if (editingId) {
        return (
          await apiClient.patch(`/api/v1/whatsapp/campaigns/${editingId}`, {
            name: form.name,
            siteKey: form.siteKey,
            messageTemplate: form.messageTemplate,
            minGapSec: Number(form.minGapSec) || 25,
            maxGapSec: Number(form.maxGapSec) || 55,
            addRecipients: recipients,
          })
        ).data?.data;
      }
      return (
        await apiClient.post('/api/v1/whatsapp/campaigns', {
          name: form.name,
          siteKey: form.siteKey,
          messageTemplate: form.messageTemplate,
          minGapSec: Number(form.minGapSec) || 25,
          maxGapSec: Number(form.maxGapSec) || 55,
          recipients,
        })
      ).data?.data;
    },
    onSuccess: () => {
      toast.success(editingId ? 'Campaign updated (already-sent recipients preserved).' : 'Campaign created.');
      invalidateAll();
      setMode('list');
      setEditingId('');
      setSelectedMap(new Map());
    },
    onError: (err) => toast.error(err?.response?.data?.message || err?.message || 'Failed to save campaign.'),
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }) => {
      if (action === 'delete') {
        return (await apiClient.delete(`/api/v1/whatsapp/campaigns/${id}`)).data?.data;
      }
      return (await apiClient.post(`/api/v1/whatsapp/campaigns/${id}/${action}`)).data?.data;
    },
    onSuccess: (_data, vars) => {
      const labels = {
        start: 'Campaign started / resumed.',
        pause: 'Campaign paused.',
        'retry-failed': 'Failed recipients queued for retry.',
        delete: 'Campaign deleted.',
      };
      toast.success(labels[vars.action] || 'Updated.');
      invalidateAll();
    },
    onError: (err) => toast.error(err?.response?.data?.message || err?.message || 'Action failed.'),
  });

  // Opens the editor for creating a brand-new campaign
  const openNewCampaign = () => {
    setEditingId('');
    setForm({
      name: '',
      siteKey: 'all',
      messageTemplate: 'আসসালামু আলাইকুম {{name}}, ',
      minGapSec: '25',
      maxGapSec: '55',
    });
    setSelectedMap(new Map());
    setMode('editor');
  };

  // Opens the editor for an existing campaign while preserving sent recipients
  const openEditCampaign = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      siteKey: c.siteKey || 'all',
      messageTemplate: c.messageTemplate || '',
      minGapSec: String(c.minGapSec ?? 25),
      maxGapSec: String(c.maxGapSec ?? 55),
    });
    setSelectedMap(new Map());
    setMode('editor');
  };

  // Toggles one recipient row inside the campaign pool builder
  const toggleRecipient = (row) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(row.key)) next.delete(row.key);
      else next.set(row.key, row);
      return next;
    });
  };

  const poolItems = Array.isArray(poolQuery.data) ? poolQuery.data : poolQuery.data?.items || [];

  // Selects the first N loaded recipients (optionally only those never messaged)
  const selectFirstN = (onlyNeverMessaged = false) => {
    const count = Math.max(1, Number(rangeLimit) || 50);
    const filtered = onlyNeverMessaged ? poolItems.filter((r) => !r.marketingSentAt) : poolItems;
    setSelectedMap((prev) => {
      const next = new Map(prev);
      filtered.slice(0, count).forEach((r) => next.set(r.key, r));
      return next;
    });
  };
  const detailCampaign = detailQuery.data?.campaign || null;
  const detailRecipients = detailQuery.data?.recipients || [];
  const detailPagination = detailQuery.data?.pagination || { page: 1, totalPages: 1, total: 0 };

  if (mode === 'editor') {
    return (
      <div className="space-y-5">
        <PageHeader
          back={() => setMode('list')}
          title={editingId ? 'Edit Campaign & Add Recipients' : 'New Marketing Campaign'}
          description="Each user in a campaign receives the message only once, even if paused, edited, or resumed with a new WhatsApp number."
          actions={
            <Button
              type="button"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={!isWaConnected || saveMutation.isPending || !form.name.trim() || !form.messageTemplate.trim() || (!editingId && selectedMap.size === 0)}
              title={!isWaConnected ? 'Connect WhatsApp first to create or save a campaign' : undefined}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {saveMutation.isPending ? 'Saving...' : editingId ? `Save & Append (${selectedMap.size})` : `Create Campaign (${selectedMap.size})`}
            </Button>
          }
        />

        {!isWaConnected && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-destructive">WhatsApp is disconnected</p>
                <p className="text-muted-foreground">
                  Creating or starting a campaign is disabled until a WhatsApp sender is connected.
                </p>
              </div>
            </div>
            <Button type="button" size="sm" nativeButton={false} render={<Link to="/dashboard/tools/whatsapp" />}>
              Connect WhatsApp
            </Button>
          </div>
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Campaign Settings & Message</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Campaign Name</label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. December Combo Offer - Batch 1"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Site Scope</label>
                  <Select value={form.siteKey} onValueChange={(v) => v && setForm((p) => ({ ...p, siteKey: v }))}>
                    <SelectTrigger className="h-9 w-full text-xs cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Sites</SelectItem>
                      {sites.map((s) => (
                        <SelectItem key={s.key || s.slug} value={s.key || s.slug}>{s.name || s.domain}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Min Gap (sec)</label>
                  <Input
                    type="number"
                    min={5}
                    max={3600}
                    value={form.minGapSec}
                    onChange={(e) => setForm((p) => ({ ...p, minGapSec: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Max Gap (sec)</label>
                  <Input
                    type="number"
                    min={5}
                    max={3600}
                    value={form.maxGapSec}
                    onChange={(e) => setForm((p) => ({ ...p, maxGapSec: e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Message (supports {'{{name}}'} and {'{{firstName}}'})</label>
              <Textarea
                rows={4}
                value={form.messageTemplate}
                onChange={(e) => setForm((p) => ({ ...p, messageTemplate: e.target.value }))}
                placeholder="Write your campaign message..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-sm">Select Recipient Pool ({selectedMap.size} selected)</CardTitle>
                <CardDescription>
                  Pick from Customers, Completed Orders, or Members. Last Marketing Sent shows who already received a message recently.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {['completed', 'customers', 'members'].map((src) => (
                  <Button
                    key={src}
                    type="button"
                    size="sm"
                    variant={poolSource === src ? 'default' : 'outline'}
                    onClick={() => setPoolSource(src)}
                  >
                    {src === 'completed' ? 'Completed Orders' : src === 'customers' ? 'Customers' : 'Members'}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={poolSearch}
                  onChange={(e) => setPoolSearch(e.target.value)}
                  placeholder="Search name, phone, or order #"
                  className="pl-8 text-xs"
                />
              </div>
              <Select value={poolSite || '__all__'} onValueChange={(v) => setPoolSite(v === '__all__' ? '' : v)}>
                <SelectTrigger className="h-9 w-[150px] text-xs cursor-pointer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All Sites</SelectItem>
                  {sites.map((s) => (
                    <SelectItem key={s.key || s.slug} value={s.key || s.slug}>{s.name || s.domain}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                min={1}
                max={300}
                value={rangeLimit}
                onChange={(e) => setRangeLimit(e.target.value)}
                className="w-20 text-xs"
              />
              <Button type="button" size="sm" variant="outline" onClick={() => selectFirstN(false)}>
                Select First {rangeLimit || 50}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => selectFirstN(true)}>
                Select Unmessaged ({rangeLimit || 50})
              </Button>
              {selectedMap.size > 0 && (
                <Button type="button" size="sm" variant="destructive" onClick={() => setSelectedMap(new Map())}>
                  Clear ({selectedMap.size})
                </Button>
              )}
            </div>

            <div className="max-h-[420px] overflow-y-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-muted/90 backdrop-blur">
                  <tr className="border-b">
                    <th className="w-10 px-3 py-2">#</th>
                    <th className="px-3 py-2">Customer / Phone</th>
                    <th className="px-3 py-2">Site / Orders</th>
                    <th className="px-3 py-2">Last Marketing Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {poolQuery.isLoading ? (
                    <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">Loading recipients...</td></tr>
                  ) : poolItems.length === 0 ? (
                    <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No recipients found.</td></tr>
                  ) : (
                    poolItems.map((row) => {
                      const checked = selectedMap.has(row.key);
                      return (
                        <tr
                          key={row.key}
                          onClick={() => toggleRecipient(row)}
                          className={`cursor-pointer hover:bg-muted/40 ${checked ? 'bg-primary/5' : ''}`}
                        >
                          <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                            <Checkbox checked={checked} onCheckedChange={() => toggleRecipient(row)} />
                          </td>
                          <td className="px-3 py-2">
                            <p className="font-medium text-foreground">{row.name}</p>
                            <p className="font-mono text-[11px] text-muted-foreground">{row.phone}</p>
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono uppercase text-[11px]">{row.siteKey || '—'}</span>
                            <span className="ml-2 text-muted-foreground">({row.totalOrders || 0} orders)</span>
                          </td>
                          <td className="px-3 py-2">
                            {row.marketingSentAt ? (
                              <div>
                                <Badge variant="outline" className="border-amber-500/35 bg-amber-500/10 text-[10px] text-amber-400">
                                  {formatRelativeAgo(row.marketingSentAt, nowMs)}
                                </Badge>
                                {row.marketingLastCampaignName && (
                                  <p className="mt-0.5 text-[11px] text-muted-foreground">{row.marketingLastCampaignName}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-emerald-400">Never</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (mode === 'detail' && detailCampaign) {
    return (
      <div className="space-y-5">
        <PageHeader
          back={() => setMode('list')}
          title={detailCampaign.name}
          badge={
            <Badge variant="outline" className={`uppercase text-[10px] ${campaignBadgeClass(detailCampaign.status)}`}>
              {detailCampaign.status}
            </Badge>
          }
          description={`Sent ${detailCampaign.sentCount} / ${detailCampaign.totalRecipients} · Pending ${detailCampaign.pendingCount} · Failed ${detailCampaign.failedCount}`}
          actions={
            <>
              {detailCampaign.status !== 'running' && detailCampaign.pendingCount > 0 && (
                <Button
                  size="sm"
                  disabled={!isWaConnected || actionMutation.isPending}
                  title={!isWaConnected ? 'Connect WhatsApp first to start or resume this campaign' : undefined}
                  onClick={() => actionMutation.mutate({ id: detailCampaign.id, action: 'start' })}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {detailCampaign.sentCount > 0 ? 'Resume' : 'Start'}
                </Button>
              )}
              {detailCampaign.status === 'running' && (
                <Button size="sm" variant="destructive" onClick={() => actionMutation.mutate({ id: detailCampaign.id, action: 'pause' })}>
                  <Pause className="mr-1.5 h-3.5 w-3.5" />
                  Pause
                </Button>
              )}
              {detailCampaign.failedCount > 0 && (
                <Button size="sm" variant="outline" onClick={() => actionMutation.mutate({ id: detailCampaign.id, action: 'retry-failed' })}>
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Retry Failed ({detailCampaign.failedCount})
                </Button>
              )}
            </>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card className="border-emerald-500/20 bg-emerald-500/[0.04]">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
              <div>
                <p className="text-muted-foreground">Last Sent</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {detailCampaign.lastSentAt
                    ? `${formatRelativeAgo(detailCampaign.lastSentAt, nowMs)} (${formatClock(detailCampaign.lastSentAt)})`
                    : 'Not sent yet'}
                </p>
              </div>
              {detailCampaign.lastRecipientName && (
                <div className="text-right">
                  <p className="font-medium text-foreground">{detailCampaign.lastRecipientName}</p>
                  <p className="font-mono text-muted-foreground">{detailCampaign.lastRecipientPhone}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-sky-500/20 bg-sky-500/[0.04]">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
              <div>
                <p className="text-muted-foreground">Next Send</p>
                <p className="mt-0.5 font-mono font-semibold text-sky-400">
                  {detailCampaign.status === 'running' && detailCampaign.nextSendAt
                    ? `${formatCountdown(detailCampaign.nextSendAt, nowMs)} (${formatClock(detailCampaign.nextSendAt)})`
                    : detailCampaign.status === 'paused' ? 'Paused' : '—'}
                </p>
              </div>
              {detailCampaign.nextRecipient ? (
                <div className="text-right">
                  <p className="font-medium text-foreground">{detailCampaign.nextRecipient.name}</p>
                  <p className="font-mono text-muted-foreground">{detailCampaign.nextRecipient.phone}</p>
                </div>
              ) : (
                <span className="text-muted-foreground">No pending recipient</span>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm">Recipients ({detailPagination.total})</CardTitle>
              <div className="flex flex-wrap gap-1.5">
                {['', 'pending', 'sent', 'failed'].map((st) => (
                  <Button
                    key={st || 'all'}
                    type="button"
                    size="sm"
                    variant={detailStatusFilter === st ? 'default' : 'outline'}
                    onClick={() => {
                      setDetailStatusFilter(st);
                      setDetailPage(1);
                    }}
                  >
                    {st ? st.toUpperCase() : 'ALL'}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="px-3 py-2">Recipient</th>
                    <th className="px-3 py-2">Source</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Sender WA</th>
                    <th className="px-3 py-2">Sent At / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {detailRecipients.map((r) => (
                    <tr key={r._id}>
                      <td className="px-3 py-2">
                        <p className="font-medium">{r.name}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{r.phone}</p>
                      </td>
                      <td className="px-3 py-2 uppercase text-[11px] text-muted-foreground">{r.source}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className={`text-[10px] uppercase ${recipientBadgeClass(r.status)}`}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]">{r.senderPhone || '—'}</td>
                      <td className="px-3 py-2 text-[11px]">
                        {r.sentAt ? `${formatRelativeAgo(r.sentAt, nowMs)} (${formatClock(r.sentAt)})` : r.lastError || 'Waiting'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        back={false}
        title="Marketing Campaigns"
        badge={
          <Badge variant="outline" className={isWaConnected ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' : 'border-destructive/40 bg-destructive/10 text-destructive'}>
            <Smartphone className="mr-1.5 h-3.5 w-3.5" />
            {isWaConnected ? `Active Sender: ${waInfo.connectedPhone || 'Connected'}` : 'WhatsApp Disconnected'}
          </Badge>
        }
        description="Create, monitor and manage WhatsApp campaigns from one place."
        actions={
          <>
            <Button type="button" size="lg" variant="secondary" onClick={() => campaignsQuery.refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={!isWaConnected}
              title={!isWaConnected ? 'Connect WhatsApp before creating a new campaign' : 'Create a new campaign'}
              onClick={openNewCampaign}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New Campaign
            </Button>
          </>
        }
      />

      {!isWaConnected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-destructive">WhatsApp sender is disconnected</p>
              <p className="text-muted-foreground">
                Connect a WhatsApp account in the Inbox to enable New Campaign, Create Campaign, and Start controls.
              </p>
            </div>
          </div>
          <Button type="button" size="sm" nativeButton={false} render={<Link to="/dashboard/tools/whatsapp" />}>
            Connect WhatsApp
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total campaigns', value: campaigns.length, note: 'Saved campaigns', tone: 'text-foreground' },
          { label: 'Messages sent', value: campaigns.reduce((sum, c) => sum + Number(c.sentCount || 0), 0), note: 'Across all campaigns', tone: 'text-foreground' },
          { label: 'Currently running', value: campaigns.filter((c) => c.status === 'running').length, note: 'Server workers active', tone: 'text-emerald-400' },
          { label: 'WhatsApp sender', value: waInfo.connectedPhone || 'Not connected', note: waInfo.status === 'connected' ? 'Connected' : 'Connect from Inbox', tone: waInfo.status === 'connected' ? 'text-foreground' : 'text-rose-400' },
        ].map((stat) => (
          <Card key={stat.label} className="border-border/80 shadow-sm">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium text-muted-foreground">{stat.label}</p>
              <p className={`mt-2 truncate text-xl font-bold tabular-nums ${stat.tone}`}>{stat.value}</p>
              <p className={`mt-1 text-[11px] ${stat.label === 'WhatsApp sender' && waInfo.status === 'connected' ? 'text-emerald-400' : 'text-muted-foreground'}`}>{stat.note}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No marketing campaigns yet. Click <strong>New Campaign</strong> to select a recipient pool and start sending.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
          {campaigns.map((c) => (
            <Card key={c.id} className="border-border/80 shadow-sm transition-colors hover:border-primary/30">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{c.name}</CardTitle>
                      <Badge variant="outline" className={`text-[10px] uppercase ${campaignBadgeClass(c.status)}`}>
                        {c.status}
                      </Badge>
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">
                        Site: {c.siteKey || 'all'}
                      </Badge>
                      {c.activeSenderPhone && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Sender: {c.activeSenderPhone}
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="line-clamp-2 text-xs">{c.messageTemplate}</CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {c.status !== 'running' && c.pendingCount > 0 && (
                      <Button
                        size="sm"
                        disabled={!isWaConnected || actionMutation.isPending}
                        title={!isWaConnected ? 'Connect WhatsApp first to start or resume this campaign' : undefined}
                        onClick={() => actionMutation.mutate({ id: c.id, action: 'start' })}
                      >
                        <Play className="mr-1 h-3.5 w-3.5" />
                        {c.sentCount > 0 ? 'Resume' : 'Start'}
                      </Button>
                    )}
                    {c.status === 'running' && (
                      <Button size="sm" variant="destructive" onClick={() => actionMutation.mutate({ id: c.id, action: 'pause' })}>
                        <Pause className="mr-1 h-3.5 w-3.5" />
                        Pause
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => openEditCampaign(c)}>
                      <Edit3 className="mr-1 h-3.5 w-3.5" />
                      Edit / Add Pool
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setDetailId(c.id);
                        setDetailStatusFilter('');
                        setDetailPage(1);
                        setMode('detail');
                      }}
                    >
                      <ListChecks className="mr-1 h-3.5 w-3.5" />
                      View List
                    </Button>
                    {c.status !== 'running' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => actionMutation.mutate({ id: c.id, action: 'delete' })}
                        aria-label="Delete campaign"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                  <div className="rounded-lg border bg-muted/20 p-2.5">
                    <div className="flex items-center gap-1.5 text-muted-foreground"><Users className="h-3.5 w-3.5" />Pool</div>
                    <p className="mt-1 text-lg font-bold tabular-nums">{c.totalRecipients}</p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-2.5">
                    <div className="flex items-center gap-1.5 text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" />Sent</div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-emerald-400">{c.sentCount}</p>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] p-2.5">
                    <div className="flex items-center gap-1.5 text-amber-400"><Clock3 className="h-3.5 w-3.5" />Pending</div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-amber-400">{c.pendingCount}</p>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-rose-500/[0.06] p-2.5">
                    <div className="flex items-center gap-1.5 text-rose-400"><XCircle className="h-3.5 w-3.5" />Failed</div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-rose-400">{c.failedCount}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] px-3 py-2">
                    <span className="text-muted-foreground">
                      Last Sent:{' '}
                      <strong className="text-foreground">
                        {c.lastSentAt ? `${formatRelativeAgo(c.lastSentAt, nowMs)} (${formatClock(c.lastSentAt)})` : 'Not sent yet'}
                      </strong>
                    </span>
                    {c.lastRecipientName && (
                      <span className="font-mono text-[11px] text-emerald-300">
                        {c.lastRecipientName} ({c.lastRecipientPhone})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-sky-500/20 bg-sky-500/[0.04] px-3 py-2">
                    <span className="text-muted-foreground">
                      Next Send:{' '}
                      <strong className="font-mono text-sky-400">
                        {c.status === 'running' && c.nextSendAt
                          ? `${formatCountdown(c.nextSendAt, nowMs)} (${formatClock(c.nextSendAt)})`
                          : c.status === 'paused' ? 'Paused' : '—'}
                      </strong>
                    </span>
                    {c.nextRecipient && (
                      <span className="font-mono text-[11px] text-sky-300">
                        Next: {c.nextRecipient.name} ({c.nextRecipient.phone})
                      </span>
                    )}
                  </div>
                </div>

                {c.lastError && (
                  <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                    {c.lastError}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
          </div>

          <Card className="h-fit border-primary/20 shadow-sm">
            <CardHeader className="border-b border-border/70 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Live monitor</CardTitle>
                <Badge variant="outline" className={anyRunning ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' : 'border-border text-muted-foreground'}>
                  <span className={`mr-1.5 h-2 w-2 rounded-full ${anyRunning ? 'animate-pulse bg-emerald-400' : 'bg-muted-foreground'}`} />
                  {anyRunning ? 'Live' : 'Idle'}
                </Badge>
              </div>
              <CardDescription className="text-xs">{campaigns.find((c) => c.status === 'running')?.name || 'No running campaign'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              {campaigns.find((c) => c.status === 'running') ? (() => {
                const live = campaigns.find((c) => c.status === 'running');
                return (
                  <>
                    <div className="rounded-lg border border-sky-500/20 bg-sky-500/[0.05] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Next send</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-sky-400">{formatCountdown(live.nextSendAt, nowMs)}</p>
                      <p className="text-[11px] text-muted-foreground">{live.nextSendAt ? formatClock(live.nextSendAt) : 'Scheduling...'}</p>
                      {live.nextRecipient && <div className="mt-3 border-t border-sky-500/15 pt-3"><p className="text-sm font-semibold">{live.nextRecipient.name}</p><p className="font-mono text-[11px] text-muted-foreground">{live.nextRecipient.phone}</p></div>}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg border border-border/70 p-3"><p className="text-[10px] text-muted-foreground">Last sent</p><p className="mt-1 truncate text-sm font-semibold">{live.lastRecipientName || 'Not sent yet'}</p><p className="text-[11px] text-muted-foreground">{live.lastSentAt ? formatClock(live.lastSentAt) : '—'}</p></div>
                      <div className="rounded-lg border border-border/70 p-3"><p className="text-[10px] text-muted-foreground">Failed</p><p className="mt-1 text-sm font-semibold text-rose-400">{live.failedCount || 0} recipients</p><p className="text-[11px] text-muted-foreground">Needs retry</p></div>
                    </div>
                    <Button className="w-full" variant="outline" size="sm" onClick={() => { setDetailId(live.id); setDetailStatusFilter(''); setDetailPage(1); setMode('detail'); }}>Open campaign details <ArrowLeft className="ml-1 h-3.5 w-3.5 rotate-180" /></Button>
                  </>
                );
              })() : <div className="rounded-lg bg-muted/30 p-6 text-center text-xs text-muted-foreground">Start a campaign to see live delivery activity here.</div>}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default MarketingCampaignsPage;
