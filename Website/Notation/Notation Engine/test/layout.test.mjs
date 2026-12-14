import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  pitchAtStaffY,
  staffY,
  drumDisplayForPitch,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const eighth = makeWrittenDuration(8);
const sixteenth = makeWrittenDuration(16);
const half = makeWrittenDuration(2);

function staff(id, number, measures, clef = makeClef("G", 2)) {
  return makeStaff({ id, number, measures });
}

function scoreWith(parts) {
  return makeScore({ id: "layout-score", title: "Layout", parts });
}

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });

test("single staff layout places clef, time, notes, rests, stems, flags, and dots", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: makeWrittenDuration(2, { dots: 1 }), pitch: makePitch("E", 0, 5) }),
      makeRest({ id: "r1", position: fraction(3, 4), writtenDuration: quarter }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.pages.length, 1);
  assert.equal(result.systems.length, 1);
  assert.equal(result.staves.length, 1);
  assert.equal(result.measures.length, 1);
  assert.equal(result.events.length, 3);
  assert.ok(result.symbols.some((symbol) => symbol.kind === "clef" && symbol.glyphName === "gClef"));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "time" && symbol.glyphName === "timeSig4"));
  const first = result.events.find((event) => event.sourceId === "n1");
  assert.equal(first.noteheads[0].glyphName, "noteheadBlack");
  assert.ok(first.stem);
  const dotted = result.events.find((event) => event.sourceId === "n2");
  assert.equal(dotted.dots.length, 1);
  assert.equal(dotted.flags.length, 0);
  const rest = result.events.find((event) => event.sourceId === "r1");
  assert.equal(rest.restGlyph, "restQuarter");
  assert.deepEqual(result.diagnostics, []);
});

test("time signatures use common and cut glyphs, and multi-digit rows stay drawable", () => {
  const make = (time) => {
    const measure = makeMeasure({
      id: "time", number: "1",
      attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time }),
      voices: [makeVoice({ id: "time-v", number: 1, events: [] })],
    });
    return layoutScore(scoreWith([makePart({ id: "time-p", name: "Time", staves: [staff("time-s", 1, [measure])] })]));
  };
  const names = (result) => result.symbols.filter((symbol) => symbol.kind === "time").map((symbol) => symbol.glyphName);

  assert.deepEqual(names(make(makeTime(4, 4, "common"))), ["timeSigCommon"]);
  assert.deepEqual(names(make(makeTime(2, 2, "cut"))), ["timeSigCutCommon"]);
  assert.deepEqual(names(make(makeTime(12, 8))), ["timeSig1", "timeSig2", "timeSig8"]);
  assert.deepEqual(names(make(makeTime(16, 16))), ["timeSig1", "timeSig6", "timeSig1", "timeSig6"]);
  assert.deepEqual(names(make(makeTime(7, 8, undefined, [3, 2, 2]))), [
    "timeSig3", "timeSigPlus", "timeSig2", "timeSigPlus", "timeSig2", "timeSig8",
  ]);
  assert.equal(make(makeTime(12, 8)).diagnostics.some((item) => item.code === "MISSING_GLYPH"), false);
});

test("a four-line TAB staff uses the four-string clef", () => {
  const measure = makeMeasure({
    id: "tab", number: "1",
    attributes: makeAttributes({ clef: makeClef("TAB"), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "tab-v", number: 1, events: [] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "tab-p", name: "Tab", staves: [makeStaff({ id: "tab-s", number: 1, lines: 4, measures: [measure] })] })]));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "clef" && symbol.glyphName === "4stringTabClef"));
});

test("an empty measure draws one whole-measure rest", () => {
  const empty = makeMeasure({ id: "empty", number: "1", attributes, voices: [makeVoice({ id: "ev", number: 1, events: [] })] });
  const filled = makeMeasure({ id: "filled", number: "2", attributes, voices: [makeVoice({ id: "fv", number: 1, events: [makeNote({ id: "fn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [empty, filled])] })]));
  const rests = result.events.filter((event) => event.measureId === "empty");
  assert.equal(rests.length, 1);
  assert.equal(rests[0].kind, "rest");
  assert.equal(rests[0].restGlyph, "restWhole");
  assert.equal(rests[0].sourceId, "measure-rest-empty");
  assert.equal(result.events.filter((event) => event.measureId === "filled").length, 1);
});

test("grand staff keeps both staves in one system and aligns measures", () => {
  const treble = makeMeasure({ id: "tm", number: "1", attributes, voices: [makeVoice({ id: "tv", number: 1, events: [makeNote({ id: "tn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const bass = makeMeasure({ id: "bm", number: "1", attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }), voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({ id: "bn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })] });
  const part = makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [treble]), staff("s2", 2, [bass], makeClef("F", 4))] });
  const result = layoutScore(scoreWith([part]));
  assert.equal(result.staves.length, 2);
  assert.equal(result.systems.length, 1);
  assert.equal(result.measures[0].x, result.measures[1].x);
  assert.notEqual(result.staves[0].y, result.staves[1].y);
  assert.ok(result.events.find((event) => event.sourceId === "bn").noteheads[0].glyphName === "noteheadBlack");
});

test("lyrics below the upper staff expand the staff distance", () => {
  const makeMeasures = (withLyrics) => ({
    top: makeMeasure({
      id: "tm", number: "1", attributes,
      voices: [makeVoice({ id: "tv", number: 1, events: [makeNote({
        id: "tn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5),
        ...(withLyrics ? { lyrics: [{ verse: "1", text: "la" }] } : {}),
      })] })],
    }),
    bottom: makeMeasure({
      id: "bm", number: "1", attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({ id: "bn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })],
    }),
  });
  const layoutFor = (withLyrics) => {
    const { top, bottom } = makeMeasures(withLyrics);
    return layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [top]), staff("s2", 2, [bottom])] })]));
  };
  const withLyrics = layoutFor(true);
  const without = layoutFor(false);
  const lyric = withLyrics.lyrics.find((item) => item.text === "la");
  const upper = withLyrics.staves.find((staff) => staff.staffNumber === 1);
  const lower = withLyrics.staves.find((staff) => staff.staffNumber === 2);
  const baselineLower = without.staves.find((staff) => staff.staffNumber === 2);
  assert.ok(lyric !== undefined && upper !== undefined && lower !== undefined && baselineLower !== undefined);
  assert.ok(lower.y > baselineLower.y, "the lower staff must move down to make room for lyrics");
  assert.ok(lyric.y + 1.5 <= lower.y, "the lyric must end above the lower staff");
  assert.equal(upper.height, 4, "staff height remains the staff line height");
});

test("an above lyric on the lower staff clears the upper staff", () => {
  const top = makeMeasure({
    id: "tm", number: "1", attributes,
    voices: [makeVoice({ id: "tv", number: 1, events: [makeNote({ id: "tn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })],
  });
  const bottom = makeMeasure({
    id: "bm", number: "1", attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({
      id: "bn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3),
      lyrics: [{ verse: "1", text: "above", placement: "above" }],
    })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [top]), staff("s2", 2, [bottom])] })]));
  const upper = result.staves.find((staff) => staff.staffNumber === 1);
  const lower = result.staves.find((staff) => staff.staffNumber === 2);
  const lyric = result.lyrics.find((item) => item.text === "above");
  assert.ok(upper !== undefined && lower !== undefined && lyric !== undefined);
  assert.ok(lyric.placement === "above");
  assert.ok(upper.y + upper.height <= lyric.y - 1.5, "the above lyric must clear the upper staff");
});

test("multiple parts reserve a left gutter for their names", () => {
  const makePartMeasure = (id) => makeMeasure({
    id: `${id}-m`, number: "1", attributes,
    voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(makeScore({
    id: "parts-score", title: "Parts",
    parts: [
      makePart({ id: "voice", name: "Voice", staves: [staff("voice-staff", 1, [makePartMeasure("voice")])] }),
      makePart({ id: "piano", name: "Piano", staves: [staff("piano-staff", 1, [makePartMeasure("piano")])] }),
    ],
  }));
  const partNames = result.symbols.filter((symbol) => symbol.kind === "part");
  assert.deepEqual(partNames.map((symbol) => symbol.text), ["Voice", "Piano"]);
  const system = result.systems[0];
  const staffLayout = result.staves[0];
  assert.ok(system !== undefined && staffLayout !== undefined);
  assert.ok(partNames.every((symbol) => symbol.x === 4), "parts start in the left margin");
  assert.ok(staffLayout.x > 4, "the staff begins after the part-name gutter");
  assert.equal(staffLayout.x, system.x);
  assert.equal(result.measures[0].x, system.x);
  assert.ok(system.x + system.width <= 76, "the gutter must not push the system past the right margin");
});

test("a part name with a line break becomes one spaced line", () => {
  const makePartMeasure = (id) => makeMeasure({
    id: `${id}-m`, number: "1", attributes,
    voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(makeScore({
    id: "newline-name-score", title: "Names",
    parts: [
      makePart({ id: "voice", name: "Singstimme\nVoice", staves: [staff("voice-staff", 1, [makePartMeasure("voice")])] }),
      makePart({ id: "piano", name: "Piano", staves: [staff("piano-staff", 1, [makePartMeasure("piano")])] }),
    ],
  }));
  const names = result.symbols.filter((symbol) => symbol.kind === "part").map((symbol) => symbol.text);
  assert.deepEqual(names, ["Singstimme Voice", "Piano"]);
  assert.ok(!names.includes("SingstimmeVoice"));
  const nameSymbol = result.symbols.find((symbol) => symbol.kind === "part" && symbol.text === "Singstimme Voice");
  assert.ok(nameSymbol !== undefined);
  assert.ok(result.staves[0].x - nameSymbol.x >= 13.5, "the gutter must clear the measured 13.55-space name");
});

test("measure numbers are drawn once above the top staff", () => {
  const makePartMeasures = (id, partId) => [
    makeMeasure({
      id: `${id}-m1`, number: "1", attributes,
      voices: [makeVoice({ id: `${id}-v1`, number: 1, events: [makeNote({ id: `${id}-n1`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
    }),
    makeMeasure({
      id: `${id}-m2`, number: "2", layoutBreak: "system", attributes,
      voices: [makeVoice({ id: `${id}-v2`, number: 1, events: [makeNote({ id: `${id}-n2`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) })] })],
    }),
  ];
  const result = layoutScore(makeScore({
    id: "measure-number-score", title: "Numbers",
    parts: [
      makePart({ id: "upper", name: "Voice", staves: [staff("upper-staff", 1, makePartMeasures("upper", "upper"))] }),
      makePart({ id: "lower", name: "Piano", staves: [staff("lower-staff", 1, makePartMeasures("lower", "lower"))] }),
    ],
  }));
  const numbers = result.symbols.filter((symbol) => symbol.kind === "measureNumber");
  assert.equal(numbers.length, 1, "one measure number per system, not one per part");
  assert.equal(numbers[0].partId, "upper");
  const upperStaff = result.staves.find((staff) => staff.partId === "upper" && staff.systemIndex === numbers[0].systemIndex);
  const lowerStaff = result.staves.find((staff) => staff.partId === "lower" && staff.systemIndex === numbers[0].systemIndex);
  assert.ok(upperStaff !== undefined && lowerStaff !== undefined);
  assert.ok(numbers[0].y < upperStaff.y, "the number sits above the top staff");
  assert.ok(numbers[0].y < lowerStaff.y);
});

test("a chord diagram reserves room above the staff and clears the tempo", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "t1", position: fraction(0, 4), kind: "tempo", value: "120" }],
    chordSymbols: [{ id: "h1", position: fraction(0, 4), value: "C", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }] } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(makeScore({ id: "chord-top", title: "", parts: [makePart({ id: "p1", name: "Guitar", staves: [staff("s1", 1, [measure])] })] }));
  const chord = result.chordSymbols[0];
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  assert.ok(chord?.frame !== undefined && tempo !== undefined);
  const frameTop = chord.y - chord.frame.frets * 0.9;
  assert.ok(frameTop >= 4 - 1e-9, "the diagram stays inside the page's top margin");
  assert.ok(chord.y <= tempo.y - 1.5, "the chord text stays above the tempo text");
  assert.ok(frameTop < tempo.y - 1.9, "the diagram stays above the tempo text");
});

test("a high note moves the tempo and chord diagram down together", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "t1", position: fraction(0, 4), kind: "tempo", value: "120" }],
    chordSymbols: [{ id: "h1", position: fraction(0, 4), value: "C", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }] } }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 8) })] })],
  });
  const result = layoutScore(makeScore({ id: "chord-high", title: "", parts: [makePart({ id: "p1", name: "Guitar", staves: [staff("s1", 1, [measure])] })] }));
  const chord = result.chordSymbols[0];
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  const note = result.events[0]?.noteheads[0];
  assert.ok(chord?.frame !== undefined && tempo !== undefined && note !== undefined);
  assert.ok(chord.y - chord.frame.frets * 0.9 >= 4 - 1e-9, "the diagram stays inside the page");
  assert.ok(chord.y < tempo.y, "the chord stays above the tempo");
  assert.ok(tempo.y < note.y, "the tempo stays above the high note");
});

