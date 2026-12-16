import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { ArrowRight, CheckCircle2, XCircle, MinusCircle, Clock, Timer } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from './shared';
import { CapiEventsTableCard, EVENT_ORDER, dayLabel, fullTime, timeAgo } from './capiShared';

const TODAY_QUERY = 'preset=today';

// Today's Meta Conversions API overview: today's totals, last reached Meta (Shop vs Store), today's breakdown, and 20/page today's events
const AnalyticsCapiEvents = () => {
  const { t } = useTranslation();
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

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi', 'Meta Events')}
        description={t('analytics.capi_today_desc', "Today's Conversions API events sent to Meta. Open Events Log for full history.")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/analytics/capi/drip">
                <Timer className="mr-1.5 h-4 w-4" />
                {t('analytics.capi_drip', 'One-Time Drip')}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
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
        <CardContent>
          {lastSentSorted.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t('analytics.capi_none_sent', 'No event has reached Meta yet.')}
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {[
                {
                  key: 'shop',
                  label: 'Shop',
                  items: lastSentSorted.filter((e) => String(e.site || '').toLowerCase() === 'shop'),
                  panelCls: 'border-emerald-500/25 bg-emerald-500/[0.06]',
                  cardCls: 'border-emerald-400/20 bg-white/[0.06]',
                  badgeCls: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
                  dotCls: 'bg-emerald-400',
                },
                {
                  key: 'store',
                  label: 'Store',
                  items: lastSentSorted.filter((e) => String(e.site || '').toLowerCase() !== 'shop'),
                  panelCls: 'border-sky-500/25 bg-sky-500/[0.06]',
                  cardCls: 'border-sky-400/20 bg-white/[0.06]',
                  badgeCls: 'border-sky-500/40 bg-sky-500/20 text-sky-300',
                  dotCls: 'bg-sky-400',
                },
              ].map((group) => (
                <div key={group.key} className={`rounded-xl border p-4 ${group.panelCls}`}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${group.dotCls}`} />
                      <span className="text-sm font-semibold tracking-wide">{group.label}</span>
                    </div>
                    <Badge variant="outline" className={`text-[11px] font-semibold ${group.badgeCls}`}>
                      {group.items.length} events
                    </Badge>
                  </div>
                  {group.items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">No events yet.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {group.items.map((e) => (
                        <div key={`${e.eventName}-${e.site}`} className={`rounded-lg border p-3 ${group.cardCls}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{e.eventName}</span>
                            <Badge variant="outline" className={`shrink-0 text-[10px] font-semibold ${group.badgeCls}`}>
                              {e.site}
                            </Badge>
                          </div>
                          <p className="mt-1 text-sm text-foreground/80" title={fullTime(e.sentAt)}>{timeAgo(e.sentAt)}</p>
                          <p className="text-xs text-muted-foreground">{e.total} sent in total</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t('analytics.capi_daily', 'Today breakdown')}</CardTitle>
          <CardDescription>{t('analytics.capi_daily_desc', 'How many of each event went out today.')}</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {dailyRows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t('common.no_data', 'Nothing today yet.')}</p>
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
