import { getSchoolBySlug } from "./schools";
import type { PortalData } from "./types";

/** Demonstration-only credential; this is not a real authentication secret. */
export const DEMO_TEACHER_PASSWORD = "Teach2026!";

export type TeacherLoginResult =
  | { ok: true }
  | { ok: false; message: string };

export function authenticateTeacher(
  data: PortalData,
  schoolSlug: string,
  email: string,
  password: string,
): TeacherLoginResult {
  const school = getSchoolBySlug(schoolSlug);
  if (!school) return { ok: false, message: "This school could not be found." };

  if (data.user.schoolId !== school.id || data.teacher.schoolId !== school.id) {
    return { ok: false, message: "This teacher account does not belong to the selected school." };
  }

  const emailMatches = email.trim().toLowerCase() === data.user.email.trim().toLowerCase();
  if (!emailMatches || password !== DEMO_TEACHER_PASSWORD) {
    return { ok: false, message: "The email or password is incorrect. Check your details and try again." };
  }

  return { ok: true };
}
