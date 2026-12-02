# Tufte CSS: visual research

Site: https://edwardtufte.github.io/tufte-css/ · Source read directly: `tufte.css` from the `gh-pages` branch (460 lines, no JavaScript on the page).
Captured 2026-11-29 in headless Edge (Puppeteer). Scripts: `design/scripts/tufte-measure.mjs`, `design/scripts/tufte-closeups.mjs`. Raw numbers: `design/research-data/tufte/measure.json`, `design/research-data/tufte/closeups.json`, plus the per-viewport `home-<viewport>.json` from the shared capture.

> **Light vs dark.** The site has a dark mode (`prefers-color-scheme: dark`). Headless Edge reported dark preference, so the shared `home-*.png` / `-full.jpg` screenshots and `home-*.json` colours are the **dark** theme. Every close-up below, and every value in the tables, was taken with light mode forced, except `sidenote-desktop-dark.png`.

## Screenshots

| What | File |
| --- | --- |
| Full page and viewport, 4 viewports (dark theme) | `../screenshots/refs/tufte/home-<phone-portrait\|phone-landscape\|tablet-portrait\|desktop>.png` and `-full.jpg` |
| Title + subtitle (h1, `p.subtitle`) | `../screenshots/refs/tufte/headings-desktop.png` |
| h2 (italic) | `../screenshots/refs/tufte/h2-desktop.png` |
| h3 (italic) | `../screenshots/refs/tufte/h3-desktop.png` |
| Sidenote + its number, desktop | `../screenshots/refs/tufte/sidenote-desktop.png` |
| Same, dark mode | `../screenshots/refs/tufte/sidenote-desktop-dark.png` |
| Margin note (unnumbered), desktop | `../screenshots/refs/tufte/marginnote-desktop.png` |
| `newthought` small caps + sidenote | `../screenshots/refs/tufte/newthought-desktop.png` |
| Epigraphs | `../screenshots/refs/tufte/epigraph-desktop.png` |
| Main-column figure with caption as margin note | `../screenshots/refs/tufte/figure-main-desktop.png` |
| Margin figure (image inside a margin note) | `../screenshots/refs/tufte/figure-margin-desktop.png` |
| Full-width figure | `../screenshots/refs/tufte/figure-fullwidth-desktop.png` |
| Sidenote at 844×390 (still in margin) | `../screenshots/refs/tufte/sidenote-phone-landscape.png` |
| **Phone portrait, sidenote closed** | `../screenshots/refs/tufte/sidenote-phone-portrait-closed.png` |
| **Phone portrait, sidenote open** | `../screenshots/refs/tufte/sidenote-phone-portrait-open.png` |
| Phone portrait, number close-up (2×) | `../screenshots/refs/tufte/sidenote-number-phone-portrait-zoom.png` |
| **Phone portrait, margin note ⊕ closed / open** | `../screenshots/refs/tufte/marginnote-phone-portrait-closed.png`, `../screenshots/refs/tufte/marginnote-phone-portrait-open.png` |
| Phone portrait, margin figure hidden behind ⊕ | `../screenshots/refs/tufte/figure-margin-phone-portrait-closed.png` |

## Measured values (desktop 1440×900, light mode, computed styles)

Root: `html { font-size: 15px }`. Every size is in `rem` of that 15px and **does not change at any viewport** (no fluid type, no media query touches font sizes).

