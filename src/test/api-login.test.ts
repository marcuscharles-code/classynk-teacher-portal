import { describe, expect, it } from "vitest";
import { createTeacherLoginPayload, loginErrorMessage, teacherLoginError } from "@/lib/auth";
import type { LoginResponse } from "@/types/auth";

const response: LoginResponse = {
  token: "test-token",
  user: { id: "user-1", email: "teacher@example.test", role: "teacher", schoolId: "school-1" },
  profile: null,
  mustChangePassword: false,
};

describe("Teacher API login", () => {
  it("submits schoolId, trimmed email and password together", () => {
    expect(createTeacherLoginPayload("school-1", " teacher@example.test ", "password")).toEqual({
      schoolId: "school-1",
      email: "teacher@example.test",
      password: "password",
    });
  });

  it("accepts a teacher session for the selected school", () => {
    expect(teacherLoginError(response, "school-1")).toBeNull();
  });

  it("rejects a non-teacher account", () => {
    const admin = { ...response, user: { ...response.user, role: "admin" } };
    expect(teacherLoginError(admin, "school-1")).toBe(
      "This account is not authorized for the teacher portal.",
    );
  });

  it("rejects a teacher from another school", () => {
    expect(teacherLoginError(response, "school-2")).toBe(
      "This account does not belong to this school.",
    );
  });

  it("requires a token before creating a session", () => {
    expect(teacherLoginError({ ...response, token: "" }, "school-1")).toBe(
      "The login response did not include a session token.",
    );
  });

  it("does not open the dashboard when a password change is required", () => {
    expect(teacherLoginError({ ...response, mustChangePassword: true }, "school-1")).toBe(
      "You must change your password before accessing the teacher portal. Contact your school administrator.",
    );
  });

  it("uses the API error message when one is available", () => {
    expect(loginErrorMessage({ message: "Invalid credentials", status: 401 })).toBe(
      "Invalid credentials",
    );
    expect(loginErrorMessage(null)).toBe("Sign in could not be completed. Please try again.");
  });
});
