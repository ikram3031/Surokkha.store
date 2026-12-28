import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { formatDate } from '@/utils/dateHelper';

const LIMIT = 10;

const STATUS_DOT = {
  sent: 'bg-success',
  failed: 'bg-destructive',
  skipped: 'bg-warning',
  pending: 'bg-info',
};

// Formats an event timestamp as relative time or short date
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

// Renders the latest Meta CAPI events card with theme status dots and compact empty state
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
    <Card className="col-span-1 flex min-w-0 flex-col rounded-[20px] border border-border bg-card ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle>{t('overview.recent_capi', 'Recent Meta Events')}</CardTitle>
          <CardDescription>{t('overview.recent_capi_desc', 'The last events sent to Meta.')}</CardDescription>
        </div>
        <Link
          to="/analytics/capi"
          className="inline-flex shrink-0 items-center gap-1 rounded-[9px] bg-primary/12 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
        >
          {t('common.view_all', 'View all')}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent className="flex-1">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : events.length > 0 ? (
          <div className="divide-y divide-border/70 border-t border-border/70">
            {events.map((event) => (
              <Link
                key={event._id}
                to="/analytics/capi"
                className="flex items-start gap-2.5 py-2.5 transition-colors hover:bg-muted/40 first:pt-3 last:pb-0"
              >
                <span className="mt-1.5 flex h-2 w-2 shrink-0">
                  <span className={`h-2 w-2 rounded-full ${STATUS_DOT[event.status] || 'bg-muted-foreground'}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-foreground">{event.eventName}</span>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                      {formatTimeAgo(event.sentAt || event.createdAt)}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {event.orderNumber ? `${event.orderNumber} · ` : ''}{event.site} · {event.status}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex h-24 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Send className="h-6 w-6 text-primary" />
            <span>{t('overview.no_recent_capi', 'No events sent yet.')}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentCapiEventsCard;
