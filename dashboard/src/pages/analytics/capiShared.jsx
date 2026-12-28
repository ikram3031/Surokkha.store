import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { useSitesData } from '@/pages/sites/useSitesData';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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

const SITE_BADGE_STYLES = [
  'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'border-sky-500/40 bg-sky-500/15 text-sky-300',
  'border-violet-500/40 bg-violet-500/15 text-violet-300',
  'border-amber-500/40 bg-amber-500/15 text-amber-300',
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
    const parsed = /^https?:\/\//i.test(rawUrl) ? new URL(rawUrl) : new URL(rawUrl, 'https://localhost');
    return parsed.pathname || '/';
  } catch {
    return String(rawUrl).split('?')[0] || '—';
  }
};

// Renders a color-coded status badge for a Meta CAPI event
export const StatusBadge = ({ status }) => (
  <Badge variant="outline" className={`capitalize ${STATUS_STYLE[status] || ''}`}>{status}</Badge>
);

// Renders a color-coded storefront badge using dynamic storefront metadata
export const SiteBadge = ({ site, sites = [] }) => {
  const normalized = String(site || '').toLowerCase();
  const matchIdx = sites.findIndex(
    (s) =>
      String(s.slug || '').toLowerCase() === normalized ||
      String(s.orderPrefix || '').toLowerCase() === normalized ||
      String(s.domain || '').toLowerCase() === normalized
  );
  const matched = matchIdx >= 0 ? sites[matchIdx] : null;
  const colorIdx = matchIdx >= 0 ? matchIdx % SITE_BADGE_STYLES.length : 0;
  const label = matched?.storePrefix
    ? matched.storePrefix
    : matched?.slug
      ? matched.slug.toUpperCase()
      : (site ? String(site).toUpperCase() : '—');
  return (
    <Badge
      variant="outline"
      title={matched?.name || matched?.domain || site || ''}
      className={`text-[10px] font-semibold ${SITE_BADGE_STYLES[colorIdx]}`}
    >
      {label}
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

// Converts snake_case or camelCase keys into clean readable labels
const humanizeKey = (key) =>
  String(key || '')
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());

// Builds clean label-value rows for the Sent to Meta payload
const buildSentRows = (requestBody) => {
  if (!requestBody || typeof requestBody !== 'object') return [];
  const ev = Array.isArray(requestBody.data) ? requestBody.data[0] : requestBody;
  if (!ev || typeof ev !== 'object') return [];

  const rows = [];
  const push = (label, value) => {
    if (value === undefined || value === null || value === '') return;
    rows.push({ label, value: String(value) });
  };

  push('Event Name', ev.event_name);
  if (ev.event_time) push('Event Time', fullTime(Number(ev.event_time) * 1000));
  push('Event ID', ev.event_id);
  push('Action Source', ev.action_source);
  push('Page URL', ev.event_source_url);
  push('Test Event Code', requestBody.test_event_code);

  const cd = ev.custom_data || {};
  if (cd.value !== undefined && cd.value !== null) {
    push('Amount', `${cd.value}${cd.currency ? ` ${cd.currency}` : ''}`);
  } else if (cd.currency) {
    push('Currency', cd.currency);
  }
  push('Order ID', cd.order_id);
  push('Product Name', cd.content_name);
  push('Content Type', cd.content_type);
  if (cd.num_items !== undefined) push('Item Count', cd.num_items);
  if (Array.isArray(cd.content_ids) && cd.content_ids.length) {
    push('Product IDs', cd.content_ids.join(', '));
  }
  if (Array.isArray(cd.contents) && cd.contents.length) {
    push(
      'Items',
      cd.contents
        .map((c) => `${c.id || 'item'} × ${c.quantity ?? 1}${c.item_price != null ? ` (৳${c.item_price})` : ''}`)
        .join(', ')
    );
  }

  const ud = ev.user_data || {};
  const hasVal = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v));
  push('Client IP', ud.client_ip_address);
  push('Browser ID (fbp)', ud.fbp);
  push('Click ID (fbc)', ud.fbc);
  if (hasVal(ud.ph)) push('Phone', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.em)) push('Email', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.fn)) push('First Name', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.ln)) push('Last Name', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.ct)) push('City', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.st)) push('State / District', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.country)) push('Country', 'Sent (SHA-256 hashed)');
  if (hasVal(ud.external_id)) push('External ID', 'Sent (hashed)');
  push('User Agent', ud.client_user_agent);

  return rows;
};

