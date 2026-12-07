# Notation Engine format support matrix

This matrix is the release claim. A format is listed only for the direction and
fields shown here. Unsupported content is reported in `losses` or diagnostics;
it is not silently converted.

| Format | Direction | Fidelity | Supported fields | Known losses | Fixtures | Verification |
|---|---|---|---|---|---|---|
| MusicXML | read | semantic | Parts, staves, measures, voices, notes, rests, chords, unpitched percussion, ties, grace notes, clefs, key/time, tempo, directions, harmony, barlines, repeats, endings, navigation | Unsupported elements and attributes are reported; no full MusicXML coverage claim | `test/fixtures/phase2.musicxml` | `test/read-musicxml.test.mjs`, `npm run verify` |
| MIDI | read | event-timing | Notes, tempo map, time/key signatures, program/bank/channel, controllers, markers, percussion identity | MIDI is not converted to notation; spelling, voices, clefs, and beaming are host decisions | `test/helpers/midi.mjs` fixtures | `test/midi.test.mjs`, `npm run verify` |
| MuseScore | read | semantic | One part, one staff, one voice; `Chord`/`Rest`, duration type and dots, MIDI pitch, key/time/clef/tempo, lyrics, articulations | Multi-part/staff/voice and unsupported elements are losses; pitch spelling from MIDI is approximate; `.mscz` styles are ignored | `test/fixtures/phase8/shared.mscx` | `test/read-phase8.test.mjs`, `npm run verify` |
| ABC | read | semantic | `X/T/C/M/L/Q/K` headers; notes, rests, chords, accidentals, octave marks, common durations; one voice | Voices, lyrics, repeats, decorations, tuplets, and unsupported durations are losses | `test/fixtures/phase8/shared.abc` | `test/read-phase8.test.mjs`, `npm run verify` |
| MEI | read | semantic | One score/section/staff/layer; note/rest/mRest/space/chord, pitch/accidental/duration/dots/tie/articulation, score-def key/meter/clef/tempo | Multi-staff and grouping constructs are losses | `test/fixtures/phase8/shared.mei` | `test/read-phase8.test.mjs`, `npm run verify` |

## Not supported

- Writing or exporting MusicXML, MIDI, MuseScore, ABC, or MEI.
- PDF, print-ready output, audio, or video.
- Guitar Pro, Capella, LilyPond, scanned scores, or audio transcription.
- A full-format guarantee for any row above.

The `.mscz` reader selects one `.mscx` entry in sorted name order. A `.mscz`
and its extracted `.mscx` give the same score, diagnostics, and losses for the
supported subset, and archive entry order does not change the result.
