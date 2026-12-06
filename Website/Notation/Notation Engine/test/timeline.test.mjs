import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildPlaybackTimeline,
  fraction,
  makeAttributes,
  makeBarline,
  makeChord,
  makeClef,
  makeDirection,
  makeInstrument,
  makeKey,
  makeNavigation,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  validateScore,
} from "../dist/index.js";
import {
  attributes,
  eighth,
  half,
  measure,
  note,
  quarter,
  rest,
  simpleScore,
  unpitched,
  whole,
} from "./helpers/timeline.mjs";

const codes = (timeline) => timeline.diagnostics.map((entry) => entry.code);

test("timing and tempo are exact and deterministic", () => {
  const score = simpleScore([
    measure({ id: "m1", number: "1", attributes: attributes(120), events: [note("n1", fraction(0, 1), whole, "C")] }),
    measure({ id: "m2", number: "2", events: [note("n2", fraction(0, 1), whole, "D")] }),
  ]);
  assert.deepEqual(validateScore(score), []);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.diagnostics, []);
  assert.equal(timeline.events.length, 2);
  assert.deepEqual(timeline.events.map((event) => event.time), [0, 2]);
  assert.deepEqual(timeline.events.map((event) => event.duration), [2, 2]);
  assert.equal(timeline.totalDuration, 4);
  assert.deepEqual(timeline.tempoMap.map((point) => [point.time, point.beatsPerMinute]), [[0, 120]]);
  assert.deepEqual(buildPlaybackTimeline(score), timeline);
});

