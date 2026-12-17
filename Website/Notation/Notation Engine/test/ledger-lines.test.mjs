import assert from "node:assert/strict";
import test from "node:test";
import { layoutScore, readMusicXml } from "../dist/index.js";

function trebleScore(notes) {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${notes.map(([step, octave]) => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>`).join("")}</measure></part></score-partwise>`;
  return layoutScore(readMusicXml(xml).score);
}

test("ledger lines are drawn one staff line apart above and below the staff", () => {
  const layout = trebleScore([["C", 4], ["A", 3], ["A", 5], ["C", 6]]);
  const staff = layout.staves[0];
  assert.ok(staff !== undefined);
  const byPitch = new Map(layout.events.map((event) => [event.noteheads[0]?.pitch, event]));
  const expected = {
    C4: [staff.y + 5 * staff.lineSpacing],
    A3: [staff.y + 5 * staff.lineSpacing, staff.y + 6 * staff.lineSpacing],
    A5: [staff.y - staff.lineSpacing],
    C6: [staff.y - staff.lineSpacing, staff.y - 2 * staff.lineSpacing],
  };
  for (const [pitch, lines] of Object.entries(expected)) {
    const event = byPitch.get(pitch);
    assert.ok(event !== undefined, `${pitch} is missing from the layout`);
    assert.deepEqual([...event.ledgerLines.map((line) => line.y)].sort((left, right) => left - right), [...lines].sort((left, right) => left - right), `${pitch} ledger line positions`);
    assert.equal(event.ledgerLines.length, lines.length, `${pitch} ledger line count`);
  }
});

test("a note in the space just outside the staff gets no ledger line", () => {
  const layout = trebleScore([["G", 5], ["D", 4]]);
  for (const event of layout.events) {
    assert.equal(event.ledgerLines.length, 0, `${event.noteheads[0]?.pitch} should not need a ledger line`);
  }
});
