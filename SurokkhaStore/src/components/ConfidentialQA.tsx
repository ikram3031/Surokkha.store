"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Lock, Send } from "lucide-react";
import type { Language } from "@/lib/journal";
import { getPostBySlug } from "@/lib/posts";
import {
  QA_COPY,
  validateQuestionInput,
  type QAGuidanceResponse,
} from "@/lib/qa";

interface QATurn {
  id: string;
  question: string;
  guidance: QAGuidanceResponse;
}

interface ConfidentialQAProps {
  language: Language;
  compact?: boolean;
  headingAs?: "h1" | "h2";
}

export function ConfidentialQA({
  language,
  compact = false,
  headingAs = "h2",
}: ConfidentialQAProps) {
  const copy = QA_COPY[language];
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<QATurn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitQuestion = async (rawText: string) => {
    const validation = validateQuestionInput(rawText);
    if (!validation.valid) {
      setErrorMessage(
        validation.errorKey === "errorTooLong"
          ? copy.errorTooLong
          : copy.errorEmpty
      );
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: validation.trimmed,
          language,
        }),
      });

      const payload = (await response.json()) as
        | QAGuidanceResponse
        | { error?: string };

      if (!response.ok || !("answer" in payload)) {
        const message =
          "error" in payload && typeof payload.error === "string"
            ? payload.error
            : copy.errorGeneric;
        setErrorMessage(message);
        return;
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${prev.length}`,
          question: validation.trimmed,
          guidance: payload,
        },
      ]);
      setQuestion("");
    } catch {
      setErrorMessage(copy.errorGeneric);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  const HeadingTag = headingAs;

  const innerContent = (
    <div
      className={
        compact
          ? "flex flex-col gap-6"
          : "rounded-[14px] border border-[#3a2a2e] bg-[#1c1416] p-[42px_46px] max-[820px]:p-[30px] max-[560px]:px-[22px] max-[560px]:py-[26px]"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-[12px] font-semibold tracking-[0.14em] text-[#fb5072] uppercase">
            {copy.eyebrow}
          </div>
          <HeadingTag className="mt-1 font-display text-[clamp(28px,3.8vw,40px)] leading-[1.12] font-normal text-[#fbf5ec]">
            {copy.heading}
          </HeadingTag>
          <p className="mt-[10px] max-w-[620px] text-[15px] leading-[1.7] text-[#d9cfd2]">
            {copy.intro}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#3a2a2e] bg-[#261b1e] px-3.5 py-2 text-[12px] text-[#ffb3c1]">
          <Lock className="h-3.5 w-3.5 text-[#fb5072]" aria-hidden="true" />
          <span>{copy.privacyBadge}</span>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {copy.starterPrompts.map((promptText) => (
          <button
            key={promptText}
            type="button"
            disabled={isLoading}
            onClick={() => {
              setQuestion(promptText);
              setErrorMessage(null);
            }}
            className="cursor-pointer rounded-full border border-[#3a2a2e] bg-[#261b1e] px-[14px] py-[8px] text-left text-[12px] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:bg-[#3a1520] hover:text-[#ffb3c1] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {promptText}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3">
        <label className="sr-only" htmlFor={compact ? "qa-input-modal" : "qa-input"}>
          {copy.inputLabel}
        </label>
        <textarea
          id={compact ? "qa-input-modal" : "qa-input"}
          rows={3}
          value={question}
          onChange={(event) => {
            setQuestion(event.target.value);
            if (errorMessage) {
              setErrorMessage(null);
            }
          }}
          placeholder={copy.inputPlaceholder}
          aria-invalid={errorMessage ? "true" : "false"}
          aria-describedby={errorMessage ? "qa-error" : undefined}
          className="w-full resize-none rounded-[12px] border border-[#3a2a2e] bg-[#110d0f] px-[16px] py-[14px] text-[15px] leading-[1.65] text-[#fbf5ec] placeholder:text-[#bdb2b5] focus:border-[#fb7185] focus:outline-2 focus:outline-[rgba(251,113,133,0.3)]"
        />

        {errorMessage ? (
          <p id="qa-error" role="alert" className="m-0 text-[13px] text-[#ffb3c1]">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#e11d48] px-[20px] py-[12px] text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-[#be123c] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{copy.loadingLabel}</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.submitLabel}</span>
                </>
              )}
            </button>

            {turns.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setTurns([]);
                  setErrorMessage(null);
                }}
                className="cursor-pointer rounded-full border border-[#3a2a2e] px-[16px] py-[11px] text-[13px] text-[#d9cfd2] transition-colors hover:border-[#fb7185] hover:text-[#fbf5ec]"
              >
                {copy.clearLabel}
              </button>
            ) : null}
          </div>
        </div>
      </form>

      {turns.length > 0 ? (
        <div
          className="mt-7 space-y-5 border-t border-[#3a2a2e] pt-6"
          aria-live="polite"
          data-testid="qa-thread"
        >
          {turns.map((turn) => {
            const suggestedPost = turn.guidance.suggestedGuideSlug
              ? getPostBySlug(turn.guidance.suggestedGuideSlug)
              : undefined;

            return (
              <div
                key={turn.id}
                className="rounded-[12px] border border-[#3a2a2e] bg-[#261b1e] p-[22px]"
              >
                <div className="mb-3 text-[13px] font-medium text-[#ffb3c1]">
                  “{turn.question}”
                </div>

                <div className="space-y-3 text-[15px] leading-[1.8] text-[#fbf5ec]">
                  {turn.guidance.answer
                    .split(/\n+/)
                    .filter(Boolean)
                    .map((paragraph, idx) => (
                      <p key={idx} className="m-0">
                        {paragraph}
                      </p>
                    ))}
                </div>

                {turn.guidance.practicalSteps.length > 0 ? (
                  <div className="mt-5 rounded-[10px] border border-[#3a2a2e] bg-[#1c1416] p-4">
                    <div className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#f3d9a4] uppercase">
                      {copy.stepsHeading}
                    </div>
                    <ul className="m-0 list-disc space-y-1.5 pl-5 text-[14px] leading-[1.65] text-[#d9cfd2]">
                      {turn.guidance.practicalSteps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {turn.guidance.whenToSeekCare ? (
                  <div className="mt-4 rounded-[10px] border border-[#3a2a2e] bg-[#2a0e16] px-4 py-3 text-[13px] leading-[1.65] text-[#d9cfd2]">
                    <strong className="mb-0.5 block font-semibold text-[#ffb3c1]">
                      {copy.careNoteHeading}
                    </strong>
                    {turn.guidance.whenToSeekCare}
                  </div>
                ) : null}

                {suggestedPost ? (
                  <div className="mt-4">
                    <Link
                      href={`/blog/${suggestedPost.slug}`}
                      className="inline-flex items-center text-[13px] font-semibold text-[#f3d9a4] transition-colors hover:text-[#fbf5ec]"
                    >
                      {copy.relatedGuideCta} {suggestedPost.title[language]}
                    </Link>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );

  if (compact) {
    return innerContent;
  }

  return (
    <section
      id="ask"
      className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[24px] pb-[48px] max-[560px]:w-[min(100%-24px,1180px)]"
    >
      {innerContent}
    </section>
  );
}
