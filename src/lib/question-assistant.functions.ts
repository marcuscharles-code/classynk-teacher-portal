import { createServerFn } from "@tanstack/react-start";
import {
  questionAssistantRequestSchema,
  questionIllustrationRequestSchema,
} from "./question-assistant.schemas";

export const generateQuestionDraft = createServerFn({ method: "POST" })
  .inputValidator((data) => questionAssistantRequestSchema.parse(data))
  .handler(async ({ data }) => {
    const { generateQuestionDraftOnServer } = await import("./question-assistant.server");
    return generateQuestionDraftOnServer(data);
  });

export const generateQuestionIllustration = createServerFn({ method: "POST" })
  .inputValidator((data) => questionIllustrationRequestSchema.parse(data))
  .handler(async ({ data }) => {
    const { generateQuestionIllustrationOnServer } = await import("./question-assistant.server");
    return generateQuestionIllustrationOnServer(data);
  });