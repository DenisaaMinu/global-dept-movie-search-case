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
  - **Re-checked in step 7:** the dev server later logged *two* calls per page view (dev mode can render more than once). A production build (`next build` + `next start`, with a temporary log line in the route handler, removed afterwards) showed one call per page view, so the claim holds where it matters.

## D-019: Sticky header on the detail page

- **Why:** the design is a still image, so it doesn't say. The detail page is long (top part, videos, cast/crew/details), and "Back" is the main way out, so keeping it in reach beats scrolling back up.
- **How:** `sticky top-0 z-10` with a slightly see-through, blurred background (`bg-background/90 backdrop-blur`), so content scrolling underneath doesn't show through. Slightly less padding on mobile, where screen height is scarce.
- **Accessibility catch:** when a keyboard user tabs, the browser scrolls the focused element into view, and with a sticky bar it can end up hidden behind it (WCAG 2.2, 2.4.11 "Focus Not Obscured"). `scroll-padding-top: 5rem` tells the browser to keep scrolled-to elements below the bar. It only applies on pages that have the header (`html:has([data-sticky-header])`), so the home page isn't affected.

## D-020: Trailer pop-up: native `<dialog>` + React context

- **Built on `<dialog>` + `showModal()`** (see D-003). The browser handles Esc, keeping Tab inside the pop-up, and making the page behind unreachable. We added:
  - **Focus on open:** the close button, set explicitly after `showModal()`. Browsers differ in what they focus by default, and React's `autoFocus` runs while the dialog is still hidden, so it doesn't work here.
  - **Focus on close:** back to the button that opened it. Keyboard and screen reader users continue where they were. The button passes itself in (`openVideo(video, event.currentTarget)`); my first version read `document.activeElement` instead, which breaks in Safari and Firefox on Mac, where clicking a button doesn't focus it (see AI corrections).
  - **Click outside closes:** a click whose target is the `<dialog>` itself is a click on the dark backdrop, but only if the press also *started* there (`onPointerDown`). Otherwise pressing inside the box to select the video title and releasing outside it closed the pop-up: the browser sends that click to the element that contains both points, which is the `<dialog>`. Found later, see AI corrections.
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

## D-023: More information (Cast, Crew, Details)

