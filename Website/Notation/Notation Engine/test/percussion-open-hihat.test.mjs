import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import * as engine from "../dist/index.js";
import {
  fraction, layoutScore, makeAttributes, makeChord, makeClef, makeInstrument, makeMeasure,
  makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
  pitchToMidi, readMusicXml,
} from "../dist/index.js";

const adapterPath = fileURLToPath(new URL("../../../Writer/Writer Engine/score-adapter.js", import.meta.url));
const adapter = await import(`data:text/javascript;base64,${Buffer.from(readFileSync(adapterPath, "utf8")).toString("base64")}`);

const DURATIONS = [
  [1, "noteheadXWhole"],
  [2, "noteheadXHalf"],
  [4, "noteheadXBlack"],
  [8, "noteheadXBlack"],
  [16, "noteheadXBlack"],
  [32, "noteheadXBlack"],
];

function percussionScore(events) {
  return makeScore({
    id: "open-hihat",
    title: "Open hi-hat",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [makeVoice({ id: "voice", number: 1, events })],
        })],
      })],
    })],
  });
}

function openNote(base, beam) {
  return makeNote({
    id: `note-${base}`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(base),
    pitch: makePitch("G", 0, 5), notehead: "x-open", stem: "up",
    ...(beam === undefined ? {} : { beam }),
  });
}

function openChord(base, beam) {
  return makeChord({
    id: `chord-${base}`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(base),
    pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
    toneNoteheads: ["x-open", "normal"], stem: "up",
    ...(beam === undefined ? {} : { beam }),
  });
}

test("A1: x-open chooses its glyph by duration, as a note and as a chord tone", () => {
  for (const [base, glyph] of DURATIONS) {
    for (const beam of [undefined, "1:begin"]) {
      const note = layoutScore(percussionScore([openNote(base, beam)])).events[0];
      assert.equal(note?.noteheads[0]?.glyphName, glyph, `x-open note base ${base}, beam ${beam ?? "none"}`);
      const chord = layoutScore(percussionScore([openChord(base, beam)])).events[0];
      assert.equal(chord?.noteheads[0]?.glyphName, glyph, `x-open chord base ${base}, beam ${beam ?? "none"}`);
    }
  }
});

