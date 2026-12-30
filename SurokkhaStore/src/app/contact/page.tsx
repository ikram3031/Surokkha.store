"use client";

import Link from "next/link";
import { SUROKKHA_LOGO_SRC } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { HeaderActions } from "@/components/HeaderActions";
import { useLanguage } from "@/components/LanguageProvider";

export default function ContactPage() {
  const { language } = useLanguage();
  const copy = EDITORIAL_PAGES_COPY[language].contact;

  return (
    <main className="mx-auto max-w-[700px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-[#fbf5ec]">
      <div className="mb-[28px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
        >
          {copy.backLink}
        </Link>

        <HeaderActions />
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
