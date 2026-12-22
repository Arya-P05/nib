# nib — Hand-Drawn Journaling App Specification

**Status:** Design complete, awaiting Arya's approval before handoff to `@dev lead`.
**Design System:** Built natively on the ZaoKa Hand-Drawn Design System (`../design-system/DESIGN-SYSTEM.md` & `tokens.css`).
**Target Viewport:** `393×852` iOS (scales fluidly across mobile viewports, safe-area aware).
**Visual Artifacts (`./`):**
- `00-overview.png` — `1680×980` @2x Studio Board (app icon options + all 4 screens)
- `01-today-diary.png` — `393×852` @2x Monthly Diary Home
- `02-entry-composer.png` — `393×852` @2x Paper Writing Canvas
- `03-year-bento.png` — `393×852` @2x Your 2026, Collected (3×3 Wobbly Bento)
- `04-memory-share-card.png` — `393×852` @2x Obsidian Keepsake Share Card
- `mockups.html` — Interactive HTML/SVG source for all 5 views (`?view=overview|01|02|03|04`)

---

## 1. Product Thesis & Architecture

**nib** is a quiet, paper-first mobile diary that feels like opening a personal sketchbook at the end of the day—never a productivity tracker or SaaS dashboard.

- **Zero-account, instant launch:** Opens directly onto Screen 01 (Monthly Diary Home) with zero onboarding walls, zero login gates, and zero notification nagging.
- **Local-first storage:** Entries, mood inks, voice memos, and photos live locally on-device (SQLite / IndexedDB / CoreData depending on target shell) with optional encrypted iCloud / JSON+Markdown export.
- **Strict aesthetic discipline:**
  - Matte sketchbook paper canvas (`--bg-canvas: #F2F2F2`) and soft charcoal ink (`--text-primary: #282828`, never `#000000`).
  - Obsidian dark theme (`--z-ink-900: #171717`, `--text-on-dark: #F7F5F0`) reserved exclusively for Keepsake Share Cards.
  - Zero filled pill buttons, zero generic SaaS cards, zero drop-shadow CTAs, zero stock emoji chrome.
  - All primary actions use hand-drawn `( ... )` parenthesis brackets (`1.8px` round-cap SVG strokes).

---

## 2. Token Mapping (`../design-system/tokens.css`)

Import `tokens.css` directly and map the six felt-tip marker families to **nib's Mood Ink Taxonomy**:

| Mood Ink | Primary Token | Soft Eyebrow Tint | Hex (Primary / Soft) | Meaning & Usage |
| --- | --- | --- | --- | --- |
| **Energized** | `--z-vermilion-500` | `--z-vermilion-300` | `#D55D1C` / `#E1AD91` | Calendar dot, inline meta icons (`#`, nib, calendar), `Entries` bento tile. |
| **Calm** | `--z-cobalt-500` | `--z-cobalt-300` | `#4B7CF0` / `#8DA5E0` | Calendar dot, voice-memo squiggle card, `Moods` & `Longest streak` bento tiles. |
| **Grounded** | `--z-emerald-500` | `--z-emerald-300` | `#1C926D` / `#7EB9A7` | Calendar dot, `#tags`, `Top themes` & `Longest entry` bento tiles. |
| **Joyful** | `--z-magenta-500` | `--z-magenta-300` | `#E521A8` / `#E391CD` | Calendar dot, `Days active` bento tile, peak Sunday bar, vivid obsidian numerals (`#F318B2`). |
| **Warm / Grateful** | `--z-marigold-500` | `--z-marigold-300` | `#E7B429` / `#E7D295` | Calendar dot, `When you write` 24h clock, luminous obsidian tapestry (`#F0D52E`). |
| **Reflective** | `--z-violet-500` | `--z-violet-300` | `#9367F1` / `#B097E5` | Calendar dot, `Favourite day` & `Average length` bento tiles. |

### Typography
- **Primary UI Voice:** `Schoolbell` (400 regular, `../design-system/fonts/Schoolbell-Regular.ttf`) — screen titles, bento eyebrows/stats, dates, parenthesis CTAs, inline meta. Never faux-bold.
- **Hero Numerals:** Custom `4.6px` round-cap faceted polyline SVG paths (`0`–`9`) using 2–3 marker strokes per number.
- **Journal Prose:** `Mona Sans` (`../design-system/fonts/MonaSans.ttf`), `14.5px / 1.66` line-height, `--text-primary` (`#282828`) for effortless long-form reading and writing without competing with Schoolbell's diary chrome.

