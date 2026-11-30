# MusicXML support matrix

What the parser reads, what it reads but does not yet use, and what it
records as a diagnostic instead of guessing. This is the contract PLAN.md
Part B asks for: a caller can look up an element here rather than reading the
parser.

Three states:

- **Implemented** -- parsed into the score model and used by the renderer.
- **Parsed, not applied** -- the parser reads it and carries it on the model
  or a side table, but rendering does not yet act on it.
- **Recovered** -- the parser does not act on it, records a stable diagnostic
  code, and keeps going. It never throws on malformed input.

A measure-level element the parser does not understand is both reported
(`UNKNOWN_ELEMENT`) and kept: its markup is carried on
`ParseResult.preservedFragments` and written back into the same measure on
export, so reading and writing a file does not quietly delete what the
engine cannot draw.

## Score structure

| Element | State | Notes |
| --- | --- | --- |
| `score-partwise` | Implemented | The primary form. |
| `score-timewise` | Implemented | Normalised to partwise on read (`timewise.ts`). |
| `part`, `part-list`, `score-part` | Implemented | Part id, name, instrument list. |
| `measure` | Implemented | Numbered and implicit measures. |
| `attributes` | Implemented | See the table below. |
| `backup`, `forward` | Implemented | Cursor moves; the event onset (`startTick`) comes from here. |
| `print` | Implemented | New-system / new-page breaks and staff layout. |
| `sound` | Implemented | `<sound tempo="...">` becomes a tempo event (quarter-notes per minute). The other attributes are not applied and report `UNSUPPORTED_SOUND_ATTRIBUTE` -- see Directions, harmony, lyrics. |
| unknown elements | Recovered, and kept | `UNKNOWN_ELEMENT`, plus the element's own markup in `ParseResult.preservedFragments` (part, measure, xml). `writeMusicXml` puts it back in its own measure; `writeMusicXml(parsed, { preserveUnknown: false })` drops it for a host that edited that measure and knows the fragment is stale. |

## Attributes

| Element | State | Notes |
| --- | --- | --- |
| `divisions` | Implemented | Ticks per quarter; `MISSING_DIVISIONS` / `INVALID_DIVISIONS` when absent or bad. |
| `key` | Implemented | Fifths, plus `UNSUPPORTED_ROOT` for a `<key-step>` spelling. |
| `time` | Implemented | Numerator/denominator, including the display form. |
| `clef` | Implemented | Sign/line/octave change; `INVALID_OCTAVE_SHIFT`. |
| `staves` | Implemented | Multi-staff parts. |
| `staff-details` | Implemented | Staff line count; `INVALID_BOOLEAN_ATTRIBUTE` on a bad flag. |
| `transpose` | Implemented | Carried on the measure state and applied to SOUNDING pitch for playback and MIDI alignment; the notation stays at written pitch. |
| `midi-instrument` | Implemented | `midi-unpitched` → GM percussion key (unpitched notes now SOUND), plus `midi-program` / `midi-bank` / `midi-channel` routing on the playback track; `INVALID_MIDI_UNPITCHED` / `INVALID_MIDI_PROGRAM` / `INVALID_MIDI_BANK` / `INVALID_MIDI_CHANNEL`. See PLAN.md Part E and the SoundFont milestone. |

## Notes and rhythm

