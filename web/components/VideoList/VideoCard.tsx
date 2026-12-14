"use client";

import { ImageWithFallback } from "~/components/ImageWithFallback";
import { PlayIcon } from "~/components/Icons";
import { useOpenVideo } from "~/components/TrailerDialog";
import type { Video } from "~/types/movie";

// One video in the "Videos" list: thumbnail, duration, name and type.
// The whole card is one <button>: it does something on this page (opens the
// pop-up), it doesn't go to another URL, so it's a button and not a link.
export function VideoCard({ video }: { video: Video }) {
  const openVideo = useOpenVideo();

  return (
    <button
      type="button"
      onClick={(event) => openVideo(video, event.currentTarget)}
      // A short, clear name for screen readers instead of everything inside
      // the card read out in a row. It starts with the visible name, so voice
      // control users can say "click Official Trailer".
      aria-label={`Play ${video.name} (${video.type}, ${video.duration})`}
      className="group flex w-full flex-col overflow-hidden rounded-lg border border-border bg-surface text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
    >
      <div className="relative aspect-video w-full bg-surface-hover">
        <ImageWithFallback
          src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
          alt=""
          fill
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 80vw"
          className="object-cover"
          // If the thumbnail fails, the dark box with the play button stays.
          fallback={null}
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-black/80 text-white transition-transform group-hover:scale-110">
            <PlayIcon className="ml-0.5 size-5" />
          </span>
        </span>
        <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
          {video.duration}
        </span>
      </div>
      <span className="flex flex-col gap-0.5 p-4">
        <span className="line-clamp-2 font-semibold text-foreground">
          {video.name}
        </span>
        <span className="text-sm text-muted">{video.type}</span>
      </span>
    </button>
  );
}
