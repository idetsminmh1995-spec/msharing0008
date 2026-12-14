# Notation Engine work record

## Phase 0 — Reset (2026-12-07)

**Status:** Complete.

- Old engine `src/`, `test/`, `dist/`, and `scripts/` removed.
- Old Plan/Doc removed.
- Standalone generated `notation-engine-public.js` removed. The legacy Web
  renderer `notation-engine.js` stays temporarily so Writer keeps working
  until the new engine replaces it in Phase 7.
- Pinned `third_party/bravura/` kept with its font, metadata, notice, and OFL.
- New Plan, Architecture, and Integration Contract written.
- Writer toolbar no longer draws its own note/accidental/beam SVG; notation
  icons call `MSharingNotationEngine.glyphSvg()` when the new glyph API lands.
  Writer score display and selection wiring are Phase 7 work.

## Phase 1 — Score core (2026-12-07)

**Status:** Complete.

Implemented:

- exact reduced `Fraction` arithmetic
- `Pitch` and `WrittenDuration`
- canonical `ScoreDocument` model
- builders for score, part, staff, measure, voice, note, rest, chord
- validation diagnostics for IDs, fractions, pitches, durations, voice
  overlap, measure overflow, instrument references, and measure counts
- deterministic serialization/deserialization
- public API version `0.1.0`

Verification: `npm run verify` in `Website/Notation/Notation Engine/` passes
typecheck, build, and 5 unit tests.

## Phase 2 — SMuFL/Bravura glyph layer (2026-12-07)

**Status:** Complete.

Implemented:

- pinned Bravura metadata generated from `Bravura.json` and `glyphnames.json`
  (2940 glyph names, 3434 bounding boxes, anchors, advances, engraving defaults)
- `createBravuraFont()` and `createGlyphLibrary()`
- `glyph()` returns codepoint, description, Bravura outline, bbox, anchors,
  advance width, and units-per-em
- `glyphSvg()` flips the y-up outline into SVG space and supports size, fill,
  class, and accessible label
- `MissingGlyphError` with stable `MISSING_GLYPH` code
- 5 new Bravura tests; 10 total engine tests

Verification: `npm run verify` passes typecheck, build, and 10 unit tests.

## Phase 3 — Engraving and layout (2026-12-07)

**Status:** Complete for the declared subset.

Implemented:

- page/system/measure/staff layout with real page heights and system breaks
- Bravura-driven clef, key signature, time signature, notehead, rest, flag,
  accidental, augmentation-dot, beam, tie, slur, articulation, dynamic, and
  lyric placement
- exact pitch-to-staff positioning for G, F, C, percussion, and TAB clefs
- grand-staff/multi-staff alignment and system staff stacking
- JSON-serializable `LayoutResult` with stable `sourceId` values
- missing-glyph diagnostics instead of silent fallback
- 4 layout tests; 14 total engine tests

Verification: `npm run verify` passes typecheck, build, and 14 unit tests.

## Phase 4 — Deterministic SVG renderer (2026-12-07)

**Status:** Complete for the declared subset.

Implemented:

- `renderSvg` / `renderScoreSvg` from a score through layout
- `renderLayoutSvg` for all pages stacked and `renderPageSvg` for one page
- staff lines, barlines, clefs, key/time signatures, noteheads, rests, stems,
  flags, dots, accidentals, ledger lines, beams, ties, slurs, articulations,
  dynamics, and lyrics
- Bravura outlines placed at staff-space coordinates with a y-up to SVG flip
- XML escaping for titles, text marks, and lyrics
- page filtering for beams, spans, marks, and lyrics
- deterministic output and 3 renderer tests; 17 total engine tests

Verification: `npm run verify` passes typecheck, build, and 17 unit tests.

## Phase 5a — MusicXML and MXL reader (2026-12-07)

**Status:** Complete for the declared subset. Other Phase 5 readers are not
claimed yet.

Implemented:

- bounded XML parser with character, element, and depth limits
- MusicXML partwise reader: parts, staves, measures, divisions, key, time,
  clef, notes, rests, chords, voices, backup/forward, type/dots, tuplets,
  ties, slurs, beams, articulations, ornaments, lyrics, dynamics, directions,
  tempo, chord symbols, and barlines
- MXL ZIP container reader using `META-INF/container.xml` or the first
  MusicXML/XML entry
- malformed input returns diagnostics and never throws
- 4 reader tests; 21 total engine tests

Verification: `npm run verify` passes typecheck, build, and 21 unit tests.

## Phase 5b — MuseScore, ABC, MEI, and MIDI readers (2026-12-07)

**Status:** Complete for the declared subsets.

Implemented:

- MuseScore `.mscx` reader and `.mscz` ZIP reader
- ABC header/body reader
- MEI score/staff/layer reader
- MIDI event reader (tempo, time, key, note on/off) and a bounded
  `midiToScore()` preview adapter
- `readMusicFile` dispatch by signature and extension
- 5 format tests; 26 total engine tests

Verification: `npm run verify` passes typecheck, build, and 26 unit tests.

## Phase 6 — Playback timeline and Sound contract (2026-12-07)

**Status:** Complete for the declared contract.

Implemented:

- `buildPlaybackTimeline()` with a 960 ticks-per-quarter grid
- exact note start/duration ticks, tie merging, and deterministic ordering
- tempo, time-signature, and key-signature events
- repeat expansion and bounded `fine` / `da-capo` / `dal-segno` / `to-coda`
- percussion identity, channel 9, and MIDI note conversion
- occurrence-unique note IDs with stable score `sourceId`
- `SOUND_ENGINE_CONTRACT.md`
- 5 playback tests; 31 total engine tests

Verification: `npm run verify` passes typecheck, build, and 31 unit tests.

## Phase 7a — Writer toolbar and render source map (2026-12-07)

**Status:** Writer toolbar integration complete; the Web host's legacy score
renderer migration remains Phase 7b.

Implemented:

- `renderScore()` returns `{ svg, sourceMap }`
- rendered events carry `data-source-id`, `id`, and `data-event-kind`
- Writer toolbar notation controls name Bravura glyphs through `data-glyph`
- generated `writer-notation-glyphs.js` from Bravura glyph paths
- Writer `setNotation()` accepts `sourceMap` and `onSourceSelect`
- 12 Writer workspace tests; 31 Notation Engine tests

Known limit: `notation-editor.js` still renders through the legacy Web bundle.
Phase 7b must move that host display to `renderScore()` and retire the legacy
notation renderer.

## Phase 7b — Web host renderScore migration (2026-12-07)

**Status:** Complete for the Editor display path.

Implemented:

- published `notation-engine-public.js` browser bundle and `Bravura.otf`
- `writer-score-adapter.js` converts the existing Writer document to a
  canonical `ScoreDocument`
- `notation-editor.js` calls `renderScore()` and passes `sourceMap` to the
  Writer score surface
- legacy `renderScoreLayoutSvg`/`engraveScore` no longer drive Editor display
- Writer tests now cover adapter conversion and source-ID rendering

Verification: 31 Notation Engine tests and 14 Writer workspace tests pass.
The legacy bundle remains the editing-command adapter only; its renderer is
not called by the host.

## Phase 8 — Video integration (2026-12-07)

**Status:** Complete for the declared adapter gate. The Web Create Video path
uses the Notation Engine browser bundle directly; wiring that path to the Video
adapter remains a separate integration decision, not an open adapter item.

Implemented outside Notation Engine:

- `Website/Video/Video Engine/Video Engine/notation-video-adapter.js`
- accepts `RenderResult` SVG + source map or `LayoutResult` JSON
- bounded pure SVG rasterizer for lines, rects, and Bravura paths
- no DOM, network, audio, or second notation model
- `TEXT_NOT_RASTERIZED` diagnostic instead of silent text loss
- 5 Video adapter tests

Verification: 31 Notation Engine tests, 14 Writer tests, and 5 Video adapter
tests pass. The Web Create Video preview/export consumes the Engine bundle
directly, so the adapter gate and the Web path are separate surfaces.

## Phase 9 — Release hardening (2026-12-07)

**Status:** Complete.

Implemented:

- accessible SVG roots: `role="img"`, `aria-label`, `focusable="false"`,
  and a `<title>` for the document title
- golden layout/SVG hashes, seeded property checks, deterministic MusicXML
  mutation fuzzing, XML/file/playback resource-limit tests
- measured performance budgets in `test/performance.test.mjs`
- dependency and provenance checks, release documentation, and
  `npm run release:check` across the engine, Writer, and Video suites
- `RELEASE.md` publishes the verification commands, budgets, provenance,
  and known limits
- Video raster target has a 16,000,000-pixel cap

Verification: 40 Notation Engine tests, 14 Writer tests, and 5 Video tests
pass. `npm run release:check` completes successfully.

## 2026-12-07 hardening pass — reader, glyph, and layout correctness

**Status:** Complete and verified. This pass was driven by opening
`simple.musicxml` and `grand.musicxml` in the Notation Editor, not by reading
source alone.

### Fixed

- **Blank toolbar glyphs.** `glyphSvg()` used units-per-em for SMuFL
  staff-space boxes, making the viewBox four times too large and drawing the
  outline outside it. It now uses `unitsPerEm / 4`; the Writer toolbar asset
  was regenerated. The quarter-note icon viewBox is now `0 0 332 1016` instead
  of a 4× box that hid the note.
- **Unpitched drum notes were dropped.** The XML helper returns an empty
  string for a missing child; `??` therefore never fell back from `<step>` to
  `<display-step>`, and every `<unpitched>` note became `INVALID_PITCH`.
  `parsePitch()` now falls back on empty text. The 44/30 drum fixture imports
  156 notes, keeps its display pitches, and its `<notehead>x</notehead>` maps
  to `noteheadXBlack` (hi-hat X) while ordinary heads stay `noteheadBlack`.
- **Percussion clef positions were shifted.** A missing `<line>` became `0`,
  so the clef reference moved two diatonic steps; hi-hat G5 drew in the second
  space and kick F4 below the staff. Empty XML text now reads as `undefined`
  and line `0` takes the per-sign default. G5 is above the staff, F4 in the
  bottom space, C5 in the third space. Simultaneous voices also share one x
  again; the old horizontal voice offset separated drum hits that belong on
  the same beat.
  Page heights also grow when a stem, flag, ledger line, lyric, mark or span
  reaches below the nominal page bottom, keeping low drum voices on their page.
- **Notes without explicit beams are grouped by beat.** The layout pass now
  builds fallback beam groups for eighth and shorter notes that carry no
  `<beam>`, using the measure's own beat unit (6/8 groups three eighths, 4/4
  groups one quarter). A group of two or more suppresses individual flags;
  sixteenth and shorter groups draw their secondary beams. Explicit
  `<beam>` values still win, and rests, quarters, and beam breaks end a group.
- **Drum parts never default to a treble clef.** A part named like a drum kit,
  carrying `midi-channel` 10 or `midi-unpitched`, or containing an
  `<unpitched>` note starts on the percussion clef. An explicit G/F/C clef
  in such a part is replaced by the percussion clef, so a drum staff cannot
  silently show a treble clef.
- **Grand-staff reader duplication.** MusicXML voices were stored by voice
  number only, so every staff received every event and event IDs collided.
  Voices are now keyed by `staff:voice`, event IDs include the staff
  (`part-staff-measure-voice-event`), and directions/chord symbols attach to
  staff 1. `grand.musicxml` now reads with zero diagnostics and one event per
  staff.
- **Editor did not use the new reader.** `openLocalFile()` called the legacy
  `parseMusicXml`. It now calls `MSharingNotationEngine.readMusicFile()`,
  converts with `toWriterDocument()`, and accepts MusicXML, MXL, MuseScore
  `.mscx/.mscz`, ABC, and MEI. MIDI is parsed as a timeline and converted to
  a generated notation preview with `midiToScore()`; the Editor reports that
  the preview is generated because MIDI has no written notation.
- **Layout gaps visible on screen.** Systems now justify to the page width;
  grand staves draw one brace; part names and measure numbers are labelled;
  tempo/text directions become symbols; left/right repeat and final barlines
  render; voice 2+ is offset; custom staff lines are carried;
  `notehead`/`stem` overrides win; chord tone ties and chord slurs produce
  spans.
- **Score header and metronome mark.** `layoutScore()` now draws a centred
  title and right-aligned composer on page 1, reserving 12 staff spaces so the
  first system clears them. A tempo becomes a Bravura metronome note plus
  `= value` instead of a bare `BPM` string. `includeHeader: false` omits the
  title/composer block; the video preview passes it, so the video does not
  repeat the sheet header. Single-part scores hide the redundant part name,
  and measure numbers appear only at system starts after measure 1.
- **Drum voices share a stem and a beam.** On a percussion staff, simultaneous
  events from different voices now share one combined stem, so a kick is
  attached to the hi-hat at the same onset. Automatic percussion beaming uses
  the beat group in simple meters (4/4 -> two eighth notes per beam), keeps
  the hi-hat/kick stem fixed across the group, and attaches an up-stem to the
  right edge of its notehead. A MIDI track named
  `Drums`, `Drum Kit`, or `Percussion` is treated as a drum staff even when its
  channel is not 10, and duplicate drum hits at one onset that map to the same
  display position collapse to one notehead. The tempo mark is drawn larger
  and one staff space higher so it reads as a metronome mark above the staff.
- **Contract gap.** `RenderResult` now returns `svg`, `layout`, `sourceMap`,
  `diagnostics`, and `version`. `readScore()` is the text-or-bytes reader entry
  point.

### Verification

- `npm run verify` in `Website/Notation/Notation Engine/`: 57 tests pass,
  typecheck/build/browser bundle pass.
- Writer workspace tests: 16 pass, including the canonical → Writer →
  canonical round-trip and the new format picker contract.
- Browser, local Editor:
  - `simple.musicxml`: status names `musicxml`; 5 `data-source-id` events;
    `120 BPM` and lyric `la` visible; slur drawn; toolbar note icons visible.
  - `grand.musicxml`: status names `musicxml`; 2 `data-source-id` events (one
    per staff); one brace at the left edge; both staves justified.
- `readMusicFile(grand.musicxml)` diagnostics are empty.

### Still open (recorded in the Plan, not claimed complete)

Chord accidental columns, tuplet brackets/numbers, grace/cue notes, ornament and
dynamic glyph runs, part-group brackets, percussion/TAB notation, and MusicXML
transpose application. Timewise MusicXML and system-spanning tie/slur splits
are implemented and covered by reader/layout tests.

## 2026-12-07 — Video consumer integration

The Web Create Video preview and bounded export now consume the canonical
Notation Engine browser bundle directly. `notation-preview.js` calls
`readMusicFile()`, `layoutScore()`, and `renderPageSvg()`; the Engine's SVG is
scaled inside the video stage instead of overflowing it. Horizontal layout uses
one wide system, while Page layout returns the Engine's own pages. The Engine
ink is passed as the preview foreground color so black-on-black notation does
not disappear.

No Engine source, glyph, or reader behavior changed for this integration. The
existing legacy Web parser remains in the video page only to supply the score
shape expected by the Sound Engine playback path.


## 2026-12-07 — Score header, metronome tempo, and drum beam attachment

The notation sheet now carries the file's own title and composer on page 1,
drawn as a centred title and a right-aligned composer line. The header reserves
vertical space, so the first system starts below it. `includeHeader: false`
keeps the same score model but omits the header; the Create Video preview uses
that option because the video has its own title treatment.

Tempo is a metronome mark: the engine draws the Bravura note glyph for the
tempo's beat unit, then `= value` beside it. A dotted tempo adds an
augmentation dot. Text tempo directions that are not numeric still render as
text.

Drum layout now treats a percussion staff as one rhythmic surface. Events that
start at the same tick share a combined stem, which attaches the kick to the
hi-hat above it. Automatic percussion beams use the beat group in simple
meters (4/4 -> two eighth notes); a longer note or rest ends the group. Duplicate MIDI drum hits that land
on one onset and map to the same display position collapse to one notehead. Single-part scores no longer print
a redundant part name; measure numbers are printed at system starts after
measure 1, matching the reference sheet.

Verification: 55 engine tests pass; browser bundle rebuilt; local Editor and
Create Video both render the drum fixture with the title, composer, `♩ = 30`,
and shared kick/hi-hat stems. Video preview has no sheet title/composer.

## 2026-12-07 — Instrument, drum, and transpose mapping

The Notation Engine now has one mapping layer under `src/mapping/`:

- `profileForMidiProgram()` maps all 128 General MIDI programs to a name,
  family, default clef, and written-to-sounding transposition. Violin, viola,
  cello, contrabass, timpani, trombone, tuba, and bassoon override the generic
  family clef. `profileForInstrumentName()` handles names such as Cello, Drum
  Kit, Guitar, and Bass when a MIDI track has no program change.
- `readMidiFile()` records program changes in `MidiFile.programChanges`.
  `midiToScore()` chooses the program in force at the first note of each
  track/channel. A generic `Track N` name becomes the GM program name; a real
  track name is kept. Channel 10 and drum-like names still use the percussion
  profile.
- `DRUM_DISPLAY` covers General MIDI percussion keys 35-81 with staff step,
  octave, notehead, and stem. MIDI drum events draw the display pitch but keep
  the original GM key as `soundingPitch`; playback therefore sounds MIDI 42
  for a closed hi-hat instead of the G5 staff position.
- MusicXML `<transpose>` now becomes `soundingPitch` (written pitch is
  unchanged), including chord tones, `octave-change`, and `double`.
- MusicXML unpitched notes linked to `<midi-instrument><midi-unpitched>` keep
  that 1-based GM key as their sounding pitch. A part without a clef takes its
  default from the instrument name or `<midi-program>`, then falls back to
  treble.
- MusicXML notehead names now cover `normal`, `x`, `cross`, `diamond`,
  `triangle`, `inverted triangle`, `slash`, `square`, `circle-x`, and `none`.

Verification: `npm test` passes **71/71** tests. The new `mapping.test.mjs`
checks GM names and clefs, program-change parsing, guitar written octave,
drum keys 35/42/49/60/81, drum playback keys, key-aware MIDI spelling,
MusicXML transpose on a note and on a chord, `<midi-unpitched>` playback,
instrument-name and MIDI-program default clefs, and notehead mapping.