---

## 3. Screen Map & Component Spec

### Screen 01 — Monthly Diary Home (`01-today-diary.png`)
- **Top Nav:** Left = `3×3` colored hand-drawn bento icon (opens Screen 03 Year Bento). Right = `1.75px` hand-drawn Search + Overflow (`...`) icons.
- **Hero Metric:** Multi-color faceted polyline numeral (`18` in Vermilion + Emerald) + baseline-aligned `days` in `--text-muted`.
- **Inline Meta:** `# 18 entries` · `[nib] 4,820 words` with Vermilion `1.75px` icons.
- **Signature Mood Dot Calendar:** 7-column grid (`S M T W T F S`), real calendar alignment. Journaled days render as organic `11px` felt-tip dots in that entry's mood ink; unjournaled past days `#CFCFCF`, future days `#DCDCDC`. Today is ringed with a `1.65px` hand-drawn charcoal oval. Tapping any colored dot opens that day's entry; tapping an empty past day opens a fresh backdated canvas.
- **Footer Controls:** Quiet `d / m / y` period switcher + `< [cal] 2026/12 >` date stepper + primary `( Write today )` parenthesis CTA.

### Screen 02 — Paper Writing Canvas (`02-entry-composer.png`)
- **Top Nav:** Left = `<` hand-drawn back chevron. Center (true-centered) = `Tue, Dec 22` in `18px Schoolbell`. Right = `( Done )` compact parenthesis button.
- **Mood Ink Selector:** Centered row of 6 organic felt-tip dots; active mood wrapped in hand-drawn `( • )` brackets with its soft-tint label (`calm`) inline. Tapping a dot snaps the brackets with a `180ms` ease-out transition and updates the entry's accent ink.
- **Open Notebook Surface:**
  - Borderless handwritten title input (`27px Schoolbell`).
  - Quiet timestamp + optional city (`13px Schoolbell`, `--text-muted`).
  - Free-flowing prose editor (`14.5px Mona Sans`, `line-height: 1.66`).
  - **Voice Memo Attachment:** Flat on paper inside a `1.75px` wobbly outline in the active mood ink; play button, sketched vertical-stroke waveform, duration (`0:42`), and editable one-line caption. Supports on-device Whisper / Apple Speech transcription on tap.
  - **Taped Photo / Sketch Attachment:** Slight `-1.4deg` polaroid paper frame (`#FAFAFA`, subtle hairline border + translucent top masking tape strip) paired with optional margin note & `#tags` in Emerald.
- **Whisper-Quiet Bottom Toolbar:** Hairline top divider (`rgba(0,0,0,0.06)`), 5 unified `1.75px` hand-drawn icons: Photo, Voice Mic (with `4.5px` active ink dot when attached), Ink Color, Tag (`#`), and Prompt Spark (quiet 4-point hand-drawn asterisk that inserts an optional single-line reflection prompt).

### Screen 03 — Your 2026, Collected (`03-year-bento.png`)
- **Top Nav:** Right-aligned `×` close icon. Centered title `Your 2026, collected.` (`30px Schoolbell`).
- **3×3 Wobbly Bento Grid:** 9 flat-paper tiles (`transparent` fill, seeded `1.75px` wobbly SVG outline per tile, `9px` gap, `10px` inset). Every tile uses Soft Tint for its eyebrow (`10.5px Schoolbell`) and Primary Ink for its stat (`15px Schoolbell`):
  1. `Entries` (Vermilion) — 12 monthly vertical marker bars (peak month in Marigold)
  2. `Moods` (Cobalt) — 6×5 proportional 6-ink felt-tip dot mosaic
  3. `Top themes` (Emerald) — organic dot/tag constellation cluster
  4. `Days active` (Magenta) — 4×3 monthly blob grid + charcoal peak burst
  5. `When you write` (Marigold) — 24h concentric radial dot clock
  6. `Favourite day` (Violet) — `M–S` weekday dot columns (peak day in Magenta)
  7. `Longest streak` (Cobalt) — 6×4 solid/hollow streak dot matrix
  8. `Longest entry` (Emerald) — hand-drawn open notebook page motif
  9. `Average length` (Violet) — stacked horizontal marker stroke bars