| Element | State | Notes |
| --- | --- | --- |
| `note` | Implemented | Pitch, duration, voice, staff, type, dots. |
| `rest` | Implemented | Including `MISSING_DISPLAY_POSITION`, `INVALID_REST_DISPLAY_POSITION`. |
| `chord` | Implemented | A `<chord/>` note joins the previous onset. |
| `pitch` | Implemented | `INVALID_PITCH_STEP`, `MISSING_OCTAVE`, `INVALID_PITCH_ALTER`, `UNSUPPORTED_PITCH_ALTER`. |
| `unpitched` | Implemented | `INVALID_MIDI_UNPITCHED`. |
| `duration`, `type`, `dot` | Implemented | `MISSING_DURATION`, `UNKNOWN_DURATION_TYPE`. |
| `time-modification` | Implemented | Tuplet ratios. |
| `grace` | Implemented | Grace notes render without advancing the cursor. |
| `accidental` | Implemented | `UNSUPPORTED_ACCIDENTAL`, `CONTRADICTORY_ACCIDENTAL_WRAPPERS`, `UNKNOWN_ACCIDENTAL_SMUFL`. |
| `notehead` | Implemented | `UNKNOWN_NOTEHEAD`, `UNKNOWN_NOTEHEAD_SMUFL`. |
| `stem`, `beam` | Implemented | `UNSUPPORTED_BEAM_VALUE` for an unknown beam state. |
| `staff` | Implemented | Which staff of the part the notehead is drawn on. A note whose `<staff>` differs from its voice's own staff is cross-staff notation: the notehead stays on the staff it names, the beam stays on the staff most of the group is written on, and the stem crosses the gap to reach it (Part N.2). |
| unknown notes | Recovered | `UNSUPPORTED_NOTE`, `INVALID_CHORD`. |

## Notations

| Element | State | Notes |
| --- | --- | --- |
| `tied`, `tie`, `slur` | Implemented | Ties and slurs; `INVALID_OFFSET` for a bad number. A tie, slur or slide that spans a system break is drawn as two halves, one on each system. A slur (like a tie) also continues across a barline within one system. |
| `tuplet` | Implemented | Bracket/number display. |
| `articulations` | Implemented | The whole fixed set: `accent`, `strong-accent`, `staccato`, `tenuto`, `staccatissimo`, `soft-accent`, `detached-legato`, `stress`, `unstress`, `breath-mark`, `caesura`, `scoop`, `plop`, `doit`, `falloff`. Three placement families (`noteheadSide`, `aboveStaff`, `besideHead`) and real glyphs for each -- drawn from this engine's own artwork, including `staccatissimo` (a wedge, not the staccato dot it used to alias) and `soft-accent` (a wide shallow wedge, previously typeset). `<other-articulation>` is read two ways: a `smufl="..."` naming a note-attached mark glyph is drawn as that glyph on its stated side; otherwise its free text is matched against the fixed mark names, so a text naming one (`marcato`, `portato`, `articStaccatissimoAbove`, ...) is drawn as that mark and reports `OTHER_ARTICULATION_MAPPED`. Anything else reports `UNSUPPORTED_OTHER_ARTICULATION` with the text and draws nothing. An unknown ELEMENT name still reports `UNSUPPORTED_ARTICULATION`. The text policy table is `src/parser/musicxml/other-notation.ts`. |
| `ornaments` | Implemented | `trill-mark`, `mordent`, `inverted-mordent`, `turn`, `inverted-turn`, `delayed-turn`, `vertical-turn`, `shake`, `schleifer`, `haydn`, each with its own SMuFL glyph (`inverted-mordent` is `ornamentShortTrill`). A `delayed-turn` is drawn after its note. `<wavy-line type="start|stop">` opens and closes a drawn trill extension (span), and `<accidental-mark>` draws the ornament's accidental above or below the mark. `<other-ornament>` follows the same two-way policy as `<other-articulation>`: a `smufl` glyph is drawn as an `ExtensionMark`, a text naming a fixed ornament reports `OTHER_ORNAMENT_MAPPED`, and anything else reports `UNSUPPORTED_OTHER_ORNAMENT` (with the text). An unknown ELEMENT name reports `UNSUPPORTED_ORNAMENT`. |
| `fermata` | Implemented | `UNSUPPORTED_FERMATA_TYPE`, `UNSUPPORTED_FERMATA_SHAPE`. |
| `tremolo` | Implemented | `TREMOLO_STROKES_CLAMPED` when the count is out of range. |
| `slide`, `glissando` | Implemented | Straight slide / wavy glissando; `UNMATCHED_SLIDE_STOP`, `SLIDE_ENDPOINT_MISMATCH`. Split across a system break. |

