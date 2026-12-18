# Reader format support

**Phase:** 9 release hardening — readers updated 2026-12-14 for additive
meter groups, exact SMuFL notehead/fermata variants, clef octave changes
(the 8/15 glyph and its sounding-pitch shift; the written staff position does
not move, so a guitar G2 8vb clef keeps written C4 at the normal treble
position), instrument transpositions, TAB tuning/capo/string count and
automatic string/fret assignment; limits and release verification are tested.

| Format | Status | Declared subset | Known losses |
|---|---|---|---|
| MusicXML `.musicxml` / `.xml` | Supported | partwise and timewise, parts, staves, measures, divisions, key, time (common/cut, additive groups such as `3+2+2` and multi-digit rows), clef at the measure start and at a mid-measure backup/forward cursor (including octave, `none`, percussion and 4/6-string TAB; an unsupported sign warns `MUSICXML_UNSUPPORTED_CLEF`), notes and notehead variants (normal, x, cross, diamond/harmonic, triangle, circle-x, slash, square, circled, arrow, and the seven shape-note names), rests, chords, voices, backup/forward, type/dots, tuplets, ties, slurs, beams, articulations, ornaments with explicit above/below placement (including chord aggregation), wavy-line/trill extension, lyrics with explicit above/below placement, note-attached dynamics with explicit above/below placement, rest display-step/display-octave placement, slurs with explicit above/below placement, directions, direction and chord-symbol placement, explicit above/below placement for articulations including breath marks and caesuras, tempo, chord symbols, figured bass, barlines, repeat directions, repeat endings and navigation marks (direction-type and `<sound>`), `<print new-system>`/`<print new-page>`, `<measure-style><multiple-rest>`, arpeggios, non-arpeggiate brackets, single/double tremolos, glissandi/slides, breath marks and caesuras (including `comma`, `tick`, `upbow`, `salzedo` (downbow has no distinct SMuFL breath glyph and keeps the comma)), octave shifts, pedals, fermatas (including `short`, `long`, `very-short`, `very-long` variants), `<transpose>` to sounding pitch, `<midi-unpitched>` to drum sounding key, cue and grace notes, TAB string/fret with centred white-backed numbers, tied-note parentheses, rhythm stems/flags/beams and rests below the staff, part groups (bracket, brace and line), work-title/movement-title/creator/rights/credit metadata, `<staff-details>` tuning/capo/string count, automatic string/fret assignment, and `STRING_FRET_PITCH_MISMATCH`/`STRING_FRET_OUT_OF_RANGE` diagnostics | a drum note without `<midi-unpitched>` infers its head and sounding key from the display pitch; a guitar/bass part without `<staff-tuning>` is checked against the standard preset for its name/program |
| MXL `.mxl` | Supported | ZIP container, `META-INF/container.xml`, first rootfile, otherwise first `.musicxml`/`.xml`; partwise and timewise MusicXML | the archive entry count and expanded bytes are bounded; a score outside those limits is rejected |
| MuseScore `.mscx` / `.mscz` | Supported | `museScore/Score`, `<Part>` grouping by the Staff ids each Part names (part/staff names and MIDI program/channel), staves, measures, voices, chords, rests, duration types and dots, tpc spelling, chord- and note-level lyrics, chord- and note-level articulations (SMuFL subtype names normalised to the glyph table), ornaments (including trill spanners), dynamics, custom dynamic text, tempo marks, staff/system text, rehearsal marks, text-line spanners, beams, slurs and ties by id (including cross-voice/cross-staff endpoints), arpeggios, single tremolos, glissando/ottava/pedal/hairpin spanners, repeat barlines and repeat counts, volta endings, chord symbols, figured bass, key/time/clef changes (including mid-measure clefs, C-clef lines, octave clefs, the written `clefType` before `concertClefType` and the staff `<defaultClef>` with treble when absent; an unknown defaultClef warns `MUSESCORE_UNSUPPORTED_DEFAULT_CLEF` and an unsupported in-measure clef warns `MUSESCORE_UNSUPPORTED_CLEF`), nested `<voice>` time/key/clef, direct multi-voice `<track>`/`<tick>`, stated `<duration>`, measure rests, tuplets and MuseScore 4 tuplet markers, grace variants, `<LayoutBreak>` system/page breaks, `<multiMeasureRest>`, `<Marker>` segno/coda/fine and `<Jump>` D.C./D.S./To Coda/Fine with resolved measure targets, `<InstrumentChange>` names/programs/channels as score instruments and playback change events, `<staffMove>` cross-staff notes and beams, title/subtitle/composer/lyricist/copyright metadata | Condensing, spanner types outside the score model (for example lyric-line continuation) and kit-specific instrument data are not read; when the file has no `<Part>` metadata all staves fall back to one part so the score still opens |
| Guitar Pro 3/4/5 `.gp3` / `.gp4` / `.gp5` | Supported (bounded) | binary header and version 3.00-5.10, score metadata, lyrics block (skipped), page setup (skipped), tempo/key, master bars with time/key/repeat/double-bar/alternate endings, tracks with name/string count/tuning/capo/channel/MIDI program, one or two voices, beats with dotted/tuplet durations, chord names and fret diagrams, notes with string/fret/dynamic, ties, ghost/dead notes, bends, grace-transition hammer-on/pull-off/slide, slides, palm mute, vibrato, artificial/natural harmonic, trill, tremolo-bar whammy and accents; a pitched track's written pitch is one octave above its sounding pitch (`G2 8vb` / `F4 8vb`), while a TAB track keeps its TAB clef; `readMusicFile()` dispatches by the `FICHIER GUITAR PRO` header and by extension | one staff per track; a percussion track is read as drum notation through the GM drum map (the note value is the kit key), with no string setup; RSE, effects chains, lyrics text and page layout are not applied; GP bend and whammy values are converted from 1/50-semitone units to semitones (documented approximation) |
| Guitar Pro 6/7/8 package `.gpx` / `.gp` | Supported (bounded) | GPX BCFZ/BCFS container and ZIP package containing `score.gpif`; GPIF/Score metadata, master bars (time/key/repeat/alternate endings), tracks (name, tuning, capo, MIDI program/channel, percussion detection), the document-level `Bars`/`Voices`/`Beats`/`Notes`/`Rhythms` reference tables (plus the track-local fallback), string bars/voices/beats/notes, string/fret/velocity, `NoteValue` rhythm, augmentation dots, primary/secondary tuplets, beat `<Chord>` references to `DiagramCollection` chord names and fret diagrams, drum tracks through the GM drum map, and note properties for bend, hammer-on/pull-off, vibrato, slide, palm mute, let ring, harmonic, tap, dead/ghost note, whammy, trill and `<Tie destination>` | GPIF is read by element names rather than a version-specific schema; one staff per track; layout/rendering hints and RSE data are omitted; a property whose value is not numeric is treated as enabled |
| ABC | Supported | headers `X/T/C/M/L/Q/K`, `V:` voice sections (including fields after `V:` and `clef=`), notes, rests, octave marks, accidentals with measure state, note-length multipliers, dotted lengths, `(p:q:r` tuplets, broken rhythm (`>`/`<`), bar lines, repeat barlines (`|:`, `:|`, `::`), alternate endings (`[1`, `[2`), chord tones (`[CEG]`), quoted chord symbols (`"G"`), simple ties, and guitar/bass setup from `%%MIDI program`, `%%instrument`, `%%guitar` or a `V:` name | voices that share a clef, key and meter stay on one staff; differing voices become separate staves of the part, because the score model has no per-voice clef/key; unsupported clef names fall back to treble with `ABC_UNSUPPORTED_CLEF`; a file with no guitar/bass indication gets no automatic string/fret |
| MEI | Supported | `mei/score`, `scoreDef`, `staffDef`, measures, staves, layers, notes, rests, mRest, multiRest, chords, duration/dots, clef/key/time | control-event slurs, ties, arpeggios, glissandi, tremolos, hairpins, octaves and pedals are read; beams, tuplets, note lyrics and multi-measure rests are read; spanner types the score model does not represent stay outside |
| MIDI | Supported | MThd/MTrk, format, ticks-per-quarter, tempo/time/key timeline, note on/off, running status, program change, bank select and safe SysEx skipping; GM program profiles, default clefs, written/sounding transposition (including bass, guitar, contrabass, piccolo, flute, clarinet, saxophone, horn, trumpet, cornet/flugelhorn and chromatic-percussion families), a real track name winning over its GM program, GM drum map GM1 35-81 and GM2 27-34/82-87; `midiToScore()` builds a bounded notation preview with rests for gaps, trailing silence and empty measures, ties across barlines, per-program parts and per-measure time/key/tempo changes; track names, channel/program/bank and CC7 volume/CC10 pan reach the part and instrument; guitar/bass tracks get a string setup and automatic string/fret, reported by `midiToScoreWithDiagnostics()` along with `MIDI_EMPTY` and `MIDI_PREVIEW_LIMIT_REACHED` | MIDI has no written notation: spelling, voices, beaming and full score structure are generated (long 2/4 or 4/4 eighth runs beam in fours), and the preview is not a reconstruction of the original score; GM2 percussion keys are mapped, XG/GS mode detection maps extended keys 13-34 to standard lanes, and kit-specific variations share those lanes; a preview that reaches `maxMeasures` is truncated and reported |

