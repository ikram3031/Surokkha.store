import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWhatsAppShareUrl,
  countPostsByTopic,
  extractTocItems,
  formatMonthKeyLabel,
  formatPublishedDate,
  getArticleHref,
  injectHeadingIdsToHtml,
  paginatePosts,
  queryBlogPosts,
  toggleBookmarkSlug,
  type ArticlePostData,
} from "./posts";

const FIXTURE_POSTS: ArticlePostData[] = [
  {
    slug: "calm-reading-guide",
    featured: true,
    popular: true,
    views: 120,
    publishedAt: "2026-12-12",
    readMinutes: 6,
    primaryCategory: "guides",
    topics: ["guides", "wellbeing"],
    tagSlugs: ["privacy", "labels"],
    tags: { en: ["Privacy", "Labels"], bn: ["গোপনীয়তা", "লেবেল"] },
    author: {
      name: { en: "Editorial Team", bn: "সম্পাদনা দল" },
      role: { en: "Editor", bn: "সম্পাদক" },
    },
    breadcrumbCategory: { en: "Guides", bn: "গাইড" },
    breadcrumbTitle: { en: "Calm guide", bn: "সহজ গাইড" },
    eyebrow: { en: "Guides · 6 min read", bn: "গাইড · ৬ মিনিট পাঠ" },
    title: { en: "Calm reading guide", bn: "সহজ পাঠের গাইড" },
    dek: { en: "Clear everyday notes.", bn: "দৈনন্দিন স্পষ্ট নির্দেশনা।" },
    meta: { en: "Editorial Team · 12 December 2026", bn: "সম্পাদনা দল · ১২ ডিসেম্বর ২০২৬" },
    cardMeta: { en: "GUIDES · 6 MIN", bn: "গাইড · ৬ মিনিট" },
    cardSummary: { en: "Clear everyday notes.", bn: "দৈনন্দিন স্পষ্ট নির্দেশনা।" },
    htmlContent: {
      en: '<p>Intro</p><h2>Start calmly</h2><p>Body</p><h2>Start calmly</h2><h2 id="custom-end">Next steps</h2>',
      bn: "<p>ভূমিকা</p><h2>শান্তভাবে শুরু করুন</h2><p>বিস্তারিত</p><h2>পরবর্তী ধাপ</h2>",
    },
    blocks: [],
  },
  {
    slug: "everyday-comfort",
    popular: false,
    views: 15,
    publishedAt: "2026-11-04",
    readMinutes: 4,
    primaryCategory: "wellbeing",
    topics: ["wellbeing"],
    tagSlugs: ["comfort"],
    tags: { en: ["Comfort"], bn: ["স্বস্তি"] },
    author: {
      name: { en: "Nadia Karim", bn: "নাদিয়া করিম" },
      role: { en: "Advisor", bn: "উপদেষ্টা" },
    },
    breadcrumbCategory: { en: "Wellbeing", bn: "সুস্থতা" },
    breadcrumbTitle: { en: "Everyday comfort", bn: "দৈনন্দিন স্বস্তি" },
    eyebrow: { en: "Wellbeing · 4 min read", bn: "সুস্থতা · ৪ মিনিট পাঠ" },
    title: { en: "Everyday comfort", bn: "দৈনন্দিন স্বস্তি" },
    dek: { en: "Gentle daily habits.", bn: "কোমল দৈনন্দিন অভ্যাস।" },
    meta: { en: "Nadia Karim · 4 November 2026", bn: "নাদিয়া করিম · ৪ নভেম্বর ২০২৬" },
    cardMeta: { en: "WELLBEING · 4 MIN", bn: "সুস্থতা · ৪ মিনিট" },
    cardSummary: { en: "Gentle daily habits.", bn: "কোমল দৈনন্দিন অভ্যাস।" },
    blocks: [
      {
        type: "h2",
        id: "daily-pace",
        text: { en: "Daily pace", bn: "দৈনন্দিন গতি" },
        tocLabel: { en: "Daily pace", bn: "দৈনন্দিন গতি" },
      },
    ],
  },
];

