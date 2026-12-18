import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Globe, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import OneTimeDripCard from './OneTimeDripCard';

// Dedicated Meta Events sub-page for independent Shop and PlexiviaStore one-time CAPI drips
const AnalyticsCapiDrip = () => {
  const { t } = useTranslation();
  const [activeTarget, setActiveTarget] = useState('store');

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi_drip', 'One-Time Drip')}
        description={t('analytics.capi_drip_desc', 'Configure random Lead and Purchase gaps, tweak catalog product mapping, and control Shop or PlexiviaStore drips.')}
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

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/25 p-1 w-fit">
        <button
          type="button"
          onClick={() => setActiveTarget('shop')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            activeTarget === 'shop' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Store className="h-3.5 w-3.5 text-emerald-400" />
          <span>Shop (surokkha.shop)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTarget('store')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            activeTarget === 'store' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Globe className="h-3.5 w-3.5 text-sky-400" />
          <span>PlexiviaStore (plexivia.online)</span>
        </button>
      </div>

      <OneTimeDripCard target={activeTarget} showSettings />
    </div>
  );
};

export default AnalyticsCapiDrip;
