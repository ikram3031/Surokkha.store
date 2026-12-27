import React from 'react';
import { Globe } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ITEMS_COLLECTION_CONFIG, useProductCollections } from '@/config/productCollections';
import { cn } from '@/lib/utils';

const SITE_BADGE_MAP = {
  ssh: { code: 'SH', label: 'Surokkha Shop', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500' },
  sh: { code: 'SH', label: 'Surokkha Shop', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500' },
  sst: { code: 'SST', label: 'Surokkha Store', cls: 'border-violet-500/40 bg-violet-500/15 text-violet-500' },
  st: { code: 'SST', label: 'Surokkha Store', cls: 'border-violet-500/40 bg-violet-500/15 text-violet-500' },
  plx: { code: 'PX', label: 'Plexivia Online', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-500' },
  px: { code: 'PX', label: 'Plexivia Online', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-500' },
  items: { code: 'IT', label: 'Shared Items', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-500' },
  it: { code: 'IT', label: 'Shared Items', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-500' },
};

// Resolves a storefront badge definition from a siteKey, slug, or orderNumber prefix
export const resolveSiteBadgeMeta = (siteKey = '', orderNumber = '') => {
  const key = String(siteKey || '').trim().toLowerCase();
  if (key && SITE_BADGE_MAP[key]) return SITE_BADGE_MAP[key];
  const ord = String(orderNumber || '').trim().toUpperCase();
  if (ord.startsWith('SST')) return SITE_BADGE_MAP.sst;
  if (ord.startsWith('PX')) return SITE_BADGE_MAP.plx;
  if (ord.startsWith('SH')) return SITE_BADGE_MAP.ssh;
  if (ord.startsWith('IT')) return SITE_BADGE_MAP.items;
  return null;
};

// Renders a compact monospace storefront badge (SH / SST / PX / IT)
export const SiteBadge = ({ siteKey = '', orderNumber = '', showName = false, className }) => {
  const meta = resolveSiteBadgeMeta(siteKey, orderNumber);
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
  const collections = useProductCollections();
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
