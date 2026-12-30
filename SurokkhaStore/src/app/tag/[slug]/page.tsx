import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { BLOG_NAV_COPY, TAG_DEFINITIONS, getTagBySlug } from "@/lib/posts";

interface TagPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return TAG_DEFINITIONS.map((tag) => ({
    slug: tag.slug,
  }));
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tag = getTagBySlug(slug);
  if (!tag) {
    return { title: "Tag not found — Surokkha Journal" };
  }
  return {
    title: `#${tag.label.en} — Surokkha Journal`,
    description: BLOG_NAV_COPY.en.tagIntro(tag.label.en),
  };
}

export default async function TagArchivePage({ params }: TagPageProps) {
  const { slug } = await params;
  const tag = getTagBySlug(slug);

  if (!tag) {
    notFound();
  }

  return (
    <ArchiveExplorer
      mode="tag"
      initialTagSlug={tag.slug}
      eyebrow={{
        en: BLOG_NAV_COPY.en.tagEyebrow,
        bn: BLOG_NAV_COPY.bn.tagEyebrow,
      }}
      heading={{
        en: `#${tag.label.en}`,
        bn: `#${tag.label.bn}`,
      }}
      intro={{
        en: BLOG_NAV_COPY.en.tagIntro(tag.label.en),
        bn: BLOG_NAV_COPY.bn.tagIntro(tag.label.bn),
      }}
      breadcrumbCurrent={{
        en: `#${tag.label.en}`,
        bn: `#${tag.label.bn}`,
      }}
    />
  );
}
