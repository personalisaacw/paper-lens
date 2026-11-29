# Visual Research & Redesign Plan — Paper Digest Tool

Nov 29, 2026 · @Isaac Wang

## How to use this plan

You are the design engineer for a tool that turns a research paper (an arXiv link, a PDF, or pasted text) into a digest: methodology, takeaways, the authors' view, and an overall summary. Your job is to study three reference sites, write down what you learn, plan how it changes across screen sizes, and then restyle the app. **Every existing feature must still work when you finish.**

**The goal:** the digest should feel like reading a real paper, not a chatbot's answer. It should look researchy, careful and trustworthy, but also modern.

**Work through the phases in order.** Each phase produces a file that the next phase depends on. Don't start writing code before Phase 3's design brief exists.

**Design priorities, in order. When two of them conflict, the earlier one wins.**

1. **Tufte CSS, for the reading surface.** Body text, sidenotes and margin notes, figures, and spacing between sections. Notes need a special plan for phones held upright (portrait), where there's no room for a margin.
2. **Our World in Data (OWID) Data Insights, for takeaway cards.** Their layout: a headline that *is* the takeaway, then a chart or figure, a short explanation, and a link to more. It must work on phones, tablets and desktops, even though OWID's own write-up only shows desktop screenshots.
3. **alphaXiv, for the overall look and app chrome.** Color, navigation, buttons, panels, spacing and density. It's what makes the product feel modern next to the classic Tufte reading surface.

**How the three fit together:** alphaXiv styles the frame around the content (header, sidebar, tabs, controls). Tufte styles the text the user reads. OWID styles the takeaway cards. Don't mix them at random. Each one owns a clear area of the screen.

**Rules that apply throughout:**

- Never remove or break a feature, route, input method, API call or saved state. Restyle and rearrange; don't rewrite the logic unless you have to.
- Work on a new git branch. Commit after each phase and each step of Phase 5.
- Don't copy any site's logo, brand name, wordmark or exact brand color. Learn the techniques and use your own colors.
- Only add a new dependency if it's small and clearly needed. Prefer plain CSS.
- If you're unsure about a product decision, write it in `design/open-questions.md` and keep going with the safest option.

## Phase 1 — Audit the current app

Before changing anything, write down what the app does today, so you can prove at the end that nothing broke. The result of this phase is `design/01-audit.md` plus a set of "before" screenshots.