- **Native `<details>`/`<summary>`** (D-004), not a custom accordion: keyboard (Enter/Space), "expanded/collapsed" for screen readers and click handling come from the browser, with zero JavaScript. Each section opens on its own; the mobile design shows Crew and Details open at the same time. The default triangle is hidden and replaced by a chevron that flips when open.
- **Cast starts open**, Crew and Details closed: as in the desktop design.
- **Crew grouped by job** in `lib/crew.ts` (`groupCrewByJob`): jobs keep the order they first appear in; a person is listed once per job; the label becomes plural with more than one person ("Writers"), except "Music", where "Musics" would be wrong (Top Gun: Maverick has three composers).
- **Details formatting** like the design: "1 March 2024", "165 minutes", "$190,000,000". Dates are formatted in UTC: `new Date("2024-03-14")` is midnight UTC, so in a time zone behind UTC (New York) plain formatting shows the *day before*. Checked: in New York time, without the fix, Home Alone's release date showed as 15 instead of 16 November 1990. The test switches to New York time to prove it.
- **Label/value rows are a `<dl>`**, like the meta row (D-014).
- **Cast avatars** show initials ("Mara Lind" gives "ML", "Zendaya" gives "Z"); they're `aria-hidden`, since the name is right next to them.
- **Missing data:** an empty cast or crew (Elf) leaves that section out, instead of a section that opens onto nothing. Detail rows with a null value (Home Alone's runtime and age rating) are left out.
- **Found in the pre-push review:**
  - `display: flex` directly on `<summary>` isn't supported in older Safari, so the flex layout moved to an inner `<span>`.
  - `formatDate` threw `RangeError: Invalid time value` on a malformed date, which would crash the whole page. It now shows the raw text instead.
  - The time zone test restored `process.env.TZ = original`, but when `original` is `undefined`, Node stores the *string* `"undefined"`, which could leak a broken time zone into later tests. It now deletes the variable instead.

## D-024: Not-found pages, and a real 404 status (the root `loading.tsx` problem)

- **The problem (known since step 3):** the existing `app/loading.tsx` applied to *every* route. On `/movies/[id]` that meant (a) the home page's grid skeleton showed while a movie loaded, and (b) an unknown id returned HTTP **200** instead of 404: the skeleton starts the streamed response, and a status code can't change once streaming has started (Next.js docs: `loading.md`, "Status codes"). Next.js does add `noindex`, but a 200 for a missing page is still a "soft 404" for crawlers, link checkers and analytics.
- **Fix: a route group.** `app/page.tsx` and `app/loading.tsx` moved to `app/(home)/`. A folder in brackets doesn't change the URL (`/` is still `/`), but `loading.tsx` now only wraps the home page. The detail page has no loading boundary above it, so `notFound()` runs before anything is sent and the status can be 404.
- **Checked with `curl`, in dev and in a production build:**

  | URL | Before | After |
  | --- | --- | --- |
  | `/movies/105` | 200 | 200 |
  | `/movies/999`, `/movies/abc` | 200 (soft 404) | **404** |
  | `/does-not-exist` | 404 (Next's default page) | 404 (our page) |

- **Two not-found pages, one component (`components/NotFound`):** `app/movies/[id]/not-found.tsx` says "Movie not found" (from `notFound()` in the page); `app/not-found.tsx` says "Page not found" (any URL the app doesn't have). Both keep the `SiteHeader`, have an `<h1>`, and one clear next step: a "Browse all movies" link to `/` (a link, not a button: it goes to another URL). `generateMetadata` sets the tab title to "Movie not found | Movie Search Case"; like the page itself (see the trade-off below), it arrives with the page data, not in the first HTML.
- **Trade-off I accepted:** for `/movies/999` the server sends the 404 with an empty HTML shell, and the browser draws the not-found page from the data that comes with it. This is Next.js's own recovery path when `notFound()` happens before anything is streamed (read in `next/dist/server/app-render/app-render.js`). Without JavaScript you'd see a blank page. Before the fix it was no better: checked by moving the files back for a moment, the old HTML had the grid skeleton and the right `<title>`, but the not-found content was also only drawn in the browser, behind a 200.
- **Loading feedback without `loading.tsx`: `useLinkStatus`.** Without a loading boundary, clicking a card keeps the home page on screen until the movie is ready, which can feel like nothing happened. `MovieCard` now has a `LinkPendingBar`: a thin bar along the top of the card while its link is pending. This is the case the Next.js docs name for `useLinkStatus`: "the destination route is dynamic and doesn't include a `loading.js` file". It's always rendered and only its opacity changes (no layout shift), it's `aria-hidden` (screen readers hear the new page title when it arrives), and it doesn't pulse with `prefers-reduced-motion`.
- **Considered:**
  - *A detail-page `loading.tsx`*: a nicer skeleton, but it brings the soft 404 straight back.
  - *Checking the id in `proxy.ts`* (the Next.js docs' suggestion for a 404 status with streaming): it would keep a skeleton *and* a real 404, but a rewrite can only reach the generic root not-found page, not the movie one, and it adds a second place that knows which movies exist. Too much for this data size: the API answers in milliseconds.

## D-025: 1440px maximum width, no "0.0/10" rating, one way to get the year

Found in a review of the whole codebase, after step 7.

- **The backdrop was wider than 1440px.** The brief says nothing may be wider than the design's 1440px. The text and poster already stayed within `max-w-6xl` (1152px; the design's content is about 1200px), but the backdrop behind them stretched with the screen. Now the top part is capped with `max-w-page`, a new theme value in `globals.css` (`--container-page: 90rem`), so the 1440px is written down once with its reason, instead of a bare `max-w-[1440px]`.
  - On screens wider than 1440px the backdrop would then end in a hard vertical line on the right. An extra gradient fades that edge out, only from 1440px up (`min-[1440px]:block`); below that, the image already ends at the edge of the screen.
  - Checked in the production build's CSS that Tailwind generates `.max-w-page{max-width:var(--container-page)}` and the 1440px rule.
- **A rating of 0 is shown as no rating.** The data says `voteAverage` is "0 to 10". TMDB, where this data comes from, uses 0 for a movie nobody has voted on yet, so "0.0/10" (or "★ 0.0" on a card) would tell users the opposite of the truth. `formatRating()` in `lib/format.ts` returns `null` for 0, and the card, the mobile rating and the meta row leave the rating out, the same as any other missing value (D-015). No movie in the data has 0, so the tests give one a 0 on purpose.
  - **Side fix:** if *every* meta value were missing, `MetaRow` rendered an empty `<dl>`. It now renders nothing.
- **`MovieCard` uses the same helpers as the detail page** (`getYear`, `formatRating`) instead of its own `slice(0, 4)` and `toFixed(1)`. Two copies of the same rule can drift apart; now the home page and the detail page always show a movie's year and rating the same way.

## D-026: Home page header matches the design

- **Found by comparing the page with `desktop-home.png`:** the design has the title and the search bar on one line on desktop, and stacked on mobile. The existing code stacked them at every width.
- **Fix:** the header becomes a row from `md` (768px) up; the title is `font-bold` like the design (it was `font-semibold`).
- **Why `md` and not `sm`:** measured in the design (scaled to its 1440px width), the title is about 224px and the search form about 450px. At `sm` (640px, 608px of room after padding) they don't fit side by side; at 768px they do. Tablet is our own choice (no design), and the stacked layout is fine there.
- **Search width unchanged:** the form's existing `max-w-md` (448px) already matches the design's ~450px.
- **Search itself is still not wired up:** this brief doesn't ask for it (it belongs to the repository's original README, which was written for another assignment). See "What I skipped" in the README.

---

## Environment notes

- At first `pnpm` wasn't installed globally on this machine; it ran through Corepack (`corepack pnpm …`), which ships with Node.
- At some point `corepack pnpm` started failing on Windows (`spawnSync … pnpm-native.exe UNKNOWN`). The same checks ran fine directly: `node_modules/.bin/eslint .`, `tsc --noEmit`, `vitest run`, `prettier --check .`.
- **Fixed in step 7:** installed pnpm with `npm install -g pnpm@12.29.0`, the same version CI pins (D-021). npm puts it in the user folder (`AppData\Roaming\npm`), which is already on PATH, so it needs no admin rights (unlike `corepack enable`). `pnpm lint && pnpm typecheck && pnpm test` now runs as the brief describes.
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

- Before pushing step 6, I asked for another review. It found that a malformed date would crash the page, and that its own time zone test could leave TZ set to the string "undefined" for later tests. Both were verified by running them, not just reasoning about them.

- The AI's "click outside closes the pop-up" code had a bug that it missed in every earlier review, including the one that found the three video-list bugs above: pressing inside the box (for example, to select the video title) and releasing the mouse outside it closed the pop-up. The browser sends that click to the `<dialog>`, because it contains both points, and the code only checked where the click landed. Its test only ever simulated a click straight on the `<dialog>`, so it passed. It came up when I asked for a review of the whole codebase. Fixed by remembering where the press started (D-020). The new test fails without the fix: checked by switching the fix off and running it.

- The AI's loading bar on the movie cards (D-024) flickered on *every* card, all the time. I noticed it while looking at the home page. The bar was meant to be invisible (`opacity-0`) until a card is clicked, but it also always had Tailwind's `animate-pulse`, and a CSS animation that changes opacity overrides the `opacity-0` class: every bar pulsed between 0 and 50%. The AI had tested the bar's code, but never looked at the home page *before* a click. Fixed by only adding the pulse while the link is pending; checked in headless Chrome that all 10 bars now stay at opacity 0 until clicked.