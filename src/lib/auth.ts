import type { LoginPayload, LoginResponse } from "@/types/auth";

export function createTeacherLoginPayload(
  schoolId: string,
  email: string,
  password: string,
): LoginPayload {
  return { schoolId, email: email.trim(), password };
}

/** Validate the parts of the API response that guard access to the teacher portal. */
export function teacherLoginError(response: LoginResponse, schoolId: string): string | null {
  if (!response.token) return "The login response did not include a session token.";
  if (response.user.role !== "teacher")
    return "This account is not authorized for the teacher portal.";
  if (response.user.schoolId !== schoolId) return "This account does not belong to this school.";
  if (response.mustChangePassword) {
    return "You must change your password before accessing the teacher portal. Contact your school administrator.";
  }
  return null;
}

export function loginErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return "Sign in could not be completed. Please try again.";
}
