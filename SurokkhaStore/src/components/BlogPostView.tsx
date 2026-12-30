"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, X } from "lucide-react";
import { JOURNAL_COPY, SUROKKHA_LOGO_SRC } from "@/lib/journal";
import {
  POST_PAGE_COPY,
  buildWhatsAppShareUrl,
  extractTocItems,
  getAdjacentPosts,
  getTagBySlug,
  type ArticlePostData,
} from "@/lib/posts";
import { QA_COPY } from "@/lib/qa";
import { recordBlogPostView } from "@/lib/api";
import { useLanguage } from "./LanguageProvider";
import { useBookmarks } from "./BookmarksProvider";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { ConfidentialQA } from "./ConfidentialQA";

interface BlogPostViewProps {
  post: ArticlePostData;
  relatedPosts: ArticlePostData[];
}

export function BlogPostView({ post, relatedPosts }: BlogPostViewProps) {
  const { language } = useLanguage();
  const { isSaved, toggleSaved } = useBookmarks();
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [readProgress, setReadProgress] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");
  const [qaModalOpen, setQaModalOpen] = useState(false);

  const journalCopy = JOURNAL_COPY[language];
  const postCopy = POST_PAGE_COPY[language];
  const qaCopy = QA_COPY[language];
  const saved = isSaved(post.slug);

  const tocItems = useMemo(
    () => extractTocItems(post, language),
    [post, language]
  );

  const adjacent = useMemo(() => getAdjacentPosts(post.slug), [post.slug]);

  useEffect(() => {
    setShareUrl(window.location.href);
    void recordBlogPostView(post.slug);
  }, [post.slug]);

  useEffect(() => {
    const updateScrollMetrics = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0) {
        setReadProgress(
          Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100))
        );
      } else {
        setReadProgress(0);
      }

      let currentId = tocItems[0]?.id ?? "";
      for (const item of tocItems) {
        const element = document.getElementById(item.id);
        if (element && element.getBoundingClientRect().top <= 140) {
          currentId = item.id;
        }
      }
      setActiveHeadingId(currentId);
    };

    updateScrollMetrics();
    window.addEventListener("scroll", updateScrollMetrics, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollMetrics);
  }, [tocItems]);

  useEffect(() => {
    if (!qaModalOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setQaModalOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [qaModalOpen]);

  const handleCopyLink = async () => {
    const urlToCopy =
      typeof window !== "undefined" ? window.location.href : shareUrl;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      }
    } catch {
      // Clipboard API may be unavailable in non-secure contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const whatsappHref = buildWhatsAppShareUrl(
    post.title[language],
    shareUrl || `https://surokkha.store/blog/${post.slug}`
  );

  return (
    <>
      <SiteHeader variant="article" />

      <progress
        aria-hidden="true"
        value={Math.round(readProgress)}
        max={100}
        className="pointer-events-none fixed top-[78px] left-0 z-20 block h-[2px] w-full appearance-none bg-transparent [&::-moz-progress-bar]:bg-[#fb5072] [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-[#fb5072] [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150"
      />

      <main className="mx-auto w-[min(1160px,calc(100%-32px))] pt-[64px] pb-[96px] max-[560px]:w-[min(100%-24px,1160px)] max-[560px]:pt-[40px]">
        <nav
          className="mb-[42px] flex flex-wrap items-center gap-[8px] text-[13px] text-[#bdb2b5]"
          aria-label={postCopy.breadcrumbAriaLabel}
        >
          <Link href="/" className="transition-colors hover:text-[#f3d9a4]">
            {postCopy.breadcrumbHome}
          </Link>
          <span className="text-[#3a2a2e]" aria-hidden="true">
            /
          </span>
          <Link href="/blog" className="transition-colors hover:text-[#f3d9a4]">
            {postCopy.breadcrumbArchive}
          </Link>
          <span className="text-[#3a2a2e]" aria-hidden="true">
            /
          </span>
          <Link
            href={`/category/${post.primaryCategory}`}
            className="transition-colors hover:text-[#f3d9a4]"
          >
            {post.breadcrumbCategory[language]}
          </Link>
          <span className="text-[#3a2a2e]" aria-hidden="true">
            /
          </span>
          <span className="text-[#bdb2b5]" aria-current="page">
            {post.breadcrumbTitle[language]}
          </span>
        </nav>

        <header className="mx-auto max-w-[860px] text-center">
          <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            {post.eyebrow[language]}
          </div>
          <h1 className="mx-auto mt-[14px] mb-[20px] font-display text-[clamp(40px,6vw,68px)] leading-[1.05] font-normal text-[#fbf5ec]">
            {post.title[language]}
          </h1>
          <p className="mx-auto max-w-[690px] text-[17px] leading-[1.8] text-[#d9cfd2]">
            {post.dek[language]}
          </p>
          <div className="mt-[24px] text-[13px] text-[#bdb2b5]">
            {post.meta[language]}
          </div>
        </header>

        <div
          className="relative mx-auto mt-[52px] mb-[64px] min-h-[380px] max-w-[980px] overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[linear-gradient(145deg,#2a0e16,#261b1e)] before:pointer-events-none before:absolute before:top-1/2 before:left-1/2 before:h-[300px] before:w-[300px] before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:border before:border-[rgba(251,113,133,0.32)] before:content-[''] after:pointer-events-none after:absolute after:inset-0 after:bg-[radial-gradient(circle,rgba(225,29,72,0.34),transparent_62%)] after:content-[''] max-[820px]:min-h-[300px] max-[560px]:mt-[38px] max-[560px]:min-h-[240px] max-[560px]:before:h-[190px] max-[560px]:before:w-[190px]"
          aria-label={postCopy.coverAriaLabel}
        >
          <img
            src={post.coverImageUrl || SUROKKHA_LOGO_SRC}
            alt={post.title[language] || "Surokkha journal illustration"}
            className={
              post.coverImageUrl
                ? "relative z-[1] block h-full min-h-[380px] w-full object-cover max-[820px]:min-h-[300px] max-[560px]:min-h-[240px]"
                : "absolute top-1/2 left-1/2 z-[1] block h-[190px] w-[250px] -translate-x-1/2 -translate-y-1/2 object-contain max-[560px]:h-[130px] max-[560px]:w-[175px]"
            }
          />
        </div>

        <div className="grid grid-cols-[minmax(0,700px)_260px] justify-center gap-[56px] max-[820px]:block">
          <article className="text-[16px] leading-[1.9] text-[#d9cfd2]">
            {post.htmlContent?.[language] ? (
              <div
                className="space-y-6 [&_h2]:mt-[48px] [&_h2]:mb-[16px] [&_h2]:font-display [&_h2]:text-[32px] [&_h2]:leading-[1.2] [&_h2]:text-[#fbf5ec] [&_h3]:mt-[34px] [&_h3]:mb-[12px] [&_h3]:font-display [&_h3]:text-[23px] [&_h3]:text-[#fbf5ec] [&_p]:mb-[25px] [&_a]:text-[#f3d9a4] [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: post.htmlContent[language] }}
              />
            ) : null}
            {post.blocks.map((block, index) => {
              if (block.type === "paragraph") {
                return (
                  <p key={index} className="mt-0 mb-[25px]">
                    {block.text[language]}
                  </p>
                );
              }
              if (block.type === "callout") {
                return (
                  <div
                    key={index}
                    className="my-[38px] rounded-[10px] border border-[#3a2a2e] bg-[#2a0e16] px-[20px] py-[18px] text-[14px] leading-[1.7] text-[#d9cfd2]"
                  >
                    <strong className="mb-[4px] block font-semibold text-[#ffb3c1]">
                      {block.title[language]}
                    </strong>
                    {block.text[language]}
                  </div>
                );
              }
              if (block.type === "h2") {
                return (
                  <h2
                    key={block.id}
                    id={block.id}
                    className="mt-[48px] mb-[16px] scroll-mt-[104px] font-display text-[32px] leading-[1.2] font-normal text-[#fbf5ec]"
                  >
                    {block.text[language]}
                  </h2>
                );
              }
              if (block.type === "h3") {
                return (
                  <h3
                    key={index}
                    className="mt-[34px] mb-[12px] font-display text-[23px] font-normal text-[#fbf5ec]"
                  >
                    {block.text[language]}
                  </h3>
                );
              }
              return (
                <blockquote
                  key={index}
                  className="my-[34px] rounded-r-[10px] border-l-[3px] border-[#fb5072] bg-[#1c1416] px-[26px] py-[22px] font-display text-[23px] leading-[1.45] text-[#fbf5ec]"
                >
                  {block.text[language]}
                </blockquote>
              );
            })}

            {post.tagSlugs.length > 0 ? (
              <div
                className="mt-[40px] flex flex-wrap items-center gap-2"
                data-testid="post-tags"
              >
                <span className="text-[12px] tracking-[0.08em] text-[#bdb2b5] uppercase">
                  {postCopy.tagsLabel}:
                </span>
                {post.tagSlugs.map((tagSlug) => {
                  const tag = getTagBySlug(tagSlug);
                  if (!tag) return null;
                  return (
                    <Link
                      key={tagSlug}
                      href={`/tag/${tagSlug}`}
                      className="rounded-full border border-[#3a2a2e] bg-[#1c1416] px-3 py-1 text-[12px] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1]"
                    >
                      #{tag.label[language]}
                    </Link>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-[22px] flex flex-wrap items-center gap-[12px] border-y border-[#3a2a2e] py-[18px]">
              <span className="text-[13px] text-[#bdb2b5]">
                {postCopy.sharePrompt}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="cursor-pointer rounded-full border border-[#fb7185] bg-[color-mix(in_srgb,#fb7185_10%,transparent)] px-[13px] py-[8px] text-[12px] text-[#ffb3c1] transition-colors hover:bg-[color-mix(in_srgb,#fb7185_20%,transparent)]"
              >
                {copied ? postCopy.copiedLink : postCopy.copyLink}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#fb7185] bg-[color-mix(in_srgb,#fb7185_10%,transparent)] px-[13px] py-[8px] text-[12px] text-[#ffb3c1] transition-colors hover:bg-[color-mix(in_srgb,#fb7185_20%,transparent)]"
              >
                {postCopy.whatsapp}
              </a>
              <button
                type="button"
                onClick={() => toggleSaved(post.slug)}
                aria-pressed={saved}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-[13px] py-[8px] text-[12px] transition-colors ${
                  saved
                    ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                    : "border-[#3a2a2e] bg-[#1c1416] text-[#d9cfd2] hover:border-[#fb7185] hover:text-[#ffb3c1]"
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {saved ? postCopy.savedArticle : postCopy.saveArticle}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setQaModalOpen(true)}
                className="ml-auto cursor-pointer rounded-full border border-[#e6c27a] px-[14px] py-[8px] text-[12px] font-medium text-[#f3d9a4] transition-colors hover:bg-[rgba(230,194,122,0.12)] max-[560px]:ml-0"
              >
                {qaCopy.openDrawerCta}
              </button>
            </div>

            {adjacent.previous || adjacent.next ? (
              <nav
                className="mt-8 grid grid-cols-2 gap-4 max-[560px]:grid-cols-1"
                aria-label="Adjacent articles"
              >
                {adjacent.previous ? (
                  <Link
                    href={`/blog/${adjacent.previous.slug}`}
                    className="rounded-[12px] border border-[#3a2a2e] bg-[#1c1416] p-4 transition-colors hover:border-[#fb7185]"
                  >
                    <span className="block text-[11px] tracking-[0.1em] text-[#bdb2b5] uppercase">
                      ← {postCopy.previousArticle}
                    </span>
                    <span className="mt-1.5 block font-display text-[18px] leading-[1.3] text-[#fbf5ec]">
                      {adjacent.previous.title[language]}
                    </span>
                  </Link>
                ) : (
                  <div />
                )}

                {adjacent.next ? (
                  <Link
                    href={`/blog/${adjacent.next.slug}`}
                    className="rounded-[12px] border border-[#3a2a2e] bg-[#1c1416] p-4 text-right transition-colors hover:border-[#fb7185] max-[560px]:text-left"
                  >
                    <span className="block text-[11px] tracking-[0.1em] text-[#bdb2b5] uppercase">
                      {postCopy.nextArticle} →
                    </span>
                    <span className="mt-1.5 block font-display text-[18px] leading-[1.3] text-[#fbf5ec]">
                      {adjacent.next.title[language]}
                    </span>
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </article>

          <aside
            className="sticky top-[110px] self-start border-l border-[#3a2a2e] pl-[20px] max-[820px]:static max-[820px]:mt-[40px] max-[820px]:mb-[42px] max-[820px]:border-b max-[820px]:border-l-0 max-[820px]:px-0 max-[820px]:pt-0 max-[820px]:pb-[20px]"
            aria-label={postCopy.tocAriaLabel}
          >
            <strong className="mb-[14px] block text-[12px] font-semibold tracking-[0.1em] text-[#fbf5ec] uppercase">
              {postCopy.tocHeading}
            </strong>
            {tocItems.map((item) => {
              const isCurrent = activeHeadingId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`mb-[12px] block text-[13px] leading-[1.5] transition-colors hover:text-[#ffb3c1] max-[820px]:mr-[14px] max-[820px]:mb-[8px] max-[820px]:inline-block ${
                    isCurrent ? "font-medium text-[#ffb3c1]" : "text-[#bdb2b5]"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </aside>
        </div>

        <section className="mt-[90px] border-t border-[#3a2a2e] pt-[70px]">
          <div className="mb-[28px] flex items-end justify-between max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[12px]">
            <h2 className="m-0 font-display text-[36px] font-normal text-[#fbf5ec]">
              {postCopy.keepReading}
            </h2>
            <Link
              href="/blog"
              className="rounded-full border border-[#fb7185] bg-[color-mix(in_srgb,#fb7185_10%,transparent)] px-[13px] py-[8px] text-[12px] text-[#ffb3c1] transition-colors hover:bg-[color-mix(in_srgb,#fb7185_20%,transparent)]"
            >
              {postCopy.viewAllGuides}
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-[22px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1">
            {relatedPosts.map((related) => (
              <Link
                key={related.slug}
                href={`/blog/${related.slug}`}
                className="block rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[20px] transition-colors hover:border-[#fb7185]"
              >
                <div className="text-[11px] tracking-[0.1em] text-[#bdb2b5]">
                  {related.cardMeta[language]}
                </div>
                <h3 className="mt-[12px] mb-[8px] font-display text-[22px] leading-[1.25] font-normal text-[#fbf5ec]">
                  {related.title[language]}
                </h3>
                <p className="m-0 text-[13px] leading-[1.65] text-[#d9cfd2]">
                  {related.cardSummary[language]}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter variant="article" />

      {qaModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setQaModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={qaCopy.heading}
            className="relative max-h-[88vh] w-full max-w-[740px] overflow-y-auto rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[28px] shadow-2xl max-[560px]:p-[20px]"
          >
            <button
              type="button"
              onClick={() => setQaModalOpen(false)}
              aria-label={journalCopy.closeLabel}
              className="absolute top-5 right-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#3a2a2e] bg-[#261b1e] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:text-[#fbf5ec]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <ConfidentialQA language={language} compact />
          </div>
        </div>
      ) : null}
    </>
  );
}
