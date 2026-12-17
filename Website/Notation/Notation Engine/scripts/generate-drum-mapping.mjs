import { writeFileSync } from "node:fs";
import { DRUM_INSTRUMENTS } from "../dist/index.js";

const rows = Object.values(DRUM_INSTRUMENTS)
  .sort((left, right) => left.key - right.key)
  .map((mapping) => `| ${mapping.key} | ${mapping.name} | ${mapping.step}${mapping.octave} | ${mapping.notehead} | ${mapping.stem} | ${mapping.aliasOf ?? "—"} |`);

const text = `# Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed lane: a staff position, a notehead and a stem. The source table
(\`DRUM_INSTRUMENTS\`) is frozen, and \`DRUM_DISPLAY\` is derived from it, so a
caller cannot change one instrument's lane on its own.

A row with an **Alias of** key names the same instrument as that key and shares
its lane. Different instruments never share a lane; where two families meet,
they use different noteheads (x, diamond, triangle, cross, circle-x, square).

An \`x-open\` row is the open hi-hat: it draws the same x head as \`x\` with a
small \`o\` (\`brassMuteOpen\`) above, so open and closed hi-hat are
distinguishable without a second x glyph.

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
Auxiliary and Latin instruments use ledger lanes outside the kit -- 60-85
above the staff and 86-87 below it -- with distinct noteheads so they do not
collide with the kit lanes.

Regenerate with \`npm run mapping:update\`; \`test/mapping-audit.test.mjs\` fails
when this table drifts.

| Key | Instrument | Position | Notehead | Stem | Alias of |
| ---: | --- | --- | --- | --- | ---: |
${rows.join("\n")}
`;
writeFileSync(new URL("../../Notation Doc/MAPPING.md", import.meta.url), text);
console.log(`wrote ${rows.length} percussion instruments`);
