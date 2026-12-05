import assert from "node:assert/strict";
import test from "node:test";
import { buildPlaybackPlan, exportMusicXml, parseMusicXml, traverseScore, validateScore } from "../dist/index.js";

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

test("traverses D.C. once and honors Fine only after the jump", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure number="1"><note><rest/><duration>1</duration></note></measure><measure number="2"><direction><sound dacapo="yes"/></direction><note><rest/><duration>1</duration></note></measure><measure number="3"><direction><sound fine="yes"/></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(parsed.document.parts[0].staves[0].measures[1].navigationControls, [{ kind: "da-capo" }]);
  const result = traverseScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.parts[0].visits.map(({ measureNumber }) => measureNumber), [1, 2, 1, 2, 3]);
  const reparsed = parseMusicXml(exportMusicXml(parsed.document).source);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures.map(({ navigationControls }) => navigationControls ?? []), parsed.document.parts[0].staves[0].measures.map(({ navigationControls }) => navigationControls ?? []));
});

test("traverses named D.S. and To Coda controls and resolves named targets", () => {
  const source = `<score-partwise><part id="P1"><measure number="1"><note><rest/><duration>1</duration></note></measure><measure number="2"><direction><direction-type><segno/></direction-type><sound segno="S"/></direction><note><rest/><duration>1</duration></note></measure><measure number="3"><direction><sound dalsegno="S"/></direction><note><rest/><duration>1</duration></note></measure><measure number="4"><direction><sound tocoda="C"/></direction><note><rest/><duration>1</duration></note></measure><measure number="5"><direction><direction-type><coda/></direction-type><sound coda="C"/><sound fine="yes"/></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  const result = traverseScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.parts[0].targets.map(({ kind, targetId }) => [kind, targetId]), [["segno", "S"], ["coda", "C"]]);
  assert.deepEqual(result.parts[0].visits.map(({ measureNumber }) => measureNumber), [1, 2, 3, 2, 3, 4, 5]);
  const roundTrip = parseMusicXml(exportMusicXml(parsed.document).source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(traverseScore(roundTrip.document).parts[0].visits.map(({ measureNumber }) => measureNumber), [1, 2, 3, 2, 3, 4, 5]);
});

test("keeps part visit sequences synchronized when score navigation controls agree", () => {
  const measure = (number, control = "") => `<measure number="${number}">${control}<note><rest/><duration>1</duration></note></measure>`;
  const source = `<score-partwise><part id="P1">${measure(1)}${measure(2, "<direction><sound dacapo=\"yes\"/></direction>")}${measure(3, "<direction><sound fine=\"yes\"/></direction>")}</part><part id="P2">${measure(1)}${measure(2, "<direction><sound dacapo=\"yes\"/></direction>")}${measure(3, "<direction><sound fine=\"yes\"/></direction>")}</part></score-partwise>`;
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  const result = traverseScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.parts[0].visits.map(({ measureNumber }) => measureNumber), result.parts[1].visits.map(({ measureNumber }) => measureNumber));
});

test("warns deterministically when parts have conflicting playback traversal", () => {
  const source = `<score-partwise><part id="P1"><measure number="1"><direction><sound dacapo="yes"/></direction><note><rest/><duration>1</duration></note></measure></part><part id="P2"><measure number="1"><note><rest/><duration>1</duration></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(source);
  const result = traverseScore(parsed.document);
  assert.deepEqual(result.diagnostics.map(({ code }) => code), ["NAVIGATION_PARTS_OUT_OF_SYNC"]);
  assert.notDeepEqual(result.parts[0].visits, result.parts[1].visits);
});

