import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Play, Square, Timer, Send, Clock3, Layers, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fullTime } from './capiShared';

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

// Displays live one-time mid-range CAPI drip counters, last sent info, and next fire countdown
const OneTimeDripCard = () => {
  const queryClient = useQueryClient();
  const [scope, setScope] = useState('unsent_43');
  const [activeTab, setActiveTab] = useState('overview');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const statusQuery = useQuery({
    queryKey: ['capi-one-time-drip'],
    queryFn: async () => (await apiClient.get('/api/v1/capi-events/one-time-drip/status')).data?.data,
    refetchInterval: 15 * 1000,
  });

  const data = statusQuery.data;
  const isRunning = data?.status === 'running';
  const isIdle = !data || data.status === 'idle';

  useEffect(() => {
    if (!isRunning) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const startMutation = useMutation({
    mutationFn: async () => (await apiClient.post('/api/v1/capi-events/one-time-drip/start', { scope })).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(['capi-one-time-drip'], next);
      queryClient.invalidateQueries({ queryKey: ['capi-report'] });
    },
  });

  const stopMutation = useMutation({
    mutationFn: async () => (await apiClient.post('/api/v1/capi-events/one-time-drip/stop')).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(['capi-one-time-drip'], next);
    },
  });

  const activeTotal = isIdle
    ? (data?.availableCounts?.[scope] ?? data?.total ?? 0)
    : (data?.total ?? 0);
  const leadsSent = data?.leadsSent ?? 0;
  const leadsRemaining = isIdle ? activeTotal : (data?.leadsRemaining ?? 0);
  const purchasesSent = data?.purchasesSent ?? 0;
  const purchasesPending = data?.purchasesPending ?? 0;
  const pendingPurchases = Array.isArray(data?.pendingPurchases) ? data.pendingPurchases : [];

  return (
    <Card className="border-primary/25 bg-card">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">One-Time Mid-Range Drip (Shop Pixel)</CardTitle>
              <Badge variant="outline" className={`text-[11px] uppercase tracking-wider ${statusBadgeStyle(data?.status)}`}>
                {data?.status || 'idle'}
              </Badge>
            </div>
            <CardDescription>
              Fires each mid-range Lead at a random 1–20 min gap, followed by its Purchase 10–30 min later.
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
                <button
                  type="button"
                  onClick={() => setScope('unsent_43')}
                  className={`rounded px-2.5 py-1 font-medium transition ${
                    scope === 'unsent_43' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Unsent ({data?.availableCounts?.unsent_43 ?? 43})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all_75')}
                  className={`rounded px-2.5 py-1 font-medium transition ${
                    scope === 'all_75' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All 500–799 ({data?.availableCounts?.all_75 ?? 75})
                </button>
              </div>
            )}

            {isIdle && (
              <Button
                size="sm"
                onClick={() => startMutation.mutate()}
                disabled={startMutation.isPending || activeTotal === 0}
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                {startMutation.isPending ? 'Starting...' : 'Start One-Time'}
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

        {(startMutation.error || data?.lastError) && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{startMutation.error?.response?.data?.message || startMutation.error?.message || data?.lastError}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OneTimeDripCard;
