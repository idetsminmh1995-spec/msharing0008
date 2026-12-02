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
