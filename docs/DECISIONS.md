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

## D-014: Detail page top part: structure and semantics

- **`<h1>` first in the HTML, tagline moved up visually.** The desktop design shows the tagline above the title. In the HTML the `<h1>` comes first, so screen readers start with the movie's name; CSS (`md:order-first`) moves the tagline up on desktop. On mobile the design already has the tagline below the title.
- **Meta row is a `<dl>`** (description list): each value has a label that only screen readers see, so "PG-13" is read as "Age rating: PG-13" instead of a bare code. Runtime is shown as "2h 8m" but read as "2 hours 8 minutes".
- **Dots only between values that are shown.** Missing values are left out, and the "·" is added in code (not CSS) only between visible items. On mobile the rating moves next to the poster, so the code also works out which item is first *on mobile* and hides its dot there. Without this, Home Alone (no runtime or age rating) would show "1990 ·" or a leading dot.
- **Genres are a `<ul>`** with `aria-label="Genres"`: a screen reader announces "Genres, list, 3 items".
- **Section labelled by its heading:** `<section aria-labelledby="movie-title">`.

## D-015: Missing data on the detail page

| Missing | What happens |
| --- | --- |
| `tagline` (Muppets, Paddington) | Not rendered (no empty `<p>`) |
| `runtime` / `certification` (Home Alone) | Left out of the meta row, dots adjust |
| `posterPath` (Back to the Future) | Same-size "No poster" box, so the layout doesn't change |
| `backdropPath` (Jurassic Park) | Mobile: a plain band stays so the poster still overlaps something; desktop: no background image |
| `videos` empty (Paddington) | No "Play trailer" button: a button that can't play anything is worse than none |
| image fails to load | `ImageWithFallback` (D-013) |

All of these are covered by `MovieHero.test.tsx`, using the real movies from `movies.json`.

## D-016: "Play trailer" plays the first video of type "Trailer"

- `pickTrailer()` in `lib/videos.ts`: the first `type === "Trailer"`, else the first video, else `null` (no button). It's a separate function so it can be tested without rendering anything.

## D-017: Back link: "Back to all movies" instead of the design's "Back to search results"

- This app has no search results: you always come from the home grid. A label that says where it really goes is clearer. On mobile it's shortened to "Back", as in the design.
- It's a real link to `/`, not `router.back()`: it also works when the page is opened from a shared link with no history.

## D-018: Smaller Next.js 16 points

- **`preload` instead of `priority`** on the poster and backdrop (visible right away, so worth loading early). `priority` is deprecated in Next.js 16.
- **`getMovie` is called twice** (in `generateMetadata` for the tab title, and in the page) **but fetched once.** Next.js memoizes identical `fetch` calls within one request. Checked in the dev server log: one `GET /api/movies/{id}` per page view.

## D-019: Sticky header on the detail page

- **Why:** the design is a still image, so it doesn't say. The detail page is long (top part, videos, cast/crew/details), and "Back" is the main way out, so keeping it in reach beats scrolling back up.
- **How:** `sticky top-0 z-10` with a slightly see-through, blurred background (`bg-background/90 backdrop-blur`), so content scrolling underneath doesn't show through. Slightly less padding on mobile, where screen height is scarce.
- **Accessibility catch:** when a keyboard user tabs, the browser scrolls the focused element into view, and with a sticky bar it can end up hidden behind it (WCAG 2.2, 2.4.11 "Focus Not Obscured"). `scroll-padding-top: 5rem` tells the browser to keep scrolled-to elements below the bar. It only applies on pages that have the header (`html:has([data-sticky-header])`), so the home page isn't affected.

## D-020: Trailer pop-up: native `<dialog>` + React context

- **Built on `<dialog>` + `showModal()`** (see D-003). The browser handles Esc, keeping Tab inside the pop-up, and making the page behind unreachable. We added:
  - **Focus on open:** the close button, set explicitly after `showModal()`. Browsers differ in what they focus by default, and React's `autoFocus` runs while the dialog is still hidden, so it doesn't work here.
  - **Focus on close:** back to the button that opened it. Keyboard and screen reader users continue where they were. The button passes itself in (`openVideo(video, event.currentTarget)`); my first version read `document.activeElement` instead, which breaks in Safari and Firefox on Mac, where clicking a button doesn't focus it (see AI corrections).
  - **Click outside closes:** a click whose target is the `<dialog>` itself is a click on the dark backdrop.
  - **Video stops on close:** the `<iframe>` is only rendered while a video is selected, so closing removes it.
  - **Page doesn't scroll behind it:** `html:has(dialog[open]) { overflow: hidden }`.
  - **Named for screen readers:** `aria-labelledby` points at the video name; the `<iframe>` has a `title`.
- **Known limitation:** after clicking *inside* the YouTube player, keyboard focus is in YouTube's iframe (a different website), and its key presses don't reach our page, so Esc may not close the pop-up then. The close button and clicking outside still work. Common to any embedded YouTube pop-up; not fixable from our side.
- **No sideways jump when opening:** `overflow: hidden` removes the scrollbar, which made the page shift on Windows; `scrollbar-gutter: stable` keeps its space while the pop-up is open.
- **One `onClose` handler for every way of closing** (button, Esc, backdrop): the native `close` event fires for all of them, so the clean-up lives in one place.
- **React context (`useOpenVideo`)** lets any component open the pop-up: the Play trailer button now, the video cards in step 5. Only the button and the provider are client components; `MovieHero` stays a server component.
- **Testing:** jsdom doesn't support `<dialog>`, so the test adds a minimal `showModal`/`close`. Esc and the focus trap are the browser's own behaviour and can't be tested in jsdom; they have to be checked by hand in a real browser.

