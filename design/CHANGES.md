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

### Steps 2–5: Reading column, sidenotes, finding cards, phone-landscape fix

These steps were built together because they share the new reading-column container. All changes are in `artifact/index.html`, and `mac/public/index.html` was rebuilt from it.

- **Reading column container.** The paper column (`<div class="col">`) is now a CSS container. Sidenote placement switches on the column's own width (660px or more → notes in the margin), not on the screen width. This matters because the desktop margin-note panel takes up part of the screen.
- **Desktop panel** is now 320px wide (was 370px), with a 32px gap (was 40px). That leaves room for a 200px sidenote gutter while keeping the text at about 62 characters per line.
- **Page side padding** is capped at 72px (`clamp(16px,5vw,72px)`), so very wide screens don't squeeze the column. At 1920px the text was narrowing to about 56 characters per line.
- **Sidenotes (Tufte).** The first use of each glossary term in the breakdown gets a numbered gloss: the term in bold plus its "meaning in this paper".
  - *In the margin* (desktop, tablet portrait, phone landscape): 13.5px serif in the muted colour, with a superscript number. A small script (`snLayout`) nudges notes down so they never overlap, and re-runs whenever the article changes size (folding sections, fonts or maths loading, resizing).
  - *Narrow column* (phone portrait, and roughly 961–1060px wide with the panel open): a red number chip with a 44×44px tap area. Tapping opens the note directly below the line, in a tinted box with a red left rule. Tapping again closes it. `aria-expanded` and `aria-controls` are set, and the marker is a real `<button>`, so it works with the keyboard.
  - Each term is glossed once per paper. Not glossed: the title, headings, tables, glossary chips, the bridge box and badges.
  - Sidenote text is left out of `texText`, so it never leaks into highlight-to-ask quotes or context.
  - Tapping the highlighted term itself still opens the full margin note (levels, origin, Dive in). Nothing about that behaviour changed.
- **Finding cards (OWID).** Results now render as cards: "Finding *n* of *N*", then the finding as the headline (serif, 18.5px, regular weight, terms still tappable). When a finding names a figure, table or equation that's in the breakdown ("Table 2", "Eq. 1"), a "See Table 2 ↓" link opens and scrolls to that card. Equation and figure cards now have ids (`ref-table-2`, …) so the links can find them. The visual treatment (border, left rule, headline size) is provisional, `TBD-PHASE2`.
- **Phone held sideways:** the contents bar is no longer sticky when the screen is landscape and 500px or less tall. It used to cover about 14% of the screen.
- **Research signal:** the arXiv id in the paper header uses IBM Plex Mono, loaded with the other Google Fonts.
- **Tests:** `tests/ui-test.mjs` now passes fully at 390, 844×390 and 1440. The scroll check waits for smooth scrolling to finish. `server-test.sh` (26/26) and `browser-test.mjs` (Mac build, sign-in, adapter) still pass. The build.py patches all still match.
- **Not built, waiting for the research:** Step 6 (restyling the chrome to the alphaXiv look) and the final look of the cards and sidenotes. See `03-brief.md` §3a.

## Phase 2 complete: research merged

- Merged the owner's `design-research` branch: Tufte, OWID and extras research, with scripts and data. The reference capture script moved to `design/scripts/capture-refs.mjs` (it clashed with `design/capture.mjs`). The `.playwright-mcp/` logs and `tests/package-lock.json` were left out and are now ignored.
- **alphaXiv from phone screenshots** (`research/alphaxiv.md`). Headless capture of the paper page and overview only ever got Cloudflare's check page, so the owner sent 29 phone screenshots. Each one is labelled by screen, function and design. The write-up includes a portrait vs landscape table, colours sampled from the pixels, measured type and spacing, why it feels researchy and modern, its weaknesses, and answers to the brief's seven questions. Screenshots are in `screenshots/refs/alphaxiv/phone/`; sampling scripts are `scripts/alphaxiv-phone-*.py`.

