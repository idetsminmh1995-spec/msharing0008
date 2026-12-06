import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const sourceRoot = new URL("../src/", import.meta.url);
const webRoot = new URL("../../../Web/Web/", import.meta.url);
const mirror = new URL("../dist/notation-engine.js", import.meta.url);
const published = new URL("notation-engine.js", webRoot);
const MIRROR_BUDGET = 500_000;

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === "third_party") continue;
    const url = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directory);
    if (entry.isDirectory()) files.push(...await sourceFiles(url));
    else if (entry.name.endsWith(".ts")) files.push(url);
  }
  return files;
}

const FORBIDDEN = [
  [/@font-face/i, "CSS @font-face"],
  [/fonts\.googleapis|fonts\.gstatic/i, "Google Fonts"],
  [/unpkg\.com|jsdelivr|cdn\./i, "CDN"],
  [/new FontFace|document\.fonts/i, "runtime font loading"],
  [/XMLHttpRequest/i, "XMLHttpRequest"],
  [/https?:\/\/[^\s"'`]+\.(?:otf|ttf|woff2?|json)/i, "remote font or metadata URL"],
];

test("the engine source and the Web notation files reference no remote font or CDN", async () => {
  const files = await sourceFiles(sourceRoot);
  assert.ok(files.length > 20);
  for (const file of files) {
    const text = await readFile(file, "utf8");
    for (const [pattern, label] of FORBIDDEN) assert.doesNotMatch(text, pattern, `${file.pathname} contains ${label}`);
  }
  for (const name of ["notation-engine.js", "notation-preview.js", "notation-editor.js"]) {
    const text = await readFile(new URL(name, webRoot), "utf8");
    for (const [pattern, label] of FORBIDDEN) assert.doesNotMatch(text, pattern, `${name} contains ${label}`);
  }
});

test("the engine source imports no runtime font parser or Node built-in", async () => {
  const files = await sourceFiles(sourceRoot);
  for (const file of files) {
    const text = await readFile(file, "utf8");
    assert.doesNotMatch(text, /from\s+["'](?:node:)?fs["']/, `${file.pathname} imports a Node built-in`);
    assert.doesNotMatch(text, /["']opentype(?:\.js)?["']/, `${file.pathname} imports a font parser`);
  }
});

test("the published ESM mirror stays inside its recorded size budget and embeds the glyph data", async () => {
  const text = await readFile(mirror, "utf8");
  const publishedText = await readFile(published, "utf8");
  assert.equal(publishedText, text, "the published Web copy must be byte-identical to the canonical Engine bundle");
  const bytes = Buffer.byteLength(text);
  assert.ok(bytes <= MIRROR_BUDGET, `mirror is ${bytes} bytes, budget ${MIRROR_BUDGET}`);
  assert.doesNotMatch(text, /opentype/i);
  assert.match(text, /SMUFL_GLYPH_DATA/);
  assert.match(text, /BRAVURA_VERSION/);
});
