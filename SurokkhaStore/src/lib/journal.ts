export type Language = "en" | "bn";

// Fall back to English for an unsupported or missing language preference.
export const normalizeLanguage = (value: unknown): Language =>
  value === "bn" ? "bn" : "en";

export type CategoryId =
  | "all"
  | "wellbeing"
  | "relationships"
  | "everyday-care"
  | "guides";

export interface JournalArticle {
  id: string;
  slug: string;
  categories: Exclude<CategoryId, "all">[];
  meta: Record<Language, string>;
  title: Record<Language, string>;
  excerpt: Record<Language, string>;
  readCta: Record<Language, string>;
  body: Record<Language, string[]>;
  takeaways: Record<Language, string[]>;
}

export interface TrustItem {
  id: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
}

export interface CategoryOption {
  id: CategoryId;
  label: Record<Language, string>;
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
}

export const SUROKKHA_LOGO_SRC =
  "/assets/aistudio/surokkha_dark_4000w_a0299ea3.png";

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
      "Have a question you would like us to explore calmly in a future guide? Write to our editorial team at journal@surokkha.care.",
      "We read every note privately and use reader questions to shape clear, evidence-led guides.",
    ],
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
      "ভবিষ্যতের কোনো গাইডে আপনি কোন প্রশ্নটির শান্ত ও তথ্যনির্ভর উত্তর পেতে চান? আমাদের লিখুন journal@surokkha.care ঠিকানায়।",
      "আমরা প্রতিটি বার্তা গোপনীয়তার সাথে পড়ি এবং পাঠকদের প্রশ্ন থেকেই আমাদের গাইড তৈরি করি।",
    ],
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

export const CATEGORIES: CategoryOption[] = [
  { id: "all", label: { en: "All stories", bn: "সব লেখা" } },
  { id: "wellbeing", label: { en: "Wellbeing", bn: "সুস্থতা" } },
  { id: "relationships", label: { en: "Relationships", bn: "সম্পর্ক" } },
  { id: "everyday-care", label: { en: "Everyday care", bn: "দৈনন্দিন যত্ন" } },
  { id: "guides", label: { en: "Guides", bn: "গাইড" } },
];

