import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
  fraction,
  layoutScore,
  makeAttributes,
  makeBarline,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeChord,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderLayoutSvg,
  renderPageSvg,
  renderScore,
  renderSvg,
} from "../dist/index.js";

const fontBytes = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(fontBytes);
const quarter = makeWrittenDuration(4);

function makeScoreWith(measures, title = "Render test") {
  return makeScore({
    id: "render-score",
    title,
    parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures })] })],
  });
}

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });

test("renderSvg emits deterministic staff, glyph, stem, and barline output", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeRest({ id: "r1", position: fraction(1, 4), writtenDuration: quarter }),
    ] })],
  });
  const score = makeScoreWith([measure]);
  const first = renderSvg(score, { glyphs, title: "Render test" });
  const second = renderSvg(score, { glyphs, title: "Render test" });
  assert.equal(first, second);
  assert.match(first, /^<svg /);
  assert.match(first, /<title>Render test<\/title>/);
  assert.match(first, /role="img"/);
  assert.match(first, /aria-label="Render test"/);
  assert.match(first, /aria-roledescription="music score"/);
  assert.match(first, /focusable="false"/);
  assert.equal((first.match(/<line /g) ?? []).length >= 5, true);
  assert.match(first, /<path d="/);
  assert.doesNotMatch(first, /NaN|undefined/);
  assert.match(first, /stroke-width="0.08"/);
  const mapped = renderScore(score, { glyphs, title: "Render test" });
  assert.equal(mapped.svg, first);
  assert.equal(mapped.sourceMap.length, 2);
  assert.deepEqual(mapped.sourceMap.map((entry) => entry.sourceId), ["n1", "r1"]);
  assert.deepEqual(mapped.sourceMap.map((entry) => entry.measureNumber), ["1", "1"]);
  assert.equal(mapped.sourceMap[0].staffTop, mapped.layout.staves[0].y);
  assert.equal(mapped.sourceMap[0].staffBottom, mapped.layout.staves[0].y + 4 * mapped.layout.staves[0].lineSpacing);
  assert.ok(mapped.layout.events.length > 0);
  assert.equal(mapped.version, "0.1.0");
  assert.deepEqual(mapped.diagnostics, []);
  assert.match(mapped.svg, /data-source-id="n1"/);
  assert.match(mapped.svg, /id="event-n1"/);
  assert.match(mapped.svg, /data-event-kind="rest"/);
  assert.match(mapped.svg, /data-reading-order="1"/);
  assert.match(mapped.svg, /data-reading-order="2"/);
  assert.match(mapped.svg, /role="group" aria-label="Measure 1, staff 1, voice 1, note C4"/);
  assert.match(mapped.svg, /role="group" aria-label="Measure 1, staff 1, voice 1, rest"/);
  assert.match(mapped.svg, /aria-setsize="2"/);
});

test("a TAB fret number has a white backing, large centred text and a rhythm stem", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(0), time: makeTime(4, 4) });
  const measure = makeMeasure({ id: "m1", number: "1", attributes: tabAttributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3 })] })] });
  const score = makeScore({ id: "tab-render", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] })] })] });
  const result = renderScore(score, { glyphs });
  assert.match(result.svg, /<rect class="tab-fret-bg"/);
  assert.match(result.svg, /<text class="tab-fret" data-fret-center="[^"]+"[^>]*font-size="1.6"[^>]*>3<\/text>/);
  assert.equal(result.layout.events[0].tablature, true);
  assert.equal(result.layout.events[0].stem?.direction, "down");
  assert.doesNotMatch(result.svg, /data-system-brace="true"/, "a single TAB staff has no brace");
});

