"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Menu, X } from "lucide-react";
import Link from "next/link";
import { JOURNAL_COPY } from "@/lib/journal";
import { EDITORIAL_PAGES_COPY } from "@/lib/pages";
import { useLanguage } from "./LanguageProvider";

const languages = { en: "English", bn: "বাংলা" } as const;
const destinations = [
  ["home", "/"],
  ["latest", "/#latest"],
  ["archive", "/blog"],
  ["guides", "/#guides"],
  ["about", "/about"],
  ["contact", "/contact"],
] as const;

const panel = "absolute right-0 top-full z-30 mt-2 rounded-xl border border-border-subtle bg-surface p-1 text-sm text-ink";
const item = "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 leading-5 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-outline-rose";

// Keep the language picker and mobile navigation mutually exclusive.
export const HeaderActions = () => {
  const { language, setLanguage } = useLanguage();
  const copy = JOURNAL_COPY[language];
  const nav = EDITORIAL_PAGES_COPY[language].nav;
  const [open, setOpen] = useState<"language" | "menu" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    // Leave clicks and keyboard navigation inside either control intact.
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative flex shrink-0 items-center gap-2.5"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        (open === "language" ? languageButton : menuButton).current?.focus();
        setOpen(null);
      }}
    >
      <div className="relative">
        <button
          ref={languageButton}
          type="button"
          aria-label={`${copy.languageLabel}: ${languages[language]}`}
          aria-expanded={open === "language"}
          aria-controls={`${id}-language`}
          onClick={() => setOpen(open === "language" ? null : "language")}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-[5px] text-xs font-semibold leading-5 text-ink hover:border-outline-rose focus-visible:outline-2 focus-visible:outline-outline-rose"
        >
          <Globe size={15} aria-hidden="true" />
          <span className="w-8">{language === "en" ? "EN" : "বাংলা"}</span>
          <ChevronDown size={14} aria-hidden="true" className={open === "language" ? "rotate-180" : ""} />
        </button>
        <div id={`${id}-language`} hidden={open !== "language"} className={`${panel} w-36`}>
          {(["en", "bn"] as const).map((code) => (
            <button
              type="button"
              key={code}
              lang={code}
              aria-pressed={code === language}
              className={`${item} aria-pressed:bg-rose-tonal aria-pressed:text-outline-text`}
              onClick={() => {
                setLanguage(code);
                setOpen(null);
                languageButton.current?.focus();
              }}
            >
              {languages[code]}
              {language === code && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
      <button
        ref={menuButton}
        type="button"
        aria-label={copy.navAriaLabel}
        aria-expanded={open === "menu"}
        aria-controls={`${id}-navigation`}
        onClick={() => setOpen(open === "menu" ? null : "menu")}
        className="grid size-9 cursor-pointer place-items-center rounded-lg bg-[var(--site-primary,var(--primary))] text-on-primary focus-visible:outline-2 focus-visible:outline-outline-rose min-[861px]:hidden"
      >
        {open === "menu" ? <X size={20} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
      </button>
      <div id={`${id}-navigation`} hidden={open !== "menu"} className={`${panel} w-48 min-[861px]:hidden`}>
        {destinations.map(([key, href]) => (
          <Link key={key} href={href} className={item} onClick={() => setOpen(null)}>
            {nav[key]}
          </Link>
        ))}
      </div>
    </div>
  );
};
