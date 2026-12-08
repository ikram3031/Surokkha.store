import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { formatDate } from '@/utils/dateHelper';

const LIMIT = 10;

// The dot colour says at a glance whether Meta took the event
const STATUS_DOT = {
  sent: 'bg-emerald-500',
  failed: 'bg-rose-500',
  skipped: 'bg-amber-500',
  pending: 'bg-sky-500',
};

// Calculates relative time strings
const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diffMins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return diffDays < 7 ? `${diffDays}d ago` : formatDate(dateStr);
};

// The last Meta events this store sent, so a pixel that has gone quiet shows up on the overview
export const RecentCapiEventsCard = () => {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ['capi-events-recent'],
    queryFn: async () => {
      const res = await apiClient.get('/api/v1/capi-events/recent', { params: { limit: LIMIT } });
      return res.data?.data || [];
    },
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: false,
  });
  const events = (data || []).slice(0, LIMIT);

  return (
    <Card className="col-span-1 min-w-0 flex flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle>{t('overview.recent_capi', 'Recent Meta Events')}</CardTitle>
          <CardDescription>{t('overview.recent_capi_desc', 'The last events sent to Meta.')}</CardDescription>
        </div>
        <Link to="/analytics/capi" className="shrink-0 text-xs font-medium text-primary hover:underline">
          {t('common.view_all', 'View all')}
        </Link>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        {isLoading ? (
          Array.from({ length: LIMIT }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
        ) : events.length > 0 ? (
          events.map((event) => (
            <Link
              key={event._id}
              to="/analytics/capi"
              className="flex items-start gap-2.5 rounded-md hover:bg-muted/40"
            >
              <span className="mt-1.5 flex h-2 w-2 shrink-0">
                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[event.status] || 'bg-muted-foreground'}`} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{event.eventName}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {formatTimeAgo(event.sentAt || event.createdAt)}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {event.orderNumber ? `${event.orderNumber} · ` : ''}{event.site} · {event.status}
                </p>
              </div>
            </Link>
          ))
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Send className="h-6 w-6 opacity-50" />
            {t('overview.no_recent_capi', 'No events sent yet.')}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentCapiEventsCard;
