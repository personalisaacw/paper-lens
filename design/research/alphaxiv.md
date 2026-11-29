# alphaXiv: visual research (phone)

Research for Phase 2c of `design/00-plan.md`. Mobile only, as the owner asked; desktop comes later.

**Sources.** 29 screenshots the owner took on 2026-11-29 in a phone browser. The phone is an iPhone with a 440 × 956 CSS px viewport, captured at 3×, so the originals are 1320 × 2868. They show the paper page for *Arena-Lite* (arXiv 2411.01281), its AI overview, the figure viewer, Notes, Assistant, the chat home and Library, in portrait and landscape. 20 are in the dark theme and 9 in light. Half-size copies are in `../screenshots/refs/alphaxiv/phone/`, named `<p|l>-<dark|light>-NN-<what>.png`, where p is portrait and l is landscape.

**How values were taken.**
- Colours are the dominant pixel colour of a region in the full-resolution originals. The script is `../scripts/alphaxiv-phone-colours.py`.
- Sizes come from rows of text found in the screenshots, divided by 3 to get CSS px. The script is `../scripts/alphaxiv-phone-rows.py`.
- Font names come from the earlier headless capture of the feed, `../research-data/alphaxiv/feed-*.json`.

**Why the headless capture failed.** The `abs-*` and `overview-*` captures in `research-data/alphaxiv/` and `screenshots/refs/alphaxiv/` are Cloudflare's "Performing security verification" page, not alphaXiv. Don't use them. The `feed-*` captures are real, but dark theme only.

## 1. What each screenshot shows

### Portrait (440 × 956)