## Directions, harmony, lyrics

| Element | State | Notes |
| --- | --- | --- |
| `direction` | Implemented | Words, metronome, dynamics, wedge, pedal, octave shift. |
| `direction-type`/`words` | Implemented | Text directions. |
| `metronome` | Implemented | Display form drawn; `<sound tempo>` in the same direction becomes a tempo event. `UNSUPPORTED_METRONOME` for a beat unit it cannot express. |
| `dynamics` | Implemented | All twenty-five SMuFL dynamic names -- `p` through `pppppp`, `mp`, `mf`, `f` through `ffffff`, `sf`, `sfp`, `sfpp`, `fp`, `rf`, `sfz`, `sffz`, `fz`, `n`, `pf`, `sfzp` -- are drawn as letters composed on one baseline, so a score never mixes typeset and drawn dynamics. `UNSUPPORTED_DYNAMIC` for a name outside that set. |
| `wedge` | Partly implemented | Crescendo/diminuendo; `UNSUPPORTED_WEDGE` otherwise. A hairpin that spans a system break is split at the break into an outgoing half and an incoming half. |
| `pedal` | Partly implemented | `UNSUPPORTED_PEDAL` otherwise. A sustain span that crosses a system break is split at the break into an outgoing segment and an incoming one. |
| `octave-shift` | Implemented | `INVALID_OCTAVE_SHIFT`. A bracket that crosses a system break is drawn on each system it covers. |
| `harmony` | Partly implemented | Chord symbols; `UNSUPPORTED_HARMONY_FEATURE`. |
| `lyric` | Implemented | Verse/chorus lines. |
| `barline` | Implemented | Styles, repeats, endings. |
| `sound` | Partly implemented | `<sound tempo>` becomes a playback tempo. The other sixteen attributes (`dynamics`, the D.C./D.S. jump set, `pizzicato`, `pan`, `elevation`, the three pedal levels, ...) affect playback or pedal state only and are not applied; they report `UNSUPPORTED_SOUND_ATTRIBUTE` rather than vanishing. |
| `sound` | Partly implemented | `tempo` becomes a tempo event (quarter-notes per minute), on its own or beside a `<metronome>`. NOT read: `dynamics`, `dacapo`, `dalsegno`/`segno`, `fine`, `forward-repeat`, `time-only`, `pizzicato`. See the triage note below. |

## Triage: what is read but not applied

Every row in this document that once read "Parsed, not applied" was checked
against the renderer and the playback builder one by one. The result:

| Row | Renderer needs it? | Playback needs it? | Outcome |
| --- | --- | --- | --- |
| `sound` (`tempo`) | no | yes | **Implemented** -- becomes a tempo event. |
| `sound` (`dynamics`) | no | yes -- a per-measure level, not a mark | Not read. Reading it would need a level channel in the playback model, so it is recorded here rather than half-done. |
| `sound` (`dacapo`, `dalsegno`, `segno`, `fine`, `forward-repeat`) | no | yes -- these are navigation, not dynamics | Not read. Navigation is expressed by `<barline>` repeats and voltas, which ARE read; a `sound`-driven jump would be a second, conflicting navigation source, so it is deliberately out of scope until a fixture proves a real file depends on it. |
| `sound` (`time-only`, `pizzicato`) | no | partly | Not read; `time-only` scoping needs no renderer work and no playback work for the files we have. |

No row in this document is now left in the "read, but nothing acts on it"
state. What remains unread is listed above with the reason, and each of
those is a playback-model decision rather than a parser gap.

## Containers and recovery

