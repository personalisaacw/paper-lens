# Our World in Data: Data Insights as "takeaway cards"

Research for Phase 2b of `design/00-plan.md`. Captured on 2026-11-29 with headless Edge (Puppeteer). Everything below was measured with `getComputedStyle` / `getBoundingClientRect` or seen in a screenshot, unless marked **(unverified)**.

- Insight studied: https://ourworldindata.org/data-insights/europe-is-older-but-latin-america-is-aging-faster ("Europe is older, but Latin America is aging faster", Oct 1 2026).
- List page: https://ourworldindata.org/data-insights now redirects to `https://ourworldindata.org/latest?type=data-insight` (page title "Latest", filter set to Data Insights).
- Key insights: https://ourworldindata.org/poverty.
- Viewports: desktop 1440x900 (DPR 1, mouse) and phone-portrait 390x844 (DPR 2, touch, iPhone UA). Breakpoint sweep used a mouse viewport from 1440 down to 360.
- The `<body>` carries `exp-latest-data-insights-v1--carousel`, so OWID is running an A/B test on the "latest insights" block. Other visitors may see a different variant.

Raw data: `../research-data/owid/insight-anatomy-{desktop,phone-portrait}.json`, `list-card-*.json`, `poverty-keyinsights.json`, `insight-breakpoints.json`, `insight-carousel.json`. Scripts: `../scripts/owid-*.mjs`.

---

## 1. Card anatomy (single insight page)

Desktop close-up: `../screenshots/refs/owid/insight-card-desktop.png`. Phone: `../screenshots/refs/owid/insight-card-phone-portrait.png`.
Head (kicker, headline, byline): `../screenshots/refs/owid/insight-head-desktop.png`, `../screenshots/refs/owid/insight-head-phone-portrait.png`.
Chart: `../screenshots/refs/owid/insight-chart-desktop.png`, `../screenshots/refs/owid/insight-chart-phone-portrait.png`.
"Explore more" link: `../screenshots/refs/owid/insight-cta-desktop.png`, `../screenshots/refs/owid/insight-cta-phone-portrait.png`.
Footer (related topics, copy link): `../screenshots/refs/owid/insight-related-footer-desktop.png`, `../screenshots/refs/owid/insight-related-footer-phone-portrait.png`.

### Order and spacing (top to bottom)

The card is one white column, `.standalone-post-body`, on a light grey page. "Gap above" is the measured distance from the bottom of the previous part to the top of this one.

| # | Part | Selector | Desktop height | Gap above (desktop) | Gap above (phone) |
|---|---|---|---|---|---|
| 0 | Card top padding | `.standalone-post-body` | — | 24 (padding) | 16 (padding) |
| 1 | Kicker: calendar icon + date | `p.data-insight-dateline` | 13 | — | — |
| 2 | Headline (states the takeaway) | `.standalone-post-body h1` | 28 (1 line) | 4 | 4 |
| 3 | Byline: 24px round avatar + name | `.standalone-post-body__authors` | 24 | 8 | 8 |
| 4 | Chart (a static PNG, square here) | `figure.article-block__image` | 580 | 16 | 16 |
| 5 | Body: 5 short paragraphs | `p.article-block__text` | 74–99 each | 32 after chart, 16 between | 24 after chart, 16 between |
| 6 | "Explore more" link in bold, ending in → | `.article-block__cta a` | 48 (2 lines) | 16 | 16 |
| 7 | Footer: 1px rule, "Related topic pages:" pills, Copy link | `.standalone-post-body__footer` | 65 | 24 margin + 1px rule + 24 padding | 24 margin + rule + 16 padding |
| 8 | Card bottom padding | — | — | 24 | 16 |

The **source and licence line is not a DOM element on this page.** It is drawn into the chart image (see section 4).

The head is very tight: date to headline to byline spans 77px on desktop (170 to 247). The chart then dominates, and the body text follows at normal reading rhythm.

### Measured values (desktop 1440 / phone 390)

The font is Lato everywhere in the card. Playfair Display (serif) appears only in section headings around the card and inside the chart image.

