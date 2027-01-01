import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { Radio, List, Globe, Eye, ShoppingCart, CreditCard, PackageCheck } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { EVENT_LABELS, formatTime, tooltipStyle } from './shared';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { VisitorJourney } from '@/components/dashboard/analytics/VisitorJourney';
import { PageHeader } from '@/components/ui/page-header';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';
import { ErrorState } from '@/components/common/FeedbackStates';
import { useSitesData } from '@/pages/sites/useSitesData';

// Side panel with one visitor's full history
const VisitorSheet = ({ visitorId, onClose }) => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics-visitor', visitorId],
    queryFn: async () => (await apiClient.get(`/api/v1/product-analytics/visitor/${encodeURIComponent(visitorId)}`)).data?.data,
    enabled: Boolean(visitorId),
  });
  return (
    <Sheet open={Boolean(visitorId)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader><SheetTitle>Visitor</SheetTitle></SheetHeader>
        <div className="px-4 pb-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : isError ? (
            <ErrorState
              title="Failed to load visitor profile"
              description={error?.response?.data?.message || error?.message || 'Could not load visitor journey.'}
              onRetry={() => refetch()}
            />
          ) : (
            <VisitorJourney visitor={data} />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const TABS = [
  { id: 'all', label: 'All', icon: List },
  { id: 'page_view', label: 'PageView', icon: Globe },
  { id: 'view', label: 'ViewContent', icon: Eye },
  { id: 'add_to_cart', label: 'Cart', icon: ShoppingCart },
  { id: 'checkout', label: 'Checkout', icon: CreditCard },
  { id: 'purchase', label: 'Purchased', icon: PackageCheck },
];

const SERIES = [
  { id: 'page_view', color: '#06b6d4', label: 'PageView' },
  { id: 'view', color: '#2563eb', label: 'ViewContent' },
  { id: 'add_to_cart', color: '#f97316', label: 'Add to cart' },
  { id: 'checkout', color: '#9333ea', label: 'Checkout' },
  { id: 'purchase', color: '#16a34a', label: 'Purchased' },
];

const EVENT_BADGE_STYLE = {
  page_view: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  view: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  add_to_cart: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  checkout: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  purchase: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

const LIVE_EVENT_LABELS = {
  ...EVENT_LABELS,
  page_view: 'PageView',
  view: 'ViewContent',
};

// Extracts a clean page pathname from a full URL or relative path
const formatPagePath = (rawUrl) => {
  if (!rawUrl) return '—';
  try {
    const parsed = /^https?:\/\//i.test(rawUrl) ? new URL(rawUrl) : new URL(rawUrl, 'https://localhost');
    return parsed.pathname || '/';
  } catch {
    return String(rawUrl).split('?')[0] || '—';
  }
};

// Shortens a traffic source string into a compact platform label
const shortPlatform = (source) => {
  const s = String(source || '').trim().toLowerCase();
  if (!s || s === 'direct') return 'direct';
  if (s === 'fb' || s.includes('facebook') || s.includes('fb.com')) return 'fb';
  if (s === 'ig' || s.includes('instagram')) return 'ig';
  if (s.includes('google')) return 'google';
  if (s.includes('tiktok')) return 'tiktok';
  if (s.includes('youtube') || s === 'youtu.be') return 'yt';
  if (s.includes('whatsapp') || s === 'wa.me') return 'wa';
  return s.replace(/^www\./, '').slice(0, 14);
};

const LIVE_SITE_COLORS = ['bg-emerald-600', 'bg-blue-600', 'bg-violet-600', 'bg-amber-600'];

// Real-time view of today: refreshes every 15 seconds
const AnalyticsLive = () => {
  const { t } = useTranslation();
  const { sites } = useSitesData();
  const [tab, setTab] = useState('all');
  const [site, setSite] = useState('all');

  const siteOptions = useMemo(
    () => [
      { id: 'all', label: 'All sites' },
      ...sites.map((s) => ({
        id: s.slug,
        label: s.domain || s.name || s.slug,
      })),
    ],
    [sites]
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics-live', tab, site],
    queryFn: async () =>
      (
        await apiClient.get('/api/v1/product-analytics/live', {
          params: {
            ...(tab !== 'all' ? { type: tab } : {}),
            ...(site !== 'all' ? { site } : {}),
          },
        })
      ).data?.data,
    placeholderData: (prev) => prev,
    refetchInterval: 15000,
  });

  const siteMetaMap = useMemo(() => {
    const map = new Map();
    sites.forEach((s, idx) => {
      const entry = {
        label: s.storePrefix || (s.slug ? s.slug.toUpperCase() : '—'),
        title: s.domain || s.name || s.slug || '',
        colorCls: LIVE_SITE_COLORS[idx % LIVE_SITE_COLORS.length],
      };
      if (s.slug) map.set(String(s.slug).toLowerCase(), entry);
      if (s.orderPrefix) map.set(String(s.orderPrefix).toLowerCase(), entry);
      if (s.domain) map.set(String(s.domain).toLowerCase(), entry);
    });
    return map;
  }, [sites]);

  const [openVisitor, setOpenVisitor] = useState(null);
  const errorMessage = error?.response?.data?.message || error?.message || t('analytics.live_error_desc', 'Could not fetch live analytics. Please try again.');
  const flags = data?.visitors || {};
  const todayStart = data?.todayStart ? new Date(data.todayStart) : null;
  const counts = (data?.hourly || []).reduce((acc, h) => {
    for (const k of ['page_view', 'view', 'add_to_cart', 'checkout', 'purchase']) acc[k] = (acc[k] || 0) + (h[k] || 0);
    return acc;
  }, {});
  counts.all = Object.values(counts).reduce((a, b) => a + b, 0);
  const hourly = (data?.hourly || []).map((h) => ({ ...h, label: `${h.hour}:00` }));

  return (
    <div className="space-y-4">
      <PageHeader
        back={false}
        icon={<Radio />}
        title={t('analytics.live_title', 'Live Today')}
        badge={
          isError ? (
            <span className="inline-flex items-center rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
              {t('analytics.live_error', 'Failed to load live feed')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs text-muted-foreground">
              <span className="relative flex size-2 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-green-500" />
              </span>
              {isLoading ? (
                <Skeleton className="h-3.5 w-6" />
              ) : (
                <span className="font-semibold tabular-nums text-foreground">{data?.activeNow ?? 0}</span>
              )}
              <span>{t('analytics.active_now', 'active (5m)')}</span>
            </span>
          )
        }
        actions={
          <Select value={site} onValueChange={setSite}>
            <SelectTrigger size="sm" className="w-[165px] sm:w-[200px]">
              <Globe className="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue placeholder="All sites" />
            </SelectTrigger>
            <SelectContent>
              {siteOptions.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <Card className="py-0 gap-0">
        <CardHeader className="px-3 pt-3 pb-1">
          <CardTitle className="text-sm">{t('analytics.hourly', 'Hour by hour (today)')}</CardTitle>
        </CardHeader>
        <CardContent className="px-1 pt-0 pb-2">
          {isLoading ? (
            <div className="p-2">
              <Skeleton className="h-64 w-full rounded-lg" />
            </div>
          ) : isError ? (
            <div className="p-2">
              <ErrorState
                title={t('analytics.live_chart_error', 'Could not load hourly activity')}
                description={errorMessage}
                onRetry={() => refetch()}
              />
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourly} margin={{ left: -24, right: 4, top: 4, bottom: 0 }}>
                  <defs>
                    {SERIES.map((s) => (
                      <linearGradient key={s.id} id={`live-grad-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={s.color} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={1} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {SERIES.map((s) => (
                    <Area
                      key={s.id}
                      type="monotone"
                      dataKey={s.id}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={2}
                      fill={`url(#live-grad-${s.id})`}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('analytics.latest', 'Latest actions')}</CardTitle>
          <div className="mt-2 flex gap-1 overflow-x-auto rounded-lg bg-muted p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                title={label}
                aria-label={label}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors ${
                  tab === id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span className="hidden sm:inline">{label}</span>
                <span className="rounded bg-muted-foreground/15 px-1 text-[11px] tabular-nums">
                  {isLoading || isError ? '—' : counts[id] || 0}
                </span>
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 min-w-0">
          <ResponsiveDataTable
            rows={data?.recent || []}
            isLoading={isLoading}
            isError={isError}
            errorTitle={t('analytics.live_table_error', 'Failed to load live actions')}
            errorDescription={errorMessage}
            onRetry={() => refetch()}
            emptyTitle={t('analytics.no_data_today', 'No activity yet today.')}
            emptyDescription="Live visitor pageviews and product events will appear here."
            renderMobileCard={(e) => {
              const deviceInfo = [e.device, e.os, e.browser].filter(Boolean).join(' · ') || '—';
              const platformLabel = shortPlatform(e.source);
              const pagePath = formatPagePath(e.pageUrl);
              const productLabel = e.productName || e.productKey || '—';
              const isReturning = todayStart && flags[e.visitorId]?.firstSeen && new Date(flags[e.visitorId].firstSeen) < todayStart;
              const orderCount = flags[e.visitorId]?.orders || 0;
              const siteMeta = siteMetaMap.get(String(e.site || '').toLowerCase());
              const siteLabel = siteMeta?.label || (e.site ? String(e.site).toUpperCase() : '—');
              const siteColorCls = siteMeta?.colorCls || 'bg-blue-600';
              return (
                <MobileRecordCard key={e._id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className={`inline-flex h-5 items-center rounded px-1.5 text-[10px] font-bold leading-none text-white ${siteColorCls}`}>
                        {siteLabel}
                      </span>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                          EVENT_BADGE_STYLE[e.eventType] || 'border-border bg-muted text-foreground'
                        }`}
                      >
                        {LIVE_EVENT_LABELS[e.eventType] || e.eventType}
                      </span>
                    </div>
                    <span className="text-[11px] tabular-nums text-muted-foreground shrink-0">{formatTime(e.createdAt)}</span>
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    {productLabel !== '—' && (
                      <div className="text-sm font-semibold text-foreground truncate">{productLabel}</div>
                    )}
                    <div className="font-mono text-[11px] text-muted-foreground truncate">{pagePath}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{deviceInfo} · {platformLabel}</div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60 text-[11px]">
                    <span className="font-mono text-muted-foreground truncate">{e.ipAddress || '—'}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {e.visitorId ? (
                        <button
                          type="button"
                          onClick={() => setOpenVisitor(e.visitorId)}
                          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground transition hover:bg-primary hover:text-primary-foreground cursor-pointer"
                        >
                          {e.visitorId.slice(-6)}
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                      {isReturning && (
                        <span className="rounded bg-amber-500 px-1 py-0.5 text-[10px] font-semibold text-white">
                          {flags[e.visitorId].activeDays}d
                        </span>
                      )}
                      {orderCount > 0 && (
                        <span className="rounded bg-green-600 px-1 py-0.5 text-[10px] font-semibold text-white">
                          #{orderCount}
                        </span>
                      )}
                    </div>
                  </div>
                </MobileRecordCard>
              );
            }}
            renderTable={() => (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Site</TableHead>
                      <TableHead className="w-36">Event</TableHead>
                      <TableHead className="w-36">Page</TableHead>
                      <TableHead className="w-60">Product</TableHead>
                      <TableHead className="w-52">Details</TableHead>
                      <TableHead className="w-36">IP</TableHead>
                      <TableHead className="w-28">Visitor</TableHead>
                      <TableHead className="w-20 text-right">Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.recent || []).map((e) => {
                      const deviceInfo = [e.device, e.os, e.browser].filter(Boolean).join(' · ') || '—';
                      const platformLabel = shortPlatform(e.source);
                      const pagePath = formatPagePath(e.pageUrl);
                      const productLabel = e.productName || e.productKey || '—';
                      const isReturning = todayStart && flags[e.visitorId]?.firstSeen && new Date(flags[e.visitorId].firstSeen) < todayStart;
                      const orderCount = flags[e.visitorId]?.orders || 0;
                      const siteMeta = siteMetaMap.get(String(e.site || '').toLowerCase());
                      const siteLabel = siteMeta?.label || (e.site ? String(e.site).toUpperCase() : '—');
                      const siteTitle = siteMeta?.title || e.site || '';
                      const siteColorCls = siteMeta?.colorCls || 'bg-blue-600';
                      return (
                        <TableRow key={e._id} className="text-xs">
                          <TableCell>
                            <span
                              className={`inline-flex h-5 items-center rounded px-1.5 text-[10px] font-bold leading-none text-white ${siteColorCls}`}
                              title={siteTitle}
                            >
                              {siteLabel}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                                EVENT_BADGE_STYLE[e.eventType] || 'border-border bg-muted text-foreground'
                              }`}
                            >
                              {LIVE_EVENT_LABELS[e.eventType] || e.eventType}
                            </span>
                          </TableCell>
                          <TableCell className="w-36 max-w-[150px] font-mono text-[11px] text-muted-foreground" title={e.pageUrl || pagePath}>
                            <div className="truncate">{pagePath}</div>
                          </TableCell>
                          <TableCell className="w-60 max-w-[240px]">
                            <div className="truncate font-medium text-foreground" title={productLabel}>
                              {productLabel}
                            </div>
                          </TableCell>
                          <TableCell className="w-52 max-w-[215px]">
                            <div className="truncate text-foreground/85" title={deviceInfo}>{deviceInfo}</div>
                            <div className="mt-0.5 text-[10px] font-medium text-muted-foreground" title={e.source || 'direct'}>
                              {platformLabel}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground" title={e.ipAddress || '—'}>
                            <div className="max-w-[140px] truncate">{e.ipAddress || '—'}</div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              {e.visitorId ? (
                                <button
                                  type="button"
                                  onClick={() => setOpenVisitor(e.visitorId)}
                                  className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground transition hover:bg-primary hover:text-primary-foreground"
                                >
                                  {e.visitorId.slice(-6)}
                                </button>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                              {isReturning && (
                                <span className="rounded bg-amber-500 px-1 py-0.5 text-[10px] font-semibold text-white" title={`Returning · ${flags[e.visitorId].activeDays}d`}>
                                  {flags[e.visitorId].activeDays}d
                                </span>
                              )}
                              {orderCount > 0 && (
                                <span className="rounded bg-green-600 px-1 py-0.5 text-[10px] font-semibold text-white" title={`Ordered ${orderCount}`}>
                                  #{orderCount}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right text-[11px] tabular-nums text-muted-foreground">
                            {formatTime(e.createdAt)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          />
        </CardContent>
      </Card>
      <VisitorSheet visitorId={openVisitor} onClose={() => setOpenVisitor(null)} />
    </div>
  );
};

export default AnalyticsLive;