test("a grand-staff part keeps one name centred on its staff group", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure]), staff("s2", 2, [measure])] })]));
  const names = result.symbols.filter((symbol) => symbol.kind === "part");
  assert.deepEqual(names.map((symbol) => symbol.text), ["Piano"]);
  const top = Math.min(...result.staves.map((staff) => staff.y));
  const bottom = Math.max(...result.staves.map((staff) => staff.y + staff.height));
  assert.equal(names[0].y, (top + bottom) / 2 + 0.5);
  assert.ok(names[0].y > result.staves[0].y, "the name is below the top staff line");
  assert.ok(names[0].y < result.staves[1].y + result.staves[1].height, "the name is above the bottom staff line");
  assert.equal(names[0].x, 4);
  assert.ok(result.staves[0].x > 4, "the staff begins after the part-name gutter");
});

test("clef and key are restated at every system start; time only repeats when it changes", () => {
  const measuresFor = (clef) => Array.from({ length: 8 }, (_, index) => makeMeasure({
    id: `${clef.sign}${index}`,
    number: String(index + 1),
    attributes: index === 0 || index === 4 ? makeAttributes({ clef, key: makeKey(0), time: index < 4 ? makeTime(4, 4) : makeTime(6, 8) }) : undefined,
    voices: [makeVoice({ id: `${clef.sign}v${index}`, number: 1, events: [] })],
  }));
  const part = makePart({
    id: "p1", name: "Piano",
    staves: [staff("s1", 1, measuresFor(makeClef("G", 2))), staff("s2", 2, measuresFor(makeClef("F", 4)), makeClef("F", 4))],
  });
  const result = layoutScore(scoreWith([part]));
  const clefs = result.symbols.filter((symbol) => symbol.kind === "clef");
  assert.equal(clefs.length, result.systems.length * 2);
  assert.ok(clefs.every((symbol) => result.systems[symbol.systemIndex]?.measureIndexes[0] === symbol.measureIndex));
  assert.deepEqual(clefs.map((symbol) => symbol.systemIndex), result.systems.flatMap((system) => [system.index, system.index]));
  const times = result.symbols.filter((symbol) => symbol.kind === "time");
  assert.equal(times.length, 8);
  const changeSystem = result.systems.findIndex((system) => system.measureIndexes.includes(4));
  assert.ok(changeSystem >= 0);
  assert.ok(times.filter((symbol) => symbol.measureIndex === 4).every((symbol) => symbol.systemIndex === changeSystem));
});

