import { writeFileSync } from "node:fs";
import { DRUM_INSTRUMENTS } from "../dist/index.js";

const ordered = Object.values(DRUM_INSTRUMENTS).sort((left, right) => left.key - right.key);
const rows = ordered.map((mapping) => `| ${mapping.key} | ${mapping.name} | ${mapping.step}${mapping.octave} | ${mapping.notehead} | ${mapping.stem} | ${mapping.aliasOf ?? "—"} |`);
const sourceFor = (mapping) => mapping.convention === "house"
  ? (mapping.stemReason === undefined ? "house; SMuFL/Gould/Behind Bars" : "house; Gould/Behind Bars (low surdo)")
  : "GM1/GM2";
const conventionRows = ordered.map((mapping) => `| ${mapping.key} | ${mapping.name} | ${mapping.step}${mapping.octave} | ${mapping.notehead} | ${mapping.stem} | ${mapping.aliasOf ?? "—"} | ${mapping.convention ?? "standard"} | ${sourceFor(mapping)} |`);

const text = `# Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed lane: a staff position, a notehead and a stem. The source table
(\`DRUM_INSTRUMENTS\`) is frozen, and \`DRUM_DISPLAY\` is derived from it, so a
caller cannot change one instrument's lane on its own.

A row with an **Alias of** key names the same instrument as that key and shares
its lane. Different instruments never share a lane; where two families meet,
they use different noteheads (x, diamond, triangle, cross, circle-x, square).

An \`x-open\` row is the open hi-hat: it draws the x head for its duration
(\`noteheadXWhole\`, \`noteheadXHalf\` or \`noteheadXBlack\`) with a small SMuFL
\`pictOpen\` ring above. Half-open and closed states use \`pictHalfOpen1\`,
\`pictHalfOpen2\` and \`brassMuteClosed\`. The ring and the x head keep open and
closed hi-hat distinct at score size.

When a percussion note or chord tone arrives without a notehead or stem, the
layout resolves both from the sounding GM key first, then from the written
step and octave in this table. A notehead or stem the file states still wins.
A derived field emits \`PERC_FIELD_DERIVED\`; a field with no answer emits
\`PERC_FIELD_MISSING\` instead of being guessed.

The kit positions in the first block follow the Percussive Arts Society /
Weinberg convention and the common drum legend reproduced by Wikipedia:
bass drum F4, snare C5, side stick C5 x, hi-hat G5, pedal hi-hat D4, ride F5,
crash A5, high tom E5, hi-mid tom D5, low-mid tom B4, low tom A4, high floor
tom G4 and low floor tom E4.

The six-tom split, the auxiliary/Latin positions (GM 60-87) and the GM2 effect
positions (27-34) are house conventions, not a single published standard.
Wikipedia calls percussion notation "less standardized" and its six-tom example
is a possible legend. That picture itself uses F5, E5, D5, B4, A4 and G4. This
table keeps the ride on F5 and the kick on F4, so it places the six toms on E5,
D5, B4, A4, G4 and E4.
Auxiliary and Latin instruments stay inside two ledger lines of the staff:
60-85 sit above it and 86-87 below it, with distinct noteheads so they do not
collide with the kit lanes. The six-tom split, China/Splash, clap, tambourine,
cowbell, surdo and aux/Latin placements are house conventions rather than a
single published standard. Sources: SMuFL percussion notehead notes, Gould,
*Behind Bars*, percussion chapter, and common drum-notation legends.

Regenerate with \`npm run mapping:update\`; \`test/mapping-audit.test.mjs\` fails
when this table drifts.

| Key | Instrument | Position | Notehead | Stem | Alias of |
| ---: | --- | --- | --- | --- | ---: |
${rows.join("\n")}
`;
writeFileSync(new URL("../../Notation Doc/MAPPING.md", import.meta.url), text);

