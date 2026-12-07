# M Sharing Notation Engine — Public API

**API version:** `1.0.0`
**Score schema version:** `1`
**Reader version:** `0.2.0`
**Timeline version:** `0.1.0`
**MIDI reader version:** `0.1.0`
**Bravura version:** `1.482`

## One entry point

The package exports everything callers may use from its root. The `exports`
map exposes only `"."`; internal `dist/` paths are not part of the contract.

```js
import {
  PUBLIC_API_VERSION,
  SCORE_SCHEMA_VERSION,
  readMusicFile,
  validateScore,
  serializeScore,
  deserializeScore,
} from "@m-sharing/notation-engine";
```

There is no permission, login, account, or caller check in the API. Any code
that can import the package may call it.

## Reading

```ts
readMusicFile(input: Uint8Array | string, options?: ReadOptions): ReadResult
readMusicXml(text: string, options?: ReadOptions): ReadResult
readMxl(bytes: Uint8Array, options?: ReadOptions): ReadResult
readMidiFile(bytes: Uint8Array, options?: ReadOptions): ReadResult
readMuseScoreText(text: string, options?: ReadOptions): ReadResult
readMuseScoreArchive(bytes: Uint8Array, options?: ReadOptions): ReadResult
readAbc(text: string, options?: ReadOptions): ReadResult
readMei(text: string, options?: ReadOptions): ReadResult
detectMusicFormat(input: Uint8Array | string, options?: ReadOptions): DetectionResult
```

`ReadResult` is plain data:

```ts
interface ReadResult {
  format: "musicxml" | "midi" | "musescore" | "abc" | "mei" | "unknown";
  container: "xml" | "zip" | "binary" | "text" | "unknown";
  readerVersion: string;
  fidelity: "semantic" | "event-timing" | "lossy";
  score?: ScoreDocument;
  midi?: MidiFile;
  diagnostics: readonly Diagnostic[];
  losses: readonly LossReport[];
}
```

- `score` is present when recovery succeeds.
- `diagnostics` carry stable codes and severities.
- `losses` record content that was understood but is not represented.
- The same bytes always produce the same result; input bytes are never modified.

`ReadOptions` sets optional limits (`maxInputBytes`, `maxXmlDepth`,
`maxXmlNodes`, `maxXmlTextBytes`, `maxZipEntries`,
`maxZipUncompressedBytes`, `maxMeasures`, `maxEvents`, `maxAbcLines`,
`maxAbcLineLength`) and an optional `filename`. Detection uses content, not
the extension.

### Reader coverage

| Format | Input | Fidelity | Bounded subset |
|---|---|---|---|
| MusicXML | `.xml`, `.musicxml`, `.mxl` | semantic | As declared in the MusicXML section |
| MIDI | `.mid`, `.midi` | event-timing | Notes, tempo, time/key, channels, percussion |
| MuseScore | `.mscx`, `.mscz` | semantic | One part, one staff, one voice; chord/rest, duration type and dots, MIDI pitch, key/time/clef/tempo, lyrics, articulations |
| ABC | text | semantic | Headers `X/T/C/M/L/Q/K`; notes, rests, chords, accidentals, octaves, durations; one voice |
| MEI | `.mei` XML | semantic | One score/section/staff/layer; note/rest/mRest/space/chord, pitch/accidental/duration/dots/tie/articulation, score-def key/meter/clef/tempo |

`.mscz` selects a single `.mscx` entry by sorted name, so archive entry order
does not change the result. A `.mscz` and its extracted `.mscx` produce the same
score and diagnostics for the supported subset. Each new reader reports
unsupported content in `losses` rather than silently guessing, and each has its
own parser module; none calls the MusicXML reader.

## Score model

`ScoreDocument` is the canonical score. It contains parts, instruments,
staves, measures, voices, notes, rests, chords, unpitched percussion, ties,
grace notes, clefs, key/time signatures, tempo, directions, harmony,
barlines, repeats, endings, and navigation controls. Pitched notes carry a
written `pitch` and, when needed, a `soundingPitch`.

Exact timing uses reduced fractions of a whole note:

```ts
fraction(1, 6); // a quarter-note triplet
writtenDurationToFraction({ base: 4, tuplet: { actual: 3, normal: 2 } });
```

Builders are exported for hand-authored scores: `makeScore`, `makePart`,
`makeStaff`, `makeMeasure`, `makeVoice`, `makeNote`, `makeRest`, `makeChord`,
`makeUnpitched`, `makeDirection`, `makeBarline`, `makeHarmony` (via
`makeChordSymbol`), `makeTime`, `makeKey`, `makeClef`, `makeTempo`,
`makeAttributes`, `makeInstrument`, `makePitch`, and `makeWrittenDuration`.