## Phase 3–5: mobile visual pass (960px and under; desktop unchanged)

Decisions are in `03-brief.md` §5. All of it is CSS inside `@media (max-width: 960px)`, plus a few small markup and JS changes that render the same as before on desktop.

- **Palette:** warm neutrals and a two-tone accent, following alphaXiv's structure but keeping the CLAUDE.md colours. Light mode keeps ink `#16181c` and red `#b31b1b`. Dark mode moves to warm black `#0f0d0d` with a pastel accent `#f4b0aa` and dark text on accent fills. New tokens: `--on-red`, `--red-tint`, `--rail`.
- **Header:** the ink band is gone on phones. The header is page-coloured with a hairline, the intake reads as a composer (rounded outlined input, primary pill, filled secondary pills) and the tagline is hidden.
- **Navigation follows orientation, like alphaXiv.** Upright, Reader / Trail / Notebook become a **bottom tab bar** (60px plus the iPhone home-bar area). Sideways, they become a **left rail** (76px plus the notch). The active tab is an accent tint. The buttons now carry small inline icons, which are hidden on desktop.
- **Margin note:** upright, it's an **inset bottom sheet** above the tab bar (8px inset, 20px corners, hairline border). Sideways, it's a **right side panel**, up to 460px wide. The closed sheet is now `visibility:hidden`, so it can't be tabbed into or show in full-page captures. The header stays on one line.
- **Contents bar and level switch** became segmented controls (surface track; active = page colour with accent text).
- **Paper header:** authors are **chips** on phones. The markup is now spans with separators, so desktop shows the same text as before. The serif title is 30/37 upright and 28/35 sideways. The TL;DR is a plain lead paragraph with no red bar.
- **Labels:** section labels, "Where this idea comes from", the bridge label and notes headings are muted tracked caps. Protocol step numbers are muted. Red is now only on things you can tap.
- **Finding cards (OWID):** no frame on phones. Hairlines between findings, a tracked-caps kicker and a serif 600 headline. The evidence link now reads "Evidence: Table 2 ↓".
- **Sidenotes (Tufte verdict):** on a narrow column, the note now opens **after its paragraph** instead of mid-sentence. The note element moves there and moves back to the margin if the screen gets wider. It's still left out of highlight-to-ask quotes.
- **Selection bar** stays clear of the tab bar and the rail.
- **No floating buttons:** alphaXiv's cover the text; we don't add any.
- `design/capture.mjs` now also captures dark viewport shots of the reader top and the margin note. Comparison sheets are in `screenshots/compare-alphaxiv-mobile*.png`.
- **Tests:** `ui-test.mjs` passes at 390×844, 844×390 and 1440×900. `browser-test.mjs` passes, `server-test.sh` passes 26/26 and `build.py` applies cleanly. Desktop screenshots match the previous ones apart from sub-pixel kerning in the authors line.

## Follow-ups from the owner (2026-11-29)

### Intake folds away on phones
- When a real paper is open (anything but the built-in sample), the intake (heading, link box, upload, paste, status) is hidden at 960px and under. A **"New paper"** pill in the header brings it back and puts the cursor in the link box. The pill reads "Hide" while the intake is open. Opening a different paper folds it again. Desktop is unchanged.
- The sample paper keeps the intake open, so first-time users still see where to paste.

### Page references [pN]
- **Prompt:** when the paper text has `[[Page n]]` markers (PDF reads, and text with page markers), Claude now ends each item in question, hypothesis, background, design ("why"), protocol ("what"), results and limits with `[p3]` or `[p3-4]`. Without page markers it writes none. No schema change: references live inside the existing text fields, so saved papers still render exactly as before.
- **Rendering:** `rich()` turns `[p3]` into a small accent button, raised like alphaXiv's, with a 44px tap area. It's left out of highlight-to-ask quotes.
- **Tap a reference:** a full-screen page viewer opens. If the PDF is loaded in this session, the page is drawn from it (same `cropCanvas` as the figure snaps). Otherwise it explains that the PDF isn't loaded and offers "Open the PDF at page N" (arXiv, `#page=N`). Close or Escape returns to the reader.
- The sample paper now has page references on its question, protocol and results (Attention Is All You Need, arXiv v7 page numbers).
- `window.__paperLens.state` exposes app state read-only, for the UI tests.
- **Tests:** `ui-test.mjs` now checks references, the viewer and intake folding at all three sizes. All pass, along with `browser-test.mjs` and `server-test.sh` (26/26).