const catalogue = `# Percussion mapping

This is the notation-facing catalogue for \`DRUM_INSTRUMENTS\`. It repeats the
canonical lane table and adds the **Convention** column: \`standard\` means the
kit lane is the common published legend, while \`house\` means the placement is
this engine's documented choice. The source comment beside the table in
\`src/mapping/drums.ts\` names SMuFL percussion notehead notes, Gould,
*Behind Bars* (percussion chapter), and common drum-notation guides.

Every row is one instrument, one position, one notehead and one stem. A row
marked with an **Alias of** key is the same instrument as that key and shares
its lane. Different instruments never share the same
\`(step, octave, notehead)\`; where a family needs another instrument on the
same line, it uses a different notehead shape (x, diamond, triangle, cross,
circle-x, square, slash). No aux/Latin lane needs more than two ledger lines
above or below the staff.

| Key | Instrument | Position | Notehead | Stem | Alias of | Convention | Source |
| ---: | --- | --- | --- | --- | ---: | --- | --- |
${conventionRows.join("\n")}

## Open and closed hi-hat markers

An open hi-hat is an ordinary x notehead plus a small marker, not a different
notehead. The x head follows the note's duration (\`noteheadXWhole\` for a whole,
\`noteheadXHalf\` for a half, \`noteheadXBlack\` for a quarter or shorter). The
marker is a SMuFL pictogram:

| Model notehead | Marker | SMuFL name | Size |
| --- | --- | --- | --- |
| \`x-open\` | open ring | \`pictOpen\` (U+E7F8, description "Open") | 0.35 of the glyph's normal size |
| \`x-half-open\` | half-open | \`pictHalfOpen1\` (U+E7F6) | 0.35 |
| \`x-half-open-2\` | half-open (Weinberg) | \`pictHalfOpen2\` (U+E7F7) | 0.35 |
| \`x-closed\` | closed / muted | \`brassMuteClosed\` (U+E5E5, description "Muted (closed)") | 0.35 |

The source is the SMuFL 1.4 percussion pictogram range and the Bravura
\`glyphnames.json\`/\`Bravura.json\` metadata committed under
\`third_party/bravura\`. The size is chosen to sit in the staccato-dot family
(Bravura \`articStaccatoAbove\` is 0.336 staff spaces across; \`pictOpen\` at 0.35
is 0.400 staff spaces). The marker is centred on the x head's ink centre, with
a fixed gap above the head. When the stem goes up, or the note is beamed or
flagged, the marker sits above the stem/beam/flag instead, so it cannot cover
the stem or break beam grouping.

## Voices, stems and one note column

Percussion voices share one note column. At a common onset every voice keeps
its own event and its own noteheads: a unison pitch in two voices stays two
events and is not folded into one head. A whole voice is never shifted
horizontally to make room.

Stems are separate lines per voice. When two voices at the same onset would
put their stems on the same x and their vertical ranges overlap, the higher
voice number moves to the other edge of its own notehead. A down stem moves
from the left edge to the right edge; an up stem moves from the right edge to
the left edge. The noteheads stay in the shared column, and a beamed stem is
left to its beam rather than being detached.

\`test/percussion-open-hihat.test.mjs\` covers B1 (two down-stem voices must not
merge) and B2 (four voices share one column, a two-voice unison keeps two
heads).

## Field resolution and diagnostics

A percussion tone resolves its notehead and stem in this order:

1. the tone's own \`notehead\` / \`stem\`;
2. the sounding GM key (\`midi-unpitched\`, or a \`soundingPitch\` that differs
   from the written pitch and names a GM lane);
3. the written \`(step, octave)\` lane table.

The chord event's notehead is not a per-tone value and is never used to decide
a tone. The Writer adapter and MusicXML therefore produce the same notation
for the same content; \`test/percussion-open-hihat.test.mjs\` (C1) reads the
Writer \`score-adapter.js\` and compares the two layouts.

A derived field is reported, never applied silently:

| Code | Severity | Meaning |
| --- | --- | --- |
| \`PERC_FIELD_DERIVED\` | info | a notehead or stem came from the sounding key or the lane table; the message names the field and the source |
| \`PERC_FIELD_MISSING\` | warning | the file stated no value and the lane table has no answer; the field is not guessed |
| \`MUSICXML_PERCUSSION_DROPPED_EVENT\` | warning | a malformed \`<unpitched>\` note was dropped; the message names the event and the missing display field or invalid range |

The layout returns \`PERC_FIELD_DERIVED\` and \`PERC_FIELD_MISSING\` in
\`layoutScore().diagnostics\`; the reader returns
\`MUSICXML_PERCUSSION_DROPPED_EVENT\` in \`readMusicXml().diagnostics\`. C2 and C3
in the percussion test assert both directions.

Regenerate with \`npm run mapping:update\`; \`test/mapping-audit.test.mjs\`
fails when this table drifts.
`;
writeFileSync(new URL("../../Notation Doc/PERCUSSION_MAPPING.md", import.meta.url), catalogue);
console.log(`wrote ${rows.length} percussion instruments`);
