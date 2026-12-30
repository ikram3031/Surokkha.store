import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

interface TagPageProps {
  params: Promise<{ slug: string }>;
}

// Generates tag archive metadata dynamically from live API tags and siteConfig
export const generateMetadata = async ({
  params,
}: TagPageProps): Promise<Metadata> => {
  const { slug } = await params;
  const normalized = slug.toLowerCase();
  const [siteConfig, tags] = await Promise.all([
    fetchSiteConfig(),
    fetchBlogTags(),
  ]);
  const brandName = siteConfig?.name?.trim() || "Surokkha";
  const tag = tags.find((item) => item.slug === normalized);
  if (!tag) {
    return { title: `Tag not found — ${brandName} Journal` };
  }
  return {
    title: `#${tag.name.en} — ${brandName} Journal`,
    description: BLOG_NAV_COPY.en.tagIntro(tag.name.en),
  };
};

// Renders the live tag archive page or returns 404 when tag does not exist
const TagArchivePage = async ({ params }: TagPageProps) => {
  const { slug } = await params;
  const normalized = slug.toLowerCase();
  const [categories, tags, archives, postsRes, popularRes] = await Promise.all([
    fetchBlogCategories(),
    fetchBlogTags(),
    fetchBlogArchives(),
    fetchBlogPosts({ tag: normalized, page: 1, limit: PAGE_SIZE, sort: "newest" }),
    fetchBlogPosts({ limit: 3, sort: "popular" }),
  ]);

  const tag = tags.find((item) => item.slug === normalized);
  if (!tag) {
    notFound();
  }

  return (
    <ArchiveExplorer
      mode="tag"
      initialPosts={postsRes.posts}
      initialTotal={postsRes.total}
      initialPage={postsRes.page}
      initialPages={postsRes.pages}
      categories={categories}
      tags={tags}
      archives={archives}
      popularPosts={popularRes.posts}
      initialTagSlug={tag.slug}
      eyebrow={{
        en: BLOG_NAV_COPY.en.tagEyebrow,
        bn: BLOG_NAV_COPY.bn.tagEyebrow,
      }}
      heading={{
        en: `#${tag.name.en}`,
        bn: `#${tag.name.bn}`,
      }}
      intro={{
        en: BLOG_NAV_COPY.en.tagIntro(tag.name.en),
        bn: BLOG_NAV_COPY.bn.tagIntro(tag.name.bn),
      }}
      breadcrumbCurrent={{
        en: `#${tag.name.en}`,
        bn: `#${tag.name.bn}`,
      }}
    />
  );
};

export default TagArchivePage;
