import { DOMParser } from "@xmldom/xmldom";
import { importer } from "@coderline/alphatab/core";
import { strFromU8, unzipSync } from "fflate";

const STEP_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const TPC_STEPS = ["C", "G", "D", "A", "E", "B", "F"];
const NATURAL_TPC = { C: 14, G: 15, D: 16, A: 17, E: 18, B: 19, F: 13 };
const MUSE_DURATION = {
  long: 4, breve: 2, whole: 1, half: 2, quarter: 4, eighth: 8,
  "16th": 16, "32nd": 32, "64th": 64, "128th": 128, "256th": 256,
};
const GP_TICKS_PER_QUARTER = 960;

function localName(node) {
  return (node.localName || node.nodeName || "").replace(/^.*:/, "");
}

function elementChildren(node, name) {
  return [...node.childNodes].filter((child) => child.nodeType === 1 && (name === undefined || localName(child) === name));
}

function descendants(node, name) {
  const found = [];
  const visit = (current) => {
    for (const child of elementChildren(current)) {
      if (name === undefined || localName(child) === name) found.push(child);
      visit(child);
    }
  };
  visit(node);
  return found;
}

function firstChild(node, name) {
  return elementChildren(node, name)[0];
}

function attributeOf(node, name) {
  return node?.getAttribute?.(name) ?? undefined;
}

function text(node) {
  return node?.textContent?.trim() ?? "";
}

function childText(node, name) {
  const child = firstChild(node, name);
  return child === undefined ? undefined : text(child);
}

function parseXml(source) {
  const errors = [];
  const doc = new DOMParser({
    onError: (level, message) => {
      if (level === "error" || level === "fatalError") errors.push(message);
    },
  }).parseFromString(source, "application/xml");
  if (doc.documentElement === undefined) throw new Error(`XML has no document element: ${errors[0] ?? "unknown error"}`);
  return doc;
}

function xmlFromBytes(bytes, filename) {
  if (!filename.toLowerCase().endsWith(".mxl")) return new TextDecoder("utf-8").decode(bytes);
  const files = unzipSync(bytes);
  const container = files["META-INF/container.xml"];
  let path;
  if (container !== undefined) {
    const doc = parseXml(strFromU8(container));
    const rootfile = descendants(doc.documentElement, "rootfile")[0];
    path = rootfile?.getAttribute("full-path") ?? undefined;
  }
  path ??= Object.keys(files).find((name) => /\.(musicxml|xml)$/i.test(name) && !name.startsWith("META-INF/"));
  if (path === undefined || files[path] === undefined) throw new Error(`MXL has no score XML: ${filename}`);
  return strFromU8(files[path]);
}

function pitchMidi(step, alter, octave) {
  return (octave + 1) * 12 + STEP_SEMITONES[step] + alter;
}

function accidentalSuffix(alter) {
  if (alter === 0) return "";
  if (Number.isInteger(alter) && alter > 0) return "#".repeat(alter);
  if (Number.isInteger(alter) && alter < 0) return "b".repeat(-alter);
  return `(${alter})`;
}

function spellingOf(step, alter, octave) {
  return `${step}${accidentalSuffix(alter)}${octave}`;
}

function midiSpelling(midi) {
  const steps = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
  const alters = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const pitchClass = ((midi % 12) + 12) % 12;
  return spellingOf(steps[pitchClass], alters[pitchClass], Math.floor(midi / 12) - 1);
}

function musicXmlPitch(node) {
  const step = childText(node, "step");
  const octave = Number(childText(node, "octave"));
  const alter = Number(childText(node, "alter") ?? "0");
  if (step === undefined || !(step in STEP_SEMITONES) || !Number.isFinite(octave) || !Number.isFinite(alter)) return undefined;
  return { midi: pitchMidi(step, alter, octave), spelling: spellingOf(step, alter, octave) };
}

function musicXmlStaves(part, measures) {
  let count = 1;
  for (const measure of measures) {
    for (const attributes of elementChildren(measure, "attributes")) {
      const staves = Number(childText(attributes, "staves"));
      if (Number.isInteger(staves) && staves > 0) count = Math.max(count, staves);
    }
    for (const note of descendants(measure, "note")) {
      const staff = Number(childText(note, "staff"));
      if (Number.isInteger(staff) && staff > 0) count = Math.max(count, staff);
    }
  }
  return count;
}

function addMeasureDuration(map, index, value) {
  map[index] = (map[index] ?? 0) + value;
}

