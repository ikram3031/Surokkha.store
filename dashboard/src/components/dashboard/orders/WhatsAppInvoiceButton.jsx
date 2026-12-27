import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';

// Downloads a backend-generated PNG invoice image named directly after the order ID
export const WhatsAppInvoiceButton = ({ order, label = 'Download', showLabelClass = '', iconClass = 'h-4 w-4', ...buttonProps }) => {
  const [downloading, setDownloading] = useState(false);

  const handleClick = async () => {
    if (!order || downloading) return;
    const orderIdentifier = order._id || order.id || order.did || order.orderNumber;
    const safeFileBase = String(order.orderNumber || order.did || orderIdentifier || 'invoice').replace(/[^a-zA-Z0-9._-]/g, '');
    const fileName = `${safeFileBase}.png`;
    setDownloading(true);
    try {
      const res = await apiClient.get(`/api/v1/orders/${encodeURIComponent(orderIdentifier)}/invoice-image`, {
        responseType: 'blob',
      });
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: 'image/png' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Downloaded ${fileName}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Could not download invoice image.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button type="button" variant="outline" disabled={downloading} onClick={handleClick} title={label} {...buttonProps}>
      {downloading ? <Loader2 className={`${iconClass} animate-spin`} /> : <Download className={`${iconClass} text-primary`} />}
      <span className={showLabelClass}>{label}</span>
    </Button>
  );
};

export default WhatsAppInvoiceButton;
