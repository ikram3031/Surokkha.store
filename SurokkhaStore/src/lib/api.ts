import type { ArticlePostData, CategorySlug } from "./posts";

const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "https://api.surokkha.store";

export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, "");
export const SITE_KEY = process.env.NEXT_PUBLIC_SITE_KEY || "str";
export const SITE_DOMAIN = process.env.NEXT_PUBLIC_SITE_DOMAIN || "surokkha.store";

export interface BackendBlogPost {
  id?: string;
  _id?: string;
  title?: string;
  slug: string;
  excerpt?: string;
  content?: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  publishedAt?: string;
  categories?: Array<{ id?: string; name?: string; slug?: string }>;
  tags?: string[];
  authorName?: string;
  readingMinutes?: number;
  views?: number;
  isFeatured?: boolean;
}

export interface PaginatedResponse<T> {
  status: string;
  data: T[];
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    pages?: number;
  };
}

// Strips HTML tags into plain text for summaries and reading metadata
const stripHtml = (html = ""): string =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Resolves a valid CategorySlug from a backend category slug with safe fallback
const resolveCategorySlug = (slug = ""): CategorySlug => {
  const valid: CategorySlug[] = [
    "wellbeing",
    "relationships",
    "everyday-care",
    "guides",
    "body-health",
  ];
  return valid.includes(slug as CategorySlug) ? (slug as CategorySlug) : "guides";
};

// Maps a backend BlogPostModel document into the frontend ArticlePostData shape
export const mapApiPostToArticle = (post: BackendBlogPost): ArticlePostData => {
  const primaryCat = post.categories?.[0];
  const primarySlug = resolveCategorySlug(primaryCat?.slug);
  const title = String(post.title || post.slug || "Untitled").trim();
  const excerpt = String(post.excerpt || stripHtml(post.content).slice(0, 180)).trim();
  const minutes = Math.max(1, Number(post.readingMinutes || 3));
  const publishedIso = post.publishedAt
    ? new Date(post.publishedAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const author = String(post.authorName || "Surokkha Editorial").trim();
  const tags = Array.isArray(post.tags) ? post.tags.map((t) => String(t).toLowerCase()) : [];

  return {
    slug: post.slug,
    featured: Boolean(post.isFeatured),
    popular: Number(post.views || 0) > 20,
    publishedAt: publishedIso,
    readMinutes: minutes,
    primaryCategory: primarySlug,
    topics: [primarySlug],
    tagSlugs: tags,
    tags: { en: tags, bn: tags },
    author: {
      name: { en: author, bn: author },
      role: { en: "Editorial Team", bn: "সম্পাদনা দল" },
    },
    breadcrumbCategory: {
      en: primaryCat?.name || "Journal",
      bn: primaryCat?.name || "জার্নাল",
    },
    breadcrumbTitle: { en: title, bn: title },
    eyebrow: {
      en: primaryCat?.name || "Surokkha Journal",
      bn: primaryCat?.name || "সুরক্ষা জার্নাল",
    },
    title: { en: title, bn: title },
    dek: { en: excerpt, bn: excerpt },
    meta: {
      en: `${author} · ${minutes} min read`,
      bn: `${author} · ${minutes} মিনিট পাঠ`,
    },
    cardMeta: {
      en: `${primaryCat?.name || "Guide"} · ${minutes} min`,
      bn: `${primaryCat?.name || "গাইড"} · ${minutes} মিনিট`,
    },
    cardSummary: { en: excerpt, bn: excerpt },
    coverImageUrl: post.coverImageUrl || "",
    htmlContent: post.content ? { en: post.content, bn: post.content } : undefined,
    blocks: post.content
      ? []
      : [{ type: "paragraph", text: { en: excerpt, bn: excerpt } }],
  };
};

// Fetches storefront site configuration from the backend for surokkha.store
export const fetchSiteConfig = async () => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(SITE_DOMAIN)}`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        signal: AbortSignal.timeout(3000),
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
};

// Fetches paginated public blog posts from the backend
export const fetchBlogPosts = async (params?: {
  page?: number;
  limit?: number;
  category?: string;
  tag?: string;
  q?: string;
  featured?: boolean;
}): Promise<PaginatedResponse<BackendBlogPost> | null> => {
  try {
    const query = new URLSearchParams();
    query.set("page", String(Math.max(1, params?.page ?? 1)));
    query.set("limit", String(Math.min(50, Math.max(1, params?.limit ?? 12))));
    if (params?.category) query.set("category", params.category);
    if (params?.tag) query.set("tag", params.tag);
    if (params?.q) query.set("q", params.q);
    if (params?.featured) query.set("featured", "true");

    const res = await fetch(`${API_BASE_URL}/api/v1/blog/posts?${query.toString()}`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Domain": SITE_DOMAIN,
      },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as PaginatedResponse<BackendBlogPost>;
  } catch {
    return null;
  }
};

// Fetches a single published blog post and its related posts by slug
export const fetchBlogPostBySlug = async (
  slug: string
): Promise<{ post: ArticlePostData; related: ArticlePostData[] } | null> => {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/blog/posts/${encodeURIComponent(slug)}`,
      {
        headers: {
          Accept: "application/json",
          "X-Tenant-Domain": SITE_DOMAIN,
        },
        next: { revalidate: 60 },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.data;
    if (!raw?.slug) return null;
    const related = Array.isArray(raw.related)
      ? raw.related.map((item: BackendBlogPost) => mapApiPostToArticle(item))
      : [];
    return { post: mapApiPostToArticle(raw), related };
  } catch {
    return null;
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
        next: { revalidate: 60 },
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
