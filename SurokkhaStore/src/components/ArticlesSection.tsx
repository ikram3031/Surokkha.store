"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  TOPICS,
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
  topicCounts: Record<TopicId, number>;
  posts: ArticlePostData[];
  onTopicChange: (topic: TopicId) => void;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortOrder) => void;
  onResetFilters: () => void;
}

const HOME_PAGE_SIZE = 6;

export function ArticlesSection({
  language,
  activeTopic,
  searchQuery,
  sortOrder,
  topicCounts,
  posts,
  onTopicChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
}: ArticlesSectionProps) {
  const navCopy = BLOG_NAV_COPY[language];
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [activeTopic, searchQuery, sortOrder]);

  const paginated = useMemo(
    () => paginatePosts(posts, page, HOME_PAGE_SIZE),
    [posts, page]
  );

  return (
    <section
      id="topics"
      className="mx-auto w-[min(1180px,calc(100%-32px))] border-t border-[#3a2a2e] py-[72px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[54px]"
    >
      <div className="mb-[28px] flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            {navCopy.latestDeskEyebrow}
          </div>
          <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-[#fbf5ec]">
            {navCopy.latestDeskHeading}
          </h2>
          <p className="mt-[10px] max-w-[620px] text-[15px] leading-[1.7] text-[#d9cfd2]">
            {navCopy.latestDeskIntro}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div
            className="text-[13px] text-[#bdb2b5]"
            data-testid="results-count"
          >
            {navCopy.resultsCount(posts.length)}
          </div>
          <Link
            href="/blog"
            className="rounded-full border border-[#fb7185] bg-[color-mix(in_srgb,#fb7185_10%,transparent)] px-[14px] py-[8px] text-[12px] font-medium text-[#ffb3c1] transition-colors hover:bg-[color-mix(in_srgb,#fb7185_20%,transparent)]"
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
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#bdb2b5]"
                aria-hidden="true"
              />
              <input
                id="blog-search"
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder={navCopy.searchPlaceholder}
                className="w-full rounded-full border border-[#3a2a2e] bg-[#1c1416] py-[11px] pr-[40px] pl-[42px] text-[14px] text-[#fbf5ec] placeholder:text-[#bdb2b5] focus:border-[#fb7185] focus:outline-2 focus:outline-[rgba(251,113,133,0.3)]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label={navCopy.clearSearch}
                  className="absolute top-1/2 right-3 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#bdb2b5] hover:bg-[#261b1e] hover:text-[#fbf5ec]"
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
                className="cursor-pointer rounded-full border border-[#3a2a2e] bg-[#1c1416] px-[16px] py-[11px] text-[13px] text-[#d9cfd2] focus:border-[#fb7185] focus:outline-2 focus:outline-[rgba(251,113,133,0.3)]"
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
            {TOPICS.map((topic) => {
              const isActive = activeTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onTopicChange(topic.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-[14px] py-[8px] text-[12px] transition-colors ${
                    isActive
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-[#3a2a2e] bg-transparent text-[#d9cfd2] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  }`}
                >
                  <span>{topic.label[language]}</span>
                  <span className="text-[11px] opacity-75">
                    {topicCounts[topic.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {paginated.items.length === 0 ? (
            <div className="mt-[24px] rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] px-[28px] py-[44px] text-center">
              <h3 className="font-display text-[26px] font-normal text-[#fbf5ec]">
                {navCopy.emptyHeading}
              </h3>
              <p className="mx-auto mt-2 max-w-[460px] text-[14px] leading-[1.7] text-[#d9cfd2]">
                {navCopy.emptyBody}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="cursor-pointer rounded-full border border-[#e6c27a] px-[18px] py-[10px] text-[13px] font-semibold text-[#f3d9a4] transition-colors hover:bg-[rgba(230,194,122,0.12)]"
                >
                  {navCopy.resetFilters}
                </button>
                <Link
                  href="/ask"
                  className="rounded-full bg-[#e11d48] px-[18px] py-[10px] text-[13px] font-semibold text-white transition-colors hover:bg-[#be123c]"
                >
                  {navCopy.navAsk}
                </Link>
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
                  />
                ))}
              </div>

              {paginated.totalPages > 1 ? (
                <nav
                  aria-label="Pagination"
                  className="mt-[32px] flex flex-wrap items-center justify-between gap-4 border-t border-[#3a2a2e] pt-[22px]"
                >
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded-full border border-[#3a2a2e] bg-[#1c1416] px-[15px] py-[8px] text-[13px] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:text-[#fbf5ec] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {navCopy.paginationPrev}
                  </button>

                  <span className="text-[12px] text-[#bdb2b5]">
                    {navCopy.pageIndicator(
                      paginated.page,
                      paginated.totalPages
                    )}
                  </span>

                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(paginated.totalPages, p + 1))
                    }
                    className="cursor-pointer rounded-full border border-[#3a2a2e] bg-[#1c1416] px-[15px] py-[8px] text-[13px] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:text-[#fbf5ec] disabled:cursor-not-allowed disabled:opacity-45"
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
            activeCategorySlug={activeTopic !== "all" ? activeTopic : undefined}
            showSearch={false}
          />
        </div>
      </div>
    </section>
  );
}