test("a TAB chord shrinks its stacked fret numbers so both stay readable", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(0), time: makeTime(4, 4) });
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("E", 0, 4), makePitch("B", 0, 3), makePitch("G", 0, 4)],
    toneStrings: [1, 2, 3], toneFrets: [3, 0, 2],
  });
  const measure = makeMeasure({ id: "m1", number: "1", attributes: tabAttributes, voices: [makeVoice({ id: "v1", number: 1, events: [chord] })] });
  const score = makeScore({ id: "tab-chord-render", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] })] })] });
  const result = renderScore(score, { glyphs });
  const sizes = [...result.svg.matchAll(/<text class="tab-fret"[^>]*font-size="([\d.]+)"/g)].map((match) => Number(match[1]));
  assert.equal(sizes.length, 3);
  assert.ok(sizes.every((size) => size <= 1.2), "stacked chord numbers shrink to the string gap");
  const heights = [...result.svg.matchAll(/<rect class="tab-fret-bg"[^>]*height="([\d.]+)"/g)].map((match) => Number(match[1]));
  assert.ok(heights.every((height) => height <= 1), "backings do not cover the next string");
  const lastBacking = result.svg.lastIndexOf('<rect class="tab-fret-bg"');
  const firstText = result.svg.indexOf('<text class="tab-fret"');
  assert.ok(lastBacking < firstText, "all backings are drawn before any fret text");
});

test("a tied TAB fret is drawn in parentheses", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(0), time: makeTime(4, 4) });
  const measure = makeMeasure({ id: "m1", number: "1", attributes: tabAttributes, voices: [makeVoice({ id: "v1", number: 1, events: [
    makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3, tie: { start: true } }),
    makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3, tie: { stop: true } }),
  ] })] });
  const score = makeScore({ id: "tab-tie-render", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] })] })] });
  const result = renderScore(score, { glyphs });
  assert.match(result.svg, /<text class="tab-fret"[^>]*>\(3\)<\/text>/);
  assert.doesNotMatch(result.svg, /data-span="tie"/);
});

test("a part-group bracket reaches the SVG", () => {
  const measure = (id) => makeMeasure({ id, number: "1", attributes, voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const score = makeScore({
    id: "group-render",
    parts: [
      makePart({ id: "p1", name: "Violin", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1")] })] }),
      makePart({ id: "p2", name: "Viola", staves: [makeStaff({ id: "s2", number: 1, measures: [measure("m2")] })] }),
    ],
    partGroups: [{ id: "g1", symbol: "bracket", barline: true, partIds: ["p1", "p2"] }],
  });
  const result = renderScore(score, { glyphs });
  assert.equal(result.layout.partGroups.length, 1);
  assert.equal(result.layout.partGroups[0].barline, true);
  assert.match(result.svg, /<g data-part-group="bracket" data-part-group-id="g1">/);
  const group = result.layout.partGroups[0];
  assert.ok(result.svg.includes(`<line x1="76" y1="${group.top}" x2="76" y2="${group.bottom}"`), "group barline spans the grouped staves");
});

test("a part-group brace draws the brace glyph, not a straight group line", () => {
  const measure = (id) => makeMeasure({ id, number: "1", attributes, voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const score = makeScore({
    id: "group-brace-render",
    parts: [
      makePart({ id: "p1", name: "Violin", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1")] })] }),
      makePart({ id: "p2", name: "Viola", staves: [makeStaff({ id: "s2", number: 1, measures: [measure("m2")] })] }),
    ],
    partGroups: [{ id: "g1", symbol: "brace", name: "Group", partIds: ["p1", "p2"] }],
  });
  const result = renderScore(score, { glyphs });
  const block = /<g data-part-group="brace"[^>]*>([\s\S]*?)<\/g>/.exec(result.svg)?.[1];
  assert.ok(block !== undefined, "the brace group must reach the SVG");
  assert.match(block, /data-part-group-brace="true"/);
  assert.doesNotMatch(block, /<line /, "a brace must not fall back to the straight group line");
  const transform = /data-part-group-brace="true"[^>]*transform="translate\(([-0-9.]+) ([-0-9.]+)\) scale\(([-0-9.]+) ([-0-9.]+)\)"/.exec(block);
  assert.ok(transform !== null, "the brace must carry its placement and scale");
  const group = result.layout.partGroups[0];
  assert.equal(Number(transform[2]), group.bottom);
  assert.ok(Number(transform[1]) < group.x, "the brace sits left of its group anchor");
  assert.equal(Math.abs(Number(transform[3])), Math.abs(Number(transform[4])), "the brace must keep the font's proportions");
  const nameX = /<text x="([-0-9.]+)"/.exec(block)?.[1];
  assert.ok(nameX !== undefined && Number(nameX) < Number(transform[1]), "the group name sits left of the brace");
});

test("a tuplet bracket and its number reach the SVG", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [0, 1, 2].map((index) => makeNote({
      id: `t${index + 1}`, position: fraction(index, 12), writtenDuration: triplet, pitch: makePitch("C", 0, 5),
    })) })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs });
  assert.equal(result.layout.tuplets.length, 1);
  assert.match(result.svg, /<g data-tuplet="3">/);
  assert.match(result.svg, /stroke-width="0.08"/);
});

test("a bracket=no tuplet draws its number without bracket lines", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2, bracket: false } });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [0, 1, 2].map((index) => makeNote({
      id: `t${index + 1}`, position: fraction(index, 12), writtenDuration: triplet, pitch: makePitch("C", 0, 5),
    })) })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs });
  const tuplet = result.layout.tuplets[0];
  assert.ok(tuplet !== undefined);
  assert.equal(tuplet.bracket, false);
  assert.match(result.svg, /<g data-tuplet="3">/);
  assert.ok(!result.svg.includes(`<line x1="${tuplet.x1}" y1="${tuplet.y}" x2="${tuplet.x2}" y2="${tuplet.y}"`), "no bracket line is drawn");
});

