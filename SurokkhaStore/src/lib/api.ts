import {
  formatPublishedDate,
  formatTagFallbackLabel,
  type AdjacentPostRef,
  type ArticlePostData,
  type SortOrder,
} from "./posts";

const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "https://api.surokkha.store";

export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "");
export const SITE_KEY = process.env.NEXT_PUBLIC_SITE_KEY || "str";
export const SITE_DOMAIN = process.env.NEXT_PUBLIC_SITE_DOMAIN || "surokkha.store";

export interface SiteConfigColors {
  bgDark?: string;
  surface?: string;
  card?: string;
  border?: string;
  borderLight?: string;
  primary?: string;
  accent?: string;
  text?: string;
  muted?: string;
}

export interface SiteConfigData {
  _id?: string;
  name: string;
  domain: string;
  slug: string;
  branding: {
    primaryLogo: string;
    darkLogo: string;
    invoiceLogo: string;
    favicon: string;
  };
  contact: {
    email: string;
    phone: string;
    whatsappNumber: string;
    whatsappDefaultMessage: string;
    address: string;
    facebookUrl: string;
    instagramUrl: string;
  };
  theme: {
    colors: SiteConfigColors;
    fontSans: string;
    fontDisplay: string;
    themeColor: string;
  };
  cms: {
    announcement: string;
    promoMessages: string[];
    headerPromos: Array<{ text: string; link: string }>;
    copyright: string;
    copyrightBn?: string;
    about: string;
    aboutBn?: string;
    journal?: Record<string, unknown>;
  };
  slides: Array<{
    title?: string;
    subtitle?: string;
    badge?: string;
    image?: string;
    ctaText?: string;
    ctaLink?: string;
  }>;
  seo: {
    title?: string;
    keywords?: string;
    description?: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
  };
  seoExtended?: {
    canonicalBaseUrl?: string;
    robotsDirective?: string;
    robotsTxt?: string;
    gscVerificationCode?: string;
  };
}

export interface BackendBlogCategory {
  id?: string;
  _id?: string;
  name?: string;
  nameBn?: string;
  slug?: string;
  description?: string;
  descriptionBn?: string;
  postCount?: number;
}

export interface BackendBlogPost {
  id?: string;
  _id?: string;
  title?: string;
  titleBn?: string;
  slug: string;
  excerpt?: string;
  excerptBn?: string;
  content?: string;
  contentBn?: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  publishedAt?: string;
  categories?: BackendBlogCategory[];
  tags?: string[];
  authorName?: string;
  authorNameBn?: string;
  authorRole?: string;
  authorRoleBn?: string;
  readingMinutes?: number;
  views?: number;
  isFeatured?: boolean;
  allowComments?: boolean;
}

export interface ApiCategoryItem {
  id: string;
  slug: string;
  name: { en: string; bn: string };
  description: { en: string; bn: string };
  postCount: number;
}

export interface ApiTagItem {
  id: string;
  slug: string;
  name: { en: string; bn: string };
  postCount: number;
}

export interface ApiArchiveMonth {
  key: string;
  count: number;
}

export interface ApiBlogComment {
  id: string;
  authorName: string;
  body: string;
  parent: string | null;
  isStaff: boolean;
  createdAt: string;
}

export interface BlogListResult {
  posts: ArticlePostData[];
  total: number;
  page: number;
  pages: number;
}

// Resolves uploaded backend asset paths while leaving absolute URLs and static assets intact
export const resolveAssetUrl = (url?: string): string => {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/assets/")) return trimmed;
  if (trimmed.startsWith("assets/")) return `/${trimmed}`;
  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("/src/uploads/")) {
    return `${API_BASE_URL}${trimmed}`;
  }
  if (trimmed.startsWith("uploads/") || trimmed.startsWith("src/uploads/")) {
    return `${API_BASE_URL}/${trimmed}`;
  }
  if (trimmed.startsWith("/")) return trimmed;
  return `${API_BASE_URL}/${trimmed}`;
};

// Strips HTML tags into plain text for summaries and reading metadata
const stripHtml = (html = ""): string =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Converts Western ASCII digits into Bangla numerals for localized read labels
const toBanglaDigits = (value: string): string => {
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return value.replace(/\d/g, (digit) => digits[Number(digit)] ?? digit);
};

