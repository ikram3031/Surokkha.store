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
import { DollarSign, Users, CreditCard, Activity } from 'lucide-react';
import { useDashboardKpi } from '@/hooks/use-dashboard-kpi';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import { PageHeader } from '@/components/ui/page-header';

// Renders the main store metrics overview page with sales charts and KPI indicators
const DashboardPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  // The Meta events card reads the analytics API, so it is shown to whoever may see analytics
  const showCapiEvents = hasMenuAccess(user, 'analytics');
  const [filter, setFilter] = useState(DEFAULT_RANGE_FILTER);
  const { data: stats, isLoading } = useDashboardKpi(filter);

  // Formats trend indicator direction for KPI tiles
  const getTrendDirection = (val) => {
    const num = parseFloat(val);
    if (isNaN(num) || num === 0) return 'neutral';
    return num > 0 ? 'up' : 'down';
  };

  const trendText = t('overview.growth', 'vs last period');

  return (
    <div className="flex-1 space-y-4 sm:space-y-6">
      <PageHeader
        back={false}
        title={t('nav.overview', 'Overview')}
        actions={
          <>
            <DashboardRangePicker value={filter} onChange={setFilter} />
          </>
        }
      />
      
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('overview.total_revenue', 'Total Sales')}
          value={isLoading ? <Skeleton className="h-8 w-24" /> : `৳${(stats?.sales ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={DollarSign}
          trend={stats?.trends?.sales ?? '0.0'}
          trendDirection={getTrendDirection(stats?.trends?.sales)}
          subtext={trendText}
          iconClassName="text-emerald-400"
        />
        <KpiCard
          title={t('overview.delivered_orders', 'Total Completed Orders')}
          value={isLoading ? <Skeleton className="h-8 w-16" /> : `${stats?.completedOrders ?? 0}`}
          icon={CreditCard}
          trend={stats?.trends?.orders ?? '0.0'}
          trendDirection={getTrendDirection(stats?.trends?.orders)}
          subtext={trendText}
          iconClassName="text-sky-400"
        />
        <KpiCard
          title={t('overview.avg_order_value', 'Average Order Value')}
          value={isLoading ? <Skeleton className="h-8 w-24" /> : `৳${(stats?.aov ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          icon={Activity}
          trend={stats?.trends?.aov ?? '0.0'}
          trendDirection={getTrendDirection(stats?.trends?.aov)}
          subtext={trendText}
          iconClassName="text-amber-400"
        />
        <KpiCard
          title={t('dashboard.total_members', 'Total Customers')}
          value={isLoading ? <Skeleton className="h-8 w-16" /> : `${stats?.members ?? 0}`}
          icon={Users}
          trend={stats?.trends?.members ?? '0.0'}
          trendDirection={getTrendDirection(stats?.trends?.members)}
          subtext={trendText}
          iconClassName="text-violet-400"
        />
      </div>

      <OrdersInsight filter={filter} />
      
      <div className="grid gap-4 grid-cols-1">
        <RevenueChart filter={filter} />
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <RecentOrdersCard />
        {showCapiEvents ? <RecentCapiEventsCard /> : null}
      </div>

      <div className="grid gap-4 grid-cols-1">
        <TopProductsChart filter={filter} />
      </div>
    </div>
  );
};

export default DashboardPage;
