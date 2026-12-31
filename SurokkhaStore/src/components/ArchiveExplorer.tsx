"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  fetchBlogPosts,
  subscribeNewsletter,
  type ApiArchiveMonth,
  type ApiCategoryItem,
  type ApiTagItem,
} from "@/lib/api";
import { validateNewsletterEmail } from "@/lib/journal";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import {
  formatMonthKeyLabel,
  formatPublishedDate,
  formatTagFallbackLabel,
  type ArticlePostData,
  type CategorySlug,
  type SortOrder,
  type TopicId,
} from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

interface ArchiveExplorerProps {
  mode: "archive" | "category" | "tag";
  initialPosts: ArticlePostData[];
  initialTotal: number;
  initialPage: number;
  initialPages: number;
  categories: ApiCategoryItem[];
  tags: ApiTagItem[];
  archives: ApiArchiveMonth[];
  popularPosts: ArticlePostData[];
  initialCategory?: CategorySlug;
  initialTagSlug?: string;
  initialMonthKey?: string;
  initialQuery?: string;
  eyebrow?: Record<"en" | "bn", string>;
  heading: Record<"en" | "bn", string>;
  intro?: Record<"en" | "bn", string>;
  breadcrumbCurrent: Record<"en" | "bn", string>;
}

const PAGE_SIZE = 6;