export function sourceMusicXml(bytes, filename) {
  const doc = parseXml(xmlFromBytes(bytes, filename));
  const parts = descendants(doc.documentElement, "part");
  let measureCount = 0;
  const pitches = [];
  const spellings = [];
  const durationByMeasure = {};
  const keyTimes = [];
  const clefs = [];
  let ties = 0;
  let slurs = 0;
  let tuplets = 0;
  for (const part of parts) {
    const measures = elementChildren(part, "measure");
    const staves = musicXmlStaves(part, measures);
    measureCount += measures.length * staves;
    let divisions = 1;
    let key = { fifths: 0, mode: "major" };
    let time = { beats: 4, beatUnit: 4 };
    let clef = "G2";
    measures.forEach((measure, measureIndex) => {
      for (const attributes of elementChildren(measure, "attributes")) {
        const nextDivisions = Number(childText(attributes, "divisions"));
        if (Number.isInteger(nextDivisions) && nextDivisions > 0) divisions = nextDivisions;
        const keyNode = firstChild(attributes, "key");
        if (keyNode !== undefined) {
          const fifths = Number(childText(keyNode, "fifths"));
          if (Number.isInteger(fifths)) key = { fifths, mode: childText(keyNode, "mode") ?? "major" };
        }
        const timeNode = firstChild(attributes, "time");
        if (timeNode !== undefined) {
          const beats = Number(childText(timeNode, "beats"));
          const beatUnit = Number(childText(timeNode, "beat-type"));
          if (Number.isInteger(beats) && Number.isInteger(beatUnit)) time = { beats, beatUnit };
        }
        for (const clefNode of elementChildren(attributes, "clef")) {
          clef = `${childText(clefNode, "sign") ?? "G"}${childText(clefNode, "line") ?? ""}`;
        }
      }
      for (let staff = 0; staff < staves; staff += 1) {
        keyTimes.push(`${measureIndex}|${key.fifths}|${key.mode}|${time.beats}/${time.beatUnit}`);
        clefs.push(clef);
      }
      for (const note of elementChildren(measure, "note")) {
        ties += descendants(note, "tie").filter((tie) => attributeOf(tie, "type") === "start").length;
        slurs += descendants(note, "slur").filter((slur) => attributeOf(slur, "type") === "start").length;
        tuplets += descendants(note, "time-modification").length;
        const pitch = firstChild(note, "pitch");
        if (pitch !== undefined) {
          const parsed = musicXmlPitch(pitch);
          if (parsed !== undefined) {
            pitches.push(parsed.midi);
            spellings.push(parsed.spelling);
          }
        }
        if (firstChild(note, "chord") !== undefined || firstChild(note, "grace") !== undefined || firstChild(note, "rest") !== undefined) continue;
        const duration = Number(childText(note, "duration"));
        if (Number.isFinite(duration)) addMeasureDuration(durationByMeasure, measureIndex, duration / divisions);
      }
    });
  }
  return { measureCount, pitches, spellings, durationByMeasure, keyTimes, clefs, ties, slurs, tuplets };
}

