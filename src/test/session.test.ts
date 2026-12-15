import { afterEach, describe, expect, it } from "vitest";

import { loadSession, saveSession, SESSION_KEY } from "@/lib/session";

const DATA_KEY = "classynk-teacher-portal-v3";

describe("Portal session", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("starts signed in when nothing has been stored", () => {
    expect(loadSession()).toBe(true);
  });

  it("remembers a sign-out across a reload", () => {
    saveSession(false);
    expect(loadSession()).toBe(false);

    saveSession(true);
    expect(loadSession()).toBe(true);
  });

  it("keeps the demo data when signing out", () => {
    const demo = JSON.stringify({ marker: true });
    window.localStorage.setItem(DATA_KEY, demo);

    saveSession(false);

    expect(window.localStorage.getItem(DATA_KEY)).toBe(demo);
    expect(window.localStorage.getItem(SESSION_KEY)).toBe("false");
  });
});
