# Phase 1: Audit of the current app

Audited at commit `0340462` on 2026-11-29, before any redesign changes. Baseline screenshots are in `screenshots/before/`. They were taken with `design/capture.mjs` and show the built-in sample paper (*Attention Is All You Need*) at the four viewports.

## How the app is built

- **One file:** `artifact/index.html` holds all the HTML, CSS and JS. `build/build.py` patches it into `mac/public/index.html` for the Mac server. All UI changes go into the artifact, and then the build has to be run again.
- **Styling:** one inline `<style>` block (about 200 lines of compact CSS). There's no framework and no CSS modules.
- **Existing tokens:** colour custom properties use `light-dark()`, so dark mode follows the system automatically, with optional `data-theme` overrides. The properties are `--bg --ink --mute --line --card --red --hl --band --bandink --ok`.
- **Not yet tokens:** font stacks (repeated about 40 times), border radii (6/8/10/12/14/18/999px), spacing values, and the header band's greys (`#b9bcc2`, `#c9ccd1`, `#d6d8dc`, `#444851`).
- **Fonts:** Source Serif 4 (reading text and headings) and IBM Plex Sans (UI), both loaded from Google Fonts with `display=swap`. There's no monospace font.
- **Breakpoints:**
  - `max-width: 960px`: the margin column becomes a bottom sheet.
  - `max-width: 600px`: smaller table text, and the brand tagline is hidden.
  - `min-width: 961px`: the contents bar is aligned to the column.
- **Reading column:** `article` uses 17px serif with `p` capped at 68ch. On desktop, the grid is `main` = `1fr 370px` with a 40px gap and a 1240px maximum width.
- **Constraints from CLAUDE.md that the redesign keeps:**
  - the paper palette (`#f3f1ec`, ink `#16181c`, highlight `#ffe98a`, arXiv red `#b31b1b`)
  - serif headings
  - few clicks
  - plain-language copy
  - the build.py patches still match the artifact text exactly
  - the artifact still works on claude.ai

## Features

| Area | Feature | Where (artifact/index.html) |
|---|---|---|
| Intake | arXiv link or ID → read the paper (alphaXiv connector on claude.ai; Mac fetches the PDF) | `#go` submit, `readArxiv` |
| Intake | Topic search → up to 5 suggested starting papers | `searchTopic` |
| Intake | Upload a PDF → two-pass read with figure, table and equation crops | `#pdfIn`, `readPdfFile` |
| Intake | Paste the paper's text | `#pasteGo`, `readText` |
| Intake | Status chips: Claude, alphaXiv, notebook sync | `renderStatus` |
| Reader | Progress steps while reading, with errors and next steps | `steps`, `fail` |
| Reader | Breadcrumb trail of dives | `renderCrumbs` |
| Reader | Paper header: arXiv id, abstract and alphaXiv links, trail level, title, authors, venue | `renderNode` |
| Reader | Fidelity badge (sample, PDF, page images, text, concept) and "Upload the PDF" prompt | `badge` |
| Reader | Auto-zoom banner (checks figures against the PDF) | `zoomBanner`, `autoZoom` |
| Reader | Bridge box ("How this explains …") for dives | `renderNode` |
| Reader | TL;DR | `.tldr` |
| Reader | Collapsible sections, remembered across papers: Question, Background, Protocol, Design rationale, Key equations, Figures and tables, Results, Limits, Glossary, Ask, Your notes | `sec()` |
| Reader | Concept-note variant: ELI5, How it works, Maths, Example, Why used, Origin | `renderConcept` |
| Reader | Equation cards: MathJax, PDF crop, symbol table, "Check against the original" | `eqCard`, `closerBtn` |
| Reader | Figure and table cards: crop, re-typed table, What it shows / How to read it / Why it matters, "Look closer" | `visCard` |
| Reader | Sticky contents bar with the current section, jump links, Collapse/Expand all | `buildToc`, `tocState` |
| Reader | Highlighted terms in all text, tappable | `addText`, `buildTermRe` |
| Reader | Ask the paper (streams the answer, attaches a figure crop when the question names one) | `glossaryAndAsk` |
| Margin note | Term note: ELI5 / Student / Expert levels, "Explain it another way", "In this paper", origin paper with Dive in, find source papers, open as concept note | `openTerm`, `renderSheet`, `level` |
| Margin note | Unknown words looked up in context | `defineNew` |
| Margin note | Back stack between notes; "Your notes" list | `pushNote`, `renderNotesList` |
| Margin note | Highlight text → Explain / Ask about it, saved chat threads with follow-ups and quick prompts, delete a chat | `#selBar`, `openPassage` |
| Margin note | Desktop: sticky right column. 960px and under: bottom sheet with scrim, Close, Esc | `aside#margin` |
| Trail | Tree of every paper and concept, with how you got there; depth limit | `renderTree`, `#depthSel` |
| Notebook | Search, Copy as Markdown, Back up, Restore, sync bar | `renderNotebook`, `exportAll`, `importAll` |
| Notebook | Paged lists of terms and papers (5/10/20/50 per page), each row opens the margin note or the paper | `pagedList`, `termRow`, `paperRow` |
| Notebook (Mac) | Sign out | build.py patch |
| Storage | Account db with localStorage fallback, retry queue, newest copy wins | `persist`, `retryPending` |
| Theme | Light and dark from the system | `light-dark()` |

