# Audits

The Notation Plan §6.2 lists the audits that were still open. Five of them are
now implemented as corpus-wide tests. They complement the source oracle and
the pinned render hashes; they do not replace the owner-reviewed musical
expectations the Plan still asks for.

Run them with `npm run verify`, or individually from
`Website/Notation/Notation Engine/`:

```sh
node --test test/semantic-audit.test.mjs
node --test test/glyph-mark-audit.test.mjs
node --test test/format-fidelity-audit.test.mjs
node --test test/diagnostics-audit.test.mjs
node --test test/mapping-audit.test.mjs
node --test test/source-oracle.test.mjs
```

## Model-to-layout semantic audit

`test/semantic-audit.test.mjs` reads every corpus file and checks:

- every model event reaches the layout, and the layout invents no event except
  the documented `measure-rest-*` filler for an empty voice;
- every layout event has a finite page index, system index and geometry, and
  reaches `RenderResult.sourceMap`;
- the source map names only events the layout produced;
- the layout keeps every measure the model has and every page keeps a system;
- every notehead pitch equals the model's written pitch, including chord tones;
- every mark, span, beam, tuplet, chord symbol, figured bass and hairpin points
  at a real source id. A navigation mark is allowed to use the layout's
  synthetic `navigation-<measure>-<index>` id because the model's
  `NavigationControl` has no id of its own;
- every glyph name the layout emits has Bravura ink.

## Glyph and mark audit

`test/glyph-mark-audit.test.mjs` builds a mark gallery that exercises every
entry in the engine's articulation, ornament and dynamic tables, then checks
that each one produces a mark with a glyph that exists in Bravura. It also
renders the whole corpus and rejects a mark or symbol whose glyph has no ink,
and checks that every note-attached mark points at that note.

## Format-fidelity audit

`test/format-fidelity-audit.test.mjs` checks the reader contract on the whole
31-file corpus:

- the reported `format` matches the file's container (`.mscx`, `.mscz`,
  `.musicxml`, `.mxl`, `.gp3`/`.gp4`/`.gp5`, `.gpx`, `.gp`);
- no reader reports an `error` diagnostic for a valid corpus file;
- every score has a part, every part has a staff, and every staff has a
  measure;
- key fifths stay in -7..7 and time signatures stay positive;
- every pitched note and chord tone has both `pitch` and `soundingPitch`;
- the MuseScore 4 ensemble keeps its four parts and tpc spellings;
- Finale, Sibelius and Dorico MusicXML keep the guitar's `G2 8vb` clef, its
  sounding pitch one octave below the written pitch, and the cello's double
  flat;
- Guitar Pro writes a pitched staff one octave above its sounding pitch.

## Diagnostics audit

`test/diagnostics-audit.test.mjs` scans every `src/**.ts` file for
`code: "..."` literals and `Validator.add("...")` calls, then checks that:

- [`DIAGNOSTICS.md`](DIAGNOSTICS.md) lists every emitted code, its severities,
  its emitting files and its site count exactly; regenerate it with
  `npm run diagnostics:update` after an intentional diagnostic change;
- every code has a stable uppercase name, a severity and a message;
- representative recovery paths still emit the documented code and severity
  for a missing MuseScore score, a missing MXL score, missing MusicXML parts,
  an unsupported root, an empty XML document, an invalid Guitar Pro header, a
  missing GPIF member, an unsupported clef, an unsupported duration type, an
  invalid score and an out-of-range transpose.

## Percussion mapping audit

`test/mapping-audit.test.mjs` checks the canonical `DRUM_INSTRUMENTS` table:
61 GM keys (27-34, 35-81, 82-87), one non-empty unique instrument name, one
valid staff step/octave, one notehead (`normal`, `x` or `x-open`) and one stem
per row. The table and every row are frozen, and an attempted mutation throws.
`DRUM_DISPLAY` is derived from the row and is frozen too, so a display cannot
be edited independently. Every written position resolves back to an instrument
at the same staff position, and [`MAPPING.md`](MAPPING.md) must list the table
exactly. Regenerate the document with `npm run mapping:update`.

## Percussion playback audit

`test/playback.test.mjs` checks that the sounding drum key and the drawn lane
come from the same `DRUM_INSTRUMENTS` rows. A Writer-style score (written pitch
only, no explicit sounding key) resolves kick 36, snare 38, closed hi-hat 42,
open hi-hat 46, pedal hi-hat 44, the toms, crash 49 and ride 51. Every lane
resolves back to its own key or alias target. A note outside the lane table is
omitted with `UNSUPPORTED_PERCUSSION_MAPPING`, never sent as a pitched MIDI
key. A MusicXML `<midi-unpitched>` key keeps priority over the written lane.

## Instrument mapping and clef semantics

`test/mapping.test.mjs` checks the mapping rules that are easy to get wrong:

- a clef's 8/15 sign changes the glyph and the sounding pitch, not the written
  staff position; key signatures ignore it;
- MusicXML `<clef-octave-change>` becomes `soundingPitch` when no
  `<transpose>` is present, and a percussion clef's `<line>` does not move a
  drum lane;
- a percussion staff draws no key signature and no accidental;
- a real MIDI track name wins over its GM program, and the named profiles
  carry the expected written-to-sounding interval;
- MusicXML lower staves without a clef default to bass clef.

## Source oracle

`test/source-oracle.test.mjs` compares the engine against the source file's own
numbers. It covers the pitch multiset, written spelling, percussion sounding
key, written duration by measure, and key/time sequence. Guitar Pro is read
through the display value for written spelling and `realValue` for the
percussion key, because Guitar Pro stores sounding pitches.

## Still open

- The owner-reviewed end-to-end musical expectations (Plan §8) are not a test
  yet. The corpus hashes prove stability, not musical preference.
- The engraving-geometry, spacing and collision audit is not implemented.
- Public-contract alignment against the Plan §3 target is not automated.
