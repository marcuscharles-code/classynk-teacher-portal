import { describe, expect, it } from "vitest";
import { authenticateTeacher, DEMO_TEACHER_PASSWORD } from "@/lib/auth";
import { createSeed } from "@/lib/mock-data";
import { DEFAULT_SCHOOL, getSchoolBySlug } from "@/lib/schools";

const data = createSeed(new Date("2026-12-15T09:00:00.000Z"));

describe("School branding", () => {
  it("resolves a school from its slug without case sensitivity", () => {
    expect(getSchoolBySlug(" LEKKI-HEIGHTS ")).toEqual(DEFAULT_SCHOOL);
  });

  it("returns null for an unknown school slug", () => {
    expect(getSchoolBySlug("unknown-school")).toBeNull();
  });
});

describe("Demo teacher login", () => {
  it("accepts the demo teacher at their own school with a case-insensitive email", () => {
    const result = authenticateTeacher(
      data,
      DEFAULT_SCHOOL.slug,
      data.user.email.toUpperCase(),
      DEMO_TEACHER_PASSWORD,
    );
    expect(result).toEqual({ ok: true });
  });

  it("rejects an incorrect password", () => {
    const result = authenticateTeacher(data, DEFAULT_SCHOOL.slug, data.user.email, "wrong-password");
    expect(result).toEqual({
      ok: false,
      message: "The email or password is incorrect. Check your details and try again.",
    });
  });

  it("rejects an unknown email with the same credential error", () => {
    const result = authenticateTeacher(data, DEFAULT_SCHOOL.slug, "other@school.edu", DEMO_TEACHER_PASSWORD);
    expect(result).toEqual({
      ok: false,
      message: "The email or password is incorrect. Check your details and try again.",
    });
  });

  it("rejects an unknown school", () => {
    expect(authenticateTeacher(data, "unknown-school", data.user.email, DEMO_TEACHER_PASSWORD)).toEqual({
      ok: false,
      message: "This school could not be found.",
    });
  });

  it("rejects a teacher whose account belongs to another school", () => {
    const otherSchoolData = { ...data, user: { ...data.user, schoolId: "another-school" } };
    expect(authenticateTeacher(otherSchoolData, DEFAULT_SCHOOL.slug, data.user.email, DEMO_TEACHER_PASSWORD)).toEqual({
      ok: false,
      message: "This teacher account does not belong to the selected school.",
    });
  });
});
