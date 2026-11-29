# Phase 2d: quick looks (Gwern, Distill, Semantic Reader)

Captured 2026-11-29 with headless Edge (Puppeteer). Scripts: `design/scripts/extra-gwern.mjs`, `extra-distill.mjs`, `extra-distill-probe.mjs`, `extra-semreader.mjs`. Raw measurements: `design/research-data/extra/{gwern,distill,semreader}-closeups.json`. All sizes are CSS px. "Not verified" means I did not measure or see it.

Context for Paper Lens: term notes (desktop vs phone), the author and affiliation block, citation previews, and labelled highlights.

---

## Gwern.net (https://gwern.net/design)

**Setup note:** headless Edge reports `prefers-color-scheme: dark`, so Gwern rendered dark by default. The close-ups below force light mode. (The earlier 4-viewport captures in this folder are in dark mode.)

### Sidenotes on desktop

- **They only appear at 1761 px and wider.** The stylesheet has `(min-width: 1761px)` / `(max-width: 1760px)` breakpoints. At 1440×900 there are 0 visible `.sidenote` elements, so notes are footnotes at the end plus popups. At 1920×1080 there are 11 visible sidenotes.
- **Columns at 1920:** main text `#markdownBody` is 895 px wide at x=513. The right sidenote column is 397 px wide at x=1472, so there's a **64 px gutter** after the main column. The left sidenote column has 0 width on this page, so only the right column is used.
- **Type:** body is Source Serif 4, **19 px / 31 px**, justified, black. Sidenotes are the same face at **17 px / 26 px**, colour black. That's a drop of about 2 px, not a jump to small print.
- **Alignment:** the first note's top (y=2289) is within 3 px of its marker line (y=2286), so each note sits level with its reference. Notes are pushed down when they would collide: note 2 starts well below note 1.
- **Note number:** a small box (36×35) with a 1 px dotted `#aaa` border on the top and left, text `#333`. Each note ends with a dotted rule plus tiny back (←) and down (↓) link buttons.
- **Long content:** a note can hold a blockquote, which renders as a light grey inset box inside the column (see note 2 in the screenshot).
- **Justification:** the sidenotes look justified in the screenshot, but the computed `text-align` on the wrapper reads `start`. I didn't measure the inner text, so treat this as not verified.
- **In-text marker:** superscript, 20 px, colour `#333`, padding `0 1px`, about 11×28 px.
- **Hover at 1440:** hovering marker 1 drew a box outline around it, but no popup appeared within 2 s in headless mode. I didn't verify whether the popup appears after a longer delay or needs a real pointer.

Screenshots: [sidenotes at 1920](../screenshots/refs/extra/gwern-sidenote-desktop-1920.png), [same spot at 1440, no sidenotes](../screenshots/refs/extra/gwern-sidenote-desktop-1440.png), [hover at 1440 (marker outlined, no popup)](../screenshots/refs/extra/gwern-footnote-hover-desktop-1440.png), [hover at 1920](../screenshots/refs/extra/gwern-footnote-hover-desktop-1920.png)

### Notes on phone (390×844)

- **Before the tap:** no sidenotes are visible. The marker is a plain superscript `1` with an underline.
- **Marker tap target:** **10.2 × 25 px** (font 18 px, padding `0 0.9px`, margin-left 2.25 px). That's far below the 44 px guideline. In practice it's hard to hit.
- **After the tap:** the note opens as a **"popin"** right under the line, spanning the full width. The page behind is dimmed grey, and the marker gets a box outline. The popin has a tab-like title bar ("Footnote #1"), plus an eye-slash icon and a boxed × close button on the right. The body is serif at reading size with a 1 px border. The URL changed to `#;fnref1`, but the page did not jump to the footnotes section.

Screenshots: [phone before tap](../screenshots/refs/extra/gwern-footnote-phone-before.png), [phone after tap](../screenshots/refs/extra/gwern-footnote-phone-after.png)

### Ideas worth borrowing

- **Notes beside the text only when there's room.** Use a separate column with its own breakpoint and a gutter of about 64 px. Below that width, show the note inline under the tapped line rather than jumping to the bottom of the page.
- **On a phone, open the note in place, full width, with a labelled title bar and a clear close button.** Dim the page behind it so the note is clearly "on top". (Our term notes could use the same pattern, with the term as the title.)
- **Keep notes only slightly smaller than the body** (17 vs 19 px), and put dotted rules between them so a stack of notes stays readable. **Avoid** Gwern's tiny tap target: make our term markers at least 44 px tall to tap (padding or a larger hit area).

