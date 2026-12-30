"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mergeJournalCopy } from "@/lib/journal";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { HeaderActions } from "./HeaderActions";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";

interface SiteHeaderProps {
  variant?: "default" | "archive" | "article";
}

// Renders the sticky storefront header with optional CMS announcement bar
export const SiteHeader = ({ variant = "default" }: SiteHeaderProps) => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();
  const pathname = usePathname();

  const journalCopy = mergeJournalCopy(language, siteConfig);
  const nav = mergeEditorialPagesCopy(language, siteConfig).nav;

  const isArchive = variant === "archive";
  const isArticle = variant === "article";
  const isArchivePath =
    pathname === "/blog" ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/tag/");

  const promoItem = siteConfig?.cms?.headerPromos?.[0];
  const announcementText =
    promoItem?.text || siteConfig?.cms?.announcement || "";
  const announcementLink = promoItem?.link || "";

  const shellWidth = isArchive
    ? "w-[min(1180px,calc(100%-64px))] max-[660px]:w-[calc(100%-32px)]"
    : isArticle
      ? "w-[min(1160px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1160px)]"
      : "w-[min(1180px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1180px)]";

  return (
    <>
      {announcementText ? (
        <div className="border-b border-border-subtle bg-wine px-4 py-2 text-center text-[12px] leading-[1.4] text-ink-secondary">
          {announcementLink ? (
            <Link
              href={announcementLink}
              className="transition-colors hover:text-gold-text"
            >
              {announcementText}
            </Link>
          ) : (
            <span>{announcementText}</span>
          )}
        </div>
      ) : null}

      <header className="sticky top-0 z-20 border-b border-border-subtle bg-[color-mix(in_srgb,var(--page)_94%,transparent)] backdrop-blur-[18px]">
        <div
          className={`mx-auto flex min-h-[78px] items-center justify-between gap-[24px] max-[560px]:gap-[10px] ${shellWidth}`}
        >
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-[12px]"
            aria-label={journalCopy.brandAriaLabel}
          >
            <img
              src={darkLogoUrl}
              alt={brandName}
              className="block h-[42px] w-auto max-w-full max-[660px]:h-[34px]"
            />
            <span
              className={
                isArchive
                  ? "border-l border-border-subtle pl-[14px] text-[11px] tracking-[0.16em] text-ink uppercase max-[560px]:hidden"
                  : "text-[12px] tracking-[0.12em] text-ink-muted uppercase max-[560px]:hidden"
              }
            >
              {journalCopy.brandTagline}
            </span>
          </Link>

          <nav
            className={`flex items-center ${isArchive ? "gap-[26px]" : "gap-[24px] max-[560px]:gap-[8px]"}`}
            aria-label={journalCopy.navAriaLabel}
          >
            {isArchive ? (
              <>
                <Link
                  href="/"
                  className={`py-[9px] text-[14px] transition-colors hover:text-outline-text max-[861px]:hidden ${
                    pathname === "/"
                      ? "border-b-2 border-accent text-outline-text"
                      : "text-ink"
                  }`}
                >
                  {nav.home}
                </Link>
                <Link
                  href="/blog"
                  aria-current={isArchivePath ? "page" : undefined}
                  className={`py-[9px] text-[14px] transition-colors hover:text-outline-text max-[861px]:hidden ${
                    isArchivePath
                      ? "border-b-2 border-accent text-outline-text"
                      : "text-ink"
                  }`}
                >
                  {nav.archive}
                </Link>
                <Link
                  href="/about"
                  className={`py-[9px] text-[14px] transition-colors hover:text-outline-text max-[861px]:hidden ${
                    pathname === "/about"
                      ? "border-b-2 border-accent text-outline-text"
                      : "text-ink"
                  }`}
                >
                  {nav.about}
                </Link>
                <Link
                  href="/contact"
                  className={`py-[9px] text-[14px] transition-colors hover:text-outline-text max-[861px]:hidden ${
                    pathname === "/contact"
                      ? "border-b-2 border-accent text-outline-text"
                      : "text-ink"
                  }`}
                >
                  {nav.contact}
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/#latest"
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink max-[861px]:hidden"
                >
                  {nav.latest}
                </Link>
                <Link
                  href="/blog"
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink max-[861px]:hidden"
                >
                  {nav.archive}
                </Link>
                <Link
                  href="/#guides"
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink max-[861px]:hidden"
                >
                  {nav.guides}
                </Link>
                <Link
                  href="/about"
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink max-[861px]:hidden"
                >
                  {nav.about}
                </Link>
                <Link
                  href="/saved"
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink max-[861px]:hidden"
                >
                  {nav.saved}
                </Link>
              </>
            )}

            <HeaderActions />
          </nav>
        </div>
      </header>
    </>
  );
};
