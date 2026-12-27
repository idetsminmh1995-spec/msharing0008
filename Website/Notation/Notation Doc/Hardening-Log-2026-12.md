# M Sharing Notation Engine — Hardening Log

This file preserves the dated hardening log moved verbatim from the Plan.

## 5. 2026-12-07 hardening decision log

- **Glyph SVG units were four times too large.** `glyphSvg()` multiplied SMuFL
  staff-space bounding boxes by units-per-em instead of units-per-staff-space.
  The path was drawn outside the viewBox and the Editor toolbar looked blank.
  The fix uses `unitsPerEm / 4`; the toolbar asset is regenerated from the
  corrected API.
- **Unpitched drums lost their display pitch.** `textAt()` returns `""` for a
  missing child, so `??` never reached `<display-step>`/`<display-octave>`.
  Every `<unpitched>` note became `INVALID_PITCH` and was dropped. The parser
  now uses a non-empty fallback; the drum fixture keeps its G5/F4/C5 positions
  and its explicit `<notehead>x</notehead>` reaches `noteheadXBlack`.
- **Beam groups had to be explicit in the file.** Notes without a `<beam>`
  drew one flag each, so drum and MIDI previews looked ungrouped. The layout
  now falls back to beat-based beam groups for eighth and shorter notes
  (6/8 groups three eighths, 4/4 groups one quarter), suppresses individual
  flags, and draws secondary beams for sixteenth and shorter groups. An
  explicit `<beam>` still wins; rests and longer notes break a group. A
  percussion staff now groups by half measure in simple meters and shares one
  stem across simultaneous voices, so a kick joins the hi-hat beam.
- **Drum parts could inherit a treble clef.** A part named like a drum kit,
  carrying MIDI channel 10 or `<midi-unpitched>`, or containing an
  `<unpitched>` note now starts on the percussion clef; an explicit G/F/C
  clef in such a part is replaced. Drum notation therefore never shows a
  treble clef by default.
- **MIDI had no notation path.** The Notation Lab accepted `.mid/.midi`, but
  the Editor rejected them with an "event timeline, not a notation document"
  message, so the user saw no notes. `midiToScore()` now maps note timing and
  pitch to a bounded score: one part per track/channel, one measure grid from
  the first time signature, chords at shared onsets, and GM drum positions and
  x noteheads for channel 10. The preview is explicitly labeled as generated.
- **Timewise MusicXML was outside the reader.** `<score-timewise>` measures
  group `<part>` elements by measure; they are now folded into the same
  partwise part model before `parsePart()`.
- **Percussion clefs had an implicit line 0.** Missing `<line>` became `0`, so
  `clefBottomDiatonic()` shifted the reference two steps. Hi-hat G5 landed in
  the second space and kick F4 below the staff. `textAt()` now returns
  `undefined` for empty text, and a clef line of `0` takes the per-sign
  default; G5/F4/C5 sit above the staff, in the bottom space, and in the third
  space. Voices also share one onset x again -- the old 0.9-space voice offset
  split simultaneous drum hits apart.
- **Page height follows below-staff ink.** A page now grows when a stem, flag,
  ledger line, lyric, mark or span reaches past its nominal bottom, so
  low drum voices cannot draw into the next page.
- **Reader IDs must include the staff.** A grand-staff score produced duplicate
  `sourceId`s and validation errors. Event IDs are now
  `part-staff-measure-voice-event`, and voices are grouped by staff before
  measure assembly.
- **One canonical import path.** The Editor previously called the legacy
  `parseMusicXml`; it now calls the new `readMusicFile` and converts with
  `toWriterDocument`. **Retirement in progress (2026-12-27):** the legacy Web
  Engine remains only as the still-active edit-command migration boundary until
  Phase 10 is approved and closed.
- **Layout reads the model, not a parallel copy.** Staff line count, barlines,
  directions, notehead/stem overrides, chord tone ties, and chord slurs are read
  from the canonical model. A future layout change should extend these reads,
  not add another table.
- **The Plan's API target was corrected to the shipped surface.** The host-facing
  glyph form is `createGlyphLibrary(bytes).glyphSvg(name, options)`; the
  low-level `glyphSvg(font, name, options)` is an engine-internal/test form.

## 5a. 2026-12-07 mapping pass

- **A General MIDI instrument profile is now the mapping authority.** The new
  `src/mapping/` layer owns GM program names, family, default clef, and
  written-to-sounding transposition. `profileForMidiProgram()` covers 0-127;
  violin, viola, cello, contrabass, timpani, trombone, tuba, and bassoon carry
  their own clef overrides rather than inheriting a generic string or brass
  clef. A generic `Track N` name becomes the program name; a real track name is
  kept.
- **MIDI program changes are read.** `MidiFile.programChanges` records track,
  channel, tick, and program. `midiToScore()` selects the program in force at
  the first note of each track/channel, and channel 10 or a drum-like track
  name still wins over the program.
- **The drum map is complete for GM keys 35-81.** `src/mapping/drums.ts`
  carries staff position, notehead, and stem for every General MIDI percussion
  key. A drum event keeps its display pitch for engraving and the original GM
  key as `soundingPitch`, so playback sounds the drum rather than the staff
  position.
- **MusicXML transpose is applied to sounding pitch.** `<transpose>` (including
  `octave-change` and `double`) becomes `soundingPitch`; the written `pitch`
  stays what the file says. Chord tones carry their own sounding pitches. A
  transposing part therefore draws written notation while playback uses the
  sounding pitch.
