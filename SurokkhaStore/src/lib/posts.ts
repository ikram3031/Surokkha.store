import type { Language } from "./journal";

export type TopicId = string;

export type CategorySlug = string;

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

export interface CategoryMeta {
  id?: string;
  slug: string;
  name: Record<Language, string>;
  description?: Record<Language, string>;
}

export interface AdjacentPostRef {
  slug: string;
  title: Record<Language, string>;
  eyebrow?: Record<Language, string>;
}

export interface ArticlePostData {
  slug: string;
  featured?: boolean;
  popular?: boolean;
  publishedAt: string;
  readMinutes: number;
  primaryCategory: CategorySlug;
  topics: CategorySlug[];
  categoryMeta?: CategoryMeta[];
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
  coverImageAlt?: string;
  views?: number;
  allowComments?: boolean;
  htmlContent?: Record<Language, string>;
  blocks: ArticleBlock[];
}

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
  commentsHeading: string;
  commentsLoading: string;
  commentsEmpty: string;
  commentsClosed: string;
  commentFormHeading: string;
  commentNameLabel: string;
  commentNamePlaceholder: string;
  commentEmailLabel: string;
  commentEmailPlaceholder: string;
  commentBodyLabel: string;
  commentBodyPlaceholder: string;
  commentSubmit: string;
  commentSubmitting: string;
  commentSuccess: string;
  commentErrorRequired: string;
  commentStaffBadge: string;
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
    commentsHeading: "Reader comments",
    commentsLoading: "Loading comments…",
    commentsEmpty: "No comments yet. Share a calm, respectful thought below.",
    commentsClosed: "Comments are closed for this article.",
    commentFormHeading: "Leave a comment",
    commentNameLabel: "Your name",
    commentNamePlaceholder: "Enter your name",
    commentEmailLabel: "Email (optional, kept private)",
    commentEmailPlaceholder: "you@example.com",
    commentBodyLabel: "Comment",
    commentBodyPlaceholder: "Write your question or thought…",
    commentSubmit: "Post comment",
    commentSubmitting: "Posting…",
    commentSuccess: "Thanks! Your comment is awaiting review.",
    commentErrorRequired:
      "Please enter your name and a comment of at least 3 characters.",
    commentStaffBadge: "Editorial team",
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
    commentsHeading: "পাঠকদের মতামত",
    commentsLoading: "মন্তব্য লোড হচ্ছে…",
    commentsEmpty: "এখনও কোনো মন্তব্য নেই। নিচে আপনার সম্মানজনক মতামত লিখুন।",
    commentsClosed: "এই লেখায় মন্তব্য করা বন্ধ রয়েছে।",
    commentFormHeading: "মন্তব্য করুন",
    commentNameLabel: "আপনার নাম",
    commentNamePlaceholder: "আপনার নাম লিখুন",
    commentEmailLabel: "ইমেইল (ঐচ্ছিক, গোপন রাখা হবে)",
    commentEmailPlaceholder: "you@example.com",
    commentBodyLabel: "মন্তব্য",
    commentBodyPlaceholder: "আপনার প্রশ্ন বা মতামত লিখুন…",
    commentSubmit: "মন্তব্য পাঠান",
    commentSubmitting: "পাঠানো হচ্ছে…",
    commentSuccess: "ধন্যবাদ! আপনার মন্তব্যটি পর্যালোচনার অপেক্ষায় রয়েছে।",
    commentErrorRequired:
      "অনুগ্রহ করে আপনার নাম ও অন্তত ৩ অক্ষরের একটি মন্তব্য লিখুন।",
    commentStaffBadge: "সম্পাদনা দল",
  },
};