// Normalizes an adjacent post payload from the API into a lightweight navigation link
const mapAdjacentPost = (raw?: BackendBlogPost | null): AdjacentPostRef | null => {
  if (!raw?.slug) return null;
  const titleEn = String(raw.title || raw.slug).trim();
  const titleBn = String(raw.titleBn || titleEn).trim();
  const minutes = Math.max(1, Number(raw.readingMinutes || 0));
  const eyebrow =
    minutes > 0
      ? {
          en: `${minutes} min read`,
          bn: `${toBanglaDigits(String(minutes))} মিনিট পাঠ`,
        }
      : undefined;
  return {
    slug: raw.slug,
    title: { en: titleEn, bn: titleBn },
    eyebrow,
  };
};

// Maps a backend BlogPost document into the bilingual ArticlePostData shape
export const mapApiPostToArticle = (post: BackendBlogPost): ArticlePostData => {
  const rawCategories = Array.isArray(post.categories) ? post.categories : [];
  const mappedCategories = rawCategories
    .filter((cat) => Boolean(cat?.slug))
    .map((cat) => {
      const catNameEn = String(cat.name || cat.slug || "").trim();
      const catNameBn = String(cat.nameBn || catNameEn).trim();
      const catDescEn = String(cat.description || "").trim();
      const catDescBn = String(cat.descriptionBn || catDescEn).trim();
      return {
        id: String(cat.id || cat._id || cat.slug || ""),
        slug: String(cat.slug || "").trim(),
        name: { en: catNameEn, bn: catNameBn },
        description: { en: catDescEn, bn: catDescBn },
      };
    });

  const primaryCat = mappedCategories[0];
  const primarySlug = primaryCat?.slug || "";
  const titleEn = String(post.title || post.slug || "Untitled").trim();
  const titleBn = String(post.titleBn || titleEn).trim();
  const contentEn = String(post.content || "");
  const contentBn = String(post.contentBn || contentEn);
  const excerptEn = String(post.excerpt || stripHtml(contentEn).slice(0, 180)).trim();
  const excerptBn = String(post.excerptBn || excerptEn || stripHtml(contentBn).slice(0, 180)).trim();
  const minutes = Math.max(1, Number(post.readingMinutes || 3));
  const publishedIso = post.publishedAt
    ? new Date(post.publishedAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const authorEn = String(post.authorName || "Editorial Team").trim();
  const authorBn = String(post.authorNameBn || authorEn).trim();
  const roleEn = String(post.authorRole || "Editorial Team").trim();
  const roleBn = String(post.authorRoleBn || roleEn).trim();
  const tagSlugs = Array.isArray(post.tags)
    ? Array.from(new Set(post.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)))
    : [];
  const tagLabels = tagSlugs.map((slug) => formatTagFallbackLabel(slug));
  const catLabelEn = primaryCat?.name.en || "Journal";
  const catLabelBn = primaryCat?.name.bn || "জার্নাল";
  const dateEn = formatPublishedDate(publishedIso, "en");
  const dateBn = formatPublishedDate(publishedIso, "bn");
  const bnMinutes = toBanglaDigits(String(minutes));
  const views = Math.max(0, Number(post.views || 0));

  return {
    slug: post.slug,
    featured: Boolean(post.isFeatured),
    popular: views > 20,
    publishedAt: publishedIso,
    readMinutes: minutes,
    primaryCategory: primarySlug,
    topics: mappedCategories.map((c) => c.slug),
    categoryMeta: mappedCategories,
    tagSlugs,
    tags: { en: tagLabels, bn: tagLabels },
    author: {
      name: { en: authorEn, bn: authorBn },
      role: { en: roleEn, bn: roleBn },
    },
    breadcrumbCategory: { en: catLabelEn, bn: catLabelBn },
    breadcrumbTitle: { en: titleEn, bn: titleBn },
    eyebrow: {
      en: `${catLabelEn} · ${minutes} min read`,
      bn: `${catLabelBn} · ${bnMinutes} মিনিট পাঠ`,
    },
    title: { en: titleEn, bn: titleBn },
    dek: { en: excerptEn, bn: excerptBn },
    meta: {
      en: `${authorEn} · ${dateEn} · ${minutes} min read`,
      bn: `${authorBn} · ${dateBn} · ${bnMinutes} মিনিট পাঠ`,
    },
    cardMeta: {
      en: `${catLabelEn.toUpperCase()} · ${minutes} MIN READ · ${dateEn.toUpperCase()}`,
      bn: `${catLabelBn} · ${bnMinutes} মিনিট পাঠ · ${dateBn}`,
    },
    cardSummary: { en: excerptEn, bn: excerptBn },
    coverImageUrl: resolveAssetUrl(post.coverImageUrl),
    coverImageAlt: String(post.coverImageAlt || titleEn).trim(),
    views,
    allowComments: post.allowComments !== false,
    htmlContent: contentEn || contentBn ? { en: contentEn, bn: contentBn } : undefined,
    blocks: contentEn || contentBn
      ? []
      : [{ type: "paragraph", text: { en: excerptEn, bn: excerptBn } }],
  };
};

