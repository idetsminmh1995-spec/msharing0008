# Reader format support

**Phase:** 9 release hardening — readers updated 2026-12-14 for additive
meter groups, exact SMuFL notehead/fermata variants, clef octave changes
(including the guitar G2 8vb clef and its written-octave note placement),
instrument transpositions, TAB tuning/capo/string count and automatic
string/fret assignment; limits and release verification are tested.

| Format | Status | Declared subset | Known losses |
|---|---|---|---|
| MusicXML `.musicxml` / `.xml` | Supported | partwise and timewise, parts, staves, measures, divisions, key, time (common/cut, additive groups such as `3+2+2` and multi-digit rows), clef (including octave, `none`, percussion and 4/6-string TAB), notes and notehead variants (normal, x, cross, diamond/harmonic, triangle, circle-x, slash, square, circled, arrow, and the seven shape-note names), rests, chords, voices, backup/forward, type/dots, tuplets, ties, slurs, beams, articulations, ornaments with explicit above/below placement (including chord aggregation), wavy-line/trill extension, lyrics with explicit above/below placement, note-attached dynamics with explicit above/below placement, rest display-step/display-octave placement, slurs with explicit above/below placement, directions, direction and chord-symbol placement, explicit above/below placement for articulations including breath marks and caesuras, tempo, chord symbols, figured bass, barlines, repeat directions, repeat endings and navigation marks (direction-type and `<sound>`), `<print new-system>`/`<print new-page>`, `<measure-style><multiple-rest>`, arpeggios, non-arpeggiate brackets, single/double tremolos, glissandi/slides, breath marks and caesuras (including `comma`, `tick`, `upbow`, `salzedo` (downbow has no distinct SMuFL breath glyph and keeps the comma)), octave shifts, pedals, fermatas (including `short`, `long`, `very-short`, `very-long` variants), `<transpose>` to sounding pitch, `<midi-unpitched>` to drum sounding key, cue and grace notes, TAB string/fret with centred white-backed numbers, tied-note parentheses, rhythm stems/flags/beams and rests below the staff, part groups, work-title/movement-title/creator/rights/credit metadata, `<staff-details>` tuning/capo/string count, automatic string/fret assignment, and `STRING_FRET_PITCH_MISMATCH`/`STRING_FRET_OUT_OF_RANGE` diagnostics | a drum note without `<midi-unpitched>` infers its head and sounding key from the display pitch; a guitar/bass part without `<staff-tuning>` is checked against the standard preset for its name/program |
| MXL `.mxl` | Supported | ZIP container, `META-INF/container.xml`, first rootfile, otherwise first `.musicxml`/`.xml`; partwise and timewise MusicXML | the archive entry count and expanded bytes are bounded; a score outside those limits is rejected |
| MuseScore `.mscx` / `.mscz` | Supported | `museScore/Score`, staves, measures, voices, chords, rests, duration types and dots, tpc spelling, chord- and note-level lyrics, chord- and note-level articulations (SMuFL subtype names normalised to the glyph table), dynamics, custom dynamic text, tempo marks, staff/system text, rehearsal marks, beams, slurs and ties by id (including cross-voice/cross-staff endpoints), arpeggios, single tremolos, glissando/ottava/pedal/hairpin spanners, key/time/clef changes (including C-clef lines, octave clefs and the written `clefType` before `concertClefType`), nested `<voice>` time/key/clef, direct multi-voice `<track>`/`<tick>`, stated `<duration>`, measure rests, tuplets and MuseScore 4 tuplet markers, grace variants, `<LayoutBreak>` system/page breaks, `<multiMeasureRest>`, title/subtitle/composer/lyricist/copyright metadata | spanner types the score model does not represent and kit-specific instrument data are not read; one part wraps all staves |
| ABC | Supported | headers `X/T/C/M/L/Q/K`, notes, rests, octave marks, accidentals with measure state, note-length multipliers, bar lines, simple ties, chord tones, and guitar/bass setup from `%%MIDI program`, `%%instrument`, `%%guitar` or a `V:` name | voices, tuplets, broken rhythm and repeats are not fully represented; a file with no guitar/bass indication gets no automatic string/fret |
| MEI | Supported | `mei/score`, `scoreDef`, `staffDef`, measures, staves, layers, notes, rests, mRest, multiRest, chords, duration/dots, clef/key/time | control-event slurs, ties, arpeggios, glissandi, tremolos, hairpins, octaves and pedals are read; beams, tuplets, note lyrics and multi-measure rests are read; spanner types the score model does not represent stay outside |
| MIDI | Supported | MThd/MTrk, format, ticks-per-quarter, tempo/time/key timeline, note on/off, running status, program change, bank select and safe SysEx skipping; GM program profiles, default clefs, written/sounding transposition (including bass, guitar, contrabass, piccolo, clarinet, saxophone, horn and trumpet families), GM drum map GM1 35-81 and GM2 27-34/82-87; `midiToScore()` builds a bounded notation preview with rests for gaps, trailing silence and empty measures, ties across barlines, per-program parts and per-measure time/key/tempo changes; guitar/bass tracks get a string setup and automatic string/fret, reported by `midiToScoreWithDiagnostics()` | MIDI has no written notation: spelling, voices, beaming and full score structure are generated (long 2/4 or 4/4 eighth runs beam in fours), and the preview is not a reconstruction of the original score; GM2 percussion keys are mapped, XG/GS mode detection maps extended keys 13-34 to standard lanes, and kit-specific variations share those lanes |

## Safe intake

- plain file limit: 20,000,000 bytes
- XML character limit: 20,000,000
- XML element limit: 1,000,000
- XML depth limit: 200
- MIDI variable-length quantities are bounded to four bytes; program changes and
bank-select controllers (CC 0/32) are read; overlapping notes on one
channel/pitch pair close in FIFO order
- MXL/MSCZ archives: 1,000 entries and 50,000,000 expanded bytes by default;
  `maxArchiveEntries` and `maxExpandedBytes` override them per call

Malformed input returns diagnostics and never throws. A reader result carries
`format`, an optional `score`, an optional `midi` timeline, and diagnostics.
An unsupported MusicXML articulation or notehead is reported as
`UNSUPPORTED_ARTICULATION` or `UNSUPPORTED_NOTEHEAD` rather than silently
drawing a generic mark. MusicXML explicit beam groups are kept separate even
when one measure contains two groups with the same beam number.
`readScore(input, options)` accepts text or bytes and dispatches through the
same reader. `midiToScore(midi, options)` turns a parsed `MidiFile` into a
bounded `ScoreDocument` preview; the host must state that the result is
generated, not original notation. MusicXML event IDs include the staff number and voices are grouped
per staff, so grand-staff scores keep one event per staff.