function parseFraction(value) {
  if (value === undefined) return undefined;
  const match = /^\s*(-?\d+)\s*\/\s*(\d+)\s*$/.exec(value);
  if (match !== null) return Number(match[1]) / Number(match[2]);
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function tupletRatio(element) {
  const tuplet = localName(element) === "Tuplet" ? element : descendants(element, "Tuplet")[0];
  if (tuplet === undefined) return undefined;
  const normal = Number(childText(tuplet, "normalNotes"));
  const actual = Number(childText(tuplet, "actualNotes"));
  return Number.isInteger(normal) && Number.isInteger(actual) && normal > 0 && actual > 0 ? { normal, actual } : undefined;
}

function museDuration(element, time, activeTuplet) {
  const explicit = parseFraction(childText(element, "duration"));
  if (explicit !== undefined) return explicit;
  const type = childText(element, "durationType");
  if (type === "measure") return time.beats / time.beatUnit;
  const base = MUSE_DURATION[type];
  if (base === undefined) return 0;
  let value = 1 / base;
  const dots = Number(childText(element, "dots") ?? "0");
  if (Number.isInteger(dots) && dots > 0) value *= 2 - 1 / 2 ** dots;
  const tuplet = tupletRatio(element) ?? activeTuplet;
  if (tuplet !== undefined) value *= tuplet.normal / tuplet.actual;
  return value;
}

function isGraceChord(element) {
  return elementChildren(element).some((child) => /^(grace(4|8|16|32|64|128)(after|before)?|acciaccatura|appoggiatura)$/.test(localName(child)));
}

function musePitch(note) {
  const midi = Number(childText(note, "pitch"));
  if (!Number.isFinite(midi)) return undefined;
  const tpc = Number(childText(note, "tpc"));
  if (!Number.isInteger(tpc) || tpc < 0 || tpc > 33) return { midi, spelling: midiSpelling(midi) };
  const step = TPC_STEPS[(((tpc - 7) % 7) + 7) % 7];
  const alter = (tpc - NATURAL_TPC[step]) / 7;
  if (!Number.isInteger(alter) || alter < -2 || alter > 2) return { midi, spelling: midiSpelling(midi) };
  const octave = Math.floor((midi - alter) / 12) - 1;
  return { midi: pitchMidi(step, alter, octave), spelling: spellingOf(step, alter, octave) };
}

function museScoreXmlFromBytes(bytes, filename) {
  if (!filename.toLowerCase().endsWith(".mscz")) return new TextDecoder("utf-8").decode(bytes);
  const files = unzipSync(bytes);
  const path = Object.keys(files).find((name) => name.toLowerCase().endsWith(".mscx"));
  if (path === undefined || files[path] === undefined) throw new Error(`MSCZ has no MSCX score: ${filename}`);
  return strFromU8(files[path]);
}

/** Initial staff clefs read straight from the MSCX, independent of the reader model. */
export function sourceMuseScoreStaffClefs(bytes, filename) {
  const doc = parseXml(museScoreXmlFromBytes(bytes, filename));
  const score = descendants(doc.documentElement, "Score")[0];
  if (score === undefined) throw new Error("MuseScore XML has no Score element");
  const result = new Map();
  for (const part of elementChildren(score, "Part")) {
    const staffIds = elementChildren(part, "Staff").map((staff) => Number(attributeOf(staff, "id"))).filter((id) => Number.isInteger(id));
    for (const staff of elementChildren(part, "Staff")) {
      const id = Number(attributeOf(staff, "id"));
      const text = childText(staff, "defaultClef");
      if (Number.isInteger(id) && text !== undefined && text.length > 0) result.set(id, text);
    }
    for (const instrument of elementChildren(part, "Instrument")) {
      for (const clef of elementChildren(instrument, "clef")) {
        const index = Number(attributeOf(clef, "staff") ?? "1");
        const id = staffIds[index - 1];
        const clefText = text(clef);
        if (Number.isInteger(index) && id !== undefined && clefText.length > 0 && !result.has(id)) result.set(id, clefText);
      }
    }
  }
  return result;
}

export function sourceMuseScore(bytes, filename) {
  const doc = parseXml(museScoreXmlFromBytes(bytes, filename));
  const score = descendants(doc.documentElement, "Score")[0];
  if (score === undefined) throw new Error("MuseScore XML has no Score element");
  const staves = elementChildren(score, "Staff").filter((staff) => elementChildren(staff, "Measure").length > 0);
  let measureCount = 0;
  const pitches = [];
  const spellings = [];
  const durationByMeasure = {};
  const keyTimes = [];
  for (const staff of staves) {
    const measures = elementChildren(staff, "Measure");
    measureCount += measures.length;
    let key = { fifths: 0 };
    let time = { beats: 4, beatUnit: 4 };
    let activeTuplet;
    measures.forEach((measure, measureIndex) => {
      const keySig = descendants(measure, "KeySig")[0];
      if (keySig !== undefined) {
        const accidental = Number(childText(keySig, "accidental"));
        if (Number.isInteger(accidental)) key = { fifths: accidental };
      }
      const timeSig = descendants(measure, "TimeSig")[0];
      if (timeSig !== undefined) {
        const beats = Number(childText(timeSig, "sigN"));
        const beatUnit = Number(childText(timeSig, "sigD"));
        if (Number.isInteger(beats) && Number.isInteger(beatUnit)) time = { beats, beatUnit };
      }
      keyTimes.push(`${measureIndex}|${key.fifths}||${time.beats}/${time.beatUnit}`);
      const voices = elementChildren(measure, "voice");
      for (const voice of voices.length > 0 ? voices : [measure]) {
        for (const event of elementChildren(voice)) {
          if (localName(event) === "Tuplet") {
            activeTuplet = tupletRatio(event);
            continue;
          }
          if (localName(event) === "endTuplet") {
            activeTuplet = undefined;
            continue;
          }
          if (localName(event) !== "Chord") continue;
          if (!isGraceChord(event)) addMeasureDuration(durationByMeasure, measureIndex, museDuration(event, time, activeTuplet) * 4);
          for (const note of elementChildren(event, "Note")) {
            const parsed = musePitch(note);
            if (parsed !== undefined) {
              pitches.push(parsed.midi);
              spellings.push(parsed.spelling);
            }
          }
        }
      }
    });
  }
  return { measureCount, pitches, spellings, durationByMeasure, keyTimes };
}

export function sourceGuitarPro(bytes) {
  const score = importer.ScoreLoader.loadScoreFromBytes(bytes);
  let measureCount = 0;
  const pitches = [];
  const spellings = [];
  const percussionPitches = [];
  const durationByMeasure = {};
  const keyTimes = [];
  for (const track of score.tracks) {
    for (const staff of track.staves) {
      measureCount += staff.bars.length;
      staff.bars.forEach((bar, measureIndex) => {
        const masterBar = bar.masterBar;
        const key = bar.keySignature ?? masterBar.keySignature;
        const mode = bar.keySignatureType === 1 ? "minor" : "major";
        keyTimes.push(`${measureIndex}|${key}|${mode}|${masterBar.timeSignatureNumerator}/${masterBar.timeSignatureDenominator}`);
        for (const voice of bar.voices) {
          for (const beat of voice.beats) {
            if (beat.notes.some((note) => !note.isRest)) addMeasureDuration(durationByMeasure, measureIndex, (beat.playbackDuration ?? 0) / GP_TICKS_PER_QUARTER);
            for (const note of beat.notes) {
              if (note.isRest) continue;
              if (note.isPercussion) {
                percussionPitches.push(note.realValue);
                continue;
              }
              pitches.push(note.displayValue ?? note.realValue);
              spellings.push(midiSpelling(note.displayValue ?? note.realValue));
            }
          }
        }
      });
    }
  }
  return { measureCount, pitches, spellings, durationByMeasure, keyTimes };
}

function enginePitchMidi(pitch) {
  return pitchMidi(pitch.step, pitch.alter, pitch.octave);
}

function fractionToNumber(value) {
  return value.numerator / value.denominator;
}

export function engineFacts(score, { includeKeyMode = true } = {}) {
  const percussion = new Set(score.instruments.filter((instrument) => instrument.percussion === true).map((instrument) => instrument.id));
  let measureCount = 0;
  const pitches = [];
  const spellings = [];
  const percussionPitches = [];
  const durationByMeasure = {};
  const keyTimes = [];
  const clefs = [];
  let ties = 0;
  let slurs = 0;
  let tuplets = 0;
  for (const part of score.parts) {
    const isPercussion = part.instrumentId !== undefined && percussion.has(part.instrumentId);
    for (const staff of part.staves) {
      measureCount += staff.measures.length;
      let key;
      let time;
      staff.measures.forEach((measure, measureIndex) => {
        if (measure.attributes?.key !== undefined) key = measure.attributes.key;
        if (measure.attributes?.time !== undefined) time = measure.attributes.time;
        if (measure.attributes?.clef !== undefined) clefs.push(`${measure.attributes.clef.sign}${measure.attributes.clef.line ?? ""}`);
        keyTimes.push(`${measureIndex}|${key?.fifths ?? 0}|${includeKeyMode ? (key?.mode ?? "major") : ""}|${time?.beats ?? 4}/${time?.beatUnit ?? 4}`);
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind !== "rest") addMeasureDuration(durationByMeasure, measureIndex, fractionToNumber(event.duration) * 4);
            if (event.tie?.start === true) ties += 1;
            if (event.slur?.start === true) slurs += 1;
            if (event.writtenDuration?.tuplet !== undefined) tuplets += 1;
            if (isPercussion) {
              if (event.kind === "note") percussionPitches.push(enginePitchMidi(event.soundingPitch));
              else if (event.kind === "chord") for (const tone of event.tones) percussionPitches.push(enginePitchMidi(tone.soundingPitch));
              continue;
            }
            if (event.kind === "note") {
              pitches.push(enginePitchMidi(event.pitch));
              spellings.push(spellingOf(event.pitch.step, event.pitch.alter, event.pitch.octave));
            } else if (event.kind === "chord") {
              for (const tone of event.tones) {
                pitches.push(enginePitchMidi(tone.pitch));
                spellings.push(spellingOf(tone.pitch.step, tone.pitch.alter, tone.pitch.octave));
              }
            }
          }
        }
      });
    }
  }
  return { measureCount, pitches, spellings, durationByMeasure, keyTimes, clefs, ties, slurs, tuplets };
}

export function sourceFacts(bytes, filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".musicxml") || lower.endsWith(".mxl")) return sourceMusicXml(bytes, filename);
  if (lower.endsWith(".mscx") || lower.endsWith(".mscz")) return sourceMuseScore(bytes, filename);
  if (/\.(gp|gp3|gp4|gp5|gpx)$/.test(lower)) return sourceGuitarPro(bytes);
  throw new Error(`No source oracle for ${filename}`);
}

export function formatFacts(facts) {
  const durations = Object.entries(facts.durationByMeasure).map(([index, value]) => `${index}:${value.toFixed(9)}`).sort();
  return {
    measureCount: facts.measureCount,
    pitches: [...facts.pitches].sort((left, right) => left - right),
    spellings: [...facts.spellings].sort(),
    percussionPitches: [...(facts.percussionPitches ?? [])].sort((left, right) => left - right),
    durationByMeasure: durations,
    keyTimes: [...facts.keyTimes].sort(),
  };
}