- **Footer CTA:** `( Share recap )` opens Screen 04.

### Screen 04 — Obsidian Keepsake Share Card (`04-memory-share-card.png`)
- **Hero Card:** `#171717` obsidian card (`24px` radius, `1px solid rgba(255,255,255,0.06)`, soft ambient shadow). Contains the `nib` wordmark with pen-nib mark (`#F7F5F0`), faceted polyline numeral (`142` in Cobalt/Emerald/Magenta) + `days`, highlighted user-selected journal line in `Schoolbell`, a 6×6 luminous hand-drawn doodle/mood tapestry (primarily `#F0D52E` Marigold with vivid Magenta/Emerald/Cobalt sparks), and `2026` footer.
- **Style & Export Dock (on `#F2F2F2` paper):**
  - `Ink:` `( ✿ )` multi-ink (selected), monochrome dark, monochrome light.
  - `Canvas:` `( ■ )` obsidian (selected), paper light, transparent photo-overlay checkerboard.
  - `( still ) moving` toggle (switches between static PNG export and subtle `moving` stroke-draw-on loop video/GIF export).
  - Export actions: `copy` (clipboard), `save` (Camera Roll), `story` (Instagram Stories 9:16).

---

## 4. Gesture & Motion Choreography

All curves follow `design-craft` and ZaoKa motion rules (`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`, never ease-in on UI, `prefers-reduced-motion` falls back to `150ms` opacity fades):

| Interaction | Duration | Curve | Behavior |
| --- | --- | --- | --- |
| Parenthesis button press | `120ms` | `--ease-out` | `scale(0.97)` on active; brackets spread `+2px` on pointer hover. |
| Mood ink dot selection | `180ms` | `--ease-out` | Hand-drawn `( )` brackets morph/glide to wrap the newly selected dot; inline mood word crossfades (`150ms`). |
| Calendar month / period swap | `220ms` | `--ease-out` | Outgoing hero polyline & mood dots fade cleanly as incoming month dots settle in place (no bouncy stagger). |
| Open Writing Canvas (Page turn) | `260ms` | `--ease-drawer` | Vertical sheet rise (`12px` + opacity) from `( Write today )`, autofocusing title/prose smoothly. |
| Polyline & Tapestry draw-on (Year Bento / Share) | `650ms` | `--ease-out` | `stroke-dashoffset` draws faceted numerals on entry; `moving` mode on Share Card runs a gentle continuous shimmer loop. |

---

## 5. Implementation Notes for `@dev lead`

1. **Stack recommendation:** SwiftUI (native iOS) or React Native / Expo + `react-native-svg` (if cross-platform/web preview is desired). Every hand-drawn primitive (wobbly border generator, faceted polyline digits `0`–`9`, parenthesis brackets, 1.75px icons, 9 bento micro-viz charts) is already implemented as deterministic, zero-dependency seeded SVG math in `mockups.html` and ports 1:1 to SVG/Canvas.
2. **Data model (local-first):**
   - `Entry { id, dateISO, createdAt, updatedAt, moodInk: 'vermilion'|'cobalt'|'emerald'|'magenta'|'marigold'|'violet', title, body, tags: string[], locationLabel?, voiceMemos: VoiceMemo[], attachments: PhotoAttachment[], highlightQuote? }`
   - All Year Bento metrics are pure derived aggregations over local `Entry[]` (zero backend required).
3. **Voice memos:** Record locally as `m4a`/AAC, compute 22-bar amplitude envelope on-device for the sketched Cobalt squiggle waveform, and optionally run on-device speech-to-text for searchable transcripts.
4. **Export pipeline:** Render Screen 04 Share Card to `@3x` PNG (or 4-second `moving` MP4 loop) using offscreen Canvas/SVG or `UIGraphicsImageRenderer`.
5. **App Icon:** Two options included on `00-overview.png` (`Paper Light` default + `Obsidian` dark/tinted iOS 18+ icon).
