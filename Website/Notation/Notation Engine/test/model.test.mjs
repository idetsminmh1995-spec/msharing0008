import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  addTimingPositions,
  compareTimingPositions,
  createScore,
  duration,
  effectiveTimingDuration,
  parseScore,
  subtractTimingPositions,
  serializeScore,
  summarizeDiagnostics,
  timingPosition,
  validateScore,
} from "../dist/index.js";

test("summarizes diagnostics without replacing the source-located array", () => {
  const diagnostics = [
    { severity: "warning", code: "UNSUPPORTED_NOTE_DISPLAY", message: "display loss", line: 2, column: 4 },
    { severity: "error", code: "INVALID_KEY_SIGNATURE", message: "bad key", line: 3, column: 6 },
    { severity: "warning", code: "GEOMETRY_BEAM_COLLISION_UNRESOLVED", message: "beam unresolved" },
    { severity: "warning", code: "MUSICXML_DIAGNOSTICS_TRUNCATED", message: "truncated" },
  ];
  const summary = summarizeDiagnostics(diagnostics);
  assert.deepEqual(summary, {
    total: 4,
    errors: 1,
    warnings: 3,
    sourceLocated: 2,
    truncated: true,
    byCode: {
      UNSUPPORTED_NOTE_DISPLAY: 1,
      INVALID_KEY_SIGNATURE: 1,
      GEOMETRY_BEAM_COLLISION_UNRESOLVED: 1,
      MUSICXML_DIAGNOSTICS_TRUNCATED: 1,
    },
    byCategory: { unsupported: 1, invalid: 1, limit: 1, geometry: 1, other: 0 },
  });
  assert.deepEqual(diagnostics[0], { severity: "warning", code: "UNSUPPORTED_NOTE_DISPLAY", message: "display loss", line: 2, column: 4 });
  assert.deepEqual(summarizeDiagnostics(diagnostics), summarizeDiagnostics([...diagnostics]));
});

test("creates a stable semantic score document", () => {
  const first = createScore({ id: "fixture-score", title: "Foundation" });
  const second = createScore({ id: "fixture-score", title: "Foundation" });

  assert.equal(first.schemaVersion, 1);
  assert.equal(first.parts[0].staves[0].measures[0].voices[0].events.length, 0);
  assert.equal(serializeScore(first), serializeScore(second));
  assert.deepEqual(validateScore(first), []);
});

test("normalizes written durations", () => {
  assert.deepEqual(duration(2, 4), { numerator: 1, denominator: 2 });
});

test("normalizes and compares exact timing positions", () => {
  const third = timingPosition(2, 6);
  assert.deepEqual(third, { numerator: 1, denominator: 3 });
  assert.deepEqual(addTimingPositions(third, timingPosition(1, 6)), { numerator: 1, denominator: 2 });
  assert.deepEqual(subtractTimingPositions(timingPosition(1, 2), timingPosition(1, 3)), { numerator: 1, denominator: 6 });
  assert.equal(compareTimingPositions(timingPosition(1, 2), timingPosition(2, 4)), 0);
  assert.equal(subtractTimingPositions(timingPosition(1, 4), timingPosition(1, 2)), null);
});

test("converts written duration to effective tuplet timing", () => {
  assert.deepEqual(effectiveTimingDuration({ numerator: 1, denominator: 8 }, { actual: 3, normal: 2 }), { numerator: 1, denominator: 12 });
});

test("reports an overfull measure without mutating the document", () => {
  const original = createScore({ id: "invalid-score" });
  const note = {
    kind: "note",
    id: "note-1",
    duration: { numerator: 5, denominator: 4 },
    pitch: { step: "C", alter: 0, octave: 4 },
  };
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{ ...measure.voices[0], events: [note] }],
        }],
      }],
    }],
  };

  const diagnostics = validateScore(document);
  assert.equal(diagnostics.some(({ code }) => code === "MEASURE_OVERFULL"), true);
  assert.equal(original.parts[0].staves[0].measures[0].voices[0].events.length, 0);
});

