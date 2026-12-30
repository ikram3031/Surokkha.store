"use client";

import Link from "next/link";
import { BLOG_NAV_COPY, BLOG_POSTS } from "@/lib/posts";
import { useLanguage } from "@/components/LanguageProvider";
import { useBookmarks } from "@/components/BookmarksProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { ArticleCard } from "@/components/ArticleCard";
import { SiteFooter } from "@/components/SiteFooter";

export default function SavedArticlesPage() {
  const { language } = useLanguage();
  const { savedSlugs } = useBookmarks();

  const navCopy = BLOG_NAV_COPY[language];

  const savedPosts = savedSlugs
    .map((slug) => BLOG_POSTS.find((post) => post.slug === slug))
    .filter((post): post is (typeof BLOG_POSTS)[number] => Boolean(post));

  return (
    <>
      <SiteHeader />

      <main
        id="top"
        className="mx-auto min-h-[72vh] w-[min(1180px,calc(100%-32px))] py-[64px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[42px]"
      >
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#3a2a2e] pb-8">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
              {navCopy.savedPageEyebrow}
            </div>
            <h1 className="mt-2 font-display text-[clamp(34px,5vw,52px)] leading-[1.08] font-normal text-[#fbf5ec]">
              {navCopy.savedPageHeading}
            </h1>
            <p className="mt-3 max-w-[600px] text-[15px] leading-[1.7] text-[#d9cfd2]">
              {navCopy.savedPageIntro}
            </p>
          </div>
          <Link
            href="/"
            className="text-[14px] text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
          >
            {navCopy.backToJournal}
          </Link>
        </div>

        {savedPosts.length === 0 ? (
          <div className="rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] px-[32px] py-[48px] text-center">
            <h2 className="font-display text-[28px] font-normal text-[#fbf5ec]">
              {navCopy.savedEmptyHeading}
            </h2>
            <p className="mx-auto mt-3 max-w-[440px] text-[15px] leading-[1.7] text-[#d9cfd2]">
              {navCopy.savedEmptyBody}
            </p>
            <Link
              href="/blog"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-[#e11d48] px-[22px] py-[13px] text-[14px] font-semibold text-white transition-colors hover:bg-[#be123c]"
            >
              {navCopy.browseJournalCta}
            </Link>
          </div>
        ) : (
          <div
            className="grid grid-cols-3 gap-[24px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1"
            data-testid="saved-grid"
          >
            {savedPosts.map((post) => (
              <ArticleCard key={post.slug} post={post} language={language} />
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </>
  );
}
