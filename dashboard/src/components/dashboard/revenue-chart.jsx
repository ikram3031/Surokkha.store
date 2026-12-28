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

// Renders the daily order trends line chart using theme variables and a compact empty state
export const RevenueChart = ({ filter }) => {
  const { t, i18n } = useTranslation();
  const { data: counts = [], isLoading } = useOrderCountsByRange(filter);

  const locale = i18n.language?.startsWith('bn') ? 'bn-BD' : undefined;

  const data = (counts || []).map((c) => ({
    name: new Date(c.date).toLocaleDateString(locale, { month: 'short', day: 'numeric' }),
    count: c.count,
  }));

  return (
    <Card className="col-span-1 rounded-[20px] border border-border bg-card ring-0">
      <CardHeader>
        <CardTitle>{t('overview.sales_analytics', 'Orders')}</CardTitle>
        <CardDescription>{t('overview.sales_overview', 'Daily order counts for the selected period.')}</CardDescription>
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
                  width={28}
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--popover)',
                    borderColor: 'var(--border)',
                    color: 'var(--popover-foreground)',
                    borderRadius: '8px',
                  }}
                  formatter={(value) => [value, t('overview.orders', 'Orders')]}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: 'var(--primary)' }}
                  activeDot={{ r: 6, fill: 'var(--primary)' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RevenueChart;