## Which components only display content and which hold logic

Restyling is safe for anything that only displays content. That covers all the CSS and the markup built by `renderNode`, `eqCard`, `visCard`, `renderConcept`, `renderTree`, `termRow` and `paperRow`.

Some functions hold logic, so they can be restyled but not restructured:

- `sec()`: section ids and `data-key` are used for folding memory, the contents bar and `refreshNotes`.
- `buildToc` and `tocState`
- the margin and sheet functions: `openSheet`, `closeSheet`, `noteVisible`, which depends on the 961px media query
- `selInfo`: it depends on `.sec h3` text and the `li,.card,.explain,…` containers
- `texText`
- `addText`: its term buttons are `.term[data-term]`, and a single document-level click handler catches them

## Functionality checklist

This list is automated in `tests/ui-test.mjs` for the reader. The server and sign-in checks are in `tests/server-test.sh` and `tests/browser-test.mjs`. Baseline on the untouched app: every check of existing behaviour passed. The only failures were the checks written ahead of time for the new findings, sidenotes and phone-landscape behaviour, which is expected.

- [x] Sample paper renders the title, arXiv id and source links, TL;DR, and all 10 sections
- [x] 3 equation cards, 3 figure/table cards, and 2 re-typed tables
- [x] Contents bar jumps to a section; Collapse all and Expand all work
- [x] Tapping a term opens its margin note with 3 levels and an origin; a bottom sheet at 960px and under; Close and Esc work
- [x] Your notes lists the terms you looked up
- [x] Selecting text shows Explain / Ask about it
- [x] Trail and Notebook tabs render; going back to Reader keeps the paper
- [x] No sideways scrolling and no page errors at 390, 844 and 1440px wide
- [x] `tests/server-test.sh`: 26 passed
- [x] `tests/browser-test.mjs` (Mac build, sign-in, adapter, sign out): all passed
- [ ] Not testable here, so check by hand on the Mac: reading a real arXiv link, PDF upload with crops, paste text, streaming answers, Dive in, concept notes, and Back up / Restore. These need Claude or real files. The redesign doesn't touch their logic.

## What the baseline screenshots show

- **Desktop (1440):** the paper column is about 690px wide, with the margin note column on the right. It's already calm and researchy. The margin column is mostly empty until you use it.
- **Phone portrait (390):** one column. Margin notes open as a bottom sheet covering about 78% of the screen. The contents bar sticks under the top edge.
- **Phone landscape (844 × 390):** layout is the same as portrait, at 960px and under. The sticky contents bar (about 55px) takes about 14% of the short screen, and the paper column runs very wide (about 760px, more than 75 characters per line).
- **Tablet portrait (820):** same as phone landscape. The lines are long and nothing uses the side space.
- **Results** are a plain bullet list. Every finding looks equally important, and none can be scanned the way a takeaway card can.
- Terms are highlighted at every use, including inside the paper title.
- **Screenshot caveat:** this sandbox can't reach Google Fonts or the MathJax CDN. `capture.mjs` serves local copies of the same fonts and MathJax 3.2.2 from npm, so the screenshots should match a real browser.