test("a new system restates a non-zero key signature and reserves header space", () => {
  const measures = Array.from({ length: 8 }, (_, index) => makeMeasure({
    id: `key${index}`, number: String(index + 1),
    attributes: index === 0 ? makeAttributes({ clef: makeClef("G", 2), key: makeKey(2), time: makeTime(4, 4) }) : undefined,
    voices: [makeVoice({ id: `kv${index}`, number: 1, events: [] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]), { maxMeasuresPerSystem: 4 });
  assert.equal(result.systems.length, 2);
  const keys = result.symbols.filter((symbol) => symbol.kind === "key");
  assert.ok(keys.some((symbol) => symbol.systemIndex === 0 && symbol.measureIndex === 0));
  assert.ok(keys.some((symbol) => symbol.systemIndex === 1 && symbol.measureIndex === 4));
  const firstOfSecond = result.measures.find((measure) => measure.systemIndex === 1 && measure.index === 4);
  const sibling = result.measures.find((measure) => measure.systemIndex === 1 && measure.index === 5);
  assert.ok(firstOfSecond !== undefined && sibling !== undefined);
  assert.ok(firstOfSecond.width > sibling.width, "the first measure must reserve room for the restated header");
});

test("a mid-measure clef change moves only the notes after it", () => {
  const measure = makeMeasure({
    id: "mid-clef", number: "1",
    attributes: makeAttributes({
      clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4),
      clefChanges: [{ position: fraction(2, 4), clef: makeClef("F", 4) }],
    }),
    voices: [makeVoice({ id: "mid-v", number: 1, events: [
      makeNote({ id: "mid-before", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) }),
      makeNote({ id: "mid-change", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "mid-part", name: "Piano", staves: [staff("mid-staff", 1, [measure])] })]));
  const before = result.events.find((event) => event.sourceId === "mid-before");
  const after = result.events.find((event) => event.sourceId === "mid-change");
  const staffTop = result.measures[0].y;
  assert.equal(before.noteheads[0].y, staffY(makePitch("C", 0, 5), makeClef("G", 2), staffTop, 4));
  assert.equal(after.noteheads[0].y, staffY(makePitch("C", 0, 4), makeClef("F", 4), staffTop, 4));
  const clefs = result.symbols.filter((symbol) => symbol.kind === "clef");
  assert.deepEqual(clefs.map((symbol) => symbol.glyphName), ["gClef", "fClef"]);
  assert.ok(clefs[1].x > clefs[0].x && after.x > clefs[1].x, "the change clef sits between the two notes");
});

test("clef baselines align with their declared staff lines", () => {
  const clefs = [makeClef("G", 2), makeClef("F", 4), makeClef("C", 3)];
  const staves = clefs.map((clef, index) => {
    const measure = makeMeasure({
      id: `clef-${clef.sign}`, number: "1",
      attributes: makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: `clef-v${index}`, number: 1, events: [] })],
    });
    return staff(`clef-s${index}`, index + 1, [measure], clef);
  });
  const result = layoutScore(scoreWith([makePart({ id: "clefs", name: "Clefs", staves })]));
  const glyphNames = { G: "gClef", F: "fClef", C: "cClef" };

  for (const [index, clef] of clefs.entries()) {
    const symbol = result.symbols.find((item) => item.kind === "clef" && item.glyphName === glyphNames[clef.sign]);
    const targetStaff = result.staves.find((item) => item.staffNumber === index + 1);
    assert.ok(symbol, `${clef.sign} clef symbol should be present`);
    assert.ok(targetStaff, `${clef.sign} staff should be present`);
    assert.equal(symbol.y, targetStaff.y + (targetStaff.lines - clef.line) * targetStaff.lineSpacing,
      `${clef.sign} clef baseline should align with staff line ${clef.line} from the bottom`);
  }
});

test("a none clef draws no glyph instead of asking for a missing one", () => {
  const clef = makeClef("none");
  const measure = makeMeasure({
    id: "none-clef", number: "1",
    attributes: makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "none-v", number: 1, events: [] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "none-p", name: "Clef", staves: [staff("none-s", 1, [measure], clef)] })]));
  assert.equal(result.symbols.some((symbol) => symbol.kind === "clef"), false);
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "MISSING_GLYPH"), false);
});

test("clef octave changes use the octave clef glyphs", () => {
  const clefs = [
    [makeClef("G", 2, -1), "gClef8vb"],
    [makeClef("G", 2, 1), "gClef8va"],
    [makeClef("F", 4, -1), "fClef8vb"],
    [makeClef("F", 4, 2), "fClef15ma"],
    [makeClef("C", 3, -1), "cClef8vb"],
  ];
  for (const [index, [clef, glyphName]] of clefs.entries()) {
    const measure = makeMeasure({
      id: `octave-${index}`, number: "1",
      attributes: makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: `octave-v${index}`, number: 1, events: [] })],
    });
    const result = layoutScore(scoreWith([makePart({ id: `octave-p${index}`, name: "Clef", staves: [staff(`octave-s${index}`, 1, [measure], clef)] })]));
    assert.ok(result.symbols.some((symbol) => symbol.kind === "clef" && symbol.glyphName === glyphName), `${clef.sign}${clef.octaveChange} should draw ${glyphName}`);
  }
});

test("clef octave changes shift the staff reference by an octave", () => {
  const plain = makeClef("G", 2);
  const lower = makeClef("G", 2, -1);
  const upper = makeClef("G", 2, 1);
  assert.equal(staffY(makePitch("C", 0, 4), lower, 10, 4), staffY(makePitch("C", 0, 5), plain, 10, 4));
  assert.equal(staffY(makePitch("C", 0, 4), upper, 10, 4), staffY(makePitch("C", 0, 3), plain, 10, 4));
});

test("a guitar clef draws the octave glyph and places notes in written octave", () => {
  const clef = makeClef("G", 2, -1);
  const measure = makeMeasure({
    id: "guitar-octave", number: "1",
    attributes: makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "guitar-v", number: 1, events: [makeNote({ id: "guitar-n", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 2) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "guitar-p", name: "Guitar", staves: [staff("guitar-s", 1, [measure], clef)] })]));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "clef" && symbol.glyphName === "gClef8vb"));
  const head = result.events[0].noteheads[0];
  assert.equal(head.y, staffY(makePitch("E", 0, 3), makeClef("G", 2), result.staves[0].y, result.staves[0].height));
});

test("beams, ties, slurs, articulations, dynamics, and lyrics are laid out", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "a", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5), beam: "1:begin", tie: { start: true }, slur: { start: true }, articulations: ["accent"], dynamics: [{ value: "mf" }], lyrics: [{ verse: "1", text: "la" }] }),
      makeNote({ id: "b", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5), beam: "1:end", tie: { stop: true }, slur: { stop: true } }),
      makeNote({ id: "c", position: fraction(2, 8), writtenDuration: half, pitch: makePitch("D", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.beams.length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "tie").length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "slur").length, 1);
  assert.ok(result.marks.some((mark) => mark.kind === "articulation" && mark.value === "accent"));
  assert.ok(result.marks.some((mark) => mark.kind === "dynamic" && mark.value === "mf"));
  assert.ok(result.lyrics.some((lyric) => lyric.text === "la"));
});

test("layout JSON is deterministic and serializable", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const score = scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]);
  const first = layoutScore(score);
  const second = layoutScore(score);
  assert.deepEqual(first, second);
  assert.deepEqual(JSON.parse(JSON.stringify(first)), first);
});

test("systems justify to the page width and keep measure alignment", () => {
  const measures = [0, 1].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.systems[0].width, 72);
  assert.equal(result.staves[0].width, 72);
  assert.equal(result.measures[0].x, 4);
  assert.equal(result.measures[1].x, result.measures[0].x + result.measures[0].width);
  assert.equal(result.measures[0].width + result.measures[1].width, 72);
  assert.ok(result.measures[0].width > result.measures[1].width);
});

test("continuous layout puts every measure on one scrolling system", () => {
  const measures = Array.from({ length: 10 }, (_, index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]), { layoutMode: "continuous" });
  assert.equal(result.pages.length, 1);
  assert.equal(result.systems.length, 1);
  assert.deepEqual(result.systems[0].measureIndexes, measures.map((_, index) => index));
  assert.ok(result.pages[0].width > 80, "continuous mode widens the page to the full measure run");
  assert.equal(result.systems[0].width, result.pages[0].width - 8);
});

test("note spacing keeps a minimum gap and gives dense measures more width", () => {
  const dense = makeMeasure({
    id: "dense", number: "1", attributes,
    voices: [makeVoice({
      id: "dense-v", number: 1,
      events: Array.from({ length: 16 }, (_, index) => makeNote({
        id: `dense-${index}`, position: fraction(index, 16), writtenDuration: sixteenth, pitch: makePitch("C", 0, 4),
      })),
    })],
  });
  const sparse = makeMeasure({
    id: "sparse", number: "2", attributes,
    voices: [makeVoice({ id: "sparse-v", number: 1, events: [
      makeNote({ id: "sparse-n", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1), pitch: makePitch("C", 0, 4) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({
    id: "p1", name: "Piano", staves: [staff("s1", 1, [dense, sparse])],
  })]));
  assert.ok(result.measures[0].width > result.measures[1].width, "the sixteenth-note measure must be wider than the whole-note measure");
  const xs = result.events.filter((event) => event.sourceId.startsWith("dense-")).map((event) => event.x).sort((left, right) => left - right);
  for (let index = 1; index < xs.length; index += 1) {
    assert.ok(xs[index] - xs[index - 1] > 1.18, "adjacent sixteenth notes must not share a notehead's width");
  }
  assert.ok(xs[1] - xs[0] >= 2.8, "a sixteenth note keeps its own duration floor");
});

test("tempo and text directions become score symbols", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "d1", position: fraction(0, 4), kind: "tempo", value: "96" }, { id: "d2", position: fraction(0, 4), kind: "text", value: "dolce" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  assert.equal(tempo?.text, "= 96");
  assert.equal(tempo?.glyphName, "metNoteQuarterUp");
  assert.ok(tempo?.textX > tempo?.x);
  const layoutStaff = result.staves[0];
  assert.equal(tempo?.y, layoutStaff.y - 6 * (layoutStaff.height / 4));
  assert.ok((tempo?.y ?? -1) >= 4, "an initial tempo stays inside the page's top margin");
  assert.ok(result.symbols.some((symbol) => symbol.kind === "text" && symbol.text === "dolce"));
  assert.equal(result.symbols.some((symbol) => symbol.kind === "part"), false);
  assert.equal(result.symbols.some((symbol) => symbol.kind === "measureNumber"), false);
});

test("a floating-point tempo is rounded for display", () => {
  const tempoAttributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(79.9998, 4) });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: tempoAttributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  assert.equal(tempo?.text, "= 80");
});

test("direction dynamics use the dynamic glyph at their own position", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "d1", position: fraction(1, 2), kind: "dynamic", value: "mf" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const dynamic = result.symbols.find((symbol) => symbol.kind === "dynamic");
  assert.equal(dynamic?.glyphName, "dynamicMF");
  assert.ok((dynamic?.x ?? 0) > result.measures[0].x + 1);
  assert.equal(dynamic?.text, undefined);
});

