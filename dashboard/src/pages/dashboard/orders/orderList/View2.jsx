import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Download, Loader2, PlusCircle } from 'lucide-react';
import { EXPORT_BUTTON_CLASS } from '@/lib/export-button';
import { Button } from '@/components/ui/button';
import { ConfirmDeleteDialog } from '@/components/ui/confirm-delete-dialog';
import { SendOrderInvoiceModal } from '@/components/dashboard/orders/SendOrderInvoiceModal';
import { cn } from '@/lib/utils';
import { BulkActionDialogs } from './BulkActionDialogs';
import { PRIMARY_BUTTON_CLASS } from './constants';
import { OrdersPagination } from './view2/OrdersPagination';
import { OrdersTableV2 } from './view2/OrdersTableV2';
import { OrderQuickView } from './view2/OrderQuickView';
import { PathaoSyncPill } from './view2/PathaoSyncPill';
import { StatCards } from './view2/StatCards';
import { Toolbar } from './view2/Toolbar';
import { PageHeader } from '@/components/ui/page-header';

const ORDER_DESCRIPTIONS = {
  online: 'View, filter, and process storefront orders across all sites.',
  custom: 'Manage manually created phone and WhatsApp custom orders.',
  lead: 'Review, approve, or filter incoming order leads.',
  instore: 'Track and fulfill in-store point-of-sale orders.',
};

// View 2 — card-style layout with quick view sheet, fixed-width table and compact pagination.
const View2 = ({ list }) => {
  const { t } = useTranslation();
  const { title, orderType, showStats, newOrderAction, exporter, pathao, stats, data, pagination, orderActions } = list;
  const description = ORDER_DESCRIPTIONS[orderType] || ORDER_DESCRIPTIONS.online;

  return (
    <div className="page-container flex-1 space-y-5 p-0 md:p-4">
      <div className="space-y-3">
        <PageHeader
          back={false}
          title={t(title.key, title.label)}
          description={t(`orders.subtitle_${orderType}`, description)}
          actions={
            <>
              <div className="flex gap-2">
            {newOrderAction && (
              <Button
                nativeButton={false}
                render={<Link to={newOrderAction.to} />}
                className={cn('h-9 gap-2 px-3 text-sm sm:px-4', PRIMARY_BUTTON_CLASS)}
              >
                <PlusCircle className="size-4" />
                {t(newOrderAction.labelKey, newOrderAction.label)}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={exporter.run}
              disabled={exporter.isExporting}
              className={cn('hidden sm:inline-flex', EXPORT_BUTTON_CLASS)}
            >
              {exporter.isExporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {t('common.export', 'Export')}
            </Button>
          </div>
            </>
          }
        />
        <PathaoSyncPill pathao={pathao} className="hidden sm:inline-flex" />
      </div>

      {showStats && <StatCards stats={stats} />}

      <Toolbar list={list} />

      <div className="md:overflow-hidden md:rounded-lg md:border md:bg-card">
        <OrdersTableV2 list={list} />
      </div>

      <OrdersPagination pagination={pagination} shownCount={data.orders.length} />

      <OrderQuickView list={list} />

      <BulkActionDialogs list={list} />

      <ConfirmDeleteDialog
        open={!!orderActions.deleteTarget}
        onOpenChange={(open) => !open && orderActions.setDeleteTarget(null)}
        onConfirm={orderActions.confirmDelete}
        isDeleting={orderActions.isDeleting}
        title={t('common.delete', 'Delete Order')}
        description={`${t('common.confirm_delete', 'Are you sure you want to delete order')} ${orderActions.deleteTarget?.orderNumber ?? ''}?`}
      />

      <SendOrderInvoiceModal
        open={!!orderActions.invoiceTarget}
        onOpenChange={(open) => !open && orderActions.setInvoiceTarget(null)}
        order={orderActions.invoiceTarget}
      />
    </div>
  );
};

export default View2;
