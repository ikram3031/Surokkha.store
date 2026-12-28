import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Database,
  ExternalLink,
  Globe,
  Plus,
  Search,
  ShieldCheck,
  Zap,
  AlertTriangle,
  ArrowRight,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useSitesData } from './useSitesData';
import { getBrandInitials, getCatalogCollectionLabel } from './siteUtils';

// Resolves the isolated database display label for a storefront entry
const getDbName = (site) => site?.instance?.dbName?.trim() || 'Default DB';

// Renders View A (/sites): Multi-storefront overview KPIs, instance cards, and registry matrix
const SitesOverviewPage = () => {
  const navigate = useNavigate();
  const setAddSiteModalOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { sites, isLoading, toggleStatusMutation } = useSitesData();
  const [search, setSearch] = useState('');

  const metrics = useMemo(() => {
    const activeCount = sites.filter((s) => s.status !== 'inactive').length;
    const domainCount = sites.filter((s) => Boolean(String(s.domain || '').trim())).length;
    const totalSent = sites.reduce((sum, s) => sum + Number(s.telemetry?.capi24hSent || 0), 0);
    const totalFailed = sites.reduce((sum, s) => sum + Number(s.telemetry?.capi24hFailed || 0), 0);
    const sitesWithTestCode = sites.filter((s) => Boolean(s.pixel?.testEventCode?.trim()));
    const successRate = totalSent > 0 ? Math.round(((totalSent - totalFailed) / totalSent) * 100) : 100;
    return { activeCount, domainCount, totalSent, totalFailed, successRate, sitesWithTestCode };
  }, [sites]);

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.domain || '').toLowerCase().includes(q) ||
        String(s.slug || '').toLowerCase().includes(q) ||
        String(s.orderPrefix || '').toLowerCase().includes(q) ||
        String(s.pixel?.pixelId || '').toLowerCase().includes(q)
    );
  }, [sites, search]);

  return (
    <div className="page-container space-y-6 pb-8">
      <PageHeader
        back={false}
        title="Storefronts & White-Label Registry"
        description="Manage isolated storefront instances, custom domains, Meta CAPI pipelines, and branding from one registry."
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setAddSiteModalOpen(true)}
            className="h-9 gap-1.5 px-4 text-xs sm:text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Storefront</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4">
        <Card className="py-0 rounded-xl sm:rounded-2xl border-border/70 bg-card shadow-xs">
          <CardContent className="p-2.5 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground leading-tight">Configured Storefronts</span>
              <span className="h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
            </div>
            <div className="mt-1 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2.5 flex-wrap">
              <span className="text-xl sm:text-3xl font-bold tabular-nums text-foreground">{sites.length}</span>
              <span className="text-[10px] sm:text-xs font-semibold text-success">
                {metrics.activeCount} Active
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-muted-foreground mt-2">
              Database-per-Site isolated architecture
            </p>
          </CardContent>
        </Card>

        <Card className="py-0 rounded-xl sm:rounded-2xl border-border/70 bg-card shadow-xs">
          <CardContent className="p-2.5 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground leading-tight">24h Live CAPI Events</span>
              <span className="h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-lg bg-success/15 border border-success/30 flex items-center justify-center text-success">
                <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
            </div>
            <div className="mt-1 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2.5 flex-wrap">
              <span className="text-xl sm:text-3xl font-bold tabular-nums text-foreground">{metrics.totalSent}</span>
              <span
                className={cn(
                  'text-[10px] sm:text-xs font-mono font-medium',
                  metrics.totalFailed > 0 ? 'text-destructive' : 'text-success'
                )}
              >
                {metrics.totalFailed} failed ({metrics.successRate}%)
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-muted-foreground mt-2 truncate">
              {sites
                .slice(0, 2)
                .map((s) => `${s.name.split(' ')[0]}: ${s.telemetry?.capi24hSent ?? 0}`)
                .join(' · ') || 'No telemetry yet'}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0 rounded-xl sm:rounded-2xl border-border/70 bg-card shadow-xs">
          <CardContent className="p-2.5 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground leading-tight">Active Domains</span>
              <span className="h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
            </div>
            <div className="mt-1 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2.5 flex-wrap">
              <span className="text-xl sm:text-3xl font-bold tabular-nums text-foreground">
                {metrics.activeCount} / {sites.length}
              </span>
              <span className="text-[10px] sm:text-xs font-medium text-primary tabular-nums">
                {metrics.domainCount} domain{metrics.domainCount === 1 ? '' : 's'}
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-muted-foreground mt-2">
              {sites.length - metrics.activeCount === 0
                ? 'All configured storefronts active'
                : `${sites.length - metrics.activeCount} storefront(s) in draft`}
            </p>
          </CardContent>
        </Card>

        <Card className="py-0 rounded-xl sm:rounded-2xl border-border/70 bg-card shadow-xs">
          <CardContent className="p-2.5 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-muted-foreground leading-tight">Production Pixel Mode</span>
              <span
                className={cn(
                  'h-6 w-6 sm:h-8 sm:w-8 shrink-0 rounded-lg border flex items-center justify-center',
                  metrics.sitesWithTestCode.length > 0
                    ? 'bg-warning/15 border-warning/35 text-warning'
                    : 'bg-success/15 border-success/30 text-success'
                )}
              >
                {metrics.sitesWithTestCode.length > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </span>
            </div>
            <div className="mt-1 sm:mt-3 flex items-baseline gap-1.5 sm:gap-2.5 flex-wrap">
              <span
                className={cn(
                  'text-lg sm:text-2xl font-bold',
                  metrics.sitesWithTestCode.length > 0 ? 'text-warning' : 'text-success'
                )}
              >
                {metrics.sitesWithTestCode.length > 0 ? 'Test Mode' : 'Clean'}
              </span>
              <span className="text-[10px] sm:text-xs font-mono text-muted-foreground">
                {metrics.sitesWithTestCode.length > 0
                  ? `${metrics.sitesWithTestCode.length} test code`
                  : 'testEventCode cleared'}
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-muted-foreground mt-2">
              IP + User-Agent enrichment active (100%)
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h2 className="text-lg font-bold text-foreground">Active Storefront Instances</h2>
          <span className="text-xs text-muted-foreground">
            Click any storefront to configure domain, branding, pixels, or database instance
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Skeleton className="h-60 rounded-2xl" />
            <Skeleton className="h-60 rounded-2xl" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {sites.map((site) => {
              const isLive = site.status !== 'inactive';
              const hasTestCode = Boolean(site.pixel?.testEventCode?.trim());
              const prefix = site.storePrefix || (site.slug ? site.slug.toUpperCase() : getBrandInitials(site.name));
              const dbName = getDbName(site);
              const sent = site.telemetry?.capi24hSent ?? 0;
              const failed = site.telemetry?.capi24hFailed ?? 0;
              const emq = site.telemetry?.emq || '—';

              return (
                <Card
                  key={site._id || site.slug}
                  className="rounded-2xl border-border/70 bg-card hover:border-primary/40 transition-colors shadow-xs"
                >
                  <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-11 w-11 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center font-mono font-bold text-sm text-primary shrink-0">
                            {prefix}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-bold text-foreground truncate">
                                {site.name}
                              </h3>
                              <Badge
                                variant="outline"
                                className={cn(
                                  'text-[11px] font-semibold px-2 py-0',
                                  isLive
                                    ? 'bg-success/10 text-success border-success/30'
                                    : 'bg-warning/10 text-warning border-warning/35'
                                )}
                              >
                                {isLive ? 'Active' : 'Draft'}
                              </Badge>
                            </div>
                            <p className="text-xs font-mono text-primary truncate mt-0.5">
                              {site.domain}{' '}
                              <span className="text-muted-foreground">(/sites/{site.slug})</span>
                            </p>
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-1.5 rounded-lg bg-muted/35 border border-border/70 px-2.5 py-1 text-[11px] font-mono text-muted-foreground shrink-0">
                          <Database className="h-3 w-3 text-primary" />
                          <span>{dbName}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 rounded-xl bg-muted/35 border border-border/70 p-3.5">
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Meta Pixel ID
                          </div>
                          <div className="text-xs font-mono font-semibold text-foreground truncate mt-1">
                            {site.pixel?.pixelId || 'Not configured'}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            24h CAPI Sent
                          </div>
                          <div className="text-xs font-mono font-semibold text-success mt-1">
                            {sent} sent{' '}
                            <span className={cn(failed > 0 ? 'text-destructive' : 'text-success')}>
                              ({failed} fail)
                            </span>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Signal Quality
                          </div>
                          <div className="text-xs font-mono font-semibold text-primary mt-1">
                            EMQ {emq}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="truncate">
                          {site.telemetry?.catalogMatchText ||
                            `Catalog: ${getCatalogCollectionLabel(site.catalogCollection)} collection`}
                        </span>
                        {hasTestCode ? (
                          <span className="px-2 py-0.5 rounded-md bg-warning/15 border border-warning/35 text-warning font-mono text-[11px] font-medium shrink-0">
                            TEST: {site.pixel.testEventCode}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-success font-medium shrink-0">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                            <span>Production Live</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pt-3 border-t border-border/70">
                      <Button
                        type="button"
                        onClick={() => navigate(`/sites/${site.slug}`)}
                        className="flex-1 h-9 text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Configure Storefront
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate(`/sites/${site.slug}?tab=pixels`)}
                        className="h-9 px-3.5 text-xs sm:text-sm font-medium cursor-pointer"
                      >
                        Pixels &amp; CAPI
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Card className="hidden md:block rounded-2xl border-border/70 bg-card shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-foreground">Site Registry Matrix</h3>
            <p className="text-xs text-muted-foreground">
              Live routing, order prefix isolation, Meta Pixel IDs, and database bindings
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter sites..."
                className="pl-8 pr-7 text-xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear filter"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-muted/35 border border-border/70 text-[11px] font-mono text-primary">
              Collection: storefronts
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/35 hover:bg-muted/35">
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Storefront</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Domain &amp; Slug</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Order Prefix</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Meta Pixel ID</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Database Instance</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold">Status</TableHead>
                <TableHead className="text-[11px] uppercase tracking-wider font-semibold text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSites.map((site) => {
                const isLive = site.status !== 'inactive';
                const prefix = site.orderPrefix || getBrandInitials(site.name);
                return (
                  <TableRow key={site._id || site.slug} className="hover:bg-muted/35">
                    <TableCell className="font-semibold text-foreground">{site.name}</TableCell>
                    <TableCell className="font-mono text-xs">
                      <a
                        href={`https://${site.domain}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <span>{site.domain}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <div className="text-muted-foreground text-[11px]">slug: {site.slug}</div>
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-0.5 rounded bg-muted/35 border border-border/70 font-mono text-xs font-semibold text-foreground">
                        {prefix}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-foreground">
                      <div>{site.pixel?.pixelId || '—'}</div>
                      {site.pixel?.oldPixelId && (
                        <div className="text-[10px] text-muted-foreground">
                          Legacy: {site.pixel.oldPixelId}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {getDbName(site)}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => toggleStatusMutation.mutate(site)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                          isLive
                            ? 'bg-success/10 text-success border-success/30 hover:bg-success/15'
                            : 'bg-warning/10 text-warning border-warning/35 hover:bg-warning/15'
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isLive ? 'bg-success' : 'bg-warning'
                          )}
                        />
                        <span>{isLive ? 'Active' : 'Draft'}</span>
                      </button>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/sites/${site.slug}`)}
                        className="h-8 gap-1 text-xs font-semibold text-primary hover:text-primary cursor-pointer"
                      >
                        <span>Manage</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default SitesOverviewPage;
