import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogPostView } from "@/components/BlogPostView";
import { fetchBlogPostBySlug } from "@/lib/api";
import { BLOG_POSTS, getPostBySlug, getRelatedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// Returns static params for built-in curated posts
export const generateStaticParams = () =>
  BLOG_POSTS.map((post) => ({ slug: post.slug }));

// Resolves a blog post and its related articles from the backend API with static fallback
const loadPostWithRelated = async (slug: string) => {
  const live = await fetchBlogPostBySlug(slug);
  if (live) {
    return live;
  }
  const fallbackPost = getPostBySlug(slug);
  if (!fallbackPost) {
    return null;
  }
  return {
    post: fallbackPost,
    related: getRelatedPosts(fallbackPost.slug),
  };
};

// Generates per-article metadata for SEO and social previews
export const generateMetadata = async ({
  params,
}: BlogPostPageProps): Promise<Metadata> => {
  const { slug } = await params;
  const resolved = await loadPostWithRelated(slug);
  const post = resolved?.post;

  if (!post) {
    return {
      title: "Surokkha journal",
    };
  }

  return {
    title: `${post.title.en} | Surokkha`,
    description: post.dek.en,
    openGraph: {
      title: `${post.title.en} | Surokkha`,
      description: post.dek.en,
      type: "article",
    },
  };
};

// Renders the blog article page with live backend data or curated fallback content
const BlogPostPage = async ({ params }: BlogPostPageProps) => {
  const { slug } = await params;
  const resolved = await loadPostWithRelated(slug);

  if (!resolved) {
    notFound();
  }

  return (
    <BlogPostView post={resolved.post} relatedPosts={resolved.related} />
  );
};

export default BlogPostPage;
