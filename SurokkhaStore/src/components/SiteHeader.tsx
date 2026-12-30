"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  JOURNAL_COPY,
  SUROKKHA_LOGO_SRC,
} from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { HeaderActions } from "./HeaderActions";
import { useLanguage } from "./LanguageProvider";

interface SiteHeaderProps {
  variant?: "default" | "archive" | "article";
}

export function SiteHeader({ variant = "default" }: SiteHeaderProps) {
  const { language } = useLanguage();
  const pathname = usePathname();

  const journalCopy = JOURNAL_COPY[language];
  const nav = EDITORIAL_PAGES_COPY[language].nav;

  const isArchive = variant === "archive";
  const isArticle = variant === "article";

  const isArchivePath =
    pathname === "/blog" ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/tag/");

  if (isArchive) {
    return (
      <header className="sticky top-0 z-20 border-b border-[#3a2a2e] bg-[rgba(17,13,15,0.94)] backdrop-blur-[18px]">
        <div className="mx-auto flex min-h-[78px] w-[min(1180px,calc(100%-64px))] items-center justify-between gap-[12px] max-[660px]:w-[calc(100%-32px)]">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-[12px]"
            aria-label={journalCopy.brandAriaLabel}
          >
            <img
              src={SUROKKHA_LOGO_SRC}
              alt="Surokkha"
              className="block h-[40px] w-auto max-[660px]:h-[32px]"
            />
            <span className="border-l border-[#3a2a2e] pl-[14px] text-[11px] tracking-[0.16em] text-[#fbf5ec] uppercase max-[560px]:hidden">
              {journalCopy.brandTagline}
            </span>
          </Link>

          <nav
            className="flex items-center gap-[26px]"
            aria-label={journalCopy.navAriaLabel}
          >
            <Link
              href="/"
              className={`max-[861px]:hidden py-[9px] text-[14px] transition-colors hover:text-[#ffb3c1] ${
                pathname === "/"
                  ? "border-b-2 border-[#fb5072] text-[#ffb3c1]"
                  : "text-[#fbf5ec]"
              }`}
            >
              {nav.home}
            </Link>
            <Link
              href="/blog"
              aria-current={isArchivePath ? "page" : undefined}
              className={`max-[861px]:hidden py-[9px] text-[14px] transition-colors hover:text-[#ffb3c1] ${
                isArchivePath
                  ? "border-b-2 border-[#fb5072] text-[#ffb3c1]"
                  : "text-[#fbf5ec]"
              }`}
            >
              {nav.archive}
            </Link>
            <Link
              href="/about"
              className={`max-[861px]:hidden py-[9px] text-[14px] transition-colors hover:text-[#ffb3c1] ${
                pathname === "/about"
                  ? "border-b-2 border-[#fb5072] text-[#ffb3c1]"
                  : "text-[#fbf5ec]"
              }`}
            >
              {nav.about}
            </Link>
            <Link
              href="/contact"
              className={`max-[861px]:hidden py-[9px] text-[14px] transition-colors hover:text-[#ffb3c1] ${
                pathname === "/contact"
                  ? "border-b-2 border-[#fb5072] text-[#ffb3c1]"
                  : "text-[#fbf5ec]"
              }`}
            >
              {nav.contact}
            </Link>

            <HeaderActions />
          </nav>
        </div>
      </header>
    );
  }

  const shellWidth = isArticle
    ? "w-[min(1160px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1160px)]"
    : "w-[min(1180px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1180px)]";

  return (
    <header className="sticky top-0 z-20 border-b border-[#3a2a2e] bg-[rgba(17,13,15,0.92)] backdrop-blur-[18px]">
      <div
        className={`mx-auto flex min-h-[78px] items-center justify-between gap-[24px] max-[560px]:gap-[10px] ${shellWidth}`}
      >
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-[12px]"
          aria-label={journalCopy.brandAriaLabel}
        >
          <img
            src={SUROKKHA_LOGO_SRC}
            alt="Surokkha"
            className="block h-[42px] w-auto max-w-full max-[560px]:h-[34px]"
          />
          <span className="text-[12px] tracking-[0.12em] text-[#bdb2b5] uppercase max-[560px]:hidden">
            {journalCopy.brandTagline}
          </span>
        </Link>

        <nav
          className="flex items-center gap-[24px] max-[560px]:gap-[8px]"
          aria-label={journalCopy.navAriaLabel}
        >
          <Link
            href="/#latest"
            className="text-[14px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec] max-[861px]:hidden"
          >
            {nav.latest}
          </Link>
          <Link
            href="/blog"
            className="text-[14px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec] max-[861px]:hidden"
          >
            {nav.archive}
          </Link>
          <Link
            href="/#guides"
            className="text-[14px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec] max-[861px]:hidden"
          >
            {nav.guides}
          </Link>
          <Link
            href="/about"
            className="text-[14px] text-[#d9cfd2] transition-colors hover:text-[#fbf5ec] max-[861px]:hidden"
          >
            {nav.about}
          </Link>

          <HeaderActions />
        </nav>
      </div>
    </header>
  );
}
