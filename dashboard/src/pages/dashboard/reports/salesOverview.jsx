import { useTranslation } from 'react-i18next';
import { BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { OrderFulfillmentChart } from '@/components/dashboard/order-fulfillment-chart';

// Renders the Sales Overview report page with the Order Placed vs Delivered chart
const SalesOverviewPage = () => {
  const { t } = useTranslation();

  return (
    <div className="flex-1 space-y-4 sm:space-y-6">
      <PageHeader
        icon={<BarChart3 />}
        title={t('reports.sales_overview', 'Sales Overview')}
        description={t('reports.sales_overview_desc', 'Order placement and delivery performance over time.')}
      />

      <div className="grid gap-4 grid-cols-1">
        <OrderFulfillmentChart />
      </div>
    </div>
  );
};

export default SalesOverviewPage;
