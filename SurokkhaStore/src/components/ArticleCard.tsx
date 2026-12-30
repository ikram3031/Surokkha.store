"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { SUROKKHA_LOGO_SRC, type Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  getCategoryBySlug,
  getTagBySlug,
  type ArticlePostData,
} from "@/lib/posts";
import { useBookmarks } from "./BookmarksProvider";

interface ArticleCardProps {
  post: ArticlePostData;
  language: Language;
}

export function ArticleCard({ post, language }: ArticleCardProps) {
  const navCopy = BLOG_NAV_COPY[language];
  const { isSaved, toggleSaved } = useBookmarks();
  const saved = isSaved(post.slug);
  const category = getCategoryBySlug(post.primaryCategory);

  return (
    <article className="flex flex-col overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-[#fb7185]">
      <Link
        href={`/blog/${post.slug}`}
        className="relative flex h-[176px] items-center justify-center overflow-hidden bg-[#261b1e] before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(135deg,rgba(225,29,72,0.28),transparent_60%)] before:content-['']"
        aria-label={post.title[language]}
      >
        <img
          src={SUROKKHA_LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="relative block max-h-[112px] w-[44%] object-contain"
        />
      </Link>

      <div className="flex flex-1 flex-col p-[20px]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.06em] text-[#bdb2b5] uppercase">
            {category ? (
              <Link
                href={`/category/${category.slug}`}
                className="font-semibold text-[#fb5072] transition-colors hover:text-[#ffb3c1]"
              >
                {category.label[language]}
              </Link>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{post.eyebrow[language].split("·")[1]?.trim() ?? `${post.readMinutes} min`}</span>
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
                ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                : "border-[#3a2a2e] bg-[#261b1e] text-[#bdb2b5] hover:border-[#fb7185] hover:text-[#ffb3c1]"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <h3 className="mt-[9px] mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
          <Link
            href={`/blog/${post.slug}`}
            className="transition-colors hover:text-[#ffb3c1]"
          >
            {post.title[language]}
          </Link>
        </h3>

        <p className="mb-[14px] text-[14px] leading-[1.65] text-[#d9cfd2]">
          {post.cardSummary[language]}
        </p>

        <div className="mb-[16px] flex flex-wrap gap-1.5">
          {post.tagSlugs.map((tagSlug) => {
            const tag = getTagBySlug(tagSlug);
            if (!tag) return null;
            return (
              <Link
                key={tagSlug}
                href={`/tag/${tagSlug}`}
                className="rounded-full border border-[#3a2a2e] bg-[#261b1e] px-2.5 py-0.5 text-[11px] text-[#bdb2b5] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
              >
                #{tag.label[language]}
              </Link>
            );
          })}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#3a2a2e]/70 pt-3.5">
          <span className="text-[12px] text-[#bdb2b5]">
            {post.author.name[language]}
          </span>
          <Link
            href={`/blog/${post.slug}`}
            className="inline-flex items-center text-[13px] font-semibold text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
          >
            {navCopy.readStory}
          </Link>
        </div>
      </div>
    </article>
  );
}