- **MusicXML unpitched instruments keep their GM key.** A note linked by
  `<instrument id>` to a `<midi-instrument><midi-unpitched>` takes that
  1-based GM key as `soundingPitch`. The drum fixture now plays closed hi-hat
  as MIDI 42 while still drawing G5.
- **Default clefs follow the instrument.** A part with no clef takes the
  default from its instrument name, or from `<midi-program>` when the name is
  generic, before falling back to treble. This keeps a Cello part on bass clef
  and a Viola part on alto clef.
- **MIDI spelling follows the key.** `midiToScore()` spells black keys with
  sharps in a sharp key and flats in a flat key, rather than always using the
  flat spelling. `writtenPitchForMidi()` carries the same key choice through a
  transposing profile.
- **MusicXML notehead names are wider.** `normal`, `x`, `cross`, `diamond`,
  `triangle`, `inverted triangle`, `slash`, `square`, `circle-x`, and `none`
  map to the matching SMuFL notehead.

## 5c. 2026-12-07 tempo, beam-link, and duration pass

- The tempo mark is four staff spaces higher than before (eight spaces above
  the top line), so it clears a first-note up-stem.
- Beam x1/x2 are the first and last stem positions, not the notehead centres.
  A beam now visibly reaches both end stems.
- An `x` notehead is treated as percussion for automatic beaming even on a
  treble staff, so its eighths group by half measure instead of by beat.
- MIDI durations are rounded to the nearest written value with a dot penalty.
  A staccato eighth stays an eighth instead of becoming a triple-dotted
  sixteenth, removing the spurious dot runs.

## 5d. 2026-12-07 engraving-gap pass

- **Chord accidentals are placed per tone.** Each altered chord tone gets its
  own accidental, and tones within two staff spaces are pushed into separate
  columns instead of sharing one glyph. `EventLayout.accidentals` carries the
  list; `accidental` remains the first entry for compatibility.
- **Tuplets get a bracket and a number.** Consecutive events with the same
  `writtenDuration.tuplet` ratio are grouped, and `LayoutResult.tuplets` carries
  the run, direction, and actual/normal ratio. The SVG draws the bracket and
  the actual number.
- **Ties and slurs split at system/page breaks.** A span whose endpoints sit
  on different systems becomes one span ending at the first system's right
  edge and one starting at the next system's left edge, so no curve crosses
  the page.
- **MusicXML percussion noteheads are inferred from the GM key.** When an
  `<unpitched>` note has `<midi-unpitched>` but no `<notehead>`, the drum
  display mapping supplies the notehead and stem (for example GM 42 draws the
  hi-hat x).

## 5e. 2026-12-07 percussion-head fallback

- **A display pitch can supply the drum head when the GM key is absent.**
  `drumDisplayForPitch()` finds the drum table entry for the written
  `<display-step>`/`<display-octave>`, preferring one with a notehead. A
  `<unpitched>` note without `<midi-unpitched>` therefore still draws the
  hi-hat x for G5 instead of falling back to the normal head.

## 5f. 2026-12-07 tuplet glyph numbers

- **Tuplet numbers use Bravura glyphs.** A tuplet run now carries `glyphNames`
  (`tuplet3` for a triplet, one glyph per digit for larger numbers), and the
  renderer draws those glyphs at the bracket midpoint. A multi-digit number is
  advanced by each glyph's own width. The text form remains the fallback only
  when the metrics for a digit are unavailable.

## 5g. 2026-12-07 tuplet-aware automatic beams

- **A tuplet run is one automatic beam group.** The beat bucket still groups
  ordinary eighths and shorter notes, but an event carrying
  `writtenDuration.tuplet` uses the ratio as its grouping key. A triplet that
  crosses a beat boundary therefore stays in one beam instead of splitting
  into two.

## 5h. 2026-12-07 ornament and dynamic glyphs

- **Common ornaments and dynamics are Bravura glyphs.** `ORNAMENT_GLYPHS`
  maps trill, turn, inverted turn, mordent, inverted mordent, schleifer,
  tremblement, Haydn, and shake to their SMuFL names. `DYNAMIC_GLYPHS` maps
  `p` through `ffffff`, `mp`, `mf`, `fp`, `pf`, `sf`, `sfz`, `sffz`, `rf`,
  `rfz`, `n`, and `z`. Unmapped names still fall back to text with the mark's
  value, so no information is dropped.

## 5i. 2026-12-07 MIDI bank select

- **CC 0/32 are read.** `MidiFile.controllerChanges` records every controller
  event. The reader tracks the current bank per channel, and a program change
  carries `bank` as `(MSB << 7) | LSB` when a bank was selected before it. A
  program change mid-track splits the generated part (5s); GM2, XG, and GS
  drum extensions remain outside the bounded reader.

## 5j. 2026-12-07 part-group brackets

- **MusicXML part groups are kept.** `<part-group>` start/stop is parsed into
  `ScoreDocument.partGroups`, with its `group-symbol`, `barline`, name, and
  ordered part IDs. A group without a stop is still kept and reports
  `UNCLOSED_PART_GROUP`.
- **A part group draws once per system.** `LayoutResult.partGroups` spans the
  staves of its parts in each system, and the SVG draws a bracket at the
  system's left edge. `brace` and `line` use the same vertical stroke.

## 5k. 2026-12-07 cue notes

