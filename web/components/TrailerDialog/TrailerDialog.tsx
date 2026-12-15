"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { CloseIcon } from "~/components/Icons";
import type { Video } from "~/types/movie";

// Opens the pop-up with this video. `trigger` is the button that was clicked:
// focus goes back to it when the pop-up closes.
type OpenVideo = (video: Video, trigger: HTMLElement) => void;

// Any component inside <TrailerDialogProvider> can open the pop-up with
// useOpenVideo()(video, event.currentTarget): the "Play trailer" button and
// every video card.
const OpenVideoContext = createContext<OpenVideo>(() => {});

export function useOpenVideo() {
  return useContext(OpenVideoContext);
}

interface TrailerDialogProviderProps {
  /** Shown under the video name: "Home Alone · Trailer". */
  movieTitle: string;
  children: ReactNode;
}

// The trailer pop-up, built on the native <dialog> element.
// showModal() gives us for free:
// - Esc closes it
// - focus moves into it, and Tab stays inside it
// - the page behind can't be clicked or reached (and screen readers ignore it)
// We add: closing by clicking outside, sending focus back to the button that
// opened it, and stopping the video when it closes.
export function TrailerDialogProvider({
  movieTitle,
  children,
}: TrailerDialogProviderProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The button that opened the dialog, so focus can go back to it on close.
  const triggerRef = useRef<HTMLElement | null>(null);
  const [video, setVideo] = useState<Video | null>(null);

  // The clicked button is passed in, instead of reading document.activeElement:
  // Safari (and Firefox on Mac) don't focus a button when you click it, so
  // activeElement would just be <body> and focus would get lost on close.
  const openVideo = useCallback<OpenVideo>((nextVideo, trigger) => {
    triggerRef.current = trigger;
    setVideo(nextVideo);
  }, []);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // Whether the current mouse/touch press started on the dark area outside
  // the box. See the onClick on <dialog> below for why this is needed.
  const pressStartedOutsideRef = useRef(false);

  // Open the dialog once React has rendered the video into it, then put focus
  // on the close button: Enter/Space closes straight away, and focus doesn't
  // land inside the YouTube player. (Browsers differ in what showModal()
  // focuses by default, so we do it ourselves.)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (video && dialog && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }
  }, [video]);

  // Runs however it was closed: close button, Esc, or clicking outside.
  function handleClose() {
    // Removing the video also removes the <iframe>, which stops playback.
    setVideo(null);
    triggerRef.current?.focus();
  }

  return (
    <OpenVideoContext.Provider value={openVideo}>
      {children}

      <dialog
        ref={dialogRef}
        aria-labelledby="trailer-title"
        onClose={handleClose}
        // A click on the dark area around the box lands on the <dialog> itself
        // (the content inside covers the box), so that means "close".
        // But only if the press also STARTED there: when you press inside the
        // box (e.g. to select the video title) and release outside it, the
        // browser fires the click on the element that contains both points,
        // which is the <dialog>. Without this check that would close it.
        onPointerDown={(event) => {
          pressStartedOutsideRef.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (
            pressStartedOutsideRef.current &&
            event.target === event.currentTarget
          ) {
            event.currentTarget.close();
          }
          pressStartedOutsideRef.current = false;
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/80"
      >
        {video && (
          <div>
            <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 id="trailer-title" className="text-lg font-bold sm:text-xl">
                  {video.name}
                </h2>
                <p className="text-sm text-muted">
                  {movieTitle} · {video.type}
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close trailer"
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
              >
                <CloseIcon className="size-5" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                // title: screen readers announce the frame by this name.
                title={`${video.name} (YouTube video)`}
                src={`https://www.youtube.com/embed/${video.key}?autoplay=1`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            </div>
          </div>
        )}
      </dialog>
    </OpenVideoContext.Provider>
  );
}