| Element | Font family | Size / line-height | Weight / style | Letter-spacing | Colour | Width / max-width | Margins / padding | Border, radius, shadow |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Page background (`body`) | `et-book, Palatino, "Palatino Linotype", "Palatino LT STD", "Book Antiqua", Georgia, serif` | 15px / normal | 400 | normal | text `#111` (rgb 17,17,17) on `#fffff8` | `width: 87.5%` (1260px), `max-width: 1400px` | `padding-left: 12.5%` (180px), margin 8px 0 (UA default) | none |
| Dark mode body | same | same | same | same | text `#ddd` on `#151515` | same | same | none |
| `article` | inherit | — | — | — | — | 1260px | padding 75px 0 (5rem) | none |
| h1 (title) | et-book | 48px / 48px (3.2rem, lh 1) | 400, roman | normal | `#111` | full body | 60px top, 22.5px bottom | none |
| `p.subtitle` | et-book | 27px / 27px (1.8rem) | 400, italic | normal | `#111` | full body | 15px 0 | none |
| h2 | et-book | 33px / 33px (2.2rem) | 400, italic | normal | `#111` | full body | 31.5px top, 21px bottom | none |
| h3 | et-book | 25.5px / 25.5px (1.7rem) | 400, italic | normal | `#111` | full body | 30px top, 21px bottom | none |
| Body paragraph (`section > p`) | et-book | **21px / 30px** (1.4rem / 2rem, ratio 1.43) | 400 | normal | `#111` | **55% of body = 693px** | 21px 0 | none |
| Link (`a:link, a:visited`) | inherit | inherit | inherit | normal | `inherit` (same as text) | inline | — | underline, thickness 0.05em (1.05px), offset 0.1em (2.1px), colour = text |
| Sidenote / margin note | et-book | **16.5px / 21.45px** (1.1rem, lh 1.3) | 400, roman | normal | `#111` (same as body, no grey) | **50% of the paragraph = 346.5px** | `float: right; clear: right; margin-right: -60%` (−415.8px); margin-top 0.3rem (4.5px) | none, no background |
| Sidenote number in text (`label.sidenote-number::after`) | `et-book-roman-old-style` (old-style figures) | 15px (1rem), raised `top: -0.5rem` (−7.5px), `left: 0.1rem` | 400 | normal | `#111` | label box 5.8px wide × 30px tall | — | none |
| Number in the note (`.sidenote::before`) | `et-book-roman-old-style` | 15px, raised −7.5px, followed by a space | 400 | normal | `#111` | — | — | none |
| `span.newthought` | et-book | 1.2em of paragraph = 25.2px | 400, `font-variant: small-caps` | normal | `#111` | inline | — | none |
| Epigraph wrapper `div.epigraph` | et-book | — | — | — | — | full body | margin 5em 0 (75px) | none |
| Epigraph quote `blockquote > p` | et-book | 21px / 30px | 400, italic | normal | `#111` | 55% (649px, of the 1180px blockquote) | blockquote margin 63px 40px; p margin-right 40px | none, no rule or bar |
| Epigraph attribution `footer` | et-book | 16.5px (1.1rem) | roman, `cite` italic | normal | `#111` | 55%, `text-align: right` | — | none |
| Figure (main column) | inherit | — | — | — | — | `max-width: 55%` (693px) | margin 0 0 3em (45px) | none |
| Figure caption | Not on the page as `<figcaption>`: captions are written as margin notes beside the figure (see `figure-main-desktop.png`). CSS says `figcaption` would be 1.1rem, lh 1.6, `float: right`, max-width 40%. | | | | | | | |
| Full-width figure | — | — | — | — | — | `max-width: 90%` of body = 1134px; img `width: 100%` | margin-bottom 45px, `clear: both` | none |
| Margin figure (img in `.marginnote`) | — | — | — | — | — | 346.5px (note width) | — | none |
| Inline `code` | `Consolas, "Liberation Mono", Menlo, Courier, monospace` | 15px / 21.3px (1rem, lh 1.42) | 400 | normal | `#111` | — | — | none, no background |
| `pre > code` | same mono | 13.5px / 19.17px | 400 | normal | `#111` | 52.5% (661.5px) | margin-left 2.5% (31.5px), `overflow-x: auto` | none |
| `hr` (CSS only, none on page) | — | — | — | — | `#ccc` 1px top border | 55% | 1em 0 | — |
| `.sans` (opt-in class) | `"Gill Sans", "Gill Sans MT", Calibri, sans-serif` | inherit | inherit | 0.03em | — | — | — | — |

Fonts loaded: `et-book` roman, `et-book` italic, `et-book-roman-old-style`. The bold face is declared but not loaded on this page (nothing on it is bold). All `font-display: swap`.

Nothing on the page has a border radius, box shadow, background panel, or a colour other than the text colour and the background. The only accent colour in the CSS is `.danger { color: red }`.

## Layout

### Columns at 1440×900

| Measure | Value | How |
| --- | --- | --- |
| Left empty space | 180px (12.5% of viewport) | body `padding-left` |
| Main text column | **693px** (55% of 1260) | computed width of `section > p` |
| Characters per line, main column | **about 81** (median; range 73–90 across 19 full lines in 3 paragraphs, spaces included) | counted characters per rendered line with `Range.getClientRects()` |
| Gap between text and note column | 69px | note x (942) − paragraph right edge (873) |
| Note column | **346.5px** (50% of the paragraph width) | computed width |
| Note font | 16.5px / 21.45px | computed |
| Right empty space | 151px | viewport − note right edge |
| Full-width figure | 1134px (from x 180 to 1314) | it spans both columns but not the right empty space |

