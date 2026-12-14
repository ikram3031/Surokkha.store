import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

export const STATUSES = [
  { id: 'all', label: 'All' },
  { id: 'sent', label: 'Sent' },
  { id: 'failed', label: 'Failed' },
  { id: 'skipped', label: 'Skipped' },
  { id: 'pending', label: 'Pending' },
];

export const SITES = [
  { id: 'all', label: 'Both sites' },
  { id: 'store', label: 'plexivia.online' },
  { id: 'shop', label: 'surokkha.shop' },
];

export const EVENT_ORDER = ['ViewContent', 'AddToCart', 'InitiateCheckout', 'AddPaymentInfo', 'Lead', 'Purchase'];

const STATUS_STYLE = {
  sent: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  failed: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
  skipped: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  pending: 'bg-sky-500/10 text-sky-600 border-sky-500/30',
};

// Renders a color-coded status badge for a Meta CAPI event
export const StatusBadge = ({ status }) => (
  <Badge variant="outline" className={`capitalize ${STATUS_STYLE[status] || ''}`}>{status}</Badge>
);

// Renders a color-coded badge distinguishing shop vs store sites
export const SiteBadge = ({ site }) => {
  const isShop = String(site || '').toLowerCase() === 'shop';
  const cls = isShop
    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
    : 'border-sky-500/40 bg-sky-500/15 text-sky-300';
  return (
    <Badge variant="outline" className={`text-[10px] font-semibold ${cls}`}>
      {site || '—'}
    </Badge>
  );
};

// Formats a timestamp as relative time for recent events
export const timeAgo = (value) => {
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

// Formats a timestamp in full 12-hour date/time form
export const fullTime = (value) => (value ? new Date(value).toLocaleString('en-GB', { hour12: true }) : '—');

// Formats an event timestamp as compact date and 12-hour time
export const formatEventTime = (value) =>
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

// Formats a YYYY-MM-DD day key into a readable weekday/date label
export const dayLabel = (day) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

// Displays the full Meta CAPI event payload and Meta response in a side sheet
export const CapiEventDetailSheet = ({ openId, onClose }) => {
  const detail = useQuery({
    queryKey: ['capi-event', openId],
    enabled: !!openId,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/${openId}`)).data?.data,
  });

  return (
    <Sheet open={!!openId} onOpenChange={(open) => !open && onClose()}>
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
  );
};

// Reusable paginated and filterable Meta CAPI events table card
export const CapiEventsTableCard = ({
  title,
  description,
  baseQuery,
  enabled = true,
  limit = 20,
  eventNames = EVENT_ORDER,
  headerAction = null,
  onTotalsChange = null,
}) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [eventName, setEventName] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const filterQuery = useMemo(() => {
    const params = new URLSearchParams(baseQuery);
    if (status !== 'all') params.set('status', status);
    if (site !== 'all') params.set('site', site);
    if (eventName !== 'all') params.set('eventName', eventName);
    if (orderQuery) params.set('orderNumber', orderQuery);
    return params.toString();
  }, [baseQuery, status, site, eventName, orderQuery]);

  const list = useQuery({
    queryKey: ['capi-events', filterQuery, page, limit],
    enabled,
    queryFn: async () => {
      const data = (await apiClient.get(`/api/v1/capi-events?${filterQuery}&page=${page}&limit=${limit}`)).data;
      if (onTotalsChange && data?.totals) onTotalsChange(data.totals);
      return data;
    },
    refetchInterval: 60 * 1000,
  });

  const rows = list.data?.rows || [];
  const total = list.data?.total || 0;
  const pageCount = Math.max(Math.ceil(total / (list.data?.limit || limit)), 1);

  const applySearch = (e) => {
    e.preventDefault();
    setPage(1);
    setOrderQuery(orderSearch.trim());
  };

  const pick = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <Card>
        <CardHeader className="gap-3 pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            {headerAction}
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
                      <TableCell><SiteBadge site={row.site} /></TableCell>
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

      <CapiEventDetailSheet openId={openId} onClose={() => setOpenId(null)} />
    </>
  );
};