test("A2: the open marker is a small pictOpen ring centred above the head", () => {
  const layout = layoutScore(percussionScore([openChord(4)]));
  const event = layout.events[0];
  const head = event.noteheads.find((candidate) => candidate.pitch === "G5");
  const mark = layout.marks.find((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat");
  assert.ok(head !== undefined);
  assert.ok(mark !== undefined, "open hi-hat produced no marker");
  assert.equal(mark.glyphName, "pictOpen");
  assert.ok(mark.glyphScale !== undefined && mark.glyphScale < 0.5, "the open marker must be small, not a full notehead");
  const scale = mark.glyphScale ?? 1;
  const headCenter = head.x + head.bBox.bBoxNE[0] / 2;
  const markWidth = 1.144 * scale;
  assert.ok(Math.abs((mark.x + markWidth / 2) - headCenter) < 0.05, `mark centre ${mark.x + markWidth / 2} != head centre ${headCenter}`);
  const headTop = head.y - head.bBox.bBoxNE[1];
  const markBottom = mark.y;
  assert.ok(markBottom < headTop - 0.5, `mark bottom ${markBottom} must clear head top ${headTop}`);
  assert.ok(markWidth < head.bBox.bBoxNE[0], "the marker must be smaller than the head");
  assert.equal(layout.marks.filter((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat").length, 1);
});

test("A3: an open 16th in a beamed group clears the beam without breaking the group", () => {
  const events = [];
  for (let index = 0; index < 16; index += 1) {
    const beam = index % 4 === 0 ? "1:begin" : index % 4 === 3 ? "1:end" : "1:continue";
    events.push(makeNote({
      id: `hat-${index}`, position: fraction(index, 16), writtenDuration: makeWrittenDuration(16),
      pitch: makePitch("G", 0, 5), notehead: index === 5 ? "x-open" : "x", stem: "up", beam,
    }));
  }
  const layout = layoutScore(percussionScore(events));
  assert.equal(layout.beams.length, 4, "the open 16th must not split the beam group");
  const open = layout.events.find((event) => event.sourceId === "hat-5");
  const beam = layout.beams.find((candidate) => candidate.eventIds.includes("hat-5"));
  assert.ok(open !== undefined);
  assert.ok(beam !== undefined);
  assert.deepEqual(beam.eventIds, ["hat-4", "hat-5", "hat-6", "hat-7"]);
  const mark = layout.marks.find((candidate) => candidate.value === "open-hi-hat");
  assert.ok(mark !== undefined);
  const beamY = beam.y1 + (beam.y2 - beam.y1) * ((mark.x - beam.x1) / (beam.x2 - beam.x1));
  assert.ok(mark.y <= beamY - beam.thickness / 2 - 0.2, `mark bottom ${mark.y} must keep a 0.2-space gap above the beam top ${beamY - beam.thickness / 2}`);
  const head = open.noteheads[0];
  assert.ok(head !== undefined);
  assert.ok(Math.abs((mark.x + 1.144 * (mark.glyphScale ?? 1) / 2) - (head.x + head.bBox.bBoxNE[0] / 2)) < 0.05);
});

test("B1: hands and feet stems are separate lines on every beat", () => {
  const hands = [
    makeNote({ id: "snare", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 5), notehead: "normal", stem: "down" }),
  ];
  const feet = [makeNote({ id: "kick", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("F", 0, 4), notehead: "normal", stem: "down" })];
  const score = makeScore({
    id: "b1", title: "B1",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [
            makeVoice({ id: "hands", number: 1, events: hands }),
            makeVoice({ id: "feet", number: 2, events: feet }),
          ],
        })],
      })],
    })],
  });
  const layout = layoutScore(score);
  const stems = layout.events.filter((event) => event.stem !== undefined).map((event) => ({ id: event.sourceId, voice: event.voiceNumber, ...event.stem }));
  for (let left = 0; left < stems.length; left += 1) {
    for (let right = left + 1; right < stems.length; right += 1) {
      const a = stems[left];
      const b = stems[right];
      if (a.voice === b.voice) continue;
      const overlap = Math.min(a.y1, a.y2) < Math.max(b.y1, b.y2) && Math.min(b.y1, b.y2) < Math.max(a.y1, a.y2);
      assert.ok(!(overlap && Math.abs(a.x - b.x) < 0.5), `${a.id} and ${b.id} stems merge into one line at x=${a.x}`);
    }
  }
});

test("B1: a separated flagged stem keeps its flag", () => {
  const hands = [
    makeNote({ id: "snare", position: fraction(0, 4), writtenDuration: makeWrittenDuration(8), pitch: makePitch("C", 0, 5), notehead: "normal", stem: "down" }),
  ];
  const feet = [makeNote({ id: "kick", position: fraction(0, 4), writtenDuration: makeWrittenDuration(8), pitch: makePitch("F", 0, 4), notehead: "normal", stem: "down" })];
  const layout = layoutScore(makeScore({
    id: "b1-flag", title: "B1 flag",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [
            makeVoice({ id: "hands", number: 1, events: hands }),
            makeVoice({ id: "feet", number: 2, events: feet }),
          ],
        })],
      })],
    })],
  }));
  const snare = layout.events.find((event) => event.sourceId === "snare");
  assert.ok(snare?.stem !== undefined);
  assert.ok(snare.flags.length > 0, "the eighth note must carry a flag");
  for (const flag of snare.flags) assert.ok(Math.abs(flag.x - (snare.stem.x + snare.stem.thickness / 2)) < 0.001, "a moved stem must carry its flag at its right edge");
});

