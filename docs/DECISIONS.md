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

## D-010: Images: allow placehold.co in `remotePatterns`, use the URL as-is

- **The bug:** `MovieCard` built `https://image.tmdb.org/t/p/w342` + `posterPath`, but `posterPath` is now a full URL, which gave `https://image.tmdb.org/t/p/w342https://placehold.co/...`. And `next/image` only loads hosts listed in `next.config.ts`, which only had `image.tmdb.org`.
- **Fix:** use `posterPath` directly; replace the TMDB host with `placehold.co` (no unused hosts allowed).
- **No `search` key in the pattern:** the Next.js docs suggest pinning query strings, but every poster has a different `?text=...`, so that isn't possible here. `pathname: "/**"` + the exact hostname is as strict as this data allows.
- **Found while testing:** placehold.co is unreliable. Fetching all 18 images through the optimizer: 12 × 200, 5 × 502, 1 × 504, and the same URL works on a retry. The failures come from placehold.co itself (a direct request without Next.js also got a 502), not from our config. See D-013.

## D-013: `ImageWithFallback`: show a placeholder when an image fails to load

- **Context:** D-010. Real image servers fail too, so the UI should handle it instead of showing the browser's broken-image icon.
- **Decision:** a small client component wrapping `next/image`. On `onError` it swaps in a `fallback` (for cards: the same "No poster" placeholder used when the data has no poster). Reusable for the detail page poster, backdrop and YouTube thumbnails.
- **Gotcha handled:** the page is server-rendered, so an image can fail before React has hydrated and attached `onError`, and the event is missed. A ref callback checks `img.complete && img.naturalWidth === 0` (finished loading, but has no width means it failed) to catch that case.
- **Considered:** `unoptimized` (the browser loads straight from placehold.co). That removes one network hop, but images still fail, so it doesn't fix anything. Retrying failed images: more complexity than a placeholder image is worth.

## D-011: The whole card is clickable, but only the title is the link

- **Pattern:** the `<Link>` wraps only the title; a CSS `::after` layer (`after:absolute after:inset-0`) stretches its click area over the whole card.
- **Why not wrap the whole `<article>` in `<Link>`?** Then the link's accessible name becomes everything inside it ("Home Alone 1990 Rated 7.4 out of 10"), and a screen reader's links list gets long and noisy. Now it's just "Home Alone".
- **Focus:** the card gets the focus ring (`has-[a:focus-visible]:ring-2`), so keyboard users see the whole card highlighted, not just the title text.
- **Poster `alt=""`:** the title is already text right below the image; `alt={movie.title}` would make screen readers say the title twice.

## D-012: Rating: visually hidden text instead of `aria-label` on a `<span>`

- The existing code had `<span aria-label="Rated 7.4 out of 10">★ 7.4</span>`. `aria-label` isn't allowed on a plain `<span>` (it has no role), so many screen readers ignore it and read "star 7.4" or skip it.
- **Fix:** `<span aria-hidden="true">★ 7.4</span><span class="sr-only">Rated 7.4 out of 10</span>`. Sighted users see the star; screen readers read the words. The existing test (`getByText("★ 8.1")`) still passes unchanged.

---

## Environment notes

- `pnpm` isn't installed globally on this machine; it runs through Corepack (`corepack pnpm …`), which ships with Node.
- At some point `corepack pnpm` started failing on Windows (`spawnSync … pnpm-native.exe UNKNOWN`). The same checks run fine directly: `node_modules/.bin/eslint .`, `tsc --noEmit`, `vitest run`, `prettier --check .`.
- `pnpm install` warns that `jsdom@30` wants Node `^24.15`; local Node is `24.14.1`. Tests still pass; CI uses Node 22 from `.nvmrc`.

---

## AI corrections

_Cases where the AI assistant's suggestion was wrong, and how it was caught._

- The AI committed without being asked, and I caught it because I insist on reviewing everything before it goes in.
