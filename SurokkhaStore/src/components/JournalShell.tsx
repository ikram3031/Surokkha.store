"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  fetchBlogPosts,
  type ApiCategoryItem,
} from "@/lib/api";
import { getTrustItemsFromConfig, mergeJournalCopy } from "@/lib/journal";
import type { ArticlePostData } from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";
import { SiteHeader } from "./SiteHeader";
import { NewsletterSection } from "./NewsletterSection";
import { SiteFooter } from "./SiteFooter";

interface JournalShellProps {
  featuredPost: ArticlePostData | null;
  initialPosts: ArticlePostData[];
  categories: ApiCategoryItem[];
}

// Renders the live CMS-driven journal landing page with dynamic category filtering
export const JournalShell = ({
  featuredPost,
  initialPosts,
  categories,
}: JournalShellProps) => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [visibleArticles, setVisibleArticles] = useState<ArticlePostData[]>(
    initialPosts
  );
  const [loadingCategory, setLoadingCategory] = useState(false);

  const copy = mergeJournalCopy(language, siteConfig);
  const trustItems = getTrustItemsFromConfig(siteConfig);

  useEffect(() => {
    if (activeCategory === "all") {
      const filtered = featuredPost
        ? initialPosts.filter((post) => post.slug !== featuredPost.slug)
        : initialPosts;
      setVisibleArticles((filtered.length > 0 ? filtered : initialPosts).slice(0, 6));
      setLoadingCategory(false);
      return;
    }

    let cancelled = false;
    setLoadingCategory(true);
    void fetchBlogPosts({
      category: activeCategory,
      limit: 6,
      sort: "newest",
    }).then((result) => {
      if (cancelled) return;
      setVisibleArticles(result.posts);
      setLoadingCategory(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, featuredPost, initialPosts]);

  return (
    <>
      <SiteHeader variant="default" />

      <main id="top">
        <section className="mx-auto grid min-h-[610px] w-[min(1180px,calc(100%-32px))] grid-cols-[1.05fr_0.95fr] items-center gap-[56px] pt-[92px] pb-[76px] max-[820px]:grid-cols-1 max-[820px]:gap-[35px] max-[820px]:py-[66px] max-[560px]:w-[min(100%-24px,1180px)]">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
              {copy.heroEyebrow}
            </div>
            <h1 className="mt-2 max-w-[650px] font-display text-[clamp(42px,6vw,72px)] leading-[1.03] font-normal text-ink">
              {copy.heroTitleBefore}
              <span className="text-accent">{copy.heroTitleAccent}</span>
              {copy.heroTitleAfter}
            </h1>
            <p className="mt-[25px] mb-[30px] max-w-[555px] text-[17px] leading-[1.8] text-ink-secondary">
              {copy.heroCopy}
            </p>
            <div className="flex flex-wrap items-center gap-[12px]">
              <a
                href="#latest"
                className="inline-flex rounded-full border border-primary bg-[color-mix(in_srgb,var(--primary)_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-outline-text transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--primary)_32%,transparent)] hover:text-ink"
              >
                {copy.heroPrimaryCta}
              </a>
              <Link
                href="/blog"
                className="inline-flex rounded-full border border-gold bg-[color-mix(in_srgb,var(--gold)_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-gold-text transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--gold)_32%,transparent)]"
              >
                {copy.heroSecondaryCta}
              </Link>
            </div>
            <p className="mt-[26px] text-[13px] text-ink-muted">
              <strong className="font-medium text-outline-text">
                {copy.heroNoteLead}
              </strong>
              {copy.heroNoteTail}
            </p>
          </div>

          <div
            className="logo-surface relative min-h-[450px] overflow-hidden rounded-[14px] border border-border-subtle bg-surface-raised before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_70%_25%,color-mix(in_srgb,var(--accent)_24%,transparent),transparent_33%),linear-gradient(145deg,color-mix(in_srgb,var(--primary)_24%,transparent),transparent_55%)] before:content-[''] max-[820px]:min-h-[350px]"
            aria-label={copy.heroArtworkAriaLabel}
          >
            {featuredPost?.coverImageUrl ? (
              <img
                src={featuredPost.coverImageUrl}
                alt={featuredPost.coverImageAlt || featuredPost.title[language]}
                className="absolute inset-0 h-full w-full object-cover opacity-90"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center px-[35px] pt-[35px] pb-[118px]">
                <img
                  src={darkLogoUrl}
                  alt={brandName}
                  className="block max-h-[75%] w-[68%] object-contain opacity-95 drop-shadow-[0_18px_40px_color-mix(in_srgb,var(--page)_75%,transparent)]"
                />
              </div>
            )}
            <div className="absolute right-[22px] bottom-[22px] left-[22px] rounded-[10px] border border-border-subtle bg-[color-mix(in_srgb,var(--page)_82%,transparent)] px-[16px] py-[14px] backdrop-blur-sm">
              <span className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
                {copy.heroLabelEyebrow}
              </span>
              <b className="mt-[4px] block font-display text-[20px] font-normal text-ink">
                {featuredPost ? featuredPost.title[language] : copy.heroLabelTitle}
              </b>
            </div>
          </div>
        </section>

        <section
          className="mx-auto grid w-[min(1180px,calc(100%-32px))] grid-cols-3 border-y border-border-subtle max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:grid-cols-1"
          aria-label={copy.trustAriaLabel}
        >
          {trustItems.map((item, idx) => (
            <div
              key={item.id}
              className={`px-[18px] py-[20px] text-center text-[13px] text-ink-secondary max-[560px]:text-left ${
                idx > 0
                  ? "border-l border-border-subtle max-[560px]:border-t max-[560px]:border-l-0"
                  : ""
              }`}
            >
              <strong className="mb-[4px] block font-display text-[18px] font-normal text-ink">
                {item.title[language]}
              </strong>
              {item.description[language]}
            </div>
          ))}
        </section>

        <section
          id="latest"
          className="mx-auto w-[min(1180px,calc(100%-32px))] py-[96px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[68px]"
        >
          <div className="mb-[32px] flex items-end justify-between max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[14px]">
            <div>
              <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
                {copy.featuredEyebrow}
              </div>
              <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-ink">
                {copy.featuredHeading}
              </h2>
              <p className="mt-[12px] max-w-[560px] leading-[1.7] text-ink-secondary">
                {copy.featuredIntro}
              </p>
            </div>
            <Link
              href="/blog"
              className="whitespace-nowrap text-[14px] text-gold-text transition-colors hover:text-ink"
            >
              {copy.viewAllLink}
            </Link>
          </div>

          {featuredPost ? (
            <article className="grid grid-cols-[0.9fr_1.1fr] overflow-hidden rounded-[14px] border border-border-subtle bg-surface max-[820px]:grid-cols-1">
              <div className="logo-surface relative flex min-h-[370px] items-center justify-center overflow-hidden bg-[linear-gradient(145deg,var(--wine),var(--surface-raised))] max-[820px]:min-h-[280px]">
                {featuredPost.coverImageUrl ? (
                  <img
                    src={featuredPost.coverImageUrl}
                    alt={featuredPost.coverImageAlt || featuredPost.title[language]}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center p-[30px] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:h-[260px] after:w-[260px] after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:border after:border-outline-rose/35 after:content-['']">
                    <img
                      src={darkLogoUrl}
                      alt={brandName}
                      className="relative z-[1] w-[min(230px,70%)] object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="p-[46px] max-[820px]:p-[30px]">
                <div className="text-[12px] tracking-[0.03em] text-ink-muted">
                  {featuredPost.cardMeta[language]}
                </div>
                <h3 className="mt-[13px] mb-[15px] font-display text-[clamp(26px,4vw,38px)] leading-[1.15] font-normal text-ink">
                  {featuredPost.title[language]}
                </h3>
                <p className="mb-[24px] max-w-[530px] leading-[1.8] text-ink-secondary">
                  {featuredPost.dek[language]}
                </p>
                <Link
                  href={`/blog/${featuredPost.slug}`}
                  className="inline-flex rounded-full border border-gold bg-[color-mix(in_srgb,var(--gold)_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-gold-text transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--gold)_32%,transparent)]"
                >
                  {language === "bn" ? "লেখাটি পড়ুন" : "Read the article"}
                </Link>
              </div>
            </article>
          ) : (
            <div className="rounded-[14px] border border-border-subtle bg-surface p-[36px] text-center">
              <h3 className="font-display text-[26px] font-normal text-ink">
                {copy.emptyPostsHeading}
              </h3>
              <p className="mx-auto mt-3 max-w-[460px] text-[15px] leading-[1.7] text-ink-secondary">
                {copy.emptyPostsBody}
              </p>
            </div>
          )}
        </section>

        <section
          id="guides"
          className="mx-auto w-[min(1180px,calc(100%-32px))] pb-[96px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:pb-[68px]"
        >
          <div className="mb-[32px] flex items-end justify-between max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[14px]">
            <div>
              <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
                {copy.browseEyebrow}
              </div>
              <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-ink">
                {copy.browseHeading}
              </h2>
            </div>
            <Link
              href="/blog"
              className="whitespace-nowrap text-[14px] text-gold-text transition-colors hover:text-ink"
            >
              {copy.viewAllLink}
            </Link>
          </div>

          <div
            className="flex gap-[10px] overflow-x-auto pb-[8px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={copy.categoriesAriaLabel}
          >
            <button
              type="button"
              aria-pressed={activeCategory === "all"}
              onClick={() => setActiveCategory("all")}
              className={`cursor-pointer whitespace-nowrap rounded-full border px-[16px] py-[10px] text-[13px] transition-colors ${
                activeCategory === "all"
                  ? "border-outline-rose bg-rose-tonal text-outline-text"
                  : "border-border-subtle bg-transparent text-ink-secondary hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
              }`}
            >
              {copy.allCategoriesLabel}
            </button>
            {categories.map((category) => {
              const isActive = activeCategory === category.slug;
              return (
                <button
                  key={category.slug}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(category.slug)}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-[16px] py-[10px] text-[13px] transition-colors ${
                    isActive
                      ? "border-outline-rose bg-rose-tonal text-outline-text"
                      : "border-border-subtle bg-transparent text-ink-secondary hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                  }`}
                >
                  {category.name[language]}
                </button>
              );
            })}
          </div>

          {loadingCategory ? (
            <div className="mt-[28px] grid grid-cols-3 gap-[24px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1">
              {[0, 1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-[340px] animate-pulse rounded-[14px] border border-border-subtle bg-surface"
                />
              ))}
            </div>
          ) : visibleArticles.length === 0 ? (
            <div className="mt-[28px] rounded-[14px] border border-border-subtle bg-surface p-[36px] text-center">
              <h3 className="font-display text-[24px] font-normal text-ink">
                {copy.emptyPostsHeading}
              </h3>
              <p className="mx-auto mt-2 max-w-[440px] text-[14px] leading-[1.7] text-ink-secondary">
                {copy.emptyPostsBody}
              </p>
            </div>
          ) : (
            <div
              className="mt-[28px] grid grid-cols-3 gap-[24px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1"
              data-testid="article-grid"
            >
              {visibleArticles.map((post) => (
                <article
                  key={post.slug}
                  className="flex flex-col overflow-hidden rounded-[14px] border border-border-subtle bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-outline-rose"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="logo-surface relative flex h-[190px] items-center justify-center overflow-hidden bg-surface-raised before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(135deg,color-mix(in_srgb,var(--primary)_22%,transparent),transparent_60%)] before:content-['']"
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
                        alt=""
                        aria-hidden="true"
                        className="relative block max-h-[125px] w-[44%] object-contain"
                      />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-[20px]">
                    <div className="text-[12px] tracking-[0.03em] text-ink-muted">
                      {post.cardMeta[language]}
                    </div>
                    <h3 className="mt-[9px] mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-ink">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="transition-colors hover:text-outline-text"
                      >
                        {post.title[language]}
                      </Link>
                    </h3>
                    <p className="mb-[18px] text-[14px] leading-[1.65] text-ink-secondary">
                      {post.cardSummary[language]}
                    </p>
                    <Link
                      href={`/blog/${post.slug}`}
                      className="mt-auto text-[13px] font-semibold text-gold-text transition-colors hover:text-ink"
                    >
                      {language === "bn" ? "লেখাটি পড়ুন →" : "Read story →"}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <NewsletterSection copy={copy} />
      </main>

      <SiteFooter variant="default" />
    </>
  );
};
