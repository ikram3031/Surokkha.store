import type { Metadata } from "next";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import {
  fetchBlogArchives,
  fetchBlogCategories,
  fetchBlogPosts,
  fetchBlogTags,
  fetchSiteConfig,
} from "@/lib/api";
import { BLOG_NAV_COPY } from "@/lib/posts";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 6;

interface BlogArchivePageProps {
  searchParams: Promise<{ month?: string; q?: string; category?: string; tag?: string; page?: string }>;
}

// Generates archive page metadata using live site configuration
export const generateMetadata = async (): Promise<Metadata> => {
  const siteConfig = await fetchSiteConfig();
  const brandName = siteConfig?.name?.trim() || "Surokkha";
  return {
    title: `Article Archive — ${brandName} Journal`,
    description: `Browse the complete ${brandName} Journal editorial archive by category, tag, or publication month in English and Bangla.`,
  };
};

// Loads paginated posts and taxonomy facets from the backend for the archive page
const BlogArchivePage = async ({ searchParams }: BlogArchivePageProps) => {
  const resolved = await searchParams;
  const monthKey = typeof resolved.month === "string" ? resolved.month : "";
  const query = typeof resolved.q === "string" ? resolved.q : "";
  const category = typeof resolved.category === "string" ? resolved.category : "all";
  const tag = typeof resolved.tag === "string" ? resolved.tag : "";
  const requestedPage = Math.max(1, Number(resolved.page) || 1);

  const [postsRes, categories, tags, archives, popularRes] = await Promise.all([
    fetchBlogPosts({
      page: requestedPage,
      limit: PAGE_SIZE,
      category: category !== "all" ? category : undefined,
      tag: tag || undefined,
      month: monthKey || undefined,
      q: query || undefined,
      sort: "newest",
    }),
    fetchBlogCategories(),
    fetchBlogTags(),
    fetchBlogArchives(),
    fetchBlogPosts({ limit: 3, sort: "popular" }),
  ]);

  return (
    <ArchiveExplorer
      mode="archive"
      initialPosts={postsRes.posts}
      initialTotal={postsRes.total}
      initialPage={postsRes.page}
      initialPages={postsRes.pages}
      categories={categories}
      tags={tags}
      archives={archives}
      popularPosts={popularRes.posts}
      initialCategory={category !== "all" ? category : undefined}
      initialTagSlug={tag}
      initialMonthKey={monthKey}
      initialQuery={query}
      eyebrow={{
        en: BLOG_NAV_COPY.en.archivePageEyebrow,
        bn: BLOG_NAV_COPY.bn.archivePageEyebrow,
      }}
      heading={{
        en: BLOG_NAV_COPY.en.archivePageHeading,
        bn: BLOG_NAV_COPY.bn.archivePageHeading,
      }}
      intro={{
        en: BLOG_NAV_COPY.en.archivePageIntro,
        bn: BLOG_NAV_COPY.bn.archivePageIntro,
      }}
      breadcrumbCurrent={{
        en: BLOG_NAV_COPY.en.navArchive,
        bn: BLOG_NAV_COPY.bn.navArchive,
      }}
    />
  );
};

export default BlogArchivePage;
