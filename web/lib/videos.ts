import type { Video } from "~/types/movie";

// Which video the "Play trailer" button plays: the first one that's actually
// a trailer, otherwise just the first video. Null if there are no videos at
// all (Paddington 2), and then we don't show the button.
export function pickTrailer(videos: Video[]): Video | null {
  return videos.find((video) => video.type === "Trailer") ?? videos[0] ?? null;
}