| Part | Font size / line height | Weight | Letter spacing / case | Colour | Other |
|---|---|---|---|---|---|
| Card | — | — | — | bg `#fff` | padding 24 / **16**; no border, radius 0, no shadow; width 628 / **390 (full bleed)**; bottom margin 30 / 24 |
| Page behind card | — | — | — | `#f2f2f2` (`rgb(242,242,242)`) on `.standalone-post-page` | — |
| Breadcrumb (above card) | 14 / 22.4 | 400 | — | `#1d3d63` | margin 24 top and bottom; **hidden at ≤768px** |
| Kicker (date) | 10 / 12.5 | 900 | 1px, UPPERCASE | `#426591` | 9x10 calendar SVG with 4px right margin; 4px bottom margin |
| Headline `h1` | 18 / 27.9 | 700 | normal | `#1d3d63` | bottom margin 8; 1 line on desktop, 2 lines on phone |
| Byline | 14 / 21 | 500 | normal | `#426591` | avatar 24x24, 8px gap to the name; bottom margin 16 |
| Chart frame | — | — | — | — | `outline: 1px solid #ebeef2` (an outline, not a border); radius 0; bottom margin 32 / **24** |
| Chart image | — | — | — | — | 580x580 / **358x358**; served at `w=1620` on desktop and `w=850` on phone |
| Download button | 16 | 400 | — | — | desktop: 92x28, sits over the chart's bottom-right corner, `opacity 0` until hover (0.2s fade). Phone: **always visible, full width 358x40, below the image** (see section 3) |
| Body paragraph | 16 / **24.8** (desktop), 16 / **24** (≤960px) | 400 | normal | `#1d3d63` | bottom margin 16; measure 580px ≈ 80 characters on desktop, 358px ≈ 49 on phone (estimated with canvas `measureText`) |
| Inline link | 16 | 400 | — | `#1d3d63` (same as text) | underline with 4px offset; a small chart icon after links that open charts (`span-linked-chart`) |
| "Explore more" link | 16 / 24 | 600 | — | `#1d3d63` | no underline; ends with "→" in the text |
| Footer | — | — | — | — | `border-top: 1px solid #dbe5f0`; margin-top 24; padding-top 24 / 16; flex, gap 16; row on desktop, **column at ≤768px** |
| "Related topic pages:" | 14 / 21 | 400 | — | `#426591` | — |
| Topic pill | 14 / 21 | 500 | — | `#1d3d63` on `#ebeef2` | padding 8 16; radius 50px; height 32 |
| Copy link button | 14 / 21 | 500 | — | `#1d3d63` on `#dbe5f0` | padding 8 24; radius 0; height 40; 132 wide on desktop, **full width on phone** |

Colours recorded for reference only (OWID brand). They are not proposals for our app.

### The list-page card variant (`/latest?type=data-insight`)

Screenshots: `../screenshots/refs/owid/list-card-expanded-desktop.png`, `../screenshots/refs/owid/list-card-expanded-phone-portrait.png`, compact view `../screenshots/refs/owid/list-compact-desktop.png`.

The same parts in a slightly different arrangement:

- **Metadata row outside the card**, above it: "DATA INSIGHT · HEALTH" (with a small bulb icon) on the left and "NOVEMBER 27" (with a calendar icon) on the right. Both use the 10px / 900 / 1px uppercase style. The topic tag is in the darker text colour; the rest is in the secondary colour. On phone the topic tag is `display:none`. There is an 8px gap between this row and the card.
- **Card tinted, not white**: bg `#dbe5f0`, padding 16, radius 0, no border or shadow, on a `#f7f7f7` page.
- Inside the card: headline 18/27.9/700, then byline (8px), then chart (16px; image 596 square on desktop, 326 on phone, with a 1px `#ebeef2` outline), then body text (16px).
- **Body text is smaller here**: 14/21, weight 500, versus 16/24.8 on the single page.
- The "explore more" link is 14/21/700. "Copy link" becomes a quiet text button (14px, 700, secondary colour, right-aligned, 16px top margin).
- There are 48px between cards on desktop and 40px on phone. Each card fills the 6-of-12 column (628px) on desktop, and the full width minus 16px on each side on phone.
- **"Compact" view** (desktop toggle "VIEW: Expanded / Compact"): a 290px square chart thumbnail on the left. On the right: headline 18/24, author in italics, then body text that fades out after about 3 paragraphs. Card height is 346px. The toggle is `display:none` on phone.

