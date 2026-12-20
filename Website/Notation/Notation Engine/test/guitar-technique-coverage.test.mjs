import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { GUITAR_GLYPH_HEIGHT } from "../dist/layout/guitar-marks.js";
import {
  createGlyphLibrary,
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderSvg,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const quarter = makeWrittenDuration(4);

function scoreWith(clef, events) {
  const measure = makeMeasure({
    id: "m1", number: "1",
    attributes: makeAttributes({ clef, time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "guitar-technique-coverage", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

function note(id, position, step, octave, extra = {}) {
  return makeNote({ id, position: fraction(position, 4), writtenDuration: quarter, pitch: makePitch(step, 0, octave), string: 1, fret: position, ...extra });
}

function single(extra) {
  return scoreWith(makeClef("G", 2), [note("n1", 0, "E", 4, extra)]);
}

function pair(kind, extra = {}) {
  return scoreWith(makeClef("G", 2), [
    note("n1", 0, "E", 4, { guitarTechniques: [{ kind, type: "start", number: 1, ...extra }] }),
    note("n2", 1, "G", 4, { guitarTechniques: [{ kind, type: "stop", number: 1, ...extra }] }),
  ]);
}

function render(score) {
  return { layout: layoutScore(score), svg: renderSvg(score, { glyphs }) };
}

const MARK_CASES = [
  ["vibrato", { guitarTechniques: [{ kind: "vibrato" }] }, 'transform="translate('],
  ["wide-vibrato", { guitarTechniques: [{ kind: "vibrato", text: "wide" }] }, 'transform="translate('],
  ["slide-in", { guitarTechniques: [{ kind: "slide", text: "in" }] }, ">in<"],
  ["slide-out", { guitarTechniques: [{ kind: "slide", text: "out" }] }, ">out<"],
  ["slide-legato", { guitarTechniques: [{ kind: "slide", text: "legato" }] }, ">legato<"],
  ["shift", { guitarTechniques: [{ kind: "slide", text: "shift" }] }, ">shift<"],
  ["natural-harmonic", { guitarTechniques: [{ kind: "harmonic", text: "natural" }] }, ">natural<"],
  ["artificial-harmonic", { guitarTechniques: [{ kind: "harmonic", text: "artificial" }] }, ">artificial<"],
  ["pinch-harmonic", { guitarTechniques: [{ kind: "harmonic", text: "pinch" }] }, ">pinch<"],
  ["palm-mute", { guitarTechniques: [{ kind: "palm-mute" }] }, ">P.M.<"],
  ["let-ring", { guitarTechniques: [{ kind: "let-ring" }] }, ">let ring<"],
  ["bend", { guitarTechniques: [{ kind: "bend", alter: 2 }] }, 'data-technique="bend"'],
  ["release", { guitarTechniques: [{ kind: "bend", text: "release", alter: 1 }] }, 'data-technique="bend"'],
  ["bend-release", { guitarTechniques: [{ kind: "bend", text: "bend+release", alter: 1 }] }, 'data-technique="bend"'],
  ["whammy", { guitarTechniques: [{ kind: "whammy-bar", alter: -1 }] }, 'data-technique="whammy"'],
  ["tap", { guitarTechniques: [{ kind: "tap" }] }, 'transform="translate('],
  ["dead-note", { guitarTechniques: [{ kind: "dead-note" }] }, 'data-event-kind="note"'],
  ["ghost-note", { guitarTechniques: [{ kind: "ghost-note" }] }, 'data-event-kind="note"'],
  ["trill", { ornaments: ["trill"] }, 'data-ornament="trill"'],
  ["staccato", { articulations: ["staccato"], articulationPlacements: { staccato: "above" } }, 'data-articulation="staccato"'],
  ["accent", { articulations: ["accent"], articulationPlacements: { accent: "above" } }, 'data-articulation="accent"'],
  ["tremolo-picking", { tremolo: { type: "single", marks: 3 } }, 'data-tremolo="3"'],
];

function assertNoNoteheadCollision(layout, name) {
  const heads = layout.events.flatMap((event) => event.noteheads.map((head) => head.y));
  if (heads.length === 0) return;
  const low = Math.min(...heads);
  const high = Math.max(...heads);
  for (const mark of layout.marks) {
    if (mark.kind !== "technique" && mark.kind !== "ornament" && mark.kind !== "articulation") continue;
    if (mark.shape === "bend" || mark.shape === "whammy") continue;
    if (mark.kind === "technique" && mark.glyphName === "guitarVibratoStroke") {
      assert.ok(mark.y < low - 0.2 || mark.y > high + 0.2, `${name} vibrato mark collides with a notehead`);
      continue;
    }
    assert.ok(mark.y < low - 0.2 || mark.y > high + 0.2, `${name} ${mark.kind} ${mark.value} collides with a notehead`);
  }
}

for (const [name, extra, marker] of MARK_CASES) {
  test(`guitar technique ${name} draws in standard and TAB without notehead collision`, () => {
    for (const clef of [makeClef("G", 2), makeClef("TAB", 5)]) {
      const score = scoreWith(clef, [note("n1", 0, "E", 4, extra)]);
      const { layout, svg } = render(score);
      assert.match(svg, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${name} is missing its mark in ${clef.sign} clef`);
      if (name === "vibrato" || name === "wide-vibrato") {
        const mark = layout.marks.find((candidate) => candidate.glyphName === "guitarVibratoStroke");
        assert.ok(mark, `${name} has no vibrato glyph`);
        const bbox = bravura.glyphBBoxes[mark.glyphName];
        assert.ok(Math.abs((bbox.bBoxNE[1] - bbox.bBoxSW[1]) * mark.glyphScale - GUITAR_GLYPH_HEIGHT) <= 1e-6, `${name} vibrato is not ${GUITAR_GLYPH_HEIGHT} high`);
      }
      if (name === "tap") assert.ok(layout.marks.some((candidate) => candidate.glyphName === "guitarRightHandTapping"), "tap has no tapping glyph");
      if (name === "dead-note") {
        if (clef.sign === "TAB") assert.deepEqual(layout.events[0].fretTexts.map((fret) => fret.text), ["x"]);
        else assert.equal(layout.events[0].noteheads[0].glyphName, "noteheadXBlack");
      }
      if (name === "ghost-note") {
        if (clef.sign === "TAB") assert.deepEqual(layout.events[0].fretTexts.map((fret) => fret.text), ["(0)"]);
        else assert.equal(layout.events[0].noteheads[0].parentheses, true);
      }
      if (clef.sign !== "TAB") assertNoNoteheadCollision(layout, `${name} (${clef.sign})`);
    }
  });
}

for (const [name, extra, marker] of [
  ["hammer-on", { kind: "hammer-on" }, 'data-span="hammer-on"'],
  ["pull-off", { kind: "pull-off" }, 'data-span="pull-off"'],
  ["slide", { kind: "slide" }, 'data-span="slide"'],
  ["palm-mute", { kind: "palm-mute" }, 'data-span="palm-mute"'],
  ["let-ring", { kind: "let-ring" }, 'data-span="let-ring"'],
  ["vibrato", { kind: "vibrato" }, 'data-span="vibrato"'],
]) {
  test(`guitar technique ${name} draws a span in standard and TAB without notehead collision`, () => {
    for (const clef of [makeClef("G", 2), makeClef("TAB", 5)]) {
      const score = pair(extra.kind);
      score.parts[0].staves[0].measures[0].attributes = makeAttributes({ clef, time: makeTime(4, 4) });
      const { layout, svg } = render(score);
      assert.match(svg, new RegExp(marker), `${name} span is missing in ${clef.sign} clef`);
      if (clef.sign !== "TAB") assertNoNoteheadCollision(layout, `${name} (${clef.sign})`);
    }
  });
}

test("unknown other-technical labels emit a diagnostic instead of disappearing", async () => {
  const { readMusicXml } = await import("../dist/index.js");
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>1</beats><beat-unit>4</beat-unit></time><clef><sign>TAB</sign><line>5</line></clef></attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>0</fret><other-technical>unknown bowing</other-technical></technical></notations></note></measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_GUITAR_TECHNIQUE"));
});
