"use client";

import { useLinkStatus } from "next/link";

// A thin bar along the top of the card while its link is loading the detail
// page. The detail page has no loading.tsx on purpose (see DECISIONS.md, D-024),
// so without this a click would seem to do nothing until the page is ready.
//
// - Must be inside the <Link>: useLinkStatus reads the status of the nearest
//   parent link.
// - Always rendered, only its opacity changes, so the card never shifts.
// - `absolute` places it against the card (<article> is `relative`).
// - aria-hidden: it's purely visual; screen readers hear the new page's title
//   when it arrives (Next.js announces route changes).
export function LinkPendingBar() {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      // The pulse only runs while pending: an animation that changes opacity
      // overrides `opacity-0`, so a pulse that always ran made the hidden bar
      // flicker on every card.
      className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-brand-400 transition-opacity ${pending ? "opacity-100 motion-safe:animate-pulse" : "opacity-0"}`}
    />
  );
}
