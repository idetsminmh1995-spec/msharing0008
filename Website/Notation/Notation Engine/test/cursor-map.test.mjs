import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCursorMap,
  buildPlaybackTimeline,
  cursorAtTick,
  cursorAtTime,
  fraction,
  layoutScore,
  makeAttributes,
  makeBarline,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  secondsToTick,
  tickToSeconds,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });

function measure(id, number, notes, extra = {}) {
  return makeMeasure({
    id, number, attributes, ...extra,
    voices: [makeVoice({ id: `v-${id}`, number: 1, events: notes.map(([noteId, position, pitch]) => makeNote({ id: noteId, position, writtenDuration: quarter, pitch: makePitch(pitch, 0, 4) })) })],
  });
}

function scoreWith(measures) {
  return makeScore({
    id: "cursor-map-score",
    title: "Cursor Map",
    parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures })] })],
  });
}

test("time maps to the event x/y on the laid-out staff", () => {
  const score = scoreWith([measure("m1", "1", [
    ["n1", fraction(0, 4), "C"],
    ["n2", fraction(1, 4), "D"],
    ["n3", fraction(2, 4), "E"],
    ["n4", fraction(3, 4), "F"],
  ])]);
  const layout = layoutScore(score);
  const map = buildCursorMap(score, layout, buildPlaybackTimeline(score));
  assert.deepEqual(map.diagnostics, []);
  assert.equal(map.anchors.length, 6);
  const first = layout.events.find((event) => event.sourceId === "n1");
  const second = layout.events.find((event) => event.sourceId === "n2");
  assert.ok(first && second);
  const atStart = cursorAtTick(map, 0);
  assert.equal(atStart.kind, "event");
  assert.equal(atStart.sourceId, "n1");
  assert.equal(atStart.x, first.x);
  assert.equal(atStart.staffTop, layout.staves[0].y);
  assert.equal(atStart.staffBottom, layout.staves[0].y + 4 * layout.staves[0].lineSpacing);
  const atSecond = cursorAtTick(map, 960);
  assert.equal(atSecond.sourceId, "n2");
  assert.equal(atSecond.x, second.x);
  assert.equal(atSecond.pageIndex, 0);
  assert.equal(atSecond.systemIndex, 0);
  const between = cursorAtTick(map, 480);
  assert.equal(between.kind, "interpolated");
  assert.ok(between.x > first.x && between.x < second.x);
  assert.equal(between.measureProgress, 0.125);
  const atTime = cursorAtTime(map, 0.5);
  assert.equal(atTime.sourceId, "n2");
  assert.equal(tickToSeconds(map, 960), 0.5);
  assert.equal(secondsToTick(map, 0.5), 960);
  assert.equal(cursorAtTick(map, 3840).measureIndex, 0);
});

test("tempo changes and later systems keep time and page coordinates in step", () => {
  const first = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(60, 4) }),
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const later = ["m3", "m4", "m5"].map((id) => measure(id, id.slice(1), [[`n-${id}`, fraction(0, 4), "E"]]));
  const score = scoreWith([first, second, ...later]);
  const layout = layoutScore(score, { maxMeasuresPerSystem: 1 });
  const timeline = buildPlaybackTimeline(score);
  const map = buildCursorMap(score, layout, timeline);
  assert.equal(tickToSeconds(map, 3840), 2);
  assert.equal(tickToSeconds(map, 7680), 6);
  assert.equal(secondsToTick(map, 6), 7680);
  assert.equal(cursorAtTick(map, 3840).measureIndex, 1);
  const atThreeSeconds = cursorAtTime(map, 3);
  assert.equal(atThreeSeconds.measureIndex, 1);
  assert.equal(atThreeSeconds.tick, 4800);
  const lastMeasure = cursorAtTick(map, 4 * 3840);
  assert.equal(lastMeasure.measureIndex, 4);
  assert.equal(lastMeasure.systemIndex, 4);
  assert.equal(lastMeasure.pageIndex, 0);
});

