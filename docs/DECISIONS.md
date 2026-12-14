# Decisions

A running log of technical choices: what was decided, why, and what else was considered. Entries are added as the work happens, not written afterwards.

The **AI corrections** section at the bottom lists cases where AI-generated suggestions were wrong and how that was caught.

---

## D-001: Keep the supplied `movies.json` untouched; exclude `data/` from Prettier

- **Context:** CI runs `pnpm format` (`prettier --check .`). The supplied `movies.json` isn't formatted the way Prettier wants, so the check failed as soon as the file was added.
- **Decision:** add `data/` to `.prettierignore`.
- **Why:** the file is input from the assignment, not code we write. Keeping it byte-for-byte as delivered makes it easy to compare with the original, and avoids a large diff of whitespace-only changes.
- **Considered:** running `prettier --write` on it. That works too, but it changes a file we don't own for no functional gain.

## D-002: Rename the default branch to `main`

- **Context:** `git init` created `master`, but `.github/workflows` only runs on pushes to `main`.
- **Decision:** `git branch -M main` before the first commit, so CI runs on GitHub.

## D-003: Planned: native `<dialog>` for the trailer pop-up

- **Why:** `showModal()` gives Esc-to-close, a focus trap, and an inert background (the page behind can't be clicked or reached with Tab) without extra code or a library. We only add returning focus to the button that opened it, and stopping the video on close.
- **Considered:** a custom `div role="dialog"` with a hand-written focus trap. That's more code and more ways to get accessibility wrong.

## D-004: Planned: native `<details>`/`<summary>` for Cast, Crew and Details

- **Why:** the design shows several sections open at the same time, so these are independent toggles, not an accordion where opening one closes the others. `<details>` gives keyboard support and the expanded/collapsed state to screen readers by default, and works without JavaScript.
- **Considered:** `<button aria-expanded>` + a panel. This gives full control over animation, but means more code that has to stay in sync. Animation can be added to `<details>` progressively with CSS.

## D-005: The page fetches through our own API route, as the brief asks, even though Next.js advises against it

- **Context:** the Next.js 16 docs (`backend-for-frontend.md`, "Caveats") say: _"Fetch data in Server Components directly from its source, not via Route Handlers."_ The reasons: an extra HTTP round trip, and pages that are prerendered at build time fail because no server is running then.
- **Decision:** follow the brief ("make the app fetch its data from that route"). `lib/api.ts` keeps its existing `apiFetch` + `NEXT_PUBLIC_API_BASE_URL` design; only the base URL (`http://localhost:3000/api`) and paths change. That is the smallest change to the existing code. I did rename `getTrendingMovies` to `getMovies`: our data has no "trending" concept, so the old name described something the function no longer does.
- **Consequence:** pages that fetch must render per request. The home page already has `dynamic = "force-dynamic"`; the detail page will be dynamic too (it reads `params`, and we don't use `generateStaticParams`).
- **In a real project:** server components would call `lib/movies.ts` directly, and the API route would only exist for clients outside this app (a mobile app, a partner, client-side fetching).

## D-006: Data lives in `lib/movies.ts`; route handlers stay thin

- **Why:** the route handlers only translate HTTP (status codes, JSON). Finding movies lives in one module that the tests can call directly, and that could be swapped for a database later without touching the routes.
- **JSON is imported, not read with `fs`:** it's bundled with the server code, so there are no file-path issues once deployed. `const movies: MovieDetail[] = moviesJson` makes `tsc` check the whole file against the type, so data/type drift fails `pnpm typecheck`.

## D-007: List endpoint returns summaries; detail endpoint returns everything

- `GET /api/movies` returns only the 7 fields `MovieCard` uses (the existing `Movie` type). Cast, crew and videos are only needed on the detail page, so the list doesn't send them. That's the same split TMDB's API makes.
- `MovieDetail extends Movie` in `types/movie.ts`, so the existing `Movie` type and `MovieCard` didn't have to change.

## D-008: Unknown and malformed ids both return 404

- Ids must be plain positive integers (`/^[1-9]\d*$/`). `abc`, `1.5`, `-105`, `0105` and an empty id get a 404 with a JSON `{ error }` body instead of being passed to `Number()`. Without this check, `Number("")` is `0` and `Number("1e2")` is `100`, so odd URLs could match a real movie.
- **Considered:** 400 for malformed ids. That's more precise for an API, but for the person visiting `/movies/abc` the answer is the same, "this movie doesn't exist", and one status keeps `getMovie()` simple.
- `getMovie()` turns a 404 into `null` (so the page can call `notFound()`); every other error still throws and reaches the error boundary. A missing movie and a broken API are different situations and should look different to the user.

## D-009: Route context typed by hand instead of the `RouteContext` helper

- The Next.js 16 docs suggest `ctx: RouteContext<'/users/[id]'>`, but that global type only exists after `next dev`/`next build`/`next typegen` has generated route types into `.next/`. CI runs `pnpm typecheck` on a fresh checkout without `.next/`, so it would fail there even though it works locally. `{ params: Promise<{ id: string }> }` has the same meaning and works everywhere.

---

## Environment notes

- `pnpm` isn't installed globally on this machine; it runs through Corepack (`corepack pnpm …`), which ships with Node.
- `pnpm install` warns that `jsdom@30` wants Node `^24.15`; local Node is `24.14.1`. Tests still pass; CI uses Node 22 from `.nvmrc`.

---

## AI corrections

_Cases where the AI assistant's suggestion was wrong, and how it was caught._

- The AI committed without being asked, and I caught it because I insist on reviewing everything before it goes in.
