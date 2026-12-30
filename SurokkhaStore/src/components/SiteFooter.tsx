"use client";

import Link from "next/link";
import { JOURNAL_COPY } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { POST_PAGE_COPY } from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";

interface SiteFooterProps {
  variant?: "default" | "archive" | "article";
}

export function SiteFooter({ variant = "default" }: SiteFooterProps) {
  const { language } = useLanguage();
  const journalCopy = JOURNAL_COPY[language];
  const pagesCopy = EDITORIAL_PAGES_COPY[language];
  const postCopy = POST_PAGE_COPY[language];

  if (variant === "archive") {
    return (
      <footer className="border-t border-[#3a2a2e] py-[24px] text-[13px] text-[#bdb2b5]">
        <div className="mx-auto flex w-[min(1180px,calc(100%-64px))] flex-wrap items-center justify-between gap-[12px] max-[660px]:w-[calc(100%-32px)]">
          <span>{language === "bn" ? "© ২০২৬ সুরক্ষা" : "© 2026 Surokkha"}</span>
          <div className="flex flex-wrap items-center gap-[18px]">
            <Link
              href="/about"
              className="transition-colors hover:text-[#ffb3c1]"
            >
              {pagesCopy.nav.about}
            </Link>
            <Link
              href="/contact"
              className="transition-colors hover:text-[#ffb3c1]"
            >
              {pagesCopy.nav.contact}
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-[#ffb3c1]"
            >
              {pagesCopy.nav.privacyPolicy}
            </Link>
          </div>
        </div>
      </footer>
    );
  }

  if (variant === "article") {
    return (
      <footer className="mt-[30px] border-t border-[#3a2a2e] pt-[30px] pb-[38px]">
        <div className="mx-auto flex w-[min(1160px,calc(100%-32px))] items-center justify-between max-[560px]:w-[min(100%-24px,1160px)] max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[14px]">
          <p className="m-0 text-[12px] text-[#bdb2b5]">
            {journalCopy.footerCopyright}
          </p>
          <div className="flex flex-wrap gap-[18px]">
            <Link
              href="/privacy"
              className="text-[12px] text-[#bdb2b5] transition-colors hover:text-[#fbf5ec]"
            >
              {journalCopy.footerPrivacy}
            </Link>
            <Link
              href="/contact"
              className="text-[12px] text-[#bdb2b5] transition-colors hover:text-[#fbf5ec]"
            >
              {journalCopy.footerContact}
            </Link>
            <Link
              href="/blog"
              className="text-[12px] text-[#bdb2b5] transition-colors hover:text-[#fbf5ec]"
            >
              {pagesCopy.nav.archive}
            </Link>
            <Link
              href="/"
              className="text-[12px] text-[#bdb2b5] transition-colors hover:text-[#fbf5ec]"
            >
              {postCopy.footerJournalHome}
            </Link>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      id="about"
      className="border-t border-[#3a2a2e] pt-[30px] pb-[38px]"
    >
      <div className="mx-auto flex w-[min(1180px,calc(100%-32px))] items-center justify-between max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[18px]">
        <p className="m-0 text-[12px] text-[#bdb2b5]">
          {journalCopy.footerCopyright}
        </p>
        <div className="flex flex-wrap gap-[18px]">
          <Link
            href="/about"
            className="text-[13px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec]"
          >
            {pagesCopy.nav.about}
          </Link>
          <Link
            href="/privacy"
            className="text-[13px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec]"
          >
            {journalCopy.footerPrivacy}
          </Link>
          <Link
            href="/contact"
            className="text-[13px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec]"
          >
            {journalCopy.footerContact}
          </Link>
          <a
            href="#top"
            className="text-[13px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec]"
          >
            {journalCopy.footerTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
