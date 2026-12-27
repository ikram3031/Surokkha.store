import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Globe,
  MinusCircle,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Timer,
  UserPlus,
  XCircle,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { PageHeader } from '@/components/ui/page-header';
import { ResponsiveDataTable, MobileRecordCard } from '@/components/common/ResponsiveDataTable';
import { StatCard } from './shared';
import { CapiEventsTableCard, EVENT_ORDER, dayLabel, fullTime, timeAgo } from './capiShared';
import { useSitesData } from '@/pages/sites/useSitesData';

const EVENT_ICONS = {
  PageView: Globe,
  ViewContent: Eye,
  AddToCart: ShoppingCart,
  InitiateCheckout: CreditCard,
  Lead: UserPlus,
  Purchase: ShoppingBag,
  'Fake Order': ShieldAlert,
};

// Returns the Lucide icon component for a Meta CAPI event name
const getEventIcon = (eventName) => EVENT_ICONS[eventName] || Activity;

const TODAY_QUERY = 'preset=today';

const GROUP_PALETTE = [
  {
    panelCls: 'border-emerald-500/25 bg-emerald-500/[0.06]',
    cardCls: 'border-emerald-400/20 bg-white/[0.06]',
    badgeCls: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
    dotCls: 'bg-emerald-400',
  },
  {
    panelCls: 'border-sky-500/25 bg-sky-500/[0.06]',
    cardCls: 'border-sky-400/20 bg-white/[0.06]',
    badgeCls: 'border-sky-500/40 bg-sky-500/20 text-sky-300',
    dotCls: 'bg-sky-400',
  },
  {
    panelCls: 'border-violet-500/25 bg-violet-500/[0.06]',
    cardCls: 'border-violet-400/20 bg-white/[0.06]',
    badgeCls: 'border-violet-500/40 bg-violet-500/20 text-violet-300',
    dotCls: 'bg-violet-400',
  },
  {
    panelCls: 'border-amber-500/25 bg-amber-500/[0.06]',
    cardCls: 'border-amber-400/20 bg-white/[0.06]',
    badgeCls: 'border-amber-500/40 bg-amber-500/20 text-amber-300',
    dotCls: 'bg-amber-400',
  },
];

