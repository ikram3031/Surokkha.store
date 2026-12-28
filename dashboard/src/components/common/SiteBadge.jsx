import React from 'react';
import { Globe } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ITEMS_COLLECTION_CONFIG, useProductCollections } from '@/config/productCollections';
import { useSitesData } from '@/pages/sites/useSitesData';
import { cn } from '@/lib/utils';

const BADGE_TONE_CLASSES = [
  'border-emerald-500/40 bg-emerald-500/15 text-emerald-500',
  'border-violet-500/40 bg-violet-500/15 text-violet-500',
  'border-sky-500/40 bg-sky-500/15 text-sky-500',
  'border-amber-500/40 bg-amber-500/15 text-amber-500',
];

// Resolves a storefront's display store prefix dynamically without using its order number prefix
const resolveStorePrefix = (site = {}) =>
  String(site?.storePrefix || site?.shortCode || site?.slug || site?.key || '').trim().toUpperCase();

// Resolves a storefront badge definition dynamically from sites using siteKey or orderNumber prefix
export const resolveSiteBadgeFromSites = (sites = [], siteKey = '', orderNumber = '') => {
  const key = String(siteKey || '').trim().toLowerCase();
  if (key === 'items' || key === 'it') {
    return { code: 'IT', label: 'Shared Items', cls: BADGE_TONE_CLASSES[3] };
  }
  const list = Array.isArray(sites) ? sites : [];
  if (key) {
    const matchedIndex = list.findIndex((site) => {
      const slug = String(site?.slug || '').trim().toLowerCase();
      const sKey = String(site?.key || '').trim().toLowerCase();
      const storePrefix = String(site?.storePrefix || site?.shortCode || '').trim().toLowerCase();
      const domain = String(site?.domain || '').trim().toLowerCase();
      const orderPrefix = String(site?.orderPrefix || '').trim().toLowerCase();
      return slug === key || sKey === key || (storePrefix && storePrefix === key) || domain === key || (orderPrefix && orderPrefix === key);
    });
    if (matchedIndex >= 0) {
      const site = list[matchedIndex];
      const slug = String(site?.slug || site?.key || '').trim();
      return {
        code: resolveStorePrefix(site),
        label: site?.name || site?.domain || slug,
        cls: BADGE_TONE_CLASSES[matchedIndex % BADGE_TONE_CLASSES.length],
      };
    }
  }
  const ord = String(orderNumber || '').trim().toUpperCase();
  if (ord) {
    const sortedByPrefix = list
      .map((site, index) => ({
        site,
        index,
        orderPrefix: String(site?.orderPrefix || '').trim().toUpperCase(),
      }))
      .filter((entry) => entry.orderPrefix)
      .sort((a, b) => b.orderPrefix.length - a.orderPrefix.length);
    const matchedEntry = sortedByPrefix.find((entry) => ord.startsWith(entry.orderPrefix));
    if (matchedEntry) {
      const slug = String(matchedEntry.site?.slug || matchedEntry.site?.key || '').trim();
      return {
        code: resolveStorePrefix(matchedEntry.site),
        label: matchedEntry.site?.name || matchedEntry.site?.domain || slug,
        cls: BADGE_TONE_CLASSES[matchedEntry.index % BADGE_TONE_CLASSES.length],
      };
    }
    if (ord.startsWith('IT')) {
      return { code: 'IT', label: 'Shared Items', cls: BADGE_TONE_CLASSES[3] };
    }
  }
  return null;
};

// Legacy alias resolving a storefront badge definition from siteKey, orderNumber, and sites
export const resolveSiteBadgeMeta = (siteKey = '', orderNumber = '', sites = []) =>
  resolveSiteBadgeFromSites(sites, siteKey, orderNumber);

// Renders a compact monospace storefront badge resolved dynamically from configured sites
export const SiteBadge = ({ siteKey = '', orderNumber = '', showName = false, className }) => {
  const { sites } = useSitesData();
  const meta = resolveSiteBadgeFromSites(sites, siteKey, orderNumber);
  if (!meta) return null;
  return (
    <span
      title={meta.label}
      className={cn(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none whitespace-nowrap',
        meta.cls,
        className
      )}
    >
      <span>{meta.code}</span>
      {showName && <span className="font-sans font-medium">{meta.label}</span>}
    </span>
  );
};

// Renders a reusable multi-storefront selector in pills or select dropdown mode
export const SiteSelector = ({
  value = 'all',
  onChange,
  includeAll = true,
  includeItems = false,
  variant = 'pills',
  className,
}) => {
  const { collections = [] } = useProductCollections();
  const options = [
    ...(includeAll ? [{ key: 'all', prefix: 'ALL', siteName: 'All Storefronts', domain: '' }] : []),
    ...collections.map((c) => ({
      key: c.key,
      prefix: c.prefix,
      siteName: c.siteName,
      domain: c.domain,
      badgeClass: c.badgeClass,
    })),
    ...(includeItems
      ? [{
          key: ITEMS_COLLECTION_CONFIG.key,
          prefix: ITEMS_COLLECTION_CONFIG.prefix,
          siteName: ITEMS_COLLECTION_CONFIG.siteName,
          domain: '',
          badgeClass: ITEMS_COLLECTION_CONFIG.badgeClass,
        }]
      : []),
  ];

  if (variant === 'select') {
    return (
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className={cn('h-9 w-full sm:w-48 text-xs', className)}>
          <SelectValue placeholder="All Storefronts" />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.key} value={opt.key}>
              <span className="inline-flex items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold text-primary">[{opt.prefix}]</span>
                <span>{opt.siteName}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 p-1', className)}>
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            className={cn(
              'inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
              active
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {opt.key === 'all' ? (
              <Globe className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <span className={cn('rounded px-1 py-0.2 font-mono text-[10px] font-bold', active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-foreground')}>
                {opt.prefix}
              </span>
            )}
            <span>{opt.siteName}</span>
          </button>
        );
      })}
    </div>
  );
};