export interface BlogNavCopy {
  navHome: string;
  navArchive: string;
  navCategories: string;
  navSaved: string;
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
  sidebarAllArchives: string;
  viewFullArchive: string;
  savedPageEyebrow: string;
  savedPageHeading: string;
  savedPageIntro: string;
  savedLoading: string;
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
      "Try a broader keyword or clear your month or topic filter.",
    resetFilters: "Reset filters",
    readFullGuide: "Read full guide",
    readStory: "Read story →",
    coverStoryEyebrow: "Lead guide · Featured edition",
    latestDeskEyebrow: "Latest from the journal",
    latestDeskHeading: "Recent dispatches",
    latestDeskIntro:
      "Calm, evidence-led writing on wellbeing, relationships, and everyday care. Browse by category, tag, or monthly archive.",
    archivePageEyebrow: "Complete editorial archive",
    archivePageHeading: "Journal archive",
    archivePageIntro:
      "Every published guide and essay in the journal—filter by category, tag, publication month, or search in English and বাংলা.",
    categoryEyebrow: "Category archive",
    tagEyebrow: "Tag archive",
    tagIntro: (tagLabel) =>
      `All guides and essays tagged with “${tagLabel}” across the journal.`,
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
    sidebarAllArchives: "All months",
    viewFullArchive: "Explore full archive →",
    savedPageEyebrow: "Your private reading list",
    savedPageHeading: "Saved articles",
    savedPageIntro:
      "Guides you bookmarked on this device. Stored locally in your browser only—never uploaded or tracked.",
    savedLoading: "Loading your saved articles…",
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
      "অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা ফিল্টার রিসেট করুন।",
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
      "জার্নালে প্রকাশিত সকল গাইড ও প্রবন্ধ—বিভাগ, ট্যাগ, মাস অথবা বাংলা ও ইংরেজি সার্চের মাধ্যমে খুঁজুন।",
    categoryEyebrow: "বিভাগ আর্কাইভ",
    tagEyebrow: "ট্যাগ আর্কাইভ",
    tagIntro: (tagLabel) =>
      `জার্নালে “${tagLabel}” ট্যাগযুক্ত সকল গাইড ও প্রবন্ধ।`,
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
    sidebarAllArchives: "সব মাস",
    viewFullArchive: "সম্পূর্ণ আর্কাইভ দেখুন →",
    savedPageEyebrow: "আপনার ব্যক্তিগত পাঠতালিকা",
    savedPageHeading: "সংরক্ষিত লেখাসমূহ",
    savedPageIntro:
      "এই ডিভাইসে আপনি যে গাইডগুলো সংরক্ষণ করেছেন। এটি কেবল আপনার ব্রাউজারেই থাকে—কোনো সার্ভারে জমা হয় না।",
    savedLoading: "সংরক্ষিত লেখাগুলো লোড হচ্ছে…",
    savedEmptyHeading: "এখনও কোনো লেখা সংরক্ষিত নেই।",
    savedEmptyBody:
      "যেকোনো লেখায় সংরক্ষণ বাটনে চাপ দিলে তা আপনার ব্যক্তিগত তালিকায় যুক্ত হবে।",
    browseJournalCta: "আর্কাইভ দেখুন",
    backToJournal: "← জার্নালে ফিরে যান",
    removeBookmark: "সংরক্ষণ সরান",
    bookmarkArticle: "সংরক্ষণ করুন",
  },
};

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
const H2_PATTERN = /<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi;
const EXISTING_ID_PATTERN = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i;

// Converts Western ASCII digits into Bangla numerals
const toBanglaDigits = (value: string): string =>
  value.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);