test("above directions and a segno clear the title and composer lines", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "d1", position: fraction(0, 4), kind: "text", value: "Allegro", placement: "above" }],
    navigation: [{ kind: "segno", position: fraction(1, 2) }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(makeScore({
    id: "direction-header", title: "Song", composer: "Composer",
    parts: [makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })],
  }));
  const composer = result.symbols.find((symbol) => symbol.kind === "composer");
  const direction = result.symbols.find((symbol) => symbol.kind === "text" && symbol.text === "Allegro");
  const segno = result.navigations.find((navigation) => navigation.kind === "segno");
  assert.ok(composer !== undefined && direction !== undefined && segno !== undefined);
  assert.ok(direction.y - 1.8 > composer.y + 1, "the direction's ink sits below the composer line");
  assert.ok(segno.y - 3.04 > composer.y + 1, "the segno's ink sits below the composer line");
});

test("a text direction and a dynamic direction at one position stack", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [
      { id: "d1", position: fraction(0, 4), kind: "text", value: "Allegro", placement: "above" },
      { id: "d2", position: fraction(0, 4), kind: "dynamic", value: "mf", placement: "above" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const text = result.symbols.find((symbol) => symbol.kind === "text" && symbol.text === "Allegro");
  const dynamic = result.symbols.find((symbol) => symbol.kind === "dynamic");
  assert.ok(text !== undefined && dynamic !== undefined);
  assert.ok(Math.abs(text.y - dynamic.y) >= 1.9, "the two above directions must not share a baseline");
});

test("duplicate navigation controls draw once and different ones stack", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    navigation: [
      { kind: "segno", position: fraction(0, 4) },
      { kind: "segno", position: fraction(0, 4) },
      { kind: "coda", position: fraction(0, 4) },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.navigations.filter((navigation) => navigation.kind === "segno").length, 1);
  const segno = result.navigations.find((navigation) => navigation.kind === "segno");
  const coda = result.navigations.find((navigation) => navigation.kind === "coda");
  assert.ok(segno !== undefined && coda !== undefined);
  assert.ok(Math.abs(segno.y - coda.y) >= 3.5, "different navigation glyphs must stack clear of each other");
});

test("a below direction on the upper staff clears the lower staff clef", () => {
  const upper = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "d1", position: fraction(0, 4), kind: "dynamic", value: "mf", placement: "below" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })],
  });
  const lowerAttributes = makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) });
  const lower = makeMeasure({
    id: "m2", number: "2", attributes: lowerAttributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })],
  });
  const result = layoutScore(scoreWith([makePart({
    id: "p1", name: "Piano", staves: [staff("s1", 1, [upper]), staff("s2", 2, [lower])],
  })]));
  const dynamic = result.symbols.find((symbol) => symbol.kind === "dynamic");
  const lowerStaff = result.staves.find((candidate) => candidate.staffNumber === 2);
  assert.ok(dynamic !== undefined && lowerStaff !== undefined);
  assert.ok(lowerStaff.y > dynamic.y + 1, "the next staff starts below the direction's ink");
});

test("a below event dynamic on the upper staff clears the lower staff", () => {
  const upper = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({
      id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5),
      dynamics: [{ value: "mf", placement: "below" }],
    })] })],
  });
  const lowerAttributes = makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) });
  const lower = makeMeasure({
    id: "m2", number: "2", attributes: lowerAttributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })],
  });
  const result = layoutScore(scoreWith([makePart({
    id: "p1", name: "Piano", staves: [staff("s1", 1, [upper]), staff("s2", 2, [lower])],
  })]));
  const dynamic = result.marks.find((mark) => mark.kind === "dynamic");
  const lowerStaff = result.staves.find((candidate) => candidate.staffNumber === 2);
  assert.ok(dynamic !== undefined && lowerStaff !== undefined);
  assert.ok(lowerStaff.y > dynamic.y + 1, "the next staff starts below the dynamic's ink");
});

test("tempo is not repeated when the effective tempo has not changed", () => {
  const measures = [0, 1, 2, 3, 4].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.symbols.filter((symbol) => symbol.kind === "tempo").length, 1);
});

test("percussion BPM sits slightly lower than pitched-score BPM", () => {
  const percussionAttributes = makeAttributes({ clef: makeClef("percussion"), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(80, 4) });
  const measure = makeMeasure({
    id: "drum-tempo", number: "1", attributes: percussionAttributes,
    voices: [makeVoice({ id: "drum-tempo-voice", number: 1, events: [makeNote({
      id: "drum-tempo-note", position: fraction(0, 4), writtenDuration: quarter,
      pitch: makePitch("F", 0, 4), notehead: "normal", stem: "down",
    })] })],
  });
  const result = layoutScore(makeScore({ id: "drum-tempo-score", parts: [makePart({
    id: "drum-tempo-part", name: "Drum Kit", staves: [staff("drum-tempo-staff", 1, [measure])],
  })] }));
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  const layoutStaff = result.staves[0];
  assert.equal(tempo?.y, layoutStaff.y - 5 * (layoutStaff.height / 4));
});

test("tempo follows a high note and stays low for low notes", () => {
  const tempoMeasure = (id, pitch) => makeMeasure({
    id, number: "1", attributes,
    voices: [makeVoice({ id: `${id}-voice`, number: 1, events: [makeNote({
      id: `${id}-note`, position: fraction(0, 4), writtenDuration: quarter, pitch,
    })] })],
  });
  const layout = (id, pitch) => layoutScore(makeScore({ id, parts: [makePart({
    id: `${id}-part`, name: "Piano", staves: [staff(`${id}-staff`, 1, [tempoMeasure(id, pitch)])],
  })] }));
  const low = layout("tempo-low", makePitch("C", 0, 4));
  const high = layout("tempo-high", makePitch("C", 0, 7));
  const lowTempo = low.symbols.find((symbol) => symbol.kind === "tempo");
  const highTempo = high.symbols.find((symbol) => symbol.kind === "tempo");
  assert.equal(lowTempo?.y, low.staves[0].y - 6 * (low.staves[0].height / 4));
  assert.ok((highTempo?.y ?? Infinity) < (lowTempo?.y ?? -Infinity), "a high note lifts the tempo mark");
  assert.ok((highTempo?.y ?? -1) >= 4, "the lifted tempo mark stays inside the page");
});

test("an initial tempo clears the composer line in the header", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const score = makeScore({
    id: "tempo-header", title: "Song", composer: "Composer / arranger",
    parts: [makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })],
  });
  const result = layoutScore(score);
  const tempo = result.symbols.find((symbol) => symbol.kind === "tempo");
  const composer = result.symbols.find((symbol) => symbol.kind === "composer");
  assert.ok(tempo !== undefined && composer !== undefined);
  assert.ok(tempo.y >= composer.y + 2, "the tempo must sit below the composer line");
});

test("score title and composer form a header and can be omitted", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const score = makeScore({
    id: "header-score", title: "Untitled score", composer: "Composer / arranger",
    parts: [makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })],
  });
  const withHeader = layoutScore(score);
  assert.ok(withHeader.symbols.some((symbol) => symbol.kind === "title" && symbol.text === "Untitled score"));
  assert.ok(withHeader.symbols.some((symbol) => symbol.kind === "composer" && symbol.text === "Composer / arranger"));
  const withoutHeader = layoutScore(score, { includeHeader: false });
  assert.equal(withoutHeader.symbols.some((symbol) => symbol.kind === "title" || symbol.kind === "composer"), false);
  assert.ok(withoutHeader.systems[0].y < withHeader.systems[0].y);
});