- **Cue notes keep their flag and draw a smaller head.** MusicXML `<cue/>` is
  parsed onto `NoteEvent.cue` / `ChordEvent.cue`; a chord is cue if any tone
  is. Layout carries `NoteheadLayout.scale = 0.7` for a cue notehead and the
  SVG applies that scale to the glyph. Grace notes remain diagnosed/skipped;
  cue stems and flags keep their normal size.

## 5l. 2026-12-07 grace notes

- **A grace note is a zero-duration event before its main note.** MusicXML
  `<grace/>` now sets `BaseEvent.grace`; the event keeps its written duration
  for the glyph but stores `duration = 0`, so the cursor does not advance.
  Layout offsets a grace run to the left of the main note and scales its head
  to 0.7; playback skips it. A grace slash and grace-note playback are not
  modeled.

## 5m. 2026-12-07 TAB string and fret

- **String and fret are kept.** `<technical><string>` and `<fret>` are parsed
  onto notes and chord tones; `<staff-details><staff-lines>` sets
  `Staff.lines`. On a TAB staff the notehead is placed on its string line, the
  fret number is drawn at that position, and noteheads, stems, flags, dots and
  accidentals are suppressed. Staff height still uses the standard model, so a
  six-string staff can extend past the standard height.

## 5n. 2026-12-07 percussion sounding key from display pitch

- **A display pitch also supplies a GM key for playback.** `drumKeyForPitch()`
  returns the matching GM percussion key (preferring a head-bearing entry),
  and a MusicXML `<unpitched>` note without `<midi-unpitched>` uses it to set
  `soundingPitch`. The note therefore sounds the same drum its notation
  implies instead of staying silent.

## 5o. 2026-12-07 staff height follows its line count

- **A staff is as tall as its lines need.** `entryHeight` is
  `(lines - 1) * lineSpacing` (at least the standard four spaces), and systems
  stack those heights plus the staff gap. A six-line TAB staff is five spaces
  tall, so its lowest string line stays inside the staff rather than spilling
  below it. A five-line staff keeps the old height, so existing snapshots do
  not move.

## 5p. 2026-12-07 grace slash

- **A slashed grace note draws a slash.** `<grace slash="yes"/>` sets
  `BaseEvent.graceSlash`; layout carries it and the SVG draws a diagonal line
  across the reduced grace head. Grace-note playback remains skipped.

## 5q. 2026-12-07 reduced stems and flags

- **A reduced head gets a reduced stem and flag.** `cueScale` (0.7 for a cue
  or grace note) now scales the stem length, stem thickness and flag glyph as
  well as the notehead, so a cue or grace note reads as one smaller note
  instead of a small head on a full-size stem.

## 5r. 2026-12-07 grace playback

- **A grace note sounds just before its main note.** Playback gives a grace
  event `min(60 ticks, room before the main note)` ending at the main note's
  start, so it is heard as a quick lead-in rather than skipped. A grace note
  at a measure start has no room and is skipped; it does not steal time from
  the main note.

## 5s. 2026-12-07 MIDI program changes split a part

- **A program change mid-track starts a new generated part.** `groupsOf()`
  now groups a track/channel's notes by the program in force at each note, so
  a track that switches from piano to cello becomes two parts instead of one
  part named by its first note. A track with one program still produces one
  part, and percussion stays one part.

## 5t. 2026-12-07 MIDI gaps become rests

- **A gap between two generated notes is filled with a rest.** `pitchedVoice()`
  now inserts a rest when one note's end is earlier than the next note's start,
  so a MIDI preview shows silence instead of a hole. Trailing silence is left
  unfilled, and the rest is chosen from the same bounded duration table.

## 5u. 2026-12-07 MIDI ties across barlines

- **A generated note that crosses a barline is tied.** `pitchedVoice()` now
  includes notes that overlap the measure, starts them at the measure edge,
  clips their duration to the measure, and marks `tie.start` on the first
  segment and `tie.stop` on the next. Chord tones carry the same per-tone tie
  flags.

## 5v. 2026-12-07 3/8 automatic beaming

- **A 3/8 bar beams its three eighths as one group.** `autoBeamUnit()` now
  treats every compound eighth-note meter with a multiple of three beats
  (including 3/8) as a three-eighth group, so 3/8 is beamed across its beats
  instead of one eighth at a time. 6/8, 9/8 and 12/8 keep the same rule.

## 5w. 2026-12-07 MIDI time, key and tempo changes

- **A MIDI change is carried into the measure it starts.** `midiToScore()`
  builds measure bounds from the time-signature timeline, so a 4/4 bar
  followed by a 3/4 bar has the right length. Each measure carries the active
  time, key and tempo, and its notes use that key for spelling. A change that
  falls inside a bar starts a new measure at that tick rather than being
  applied backward.

## 5x. 2026-12-07 MIDI overlapping voices

- **Overlapping notes get separate voices.** `pitchedVoices()` assigns each
  onset group to a voice whose previous note has ended, creating a new voice
  when the previous one is still sounding. Simultaneous notes at one onset
  remain a chord, but a sustained note is no longer cut short when a moving
  line starts above it.

## 5y. 2026-12-07 irregular-meter beam patterns

- **5/8, 7/8 and 8/8 use their conventional beat groups.** `irregularBeamPattern()`
  groups 5/8 as 2+3, 7/8 as 2+2+3 and 8/8 as 3+3+2. `autoBeamGroupKey()` uses
  those boundaries, so a run of eighths is beamed across the beat groups
  instead of one eighth at a time.

## 5z. 2026-12-07 GM2 percussion keys

