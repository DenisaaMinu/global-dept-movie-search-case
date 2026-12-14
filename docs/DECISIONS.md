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

---

## Environment notes

- `pnpm` isn't installed globally on this machine; it runs through Corepack (`corepack pnpm …`), which ships with Node.
- `pnpm install` warns that `jsdom@30` wants Node `^24.15`; local Node is `24.14.1`. Tests still pass; CI uses Node 22 from `.nvmrc`.

---

## AI corrections

_Cases where the AI assistant's suggestion was wrong, and how it was caught._

(none yet)