## Validation and serialization

```ts
validateScore(score: ScoreDocument): readonly Diagnostic[]
serializeScore(score: ScoreDocument): string
deserializeScore(text: string): DeserializeResult
```

- `validateScore` never modifies the input and returns stable diagnostics for
  duplicate/missing IDs, broken references, bad or mismatched durations,
  measure overflow, voice overlap, invalid values, unmatched ties, and
  ending/repeat/navigation problems.
- `serializeScore` produces deterministic, key-sorted, versioned JSON. It
  throws `ScoreSerializationError` (with the diagnostics) when the score has
  validation errors.
- `deserializeScore` returns `{ score?, diagnostics }`; it reports invalid
  JSON, an unsupported schema version, or an invalid shape without throwing.





## Layout, SVG, and consistency

```ts
layoutScore(score: ScoreDocument, options?: LayoutOptions): LaidOutScore
renderSvg(score: ScoreDocument, options?: RenderOptions): SvgResult
checkDisplaySoundConsistency(score: ScoreDocument): ConsistencyResult
```

`layoutScore` computes deterministic measure widths, system breaks, page breaks,
margins, staff groups, and justified or non-justified horizontal placement. A
`LaidOutScore` contains pages, systems, and measure coordinates. Overflow is
reported as `MEASURE_OVERFLOW`, `SYSTEM_OVERFLOW`, or `PAGE_OVERFLOW`; content
is never clipped silently. `MEASURE_COUNT_MISMATCH` and `EMPTY_SCORE` cover
incomplete input.

`renderSvg` returns one deterministic SVG document with page frames, systems,
staff lines, glyph paths, stems, beams, curves, marks, and text-fallback lyrics.
Notes and rests carry `data-source-id`, glyphs carry `data-glyph`, and each page
and system carries a stable `data-page` / `data-system` label. Lyrics use
`data-text-fallback="true"` and a host-selectable text family (default
`serif`). The same score, options, and version produce identical SVG.

`checkDisplaySoundConsistency` compares the drawn note source IDs with the
playback timeline. A tie is one timeline event carrying both source IDs; rests
have no timeline event. It reports `DISPLAY_SOUND_MISMATCH` when either side has
an unmatched source and `DISPLAY_SOUND_SCORE_INVALID` when validation errors
prevent a proof. Repeated performances reuse the written source ID, so the check
compares the written source set.

## Notation geometry

```ts
buildNotationGeometry(score: ScoreDocument, options?: GeometryOptions): NotationGeometry
```

Geometry uses staff spaces: y is up, one staff space is one unit, and a
five-line staff runs from y=2 (top) to y=-2 (bottom). `staffPositionForPitch`
places a written pitch for G, F, C, percussion, and TAB clefs. The result
contains clefs, notes (notehead, stem, flag, dots, accidental, ledger lines),
rests, beams, ties, slurs, marks (articulations, dynamics, ornaments), lyrics,
and diagnostics. Horizontal positions are an inspection placeholder in Phase 6;
Phase 7 owns measure and system layout.

Glyphs are addressed by SMuFL name through `BRAVURA_GLYPHS` and `requireGlyph`.
The data is generated from the pinned Bravura 1.482 font and SMuFL metadata:
`BRAVURA_VERSION`, advances, bounding boxes, anchors, and SVG paths are
committed. A missing glyph returns `MISSING_GLYPH`; unsupported noteheads,
accidentals, flags, rests, articulations, dynamics, and ornaments return stable
diagnostics rather than silently drawing a different symbol.

`slurGeometry` is available as geometry; the current score model has no slur
element, so `buildNotationGeometry` returns an empty `slurs` array. Lyrics use a
text placement, not a music glyph; the text font policy remains a host decision.

Bravura provenance, checksums, license text, and notices are recorded in
`BRAVURA_LICENSE.md` and `third_party/bravura/SOURCE.json`.
## MIDI

```ts
readMidiFile(bytes: Uint8Array, options?: ReadOptions): ReadResult
```

`readMidiFile` reads Standard MIDI File format 0/1 into `MidiFile`: tracks,
notes, tempo/time/key timelines, controllers, program changes, and markers.
Notes carry ticks and absolute seconds, program/bank identity, and stable IDs.
A MIDI result has `format: "midi"`, `container: "binary"`,
`fidelity: "event-timing"`, `midi`, and no `score`.

