# Notation Engine — current reference

**Scope:** the Notation Engine is a standalone, pure TypeScript library. It
owns the canonical score model, readers, SMuFL/Bravura glyph layer, engraving,
layout, deterministic SVG, playback timeline, and the pure data services
(`transposeScore`, chord diagrams and hit-testing).

**Status:** Phases 0-6 and 9 of the Notation Plan are complete for this
declared scope. Phase 7 (Writer integration) and Phase 8 (Video integration)
are host integrations and live in their own Plans. The declared scope is
implemented and tested but not gap-free: Plan §6.2 lists the open or
approximated work, and Plan §8 is the open accuracy roadmap.

**Last verified:** 2026-12-27 — clean verification reports **965/965** tests
passed, 0 failures; the browser bundle was rebuilt from canonical TypeScript.
The release-test contract’s **959/959** value is retained as historical baseline
evidence only, not as the current result.

## Responsibilities and boundary

| The Engine owns | The host owns |
| --- | --- |
| Score model, validation, readers and writers | Editor UI, selection, commands and undo/redo |
| Bravura/SMuFL glyph metrics and engraving | Score entry and authoring workflow |
| Layout, pages, systems and deterministic SVG | PDF/PNG export, printing and rasterization |
| Playback timeline as data | Audio synthesis and scheduling (Sound Engine) |
| Pure transpose, chord diagram and hit-test data | What a click means and what an edit does (Writer/Web) |

Notation contains no DOM, audio, video, editor toolbar, network, PDF or PNG
code. Writer integration and Video integration are host work.

## Implemented surface

- **Score core:** exact fractions, pitch, written duration, canonical
  `ScoreDocument`, builders, validation diagnostics and deterministic
  serialization.
- **Readers:** MusicXML/MXL, MuseScore `.mscx/.mscz`, Guitar Pro 3-8, ABC,
  MEI and MIDI. `readScore()` accepts text or bytes and dispatches through the
  same bounded readers. Declared subsets, losses and intake limits are in
  [`FORMAT_SUPPORT.md`](FORMAT_SUPPORT.md).
- **Glyphs:** pinned Bravura 1.482, generated SMuFL metadata, glyph lookup,
  bbox/anchor/advance metrics, and `glyphSvg()`. A missing glyph is a
  diagnostic, never a silent fallback.
- **Engraving and layout:** page/system/measure/staff layout with real page
  heights and system breaks; clefs, keys, time signatures (including additive
  groups), noteheads, rests, stems, flags, beams, accidentals, dots, ties,
  slurs, articulations, ornaments, dynamics, lyrics, chord symbols/frames,
  figured bass, hairpins, repeat endings, navigation marks, pedals and octave
  shifts.
- **SVG:** `renderScore()`, `renderSvg()`, `renderLayoutSvg()` and
  `renderPageSvg()` produce deterministic SVG with stable `sourceId` values and
  a `RenderResult.sourceMap`.
- **Playback:** `buildPlaybackTimeline()` exposes ticks, ties, repeats,
  navigation, tempo/time/key changes, percussion identity and MIDI notes. Sound
  Engine consumes the timeline; the Engine schedules no audio.
- **Pure data services:** `transposeScore()`; `makeChordFrame()` /
  `chordFrameFromFrets()`; `hitTest()` / `hitTestEvent()` /
  `hitTestChordSymbol()` / `hitTestMeasure()`.
- **Interchange writers:** `exportMusicXml()`, `exportMidi()` and
  `exportScore()`. These are engine data writers, not PDF/PNG output.

## Verification

Run from `Website/Notation/Notation Engine/`:

```sh
 npm run verify        # typecheck + build + browser bundle + 959 tests
 npm run coverage      # full-suite line/branch/function coverage floors
 npm run perf          # standalone performance budgets
npm run release:check # Notation-only gate; does not write the browser bundle
```

The suite includes golden layout/SVG hashes, seeded property checks,
deterministic MusicXML mutation fuzzing, resource-limit tests, accessibility
checks, performance budgets, reader corpus tests, the source-vs-model oracle,
the semantic/glyph/format/diagnostics audits described in
[`AUDITS.md`](AUDITS.md), and the Writer-to-Notation round-trip adapter checks.

## Current limits

- MIDI has no written notation. `midiToScore()` generates a bounded preview;
  original spelling, voices, beaming and full score structure are not
  recovered. This is documented behavior, not an implementation gap.
- Guitar Pro RSE/effects data and some spanner types are not decoded. Chord
  diagrams, alternate endings and drum notation are read; the remaining losses
  are listed in [`FORMAT_SUPPORT.md`](FORMAT_SUPPORT.md).
- PDF/PNG export is a Writer/Web host workflow. Notation supplies page SVG
  only. Writer owns the export plan, print step and PNG rasterization.
- Editor history and transpose invocation are Writer-owned. Notation has no
  `ScoreHistory`, no transpose command and no editor undo stack.
  `exportScore()` remains a data dispatcher, not an export workflow; PDF/PNG
  export and any export UI are Writer/Web work.
- Accuracy beyond the declared scope is tracked in Plan §8. A green unit suite
  and deterministic SVG do not by themselves prove musical accuracy.

## Verified fixes

- **Visual oracle pass (2026-12-06).** A scratch alphaTab renderer was used to
  compare per-bar rests, ties, slurs, tuplets, stems and accidentals. Two engine
  defects were confirmed and fixed: a tie stop no longer auto-generates the
  accidental of the note it continues (an explicit cautionary accidental is
  still drawn), and Guitar Pro's reserved rest-only second voice is no longer
  engraved as a visible rest. Regression tests are
  `test/accidental-collision.test.mjs` and `test/guitarpro-counts.test.mjs`;
  corpus SVGs and the geometry baseline were regenerated. See
  [`Notation-Oracle-Visual-2026-12-06.md`](Notation-Oracle-Visual-2026-12-06.md).
- **Percussion stems and glyph distinctness (2026-12-06).** The hand/feet rule
  now decides every GM 35-87 stem: hands and aux stem up, the kick pair and
  pedal hi-hat stem down; the low-surdo pair keeps a down stem with a stated
  `stemReason`. `mapping-audit.test.mjs` checks the whole range, and the groove
  test checks separate voice beams and that no stem crosses another voice's
  notehead. Open and closed hi-hat now differ in ink as well as articulation:
  `x-open` draws a hollow x (`noteheadXHalf`) plus the `o`, and
  `glyph-distinctness.test.mjs` allows a shared rendered head only for a
  declared alias.
