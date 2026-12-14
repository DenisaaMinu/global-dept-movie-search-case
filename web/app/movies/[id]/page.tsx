import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MovieHero } from "~/components/MovieHero";
import { SiteHeader } from "~/components/SiteHeader";
import { TrailerDialogProvider } from "~/components/TrailerDialog";
import { getMovie } from "~/lib/api";

// The detail page: /movies/105 shows Back to the Future.
// Like in the API route, params is a Promise in Next.js 16, so we await it.
interface MoviePageProps {
  params: Promise<{ id: string }>;
}

// Sets the browser tab title to the movie's name.
// getMovie is called here AND in the page below, but Next.js remembers
// identical fetches during one request, so the API is only called once.
export async function generateMetadata({
  params,
}: MoviePageProps): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovie(id);

  return {
    title: movie ? `${movie.title} | Movie Search Case` : "Movie not found",
    description: movie?.overview ?? undefined,
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { id } = await params;
  const movie = await getMovie(id);

  // getMovie returns null for a 404. notFound() stops here and shows the
  // not-found page instead (a custom one comes in a later step).
  if (!movie) {
    notFound();
  }

  // TrailerDialogProvider holds the trailer pop-up; everything inside it (the
  // Play trailer button, the video cards) can open it.
  return (
    <>
      <SiteHeader />
      <TrailerDialogProvider movieTitle={movie.title}>
        <main className="pb-16">
          <MovieHero movie={movie} />
        </main>
      </TrailerDialogProvider>
    </>
  );
}
