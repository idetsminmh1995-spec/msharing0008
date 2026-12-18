import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, DRUM_INSTRUMENTS, layoutScore, noteheadGlyphFor, renderScore } from "../dist/index.js";
import { percussionFixtureScore } from "./percussion-fixture.mjs";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const snapshot = readFileSync(fileURLToPath(new URL("./fixtures/percussion-gm-35-81-and-groove.svg", import.meta.url)), "utf8");

test("GM 35-81 and a 16th groove match the percussion SVG snapshot", () => {
  const score = percussionFixtureScore();
  const rendered = renderScore(score, { glyphs, title: score.title });
  assert.equal(rendered.svg, snapshot);
});

test("the percussion snapshot keeps each lane, notehead and stem", () => {
  const layout = layoutScore(percussionFixtureScore());
  for (let key = 35; key <= 81; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    const event = layout.events.find((candidate) => candidate.sourceId === `key-note-${key}`);
    assert.ok(event !== undefined, `GM ${key} has no layout event`);
    assert.deepEqual(event.noteheads.map((head) => head.pitch), [`${mapping.step}${mapping.octave}`], `GM ${key} lane`);
    assert.deepEqual(event.noteheads.map((head) => head.glyphName), [noteheadGlyphFor(4, mapping.notehead)], `GM ${key} notehead`);
    assert.equal(event.stem?.direction, mapping.stem, `GM ${key} stem`);
    assert.ok(event.ledgerLines.length <= 2, `GM ${key} needs too many ledger lines`);
  }
});

test("the 16th groove has one beam group per beat and separate voice stems", () => {
  const layout = layoutScore(percussionFixtureScore());
  assert.equal(layout.beams.length, 4);
  for (const beam of layout.beams) {
    assert.equal(beam.direction, "up");
    assert.ok(beam.eventIds.every((id) => id.startsWith("groove-")), "a voice 2 kick was beamed with the hands");
  }
  const hands = layout.events.filter((event) => event.sourceId.startsWith("groove-") && event.voiceNumber === 1);
  const feet = layout.events.filter((event) => event.sourceId.startsWith("kick-"));
  assert.ok(hands.every((event) => event.stem?.direction === "up"));
  assert.ok(feet.every((event) => event.stem?.direction === "down"));
  const chord = layout.events.find((event) => event.sourceId === "groove-4");
  assert.deepEqual(chord?.noteheads.map((head) => head.glyphName), ["noteheadXBlack", "noteheadBlack"]);
});

test("the hands and feet voices keep separate beams and no stem crosses another voice's notehead", () => {
  const layout = layoutScore(percussionFixtureScore());
  const byId = new Map(layout.events.map((event) => [event.sourceId, event]));
  for (const beam of layout.beams) {
    const voices = new Set(beam.eventIds.map((id) => byId.get(id)?.voiceNumber));
    assert.equal(voices.size, 1, `beam ${beam.eventIds.join(",")} mixes voices ${[...voices].join(",")}`);
  }
  const noteheads = layout.events.flatMap((event) => event.noteheads.map((head) => ({ ...head, sourceId: event.sourceId })));
  for (const event of layout.events) {
    if (event.stem === undefined) continue;
    const low = Math.min(event.stem.y1, event.stem.y2) - 0.05;
    const high = Math.max(event.stem.y1, event.stem.y2) + 0.05;
    for (const head of noteheads) {
      if (head.sourceId === event.sourceId) continue;
      if (Math.abs(head.x - event.stem.x) > 0.25) continue;
      assert.ok(head.y < low || head.y > high, `${event.sourceId} stem crosses ${head.sourceId} notehead at ${head.pitch}`);
    }
  }
});
