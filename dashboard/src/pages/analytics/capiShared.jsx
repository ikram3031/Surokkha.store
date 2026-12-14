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
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// Computes compact page numbers with ellipses around the active page
const buildPageWindow = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
};

export const STATUSES = [
  { id: 'all', label: 'All statuses' },
  { id: 'sent', label: 'Sent' },
  { id: 'failed', label: 'Failed' },
  { id: 'skipped', label: 'Skipped' },
  { id: 'pending', label: 'Pending' },
];

export const SITES = [
  { id: 'all', label: 'Both sites' },
  { id: 'shop', label: 'Shop' },
  { id: 'store', label: 'Store' },
];

export const EVENT_ORDER = ['ViewContent', 'AddToCart', 'InitiateCheckout', 'AddPaymentInfo', 'Lead', 'Purchase'];

const STATUS_STYLE = {
  sent: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  failed: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
  skipped: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  pending: 'bg-sky-500/10 text-sky-600 border-sky-500/30',
};

// Extracts a clean /pathname from a full event_source_url
const formatEventPage = (rawUrl) => {
  if (!rawUrl) return '—';
  try {
    const parsed = /^https?:\/\//i.test(rawUrl) ? new URL(rawUrl) : new URL(rawUrl, 'https://surokkha.shop');
    return parsed.pathname || '/';
  } catch {
    return String(rawUrl).split('?')[0] || '—';
  }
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

// Reusable paginated and filterable Meta CAPI events table (supports card-wrapped or standalone full-width layout)
export const CapiEventsTableCard = ({
  title,
  description,
  baseQuery,
  enabled = true,
  limit = 20,
  eventNames = EVENT_ORDER,
  headerAction = null,
  onTotalsChange = null,
  standalone = false,
}) => {
  const { t } = useTranslation();
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [eventName, setEventName] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(limit);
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
    queryKey: ['capi-events', filterQuery, page, pageSize],
    enabled,
    queryFn: async () => {
      const data = (await apiClient.get(`/api/v1/capi-events?${filterQuery}&page=${page}&limit=${pageSize}`)).data;
      if (onTotalsChange && data?.totals) onTotalsChange(data.totals);
      return data;
    },
    refetchInterval: 60 * 1000,
  });

  const rows = list.data?.rows || [];
  const total = list.data?.total || 0;
  const activeLimit = list.data?.limit || pageSize;
  const pageCount = Math.max(Math.ceil(total / activeLimit), 1);
  const pageNumbers = useMemo(() => buildPageWindow(page, pageCount), [page, pageCount]);
  const startRow = total === 0 ? 0 : (page - 1) * activeLimit + 1;
  const endRow = Math.min(page * activeLimit, total);

  const applySearch = (e) => {
    e.preventDefault();
    setPage(1);
    setOrderQuery(orderSearch.trim());
  };

  const pick = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const selectCls = 'h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring';

  const filterBar = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Status</label>
        <select value={status} onChange={(e) => pick(setStatus)(e.target.value)} className={selectCls}>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Site</label>
        <select value={site} onChange={(e) => pick(setSite)(e.target.value)} className={selectCls}>
          {SITES.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Event</label>
        <select value={eventName} onChange={(e) => pick(setEventName)(e.target.value)} className={selectCls}>
          <option value="all">All events</option>
          {eventNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      <form onSubmit={applySearch} className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Order</label>
        <div className="flex items-stretch gap-1.5">
          <Input
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Order number"
            className="h-9 flex-1"
          />
          <Button type="submit" variant="outline" className="h-9 shrink-0 px-3">
            Search
          </Button>
        </div>
      </form>
    </div>
  );

  const tableContent = list.isLoading ? (
    <p className="py-8 text-center text-sm text-muted-foreground">{t('common.loading', 'Loading…')}</p>
  ) : rows.length === 0 ? (
    <p className="py-8 text-center text-sm text-muted-foreground">{t('common.no_data', 'Nothing in this range.')}</p>
  ) : (
    <>
      <div className="w-full overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Site</TableHead>
              <TableHead className="w-40">Page</TableHead>
              <TableHead className="w-56">Event</TableHead>
              <TableHead className="w-24">Status</TableHead>
              <TableHead className="w-16 text-right">Tries</TableHead>
              <TableHead>Why not sent</TableHead>
              <TableHead className="w-44 text-right">When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const pagePath = formatEventPage(row.eventSourceUrl);
              return (
                <TableRow key={row._id} className="cursor-pointer" onClick={() => setOpenId(row._id)}>
                  <TableCell><SiteBadge site={row.site} /></TableCell>
                  <TableCell className="max-w-[170px] font-mono text-xs text-muted-foreground" title={row.eventSourceUrl || pagePath}>
                    <div className="truncate">{pagePath}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{row.eventName}</span>
                      {row.orderNumber && (
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                          {row.orderNumber}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge status={row.status} /></TableCell>
                  <TableCell className="text-right tabular-nums">{row.attempts || 0}</TableCell>
                  <TableCell className="max-w-xs truncate text-xs text-muted-foreground" title={row.lastError || row.skipReason || ''}>
                    {row.lastError || row.skipReason || '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right text-xs text-muted-foreground" title={fullTime(row.createdAt)}>
                    {formatEventTime(row.createdAt)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Showing <strong className="text-foreground">{startRow}–{endRow}</strong> of <strong className="text-foreground">{total}</strong> events
          </span>
          <div className="flex items-center gap-1.5">
            <label htmlFor="capi-page-size" className="text-xs text-muted-foreground">Per page</label>
            <select
              id="capi-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>
        {pageCount > 1 && (
          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page > 1) setPage((p) => p - 1);
                  }}
                  className={page <= 1 ? 'pointer-events-none opacity-40' : 'cursor-pointer'}
                />
              </PaginationItem>
              {pageNumbers.map((item) => (
                <PaginationItem key={item}>
                  {typeof item === 'string' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href="#"
                      isActive={item === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(item);
                      }}
                      className="cursor-pointer"
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (page < pageCount) setPage((p) => p + 1);
                  }}
                  className={page >= pageCount ? 'pointer-events-none opacity-40' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </>
  );

  return (
    <>
      {standalone ? (
        <div className="space-y-4">
          {filterBar}
          {tableContent}
        </div>
      ) : (
        <Card>
          <CardHeader className="gap-3 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </div>
              {headerAction}
            </div>
            {filterBar}
          </CardHeader>
          <CardContent>{tableContent}</CardContent>
        </Card>
      )}

      <CapiEventDetailSheet openId={openId} onClose={() => setOpenId(null)} />
    </>
  );
};
