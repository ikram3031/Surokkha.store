"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { submitContactMessage } from "@/lib/api";
import { validateNewsletterEmail } from "@/lib/journal";
import { mergeEditorialPagesCopy } from "@/lib/pages";
import { HeaderActions } from "@/components/HeaderActions";
import { useLanguage } from "@/components/LanguageProvider";
import { useSiteConfig } from "@/components/SiteConfigProvider";

// Normalizes a WhatsApp number into a wa.me link
const buildWhatsappHref = (number: string, message?: string): string => {
  const digits = number.replace(/[^\d]/g, "");
  if (!digits) return "";
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
};

// Renders the Contact page with live siteConfig channels and a backend contact form
const ContactPage = () => {
  const { language } = useLanguage();
  const { siteConfig, brandName, darkLogoUrl } = useSiteConfig();
  const copy = mergeEditorialPagesCopy(language, siteConfig).contact;
  const contact = siteConfig?.contact;

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const whatsappHref = contact?.whatsappNumber
    ? buildWhatsappHref(contact.whatsappNumber, contact.whatsappDefaultMessage)
    : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    const cleanMessage = message.trim();
    const emailCheck = validateNewsletterEmail(email);

    if (!cleanName || !emailCheck.valid || !cleanMessage) {
      setFeedback({ type: "error", message: copy.errorRequired });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: null, message: "" });
    const result = await submitContactMessage({
      fullName: cleanName,
      email: emailCheck.normalizedEmail,
      phone: phone.trim() || undefined,
      message: cleanMessage,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFeedback({
        type: "error",
        message: result.message || copy.errorRequired,
      });
      return;
    }

    setFullName("");
    setEmail("");
    setPhone("");
    setMessage("");
    setFeedback({
      type: "success",
      message: result.message || copy.successMessage,
    });
  };

  return (
    <main className="mx-auto max-w-[760px] px-[20px] py-[70px] text-[16px] leading-[1.8] text-ink">
      <div className="mb-[28px] flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-error transition-opacity hover:opacity-80"
        >
          {copy.backLink}
        </Link>

        <HeaderActions />
      </div>

      <p className="mb-[22px]">
        <img
          src={darkLogoUrl}
          alt={brandName}
          className="logo-surface block h-[42px] w-auto"
        />
      </p>

      <div className="text-[12px] tracking-[0.14em] text-accent uppercase">
        {copy.eyebrow}
      </div>

      <h1 className="my-[16px] font-display text-[clamp(40px,6vw,56px)] leading-[1.1] font-normal text-ink">
        {copy.heading}
      </h1>

      <p className="text-ink-secondary">{copy.intro}</p>

      <div className="my-[30px] rounded-[14px] border border-border-subtle bg-surface p-[22px]">
        <strong className="block font-semibold text-ink">
          {copy.boxHeading}
        </strong>
        <p className="my-[8px] text-ink-secondary">
          <a
            href={`mailto:${copy.email}`}
            className="text-gold-text transition-colors hover:text-ink"
          >
            {copy.email}
          </a>
        </p>

        {contact?.phone ? (
          <p className="my-[6px] text-[14px] text-ink-secondary">
            <span className="text-ink-muted">{copy.phoneLabel}: </span>
            <a
              href={`tel:${contact.phone}`}
              className="transition-colors hover:text-ink"
            >
              {contact.phone}
            </a>
          </p>
        ) : null}

        {whatsappHref ? (
          <p className="my-[6px] text-[14px] text-ink-secondary">
            <span className="text-ink-muted">{copy.whatsappLabel}: </span>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold-text transition-colors hover:text-ink"
            >
              {contact?.whatsappNumber}
            </a>
          </p>
        ) : null}

        {contact?.address ? (
          <p className="my-[6px] text-[14px] text-ink-secondary">
            <span className="text-ink-muted">{copy.addressLabel}: </span>
            {contact.address}
          </p>
        ) : null}

        {contact?.facebookUrl || contact?.instagramUrl ? (
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-3 text-[13px]">
            <span className="text-ink-muted">{copy.socialHeading}:</span>
            {contact.facebookUrl ? (
              <a
                href={contact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-text transition-colors hover:text-ink"
              >
                Facebook
              </a>
            ) : null}
            {contact.instagramUrl ? (
              <a
                href={contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-text transition-colors hover:text-ink"
              >
                Instagram
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="my-[32px] rounded-[14px] border border-border-subtle bg-surface p-[26px]"
      >
        <h2 className="mt-0 mb-5 font-display text-[26px] font-normal text-ink">
          {copy.formHeading}
        </h2>

        <div className="grid grid-cols-2 gap-4 max-[560px]:grid-cols-1">
          <label className="block text-[13px] text-ink-secondary">
            <span className="mb-1.5 block">{copy.nameLabel}</span>
            <input
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder={copy.namePlaceholder}
              required
              className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
            />
          </label>

          <label className="block text-[13px] text-ink-secondary">
            <span className="mb-1.5 block">{copy.emailLabel}</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={copy.emailPlaceholder}
              required
              className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
            />
          </label>
        </div>

        <label className="mt-4 block text-[13px] text-ink-secondary">
          <span className="mb-1.5 block">{copy.phoneInputLabel}</span>
          <input
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder={copy.phoneInputPlaceholder}
            className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
          />
        </label>

        <label className="mt-4 block text-[13px] text-ink-secondary">
          <span className="mb-1.5 block">{copy.messageLabel}</span>
          <textarea
            rows={5}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={copy.messagePlaceholder}
            required
            className="w-full rounded-[8px] border border-border-subtle bg-page px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-muted focus:border-outline-rose focus:outline-2 focus:outline-outline-rose/30"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-6 py-3 text-[14px] font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-60"
        >
          {submitting ? copy.submittingCta : copy.submitCta}
        </button>

        {feedback.message ? (
          <p
            role="status"
            className={`mt-4 mb-0 rounded-[8px] px-4 py-3 text-[13px] ${
              feedback.type === "success"
                ? "bg-success-bg text-success"
                : "bg-error-bg text-error"
            }`}
          >
            {feedback.message}
          </p>
        ) : null}
      </form>

      <p className="text-[14px] text-ink-muted">{copy.storeNote}</p>
    </main>
  );
};

export default ContactPage;
