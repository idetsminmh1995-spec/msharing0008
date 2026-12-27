import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PUBLIC_API_VERSION, SCORE_SCHEMA_VERSION } from "../dist/index.js";

const root = new URL("../", import.meta.url);
const docRoot = new URL("../../Notation Doc/", import.meta.url);

test("release documentation and provenance files are present", async () => {
  for (const file of ["API.md", "DOC.md", "FORMAT_SUPPORT.md", "RELEASE.md", "ACCURACY_BENCHMARK.md", "ENGRAVING_GEOMETRY.md", "PUBLIC_SURFACE.md"]) {
    assert.ok((await readFile(new URL(file, docRoot), "utf8")).length > 100, `${file} should be documented`);
  }
  for (const file of ["OFL.txt", "NOTICE.txt", "FONTLOG.txt", "SOURCE.json"]) {
    assert.ok((await readFile(new URL(`../third_party/bravura/${file}`, import.meta.url), "utf8")).length > 0, `${file} should be kept`);
  }
  assert.equal(PUBLIC_API_VERSION, "0.1.0");
  assert.equal(SCORE_SCHEMA_VERSION, 1);
});

test("dependency provenance is pinned and limited", async () => {
  const packageJson = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
  assert.deepEqual(packageJson.dependencies, { fflate: "0.8.3", "opentype.js": "2.0.0" });
  assert.equal(packageJson.devDependencies.typescript, "5.7.2");
  assert.equal(packageJson.devDependencies.esbuild, "0.28.2");
  const sourceFiles = await readdir(new URL("src/", root), { recursive: true });
  assert.equal(sourceFiles.some((file) => file.startsWith("musescore/")), false, "No MuseScore source copy may be present");
  const glyphSource = await readFile(new URL("src/smufl/bravura.ts", root), "utf8");
  assert.match(glyphSource, /Bravura/);
});

test("release check and measured budgets are documented", async () => {
  const release = await readFile(new URL("RELEASE.md", docRoot), "utf8");
  for (const text of ["npm run release:check", "npm run coverage", "npm run perf", "layout200MeasuresMs", "render100MeasuresMs", "playback200MeasuresMs", "readMusicXmlMs", "Bravura", "OFL"]) {
    assert.ok(release.includes(text), `RELEASE.md should name ${text}`);
  }
  const packageJson = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
  assert.match(packageJson.scripts.clean, /clean-dist\.mjs/);
  assert.match(packageJson.scripts["check:dist"], /check-dist-artifacts\.mjs/);
  assert.match(packageJson.scripts.verify, /npm run clean/);
  assert.match(packageJson.scripts.verify, /npm run check:dist/);
  assert.doesNotMatch(packageJson.scripts.verify, /build:browser/);
  assert.equal(packageJson.scripts["release:check"], "node scripts/release-check.mjs");
  assert.match(packageJson.scripts.coverage, /experimental-test-coverage/);
  assert.match(packageJson.scripts.perf, /test\/performance\.test\.mjs/);
});

test("release check keeps Notation mandatory and host contracts optional", async () => {
  const script = await readFile(new URL("../scripts/release-check.mjs", import.meta.url), "utf8");
  assert.match(script, /npm", \["run", "typecheck"\]/);
  assert.match(script, /npm", \["run", "build"\]/);
  assert.match(script, /npm", \["test"\]/);
  assert.doesNotMatch(script, /npm", \["run", "verify"\]/);
  assert.match(script, /NOTATION_RELEASE_HOST_CHECKS/);
  assert.match(script, /skipped \$\{contract\.name\}/);
});

test("Plan and DOC do not carry stale test or corpus counts", async () => {
  const docs = [
    await readFile(new URL("DOC.md", docRoot), "utf8"),
    await readFile(new URL("../Notation Plan/NOTATION_ENGINE_PLAN.md", docRoot), "utf8"),
  ];
  for (const text of docs) {
    for (const stale of ["465/465", "618/618", "452/452", "457/457", "459/459", "461/461", "462/462", "31-file", "26 corpus"]) {
      assert.equal(text.includes(stale), false, `stale count ${stale} should be gone`);
    }
    assert.match(text, /959\/959/);
  }
});