// Normalizes raw public site configuration into the SiteConfigData contract
const normalizeSiteConfig = (raw: Record<string, unknown> | null): SiteConfigData | null => {
  if (!raw || typeof raw !== "object") return null;
  const branding = (raw.branding && typeof raw.branding === "object" ? raw.branding : {}) as Record<string, unknown>;
  const contact = (raw.contact && typeof raw.contact === "object" ? raw.contact : {}) as Record<string, unknown>;
  const theme = (raw.theme && typeof raw.theme === "object" ? raw.theme : {}) as Record<string, unknown>;
  const colors = (theme.colors && typeof theme.colors === "object" ? theme.colors : {}) as SiteConfigColors;
  const cms = (raw.cms && typeof raw.cms === "object" ? raw.cms : {}) as Record<string, unknown>;
  const seo = (raw.seo && typeof raw.seo === "object" ? raw.seo : {}) as Record<string, unknown>;
  const seoExtended = (raw.seoExtended && typeof raw.seoExtended === "object" ? raw.seoExtended : {}) as Record<string, unknown>;
  const headerPromos = Array.isArray(cms.headerPromos)
    ? cms.headerPromos
        .map((item) => {
          const entry = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
          return {
            text: String(entry.text || "").trim(),
            link: String(entry.link || "").trim(),
          };
        })
        .filter((item) => item.text.length > 0)
    : [];

  return {
    _id: raw._id ? String(raw._id) : undefined,
    name: String(raw.name || "").trim(),
    domain: String(raw.domain || SITE_DOMAIN).trim(),
    slug: String(raw.slug || SITE_KEY).trim(),
    branding: {
      primaryLogo: String(branding.primaryLogo || "").trim(),
      darkLogo: String(branding.darkLogo || "").trim(),
      invoiceLogo: String(branding.invoiceLogo || "").trim(),
      favicon: String(branding.favicon || "").trim(),
    },
    contact: {
      email: String(contact.email || "").trim(),
      phone: String(contact.phone || "").trim(),
      whatsappNumber: String(contact.whatsappNumber || "").trim(),
      whatsappDefaultMessage: String(contact.whatsappDefaultMessage || "").trim(),
      address: String(contact.address || "").trim(),
      facebookUrl: String(contact.facebookUrl || "").trim(),
      instagramUrl: String(contact.instagramUrl || "").trim(),
    },
    theme: {
      colors,
      fontSans: String(theme.fontSans || "").trim(),
      fontDisplay: String(theme.fontDisplay || "").trim(),
      themeColor: String(theme.themeColor || "").trim(),
    },
    cms: {
      announcement: String(cms.announcement || "").trim(),
      promoMessages: Array.isArray(cms.promoMessages)
        ? cms.promoMessages.map((msg) => String(msg || "").trim()).filter(Boolean)
        : [],
      headerPromos,
      copyright: String(cms.copyright || "").trim(),
      copyrightBn: String(cms.copyrightBn || "").trim(),
      about: String(cms.about || "").trim(),
      aboutBn: String(cms.aboutBn || "").trim(),
      journal:
        cms.journal && typeof cms.journal === "object"
          ? (cms.journal as Record<string, unknown>)
          : undefined,
    },
    slides: Array.isArray(raw.slides) ? (raw.slides as SiteConfigData["slides"]) : [],
    seo: {
      title: String(seo.title || "").trim(),
      keywords: String(seo.keywords || "").trim(),
      description: String(seo.description || "").trim(),
      ogTitle: String(seo.ogTitle || "").trim(),
      ogDescription: String(seo.ogDescription || "").trim(),
      ogImage: String(seo.ogImage || "").trim(),
    },
    seoExtended: {
      canonicalBaseUrl: String(seoExtended.canonicalBaseUrl || "").trim(),
      robotsDirective: String(seoExtended.robotsDirective || "").trim(),
      robotsTxt: String(seoExtended.robotsTxt || "").trim(),
      gscVerificationCode: String(seoExtended.gscVerificationCode || "").trim(),
    },
  };
};

