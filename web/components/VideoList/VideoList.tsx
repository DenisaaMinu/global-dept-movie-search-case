import type { Video } from "~/types/movie";

import { VideoCard } from "./VideoCard";

// The "Videos" section of the detail page.
// - Mobile: one row you scroll sideways, with the next card peeking in (as in
//   the design). snap-x makes each swipe stop neatly on a card.
// - From sm (tablet) up: a grid, 2 columns, 3 from lg (desktop design).
// No videos (Paddington 2): the whole section is left out, no empty heading.
//
// Mobile scroll row details:
// - -mx-4 px-4: the row runs to the screen edges, but cards start in line
//   with the heading.
// - scroll-px-4: snapping respects that padding (otherwise a swipe parks the
//   card flush against the screen edge).
// - pt-1 pb-2: overflow-x-auto also clips at the top and bottom, which would
//   cut off the keyboard focus ring; the padding leaves room for it.
export function VideoList({ videos }: { videos: Video[] }) {
  if (videos.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="videos-title" className="flex flex-col gap-4">
      <h2 id="videos-title" className="text-2xl font-bold text-foreground">
        Videos
      </h2>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:p-0 lg:grid-cols-3">
        {videos.map((video) => (
          <li key={video.key} className="w-[80%] shrink-0 snap-start sm:w-auto">
            <VideoCard video={video} />
          </li>
        ))}
      </ul>
    </section>
  );
}
