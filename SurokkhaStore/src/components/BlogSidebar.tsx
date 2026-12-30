"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, FolderOpen, Search, Tag, TrendingUp } from "lucide-react";
import {
  fetchBlogArchives,
  fetchBlogCategories,
  fetchBlogPosts,
  fetchBlogTags,
  type ApiArchiveMonth,
  type ApiCategoryItem,
  type ApiTagItem,
} from "@/lib/api";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  formatMonthKeyLabel,
  type ArticlePostData,
  type CategorySlug,
} from "@/lib/posts";

interface BlogSidebarProps {
  language: Language;
  categories?: ApiCategoryItem[];
  tags?: ApiTagItem[];
  archives?: ApiArchiveMonth[];
  popularPosts?: ArticlePostData[];
  activeCategorySlug?: CategorySlug;
  activeTagSlug?: string;
  activeMonthKey?: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
  showPopular?: boolean;
}

// Renders the live blog sidebar with categories, tags, monthly archives, and most read posts
export const BlogSidebar = ({
  language,
  categories: initialCategories,
  tags: initialTags,
  archives: initialArchives,
  popularPosts: initialPopularPosts,
  activeCategorySlug,
  activeTagSlug,
  activeMonthKey,
  searchQuery,
  onSearchChange,
  showSearch = true,
  showPopular = true,
}: BlogSidebarProps) => {
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState(searchQuery ?? "");
  const [categories, setCategories] = useState<ApiCategoryItem[]>(
    initialCategories ?? []
  );
  const [tags, setTags] = useState<ApiTagItem[]>(initialTags ?? []);
  const [archives, setArchives] = useState<ApiArchiveMonth[]>(
    initialArchives ?? []
  );
  const [popularPosts, setPopularPosts] = useState<ArticlePostData[]>(
    initialPopularPosts ?? []
  );

  useEffect(() => {
    if (initialCategories) {
      setCategories(initialCategories);
      return;
    }
    let cancelled = false;
    void fetchBlogCategories().then((data) => {
      if (!cancelled) setCategories(data);
    });
    return () => {
      cancelled = true;
    };
  }, [initialCategories]);

  useEffect(() => {
    if (initialTags) {
      setTags(initialTags);
      return;
    }
    let cancelled = false;
    void fetchBlogTags().then((data) => {
      if (!cancelled) setTags(data);
    });
    return () => {
      cancelled = true;
    };
  }, [initialTags]);

  useEffect(() => {
    if (initialArchives) {
      setArchives(initialArchives);
      return;
    }
    let cancelled = false;
    void fetchBlogArchives().then((data) => {
      if (!cancelled) setArchives(data);
    });
    return () => {
      cancelled = true;
    };
  }, [initialArchives]);

  useEffect(() => {
    if (!showPopular) return;
    if (initialPopularPosts) {
      setPopularPosts(initialPopularPosts);
      return;
    }
    let cancelled = false;
    void fetchBlogPosts({ limit: 4, sort: "popular" }).then((result) => {
      if (!cancelled) setPopularPosts(result.posts);
    });
    return () => {
      cancelled = true;
    };
  }, [initialPopularPosts, showPopular]);

  const navCopy = BLOG_NAV_COPY[language];
  const isControlledSearch = typeof onSearchChange === "function";
  const effectiveQuery = isControlledSearch ? (searchQuery ?? "") : localQuery;

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isControlledSearch) {
      const trimmed = localQuery.trim();
      router.push(trimmed ? `/blog?q=${encodeURIComponent(trimmed)}` : "/blog");
    }
  };

  return (
    <aside
      aria-label="Blog sidebar"
      data-testid="blog-sidebar"
      className="flex flex-col gap-[22px]"
    >
      {showSearch ? (
        <div className="rounded-[14px] border border-border-subtle bg-surface p-[20px]">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarSearchHeading}</span>
          </h2>
          <form onSubmit={handleSearchSubmit}>
            <label className="sr-only" htmlFor="sidebar-search">
              {navCopy.searchLabel}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id="sidebar-search"
                type="search"
                value={effectiveQuery}
                onChange={(event) => {
                  if (isControlledSearch) {
                    onSearchChange(event.target.value);
                  } else {
                    setLocalQuery(event.target.value);
                  }
                }}
                placeholder={navCopy.searchPlaceholder}
                className="w-full rounded-full border border-border-subtle bg-page py-[10px] pr-[14px] pl-[36px] text-[13px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
              />
            </div>
          </form>
        </div>
      ) : null}

      {categories.length > 0 ? (
        <div
          className="rounded-[14px] border border-border-subtle bg-surface p-[20px]"
          data-testid="sidebar-categories"
        >
          <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarCategoriesHeading}</span>
          </h2>
          <ul className="m-0 list-none space-y-1.5 p-0">
            {categories.map((category) => {
              const isActive = activeCategorySlug === category.slug;
              return (
                <li key={category.slug}>
                  <Link
                    href={`/category/${category.slug}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] transition-colors ${
                      isActive
                        ? "border-outline-rose bg-rose-tonal text-outline-text"
                        : "border-transparent bg-transparent text-ink-secondary hover:border-border-subtle hover:bg-surface-raised hover:text-ink"
                    }`}
                  >
                    <span>{category.name[language]}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        isActive
                          ? "bg-wine text-outline-text"
                          : "bg-surface-raised text-ink-muted"
                      }`}
                    >
                      {category.postCount}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {tags.length > 0 ? (
        <div
          className="rounded-[14px] border border-border-subtle bg-surface p-[20px]"
          data-testid="sidebar-tags"
        >
          <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarTagsHeading}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const isActive = activeTagSlug === tag.slug;
              return (
                <Link
                  key={tag.slug}
                  href={`/tag/${tag.slug}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                    isActive
                      ? "border-outline-rose bg-rose-tonal text-outline-text"
                      : "border-border-subtle bg-surface-raised text-ink-secondary hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                  }`}
                >
                  <span>#{tag.name[language]}</span>
                  <span className="text-[10px] opacity-75">{tag.postCount}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      {archives.length > 0 ? (
        <div
          className="rounded-[14px] border border-border-subtle bg-surface p-[20px]"
          data-testid="sidebar-archives"
        >
          <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarArchivesHeading}</span>
          </h2>
          <ul className="m-0 list-none space-y-1.5 p-0">
            <li>
              <Link
                href="/blog"
                className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] transition-colors ${
                  !activeMonthKey && !activeCategorySlug && !activeTagSlug
                    ? "border-outline-rose bg-rose-tonal text-outline-text"
                    : "border-transparent text-ink-secondary hover:border-border-subtle hover:bg-surface-raised hover:text-ink"
                }`}
              >
                <span>{navCopy.sidebarAllArchives}</span>
                <span className="rounded-full bg-surface-raised px-2 py-0.5 text-[11px] text-ink-muted">
                  {archives.reduce((sum, item) => sum + item.count, 0)}
                </span>
              </Link>
            </li>
            {archives.map((month) => {
              const isActive = activeMonthKey === month.key;
              return (
                <li key={month.key}>
                  <Link
                    href={`/blog?month=${month.key}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] transition-colors ${
                      isActive
                        ? "border-outline-rose bg-rose-tonal text-outline-text"
                        : "border-transparent text-ink-secondary hover:border-border-subtle hover:bg-surface-raised hover:text-ink"
                    }`}
                  >
                    <span>{formatMonthKeyLabel(month.key, language)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        isActive
                          ? "bg-wine text-outline-text"
                          : "bg-surface-raised text-ink-muted"
                      }`}
                    >
                      {month.count}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {showPopular && popularPosts.length > 0 ? (
        <div className="rounded-[14px] border border-border-subtle bg-surface p-[20px]">
          <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarPopularHeading}</span>
          </h2>
          <ol className="m-0 list-none space-y-3 p-0">
            {popularPosts.map((post, index) => (
              <li
                key={post.slug}
                className="border-b border-border-subtle/70 pb-3 last:border-b-0 last:pb-0"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex items-start gap-3"
                >
                  <span className="font-display text-[16px] leading-tight text-gold">
                    0{index + 1}
                  </span>
                  <div>
                    <span className="block font-display text-[15px] leading-[1.35] text-ink transition-colors group-hover:text-outline-text">
                      {post.title[language]}
                    </span>
                    <span className="mt-1 block text-[11px] text-ink-muted">
                      {post.eyebrow[language]}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </aside>
  );
};
