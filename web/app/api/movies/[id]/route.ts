import { findMovieById } from "~/lib/movies";

// GET /api/movies/[id]: send back one movie with all its details, or a 404.
export async function GET(
  _request: Request, // not used, but Next.js always passes it first
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const movie = findMovieById(id);

  if (!movie) {
    return Response.json(
      { error: `Movie with id "${id}" not found` },
      { status: 404 },
    );
  }

  return Response.json(movie);
}
