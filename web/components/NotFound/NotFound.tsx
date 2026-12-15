import Link from "next/link";

import { SiteHeader } from "~/components/SiteHeader";

export interface NotFoundProps {
  title: string;
  message: string;
}

// The content of a "not found" page, shared by app/not-found.tsx (any unknown
// URL) and app/movies/[id]/not-found.tsx (a movie id that doesn't exist).
//
// - The same SiteHeader as the detail page, so the user still knows where they
//   are and has the usual way back.
// - One clear next step: a link back to all movies, styled as a button so it
//   stands out. It's a <Link>, not a <button>, because it goes to another URL.
export function NotFound({ title, message }: NotFoundProps) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-16 sm:py-24">
        <p className="text-sm font-semibold text-brand-400">404</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-xl text-muted">{message}</p>
        <Link
          href="/"
          className="mt-2 rounded-md bg-brand-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          Browse all movies
        </Link>
      </main>
    </>
  );
}