Still outside this pass: MIDI bank-select controllers and GM2/XG/GS drum
extensions, per-note program splits inside one track/channel, percussion
notehead inference when `<notehead>` is absent, and TAB string/fret mapping.

## 2026-12-07 — Tempo lift, beam links, and MIDI duration cleanup

- The tempo mark now sits **eight staff spaces above the top staff line**,
  four spaces higher than the previous placement. This clears the first
  note's up-stem instead of overlapping it.
- A beam now starts at the first stem and ends at the last stem, not at the
  notehead centres. The beam therefore reaches the right edge of an up-stem
  and the left edge of a down-stem at both ends.
- Notes with an `x` notehead use the percussion beam rule even when the staff
  carries a treble clef: eighth notes beam by beat in 4/4, so each beat keeps
  its own two-note beam.
- MIDI note durations are rounded to the nearest written duration with a small
  penalty for each augmentation dot. A staccato eighth is written as an
  eighth, not as a triple-dotted sixteenth, so the extra dots after each note
  disappear.

Verification: `npm test` passes **71/71** tests. `test/layout.test.mjs` now
checks the tempo height, that beam endpoints equal the first and last stem
positions, and that x-notehead eighths form two four-note beams on a treble
staff. `test/mapping.test.mjs` checks that a 225-tick MIDI eighth becomes a
plain eighth. `npm run release:check` remains green.

## 2026-12-07 — Chord accidental columns, tuplet brackets, split spans

- Chord accidentals are now placed per tone. Tones closer than two staff
  spaces use separate columns; `EventLayout.accidentals` exposes the full list
  and `accidental` keeps the first entry for existing callers.
- A run of events sharing `writtenDuration.tuplet` becomes one
  `LayoutResult.tuplets` entry. The SVG draws the bracket and the actual
  number (`3` for a triplet).
- A tie or slur whose endpoints land on different systems is split into one
  span ending at the first system's right edge and one starting at the next
  system's left edge.
- An `<unpitched>` MusicXML note with `<midi-unpitched>` but no `<notehead>`
  takes its notehead and stem from the GM drum display table.

Verification: `npm test` passes **76/76** tests. New coverage checks chord
accidental columns, a 3:2 tuplet run and its SVG number, a tie split across
two systems, and a MusicXML hi-hat without an explicit notehead.

## 2026-12-07 — Percussion heads from display pitch

A MusicXML `<unpitched>` note without `<midi-unpitched>` now takes its
notehead and stem from the written `<display-step>`/`<display-octave>` through
`drumDisplayForPitch()`, preferring a drum entry that has a notehead. G5 draws
the hi-hat x instead of a normal notehead. Playback still needs a GM key, so
such a note remains silent until `<midi-unpitched>` is supplied.

Verification: `npm test` passes **77/77** tests.

## 2026-12-07 — Tuplet numbers as Bravura glyphs

`TupletLayout.glyphNames` now names the `tuplet0`-`tuplet9` glyphs for the
actual number; a multi-digit number carries one glyph per digit and the SVG
advances each by its own width. The bracket still comes from the tuplet
geometry. Text remains a fallback only when a digit has no metrics.

Verification: `npm test` passes **77/77** tests.

## 2026-12-07 — Tuplet-aware automatic beams

Automatic beaming now uses the tuplet ratio as the grouping key for events
that carry `writtenDuration.tuplet`. A triplet that starts before a beat and
finishes after it remains one beam instead of splitting at the beat boundary.
Ordinary notes still use the existing beat/compound-beat rule; percussion
eighths use the beat group and share one beam height per staff.

Verification: `npm test` passes **78/78** tests.

## 2026-12-07 — Ornament and dynamic glyphs

Common MusicXML ornaments (trill, turn, inverted turn, mordent, inverted
mordent, schleifer, tremblement, Haydn, shake) and dynamics (`p` through
`ffffff`, `mp`, `mf`, `fp`, `pf`, `sf`, `sfz`, `sffz`, `rf`, `rfz`, `n`, `z`)
now carry Bravura glyph names in layout marks. The renderer draws the glyph;
an unmapped name keeps the text fallback and its value.

Verification: `npm test` passes **79/79** tests.

## 2026-12-07 — MIDI bank select

The MIDI reader now records every controller event in
`MidiFile.controllerChanges` and tracks CC 0 (bank MSB) and CC 32 (bank LSB)
per channel. A later program change carries `bank` as `(MSB << 7) | LSB`.
GM2/XG/GS drum extensions and per-note program splits are still outside the
bounded reader.

Verification: `npm test` passes **80/80** tests.

## 2026-12-07 — Part-group brackets

MusicXML `<part-group>` start/stop now becomes `ScoreDocument.partGroups`
with the symbol, barline flag, name, and ordered part IDs. Layout produces one
`LayoutResult.partGroups` entry per system, spanning the group's staves, and
the SVG draws a bracket (or a line) at the system's left edge. An unclosed
group is kept and reports `UNCLOSED_PART_GROUP`.

Verification: `npm test` passes **83/83** tests.

## 2026-12-07 — Cue notes

MusicXML `<cue/>` now sets `cue` on a note or chord. Layout gives each cue
notehead `scale = 0.7`, and the SVG applies that scale to the glyph. Cue stems
and flags keep their normal size. Grace notes are still diagnosed and skipped.

Verification: `npm test` passes **85/85** tests.

## 2026-12-07 — Grace notes

MusicXML `<grace/>` now produces a zero-duration event before the main note.
It keeps its written duration for the glyph, is offset to the left of the main
note, and draws at 0.7 scale. Playback skips grace notes. The grace slash and
grace-note playback are not modeled.

Verification: `npm test` passes **87/87** tests.

## 2026-12-07 — TAB string and fret

MusicXML `<technical><string>` and `<fret>` now become `string`/`fret` on a
note or chord tone, and `<staff-details><staff-lines>` sets `Staff.lines`. On
a TAB staff, layout places the note on its string line, records `fretTexts`,
and the SVG draws the fret number instead of a notehead, stem, flag, dot or
accidental. Staff height still uses the standard model.

Verification: `npm test` passes **90/90** tests.

## 2026-12-07 — Percussion sounding key from display pitch

`drumKeyForPitch()` now supplies the GM percussion key for a written staff
position, and a MusicXML `<unpitched>` note without `<midi-unpitched>` uses it
for `soundingPitch`. The note sounds the drum its notation implies. An
ambiguous display pitch picks the first head-bearing GM entry.

Verification: `npm test` passes **90/90** tests.

## 2026-12-07 — Staff height follows its line count

`entryHeight` is `(lines - 1) * lineSpacing` with the standard four-space
floor, and systems stack those heights plus the staff gap. A six-line TAB
staff is five spaces tall, so its lowest string stays inside the staff. A
five-line staff keeps its old height, so existing snapshots are unchanged.

Verification: `npm test` passes **90/90** tests.

## 2026-12-07 — Grace slash

MusicXML `<grace slash="yes"/>` now sets `graceSlash`; layout carries it and
the SVG draws a diagonal slash across the reduced grace head. Grace notes
remain skipped by playback.

Verification: `npm test` passes **91/91** tests.

## 2026-12-07 — Reduced stems and flags

A cue or grace note now scales its stem length, stem thickness and flag glyph
with its reduced notehead, so it reads as one smaller note. Grace playback is
still skipped.

Verification: `npm test` passes **91/91** tests.

## 2026-12-07 — Grace playback

A grace event now sounds for `min(60 ticks, room before the main note)` and
ends at the main note's start. A grace note at a measure start has no room and
is skipped; it does not steal time from the main note.

Verification: `npm test` passes **92/92** tests.

## 2026-12-07 — MIDI program changes split a part

`groupsOf()` groups a track/channel's notes by the program in force at each
note, so a track that switches from piano to cello becomes two generated
parts. A single-program track still produces one part, and percussion stays
one part.

Verification: `npm test` passes **93/93** tests.

## 2026-12-07 — MIDI gaps become rests

`pitchedVoice()` inserts a rest when a note ends before the next note starts,
so a generated MIDI preview shows silence instead of a hole. Trailing silence
is left unfilled.

Verification: `npm test` passes **94/94** tests.

## 2026-12-07 — MIDI ties across barlines

`pitchedVoice()` includes notes that overlap a measure, clips them to the
measure edge, and marks `tie.start` on the first segment and `tie.stop` on the
next. Chord tones carry per-tone tie flags.

Verification: `npm test` passes **95/95** tests.

## 2026-12-07 — 3/8 automatic beaming

`autoBeamUnit()` now treats 3/8 as a three-eighth group, so its three eighths
beam across the bar instead of one at a time. 6/8, 9/8 and 12/8 keep the same
rule.

Verification: `npm test` passes **96/96** tests.

## 2026-12-07 — MIDI time, key and tempo changes

`midiToScore()` now builds measure bounds from the time-signature timeline,
so a 4/4 bar followed by a 3/4 bar has the right length. Each measure carries
the active time, key and tempo, and its notes use that key for spelling. A
change inside a bar starts a new measure at that tick.

Verification: `npm test` passes **97/97** tests.

## 2026-12-07 — MIDI overlapping voices

`pitchedVoices()` assigns each onset group to a voice whose previous note has
ended, creating a new voice when the previous one is still sounding.
Simultaneous notes remain a chord, but a sustained note is no longer cut short
when a moving line starts above it.

Verification: `npm test` passes **98/98** tests.

## 2026-12-07 — Irregular-meter beam patterns

`irregularBeamPattern()` groups 5/8 as 2+3, 7/8 as 2+2+3 and 8/8 as 3+3+2,
so a run of eighths is beamed across the beat groups instead of one eighth at
a time.

Verification: `npm test` passes **99/99** tests.

## 2026-12-07 — GM2 percussion keys

`DRUM_DISPLAY` now covers GM1 35-81 and the GM2 range 27-34 and 82-87 (high Q
through metronome bell, shaker through open surdo), with high percussion on
ledger positions and the two surdos on the low F line.

Verification: `npm test` passes **99/99** tests.

## 2026-12-07 — MIDI SysEx is skipped

The track reader consumes a SysEx message's variable-length payload, clears
running status and continues to the next event. A GM2/XG/GS reset or device
message no longer stops the file from loading; the kit maps themselves are
still not applied.

Verification: `npm test` passes **100/100** tests.

## 2026-12-07 — More dynamic glyphs

`DYNAMIC_GLYPHS` now also maps `sfp`, `sfpp`, `sff` and `fz` to their Bravura
glyphs, so these levels draw as symbols instead of text fallback.

Verification: `npm test` passes **101/101** tests.

## 2026-12-07 — Slashed turn ornament

`<turn slash="yes"/>` is parsed as `turn-slash` and drawn with Bravura's
`ornamentTurnSlash` instead of a plain turn.

Verification: `npm test` passes **102/102** tests.

## 2026-12-07 — Empty and trailing MIDI rests

An empty generated measure now gets a whole-measure rest, and a voice's
trailing silence is filled to the measure end. A generated preview therefore
shows the whole bar instead of stopping at the last note.

Verification: `npm test` passes **103/103** tests.

## 2026-12-07 — Long 4/4 eighth runs

A continuous 4/4 run of four or more eighths now beams in four-note chunks,
so eight eighths become two beams. Shorter runs keep beat grouping, and
explicit `<beam>` values still win.

Verification: `npm test` passes **104/104** tests.

## 2026-12-07 — XG/GS drum modes

SysEx XG and GS resets are detected into `MidiFile.drumMode`, and the extended
percussion keys 13-34 use `DRUM_DISPLAY_XG` standard lanes. A GM2 on message is
also recorded. Kit-specific variations share those lanes rather than a full
per-kit table.

Verification: `npm test` passes **106/106** tests.

## 2026-12-07 — Delayed and vertical turns

`delayed-inverted-turn` now draws the inverted-turn glyph after the note, and
`vertical-turn` uses `ornamentTurnUp`. Delayed ornaments are shifted 0.9 staff
spaces past the notehead.

Verification: `npm test` passes **107/107** tests.

## 2026-12-07 — Explicit drum notehead disambiguation

MusicXML percussion without `<midi-unpitched>` now passes its `<notehead>` into
`drumKeyForPitch`. `x` selects a head-bearing drum entry and `normal` selects a
plain-head entry, so a shared display pitch is resolved by the stated head.

Verification: `npm test` passes **108/108** tests.

## 2026-12-07 — MusicXML note-size

`<note-size>` is parsed into `NoteEvent.noteSize` / `ChordEvent.noteSize`
(clamped 0.1-1), and layout applies it to the notehead, stem and flag. A cue
note that states 80% now draws at 0.8 instead of the fixed 0.7 default.

Verification: `npm test` passes **110/110** tests.

## 2026-12-07 — Remaining gap closure

Common no-notehead drum positions now use a preference table, 2/4 joins 4/4 in
four-note eighth-run grouping, and the Plan records the remaining limits as
inherent MIDI or documented display policy rather than open gaps.

Verification: `npm test` passes **111/111** tests.

## 2026-12-07 — MEI and MuseScore coverage

MEI beams, tuplets, note lyrics and note-attached slur endpoints are read.
MuseScore `<Tuplet>` ratios and `grace*` chords are read, with grace notes
keeping the cursor in place.

Verification: `npm test` passes **113/113** tests.

## 2026-12-07 — MEI control slurs and MuseScore composer

MEI `<control><slur startid endid>` endpoints attach to their target notes,
and note-attached tie/slur attributes keep both endpoints. MuseScore
`metaTag name="composer"` fills `ScoreDocument.composer`.

Verification: `npm test` passes **115/115** tests.

## 2026-12-07 — MEI control ties and score metadata

MEI `<control><tie startid endid>` attaches to its target notes. Score
metadata now carries `subtitle`, `lyricist` and `copyright`, filled from
MuseScore `metaTag`s.

Verification: `npm test` passes **117/117** tests.

## 2026-12-08 — MIDI instrument metadata for Sound Engine

MusicXML `<midi-program>`, `<midi-bank>` and `<midi-channel>` are stored on
`Instrument` as 0-based values. The Sound Engine consumes them through the
public score model and uses the Notation `buildPlaybackTimeline()` for real
scores.

Verification: `npm test` passes **118/118** tests.

## 2026-12-08 — Hairpin directions

MusicXML `<wedge>` is read as a `hairpin` direction (`crescendo`,
`diminuendo`, `stop`) on the measure, giving playback a span to interpolate.

Verification: `npm test` passes **119/119** tests.

## 2026-12-08 — Chord symbol rendering

MusicXML `<harmony>` now renders above the staff. Root, alteration, kind
(including `<kind text="...">`), slash bass and degree additions become a
readable symbol such as `Cm/G` or `Dm7(add9)`. `LayoutResult.chordSymbols`
carries the stable source ID and position; the SVG output uses a semantic
`chord-symbol` element with `data-source-id`.

Verification: `npm run verify` passes **122/122** tests.

## 2026-12-08 — Hairpin rendering

MusicXML `<wedge>` crescendo/diminuendo now draws as a real wedge below the
staff. `LayoutResult.hairpins` carries each segment's page, system, endpoints
and opening spread; a hairpin crossing a system break is split into one
segment per system while the opening continues. The SVG uses `data-hairpin`
and the start direction's `data-source-id`; the old `crescendo` text fallback
is gone.

Verification: `npm run verify` passes **124/124** tests.

## 2026-12-08 — Repeat endings

MusicXML `<ending>` is now read from barlines, including multiple endings on
one barline and the `start`/`stop`/`discontinue` types. Playback skips the
wrong pass's ending, still processes the backward repeat on that measure, and
plays the second ending after the final pass. The layout and SVG draw ending
brackets with their number; a bracket crossing a system break continues
without a hook at the break.

Verification: `npm run verify` passes **128/128** tests.

## 2026-12-08 — Navigation marks

MusicXML `<segno>`, `<coda>`, `<dacapo>`, `<dalsegno>`, `<tocoda>` and
`<fine>` are read as navigation controls. D.S. resolves to the first segno
measure and To Coda to the first coda measure. Playback jumps once on D.C./D.S.,
then To Coda jumps to the coda and Fine stops; a standalone Fine still stops.
Segno/coda draw with their Bravura glyphs, while D.C., D.S., Fine and To Coda
draw as text with `data-navigation` source groups.

Verification: `npm run verify` passes **132/132** tests.

## 2026-12-08 — Metadata rendering

Subtitle, lyricist and copyright now render in the score header. The subtitle
is centred and italic below the title, the lyricist sits at the left of the
composer line, and the copyright is centred near the bottom margin. MusicXML
`<credit>`, `<creator type="lyricist|poet">` and `<identification><rights>`
feed the same fields. `includeHeader: false` hides all of them.

Verification: `npm run verify` passes **134/134** tests.

## 2026-12-08 — Wavy-line and trill extension

MusicXML `<wavy-line>` records are kept on notes/chords and paired by number:
a `start` runs to the next matching `stop`, or to the end of its measure when
no stop exists. The extension is split at system breaks and rendered as a
wave with `data-span="wavy"`. `<trill-mark>` now maps to the `trill` ornament.

Verification: `npm run verify` passes **137/137** tests.


## 2026-12-08 — Repeat directions, sound navigation, fermata and dynamic directions

MusicXML `<barline><repeat direction="forward|backward" times="...">` is now
read onto `Barline.repeat`; playback expands the repeat through the existing
timeline traversal. Sound-only `<sound dacapo="yes">`, `dalsegno`, `fine` and
`tocoda` attributes become the same navigation controls as the visible
direction-type marks. `<fermata>` becomes the `fermata` articulation and uses
the existing Bravura glyph. A direction `<dynamics>` mark is laid out at its
own tick with its Bravura dynamic glyph, not at the measure head as text.
Part groups with `barline="yes"` draw one continuous barline across the grouped
staves per measure. Note notations outside the bounded set (`arpeggiate`,
`tremolo`, `glissando`, `slide`, `other-notation`) report
`UNSUPPORTED_NOTATION` instead of disappearing silently.

Verification: `npm run verify` passes **142/142** tests.

