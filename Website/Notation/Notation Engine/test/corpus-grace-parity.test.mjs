import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildPlaybackTimeline, readMusicFile, readMusicXml } from "../dist/index.js";
import { engineFacts, sourceFacts } from "./source-oracle.mjs";

const root = fileURLToPath(new URL("./corpus", import.meta.url));

for (const [directory, name] of [["musicxml", "beach-fairy-lullaby.mxl"], ["musicxml", "wolf-der-schreckenberger.mxl"]]) {
  test(`source and model note counts agree for ${name}`, () => {
    const bytes = new Uint8Array(readFileSync(`${root}/${directory}/${name}`));
    const source = sourceFacts(bytes, name);
    const read = readMusicFile(bytes, { filename: name });
    const model = engineFacts(read.score);
    assert.equal(model.pitches.length, source.pitches.length, "pitched-note count");
    assert.deepEqual([...model.pitches].sort((a, b) => a - b), [...source.pitches].sort((a, b) => a - b), "pitch multiset");
  });

  test(`every grace note in ${name} reaches the playback timeline`, () => {
    const bytes = new Uint8Array(readFileSync(`${root}/${directory}/${name}`));
    const read = readMusicFile(bytes, { filename: name });
    const graces = read.score.parts.flatMap((part) => part.staves).flatMap((staff) => staff.measures)
      .flatMap((measure) => measure.voices).flatMap((voice) => voice.events).filter((event) => event.grace === true);
    const timeline = buildPlaybackTimeline(read.score);
    const played = new Set(timeline.notes.map((note) => note.sourceId.replace(/-tone-\d+$/, "")));
    for (const grace of graces) assert.ok(played.has(grace.id), `${grace.id} was dropped from playback`);
  });
}

test("a grace note at a bar start is audible and keeps the main note's tick", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list><part id="P1">
    <measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <note><grace/><pitch><step>C</step><octave>5</octave></pitch><voice>1</voice><type>eighth</type></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    </measure>
    <measure number="2"><attributes><divisions>4</divisions></attributes>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
      <note><grace/><pitch><step>F</step><octave>5</octave></pitch><voice>1</voice><type>eighth</type></note>
      <note><pitch><step>G</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>
    </measure></part></score-partwise>`;
  const read = readMusicXml(xml);
  const timeline = buildPlaybackTimeline(read.score);
  const graceStart = timeline.notes.find((note) => note.sourceId.endsWith("e1"));
  const mainStart = timeline.notes.find((note) => note.sourceId.endsWith("e2"));
  const midGrace = timeline.notes.find((note) => note.sourceId === "P1-s1-m2-v1-e2");
  const midMain = timeline.notes.find((note) => note.sourceId === "P1-s1-m2-v1-e3");
  assert.equal(graceStart?.startTick, 0);
  assert.equal(graceStart?.durationTicks, 60);
  assert.equal(mainStart?.startTick, 0);
  assert.equal(midGrace?.durationTicks, 60);
  assert.equal((midGrace?.startTick ?? 0) + 60, midMain?.startTick, "a mid-bar grace leads into its main note");
});
