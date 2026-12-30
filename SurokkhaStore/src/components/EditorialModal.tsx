"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { JournalCopy, Language } from "@/lib/journal";
import { useSiteConfig } from "./SiteConfigProvider";

export interface ModalArticlePreview {
  title: Record<Language, string>;
  meta: Record<Language, string>;
  body: Record<Language, string[]>;
  takeaways?: Record<Language, string[]>;
}

export type EditorialDialogState =
  | { type: "article"; article: ModalArticlePreview }
  | { type: "privacy" }
  | { type: "contact" }
  | null;

interface EditorialModalProps {
  state: EditorialDialogState;
  language: Language;
  copy: JournalCopy;
  onClose: () => void;
}

// Renders an accessible modal dialog for article previews, privacy, or contact notes
export const EditorialModal = ({
  state,
  language,
  copy,
  onClose,
}: EditorialModalProps) => {
  const { brandName, darkLogoUrl } = useSiteConfig();

  useEffect(() => {
    if (!state) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [state, onClose]);

  if (!state) {
    return null;
  }

  const title =
    state.type === "article"
      ? state.article.title[language]
      : state.type === "privacy"
        ? copy.privacyTitle
        : copy.contactTitle;

  const eyebrow =
    state.type === "article"
      ? state.article.meta[language]
      : copy.heroEyebrow;

  const paragraphs =
    state.type === "article"
      ? state.article.body[language]
      : state.type === "privacy"
        ? copy.privacyBody
        : copy.contactBody;

  const takeaways =
    state.type === "article" && state.article.takeaways
      ? state.article.takeaways[language]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--page)_78%,transparent)] p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editorial-modal-title"
        className="max-h-[88vh] w-full max-w-[680px] overflow-y-auto rounded-[14px] border border-border-subtle bg-surface p-[32px] shadow-2xl max-[560px]:p-[22px]"
      >
        <div className="mb-6 flex items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <img
              src={darkLogoUrl}
              alt={brandName}
              className="mb-4 h-[28px] w-auto opacity-90"
            />
            <div className="text-[12px] font-semibold tracking-[0.12em] text-accent uppercase">
              {eyebrow}
            </div>
            <h2
              id="editorial-modal-title"
              className="mt-2 font-display text-[clamp(24px,3.6vw,34px)] leading-[1.15] font-normal text-ink"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-error/50 bg-error-bg text-error transition-colors hover:border-error"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-[15px] leading-[1.85] text-ink-secondary">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="m-0">
              {paragraph}
            </p>
          ))}
        </div>

        {takeaways && takeaways.length > 0 ? (
          <div className="mt-7 rounded-[10px] border border-border-subtle bg-surface-raised p-5">
            <div className="mb-3 text-[12px] font-semibold tracking-[0.14em] text-gold-text uppercase">
              {copy.takeawaysHeading}
            </div>
            <ul className="m-0 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-ink-secondary">
              {takeaways.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
};
