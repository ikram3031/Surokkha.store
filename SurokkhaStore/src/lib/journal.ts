import type { SiteConfigData } from "./api";

export type Language = "en" | "bn";

export const DEFAULT_SITE_EMAIL = "hello@surokkha.store";

export const DEFAULT_LOGO_SRC =
  "/assets/aistudio/surokkha_dark_4000w_a0299ea3.png";

export const SUROKKHA_LOGO_SRC = DEFAULT_LOGO_SRC;

// Falls back to English for an unsupported or missing language preference
export const normalizeLanguage = (value: unknown): Language =>
  value === "bn" ? "bn" : "en";

export interface TrustItem {
  id: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
}

export interface JournalCopy {
  brandTagline: string;
  brandAriaLabel: string;
  navAriaLabel: string;
  navLatest: string;
  navGuides: string;
  navAbout: string;
  languageLabel: string;
  navCta: string;
  heroEyebrow: string;
  heroTitleBefore: string;
  heroTitleAccent: string;
  heroTitleAfter: string;
  heroCopy: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroNoteLead: string;
  heroNoteTail: string;
  heroArtworkAriaLabel: string;
  heroLabelEyebrow: string;
  heroLabelTitle: string;
  trustAriaLabel: string;
  featuredEyebrow: string;
  featuredHeading: string;
  featuredIntro: string;
  viewAllLink: string;
  browseEyebrow: string;
  browseHeading: string;
  categoriesAriaLabel: string;
  allCategoriesLabel: string;
  newsletterEyebrow: string;
  newsletterHeading: string;
  newsletterCopy: string;
  emailLabel: string;
  emailPlaceholder: string;
  subscribeCta: string;
  subscribedHeading: string;
  subscribedCopy: string;
  subscribeAnother: string;
  emailErrorEmpty: string;
  emailErrorInvalid: string;
  footerCopyright: string;
  footerPrivacy: string;
  footerContact: string;
  footerTop: string;
  closeLabel: string;
  takeawaysHeading: string;
  privacyTitle: string;
  privacyBody: string[];
  contactTitle: string;
  contactBody: string[];
  emptyPostsHeading: string;
  emptyPostsBody: string;
}

