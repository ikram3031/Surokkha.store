"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import type { ApiTagItem } from "@/lib/api";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  POST_PAGE_COPY,
  formatTagFallbackLabel,
  type ArticlePostData,
} from "@/lib/posts";
import { useBookmarks } from "./BookmarksProvider";
import { useSiteConfig } from "./SiteConfigProvider";

interface ArticleCardProps {
  post: ArticlePostData;
  language: Language;
  tagsList?: ApiTagItem[];
}

// Renders an editorial article card with cover image, category link, tags, and bookmark toggle
export const ArticleCard = ({ post, language, tagsList = [] }: ArticleCardProps) => {
  const navCopy = BLOG_NAV_COPY[language];
  const postCopy = POST_PAGE_COPY[language];
  const { brandName, darkLogoUrl } = useSiteConfig();
  const { isSaved, toggleSaved } = useBookmarks();
  const saved = isSaved(post.slug);
  const primaryCategory = post.categoryMeta?.[0];
  const readTimeText =
    post.eyebrow[language].split("·")[1]?.trim() ?? `${post.readMinutes} min`;

  return (
    <article className="flex flex-col overflow-hidden rounded-[14px] border border-border-subtle bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-outline-rose">
      <Link
        href={`/blog/${post.slug}`}
        className="logo-surface relative flex h-[176px] items-center justify-center overflow-hidden bg-surface-raised before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(135deg,color-mix(in_srgb,var(--primary)_24%,transparent),transparent_60%)] before:content-['']"
        aria-label={post.title[language]}
      >
        {post.coverImageUrl ? (
          <img
            src={post.coverImageUrl}
            alt={post.coverImageAlt || post.title[language]}
            className="relative h-full w-full object-cover"
          />
        ) : (
          <img
            src={darkLogoUrl}
            alt={brandName}
            aria-hidden="true"
            className="relative block max-h-[112px] w-[44%] object-contain"
          />
        )}
      </Link>

      <div className="flex flex-1 flex-col p-[20px]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.06em] text-ink-muted uppercase">
            {post.primaryCategory ? (
              <Link
                href={`/category/${post.primaryCategory}`}
                className="font-semibold text-accent transition-colors hover:text-outline-text"
              >
                {primaryCategory?.name[language] ??
                  post.breadcrumbCategory[language]}
              </Link>
            ) : (
              <span className="font-semibold text-accent">
                {post.breadcrumbCategory[language]}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span>{readTimeText}</span>
          </div>

          <button
            type="button"
            onClick={() => toggleSaved(post.slug)}
            aria-pressed={saved}
            aria-label={`${
              saved ? navCopy.removeBookmark : navCopy.bookmarkArticle
            }: ${post.title[language]}`}
            className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
              saved
                ? "border-outline-rose bg-rose-tonal text-outline-text"
                : "border-border-subtle bg-surface-raised text-ink-muted hover:border-outline-rose hover:text-outline-text"
            }`}
            title={saved ? postCopy.savedArticle : postCopy.saveArticle}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <h3 className="mt-[9px] mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-ink">
          <Link
            href={`/blog/${post.slug}`}
            className="transition-colors hover:text-outline-text"
          >
            {post.title[language]}
          </Link>
        </h3>

        <p className="mb-[14px] text-[14px] leading-[1.65] text-ink-secondary">
          {post.cardSummary[language]}
        </p>

        {post.tagSlugs.length > 0 ? (
          <div className="mb-[16px] flex flex-wrap gap-1.5">
            {post.tagSlugs.map((tagSlug, idx) => {
              const matchedTag = tagsList.find((item) => item.slug === tagSlug);
              const label =
                matchedTag?.name[language] ??
                post.tags[language]?.[idx] ??
                formatTagFallbackLabel(tagSlug);
              return (
                <Link
                  key={tagSlug}
                  href={`/tag/${tagSlug}`}
                  className="rounded-full border border-border-subtle bg-surface-raised px-2.5 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                >
                  #{label}
                </Link>
              );
            })}
          </div>
        ) : null}

        <div className="mt-auto flex items-center justify-between border-t border-border-subtle/70 pt-3.5">
          <span className="text-[12px] text-ink-muted">
            {post.author.name[language]}
          </span>
          <Link
            href={`/blog/${post.slug}`}
            className="inline-flex items-center text-[13px] font-semibold text-gold-text transition-colors hover:text-ink"
          >
            {navCopy.readStory}
          </Link>
        </div>
      </div>
    </article>
  );
};
