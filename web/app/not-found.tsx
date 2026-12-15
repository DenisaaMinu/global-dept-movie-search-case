import { NotFound } from "~/components/NotFound";

// Shown for any URL the app doesn't have a page for (e.g. /foo).
// A movie id that doesn't exist has its own message: movies/[id]/not-found.tsx.
export default function RootNotFound() {
  return (
    <NotFound
      title="Page not found"
      message="This page doesn't exist. It may have moved, or the link may be wrong."
    />
  );
}