- **Guitar/TAB layout pass (2026-12-06).** Chord names sit centred above
  their diagrams with a 0.4-space ink gap; the slot is the wider of the name
  and the grid, so a long name cannot run into the next chord. Guitar Pro
  relative frets are converted to absolute frets, barres are read from GP4/GP5,
  and every dot is clamped inside its grid. TAB clefs scale from the staff
  height, time-signature digits are two staff spaces high and centred with a 0.15-space row gap on 4/5/6/7-string staves, rhythm
  stems are 3.5 staff spaces from the bottom line and the system reserves that
  space, and TAB augmentation dots sit beside the fret number. Pick direction,
  rasgueado, capo and tuning text are drawn; the review sheet is
  `test/fixtures/glyph-sheets/guitar-techniques.svg`. Geometry is pinned by
  `test/corpus/geometry-baseline.json` (`npm run corpus:geometry`) and the
  guitar corpus overlap guard. See
  [`Guitar-TAB-Layout.md`](Guitar-TAB-Layout.md).
- **Guitar techniques draw across the declared set (2026-12-06).** Wide
  vibrato uses a wider stroke; harmonic natural/artificial/pinch, slide
  in/out/legato, shift and bend release keep their labels. `<other-technical>`
  labels outside the drawn set emit `UNSUPPORTED_GUITAR_TECHNIQUE` instead of
  disappearing. `guitar-technique-coverage.test.mjs` renders every technique
  in standard and TAB, asserts the mark/span appears, and checks it clears the
  noteheads.
- **Chord diagrams clear text and combined barlines reach TAB (2026-12-06).**
  A chord frame and its symbol move above tempo/rehearsal/words text when the
  same measure carries them; `chord-text-collision.test.mjs` checks boxes for
  tempo, part name, lyrics and rehearsal marks. In `display="both"` the system
  and measure barlines now extend to the lowest TAB string instead of stopping
  at the five-line staff.
- **A band/orchestra corpus fixture joins the source oracle (2026-12-06).**
  `round3-band-orchestra.musicxml` is an original CC0 fixture with flute,
  clarinet, trumpet and cello, a tie, a slur, a triplet and treble/bass clefs.
  `round3-corpus-oracle.test.mjs` compares pitches, spellings, durations,
  key/time, clefs, ties, slurs and tuplets against `source-oracle.mjs`; the
  real-score corpus is now 32 files (10 MuseScore, 12 MusicXML, 10 Guitar Pro).

- **Reader losses are diagnosed (2026-12-06).** Unknown MuseScore spanners,
  articulations, ornaments and guitar techniques report a warning with the
  source id when the XML carries one; legacy MuseScore `staccato`, `accent`,
  `tenuto` and `marcato` subtypes now map to the drawn set. Guitar Pro 6+
  reports ignored RSE/effects/lyrics and a non-numeric property that is treated
  as enabled. MEI controls outside the model, ABC decorations/grace groups and
  mid-score `M:`/`K:` changes, and the generated MIDI preview each report a
  stable diagnostic. `test/reader-loss-diagnostics.test.mjs` covers the warning
  and clean-input paths.
- **The P0 accuracy benchmark exists (2026-12-06).**
  `test/p0-accuracy-benchmark.test.mjs` records input, expected geometry and
  observed result for fourteen cases: pitch placement, rhythmic values,
  accidentals, rests, chords, beams, ties/slurs, tuplets, dynamics, lyrics,
  repeats, multi-voice/staff, page breaks and TAB. See
  [`ACCURACY_BENCHMARK.md`](ACCURACY_BENCHMARK.md).
- **Engraving geometry is a deterministic harness (2026-12-06).** The
  engraving suite now has 41 fixtures, including wide and close notes,
  ledger-heavy extremes, dotted notes and rests, grace runs, cross-staff beams
  and tuplets. Dotted rests now draw their augmentation dot. The measured facts
  are recorded in [`ENGRAVING_GEOMETRY.md`](ENGRAVING_GEOMETRY.md).
- **Public data has one schema (2026-12-06).**
  `Notation Engine/schema/notation.schema.json` defines `ScoreDocument`,
  `LayoutResult` and `PlaybackTimeline` in one JSON Schema. The API table,
  `PUBLIC_SURFACE.md` (every export), and the release gate point at it.
- **Release gate is Notation-only (2026-12-06).** `npm run release:check` runs
  typecheck, build, public-surface generation and the Notation tests. It does
  not run `build:browser` (host-owned asset) or require Sound/Writer/Video;
  host contracts are opt-in with `NOTATION_RELEASE_HOST_CHECKS=1`.
