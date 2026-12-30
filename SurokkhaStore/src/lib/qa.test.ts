import test from "node:test";
import assert from "node:assert/strict";
import {
  QA_COPY,
  buildGuidanceSystemInstruction,
  normalizeLanguage,
  parseGuidanceJson,
  validateQuestionInput,
} from "./qa";

test("validateQuestionInput rejects empty and overly long inputs", () => {
  const empty = validateQuestionInput("   \n ");
  assert.equal(empty.valid, false);
  assert.equal(empty.errorKey, "errorEmpty");

  const tooLong = validateQuestionInput("a".repeat(801));
  assert.equal(tooLong.valid, false);
  assert.equal(tooLong.errorKey, "errorTooLong");

  const valid = validateQuestionInput("  How do I read care labels? ");
  assert.equal(valid.valid, true);
  assert.equal(valid.trimmed, "How do I read care labels?");
  assert.equal(valid.errorKey, null);
});

test("normalizeLanguage defaults safely to en and recognizes bn", () => {
  assert.equal(normalizeLanguage("bn"), "bn");
  assert.equal(normalizeLanguage("en"), "en");
  assert.equal(normalizeLanguage("fr"), "en");
  assert.equal(normalizeLanguage(null), "en");
});

test("parseGuidanceJson parses valid structured JSON and validates guide slugs", () => {
  const validJson = JSON.stringify({
    answer: "Start when both people feel unhurried.",
    practicalSteps: ["Choose a quiet evening", "Ask one simple question"],
    whenToSeekCare: "Speak with a clinician if discomfort persists.",
    suggestedGuideSlug: "better-wellbeing-conversations",
  });

  const parsed = parseGuidanceJson(validJson);
  assert.equal(parsed.answer, "Start when both people feel unhurried.");
  assert.equal(parsed.practicalSteps.length, 2);
  assert.equal(parsed.suggestedGuideSlug, "better-wellbeing-conversations");

  const unknownSlugJson = JSON.stringify({
    answer: "Calm guidance here.",
    practicalSteps: ["Step one"],
    whenToSeekCare: "Consult a professional when unsure.",
    suggestedGuideSlug: "made-up-slug",
  });
  const parsedUnknown = parseGuidanceJson(unknownSlugJson);
  assert.equal(parsedUnknown.suggestedGuideSlug, null);
});

test("parseGuidanceJson strips markdown fences and rejects empty answers", () => {
  const fenced =
    '```json\n{"answer":"Helpful note.","practicalSteps":[],"whenToSeekCare":""}\n```';
  const parsed = parseGuidanceJson(fenced);
  assert.equal(parsed.answer, "Helpful note.");

  assert.throws(() => parseGuidanceJson('{"answer":"   "}'));
});

test("system instruction and starter prompts support both English and Bangla", () => {
  assert.ok(buildGuidanceSystemInstruction("bn").includes("Bangla"));
  assert.ok(buildGuidanceSystemInstruction("en").includes("English"));
  assert.equal(QA_COPY.en.starterPrompts.length, 3);
  assert.equal(QA_COPY.bn.starterPrompts.length, 3);
});
