// Small helpers that turn raw movie data into text for the page.
// Kept separate from the components so they're easy to test.

// "1990-11-16" -> "1990". Null if there's no date.
export function getYear(releaseDate: string | null): string | null {
  return releaseDate ? releaseDate.slice(0, 4) : null;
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
