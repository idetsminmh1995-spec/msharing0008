# Public API

**API version:** `0.1.0`
**Score schema:** `1`

## Canonical data contract

One JSON Schema defines the three data shapes that cross the engine boundary:
[`schema/notation.schema.json`](../Notation%20Engine/schema/notation.schema.json)
(JSON Schema draft 2020-12).

| Boundary type | Producer | Consumer | Schema definition |
| --- | --- | --- | --- |
| `ScoreDocument` | `makeScore()`, `readScore()` / `readMusicFile()`, `deserializeScore()` | Writer, exporters, `layoutScore()`, `buildPlaybackTimeline()` | `#/$defs/ScoreDocument` |
| `LayoutResult` | `layoutScore()`, `renderScore().layout` | Video, hit-testing, hosts that need geometry without SVG | `#/$defs/LayoutResult` |
| `PlaybackTimeline` | `buildPlaybackTimeline()` | Sound Engine | `#/$defs/PlaybackTimeline` |

`validateScore()` validates the score model and returns `Diagnostic[]`.
`serializeScore()` / `deserializeScore()` round-trip that model. The schema
also names `Diagnostic`, `Fraction`, `Pitch`, `WrittenDuration`, `Event`,
`EventLayout` and `PlaybackNote`; a host that needs JSON interoperability
should validate against it rather than infer fields from an example. Every
exported symbol is listed in [`PUBLIC_SURFACE.md`](PUBLIC_SURFACE.md), generated
by `npm run api:surface`. A runnable end-to-end example lives at
[`Notation Engine/examples/public-api.mjs`](../Notation%20Engine/examples/public-api.mjs)
(`npm run example`).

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
makeChordFrame(input): ChordFrame
chordFrameFromFrets(frets, options?): ChordFrame | undefined
makeStringSetup(input): StringSetup

validateScore(score): readonly Diagnostic[]
serializeScore(score): string
deserializeScore(text): { score?, diagnostics }
exportMusicXml(score, options?): { text?, diagnostics }
exportMidi(score, options?): { bytes?, diagnostics }
exportScore(score, format, options?): { data?, diagnostics }
```

`Part.stringSetup` is `{ count, tuning, capo? }`: `tuning` is ordered low
string first in sounding pitch. `makeStringSetup()` builds one; the engine
presets are `GUITAR_STANDARD`, `GUITAR_DROP_D`, `GUITAR_SEVEN_STRING`,
`BASS_FOUR_STRING` and `BASS_FIVE_STRING`. A `Measure.instrumentChanges`
entry names a mid-measure instrument switch; the target instrument is declared
in `ScoreDocument.instruments`. `staffMove` records a MuseScore cross-staff
placement, and `beamVoice` keeps a moved event in the beam group that owns it.

## String and fret

```ts
resolveStringSetup(name?, program?, options?): StringSetup | undefined
finalizeStringFrets(score, programs?): { score, diagnostics }
midiToScoreWithDiagnostics(midi, options?): { score, diagnostics }
```

`resolveStringSetup()` reads names such as `7-string`, `drop D` and `capo 2`,
and falls back to a GM program (24-31 guitar, 32-39 bass).
`finalizeStringFrets()` adds a playable string/fret to notes and chord tones
that have none, and reports `STRING_FRET_PITCH_MISMATCH`,
`STRING_FRET_OUT_OF_RANGE` or `UNPLAYABLE_STRING_PITCH` without dropping the
note. `midiToScoreWithDiagnostics()` exposes the same diagnostics for a MIDI
preview; `midiToScore()` still returns only the score.

## SMuFL / Bravura

```ts
createBravuraFont(bytes: Uint8Array | ArrayBuffer): BravuraFont
createGlyphLibrary(bytes: Uint8Array | ArrayBuffer): GlyphLibrary

