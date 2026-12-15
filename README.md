# The DEPT® movie database: movie detail page

My solution to the DEPT® frontend internship challenge: a movie detail page (`/movies/[id]`) connected to the existing home page, built on the existing Next.js 16 app in [`web/`](web/). The `.NET` API in `api/` isn't used.

- **[docs/DECISIONS.md](docs/DECISIONS.md)**: every technical decision, why I made it, and what else I considered. Written while working, not afterwards.
- **[docs/PLAN.md](docs/PLAN.md)**: the plan I started from, with time estimates, the design notes and the missing-data test matrix.

## Running it

Needs Node 22+ and pnpm.

```bash
cd web
cp .env.example .env.local
pnpm install
pnpm dev          # http://localhost:3000
```

The app fetches from its own API route at `http://localhost:3000/api` (set in `.env.local`). If `pnpm dev` starts on another port, change it there.

Checks (the same ones CI runs on every push): `pnpm lint && pnpm typecheck && pnpm test`, plus `pnpm format` and `pnpm build`.

## What I built

| Part | Where | Notes |
| --- | --- | --- |
| API route | `app/api/movies`, `app/api/movies/[id]` | Returns `data/movies.json`; list = short version, detail = everything; unknown or malformed ids get a 404 (D-005 to D-008) |
| Home page | `MovieCard`, `next.config.ts` | Images load (placehold.co allowed, full URLs used as-is); cards link to their movie (D-010, D-011) |
| Top part | `components/MovieHero` | Backdrop, poster, title, tagline, rating, year, runtime, age rating, genres, overview, "Play trailer" (D-014 to D-016) |
| Videos | `components/VideoList` | YouTube thumbnails; each card opens the pop-up (D-022) |
| More information | `components/MoreInfo` | Cast, Crew (grouped by job) and Details as native `<details>` sections (D-023) |
| Trailer pop-up | `components/TrailerDialog` | Native `<dialog>`: Esc, focus trap, focus goes back to the button that opened it (D-020) |
| Movie not found | `app/movies/[id]/not-found.tsx` | With a real 404 status (D-024) |

## What I prioritised, and why

1. **The required parts first, in the order of the brief.** Each part was finished, reviewed and pushed before the next one started, so there's always a working version.
2. **Working for every user, not just with a mouse.** Wherever the browser has a built-in element that already does the job, I used it instead of rebuilding it in JavaScript: `<dialog>` for the pop-up, `<details>` for the sections, real links and buttons. They come with keyboard and screen reader support that I'd otherwise have to rebuild and could get wrong.
3. **Missing data.** Every nullable field and empty list in the data has a planned result (D-015, D-023), tested with the real movies that miss it (Home Alone has no runtime, Elf has no cast, Paddington 2 has no videos…).
4. **Fixing what I found in the existing code** when it affected my work: broken image URLs, an `aria-label` screen readers ignore (D-012), and a CI workflow that had failed since the first commit (D-021).

## What I skipped, and why

- **Search:** the `SearchBar` TODO belongs to a different assignment (the repo's original README).
- **A loading skeleton for the detail page:** on purpose. A `loading.tsx` there would make unknown movies return HTTP 200 instead of 404. Instead, the clicked card shows a small loading bar (D-024).
- **Animations** (for example when the pop-up opens or a section expands), beyond the chevron that flips when a section opens and the card's loading bar: optional in the brief, and I didn't have time for them within the 8 hours. I put the required parts, accessibility and missing data first.

## How I tested

- **Automated: 78 tests** (Vitest + Testing Library) for the API route, the helper functions (crew grouping, date/money/runtime/rating formatting, which video "Play trailer" picks) and the components. Component tests use the real `movies.json`, so they cover the real missing-data cases. Tests find elements the way a screen reader does, by role and name (`getByRole("link", { name: … })`), so they also check accessibility.
- **Tests that prove a fix:** a bug found in review gets a test that would have caught it. For the pop-up bug, I switched the fix off once and checked that the new test then fails: a test that passes either way proves nothing.
- **CI:** GitHub Actions runs format, lint, typecheck, tests and a production build on every push.
- **By hand, in the browser:** things jsdom can't check:
  - **Keyboard only:** Tab through the detail page, open and close the Cast/Crew/Details sections with Enter and Space, open the pop-up, close it with Esc, and check that focus goes back to the button that opened it.
  - **Screen reader:** the page reads in a sensible order, the sections are announced as expanded/collapsed, and the pop-up is announced with the video's name.
  - **Widths:** 320px (nothing scrolls sideways), tablet, and desktop, compared with the designs.
  - **Missing data:** every movie in the test matrix in [PLAN.md](docs/PLAN.md) (no poster, no backdrop, no videos, no cast…).
- **HTTP status codes with `curl`,** in dev and in a production build: `/movies/105` → 200, `/movies/999` and `/movies/abc` → 404 (D-024).

## Using AI

I used an AI assistant (Claude Code) to write code, review it and look things up in the Next.js 16 docs. I read and reviewed every change before committing it myself. Two things it got wrong:

1. **Focus got lost after closing the pop-up, in Safari.** The AI remembered which button opened the pop-up by reading `document.activeElement`. In Safari and Firefox on Mac, clicking a button doesn't focus it, so focus had nowhere to return to. Its own test hid the bug by calling `.focus()` before clicking. I asked it to review its own mistakes; it now passes the clicked button in directly, and the test no longer calls `.focus()`, so it catches the bug.
2. **The pop-up closed while you were selecting text.** Pressing inside the pop-up (e.g. on the video title) and releasing outside it closed the pop-up, because the browser sends that click to the `<dialog>`. Several AI reviews missed it, because the test only simulated a click straight on the backdrop. It came up in a review of the whole codebase. It now only closes when the press also started outside the box, and the new test fails without the fix (checked by switching the fix off).

The full list, including invalid HTML it wrote and a CI fix that broke the next step, is under "AI corrections" in [DECISIONS.md](docs/DECISIONS.md#ai-corrections). What I learned from it: passing tests only prove what the tests check. Focus and layout problems need a review and a look in a real browser.

---

_The repository's original README (written for a different assignment) is in the git history._
