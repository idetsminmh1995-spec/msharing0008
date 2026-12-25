import assert from "node:assert/strict";
import test from "node:test";
import {
  DRUM_INSTRUMENTS, drumDisplayForPitch, fraction, layoutScore, makeChord, makeClef, makeInstrument, makeMeasure, makeNote,
  makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, midiToScore, noteheadGlyphFor, pitchToMidi, readMusicXml,
} from "../dist/index.js";

function midiScore(key) {
  return midiToScore({
    format: 0,
    ticksPerQuarter: 480,
    tracks: [{ index: 0, name: "Drums", eventCount: 1 }],
    notes: [{ track: 0, channel: 9, note: key, velocity: 100, startTick: 0, endTick: 480 }],
    tempos: [{ tick: 0, microsecondsPerQuarter: 500000 }],
    timeSignatures: [{ tick: 0, numerator: 4, denominator: 4 }],
    keySignatures: [],
  });
}

test("a percussion event without notehead or stem takes both from its written lane", () => {
  for (let key = 35; key <= 81; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    assert.ok(mapping !== undefined, `GM ${key} has no mapping`);
    const score = midiScore(key);
    for (const measure of score.parts[0].staves[0].measures) {
      for (const voice of measure.voices) {
        for (const event of voice.events) {
          delete event.notehead;
          delete event.stem;
          if (event.kind === "chord") for (const tone of event.tones) delete tone.notehead;
        }
      }
    }
    const source = score.parts[0].staves[0].measures[0].voices[0].events[0];
    const explicit = pitchToMidi(source.soundingPitch) !== pitchToMidi(source.pitch) && DRUM_INSTRUMENTS[pitchToMidi(source.soundingPitch)] !== undefined;
    const lane = explicit ? mapping : drumDisplayForPitch({ step: mapping.step, octave: mapping.octave });
    const event = layoutScore(score).events[0];
    assert.equal(event.noteheads[0].glyphName, noteheadGlyphFor(4, lane?.notehead), `GM ${key} inferred the wrong notehead`);
    assert.equal(event.stem?.direction, lane?.stem, `GM ${key} inferred the wrong stem`);
  }
  assert.equal(drumDisplayForPitch({ step: "G", octave: 5 })?.notehead, "x");
  assert.equal(drumDisplayForPitch({ step: "C", octave: 5 })?.notehead, undefined);
  assert.equal(drumDisplayForPitch({ step: "D", octave: 4 })?.notehead, "x");
  assert.equal(drumDisplayForPitch({ step: "F", octave: 4 })?.notehead, undefined);
});

test("an explicit percussion notehead and stem win over the lane table", () => {
  const score = midiScore(42);
  const event = score.parts[0].staves[0].measures[0].voices[0].events[0];
  event.notehead = "diamond";
  event.stem = "down";
  let layout = layoutScore(score).events[0];
  assert.equal(layout.noteheads[0].glyphName, "noteheadDiamondBlack");
  assert.equal(layout.stem?.direction, "down");
  delete event.stem;
  layout = layoutScore(score).events[0];
  assert.equal(layout.noteheads[0].glyphName, "noteheadDiamondBlack");
  assert.equal(layout.stem?.direction, "up");
});

test("a G5+C5 percussion chord with no noteheads draws x and normal", () => {
  const score = makeScore({
    id: "percussion-g5-c5-chord",
    instruments: [makeInstrument({ id: "d", name: "Drums", percussion: true })],
    parts: [makePart({
      id: "p", name: "Drums", instrumentId: "d",
      staves: [makeStaff({
        id: "s", number: 1,
        measures: [makeMeasure({
          id: "m", number: "1",
          attributes: { clef: makeClef("percussion"), time: makeTime(4, 4) },
          voices: [makeVoice({ id: "v1", number: 1, events: [makeChord({
            id: "c", position: fraction(0, 1), writtenDuration: { base: 4, dots: 0 },
            pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
          })] })],
        })],
      })],
    })],
  });
  const chord = layoutScore(score).events.find((event) => event.noteheads.length === 2);
  assert.ok(chord !== undefined);
  assert.deepEqual(chord.noteheads.map((head) => `${head.pitch}:${head.glyphName}`), ["G5:noteheadXBlack", "C5:noteheadBlack"]);
});

