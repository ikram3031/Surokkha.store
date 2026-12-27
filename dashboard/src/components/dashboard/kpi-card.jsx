import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// Renders individual key performance indicator summary card with trend styling
export const KpiCard = ({
  title,
  value,
  icon: Icon,
  trend,
  trendDirection,
  subtext,
  headerClassName,
  iconClassName,
}) => {
  const { t } = useTranslation();
  const cleanTrend = String(trend ?? '0.0').trim().replace(/^[+-]+/, '').replace(/%$/, '');
  const sign = trendDirection === 'up' ? '+' : trendDirection === 'down' ? '-' : '';

  return (
    <Card className="pt-0 gap-3">
      <CardHeader
        className={cn(
          'flex flex-row items-center justify-between space-y-0 border-b border-primary/20 bg-primary/10 py-3 [.border-b]:pb-3',
          headerClassName
        )}
      >
        <CardTitle className="text-xs sm:text-sm font-medium">{title}</CardTitle>
        <Icon className={cn('h-4 w-4 text-primary shrink-0', iconClassName)} />
      </CardHeader>
      <CardContent className="pt-1">
        <div className="text-xl sm:text-2xl font-bold tabular-nums">{value}</div>
        <p
          className={cn(
            'text-xs mt-1 tabular-nums',
            trendDirection === 'up' && 'text-emerald-500',
            trendDirection === 'down' && 'text-destructive',
            trendDirection === 'neutral' && 'text-muted-foreground'
          )}
        >
          {sign}{cleanTrend}% {subtext || t('overview.growth', 'from last month')}
        </p>
      </CardContent>
    </Card>
  );
};