## Writer format support

| Format | Status | Stated subset | Known losses |
|---|---|---|---|
| MusicXML 4.0 partwise | Supported | `exportMusicXml()` writes work title/creators/rights, layout distances, part groups, parts and staves, divisions, key/time/clef/tempo changes, staff tuning/capo, notes and rests, chords, voices with backup/forward, ties, slurs, lyrics, articulations, ornaments and wavy lines, note-attached dynamics, technical and guitar marks, chord symbols/frames, figured bass, barlines/repeats/endings, print system/page breaks, multiple rests, octave shifts, pedals, navigation marks, `<transpose>` and unpitched percussion with per-key `midi-instrument` mappings | Performance automation is reported as `MUSICXML_EXPORT_PERFORMANCE_OMITTED`; velocity is playback data and is not a MusicXML note field; an irregular `measure.length` is not a separate MusicXML element; a staff with mixed written/sounding intervals is reported as `MUSICXML_EXPORT_TRANSPOSE_MIXED` instead of guessing |
| Standard MIDI File format 0 | Supported | `exportMidi()` uses `buildPlaybackTimeline()`, so ties, repeats and navigation follow playback timing; tempo/time/key meta events, program and bank select, volume/pan controllers, percussion on channel 10, note on/off pairs | MIDI has no notation spelling, voices, beams or layout; performance pitch-bend/modulation automation is not written from `ScoreDocument.performance` |
| Score JSON | Supported | `serializeScore()` / `deserializeScore()` keep the canonical `ScoreDocument` and validate it | JSON is engine storage, not a notation interchange format |
| PDF / print | Writer/Web host | `renderPageSvg()` supplies deterministic pages to the Writer export plan | No PDF writer is part of the Notation Engine; the host prints or rasterizes |