// Strips HTML tags into normalized plain text
const stripHtmlTags = (raw: string): string =>
  String(raw || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Decodes common HTML entities in extracted heading labels
const decodeBasicEntities = (raw: string): string =>
  String(raw || "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ");

// Produces a URL-safe anchor slug supporting Latin and Bangla characters
const slugifyHeadingText = (raw: string, index: number): string => {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `section-${index + 1}`;
};

// Resolves a unique heading anchor ID preserving any existing id attribute
const resolveUniqueHeadingId = (
  attrs: string,
  label: string,
  index: number,
  usedIds: Set<string>
): string => {
  const existingMatch = attrs.match(EXISTING_ID_PATTERN);
  const existingId = (existingMatch?.[1] || existingMatch?.[2] || existingMatch?.[3] || "").trim();
  if (existingId) {
    usedIds.add(existingId);
    return existingId;
  }
  const baseId = slugifyHeadingText(label, index);
  let candidate = baseId;
  let suffix = 2;
  while (usedIds.has(candidate)) {
    candidate = `${baseId}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(candidate);
  return candidate;
};

// Injects deterministic id attributes onto h2 elements for TOC anchor scrolling
export const injectHeadingIdsToHtml = (html: string): string => {
  if (!html) return "";
  const usedIds = new Set<string>();
  let headingIndex = 0;
  return html.replace(H2_PATTERN, (fullMatch, attrs: string, innerHtml: string) => {
    const label = decodeBasicEntities(stripHtmlTags(innerHtml));
    const currentIndex = headingIndex;
    headingIndex += 1;
    if (EXISTING_ID_PATTERN.test(attrs)) {
      resolveUniqueHeadingId(attrs, label, currentIndex, usedIds);
      return fullMatch;
    }
    const id = resolveUniqueHeadingId(attrs, label, currentIndex, usedIds);
    return `<h2${attrs} id="${id}">${innerHtml}</h2>`;
  });
};

// Formats a YYYY-MM month key into a localized month and year label
export const formatMonthKeyLabel = (
  monthKey: string,
  language: Language
): string => {
  const [year, month] = monthKey.split("-");
  const monthName = MONTH_LABELS[month]?.[language] ?? monthKey;
  if (!year) {
    return monthKey;
  }
  return language === "bn"
    ? `${monthName} ${toBanglaDigits(year)}`
    : `${monthName} ${year}`;
};

// Formats a tag slug into a readable fallback label
export const formatTagFallbackLabel = (slug: string): string => {
  const cleaned = String(slug || "").trim().replace(/[-_]+/g, " ");
  if (!cleaned) return slug;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

// Extracts table-of-contents entries from HTML h2 headings or structured blocks
export const extractTocItems = (
  post: ArticlePostData,
  language: Language
): Array<{ id: string; label: string }> => {
  const html = post.htmlContent?.[language] || "";
  if (html) {
    const usedIds = new Set<string>();
    const items: Array<{ id: string; label: string }> = [];
    let headingIndex = 0;
    html.replace(H2_PATTERN, (_fullMatch, attrs: string, innerHtml: string) => {
      const label = decodeBasicEntities(stripHtmlTags(innerHtml));
      const id = resolveUniqueHeadingId(attrs, label, headingIndex, usedIds);
      headingIndex += 1;
      if (label) {
        items.push({ id, label });
      }
      return "";
    });
    if (items.length > 0) {
      return items;
    }
  }
  return post.blocks
    .filter(
      (block): block is Extract<ArticleBlock, { type: "h2" }> =>
        block.type === "h2"
    )
    .map((block) => ({
      id: block.id,
      label: block.tocLabel[language],
    }));
};

export interface QueryPostsOptions {
  topic?: TopicId;
  tagSlug?: string;
  monthKey?: string;
  query?: string;
  sort?: SortOrder;
  language?: Language;
}

// Filters and sorts an article list purely in memory for local helpers and tests
export const queryBlogPosts = (
  posts: ArticlePostData[],
  options: QueryPostsOptions
): ArticlePostData[] => {
  const topic = options.topic ?? "all";
  const tagSlug = options.tagSlug?.trim().toLowerCase() ?? "";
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
      const aViews = a.views ?? (a.popular ? 1 : 0);
      const bViews = b.views ?? (b.popular ? 1 : 0);
      if (aViews !== bViews) return bViews - aViews;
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
};

// Formats an ISO date or timestamp into a localized display date
export const formatPublishedDate = (
  isoDate: string,
  language: Language
): string => {
  const datePart = String(isoDate || "").slice(0, 10);
  const [year, monthStr, dayStr] = datePart.split("-");
  const day = Number(dayStr);
  const monthIdx = Number(monthStr) - 1;
  const monthKeys = [
    "01",
    "02",
    "03",
    "04",
    "05",
    "06",
    "07",
    "08",
    "09",
    "10",
    "11",
    "12",
  ];
  if (!year || Number.isNaN(day) || monthIdx < 0 || monthIdx > 11) {
    return isoDate;
  }
  const monthName = MONTH_LABELS[monthKeys[monthIdx]][language];
  if (language === "bn") {
    return `${toBanglaDigits(String(day))} ${monthName} ${toBanglaDigits(year)}`;
  }
  return `${day} ${monthName} ${year}`;
};

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
}

// Slices an array into a bounded page result with clamped page index
export const paginatePosts = <T>(
  items: T[],
  requestedPage: number,
  pageSize = 6
): PaginatedResult<T> => {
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
};

// Counts posts across each topic present in the given article list
export const countPostsByTopic = (
  posts: ArticlePostData[]
): Record<string, number> => {
  const counts: Record<string, number> = { all: posts.length };
  for (const post of posts) {
    for (const topic of post.topics) {
      counts[topic] = (counts[topic] ?? 0) + 1;
    }
  }
  return counts;
};

// Adds or removes an article slug from the saved bookmarks array
export const toggleBookmarkSlug = (
  currentSlugs: string[],
  slug: string
): string[] => {
  if (currentSlugs.includes(slug)) {
    return currentSlugs.filter((item) => item !== slug);
  }
  return [slug, ...currentSlugs];
};

// Builds the internal storefront path for an article
export const getArticleHref = (article: Pick<ArticlePostData, "slug">): string =>
  `/blog/${article.slug}`;

// Builds a prefilled WhatsApp share URL for an article title and link
export const buildWhatsAppShareUrl = (title: string, url: string): string => {
  const message = `${title} — ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
};
