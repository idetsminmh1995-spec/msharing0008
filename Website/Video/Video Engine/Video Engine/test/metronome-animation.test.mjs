import test from "node:test";
import assert from "node:assert/strict";
import { createMetronomeTimeline, metronomeDesignName, metronomeStateAtTime } from "../metronome-animation.js";

test("120 BPM produces a half-second beat and a two-second 4/4 bar", () => {
  const timeline = createMetronomeTimeline({ bpm: 120, beatCount: 4, durationSeconds: 4 });
  assert.equal(timeline.beatDuration, 0.5);
  assert.deepEqual(timeline.beats.slice(0, 4).map((beat) => beat.startSeconds), [0, 0.5, 1, 1.5]);
  assert.equal(timeline.beats[4].bar, 1);
});

test("beat one is accented at the start of every bar", () => {
  const timeline = createMetronomeTimeline({ bpm: 120, beatCount: 4, durationSeconds: 3 });
  assert.equal(metronomeStateAtTime(timeline, 0).accent, true);
  assert.equal(metronomeStateAtTime(timeline, 0.5).accent, false);
  assert.equal(metronomeStateAtTime(timeline, 2).accent, true);
  assert.equal(metronomeStateAtTime(timeline, 2).beat, 1);
});

test("design ids map to the ten supplied design slugs", () => {
  assert.equal(metronomeDesignName(1), "pulse-ring");
  assert.equal(metronomeDesignName(10), "color-blocks");
  assert.equal(metronomeDesignName(99), "color-blocks");
});

test("animation state clamps outside the export duration", () => {
  const timeline = createMetronomeTimeline({ bpm: 60, beatCount: 3, durationSeconds: 2 });
  assert.equal(metronomeStateAtTime(timeline, -1).index, 0);
  assert.equal(metronomeStateAtTime(timeline, 999).phase, 0);
  assert.equal(metronomeStateAtTime(timeline, 999).beat, 3);
});
