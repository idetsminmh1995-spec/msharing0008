import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generateBravuraData } from "./convert-bravura.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const bravuraDir = `${root}third_party/bravura/`;
const source = JSON.parse(readFileSync(`${bravuraDir}SOURCE.json`, "utf8"));
const outputPath = `${root}src/geometry/bravura-data.ts`;

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

for (const [name, expected] of Object.entries(source.files)) {
  assert.equal(sha256(`${bravuraDir}${name}`), expected, `${name} checksum changed`);
}
assert.equal(sha256(`${bravuraDir}${source.smufl.file}`), source.smufl.sha256, "SMuFL glyphnames checksum changed");
for (const required of ["OFL.txt", "FONTLOG.txt", "OFL-FAQ.txt", "NOTICE.txt", "SOURCE.json"]) {
  assert.ok(statSync(`${bravuraDir}${required}`).isFile(), `missing ${required}`);
}
const docDir = `${root}../Notation Doc/`;
assert.equal(readFileSync(`${docDir}BRAVURA-OFL-1.1.txt`, "utf8"), readFileSync(`${bravuraDir}OFL.txt`, "utf8"), "Notation Doc OFL copy is stale");
assert.equal(readFileSync(`${docDir}BRAVURA-FONTLOG.txt`, "utf8"), readFileSync(`${bravuraDir}FONTLOG.txt`, "utf8"), "Notation Doc FONTLOG copy is stale");
const generated = generateBravuraData();
assert.equal(readFileSync(outputPath, "utf8"), generated, "generated Bravura data is stale; run npm run glyphs:convert");

function filesIn(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = `${directory}/${name}`;
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}
for (const file of filesIn(`${root}src`)) {
  const text = readFileSync(file, "utf8").replace(/https?:\/\/www\.w3\.org\/[^"\s)]*/g, "");
  assert.equal(/https?:\/\//.test(text), false, `${file} contains a remote reference`);
}
console.log(`Bravura ${source.fontVersion}: checksums, license files, generated data, and no remote src references are valid`);