---

## 2. Phone portrait: what changes

Compare `../screenshots/refs/owid/insight-phone-portrait-full.jpg` with `../screenshots/refs/owid/insight-desktop-full.jpg`.

| Aspect | Desktop 1440 | Phone 390 |
|---|---|---|
| Card | 628px white column, centred on a grey page | **Full bleed**: x=0, width 390, so the grey page disappears and it reads as a plain page |
| Card padding | 24 | 16 |
| Chart | 580 square, inset 24 | **358 square, inset 16. Not edge to edge**: it keeps the 16px side margins and its 1px outline |
| Download | Hidden until hover, overlaid on the chart | Full-width 40px button attached under the chart (the chart and button together are 414px tall) |
| Headline | 18px, 1 line | 18px (same size), wraps to 2 lines |
| Body | 16 / 24.8, about 80 characters per line | 16 / 24, about 49 characters per line |
| Gap from chart to text | 32 | 24 |
| Breadcrumb | Shown above the card | Hidden; the header becomes a hamburger menu, centred logo, search and a newsletter icon |
| Source line | Inside the chart image (bottom row) | Same. It scales down with the image, so the text becomes very small (about 9px tall at 358px wide; read from the screenshot) |
| Explore link | After the body | After the body (unchanged) |
| Related topics + Copy link | One row: label, pills, button on the right | Stacked: label, then pills, then a second 1px rule, then a full-width "Copy link" button |
| Type sizes | — | **No type scale change at all** between 1440 and 390, apart from body line height (24.8 → 24) and the section heading under the card (24 → 20) |

So OWID's phone version is mostly the same card made narrower. Only three things are rebuilt: the frame drops away (full bleed), the download and copy actions become full-width touch buttons, and the footer row stacks.

---

## 3. Breakpoints (single insight page)

Sweep: 1440 down to 360 in 40px steps, plus 1px either side of every `max-width`/`min-width` bound found in the page CSS. Data: `../research-data/owid/insight-breakpoints.json`.

| Width | What changes | Matching @media rule |
|---|---|---|
| ≥1281 | Card fixed at 628px (6 of 12 grid columns, starting at column 5), centred | `(min-width: 1281px)` |
| 1280 | Grid columns start shrinking, so the card shrinks with the viewport (604px at 1280, 445px at 961). Header search box narrows from 300 to 212 | `(max-width: 1280px)` |
| 1045 | Header search box collapses to a 36x44 icon | `(max-width: 1045px)` |
| **960** | Card padding 24→16; card widens to 8 of 12 columns (600px at 960); body line height 24.8→24; chart bottom margin 32→24 | `(max-width: 960px)` |
| **768** | Card goes full bleed (width = viewport); breadcrumb hidden; top nav links hidden (hamburger); footer stacks into a column; Copy link becomes full width; carousel heading 24→20 | `(max-width: 768px)` |
| 360–767 | Nothing else moves. The card and chart scale fluidly (chart = viewport − 32) | — |

Other bounds in the CSS (400, 480, 520, 640, 680, 808, 849/850, 1200/1201, 1250, 1441) produced **no visible change to the card** in the sweep. They probably belong to the site header, the footer or other page types **(unverified which)**.

**Touch versus width:** the download button's behaviour depends on input type, not width. In a 360px *mouse* viewport it was still the 92x28 hover-revealed overlay. In the 390px *touch* viewport it was the full-width 40px button. The CSS contains `(hover: none) and (pointer: coarse)` and `(hover: hover)` queries, and these are the likely switch **(the exact rule was not traced)**.

