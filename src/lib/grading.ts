import type { Assessment, AssessmentSubmission, Question, ScoreRecord } from "./types";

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
export function isAutoGradable(q: Question): boolean { return q.type === "mcq" || q.type === "true_false"; }
export function autoScore(questions: Question[], answers: Record<string, string | number>): number {
  let s = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (isAutoGradable(q) && a === q.correctIndex) s += q.marks;
    if (q.type === "short" && typeof a === "string" && q.answerText.trim() && a.trim().toLowerCase() === q.answerText.trim().toLowerCase()) s += q.marks;
  }
  return s;
}
export function finalScore(sub: AssessmentSubmission): number { return sub.manualScore ?? sub.autoScore; }
export function needsManualMarking(a: Assessment): boolean { return a.questions.some((q) => q.type === "theory"); }

export interface AssessmentIssue { field: string; message: string; }
export function validateAssessment(a: Pick<Assessment, "title" | "classId" | "subject" | "durationMinutes" | "startAt" | "endAt" | "questions">): AssessmentIssue[] {
  const issues: AssessmentIssue[] = [];
  if (a.title.trim().length < 3) issues.push({ field: "title", message: "Title must be at least 3 characters." });
  if (!a.classId) issues.push({ field: "classId", message: "Choose a class." });
  if (!a.subject) issues.push({ field: "subject", message: "Choose a subject." });
  if (!(a.durationMinutes >= 5 && a.durationMinutes <= 240)) issues.push({ field: "duration", message: "Duration must be between 5 and 240 minutes." });
  if (!a.startAt || !a.endAt) issues.push({ field: "schedule", message: "Set a start and end time." });
  else if (new Date(a.endAt) <= new Date(a.startAt)) issues.push({ field: "schedule", message: "End time must be after start time." });
  if (a.questions.length === 0) issues.push({ field: "questions", message: "Add at least one question." });
  a.questions.forEach((q, i) => {
    const n = i + 1;
    if (!q.text.trim()) issues.push({ field: `q-${q.id}`, message: `Question ${n} has no text.` });
    if (!(q.marks > 0)) issues.push({ field: `q-${q.id}`, message: `Question ${n} needs marks greater than 0.` });
    if (q.type === "mcq") {
      if (q.options.length < 2) issues.push({ field: `q-${q.id}`, message: `Question ${n} needs at least 2 options.` });
      if (q.options.some((o) => !o.trim())) issues.push({ field: `q-${q.id}`, message: `Question ${n} has an empty option.` });
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) issues.push({ field: `q-${q.id}`, message: `Question ${n} needs a correct answer.` });
    }
    if (q.type === "true_false" && q.correctIndex !== 0 && q.correctIndex !== 1) issues.push({ field: `q-${q.id}`, message: `Question ${n} needs a correct answer.` });
  });
  return issues;
}

/** Students may see their score only when results are automatic, or after the teacher releases them. */
export function studentCanSeeScore(a: Pick<Assessment, "resultMode" | "resultsReleased">): boolean {
  return a.resultMode === "auto" || a.resultsReleased;
}