| File | Screen | What it does | Design notes |
|---|---|---|---|
| `p-dark-01-paper-header` | Paper page, top | Title, authors, abstract, the "View Paper" action | Muted "Submitted 28 Oct 2025" line. Bold sans title over 5 lines. Organisation and author **chips** with a photo or initials. Muted tracked-caps "ABSTRACT" label. Abstract cut to about 5 lines, then an accent-coloured "Show more". Full-width primary "View Paper" pill. Bottom tab bar. Floating buttons on the right (info, notes, assistant). |
| `p-light-01-paper-header` | Same, light | — | Identical layout. Accent turns wine red, chips light grey, initials wine on a pale pink circle. |
| `p-dark-02-actions-overview-empty` | Actions, empty AI overview | Like (count), Save ▾, Share, Comment, "…". Starts generating the overview | Actions sit in a **4-column grid of equal pills**, with "…" wrapping to a second row. Cite is not shown in portrait. The empty overview is an outlined card with centred muted text and a primary "Generate overview" pill. A hairline divider leads into "AUDIO". |
| `p-light-02-actions-overview-progress` | Actions, overview generating | Progress while the overview is written | Progress card: bold status "Reading the paper and checking sources…", the percentage muted and right-aligned, an 8px rounded bar (accent on a grey track), and a muted line "Generation takes about five minutes…". |
| `p-dark-03-audio-similar-discussion` | Audio, similar papers, discussion | Generate an audio summary, browse related papers, comment | Audio card on the surface colour with a border. Headphones icon in an accent-tinted circle, semibold title, muted description, primary "Generate audio" pill. Similar papers scroll sideways as **thumbnails of their real first pages**, with a 2–3 line title cut off with "…" and a muted date. "Show more ▾". "DISCUSSION" with an initials avatar and an outlined comment box. |
| `p-light-03-audio-similar` | Same, light | — | The light audio card is `#f5f5f5`. iOS rubber-band scrolling is visible at the left edge. |
| `p-dark-04-overview-intro` | AI overview, start | The written overview | "AI OVERVIEW" label with "?" help, and Copy, Edit, "…" as muted icon-and-text buttons. Long reading text at 17/28. The paper's figure follows, full width, square corners. |
| `p-dark-05-caption-section-heading` | Overview: caption, section, citations | Figure caption, a new section, page citations | Caption reads "*Paper Figure 1.* …": italic, centred, muted, smaller. Section heading "Why a baseline can miss" has an accent **link icon** on the left (anchor) and a muted **↑** on the right (back to top). Sentences end with accent **[p3]**, **[p4] [p4]**: citations to pages of the source paper. |
| `p-dark-06-figure-viewer-opening` | Figure viewer opening | Tapping a figure opens a zoomable viewer | The figure grows from its place in the text onto a white rounded panel over the dimmed page. The title bar holds the figure's description and a round ✕. At the bottom: a zoom pill (− 100% +), a "Page 1" pill and a download button. |
| `p-dark-07-notes-sheet` | Notes | Private notes and highlights for this paper | A **floating bottom sheet**, inset about 8px, with large rounded corners, a 1px border and the page colour. Header: "Notes", plus expand ↗ and ✕. Below a divider, a text area "Write notes about this paper…" with a muted "Saved" bottom right. Below another divider, "HIGHLIGHTS" with a highlighter icon and an empty state "Highlight text in the paper to collect it here." The notes button gets an accent ring while the sheet is open. The bottom tab bar stays visible under the sheet. |
| `p-dark-08-assistant-sheet-keyboard` | Assistant, keyboard up | Ask questions about this paper | The same sheet, titled "Assistant", pushed up by the keyboard. Composer card: placeholder "Ask about this paper, or select text to quote… '@' to bring other papers into context", an attach button, a "Smart ▾" mode pill, and a round send button (muted until there's text). The assistant button has an accent ring. |
| `p-dark-09-chat-home` | Chat home | General research assistant | Sidebar toggle top left. "Upgrade to Pro" accent-tinted pill top right. Centred microscope icon in a tinted circle, a large bold "What do you want to learn?", and the composer card. **Suggestion cards** are outlined, with an accent icon, a bold title and a muted quoted example. In the bottom bar, the active item is an **accent-tinted rounded square with an accent icon**. A divider separates the initials avatar on the far right. |
| `p-dark-10-library` | Library | Saved papers and shelves | Header "Library ▾" with search, filter, audio and upload icon buttons, then a divider. List rows (icon, label, chevron) for My publications, Liked and History. A muted "Shelves" label over a **2-column grid of shelf cards**: surface fill, rounded, a muted-accent icon tile, a "…" circle and "No papers yet". Each card has its name and "Empty" underneath. |

### Landscape (956 × 440)

| File | Screen | What it does | Design notes |
|---|---|---|---|
| `l-dark-01-paper-header` / `l-light-01-paper-header` | Paper page, top | Same as portrait | A **left icon rail** (logo plus 7 icons, about 76px plus the notch area) replaces the bottom bar. A floating "**Abstract \| Paper**" segmented pill sits centred at the top: the active segment is page-coloured with accent text, the other is ink on the surface colour. Title is larger (about 36/45). Chips fill 2 rows. The light rail is `#fdfbfb`, faintly warm, with a 1px border. |
| `l-dark-02-abstract-actions-progress` / `l-light-02-…` | Abstract, actions, progress | — | The abstract collapses to one line plus "Show more". Actions form **one row** and Cite appears: View Paper (primary, sized to fit), 👍 9, Save ▾, Share, Comment, Cite, "…". Same progress card. |
| `l-dark-03-audio-similar` / `l-light-03-…` | Audio, similar papers | — | The audio card lays out in a row, with the button on the right. Similar-paper thumbnails show 4½ across. |
| `l-dark-04-similar-discussion` | Similar papers titles, discussion | — | Titles and dates under the thumbnails. "Show more ▾", a full-width hairline, "DISCUSSION" and the comment box with a "Comment" pill. |
| `l-light-04-similar-grid` | Similar papers, expanded | "Show more" opens a second row | Rows of page thumbnails with no border on light. |
| `l-dark-05-overview-intro` | AI overview start | — | Same header row. Text spans about 644px, roughly **82 characters per line**. |
| `l-dark-06-overview-figure-caption` | Figure and caption | — | The figure is centred at about 470px wide, not full width. The caption is centred italic. |
| `l-dark-07-figure-viewer` | Figure viewer | Zoom and pan a figure | Full-screen viewer. Title bar: the figure's description (cut short), the hint "Drag to pan · pinch or ⌘ + scroll to zoom", and a round ✕. The figure sits on a white rounded panel over a nearly black dim (`#070606`). Bottom: zoom pill centred; "Figure from Page 1" pill and download button on the right. The rail stays visible. |
| `l-dark-08-overview-body-citations` | Overview text with maths | — | Inline maths (|X|, n_model) set in the text. [p4] citations. The sticky segmented pill **covers the text** as you scroll. The floating buttons cover the ends of lines. |
| `l-dark-09-notes-panel` | Notes | — | Opens as a **floating panel on the right**, about 560px wide and nearly full height, with rounded corners and a border. The page behind is **not dimmed**. |
| `l-dark-10-assistant-panel-keyboard` | Assistant, keyboard up | — | The panel shrinks to a strip at the top; the keyboard covers the rest. Composer only. |
| `l-dark-11-chat-home` | Chat home | — | Same as portrait, centred, with the rail on the left. The active rail item is a tinted circle. |
| `l-dark-12-library` | Library | — | **Two panes**: a secondary list (Library active as a tinted pill, My publications, Liked, History, Shelves list) next to a bordered rounded panel with its own header ("Library ▾", a search circle, filters, audio, "Upload PDF") and a dashed empty-state box. |

## 2. Portrait vs landscape

The switch is by width. alphaXiv uses Tailwind breakpoints (640 / 768 / 1024 / 1280 / 1536px). Its `--mobile-nav-bar-height: 60px` and `--nav-rail-width: 76px` are from the feed capture. The phone in landscape is 956px wide, past `md` (768).

| Element | Portrait (440 wide) | Landscape (956 × 440) |
|---|---|---|
| Main navigation | **Bottom tab bar**, 60px, page colour, 1px top border. 6 icons plus an avatar, no labels. Active = accent-tinted rounded square, accent icon | **Left icon rail**, about 76px plus the notch area. Off-page colour (`#fdfbfb` / `#130f0f`) with a 1px right border. Active = tinted circle |
| Abstract / Paper switch | Not visible at the top in these shots | Floating segmented pill, centred, sticky |
| Side padding | 16px | 24px from the rail border |
| Title | about 30 / 37px | about 36 / 45px |
| Reading width | about 408px, about 50 characters | about 644px, about **82 characters** |
| Actions | 4-column grid of equal pills, wraps; no Cite | One row, Cite shown, primary sized to fit |
| View Paper | Full width | Sized to its label |
| Audio card | Stacked, button below | In a row, button right |
| Notes / Assistant | Inset bottom sheet; tab bar stays visible | Floating right panel, about 560px; page not dimmed |
| Library | List rows plus a 2-column shelf grid | Two panes: list next to panel |
| Floating buttons | Bottom right, over the text | Right side, over the text |
| Figure in the overview | Full width | Centred, about 470px |

## 3. Measured values

### Colour (sampled from the screenshots)

| Role | Light | Dark | Where it's used |
|---|---|---|---|
| Page background | `#ffffff` | `#0e0c0c` (warm near-black) | Page, sheets, bottom bar, the active segment of the switch |
| Rail | `#fdfbfb` | `#130f0f` | Left rail in landscape |
| Surface | `#f5f5f5` | `#211f1e` | Chips, secondary pills, audio and shelf cards, the switch's track |
| Text | `#1d1b1a` | `#e5e1e0` | Title, body |
| Muted text | `#737373` (neutral) | `#a28f8b` (**warm, pinkish**) | Dates, labels, captions, descriptions, "Saved" |
| Border | `#d4d4d4` | `#525252` | Outlined cards, sheets, dividers, the rail and tab-bar edges |
| **Accent** | `#8d2b38` (wine) | `#f3b6af` (pastel salmon); `#ffb3ad` for the progress bar | Primary pills, links, [pN] citations, the section anchor icon, the active nav icon, icon tints, initials, progress fill, the assistant button, the active segment's text |
| Text on accent | `#ffffff` | `#0e0c0c` (dark text on pastel) | Primary pills |
| Accent tint | `#efdedc` / `#e9dfe2` | `#3d3230` / `#362e2d` | Active nav item background, icon circles, initials circles, "Upgrade" pill |
| Muted-accent tile | — | `#a28f8b` | Shelf icon tiles |
| Viewer dim | — | `#070606` | Behind the figure viewer |

**Pattern:** one hue in two tones. The accent is deep in light mode and pastel in dark mode. Each accent has a tint at about 10–15% over the surface for selected and active states. The neutrals lean warm, which shows most in dark mode, so the greys sit next to the red without clashing.

### Type

- **Fonts:** all sans-serif. Body is **Golos Text** (400, 700). Headings are **Hanken Grotesk** (300–800). No serif anywhere in the interface, and no monospace in the interface on the phone. arXiv ids only appear inside the paper-page thumbnails.
- **Paper title:** Hanken Grotesk 700, about **30 / 37px** in portrait, about 36 / 45px in landscape. Tight leading, no tracking change.
- **Reading text** (abstract, overview): about **17 / 28px**, a line height of about 1.65. Text colour on page colour, measured in both orientations.
- **Section heading inside the overview:** about 22–24px, semibold, with the accent anchor icon on the left.
- **Section labels:** UPPERCASE, about 12–13px, semibold, wide tracking (about 0.15em), muted. Used for ABSTRACT, AI OVERVIEW, AUDIO, SIMILAR PAPERS, DISCUSSION, HIGHLIGHTS.
- **Figure caption:** italic, about 15 / 20px, centred, muted, prefixed "Paper Figure 1."
- **Citations:** [p3] style, accent, small and raised after the sentence's full stop.
- **Meta and dates:** about 14px muted.

### Spacing and shape

- **Base unit 4px**, Tailwind style. Seen: 8px gaps between chips and floating buttons, 16px side padding, 24px from a label to its content, about 36px from a divider to the next label, about 48px from a figure caption to the next heading, about 20px from a heading to its text.
- **Chips** are 36px tall with 24px avatars. **Action pills** are about 36px tall. **Floating buttons** are 46px circles stacked 8px apart. The **bottom bar** is 60px.
- **Corners:** every button, chip and switch is a full pill. Cards are 12px (from the feed capture), and some look about 16px in the screenshots. Sheets and panels are about 20px. Thumbnails are about 12px. Figures in the text have **square corners**.
- **Surfaces:** in dark mode, no shadows at all; separation comes from surface fill or a 1px border. In light mode the floating buttons get a soft shadow. Secondary pills are filled with no border. Outlined cards have a border and no fill.

## 4. Why it feels researchy *and* modern

**Researchy:**
- Every claim is tied to where it came from: page citations [p3], "Paper Figure 1." captions, "Figure from Page 1" in the viewer, the submitted date, and author and organisation chips with faces.
- The paper's own material is everywhere: real figures, real maths, and thumbnails of the actual first pages of related papers rather than generic icons.
- Long reading text gets a comfortable 17/28 setting.
- Section labels are quiet tracked caps, like a journal's running heads.

**Modern:**
- It's dark-first, with warm near-black neutrals.
- One pastel-or-wine accent, used only on things you can tap.
- Full pill buttons, inset sheets, and a floating segmented switch.
- Progress shows a percentage and a time estimate, and empty states are plain sentences with one action.
- Navigation moves to where the thumb is (bottom bar), or to the side when the screen is wide (rail).
- Very little decoration: no gradients, no shadows in dark mode, no emoji, no bold scattered through paragraphs.

## 5. Weaknesses seen

1. **The floating buttons cover the reading text** in both orientations. Line ends ("typical", "matc") disappear under them.
2. **The landscape line is about 82 characters**, wider than the 75 the plan allows.
3. **The sticky Abstract/Paper switch covers text** in landscape (`l-dark-08`).
4. **Icon-only actions** (share, comment, "…") have no labels on the phone, and Cite disappears in portrait.
5. **Light-mode muted text is a cold neutral** (`#737373`) while dark mode is warm (`#a28f8b`), so the themes don't quite match.
6. Related-paper titles are cut off with "…".

## 6. Answers to the brief's questions (`03-brief.md` §3a)

1. **Spacing unit:** 4px.
2. **Greys:** light `#1d1b1a` / `#737373` / `#d4d4d4` / `#f5f5f5` / `#ffffff`. Dark `#e5e1e0` / `#a28f8b` / `#525252` / `#211f1e` / `#0e0c0c`. These are text / muted / border / surface / page.
3. **Accent:** a primary fill, links, citations, anchor icons, active navigation, icon tints, progress and the assistant button. Never on headings or body text. Deep in light mode, pastel in dark, each with a tint for active states.
4. **Corners:** full pills for every control; 12–16px cards; about 20px sheets; 0 for figures in the text.
5. **Monospace and labels:** no monospace in the interface. Labels are muted UPPERCASE with wide tracking.
6. **Header:** no coloured band and no app bar on the paper page. Navigation is a bottom tab bar in portrait and a left rail in landscape, both in the page colour with a 1px border.
7. **Dark palette:** listed in §3.

**Five things we'll copy**
1. One accent in two tones (deep in light, pastel in dark), only on things you can tap, plus a tint for selected states.
2. Warm neutrals, filled pills instead of bordered buttons, and 1px borders only on outlined cards and sheets. No shadows in dark mode.
3. Muted tracked-caps section labels, a big title and generous reading leading.
4. Visible sources everywhere: dates, author chips, figure and page references.
5. Navigation by orientation (bottom bar in portrait, rail in landscape), and panels as inset bottom sheets in portrait and side panels in landscape.

**Three things we'll avoid**
1. Floating buttons or sticky bars on top of reading text.
2. More than 75 characters per line in landscape.
3. Icon-only actions without labels, and truncated titles.

## 7. Not verified

- Hover and press states, transitions, and how the figure viewer animates. These are still screenshots.
- Exact type sizes. They're estimated from text rows; the fonts are confirmed only from the feed capture.
- Tablet sizes (768–1024px), and whether the Abstract/Paper switch exists in portrait.
- Light-mode versions of Notes, Assistant, chat home and Library. They're assumed to follow the same layout with the light palette, as the owner said the formatting doesn't change between themes.
