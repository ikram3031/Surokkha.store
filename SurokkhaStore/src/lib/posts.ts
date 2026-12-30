import type { Language } from "./journal";

export type TopicId =
  | "all"
  | "wellbeing"
  | "relationships"
  | "everyday-care"
  | "guides"
  | "body-health";

export type CategorySlug = Exclude<TopicId, "all">;

export type SortOrder = "newest" | "popular" | "shortest" | "longest";

export type ArticleBlock =
  | { type: "paragraph"; text: Record<Language, string> }
  | {
      type: "callout";
      title: Record<Language, string>;
      text: Record<Language, string>;
    }
  | {
      type: "h2";
      id: string;
      text: Record<Language, string>;
      tocLabel: Record<Language, string>;
    }
  | { type: "h3"; text: Record<Language, string> }
  | { type: "blockquote"; text: Record<Language, string> };

export interface TagRef {
  slug: string;
  label: Record<Language, string>;
}

export interface ArticlePostData {
  slug: string;
  featured?: boolean;
  popular?: boolean;
  publishedAt: string; // ISO YYYY-MM-DD
  readMinutes: number;
  primaryCategory: CategorySlug;
  topics: CategorySlug[];
  tagSlugs: string[];
  tags: Record<Language, string[]>;
  author: {
    name: Record<Language, string>;
    role: Record<Language, string>;
  };
  breadcrumbCategory: Record<Language, string>;
  breadcrumbTitle: Record<Language, string>;
  eyebrow: Record<Language, string>;
  title: Record<Language, string>;
  dek: Record<Language, string>;
  meta: Record<Language, string>;
  cardMeta: Record<Language, string>;
  cardSummary: Record<Language, string>;
  coverImageUrl?: string;
  htmlContent?: Record<Language, string>;
  blocks: ArticleBlock[];
}

export interface CategoryMeta {
  slug: CategorySlug;
  label: Record<Language, string>;
  description: Record<Language, string>;
}

export const CATEGORY_DEFINITIONS: CategoryMeta[] = [
  {
    slug: "guides",
    label: { en: "Guides", bn: "গাইড" },
    description: {
      en: "Step-by-step practical guides for everyday decisions, product labels, and calm conversations.",
      bn: "দৈনন্দিন সিদ্ধান্ত, পণ্যের লেবেল বোঝা এবং স্বস্তিদায়ক কথোপকথনের জন্য ধাপে ধাপে ব্যবহারিক গাইড।",
    },
  },
  {
    slug: "wellbeing",
    label: { en: "Wellbeing", bn: "সুস্থতা" },
    description: {
      en: "Evidence-led essays on privacy-first care, emotional ease, and sustainable personal wellbeing.",
      bn: "গোপনীয়তা-কেন্দ্রিক যত্ন, মানসিক স্বস্তি এবং টেকসই ব্যক্তিগত সুস্থতা নিয়ে তথ্যনির্ভর লেখা।",
    },
  },
  {
    slug: "relationships",
    label: { en: "Relationships", bn: "সম্পর্ক" },
    description: {
      en: "Respectful prompts, boundaries, and shared care habits for honest partnerships.",
      bn: "আন্তরিক সম্পর্কের জন্য সম্মানজনক প্রশ্ন, সুস্থ সীমারেখা এবং পারস্পরিক যত্নের অভ্যাস।",
    },
  },
  {
    slug: "everyday-care",
    label: { en: "Everyday care", bn: "দৈনন্দিন যত্ন" },
    description: {
      en: "Gentle routines, breathable comfort, and quiet daily habits that work in real life.",
      bn: "বাস্তব জীবনের উপযোগী কোমল রুটিন, আরামদায়ক অভ্যাস এবং সহজ দৈনন্দিন যত্ন।",
    },
  },
  {
    slug: "body-health",
    label: { en: "Body & health", bn: "শরীর ও স্বাস্থ্য" },
    description: {
      en: "Clear, reassuring guidance on skin sensitivity, clinic visits, and knowing when to seek care.",
      bn: "সংবেদনশীল ত্বক, চিকিৎসকের পরামর্শ এবং কখন যত্ন নেওয়া প্রয়োজন তা নিয়ে স্পষ্ট ও আশ্বস্তকারী নির্দেশনা।",
    },
  },
];

export const TAG_DEFINITIONS: TagRef[] = [
  { slug: "communication", label: { en: "Communication", bn: "কথোপকথন" } },
  { slug: "privacy", label: { en: "Privacy", bn: "গোপনীয়তা" } },
  { slug: "partner-care", label: { en: "Partner care", bn: "সঙ্গীর যত্ন" } },
  { slug: "trust", label: { en: "Trust", bn: "আস্থা" } },
  { slug: "ingredients", label: { en: "Ingredients", bn: "উপাদান" } },
  { slug: "labels", label: { en: "Labels", bn: "লেবেল" } },
  { slug: "sensitive-skin", label: { en: "Sensitive skin", bn: "সংবেদনশীল ত্বক" } },
  { slug: "listening", label: { en: "Listening", bn: "মনোযোগ দিয়ে শোনা" } },
  { slug: "clinic-visit", label: { en: "Clinic visit", bn: "চিকিৎসকের পরামর্শ" } },
  { slug: "routine", label: { en: "Routine", bn: "রুটিন" } },
  { slug: "boundaries", label: { en: "Boundaries", bn: "সীমারেখা" } },
  { slug: "self-care", label: { en: "Self-care", bn: "নিজের যত্ন" } },
  { slug: "comfort", label: { en: "Comfort", bn: "স্বস্তি" } },
  { slug: "hydration", label: { en: "Hydration", bn: "আর্দ্রতা ও যত্ন" } },
];

const TAG_BY_SLUG = new Map(TAG_DEFINITIONS.map((tag) => [tag.slug, tag]));

function resolveTagLabels(slugs: string[]): Record<Language, string[]> {
  return {
    en: slugs.map((slug) => TAG_BY_SLUG.get(slug)?.label.en ?? slug),
    bn: slugs.map((slug) => TAG_BY_SLUG.get(slug)?.label.bn ?? slug),
  };
}

export interface TopicOption {
  id: TopicId;
  label: Record<Language, string>;
}

export const TOPICS: TopicOption[] = [
  { id: "all", label: { en: "All articles", bn: "সব লেখা" } },
  ...CATEGORY_DEFINITIONS.map((cat) => ({
    id: cat.slug as TopicId,
    label: cat.label,
  })),
];

export interface PostPageCopy {
  breadcrumbHome: string;
  breadcrumbArchive: string;
  breadcrumbAriaLabel: string;
  coverAriaLabel: string;
  tocAriaLabel: string;
  tocHeading: string;
  sharePrompt: string;
  copyLink: string;
  copiedLink: string;
  whatsapp: string;
  saveArticle: string;
  savedArticle: string;
  tagsLabel: string;
  previousArticle: string;
  nextArticle: string;
  keepReading: string;
  viewAllGuides: string;
  footerJournalHome: string;
}

export const POST_PAGE_COPY: Record<Language, PostPageCopy> = {
  en: {
    breadcrumbHome: "Journal",
    breadcrumbArchive: "Archive",
    breadcrumbAriaLabel: "Breadcrumb",
    coverAriaLabel: "Article cover",
    tocAriaLabel: "On this page",
    tocHeading: "On this page",
    sharePrompt: "Share this guide",
    copyLink: "Copy link",
    copiedLink: "Link copied",
    whatsapp: "WhatsApp",
    saveArticle: "Save",
    savedArticle: "Saved",
    tagsLabel: "Tagged in",
    previousArticle: "Previous guide",
    nextArticle: "Next guide",
    keepReading: "Keep reading",
    viewAllGuides: "Browse full archive →",
    footerJournalHome: "Journal home",
  },
  bn: {
    breadcrumbHome: "জার্নাল",
    breadcrumbArchive: "আর্কাইভ",
    breadcrumbAriaLabel: "ব্রেডক্রাম্ব",
    coverAriaLabel: "লেখার প্রচ্ছদ",
    tocAriaLabel: "এই পাতায়",
    tocHeading: "এই পাতায়",
    sharePrompt: "গাইডটি শেয়ার করুন",
    copyLink: "লিংক কপি করুন",
    copiedLink: "লিংক কপি হয়েছে",
    whatsapp: "হোয়াটসঅ্যাপ",
    saveArticle: "সংরক্ষণ করুন",
    savedArticle: "সংরক্ষিত",
    tagsLabel: "ট্যাগসমূহ",
    previousArticle: "পূর্ববর্তী গাইড",
    nextArticle: "পরবর্তী গাইড",
    keepReading: "আরও পড়ুন",
    viewAllGuides: "সম্পূর্ণ আর্কাইভ দেখুন →",
    footerJournalHome: "জার্নাল হোম",
  },
};

export interface BlogNavCopy {
  navHome: string;
  navArchive: string;
  navCategories: string;
  navSaved: string;
  navAsk: string;
  navSubscribe: string;
  searchPlaceholder: string;
  searchLabel: string;
  clearSearch: string;
  sortLabel: string;
  sortNewest: string;
  sortShortest: string;
  sortLongest: string;
  resultsCount: (count: number) => string;
  emptyHeading: string;
  emptyBody: string;
  resetFilters: string;
  readFullGuide: string;
  readStory: string;
  coverStoryEyebrow: string;
  latestDeskEyebrow: string;
  latestDeskHeading: string;
  latestDeskIntro: string;
  archivePageEyebrow: string;
  archivePageHeading: string;
  archivePageIntro: string;
  categoryEyebrow: string;
  tagEyebrow: string;
  tagIntro: (tagLabel: string) => string;
  monthFilterLabel: (monthLabel: string) => string;
  clearMonthFilter: string;
  paginationPrev: string;
  paginationNext: string;
  pageIndicator: (page: number, total: number) => string;
  sidebarSearchHeading: string;
  sidebarCategoriesHeading: string;
  sidebarTagsHeading: string;
  sidebarArchivesHeading: string;
  sidebarPopularHeading: string;
  sidebarAskHeading: string;
  sidebarAskCopy: string;
  sidebarAskCta: string;
  sidebarAllArchives: string;
  viewFullArchive: string;
  savedPageEyebrow: string;
  savedPageHeading: string;
  savedPageIntro: string;
  savedEmptyHeading: string;
  savedEmptyBody: string;
  browseJournalCta: string;
  backToJournal: string;
  removeBookmark: string;
  bookmarkArticle: string;
}

