"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { resolveAssetUrl, type SiteConfigColors, type SiteConfigData } from "@/lib/api";
import { DEFAULT_LOGO_SRC } from "@/lib/journal";

interface SiteConfigContextValue {
  siteConfig: SiteConfigData | null;
  resolveMediaUrl: (url?: string) => string;
  brandName: string;
  primaryLogoUrl: string;
  darkLogoUrl: string;
  faviconUrl: string;
}

const COLOR_VAR_MAP: Array<[keyof SiteConfigColors, string]> = [
  ["primary", "--site-primary"],
  ["accent", "--site-accent"],
  ["bgDark", "--site-bg"],
  ["surface", "--site-surface"],
  ["card", "--site-card"],
  ["border", "--site-border"],
  ["text", "--site-text"],
  ["muted", "--site-muted"],
];

const HEX_COLOR_PATTERN = /^#[\da-f]{3,8}$/i;

// Validates a hex color string before applying it as a CSS custom property
const normalizeHexColor = (value?: string): string => {
  const trimmed = String(value || "").trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : "";
};

const SiteConfigContext = createContext<SiteConfigContextValue>({
  siteConfig: null,
  resolveMediaUrl: resolveAssetUrl,
  brandName: "Surokkha",
  primaryLogoUrl: DEFAULT_LOGO_SRC,
  darkLogoUrl: DEFAULT_LOGO_SRC,
  faviconUrl: "",
});

// Provides live storefront CMS configuration and applies theme color variables
export const SiteConfigProvider = ({
  initialConfig,
  children,
}: {
  initialConfig: SiteConfigData | null;
  children: ReactNode;
}) => {
  useEffect(() => {
    const colors = initialConfig?.theme?.colors;
    const rootStyle = document.documentElement.style;
    for (const [key, cssVar] of COLOR_VAR_MAP) {
      const validHex = normalizeHexColor(colors?.[key]);
      if (validHex) {
        rootStyle.setProperty(cssVar, validHex);
      } else {
        rootStyle.removeProperty(cssVar);
      }
    }
  }, [initialConfig]);

  const value = useMemo<SiteConfigContextValue>(() => {
    const resolvedPrimary = resolveAssetUrl(initialConfig?.branding?.primaryLogo);
    const resolvedDark = resolveAssetUrl(initialConfig?.branding?.darkLogo);
    return {
      siteConfig: initialConfig,
      resolveMediaUrl: resolveAssetUrl,
      brandName: initialConfig?.name?.trim() || "Surokkha",
      primaryLogoUrl: resolvedPrimary || resolvedDark || DEFAULT_LOGO_SRC,
      darkLogoUrl: resolvedDark || resolvedPrimary || DEFAULT_LOGO_SRC,
      faviconUrl: resolveAssetUrl(initialConfig?.branding?.favicon),
    };
  }, [initialConfig]);

  return (
    <SiteConfigContext.Provider value={value}>
      {children}
    </SiteConfigContext.Provider>
  );
};

// Returns the active storefront configuration and resolved branding assets
export const useSiteConfig = (): SiteConfigContextValue =>
  useContext(SiteConfigContext);
