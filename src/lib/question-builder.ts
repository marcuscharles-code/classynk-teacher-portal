import type { Question, QuestionType } from "./types";

export function createQuestion(id: string, type: QuestionType = "mcq", marks = 2): Question {
  return { id, type, text: "", options: type === "mcq" ? ["", "", "", ""] : type === "true_false" ? ["True", "False"] : [], correctIndex: type === "mcq" || type === "true_false" ? 0 : -1, answerText: "", marks, acceptedAnswers: [], imageUrl: "", identificationAnswer: "", sectionTitle: "" };
}

export function moveQuestion(questions: Question[], index: number, direction: -1 | 1): Question[] {
  const target = index + direction;
  if (target < 0 || target >= questions.length) return questions;
  const next = [...questions];
  const question = next[index];
  const other = next[target];
  if (!question || !other) return questions;
  next[index] = other;
  next[target] = question;
  return next;
}

export function questionIssues(q: Question, hasAttachedImage = false): string[] {
  const issues: string[] = [];
  if (!q.text.trim()) issues.push("has no text");
  if (!Number.isFinite(q.marks) || q.marks <= 0) issues.push("needs marks greater than 0");
  if (q.type === "mcq") {
    if (q.options.length < 2) issues.push("needs at least 2 options");
    if (q.options.some((o) => !o.trim())) issues.push("has an empty option");
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.options.length) issues.push("needs a correct answer");
  }
  if (q.type === "true_false" && q.correctIndex !== 0 && q.correctIndex !== 1) issues.push("needs a correct answer");
  if (q.type === "fill_in_the_gap" && !q.acceptedAnswers?.some((answer) => answer.trim())) issues.push("needs at least one accepted answer");
  if (q.type === "short" && !q.answerText.trim()) issues.push("needs a correct answer");
  if (q.type === "image_identification") {
    if (!hasAttachedImage && !q.imageUrl?.trim()) issues.push("needs an image URL");
    if (!q.identificationAnswer?.trim()) issues.push("needs an identification answer");
  }
  if (!hasAttachedImage && q.imageUrl && !/^https:\/\/[^\s]+$/i.test(q.imageUrl)) issues.push("needs a valid HTTPS image URL");
  return issues;
}