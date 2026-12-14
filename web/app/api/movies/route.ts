import { listMovies } from "~/lib/movies";

// GET /api/movies: send back all movies (short version) as JSON.
// The folder path (app/api/movies) is the URL, and the function name (GET)
// is the HTTP method it answers.
export function GET() {
  return Response.json(listMovies());
}