---

## Distill (https://distill.pub/2017/momentum/)

**Setup note:** this article uses the **older 2017 template** (`dt-byline`, `dt-cite`, `dt-fn`, `<meta name=viewport content="width=1080">`). Newer Distill articles use `d-byline` / `d-cite` with a different layout, which I didn't check.

### Byline block (author, affiliation, date, citation)

- **Position:** a full-width strip under the hero figure. It's 984 px wide with a **1 px top border `rgba(0,0,0,0.1)`** and padding `12px 0`, and it's 61 px tall.
- **Layout:** three short columns, centred and separated by thin vertical rules: **author + affiliation**, then **date** ("April. 4 / 2017"), then **"Citation:" / "Goh, 2017"**.
- **Type:** system sans (`-apple-system, system-ui, Roboto`), **12 px / 18 px**, colour **`rgba(0,0,0,0.5)`**. The author name is `text-transform: uppercase` (GABRIEL GOH) and the affiliation (UC Davis) is a normal-case link underneath. In the screenshot the citation column is a muted blue. I didn't measure its exact colour.
- **Contrast with the title:** the title is Hoefler Text **56 px / 56 px**, letter-spacing −1.12 px, `rgba(0,0,0,0.8)`, and the body is Georgia 20 px / 31 px. So the metadata is deliberately small, sans and grey under a large serif title.

Screenshots: [byline, desktop](../screenshots/refs/extra/distill-byline-desktop.png), [byline, phone](../screenshots/refs/extra/distill-byline-phone.png)

### Citation and footnote hover previews

- **Citation marker:** bracketed numbers "[1, 2, 3]" inline in the body font, colour **`rgba(5,57,97,0.7)`** (muted navy), about 56×22 px. The page has 20 citations and 11 footnotes.
- **Hover box (desktop):** appears below and to the right of the marker. It's **650 px wide**, white, with a **1 px solid `rgba(0,0,0,0.25)`** border, **radius 3 px**, shadow **`0 2px 10px 2px rgba(0,0,0,0.2)`** and padding **18 px**. Text is system sans 16 px / 24.8 px. Each reference shows a **bold title**, a "[PDF]" link, authors, venue/pages/year, and a DOI link. A multi-reference citation lists all of them (410 px tall for 3 references).
- **Footnote hover:** the same box (650×112). The footnote marker is a superscript, only **7×22 px**. The footnote text can itself contain a citation ("See [4]").

Screenshots: [citation hover, desktop](../screenshots/refs/extra/distill-citation-hover-desktop.png), [footnote hover, desktop](../screenshots/refs/extra/distill-footnote-hover-desktop.png)

### On phone (390×844)

- Because of `viewport width=1080`, the phone shows the **desktop layout zoomed out** (inner width 1154 CSS px). Body text is very small on screen and there's no mobile layout.
- **Tapping a citation opens the same hover box** (592×484 CSS px, shown at about a third of the size on screen). The URL didn't change. The citation marker is 55.5×22 CSS px, which is roughly 19×8 points on the real screen.

Screenshots: [phone before tap](../screenshots/refs/extra/distill-citation-phone-before.png), [phone after tap](../screenshots/refs/extra/distill-citation-phone-after.png)

### Ideas worth borrowing

- **A one-line metadata strip under the title:** small (12 px) grey sans, columns separated by hairlines, with the author in small caps or uppercase, the affiliation beneath, then the date, then "Cite". It's quiet but complete, and it contrasts with a large serif title. It fits our paper header (authors, affiliations, arXiv ID, date).
- **A citation preview that is a mini reference card:** bold title, authors, venue + year, plus action links (PDF/DOI). For us, the actions would be "open on arXiv" and "explain this paper". Use a light border, small radius and soft shadow, not a heavy modal.
- **Avoid:** a fixed-width viewport and hover-only previews. On a phone, previews must be tappable and sized for the phone.

---

## Semantic Reader (https://www.semanticscholar.org/reader/204e3073870fae3d05bcbc2f6a8e263d9b72e776), signed out

Both features worked **without signing in**. The cookie banner was hidden with CSS, not accepted or declined. "Sign In" and "Create Free Account" stay in the header, but no sign-in prompt appeared.

