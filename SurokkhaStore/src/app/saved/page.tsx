"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchBlogPostBySlug } from "@/lib/api";
import { BLOG_NAV_COPY, type ArticlePostData } from "@/lib/posts";
import { useLanguage } from "@/components/LanguageProvider";
import { useBookmarks } from "@/components/BookmarksProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { ArticleCard } from "@/components/ArticleCard";
import { SiteFooter } from "@/components/SiteFooter";

// Renders the locally bookmarked reading list hydrated with live backend articles
const SavedArticlesPage = () => {
  const { language } = useLanguage();
  const { savedSlugs } = useBookmarks();
  const [savedPosts, setSavedPosts] = useState<ArticlePostData[]>([]);
  const [loading, setLoading] = useState(false);

  const navCopy = BLOG_NAV_COPY[language];

  useEffect(() => {
    if (savedSlugs.length === 0) {
      setSavedPosts([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void Promise.all(
      savedSlugs.map((slug) => fetchBlogPostBySlug(slug))
    ).then((results) => {
      if (cancelled) return;
      setSavedPosts(
        results
          .map((item) => item?.post)
          .filter((post): post is ArticlePostData => Boolean(post))
      );
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [savedSlugs]);

  return (
    <>
      <SiteHeader />

      <main
        id="top"
        className="mx-auto min-h-[72vh] w-[min(1180px,calc(100%-32px))] py-[64px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[42px]"
      >
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-8">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
              {navCopy.savedPageEyebrow}
            </div>
            <h1 className="mt-2 font-display text-[clamp(34px,5vw,52px)] leading-[1.08] font-normal text-ink">
              {navCopy.savedPageHeading}
            </h1>
            <p className="mt-3 max-w-[600px] text-[15px] leading-[1.7] text-ink-secondary">
              {navCopy.savedPageIntro}
            </p>
          </div>
          <Link
            href="/"
            className="text-[14px] text-error transition-opacity hover:opacity-80"
          >
            {navCopy.backToJournal}
          </Link>
        </div>

        {loading ? (
          <div className="rounded-[14px] border border-border-subtle bg-surface px-[32px] py-[48px] text-center text-[15px] text-ink-muted">
            {navCopy.savedLoading}
          </div>
        ) : savedPosts.length === 0 ? (
          <div className="rounded-[14px] border border-border-subtle bg-surface px-[32px] py-[48px] text-center">
            <h2 className="font-display text-[28px] font-normal text-ink">
              {navCopy.savedEmptyHeading}
            </h2>
            <p className="mx-auto mt-3 max-w-[440px] text-[15px] leading-[1.7] text-ink-secondary">
              {navCopy.savedEmptyBody}
            </p>
            <Link
              href="/blog"
              className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-[22px] py-[13px] text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-hover"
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
};

export default SavedArticlesPage;