### New logo: A · Lens (owner's pick)
- The mark is now a ring with a handle, a faint text line running through it, and one red line in focus. The source is `design/logos/app-icon.svg`; the other ideas are in `design/logos/`.
- **Applied to:** the favicon (artifact), the header mark, the Mac sign-in page (`LOGO` in `mac/server.mjs`), the app icons (`mac/public/icon-180/192/512.png`, square so iOS and Android can round or mask them, artwork inside the safe zone), and the cover image (`artifact/thumb.png`, `mac/public/thumb.png`).
- The header mark is drawn with classes, so on phones it follows the theme: surface tile, ink ring, red or pastel line. On desktop it stays a paper tile on the ink band.
- Tests: all three suites pass.

### Published to claude.ai
- Republished `artifact/index.html` and the new `thumb.png` to the owner's existing "Paper Lens" artifact. Same link; capabilities unchanged (Claude, alphaXiv connector, db, user, downloads).
- Before publishing: added `env(safe-area-inset-top/right)` padding (header, sticky contents bar, rail), because the Claude iOS app draws `viewport-fit=cover` pages under its top bar. Also, the "Dive in" button now uses `--on-red` text, so it's readable on the pastel accent in dark mode.
- **Simpler thumbnail:** just the mark, with no tile and no chips, in the new palette. There's a light `thumb.png` (white, ink, red) and a dark `thumb-dark.png` (warm black, pastel accent), picked by claude.ai through a second `artifact-thumbnail` tag with `media="(prefers-color-scheme: dark)"`. `build.py` removes that tag from the Mac build.

## Paper chat (general questions about the whole paper)

Modelled on alphaXiv's chat panel: one conversation per paper, always a tap away, separate from highlight-and-ask.

