import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { zipSync, strToU8 } from "fflate";
import {
  buildPlaybackTimeline, createGlyphLibrary, layoutScore, readGuitarProPackage, readMusicFile, renderScore,
} from "../dist/index.js";

const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

function corpus(name) {
  const read = readMusicFile(new Uint8Array(readFileSync(new URL(`./corpus/guitarpro/${name}`, import.meta.url))), { filename: name });
  return { read, timeline: buildPlaybackTimeline(read.score), layout: layoutScore(read.score) };
}

test("Guitar Pro attack counts match the alphaTab oracle", () => {
  for (const name of ["bach-prelude.gp", "serenade.gp"]) {
    const oracle = expected.files[`guitarpro/${name}`].oracle;
    const { timeline } = corpus(name);
    assert.deepEqual(timeline.tracks.map((track) => track.notes.length), oracle.attacks, `${name} attacks`);
  }
});

test("Guitar Pro tie origins match the alphaTab oracle and draw a tie each", () => {
  for (const name of ["bach-prelude.gp", "serenade.gp"]) {
    const oracle = expected.files[`guitarpro/${name}`].oracle;
    const { read, layout } = corpus(name);
    const ties = layout.spans.filter((span) => span.kind === "tie");
    const origins = new Set(ties.map((span) => span.fromSourceId));
    const byTrack = read.score.parts.map((part) => {
      const sourceIds = new Set();
      for (const staff of part.staves) for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
        if (event.kind === "chord") for (const tone of event.tones) sourceIds.add(tone.id);
        else sourceIds.add(event.id);
      }
      return new Set(ties.filter((span) => sourceIds.has(span.fromSourceId)).map((span) => span.fromSourceId)).size;
    });
    assert.deepEqual(byTrack, oracle.tieOrigins, `${name} tie origins per track`);
    assert.equal(origins.size, oracle.tieOrigins.reduce((total, count) => total + count, 0), `${name} distinct tie origins`);
    const svg = renderScore(read.score, { glyphs, title: read.score.title }).svg;
    assert.ok((svg.match(/data-span="tie"/g) ?? []).length >= origins.size, `${name} draws every tie origin`);
  }
});

function note(string, fret, extra = []) {
  const properties = (Array.isArray(extra) ? extra : [extra]).filter((name) => name !== "");
  return `<Note><String>${string}</String><Fret>${fret}</Fret><Velocity>96</Velocity>${properties.length === 0 ? "" : `<Properties>${properties.map((name) => `<Property name="${name}">true</Property>`).join("")}</Properties>`}</Note>`;
}

function beat(notes) {
  return `<Beat><Duration>4</Duration><Notes>${notes.join("")}</Notes></Beat>`;
}

function gpif(bars) {
  const masterBars = bars.map(() => "<MasterBar><TimeSignature>4/4</TimeSignature><KeySignature>0</KeySignature></MasterBar>").join("");
  const barXml = bars.map((beats) => `<Bar><Voices><Voice><Beats>${beats.join("")}</Beats></Voice></Voices></Bar>`).join("");
  return `<?xml version="1.0"?><GPIF><Score><Title>Tie Case</Title><MasterBars>${masterBars}</MasterBars><Tracks><Track><Name>Guitar</Name><Tuning><String>64</String><String>59</String><String>55</String><String>50</String><String>45</String><String>40</String></Tuning><Staves><Staff><Bars>${barXml}</Bars></Staff></Staves></Track></Tracks></Score></GPIF>`;
}

function readBars(bars) {
  return readGuitarProPackage(zipSync({ "Content/score.gpif": strToU8(gpif(bars)) }));
}

function eventsOf(result) {
  return result.score.parts[0].staves[0].measures.map((measure) => measure.voices[0].events);
}

test("a tie within a bar starts on the origin and stops on the destination", () => {
  const result = readBars([[beat([note(0, 3)]), beat([note(0, 3, "TieDestination")])]]);
  const [events] = eventsOf(result);
  assert.equal(events[0].tie?.start, true);
  assert.equal(events[1].tie?.stop, true);
});

test("a tie across a barline starts on the previous bar's note", () => {
  const result = readBars([[beat([note(0, 3)])], [beat([note(0, 3, "TieDestination")])]]);
  const events = eventsOf(result);
  assert.equal(events[0][0].tie?.start, true);
  assert.equal(events[1][0].tie?.stop, true);
});

test("a tie on a chord tone marks only the matching tone", () => {
  const result = readBars([[beat([note(0, 3), note(1, 5)]), beat([note(0, 3, "TieDestination"), note(1, 5)])]]);
  const [events] = eventsOf(result);
  assert.equal(events[0].tones[0].tie?.start, true);
  assert.equal(events[0].tones[1].tie, undefined);
  assert.equal(events[1].tones[0].tie?.stop, true);
  assert.equal(events[1].tones[1].tie, undefined);
});

test("a tie destination after a rest is reported as an orphan", () => {
  const result = readBars([[beat([]), beat([note(0, 3, "TieDestination")])]]);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "GP_TIE_ORPHAN"));
  const [events] = eventsOf(result);
  assert.equal(events[1].tie?.start, undefined);
});

test("a tie on a dead and ghost note keeps its x head and parenthesis", () => {
  const result = readBars([[beat([note(0, 3, "Dead")]), beat([note(0, 3, ["Ghost", "TieDestination"])])]]);
  const [events] = eventsOf(result);
  assert.equal(events[0].tie?.start, true);
  assert.equal(events[0].notehead, "x");
  assert.equal(events[1].noteheadParentheses, true);
  assert.equal(events[1].tie?.stop, true);
});

test("a declared tie origin with no destination is reported as an orphan", () => {
  const result = readBars([[beat([note(0, 3, "TieOrigin")])]]);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "GP_TIE_ORPHAN"));
});
