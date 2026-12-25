import { attribute, child, children, descendants, parseXml, pitchToMidi, textOf } from "../dist/index.js";

function clefText(element) {
  return `${textOf(child(element, "sign"))}${textOf(child(element, "line"))}`;
}

function maxStaves(part, measures) {
  let count = 1;
  for (const measure of measures) {
    for (const attributes of children(measure, "attributes")) {
      const staves = Number(textOf(child(attributes, "staves")));
      if (Number.isInteger(staves) && staves > 0) count = Math.max(count, staves);
    }
    for (const note of children(measure, "note")) {
      const staff = Number(textOf(child(note, "staff")));
      if (Number.isInteger(staff) && staff > 0) count = Math.max(count, staff);
    }
  }
  return count;
}

/** Feature facts read from the MusicXML source, independent of the reader model. */
export function sourceCoverageFacts(bytes) {
  const parsed = parseXml(new TextDecoder("utf-8").decode(bytes));
  const root = parsed.root;
  const parts = descendants(root, "part");
  const facts = {
    parts: parts.length,
    staves: 0,
    measures: 0,
    clefs: [],
    attacks: 0,
    tieOrigins: 0,
    tuplets: 0,
    lyrics: 0,
    grace: 0,
    cue: 0,
    tremolo: 0,
    ottava: 0,
    pedal: 0,
    repeats: 0,
    endings: 0,
    navigation: 0,
    multiRest: 0,
    drumMidi: [],
  };
  const unpitchedByInstrument = new Map();
  for (const scorePart of descendants(root, "score-part")) {
    for (const midi of children(scorePart, "midi-instrument")) {
      const id = attribute(midi, "id");
      const key = Number(textOf(child(midi, "midi-unpitched")));
      if (id !== undefined && Number.isInteger(key) && key > 0) unpitchedByInstrument.set(id, key - 1);
    }
  }
  for (const part of parts) {
    const partId = attribute(part, "id") ?? `P${facts.parts}`;
    const measures = children(part, "measure");
    const staves = maxStaves(part, measures);
    facts.staves += staves;
    facts.measures += measures.length * staves;
    const currentClefs = new Map();
    measures.forEach((measure, measureIndex) => {
      for (const attributes of children(measure, "attributes")) {
        const multipleRest = Number(textOf(descendants(attributes, "multiple-rest")[0]));
        if (Number.isInteger(multipleRest) && multipleRest > 0) facts.multiRest += multipleRest;
        for (const clef of children(attributes, "clef")) {
          const staff = Number(attribute(clef, "number") ?? "1");
          const value = clefText(clef);
          if (currentClefs.get(staff) !== value) {
            currentClefs.set(staff, value);
            if (measureIndex > 0) facts.clefs.push(`${partId}:${staff}:${measureIndex}:${value}`);
          }
        }
      }
      if (measureIndex === 0) {
        for (let staff = 1; staff <= staves; staff += 1) facts.clefs.push(`${partId}:${staff}:0:${currentClefs.get(staff) ?? "G2"}`);
      }
      for (const note of children(measure, "note")) {
        const rest = child(note, "rest") !== undefined;
        const chord = child(note, "chord") !== undefined;
        if (!rest && !chord) facts.attacks += 1;
        if (child(note, "grace") !== undefined) facts.grace += 1;
        if (child(note, "cue") !== undefined) facts.cue += 1;
        facts.tieOrigins += descendants(note, "tie").filter((tie) => attribute(tie, "type") === "start").length;
        facts.tuplets += descendants(note, "time-modification").length;
        facts.lyrics += descendants(note, "lyric").length;
        facts.tremolo += descendants(note, "tremolo").length;
        const unpitched = child(note, "unpitched");
        if (unpitched !== undefined) {
          const instrument = child(note, "instrument");
          if (instrument !== undefined) {
            const key = unpitchedByInstrument.get(attribute(instrument, "id"));
            if (key !== undefined) facts.drumMidi.push(key);
          }
        }
      }
      facts.ottava += descendants(measure, "octave-shift").filter((shift) => attribute(shift, "type") !== "stop").length;
      facts.pedal += descendants(measure, "pedal").filter((pedal) => attribute(pedal, "type") === "start").length;
      facts.repeats += descendants(measure, "repeat").length;
      facts.endings += descendants(measure, "ending").length;
      facts.navigation += descendants(measure, "sound").filter((sound) => ["dacapo", "dalsegno", "fine", "tocoda"].some((name) => attribute(sound, name) !== undefined)).length;
    });
  }
  facts.clefs.sort();
  facts.drumMidi.sort((left, right) => left - right);
  return facts;
}

/** The same facts read from the engine's score model. */
export function engineCoverageFacts(score) {
  const facts = {
    parts: score.parts.length,
    staves: 0,
    measures: 0,
    clefs: [],
    attacks: 0,
    tieOrigins: 0,
    tuplets: 0,
    lyrics: 0,
    grace: 0,
    cue: 0,
    tremolo: 0,
    ottava: 0,
    pedal: 0,
    repeats: 0,
    endings: 0,
    navigation: 0,
    multiRest: 0,
    drumMidi: [],
  };
  for (const part of score.parts) {
    facts.staves += part.staves.length;
    for (const staff of part.staves) {
      facts.measures += staff.measures.length;
      staff.measures.forEach((measure, measureIndex) => {
        if (measureIndex === 0) facts.clefs.push(`${part.id}:${staff.number}:0:${measure.attributes?.clef?.sign ?? "G"}${measure.attributes?.clef?.line ?? ""}`);
        for (const change of measure.attributes?.clefChanges ?? []) facts.clefs.push(`${part.id}:${staff.number}:${measureIndex}:${change.clef.sign}${change.clef.line ?? ""}`);
        if (measure.multiMeasureRest !== undefined) facts.multiRest += measure.multiMeasureRest;
        facts.ottava += (measure.directions ?? []).filter((direction) => direction.kind === "ottava" && direction.octaveShift?.type !== "stop").length;
        facts.pedal += (measure.directions ?? []).filter((direction) => direction.kind === "pedal" && direction.pedal?.type === "start").length;
        facts.repeats += (measure.barlines ?? []).filter((barline) => barline.repeat !== undefined).length;
        facts.endings += (measure.barlines ?? []).flatMap((barline) => barline.endings ?? []).length;
        facts.navigation += (measure.navigation ?? []).length;
        for (const voice of measure.voices) for (const event of voice.events) {
          if (event.kind !== "rest") facts.attacks += 1;
          if (event.tie?.start === true) facts.tieOrigins += 1;
          if (event.kind === "chord") facts.tieOrigins += event.tones.filter((tone) => tone.tie?.start === true).length;
          if (event.writtenDuration?.tuplet !== undefined) facts.tuplets += 1;
          facts.lyrics += event.lyrics?.length ?? 0;
          if (event.grace === true) facts.grace += 1;
          if (event.cue === true) facts.cue += 1;
          if (event.tremolo !== undefined) facts.tremolo += 1;
          const pitches = event.kind === "note" ? [event.soundingPitch] : event.kind === "chord" ? event.tones.map((tone) => tone.soundingPitch) : [];
          if (/drum/i.test(part.name)) for (const pitch of pitches) facts.drumMidi.push(pitchToMidi(pitch));
        }
      });
    }
  }
  facts.clefs.sort();
  facts.drumMidi.sort((left, right) => left - right);
  return facts;
}
