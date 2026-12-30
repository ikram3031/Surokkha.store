import type { SiteConfigData } from "./api";
import { DEFAULT_SITE_EMAIL, type Language } from "./journal";

export interface EditorialPagesCopy {
  nav: {
    home: string;
    latest: string;
    archive: string;
    guides: string;
    about: string;
    contact: string;
    saved: string;
    getUpdates: string;
    privacyPolicy: string;
  };
  archive: {
    crumbHome: string;
    crumbArchive: string;
    titleBefore: string;
    titleAccent: string;
    searchAndFilters: string;
    sortBy: string;
    sortLatest: string;
    sortPopular: string;
    showingRange: (start: number, end: number, total: number) => string;
    noMatching: string;
    noMatchingHint: string;
    showCount: (total: number) => string;
    viewResults: string;
    allStories: string;
    categoriesHeading: string;
    tagsHeading: string;
    monthlyArchivesHeading: string;
    popularPostsHeading: string;
    newsletterHeading: string;
    newsletterCopy: string;
    newsletterPlaceholder: string;
    newsletterSubmit: string;
    newsletterSubscribed: string;
    newsletterErrorEmpty: string;
    newsletterErrorInvalid: string;
    clearAll: string;
    removeFilter: (label: string) => string;
    searchPlaceholder: string;
    searchAriaLabel: string;
    drawerTitle: string;
    closeLabel: string;
    previousPage: string;
    nextPage: string;
    articlesAriaLabel: string;
    pagesAriaLabel: string;
    loadingLabel: string;
  };
  about: {
    backLink: string;
    eyebrow: string;
    heading: string;
    intro: string;
    whyHeading: string;
    whyBody: string;
    standardHeading: string;
    standardBody: string;
    archiveCta: string;
  };
  contact: {
    backLink: string;
    eyebrow: string;
    heading: string;
    intro: string;
    boxHeading: string;
    email: string;
    sendCta: string;
    storeNote: string;
    phoneLabel: string;
    whatsappLabel: string;
    addressLabel: string;
    socialHeading: string;
    formHeading: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneInputLabel: string;
    phoneInputPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitCta: string;
    submittingCta: string;
    successMessage: string;
    errorRequired: string;
  };
  privacy: {
    backLink: string;
    eyebrow: string;
    heading: string;
    intro: string;
    collectHeading: string;
    collectBody: string;
    notDoHeading: string;
    notDoBody: string;
    questionsHeading: string;
    questionsBefore: string;
    email: string;
    questionsAfter: string;
  };
}

