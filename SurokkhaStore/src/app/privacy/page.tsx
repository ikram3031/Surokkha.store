"use client";

import Link from "next/link";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { HeaderActions } from "@/components/HeaderActions";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

// Renders the Privacy page powered by live siteConfig branding and contact email
const PrivacyPage = () => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();
  const copy = mergeEditorialPagesCopy(language, siteConfig).privacy;

  return (
    <main className="mx-auto max-w-[760px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-ink">
      <div className="mb-[28px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-error transition-opacity hover:opacity-80"
        >
          {copy.backLink}
        </Link>

        <HeaderActions />
      </div>

      <p className="mb-[22px]">
        <img
          src={darkLogoUrl}
          alt={brandName}
          className="logo-surface block h-[42px] w-auto"
        />
      </p>

      <div className="text-[12px] tracking-[0.14em] text-accent uppercase">
        {copy.eyebrow}
      </div>

      <h1 className="my-[16px] font-display text-[clamp(38px,6vw,54px)] leading-[1.12] font-normal text-ink">
        {copy.heading}
      </h1>

      <p className="text-ink-secondary">{copy.intro}</p>

      <h2 className="mt-[42px] mb-[12px] font-display text-[28px] leading-[1.2] font-normal text-ink">
        {copy.collectHeading}
      </h2>
      <p className="text-ink-secondary">{copy.collectBody}</p>

      <h2 className="mt-[42px] mb-[12px] font-display text-[28px] leading-[1.2] font-normal text-ink">
        {copy.notDoHeading}
      </h2>
      <p className="text-ink-secondary">{copy.notDoBody}</p>

      <h2 className="mt-[42px] mb-[12px] font-display text-[28px] leading-[1.2] font-normal text-ink">
        {copy.questionsHeading}
      </h2>
      <p className="text-ink-secondary">
        {copy.questionsBefore}
        <a
          href={`mailto:${copy.email}`}
          className="text-gold-text transition-colors hover:text-ink"
        >
          {copy.email}
        </a>
        {copy.questionsAfter}
      </p>
    </main>
  );
};

export default PrivacyPage;
