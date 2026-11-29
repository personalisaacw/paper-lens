# Phase 3 + 4: Design brief

**Status:** the research is in (`research/tufte.md`, `research/owid.md`, `research/extras.md`, `research/alphaxiv.md`). **Mobile is decided** (§5) and built. **Desktop (961px and up) is unchanged** and waits for its own pass, as the owner asked. Anything still marked `TBD-PHASE2` is desktop only.

## 3a. Why alphaXiv feels researchy *and* modern

The full analysis is in `research/alphaxiv.md` §4–6. In short:

- **Colour:** warm near-neutrals and **one accent in two tones**: deep wine in light mode, pastel salmon on warm black in dark mode. The accent appears only on things you can tap (primary pills, links, page citations, active navigation, icon tints, progress). Each accent has a 10–15% tint for selected states.
- **Type:** all sans in alphaXiv. A big bold title (about 30/37 on a phone). Reading text at about 17/28. Muted UPPERCASE section labels with wide tracking. Italic centred captions.
- **Spacing and density:** a 4px grid, 16px side padding on phones and generous gaps between sections (24–48px). It's airy without feeling empty.
- **Surfaces:** full-pill controls, filled secondary pills with no border, 1px borders only on outlined cards and sheets, 12–20px corners and no shadows in dark mode.
- **Research signals:** the submitted date, author and organisation chips, [p3] page citations, "Paper Figure 1." captions, "Figure from Page 1", and thumbnails of real paper pages.
- **Modern signals:** dark-first, a pastel accent, inset bottom sheets, a floating segmented switch, and navigation that follows orientation (bottom bar in portrait, rail in landscape).

**Five things we will copy:** two-tone accent only on tappable things plus tints for active states · warm neutrals and filled pills · tracked-caps labels and a big title over generous leading · visible sources everywhere · navigation and panels that follow orientation.
**Three things we will avoid:** floating buttons or sticky bars over reading text · more than 75 characters per line in landscape · icon-only actions without labels.

Answers to the seven questions: `research/alphaxiv.md` §6.

## 3b. Which reference owns which part of the screen

| Area | Owned by | Elements in Paper Lens |
|---|---|---|
| Chrome (frame and controls) | alphaXiv | header band, tabs, intake form, buttons, status chips, contents bar, margin-note panel chrome, notebook rows, pager |
| Reading surface | Tufte CSS | `article` text, headings, **sidenotes**, protocol list, equation and figure blocks, the reading measure |
| Takeaways | Our World in Data (OWID) Data Insights | **Results → finding cards** |
| Shared | — | one neutral set (`--bg --ink --mute --line --card`), one accent (`--red`), one highlight (`--hl`), one spacing scale, one radius scale |

The palette in CLAUDE.md stays the source of truth: paper `#f3f1ec`, ink `#16181c`, highlight `#ffe98a`, arXiv red `#b31b1b`. The research can refine the greys and how much accent is used. It shouldn't introduce a second brand colour.

## 3c. Tokens

All tokens are defined in `:root` in `artifact/index.html`. Values marked *prov.* are provisional until Phase 2.

| Group | Tokens | Value now | Source |
|---|---|---|---|
| Colour | `--bg --ink --mute --line --card --red --hl --band --bandink --ok` | unchanged from before | existing (CLAUDE.md palette) |
| Colour (header band) | `--band-mute --band-soft --band-tab --band-line` | `#b9bcc2 #c9ccd1 #d6d8dc #444851` (previously hard-coded) | existing, now tokens; *prov.* |
| Fonts | `--serif` `--sans` `--mono` | Source Serif 4 / IBM Plex Sans / **IBM Plex Mono** (new, for arXiv ids) | Tufte (serif reading), existing (sans UI); mono *prov.* |
| Type | `--fs-meta 13px` `--fs-ui 15px` `--fs-body 17px` `--fs-note 14px` `--fs-h4 22px` | *prov.* | existing sizes, now tokens |
| Spacing | `--s1…--s8` = 4 8 12 16 24 32 48 64px | *prov.* (4px base assumed) | `TBD-PHASE2` |
| Radius | `--r-sm 8px` `--r-md 10px` `--r-lg 12px` `--r-xl 14px` `--r-pill 999px` | existing values, now tokens; *prov.* | `TBD-PHASE2` |
| Motion | `--dur 150ms` | | plan (150ms or less, respects reduced motion) |
| Layout | `--margin-w 320px` (was 370) `--sn-w 200px` `--sn-gap 28px`; sidenotes go to the margin when the column is 660px or wider; page padding `clamp(16px,5vw,72px)` | | Tufte measure; see §4 |