- **GM2's added percussion keys are mapped.** `DRUM_DISPLAY` now covers GM1
  35-81 and the GM2 range 27-34 and 82-87 (high Q through metronome bell,
  shaker through open surdo), with the two surdos on the low F line. A GM2
  drum note gets a notehead and a staff position instead of an unpositioned
  fallback. The original ledger positions for 27-34/82-85 were too high; see
  §5bj for the current staff-lane mapping.

## 5aa. 2026-12-07 MIDI SysEx is skipped

- **A SysEx message is skipped, not treated as an error.** The track reader
  consumes the variable-length payload, clears running status, and continues
  to the next event. A GM2/XG/GS reset or device message therefore no longer
  stops the file from loading; the kit maps themselves are still not applied.

## 5ab. 2026-12-07 more dynamic glyphs

- **The common sforzando family is mapped.** `DYNAMIC_GLYPHS` now also maps
  `sfp`, `sfpp`, `sff` and `fz` to their Bravura glyphs, so these levels draw
  as symbols instead of text fallback. Unmapped names still fall back to text.

## 5ac. 2026-12-07 slashed turn ornament

- **`<turn slash="yes"/>` is its own ornament.** The MusicXML parser records
  it as `turn-slash`, and `ORNAMENT_GLYPHS` maps it to Bravura's
  `ornamentTurnSlash`, so the slash is drawn instead of a plain turn.

## 5ad. 2026-12-07 empty MIDI measures get a rest

- **An empty generated measure is not blank.** When no voice has an event for
  a measure, `midiToScore()` emits a whole-measure rest chosen from the bounded
  duration table instead of an empty voice.

## 5ae. 2026-12-07 trailing MIDI silence becomes a rest

- **A voice's trailing silence is filled.** `pitchedVoices()` now inserts a
  rest from the last note's end to the measure end, so a generated preview
  shows the whole bar rather than stopping at the last note. Gaps between
  notes are filled the same way.

## 5af. 2026-12-07 long 4/4 eighth runs

- **A continuous 4/4 run of four or more eighths beams in fours.** The
  automatic-beam prepass groups each long run in four-note chunks, so eight
  eighths become two beams rather than four beat beams. Shorter runs keep the
  beat grouping, and explicit `<beam>` values still win.

## 5ag. 2026-12-07 XG/GS drum modes

- **XG and GS modes are read from SysEx.** `MidiFile.drumMode` records
  `xg`, `gs`, `gm2` or `gm` from the reset/on messages, and
  `drumDisplayFor(note, mode)` uses `DRUM_DISPLAY_XG` for the extended
  percussion keys 13-34. An XG/GS surdo, brush or SFX note therefore gets a
  standard percussion lane instead of the chromatic fallback.
- Kit-specific variations still share those standard lanes; this is a display
  map, not a full per-kit sound table.

## 5ah. 2026-12-07 delayed and vertical turns

- **The remaining common turn types are mapped.** `delayed-inverted-turn`
  draws the inverted-turn glyph after the note, and `vertical-turn` uses
  Bravura's `ornamentTurnUp`. Delayed ornaments are shifted by 0.9 staff
  spaces so they read after the notehead rather than on it.

## 5ai. 2026-12-07 explicit drum notehead disambiguates

- **A stated `<notehead>` picks the matching drum entry.** `drumKeyForPitch`
  now takes the notehead, and MusicXML passes it when no `<midi-unpitched>` is
  present. `x` selects a head-bearing entry and `normal` selects a plain-head
  entry, so a shared display pitch no longer always resolves to the first
  head-bearing GM key.

## 5aj. 2026-12-07 MusicXML note-size

- **`<note-size>` scales the reduced note.** Its percentage is parsed into
  `NoteEvent.noteSize` / `ChordEvent.noteSize` (clamped 0.1-1), and layout uses
  that scale for the notehead, stem and flag instead of the fixed 0.7 cue/grace
  default. A file that states 80% therefore draws at 0.8.

## 5ak. 2026-12-07 gap closure

- **Common no-notehead drum positions use a preference table.** F4, C5, D5,
  A4, B4, G5, F5, A5 and B5 resolve to the standard bass, snare, tom and
  cymbal keys instead of whichever entry happened to come first.
- **2/4 joins 4/4 in long eighth-run grouping.** A continuous run of four
  eighths in 2/4 beams as one group; shorter runs keep beat grouping.
- **XG/GS kit variations share the standard lane by policy.** A kit-specific
  variation changes the sound, not the notation lane; this is now the
  documented display rule rather than a missing map.
- **MIDI source structure is not recoverable.** MIDI has no spelling, voice
  numbering, beaming or score structure; the generated preview is the
  documented policy, not an unfinished reader.

## 5al. 2026-12-07 MEI beams, tuplets and lyrics

- **MEI `<beam>`, `<tuplet>`, `<verse>` and note-attached `slur` are read.**
  A beam assigns one beam group to every note it contains, a tuplet carries
  its `num`/`numbase` ratio into the written duration, `<syl>` becomes a lyric,
  and `slur="i"`/`slur="t"` become the slur endpoints.

## 5am. 2026-12-07 MuseScore tuplets and grace notes

- **MuseScore `<Tuplet>` and grace chords are read.** `actualNotes`/`normalNotes`
  become the written-duration tuplet, and a chord carrying a `grace*` child is
  marked as a grace note without advancing the cursor.

## 5an. 2026-12-07 MEI control-event slurs

