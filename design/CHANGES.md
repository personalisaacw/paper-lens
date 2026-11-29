# Redesign log

A running record of what changed in the redesign, in order, and why. Plan: "Visual Research & Redesign Plan — Paper Digest Tool". The visual research (Phase 2) is being done separately by the owner. Until it comes in, every value that depends on it is a **provisional token** marked `TBD-PHASE2` in the CSS and in `03-brief.md`.

## Phase 1 — Audit (done)

- Added `design/01-audit.md`: the feature list, a map of which components only display content and which hold logic, the functionality checklist, and baseline observations.
- Added `design/capture.mjs`: screenshots at 390×844, 844×390, 820×1180 and 1440×900, light mode (plus dark mode at phone and desktop). It serves local copies of the fonts and MathJax when the CDNs can't be reached.
- Added `design/screenshots/before/` (quantised to 256 colours to keep the repo small).
- Added `tests/ui-test.mjs`: the reader checklist, automated at three viewports. Run it with `cd tests && npm install && node ui-test.mjs`. On the untouched app, every check of existing behaviour passes; only the checks written ahead for the new features fail.