Chars per line at the extremes: about 80 at ≥1281 (580px measure) and about 55 at 961 (397px). At 960 the card jumps to 8 columns, giving 568px (about 78). On phone it is about 49.

---

## 4. Provenance: source, licence and date without heaviness

What was seen:

1. **The date is the kicker.** It is the first thing in the card, at 10px, weight 900, 1px tracked caps, in the secondary blue, with a tiny calendar glyph ("OCTOBER 01, 2026"). It is very small but very dense, so it reads as a label, not as text. In the list view and carousel, recent items use relative dates ("YESTERDAY").
2. **Source and licence live inside the chart image**, as the chart's own footer: "**Note:** Regions follow UN definitions…" / "**Data source:** UN, World Population Prospects (2024)" with "CC BY" right-aligned on the same baseline. The labels "Note:" and "Data source:" are bold and the values are regular, all in grey. See `../screenshots/refs/owid/insight-chart-desktop.png`. So provenance travels with the image when it is downloaded or shared, and costs no DOM space in the card.
3. **The image `alt` repeats it** in words: "...Source: UN, World Population Prospects (2024). License: CC BY." So screen readers get the provenance too.
4. **Authors** appear as a single byline (24px avatar + name in the secondary colour, 14px/500). There is no "By", no affiliation and no title.
5. **Site-wide licence** is stated once, in the page footer ("Our charts, articles, and data are licensed under CC BY…"), not on each card.
6. On topic pages (`/poverty`), live interactive charts show provenance as text below the plot: "**Data source:** World Bank Poverty and Inequality Platform (2026) – Learn more about this data", then "**Note:** …", then "OurWorldinData.org/poverty | CC BY" next to download, share and fullscreen icon buttons. See `../screenshots/refs/owid/poverty-keyinsights-1-phone-portrait.png`.

Why it doesn't feel heavy: there is a single source line, the label is bold and the value regular, it is grey, it sits on the chart's own footer row with the licence as a 2-word tag on the right, and there are no boxes, icons or "Sources" section. The date carries all the "when" information in 13px of height.

---

## 5. Key insights on a topic page (stepping through several)

Screenshots, before and after clicking or tapping the next insight:
- Desktop: `../screenshots/refs/owid/poverty-keyinsights-1-desktop.png` → `../screenshots/refs/owid/poverty-keyinsights-2-desktop.png`
- Phone: `../screenshots/refs/owid/poverty-keyinsights-1-phone-portrait.png` → `../screenshots/refs/owid/poverty-keyinsights-2-phone-portrait.png`
- Thumb strip close-ups: `../screenshots/refs/owid/poverty-keyinsights-thumbs-desktop.png`, `../screenshots/refs/owid/poverty-keyinsights-thumbs-phone-portrait.png`

(Sticky and fixed elements were hidden *only* for these clipped screenshots, because Puppeteer otherwise paints the sticky nav into the middle of a tall clip.)

**The pattern is tabs with headline-only thumbs**, not a carousel and not a list. Markup: `.thumbs[role=tablist]` > `button.thumb[role=tab][aria-selected]`, with `.slide[role=tabpanel][data-active]`. All 5 panels are in the DOM, and only the active one is shown.

| Element | Measured |
|---|---|
| Section heading "Key Insights on Poverty" | Playfair Display 32/40, 600 (phone 26/32.5); margin 48 top, 24 bottom |
| Thumb (tab) | 250x106, padding 16 24, 8px right margin, radius 0. Shows only the insight's headline: Lato 16/24 |
| Inactive thumb | bg `#fff`, 1px border `#ebeef2`, text `#426591`, weight 400 |
| Active thumb | bg `#e7f2ff`, border same colour as bg (after a click the border showed `#c6c6c6`, probably a focus style, **unverified**), text `#1d3d63`, **weight 700, letter spacing −0.2px** |
| Thumb hover | bg `#fff` → `#f2f2f2` (0.2s background-color transition) |
| Strip | Horizontal scroll container (`react-horizontal-scrolling-menu`), `overflow-x:auto`, **no scroll snap**. Desktop: all 5 fit (1290 of 1280px). 24px below the strip |
| Panel (desktop) | 12-column grid. **Left 5 columns: text** (title Playfair 24/32, 700, then paragraphs 16/24). **Right 7 columns: chart** (737x575, 32px top margin). |
| Panel text column | `max-height: 575px; overflow: auto`. Long insights scroll *inside* the box (content was 1447px tall in a 575px box) |
| Panel (phone) | Stacks: title (Playfair 20/26.7) → text box (still `max-height 575, overflow auto`) → chart (358 wide, 32px margins) → full-width Download |
| Next arrow (phone only) | 48x106 white button with a 1px left border, `aria-label="Scroll to next slide"`, pinned at the right of the strip |

