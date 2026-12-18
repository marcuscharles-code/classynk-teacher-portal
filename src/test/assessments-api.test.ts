import { beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "../../api/axiosInstance";
import {
  createAssessment,
  getAssessmentById,
  getAssessments,
  submitAssessment,
  publishAssessment,
  closeAssessment,
  releaseAssessmentResults,
  updateAssessment,
  deleteAssessment,
  reviewSubmission,
} from "../../api/assessments.api";
import { assessmentCreationPayload } from "@/lib/assessment-upload";

vi.mock("../../api/axiosInstance", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}));

describe("Assessment API reads", () => {
  beforeEach(() => {
    vi.mocked(axiosClient.get).mockReset();
    vi.mocked(axiosClient.post).mockReset();
    vi.mocked(axiosClient.put).mockReset();
    vi.mocked(axiosClient.delete).mockReset();
    vi.mocked(axiosClient.patch).mockReset();
  });

  it("reads the list from the CBT endpoint and unwraps data", async () => {
    const records = [
      { id: "paper-1", title: "Basic Biology Test", questionCount: 10, totalMarks: 20 },
    ];
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: records } });
    expect(await getAssessments()).toEqual(records);
    expect(axiosClient.get).toHaveBeenCalledWith("/cbt/assessments");
  });

  it("fetches a single assessment by its ID", async () => {
    const paper = { id: "paper-1", title: "Basic Biology Test" };
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: paper } });
    expect(await getAssessmentById("paper-1")).toEqual(paper);
    expect(axiosClient.get).toHaveBeenCalledWith("/cbt/assessments/paper-1");
  });

  it("creates a draft with the paper payload at the CBT endpoint", async () => {
    const payload = assessmentCreationPayload({
      title: "Mathematics",
      type: "ca",
      classId: "class-1",
      subject: "Mathematics",
      instructions: "",
      durationMinutes: 30,
      startAt: "",
      endAt: "",
      academicYear: "2026/2027",
      semester: 1,
      maxTabViolations: 3,
      resultMode: "manual",
      shuffleQuestions: true,
      questions: [],
    });
    const paper = { id: "created-paper", status: "draft" };
    vi.mocked(axiosClient.post).mockResolvedValue({ data: { success: true, data: paper } });
    expect(await createAssessment(payload)).toEqual(paper);
    expect(axiosClient.post).toHaveBeenCalledExactlyOnceWith("/cbt/assessments", payload);
  });

  it("keeps backend failures visible to the page", async () => {
    const failure = new Error("Server unavailable");
    vi.mocked(axiosClient.get).mockRejectedValue(failure);
    const result = await getAssessments().then(
      () => ({ unexpectedSuccess: true }),
      (error: unknown) => error,
    );
    expect(result).toBe(failure);
  });

  it.each([
    ["submit", submitAssessment],
    ["publish", publishAssessment],
    ["close", closeAssessment],
    ["release-results", releaseAssessmentResults],
  ] as const)("posts %s with only an empty JSON body", async (action, request) => {
    vi.mocked(axiosClient.post).mockResolvedValue({ data: { success: true } });
    await request("paper/1");
    expect(axiosClient.post).toHaveBeenCalledExactlyOnceWith(
      `/cbt/assessments/paper%2F1/${action}`,
      {},
    );
  });

  it("propagates failed transitions instead of reporting success", async () => {
    const failure = { message: "Approval required", status: 400 };
    vi.mocked(axiosClient.post).mockRejectedValue(failure);
    await expect(publishAssessment("paper-1")).rejects.toEqual(failure);
  });
});

describe("Existing assessment write endpoints", () => {
  it("puts the updated paper payload by encoded ID", async () => {
    const payload = assessmentCreationPayload({
      title: "Updated Mathematics",
      type: "ca",
      classId: "class-1",
      subject: "Mathematics",
      instructions: "",
      durationMinutes: 30,
      startAt: "",
      endAt: "",
      academicYear: "2026/2027",
      semester: 1,
      maxTabViolations: 3,
      resultMode: "manual",
      shuffleQuestions: true,
      questions: [],
    });
    await updateAssessment("paper/1", payload);
    expect(axiosClient.put).toHaveBeenCalledWith("/cbt/assessments/paper%2F1", payload);
  });
  it("deletes by ID without a paper payload", async () => {
    await deleteAssessment("paper/1");
    expect(axiosClient.delete).toHaveBeenCalledWith("/cbt/assessments/paper%2F1");
  });
  it("patches only the final score for the selected student", async () => {
    await reviewSubmission("paper/1", "student/1", 33);
    expect(axiosClient.patch).toHaveBeenCalledWith(
      "/cbt/assessments/paper%2F1/submissions/student%2F1/review",
      { score: 33 },
    );
  });
  it("preserves backend review validation errors", async () => {
    const error = { status: 400, message: "Enter a score between 0 and 42." };
    vi.mocked(axiosClient.patch).mockRejectedValueOnce(error);
    await expect(reviewSubmission("paper", "student", 50)).rejects.toEqual(error);
  });
});