test("a backward repeat is a measured jump, not a gap in time", () => {
  const repeated = measure("m1", "1", [["n1", fraction(0, 4), "C"]], {
    barlines: [
      makeBarline({ location: "left", repeat: { direction: "forward" } }),
      makeBarline({ location: "right", repeat: { direction: "backward", times: 2 } }),
    ],
  });
  const score = scoreWith([repeated, measure("m2", "2", [["n2", fraction(0, 4), "D"]])]);
  const timeline = buildPlaybackTimeline(score);
  const map = buildCursorMap(score, layoutScore(score), timeline);
  assert.equal(timeline.jumps.length, 1);
  assert.deepEqual(timeline.jumps[0], { kind: "repeat", fromMeasureIndex: 0, toMeasureIndex: 0, fromOccurrence: 0, tick: 3840 });
  assert.deepEqual(timeline.measures.map((entry) => [entry.index, entry.startTick, entry.jump?.kind]), [[0, 0, undefined], [0, 3840, "repeat"], [1, 7680, undefined]]);
  assert.equal(map.jumps.length, 1);
  const atJump = cursorAtTick(map, 3840);
  assert.equal(atJump.jump?.kind, "repeat");
  assert.equal(atJump.occurrence, 1);
  assert.equal(atJump.measureIndex, 0);
  assert.equal(map.anchors.filter((anchor) => anchor.tick === 3840).length >= 2, true);
});

