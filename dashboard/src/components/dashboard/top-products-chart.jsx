import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Package, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { useTopProducts } from '@/hooks/use-top-products';
import { useMotionSettings } from '@/components/motion/useMotionSettings';

const METRICS = {
  unitsSold: { label: 'Units', format: (v) => Number(v || 0).toLocaleString() },
  salesAmount: { label: 'Amount', format: (v) => `৳${Number(v || 0).toLocaleString()}` },
};

const BAR_COLORS = [
  'var(--info)',
  'var(--success)',
  'var(--warning)',
  'var(--primary)',
  'color-mix(in oklab, var(--info) 60%, var(--success))',
  'color-mix(in oklab, var(--primary) 70%, var(--info))',
  'color-mix(in oklab, var(--warning) 65%, var(--primary))',
  'color-mix(in oklab, var(--success) 65%, var(--primary))',
];

const chartConfig = {
  unitsSold: { label: 'Units sold', color: 'var(--primary)' },
  salesAmount: { label: 'Sales amount', color: 'var(--primary)' },
  label: { color: 'var(--primary-foreground)' },
};

// Renders a horizontal bar chart of best-selling products switchable between units and amount
export const TopProductsChart = ({ filter }) => {
  const { t } = useTranslation();
  const [metric, setMetric] = useState('unitsSold');
  const { data: products = [], isLoading } = useTopProducts(filter, 8);
  const { isEnabled, shouldAnimate, presetConfig } = useMotionSettings();
  const chartAnimated = isEnabled('chartAnimation') && shouldAnimate;
  const animationDuration = Math.round((presetConfig.cardDuration || 0.24) * 2000);

  const chartData = [...products]
    .sort((a, b) => Number(b[metric] || 0) - Number(a[metric] || 0))
    .map((p) => ({ ...p, shortName: p.name?.length > 28 ? `${p.name.slice(0, 27)}…` : p.name }));
  const top = chartData[0];

  return (
    <Card className="col-span-1 flex min-w-0 flex-col rounded-[20px] border border-border bg-card ring-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle>{t('overview.top_products', 'Trending Products')}</CardTitle>
          <CardDescription>{t('overview.top_products_desc', 'Best sellers in the selected period')}</CardDescription>
        </div>
        <div className="inline-flex shrink-0 gap-1 rounded-[11px] border border-border/60 bg-background p-1 text-xs">
          {Object.entries(METRICS).map(([key, m]) => (
            <button
              key={key}
              type="button"
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
              className={`cursor-pointer rounded-[8px] px-2.5 py-1 transition-colors ${
                metric === key
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'font-medium text-muted-foreground hover:text-foreground'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        {isLoading ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : chartData.length === 0 ? (
          <div className="flex h-24 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Package className="h-6 w-6 text-primary" />
            <span>{t('overview.no_chart_data', 'No chart data for this period.')}</span>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto w-full"
            style={{ height: Math.max(220, chartData.length * 44) }}
          >
            <BarChart accessibilityLayer data={chartData} layout="vertical" margin={{ right: 64 }}>
              <CartesianGrid horizontal={false} />
              <YAxis dataKey="shortName" type="category" tickLine={false} axisLine={false} hide />
              <XAxis dataKey={metric} type="number" hide />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator="line"
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.name}
                    formatter={(value, _name, item) => (
                      <div className="flex w-full justify-between gap-4">
                        <span className="text-muted-foreground">{chartConfig[metric].label}</span>
                        <span className="font-mono font-medium tabular-nums">{METRICS[metric].format(value)}</span>
                        <span className="text-muted-foreground">{item?.payload?.orderCount} orders</span>
                      </div>
                    )}
                  />
                }
              />
              <Bar
                dataKey={metric}
                radius={4}
                minPointSize={140}
                isAnimationActive={chartAnimated}
                animationDuration={animationDuration}
              >
                {chartData.map((p, i) => (
                  <Cell key={p._id || p.name} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                ))}
                <LabelList dataKey="shortName" position="insideLeft" offset={8} className="fill-(--color-label) font-medium" fontSize={12} />
                <LabelList
                  dataKey={metric}
                  position="right"
                  offset={8}
                  className="fill-foreground"
                  fontSize={12}
                  formatter={METRICS[metric].format}
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
      {top && (
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="flex items-center gap-2 font-medium leading-none">
            {top.name} leads with {METRICS[metric].format(top[metric])} <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          <div className="leading-none text-muted-foreground">
            {t('overview.top_products_note', 'Cancelled, fake and returned orders are excluded')}
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default TopProductsChart;
