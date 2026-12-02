import assert from "node:assert/strict";
import test from "node:test";
import { applyHistoryCommand, applyHistoryTransaction, applyCommand, createHistory, createScore, redo, undo } from "../dist/index.js";

function target() {
  const document = createScore({ id: "history-score" });
  const part = document.parts[0];
  const staff = part.staves[0];
  const measure = staff.measures[0];
  const voice = measure.voices[0];
  return { document, part, staff, measure, voice };
}

test("updates measure, staff, and voice metadata immutably", () => {
  const { document, staff, measure, voice } = target();
  const changedMeasure = applyCommand(document, { type: "update-measure", measureId: measure.id, changes: { meter: { beats: 3, beatUnit: 4 } } });
  assert.equal(changedMeasure.applied, true);
  const changedStaff = applyCommand(changedMeasure.document, { type: "rename-staff", staffId: staff.id, name: "Violin" });
  assert.equal(changedStaff.applied, true);
  const changedVoice = applyCommand(changedStaff.document, { type: "label-voice", voiceId: voice.id, label: "Upper line" });
  assert.equal(changedVoice.applied, true);
  assert.equal(changedVoice.document.parts[0].staves[0].name, "Violin");
  assert.equal(changedVoice.document.parts[0].staves[0].measures[0].meter.beats, 3);
  assert.equal(changedVoice.document.parts[0].staves[0].measures[0].voices[0].label, "Upper line");
  assert.equal(document.parts[0].staves[0].name, "Staff 1");
});

test("rejects invalid metadata atomically", () => {
  const { document, staff, voice } = target();
  const emptyStaff = applyCommand(document, { type: "rename-staff", staffId: staff.id, name: "  " });
  assert.equal(emptyStaff.applied, false);
  assert.equal(emptyStaff.document, document);
  assert.equal(emptyStaff.diagnostics[0]?.code, "COMMAND_INVALID_METADATA");
  const emptyVoice = applyCommand(document, { type: "label-voice", voiceId: voice.id, label: "" });
  assert.equal(emptyVoice.applied, false);
  assert.equal(emptyVoice.document, document);
});

test("applies undo and redo deterministically and clears redo after a new command", () => {
  const { document, part, staff, measure, voice } = target();
  const initial = createHistory(document);
  const first = applyHistoryCommand(initial, { type: "label-voice", voiceId: voice.id, label: "A" });
  assert.equal(first.applied, true);
  const second = applyHistoryCommand(first.history, { type: "rename-staff", staffId: staff.id, name: "Violin" });
  assert.equal(second.history.past.length, 2);
  const undone = undo(second.history);
  assert.equal(undone.present.parts[0].staves[0].name, "Staff 1");
  assert.equal(undone.present.parts[0].staves[0].measures[0].voices[0].label, "A");
  const redone = redo(undone);
  assert.equal(redone.present.parts[0].staves[0].name, "Violin");
  const branched = applyHistoryCommand(undone, { type: "update-measure", measureId: measure.id, changes: { meter: { beats: 3, beatUnit: 4 } } });
  assert.equal(branched.history.future.length, 0);
  assert.equal(redo(branched.history).present, branched.history.present);
});

test("records a compound transaction as one undoable history step", () => {
  const { document, staff, voice } = target();
  const initial = createHistory(document);
  const result = applyHistoryTransaction(initial, [
    { type: "rename-staff", staffId: staff.id, name: "Violin" },
    { type: "label-voice", voiceId: voice.id, label: "Solo" },
  ]);
  assert.equal(result.applied, true);
  assert.equal(result.history.past.length, 1);
  assert.equal(undo(result.history).present, document);
  assert.equal(redo(undo(result.history)).present, result.history.present);
});

test("failed compound transactions preserve history identity", () => {
  const { document, staff } = target();
  const initial = createHistory(document);
  const result = applyHistoryTransaction(initial, [
    { type: "rename-staff", staffId: staff.id, name: "Violin" },
    { type: "rename-staff", staffId: "missing", name: "Viola" },
  ]);
  assert.equal(result.applied, false);
  assert.equal(result.history, initial);
  assert.equal(result.history.present, document);
});