test("a tempo change changes later event times", () => {
  const score = simpleScore([
    measure({ id: "m1", number: "1", attributes: attributes(120), events: [note("n1", fraction(0, 1), whole, "C")] }),
    measure({ id: "m2", number: "2", attributes: attributes(60), events: [note("n2", fraction(0, 1), whole, "D")] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.events.map((event) => event.time), [0, 2]);
  assert.deepEqual(timeline.events.map((event) => event.duration), [2, 4]);
  assert.equal(timeline.totalDuration, 6);
  assert.deepEqual(timeline.tempoMap.map((point) => [point.time, point.beatsPerMinute]), [[0, 120], [2, 60]]);
});

test("ties merge into one sounding event", () => {
  const score = simpleScore([
    measure({
      id: "m1",
      number: "1",
      attributes: attributes(120),
      events: [
        note("n1", fraction(0, 1), quarter, "C", 4, { tie: { start: true } }),
        note("n2", fraction(1, 4), quarter, "C", 4, { tie: { stop: true } }),
      ],
    }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.equal(timeline.events.length, 1);
  assert.deepEqual(timeline.events[0].sourceIds, ["n1", "n2"]);
  assert.equal(timeline.events[0].time, 0);
  assert.equal(timeline.events[0].duration, 1);
  assert.equal(timeline.totalDuration, 2);
});

test("tuplets, grace notes, rests, chords, and marks reach the timeline", () => {
  const triplet = makeWrittenDuration(4, { tuplet: { actual: 3, normal: 2 } });
  const score = simpleScore([
    measure({
      id: "m1",
      number: "1",
      attributes: attributes(120),
      events: [
        note("grace", fraction(0, 1), eighth, "D", 4, { grace: { slash: false } }),
        note("n1", fraction(0, 1), triplet, "C", 5, { dynamics: [{ value: "mf", placement: "below" }], articulations: ["staccato"], ornaments: ["trill-mark"] }),
        note("n2", fraction(1, 6), triplet, "D", 5),
        note("n3", fraction(1, 3), triplet, "E", 5),
        rest("r1", fraction(1, 2), half),
      ],
    }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.events.map((event) => event.sourceId), ["grace", "n1", "n2", "n3"]);
  assert.deepEqual(timeline.events.map((event) => event.time), [0, 0, 0.333333333, 0.666666667]);
  assert.deepEqual(timeline.events.map((event) => event.duration), [0.125, 0.333333333, 0.333333333, 0.333333333]);
  assert.deepEqual(timeline.events[1].marks, { dynamics: [{ value: "mf", placement: "below" }], articulations: ["staccato"], ornaments: ["trill-mark"] });
  assert.equal(timeline.totalDuration, 2);
});

test("transposing and percussion events keep written/sounding and instrument identity", () => {
  const clarinet = makeInstrument({ id: "clarinet", name: "Clarinet", transposition: { chromatic: -2, diatonic: -1 } });
  const drums = makeInstrument({ id: "snare", name: "Snare", percussion: true });
  const clarinetPart = makePart({ id: "p-clarinet", name: "Clarinet", instrumentId: "clarinet", staves: [makeStaff({ id: "s-clarinet", number: 1, measures: [measure({ id: "mc", number: "1", attributes: attributes(120), events: [note("nc", fraction(0, 1), whole, "C", 4, { transposition: { chromatic: -2, diatonic: -1 } })] })] })] });
  const drumPart = makePart({ id: "p-drums", name: "Drums", instrumentId: "snare", staves: [makeStaff({ id: "s-drums", number: 1, measures: [measure({ id: "md", number: "1", events: [unpitched("nd", fraction(0, 1), whole, "snare")] })] })] });
  const score = makeScore({ id: "transposing", instruments: [clarinet, drums], parts: [clarinetPart, drumPart] });
  const timeline = buildPlaybackTimeline(score);
  const clarinetEvent = timeline.events.find((event) => event.sourceId === "nc");
  assert.deepEqual(clarinetEvent.writtenPitch, makePitch("C", 0, 4));
  assert.deepEqual(clarinetEvent.soundingPitch, makePitch("B", -1, 3));
  const drumEvent = timeline.events.find((event) => event.sourceId === "nd");
  assert.equal(drumEvent.percussionIdentity, "snare");
  assert.equal(drumEvent.writtenPitch, undefined);
  assert.equal(drumEvent.soundingPitch, undefined);
});

test("repeats with first and second endings play in the right order", () => {
  const score = simpleScore([
    measure({ id: "m0", number: "1", attributes: attributes(120), events: [note("n0", fraction(0, 1), whole, "C")], barlines: [makeBarline({ location: "left", repeat: { direction: "forward" } })] }),
    measure({ id: "m1", number: "2", events: [note("n1", fraction(0, 1), whole, "D")], barlines: [makeBarline({ location: "right", ending: { number: "1", type: "start" } })] }),
    measure({ id: "m2", number: "3", events: [note("n2", fraction(0, 1), whole, "E")], barlines: [makeBarline({ location: "right", ending: { number: "1", type: "stop" }, repeat: { direction: "backward" } })] }),
    measure({ id: "m3", number: "4", events: [note("n3", fraction(0, 1), whole, "F")], barlines: [makeBarline({ location: "left", ending: { number: "2", type: "start" } }), makeBarline({ location: "right", ending: { number: "2", type: "stop" } })] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.events.map((event) => event.sourceId), ["n0", "n1", "n2", "n0", "n1", "n3"]);
  assert.deepEqual(timeline.events.map((event) => event.iteration), [1, 1, 1, 2, 2, 2]);
  assert.equal(timeline.totalDuration, 12);
});

test("D.S., To Coda, and Fine follow the navigation", () => {
  const score = simpleScore([
    measure({ id: "m0", number: "1", attributes: attributes(120), events: [note("n0", fraction(0, 1), whole, "C")] }),
    measure({ id: "m1", number: "2", events: [note("n1", fraction(0, 1), whole, "D")], directions: [makeDirection({ id: "segno", position: fraction(0, 1), kind: "navigation", value: "segno", targetId: "S" })] }),
    measure({ id: "m2", number: "3", events: [note("n2", fraction(0, 1), whole, "E")], navigation: [makeNavigation({ kind: "to-coda", targetId: "C" })] }),
    measure({ id: "m3", number: "4", events: [note("n3", fraction(0, 1), whole, "F")], directions: [makeDirection({ id: "coda", position: fraction(0, 1), kind: "navigation", value: "coda", targetId: "C" })], navigation: [makeNavigation({ kind: "fine" })] }),
    measure({ id: "m4", number: "5", events: [note("n4", fraction(0, 1), whole, "G")], navigation: [makeNavigation({ kind: "dal-segno", targetId: "S" })] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.events.map((event) => event.sourceId), ["n0", "n1", "n2", "n3", "n4", "n1", "n2", "n3"]);
  assert.deepEqual(timeline.events.map((event) => event.iteration), [1, 1, 1, 1, 1, 2, 2, 3]);
  assert.equal(timeline.totalDuration, 16);
  assert.ok(codes(timeline).includes("TO_CODA_BEFORE_NAVIGATION"));
  assert.ok(codes(timeline).includes("FINE_BEFORE_NAVIGATION"));
});

test("missing navigation targets are stable diagnostics", () => {
  const score = simpleScore([
    measure({ id: "m0", number: "1", attributes: attributes(120), events: [note("n0", fraction(0, 1), whole, "C")] }),
    measure({ id: "m1", number: "2", events: [note("n1", fraction(0, 1), whole, "D")], navigation: [makeNavigation({ kind: "dal-segno", targetId: "missing" })] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.ok(codes(timeline).some((code) => code === "MISSING_NAVIGATION_TARGET" || code === "BROKEN_NAVIGATION_TARGET"));
  assert.equal(timeline.events.length, 0);
});

test("unbounded navigation stops at the limit", () => {
  const score = simpleScore([
    measure({ id: "m0", number: "1", attributes: attributes(120), events: [note("n0", fraction(0, 1), whole, "C")], directions: [makeDirection({ id: "segno", position: fraction(0, 1), kind: "navigation", value: "segno", targetId: "S" })] }),
    measure({ id: "m1", number: "2", events: [note("n1", fraction(0, 1), whole, "D")], navigation: [makeNavigation({ kind: "dal-segno", targetId: "S" })] }),
  ]);
  const timeline = buildPlaybackTimeline(score, { maxJumps: 3 });
  assert.ok(codes(timeline).includes("NAVIGATION_LIMIT_EXCEEDED"));
  assert.ok(timeline.events.length <= 10);
});

test("invalid scores return diagnostics and no timeline", () => {
  const score = makeScore({ id: "bad", parts: [] });
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.events, []);
  assert.ok(codes(timeline).includes("EMPTY_SCORE"));
  assert.deepEqual(timeline.tempoMap, []);
});

test("chords emit one event per tone", () => {
  const score = simpleScore([
    measure({
      id: "m1",
      number: "1",
      attributes: attributes(120),
      events: [makeChord({ id: "chord", position: fraction(0, 1), writtenDuration: whole, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4), makePitch("G", 0, 4)] })],
    }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.equal(timeline.events.length, 3);
  assert.deepEqual(timeline.events.map((event) => event.sourceId), ["chord-1", "chord-2", "chord-3"]);
  assert.deepEqual(timeline.events.map((event) => event.eventId), ["chord", "chord", "chord"]);
  assert.deepEqual(timeline.events.map((event) => event.time), [0, 0, 0]);
});

test("a score without tempo uses the documented default and says so", () => {
  const score = simpleScore([
    measure({
      id: "m1",
      number: "1",
      attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
      events: [note("n1", fraction(0, 1), whole, "C")],
    }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.ok(codes(timeline).includes("DEFAULT_TEMPO"));
  assert.equal(timeline.events[0].duration, 2);
  assert.equal(timeline.tempoMap[0].beatsPerMinute, 120);
  assert.equal(timeline.timelineVersion, "0.1.0");
});

test("building a timeline does not modify the score", () => {
  const score = simpleScore([
    measure({ id: "m1", number: "1", attributes: attributes(120), events: [note("n1", fraction(0, 1), whole, "C")] }),
  ]);
  const before = structuredClone(score);
  buildPlaybackTimeline(score);
  assert.deepEqual(score, before);
});

test("the timeline module has no Sound Engine or audio import", () => {
  const source = readFileSync(new URL("../src/timeline/build.ts", import.meta.url), "utf8");
  assert.equal(/from\s+["'][^"']*(sound|audio|webaudio)/i.test(source), false);
});
