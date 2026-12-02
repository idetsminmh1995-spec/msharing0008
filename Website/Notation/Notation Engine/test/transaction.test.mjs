import assert from "node:assert/strict";
import test from "node:test";
import { applyTransaction, createScore } from "../dist/index.js";

function context() {
  const document = createScore({ id: "transaction-score" });
  const part = document.parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  return { document, part, staff, measure, voice };
}

const note = (id) => ({
  kind: "note",
  id,
  duration: { numerator: 1, denominator: 4 },
  pitch: { step: "C", alter: 0, octave: 4 },
});

test("commits a compound transaction as one resulting document", () => {
  const { document, part, staff, measure, voice } = context();
  const result = applyTransaction(document, [
    { type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id, voiceId: voice.id, event: note("note-1") },
    { type: "rename-staff", staffId: staff.id, name: "Violin" },
    { type: "label-voice", voiceId: voice.id, label: "Solo" },
  ]);
  assert.equal(result.applied, true);
  assert.notEqual(result.document, document);
  assert.equal(result.document.parts[0].staves[0].name, "Violin");
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].label, "Solo");
  assert.deepEqual(result.document.parts[0].staves[0].measures[0].voices[0].events.map(({ id }) => id), ["note-1"]);
  assert.deepEqual(document.parts[0].staves[0].measures[0].voices[0].events, []);
});

test("rolls back all earlier commands when any later command fails", () => {
  const { document, part, staff, measure, voice } = context();
  const result = applyTransaction(document, [
    { type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id, voiceId: voice.id, event: note("note-1") },
    { type: "delete-event", eventId: "missing" },
  ]);
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics[0]?.code, "TRANSACTION_ABORTED");
  assert.equal(result.diagnostics.some(({ code }) => code === "COMMAND_TARGET_NOT_FOUND"), true);
  assert.deepEqual(document.parts[0].staves[0].measures[0].voices[0].events, []);
});

test("rejects an empty transaction without changing the document", () => {
  const { document } = context();
  const result = applyTransaction(document, []);
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics[0]?.code, "TRANSACTION_EMPTY");
});

test("rejects a non-array command collection without throwing", () => {
  const { document } = context();
  const result = applyTransaction(document, null);
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics[0]?.code, "TRANSACTION_INVALID_COMMANDS");
});

test("rolls back and reports a malformed command that throws during evaluation", () => {
  const { document, part, staff, measure, voice } = context();
  const result = applyTransaction(document, [
    { type: "insert-event", partId: part.id, staffId: staff.id, measureId: measure.id, voiceId: voice.id, event: note("note-1") },
    null,
  ]);
  assert.equal(result.applied, false);
  assert.equal(result.document, document);
  assert.equal(result.diagnostics[0]?.code, "TRANSACTION_ABORTED");
  assert.equal(result.diagnostics[1]?.code, "TRANSACTION_COMMAND_FAILED");
});
