"use client";

import Link from "next/link";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { HeaderActions } from "@/components/HeaderActions";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

// Renders the About page powered by live siteConfig branding and CMS copy
const AboutPage = () => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();
  const copy = mergeEditorialPagesCopy(language, siteConfig).about;

  return (
    <main className="mx-auto max-w-[760px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-ink">
      <div className="mb-[60px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-block text-error transition-opacity hover:opacity-80"
        >
          {copy.backLink}
        </Link>

        <HeaderActions />
      </div>

      <img
        src={darkLogoUrl}
        alt={brandName}
        className="logo-surface mb-[18px] block h-[42px] w-auto"
      />

      <div className="text-[12px] tracking-[0.14em] text-accent uppercase">
        {copy.eyebrow}
      </div>

      <h1 className="my-[16px] font-display text-[clamp(42px,6vw,58px)] leading-[1.15] font-normal text-ink">
        {copy.heading}
      </h1>

      <p className="text-ink-secondary">{copy.intro}</p>

      <h2 className="mt-[48px] mb-[14px] font-display text-[30px] leading-[1.15] font-normal text-ink">
        {copy.whyHeading}
      </h2>
      <p className="text-ink-secondary">{copy.whyBody}</p>

      <h2 className="mt-[48px] mb-[14px] font-display text-[30px] leading-[1.15] font-normal text-ink">
        {copy.standardHeading}
      </h2>
      <p className="text-ink-secondary">{copy.standardBody}</p>

      <p className="mt-[32px]">
        <Link
          href="/blog"
          className="text-gold-text transition-colors hover:text-ink"
        >
          {copy.archiveCta}
        </Link>
      </p>
    </main>
  );
};

export default AboutPage;
