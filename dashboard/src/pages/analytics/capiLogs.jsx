import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiClient } from '@/lib/api-client';

import { PageHeader } from '@/components/ui/page-header';
import { RangeBar, useAnalyticsRange } from './shared';
import { CapiEventsTableCard, EVENT_ORDER } from './capiShared';

// Full paginated Meta CAPI Events Log sub-page (50 rows per page, full-width without nested cards)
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
        description={t('analytics.capi_logs_desc', 'Click a row to see what was sent to Meta and what Meta replied.')}
        actions={<RangeBar range={range} />}
      />

      <CapiEventsTableCard
        standalone
        baseQuery={range.query}
        enabled={range.enabled}
        limit={50}
        eventNames={eventNames.length ? eventNames : EVENT_ORDER}
      />
    </div>
  );
};

export default AnalyticsCapiLogs;
