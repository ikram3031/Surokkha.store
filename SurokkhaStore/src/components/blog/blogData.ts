// Blog content. To publish a new article, add an object to POSTS (body is plain HTML: h2, p, ul/ol, blockquote, .callout).
// Without `image` the card shows a brand-gradient cover with the category icon.

export type BlogCategoryId = 'health' | 'safety' | 'tips' | 'myth' | 'guide'
export type BlogTagId = 'wellness' | 'care' | 'quality' | 'shopping' | 'beginner' | 'storage'

export interface BlogCategory {
  id: BlogCategoryId
  name: string
  icon: 'heart' | 'shield' | 'bulb' | 'help' | 'box'
}

export interface BlogTag {
  id: BlogTagId
  name: string
}

export interface BlogPost {
  slug: string
  title: string
  excerpt: string
  cat: BlogCategoryId
  tags: BlogTagId[]
  /** ISO date, YYYY-MM-DD */
  date: string
  /** Minutes to read */
  read: number
  /** Popularity score, used for "popular" ordering */
  pop: number
  /** Index into the cover gradient palette */
  g: number
  /** Cover icon colour: 'dark' on deep gradients, 'light' on pale ones */
  tone: 'light' | 'dark'
  featured?: boolean
  image?: string
  body: string
}

export const CATS: BlogCategory[] = [
  { id: 'health', name: 'স্বাস্থ্য', icon: 'heart' },
  { id: 'safety', name: 'নিরাপত্তা', icon: 'shield' },
  { id: 'tips', name: 'টিপস', icon: 'bulb' },
  { id: 'myth', name: 'সঠিক তথ্য', icon: 'help' },
  { id: 'guide', name: 'পণ্য গাইড', icon: 'box' },
]

export const TAGS: BlogTag[] = [
  { id: 'wellness', name: 'ওয়েলনেস' },
  { id: 'care', name: 'পার্সোনাল কেয়ার' },
  { id: 'quality', name: 'আসল পণ্য' },
  { id: 'shopping', name: 'নিরাপদ কেনাকাটা' },
  { id: 'beginner', name: 'নতুনদের জন্য' },
  { id: 'storage', name: 'সংরক্ষণ' },
]