The MusicXML writer is verified by read → write → read tests on partwise,
grand-staff, timewise and drum fixtures. The MIDI writer is verified by
exporting a parsed score and reading the bytes back with `readMidiFile()`.

## Safe intake

- plain file limit: 20,000,000 bytes
- XML character limit: 20,000,000
- XML element limit: 1,000,000
- XML depth limit: 200
- MIDI variable-length quantities are bounded to four bytes; program changes and
bank-select controllers (CC 0/32) are read; overlapping notes on one
channel/pitch pair close in FIFO order
- MXL/MSCZ/GPX/GP archives: 1,000 entries and 50,000,000 expanded bytes by
  default; `maxArchiveEntries` and `maxExpandedBytes` override them per call.
  GPX BCFZ containers use the same expanded-byte cap; a container that expands
  past it is rejected rather than allocated.
- Guitar Pro binary readers bound bars, tracks, beats, bend points, notice
  lines and string lengths; a truncated or implausible file returns a stable
  diagnostic and never throws

Malformed input returns diagnostics and never throws. A reader result carries
`format`, an optional `score`, an optional `midi` timeline, and diagnostics.
An unsupported MusicXML articulation or notehead is reported as
`UNSUPPORTED_ARTICULATION` or `UNSUPPORTED_NOTEHEAD` rather than silently
drawing a generic mark. Guitar `<technical>` children are kept for bend,
hammer-on/pull-off, slide, vibrato (including "wide vibrato"), palm mute,
let ring, harmonic (natural, artificial and pinch), tap, whammy bar, dead and
ghost notes; `natural`/`artificial`/`pinch` harmonic and `in`, `out`,
`legato`, `shift` and `release` labels are preserved. An `<other-technical>`
label outside that set is reported as `UNSUPPORTED_GUITAR_TECHNIQUE`; trill
and tremolo picking are read from `<trill-mark>`/`<ornaments>` and
`<tremolo>`, not from a text label. MusicXML explicit beam groups are kept separate even
when one measure contains two groups with the same beam number.
`readScore(input, options)` accepts text or bytes and dispatches through the
same reader. Guitar Pro 3/4/5 and GPX/GP are independent implementations from
public format descriptions; AlphaTab is MPL-2.0 and no AlphaTab source is
copied into this engine. The real-score corpus lives in
`Notation Engine/test/corpus/` and is exercised by
`test/real-score-corpus.test.mjs` (32 files: 10 MuseScore, 12 MusicXML, 10 Guitar
Pro). `midiToScore(midi, options)` turns a parsed `MidiFile` into a
bounded `ScoreDocument` preview; the host must state that the result is
generated, not original notation. MusicXML event IDs include the staff number and voices are grouped
per staff, so grand-staff scores keep one event per staff.
