import { JournalShell } from "@/components/JournalShell";
import { fetchBlogCategories, fetchBlogPosts } from "@/lib/api";

export const dynamic = "force-dynamic";

// Loads live featured post, latest posts, and categories for the homepage
const HomePage = async () => {
  const [featuredRes, latestRes, categories] = await Promise.all([
    fetchBlogPosts({ featured: true, limit: 1, sort: "newest" }),
    fetchBlogPosts({ limit: 6, sort: "newest" }),
    fetchBlogCategories(),
  ]);

  const featuredPost = featuredRes.posts[0] ?? latestRes.posts[0] ?? null;

  return (
    <JournalShell
      featuredPost={featuredPost}
      initialPosts={latestRes.posts}
      categories={categories}
    />
  );
};

export default HomePage;
