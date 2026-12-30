import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SITE_EMAIL,
  JOURNAL_COPY,
  TRUST_ITEMS,
  getTrustItemsFromConfig,
  mergeJournalCopy,
  normalizeLanguage,
  validateNewsletterEmail,
} from "./journal";
import type { SiteConfigData } from "./api";

const SAMPLE_CONFIG: SiteConfigData = {
  name: "Acme Care",
  domain: "acmecare.test",
  slug: "acm",
  branding: {
    primaryLogo: "/uploads/logo.png",
    darkLogo: "/uploads/logo-dark.png",
    invoiceLogo: "",
    favicon: "/uploads/fav.png",
  },
  contact: {
    email: "desk@acmecare.test",
    phone: "+8801700000000",
    whatsappNumber: "8801700000000",
    whatsappDefaultMessage: "Hello",
    address: "Dhaka",
    facebookUrl: "https://facebook.com/acme",
    instagramUrl: "https://instagram.com/acme",
  },
  theme: {
    colors: { primary: "#e11d48" },
    fontSans: "",
    fontDisplay: "",
    themeColor: "#110d0f",
  },
  cms: {
    announcement: "New editions every week",
    promoMessages: [],
    headerPromos: [],
    copyright: "© 2026 Acme Care",
    copyrightBn: "© ২০২৬ অ্যাকমি কেয়ার",
    about: "Calm guides from Acme.",
    aboutBn: "অ্যাকমি থেকে সহজ গাইড।",
    journal: {
      heroHeading: "Unused",
      heroEyebrow: "Acme Journal",
      heroEyebrowBn: "অ্যাকমি জার্নাল",
      trustItems: [
        {
          id: "reviewed",
          title: "Reviewed calmly",
          titleBn: "যত্নে যাচাইকৃত",
          description: "Evidence-aware notes.",
          descriptionBn: "তথ্যনির্ভর লেখা।",
        },
      ],
    },
  },
  slides: [],
  seo: {},
};

// Verify supported language preferences and default fallback behavior
test("normalizeLanguage defaults safely to en and recognizes bn", () => {
  assert.equal(normalizeLanguage("bn"), "bn");
  assert.equal(normalizeLanguage("en"), "en");
  assert.equal(normalizeLanguage("fr"), "en");
  assert.equal(normalizeLanguage(null), "en");
});

// Verify newsletter email validation rejects invalid entries
test("validateNewsletterEmail rejects empty and malformed emails", () => {
  const empty = validateNewsletterEmail("   ");
  assert.equal(empty.valid, false);
  assert.equal(empty.errorKey, "emailErrorEmpty");

  const missingDomain = validateNewsletterEmail("reader@");
  assert.equal(missingDomain.valid, false);
  assert.equal(missingDomain.errorKey, "emailErrorInvalid");

  const missingAt = validateNewsletterEmail("reader.surokkha.store");
  assert.equal(missingAt.valid, false);
  assert.equal(missingAt.errorKey, "emailErrorInvalid");
});

// Verify newsletter email validation accepts and normalizes valid addresses
test("validateNewsletterEmail accepts and normalizes valid emails", () => {
  const result = validateNewsletterEmail("  Reader@Surokkha.Store ");
  assert.equal(result.valid, true);
  assert.equal(result.errorKey, null);
  assert.equal(result.normalizedEmail, "reader@surokkha.store");
});

// Verify fallback bilingual UI copy uses hello@surokkha.store and has no legacy emails
test("JOURNAL_COPY provides en and bn copy with current fallback email", () => {
  assert.ok(JOURNAL_COPY.en.heroTitleAccent);
  assert.ok(JOURNAL_COPY.bn.heroTitleAccent);
  assert.equal(DEFAULT_SITE_EMAIL, "hello@surokkha.store");
  assert.ok(JOURNAL_COPY.en.contactBody[0].includes("hello@surokkha.store"));
  assert.ok(JOURNAL_COPY.bn.contactBody[0].includes("hello@surokkha.store"));
});

// Verify siteConfig CMS fields merge cleanly over fallback journal copy
test("mergeJournalCopy overlays siteConfig name, copyright, email, and cms.journal", () => {
  const enCopy = mergeJournalCopy("en", SAMPLE_CONFIG);
  assert.equal(enCopy.heroEyebrow, "Acme Journal");
  assert.equal(enCopy.footerCopyright, "© 2026 Acme Care");
  assert.ok(enCopy.contactBody[0].includes("desk@acmecare.test"));

  const bnCopy = mergeJournalCopy("bn", SAMPLE_CONFIG);
  assert.equal(bnCopy.heroEyebrow, "অ্যাকমি জার্নাল");
  assert.equal(bnCopy.footerCopyright, "© ২০২৬ অ্যাকমি কেয়ার");
});

// Verify trust items fall back cleanly and accept CMS overrides
test("getTrustItemsFromConfig returns CMS trust items or fallback", () => {
  assert.equal(getTrustItemsFromConfig(null).length, TRUST_ITEMS.length);
  const custom = getTrustItemsFromConfig(SAMPLE_CONFIG);
  assert.equal(custom.length, 1);
  assert.equal(custom[0].title.en, "Reviewed calmly");
  assert.equal(custom[0].title.bn, "যত্নে যাচাইকৃত");
});