export const FEATURED_ARTICLE: JournalArticle = {
  id: "featured-conversations",
  slug: "better-wellbeing-conversations",
  categories: ["guides", "relationships"],
  meta: {
    en: "GUIDE · 6 MIN READ · 12 DEC 2026",
    bn: "গাইড · ৬ মিনিট পাঠ · ১২ ডিসে ২০২৬",
  },
  title: {
    en: "How to make space for better wellbeing conversations",
    bn: "সুস্থতা নিয়ে স্বস্তিদায়ক কথোপকথনের পরিসর তৈরি",
  },
  excerpt: {
    en: "Good care begins with a question asked without pressure. Here is a simple, private framework for starting conversations with clarity and respect.",
    bn: "ভালো যত্ন শুরু হয় কোনো চাপ ছাড়া করা একটি প্রশ্ন থেকে। স্পষ্টতা ও সম্মানের সাথে কথোপকথন শুরু করার একটি সহজ, ব্যক্তিগত রূপরেখা।",
  },
  readCta: {
    en: "Read the article",
    bn: "লেখাটি পড়ুন",
  },
  body: {
    en: [
      "Most people avoid sensitive wellbeing conversations not because they do not care, but because they worry about choosing the wrong moment or saying something clumsy. Waiting for a perfect script rarely helps; choosing a calm setting almost always does.",
      "Start when neither person feels rushed or tired. Naming the intention early—'I want us to feel more comfortable talking about this, no rush to solve anything tonight'—lowers defensiveness and turns a heavy topic into a shared check-in.",
      "Keep questions open and grounded in comfort rather than assumptions. Asking 'What helps you feel most at ease?' invites honesty far better than guessing what the other person needs.",
    ],
    bn: [
      "অধিকাংশ মানুষ সংবেদনশীল সুস্থতা নিয়ে কথা বলা এড়িয়ে চলেন যত্নের অভাবে নয়, বরং ভুল সময় বা ভুল শব্দ বেছে নেওয়ার ভয়ে। নিখুঁত সংলাপের অপেক্ষা করার চেয়ে একটি শান্ত পরিবেশ বেছে নেওয়া অনেক বেশি কার্যকর।",
      "এমন একটি সময় বেছে নিন যখন কেউই তাড়াহুড়োয় বা ক্লান্ত নন। শুরুতেই উদ্দেশ্য পরিষ্কার করে বলুন—'আমরা যেন বিষয়টি নিয়ে আরও স্বচ্ছন্দে কথা বলতে পারি, আজই সব সমাধান করার কোনো তাড়া নেই'—এটি মানসিক চাপ অনেকটা কমিয়ে দেয়।",
      "অনুমানের ওপর ভিত্তি না করে সহজ ও খোলামেলা প্রশ্ন করুন। 'কোন বিষয়টি তোমাকে সবচেয়ে বেশি স্বস্তি দেয়?'—এই ধরনের প্রশ্ন আন্তরিকতা বাড়ায়।",
    ],
  },
  takeaways: {
    en: [
      "Choose a quiet, unhurried moment outside of stressful situations.",
      "State your caring intention before asking personal questions.",
      "Revisit the conversation gradually—clarity grows over small check-ins.",
    ],
    bn: [
      "মানসিক চাপহীন ও শান্ত একটি সময় বেছে নিন।",
      "ব্যক্তিগত প্রশ্নের আগে আপনার যত্নশীল উদ্দেশ্য পরিষ্কার করুন।",
      "একবারে সব শেষ না করে ধাপে ধাপে কথা বলুন।",
    ],
  },
};

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    id: "privacy-first-care",
    slug: "what-privacy-first-care-should-feel-like",
    categories: ["wellbeing", "everyday-care"],
    meta: {
      en: "WELLBEING · 5 MIN READ",
      bn: "সুস্থতা · ৫ মিনিট পাঠ",
    },
    title: {
      en: "What privacy-first care should feel like",
      bn: "গোপনীয়তা-কেন্দ্রিক যত্ন কেমন হওয়া উচিত",
    },
    excerpt: {
      en: "A calm look at the small choices that make personal care feel more comfortable.",
      bn: "যে ছোট ছোট পছন্দ ব্যক্তিগত যত্নকে আরও স্বস্তিদায়ক করে তোলে, তার ওপর একটি শান্ত দৃষ্টিপাত।",
    },
    readCta: {
      en: "Read story →",
      bn: "লেখাটি পড়ুন →",
    },
    body: {
      en: [
        "Privacy in personal care is more than discreet packaging or quiet browser tabs—it is the feeling that your boundaries are anticipated before you have to ask for them.",
        "Notice the small signals: plain language instead of clinical intimidation, transparent ingredient lists, and spaces that respect your pace without pushing urgency.",
        "When care feels unhurried and respectful, making informed decisions stops feeling like a chore and becomes a steady everyday habit.",
      ],
      bn: [
        "ব্যক্তিগত যত্নে গোপনীয়তা মানে কেবল সাধারণ মোড়ক নয়—এর অর্থ হলো আপনার সীমারেখা ও স্বাচ্ছন্দ্যকে আগে থেকেই সম্মান জানানো।",
        "ছোট দিকগুলো লক্ষ্য করুন: জটিল শব্দের বদলে সহজ ভাষা, স্বচ্ছ উপাদানের তালিকা এবং তাড়াহুড়ো না করে আপনার সময়কে গুরুত্ব দেওয়া।",
        "যখন যত্ন হয় শান্ত ও সম্মানজনক, তখন সচেতন সিদ্ধান্ত নেওয়া দৈনন্দিন অভ্যাসে পরিণত হয়।",
      ],
    },
    takeaways: {
      en: [
        "Look for clear, calm explanations rather than fear-based language.",
        "Respectful care gives you full context without pressuring quick choices.",
        "Comfort and discretion belong together at every step.",
      ],
      bn: [
        "ভীতির বদলে শান্ত ও স্পষ্ট ব্যাখ্যা খুঁজুন।",
        "সম্মানজনক যত্ন তাড়াহুড়ো না করে সঠিক তথ্য দেয়।",
        "স্বস্তি ও গোপনীয়তা প্রতিটি ধাপে একসাথে থাকা উচিত।",
      ],
    },
  },
  {
    id: "reading-product-labels",
    slug: "simple-guide-to-reading-product-labels",
    categories: ["guides", "everyday-care"],
    meta: {
      en: "GUIDE · 4 MIN READ",
      bn: "গাইড · ৪ মিনিট পাঠ",
    },
    title: {
      en: "A simple guide to reading product labels",
      bn: "পণ্যের লেবেল পড়ার একটি সহজ গাইড",
    },
    excerpt: {
      en: "The useful details to notice, without getting lost in unnecessary jargon.",
      bn: "অপ্রয়োজনীয় জটিল শব্দে না হারিয়ে যে দরকারি তথ্যগুলো লক্ষ্য করা প্রয়োজন।",
    },
    readCta: {
      en: "Read story →",
      bn: "লেখাটি পড়ুন →",
    },
    body: {
      en: [
        "Product labels are often crowded with marketing claims on the front while the genuinely useful information sits quietly on the back in small print.",
        "Focus first on three essentials: the primary base ingredients, fragrance or sensitizer disclosures, and storage or expiry guidance. Everything else is secondary.",
        "If a label leaves you unsure, prefer shorter, plainly described formulations tested for everyday skin comfort.",
      ],
      bn: [
        "পণ্যের সামনের দিকে প্রায়ই চটকদার প্রচারণা থাকে, অথচ সত্যিকারের দরকারি তথ্যগুলো পেছনের দিকে ছোট অক্ষরে লেখা থাকে।",
        "প্রথমে তিনটি বিষয়ে নজর দিন: মূল উপাদান, সুগন্ধি বা সংবেদনশীল উপাদানের উল্লেখ এবং সংরক্ষণ ও মেয়াদের তারিখ। বাকি সবকিছুই গৌণ।",
        "কোনো লেবেল নিয়ে দ্বিধা থাকলে সহজভাবে বর্ণিত ও সংক্ষিপ্ত উপাদানের পণ্য বেছে নেওয়াই নিরাপদ।",
      ],
    },
    takeaways: {
      en: [
        "Read the back panel first: base ingredients appear in order of concentration.",
        "Check for fragrance-free or dermatologically tested markers if you have sensitive skin.",
        "Always note batch dates and recommended storage temperatures.",
      ],
      bn: [
        "প্রথমে পেছনের উপাদানের তালিকা পড়ুন—বেশি পরিমাণের উপাদান শুরুতে থাকে।",
        "সংবেদনশীল ত্বকের জন্য সুগন্ধিমুক্ত ও পরীক্ষিত পণ্য বেছে নিন।",
        "সর্বদা মেয়াদ ও সংরক্ষণের নিয়ম দেখে নিন।",
      ],
    },
  },
  {
    id: "conversations-easier",
    slug: "questions-that-make-conversations-easier",
    categories: ["relationships"],
    meta: {
      en: "RELATIONSHIPS · 7 MIN READ",
      bn: "সম্পর্ক · ৭ মিনিট পাঠ",
    },
    title: {
      en: "Questions that make conversations easier",
      bn: "যে প্রশ্নগুলো কথোপকথন সহজ করে তোলে",
    },
    excerpt: {
      en: "Thoughtful prompts for honest, respectful conversations with someone you trust.",
      bn: "আপনার বিশ্বস্ত কারো সাথে সৎ ও সম্মানজনক কথোপকথনের জন্য কিছু যত্নশীল সূত্র।",
    },
    readCta: {
      en: "Read story →",
      bn: "লেখাটি পড়ুন →",
    },
    body: {
      en: [
        "Good questions take the weight off having to perform or guess. They turn awkward silences into moments of genuine curiosity and mutual care.",
        "Try replacing 'Is everything okay?' with more specific, gentle prompts such as 'Is there anything small that would make this week feel lighter for you?'",
        "Remember that listening without immediately rushing to fix things is often the most reassuring response you can offer.",
      ],
      bn: [
        "ভালো প্রশ্ন অনুমানের চাপ কমিয়ে দেয় এবং অস্বস্তিকর নীরবতাকে পারস্পরিক যত্নের মুহূর্তে রূপান্তর করে।",
        "'সব ঠিক আছে তো?'-এর বদলে নির্দিষ্ট ও কোমল প্রশ্ন করুন, যেমন—'এই সপ্তাহটিকে আরেকটু স্বস্তিদায়ক করতে ছোট কী করা যেতে পারে?'",
        "মনে রাখবেন, তাৎক্ষণিক সমাধান দেওয়ার তাড়াহুড়ো না করে মনোযোগ দিয়ে শোনাই অনেক সময় সবচেয়ে বড় আশ্বাস।",
      ],
    },
    takeaways: {
      en: [
        "Gentle, specific prompts are easier to answer than broad questions.",
        "Give each other permission to pause and return to a topic later.",
        "Listening calmly builds more trust than offering instant advice.",
      ],
      bn: [
        "সাধারণ প্রশ্নের চেয়ে নির্দিষ্ট ও কোমল প্রশ্নের উত্তর দেওয়া সহজ।",
        "প্রয়োজনে বিরতি নিয়ে পরে আবার কথা বলার সুযোগ রাখুন।",
        "তাৎক্ষণিক উপদেশের চেয়ে শান্তভাবে শোনা বেশি আস্থা তৈরি করে।",
      ],
    },
  },
];

export function filterArticlesByCategory(
  articles: JournalArticle[],
  category: CategoryId
): JournalArticle[] {
  if (category === "all") {
    return articles;
  }
  return articles.filter((article) => article.categories.includes(category));
}

export interface EmailValidationResult {
  valid: boolean;
  normalizedEmail: string;
  errorKey: "emailErrorEmpty" | "emailErrorInvalid" | null;
}

export function validateNewsletterEmail(rawEmail: string): EmailValidationResult {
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
}