`readMusicFile` detects `MThd` by content, so a wrong extension does not hide a
MIDI file. MIDI is event/timing data, not notation: the engine does not infer
spelling, voices, clefs, beaming, or engraving, and never converts MIDI to a
`Score`. The supported/reported/rejected details and the host boundary are in
`MIDI_SCOPE.md`.

## Playback timeline

```ts
buildPlaybackTimeline(score: ScoreDocument, options?: BuildTimelineOptions): PlaybackTimeline
```

The timeline is plain data: ordered `TimelineEvent`s, a `tempoMap`, a
`totalDuration`, and diagnostics. It carries written and sounding pitch, exact
score positions, absolute seconds, tie-merged durations, performance iteration,
marks, and percussion identity. Rests produce no event but still consume time.
The full field-by-field contract and the Sound Engine's responsibilities are in
`SOUND_ENGINE_CONTRACT.md`.

Timing policy: score positions are exact fractions; seconds are rounded to 9
decimal places. A tempo is beats per minute for its beat unit. A note uses the
tempo at its start, while a tie adds the sounding seconds of each merged
segment. A score with no tempo uses 120 quarter-note BPM and reports
`DEFAULT_TEMPO`. Grace notes use `makeTime`/`stealTime*` or 1/16 whole note and
do not advance the measure.

Navigation uses the first part's first staff: repeats, first/second endings,
D.C./D.S./To Coda/Fine, with hard visit and jump limits. `iteration` identifies
the performance pass. Ties that remain open across a navigation jump are cleared
and reported as `TIE_ACROSS_NAVIGATION`.

## Versioning rules

- **Public API** uses semantic versioning in `PUBLIC_API_VERSION` and the
  package version. A breaking public change increments the major version; a
  backward-compatible addition increments the minor version; a fix increments
  the patch version.
- **Serialized scores** carry `schemaVersion` (`SCORE_SCHEMA_VERSION`, currently
  `1`). A breaking serialized change increments it. `deserializeScore` rejects
  any other version with `UNSUPPORTED_SCHEMA_VERSION`.
- **Reader behavior** has its own `READER_VERSION`. A reader improvement that
  does not break the public API or schema increments it.
- **Timeline behavior** has its own `TIMELINE_VERSION`; the current value is
  `0.1.0`.
- **MIDI behavior** has its own `MIDI_READER_VERSION`; the current value is
  `0.1.0`.
- **Bravura glyph data** is pinned to `BRAVURA_VERSION` `1.482`; a font upgrade
  updates the pinned files, checksums, generated data, and fixtures together.
- **Layout and SVG behavior** is deterministic for a given score, options, and
  public version; the current layout defaults are part of the documented API.
- `SCHEMA_VERSION` is the model's exported alias for the same serialized
  schema number.

## Browser build

```text
npm run build:browser
```

writes `dist/browser/notation-engine.js`, a single IIFE bundle that assigns the
global `MSharingNotationEngine`. The core and the bundle use no DOM, `window`,
network, audio, or host objects. The build is generated, not committed; the
verification suite loads it in a VM without browser globals and reads both
plain MusicXML and `.mxl`.

## Dependencies

- Runtime: `fflate` `0.8.3` (MIT), the DEFLATE decoder for `.mxl` and `.mscz`.
- Development: `esbuild` `0.28.2` (MIT), `opentype.js` `2.0.0` (MIT),
  `typescript` `5.7.2` (Apache-2.0), and `@types/node` `22.10.2` (MIT).
- Bravura `1.482` is a pinned asset under SIL OFL 1.1.

No network, audio, UI, or font package is part of the runtime. Full provenance
and license notes are in `DEPENDENCIES.md` and `BRAVURA_LICENSE.md`.


## Quality and release

The release commands are:

```bash
npm ci
npm run verify
npm run bench
npm run release:check
```

`verify` runs the style/format policy, typecheck, build, Bravura checks, the
full test suite, and the release check. Tests cover unit values, integration
paths, generated-score property tests, golden score/timeline/geometry/layout/SVG
hashes, malformed-input fuzzing, resource limits, and SVG accessibility and
reading order. `bench` writes measured small/medium/large results to
`PERFORMANCE.md`; `release:check` verifies the root export, `dist/` artifacts,
the npm pack contents, the public API version, runtime dependency list, and the
absence of remote references in the shipped bundle.

The format support matrix, known losses, fixtures, and verification commands are
in `FORMAT_SUPPORT.md`. Dependency licenses and provenance are in
`DEPENDENCIES.md`.