export const JOURNAL_COPY: Record<Language, JournalCopy> = {
  en: {
    brandTagline: "The journal",
    brandAriaLabel: "Surokkha journal home",
    navAriaLabel: "Primary navigation",
    navLatest: "Latest",
    navGuides: "Guides",
    navAbout: "About",
    languageLabel: "Language",
    navCta: "Get updates",
    heroEyebrow: "The Surokkha journal",
    heroTitleBefore: "Wellbeing, ",
    heroTitleAccent: "explained",
    heroTitleAfter: " with care.",
    heroCopy:
      "Practical, private and reassuring guidance for the questions people do not always ask out loud.",
    heroPrimaryCta: "Read the latest",
    heroSecondaryCta: "Explore guides",
    heroNoteLead: "✓ Calm, evidence-led reading",
    heroNoteTail: " · No judgement, no noise",
    heroArtworkAriaLabel: "Featured journal artwork",
    heroLabelEyebrow: "Featured this week",
    heroLabelTitle: "Small steps. Better conversations.",
    trustAriaLabel: "Surokkha promises",
    featuredEyebrow: "Read first",
    featuredHeading: "Featured from the journal",
    featuredIntro:
      "A thoughtful starting point for making more informed, comfortable decisions.",
    viewAllLink: "View all articles →",
    browseEyebrow: "Browse by topic",
    browseHeading: "Find what you need",
    categoriesAriaLabel: "Article categories",
    allCategoriesLabel: "All stories",
    newsletterEyebrow: "A quieter inbox",
    newsletterHeading: "Useful notes, occasionally.",
    newsletterCopy:
      "Get new guides and considered advice from Surokkha. No spam, no pressure—just something useful when it is ready.",
    emailLabel: "Email address",
    emailPlaceholder: "Your email address",
    subscribeCta: "Subscribe",
    subscribedHeading: "You are on the list.",
    subscribedCopy:
      "We will only write when a thoughtful new guide is ready for you.",
    subscribeAnother: "Use another email",
    emailErrorEmpty: "Please enter your email address.",
    emailErrorInvalid: "Please enter a valid email address.",
    footerCopyright: "© 2026 Surokkha. Care, with clarity.",
    footerPrivacy: "Privacy",
    footerContact: "Contact",
    footerTop: "Back to top ↑",
    closeLabel: "Close dialog",
    takeawaysHeading: "Key notes to keep",
    privacyTitle: "Privacy, by design",
    privacyBody: [
      "Reading about personal wellbeing should feel quiet and completely yours. The Surokkha journal is designed without intrusive trackers or noisy pop-ups.",
      "If you choose to join our occasional newsletter, your address is kept strictly for sending new journal editions—never sold, shared, or used for third-party advertising.",
    ],
    contactTitle: "Reach the editorial desk",
    contactBody: [
      `Have a question you would like us to explore calmly in a future guide? Write to our editorial team at ${DEFAULT_SITE_EMAIL}.`,
      "We read every note privately and use reader questions to shape clear, evidence-led guides.",
    ],
    emptyPostsHeading: "New guides are on the way.",
    emptyPostsBody:
      "We are preparing fresh editorial guides for this topic. Check back shortly or browse the full archive.",
  },
  bn: {
    brandTagline: "দ্য জার্নাল",
    brandAriaLabel: "সুরক্ষা জার্নাল হোম",
    navAriaLabel: "মূল নেভিগেশন",
    navLatest: "সাম্প্রতিক",
    navGuides: "গাইড",
    navAbout: "আমাদের সম্পর্কে",
    languageLabel: "ভাষা",
    navCta: "আপডেট নিন",
    heroEyebrow: "সুরক্ষা জার্নাল",
    heroTitleBefore: "সুস্থতার ",
    heroTitleAccent: "সহজ ব্যাখ্যা",
    heroTitleAfter: " যত্নের সাথে।",
    heroCopy:
      "যে প্রশ্নগুলো মানুষ সবসময় প্রকাশ্যে করতে চায় না, তার জন্য বাস্তবসম্মত, ব্যক্তিগত ও আশ্বস্তকারী নির্দেশনা।",
    heroPrimaryCta: "সর্বশেষ পড়ুন",
    heroSecondaryCta: "গাইড দেখুন",
    heroNoteLead: "✓ শান্ত, তথ্যনির্ভর পাঠ",
    heroNoteTail: " · কোনো বিচার নয়, কোনো অপ্রয়োজনীয় কোলাহল নয়",
    heroArtworkAriaLabel: "ফিচার্ড জার্নাল আর্টওয়ার্ক",
    heroLabelEyebrow: "এই সপ্তাহের বিশেষ পাঠ",
    heroLabelTitle: "ছোট পদক্ষেপ। আরও স্বচ্ছন্দ কথোপকথন।",
    trustAriaLabel: "সুরক্ষার অঙ্গীকার",
    featuredEyebrow: "প্রথমে পড়ুন",
    featuredHeading: "জার্নালের নির্বাচিত লেখা",
    featuredIntro:
      "আরও সচেতন ও স্বস্তিদায়ক সিদ্ধান্ত নেওয়ার জন্য একটি যত্নশীল সূচনা।",
    viewAllLink: "সব লেখা দেখুন →",
    browseEyebrow: "বিষয় অনুযায়ী খুঁজুন",
    browseHeading: "আপনার প্রয়োজনীয় লেখা",
    categoriesAriaLabel: "লেখার বিভাগসমূহ",
    allCategoriesLabel: "সব লেখা",
    newsletterEyebrow: "একটি শান্ত ইনবক্স",
    newsletterHeading: "মাঝে মাঝে প্রয়োজনীয় কিছু নোট।",
    newsletterCopy:
      "সুরক্ষার নতুন গাইড ও ভাবনাচিন্তা করা পরামর্শ পান। কোনো স্প্যাম বা চাপ নয়—যখন সত্যিই দরকারি কিছু প্রস্তুত হবে, তখনই।",
    emailLabel: "ইমেইল ঠিকানা",
    emailPlaceholder: "আপনার ইমেইল ঠিকানা",
    subscribeCta: "সাবস্ক্রাইব",
    subscribedHeading: "আপনার ইমেইল যুক্ত হয়েছে।",
    subscribedCopy:
      "নতুন কোনো যত্নশীল গাইড প্রস্তুত হলেই কেবল আমরা আপনাকে জানাব।",
    subscribeAnother: "অন্য ইমেইল দিন",
    emailErrorEmpty: "অনুগ্রহ করে আপনার ইমেইল ঠিকানা লিখুন।",
    emailErrorInvalid: "অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।",
    footerCopyright: "© ২০২৬ সুরক্ষা। স্পষ্টতা ও যত্নের সাথে।",
    footerPrivacy: "গোপনীয়তা",
    footerContact: "যোগাযোগ",
    footerTop: "উপরে ফিরে যান ↑",
    closeLabel: "বন্ধ করুন",
    takeawaysHeading: "মনে রাখার মূল কথা",
    privacyTitle: "স্বভাবতই গোপনীয়তা",
    privacyBody: [
      "ব্যক্তিগত সুস্থতা সম্পর্কে পড়াশোনা হওয়া উচিত শান্ত ও সম্পূর্ণ আপনার নিজের। সুরক্ষা জার্নালে কোনো বিরক্তিকর ট্র্যাকার বা অপ্রয়োজনীয় পপ-আপ নেই।",
      "আপনি যদি আমাদের নিউজলেটারে যুক্ত হন, তবে আপনার ইমেইল কেবল নতুন লেখা পাঠানোর জন্যই সংরক্ষিত থাকবে—কখনোই তৃতীয় পক্ষের সাথে শেয়ার করা হবে না।",
    ],
    contactTitle: "সম্পাদকীয় দলের সাথে যোগাযোগ",
    contactBody: [
      `ভবিষ্যতের কোনো গাইডে আপনি কোন প্রশ্নটির শান্ত ও তথ্যনির্ভর উত্তর পেতে চান? আমাদের লিখুন ${DEFAULT_SITE_EMAIL} ঠিকানায়।`,
      "আমরা প্রতিটি বার্তা গোপনীয়তার সাথে পড়ি এবং পাঠকদের প্রশ্ন থেকেই আমাদের গাইড তৈরি করি।",
    ],
    emptyPostsHeading: "নতুন গাইড আসছে।",
    emptyPostsBody:
      "এই বিষয়ের ওপর নতুন লেখা প্রস্তুত হচ্ছে। কিছুক্ষণ পর আবার দেখুন অথবা সম্পূর্ণ আর্কাইভ ঘুরে দেখুন।",
  },
};

