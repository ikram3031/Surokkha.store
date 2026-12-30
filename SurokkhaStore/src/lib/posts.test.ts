import test from "node:test";
import assert from "node:assert/strict";
import {
  BLOG_POSTS,
  CATEGORY_DEFINITIONS,
  TAG_DEFINITIONS,
  buildWhatsAppShareUrl,
  countPostsByTopic,
  extractTocItems,
  formatPublishedDate,
  getAdjacentPosts,
  getAllCategoriesWithCounts,
  getAllTagsWithCounts,
  getArticleHref,
  getCategoryBySlug,
  getFeaturedPost,
  getMonthlyArchives,
  getPostArtIndex,
  getPostBySlug,
  getRelatedPosts,
  getTagBySlug,
  paginatePosts,
  queryBlogPosts,
  toggleBookmarkSlug,
} from "./posts";

test("catalog ships 12 bilingual articles across 3 months with valid tags and categories", () => {
  assert.equal(BLOG_POSTS.length, 12);
  assert.equal(getFeaturedPost().slug, "better-wellbeing-conversations");

  for (const post of BLOG_POSTS) {
    assert.ok(post.title.en.length > 0);
    assert.ok(post.title.bn.length > 0);
    assert.ok(post.tagSlugs.length >= 2);
    assert.ok(getCategoryBySlug(post.primaryCategory));
    for (const tagSlug of post.tagSlugs) {
      assert.ok(getTagBySlug(tagSlug), `Unknown tag slug: ${tagSlug}`);
    }
    assert.ok(extractTocItems(post, "en").length >= 2);
    assert.ok(extractTocItems(post, "bn").length >= 2);
  }
});

test("categories, tags, and monthly archives compute accurate counts", () => {
  const categories = getAllCategoriesWithCounts(BLOG_POSTS);
  assert.equal(categories.length, CATEGORY_DEFINITIONS.length);
  for (const category of categories) {
    assert.ok(category.count >= 3, `Expected category ${category.slug} >= 3`);
  }

  const tags = getAllTagsWithCounts(BLOG_POSTS);
  assert.equal(tags.length, TAG_DEFINITIONS.length);
  assert.ok(tags[0].count >= tags[tags.length - 1].count);

  const months = getMonthlyArchives(BLOG_POSTS);
  assert.equal(months.length, 3);
  assert.deepEqual(
    months.map((m) => m.key),
    ["2026-12", "2026-11", "2026-10"]
  );
  assert.equal(months[0].label.en, "December 2026");
  assert.equal(months[0].label.bn, "ডিসেম্বর ২০২৬");
  assert.equal(
    months.reduce((sum, item) => sum + item.count, 0),
    BLOG_POSTS.length
  );
});

test("queryBlogPosts supports topic, tagSlug, monthKey, bilingual query, and sort", () => {
  const byTag = queryBlogPosts(BLOG_POSTS, { tagSlug: "privacy" });
  assert.ok(byTag.length >= 3);
  assert.ok(byTag.every((post) => post.tagSlugs.includes("privacy")));

  const byMonth = queryBlogPosts(BLOG_POSTS, { monthKey: "2026-12" });
  assert.equal(byMonth.length, 3);
  assert.ok(byMonth.every((post) => post.publishedAt.startsWith("2026-12")));

  const searchBn = queryBlogPosts(BLOG_POSTS, { query: "লেবেল", language: "bn" });
  assert.ok(searchBn.length >= 1);
  assert.ok(
    searchBn.some((post) => post.slug === "simple-guide-to-reading-product-labels")
  );

  const shortest = queryBlogPosts(BLOG_POSTS, { sort: "shortest" });
  assert.ok(shortest[0].readMinutes <= shortest[shortest.length - 1].readMinutes);

  const popular = queryBlogPosts(BLOG_POSTS, { sort: "popular" });
  assert.equal(popular[0].popular, true);
  assert.equal(formatPublishedDate("2026-12-12", "en"), "12 December 2026");
  assert.equal(formatPublishedDate("2026-12-12", "bn"), "১২ ডিসেম্বর ২০২৬");
  assert.equal(getPostArtIndex("better-wellbeing-conversations"), 0);
});

test("paginatePosts slices pages accurately and clamps bounds", () => {
  const page1 = paginatePosts(BLOG_POSTS, 1, 6);
  assert.equal(page1.page, 1);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.items.length, 6);

  const page2 = paginatePosts(BLOG_POSTS, 2, 6);
  assert.equal(page2.page, 2);
  assert.equal(page2.items.length, 6);
  assert.notEqual(page1.items[0].slug, page2.items[0].slug);

  const clamped = paginatePosts(BLOG_POSTS, 99, 6);
  assert.equal(clamped.page, 2);
});

test("post lookup, adjacent links, topic counts, bookmarks, and share URLs work", () => {
  const post = getPostBySlug("better-wellbeing-conversations");
  assert.ok(post);
  assert.equal(getRelatedPosts(post.slug).length, 3);

  const adj = getAdjacentPosts(BLOG_POSTS[1].slug);
  assert.equal(adj.previous?.slug, BLOG_POSTS[0].slug);
  assert.equal(adj.next?.slug, BLOG_POSTS[2].slug);

  const topicCounts = countPostsByTopic(BLOG_POSTS);
  assert.equal(topicCounts.all, 12);

  const saved = toggleBookmarkSlug([], post.slug);
  assert.deepEqual(saved, [post.slug]);
  assert.deepEqual(toggleBookmarkSlug(saved, post.slug), []);

  assert.equal(getArticleHref(post), "/blog/better-wellbeing-conversations");
  assert.ok(
    buildWhatsAppShareUrl("Title", "https://surokkha.care").startsWith(
      "https://wa.me/?text="
    )
  );
});
