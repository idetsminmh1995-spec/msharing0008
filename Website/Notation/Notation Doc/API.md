# Public API

**API version:** `0.1.0`
**Score schema:** `1`

## Score core

```ts
fraction(numerator, denominator?): Fraction
writtenDurationToFraction(duration): Fraction

makeScore(input): ScoreDocument
makePart(input): Part
makeStaff(input): Staff
makeMeasure(input): Measure
makeVoice(input): Voice
makeNote(input): NoteEvent
makeRest(input): RestEvent
makeChord(input): ChordEvent

validateScore(score): readonly Diagnostic[]
serializeScore(score): string
deserializeScore(text): { score?, diagnostics }
```

## SMuFL / Bravura

```ts
createBravuraFont(bytes: Uint8Array | ArrayBuffer): BravuraFont
createGlyphLibrary(bytes: Uint8Array | ArrayBuffer): GlyphLibrary

glyph(font, name): Glyph
glyphSvg(font, name, options?): string
glyphNames(): readonly string[]
hasGlyph(name): boolean
```

`Glyph` carries the SMuFL name, codepoint, description, SVG path in font
units, SMuFL bounding box in staff spaces, anchors, advance width, and the
font's units-per-em.

`GlyphLibrary` is the single surface for Writer toolbar icons:

```ts
library.glyph("noteheadBlack")
library.glyphSvg("noteheadBlack", { size: 24 })
```

A glyph missing from Bravura throws `MissingGlyphError` with code
`MISSING_GLYPH`; it never falls back to a hand-drawn shape.

## Font input

The engine does not fetch a font. The host supplies Bravura bytes:

```ts
import { readFileSync } from "node:fs";
const library = createGlyphLibrary(readFileSync("third_party/bravura/Bravura.otf"));
```

The pinned metadata is generated from `third_party/bravura/Bravura.json` and
`glyphnames.json` by `npm run bravura:metadata`.

## Layout

```ts
layoutScore(score, options?): LayoutResult
```

`LayoutResult` is JSON serializable and contains:

- `pages` — page index, width, height, system indexes
- `systems` — page, x/y, width/height, measure indexes
- `staves` — part/staff, system, page, top line y, line spacing
- `measures` — part/staff, system, x/y, width/height
- `events` — stable `sourceId`, noteheads, stem, flags, dots, accidental,
  ledger lines, articulations, dynamics, lyrics
- `symbols` — clef, key signature, time signature, tempo/text
- `beams`, `spans` (ties/slurs), `marks`, `lyrics`
- `diagnostics`

`options.glyphs` accepts a `GlyphMetricsSource`; without it the pinned Bravura
metadata supplies bounding boxes, anchors, and advances. The default layout is
80×110 staff-space pages with 4-space staves and four measures per system.