- **Chat button.** Phone upright: a red "Chat" pill above the tab bar, bottom right. Phone sideways: at the foot of the left rail. Desktop: a pill at the bottom right. It only shows on the Reader and hides while the chat is open.
- **Panel.** The chat opens in the existing margin panel: bottom sheet upright, side panel sideways, margin column on desktop. It has your questions as grey bubbles on the right and answers as serif paper text on the left, so terms and [pN] page references stay tappable. Four starter questions show when the chat is empty. The composer stays pinned to the bottom and grows as you type. Enter sends on a keyboard; on a phone, use the send button.
- **Saved with the paper** as `node.talk = {qa:[{q,a}], ts, upd}`. This is separate from `node.chats`, the highlight chats. The oldest turns are dropped once the chat passes about 90 KB, so the paper stays under the 256 KiB record limit. Backup includes it, and Restore keeps the longer copy.
- **Ask section** now feeds the chat. It shows the conversation as a card (last question, number of questions, Open chat). A question typed there continues the same chat. Figure, table and equation crops still go along when a question names one and the PDF is loaded (shared `figureFor()`).
- **Your notes** lists "Paper chat" first, above highlight chats and terms. The Notebook's paper rows say "paper chat" when there is one.
- **Share chat** opens the system share sheet where one is available. Otherwise it copies the chat as Markdown (title, authors, arXiv link, You / answer turns). If copying is blocked, it saves a .md file or shows the text to select. **Start over** deletes the chat after a confirm.
- **Prompt:** a mentor answer of 60–200 words, grounded in the paper and citing pages when page markers exist. It includes the breakdown, the paper text (sized to the view's prompt limit) and the last ~16 KB of the conversation.
- **Fixes found on the way:**
  - The phone sheet's "‹ Back" button showed even when there was nothing to go back to.
  - Sideways on a phone, the side panel grew past the screen for long notes (`align-self:start` was leaking from the desktop rule), so the end of a note couldn't be reached.
  - `copyOut()` was called by Back up but never defined.
  - Uploading a PDF for a paper you had already read dropped its saved chats; they now carry over.
- **Tests:** 18 new checks per viewport in `tests/ui-test.mjs`, with a stand-in for Claude.

### Paper chat, second pass: an "Assistant" in the alphaXiv style

The owner wanted the chat simpler, more recognisably AI and easier to approach, while still feeling researchy. Reference: alphaXiv's phone screenshots `p-*-01` (floating robot button), `p-dark-08` (Assistant sheet) and `p-dark-09` (chat home).

- **Button:** a 56px round accent button with a chatbot icon only, as on alphaXiv. It sits at the foot of the rail when the phone is sideways (52px).
- **Header:** "Assistant", with icon buttons for Share and Start a new chat (shown once there are messages) and ✕ to close. It stays pinned while the chat scrolls. "Your notes" is hidden while the chat is open. On phones, ✕ now replaces the "Close" pill for every margin note.
- **Empty state:** a robot mark in a tinted circle and a serif "What do you want to know?". A line names the paper in italics and says answers point to the pages they use. Below that, four outlined **suggestion cards**, each with an accent icon, a bold title and a muted example (Summary, Method, What's new, Limits), then a hint about highlight-and-ask.
- **Answers:** a small robot mark and "Assistant" label above each answer. The text stays serif paper text, with terms and [pN] references tappable. A copy button sits under each answer. While waiting, three animated dots show with "Reading the paper…"; they're still with reduced motion.
- **Composer:** an alphaXiv-style card with the text box on top and, below it, a pill showing which paper is in context, plus a round send button that stays grey until there's text.
- **Share:** feedback now appears as a short line above the composer ("Chat copied as Markdown…"). Start over asks for confirmation in a card at the top of the panel.
- **Naming:** "Assistant chat" in the Ask card, Your notes and the Notebook.

## Reading effects: clip-path reveal + agent build-up (first open only)

Picked by the owner from a "10 website effects that don't feel like AI slop" video. The reference frames and the full plan are in `design/research/effects-video.md` and `design/screenshots/refs/video/`. Results are in `design/screenshots/after/fx-*.png`.

- **Clip-path reveal**, every time a paper opens: the paper (title to last section) opens out from a thin arXiv-red vertical rule at the centre of the column in 0.72 s, then the rule fades. It plays on open, not on scroll, so the breakdown is never hidden from a reader (NN/g on scroll-jacking).
- **Agent build-up**, the first time a paper is opened on this device:
  - Three small arrow cursors (red, ink, yellow) select each block with a red box, corner handles and a tag showing where it came from ("p. 3" when the block cites a page, otherwise the section, "TL;DR" or the figure id).
  - Text blocks are written in with a left-to-right wipe; cards fade and settle.
  - Before that, unbuilt blocks show as ghost text at 14 % opacity, so the layout never jumps and the text stays in the DOM for screen readers and find-in-page.
  - It's scroll-driven but latched. A block builds when it passes 88 % of the window height, and blocks on screen at open build straight away. Reaching the end builds the rest, and built blocks never un-build.
  - Anything you've skipped past or are reading builds at once. Idle cursors wait beside the next blocks.
  - Re-rendering during the figure check keeps what's built. Seen papers are kept in `pl:fxSeen` (and in memory, in case storage is blocked).
- **Off switch:** a muted sparkle icon at the top right of every paper (40 px target, `aria-pressed`, plain label). It stops a running build at once, and the choice is saved on this device (`pl:fx`). `prefers-reduced-motion: reduce` turns both effects off, and the label says so. Print always shows everything.
- **Tests:** `tests/ui-test.mjs` runs its reader checks with the effects off and adds 16 effect checks per viewport. They cover the reveal, ghosts and cursors on first open, provenance tags while scrolling, building everything at the end, staying built, cursors leaving, no rebuild on re-open, jumping ahead, the switch (immediate and remembered), the switch off on open, and reduced motion. A reveal counter on `window.__paperLens.fx` avoids racing the 0.72 s animation.

## Conclusion section (after the findings)

The owner asked for a summary of what the authors conclude, kept separate from the findings: their own thoughts if they have any, and how the work relates to other research and the field.

- **Schema:** `conclusion: {overall, views[], context[]}`, shared by the main read and the add-on request through `CONCL_SCHEMA` / `CONCL_RULE`.
  - `overall` is what the authors conclude.
  - `views` holds their interpretation, opinions, recommendations and proposed next steps, attributed to them ("They plan to…"). It's empty if they offer none.
  - `context` first gives what the paper says about related work. Claude may add 1–2 well-established items about the field, each ending "(general context)".
  - The rules say not to repeat the results' numbers and never to invent citations or later developments.
  - Page references are required, as for the other sections. Concise mode allows at most 3 views and 3 context items.
- **Reader:** a "Conclusion · What the authors take from it" section between Results and Limits, with its own contents-bar button.
  - It shows the overall conclusion as a slightly larger serif lead, then "The authors' view" and "Where it fits" lists.
  - Items Claude added show a small "General context" tag instead of the raw marker. Its tooltip says to check it against a source.
- **Older papers** (read before this existed) show "Add the conclusion". It sends one request with the saved paper text (kept within the view's prompt limit, keeping the start and the end of the body where conclusions live) and saves the result with the paper. If the text isn't on this device, it says to read the paper again.
- **Sample paper** (Attention Is All You Need) has a conclusion: its own claim [p10], three author views ([p7], [p10]), related work [p2], and one general-context item (BERT and GPT).
- **Tests:** `tests/ui-test.mjs` adds 9 checks per viewport: placement after Results, the lead, the two lists, the general-context tag, page references, the contents button, and the add-on flow (button, saved result, prompt shape).

## Learning how you read

See `design/research/learning.md` for the full design.

- **Labels:** every answer carries a hidden topic and chain label, so it costs no extra calls.
- **Ratings:** 👍/👎 with a reason sits under every answer (assistant and highlight chats). Copying an answer or sharing a chat counts as keeping it.
- **Chains:**
  - A new topic, or a question in another chat on the same paper, marks the previous chain's last answer as settled.
  - Repair or rephrase marks the answer before it as missed; build marks it as landed.
  - Closing the app counts for nothing.
- **Notebook → "How Paper Lens reads for you":** each topic's evidence, its status (Gathering, Learned, Checking the effect, Helping, Not helping) with the measured effect, the example answers, a per-topic "Stop using this", the 1-in-5 hold-out switch, and Reset learning.
- **Adapted papers:** the summary prompt gets a reader profile and examples, and the learned sections come straight after the question, with an "Arranged for how you read" note.
- **Held-out papers** are unchanged and serve as the comparison.
- **Tests:** 17 new checks covering labels (also while streaming), ratings, highlight chats, chain signals, learning thresholds, examples, prompt profile, hold-out, layout order, verification against held-out papers, and the panel controls.

- **Fix:** "papers read" now counts only papers read since learning began, plus older papers with labelled questions. Before, every paper already in the notebook counted, so with 30 old papers a topic needed 15 questions instead of 5. The start time is saved in `prefs/learn.since` the first time and kept on reset. 1 new check: 12 older papers with no labelled questions don't change the rate.
- **Fix (Mac):** the adapter's save and delete calls now read the server's reply. Unread replies stayed "loading" in the browser and could tie up its connections to the Mac. It showed up when the learning start time began saving during startup, which made the Mac browser test's sign-in wait time out.
