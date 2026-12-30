import { connectDatabase, closeDatabase } from "../database/index.js";
import { BlogCategoryModel } from "../models/blogCategory.model.js";
import { BlogTagModel } from "../models/blogTag.model.js";
import { BlogPostModel } from "../models/blogPost.model.js";
import { computeSeoScore, countWords, readingMinutesFor } from "../utils/blogSeo.js";

const force = process.argv.includes("--force");

const CATEGORIES = [
  {
    "name": "Guides",
    "nameBn": "গাইড",
    "slug": "guides",
    "description": "Step-by-step practical guides for everyday decisions, product labels, and calm conversations.",
    "descriptionBn": "দৈনন্দিন সিদ্ধান্ত, পণ্যের লেবেল বোঝা এবং স্বস্তিদায়ক কথোপকথনের জন্য ধাপে ধাপে ব্যবহারিক গাইড।"
  },
  {
    "name": "Wellbeing",
    "nameBn": "সুস্থতা",
    "slug": "wellbeing",
    "description": "Evidence-led essays on privacy-first care, emotional ease, and sustainable personal wellbeing.",
    "descriptionBn": "গোপনীয়তা-কেন্দ্রিক যত্ন, মানসিক স্বস্তি এবং টেকসই ব্যক্তিগত সুস্থতা নিয়ে তথ্যনির্ভর লেখা।"
  },
  {
    "name": "Relationships",
    "nameBn": "সম্পর্ক",
    "slug": "relationships",
    "description": "Respectful prompts, boundaries, and shared care habits for honest partnerships.",
    "descriptionBn": "আন্তরিক সম্পর্কের জন্য সম্মানজনক প্রশ্ন, সুস্থ সীমারেখা এবং পারস্পরিক যত্নের অভ্যাস।"
  },
  {
    "name": "Everyday care",
    "nameBn": "দৈনন্দিন যত্ন",
    "slug": "everyday-care",
    "description": "Gentle routines, breathable comfort, and quiet daily habits that work in real life.",
    "descriptionBn": "বাস্তব জীবনের উপযোগী কোমল রুটিন, আরামদায়ক অভ্যাস এবং সহজ দৈনন্দিন যত্ন।"
  },
  {
    "name": "Body & health",
    "nameBn": "শরীর ও স্বাস্থ্য",
    "slug": "body-health",
    "description": "Clear, reassuring guidance on skin sensitivity, clinic visits, and knowing when to seek care.",
    "descriptionBn": "সংবেদনশীল ত্বক, চিকিৎসকের পরামর্শ এবং কখন যত্ন নেওয়া প্রয়োজন তা নিয়ে স্পষ্ট ও আশ্বস্তকারী নির্দেশনা।"
  }
];

const TAGS = [
  {
    "name": "communication",
    "nameBn": "কথোপকথন",
    "slug": "communication"
  },
  {
    "name": "privacy",
    "nameBn": "গোপনীয়তা",
    "slug": "privacy"
  },
  {
    "name": "partner care",
    "nameBn": "সঙ্গীর যত্ন",
    "slug": "partner-care"
  },
  {
    "name": "trust",
    "nameBn": "আস্থা",
    "slug": "trust"
  },
  {
    "name": "ingredients",
    "nameBn": "উপাদান",
    "slug": "ingredients"
  },
  {
    "name": "labels",
    "nameBn": "লেবেল",
    "slug": "labels"
  },
  {
    "name": "sensitive skin",
    "nameBn": "সংবেদনশীল ত্বক",
    "slug": "sensitive-skin"
  },
  {
    "name": "listening",
    "nameBn": "মনোযোগ দিয়ে শোনা",
    "slug": "listening"
  },
  {
    "name": "clinic visit",
    "nameBn": "চিকিৎসকের পরামর্শ",
    "slug": "clinic-visit"
  },
  {
    "name": "routine",
    "nameBn": "রুটিন",
    "slug": "routine"
  },
  {
    "name": "boundaries",
    "nameBn": "সীমারেখা",
    "slug": "boundaries"
  },
  {
    "name": "self-care",
    "nameBn": "নিজের যত্ন",
    "slug": "self-care"
  },
  {
    "name": "comfort",
    "nameBn": "স্বস্তি",
    "slug": "comfort"
  },
  {
    "name": "hydration",
    "nameBn": "আর্দ্রতা ও যত্ন",
    "slug": "hydration"
  }
];