## 2026-12-08 — Host editor toolbar, full-width score and positioning

The Writer-owned Notation Editor header now carries **Undo** and **Redo**
buttons beside the settings control. Both call the Notation Engine history
object, report `canUndo` / `canRedo` through `aria-disabled`, and support
`Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z`. The settings control is an icon-only
control with its menu unchanged.

The score page is no longer capped at 880 px. The surface keeps its safe-area
padding while the page and its SVG use the full editor width, so the note bar
runs from the left page edge to the right page edge. The tempo mark keeps its
documented eight-staff-space position above the top line; the score header,
part label and measure-number positions are unchanged.

Verification: Writer workspace suite passes **17/17**; the Editor was checked
in Chromium at 1920×1080, including inserting a note, undoing it, and redoing
it through the new header controls.


## 2026-12-08 — P0 closure: Editor round-trip and builder fields

The Editor's canonical-to-Writer-to-canonical round trip no longer drops score
data that the new reader supplies. The Writer document now carries
`subtitle`, `lyricist`, `copyright`, `partGroups`, the canonical instruments
and each part's `instrumentId`; the return conversion restores them. Measures
keep `directions` (including `hairpin`), barline `endings`, chord symbols by
their full display value (`Cm/G`), and `segno`/`coda` navigation marks with
their position. Notes and chord tones keep `soundingPitch`, `cue`, `grace`,
`graceSlash`, `noteSize`, `wavyLines`, string and fret values.

`makeChord()` now keeps the chord-level `noteSize`, `string` and `fret`
fields, which it previously accepted but dropped. A chord built with reduced
size or TAB metadata therefore survives layout and the Writer adapter.

The public P0 contract is now covered by tests: `readScore()` dispatches text
and bytes, `renderScore()` returns `svg`, `layout`, `sourceMap`,
`diagnostics` and `version`, and the host glyph API is
`createGlyphLibrary(bytes).glyphSvg(name, options)`.

Verification: `npm run verify` passes **143/143** tests; Writer workspace suite
passes **18/18**.

## 2026-12-08 — P1 engraving pass: voices, articulation sides, spacing, spans and page numbers

The P1 audit items that were still open are now implemented and measured.

- **Voice separation** — voices that share an onset are separated by 0.85
  staff space per voice number (voice 2 sits right of voice 1, voice 3 right
  of voice 2). Voice 1/3 stems point up and voice 2/4 stems point down unless
  the file states a stem. Percussion voices keep their shared stem and are
  not offset.
- **Articulation placement** — an articulation is drawn on the notehead side
  of the stem: stem up puts it below the notehead, stem down puts it above.
  The below family uses `articStaccatoBelow`, `articAccentBelow`,
  `articTenutoBelow`, `articMarcatoBelow`, `articStaccatissimoBelow` and
  `fermataBelow`; the `MarkLayout` records `placement`.
- **Duration-weighted spacing** — each measure maps its unique onsets through
  `interval^0.6`, normalised to the measure's content width. A quarter note
  therefore gets more room than linear time, and a whole note still gets the
  largest span. Directions, chord symbols and navigation marks use the same
  map.
- **Spans across every system** — a tie, slur or wavy line that crosses more
  than one system break now gets one segment per system, including every
  middle system. A three-system tie produces three segments and a three-system
  trill produces three waves.
- **Page numbers** — scores with more than one page get a centred page number
  at the bottom of every page. Single-page scores are byte-identical to before.

Verification: `npm run verify` passes **147/147** tests. The golden layout and
SVG hashes were regenerated for the duration-spacing change. Production pages
load `notation-engine-public.js?v=7893653197f2`.

## 2026-12-08 — Editor score size restored; add-measure keeps the original scale

The Editor score is back to its original page size. The page surface uses
`padding: 22px 18px` and the rendered score SVG is capped at `max-width:
880px`, centred in the page. Adding a measure still appends a bar through the
Notation Engine, but it no longer stretches the score to the full viewport
width; the score keeps its previous note/staff size and the bar is laid out
inside the original page.

Verification: Writer workspace suite passes **18/18**, including the restored
880px page contract. Production pages load
`writer-notation-workspace.css?v=760cddf325d2`.


## 2026-12-08 — P2 layout pass: explicit breaks, multi-measure rests and placement

The remaining P2 layout gaps are implemented and measured.

- **Explicit system and page breaks** — MusicXML `<print new-system="yes">`
  and `<print new-page="yes">` become `Measure.layoutBreak`. MuseScore
  `<LayoutBreak><subtype>line|page</subtype>` fills the same field. Layout
  starts a new system before that measure and, for a page break, starts a new
  page even when the previous page is not full.
- **Multi-measure rests** — MusicXML
  `<measure-style><multiple-rest>N</multiple-rest>`, MuseScore
  `<multiMeasureRest>N</multiMeasureRest>` and MEI `<multiRest num="N"/>`
  become `Measure.multiMeasureRest`. The measure gets a wider slot and the
  renderer draws the standard thick H-bar with its count above it, tagged
  `data-multi-measure-rest="N"`.
- **Direction and chord-symbol placement** — MusicXML `placement="above"` /
  `placement="below"` is kept on `Direction` and `ChordSymbol`. A below
  dynamic or word sits under the staff, and a below chord symbol sits below
  the staff instead of above it. `LayoutResult.symbols` and
  `LayoutResult.chordSymbols` report the placement.

The Writer adapter carries `layoutBreak`, `multiMeasureRest` and both
`placement` fields through `toWriterDocument()` and `toCanonicalScore()`, so
an imported score keeps them in the Editor.

Verification: `npm run verify` passes **151/151** tests. The new reader tests
cover MusicXML, MuseScore and MEI input; the render test checks the H-bar,
its count and the below-staff positions. The Writer workspace suite passes
**18/18**.

## 2026-12-08 — P3 note-attached notation: arpeggio, tremolo, glissando, breath

The parser no longer treats arpeggios, tremolos, glissandi, slides or breath
marks as unsupported note notations.

- **Arpeggio** — `<arpeggiate direction="up|down">` becomes `arpeggio` on the
  note/chord. Layout places it left of the chord and stretches the Bravura
  `arpeggiatoUp`/`arpeggiatoDown` artwork over the chord's noteheads.
- **Tremolo** — `<tremolo type="single">N</tremolo>` draws `tremoloN` on the
  stem. A double tremolo (`type="start"`/`type="stop"`) becomes one
  `tremolo` span: a beam between the two notes with `N` crossing strokes.
  An unmatched start gets `UNMATCHED_TREMOLO_START`.
- **Glissando / slide** — `<glissando>` and `<slide>` start/stop pairs become
  a `glissando` span. `line-type="wavy"` uses the same wave path as a trill
  extension; a text label (for example `gliss.`) is drawn above the line. An
  unmatched start gets `UNMATCHED_GLISSANDO_START`.
- **Breath mark / caesura** — `<breath-mark>` and `<caesura>` stay
  articulations and always draw above the staff as `breathMarkComma` and
  `caesura`, independent of stem direction.

The Writer adapter carries `arpeggio`, `tremolo` and `glissando` through
`toWriterDocument()`/`toCanonicalScore()`, so an imported score keeps them in
the Editor.

Verification: `npm run verify` passes **155/155** tests. The new reader tests
cover arpeggio, single/double tremolo, breath mark and wavy glissando; the
render tests check the arpeggio/tremolo/glissando SVG markers. Writer
workspace suite passes **18/18**.

## 2026-12-08 — P4 direction spanners: non-arpeggiate, ottava and pedal

- **Non-arpeggiate** — `<non-arpeggiate direction="up|down">` becomes
  `nonArpeggiate` on the note/chord and draws a square bracket left of the
  chord, with `data-non-arpeggiate`. The unsupported set is now only
  `<other-notation>`.
- **Ottava** — `<octave-shift type="up|down" size="8|15" number="N">` and
  its `stop` pair become an `ottava` span. The label is `8va`/`8vb` or
  `15ma`/`15mb`; the bracket is above the staff for `up` and below for
  `down`. A stop without a start gets `UNMATCHED_OCTAVE_SHIFT_STOP`; an
  unclosed start gets `UNMATCHED_OCTAVE_SHIFT_START`.
- **Pedal** — `<pedal type="start|stop|change" number="N">` pairs become a
  `pedal` span below the staff, labelled `Ped.` and `*`. A stop without a
  start gets `UNMATCHED_PEDAL_STOP`; an unclosed start gets
  `UNMATCHED_PEDAL_START`.
- **Writer round-trip** — `nonArpeggiate`, `octaveShift` and `pedal` are
  carried through `toWriterDocument()`/`toCanonicalScore()`.

Verification: `npm run verify` passes **157/157** tests; Writer workspace
passes **18/18**.

## 2026-12-08 — P5 playback octave shifts and MuseScore arpeggio/tremolo

- **Ottava playback** — an active `<octave-shift>` now changes the sounding
  pitch and `midiNote` by one octave (`size=8`), two octaves (`15`) or three
  (`22`). The written `pitch` and the drawn notation stay unchanged, matching
  the rule already used for `<transpose>`. A shift stays active through
  measures that carry no direction until its `stop`; `down` lowers the
  sounding pitch and `up` raises it.
- **MuseScore** — `<Arpeggio><subtype>` becomes `arpeggio` (`1` is down,
  otherwise up), and `<Tremolo><subtype>1..8</subtype>` becomes a single
  tremolo on the chord.

Verification: `npm run verify` passes **159/159** tests; Writer workspace
passes **18/18**.

## 2026-12-08 — P6 MuseScore spanners and MEI control events

- **MuseScore** — voice-level `<Spanner type="Ottava">` and
  `<Spanner type="Pedal">` become `ottava`/`pedal` directions at the
  current cursor; a `<next>` starts the span and a `<prev>` stops it. The
  ottava subtype sets the direction and size (`8va`, `8vb`, `15ma`,
  `15mb`, `22ma`, `22mb`). Note-level `<Spanner type="Glissando">`
  becomes a glissando start (`<next>`) or stop (`<prev>`), carrying its
  `<text>`. MuseScore arpeggio subtypes follow the file's enum
  (`2` and `5` are down), and tremolo subtypes follow `R8`…`R256`
  (`subtype + 1` marks).
- **MEI** — `<control>` events `<arpeg>`, `<gliss>` and `<trem>` attach
  to the notes named by `plist`/`startid`/`endid`; `<arpeg>` carries its
  `dir`, `<gliss>` becomes a solid start/stop span, and `<trem>` becomes a
  double tremolo start/stop (or a single tremolo when it has no `endid`).

Verification: `npm run verify` passes **161/161** tests; Writer workspace
passes **18/18**.

## 2026-12-08 — four 4/4 measures per system at the default page width

The default `minMeasureWidth` is now 10 instead of 14. The usable width
is 72 units (80 page minus two 4-unit margins), so four 4/4 measures at
18 units each fit one system. The page width does not change, and a
three-measure system still fills the same 72 units because the system
width is justified to the page. Five 4/4 measures still break to a second
system.

Verification: `npm run verify` passes **162/162** tests; Writer workspace
passes **18/18**.

## 2026-12-08 — P7 MEI direction controls and figured bass

- **MEI** — `<control>` events `<hairpin>`, `<octave>` and `<pedal>` now
  become directions at the notes named by `startid`/`endid`. A hairpin
  reads `form="cres"`/`"dim"`/`"stop"`; an octave reads `dis` and
  `dis.place` (`above` is up, `below` is down) and stops at its end note;
  a pedal starts at `startid` and stops at `endid`. All three use the same
  `xml:id` maps as the existing slur/tie/arpeggio/glissando/tremolo
  controls, so a control and its notes cannot disagree about position.
- **MusicXML** — `<harmony><figured-bass>` becomes a `FiguredBass` on the
  measure. Each `<figure>` contributes `prefix + figure-number + suffix`,
  and the figures are joined for display; placement defaults to `below`.
  Layout exposes `LayoutResult.figuredBass`, and the renderer writes a
  `class="figured-bass"` text element below the staff. The Writer adapter
  carries the field through its document round-trip.

Verification: `npm run verify` passes **165/165** tests; Writer workspace
passes **18/18**.

## 2026-12-08 — wider bar count and editor transport

Systems now pack as many measures as fit at their **readable natural
width**, then justify the result to the 72-unit line. A measure's natural
width is `minMeasureWidth + duration * 8`; a 4/4 measure is 17 units and
a 2/4 measure is 13. At the default page width that puts **four 4/4
measures** on a system (or five 2/4 measures) instead of squeezing in a
fixed count. Packing allows an 8% tolerance so the first measure's
5.5-unit clef/time allowance does not force an early wrap. The system
still fills 72 units, the first measure is wider than the rest, and a
seven-measure 4/4 score wraps as four plus three rather than crowding
seven bars onto one line. The page is not widened.

Clefs, key signatures and time signatures are drawn only at the start of
the score and where their value actually changes. A new system no longer
repeats the clef, key or time. A time change draws the new signature
(for example `6/8`) without redrawing the clef. The extra header width is
reserved only on the measures that carry one of those symbols, so systems
without a change keep the full width for notes.

Note groups now keep a primary beam across the whole group and draw each
shorter beam level only over the notes that need it. A 16th-note run that
ends at an eighth note no longer carries its second beam over the eighth,
and an isolated 16th gets a short stub instead of a full-group beam.
Down-stem groups stack secondary beams away from the noteheads.

The Notation Editor's bottom bar now has **Play, Pause and Stop**.
Play loads `ms-basic` on the first gesture, resumes the `AudioContext`,
and starts `SoundEngine.play()`; Pause calls `SoundEngine.pause()`;
Stop calls `SoundEngine.stop()` and clears the cursor. The playback
cursor is an SVG line appended to the rendered score. A `note-on`
event's `eventId` is matched to the renderer's `sourceMap`, so the line
moves from note to note as the Sound Engine clock advances. Pausing
leaves the line where it stopped and re-rendering the score restores it.

`R2SoundFontLoader` now binds the browser `fetch` through a wrapper.
Passing `fetch` as a method value made the browser throw
`Illegal invocation` before the request left the page.

Production pages load `notation-engine-public.js?v=7893653197f2`,
`notation-editor.js?v=4f2d8ca08bb3`,
`writer-notation-workspace.js?v=ffc52df6d164`,
`writer-notation-workspace.css?v=412d032b09c4`, and
`sound-engine.js?v=af88e12a21ef`.

Verification: `npm run verify` passes **169/169** tests; Writer workspace
passes **19/19**. Browser checks: seven 4/4 bars wrap as four plus three;
Play
reaches "Playing through the Sound Engine" with the red cursor visible;
Pause holds the cursor and shows "Playback paused"; Stop hides the cursor
and shows "Playback stopped".


## 2026-12-06 — Editor sound preload and visible cursors

The Notation Editor now starts the `ms-basic` SoundFont load 1.2 s after a score with notes is rendered, so Play starts immediately on a warm page. The preload is skipped when `navigator.connection.saveData` is true. `loadSound()` returns one shared promise: a Play pressed while the bank is still downloading waits for that load instead of returning `false`, and Play stays enabled with `aria-busy="true"` while it waits.

`handleTransport("play")` creates and resumes the `AudioContext` inside the click gesture, before awaiting the 51 MB bank.

The browser Sound Engine backend now connects the synthesizer to `context.destination` after the worklet is ready. Without that call the cursor moved in silence; an isolated Chromium probe measured a time-domain peak of **0.01685** for one scheduled C4. `playScore()` no longer awaits `resume()` without a bound; if the context stays suspended, the bottom bar says audio is blocked and asks for a second Play, while the cursor still advances.

The score surface now renders one A4 sheet per Engine page: `renderScore()` runs with an 80 x 113.1429 page (210:297), and each `layout.pages` entry is rendered by `renderPageSvg()`. A 40-measure Chromium run produced **2 pages**, each **880 x 1244 px** (ratio **1.4133**, the 1 px border accounts for the difference from 1.4142) with viewBox `0 0 80 113.1429`; the second sheet begins where the first fills.

Two cursors now use the renderer source map:

- a red playback line follows each `note-on`;
- a blue edit line marks the selected `[data-source-id]` event while playback is stopped.

Both read the source entry's `pageIndex`, so a multi-page score draws the line on the correct page.

Measured in Chromium: `editCursor=true` after clicking a rendered note; `cursor=true` with status "Playing through the Sound Engine." during Play; and the preloaded status "MuseScore MS Basic loaded. Press Play to start playback." before the click.

Production pages load `notation-editor.js?v=4f2d8ca08bb3`, `writer-notation-workspace.js?v=ac6cb6bf307b`, `writer-notation-workspace.css?v=a202cffbb9b4`, and `sound-engine.js?v=af88e12a21ef`. The public Engine bundle is `notation-engine-public.js?v=7893653197f2`; it carries the MIDI program/bank/channel fields and the per-note channel used by the Sound Engine routing tests.

Verification: Notation Engine `npm run verify` **169/169**; Writer workspace **19/19**.

## 2026-12-06 — MIDI program, bank and channel reach the score

`midiToScore()` now reads the program and bank in force at the first note of
each program group and stores `midiProgram`, `midiBank` and `midiChannel` on
the generated `Instrument`. A drum group stores channel 9. Previously only
the part name survived, so `Electric Guitar (clean)` fell back to the broad
`guitar` alias and sounded as program 24.

`PlaybackNote.channel` now comes from the instrument (percussion 9) instead of
a hard-coded 0/9, so a host that consumes the timeline directly sees the
file's channel. Sound Engine still routes parts to distinct channels because
a MIDI file may put several instruments on channel 0.

Measured: a MIDI note on channel 3 with program 30 and bank 2 produces an
instrument `{midiProgram: 30, midiBank: 2, midiChannel: 3}` and a timeline
note on channel 3.

Verification: Notation Engine **170/170**, Sound Engine **36/36**.

## 2026-12-06 — MIDI velocity, CC64 pedals and part mixer metadata

