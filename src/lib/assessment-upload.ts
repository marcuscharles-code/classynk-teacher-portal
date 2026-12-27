import type { CreateAssessmentPayload } from "../../api/assessments.api";
import type { Question } from "./types";

export const CLOUDINARY_CLOUD = "udxodcvq";
export const CLOUDINARY_PRESET = "classynk-exam";
export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export function validateQuestionImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Choose a JPEG, PNG, WebP or GIF image.";
  if (!file.size || file.size > 10 * 1024 * 1024)
    return "Choose a non-empty image no larger than 10 MB.";
  return null;
}

export function questionImageFileFromBase64(base64: string, questionNumber: number): File {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new File([buffer], `ai-question-${questionNumber}.png`, { type: "image/png" });
}

export async function uploadQuestionImage(file: File): Promise<string> {
  const issue = validateQuestionImage(file);
  if (issue) throw new Error(issue);
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", CLOUDINARY_PRESET);
  const response = await fetch(CLOUDINARY_UPLOAD_URL, {
    method: "POST",
    body,
    credentials: "omit",
    signal: AbortSignal.timeout(60_000),
  });
  const result = (await response.json()) as { secure_url?: unknown };
  if (!response.ok)
    throw new Error(
      "Cloudinary could not upload the image. Check that classynk-exam allows unsigned uploads, then try again.",
    );
  if (typeof result.secure_url !== "string")
    throw new Error("Cloudinary did not return an image URL. Please try again.");
  const url = new URL(result.secure_url);
  if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com")
    throw new Error("Cloudinary returned an invalid image URL.");
  return url.href;
}

/** Cache successful uploads across failed paper saves; never send a File or temporary URL. */
export async function uploadAttachedImages(
  questions: Question[],
  files: Readonly<Record<string, File>>,
  cache: Map<File, string>,
  onProgress: (done: number, total: number) => void,
  upload: (file: File) => Promise<string> = uploadQuestionImage,
): Promise<Question[]> {
  const total = questions.filter((q) => files[q.id]).length;
  let done = 0;
  const next: Question[] = [];
  for (const question of questions) {
    const file = files[question.id];
    if (!file) {
      next.push(question);
      continue;
    }
    onProgress(done, total);
    let url = cache.get(file);
    if (!url) {
      url = await upload(file);
      cache.set(file, url);
    }
    next.push({ ...question, imageUrl: url });
    onProgress(++done, total);
  }
  return next;
}

export function assessmentCreationPayload(
  draft: Omit<CreateAssessmentPayload, "questions"> & { questions: Question[] },
): CreateAssessmentPayload {
  return {
    title: draft.title.trim(),
    type: draft.type,
    classId: draft.classId,
    subject: draft.subject,
    instructions: draft.instructions.trim(),
    durationMinutes: draft.durationMinutes,
    startAt: draft.startAt ? new Date(draft.startAt).toISOString() : "",
    endAt: draft.endAt ? new Date(draft.endAt).toISOString() : "",
    academicYear: draft.academicYear,
    semester: draft.semester,
    maxTabViolations: draft.maxTabViolations,
    resultMode: draft.resultMode,
    shuffleQuestions: draft.shuffleQuestions,
    questions: draft.questions.map((q) => ({
      type: q.type,
      text: q.text,
      marks: q.marks,
      ...(q.sectionTitle ? { sectionTitle: q.sectionTitle } : {}),
      ...(q.imageUrl ? { imageUrl: q.imageUrl } : {}),
      ...(q.type === "mcq" || q.type === "true_false"
        ? { options: q.options, correctIndex: q.correctIndex }
        : {}),
      ...(q.type === "fill_in_the_gap"
        ? { acceptedAnswers: (q.acceptedAnswers ?? []).map((s) => s.trim()).filter(Boolean) }
        : {}),
      ...(q.type === "image_identification"
        ? { identificationAnswer: q.identificationAnswer ?? "" }
        : {}),
      ...(q.type === "short" || q.type === "theory" ? { answerText: q.answerText } : {}),
    })),
  };
}