export const BLOG_NAV_COPY: Record<Language, BlogNavCopy> = {
  en: {
    navHome: "Journal",
    navArchive: "Archive",
    navCategories: "Categories",
    navSaved: "Saved",
    navAsk: "Ask privately",
    navSubscribe: "Subscribe",
    searchPlaceholder: "Search articles, categories, or tags…",
    searchLabel: "Search articles",
    clearSearch: "Clear",
    sortLabel: "Sort articles",
    sortNewest: "Newest first",
    sortShortest: "Quickest read",
    sortLongest: "In-depth first",
    resultsCount: (count) =>
      count === 1 ? "1 article" : `${count} articles`,
    emptyHeading: "No matching articles yet.",
    emptyBody:
      "Try a broader keyword, clear your month or topic filter, or ask our confidential guide directly.",
    resetFilters: "Reset filters",
    readFullGuide: "Read full guide",
    readStory: "Read story →",
    coverStoryEyebrow: "Lead guide · Featured edition",
    latestDeskEyebrow: "Latest from the journal",
    latestDeskHeading: "Recent dispatches",
    latestDeskIntro:
      "Calm, evidence-led writing on wellbeing, relationships, and intimate care. Browse by category, tag, or monthly archive.",
    archivePageEyebrow: "Complete editorial archive",
    archivePageHeading: "Journal archive",
    archivePageIntro:
      "Every published guide and essay in the Surokkha journal—filter by category, tag, publication month, or search in English and বাংলা.",
    categoryEyebrow: "Category archive",
    tagEyebrow: "Tag archive",
    tagIntro: (tagLabel) =>
      `All guides and essays tagged with “${tagLabel}” across the Surokkha journal.`,
    monthFilterLabel: (monthLabel) => `Archive: ${monthLabel}`,
    clearMonthFilter: "Show all months",
    paginationPrev: "← Previous",
    paginationNext: "Next →",
    pageIndicator: (page, total) => `Page ${page} of ${total}`,
    sidebarSearchHeading: "Search archive",
    sidebarCategoriesHeading: "Categories",
    sidebarTagsHeading: "Popular tags",
    sidebarArchivesHeading: "Archives by month",
    sidebarPopularHeading: "Most read",
    sidebarAskHeading: "Have a private question?",
    sidebarAskCopy:
      "Ask confidentially in English or বাংলা and receive calm, zero-retention guidance.",
    sidebarAskCta: "Open private Q&A →",
    sidebarAllArchives: "All months",
    viewFullArchive: "Explore full archive →",
    savedPageEyebrow: "Your private reading list",
    savedPageHeading: "Saved articles",
    savedPageIntro:
      "Guides you bookmarked on this device. Stored locally in your browser only—never uploaded or tracked.",
    savedEmptyHeading: "Nothing saved yet.",
    savedEmptyBody:
      "Tap Save on any article to keep a quiet personal reading list right here.",
    browseJournalCta: "Browse archive",
    backToJournal: "← Back to journal",
    removeBookmark: "Remove from saved",
    bookmarkArticle: "Save article",
  },
  bn: {
    navHome: "জার্নাল",
    navArchive: "আর্কাইভ",
    navCategories: "বিভাগসমূহ",
    navSaved: "সংরক্ষিত",
    navAsk: "গোপনে জিজ্ঞাসা",
    navSubscribe: "সাবস্ক্রাইব",
    searchPlaceholder: "লেখা, বিভাগ বা ট্যাগ খুঁজুন…",
    searchLabel: "লেখা খুঁজুন",
    clearSearch: "মুছুন",
    sortLabel: "লেখা সাজান",
    sortNewest: "সর্বশেষ আগে",
    sortShortest: "সংক্ষিপ্ত পাঠ",
    sortLongest: "বিস্তারিত পাঠ",
    resultsCount: (count) => `${count}টি লেখা`,
    emptyHeading: "কোনো মিল পাওয়া যায়নি।",
    emptyBody:
      "অন্য কোনো শব্দ দিয়ে খুঁজুন, ফিল্টার রিসেট করুন অথবা সরাসরি আমাদের গোপনীয় গাইডে প্রশ্ন করুন।",
    resetFilters: "ফিল্টার রিসেট করুন",
    readFullGuide: "সম্পূর্ণ গাইড পড়ুন",
    readStory: "লেখাটি পড়ুন →",
    coverStoryEyebrow: "মূল গাইড · বিশেষ সংস্করণ",
    latestDeskEyebrow: "জার্নালের সাম্প্রতিক",
    latestDeskHeading: "সাম্প্রতিক লেখাসমূহ",
    latestDeskIntro:
      "সুস্থতা, সম্পর্ক এবং ব্যক্তিগত যত্ন নিয়ে শান্ত ও তথ্যনির্ভর লেখা। বিভাগ, ট্যাগ বা মাসভিত্তিক আর্কাইভ থেকে পড়ুন।",
    archivePageEyebrow: "সম্পূর্ণ সম্পাদকীয় আর্কাইভ",
    archivePageHeading: "জার্নাল আর্কাইভ",
    archivePageIntro:
      "সুরক্ষা জার্নালে প্রকাশিত সকল গাইড ও প্রবন্ধ—বিভাগ, ট্যাগ, মাস অথবা বাংলা ও ইংরেজি সার্চের মাধ্যমে খুঁজুন।",
    categoryEyebrow: "বিভাগ আর্কাইভ",
    tagEyebrow: "ট্যাগ আর্কাইভ",
    tagIntro: (tagLabel) =>
      `সুরক্ষা জার্নালে “${tagLabel}” ট্যাগযুক্ত সকল গাইড ও প্রবন্ধ।`,
    monthFilterLabel: (monthLabel) => `আর্কাইভ: ${monthLabel}`,
    clearMonthFilter: "সব মাস দেখুন",
    paginationPrev: "← পূর্ববর্তী",
    paginationNext: "পরবর্তী →",
    pageIndicator: (page, total) => `পৃষ্ঠা ${page} / ${total}`,
    sidebarSearchHeading: "আর্কাইভে খুঁজুন",
    sidebarCategoriesHeading: "বিভাগসমূহ",
    sidebarTagsHeading: "জনপ্রিয় ট্যাগ",
    sidebarArchivesHeading: "মাসভিত্তিক আর্কাইভ",
    sidebarPopularHeading: "সবচেয়ে পঠিত",
    sidebarAskHeading: "মনে কোনো ব্যক্তিগত প্রশ্ন আছে?",
    sidebarAskCopy:
      "বাংলা বা ইংরেজিতে গোপনে প্রশ্ন করুন এবং তাৎক্ষণিক শান্ত নির্দেশনা পান।",
    sidebarAskCta: "গোপনীয় প্রশ্নোত্তর খুলুন →",
    sidebarAllArchives: "সব মাস",
    viewFullArchive: "সম্পূর্ণ আর্কাইভ দেখুন →",
    savedPageEyebrow: "আপনার ব্যক্তিগত পাঠতালিকা",
    savedPageHeading: "সংরক্ষিত লেখাসমূহ",
    savedPageIntro:
      "এই ডিভাইসে আপনি যে গাইডগুলো সংরক্ষণ করেছেন। এটি কেবল আপনার ব্রাউজারেই থাকে—কোনো সার্ভারে জমা হয় না।",
    savedEmptyHeading: "এখনও কোনো লেখা সংরক্ষিত নেই।",
    savedEmptyBody:
      "যেকোনো লেখায় সংরক্ষণ বাটনে চাপ দিলে তা আপনার ব্যক্তিগত তালিকায় যুক্ত হবে।",
    browseJournalCta: "আর্কাইভ দেখুন",
    backToJournal: "← জার্নালে ফিরে যান",
    removeBookmark: "সংরক্ষণ সরান",
    bookmarkArticle: "সংরক্ষণ করুন",
  },
};

