import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DashboardRangePicker } from '@/components/dashboard/dashboard-range-picker';
import { DEFAULT_RANGE_FILTER } from '@/lib/dashboard-range';
import { OrdersInsight } from '@/components/dashboard/orders-insight';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { RecentOrdersCard } from '@/components/dashboard/recent-orders-card';
import { RecentCapiEventsCard } from '@/components/dashboard/recent-capi-events-card';
import { TopProductsChart } from '@/components/dashboard/top-products-chart';
import { BarChart3, Package, Users } from 'lucide-react';
import { useDashboardKpi } from '@/hooks/use-dashboard-kpi';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import { AnimatedContainer } from '@/components/motion/AnimatedContainer';
import { AnimatedCard } from '@/components/motion/AnimatedCard';
import { AnimatedCounter } from '@/components/motion/AnimatedCounter';

// Formats trend indicator direction for KPI tiles
const getTrendDirection = (val) => {
  const num = parseFloat(val);
  if (isNaN(num) || num === 0) return 'neutral';
  return num > 0 ? 'up' : 'down';
};

// Renders the main store metrics overview page with sales charts and KPI indicators
const DashboardPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const showCapiEvents = hasMenuAccess(user, 'analytics');
  const [filter, setFilter] = useState(DEFAULT_RANGE_FILTER);
  const { data: stats, isLoading } = useDashboardKpi(filter);
  const trendText = t('overview.growth', 'vs last period');

  return (
    <AnimatedContainer className="flex-1 space-y-4 sm:space-y-5">
      <AnimatedCard className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[27px]">
          {t('nav.overview', 'Overview')}
        </h1>
        <DashboardRangePicker value={filter} onChange={setFilter} />
      </AnimatedCard>

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        <AnimatedCard className="lg:col-span-5">
          <KpiCard
            variant="hero"
            title={t('overview.total_revenue', 'Total Revenue')}
            value={
              isLoading ? (
                <Skeleton className="h-9 w-36 bg-primary-foreground/20" />
              ) : (
                <AnimatedCounter value={stats?.sales ?? 0} prefix="৳" decimals={2} />
              )
            }
            trend={stats?.trends?.sales ?? '0.0'}
            trendDirection={getTrendDirection(stats?.trends?.sales)}
            subtext={trendText}
          />
        </AnimatedCard>
        <div className="grid grid-cols-[1fr_1.13fr_1fr] gap-2 sm:grid-cols-3 sm:gap-4 lg:col-span-7">
          <AnimatedCard className="h-full">
            <KpiCard
              title={t('overview.delivered_orders', 'Delivered Orders')}
              value={isLoading ? <Skeleton className="h-7 w-14" /> : <AnimatedCounter value={stats?.completedOrders ?? 0} />}
              icon={Package}
              trend={stats?.trends?.orders ?? '0.0'}
              trendDirection={getTrendDirection(stats?.trends?.orders)}
              subtext={trendText}
              tone="var(--info)"
            />
          </AnimatedCard>
          <AnimatedCard className="h-full">
            <KpiCard
              title={t('overview.avg_order_value', 'Avg Order Value')}
              value={
                isLoading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  <AnimatedCounter value={stats?.aov ?? 0} prefix="৳" decimals={2} />
                )
              }
              icon={BarChart3}
              trend={stats?.trends?.aov ?? '0.0'}
              trendDirection={getTrendDirection(stats?.trends?.aov)}
              subtext={trendText}
              tone="var(--warning)"
            />
          </AnimatedCard>
          <AnimatedCard className="h-full">
            <KpiCard
              title={t('dashboard.total_members', 'Customer List')}
              value={isLoading ? <Skeleton className="h-7 w-14" /> : <AnimatedCounter value={stats?.members ?? 0} />}
              icon={Users}
              trend={stats?.trends?.members ?? '0.0'}
              trendDirection={getTrendDirection(stats?.trends?.members)}
              subtext={trendText}
              tone="var(--chart-2)"
            />
          </AnimatedCard>
        </div>
      </div>

      <AnimatedCard>
        <OrdersInsight filter={filter} />
      </AnimatedCard>

      <AnimatedCard className="grid grid-cols-1 gap-4">
        <RevenueChart filter={filter} />
      </AnimatedCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnimatedCard>
          <RecentOrdersCard />
        </AnimatedCard>
        {showCapiEvents ? (
          <AnimatedCard>
            <RecentCapiEventsCard />
          </AnimatedCard>
        ) : null}
      </div>

      <AnimatedCard className="grid grid-cols-1 gap-4">
        <TopProductsChart filter={filter} />
      </AnimatedCard>
    </AnimatedContainer>
  );
};

export default DashboardPage;
