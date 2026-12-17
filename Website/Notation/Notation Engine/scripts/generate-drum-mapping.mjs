import { writeFileSync } from "node:fs";
import { DRUM_INSTRUMENTS } from "../dist/index.js";

const rows = Object.values(DRUM_INSTRUMENTS)
  .sort((left, right) => left.key - right.key)
  .map((mapping) => `| ${mapping.key} | ${mapping.name} | ${mapping.step}${mapping.octave} | ${mapping.notehead} | ${mapping.stem} |`);

const text = `# Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed staff position, one notehead and one stem. The source table
(\`DRUM_INSTRUMENTS\`) is frozen, and \`DRUM_DISPLAY\` is derived from it, so a
caller cannot change one instrument's position, notehead or stem on its own.

Regenerate with \`npm run mapping:update\`; \`test/mapping-audit.test.mjs\` fails
when this table drifts.

| Key | Instrument | Position | Notehead | Stem |
| ---: | --- | --- | --- | --- |
${rows.join("\n")}
`;
writeFileSync(new URL("../../Notation Doc/MAPPING.md", import.meta.url), text);
console.log(`wrote ${rows.length} percussion instruments`);