glyph(font, name): Glyph
glyphSvg(font, name, options?): string
glyphNames(): readonly string[]
hasGlyph(name): boolean
hasGlyphOutline(name): boolean
```

`hasGlyph()` checks the SMuFL metadata name. `hasGlyphOutline()` additionally
requires a non-empty Bravura outline, so a name that exists only in metadata is
not promised as drawable ink.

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
- `measures` — part/staff, system, x/y, width/height, and `multiMeasureRest` when the measure is a multi-measure rest
- `events` — stable `sourceId`, noteheads, stem, flags, dots, accidental,
  ledger lines, articulations, dynamics, lyrics, arpeggio, non-arpeggiate,
  tremolo and glissando data
- note and chord model events may carry `articulationPlacements`, a map keyed
  by articulation name with explicit `"above"`/`"below"` values; MusicXML reader
  placement is retained through chord aggregation and takes precedence over
  engraving defaults
- note-attached `dynamics` records carry `placement` when MusicXML states it;
  chord aggregation keeps one record per value/placement pair, and layout puts
  an above dynamic above the staff instead of always below
- `lyrics` records carry `placement`; an above lyric is laid out above the
  noteheads, while an unplaced lyric keeps the below-staff default
- a `Slur` carries `placement`; a below slur is laid out under the noteheads
  and its span uses a negative `height` so the arc bulges downward
- `RestEvent.displayPitch` carries MusicXML `<rest><display-step>`/
  `<display-octave>`, so a rest sits on the requested staff position instead
  of the middle line
- note and chord model events may carry `ornamentPlacements`, a map keyed by
  ornament name with explicit `"above"`/`"below"` values; MusicXML placement is
  retained through chord aggregation and takes precedence over the ornament's
  default above-staff position
- `symbols` — clef, key signature, time signature, tempo, text and Bravura dynamic marks, and page numbers on multi-page scores; text and dynamic symbols report `placement` when the file states above/below
- `chordSymbols` — stable source ID, display value, x/y and `placement`
- `hairpins` — crescendo/diminuendo segments with system, page, endpoints and opening spread
- `directions` on a measure carry `octaveShift` and `pedal` records; layout pairs their start/stop directions into `ottava` and `pedal` spans
- `endings` — repeat-ending bracket segments with number, system, endpoints and true hooks
- `spans` — tie, slur, `wavy` trill-extension, `glissando`, double-`tremolo`, `ottava` and `pedal` spans, split into one segment per system; a below slur uses a negative `height`; slur and tie endpoints sit just outside the noteheads, and a tie follows the stem side (`placement: "below"` for a stem-up note)
- `navigations` — segno/coda glyphs and D.C./D.S./Fine/To Coda text marks
- `beams` — one beam per group, with a limited slope (`y1`/`y2` differ when the notes differ in height); a multi-level beam's `segments` carry their own `y1`/`y2` so secondary beams follow the same slope; every stem stops at its own notehead (or chord edge), including a cross-staff beam, so an upper-staff stem never runs into the lower staff
- `marks`, `lyrics` — text bands are reserved separately for dynamics and lyrics below/above the staff, so a dynamic and a lyric do not share a baseline; multiple articulations stack by 1.2 staff spaces, and an above lyric clears an above ornament. A technique mark carries `sourceId` of the event that owns it, so a bend mark can be checked against its parsed `alter`
- accidental columns, long lyrics, many accidentals and attached dynamics add local horizontal padding to their onset, so dense engraving keeps glyph and text boxes apart; two voices at one onset are offset by the lower voice's measured glyph width plus 0.17 staff spaces, with a 1.35-space minimum, so a whole notehead or dotted note widens the gap instead of letting a rest sit inside it
- `measures[].barlines` — left/right barline style, forward/backward repeat directions with optional `times`, and `endings`
- above directions, tempo and segno/coda reserve top padding per system, and
  below directions/dynamics reserve the staff's entry height, so a first
  system clears the title/composer lines and a below mark on an upper staff
  clears the next staff's clef and key; directions at one position stack two
  staff spaces apart, different navigation kinds stack four apart, and an
  identical repeated navigation control is drawn once
- `symbols` also carries header metadata (`title`, `subtitle`, `lyricist`,
  `composer`, `copyright`) and measure numbers
- note/chord `wavyLines` — MusicXML `<wavy-line>` records with type and number
- `diagnostics`

Systems justify to the page width, and an explicit `Measure.layoutBreak`
(`system` or `page`) starts a new system or page before that measure. A
`Measure.multiMeasureRest` measure gets a wider slot and is rendered as an
H-bar with its count. Grand staves draw one brace per system;
part names, measure numbers and multi-page page numbers are symbols. A
measure number is drawn once per system, above the top staff, not once per
part or staff. A part name is reduced to one line by `singleLineText()`, so a
reader's line break becomes a space instead of joining two words. Voices
that share an onset are separated horizontally; in percussion a rest moves
clear of the drum notehead while the drum notehead keeps its x. Voice 1/3
stems point up while voice 2/4 stems point down. Horizontal spacing is duration-weighted
(interval length raised to 0.6 and normalised), so short values receive more
room than linear time. Articulations sit on the notehead side of the stem,
with above/below Bravura glyphs. The drawn articulation family covers
`detached-legato`, `spiccato`, `stress`, `unstress`, `soft-accent`, `scoop`,
`plop`, `doit` and `falloff` in addition to the basic staccato/accent/tenuto/
marcato/fermata set. Custom staff line counts, `notehead`, and
`stem` overrides are read from the model.

`options.glyphs` accepts a `GlyphMetricsSource`; without it the pinned Bravura
metadata supplies bounding boxes, anchors, and advances. The default layout is
80×110 staff-space pages with 4-space staves and four measures per system.
`options.layoutMode: "continuous"` puts every measure on one scrolling system
and widens the page to the run's natural width; it is the MuseScore-style
continuous view. The default is `"page"`, so existing page output is
byte-identical.

MusicXML layout distances are read into `ScoreDocument.layout` and
`Measure.spacing` as staff-space numbers. The reader accepts
`<defaults><system-layout>` and each `<print><system-layout>` for
`system-distance` and `top-system-distance`, and `<staff-layout>` for
`staff-distance`; values are divided by ten because MusicXML writes tenths of
a staff space. `system-distance` is the gap between the previous system's
bottom staff line and the next system's top staff line, `top-system-distance`
places the first system from the page top, and `staff-distance` is the gap
between the staves named by `<staff-layout number>`. A host may set the same
fields directly on `layout` or on an individual measure's `spacing`; a
measure's value wins over the score default.

Note-attached marks use Bravura artwork: `arpeggio` selects
`arpeggiatoUp`/`arpeggiatoDown`, a single `tremolo` selects `tremoloN`, and
`breath-mark`/`caesura` select `breathMarkComma`/`caesura`. Their explicit
MusicXML placement is preserved; when unset, both keep the existing above-staff
default. Other articulations likewise use any explicit placement before the
stem-side default. MusicXML ornament `placement="above|below"` is kept in
`ornamentPlacements` and applied by layout to trill, turn (including slashed
turn), and mordent-family marks; unplaced ornaments retain the existing
above-staff default. A glissando is a `glissando` span with an optional `lineType`
(`solid` or `wavy`) and `text`; a double tremolo is a `tremolo` span with
`marks`.

## Staff display

```ts
type StaffDisplay = "standard" | "tab" | "both" | "slash" | "numbered"
Staff.display?: StaffDisplay
layoutScore(score, { staffDisplay })
```

A single fretted staff can be presented five ways. `Staff.display` is the
persistent score setting; `LayoutOptions.staffDisplay` overrides it for a
preview without rewriting the score. A staff with a `TAB` clef and no
explicit `display` keeps TAB behaviour, so existing files are unchanged.

- `standard` draws pitched noteheads and converts a `TAB` clef to the
  part's pitched clef (treble, or bass for a part named bass).
- `tab` forces the TAB clef, uses the part's `stringSetup.count` for the
  staff lines, and draws each fret number on its string. A fret number in a
  chord shrinks to fit its string gap, and all white backings are drawn
  before any number so an upper or lower digit stays readable.
- `both` keeps the standard noteheads and adds each fret number below the
  staff. It is one combined staff, not a second linked staff.
- `slash` draws slash noteheads on the middle line with the original rhythm
  stems, flags and beams; pitch accidentals are suppressed.
- `numbered` draws scale-degree numbers in the key of the measure (1–7,
  with `#`/`b` when the written pitch differs from the key) and octave dots
  above or below the number.

