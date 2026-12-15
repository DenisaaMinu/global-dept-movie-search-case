import { ImageWithFallback } from "~/components/ImageWithFallback";
import { StarIcon } from "~/components/Icons";
import { PlayTrailerButton } from "~/components/TrailerDialog";
import {
  formatRating,
  formatRuntime,
  formatRuntimeInWords,
  getYear,
} from "~/lib/format";
import { pickTrailer } from "~/lib/videos";
import type { MovieDetail } from "~/types/movie";

export interface MovieHeroProps {
  movie: MovieDetail;
}

// The top part of the detail page: backdrop, poster, title, tagline, rating,
// year, runtime, age rating, genres, overview and the "Play trailer" button.
//
// Missing data: every nullable field is only shown when it's there, and the
// layout doesn't break without it (see the comments below).
export function MovieHero({ movie }: MovieHeroProps) {
  const year = getYear(movie.releaseDate);
  // Null when nobody has voted yet (0): then no rating is shown at all.
  const rating = formatRating(movie.voteAverage);
  const trailer = pickTrailer(movie.videos);

  // max-w-page (1440px, the design's width): the backdrop is the only thing
  // here that would otherwise stretch with the screen; the text and poster
  // already stay within max-w-6xl.
  return (
    <section
      aria-labelledby="movie-title"
      className="relative mx-auto max-w-page"
    >
      <Backdrop src={movie.backdropPath} />

      <div className="relative mx-auto max-w-6xl px-4 md:py-16 lg:py-24">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10 lg:gap-12">
          {/* Mobile: the poster overlaps the bottom of the backdrop, with the
              rating next to it. From md up the rating moves into the meta row. */}
          <div className="-mt-20 flex items-end gap-4 md:mt-0">
            <Poster src={movie.posterPath} />
            {rating && <Rating value={rating} className="pb-1 md:hidden" />}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {/* The h1 comes first in the HTML, so screen readers start with the
                title. On desktop the design puts the tagline above it, so the
                tagline is moved up visually with `md:order-first`. */}
            <h1
              id="movie-title"
              className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
            >
              {movie.title}
            </h1>

            {movie.tagline && (
              <p className="text-muted italic md:order-first">
                {movie.tagline}
              </p>
            )}

            <MetaRow
              items={[
                rating
                  ? {
                      label: "Rating",
                      // On mobile the rating sits next to the poster instead.
                      desktopOnly: true,
                      value: <Rating value={rating} />,
                    }
                  : null,
                year
                  ? {
                      label: "Release year",
                      value: (
                        <time dateTime={movie.releaseDate ?? undefined}>
                          {year}
                        </time>
                      ),
                    }
                  : null,
                movie.runtime !== null
                  ? {
                      label: "Runtime",
                      value: (
                        <>
                          <span aria-hidden="true">
                            {formatRuntime(movie.runtime)}
                          </span>
                          <span className="sr-only">
                            {formatRuntimeInWords(movie.runtime)}
                          </span>
                        </>
                      ),
                    }
                  : null,
                movie.certification
                  ? {
                      label: "Age rating",
                      value: (
                        <span className="rounded border border-muted px-1.5 text-xs leading-5">
                          {movie.certification}
                        </span>
                      ),
                    }
                  : null,
              ]}
            />

            {movie.genres.length > 0 && (
              <ul aria-label="Genres" className="flex flex-wrap gap-2">
                {movie.genres.map((genre) => (
                  <li
                    key={genre}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-sm text-foreground"
                  >
                    {genre}
                  </li>
                ))}
              </ul>
            )}

            {movie.overview && (
              <p className="max-w-3xl leading-relaxed text-foreground">
                {movie.overview}
              </p>
            )}

            {/* No videos (Paddington 2) = nothing to play, so no button. */}
            {trailer && (
              <div className="mt-2">
                <PlayTrailerButton video={trailer} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// Mobile: a 16:9 band at the top of the page. From md up it sits behind the
// whole top part, faded out, like in the desktop design.
// No backdrop (Jurassic Park): the band stays as a plain surface color, so the
// poster still has something to overlap and the layout doesn't jump.
function Backdrop({ src }: { src: string | null }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-surface md:absolute md:inset-0 md:aspect-auto md:h-full md:bg-transparent">
      {src && (
        // alt="": it's decoration; the title says what movie this is.
        <ImageWithFallback
          src={src}
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover md:opacity-30"
          fallback={null}
        />
      )}
      {/* Fades the image into the page background, so the text stays readable. */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent md:bg-gradient-to-r md:via-background/80" />
      {/* Screens wider than 1440px: the backdrop stops at 1440px (max-w-page
          on the section), so its right edge would be a hard line. This fades
          that edge out too. Not needed below 1440px: there the image ends at
          the edge of the screen. */}
      <div className="absolute inset-y-0 right-0 hidden w-1/4 bg-gradient-to-l from-background to-transparent min-[1440px]:block" />
    </div>
  );
}

// No poster (Back to the Future) or a broken one: show a placeholder box the
// same size, so the layout stays the same.
function Poster({ src }: { src: string | null }) {
  const noPoster = (
    <div className="flex h-full items-center justify-center p-2 text-center text-xs text-muted">
      No poster
    </div>
  );

  return (
    <div className="relative aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-lg border border-border bg-surface shadow-xl sm:w-36 md:w-56 lg:w-64">
      {src ? (
        // alt="": the poster shows the title, which is already the h1.
        <ImageWithFallback
          src={src}
          alt=""
          fill
          preload
          sizes="(min-width: 1024px) 256px, (min-width: 768px) 224px, 144px"
          className="object-cover"
          fallback={noPoster}
        />
      ) : (
        noPoster
      )}
    </div>
  );
}

// "★ 7.6/10" on screen; "7.6 out of 10" for screen readers.
function Rating({ value, className }: { value: string; className?: string }) {
  return (
    <p className={`flex items-center gap-1.5 ${className ?? ""}`}>
      <StarIcon className="size-4 text-accent-400" />
      <span aria-hidden="true">
        <span className="font-bold text-foreground">{value}</span>
        <span className="text-muted">/10</span>
      </span>
      <span className="sr-only">{value} out of 10</span>
    </p>
  );
}

interface MetaItem {
  label: string;
  value: React.ReactNode;
  /** Hidden below md (the mobile layout shows it somewhere else). */
  desktopOnly?: boolean;
}

// The "★ 7.6/10 · 2024 · 2h 8m · [12]" row, as a description list: each value
// has a label. The labels are only for screen readers ("Runtime: 2 hours
// 8 minutes"); sighted users understand the values from how they look.
//
// Missing values are passed as null and left out, and the "·" dots only go
// BETWEEN values that are shown, so there's never a dot at the start or two in
// a row (Home Alone has no runtime or age rating).
function MetaRow({ items }: { items: (MetaItem | null)[] }) {
  const shown = items.filter((item): item is MetaItem => item !== null);

  // Nothing to show (no rating, date, runtime or age rating): no empty <dl>.
  if (shown.length === 0) {
    return null;
  }

  return (
    <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground">
      {shown.map((item, index) => {
        const isFirst = index === 0;
        // On mobile, desktop-only items are hidden, so an item only needs a dot
        // there if something visible on mobile comes before it.
        const isFirstOnMobile = shown
          .slice(0, index)
          .every((previous) => previous.desktopOnly);

        return (
          <div
            key={item.label}
            className={`flex items-center gap-3 ${item.desktopOnly ? "hidden md:flex" : ""}`}
          >
            <dt className="sr-only">{item.label}</dt>
            {/* The dot is inside the <dd>: in a <dl>, a <div> may only
                contain <dt> and <dd>. It goes BEFORE the value. */}
            <dd className="flex items-center gap-3">
              {!isFirst && (
                // Decoration only, so screen readers skip it.
                <span
                  aria-hidden="true"
                  className={`text-muted ${isFirstOnMobile ? "hidden md:inline" : ""}`}
                >
                  ·
                </span>
              )}
              {item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
