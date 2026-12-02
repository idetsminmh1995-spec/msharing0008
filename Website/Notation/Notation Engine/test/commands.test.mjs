import assert from "node:assert/strict";
import test from "node:test";
import { applyCommand, createScore } from "../dist/index.js";

const note = (id, step = "C") => ({
  kind: "note",
  id,
  duration: { numerator: 1, denominator: 4 },
  pitch: { step, alter: 0, octave: 4 },
});

function target() {
  const document = createScore({ id: "command-score" });
  const part = document.parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  return { document, part, staff, measure, voice };
}

test("inserts an event immutably at a requested voice index", () => {
  const { document, part, staff, measure, voice } = target();
  const result = applyCommand(document, {
    type: "insert-event",
    partId: part.id,
    staffId: staff.id,
    measureId: measure.id,
    voiceId: voice.id,
    event: note("note-1"),
    index: 0,
  });

  assert.equal(result.applied, true);
  assert.notEqual(result.document, document);
  assert.equal(document.parts[0].staves[0].measures[0].voices[0].events.length, 0);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events.map(({ id }) => id), ["note-1"]);
});

test("deletes and replaces events through stable event ids", () => {
  const inserted = target();
  const afterInsert = applyCommand(inserted.document, {
    type: "insert-event",
    partId: inserted.part.id,
    staffId: inserted.staff.id,
    measureId: inserted.measure.id,
    voiceId: inserted.voice.id,
    event: note("note-1"),
  });
  const afterReplace = applyCommand(afterInsert.document, {
    type: "replace-event",
    eventId: "note-1",
    event: note("note-1", "E"),
  });
  assert.equal(afterReplace.applied, true);
  assert.equal(afterReplace.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "E");

  const afterDelete = applyCommand(afterReplace.document, { type: "delete-event", eventId: "note-1" });
  assert.equal(afterDelete.applied, true);
  assert.deepEqual(afterDelete.document.parts[0].staves[0].measures[0].voices[0].events, []);
});

test("rejects missing targets and preserves the original document identity", () => {
  const { document } = target();
  const result = applyCommand(document, { type: "delete-event", eventId: "missing" });
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics[0]?.code, "COMMAND_TARGET_NOT_FOUND");
});

test("rolls back a command when the candidate document is invalid", () => {
  const { document, part, staff, measure, voice } = target();
  const result = applyCommand(document, {
    type: "insert-event",
    partId: part.id,
    staffId: staff.id,
    measureId: measure.id,
    voiceId: voice.id,
    event: { ...note("overfull"), duration: { numerator: 5, denominator: 4 } },
  });
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics.some(({ code }) => code === "MEASURE_OVERFULL"), true);
  assert.deepEqual(voice.events, []);
});

test("rejects duplicate event ids before changing the document", () => {
  const first = target();
  const inserted = applyCommand(first.document, {
    type: "insert-event",
    partId: first.part.id,
    staffId: first.staff.id,
    measureId: first.measure.id,
    voiceId: first.voice.id,
    event: note("note-1"),
  });
  const second = applyCommand(inserted.document, {
    type: "insert-event",
    partId: first.part.id,
    staffId: first.staff.id,
    measureId: first.measure.id,
    voiceId: first.voice.id,
    event: note("note-1"),
  });
  assert.equal(second.applied, false);
  assert.equal(second.document, inserted.document);
  assert.equal(second.diagnostics[0]?.code, "COMMAND_ID_CONFLICT");
});

test("serializes commands canonically and parses them back", async () => {
  const { parseCommand, serializeCommand } = await import("../dist/index.js");
  const command = { type: "update-measure", measureId: "measure-1", changes: { tempo: { beatUnit: 4, beatsPerMinute: 96 }, meter: { beatUnit: 4, beats: 3 } } };
  const serialized = serializeCommand(command);
  assert.equal(serialized, '{"command":{"changes":{"meter":{"beatUnit":4,"beats":3},"tempo":{"beatUnit":4,"beatsPerMinute":96}},"measureId":"measure-1","type":"update-measure"},"format":"m-sharing-notation-command","version":1}');
  assert.deepEqual(parseCommand(serialized), { command: JSON.parse(serialized).command, diagnostics: [] });
  assert.equal(serializeCommand(parseCommand(serialized).command), serialized);
});

test("rejects malformed and unsupported serialized commands without throwing", async () => {
  const { parseCommand } = await import("../dist/index.js");
  for (const source of [
    "{", "null", "{\"type\":\"unknown\"}", "{\"type\":\"delete-event\"}",
    "{\"type\":\"insert-event\",\"partId\":\"p\",\"staffId\":\"s\",\"measureId\":\"m\",\"voiceId\":\"v\",\"event\":{\"id\":\"n\"}}",
    "{\"type\":\"update-measure\",\"measureId\":\"m\",\"changes\":{\"meter\":null}}",
  ]) {
    const result = parseCommand(source);
    assert.equal(result.command, null);
    assert.equal(result.diagnostics[0]?.code, "COMMAND_INVALID_SERIALIZATION");
  }
});

test("rejects unknown command envelope versions with a stable version diagnostic", async () => {
  const { parseCommand } = await import("../dist/index.js");
  const result = parseCommand('{"format":"m-sharing-notation-command","version":2,"command":{"type":"delete-event","eventId":"n"}}');
  assert.equal(result.command, null);
  assert.equal(result.diagnostics[0]?.code, "COMMAND_UNSUPPORTED_SERIALIZATION_VERSION");
});

