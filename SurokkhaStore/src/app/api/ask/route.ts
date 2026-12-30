import { NextResponse } from "next/server";
import { getGeminiClient } from "@/lib/gemini";
import {
  buildGuidanceSystemInstruction,
  normalizeLanguage,
  parseGuidanceJson,
  validateQuestionInput,
} from "@/lib/qa";

const GUIDANCE_SCHEMA = {
  type: "object",
  properties: {
    answer: {
      type: "string",
      description:
        "Calm, reassuring, evidence-led answer in 1-2 concise paragraphs.",
    },
    practicalSteps: {
      type: "array",
      items: { type: "string" },
      description: "2-3 gentle, practical next steps.",
    },
    whenToSeekCare: {
      type: "string",
      description:
        "One calm sentence on when consulting a qualified healthcare professional is helpful.",
    },
    suggestedGuideSlug: {
      type: "string",
      description:
        "Exact slug of the most relevant Surokkha journal guide, or empty string if none matches.",
    },
  },
  required: ["answer", "practicalSteps", "whenToSeekCare", "suggestedGuideSlug"],
} as const;

export async function POST(request: Request) {
  let body: { question?: unknown; language?: unknown };
  try {
    body = (await request.json()) as { question?: unknown; language?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const language = normalizeLanguage(body.language);
  const rawQuestion = typeof body.question === "string" ? body.question : "";
  const validation = validateQuestionInput(rawQuestion);

  if (!validation.valid) {
    return NextResponse.json(
      {
        error:
          validation.errorKey === "errorTooLong"
            ? "Question must be under 800 characters."
            : "Please enter a question.",
      },
      { status: 400 }
    );
  }

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: validation.trimmed,
      system_instruction: buildGuidanceSystemInstruction(language),
      generation_config: {
        thinking_level: "minimal",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: GUIDANCE_SCHEMA,
      },
      store: false,
    });

    const outputText = interaction.output_text;
    if (!outputText) {
      return NextResponse.json(
        { error: "No response was generated. Please try rephrasing your question." },
        { status: 502 }
      );
    }

    const guidance = parseGuidanceJson(outputText);
    return NextResponse.json(guidance, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to reach the guidance service.";
    const status =
      message.includes("GEMINI_API_KEY") || message.includes("API_KEY_INVALID")
        ? 503
        : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
