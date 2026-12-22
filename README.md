# nib

A quiet, paper-first mobile journaling app built on a hand-drawn felt-tip sketchbook design system.

![nib 4-screen concept overview](mockups/00-overview.png)

## Quick links

- **App specification:** [mockups/SPEC.md](mockups/SPEC.md)
- **Design system guide:** [design-system/DESIGN-SYSTEM.md](design-system/DESIGN-SYSTEM.md)
- **Design tokens:** [design-system/tokens.css](design-system/tokens.css) · [design-system/tokens.json](design-system/tokens.json)

## Folder index

```text
nib/
├── README.md
├── design-system/
│   ├── DESIGN-SYSTEM.md              # Palette, typography, stroke, motion & component spec
│   ├── tokens.css                    # Two-layer CSS custom properties (primitives -> semantic)
│   ├── tokens.json                   # W3C-style JSON token export
│   ├── specimen.html                 # Interactive HTML/SVG design system specimen
│   ├── fonts/
│   │   ├── Schoolbell-Regular.ttf    # Hand-drawn diary UI voice
│   │   └── MonaSans.ttf              # Clean supporting & prose typography
│   └── specimens/
│       ├── 01-foundations.png        # Paper, ink, 6 felt-tip markers, type & stroke rules
│       ├── 02-components.png         # Wobbly cards, ( ... ) controls, 14 icons & micro-viz
│       └── 03-example-composition.png# Full mobile compositions in light paper & obsidian
└── mockups/
    ├── SPEC.md                       # Complete 4-screen builder specification for nib
    ├── mockups.html                  # Interactive HTML/SVG source for all views
    ├── 00-overview.png               # Studio board: app icons + all 4 screens (@2x)
    ├── 01-today-diary.png            # Screen 01 · Monthly Diary Home
    ├── 02-entry-composer.png         # Screen 02 · Paper Writing Canvas
    ├── 03-year-bento.png             # Screen 03 · Your 2026, Collected (3x3 bento)
    └── 04-memory-share-card.png      # Screen 04 · Obsidian Keepsake Share Card
```

## Design system specimens

| Foundations | Components | Compositions |
| --- | --- | --- |
| ![Foundations](design-system/specimens/01-foundations.png) | ![Components](design-system/specimens/02-components.png) | ![Compositions](design-system/specimens/03-example-composition.png) |

## Viewing locally

Both interactive HTML files are self-contained and use relative links to local tokens and fonts:

- Open `design-system/specimen.html` in your browser to inspect all tokens, strokes, icons, and specimen sheets.
- Open `mockups/mockups.html` to view the full **nib** studio board and all four mobile screens. You can also isolate individual views with query params:
  - `mockups/mockups.html?view=overview`
  - `mockups/mockups.html?view=01` (Monthly Diary Home)
  - `mockups/mockups.html?view=02` (Paper Writing Canvas)
  - `mockups/mockups.html?view=03` (Your 2026, Collected)
  - `mockups/mockups.html?view=04` (Obsidian Keepsake Share)