- **`<control><slur startid endid>` attaches to its targets.** The reader
  indexes every control slur by the target `xml:id`, and a note or chord with
  that id receives the start or stop endpoint. Note-attached `slur` and `tie`
  attributes keep both endpoints.

## 5ao. 2026-12-07 MuseScore composer metadata

- **`<metaTag name="composer">` is read.** It fills `ScoreDocument.composer`
  beside the existing `workTitle`.

## 5ap. 2026-12-07 MEI control-event ties

- **`<control><tie startid endid>` attaches to its targets.** It shares the
  `xml:id` index with control slurs, and note-attached `tie` attributes keep
  both endpoints.

## 5aq. 2026-12-07 score metadata fields

- **`ScoreDocument` carries subtitle, lyricist and copyright.** `makeScore`
  accepts them, and MuseScore's `subtitle`, `composer`, `lyricist` and
  `copyright` `metaTag`s fill them beside `workTitle`.

## 5ar. 2026-12-08 MIDI instrument metadata

- **`Instrument` carries MIDI program, bank and channel.** MusicXML
  `<midi-program>`, `<midi-bank>` and `<midi-channel>` are stored 0-based on
  the score instrument, so a Sound Engine consumer can select the declared
  preset instead of guessing from a family name.

## 5as. 2026-12-08 hairpin directions

- **MusicXML `<wedge>` becomes a `hairpin` direction.** `crescendo`,
  `diminuendo` and `stop` are kept on the measure, so a playback consumer can
  interpolate velocity across the wedge.

## 5at. 2026-12-08 chord symbols

- **MusicXML `<harmony>` now reaches the page.** Root, alteration, kind
  (including `<kind text="...">`), slash bass and degree additions become a
  readable chord-symbol string such as `Cm/G` or `Dm7(add9)`.
- `LayoutResult.chordSymbols` carries each symbol's stable source ID and
  above-staff position; the SVG renderer draws it as a semantic
  `chord-symbol` text element with `data-source-id`.

## 5au. 2026-12-08 hairpin rendering

- **A `<wedge>` now draws as a real wedge.** `LayoutResult.hairpins` carries
  each crescendo/diminuendo segment's system, page, endpoints and opening
  spread; a hairpin that crosses a system break is emitted as one segment per
  system and its opening continues across the break.
- The SVG renderer draws two converging/diverging lines with
  `data-hairpin` and the start direction's `data-source-id`. A hairpin is no
  longer emitted as the text `crescendo`/`diminuendo`.

## 5av. 2026-12-08 repeat endings

- **MusicXML `<ending>` is read as barline metadata.** Multiple endings on one
  barline are kept, including `start`, `stop` and `discontinue`, with their
  `number` list (`1`, `2`, `1,2`).
- **Playback skips the wrong ending.** The traversal tracks the current repeat
  pass, skips an ending measure when its number does not match, still processes
  the backward repeat on that measure, and plays the second ending after the
  final repeat pass.
- **The ending bracket is drawn.** `LayoutResult.endings` carries each system
  segment's endpoints, number and true start/end hooks; a bracket crossing a
  system break has no hook at the break and continues on the next system.

## 5aw. 2026-12-08 navigation marks

- **MusicXML navigation directions are read.** `<segno>`, `<coda>`,
  `<dacapo>`, `<dalsegno>`, `<tocoda>` and `<fine>` become navigation
  controls with their measure position. `D.S.` resolves to the first
  `<segno>` measure and `To Coda` resolves to the first `<coda>` measure.
- **Playback follows the marks.** D.C./D.S. jump once, `To Coda` jumps only
  after that navigation jump, and `Fine` stops after it; a standalone `Fine`
  still stops. A full D.S. al Coda traversal is covered by a fixture.
- **The marks are drawn.** Segno and coda use their Bravura glyphs; D.C.,
  D.S., Fine and To Coda use text above the staff, with semantic
  `data-navigation` groups and stable source IDs.

## 5ax. 2026-12-08 metadata rendering

- **Subtitle, lyricist and copyright are rendered.** The header now places a
  centred italic subtitle below the title, the lyricist at the left of the
  composer line, and the copyright centred near the bottom margin.
- **MusicXML metadata is read.** `<credit type="subtitle">`,
  `<creator type="lyricist">`/`<creator type="poet">` and
  `<identification><rights>` feed the same fields, with `<credit>` fallbacks
  for title, composer, lyricist and rights.
- `includeHeader: false` suppresses every metadata mark, including the
  copyright.

## 5ay. 2026-12-08 wavy-line and trill extension

- **MusicXML `<wavy-line>` is read.** A note or chord carries its
  `start`/`continue`/`stop` records and `number`; `<trill-mark>` maps to the
  `trill` ornament instead of leaking the raw element name.
- **The extension is a span.** A `start` pairs with the next matching `stop`;
  without a stop it closes after the last event in the measure. The span is
  split at a system break and each segment draws its own wave.
- The renderer emits `data-span="wavy"` paths with a fixed wave amplitude, so
  a trill reads as a trill rather than an ornament glyph alone.

## 5az. 2026-12-09 MuseScore drum lanes and percussion tempo position

- The GM drum display table is regression-checked against the local MuseScore
  drum fixture for the bass-drum F4 lane, plain snare C5 lane, closed-hi-hat G5
  x lane, B4 tom lane, and D5 tom lane. The MusicXML 1-based
  `<midi-unpitched>` contract remains unchanged.
