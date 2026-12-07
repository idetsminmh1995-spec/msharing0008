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
