"use client";

import Link from "next/link";
import { JOURNAL_COPY, SUROKKHA_LOGO_SRC, type Language } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { useLanguage } from "@/components/LanguageProvider";

export default function ContactPage() {
  const { language, setLanguage } = useLanguage();
  const copy = EDITORIAL_PAGES_COPY[language].contact;
  const journalCopy = JOURNAL_COPY[language];

  return (
    <main className="mx-auto max-w-[700px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-[#fbf5ec]">
      <div className="mb-[28px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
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

      <p className="mb-[22px]">
        <img
          src={SUROKKHA_LOGO_SRC}
          alt="Surokkha"
          className="block h-[42px] w-auto"
        />
      </p>

      <div className="text-[12px] tracking-[0.14em] text-[#fb5072] uppercase">
        {copy.eyebrow}
      </div>

      <h1 className="my-[16px] font-display text-[clamp(40px,6vw,56px)] leading-[1.1] font-normal text-[#fbf5ec]">
        {copy.heading}
      </h1>

      <p className="text-[#d9cfd2]">{copy.intro}</p>

      <div className="my-[30px] rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[22px]">
        <strong className="block font-semibold text-[#fbf5ec]">
          {copy.boxHeading}
        </strong>
        <p className="my-[10px] text-[#d9cfd2]">{copy.email}</p>
        <a
          href={`mailto:${copy.email}`}
          className="text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
        >
          {copy.sendCta}
        </a>
      </div>

      <p className="text-[#d9cfd2]">{copy.storeNote}</p>
    </main>
  );
}
