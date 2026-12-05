import assert from "node:assert/strict";
import test from "node:test";
import { parseMusicXml, traverseScore } from "../dist/index.js";

const source = `<score-partwise version="4.0"><part id="P1">
  <measure number="1"><barline location="left"><repeat direction="forward"/></barline><note><rest/><duration>1</duration></note></measure>
  <measure number="2"><note><rest/><duration>1</duration></note></measure>
  <measure number="3"><barline location="left"><ending number="1" type="start"/></barline><note><rest/><duration>1</duration></note></measure>
  <measure number="4"><barline location="left"><ending number="1" type="stop"/></barline><barline location="right"><repeat direction="backward" times="2"/></barline><note><rest/><duration>1</duration></note></measure>
  <measure number="5"><direction><direction-type><segno/></direction-type></direction><note><rest/><duration>1</duration></note></measure>
  <measure number="6"><barline location="left"><ending number="2" type="start"/></barline><direction><direction-type><coda/></direction-type></direction><note><rest/><duration>1</duration></note></measure>
  <measure number="7"><barline location="left"><ending number="2" type="stop"/></barline><note><rest/><duration>1</duration></note></measure>
</part></score-partwise>`;

test("traverses the bounded repeat/ending subset and resolves segno/coda targets", () => {
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  const result = traverseScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.parts[0].visits.map(({ measureNumber, iteration }) => [measureNumber, iteration]), [
    [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [5, 2], [6, 2], [7, 2],
  ]);
  assert.deepEqual(result.parts[0].targets.map(({ kind, measureNumber }) => [kind, measureNumber]), [["segno", 5], ["coda", 6]]);
  const fromSegno = traverseScore(parsed.document, { startAt: "segno" });
  assert.deepEqual(fromSegno.parts[0].visits.map(({ measureNumber }) => measureNumber), [5, 6, 7]);
});

test("reports missing segno and repeat targets deterministically", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure number="1"><barline location="right"><repeat direction="backward"/></barline><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  const result = traverseScore(parsed.document, { startAt: "segno" });
  assert.deepEqual(result.diagnostics.map(({ code }) => code), ["NAVIGATION_SEGNO_TARGET_NOT_FOUND", "NAVIGATION_REPEAT_WITHOUT_START"]);
});
