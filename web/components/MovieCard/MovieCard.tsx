import Link from "next/link";
import { tv } from "tailwind-variants";

import { ImageWithFallback } from "~/components/ImageWithFallback";
import { formatRating, getYear } from "~/lib/format";
import type { Movie } from "~/types/movie";

import { LinkPendingBar } from "./LinkPendingBar";

const card = tv({
  slots: {
    // "relative" so the link's ::after (below) can stretch over the whole card.
    // The focus ring goes on the card, so keyboard users see the whole card highlighted.
    base: "group relative overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:bg-surface-hover has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand-400",
    posterWrapper: "relative aspect-[2/3] w-full bg-surface",
    body: "flex flex-col gap-1 p-3",
    title: "line-clamp-1 text-sm font-medium text-foreground",
    // after:absolute after:inset-0 = an invisible layer over the whole card,
    // so clicking anywhere on the card follows the link.
    link: "after:absolute after:inset-0 focus-visible:outline-none",
    meta: "flex items-center gap-2 text-xs text-muted",
  },
});

const { base, posterWrapper, body, title, link, meta } = card();

export interface MovieCardProps {
  movie: Movie;
}

export function MovieCard({ movie }: MovieCardProps) {
  // The same helpers as the detail page, so both pages always agree.
  const year = getYear(movie.releaseDate);
  const rating = formatRating(movie.voteAverage); // null = no votes yet

  // Shown when the movie has no poster, or when the poster fails to load.
  const noPoster = (
    <div className="flex h-full items-center justify-center text-xs text-muted">
      No poster
    </div>
  );

  return (
    <article className={base()}>
      <div className={posterWrapper()}>
        {movie.posterPath ? (
          <ImageWithFallback
            src={movie.posterPath}
            alt=""
            fill
            sizes="(min-width: 1024px) 200px, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
            fallback={noPoster}
          />
        ) : (
          noPoster
        )}
      </div>
      <div className={body()}>
        <h3 className={title()}>
          {/* Only the title is the link, so a screen reader announces it as just
              "Home Alone, link" instead of reading the whole card out. */}
          <Link href={`/movies/${movie.id}`} className={link()}>
            {movie.title}
            <LinkPendingBar />
          </Link>
        </h3>
        <div className={meta()}>
          {year && <span>{year}</span>}
          {rating && (
            <span>
              {/* Screen readers skip the star and read the sr-only text instead.
                  (aria-label on a plain span is ignored by many screen readers.) */}
              <span aria-hidden="true">★ {rating}</span>
              <span className="sr-only">Rated {rating} out of 10</span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
