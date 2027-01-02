import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrderCountsByRange } from '@/hooks/use-order-counts';
import { useMotionSettings } from '@/components/motion/useMotionSettings';

// Formats a YYYY-MM-DD date string in UTC so local browser timezones never shift the day
const formatUtcDate = (dateStr, locale) =>
  new Date(`${dateStr}T00:00:00Z`).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

// Formats Y-axis ticks as compact BDT currency or integer counts
const formatYAxisTick = (value, isCurrency) => {
  if (!isCurrency) {
    return `${value}`;
  }
  if (value >= 1000) {
    const thousands = value / 1000;
    return `৳${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`;
  }
  return `৳${value}`;
};

// Formats tooltip values as BDT currency or integer counts, showing a dash for null future days
const formatTooltipValue = (value, name, isCurrency) => {
  if (value === null || value === undefined) {
    return ['—', name];
  }
  const formatted = isCurrency
    ? `৳${Math.round(Number(value)).toLocaleString()}`
    : Math.round(Number(value)).toLocaleString();
  return [formatted, name];
};

// Renders the daily order and revenue trends line chart with Overview, Sale, and Completed tabs
export const RevenueChart = ({ filter }) => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('overview');
  const { data: counts = [], isLoading } = useOrderCountsByRange(filter);
  const { isEnabled, shouldAnimate, presetConfig } = useMotionSettings();
  const chartAnimated = isEnabled('chartAnimation') && shouldAnimate;
  const animationDuration = Math.round((presetConfig.cardDuration || 0.24) * 2000);

  const locale = i18n.language?.startsWith('bn') ? 'bn-BD' : undefined;

  const data = (counts || []).map((c) => ({
    name: formatUtcDate(c.date, locale),
    placed: c.isFuture ? null : (c.placed ?? c.count ?? null),
    delivered: c.isFuture ? null : (c.delivered ?? null),
    orderAmount: c.isFuture ? null : (c.orderAmount ?? null),
    paidAmount: c.isFuture ? null : (c.paidAmount ?? null),
    completedAmount: c.isFuture ? null : (c.completedAmount ?? null),
  }));

  const tabs = [
    { id: 'overview', label: t('overview.tab_overview', 'Overview') },
    { id: 'sale', label: t('overview.tab_sale', 'Sale') },
    { id: 'completed', label: t('overview.tab_completed', 'Completed') },
  ];

  const tabConfigs = {
    overview: {
      isCurrency: false,
      primary: {
        dataKey: 'placed',
        name: t('overview.orders_placed', 'Orders'),
      },
      secondary: {
        dataKey: 'delivered',
        name: t('overview.delivered', 'Delivered'),
      },
    },
    sale: {
      isCurrency: true,
      primary: {
        dataKey: 'orderAmount',
        name: t('overview.order_amount', 'Order Amount'),
      },
      secondary: {
        dataKey: 'paidAmount',
        name: t('overview.paid_amount', 'Paid Amount'),
      },
    },
    completed: {
      isCurrency: true,
      primary: {
        dataKey: 'completedAmount',
        name: t('overview.completed_amount', 'Completed Amount'),
      },
      secondary: null,
    },
  };

  const activeConfig = tabConfigs[activeTab] || tabConfigs.overview;

  return (
    <Card className="col-span-1 rounded-[20px] border border-border bg-card ring-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle>{t('overview.sales_analytics', 'Orders')}</CardTitle>
          <CardDescription>{t('overview.sales_overview', 'Daily order counts for the selected period.')}</CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-[13px] border border-border/60 bg-background p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[32px] cursor-pointer rounded-[10px] px-3 py-1 text-[13px] transition-colors md:min-h-[30px] ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'font-medium text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="px-3 sm:px-6">
        {isLoading ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : data.length === 0 ? (
          <div className="flex h-24 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <BarChart3 className="h-6 w-6 text-primary" />
            <span>{t('overview.no_chart_data', 'No chart data for this period.')}</span>
          </div>
        ) : (
          <>
            <div className="h-[260px] w-full sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{
                    top: 5,
                    right: 10,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    width={activeConfig.isCurrency ? 52 : 34}
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => formatYAxisTick(value, activeConfig.isCurrency)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--popover)',
                      borderColor: 'var(--border)',
                      color: 'var(--popover-foreground)',
                      borderRadius: '8px',
                    }}
                    formatter={(value, name) => formatTooltipValue(value, name, activeConfig.isCurrency)}
                  />
                  <Line
                    type="monotone"
                    dataKey={activeConfig.primary.dataKey}
                    name={activeConfig.primary.name}
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: 'var(--chart-1)' }}
                    activeDot={{ r: 6, fill: 'var(--chart-1)' }}
                    connectNulls={false}
                    isAnimationActive={chartAnimated}
                    animationDuration={animationDuration}
                  />
                  {activeConfig.secondary && (
                    <Line
                      type="monotone"
                      dataKey={activeConfig.secondary.dataKey}
                      name={activeConfig.secondary.name}
                      stroke="var(--chart-2)"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: 'var(--chart-2)' }}
                      activeDot={{ r: 6, fill: 'var(--chart-2)' }}
                      connectNulls={false}
                      isAnimationActive={chartAnimated}
                      animationDuration={animationDuration}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {activeConfig.secondary && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-1)' }} />
                  <span>{activeConfig.primary.name}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--chart-2)' }} />
                  <span>{activeConfig.secondary.name}</span>
                </span>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default RevenueChart;
