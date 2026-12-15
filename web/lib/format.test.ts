import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDollars,
  formatRating,
  formatRuntime,
  formatRuntimeInWords,
  getInitials,
  getYear,
} from "./format";

describe("formatDate", () => {
  it("formats a date like the design: 14 March 2024", () => {
    expect(formatDate("2024-03-14")).toBe("14 March 2024");
  });

  it("doesn't shift to the day before in time zones behind UTC", () => {
    // Pretend we're in New York. Without timeZone: "UTC" in formatDate,
    // this would give "15 November 1990".
    const original = process.env.TZ;
    process.env.TZ = "America/New_York";
    try {
      expect(formatDate("1990-11-16")).toBe("16 November 1990");
    } finally {
      // process.env turns everything into strings: assigning undefined would
      // set TZ to the text "undefined". So delete it if it wasn't set before.
      if (original === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = original;
      }
    }
  });

  it("shows the raw text instead of crashing on a malformed date", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });
});

describe("formatDollars", () => {
  it.each([
    [18000000, "$18,000,000"],
    [1503000000, "$1,503,000,000"],
  ])("formats %i as %j", (amount, expected) => {
    expect(formatDollars(amount)).toBe(expected);
  });
});

describe("getInitials", () => {
  it.each([
    ["Mara Lind", "ML"],
    ["Michael J. Fox", "MF"],
    ["Zendaya", "Z"],
    ["Timothée Chalamet", "TC"],
    ["  Ben   Whishaw ", "BW"],
  ])("%j -> %j", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});

describe("getYear", () => {
  it("takes the year from a YYYY-MM-DD date", () => {
    expect(getYear("1990-11-16")).toBe("1990");
  });

  it("returns null when there is no date", () => {
    expect(getYear(null)).toBeNull();
  });
});

describe("formatRating", () => {
  it("shows one decimal, also for whole numbers", () => {
    expect(formatRating(7.6)).toBe("7.6");
    expect(formatRating(8)).toBe("8.0");
  });

  it("returns null for 0 (no votes yet), so no '0.0/10' is shown", () => {
    expect(formatRating(0)).toBeNull();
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