Layout reports the choice on `StaffLayout.display` and `EventLayout.display`;
TAB and combined modes fill `EventLayout.fretTexts`, and numbered mode fills
`NoteheadLayout.text` / `octaveDots`. The SVG marks the event group with
`data-display` and uses `class="numbered-note"` for a degree. An unknown
`Staff.display` is reported by validation as `INVALID_STAFF_DISPLAY`.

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

## Cursor time mapping

```ts
buildCursorMap(score, layout, timeline, options?): CursorMap
cursorAtTick(map, tick): CursorLocation | undefined
cursorAtTime(map, seconds): CursorLocation | undefined
secondsToTick(map, seconds): number
tickToSeconds(map, tick): number
timeToTick // alias of secondsToTick
tickToTime // alias of tickToSeconds
```

`buildCursorMap()` precomputes one anchor per measure start, laid-out event
and measure end for a chosen part/staff (default: the first part's first
staff). Each `CursorLocation` carries the absolute page `x`/`y`, `pageIndex`,
`systemIndex`, `staffTop`, `staffBottom`, measure number, occurrence, tick
range, measure progress, and the score event that owns the anchor.
`cursorAtTick()` interpolates between adjacent anchors, so a host can ask
"where is the playhead at this tick?" without walking the score.
`cursorAtTime()` converts seconds through the timeline's tempo events first.

