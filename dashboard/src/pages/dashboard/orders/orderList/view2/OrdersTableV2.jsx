import { useState } from 'react';
import { isCourierDeliveredLocked } from '@/lib/order-lock';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  Fingerprint,
  Loader2,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  StickyNote,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResponsiveDataTable } from '@/components/common/ResponsiveDataTable';
import { SiteBadge, resolveSiteBadgeFromSites } from '@/components/common/SiteBadge';
import { useSitesData } from '@/pages/sites/useSitesData';
import { toWhatsAppNumber } from '@/utils/invoiceImage';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table-v2';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { formatDate } from '@/utils/dateHelper';
import { getCustomerPhone, getItemCount } from '../useOrderList';
import { StatusChip } from './StatusChip';

// Fixed column widths. Order notes take the remaining space.
const COLUMNS = [
  { key: 'select', className: 'w-12' },
  { key: 'id', className: 'w-[140px]' },
  { key: 'customer', className: 'w-[220px]' },
  { key: 'notes', className: 'min-w-[150px]' },
  { key: 'amount', className: 'w-[120px]' },
  { key: 'date', className: 'w-[120px]' },
  { key: 'payment', className: 'w-[120px]' },
  { key: 'status', className: 'w-[120px]' },
  { key: 'actions', className: 'w-20' },
];