export const BLOG_POSTS: ArticlePostData[] = [
  {
    slug: "better-wellbeing-conversations",
    featured: true,
    popular: true,
    publishedAt: "2026-12-12",
    readMinutes: 6,
    primaryCategory: "guides",
    topics: ["guides", "relationships"],
    tagSlugs: ["communication", "privacy", "partner-care"],
    tags: resolveTagLabels(["communication", "privacy", "partner-care"]),
    author: {
      name: { en: "Surokkha editorial team", bn: "সুরক্ষা সম্পাদকীয় দল" },
      role: { en: "Wellbeing & care desk", bn: "সুস্থতা ও যত্ন বিভাগ" },
    },
    breadcrumbCategory: { en: "Guides", bn: "গাইড" },
    breadcrumbTitle: {
      en: "Better conversations",
      bn: "স্বস্তিদায়ক কথোপকথন",
    },
    eyebrow: { en: "Guide · 6 min read", bn: "গাইড · ৬ মিনিট পাঠ" },
    title: {
      en: "How to make space for better wellbeing conversations",
      bn: "সুস্থতা নিয়ে স্বস্তিদায়ক কথোপকথনের পরিসর তৈরি",
    },
    dek: {
      en: "Good care begins with a question asked without pressure. A simple, private framework for starting conversations with clarity and respect.",
      bn: "ভালো যত্ন শুরু হয় কোনো চাপ ছাড়া করা একটি প্রশ্ন থেকে। স্পষ্টতা ও সম্মানের সাথে কথোপকথন শুরু করার একটি সহজ, ব্যক্তিগত রূপরেখা।",
    },
    meta: {
      en: "By the Surokkha editorial team · 12 December 2026",
      bn: "সুরক্ষা সম্পাদকীয় দল · ১২ ডিসেম্বর ২০২৬",
    },
    cardMeta: {
      en: "GUIDE · 6 MIN READ · 12 DEC 2026",
      bn: "গাইড · ৬ মিনিট পাঠ · ১২ ডিসে ২০২৬",
    },
    cardSummary: {
      en: "A simple, private framework for starting conversations with clarity and respect.",
      bn: "স্পষ্টতা ও সম্মানের সাথে কথোপকথন শুরু করার একটি সহজ, ব্যক্তিগত রূপরেখা।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Some conversations matter because they make everyday life feel easier. But when the subject is personal, even a simple question can feel difficult to begin.",
          bn: "কিছু কথোপকথন গুরুত্বপূর্ণ, কারণ সেগুলো দৈনন্দিন জীবনকে আরও সহজ করে তোলে। কিন্তু বিষয়টি ব্যক্তিগত হলে একটি সাধারণ প্রশ্ন শুরু করাও কঠিন মনে হতে পারে।",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "The goal is not to have the perfect words. It is to create enough calm and trust for both people to be honest, listen carefully and make a decision together.",
          bn: "লক্ষ্য নিখুঁত শব্দ খুঁজে বের করা নয়। বরং এমন একটি শান্ত ও বিশ্বস্ত পরিবেশ তৈরি করা, যেখানে দুজনেই সৎ থাকতে পারেন, মন দিয়ে শুনতে পারেন এবং একসাথে সিদ্ধান্ত নিতে পারেন।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Privacy and respect are not extras. They are the starting point for better wellbeing decisions.",
          bn: "গোপনীয়তা ও সম্মান কোনো বাড়তি বিষয় নয়। সুস্থতার ভালো সিদ্ধান্ত নেওয়ার সূচনা এখান থেকেই।",
        },
      },
      {
        type: "h2",
        id: "start-with-permission",
        text: {
          en: "Start with permission, not pressure",
          bn: "চাপ নয়, সম্মতি দিয়ে শুরু করুন",
        },
        tocLabel: { en: "Start with permission", bn: "সম্মতি দিয়ে শুরু করুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "A gentle opening gives the other person room to choose the moment. Try asking, “Is now a good time to talk about something personal?” That small pause signals respect before the conversation has even started.",
          bn: "কোমল একটি সূচনা অন্যজনকে সময় বেছে নেওয়ার সুযোগ দেয়। জিজ্ঞাসা করতে পারেন, “ব্যক্তিগত একটা বিষয়ে কথা বলার জন্য এখন কি ভালো সময়?” এই ছোট বিরতি কথা শুরু হওয়ার আগেই সম্মানের বার্তা দেয়।",
        },
      },
      {
        type: "h3",
        text: {
          en: "Keep the first question simple",
          bn: "প্রথম প্রশ্নটি সহজ রাখুন",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Use language that is clear and neutral. Avoid turning the conversation into an interview or trying to solve everything immediately. One honest question is often more useful than a long list of advice.",
          bn: "সহজ ও নিরপেক্ষ ভাষা ব্যবহার করুন। কথোপকথনটিকে জিজ্ঞাসাবাদে পরিণত করা বা সাথে সাথে সব সমাধান করার চেষ্টা এড়িয়ে চলুন। দীর্ঘ উপদেশের চেয়ে একটি সৎ প্রশ্ন অনেক বেশি কার্যকর।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "Good conversations do not need perfect words. They need enough room for both people to feel heard.",
          bn: "ভালো কথোপকথনের জন্য নিখুঁত শব্দের প্রয়োজন নেই। প্রয়োজন কেবল দুজনের কথা শোনা হচ্ছে—এই অনুভূতির পরিসর।",
        },
      },
      {
        type: "h2",
        id: "share-information-clearly",
        text: {
          en: "Make information easier to share",
          bn: "তথ্য ভাগ করে নেওয়া সহজ করুন",
        },
        tocLabel: {
          en: "Share information clearly",
          bn: "তথ্য স্পষ্টভাবে ভাগ করুন",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "If you are discussing a product, routine or health concern, focus on the information that helps someone decide: what it is for, how to use it, what to expect and where to find help if something does not feel right.",
          bn: "আপনি যদি কোনো পণ্য, অভ্যাস বা স্বাস্থ্যবিষয়ক উদ্বেগ নিয়ে কথা বলেন, তবে সিদ্ধান্ত নিতে সাহায্য করে এমন তথ্যগুলোতে মনোযোগ দিন: এটি কীসের জন্য, কীভাবে ব্যবহার করতে হয়, কী প্রত্যাশা করা যায় এবং অস্বস্তি হলে কোথায় সাহায্য পাওয়া যাবে।",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Keep the tone practical. Calm, factual language makes personal topics feel less awkward and helps everyone stay focused on what matters.",
          bn: "সুরটা বাস্তবসম্মত রাখুন। শান্ত ও তথ্যনির্ভর ভাষা ব্যক্তিগত বিষয়কে কম অস্বস্তিকর করে এবং আসল বিষয়ে মনোযোগ ধরে রাখতে সাহায্য করে।",
        },
      },
      {
        type: "h2",
        id: "end-with-a-next-step",
        text: {
          en: "End with a next step",
          bn: "একটি পরবর্তী ধাপ দিয়ে শেষ করুন",
        },
        tocLabel: { en: "End with a next step", bn: "পরবর্তী ধাপ নির্ধারণ করুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "A conversation feels safer when it has a clear, manageable ending. That might be reading a guide together, speaking with a qualified professional or simply agreeing to continue the conversation later.",
          bn: "একটি স্পষ্ট ও সহজ সমাপ্তি কথোপকথনকে নিরাপদ মনে করায়। তা হতে পারে একসাথে কোনো গাইড পড়া, বিশেষজ্ঞের সাথে কথা বলা অথবা পরে আবার আলোচনা চালিয়ে যাওয়ার সিদ্ধান্ত।",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "There is no need to rush. Care is often built through several small, respectful moments.",
          bn: "তাড়াহুড়োর কোনো প্রয়োজন নেই। যত্ন তৈরি হয় বেশ কিছু ছোট, সম্মানজনক মুহূর্তের মধ্য দিয়ে।",
        },
      },
    ],
  },
  {
    slug: "what-privacy-first-care-should-feel-like",
    popular: true,
    publishedAt: "2026-12-08",
    readMinutes: 5,
    primaryCategory: "wellbeing",
    topics: ["wellbeing", "everyday-care"],
    tagSlugs: ["privacy", "trust", "comfort"],
    tags: resolveTagLabels(["privacy", "trust", "comfort"]),
    author: {
      name: { en: "Dr. Farhana Rahman", bn: "ডা. ফারহানা রহমান" },
      role: { en: "Wellbeing advisor", bn: "সুস্থতা উপদেষ্টা" },
    },
    breadcrumbCategory: { en: "Wellbeing", bn: "সুস্থতা" },
    breadcrumbTitle: {
      en: "Privacy-first care",
      bn: "গোপনীয়তা-কেন্দ্রিক যত্ন",
    },
    eyebrow: { en: "Wellbeing · 5 min read", bn: "সুস্থতা · ৫ মিনিট পাঠ" },
    title: {
      en: "What privacy-first care should feel like",
      bn: "গোপনীয়তা-কেন্দ্রিক যত্ন কেমন হওয়া উচিত",
    },
    dek: {
      en: "A calm look at the small choices that make personal care feel more comfortable, quiet and respectful.",
      bn: "যে ছোট ছোট পছন্দ ব্যক্তিগত যত্নকে আরও স্বস্তিদায়ক, শান্ত ও সম্মানজনক করে তোলে, তার ওপর একটি স্থির দৃষ্টিপাত।",
    },
    meta: {
      en: "By Dr. Farhana Rahman · 08 December 2026",
      bn: "ডা. ফারহানা রহমান · ০৮ ডিসেম্বর ২০২৬",
    },
    cardMeta: {
      en: "WELLBEING · 5 MIN READ · 08 DEC 2026",
      bn: "সুস্থতা · ৫ মিনিট পাঠ · ০৮ ডিসে ২০২৬",
    },
    cardSummary: {
      en: "The small choices that make personal care feel more comfortable.",
      bn: "যে ছোট ছোট পছন্দ ব্যক্তিগত যত্নকে আরও স্বস্তিদায়ক করে তোলে।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Privacy in personal care is more than discreet packaging or quiet browser tabs—it is the feeling that your boundaries are respected before you ever have to ask.",
          bn: "ব্যক্তিগত যত্নে গোপনীয়তা মানে কেবল সাধারণ মোড়ক নয়—এর অর্থ হলো আপনার সীমারেখাকে আগে থেকেই সম্মান জানানো।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "When care feels unhurried and private, people are far more likely to ask questions early and choose what truly fits them.",
          bn: "যত্ন যখন শান্ত ও ব্যক্তিগত হয়, তখন মানুষ নির্দ্বিধায় প্রশ্ন করতে এবং নিজের জন্য সঠিক সিদ্ধান্ত নিতে পারেন।",
        },
      },
      {
        type: "h2",
        id: "notice-the-quiet-signals",
        text: {
          en: "Notice the quiet signals of respect",
          bn: "সম্মানের নীরব ইঙ্গিতগুলো লক্ষ্য করুন",
        },
        tocLabel: {
          en: "Notice quiet signals",
          bn: "নীরব ইঙ্গিতগুলো লক্ষ্য করুন",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Good personal care communicates in plain language rather than clinical intimidation. Clear ingredient lists, calm instructions and honest guidance let you decide at your own pace.",
          bn: "ভালো ব্যক্তিগত যত্ন জটিল শব্দের বদলে সহজ ভাষায় কথা বলে। স্পষ্ট উপাদান তালিকা, শান্ত নির্দেশনা ও সৎ তথ্য আপনাকে নিজের গতিতে সিদ্ধান্ত নিতে দেয়।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "Comfort is not an afterthought in wellbeing. It is how people know they are in safe hands.",
          bn: "সুস্থতায় স্বস্তি কোনো বাড়তি বিষয় নয়। এর মাধ্যমেই মানুষ বুঝতে পারেন যে তারা নিরাপদ অবস্থানে আছেন।",
        },
      },
      {
        type: "h2",
        id: "choose-your-own-pace",
        text: {
          en: "Choose spaces that respect your pace",
          bn: "আপনার গতিকে সম্মান করে এমন পরিসর বেছে নিন",
        },
        tocLabel: { en: "Respect your pace", bn: "নিজের গতি বজায় রাখুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Whether you are reading at home or consulting a professional, you are allowed to pause, take notes and return with questions later. Steady care grows out of trust, never urgency.",
          bn: "বাড়িতে পড়ার সময় হোক বা বিশেষজ্ঞের পরামর্শ নেওয়ার সময়, থামার, নোট নেওয়ার এবং পরে প্রশ্ন করার অধিকার আপনার রয়েছে। স্থায়ী যত্ন তাড়াহুড়ো নয়, আস্থা থেকে তৈরি হয়।",
        },
      },
    ],
  },
  {
    slug: "simple-guide-to-reading-product-labels",
    popular: true,
    publishedAt: "2026-12-04",
    readMinutes: 4,
    primaryCategory: "guides",
    topics: ["guides", "everyday-care"],
    tagSlugs: ["ingredients", "labels", "sensitive-skin"],
    tags: resolveTagLabels(["ingredients", "labels", "sensitive-skin"]),
    author: {
      name: { en: "Nadia Karim", bn: "নাদিয়া করিম" },
      role: { en: "Care editor", bn: "যত্ন সম্পাদক" },
    },
    breadcrumbCategory: { en: "Guides", bn: "গাইড" },
    breadcrumbTitle: {
      en: "Reading product labels",
      bn: "পণ্যের লেবেল পড়া",
    },
    eyebrow: { en: "Guide · 4 min read", bn: "গাইড · ৪ মিনিট পাঠ" },
    title: {
      en: "A simple guide to reading product labels",
      bn: "পণ্যের লেবেল পড়ার একটি সহজ গাইড",
    },
    dek: {
      en: "The useful details to notice on everyday care labels, without getting lost in unnecessary jargon.",
      bn: "অপ্রয়োজনীয় জটিল শব্দে না হারিয়ে দৈনন্দিন যত্নের পণ্যের লেবেলে যে দরকারি তথ্যগুলো লক্ষ্য করা প্রয়োজন।",
    },
    meta: {
      en: "By Nadia Karim · 04 December 2026",
      bn: "নাদিয়া করিম · ০৪ ডিসেম্বর ২০২৬",
    },
    cardMeta: {
      en: "GUIDE · 4 MIN READ · 04 DEC 2026",
      bn: "গাইড · ৪ মিনিট পাঠ · ০৪ ডিসে ২০২৬",
    },
    cardSummary: {
      en: "The useful details to notice without unnecessary jargon.",
      bn: "অপ্রয়োজনীয় জটিল শব্দ ছাড়াই দরকারি তথ্যগুলো বোঝার উপায়।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Product labels are often crowded with bold marketing claims on the front while the genuinely useful information sits quietly on the back panel.",
          bn: "পণ্যের সামনের দিকে প্রায়ই চটকদার প্রচারণা থাকে, অথচ সত্যিকারের দরকারি তথ্যগুলো পেছনের দিকে ছোট অক্ষরে লেখা থাকে।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Knowing three simple lines on the back of a package saves time, avoids irritation and builds confidence in what you use.",
          bn: "প্যাকেটের পেছনের তিনটি সাধারণ তথ্য জানলে সময় বাঁচে, অস্বস্তি এড়ানো যায় এবং ব্যবহারে আস্থা তৈরি হয়।",
        },
      },
      {
        type: "h2",
        id: "start-with-the-back-panel",
        text: {
          en: "Start with the back panel first",
          bn: "প্রথমে পেছনের তালিকা পড়ুন",
        },
        tocLabel: { en: "Read the back panel", bn: "পেছনের তালিকা পড়ুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Ingredients are listed in descending order of concentration. The first three to five items tell you most of what the product actually is.",
          bn: "উপাদানগুলো সাধারণত পরিমাণের বেশি থেকে কম ক্রমে সাজানো থাকে। প্রথম তিন থেকে পাঁচটি উপাদান থেকেই পণ্যটির মূল প্রকৃতি বোঝা যায়।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "Shorter, clearly explained ingredient lists are often the easiest starting point for sensitive skin.",
          bn: "সংক্ষিপ্ত ও স্পষ্টভাবে বর্ণিত উপাদানের তালিকা সংবেদনশীল ত্বকের জন্য সবচেয়ে নিরাপদ সূচনা।",
        },
      },
      {
        type: "h2",
        id: "check-comfort-and-storage",
        text: {
          en: "Check comfort notes and expiry dates",
          bn: "স্বস্তির নির্দেশনা ও মেয়াদ দেখে নিন",
        },
        tocLabel: { en: "Comfort and storage", bn: "স্বস্তি ও সংরক্ষণ" },
      },
      {
        type: "paragraph",
        text: {
          en: "Look for fragrance disclosures, dermatological testing notes, batch dates and simple storage guidance. Keep products away from excess heat and check expiry windows before use.",
          bn: "সুগন্ধি ও পরীক্ষিত হওয়ার তথ্য, মেয়াদোত্তীর্ণের তারিখ এবং সংরক্ষণের নিয়ম দেখে নিন। অতিরিক্ত তাপ থেকে দূরে রাখুন এবং ব্যবহারের আগে মেয়াদ যাচাই করুন।",
        },
      },
    ],
  },
  {
    slug: "questions-that-make-conversations-easier",
    popular: true,
    publishedAt: "2026-11-29",
    readMinutes: 7,
    primaryCategory: "relationships",
    topics: ["relationships"],
    tagSlugs: ["communication", "listening", "partner-care"],
    tags: resolveTagLabels(["communication", "listening", "partner-care"]),
    author: {
      name: { en: "Tanvir Ahmed", bn: "তানভীর আহমেদ" },
      role: { en: "Relationship writer", bn: "সম্পর্ক বিষয়ক লেখক" },
    },
    breadcrumbCategory: { en: "Relationships", bn: "সম্পর্ক" },
    breadcrumbTitle: {
      en: "Helpful prompts",
      bn: "সহজ কথোপকথনের সূত্র",
    },
    eyebrow: {
      en: "Relationships · 7 min read",
      bn: "সম্পর্ক · ৭ মিনিট পাঠ",
    },
    title: {
      en: "Questions that make conversations easier",
      bn: "যে প্রশ্নগুলো কথোপকথন সহজ করে তোলে",
    },
    dek: {
      en: "Thoughtful prompts for honest, respectful conversations with someone you trust.",
      bn: "আপনার বিশ্বস্ত কারো সাথে সৎ ও সম্মানজনক কথোপকথনের জন্য কিছু যত্নশীল সূত্র।",
    },
    meta: {
      en: "By Tanvir Ahmed · 29 November 2026",
      bn: "তানভীর আহমেদ · ২৯ নভেম্বর ২০২৬",
    },
    cardMeta: {
      en: "RELATIONSHIPS · 7 MIN READ · 29 NOV 2026",
      bn: "সম্পর্ক · ৭ মিনিট পাঠ · ২৯ নভে ২০২৬",
    },
    cardSummary: {
      en: "Thoughtful prompts for honest, respectful conversations.",
      bn: "সৎ ও সম্মানজনক কথোপকথনের জন্য যত্নশীল কিছু প্রশ্ন।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Good questions take the weight off having to perform or guess. They turn awkward silences into moments of genuine curiosity and mutual care.",
          bn: "ভালো প্রশ্ন অনুমানের চাপ কমিয়ে দেয় এবং অস্বস্তিকর নীরবতাকে পারস্পরিক যত্নের মুহূর্তে রূপান্তর করে।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Gentle, open questions reduce defensiveness and help both people speak honestly without feeling tested.",
          bn: "কোমল ও খোলামেলা প্রশ্ন সংকোচ কমায় এবং দুজনকেই স্বচ্ছন্দে মনের কথা বলতে সাহায্য করে।",
        },
      },
      {
        type: "h2",
        id: "replace-broad-questions",
        text: {
          en: "Replace broad questions with gentle specifics",
          bn: "সাধারণ প্রশ্নের বদলে নির্দিষ্ট ও কোমল প্রশ্ন করুন",
        },
        tocLabel: { en: "Use gentle specifics", bn: "নির্দিষ্ট ও কোমল প্রশ্ন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Instead of asking “Is everything okay?”, try “Is there anything small that would make this week feel more comfortable for you?” Specific prompts are much easier to answer honestly.",
          bn: "“সব ঠিক আছে তো?” জিজ্ঞাসা করার বদলে বলুন, “এই সপ্তাহটিকে আরেকটু স্বস্তিদায়ক করতে ছোট কী করা যেতে পারে?” নির্দিষ্ট প্রশ্নের উত্তর দেওয়া অনেক সহজ।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "Listening calmly without rushing to fix everything is often the most reassuring response you can offer.",
          bn: "তাৎক্ষণিক সমাধান দেওয়ার তাড়াহুড়ো না করে শান্তভাবে শোনাই অনেক সময় সবচেয়ে বড় আশ্বাস।",
        },
      },
      {
        type: "h2",
        id: "leave-room-to-revisit",
        text: {
          en: "Leave room to pause and revisit",
          bn: "বিরতি নিয়ে পরে আবার কথা বলার সুযোগ রাখুন",
        },
        tocLabel: {
          en: "Leave room to revisit",
          bn: "পরে আবার কথা বলার সুযোগ",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Not every personal topic needs a final answer in one sitting. Letting someone know they can think about it and return tomorrow builds lasting trust.",
          bn: "প্রতিটি ব্যক্তিগত বিষয়ের চূড়ান্ত উত্তর এক বৈঠকেই পেতে হবে এমন নয়। ভাবার সময় দেওয়া এবং পরে আবার কথা বলার সুযোগ রাখাই দীর্ঘস্থায়ী আস্থা তৈরি করে।",
        },
      },
    ],
  },
  {
    slug: "preparing-for-a-private-clinic-visit",
    publishedAt: "2026-11-24",
    readMinutes: 6,
    primaryCategory: "body-health",
    topics: ["body-health", "guides"],
    tagSlugs: ["clinic-visit", "privacy", "communication"],
    tags: resolveTagLabels(["clinic-visit", "privacy", "communication"]),
    author: {
      name: { en: "Dr. Farhana Rahman", bn: "ডা. ফারহানা রহমান" },
      role: { en: "Wellbeing advisor", bn: "সুস্থতা উপদেষ্টা" },
    },
    breadcrumbCategory: { en: "Body & health", bn: "শরীর ও স্বাস্থ্য" },
    breadcrumbTitle: {
      en: "Clinic preparation",
      bn: "চিকিৎসকের সাথে সাক্ষাতের প্রস্তুতি",
    },
    eyebrow: {
      en: "Body & health · 6 min read",
      bn: "শরীর ও স্বাস্থ্য · ৬ মিনিট পাঠ",
    },
    title: {
      en: "How to prepare for a private clinic appointment",
      bn: "চিকিৎসকের সাথে ব্যক্তিগত সাক্ষাতের আগে সহজ প্রস্তুতি",
    },
    dek: {
      en: "Three quiet habits that help you ask clear questions and leave an appointment feeling genuinely informed.",
      bn: "তিনটি সহজ অভ্যাস যা আপনাকে নির্দ্বিধায় প্রশ্ন করতে এবং সঠিক তথ্য নিয়ে ফিরতে সাহায্য করবে।",
    },
    meta: {
      en: "By Dr. Farhana Rahman · 24 November 2026",
      bn: "ডা. ফারহানা রহমান · ২৪ নভেম্বর ২০২৬",
    },
    cardMeta: {
      en: "BODY & HEALTH · 6 MIN READ · 24 NOV 2026",
      bn: "শরীর ও স্বাস্থ্য · ৬ মিনিট পাঠ · ২৪ নভে ২০২৬",
    },
    cardSummary: {
      en: "Three quiet habits that help you feel calm and heard at a clinic visit.",
      bn: "চিকিৎসকের সাথে শান্ত ও স্বচ্ছন্দ আলোচনার তিনটি সহজ প্রস্তুতি।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Even confident people forget half their questions the moment an appointment begins. When the concern is intimate or personal, feeling rushed makes it even harder to speak clearly.",
          bn: "আত্মবিশ্বাসী মানুষও অনেক সময় চিকিৎসকের কক্ষে ঢুকেই অর্ধেক প্রশ্ন ভুলে যান। বিষয়টি একান্ত ব্যক্তিগত হলে তাড়াহুড়োর মধ্যে স্পষ্ট করে বলা আরও কঠিন হয়ে পড়ে।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Writing two or three lines on your phone before you arrive turns a nervous visit into a clear, focused conversation.",
          bn: "যাওয়ার আগে ফোনে দু-তিনটি লাইন লিখে রাখলে অস্থিরতা কমে এবং আলোচনা অনেক বেশি ফলপ্রসূ হয়।",
        },
      },
      {
        type: "h2",
        id: "bring-a-short-note",
        text: {
          en: "Bring three short notes with you",
          bn: "সাথে তিনটি সংক্ষিপ্ত নোট রাখুন",
        },
        tocLabel: { en: "Bring three notes", bn: "তিনটি সংক্ষিপ্ত নোট" },
      },
      {
        type: "paragraph",
        text: {
          en: "Note when the symptom or question started, what products or medicines you currently use, and the single most important answer you hope to leave with today.",
          bn: "কবে থেকে অস্বস্তি বা প্রশ্নটি শুরু হয়েছে, বর্তমানে কী পণ্য বা ওষুধ ব্যবহার করছেন এবং আজকের সাক্ষাতে সবচেয়ে জরুরি কোন উত্তরটি জানতে চান—তা সংক্ষেপে লিখে নিন।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "You never need to apologize for asking a doctor to explain something more slowly or in simpler words.",
          bn: "চিকিৎসককে কোনো বিষয় আরেকটু ধীরে বা সহজ ভাষায় ব্যাখ্যা করতে অনুরোধ করার জন্য কখনোই সংকুচিত হওয়ার প্রয়োজন নেই।",
        },
      },
      {
        type: "h2",
        id: "confirm-the-next-step",
        text: {
          en: "Confirm what to expect next",
          bn: "পরবর্তী ধাপ স্পষ্ট করে জেনে নিন",
        },
        tocLabel: { en: "Confirm next steps", bn: "পরবর্তী ধাপ জেনে নিন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Before leaving, ask how long a recommended change should take to feel better and what signs mean you should check back in sooner.",
          bn: "ফিরে আসার আগে জেনে নিন পরামর্শ অনুযায়ী পরিবর্তন আসতে কতদিন লাগতে পারে এবং কোন লক্ষণ দেখলে দ্রুত পুনরায় যোগাযোগ করা উচিত।",
        },
      },
    ],
  },
  {
    slug: "building-a-calmer-evening-routine",
    publishedAt: "2026-11-19",
    readMinutes: 5,
    primaryCategory: "everyday-care",
    topics: ["everyday-care", "wellbeing"],
    tagSlugs: ["routine", "self-care", "comfort"],
    tags: resolveTagLabels(["routine", "self-care", "comfort"]),
    author: {
      name: { en: "Nadia Karim", bn: "নাদিয়া করিম" },
      role: { en: "Care editor", bn: "যত্ন সম্পাদক" },
    },
    breadcrumbCategory: { en: "Everyday care", bn: "দৈনন্দিন যত্ন" },
    breadcrumbTitle: {
      en: "Evening care routine",
      bn: "সন্ধ্যার শান্ত যত্ন",
    },
    eyebrow: {
      en: "Everyday care · 5 min read",
      bn: "দৈনন্দিন যত্ন · ৫ মিনিট পাঠ",
    },
    title: {
      en: "Building a calmer evening care routine",
      bn: "দিনের শেষে একটি শান্ত ও সহজ যত্নের রুটিন",
    },
    dek: {
      en: "Gentle, low-effort evening habits that help your body unwind without turning self-care into another checklist.",
      bn: "অতিরিক্ত নিয়মের চাপ ছাড়াই দিনের শেষে শরীর ও মনকে শান্ত করার সহজ কিছু দৈনন্দিন অভ্যাস।",
    },
    meta: {
      en: "By Nadia Karim · 19 November 2026",
      bn: "নাদিয়া করিম · ১৯ নভেম্বর ২০২৬",
    },
    cardMeta: {
      en: "EVERYDAY CARE · 5 MIN READ · 19 NOV 2026",
      bn: "দৈনন্দিন যত্ন · ৫ মিনিট পাঠ · ১৯ নভে ২০২৬",
    },
    cardSummary: {
      en: "Low-effort evening habits that feel grounding rather than demanding.",
      bn: "সহজ ও স্বস্তিদায়ক অভ্যাস যা দিনের ক্লান্তি কমায়।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Most self-care advice fails because it asks for an extra hour that real evenings rarely have. A sustainable routine takes ten quiet minutes and focuses on comfort.",
          bn: "অধিকাংশ যত্নের পরামর্শ টেকে না, কারণ সেগুলোতে অতিরিক্ত সময়ের দাবি থাকে। একটি টেকসই রুটিন মাত্র দশ মিনিটের শান্ত ও স্বস্তিদায়ক অভ্যাস থেকেই শুরু হয়।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Consistent, gentle care matters more for comfort and skin balance than occasional complicated routines.",
          bn: "মাঝে মাঝে জটিল রুটিন করার চেয়ে প্রতিদিন অল্প ও কোমল যত্ন অনেক বেশি কার্যকর।",
        },
      },
      {
        type: "h2",
        id: "keep-it-to-three-steps",
        text: {
          en: "Keep it to three gentle steps",
          bn: "মাত্র তিনটি সহজ ধাপে সীমাবদ্ধ রাখুন",
        },
        tocLabel: { en: "Three gentle steps", bn: "তিনটি সহজ ধাপ" },
      },
      {
        type: "paragraph",
        text: {
          en: "Wash with lukewarm water and mild, fragrance-free care, change into breathable natural fabrics, and put screens aside fifteen minutes before sleep.",
          bn: "হালকা কুসুম গরম পানি ও মৃদু সুগন্ধিমুক্ত পণ্য ব্যবহার করুন, আরামদায়ক সুতি পোশাক পরুন এবং ঘুমানোর অন্তত পনেরো মিনিট আগে স্ক্রিন দূরে রাখুন।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "The best routine is the quiet one you still want to do on a tired Tuesday night.",
          bn: "সবচেয়ে ভালো রুটিন সেটিই, যা ক্লান্ত কোনো রাতেও আপনি সহজে করতে স্বাচ্ছন্দ্য বোধ করেন।",
        },
      },
      {
        type: "h2",
        id: "notice-what-helps-you-rest",
        text: {
          en: "Notice what actually helps you rest",
          bn: "কোন অভ্যাসটি আপনাকে সত্যিই বিশ্রাম দেয় তা লক্ষ্য করুন",
        },
        tocLabel: { en: "Notice what helps", bn: "বিশ্রামের উপায় খুঁজুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Drop anything that feels irritating or obligatory. Calm care adapts to your season, energy and comfort.",
          bn: "যা বিরক্তিকর বা জোর করে করতে হয় তা বাদ দিন। আপনার আরাম ও সময় অনুযায়ী রুটিন সহজ রাখুন।",
        },
      },
    ],
  },
  {
    slug: "understanding-skin-sensitivity-basics",
    publishedAt: "2026-11-14",
    readMinutes: 5,
    primaryCategory: "body-health",
    topics: ["body-health", "everyday-care"],
    tagSlugs: ["sensitive-skin", "ingredients", "comfort"],
    tags: resolveTagLabels(["sensitive-skin", "ingredients", "comfort"]),
    author: {
      name: { en: "Dr. Farhana Rahman", bn: "ডা. ফারহানা রহমান" },
      role: { en: "Wellbeing advisor", bn: "সুস্থতা উপদেষ্টা" },
    },
    breadcrumbCategory: { en: "Body & health", bn: "শরীর ও স্বাস্থ্য" },
    breadcrumbTitle: {
      en: "Skin sensitivity",
      bn: "সংবেদনশীল ত্বকের যত্ন",
    },
    eyebrow: {
      en: "Body & health · 5 min read",
      bn: "শরীর ও স্বাস্থ্য · ৫ মিনিট পাঠ",
    },
    title: {
      en: "Understanding skin sensitivity without guesswork",
      bn: "অনুমান ছাড়াই সংবেদনশীল ত্বকের যত্ন বোঝার সহজ উপায়",
    },
    dek: {
      en: "How everyday fabrics, fragrances and humidity affect sensitive skin—and simple swaps that bring quick relief.",
      bn: "দৈনন্দিন কাপড়, সুগন্ধি এবং আবহাওয়ার আর্দ্রতা কীভাবে সংবেদনশীল ত্বকে প্রভাব ফেলে—এবং সহজ কিছু পরিবর্তনে স্বস্তি পাওয়ার উপায়।",
    },
    meta: {
      en: "By Dr. Farhana Rahman · 14 November 2026",
      bn: "ডা. ফারহানা রহমান · ১৪ নভেম্বর ২০২৬",
    },
    cardMeta: {
      en: "BODY & HEALTH · 5 MIN READ · 14 NOV 2026",
      bn: "শরীর ও স্বাস্থ্য · ৫ মিনিট পাঠ · ১৪ নভে ২০২৬",
    },
    cardSummary: {
      en: "Simple everyday swaps that reduce irritation and support natural comfort.",
      bn: "অস্বস্তি কমাতে ও প্রাকৃতিক স্বস্তি বজায় রাখতে সহজ কিছু পরিবর্তন।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Sensitive skin rarely reacts to one dramatic cause. More often, small everyday frictions—scented soaps, synthetic fabrics, or warm humid days—quietly add up.",
          bn: "সংবেদনশীল ত্বকের অস্বস্তি সাধারণত বড় কোনো কারণে হয় না; বরং সুগন্ধি সাবান, কৃত্রিম কাপড় কিংবা ভ্যাপসা গরমের মতো ছোট বিষয়গুলো জমেই সমস্যা তৈরি করে।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Simplifying what touches your skin is usually faster and kinder than adding more corrective products.",
          bn: "নতুন অনেক পণ্য ব্যবহারের চেয়ে ত্বকের সংস্পর্শে আসা জিনিসগুলো সহজ ও কোমল করাই সবচেয়ে কার্যকর।",
        },
      },
      {
        type: "h2",
        id: "remove-common-irritants",
        text: {
          en: "Step back from strong fragrances and harsh washes",
          bn: "তীব্র সুগন্ধি ও কড়া পরিষ্কারক এড়িয়ে চলুন",
        },
        tocLabel: { en: "Avoid harsh irritants", bn: "কড়া উপাদান এড়িয়ে চলুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Look for pH-balanced, unscented formulas and gentle detergent rinses. When testing anything new, introduce one change at a time so you know clearly what feels good.",
          bn: "সুগন্ধিমুক্ত ও মৃদু পিএইচ-সমন্বিত পণ্য বেছে নিন। নতুন কিছু ব্যবহার করলে একবারে একটি পরিবর্তন আনুন, যাতে কোনটি আপনার জন্য মানানসই তা সহজে বোঝা যায়।",
        },
      },
      {
        type: "h2",
        id: "when-to-check-with-a-doctor",
        text: {
          en: "Know when to check with a clinician",
          bn: "কখন চিকিৎসকের পরামর্শ নেওয়া উচিত",
        },
        tocLabel: { en: "When to see a doctor", bn: "কখন চিকিৎসক দেখাবেন" },
      },
      {
        type: "paragraph",
        text: {
          en: "If redness, itching or discomfort lasts more than a few days despite gentle care, a quick professional check gives you clarity and avoids unnecessary trial and error.",
          bn: "কোমল যত্নের পরও কয়েক দিনের বেশি অস্বস্তি বা চুলকানি থাকলে চিকিৎসকের পরামর্শ নেওয়াই সবচেয়ে নিরাপদ ও দ্রুত সমাধান।",
        },
      },
    ],
  },
  {
    slug: "setting-gentle-personal-boundaries",
    publishedAt: "2026-11-09",
    readMinutes: 6,
    primaryCategory: "relationships",
    topics: ["relationships", "wellbeing"],
    tagSlugs: ["boundaries", "trust", "communication"],
    tags: resolveTagLabels(["boundaries", "trust", "communication"]),
    author: {
      name: { en: "Tanvir Ahmed", bn: "তানভীর আহমেদ" },
      role: { en: "Relationship writer", bn: "সম্পর্ক বিষয়ক লেখক" },
    },
    breadcrumbCategory: { en: "Relationships", bn: "সম্পর্ক" },
    breadcrumbTitle: { en: "Gentle boundaries", bn: "কোমল সীমারেখা" },
    eyebrow: {
      en: "Relationships · 6 min read",
      bn: "সম্পর্ক · ৬ মিনিট পাঠ",
    },
    title: {
      en: "Setting gentle boundaries with people you love",
      bn: "প্রিয় মানুষদের সাথে কোমল ও সম্মানজনক সীমারেখা তৈরি",
    },
    dek: {
      en: "How to express personal limits clearly and warmly—so closeness feels safer for everyone involved.",
      bn: "কীভাবে স্পষ্ট ও আন্তরিক ভাষায় নিজের ব্যক্তিগত সীমারেখা জানাবেন, যাতে সম্পর্ক আরও নিরাপদ ও স্বস্তিদায়ক হয়।",
    },
    meta: {
      en: "By Tanvir Ahmed · 09 November 2026",
      bn: "তানভীর আহমেদ · ০৯ নভেম্বর ২০২৬",
    },
    cardMeta: {
      en: "RELATIONSHIPS · 6 MIN READ · 09 NOV 2026",
      bn: "সম্পর্ক · ৬ মিনিট পাঠ · ০৯ নভে ২০২৬",
    },
    cardSummary: {
      en: "Warm, practical ways to communicate personal limits with care.",
      bn: "যত্ন ও সম্মানের সাথে নিজের সীমারেখা জানানোর সহজ উপায়।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Boundaries are often misunderstood as walls. In healthy relationships, they act more like clear lantern light—showing others how to care for you well.",
          bn: "সীমারেখাকে অনেক সময় দূরত্ব হিসেবে ভুল বোঝা হয়। অথচ সুস্থ সম্পর্কে এটি স্পষ্ট পথনির্দেশকের মতো—যা অন্যকে শেখায় কীভাবে আপনার যত্ন নেওয়া উচিত।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Naming a limit early prevents quiet resentment and protects the warmth of a relationship.",
          bn: "আগে থেকেই নিজের স্বাচ্ছন্দ্যের সীমা জানালে নীরব অভিমান জমে না এবং সম্পর্কের উষ্ণতা বজায় থাকে।",
        },
      },
      {
        type: "h2",
        id: "speak-from-your-own-comfort",
        text: {
          en: "Speak from your own comfort, not blame",
          bn: "দোষারোপ নয়, নিজের স্বাচ্ছন্দ্যের কথা বলুন",
        },
        tocLabel: {
          en: "Speak from comfort",
          bn: "নিজের স্বাচ্ছন্দ্যের কথা বলুন",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Phrases like “I feel much more at ease when we check in before deciding” stay warm and unambiguous without putting the other person on the defensive.",
          bn: "“সিদ্ধান্ত নেওয়ার আগে আমরা একটু কথা বলে নিলে আমি বেশি স্বস্তি বোধ করি”—এমন আন্তরিক বাক্য কোনো অভিযোগ ছাড়াই আপনার অবস্থান স্পষ্ট করে।",
        },
      },
      {
        type: "blockquote",
        text: {
          en: "Clarity is one of the kindest gifts you can offer someone who wants to love you well.",
          bn: "যে মানুষটি আপনাকে ভালোবাসতে চান, তার জন্য স্পষ্টতা হলো সবচেয়ে সুন্দর উপহারগুলোর একটি।",
        },
      },
      {
        type: "h2",
        id: "keep-boundaries-steady",
        text: {
          en: "Stay calm and consistent",
          bn: "শান্ত ও ধারাবাহিক থাকুন",
        },
        tocLabel: { en: "Stay consistent", bn: "ধারাবাহিক থাকুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "A boundary does not require a long justification. Repeating it kindly and steadily helps people adjust with trust.",
          bn: "নিজের সীমারেখার জন্য দীর্ঘ কৈফিয়তের প্রয়োজন নেই। শান্ত ও কোমলভাবে তা ধরে রাখলেই অন্যরা সহজে মানিয়ে নিতে পারেন।",
        },
      },
    ],
  },
  {
    slug: "choosing-breathable-everyday-fabrics",
    publishedAt: "2026-10-28",
    readMinutes: 4,
    primaryCategory: "everyday-care",
    topics: ["everyday-care", "body-health"],
    tagSlugs: ["comfort", "sensitive-skin", "routine"],
    tags: resolveTagLabels(["comfort", "sensitive-skin", "routine"]),
    author: {
      name: { en: "Nadia Karim", bn: "নাদিয়া করিম" },
      role: { en: "Care editor", bn: "যত্ন সম্পাদক" },
    },
    breadcrumbCategory: { en: "Everyday care", bn: "দৈনন্দিন যত্ন" },
    breadcrumbTitle: {
      en: "Breathable fabrics",
      bn: "আরামদায়ক সুতি কাপড়",
    },
    eyebrow: {
      en: "Everyday care · 4 min read",
      bn: "দৈনন্দিন যত্ন · ৪ মিনিট পাঠ",
    },
    title: {
      en: "Why breathable everyday fabrics matter in humid weather",
      bn: "আর্দ্র আবহাওয়ায় আরামদায়ক ও বাতাস চলাচলযোগ্য পোশাকের গুরুত্ব",
    },
    dek: {
      en: "Small wardrobe choices that keep skin cool, dry and comfortable across long warm days.",
      bn: "দীর্ঘ গরমের দিনে ত্বক ঠান্ডা, শুষ্ক ও স্বস্তিদায়ক রাখতে পোশাকের ছোট কিন্তু কার্যকর কিছু পছন্দ।",
    },
    meta: {
      en: "By Nadia Karim · 28 October 2026",
      bn: "নাদিয়া করিম · ২৮ অক্টোবর ২০২৬",
    },
    cardMeta: {
      en: "EVERYDAY CARE · 4 MIN READ · 28 OCT 2026",
      bn: "দৈনন্দিন যত্ন · ৪ মিনিট পাঠ · ২৮ অক্টো ২০২৬",
    },
    cardSummary: {
      en: "Simple fabric choices that reduce friction and discomfort in warm climates.",
      bn: "গরম ও আর্দ্র আবহাওয়ায় অস্বস্তি কমাতে সহজ কাপড় বাছাইয়ের নিয়ম।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "In warm, humid weather, comfort often starts with the fabric closest to your skin. Trapped heat and moisture quietly trigger irritation long before you notice.",
          bn: "গরম ও আর্দ্র আবহাওয়ায় স্বস্তি শুরু হয় ত্বকের সবচেয়ে কাছের পোশাক থেকে। জমে থাকা তাপ ও ঘাম অজান্তেই অস্বস্তি তৈরি করে।",
        },
      },
      {
        type: "callout",
        title: { en: "Why this matters", bn: "এটি কেন গুরুত্বপূর্ণ" },
        text: {
          en: "Switching to soft, natural weaves is one of the simplest ways to protect everyday skin balance.",
          bn: "নরম ও প্রাকৃতিক সুতি কাপড় বেছে নেওয়া ত্বকের স্বাভাবিক ভারসাম্য রক্ষার সবচেয়ে সহজ উপায়।",
        },
      },
      {
        type: "h2",
        id: "prefer-natural-fibers",
        text: {
          en: "Choose natural fibers for long days",
          bn: "দীর্ঘ দিনের জন্য প্রাকৃতিক সুতি বেছে নিন",
        },
        tocLabel: { en: "Natural fibers", bn: "প্রাকৃতিক সুতি কাপড়" },
      },
      {
        type: "paragraph",
        text: {
          en: "Pure cotton and lightweight bamboo blends allow airflow and dry cleanly, keeping friction low during commutes or exercise.",
          bn: "খাঁটি সুতি ও হালকা প্রাকৃতিক কাপড়ে সহজে বাতাস চলাচল করে, ফলে সারাদিন স্বস্তি বজায় থাকে।",
        },
      },
      {
        type: "h2",
        id: "wash-with-mild-rinses",
        text: {
          en: "Keep laundry rinses gentle",
          bn: "কাপড় ধোয়ার সময় মৃদু ডিটারজেন্ট ব্যবহার করুন",
        },
        tocLabel: { en: "Gentle laundry rinses", bn: "মৃদুভাবে কাপড় ধোয়া" },
      },
      {
        type: "paragraph",
        text: {
          en: "Heavy fabric softeners and perfumed detergents leave residue in fibers. A mild, thoroughly rinsed wash keeps fabrics softer for sensitive skin.",
          bn: "অতিরিক্ত সুগন্ধি ডিটারজেন্ট কাপড়ে অবশিষ্টাংশ রেখে যায়। মৃদু ডিটারজেন্ট দিয়ে ভালোভাবে ধুয়ে শুকানো সবচেয়ে ভালো।",
        },
      },
    ],
  },
  {
    slug: "hydration-and-everyday-comfort",
    publishedAt: "2026-10-21",
    readMinutes: 5,
    primaryCategory: "wellbeing",
    topics: ["wellbeing", "body-health"],
    tagSlugs: ["hydration", "self-care", "routine"],
    tags: resolveTagLabels(["hydration", "self-care", "routine"]),
    author: {
      name: { en: "Dr. Farhana Rahman", bn: "ডা. ফারহানা রহমান" },
      role: { en: "Wellbeing advisor", bn: "সুস্থতা উপদেষ্টা" },
    },
    breadcrumbCategory: { en: "Wellbeing", bn: "সুস্থতা" },
    breadcrumbTitle: { en: "Everyday hydration", bn: "দৈনন্দিন আর্দ্রতা ও যত্ন" },
    eyebrow: { en: "Wellbeing · 5 min read", bn: "সুস্থতা · ৫ মিনিট পাঠ" },
    title: {
      en: "How steady hydration supports everyday physical comfort",
      bn: "পর্যাপ্ত পানি ও আর্দ্রতা কীভাবে দৈনন্দিন শারীরিক স্বস্তি বজায় রাখে",
    },
    dek: {
      en: "A practical look at hydration, energy, and quiet habits that keep your body feeling balanced.",
      bn: "পানি পান, শারীরিক শক্তি এবং সহজ দৈনন্দিন অভ্যাসের মাধ্যমে শরীরের ভারসাম্য বজায় রাখার ব্যবহারিক আলোচনা।",
    },
    meta: {
      en: "By Dr. Farhana Rahman · 21 October 2026",
      bn: "ডা. ফারহানা রহমান · ২১ অক্টোবর ২০২৬",
    },
    cardMeta: {
      en: "WELLBEING · 5 MIN READ · 21 OCT 2026",
      bn: "সুস্থতা · ৫ মিনিট পাঠ · ২১ অক্টো ২০২৬",
    },
    cardSummary: {
      en: "Quiet hydration habits that support skin comfort, focus and daily balance.",
      bn: "সহজ পানি পানের অভ্যাস যা ত্বকের স্বস্তি ও দৈনন্দিন ভারসাম্য রক্ষা করে।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "When days get busy, mild dehydration shows up subtly—tight skin, low energy, or general restlessness—long before you feel genuinely thirsty.",
          bn: "ব্যস্ত দিনে তৃষ্ণা অনুভব করার আগেই পানির সামান্য ঘাটতি ত্বকের শুষ্কতা, ক্লান্তি বা অস্থিরতার মাধ্যমে প্রকাশ পায়।",
        },
      },
      {
        type: "h2",
        id: "pair-water-with-existing-moments",
        text: {
          en: "Pair water with moments you already have",
          bn: "প্রতিদিনের নিয়মিত অভ্যাসের সাথে পানি পান যুক্ত করুন",
        },
        tocLabel: { en: "Pair with daily habits", bn: "দৈনন্দিন অভ্যাসে যুক্ত করুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Keeping a glass near your desk and drinking steadily with meals works far better than trying to track strict numbers on an app.",
          bn: "কাজের টেবিলে এক গ্লাস পানি রাখা এবং খাবারের সাথে নিয়মিত পানি পান করা যেকোনো জটিল হিসাবের চেয়ে বেশি কার্যকর।",
        },
      },
      {
        type: "h2",
        id: "support-skin-from-outside-too",
        text: {
          en: "Pair internal hydration with gentle external care",
          bn: "ভেতরের পাশাপাশি বাইরের কোমল যত্নও বজায় রাখুন",
        },
        tocLabel: { en: "Gentle external care", bn: "কোমল বাহ্যিক যত্ন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Simple unscented moisturizers applied right after a warm shower lock in softness without heaviness.",
          bn: "গোসলের পরপরই হালকা সুগন্ধিমুক্ত ময়েশ্চারাইজার ব্যবহার করলে ত্বক দীর্ঘ সময় কোমল থাকে।",
        },
      },
    ],
  },
  {
    slug: "how-to-evaluate-online-health-advice",
    publishedAt: "2026-10-14",
    readMinutes: 6,
    primaryCategory: "guides",
    topics: ["guides", "wellbeing"],
    tagSlugs: ["trust", "labels", "clinic-visit"],
    tags: resolveTagLabels(["trust", "labels", "clinic-visit"]),
    author: {
      name: { en: "Surokkha editorial team", bn: "সুরক্ষা সম্পাদকীয় দল" },
      role: { en: "Wellbeing & care desk", bn: "সুস্থতা ও যত্ন বিভাগ" },
    },
    breadcrumbCategory: { en: "Guides", bn: "গাইড" },
    breadcrumbTitle: {
      en: "Evaluating health advice",
      bn: "স্বাস্থ্য তথ্য যাচাই",
    },
    eyebrow: { en: "Guide · 6 min read", bn: "গাইড · ৬ মিনিট পাঠ" },
    title: {
      en: "A calm checklist for evaluating online wellbeing advice",
      bn: "অনলাইনের স্বাস্থ্য ও সুস্থতার পরামর্শ যাচাই করার একটি সহজ তালিকা",
    },
    dek: {
      en: "How to separate thoughtful, evidence-led guidance from loud promises and fear-based claims.",
      bn: "অতিরিক্ত প্রচারণা ও ভীতিসঞ্চারী দাবির ভিড়ে তথ্যনির্ভর ও নির্ভরযোগ্য পরামর্শ চিনে নেওয়ার উপায়।",
    },
    meta: {
      en: "By the Surokkha editorial team · 14 October 2026",
      bn: "সুরক্ষা সম্পাদকীয় দল · ১৪ অক্টোবর ২০২৬",
    },
    cardMeta: {
      en: "GUIDE · 6 MIN READ · 14 OCT 2026",
      bn: "গাইড · ৬ মিনিট পাঠ · ১৪ অক্টো ২০২৬",
    },
    cardSummary: {
      en: "Simple signs that help you trust calm, credible wellbeing information.",
      bn: "নির্ভরযোগ্য ও তথ্যনির্ভর সুস্থতার পরামর্শ চেনার সহজ কিছু লক্ষণ।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Searching for personal health answers late at night often leads to dramatic headlines designed to trigger urgency rather than clarity.",
          bn: "গভীর রাতে অনলাইনে ব্যক্তিগত স্বাস্থ্য সমস্যার উত্তর খুঁজতে গেলে প্রায়ই এমন সব শিরোনাম সামনে আসে যা শান্তির বদলে দুশ্চিন্তা বাড়িয়ে দেয়।",
        },
      },
      {
        type: "h2",
        id: "watch-the-tone-first",
        text: {
          en: "Notice the tone before the claim",
          bn: "দাবির আগে উপস্থাপনার ভাষা লক্ষ্য করুন",
        },
        tocLabel: { en: "Notice the tone", bn: "উপস্থাপনার ভাষা লক্ষ্য করুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Credible guidance explains trade-offs calmly, avoids miraculous overnight promises, and clearly states when a clinician should evaluate symptoms.",
          bn: "বিশ্বাসযোগ্য নির্দেশনা কখনো অলৌকিক সমাধানের দাবি করে না; বরং শান্তভাবে সঠিক তথ্য দেয় এবং প্রয়োজনে চিকিৎসকের পরামর্শ নিতে বলে।",
        },
      },
      {
        type: "h2",
        id: "check-sources-and-dates",
        text: {
          en: "Check who wrote it and when it was updated",
          bn: "লেখক ও হালনাগাদের তারিখ যাচাই করুন",
        },
        tocLabel: { en: "Check sources & dates", bn: "সূত্র ও তারিখ দেখুন" },
      },
      {
        type: "paragraph",
        text: {
          en: "Look for transparent editorial review, plain explanations of ingredients or methods, and up-to-date clinical consensus.",
          bn: "স্বচ্ছ সম্পাদকীয় পর্যালোচনা, সহজ ব্যাখ্যা এবং হালনাগাদ তথ্য রয়েছে কি না তা দেখে নিন।",
        },
      },
    ],
  },
  {
    slug: "supporting-a-partner-through-stress",
    publishedAt: "2026-10-06",
    readMinutes: 5,
    primaryCategory: "relationships",
    topics: ["relationships", "wellbeing"],
    tagSlugs: ["partner-care", "listening", "boundaries"],
    tags: resolveTagLabels(["partner-care", "listening", "boundaries"]),
    author: {
      name: { en: "Tanvir Ahmed", bn: "তানভীর আহমেদ" },
      role: { en: "Relationship writer", bn: "সম্পর্ক বিষয়ক লেখক" },
    },
    breadcrumbCategory: { en: "Relationships", bn: "সম্পর্ক" },
    breadcrumbTitle: {
      en: "Supporting a partner",
      bn: "চাপের সময়ে সঙ্গীর পাশে থাকা",
    },
    eyebrow: {
      en: "Relationships · 5 min read",
      bn: "সম্পর্ক · ৫ মিনিট পাঠ",
    },
    title: {
      en: "Small ways to support a partner during stressful weeks",
      bn: "মানসিক চাপের সপ্তাহগুলোতে সঙ্গীর পাশে থাকার ছোট ছোট উপায়",
    },
    dek: {
      en: "Practical, low-pressure gestures that protect closeness when both people feel stretched thin.",
      bn: "কাজের ও জীবনের ব্যস্ততার মাঝেও সম্পর্কের উষ্ণতা বজায় রাখার সহজ ও আন্তরিক কিছু উপায়।",
    },
    meta: {
      en: "By Tanvir Ahmed · 06 October 2026",
      bn: "তানভীর আহমেদ · ০৬ অক্টোবর ২০২৬",
    },
    cardMeta: {
      en: "RELATIONSHIPS · 5 MIN READ · 06 OCT 2026",
      bn: "সম্পর্ক · ৫ মিনিট পাঠ · ০৬ অক্টো ২০২৬",
    },
    cardSummary: {
      en: "Low-pressure gestures that keep warmth alive during demanding weeks.",
      bn: "ব্যস্ত ও চাপের সময়েও সম্পর্কের আন্তরিকতা ধরে রাখার সহজ উপায়।",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "During exhausting weeks, grand romantic gestures can actually feel like another demand. Quiet reliability—listening without interrupting or taking one chore off their plate—speaks louder.",
          bn: "অতিরিক্ত ক্লান্তির সময়ে বড় কোনো আয়োজনের চেয়ে নীরবে পাশে থাকা, মন দিয়ে শোনা বা ছোট একটি কাজের দায়িত্ব ভাগ করে নেওয়াই অনেক বেশি স্বস্তি দেয়।",
        },
      },
      {
        type: "h2",
        id: "ask-what-kind-of-support-helps",
        text: {
          en: "Ask whether they want comfort or problem-solving",
          bn: "জানতে চান—তাঁরা কি শুধু শোনা চান, নাকি সমাধান",
        },
        tocLabel: { en: "Comfort vs. solutions", bn: "সহানুভূতি বনাম সমাধান" },
      },
      {
        type: "paragraph",
        text: {
          en: "A simple “Do you want me to just listen right now, or think through options together?” prevents misunderstandings and shows genuine attentiveness.",
          bn: "“আমি কি এখন শুধু মন দিয়ে শুনব, নাকি একসাথে সমাধান খুঁজব?”—এই একটি প্রশ্ন অনেক ভুল বোঝাবুঝি দূর করে।",
        },
      },
      {
        type: "h2",
        id: "protect-ten-quiet-minutes",
        text: {
          en: "Protect ten quiet minutes together",
          bn: "একসাথে দশ মিনিটের শান্ত সময় রাখুন",
        },
        tocLabel: { en: "Ten quiet minutes", bn: "দশ মিনিটের শান্ত সময়" },
      },
      {
        type: "paragraph",
        text: {
          en: "Sharing tea with phones in another room creates a calm anchor that carries a couple through even the busiest seasons.",
          bn: "ফোন দূরে রেখে একসাথে এক কাপ চা খাওয়ার দশ মিনিটও ব্যস্ত সময়ে সম্পর্কে গভীর প্রশান্তি এনে দেয়।",
        },
      },
    ],
  },
];