test("drum voices beam separately and a quarter-note kick never joins an eighth-note beam", () => {
  const percussionAttributes = makeAttributes({ clef: makeClef("percussion"), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(80, 4) });
  const hiHats = Array.from({ length: 8 }, (_, index) => makeNote({
    id: `hh${index + 1}`, position: fraction(index, 8), writtenDuration: eighth,
    pitch: makePitch("G", 0, 5), notehead: "x", stem: "up", beam: "1:begin",
  }));
  const kicks = Array.from({ length: 4 }, (_, index) => makeNote({
    id: `kick${index + 1}`, position: fraction(index, 4), writtenDuration: quarter,
    pitch: makePitch("F", 0, 4), stem: "down",
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: percussionAttributes,
    voices: [
      makeVoice({ id: "hh", number: 1, events: hiHats }),
      makeVoice({ id: "kick", number: 2, events: kicks }),
    ],
  });
  const result = layoutScore(makeScore({ id: "drum", parts: [makePart({ id: "p1", name: "Drum Kit", staves: [staff("s1", 1, [measure], makeClef("percussion"))] })] }));
  assert.equal(result.beams.length, 4);
  assert.deepEqual(result.beams.map((beam) => beam.eventIds), [
    ["hh1", "hh2"],
    ["hh3", "hh4"],
    ["hh5", "hh6"],
    ["hh7", "hh8"],
  ]);
  assert.equal(result.beams.some((beam) => beam.eventIds.some((id) => id.startsWith("kick"))), false);
  const kick = result.events.find((event) => event.sourceId === "kick1");
  const hiHat = result.events.find((event) => event.sourceId === "hh1");
  assert.notEqual(kick.stem.x, hiHat.stem.x);
  assert.equal(kick.stem.direction, "down");
  assert.equal(hiHat.stem.direction, "up");
  assert.equal(result.events.filter((event) => event.flags.length > 0).length, 0);
  for (const beam of result.beams) {
    const first = result.events.find((event) => event.sourceId === beam.eventIds[0]);
    const last = result.events.find((event) => event.sourceId === beam.eventIds[beam.eventIds.length - 1]);
    assert.equal(beam.x1, first?.stem?.x);
    assert.equal(beam.x2, last?.stem?.x);
  }
});

test("a higher voice rest clears a whole-note chord", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [
      makeVoice({ id: "v1", number: 1, events: [makeChord({
        id: "c1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(1),
        pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)],
      })] }),
      makeVoice({ id: "v2", number: 2, events: [makeRest({ id: "r1", position: fraction(0, 4), writtenDuration: quarter })] }),
    ],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const chord = result.events.find((event) => event.kind === "chord");
  const rest = result.events.find((event) => event.kind === "rest");
  assert.ok(chord !== undefined && rest !== undefined);
  assert.ok(rest.x - chord.x >= 1.8, "the rest clears the whole-notehead width, not the old fixed 1.35");
});

test("a percussion rest moves clear of a simultaneous drum note", () => {
  const percussionAttributes = makeAttributes({ clef: makeClef("percussion"), key: makeKey(0), time: makeTime(4, 4) });
  const build = (restVoice, noteVoice) => {
    const measure = makeMeasure({
      id: "m1", number: "1", attributes: percussionAttributes,
      voices: [
        makeVoice({ id: `v${restVoice}`, number: restVoice, events: [makeRest({ id: "r1", position: fraction(0, 4), writtenDuration: quarter })] }),
        makeVoice({ id: `v${noteVoice}`, number: noteVoice, events: [makeNote({
          id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4), stem: "down",
        })] }),
      ].sort((left, right) => left.number - right.number),
    });
    return layoutScore(makeScore({ id: `drum-rest-${restVoice}`, parts: [makePart({
      id: "p1", name: "Drum Kit", staves: [staff("s1", 1, [measure], makeClef("percussion"))],
    })] }));
  };
  const restBelow = build(1, 2);
  const restBelowRest = restBelow.events.find((event) => event.kind === "rest");
  const restBelowNote = restBelow.events.find((event) => event.kind !== "rest");
  assert.ok(restBelowRest !== undefined && restBelowNote !== undefined);
  assert.ok(restBelowRest.x < restBelowNote.x - 1.2, "a voice-1 rest moves left of the drum note");
  const restAbove = build(2, 1);
  const restAboveRest = restAbove.events.find((event) => event.kind === "rest");
  const restAboveNote = restAbove.events.find((event) => event.kind !== "rest");
  assert.ok(restAboveRest !== undefined && restAboveNote !== undefined);
  assert.ok(restAboveRest.x > restAboveNote.x + 1.2, "a voice-2 rest moves right of the drum note");
});

test("sixteenth-note drum runs beam in four-note groups per voice", () => {
  const percussionAttributes = makeAttributes({ clef: makeClef("percussion"), key: makeKey(0), time: makeTime(4, 4) });
  const hats = Array.from({ length: 16 }, (_, index) => makeNote({
    id: `h${index + 1}`, position: fraction(index, 16), writtenDuration: sixteenth,
    pitch: makePitch("G", 0, 5), notehead: "x", stem: "up",
  }));
  const measure = makeMeasure({ id: "m1", number: "1", attributes: percussionAttributes, voices: [makeVoice({ id: "v1", number: 1, events: hats })] });
  const result = layoutScore(makeScore({ id: "drum16", parts: [makePart({ id: "p1", name: "Drum Kit", staves: [staff("s1", 1, [measure], makeClef("percussion"))] })] }));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds), [
    ["h1", "h2", "h3", "h4"],
    ["h5", "h6", "h7", "h8"],
    ["h9", "h10", "h11", "h12"],
    ["h13", "h14", "h15", "h16"],
  ]);
});

test("x noteheads beam by beat even on a treble staff", () => {
  const notes = Array.from({ length: 8 }, (_, index) => makeNote({
    id: `x${index + 1}`, position: fraction(index, 8), writtenDuration: eighth,
    pitch: makePitch("G", 0, 5), notehead: "x", beam: "1:begin",
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Percussion", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.beams.length, 4);
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [2, 2, 2, 2]);
});

test("percussion beam groups share one beam height", () => {
  const notes = Array.from({ length: 8 }, (_, index) => makeNote({
    id: `p${index + 1}`, position: fraction(index, 8), writtenDuration: eighth,
    pitch: makePitch(index < 4 ? "G" : "F", 0, index < 4 ? 5 : 4), notehead: "x",
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("percussion"), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(makeScore({ id: "drum-beams", parts: [makePart({ id: "p1", name: "Drum Kit", staves: [staff("s1", 1, [measure], makeClef("percussion"))] })] }));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [2, 2, 2, 2]);
  assert.equal(new Set(result.beams.map((beam) => beam.y1)).size, 1);
});

test("staff Y maps back to the written pitch and drum display", () => {
  const clefs = [makeClef("G", 2), makeClef("F", 4), makeClef("C", 3), makeClef("percussion")];
  for (const clef of clefs) {
    for (const pitch of [makePitch("C", 0, 4), makePitch("F", 0, 4), makePitch("G", 0, 5), makePitch("C", 0, 5)]) {
      const y = staffY(pitch, clef, 10, 4);
      assert.deepEqual(pitchAtStaffY(y, clef, 10, 4), pitch);
    }
  }
  const treble = makeClef("G", 2);
  const fSharp = pitchAtStaffY(staffY(makePitch("F", 0, 4), treble, 10, 4), treble, 10, 4, 2);
  assert.deepEqual(fSharp, makePitch("F", 1, 4), "a click must take the key signature accidental");
  const percussion = makeClef("percussion");
  const snare = pitchAtStaffY(staffY(makePitch("C", 0, 5), percussion, 10, 4), percussion, 10, 4);
  assert.deepEqual(drumDisplayForPitch(snare), { step: "C", octave: 5, stem: "up" });
  const kick = pitchAtStaffY(staffY(makePitch("F", 0, 4), percussion, 10, 4), percussion, 10, 4);
  assert.deepEqual(drumDisplayForPitch(kick), { step: "F", octave: 4, stem: "down" });
});

test("ornaments and dynamics carry Bravura glyph names", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), ornaments: ["trill", "inverted-mordent"], dynamics: [{ value: "p" }, { value: "sfz" }] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.marks.find((mark) => mark.value === "trill").glyphName, "ornamentTrill");
  assert.equal(result.marks.find((mark) => mark.value === "inverted-mordent").glyphName, "ornamentShortTrill");
  assert.equal(result.marks.find((mark) => mark.value === "p").glyphName, "dynamicPiano");
  assert.equal(result.marks.find((mark) => mark.value === "sfz").glyphName, "dynamicSforzando1");
});

test("the full MusicXML articulation family reaches a Bravura glyph", () => {
  const names = ["detached-legato", "spiccato", "stress", "unstress", "soft-accent", "scoop", "plop", "doit", "falloff"];
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), articulations: names }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  for (const name of names) {
    assert.ok(result.marks.find((mark) => mark.kind === "articulation" && mark.value === name)?.glyphName, `${name} must have a Bravura glyph`);
  }
});