test("B2: every voice at one onset shares one note column without merging unisons", () => {
  const voice = (number, id, pitch) => makeVoice({
    id: `voice-${number}`, number,
    events: [makeNote({ id, position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch, notehead: "normal", stem: number % 2 === 0 ? "down" : "up" })],
  });
  const score = makeScore({
    id: "b2", title: "B2",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [
            voice(1, "hat", makePitch("G", 0, 5)),
            voice(2, "snare", makePitch("C", 0, 5)),
            voice(3, "kick", makePitch("F", 0, 4)),
            voice(4, "unison", makePitch("C", 0, 5)),
          ],
        })],
      })],
    })],
  });
  const layout = layoutScore(score);
  assert.equal(layout.events.length, 4, "unison pitches from two voices must stay two events");
  const xs = layout.events.map((event) => event.noteheads[0]?.x);
  assert.ok(xs.every((x) => x !== undefined && Math.abs(x - xs[0]) < 1e-6), `voices drifted out of one column: ${xs.join(", ")}`);
  const unison = layout.events.filter((event) => event.noteheads[0]?.pitch === "C5");
  assert.equal(unison.length, 2, "two C5 voices must keep two noteheads");
});

test("B3: a tone without a notehead takes its lane from the sounding GM key", () => {
  const openKey = makePitch("A", 1, 2);
  const snareKey = makePitch("D", 0, 2);
  assert.equal(pitchToMidi(openKey), 46);
  assert.equal(pitchToMidi(snareKey), 38);
  const note = layoutScore(percussionScore([makeNote({
    id: "keyed-open", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("G", 0, 5), soundingPitch: openKey,
  })])).events[0];
  assert.equal(note?.noteheads[0]?.glyphName, "noteheadXBlack");
  const noteLayout = layoutScore(percussionScore([makeNote({
    id: "keyed-open", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("G", 0, 5), soundingPitch: openKey,
  })]));
  assert.equal(noteLayout.marks.find((mark) => mark.value === "open-hi-hat")?.glyphName, "pictOpen");

  const chord = layoutScore(percussionScore([makeChord({
    id: "keyed-chord", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
    soundingPitches: [openKey, snareKey],
  })])).events[0];
  assert.deepEqual(chord?.noteheads.map((head) => head.glyphName), ["noteheadXBlack", "noteheadBlack"]);

  const stated = layoutScore(percussionScore([makeChord({
    id: "stated", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
    soundingPitches: [openKey, snareKey], toneNoteheads: ["cross", "normal"],
  })]));
  assert.deepEqual(stated.events[0]?.noteheads.map((head) => head.glyphName), ["noteheadPlusBlack", "noteheadBlack"]);
  assert.equal(stated.marks.some((mark) => mark.value === "open-hi-hat"), false, "a stated tone notehead must win over the lane table");
});