**What a click or tap does:**
- The panel swaps in place. The thumb becomes active. **The URL updates** to `?insight=<slug>#key-insights`, so every key insight has a shareable deep link.
- Desktop: the page doesn't scroll. The strip shifts by 5px.
- Phone: the strip scrolls so that **the active thumb is centred** (x=66 of 390, i.e. (390−250)/2 ≈ 70), with the previous and next thumbs peeking in at the edges. In one run the page also scrolled up by about 265px after the tap. This was measured once and the cause was not checked **(unverified)**.
- No transition is set on the slides. The swap looked instant **(not filmed)**.
- No auto-advance: the selection stayed the same after 12 seconds in view.
- Default selection: a plain load with the default headless UA selected the **first** insight. Loads through `scripts/capture-refs.mjs` (custom UA, cookie decline, 2.5s wait) showed the **second** one selected, with `?insight=` already in the URL. **Cause unverified** (possibly the A/B test or a scroll-based hash update).

**Weaknesses on phone (seen):** the 575px text box is a scroll area nested inside the page scroll, so the text is cut mid-sentence with no fade or "more" cue (see `poverty-keyinsights-1-phone-portrait.png`). The thumbs are 106px tall, which uses an eighth of the screen just for navigation.

### The other multi-insight pattern: "Our latest Data Insights" carousel (under each single insight)

Screenshots: `../screenshots/refs/owid/insight-latest-carousel-desktop.png`, after one step `../screenshots/refs/owid/insight-latest-carousel-step2-desktop.png`; phone `../screenshots/refs/owid/insight-latest-carousel-phone-portrait.png`, `../screenshots/refs/owid/insight-latest-carousel-dots-phone-portrait.png`, `../screenshots/refs/owid/insight-latest-carousel-step2-phone-portrait.png`.

This block is part of the A/B experiment (`exp-latest-data-insights-v1--carousel`). It did not render in the plain-UA breakpoint sweep, but did render in the `scripts/capture-refs.mjs` sessions.

- It uses native horizontal scroll with **`scroll-snap-type: x mandatory`** and `scroll-snap-align: start`. Gap 24 on desktop and 16 on phone.
- Desktop card: 845x322, chart thumbnail on the left (290 square), text on the right: kicker date, title 20/24 bold, author 14/21 *italic* 500, then body 14/21. The body is clipped with a fade to the background at the bottom (fade seen in the screenshot; no CSS mask on the body element, so it is probably a pseudo-element **(unverified)**).
- Phone card: 326 wide (`max-width: 330px`) by 538 tall. It stacks chart → date → title (18/21.6) → author → faded body. **The next card peeks in** about 32px from the right edge.
- Snapped (current) card: opacity 1, shadow `0 4px 24px rgba(0,0,0,.08)`, tinted bg `#dbe5f0`. **Other cards: opacity 0.6.** Hover: bg → `#e7f2ff`.
- Controls on desktop: round 40px solid-blue arrow buttons ("Scroll to the previous/next card") overlaid at the card edges. The previous arrow appears only after the first step. Each step moves one card (869px).
- Controls on phone: no arrows. **8 dot indicators** under the cards; the active dot is larger and darker (seen in the screenshot; dot elements were not measured). A "See all Data Insights" outlined button sits top-right on desktop and is hidden on phone.

---

## 6. Interactions and sticky elements