When several anchors share one tick, the cursor follows the lowest voice
number (the first voice); within that voice it takes the rightmost event, so
a grace note does not displace its main note. This keeps the playhead on the
melody at a multi-voice onset instead of jumping to the accompaniment. A
repeat jump and a volta ending change resolve at the same tick: the frame
before the jump is still on the old ending, and the jump tick is the entered
measure occurrence. First/second-ending traversal is covered by
`test/cursor-map.test.mjs`, including the skipped ending and the `repeat`
jump metadata.

`CursorMap.jumps` lists every repeat, D.C., D.S. and To Coda transition with
`{ kind, fromMeasureIndex, toMeasureIndex, fromOccurrence, tick }`; the
measure a jump enters also carries that jump on its start/event anchors. A
repeat or navigation jump does not add time, so the tick before and after the
jump is the same.

`options.partId`, `options.staffNumber` and `options.voiceNumber` select the
staff/voice to place the cursor on. A missing part, staff or layout produces
`CURSOR_PART_NOT_FOUND`, `CURSOR_STAFF_NOT_FOUND`,
`CURSOR_MEASURE_NOT_LAYOUT` or `CURSOR_STAFF_LAYOUT_MISSING` diagnostics and
never throws.

## Transpose, chord diagrams and hit-testing

```ts
transposeScore(score, options): { score, diagnostics }

hitTest(layout, point, options?): HitTestResult | undefined
hitTestEvent(layout, point, options?): HitTestResult | undefined
hitTestChordSymbol(layout, point, options?): HitTestResult | undefined
hitTestMeasure(layout, point, options?): HitTestResult | undefined

chordFrameFromFrets(frets, options?): ChordFrame | undefined
makeChordFrame(input): ChordFrame
```

`transposeScore()` is a pure transformation: written pitch, sounding pitch,
key signatures and simple chord-symbol roots/slash basses move together. It
supports chromatic semitones, optional diatonic spelling, flat/sharp spelling,
part selection, percussion skipping and optional clearing of fretted
string/fret positions. `TRANSPOSE_CHORD_SYMBOL_SKIPPED` is reported rather than
guessing an unparseable chord symbol. The input score is never mutated.

`hitTest()` uses layout geometry, not DOM attributes. It returns the note,
chord, rest or chord symbol under a point with its stable `eventId`/`sourceId`,
notehead index, measure and staff; a point outside every glyph falls back to
the containing measure. `hitTestEvent()` returns only a note/chord/rest,
`hitTestChordSymbol()` returns only a chord symbol text or diagram, and
`hitTestMeasure()` returns only the measure. `HitTestKind` includes
`"chord-symbol"`, and the result carries `chordSymbol` with the rendered frame.

`chordFrameFromFrets()` builds a `<harmony><frame>`-style diagram from fret
positions (index 0 = string 1, `null` = muted, `0` = open). Chord diagrams
already render through `renderSvg()`; MusicXML `<frame>`, Guitar Pro binary
chord blocks and GPIF `DiagramCollection` all feed this one frame model.

### Ownership

The Notation Engine owns the score data transform (`transposeScore`), the chord
diagram model/layout/SVG (`ChordFrame`, `chordFrameFromFrets`, `chordSymbols`)
and layout-space hit-testing. Writer owns the editor toolbar, selection,
transpose command invocation and undo/redo history; its `WriterHistory` and
`Writer.history.transposeCommand(engine, options)` wrap these public data
services. PDF/PNG output is a Writer/Web host workflow: it calls
`renderPageSvg()` for each page, then prints the pages to PDF or rasterizes
them to PNG. The Notation Engine exposes no PDF/PNG writer and no editor
history.