test("validates occupied timeline from event onset instead of summing overlapping events", () => {
  const original = createScore({ id: "timeline-score" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{
            ...measure.voices[0],
            events: [
              { id: "event-1", kind: "note", onset: 0, duration: { numerator: 1, denominator: 1 }, pitch: { step: "C", alter: 0, octave: 4 } },
              { id: "event-2", kind: "note", onset: 0, duration: { numerator: 1, denominator: 1 }, pitch: { step: "E", alter: 0, octave: 4 } },
            ],
          }],
        }],
      }],
    }],
  };

  assert.deepEqual(validateScore(document).map(({ code }) => code), []);
});

test("reports an event timeline that moves backwards", () => {
  const original = createScore({ id: "backwards-timeline" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{
            ...measure.voices[0],
            events: [
              { id: "event-1", kind: "note", onset: 1 / 2, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 } },
              { id: "event-2", kind: "rest", onset: 1 / 4, duration: { numerator: 1, denominator: 4 } },
            ],
          }],
        }],
      }],
    }],
  };

  assert.deepEqual(validateScore(document).map(({ code }) => code), ["EVENT_TIMELINE_OUT_OF_ORDER"]);
});

test("validates the owned Phase 1 semantic fixture", async () => {
  const fixture = JSON.parse(
    await readFile(new URL("./fixtures/phase-1-basic-score.json", import.meta.url), "utf8"),
  );

  assert.deepEqual(validateScore(fixture), []);
  assert.equal(serializeScore(fixture), JSON.stringify(fixture));
});

test("round-trips the owned semantic fixture through the public score parser", async () => {
  const fixture = JSON.parse(
    await readFile(new URL("./fixtures/phase-1-basic-score.json", import.meta.url), "utf8"),
  );
  const parsed = parseScore(serializeScore(fixture));

  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(parsed.document, fixture);
  assert.equal(serializeScore(parsed.document), serializeScore(fixture));
});

test("returns bounded diagnostics for malformed or semantically invalid score JSON", () => {
  const malformed = parseScore("{not-json");
  assert.equal(malformed.document, null);
  assert.equal(malformed.diagnostics[0]?.code, "MALFORMED_SCORE_JSON");

  const invalid = parseScore(JSON.stringify({ schemaVersion: 1, id: "invalid", title: "Invalid", parts: [] }));
  assert.ok(invalid.document);
  assert.deepEqual(invalid.diagnostics.map(({ code }) => code), ["SCORE_WITHOUT_PART"]);

  const unsupported = parseScore(JSON.stringify({ schemaVersion: 2, id: "future", title: "Future", parts: [] }));
  assert.ok(unsupported.document);
  assert.deepEqual(unsupported.diagnostics.map(({ code }) => code), ["UNSUPPORTED_SCHEMA_VERSION", "SCORE_WITHOUT_PART"]);
});

test("reports deterministic diagnostics for invalid semantic values", () => {
  const original = createScore({ id: "invalid-values" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    title: "",
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          clef: { sign: "G", line: 0 },
          tempo: { beatsPerMinute: 0, beatUnit: 0 },
          voices: [{
            ...measure.voices[0],
            events: [{
              kind: "note",
              id: "invalid-note",
              duration: { numerator: 1, denominator: 4 },
              pitch: { step: "H", alter: Number.NaN, octave: 4.5 },
              tuplet: { actual: 0, normal: 3 },
            }],
          }],
        }],
      }],
    }],
  };

  assert.deepEqual(
    validateScore(document).map(({ code }) => code),
    [
      "EMPTY_SCORE_TITLE",
      "INVALID_INTEGER",
      "INVALID_TEMPO",
      "INVALID_INTEGER",
      "INVALID_TUPLET_RATIO",
      "INVALID_PITCH_STEP",
      "INVALID_PITCH_ALTER",
      "INVALID_PITCH_OCTAVE",
    ],
  );
});

test("validates direction identity and empty direction values", () => {
  const original = createScore({ id: "direction-score" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          directions: [
            { id: "direction-1", kind: "text", value: "" },
            { id: "direction-1", kind: "dynamic", value: "mf" },
          ],
        }],
      }],
    }],
  };

  assert.deepEqual(validateScore(document).map(({ code }) => code), ["EMPTY_DIRECTION", "DUPLICATE_ID"]);
});

