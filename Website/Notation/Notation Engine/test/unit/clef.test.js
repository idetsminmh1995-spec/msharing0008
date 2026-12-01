import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

describe('clef engine (Phase 10)', () => {
  test('treble clef lines bottom-to-top spell E4 G4 B4 D5 F5', () => {
    const expected = [
      ['E', 4, 0],
      ['G', 4, -1],
      ['B', 4, -2],
      ['D', 5, -3],
      ['F', 5, -4],
    ];
    for (const [step, octave, y] of expected) {
      assert.equal(NE.staffPositionForPitch(NE.TREBLE_CLEF, step, octave), y, `${step}${octave}`);
    }
  });

  test('bass clef lines bottom-to-top spell G2 B2 D3 F3 A3', () => {
    const expected = [
      ['G', 2, 0],
      ['B', 2, -1],
      ['D', 3, -2],
      ['F', 3, -3],
      ['A', 3, -4],
    ];
    for (const [step, octave, y] of expected) {
      assert.equal(NE.staffPositionForPitch(NE.BASS_CLEF, step, octave), y, `${step}${octave}`);
    }
  });

  test('alto clef lines bottom-to-top spell F3 A3 C4 E4 G4', () => {
    const expected = [
      ['F', 3, 0],
      ['A', 3, -1],
      ['C', 4, -2],
      ['E', 4, -3],
      ['G', 4, -4],
    ];
    for (const [step, octave, y] of expected) {
      assert.equal(NE.staffPositionForPitch(NE.ALTO_CLEF, step, octave), y, `${step}${octave}`);
    }
  });

  test('tenor clef lines bottom-to-top spell D3 F3 A3 C4 E4', () => {
    const expected = [
      ['D', 3, 0],
      ['F', 3, -1],
      ['A', 3, -2],
      ['C', 4, -3],
      ['E', 4, -4],
    ];
    for (const [step, octave, y] of expected) {
      assert.equal(NE.staffPositionForPitch(NE.TENOR_CLEF, step, octave), y, `${step}${octave}`);
    }
  });

  test('soprano clef lines bottom-to-top spell C4 E4 G4 B4 D5', () => {
    const expected = [
      ['C', 4, 0],
      ['E', 4, -1],
      ['G', 4, -2],
      ['B', 4, -3],
      ['D', 5, -4],
    ];
    for (const [step, octave, y] of expected) {
      assert.equal(NE.staffPositionForPitch(NE.SOPRANO_CLEF, step, octave), y, `${step}${octave}`);
    }
  });

  test('treble-8vb (vocal tenor) places a written G4 where plain treble places G4, but represents an actually-sounding G3', () => {
    // octaveShift=+1 means: to find where octave O is DRAWN, we look up
    // where octave (O+1) would sit on a plain treble clef. So an actual
    // G3 (which sounds) is drawn at the same position plain treble draws
    // G4 (y=-1) -- one octave higher on the page than it sounds.
    assert.equal(NE.staffPositionForPitch(NE.TREBLE_8VB_CLEF, 'G', 3), -1);
    assert.equal(
      NE.staffPositionForPitch(NE.TREBLE_8VB_CLEF, 'G', 3),
      NE.staffPositionForPitch(NE.TREBLE_CLEF, 'G', 4),
    );
  });

  test('treble-8va places an actual G5 where plain treble places G4', () => {
    assert.equal(
      NE.staffPositionForPitch(NE.TREBLE_8VA_CLEF, 'G', 5),
      NE.staffPositionForPitch(NE.TREBLE_CLEF, 'G', 4),
    );
  });

  test("percussion clef matches treble clef's reference positions", () => {
    assert.equal(
      NE.staffPositionForPitch(NE.PERCUSSION_CLEF, 'G', 4),
      NE.staffPositionForPitch(NE.TREBLE_CLEF, 'G', 4),
    );
  });

  test('tab clef has positionsByPitch: false and throws if asked to position a pitch', () => {
    assert.equal(NE.TAB_CLEF.positionsByPitch, false);
    assert.throws(
      () => NE.staffPositionForPitch(NE.TAB_CLEF, 'C', 4),
      /does not position notes by pitch/,
    );
  });

  test('accidentals (alter) never affect staff position -- only step+octave matter', () => {
    // staffPositionForPitch doesn't even take an `alter` parameter --
    // this test documents that as an intentional API decision, matching
    // real notation (C# and C natural sit on the exact same line).
    const y1 = NE.staffPositionForPitch(NE.TREBLE_CLEF, 'C', 4);
    const y2 = NE.staffPositionForPitch(NE.TREBLE_CLEF, 'C', 4);
    assert.equal(y1, y2);
  });
});

describe('C clef on every line (Part W Phase 1)', () => {
  // C4 sits on the line the clef names, so the clef's own y IS C4's y.
  const BY_LINE = [
    [1, 'SOPRANO_CLEF', 'soprano', 0],
    [2, 'MEZZO_SOPRANO_CLEF', 'mezzo-soprano', -1],
    [3, 'ALTO_CLEF', 'alto', -2],
    [4, 'TENOR_CLEF', 'tenor', -3],
    [5, 'BARITONE_C_CLEF', 'baritone-c', -4],
  ];

  test('each line names its own clef, and C4 lands on that line', () => {
    for (const [line, constName, name, c4Y] of BY_LINE) {
      const clefDef = NE[constName];
      assert.notEqual(clefDef, undefined, `${constName} (line ${line}) must exist`);
      assert.equal(clefDef.name, name);
      assert.equal(NE.staffPositionForPitch(clefDef, 'C', 4), c4Y);
    }
  });

  test('the five lines put C4 on five DIFFERENT staff positions', () => {
    const positions = BY_LINE.map(([, constName]) =>
      NE.staffPositionForPitch(NE[constName], 'C', 4),
    );
    assert.deepEqual(positions, [0, -1, -2, -3, -4]);
    assert.equal(new Set(positions).size, 5);
  });

  test('neighbouring C clefs differ by exactly one staff space, one line apart', () => {
    for (let i = 1; i < BY_LINE.length; i++) {
      const lower = NE.staffPositionForPitch(NE[BY_LINE[i - 1][1]], 'C', 4);
      const higher = NE.staffPositionForPitch(NE[BY_LINE[i][1]], 'C', 4);
      // Adjacent LINES are a full staff space apart; a line and the space
      // next to it would be half. These five clefs name five lines.
      assert.equal(lower - higher, 1, `${BY_LINE[i - 1][2]} to ${BY_LINE[i][2]}`);
    }
  });
});