Contrast: the existing pairs already pass (ink on bg is above 15:1, mute on bg is about 6:1, and red links on white are about 6.5:1). New elements only use existing colour tokens.

## 3d. Component specs

### Sidenote (new) — Tufte

- **Content:** the first time each glossary term appears in the breakdown body, it gets a gloss. The gloss shows the term in bold, then its one-sentence "meaning in this paper". Each term is glossed only once per paper. Tapping the term itself still opens the full margin note (levels, origin, dive). The sidenote is the quick look; the margin note is the deep dive.
- **Not glossed:** the title, headings, table cells, glossary chips, the bridge box and badges.
- **Markup:** `button.sn-ref` (the number, with `aria-expanded` and `aria-controls`) followed by `span.sn-body` (the note). Each note exists once in the HTML, and CSS decides where it sits.
- **Wide (column ≥ `--sn-at`):** the note floats in a right-hand gutter (`--sn-w` wide, `--sn-gap` away from the text), next to the line it explains, at 14px serif in the mute colour, with a matching superscript number. A small script nudges notes down so they never overlap.
- **Narrow:** the note is hidden. Tapping the number shows it as a block directly below the line, with a tinted background, a 2px accent left border and the smaller note font. Tapping again closes it. The number is an accent chip with a 44×44px invisible tap area.
- **Copying and asking:** sidenote text is left out of selections and highlight-to-ask context, so it doesn't pollute questions.

### Finding card (new) — OWID

- **Replaces** the Results bullet list.
- **Order:** kicker "Finding *n* of *N*" (sans, small, muted) → headline = the finding itself (serif, larger, semibold, terms tappable) → an optional evidence link ("See Table 2 ↓") when the finding names a figure, table or equation that exists in the breakdown.
- **Layout:** stacked in one column at every size. The cards sit in the reading column, so they share its measure.
- **No figure in the card yet:** results are plain strings in the schema, with no link to a visual. A real figure needs a schema change (see open questions). The plan says not to add decorative images in its place.
- **Visual treatment (border, rule or tint, headline size):** `TBD-PHASE2`. It should match what OWID does. The current version is a quiet card with a 3px accent rule on the left.

### Existing components (restyled only through tokens)

App shell and header band, tabs, intake, status chips, contents bar, paper metadata header, sections, cards, equation and figure blocks, the margin-note panel and bottom sheet, the selection bar, Trail, Notebook and the pager. Their structure and behaviour are unchanged. Their look waits for `TBD-PHASE2`.

- **Exception:** the arXiv id in the paper header now uses `--mono`, an early research signal from the plan (Phase 5 step 7).

## 4. Responsive behaviour

The layout switches on the **reading column's own width** (a CSS container query), not on device names. Paper Lens has a margin-note panel on desktop, so the space left for sidenotes depends on the page layout, not just the screen width.

| Element | Phone portrait (390) | Phone landscape (844×390) | Tablet portrait (820) | Desktop (1440) |
|---|---|---|---|---|
| Page grid | one column | one column | one column | reading column + 320px margin-note panel |
| Reading column | full width | ~760px, with a sidenote gutter | ~740px, with a sidenote gutter | ~745px, with a sidenote gutter |
| Text measure | ~45ch | ~62ch | ~60ch | ~62ch |
| Sidenotes | tap the number → opens below the line | in the margin | in the margin | in the margin |
| Margin note (terms, chats) | bottom sheet | bottom sheet | bottom sheet | sticky right panel |
| Finding cards | stacked | stacked | stacked | stacked |
| Contents bar | sticky | **not sticky** (too little height) | sticky | sticky |
| Figures and equations | full width; wide maths scrolls inside its box | text width | text width | text width |

- **Between 961 and about 1060px wide**, the desktop panel takes the space the gutter would need. Sidenotes fall back to the tap-to-open form there. That's on purpose: the switch depends on the column's width, not the device.
- **Bottom sheet for long sidenotes (plan item 3): not needed.** Every sidenote is one sentence. The app's existing bottom sheet already handles long, interactive notes (term explanations and chats). Revisit this if notes get longer.
- **Notes index (plan item 4):** the existing Glossary section already lists every term, and Your notes lists what was looked up. A separate notes list would duplicate them.

