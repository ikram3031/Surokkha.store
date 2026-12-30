import { BLOG_POSTS } from "./posts";
import type { Language } from "./journal";

export interface QAGuidanceResponse {
  answer: string;
  practicalSteps: string[];
  whenToSeekCare: string;
  suggestedGuideSlug: string | null;
}

export interface QACopy {
  eyebrow: string;
  heading: string;
  intro: string;
  privacyBadge: string;
  inputLabel: string;
  inputPlaceholder: string;
  submitLabel: string;
  loadingLabel: string;
  clearLabel: string;
  stepsHeading: string;
  careNoteHeading: string;
  relatedGuideCta: string;
  errorEmpty: string;
  errorTooLong: string;
  errorGeneric: string;
  openDrawerCta: string;
  starterPrompts: string[];
}

export const QA_COPY: Record<Language, QACopy> = {
  en: {
    eyebrow: "Private guidance",
    heading: "Ask a quiet question.",
    intro:
      "Confidential, calm, evidence-led guidance for everyday wellbeing and intimate care. Questions are never stored.",
    privacyBadge: "Private session · Not saved",
    inputLabel: "Your confidential question",
    inputPlaceholder:
      "Ask anything about wellbeing, intimate care, or starting a difficult conversation…",
    submitLabel: "Ask privately",
    loadingLabel: "Preparing calm guidance…",
    clearLabel: "Clear session",
    stepsHeading: "Gentle next steps",
    careNoteHeading: "When to speak with a professional",
    relatedGuideCta: "Read related guide →",
    errorEmpty: "Please write a question before sending.",
    errorTooLong: "Please keep your question under 800 characters.",
    errorGeneric:
      "We could not prepare a response right now. Please try again in a moment.",
    openDrawerCta: "Ask privately",
    starterPrompts: [
      "How do I start a calm wellbeing conversation with my partner?",
      "What ingredients should I check for sensitive intimate care?",
      "How can I ask a doctor a personal question without feeling awkward?",
    ],
  },
  bn: {
    eyebrow: "ব্যক্তিগত নির্দেশনা",
    heading: "নিঃসংকোচে একটি প্রশ্ন করুন।",
    intro:
      "দৈনন্দিন সুস্থতা ও একান্ত যত্ন বিষয়ে শান্ত, গোপনীয় এবং তথ্যনির্ভর নির্দেশনা। আপনার কোনো প্রশ্ন সংরক্ষণ করা হয় না।",
    privacyBadge: "গোপনীয় সেশন · সংরক্ষিত নয়",
    inputLabel: "আপনার গোপনীয় প্রশ্ন",
    inputPlaceholder:
      "সুস্থতা, ব্যক্তিগত যত্ন বা সংবেদনশীল কথোপকথন সম্পর্কে যেকোনো প্রশ্ন লিখুন…",
    submitLabel: "গোপনে জিজ্ঞাসা করুন",
    loadingLabel: "শান্ত ও যত্নশীল উত্তর তৈরি হচ্ছে…",
    clearLabel: "সেশন মুছুন",
    stepsHeading: "সহজ পরবর্তী পদক্ষেপ",
    careNoteHeading: "কখন বিশেষজ্ঞের পরামর্শ নেবেন",
    relatedGuideCta: "সংশ্লিষ্ট গাইড পড়ুন →",
    errorEmpty: "পাঠানোর আগে অনুগ্রহ করে আপনার প্রশ্নটি লিখুন।",
    errorTooLong: "অনুগ্রহ করে প্রশ্নটি ৮০০ অক্ষরের মধ্যে রাখুন।",
    errorGeneric:
      "এই মুহূর্তে উত্তর তৈরি করা সম্ভব হয়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
    openDrawerCta: "গোপনে জিজ্ঞাসা করুন",
    starterPrompts: [
      "সঙ্গীর সাথে সুস্থতা নিয়ে শান্তভাবে কথা শুরু করব কীভাবে?",
      "সংবেদনশীল ব্যক্তিগত যত্নের পণ্যে কোন উপাদানগুলো দেখা জরুরি?",
      "কোনো সংকোচ ছাড়া চিকিৎসককে ব্যক্তিগত প্রশ্ন করব কীভাবে?",
    ],
  },
};

export interface QuestionValidationResult {
  valid: boolean;
  trimmed: string;
  errorKey: "errorEmpty" | "errorTooLong" | null;
}

export function validateQuestionInput(
  rawQuestion: string
): QuestionValidationResult {
  const trimmed = rawQuestion.trim();
  if (!trimmed) {
    return { valid: false, trimmed: "", errorKey: "errorEmpty" };
  }
  if (trimmed.length > 800) {
    return { valid: false, trimmed, errorKey: "errorTooLong" };
  }
  return { valid: true, trimmed, errorKey: null };
}

export function normalizeLanguage(value: unknown): Language {
  return value === "bn" ? "bn" : "en";
}

const VALID_GUIDE_SLUGS = new Set(BLOG_POSTS.map((post) => post.slug));

export function parseGuidanceJson(rawText: string): QAGuidanceResponse {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  const parsed = JSON.parse(cleaned) as Partial<QAGuidanceResponse>;

  const answer =
    typeof parsed.answer === "string" && parsed.answer.trim().length > 0
      ? parsed.answer.trim()
      : "";

  if (!answer) {
    throw new Error("Guidance response was missing an answer.");
  }

  const practicalSteps = Array.isArray(parsed.practicalSteps)
    ? parsed.practicalSteps
        .filter((step): step is string => typeof step === "string")
        .map((step) => step.trim())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const whenToSeekCare =
    typeof parsed.whenToSeekCare === "string"
      ? parsed.whenToSeekCare.trim()
      : "";

  const suggestedGuideSlug =
    typeof parsed.suggestedGuideSlug === "string" &&
    VALID_GUIDE_SLUGS.has(parsed.suggestedGuideSlug)
      ? parsed.suggestedGuideSlug
      : null;

  return {
    answer,
    practicalSteps,
    whenToSeekCare,
    suggestedGuideSlug,
  };
}

export function buildGuidanceSystemInstruction(language: Language): string {
  const languageDirective =
    language === "bn"
      ? "Respond completely in warm, natural, respectful Bangla (বাংলা). Do not mix unnecessary English sentences."
      : "Respond in warm, calm, clear English.";

  const availableSlugs = BLOG_POSTS.map(
    (post) => `"${post.slug}" (${post.title.en})`
  ).join(", ");

  return [
    "You are the Surokkha Journal private wellbeing guide.",
    "Your tone is calm, private, reassuring, respectful, practical, and non-judgmental—never clinical, alarmist, preachy, or verbose.",
    languageDirective,
    "Provide general evidence-led educational guidance for everyday wellbeing, relationships, and intimate care. Never diagnose medical conditions or prescribe medications; gently encourage speaking with a qualified doctor or healthcare professional when symptoms are persistent, severe, or uncertain.",
    `If one of these Surokkha guides is closely relevant, set suggestedGuideSlug to its exact slug, otherwise empty string: ${availableSlugs}.`,
    "Keep answer concise (2 short calm paragraphs, ~80-140 words), practicalSteps to 2-3 clear actionable points, and whenToSeekCare to 1 concise sentence.",
  ].join(" ");
}
