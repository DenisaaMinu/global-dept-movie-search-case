import Link from "next/link";

import { ArrowLeftIcon } from "~/components/Icons";

// The bar at the top of the detail page: site name + a link back to the overview.
//
// On mobile the design shortens it to "Back"; hiding the rest with `hidden`
// (display: none) also hides it from screen readers, so they hear the same
// short label the screen shows.
//
// It's a real link to "/", not router.back(): it also works when someone opens
// a movie page directly (from a shared link, with no history to go back to).
//
// Sticky: it stays at the top while you scroll, so "Back" is always in reach.
// - bg-background/90 + backdrop-blur: content scrolling underneath doesn't show through.
// - z-10: stays above the page content.
// - data-sticky-header: globals.css uses it to add scroll-padding-top, so when
//   a keyboard user tabs to something, it isn't hidden behind this bar.
export function SiteHeader() {
  return (
    <header
      data-sticky-header
      className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:py-5">
        <Link
          href="/"
          className="text-lg font-bold text-foreground focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
        >
          Movie Search Case
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-medium text-brand-400 hover:text-brand-100 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
        >
          <ArrowLeftIcon className="size-4" />
          <span>
            Back<span className="hidden sm:inline"> to all movies</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
