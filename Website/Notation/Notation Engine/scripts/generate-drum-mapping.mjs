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

An \`x-open\` row is the open hi-hat: it draws a hollow x head
(\`noteheadXHalf\`) with a small \`o\` (\`brassMuteOpen\`) above. The hollow head
and the \`o\` keep open and closed hi-hat distinct at score size.

When a percussion note or chord tone arrives without a notehead or stem, the
layout resolves both from the written step and octave in this table. A
notehead or stem the file states still wins.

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

Regenerate with \`npm run mapping:update\`; \`test/mapping-audit.test.mjs\`
fails when this table drifts.
`;
writeFileSync(new URL("../../Notation Doc/PERCUSSION_MAPPING.md", import.meta.url), catalogue);
console.log(`wrote ${rows.length} percussion instruments`);
