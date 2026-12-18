import { beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "../../api/axiosInstance";
import { getAssessmentById, getAssessments } from "../../api/assessments.api";

vi.mock("../../api/axiosInstance", () => ({ default: { get: vi.fn() } }));

describe("Assessment API reads", () => {
  beforeEach(() => {
    vi.mocked(axiosClient.get).mockReset();
  });

  it("reads the list from the CBT endpoint and unwraps data", async () => {
    const records = [{ id: "paper-1", title: "Basic Biology Test", questionCount: 10, totalMarks: 20 }];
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

  it("keeps backend failures visible to the page", async () => {
    const failure = new Error("Server unavailable");
    vi.mocked(axiosClient.get).mockRejectedValue(failure);
    const result = await getAssessments().then(
      () => ({ unexpectedSuccess: true }),
      (error: unknown) => error,
    );
    expect(result).toBe(failure);
  });
});