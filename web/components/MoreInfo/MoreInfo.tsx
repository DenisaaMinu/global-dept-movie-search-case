import type { ReactNode } from "react";

import { ChevronDownIcon } from "~/components/Icons";
import { groupCrewByJob } from "~/lib/crew";
import { formatDate, formatDollars, getInitials } from "~/lib/format";
import type { CastMember, MovieDetail } from "~/types/movie";

// The "More information" part of the detail page: Cast, Crew and Details,
// each a section the user can open and close.
//
// Built with the native <details>/<summary> elements (no library, no JS):
// - click, Enter or Space on the summary opens/closes it
// - screen readers announce it as a button that's "expanded"/"collapsed"
// - each one opens on its own: several can be open at once, as in the design
// - it even works before the page's JavaScript has loaded
//
// Missing data: a section with nothing in it (Elf has no cast and no crew) is
// left out, instead of a section that opens onto nothing.
export function MoreInfo({ movie }: { movie: MovieDetail }) {
  const crewGroups = groupCrewByJob(movie.crew);
  const details = getDetailRows(movie);

  if (
    movie.cast.length === 0 &&
    crewGroups.length === 0 &&
    details.length === 0
  ) {
    return null;
  }

  return (
    <section aria-labelledby="more-info-title" className="flex flex-col gap-4">
      <h2 id="more-info-title" className="text-2xl font-bold text-foreground">
        More information
      </h2>
      <div className="max-w-3xl divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {movie.cast.length > 0 && (
          // Open at first, like in the desktop design.
          <Disclosure title="Cast" defaultOpen>
            <CastList cast={movie.cast} />
          </Disclosure>
        )}

        {crewGroups.length > 0 && (
          <Disclosure title="Crew">
            <InfoRows
              rows={crewGroups.map((group) => ({
                label: group.label,
                value: group.names.join(", "),
              }))}
            />
          </Disclosure>
        )}

        {details.length > 0 && (
          <Disclosure title="Details">
            <InfoRows rows={details} />
          </Disclosure>
        )}
      </div>
    </section>
  );
}

// One section that opens and closes.
function Disclosure({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group">
      {/* list-none + the webkit rule hide the browser's default triangle,
          because we show our own chevron (which flips when open).
          The flex layout is on an inner <span>, not on <summary> itself:
          older Safari versions don't support display: flex on <summary>. */}
      <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-foreground transition-colors group-open:bg-surface-hover hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-400 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-4">
          {title}
          <ChevronDownIcon className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </span>
      </summary>
      <div className="px-5 py-4">{children}</div>
    </details>
  );
}

// Cast: 2 columns from sm up, each person with a round initials avatar.
function CastList({ cast }: { cast: CastMember[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {cast.map((member) => (
        <li
          key={`${member.name}-${member.character}`}
          className="flex items-center gap-3"
        >
          {/* Decorative: the name is right next to it. */}
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-hover text-sm font-semibold text-muted"
          >
            {getInitials(member.name)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-medium text-foreground">{member.name}</span>
            {member.character && (
              <span className="text-sm text-muted">as {member.character}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface InfoRow {
  label: string;
  value: string;
}

// Label on the left, value on the right, a line between rows. A <dl>, because
// these are label/value pairs ("Budget: $18,000,000").
function InfoRows({ rows }: { rows: InfoRow[] }) {
  return (
    <dl className="divide-y divide-border">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <dt className="shrink-0 text-muted">{row.label}</dt>
          <dd className="text-right font-medium text-foreground">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

// The rows of the Details section. Values that are null are left out.
function getDetailRows(movie: MovieDetail): InfoRow[] {
  const rows: (InfoRow | null)[] = [
    movie.releaseDate
      ? { label: "Release date", value: formatDate(movie.releaseDate) }
      : null,
    movie.runtime !== null
      ? { label: "Runtime", value: `${movie.runtime} minutes` }
      : null,
    movie.originalLanguage
      ? { label: "Original language", value: movie.originalLanguage }
      : null,
    movie.certification
      ? { label: "Age rating", value: movie.certification }
      : null,
    movie.budget !== null
      ? { label: "Budget", value: formatDollars(movie.budget) }
      : null,
    movie.revenue !== null
      ? { label: "Box office", value: formatDollars(movie.revenue) }
      : null,
  ];

  return rows.filter((row): row is InfoRow => row !== null);
}
