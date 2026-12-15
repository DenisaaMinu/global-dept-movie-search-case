# Plan

Working plan for the DEPT® frontend challenge: build the movie detail page and connect it to the existing home page. Time budget: 8 hours. Decisions and their reasoning are logged in [DECISIONS.md](./DECISIONS.md).

## Starting point (what the existing code does)

- `lib/api.ts` fetches from `NEXT_PUBLIC_API_BASE_URL` (the .NET API), which isn't running, so the home page shows its error screen.
- `MovieCard` prefixes `posterPath` with `https://image.tmdb.org/t/p/w342`, but the new data contains full `placehold.co` URLs. `next.config.ts` only allows `image.tmdb.org`.
- `types/movie.ts` describes 7 of the 18 fields in `movies.json`.
- Cards aren't links, and no `/movies/[id]` route exists.
- Next.js 16 has breaking changes compared with older versions (see `web/AGENTS.md`). The bundled docs in `node_modules/next/dist/docs/` are the source of truth, not memory.
- Baseline: `lint`, `typecheck` and `test` pass. `format` failed only on the supplied `movies.json` (see D-001).

## Data edge cases (used as the manual test matrix)

| Movie | id | What's missing |
| --- | --- | --- |
| Home Alone | 771 | `runtime`, `certification` are null |
| Elf | 10719 | `cast` and `crew` are empty |
| The Muppet Christmas Carol | 10437 | `tagline` is null |
| Back to the Future | 105 | `posterPath` is null |
| Jurassic Park | 329 | `backdropPath` is null |
| Paddington 2 | 346648 | `tagline` is null, `videos` is empty (no trailer) |
| Top Gun: Maverick | 361743 | complete; most crew (3 writers, 3 music) |
| (unknown id) | e.g. 1, abc | should show the not-found page |

## Design notes (from `docs/design/`)

- **Header:** "Movie Search Case" + "← Back to search results" (desktop) / "← Back" (mobile), bottom border.
- **Top part:** desktop has the poster on the left and text on the right; tagline appears above the title. Mobile has a backdrop band with the poster overlapping it, the rating next to the poster, and a full-width Play trailer button.
- **Meta row:** `★ 7.6/10 · 2024 · 2h 8m · [12]`. Runtime shown as hours and minutes; age rating in an outlined badge; separators only between values that exist.
- **Genres:** rounded pills.
- **Videos:** 3-column grid on desktop; horizontal scroll with the next card peeking in on mobile. Duration badge on the thumbnail; name and type below.
- **More information:** independent expandable sections (several can be open at once).
  - Cast: 2-column grid with initials avatars, "as {character}".
  - Crew: rows grouped by job, with the label made plural when there's more than one person ("Writers: Freya Holm, Daniel Ruiz").
  - Details: release date ("14 March 2024"), runtime ("128 minutes"), original language, age rating, budget and box office (`$18,000,000`).
- **Trailer pop-up:** title + "{movie} · {type}" subtitle, round close button, 16:9 embed.
- **Layout:** max 1440px wide, must work at 320px; tablet layout is our own choice.

## Steps

| # | Step | Est. | Status |
| --- | --- | --- | --- |
| 0 | Setup: data, env, design references, plan, decision log | 0.5h | done |
| 1 | API route: `GET /api/movies` and `GET /api/movies/[id]` (404 for unknown ids); point `lib/api.ts` at it; add `getMovie(id)` | 1h | done |
| 2 | Home page: fix image loading (config + full URLs), make cards links, extend types | 0.5h | done |
| 3 | Detail page top part, with a fallback for every nullable field | 1.5h | done |
| 4 | Trailer pop-up (native `<dialog>`): Esc, focus trap, focus returns to the trigger | 1h | done |
| 5 | Videos list (buttons that open the pop-up) | 0.5h | done |
| 6 | Cast / Crew / Details expandable sections; crew grouping as a tested function | 1h | done |
| 7 | Not-found page; loading and error states for the detail route. **Known issues from step 3:** the root `app/loading.tsx` also applies to `/movies/[id]`, so (a) unknown ids return HTTP 200 instead of 404 (a soft 404; `noindex` is set) and (b) the home grid skeleton flashes while a movie loads | 0.5h | done |
| 8 | Responsive pass (320 / tablet / 1440), animations with `prefers-reduced-motion` | 0.5h | responsive done; animations skipped (no time) |
| 9 | Tests: API route, crew grouping, formatters, pop-up behaviour, missing-data rendering | 0.5h | done |
| 10 | README: priorities, skipped items, how it was tested, AI corrections | 0.5h | done |

## Out of scope (on purpose)

- **Search:** the existing `SearchBar` TODO belongs to a different assignment.
- **`api/` (.NET):** not used in this challenge.
- **New UI libraries:** not allowed by the brief, and not needed.