test("chord tones without noteheads infer each lane and the kick stays voice 2", () => {
  const score = makeScore({
    id: "percussion-lane-inference",
    instruments: [makeInstrument({ id: "d", name: "Drums", percussion: true })],
    parts: [makePart({
      id: "p", name: "Drums", instrumentId: "d",
      staves: [makeStaff({
        id: "s", number: 1,
        measures: [makeMeasure({
          id: "m", number: "1",
          attributes: { clef: makeClef("percussion"), time: makeTime(4, 4) },
          voices: [
            makeVoice({ id: "v1", number: 1, events: [makeChord({
              id: "c", position: fraction(0, 1), writtenDuration: { base: 4, dots: 0 },
              pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)],
            })] }),
            makeVoice({ id: "v2", number: 2, events: [makeNote({
              id: "k", position: fraction(0, 1), writtenDuration: { base: 4, dots: 0 }, pitch: makePitch("F", 0, 4),
            })] }),
          ],
        })],
      })],
    })],
  });
  const layout = layoutScore(score);
  const chord = layout.events.find((event) => event.noteheads.length === 2);
  assert.ok(chord !== undefined);
  assert.deepEqual(chord.noteheads.map((head) => head.glyphName), ["noteheadXBlack", "noteheadBlack"]);
  assert.equal(chord.stem?.direction, "up");
  const kick = layout.events.find((event) => event.voiceNumber === 2);
  assert.ok(kick !== undefined);
  assert.equal(kick.noteheads[0]?.glyphName, "noteheadBlack");
  assert.equal(kick.stem?.direction, "down");
});

