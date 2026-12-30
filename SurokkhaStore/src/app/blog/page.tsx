import type { Metadata } from "next";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { BLOG_NAV_COPY } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Article Archive — Surokkha Journal",
  description:
    "Browse the complete Surokkha Journal editorial archive by category, tag, or publication month in English and Bangla.",
};

interface BlogArchivePageProps {
  searchParams: Promise<{ month?: string; q?: string }>;
}

export default async function BlogArchivePage({
  searchParams,
}: BlogArchivePageProps) {
  const resolved = await searchParams;
  const monthKey = typeof resolved.month === "string" ? resolved.month : "";
  const query = typeof resolved.q === "string" ? resolved.q : "";

  return (
    <ArchiveExplorer
      mode="archive"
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
}
