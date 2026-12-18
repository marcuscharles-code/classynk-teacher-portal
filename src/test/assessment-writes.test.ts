import { describe, expect, it } from "vitest";
import { canEditAssessment, finalScore, reviewScoreError } from "@/lib/grading";

describe("Teacher assessment write rules", () => {
  it("allows editing and deletion for drafts", () => expect(canEditAssessment("draft")).toBe(true));
  it("allows editing and deletion while pending", () =>
    expect(canEditAssessment("pending")).toBe(true));
  it.each(["approved", "published", "closed"] as const)(
    "does not allow edits or deletion when %s",
    (status) => expect(canEditAssessment(status)).toBe(false),
  );
  it("accepts 33 as the final total, not extra theory marks", () => {
    expect(reviewScoreError(33, 42)).toBe("");
    expect(
      finalScore({
        studentId: "student",
        submittedAt: "",
        answers: {},
        autoScore: 17,
        manualScore: 33,
        finalScore: 33,
        reviewed: true,
      }),
    ).toBe(33);
  });
  it("rejects 50 for a 42-mark paper", () =>
    expect(reviewScoreError(50, 42)).toBe("Enter a score between 0 and 42."));
  it("rejects negative scores", () =>
    expect(reviewScoreError(-1, 42)).toBe("Enter a score between 0 and 42."));
  it.each([0, 42])("accepts the inclusive boundary %s", (score) =>
    expect(reviewScoreError(score, 42)).toBe(""),
  );
  it("rejects non-finite scores", () =>
    expect(reviewScoreError(NaN, 42)).toBe("Enter a score between 0 and 42."));
});
