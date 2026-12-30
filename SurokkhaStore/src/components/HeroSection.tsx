"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { SUROKKHA_LOGO_SRC, type Language } from "@/lib/journal";
import {
  BLOG_NAV_COPY,
  POST_PAGE_COPY,
  type ArticlePostData,
} from "@/lib/posts";
import { useBookmarks } from "./BookmarksProvider";

interface HeroSectionProps {
  language: Language;
  featuredPost: ArticlePostData;
}

export function HeroSection({ language, featuredPost }: HeroSectionProps) {
  const navCopy = BLOG_NAV_COPY[language];
  const postCopy = POST_PAGE_COPY[language];
  const { isSaved, toggleSaved } = useBookmarks();
  const saved = isSaved(featuredPost.slug);

  return (
    <section className="mx-auto grid min-h-[540px] w-[min(1180px,calc(100%-32px))] grid-cols-[1.08fr_0.92fr] items-center gap-[56px] pt-[68px] pb-[64px] max-[820px]:grid-cols-1 max-[820px]:gap-[35px] max-[820px]:py-[52px] max-[560px]:w-[min(100%-24px,1180px)]">
      <div>
        <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
          {navCopy.coverStoryEyebrow}
        </div>
        <h1 className="mt-2 max-w-[650px] font-display text-[clamp(38px,5.4vw,64px)] leading-[1.05] font-normal text-[#fbf5ec]">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="transition-colors hover:text-[#ffb3c1]"
          >
            {featuredPost.title[language]}
          </Link>
        </h1>
        <p className="mt-[22px] mb-[26px] max-w-[560px] text-[17px] leading-[1.8] text-[#d9cfd2]">
          {featuredPost.dek[language]}
        </p>

        <div className="flex flex-wrap items-center gap-[12px]">
          <Link
            href={`/blog/${featuredPost.slug}`}
            className="inline-flex items-center justify-center rounded-full bg-[#e11d48] px-[22px] py-[13px] text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-[#be123c]"
          >
            {navCopy.readFullGuide}
          </Link>
          <Link
            href="/ask"
            className="inline-flex items-center justify-center rounded-full border border-[#e6c27a] px-[20px] py-[13px] text-[14px] font-semibold text-[#f3d9a4] transition-colors duration-200 hover:bg-[rgba(230,194,122,0.12)]"
          >
            {navCopy.navAsk}
          </Link>
          <button
            type="button"
            onClick={() => toggleSaved(featuredPost.slug)}
            aria-pressed={saved}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-[16px] py-[12px] text-[13px] font-medium transition-colors ${
              saved
                ? "border-[#fb7185] bg-[#3a1520] text-[#ffb3c1]"
                : "border-[#3a2a2e] bg-[#1c1416] text-[#d9cfd2] hover:border-[#fb7185] hover:text-[#ffb3c1]"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
              aria-hidden="true"
            />
            <span>{saved ? postCopy.savedArticle : postCopy.saveArticle}</span>
          </button>
        </div>

        <p className="mt-[24px] text-[13px] text-[#bdb2b5]">
          <strong className="font-medium text-[#ffb3c1]">
            {featuredPost.cardMeta[language]}
          </strong>{" "}
          · {featuredPost.author.name[language]}
        </p>
      </div>

      <Link
        href={`/blog/${featuredPost.slug}`}
        className="group relative block min-h-[420px] overflow-hidden rounded-[14px] border border-[#3a2a2e] bg-[#261b1e] transition-colors hover:border-[#fb7185] before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_70%_25%,rgba(251,80,114,0.24),transparent_33%),linear-gradient(145deg,rgba(225,29,72,0.24),transparent_55%)] before:content-[''] max-[820px]:min-h-[330px]"
        aria-label={featuredPost.title[language]}
      >
        <div className="pointer-events-none absolute top-[42%] left-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[rgba(251,113,133,0.3)]" />
        <div className="absolute inset-0 flex items-center justify-center px-[35px] pt-[35px] pb-[118px]">
          <img
            src={SUROKKHA_LOGO_SRC}
            alt="Surokkha mark"
            className="block max-h-[75%] w-[64%] object-contain opacity-96 drop-shadow-[0_18px_40px_rgba(0,0,0,0.38)] transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="absolute right-[22px] bottom-[22px] left-[22px] rounded-[10px] border border-[#3a2a2e] bg-[rgba(17,13,15,0.82)] px-[16px] py-[14px]">
          <span className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            {featuredPost.eyebrow[language]}
          </span>
          <b className="mt-[4px] block font-display text-[20px] font-normal text-[#fbf5ec]">
            {featuredPost.breadcrumbTitle[language]}
          </b>
        </div>
      </Link>
    </section>
  );
}