test("GM drum keys 35-81 each draw one lane and keep ledger lines outside the staff", () => {
  const signatures = new Map();
  for (let key = 35; key <= 81; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    assert.ok(mapping !== undefined, `GM ${key} has no mapping`);
    const layout = layoutScore(midiScore(key));
    const staff = layout.staves[0];
    assert.ok(staff !== undefined);
    assert.equal(layout.events.length, 1, `GM ${key} did not produce one event`);
    const event = layout.events[0];
    assert.equal(event.noteheads.length, 1, `GM ${key} did not produce one notehead`);
    const head = event.noteheads[0];
    const needsLedger = head.y <= staff.y - 1 + 0.01 || head.y >= staff.y + staff.height + 1 - 0.01;
    if (needsLedger) assert.ok(event.ledgerLines.length > 0, `GM ${key} needs a ledger line but has none`);
    const mark = layout.marks.find((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat");
    const signature = `${head.glyphName}|${head.pitch}|${event.stem?.direction}|${event.ledgerLines.length}|${mark?.glyphName ?? ""}`;
    if (mapping.aliasOf === undefined) {
      assert.equal(signatures.has(signature), false, `GM ${signatures.get(signature)} and GM ${key} share a picture`);
      signatures.set(signature, key);
    } else {
      const target = layoutScore(midiScore(mapping.aliasOf));
      const targetHead = target.events[0].noteheads[0];
      const targetMark = target.marks.find((candidate) => candidate.kind === "articulation" && candidate.value === "open-hi-hat");
      const targetSignature = `${targetHead.glyphName}|${targetHead.pitch}|${target.events[0].stem?.direction}|${target.events[0].ledgerLines.length}|${targetMark?.glyphName ?? ""}`;
      assert.equal(signature, targetSignature, `GM ${key} does not match its alias target ${mapping.aliasOf}`);
    }
  }
  assert.equal(signatures.size, 43);
});

test("auxiliary percussion lanes stay inside two ledger lines", () => {
  const auxKeys = [...Array.from({ length: 8 }, (_, index) => 27 + index), ...Array.from({ length: 26 }, (_, index) => 60 + index), 86, 87];
  for (const key of auxKeys) {
    const layout = layoutScore(midiScore(key));
    const event = layout.events[0];
    assert.ok(event !== undefined, `GM ${key} produced no event`);
    assert.ok(event.ledgerLines.length <= 2, `GM ${key} (${DRUM_INSTRUMENTS[key].step}${DRUM_INSTRUMENTS[key].octave}) needs ${event.ledgerLines.length} ledger lines`);
  }
});

test("a 16th groove beams four groups and keeps kick in voice 2", () => {
  const instruments = `<score-instrument id="I42"><instrument-name>Closed Hi-Hat</instrument-name></score-instrument><midi-instrument id="I42"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>43</midi-unpitched></midi-instrument><score-instrument id="I38"><instrument-name>Acoustic Snare</instrument-name></score-instrument><midi-instrument id="I38"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>39</midi-unpitched></midi-instrument><score-instrument id="I36"><instrument-name>Bass Drum 1</instrument-name></score-instrument><midi-instrument id="I36"><midi-channel>10</midi-channel><midi-program>1</midi-program><midi-unpitched>37</midi-unpitched></midi-instrument>`;
  const hat = (index) => {
    const position = index % 4;
    const beam = position === 0 ? "begin" : position === 3 ? "end" : "continue";
    return `<note><unpitched><display-step>G</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="I42"/><voice>1</voice><type>16th</type><stem>up</stem><beam number="1">${beam}</beam><beam number="2">${beam}</beam></note>`;
  };
  const snare = `<note><chord/><unpitched><display-step>C</display-step><display-octave>5</display-octave></unpitched><duration>1</duration><instrument id="I38"/><voice>1</voice><type>16th</type><stem>up</stem></note>`;
  let voice1 = "";
  for (let index = 0; index < 16; index += 1) {
    voice1 += hat(index);
    if (index === 4 || index === 12) voice1 += snare;
  }
  const kick = `<note><unpitched><display-step>F</display-step><display-octave>4</display-octave></unpitched><duration>4</duration><instrument id="I36"/><voice>2</voice><type>quarter</type><stem>down</stem></note>`;
  const rest = `<note><rest/><duration>4</duration><voice>2</voice><type>quarter</type></note>`;
  const xml = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Drums</part-name>${instruments}</score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>percussion</sign><line>3</line></clef></attributes>${voice1}<backup><duration>16</duration></backup>${kick}${rest}${kick}${rest}</measure></part></score-partwise>`;
  const layout = layoutScore(readMusicXml(xml).score);
  assert.equal(layout.beams.length, 4);
  for (const beam of layout.beams) {
    assert.equal(beam.eventIds.length, 4);
    assert.equal(beam.beamCount, 2);
    assert.equal(beam.direction, "up");
    assert.ok(beam.eventIds.every((id) => id.includes("-v1-")), "a voice 2 kick was beamed");
  }
  const voice1Events = layout.events.filter((event) => event.voiceNumber === 1);
  const voice2Notes = layout.events.filter((event) => event.voiceNumber === 2 && event.noteheads.length > 0);
  assert.ok(voice1Events.every((event) => event.stem?.direction === "up"));
  assert.equal(voice2Notes.length, 2);
  assert.ok(voice2Notes.every((event) => event.stem?.direction === "down"));
  const chords = layout.events.filter((event) => event.noteheads.length === 2);
  assert.equal(chords.length, 2);
  for (const chord of chords) {
    assert.deepEqual(chord.noteheads.map((head) => head.glyphName), ["noteheadXBlack", "noteheadBlack"]);
    assert.equal(chord.stem?.direction, "up");
  }
});