- `NoteEvent` and `ChordEvent` carry an optional `velocity` (0-1). `midiToScore()` converts the MIDI note velocity (1-127) into that field, so an imported MIDI file no longer loses its dynamics; `makeNote()`/`makeChord()` omit the field for MusicXML scores, leaving their snapshot output byte-identical.
- `midiToScore()` turns MIDI CC64 changes into `pedal` directions on the measure where each change starts. A value of 64 or more is `start`, a second start while the pedal is down is `change`, and a value below 64 is `stop`. The generated preview therefore draws the pedal bracket it plays.
- MusicXML `<midi-instrument><volume>` (0-100) and `<pan>` (-180 to 180) are normalized to `midiVolume` (0-1) and `midiPan` (-1 to 1) on `Instrument`. The Sound Engine maps them to CC7 and CC10.
- `PlaybackNote.velocityExplicit` marks a velocity that came from the file, so the Sound Engine uses it instead of a dynamic-mark default. A note without it keeps the existing dynamic/hairpin behaviour.

Measured: a MIDI note at velocity 40 becomes `40/127` in both the generated event and the playback note; CC64 at tick 0 and tick 1920 becomes `start` on measure 1 and `stop` on measure 2; MusicXML volume 80 / pan -90 becomes `0.8` / `-0.5`.

Verification: Notation Engine **173/173**, Sound Engine **41/41**, Writer workspace **19/19**.

## 2026-12-06 — MIDI pitch bend and modulation

- `MidiFile.pitchBends` now records every 14-bit pitch-wheel change (0-16383, centre 8192). The reader no longer skips status `0xE0`.
- `midiToScore()` carries pitch wheel and CC1 modulation as `ScoreDocument.performance` events. `performanceTicksPerQuarter` fixes their tick grid at 960; `buildPlaybackTimeline()` rescales them to the caller's `ticksPerQuarter`.
- Pitch bend is normalized to -1..1. Modulation stays 0..1. A percussion group contributes neither event.
- The order is deterministic: tick, then part ID, then event ID.

Measured: a raw MIDI track with a pitch wheel at tick 480 (file TPQ 480) produces `{tick: 960, kind: "pitch-bend", value: 0.9998779296875}` and `{tick: 960, kind: "modulation", value: 0.503937...}` on `midi-p0`; the default playback timeline reports the same ticks.

Verification: Notation Engine **174/174**, Sound Engine **42/42**, Writer workspace **19/19**.

## 2026-12-06 — MusicXML dynamics, lyric syllables and direction offsets

- **Dynamics now sound from their own position.** `buildPlaybackTimeline()` collects every `dynamic` direction in a measure across all staves of a part, sorts them by position, and applies the latest one at or before each note. The level carries into later measures until the next dynamic, and a note-attached `<dynamics>` mark overrides the direction for that note only. `PlaybackNote.velocityExplicit` is set when the file stated the level, so the Sound Engine does not replace it with a measure-level default.
- **The velocity table covers every dynamic the renderer draws** (`pppppp` through `ffffff`, `sf`, `sfp`, `sfpp`, `sff`, `fz`, `rf`, `rfz`, `sfz`, `sffz`, `fp`, `pf`, `n`, `z`), not only the levels that had a note-attached example.
- **Lyric syllables survive parsing and drawing.** `Lyric` now carries `syllabic` (`single`, `begin`, `middle`, `end`) and `extend` (`start`, `continue`, `stop`). The layout carries both to `LyricLayout`, and the SVG joins a `begin`/`middle` syllable with `-` and an open extender with `_`.
- **`<offset>` moves a direction or harmony.** The offset is read in divisions and added to the cursor before the direction/harmony is positioned; a negative result is clamped to the measure start.

Measured: a measure with `p` at 0 and `f` at 1/2 produces note-on velocities `[0.42, 0.42, 0.8, 0.8]`, and the next measure keeps `0.8`; a note carrying `pp` inside an `f` passage produces `0.32`. A `begin`/`end` lyric pair renders as `hel-` and `lo_`. With divisions 4, `<offset>2</offset>` on a direction and on a harmony moves both from 0 to `1/8`.

Verification: Notation Engine **179/179**, Sound Engine **45/45**, Writer workspace **20/20**. Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

## 2026-12-06 — Single tremolo playback in the Sound bundle

The Notation timeline is unchanged. The Sound Engine now expands a `tremolo` with `type: "single"` into repeated strokes at `ticksPerQuarter / 2^marks`, and the Web/Writer hosts load that bundle.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Double tremolo playback in the Sound bundle

The Notation timeline is unchanged. The Sound Engine now pairs `tremolo type="start"` with the following `type="stop"` event and alternates the two notes or chords at the start mark's stroke grid.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Glissando playback in the Sound bundle

The Notation timeline is unchanged. The Sound Engine now pairs single-note glissando start/stop events, sets the channel's pitch-bend range with RPN 0, glides over 16 steps, and restores both the bend and the two-semitone range at the stop position.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Nested repeats and navigation returns

- `measureSequence()` now keeps a stack of forward/backward repeat frames. An inner repeat resolves to its own start; when it is exhausted the outer frame resumes. Numbered endings use the active frame's pass, and the final pass survives the pop so a second ending still plays.
- A `fine` stops only after a da-capo/dal-segno return (or when no return exists), `to-coda` is ignored before the return and taken after it, and each return mark is taken once.
- The timeline therefore plays D.S. al Fine, D.S. al Coda, D.C. al Fine and nested repeats without the playback-limit guard being needed.

Measured: nested repeat pitches `60,62,64,62,64,65` twice; D.S. al Coda `60,62,64,65,67,62,64,65,69,71`.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Sound browser evidence for the Notation handoff

The Notation Engine unchanged public timeline was exercised through the production Sound bundle in HeadlessChrome 156: a one-whole-note score at 120 BPM ended at 2,006 ms with status `ended`, and the first audible sample followed `play()` by 178 ms after loading the 51,278,610-byte MS Basic bank in 1,939.2 ms. Cancellation returned the Sound Engine to `idle` at 25 ms.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Preset catalog for the Notation handoff

The Sound Engine now exposes the complete preset catalog of the loaded bank to its host: **311 presets**, **39 drum presets** and **16 banks** for MS Basic. This is a Sound-side API over the SoundFont, so the Notation public model and timeline are unchanged.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Plan audit: Notation has no open implementation gap

`Website/Notation/Notation Plan/NOTATION_ENGINE_PLAN.md` was re-read before this pass. Section 6 states that the bounded coverage notes are the remaining limits, not open implementation gaps. The source audit found no DOM access (`document`, `window`, `querySelector`, `HTMLElement`) and no `TODO`/`FIXME` markers in `src/`.

The code written this session is in the Sound Engine, because that is where the only remaining bounded gaps were: the complete preset catalog, the full GM percussion name set, and browser measurements. The Notation public model, layout and timeline are unchanged, and the Notation suite remains **179/179**. Details are in `Website/Sound/Sound Doc/DOC.md` and the Web/Writer Doc sections dated 2026-12-06.

## 2026-12-06 — More than one dal-segno return

`measureSequence()` now tracks taken navigation marks by `measure.id` and kind instead of a single `navigationJumped` flag. A score with two segno sections and two D.S. marks follows each mark once and then continues past it; the traversal still stops at the `maxMeasures` guard.

The new fixture `a1 segno → a2 → a3 D.S. a1 → b1 segno → b2 → b3 D.S. b1 → c1` plays indexes `[0,1,2,0,1,2,3,4,5,3,4,5,6]`, with no diagnostic. Covered in `test/playback.test.mjs`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**. Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.


## 2026-12-06 — Inferred drum keys no longer shift by one semitone

An unpitched MusicXML note with no `<midi-unpitched>` gets its GM key from its
written staff position (`drumKeyForPitch`). That function already returns a
0-based GM key (F4 = 36, C5 = 38, G5 = 42), but `noteToEvent` passed
`inferred - 1` to `midiPitchFromNumber`, which subtracts one again. Every
inferred drum therefore sounded one semitone low: the F4 kick played key 35,
the C5 snare played 37 (side stick), and the G5 closed hi-hat played 41 (low
floor tom). A file with an explicit `<midi-unpitched>` was unaffected because
that value really is 1-based and must be decremented.

The conversion is now `midiPitchFromNumber(inferred)`. The mapping test that
had recorded the shifted value (`41`) now expects the closed hi-hat at `42`,
and a new test reads F4, C5 and G5 without `<midi-unpitched>` and asserts
sounding pitches C2, D2, F#2 and timeline keys `[36, 38, 42]`.

Verification: Notation Engine **180/180**, Sound Engine **57/57**, Writer
workspace **20/20**. Production pages load
`notation-engine-public.js?v=4e4e0b550d94`.


## 2026-12-06 — Theme-coloured capsule playhead with a measure number

The playback cursor is now drawn from the Notation Engine, not as a host-side
SVG line. `computeCursorShape()` in `src/render/cursor.ts` builds a rounded
capsule around the current staff: the top is a half-circle, the sides run down
the staff, and the bottom tapers to a point. `cursorSvg()` is the string form
for hosts that render the cursor into a score fragment.

`RenderSourceEntry` now carries `measureNumber`, `staffTop` and
`staffBottom`, so the host can place the cursor around the real staff instead
of guessing four spaces above and below the note. The number sits above the
top staff line inside the capsule, matching the requested design.

The Notation Editor reads the page's `--accent` theme colour for both the
playback and edit cursors; the previous hard-coded red/blue lines are gone.

Verification: Notation Engine **183/183**, Sound Engine **57/57**, Writer
workspace **20/20**. Pages load
`notation-engine-public.js?v=406d93c08f40` and
`notation-editor.js?v=64c2cf422a9b`.


## 2026-12-06 — Drum voices beam separately, and the tempo stays on the page

Drum auto-beaming used to merge every percussion voice in a measure. A
quarter-note kick at a hi-hat's onset therefore joined the hi-hat's eighth-note
beam, and the kick shared the hi-hat's stem. That is not drum notation: each
voice carries its own beam and its own stem direction.

The auto-beam pass now keys percussion by voice as well as part, staff and
measure. A note shorter than an eighth note no longer keeps a longer note in
the beam, and a percussion group is four notes wide: eighth-note groups span
two beats, sixteenth-note groups span one beat. Notes at the same onset in the
same voice still share a stem; notes in different voices do not.

An initial tempo mark was drawn eight staff spaces above the first staff line.
With a four-unit page margin that put `♩ = 100` at `y = -2`, outside the page.
The first system now reserves six extra top units when its first measure has a
tempo, so the mark sits at the page's top margin and the staff begins below it.

Measured: a 16th-note hi-hat run renders as four beams of four notes, with the
kick on its own downward stems; the tempo symbol reports `y = 4` (the margin)
and the first staff `y = 10`. Notation Engine **184/184**. Pages load
`notation-engine-public.js?v=83dd2ff26e4a`.


## 2026-12-09 — MuseScore drum lanes, four-note grouping, and lower percussion tempo

The existing GM drum display table was checked against the local MuseScore-generated `drum-44-30.musicxml` fixture. The standard lanes remain F4 for bass drums, C5 for plain snare, G5 with an x head for closed hi-hat, B4 for toms, and D5 for the higher tom lane. Regression assertions now cover these positions, noteheads, and stem directions while preserving the 1-based MusicXML `<midi-unpitched>` conversion.

Percussion auto-beaming remains voice-separated. In simple 4/4 and 2/4 meters, continuous eighth-note and sixteenth-note runs use four-note groups, while quarter-note kick events do not join a separate hi-hat voice. Existing layout tests cover the requested red-marked grouping pattern.

The initial percussion metronome mark now sits one staff space lower than a pitched-score tempo mark. Pitched-score tempo placement remains unchanged at eight staff spaces above the staff. A focused layout test covers the percussion position.

Verification: `npm run verify` in `Website/Notation/Notation Engine/` passes after the source and generated Engine outputs are rebuilt. `git diff --check` is clean.


## 2026-12-09 — Grand-staff brace keeps its font proportions

The system brace was forced to a fixed 0.35-staff-space width. At grand-staff
height that squashed the Bravura brace horizontally until its curls collapsed
into a nearly straight vertical stroke, which is the thin mark that appeared
left of the staves.

`braceSvg()` now scales the glyph uniformly: `sx` follows the height scale
instead of a fixed width, and the brace is translated by its rendered width so
its right edge keeps the same gap from the staff. A two-staff system now draws
the brace 0.83 staff spaces wide instead of 0.35; the transform changed from
`scale(0.005 -0.012)` to `scale(0.012 -0.012)`.

`render.test.mjs` now asserts that the brace's horizontal and vertical scales
are equal, so a future fixed-width change fails instead of silently producing
a line. All 186 Engine tests pass. The published Web bundle is
`notation-engine-public.js?v=d6c451e9ae88`.


## 2026-12-09 — System edge barlines and a tempo mark that follows the top note

A system now closes its left and right edges with a full-height barline from
the top staff to the bottom staff, not only the per-staff barlines. This makes
the start and end of a grand-staff system read as one closed block.

The tempo mark was fixed at eight staff spaces above the top line for pitched
scores and seven for percussion. It now starts six (pitched) or five
(percussion) spaces above the staff, then moves up only when the measure's
highest note needs the room: `y = min(floor, topNoteY - 3 * lineSpacing)`. A
low-note measure keeps the lower mark; a high note lifts it. The initial system
adds top padding from that same calculation so the lifted mark stays inside
the page.

Measured: a pitched measure whose top note is C4 puts the tempo at
`staffTop - 6 * lineSpacing`; a C7 top note lifts it above that floor while
remaining at or below the page's top margin. The drum fixture's `= 30` moved
from `y = 11` to `y = 13` with `staffTop = 18`.

Tests: 187 Engine tests pass, including the new high/low tempo test and the
system-edge barline assertion. The published Web bundle is
`notation-engine-public.js?v=de96c2fcf960`.


## 2026-12-09 — Drum chords keep each instrument's notehead

A drum chord such as a hi-hat and a snare hit on the same beat was stored as a
plain chord with one event-level notehead. The hi-hat's `x` was therefore lost
when the two notes were merged, and the chord drew a normal black head at the
hi-hat's position. That is the missing cross in the current drum picture.

`ChordTone` now carries an optional `notehead`, `makeChord()` accepts
`toneNoteheads`, and the MusicXML chord merge keeps the notehead from each
tone. Layout chooses `noteheadGlyphFor()` per chord tone instead of once per
event, so a snare-and-hi-hat chord draws a black head on C5 and an x on G5.

Regression: the drum fixture's mixed chord now reports
`["noteheadBlack", "noteheadXBlack"]`; the other 187 Engine tests still pass.
The published Web bundle is `notation-engine-public.js?v=437106603709`.


## 2026-12-09 — MIDI drum note values follow the onset grid

A drum MIDI note often has a very short note-off (the sample is one-shot), so
reading the note-off literally turned a 16th-note hi-hat into a 32nd-note and
gave quarter kicks/snares extra flags. Those are the stray beams and diagonal
flags in the current drum preview.

Percussion conversion now keeps a real note-off value, but replaces a
note-off shorter than a 32nd with the drum's own onset grid (capped at a
quarter): a 16th hi-hat stays a 16th, while a quarter kick stays a quarter
instead of stretching to the next hit. The last hit uses the same grid rather
than a short note-off.

Measured on a MIDI groove with 16th hi-hats and quarter kick/snare: the
hi-hat voice is `[16,16,16,16]`, the kick and snare are `[4,4,4,4]`.
188 Engine tests pass. The published Web bundle is
`notation-engine-public.js?v=e805f3c8aee6`.


## 2026-12-09 — Pedal hi-hat is below the staff

GM 44 (Pedal Hi-Hat) was mapped to G5 with the hand-played hi-hats, so a
MIDI pedal "chick" disappeared into the hi-hat line. It is now D4, an x
notehead with a down stem in the space below the five-line staff, which is
the conventional drum-key position. D4 is also added to the written-position
preference table so a notation-only D4 infers GM 44.

The drum-staff check now covers the position: the pedal x sits below
`staff.y + staff.height` (189 Engine tests pass). The published Web bundle is
`notation-engine-public.js?v=5ba216a5be9b`.


## 2026-12-09 — one reader for Editor and Video

The Editor had its own `readMusicFile()` / `midiToScore()` branch while the
Video preview used `notation-file.js`. Both now call the same
`readNotationFile()` host path, so the accepted formats cannot drift between
the two surfaces: MusicXML, MXL, MuseScore XML, MSCZ, ABC, MEI and MIDI.

Neither the Notation Lab chooser nor the Editor rejects a file by extension;
the reader identifies the content. MIDI still becomes a generated notation preview, with the existing
warning. Browser coverage now opens every format through the Notation Lab →
Editor handoff and through the Video score input:

- Editor: MusicXML, MIDI, grand-staff MusicXML, ABC, MEI, MSCX, MXL, MSCZ
- Video: MusicXML, MIDI, ABC, MEI, MSCX, MXL, MSCZ

All of them render notes and pages; `test-notation-open-browser.mjs` and
`test-create-video-browser.mjs` are green. The Editor module key is
`notation-editor.js?v=a99cbc5a655e` and the Lab chooser is
`notation-lab.js?v=2c31be924205`.


## 2026-12-10 — drum annotations: beams, open hi-hat, duplicates, composer

The annotated drum reference showed four things to correct in the Engine's
MIDI-to-notation preview:

- The hi-hat groups carried a third beam. The MIDI file contains 32nd-note
  hits, so the reader now collapses percussion hits that fall inside the same
  16th grid cell before it chooses note values. A 32nd pair becomes one 16th
  hit, and a 16th hi-hat run beams with `beamCount: 2`.
- Open hi-hat (GM 46) shared GM 42's filled x, so an open hi-hat was
  indistinguishable from a closed one. GM 46 now draws the hollow x
  (`noteheadXHalf`) while GM 42 stays `noteheadXBlack`. The duplicate rule
  still treats both as the same G5 lane, so a simultaneous closed/open pair
  is one notehead.
- Notes repeated a few ticks apart produced two noteheads. Percussion hits
  within the same 16th grid cell are now one event; the two-hit regression
  (`startTick` 0 and 2) lays out as one event.
