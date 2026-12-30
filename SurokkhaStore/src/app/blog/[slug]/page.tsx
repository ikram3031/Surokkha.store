import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogPostView } from "@/components/BlogPostView";
import { fetchBlogPostBySlug, fetchSiteConfig } from "@/lib/api";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// Generates per-article metadata exclusively from live backend post and site config
export const generateMetadata = async ({
  params,
}: BlogPostPageProps): Promise<Metadata> => {
  const { slug } = await params;
  const [resolved, siteConfig] = await Promise.all([
    fetchBlogPostBySlug(slug),
    fetchSiteConfig(),
  ]);
  const brandName = siteConfig?.name?.trim() || "Surokkha";
  const post = resolved?.post;

  if (!post) {
    return {
      title: `${brandName} journal`,
    };
  }

  const canonicalBase =
    siteConfig?.seoExtended?.canonicalBaseUrl?.trim() ||
    `https://${siteConfig?.domain || "surokkha.store"}`;

  return {
    title: `${post.title.en} | ${brandName}`,
    description: post.dek.en,
    alternates: {
      canonical: `${canonicalBase.replace(/\/+$/, "")}/blog/${post.slug}`,
    },
    openGraph: {
      title: `${post.title.en} | ${brandName}`,
      description: post.dek.en,
      type: "article",
      images: post.coverImageUrl ? [{ url: post.coverImageUrl }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title.en} | ${brandName}`,
      description: post.dek.en,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
};

// Renders a published article from the backend API or returns 404 when absent
const BlogPostPage = async ({ params }: BlogPostPageProps) => {
  const { slug } = await params;
  const resolved = await fetchBlogPostBySlug(slug);

  if (!resolved) {
    notFound();
  }

  return (
    <BlogPostView
      post={resolved.post}
      relatedPosts={resolved.related}
      previousPost={resolved.previous}
      nextPost={resolved.next}
    />
  );
};

export default BlogPostPage;