// Fetches storefront site configuration dynamically with no-store caching
export const fetchSiteConfig = async (): Promise<SiteConfigData | null> => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(SITE_DOMAIN)}`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const candidate = json?.data?.storefrontConfig ?? json?.data ?? null;
    return normalizeSiteConfig(candidate);
  } catch {
    return null;
  }
};

// Fetches paginated public blog posts with filtering, search, and sorting
export const fetchBlogPosts = async (params?: {
  page?: number;
  limit?: number;
  category?: string;
  tag?: string;
  month?: string;
  q?: string;
  featured?: boolean;
  sort?: SortOrder;
  exclude?: string;
}): Promise<BlogListResult> => {
  const requestedPage = Math.max(1, params?.page ?? 1);
  try {
    const query = new URLSearchParams();
    query.set("page", String(requestedPage));
    query.set("limit", String(Math.min(50, Math.max(1, params?.limit ?? 12))));
    if (params?.category && params.category !== "all") {
      query.set("category", params.category);
    }
    if (params?.tag) query.set("tag", params.tag);
    if (params?.month) query.set("month", params.month);
    if (params?.q?.trim()) query.set("q", params.q.trim());
    if (params?.featured) query.set("featured", "true");
    if (params?.sort) query.set("sort", params.sort);
    if (params?.exclude) query.set("exclude", params.exclude);

    const res = await fetch(`${API_BASE_URL}/api/v1/blog/posts?${query.toString()}`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return { posts: [], total: 0, page: requestedPage, pages: 1 };
    }
    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? (json.data as BackendBlogPost[]) : [];
    const total = Number(json?.meta?.total ?? rawList.length);
    const page = Math.max(1, Number(json?.meta?.page ?? requestedPage));
    const pages = Math.max(1, Number(json?.meta?.pages ?? 1));
    return {
      posts: rawList.map((item) => mapApiPostToArticle(item)),
      total,
      page,
      pages,
    };
  } catch {
    return { posts: [], total: 0, page: requestedPage, pages: 1 };
  }
};

// Fetches a single published blog post along with related and adjacent posts
export const fetchBlogPostBySlug = async (
  slug: string
): Promise<{
  post: ArticlePostData;
  related: ArticlePostData[];
  previous: AdjacentPostRef | null;
  next: AdjacentPostRef | null;
} | null> => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/blog/posts/${encodeURIComponent(slug)}`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.data;
    if (!raw?.slug) return null;
    const related = Array.isArray(raw.related)
      ? raw.related.map((item: BackendBlogPost) => mapApiPostToArticle(item))
      : [];
    return {
      post: mapApiPostToArticle(raw),
      related,
      previous: mapAdjacentPost(raw.previous),
      next: mapAdjacentPost(raw.next),
    };
  } catch {
    return null;
  }
};

// Fetches all public blog categories with published post counts
export const fetchBlogCategories = async (): Promise<ApiCategoryItem[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/blog/categories`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? json.data : [];
    return rawList
      .filter((item: Record<string, unknown>) => Boolean(item?.slug))
      .map((item: Record<string, unknown>) => {
        const nameEn = String(item.name || item.slug || "").trim();
        const nameBn = String(item.nameBn || nameEn).trim();
        const descEn = String(item.description || "").trim();
        const descBn = String(item.descriptionBn || descEn).trim();
        return {
          id: String(item.id || item._id || item.slug || ""),
          slug: String(item.slug || "").trim(),
          name: { en: nameEn, bn: nameBn },
          description: { en: descEn, bn: descBn },
          postCount: Math.max(0, Number(item.postCount || 0)),
        };
      });
  } catch {
    return [];
  }
};

// Fetches all public blog tags with published post counts
export const fetchBlogTags = async (): Promise<ApiTagItem[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/blog/tags`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? json.data : [];
    return rawList
      .filter((item: Record<string, unknown>) => Boolean(item?.slug))
      .map((item: Record<string, unknown>) => {
        const nameEn = String(item.name || formatTagFallbackLabel(String(item.slug))).trim();
        const nameBn = String(item.nameBn || nameEn).trim();
        return {
          id: String(item.id || item._id || item.slug || ""),
          slug: String(item.slug || "").trim().toLowerCase(),
          name: { en: nameEn, bn: nameBn },
          postCount: Math.max(0, Number(item.postCount || 0)),
        };
      });
  } catch {
    return [];
  }
};

