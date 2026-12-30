import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import {
  BLOG_NAV_COPY,
  CATEGORY_DEFINITIONS,
  getCategoryBySlug,
} from "@/lib/posts";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CATEGORY_DEFINITIONS.map((category) => ({
    slug: category.slug,
  }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) {
    return { title: "Category not found — Surokkha Journal" };
  }
  return {
    title: `${category.label.en} — Surokkha Journal`,
    description: category.description.en,
  };
}

export default async function CategoryArchivePage({
  params,
}: CategoryPageProps) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <ArchiveExplorer
      mode="category"
      initialCategory={category.slug}
      eyebrow={{
        en: BLOG_NAV_COPY.en.categoryEyebrow,
        bn: BLOG_NAV_COPY.bn.categoryEyebrow,
      }}
      heading={category.label}
      intro={category.description}
      breadcrumbCurrent={category.label}
    />
  );
}
