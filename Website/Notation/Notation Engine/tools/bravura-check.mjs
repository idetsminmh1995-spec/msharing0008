import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import process from "node:process";
import { generateBravuraModule } from "./convert-bravura.mjs";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const bravuraDirectory = `${packageRoot}third_party/bravura`;
const generatedPath = `${packageRoot}src/render/bravura-glyphs.ts`;
const failures = [];

const sourceText = await readFile(`${bravuraDirectory}/SOURCE.md`, "utf8");
const recorded = new Map();
for (const match of sourceText.matchAll(/^sha256\s+(\S+)\s+([0-9a-f]{64})$/gm)) recorded.set(match[1], match[2]);
if (recorded.size === 0) failures.push("SOURCE.md records no SHA-256 checksums");

for (const [file, expected] of recorded) {
  const bytes = await readFile(`${bravuraDirectory}/${file}`);
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expected) failures.push(`${file}: checksum ${actual} does not match recorded ${expected}`);
}

const generated = await generateBravuraModule();
const committed = await readFile(generatedPath, "utf8");
if (generated !== committed) failures.push(`${generatedPath}: committed data does not match a fresh conversion; run \`npm run bravura:generate\``);

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Bravura check passed: ${recorded.size} pinned files verified, generated glyph data matches a fresh conversion.`);
}
