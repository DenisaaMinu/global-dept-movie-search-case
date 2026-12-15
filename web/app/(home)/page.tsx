import { SearchBar } from "~/components/SearchBar";
import { TrendingGrid } from "~/components/TrendingGrid";
import { getMovies } from "~/lib/api";

// Renders per-request rather than being statically generated at build time,
// since this page fetches from our own API route (lib/api.ts), and no server
// is running during `next build` (in CI or locally).
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const trendingMovies = await getMovies();

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      {/* As in the designs: title and search on one line on desktop, stacked
          on mobile. The row starts at md (768px), not sm (640px): at 640px the
          title (~224px) and the search form (448px) don't fit side by side. */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <h1 className="shrink-0 text-2xl font-bold text-foreground">
          Movie Search Case
        </h1>
        <SearchBar />
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-medium text-foreground">
          Trending this week
        </h2>
        <TrendingGrid movies={trendingMovies} />
      </section>
    </main>
  );
}
