// Only allowed on the server, so the movie data never ends up in the browser.
import "server-only";

import moviesJson from "~/data/movies.json";
import type { Movie, MovieDetail } from "~/types/movie";

// Load all movies from the JSON file.
// Writing ": MovieDetail[]" makes TypeScript check every movie in the file
// against our type. If they don't match, `pnpm typecheck` fails.
const movies: MovieDetail[] = moviesJson;

// Turn a full movie into the short version (no cast, crew, videos...).
// The home page doesn't need those, so we don't send them.
function toSummary(movie: MovieDetail): Movie {
  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    posterPath: movie.posterPath,
    backdropPath: movie.backdropPath,
    voteAverage: movie.voteAverage,
    releaseDate: movie.releaseDate,
  };
}

// All movies, short version. Used by GET /api/movies.
export function listMovies(): Movie[] {
  return movies.map(toSummary);
}

// Find one movie by the id from the URL, or null if there isn't one.
// Used by GET /api/movies/[id].
export function findMovieById(id: string): MovieDetail | null {
  // Only plain whole numbers (1-9, then any digits). Number() alone is too
  // forgiving: Number("") is 0 and Number("1e2") is 100.
  if (!/^[1-9]\d*$/.test(id)) {
    return null;
  }

  // .find() gives undefined when nothing matches; "?? null" turns that into null.
  return movies.find((movie) => movie.id === Number(id)) ?? null;
}