test("D.S. and To Coda jumps are exposed at the measure they enter", () => {
  const score = scoreWith([
    measure("m1", "1", [["n1", fraction(0, 4), "C"]], { navigation: [{ kind: "segno" }] }),
    measure("m2", "2", [["n2", fraction(0, 4), "D"]], { navigation: [{ kind: "to-coda", targetId: "m4" }] }),
    measure("m3", "3", [["n3", fraction(0, 4), "E"]], { navigation: [{ kind: "dal-segno", targetId: "m1" }] }),
    measure("m4", "4", [["n4", fraction(0, 4), "F"]], { navigation: [{ kind: "fine" }] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.deepEqual(timeline.measures.map((entry) => entry.index), [0, 1, 2, 0, 1, 3]);
  assert.deepEqual(timeline.jumps.map((jump) => [jump.kind, jump.fromMeasureIndex, jump.toMeasureIndex, jump.tick]), [
    ["dal-segno", 2, 0, 3 * 3840],
    ["to-coda", 1, 3, 5 * 3840],
  ]);
  const map = buildCursorMap(score, layoutScore(score), timeline);
  assert.deepEqual(map.jumps.map((jump) => jump.kind), ["dal-segno", "to-coda"]);
  assert.equal(cursorAtTick(map, 3 * 3840).jump?.kind, "dal-segno");
  assert.equal(cursorAtTick(map, 5 * 3840).jump?.kind, "to-coda");
});

test("a repeat with first and second endings maps the jump tick to the new occurrence", () => {
  const withBars = (id, number, bars) => makeMeasure({
    id, number, attributes,
    barlines: bars,
    voices: [makeVoice({ id: `v-${id}`, number: 1, events: [0, 1, 2, 3].map((beat) => makeNote({ id: `${id}-${beat}`, position: fraction(beat, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })) })],
  });
  const first = withBars("m1", "1", [makeBarline({ location: "left", repeat: { direction: "forward" } })]);
  const firstEnding = withBars("m2", "2", [
    makeBarline({ location: "left", endings: [{ number: "1", type: "start" }] }),
    makeBarline({ location: "right", endings: [{ number: "1", type: "stop" }], repeat: { direction: "backward", times: 2 } }),
  ]);
  const secondEnding = withBars("m3", "3", [
    makeBarline({ location: "left", endings: [{ number: "2", type: "start" }] }),
    makeBarline({ location: "right", endings: [{ number: "2", type: "stop" }] }),
  ]);
  const after = withBars("m4", "4", []);
  const score = scoreWith([first, firstEnding, secondEnding, after]);
  const layout = layoutScore(score, { maxMeasuresPerSystem: 1 });
  const timeline = buildPlaybackTimeline(score);
  const map = buildCursorMap(score, layout, timeline);
  assert.deepEqual(timeline.measures.map((entry) => [entry.index, entry.occurrence, entry.startTick]), [
    [0, 0, 0], [1, 1, 3840], [0, 2, 7680], [2, 4, 11520], [3, 5, 15360],
  ]);
  const firstOccurrence = cursorAtTick(map, 0);
  const repeatJump = cursorAtTick(map, 7680);
  const endingJump = cursorAtTick(map, 11520);
  assert.equal(firstOccurrence.sourceId, "m1-0");
  assert.equal(repeatJump.sourceId, "m1-0");
  assert.equal(repeatJump.occurrence, 2);
  assert.equal(repeatJump.jump?.kind, "repeat");
  assert.equal(repeatJump.x, firstOccurrence.x);
  assert.equal(repeatJump.y, firstOccurrence.y);
  assert.equal(endingJump.sourceId, "m3-0");
  assert.equal(endingJump.measureIndex, 2);
  assert.equal(endingJump.jump, undefined);
  assert.ok(cursorAtTick(map, 7679).x > repeatJump.x, "the frame before the jump is still on the ending");
  assert.ok(cursorAtTick(map, 11519).x > endingJump.x, "the second ending starts after a real jump");
  assert.equal(cursorAtTick(map, 11519).measureIndex, 0);
});

test("two voices at one onset place the cursor on the first voice", () => {
  const twoVoices = (id, number) => makeMeasure({
    id, number, attributes,
    voices: [
      makeVoice({ id: `${id}-v1`, number: 1, events: [makeNote({ id: `${id}-a`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
      makeVoice({ id: `${id}-v2`, number: 2, events: [makeNote({ id: `${id}-b`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
    ],
  });
  const score = scoreWith([twoVoices("m1", "1")]);
  const layout = layoutScore(score);
  const map = buildCursorMap(score, layout, buildPlaybackTimeline(score));
  const first = layout.events.find((event) => event.sourceId === "m1-a");
  const second = layout.events.find((event) => event.sourceId === "m1-b");
  assert.ok(first && second && second.x > first.x);
  const atOnset = cursorAtTick(map, 0);
  assert.equal(atOnset.sourceId, "m1-a");
  assert.equal(atOnset.voiceNumber, 1);
  assert.equal(atOnset.x, first.x);
});

test("a staff selection places the cursor on that staff's own y", () => {
  const upper = measure("u1", "1", [["un1", fraction(0, 4), "C"]]);
  const lower = measure("l1", "1", [["ln1", fraction(0, 4), "C"]]);
  const score = makeScore({
    id: "two-staff-score",
    title: "Two Staves",
    parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [upper] }), makeStaff({ id: "s2", number: 2, measures: [lower] })] })],
  });
  const layout = layoutScore(score);
  const map = buildCursorMap(score, layout, buildPlaybackTimeline(score), { staffNumber: 2 });
  assert.equal(map.staffNumber, 2);
  const atStart = cursorAtTick(map, 0);
  const lowerStaff = layout.staves.find((staff) => staff.staffNumber === 2);
  assert.ok(lowerStaff);
  assert.equal(atStart.staffTop, lowerStaff.y);
  assert.equal(atStart.staffNumber, 2);
});

test("a missing part or staff is a diagnostic, never a throw", () => {
  const score = scoreWith([measure("m1", "1", [["n1", fraction(0, 4), "C"]])]);
  const map = buildCursorMap(score, layoutScore(score), buildPlaybackTimeline(score), { partId: "missing" });
  assert.deepEqual(map.anchors, []);
  assert.ok(map.diagnostics.some((diagnostic) => diagnostic.code === "CURSOR_PART_NOT_FOUND"));
  const empty = buildCursorMap(score, layoutScore(score), buildPlaybackTimeline(score), { staffNumber: 9 });
  assert.deepEqual(empty.anchors, []);
  assert.ok(empty.diagnostics.some((diagnostic) => diagnostic.code === "CURSOR_STAFF_NOT_FOUND"));
});
