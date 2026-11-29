# Phase 6: Verification (for the work done so far)

Checked on 2026-11-29 against branch `redesign/structure`. The visual parts that wait for the Phase 2 research are excluded and listed at the end.

- [x] **Functionality:** `tests/ui-test.mjs` passes at 390×844, 844×390 and 1440×900. That covers all 10 sections, cards and tables, contents-bar jump and Collapse/Expand all, the term margin note (levels, origin, bottom sheet, Close, Esc), Your notes, the highlight-to-ask bar, Trail, Notebook, no sideways scrolling and no page errors. `tests/server-test.sh` passes 26/26, and `tests/browser-test.mjs` passes on the rebuilt Mac app. `python3 build/build.py` still applies every patch.
- [x] **Step 1 tokens:** screenshots are pixel-identical to the baseline at every viewport, light and dark.
- [x] **Screenshots:** `screenshots/before/` and `screenshots/after/` have the same names. Notes on each pair:
  - `reader-top-desktop`: the text column narrows from about 690px to 516px (about 62 characters per line). Glosses appear in a 200px gutter, lined up with their terms. The title and authors keep the full width.
  - `reader-top-tablet-portrait` and `reader-top-phone-landscape`: lines that used to run to about 90 characters now sit at about 60–64, with glosses in the margin. The side space is used instead of wasted.
  - `reader-top-phone-portrait`: same text, plus small red number chips after first-use terms.
  - `sidenote-phone-portrait` (new): the note opens below its line in a tinted box.
  - `reader-results-*`: the bullet list is replaced by five numbered finding cards.
  - `margin-note-*`, `notebook-*`, `trail-*`: unchanged, apart from the slightly narrower desktop panel.
  - `*-dark`: the new elements use only existing colour tokens and read correctly in dark mode.
- [x] **Matches the brief (§4 table):** column and text measure at each width, checked by script.

  | Width | Column | Text | Notes |
  |---|---|---|---|
  | 360 | 324px | 324px | inline |
  | 700 | 630px | 578px | inline |
  | 1024 | 570px | 570px | inline (panel open) |
  | 1280 | 760px | 532px | margin |
  | 1440 | 744px | 516px | margin |
  | 1920 | 744px | 516px | margin |

  There's no sideways overflow at any width.
- [x] **Notes in portrait:** they open and close with tap, `aria-expanded` changes, the tap area is at least 44×44px, and the same notes sit in the margin at 844×390 and 1440×900.
- [x] **Accessibility:** the sidenote marker is a focusable `<button>` with a visible focus ring and an `aria-label`. Each note has `role=note` and is connected through `aria-controls`. No information depends on hover. New text uses existing contrast-checked tokens (ink about 15:1, mute about 6:1).
- [x] **Performance:** one font family added (IBM Plex Mono, 2 weights), loaded with `display=swap`. Three families in total, which is within the plan's limit. No new scripts. The sidenote layout script only runs on resize.
- [ ] **Look and feel compared with the references:** waiting for the Phase 2 research.
- [ ] **Fresh review by a separate reviewer:** to run after the visual pass.
- [ ] **Hand checks on the Mac** (real arXiv link, PDF upload, Dive in, concept note, Back up / Restore): the redesign doesn't touch their logic, but they're worth one manual pass after `./mac/install.sh --update`.