test("C1: the Writer adapter and MusicXML render the same percussion notation", () => {
  const quarter = { numerator: 1, denominator: 4 };
  const writerDocument = {
    schemaVersion: 1,
    id: "writer-percussion",
    title: "Percussion adapter",
    instruments: [{ id: "kit", name: "Drum Kit", percussion: true }],
    parts: [{
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [{
        id: "staff", number: 1,
        measures: [{
          id: "measure", number: 1,
          meter: { beats: 4, beatUnit: 4 },
          clef: { sign: "percussion" },
          keySignature: { fifths: 0 },
          voices: [{
            id: "voice", number: 1,
            events: [
              { kind: "note", id: "open", onsetPosition: { numerator: 0, denominator: 4 }, duration: quarter, pitch: { step: "G", octave: 5, alter: 0 }, soundingPitch: { step: "A", alter: 1, octave: 2 }, notehead: "x-open", stem: "up" },
              { kind: "note", id: "snare", onsetPosition: { numerator: 1, denominator: 4 }, duration: quarter, pitch: { step: "C", octave: 5, alter: 0 }, soundingPitch: { step: "D", alter: 0, octave: 2 }, notehead: "normal", stem: "up" },
              { kind: "chord", id: "chord", onsetPosition: { numerator: 2, denominator: 4 }, duration: quarter, pitches: [{ step: "G", octave: 5, alter: 0 }, { step: "C", octave: 5, alter: 0 }], pitchSounding: [{ step: "A", alter: 1, octave: 2 }, { step: "D", alter: 0, octave: 2 }], stem: "up" },
              { kind: "note", id: "snare-2", onsetPosition: { numerator: 3, denominator: 4 }, duration: quarter, pitch: { step: "C", octave: 5, alter: 0 }, soundingPitch: { step: "D", alter: 0, octave: 2 }, notehead: "normal", stem: "up" },
            ],
          }],
        }],
      }],
    }],
  };
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="I47"><instrument-name>Open Hi-Hat</instrument-name></score-instrument><midi-instrument id="I47"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>47</midi-unpitched></midi-instrument><score-instrument id="I39"><instrument-name>Acoustic Snare</instrument-name></score-instrument><midi-instrument id="I39"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>39</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef></attributes><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I47"/><voice>1</voice><type>quarter</type><notehead>x-open</notehead><stem>up</stem></note><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I39"/><voice>1</voice><type>quarter</type><notehead>normal</notehead><stem>up</stem></note><note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I47"/><voice>1</voice><type>quarter</type><notehead>x-open</notehead><stem>up</stem></note><note><chord/><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I39"/><voice>1</voice><type>quarter</type><notehead>normal</notehead><stem>up</stem></note><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I39"/><voice>1</voice><type>quarter</type><notehead>normal</notehead><stem>up</stem></note></measure></part></score-partwise>`;
  const adapterScore = adapter.toCanonicalScore(writerDocument, engine);
  const xmlScore = readMusicXml(xml).score;
  const signature = (layout) => ({
    events: layout.events.map((event) => ({
      pitch: event.noteheads.map((head) => head.pitch),
      glyphs: event.noteheads.map((head) => head.glyphName),
      stem: event.stem?.direction,
      y: event.noteheads.map((head) => head.y),
    })),
    marks: layout.marks.map((mark) => ({ value: mark.value, glyph: mark.glyphName, scale: mark.glyphScale, y: mark.y })),
  });
  assert.deepEqual(signature(layoutScore(adapterScore)), signature(layoutScore(xmlScore)));
});

test("C2: a derived or missing percussion field is reported, never guessed silently", () => {
  const lane = layoutScore(percussionScore([makeNote({
    id: "kick-lane", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("F", 0, 5),
  })]));
  const laneCodes = lane.diagnostics.filter((diagnostic) => diagnostic.code === "PERC_FIELD_DERIVED");
  assert.equal(laneCodes.length, 2);
  assert.ok(laneCodes.some((diagnostic) => /notehead derived from the lane table/.test(diagnostic.message)));
  assert.ok(laneCodes.some((diagnostic) => /stem derived from the lane table/.test(diagnostic.message)));

  const sounding = layoutScore(percussionScore([makeNote({
    id: "open-key", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("G", 0, 5), soundingPitch: makePitch("A", 1, 2),
  })]));
  assert.ok(sounding.diagnostics.some((diagnostic) => diagnostic.code === "PERC_FIELD_DERIVED" && /notehead derived from the sounding key/.test(diagnostic.message)));

  const missing = layoutScore(percussionScore([makeNote({
    id: "unknown-lane", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 7),
  })]));
  const missingCodes = missing.diagnostics.filter((diagnostic) => diagnostic.code === "PERC_FIELD_MISSING");
  assert.equal(missingCodes.length, 2);
  assert.ok(missingCodes.some((diagnostic) => /has no notehead/.test(diagnostic.message)));
  assert.ok(missingCodes.some((diagnostic) => /has no stem/.test(diagnostic.message)));
});

test("C3: a malformed percussion note is dropped with a named diagnostic", () => {
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drum Kit</part-name><score-instrument id="I38"><instrument-name>Snare</instrument-name></score-instrument><midi-instrument id="I38"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>39</midi-unpitched></midi-instrument></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign></clef></attributes><note><unpitched><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I38"/><voice>1</voice><type>quarter</type></note><note><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>4</duration><instrument id="I38"/><voice>1</voice><type>quarter</type></note></measure></part></score-partwise>`;
  const result = readMusicXml(xml);
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events.length, 1, "the good note must survive");
  const dropped = result.diagnostics.filter((diagnostic) => diagnostic.code === "MUSICXML_PERCUSSION_DROPPED_EVENT");
  assert.equal(dropped.length, 1);
  assert.match(dropped[0].message, /dropped: no display-step or display-octave/);
});

