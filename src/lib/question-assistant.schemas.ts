import { z } from "zod";

export const AI_QUESTION_TYPES = ["mcq", "fill_in_the_gap", "image_identification"] as const;
export type AIQuestionType = (typeof AI_QUESTION_TYPES)[number];
export type QuestionDifficulty = "easy" | "medium" | "hard";

const teacherTokenSchema = z.string().min(1).max(8192);

export const questionAssistantRequestSchema = z
  .object({
    token: teacherTokenSchema,
    subject: z.string().trim().min(1).max(120),
    count: z.number().int().min(1).max(30),
    difficulty: z.enum(["easy", "medium", "hard"]),
    types: z
      .array(z.enum(AI_QUESTION_TYPES))
      .min(1)
      .max(AI_QUESTION_TYPES.length)
      .refine((types) => new Set(types).size === types.length),
    prompt: z.string().trim().min(10).max(5000),
  })
  .strict();

export const questionIllustrationRequestSchema = z
  .object({
    token: teacherTokenSchema,
    subject: z.string().trim().min(1).max(120),
    question: z.string().trim().min(1).max(1000),
    imagePrompt: z.string().trim().min(1).max(1200),
  })
  .strict();

export const aiQuestionDraftSchema = z
  .object({
    type: z.enum(AI_QUESTION_TYPES),
    text: z.string().trim().min(1).max(1000),
    marks: z.number().int().min(1).max(100),
    options: z.array(z.string().trim().max(500)).max(6),
    correctIndex: z.number().int(),
    acceptedAnswers: z.array(z.string().trim().max(250)).max(20),
    identificationAnswer: z.string().trim().max(500),
    imagePrompt: z.string().trim().max(1200),
    sectionTitle: z.string().trim().max(120),
  })
  .strict();

export const aiQuestionResponseSchema = z
  .object({ questions: z.array(aiQuestionDraftSchema).min(1).max(30) })
  .strict();

export type QuestionAssistantRequest = z.infer<typeof questionAssistantRequestSchema>;
export type QuestionIllustrationRequest = z.infer<typeof questionIllustrationRequestSchema>;
export type AIQuestionDraft = z.infer<typeof aiQuestionDraftSchema>;

export const AI_QUESTION_OUTPUT_JSON_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: AI_QUESTION_TYPES },
          text: { type: "string" },
          marks: { type: "integer" },
          options: { type: "array", items: { type: "string" } },
          correctIndex: { type: "integer" },
          acceptedAnswers: { type: "array", items: { type: "string" } },
          identificationAnswer: { type: "string" },
          imagePrompt: { type: "string" },
          sectionTitle: { type: "string" },
        },
        required: [
          "type",
          "text",
          "marks",
          "options",
          "correctIndex",
          "acceptedAnswers",
          "identificationAnswer",
          "imagePrompt",
          "sectionTitle",
        ],
        additionalProperties: false,
      },
    },
  },
  required: ["questions"],
  additionalProperties: false,
} as const;

export function parseQuestionAssistantOutput(
  value: unknown,
  request: Pick<QuestionAssistantRequest, "count" | "types">,
): AIQuestionDraft[] {
  const parsed = aiQuestionResponseSchema.safeParse(value);
  if (!parsed.success || parsed.data.questions.length !== request.count) {
    throw new Error("The AI returned an incomplete question set. Nothing was added to the assessment.");
  }

  const selectedTypes = new Set(request.types);
  for (const question of parsed.data.questions) {
    if (!selectedTypes.has(question.type)) {
      throw new Error("The AI returned a question type you did not select. Nothing was added.");
    }
    if (question.type === "mcq") {
      if (
        question.options.length !== 4 ||
        question.options.some((option) => !option.trim()) ||
        question.correctIndex < 0 ||
        question.correctIndex >= question.options.length
      ) {
        throw new Error("The AI returned an incomplete multiple-choice answer. Nothing was added.");
      }
    } else if (question.type === "fill_in_the_gap") {
      if (!question.acceptedAnswers.some((answer) => answer.trim())) {
        throw new Error("The AI returned a fill-in question without an answer. Nothing was added.");
      }
    } else if (!question.identificationAnswer || !question.imagePrompt) {
      throw new Error("The AI returned an image question without its answer or illustration brief.");
    }
  }

  return parsed.data.questions;
}