### Skimming Assist (labelled highlights)

- The right-edge rail button "Skimming Assist" (aria: "Highlight key points of this paper") opens a **"Skimming Highlights"** side panel, with the subtitle "AI-generated highlighting to support skimming".
- **Off by default:** the panel opens with "Enable Skimming" switched off. Turning it on checks three categories, each with a count, a one-line description and an example chip:
  - **Goals (7 highlights):** "Paper objectives are highlighted in blue." Example: "In this work, we propose…"
  - **Methods (23 highlights):** "Methods used are highlighted in orange." Example: "The methods used…"
  - **Results (5 highlights):** "Paper results are highlighted in pink." Example: "Our results show…"
  - Plus **"Show Margin Flags"** ("Label highlight types in the margin", on by default) and **"Number of Highlights"** (a dropdown set to "Few Highlights", with "Decreasing highlights may leave some details out").
- **Measured colours** (the same hue at three alpha levels):
  - Goal/objective `rgb(0,177,253)`, Method `rgb(254,97,0)`, Result `rgb(220,38,127)`
  - **On-page highlight fill at alpha 0.10**, the legend example chips at 0.10, and stronger variants at 0.22 and 0.80 (used in the legend and the flags)
  - The text stays black, and highlights are background tints over the PDF text boxes, with no underline.
- **Margin flags:** arrow-shaped tags in the left page margin labelled **"Goal", "Method" and "Result"**. Each is a light tint of its colour with a darker outline. Judging by eye from the screenshot, each is roughly 60×20 px (not measured). Each sits level with the first line of the highlighted passage. Counts on page: 5 Goal, 19 Method and 5 Result flag elements.
- Panel type: Roboto 14 px, text `rgb(46,65,79)`, secondary text `rgb(83,100,121)`, link and accent blue `rgb(24,87,182)`. I didn't measure the heading sizes.

Screenshots: [panel, off by default](../screenshots/refs/extra/semreader-skimming-panel-desktop.png), [highlights on page 1 (abstract)](../screenshots/refs/extra/semreader-skimming-highlights-desktop.png), [Goal and Method flags in the intro](../screenshots/refs/extra/semreader-skimming-goal-method-desktop.png)

### Citation Cards

- **In-text citations:** markers like "[13]" in blue `rgb(24,87,182)` with a **dotted underline**. The link box is only **13.3×9.1 px** at 100 % zoom. There's also a hidden accessible button per citation ("Citation Card: 13"). The page has 95 citation links.
- **Hover (1.5 s) did not open a card. Click did.**
- **Card:** a popover below the marker with a small pointer, **420×415 px**, white, **4 px solid blue top border `rgb(24,87,182)`**, radius 0, Roboto 14 px. I measured only the top border. `box-shadow` on `.cl-popover__content` is `none`, but the screenshot shows a soft shadow, so it probably comes from a parent element (not measured). Contents, top to bottom:
  1. the paper title as a blue link (larger)
  2. author names as grey **chips**
  3. the venue as an underlined link, "·", then the date
  4. a grey **"TLDR"** label, a one-sentence AI summary, and "Expand"
  5. two orange-outlined **count chips** (citations 115,030; influential citations 10,459, by icon)
  6. "Something not right? Contact Us"
  7. a footer action bar: **Save To Library | Create Alert | Cite**

Screenshots: [citation card](../screenshots/refs/extra/semreader-citation-card-desktop.png), [hover only, no card](../screenshots/refs/extra/semreader-citation-hover-desktop.png)

**Not checked:** Semantic Reader's phone behaviour for these features. The earlier phone captures exist, but I didn't try the features there.

### Ideas worth borrowing

- **Three labelled highlight types, each one hue in three strengths:** 10 % fill on the text, a stronger tint for the margin label, solid for the swatch. Pair them with a **small text label in the margin** so colour is never the only signal. The legend explains each colour in plain words with an example. This maps directly onto our breakdown sections (question / method / result).
- **A citation card that shows the essentials first:** title, author chips, venue + date, a one-line TLDR, then counts and actions at the bottom. For Paper Lens the TLDR line is the "plain-language explanation", and the actions are "open" and "explain".
- **Let the reader control the density** ("Few Highlights" vs more) and leave highlights **off until asked**. Also note what to avoid: tiny citation hit areas (13×9 px) and click-only discovery with no hover hint.