test("A2: half-open and closed states use their own SMuFL markers", () => {
  const cases = [
    ["x-half-open", "pictHalfOpen1"],
    ["x-half-open-2", "pictHalfOpen2"],
    ["x-closed", "brassMuteClosed"],
  ];
  for (const [notehead, glyph] of cases) {
    const score = percussionScore([makeNote({
      id: notehead, position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
      pitch: makePitch("G", 0, 5), notehead, stem: "up",
    })]);
    const layout = layoutScore(score);
    const event = layout.events[0];
    assert.equal(event?.noteheads[0]?.glyphName, "noteheadXBlack", `${notehead} keeps the x head`);
    const mark = layout.marks.find((candidate) => candidate.kind === "articulation" && candidate.value !== "open-hi-hat" && candidate.glyphName === glyph);
    assert.ok(mark !== undefined, `${notehead} produced no ${glyph} marker`);
    assert.ok((mark.glyphScale ?? 1) < 0.5, `${notehead} marker is too large`);
  }
});

test("C2: four beats of hi-hat+snare in voice 1 over a kick in voice 2 never share one stem", () => {
  const hands = [];
  const feet = [];
  for (let beat = 0; beat < 4; beat += 1) {
    hands.push(makeChord({
      id: `hand-${beat}`, position: fraction(beat, 4), writtenDuration: makeWrittenDuration(4),
      pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
      toneNoteheads: [beat === 2 ? "x-open" : "x", "normal"], stem: "up",
    }));
    feet.push(makeNote({
      id: `foot-${beat}`, position: fraction(beat, 4), writtenDuration: makeWrittenDuration(4),
      pitch: makePitch("F", 0, 4), notehead: "normal", stem: "down",
    }));
  }
  const score = makeScore({
    id: "c2", title: "C2",
    instruments: [makeInstrument({ id: "kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "part", name: "Drum Kit", instrumentId: "kit",
      staves: [makeStaff({
        id: "staff", number: 1,
        measures: [makeMeasure({
          id: "measure", number: "1",
          attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
          voices: [
            makeVoice({ id: "hands", number: 1, events: hands }),
            makeVoice({ id: "feet", number: 2, events: feet }),
          ],
        })],
      })],
    })],
  });
  const layout = layoutScore(score);
  for (let beat = 0; beat < 4; beat += 1) {
    const hand = layout.events.find((event) => event.sourceId === `hand-${beat}`);
    const foot = layout.events.find((event) => event.sourceId === `foot-${beat}`);
    assert.ok(hand?.stem !== undefined, `beat ${beat + 1} hand stem missing`);
    assert.ok(foot?.stem !== undefined, `beat ${beat + 1} foot stem missing`);
    assert.equal(hand.stem.direction, "up");
    assert.equal(foot.stem.direction, "down");
    assert.ok(Math.abs(hand.stem.x - foot.stem.x) > 0.25, `beat ${beat + 1} stems share x=${hand.stem.x}`);
    const handRange = [Math.min(hand.stem.y1, hand.stem.y2), Math.max(hand.stem.y1, hand.stem.y2)];
    const footRange = [Math.min(foot.stem.y1, foot.stem.y2), Math.max(foot.stem.y1, foot.stem.y2)];
    assert.ok(!(footRange[0] < handRange[0] && footRange[1] > handRange[1]), `beat ${beat + 1} foot stem spans the hand stem`);
    assert.ok(!(handRange[0] < footRange[0] && handRange[1] > footRange[1]), `beat ${beat + 1} hand stem spans the foot stem`);
  }
  const open = layout.marks.filter((mark) => mark.value === "open-hi-hat");
  assert.equal(open.length, 1, "the open hi-hat on beat 3 must have exactly one marker");
  assert.ok(open[0].x >= layout.events.find((event) => event.sourceId === "hand-2").x - 1);
});
