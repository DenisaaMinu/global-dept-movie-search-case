"use client";

import { PlayIcon } from "~/components/Icons";
import type { Video } from "~/types/movie";

import { useOpenVideo } from "./TrailerDialog";

// The blue "Play trailer" button in the top part of the detail page.
// It's a small client component on its own, so MovieHero can stay a server component.
export function PlayTrailerButton({ video }: { video: Video }) {
  const openVideo = useOpenVideo();

  return (
    <button
      type="button"
      onClick={(event) => openVideo(video, event.currentTarget)}
      className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 md:w-auto"
    >
      <PlayIcon className="size-4" />
      Play trailer
    </button>
  );
}