const formatAmount = (value) =>
  `৳${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const formatTime = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

// Stops a click inside a cell from also opening the row's quick view
const stop = (e) => e.stopPropagation();

// Formats stockAlertItems into a readable tooltip string
const formatStockAlertTitle = (items = []) =>
  items
    .map((i) => `${i.shortName || i.name}: ${i.quantity} left${i.reorderLevel > 0 ? ` (reorder ≤ ${i.reorderLevel})` : ''}`)
    .join('\n');

// Renders a non-blocking out-of-stock or low-stock badge with item details in its tooltip
const StockAlertBadge = ({ order }) => {
  const { t } = useTranslation();
  if (!order?.stockAlert) return null;
  const isOut = order.stockAlert === 'outofstock';
  const title = formatStockAlertTitle(order.stockAlertItems);
  return (
    <span
      title={title}
      className={cn(
        'mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10px] font-semibold ring-1 ring-inset',
        isOut
          ? 'bg-destructive/15 text-destructive ring-destructive/30'
          : 'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-400'
      )}
    >
      <AlertTriangle className="size-2.5 shrink-0" />
      {isOut ? t('orders.out_of_stock', 'Out of Stock') : t('orders.low_stock', 'Low Stock')}
    </span>
  );
};

// Renders dropdown row actions for a single order
const RowActions = ({ order, list }) => {
  const { t } = useTranslation();
  const { orderActions, isReadOnly } = list;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        aria-label={t('common.actions', 'Actions')}
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>{t('common.actions', 'Actions')}</DropdownMenuLabel>
        <DropdownMenuItem
          onClick={() => {
            navigator.clipboard?.writeText(String(order.orderNumber || ''));
            toast.success(`Copied #${order.orderNumber}`);
          }}
          className="cursor-pointer"
        >
          <Copy className="text-muted-foreground" /> {t('orders.copy_order_id', 'Copy order ID')}
        </DropdownMenuItem>
        {getCustomerPhone(order) && (
          <DropdownMenuItem
            onClick={() => {
              const phone = getCustomerPhone(order);
              navigator.clipboard?.writeText(phone);
              toast.success(`Copied ${phone}`);
            }}
            className="cursor-pointer"
          >
            <Copy className="text-muted-foreground" /> {t('orders.copy_phone', 'Copy phone number')}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => orderActions.openQuickView(order)} className="cursor-pointer">
          <Eye className="text-muted-foreground" /> {t('orders.quick_view', 'Quick view')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => orderActions.viewDetails(order)} className="cursor-pointer">
          <Eye className="text-muted-foreground" /> {t('common.details', 'View Details')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => orderActions.tracking(order)} className="cursor-pointer">
          <Fingerprint className="text-muted-foreground" /> {t('orders.tracking', 'Tracking')}
        </DropdownMenuItem>
        {!isReadOnly && !isCourierDeliveredLocked(order) && (
          <DropdownMenuItem onClick={() => orderActions.edit(order)} className="cursor-pointer">
            <Pencil className="text-muted-foreground" /> {t('common.edit', 'Edit Order')}
          </DropdownMenuItem>
        )}
        {!isReadOnly && (list.orderType === 'lead' || order.isLead) ? (
          <>
            <DropdownMenuItem onClick={() => orderActions.handleLeadAction(order, 'approve')} className="cursor-pointer font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="text-emerald-600 dark:text-emerald-400" /> {t('orders.lead_approve', 'Approve (Pending)')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => orderActions.handleLeadAction(order, 'reject')} className="cursor-pointer font-medium text-amber-600 dark:text-amber-400">
              <X className="text-amber-600 dark:text-amber-400" /> {t('orders.lead_reject', 'Reject')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => orderActions.handleLeadAction(order, 'fake')} className="cursor-pointer font-medium text-destructive">
              <ShieldAlert className="text-destructive" /> {t('orders.lead_fake', 'Fake (Spam)')}
            </DropdownMenuItem>
          </>
        ) : !isReadOnly && (
          <DropdownMenuItem onClick={() => orderActions.openQuickView(order)} className="cursor-pointer">
            <RefreshCw className="text-muted-foreground" /> {t('orders.change_status', 'Change Status')}
          </DropdownMenuItem>
        )}
        {orderActions.reorder && (
          <DropdownMenuItem onClick={() => orderActions.reorder(order)} className="cursor-pointer">
            <RotateCcw className="text-muted-foreground" /> {t('orders.reorder', 'Reorder')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => orderActions.openInvoice(order)} className="cursor-pointer">
          <Printer className="text-muted-foreground" /> {t('orders.print_invoice', 'Print Invoice')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => orderActions.setInvoiceTarget(order)} className="cursor-pointer">
          <Mail className="text-muted-foreground" /> {t('orders.send_invoice_email', 'Email Invoice')}
        </DropdownMenuItem>
        {!isReadOnly && (
          <DropdownMenuItem onClick={() => orderActions.markAsSpam(order)} className="cursor-pointer">
            <ShieldAlert className="text-muted-foreground" /> {t('orders.mark_as_spam', 'Mark as Spam')}
          </DropdownMenuItem>
        )}
        {!isReadOnly && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => orderActions.setDeleteTarget({ id: order.id, orderNumber: order.orderNumber })}
              className="cursor-pointer"
            >
              <Trash2 /> {t('common.delete', 'Delete Order')}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const noteIconBtn =
  'inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-colors disabled:opacity-50';

// Order notes with an inline editor; the input is one line so the row height stays the same
// Order notes with an inline editor; the input is one line so the row height stays the same
const NotesCell = ({ order, list }) => {
  const { t } = useTranslation();
  const { orderActions, isReadOnly } = list;
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = () => {
    setDraft(order.orderNotes || '');
    setIsEditing(true);
  };

  const save = async () => {
    if (draft.trim() === (order.orderNotes || '').trim()) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    const ok = await orderActions.updateNotes(order, draft);
    setIsSaving(false);
    if (ok) setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1">
        <Input
          autoFocus
          value={draft}
          maxLength={1000}
          disabled={isSaving}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') setIsEditing(false);
          }}
          placeholder={t('orders.add_note', 'Add a note')}
          className="h-7 min-w-0 flex-1 px-2 text-xs"
        />
        <button
          type="button"
          onClick={save}
          disabled={isSaving}
          className={cn(noteIconBtn, 'bg-primary text-primary-foreground hover:bg-primary/90')}
          title={t('common.save', 'Save')}
          aria-label={t('common.save', 'Save')}
        >
          {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          disabled={isSaving}
          className={cn(noteIconBtn, 'text-destructive hover:bg-destructive/15')}
          title={t('common.cancel', 'Cancel')}
          aria-label={t('common.cancel', 'Cancel')}
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-start gap-1">
      {order.orderNotes ? (
        <span
          className="flex min-w-0 flex-1 items-start gap-1.5 text-xs text-amber-600 dark:text-amber-400"
          title={order.orderNotes}
        >
          <StickyNote className="mt-0.5 size-3 shrink-0" />
          <span className="line-clamp-2 whitespace-normal">{order.orderNotes}</span>
        </span>
      ) : (
        <span className="flex-1 text-xs text-muted-foreground/50">—</span>
      )}
      {!isReadOnly && (
        <button
          type="button"
          onClick={startEdit}
          className={cn(noteIconBtn, '-my-1 text-muted-foreground hover:bg-primary/10 hover:text-primary')}
          title={t('orders.edit_notes', 'Edit notes')}
          aria-label={t('orders.edit_notes', 'Edit notes')}
        >
          <Pencil className="size-3.5" />
        </button>
      )}
    </div>
  );
}

// Copies text to the clipboard and triggers brief toast feedback
const copyCardValue = async (text) => {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success(`Copied ${text}`);
  } catch {
    toast.error('Copy failed');
  }
};

// Resolves theme-based payment indicator tone and icon
const getPaymentIndicator = (status, t) => {
  const key = String(status || '').toLowerCase();
  if (key === 'paid') return { tone: 'var(--success)', label: t('orders.status_paid', 'Paid'), Icon: CheckCircle2 };
  if (key === 'partial') return { tone: 'var(--warning)', label: t('orders.status_partial', 'Partial'), Icon: Clock };
  if (key === 'failed' || key === 'cancelled' || key === 'canceled' || key === 'refunded' || key === 'returned') {
    return { tone: 'var(--destructive)', label: t(`orders.status_${key}`, status), Icon: AlertCircle };
  }
  return { tone: 'var(--muted-foreground)', label: t('orders.status_pending', 'Pending'), Icon: Clock };
};

// Resolves theme-based order status pill tone and icon
const getOrderBadgeMeta = (status, t) => {
  const key = String(status || '').toLowerCase();
  if (key === 'completed' || key === 'delivered') {
    return { tone: 'var(--success)', label: t('orders.status_delivered', 'Delivered'), Icon: CheckCheck };
  }
  if (key === 'shipped') return { tone: 'var(--info)', label: t('orders.status_shipped', 'Shipped'), Icon: Truck };
  if (key === 'processing' || key === 'confirmed') {
    return { tone: 'var(--warning)', label: t('orders.status_processing', 'Processing'), Icon: Clock };
  }
  if (key === 'hold' || key === 'lead') {
    return {
      tone: 'color-mix(in oklab, var(--info) 55%, var(--destructive))',
      label: key === 'lead' ? t('orders.status_lead', 'Lead') : t('orders.status_hold', 'Hold'),
      Icon: Clock,
    };
  }
  if (key === 'return' || key === 'returned') {
    return {
      tone: 'color-mix(in oklab, var(--warning) 55%, var(--destructive))',
      label: t('orders.status_returned', 'Returned'),
      Icon: RotateCcw,
    };
  }
  if (key === 'cancelled' || key === 'canceled' || key === 'fake') {
    return {
      tone: 'var(--destructive)',
      label: key === 'fake' ? 'Fake' : t('orders.status_canceled', 'Canceled'),
      Icon: AlertCircle,
    };
  }
  return { tone: 'var(--muted-foreground)', label: t('orders.status_pending', 'Pending'), Icon: Clock };
};

// Renders a mobile order card matching mobileNavTemplate/order-card.html with theme tokens
const OrderMobileCard = ({ order, list, sites = [], stop }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { selection, orderActions, isReadOnly } = list;
  const isSelected = selection.ids.includes(order.id);
  const phone = getCustomerPhone(order);
  const waNumber = toWhatsAppNumber(phone);
  const itemCount = getItemCount(order);
  const totalAmount = Number(order.totalAmount || 0);
  const paidAmount = Number(order.paidAmount || 0);
  const due = order.paymentDetails?.pendingAmount ?? Math.max(0, totalAmount - paidAmount);
  const siteMeta = resolveSiteBadgeFromSites(sites, order.site || order.siteKey, order.orderNumber);
  const resolvedOrderStatus = list.orderType === 'lead' || order.isLead ? 'lead' : order.orderStatus;
  const paymentMeta = getPaymentIndicator(order.paymentStatus, t);
  const orderMeta = getOrderBadgeMeta(resolvedOrderStatus, t);
  const PaymentIcon = paymentMeta.Icon;
  const OrderIcon = orderMeta.Icon;
  const courierLabel = order.courier?.provider || (order.courier?.consignmentId ? 'Pathao' : '');

  return (
    <article
      aria-label={`Order ${order.orderNumber}`}
      onClick={() => orderActions.openQuickView(order)}
      className={cn(
        '@container relative min-w-0 cursor-pointer rounded-[19px] border bg-raised text-foreground shadow-sm transition-all tabular-nums',
        isSelected ? 'border-primary ring-3 ring-primary/12' : 'border-hair'
      )}
    >
      <header
        className="flex items-center justify-between gap-2 border-b border-hair px-4 py-2 @max-[340px]:px-3"
        onClick={stop}
      >
        <label className="flex min-h-[38px] min-w-0 cursor-pointer items-center gap-2 font-semibold @max-[340px]:gap-1.5 @max-[340px]:text-[13px]">
          <Checkbox
            checked={isSelected}
            disabled={isReadOnly}
            onCheckedChange={(checked) => selection.toggle(order.id, Boolean(checked))}
            aria-label={`Select order ${order.orderNumber}`}
          />
          <span className="truncate font-mono" title={order.orderNumber}>
            #{order.orderNumber}
          </span>
          <SiteBadge siteKey={order.site || order.siteKey} orderNumber={order.orderNumber} className="rounded-[7px] px-1.5 py-0.5 text-[11px]" />
        </label>
        <time
          dateTime={order.date || ''}
          className="shrink-0 text-xs text-muted-foreground @max-[340px]:text-[11px]"
        >
          {formatDate(order.date)}{formatTime(order.date) ? ` · ${formatTime(order.date)}` : ''}
        </time>
      </header>

      <div className="px-4 pt-[17px] pb-[14px] @max-[340px]:px-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-[7px] @max-[340px]:gap-[5px]">
              <h3 className="m-0 text-[18px] leading-[1.3] font-bold tracking-[-0.025em] break-words text-foreground @max-[340px]:text-base">
                {order.customerName || t('common.guest', 'Guest')}
              </h3>
              {order.isReturningCustomer && (
                <span
                  className="inline-flex items-center gap-1 rounded-[7px] px-1.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap @max-[340px]:text-[10px]"
                  style={{
                    color: 'var(--chart-2)',
                    backgroundColor: 'color-mix(in oklab, var(--chart-2) 14%, transparent)',
                  }}
                >
                  <RotateCcw className="size-3 stroke-[2.2]" />
                  {t('orders.returning_customer', 'Returning')} · {order.previousDeliveredOrders}
                </span>
              )}
            </div>
            {phone && (
              <button
                type="button"
                onClick={(e) => {
                  stop(e);
                  copyCardValue(phone);
                }}
                aria-label={t('orders.copy_phone', 'Copy phone number')}
                className="mt-0.5 -mb-1 inline-flex min-h-[31px] cursor-pointer items-center gap-1.5 rounded-md font-mono text-sm font-normal tracking-[0.02em] text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>{phone}</span>
                <Copy className="size-3.5 opacity-75" />
              </button>
            )}
          </div>

          <div className="grid shrink-0 justify-items-end gap-1 text-right">
            <strong className="text-[22px] leading-[1.2] font-bold tracking-[-0.03em] tabular-nums text-foreground @max-[340px]:text-xl">
              {formatAmount(totalAmount)}
            </strong>
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold"
              style={{ color: paymentMeta.tone }}
            >
              <PaymentIcon className="size-[13px] stroke-[2.2]" />
              {paymentMeta.label}
            </span>
          </div>
        </div>

        <div className="mt-[18px] flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            {courierLabel && (
              <span className="inline-flex items-center gap-1.5 border-r border-hair pr-2.5 font-medium text-foreground">
                <Truck className="size-3.5 text-info" />
                {courierLabel}
              </span>
            )}
            {itemCount > 0 && (
              <span>
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            )}
            <StockAlertBadge order={order} />
          </div>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
            style={{
              color: orderMeta.tone,
              backgroundColor: `color-mix(in oklab, ${orderMeta.tone} 12%, transparent)`,
            }}
          >
            <OrderIcon className="size-[13px] stroke-[2.2]" />
            {orderMeta.label}
          </span>
        </div>

        {order.orderNotes && (
          <div
            className="mt-3 flex items-start gap-2 rounded-[9px] px-3 py-2.5 text-[12.5px] font-medium"
            style={{
              color: 'var(--warning)',
              backgroundColor: 'color-mix(in oklab, var(--warning) 10%, transparent)',
            }}
          >
            <StickyNote className="mt-0.5 size-[15px] shrink-0" />
            <span className="line-clamp-2">{order.orderNotes}</span>
          </div>
        )}
      </div>

      {expanded && (
        <div
          className="grid gap-2 border-t border-hair px-4 py-3 text-[13px] text-muted-foreground @max-[340px]:px-3"
          onClick={stop}
        >
          {siteMeta && (
            <div className="flex items-center justify-between gap-2">
              <span>{t('orders.storefront', 'Storefront')}</span>
              <strong className="font-semibold text-foreground">{siteMeta.label}</strong>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span>{t('orders.payment_received', 'Payment received')}</span>
            <strong className="font-semibold tabular-nums text-foreground">{formatAmount(paidAmount)}</strong>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>{t('orders.amount_due', 'Amount due')}</span>
            <strong className="font-semibold tabular-nums text-foreground">{formatAmount(due)}</strong>
          </div>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => orderActions.viewDetails(order)}
              className="cursor-pointer text-xs font-semibold text-primary hover:underline"
            >
              {t('common.details', 'View Details')} →
            </button>
          </div>
        </div>
      )}

      <footer
        className="grid grid-cols-[0.83fr_1.36fr_1.1fr_36px] items-center gap-[7px] border-t border-hair px-3 py-2 @max-[340px]:grid-cols-[0.8fr_1.35fr_1fr_30px] @max-[340px]:gap-1 @max-[340px]:px-2.5"
        onClick={stop}
      >
        {phone ? (
          <a
            href={`tel:${phone}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-hair bg-foreground/[0.04] text-[13px] font-semibold text-foreground transition-colors hover:bg-foreground/[0.08] @max-[340px]:gap-1 @max-[340px]:text-xs"
          >
            <Phone className="size-3.5" />
            <span>{t('common.call', 'Call')}</span>
          </a>
        ) : (
          <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-hair bg-foreground/[0.03] text-[13px] font-semibold text-muted-foreground opacity-50 @max-[340px]:text-xs">
            <Phone className="size-3.5" />
            <span>{t('common.call', 'Call')}</span>
          </span>
        )}

        {waNumber ? (
          <a
            href={`https://wa.me/${waNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border text-[13px] font-semibold transition-opacity hover:opacity-90 @max-[340px]:gap-1 @max-[340px]:text-xs"
            style={{
              color: 'var(--success)',
              backgroundColor: 'color-mix(in oklab, var(--success) 10%, transparent)',
              borderColor: 'color-mix(in oklab, var(--success) 26%, transparent)',
            }}
          >
            <MessageCircle className="size-3.5" />
            <span>WhatsApp</span>
          </a>
        ) : (
          <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-hair text-[13px] font-semibold text-muted-foreground opacity-50 @max-[340px]:text-xs">
            <MessageCircle className="size-3.5" />
            <span>WhatsApp</span>
          </span>
        )}

        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-primary text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 @max-[340px]:gap-1 @max-[340px]:text-xs"
        >
          <span>{t('common.details', 'Details')}</span>
          <ChevronDown className={cn('size-3.5 transition-transform duration-200', expanded && 'rotate-180')} />
        </button>

        <div className="flex items-center justify-center">
          <RowActions order={order} list={list} />
        </div>
      </footer>
    </article>
  );
};

// View2 orders table with mobile record cards and desktop fixed-column table
export const OrdersTableV2 = ({ list }) => {
  const { t } = useTranslation();
  const { sites } = useSitesData();
  const { data, selection, orderActions, isReadOnly, sort } = list;
  const { orders, isLoading, isError, error } = data;

  const pageIds = orders.map((o) => o.id);
  const selectedOnPage = pageIds.filter((id) => selection.ids.includes(id)).length;
  const allSelected = pageIds.length > 0 && selectedOnPage === pageIds.length;
  const someSelected = selectedOnPage > 0 && !allSelected;

  return (
    <ResponsiveDataTable
      rows={orders}
      isLoading={isLoading}
      isError={isError}
      errorTitle={t('common.error', 'Error')}
      errorDescription={`${t('orders.fetch_failed', 'Failed to fetch orders.')} ${error instanceof Error ? error.message : ''}`.trim()}
      emptyTitle={t('overview.no_recent_orders', 'No orders found.')}
      emptyDescription={t('orders.no_orders_desc', 'No orders match your current search or filter settings.')}
      mobileListClassName="px-0 py-1"
      renderMobileCard={(order) => <OrderMobileCard key={order.id} order={order} list={list} sites={sites} stop={stop} />}
      renderTable={() => (
        <Table className="min-w-[1040px] table-fixed">
          <colgroup>
            {COLUMNS.map((col) => (
              <col key={col.key} className={col.className} />
            ))}
          </colgroup>

          <TableHeader>
            <TableRow>
              <TableHead className="pr-0 pl-4">
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  disabled={isReadOnly || pageIds.length === 0}
                  onCheckedChange={(checked) => selection.setMany(pageIds, Boolean(checked))}
                  aria-label={t('orders.select_all', 'Select all orders on this page')}
                />
              </TableHead>
              <TableHead aria-sort={sort.idSort === 'asc' ? 'ascending' : sort.idSort === 'desc' ? 'descending' : 'none'}>
                <button
                  type="button"
                  onClick={sort.cycleIdSort}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium hover:underline"
                  title={t('orders.sort_by_id', 'Sort by Order ID')}
                >
                  {t('orders.order_id', 'Order ID')}
                  {sort.idSort === 'asc' ? (
                    <ArrowUp className="size-3.5" />
                  ) : sort.idSort === 'desc' ? (
                    <ArrowDown className="size-3.5" />
                  ) : (
                    <ArrowUpDown className="size-3.5 opacity-60" />
                  )}
                </button>
              </TableHead>
              <TableHead>{t('orders.customer', 'Customer')}</TableHead>
              <TableHead>{t('orders.order_notes', 'Order Notes')}</TableHead>
              <TableHead className="text-right">{t('orders.amount', 'Amount')}</TableHead>
              <TableHead>{t('common.date', 'Date')}</TableHead>
              <TableHead>{t('orders.payment', 'Payment')}</TableHead>
              <TableHead>{t('orders.order_status', 'Order Status')}</TableHead>
              <TableHead className="pr-4 text-right">{t('common.actions', 'Actions')}</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {orders.map((order) => {
              const isSelected = selection.ids.includes(order.id);
              const phone = getCustomerPhone(order);
              const itemCount = getItemCount(order);
              const isPartial = String(order.paymentStatus).toLowerCase() === 'partial';
              const due = order.paymentDetails?.pendingAmount ?? Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0));

              return (
                <TableRow
                  key={order.id}
                  data-state={isSelected ? 'selected' : undefined}
                  onClick={() => orderActions.openQuickView(order)}
                  className="cursor-pointer"
                >
                  <TableCell className="pr-0 pl-4" onClick={stop}>
                    <Checkbox
                      checked={isSelected}
                      disabled={isReadOnly}
                      onCheckedChange={(checked) => selection.toggle(order.id, Boolean(checked))}
                      aria-label={`Select order ${order.orderNumber}`}
                    />
                  </TableCell>

                  <TableCell className="overflow-hidden">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-mono text-[13px] font-semibold text-foreground" title={order.orderNumber}>
                        #{order.orderNumber}
                      </span>
                      <SiteBadge siteKey={order.site || order.siteKey} orderNumber={order.orderNumber} />
                    </div>
                    {order.courier?.consignmentId ? (
                      <span
                        className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#082F49] px-1.5 py-px text-[10px] font-semibold text-[#38BDF8] ring-1 ring-[#0369A1] ring-inset"
                        title={`Pathao consignment: ${order.courier.consignmentId}`}
                      >
                        <Truck className="size-2.5" /> Pathao
                      </span>
                    ) : (
                      itemCount > 0 && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </span>
                      )
                    )}
                  </TableCell>

                  <TableCell className="overflow-hidden">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'truncate font-medium text-foreground',
                          order.isReturningCustomer ? 'w-[70%] shrink-0' : 'w-full'
                        )}
                        title={order.customerName}
                      >
                        {order.customerName}
                      </span>
                      {order.isReturningCustomer && (
                        <span
                          className="inline-flex shrink-0 items-center rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-semibold text-emerald-700"
                          title={t('orders.returning_customer_hint', '{{count}} delivered order(s) before this one', { count: order.previousDeliveredOrders })}
                        >
                          {t('orders.returning_customer', 'Returning')} · {order.previousDeliveredOrders}
                        </span>
                      )}
                    </div>
                    {phone && <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{phone}</span>}
                  </TableCell>

                  <TableCell className="overflow-hidden" onClick={stop}>
                    <NotesCell order={order} list={list} />
                  </TableCell>

                  <TableCell className="text-right">
                    <span className="font-semibold tabular-nums text-foreground">{formatAmount(order.totalAmount)}</span>
                  </TableCell>

                  <TableCell>
                    <span className="block text-foreground">{formatDate(order.date)}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{formatTime(order.date)}</span>
                  </TableCell>

                  <TableCell className="overflow-hidden">
                    <StatusChip kind="payment" status={order.paymentStatus} />
                    {isPartial && Number(order.paidAmount || 0) > 0 && (
                      <span className="mt-1 block truncate text-[10px] leading-tight">
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {t('orders.due_short', 'Due')} {formatAmount(due)}
                        </span>
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <StatusChip kind="order" status={list.orderType === 'lead' || order.isLead ? 'lead' : order.orderStatus} />
                    <StockAlertBadge order={order} />
                  </TableCell>

                  <TableCell className="pr-4 text-right" onClick={stop}>
                    <RowActions order={order} list={list} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    />
  );
};

export default OrdersTableV2;
