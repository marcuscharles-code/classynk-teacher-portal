import { createQuestion } from "./question-builder";
import type { Question } from "./types";
import type { AIQuestionDraft } from "./question-assistant.schemas";

export type AIQuestionAcceptMode = "append" | "replace";

export function questionFromAIDraft(draft: AIQuestionDraft, id: string): Question {
  return {
    ...createQuestion(id, draft.type, draft.marks),
    text: draft.text,
    options: [...draft.options],
    correctIndex: draft.correctIndex,
    acceptedAnswers: [...draft.acceptedAnswers],
    identificationAnswer: draft.identificationAnswer,
    imageUrl: "",
    sectionTitle: draft.sectionTitle,
  };
}

export function mergeAIQuestions(
  existing: Question[],
  generated: Question[],
  mode: AIQuestionAcceptMode = "append",
): Question[] {
  return mode === "append" ? [...existing, ...generated] : [...generated];
}