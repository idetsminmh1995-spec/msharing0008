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
`MISSING_GLYPH`; it never falls back to a hand-drawn shape. `glyphSvg()` uses
SMuFL staff-space units (units-per-em / 4), so a glyph's viewBox contains the
outline and the same call works for a 20 px toolbar icon.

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
- `beams`, `spans` (ties/slurs, including chord tone ties), `marks`, `lyrics`
- `measures[].barlines` — left/right barline style and repeat metadata
- `diagnostics`

Systems justify to the page width. Grand staves draw one brace per system;
part names and measure numbers are symbols; voice 2+ is offset; custom staff
line counts, `notehead`, and `stem` overrides are read from the model.

`options.glyphs` accepts a `GlyphMetricsSource`; without it the pinned Bravura
metadata supplies bounding boxes, anchors, and advances. The default layout is
80×110 staff-space pages with 4-space staves and four measures per system.

## SVG renderer

```ts
renderSvg(score, options): string
renderScoreSvg(score, options): string
renderLayoutSvg(layout, options): string
renderPageSvg(layout, pageIndex, options): string
```

`options.glyphs` is a `GlyphProvider` (a `GlyphLibrary` qualifies). The
renderer draws staff lines, barlines, clefs, keys, time signatures, noteheads,
rests, stems, flags, dots, accidentals, ledger lines, beams, ties, slurs,
articulations, dynamics, and lyrics as SVG.

All coordinates are staff spaces. The default scale is 10 px per staff space;
`scale`, `ink`, `background`, and `title` are optional. `renderLayoutSvg`
returns one SVG containing every page stacked vertically; `renderPageSvg`
returns one page with its own viewBox. The output is deterministic for the
same layout and options.

## Readers

```ts
readScore(input, options?): ReadResult
readMusicFile(bytes, options?): ReadResult
readMusicXml(source, options?): ReadResult
midiToScore(midi, options?): ScoreDocument
```

`readScore()` accepts text or bytes and dispatches through `readMusicFile()`.
`ReadResult` carries `format` (`musicxml`, `mxl`, `abc`, `mei`, `mscx`,
`mscz`, `midi`, or `unknown`), an optional canonical `ScoreDocument`, an
optional MIDI timeline, and diagnostics. The MusicXML reader is bounded to
partwise and timewise scores; MXL reads the container rootfile or the first
MusicXML/XML file in the ZIP. `midiToScore()` converts a parsed `MidiFile`
timeline into a generated notation preview; it does not recover original
spelling, voices, beams, rests or ties. See `FORMAT_SUPPORT.md` for the
declared subset and losses.

## Readers (Phase 5b)

```ts
readMusicFile(bytes, options?): ReadResult
readMusicXml(source, options?): ReadResult
readAbc(source, options?): ReadResult
readMei(source, options?): ReadResult
readMuseScore(source, options?): ReadResult
readMscz(bytes, options?): ReadResult
readMidiFile(bytes, options?): ReadResult
midiToScore(midi, options?): ScoreDocument
```

`readMusicFile` dispatches by signature and extension. `ReadResult.format` is
one of `musicxml`, `mxl`, `abc`, `mei`, `mscx`, `mscz`, `midi`, or `unknown`.
Score readers return `score`; the MIDI reader returns a `MidiFile` timeline in
`midi` (tempo, time signature, key signature, and note on/off pairs), and
`midiToScore(midi)` turns that timeline into a generated `ScoreDocument`
preview. See `FORMAT_SUPPORT.md` for each format's declared subset and losses.

## Playback timeline (Phase 6)

```ts
buildPlaybackTimeline(score, options?): PlaybackTimeline
TICKS_PER_QUARTER // 960
```

`PlaybackTimeline` contains exact tick timing, tempo/time/key events, expanded
measures, per-part/staff tracks, tied notes, percussion identity, and
diagnostics. `PlaybackNote.sourceId` points back to the score event;
`PlaybackNote.id` is unique per repeated occurrence. See
`SOUND_ENGINE_CONTRACT.md` for the Sound Engine boundary.

## Score rendering and source map (Phase 7)

```ts
renderScore(score, options): RenderResult
renderLayoutDocument(layout, options): RenderResult
```

`RenderResult` is `{ svg, layout, sourceMap, diagnostics, version }`.

`renderScore()` is the Writer score-display entry point. Every rendered
note/chord/rest is wrapped in a `data-source-id` group and the returned
`sourceMap` names its stable score event, SVG element id, kind, page, and
anchor. `renderSvg()` remains the string-only convenience API.


## Accessibility

Every rendered SVG root carries `role="img"`, `aria-label` (the score title or
`Music notation`), `focusable="false"`, and a `<title>` when a title is
supplied. The source map remains the machine-readable selection surface.