- Percussion auto-beaming stays voice-separated and groups continuous simple-
  meter eighth and sixteenth runs in four-note chunks. Quarter-note kick events
  do not join a separate hi-hat voice.
- Initial percussion metronome marks sit one staff space lower than pitched-score
  marks. Pitched-score tempo placement remains eight staff spaces above the top
  staff line.

**Gate:** mapping, grouping, and percussion tempo regression tests pass with the
Engine verification and generated outputs are rebuilt.

## 5am. 2026-12-11 clef baseline placement

- **A clef's vertical origin follows its declared staff line.** For pitched G,
  F and C clefs, layout uses `staffTop + (staff.lines - clef.line) *
  lineSpacing`, with the per-sign defaults G2, F4 and C3. Thus G2 sits on the
  second line from the bottom, F4 on the second line from the top, and C3 on
  the middle line. Percussion, TAB and no-clef symbols keep their prior center
  placement. Clef glyph and pitch mappings are unchanged.
- **Regression gate:** layout tests assert that each G2/F4/C3 symbol baseline
  exactly equals the corresponding staff-line Y coordinate; the golden layout
  and SVG hashes capture the corrected geometry.

## 5ba. 2026-12-14 MuseScore staff default clef

- **A MuseScore staff starts from its declared `<defaultClef>`, not its
  staff number.** The reader used to make staff 2 and above an F clef when no
  first-measure clef was present, so a piano right-hand staff could draw a
  bass clef. It now reads `<defaultClef>` from the Part's Staff metadata
  (`F`, `G`, `C4`, octave variants, `PERC`, `TAB`), and an absent value falls
  back to G2. An unknown value warns
  `MUSESCORE_UNSUPPORTED_DEFAULT_CLEF` and uses treble.
- The eight MuseScore corpus files now read staff 2 as G2; the five files
  that declare `<defaultClef>F</defaultClef>` on staff 3 keep F4. Seven corpus
  page/SVG hashes moved; `test/real-score-corpus.test.mjs` now also asserts
  staff 2 is G2 in every MuseScore corpus file, so a future expected-render
  refresh cannot hide the old staff-number default.

**Gate:** defaultClef, unknown-defaultClef and corpus staff-2 tests pass with
the full Engine verification.

## 5bb. 2026-12-14 Mid-measure clef changes

- **A clef change after the measure start is now a position on the measure.**
  `MeasureAttributes.clef` is the clef at the start, and
  `clefChanges: [{ position, clef }]` carries every later change, sorted by
  position. Both readers fill it: MusicXML from `<attributes><clef>` at the
  current backup/forward cursor, and MuseScore from `<Clef>` inside a voice
  at that voice's cursor. A clef that repeats the current clef is not a
  change. A voice-level MuseScore clef at a measure's end stays on that measure;
  a measure-level clef at the exact end belongs to the next measure's head.
- Layout chooses the clef per event, not per measure: noteheads, rests,
  accidentals, stems, ledger lines and lyric extents use the clef in force at
  that event. A clef change reserves width, draws its glyph at its position,
  and shifts the notes at and after it so the glyph never sits on a notehead.
  Header width and the next measure's header compare against the previous
  measure's END clef, so a mid-measure change is drawn once.
- MusicXML export writes a mid-measure `<attributes><clef>` at the change's
  tick, using `forward` when no note starts there; read -> write -> read
  preserves `clefChanges`.
- Corpus check: MusicXML carries **31** mid-measure clef changes and MuseScore
  **28**; `test/real-score-corpus.test.mjs` asserts both totals, and the seven
  affected expected renders were regenerated.

**Gate:** reader, per-event layout, export and corpus clef-change tests pass
with the full Engine verification.

## 5bc. 2026-12-14 Chord-tone ties across systems

- **Root cause:** a chord tie starts at a tone ID (`c1-1`), but the system
  split looked the span's source up in `eventLayouts`, which is keyed by
  event ID (`c1`). The lookup missed, the staff-relative y offsets stayed
  undefined, and every split segment kept the original absolute y values, so
  the tie ran diagonally down the page instead of following each system's
  staff.
- **Fix:** build `layoutBySourceId` after the final event layouts, mapping
  both event IDs and every notehead's `sourceId` to its `EventLayout`.
  `splitSpans` resolves source and target through that map, computes the
  source and target staff tops independently, and places each segment's y1
  and y2 on its own system's staff.
- Regression: a chord tie and chord slur crossing a system break produce two
  horizontal segments at the source and target notehead y values.
- Full Engine verification passes **658/658** tests; corpus render hashes
  were regenerated (geometry metrics unchanged).

## 5bd. 2026-12-14 Guitar Pro bend and whammy units

- **Root cause:** Guitar Pro 3/4/5 bend points store their value in
  1/50-semitone units. The reader divided by 2, so a 2-semitone bend (raw
  100) became 50 and the technique text was 25 times too large.
- **Fix:** `GP_BEND_UNITS_PER_SEMITONE = 50` is now the single conversion
  for both note bends and beat whammy bars. Raw 100 reads as 2 semitones;
  a raw 300 bend reads as 6.
- Regression: `guitarpro/bends.gp4` reads `[2, 2, 6]`, and a synthetic GP5
  whammy block with raw 100 reads `alter: 2`.
- Full Engine verification passes **658/658** tests; the corpus SVG hash
  changed because the bend label now shows semitones instead of the raw
  scaled value (geometry metrics unchanged).

## 5be. 2026-12-14 Part names on grand staves

