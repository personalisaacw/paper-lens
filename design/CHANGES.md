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
