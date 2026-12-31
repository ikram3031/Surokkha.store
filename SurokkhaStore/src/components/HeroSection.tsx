"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  POST_PAGE_COPY,
  type ArticlePostData,
} from "@/lib/posts";
import { useBookmarks } from "./BookmarksProvider";
import { useSiteConfig } from "./SiteConfigProvider";

interface HeroSectionProps {
  language: Language;
  featuredPost: ArticlePostData;
}

// Renders a featured article hero banner with dynamic branding fallback
export const HeroSection = ({ language, featuredPost }: HeroSectionProps) => {
  const navCopy = BLOG_NAV_COPY[language];
  const postCopy = POST_PAGE_COPY[language];
  const { brandName, darkLogoUrl } = useSiteConfig();
  const { isSaved, toggleSaved } = useBookmarks();
  const saved = isSaved(featuredPost.slug);

  return (
    <section className="mx-auto grid min-h-[540px] w-[min(1180px,calc(100%-32px))] grid-cols-[1.08fr_0.92fr] items-center gap-[56px] pt-[68px] pb-[64px] max-[820px]:grid-cols-1 max-[820px]:gap-[35px] max-[820px]:py-[52px] max-[560px]:w-[min(100%-24px,1180px)]">
      <div>
        <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
          {navCopy.coverStoryEyebrow}
        </div>
        <h1 className="mt-2 max-w-[650px] font-display text-[clamp(38px,5.4vw,64px)] leading-[1.05] font-normal text-ink">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="transition-colors hover:text-outline-text"
          >
            {featuredPost.title[language]}
          </Link>
        </h1>
        <p className="mt-[22px] mb-[26px] max-w-[560px] text-[17px] leading-[1.8] text-ink-secondary">
          {featuredPost.dek[language]}
        </p>

        <div className="flex flex-wrap items-center gap-[12px]">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="inline-flex items-center justify-center rounded-full bg-primary px-[22px] py-[13px] text-[14px] font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
          >
            {navCopy.readFullGuide}
          </Link>
          <button
            type="button"
            onClick={() => toggleSaved(featuredPost.slug)}
            aria-pressed={saved}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-[16px] py-[12px] text-[13px] font-medium transition-colors ${
              saved
                ? "border-outline-rose bg-rose-tonal text-outline-text"
                : "border-border-subtle bg-surface text-ink-secondary hover:border-outline-rose hover:text-outline-text"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
              aria-hidden="true"
            />
            <span>{saved ? postCopy.savedArticle : postCopy.saveArticle}</span>
          </button>
        </div>

        <p className="mt-[24px] text-[13px] text-ink-muted">
          <strong className="font-medium text-outline-text">
            {featuredPost.cardMeta[language]}
          </strong>{" "}
          · {featuredPost.author.name[language]}
        </p>
      </div>

      <Link
        href={`/blog/${featuredPost.slug}`}
        className="logo-surface group relative block min-h-[420px] overflow-hidden rounded-[14px] border border-border-subtle bg-surface-raised transition-colors hover:border-outline-rose before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_70%_25%,color-mix(in_srgb,var(--accent)_24%,transparent),transparent_33%),linear-gradient(145deg,color-mix(in_srgb,var(--primary)_24%,transparent),transparent_55%)] before:content-[''] max-[820px]:min-h-[330px]"
        aria-label={featuredPost.title[language]}
      >
        {featuredPost.coverImageUrl ? (
          <img
            src={featuredPost.coverImageUrl}
            alt={featuredPost.coverImageAlt || featuredPost.title[language]}
            className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <>
            <div className="pointer-events-none absolute top-[42%] left-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-outline-rose/30" />
            <div className="absolute inset-0 flex items-center justify-center px-[35px] pt-[35px] pb-[118px]">
              <img
                src={darkLogoUrl}
                alt={brandName}
                className="block max-h-[75%] w-[64%] object-contain opacity-95 drop-shadow-[0_18px_40px_color-mix(in_srgb,var(--page)_75%,transparent)] transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
          </>
        )}
        <div className="absolute right-[22px] bottom-[22px] left-[22px] rounded-[10px] border border-border-subtle bg-[color-mix(in_srgb,var(--page)_82%,transparent)] px-[16px] py-[14px] backdrop-blur-sm">
          <span className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            {featuredPost.eyebrow[language]}
          </span>
          <b className="mt-[4px] block font-display text-[20px] font-normal text-ink">
            {featuredPost.breadcrumbTitle[language]}
          </b>
        </div>
      </Link>
    </section>
  );
};
