import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { CheckCircle2, XCircle, MinusCircle, Clock } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { PageHeader } from '@/components/ui/page-header';
import { RangeBar, StatCard, useAnalyticsRange } from './shared';

const STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'sent', label: 'Sent' },
  { id: 'failed', label: 'Failed' },
  { id: 'skipped', label: 'Skipped' },
  { id: 'pending', label: 'Pending' },
];

const SITES = [
  { id: 'all', label: 'Both sites' },
  { id: 'store', label: 'surokkha.store' },
  { id: 'shop', label: 'surokkha.shop' },
];

// The order events matter most in, so the "last sent" list reads top to bottom like the funnel
const EVENT_ORDER = ['ViewContent', 'AddToCart', 'InitiateCheckout', 'AddPaymentInfo', 'Lead', 'Purchase', 'ConfirmedOrder'];

const STATUS_STYLE = {
  sent: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  failed: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
  skipped: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  pending: 'bg-sky-500/10 text-sky-600 border-sky-500/30',
};

const StatusBadge = ({ status }) => (
  <Badge variant="outline" className={`capitalize ${STATUS_STYLE[status] || ''}`}>{status}</Badge>
);

// "3m ago" while it is recent, the date once it is not
const timeAgo = (value) => {
  if (!value) return '—';
  const mins = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const fullTime = (value) => (value ? new Date(value).toLocaleString('en-GB', { hour12: true }) : '—');

// Formats an event timestamp as date and 12-hour time
const formatEventTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : '—';

const dayLabel = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

// Every Meta Conversions API event this store has sent: what went, what failed, and when each last reached Meta
export default function AnalyticsCapiEvents() {
  const { t } = useTranslation();
  const range = useAnalyticsRange('7');
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [eventName, setEventName] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const filterQuery = useMemo(() => {
    const params = new URLSearchParams(range.query);
    if (status !== 'all') params.set('status', status);
    if (site !== 'all') params.set('site', site);
    if (eventName !== 'all') params.set('eventName', eventName);
    if (orderQuery) params.set('orderNumber', orderQuery);
    return params.toString();
  }, [range.query, status, site, eventName, orderQuery]);

  const report = useQuery({
    queryKey: ['capi-report', filterQuery],
    enabled: range.enabled,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/report?${filterQuery}`)).data?.data,
    refetchInterval: 60 * 1000,
  });

  const list = useQuery({
    queryKey: ['capi-events', filterQuery, page],
    enabled: range.enabled,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events?${filterQuery}&page=${page}&limit=50`)).data,
    refetchInterval: 60 * 1000,
  });

  const detail = useQuery({
    queryKey: ['capi-event', openId],
    enabled: !!openId,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/${openId}`)).data?.data,
  });

  const totals = list.data?.totals || {};
  const rows = list.data?.rows || [];
  const total = list.data?.total || 0;
  const pageCount = Math.max(Math.ceil(total / (list.data?.limit || 50)), 1);

  // Every event name seen in the range, funnel order first and anything new after it
  const eventNames = useMemo(() => {
    const seen = [...new Set((report.data?.byEvent || []).map((e) => e.eventName))];
    return [...EVENT_ORDER.filter((n) => seen.includes(n)), ...seen.filter((n) => !EVENT_ORDER.includes(n))];
  }, [report.data]);

  // One row per day, each event's sent count and how many of them failed
  const dailyRows = useMemo(() => {
    const byDay = new Map();
    (report.data?.daily || []).forEach(({ day, eventName: name, status: st, count }) => {
      if (!byDay.has(day)) byDay.set(day, { day, total: 0, failed: 0, events: {} });
      const row = byDay.get(day);
      row.events[name] = (row.events[name] || 0) + count;
      row.total += count;
      if (st === 'failed' || st === 'skipped') row.failed += count;
    });
    return [...byDay.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
  }, [report.data]);

  const lastSentSorted = useMemo(
    () => [...(report.data?.lastSent || [])].sort((a, b) => EVENT_ORDER.indexOf(a.eventName) - EVENT_ORDER.indexOf(b.eventName)),
    [report.data],
  );

  const applySearch = (e) => {
    e.preventDefault();
    setPage(1);
    setOrderQuery(orderSearch.trim());
  };

  const pick = (setter) => (value) => { setter(value); setPage(1); };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi', 'Meta Events')}
        description={t('analytics.capi_desc', 'Every Conversions API event sent to Meta, and whether Meta accepted it.')}
        actions={<RangeBar range={range} />}
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Sent" value={totals.sent ?? 0} accent="#10b981" />
        <StatCard icon={XCircle} label="Failed" value={totals.failed ?? 0} accent="#f43f5e" />
        <StatCard icon={MinusCircle} label="Skipped" value={totals.skipped ?? 0} accent="#f59e0b" />
        <StatCard icon={Clock} label="Pending" value={totals.pending ?? 0} accent="#0ea5e9" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t('analytics.capi_last_sent', 'Last reached Meta')}</CardTitle>
          <CardDescription>
            {t('analytics.capi_last_sent_desc', 'The most recent accepted event of each kind, across all time — not limited by the date range.')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {lastSentSorted.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t('analytics.capi_none_sent', 'No event has reached Meta yet.')}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lastSentSorted.map((e) => (
                <div key={`${e.eventName}-${e.site}`} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{e.eventName}</span>
                    <Badge variant="outline" className="shrink-0 text-[10px]">{e.site}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground" title={fullTime(e.sentAt)}>{timeAgo(e.sentAt)}</p>
                  <p className="text-xs text-muted-foreground">{e.total} sent in total</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t('analytics.capi_daily', 'Day by day')}</CardTitle>
          <CardDescription>{t('analytics.capi_daily_desc', 'How many of each event went out on each day.')}</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {dailyRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('common.no_data', 'Nothing in this range.')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Day</TableHead>
                  {eventNames.map((name) => <TableHead key={name} className="text-right">{name}</TableHead>)}
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Not sent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dailyRows.map((row) => (
                  <TableRow key={row.day}>
                    <TableCell className="whitespace-nowrap font-medium">{dayLabel(row.day)}</TableCell>
                    {eventNames.map((name) => (
                      <TableCell key={name} className="text-right tabular-nums">{row.events[name] || '—'}</TableCell>
                    ))}
                    <TableCell className="text-right font-semibold tabular-nums">{row.total}</TableCell>
                    <TableCell className={`text-right tabular-nums ${row.failed ? 'font-semibold text-rose-600' : 'text-muted-foreground'}`}>
                      {row.failed || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3 pb-3">
          <div>
            <CardTitle>{t('analytics.capi_events', 'Events')}</CardTitle>
            <CardDescription>
              {t('analytics.capi_events_desc', 'Click a row to see what was sent to Meta and what Meta replied.')}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {STATUSES.map((s) => (
                <Button key={s.id} size="sm" variant={status === s.id ? 'default' : 'outline'} onClick={() => pick(setStatus)(s.id)}>
                  {s.label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {SITES.map((s) => (
                <Button key={s.id} size="sm" variant={site === s.id ? 'default' : 'outline'} onClick={() => pick(setSite)(s.id)}>
                  {s.label}
                </Button>
              ))}
            </div>
            <select
              value={eventName}
              onChange={(e) => pick(setEventName)(e.target.value)}
              className="h-8 rounded-md border bg-background px-2 text-sm"
            >
              <option value="all">All events</option>
              {eventNames.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
            <form onSubmit={applySearch} className="flex items-center gap-1">
              <Input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Order number"
                className="h-8 w-40"
              />
              <Button size="sm" type="submit" variant="outline">Search</Button>
            </form>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {list.isLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('common.loading', 'Loading…')}</p>
          ) : rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('common.no_data', 'Nothing in this range.')}</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Tries</TableHead>
                    <TableHead>Why not sent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row._id} className="cursor-pointer" onClick={() => setOpenId(row._id)}>
                      <TableCell className="whitespace-nowrap" title={fullTime(row.createdAt)}>{formatEventTime(row.createdAt)}</TableCell>
                      <TableCell className="font-medium">{row.eventName}</TableCell>
                      <TableCell className="font-mono text-xs">{row.orderNumber || '—'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.site}</TableCell>
                      <TableCell><StatusBadge status={row.status} /></TableCell>
                      <TableCell className="text-right tabular-nums">{row.attempts || 0}</TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-muted-foreground" title={row.lastError || row.skipReason || ''}>
                        {row.lastError || row.skipReason || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex items-center justify-between pt-3 text-sm text-muted-foreground">
                <span>{total} events</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                  <span>{page} / {pageCount}</span>
                  <Button size="sm" variant="outline" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>Next</Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!openId} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{detail.data?.eventName || 'Event'}</SheetTitle>
          </SheetHeader>
          {detail.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          ) : detail.data ? (
            <div className="space-y-4 p-4 text-sm">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd><StatusBadge status={detail.data.status} /></dd>
                <dt className="text-muted-foreground">Order</dt>
                <dd className="font-mono text-xs">{detail.data.orderNumber || '—'}</dd>
                <dt className="text-muted-foreground">Event ID</dt>
                <dd className="font-mono break-all text-xs">{detail.data.eventId}</dd>
                <dt className="text-muted-foreground">Pixel</dt>
                <dd className="font-mono text-xs">{detail.data.pixelId || '—'}</dd>
                <dt className="text-muted-foreground">HTTP</dt>
                <dd>{detail.data.httpStatus ?? '—'}</dd>
                <dt className="text-muted-foreground">Tries</dt>
                <dd>{detail.data.attempts || 0}</dd>
                <dt className="text-muted-foreground">Created</dt>
                <dd>{fullTime(detail.data.createdAt)}</dd>
                <dt className="text-muted-foreground">Sent</dt>
                <dd>{fullTime(detail.data.sentAt)}</dd>
                {detail.data.nextRetryAt && (
                  <>
                    <dt className="text-muted-foreground">Next try</dt>
                    <dd>{fullTime(detail.data.nextRetryAt)}</dd>
                  </>
                )}
              </dl>
              {(detail.data.lastError || detail.data.skipReason) && (
                <div className="rounded-md border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-600">
                  {detail.data.lastError || detail.data.skipReason}
                </div>
              )}
              <div>
                <p className="mb-1 font-semibold">Sent to Meta</p>
                <pre className="max-h-80 overflow-auto rounded-md bg-muted p-3 text-[11px]">
                  {JSON.stringify(detail.data.requestBody, null, 2)}
                </pre>
              </div>
              <div>
                <p className="mb-1 font-semibold">Meta replied</p>
                <pre className="max-h-60 overflow-auto rounded-md bg-muted p-3 text-[11px]">
                  {JSON.stringify(detail.data.metaResponse, null, 2)}
                </pre>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