At 81 characters the desktop column is wider than the 60–75 our plan targets.

### How notes line up with their reference

Notes are floated right from the exact point in the sentence where the reference sits, so the float's top lands on the line box of the reference. Measured (document y, px):

| Note | Reference line top | Note top | Difference |
| --- | --- | --- | --- |
| sidenote 2 (Bembo) | 2530 | 2532 | +2 |
| sidenote 3 | 4169 | 4171 | +2 |
| margin note `mn-demo` | 5151 | 5153 | +2 |

The 0.3rem (4.5px) `margin-top` pushes the smaller 21.45px note line down so the tops of the glyphs line up within about 2px; in `sidenote-desktop.png` the note's first baseline sits level with the reference line by eye. Long notes just run down the margin (the rhino margin figure is 391px tall beside a 5-line paragraph, `figure-margin-desktop.png`). From the CSS (`clear: right`), notes that collide stack below each other rather than overlap; I did not see a collision on this page, so the push-down behaviour is unverified visually.

### Breakpoints

Swept viewport width from 1800 to 360 (40px steps plus 761/760) and recorded column positions (`measure.json` → `sweep`). Cross-checked with the stylesheet, which has exactly two media queries: `(prefers-color-scheme: dark)` and `(max-width: 760px)`.

| Width | What happens |
| --- | --- |
| ≥ 1600px | `body` hits `max-width: 1400px` and centres. Text column fixed at 770px, note column 385px, gap 77px. Extra width becomes empty space on both sides. |
| 1599 → 761px | **No discrete change.** Everything is a percentage, so the whole layout scales proportionally: text 55% × 87.5% of the viewport, note 50% of text. At 1440: 693 / 346; at 1040: 501 / 250; at 800: 385 / 193; at 761: 366 / 183. Type stays 21px, so characters per line drop steadily (about 81 → ~43 by estimate at 761). |
| **≤ 760px** | One column. Body becomes 84% wide with 8% padding each side; paragraphs go to 100% of that; figures 90%; side and margin notes `display: none`; the ⊕ labels appear; labels get `cursor: pointer`; checked toggles show the note inline. |

Viewports we care about:

| Viewport | Layout | Text column | Note column | Characters per line |
| --- | --- | --- | --- | --- |
| Desktop 1440×900 | two columns | 693px | 346.5px | ~81 measured |
| Tablet portrait 820×1180 | two columns (above 760) | 395px | 197px | ~46, estimated from the desktop ratio (8.55px per character at 21px), not counted |
| Phone landscape 844×390 | two columns (above 760) | 406px | 203px | ~47, estimated the same way, not counted |
| Phone portrait 390×844 | one column, notes hidden | 327.6px (31.2px padding each side) | — | **32–40 measured, median 37** |

No horizontal scrolling at any swept width. Phone landscape at 844px keeps the margin notes, but they are only 203px wide (`sidenote-phone-landscape.png`).

## Interactions

| Thing | Behaviour (measured) |
| --- | --- |
| Link hover | **No change.** Colour, underline and background were identical before and after hover; the stylesheet has no `:hover`, `:focus` or `:active` rules at all. Visited links look the same as unvisited. |
| Sidenote number on desktop | `cursor: default`, not clickable in effect (the note is already visible). |
| Note toggle at ≤760px | `<label for>` + hidden `<input type="checkbox">` + note `<span>`. Tapping the label checks the box; `.margin-toggle:checked + .sidenote` shows the note. Tap again hides it (verified: checked → true, then false, display block → none). |
| Sticky or fixed elements | None (no element has `position: sticky` or `fixed`). |
| Focus styles | None defined; browser default only. |
| Transitions / animation | None. |

## Phone portrait (390×844): what happens to notes

Breakpoint confirmed in `tufte.css`: `@media (max-width: 760px)`.

**Closed** (`sidenote-phone-portrait-closed.png`): the note is gone. All that is left is a raised old-style "²" after "Bembo", the same colour as the text. Margin notes leave a ⊕ in the line (`marginnote-phone-portrait-closed.png`). The margin figure (the rhino) is **completely hidden** behind a ⊕ at the start of the paragraph (`figure-margin-phone-portrait-closed.png`), so on a phone the reader doesn't see the image unless they guess to tap the symbol.

