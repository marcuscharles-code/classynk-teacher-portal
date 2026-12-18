import type { Assessment, AssessmentSubmission, Question, ScoreRecord } from "./types";
import { questionIssues } from "./question-builder";

export function gradeFor(total: number): { grade: string; remark: string } {
  if (total >= 70) return { grade: "A", remark: "Excellent" };
  if (total >= 60) return { grade: "B", remark: "Very good" };
  if (total >= 50) return { grade: "C", remark: "Credit" };
  if (total >= 45) return { grade: "D", remark: "Pass" };
  if (total >= 40) return { grade: "E", remark: "Fair" };
  return { grade: "F", remark: "Fail" };
}
export function scoreTotal(s: ScoreRecord): number { return s.ca1 + s.ca2 + s.exam; }
export function totalMarks(questions: Question[]): number { return questions.reduce((a, q) => a + q.marks, 0); }
export function isAutoGradable(q: Question): boolean { return q.type !== "theory"; }
export function answerIsCorrect(q: Question, answer: string | number | undefined): boolean {
  if (q.type === "mcq" || q.type === "true_false") return answer === q.correctIndex;
  if (typeof answer !== "string" || !answer.trim()) return false;
  const accepted = q.type === "fill_in_the_gap" ? q.acceptedAnswers ?? [] : [q.type === "image_identification" ? q.identificationAnswer ?? "" : q.answerText];
  return q.type !== "theory" && accepted.some((value) => value.trim().toLowerCase() === answer.trim().toLowerCase());
}
export function autoScore(questions: Question[], answers: Record<string, string | number>): number {
  let s = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (answerIsCorrect(q, a)) s += q.marks;
  }
  return s;
}
export function finalScore(sub: AssessmentSubmission): number { return sub.finalScore ?? sub.manualScore ?? sub.autoScore; }
export function needsManualMarking(a: Assessment): boolean { return a.questions.some((q) => q.type === "theory"); }

export interface AssessmentIssue { field: string; message: string; }
export function validateAssessment(a: Pick<Assessment, "title" | "classId" | "subject" | "durationMinutes" | "startAt" | "endAt" | "questions"> & Partial<Pick<Assessment, "academicYear" | "semester" | "maxTabViolations">>, mode: "draft" | "submit" = "submit", attachedImageIds: ReadonlySet<string> = new Set()): AssessmentIssue[] {
  const issues: AssessmentIssue[] = [];
  if (a.title.trim().length < 3) issues.push({ field: "title", message: "Title must be at least 3 characters." });
  if (!a.classId) issues.push({ field: "classId", message: "Choose a class." });
  if (!a.subject) issues.push({ field: "subject", message: "Choose a subject." });
  if (mode === "draft") return issues;
  if (a.academicYear !== undefined && !/^\d{4}\/\d{4}$/.test(a.academicYear)) issues.push({ field: "academicYear", message: "Academic year must use YYYY/YYYY." });
  if (a.maxTabViolations !== undefined && (!Number.isInteger(a.maxTabViolations) || a.maxTabViolations < 1)) issues.push({ field: "integrity", message: "Tab violation limit must be a positive whole number." });
  if (!(a.durationMinutes >= 5 && a.durationMinutes <= 240)) issues.push({ field: "duration", message: "Duration must be between 5 and 240 minutes." });
  if (!a.startAt || !a.endAt) issues.push({ field: "schedule", message: "Set a start and end time." });
  else if (!Number.isFinite(Date.parse(a.startAt)) || !Number.isFinite(Date.parse(a.endAt))) issues.push({ field: "schedule", message: "Set valid start and end times." });
  else if (new Date(a.endAt) <= new Date(a.startAt)) issues.push({ field: "schedule", message: "End time must be after start time." });
  else if ((Date.parse(a.endAt) - Date.parse(a.startAt)) / 60000 < a.durationMinutes) issues.push({ field: "schedule", message: "The assessment window must allow the full duration." });
  if (a.questions.length === 0) issues.push({ field: "questions", message: "Add at least one question." });
  a.questions.forEach((q, i) => {
    questionIssues(q, attachedImageIds.has(q.id)).forEach((message) => issues.push({ field: `q-${q.id}`, message: `Question ${i + 1} ${message}.` }));
  });
  return issues;
}

/** Students may see their score only when results are automatic, or after the teacher releases them. */
export function studentCanSeeScore(a: Pick<Assessment, "resultMode" | "resultsReleased">): boolean {
  return a.resultMode === "auto" || a.resultsReleased;
}

export function canEditAssessment(status: Assessment["status"]): boolean {
  return status === "draft" || status === "pending";
}
export function reviewScoreError(score: number, marks: number): string {
  return !Number.isFinite(score) || score < 0 || score > marks
    ? `Enter a score between 0 and ${marks}.` : "";
}
