# Two effects from "10 website effects that don't feel like AI slop"

Source: the owner's short video (58 s, 10 effects). The frames are in `design/screenshots/refs/video/`:

- `effects-reference.png`: one frame of each of the 10 effects.
- `ref-clip.png`: the clip-path reveal (Metalab, 41.6–46.2 s).
- `ref-agentic.png`: the agentic build (a portfolio, 52.6–55.6 s).

The owner picked **8. Clip-path reveal** and **10. Agentic build**. The second runs only the first time a paper is opened. Both get an off switch that stays out of the way but is easy to reach.

## What the references show

### Clip-path reveal (`ref-clip.png`)
| Frame | What happens |
|---|---|
| 2–3 | A white page with large serif words ("We", "Make", "Interfaces") placed around a narrow rounded window showing dark footage. |
| 4 | The window has grown; the words move aside to make room. |
| 5 | The window fills most of the screen; the white page is almost gone. |
| 6 | The footage is now the background of the real homepage ("We make interfaces", a client list). |

The narrator describes it as "the homepage is hidden under a mask that grows from a thin line to the full screen". **The idea:** a quiet, typographic first frame, then a curtain that opens onto the content. It's one moment, not a recurring motif.

### Agentic build (`ref-agentic.png`)
| Frame | What happens |
|---|---|
| 2 | A dark portfolio half-built. Several small coloured arrow cursors (red, purple, yellow, teal) sit on the page. One element has a blue selection box with corner handles. A text block is being typed, with an I-beam and caret ("multi-provider\|"). An empty image frame shows dashed handles. |
| 3 | Nav items get selection boxes with small size tags ("185 × 26" style). The image frame is now filled. |
| 4–5 | More cards appear, each selected, typed and then released. Cursors drift to the next element. |
| 6 | The page is complete; cursors still hover around the finished layout. |

The narrator: "a swarm of cursors build the site from scratch **as you scroll**". **The idea:** you watch the page being made, at the pace you scroll. It looks like a multiplayer design tool (cursors, selection boxes, handles, tags, typing).

## How they map onto Paper Lens

| Reference | Paper Lens | Why the change |
|---|---|---|
| Thin window that grows to full screen | When a paper opens, the paper (title, authors, TL;DR, sections) is revealed from a thin **arXiv-red vertical rule** at the centre of the reading column. It opens outwards in about 0.7 s, then the rule fades. | Runs on open, not on scroll: the reader came to read, and hiding the breakdown until you scroll would be scroll-jacking (NN/g found it hurts control, discoverability and task success). One short, cheap CSS clip-path; it plays every time a paper opens because it marks "a new document is here", like a page transition. |
| Big words around the window | Not copied. The paper title is already the big serif moment. | Keeps the "researchy" calm; no extra decoration. |
| Swarm of coloured cursors | Three small arrow cursors in the paper palette: arXiv red, ink, and highlight yellow with an ink outline. No name tags. | Five or more colours look like a rainbow (NN/g suggests 4 or fewer). No names, because the app doesn't run separate agents per section, and naming them would be theatre. |
| Blue selection box + size tag | A red selection box with corner handles. Its tag says **where the block came from**: "p. 3" when the block cites a page, otherwise the section ("Results", "Fig 2"). | The tag carries provenance instead of pixel sizes, which is useful and on brand for a reading tool. |
| Text typed with an I-beam | Each paragraph or list item is "written in" with a left-to-right wipe while selected. Before that it shows as faint ghost text (14 % opacity), so the layout is visible but clearly unfinished. | The wipe reads as typing without a fake per-letter delay. Ghost text keeps the page's shape (no layout jumps), and the text is in the DOM the whole time, so screen readers and find-in-page work. |
| Empty image frame, then filled | Cards (design choices, equations, figures, findings) are selected, then fade and settle in. | Same beat as the reference, using what each card already is. |
| Builds "as you scroll" | Each block builds when its top passes 88 % of the window height. Blocks already on screen when the paper opens build in sequence straight away. Reaching the end of the page builds whatever is left. | Driven by scroll, but **latched**: once built, a block stays built; scrolling back never un-builds it. Text is finished before it reaches the reading line, so nobody waits for it. |
| Plays for every visitor | **Only the first time a paper is opened on this device.** Re-opening it, or re-rendering it during the figure check, never replays. | The owner's rule; it also matches the research that novelty fades on repeat visits. |
| — | Jumping ahead (contents bar, evidence links, find-in-page) instantly builds everything above the new position. Collapsed sections are built quietly. | Content you've skipped to is never left as ghost text. |

## Off switch
- A small sparkle icon at the top right of the paper header (next to the arXiv line). It's muted, 18 px with a 40 px tap target, labelled "Reading effects: on/off" (`aria-pressed`).
- Turning it off finishes any running build at once and skips both effects from then on. The choice is saved on this device.
- **`prefers-reduced-motion: reduce` turns both effects off** whatever the switch says (WCAG 2.3.3). The switch's label explains this.

## Not doing
- Cursor-following effects (they don't work on phones).
- Replaying the build, sound, or anything that blocks reading.