// Fetches monthly archive buckets with published post counts
export const fetchBlogArchives = async (): Promise<ApiArchiveMonth[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/blog/archives`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? json.data : [];
    return rawList
      .filter((item: Record<string, unknown>) => Boolean(item?.key))
      .map((item: Record<string, unknown>) => ({
        key: String(item.key || "").trim(),
        count: Math.max(0, Number(item.count || 0)),
      }));
  } catch {
    return [];
  }
};

// Fetches approved comments and comment availability for a blog post
export const fetchBlogComments = async (
  slug: string
): Promise<{ comments: ApiBlogComment[]; allowComments: boolean }> => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/blog/posts/${encodeURIComponent(slug)}/comments`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) {
      return { comments: [], allowComments: true };
    }
    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? json.data : [];
    return {
      comments: rawList.map((item: Record<string, unknown>) => ({
        id: String(item.id || item._id || ""),
        authorName: String(item.authorName || "Reader").trim(),
        body: String(item.body || "").trim(),
        parent: item.parent ? String(item.parent) : null,
        isStaff: Boolean(item.isStaff),
        createdAt: String(item.createdAt || ""),
      })),
      allowComments: json?.meta?.allowComments !== false,
    };
  } catch {
    return { comments: [], allowComments: true };
  }
};

// Submits a reader comment for moderation on a blog post
export const submitBlogComment = async (
  slug: string,
  payload: { name: string; email?: string; body: string; website?: string }
): Promise<{ ok: boolean; message?: string }> => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/blog/posts/${encodeURIComponent(slug)}/comments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        body: JSON.stringify(payload),
      }
    );
    const json = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      message: json?.message,
    };
  } catch {
    return { ok: false, message: "Unable to submit your comment right now." };
  }
};

// Records a non-blocking blog post view count increment on the backend
export const recordBlogPostView = async (slug: string): Promise<void> => {
  try {
    await fetch(`${API_BASE_URL}/api/v1/blog/posts/${encodeURIComponent(slug)}/view`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
    });
  } catch {
    return;
  }
};

// Fetches paginated items from the shared items catalog collection
export const fetchItems = async (params?: { skip?: number; limit?: number }) => {
  try {
    const skip = Math.max(0, params?.skip ?? 0);
    const limit = Math.min(50, Math.max(1, params?.limit ?? 12));
    const res = await fetch(
      `${API_BASE_URL}/api/v1/items?skip=${skip}&limit=${limit}`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
};

// Subscribes an email address to the backend newsletter list
export const subscribeNewsletter = async (
  email: string
): Promise<{ ok: boolean; alreadySubscribed?: boolean; message?: string }> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/subscribers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      body: JSON.stringify({ email, siteKey: SITE_KEY }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      return { ok: true, message: json?.message };
    }
    const alreadySubscribed =
      res.status === 400 &&
      String(json?.message || "").toLowerCase().includes("already");
    return {
      ok: alreadySubscribed,
      alreadySubscribed,
      message: json?.message || "Unable to subscribe right now.",
    };
  } catch {
    return { ok: false, message: "Unable to reach the subscription service." };
  }
};

// Submits a contact message to the backend contact endpoint
export const submitContactMessage = async (payload: {
  fullName: string;
  email: string;
  phone?: string;
  message: string;
}): Promise<{ ok: boolean; message?: string }> => {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      body: JSON.stringify({ ...payload, siteKey: SITE_KEY }),
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, message: json?.message };
  } catch {
    return { ok: false, message: "Unable to send your message right now." };
  }
};
