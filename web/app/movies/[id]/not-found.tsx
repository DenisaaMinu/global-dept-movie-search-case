import { NotFound } from "~/components/NotFound";

// Shown when page.tsx calls notFound(): the id isn't a movie we have
// (/movies/999) or isn't a valid id at all (/movies/abc).
export default function MovieNotFound() {
  return (
    <NotFound
      title="Movie not found"
      message="We couldn't find a movie at this address. The link may be wrong, or the movie isn't in our list."
    />
  );
}
