import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";
import {
  buildPlaybackTimeline,
  createGlyphLibrary,
  deserializeScore,
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  midiToScoreWithDiagnostics,
  readMidiFile,
  readMusicFile,
  renderScore,
  serializeScore,
  validateScore,
} from "../dist/index.js";

const schema = JSON.parse(readFileSync(fileURLToPath(new URL("../schema/notation.schema.json", import.meta.url)), "utf8"));

function resolveRef(ref) {
  assert.match(ref, /^#\/\$defs\//);
  return schema.$defs[ref.slice("#/$defs/".length)];
}

function validate(value, spec, path, errors) {
  if (spec.$ref !== undefined) return validate(value, resolveRef(spec.$ref), path, errors);
  if (spec.oneOf !== undefined) {
    const matched = spec.oneOf.some((candidate) => {
      const branchErrors = [];
      validate(value, candidate, path, branchErrors);
      return branchErrors.length === 0;
    });
    if (!matched) errors.push(`${path}: no oneOf branch matched`);
    return;
  }
  if (spec.const !== undefined && value !== spec.const) errors.push(`${path}: expected ${String(spec.const)}`);
  if (spec.enum !== undefined && !spec.enum.includes(value)) errors.push(`${path}: ${String(value)} not in enum`);
  if (spec.type !== undefined) {
    const type = spec.type;
    const ok = type === "object" ? value !== null && typeof value === "object" && !Array.isArray(value)
      : type === "array" ? Array.isArray(value)
        : type === "integer" ? Number.isInteger(value)
          : type === "number" ? typeof value === "number" && Number.isFinite(value)
            : type === "string" ? typeof value === "string"
              : type === "boolean" ? typeof value === "boolean"
                : false;
    if (!ok) errors.push(`${path}: expected ${type}`);
  }
  if (typeof value === "number") {
    if (spec.minimum !== undefined && value < spec.minimum) errors.push(`${path}: below minimum`);
    if (spec.exclusiveMinimum !== undefined && value <= spec.exclusiveMinimum) errors.push(`${path}: not above exclusiveMinimum`);
  }
  if (typeof value === "string" && spec.minLength !== undefined && value.length < spec.minLength) errors.push(`${path}: too short`);
  if (Array.isArray(value)) {
    if (spec.minItems !== undefined && value.length < spec.minItems) errors.push(`${path}: too few items`);
    if (spec.items !== undefined) value.forEach((item, index) => validate(item, spec.items, `${path}[${index}]`, errors));
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const key of spec.required ?? []) if (!(key in value)) errors.push(`${path}: missing ${key}`);
    for (const [key, child] of Object.entries(spec.properties ?? {})) if (key in value) validate(value[key], child, `${path}.${key}`, errors);
    if (spec.additionalProperties === false) {
      for (const key of Object.keys(value)) if (!(key in (spec.properties ?? {}))) errors.push(`${path}: unexpected ${key}`);
    }
  }
}

function assertSchema(value, label) {
  const errors = [];
  validate(value, schema, label, errors);
  assert.deepEqual(errors, [], `${label} does not match schema/notation.schema.json`);
}

const p = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const d = (base) => makeWrittenDuration(base);
const attrs = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function sampleScore() {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes: attrs,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: d(4), pitch: p("C", 0, 5) }),
      makeChord({ id: "c1", position: fraction(1, 4), writtenDuration: d(4), pitches: [p("C", 0, 4), p("E", 0, 4)] }),
      makeRest({ id: "r1", position: fraction(1, 2), writtenDuration: d(2) }),
    ] })],
  });
  return makeScore({
    id: "score-1", title: "Contract",
    instruments: [makeInstrument({ id: "instrument-1", name: "Piano" })],
    parts: [makePart({ id: "part-1", name: "Piano", instrumentId: "instrument-1", staves: [makeStaff({ id: "staff-1", number: 1, measures: [measure] })] })],
  });
}

test("public contract: score, layout and playback validate against one schema", () => {
  const score = sampleScore();
  const layout = layoutScore(score);
  const timeline = buildPlaybackTimeline(score);
  assertSchema(score, "score");
  assertSchema(layout, "layout");
  assertSchema(timeline, "timeline");
  assert.deepEqual(Object.keys(schema.$defs).filter((name) => ["ScoreDocument", "LayoutResult", "PlaybackTimeline"].includes(name)), ["ScoreDocument", "LayoutResult", "PlaybackTimeline"]);
});

test("public contract: a reader score, its layout and its playback validate against the schema", () => {
  const xml = new Uint8Array(readFileSync(fileURLToPath(new URL("./fixtures/simple.musicxml", import.meta.url))));
  const read = readMusicFile(xml, { filename: "simple.musicxml" });
  assert.ok(read.score);
  assertSchema(read.score, "read score");
  assertSchema(layoutScore(read.score), "read layout");
  assertSchema(buildPlaybackTimeline(read.score), "read timeline");
  const midi = readMidiFile(new Uint8Array(readFileSync(fileURLToPath(new URL("./fixtures/simple.mid", import.meta.url))))).midi;
  assert.ok(midi);
  const converted = midiToScoreWithDiagnostics(midi);
  assert.ok(converted.score);
  assertSchema(converted.score, "midi score");
});

test("public contract: validation, serialization and render source map agree", () => {
  const score = sampleScore();
  assert.deepEqual(validateScore(score), []);
  const text = serializeScore(score);
  const roundTrip = deserializeScore(text);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.score, score);
  const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
  const rendered = renderScore(score, { glyphs });
  assert.match(rendered.svg, /^<svg\b/);
  assert.equal(rendered.sourceMap.length, 3);
  assert.deepEqual(rendered.sourceMap.map((entry) => entry.sourceId), ["n1", "c1", "r1"]);
});

test("public contract: playback JSON is deterministic and carries performance events", () => {
  const score = sampleScore();
  const first = JSON.stringify(buildPlaybackTimeline(score));
  const second = JSON.stringify(buildPlaybackTimeline(score));
  assert.equal(first, second);
  const timeline = buildPlaybackTimeline(score);
  assert.equal(Array.isArray(timeline.performanceEvents), true);
  assert.equal(timeline.notes.length, 3);
});

test("public contract: the API document names the schema and every boundary type", () => {
  const api = readFileSync(fileURLToPath(new URL("../../Notation Doc/API.md", import.meta.url)), "utf8");
  assert.match(api, /schema\/notation\.schema\.json/);
  for (const name of ["ScoreDocument", "LayoutResult", "PlaybackTimeline"]) assert.match(api, new RegExp(name));
});

function declarationFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) files.push(...declarationFiles(path));
    else if (path.endsWith(".d.ts")) files.push(path);
  }
  return files;
}

test("public contract: every built export is named in the generated public surface", () => {
  const surface = readFileSync(fileURLToPath(new URL("../../Notation Doc/PUBLIC_SURFACE.md", import.meta.url)), "utf8");
  const names = new Set();
  for (const file of declarationFiles(fileURLToPath(new URL("../dist", import.meta.url)))) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/export (?:declare )?(?:function|const|class|interface|type|enum)\s+([A-Za-z0-9_]+)/g)) names.add(match[1]);
    for (const match of source.matchAll(/export \{([^}]+)\}/g)) {
      for (const part of match[1].split(",")) {
        const name = part.trim().split(/\s+as\s+/).pop();
        if (name !== undefined) names.add(name);
      }
    }
  }
  const missing = [...names].filter((name) => !surface.includes(`\`${name}\``));
  assert.deepEqual(missing, []);
});
