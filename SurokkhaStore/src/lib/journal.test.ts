import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES,
  FEATURED_ARTICLE,
  JOURNAL_ARTICLES,
  JOURNAL_COPY,
  filterArticlesByCategory,
  normalizeLanguage,
  validateNewsletterEmail,
} from "./journal";

// Verify supported language preferences and the default.
test("normalizeLanguage defaults safely to en and recognizes bn", () => {
  assert.equal(normalizeLanguage("bn"), "bn");
  assert.equal(normalizeLanguage("en"), "en");
  assert.equal(normalizeLanguage("fr"), "en");
  assert.equal(normalizeLanguage(null), "en");
});

test("all category returns all three default journal cards", () => {
  const result = filterArticlesByCategory(JOURNAL_ARTICLES, "all");
  assert.equal(result.length, 3);
  assert.equal(result[0].title.en, "What privacy-first care should feel like");
  assert.equal(result[1].title.en, "A simple guide to reading product labels");
  assert.equal(result[2].title.en, "Questions that make conversations easier");
});

test("every category pill returns at least one matching article", () => {
  for (const category of CATEGORIES) {
    const matches = filterArticlesByCategory(JOURNAL_ARTICLES, category.id);
    assert.ok(
      matches.length >= 1,
      `Expected category "${category.id}" to match at least one article`
    );
  }
});

test("filtering by relationships returns only relationship articles", () => {
  const matches = filterArticlesByCategory(JOURNAL_ARTICLES, "relationships");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].id, "conversations-easier");
});

test("validateNewsletterEmail rejects empty and malformed emails", () => {
  const empty = validateNewsletterEmail("   ");
  assert.equal(empty.valid, false);
  assert.equal(empty.errorKey, "emailErrorEmpty");

  const missingDomain = validateNewsletterEmail("reader@");
  assert.equal(missingDomain.valid, false);
  assert.equal(missingDomain.errorKey, "emailErrorInvalid");

  const missingAt = validateNewsletterEmail("reader.surokkha.care");
  assert.equal(missingAt.valid, false);
  assert.equal(missingAt.errorKey, "emailErrorInvalid");
});

test("validateNewsletterEmail accepts and normalizes valid emails", () => {
  const result = validateNewsletterEmail("  Reader@Surokkha.Care ");
  assert.equal(result.valid, true);
  assert.equal(result.errorKey, null);
  assert.equal(result.normalizedEmail, "reader@surokkha.care");
});

test("both en and bn localizations exist for featured and grid articles", () => {
  assert.ok(JOURNAL_COPY.en.heroTitleAccent);
  assert.ok(JOURNAL_COPY.bn.heroTitleAccent);
  assert.ok(FEATURED_ARTICLE.body.en.length >= 3);
  assert.ok(FEATURED_ARTICLE.body.bn.length >= 3);
  for (const article of JOURNAL_ARTICLES) {
    assert.ok(article.title.en.length > 0);
    assert.ok(article.title.bn.length > 0);
    assert.ok(article.body.en.length >= 3);
    assert.ok(article.body.bn.length >= 3);
  }
});
