import assert from "node:assert/strict";
import test from "node:test";
import { layoutScore, readMusicXml } from "../dist/index.js";

function source(placement) {
  const slur = placement === "below" ? '<slur type="start" number="1" placement="below"/>' : '<slur type="start" number="1"/>';
  return `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Violin</part-name></score-part></part-list><part id="P1"><measure number="1">
    <attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><beam number="1">begin</beam><notations>${slur}</notations></note>
    <note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><beam number="1">continue</beam></note>
    <note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><beam number="1">continue</beam></note>
    <note><pitch><step>F</step><octave>5</octave></pitch><duration>2</duration><voice>1</voice><type>eighth</type><beam number="1">end</beam><notations><slur type="stop" number="1"/></notations></note>
  </measure></part></score-partwise>`;
}

function pointSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSquared));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

for (const placement of ["above", "below"]) {
  test(`a ${placement} slur clears beams, stems and noteheads`, () => {
    const layout = layoutScore(readMusicXml(source(placement)).score);
    const slur = layout.spans.find((span) => span.kind === "slur");
    assert.ok(slur !== undefined);
    const below = slur.height < 0 || slur.placement === "below";
    const controlY = below ? Math.max(slur.y1, slur.y2) + Math.abs(slur.height) : Math.min(slur.y1, slur.y2) - Math.abs(slur.height);
    const points = Array.from({ length: 101 }, (_, index) => {
      const t = index / 100;
      const x = (1 - t) * (1 - t) * slur.x1 + 2 * (1 - t) * t * ((slur.x1 + slur.x2) / 2) + t * t * slur.x2;
      const y = (1 - t) * (1 - t) * slur.y1 + 2 * (1 - t) * t * controlY + t * t * slur.y2;
      return { x, y };
    });
    for (const beam of layout.beams) {
      for (const point of points) {
        assert.ok(pointSegmentDistance(point.x, point.y, beam.x1, beam.y1, beam.x2, beam.y2) > 0.12, `slur crosses a beam at ${point.x.toFixed(2)}`);
      }
    }
    for (const event of layout.events) {
      for (const head of event.noteheads) {
        const left = head.x + head.bBox.bBoxSW[0];
        const right = head.x + head.bBox.bBoxNE[0];
        const top = head.y - head.bBox.bBoxNE[1];
        const bottom = head.y - head.bBox.bBoxSW[1];
        for (const point of points) {
          const insideX = point.x > left - 0.08 && point.x < right + 0.08;
          const insideY = point.y > top - 0.08 && point.y < bottom + 0.08;
          assert.equal(insideX && insideY, false, `slur crosses a notehead at ${point.x.toFixed(2)}`);
        }
      }
      if (event.stem !== undefined) {
        for (const point of points) {
          assert.ok(pointSegmentDistance(point.x, point.y, event.stem.x, event.stem.y1, event.stem.x, event.stem.y2) > 0.12, `slur crosses a stem at ${point.x.toFixed(2)}`);
        }
      }
    }
  });
}