- The composer was dropped on the Video path because the adapter only read
  `options.composer`. `toCanonicalScore()` now falls back to the Writer
  document's own `composer`, so a MusicXML `<creator type="composer">` reaches
  the Video score; the browser parity check asserts
  `Composer / arranger` from `drum-44-30.musicxml`.

Engine: 193 tests pass (`npm run verify`). Browser:
`test-create-video-browser.mjs` and `test-notation-open-browser.mjs` are
green. The published bundle is `notation-engine-public.js?v=78fb99959898`;
the adapter key is `writer-score-adapter.js?v=4de609aa2589`, with the
dependent module keys re-derived.


## 2026-12-10 — Create sheet layouts: grand staff and treble + tab

The Create flow used to create one staff for every instrument and only warn
that the selected sheet layout was not modeled. `setupToScore()` now builds
the staff plan before it creates the score:

- **Piano · Grand staff** creates two five-line staves in one part: treble
  (G, line 2) and bass (F, line 4).
- **Piano · Single staff** creates one treble staff.
- **Guitar · Treble Clef + Tab Clef** creates two staves in one part: a
  five-line treble staff and a six-line TAB staff (`clef.sign = "TAB"`).
- **Guitar · Single staff** creates one treble staff.

The second staff is a clone of the first measure with its own measure, voice
and staff IDs, the same meter, key and tempo, and its own clef and line count.
The modern renderer's brace pass groups both staves of the one part, so the
piano and guitar pairs draw a single system brace without a separate group
entry. The editor status reports the real result, for example
`Created a 2-staff Piano score (grand staff (treble + bass)).`

The Lab's sheet choices now name the clefs: `Grand staff (Treble Clef + Bass
Clef)`, `Treble Clef + Tab Clef`, and `Single staff (Treble Clef)`.

Browser coverage in `test-notation-open-browser.mjs` drives the Create dialog
for piano grand staff, piano single staff, guitar treble + tab, and guitar
single staff. It reads the persisted score draft and asserts the staff count,
clef signs, line counts, and the brace. All four cases pass, together with the
existing open-file cases. The Lab key is `notation-lab.js?v=b2d583c31dd9` and
the Editor key is `notation-editor.js?v=7c675e18f512`.

## 2026-12-10 — Note spacing defines a measure's natural width

The layout used duration alone to size a measure (`minMeasureWidth + duration
× 8`), then normalized note positions inside whatever width the system gave
it. A measure with many short notes and a measure with one long note could
therefore start from the same natural width, and the dense measure was packed
until its noteheads touched.

`layoutScore()` now uses one spacing rule for both jobs:

- The minimum gap comes from the note type, in staff spaces:
  `1/128 = 2.2`, `1/64 = 2.4`, `1/32 = 2.6`, `1/16 = 2.8`, `1/8 = 3.0`,
  `1/4 = 3.2`, `1/2 = 3.6`, `whole = 4.0`. A dotted or otherwise unlisted
  interval takes the next longer type's value, so it is never tighter than
  the written note needs.
- `noteSpacing` (default `2.2`, settable through `LayoutOptions`) is a floor
  over that table, not a replacement for it.
- The gap weight is `max(minimumSpacingForDelta(delta), delta^0.6 × 8)` for a
  positive delta; a zero delta is the measure's left edge and contributes no
  gap.
- A measure's natural width is
  `minMeasureWidth + max(duration × 8, sum of gap weights)`.
- The same weights drive note positions, so the defined gap survives into the
  drawing pass instead of being an unrelated width estimate.

A four-bar run of sixteenth notes therefore starts from four 53.8-space
measures instead of four 17-space measures, so it becomes one bar per system
and each adjacent sixteenth sits about four staff spaces apart. Quarter-and-
longer measures keep their duration-based width; eighth-and-shorter measures
gain the table's floor, so they also stop packing noteheads together. The
four 4/4 packing tests and the 2/4 packing test still pass, and a new test
asserts that a sixteen-sixteenth measure is wider than a whole-note measure
and that adjacent sixteenth noteheads do not overlap.

`npm run verify` passes: typecheck, build, browser bundle, and 194 tests.
The published bundle key is `notation-engine-public.js?v=67b1672f8cad`.


## 2026-12-10 — continuous layout mode

`layoutScore(score, { layoutMode: "continuous" })` now lays every measure on one
scrolling system. The page width is the sum of the measures' natural widths
plus the margins, so the run is not squeezed into the 72-unit page line and no
page break is inserted. The default `"page"` mode is unchanged, so existing
layout/SVG output is byte-identical.

Verification: `npm run verify` passes **195/195** tests. A ten-measure 4/4 score
in continuous mode reports one page, one system, and all ten measure indexes on
that system. Production pages load `notation-engine-public.js?v=7feb401a06b0`.

## 2026-12-10 — complete articulation glyph family

The layout's articulation table now draws `detached-legato` as
`articTenutoStaccato*`, `spiccato` as `articStaccatissimo*`, `stress`,
`unstress` and `soft-accent` as their Bravura stress marks, and the jazz
`scoop`, `plop`, `doit` and `falloff` as the Bravura brass articulations.
Previously those MusicXML names reached layout but had no glyph and fell back
to plain text. Above/below forms are both mapped.

Verification: `npm run verify` passes **196/196** tests. The new layout test
asserts every name in the family resolves to a Bravura glyph.

## 2026-12-10 — MusicXML system and staff layout distances

`<defaults><system-layout>` and `<print><system-layout>` now supply
`system-distance` and `top-system-distance`; `<staff-layout>` supplies
`staff-distance`. The reader stores them as staff spaces in
`ScoreDocument.layout` and `Measure.spacing`, dividing the MusicXML tenths by
ten. A measure's `<print>` overrides the score default for that system.

`layoutScore()` applies them: the first staff line starts at
`top-system-distance` (clamped to the page margin), the gap between two
staves is `staff-distance`, and the gap between two systems is
`system-distance` measured from the previous bottom staff line to the next
top staff line. The engine's 4-space system bottom padding is accounted for
internally, so a file that states 130 tenths gets a real 13-space staff gap.
The Writer adapter round-trips both `layout` and `spacing`.

Verification: `npm run verify` passes **198/198** tests. New tests cover the
reader (defaults plus a measure-level `<print>`) and layout geometry
(top-system 20, staff gap 8, system gap 13).

## 2026-12-10 — MuseScore-parity audit and first two closures

The audit checked the engine against the MuseScore feature families rather than
only against the Plan's declared reader subset. The Plan's section 6 statement
("no open implementation gaps") means the declared subset is complete; it does
not mean full MuseScore parity.

Closed in this pass:

- **Continuous/continuous-view layout.** `layoutMode: "continuous"` puts every
  measure on one scrolling system and widens the page to the run's natural
  width.
- **Full MusicXML articulation family.** `detached-legato`, `spiccato`,
  `stress`, `unstress`, `soft-accent`, `scoop`, `plop`, `doit` and `falloff`
  now draw Bravura glyphs instead of falling back to text.

Still open, grouped by owner:

| Area | Still missing | Owner |
|---|---|---|
| Editing | range selection, copy/paste, delete, transpose, keyboard/MIDI note input, instrument change, palettes, mixer | Writer Engine |
| Layout | frames and spacers, hide-empty-staves, system dividers, vertical justification, part extraction, condensed scores | Notation Engine |
| Marks | harp pedals, further guitar spanners beyond the current technical set | Notation Engine |
| Playback | humanization, fermata timing, per-articulation timing | Notation/Sound boundary |
| MusicXML | `<instrument-change>`, `<appearance>`, `<harp-pedals>`, `<system-divider>`, non-navigation `<sound>` data | Notation Engine |
| MuseScore reader | spanners and metadata outside the current reader; one part still wraps all staves | Notation Engine |
| ABC reader | chords, voices, tuplets, broken rhythm and repeats are not fully represented | Notation Engine |
| MEI reader | spanner types the score model does not represent stay outside | Notation Engine |
| MIDI | generated notation preview only; no original spelling, voice numbering or beaming | Notation Engine |
| Editor UI | further toolbar controls; the `Page` / `Continuous` and swing controls are wired | Writer/Web host |

Verification: Notation Engine `npm run verify` passes **207/207**; Writer
workspace **20/20**; `test-notation-open-browser` and `test-music-lab-browser`
pass. The published browser bundle is
`notation-engine-public.js?v=7f1205ed6441`.


## 2026-12-10 — Editor view, fingering, chord diagrams, swing and guitar marks

The Editor Header now has `Page` and `Continuous` controls. The host passes the
selected mode to `renderScore({ layout: { layoutMode } })`, keeps one sheet for
continuous view and lets the score surface scroll sideways, and passes the same
value to `setNotation()` so the active button and the DOM state agree. The
default is `Page`, so the existing A4 display is unchanged.

`<technical><fingering>` is read into `NoteEvent.fingering` /
`ChordEvent.fingering` and drawn above the note as text marks.
`<technical>` also reads `bend` (with `bend-alter`), `hammer-on`, `pull-off`,
`vibrato`, `palm-mute`, `let-ring`, `harmonic` and `tap` into
`guitarTechniques`, drawn as short labels.

A `<harmony><frame>` becomes `ChordSymbol.frame`; the chord renderer draws the
fret grid, filled dots, open-string circles and first-fret number beside the
chord name.

A beam whose notes span two staves and has one `begin` and one `end` is drawn
as a single cross-staff beam. Two complete per-staff beams in the same measure
remain separate, so normal piano hands are not joined.

`buildPlaybackTimeline(score, { swing: { ratio, unit } })` delays off-beat
subdivisions and shortens them to the remaining pair. The Editor Settings
dialog offers Straight, eighth 2:1 and hard 3:1 swing; the Sound Engine
forwards the option to the Notation timeline.

Verification: Notation Engine **207/207**, Writer workspace **20/20**, Sound
Engine **67/67**. New tests cover the reader, layout marks, chord-frame SVG,
cross-staff beam grouping, swing ticks and the Sound Engine swing forwarding.
Production pages load `notation-engine-public.js?v=7f1205ed6441`,
`notation-editor.js?v=fff1a3938cc2`, `sound-engine.js?v=f958fa00e86a`,
`writer-notation-workspace.js?v=7095da3109ef`, and
`writer-score-adapter.js?v=d109f796f206`.


## 2026-12-10 — explicit accidentals, chord-frame placement and detail validation

MusicXML `<accidental>` is now read as an explicit display, not just inferred
from the pitch and key. `normal` forces a natural/sharp/flat that the key would
otherwise omit; `cautionary`, `editorial` and `parentheses` draw Bravura
parentheses around the accidental. The value is kept on `NoteEvent` and on
each `ChordTone` (through `toneAccidentalDisplays` in `makeChord`). The Writer
adapter round-trips the field.

A chord diagram whose `<harmony>` says `placement="below"` now starts below the
chord text baseline instead of growing up through the staff. Its horizontal
offset grows with the chord name, so a long symbol such as `Cmaj7/G` no longer
puts the frame on top of the text; the offset is clamped inside the page. The
frame group also carries `data-source-id`, matching the chord symbol.

`validateScore()` now reports malformed chord frames (`INVALID_CHORD_FRAME`),
empty or mis-placed chord symbols (`MISSING_CHORD_SYMBOL`,
`INVALID_CHORD_SYMBOL`), bad accidental displays, empty fingering strings and
unknown guitar techniques. It also catches duplicate chord-symbol IDs through
the existing global ID check.

Verification: Notation Engine **211/211**; Writer workspace **19/19**. The
published browser bundle is `notation-engine-public.js?v=7f1205ed6441`.

## 2026-12-10 — measure accidental state, stem direction and articulation playback

Accidental state now lives for one staff and one measure. Tones are ordered by
their onset across all voices before the state is applied, so a lower voice at
beat 1 cannot inherit an accidental from an upper voice at beat 4. A pitch is
compared with the key signature or the accidental already applied to that step
and octave in the same measure, so `C# C#` draws one sharp while `C# C#5`
draws two.
A later `C natural` draws the natural, and an explicit `accidentalDisplay`
still overrides the state. The map resets at every measure boundary.

Stem direction now follows the farthest note from the middle line instead of
the chord's average. A note exactly on the middle line points down, and a
chord whose outer notes are equally far from the middle line also points down.
An explicit `<stem>` and a voice-collision direction still win.

Playback reads articulations. `staccato` releases after half the written value,
`staccatissimo` after a quarter, `accent` raises velocity by 0.15 and `marcato`
by 0.25, clamped to 1. Articulation duration is applied after swing, so a
swung staccato keeps its shifted onset and short release.

Verification: Notation Engine **215/215**; Sound Engine **67/67**. The
published bundle is `notation-engine-public.js?v=7f1205ed6441`.

## 2026-12-06 — Source-map identities and editor measure hit targets

`EventLayout` and `MeasureLayout` now carry the model's `measureId`,
`staffId`, `voiceId` where available. `RenderSourceEntry` exposes those ids
together with `staffNumber`, `voiceNumber` and `measureIndex`, so an editor can
map a clicked SVG event back to the exact measure and voice without parsing
element ids.

`SvgOptions.measureHitTargets` adds a transparent `data-measure-hit` rectangle
per measure; the default is off, so existing SVG output is unchanged. The
Editor turns it on to support whole-bar selection.

Verification: Notation Engine **216/216**; the golden SVG hash is unchanged
and the layout hash was updated for the added identity fields.

## 2026-12-06 — Click position writes its pitch and percussion beams align

- **The staff position under the pointer is the written pitch.**
  `pitchAtStaffY(y, clef, staffTop, staffHeight, fifths)` is the inverse of
  `staffY` and returns the written pitch at a line or space, including the key
  signature's accidental. The Editor reads the vertical click ratio and passes
  that pitch into the inserted note, so a click on a treble, bass, alto or
  percussion staff writes the note the user pointed at instead of the fixed
  default pitch.
- **A percussion click writes its drum voice.** For a percussion part, the
  Editor asks `drumDisplayForPitch()` for the mapped display and copies its
  `notehead` and `stem`; a kick click writes F4 with a down stem, a snare click
  writes C5, and an above-staff hi-hat click writes G5 with an `x` head.
- **The measure hit target covers the note-entry area.** With
  `measureHitTargets`, each rectangle now extends 0.75 staff height above and
  below the staff and carries `data-staff-ratio-top`/`data-staff-ratio-height`.
  The workspace converts the pointer position back to a staff ratio, so clicks
  on ledger lines and above-staff cymbals still select the bar and map to the
  right pitch.
- **Horizontal entry picks the nearest free onset.** A click maps to the
  closest duration slot, then searches outward to the nearest free slot in the
  bar; it no longer falls back to the end of the voice when the exact slot is
  occupied.
- **Percussion beams are beat groups with one height.** Eighth notes on a
  percussion staff (or an `x` head on a treble staff) group by beat, so a 4/4
  bar is beamed `2 + 2 + 2 + 2` rather than unequal half-measure groups. Every
  beam group on one percussion staff/system uses the highest note in that
  staff/system as its baseline, so all group lines sit at the same height even
  when the groups contain different drums.

Verification: Notation Engine **218/218** tests pass; the browser Editor test
uses real CDP mouse clicks at the snare line, kick space and above-staff
hi-hat, and checks the written pitch, notehead and stem. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-11 — clef baseline follows its staff line

Pitched clef glyphs now use their declared `Clef.line` to place the glyph
baseline on the corresponding staff line. G2 is on the second line from the
bottom, F4 on the second line from the top, and C3 remains on the middle line.
Missing or invalid line values use the standard G2/F4/C3 defaults. Percussion,
TAB and no-clef symbol placement is unchanged; glyph identities and
pitch-to-staff mapping are unchanged.

The layout regression test checks exact baseline-to-line equality for G2, F4
and C3. Golden layout/SVG hashes were updated for the intentional geometry
change, and the published browser bundle was rebuilt.

Verification: `npm run verify` passes typecheck, build, browser bundle, and
**219/219** Notation Engine tests.

## 2026-12-06 — Note entry writes on click; Select highlights one bar

- **Note entry is a click-to-write mode.** Choosing a duration only sets the
  duration; clicking a staff position writes one note there. The click's
  vertical position becomes the pitch and its horizontal position becomes the
  nearest free onset. A click no longer selects the whole bar, so the mode
  does not show a bar-sized selection after every note.
- **Select is a whole-bar mode.** Clicking a bar selects the entire bar and
  does not write a note. Clicking an individual event still selects that event.
- **The selected-bar highlight is staff height.** `measureHitSvg` emits a
  transparent expanded `data-measure-hit` target for pointer capture and a
  separate staff-height `data-measure-highlight` rectangle for the visible
  selection. The workspace highlights the latter only when no individual
  event is selected, so the highlight no longer covers the expanded hit area.

Verification: Notation Engine **219/219**, Writer workspace **19/19**, and the
Web Editor browser flow checks that Select highlights one staff-height bar,
Note-entry clicks write notes without a bar highlight, and drum clicks keep
their pitch, notehead and stem. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Chord mode, and Note Entry / Select are exclusive

- **Only one primary mode is active.** Choosing Select releases Note Entry,
  and choosing Note Entry releases Select. A duration control is active only
  while Note Entry is the active mode, so Select never leaves a note-entry
  duration lit.
- **Note Entry advances.** After a note is written, the insertion position
  moves to the next duration slot. The status reports the next position, and
  the next click at the same staff position writes the following note.
  Clicking an existing note in Note Entry writes after it; it does not select
  the note (Select mode is for selection).
- **Chord mode** is the named companion mode. It is held together with Note
  Entry and keeps every following note at the current position, so a kick,
  snare or cymbal can be stacked as a chord. Choosing Select turns Chord mode
  off.

Verification: Notation Engine **219/219**, Writer workspace **19/19**, and the
Web Editor browser flow checks exclusive aria-pressed states, onset advance,
and two chord notes sharing one onset. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — MuseScore-like note entry, empty-measure rests, repeatable Add Bar

- **An empty measure now draws one whole-measure rest.** `layoutScore` emits a
  synthetic rest at the measure centre when every voice is empty and the
  measure is not a multi-measure rest. The rest uses `restWhole`, so a new bar
  no longer looks like a blank gap. A measure with any note is unchanged.
