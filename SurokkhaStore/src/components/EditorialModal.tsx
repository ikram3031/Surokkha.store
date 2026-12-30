"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import {
  SUROKKHA_LOGO_SRC,
  type JournalArticle,
  type JournalCopy,
  type Language,
} from "@/lib/journal";

export type EditorialDialogState =
  | { type: "article"; article: JournalArticle }
  | { type: "privacy" }
  | { type: "contact" }
  | null;

interface EditorialModalProps {
  state: EditorialDialogState;
  language: Language;
  copy: JournalCopy;
  onClose: () => void;
}

export function EditorialModal({
  state,
  language,
  copy,
  onClose,
}: EditorialModalProps) {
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
    state.type === "article" ? state.article.takeaways[language] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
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
        className="max-h-[88vh] w-full max-w-[680px] overflow-y-auto rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[32px] shadow-2xl max-[560px]:p-[22px]"
      >
        <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#3a2a2e] pb-5">
          <div>
            <img
              src={SUROKKHA_LOGO_SRC}
              alt="Surokkha"
              className="mb-4 h-[28px] w-auto opacity-90"
            />
            <div className="text-[12px] font-semibold tracking-[0.12em] text-[#fb5072] uppercase">
              {eyebrow}
            </div>
            <h2
              id="editorial-modal-title"
              className="mt-2 font-display text-[clamp(24px,3.6vw,34px)] leading-[1.15] font-normal text-[#fbf5ec]"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#3a2a2e] bg-[#261b1e] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:text-[#fbf5ec]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-[15px] leading-[1.85] text-[#d9cfd2]">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="m-0">
              {paragraph}
            </p>
          ))}
        </div>

        {takeaways ? (
          <div className="mt-7 rounded-[10px] border border-[#3a2a2e] bg-[#261b1e] p-5">
            <div className="mb-3 text-[12px] font-semibold tracking-[0.14em] text-[#f3d9a4] uppercase">
              {copy.takeawaysHeading}
            </div>
            <ul className="m-0 list-disc space-y-2 pl-5 text-[14px] leading-[1.65] text-[#d9cfd2]">
              {takeaways.map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