const POSTS = [
  {
    "slug": "better-wellbeing-conversations",
    "featured": true,
    "popular": true,
    "publishedAt": "2026-12-12",
    "primaryCategory": "guides",
    "topics": [
      "guides",
      "relationships"
    ],
    "tagSlugs": [
      "communication",
      "privacy",
      "partner-care"
    ],
    "authorName": "Surokkha editorial team",
    "authorNameBn": "সুরক্ষা সম্পাদকীয় দল",
    "authorRole": "Wellbeing & care desk",
    "authorRoleBn": "সুস্থতা ও যত্ন বিভাগ",
    "title": "How to make space for better wellbeing conversations",
    "titleBn": "সুস্থতা নিয়ে স্বস্তিদায়ক কথোপকথনের পরিসর তৈরি",
    "excerpt": "Good care begins with a question asked without pressure. A simple, private framework for starting conversations with clarity and respect.",
    "excerptBn": "ভালো যত্ন শুরু হয় কোনো চাপ ছাড়া করা একটি প্রশ্ন থেকে। স্পষ্টতা ও সম্মানের সাথে কথোপকথন শুরু করার একটি সহজ, ব্যক্তিগত রূপরেখা।",
    "coverImageUrl": "",
    "coverImageAlt": "How to make space for better wellbeing conversations",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Some conversations matter because they make everyday life feel easier. But when the subject is personal, even a simple question can feel difficult to begin.",
          "bn": "কিছু কথোপকথন গুরুত্বপূর্ণ, কারণ সেগুলো দৈনন্দিন জীবনকে আরও সহজ করে তোলে। কিন্তু বিষয়টি ব্যক্তিগত হলে একটি সাধারণ প্রশ্ন শুরু করাও কঠিন মনে হতে পারে।"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "The goal is not to have the perfect words. It is to create enough calm and trust for both people to be honest, listen carefully and make a decision together.",
          "bn": "লক্ষ্য নিখুঁত শব্দ খুঁজে বের করা নয়। বরং এমন একটি শান্ত ও বিশ্বস্ত পরিবেশ তৈরি করা, যেখানে দুজনেই সৎ থাকতে পারেন, মন দিয়ে শুনতে পারেন এবং একসাথে সিদ্ধান্ত নিতে পারেন।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Privacy and respect are not extras. They are the starting point for better wellbeing decisions.",
          "bn": "গোপনীয়তা ও সম্মান কোনো বাড়তি বিষয় নয়। সুস্থতার ভালো সিদ্ধান্ত নেওয়ার সূচনা এখান থেকেই।"
        }
      },
      {
        "type": "h2",
        "id": "start-with-permission",
        "text": {
          "en": "Start with permission, not pressure",
          "bn": "চাপ নয়, সম্মতি দিয়ে শুরু করুন"
        },
        "tocLabel": {
          "en": "Start with permission",
          "bn": "সম্মতি দিয়ে শুরু করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "A gentle opening gives the other person room to choose the moment. Try asking, “Is now a good time to talk about something personal?” That small pause signals respect before the conversation has even started.",
          "bn": "কোমল একটি সূচনা অন্যজনকে সময় বেছে নেওয়ার সুযোগ দেয়। জিজ্ঞাসা করতে পারেন, “ব্যক্তিগত একটা বিষয়ে কথা বলার জন্য এখন কি ভালো সময়?” এই ছোট বিরতি কথা শুরু হওয়ার আগেই সম্মানের বার্তা দেয়।"
        }
      },
      {
        "type": "h3",
        "text": {
          "en": "Keep the first question simple",
          "bn": "প্রথম প্রশ্নটি সহজ রাখুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Use language that is clear and neutral. Avoid turning the conversation into an interview or trying to solve everything immediately. One honest question is often more useful than a long list of advice.",
          "bn": "সহজ ও নিরপেক্ষ ভাষা ব্যবহার করুন। কথোপকথনটিকে জিজ্ঞাসাবাদে পরিণত করা বা সাথে সাথে সব সমাধান করার চেষ্টা এড়িয়ে চলুন। দীর্ঘ উপদেশের চেয়ে একটি সৎ প্রশ্ন অনেক বেশি কার্যকর।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "Good conversations do not need perfect words. They need enough room for both people to feel heard.",
          "bn": "ভালো কথোপকথনের জন্য নিখুঁত শব্দের প্রয়োজন নেই। প্রয়োজন কেবল দুজনের কথা শোনা হচ্ছে—এই অনুভূতির পরিসর।"
        }
      },
      {
        "type": "h2",
        "id": "share-information-clearly",
        "text": {
          "en": "Make information easier to share",
          "bn": "তথ্য ভাগ করে নেওয়া সহজ করুন"
        },
        "tocLabel": {
          "en": "Share information clearly",
          "bn": "তথ্য স্পষ্টভাবে ভাগ করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "If you are discussing a product, routine or health concern, focus on the information that helps someone decide: what it is for, how to use it, what to expect and where to find help if something does not feel right.",
          "bn": "আপনি যদি কোনো পণ্য, অভ্যাস বা স্বাস্থ্যবিষয়ক উদ্বেগ নিয়ে কথা বলেন, তবে সিদ্ধান্ত নিতে সাহায্য করে এমন তথ্যগুলোতে মনোযোগ দিন: এটি কীসের জন্য, কীভাবে ব্যবহার করতে হয়, কী প্রত্যাশা করা যায় এবং অস্বস্তি হলে কোথায় সাহায্য পাওয়া যাবে।"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Keep the tone practical. Calm, factual language makes personal topics feel less awkward and helps everyone stay focused on what matters.",
          "bn": "সুরটা বাস্তবসম্মত রাখুন। শান্ত ও তথ্যনির্ভর ভাষা ব্যক্তিগত বিষয়কে কম অস্বস্তিকর করে এবং আসল বিষয়ে মনোযোগ ধরে রাখতে সাহায্য করে।"
        }
      },
      {
        "type": "h2",
        "id": "end-with-a-next-step",
        "text": {
          "en": "End with a next step",
          "bn": "একটি পরবর্তী ধাপ দিয়ে শেষ করুন"
        },
        "tocLabel": {
          "en": "End with a next step",
          "bn": "পরবর্তী ধাপ নির্ধারণ করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "A conversation feels safer when it has a clear, manageable ending. That might be reading a guide together, speaking with a qualified professional or simply agreeing to continue the conversation later.",
          "bn": "একটি স্পষ্ট ও সহজ সমাপ্তি কথোপকথনকে নিরাপদ মনে করায়। তা হতে পারে একসাথে কোনো গাইড পড়া, বিশেষজ্ঞের সাথে কথা বলা অথবা পরে আবার আলোচনা চালিয়ে যাওয়ার সিদ্ধান্ত।"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "There is no need to rush. Care is often built through several small, respectful moments.",
          "bn": "তাড়াহুড়োর কোনো প্রয়োজন নেই। যত্ন তৈরি হয় বেশ কিছু ছোট, সম্মানজনক মুহূর্তের মধ্য দিয়ে।"
        }
      }
    ]
  },
  {
    "slug": "what-privacy-first-care-should-feel-like",
    "featured": false,
    "popular": true,
    "publishedAt": "2026-12-08",
    "primaryCategory": "wellbeing",
    "topics": [
      "wellbeing",
      "everyday-care"
    ],
    "tagSlugs": [
      "privacy",
      "trust",
      "comfort"
    ],
    "authorName": "Dr. Farhana Rahman",
    "authorNameBn": "ডা. ফারহানা রহমান",
    "authorRole": "Wellbeing advisor",
    "authorRoleBn": "সুস্থতা উপদেষ্টা",
    "title": "What privacy-first care should feel like",
    "titleBn": "গোপনীয়তা-কেন্দ্রিক যত্ন কেমন হওয়া উচিত",
    "excerpt": "A calm look at the small choices that make personal care feel more comfortable, quiet and respectful.",
    "excerptBn": "যে ছোট ছোট পছন্দ ব্যক্তিগত যত্নকে আরও স্বস্তিদায়ক, শান্ত ও সম্মানজনক করে তোলে, তার ওপর একটি স্থির দৃষ্টিপাত।",
    "coverImageUrl": "",
    "coverImageAlt": "What privacy-first care should feel like",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Privacy in personal care is more than discreet packaging or quiet browser tabs—it is the feeling that your boundaries are respected before you ever have to ask.",
          "bn": "ব্যক্তিগত যত্নে গোপনীয়তা মানে কেবল সাধারণ মোড়ক নয়—এর অর্থ হলো আপনার সীমারেখাকে আগে থেকেই সম্মান জানানো।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "When care feels unhurried and private, people are far more likely to ask questions early and choose what truly fits them.",
          "bn": "যত্ন যখন শান্ত ও ব্যক্তিগত হয়, তখন মানুষ নির্দ্বিধায় প্রশ্ন করতে এবং নিজের জন্য সঠিক সিদ্ধান্ত নিতে পারেন।"
        }
      },
      {
        "type": "h2",
        "id": "notice-the-quiet-signals",
        "text": {
          "en": "Notice the quiet signals of respect",
          "bn": "সম্মানের নীরব ইঙ্গিতগুলো লক্ষ্য করুন"
        },
        "tocLabel": {
          "en": "Notice quiet signals",
          "bn": "নীরব ইঙ্গিতগুলো লক্ষ্য করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Good personal care communicates in plain language rather than clinical intimidation. Clear ingredient lists, calm instructions and honest guidance let you decide at your own pace.",
          "bn": "ভালো ব্যক্তিগত যত্ন জটিল শব্দের বদলে সহজ ভাষায় কথা বলে। স্পষ্ট উপাদান তালিকা, শান্ত নির্দেশনা ও সৎ তথ্য আপনাকে নিজের গতিতে সিদ্ধান্ত নিতে দেয়।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "Comfort is not an afterthought in wellbeing. It is how people know they are in safe hands.",
          "bn": "সুস্থতায় স্বস্তি কোনো বাড়তি বিষয় নয়। এর মাধ্যমেই মানুষ বুঝতে পারেন যে তারা নিরাপদ অবস্থানে আছেন।"
        }
      },
      {
        "type": "h2",
        "id": "choose-your-own-pace",
        "text": {
          "en": "Choose spaces that respect your pace",
          "bn": "আপনার গতিকে সম্মান করে এমন পরিসর বেছে নিন"
        },
        "tocLabel": {
          "en": "Respect your pace",
          "bn": "নিজের গতি বজায় রাখুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Whether you are reading at home or consulting a professional, you are allowed to pause, take notes and return with questions later. Steady care grows out of trust, never urgency.",
          "bn": "বাড়িতে পড়ার সময় হোক বা বিশেষজ্ঞের পরামর্শ নেওয়ার সময়, থামার, নোট নেওয়ার এবং পরে প্রশ্ন করার অধিকার আপনার রয়েছে। স্থায়ী যত্ন তাড়াহুড়ো নয়, আস্থা থেকে তৈরি হয়।"
        }
      }
    ]
  },
  {
    "slug": "simple-guide-to-reading-product-labels",
    "featured": false,
    "popular": true,
    "publishedAt": "2026-12-04",
    "primaryCategory": "guides",
    "topics": [
      "guides",
      "everyday-care"
    ],
    "tagSlugs": [
      "ingredients",
      "labels",
      "sensitive-skin"
    ],
    "authorName": "Nadia Karim",
    "authorNameBn": "নাদিয়া করিম",
    "authorRole": "Care editor",
    "authorRoleBn": "যত্ন সম্পাদক",
    "title": "A simple guide to reading product labels",
    "titleBn": "পণ্যের লেবেল পড়ার একটি সহজ গাইড",
    "excerpt": "The useful details to notice on everyday care labels, without getting lost in unnecessary jargon.",
    "excerptBn": "অপ্রয়োজনীয় জটিল শব্দে না হারিয়ে দৈনন্দিন যত্নের পণ্যের লেবেলে যে দরকারি তথ্যগুলো লক্ষ্য করা প্রয়োজন।",
    "coverImageUrl": "",
    "coverImageAlt": "A simple guide to reading product labels",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Product labels are often crowded with bold marketing claims on the front while the genuinely useful information sits quietly on the back panel.",
          "bn": "পণ্যের সামনের দিকে প্রায়ই চটকদার প্রচারণা থাকে, অথচ সত্যিকারের দরকারি তথ্যগুলো পেছনের দিকে ছোট অক্ষরে লেখা থাকে।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Knowing three simple lines on the back of a package saves time, avoids irritation and builds confidence in what you use.",
          "bn": "প্যাকেটের পেছনের তিনটি সাধারণ তথ্য জানলে সময় বাঁচে, অস্বস্তি এড়ানো যায় এবং ব্যবহারে আস্থা তৈরি হয়।"
        }
      },
      {
        "type": "h2",
        "id": "start-with-the-back-panel",
        "text": {
          "en": "Start with the back panel first",
          "bn": "প্রথমে পেছনের তালিকা পড়ুন"
        },
        "tocLabel": {
          "en": "Read the back panel",
          "bn": "পেছনের তালিকা পড়ুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Ingredients are listed in descending order of concentration. The first three to five items tell you most of what the product actually is.",
          "bn": "উপাদানগুলো সাধারণত পরিমাণের বেশি থেকে কম ক্রমে সাজানো থাকে। প্রথম তিন থেকে পাঁচটি উপাদান থেকেই পণ্যটির মূল প্রকৃতি বোঝা যায়।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "Shorter, clearly explained ingredient lists are often the easiest starting point for sensitive skin.",
          "bn": "সংক্ষিপ্ত ও স্পষ্টভাবে বর্ণিত উপাদানের তালিকা সংবেদনশীল ত্বকের জন্য সবচেয়ে নিরাপদ সূচনা।"
        }
      },
      {
        "type": "h2",
        "id": "check-comfort-and-storage",
        "text": {
          "en": "Check comfort notes and expiry dates",
          "bn": "স্বস্তির নির্দেশনা ও মেয়াদ দেখে নিন"
        },
        "tocLabel": {
          "en": "Comfort and storage",
          "bn": "স্বস্তি ও সংরক্ষণ"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Look for fragrance disclosures, dermatological testing notes, batch dates and simple storage guidance. Keep products away from excess heat and check expiry windows before use.",
          "bn": "সুগন্ধি ও পরীক্ষিত হওয়ার তথ্য, মেয়াদোত্তীর্ণের তারিখ এবং সংরক্ষণের নিয়ম দেখে নিন। অতিরিক্ত তাপ থেকে দূরে রাখুন এবং ব্যবহারের আগে মেয়াদ যাচাই করুন।"
        }
      }
    ]
  },
  {
    "slug": "questions-that-make-conversations-easier",
    "featured": false,
    "popular": true,
    "publishedAt": "2026-11-29",
    "primaryCategory": "relationships",
    "topics": [
      "relationships"
    ],
    "tagSlugs": [
      "communication",
      "listening",
      "partner-care"
    ],
    "authorName": "Tanvir Ahmed",
    "authorNameBn": "তানভীর আহমেদ",
    "authorRole": "Relationship writer",
    "authorRoleBn": "সম্পর্ক বিষয়ক লেখক",
    "title": "Questions that make conversations easier",
    "titleBn": "যে প্রশ্নগুলো কথোপকথন সহজ করে তোলে",
    "excerpt": "Thoughtful prompts for honest, respectful conversations with someone you trust.",
    "excerptBn": "আপনার বিশ্বস্ত কারো সাথে সৎ ও সম্মানজনক কথোপকথনের জন্য কিছু যত্নশীল সূত্র।",
    "coverImageUrl": "",
    "coverImageAlt": "Questions that make conversations easier",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Good questions take the weight off having to perform or guess. They turn awkward silences into moments of genuine curiosity and mutual care.",
          "bn": "ভালো প্রশ্ন অনুমানের চাপ কমিয়ে দেয় এবং অস্বস্তিকর নীরবতাকে পারস্পরিক যত্নের মুহূর্তে রূপান্তর করে।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Gentle, open questions reduce defensiveness and help both people speak honestly without feeling tested.",
          "bn": "কোমল ও খোলামেলা প্রশ্ন সংকোচ কমায় এবং দুজনকেই স্বচ্ছন্দে মনের কথা বলতে সাহায্য করে।"
        }
      },
      {
        "type": "h2",
        "id": "replace-broad-questions",
        "text": {
          "en": "Replace broad questions with gentle specifics",
          "bn": "সাধারণ প্রশ্নের বদলে নির্দিষ্ট ও কোমল প্রশ্ন করুন"
        },
        "tocLabel": {
          "en": "Use gentle specifics",
          "bn": "নির্দিষ্ট ও কোমল প্রশ্ন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Instead of asking “Is everything okay?”, try “Is there anything small that would make this week feel more comfortable for you?” Specific prompts are much easier to answer honestly.",
          "bn": "“সব ঠিক আছে তো?” জিজ্ঞাসা করার বদলে বলুন, “এই সপ্তাহটিকে আরেকটু স্বস্তিদায়ক করতে ছোট কী করা যেতে পারে?” নির্দিষ্ট প্রশ্নের উত্তর দেওয়া অনেক সহজ।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "Listening calmly without rushing to fix everything is often the most reassuring response you can offer.",
          "bn": "তাৎক্ষণিক সমাধান দেওয়ার তাড়াহুড়ো না করে শান্তভাবে শোনাই অনেক সময় সবচেয়ে বড় আশ্বাস।"
        }
      },
      {
        "type": "h2",
        "id": "leave-room-to-revisit",
        "text": {
          "en": "Leave room to pause and revisit",
          "bn": "বিরতি নিয়ে পরে আবার কথা বলার সুযোগ রাখুন"
        },
        "tocLabel": {
          "en": "Leave room to revisit",
          "bn": "পরে আবার কথা বলার সুযোগ"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Not every personal topic needs a final answer in one sitting. Letting someone know they can think about it and return tomorrow builds lasting trust.",
          "bn": "প্রতিটি ব্যক্তিগত বিষয়ের চূড়ান্ত উত্তর এক বৈঠকেই পেতে হবে এমন নয়। ভাবার সময় দেওয়া এবং পরে আবার কথা বলার সুযোগ রাখাই দীর্ঘস্থায়ী আস্থা তৈরি করে।"
        }
      }
    ]
  },
  {
    "slug": "preparing-for-a-private-clinic-visit",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-11-24",
    "primaryCategory": "body-health",
    "topics": [
      "body-health",
      "guides"
    ],
    "tagSlugs": [
      "clinic-visit",
      "privacy",
      "communication"
    ],
    "authorName": "Dr. Farhana Rahman",
    "authorNameBn": "ডা. ফারহানা রহমান",
    "authorRole": "Wellbeing advisor",
    "authorRoleBn": "সুস্থতা উপদেষ্টা",
    "title": "How to prepare for a private clinic appointment",
    "titleBn": "চিকিৎসকের সাথে ব্যক্তিগত সাক্ষাতের আগে সহজ প্রস্তুতি",
    "excerpt": "Three quiet habits that help you ask clear questions and leave an appointment feeling genuinely informed.",
    "excerptBn": "তিনটি সহজ অভ্যাস যা আপনাকে নির্দ্বিধায় প্রশ্ন করতে এবং সঠিক তথ্য নিয়ে ফিরতে সাহায্য করবে।",
    "coverImageUrl": "",
    "coverImageAlt": "How to prepare for a private clinic appointment",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Even confident people forget half their questions the moment an appointment begins. When the concern is intimate or personal, feeling rushed makes it even harder to speak clearly.",
          "bn": "আত্মবিশ্বাসী মানুষও অনেক সময় চিকিৎসকের কক্ষে ঢুকেই অর্ধেক প্রশ্ন ভুলে যান। বিষয়টি একান্ত ব্যক্তিগত হলে তাড়াহুড়োর মধ্যে স্পষ্ট করে বলা আরও কঠিন হয়ে পড়ে।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Writing two or three lines on your phone before you arrive turns a nervous visit into a clear, focused conversation.",
          "bn": "যাওয়ার আগে ফোনে দু-তিনটি লাইন লিখে রাখলে অস্থিরতা কমে এবং আলোচনা অনেক বেশি ফলপ্রসূ হয়।"
        }
      },
      {
        "type": "h2",
        "id": "bring-a-short-note",
        "text": {
          "en": "Bring three short notes with you",
          "bn": "সাথে তিনটি সংক্ষিপ্ত নোট রাখুন"
        },
        "tocLabel": {
          "en": "Bring three notes",
          "bn": "তিনটি সংক্ষিপ্ত নোট"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Note when the symptom or question started, what products or medicines you currently use, and the single most important answer you hope to leave with today.",
          "bn": "কবে থেকে অস্বস্তি বা প্রশ্নটি শুরু হয়েছে, বর্তমানে কী পণ্য বা ওষুধ ব্যবহার করছেন এবং আজকের সাক্ষাতে সবচেয়ে জরুরি কোন উত্তরটি জানতে চান—তা সংক্ষেপে লিখে নিন।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "You never need to apologize for asking a doctor to explain something more slowly or in simpler words.",
          "bn": "চিকিৎসককে কোনো বিষয় আরেকটু ধীরে বা সহজ ভাষায় ব্যাখ্যা করতে অনুরোধ করার জন্য কখনোই সংকুচিত হওয়ার প্রয়োজন নেই।"
        }
      },
      {
        "type": "h2",
        "id": "confirm-the-next-step",
        "text": {
          "en": "Confirm what to expect next",
          "bn": "পরবর্তী ধাপ স্পষ্ট করে জেনে নিন"
        },
        "tocLabel": {
          "en": "Confirm next steps",
          "bn": "পরবর্তী ধাপ জেনে নিন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Before leaving, ask how long a recommended change should take to feel better and what signs mean you should check back in sooner.",
          "bn": "ফিরে আসার আগে জেনে নিন পরামর্শ অনুযায়ী পরিবর্তন আসতে কতদিন লাগতে পারে এবং কোন লক্ষণ দেখলে দ্রুত পুনরায় যোগাযোগ করা উচিত।"
        }
      }
    ]
  },
  {
    "slug": "building-a-calmer-evening-routine",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-11-19",
    "primaryCategory": "everyday-care",
    "topics": [
      "everyday-care",
      "wellbeing"
    ],
    "tagSlugs": [
      "routine",
      "self-care",
      "comfort"
    ],
    "authorName": "Nadia Karim",
    "authorNameBn": "নাদিয়া করিম",
    "authorRole": "Care editor",
    "authorRoleBn": "যত্ন সম্পাদক",
    "title": "Building a calmer evening care routine",
    "titleBn": "দিনের শেষে একটি শান্ত ও সহজ যত্নের রুটিন",
    "excerpt": "Gentle, low-effort evening habits that help your body unwind without turning self-care into another checklist.",
    "excerptBn": "অতিরিক্ত নিয়মের চাপ ছাড়াই দিনের শেষে শরীর ও মনকে শান্ত করার সহজ কিছু দৈনন্দিন অভ্যাস।",
    "coverImageUrl": "",
    "coverImageAlt": "Building a calmer evening care routine",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Most self-care advice fails because it asks for an extra hour that real evenings rarely have. A sustainable routine takes ten quiet minutes and focuses on comfort.",
          "bn": "অধিকাংশ যত্নের পরামর্শ টেকে না, কারণ সেগুলোতে অতিরিক্ত সময়ের দাবি থাকে। একটি টেকসই রুটিন মাত্র দশ মিনিটের শান্ত ও স্বস্তিদায়ক অভ্যাস থেকেই শুরু হয়।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Consistent, gentle care matters more for comfort and skin balance than occasional complicated routines.",
          "bn": "মাঝে মাঝে জটিল রুটিন করার চেয়ে প্রতিদিন অল্প ও কোমল যত্ন অনেক বেশি কার্যকর।"
        }
      },
      {
        "type": "h2",
        "id": "keep-it-to-three-steps",
        "text": {
          "en": "Keep it to three gentle steps",
          "bn": "মাত্র তিনটি সহজ ধাপে সীমাবদ্ধ রাখুন"
        },
        "tocLabel": {
          "en": "Three gentle steps",
          "bn": "তিনটি সহজ ধাপ"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Wash with lukewarm water and mild, fragrance-free care, change into breathable natural fabrics, and put screens aside fifteen minutes before sleep.",
          "bn": "হালকা কুসুম গরম পানি ও মৃদু সুগন্ধিমুক্ত পণ্য ব্যবহার করুন, আরামদায়ক সুতি পোশাক পরুন এবং ঘুমানোর অন্তত পনেরো মিনিট আগে স্ক্রিন দূরে রাখুন।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "The best routine is the quiet one you still want to do on a tired Tuesday night.",
          "bn": "সবচেয়ে ভালো রুটিন সেটিই, যা ক্লান্ত কোনো রাতেও আপনি সহজে করতে স্বাচ্ছন্দ্য বোধ করেন।"
        }
      },
      {
        "type": "h2",
        "id": "notice-what-helps-you-rest",
        "text": {
          "en": "Notice what actually helps you rest",
          "bn": "কোন অভ্যাসটি আপনাকে সত্যিই বিশ্রাম দেয় তা লক্ষ্য করুন"
        },
        "tocLabel": {
          "en": "Notice what helps",
          "bn": "বিশ্রামের উপায় খুঁজুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Drop anything that feels irritating or obligatory. Calm care adapts to your season, energy and comfort.",
          "bn": "যা বিরক্তিকর বা জোর করে করতে হয় তা বাদ দিন। আপনার আরাম ও সময় অনুযায়ী রুটিন সহজ রাখুন।"
        }
      }
    ]
  },
  {
    "slug": "understanding-skin-sensitivity-basics",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-11-14",
    "primaryCategory": "body-health",
    "topics": [
      "body-health",
      "everyday-care"
    ],
    "tagSlugs": [
      "sensitive-skin",
      "ingredients",
      "comfort"
    ],
    "authorName": "Dr. Farhana Rahman",
    "authorNameBn": "ডা. ফারহানা রহমান",
    "authorRole": "Wellbeing advisor",
    "authorRoleBn": "সুস্থতা উপদেষ্টা",
    "title": "Understanding skin sensitivity without guesswork",
    "titleBn": "অনুমান ছাড়াই সংবেদনশীল ত্বকের যত্ন বোঝার সহজ উপায়",
    "excerpt": "How everyday fabrics, fragrances and humidity affect sensitive skin—and simple swaps that bring quick relief.",
    "excerptBn": "দৈনন্দিন কাপড়, সুগন্ধি এবং আবহাওয়ার আর্দ্রতা কীভাবে সংবেদনশীল ত্বকে প্রভাব ফেলে—এবং সহজ কিছু পরিবর্তনে স্বস্তি পাওয়ার উপায়।",
    "coverImageUrl": "",
    "coverImageAlt": "Understanding skin sensitivity without guesswork",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Sensitive skin rarely reacts to one dramatic cause. More often, small everyday frictions—scented soaps, synthetic fabrics, or warm humid days—quietly add up.",
          "bn": "সংবেদনশীল ত্বকের অস্বস্তি সাধারণত বড় কোনো কারণে হয় না; বরং সুগন্ধি সাবান, কৃত্রিম কাপড় কিংবা ভ্যাপসা গরমের মতো ছোট বিষয়গুলো জমেই সমস্যা তৈরি করে।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Simplifying what touches your skin is usually faster and kinder than adding more corrective products.",
          "bn": "নতুন অনেক পণ্য ব্যবহারের চেয়ে ত্বকের সংস্পর্শে আসা জিনিসগুলো সহজ ও কোমল করাই সবচেয়ে কার্যকর।"
        }
      },
      {
        "type": "h2",
        "id": "remove-common-irritants",
        "text": {
          "en": "Step back from strong fragrances and harsh washes",
          "bn": "তীব্র সুগন্ধি ও কড়া পরিষ্কারক এড়িয়ে চলুন"
        },
        "tocLabel": {
          "en": "Avoid harsh irritants",
          "bn": "কড়া উপাদান এড়িয়ে চলুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Look for pH-balanced, unscented formulas and gentle detergent rinses. When testing anything new, introduce one change at a time so you know clearly what feels good.",
          "bn": "সুগন্ধিমুক্ত ও মৃদু পিএইচ-সমন্বিত পণ্য বেছে নিন। নতুন কিছু ব্যবহার করলে একবারে একটি পরিবর্তন আনুন, যাতে কোনটি আপনার জন্য মানানসই তা সহজে বোঝা যায়।"
        }
      },
      {
        "type": "h2",
        "id": "when-to-check-with-a-doctor",
        "text": {
          "en": "Know when to check with a clinician",
          "bn": "কখন চিকিৎসকের পরামর্শ নেওয়া উচিত"
        },
        "tocLabel": {
          "en": "When to see a doctor",
          "bn": "কখন চিকিৎসক দেখাবেন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "If redness, itching or discomfort lasts more than a few days despite gentle care, a quick professional check gives you clarity and avoids unnecessary trial and error.",
          "bn": "কোমল যত্নের পরও কয়েক দিনের বেশি অস্বস্তি বা চুলকানি থাকলে চিকিৎসকের পরামর্শ নেওয়াই সবচেয়ে নিরাপদ ও দ্রুত সমাধান।"
        }
      }
    ]
  },
  {
    "slug": "setting-gentle-personal-boundaries",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-11-09",
    "primaryCategory": "relationships",
    "topics": [
      "relationships",
      "wellbeing"
    ],
    "tagSlugs": [
      "boundaries",
      "trust",
      "communication"
    ],
    "authorName": "Tanvir Ahmed",
    "authorNameBn": "তানভীর আহমেদ",
    "authorRole": "Relationship writer",
    "authorRoleBn": "সম্পর্ক বিষয়ক লেখক",
    "title": "Setting gentle boundaries with people you love",
    "titleBn": "প্রিয় মানুষদের সাথে কোমল ও সম্মানজনক সীমারেখা তৈরি",
    "excerpt": "How to express personal limits clearly and warmly—so closeness feels safer for everyone involved.",
    "excerptBn": "কীভাবে স্পষ্ট ও আন্তরিক ভাষায় নিজের ব্যক্তিগত সীমারেখা জানাবেন, যাতে সম্পর্ক আরও নিরাপদ ও স্বস্তিদায়ক হয়।",
    "coverImageUrl": "",
    "coverImageAlt": "Setting gentle boundaries with people you love",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Boundaries are often misunderstood as walls. In healthy relationships, they act more like clear lantern light—showing others how to care for you well.",
          "bn": "সীমারেখাকে অনেক সময় দূরত্ব হিসেবে ভুল বোঝা হয়। অথচ সুস্থ সম্পর্কে এটি স্পষ্ট পথনির্দেশকের মতো—যা অন্যকে শেখায় কীভাবে আপনার যত্ন নেওয়া উচিত।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Naming a limit early prevents quiet resentment and protects the warmth of a relationship.",
          "bn": "আগে থেকেই নিজের স্বাচ্ছন্দ্যের সীমা জানালে নীরব অভিমান জমে না এবং সম্পর্কের উষ্ণতা বজায় থাকে।"
        }
      },
      {
        "type": "h2",
        "id": "speak-from-your-own-comfort",
        "text": {
          "en": "Speak from your own comfort, not blame",
          "bn": "দোষারোপ নয়, নিজের স্বাচ্ছন্দ্যের কথা বলুন"
        },
        "tocLabel": {
          "en": "Speak from comfort",
          "bn": "নিজের স্বাচ্ছন্দ্যের কথা বলুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Phrases like “I feel much more at ease when we check in before deciding” stay warm and unambiguous without putting the other person on the defensive.",
          "bn": "“সিদ্ধান্ত নেওয়ার আগে আমরা একটু কথা বলে নিলে আমি বেশি স্বস্তি বোধ করি”—এমন আন্তরিক বাক্য কোনো অভিযোগ ছাড়াই আপনার অবস্থান স্পষ্ট করে।"
        }
      },
      {
        "type": "blockquote",
        "text": {
          "en": "Clarity is one of the kindest gifts you can offer someone who wants to love you well.",
          "bn": "যে মানুষটি আপনাকে ভালোবাসতে চান, তার জন্য স্পষ্টতা হলো সবচেয়ে সুন্দর উপহারগুলোর একটি।"
        }
      },
      {
        "type": "h2",
        "id": "keep-boundaries-steady",
        "text": {
          "en": "Stay calm and consistent",
          "bn": "শান্ত ও ধারাবাহিক থাকুন"
        },
        "tocLabel": {
          "en": "Stay consistent",
          "bn": "ধারাবাহিক থাকুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "A boundary does not require a long justification. Repeating it kindly and steadily helps people adjust with trust.",
          "bn": "নিজের সীমারেখার জন্য দীর্ঘ কৈফিয়তের প্রয়োজন নেই। শান্ত ও কোমলভাবে তা ধরে রাখলেই অন্যরা সহজে মানিয়ে নিতে পারেন।"
        }
      }
    ]
  },
  {
    "slug": "choosing-breathable-everyday-fabrics",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-10-28",
    "primaryCategory": "everyday-care",
    "topics": [
      "everyday-care",
      "body-health"
    ],
    "tagSlugs": [
      "comfort",
      "sensitive-skin",
      "routine"
    ],
    "authorName": "Nadia Karim",
    "authorNameBn": "নাদিয়া করিম",
    "authorRole": "Care editor",
    "authorRoleBn": "যত্ন সম্পাদক",
    "title": "Why breathable everyday fabrics matter in humid weather",
    "titleBn": "আর্দ্র আবহাওয়ায় আরামদায়ক ও বাতাস চলাচলযোগ্য পোশাকের গুরুত্ব",
    "excerpt": "Small wardrobe choices that keep skin cool, dry and comfortable across long warm days.",
    "excerptBn": "দীর্ঘ গরমের দিনে ত্বক ঠান্ডা, শুষ্ক ও স্বস্তিদায়ক রাখতে পোশাকের ছোট কিন্তু কার্যকর কিছু পছন্দ।",
    "coverImageUrl": "",
    "coverImageAlt": "Why breathable everyday fabrics matter in humid weather",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "In warm, humid weather, comfort often starts with the fabric closest to your skin. Trapped heat and moisture quietly trigger irritation long before you notice.",
          "bn": "গরম ও আর্দ্র আবহাওয়ায় স্বস্তি শুরু হয় ত্বকের সবচেয়ে কাছের পোশাক থেকে। জমে থাকা তাপ ও ঘাম অজান্তেই অস্বস্তি তৈরি করে।"
        }
      },
      {
        "type": "callout",
        "title": {
          "en": "Why this matters",
          "bn": "এটি কেন গুরুত্বপূর্ণ"
        },
        "text": {
          "en": "Switching to soft, natural weaves is one of the simplest ways to protect everyday skin balance.",
          "bn": "নরম ও প্রাকৃতিক সুতি কাপড় বেছে নেওয়া ত্বকের স্বাভাবিক ভারসাম্য রক্ষার সবচেয়ে সহজ উপায়।"
        }
      },
      {
        "type": "h2",
        "id": "prefer-natural-fibers",
        "text": {
          "en": "Choose natural fibers for long days",
          "bn": "দীর্ঘ দিনের জন্য প্রাকৃতিক সুতি বেছে নিন"
        },
        "tocLabel": {
          "en": "Natural fibers",
          "bn": "প্রাকৃতিক সুতি কাপড়"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Pure cotton and lightweight bamboo blends allow airflow and dry cleanly, keeping friction low during commutes or exercise.",
          "bn": "খাঁটি সুতি ও হালকা প্রাকৃতিক কাপড়ে সহজে বাতাস চলাচল করে, ফলে সারাদিন স্বস্তি বজায় থাকে।"
        }
      },
      {
        "type": "h2",
        "id": "wash-with-mild-rinses",
        "text": {
          "en": "Keep laundry rinses gentle",
          "bn": "কাপড় ধোয়ার সময় মৃদু ডিটারজেন্ট ব্যবহার করুন"
        },
        "tocLabel": {
          "en": "Gentle laundry rinses",
          "bn": "মৃদুভাবে কাপড় ধোয়া"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Heavy fabric softeners and perfumed detergents leave residue in fibers. A mild, thoroughly rinsed wash keeps fabrics softer for sensitive skin.",
          "bn": "অতিরিক্ত সুগন্ধি ডিটারজেন্ট কাপড়ে অবশিষ্টাংশ রেখে যায়। মৃদু ডিটারজেন্ট দিয়ে ভালোভাবে ধুয়ে শুকানো সবচেয়ে ভালো।"
        }
      }
    ]
  },
  {
    "slug": "hydration-and-everyday-comfort",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-10-21",
    "primaryCategory": "wellbeing",
    "topics": [
      "wellbeing",
      "body-health"
    ],
    "tagSlugs": [
      "hydration",
      "self-care",
      "routine"
    ],
    "authorName": "Dr. Farhana Rahman",
    "authorNameBn": "ডা. ফারহানা রহমান",
    "authorRole": "Wellbeing advisor",
    "authorRoleBn": "সুস্থতা উপদেষ্টা",
    "title": "How steady hydration supports everyday physical comfort",
    "titleBn": "পর্যাপ্ত পানি ও আর্দ্রতা কীভাবে দৈনন্দিন শারীরিক স্বস্তি বজায় রাখে",
    "excerpt": "A practical look at hydration, energy, and quiet habits that keep your body feeling balanced.",
    "excerptBn": "পানি পান, শারীরিক শক্তি এবং সহজ দৈনন্দিন অভ্যাসের মাধ্যমে শরীরের ভারসাম্য বজায় রাখার ব্যবহারিক আলোচনা।",
    "coverImageUrl": "",
    "coverImageAlt": "How steady hydration supports everyday physical comfort",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "When days get busy, mild dehydration shows up subtly—tight skin, low energy, or general restlessness—long before you feel genuinely thirsty.",
          "bn": "ব্যস্ত দিনে তৃষ্ণা অনুভব করার আগেই পানির সামান্য ঘাটতি ত্বকের শুষ্কতা, ক্লান্তি বা অস্থিরতার মাধ্যমে প্রকাশ পায়।"
        }
      },
      {
        "type": "h2",
        "id": "pair-water-with-existing-moments",
        "text": {
          "en": "Pair water with moments you already have",
          "bn": "প্রতিদিনের নিয়মিত অভ্যাসের সাথে পানি পান যুক্ত করুন"
        },
        "tocLabel": {
          "en": "Pair with daily habits",
          "bn": "দৈনন্দিন অভ্যাসে যুক্ত করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Keeping a glass near your desk and drinking steadily with meals works far better than trying to track strict numbers on an app.",
          "bn": "কাজের টেবিলে এক গ্লাস পানি রাখা এবং খাবারের সাথে নিয়মিত পানি পান করা যেকোনো জটিল হিসাবের চেয়ে বেশি কার্যকর।"
        }
      },
      {
        "type": "h2",
        "id": "support-skin-from-outside-too",
        "text": {
          "en": "Pair internal hydration with gentle external care",
          "bn": "ভেতরের পাশাপাশি বাইরের কোমল যত্নও বজায় রাখুন"
        },
        "tocLabel": {
          "en": "Gentle external care",
          "bn": "কোমল বাহ্যিক যত্ন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Simple unscented moisturizers applied right after a warm shower lock in softness without heaviness.",
          "bn": "গোসলের পরপরই হালকা সুগন্ধিমুক্ত ময়েশ্চারাইজার ব্যবহার করলে ত্বক দীর্ঘ সময় কোমল থাকে।"
        }
      }
    ]
  },
  {
    "slug": "how-to-evaluate-online-health-advice",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-10-14",
    "primaryCategory": "guides",
    "topics": [
      "guides",
      "wellbeing"
    ],
    "tagSlugs": [
      "trust",
      "labels",
      "clinic-visit"
    ],
    "authorName": "Surokkha editorial team",
    "authorNameBn": "সুরক্ষা সম্পাদকীয় দল",
    "authorRole": "Wellbeing & care desk",
    "authorRoleBn": "সুস্থতা ও যত্ন বিভাগ",
    "title": "A calm checklist for evaluating online wellbeing advice",
    "titleBn": "অনলাইনের স্বাস্থ্য ও সুস্থতার পরামর্শ যাচাই করার একটি সহজ তালিকা",
    "excerpt": "How to separate thoughtful, evidence-led guidance from loud promises and fear-based claims.",
    "excerptBn": "অতিরিক্ত প্রচারণা ও ভীতিসঞ্চারী দাবির ভিড়ে তথ্যনির্ভর ও নির্ভরযোগ্য পরামর্শ চিনে নেওয়ার উপায়।",
    "coverImageUrl": "",
    "coverImageAlt": "A calm checklist for evaluating online wellbeing advice",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "Searching for personal health answers late at night often leads to dramatic headlines designed to trigger urgency rather than clarity.",
          "bn": "গভীর রাতে অনলাইনে ব্যক্তিগত স্বাস্থ্য সমস্যার উত্তর খুঁজতে গেলে প্রায়ই এমন সব শিরোনাম সামনে আসে যা শান্তির বদলে দুশ্চিন্তা বাড়িয়ে দেয়।"
        }
      },
      {
        "type": "h2",
        "id": "watch-the-tone-first",
        "text": {
          "en": "Notice the tone before the claim",
          "bn": "দাবির আগে উপস্থাপনার ভাষা লক্ষ্য করুন"
        },
        "tocLabel": {
          "en": "Notice the tone",
          "bn": "উপস্থাপনার ভাষা লক্ষ্য করুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Credible guidance explains trade-offs calmly, avoids miraculous overnight promises, and clearly states when a clinician should evaluate symptoms.",
          "bn": "বিশ্বাসযোগ্য নির্দেশনা কখনো অলৌকিক সমাধানের দাবি করে না; বরং শান্তভাবে সঠিক তথ্য দেয় এবং প্রয়োজনে চিকিৎসকের পরামর্শ নিতে বলে।"
        }
      },
      {
        "type": "h2",
        "id": "check-sources-and-dates",
        "text": {
          "en": "Check who wrote it and when it was updated",
          "bn": "লেখক ও হালনাগাদের তারিখ যাচাই করুন"
        },
        "tocLabel": {
          "en": "Check sources & dates",
          "bn": "সূত্র ও তারিখ দেখুন"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Look for transparent editorial review, plain explanations of ingredients or methods, and up-to-date clinical consensus.",
          "bn": "স্বচ্ছ সম্পাদকীয় পর্যালোচনা, সহজ ব্যাখ্যা এবং হালনাগাদ তথ্য রয়েছে কি না তা দেখে নিন।"
        }
      }
    ]
  },
  {
    "slug": "supporting-a-partner-through-stress",
    "featured": false,
    "popular": false,
    "publishedAt": "2026-10-06",
    "primaryCategory": "relationships",
    "topics": [
      "relationships",
      "wellbeing"
    ],
    "tagSlugs": [
      "partner-care",
      "listening",
      "boundaries"
    ],
    "authorName": "Tanvir Ahmed",
    "authorNameBn": "তানভীর আহমেদ",
    "authorRole": "Relationship writer",
    "authorRoleBn": "সম্পর্ক বিষয়ক লেখক",
    "title": "Small ways to support a partner during stressful weeks",
    "titleBn": "মানসিক চাপের সপ্তাহগুলোতে সঙ্গীর পাশে থাকার ছোট ছোট উপায়",
    "excerpt": "Practical, low-pressure gestures that protect closeness when both people feel stretched thin.",
    "excerptBn": "কাজের ও জীবনের ব্যস্ততার মাঝেও সম্পর্কের উষ্ণতা বজায় রাখার সহজ ও আন্তরিক কিছু উপায়।",
    "coverImageUrl": "",
    "coverImageAlt": "Small ways to support a partner during stressful weeks",
    "blocks": [
      {
        "type": "paragraph",
        "text": {
          "en": "During exhausting weeks, grand romantic gestures can actually feel like another demand. Quiet reliability—listening without interrupting or taking one chore off their plate—speaks louder.",
          "bn": "অতিরিক্ত ক্লান্তির সময়ে বড় কোনো আয়োজনের চেয়ে নীরবে পাশে থাকা, মন দিয়ে শোনা বা ছোট একটি কাজের দায়িত্ব ভাগ করে নেওয়াই অনেক বেশি স্বস্তি দেয়।"
        }
      },
      {
        "type": "h2",
        "id": "ask-what-kind-of-support-helps",
        "text": {
          "en": "Ask whether they want comfort or problem-solving",
          "bn": "জানতে চান—তাঁরা কি শুধু শোনা চান, নাকি সমাধান"
        },
        "tocLabel": {
          "en": "Comfort vs. solutions",
          "bn": "সহানুভূতি বনাম সমাধান"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "A simple “Do you want me to just listen right now, or think through options together?” prevents misunderstandings and shows genuine attentiveness.",
          "bn": "“আমি কি এখন শুধু মন দিয়ে শুনব, নাকি একসাথে সমাধান খুঁজব?”—এই একটি প্রশ্ন অনেক ভুল বোঝাবুঝি দূর করে।"
        }
      },
      {
        "type": "h2",
        "id": "protect-ten-quiet-minutes",
        "text": {
          "en": "Protect ten quiet minutes together",
          "bn": "একসাথে দশ মিনিটের শান্ত সময় রাখুন"
        },
        "tocLabel": {
          "en": "Ten quiet minutes",
          "bn": "দশ মিনিটের শান্ত সময়"
        }
      },
      {
        "type": "paragraph",
        "text": {
          "en": "Sharing tea with phones in another room creates a calm anchor that carries a couple through even the busiest seasons.",
          "bn": "ফোন দূরে রেখে একসাথে এক কাপ চা খাওয়ার দশ মিনিটও ব্যস্ত সময়ে সম্পর্কে গভীর প্রশান্তি এনে দেয়।"
        }
      }
    ]
  }
];

