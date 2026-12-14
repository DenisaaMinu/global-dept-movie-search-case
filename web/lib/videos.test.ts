import { describe, expect, it } from "vitest";

import type { Video } from "~/types/movie";

import { pickTrailer } from "./videos";

const teaser: Video = {
  key: "t",
  name: "Teaser",
  type: "Teaser",
  duration: "1:00",
};
const trailer: Video = {
  key: "a",
  name: "Trailer",
  type: "Trailer",
  duration: "2:00",
};
const trailer2: Video = {
  key: "b",
  name: "Trailer 2",
  type: "Trailer",
  duration: "2:30",
};

describe("pickTrailer", () => {
  it("picks the first video of type Trailer, even if it isn't first", () => {
    expect(pickTrailer([teaser, trailer, trailer2])).toBe(trailer);
  });

  it("falls back to the first video when none is a trailer", () => {
    expect(pickTrailer([teaser])).toBe(teaser);
  });

  it("returns null when there are no videos", () => {
    expect(pickTrailer([])).toBeNull();
  });
});
