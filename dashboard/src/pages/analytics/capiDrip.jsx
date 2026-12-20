import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Globe, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { useSitesData } from '@/pages/sites/useSitesData';
import OneTimeDripCard from './OneTimeDripCard';
import FakeOrderDripCard from './FakeOrderDripCard';

// Dedicated Meta Events sub-page for independent storefront one-time CAPI drips
const AnalyticsCapiDrip = () => {
  const { t } = useTranslation();
  const { sites } = useSitesData();
  const activeSites = useMemo(() => {
    const enabled = sites.filter((s) => s.status !== 'inactive');
    return enabled.length > 0 ? enabled : sites;
  }, [sites]);
  const [activeTarget, setActiveTarget] = useState('');

  useEffect(() => {
    if (activeSites.length > 0 && !activeSites.some((s) => s.slug === activeTarget)) {
      setActiveTarget(activeSites[0].slug);
    }
  }, [activeSites, activeTarget]);

  const activeSite = useMemo(
    () => activeSites.find((s) => s.slug === activeTarget) || activeSites[0] || null,
    [activeSites, activeTarget]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('analytics.capi_drip', 'One-Time Drip')}
        description={t('analytics.capi_drip_desc', 'Configure random Lead and Purchase gaps, tweak catalog product mapping, and control storefront drips.')}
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

      {activeSites.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/25 p-1 w-fit">
          {activeSites.map((s, idx) => {
            const Icon = idx === 0 ? Store : Globe;
            const iconColor = idx === 0 ? 'text-emerald-400' : 'text-sky-400';
            return (
              <button
                key={s._id || s.slug}
                type="button"
                onClick={() => setActiveTarget(s.slug)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTarget === s.slug ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
                <span>{s.domain || s.name || s.slug}</span>
              </button>
            );
          })}
        </div>
      )}

      {activeTarget && <OneTimeDripCard target={activeTarget} site={activeSite} showSettings />}
      <FakeOrderDripCard />
    </div>
  );
};

export default AnalyticsCapiDrip;
