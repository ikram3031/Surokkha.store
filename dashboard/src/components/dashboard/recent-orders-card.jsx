import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronUp, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrders } from '@/hooks/use-orders';
import { useIsMobile } from '@/hooks/use-mobile';
import { useMotionSettings } from '@/components/motion/useMotionSettings';

const STATUS_META = {
  completed: { tone: 'var(--success)', key: 'orders.status_delivered', label: 'Delivered' },
  delivered: { tone: 'var(--success)', key: 'orders.status_delivered', label: 'Delivered' },
  shipped: { tone: 'var(--info)', key: 'orders.status_shipped', label: 'Shipped' },
  processing: { tone: 'var(--warning)', key: 'orders.status_processing', label: 'Processing' },
  confirmed: { tone: 'var(--warning)', key: 'orders.status_confirmed', label: 'Confirmed' },
  pending: { tone: 'var(--muted-foreground)', key: 'orders.status_pending', label: 'Pending' },
  hold: {
    tone: 'color-mix(in oklab, var(--info) 55%, var(--destructive))',
    key: 'orders.status_hold',
    label: 'On hold',
  },
  return: {
    tone: 'color-mix(in oklab, var(--warning) 55%, var(--destructive))',
    key: 'orders.status_returned',
    label: 'Returned',
  },
  returned: {
    tone: 'color-mix(in oklab, var(--warning) 55%, var(--destructive))',
    key: 'orders.status_returned',
    label: 'Returned',
  },
  cancelled: { tone: 'var(--destructive)', key: 'orders.status_canceled', label: 'Canceled' },
  canceled: { tone: 'var(--destructive)', key: 'orders.status_canceled', label: 'Canceled' },
};

const MOBILE_COLLAPSED_LIMIT = 4;
const DESKTOP_LIMIT = 9;

// Resolves theme status tone and localized label for an order status
const getStatusMeta = (t, status) => {
  const entry = STATUS_META[status];
  if (entry) {
    return { tone: entry.tone, label: t(entry.key, entry.label) };
  }
  const fallback = status ? status.charAt(0).toUpperCase() + status.slice(1) : t('orders.status_pending', 'Pending');
  return { tone: 'var(--primary)', label: fallback };
};

// Renders recent orders (4 with inline toggle on mobile, 9 by default on desktop)
export const RecentOrdersCard = () => {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const [expanded, setExpanded] = useState(false);
  const { data: ordersData, isLoading } = useOrders({ limit: DESKTOP_LIMIT, page: 1 });
  const { isEnabled, shouldAnimate, presetConfig } = useMotionSettings();
  const staggerActive = isEnabled('cardStagger') && shouldAnimate;
  const visibleLimit = isMobile && !expanded ? MOBILE_COLLAPSED_LIMIT : DESKTOP_LIMIT;
  const orders = (ordersData?.data || []).slice(0, visibleLimit);
  const listVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: presetConfig.staggerDelay,
      },
    },
  };
  const rowVariants = {
    hidden: { opacity: 0, y: Math.min(8, presetConfig.pageSlideY) },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: presetConfig.cardDuration,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <Card className="col-span-1 flex min-w-0 flex-col rounded-[20px] border border-border bg-card ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle>{t('overview.recent_orders', 'Recent Orders')}</CardTitle>
          <CardDescription>{t('overview.recent_orders_subtitle', 'Latest orders placed across your storefronts.')}</CardDescription>
        </div>
        {isMobile ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[9px] bg-primary/12 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            {expanded ? t('common.show_less', 'Show less') : t('common.view_all', 'View All')}
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <Link
            to="/dashboard/orders"
            className="inline-flex shrink-0 items-center gap-1 rounded-[9px] bg-primary/12 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
          >
            {t('common.view_all', 'View All')}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: visibleLimit }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : orders.length > 0 ? (
          <>
            <motion.div
              initial={staggerActive ? 'hidden' : false}
              animate={staggerActive ? 'visible' : false}
              variants={staggerActive ? listVariants : undefined}
              className="divide-y divide-border/70 border-t border-border/70"
            >
              {orders.map((order) => {
                const status = String(order.orderStatus || order.paymentStatus || '').toLowerCase();
                const { tone, label } = getStatusMeta(t, status);
                const orderRef = order.id || order.orderNumber;
                return (
                  <motion.div
                    key={orderRef}
                    variants={staggerActive ? rowVariants : undefined}
                    className="flex items-center justify-between gap-3 py-3 first:pt-3 last:pb-0"
                  >
                    <Link to={`/dashboard/orders/${orderRef}`} className="group min-w-0 flex-1">
                      <div className="break-words text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                        {order.customerName || t('common.guest', 'Guest')}
                      </div>
                      <div className="mt-1 font-mono text-xs text-muted-foreground">
                        #{order.orderNumber}
                      </div>
                    </Link>
                    <div className="grid shrink-0 justify-items-end gap-1">
                      <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-foreground">
                        ৳{Number(order.productAmount ?? order.totalAmount ?? 0).toLocaleString()}
                      </span>
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold leading-4"
                        style={{
                          '--tone': tone,
                          color: 'var(--tone)',
                          backgroundColor: 'color-mix(in srgb, var(--tone) 12%, transparent)',
                        }}
                      >
                        {label}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
            {isMobile && expanded && (
              <div className="mt-3 flex justify-end border-t border-border/70 pt-3">
                <Link
                  to="/dashboard/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  {t('overview.all_orders', 'All Orders')}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-24 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <ShoppingBag className="h-6 w-6 text-primary" />
            <span>{t('overview.no_recent_orders', 'No orders found.')}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentOrdersCard;
