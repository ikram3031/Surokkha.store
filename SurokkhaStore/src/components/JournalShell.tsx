"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  FEATURED_ARTICLE,
  JOURNAL_COPY,
  SUROKKHA_LOGO_SRC,
  TRUST_ITEMS,
  type CategoryId,
} from "@/lib/journal";
import { BLOG_POSTS, queryBlogPosts } from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { SiteHeader } from "./SiteHeader";
import { ConfidentialQA } from "./ConfidentialQA";
import { NewsletterSection } from "./NewsletterSection";
import { SiteFooter } from "./SiteFooter";

export function JournalShell() {
  const { language } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");

  const copy = JOURNAL_COPY[language];

  const visibleArticles = useMemo(() => {
    const matches = queryBlogPosts(BLOG_POSTS, {
      topic: activeCategory,
      sort: "newest",
      language,
    });
    if (activeCategory === "all") {
      return matches
        .filter((post) => post.slug !== FEATURED_ARTICLE.slug)
        .slice(0, 3);
    }
    return matches.slice(0, 3);
  }, [activeCategory, language]);

  return (
    <>
      <SiteHeader variant="default" />

      <main id="top">
        <section className="mx-auto grid min-h-[610px] w-[min(1180px,calc(100%-32px))] grid-cols-[1.05fr_0.95fr] items-center gap-[56px] pt-[92px] pb-[76px] max-[820px]:grid-cols-1 max-[820px]:gap-[35px] max-[820px]:py-[66px] max-[560px]:w-[min(100%-24px,1180px)]">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
              {copy.heroEyebrow}
            </div>
            <h1 className="mt-2 max-w-[650px] font-display text-[clamp(42px,6vw,72px)] leading-[1.03] font-normal text-[#fbf5ec]">
              {copy.heroTitleBefore}
              <span className="text-[#fb5072]">{copy.heroTitleAccent}</span>
              {copy.heroTitleAfter}
            </h1>
            <p className="mt-[25px] mb-[30px] max-w-[555px] text-[17px] leading-[1.8] text-[#d9cfd2]">
              {copy.heroCopy}
            </p>
            <div className="flex flex-wrap items-center gap-[12px]">
              <a
                href="#latest"
                className="inline-flex rounded-full border border-[#e11d48] bg-[color-mix(in_srgb,#e11d48_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-[#e11d48] transition-colors duration-200 hover:bg-[color-mix(in_srgb,#e11d48_32%,transparent)] hover:text-[#fbf5ec]"
              >
                {copy.heroPrimaryCta}
              </a>
              <Link
                href="/blog"
                className="inline-flex rounded-full border border-[#e6c27a] bg-[color-mix(in_srgb,#e6c27a_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-[#f3d9a4] transition-colors duration-200 hover:bg-[color-mix(in_srgb,#e6c27a_32%,transparent)]"
              >
                {copy.heroSecondaryCta}
              </Link>
            </div>
            <p className="mt-[26px] text-[13px] text-[#bdb2b5]">
              <strong className="font-medium text-[#ffb3c1]">
                {copy.heroNoteLead}
              </strong>
              {copy.heroNoteTail}
            </p>
          </div>

          <div
            className="relative min-h-[450px] overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#261b1e] before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_70%_25%,rgba(251,80,114,0.24),transparent_33%),linear-gradient(145deg,rgba(225,29,72,0.24),transparent_55%)] before:content-[''] max-[820px]:min-h-[350px]"
            aria-label={copy.heroArtworkAriaLabel}
          >
            <div className="absolute inset-0 flex items-center justify-center px-[35px] pt-[35px] pb-[118px]">
              <img
                src={SUROKKHA_LOGO_SRC}
                alt="Surokkha mark"
                className="block max-h-[75%] w-[68%] object-contain opacity-96 drop-shadow-[0_18px_40px_rgba(0,0,0,0.38)]"
              />
            </div>
            <div className="absolute right-[22px] bottom-[22px] left-[22px] rounded-[10px] border border-[#3a2a2e] bg-[rgba(17,13,15,0.78)] px-[16px] py-[14px]">
              <span className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
                {copy.heroLabelEyebrow}
              </span>
              <b className="mt-[4px] block font-display text-[20px] font-normal text-[#fbf5ec]">
                {copy.heroLabelTitle}
              </b>
            </div>
          </div>
        </section>

        <section
          className="mx-auto grid w-[min(1180px,calc(100%-32px))] grid-cols-3 border-y border-[#3a2a2e] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:grid-cols-1"
          aria-label={copy.trustAriaLabel}
        >
          {TRUST_ITEMS.map((item, idx) => (
            <div
              key={item.id}
              className={`px-[18px] py-[20px] text-center text-[13px] text-[#d9cfd2] max-[560px]:text-left ${
                idx > 0
                  ? "border-l border-[#3a2a2e] max-[560px]:border-t max-[560px]:border-l-0"
                  : ""
              }`}
            >
              <strong className="mb-[4px] block font-display text-[18px] font-normal text-[#fbf5ec]">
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
              <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
                {copy.featuredEyebrow}
              </div>
              <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-[#fbf5ec]">
                {copy.featuredHeading}
              </h2>
              <p className="mt-[12px] max-w-[560px] leading-[1.7] text-[#d9cfd2]">
                {copy.featuredIntro}
              </p>
            </div>
            <Link
              href="/blog"
              className="whitespace-nowrap text-[14px] text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
            >
              {copy.viewAllLink}
            </Link>
          </div>

          <article className="grid grid-cols-[0.9fr_1.1fr] overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] max-[820px]:grid-cols-1">
            <div className="relative flex min-h-[370px] items-center justify-center bg-[linear-gradient(145deg,#2a0e16,#261b1e)] p-[30px] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:h-[260px] after:w-[260px] after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:border after:border-[rgba(251,113,133,0.35)] after:content-[''] max-[820px]:min-h-[280px]">
              <img
                src={SUROKKHA_LOGO_SRC}
                alt="Surokkha journal illustration"
                className="relative z-[1] w-[min(230px,70%)] object-contain"
              />
            </div>

            <div className="p-[46px] max-[820px]:p-[30px]">
              <div className="text-[12px] tracking-[0.03em] text-[#bdb2b5]">
                {FEATURED_ARTICLE.meta[language]}
              </div>
              <h3 className="mt-[13px] mb-[15px] font-display text-[clamp(26px,4vw,38px)] leading-[1.15] font-normal text-[#fbf5ec]">
                {FEATURED_ARTICLE.title[language]}
              </h3>
              <p className="mb-[24px] max-w-[530px] leading-[1.8] text-[#d9cfd2]">
                {FEATURED_ARTICLE.excerpt[language]}
              </p>
              <Link
                href={`/blog/${FEATURED_ARTICLE.slug}`}
                className="inline-flex rounded-full border border-[#e6c27a] bg-[color-mix(in_srgb,#e6c27a_20%,transparent)] px-[20px] py-[13px] text-[14px] font-semibold text-[#f3d9a4] transition-colors duration-200 hover:bg-[color-mix(in_srgb,#e6c27a_32%,transparent)]"
              >
                {FEATURED_ARTICLE.readCta[language]}
              </Link>
            </div>
          </article>
        </section>

        <section
          id="guides"
          className="mx-auto w-[min(1180px,calc(100%-32px))] pb-[96px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:pb-[68px]"
        >
          <div className="mb-[32px] flex items-end justify-between max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[14px]">
            <div>
              <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
                {copy.browseEyebrow}
              </div>
              <h2 className="mt-1 font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-[#fbf5ec]">
                {copy.browseHeading}
              </h2>
            </div>
            <Link
              href="/blog"
              className="whitespace-nowrap text-[14px] text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
            >
              {copy.viewAllLink}
            </Link>
          </div>

          <div
            className="flex gap-[10px] overflow-x-auto pb-[8px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label={copy.categoriesAriaLabel}
          >
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(category.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-[16px] py-[10px] text-[13px] transition-colors ${
                    isActive
                      ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                      : "border-[#3a2a2e] bg-transparent text-[#d9cfd2] hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                  }`}
                >
                  {category.label[language]}
                </button>
              );
            })}
          </div>

          <div
            className="mt-[28px] grid grid-cols-3 gap-[24px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1"
            data-testid="article-grid"
          >
            {visibleArticles.map((post) => (
              <article
                key={post.slug}
                className="flex flex-col overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] transition-[transform,border-color] duration-200 hover:-translate-y-[3px] hover:border-[#fb7185]"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className="relative flex h-[190px] items-center justify-center overflow-hidden bg-[#261b1e] before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(135deg,rgba(225,29,72,0.28),transparent_60%)] before:content-['']"
                  aria-label={post.title[language]}
                >
                  <img
                    src={SUROKKHA_LOGO_SRC}
                    alt=""
                    aria-hidden="true"
                    className="relative block max-h-[125px] w-[44%] object-contain"
                  />
                </Link>

                <div className="flex flex-1 flex-col p-[20px]">
                  <div className="text-[12px] tracking-[0.03em] text-[#bdb2b5]">
                    {post.cardMeta[language]}
                  </div>
                  <h3 className="mt-[9px] mb-[10px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="transition-colors hover:text-[#ffb3c1]"
                    >
                      {post.title[language]}
                    </Link>
                  </h3>
                  <p className="mb-[18px] text-[14px] leading-[1.65] text-[#d9cfd2]">
                    {post.cardSummary[language]}
                  </p>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="mt-auto text-[13px] font-semibold text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
                  >
                    {language === "bn" ? "লেখাটি পড়ুন →" : "Read story →"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <ConfidentialQA language={language} />

        <NewsletterSection copy={copy} />
      </main>

      <SiteFooter variant="default" />
    </>
  );
}
