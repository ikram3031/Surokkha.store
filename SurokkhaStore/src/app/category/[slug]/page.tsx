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

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

// Generates category archive metadata dynamically from live API taxonomy and siteConfig
export const generateMetadata = async ({
  params,
}: CategoryPageProps): Promise<Metadata> => {
  const { slug } = await params;
  const [siteConfig, categories] = await Promise.all([
    fetchSiteConfig(),
    fetchBlogCategories(),
  ]);
  const brandName = siteConfig?.name?.trim() || "Surokkha";
  const category = categories.find((item) => item.slug === slug);
  if (!category) {
    return { title: `Category not found — ${brandName} Journal` };
  }
  return {
    title: `${category.name.en} — ${brandName} Journal`,
    description:
      category.description.en || `Articles in ${category.name.en} from ${brandName}.`,
  };
};

// Renders the live category archive page or returns 404 when category does not exist
const CategoryArchivePage = async ({ params }: CategoryPageProps) => {
  const { slug } = await params;
  const [categories, tags, archives, postsRes, popularRes] = await Promise.all([
    fetchBlogCategories(),
    fetchBlogTags(),
    fetchBlogArchives(),
    fetchBlogPosts({ category: slug, page: 1, limit: PAGE_SIZE, sort: "newest" }),
    fetchBlogPosts({ limit: 3, sort: "popular" }),
  ]);

  const category = categories.find((item) => item.slug === slug);
  if (!category) {
    notFound();
  }

  return (
    <ArchiveExplorer
      mode="category"
      initialPosts={postsRes.posts}
      initialTotal={postsRes.total}
      initialPage={postsRes.page}
      initialPages={postsRes.pages}
      categories={categories}
      tags={tags}
      archives={archives}
      popularPosts={popularRes.posts}
      initialCategory={category.slug}
      eyebrow={{
        en: BLOG_NAV_COPY.en.categoryEyebrow,
        bn: BLOG_NAV_COPY.bn.categoryEyebrow,
      }}
      heading={category.name}
      intro={category.description}
      breadcrumbCurrent={category.name}
    />
  );
};

export default CategoryArchivePage;