// Escapes special HTML characters in text nodes and attributes
const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Converts structured article blocks into semantic HTML for one language
const blocksToHtml = (blocks, lang) =>
  (blocks || [])
    .map((block) => {
      if (block.type === "paragraph") {
        return `<p>${escapeHtml(block.text?.[lang] || "")}</p>`;
      }
      if (block.type === "h2") {
        const safeId = escapeHtml(block.id || "");
        const idAttr = safeId ? ` id="${safeId}"` : "";
        return `<h2${idAttr}>${escapeHtml(block.text?.[lang] || "")}</h2>`;
      }
      if (block.type === "h3") {
        return `<h3>${escapeHtml(block.text?.[lang] || "")}</h3>`;
      }
      if (block.type === "blockquote") {
        return `<blockquote>${escapeHtml(block.text?.[lang] || "")}</blockquote>`;
      }
      if (block.type === "callout") {
        return `<div class="callout"><strong>${escapeHtml(block.title?.[lang] || "")}</strong><p>${escapeHtml(block.text?.[lang] || "")}</p></div>`;
      }
      return "";
    })
    .filter(Boolean)
    .join("\n");

// Upserts seed categories and returns a slug-to-ObjectId lookup map
const seedCategoriesData = async () => {
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const existing = await BlogCategoryModel.findOne({
      $or: [{ slug: cat.slug }, { name: cat.name }],
    });
    const doc = existing
      ? await BlogCategoryModel.findByIdAndUpdate(
          existing._id,
          { $set: { nameBn: cat.nameBn, description: cat.description, descriptionBn: cat.descriptionBn } },
          { new: true }
        )
      : await BlogCategoryModel.create(cat);
    categoryMap.set(cat.slug, doc._id);
  }
  return categoryMap;
};

