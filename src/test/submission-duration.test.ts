import { describe, expect, it } from "vitest";
import { fmtTimeSpent } from "@/lib/dates";

describe("submission time spent", () => {
  it("converts 1800 seconds to 30 minutes", () => {
    expect(fmtTimeSpent(1800)).toBe("30 min");
  });
  it("retains remaining seconds without rounding up", () => {
    expect(fmtTimeSpent(1835)).toBe("30 min 35 sec");
    expect(fmtTimeSpent(45)).toBe("0 min 45 sec");
  });
  it("shows zero time rather than treating it as missing", () => {
    expect(fmtTimeSpent(0)).toBe("0 min");
  });
  it("does not invent a duration for missing or invalid values", () => {
    expect(fmtTimeSpent()).toBe("Not available");
    expect(fmtTimeSpent(-1)).toBe("Not available");
    expect(fmtTimeSpent(NaN)).toBe("Not available");
  });
});
