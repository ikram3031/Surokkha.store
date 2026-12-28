import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Printer,
  Link as LinkIcon,
  Plus,
  Filter,
  Radio,
  Calendar,
  MoreHorizontal,
  ArrowUpRight,
  RefreshCw,
  Lock,
  Globe,
  Trash2,
  CheckCircle2,
  Layers,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { clientConfig } from '@/clientConfig';
import { apiClient } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { useSitesData } from '@/pages/sites/useSitesData';

const CF_BLUE = '#0051C3';
const CF_ACCENT_BLUE = '#1E88E5';
const CF_LIGHT_BLUE = '#60A5FA';
const CF_AMBER = '#F59E0B';
const CF_PINK = '#EC4899';
const CF_CYAN = '#06B6D4';

// Mini Sparkline component matching Cloudflare's card bottoms
const MiniSparkline = ({ data = [], color = '#0051C3' }) => {
  const points = data.length > 0 ? data : [
    { v: 12 }, { v: 45 }, { v: 22 }, { v: 85 }, { v: 34 }, { v: 110 }, { v: 65 }, { v: 130 }, { v: 40 }, { v: 95 }, { v: 60 }
  ];
  return (
    <div className="h-10 w-full mt-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`spark-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#spark-${color.replace('#', '')})`} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

// Globe Wireframe Visualizer for Country Distribution
const GlobeVisualizer = () => {
  return (
    <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500/10 via-sky-500/5 to-transparent border border-blue-500/20 shadow-inner" />
      <svg viewBox="0 0 160 160" className="w-40 h-40 text-blue-500/80 animate-pulse">
        <circle cx="80" cy="80" r="72" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
        <circle cx="80" cy="80" r="54" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" opacity="0.3" />
        <ellipse cx="80" cy="80" rx="72" ry="28" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="80" cy="80" rx="72" ry="54" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="80" cy="80" rx="28" ry="72" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        <ellipse cx="80" cy="80" rx="54" ry="72" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        <line x1="8" y1="80" x2="152" y2="80" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
        <line x1="80" y1="8" x2="80" y2="152" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
        <circle cx="95" cy="65" r="3" fill="#0051C3" className="animate-ping" />
        <circle cx="95" cy="65" r="2.5" fill="#3B82F6" />
        <circle cx="65" cy="95" r="2" fill="#10B981" />
        <circle cx="110" cy="90" r="2" fill="#F59E0B" />
      </svg>
    </div>
  );
};

// Main Cloudflare Multi-Domain Traffic Overview Analytics component
const CloudflareTrafficOverviewPage = () => {
  const { theme, systemTheme } = useTheme();
  const isDark = (theme === 'system' ? systemTheme : theme) === 'dark';
  const { sites, isLoading: sitesLoading } = useSitesData();

  const cfConfig = clientConfig?.cloudFlareAnalytics;
  const isAccessAllowed = Boolean(cfConfig?.active || clientConfig?.features?.cloudflareAnalytics !== false);

  const availableSites = useMemo(
    () =>
      sites.map((site) => ({
        key: site.slug,
        slug: site.slug,
        name: site.name || site.slug,
        domain: site.domain || '',
        url: site.domain ? `https://${site.domain.replace(/^https?:\/\//, '')}` : '',
        storePrefix: site.storePrefix || site.slug?.toUpperCase() || '',
        orderPrefix: site.orderPrefix || '',
        status: site.status,
      })),
    [sites]
  );

  const [activeSiteKey, setActiveSiteKey] = useState('');
  const [range, setRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [isLiveActive, setIsLiveActive] = useState(true);
  const [isPurging, setIsPurging] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    if (availableSites.length > 0 && (!activeSiteKey || !availableSites.some((s) => s.key === activeSiteKey))) {
      const firstActive = availableSites.find((s) => s.status !== 'inactive') || availableSites[0];
      setActiveSiteKey(firstActive.key);
    }
  }, [availableSites, activeSiteKey]);

  const currentSite = useMemo(() => {
    return availableSites.find((s) => s.key === activeSiteKey) || availableSites[0] || null;
  }, [availableSites, activeSiteKey]);

  // Fetches live Cloudflare analytics data for the selected domain and range
  const fetchOverview = useCallback(async () => {
    if (!isAccessAllowed) {
      setLoading(false);
      return;
    }
    if (!currentSite) {
      if (!sitesLoading) setLoading(false);
      return;
    }
    try {
      const siteParam = `&site=${currentSite.slug}&domain=${currentSite.domain || ''}`;
      const res = await apiClient.get(`/api/v1/system/cloudflare-analytics?range=${range}${siteParam}`);
      if (res.data?.status === 'success' && res.data?.data) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load Cloudflare overview:', err);
    } finally {
      setLoading(false);
    }
  }, [range, isAccessAllowed, currentSite, sitesLoading]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (!isLiveActive || !isAccessAllowed) return;
    const timer = setInterval(() => {
      fetchOverview();
    }, 25000);
    return () => clearInterval(timer);
  }, [isLiveActive, isAccessAllowed, fetchOverview]);

  // Purges edge cache for the active domain
  const handlePurgeCache = async () => {
    setIsPurging(true);
    try {
      const res = await apiClient.post('/api/v1/system/purge-cache', {
        domain: currentSite?.domain || '',
        site: currentSite?.slug || activeSiteKey,
      });
      if (res.data?.status === 'success') {
        toast.success(`Cloudflare edge cache purged successfully for ${currentSite?.domain || 'all domains'}.`);
        fetchOverview();
      } else {
        toast.error(res.data?.message || 'Purge request failed.');
      }
    } catch (err) {
      toast.error('Failed to purge edge cache.');
    } finally {
      setIsPurging(false);
    }
  };

  // Triggers browser print view
  const handlePrint = () => {
    window.print();
  };

  // Copies dashboard link to clipboard
  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Dashboard link copied to clipboard');
  };

  if (!isAccessAllowed) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Traffic Overview Restricted</h2>
        <p className="text-sm text-muted-foreground">
          Cloudflare Live Traffic Overview is enabled exclusively for <strong>Surokkha</strong> storefronts.
        </p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="flex h-[50vh] items-center justify-center space-x-2 bg-background">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="text-muted-foreground font-medium">Loading Cloudflare Data for {currentSite?.domain}...</span>
      </div>
    );
  }

  const summary = data?.summary || {
    totalRequests: '0',
    requestsChange: '0%',
    totalVisits: '0',
    visitsChange: '0%',
    cacheHitRate: '0%',
    cacheHitChange: '0%',
    totalDataTransferMB: '0 MB',
    dataTransferChange: '0%',
  };

  const requestsOverTime = data?.requestsOverTime || [];
  const devices = data?.devices || [];
  const countries = data?.countries || [];
  const statusCodes = data?.statusCodes || {
    '2xx': { formattedCount: '0', percentage: '0' },
    '3xx': { formattedCount: '0', percentage: '0' },
    '4xx': { formattedCount: '0', percentage: '0' },
    '5xx': { formattedCount: '0', percentage: '0' },
  };

  const topPaths = data?.topPaths || [];
  const topHosts = data?.topHosts || [];
  const topClientIps = data?.topClientIps || [];
  const topBrowsers = data?.topBrowsers || [];
  const topOperatingSystems = data?.topOperatingSystems || [];
  const topUserAgents = data?.topUserAgents || [];

  const sparkline1 = (requestsOverTime.slice(0, 14)).map((r) => ({ v: r.requests || 0 }));
  const sparkline2 = (requestsOverTime.slice(0, 14)).map((r) => ({ v: r.requests ? Math.round(r.requests * 0.45) : 0 }));
  const sparkline3 = (requestsOverTime.slice(0, 14)).map((r) => ({ v: r.requests ? Math.round(r.requests * 0.1) : 0 }));
  const sparkline4 = (requestsOverTime.slice(0, 14)).map((r) => ({ v: r.requests || 0 }));

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1440px] mx-auto min-w-0 overflow-x-hidden bg-background min-h-screen font-sans text-foreground">
      {/* 1. Multi-Domain Switcher & Top Header */}
      <PageHeader
        title="Cloudflare Traffic Overview"
        badge={<><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Edge
            </span></>}
        description="Real-time multi-domain CDN metrics, DDoS shielding, and edge caching analytics."
        actions={
          <>
            <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handlePurgeCache}
            disabled={isPurging}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted/70 text-foreground transition-all cursor-pointer disabled:opacity-50"
            title={`Purge edge cache for ${currentSite?.domain}`}
          >
            <RefreshCw className={`h-3.5 w-3.5 text-muted-foreground ${isPurging ? 'animate-spin' : ''}`} />
            <span>{isPurging ? 'Purging...' : 'Purge Cache'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted/70 text-foreground transition-all cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Print</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card hover:bg-muted/70 text-foreground transition-all cursor-pointer"
          >
            <LinkIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Copy link</span>
          </button>

          <a
            href={currentSite?.url || `https://${currentSite?.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0051C3] hover:bg-[#0040A1] text-white transition-all shadow-xs cursor-pointer"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Visit {currentSite?.domain}</span>
          </a>
        </div>
          </>
        }
      />

      {/* 2. Multi-Domain Tabs & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-muted/40 p-2.5 rounded-xl border border-border">
        {/* Domain Selection Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-background rounded-lg border border-border/80 shadow-2xs min-w-0 w-full md:w-auto">
          {availableSites.map((site) => {
            const isSelected = activeSiteKey === site.key;
            return (
              <button
                key={site.key}
                onClick={() => setActiveSiteKey(site.key)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#0051C3] text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Globe className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : 'text-muted-foreground'}`} />
                <span>{site.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                }`}>
                  {site.domain}
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Refresh and Range Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setIsLiveActive(!isLiveActive);
              fetchOverview();
              toast.success(isLiveActive ? 'Live refresh paused' : 'Live refresh active');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
              isLiveActive
                ? 'border-[#0051C3]/40 bg-[#0051C3]/10 text-[#0051C3] dark:text-blue-400'
                : 'border-border bg-card text-muted-foreground'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${isLiveActive ? 'animate-pulse text-[#0051C3]' : ''}`} />
            <span>Live refresh</span>
          </button>

          <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-card text-foreground">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="bg-transparent text-xs font-medium outline-none cursor-pointer pr-1 text-foreground"
            >
              <option value="24h" className="bg-popover text-popover-foreground">Last 24 hours</option>
              <option value="month" className="bg-popover text-popover-foreground">This month</option>
              <option value="7days" className="bg-popover text-popover-foreground">Last 7 days</option>
              <option value="30days" className="bg-popover text-popover-foreground">Last 30 days</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Domain Comparative Header Banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {availableSites.map((site) => {
          const isSelected = activeSiteKey === site.key;
          return (
            <div
              key={site.key}
              onClick={() => setActiveSiteKey(site.key)}
              className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                isSelected
                  ? 'border-[#0051C3] bg-[#0051C3]/5 shadow-xs ring-1 ring-[#0051C3]/30'
                  : 'border-border bg-card hover:bg-muted/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                  isSelected ? 'bg-[#0051C3] text-white' : 'bg-muted text-muted-foreground'
                }`}>
                  <Globe className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{site.name}</span>
                    <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 rounded bg-muted text-muted-foreground">
                      {site.storePrefix}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">{site.domain}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isSelected ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0051C3] dark:text-blue-400 bg-[#0051C3]/10 px-2.5 py-1 rounded-full">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Viewing
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-muted-foreground hover:text-foreground">
                    Switch to {site.key} &rarr;
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Top KPI Cards Strip (4 Cards with mini Sparklines) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Total requests */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-normal text-[12px]">Total requests ({currentSite?.domain})</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-xl font-bold tracking-tight text-foreground">{summary.totalRequests}</span>
            {summary.requestsChange && <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{summary.requestsChange}</span>}
          </div>
          <MiniSparkline data={sparkline1} color="#0051C3" />
        </div>

        {/* Card 2: Total visits */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-normal text-[12px]">Unique visitors ({currentSite?.domain})</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-xl font-bold tracking-tight text-foreground">{summary.totalVisits}</span>
            {summary.visitsChange && <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{summary.visitsChange}</span>}
          </div>
          <MiniSparkline data={sparkline2} color="#0051C3" />
        </div>

        {/* Card 3: Cache-hit rate */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-normal text-[12px]">Cache-hit rate</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-xl font-bold tracking-tight text-foreground">{summary.cacheHitRate}</span>
            {summary.cacheHitChange && <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{summary.cacheHitChange}</span>}
          </div>
          <MiniSparkline data={sparkline3} color="#0051C3" />
        </div>

        {/* Card 4: Total data transfer */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs relative flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-normal text-[12px]">Total data transfer</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span className="text-xl font-bold tracking-tight text-foreground">{summary.totalDataTransferMB}</span>
            {summary.dataTransferChange && <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{summary.dataTransferChange}</span>}
          </div>
          <MiniSparkline data={sparkline4} color="#0051C3" />
        </div>
      </div>

      {/* 5. Requests over time (Main Line Chart) */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Requests over time</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">
              {currentSite?.domain}
            </span>
          </div>
          <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
        </div>
        <div className="flex items-center gap-2 mb-3">
          <span className="h-2 w-2 rounded-full bg-[#0051C3]" />
          <span className="text-xs font-semibold text-foreground">Total requests: {summary.totalRequests}</span>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={requestsOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" stroke={isDark ? '#334155' : '#E2E8F0'} vertical={false} />
              <XAxis dataKey="time" stroke={isDark ? '#94A3B8' : '#94A3B8'} fontSize={10.5} tickLine={false} />
              <YAxis stroke={isDark ? '#94A3B8' : '#94A3B8'} fontSize={10.5} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                  borderColor: isDark ? '#334155' : '#E2E8F0',
                  borderRadius: '4px',
                  fontSize: '11.5px',
                  padding: '6px 10px',
                }}
              />
              <Line
                type="monotone"
                dataKey="requests"
                stroke="#0051C3"
                strokeWidth={1.8}
                dot={false}
                activeDot={{ r: 4, fill: '#0051C3' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. Device Type & Requests by country Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Left: Requests by device type */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-muted-foreground">Requests by device type</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>

          <div className="flex items-center gap-4 text-xs font-medium mb-2 flex-wrap">
            {devices.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />
                <span>{d.name} <strong className="font-semibold text-foreground">{d.formattedCount}</strong></span>
              </div>
            ))}
          </div>

          <div className="h-[210px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={devices}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {devices.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: '4px',
                    fontSize: '11px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Requests by country */}
        <div className="bg-card border border-border rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-muted-foreground">Requests by country</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4">
            <GlobeVisualizer />

            <div className="w-full space-y-2 flex-1">
              {countries.slice(0, 10).map((c, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs gap-3">
                  <span className="text-muted-foreground truncate w-32 shrink-0">{c.name}</span>
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden flex-1">
                    <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${c.relativeWidth}%` }} />
                  </div>
                  <span className="font-mono text-foreground font-semibold text-right w-12 shrink-0">{c.formattedCount}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 7. Status Codes Horizontal Segmented Bar Card */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground">Edge response status codes</span>
          <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
        </div>

        <div className="flex items-center gap-5 text-xs font-medium flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0051C3]" />
            <span>2xx <strong className="font-semibold text-foreground">{statusCodes['2xx']?.formattedCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#06B6D4]" />
            <span>3xx <strong className="font-semibold text-foreground">{statusCodes['3xx']?.formattedCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            <span>4xx <strong className="font-semibold text-foreground">{statusCodes['4xx']?.formattedCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#EC4899]" />
            <span>5xx <strong className="font-semibold text-foreground">{statusCodes['5xx']?.formattedCount}</strong></span>
          </div>
        </div>

        <div className="w-full h-4 rounded-md overflow-hidden flex bg-muted">
          <div style={{ width: `${statusCodes['2xx']?.percentage}%` }} className="h-full bg-[#0051C3] hover:opacity-90 transition-all" title={`2xx: ${statusCodes['2xx']?.percentage}%`} />
          <div style={{ width: `${statusCodes['3xx']?.percentage}%` }} className="h-full bg-[#06B6D4] hover:opacity-90 transition-all" title={`3xx: ${statusCodes['3xx']?.percentage}%`} />
          <div style={{ width: `${statusCodes['4xx']?.percentage}%` }} className="h-full bg-[#F59E0B] hover:opacity-90 transition-all" title={`4xx: ${statusCodes['4xx']?.percentage}%`} />
          <div style={{ width: `${statusCodes['5xx']?.percentage}%` }} className="h-full bg-[#EC4899] hover:opacity-90 transition-all" title={`5xx: ${statusCodes['5xx']?.percentage}%`} />
        </div>
      </div>

      {/* 8. Top Paths, Top Hosts, Top Client IPs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Top paths */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top paths</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topPaths.slice(0, 12).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="font-mono text-[11px] text-foreground truncate w-44 shrink-0" title={item.name}>{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top hosts */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top hosts</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topHosts.slice(0, 12).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="font-mono text-[11px] text-foreground truncate w-44 shrink-0" title={item.name}>{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top client IPs */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top client IPs</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topClientIps.slice(0, 12).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="font-mono text-[11px] text-foreground truncate w-36 shrink-0" title={item.name}>{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 9. Top Browsers, Top Operating Systems, Top User Agents */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Top browsers */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top browsers</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topBrowsers.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="text-[11.5px] text-foreground truncate w-36 shrink-0">{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top operating systems */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top operating systems</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topOperatingSystems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="text-[11.5px] text-foreground truncate w-36 shrink-0">{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top user agents */}
        <div className="bg-card border border-border rounded-xl p-3.5 shadow-2xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-muted-foreground">Top user agents</span>
            <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground/60 cursor-pointer" />
          </div>
          <div className="space-y-1.5">
            {topUserAgents.slice(0, 6).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs gap-2 py-0.5">
                <span className="font-mono text-[10px] text-foreground truncate w-40 shrink-0" title={item.name}>{item.name}</span>
                <div className="w-full h-1 bg-muted rounded-full overflow-hidden flex-1">
                  <div className="h-full bg-[#0051C3] rounded-full" style={{ width: `${item.relativeWidth}%` }} />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground text-right w-10 shrink-0">{item.formattedCount}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CloudflareTrafficOverviewPage;