## D-021: Fixed the CI workflow (it failed from the very first commit)

- **Found while reviewing:** every push, including the untouched original code, failed in GitHub Actions. `pnpm/action-setup@v4` stopped with "No pnpm version is specified", so install, format, lint, typecheck, test and build never ran for `web/`.
- **Fix:** `with: version: 12.29.0` on the action: the pnpm version the lockfile was verified with locally (`--frozen-lockfile`, "Lockfile is up to date").
- **First attempt failed:** I first put `"packageManager": "pnpm@12.29.0"` in `web/package.json`, so local and CI would read one field. CI then got past setup but failed at install with `ERR_PNPM_FROZEN_LOCKFILE_WITH_OUTDATED_LOCKFILE`: with that field set, pnpm 12 also wants to record it in the lockfile, and `--frozen-lockfile` forbids changing the lockfile. Updating the lockfile needs a working local pnpm, which this machine doesn't have (see Environment notes). So the version is pinned in the workflow instead, and `package.json` is back to the original.
- **Why touch `.github/` when the brief says to work in `web/`:** without it, none of the required checks ran on GitHub, and every commit shows a red ✗. It's a two-line config change, not a feature.
- **Also checked:** `next build` passes locally (it had never been run). The detail page renders on demand, so the build doesn't call our API.

## D-022: Videos list

- **Each card is one `<button>`** (it opens the pop-up on this page; it doesn't go to a URL). It calls the same `useOpenVideo()` as "Play trailer", so focus returns to the clicked card when the pop-up closes.
- **`aria-label="Play {name} ({type}, {duration})"`:** without it, a screen reader reads everything inside the button in DOM order ("2:14, Official Trailer, Trailer"). The label starts with the visible name, so voice control users can still say "click Official Trailer" (WCAG 2.5.3, Label in Name).
- **Layout:** mobile scrolls sideways with the next card peeking in, as in the mobile design (`snap-x` makes swipes stop on a card). Tablet (`sm`): 2-column grid, my own choice since there's no tablet design. Desktop (`lg`): 3 columns, as in the design. Keyboard users can Tab through the sideways row; the browser scrolls each focused card into view.
- **Two mobile bugs caught in review:** `overflow-x-auto` also clips vertically, which cut off the top of the focus ring (fixed with `pt-1`); and snapping ignored the row's side padding, so a swipe parked cards flush against the screen edge (fixed with `scroll-px-4`).
- **Missing data:** no videos (Paddington 2) means the whole section, heading included, is left out. A thumbnail that fails to load leaves the dark box with the play icon (`ImageWithFallback`, `fallback={null}`).
- **Thumbnails** come from `img.youtube.com/vi/{key}/hqdefault.jpg`; added to `remotePatterns`, limited to the `/vi/**` path.

## Known issue: unknown movie ids return HTTP 200 (soft 404). To fix in step 7

- `notFound()` shows the right page, but the status code is 200. The cause is the existing root `app/loading.tsx`: it applies to every route, so the response starts streaming before the page knows the movie is missing, and a status can't change once streaming has started (Next.js docs: `loading.md`, "Status codes"). Next.js adds `<meta name="robots" content="noindex">`, so search engines won't index it.
- The same root `loading.tsx` shows the home page's grid skeleton while a movie loads.

---

## Environment notes

- `pnpm` isn't installed globally on this machine; it runs through Corepack (`corepack pnpm …`), which ships with Node.
- At some point `corepack pnpm` started failing on Windows (`spawnSync … pnpm-native.exe UNKNOWN`). The same checks run fine directly: `node_modules/.bin/eslint .`, `tsc --noEmit`, `vitest run`, `prettier --check .`.
- `pnpm install` warns that `jsdom@30` wants Node `^24.15`; local Node is `24.14.1`. Tests still pass; CI uses Node 22 from `.nvmrc`.

---

## AI corrections

_Cases where the AI assistant's suggestion was wrong, and how it was caught._

- The AI committed without being asked, and I caught it because I insist on reviewing everything before it goes in.

- The AI placed the "·" separator outside the <dd> in the meta row, which is invalid HTML (a <div> inside a <dl> may only contain <dt> and <dd>). I caught it while reviewing the code line by line. My first fix put the dot after the value instead of before it; the old test only counted dots, so it didn't notice. Now the dot is first inside the <dd>, and the test checks its position.
- The AI saved the dialog's trigger with document.activeElement, which doesn't work in Safari, where clicking a button doesn't focus it. Its own test called .focus() before clicking, which hid the bug. I asked it to review its own mistakes; it found the issue, switched to passing event.currentTarget, and removed the .focus() from the test so the test now catches it.
- The AI's first CI fix (packageManager in package.json) got past setup but broke the install step. I caught it by checking the Actions tab instead of assuming the fix worked.

- Before pushing the videos list, I asked the AI to check carefully for hidden bugs instead of trusting that the passing tests meant it was finished. That review found three bugs in its own code that no test had caught, because they're visual and only happen in a real browser:
  - On mobile, the keyboard focus ring on the video cards was cut off at the top: the sideways scroll (overflow-x: auto) also clips vertically. Fixed with top padding.
  - On mobile, swiping parked the video cards flush against the screen edge instead of in line with the heading, because scroll snapping ignored the row's padding. Fixed with scroll-padding (scroll-px-4).
  - When the trailer pop-up opened, the page behind jumped sideways on Windows, because hiding the scrollbar made the page wider. Fixed with scrollbar-gutter: stable.
  
  The lesson for me: green tests only prove what the tests check. Layout and focus problems need a review and a look in the browser.