test("changes note pitch and event duration immutably", () => {
  const { document, part, staff, measure, voice } = target();
  const inserted = applyCommand(document, {
    type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id,
    voiceId: voice.id, event: note("note-1"),
  });
  const pitched = applyCommand(inserted.document, {
    type: "set-event-pitch", eventId: "note-1", pitch: { step: "F", alter: 1, octave: 5 },
  });
  const lengthened = applyCommand(pitched.document, {
    type: "set-event-duration", eventId: "note-1", duration: { numerator: 1, denominator: 2 },
  });
  assert.equal(pitched.applied, true);
  assert.equal(lengthened.applied, true);
  assert.deepEqual(lengthened.document.parts[0].staves[0].measures[0].voices[0].events[0], {
    ...note("note-1"), pitch: { step: "F", alter: 1, octave: 5 }, duration: { numerator: 1, denominator: 2 },
  });
  assert.equal(document.parts[0].staves[0].measures[0].voices[0].events.length, 0);
});

test("rejects pitch edits for non-note events and rolls back invalid duration changes", () => {
  const { document, part, staff, measure, voice } = target();
  const rest = { kind: "rest", id: "rest-1", duration: { numerator: 1, denominator: 4 } };
  const inserted = applyCommand(document, {
    type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id,
    voiceId: voice.id, event: rest,
  });
  const pitch = applyCommand(inserted.document, {
    type: "set-event-pitch", eventId: rest.id, pitch: { step: "C", alter: 0, octave: 4 },
  });
  assert.equal(pitch.applied, false);
  assert.equal(pitch.document, inserted.document);
  assert.equal(pitch.diagnostics[0]?.code, "COMMAND_EVENT_KIND_MISMATCH");

  const noteAdded = applyCommand(inserted.document, {
    type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id,
    voiceId: voice.id, event: note("note-1"),
  });
  const invalid = applyCommand(noteAdded.document, {
    type: "set-event-duration", eventId: "note-1", duration: { numerator: 5, denominator: 1 },
  });
  assert.equal(invalid.applied, false);
  assert.equal(invalid.document, noteAdded.document);
  assert.equal(invalid.diagnostics.some(({ code }) => code === "MEASURE_OVERFULL"), true);
});

test("moves an event to another voice while preserving its semantic value", () => {
  const { document, part, staff, measure, voice } = target();
  const secondVoice = { id: "voice-2", events: [] };
  const twoVoiceDocument = {
    ...document,
    parts: [{ ...part, staves: [{ ...staff, measures: [{ ...measure, voices: [voice, secondVoice] }] }] }],
  };
  const inserted = applyCommand(twoVoiceDocument, {
    type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id,
    voiceId: voice.id, event: note("note-1"),
  });
  const moved = applyCommand(inserted.document, {
    type: "move-event", eventId: "note-1", partId: part.id, staffId: staff.id,
    measureId: measure.id, voiceId: secondVoice.id, index: 0,
  });
  assert.equal(moved.applied, true);
  assert.deepEqual(moved.document.parts[0].staves[0].measures[0].voices[0].events, []);
  assert.deepEqual(moved.document.parts[0].staves[0].measures[0].voices[1].events, [note("note-1")]);
  assert.deepEqual(inserted.document.parts[0].staves[0].measures[0].voices[0].events, [note("note-1")]);
});

test("changes a selected chord tone by pitch index", () => {
  const { document, part, staff, measure, voice } = target();
  const chord = {
    kind: "chord", id: "chord-1", duration: { numerator: 1, denominator: 4 },
    pitches: [{ step: "C", alter: 0, octave: 4 }, { step: "E", alter: 0, octave: 4 }],
  };
  const inserted = applyCommand(document, {
    type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id,
    voiceId: voice.id, event: chord,
  });
  const result = applyCommand(inserted.document, {
    type: "set-chord-pitch", eventId: chord.id, pitchIndex: 1,
    pitch: { step: "F", alter: 1, octave: 4 },
  });
  assert.equal(result.applied, true);
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events[0].pitches, [
    { step: "C", alter: 0, octave: 4 }, { step: "F", alter: 1, octave: 4 },
  ]);
  const invalidIndex = applyCommand(result.document, {
    type: "set-chord-pitch", eventId: chord.id, pitchIndex: 2,
    pitch: { step: "G", alter: 0, octave: 4 },
  });
  assert.equal(invalidIndex.applied, false);
  assert.equal(invalidIndex.document, result.document);
  assert.equal(invalidIndex.diagnostics[0]?.code, "COMMAND_INVALID_INDEX");
});

test("round-trips the new pitch, duration, chord-pitch, and move command variants", async () => {
  const { parseCommand, serializeCommand } = await import("../dist/index.js");
  const commands = [
    { type: "set-event-pitch", eventId: "note-1", pitch: { step: "D", alter: -1, octave: 5 } },
    { type: "set-chord-pitch", eventId: "chord-1", pitchIndex: 2, pitch: { step: "A", alter: 0, octave: 3 } },
    { type: "set-event-duration", eventId: "rest-1", duration: { numerator: 3, denominator: 8 } },
    { type: "move-event", eventId: "event-1", partId: "part-1", staffId: "staff-1", measureId: "measure-2", voiceId: "voice-1", index: 0 },
  ];
  for (const command of commands) {
    assert.deepEqual(parseCommand(serializeCommand(command)), { command, diagnostics: [] });
  }
});