test("a secondary beam sits between the primary beam and the noteheads", () => {
  const dottedEighth = makeWrittenDuration(8, { dots: 1 });
  const sixteenth = makeWrittenDuration(16);
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "d", position: fraction(0, 4), writtenDuration: dottedEighth, pitch: makePitch("C", 0, 5) }),
      makeNote({ id: "s", position: fraction(3, 16), writtenDuration: sixteenth, pitch: makePitch("D", 0, 5) }),
    ] })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs });
  const beam = result.layout.beams[0];
  assert.ok(beam !== undefined && beam.direction === "down");
  const lines = [...result.svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)" stroke="[^"]*" stroke-width="0.5"/g)]
    .map((match) => ({ x1: Number(match[1]), y1: Number(match[2]) }));
  assert.equal(lines.length, 2, "one primary and one secondary beam line");
  const [primary, secondary] = [...lines].sort((left, right) => left.x1 - right.x1);
  assert.ok(primary !== undefined && secondary !== undefined);
  assert.ok(secondary.y1 < primary.y1, "the secondary beam is above the primary for a downward stem");
});

test("renderPageSvg renders one page with its own viewBox", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const layout = layoutScore(makeScoreWith([measure]));
  const svg = renderPageSvg(layout, 0, { glyphs, scale: 20 });
  assert.match(svg, /data-page="0"/);
  assert.match(svg, /width="1600"/);
  assert.match(svg, /height="2200"/);
});