// Renders the live backend-powered blog archive with category, tag, month, search, and sort filters
export const ArchiveExplorer = ({
  mode,
  initialPosts,
  initialTotal,
  initialPage,
  initialPages,
  categories,
  tags,
  archives,
  popularPosts,
  initialCategory,
  initialTagSlug = "",
  initialMonthKey = "",
  initialQuery = "",
  heading,
  breadcrumbCurrent,
}: ArchiveExplorerProps) => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();

  const [selectedCategory, setSelectedCategory] = useState<TopicId>(
    initialCategory ?? "all"
  );
  const [selectedTag, setSelectedTag] = useState<string>(initialTagSlug);
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonthKey);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState<string>(initialQuery);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [page, setPage] = useState<number>(initialPage);
  const [posts, setPosts] = useState<ArticlePostData[]>(initialPosts);
  const [total, setTotal] = useState<number>(initialTotal);
  const [totalPages, setTotalPages] = useState<number>(Math.max(1, initialPages));
  const [loading, setLoading] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const toolsRef = useRef<HTMLDivElement | null>(null);
  const didMountRef = useRef<boolean>(false);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const seq = ++requestSeqRef.current;
    setLoading(true);
    void fetchBlogPosts({
      page,
      limit: PAGE_SIZE,
      category: selectedCategory !== "all" ? selectedCategory : undefined,
      tag: selectedTag || undefined,
      month: selectedMonth || undefined,
      q: debouncedQuery.trim() || undefined,
      sort: sortOrder,
    }).then((result) => {
      if (seq !== requestSeqRef.current) return;
      setPosts(result.posts);
      setTotal(result.total);
      setPage(result.page);
      setTotalPages(Math.max(1, result.pages));
      setLoading(false);
    });
  }, [selectedCategory, selectedTag, selectedMonth, debouncedQuery, sortOrder, page]);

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

  const pagesCopy = mergeEditorialPagesCopy(language, siteConfig);
  const copy = pagesCopy.archive;

  const startIdx = total > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const endIdx = Math.min(page * PAGE_SIZE, total);
  const totalArchiveCount = archives.reduce((sum, item) => sum + item.count, 0);

  const activeCategoryMeta =
    selectedCategory !== "all"
      ? categories.find((item) => item.slug === selectedCategory)
      : undefined;
  const activeTagMeta = selectedTag
    ? tags.find((item) => item.slug === selectedTag)
    : undefined;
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
    setDebouncedQuery("");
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
          className="pointer-events-none absolute top-[14px] left-[14px] text-ink-muted"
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
          className="h-[46px] w-full rounded-[10px] border border-border-subtle bg-surface py-[10px] pr-[12px] pl-[42px] text-[14px] text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-outline-rose"
        />
      </label>

      <div className="mb-[20px] rounded-[14px] border border-border-subtle bg-surface p-[20px]">
        <section data-testid={`${idPrefix}-categories`}>
          <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-ink">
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
                  ? "border-outline-rose bg-rose-tonal text-outline-text"
                  : "border-transparent text-ink hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
              }`}
            >
              <span>{copy.allStories}</span>
              <span
                className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                  selectedCategory === "all"
                    ? "bg-badge text-on-badge"
                    : "bg-surface-raised text-ink-secondary"
                }`}
              >
                {totalArchiveCount || initialTotal}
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
                      ? "border-outline-rose bg-rose-tonal text-outline-text"
                      : "border-transparent text-ink hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                  }`}
                >
                  <span>{category.name[language]}</span>
                  <span
                    className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                      isPressed
                        ? "bg-badge text-on-badge"
                        : "bg-surface-raised text-ink-secondary"
                    }`}
                  >
                    {category.postCount}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {tags.length > 0 ? (
          <section
            className="mt-[20px] border-t border-border-subtle pt-[20px]"
            data-testid={`${idPrefix}-tags`}
          >
            <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-ink">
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
                        ? "border-outline-rose bg-rose-tonal text-outline-text"
                        : "border-border-subtle bg-transparent text-ink hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                    }`}
                  >
                    {tag.name[language]}
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {archives.length > 0 ? (
          <section
            className="mt-[20px] border-t border-border-subtle pt-[20px]"
            data-testid={`${idPrefix}-months`}
          >
            <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-ink">
              {copy.monthlyArchivesHeading}
            </h2>
            <div className="flex flex-col gap-[2px]">
              {archives.map((month) => {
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
                        ? "border-outline-rose bg-rose-tonal text-outline-text"
                        : "border-transparent text-ink hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                    }`}
                  >
                    <span>{formatMonthKeyLabel(month.key, language)}</span>
                    <span
                      className={`min-w-[25px] rounded-full px-[6px] py-[2px] text-center font-product text-[13px] font-medium ${
                        isPressed
                          ? "bg-badge text-on-badge"
                          : "bg-surface-raised text-ink-secondary"
                      }`}
                    >
                      {month.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}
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
        <div className="border-b border-border-subtle pt-[32px] pb-[28px] max-[660px]:py-[20px]">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center text-[13px] text-ink-muted"
          >
            <Link href="/" className="transition-colors hover:text-outline-text">
              {copy.crumbHome}
            </Link>
            <span className="mx-[10px] text-outline-rose" aria-hidden="true">
              ›
            </span>
            {mode !== "archive" ? (
              <>
                <Link
                  href="/blog"
                  className="transition-colors hover:text-outline-text"
                >
                  {copy.crumbArchive}
                </Link>
                <span className="mx-[10px] text-outline-rose" aria-hidden="true">
                  ›
                </span>
              </>
            ) : null}
            <span aria-current="page">{breadcrumbCurrent[language]}</span>
          </nav>

          <h1 className="mt-[8px] mb-0 font-display text-[clamp(40px,5vw,60px)] leading-[1.15] font-normal text-ink">
            {mode === "archive" ? (
              <>
                {copy.titleBefore}
                <span className="text-accent">{copy.titleAccent}</span>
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
              className="mb-[18px] flex min-h-[44px] flex-wrap items-center justify-between gap-[12px] text-[13px] text-ink-muted outline-none max-[660px]:gap-[6px]"
            >
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setDrawerOpen(true)}
                data-testid="mobile-filters-trigger"
                className="hidden cursor-pointer rounded-full border border-gold px-[12px] py-[6px] text-[13px] text-gold-text transition-colors hover:bg-[color-mix(in_srgb,var(--gold)_14%,transparent)] max-[960px]:block"
              >
                {copy.searchAndFilters}
              </button>

              <div
                role="status"
                data-testid="archive-results-count"
                className="max-[660px]:order-3 max-[660px]:mt-[6px] max-[660px]:w-full"
              >
                {loading
                  ? copy.loadingLabel
                  : total > 0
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
                  className="ml-[6px] cursor-pointer rounded-[6px] border border-border-subtle bg-surface p-[8px] text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-outline-rose max-[660px]:ml-0"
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
                    aria-label={copy.removeFilter(activeCategoryMeta.name[language])}
                    onClick={() => {
                      setSelectedCategory("all");
                      setPage(1);
                    }}
                    className="max-w-full cursor-pointer rounded-full border border-error/45 px-[12px] py-[6px] text-[13px] text-error transition-colors hover:border-error hover:bg-error-bg"
                  >
                    {activeCategoryMeta.name[language]} ×
                  </button>
                ) : null}

                {selectedTag ? (
                  <button
                    type="button"
                    aria-label={copy.removeFilter(
                      activeTagMeta?.name[language] ?? formatTagFallbackLabel(selectedTag)
                    )}
                    onClick={() => {
                      setSelectedTag("");
                      setPage(1);
                    }}
                    className="max-w-full cursor-pointer rounded-full border border-error/45 px-[12px] py-[6px] text-[13px] text-error transition-colors hover:border-error hover:bg-error-bg"
                  >
                    {activeTagMeta?.name[language] ?? formatTagFallbackLabel(selectedTag)} ×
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
                    className="max-w-full cursor-pointer rounded-full border border-error/45 px-[12px] py-[6px] text-[13px] text-error transition-colors hover:border-error hover:bg-error-bg"
                  >
                    {activeMonthLabel} ×
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="cursor-pointer rounded-full border border-error/45 px-[12px] py-[6px] text-[13px] text-error transition-colors hover:border-error hover:bg-error-bg"
                >
                  {copy.clearAll}
                </button>
              </div>
            ) : null}

            {loading ? (
              <div className="grid grid-cols-2 gap-[24px] max-[660px]:grid-cols-1 max-[660px]:gap-[16px]">
                {[0, 1, 2, 3].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-[340px] animate-pulse rounded-[14px] border border-border-subtle bg-surface"
                  />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-[14px] border border-border-subtle bg-surface p-[28px] text-[14px] text-ink-secondary">
                <p className="m-0">{copy.noMatchingHint}</p>
              </div>
            ) : (
              <div
                className="grid grid-cols-2 gap-[24px] max-[660px]:grid-cols-1 max-[660px]:gap-[16px]"
                data-testid="archive-grid"
              >
                {posts.map((post) => {
                  const readLabel =
                    post.eyebrow[language].split("·")[1]?.trim() ??
                    `${post.readMinutes} min read`;
                  const categoryLabel =
                    post.categoryMeta?.[0]?.name[language] ??
                    post.breadcrumbCategory[language];

                  return (
                    <article
                      key={post.slug}
                      className="group flex flex-col overflow-hidden rounded-[14px] border border-border-subtle bg-surface transition-colors hover:border-outline-rose"
                    >
                      <Link
                        href={`/blog/${post.slug}`}
                        className="flex flex-1 flex-col"
                      >
                        <div className="logo-surface relative flex aspect-[2/1] w-full items-center justify-center overflow-hidden bg-surface-raised">
                          {post.coverImageUrl ? (
                            <img
                              src={post.coverImageUrl}
                              alt={post.coverImageAlt || post.title[language]}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <img
                              src={darkLogoUrl}
                              alt={brandName}
                              aria-hidden="true"
                              className="max-h-[60%] w-[42%] object-contain opacity-90"
                            />
                          )}
                        </div>

                        <div className="flex flex-1 flex-col p-[20px] max-[660px]:p-[16px]">
                          <div className="flex items-center justify-between gap-[12px]">
                            <span className="font-product text-[12px] font-medium tracking-[0.12em] text-outline-text uppercase">
                              {categoryLabel}
                            </span>
                            <small className="text-[13px] text-ink-muted">
                              {readLabel}
                            </small>
                          </div>

                          <h2 className="my-[10px] font-display text-[clamp(22px,2vw,26px)] leading-[1.25] font-normal text-ink transition-colors group-hover:text-outline-text">
                            {post.title[language]}
                          </h2>

                          <p className="mb-[20px] text-[14px] leading-[1.6] text-ink-secondary">
                            {post.cardSummary[language]}
                          </p>

                          <div className="mt-auto flex flex-wrap items-center gap-x-[10px] gap-y-[6px] border-t border-border-subtle pt-[14px] text-[12px] text-ink-muted">
                            <b className="font-semibold text-ink-secondary">
                              {post.author.name[language]}
                            </b>
                            <time dateTime={post.publishedAt}>
                              {formatPublishedDate(post.publishedAt, language)}
                            </time>
                            <span
                              aria-hidden="true"
                              className="ml-auto text-[20px] leading-none text-gold-text"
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

            {totalPages > 1 ? (
              <nav
                aria-label={copy.pagesAriaLabel}
                data-testid="archive-pagination"
                className="my-[32px] flex items-center justify-center gap-[12px]"
              >
                <button
                  type="button"
                  aria-label={copy.previousPage}
                  disabled={page <= 1}
                  onClick={() => handlePageSelect(page - 1)}
                  className="inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-border-subtle px-[12px] text-[13px] text-error transition-colors hover:border-error hover:bg-error-bg disabled:cursor-default disabled:opacity-45"
                >
                  ←
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => {
                    const isCurrent = pageNum === page;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => handlePageSelect(pageNum)}
                        className={`inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border px-[12px] text-[13px] transition-colors ${
                          isCurrent
                            ? "border-outline-rose bg-rose-tonal text-outline-text"
                            : "border-border-subtle text-ink hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}

                <button
                  type="button"
                  aria-label={copy.nextPage}
                  disabled={page >= totalPages}
                  onClick={() => handlePageSelect(page + 1)}
                  className="inline-flex h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-border-subtle px-[12px] text-[13px] text-ink transition-colors hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text disabled:cursor-default disabled:opacity-45"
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

            {popularPosts.length > 0 ? (
              <section
                className="mb-[20px] rounded-[14px] border border-border-subtle bg-surface p-[20px] max-[960px]:mb-0"
                data-testid="sidebar-popular"
              >
                <h2 className="mb-[14px] font-display text-[22px] leading-[1.25] font-normal text-ink">
                  {copy.popularPostsHeading}
                </h2>
                <div className="flex flex-col gap-[16px]">
                  {popularPosts.map((post) => (
                    <Link
                      key={post.slug}
                      href={`/blog/${post.slug}`}
                      className="group flex items-center gap-[12px] text-[14px] leading-[1.4] font-semibold text-ink transition-colors hover:text-outline-text"
                    >
                      <div className="logo-surface flex h-[70px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-surface-raised">
                        {post.coverImageUrl ? (
                          <img
                            src={post.coverImageUrl}
                            alt={post.coverImageAlt || post.title[language]}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={darkLogoUrl}
                            alt=""
                            aria-hidden="true"
                            className="max-h-[42px] w-[72%] object-contain"
                          />
                        )}
                      </div>
                      <span>
                        <span className="block">{post.title[language]}</span>
                        <time
                          dateTime={post.publishedAt}
                          className="mt-[5px] block text-[12px] font-normal text-ink-muted"
                        >
                          {formatPublishedDate(post.publishedAt, language)}
                        </time>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            <form
              onSubmit={handleNewsletterSubmit}
              noValidate
              className="mb-[20px] rounded-[14px] border border-border-subtle bg-wine p-[20px] max-[960px]:mb-0"
              data-testid="sidebar-newsletter"
            >
              <h2 className="mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-ink">
                {copy.newsletterHeading}
              </h2>
              <p className="m-0 text-[14px] leading-[1.6] text-ink-secondary">
                {copy.newsletterCopy}
              </p>
              <input
                type="email"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder={copy.newsletterPlaceholder}
                aria-label={copy.newsletterPlaceholder}
                autoComplete="email"
                className="mt-[16px] mb-[10px] w-full rounded-[6px] border border-border-subtle bg-surface-raised px-[12px] py-[10px] text-[14px] text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-outline-rose"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-[6px] bg-primary p-[10px] text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-hover"
              >
                {copy.newsletterSubmit}
              </button>
              {newsletterStatus.message ? (
                <p
                  role="status"
                  className={`mt-[12px] rounded-[6px] p-[10px] text-[13px] ${
                    newsletterStatus.type === "success"
                      ? "bg-success-bg text-success"
                      : "bg-error-bg text-error"
                  }`}
                >
                  {newsletterStatus.message}
                </p>
              ) : null}
            </form>
          </aside>
        </div>
      </main>

      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[color-mix(in_srgb,var(--page)_75%,transparent)]"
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
            className="flex h-full w-[min(380px,94%)] flex-col overflow-y-auto bg-page p-[20px] text-ink"
          >
            <div className="mb-[16px] flex items-center justify-between gap-[12px]">
              <h2 className="m-0 font-display text-[22px] leading-[1.25] font-normal text-ink">
                {copy.drawerTitle}
              </h2>
              <button
                type="button"
                aria-label={copy.closeLabel}
                onClick={() => setDrawerOpen(false)}
                className="cursor-pointer rounded-lg px-2 text-[28px] leading-none text-error hover:bg-error-bg"
              >
                ×
              </button>
            </div>

            <div className="flex-1">{renderFilterControls("mobile")}</div>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="sticky bottom-0 w-full cursor-pointer rounded-[6px] bg-primary p-[10px] text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            >
              {total > 0 ? copy.showCount(total) : copy.viewResults}
            </button>
          </div>
        </div>
      ) : null}

      <SiteFooter variant="archive" />
    </>
  );
};
