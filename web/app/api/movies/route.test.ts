// Route handlers run on the server, so run these tests in Node, not a fake browser.
import { describe, expect, it, vi } from "vitest";

import type { Movie, MovieDetail } from "~/types/movie";

import { GET as getOneMovieRoute } from "./[id]/route";
import { GET as getAllMoviesRoute } from "./route";

// `server-only` would throw here because tests aren't the real server,
// so we replace it with an empty module.
vi.mock("server-only", () => ({}));

// Call our GET handler the way Next.js would, with params as a Promise.
function requestFor(id: string) {
  return getOneMovieRoute(new Request(`http://localhost/api/movies/${id}`), {
    params: Promise.resolve({ id }),
  });
}

describe("GET /api/movies", () => {
  it("returns a summary of every movie", async () => {
    const response = getAllMoviesRoute();
    const movies = (await response.json()) as Movie[];

    expect(response.status).toBe(200);
    expect(movies).toHaveLength(10);
    expect(movies[0]).toEqual({
      id: 771,
      title: "Home Alone",
      overview: expect.any(String),
      posterPath: expect.stringContaining("placehold.co"),
      backdropPath: expect.stringContaining("placehold.co"),
      voteAverage: 7.4,
      releaseDate: "1990-11-16",
    });
  });

  it("leaves detail-only fields out of the list", async () => {
    const [first] = (await getAllMoviesRoute().json()) as Record<
      string,
      unknown
    >[];

    expect(first).not.toHaveProperty("cast");
    expect(first).not.toHaveProperty("videos");
  });
});

describe("GET /api/movies/[id]", () => {
  it("returns the full movie for a known id", async () => {
    const response = await requestFor("105");
    const movie = (await response.json()) as MovieDetail;

    expect(response.status).toBe(200);
    expect(movie.title).toBe("Back to the Future");
    expect(movie.posterPath).toBeNull();
    expect(movie.crew).toContainEqual({ name: "Bob Gale", job: "Writer" });
    expect(movie.videos).toHaveLength(2);
  });

  it("returns 404 for an id that doesn't exist", async () => {
    const response = await requestFor("999999");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: 'Movie with id "999999" not found',
    });
  });

  it.each(["abc", "1.5", "-105", "0105", ""])(
    "returns 404 for the malformed id %j",
    async (id) => {
      const response = await requestFor(id);
      expect(response.status).toBe(404);
    },
  );
});
