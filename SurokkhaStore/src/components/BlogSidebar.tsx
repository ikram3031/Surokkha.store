"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, FolderOpen, Lock, Search, Tag, TrendingUp } from "lucide-react";
import type { Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  getAllCategoriesWithCounts,
  getAllTagsWithCounts,
  getMonthlyArchives,
  getPopularPosts,
  type CategorySlug,
} from "@/lib/posts";

interface BlogSidebarProps {
  language: Language;
  activeCategorySlug?: CategorySlug;
  activeTagSlug?: string;
  activeMonthKey?: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
  showPopular?: boolean;
}

export function BlogSidebar({
  language,
  activeCategorySlug,
  activeTagSlug,
  activeMonthKey,
  searchQuery,
  onSearchChange,
  showSearch = true,
  showPopular = true,
}: BlogSidebarProps) {
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState(searchQuery ?? "");
  const navCopy = BLOG_NAV_COPY[language];
  const categories = getAllCategoriesWithCounts();
  const tags = getAllTagsWithCounts();
  const monthlyArchives = getMonthlyArchives();
  const popularPosts = getPopularPosts(4);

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
        <div className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarSearchHeading}</span>
          </h2>
          <form onSubmit={handleSearchSubmit}>
            <label className="sr-only" htmlFor="sidebar-search">
              {navCopy.searchLabel}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#bdb2b5]"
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
                className="w-full rounded-full border border-[#3a2a2e] bg-[#110d0f] py-[10px] pr-[14px] pl-[36px] text-[13px] text-[#fbf5ec] placeholder:text-[#bdb2b5] focus:border-[#fb7185] focus:outline-2 focus:outline-[rgba(251,113,133,0.3)]"
              />
            </div>
          </form>
        </div>
      ) : null}

      <div
        className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]"
        data-testid="sidebar-categories"
      >
        <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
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
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-transparent bg-transparent text-[#d9cfd2] hover:border-[#3a2a2e] hover:bg-[#261b1e] hover:text-[#fbf5ec]"
                  }`}
                >
                  <span>{category.label[language]}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      isActive
                        ? "bg-[#2a0e16] text-[#ffb3c1]"
                        : "bg-[#261b1e] text-[#bdb2b5]"
                    }`}
                  >
                    {category.count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]"
        data-testid="sidebar-tags"
      >
        <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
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
                    ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                    : "border-[#3a2a2e] bg-[#261b1e] text-[#d9cfd2] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                }`}
              >
                <span>#{tag.label[language]}</span>
                <span className="text-[10px] opacity-75">{tag.count}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div
        className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]"
        data-testid="sidebar-archives"
      >
        <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{navCopy.sidebarArchivesHeading}</span>
        </h2>
        <ul className="m-0 list-none space-y-1.5 p-0">
          <li>
            <Link
              href="/blog"
              className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] transition-colors ${
                !activeMonthKey && !activeCategorySlug && !activeTagSlug
                  ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                  : "border-transparent text-[#d9cfd2] hover:border-[#3a2a2e] hover:bg-[#261b1e] hover:text-[#fbf5ec]"
              }`}
            >
              <span>{navCopy.sidebarAllArchives}</span>
              <span className="rounded-full bg-[#261b1e] px-2 py-0.5 text-[11px] text-[#bdb2b5]">
                {monthlyArchives.reduce((sum, m) => sum + m.count, 0)}
              </span>
            </Link>
          </li>
          {monthlyArchives.map((month) => {
            const isActive = activeMonthKey === month.key;
            return (
              <li key={month.key}>
                <Link
                  href={`/blog?month=${month.key}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-between rounded-[10px] border px-3 py-2 text-[13px] transition-colors ${
                    isActive
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-transparent text-[#d9cfd2] hover:border-[#3a2a2e] hover:bg-[#261b1e] hover:text-[#fbf5ec]"
                  }`}
                >
                  <span>{month.label[language]}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      isActive
                        ? "bg-[#2a0e16] text-[#ffb3c1]"
                        : "bg-[#261b1e] text-[#bdb2b5]"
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

      {showPopular ? (
        <div className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px]">
          <h2 className="mb-3.5 flex items-center gap-2 font-sans text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{navCopy.sidebarPopularHeading}</span>
          </h2>
          <ol className="m-0 list-none space-y-3 p-0">
            {popularPosts.map((post, index) => (
              <li
                key={post.slug}
                className="border-b border-[#3a2a2e]/70 pb-3 last:border-b-0 last:pb-0"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex items-start gap-3"
                >
                  <span className="font-display text-[16px] leading-tight text-[#e6c27a]">
                    0{index + 1}
                  </span>
                  <div>
                    <span className="block font-display text-[15px] leading-[1.35] text-[#fbf5ec] transition-colors group-hover:text-[#ffb3c1]">
                      {post.title[language]}
                    </span>
                    <span className="mt-1 block text-[11px] text-[#bdb2b5]">
                      {post.eyebrow[language]}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div className="rounded-[14px] border border-[#3a2a2e] bg-[#2a0e16] p-[20px]">
        <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#fb5072] uppercase">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{navCopy.navAsk}</span>
        </div>
        <h3 className="m-0 font-display text-[20px] leading-[1.25] font-normal text-[#fbf5ec]">
          {navCopy.sidebarAskHeading}
        </h3>
        <p className="mt-2 mb-4 text-[13px] leading-[1.65] text-[#d9cfd2]">
          {navCopy.sidebarAskCopy}
        </p>
        <Link
          href="/ask"
          className="inline-flex items-center justify-center rounded-full border border-[#e6c27a] px-[15px] py-[9px] text-[12px] font-semibold text-[#f3d9a4] transition-colors hover:bg-[rgba(230,194,122,0.12)]"
        >
          {navCopy.sidebarAskCta}
        </Link>
      </div>
    </aside>
  );
}
