import { describe, expect, it } from "vitest";

import { formatRuntime, formatRuntimeInWords, getYear } from "./format";

describe("getYear", () => {
  it("takes the year from a YYYY-MM-DD date", () => {
    expect(getYear("1990-11-16")).toBe("1990");
  });

  it("returns null when there is no date", () => {
    expect(getYear(null)).toBeNull();
  });
});

describe("formatRuntime", () => {
  it.each([
    [128, "2h 8m"],
    [60, "1h"],
    [45, "45m"],
    [165, "2h 45m"],
  ])("formats %i minutes as %j", (minutes, expected) => {
    expect(formatRuntime(minutes)).toBe(expected);
  });
});

describe("formatRuntimeInWords", () => {
  it.each([
    [128, "2 hours 8 minutes"],
    [61, "1 hour 1 minute"],
    [60, "1 hour"],
    [45, "45 minutes"],
  ])("formats %i minutes as %j", (minutes, expected) => {
    expect(formatRuntimeInWords(minutes)).toBe(expected);
  });
});
