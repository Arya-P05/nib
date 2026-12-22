# ZaoKa Hand-Drawn Design System

> **Source Reference:** [@lichinlin's ZaoKa launch post](https://x.com/lichinlin/status/2135060336432828693) (Dec 21, 2026) & [zaoka.app](https://zaoka.app/)
> **Artifacts:** `tokens.css`, `tokens.json`, `specimen.html`, `specimens/01-foundations.png`, `specimens/02-components.png`, `specimens/03-example-composition.png`

---

## 1. Design Philosophy & Aesthetic Thesis

**Thesis: "Felt-Tip Sketchbook / Living Ink."**
ZaoKa rejects the cold, hyper-quantified aesthetic of traditional fitness trackers (pure black dashboards, neon rings, glowing telemetry cards). Instead, it treats personal activity data as a **hand-kept paper diary** drawn with six colored felt-tip markers on matte warm-gray sketchbook paper (`#F2F2F2`).

### Core Principles
1. **Organic Imperfection Over Geometric Sterility:** Card outlines, progress dashes, icons, and selection brackets carry a subtle, consistent hand-drawn wobble (`1.75px` uniform stroke, rounded caps and joins). Nothing looks like a default rounded rectangle.
2. **Color as Joyful Ink, Never Heavy Fills:** Surfaces remain quiet matte paper (`#F2F2F2`). Color lives exclusively in *strokes, numerals, and micro-data marks*—giving every screen tremendous breathing room even when six bright colors appear together.
3. **Parentheses as the Universal Affordance:** Active selections and primary CTAs are wrapped in hand-drawn parentheses `( Reveal my year )`, `( Share )`, `( still )` rather than heavy filled pill buttons. Inactive controls drop their brackets and step back to muted graphite (`#9D9D9D`).
4. **Radical Restraint & Whispered Chrome:** Most screens carry 3–6 real strings and one focal visual (a giant polyline distance, a dot calendar, a 3×3 bento, or a single GPS trace). Zero toolbars, zero redundant borders, zero KPI-card bloat.
5. **Data as Personal Keepsake:** Every visualization is miniature, tactile, and story-first—blobs that swell with active days, a spiky charcoal sun for your peak month, a tapestry of tiny GPS shapes, or an emoji bead trail along your route.

---

## 2. Color System (Two-Layer Tokens)

All hex values below were pixel-sampled directly from `@lichinlin`'s high-resolution screenshots (`photo-1..3.jpg`) and demo video frames (`video.mp4`).

### 2.1 Paper & Ink Neutrals

| Semantic Token | Primitive | Hex | Usage & Contrast Notes |
| --- | --- | --- | --- |
| `--bg-canvas` | `--z-paper-300` | `#F2F2F2` | Primary app canvas; matte sketchbook paper. |
| `--bg-surface` | `--z-paper-200` | `#FAFAFA` | Elevated bottom sheets (emoji picker, drawers). |
| `--bg-surface-pure` | `--z-paper-100` | `#FDFDFD` | Lightest gallery/web showcase ground. |
| `--text-primary` | `--z-ink-800` | `#282828` | Soft felt-tip charcoal ink (13.3:1 on `#F2F2F2`). Never use harsh `#000000` on paper. |
| `--text-secondary` | `--z-ink-600` | `#707070` | Secondary labels & web captions (4.5:1 on `#F2F2F2`). |
| `--text-muted` | `--z-ink-400` | `#9D9D9D` | Inactive `d / m / y` toggles, unit labels (`km`), inactive calendar dots. |
| `--border-subtle` | `--z-paper-500` | `#D6D6D6` | Unfilled story progress segments, open streak rings, hairline dividers. |
| `--z-ink-900` | `--z-ink-900` | `#171717` | Dark Obsidian share card canvas & dark theme swatch. |
| `--text-on-dark` | `--z-ink-50` | `#F7F5F0` | Warm off-white ink on `#171717` dark cards (16.4:1). |

### 2.2 Six Felt-Tip Marker Accents

Each marker accent ships as a **paired token set**: a **Primary Ink** (borders, primary stat values, data marks) and a **Soft Tint** (muted eyebrow labels inside bento cards so the stat value always leads).

| Marker Family | Primary Ink | Deep / Vivid Variant | Soft Label Tint | Semantic Role in ZaoKa |
| --- | --- | --- | --- | --- |
| **Vermilion** (`distance`) | `#D55D1C` | `#CA4615` (bars) | `#E1AD91` | Total distance, inline metric icons (`#`, pace gauge, stopwatch, calendar). |
| **Cobalt** (`passport`) | `#4B7CF0` | — | `#8DA5E0` | Passport / countries, longest streak, GPS traces, active monthly dots. |
| **Emerald** (`turf`) | `#1C926D` | `#26BB6E` (status) | `#7EB9A7` | Home turf / cities, longest run trace, hand-drawn battery indicator. |
| **Magenta** (`active`) | `#E521A8` | `#F318B2` (digits) | `#E391CD` | Days active, organic blob grid, peak weekday column. |
| **Marigold** (`time`) | `#E7B429` | `#F0D52E` (photo) | `#E7D295` | Monthly active run dots, 24h "When you run" clock, photo-overlay route grid. |
| **Violet** (`pace`) | `#9367F1` | — | `#B097E5` | Favourite day dot-columns, average pace horizontal bars. |

### 2.3 Theme Modes
- **Paper Light (Default):** `#F2F2F2` canvas, `#282828` ink, full six-marker palette.
- **Obsidian Dark (Share Cards):** `#171717` canvas, `#F7F5F0` ink, vivid marker variants (`#F0D52E`, `#F318B2`, `#26BB6E`).
- **Photo Overlay (Share Export):** Transparent canvas over personal photography; crisp `#FFFFFF` wordmark, multi-color hero numerals, and luminous `#F0D52E` marigold traces/dots.

### 2.4 Pairing & Contrast Rules
- Never pair two saturated markers as background + foreground. Colored ink sits only on neutral paper (`#F2F2F2`), obsidian (`#171717`), or dark-scrimmed photography.
- Inside bento cards, the **eyebrow label** always uses the *Soft Tint* (`--accent-*-soft`) and the **stat value** uses the *Primary Ink* (`--accent-*`), creating instant hierarchy without changing font weight.
- For accessibility on small body copy (`< 15px`), default to `#282828` (`--text-primary`) rather than Marigold (`#E7B429`), which is reserved for large display numerals, icons, and data marks.

---

## 3. Typography System

### 3.1 Font Families
1. **Display & UI Voice — `Schoolbell`** (Regular 400; fallback `"Comic Neue", cursive`):
   Carries the entire in-app voice—titles, card labels, stat values, narrative lines, date steppers, and bracket buttons. Because Schoolbell has a single 400 weight, **hierarchy is built strictly from size, color, and whitespace**, never synthetic bolding.
2. **Hero Polyline Numerals (Custom Vector):**
   Large hero figures (`991.4`, `65.6`, `5.0`, `149.9`, `116`) are rendered as polygonal, faceted single-stroke paths (`stroke-width: 4.5px`, `stroke-linecap: round`, `stroke-linejoin: round`). **Each individual digit cycles through a distinct marker ink color** (no two adjacent digits share a color), anchored by a quiet lowercase `km` or `days` unit in `--text-muted` (`#9D9D9D`) on the baseline.
3. **Functional Supporting Sans — `Mona Sans`** (fallback `-apple-system, BlinkMacSystemFont, sans-serif`):
   Used on marketing/web surfaces (`zaoka.app`), long-form documentation, settings descriptions, and legal copy where high-density legibility is required.

### 3.2 Type Scale

| Role | Token | Size | Line Height | Family | Tracking | Example |
| --- | --- | --- | --- | --- | --- | --- |
| Hero Metric | `--text-hero-num` | `72px` | `1.0` | Polyline SVG | `+0.02em` | `991.4` (+ `18px` `km`) |
| Screen Title | `--text-title` | `32px` | `1.15` | `Schoolbell` | `0` | `Your 2026, collected.` |
| Story Headline | `--text-heading` | `24px` | `1.2` | `Schoolbell` | `0` | `You've put so much effort into 2026.` |
| Bento Stat | `--text-stat` | `18px` | `1.25` | `Schoolbell` | `0` | `991.4 km`, `116 days`, `6'20" /km` |
| UI Action / Copy | `--text-body` | `15px` | `1.45` | `Schoolbell` | `0` | `( Reveal my year )`, `That's about 2 days a week` |
| Inline Meta | `--text-meta` | `14px` | `1.35` | `Schoolbell` | `0.01em` | `# 9`, `5'57"`, `2026/12` |
| Card Eyebrow | `--text-label` | `12px` | `1.3` | `Schoolbell` | `0` | `Total distance`, `Home turf` |
| Micro Axis | `--text-micro` | `11px` | `1.25` | `Schoolbell` | `0.04em` | `S M T W T F S`, `J F M A M J...` |

---

## 4. Spacing, Layout & Grid System

- **Base Grid:** `4px` spatial unit (`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48`).
- **Mobile Canvas Rhythm (390×844pt baseline):**
  - Horizontal safe margin: `20px` (`16px` on the 3×3 bento grid).
  - Top bar height: `44px` below status bar (3×3 bento switcher on left, Share + Overflow on right).
  - Generous vertical breathing room: `32–48px` between hero numeral, inline meta row, primary visualization, and bottom period controls.
- **3×3 Bento Grid ("Year Collected"):**
  - 3 equal columns, `8px` gutter, card aspect ratio ~`1 : 1.24` (e.g., `112×140pt`), `12px` internal inset all around, `4px` between eyebrow and stat value, `10px` before the micro-viz.
- **Floating Share Card Carousel:**
  - Card width ~`74%` of viewport (`9 : 16` vertical story aspect ratio), peeking neighbor cards at `12px` horizontal gap on left and right edges.

---

## 5. Surfaces, Hand-Drawn Borders, Radii & Elevation

| Surface | Fill | Border | Radius | Shadow |
| --- | --- | --- | --- | --- |
| Primary Canvas | `#F2F2F2` | None | `0` | `none` |
| Bento Stat Card | Transparent (`#F2F2F2` ground) | `1.75px` hand-drawn wobbly SVG path in card's accent ink | ~`16px` organic | `none` |
| Floating Share Card | `#F2F2F2` / `#171717` / Photo | `1px solid rgba(0,0,0,0.06)` | `24px` | `0 10px 30px rgba(0,0,0,0.06)` |
| Bottom Sheet (Emoji Tray) | `#FAFAFA` | None (top drag handle `36×4px`, `#C8C8C8`) | `28px 28px 0 0` | `0 -8px 32px rgba(0,0,0,0.10)` |

**Hand-Drawn Path Specification:**
To keep organic borders consistent across code and illustration without looking messy:
- Perturb straight edges with a single gentle quadratic Bezier midpoint deflection of `±1.0px–1.6px` per `100px` run.
- Always set `stroke-linecap="round"`, `stroke-linejoin="round"`, `vector-effect="non-scaling-stroke"`.
- Never stack a crisp CSS `border` and an SVG stroke on the same box.

---

## 6. Component Library

### 6.1 Parenthesis Action Button — `( Label )`
The signature CTA and active-selection container.
- **Anatomy:** Left hand-drawn curve `(` (`1.75px` stroke) + `12px` gap + optional `16px` hand-drawn icon + `6px` gap + `15px` Schoolbell label + `12px` gap + right curve `)`.
- **States:**
  - *Default:* `#282828` ink & brackets, transparent fill.
  - *Hover (pointer):* Brackets widen outward by `2px` (`180ms --ease-out`); subtle ink tint `rgba(40,40,40,0.04)`.
  - *Pressed:* `scale(0.97)` (`120ms`), brackets pull inward `1px`.
  - *Selected (toggle mode):* Brackets visible around active option; unselected siblings render bare in `#9D9D9D`.
  - *Disabled:* `#B8B8B8` ink, brackets at `40%` opacity, `pointer-events: none`.

### 6.2 Period Switcher (`d / m / y`) & Date Stepper (`< 2026/12 >`)
- **Period Switcher:** Three bare lowercase Schoolbell letters (`d`, `m`, `y`) spaced `36px` apart. Active letter is `#282828` (slightly larger `22px`); inactive letters are `#9D9D9D`.
- **Date Stepper:** Centered row `12px` below period switcher: `<` chevron + vermilion hand-drawn calendar icon (`16px`) + date string (`2026/12`, `2026/10/15`, `2026`) + `>` chevron. Future/unavailable chevron dims to `#D6D6D6`.

### 6.3 Hero Polyline Metric + Inline Meta Row
- **Hero Metric:** Multi-color polyline digits (`72px` tall) + muted lowercase unit (`km` / `days`).
- **Inline Meta Row:** Centered `12px` below hero metric; `24px` gap between pairs. Each pair = `15px` vermilion hand-drawn icon (`#` for count, half-arc gauge for pace, stopwatch for time) + `6px` gap + `#282828` Schoolbell value (`9`, `5'57"`, `30:35`).

### 6.4 Bento Stat Card (9-Up Summary Tile)
- **Anatomy:** Wobbly accent-colored SVG frame (`1.75px`) → top-left soft-tinted eyebrow (`12px`) → primary-ink stat (`18px`, `4px` below) → centered micro-visualization filling bottom 55% of card.
- **States:** Default (flat on paper), Hover/Focus (subtle `scale(1.015)` lift), Pressed (`scale(0.97)` → zooms into corresponding full-screen Story slide).

### 6.5 Story Progress Bar
- **Anatomy:** 9 hand-drawn wavy horizontal dashes (`2.5px` stroke, `4px` gap) spanning full safe width below the `zaoka` wordmark.
- **States:** Completed = `#282828`, Active = fills left-to-right in the current slide's marker ink (`#D55D1C`, `#E521A8`, `#E7B429`, etc.), Upcoming = `#D6D6D6`.

### 6.6 Share Card Control Dock
- **Row 1 (Style Swatches):** Left cluster = Ink mode (Multi-color 6-dot flower, Charcoal `#282828` dot, Light `#F2F2F2` dot); Right cluster = Canvas mode (Obsidian `#171717` square, Paper `#F2F2F2` square, Checkerboard transparent square). Active swatch in each cluster is wrapped in hand-drawn `( )`.
- **Row 2 (Export Bar):** Left = `( still ) moving` toggle; Right = hand-drawn Copy, Download, and Instagram Share icons (`20px`, `1.75px` stroke).

### 6.7 Micro Data Visualization Primitives
1. **Hand-Drawn Bar Chart:** Organic rounded-cap vertical strokes (`#CA4615`), peak bar in `#E7B429`, month initials below, value labels above.
2. **Monthly Dot Calendar:** 7-column `S M T W T F S` grid; `6px` circles (`#A9A9A9` rest days, `#E7B429` or `#4B7CF0` run days).
3. **Organic Blob Grid:** 3×4 grid of hand-drawn irregular blobs (`#E521A8`) whose area scales with monthly count; max month renders as a 16-point `#282828` starburst.
4. **Radial 24h Dot Clock:** Faint concentric guide rings with `12 AM / 6 AM / 12 PM / 6 PM` ticks; runs plotted as scattered `#E7B429` / `#D55D1C` dots with a soft tinted sector highlighting the dominant time window.
5. **GPS Route Trace / Tapestry:** `2.5px` rounded polyline on day view, or `10×12` miniature grid of every run's shape on year view.
6. **Weekday Dot Columns & Streak Matrix:** Vertical stacks of `#9367F1` dots (peak day highlighted in `#E521A8`) and open/filled `#4B7CF0` dot rings for consecutive streaks.

---

## 7. Motion & Interaction System

Gated by interaction frequency and built on custom ease-out curves (never `ease-in` on UI):

| Interaction | Frequency Tier | Duration | Curve | Physical Behavior |
| --- | --- | --- | --- | --- |
| Button / Card Press | High | `120ms` | `--ease-out` | `scale(0.97)` on `:active`; brackets pull inward `1px`. |
| Parenthesis Bracket Snap | Medium | `180ms` | `--ease-out` | `( )` fades & slides onto newly selected option; old brackets fade out in `120ms`. |
| Period / Date Swap | Medium | `220ms` | `--ease-out` | Outgoing polyline numeral & trace fade to `0` (passing through `0.18` ghost) as incoming strokes draw on. |
| Polyline / Route Draw-On | Occasional / Delight | `650ms` | `--ease-out` | `stroke-dashoffset` draws digits and GPS path in parallel; `still / moving` toggles continuous subtle loop. |
| Bottom Sheet (Emoji Tray) | Occasional | `280ms` | `--ease-drawer` | Slides up from bottom with dimmed `rgba(0,0,0,0.22)` scrim; velocity-dismissible. |
| Story Auto-Advance | Rare / Delight | `5000ms` | `linear` | Active wavy dash fills in slide's marker color; tap left/right to jump, `||` to pause. |

- **Reduced Motion (`prefers-reduced-motion: reduce`):** Replace stroke draw-on and slide transitions with `150ms` opacity crossfades; disable continuous `moving` export loops by default.

---

## 8. Anti-Patterns — Do's & Don'ts

| Do | Don't |
| --- | --- |
| Use `#F2F2F2` matte paper and `#282828` soft charcoal ink. | Never use sterile `#FFFFFF` + harsh `#000000` or generic dark-mode glassmorphism. |
| Wrap active controls in hand-drawn `( )` parentheses. | Never put heavy filled pill buttons, drop-shadow CTAs, or pill-inside-pill toolbars. |
| Keep cards flat on paper with a single colored wobbly outline. | Never add white card fills, gray inner borders, or heavy elevation shadows to bento tiles. |
| Build hierarchy with size, whitespace, and primary vs. soft ink tint. | Never faux-bold `Schoolbell` or mix 3+ font families on one screen. |
| Keep icons to one unified `1.75px` hand-drawn stroke set. | Never drop stock Material/SF Symbols or emoji-as-UI-icons (emoji are *user-chosen route stamps* only, never app chrome). |
| Limit every screen to 1 hero focal object and 3–7 real strings. | Never cram sparklines, badges, helper copy, or secondary toolbars onto diary views. |