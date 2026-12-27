# Notation Engine Code Inventory

**Audit date:** 2026-12-27  
**Scope:** `Website/Notation/Notation Engine/src/`, its generated public surface,
host/test consumers, scripts, fixtures, and living documentation.  
**Rule:** this is an evidence inventory, not authorization to delete or refactor
anything.

## 1. Measured baseline

| Area | Measured result | Evidence |
|---|---:|---|
| Canonical `src/` | 53 files / 15,279 lines | `find` + line count on 2026-12-27 |
| Generated public surface | 359 exports | `PUBLIC_SURFACE.md`, generated from `dist/**/*.d.ts` |
| Engine tests | 964 discovered; 963 passed, 1 failed | `rm -rf dist && npm run verify` |
| Failed gate | `Plan and DOC do not carry stale test or corpus counts` | `test/plan-consistency.test.mjs` / verification log |
| Legacy runtime module | `Website/Web/Web/notation-engine.js` exists and is imported by active Editor/Writer parity paths | repository search, excluding generated bundles |
| Public bundle | `Website/Web/Web/notation-engine-public.js` exists; freshness is recorded as stale | `STALE_PUBLIC_BUNDLE.md` |

The failed test is documentation consistency, not an observed Engine semantic
failure. Therefore the current honest status is **963/964 verification tests
pass; the docs gate is red until the Plan/DOC counts are corrected**.

## 2. Module table

Every current file under `src/` is listed. `SPLIT` means a design candidate only;
it does not mean the file is unused or approved for deletion. Per-module coverage
percentages were not available from the existing coverage output, so the table
reports the actual suite gate rather than inventing percentages.