test("returns per-staff navigation visits and diagnoses unsynchronized staff paths", () => {
  const source = `<score-partwise><part id="P1"><measure number="1"><note><rest/><duration>1</duration></note></measure><measure number="2"><direction><sound dacapo="yes"/></direction><note><rest/><duration>1</duration></note></measure><measure number="3"><direction><sound fine="yes"/></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  const document = structuredClone(parsed.document);
  const primaryStaff = document.parts[0].staves[0];
  const secondStaff = {
    ...primaryStaff,
    id: `${primaryStaff.id}-second`,
    name: `${primaryStaff.name} second`,
    measures: primaryStaff.measures.map((measure) => ({
      ...measure,
      id: `${measure.id}-second`,
      voices: measure.voices.map((voice) => ({
        ...voice,
        id: `${voice.id}-second`,
        events: voice.events.map((event) => ({ ...event, id: `${event.id}-second` })),
      })),
    })),
  };
  document.parts[0].staves.push(secondStaff);
  assert.deepEqual(validateScore(document), []);

  const synchronized = traverseScore(document);
  assert.deepEqual(synchronized.diagnostics, []);
  assert.deepEqual(synchronized.parts[0].staffTraversals.map(({ visits }) => visits.map(({ measureNumber, iteration }) => [measureNumber, iteration])), [
    [[1, 1], [2, 1], [1, 1], [2, 1], [3, 1]],
    [[1, 1], [2, 1], [1, 1], [2, 1], [3, 1]],
  ]);

  const divergent = structuredClone(document);
  for (const measure of divergent.parts[0].staves[1].measures) measure.navigationControls = [];
  const mismatch = traverseScore(divergent);
  assert.deepEqual(mismatch.diagnostics.map(({ code }) => code), ["NAVIGATION_STAVES_OUT_OF_SYNC"]);
  assert.deepEqual(mismatch.parts[0].staffTraversals.map(({ visits }) => visits.map(({ measureNumber }) => measureNumber)), [
    [1, 2, 1, 2, 3],
    [1, 2, 3],
  ]);
  assert.deepEqual(mismatch, traverseScore(divergent));
});

test("builds a host playback plan and reconciles divergent staff paths to the primary traversal", () => {
  const parsed = parseMusicXml(source);
  const document = structuredClone(parsed.document);
  const primaryStaff = document.parts[0].staves[0];
  primaryStaff.measures[3].navigationControls = [{ kind: "da-capo" }];
  primaryStaff.measures[6].navigationControls = [{ kind: "fine" }];
  const secondStaff = {
    ...primaryStaff,
    id: `${primaryStaff.id}-second`,
    measures: primaryStaff.measures.map((measure) => ({
      ...measure,
      id: `${measure.id}-second`,
      navigationControls: [],
    })),
  };
  document.parts[0].staves.push(secondStaff);

  const plan = buildPlaybackPlan(document);
  const part = plan.parts[0];
  assert.equal(part.staffPlans.length, 2);
  assert.equal(part.staffPlans[0].reconciled, false);
  assert.equal(part.staffPlans[1].reconciled, true);
  assert.deepEqual(part.staffPlans[1].visits.map(({ measureNumber, iteration }) => [measureNumber, iteration]), part.visits.map(({ measureNumber, iteration }) => [measureNumber, iteration]));
  assert.ok(part.staffPlans[1].visits.every(({ measureId }) => measureId.endsWith("-second")));
  assert.deepEqual(plan.diagnostics.map(({ code }) => code), ["NAVIGATION_STAVES_OUT_OF_SYNC", "NAVIGATION_STAVES_RECONCILED"]);
  assert.deepEqual(buildPlaybackPlan(document), plan);
});

test("reports a stable error when a secondary staff cannot represent a canonical measure", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure number="1"><note><rest/><duration>1</duration></note></measure><measure number="2"><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  const document = structuredClone(parsed.document);
  const primaryStaff = document.parts[0].staves[0];
  document.parts[0].staves.push({ ...primaryStaff, id: "P1-S2", measures: [{ ...primaryStaff.measures[0], id: "P1-S2-M1", number: 1 }] });
  const plan = buildPlaybackPlan(document);
  assert.deepEqual(plan.parts[0].staffPlans[1].diagnostics.map(({ code }) => code), ["NAVIGATION_STAFF_MEASURE_NOT_FOUND"]);
  assert.deepEqual(plan.diagnostics.map(({ code }) => code), ["NAVIGATION_STAVES_OUT_OF_SYNC", "NAVIGATION_STAFF_MEASURE_NOT_FOUND", "NAVIGATION_STAVES_RECONCILED"]);
});

test("diagnoses malformed MusicXML navigation controls and semantic target combinations", () => {
  const parsed = parseMusicXml(`<score-partwise><part id="P1"><measure number="1"><direction><sound dacapo="sometimes"/></direction><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(parsed.diagnostics.map(({ code }) => code), ["INVALID_NAVIGATION_CONTROL"]);
  const invalid = structuredClone(parsed.document);
  invalid.parts[0].staves[0].measures[0].navigationControls = [{ kind: "fine", targetId: "not-allowed" }];
  assert.ok(validateScore(invalid).some(({ code }) => code === "INVALID_NAVIGATION_TARGET_ID"));
});
