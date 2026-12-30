"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { subscribeNewsletter } from "@/lib/api";
import { validateNewsletterEmail } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import {
  BLOG_POSTS,
  formatMonthKeyLabel,
  formatPublishedDate,
  getAllCategoriesWithCounts,
  getAllTagsWithCounts,
  getCategoryBySlug,
  getMonthlyArchives,
  getPopularPosts,
  getPostArtIndex,
  getTagBySlug,
  paginatePosts,
  queryBlogPosts,
  type CategorySlug,
  type SortOrder,
  type TopicId,
} from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { SiteHeader } from "./SiteHeader";
import { EditorialArt } from "./EditorialArt";
import { SiteFooter } from "./SiteFooter";

interface ArchiveExplorerProps {
  mode: "archive" | "category" | "tag";
  initialCategory?: CategorySlug;
  initialTagSlug?: string;
  initialMonthKey?: string;
  initialQuery?: string;
  eyebrow?: Record<"en" | "bn", string>;
  heading: Record<"en" | "bn", string>;
  intro?: Record<"en" | "bn", string>;
  breadcrumbCurrent: Record<"en" | "bn", string>;
}

const PAGE_SIZE = 4;

export function ArchiveExplorer({
  mode,
  initialCategory,
  initialTagSlug = "",
  initialMonthKey = "",
  initialQuery = "",
  heading,
  breadcrumbCurrent,
}: ArchiveExplorerProps) {
  const { language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<TopicId>(
    initialCategory ?? "all"
  );
  const [selectedTag, setSelectedTag] = useState<string>(initialTagSlug);
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonthKey);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [page, setPage] = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Newsletter form state (matching blog-archive.html wine sidebar card)
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const toolsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory ?? "all");
    setPage(1);
  }, [initialCategory]);

  useEffect(() => {
    setSelectedTag(initialTagSlug);
    setPage(1);
  }, [initialTagSlug]);

  useEffect(() => {
    setSelectedMonth(initialMonthKey);
    setPage(1);
  }, [initialMonthKey]);

  useEffect(() => {
    setSearchQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const pagesCopy = EDITORIAL_PAGES_COPY[language];
  const copy = pagesCopy.archive;

  const categories = useMemo(() => getAllCategoriesWithCounts(BLOG_POSTS), []);
  const tags = useMemo(() => getAllTagsWithCounts(BLOG_POSTS), []);
  const monthlyArchives = useMemo(() => getMonthlyArchives(BLOG_POSTS), []);
  const popularPosts = useMemo(() => getPopularPosts(3), []);

  const filteredPosts = useMemo(
    () =>
      queryBlogPosts(BLOG_POSTS, {
        topic: selectedCategory,
        tagSlug: selectedTag || undefined,
        monthKey: selectedMonth || undefined,
        query: searchQuery,
        sort: sortOrder,
        language,
      }),
    [
      selectedCategory,
      selectedTag,
      selectedMonth,
      searchQuery,
      sortOrder,
      language,
    ]
  );

  const paginated = useMemo(
    () => paginatePosts(filteredPosts, page, PAGE_SIZE),
    [filteredPosts, page]
  );

  const total = filteredPosts.length;
  const startIdx = total > 0 ? (paginated.page - 1) * PAGE_SIZE + 1 : 0;
  const endIdx = Math.min(paginated.page * PAGE_SIZE, total);

  const activeCategoryMeta =
    selectedCategory !== "all" ? getCategoryBySlug(selectedCategory) : undefined;
  const activeTagMeta = selectedTag ? getTagBySlug(selectedTag) : undefined;
  const activeMonthLabel = selectedMonth
    ? formatMonthKeyLabel(selectedMonth, language)
    : "";

  const hasActiveFilters = Boolean(
    selectedCategory !== "all" || selectedTag || selectedMonth || searchQuery.trim()
  );

  const handleClearAll = () => {
    setSelectedCategory("all");
    setSelectedTag("");
    setSelectedMonth("");
    setSearchQuery("");
    setPage(1);
  };

  const handlePageSelect = (nextPage: number) => {
    setPage(nextPage);
    toolsRef.current?.focus();
    toolsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleNewsletterSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateNewsletterEmail(newsletterEmail);
    if (!validation.valid) {
      setNewsletterStatus({
        type: "error",
        message:
          validation.errorKey === "emailErrorEmpty"
            ? copy.newsletterErrorEmpty
            : copy.newsletterErrorInvalid,
      });
      return;
    }
    const result = await subscribeNewsletter(validation.normalizedEmail);
    if (!result.ok) {
      setNewsletterStatus({
        type: "error",
        message: result.message || copy.newsletterErrorInvalid,
      });
      return;
    }
    setNewsletterStatus({
      type: "success",
      message: copy.newsletterSubscribed,
    });
    setNewsletterEmail("");
  };

  const renderFilterControls = (idPrefix: string) => (
    <div data-testid={`${idPrefix}-filters`}>
      <label className="relative mb-[18px] block">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          className="pointer-events-none absolute top-[14px] left-[14px] text-[#bdb2b5]"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        <input
          type="search"
          id={`${idPrefix}-query`}
          aria-label={copy.searchAriaLabel}
          placeholder={copy.searchPlaceholder}
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value);
            setPage(1);
          }}
          className="h-[46px] w-full rounded-[10px] border border-[#3a2a2e] bg-[#1c1416] py-[10px] pr-[12px] pl-[42px] text-[14px] text-[#fbf5ec] placeholder:text-[#bdb2b5] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#fb7185]"
        />
      </label>

      <div className="mb-[20px] rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]">
        <section data-testid={`${idPrefix}-categories`}>
          <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
            {copy.categoriesHeading}
          </h2>
          <div className="flex flex-col gap-[2px]">
            <button
              type="button"
              aria-pressed={selectedCategory === "all"}
              onClick={() => {
                setSelectedCategory("all");
                setPage(1);
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-[12px] rounded-[6px] border px-[10px] py-[9px] text-[14px] transition-colors ${
                selectedCategory === "all"
                  ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                  : "border-transparent text-[#fbf5ec] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
              }`}
            >
              <span>{copy.allStories}</span>
              <span
                className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                  selectedCategory === "all"
                    ? "bg-[#9f1239] text-[#ffe4e9]"
                    : "bg-[#261b1e] text-[#d9cfd2]"
                }`}
              >
                {BLOG_POSTS.length}
              </span>
            </button>

            {categories.map((category) => {
              const isPressed = selectedCategory === category.slug;
              return (
                <button
                  key={category.slug}
                  type="button"
                  aria-pressed={isPressed}
                  onClick={() => {
                    setSelectedCategory(isPressed ? "all" : category.slug);
                    setPage(1);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-[12px] rounded-[6px] border px-[10px] py-[9px] text-[14px] transition-colors ${
                    isPressed
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-transparent text-[#fbf5ec] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  }`}
                >
                  <span>{category.label[language]}</span>
                  <span
                    className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                      isPressed
                        ? "bg-[#9f1239] text-[#ffe4e9]"
                        : "bg-[#261b1e] text-[#d9cfd2]"
                    }`}
                  >
                    {category.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="mt-[20px] border-t border-[#3a2a2e] pt-[20px]"
          data-testid={`${idPrefix}-tags`}
        >
          <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
            {copy.tagsHeading}
          </h2>
          <div className="flex flex-wrap gap-[8px]">
            {tags.map((tag) => {
              const isPressed = selectedTag === tag.slug;
              return (
                <button
                  key={tag.slug}
                  type="button"
                  aria-pressed={isPressed}
                  onClick={() => {
                    setSelectedTag(isPressed ? "" : tag.slug);
                    setPage(1);
                  }}
                  className={`cursor-pointer rounded-full border px-[12px] py-[6px] text-[13px] transition-colors ${
                    isPressed
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-[#3a2a2e] bg-transparent text-[#fbf5ec] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  }`}
                >
                  {tag.label[language]}
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="mt-[20px] border-t border-[#3a2a2e] pt-[20px]"
          data-testid={`${idPrefix}-months`}
        >
          <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
            {copy.monthlyArchivesHeading}
          </h2>
          <div className="flex flex-col gap-[2px]">
            {monthlyArchives.map((month) => {
              const isPressed = selectedMonth === month.key;
              return (
                <button
                  key={month.key}
                  type="button"
                  aria-pressed={isPressed}
                  onClick={() => {
                    setSelectedMonth(isPressed ? "" : month.key);
                    setPage(1);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-[12px] rounded-[6px] border px-[10px] py-[9px] text-[14px] transition-colors ${
                    isPressed
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-transparent text-[#fbf5ec] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  }`}
                >
                  <span>{month.label[language]}</span>
                  <span
                    className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                      isPressed
                        ? "bg-[#9f1239] text-[#ffe4e9]"
                        : "bg-[#261b1e] text-[#d9cfd2]"
                    }`}
                  >
                    {month.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <>
      <SiteHeader variant="archive" />

      <main
        id="top"
        className="mx-auto w-[min(1180px,calc(100%-64px))] max-[660px]:w-[calc(100%-32px)]"
      >
        <div className="border-b border-[#3a2a2e] pt-[32px] pb-[28px] max-[660px]:py-[20px]">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center text-[13px] text-[#bdb2b5]"
          >
            <Link href="/" className="transition-colors hover:text-[#ffb3c1]">
              {copy.crumbHome}
            </Link>
            <span className="mx-[10px] text-[#fb7185]" aria-hidden="true">
              ›
            </span>
            {mode !== "archive" ? (
              <>
                <Link
                  href="/blog"
                  className="transition-colors hover:text-[#ffb3c1]"
                >
                  {copy.crumbArchive}
                </Link>
                <span className="mx-[10px] text-[#fb7185]" aria-hidden="true">
                  ›
                </span>
              </>
            ) : null}
            <span aria-current="page">{breadcrumbCurrent[language]}</span>
          </nav>

          <h1 className="mt-[8px] mb-0 font-display text-[clamp(40px,5vw,60px)] leading-[1.15] font-normal text-[#fbf5ec]">
            {mode === "archive" ? (
              <>
                {copy.titleBefore}
                <span className="text-[#fb5072]">{copy.titleAccent}</span>
              </>
            ) : (
              heading[language]
            )}
          </h1>
        </div>

        <div className="mt-[28px] mb-[70px] grid grid-cols-[minmax(0,7fr)_minmax(285px,2.8fr)] items-start gap-[36px] max-[960px]:grid-cols-1 max-[960px]:gap-[16px] max-[660px]:mt-[18px]">
          <section aria-label={copy.articlesAriaLabel} className="min-w-0">
            <div
              ref={toolsRef}
              tabIndex={-1}
              className="mb-[18px] flex min-h-[44px] flex-wrap items-center justify-between gap-[12px] text-[13px] text-[#bdb2b5] outline-none max-[660px]:gap-[6px]"
            >
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setDrawerOpen(true)}
                data-testid="mobile-filters-trigger"
                className="hidden cursor-pointer rounded-full border border-[#e6c27a] px-[12px] py-[6px] text-[13px] text-[#f3d9a4] transition-colors hover:bg-[rgba(230,194,122,0.12)] max-[960px]:block"
              >
                {copy.searchAndFilters}
              </button>

              <div
                role="status"
                data-testid="archive-results-count"
                className="max-[660px]:order-3 max-[660px]:mt-[6px] max-[660px]:w-full"
              >
                {total > 0
                  ? copy.showingRange(startIdx, endIdx, total)
                  : copy.noMatching}
              </div>

              <label className="inline-flex items-center">
                <span className="max-[660px]:hidden">{copy.sortBy}</span>
                <select
                  id="archive-sort"
                  aria-label={copy.sortBy}
                  value={sortOrder}
                  onChange={(event) => {
                    setSortOrder(event.target.value as SortOrder);
                    setPage(1);
                  }}
                  className="ml-[6px] cursor-pointer rounded-[6px] border border-[#3a2a2e] bg-[#1c1416] p-[8px] text-[13px] text-[#fbf5ec] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#fb7185] max-[660px]:ml-0"
                >
                  <option value="newest">{copy.sortLatest}</option>
                  <option value="popular">{copy.sortPopular}</option>
                </select>
              </label>
            </div>

            {hasActiveFilters ? (
              <div
                className="mb-[18px] flex flex-wrap gap-[8px]"
                data-testid="active-filters"
              >
                {activeCategoryMeta ? (
                  <button
                    type="button"
                    aria-label={copy.removeFilter(
                      activeCategoryMeta.label[language]
                    )}
                    onClick={() => {
                      setSelectedCategory("all");
                      setPage(1);
                    }}
                    className="max-w-full cursor-pointer rounded-full border border-[#3a2a2e] px-[12px] py-[6px] text-[13px] text-[#fb7185] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  >
                    {activeCategoryMeta.label[language]} ×
                  </button>
                ) : null}

                {activeTagMeta ? (
                  <button
                    type="button"
                    aria-label={copy.removeFilter(activeTagMeta.label[language])}
                    onClick={() => {
                      setSelectedTag("");
                      setPage(1);
                    }}
                    className="max-w-full cursor-pointer rounded-full border border-[#3a2a2e] px-[12px] py-[6px] text-[13px] text-[#fb7185] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  >
                    {activeTagMeta.label[language]} ×
                  </button>
                ) : null}

                {activeMonthLabel ? (
                  <button
                    type="button"
                    aria-label={copy.removeFilter(activeMonthLabel)}
                    onClick={() => {
                      setSelectedMonth("");
                      setPage(1);
                    }}
                    className="max-w-full cursor-pointer rounded-full border border-[#3a2a2e] px-[12px] py-[6px] text-[13px] text-[#fb7185] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  >
                    {activeMonthLabel} ×
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="cursor-pointer rounded-full border border-[#3a2a2e] px-[12px] py-[6px] text-[13px] text-[#fb7185] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                >
                  {copy.clearAll}
                </button>
              </div>
            ) : null}

            {paginated.items.length === 0 ? (
              <div className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[28px] text-[14px] text-[#d9cfd2]">
                <p className="m-0">{copy.noMatchingHint}</p>
              </div>
            ) : (
              <div
                className="grid grid-cols-2 gap-[24px] max-[660px]:grid-cols-1 max-[660px]:gap-[16px]"
                data-testid="archive-grid"
              >
                {paginated.items.map((post) => {
                  const categoryMeta = getCategoryBySlug(post.primaryCategory);
                  const readLabel =
                    post.eyebrow[language].split("·")[1]?.trim() ??
                    `${post.readMinutes} min read`;

                  return (
                    <article
                      key={post.slug}
                      className="group flex flex-col overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] transition-colors hover:border-[#fb7185]"
                    >
                      <Link
                        href={`/blog/${post.slug}`}
                        className="flex flex-1 flex-col"
                      >
                        <EditorialArt
                          index={getPostArtIndex(post.slug)}
                          className="block aspect-[2/1] w-full"
                        />

                        <div className="flex flex-1 flex-col p-[20px] max-[660px]:p-[16px]">
                          <div className="flex items-center justify-between gap-[12px]">
                            <span className="font-product text-[12px] font-medium tracking-[0.12em] text-[#ffb3c1] uppercase">
                              {categoryMeta?.label[language] ??
                                post.breadcrumbCategory[language]}
                            </span>
                            <small className="text-[13px] text-[#bdb2b5]">
                              {readLabel}
                            </small>
                          </div>

                          <h2 className="my-[10px] font-display text-[clamp(22px,2vw,26px)] leading-[1.25] font-normal text-[#fbf5ec] transition-colors group-hover:text-[#ffb3c1]">
                            {post.title[language]}
                          </h2>

                          <p className="mb-[20px] text-[14px] leading-[1.6] text-[#d9cfd2]">
                            {post.cardSummary[language]}
                          </p>

                          <div className="mt-auto flex flex-wrap items-center gap-x-[10px] gap-y-[6px] border-t border-[#3a2a2e] pt-[14px] text-[12px] text-[#bdb2b5]">
                            <b className="font-semibold text-[#d9cfd2]">
                              {post.author.name[language]}
                            </b>
                            <time dateTime={post.publishedAt}>
                              {formatPublishedDate(post.publishedAt, language)}
                            </time>
                            <span
                              aria-hidden="true"
                              className="ml-auto text-[20px] leading-none text-[#f3d9a4]"
                            >
                              →
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}

            {paginated.totalPages > 1 ? (
              <nav
                aria-label={copy.pagesAriaLabel}
                data-testid="archive-pagination"
                className="my-[32px] flex items-center justify-center gap-[12px]"
              >
                <button
                  type="button"
                  aria-label={copy.previousPage}
                  disabled={paginated.page <= 1}
                  onClick={() => handlePageSelect(paginated.page - 1)}
                  className="inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-[#3a2a2e] px-[12px] text-[13px] text-[#fb7185] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1] disabled:cursor-default disabled:opacity-45"
                >
                  ←
                </button>

                {Array.from(
                  { length: paginated.totalPages },
                  (_, idx) => idx + 1
                ).map((pageNum) => {
                  const isCurrent = pageNum === paginated.page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => handlePageSelect(pageNum)}
                      className={`inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border px-[12px] text-[13px] transition-colors ${
                        isCurrent
                          ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                          : "border-[#3a2a2e] text-[#fbf5ec] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  aria-label={copy.nextPage}
                  disabled={paginated.page >= paginated.totalPages}
                  onClick={() => handlePageSelect(paginated.page + 1)}
                  className="inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-[#3a2a2e] px-[12px] text-[13px] text-[#fbf5ec] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1] disabled:cursor-default disabled:opacity-45"
                >
                  →
                </button>
              </nav>
            ) : null}
          </section>

          <aside
            data-testid="blog-sidebar"
            className="max-[960px]:grid max-[960px]:grid-cols-2 max-[960px]:gap-[18px] max-[660px]:grid-cols-1"
          >
            <div className="max-[960px]:hidden">
              {renderFilterControls("sidebar")}
            </div>

            <section
              className="mb-[20px] rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px] max-[960px]:mb-0"
              data-testid="sidebar-popular"
            >
              <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                {copy.popularPostsHeading}
              </h2>
              <div className="flex flex-col gap-[16px]">
                {popularPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="group flex items-center gap-[12px] text-[14px] leading-[1.4] font-semibold text-[#fbf5ec] transition-colors hover:text-[#ffb3c1]"
                  >
                    <EditorialArt
                      index={getPostArtIndex(post.slug)}
                      className="block h-[70px] w-[76px] shrink-0 rounded-[6px]"
                    />
                    <span>
                      <span className="block">{post.title[language]}</span>
                      <time
                        dateTime={post.publishedAt}
                        className="mt-[5px] block text-[12px] font-normal text-[#bdb2b5]"
                      >
                        {formatPublishedDate(post.publishedAt, language)}
                      </time>
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            <form
              onSubmit={handleNewsletterSubmit}
              noValidate
              className="mb-[20px] rounded-[14px] border border-[#3a2a2e] bg-[#2a0e16] p-[20px] max-[960px]:mb-0"
              data-testid="sidebar-newsletter"
            >
              <h2 className="mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                {copy.newsletterHeading}
              </h2>
              <p className="m-0 text-[14px] leading-[1.6] text-[#d9cfd2]">
                {copy.newsletterCopy}
              </p>
              <input
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder={copy.newsletterPlaceholder}
                aria-label={copy.newsletterPlaceholder}
                autoComplete="email"
                className="mt-[16px] mb-[10px] w-full rounded-[6px] border border-[#3a2a2e] bg-[#261b1e] px-[12px] py-[10px] text-[14px] text-[#fbf5ec] placeholder:text-[#bdb2b5] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#fb7185]"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-[6px] bg-[#e11d48] p-[10px] text-[14px] font-semibold text-white transition-colors hover:bg-[#be123c]"
              >
                {copy.newsletterSubmit}
              </button>
              {newsletterStatus.message ? (
                <p
                  role="status"
                  className={`mt-[12px] rounded-[6px] p-[10px] text-[13px] ${
                    newsletterStatus.type === "success"
                      ? "bg-[#0e2418] text-[#4ade80]"
                      : "bg-[#2e140c] text-[#ff8a5c]"
                  }`}
                >
                  {newsletterStatus.message}
                </p>
              ) : null}
            </form>

            <div className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px] max-[960px]:col-span-2 max-[660px]:col-span-1">
              <h2 className="mb-[8px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                {copy.askCardHeading}
              </h2>
              <p className="mb-[14px] text-[13px] leading-[1.6] text-[#d9cfd2]">
                {copy.askCardCopy}
              </p>
              <Link
                href="/ask"
                className="inline-flex items-center rounded-full border border-[#e6c27a] px-[14px] py-[8px] text-[13px] font-medium text-[#f3d9a4] transition-colors hover:bg-[rgba(230,194,122,0.12)]"
              >
                {copy.askCardCta}
              </Link>
            </div>
          </aside>
        </div>
      </main>

      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[color-mix(in_srgb,#110d0f_75%,transparent)]"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDrawerOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.drawerTitle}
            data-testid="mobile-filters-drawer"
            className="flex h-full w-[min(380px,94%)] flex-col overflow-y-auto bg-[#110d0f] p-[20px] text-[#fbf5ec]"
          >
            <div className="mb-[16px] flex items-center justify-between gap-[12px]">
              <h2 className="m-0 font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                {copy.drawerTitle}
              </h2>
              <button
                type="button"
                aria-label={copy.closeLabel}
                onClick={() => setDrawerOpen(false)}
                className="cursor-pointer text-[28px] leading-none text-[#fb7185] hover:text-[#ffb3c1]"
              >
                ×
              </button>
            </div>

            <div className="flex-1">{renderFilterControls("mobile")}</div>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="sticky bottom-0 w-full cursor-pointer rounded-[6px] bg-[#e11d48] p-[10px] text-[14px] font-semibold text-white transition-colors hover:bg-[#be123c]"
            >
              {total > 0 ? copy.showCount(total) : copy.viewResults}
            </button>
          </div>
        </div>
      ) : null}

      <SiteFooter variant="archive" />
    </>
  );
}
