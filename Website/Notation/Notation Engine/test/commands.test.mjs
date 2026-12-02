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


test("adds and removes parts, staves, measures, and voices immutably", async () => {
  const { document, part, staff, measure, voice } = target();
  const newVoice = { id: "voice-2", events: [] };
  const addV = applyCommand(document, { type: "add-voice", measureId: measure.id, voice: newVoice, index: 0 });
  assert.equal(addV.applied, true);
  assert.deepEqual(addV.document.parts[0].staves[0].measures[0].voices.map((item) => item.id), ["voice-2", voice.id]);
  const remV = applyCommand(addV.document, { type: "remove-voice", voiceId: newVoice.id });
  assert.equal(remV.applied, true);
  const newMeasure = { ...measure, id: "measure-2", number: 2, voices: [{ ...voice, id: "voice-3" }] };
  const addM = applyCommand(remV.document, { type: "add-measure", staffId: staff.id, measure: newMeasure });
  assert.equal(addM.applied, true);
  assert.equal(addM.document.parts[0].staves[0].measures.length, 2);
  const remM = applyCommand(addM.document, { type: "remove-measure", measureId: newMeasure.id });
  assert.equal(remM.applied, true);
  const newStaff = { ...staff, id: "staff-2", name: "Second", measures: [{ ...measure, id: "measure-3", voices: [{ ...voice, id: "voice-4" }] }] };
  const addS = applyCommand(remM.document, { type: "add-staff", partId: part.id, staff: newStaff });
  assert.equal(addS.applied, true);
  const remS = applyCommand(addS.document, { type: "remove-staff", staffId: newStaff.id });
  assert.equal(remS.applied, true);
  const newPart = { ...part, id: "part-2", name: "Second", staves: [{ ...staff, id: "staff-3", measures: [{ ...measure, id: "measure-4", voices: [{ ...voice, id: "voice-5" }] }] }] };
  const addP = applyCommand(remS.document, { type: "add-part", part: newPart });
  assert.equal(addP.applied, true);
  const remP = applyCommand(addP.document, { type: "remove-part", partId: newPart.id });
  assert.equal(remP.applied, true);
  assert.deepEqual(remP.document, document);
  assert.deepEqual(document.parts[0].staves[0].measures[0].voices, [voice]);
});

test("rejects removal of minimum structure and duplicate structural IDs atomically", () => {
  const { document, part, staff, measure, voice } = target();
  for (const command of [
    { type: "remove-part", partId: part.id },
    { type: "remove-staff", staffId: staff.id },
    { type: "remove-measure", measureId: measure.id },
    { type: "remove-voice", voiceId: voice.id },
  ]) {
    const result = applyCommand(document, command);
    assert.equal(result.applied, false);
    assert.equal(result.document, document);
    assert.equal(result.diagnostics[0]?.code, "COMMAND_MINIMUM_STRUCTURE");
  }
  const duplicate = applyCommand(document, { type: "add-voice", measureId: measure.id, voice: voice });
  assert.equal(duplicate.applied, false);
  assert.equal(duplicate.document, document);
  assert.equal(duplicate.diagnostics[0]?.code, "COMMAND_ID_CONFLICT");
});

test("round-trips structural command variants in the versioned envelope", async () => {
  const { parseCommand, serializeCommand } = await import("../dist/index.js");
  const { part, staff, measure, voice } = target();
  const commands = [
    { type: "add-part", part }, { type: "remove-part", partId: part.id },
    { type: "add-staff", partId: part.id, staff }, { type: "remove-staff", staffId: staff.id },
    { type: "add-measure", staffId: staff.id, measure }, { type: "remove-measure", measureId: measure.id },
    { type: "add-voice", measureId: measure.id, voice }, { type: "remove-voice", voiceId: voice.id },
  ];
  for (const command of commands) assert.deepEqual(parseCommand(serializeCommand(command)), { command, diagnostics: [] });
});

test("adds, updates, and removes dynamic/text directions immutably", async () => {
  const { document, measure } = target();
  const dynamic = { id: "direction-1", kind: "dynamic", value: "p", placement: "below" };
  const added = applyCommand(document, { type: "add-direction", measureId: measure.id, direction: dynamic });
  assert.equal(added.applied, true);
  const updated = applyCommand(added.document, { type: "update-direction", directionId: dynamic.id, changes: { value: "ff", placement: "above" } });
  assert.equal(updated.applied, true);
  assert.deepEqual(updated.document.parts[0].staves[0].measures[0].directions, [{ ...dynamic, value: "ff", placement: "above" }]);
  const rejected = applyCommand(updated.document, { type: "update-direction", directionId: dynamic.id, changes: { value: "  " } });
  assert.equal(rejected.applied, false);
  assert.equal(rejected.document, updated.document);
  assert.equal(rejected.diagnostics[0]?.code, "COMMAND_INVALID_METADATA");
  const removed = applyCommand(updated.document, { type: "remove-direction", directionId: dynamic.id });
  assert.equal(removed.applied, true);
  assert.deepEqual(removed.document.parts[0].staves[0].measures[0].directions, []);
  assert.equal(document.parts[0].staves[0].measures[0].directions, undefined);
});

test("round-trips direction command variants in the versioned envelope", async () => {
  const { parseCommand, serializeCommand } = await import("../dist/index.js");
  const commands = [
    { type: "add-direction", measureId: "measure-1", direction: { id: "d1", kind: "text", value: "dolce" }, index: 0 },
    { type: "update-direction", directionId: "d1", changes: { kind: "dynamic", value: "mf", placement: "above" } },
    { type: "remove-direction", directionId: "d1" },
  ];
  for (const command of commands) {
    const serialized = serializeCommand(command);
    const envelope = JSON.parse(serialized);
    assert.equal(envelope.format, "m-sharing-notation-command");
    assert.equal(envelope.version, 1);
    assert.deepEqual(parseCommand(serialized), { command, diagnostics: [] });
  }
});


test("serializes chord events with per-pitch ties", async () => {
  const { parseCommand, serializeCommand } = await import("../dist/index.js");
  const command = {
    type: "insert-event", partId: "p", staffId: "s", measureId: "m", voiceId: "v",
    event: { kind: "chord", id: "c", duration: { numerator: 1, denominator: 4 }, pitches: [{ step: "C", alter: 0, octave: 4 }, { step: "G", alter: 0, octave: 4 }], pitchTies: [{ tieStart: true }, {}] },
  };
  assert.deepEqual(parseCommand(serializeCommand(command)), { command, diagnostics: [] });
});