test("spiccato uses the SMuFL stroke articulation above and below", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "low", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), articulations: ["spiccato"] }),
      makeNote({ id: "high", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), articulations: ["spiccato"] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Violin", staves: [staff("s1", 1, [measure])] })]));
  const low = result.events.find((event) => event.sourceId === "low");
  const high = result.events.find((event) => event.sourceId === "high");
  const lowMark = result.marks.find((mark) => mark.kind === "articulation" && mark.x === low?.x);
  const highMark = result.marks.find((mark) => mark.kind === "articulation" && mark.x === high?.x);
  assert.equal(lowMark?.placement, "below");
  assert.equal(lowMark?.glyphName, "articStaccatissimoStrokeBelow");
  assert.equal(highMark?.placement, "above");
  assert.equal(highMark?.glyphName, "articStaccatissimoStrokeAbove");
});

test("a part group spans its parts once per system", () => {
  const first = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const second = makeMeasure({ id: "m2", number: "1", attributes, voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const score = makeScore({
    id: "group-score",
    parts: [
      makePart({ id: "p1", name: "Violin", staves: [staff("s1", 1, [first])] }),
      makePart({ id: "p2", name: "Viola", staves: [staff("s2", 1, [second])] }),
    ],
    partGroups: [{ id: "g1", symbol: "bracket", partIds: ["p1", "p2"] }],
  });
  const result = layoutScore(score);
  assert.equal(result.partGroups.length, 1);
  assert.equal(result.partGroups[0].id, "g1");
  assert.equal(result.partGroups[0].symbol, "bracket");
  assert.ok(result.partGroups[0].bottom > result.partGroups[0].top);
});

test("a TAB note sits on its string and draws its fret number", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(0), time: makeTime(4, 4) });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: tabAttributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3 }),
    ] })],
  });
  const tabStaff = makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] });
  const result = layoutScore(makeScore({ id: "tab", parts: [makePart({ id: "p1", name: "Guitar", staves: [tabStaff] })] }));
  const event = result.events[0];
  assert.equal(event.tablature, true);
  assert.equal(event.fretTexts[0].text, "3");
  assert.equal(event.stem?.direction, "down");
  assert.ok((event.stem?.y1 ?? 0) > event.noteheads[0].y);
  assert.equal(result.staves[0].lines, 6);
  assert.equal(result.staves[0].height, 5);
  assert.ok(Math.abs(event.noteheads[0].y - result.staves[0].y) < 0.001);
});

test("a TAB staff draws its time signature but no key signature", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(2), time: makeTime(4, 4) });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: tabAttributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3 }),
    ] })],
  });
  const tabStaff = makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] });
  const result = layoutScore(makeScore({ id: "tab-key", parts: [makePart({ id: "p1", name: "Guitar", staves: [tabStaff] })] }));
  assert.equal(result.symbols.filter((symbol) => symbol.kind === "key").length, 0, "TAB has no key signature");
  assert.ok(result.symbols.some((symbol) => symbol.kind === "time"), "the time signature still shows");
});

test("TAB rhythm sits below the staff and a tied fret is marked", () => {
  const tabAttributes = makeAttributes({ clef: makeClef("TAB", 5), key: makeKey(0), time: makeTime(4, 4) });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: tabAttributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 3, tie: { start: true } }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: eighth, pitch: makePitch("E", 0, 4), string: 1, fret: 3, tie: { stop: true }, beam: "1:begin" }),
      makeNote({ id: "n3", position: fraction(3, 8), writtenDuration: eighth, pitch: makePitch("G", 0, 4), string: 1, fret: 5, beam: "1:end" }),
    ] })],
  });
  const tabStaff = makeStaff({ id: "s1", number: 1, lines: 6, measures: [measure] });
  const result = layoutScore(makeScore({ id: "tab-rhythm", parts: [makePart({ id: "p1", name: "Guitar", staves: [tabStaff] })] }));
  const staff = result.staves[0];
  const staffBottom = staff.y + (staff.lines - 1) * staff.lineSpacing;
  assert.equal(result.events[1].fretTexts[0].tied, true);
  assert.equal(result.events[1].stem?.direction, "down");
  assert.ok(Math.abs((result.events[1].stem?.y1 ?? 0) - staffBottom) < 0.001);
  assert.equal(result.beams.length, 1);
  assert.ok(result.beams[0].y1 > staffBottom);
});

test("a grace note sits before its main note at reduced size", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "g1", position: fraction(0, 4), writtenDuration: eighth, pitch: makePitch("B", 0, 4), grace: true, graceSlash: true }),
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const grace = result.events.find((event) => event.eventId === "g1");
  const main = result.events.find((event) => event.eventId === "n1");
  assert.ok(grace.x < main.x);
  assert.equal(grace.noteheads[0].scale, 0.7);
  assert.equal(grace.graceSlash, true);
  assert.equal(grace.flags[0].scale, 0.7);
  assert.equal(result.beams.length, 0);
});

test("a cue note gets a reduced notehead", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), cue: true }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.events[0].noteheads[0].scale, 0.7);
});

test("a MusicXML note-size scales a cue notehead", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), cue: true, noteSize: 0.8 }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.events[0].noteheads[0].scale, 0.8);
  assert.equal(result.events[0].flags.length, 0);
});

test("chord accidentals get one collision-free column per tone", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeChord({ id: "c1", position: fraction(0, 4), writtenDuration: quarter, pitches: [makePitch("C", 1, 5), makePitch("E", -1, 5)] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const chord = result.events.find((event) => event.sourceId === "c1");
  assert.equal(chord.accidentals.length, 2);
  assert.deepEqual(chord.accidentals.map((accidental) => accidental.glyphName), ["accidentalFlat", "accidentalSharp"]);
  assert.notEqual(chord.accidentals[0].x, chord.accidentals[1].x);
  assert.equal(chord.accidental, chord.accidentals[0]);
});

test("a tuplet run gets one bracket and its actual number", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } });
  const notes = [0, 1, 2].map((index) => makeNote({
    id: `t${index + 1}`, position: fraction(index, 12), writtenDuration: triplet,
    pitch: makePitch("C", 0, 5),
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.tuplets.length, 1);
  assert.deepEqual(result.tuplets[0].eventIds, ["t1", "t2", "t3"]);
  assert.equal(result.tuplets[0].actual, 3);
  assert.equal(result.tuplets[0].normal, 2);
  assert.deepEqual(result.tuplets[0].glyphNames, ["tuplet3"]);
  assert.ok(result.tuplets[0].x2 > result.tuplets[0].x1);
});

test("two adjacent triplets are drawn as two brackets", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } });
  const notes = Array.from({ length: 6 }, (_, index) => makeNote({
    id: `t${index + 1}`, position: fraction(index, 12), writtenDuration: triplet,
    pitch: makePitch("C", 0, 5),
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.tuplets.length, 2);
  assert.deepEqual(result.tuplets.map((tuplet) => tuplet.eventIds), [["t1", "t2", "t3"], ["t4", "t5", "t6"]]);
  assert.ok(result.tuplets[0].x2 < result.tuplets[1].x1, "each triplet bracket covers only its own three notes");
});

test("a bracket=no tuplet keeps its number without drawing a bracket", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2, bracket: false } });
  const notes = [0, 1, 2].map((index) => makeNote({
    id: `n${index + 1}`, position: fraction(index, 12), writtenDuration: triplet,
    pitch: makePitch("C", 0, 5),
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.tuplets.length, 1);
  assert.equal(result.tuplets[0].bracket, false);
  assert.deepEqual(result.tuplets[0].glyphNames, ["tuplet3"]);
});