const MONTH_LABELS: Record<string, Record<Language, string>> = {
  "01": { en: "January", bn: "জানুয়ারি" },
  "02": { en: "February", bn: "ফেব্রুয়ারি" },
  "03": { en: "March", bn: "মার্চ" },
  "04": { en: "April", bn: "এপ্রিল" },
  "05": { en: "May", bn: "মে" },
  "06": { en: "June", bn: "জুন" },
  "07": { en: "July", bn: "জুলাই" },
  "08": { en: "August", bn: "আগস্ট" },
  "09": { en: "September", bn: "সেপ্টেম্বর" },
  "10": { en: "October", bn: "অক্টোবর" },
  "11": { en: "November", bn: "নভেম্বর" },
  "12": { en: "December", bn: "ডিসেম্বর" },
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

function toBanglaDigits(value: string): string {
  return value.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function formatMonthKeyLabel(
  monthKey: string,
  language: Language
): string {
  const [year, month] = monthKey.split("-");
  const monthName = MONTH_LABELS[month]?.[language] ?? monthKey;
  if (!year) {
    return monthKey;
  }
  return language === "bn"
    ? `${monthName} ${toBanglaDigits(year)}`
    : `${monthName} ${year}`;
}

export interface MonthlyArchiveItem {
  key: string; // YYYY-MM
  label: Record<Language, string>;
  count: number;
}

export function getMonthlyArchives(
  posts: ArticlePostData[] = BLOG_POSTS
): MonthlyArchiveItem[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const key = post.publishedAt.slice(0, 7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, count]) => ({
      key,
      label: {
        en: formatMonthKeyLabel(key, "en"),
        bn: formatMonthKeyLabel(key, "bn"),
      },
      count,
    }));
}

