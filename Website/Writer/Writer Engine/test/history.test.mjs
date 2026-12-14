import assert from "node:assert/strict";
import { test } from "node:test";
import { WriterHistory, transposeCommand } from "../history.js";
import * as engine from "../../../Notation/Notation Engine/dist/index.js";

function score() {
  const measure = engine.makeMeasure({
    id: "m1", number: "1", length: engine.fraction(4, 4),
    attributes: engine.makeAttributes({ clef: engine.makeClef("G", 2), key: engine.makeKey(0), time: engine.makeTime(4, 4) }),
    voices: [engine.makeVoice({ id: "v1", number: 1, events: [
      engine.makeNote({ id: "n1", position: engine.fraction(0, 4), writtenDuration: engine.makeWrittenDuration(4), pitch: engine.makePitch("C", 0, 4) }),
    ] })],
  });
  return engine.makeScore({
    id: "s", title: "History",
    parts: [engine.makePart({ id: "p1", name: "Piano", staves: [engine.makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
  });
}

test("WriterHistory owns undo/redo around a Notation transpose transform", () => {
  const history = new WriterHistory(score());
  assert.equal(history.canUndo, false);
  history.execute(transposeCommand(engine, { semitones: 2 }));
  assert.equal(history.canUndo, true);
  assert.equal(history.undoLabel, "Transpose");
  assert.equal(history.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "D");
  history.undo();
  assert.equal(history.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(history.canRedo, true);
  assert.equal(history.redoLabel, "Transpose");
  history.redo();
  assert.equal(history.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "D");
  history.reset(score());
  assert.equal(history.canUndo, false);
  assert.equal(history.canRedo, false);
});

test("transposeCommand requires the Notation Engine data transform", () => {
  assert.throws(() => transposeCommand({}, { semitones: 2 }), /transposeScore/);
});