export const TRUST_ITEMS: TrustItem[] = [
  {
    id: "private",
    title: {
      en: "Private by design",
      bn: "গঠনেই গোপনীয়তা",
    },
    description: {
      en: "Respectful guidance for personal questions.",
      bn: "ব্যক্তিগত প্রশ্নের জন্য সম্মানজনক নির্দেশনা।",
    },
  },
  {
    id: "useful",
    title: {
      en: "Useful, not overwhelming",
      bn: "কার্যকর, ভারী নয়",
    },
    description: {
      en: "Clear answers in a few considered minutes.",
      bn: "কয়েক মিনিটের সহজ পাঠেই পরিষ্কার উত্তর।",
    },
  },
  {
    id: "real-life",
    title: {
      en: "Made for real life",
      bn: "বাস্তব জীবনের জন্য",
    },
    description: {
      en: "Practical context you can actually use.",
      bn: "এমন বাস্তব প্রেক্ষাপট যা আপনি সত্যিই কাজে লাগাতে পারবেন।",
    },
  },
];

// Reads a non-empty string override from a dynamic CMS object
const readCmsText = (
  source: Record<string, unknown> | undefined,
  key: string,
  language: Language
): string => {
  if (!source) return "";
  const localizedBlock = source[language];
  if (localizedBlock && typeof localizedBlock === "object") {
    const nested = (localizedBlock as Record<string, unknown>)[key];
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }
  if (language === "bn") {
    const bnFlat = source[`${key}Bn`];
    if (typeof bnFlat === "string" && bnFlat.trim()) return bnFlat.trim();
  }
  const direct = source[key];
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  if (direct && typeof direct === "object") {
    const langVal = (direct as Record<string, unknown>)[language];
    if (typeof langVal === "string" && langVal.trim()) return langVal.trim();
    const enVal = (direct as Record<string, unknown>).en;
    if (typeof enVal === "string" && enVal.trim()) return enVal.trim();
  }
  return "";
};

