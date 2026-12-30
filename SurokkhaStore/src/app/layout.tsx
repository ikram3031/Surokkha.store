import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { Jost, Manrope, Marcellus, Noto_Sans_Bengali } from "next/font/google";
import {
  fetchSiteConfig,
  resolveAssetUrl,
  type SiteConfigColors,
  type SiteConfigData,
} from "@/lib/api";
import { SiteConfigProvider } from "@/components/SiteConfigProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { BookmarksProvider } from "@/components/BookmarksProvider";
import "./globals.css";

export const dynamic = "force-dynamic";

const marcellus = Marcellus({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-marcellus",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jost",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-sans-bengali",
  display: "swap",
});

const SSR_COLOR_VARS: Array<[keyof SiteConfigColors, string]> = [
  ["primary", "--site-primary"],
  ["accent", "--site-accent"],
  ["bgDark", "--site-bg"],
  ["surface", "--site-surface"],
  ["card", "--site-card"],
  ["border", "--site-border"],
  ["text", "--site-text"],
  ["muted", "--site-muted"],
];

// Builds SSR inline CSS custom properties from validated siteConfig theme colors
const buildThemeStyle = (
  siteConfig: SiteConfigData | null
): CSSProperties | undefined => {
  const colors = siteConfig?.theme?.colors;
  if (!colors) return undefined;
  const vars: Record<string, string> = {};
  for (const [key, cssVar] of SSR_COLOR_VARS) {
    const raw = String(colors[key] || "").trim();
    if (/^#[\da-f]{3,8}$/i.test(raw)) {
      vars[cssVar] = raw;
    }
  }
  return Object.keys(vars).length > 0 ? (vars as CSSProperties) : undefined;
};

// Generates dynamic storefront metadata from live CMS siteConfig
export const generateMetadata = async (): Promise<Metadata> => {
  const siteConfig = await fetchSiteConfig();
  const brandName = siteConfig?.name?.trim() || "Surokkha";
  const title =
    siteConfig?.seo?.title?.trim() || `${brandName} journal | Wellbeing, explained`;
  const description =
    siteConfig?.seo?.description?.trim() ||
    `The ${brandName} journal — calm, useful guidance for modern wellbeing and everyday care.`;
  const ogTitle = siteConfig?.seo?.ogTitle?.trim() || title;
  const ogDescription = siteConfig?.seo?.ogDescription?.trim() || description;
  const ogImage = resolveAssetUrl(siteConfig?.seo?.ogImage);
  const favicon = resolveAssetUrl(siteConfig?.branding?.favicon);
  const canonicalBase =
    siteConfig?.seoExtended?.canonicalBaseUrl?.trim() ||
    process.env.APP_URL ||
    `https://${siteConfig?.domain || "surokkha.store"}`;
  const keywords = siteConfig?.seo?.keywords?.trim();

  return {
    metadataBase: new URL(canonicalBase),
    title,
    description,
    keywords: keywords ? keywords.split(",").map((item) => item.trim()).filter(Boolean) : undefined,
    alternates: {
      canonical: canonicalBase,
    },
    icons: favicon ? { icon: favicon, shortcut: favicon, apple: favicon } : undefined,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      type: "website",
      siteName: brandName,
      url: canonicalBase,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  };
};

// Renders the root HTML shell with live site config, language, and bookmark providers
const RootLayout = async ({
  children,
}: Readonly<{
  children: ReactNode;
}>) => {
  const siteConfig = await fetchSiteConfig();
  const themeStyle = buildThemeStyle(siteConfig);

  return (
    <html
      lang="en"
      style={themeStyle}
      data-scroll-behavior="smooth"
      className={`${marcellus.variable} ${manrope.variable} ${jost.variable} ${notoSansBengali.variable}`}
    >
      <body>
        <SiteConfigProvider initialConfig={siteConfig}>
          <LanguageProvider>
            <BookmarksProvider>{children}</BookmarksProvider>
          </LanguageProvider>
        </SiteConfigProvider>
      </body>
    </html>
  );
};

export default RootLayout;
