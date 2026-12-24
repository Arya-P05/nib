# nib

A quiet, paper-first mobile journaling app built on a hand-drawn felt-tip sketchbook design system.

![nib 4-screen concept overview](mockups/00-overview.png)

## Quick links

- **Ethos:** [ETHOS.md](ETHOS.md)
- **App specification:** [mockups/SPEC.md](mockups/SPEC.md)
- **Design system guide:** [design-system/DESIGN-SYSTEM.md](design-system/DESIGN-SYSTEM.md)
- **Design tokens:** [design-system/tokens.css](design-system/tokens.css) · [design-system/tokens.json](design-system/tokens.json)

## Folder index

```text
nib/
├── README.md
├── ETHOS.md                          # Product philosophy & design principles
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

## React Native app

The app lives in `src/app` with shared drawing components in `src/components` and local journal storage and metrics in `src/lib`. It opens to the current month without an account. Entries are stored in SQLite on the device, and photos and recordings are stored in the app's document directory.

### Run locally

Use Node 24 LTS and install dependencies with `npm ci`.

```sh
npm run ios
```

For a native development build on the iOS Simulator, run `npx expo run:ios`. For Android, use `npx expo run:android` with an emulator or device configured. Start Metro with `npm start` after installing the development build. The speech recognition module requires a development build. On-device transcription depends on the installed language model and device support.

### Checks

```sh
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

### Journal and sharing

Tap a calendar day to write or edit an entry. Use the composer toolbar to attach a photo, record a memo, change mood, add tags, or insert a reflection prompt. Tap the timestamp to add a location and the highlighted-line control to choose a recap quote. Search includes memo transcripts.

The bento icon opens the selected year's recap. Share recap opens the keepsake editor. Still exports are PNG images and moving exports are four-second GIF loops. Copy places a still image on the clipboard. Save requests photo-library access and Story opens the system share sheet with a portrait image. The home overflow offers a local journal export through the share sheet.

Cloud sync is not configured. The exported JSON includes local media references, so it is not a portable media backup. Native permissions and speech availability should be tested on a physical device.

### TestFlight releases

Increment `expo.ios.buildNumber` in `app.json` before creating each release archive. After archiving, attach the matching React Native release symbols before uploading to App Store Connect.

```sh
scripts/attach-ios-symbols.sh /path/to/nib.xcarchive
```

The script downloads and caches the release dSYMs from Maven and verifies their UUIDs against the archived frameworks before attaching them. Upload the archive through Xcode Organizer or the App Store Connect export workflow.
