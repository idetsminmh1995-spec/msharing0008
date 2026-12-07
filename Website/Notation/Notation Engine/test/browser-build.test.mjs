import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { musicXmlMxl } from "./helpers/zip.mjs";

const browserPath = new URL("../dist/browser/notation-engine.js", import.meta.url);
const fixturePath = new URL("./fixtures/phase2.musicxml", import.meta.url);
const consistencyFixturePath = new URL("./fixtures/browser-consistency.musicxml", import.meta.url);

test("the browser bundle loads without DOM, window, or network and reads MusicXML", () => {
  if (!existsSync(browserPath)) {
    test.skip("run npm run build:browser first");
    return;
  }
  const code = readFileSync(browserPath, "utf8");
  assert.equal(code.includes("node:zlib"), false);
  assert.equal(code.includes("require("), false);
  const context = vm.createContext({ console, TextDecoder, TextEncoder });
  vm.runInContext(code, context);
  assert.equal(typeof context.document, "undefined");
  assert.equal(typeof context.window, "undefined");
  assert.equal(typeof context.MSharingNotationEngine, "object");
  const xml = readFileSync(fixturePath, "utf8");
  const result = context.MSharingNotationEngine.readMusicFile(xml);
  assert.equal(result.format, "musicxml");
  assert.equal(result.container, "xml");
  assert.ok(result.score);
  assert.equal(context.MSharingNotationEngine.validateScore(result.score).length, 0);
  const json = context.MSharingNotationEngine.serializeScore(result.score);
  assert.equal(context.MSharingNotationEngine.deserializeScore(json).diagnostics.length, 0);
  const mxl = musicXmlMxl(xml);
  const archived = context.MSharingNotationEngine.readMusicFile(mxl);
  assert.equal(archived.format, "musicxml");
  assert.equal(archived.container, "zip");
  assert.equal(JSON.stringify(archived.score), JSON.stringify(result.score));
  const rendered = context.MSharingNotationEngine.renderSvg(result.score, { pageWidth: 80, pageHeight: 110 });
  assert.ok(rendered.layout.pages.length > 0);
  const renderedSourceIds = new Set([...rendered.svg.matchAll(/data-source-id="([^"]+)"/g)].map(([, id]) => id));
  assert.ok(renderedSourceIds.size > 0, "the standalone SVG should expose rendered note source IDs");
  const consistencyXml = readFileSync(consistencyFixturePath, "utf8");
  const consistencyScore = context.MSharingNotationEngine.readMusicFile(consistencyXml).score;
  assert.ok(consistencyScore);
  const consistency = context.MSharingNotationEngine.checkDisplaySoundConsistency(consistencyScore);
  assert.equal(consistency.ok, true, JSON.stringify(consistency.diagnostics));
});