- **Percussion playback uses the drum lane (2026-12-06).** A Writer/Notation
  Editor drum note carries only its written display pitch, so playback used to
  send that pitch as a MIDI key: snare C5 became 72 (Long Whistle), F4 became
  65 (High Timbale), and G5 became 79 (Open Cuica). `percussionKeyForNote()`
  now decides one GM drum key in this order: an explicit sounding pitch that
  differs from the written pitch (MusicXML `<midi-unpitched>`, MIDI, Guitar
  Pro, or the editor's own event), then the written position + notehead + stem
  in `drumKeyForPitch()`, and otherwise no sound plus
  `UNSUPPORTED_PERCUSSION_MAPPING`. The drawing lane table and the sounding
  GM key table are the same `DRUM_INSTRUMENTS` rows, so a picture cannot drift
  from its instrument. `playback.test.mjs` covers kick 36, snare 38, closed
  hi-hat 42, open hi-hat 46, pedal hi-hat 44, the toms, crash 49 and ride 51,
  and rejects 65/72/79. The Sound Engine's legacy Writer path uses the same
  resolver, and the editor now records the resolved key on the inserted event.
- **Instrument mapping and clef semantics (2026-12-06).** A clef's 8/15 sign
  is a sounding instruction, not a written-position shift. MusicXML now turns
  `<clef-octave-change>` into `soundingPitch` when the part has no
  `<transpose>`, so a guitar G2 8vb clef draws written C4 at the normal treble
  position while playback sounds C3. Key signatures ignore the 8/15 sign.
  A percussion clef's `<line>` places the glyph only; it no longer moves the
  GM drum lanes, and a percussion staff draws no key signature or accidentals.
  A real MIDI track name now wins over its GM program, so `Bass Clarinet` with
  program 71 gets the bass-clarinet transposition, `Cello` with program 0 gets
  bass clef, and `Piccolo` with program 73 gets +12. Added named profiles for
  bass/alto/contrabass flute, Eb/A/contrabass clarinet, C/D/Eb trumpet,
  cornet, flugelhorn, tenor horn, alto trombone, celesta, glockenspiel,
  xylophone and tubular bells, plus GM 8/9/13/14 chromatic-percussion
  overrides. MusicXML lower staves without a clef default to bass clef.
  `mapping.test.mjs` covers each rule; the four affected corpus hashes were
  regenerated after the rendered pages were checked.
- **MuseScore navigation, instrument changes and cross-staff beams
  (2026-12-06).** `<Marker>` labels (segno/coda/fine) and `<Jump>` text
  (D.C./D.S./To Coda/Fine) become `NavigationControl`s; D.S. and To Coda are
  resolved to the first segno/coda measure, so `buildPlaybackTimeline()` and
  the SVG navigations both use the score's own targets. `<InstrumentChange>`
  declarations become score instruments and measure changes, with a visible
  text direction and playback `instrumentChanges` / per-note `instrumentId`.
  `<staffMove>` moves an event to the target staff in a separate voice while
  carrying `beamVoice`, so the existing cross-staff beam pass joins the two
  staves without creating a `VOICE_OVERLAP`. `read-formats.test.mjs` covers
  each path and the MuseScore corpus still validates cleanly.
- **Guitar Pro drum notation, alternate endings and chord diagrams
  (2026-12-06).** A percussion track's note value is now read as a General
  MIDI kit key: `drumDisplayFor()` supplies the written pitch, notehead and
  stem, the sounding pitch stays the kit key, and the track gets no string
  setup. Master-bar alternate-ending bitmasks become start/stop repeat-ending
  barlines. GP3/4/5 chord blocks and GPIF `DiagramCollection` items become
  chord symbols with the same `ChordFrame` model MusicXML uses, so their
  diagrams draw through the existing chord-frame renderer. GPIF drum tracks
  are detected from the instrument reference, name or primary channel.
  `guitar-pro-reader.test.mjs` covers all three against the corpus files and a
  GPIF ending fixture.
- **ABC tuplets and per-voice clef/key (2026-12-06).** `(p:q:r` tuplets now
  carry their ratio into `writtenDuration.tuplet`, scale the onset advance and
  draw the engine's normal bracket/number; `p` alone uses the ABC default `q`.
  `V:` fields (`clef=treble|bass|alto|tenor|...`) and each voice's `K:` are
  read. Voices that keep the same clef, key and meter still share one staff;
  differing voices become separate staves of the part so each keeps its own
  clef and key. `read-formats.test.mjs` covers a triplet across a changing
  voice clef/key.
- **A floating-point tempo is rounded for display (2026-12-06).** A MuseScore
  tempo of `1.3333299999999999` becomes 79.9998 on the way to BPM, which used
  to print in full. The metronome mark now shows the rounded integer (`= 80`);
  playback still uses the file's exact tempo. `layout.test.mjs` covers it.
- **A single staff draws no brace (2026-12-06).** The brace used the part's
  total height as its only test, so one 6-line TAB staff (height 5) looked like
  a grand staff. A brace now requires at least two staves in the part; a
  two-staff piano still draws one. `render.test.mjs` covers both.
- **A TAB staff draws no key signature (2026-12-06).** The tablature display
  now suppresses the key block while still drawing the TAB clef and the time
  signature. `layout.test.mjs` uses a two-sharp key and asserts zero `key`
  symbols with the `time` symbols still present.
- **Parenthesized accidentals clear the notehead (2026-12-06).** The right
  parenthesis is 1.344 spaces from the accidental's origin, so the old 1.3-space
  accidental offset put its ink 0.044 spaces inside the notehead. Cautionary,
  editorial and `parentheses` accidentals now shift left by an extra 0.3 spaces,
  leaving a readable gap. `read-musicxml.test.mjs` checks the clearance.
- **Slur and tie endpoints reach the noteheads (2026-12-06).** A notehead's
  `x` is its glyph origin, not its centre, so subtracting half the glyph width
  pushed a slur's stop a notehead to the left. Both ends now use the glyph's
  real left/right `bBox` edges with a 0.12-space optical gap. The same
  correction applies to ties; `engraving-quality.test.mjs` checks the edges.
- **A secondary beam sits inside the stem (2026-12-06).** Multi-level beams
  were offset away from the noteheads, so the second beam of a dotted eighth
  plus sixteenth sat outside the stem tip. Secondary beams now move toward the
  noteheads; the sixteenth's stub also points back toward the dotted eighth.
  `layout.test.mjs` checks the stub side and `render.test.mjs` checks the
  vertical side.
- **Tuplets split per triplet and honor `bracket="no"` (2026-12-06).**
  Adjacent tuplets with the same ratio used to merge into one long bracket;
  each group is now cut after its own `actual` note count. MusicXML
  `<tuplet bracket="no">` is read into `writtenDuration.tuplet.bracket` and
  the renderer draws only the number, without bracket lines. `layout.test.mjs`,
  `render.test.mjs` and `read-formats.test.mjs` cover the split and no-bracket
  cases.
- **Multiple parts reserve a left gutter for their names (2026-12-06).**
  When a score has more than one part, the longest part name sets a left
  gutter; systems and measures start after it and the part label sits in the
  margin. The system width is reduced by the same gutter so the right margin
  is unchanged. `layout.test.mjs` checks the Voice/Piano case.
- **An initial tempo clears the header composer line (2026-12-06).** The
  first tempo's top padding now includes the header height, so the tempo sits
  below the composer/lyricist line instead of on top of it. A tempo direction
  also reserves its deeper text fallback. The golden layout/SVG hashes moved
  with the intentional vertical shift; `layout.test.mjs` checks tempo below
  composer.
- **Lyrics expand the space between staves (2026-12-06).** Staff spacing now
  includes below-staff lyric depth (all verses) and the above lyrics of the
  next staff. The staff's own height stays the staff-line height; the occupied
  height grows so the lower staff and the next system move down instead of
  colliding with the words. `layout.test.mjs` compares a lyric score with the
  same score without lyrics for below lyrics, and checks an above lyric on the
  lower staff clears the upper staff.
- **Every new system restates its clef and key (2026-12-06).** The layout
  width pass now reserves header space in each system's first measure, and the
  drawing pass emits the clef and key signature at every system start. A time
  signature is still restated only when it changes. `layout.test.mjs` covers a
  two-system score with a non-zero key and checks that the first measure is
  wider for the header.
- **MuseScore tremolo is presence-checked (2026-12-06).** A `.mscx`
  `<Chord>` gets `tremolo` only when its `<Tremolo>` child exists and carries
  an integer subtype 0-6. A missing `<Tremolo>` and a `<Tremolo>` without a
  subtype now stay untremoloed; `read-formats.test.mjs` covers both.

## Documents

- [Plan](../Notation%20Plan/NOTATION_ENGINE_PLAN.md)
- [API](API.md)
- [Architecture](ARCHITECTURE.md)
- [Integration contract](INTEGRATION_CONTRACT.md)
- [Format support](FORMAT_SUPPORT.md)
- [Diagnostic catalogue](DIAGNOSTICS.md)
- [Percussion mapping](MAPPING.md)
- [Audits](AUDITS.md)
- [Release](../Notation%20Engine/RELEASE.md)
- Full chronological work record:
  [`Website/Doc/Archive/Notation-Engine-Worklog-archive.md`](../../Doc/Archive/Notation-Engine-Worklog-archive.md)

The archived work log is provenance only. This page and the documents above are
the current reference.

## 2026-12-06 — Source oracle checks written spelling and percussion key

`test/source-oracle.mjs` now compares more than a pitch multiset. It reads the
written spelling (`step`, `alter`, `octave`) from MusicXML `<pitch>` and from
MuseScore `tpc`, then compares that sequence with the engine's written pitches.
Percussion is compared separately as a GM key multiset through
`soundingPitch`, so a drum staff is not silently skipped. Guitar Pro source
facts are stored in `test/corpus/expected.json`; no live alphaTab import is
used. The 22 MusicXML/MuseScore source-oracle files pass all five facts: pitch
multiset, written spelling,
percussion key, written duration by measure, and key/time sequence. The three
new fixtures are a MuseScore 4 ensemble archive (Flute, Clarinet, Guitar,
Cello with tpc spellings), and Finale/Sibelius/Dorico-convention MusicXML
files with guitar transposition and double accidentals.

## 2026-12-06 — Guitar Pro written pitch is one octave above sounding

A Guitar Pro track stores sounding pitches. The reader previously used that
number for both the written `pitch` and `soundingPitch`, so a guitar staff drew
an octave low. A pitched track now adds 12 semitones to the written pitch and
keeps the stored value as `soundingPitch`; a TAB track keeps its TAB clef, and
a pitched guitar/bass staff gets `G2 8vb` / `F4 8vb`. The model-to-layout and
format-fidelity audits check that the written pitch is exactly 12 semitones
above the sounding pitch, and the source oracle checks the same relation
against the display value.

## 2026-12-06 — Semantic, glyph, format, diagnostics and mapping audits

The Plan's §6.2 audit list is now partly closed by five test suites. They are
documented in [`AUDITS.md`](AUDITS.md): model-to-layout semantics, glyph/mark
coverage, reader format fidelity, the diagnostics catalogue, and the
percussion mapping. Each runs over the whole 32-file corpus, and the
diagnostics suite also regenerates and verifies
[`DIAGNOSTICS.md`](DIAGNOSTICS.md) against 128 emitted codes. Regenerate the
catalogue with `npm run diagnostics:update` after adding or removing a
diagnostic.

## 2026-12-06 — One drum lane per instrument

`DRUM_INSTRUMENTS` now gives every General MIDI percussion key its own lane: a
staff position, a notehead and a stem. Keys 35-81, GM2 effects 27-34 and GM2
auxiliary keys 82-87 are all covered. Four aliases share their target's lane:
36 -> 35 (kick), 40 -> 38 (snare), 57 -> 49 (crash) and 59 -> 51 (ride).

The kit block uses the PAS/Weinberg positions: kick F4, snare C5, side stick
C5 x, closed/open hi-hat G5, pedal hi-hat D4, ride F5, ride bell F5 diamond,
crash A5, high tom E5, hi-mid tom D5, low-mid tom B4, low tom A4, high floor
tom G4 and low floor tom E4. The six-tom split is a house convention: Wikipedia
calls percussion notation less standardized, and its six-tom example is a
possible legend. That picture uses F5, E5, D5, B4, A4 and G4; keeping the ride
on F5 and the kick on F4 leaves E5, D5, B4, A4, G4 and E4 for the six toms.

Auxiliary/Latin keys 60-85 use ledger lanes above the staff and distinct
noteheads, 86-87 use low ledger lanes, and GM2 effect keys 27-34 also use low
ledger lanes. A MusicXML `<unpitched>` note with `<midi-unpitched>` takes its
written pitch, notehead and stem from this table; the GM key stays the sounding
pitch. No non-kick instrument uses F4. `drumKeyForPitch` prefers an exact lane
match, then a GM1 fallback, so a written lane maps back to exactly one
instrument. `test/mapping-audit.test.mjs`
checks completeness, aliases, the kick lane, reverse mapping and lane
uniqueness; `MAPPING.md` is generated from the table.

The before/after sample was rendered with toms, ride/ride bell, crash/china/
splash, Latin and surdo keys and checked by eye before the corpus baseline was
regenerated. Only `guitarpro/percussion-all.gp5` changed in `expected.json`.

**Open hi-hat.** `x-open` is a semantic notehead, not a second x glyph:
`noteheadGlyphFor()` returns `noteheadXBlack` for a filled x head, and the
layout adds an `open-hi-hat` marker mapped to SMuFL `pictOpen` at 0.35 scale
above it; half-open and closed states use `pictHalfOpen1`,
`pictHalfOpen2` and `brassMuteClosed`.
MIDI import keeps `x-open` distinct from `x` in `percussionDisplayKey()`, so
closed and open hi-hat on the same onset stay separate. The before/after
sample (42, 46, 42, 46) was rendered and checked: before showed a double-x
head for open, after shows one x with a small o above.

**Drum render audit.** `test/drum-render-audit.test.mjs` renders GM 35-81 one
key at a time through MIDI channel 10: each key produces one notehead, every
distinct instrument has a different picture (43 signatures, four aliases
share their target), and every note that reaches a ledger line has one. A
16th-note groove with hi-hat, snare chord and kick in voice 2 produces four
beam groups of four events with two beams each; voice 1 stems stay up and the
voice 2 kick stems stay down. The contact sheets and groove were also rendered
and checked by eye.

**Percussion lane inference.** A percussion tone that arrives without a
notehead or stem resolves both from its sounding GM key first, then from
`src/mapping/drums.ts` through `drumDisplayForPitch()`: G5 → x up, C5 → normal
up, D4 → x down, F4 → normal down. A stated notehead or stem still wins, and
the chord event's notehead is never used for a tone. The same rule applies to
each chord tone, so a G5+C5 chord draws an x head and a normal head even when
the Writer sends only step and octave. A derived field emits
`PERC_FIELD_DERIVED`; a field with no stated value and no lane answer emits
`PERC_FIELD_MISSING` instead of being guessed. A malformed MusicXML
`<unpitched>` note is dropped with `MUSICXML_PERCUSSION_DROPPED_EVENT`.
`test/drum-render-audit.test.mjs` has a dedicated G5+C5 chord test that asserts exactly `G5:noteheadXBlack` and
`C5:noteheadBlack`. The width pass reads the same resolved
notehead, so spacing does not use the normal-head width for an x head.

## 2026-12-06 — Ledger lines sit on every line outside the staff

The ledger loop stepped two `lineSpacing` units and started one line too far
from the staff, so the first ledger line was missing. Above the staff it now
starts at `staffTop - lineSpacing` and steps by `lineSpacing`; below the staff
it starts at `staffTop + lines * lineSpacing` and steps by `lineSpacing`.
Treble C4 draws one line, A3 two, A5 one and C6 two, and a note in the space
just outside the staff still draws none. `test/ledger-lines.test.mjs` pins
those four counts and the no-line space case.

The change affects every score, not only drums. The sample page
(`C4`, `A3`, `A5`, `C6`) was rendered before and after and checked by eye, then
the golden layout/SVG hashes and all 32 corpus render hashes were regenerated.
Only hash fields moved; part, measure, event, page and system counts are
unchanged.

## 2026-12-06 — One frozen percussion mapping per instrument

`src/mapping/drums.ts` now has a canonical `DRUM_INSTRUMENTS` table. Every GM
percussion key 27-34, 35-81 and 82-87 is one row with an instrument name, one
staff step/octave, one notehead (`normal`, `x`, `x-open`, `diamond`,
`triangle`, `cross`, `circle-x` or `square`) and one stem. The
table and every row are frozen, and `DRUM_DISPLAY` is derived from the row
rather than maintained as a second table. A caller cannot change one
instrument's position, notehead or stem separately, and the derived display
cannot be edited either.

`MAPPING.md` lists all 61 instruments. Regenerate it with
`npm run mapping:update`; `test/mapping-audit.test.mjs` fails if the table,
the derived display or the document drifts.

## 2026-12-06 — Real-score corpus expected renders

`test/real-score-corpus.test.mjs` now checks all **32** corpus files against
`test/corpus/expected.json`, not just "it did not throw". Each entry records
the format, part/staff/measure/event counts, pages, systems, source-map size,
symbols, marks, lyrics, chord symbols, spans, beams, tuplets, playback notes,
ticks and tracks, diagnostic codes, and SHA-256 fingerprints of the combined
SVG plus every page SVG.

The test also renders every page separately and requires a finite page size,
at least one system, a `data-page` root, real path/text ink, and no `NaN`,
`undefined` or `Infinity`; every source-map position must be finite and on a
real page. The corpus currently splits into 10 MuseScore, 11 MusicXML and 10
Guitar Pro files, 32 in total, and every file has one expected entry.

`test/corpus-semantics.test.mjs` also checks the clefs, tie endpoints and
Guitar Pro bend values directly. Regenerate intentional changes with
`npm run corpus:update`; it runs that semantic gate before writing any hash,
then the rendered pages must still be reviewed before committing.

## 2026-12-06 — Part-group braces and an honest gap list

`<part-group>` with `<group-symbol>brace</group-symbol>` now draws the Bravura
`brace` glyph at the group's own top/bottom, with the font's proportions kept;
bracket and line groups keep their straight group stroke. A brace no longer
falls back to a vertical line. `render.test.mjs` checks the group path, its
bottom anchor, its left-of-anchor placement and its equal x/y scale.

Plan §6 was renamed from "no open implementation gaps" to
"Declared-scope coverage and open gaps". §6.1 lists the verified behaviors
(including the new part-group brace), and §6.2 names the open or approximated
work: the §8 accuracy roadmap, MuseScore condensing/spanners/kit data, Guitar
Pro RSE/effects/page-layout losses, ABC per-voice clef/key limits, MEI
unsupported spanners, MIDI generated-preview limits, MusicXML percussion/
tuning inference, the host-owned PDF writer and the unwired style-table knobs.
The top status and §9 now point at §6.2 instead of claiming zero gaps.

## 2026-12-14 — MuseScore staff default clef

A MuseScore staff without a first-measure `<Clef>` now starts from the
`<defaultClef>` on its Part's Staff metadata. If that element is absent the
staff starts in treble (G2), not the old staff-number rule that made every
staff from 2 upward a bass clef. This fixes piano right-hand staves in the
MuseScore corpus. Unknown values warn `MUSESCORE_UNSUPPORTED_DEFAULT_CLEF` and
fall back to treble.

The reader accepts `F`, `G`, `C4`, octave variants, `PERC` and `TAB`.
`read-formats.test.mjs` covers a valid F default, the absent-default treble
fallback and the unknown-value warning. `real-score-corpus.test.mjs` asserts
staff 2 is G2 across all eight MuseScore corpus files; seven expected page/SVG
hashes were regenerated after checking the new clefs.

## 2026-12-14 — Mid-measure clef changes

`MeasureAttributes` now keeps the clef at the measure start and a sorted
`clefChanges` list of `{ position, clef }` for changes after it. MusicXML reads
a clef from `<attributes>` at the current backup/forward cursor; MuseScore
reads a `<Clef>` inside a voice at that voice's cursor. A repeated clef is not
recorded. A voice-level MuseScore clef at a measure's end stays on that
measure; a measure-level clef at the exact end belongs to the next measure's
head.

Layout uses the clef at each event's position for noteheads, rests,
accidentals, stems, ledger lines and lyric extents. Each change draws its glyph
at its position, reserves width, and shifts notes at and after it. MusicXML
export writes the change at its tick, using `forward` when needed.

The corpus has 31 MusicXML and 28 MuseScore mid-measure clef changes; the
corpus test asserts both totals. Engine verification passes 658/658 tests.

## 2026-12-14 — Chord-tone ties across systems

A chord tie is keyed by a tone ID (`c1-1`), while `eventLayouts` is keyed by
the chord event ID (`c1`). The cross-system span split looked up the tone ID,
missed, and left the staff-relative y offsets undefined, so each segment kept
the original absolute y and the tie ran diagonally across the page.

The layout now builds `layoutBySourceId` after the final event layouts, mapping
both event IDs and every notehead source ID to its `EventLayout`. `splitSpans`
resolves source and target through that map and computes each system's staff
top independently. A chord tie or slur crossing a system break now draws one
horizontal segment per system at the correct notehead y. Engine verification
passes 658/658 tests.

## 2026-12-14 — Guitar Pro bend and whammy units

Guitar Pro 3/4/5 bend points are stored in 1/50-semitone units, but the
reader divided by 2. A 2-semitone bend (raw 100) therefore read as 50, making
the technique label 25 times too large. The conversion is now
`GP_BEND_UNITS_PER_SEMITONE = 50`, shared by note bends and beat whammy bars.
`guitarpro/bends.gp4` reads `[2, 2, 6]`, and a synthetic GP5 whammy block with
raw 100 reads `alter: 2`. Engine verification passes 658/658 tests; the corpus
SVG hash changed only because the bend label now shows semitones.

## 2026-12-14 — Part names on grand staves

Part names were drawn only when the score had more than one part, so a single
piano part showed no "Piano" label. When a label was drawn it sat at
`staffTop - 4.5 * lineSpacing`, above the top staff rather than in the middle
of the part's staff group. Names now show for multiple parts or any part with
more than one staff, and the label's y is the midpoint of the part's top and
bottom staff plus half a staff space for the text baseline. Empty names are
skipped. The name gutter still reserves the label's width, so a grand staff may
pack fewer measures per system. Engine verification passes 658/658 tests; corpus
hashes changed only from the moved label.

## 2026-12-14 — Chord diagram vertical stack

An above-staff chord frame used to start above the chord text instead of
sharing its baseline, and its height was not part of the system's top
padding. On a first system with no title the diagram was clipped at the page
edge; when a high note pushed the tempo up, the diagram and tempo overlapped.
`src/chord-frame.ts` now owns the frame spacing, width, height and top edge, so
layout, SVG rendering and hit-testing agree. The frame shares the chord text
baseline, the system reserves the frame or text top edge, and the chord stack
sits two staff spaces above the tempo. A high note moves both down together.
Engine verification passes 658/658 tests; the GP5/GPX chord corpus hashes moved
with the diagram and their metrics did not change.

## 2026-12-14 — TAB chord fret numbers

Every TAB fret number used a 1.6-space font and a 2.0-space white backing
whatever the string gap, so a chord on adjacent strings stacked backings and
digits on top of each other. Fret text is now measured as a set: the font
shrinks to `min(1.6, smallest string gap * 1.2)`, the backing is capped at the
string gap, and all backings are emitted before any fret text. A single TAB
note keeps the old 1.6 font; adjacent chord strings use 1.2 on a 1.0 backing.
Engine verification passes 658/658 tests; the Guitar Pro TAB corpus hashes
moved only with the smaller chord digits.

## 2026-12-14 — Multi-voice rest and note collision

Voice collision used a fixed 1.35-space offset. That clears a 1.18-space
notehead, but a whole notehead is 1.688 spaces wide, so a voice-2 rest could
sit inside a voice-1 whole chord. Percussion skipped the offset entirely, so a
rest and a drum note at the same onset shared the same x. Each voice's right
edge is now measured from the rest glyph, the widest notehead and any
augmentation dot; higher voices clear that edge by 0.17 spaces with the old
1.35-space minimum. Percussion drum noteheads stay on their x, while a rest
moves left in voice 1 or right in a higher voice. Engine verification passes
658/658 tests; the affected corpus hashes moved only with the rests.

## 2026-12-14 — Direction, segno and dynamic vertical clearance

Above directions sat at a fixed 7.8 staff spaces and segno/coda at 6.8 above
the staff, inside the title/composer band on a first system. Below directions
sat 4.2 spaces past the staff and could land on the next staff's clef and key.
`markExtentsByEntry` now measures each measure's above and below ink for
non-span directions, tempo, navigation and event dynamics; each system
reserves only the extent its own measures need. The first system clears the
header, and a below mark on an upper staff leaves the lower staff below it.
Some corpus page counts grow because those systems now have real room.
Engine verification passes 658/658 tests.

## 2026-12-14 — GM2 effect keys use staff lanes

GM2 keys 27-34 were drawn at C6-C7 and 82-85 at D6-G6, two to six ledger lines
above the staff. They are effect keys, not high toms, so they now use the
existing staff lanes by family: High Q/Belltree on A5, Slap on C5, Scratch
Push/Pull, Shaker, Jingle Bell and Castanets on B5, Sticks/Square Click/
Metronome Click on C5 with an x head, and Metronome Bell on F5 with an x head.
No GM2-only key is above B5. `drumKeyForPitch()` still prefers GM1 entries, so
a written A5 x infers crash 49, C5 x infers side stick 37, C5 normal infers
snare 38, B5 x infers tambourine 54 and F5 x infers ride 51. The GP5
percussion corpus first note moves from C6 to A5 with the same sounding key.
Engine verification passes 658/658 tests.

## 2026-12-14 — Same-position directions and navigation stack

A text direction and a dynamic direction at the same position used one
baseline, so the words and the dynamic glyph overprinted. Different navigation
kinds also shared one y, and a source that repeated the same segno drew it
three times. Directions at one position now stack by two staff spaces,
different navigation kinds by four (enough for a coda), and identical
navigation controls are drawn once. The extents table counts the same stacks,
so the system's top padding and staff entry height cover the moved marks.
Regression tests cover text plus dynamic, duplicate segno plus coda, header
clearance, lower-staff clearance, and corpus scans for mark-to-mark,
mark-to-header, mark-to-clef/key and mark-to-next-system overlaps.
Engine verification passes 658/658 tests.

## 2026-12-14 — Part-name line breaks become one spaced line

A MusicXML part name can contain a line break (`Singstimme` then `Voice`).
The engine draws one line of text, and an SVG text node drops the break, so
the name printed as `SingstimmeVoice`. `singleLineText()` in `src/text.ts`
now collapses whitespace runs, including line breaks, to one space. MusicXML
part names, MuseScore instrument/track names and MIDI track names use it when
read; layout applies it to the part-name gutter width and the drawn symbol.
A part named with a line break now draws `Singstimme Voice`. The two
Beethoven MusicXML corpus hashes move only with the inserted space. Engine
verification passes 658/658 tests.

## 2026-12-14 — One measure number per system

Measure numbers were pushed for every staff whose number was 1. In a
multi-part score every part has a staff 1, so the same number appeared above
each part, including the lower staves. Only the system's first staff entry now
draws the measure number, still only at a system's first measure and only
after the score's first measure. A grand staff's lower staff and every later
part no longer repeat it. A two-part, two-system test asserts exactly one
measure-number symbol above the top staff. Corpus symbol counts drop by the
repeated numbers. Engine verification passes 658/658 tests.

## 2026-12-14 — Corpus semantics checked before hashes

`test/corpus/expected.json` only stored counts and SVG/page hashes, so a wrong
clef, a tie away from its noteheads, or a mis-scaled bend could be blessed as
"expected" by the updater. `test/corpus-semantics.test.mjs` now checks the
musical facts directly, and `npm run corpus:update` runs it before writing a
hash, so the updater cannot bless a wrong picture:

- Every clef symbol must be the staff's effective clef at that measure and
  sit on the declared staff line; each system must draw its opening clef and
  every mid-measure change.
- Every tie span must join same-pitch noteheads, start and end on their edges
  when it is on their system, keep their heights, and use the stem-opposite
  side. Every non-TAB tie start must produce a span.
- `guitarpro/bends.gp4` must read `[2, 2, 6]` semitones, and the bend marks
  must carry those values and their source event IDs. `MarkLayout.sourceId`
  now names the owning event for a technique mark.

The visual review also caught `Singstimme Voice` touching the opening clef
after the line-break fix. The part-name gutter estimate is now 0.8 staff
spaces per character plus a 2-space gap; the measured width of that name is
13.55 spaces. Pages for the Beethoven, Beach and Bantock corpus files were
rendered and inspected before the 17 affected corpus entries were regenerated.
Engine verification passes 658/658 tests.


## 2026-12-06 — MuseScore tpc octave accounts for the alteration

`tpcToPitch()` in `src/read/musescore.ts` now computes
`octave = floor((midi - alter) / 12) - 1`. The tpc names the written pitch
while `<pitch>` carries the sounding MIDI number, so the alteration has to be
removed before the octave is taken. The old `floor(midi / 12) - 1` put every
altered note one octave out when the alteration crossed a C boundary:

- `Cb4` (`midi 59`, `tpc 7`) now reads `C4 flat`, octave 4, not `Cb3`.
- `B#3` (`midi 60`, `tpc 26`) now reads `B3 sharp`, octave 3, not `B#4`.

Playback uses the written pitch, so `buildPlaybackTimeline()` now emits 59 and
60 for those notes instead of 47 and 72. `exportMusicXml()` writes the same
corrected `<step>/<alter>/<octave>`.

`test/read-formats.test.mjs` pins both spellings, their playback MIDI numbers
and the exported MusicXML. Six of the eight MuseScore corpus files changed
(`beethoven-bitten`, `beethoven-die-liebe-des-naechsten`,
`beethoven-vom-tode`, `wolf-der-musikant`, `wolf-der-soldat-ii`,
`wolf-verschwiegene-liebe`); the other two had no altered note crossing a C
boundary. Their SVG/page hashes were regenerated with `npm run corpus:update`
after the semantic gate passed. Published bundle key:
`notation-engine-public.js?v=e676be13f0af`.

## 2026-12-06 — Source-vs-model oracle and Guitar Pro GPIF strings

`test/source-oracle.mjs` reads MusicXML and MuseScore files with a parser
independent of the Engine — `@xmldom/xmldom` for the XML and `fflate` for
`.mxl` — and compares four facts against `readMusicFile()`: measure count,
written-pitch multiset, written note duration per measure, and the effective
key/time sequence. The live comparison runs for the 22 MusicXML/MuseScore
files in `test/source-oracle.test.mjs`. The 10 Guitar Pro files are checked
against stored counts in `test/corpus/expected.json`; alphaTab is no longer a
dependency or a test import.

The oracle found a Guitar Pro 6/7/8 (`GPIF`) string-mapping defect. GPIF
`<String>` is 0-based from the lowest string, but the Engine's internal index
is 0-based from the highest; `gpifNote()` used the GPIF value directly.
`parseTuning()` also never read `<Property name="Tuning"><Pitches>`, so every
GPIF file fell back to standard tuning. `gpifNote()` now takes the track's
string count and uses `stringCount - 1 - stringValue`; `parseTuning()` reads
`<Pitches>` and reverses it into the Engine's high-to-low order;
`parseGpifTrack()` finds the `Property` named `Tuning`. Three corpus files
changed: `guitarpro/bach-prelude.gp`, `guitarpro/chords.gpx` and
`guitarpro/serenade.gp` (the last is D standard, so the old fallback shifted
every pitch by two semitones). Their hashes were regenerated with
`npm run corpus:update` after the semantic gate passed. Published bundle key:
`notation-engine-public.js?v=6aaf811f68fd`.


## 2026-12-06 — Percussion engraving round 2

This pass closed the remaining percussion-engraving gaps against the
Notation Plan. The work is inside `Website/Notation/` only; the published
`Website/Web/Web/notation-engine-public.js` bundle was deliberately not
rewritten, because that path is outside the requested scope.

### Lanes and conventions

- **Auxiliary lanes stay inside two ledger lines.** GM keys 60-85 now sit on
  B5-A5 or D6/C6, and 86-87 remain A3/G3. `DRUM_INSTRUMENTS` uses distinct
  noteheads (x, diamond, triangle, cross, circle-x, square, slash) so two
  instruments on the same line still differ. The old A6/B6/E6/F6/G6
  preferences were removed, because they put the aux/Latin families three
  ledger lines above the staff.
- **The convention is named, not guessed.** Keys 39, 41, 43, 45, 47, 48, 50,
  52, 54, 55, 56, 60-85, 86 and 87 carry `convention: "house"`. The source
  comment beside `GM_DRUM_ROWS` names SMuFL percussion noteheads, Gould,
  *Behind Bars* (percussion chapter), and common drum-notation legends.
  `Notation Doc/PERCUSSION_MAPPING.md` is generated by
  `npm run mapping:update` and repeats the canonical table with a
  `standard | house` column.
- **One lane per instrument.** `test/mapping-audit.test.mjs` fails if two
  non-alias instruments share `(step, octave, notehead)`. Only 36/40, 49/57
  and 51/59 are aliases. `test/drum-render-audit.test.mjs` checks every
  auxiliary key against the layout's own ledger-line count.

### Visual proof

- **A stored SVG snapshot covers GM 35-81 plus a 16th groove.**
  `test/fixtures/percussion-gm-35-81-and-groove.svg` is rendered from
  `test/percussion-fixture.mjs`; `test/percussion-engraving.test.mjs` compares
  the exact SVG and then asserts each lane, glyph, stem and ledger count. The
  groove has four beam groups, voice-1 hands stem up, voice-2 kicks stem down,
  and a snare/hat chord with `noteheadXBlack` + `noteheadBlack`.
- **The 16th groove is a real two-voice bar.** It is not a note list: the
  hands and feet are separate voices, so the beam builder cannot join them.

### MuseScore clefs

- **`<Instrument><clef staff="n">` is read.** A MuseScore part states the
  left-hand clef on its `Instrument`, not on the `Staff` metadata. The reader
  now maps that one-based `staff` index through the part's `Staff` ids, so
  `wolf-der-musikant` and `wolf-verschwiegene-liebe` draw the LH staff in bass
  clef. A malformed staff index or unsupported clef emits
  `MUSESCORE_UNSUPPORTED_INSTRUMENT_CLEF`; it is not swallowed.
  `test/musescore-clef-oracle.test.mjs` reads the source XML independently and
  compares every declared staff clef, not only the two named files.
- The mid-measure clef-change count for MuseScore corpus files drops 28 -> 26
  because the opening LH clef is no longer mistaken for a change. The
  semantic corpus test states the new number.

### Counts, grace notes and Guitar Pro

- **Source/model counts are compared independently.** The source oracle now
  also exposes `sourceMuseScoreStaffClefs()`. Existing oracle tests already
  compare measure count, pitch multiset and duration by measure for all
  MuseScore and MusicXML files. `test/corpus-grace-parity.test.mjs` pins the
  two files named in the audit (`beach-fairy-lullaby.mxl` and
  `wolf-der-schreckenberger.mxl`) and checks every model grace event reaches
  the playback timeline.
- **Grace notes always sound.** `GRACE_PLAYBACK_TICKS` (60) is the one rule:
  a mid-bar grace starts 60 ticks before its main note; at a bar or score
  start it starts at the main tick and keeps its 60-tick duration instead of
  being dropped. The layout still draws it at 0.7 scale to the left of the
  main note. The test covers both positions.
- **Guitar Pro counts are checked per file.** `test/guitarpro-counts.test.mjs`
  compares every `test/corpus/guitarpro/*` file's measure count and per-track
  attacks with `test/corpus/expected.json`, then checks playback did not
  invent notes. The stored facts came from the scratch alphaTab run; no test
  imports alphaTab.

### Guitar engraving

- **A below slur clears stems and beams.** Slur endpoints now use the lowest
  (or highest) of the noteheads and the event's stem, not the notehead alone.
  `test/slur-collision.test.mjs` samples the drawn quadratic in 101 points and
  rejects any point within 0.12 spaces of a beam or stem, or inside a notehead
  box, for both placements.
- **Standard + TAB keeps separate bands.** `display: "both"` now starts the
  TAB strings below the lowest standard notehead (`+1.2` spaces), not at a
  fixed `1.8` staff-spaces below the staff. A low ledger note moves the TAB
  down with it. Chord diagrams keep their reserved band above the staff.
  `test/guitar-combined-display.test.mjs` covers the two-tone chord, the low
  ledger note and the diagram.

### Debug and gallery tools

- **`npm run debug:dump -- <file> [--out <file>]`** writes JSON with the
  `renderScore()` source map (lane, notehead, stem and timeline MIDI note) and
  the playback timeline. `RenderSourceEntry` now carries those optional
  fields.
- **`npm run corpus:gallery [-- --out <dir>]`** renders all 32 corpus files
  into `gallery.json` plus one SVG per file. `test/debug-dump.test.mjs` runs
  both tools and checks the JSON contract and the 32-file set.

### Verification

`npm run typecheck`, `npm run build`, `npm test`, `npm run api:surface` and
`npm run corpus:update` pass; the suite is **836/836**. `npm run release:check`
runs those Notation checks without `build:browser`, so it does not write
`Website/Web/Web/notation-engine-public.js`. That host asset must be rebuilt by
the owner before a release that consumes the new `RenderSourceEntry` fields or
the changed percussion SVG.


## 2026-12-06 — Engraving hardening: beams, tuplets, marks and signatures

Each item below started as a failing assertion, not a visual hunch. The test
name is the proof; the code change is the minimum that makes it pass.

| Area | Defect found | Fix | Test |
| --- | --- | --- | --- |
| Beams | No guard tied a beam to its first/last stem or to one measure. | Layout already did both; the test now pins it. | `beam-barline.test.mjs` |
| Tuplets | A beamed tuplet bracket sat 2.5 spaces from the noteheads, inside an up-stem beam and across the stems. | The bracket also clears the beam's own top/bottom edge. | `tuplet-geometry.test.mjs` |
| Articulations | A `below` articulation forced onto a stem-down note crossed the stem. | The mark shifts horizontally by the overlap when its ink box meets the stem. | `articulation-placement.test.mjs` |
| Dynamics | Every level already sat below the staff and cleared lyrics and stems. | No change; the test pins all three rules. | `dynamic-placement.test.mjs` |
| Slurs | A slur's height came from its endpoints only and was capped at 3.6 spaces, so it ran through a higher intervening note. | The curve grows until every intervening notehead and stem is clear, above or below. | `slur-tie-geometry.test.mjs` |
| Clefs | A G2 clef on a one-line staff was placed one space above the only line. | The named line is clamped to the staff's line count. | `signature-placement.test.mjs` |
| Part names | A part name was centred on its own staves and a group bracket spanned only its parts. | No change; the test pins both. | `part-name-group.test.mjs` |
| Hairpins | Every wedge was drawn below the staff; a parsed `placement="above"` was ignored. | The wedge uses its placement, defaulting below. | `hairpin-placement.test.mjs` |

Measured facts added to [`ENGRAVING_GEOMETRY.md`](ENGRAVING_GEOMETRY.md):
a beam is cut at a barline, a tuplet bracket clears its beam by at least one
staff space, a slur clears every notehead it spans, a clef never leaves the
staff's own lines, and a hairpin honours above/below placement.

No golden layout or SVG hash moved in this pass: the fixtures that exercise
these paths are the focused tests above, and the corpus has no case where the
old and new geometry differ.


## 2026-12-06 — Geometry guards and guitar/mark coverage

The slur regression is fixed at its cause, not by shrinking the page: a
split-system slur whose target is on a later system now measures only the notes
in its own system, leaves endpoint-adjacent notes to the endpoint edge, and
clamps at 12 staff spaces with `SLUR_HEIGHT_CLAMPED`. Page 18 of
`beach-o-mistress-mine.musicxml` is back to a normal height.

Two whole-corpus guards now make this class of defect visible:
`corpus-slur-height.test.mjs` bounds every corpus slur and
`corpus-geometry.test.mjs` checks page size, finite coordinates, page/system
containment and the document `viewBox` for every renderable corpus and fixture
file. The geometry guard also found and fixed a pedal half that kept its
source-page y after a page break.

Coverage verified in the same pass: time-signature digits on 5-line,
percussion and TAB staves; every guitar technique named in
`FORMAT_SUPPORT.md`; chord diagrams on standard and combined standard+TAB
staves; and ornament, fermata, breath, pedal, ottava, arpeggio, tremolo,
repeat, segno and coda glyph/placement/clearance. The guitar fixture exposed a
reader gap — `in`/`out`/`legato`/`release` `<other-technical>` labels were
reported as unsupported — which is now read as a slide label.

The D1/D2 audit found no code/doc mismatch to delete: export and history are
already documented as host-owned, and this engine snapshot has no
`UNWIRED_STYLE_PATHS` table. The detailed record is
[`Notation-Geometry-Guitar-Coverage.md`](Notation-Geometry-Guitar-Coverage.md).

## 2026-12-06 — MuseScore opening clef, oracle closure and header clearance

The MuseScore reader no longer trusts a staff's declared default clef when the
notes before the first explicit clef disagree. `inferInitialClef()` scores the
declared clef and G2/F4 by the ledger lines they force; the declared clef wins
a tie, and an undecided staff emits `MSCX_CLEF_AMBIGUOUS`. The Wolf corpus
staves that declared F but open high now start in treble. The declaration-only
oracle was replaced by an independent `.mscx`/`.mscz` source oracle that checks
the clef in force at every measure.

`wolf-das-staendchen.mxl` is explained without a lost attack: alphaTab counts
tie continuations at bars 66/67 and reports the repeated G4 at the barline
although the source writes a forward; the engine keeps 739 source attacks plus
one diagnosed orphan tie stop, for 740. Per-track attack counts are stored in
`test/corpus/expected.json`, and alphaTab is no longer a dependency or a test
import.

The corrected clef also exposed a lower-voice rest touching the other voice's
flag; a rest now moves only when its real box overlaps that flag, not whenever
the onset is shared. The header-to-accidental minimum is now 0.75 staff spaces
(house style; SMuFL states no such number), and the accidental x is clamped
after voice offsets.
The corpus test measures Bravura ink boxes and fails below 0.75. MuseScore
layout hints remain a report, not a claim: stems/beams are recomputed and
`<offset>`/`<placement>`/`<autoplace>` are still open. The detailed record is
[`Notation-Oracle-Clef-2026-12-06.md`](Notation-Oracle-Clef-2026-12-06.md).

## 2026-12-25 — Owner decisions still pending (E)

Two items in Plan §10/§11 need an owner decision or an owner-supplied file.
Neither is implemented here.

**E1 — Export and transpose boundary.** The engine currently follows Option A:
`exportScore()` is a data dispatcher for `musicxml`, `midi` and `json`;
`transposeScore()` is a pure transform; there is no `ScoreHistory` and no
editor undo stack. The host owns the export workflow, the print/raster step
and history. Option B would move an export/transpose workflow and editor
history into Notation. That is a scope change: it must be recorded in Plan §8
and §10 before any code, and it would take interaction ownership that §8 gives
to Writer. The Plan, this document and `API.md` all describe Option A, so they
agree with the shipped behavior; the owner has not signed off on either option.

**E2 — Second red-circle drum case.** The report could not reproduce a second
red-circle case from any repository score file, so no regression test exists.
To close it, supply the score or the exact steps; if it reproduces, the case
gets a failing test before the fix. Plan §11 lists it as not verified.