// Verify HTML h2 TOC extraction matches injected IDs and preserves custom IDs
test("extractTocItems and injectHeadingIdsToHtml produce matching ids", () => {
  const post = FIXTURE_POSTS[0];
  const enToc = extractTocItems(post, "en");
  assert.deepEqual(enToc, [
    { id: "start-calmly", label: "Start calmly" },
    { id: "start-calmly-2", label: "Start calmly" },
    { id: "custom-end", label: "Next steps" },
  ]);

  const injectedEn = injectHeadingIdsToHtml(post.htmlContent?.en ?? "");
  assert.ok(injectedEn.includes('<h2 id="start-calmly">Start calmly</h2>'));
  assert.ok(injectedEn.includes('<h2 id="start-calmly-2">Start calmly</h2>'));
  assert.ok(injectedEn.includes('<h2 id="custom-end">Next steps</h2>'));

  const bnToc = extractTocItems(post, "bn");
  assert.equal(bnToc.length, 2);
  const injectedBn = injectHeadingIdsToHtml(post.htmlContent?.bn ?? "");
  assert.ok(injectedBn.includes(`id="${bnToc[0].id}"`));
  assert.ok(injectedBn.includes(`id="${bnToc[1].id}"`));
});

// Verify block-based TOC extraction still works cleanly when htmlContent is absent
test("extractTocItems falls back to structured blocks", () => {
  const toc = extractTocItems(FIXTURE_POSTS[1], "en");
  assert.deepEqual(toc, [{ id: "daily-pace", label: "Daily pace" }]);
});

// Verify date and month formatting in English and Bangla
test("formatPublishedDate and formatMonthKeyLabel support ISO timestamps", () => {
  assert.equal(formatPublishedDate("2026-12-12T10:30:00Z", "en"), "12 December 2026");
  assert.equal(formatPublishedDate("2026-12-12", "bn"), "১২ ডিসেম্বর ২০২৬");
  assert.equal(formatMonthKeyLabel("2026-12", "en"), "December 2026");
  assert.equal(formatMonthKeyLabel("2026-12", "bn"), "ডিসেম্বর ২০২৬");
});

// Verify query filtering, sorting, counts, pagination, bookmarks, and share URLs
test("queryBlogPosts, paginatePosts, counts, bookmarks, and share helpers work", () => {
  const byTag = queryBlogPosts(FIXTURE_POSTS, { tagSlug: "privacy" });
  assert.equal(byTag.length, 1);
  assert.equal(byTag[0].slug, "calm-reading-guide");

  const searchBn = queryBlogPosts(FIXTURE_POSTS, { query: "স্বস্তি", language: "bn" });
  assert.equal(searchBn.length, 1);
  assert.equal(searchBn[0].slug, "everyday-comfort");

  const shortest = queryBlogPosts(FIXTURE_POSTS, { sort: "shortest" });
  assert.equal(shortest[0].slug, "everyday-comfort");

  const popular = queryBlogPosts(FIXTURE_POSTS, { sort: "popular" });
  assert.equal(popular[0].slug, "calm-reading-guide");

  const page1 = paginatePosts(FIXTURE_POSTS, 1, 1);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.items.length, 1);
  const clamped = paginatePosts(FIXTURE_POSTS, 99, 1);
  assert.equal(clamped.page, 2);

  const counts = countPostsByTopic(FIXTURE_POSTS);
  assert.equal(counts.all, 2);
  assert.equal(counts.wellbeing, 2);
  assert.equal(counts.guides, 1);

  const saved = toggleBookmarkSlug([], "calm-reading-guide");
  assert.deepEqual(saved, ["calm-reading-guide"]);
  assert.deepEqual(toggleBookmarkSlug(saved, "calm-reading-guide"), []);

  assert.equal(getArticleHref(FIXTURE_POSTS[0]), "/blog/calm-reading-guide");
  assert.ok(
    buildWhatsAppShareUrl("Title", "https://surokkha.store").startsWith(
      "https://wa.me/?text="
    )
  );
});
