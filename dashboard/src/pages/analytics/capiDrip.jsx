import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import OneTimeDripCard from './OneTimeDripCard';

// Dedicated Meta Events sub-page for one-time CAPI drip monitoring, start/stop controls, and gap settings
const AnalyticsCapiDrip = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi_drip', 'One-Time Drip')}
        description={t('analytics.capi_drip_desc', 'Configure random Lead and Purchase gaps, control the one-time drip, and monitor queued events.')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/analytics/capi">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                {t('analytics.capi', 'Meta Events')}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/analytics/capi/logs">
                {t('analytics.capi_logs', 'Events Log')}
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        }
      />

      <OneTimeDripCard showSettings />
    </div>
  );
};

export default AnalyticsCapiDrip;