// Today's Meta Conversions API overview: today's totals, last reached Meta per storefront, today's breakdown, and 20/page today's events
const AnalyticsCapiEvents = () => {
  const { t } = useTranslation();
  const { sites } = useSitesData();
  const [totals, setTotals] = useState({});

  const report = useQuery({
    queryKey: ['capi-report', TODAY_QUERY],
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/report?${TODAY_QUERY}`)).data?.data,
    refetchInterval: 60 * 1000,
  });

  const eventNames = useMemo(() => {
    const seen = [...new Set((report.data?.byEvent || []).map((e) => e.eventName))];
    return [...EVENT_ORDER.filter((n) => seen.includes(n)), ...seen.filter((n) => !EVENT_ORDER.includes(n))];
  }, [report.data]);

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

  const siteGroups = useMemo(() => {
    const activeSites = sites.filter((s) => s.status !== 'inactive' && s.isActive !== false);
    return activeSites.map((s, idx) => {
      const palette = GROUP_PALETTE[idx % GROUP_PALETTE.length];
      const slugLower = String(s.slug || '').toLowerCase();
      const prefixLower = String(s.orderPrefix || '').toLowerCase();
      const domainLower = String(s.domain || '').toLowerCase();
      const items = lastSentSorted.filter((e) => {
        const siteVal = String(e.site || '').toLowerCase();
        return siteVal === slugLower || (prefixLower && siteVal === prefixLower) || (domainLower && siteVal === domainLower);
      });
      return {
        key: s.slug || s._id || String(idx),
        label: s.name || s.slug,
        items,
        ...palette,
      };
    });
  }, [sites, lastSentSorted]);

  return (
    <div className="space-y-4">
      <PageHeader
        back={false}
        title={t('analytics.capi', 'Meta Events')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="secondary">
              <Link to="/analytics/capi/drip">
                <Timer className="mr-1.5 h-4 w-4" />
                {t('analytics.capi_drip', 'One-Time Drip')}
              </Link>
            </Button>
            <Button asChild size="sm" variant="default">
              <Link to="/analytics/capi/logs">
                {t('analytics.capi_logs', 'Events Log')}
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard icon={CheckCircle2} label="Sent (Today)" value={totals.sent ?? 0} accent="#10b981" />
        <StatCard icon={XCircle} label="Failed (Today)" value={totals.failed ?? 0} accent="#f43f5e" />
        <StatCard icon={MinusCircle} label="Skipped (Today)" value={totals.skipped ?? 0} accent="#f59e0b" />
        <StatCard icon={Clock} label="Pending (Today)" value={totals.pending ?? 0} accent="#0ea5e9" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t('analytics.capi_last_sent', 'Last reached Meta')}</CardTitle>
          <CardDescription>
            {t('analytics.capi_last_sent_desc', 'The most recent accepted event of each kind, across all time — not limited by the date range.')}
          </CardDescription>
        </CardHeader>
        <CardContent className="min-w-0">
          {lastSentSorted.length === 0 || siteGroups.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t('analytics.capi_none_sent', 'No event has reached Meta yet.')}
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              {siteGroups.map((group) => (
                <div key={group.key} className={`rounded-xl border p-4 min-w-0 ${group.panelCls}`}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${group.dotCls}`} />
                      <span className="text-sm font-semibold tracking-wide truncate">{group.label}</span>
                    </div>
                    <Badge variant="outline" className={`text-[11px] font-semibold tabular-nums shrink-0 ${group.badgeCls}`}>
                      {group.items.length} events
                    </Badge>
                  </div>
                  {group.items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">No events yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.items.map((e) => {
                        const EventIcon = getEventIcon(e.eventName);
                        return (
                          <div key={`${e.eventName}-${e.site}`} className={`rounded-lg border p-3 min-w-0 ${group.cardCls}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-semibold">{e.eventName}</span>
                              <span
                                title={e.eventName}
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${group.badgeCls}`}
                              >
                                <EventIcon className="h-3.5 w-3.5" />
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-foreground/80" title={fullTime(e.sentAt)}>{timeAgo(e.sentAt)}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">{e.total} sent in total</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader className="pb-3">
          <CardTitle>{t('analytics.capi_daily', 'Today breakdown')}</CardTitle>
          <CardDescription>{t('analytics.capi_daily_desc', 'How many of each event went out today.')}</CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 min-w-0">
          <ResponsiveDataTable
            rows={dailyRows}
            emptyTitle={t('common.no_data', 'Nothing today yet.')}
            emptyDescription="Today's Meta CAPI event breakdown will appear here as events are sent."
            renderMobileCard={(row) => (
              <MobileRecordCard key={row.day}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-foreground">{dayLabel(row.day)}</span>
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-foreground">{row.total} total</span>
                    {row.failed > 0 && <span className="font-semibold text-rose-600">{row.failed} failed</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] tabular-nums">
                  {eventNames.map((name) =>
                    row.events[name] ? (
                      <Badge key={name} variant="outline" className="font-normal">
                        {name}: {row.events[name]}
                      </Badge>
                    ) : null
                  )}
                </div>
              </MobileRecordCard>
            )}
            renderTable={() => (
              <div className="overflow-x-auto">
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
              </div>
            )}
          />
        </CardContent>
      </Card>

      <CapiEventsTableCard
        title={t('analytics.capi_events_today', "Today's Events")}
        description={t('analytics.capi_events_desc', 'Click a row to see what was sent to Meta and what Meta replied.')}
        baseQuery={TODAY_QUERY}
        limit={20}
        eventNames={eventNames.length ? eventNames : EVENT_ORDER}
        onTotalsChange={setTotals}
        headerAction={
          <Button asChild size="sm" variant="outline">
            <Link to="/analytics/capi/logs">
              {t('analytics.capi_view_all_logs', 'All Events Log')}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />
    </div>
  );
};

export default AnalyticsCapiEvents;
