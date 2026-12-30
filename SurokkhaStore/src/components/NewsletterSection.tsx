"use client";

import { useState, type FormEvent } from "react";
import { subscribeNewsletter } from "@/lib/api";
import {
  mergeJournalCopy,
  validateNewsletterEmail,
  type JournalCopy,
} from "@/lib/journal";
import { useLanguage } from "./LanguageProvider";
import { useSiteConfig } from "./SiteConfigProvider";

interface NewsletterSectionProps {
  copy?: JournalCopy;
}

// Renders the newsletter subscription banner backed by live siteConfig copy
export const NewsletterSection = ({ copy: providedCopy }: NewsletterSectionProps) => {
  const { language } = useLanguage();
  const { siteConfig } = useSiteConfig();
  const copy = providedCopy ?? mergeJournalCopy(language, siteConfig);

  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateNewsletterEmail(email);
    if (!validation.valid) {
      setErrorMessage(
        validation.errorKey === "emailErrorEmpty"
          ? copy.emailErrorEmpty
          : copy.emailErrorInvalid
      );
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    const result = await subscribeNewsletter(validation.normalizedEmail);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.message || copy.emailErrorInvalid);
      return;
    }

    setSubscribedEmail(validation.normalizedEmail);
    setEmail("");
  };

  return (
    <section
      id="newsletter"
      className="mx-auto w-[min(1180px,calc(100%-32px))] py-[96px] max-[560px]:w-[min(100%-24px,1180px)] max-[560px]:py-[68px]"
    >
      <div className="grid grid-cols-[1fr_auto] items-center gap-[30px] rounded-[14px] border border-border-subtle bg-wine px-[46px] py-[42px] max-[820px]:grid-cols-1 max-[560px]:px-[24px] max-[560px]:py-[30px]">
        <div>
          <div className="text-[12px] font-semibold tracking-[0.14em] text-accent uppercase">
            {copy.newsletterEyebrow}
          </div>
          <h2 className="mb-[10px] font-display text-[clamp(30px,4vw,42px)] leading-[1.12] font-normal text-ink">
            {copy.newsletterHeading}
          </h2>
          <p className="max-w-[580px] leading-[1.7] text-ink-secondary">
            {copy.newsletterCopy}
          </p>
        </div>

        {subscribedEmail ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col gap-2 rounded-[14px] border border-border-subtle bg-surface px-[20px] py-[16px]"
          >
            <p className="font-display text-[18px] text-ink">
              {copy.subscribedHeading}
            </p>
            <p className="text-[13px] text-ink-secondary">
              {copy.subscribedCopy}{" "}
              <span className="text-outline-text">{subscribedEmail}</span>
            </p>
            <button
              type="button"
              onClick={() => setSubscribedEmail(null)}
              className="mt-1 w-fit cursor-pointer text-[12px] font-semibold text-gold-text underline-offset-4 hover:underline"
            >
              {copy.subscribeAnother}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex items-center gap-[10px] max-[820px]:flex-col max-[820px]:items-stretch"
            >
              <label className="sr-only" htmlFor="email">
                {copy.emailLabel}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errorMessage) {
                    setErrorMessage(null);
                  }
                }}
                placeholder={copy.emailPlaceholder}
                aria-invalid={errorMessage ? "true" : "false"}
                aria-describedby={errorMessage ? "newsletter-error" : undefined}
                className="min-w-[230px] rounded-full border border-border-subtle bg-surface px-[16px] py-[13px] text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30 max-[820px]:w-full max-[820px]:min-w-0"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-[20px] py-[13px] text-[14px] font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover disabled:opacity-60"
              >
                {copy.subscribeCta}
              </button>
            </form>
            {errorMessage ? (
              <p
                id="newsletter-error"
                role="alert"
                className="pl-3 text-[12px] text-error"
              >
                {errorMessage}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
};