| Case | State | Diagnostic |
| --- | --- | --- |
| Malformed XML | Recovered | `error` severity; the parse result keeps whatever was read. |
| No measures | Recovered | `NO_MEASURES`. |
| A measure past its time signature | Recovered | `MEASURE_OVERRUN`. |
| A backup before the measure start | Recovered | `BACKUP_BEFORE_MEASURE_START`. |
| `.mxl` not a zip | Recovered | `MXL_INVALID_ARCHIVE`. |
| `.mxl` with no `META-INF/container.xml` | Recovered | `MXL_MISSING_CONTAINER`. |
| `.mxl` container with no `<rootfile>` | Recovered | `MXL_MISSING_ROOTFILE_POINTER`. |
| `.mxl` rootfile pointing at a missing entry | Recovered | `MXL_MISSING_SCORE_FILE`. |

Every code above is stable and meant to be asserted on in tests, not just
read by a human. The message text may change; the code will not.

## What the engine does not do for text

Lyrics and `<words>` are written into the SVG as `<text>` exactly as the
file spells them. The engine does not shape or reorder them, does not apply
font fallback per script, and does not mirror them for right-to-left
languages: that is the browser's or the host's job, and doing it here would
mean owning text layout the engine cannot see. A host that needs RTL or
complex-script shaping should render its own text layer over the SVG.

The same rule applies to diagnostics: `code` is the contract a host
localizes by (see `Diagnostic-Codes.md`), and the English `message` beside
it is a convenience for developers, never a value to display untranslated.

## Semantic ids, selection and accessible labels

Every event group in the SVG carries `data-id="<part>#m<measure>#v<voice>#e<index>"`,
the same string the playback stream uses in `noteIds`. That is the whole
contract a host needs for selection and for following playback: find
`[data-id]`, read the id, and ask `notationEventRef()` which event it is.
`collectEventIds(svg)` walks a rendered document the other way and reports
any id that appears twice, which is a layout bug rather than a host bug.

Pages carry `data-page`.

What the engine deliberately does not write: `role`, `aria-*`, `<title>`
or `<desc>`. Those describe the page a drawing is placed in, and only the
host knows that context. The engine supplies the facts a label is built
from -- `scoreLabelFacts()` returns the title, part count, measure count
and staff count as data, so a host localizes its own sentence;
`scoreAccessibilityLabel()` is an English convenience for hosts that have
no localization yet, not a contract.

The engine also writes no colour state: no `selected`, `active`, `hover`
or `focus` class, no `data-state`. Selection, playback position and
diagnostic emphasis are the host's, and the host should carry them in an
attribute (`data-selected`, `aria-selected`) rather than in colour alone.

## Where the fixtures come from

Every file in `test/fixtures/` is written in this repository. No export from
another program, no published edition and no user's score is copied into the
corpus; `test/fixtures/provenance.json` states that policy and records, per
directory, the origin, the license and what the fixtures are expected to
prove.

Five fixtures reproduce the *shape* a named program writes -- Finale's
credit block and defaults, Sibelius's bracket group and implicit pickup,
Dorico's tuplet-actual/normal, LilyPond's measure 0 and credits, a DAW's
backup-heavy tracks -- because a parser is only compatible with a program
if it reads that program's conventions. Each says so in its own
`<software>` string, so nothing in the corpus pretends to be something it
is not, and `fixture-provenance.test.js` fails if a file and the manifest
disagree.

## What the parser refuses, and why

Two limits protect the process, both far above any real score: 16 MB of
input and 512 levels of element nesting. Crossing either returns
`INPUT_TOO_LARGE` or `INPUT_TOO_DEEP` with an empty score rather than
recursing into a stack overflow. A caller can tighten them with
`parseMusicXml(xml, { maxBytes, maxDepth })`.

External entities are never resolved: a `file:///` or `http://` entity in
a DOCTYPE does not become text in the score. Entity expansion bombs are
not defended against by a count -- the byte limit is what stops them --
but the parser completes rather than hanging.
