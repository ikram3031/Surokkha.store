import { useState } from 'react';
import { MessageCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { baseURL, getApiBaseUrl } from '@/lib/api-client';
import { shareInvoiceOnWhatsApp, completePendingWhatsAppShare } from '@/utils/invoiceImage';

// Turns any order's invoice into an image and sends it to the customer's WhatsApp
export const WhatsAppInvoiceButton = ({ order, label = 'Send via WhatsApp', showLabelClass = '', iconClass = 'h-4 w-4', ...buttonProps }) => {
  const [sending, setSending] = useState(false);
  const [pendingShare, setPendingShare] = useState(null);

  const triggerPendingShare = async (payload) => {
    setPendingShare(null);
    const status = await completePendingWhatsAppShare(payload);
    if (status === 'downloaded') toast.success('Invoice image downloaded — attach it in the WhatsApp chat.');
  };

  const handleClick = async () => {
    if (!order || sending) return;
    if (pendingShare) {
      await triggerPendingShare(pendingShare);
      return;
    }
    const apiBase = (baseURL || getApiBaseUrl() || 'https://admin.plexivia.online').replace(/\/$/, '');
    const orderIdentifier = order._id || order.id || order.did || order.orderNumber;
    const phone = order.shippingInfo?.phone || order.billingInfo?.phone || order.customer?.phone || order.phone || '';
    setSending(true);
    try {
      const result = await shareInvoiceOnWhatsApp({
        invoiceUrl: `${apiBase}/api/v1/orders/${orderIdentifier}/invoice`,
        phone,
        orderNumber: order.orderNumber,
        message: `Invoice for order #${order.orderNumber || ''}`,
      });
      if (result?.status === 'needs_gesture') {
        setPendingShare(result);
        toast.info('Invoice ready — tap to share on WhatsApp', {
          duration: 15000,
          action: {
            label: 'Share on WhatsApp',
            onClick: () => triggerPendingShare(result),
          },
        });
      } else if (result?.status === 'downloaded') {
        toast.success('Invoice image downloaded — attach it in the WhatsApp chat.');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not create invoice image.');
    } finally {
      setSending(false);
    }
  };

  const activeLabel = pendingShare ? 'Tap to Share on WhatsApp' : label;

  return (
    <Button type="button" variant="outline" disabled={sending} onClick={handleClick} title={activeLabel} {...buttonProps}>
      {sending ? <Loader2 className={`${iconClass} animate-spin`} /> : <MessageCircle className={`${iconClass} text-emerald-600`} />}
      <span className={showLabelClass}>{activeLabel}</span>
    </Button>
  );
};

export default WhatsAppInvoiceButton;