1. **List every feature.** Go through the codebase and the running app. Record each route or page, every way to provide a paper (arXiv link, PDF upload, pasted text), each kind of digest (methodology, takeaways, the authors' view, overall summary), loading, error and empty states, settings, saved history, export or copy actions, and dark mode if it exists.
2. **Map the components.** List each UI component, its file, and which feature uses it. Mark which ones only display things (safe to restyle) and which hold logic (restyle carefully, don't restructure).
3. **Write a functionality checklist.** One line per user action, each with a pass/fail result, e.g. "Paste arXiv URL → digest renders with all 4 sections." You'll re-run this checklist in Phase 6.
4. **Find the current styling approach.** Is it plain CSS, CSS modules, Tailwind, a component library, or a mix? List any existing design tokens (colors, fonts, spacing). Phase 5 will extend this system, not add a second one alongside it.
5. **Take baseline screenshots** of every main screen with a real digest loaded, at these four viewports:

| Name | Size (px) | Stands for |
| --- | --- | --- |
| phone-portrait | 390 × 844 | iPhone held upright |
| phone-landscape | 844 × 390 | iPhone held sideways |
| tablet-portrait | 820 × 1180 | iPad held upright |
| desktop | 1440 × 900 | Laptop or monitor |

Use a headless browser that can take screenshots, such as Playwright. Save the images to `design/screenshots/before/<screen>-<viewport>.png`. Write the capture script once, in `design/capture.mjs`, and reuse it in Phases 2 and 6.

## Phase 2 — Visual research

Open each site at all four viewports from Phase 1, take screenshots, and use the browser's computed styles to record exact values. Don't rely on memory of what these sites look like. The result of this phase is `design/02-research.md` and the images in `design/screenshots/refs/`.

**For each site, record:**

- Screenshots: the full page and close-ups of the key components, at all four viewports.
- Extracted values: run `getComputedStyle` on the body text, headings, links, notes, cards, buttons and page background. Record font family, size, line height, weight, letter spacing, color, max-width, padding, margins, border color and width, border radius, and shadow.
- Layout: how wide the text column is (in px and in characters per line), how much empty space surrounds it, and the CSS breakpoints where the layout changes. To find the breakpoints, slowly resize the window from 1440px down to 360px and note each width where something moves.
- Interactions: what happens on hover and tap, what opens or expands, and what stays fixed while you scroll.
- Plain-English notes: what makes the page feel the way it does, in one short paragraph per site.

### 2a. Tufte CSS (priority 1: reading surface and notes)

URL: https://edwardtufte.github.io/tufte-css/ (the source is at https://github.com/edwardtufte/tufte-css; read `tufte.css` directly).

- Study the sidenotes (numbered) and margin notes (unnumbered, marked ⊕) on desktop. Record the main column width, the note column width, the note font size, and how each note lines up with the line that references it.
- **Most important:** shrink the window below Tufte's breakpoint (about 760px; confirm it in `tufte.css`). Record exactly what happens. The notes are hidden, and tapping the number or ⊕ shows the note inside the text, using a hidden checkbox and no JavaScript. Screenshot both states (closed and open) at phone-portrait.
- Also study the full-width figures, figures placed in the margin, `newthought` small caps at the start of sections, epigraphs, and how headings are styled.
- Judge the portrait experience honestly. Is the tap target big enough (at least 44 × 44px)? Is it clear the number can be tapped? Does the expanded note look different enough from the main text?

### 2b. Our World in Data (priority 2: takeaway cards)

URLs: https://ourworldindata.org/data-insights (the list of insights) and any single insight opened from it. For background, read https://ourworldindata.org/launching-data-insights (it explains the format) and https://ourworldindata.org/redesigning-from-one-to-two-columns (topic pages that open with "key insights").

- Break one insight into its parts: the headline (which states the takeaway), the chart, the short body text, the source line, and the links to explore more. Record the order, sizes and spacing.
- Capture the same insight on a phone held upright. Their write-up only shows desktop. Record what changes: does the chart go edge to edge, does the text column shrink, where do the links and source line end up?
- Look at the "key insights" block at the top of a topic page, e.g. https://ourworldindata.org/poverty. Note how they let readers step through several insights (tabs, a list, or a carousel) and how that changes on a phone.
- Record how they show where the data came from (source, license, date) without making it heavy.

### 2c. alphaXiv (priority 3: overall look and feel)

URLs: the home feed https://www.alphaxiv.org, a paper page (https://www.alphaxiv.org/abs/2411.01281), and its blog overview (https://www.alphaxiv.org/overview/2411.01281). Swapping `arxiv` for `alphaxiv` in any arXiv URL opens the same paper there.

- Extract the full palette: page background, panel backgrounds, text grays (usually 3–4 shades), border color, accent color(s) and where each accent appears. Turn on dark mode if it exists and record that palette too.
- Extract the type system. Which font is used for the app chrome (buttons, nav, labels) and which for paper content or the overview? Record the size steps (e.g. 12 / 14 / 16 / 20 / 28px) and weights.
- Measure spacing. Find the base spacing unit (often 4px or 8px) by comparing padding and gaps. Record border radius values and whether shadows or borders separate panels.
- Describe the layout at each viewport: the sidebar, the paper view, the side panels, the toolbar, and how they collapse on a phone.
- Study how the overview shows the paper's figures, equations and section structure, and how it links back to the original paper.
- List the small details that make it feel modern: e.g. thin borders instead of shadows, muted grays, a single accent color, tight labels in small caps or uppercase, monospace for IDs and metadata, quiet hover states, subtle animation. Confirm each one by looking. Don't assume.

### 2d. Optional quick looks (spend 10 minutes or less on each)

- **Semantic Reader** (any arXiv paper's "Read" button on semanticscholar.org): highlights labeled Goal / Method / Result, and citation cards that pop up inline.
- **Gwern.net** (e.g. https://gwern.net/design): sidenotes on desktop and how notes show up on a phone.
- **Distill.pub** (any article, e.g. https://distill.pub/2017/momentum/): the author and affiliation block, and citations that preview on hover.

## Phase 3 — Analysis and design brief

Turn the research into rules you can build from. The result is `design/03-brief.md`, which every later step must follow.

### 3a. Explain why alphaXiv feels researchy *and* modern

Write one paragraph for each of the topics below. Every claim must point to a value you measured or a screenshot you took. The user specifically asked for this analysis.

- **Color:** how much of the screen is neutral versus accent color, how warm or cool the grays are, and what the accent color is used to signal.
- **Typography:** how the UI font and the content font divide the work, and how size and weight create hierarchy without heavy styling.
- **Spacing and density:** whether it's compact or airy, and whether a consistent spacing unit keeps the layout calm.
- **Surfaces:** borders versus shadows, corner rounding, and how panels are kept separate.
- **Signals of research:** metadata (arXiv IDs, dates, authors, categories), the paper's own figures and equations, section numbers, and links back to the source.
- **Signals of modern:** the app-like layout, quick interactions, restraint, and the use of dark mode.

End with **"Five things we will copy"** and **"Three things we will avoid."**

### 3b. Combine the three references

Tufte is classic and serif; alphaXiv is modern and app-like. Write down how they combine:

- **Reading surface (Tufte):** a serif body font, about 60–75 characters per line, generous line height, notes in the margin, and few colors.
- **Chrome (alphaXiv):** a sans-serif UI font, its type sizes and spacing unit, borders, and the accent color used sparingly.
- **Takeaway cards (OWID):** use the brief's tokens (below), but follow OWID's structure: headline, then figure, then text, then source.
- **Shared across all three:** one set of neutral colors, one accent color, and one spacing scale.

### 3c. Write the design tokens

Define every value as a CSS custom property, or in the app's existing token system if it has one:

- **Colors:** background, surface, surface-raised, text-primary, text-secondary, text-muted, border, accent, accent-muted, highlight-goal, highlight-method, highlight-result. Define all of them for both light and dark mode.
- **Fonts:** a serif for reading (e.g. a free font such as Source Serif 4, Newsreader or ET Book), a sans-serif for the UI (e.g. Inter or IBM Plex Sans), and a monospace for IDs and metadata.
- **Type scale:** a set of fluid sizes using `clamp()`, so text scales smoothly between phone and desktop.
- **Spacing scale:** steps based on the unit you measured (e.g. 4, 8, 12, 16, 24, 32, 48, 64px).
- **Border radius, border width, and the transition duration.**
- **Breakpoints:** taken from Phase 4.

Check contrast for every text color. Normal text needs at least 4.5:1 against its background, and muted text at least 3:1 when it's only used for non-essential metadata.

### 3d. Write a spec for each component

For each component, describe its structure, its tokens, and its behavior at every breakpoint:

- App shell and header
- Paper metadata header: title, authors, venue, date, arXiv ID, and a link to the source
- Digest section tabs or navigation (methodology / takeaways / authors' view / summary)
- Body text and headings
- Sidenote and margin note
- Takeaway card
- Figure and equation blocks
- Citation or source references that link back to the section of the paper they came from
- Loading, error and empty states

Based on the audit, also list each existing component that has to change and how.

## Phase 4 — Plan for each screen size

The styles stay the same on every screen. What changes is where things go. Add the final version of this plan to `design/03-brief.md` as a section called "Responsive behavior." Start from the defaults below, then adjust them to match what you measured in Phase 2.

### Breakpoints

Choose breakpoints based on **available width and the shape of the screen**, not on device names. Use `min-width` media queries, starting from the smallest screen. Add `(orientation: landscape) and (max-height: 500px)` for phones held sideways, which are wide but very short.

| Element | Phone portrait (under 600px) | Phone landscape and small tablet (600–1023px) | Tablet landscape and desktop (1024px and up) |
| --- | --- | --- | --- |
| Layout | One column, 16–20px side padding | Text column plus a narrow note column once the width is about 760px or more | Text column of about 65 characters plus a note column; optional sidebar for the table of contents |
| Sidenotes and margin notes | Hidden behind a tap target; open inside the text (see below) | In the margin if a 60-character column plus a 180px or wider note column fits; otherwise same as portrait | In the margin, lined up with the line that references them |
| Takeaway cards | Stacked full width; figure edge to edge; headline above the figure | Two columns if each card is at least 320px wide; otherwise stacked | Grid of 2–3 cards, or a featured card plus a list, based on what OWID does |
| Digest section navigation | Sticky segmented control or scrollable tabs at the top, under 48px tall | Same, or a compact sidebar when sideways | Left table of contents or tabs, alphaXiv-style |
| Paper metadata header | Title, first author + "et al.", year; tap to show everything | Full author list on one line that shortens with "…" if needed | Full metadata, the arXiv ID in monospace, a source link |
| Figures and equations | Full width; wide equations scroll sideways inside their own box | Full width of the text column | Text width, or wide enough to extend into the margin |
| Sticky elements | No more than one, and it hides when you scroll down | **Phone held sideways: nothing sticky**, because there's too little height | Header and table of contents can stay fixed |

### Notes when the phone is held upright

This is the case the user flagged. Start with Tufte's own approach and improve it:

1. **Default: the note expands inside the text (Tufte's checkbox pattern).** Tapping the superscript number or ⊕ opens the note in a box directly below the current paragraph. Give it a different background, a left border in the accent color, and the smaller note font. Tapping again closes it. This keeps the reader in place and needs no JavaScript.
2. **Improve the tap target.** Make the visible marker obvious (a small accent-colored chip with the note number). Pad the tappable area to at least 44 × 44px without changing the line height. Add `aria-expanded` and `aria-controls`, and make sure it works with the keyboard.
3. **Long notes (over about 60 words):** open them in a bottom sheet instead, so the paragraph isn't pushed far down the screen. Pick the cutoff based on what you saw in testing and write it in the brief.
4. **Notes index:** offer a "Notes" list at the end of each section, linked both ways, for readers who'd rather read every note at the end.
5. **Phone rotated sideways:** if the margin fits (see the table), the same notes move to the margin. Use the same HTML and switch only with CSS. Don't keep two copies of the notes.

Describe all five of these choices in the brief before you code them, and record which pattern you picked for each case and why.

### Takeaway cards on a phone held upright

- Order: a small kicker label (e.g. "Takeaway 2 of 5"), the headline (which states the takeaway, 2 lines or fewer if possible), the figure or chart (edge to edge, 16:10 or taller), 2–4 sentences of body text, then a source line linking to the section of the paper it came from (e.g. "§4.2, Table 3").
- Stepping through several cards: a vertical stack by default. Use a horizontal swipe carousel only if the Phase 2 research shows OWID or alphaXiv use one well. If you do, show a progress indicator ("2 / 5") and make sure every card can be reached without swiping.
- If a takeaway has no figure, don't add a decorative image. Show a pull-quote or key number from the paper in its place, styled like the figure area.

### Check before moving on

For every component spec from Phase 3, confirm there's a stated behavior for all four viewports. Also confirm the reading column never goes over 75 characters per line or under 45.

## Phase 5 — Build it

Build in the order below. Each step is a small commit. After each step, run the Phase 1 checklist for the parts you touched and take screenshots at all four viewports before moving on.

1. **Tokens and fonts.** Add the brief's tokens (light and dark mode) and load the fonts with `font-display: swap`. Make no visual changes beyond replacing hard-coded values with tokens. Check that nothing looks broken.
2. **Typography.** Apply the type scale, the serif to reading areas, the sans-serif to chrome, and the monospace to IDs and metadata. Set line heights and the reading column's maximum width (about 65 characters, in `ch` units).
3. **Layout shell.** Build the grid for the text column, note column and sidebar, using CSS Grid and the Phase 4 breakpoints. Also add the phone-landscape rule that turns off sticky elements.
4. **Notes component.** Build one note component that renders in the margin on wide screens and expands inside the text in portrait, with the bottom sheet for long notes. Wire it into the digest output. If the digest is AI-generated text, have it output note markers in a format the renderer can turn into this component, and don't change the meaning of the content.
5. **Takeaway cards.** Build the OWID-style card and the layout for a set of cards at each breakpoint. Connect them to the existing takeaways data without changing its shape. If a field is missing (e.g. no figure), use the fallback described in Phase 4.
6. **Chrome, alphaXiv style.** Restyle the header, navigation, tabs, buttons, inputs, and the loading, error and empty states. Use borders instead of heavy shadows, the accent color sparingly, quiet hover states, and transitions of 150ms or less. Respect `prefers-reduced-motion`.
7. **Signals of research.** Add or restyle the paper metadata header and the links back to the source ("§3.1" chips that link to the paper's sections). Show the paper's real figures and equations wherever the app already has them. Render equations with the library the app already uses, or KaTeX if it has none.
8. **Dark mode.** Check every component in dark mode at all four viewports. Highlight colors and accent colors usually need their own dark versions.

**Things to avoid** (they make an app look AI-generated): emoji in headings, gradient "AI sparkle" decoration, overly rounded bubble cards, chat-bubble layouts for the digest, stock icons used in place of figures, and bold text all through a paragraph.

**If a design change would mean changing a feature's logic, stop.** Write it in `design/open-questions.md`, choose the version that keeps the feature working, and continue.

## Phase 6 — Check the work

The redesign is done when every item below passes. Write the results to `design/06-verification.md`.

- [ ] **Functionality:** the full Phase 1 checklist passes, with no feature, route, input method or saved state lost.
- [ ] **Screenshots:** take "after" screenshots with the same script and screens as Phase 1, saved to `design/screenshots/after/`. Put each before and after side by side and write one line about each pair.
- [ ] **Matches the brief:** go through each component spec and each row of the Phase 4 table at all four viewports. List anything that differs and fix it, or record why it differs.
- [ ] **Notes in portrait:** open, close and use the keyboard on a short note and a long note at 390 × 844, and confirm the same notes move to the margin at 844 × 390 and 1440 × 900.
- [ ] **Takeaway cards:** check them with a figure, without a figure, with a long headline, and with a single card. Every card can be reached without swiping.
- [ ] **Accessibility:** contrast meets the Phase 3 targets in light and dark mode; tap targets are 44px or larger; all controls work with the keyboard and show a visible focus ring; there's a logical heading order; no information depends on hover alone.
- [ ] **Performance:** no more than two font families plus a monospace font loaded, no layout jumps when fonts load, and Lighthouse performance and accessibility scores are no worse than before.
- [ ] **Look and feel:** look at the after screenshots next to the Phase 2 reference screenshots. Write a short note on whether the result reads like a paper (Tufte), presents takeaways like OWID, and feels as modern as alphaXiv, and what's still missing.
- [ ] **Fresh review:** if you can start a separate reviewer agent, give it only the brief and the after screenshots and ask what looks off or AI-generated. Fix what it finds.

### Deliverables

| File | What it contains |
| --- | --- |
| `design/01-audit.md` | Feature list, component map, functionality checklist |
| `design/02-research.md` | Notes and measured values for each site |
| `design/03-brief.md` | alphaXiv analysis, design tokens, component specs, responsive behavior |
| `design/06-verification.md` | Checklist results and before/after notes |
| `design/open-questions.md` | Decisions left for the owner |
| `design/screenshots/` | `before/`, `refs/`, `after/` at four viewports |
| Code changes | One commit per Phase 5 step on the redesign branch |

Finish with a short summary for the owner: what changed, which patterns you chose for notes in portrait, and the open questions.
