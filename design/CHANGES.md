# Redesign log

A running record of what changed in the redesign, in order, and why. Plan: "Visual Research & Redesign Plan — Paper Digest Tool". The visual research (Phase 2) is being done separately by the owner. Until it comes in, every value that depends on it is a **provisional token** marked `TBD-PHASE2` in the CSS and in `03-brief.md`.

## Phase 1 — Audit (done)

- Added `design/01-audit.md`: the feature list, a map of which components only display content and which hold logic, the functionality checklist, and baseline observations.
- Added `design/capture.mjs`: screenshots at 390×844, 844×390, 820×1180 and 1440×900, light mode (plus dark mode at phone and desktop). It serves local copies of the fonts and MathJax when the CDNs can't be reached.
- Added `design/screenshots/before/` (quantised to 256 colours to keep the repo small).
- Added `tests/ui-test.mjs`: the reader checklist, automated at three viewports. Run it with `cd tests && npm install && node ui-test.mjs`. On the untouched app, every check of existing behaviour passes; only the checks written ahead for the new features fail.

## Phase 3 + 4 — Brief (partial)

- Added `design/03-brief.md`. It decides which reference owns which part of the screen, sets out the token system, specs the new sidenote and finding card, and maps responsive behaviour across the four viewports. Everything that depends on the reference research is marked `TBD-PHASE2`, including the full alphaXiv analysis, with seven questions for the research to answer.
- Adapted the plan to Paper Lens. The app already has a margin-note panel (desktop) and a bottom sheet (phones) for term explanations and chats. That stays as the "deep dive". Tufte-style sidenotes are added as the "quick look": a one-line gloss of each term at its first use.

## Phase 5 — Build

### Step 1: Tokens (no visual change)

- New tokens in `:root`: `--serif --sans --mono`, the header-band greys, a type scale, a spacing scale, a radius scale, `--dur`, and layout widths. Provisional values are marked `TBD-PHASE2`.
- Replaced every hard-coded font stack (37 places), the band greys, and the radii 8/10/12/14/999px with tokens.
- Checked: screenshots at all viewports, light and dark, are **pixel-identical** to the baseline.

### Steps 2–5: Reading column, sidenotes, finding cards, phone-landscape fix

These steps were built together because they share the new reading-column container. All changes are in `artifact/index.html`, and `mac/public/index.html` was rebuilt from it.

- **Reading column container.** The paper column (`<div class="col">`) is now a CSS container. Sidenote placement switches on the column's own width (660px or more → notes in the margin), not on the screen width. This matters because the desktop margin-note panel takes up part of the screen.
- **Desktop panel** is now 320px wide (was 370px), with a 32px gap (was 40px). That leaves room for a 200px sidenote gutter while keeping the text at about 62 characters per line.
- **Page side padding** is capped at 72px (`clamp(16px,5vw,72px)`), so very wide screens don't squeeze the column. At 1920px the text was narrowing to about 56 characters per line.
- **Sidenotes (Tufte).** The first use of each glossary term in the breakdown gets a numbered gloss: the term in bold plus its "meaning in this paper".
  - *In the margin* (desktop, tablet portrait, phone landscape): 13.5px serif in the muted colour, with a superscript number. A small script (`snLayout`) nudges notes down so they never overlap, and re-runs whenever the article changes size (folding sections, fonts or maths loading, resizing).
  - *Narrow column* (phone portrait, and roughly 961–1060px wide with the panel open): a red number chip with a 44×44px tap area. Tapping opens the note directly below the line, in a tinted box with a red left rule. Tapping again closes it. `aria-expanded` and `aria-controls` are set, and the marker is a real `<button>`, so it works with the keyboard.
  - Each term is glossed once per paper. Not glossed: the title, headings, tables, glossary chips, the bridge box and badges.
  - Sidenote text is left out of `texText`, so it never leaks into highlight-to-ask quotes or context.
  - Tapping the highlighted term itself still opens the full margin note (levels, origin, Dive in). Nothing about that behaviour changed.
- **Finding cards (OWID).** Results now render as cards: "Finding *n* of *N*", then the finding as the headline (serif, 18.5px, regular weight, terms still tappable). When a finding names a figure, table or equation that's in the breakdown ("Table 2", "Eq. 1"), a "See Table 2 ↓" link opens and scrolls to that card. Equation and figure cards now have ids (`ref-table-2`, …) so the links can find them. The visual treatment (border, left rule, headline size) is provisional, `TBD-PHASE2`.
- **Phone held sideways:** the contents bar is no longer sticky when the screen is landscape and 500px or less tall. It used to cover about 14% of the screen.
- **Research signal:** the arXiv id in the paper header uses IBM Plex Mono, loaded with the other Google Fonts.
- **Tests:** `tests/ui-test.mjs` now passes fully at 390, 844×390 and 1440. The scroll check waits for smooth scrolling to finish. `server-test.sh` (26/26) and `browser-test.mjs` (Mac build, sign-in, adapter) still pass. The build.py patches all still match.
- **Not built, waiting for the research:** Step 6 (restyling the chrome to the alphaXiv look) and the final look of the cards and sidenotes. See `03-brief.md` §3a.
