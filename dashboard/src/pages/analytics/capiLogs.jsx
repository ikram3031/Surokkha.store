import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { RangeBar, useAnalyticsRange } from './shared';
import { CapiEventsTableCard, EVENT_ORDER } from './capiShared';

// Full paginated Meta CAPI Events Log sub-page (50 rows per page across any date range)
const AnalyticsCapiLogs = () => {
  const { t } = useTranslation();
  const range = useAnalyticsRange('7');

  const report = useQuery({
    queryKey: ['capi-report-names', range.query],
    enabled: range.enabled,
    queryFn: async () => (await apiClient.get(`/api/v1/capi-events/report?${range.query}`)).data?.data,
    refetchInterval: 60 * 1000,
  });

  const eventNames = useMemo(() => {
    const seen = [...new Set((report.data?.byEvent || []).map((e) => e.eventName))];
    return [...EVENT_ORDER.filter((n) => seen.includes(n)), ...seen.filter((n) => !EVENT_ORDER.includes(n))];
  }, [report.data]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi_logs', 'Events Log')}
        description={t('analytics.capi_logs_desc', 'Complete paginated log of every Conversions API event sent to Meta across any date range.')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/analytics/capi">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                {t('analytics.capi', 'Meta Events')}
              </Link>
            </Button>
            <RangeBar range={range} />
          </div>
        }
      />

      <CapiEventsTableCard
        title={t('analytics.capi_logs', 'Events Log')}
        description={t('analytics.capi_events_desc', 'Click a row to see what was sent to Meta and what Meta replied.')}
        baseQuery={range.query}
        enabled={range.enabled}
        limit={50}
        eventNames={eventNames.length ? eventNames : EVENT_ORDER}
      />
    </div>
  );
};

export default AnalyticsCapiLogs;
