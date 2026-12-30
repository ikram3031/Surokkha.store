"use client";

import Link from "next/link";
import { BLOG_NAV_COPY } from "@/lib/posts";
import { useLanguage } from "@/components/LanguageProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { ConfidentialQA } from "@/components/ConfidentialQA";
import { SiteFooter } from "@/components/SiteFooter";

export default function AskPrivatelyPage() {
  const { language } = useLanguage();
  const navCopy = BLOG_NAV_COPY[language];

  return (
    <>
      <SiteHeader />

      <main
        id="top"
        className="mx-auto min-h-[72vh] w-[min(980px,calc(100%-32px))] py-[56px] max-[560px]:w-[min(100%-24px,980px)] max-[560px]:py-[36px]"
      >
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="text-[13px] text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
          >
            {navCopy.backToJournal}
          </Link>
        </div>

        <ConfidentialQA language={language} compact={false} headingAs="h1" />
      </main>

      <SiteFooter />
    </>
  );
}
