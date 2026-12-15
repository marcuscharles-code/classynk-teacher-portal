import { describe, expect, it } from "vitest";
import { createQuestion, moveQuestion, questionIssues } from "@/lib/question-builder";
import { answerIsCorrect, autoScore, totalMarks, validateAssessment } from "@/lib/grading";

const completeQuestion = (id: string) => ({ ...createQuestion(id), text: "What is 2 + 2?", options: ["3", "4", "5", "6"], correctIndex: 1 });
const paper = () => ({ title: "Mathematics test", classId: "jss2a", subject: "Mathematics", durationMinutes: 30, startAt: "2026-12-16T09:00:00Z", endAt: "2026-12-16T10:00:00Z", questions: [completeQuestion("q1")], academicYear: "2026/2027", semester: 1 as const, maxTabViolations: 3 });

describe("Question setting", () => {
  it("accepts 30 questions and totals their marks", () => {
    const questions = Array.from({ length: 30 }, (_, i) => completeQuestion(`q${i}`));
    expect(validateAssessment({ ...paper(), questions })).toEqual([]);
    expect(totalMarks(questions)).toBe(60);
  });
  it("moves a question without losing its content or section", () => {
    const questions = [{ ...completeQuestion("a"), sectionTitle: "Section A" }, completeQuestion("b")];
    const moved = moveQuestion(questions, 0, 1);
    expect(moved.map((q) => q.id)).toEqual(["b", "a"]);
    expect(moved[1]).toEqual(questions[0]);
    expect(questions[0]?.id).toBe("a");
    expect(moveQuestion(questions, 0, -1)).toEqual(questions);
  });
  it("allows unfinished questions and schedule in a named draft, not a submission", () => {
    const draft = { ...paper(), startAt: "", endAt: "", questions: [createQuestion("q1")] };
    expect(validateAssessment(draft, "draft")).toEqual([]);
    expect(validateAssessment(draft).some((issue) => issue.field === "schedule")).toBe(true);
    expect(validateAssessment(draft).some((issue) => issue.field === "q-q1")).toBe(true);
    expect(validateAssessment({ ...draft, title: "" }, "draft").length).toBeGreaterThan(0);
  });
  it("rejects invalid MCQ options, answer index and marks", () => {
    const issues = questionIssues({ ...completeQuestion("q"), options: [""], correctIndex: 4, marks: NaN });
    expect(issues).toContain("needs at least 2 options");
    expect(issues).toContain("has an empty option");
    expect(issues).toContain("needs a correct answer");
    expect(issues).toContain("needs marks greater than 0");
  });
  it("requires accepted answers and matches every variation case-insensitively", () => {
    const q = { ...createQuestion("gap", "fill_in_the_gap"), text: "A synonym for large is ___.", acceptedAnswers: ["big", "huge"] };
    expect(questionIssues(q)).toEqual([]);
    expect(answerIsCorrect(q, " HUGE ")).toBe(true);
    expect(autoScore([q], { gap: "Big" })).toBe(2);
    expect(autoScore([q], { gap: "small" })).toBe(0);
    expect(questionIssues({ ...q, acceptedAnswers: [""] })).toContain("needs at least one accepted answer");
  });
  it("requires a valid image URL and identification answer", () => {
    const q = { ...createQuestion("image", "image_identification"), text: "Identify the shape", imageUrl: "https://example.com/shape.png", identificationAnswer: "Triangle" };
    expect(questionIssues(q)).toEqual([]);
    expect(autoScore([q], { image: " triangle " })).toBe(2);
    expect(questionIssues({ ...q, imageUrl: "javascript:alert(1)", identificationAnswer: "" })).toContain("needs a valid HTTPS image URL");
    expect(questionIssues({ ...q, imageUrl: "" })).toContain("needs an image URL");
  });
  it("rejects invalid schedule and a window shorter than the duration", () => {
    expect(validateAssessment({ ...paper(), startAt: "invalid" }).some((i) => i.field === "schedule")).toBe(true);
    expect(validateAssessment({ ...paper(), endAt: "2026-12-16T09:10:00Z" }).some((i) => i.field === "schedule")).toBe(true);
  });
  it("requires valid academic year and positive integer integrity threshold", () => {
    const issues = validateAssessment({ ...paper(), academicYear: "2026", maxTabViolations: 1.5 });
    expect(issues.some((i) => i.field === "academicYear")).toBe(true);
    expect(issues.some((i) => i.field === "integrity")).toBe(true);
  });
});