**Open** (`sidenote-phone-portrait-open.png`, `marginnote-phone-portrait-open.png`): the note appears as a block **straight after the line that holds the reference, splitting the paragraph mid-sentence** ("…Bembo² font. A similar / [note] / effect is achieved…"). Computed: `float: left; clear: both; width: 95%` (311px), `margin: 1rem 2.5%`, `left: 1rem`, so it is indented about 23px from the text's left edge, and it overhangs the text column on the right by about 6px into the side padding. Font 16.5px / 21.45px, same `#111` colour, no background, no border, no italics. The note keeps its leading number ("² See Tufte's comment…"); margin notes have none.

**Tap target:**

| Target | Size (getBoundingClientRect of the label) | ≥ 44×44? |
| --- | --- | --- |
| Sidenote number "²" | **7.3 × 30px** (the visible glyph is 15px old-style, raised 7.5px) | No, about 1/6 of the needed width |
| Margin note ⊕ | **15.2 × 25px** (21px text) | No |

In emulated touch, taps 8px left or right of the number still toggled it, but 12px above did not. That forgiveness is Chromium's touch adjustment snapping to the nearest clickable element, not something Tufte CSS does; I didn't test Safari.

**Keyboard:** not reachable. The checkbox is `display: none`, so it isn't focusable; the labels have no `tabindex`. Tabbing 30 times through the page on both phone and desktop only ever focused links, code blocks and iframes, never a label or checkbox, and `label.focus()` doesn't take focus. No `role`, `aria-expanded` or `aria-controls`. Keyboard and many screen-reader users can't open notes on a narrow screen. (I didn't test VoiceOver directly.)

**Verdict.** The no-JavaScript checkbox pattern is clever and keeps the reader in place, but on a portrait phone it falls short on all three questions in the brief:

1. *Tap target big enough?* No. 7×30px for the number and 15×25px for ⊕, far below 44×44.
2. *Clear it can be tapped?* No. The number looks like an ordinary print footnote: same colour as the text, no underline, chip or hover state, 15px old-style figure (`sidenote-number-phone-portrait-zoom.png`). ⊕ is a bit more noticeable but its meaning isn't explained, and a margin figure collapses to that one symbol.
3. *Open note different enough from body text?* Only slightly. It is smaller (16.5 vs 21px) and indented about 23px, but it has the same colour, no background and no border, and it cuts the sentence in two, so the paragraph can read as if it had a stray small-print line in the middle (`sidenote-phone-portrait-open.png`).

Also: the main column is 37 characters per line at 390px because the 21px body size never shrinks, which is under the plan's 45-character floor.

What to keep for Paper Lens: the single source of truth (one note element that CSS moves between the margin and inline), placing the open note right after the reference, and tap-again-to-close. What to fix: a padded ≥44px hit area, a visible chip, a different background plus accent left border on the open note, keyboard and ARIA support, opening after the paragraph (or sentence) rather than mid-line, and never hiding a figure behind a symbol.

## What makes it feel the way it does

The page feels like a printed book because almost everything that usually signals "website" is absent: one serif family (ET Book, a Bembo revival) in one weight, near-black `#111` on a faintly warm off-white `#fffff8`, no colour, no boxes, no borders, no shadows, no rounded corners, nothing sticky, and links that are just text with a thin underline that never reacts to the mouse. Hierarchy comes from size and italics rather than bold: an upright 48px title, then italic 33px and 25.5px headings, and small caps to open a section instead of a heading. The page is deliberately asymmetric, with a narrow left margin, a 55% text column and a wide right margin where notes, captions and small figures sit level with the sentence they belong to, so asides never interrupt the main line of reading. Generous leading (21px on 30px) and a lot of unused space on the right make it calm and slow; the cost is a long 81-character line on desktop, a cramped 37-character line on phones, and notes that are hard to discover and tap once the margin is gone.

## Not verified

- Real iOS Safari behaviour (tap highlight, touch adjustment, VoiceOver). All tests were Chromium/Edge with touch emulation.
- Visual stacking of colliding margin notes (inferred from `clear: right`, not seen).
- Characters per line at tablet portrait and phone landscape (estimated from the desktop ratio, not counted).
- `figcaption` and `hr` styling: present in the CSS but not used on the demo page, so values come from the stylesheet only.
