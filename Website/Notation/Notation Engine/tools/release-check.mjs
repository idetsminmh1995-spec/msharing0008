import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import process from "node:process";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
assert.equal(packageJson.private, true, "core package must remain private until an explicit publishing decision");
assert.equal(packageJson.version, "0.1.0");
assert.equal(packageJson.main, "dist/index.js");
assert.equal(packageJson.types, "dist/index.d.ts");
assert.equal(packageJson.exports.import, "./dist/index.js");
assert.equal(packageJson.exports.types, "./dist/index.d.ts");

const runtime = await import(new URL("../dist/index.js", import.meta.url));
assert.equal(runtime.NOTATION_ENGINE_VERSION, packageJson.version);
for (const name of ["parseMusicXml", "exportMusicXml", "createScore", "serializeScore", "validateScore", "applyCommand", "applyTransaction", "layoutScore", "renderScoreSvg", "renderScoreLayoutSvg", "engraveScore", "transposeScore", "detectMusicFormat", "listSupportedFormats", "listFormatCapabilities", "importMusic", "exportMusic", "inspectZipContainer"]) {
  assert.equal(typeof runtime[name], "function", `missing public runtime export: ${name}`);
}

const declarations = await readFile(new URL("../dist/index.d.ts", import.meta.url), "utf8");
for (const declaration of ["MusicXmlParseOptions", "ScoreDocument", "LayoutOptions", "SvgRenderOptions", "ScoreCommand", "FormatCapability", "ImportRequest", "MusicImportResult", "LossReport", "FormatDetectionResult"]) {
  assert.ok(declarations.includes(declaration), `missing public type declaration: ${declaration}`);
}

const pack = spawnSync("npm", ["pack", "--dry-run", "--json"], { cwd: fileURLToPath(new URL("..", import.meta.url)), encoding: "utf8" });
assert.equal(pack.status, 0, pack.stderr || "npm pack --dry-run failed");
const packReport = JSON.parse(pack.stdout);
// npm <=10 reports an array of pack results; npm >=12 reports an object keyed by package name.
const result = Array.isArray(packReport) ? packReport[0] : Object.values(packReport)[0];
assert.ok(result && Array.isArray(result.files), "npm pack did not return a file manifest");
const packed = new Set(result.files.map(({ path }) => path));
for (const path of ["package.json", "README.md", "ARCHITECTURE.md", "dist/index.js", "dist/index.d.ts"]) {
  assert.ok(packed.has(path), `release artifact is missing ${path}`);
}
assert.ok(![...packed].some((path) => path.startsWith("test/") || path.startsWith("src/")), "release artifact must not include tests or TypeScript source");
assert.ok(![...packed].some((path) => /Writer Engine|\.env|node_modules/.test(path)), "release artifact must not include host application or local files");
console.log(`Release check passed: ${packed.size} files, version ${packageJson.version}, private tarball preview.`);
