import { beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "../../api/axiosInstance";
import { getStudentById } from "../../api/class.api";

vi.mock("../../api/axiosInstance", () => ({
  default: { get: vi.fn() },
}));

describe("Student profile API", () => {
  beforeEach(() => vi.mocked(axiosClient.get).mockReset());

  it("loads and unwraps a single student profile by encoded ID", async () => {
    const profile = {
      _id: "student/1",
      firstName: "Gift",
      lastName: "Precious",
      currentClassId: "class-1",
      account: { email: "gift@example.test", status: "active" },
      currentClass: { displayName: "SS 2A" },
    };
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: profile } });

    await expect(getStudentById("student/1")).resolves.toEqual(profile);
    expect(axiosClient.get).toHaveBeenCalledExactlyOnceWith("/view-single-student/student%2F1");
  });

  it("propagates a failed profile request", async () => {
    const failure = { status: 404, message: "Student not found" };
    vi.mocked(axiosClient.get).mockRejectedValue(failure);
    await expect(getStudentById("student-1")).rejects.toMatchObject(failure);
  });
});