- **Root cause:** part names were drawn only when the score had more than one
  part, so a single piano part had no "Piano" label. When a label did draw,
  its y was `staffTop - 4.5 * lineSpacing`, above the top staff instead of at
  the centre of the part's staff group.
- **Fix:** names are shown for multiple parts or for any part with more than
  one staff. The label's y is the midpoint of the part's top and bottom staff
  in that system, plus half a staff space for the text baseline. Empty names
  are skipped. The left gutter still reserves the name's width, so a grand
  staff's systems may pack fewer measures per system than before.
- Regression: a two-staff single part draws exactly one "Piano" symbol at the
  staff-group midpoint and starts its staves after the name gutter.
- Full Engine verification passes **658/658** tests; corpus render hashes
  were regenerated (metrics unchanged, only the part-name y moved).

## 5bf. 2026-12-14 Chord diagram vertical stack

- **Root cause:** an above-staff chord frame started at `y - 1.4 - height`
  while the chord text sat at `y`; the frame floated above the text instead
  of sharing its baseline. The frame's top was not part of the system's top
  padding, so a first system with no title (or a high note that moved the
  tempo up) clipped the diagram at the page edge and put it on top of the
  tempo text.
- **Fix:** `src/chord-frame.ts` owns the frame spacing, width, height and top
  edge; layout, SVG rendering and hit-testing all call it. An above-staff
  frame now shares the chord text baseline (`top = y - height`). The system
  reserves enough top padding for the chord text or frame, and the chord
  stack is placed above the tempo: `chordRelative = min(-8 spaces,
  tempoRelative - 2 spaces)`, where `tempoRelative` already clears the
  measure's highest note. A high note therefore moves the tempo and chord
  down together instead of making them collide. Chord text without a frame
  also reserves its top edge.
- Regression: a no-title first system with a tempo and a 4-fret diagram keeps
  the frame inside the 4-unit page margin, the chord above the tempo, and the
  tempo above a C8 note. The GP5/GPX chord corpus hashes changed only because
  the diagram moved; metrics are unchanged.
- Full Engine verification passes **658/658** tests.

## 5bg. 2026-12-14 TAB chord fret numbers

- **Root cause:** every TAB fret number used a 1.6-space font and a 2.0-space
  white backing regardless of the string gap. A chord on adjacent strings
  therefore stacked backings and digits on top of each other, so the number
  above or below was unreadable.
- **Fix:** fret text is measured as a set. The font shrinks to
  `min(1.6, smallest string gap * 1.2)`, the backing height is capped at the
  string gap, and all backings are emitted before any fret text. A single
  TAB note keeps the existing 1.6 font and 2.0 backing. A chord on adjacent
  strings now uses a 1.2 font and 1.0 backing, so each digit stays inside its
  own string row.
- Regression: a three-string TAB chord emits three 1.2-size texts, every
  backing is at most one staff space tall, and every backing precedes every
  fret text. The Guitar Pro TAB corpus hashes changed only from the smaller
  chord digits; metrics are unchanged.
- Full Engine verification passes **658/658** tests.

## 5bh. 2026-12-14 Multi-voice rest and note collision

- **Root cause:** voice collision used a fixed 1.35-space offset. That is
  enough for a 1.18-space notehead but not for a whole notehead (1.688) or a
  dotted whole note. A voice-2 rest therefore landed inside a voice-1 whole
  chord. Percussion skipped the offset entirely, so a rest and a drum note at
  the same onset sat on the same x.
- **Fix:** each voice's right edge at an onset is measured from the glyphs it
  actually draws: rest glyph width, the widest notehead, and the augmentation
  dot when present. Higher voices are placed after the lower voice's right
  edge plus a 0.17-space gap, keeping the old 1.35-space minimum so ordinary
  noteheads do not move. Percussion keeps drum noteheads on their x, but a
  rest moves: voice 1 left of the drum note, higher voices right of it.
- Regression: a voice-2 rest clears a voice-1 whole chord by at least 1.8
  spaces, and a percussion rest sits on either side of a simultaneous drum
  note without moving the note. The corpus rest/note overlap scan is empty;
  the affected MuseScore, MusicXML and Guitar Pro hashes changed only with
  the moved rests.
- Full Engine verification passes **658/658** tests.

## 5bi. 2026-12-14 Direction, segno and dynamic vertical clearance

- **Root cause:** above directions were fixed at `staffTop - 7.8` and
  navigations at `staffTop - 6.8`, which is inside the title/composer band on
  a first system. Below directions were fixed at `staffTop + 4.2` past the
  staff, which can land on the next staff's clef and key. Event dynamics had
  the same gap: they were not part of the system's vertical reservation.
- **Fix:** `markExtentsByEntry` measures, per measure, the above and below ink
  of non-span directions (text, rehearsal, dynamic, tempo), segno/coda
  navigation and event dynamics. The system loop takes the maximum over its
  own measures, reserves that above extent as top padding and adds the below
  extent to the staff's entry height. Only systems that carry a mark reserve
  the room, so the first system clears the header and a grand staff's lower
  staff clears a below dynamic. The old global lyric reservation is unchanged.
- Same-position marks stack: a text direction and a dynamic direction at one
  position move apart by `DIRECTION_STACK_GAP` (2 staff spaces), and different
  navigation kinds at one position move apart by `NAVIGATION_STACK_GAP` (4
  spaces, enough for a coda glyph). Identical navigation controls are drawn
  once; the MuseScore corpus that repeated one segno three times now draws one
  segno. The extents table counts the same stacks, so the reserved top padding
  and staff entry height cover the moved marks.
