import { afterEach, describe, expect, it, vi } from "vitest";
import { assessmentCreationPayload, CLOUDINARY_PRESET, CLOUDINARY_UPLOAD_URL, uploadAttachedImages, uploadQuestionImage, validateQuestionImage } from "@/lib/assessment-upload";
import { createQuestion, questionIssues } from "@/lib/question-builder";
import { validateAssessment } from "@/lib/grading";

const url = "https://res.cloudinary.com/udxodcvq/image/upload/triangle.png";
const file = () => new File(["image"], "triangle.png", { type: "image/png" });
afterEach(() => vi.unstubAllGlobals());

describe("Question image uploads", () => {
  it("uploads to the requested cloud with the unsigned preset and no app credentials", async () => {
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ secure_url: url }) });
    vi.stubGlobal("fetch", request);
    const image = file();
    expect(await uploadQuestionImage(image)).toBe(url);
    expect(request).toHaveBeenCalledExactlyOnceWith(CLOUDINARY_UPLOAD_URL, expect.objectContaining({ method: "POST", credentials: "omit" }));
    const options = request.mock.calls[0]?.[1] as RequestInit;
    const body = options.body as FormData;
    expect([...body.keys()]).toEqual(["file", "upload_preset"]);
    expect(body.get("upload_preset")).toBe(CLOUDINARY_PRESET);
    expect((body.get("file") as File).name).toBe("triangle.png");
    expect(options.headers).toBeUndefined();
  });
  it("propagates upload failure without returning a temporary URL", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    await expect(uploadQuestionImage(file())).rejects.toThrow("Cloudinary could not upload");
  });
  it.each(["http://res.cloudinary.com/image.png", "https://another-host.example/image.png"])("rejects an unsafe returned URL %s", async (secure_url) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ secure_url }) }));
    await expect(uploadQuestionImage(file())).rejects.toThrow("invalid image URL");
  });
  it("rejects non-image, empty and oversized attachments", () => {
    expect(validateQuestionImage(new File(["text"], "paper.txt", { type: "text/plain" }))).not.toBeNull();
    expect(validateQuestionImage(new File([], "empty.png", { type: "image/png" }))).not.toBeNull();
    expect(validateQuestionImage(new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.png", { type: "image/png" }))).not.toBeNull();
    expect(validateQuestionImage(file())).toBeNull();
  });
  it("reuses completed uploads after a later image fails, preserving question order", async () => {
    const first = file(); const second = file();
    const questions = [createQuestion("one"), createQuestion("two")];
    const files = { one: first, two: second };
    const cache = new Map<File, string>();
    const upload = vi.fn().mockResolvedValueOnce(url).mockRejectedValueOnce(new Error("failed"));
    await expect(uploadAttachedImages(questions, files, cache, vi.fn(), upload)).rejects.toThrow("failed");
    upload.mockResolvedValueOnce(`${url}?second`);
    const progress = vi.fn();
    const saved = await uploadAttachedImages(questions, files, cache, progress, upload);
    expect(upload).toHaveBeenCalledTimes(3);
    expect(saved.map((q) => q.imageUrl)).toEqual([url, `${url}?second`]);
    expect(saved.map((q) => q.id)).toEqual(["one", "two"]);
    expect(progress).toHaveBeenLastCalledWith(2, 2);
    expect(questions[0]?.imageUrl).toBe("");
  });
  it("recognizes an attached image during submission validation without skipping the answer", () => {
    const question = { ...createQuestion("image", "image_identification"), text: "Name the shape", identificationAnswer: "Triangle" };
    const paper = { title: "Shape test", classId: "class", subject: "Mathematics", durationMinutes: 30, startAt: "2026-12-18T10:00:00Z", endAt: "2026-12-18T11:00:00Z", questions: [question] };
    expect(questionIssues(question)).toContain("needs an image URL");
    expect(validateAssessment(paper, "submit", new Set(["image"]))).toEqual([]);
    expect(questionIssues({ ...question, identificationAnswer: "" }, true)).toContain("needs an identification answer");
  });
  it("serializes each of the six question types with backend fields and no client IDs", () => {
    const questions = [
      { ...createQuestion("one", "mcq"), options: ["45", "60"], correctIndex: 1 },
      { ...createQuestion("two", "true_false"), correctIndex: 0 },
      { ...createQuestion("three", "fill_in_the_gap"), acceptedAnswers: [" 90 ", "ninety", ""] },
      { ...createQuestion("four", "image_identification"), imageUrl: url, identificationAnswer: "Triangle" },
      { ...createQuestion("five", "short"), answerText: "49" },
      { ...createQuestion("six", "theory"), answerText: "Marking guide", marks: 10 },
    ];
    const payload = assessmentCreationPayload({ title: " Math test ", type: "ca", classId: "class", subject: "Mathematics", instructions: " Answer all. ", durationMinutes: 30, startAt: "2026-12-18T10:00:00Z", endAt: "2026-12-18T11:00:00Z", academicYear: "2026/2027", semester: 1, maxTabViolations: 3, resultMode: "manual", shuffleQuestions: true, questions });
    expect(payload.questions).toEqual([
      { type: "mcq", text: "", marks: 2, options: ["45", "60"], correctIndex: 1 },
      { type: "true_false", text: "", marks: 2, options: ["True", "False"], correctIndex: 0 },
      { type: "fill_in_the_gap", text: "", marks: 2, acceptedAnswers: ["90", "ninety"] },
      { type: "image_identification", text: "", marks: 2, imageUrl: url, identificationAnswer: "Triangle" },
      { type: "short", text: "", marks: 2, answerText: "49" },
      { type: "theory", text: "", marks: 10, answerText: "Marking guide" },
    ]);
    expect(payload.title).toBe("Math test");
    expect(payload.startAt).toBe("2026-12-18T10:00:00.000Z");
    expect(payload).not.toHaveProperty("status");
  });
});