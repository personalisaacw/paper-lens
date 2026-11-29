# Phase 3 + 4: Design brief (draft without the reference research)

**Status: partial.** Everything here that doesn't depend on looking at the reference sites is decided and built. Every value that should come from the owner's Phase 2 research is marked **`TBD-PHASE2`**, here and in the CSS. When the research arrives, fill in §3a, replace the provisional token values in §3c, and adjust §3d where the references disagree with what was built.

## 3a. Why alphaXiv feels researchy *and* modern — `TBD-PHASE2`

This needs measured values and screenshots from alphaXiv: the palette, the type sizes, the spacing unit, borders versus shadows, the density, the metadata treatment and dark mode. Leave it empty until the research arrives. Then write one paragraph each on colour, typography, spacing and density, surfaces, research signals and modern signals. End with "Five things we will copy" and "Three things we will avoid".

Questions the research should answer, because the build has places waiting for the answers:

1. What is alphaXiv's base spacing unit (4px or 8px)? It goes into `--s1…--s8`.
2. What are its text grey steps, its border colour and its panel background? These go into `--ink --mute --line --card`, adjusted to stay inside Paper Lens's own palette.
3. How does it use its accent colour: links, the selected state, primary buttons, or all three? This decides where `--red` appears.
4. Border radius on cards, buttons and inputs: `--r-*`.
5. Does it use monospace for ids and metadata, and uppercase or small-caps labels? This decides `--mono` and the label style in `.kicker`, `.fk` and `article h3`.
6. Header and navigation: dark band or light bar, and its height and density. This decides whether the ink header band stays.
7. Its dark-mode palette.

## 3b. Which reference owns which part of the screen

| Area | Owned by | Elements in Paper Lens |
|---|---|---|
| Chrome (frame and controls) | alphaXiv (`TBD-PHASE2`) | header band, tabs, intake form, buttons, status chips, contents bar, margin-note panel chrome, notebook rows, pager |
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
