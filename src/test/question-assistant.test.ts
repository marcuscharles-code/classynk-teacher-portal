import { describe, expect, it } from "vitest";
import { questionImageFileFromBase64, validateQuestionImage } from "@/lib/assessment-upload";
import { createQuestion } from "@/lib/question-builder";
import {
  parseQuestionAssistantOutput,
  type AIQuestionDraft,
} from "@/lib/question-assistant.schemas";
import { mergeAIQuestions, questionFromAIDraft } from "@/lib/question-assistant.utils";

const mcq: AIQuestionDraft = {
  type: "mcq",
  text: "Which number is even?",
  marks: 2,
  options: ["3", "4", "5", "7"],
  correctIndex: 1,
  acceptedAnswers: [],
  identificationAnswer: "",
  imagePrompt: "",
  sectionTitle: "",
};

describe("AI question drafts", () => {
  it("accepts an exact-count draft using only teacher-selected question types", () => {
    expect(
      parseQuestionAssistantOutput(
        { questions: [mcq] },
        { count: 1, types: ["mcq", "fill_in_the_gap"] },
      ),
    ).toEqual([mcq]);
  });

  it("rejects incomplete counts, unselected types and invalid answer keys", () => {
    expect(() =>
      parseQuestionAssistantOutput({ questions: [mcq] }, { count: 2, types: ["mcq"] }),
    ).toThrow("incomplete question set");
    expect(() =>
      parseQuestionAssistantOutput(
        {
          questions: [
            {
              ...mcq,
              type: "fill_in_the_gap",
              options: [],
              correctIndex: -1,
              acceptedAnswers: [],
            },
          ],
        },
        { count: 1, types: ["mcq"] },
      ),
    ).toThrow("type you did not select");
    expect(() =>
      parseQuestionAssistantOutput(
        { questions: [{ ...mcq, correctIndex: 6 }] },
        { count: 1, types: ["mcq"] },
      ),
    ).toThrow("incomplete multiple-choice answer");
  });

  it("maps AI answer data into the existing question shape", () => {
    expect(questionFromAIDraft(mcq, "ai-1")).toEqual({
      ...createQuestion("ai-1", "mcq", 2),
      text: mcq.text,
      options: mcq.options,
      correctIndex: 1,
      acceptedAnswers: [],
      identificationAnswer: "",
      imageUrl: "",
      sectionTitle: "",
    });
  });

  it("converts an AI illustration into a validated PNG attachment for the existing save flow", () => {
    const file = questionImageFileFromBase64("aGVsbG8=", 3);
    expect(file.name).toBe("ai-question-3.png");
    expect(file.type).toBe("image/png");
    expect(file.size).toBe(5);
    expect(validateQuestionImage(file)).toBeNull();
  });

  it("appends by default, replaces only when selected, and leaves original lists unchanged", () => {
    const existing = [createQuestion("existing")];
    const generated = [questionFromAIDraft(mcq, "generated")];
    expect(mergeAIQuestions(existing, generated).map((question) => question.id)).toEqual([
      "existing",
      "generated",
    ]);
    expect(mergeAIQuestions(existing, generated, "replace")).toEqual(generated);
    expect(existing.map((question) => question.id)).toEqual(["existing"]);
  });
});