## 5. Mobile visual pass (decided, 960px and under)

This applies to phones and small tablets in both orientations, through `@media (max-width: 960px)`. Portrait and landscape get different navigation and panels. Desktop is untouched.

### Tokens (mobile values)

The palette in CLAUDE.md stays: ink, arXiv red `#b31b1b` and highlighter yellow. alphaXiv's *structure* is applied to it: warm neutrals, a two-tone accent and tints.

| Token | Light | Dark | From |
|---|---|---|---|
| `--bg` page | `#ffffff` | `#0f0d0d` | alphaXiv `#fff` / `#0e0c0c` |
| `--card` surface | `#f5f4f2` | `#211e1d` | alphaXiv `#f5f5f5` / `#211f1e`, warmed |
| `--ink` text | `#16181c` (CLAUDE.md) | `#e7e2e0` | alphaXiv `#e5e1e0` |
| `--mute` | `#6d6764` (warm, 5.6:1) | `#a8958f` (6.6:1) | alphaXiv dark `#a28f8b`; light warmed so the two themes match |
| `--line` | `#d9d5d0` | `#4a4646` | alphaXiv `#d4d4d4` / `#525252`, warmed |
| `--red` accent | `#b31b1b` (CLAUDE.md) | `#f4b0aa` pastel | the two-tone rule |
| `--on-red` | `#ffffff` | `#0f0d0d` | dark text on the pastel accent |
| `--red-tint` | `#f6e4e2` | `#3a2e2c` | alphaXiv `#efdedc` / `#3d3230` |
| `--rail` | `#fdfbfa` | `#141010` | alphaXiv rail |
| Corners | `--r-md 12px`, `--r-lg 16px`, `--r-xl 20px`; every button is a full pill | | alphaXiv |

### Components

| Component | Portrait | Landscape (phone) |
|---|---|---|
| Header | **No ink band.** Page colour with a 1px bottom border, brand at 20px, tagline hidden. The intake is a composer: rounded 16px outlined input; "Read paper" as the primary pill; "Upload PDF" and "Read pasted text" as filled secondary pills; status dots in muted text | Same, to the right of the rail |
| Reader / Trail / Notebook tabs | **Bottom tab bar**: 60px plus the iPhone home-bar area, page colour, 1px top border, icon and label. Active = accent tint with accent icon and label | **Left rail**: 76px plus the notch area, `--rail` colour, 1px right border, icon above label, same active style |
| Contents bar | Sticky segmented switch. Active section = page colour with accent text on a surface track | Not sticky (from Phase 5) |
| Paper header | Muted meta line (arXiv id, links). Serif title 600, 30/37. Authors as **chips** on the surface colour (36px) with year and field as muted text after them | Same, title 28/35 (the screen is only 390–440px tall) |
| Section labels (`article h3`) | Muted UPPERCASE, 12px, 600, tracking 0.12em (was red sentence case: red is now kept for tappable things) | Same |
| TL;DR | Lead paragraph, serif 20/29, no red bar | Same |
| Margin note (terms, chats) | **Inset bottom sheet**: 8px from the edges, sits above the tab bar, 20px corners, 1px border, no heavy shadow. Header buttons as pills | **Right side panel**: about 460px wide (60% at most), full height minus 8px, 20px corners, 1px border, a lighter scrim |
| Selection bar (Explain / Ask) | Lifted above the tab bar | Unchanged |
| Cards | 16px corners, surface border | Same |
| Finding cards (OWID) | **No card frame** (OWID drops the frame on phones). Hairline between findings. Kicker "FINDING 2 OF 5" in 11px tracked caps. Headline serif 600 18/26. Evidence link "Evidence: Table 2 ↓" | Same |
| Sidenotes | Tap the tinted number chip and the note opens **after the paragraph**, not mid-sentence (the Tufte research verdict). Tinted box with a 2px accent rule; tap again to close | In the margin (unchanged) |
| Buttons | Full pills. Primary = accent fill with `--on-red` text; secondary = surface fill with no border | Same |
| Floating buttons | **None.** alphaXiv's cover the text, which we avoid | None |

Still open (in `open-questions.md`): collapsing the intake once a paper is open, [pN] page citations in the text (a schema change), and the desktop pass.
