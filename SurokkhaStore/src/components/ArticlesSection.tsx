"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type {
  ApiArchiveMonth,
  ApiCategoryItem,
  ApiTagItem,
} from "@/lib/api";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  paginatePosts,
  type ArticlePostData,
  type SortOrder,
  type TopicId,
} from "@/lib/posts";
import { ArticleCard } from "./ArticleCard";
import { BlogSidebar } from "./BlogSidebar";

interface ArticlesSectionProps {
  language: Language;
  activeTopic: TopicId;
  searchQuery: string;
  sortOrder: SortOrder;
  categories: ApiCategoryItem[];
  tags?: ApiTagItem[];
  archives?: ApiArchiveMonth[];
  popularPosts?: ArticlePostData[];
  posts: ArticlePostData[];
  totalCount?: number;
  onTopicChange: (topic: TopicId) => void;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortOrder) => void;
  onResetFilters: () => void;
}

const HOME_PAGE_SIZE = 6;

// Renders a searchable, sortable article grid with dynamic sidebar taxonomy
export const ArticlesSection = ({
  language,
  activeTopic,
  searchQuery,
  sortOrder,
  categories,
  tags,
  archives,
  popularPosts,
  posts,
  totalCount,
  onTopicChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
}: ArticlesSectionProps) => {
  const navCopy = BLOG_NAV_COPY[language];
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [activeTopic, searchQuery, sortOrder]);

  const paginated = useMemo(
    () => paginatePosts(posts, page, HOME_PAGE_SIZE),
    [posts, page]
  );

  const allCount =
    totalCount ?? categories.reduce((sum, item) => sum + item.postCount, 0);

  return (
    <section
      id="topics"
      className="mx-auto w-[min(1180px,calc(100%-32px))] border-t border-border-subtle py-[72px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[54px]"
    >
      <div className="mb-[28px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            {navCopy.latestDeskEyebrow}
          </div>
          <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-ink">
            {navCopy.latestDeskHeading}
          </h2>
          <p className="mt-[10px] max-w-[620px] text-[15px] leading-[1.7] text-ink-secondary">
            {navCopy.latestDeskIntro}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-[13px] text-ink-muted" data-testid="results-count">
            {navCopy.resultsCount(posts.length)}
          </div>
          <Link
            href="/blog"
            className="rounded-full border border-outline-rose bg-[color-mix(in_srgb,var(--outline)_10%,transparent)] px-[14px] py-[8px] text-[12px] font-medium text-outline-text transition-colors hover:bg-[color-mix(in_srgb,var(--outline)_20%,transparent)]"
          >
            {navCopy.viewFullArchive}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_310px] items-start gap-[36px] max-[960px]:grid-cols-1">
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <label className="sr-only" htmlFor="blog-search">
                {navCopy.searchLabel}
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="blog-search"
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder={navCopy.searchPlaceholder}
                className="w-full rounded-full border border-border-subtle bg-surface py-[11px] pr-[40px] pl-[42px] text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label={navCopy.clearSearch}
                  className="absolute top-1/2 right-3 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-error hover:bg-error-bg"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="shrink-0">
              <label className="sr-only" htmlFor="blog-sort">
                {navCopy.sortLabel}
              </label>
              <select
                id="blog-sort"
                aria-label={navCopy.sortLabel}
                value={sortOrder}
                onChange={(event) =>
                  onSortChange(event.target.value as SortOrder)
                }
                className="cursor-pointer rounded-full border border-border-subtle bg-surface px-[16px] py-[11px] text-[13px] text-ink-secondary focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
              >
                <option value="newest">{navCopy.sortNewest}</option>
                <option value="shortest">{navCopy.sortShortest}</option>
                <option value="longest">{navCopy.sortLongest}</option>
              </select>
            </div>
          </div>

          <div
            className="flex gap-[8px] overflow-x-auto pb-[8px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={navCopy.navCategories}
          >
            <button
              type="button"
              aria-pressed={activeTopic === "all"}
              onClick={() => onTopicChange("all")}
              className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-[14px] py-[8px] text-[12px] transition-colors ${
                activeTopic === "all"
                  ? "border-outline-rose bg-rose-tonal text-outline-text"
                  : "border-border-subtle bg-transparent text-ink-secondary hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
              }`}
            >
              <span>{language === "bn" ? "সব লেখা" : "All articles"}</span>
              <span className="text-[11px] opacity-75">{allCount}</span>
            </button>
            {categories.map((category) => {
              const isActive = activeTopic === category.slug;
              return (
                <button
                  key={category.slug}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onTopicChange(category.slug)}
                  className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-[14px] py-[8px] text-[12px] transition-colors ${
                    isActive
                      ? "border-outline-rose bg-rose-tonal text-outline-text"
                      : "border-border-subtle bg-transparent text-ink-secondary hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                  }`}
                >
                  <span>{category.name[language]}</span>
                  <span className="text-[11px] opacity-75">
                    {category.postCount}
                  </span>
                </button>
              );
            })}
          </div>

          {paginated.items.length === 0 ? (
            <div className="mt-[24px] rounded-[14px] border border-border-subtle bg-surface px-[28px] py-[44px] text-center">
              <h3 className="font-display text-[26px] font-normal text-ink">
                {navCopy.emptyHeading}
              </h3>
              <p className="mx-auto mt-2 max-w-[460px] text-[14px] leading-[1.7] text-ink-secondary">
                {navCopy.emptyBody}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="cursor-pointer rounded-full border border-error/50 px-[18px] py-[10px] text-[13px] font-semibold text-error transition-colors hover:bg-error-bg"
                >
                  {navCopy.resetFilters}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                id="guides"
                className="mt-[24px] grid grid-cols-2 gap-[22px] max-[640px]:grid-cols-1"
                data-testid="article-grid"
              >
                {paginated.items.map((post) => (
                  <ArticleCard
                    key={post.slug}
                    post={post}
                    language={language}
                    tagsList={tags}
                  />
                ))}
              </div>

              {paginated.totalPages > 1 ? (
                <nav
                  aria-label="Pagination"
                  className="mt-[32px] flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-[22px]"
                >
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded-full border border-border-subtle bg-surface px-[15px] py-[8px] text-[13px] text-ink-secondary transition-colors hover:border-outline-rose hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {navCopy.paginationPrev}
                  </button>

                  <span className="text-[12px] text-ink-muted">
                    {navCopy.pageIndicator(paginated.page, paginated.totalPages)}
                  </span>

                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(paginated.totalPages, p + 1))
                    }
                    className="cursor-pointer rounded-full border border-border-subtle bg-surface px-[15px] py-[8px] text-[13px] text-ink-secondary transition-colors hover:border-outline-rose hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {navCopy.paginationNext}
                  </button>
                </nav>
              ) : null}
            </>
          )}
        </div>

        <div className="sticky top-[102px] max-[960px]:static">
          <BlogSidebar
            language={language}
            categories={categories}
            tags={tags}
            archives={archives}
            popularPosts={popularPosts}
            activeCategorySlug={activeTopic !== "all" ? activeTopic : undefined}
            showSearch={false}
          />
        </div>
      </div>
    </section>
  );
};
