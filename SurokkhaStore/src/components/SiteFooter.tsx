"use client";

import Link from "next/link";
import { mergeJournalCopy } from "@/lib/journal";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { POST_PAGE_COPY } from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";

interface SiteFooterProps {
  variant?: "default" | "archive" | "article";
}

// Normalizes a WhatsApp number for external wa.me links
const buildWhatsappHref = (number: string, message?: string): string => {
  const digits = number.replace(/[^\d]/g, "");
  if (!digits) return "";
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
};

// Renders the storefront footer with dynamic CMS copyright, contact, and social links
export const SiteFooter = ({ variant = "default" }: SiteFooterProps) => {
  const { language } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const journalCopy = mergeJournalCopy(language, siteConfig);
  const pagesCopy = mergeEditorialPagesCopy(language, siteConfig);
  const postCopy = POST_PAGE_COPY[language];

  const contact = siteConfig?.contact;
  const whatsappHref = contact?.whatsappNumber
    ? buildWhatsappHref(contact.whatsappNumber, contact.whatsappDefaultMessage)
    : "";

  const widthClass =
    variant === "archive"
      ? "w-[min(1180px,calc(100%-64px))] max-[660px]:w-[calc(100%-32px)]"
      : variant === "article"
        ? "w-[min(1160px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1160px)]"
        : "w-[min(1180px,calc(100%-32px))] max-[560px]:w-[min(100%-24px,1180px)]";

  return (
    <footer
      id={variant === "default" ? "about" : undefined}
      className={`${variant === "article" ? "mt-[30px]" : ""} border-t border-border-subtle pt-[30px] pb-[38px] text-ink-muted`}
    >
      <div
        className={`mx-auto flex flex-wrap items-center justify-between gap-[18px] ${widthClass} max-[560px]:flex-col max-[560px]:items-start`}
      >
        <div className="space-y-1">
          <p className="m-0 text-[12px] text-ink-muted">
            {journalCopy.footerCopyright}
          </p>
          {contact?.email || contact?.phone || whatsappHref ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-secondary">
              {contact?.email ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="transition-colors hover:text-ink"
                >
                  {contact.email}
                </a>
              ) : null}
              {contact?.phone ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="transition-colors hover:text-ink"
                >
                  {contact.phone}
                </a>
              ) : null}
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-ink"
                >
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-[18px] text-[13px] text-ink-secondary">
          <Link href="/about" className="transition-colors hover:text-ink">
            {pagesCopy.nav.about}
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-ink">
            {journalCopy.footerPrivacy}
          </Link>
          <Link href="/contact" className="transition-colors hover:text-ink">
            {journalCopy.footerContact}
          </Link>
          {variant === "article" ? (
            <>
              <Link href="/blog" className="transition-colors hover:text-ink">
                {pagesCopy.nav.archive}
              </Link>
              <Link href="/" className="transition-colors hover:text-ink">
                {postCopy.footerJournalHome}
              </Link>
            </>
          ) : null}
          {contact?.facebookUrl ? (
            <a
              href={contact.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-gold-text"
            >
              Facebook
            </a>
          ) : null}
          {contact?.instagramUrl ? (
            <a
              href={contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-gold-text"
            >
              Instagram
            </a>
          ) : null}
          {variant === "default" ? (
            <a href="#top" className="transition-colors hover:text-ink">
              {journalCopy.footerTop}
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
};