test("validates dynamic hairpin identity, number, span, measure bounds, and placement", () => {
  const original = createScore({ id: "hairpin-validation-score" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          hairpins: [
            { id: "bad-number", number: 0, type: "crescendo", startPosition: { numerator: 0, denominator: 1 }, endPosition: { numerator: 1, denominator: 4 }, placement: "middle" },
            { id: "outside", number: 1, type: "crescendo", startPosition: { numerator: 0, denominator: 1 }, endPosition: { numerator: 5, denominator: 4 } },
            { id: "empty", number: 2, type: "diminuendo", startPosition: { numerator: 1, denominator: 2 }, endPosition: { numerator: 1, denominator: 2 } },
            { id: "same-number-a", number: 3, type: "crescendo", startPosition: { numerator: 0, denominator: 1 }, endPosition: { numerator: 1, denominator: 2 } },
            { id: "same-number-b", number: 3, type: "diminuendo", startPosition: { numerator: 1, denominator: 4 }, endPosition: { numerator: 3, denominator: 4 } },
          ],
        }],
      }],
    }],
  };

  assert.deepEqual(validateScore(document).map(({ code }) => code), [
    "INVALID_HAIRPIN_NUMBER",
    "INVALID_HAIRPIN_PLACEMENT",
    "HAIRPIN_OUTSIDE_MEASURE",
    "INVALID_HAIRPIN_SPAN",
    "OVERLAPPING_HAIRPIN_NUMBER",
  ]);
});

test("rejects invalid event onset metadata", () => {
  const original = createScore({ id: "onset-score" });
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{
            ...measure.voices[0],
            events: [{ id: "note-1", kind: "note", onset: -1, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 } }],
          }],
        }],
      }],
    }],
  };

  assert.deepEqual(validateScore(document).map(({ code }) => code), ["INVALID_EVENT_ONSET"]);
});


test("rejects chord tie metadata that does not align with pitch tones", () => {
  const document = createScore();
  const { parts } = document;
  const part = parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  const invalid = {
    ...document,
    parts: [{ ...part, staves: [{ ...staff, measures: [{ ...measure, voices: [{ ...voice, events: [{
      kind: "chord", id: "chord-1", duration: { numerator: 1, denominator: 4 },
      pitches: [{ step: "C", alter: 0, octave: 4 }, { step: "E", alter: 0, octave: 4 }],
      pitchTies: [{ tieStart: true }],
    }] }] }] }] }],
  };
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_CHORD_TIES"));
});

test("diagnoses unsupported runtime event kinds without throwing", () => {
  const document = createScore({ id: "unsupported-event" });
  const measure = document.parts[0].staves[0].measures[0];
  const malformed = {
    ...document,
    parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [{
      ...measure,
      voices: [{ ...measure.voices[0], events: [{ id: "mystery", kind: "grace-note" }] }],
    }] }] }],
  };
  assert.deepEqual(validateScore(malformed).map(({ code }) => code), ["UNSUPPORTED_EVENT_KIND"]);
});

test("diagnoses malformed runtime duration without throwing", () => {
  const document = createScore({ id: "malformed-duration" });
  const measure = document.parts[0].staves[0].measures[0];
  const malformed = {
    ...document,
    parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [{
      ...measure,
      voices: [{ ...measure.voices[0], events: [{ id: "bad-duration", kind: "rest", duration: null }] }],
    }] }] }],
  };
  assert.deepEqual(validateScore(malformed).map(({ code }) => code), ["INVALID_DURATION"]);
});

test("diagnoses unsupported direction kinds and placements", () => {
  const document = createScore({ id: "bad-direction" });
  const measure = document.parts[0].staves[0].measures[0];
  const invalid = {
    ...document,
    parts: [{ ...document.parts[0], staves: [{ ...document.parts[0].staves[0], measures: [{
      ...measure,
      directions: [{ id: "direction-1", kind: "rehearsal", value: "A", placement: "side" }],
    }] }] }],
  };
  assert.deepEqual(validateScore(invalid).map(({ code }) => code), ["UNSUPPORTED_DIRECTION_KIND", "INVALID_DIRECTION_PLACEMENT"]);
});