| Element | Hover / tap behaviour (measured before → after) |
|---|---|
| Inline body link | Underline **disappears** on hover (colour unchanged) |
| Byline name | Underline **appears** on hover |
| "Explore more" link | No computed change on the `<a>` **(arrow animation unverified)** |
| Topic pill | bg `#ebeef2` → `#dbe5f0` (0.15s) |
| Copy link button | bg `#dbe5f0` → `#ebeef2` (the reverse of the pill) |
| Chart Download (desktop) | opacity 0 → 1 on hover (0.2s, `cubic-bezier(0.23,1,0.32,1)`) |
| Chart image | Has class `lightbox-image`, so clicking presumably opens a lightbox **(not tested)** |
| Carousel card | bg `#dbe5f0` → `#e7f2ff` |
| Key-insight thumb | bg `#fff` → `#f2f2f2`; selected gets a tinted bg and bold text |

None of these hovers move or scale anything. They are all colour or underline changes, with quick ease-outs.

**Focus:** the focus outline was not styled when focus was set from script: `outline: none`, so keyboard `:focus-visible` styling was not observed **(unverified)**.

**Sticky:**
- Single insight page: **nothing is sticky** (no `position: sticky/fixed` elements with size at load). The site header scrolls away. Two small square buttons (newsletter and feedback) float at the bottom right in the desktop full-page capture. The sweep didn't count them at load, so they probably appear after a delay or scroll **(unverified)**.
- Topic page (`/poverty`): a **sticky section nav** ("Introduction | Key Insights | Data Explorer | Research & Writing | Charts"), `top: 0`, 56px tall on desktop and 48px on phone, light blue-grey background, horizontally scrollable on phone. On phone the data explorer also has a fixed control bar, and the chart search bar is sticky at `top: 48px`.

---

## 7. Why it feels the way it does

A Data Insight feels like one confident sentence with evidence attached. The headline is not a topic ("Median age") but the conclusion ("Europe is older, but Latin America is aging faster"), set in plain bold sans at only 18px. That is barely bigger than the body text, so it reads as a statement rather than a banner. Everything above it (a tiny tracked-caps date) and below it (a small avatar byline) is compressed into about 75px, so the eye drops almost at once onto a big square chart. The chart carries its own serif title, explanation, note, source and licence. The card text never has to say where the data came from, and the chart still makes sense when shared on its own. After that comes ordinary reading: short 2–4 sentence paragraphs at a comfortable 16px, one "explore more" link, and a quiet footer. There are no borders, radii or shadows on the card itself. The frame is just white on light grey, which disappears entirely on a phone, and the only decoration is a hairline around the chart. One dark-blue ink colour for text and a single lighter blue for metadata keep it calm. Interactions are colour-only. On phones OWID barely redesigns: same type sizes, a narrower column, and actions turned into full-width touch buttons. This restraint is why it feels trustworthy rather than "designed".

---

## 8. Notes for our takeaway cards (structure only, no OWID colours)

These are observations to carry into `03-brief.md`, not decisions:
- The order we planned matches OWID: kicker → takeaway headline → figure → 2–4 sentences → source / explore link. OWID puts the **date** in the kicker. We could put "Takeaway 2 of 5" there instead.
- OWID does **not** take the figure edge to edge on phone. It keeps a 16px inset and a hairline outline. Our plan's "edge to edge" is a deliberate difference, not something copied from OWID.
- Provenance: OWID bakes it into the figure. We crop figures from PDFs, so we'll need a DOM source line ("§4.2, Table 3"). OWID's style of a bold label, regular value and grey text on one line, with a short tag on the right, is the model.
- Stepping: OWID uses **tabs with headline thumbs** on topic pages and a **snap carousel with peek, dimmed neighbours and dots** for the latest insights. The carousel is the better phone model; the topic-page tabs' nested 575px scroll box is a phone weakness to avoid. Both keep each item deep-linkable (`?insight=`).
- On a phone, actions become full-width 40px buttons. Hover-only controls (the download overlay) are swapped for visible buttons on touch, based on input type rather than width.
