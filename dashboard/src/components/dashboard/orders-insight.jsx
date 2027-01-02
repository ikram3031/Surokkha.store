import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrderInsight } from '@/hooks/use-order-insight';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';
import { useMotionSettings } from '@/components/motion/useMotionSettings';

const STATUSES = [
  { id: 'completed', key: 'orders.status_delivered', label: 'Delivered', color: 'var(--success)' },
  { id: 'shipped', key: 'orders.status_shipped', label: 'Shipped', color: 'var(--info)' },
  { id: 'processing', key: 'orders.status_processing', label: 'Processing', color: 'var(--warning)' },
  { id: 'pending', key: 'orders.status_pending', label: 'Pending', color: 'var(--muted-foreground)' },
  {
    id: 'hold',
    key: 'orders.status_hold',
    label: 'On hold',
    color: 'color-mix(in oklab, var(--info) 55%, var(--destructive))',
  },
  {
    id: 'return',
    key: 'orders.status_returned',
    label: 'Returned',
    color: 'color-mix(in oklab, var(--warning) 55%, var(--destructive))',
  },
  { id: 'cancelled', key: 'orders.status_canceled', label: 'Canceled', color: 'var(--destructive)' },
];

// Formats a numeric value as BDT currency
const money = (v) => `৳${Number(v || 0).toLocaleString()}`;

// Computes rounded percentage share relative to total orders
const pct = (n, total) => (total ? ((n / total) * 100).toFixed(1) : '0.0');

// Renders the orders insight card with mobile compact breakdown and desktop donut chart
export const OrdersInsight = ({ filter }) => {
  const { t } = useTranslation();
  const [view, setView] = useState('insight');
  const { data, isLoading } = useOrderInsight(filter);
  const { isEnabled, shouldAnimate, presetConfig } = useMotionSettings();
  const chartAnimated = isEnabled('chartAnimation') && shouldAnimate;
  const animationDuration = Math.round((presetConfig.cardDuration || 0.24) * 2000);

  const counts = data?.statusCounts || {};
  const amounts = data?.statusAmounts || {};

  const rows = STATUSES.map((s) => ({
    ...s,
    name: t(s.key, s.label),
    count: Number(counts[s.id] || 0),
    amount: Number(amounts[s.id] || 0),
  }));
  const totalOrders = rows.reduce((sum, r) => sum + r.count, 0);
  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const chartData = rows.filter((r) => r.count > 0);

  const summary = [
    { label: t('overview.total_orders', 'Total Orders'), value: totalOrders.toLocaleString() },
    { label: t('overview.total_amount', 'Total Amount'), value: money(totalAmount) },
    { label: t('overview.delivery_rate', 'Delivery Rate'), value: `${pct(byId.completed.count, totalOrders)}%` },
    { label: t('overview.return_rate', 'Return Rate'), value: `${pct(byId.return.count, totalOrders)}%` },
    { label: t('overview.cancel_rate', 'Cancel Rate'), value: `${pct(byId.cancelled.count, totalOrders)}%` },
  ];

  const tabs = [
    { id: 'insight', label: t('overview.insight', 'Insight') },
    { id: 'summary', label: t('overview.summary', 'Summary') },
  ];

  return (
    <Card className="rounded-[20px] border border-border bg-card ring-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
        <CardTitle className="text-xl">{t('nav.orders', 'Orders')}</CardTitle>
        <div className="flex shrink-0 items-center gap-1 rounded-[13px] border border-border/60 bg-background p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={view === tab.id}
              onClick={() => setView(tab.id)}
              className={`min-h-[32px] cursor-pointer rounded-[10px] px-3 py-1 text-[13px] transition-colors md:min-h-[30px] ${
                view === tab.id
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'font-medium text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="border-t border-border pt-4 md:pt-5">
        {isLoading ? (
          <>
            <div className="space-y-2.5 md:hidden">
              <Skeleton className="h-10 w-full" />
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
            <div className="hidden gap-6 md:grid md:grid-cols-[220px_1fr]">
              <Skeleton className="mx-auto h-[200px] w-[200px] rounded-full" />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="md:hidden">
              {view === 'insight' ? (
                <div>
                  <div className="flex items-center gap-3 border-b border-border pb-3">
                    <span className="mr-auto text-[13px] text-muted-foreground">
                      {t('overview.total_orders', 'Total Orders')}
                    </span>
                    <strong className="text-xl font-bold tabular-nums text-foreground">
                      <AnimatedCounter value={totalOrders} />
                    </strong>
                    <span className="border-l border-border pl-3 text-[15px] font-semibold tabular-nums text-foreground">
                      <AnimatedCounter value={totalAmount} prefix="৳" />
                    </span>
                  </div>
                  <div className="divide-y divide-border/70">
                    {rows.map((r) => (
                      <div
                        key={r.id}
                        className="grid min-h-[37px] grid-cols-[minmax(0,1.5fr)_minmax(2.25rem,auto)_minmax(3.25rem,auto)_minmax(4.25rem,auto)] items-center gap-2 py-1.5 text-right text-[13px]"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-left">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                          <span className="truncate text-foreground">{r.name}</span>
                        </span>
                        <strong className="font-semibold tabular-nums text-foreground">
                          <AnimatedCounter value={r.count} />
                        </strong>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {pct(r.count, totalOrders)}%
                        </span>
                        <span className="tabular-nums text-foreground">
                          <AnimatedCounter value={r.amount} prefix="৳" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {summary.map((s) => (
                    <div key={s.label} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-muted-foreground">{s.label}</span>
                      <strong className="font-semibold tabular-nums text-foreground">{s.value}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden items-center gap-6 md:grid md:grid-cols-[220px_1fr]">
              <div className="relative mx-auto h-[200px] w-[200px]">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 200, height: 200 }}>
                  <PieChart>
                    <Pie
                      data={chartData.length ? chartData : [{ name: '-', count: 1, color: 'var(--muted)' }]}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={chartData.length > 1 ? 2 : 0}
                      stroke="transparent"
                      isAnimationActive={chartAnimated}
                      animationDuration={animationDuration}
                    >
                      {(chartData.length ? chartData : [{ color: 'var(--muted)' }]).map((e, i) => (
                        <Cell key={i} fill={e.color} />
                      ))}
                    </Pie>
                    {chartData.length > 0 && (
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--popover)',
                          borderColor: 'var(--border)',
                          color: 'var(--popover-foreground)',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                        formatter={(value, name) => [`${value} (${pct(value, totalOrders)}%)`, name]}
                      />
                    )}
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-muted-foreground">{t('overview.total_orders', 'Total Orders')}</span>
                  <span className="text-3xl font-bold tabular-nums">
                    <AnimatedCounter value={totalOrders} />
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    <AnimatedCounter value={totalAmount} prefix="৳" />
                  </span>
                </div>
              </div>

              {view === 'insight' ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
                  {rows.map((r) => (
                    <div key={r.id} className="min-w-0">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                        <span className="truncate">{r.name}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-bold tabular-nums">
                          <AnimatedCounter value={r.count} />
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
                          {pct(r.count, totalOrders)}%
                        </span>
                      </div>
                      <div className="mt-0.5 text-sm tabular-nums text-muted-foreground">
                        <AnimatedCounter value={r.amount} prefix="৳" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-border/70">
                  {summary.map((s) => (
                    <div key={s.label} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-muted-foreground">{s.label}</span>
                      <strong className="font-semibold tabular-nums text-foreground">{s.value}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default OrdersInsight;