export const EDITORIAL_PAGES_COPY: Record<Language, EditorialPagesCopy> = {
  en: {
    nav: {
      home: "Home",
      latest: "Latest",
      archive: "Archive",
      guides: "Guides",
      about: "About",
      contact: "Contact",
      saved: "Saved",
      getUpdates: "Get updates",
      privacyPolicy: "Privacy policy",
    },
    archive: {
      crumbHome: "Journal home",
      crumbArchive: "Archive",
      titleBefore: "Journal ",
      titleAccent: "archive",
      searchAndFilters: "Search & filters",
      sortBy: "Sort by",
      sortLatest: "Latest",
      sortPopular: "Popular",
      showingRange: (start, end, total) =>
        `Showing ${start}–${end} of ${total} ${total === 1 ? "story" : "stories"}`,
      noMatching: "No matching stories",
      noMatchingHint: "Try a different keyword or clear your filters.",
      showCount: (total) =>
        `Show ${total} ${total === 1 ? "story" : "stories"}`,
      viewResults: "View results",
      allStories: "All stories",
      categoriesHeading: "Categories",
      tagsHeading: "Tags",
      monthlyArchivesHeading: "Monthly archives",
      popularPostsHeading: "Popular posts",
      newsletterHeading: "Journal newsletter",
      newsletterCopy: "Get new guides and stories in your inbox.",
      newsletterPlaceholder: "Email address",
      newsletterSubmit: "Subscribe",
      newsletterSubscribed: "✓ You’re subscribed.",
      newsletterErrorEmpty: "⚠ Please enter your email address.",
      newsletterErrorInvalid:
        "⚠ Please enter a valid email address and try again.",
      clearAll: "Clear all",
      removeFilter: (label) => `Remove ${label}`,
      searchPlaceholder: "Search articles…",
      searchAriaLabel: "Search articles",
      drawerTitle: "Search & filters",
      closeLabel: "Close",
      previousPage: "Previous",
      nextPage: "Next",
      articlesAriaLabel: "Articles",
      pagesAriaLabel: "Pages",
      loadingLabel: "Loading articles…",
    },
    about: {
      backLink: "← Back to the journal",
      eyebrow: "About the journal",
      heading: "Care, with clarity.",
      intro:
        "The Surokkha journal is a calm place for practical, respectful guidance on wellbeing, relationships and everyday care.",
      whyHeading: "Why we write",
      whyBody:
        "Personal questions deserve clear answers without judgement or unnecessary noise. Every guide is written to be useful, private and easy to understand.",
      standardHeading: "Our standard",
      standardBody:
        "We keep the tone adult, reassuring and evidence-aware. When a question needs professional support, we say so clearly.",
      archiveCta: "Browse the archive →",
    },
    contact: {
      backLink: "← Journal home",
      eyebrow: "Get in touch",
      heading: "We are listening.",
      intro:
        "Have a question about an article, a correction or a topic you would like us to cover?",
      boxHeading: "Reach the editorial team",
      email: DEFAULT_SITE_EMAIL,
      sendCta: "Send an email →",
      storeNote:
        "We respond to every note privately during business hours.",
      phoneLabel: "Phone",
      whatsappLabel: "WhatsApp",
      addressLabel: "Address",
      socialHeading: "Follow us",
      formHeading: "Send a message",
      nameLabel: "Full name",
      namePlaceholder: "Your full name",
      emailLabel: "Email address",
      emailPlaceholder: "you@example.com",
      phoneInputLabel: "Phone (optional)",
      phoneInputPlaceholder: "+880 1XXX-XXXXXX",
      messageLabel: "Message",
      messagePlaceholder: "How can we help?",
      submitCta: "Send message",
      submittingCta: "Sending…",
      successMessage: "Thank you. Your message has been sent to our team.",
      errorRequired:
        "Please fill in your name, a valid email address, and your message.",
    },
    privacy: {
      backLink: "← Journal home",
      eyebrow: "Privacy",
      heading: "Your reading stays yours.",
      intro:
        "This journal is designed to be useful without asking for more personal information than necessary.",
      collectHeading: "What we collect",
      collectBody:
        "We may receive basic technical information needed to keep the site secure and working. Newsletter subscriptions, when enabled, use the email address you provide for journal updates.",
      notDoHeading: "What we do not do",
      notDoBody:
        "We do not sell personal information. We do not use sensitive article interests to make assumptions about you.",
      questionsHeading: "Questions",
      questionsBefore: "For privacy questions, contact ",
      email: DEFAULT_SITE_EMAIL,
      questionsAfter: ".",
    },
  },
  bn: {
    nav: {
      home: "হোম",
      latest: "সাম্প্রতিক",
      archive: "আর্কাইভ",
      guides: "গাইড",
      about: "আমাদের সম্পর্কে",
      contact: "যোগাযোগ",
      saved: "সংরক্ষিত",
      getUpdates: "আপডেট নিন",
      privacyPolicy: "গোপনীয়তা নীতি",
    },
    archive: {
      crumbHome: "জার্নাল হোম",
      crumbArchive: "আর্কাইভ",
      titleBefore: "জার্নাল ",
      titleAccent: "আর্কাইভ",
      searchAndFilters: "খুঁজুন ও ফিল্টার",
      sortBy: "সাজান",
      sortLatest: "সর্বশেষ",
      sortPopular: "জনপ্রিয়",
      showingRange: (start, end, total) =>
        `${total}টি লেখার মধ্যে ${start}–${end} দেখানো হচ্ছে`,
      noMatching: "কোনো লেখা পাওয়া যায়নি",
      noMatchingHint: "অন্য কোনো শব্দ দিয়ে খুঁজুন বা ফিল্টার মুছে ফেলুন।",
      showCount: (total) => `${total}টি লেখা দেখুন`,
      viewResults: "ফলাফল দেখুন",
      allStories: "সব লেখা",
      categoriesHeading: "বিভাগসমূহ",
      tagsHeading: "ট্যাগসমূহ",
      monthlyArchivesHeading: "মাসিক আর্কাইভ",
      popularPostsHeading: "জনপ্রিয় লেখা",
      newsletterHeading: "জার্নাল নিউজলেটার",
      newsletterCopy: "নতুন গাইড ও লেখা সরাসরি আপনার ইনবক্সে পান।",
      newsletterPlaceholder: "ইমেইল ঠিকানা",
      newsletterSubmit: "সাবস্ক্রাইব",
      newsletterSubscribed: "✓ আপনি সাবস্ক্রাইব করেছেন।",
      newsletterErrorEmpty: "⚠ অনুগ্রহ করে আপনার ইমেইল ঠিকানা লিখুন।",
      newsletterErrorInvalid:
        "⚠ অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখে আবার চেষ্টা করুন।",
      clearAll: "সব মুছুন",
      removeFilter: (label) => `${label} সরান`,
      searchPlaceholder: "লেখা খুঁজুন…",
      searchAriaLabel: "লেখা খুঁজুন",
      drawerTitle: "খুঁজুন ও ফিল্টার",
      closeLabel: "বন্ধ করুন",
      previousPage: "পূর্ববর্তী",
      nextPage: "পরবর্তী",
      articlesAriaLabel: "লেখাসমূহ",
      pagesAriaLabel: "পৃষ্ঠাসমূহ",
      loadingLabel: "লেখা লোড হচ্ছে…",
    },
    about: {
      backLink: "← জার্নালে ফিরে যান",
      eyebrow: "জার্নাল সম্পর্কে",
      heading: "যত্ন, স্পষ্টতার সাথে।",
      intro:
        "সুরক্ষা জার্নাল হলো সুস্থতা, সম্পর্ক এবং দৈনন্দিন যত্ন নিয়ে বাস্তবসম্মত ও সম্মানজনক নির্দেশনার একটি শান্ত পরিসর।",
      whyHeading: "আমরা কেন লিখি",
      whyBody:
        "ব্যক্তিগত প্রশ্নগুলোর উত্তর হওয়া উচিত কোনো বিচার বা অপ্রয়োজনীয় কোলাহল ছাড়া। প্রতিটি গাইড লেখা হয় কার্যকর, গোপনীয় এবং সহজে বোঝার মতো করে।",
      standardHeading: "আমাদের মানদণ্ড",
      standardBody:
        "আমাদের ভাষা সবসময় পরিণত, আশ্বস্তকারী এবং তথ্য-সচেতন। যখন কোনো প্রশ্নে পেশাদার চিকিৎসকের সহায়তা প্রয়োজন হয়, আমরা তা স্পষ্টভাবেই বলে দিই।",
      archiveCta: "আর্কাইভ দেখুন →",
    },
    contact: {
      backLink: "← জার্নাল হোম",
      eyebrow: "যোগাযোগ করুন",
      heading: "আমরা শুনছি।",
      intro:
        "কোনো লেখা নিয়ে প্রশ্ন, সংশোধনী বা এমন কোনো বিষয় আছে যা আপনি চান আমরা লিখি?",
      boxHeading: "সম্পাদকীয় দলের সাথে যোগাযোগ",
      email: DEFAULT_SITE_EMAIL,
      sendCta: "ইমেইল পাঠান →",
      storeNote:
        "আমরা প্রতিটি বার্তার উত্তর গোপনীয়তার সাথে দিয়ে থাকি।",
      phoneLabel: "ফোন",
      whatsappLabel: "হোয়াটসঅ্যাপ",
      addressLabel: "ঠিকানা",
      socialHeading: "আমাদের অনুসরণ করুন",
      formHeading: "বার্তা পাঠান",
      nameLabel: "পুরো নাম",
      namePlaceholder: "আপনার নাম",
      emailLabel: "ইমেইল ঠিকানা",
      emailPlaceholder: "you@example.com",
      phoneInputLabel: "ফোন (ঐচ্ছিক)",
      phoneInputPlaceholder: "+880 1XXX-XXXXXX",
      messageLabel: "বার্তা",
      messagePlaceholder: "আপনি কীভাবে সাহায্য পেতে চান?",
      submitCta: "বার্তা পাঠান",
      submittingCta: "পাঠানো হচ্ছে…",
      successMessage: "ধন্যবাদ। আপনার বার্তাটি আমাদের দলের কাছে পৌঁছেছে।",
      errorRequired:
        "অনুগ্রহ করে আপনার নাম, সঠিক ইমেইল ঠিকানা এবং বার্তা লিখুন।",
    },
    privacy: {
      backLink: "← জার্নাল হোম",
      eyebrow: "গোপনীয়তা",
      heading: "আপনার পাঠ আপনারই থাকে।",
      intro:
        "এই জার্নালটি এমনভাবে তৈরি করা হয়েছে যেন প্রয়োজনের চেয়ে বেশি কোনো ব্যক্তিগত তথ্য না চেয়েই এটি আপনার কাজে আসে।",
      collectHeading: "আমরা কী সংগ্রহ করি",
      collectBody:
        "সাইটটি নিরাপদ ও সচল রাখার জন্য প্রয়োজনীয় সাধারণ কারিগরি তথ্য আমরা পেতে পারি। নিউজলেটার চালু থাকলে, আপনার দেওয়া ইমেইল কেবল জার্নালের আপডেট পাঠানোর জন্য ব্যবহৃত হয়।",
      notDoHeading: "আমরা যা করি না",
      notDoBody:
        "আমরা কখনো ব্যক্তিগত তথ্য বিক্রি করি না। সংবেদনশীল লেখার আগ্রহের ভিত্তিতে আমরা আপনার সম্পর্কে কোনো অনুমান তৈরি করি না।",
      questionsHeading: "প্রশ্ন আছে?",
      questionsBefore: "গোপনীয়তা-সম্পর্কিত যেকোনো প্রশ্নে যোগাযোগ করুন ",
      email: DEFAULT_SITE_EMAIL,
      questionsAfter: " ঠিকানায়।",
    },
  },
};

// Merges dynamic storefront CMS values into the editorial pages bilingual copy
export const mergeEditorialPagesCopy = (
  language: Language,
  siteConfig?: SiteConfigData | null
): EditorialPagesCopy => {
  const base = EDITORIAL_PAGES_COPY[language];
  if (!siteConfig) return base;

  const email = siteConfig.contact?.email?.trim() || DEFAULT_SITE_EMAIL;
  const aboutOverride =
    language === "bn"
      ? siteConfig.cms?.aboutBn?.trim() || siteConfig.cms?.about?.trim()
      : siteConfig.cms?.about?.trim();
  const brandName = siteConfig.name?.trim();
  const introFallback = brandName
    ? base.about.intro.replace(/Surokkha|সুরক্ষা/g, brandName)
    : base.about.intro;

  return {
    ...base,
    about: {
      ...base.about,
      intro: aboutOverride || introFallback,
    },
    contact: {
      ...base.contact,
      email,
    },
    privacy: {
      ...base.privacy,
      email,
    },
  };
};