// Merges dynamic siteConfig branding, contact, and CMS journal fields over fallback copy
export const mergeJournalCopy = (
  language: Language,
  siteConfig?: SiteConfigData | null
): JournalCopy => {
  const base = JOURNAL_COPY[language];
  if (!siteConfig) return base;

  const brandName = siteConfig.name?.trim();
  const contactEmail = siteConfig.contact?.email?.trim() || DEFAULT_SITE_EMAIL;
  const journalCms = siteConfig.cms?.journal;
  const pick = (key: keyof JournalCopy): string =>
    readCmsText(journalCms, key, language) || String(base[key]);

  const copyrightOverride =
    language === "bn"
      ? siteConfig.cms?.copyrightBn?.trim() || siteConfig.cms?.copyright?.trim()
      : siteConfig.cms?.copyright?.trim();

  const resolvedCopyright =
    copyrightOverride ||
    readCmsText(journalCms, "footerCopyright", language) ||
    (brandName
      ? language === "bn"
        ? `© ২০২৬ ${brandName}।`
        : `© 2026 ${brandName}. Care, with clarity.`
      : base.footerCopyright);

  const contactBody = base.contactBody.map((line) =>
    line.replaceAll(DEFAULT_SITE_EMAIL, contactEmail)
  );

  return {
    ...base,
    brandTagline: pick("brandTagline"),
    brandAriaLabel:
      readCmsText(journalCms, "brandAriaLabel", language) ||
      (brandName ? `${brandName} home` : base.brandAriaLabel),
    heroEyebrow:
      readCmsText(journalCms, "heroEyebrow", language) ||
      (brandName ? brandName : base.heroEyebrow),
    heroTitleBefore: pick("heroTitleBefore"),
    heroTitleAccent: pick("heroTitleAccent"),
    heroTitleAfter: pick("heroTitleAfter"),
    heroCopy: pick("heroCopy"),
    heroPrimaryCta: pick("heroPrimaryCta"),
    heroSecondaryCta: pick("heroSecondaryCta"),
    heroNoteLead: pick("heroNoteLead"),
    heroNoteTail: pick("heroNoteTail"),
    heroLabelEyebrow: pick("heroLabelEyebrow"),
    heroLabelTitle: pick("heroLabelTitle"),
    trustAriaLabel:
      readCmsText(journalCms, "trustAriaLabel", language) ||
      (brandName ? `${brandName} promises` : base.trustAriaLabel),
    featuredEyebrow: pick("featuredEyebrow"),
    featuredHeading: pick("featuredHeading"),
    featuredIntro: pick("featuredIntro"),
    viewAllLink: pick("viewAllLink"),
    browseEyebrow: pick("browseEyebrow"),
    browseHeading: pick("browseHeading"),
    allCategoriesLabel: pick("allCategoriesLabel"),
    newsletterEyebrow: pick("newsletterEyebrow"),
    newsletterHeading: pick("newsletterHeading"),
    newsletterCopy: pick("newsletterCopy"),
    emailPlaceholder: pick("emailPlaceholder"),
    subscribeCta: pick("subscribeCta"),
    subscribedHeading: pick("subscribedHeading"),
    subscribedCopy: pick("subscribedCopy"),
    footerCopyright: resolvedCopyright,
    contactBody,
  };
};

// Resolves trust highlight cards from siteConfig CMS with clean bilingual fallback
export const getTrustItemsFromConfig = (
  siteConfig?: SiteConfigData | null
): TrustItem[] => {
  const rawItems = siteConfig?.cms?.journal?.trustItems;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return TRUST_ITEMS;
  }

  const mapped = rawItems
    .map((entry, idx) => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Record<string, unknown>;
      const titleEn =
        typeof obj.title === "string"
          ? obj.title.trim()
          : typeof (obj.title as Record<string, unknown>)?.en === "string"
            ? String((obj.title as Record<string, unknown>).en).trim()
            : "";
      const titleBn =
        typeof obj.titleBn === "string" && obj.titleBn.trim()
          ? obj.titleBn.trim()
          : typeof (obj.title as Record<string, unknown>)?.bn === "string"
            ? String((obj.title as Record<string, unknown>).bn).trim()
            : titleEn;
      const descEn =
        typeof obj.description === "string"
          ? obj.description.trim()
          : typeof (obj.description as Record<string, unknown>)?.en === "string"
            ? String((obj.description as Record<string, unknown>).en).trim()
            : "";
      const descBn =
        typeof obj.descriptionBn === "string" && obj.descriptionBn.trim()
          ? obj.descriptionBn.trim()
          : typeof (obj.description as Record<string, unknown>)?.bn === "string"
            ? String((obj.description as Record<string, unknown>).bn).trim()
            : descEn;
      if (!titleEn && !descEn) return null;
      return {
        id: String(obj.id || `trust-${idx + 1}`),
        title: { en: titleEn, bn: titleBn || titleEn },
        description: { en: descEn, bn: descBn || descEn },
      };
    })
    .filter((item): item is TrustItem => Boolean(item));

  return mapped.length > 0 ? mapped : TRUST_ITEMS;
};

export interface EmailValidationResult {
  valid: boolean;
  normalizedEmail: string;
  errorKey: "emailErrorEmpty" | "emailErrorInvalid" | null;
}

// Validates and normalizes newsletter email input
export const validateNewsletterEmail = (
  rawEmail: string
): EmailValidationResult => {
  const normalizedEmail = rawEmail.trim();
  if (!normalizedEmail) {
    return {
      valid: false,
      normalizedEmail: "",
      errorKey: "emailErrorEmpty",
    };
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(normalizedEmail)) {
    return {
      valid: false,
      normalizedEmail,
      errorKey: "emailErrorInvalid",
    };
  }
  return {
    valid: true,
    normalizedEmail: normalizedEmail.toLowerCase(),
    errorKey: null,
  };
};