- **Note Entry has a visible insertion cursor.** The editor draws a blue
  `data-entry-cursor` line at the current onset on the active staff. It moves
  after each note, follows a staff click, and is absent in Select mode.
- **Keyboard entry follows the same cursor.** `A`-`G` write the chosen pitch,
  `1`-`7` choose 64th through whole (with `0` for a dotted quarter), `R`
  writes a rest, and `ArrowLeft` / `ArrowRight` move by the current duration.
  Chord mode keeps keyboard notes at the current onset.
- **Add Bar is repeatable and reveals its result.** The action selects the new
  final bar, places the cursor at its start, scrolls it into view, and is
  labelled "Add bar". It sits in the first toolbar group so a narrow viewport
  cannot hide it behind the toolbar's horizontal scroll. Repeated clicks
  append repeated bars.

Verification: Notation Engine **220/220** (including the new empty-measure
layout test), Writer workspace **19/19**, and the Web Editor browser flow
checks repeated Add Bar, keyboard entry (`C4`, `D4`), the visible cursor, and
ArrowRight movement. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Audit closure: exact fractions, reader safety, spans and contract docs

This pass closed the gaps the audit named against the Plan's Phase 1, 3, 4, 5,
6 and 8 claims.

- **Phase 1 — exact fractions.** `src/fraction.ts` normalizes and computes
  with `BigInt`, then converts back only when both terms are safe integers.
  An unsafe term or an overflowing result throws `RangeError` instead of
  silently rounding. `isValidFraction()` uses the same safe-integer domain,
  and `compareFractions()` compares cross-products exactly.
- **Phase 1 — malformed scores.** `validateScore(unknown)` now guards the score,
  instruments, parts, staves, measures, voices, events and chord tones. `{}` and
  other truncated shapes return diagnostics (`INVALID_SCORE`, `EMPTY_SCORE`,
  `MISSING_ID`, …) instead of throwing. `deserializeScore("{}")` therefore
  returns diagnostics with no score.
- **Phase 3 — reader safety.** XML character references outside Unicode or in
  the surrogate range become U+FFFD with `XML_INVALID_ENTITY`; they no longer
  throw. MXL/MSCZ extraction is bounded by entry count and expanded bytes
  (`maxArchiveEntries`, `maxExpandedBytes`; defaults 1,000 / 50 MB) with
  `MXL_TOO_LARGE` / `MSCZ_TOO_LARGE`. Direct `readMidiFile()` enforces
  `maxBytes`.
- **Phase 3 — reader correctness.** ABC validates `M:` (invalid meters fall back
  with `ABC_INVALID_METER`), resolves minor keys (`K:Dm` → -1), carries
  accidentals through the measure, emits tie stop roles, and keeps chord tones.
  MuseScore `<Tie>` now distinguishes start and stop. MIDI overlapping notes
  pair FIFO, `latestAt()` picks the latest same-tick event, and key/tempo
  changes split measures at their real tick.
- **Phase 4 — accessibility.** SVG event groups carry a semantic
  `aria-label`, `role="group"`, `aria-posinset`/`aria-setsize` and
  `data-reading-order`; the root declares `aria-roledescription="music score"`.
- **Phase 4 — playback contract.** `INTEGRATION_CONTRACT.md` now states the
  tick fields the timeline actually carries and leaves seconds conversion to
  the host.
- **Phase 5 — span geometry.** A tie/slur split across systems keeps each
  segment on its own system's staff row; the previous code reused the final
  endpoint's y on every segment. `test/layout.test.mjs` asserts every segment's
  y1/y2 against the note in its system.
- **Phase 6 — provenance and setup.** Bravura `SOURCE.json` names the generated
  `src/smufl/bravura-metadata.ts`, `NOTICE.txt` points at the retained
  `OFL.txt`, `hasGlyphOutline()` distinguishes a metadata name from drawable
  ink, and the Engine now commits `package-lock.json`. `release-check.mjs`
  checks the Sound dependency prerequisite before running.
- **Phase 8 — documentation reconciliation.** `RELEASE.md` and `DOC.md` state
  that the Video adapter gate is complete while the Web Create Video path uses
  the Engine browser bundle directly, so the two surfaces are not presented as
  contradictory claims.

Verification: `npm run verify` passes **228/228** Engine tests; `npm run
release:check` passes the 19 Writer tests and 13 Video tests. Production pages
load `notation-engine-public.js?v=d6f7511f1e30`.


## 2026-12-12 — MusicXML articulation placement preservation

MusicXML articulation-level `placement="above|below"` is now kept in the
canonical NoteEvent/ChordEvent as `articulationPlacements`, keyed by mark name.
This includes `<breath-mark>` and `<caesura>`. Chord aggregation merges marks and
explicit placement from each tone; layout honors explicit placement before its
usual default. Unspecified breath marks and caesuras still default above, and
other articulations still use the existing stem-side heuristic.

A reader→model→layout regression exercises below-placed breath mark and caesura
on separate chord tones and checks that an unspecified breath mark retains its
prior default. `FORMAT_SUPPORT.md` and `API.md` describe this supported subset.
Verification: `npm run verify` passes **230/230** Engine tests.


## 2026-12-12 — MusicXML ornament placement preservation

MusicXML ornament `placement="above|below"` is now carried in the canonical
NoteEvent/ChordEvent `ornamentPlacements` map for supported trill, turn (including
slashed turn), and mordent-family marks. Chord aggregation merges ornament names
and their placements; layout honors explicit placement while unplaced ornaments
retain the prior above-staff default. This is a notation interpretation fix;
score authoring and editing remain Writer Engine responsibilities.

A reader→model→layout regression checks below-placed mordent and trill merged
from chord tones, a below-placed slashed turn, and the unplaced default. The
MusicXML support matrix, public API docs, and audit Plan now state this behavior.
Verification: `npm run verify` passes **231/231** Engine tests; `npm run
release:check` passes **19/19** Writer and **13/13** Video tests.


## 2026-12-12 — MusicXML rest, dynamic, lyric and slur placement preservation

The parity audit found four placement/position fields that the reader accepted
in principle but the model or layout dropped. Each now has a reader→model→layout
regression:

- **Rest display position.** `RestEvent.displayPitch` carries MusicXML
  `<rest><display-step>`/`<display-octave>`. Layout places the rest at that
  staff position instead of always on the middle line. An invalid display
  pitch emits `INVALID_REST_DISPLAY_PITCH` and keeps the middle-line fallback.
- **Note-attached dynamic placement.** `DynamicMark.placement` keeps
  `<dynamics placement="above|below">`. Chord aggregation deduplicates by
  value and placement, and layout puts an above dynamic above the staff; an
  unplaced dynamic keeps the previous below-staff position.
- **Lyric placement.** `Lyric.placement` keeps `<lyric placement="above|below">`.
  An above lyric is laid out above the noteheads; an unplaced lyric keeps the
  previous below-staff default. Chord aggregation includes placement in its
  lyric identity.
- **Slur placement.** `Slur.placement` keeps `<slur placement="above|below">`.
  A below slur is laid out under the noteheads with a negative span height, so
  the SVG arc bulges downward; an unplaced slur keeps the previous above-staff
  arc. Span page growth now accounts for both signs of `height`.

The Web Writer adapter now round-trips the same fields: `toWriterDocument()`
keeps full lyric records and `dynamicMarks`, and `toCanonicalScore()` restores
lyric/dynamic placement, slur number/placement and rest display pitch. The
`test-create-video-browser` parity pass asserts that round-trip, so an imported
MusicXML keeps the notation it carried after passing through Writer.

### 2026-12-12 — glyph identity and glyph-variant audit

The glyph audit found five places where a valid MusicXML value reached the
layout but the wrong SMuFL glyph (or no glyph) was drawn:

- **Time signatures.** `timeSig${beats}` only exists for 0–9, so a 12/8 or
  16/16 meter drew no numerator/denominator. Layout now composes a multi-digit
  row from `timeSig0`–`timeSig9` and centres the shorter row. A file-stated
  `symbol="common"`/`"cut"` now draws `timeSigCommon`/`timeSigCutCommon`
  instead of a pair of 4s or 2s.
- **Noteheads.** Half and whole variants of `x`, `cross`, `diamond`,
  `triangle`, `inverted triangle`, `slash`, `square` and `circle-x` now use
  the matching white/hollow glyph (`noteheadXWhole`, `noteheadTriangleUpHalf`,
  `noteheadSlashWhiteWhole`, ...). Previously a half triangle was filled and a
  whole X used the black X.
- **TAB clef.** A four-line TAB staff draws `4stringTabClef`; a six-line staff
  keeps `6stringTabClef`. The clef is vertically centred for any line count.
