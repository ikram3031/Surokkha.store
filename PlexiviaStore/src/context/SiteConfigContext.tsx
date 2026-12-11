import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  SiteConfig,
  buildGoogleFontsUrl,
  getBrowserTenantDomain,
  getFallbackSiteConfig,
  mergeSiteConfig,
} from '../config/tenants';
import { API_BASE_URL } from '../services/api';
import { useStore } from '../store/useStore';

declare global {
  interface Window {
    __SITE_CONFIG__?: Partial<SiteConfig>;
  }
}

interface SiteConfigContextValue {
  siteConfig: SiteConfig;
  domain: string;
  isLoading: boolean;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);

// Resolves initial SiteConfig synchronously from SSR bootstrap or built-in tenant fallback
const getInitialSiteConfig = (domain: string): SiteConfig => {
  const fallback = getFallbackSiteConfig(domain);
  if (typeof window !== 'undefined' && window.__SITE_CONFIG__) {
    return mergeSiteConfig(fallback, window.__SITE_CONFIG__);
  }
  return fallback;
};

// Applies theme CSS variables, document title, and Google Fonts stylesheet to the DOM
const applyThemeToDocument = (config: SiteConfig): void => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const c = config.theme.colors;
  const fontSans = `'${config.theme.fontSans}', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
  const fontDisplay = `'${config.theme.fontDisplay}', '${config.theme.fontSans}', sans-serif`;

  root.style.setProperty('--color-plexivia-dark', c.bgDark);
  root.style.setProperty('--color-plexivia-surface', c.surface);
  root.style.setProperty('--color-plexivia-card', c.card);
  root.style.setProperty('--color-plexivia-border', c.border);
  root.style.setProperty('--color-plexivia-border-light', c.borderLight);
  root.style.setProperty('--color-plexivia-cyan', c.primary);
  root.style.setProperty('--color-plexivia-green', c.accent);
  root.style.setProperty('--color-plexivia-white', c.text);
  root.style.setProperty('--color-plexivia-muted', c.muted);
  root.style.setProperty('--font-sans', fontSans);
  root.style.setProperty('--font-display', fontDisplay);

  const nextTitle = config.seo.title || config.name;
  if (nextTitle && document.title !== nextTitle) {
    document.title = nextTitle;
  }

  const fontsUrl = buildGoogleFontsUrl(config.theme.fontSans, config.theme.fontDisplay);
  if (fontsUrl) {
    const existing = document.getElementById('tenant-google-fonts') as HTMLLinkElement | null;
    if (existing) {
      if (existing.href !== fontsUrl) {
        existing.href = fontsUrl;
      }
    } else {
      const link = document.createElement('link');
      link.id = 'tenant-google-fonts';
      link.rel = 'stylesheet';
      link.href = fontsUrl;
      document.head.appendChild(link);
    }
  }
};

// Provides dynamic multi-tenant SiteConfig and applies runtime CSS variables
export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const domain = useMemo(() => getBrowserTenantDomain(), []);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => getInitialSiteConfig(domain));
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    applyThemeToDocument(siteConfig);
    if (typeof window !== 'undefined') {
      window.__SITE_CONFIG__ = siteConfig;
    }
  }, [siteConfig]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const initialCollection = getInitialSiteConfig(domain).catalogCollection;

    const refreshSiteConfig = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(domain)}`,
          {
            headers: {
              Accept: 'application/json',
            },
            signal: controller.signal,
          }
        );
        if (!res.ok) return;
        const payload = (await res.json()) as { data?: Partial<SiteConfig> | null };
        if (active && payload?.data) {
          const fallback = getFallbackSiteConfig(domain);
          const merged = mergeSiteConfig(fallback, payload.data);
          if (typeof window !== 'undefined') {
            window.__SITE_CONFIG__ = merged;
          }
          setSiteConfig(merged);
          if (merged.catalogCollection !== initialCollection) {
            useStore.getState().fetchProducts(merged.catalogCollection);
          }
        }
      } catch {
        return;
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    refreshSiteConfig();

    return () => {
      active = false;
      controller.abort();
    };
  }, [domain]);

  const value = useMemo(
    () => ({ siteConfig, domain, isLoading }),
    [siteConfig, domain, isLoading]
  );

  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
};

// Returns the active tenant SiteConfig context value
export const useSiteConfig = (): SiteConfigContextValue => {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) {
    const domain = getBrowserTenantDomain();
    return {
      siteConfig: getFallbackSiteConfig(domain),
      domain,
      isLoading: false,
    };
  }
  return ctx;
};
