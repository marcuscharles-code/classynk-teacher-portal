import type { SchoolBrand } from "./schools";
import type { LoginResponse } from "@/types/auth";

export const AUTH_STORAGE_KEY = "classynk-teacher-auth";
export const TOKEN_STORAGE_KEY = "token";
export const SCHOOL_STORAGE_KEY = "classynk-teacher-school";

export interface StoredAuthSession {
  response: LoginResponse;
  school: SchoolBrand;
}

function isSchool(value: unknown): value is SchoolBrand {
  if (typeof value !== "object" || value === null) return false;
  const school = value as Partial<SchoolBrand>;
  return Boolean(school.schoolId && school.schoolName && school.slug);
}

function isLoginResponse(value: unknown): value is LoginResponse {
  if (typeof value !== "object" || value === null) return false;
  const response = value as Partial<LoginResponse>;
  return Boolean(
    response.token &&
    response.user?.id &&
    response.user.email &&
    response.user.role &&
    response.user.schoolId,
  );
}

export function loadAuthSession(): StoredAuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (!isLoginResponse(session.response) || !isSchool(session.school)) {
      clearAuthSession();
      return null;
    }
    return { response: session.response, school: session.school };
  } catch {
    clearAuthSession();
    return null;
  }
}

export function loadLastSchool(): SchoolBrand | null {
  try {
    const raw = window.localStorage.getItem(SCHOOL_STORAGE_KEY);
    if (!raw) return null;
    const school = JSON.parse(raw) as unknown;
    return isSchool(school) ? school : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: StoredAuthSession): void {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    window.localStorage.setItem(TOKEN_STORAGE_KEY, session.response.token);
    window.localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(session.school));
  } catch {
    /* Storage unavailable: the authenticated session remains in memory for this visit. */
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    /* Storage unavailable: clearing in-memory auth still signs out for this visit. */
  }
}