// Upserts seed tags and returns a slug-to-name lookup map
const seedTagsData = async () => {
  const tagMap = new Map();
  for (const tag of TAGS) {
    const existing = await BlogTagModel.findOne({
      $or: [{ slug: tag.slug }, { name: tag.name }],
    });
    const doc = existing
      ? await BlogTagModel.findByIdAndUpdate(
          existing._id,
          { $set: { nameBn: tag.nameBn } },
          { new: true }
        )
      : await BlogTagModel.create(tag);
    tagMap.set(tag.slug, doc.name);
  }
  return tagMap;
};

// Builds a complete bilingual post payload ready for insertion or forced update
const buildPostPayload = (item, categoryMap, tagMap) => {
  const content = blocksToHtml(item.blocks, "en");
  const contentBn = blocksToHtml(item.blocks, "bn");
  const wordCount = countWords(content);
  const readingMinutes = readingMinutesFor(wordCount);
  const categories = [...new Set(item.topics || [item.primaryCategory])]
    .map((slug) => categoryMap.get(slug))
    .filter(Boolean);
  const tags = (item.tagSlugs || []).map((slug) => tagMap.get(slug)).filter(Boolean);
  const focusKeyword = tags[0] || item.primaryCategory || "";
  const baseDoc = {
    title: item.title,
    titleBn: item.titleBn,
    slug: item.slug,
    excerpt: item.excerpt,
    excerptBn: item.excerptBn,
    content,
    contentBn,
    coverImageUrl: item.coverImageUrl,
    coverImageAlt: item.coverImageAlt,
    status: "published",
    visibility: "public",
    publishedAt: new Date(`${item.publishedAt}T00:00:00.000Z`),
    scheduledAt: null,
    categories,
    tags,
    authorName: item.authorName,
    authorNameBn: item.authorNameBn,
    authorRole: item.authorRole,
    authorRoleBn: item.authorRoleBn,
    allowComments: true,
    isFeatured: item.featured,
    views: item.popular ? 50 : 10,
    wordCount,
    readingMinutes,
    seo: {
      focusKeyword,
      metaTitle: item.title.slice(0, 60),
      metaDescription: item.excerpt.slice(0, 160),
      canonicalUrl: "",
      robots: "index,follow",
      score: 0,
    },
  };
  baseDoc.seo.score = computeSeoScore(baseDoc);
  return baseDoc;
};

// Seeds Surokkha Store bilingual categories, tags, and editorial posts idempotently
const run = async () => {
  await connectDatabase();
  let created = 0;
  let updated = 0;
  let skipped = 0;
  try {
    const categoryMap = await seedCategoriesData();
    const tagMap = await seedTagsData();
    for (const item of POSTS) {
      const existing = await BlogPostModel.findOne({ slug: item.slug }).select("_id views").lean();
      if (existing && !force) {
        skipped += 1;
        continue;
      }
      const payload = buildPostPayload(item, categoryMap, tagMap);
      if (existing) {
        await BlogPostModel.updateOne(
          { _id: existing._id },
          { $set: { ...payload, views: existing.views || payload.views } }
        );
        updated += 1;
      } else {
        await BlogPostModel.create(payload);
        created += 1;
      }
    }
    console.log(
      `[seedSurokkhaStoreBlog] categories=${categoryMap.size} tags=${tagMap.size} created=${created} updated=${updated} skipped=${skipped} force=${force}`
    );
  } finally {
    await closeDatabase();
  }
};

run().catch((err) => {
  console.error("[seedSurokkhaStoreBlog] Failed:", err);
  process.exit(1);
});