export interface CategoryWithCount extends CategoryMeta {
  count: number;
}

export function getAllCategoriesWithCounts(
  posts: ArticlePostData[] = BLOG_POSTS
): CategoryWithCount[] {
  return CATEGORY_DEFINITIONS.map((category) => ({
    ...category,
    count: posts.filter((post) => post.topics.includes(category.slug)).length,
  }));
}

export function getCategoryBySlug(slug: string): CategoryMeta | undefined {
  return CATEGORY_DEFINITIONS.find((category) => category.slug === slug);
}

export interface TagWithCount extends TagRef {
  count: number;
}

export function getAllTagsWithCounts(
  posts: ArticlePostData[] = BLOG_POSTS
): TagWithCount[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const slug of post.tagSlugs) {
      counts.set(slug, (counts.get(slug) ?? 0) + 1);
    }
  }

  return TAG_DEFINITIONS.map((tag) => ({
    ...tag,
    count: counts.get(tag.slug) ?? 0,
  }))
    .filter((tag) => tag.count > 0)
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export function getTagBySlug(slug: string): TagRef | undefined {
  return TAG_BY_SLUG.get(slug);
}

export function getPopularPosts(limit = 4): ArticlePostData[] {
  const popular = BLOG_POSTS.filter((post) => post.popular);
  return (popular.length >= limit ? popular : BLOG_POSTS).slice(0, limit);
}

