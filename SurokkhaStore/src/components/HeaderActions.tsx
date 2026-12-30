"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Archive,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Globe,
  House,
  Info,
  Mail,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { mergeJournalCopy } from "@/lib/journal";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";
import styles from "./HeaderActions.module.css";

const languages = { en: "English", bn: "বাংলা" } as const;
const destinations = [
  ["home", "/", House],
  ["latest", "/#latest", Clock],
  ["archive", "/blog", Archive],
  ["guides", "/#guides", BookOpen],
  ["saved", "/saved", Bookmark],
  ["about", "/about", Info],
  ["contact", "/contact", Mail],
] as const;

const panel =
  "absolute right-0 top-full z-30 mt-2 rounded-xl border border-border-subtle bg-surface p-1 text-sm text-ink";
const item =
  "flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 leading-5 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-outline-rose";

// Closes the mobile navigation drawer when viewport switches to desktop width
const watchDesktop = (drawer: HTMLDialogElement) => {
  const desktop = window.matchMedia("(min-width: 861px)");
  const close = () => drawer.close();
  desktop.addEventListener("change", close, { once: true });
  return () => desktop.removeEventListener("change", close);
};

// Renders the language selector and mobile navigation drawer controls
export const HeaderActions = () => {
  const { language, setLanguage } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const pathname = usePathname();
  const copy = mergeJournalCopy(language, siteConfig);
  const nav = mergeEditorialPagesCopy(language, siteConfig).nav;
  const [open, setOpen] = useState<"language" | "menu" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (open === "menu" && drawer.current) return watchDesktop(drawer.current);
    if (open !== "language") return;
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
        if (event.key !== "Escape" || open !== "language") return;
        languageButton.current?.focus();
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
          className="flex w-20 cursor-pointer items-center justify-center gap-1 rounded-full border border-border-subtle bg-surface py-[5px] text-xs font-semibold leading-5 text-ink hover:border-outline-rose focus-visible:outline-2 focus-visible:outline-outline-rose"
        >
          <Globe size={15} aria-hidden="true" />
          <span>{language === "en" ? "EN" : "বাংলা"}</span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={open === "language" ? "rotate-180" : ""}
          />
        </button>
        <div
          id={`${id}-language`}
          hidden={open !== "language"}
          className={`${panel} w-36`}
        >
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
        type="button"
        aria-label={copy.navAriaLabel}
        aria-haspopup="dialog"
        aria-expanded={open === "menu"}
        aria-controls={`${id}-navigation`}
        onClick={() => {
          drawer.current?.showModal();
          setOpen("menu");
        }}
        className="grid size-9 cursor-pointer place-items-center rounded-lg bg-primary text-on-primary focus-visible:outline-2 focus-visible:outline-outline-rose min-[861px]:hidden"
      >
        <Menu size={21} aria-hidden="true" />
      </button>

      <dialog
        ref={drawer}
        id={`${id}-navigation`}
        className={styles.drawer}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="min-h-full px-4">
          <div className="flex min-h-[78px] items-center justify-between border-b border-border-subtle px-1">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              {language === "bn" ? "মেনু" : "Menu"}
            </h2>
            <button
              type="button"
              aria-label={copy.closeLabel}
              className="grid size-10 cursor-pointer place-items-center rounded-lg text-error transition-colors hover:bg-error-bg focus-visible:outline-error"
              onClick={() => drawer.current?.close()}
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <ul className="space-y-1 py-4">
            {destinations.map(([key, href, Icon]) => (
              <li key={key}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-raised focus-visible:outline-outline-rose aria-[current=page]:bg-rose-tonal aria-[current=page]:text-outline-text"
                  onClick={() => drawer.current?.close()}
                >
                  <Icon size={18} aria-hidden="true" />
                  {nav[key]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
};
