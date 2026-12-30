"use client";

import Link from "next/link";
import { JOURNAL_COPY, SUROKKHA_LOGO_SRC, type Language } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { useLanguage } from "@/components/LanguageProvider";

export default function AboutPage() {
  const { language, setLanguage } = useLanguage();
  const copy = EDITORIAL_PAGES_COPY[language].about;
  const journalCopy = JOURNAL_COPY[language];

  return (
    <main className="mx-auto max-w-[760px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-[#fbf5ec]">
      <div className="mb-[60px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-block text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
        >
          {copy.backLink}
        </Link>

        <div>
          <label className="sr-only" htmlFor="language-switch">
            {journalCopy.languageLabel}
          </label>
          <select
            id="language-switch"
            aria-label={journalCopy.languageLabel}
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
            className="cursor-pointer rounded-full border border-[#3a2a2e] bg-[#1c1416] px-[12px] py-[8px] text-[12px] font-medium text-[#d9cfd2] focus:border-[#fb7185] focus:outline-2 focus:outline-[rgba(251,113,133,0.3)]"
          >
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
          </select>
        </div>
      </div>

      <img
        src={SUROKKHA_LOGO_SRC}
        alt="Surokkha"
        className="mb-[18px] block h-[42px] w-auto"
      />

      <div className="text-[12px] tracking-[0.14em] text-[#fb5072] uppercase">
        {copy.eyebrow}
      </div>

      <h1 className="my-[16px] font-display text-[clamp(42px,6vw,58px)] leading-[1.15] font-normal text-[#fbf5ec]">
        {copy.heading}
      </h1>

      <p className="text-[#d9cfd2]">{copy.intro}</p>

      <h2 className="mt-[48px] mb-[14px] font-display text-[30px] leading-[1.15] font-normal text-[#fbf5ec]">
        {copy.whyHeading}
      </h2>
      <p className="text-[#d9cfd2]">{copy.whyBody}</p>

      <h2 className="mt-[48px] mb-[14px] font-display text-[30px] leading-[1.15] font-normal text-[#fbf5ec]">
        {copy.standardHeading}
      </h2>
      <p className="text-[#d9cfd2]">{copy.standardBody}</p>

      <p className="mt-[32px]">
        <Link
          href="/blog"
          className="text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
        >
          {copy.archiveCta}
        </Link>
      </p>
    </main>
  );
}