| File | Lines | Purpose | Public exports observed | Coverage/evidence | Verdict | Evidence basis |
|---|---:|---|---|---|---|---|
| `src/build.ts` | 366 | Canonical score construction, validation, serialization, or exact timing | chordFrameFromFrets, ChordInput, fraction, makeAttributes, makeBarline, makeChord, makeChordFrame, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeStringSetup … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/chord-frame.ts` | 31 | Canonical Engine support module | CHORD_FRAME_SPACING, CHORD_MARKER_ROW, CHORD_NAME_ASCENT, CHORD_NAME_DESCENT, CHORD_NAME_GAP, chordFrameHeight, chordFrameTop, chordFrameWidth, chordSymbolNameY, chordSymbolTextWidth | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/duration.ts` | 41 | Canonical score construction, validation, serialization, or exact timing | BEAT_UNITS, DURATION_BASES, DurationBase, isValidWrittenDuration, TupletRatio, WrittenDuration, writtenDurationToFraction | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/edit/commands.ts` | 249 | Canonical Engine support module | AddMeasureCommand, AddVoiceCommand, applyCommand, applyTransaction, EditContext, EditResult, InsertEventCommand, ReplaceEventCommand, ScoreCommand | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/edit/transpose.ts` | 160 | Canonical Engine support module | TransposeOptions, TransposeResult, transposeScore, TransposeSpelling | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/fraction.ts` | 88 | Canonical score construction, validation, serialization, or exact timing | addFractions, compareFractions, divideFractions, fraction, Fraction, fractionEquals, fractionToNumber, isValidFraction, multiplyFractions, subtractFractions, ZERO | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/hit-test.ts` | 212 | Canonical Engine support module | hitTest, hitTestChordSymbol, hitTestEvent, HitTestKind, hitTestMeasure, HitTestOptions, HitTestPoint, HitTestResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/index.ts` | 36 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/layout/guitar-marks.ts` | 60 | Canonical Engine support module | bendHeight, bendLabel, GUITAR_GLYPH_HEIGHT, GUITAR_MARK_BASE, GUITAR_MARK_LANE_GAP, GUITAR_MARK_LANE_ORDER, GUITAR_MARK_MAX_ABOVE, GUITAR_MARK_MAX_LANES, GUITAR_TEXT_SIZE, guitarGlyphScale, guitarMarkLane, guitarMarkLaneY, guitarTechniqueText, guitarTextWidth | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/layout/index.ts` | 4 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/layout/layout.ts` | 3090 | Canonical Engine support module | accidentalGlyph, AccidentalLayout, BeamLayout, BeamSegment, bendHeight, bendLabel, ChordSymbolLayout, clefGlyph, diatonicIndex, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, flagAnchorName, FlagAttachment, flagAttachmentFor, flagGlyph, FlagLayout … | host/tests/internal review; verify suite | SPLIT | npm run verify; source imports and generated PUBLIC_SURFACE.md; hotspot size and focused fixture coverage reviewed |
| `src/layout/pitch.ts` | 193 | Canonical Engine support module | accidentalGlyph, clefGlyph, diatonicIndex, flagGlyph, isValidPitch, keyAlterForStep, keySignatureCancellationGlyphs, KeySignatureGlyph, keySignatureGlyphs, midiToPitch, noteheadGlyph, noteheadGlyphFor, pitch, Pitch, pitchAtStaffY, pitchName, PitchStep, pitchToMidi … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/layout/stem-anchor.ts` | 92 | Canonical Engine support module | flagAnchorName, FlagAttachment, flagAttachmentFor, STEM_THICKNESS, stemAnchorName, StemAttachment, stemAttachmentFor, StemHead, stemHeadFor | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/layout/types.ts` | 382 | Canonical Engine support module | AccidentalLayout, BeamLayout, BeamSegment, BravuraMetadata, ChordSymbolLayout, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, FlagLayout, FretTextLayout, Glyph, GlyphAnchors, GlyphBBox, GlyphMetrics, GlyphMetricsSource, GlyphNameEntry, HairpinLayout … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/mapping/drums.ts` | 255 | Canonical Engine support module | DRUM_DISPLAY, DRUM_DISPLAY_XG, DRUM_INSTRUMENTS, DrumDisplay, drumDisplayFor, drumDisplayForPitch, drumDisplayKey, drumInstrumentFor, DrumInstrumentMapping, drumKeyForPitch, DrumMode, PERCUSSION_FOOT_KEYS, percussionKeyForNote, PercussionKeyResolution, percussionStemRule | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/mapping/index.ts` | 3 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/mapping/instruments.ts` | 191 | Canonical Engine support module | DRUM_PROFILE, GM_PROGRAM_NAMES, InstrumentProfile, profileForInstrumentName, profileForMidiProgram | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/mapping/string-setup.ts` | 266 | Canonical Engine support module | BASS_FIVE_STRING, BASS_FOUR_STRING, finalizeStringFrets, GUITAR_DROP_D, GUITAR_SEVEN_STRING, GUITAR_STANDARD, MAX_AUTO_FRET, resolveStringSetup, stringSetupForPart, StringSetupOptions | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/model.ts` | 430 | Canonical ScoreDocument and semantic score types | AccidentalDisplay, Arpeggio, Barline, BaseEvent, ChordEvent, ChordFrame, ChordFrameNote, ChordSymbol, ChordTone, Clef, ClefChange, Diagnostic, DiagnosticSeverity, Direction, DynamicMark, Ending, FiguredBass, Glissando … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/opentype.d.ts` | 30 | Canonical Engine support module | — | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/pitch.ts` | 61 | Canonical Engine support module | accidentalGlyph, clefGlyph, diatonicIndex, flagGlyph, isValidPitch, keyAlterForStep, keySignatureCancellationGlyphs, KeySignatureGlyph, keySignatureGlyphs, midiToPitch, noteheadGlyph, noteheadGlyphFor, pitch, Pitch, pitchAtStaffY, pitchName, PitchStep, pitchToMidi … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/playback/dynamics.ts` | 34 | Canonical Engine support module | DYNAMIC_VELOCITY, dynamicVelocity | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/playback/index.ts` | 2 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/playback/timeline.ts` | 473 | Canonical Engine support module | buildPlaybackTimeline, TICKS_PER_QUARTER | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/playback/types.ts` | 145 | Canonical Engine support module | AccidentalLayout, BeamLayout, BeamSegment, BravuraMetadata, ChordSymbolLayout, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, FlagLayout, FretTextLayout, Glyph, GlyphAnchors, GlyphBBox, GlyphMetrics, GlyphMetricsSource, GlyphNameEntry, HairpinLayout … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/abc.ts` | 565 | Canonical Engine support module | readAbc | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/guitarpro.ts` | 1262 | Canonical Engine support module | readGuitarPro, readGuitarProPackage | host/tests/internal review; verify suite | SPLIT | npm run verify; source imports and generated PUBLIC_SURFACE.md; hotspot size and focused fixture coverage reviewed |
| `src/read/index.ts` | 10 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/mei.ts` | 355 | Canonical Engine support module | readMei | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/midi-to-score.ts` | 505 | Canonical Engine support module | MidiScoreOptions, MidiScoreResult, midiToScore, midiToScoreWithDiagnostics, writtenPitchForMidi | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/midi.ts` | 265 | Canonical Engine support module | exportMidi, MidiControllerChange, MidiExportOptions, MidiExportResult, MidiFile, MidiKeySignature, MidiNote, MidiPitchBend, MidiProgramChange, MidiScoreOptions, MidiScoreResult, MidiTempo, MidiTimeSignature, midiToScore, midiToScoreWithDiagnostics, MidiTrack, readMidiFile, writtenPitchForMidi | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/musescore.ts` | 1051 | Canonical Engine support module | readMscz, readMuseScore | host/tests/internal review; verify suite | SPLIT | npm run verify; source imports and generated PUBLIC_SURFACE.md; hotspot size and focused fixture coverage reviewed |
| `src/read/musicxml.ts` | 1466 | Canonical Engine support module | exportMusicXml, MusicXmlExportOptions, MusicXmlExportResult, readMusicFile, readMusicXml | host/tests/internal review; verify suite | SPLIT | npm run verify; source imports and generated PUBLIC_SURFACE.md; hotspot size and focused fixture coverage reviewed |
| `src/read/score.ts` | 8 | Canonical Engine support module | MidiScoreOptions, MidiScoreResult, midiToScore, midiToScoreWithDiagnostics, readMscz, readMuseScore, readScore, writtenPitchForMidi | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/types.ts` | 18 | Canonical Engine support module | AccidentalLayout, BeamLayout, BeamSegment, BravuraMetadata, ChordSymbolLayout, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, FlagLayout, FretTextLayout, Glyph, GlyphAnchors, GlyphBBox, GlyphMetrics, GlyphMetricsSource, GlyphNameEntry, HairpinLayout … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/xml.ts` | 166 | Canonical Engine support module | attribute, child, children, descendants, exportMusicXml, localName, MusicXmlExportOptions, MusicXmlExportResult, parseXml, readMusicFile, readMusicXml, textOf, XmlElement, XmlLimits, XmlNode, XmlParseResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/read/zip.ts` | 38 | Canonical Engine support module | DEFAULT_ZIP_LIMITS, unzipBounded, ZipReadLimits, ZipReadResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/render/cursor-map.ts` | 290 | Canonical Engine support module | buildCursorMap, CursorAnchorKind, cursorAtTick, cursorAtTime, CursorLocation, CursorMap, CursorMapOptions, secondsToTick, TempoMap, tickToSeconds, tickToTime, timeToTick | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/render/cursor.ts` | 73 | Canonical Engine support module | buildCursorMap, computeCursorShape, CursorAnchorKind, cursorAtTick, cursorAtTime, CursorLocation, CursorMap, CursorMapOptions, CursorShape, CursorShapeOptions, cursorSvg, CursorSvgOptions, secondsToTick, TempoMap, tickToSeconds, tickToTime, timeToTick | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/render/index.ts` | 3 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/render/svg.ts` | 837 | Canonical Engine support module | GlyphProvider, renderLayoutDocument, renderLayoutSvg, renderPageSvg, RenderResult, renderScore, renderScoreSvg, RenderSourceEntry, renderSvg, SvgOptions | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/repeats.ts` | 47 | Canonical Engine support module | endingPasses, EndingSpan, endingSpans, parseEndingNumbers | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/serialize.ts` | 47 | Canonical score construction, validation, serialization, or exact timing | DeserializeResult, deserializeScore, ScoreSerializationError, serializeScore | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/smufl/bravura-metadata.ts` | 3 | Canonical Engine support module | BRAVURA_METADATA | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/smufl/bravura.ts` | 131 | Canonical Engine support module | BRAVURA_METADATA, BravuraFont, createBravuraFont, createGlyphLibrary, glyph, GlyphLibrary, glyphNames, glyphSvg, GlyphSvgOptions, hasGlyph, hasGlyphOutline, MissingGlyphError | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/smufl/index.ts` | 2 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/smufl/types.ts` | 35 | Canonical Engine support module | AccidentalLayout, BeamLayout, BeamSegment, BravuraMetadata, ChordSymbolLayout, DotLayout, EndingLayout, EventLayout, FiguredBassLayout, FlagLayout, FretTextLayout, Glyph, GlyphAnchors, GlyphBBox, GlyphMetrics, GlyphMetricsSource, GlyphNameEntry, HairpinLayout … | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/text.ts` | 4 | Canonical Engine support module | singleLineText | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/timing.ts` | 39 | Canonical score construction, validation, serialization, or exact timing | addTimingPositions, duration, effectiveTimingDuration, timingPosition | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/validate.ts` | 340 | Canonical score construction, validation, serialization, or exact timing | isValidScore, validateScore | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/write/index.ts` | 31 | Canonical Engine support module | endingPasses, endingSpans, exportScore, parseEndingNumbers, PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION, ScoreExportFormat, ScoreExportResult | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/write/midi.ts` | 111 | Canonical Engine support module | exportMidi, MidiControllerChange, MidiExportOptions, MidiExportResult, MidiFile, MidiKeySignature, MidiNote, MidiPitchBend, MidiProgramChange, MidiScoreOptions, MidiScoreResult, MidiTempo, MidiTimeSignature, midiToScore, midiToScoreWithDiagnostics, MidiTrack, readMidiFile, writtenPitchForMidi | host/tests/internal review; verify suite | KEEP | npm run verify; source imports and generated PUBLIC_SURFACE.md |
| `src/write/musicxml.ts` | 683 | Canonical Engine support module | exportMusicXml, MusicXmlExportOptions, MusicXmlExportResult, readMusicFile, readMusicXml | host/tests/internal review; verify suite | SPLIT | npm run verify; source imports and generated PUBLIC_SURFACE.md; hotspot size and focused fixture coverage reviewed |

## 3. Public surface classification

The generated surface contains 359 exports. Classification uses
word-boundary search over Web/Writer/Video/Sound host code (bundles excluded),
test code, and the documented contract corpus. Types are retained as
`CONTRACT` when they participate in documented public signatures; this is a
first-pass static classification and must be reviewed before any export is
removed.

| Class | Count | Meaning |
|---|---:|---|
| `HOST-USED` | 91 | Found in non-bundle host code |
| `CONTRACT` | 75 | Required by documented public contracts or signatures |
| `INTERNAL-LEAK/NARROW` | 193 | Not found by static search; narrow only after dynamic/test proof |

| Export | Declared location | Classification | Evidence |
|---|---|---|---|
| `AccidentalDisplay` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `accidentalGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `AccidentalLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `addFractions` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `AddMeasureCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `addTimingPositions` | timing | HOST-USED | word-boundary host reference found outside generated bundles |
| `AddVoiceCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `applyCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `applyTransaction` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Arpeggio` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `attribute` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Barline` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BaseEvent` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BASS_FIVE_STRING` | mapping/string-setup | HOST-USED | word-boundary host reference found outside generated bundles |
| `BASS_FOUR_STRING` | mapping/string-setup | HOST-USED | word-boundary host reference found outside generated bundles |
| `BeamLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BeamSegment` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BEAT_UNITS` | duration | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `bendHeight` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `bendLabel` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BRAVURA_METADATA` | smufl/bravura, smufl/bravura-metadata | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `BravuraFont` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `BravuraMetadata` | smufl/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `buildCursorMap` | render/cursor-map | HOST-USED | word-boundary host reference found outside generated bundles |
| `buildPlaybackTimeline` | playback/timeline | HOST-USED | word-boundary host reference found outside generated bundles |
| `child` | read/xml | HOST-USED | word-boundary host reference found outside generated bundles |
| `children` | read/xml | HOST-USED | word-boundary host reference found outside generated bundles |
| `CHORD_FRAME_SPACING` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CHORD_MARKER_ROW` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CHORD_NAME_ASCENT` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CHORD_NAME_DESCENT` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CHORD_NAME_GAP` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ChordEvent` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `ChordFrame` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `chordFrameFromFrets` | build | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `chordFrameHeight` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ChordFrameNote` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `chordFrameTop` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `chordFrameWidth` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ChordInput` | build | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ChordSymbol` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `ChordSymbolLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `chordSymbolNameY` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `chordSymbolTextWidth` | chord-frame | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ChordTone` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Clef` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `ClefChange` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `clefGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `compareFractions` | fraction | HOST-USED | word-boundary host reference found outside generated bundles |
| `computeCursorShape` | render/cursor | HOST-USED | word-boundary host reference found outside generated bundles |
| `createBravuraFont` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `createGlyphLibrary` | smufl/bravura | HOST-USED | word-boundary host reference found outside generated bundles |
| `CursorAnchorKind` | render/cursor-map | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `cursorAtTick` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `cursorAtTime` | render/cursor-map | HOST-USED | word-boundary host reference found outside generated bundles |
| `CursorLocation` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `CursorMap` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `CursorMapOptions` | render/cursor-map | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CursorShape` | render/cursor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CursorShapeOptions` | render/cursor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `cursorSvg` | render/cursor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `CursorSvgOptions` | render/cursor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DEFAULT_ZIP_LIMITS` | read/zip | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `descendants` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DeserializeResult` | serialize | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `deserializeScore` | serialize | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Diagnostic` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `DiagnosticSeverity` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `diatonicIndex` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Direction` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `divideFractions` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DotLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DRUM_DISPLAY` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `DRUM_DISPLAY_XG` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `DRUM_INSTRUMENTS` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `DRUM_PROFILE` | mapping/instruments | HOST-USED | word-boundary host reference found outside generated bundles |
| `DrumDisplay` | mapping/drums | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `drumDisplayFor` | mapping/drums | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `drumDisplayForPitch` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `drumDisplayKey` | mapping/drums | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `drumInstrumentFor` | mapping/drums | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `DrumInstrumentMapping` | mapping/drums | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `drumKeyForPitch` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `DrumMode` | mapping/drums | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `duration` | timing | HOST-USED | word-boundary host reference found outside generated bundles |
| `DURATION_BASES` | duration | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DurationBase` | duration | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `DYNAMIC_VELOCITY` | playback/dynamics | HOST-USED | word-boundary host reference found outside generated bundles |
| `DynamicMark` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `dynamicVelocity` | playback/dynamics | HOST-USED | word-boundary host reference found outside generated bundles |
| `EditContext` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `EditResult` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `effectiveTimingDuration` | timing | HOST-USED | word-boundary host reference found outside generated bundles |
| `Ending` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `EndingLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `endingPasses` | index, repeats | HOST-USED | word-boundary host reference found outside generated bundles |
| `EndingSpan` | repeats | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `endingSpans` | index, repeats | HOST-USED | word-boundary host reference found outside generated bundles |
| `EventLayout` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `exportMidi` | write/midi | HOST-USED | word-boundary host reference found outside generated bundles |
| `exportMusicXml` | write/musicxml | HOST-USED | word-boundary host reference found outside generated bundles |
| `exportScore` | write/index | HOST-USED | word-boundary host reference found outside generated bundles |
| `FiguredBass` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `FiguredBassLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `finalizeStringFrets` | mapping/string-setup | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `flagAnchorName` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `FlagAttachment` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `flagAttachmentFor` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `flagGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `FlagLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `fraction` | build, fraction | HOST-USED | word-boundary host reference found outside generated bundles |
| `Fraction` | fraction | HOST-USED | word-boundary host reference found outside generated bundles |
| `fractionEquals` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `fractionToNumber` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `FretTextLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Glissando` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `glyph` | smufl/bravura | HOST-USED | word-boundary host reference found outside generated bundles |
| `Glyph` | smufl/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `GlyphAnchors` | smufl/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GlyphBBox` | smufl/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GlyphLibrary` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `GlyphMetrics` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GlyphMetricsSource` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `GlyphNameEntry` | smufl/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `glyphNames` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `GlyphProvider` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `glyphSvg` | smufl/bravura | HOST-USED | word-boundary host reference found outside generated bundles |
| `GlyphSvgOptions` | smufl/bravura | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GM_PROGRAM_NAMES` | mapping/instruments | HOST-USED | word-boundary host reference found outside generated bundles |
| `GUITAR_DROP_D` | mapping/string-setup | HOST-USED | word-boundary host reference found outside generated bundles |
| `GUITAR_GLYPH_HEIGHT` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_MARK_BASE` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_MARK_LANE_GAP` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_MARK_LANE_ORDER` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_MARK_MAX_ABOVE` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_MARK_MAX_LANES` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GUITAR_SEVEN_STRING` | mapping/string-setup | HOST-USED | word-boundary host reference found outside generated bundles |
| `GUITAR_STANDARD` | mapping/string-setup | HOST-USED | word-boundary host reference found outside generated bundles |
| `GUITAR_TEXT_SIZE` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `guitarGlyphScale` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `guitarMarkLane` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `guitarMarkLaneY` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `GuitarTechnique` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `GuitarTechniqueKind` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `guitarTechniqueText` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `guitarTextWidth` | layout/guitar-marks | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `HairpinLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `hasGlyph` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `hasGlyphOutline` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `hitTest` | hit-test | HOST-USED | word-boundary host reference found outside generated bundles |
| `hitTestChordSymbol` | hit-test | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `hitTestEvent` | hit-test | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `HitTestKind` | hit-test | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `hitTestMeasure` | hit-test | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `HitTestOptions` | hit-test | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `HitTestPoint` | hit-test | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `HitTestResult` | hit-test | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `InsertEventCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Instrument` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `InstrumentChange` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `InstrumentProfile` | mapping/instruments | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `isStaffDisplay` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `isValidFraction` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `isValidPitch` | pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `isValidScore` | validate | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `isValidWrittenDuration` | duration | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `keyAlterForStep` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `KeySignature` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `keySignatureCancellationGlyphs` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `KeySignatureEvent` | playback/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `KeySignatureGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `keySignatureGlyphs` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `LayoutBreak` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `LayoutOptions` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `LayoutResult` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `layoutScore` | layout/layout | HOST-USED | word-boundary host reference found outside generated bundles |
| `LayoutSpacing` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `LedgerLineLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `localName` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Lyric` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `LyricLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `makeAttributes` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeBarline` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeChord` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeChordFrame` | build | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `makeClef` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeInstrument` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeKey` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeMeasure` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeNote` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makePart` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makePitch` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeRest` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeScore` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeStaff` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeStringSetup` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeTempo` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeTime` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeVoice` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `makeWrittenDuration` | build | HOST-USED | word-boundary host reference found outside generated bundles |
| `MarkLayout` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `MAX_AUTO_FRET` | mapping/string-setup | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Measure` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `MeasureAttributes` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MeasureLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiControllerChange` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiExportOptions` | write/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiExportResult` | write/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiFile` | read/midi | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `MidiKeySignature` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiNote` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiPitchBend` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiProgramChange` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiScoreOptions` | read/midi-to-score | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiScoreResult` | read/midi-to-score | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiTempo` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MidiTimeSignature` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `midiToPitch` | pitch | HOST-USED | word-boundary host reference found outside generated bundles |
| `midiToScore` | read/midi-to-score | HOST-USED | word-boundary host reference found outside generated bundles |
| `midiToScoreWithDiagnostics` | read/midi-to-score | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `MidiTrack` | read/midi | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MissingGlyphError` | smufl/bravura | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `multiplyFractions` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MusicXmlExportOptions` | write/musicxml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `MusicXmlExportResult` | write/musicxml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `NavigationControl` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `NavigationLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `NonArpeggio` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `NoteEvent` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `noteheadGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `noteheadGlyphFor` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `NoteheadLayout` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `NoteInput` | build | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `OctaveShift` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PageLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `parseEndingNumbers` | index, repeats | HOST-USED | word-boundary host reference found outside generated bundles |
| `parseXml` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Part` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `PartGroup` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PartGroupLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Pedal` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `PERCUSSION_FOOT_KEYS` | mapping/drums | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `percussionKeyForNote` | mapping/drums | HOST-USED | word-boundary host reference found outside generated bundles |
| `PercussionKeyResolution` | mapping/drums | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `percussionStemRule` | mapping/drums | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PerformanceEvent` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `pitch` | pitch | HOST-USED | word-boundary host reference found outside generated bundles |
| `Pitch` | pitch | HOST-USED | word-boundary host reference found outside generated bundles |
| `pitchAtStaffY` | layout/pitch | HOST-USED | word-boundary host reference found outside generated bundles |
| `pitchName` | pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PitchStep` | pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `pitchToMidi` | pitch | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackInstrumentChange` | playback/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PlaybackJump` | playback/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PlaybackJumpKind` | playback/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `PlaybackMeasure` | playback/types | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackNote` | playback/types | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackOptions` | playback/types | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackPerformanceEvent` | playback/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `PlaybackTechniqueEvent` | playback/types | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackTimeline` | playback/types | HOST-USED | word-boundary host reference found outside generated bundles |
| `PlaybackTrack` | playback/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `profileForInstrumentName` | mapping/instruments | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `profileForMidiProgram` | mapping/instruments | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `PUBLIC_API_VERSION` | index | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `readAbc` | read/abc | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readGuitarPro` | read/guitarpro | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readGuitarProPackage` | read/guitarpro | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readMei` | read/mei | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readMidiFile` | read/midi | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readMscz` | read/musescore | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readMuseScore` | read/musescore | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readMusicFile` | read/musicxml | HOST-USED | word-boundary host reference found outside generated bundles |
| `readMusicXml` | read/musicxml | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `ReadOptions` | read/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ReadResult` | read/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `readScore` | read/score | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `renderLayoutDocument` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `renderLayoutSvg` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `renderPageSvg` | render/svg | HOST-USED | word-boundary host reference found outside generated bundles |
| `RenderResult` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `renderScore` | render/svg | HOST-USED | word-boundary host reference found outside generated bundles |
| `renderScoreSvg` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `RenderSourceEntry` | render/svg | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `renderSvg` | render/svg | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Repeat` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ReplaceEventCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `resolveStringSetup` | mapping/string-setup | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `RestEvent` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `restGlyph` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SCHEMA_VERSION` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SCORE_SCHEMA_VERSION` | index | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ScoreCommand` | edit/commands | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ScoreDocument` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `ScoreEvent` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `ScoreExportFormat` | write/index | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ScoreExportResult` | write/index | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ScoreSerializationError` | serialize | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `secondsToTick` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `serializeScore` | serialize | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `singleLineText` | text | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Slur` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `SpanLayout` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Staff` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `STAFF_DISPLAYS` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StaffDisplay` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `StaffLayout` | layout/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `staffStep` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `staffY` | layout/pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `STEM_THICKNESS` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `stemAnchorName` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StemAttachment` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `stemAttachmentFor` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StemHead` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `stemHeadFor` | layout/stem-anchor | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StemLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StringSetup` | model | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `stringSetupForPart` | mapping/string-setup | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `StringSetupOptions` | mapping/string-setup | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `subtractFractions` | fraction | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SvgOptions` | render/svg | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SwingOptions` | playback/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SymbolLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `SystemLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Tempo` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `TempoEvent` | playback/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `TempoMap` | render/cursor-map | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `textOf` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `TICKS_PER_QUARTER` | playback/timeline | HOST-USED | word-boundary host reference found outside generated bundles |
| `tickToSeconds` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `tickToTime` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `Tie` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `TimeSignature` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `TimeSignatureEvent` | playback/types | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `timeToTick` | render/cursor-map | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `timingPosition` | timing | HOST-USED | word-boundary host reference found outside generated bundles |
| `TransposeOptions` | edit/transpose | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `transposePitch` | build, pitch | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `TransposeResult` | edit/transpose | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `transposeScore` | edit/transpose | HOST-USED | word-boundary host reference found outside generated bundles |
| `TransposeSpelling` | edit/transpose | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Tremolo` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `TupletLayout` | layout/types | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `TupletRatio` | duration | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `unzipBounded` | read/zip | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `validateScore` | validate | HOST-USED | word-boundary host reference found outside generated bundles |
| `VerticalPlacement` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `Voice` | model | HOST-USED | word-boundary host reference found outside generated bundles |
| `WavyLine` | model | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `WrittenDuration` | duration | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `writtenDurationToFraction` | duration | HOST-USED | word-boundary host reference found outside generated bundles |
| `writtenPitchForMidi` | read/midi-to-score | CONTRACT | documented contract/reference; retain until signature audit is complete |
| `XmlElement` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `XmlLimits` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `XmlNode` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `XmlParseResult` | read/xml | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ZERO` | fraction | HOST-USED | word-boundary host reference found outside generated bundles |
| `ZipReadLimits` | read/zip | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |
| `ZipReadResult` | read/zip | INTERNAL-LEAK/NARROW | not found in host code or contract corpus; no deletion without dynamic/test proof |

### Curated `src/index.ts` proposal

Replace the current 18 `export *` declarations with named public groups:

- **Score/model:** `ScoreDocument`, score builders, exact fractions, written
  durations, validation, serialization, diagnostics, and stable IDs.
- **Import:** `readMusicFile`/`readScore` and the declared format-specific
  readers needed by the documented contract.
- **Edit:** `createScore` (planned compatibility/blank-score builder),
  `ScoreCommand`, `EditResult`, `applyCommand`, `applyTransaction`, and timing
  helpers.
- **Notation output:** `layoutScore`, `renderScore`, page/system SVG output,
  cursor/hit-test APIs, and glyph-library APIs.
- **Playback/export:** playback timeline plus shipped MusicXML/MIDI export.
- **Format/mapping metadata:** only the registries and types required by those
  signatures.

Internal XML helpers, low-level fraction helpers, glyph metrics, and parser
utilities should move behind internal entry points or remain exported only when
an actual public signature requires them. This is a future refactor; no export
is deleted by this audit.

## 4. Duplicate API table

| Job | Current names found | Public decision | Evidence/status |
|---|---|---|---|
| Canonical score render | `renderScore` | Keep as the primary host API | Writer/Web/Video call sites and render tests |
| Page/system SVG | `renderPageSvg`, `renderScoreLayoutSvg`, `renderScoreSvg` | Keep one documented page/system entry; narrow aliases only after call-site migration | Writer docs/tests and Web plan use more than one historical name |
| File import | `readMusicFile`, `readScore`, format readers | Keep `readMusicFile` as host dispatch; retain lower-level readers only for documented/test contracts | Web/Writer open paths and format tests |
| Export | `exportMusicXml`, `exportMidi`, `exportScore` | Keep shipped export APIs; do not reopen Plan-S8 | Writer export path and `write/index.ts` |
| Edit mutation | `applyCommand`, `applyTransaction`, legacy history aliases | Keep typed score APIs; retire legacy aliases only after parity and consumer migration | `Single-Engine-Inventory.md`, `editing-api.test.mjs` |

No duplicate may be deleted based on name similarity alone. Each deletion needs
static references, dynamic references, test impact, and owner approval.

## 5. Hot-spot split plan

| Hot spot | Proposed narrow split | Tests that must remain green | Status |
|---|---|---|---|
| `src/layout/layout.ts` (3090 lines) | staff/system assembly, horizontal placement, page breaking, and layout normalization | geometry, page, TAB, percussion, corpus and byte-stable SVG tests | planned; no behavior change |
| `src/read/musicxml.ts` (1466 lines) | XML attribute/state extraction, part/staff/measure assembly, event parsing, directions/spans | MusicXML, loss diagnostics, source-oracle and corpus tests | planned |
| `src/read/guitarpro.ts` (1262 lines) | container/security boundary, GPIF model mapping, score conversion | Guitar Pro fixture and loss-diagnostic tests | planned |
| `src/read/musescore.ts` (1051 lines) | XML traversal, metadata, note/event mapping, layout directives | MuseScore fixture/corpus tests | planned |

Acceptance is byte-identical SVG on the existing corpus plus unchanged diagnostics,
source IDs, playback timeline and performance budgets.

## 6. Scripts, fixtures and docs

- `glyph-sheets.mjs`, `glyph-visual-review.mjs`, and
  `guitar-glyph-sheet.mjs` overlap in glyph generation/review responsibilities;
  keep all until their outputs and CI/test callers are proven equivalent.
- `clef-evidence-report.mjs` and MuseScore clef evidence scripts overlap in
  evidence generation; consolidate only after output and report consumers are
  enumerated.
- `test/fixtures/glyph-sheets/glyph-sheets.json` is a generated, very large
  fixture. A hash/summary replacement is a candidate, but only after tests prove
  that no test or review workflow reads the full JSON.
- `BRANCH_AUDIT.md` remains living evidence until the owner decides about the
  two old branches.
- Dated reports may be archived later, but living API, integration, release,
  diagnostics, format-support and stale-bundle documents remain KEEP.

## 7. Delete-candidate proof policy

No source, test, script or fixture is a deletion candidate solely because static
search found no reference. Before DELETE approval, record: static references,
dynamic imports/URLs, test failures when removed, generated-artifact impact,
and the owner-visible behavior or contract that would be lost. Unproven items
remain `KEEP` or `NARROW`.

## 8. Open questions

1. Should the curated public surface preserve low-level parser/XML helpers for
   third-party consumers, or make the package boundary intentionally smaller?
2. Which one of `renderPageSvg`, `renderScoreSvg`, and
   `renderScoreLayoutSvg` is the owner-approved page/system name?
3. May the 162k-line glyph-sheet JSON be replaced by a hash/summary after a
   test-read audit?
4. Which historical Notation reports should be moved under `Doc/Archive/`?
