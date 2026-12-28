import { useTranslation } from 'react-i18next';
import { useAuth } from '@/lib/auth-context';
import NotFound from '@/components/NotFound';
import PathaoHeader from './PathaoHeader';
import WebhookEventsTab from './WebhookEventsTab';

// Raw Pathao webhook deliveries (Owner/Admin only, like the webhook API)
export default function PathaoWebhookPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = String(user?.role || '').toLowerCase();
  if (role !== 'owner' && role !== 'admin') return <NotFound />;

  return (
    <div className="page-container flex-1 space-y-4 sm:space-y-6 p-0 md:p-4">
      <PathaoHeader back={false} title={t('nav.pathao_webhook', 'Pathao Webhook')} description="Events Pathao has pushed to the store." />
      <WebhookEventsTab />
    </div>
  );
}
