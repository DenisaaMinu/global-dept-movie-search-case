import "server-only";

import type { Movie, MovieDetail } from "~/types/movie";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_BASE_URL is not set. Copy .env.example to .env.local and point it at the running API.",
  );
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init?.headers },
  });

  if (!response.ok) {
    throw new ApiError(
      `Request to ${path} failed with status ${response.status}`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

// All movies for the home page grid (calls GET /api/movies).
// "no-store" = don't cache, always fetch fresh data.
export function getMovies(): Promise<Movie[]> {
  return apiFetch<Movie[]>("/movies", { cache: "no-store" });
}

// One movie with all its details (calls GET /api/movies/[id]).
// - Movie doesn't exist (404)  -> return null, so the page can show "not found".
// - Anything else goes wrong   -> throw, so Next.js shows the error page.
export async function getMovie(id: string): Promise<MovieDetail | null> {
  try {
    // "return await" (not just "return") so a failed request is caught below.
    return await apiFetch<MovieDetail>(`/movies/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// TODO(candidate): add a searchMovies(query, page) function here once the API exposes
// GET /movies/search — same apiFetch pattern as getMovies above.