// Builds clean label-value rows for the Meta API response
const buildReplyRows = (metaResponse) => {
  if (!metaResponse || typeof metaResponse !== 'object') return [];
  const rows = [];
  const push = (label, value) => {
    if (value === undefined || value === null || value === '') return;
    rows.push({ label, value: String(value) });
  };

  if (metaResponse.events_received !== undefined) push('Events Received', metaResponse.events_received);
  if (Array.isArray(metaResponse.messages) && metaResponse.messages.length) {
    push('Messages', metaResponse.messages.join(' | '));
  }
  push('FB Trace ID', metaResponse.fbtrace_id);

  if (metaResponse.error && typeof metaResponse.error === 'object') {
    const err = metaResponse.error;
    push('Error Message', err.message);
    push('Error Detail', err.error_user_msg);
    push('Error Type', err.type);
    push('Error Code', err.code);
    push('Error Subcode', err.error_subcode);
    push('FB Trace ID', err.fbtrace_id);
  }

  const handled = new Set(['events_received', 'messages', 'fbtrace_id', 'error']);
  Object.entries(metaResponse).forEach(([k, v]) => {
    if (handled.has(k) || v === undefined || v === null || v === '') return;
    push(humanizeKey(k), typeof v === 'object' ? JSON.stringify(v) : v);
  });

  return rows;
};

// Renders a two-column key-value list card for event inspection
const KeyValueList = ({ title, rows, emptyText = 'No data available' }) => (
  <div className="overflow-hidden rounded-lg border">
    <div className="border-b bg-muted/40 px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {title}
    </div>
    {rows.length === 0 ? (
      <p className="px-3.5 py-3 text-xs text-muted-foreground">{emptyText}</p>
    ) : (
      <div className="divide-y">
        {rows.map((row, idx) => (
          <div key={`${row.label}-${idx}`} className="grid grid-cols-12 items-start gap-3 px-3.5 py-2 text-xs">
            <span className="col-span-4 font-medium text-muted-foreground">{row.label}</span>
            <span className="col-span-8 break-all text-right font-medium text-foreground">{row.value}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

// Displays Meta CAPI event details as readable key-value lists in a side sheet
export const CapiEventDetailSheet = ({ openId, onClose }) => {
  const detail = useQuery({
    queryKey: ['capi-event', openId],
    enabled: !!openId,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/${openId}`)).data?.data,
  });

  const sentRows = useMemo(() => buildSentRows(detail.data?.requestBody), [detail.data?.requestBody]);
  const replyRows = useMemo(() => buildReplyRows(detail.data?.metaResponse), [detail.data?.metaResponse]);

  return (
    <Sheet open={!!openId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <span>{detail.data?.eventName || 'Event'}</span>
            {detail.data?.status && <StatusBadge status={detail.data.status} />}
          </SheetTitle>
        </SheetHeader>
        {detail.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : detail.data ? (
          <div className="space-y-4 p-4 text-sm">
            <KeyValueList
              title="Event Overview"
              rows={[
                { label: 'Site', value: detail.data.site || '—' },
                { label: 'Order', value: detail.data.orderNumber || '—' },
                { label: 'Pixel ID', value: detail.data.pixelId || '—' },
                { label: 'HTTP Status', value: detail.data.httpStatus ?? '—' },
                { label: 'Attempts', value: detail.data.attempts || 0 },
                { label: 'Created', value: fullTime(detail.data.createdAt) },
                { label: 'Sent At', value: fullTime(detail.data.sentAt) },
                ...(detail.data.nextRetryAt ? [{ label: 'Next Retry', value: fullTime(detail.data.nextRetryAt) }] : []),
              ]}
            />
            {(detail.data.lastError || detail.data.skipReason) && (
              <div className="rounded-md border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-600">
                {detail.data.lastError || detail.data.skipReason}
              </div>
            )}
            <KeyValueList title="Sent to Meta" rows={sentRows} emptyText="No event fields recorded" />
            <KeyValueList title="Meta Replied" rows={replyRows} emptyText="No reply from Meta yet" />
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
  const { sites } = useSitesData();
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [eventName, setEventName] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(limit);
  const [openId, setOpenId] = useState(null);

  const siteOptions = useMemo(
    () => [
      { id: 'all', label: 'All sites' },
      ...sites.map((s) => ({
        id: s.slug,
        label: `${s.name || s.slug}${s.domain ? ` (${s.domain})` : ''}`,
      })),
    ],
    [sites]
  );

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

  const filterBar = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Status</label>
        <Select value={status} onValueChange={(v) => v && pick(setStatus)(v)}>
          <SelectTrigger className="h-9 w-full text-sm cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Site</label>
        <Select value={site} onValueChange={(v) => v && pick(setSite)(v)}>
          <SelectTrigger className="h-9 w-full text-sm cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {siteOptions.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-muted-foreground">Event</label>
        <Select value={eventName} onValueChange={(v) => v && pick(setEventName)(v)}>
          <SelectTrigger className="h-9 w-full text-sm cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All events</SelectItem>
            {eventNames.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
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
                  <TableCell><SiteBadge site={row.site} sites={sites} /></TableCell>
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
            <span className="text-xs text-muted-foreground">Per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                if (!v) return;
                setPageSize(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger id="capi-page-size" size="sm" className="w-[70px] text-xs cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={String(opt)}>{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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