test("a long 4/4 eighth run beams in groups of four", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: Array.from({ length: 8 }, (_, index) =>
      makeNote({ id: `e${index + 1}`, position: fraction(index, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5) })
    ) })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [4, 4]);
});

test("a dotted eighth plus a sixteenth puts the second beam on the sixteenth's inner side", () => {
  const dottedEighth = makeWrittenDuration(8, { dots: 1 });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "d", position: fraction(0, 4), writtenDuration: dottedEighth, pitch: makePitch("C", 0, 5) }),
      makeNote({ id: "s", position: fraction(3, 16), writtenDuration: sixteenth, pitch: makePitch("D", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const beam = result.beams[0];
  const second = beam?.segments?.find((segment) => segment.level === 1);
  const sixteenthEvent = result.events.find((event) => event.eventId === "s");
  assert.ok(second !== undefined && sixteenthEvent?.stem !== undefined);
  assert.equal(second.x2, sixteenthEvent.stem.x);
  assert.ok(second.x1 < second.x2, "the stub points back toward the dotted eighth, not past the sixteenth");
});

test("secondary beams stop where a 16th run meets an eighth", () => {
  const beatDurations = [sixteenth, sixteenth, eighth];
  const events = [];
  for (let beat = 0; beat < 4; beat += 1) {
    for (let index = 0; index < beatDurations.length; index += 1) {
      events.push(makeNote({
        id: `b${beat}n${index}`,
        position: fraction(beat * 4 + index, 16),
        writtenDuration: beatDurations[index],
        pitch: makePitch("C", 0, 5),
      }));
    }
  }
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events })] });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [3, 3, 3, 3]);
  for (const beam of result.beams) {
    assert.deepEqual(beam.segments?.map((segment) => segment.level), [0, 1]);
    assert.equal(beam.segments?.[1].x1, beam.segments?.[0].x1);
    assert.ok(beam.segments?.[1].x2 < beam.segments?.[0].x2);
  }
});

test("5/8 eighths beam in a 2+3 pattern", () => {
  const time58 = makeTime(5, 8);
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: time58 }),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "e1", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5) }),
      makeNote({ id: "e2", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("D", 0, 5) }),
      makeNote({ id: "e3", position: fraction(2, 8), writtenDuration: eighth, pitch: makePitch("E", 0, 5) }),
      makeNote({ id: "e4", position: fraction(3, 8), writtenDuration: eighth, pitch: makePitch("F", 0, 5) }),
      makeNote({ id: "e5", position: fraction(4, 8), writtenDuration: eighth, pitch: makePitch("G", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [2, 3]);
});

test("an additive 3+2+2/8 meter beams in its stated groups", () => {
  const time322 = makeTime(7, 8, undefined, [3, 2, 2]);
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: time322 }),
    voices: [makeVoice({ id: "v1", number: 1, events: Array.from({ length: 7 }, (_, index) =>
      makeNote({ id: `a${index + 1}`, position: fraction(index, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5) })
    ) })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.beams.map((beam) => beam.eventIds.length), [3, 2, 2]);
});

test("extra dynamic levels use their Bravura glyphs", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), dynamics: [{ value: "sfp" }, { value: "sfpp" }, { value: "sff" }, { value: "fz" }] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.marks.filter((mark) => mark.kind === "dynamic").map((mark) => mark.glyphName), [
    "dynamicSforzandoPiano", "dynamicSforzandoPianissimo", "dynamicSforzato", "dynamicForzando",
  ]);
});

test("3/8 eighth notes beam as one group across the bar", () => {
  const time38 = makeTime(3, 8);
  const measure = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: time38 }),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "e1", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5) }),
      makeNote({ id: "e2", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("D", 0, 5) }),
      makeNote({ id: "e3", position: fraction(2, 8), writtenDuration: eighth, pitch: makePitch("E", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.beams.length, 1);
  assert.deepEqual(result.beams[0].eventIds, ["e1", "e2", "e3"]);
});

test("a tuplet that crosses a beat stays in one automatic beam", () => {
  const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } });
  const notes = [
    makeNote({ id: "c1", position: fraction(3, 8), writtenDuration: triplet, pitch: makePitch("C", 0, 5) }),
    makeNote({ id: "c2", position: fraction(11, 24), writtenDuration: triplet, pitch: makePitch("C", 0, 5) }),
    makeNote({ id: "c3", position: fraction(13, 24), writtenDuration: triplet, pitch: makePitch("C", 0, 5) }),
  ];
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: notes })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const beam = result.beams.find((candidate) => candidate.eventIds.length === 3);
  assert.ok(beam);
  assert.deepEqual(beam.eventIds, ["c1", "c2", "c3"]);
});

test("a tie crossing a system break becomes one span per system", () => {
  const first = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), tie: { start: true } }),
    ] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [
      makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), tie: { stop: true } }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [first, second])] })]), { maxMeasuresPerSystem: 1 });
  const ties = result.spans.filter((span) => span.kind === "tie");
  assert.equal(ties.length, 2);
  assert.equal(ties[0].x2, result.systems[0].x + result.systems[0].width);
  assert.equal(ties[1].x1, result.systems[1].x);
});

test("a chord tie crossing a system break follows each system's staff", () => {
  const first = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeChord({ id: "c1", position: fraction(0, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ start: true }, undefined], slur: { start: true } }),
    ] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [
      makeChord({ id: "c2", position: fraction(0, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ stop: true }, undefined], slur: { stop: true } }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [first, second])] })]), { maxMeasuresPerSystem: 1 });
  const ties = result.spans.filter((span) => span.kind === "tie");
  assert.equal(ties.length, 2);
  const noteY = (sourceId) => result.events.flatMap((event) => event.noteheads).find((head) => head.sourceId === sourceId)?.y;
  assert.equal(ties[0].y1, ties[0].y2, "the first system's tie must not dive toward the next system");
  assert.equal(ties[1].y1, ties[1].y2, "the second system's tie must be horizontal");
  assert.equal(ties[0].y1, noteY("c1-1"));
  assert.equal(ties[1].y1, noteY("c2-1"));
  const slurs = result.spans.filter((span) => span.kind === "slur");
  assert.equal(slurs.length, 2);
  assert.ok(slurs.every((span) => span.y1 === span.y2));
});

test("a tie crossing two system breaks gets a segment on every system", () => {
  const measures = [0, 1, 2].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [
      makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), ...(index === 0 ? { tie: { start: true } } : {}), ...(index === 2 ? { tie: { stop: true } } : {}) }),
    ] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]), { maxMeasuresPerSystem: 1 });
  assert.equal(result.systems.length, 3);
  const ties = result.spans.filter((span) => span.kind === "tie");
  assert.equal(ties.length, 3);
  assert.deepEqual(ties.map((span) => span.pageIndex), result.systems.map((system) => system.pageIndex));
  assert.equal(ties[0].x2, result.systems[0].x + result.systems[0].width);
  assert.equal(ties[1].x1, result.systems[1].x);
  assert.equal(ties[1].x2, result.systems[1].x + result.systems[1].width);
  assert.equal(ties[2].x1, result.systems[2].x);
  const noteY = (sourceId) => result.events.find((event) => event.sourceId === sourceId)?.noteheads[0]?.y;
  const expectedY = ["n0", "n1", "n2"].map(noteY);
  assert.deepEqual(ties.map((span) => span.y1), expectedY);
  assert.deepEqual(ties.map((span) => span.y2), expectedY);
});

test("chord ties and slurs produce spans", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeChord({ id: "c1", position: fraction(0, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ start: true }, undefined], slur: { start: true } }),
      makeChord({ id: "c2", position: fraction(1, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ stop: true }, undefined], slur: { stop: true } }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.spans.filter((span) => span.kind === "tie").length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "slur").length, 1);
});

test("voices at the same onset are horizontally separated and custom staff lines are carried into layout", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [
      makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
      makeVoice({ id: "v2", number: 2, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
    ],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines: 4, measures: [measure] })] })]));
  assert.equal(result.staves[0].lines, 4);
  const first = result.events.find((event) => event.sourceId === "n1");
  const second = result.events.find((event) => event.sourceId === "n2");
  assert.ok(first && second);
  assert.ok(second.x > first.x, "the lower voice must move right of the upper voice");
  assert.equal(first.stem?.direction, "up");
  assert.equal(second.stem?.direction, "down");
});