## Readers

```ts
readScore(input, options?): ReadResult
readMusicFile(bytes, options?): ReadResult
readMusicXml(source, options?): ReadResult
readGuitarPro(bytes, options?): ReadResult
readGuitarProPackage(bytes, options?, format?): ReadResult
midiToScore(midi, options?): ScoreDocument
```

`readScore()` accepts text or bytes and dispatches through `readMusicFile()`.
`ReadResult` carries `format` (`musicxml`, `mxl`, `abc`, `mei`, `mscx`,
`mscz`, `midi`, `gp3`, `gp4`, `gp5`, `gpx`, `gp`, or `unknown`), an optional
canonical `ScoreDocument`, an optional MIDI timeline, and diagnostics. The MusicXML reader is bounded to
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
readGuitarPro(bytes, options?): ReadResult
readGuitarProPackage(bytes, options?, format?): ReadResult
midiToScore(midi, options?): ScoreDocument
```

`readMusicFile` dispatches by signature and extension. `ReadResult.format` is
one of `musicxml`, `mxl`, `abc`, `mei`, `mscx`, `mscz`, `midi`, `gp3`,
`gp4`, `gp5`, `gpx`, `gp`, or `unknown`.
Score readers return `score`; the MIDI reader returns a `MidiFile` timeline in
`midi` (tempo, time signature, key signature, note on/off pairs, and program
changes), and `midiToScore(midi)` turns that timeline into a generated
`ScoreDocument` preview. `readMuseScore` groups staves by the file's `<Part>`
elements and returns each Part separately; a file without `<Part>` metadata
keeps all staves in one part. `readAbc` combines `V:` sections as voices of one
staff when their clef, key and meter agree, and gives differing voices their
own staves; it reads `(p:q:r` tuplets, repeat barlines, alternate endings and
quoted chord symbols.
See `FORMAT_SUPPORT.md` for each format's declared subset and losses.

## Instrument and percussion mapping

```ts
profileForMidiProgram(program): InstrumentProfile
profileForInstrumentName(name): InstrumentProfile | undefined
DRUM_PROFILE
GM_PROGRAM_NAMES
DRUM_DISPLAY
drumDisplayFor(note): DrumDisplay | undefined
drumDisplayKey(note): string | undefined
writtenPitchForMidi(note, profile): Pitch
```

`InstrumentProfile` names the General MIDI program, its family, its default
clef, and its written-to-sounding transposition. `profileForMidiProgram(42)`
is the Cello profile with bass clef; `profileForInstrumentName("Drum Kit")`
returns the percussion profile. MIDI program changes are read into
`MidiFile.programChanges`; `midiToScore()` chooses the profile at the first
note of each track/channel, keeps a real track name when one exists, and uses
the program name for a generic `Track N` name. Channel 10 and drum-like track
names always use the percussion profile.

MIDI pitch spelling follows the first key signature: sharps for a sharp key,
flats for a flat key. `DRUM_INSTRUMENTS` is the canonical percussion map for
GM1 keys 35-81 and GM2 keys 27-34 and 82-87. Each row is one instrument with
its GM key, name, staff step/octave, notehead (`normal`, `x`, `x-open`,
`diamond`, `triangle`, `cross`, `circle-x` or `square`) and stem direction.
`x-open` is the open hi-hat spelling: it draws the same x head as `x` (sized
by duration) with a small SMuFL `pictOpen` ring above. Half-open and closed
states use `pictHalfOpen1`, `pictHalfOpen2` and `brassMuteClosed`. A
row may name an `aliasOf` key when it is the same instrument as that row, so
the two keys share one lane. Different instruments never share a lane. The
table and every row are frozen; `DRUM_DISPLAY` is derived from it and is frozen
too, so a host cannot change one instrument's position, notehead or stem
separately. `drumInstrumentFor(key)` returns the frozen row. `MAPPING.md`
lists the full table. The map is used for MIDI drum notation, Guitar Pro
percussion and MusicXML `<unpitched>` notes with `<midi-unpitched>`; for the
MusicXML case the table supplies the written pitch, notehead and stem, while
the GM key remains the sounding pitch. The map is the public table a host can
inspect. A MIDI drum event keeps the display
pitch for engraving and the original GM key as `soundingPitch`, so playback
uses the drum sound rather than the staff position.

MusicXML `<transpose>` is applied to `soundingPitch` only; the drawn `pitch`
stays written. This also applies to every chord tone. An unpitched MusicXML
note linked to `<midi-instrument><midi-unpitched>` takes that 1-based GM key as
its sounding pitch. A part with no clef takes the default clef from its
instrument name or `<midi-program>`, falling back to treble.

## Playback timeline (Phase 6)

```ts
buildPlaybackTimeline(score, options?): PlaybackTimeline
TICKS_PER_QUARTER // 960
```

`PlaybackTimeline` contains exact tick timing, tempo/time/key events, expanded
measures, per-part/staff tracks, tied notes, percussion identity, and
diagnostics. `PlaybackNote.sourceId` points back to the score event;
`PlaybackNote.id` is unique per repeated occurrence. An active `<octave-shift>`
changes `soundingPitch` and `midiNote` only; the written `pitch` is unchanged. Forward/backward
repeat barlines are expanded before notes are emitted; repeat endings are
skipped by pass number, so the first ending is skipped on the final pass and
the second ending plays after it. Navigation controls (`da-capo`,
`dal-segno`, `to-coda`, `fine`, `segno`, `coda`) carry a position and, where
needed, a resolved `targetId`; sound-only `<sound>` navigation feeds the same
controls. `PlaybackTimeline.jumps` names every repeat/D.C./D.S./To Coda
transition as `{ kind, fromMeasureIndex, toMeasureIndex, fromOccurrence,
tick }`, and the entered `PlaybackMeasure.jump` carries the same record.
`PlaybackTimeline.instrumentChanges` lists score instrument switches, and a
note after one carries the active `PlaybackNote.instrumentId`. See
`SOUND_ENGINE_CONTRACT.md` for the Sound Engine boundary.

Articulations are part of playback. `staccato` releases after half the
written value, `staccatissimo` after a quarter, `accent` adds 0.15 to velocity
and `marcato` adds 0.25 (both clamped to 1). The shortening is applied after
swing, so a swung note keeps its swung onset.

`options.swing` changes only playback timing: `{ ratio, unit }`, where
`ratio` is the share of each pair given to the first note (`2/3` is 2:1
eighth swing) and `unit` is `8` or `16`. Off-beat notes are delayed to the
swung position and shortened to the remaining pair; straight playback is the
default, so the timeline is unchanged without the option.

## Score export

```ts
exportMusicXml(score, { divisions? }?): { text?, diagnostics }
exportMidi(score, playbackOptions?): { bytes?, diagnostics }
exportScore(score, "musicxml" | "midi" | "json", options?): { data?, diagnostics }
```

`exportMusicXml()` writes deterministic MusicXML 4.0 partwise. It writes the
work title, creators, rights, layout distances, part groups, parts/staves,
key/time/clef/tempo changes, staff tuning and capo, note and rest durations,
chords, voices, ties/slurs, lyrics, articulations, ornaments and wavy lines,
note-attached dynamics, technical marks and guitar techniques, chord symbols
with frames, figured bass, barlines/repeats/endings, print breaks, multiple
rests and navigation marks. The read → write → read contract is tested on the
partwise, grand-staff, timewise and drum fixtures; tests compare semantic
score content rather than regenerated IDs.
Percussion is written as `<unpitched>` with one `midi-instrument` per sounding
GM key, so both its display pitch and its sounding pitch survive. A staff whose
notes share one written/sounding interval gets a single `<transpose>`; a mixed
interval is reported as `MUSICXML_EXPORT_TRANSPOSE_MIXED` and is not guessed.
Performance automation is not represented in MusicXML; it is reported as
`MUSICXML_EXPORT_PERFORMANCE_OMITTED`.

`exportMidi()` writes a Standard MIDI File (format 0) from
`buildPlaybackTimeline()`, so ties, repeats and navigation use the playback
timing. It writes tempo, time signature and key signature meta events, part
program/bank and volume/pan controllers, percussion on channel 10, and one
note-on/note-off pair per sounding note. A score with validation errors returns
diagnostics and no bytes, never a malformed file.

`serializeScore()`/`deserializeScore()` remain the canonical JSON storage path.
PDF/print is not an engine writer yet; `renderScore()` returns the SVG that a
future print/PDF host can paginate. `exportScore()` is only a dispatcher for the
three implemented formats.

## Guitar marks, chord diagrams and cross-staff beams

`NoteEvent.accidentalDisplay` and `ChordTone.accidentalDisplay` carry an
explicit MusicXML `<accidental>` display. The values are `normal`,
`cautionary`, `editorial` and `parentheses`. An explicit value forces the
accidental to draw even when the pitch already agrees with the key signature;
`cautionary`, `editorial` and `parentheses` add Bravura parenthesis glyphs.
`makeChord()` accepts `toneAccidentalDisplays` for the same per-tone control.
The SVG wraps each accidental in `data-accidental` with
`data-accidental-display` when the file stated one. Accidental state is per
staff and measure: a repeated pitch draws once per octave, and a later natural
draws the cancellation. Stem direction uses the note farthest from the middle
line; a note on the middle line points down.

`NoteEvent.fingering` and `ChordEvent.fingering` carry MusicXML
`<technical><fingering>` strings. They draw above the note as text marks, one
per entry.

`NoteEvent.guitarTechniques` and `ChordEvent.guitarTechniques` carry
`GuitarTechnique` entries: `{ kind, alter?, type?, number?, direction?, hand?,
placement?, text? }`. The kinds are `bend`, `hammer-on`, `pull-off`,
`vibrato`, `slide`, `palm-mute`, `let-ring`, `harmonic`, `dead-note`,
`ghost-note`, `tap` and `whammy-bar`. A span kind pairs a `type: "start"` note
with the next `type: "stop"` note of the same `number`; a single mark has no
`type`. `<bend-alter>` becomes `alter` in semitones, so `alter: 2` is a whole
tone.

Drawing: a bend and a whammy bar draw a curved arrow with the interval, a
slide draws a straight line, hammer-on/pull-off/tap draw an arc labelled
`H`/`P`/`T`, palm mute and let ring draw a dashed span, and vibrato draws a
wave. A technique with `placement: "below"` is mirrored below the staff for
both `MarkLayout` and `SpanLayout`; the default remains above. A single
vibrato or tap mark uses its SMuFL glyph at a readable scale
(`MarkLayout.glyphScale`; 2.4 for the vibrato segment, 1.6 for a hand-tapping
glyph). `harmonic` turns a normal notehead into the diamond harmonic head and
keeps the `harm.` label. A `dead-note`/`ghost-note` technique also shapes a
normal notehead when the note does not state its own notehead: dead becomes
the X head, ghost gains parentheses. `<notehead parentheses="yes">` and a
notehead `x` remain the file-stated equivalent. TAB shows a ghost fret as
`(5)`, a dead fret as `x`, and offsets a slide line above the string instead
of drawing it inside the staff line.

`PlaybackTimeline.techniqueEvents` carries the same marks for the Sound
Engine: `{ id, sourceId, partId, staffNumber, voiceNumber, measureIndex,
measureNumber, occurrence, kind, tick, endTick, durationTicks, string?, fret?,
alter?, number?, type?, direction?, hand?, text? }`. A chord emits one mark per tone so
each mark keeps that tone's string and fret.

A `<harmony>` may carry `<frame>`; it becomes `ChordSymbol.frame` with
`strings`, `frets`, optional `firstFret` and `frame-note` entries. The chord
symbol renderer draws a compact fret grid beside the chord name, with filled
dots for stopped notes, `O` for open strings and the first-fret number. An
above-staff frame shares the chord text baseline; a `placement="below"` chord
keeps its frame below that baseline. The layout reserves the frame's top edge
inside the page and stacks the chord above the tempo and any high note. The
frame group carries the chord symbol's `data-source-id` so a host can find it.

`validateScore()` also checks chord-symbol identity, placement and frame
geometry (`INVALID_CHORD_SYMBOL`, `MISSING_CHORD_SYMBOL`,
`INVALID_CHORD_FRAME`), plus `accidentalDisplay`, fingering strings and guitar
technique kinds (`INVALID_ACCIDENTAL_DISPLAY`, `INVALID_STRING_LIST`,
`INVALID_GUITAR_TECHNIQUE`).

A MusicXML note's `<staff>` already routes it to that staff. A beam whose
events span more than one staff and has exactly one `begin` and one `end` is
drawn as one cross-staff beam; two complete per-staff beams in the same
measure stay separate. The Writer adapter round-trips all of these fields.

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
