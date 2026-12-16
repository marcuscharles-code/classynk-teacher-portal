import { afterEach, describe, expect, it } from "vitest";
import {
  AUTH_STORAGE_KEY,
  clearAuthSession,
  loadAuthSession,
  loadLastSchool,
  saveAuthSession,
  SCHOOL_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  type StoredAuthSession,
} from "@/lib/session";

const DATA_KEY = "classynk-teacher-portal-v3";
const session: StoredAuthSession = {
  response: {
    token: "test-session-token",
    user: {
      id: "teacher-user-1",
      email: "teacher@example.test",
      role: "teacher",
      schoolId: "school-1",
    },
    profile: { firstName: "Test", lastName: "Teacher" },
    mustChangePassword: false,
  },
  school: {
    schoolId: "school-1",
    schoolName: "Test School",
    logo: "https://example.test/logo.png",
    slug: "test-school",
    address: {
      street: "1 Test Road",
      city: "Test City",
      state: "Test State",
      country: "Nigeria",
      zipCode: "100001",
    },
    motto: "Learning for all",
  },
};

describe("Teacher authentication session", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("restores the API session and bearer token after a reload", () => {
    saveAuthSession(session);

    expect(loadAuthSession()).toEqual(session);
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("test-session-token");
    expect(loadLastSchool()).toEqual(session.school);
  });

  it("signs out without clearing demo data or the last school", () => {
    const demo = JSON.stringify({ marker: true });
    window.localStorage.setItem(DATA_KEY, demo);
    saveAuthSession(session);

    clearAuthSession();

    expect(loadAuthSession()).toBeNull();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(DATA_KEY)).toBe(demo);
    expect(loadLastSchool()).toEqual(session.school);
  });

  it("discards an invalid stored session", () => {
    window.localStorage.setItem(AUTH_STORAGE_KEY, "not-json");
    window.localStorage.setItem(TOKEN_STORAGE_KEY, "stale-token");

    expect(loadAuthSession()).toBeNull();
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("can restore the last school without an authenticated session", () => {
    window.localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(session.school));
    expect(loadLastSchool()).toEqual(session.school);
  });
});
