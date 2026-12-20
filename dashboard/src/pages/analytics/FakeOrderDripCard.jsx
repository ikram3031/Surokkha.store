import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, Play, Square, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

// Renders the Fake Orders & Spam List Meta CAPI exclusion drip control card
export const FakeOrderDripCard = () => {
  const queryClient = useQueryClient();
  const [minGapSeconds, setMinGapSeconds] = useState(3);
  const [maxGapSeconds, setMaxGapSeconds] = useState(8);

  const { data: status, isLoading } = useQuery({
    queryKey: ['capi-fake-order-drip'],
    queryFn: async () => (await apiClient.get('/api/v1/capi-events/fake-drip/status')).data?.data,
    refetchInterval: (query) => (query.state.data?.status === 'running' ? 3000 : 15000),
  });

  const startMutation = useMutation({
    mutationFn: async () =>
      (
        await apiClient.post('/api/v1/capi-events/fake-drip/start', {
          minGapSeconds: Number(minGapSeconds) || 3,
          maxGapSeconds: Number(maxGapSeconds) || 8,
        })
      ).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(['capi-fake-order-drip'], next);
      toast.success('Fake & Spam exclusion drip started across all active Meta pixels.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to start fake order drip.');
    },
  });

  const stopMutation = useMutation({
    mutationFn: async () => (await apiClient.post('/api/v1/capi-events/fake-drip/stop')).data?.data,
    onSuccess: (next) => {
      queryClient.setQueryData(['capi-fake-order-drip'], next);
      toast.info('Fake & Spam exclusion drip stopped.');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to stop fake order drip.');
    },
  });

  const isRunning = status?.status === 'running';
  const total = Number(status?.total || 0);
  const sent = Number(status?.sent || 0);
  const failed = Number(status?.failed || 0);
  const remaining = Number(status?.remaining || 0);
  const progressPct = total > 0 ? Math.min(100, Math.round(((sent + failed) / total) * 100)) : 0;

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            <h3 className="text-base font-semibold">Fake Orders &amp; Spam List Exclusion Drip</h3>
            <Badge
              variant={isRunning ? 'default' : status?.status === 'completed' ? 'secondary' : 'outline'}
              className="text-[11px] uppercase"
            >
              {status?.status || 'idle'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Broadcasts deduplicated fake orders and spam list contacts as the custom <span className="font-semibold text-foreground">Fake Order</span> event to all active storefront Meta pixels for campaign audience exclusion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isRunning ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={stopMutation.isPending}
              onClick={() => stopMutation.mutate()}
              className="gap-1.5 cursor-pointer"
            >
              {stopMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Square className="h-3.5 w-3.5" />}
              Stop Drip
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={startMutation.isPending || isLoading || total === 0}
              onClick={() => startMutation.mutate()}
              className="gap-1.5 cursor-pointer"
            >
              {startMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Start Fake Drip
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
          <div className="text-muted-foreground">Unique Contacts</div>
          <div className="mt-1 text-lg font-bold">{total}</div>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
          <div className="text-muted-foreground">Fake Orders</div>
          <div className="mt-1 text-lg font-bold">{status?.fakeOrdersCount ?? 0}</div>
        </div>
        <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
          <div className="text-muted-foreground">Spam List</div>
          <div className="mt-1 text-lg font-bold">{status?.spamListCount ?? 0}</div>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
          <div className="text-emerald-600 dark:text-emerald-400">Sent</div>
          <div className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">{sent}</div>
        </div>
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
          <div className="text-destructive">Failed / Left</div>
          <div className="mt-1 text-lg font-bold">
            <span className="text-destructive">{failed}</span>
            <span className="text-muted-foreground font-normal"> / {remaining}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5 text-muted-foreground">
          Min gap (s)
          <Input
            type="number"
            min={1}
            max={120}
            value={minGapSeconds}
            disabled={isRunning}
            onChange={(e) => setMinGapSeconds(e.target.value)}
            className="h-8 w-20 text-xs"
          />
        </label>
        <label className="flex items-center gap-1.5 text-muted-foreground">
          Max gap (s)
          <Input
            type="number"
            min={1}
            max={300}
            value={maxGapSeconds}
            disabled={isRunning}
            onChange={(e) => setMaxGapSeconds(e.target.value)}
            className="h-8 w-20 text-xs"
          />
        </label>
        {status?.lastEntry && (
          <span className="ml-auto text-[11px] text-muted-foreground">
            Last sent: <span className="font-mono text-foreground">{status.lastEntry}</span>
          </span>
        )}
      </div>

      {total > 0 && (status?.status === 'running' || status?.status === 'completed' || status?.status === 'stopped') && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Progress</span>
            <span className="font-mono font-semibold text-foreground">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {Array.isArray(status?.recentLogs) && status.recentLogs.length > 0 && (
        <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1.5 max-h-36 overflow-y-auto text-[11px]">
          {status.recentLogs.slice(0, 8).map((log, idx) => (
            <div key={`${log.at}-${idx}`} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                {log.ok ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" />
                )}
                <span className="font-mono truncate">{log.phone || log.orderNumber || 'Contact'}</span>
                <Badge variant="outline" className="text-[9px] px-1 py-0">
                  {log.source === 'spam_list_drip' ? 'Spam' : 'Fake'}
                </Badge>
              </div>
              <span className="text-muted-foreground shrink-0">
                {log.ok ? 'Broadcasted' : log.error || 'Failed'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FakeOrderDripCard;