- Regression: a title/composer first system puts above text and segno ink
  below the composer line; a below direction and a below event dynamic on the
  upper staff both leave the lower staff below their ink. A text direction and
  a dynamic direction at one position do not share a baseline; duplicate
  segnos draw once and a segno plus coda stack clear. Corpus scans for
  mark-to-header, mark-to-clef/key, mark-to-next-system-clef and mark-to-mark
  overlaps are empty. Systems with marks grow, so some corpus page counts
  increase.
- Full Engine verification passes **658/658** tests.

## 5bj. 2026-12-14 GM2 effect keys use staff lanes

- **Root cause:** GM2 keys 27-34 were C6-C7 and 82-85 were D6-G6, i.e. two to
  six ledger lines above the staff. They are effect keys, not high toms, so
  the ledger run made a kit look wrong and stretched the system.
- **Fix:** GM2-only effect keys use the existing staff lanes by family:
  High Q and Belltree on A5, Slap on C5, Scratch Push/Pull, Shaker, Jingle
  Bell and Castanets on B5, Sticks/Square Click/Metronome Click on C5 with an
  x head, and Metronome Bell on F5 with an x head. No GM2-only key is above
  B5. `drumKeyForPitch()` prefers GM1 entries, so a written A5 x still infers
  crash cymbal 49 (not High Q), C5 x still infers side stick 37, C5 normal
  still infers snare 38, B5 x still infers tambourine 54 and F5 x still
  infers ride 51.
- Regression: all 27-34/82-85 displays are at octave 5 or lower, a MIDI score
  using 27-34 draws every notehead within three staff spaces of the top line,
  and inferred written lanes keep their GM1 keys. The GP5 percussion corpus
  first note moves from C6 to A5; its sounding key is unchanged.
- Full Engine verification passes **658/658** tests.

## 5bk. 2026-12-14 Part-name line breaks become one spaced line

- **Root cause:** MusicXML and MuseScore part names can contain a line break
  (`Singstimme\nVoice`). The engine draws text on one line, and an SVG text
  node drops the line break, so the two words printed as `SingstimmeVoice`.
- **Fix:** `singleLineText()` in `src/text.ts` collapses every whitespace run
  (including line breaks) to one space and trims the ends. MusicXML
  `<part-name>`, MuseScore instrument/track names and MIDI track names use it
  when they are read; layout also applies it to the part-name gutter width and
  the drawn part symbol, so a host-built score gets the same result.
- Regression: a MusicXML part name with a line break reads as
  `Singstimme Voice`, and a two-part layout draws `Singstimme Voice` and
  `Piano` with no `SingstimmeVoice`. The two Beethoven MusicXML corpus hashes
  move only with the inserted space.
- Full Engine verification passes **658/658** tests.

## 5bl. 2026-12-14 One measure number per system

- **Root cause:** the measure-number symbol was pushed for every staff entry
  whose `staffNumber` was 1. In a multi-part score every part has a staff 1,
  so the same measure number was drawn above each part, including the lower
  staves.
- **Fix:** only the system's first staff entry (`staffEntries[0]`) draws the
  measure number, still only at a system's first measure and only after the
  score's first measure. A grand staff's lower staff and every later part no
  longer repeat it.
- Regression: a two-part, two-system score has exactly one measure-number
  symbol, owned by the top part, above the top staff. Corpus symbol counts
  drop by the number of repeated numbers; the MusicXML and Guitar Pro hashes
  move only with those removed symbols.
- Full Engine verification passes **658/658** tests.

## 5bm. 2026-12-14 Corpus semantics before hashes

- **Root cause:** `test/corpus/expected.json` pinned only counts and SVG/page
  hashes. A wrong clef, a tie displaced from its noteheads, or a bend value
  scaled incorrectly could be written back by `npm run corpus:update` and then
  read as "expected" by the next run, so the hash alone could not prove the
  picture was right.
- **Fix:** `test/corpus-semantics.test.mjs` asserts the musical facts directly,
  and `npm run corpus:update` runs that file before it writes any hash. Every
  clef symbol must match the
  staff's effective clef at that measure and sit on the declared line; every
  system must draw its opening clef and every mid-measure change. Every tie
  span must join noteheads of the same pitch, start and end on those
  noteheads' edges when the segment is on their system, keep their heights,
  and choose the stem-opposite side; every non-TAB tie start must have a
  span. `guitarpro/bends.gp4` must read `[2, 2, 6]` semitones, and its bend
  marks must carry those values, their source event IDs and a rising arrow.
  The hash regression test in `test/real-score-corpus.test.mjs` runs only
  after those facts hold.
- **Traceability:** `MarkLayout.sourceId` now names the event that owns a
  technique mark, so a bend mark can be checked against its parsed technique
  instead of being matched by x position.
- **Part-name clearance found by the visual review:** after the line-break fix
  the page still drew `Singstimme Voice` through the opening clef. The gutter
  used 0.62 staff spaces per character plus a 1.2-space gap; the measured
  width of that name at the part-name font size is 13.55 spaces. The estimate
  is now 0.8 per character plus a 2-space gap. The rendered pages for the
  Beethoven, Beach and Bantock corpus files were inspected before the corpus
  hashes were regenerated; 17 entries moved, some page counts grew because the
  systems are narrower.
- Regression: the corpus semantic tests and the full Engine verification pass
  **658/658** tests.