- **Octave clefs.** `<clef-octave-change>` selects `gClef8vb`/`gClef8va`/
  `gClef15mb`/`gClef15ma`, `fClef8vb`/`fClef8va`/`fClef15mb`/`fClef15ma` and
  `cClef8vb`; a plain clef keeps the plain glyph. The same octave now moves
  the staff reference, so a sounding pitch is drawn in the written octave
  (guitar's G2 8vb maps sounding E2 to written E3). A pitch that already
  differs from its sounding pitch is written notation and is not shifted a
  second time. The guitar profile defaults to G2 8vb, and MuseScore reads its
  written `clefType` before `concertClefType` so the printed 8 is not lost.
- **Accidentals.** Pitch alterations ±3 now draw `accidentalTripleSharp`/
  `accidentalTripleFlat`. Below-staff breath marks and caesuras now have their
  glyphs in the below map.

The tests pin every new name: common/cut and 12/8/16/16 time signatures,
four-line TAB, octave clefs, half/whole notehead variants and triple
accidentals.

This continues the P0 semantic audit; score authoring and editing remain Writer
Engine responsibilities. `FORMAT_SUPPORT.md` and `API.md` state the supported
subset. Verification: `npm run verify` passes **252/252** Engine tests;
`test-create-video-browser` and `test-notation-open-browser` pass.

### 2026-12-13 — mapping accuracy audit (meter, noteheads, clefs, instruments)

The reader→layout→glyph audit found places where a valid file value reached
the model but the notation was silently generic. Each fix is pinned by a
reader or mapping test:

- **Additive meter.** `TimeSignature.beatsDisplay` keeps the numerator groups
  MusicXML writes as `3+2+2`. Layout compares the display in `sameTime()` and
  `irregularBeamPattern()` now groups beams by the stated groups instead of
  the engine's default pattern. A multi-digit or additive numerator still
  composes its glyph row from `timeSig0`–`timeSig9` and `timeSigPlus`.
- **Fermata and breath variants.** MusicXML `fermata` values `short`, `long`,
  `very-short` and `very-long` keep their own SMuFL glyph, and
  `breath-mark`/`caesura` values `comma`, `tick`, `upbow` and `salzedo` keep
  their own articulation glyph; `downbow` has no distinct SMuFL breath glyph
  and keeps the comma. Chord aggregation keeps the
  first-seen placement, so a placement is never flipped by a later tone.
- **Noteheads.** `harmonic` now draws the diamond family; `arrow up`,
  `arrow down`, `circled` and `circled large` draw their own SMuFL variants;
  the seven MusicXML shape-note names (`do`, `re`, `mi`, `fa`, `fa up`, `so`,
  `la`, `ti`) draw the corresponding shape-note family. `x-open` keeps the
  hollow X the drum tests require.
- **Clefs.** A `none` clef no longer asks for a missing `none` glyph: layout
  emits no clef symbol and no `MISSING_GLYPH` diagnostic. MuseScore C-clefs
  keep their stated line, an absent octave is normalised to `undefined`, and
  the written `clefType` is preferred over `concertClefType`, with the latter
  used only when no written clef is present.
- **Instrument mapping.** Named and GM-program profiles now carry the
  written→sounding transposition and clef for bass/guitar/contrabass,
  piccolo, clarinet, the saxophone family (including bass sax), horn, trumpet
  and muted trumpet. Trombone, tuba, euphonium and timpani default to bass
  clef. Mapping never changes sounding pitch or playback; a profile's octave
  clef is a display convention and only affects the staff reference.
- **Unmeasured tremolo.** `<tremolo>0</tremolo>` is preserved as zero marks
  and draws `unmeasuredTremolo`; measured marks above five use the five-beam
  glyph instead of asking for a missing `tremolo6`–`tremolo8`.

Verification: `npm run verify` passes **248/248** Engine tests, including
`layout.test.mjs`, `mapping.test.mjs` and `read-musicxml.test.mjs`.
`FORMAT_SUPPORT.md` records the expanded subset.

### 2026-12-13 — real-score corpus audit (MuseScore 3/4, guitar, drums, rhythm)

A corpus of 30 real files was read, validated, laid out and rendered through
the built engine: 4 MuseScore drum scores, 6 guitar MusicXML scores, 8 MuseScore
3 Lieder `.mscx` scores, 2 MusicXML `.mxl` Lieder scores, 8 MuseScore 4 test
scores (polyrhythm, slurs, grace, beams, tempo lines, guitar bend, tablature,
rhythmic slashes), and 2 MuseScore 4 `.mscx` cases. The audit found reader
failures that synthetic fixtures did not expose; all are fixed and pinned by
`test/read-formats.test.mjs`.

- **Large real scores exceeded the XML defaults.** The parser limits are now
  20,000,000 characters and 1,000,000 elements, so a multi-megabyte Lieder file
  is read instead of rejected.
- **`durationType="measure"` had no length.** A measure rest is now the length
  of the measure that contains it, including a nested `3/4` or `6/8` time
  signature, rather than always one whole note. This removed false
  `MEASURE_OVERFLOW` and `DURATION_MISMATCH` diagnostics in Lieder files.
- **MuseScore 3/4 stores a time signature inside `<voice>`.** `TimeSig`,
  `KeySig` and `Clef` are now read from the first voice as well as directly
  under `<Measure>`, so a `3/2` section keeps its real measure length.
- **Direct measures can hold several voices.** `<track>` and `<tick>` are now
  honoured: tracks map to voice numbers, a stated tick is converted from the
  score's `Division`, and absolute ticks are made measure-relative. Drum
  scores no longer merge every voice into one overflowing voice.
- **`<duration>` is the authoritative timing value.** MuseScore writes a
  written `durationType` (half) with a shorter `<duration>` (1/4) for tremolo
  and irregular notes. The reader keeps the written glyph but uses the stated
  duration for the cursor and playback; `durationStated` tells validation that
  the difference is intentional.
- **Grace variants.** `acciaccatura`, `appoggiatura`, `grace16after` and
  `grace16before` are zero-duration events that do not advance the cursor.
  Previously they advanced it, which produced the remaining Lieder overflows.
- **MuseScore 4 tuplet markers.** `<Tuplet>…<endTuplet/>` is a marker around
  the following chords, not a wrapper. The reader applies the ratio until
  `endTuplet`, so polyrhythm files no longer overflow their measure.
- **Ties and slurs use MuseScore's id pairs.** `<Tie id="N">` and
  `<endSpanner id="N">` are matched, `<Slur type="start|stop" id="N">` is
  matched across voices and staves, and chord slurs are kept on the chord path.
  Layout searches the same voice first, then the same staff, then the part, so
  a cross-voice or cross-staff span is drawn instead of reported unmatched.
- **Grace notes are not voice overlaps.** Validation ignores a zero-duration
  grace event when checking that a voice's events do not overlap.
- **MusicXML `<dashes>` is a wedge continuation, not an unknown direction.**
  A `<direction-type><dashes>` no longer emits `UNSUPPORTED_DIRECTION`.

Measured result: all 30 files read, validate, lay out and render with no
reader or layout diagnostic. Before the pass the same corpus produced XML
limit failures, 383+ `MEASURE_OVERFLOW` diagnostics on one drum file, zero
voices on one Lieder file, and hundreds of false overflows on the Lieder set.

Verification: `npm run verify` passes **260/260** Engine tests, including the
new real-score regression cases for multi-voice tracks and measure-relative
ticks, nested time signatures, measure rests, grace variants, stated
durations, MuseScore 4 tuplet markers, cross-voice ties/slurs, chord slurs and
MusicXML dashes.

## 2026-12-13 — MuseScore chord marks, tempo and hairpins; beam groups

**Status:** Complete for the declared subset.

The corpus audit's next pass found MuseScore metadata that the reader never
looked at because it sits on `<Chord>` rather than `<Note>`, plus directions
that were never read at all. The SVG was still valid, so no diagnostic pointed
at the loss; the counts below come from laying out the 30-file corpus and
counting the resulting layout objects.

- **Chord-level lyrics and articulations.** MuseScore writes `<Lyrics>` and
  `<Articulation>` as children of `<Chord>`. The reader looked only at each
  `<Note>`, so a Lieder corpus that now produces **6,108 lyric syllables** and
  **2,504 articulation marks** produced none of those chord-level marks before.
  Both paths are read and merged, and a note-level mark still wins only when
  the source places it there.
- **Articulation subtype names.** MuseScore stores SMuFL names
  (`articStaccatoBelow`, `articMarcatoAbove`, `fermataAbove`, …), while the
  layout table is keyed by MusicXML names. The reader now normalises each
  subtype and keeps its `Above`/`Below` placement; combined marks split into
  their components (`articMarcatoStaccatoAbove` → `marcato` + `staccato`).
  Every articulation mark in the corpus now has a `glyphName`; before the pass
  a mapped name would have fallen through to a text label.
- **Dynamics and tempo.** `<Dynamic><subtype>mf</subtype>` becomes a dynamic
  direction at the current cursor and `<Tempo><tempo>` becomes the measure's
  tempo (the stored value is quarter notes per second, so it is multiplied by
  60). The corpus now lays out **3,215 dynamic symbols** and **255 tempo
  marks**, all with glyphs. A custom `other-dynamics` mark keeps its
  `<text>` (for example `espress.`) as a text direction.
- **Staff text, system text and rehearsal marks.** `<StaffText>`,
  `<SystemText>` and `<RehearsalMark>` become text and rehearsal directions at
  the current cursor, so the Lieder set keeps its `dolce`, `a tempo` and
  rehearsal labels instead of dropping them.
- **Hairpin spanners.** `<Spanner type="HairPin">` with `<next>`/`<prev>` is
  read as a crescendo or diminuendo; a line-less hairpin with `beginText`
  (MuseScore's text crescendo) becomes a text direction instead of a wedge.
- **Explicit beam groups stay separate.** MusicXML beam buckets were keyed by
  part, staff, voice, measure and beam number only, so two `begin…end` groups
  with the same beam number in one measure merged into one eight-note beam.
  The bucket now starts a new serial on `begin` and closes on `end`; a
  regression test asserts two four-note groups.
- **Unsupported marks are diagnostics, not generic ink.** A MusicXML
  articulation outside the bounded set reports `UNSUPPORTED_ARTICULATION` and
  is skipped; a notehead outside the mapped set reports `UNSUPPORTED_NOTEHEAD`
  instead of silently drawing a normal head. `down-bow` and `up-bow` joined
  the articulation table.
- **No event loss is tested, not assumed.** A new MusicXML test walks every
  source event id through `layoutScore()` and `renderSvg()` for simple, grand
  staff and drum fixtures.

Verification: `npm run verify` passes **267/267** Engine tests. The 30-file
corpus is **30/30 clean** for reader, validation and layout diagnostics, and
every source event reaches layout and SVG.

The rebuilt browser bundle is published as
`Website/Web/Web/notation-engine-public.js`; its `?v=` cache key is now
`edfe182104ca` in `notation-editor.html` and `create-video.html`.

## 2026-12-13 — TAB layout: centred fret numbers and rhythm below the staff

**Status:** Complete for the declared subset.

TAB was drawing its fret number as ordinary text on the string line, at the
same size as the score text, with no backing and no rhythm. The layout and SVG
passes now treat TAB as its own presentation:

- **Centred fret numbers with a white backing.** `FretTextLayout` carries the
  fret and its string y; the renderer draws a `tab-fret-bg` rectangle in white
  and the number at `font-size="1.6"` with an explicit baseline offset, so the
  text's visual centre is the string y instead of the baseline sitting on the
  line. The text is drawn after the rhythm stem, so the stem cannot cut through
  the number.
- **Tied frets in parentheses.** A tie stop (`tie.stop`) sets `tied: true` on
  the fret text, and the renderer draws `(3)` rather than `3`. The tie arc is
  suppressed when both ends are TAB, so the parentheses are the only tie mark.
  Chord tones are marked individually.
- **Rhythm below the staff.** TAB events get a down stem from the bottom staff
  line, flags when a single note is not beamed, and beam groups whose beam line
  sits below the staff. A TAB rest also moves below the staff. This replaces
  the previous `tablature !== true` suppression of stems, flags and dots.
- **Tests.** `layout.test.mjs` checks the fret y, the down stem from the staff
  bottom, the tied flag and the beam below the staff; `render.test.mjs` checks
  the white backing, the 1.6 font size, the `data-fret-center` string y, the
  rhythm stem, the `(3)` tie spelling and the absence of a TAB tie arc.

Verification: `npm run verify` passes **269/269** Engine tests. The rebuilt
browser bundle key is `edfe182104ca` in `notation-editor.html` and
`create-video.html`.

## 2026-12-14 — TAB tuning, capo and automatic string/fret

**Status:** Complete for guitar and bass parts.

A TAB staff can now carry the instrument's own string setup, and a part that
has no written string/fret gets one from its sounding pitch:

- **`Part.stringSetup`.** A `StringSetup` is `{ count, tuning, capo? }`, with
  `tuning` ordered low string first in sounding pitch. `makeStringSetup()`
  builds one; `validateScore()` reports `INVALID_STRING_SETUP` when the count,
  tuning length or capo is outside the model (1-24 strings, 0-24 capo).
- **Presets.** `GUITAR_STANDARD`, `GUITAR_DROP_D`, `GUITAR_SEVEN_STRING`,
  `BASS_FOUR_STRING` and `BASS_FIVE_STRING` cover the requested cases.
  `resolveStringSetup()` reads names such as `7-string`, `drop D` and
  `capo 2`, and falls back to the MIDI program (24-31 guitar, 32-39 bass).
- **MusicXML.** `<staff-details><staff-tuning>` becomes the tuning,
  `<staff-lines>` the count and `<capo>` the capo. If the first staff has no
  real tuning (for example a comment-only staff-details block), the first
  staff that does state one supplies the part. A TAB staff with no stated
  lines uses the setup's count.
- **MIDI and ABC.** A guitar/bass track gets its setup from the GM program or
  the track name; ABC reads `%%MIDI program`, `%%instrument`, `%%guitar` and a
  guitar/bass `V:` voice name. `finalizeStringFrets()` assigns a playable
  string and fret to every note and chord tone that has neither, choosing the
  lowest fret and a distinct string per chord tone. MIDI exposes the result
  and its diagnostics through `midiToScoreWithDiagnostics()`; `midiToScore()`
  keeps its `ScoreDocument` return.
- **Diagnostics.** `STRING_FRET_PITCH_MISMATCH` reports a file's string/fret
  that does not sound its written pitch (including capo), and
  `STRING_FRET_OUT_OF_RANGE` reports a string outside the tuning. The note is
  kept; a recovery never drops the measure.
- **A staff is as tall as its strings.** In TAB, `layoutScore()` uses
  `Part.stringSetup.count` when the staff has no explicit line count, so a
  seven-string part gets seven lines instead of the five-line default.
- **Transpose stays on its staff.** MusicXML `<transpose number="2">` no
  longer leaks onto staff 1, and a staff with no transpose is not given
  staff 1's transpose. The 30-file corpus caught this: the guitar TAB staff
  was being transposed twice, which made every string/fret look wrong.

Verification: `npm run verify` passes **280/280** Engine tests. The 30-file
corpus is **30/30 clean** for reader, validation and layout diagnostics. The
rebuilt browser bundle key is `3c90ce68a5bb` in `notation-editor.html` and
`create-video.html`.


## 2026-12-06 — Guitar techniques: model, drawing and playback marks

The guitar technique model is now complete for the requested set. A
`GuitarTechnique` is `{ kind, alter?, type?, number?, direction?, hand?,
placement?, text? }`; the kinds are `bend`, `hammer-on`, `pull-off`, `vibrato`,
`slide`, `palm-mute`, `let-ring`, `harmonic`, `dead-note`, `ghost-note`, `tap`
and `whammy-bar`.

- **MusicXML.** `<technical>` reads `hammer-on`, `pull-off`, `vibrato`, `slide`,
  `palm-mute`, `let-ring`, `harmonic`, `tap`, `dead-note`, `ghost-note`,
  `bend` and `whammy`/`whammy-bar`; `<notations><slide>` is accepted too. The
  `type`, `number`, `direction`, `hand` and `placement` attributes are kept,
  and `bend-alter` becomes `alter` in semitones. MuseScore guitar
  articulations (`hammeron`, `pulloff`, `palmMute`, `letRing`, `vibrato`,
  `harmonic`, `tap`, `deadNote`, `ghostNote`, `slide`) and `bend`/`whammy`
  map to the same kinds.
- **Dead and ghost notes.** A notehead `x` on a pitched note adds a
  `dead-note` mark; `<notehead parentheses="yes">` adds `ghost-note` and
  `noteheadParentheses: true`. Chord tones keep their own parentheses through
  `toneNoteheadParentheses` in `makeChord`.
- **Drawing.** Spans are laid out after the event loop: a hammer-on,
  pull-off or tap is an arc labelled `H`/`P`/`T`; a slide is a line labelled
  `sl.`; palm mute and let ring are dashed spans; vibrato is a wave. A bend or
  whammy bar is a curved arrow whose height follows `alter`, and its label
  includes the interval. A harmonic changes a normal notehead to the diamond
  head. Ghost noteheads get parentheses; TAB shows a ghost fret as `(5)` and a
  dead fret as `x`.
- **Playback.** `PlaybackTimeline.techniqueEvents` exposes every mark with its
  tick, end tick, string, fret, alter and span type. A chord emits one mark per
  tone. Sound Engine consumes them: a bend or whammy bar schedules a pitch-bend
  ramp, vibrato schedules CC1, dead/ghost/palm-muted notes change duration and
  velocity, let-ring extends the release, and a hammer-on/pull-off/slide/tap
  stop is softer than its start.

Verification: `npm run verify` passes **287/287** Engine tests, including
`test/guitar-techniques.test.mjs`; Sound Engine passes **71/71**, including
`test/guitar-techniques.test.mjs`. The published browser bundle is
`notation-engine-public.js?v=d8e031f56d18` in `notation-editor.html` and
`create-video.html`.

## 2026-12-06 — Guitar Pro readers: GP3/GP4/GP5 and GPX/GP

Guitar Pro files now enter the same canonical score path as the other
readers. `readGuitarPro()` handles the binary GP3/GP4/GP5 layouts and
`readGuitarProPackage()` handles the zipped GPX/GP `score.gpif` package;
`readMusicFile()` dispatches by the `FICHIER GUITAR PRO` header, by a
`.gpif` member, or by `.gp3`/`.gp4`/`.gp5`/`.gpx`/`.gp` extension. The
returned `format` is `gp3`, `gp4`, `gp5`, `gpx` or `gp`.

- **Binary layout.** The reader follows the public GP5 structure: 30-byte
  version field plus its length byte, score information, lyrics/page-setup blocks, tempo, key,
  64 playback channels, master bars, tracks, and per-track bars with one
  (pre-GP5) or two (GP5) voices. GP3 and GP4 use their shorter score-info
  and note layouts; the version is read from the header rather than guessed.
- **Score content.** Track name, string count, tuning, capo, MIDI channel and
  playback program, time/key changes, repeat starts and counts, double bars,
  dotted and tuplet beats, chords, ties, rests for empty beats, and the
  string/fret/dynamic of each note are mapped to the canonical model. TAB
  clefs use the track's string count; bass tracks use F4.
- **Guitar techniques.** The same `GuitarTechnique` model as MusicXML and
  MuseScore is produced: bend (with the GP quarter-tone value converted to
  semitones), hammer-on/pull-off/slide from the grace transition, slide,
  palm mute, vibrato, harmonic, trill, tremolo-bar whammy, dead note, ghost
  note and accents. A tie destination marks the previous note's tie start.
- **GPX/GP.** The `Content/score.gpif` XML is read by element name, so GP6
  and GP7 packages share one parser. Master bars, tracks, tunings, bars,
  voices, beats, notes and `Property` marks are mapped to the same model.
- **Bounds and recovery.** Bars, tracks, beats, bend points, notice lines,
  string lengths, archive entries and expanded bytes are bounded. Truncated
  or implausible input returns a stable diagnostic (`GP_TRUNCATED`,
  `GP_INTAKE_LIMIT`, `GPIF_MISSING`, `GPIF_ROOT_INVALID`, ...) and never
  throws. Alternate endings, chord diagrams, RSE/effects data, lyrics text
  and page layout are reported or omitted rather than silently guessed.
- **Licensing.** The implementation is written from public format
  descriptions. AlphaTab is MPL-2.0; its source was not copied into this
  engine, and the reader is not a wrapper around it.

Verification: `npm run verify` passes **293/293** Engine tests, including
`test/guitar-pro-reader.test.mjs` (GP5, GP4, GP3, GPX/GP, dispatch and
truncation). The published browser bundle is
`notation-engine-public.js?v=d8e031f56d18` in `notation-editor.html` and
`create-video.html`.

## 2026-12-06 — Time → cursor position mapping and repeat/D.S. jumps

`cursor.ts` now has a companion, `cursor-map.ts`. The shape stays a pure
drawing function; the new layer answers the host's real question: at this
tick or at this second, where is the playhead, on which page/system/staff,
and which measure occurrence is sounding?

- **Precomputed anchors.** `buildCursorMap(score, layout, timeline, options?)`
  emits one `CursorLocation` per measure start, laid-out event and measure
  end for the selected part/staff (default: first part, first staff). An
  anchor carries absolute `x`/`y`, `pageIndex`, `systemIndex`, `staffTop`,
  `staffBottom`, measure index/number, occurrence, tick range and measure
  progress. `options.voiceNumber` narrows the event anchors to one voice.
- **Lookup.** `cursorAtTick(map, tick)` binary-searches the anchors and
  interpolates `x`/`y` between neighbours; an exact anchor wins. A measure
  boundary resolves to the next measure's start, so a cursor never sticks on
  the previous barline. `cursorAtTime(map, seconds)` converts seconds to
  ticks through the timeline's tempo events first. `secondsToTick` and
  `tickToSeconds` are exported directly, with `timeToTick`/`tickToTime`
  aliases.
- **Jumps.** `PlaybackTimeline.jumps` and each entered
  `PlaybackMeasure.jump` name a repeat, D.C., D.S. or To Coda transition as
  `{ kind, fromMeasureIndex, toMeasureIndex, fromOccurrence, tick }`. The
  jump does not add time: the tick before and after is the same. The target
  measure's anchors carry the jump, so a cursor at the boundary reports
  `jump.kind` and the new occurrence instead of interpolating backwards.
- **Recovery.** A missing part, staff or layout returns
  `CURSOR_PART_NOT_FOUND`, `CURSOR_STAFF_NOT_FOUND`,
  `CURSOR_MEASURE_NOT_LAYOUT` or `CURSOR_STAFF_LAYOUT_MISSING` and an empty
  anchor list; it never throws.

Verification: `npm run verify` passes **306/306** Engine tests, including
`test/cursor-map.test.mjs` (event x/y, interpolation, tempo changes, later
systems, staff selection, repeat jump, D.S./To Coda jump and missing-part
recovery). The
published browser bundle is `notation-engine-public.js?v=d8e031f56d18`.

## 2026-12-06 — One guitar staff, five display modes

A single fretted `Staff` now carries `display?: StaffDisplay`, with values
`standard`, `tab`, `both`, `slash` and `numbered`. `LayoutOptions.staffDisplay`
overrides it for a preview without rewriting the score. A staff that already
uses a `TAB` clef with no explicit display keeps TAB behaviour, so existing
files are byte-identical.

- `standard` draws pitched noteheads and converts a TAB clef back to the
  part's pitched clef (treble, or bass for a part named bass).
- `tab` forces the TAB clef and uses the part's `stringSetup.count` for the
  lines; each fret number sits on its string.
- `both` keeps the standard noteheads and puts the fret numbers below the
  staff. It is one combined staff, not a second linked staff.
- `slash` uses the slash notehead family on the middle line and keeps the
  rhythm stems, flags and beams; pitch accidentals are suppressed.
- `numbered` writes a key-relative scale degree (1-7, with `#`/`b` when the
  written pitch differs from the key) and octave dots above or below it.

`StaffLayout.display` and `EventLayout.display` report the choice;
`EventLayout.fretTexts` carries TAB/combined numbers; `NoteheadLayout.text`
and `octaveDots` carry numbered notation. The SVG exposes
`data-display`, `class="tab-fret"` and `class="numbered-note"`. An unknown
value is reported as `INVALID_STAFF_DISPLAY` instead of falling through to a
different staff type.

Verification: `npm run verify` passes **306/306** Engine tests, including
`test/staff-display.test.mjs` for all five modes, the layout override, a TAB
clef converted to standard, and invalid-value validation. The published
browser bundle is `notation-engine-public.js?v=d8e031f56d18`.

## 2026-12-06 — MusicXML and MIDI score export

The engine had only canonical JSON serialization. Owner-directed work now adds
three public export surfaces beside it:

- `exportMusicXml(score, { divisions? }?)` writes deterministic MusicXML 4.0
  partwise: work metadata, creators/rights, layout distances, part groups,
  parts/staves, key/time/clef/tempo changes, staff tuning/capo, notes and
  rests, chords, voices, ties/slurs, lyrics, articulations, ornaments and wavy
  lines, dynamics, technical/guitar marks, chord symbols/frames, figured bass,
  barlines/repeats/endings, print breaks, multiple rests, octave shifts,
  pedals and navigation marks.
- `exportMidi(score, playbackOptions?)` writes a format-0 Standard MIDI File
  from `buildPlaybackTimeline()`, including tempo/time/key meta events,
  program/bank and volume/pan controllers, percussion on channel 10 and
  note-on/note-off pairs.
- `exportScore(score, "musicxml" | "midi" | "json", options?)` dispatches the
  three implemented formats. PDF/print remains future work; `renderScore()`
  already returns the SVG a print host can paginate.

The MusicXML read → write → read path is tested against the partwise,
grand-staff, timewise and drum fixtures. Tests compare semantic score content
(metadata, attributes, voices, events, articulations, ties/slurs, lyrics,
percussion display/sounding pitch) rather than regenerated IDs. A consistent
written/sounding interval becomes one `<transpose>`; mixed intervals are
reported as `MUSICXML_EXPORT_TRANSPOSE_MIXED` and are not guessed. Percussion
gets one `midi-instrument` per sounding GM key, so its display pitch, sounding
pitch and notehead survive. Performance automation is reported as
`MUSICXML_EXPORT_PERFORMANCE_OMITTED`.

MIDI export is read back with `readMidiFile()` and verified for note pitches,
ticks, tempo, time signature, key signature, program change, volume and pan.
A score with validation errors returns diagnostics and no text/bytes; the
writers never emit a malformed file.

**Plan mismatch recorded:** the current `NOTATION_ENGINE_PLAN.md` §8 audit
withdraws score-authoring/export workflows from the Notation Engine. This
export work is an explicit owner instruction for this session, so it is kept
as a data-service boundary: the engine validates and writes a supplied
`ScoreDocument`; it does not become an editor or composition workflow.

Verification: `npm run verify` passes **314/314** Engine tests, including the
new `test/export.test.mjs` (8 tests). The published browser bundle is
`notation-engine-public.js?v=c35368c1a9dd`; both Web pages were re-keyed.

## 2026-12-06 — Reader expansion: MuseScore parts/spanners, ABC voices/repeats, MIDI detail

The FORMAT_SUPPORT table's own "known losses" were audited and the reader gaps
closed where the score model has a destination.

**MuseScore (`readMuseScore`)**

- Staves are grouped by the file's `<Part>` elements instead of always
  becoming one part. Each Part keeps the staff ids it names, its
  `trackName`/Instrument name, MIDI program and channel. Staves not named by a
  Part get a fallback part, and a file with no `<Part>` metadata keeps the old
  one-part opening path.
- Repeat barlines (`start-repeat`, `end-repeat`, `end-start-repeat`, repeat
  count), volta endings, chord symbols (`<Harmony>`), figured bass, ornaments
  (including `trill` spanners), text-line spanners, and `BarLine` styles now
  reach `Measure.barlines`, `Measure.chordSymbols`, `Measure.figuredBass`,
  `NoteEvent.ornaments` and `Measure.directions`.
- Existing spanners remain: glissando, slur, tie id pairs, ottava, pedal and
  hairpin.

**ABC (`readAbc`)**

- The parser now reads `V:` sections, including fields after `V:` and voice
  fields (`M/L/K/Q`) inside the body. Each section becomes a `Voice` on the
  single staff, so two voices can sound in the same measure.
- Repeat barlines (`|:`, `:|`, `::`), alternate endings (`[1`, `[2`), quoted
  chord symbols (`"G"`) and broken rhythm (`>`, `<`) are represented. Chord
  tones (`[CEG]`), dotted lengths and ties keep their previous behaviour.
- Tuplets still read as ordinary notes with a diagnostic, and all voices share
  one staff clef/key because the model has no per-voice clef/key.

**MIDI (`midiToScoreWithDiagnostics`)**

- MIDI remains a generated preview by definition: MIDI has no spelling, voice,
  beam or layout information. The honest boundary is now explicit in
  `FORMAT_SUPPORT.md`.
- CC7 volume and CC10 pan at the first note reach the `Instrument`; track
  names, channel, program and bank were already preserved.
- An empty MIDI file reports `MIDI_EMPTY`; a preview truncated at
  `maxMeasures` reports `MIDI_PREVIEW_LIMIT_REACHED`. No informational
  diagnostic is emitted for an ordinary preview, so existing callers that
  expect an empty diagnostic list are unchanged.

Verification: `npm run verify` passes **319/319** Engine tests. New coverage is
in `test/read-formats.test.mjs`: MuseScore Part grouping, repeat/volta/chord
symbol/ornament reading, text-line/trill spanners, ABC voices/endings/chord
symbols/broken rhythm, and MIDI volume/pan and preview-limit diagnostics. The
published browser bundle is `notation-engine-public.js?v=327f0e13ed6a`.


## 2026-12-06 — Engraving quality: 30 measured fixtures

A fixed 30-fixture suite now defines "good enough" for the engraving pass. The
fixtures live in `test/engraving-quality.test.mjs`; each one builds a
`ScoreDocument`, runs `layoutScore()`, and asserts measurable geometry rather
than looking at a picture:

- **01–03 accidentals** — accidental columns have finite geometry and do not
  overlap each other; a three-accidental chord and a natural cancellation are
  covered.
- **04–12 collisions** — long lyrics, two lyric verses, below/above lyrics,
  dynamics, articulations, ornaments, chord symbols, figured bass and text
  directions are checked with text boxes for overlap.
- **13–17 slur/tie** — a slur has a positive arc, a longer slur grows it, a
  below slur has a negative arc; a tie has a non-zero arc and a longer tie is
  wider. Heights are length-dependent and capped at 3.6 staff spaces.
- **18–23 beams** — ascending, descending and level beams; the slope is capped
  at 1/3; sixteenth beams keep sloped secondary segments; a cross-staff beam
  is one beam whose `eventIds` span both staves, including a two-level
  sixteenth cross-staff beam.
- **24–28 spacing** — dense sixteenths keep at least two staff spaces between
  onsets; a long lyric widens the gap after its onset; a chord with many
  accidentals widens the gap; two voices at one onset are horizontally offset;
  a grand staff shares one system and one measure grid.
- **29–30 mixed** — lyrics, dynamics, accidentals and beams together, and a
  grand-staff chord with lyrics and a slur.

What changed in the engine:

- Lyrics and dynamics now use separate vertical bands (above and below the
  staff) instead of sharing fixed baselines. Chord symbols, figured bass, text
  directions, tempo and navigation were moved to their own bands as well.
- Measure spacing reserves local width at an onset for long lyrics, attached
  dynamics and multiple accidental columns, in addition to the rhythmic
  spacing minimum.
- Slur and tie heights scale with span length and endpoint pitch difference,
  with a 3.6-space cap and a negative sign for below slurs.
- Beams have a fitted, limited slope instead of a flat line. Secondary beam
  segments carry their own endpoints, and the renderer follows the slope.
- Cross-staff beaming remains one beam across both staves; the fixture checks
  the beam's `eventIds` belong to staff 1 and staff 2.

Verification: `npm run verify` passes **349/349** Engine tests (30 new
engraving fixtures included). Published browser bundle:
`notation-engine-public.js?v=327f0e13ed6a`.


## 2026-12-06 — Engine-side transpose, hit-testing, history and chord diagrams

**Superseded by “Output, chord diagram, hit-test and transpose ownership” below.**

The feature audit checked the four open items against the Plan's ownership
rules. Chords diagrams and Writer commands already existed in separate pieces;
the missing engine-side contracts were added rather than duplicating UI work.

**Chord diagrams.** `ChordSymbol.frame` already carried the diagram through
layout (`ChordFrame` → `chordFrameSvg`) and MusicXML read/write. Added
`makeChordFrame()` and `chordFrameFromFrets()` so a host or Writer can build a
diagram from string/fret positions without hand-writing a `ChordFrame`
(`null` muted, `0` open, index 0 = string 1). Guitar Pro chord blocks are still
not decoded; that remains a reader limitation because the binary chord block
does not carry a reliable name in every version.

**Transpose.** Added `transposeScore(score, options)`: a pure score
transformation that moves written pitch, sounding pitch, key signatures and
simple chord-symbol roots/slash basses together. It supports chromatic
semitones, diatonic spelling, flat/sharp spelling, selected parts, percussion
skipping and optional clearing of fretted positions. It never mutates the
input; an unreadable chord symbol is reported as
`TRANSPOSE_CHORD_SYMBOL_SKIPPED`.

**Hit-testing.** Added `hitTest()`, `hitTestEvent()` and `hitTestMeasure()`.
They use `LayoutResult` geometry (notehead bbox, stem, rest box and measure
rect), returning stable `eventId`/`sourceId`, notehead index, measure and staff.
This is the Engine API Writer needs instead of relying only on the DOM's
`data-measure-hit` rectangles.

**Commands / undo.** This slice briefly added a `ScoreHistory` primitive and
`transposeCommand()` to the Engine. The ownership correction below removes
them: Writer owns command history, and the Engine keeps only the pure
`transposeScore()`.

**Decision.** Chord diagrams, the transpose data transform and hit-testing are
Engine API. Undo history, transpose invocation and selection are Writer API.
No parallel score model was introduced.

Verification: `npm run verify` passes **358/358** Engine tests. New coverage is
in `test/editing-api.test.mjs`: transpose pitch/key/chord-symbol/part/percussion
cases, hit-test note/stem/measure/tolerance/page cases, chord frame creation and
SVG output, and ScoreHistory undo/redo. Published browser bundle:
`notation-engine-public.js?v=327f0e13ed6a`.

## 2026-12-06 — real-score corpus: 26 files, read → layout → render → timeline

The corpus moved from an external, uncommitted set to
`Website/Notation/Notation Engine/test/corpus/`: **8 MuseScore `.mscx`**,
**8 MusicXML** (4 plain `.musicxml` plus 4 compressed `.mxl`) and **10 Guitar
Pro** files (GP3, GP4, GP5, GP6 BCFZ `.gpx`, GP7 and GP8 ZIP `.gp`). The sources
and licences are recorded in `test/corpus/README.md`; the MuseScore and
MusicXML files are OpenScore Lieder (CC0 1.0) and the Guitar Pro files are
alphaTab test data (MPL-2.0, fixture use only). `test/real-score-corpus.test.mjs`
runs every file through `readMusicFile → layoutScore → renderSvg →
buildPlaybackTimeline` and asserts no reader or layout error diagnostics, at
least one laid-out event, real SVG ink and a non-empty, finite playback
timeline.

What the corpus exposed and what was fixed:

- **GPIF is a reference document, not a track-local tree.** GP7/8 put
  `<Bars>`, `<Voices>`, `<Beats>`, `<Notes>` and `<Rhythms>` beside `<Score>`,
  and `<MasterBar><Bars>…</Bars>` maps each master bar to one bar id per track.
  The reader now resolves that graph and keeps the old track-local `<Bar>`
  fallback. Before this, a real GP7/8 package read as one empty measure.
- **Real GP6 `.gpx` is a BCFZ/BCFS container, not a ZIP.** Added bounded BCFZ
  decompression and the sector filesystem reader; `score.gpif` is extracted
  from the virtual filesystem. The expanded-byte cap is the same
  `maxExpandedBytes` limit used by ZIP containers.
- **Rhythm is `NoteValue` plus `AugmentationDot count` plus
  `PrimaryTuplet num/den`.** Reading only `<Duration>`/`<Dots>` lost dots and
  tuplets, which produced `MEASURE_OVERFLOW` on a real GP7 score (12 errors).
- **GPIF ties are `<Tie origin destination>` attributes**, not
  `<TieDestination>` properties; the destination flag now starts the tie.
- **GP4 files were being probed as one voice.** The voice-count probe is kept
  at the GP5 two-voice layout after the corpus showed GP4 is one voice; the
  earlier two-voice attempt truncated real GP4 files.

Verification: `npm run verify` passes **385/385** Engine tests, including
26/26 corpus files. Published browser bundle:
`notation-engine-public.js?v=9f0245e5d2c9`.

## 2026-12-06 — Guitar technique gallery: all 12 checked one by one

Every `GuitarTechniqueKind` was rendered as its own card in standard notation
and TAB, then inspected as an image contact sheet rather than only through
model assertions. The pass covered `bend`, `hammer-on`, `pull-off`, `vibrato`,
`slide`, `harmonic`, `palm-mute`, `let-ring`, `dead-note`, `ghost-note`, `tap`
and `whammy-bar`, including above/below placement and bend/whammy direction.

Defects found in the pictures and fixed:

- **Dead and ghost techniques did not shape a normal notehead.** A score that
  carried only `guitarTechniques: [{ kind: "dead-note" }]` still drew a black
  head; the X head appeared only when the file separately set
  `notehead: "x"`. The same was true for ghost parentheses. The layout now
  derives the X head and the parentheses from the technique when the note
  states no contradictory notehead. File-stated `notehead` values still win.
- **A single vibrato or tap mark was almost invisible.** The SMuFL vibrato
  segment is 0.476 staff spaces tall and the tapping glyph is 1.0; both were
  drawn at scale 1. They now use `MarkLayout.glyphScale` (2.4 for vibrato,
  1.6 for tapping), so a mark without a span is readable.
- **A TAB slide line was drawn inside the string line.** On a same-string
  slide, `y1` was the notehead's string line, so the line disappeared into the
  staff. TAB slides now sit 0.55 staff spaces above that string; standard
  notation still joins the two noteheads.
- **`GuitarTechnique.placement` was ignored.** Every mark and span was drawn
  above. `placement: "below"` now mirrors bend/whammy arrows, text marks,
  vibrato/tap glyphs, palm-mute/let-ring spans, hammer/pull/tap arcs and
  vibrato waves below the staff; the default stays byte-identical to before.
  `SpanLayout` carries the placement so the renderer can bend the arc the
  right way.
- **Span labels for palm mute and let ring were renderer-only defaults.**
  `SpanLayout.text` now carries `P.M.` and `let ring`, so host inspection and
  the SVG agree. A file's own `technique.text` still wins.
- **Bend and whammy arrows were short.** The arrow is now 2 staff spaces long
  instead of 1.2, which keeps the interval label clear of the notehead at score
  size.

Coverage added: `test/guitar-techniques-gallery.test.mjs` has one isolated
case per span kind, per single mark, dead/ghost in standard and TAB, above and
below placement, and full MusicXML/MuseScore name maps (all 12 names in each
reader). Visual checks used a 12-card standard/TAB contact sheet rendered with
headless Chromium.

Verification: `npm run verify` passes **402/402** Engine tests. Published
browser bundle: `notation-engine-public.js?v=77048e925397`.

## 2026-12-06 — Engraving geometry: spacing, collision, curves, beams

The engraving suite was rendered as a standard/TAB contact sheet and reviewed
case by case, then the confirmed geometry errors were fixed. The suite grew
from 30 to 35 fixtures.

- **Beamed stems overran their noteheads.** Every stem in a group used the
  group's global bottom (stem up) or top (stem down). In an ascending run the
  lower note's stem ran through every higher notehead; on a cross-staff beam
  an upper-staff stem reached the lower staff. Each stem now ends on its own
  notehead/chord edge. The beam line, slope (still clamped to 1/3), clearance
  and secondary-beam runs are unchanged.
- **Ties were always on the stem side.** A stem-up C4 tie bulged upward into
  the staff; it now carries `placement: "below"` and bulges away from the
  stem. A stem-down tie stays above. The renderer reads `SpanLayout.placement`
  for the generic slur/tie curve, so a split tie keeps its side.
- **Slur and tie endpoints sat on the notehead centres.** Both now start and
  end just outside the notehead edges (`noteheadHalfWidth`), so the curve is
  visibly attached to the head instead of passing through it.
- **Two voices at one onset still touched.** The old 0.85-space offset is
  narrower than Bravura's 1.18-space notehead. The offset is now 1.35 spaces,
  which clears the head and keeps the opposite stem directions.
- **Multiple articulations shared one position.** Staccato plus accent drew
  on the same baseline. Articulations now stack outward by 1.2 staff spaces
  on the chosen side; ornaments sit beyond the above articulations, and an
  above lyric is placed beyond an above ornament instead of inside its glyph
  band. A low note's above ornament also uses the staff top, not the notehead
  top, so it no longer lands inside the staff.
- **Curve data is inspectable.** Generic slur/tie SVG paths now carry
  `data-span="slur"` / `data-span="tie"` like the other span kinds.

New fixtures: `31` stems stop at their own heads, `32` tie side follows the
stem, `33` slur endpoints clear the heads, `34` articulation stacking, `35`
above lyric/ornament clearance. Fixture `22` now checks cross-staff stems;
fixture `27` requires the 1.35-space voice offset.

Verification: `npm run verify` passes **407/407** Engine tests. Published
browser bundle: `notation-engine-public.js?v=2eacada68cba`.

## 2026-12-06 — Cursor mapping through repeats, voltas and multiple voices

The cursor map was audited against a two-ending repeat (`1` then `2`) rather
than only a one-measure backward repeat.

- **A repeat with first/second endings maps every jump tick.** The traversal
  is `m1 · m2(ending 1) · m1 · m3(ending 2) · m4`. At tick 7680 the repeat
  jump returns to the first measure's first note with `occurrence: 2` and
  `jump.kind: "repeat"`; at tick 11520 the skipped first ending is not an
  anchor and the cursor is already on the second ending's first note.
  `cursorAtTick(7679)` stays on the first ending, so the boundary is a real
  jump rather than an interpolation backwards.
- **Duplicate ticks now choose the first voice.** Every anchor at a tick can
  contain one event per voice. The old binary search took the last anchor at
  that tick, which was the rightmost voice-2 event. `preferredAnchorAt()`
  selects the lowest voice number, and within that voice the rightmost event
  (main note after a grace), for both exact hits and interpolation endpoints.
  A two-voice fixture checks that the cursor is on voice 1 and its x/y.
- **The public anchor list is unchanged.** Duplicate measure-end/start/event
  anchors are still exposed; only lookup is normalised, so a host that
  inspects `CursorMap.anchors` or filters jump ticks keeps its data.

Verification: `npm run verify` passes **409/409** Engine tests at that point, including the
new repeat/volta and multi-voice cursor fixtures. Published browser bundle:
`notation-engine-public.js?v=e9e1fefae0f7`.

## 2026-12-06 — Output, chord diagram, hit-test and transpose ownership

The four items were checked against the Plan's Writer/Notation boundary. The
previous slice put a UI-free history primitive and a transpose command in the
Engine; that contradicted the boundary and is corrected here.

| Item | Owner | Contract |
| --- | --- | --- |
| PDF / PNG export | Writer/Web host | The host calls `renderPageSvg()` for each page, builds the Writer export plan, prints for PDF and rasterizes to PNG. Notation has no PDF/PNG writer. |
| Chord diagram | Notation (model/layout/SVG/hit) + Writer (entry UI) | `ChordFrame`, `chordFrameFromFrets()`, `LayoutResult.chordSymbols` and the SVG frame; Writer owns the chord-symbol editor. |
| Hit-testing | Notation (pure geometry) + Writer (selection) | `hitTest()`/`hitTestEvent()`/`hitTestChordSymbol()`/`hitTestMeasure()` return layout-space results; Writer decides what a click means. |
| Transpose | Notation (pure transform) + Writer (command/history/UI) | `transposeScore()` moves written/sounding pitch, key and chord symbols; `WriterHistory` and Writer's `transposeCommand(engine, options)` own undo/redo and invocation. |

What changed:

- `hitTest()` now tests chord symbols and their guitar frames. It returns
  `kind: "chord-symbol"`, the stable `sourceId`, `chordSymbol` and the owning
  measure/staff. `hitTestChordSymbol()` is the filter; `hitTestEvent()`
  deliberately excludes chord symbols so a note-selection caller does not
  receive one.
- `ScoreHistory` and `transposeCommand` were removed from Notation Engine and
  moved to `Website/Writer/Writer Engine/history.js` as `WriterHistory` and
  `transposeCommand(engine, options, label?)`.
- Writer Engine also gained `output.js`: `createExportPlan()` names PDF/PNG
  pages without touching the SVG, and `buildPrintDocument()` builds the
  printable document used for PDF. PNG rasterization stays in the browser
  host, because canvas is not an Engine dependency.
- Transpose remains the Engine's pure data transform and never mutates the
  source score; Writer supplies history and the toolbar.

Verification: Notation Engine **410/410** tests (chord-symbol hit included),
Writer history/output **5/5**. Published bundle key is updated with this pass.
