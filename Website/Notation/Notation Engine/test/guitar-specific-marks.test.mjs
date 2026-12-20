import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicXml, renderSvg } from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

function score(technical, { tuning = true, capo = true } = {}) {
  const details = tuning ? `<staff-details><staff-lines>6</staff-lines>${[["E", 2], ["A", 2], ["D", 3], ["G", 3], ["B", 3], ["E", 4]].map(([step, octave], index) => `<staff-tuning line="${index + 1}"><tuning-step>${step}</tuning-step><tuning-octave>${octave}</tuning-octave></staff-tuning>`).join("")}${capo ? "<capo>2</capo>" : ""}</staff-details>` : "";
  return `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-unit>4</beat-unit></time><clef><sign>TAB</sign><line>5</line></clef>${details}</attributes><note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>0</fret>${technical}</technical></notations></note></measure></part></score-partwise>`;
}

test("fingering, pick direction and rasgueado reach the model and the SVG", () => {
  const cases = [
    ["<fingering>1</fingering>", "fingering", "1"],
    ["<arrow><arrow-direction>up</arrow-direction></arrow>", "pick-up", "∨"],
    ["<arrow><arrow-direction>down</arrow-direction></arrow>", "pick-down", "∧"],
    ["<other-technical>rasgueado</other-technical>", "rasgueado", "Rasg."],
  ];
  for (const [technical, kind, text] of cases) {
    const result = readMusicXml(score(technical));
    assert.ok(result.score, `${kind} did not read`);
    const event = result.score.parts[0].staves[0].measures[0].voices[0].events[0];
    if (kind === "fingering") assert.deepEqual(event.fingering, ["1"]);
    else assert.ok(event.guitarTechniques.some((technique) => technique.kind === kind), `${kind} is missing from the model`);
    const svg = renderSvg(result.score, { glyphs });
    assert.ok(svg.includes(`>${text}<`), `${kind} mark ${text} is missing from the SVG`);
  }
});

test("capo and tuning are drawn as part text", () => {
  const result = readMusicXml(score("<fingering>1</fingering>"));
  assert.ok(result.score);
  assert.equal(result.score.parts[0].stringSetup?.capo, 2);
  const layout = layoutScore(result.score);
  const part = layout.symbols.find((symbol) => symbol.kind === "text" && symbol.text?.includes("Capo"));
  assert.ok(part?.text?.includes("Capo 2"), `capo is missing from ${part?.text}`);
  assert.ok(part.text.includes("E2 A2 D3 G3 B3 E4"), `tuning is missing from ${part.text}`);
});

test("an arrow without a direction emits a diagnostic instead of disappearing", () => {
  const result = readMusicXml(score("<arrow/>"));
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_GUITAR_TECHNIQUE"));
});