test("multi-page layouts render every page and escape text", () => {
  const measures = Array.from({ length: 12 }, (_, index) => makeMeasure({
    id: `m${index + 1}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index + 1}`, number: 1, events: [
      makeNote({ id: `n${index + 1}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), lyrics: [{ verse: "1", text: index === 0 ? "A&B" : "la" }] }),
    ] })],
  }));
  const score = makeScoreWith(measures, "A < B & C");
  const layout = layoutScore(score, { pageHeight: 30 });
  assert.ok(layout.pages.length > 1);
  const svg = renderLayoutSvg(layout, { glyphs, title: "A < B & C" });
  assert.match(svg, /data-page="0"/);
  assert.match(svg, /data-page="1"/);
  assert.match(svg, /<title>A &lt; B &amp; C<\/title>/);
  assert.equal((svg.match(/A&amp;B/g) ?? []).length, 1);
  assert.doesNotMatch(svg, /<title>A < B/);
});

test("a grand staff draws one brace and repeat barlines", () => {
  const treble = makeMeasure({ id: "tm", number: "1", attributes, voices: [makeVoice({ id: "tv", number: 1, events: [makeNote({ id: "tn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const bass = makeMeasure({ id: "bm", number: "1", attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }), barlines: [{ location: "right", repeat: { direction: "backward", times: 2 } }], voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({ id: "bn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })] });
  const score = makeScore({ id: "brace-score", title: "Brace", parts: [makePart({ id: "p1", name: "Piano", staves: [
    makeStaff({ id: "s1", number: 1, measures: [treble] }),
    makeStaff({ id: "s2", number: 2, measures: [bass] }),
  ] })] });
  const svg = renderSvg(score, { glyphs });
  assert.equal((svg.match(/data-system-brace="true"/g) ?? []).length, 1);
  assert.equal((svg.match(/data-system-edge-barline="start"/g) ?? []).length, 1);
  assert.equal((svg.match(/data-system-edge-barline="end"/g) ?? []).length, 1);
  const braceScale = /data-system-brace="true"[^>]*scale\(([-0-9.]+) ([-0-9.]+)\)/.exec(svg);
  assert.ok(braceScale !== null, "the brace must carry its scale");
  assert.equal(Math.abs(Number(braceScale[1])), Math.abs(Number(braceScale[2])), "the brace must keep the font's proportions instead of collapsing to a vertical line");
  assert.match(svg, /<circle /);
});

test("renderSvg draws chord symbols above the staff with source identity", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    chordSymbols: [{ id: "chord-1", position: fraction(0, 4), value: "Cm/G" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Chord test" });
  assert.equal(result.layout.chordSymbols.length, 1);
  assert.equal(result.layout.chordSymbols[0].sourceId, "chord-1");
  assert.match(result.svg, /class="chord-symbol"/);
  assert.match(result.svg, /data-chord-symbol-id="chord-1"/);
  assert.match(result.svg, />Cm\/G</);
});

test("renderSvg draws a crescendo hairpin from start to stop without text fallback", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [
      { id: "hairpin-1", position: fraction(0, 4), kind: "hairpin", value: "crescendo" },
      { id: "hairpin-stop", position: fraction(3, 4), kind: "hairpin", value: "stop" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Hairpin test" });
  assert.equal(result.layout.hairpins.length, 1);
  assert.equal(result.layout.hairpins[0].kind, "crescendo");
  assert.equal(result.layout.hairpins[0].sourceId, "hairpin-1");
  assert.equal(result.layout.hairpins[0].startSpread, 0);
  assert.ok(result.layout.hairpins[0].endSpread > 0);
  assert.match(result.svg, /data-hairpin="crescendo"/);
  assert.match(result.svg, /data-source-id="hairpin-1"/);
  assert.doesNotMatch(result.svg, />crescendo</);
});

test("a hairpin split by a system break continues its wedge and a diminuendo closes", () => {
  const first = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "hairpin-crescendo", position: fraction(0, 4), kind: "hairpin", value: "crescendo" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", attributes,
    directions: [{ id: "hairpin-stop", position: fraction(1, 2), kind: "hairpin", value: "stop" }],
    voices: [makeVoice({ id: "v2", number: 1, events: [
      makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) }),
    ] })],
  });
  const result = renderScore(makeScoreWith([first, second]), {
    glyphs,
    title: "Hairpin split",
    layout: { pageWidth: 40, pageHeight: 200, margin: 4, maxMeasuresPerSystem: 1 },
  });
  assert.equal(result.layout.systems.length, 2);
  assert.equal(result.layout.hairpins.length, 2);
  assert.ok(result.layout.hairpins[1].endSpread > result.layout.hairpins[0].endSpread);
  assert.equal((result.svg.match(/data-hairpin="crescendo"/g) ?? []).length, 2);

  const diminuendo = makeMeasure({
    id: "m3", number: "1", attributes,
    directions: [
      { id: "hairpin-dim", position: fraction(0, 4), kind: "hairpin", value: "diminuendo" },
      { id: "hairpin-stop", position: fraction(3, 4), kind: "hairpin", value: "stop" },
    ],
    voices: [makeVoice({ id: "v3", number: 1, events: [
      makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) }),
    ] })],
  });
  const closing = renderScore(makeScoreWith([diminuendo]), { glyphs, title: "Diminuendo" });
  assert.equal(closing.layout.hairpins[0].kind, "diminuendo");
  assert.ok(closing.layout.hairpins[0].startSpread > closing.layout.hairpins[0].endSpread);
});

test("renderSvg draws first and second ending brackets with numbers", () => {
  const m1 = makeMeasure({
    id: "m1", number: "1", attributes,
    barlines: [
      makeBarline({ location: "left", repeat: { direction: "forward" } }),
      makeBarline({ location: "right", endings: [{ number: "1", type: "start" }] }),
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const m2 = makeMeasure({
    id: "m2", number: "2", attributes,
    barlines: [makeBarline({ location: "right", repeat: { direction: "backward", times: 2 }, endings: [{ number: "1", type: "stop" }, { number: "2", type: "start" }] })],
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const m3 = makeMeasure({
    id: "m3", number: "3", attributes,
    barlines: [makeBarline({ location: "right", endings: [{ number: "2", type: "stop" }] })],
    voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })],
  });
  const result = renderScore(makeScoreWith([m1, m2, m3]), { glyphs, title: "Ending test" });
  assert.deepEqual(result.layout.endings.map((ending) => ending.number), ["1", "2"]);
  assert.ok(result.layout.endings[0].y < result.layout.measures[0].y);
  assert.match(result.svg, /data-ending-number="1"/);
  assert.match(result.svg, /data-ending-number="2"/);
  assert.match(result.svg, />1<\/text>/);
  assert.match(result.svg, />2<\/text>/);
});

test("an ending bracket split by a system break has hooks only at its true ends", () => {
  const m1 = makeMeasure({
    id: "m1", number: "1", attributes,
    barlines: [makeBarline({ location: "right", endings: [{ number: "1", type: "start" }] })],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const m2 = makeMeasure({
    id: "m2", number: "2", attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const m3 = makeMeasure({
    id: "m3", number: "3", attributes,
    barlines: [makeBarline({ location: "right", endings: [{ number: "1", type: "stop" }] })],
    voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4) })] })],
  });
  const result = renderScore(makeScoreWith([m1, m2, m3]), {
    glyphs,
    title: "Ending split",
    layout: { pageWidth: 40, pageHeight: 200, margin: 4, maxMeasuresPerSystem: 1 },
  });
  assert.equal(result.layout.systems.length, 3);
  assert.equal(result.layout.endings.length, 2);
  assert.equal(result.layout.endings[0].hookStart, true);
  assert.equal(result.layout.endings[0].hookEnd, false);
  assert.equal(result.layout.endings[1].hookStart, false);
  assert.equal(result.layout.endings[1].hookEnd, true);
});

test("renderSvg draws segno/coda glyphs and navigation text", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    navigation: [
      { kind: "segno" },
      { kind: "coda" },
      { kind: "dal-segno", targetId: "m1" },
      { kind: "to-coda", targetId: "m1" },
      { kind: "fine" },
      { kind: "da-capo" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Navigation test" });
  assert.equal(result.layout.navigations.length, 6);
  assert.match(result.svg, /data-navigation="segno"/);
  assert.match(result.svg, /data-navigation="coda"/);
  assert.match(result.svg, />D\.S\.</);
  assert.match(result.svg, />To Coda</);
  assert.match(result.svg, />Fine</);
  assert.match(result.svg, />D\.C\.</);
  assert.match(result.svg, /<path d="/);
});

test("subtitle, lyricist and copyright occupy their own header positions", () => {
  const score = makeScore({
    id: "metadata-score",
    title: "Title",
    subtitle: "Subtitle",
    composer: "Composer",
    lyricist: "Lyricist",
    copyright: "© 2026 M Sharing",
    parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [
      makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [
        makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      ] })] }),
    ] })] })],
  });
  const result = renderScore(score, { glyphs, title: "Metadata" });
  const byKind = new Map(result.layout.symbols.map((symbol) => [symbol.kind, symbol]));
  assert.equal(byKind.get("subtitle")?.text, "Subtitle");
  assert.equal(byKind.get("lyricist")?.text, "Lyricist");
  assert.equal(byKind.get("copyright")?.text, "© 2026 M Sharing");
  assert.equal(byKind.get("subtitle")?.x, 40);
  assert.equal(byKind.get("lyricist")?.x, 4);
  assert.equal(byKind.get("composer")?.x, 76);
  assert.ok((byKind.get("copyright")?.y ?? 0) > (byKind.get("composer")?.y ?? 0));
  assert.match(result.svg, />Subtitle</);
  assert.match(result.svg, />Lyricist</);
  assert.match(result.svg, />Composer</);
  assert.match(result.svg, />© 2026 M Sharing</);
  assert.match(result.svg, /font-style="italic"/);

  const hidden = renderScore(score, { glyphs, layout: { includeHeader: false } });
  assert.equal(hidden.layout.symbols.some((symbol) => symbol.kind === "subtitle"), false);
});

test("a trill wavy-line renders as a wave and closes at the measure end without a stop", () => {
  const first = makeNote({
    id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4),
    ornaments: ["trill"], wavyLines: [{ type: "start", number: 1 }],
  });
  const second = makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) });
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [first, second] })] });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Trill" });
  const wavy = result.layout.spans.filter((span) => span.kind === "wavy");
  assert.equal(wavy.length, 1);
  assert.ok(wavy[0].x2 > wavy[0].x1);
  assert.match(result.svg, /data-span="wavy"/);
  assert.match(result.svg, /<path data-span="wavy" d="M /);
});

test("a trill wavy-line split by a system break becomes one wave per system", () => {
  const m1 = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), ornaments: ["trill"], wavyLines: [{ type: "start", number: 1 }] })] })],
  });
  const m2 = makeMeasure({
    id: "m2", number: "2", attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const m3 = makeMeasure({
    id: "m3", number: "3", attributes,
    voices: [makeVoice({ id: "v3", number: 1, events: [makeNote({ id: "n3", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), wavyLines: [{ type: "stop", number: 1 }] })] })],
  });
  const result = renderScore(makeScoreWith([m1, m2, m3]), {
    glyphs,
    title: "Wavy split",
    layout: { pageWidth: 40, pageHeight: 200, margin: 4, maxMeasuresPerSystem: 1 },
  });
  assert.equal(result.layout.systems.length, 3);
  assert.equal(result.layout.spans.filter((span) => span.kind === "wavy").length, 3);
  assert.equal((result.svg.match(/data-span="wavy"/g) ?? []).length, 3);
});

test("a multi-measure rest draws its H-bar and below marks sit below the staff", () => {
  const measure = makeMeasure({
    id: "mr", number: "1", attributes, multiMeasureRest: 4,
    directions: [{ id: "d1", position: fraction(0, 4), kind: "text", value: "sotto voce", placement: "below" }],
    chordSymbols: [{ id: "c1", position: fraction(0, 4), value: "C", placement: "below" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [] })],
  });
  const result = renderScore(makeScoreWith([measure]), { glyphs });
  assert.match(result.svg, /data-multi-measure-rest="4"/);
  assert.match(result.svg, /<text[^>]*>4<\/text>/);
  const staff = result.layout.staves[0];
  const words = result.layout.symbols.find((symbol) => symbol.text === "sotto voce");
  const chord = result.layout.chordSymbols[0];
  assert.equal(words?.placement, "below");
  assert.equal(chord?.placement, "below");
  assert.ok((words?.y ?? 0) > (staff?.y ?? 0));
  assert.ok((chord?.y ?? 0) > (staff?.y ?? 0));
});

test("arpeggio, tremolo and glissando render their Bravura symbols and span", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)],
    articulations: ["breath-mark"], arpeggio: { direction: "down" }, tremolo: { marks: 3, type: "single" },
  });
  const start = makeNote({ id: "n1", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4), glissando: { type: "start", number: 1, lineType: "wavy", text: "gliss." } });
  const stop = makeNote({ id: "n2", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("A", 0, 4), glissando: { type: "stop", number: 1 } });
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [chord, start, stop] })] });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Ornaments" });
  assert.equal(result.layout.events[0].arpeggio?.direction, "down");
  assert.equal(result.layout.events[0].tremolo?.marks, 3);
  assert.match(result.svg, /data-arpeggio="down"/);
  assert.match(result.svg, /data-tremolo="3"/);
  assert.match(result.svg, /data-span="glissando"/);
  assert.match(result.svg, /gliss\./);
  assert.equal(result.layout.marks.find((mark) => mark.value === "breath-mark")?.glyphName, "breathMarkComma");
});

test("a double tremolo draws one beam with its stroke count", () => {
  const first = makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), tremolo: { marks: 3, type: "start" } });
  const second = makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4), tremolo: { marks: 3, type: "stop" } });
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [first, second] })] });
  const result = renderScore(makeScoreWith([measure]), { glyphs, title: "Double tremolo" });
  assert.equal(result.layout.spans.filter((span) => span.kind === "tremolo").length, 1);
  assert.match(result.svg, /data-span="tremolo"/);
  assert.equal((result.svg.match(/data-span="tremolo"/g) ?? []).length, 1);
  assert.ok((result.svg.match(/<line x1=/g)?.length ?? 0) >= 4);
});

test("non-arpeggiate, ottava and pedal draw their bracket and spanners", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], nonArpeggiate: { direction: "up" },
  });
  const m1 = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [
      { id: "o1", position: fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "up", size: 8, number: 1 } },
      { id: "p1", position: fraction(0, 4), kind: "pedal", value: "start", pedal: { type: "start", number: 1, line: true } },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [chord] })],
  });
  const m2 = makeMeasure({
    id: "m2", number: "2", attributes,
    directions: [
      { id: "o2", position: fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "stop", size: 8, number: 1 } },
      { id: "p2", position: fraction(0, 4), kind: "pedal", value: "stop", pedal: { type: "stop", number: 1 } },
    ],
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
  });
  const result = renderScore(makeScoreWith([m1, m2]), { glyphs, title: "P4" });
  assert.equal(result.layout.events[0].nonArpeggiate?.direction, "up");
  assert.equal(result.layout.spans.filter((span) => span.kind === "ottava").length, 1);
  assert.equal(result.layout.spans.filter((span) => span.kind === "pedal").length, 1);
  assert.match(result.svg, /data-non-arpeggiate="up"/);
  assert.match(result.svg, /data-span="ottava"/);
  assert.match(result.svg, /data-span="pedal"/);
  assert.match(result.svg, /8va/);
  assert.match(result.svg, /Ped\./);
});

test("figured bass renders below the staff as its own text class", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    figuredBass: [{ id: "fb1", position: fraction(0, 4), value: "6 4", placement: "below" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const score = makeScore({ id: "score", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
  const layout = layoutScore(score);
  const staff = layout.staves[0];
  assert.ok((layout.figuredBass[0]?.y ?? 0) > (staff?.y ?? 0));
  const svg = renderLayoutSvg(layout, { glyphs });
  assert.match(svg, /class="figured-bass"/);
  assert.match(svg, />6 4</);
});


test("a chord frame draws its grid and note dots", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })],
    chordSymbols: [{ id: "cs1", position: fraction(0, 4), value: "C", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }, { string: 2, fret: 2 }] } }],
  });
  const svg = renderSvg(makeScoreWith([measure]), { glyphs });
  assert.match(svg, /data-chord-frame="6x4"/);
  assert.equal((svg.match(/<circle /g) ?? []).length, 2);
});