export function getFeaturedPost(): ArticlePostData {
  return BLOG_POSTS.find((post) => post.featured) ?? BLOG_POSTS[0];
}

export function getPostBySlug(slug: string): ArticlePostData | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}

export function getRelatedPosts(currentSlug: string): ArticlePostData[] {
  return BLOG_POSTS.filter((post) => post.slug !== currentSlug).slice(0, 3);
}

export function getAdjacentPosts(currentSlug: string): {
  previous: ArticlePostData | null;
  next: ArticlePostData | null;
} {
  const index = BLOG_POSTS.findIndex((post) => post.slug === currentSlug);
  if (index === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: index > 0 ? BLOG_POSTS[index - 1] : null,
    next: index < BLOG_POSTS.length - 1 ? BLOG_POSTS[index + 1] : null,
  };
}

export function extractTocItems(
  post: ArticlePostData,
  language: Language
): Array<{ id: string; label: string }> {
  return post.blocks
    .filter(
      (block): block is Extract<ArticleBlock, { type: "h2" }> =>
        block.type === "h2"
    )
    .map((block) => ({
      id: block.id,
      label: block.tocLabel[language],
    }));
}

export interface QueryPostsOptions {
  topic?: TopicId;
  tagSlug?: string;
  monthKey?: string;
  query?: string;
  sort?: SortOrder;
  language?: Language;
}