test("horizontal spacing gives short values more room than linear time", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const first = result.events.find((event) => event.sourceId === "n1");
  const second = result.events.find((event) => event.sourceId === "n2");
  const layoutMeasure = result.measures[0];
  assert.ok(first && second);
  const contentWidth = layoutMeasure.x + layoutMeasure.width - first.x - 1;
  const ratio = (second.x - first.x) / contentWidth;
  assert.ok(ratio > 0.25, `expected the quarter note to receive more than linear space, got ${ratio}`);
  assert.ok(ratio < 0.5);
});

test("multi-page scores carry page numbers", () => {
  const measures = [0, 1].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]), { pageHeight: 22, maxMeasuresPerSystem: 1 });
  assert.ok(result.pages.length > 1);
  const numbers = result.symbols.filter((symbol) => symbol.kind === "pageNumber").map((symbol) => symbol.text);
  assert.deepEqual(numbers, result.pages.map((_, index) => String(index + 1)));
});

test("articulations sit on the notehead side of the stem", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "low", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), articulations: ["accent"] }),
      makeNote({ id: "high", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), articulations: ["accent"] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const low = result.events.find((event) => event.sourceId === "low");
  const high = result.events.find((event) => event.sourceId === "high");
  assert.equal(low?.stem?.direction, "up");
  assert.equal(high?.stem?.direction, "down");
  const lowMark = result.marks.find((mark) => mark.kind === "articulation" && mark.x === low?.x);
  const highMark = result.marks.find((mark) => mark.kind === "articulation" && mark.x === high?.x);
  assert.equal(lowMark?.placement, "below");
  assert.equal(lowMark?.glyphName, "articAccentBelow");
  assert.ok(lowMark && low && lowMark.y > low.noteheads[0].y);
  assert.equal(highMark?.placement, "above");
  assert.equal(highMark?.glyphName, "articAccentAbove");
  assert.ok(highMark && high && highMark.y < high.noteheads[0].y);
});

test("notehead and stem overrides win over automatic engraving", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), notehead: "x", stem: "down" }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const event = result.events.find((candidate) => candidate.sourceId === "n1");
  assert.equal(event?.noteheads[0]?.glyphName, "noteheadXBlack");
  assert.equal(event?.stem?.direction, "down");
});

test("four 4/4 measures fit one system without widening the page", () => {
  const measures = [0, 1, 2, 3].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.systems.length, 1);
  assert.equal(result.systems[0].width, 72);
  const widths = result.measures.map((measure) => measure.width);
  assert.ok(widths[0] > widths[1]);
  assert.ok(widths.slice(1).every((width) => width === widths[1]));
  assert.equal(widths.reduce((sum, width) => sum + width, 0), 72);
  assert.equal(result.measures[0].x, 4);
  assert.equal(result.measures[3].x + result.measures[3].width, 76);
});

test("4/4 measures pack four per system and the remainder fills the next", () => {
  const measures = Array.from({ length: 7 }, (_, index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.systems.length, 2);
  assert.deepEqual(result.systems.map((system) => system.measureIndexes.length), [4, 3]);
  assert.ok(result.systems.every((system) => system.width === 72));
  assert.equal(result.measures.length, 7);
  assert.ok(result.measures[1].width > 16);
  assert.ok(result.measures[0].width > result.measures[1].width);
  assert.equal(result.measures[6].x + result.measures[6].width, 76);
});

test("2/4 measures pack five per system instead of a fixed count", () => {
  const time24 = makeTime(2, 4);
  const attributes24 = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: time24 });
  const measures = Array.from({ length: 5 }, (_, index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes: attributes24,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.systems.length, 1);
  assert.equal(result.systems[0].measureIndexes.length, 5);
  assert.ok(result.measures[1].width > 12);
  assert.ok(Math.abs(result.measures[4].x + result.measures[4].width - 76) < 1e-9);
});

test("maxSystemsPerPage starts a new page after the stated number of systems", () => {
  const measures = [0, 1, 2, 3].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]), {
    pageWidth: 80, pageHeight: 1200, maxMeasuresPerSystem: 2, maxSystemsPerPage: 1,
  });
  assert.equal(result.systems.length, 2);
  assert.deepEqual(result.pages.map((page) => page.systemIndexes.length), [1, 1]);
});

test("MusicXML system, top-system and staff distances drive layout", () => {
  const measuresFor = (prefix) => [0, 1].map((index) => makeMeasure({
    id: `${prefix}-m${index}`, number: String(index + 1), attributes,
    ...(index === 1 ? { layoutBreak: "system" } : {}),
    voices: [makeVoice({ id: `${prefix}-v${index}`, number: 1, events: [makeNote({ id: `${prefix}-n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const score = makeScore({
    id: "spacing-score",
    layout: { systemDistance: 13, topSystemDistance: 20, staffDistances: { "1": 8 } },
    parts: [makePart({
      id: "p1", name: "Piano",
      staves: [staff("s1", 1, measuresFor("a")), staff("s2", 2, measuresFor("b"), makeClef("F", 4))],
    })],
  });
  const result = layoutScore(score);
  assert.equal(result.systems.length, 2);
  assert.equal(result.staves[0].y, 20, "the first staff line starts at top-system-distance");
  assert.equal(result.staves[1].y - (result.staves[0].y + result.staves[0].height), 8, "staff-distance is the gap between staves");
  assert.equal(result.systems[1].y - (result.systems[0].y + result.systems[0].height), 9, "system-distance is the gap between system boxes after the 4-space system padding");
});

test("fingering becomes a text mark above the note", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), fingering: ["1", "3"] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Guitar", staves: [staff("s1", 1, [measure])] })]));
  const marks = result.marks.filter((mark) => mark.kind === "fingering");
  assert.deepEqual(marks.map((mark) => mark.value), ["1", "3"]);
  assert.ok(marks.every((mark) => mark.placement === "above"));
});

test("a chord frame reaches the chord-symbol layout and SVG", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })],
    chordSymbols: [{ id: "cs1", position: fraction(0, 4), value: "C", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }, { string: 2, fret: 2 }] } }],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Guitar", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.chordSymbols[0].frame?.notes.map((note) => note.fret), [3, 2]);
});

test("guitar techniques become text marks", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), guitarTechniques: [{ kind: "bend", alter: 1 }, { kind: "hammer-on" }, { kind: "palm-mute" }] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Guitar", staves: [staff("s1", 1, [measure])] })]));
  assert.deepEqual(result.marks.filter((mark) => mark.kind === "technique").map((mark) => mark.value), ["B +1", "H", "P.M."]);
});

test("a beam that spans two staves becomes one cross-staff beam", () => {
  const eighth = makeWrittenDuration(8);
  const upper = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5), beam: "1:begin" }),
    ] })],
  });
  const lower = makeMeasure({
    id: "m2", number: "1", attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [
      makeNote({ id: "n2", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 4), beam: "1:end" }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [upper]), staff("s2", 2, [lower])] })]));
  assert.equal(result.beams.length, 1);
  assert.deepEqual(result.beams[0].eventIds, ["n1", "n2"]);
});

test("stem direction uses the farthest note from the middle line and points down on it", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "middle", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("B", 0, 4) }),
      makeChord({ id: "wide", position: fraction(1, 4), writtenDuration: quarter, pitches: [makePitch("A", 0, 4), makePitch("C", 0, 5)] }),
      makeChord({ id: "high", position: fraction(2, 4), writtenDuration: quarter, pitches: [makePitch("A", 0, 4), makePitch("A", 0, 5)] }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.events.find((event) => event.sourceId === "middle")?.stem?.direction, "down");
  assert.equal(result.events.find((event) => event.sourceId === "wide")?.stem?.direction, "down", "a symmetric wide chord resolves downward");
  assert.equal(result.events.find((event) => event.sourceId === "high")?.stem?.direction, "down", "the farthest note above the middle line decides");
});

test("accidental state is computed in time order across voices", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [
      makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "late-sharp", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("C", 1, 4) })] }),
      makeVoice({ id: "v2", number: 2, events: [makeNote({ id: "early-natural", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
    ],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.events.find((event) => event.sourceId === "early-natural")?.accidentals?.length ?? 0, 0);
  assert.equal(result.events.find((event) => event.sourceId === "late-sharp")?.accidentals?.[0]?.glyphName, "accidentalSharp");
});

test("key-signature changes cancel removed accidentals before the new signature", () => {
  const first = makeMeasure({
    id: "m1", number: "1", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(2), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 5) })] })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 5) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [first, second])] })]));
  const secondMeasureKeys = result.symbols.filter((symbol) => symbol.kind === "key" && symbol.measureIndex === 1);
  assert.deepEqual(secondMeasureKeys.map((symbol) => symbol.glyphName), ["accidentalNatural", "accidentalNatural"]);
});
