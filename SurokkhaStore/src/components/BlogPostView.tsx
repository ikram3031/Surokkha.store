"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Bookmark, MessageSquare } from "lucide-react";
import {
  fetchBlogComments,
  recordBlogPostView,
  submitBlogComment,
  type ApiBlogComment,
} from "@/lib/api";
import {
  POST_PAGE_COPY,
  buildWhatsAppShareUrl,
  extractTocItems,
  formatPublishedDate,
  formatTagFallbackLabel,
  injectHeadingIdsToHtml,
  type AdjacentPostRef,
  type ArticlePostData,
} from "@/lib/posts";
import { useLanguage } from "./LanguageProvider";
import { useBookmarks } from "./BookmarksProvider";
import { useSiteConfig } from "./SiteConfigProvider";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

interface BlogPostViewProps {
  post: ArticlePostData;
  relatedPosts: ArticlePostData[];
  previousPost?: AdjacentPostRef | null;
  nextPost?: AdjacentPostRef | null;
}

// Renders a full blog post with HTML TOC anchors, sharing, navigation, and reader comments
export const BlogPostView = ({
  post,
  relatedPosts,
  previousPost = null,
  nextPost = null,
}: BlogPostViewProps) => {
  const { language } = useLanguage();
  const { isSaved, toggleSaved } = useBookmarks();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();

  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [readProgress, setReadProgress] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");

  const [comments, setComments] = useState<ApiBlogComment[]>([]);
  const [allowComments, setAllowComments] = useState<boolean>(
    post.allowComments !== false
  );
  const [loadingComments, setLoadingComments] = useState<boolean>(true);
  const [commentName, setCommentName] = useState("");
  const [commentEmail, setCommentEmail] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [commentWebsite, setCommentWebsite] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentFeedback, setCommentFeedback] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const postCopy = POST_PAGE_COPY[language];
  const saved = isSaved(post.slug);

  const tocItems = useMemo(
    () => extractTocItems(post, language),
    [post, language]
  );

  const renderedHtml = useMemo(() => {
    const rawHtml = post.htmlContent?.[language] || "";
    return rawHtml ? injectHeadingIdsToHtml(rawHtml) : "";
  }, [post.htmlContent, language]);

  useEffect(() => {
    setShareUrl(window.location.href);
    void recordBlogPostView(post.slug);
  }, [post.slug]);

  useEffect(() => {
    let cancelled = false;
    setLoadingComments(true);
    setAllowComments(post.allowComments !== false);
    void fetchBlogComments(post.slug).then((result) => {
      if (cancelled) return;
      setComments(result.comments);
      setAllowComments(post.allowComments !== false && result.allowComments);
      setLoadingComments(false);
    });
    return () => {
      cancelled = true;
    };
  }, [post.slug, post.allowComments]);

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

  const handleCopyLink = async () => {
    const urlToCopy =
      typeof window !== "undefined" ? window.location.href : shareUrl;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
      }
    } catch {
      setCopied(true);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const handleCommentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = commentName.trim();
    const cleanBody = commentBody.trim();
    if (!cleanName || cleanBody.length < 3) {
      setCommentFeedback({
        type: "error",
        message: postCopy.commentErrorRequired,
      });
      return;
    }

    setSubmittingComment(true);
    setCommentFeedback({ type: null, message: "" });
    const result = await submitBlogComment(post.slug, {
      name: cleanName,
      email: commentEmail.trim() || undefined,
      body: cleanBody,
      website: commentWebsite || undefined,
    });
    setSubmittingComment(false);

    if (!result.ok) {
      setCommentFeedback({
        type: "error",
        message: result.message || postCopy.commentErrorRequired,
      });
      return;
    }

    setCommentName("");
    setCommentEmail("");
    setCommentBody("");
    setCommentWebsite("");
    setCommentFeedback({
      type: "success",
      message: result.message || postCopy.commentSuccess,
    });
  };

  const canonicalBase =
    siteConfig?.seoExtended?.canonicalBaseUrl?.trim() ||
    `https://${siteConfig?.domain || "surokkha.store"}`;

  const whatsappHref = buildWhatsAppShareUrl(
    post.title[language],
    shareUrl || `${canonicalBase.replace(/\/+$/, "")}/blog/${post.slug}`
  );

  return (
    <>
      <SiteHeader variant="article" />

      <progress
        aria-hidden="true"
        value={Math.round(readProgress)}
        max={100}
        className="pointer-events-none fixed top-0 left-0 z-30 block h-[3px] w-full appearance-none bg-transparent [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-accent [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150"
      />

      <main className="mx-auto w-[min(1160px,calc(100%-32px))] pt-[64px] pb-[96px] max-[560px]:w-[min(100%-24px,1160px)] max-[560px]:pt-[40px]">
        <nav
          className="mb-[42px] flex flex-wrap items-center gap-[8px] text-[13px] text-ink-muted"
          aria-label={postCopy.breadcrumbAriaLabel}
        >
          <Link href="/" className="transition-colors hover:text-gold-text">
            {postCopy.breadcrumbHome}
          </Link>
          <span className="text-border-subtle" aria-hidden="true">
            /
          </span>
          <Link href="/blog" className="transition-colors hover:text-gold-text">
            {postCopy.breadcrumbArchive}
          </Link>
          <span className="text-border-subtle" aria-hidden="true">
            /
          </span>
          {post.primaryCategory ? (
            <Link
              href={`/category/${post.primaryCategory}`}
              className="transition-colors hover:text-gold-text"
            >
              {post.breadcrumbCategory[language]}
            </Link>
          ) : (
            <span>{post.breadcrumbCategory[language]}</span>
          )}
          <span className="text-border-subtle" aria-hidden="true">
            /
          </span>
          <span className="text-ink-muted" aria-current="page">
            {post.breadcrumbTitle[language]}
          </span>
        </nav>

        <header className="mx-auto max-w-[860px] text-center">
          <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            {post.eyebrow[language]}
          </div>
          <h1 className="mx-auto mt-[14px] mb-[20px] font-display text-[clamp(40px,6vw,68px)] leading-[1.05] font-normal text-ink">
            {post.title[language]}
          </h1>
          <p className="mx-auto max-w-[690px] text-[17px] leading-[1.8] text-ink-secondary">
            {post.dek[language]}
          </p>
          <div className="mt-[24px] text-[13px] text-ink-muted">
            {post.meta[language]}
          </div>
        </header>

        <div
          className="logo-surface relative mx-auto mt-[52px] mb-[64px] min-h-[380px] max-w-[980px] overflow-hidden rounded-[14px] border border-border-subtle bg-[linear-gradient(145deg,var(--wine),var(--surface-raised))] before:pointer-events-none before:absolute before:top-1/2 before:left-1/2 before:h-[300px] before:w-[300px] before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:border before:border-outline-rose/30 before:content-[''] after:pointer-events-none after:absolute after:inset-0 after:bg-[radial-gradient(circle,color-mix(in_srgb,var(--primary)_26%,transparent),transparent_62%)] after:content-[''] max-[820px]:min-h-[300px] max-[560px]:mt-[38px] max-[560px]:min-h-[240px] max-[560px]:before:h-[190px] max-[560px]:before:w-[190px]"
          aria-label={postCopy.coverAriaLabel}
        >
          <img
            src={post.coverImageUrl || darkLogoUrl}
            alt={post.coverImageAlt || post.title[language] || brandName}
            className={
              post.coverImageUrl
                ? "relative z-[1] block h-full min-h-[380px] w-full object-cover max-[820px]:min-h-[300px] max-[560px]:min-h-[240px]"
                : "absolute top-1/2 left-1/2 z-[1] block h-[190px] w-[250px] -translate-x-1/2 -translate-y-1/2 object-contain max-[560px]:h-[130px] max-[560px]:w-[175px]"
            }
          />
        </div>

        <div
          className={`grid justify-center gap-[56px] max-[820px]:block ${
            tocItems.length > 0
              ? "grid-cols-[minmax(0,700px)_260px]"
              : "grid-cols-[minmax(0,760px)]"
          }`}
        >
          <article className="text-[16px] leading-[1.9] text-ink-secondary">
            {renderedHtml ? (
              <div
                className="space-y-6 [&_h2]:mt-[48px] [&_h2]:mb-[16px] [&_h2]:scroll-mt-[104px] [&_h2]:font-display [&_h2]:text-[32px] [&_h2]:leading-[1.2] [&_h2]:text-ink [&_h3]:mt-[34px] [&_h3]:mb-[12px] [&_h3]:font-display [&_h3]:text-[23px] [&_h3]:text-ink [&_p]:mb-[25px] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-[34px] [&_blockquote]:rounded-r-[10px] [&_blockquote]:border-l-[3px] [&_blockquote]:border-accent [&_blockquote]:bg-surface [&_blockquote]:px-[26px] [&_blockquote]:py-[22px] [&_blockquote]:font-display [&_blockquote]:text-[23px] [&_blockquote]:text-ink [&_a]:text-gold-text [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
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
                    className="my-[38px] rounded-[10px] border border-border-subtle bg-wine px-[20px] py-[18px] text-[14px] leading-[1.7] text-ink-secondary"
                  >
                    <strong className="mb-[4px] block font-semibold text-outline-text">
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
                    className="mt-[48px] mb-[16px] scroll-mt-[104px] font-display text-[32px] leading-[1.2] font-normal text-ink"
                  >
                    {block.text[language]}
                  </h2>
                );
              }
              if (block.type === "h3") {
                return (
                  <h3
                    key={index}
                    className="mt-[34px] mb-[12px] font-display text-[23px] font-normal text-ink"
                  >
                    {block.text[language]}
                  </h3>
                );
              }
              return (
                <blockquote
                  key={index}
                  className="my-[34px] rounded-r-[10px] border-l-[3px] border-accent bg-surface px-[26px] py-[22px] font-display text-[23px] leading-[1.45] text-ink"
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
                <span className="text-[12px] tracking-[0.08em] text-ink-muted uppercase">
                  {postCopy.tagsLabel}:
                </span>
                {post.tagSlugs.map((tagSlug, idx) => {
                  const tagLabel =
                    post.tags[language]?.[idx] ?? formatTagFallbackLabel(tagSlug);
                  return (
                    <Link
                      key={tagSlug}
                      href={`/tag/${tagSlug}`}
                      className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-[12px] text-ink-secondary transition-colors hover:border-outline-rose hover:bg-rose-tonal hover:text-outline-text"
                    >
                      #{tagLabel}
                    </Link>
                  );
                })}
              </div>
            ) : null}

            <div className="mt-[22px] flex flex-wrap items-center gap-[12px] border-y border-border-subtle py-[18px]">
              <span className="text-[13px] text-ink-muted">
                {postCopy.sharePrompt}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="cursor-pointer rounded-full border border-outline-rose bg-[color-mix(in_srgb,var(--outline)_10%,transparent)] px-[13px] py-[8px] text-[12px] text-outline-text transition-colors hover:bg-[color-mix(in_srgb,var(--outline)_20%,transparent)]"
              >
                {copied ? postCopy.copiedLink : postCopy.copyLink}
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-outline-rose bg-[color-mix(in_srgb,var(--outline)_10%,transparent)] px-[13px] py-[8px] text-[12px] text-outline-text transition-colors hover:bg-[color-mix(in_srgb,var(--outline)_20%,transparent)]"
              >
                {postCopy.whatsapp}
              </a>
              <button
                type="button"
                onClick={() => toggleSaved(post.slug)}
                aria-pressed={saved}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-[13px] py-[8px] text-[12px] transition-colors ${
                  saved
                    ? "border-outline-rose bg-rose-tonal text-outline-text"
                    : "border-border-subtle bg-surface text-ink-secondary hover:border-outline-rose hover:text-outline-text"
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
            </div>

            {previousPost || nextPost ? (
              <nav
                className="mt-8 grid grid-cols-2 gap-4 max-[560px]:grid-cols-1"
                aria-label="Adjacent articles"
              >
                {previousPost ? (
                  <Link
                    href={`/blog/${previousPost.slug}`}
                    className="rounded-[12px] border border-border-subtle bg-surface p-4 transition-colors hover:border-outline-rose"
                  >
                    <span className="block text-[11px] tracking-[0.1em] text-ink-muted uppercase">
                      ← {postCopy.previousArticle}
                    </span>
                    <span className="mt-1.5 block font-display text-[18px] leading-[1.3] text-ink">
                      {previousPost.title[language]}
                    </span>
                  </Link>
                ) : (
                  <div />
                )}

                {nextPost ? (
                  <Link
                    href={`/blog/${nextPost.slug}`}
                    className="rounded-[12px] border border-border-subtle bg-surface p-4 text-right transition-colors hover:border-outline-rose max-[560px]:text-left"
                  >
                    <span className="block text-[11px] tracking-[0.1em] text-ink-muted uppercase">
                      {postCopy.nextArticle} →
                    </span>
                    <span className="mt-1.5 block font-display text-[18px] leading-[1.3] text-ink">
                      {nextPost.title[language]}
                    </span>
                  </Link>
                ) : null}
              </nav>
            ) : null}

            <section
              id="comments"
              className="mt-[56px] border-t border-border-subtle pt-[42px]"
              data-testid="post-comments"
            >
              <div className="mb-6 flex items-center gap-2.5">
                <MessageSquare className="h-5 w-5 text-accent" aria-hidden="true" />
                <h2 className="m-0 font-display text-[28px] font-normal text-ink">
                  {postCopy.commentsHeading}
                </h2>
              </div>

              {loadingComments ? (
                <p className="text-[14px] text-ink-muted">{postCopy.commentsLoading}</p>
              ) : comments.length === 0 ? (
                <p className="rounded-[12px] border border-border-subtle bg-surface px-5 py-4 text-[14px] text-ink-secondary">
                  {postCopy.commentsEmpty}
                </p>
              ) : (
                <ul className="m-0 mb-8 list-none space-y-4 p-0">
                  {comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-[12px] border border-border-subtle bg-surface p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="text-[14px] font-semibold text-ink">
                            {comment.authorName}
                          </strong>
                          {comment.isStaff ? (
                            <span className="rounded-full bg-rose-tonal px-2.5 py-0.5 text-[11px] font-medium text-outline-text">
                              {postCopy.commentStaffBadge}
                            </span>
                          ) : null}
                        </div>
                        {comment.createdAt ? (
                          <time
                            dateTime={comment.createdAt}
                            className="text-[12px] text-ink-muted"
                          >
                            {formatPublishedDate(comment.createdAt, language)}
                          </time>
                        ) : null}
                      </div>
                      <p className="mt-2.5 mb-0 whitespace-pre-line text-[14px] leading-[1.7] text-ink-secondary">
                        {comment.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {allowComments ? (
                <form
                  onSubmit={handleCommentSubmit}
                  noValidate
                  className="mt-8 rounded-[14px] border border-border-subtle bg-surface p-6"
                >
                  <h3 className="mt-0 mb-5 font-display text-[22px] font-normal text-ink">
                    {postCopy.commentFormHeading}
                  </h3>

                  <input
                    type="text"
                    name="website"
                    value={commentWebsite}
                    onChange={(event) => setCommentWebsite(event.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
                    <label className="block text-[13px] text-ink-secondary">
                      <span className="mb-1.5 block">{postCopy.commentNameLabel}</span>
                      <input
                        type="text"
                        value={commentName}
                        onChange={(event) => setCommentName(event.target.value)}
                        placeholder={postCopy.commentNamePlaceholder}
                        required
                        className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
                      />
                    </label>

                    <label className="block text-[13px] text-ink-secondary">
                      <span className="mb-1.5 block">{postCopy.commentEmailLabel}</span>
                      <input
                        type="email"
                        value={commentEmail}
                        onChange={(event) => setCommentEmail(event.target.value)}
                        placeholder={postCopy.commentEmailPlaceholder}
                        className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
                      />
                    </label>
                  </div>

                  <label className="mt-4 block text-[13px] text-ink-secondary">
                    <span className="mb-1.5 block">{postCopy.commentBodyLabel}</span>
                    <textarea
                      rows={4}
                      value={commentBody}
                      onChange={(event) => setCommentBody(event.target.value)}
                      placeholder={postCopy.commentBodyPlaceholder}
                      required
                      className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
                    />
                  </label>

                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <button
                      type="submit"
                      disabled={submittingComment}
                      className="inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-2.5 text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-60"
                    >
                      {submittingComment
                        ? postCopy.commentSubmitting
                        : postCopy.commentSubmit}
                    </button>
                  </div>

                  {commentFeedback.message ? (
                    <p
                      role="status"
                      className={`mt-4 mb-0 rounded-[8px] px-4 py-3 text-[13px] ${
                        commentFeedback.type === "success"
                          ? "bg-success-bg text-success"
                          : "bg-error-bg text-error"
                      }`}
                    >
                      {commentFeedback.message}
                    </p>
                  ) : null}
                </form>
              ) : (
                <p className="mt-6 rounded-[12px] border border-border-subtle bg-surface px-5 py-4 text-[14px] text-ink-muted">
                  {postCopy.commentsClosed}
                </p>
              )}
            </section>
          </article>

          {tocItems.length > 0 ? (
            <aside
              className="sticky top-[110px] self-start border-l border-border-subtle pl-[20px] max-[820px]:static max-[820px]:mt-[40px] max-[820px]:mb-[42px] max-[820px]:border-b max-[820px]:border-l-0 max-[820px]:px-0 max-[820px]:pt-0 max-[820px]:pb-[20px]"
              aria-label={postCopy.tocAriaLabel}
            >
              <strong className="mb-[14px] block text-[12px] font-semibold tracking-[0.1em] text-ink uppercase">
                {postCopy.tocHeading}
              </strong>
              {tocItems.map((item) => {
                const isCurrent = activeHeadingId === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`mb-[12px] block text-[13px] leading-[1.5] transition-colors hover:text-outline-text max-[820px]:mr-[14px] max-[820px]:mb-[8px] max-[820px]:inline-block ${
                      isCurrent ? "font-medium text-outline-text" : "text-ink-muted"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </aside>
          ) : null}
        </div>

        {relatedPosts.length > 0 ? (
          <section className="mt-[90px] border-t border-border-subtle pt-[70px]">
            <div className="mb-[28px] flex items-end justify-between max-[560px]:flex-col max-[560px]:items-start max-[560px]:gap-[12px]">
              <h2 className="m-0 font-display text-[36px] font-normal text-ink">
                {postCopy.keepReading}
              </h2>
              <Link
                href="/blog"
                className="rounded-full border border-outline-rose bg-[color-mix(in_srgb,var(--outline)_10%,transparent)] px-[13px] py-[8px] text-[12px] text-outline-text transition-colors hover:bg-[color-mix(in_srgb,var(--outline)_20%,transparent)]"
              >
                {postCopy.viewAllGuides}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-[22px] max-[820px]:grid-cols-2 max-[560px]:grid-cols-1">
              {relatedPosts.map((related) => (
                <Link
                  key={related.slug}
                  href={`/blog/${related.slug}`}
                  className="block rounded-[14px] border border-border-subtle bg-surface p-[20px] transition-colors hover:border-outline-rose"
                >
                  <div className="text-[11px] tracking-[0.1em] text-ink-muted">
                    {related.cardMeta[language]}
                  </div>
                  <h3 className="mt-[12px] mb-[8px] font-display text-[22px] leading-[1.25] font-normal text-ink">
                    {related.title[language]}
                  </h3>
                  <p className="m-0 text-[13px] leading-[1.65] text-ink-secondary">
                    {related.cardSummary[language]}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter variant="article" />
    </>
  );
};