export function queryBlogPosts(
  posts: ArticlePostData[],
  options: QueryPostsOptions
): ArticlePostData[] {
  const topic = options.topic ?? "all";
  const tagSlug = options.tagSlug?.trim() ?? "";
  const monthKey = options.monthKey?.trim() ?? "";
  const normalizedQuery = (options.query ?? "").trim().toLowerCase();
  const sort = options.sort ?? "newest";

  const filtered = posts.filter((post) => {
    if (topic !== "all" && !post.topics.includes(topic)) {
      return false;
    }
    if (tagSlug && !post.tagSlugs.includes(tagSlug)) {
      return false;
    }
    if (monthKey && !post.publishedAt.startsWith(monthKey)) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      post.title.en,
      post.title.bn,
      post.dek.en,
      post.dek.bn,
      post.cardSummary.en,
      post.cardSummary.bn,
      post.breadcrumbCategory.en,
      post.breadcrumbCategory.bn,
      post.author.name.en,
      post.author.name.bn,
      ...post.tags.en,
      ...post.tags.bn,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  const sorted = [...filtered];
  if (sort === "popular") {
    sorted.sort((a, b) => {
      const aPop = a.popular ? 0 : 1;
      const bPop = b.popular ? 0 : 1;
      if (aPop !== bPop) return aPop - bPop;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  } else if (sort === "shortest") {
    sorted.sort((a, b) => a.readMinutes - b.readMinutes);
  } else if (sort === "longest") {
    sorted.sort((a, b) => b.readMinutes - a.readMinutes);
  } else {
    sorted.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  return sorted;
}

export function getPostArtIndex(slug: string): number {
  const index = BLOG_POSTS.findIndex((post) => post.slug === slug);
  return index >= 0 ? index : 0;
}

export function formatPublishedDate(
  isoDate: string,
  language: Language
): string {
  const [year, monthStr, dayStr] = isoDate.split("-");
  const day = Number(dayStr);
  const monthIdx = Number(monthStr) - 1;
  const enMonths = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const bnMonths = [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ];
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  const toBn = (val: string) =>
    val.replace(/\d/g, (digit) => bnDigits[Number(digit)] ?? digit);

  if (!year || Number.isNaN(day) || monthIdx < 0 || monthIdx > 11) {
    return isoDate;
  }

  if (language === "bn") {
    return `${toBn(String(day))} ${bnMonths[monthIdx]} ${toBn(year)}`;
  }
  return `${day} ${enMonths[monthIdx]} ${year}`;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
}

export function paginatePosts<T>(
  items: T[],
  requestedPage: number,
  pageSize = 6
): PaginatedResult<T> {
  const safeSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage || 1)), totalPages);
  const start = (page - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page,
    totalPages,
    totalItems,
  };
}

export function countPostsByTopic(
  posts: ArticlePostData[]
): Record<TopicId, number> {
  const counts: Record<TopicId, number> = {
    all: posts.length,
    guides: 0,
    wellbeing: 0,
    relationships: 0,
    "everyday-care": 0,
    "body-health": 0,
  };

  for (const post of posts) {
    for (const topic of post.topics) {
      counts[topic] += 1;
    }
  }

  return counts;
}

export function toggleBookmarkSlug(
  currentSlugs: string[],
  slug: string
): string[] {
  if (currentSlugs.includes(slug)) {
    return currentSlugs.filter((item) => item !== slug);
  }
  return [slug, ...currentSlugs];
}

export function getArticleHref(article: Pick<ArticlePostData, "slug">): string {
  return `/blog/${article.slug}`;
}

export function buildWhatsAppShareUrl(title: string, url: string): string {
  const message = `${title} — ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