export const POSTS: BlogPost[] = [
  {
    slug: 'authentic-personal-care-buying-guide',
    title: 'আসল পার্সোনাল কেয়ার পণ্য চেনার ৫টি সহজ উপায়',
    excerpt: 'অনলাইন বা দোকান থেকে ব্যক্তিগত যত্নের পণ্য কেনার আগে যে পাঁচটি বিষয় যাচাই করলে মান নিয়ে নিশ্চিন্ত থাকা যায়।',
    cat: 'guide',
    tags: ['quality', 'shopping', 'beginner'],
    date: '2026-11-20',
    read: 4,
    pop: 98,
    g: 0,
    tone: 'light',
    featured: true,
    body: `
<p>প্রতিদিনের ব্যক্তিগত যত্নের পণ্য কেনার সময় আসল ও মানসম্মত পণ্য বেছে নেওয়া সবচেয়ে জরুরি। নিচের পাঁচটি সহজ বিষয় খেয়াল রাখলে মান নিয়ে নিশ্চিন্ত থাকতে পারবেন।</p>
<h2>১. ফ্যাক্টরি সিল ও প্যাকেজিং দেখুন</h2>
<p>প্রতিটি আসল বক্সে নিখুঁত ফ্যাক্টরি সিল, স্পষ্ট প্রিন্ট ও ব্যাচ নম্বর থাকে। সিল ভাঙা বা অস্পষ্ট প্রিন্ট দেখলে সেটি এড়িয়ে চলুন।</p>
<h2>২. মেয়াদ শেষের তারিখ (EXP) যাচাই করুন</h2>
<p>কেনার আগে অবশ্যই উৎপাদন তারিখ (MFG) এবং মেয়াদ শেষের তারিখ (EXP) দেখে নিন।</p>
<blockquote>আসল পণ্য মানেই নিরাপদ অভিজ্ঞতা এবং দীর্ঘমেয়াদি প্রশান্তি।</blockquote>
<h2>৩. বিশ্বস্ত সোর্স থেকে অর্ডার করুন</h2>
<p>অনলাইনে অর্ডার করার সময় অনুমোদিত ও নির্ভরযোগ্য স্টোর বেছে নিন যেখানে ক্যাশ অন ডেলিভারি এবং স্পষ্ট রিটার্ন নীতিমালা আছে।</p>
<h2>৪. সঠিক তাপমাত্রায় সংরক্ষণ</h2>
<p>পণ্য হাতে পাওয়ার পর সরাসরি রোদ ও অতিরিক্ত তাপ থেকে দূরে ঠান্ডা ও শুকনো জায়গায় রাখুন।</p>
<h2>৫. কম্বো প্যাকে সাশ্রয়</h2>
<p>নিয়মিত প্রয়োজনীয় পণ্য একসাথে কম্বো প্যাকে নিলে ডেলিভারি খরচ ও প্রতি ইউনিটের দাম দুটোই সাশ্রয় হয়।</p>
<div class="callout"><b>মনে রাখুন</b>এই লেখা সাধারণ সচেতনতার জন্য। ব্যক্তিগত স্বাস্থ্য-সংক্রান্ত বিষয়ে চিকিৎসকের পরামর্শ নিন।</div>`,
  },
  {
    slug: 'mo-editions-guide',
    title: 'MO Blue, MO Pink ও MO White — কোন প্যাকটি আপনার জন্য?',
    excerpt: 'MO-এর তিনটি জনপ্রিয় এডিশনের সহজ পরিচিতি এবং কম্বো প্যাকে একসাথে নেওয়ার সুবিধা জানুন।',
    cat: 'tips',
    tags: ['wellness', 'care', 'beginner'],
    date: '2026-11-18',
    read: 3,
    pop: 92,
    g: 2,
    tone: 'dark',
    body: `
<p>প্রথমবার MO পার্সোনাল কেয়ার কালেকশন থেকে বেছে নিতে চাইলে তিনটি এডিশনের মৌলিক পার্থক্য জানা থাকলে সিদ্ধান্ত নেওয়া সহজ হয়।</p>
<h2>তিনটি এডিশনের পরিচিতি</h2>
<ul>
<li><strong>MO Blue:</strong> হালকা ও আরামদায়ক দৈনন্দিন ব্যবহারের জন্য পরিচিত।</li>
<li><strong>MO Multi-Texture (Pink):</strong> বিশেষ মাল্টি-টেক্সচার ফিনিশিংয়ে তৈরি জনপ্রিয় এডিশন।</li>
<li><strong>MO White:</strong> ক্লাসিক ও নির্ভরযোগ্য কমফোর্ট ডিজাইনের জন্য পরিচিত।</li>
</ul>
<h2>একসাথে ট্রাই করতে চাইলে</h2>
<p>কোনটি আপনার সবচেয়ে পছন্দ হবে তা বুঝতে MO 3-in-1 Smart Pack বা Mini Pack বেছে নিতে পারেন, যেখানে তিনটি এডিশনই সমান পরিমাণে থাকে।</p>`,
  },
  {
    slug: 'safe-storage-and-expiry-guide',
    title: 'পার্সোনাল কেয়ার পণ্য সংরক্ষণ ও মেয়াদের সহজ নিয়ম',
    excerpt: 'সঠিক সংরক্ষণ পণ্যের গুণগত মান অক্ষুণ্ণ রাখে। জেনে নিন কীভাবে রাখলে পণ্য ভালো থাকে।',
    cat: 'safety',
    tags: ['storage', 'care', 'quality'],
    date: '2026-11-12',
    read: 3,
    pop: 85,
    g: 4,
    tone: 'light',
    body: `
<p>ভালো মানের পণ্য কিনলেও ভুল জায়গায় রাখলে তা দ্রুত নষ্ট হতে পারে। সাধারণ কয়েকটি নিয়ম মানলেই পণ্যের মান পুরোপুরি অক্ষুণ্ণ থাকে।</p>
<h2>সংরক্ষণের সহজ নিয়ম</h2>
<ul class="checklist">
<li>সরাসরি সূর্যের আলো ও অতিরিক্ত তাপ থেকে দূরে রাখুন</li>
<li>শুকনো ও স্বাভাবিক ঘরের তাপমাত্রায় ড্রয়ার বা ক্যাবিনেটে রাখুন</li>
<li>ধারালো কিছুর পাশে রাখবেন না যাতে সিল অক্ষত থাকে</li>
<li>ব্যবহারের আগে মেয়াদের তারিখ দেখে নিন</li>
</ul>`,
  },
]
