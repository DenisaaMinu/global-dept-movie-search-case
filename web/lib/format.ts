// Small helpers that turn raw movie data into text for the page.

// "2024-03-14" -> "14 March 2024", as in the design.
// Read as UTC on purpose: new Date("2024-03-14") is midnight UTC, and in a
// time zone behind UTC (the Americas) it would otherwise show 13 March.
export function formatDate(date: string): string {
  const parsed = new Date(date);
  // A malformed date would make Intl throw ("Invalid time value") and crash
  // the whole page; show the raw text instead.
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

// 18000000 -> "$18,000,000" (budget and box office are in US dollars).
export function formatDollars(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

// "Mara Lind" -> "ML", "Michael J. Fox" -> "MF", "Zendaya" -> "Z".
// First letter of the first and last name, for the round avatars in the cast list.
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

// "1990-11-16" -> "1990". Null if there's no date.
export function getYear(releaseDate: string | null): string | null {
  return releaseDate ? releaseDate.slice(0, 4) : null;
}

// 7.6 -> "7.6", 8 -> "8.0". Null for 0: TMDB (where this data comes from)
// gives 0 to a movie nobody has voted on yet, and "0.0/10" would read as
// "everyone hated it". Then we show no rating at all, like any missing value.
export function formatRating(voteAverage: number): string | null {
  return voteAverage > 0 ? voteAverage.toFixed(1) : null;
}

// 128 -> "2h 8m", 60 -> "1h", 45 -> "45m". Short, for the meta row.
export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

// 128 -> "2 hours 8 minutes". For screen readers, which would read as "2 h 8 m".
export function formatRuntimeInWords(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const plural = (count: number, word: string) =>
    `${count} ${word}${count === 1 ? "" : "s"}`;

  if (hours === 0) return plural(rest, "minute");
  if (rest === 0) return plural(hours, "hour");
  return `${plural(hours, "hour")} ${plural(rest, "minute")}`;
}
