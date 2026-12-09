export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function parseNote(value) {
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(String(value ?? "").trim());
  if (!match) return null;
  const pitchClass = NOTE_INDEX[match[1][0]] + (match[1][1] === "#" ? 1 : match[1][1] === "b" ? -1 : 0);
  return { note: match[1], octave: Number(match[2]), pitchClass: ((pitchClass % 12) + 12) % 12 };
}

export function midiToFrequency(midi) {
  return 440 * 2 ** ((Number(midi) - 69) / 12);
}

export function noteFrequency(note) {
  const parsed = parseNote(note);
  if (!parsed) return null;
  return midiToFrequency((parsed.octave + 1) * 12 + parsed.pitchClass);
}

export function nearestNote(frequency) {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const midi = 69 + 12 * Math.log2(frequency / 440);
  const rounded = Math.round(midi);
  const note = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return {
    note: `${note}${octave}`,
    midi: rounded,
    frequency,
    targetFrequency: midiToFrequency(rounded),
    cents: Math.round((midi - rounded) * 100),
  };
}

export const GUITAR_TUNING = [
  { string: 6, note: "E2", label: "Low E" },
  { string: 5, note: "A2", label: "A" },
  { string: 4, note: "D3", label: "D" },
  { string: 3, note: "G3", label: "G" },
  { string: 2, note: "B3", label: "B" },
  { string: 1, note: "E4", label: "High E" },
].map((entry) => ({ ...entry, frequency: noteFrequency(entry.note) }));

export const VIOLIN_TUNING = [
  { string: 4, note: "G3", label: "G" },
  { string: 3, note: "D4", label: "D" },
  { string: 2, note: "A4", label: "A" },
  { string: 1, note: "E5", label: "E" },
].map((entry) => ({ ...entry, frequency: noteFrequency(entry.note) }));

export function closestGuitarString(frequency) {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  let best = null;
  for (const string of GUITAR_TUNING) {
    const cents = Math.round(1200 * Math.log2(frequency / string.frequency));
    if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { ...string, cents };
  }
  return best;
}

export const GUITAR_CHORDS = {
  C: { frets: [-1, 3, 2, 0, 1, 0], notes: ["C3", "E3", "G3", "C4", "E4"] },
  G: { frets: [3, 2, 0, 0, 0, 3], notes: ["G2", "B2", "D3", "G3", "B3", "G4"] },
  D: { frets: [-1, -1, 0, 2, 3, 2], notes: ["D3", "F#3", "A3", "D4"] },
  A: { frets: [-1, 0, 2, 2, 2, 0], notes: ["A2", "E3", "A3", "C#4", "E4"] },
  E: { frets: [0, 2, 2, 1, 0, 0], notes: ["E2", "B2", "E3", "G#3", "B3", "E4"] },
  Am: { frets: [-1, 0, 2, 2, 1, 0], notes: ["A2", "E3", "A3", "C4", "E4"] },
  Em: { frets: [0, 2, 2, 0, 0, 0], notes: ["E2", "B2", "E3", "G3", "B3", "E4"] },
  Dm: { frets: [-1, -1, 0, 2, 3, 1], notes: ["D3", "F3", "A3", "D4"] },
  F: { frets: [1, 3, 3, 2, 1, 1], notes: ["F2", "C3", "F3", "A3", "C4", "F4"] },
  Bm: { frets: [-1, 2, 4, 4, 3, 2], notes: ["B2", "F#3", "B3", "D4", "F#4"] },
};

export const PIANO_CHORDS = {
  C: { notes: ["C4", "E4", "G4"] },
  G: { notes: ["G3", "B3", "D4"] },
  D: { notes: ["D4", "F#4", "A4"] },
  A: { notes: ["A3", "C#4", "E4"] },
  E: { notes: ["E4", "G#4", "B4"] },
  Am: { notes: ["A3", "C4", "E4"] },
  Em: { notes: ["E4", "G4", "B4"] },
  Dm: { notes: ["D4", "F4", "A4"] },
  F: { notes: ["F4", "A4", "C5"] },
  Bm: { notes: ["B3", "D4", "F#4"] },
};

export const VIOLIN_CHORDS = {
  C: { notes: ["C4", "E4", "G4"] },
  G: { notes: ["G3", "B3", "D4"] },
  D: { notes: ["D4", "F#4", "A4"] },
  A: { notes: ["A3", "C#4", "E4"] },
  E: { notes: ["E4", "G#4", "B4"] },
  Am: { notes: ["A3", "C4", "E4"] },
  Em: { notes: ["E4", "G4", "B4"] },
  Dm: { notes: ["D4", "F4", "A4"] },
  F: { notes: ["F4", "A4", "C5"] },
  Bm: { notes: ["B3", "D4", "F#4"] },
};

export const CHORD_SETS = { guitar: GUITAR_CHORDS, piano: PIANO_CHORDS, violin: VIOLIN_CHORDS };

export function chordNotes(instrument, chord) {
  return CHORD_SETS[instrument]?.[chord]?.notes ?? [];
}

export function buildMetronomePlan({ bpm, meter, countInBars = 0, bars = 1 }) {
  const bpmValue = Number(bpm);
  const meterMatch = /^(\d{1,2})\/(2|4|8|16)$/.exec(String(meter ?? ""));
  if (!Number.isFinite(bpmValue) || bpmValue <= 0 || !meterMatch) return null;
  const beatsPerBar = Number(meterMatch[1]);
  const beatSeconds = 60 / bpmValue;
  const countInBeats = beatsPerBar * Math.max(0, countInBars);
  const totalBeats = countInBeats + beatsPerBar * Math.max(1, bars);
  const beats = Array.from({ length: totalBeats }, (_, index) => ({
    index,
    time: index * beatSeconds,
    beat: (index % beatsPerBar) + 1,
    countIn: index < countInBeats,
    accent: index % beatsPerBar === 0,
  }));
  return { bpm: bpmValue, beatsPerBar, beatSeconds, countInBeats, beats };
}

export function detectPitch(buffer, sampleRate) {
  if (!buffer || buffer.length < 64 || !Number.isFinite(sampleRate) || sampleRate <= 0) return null;
  let rms = 0;
  for (let index = 0; index < buffer.length; index += 1) rms += buffer[index] * buffer[index];
  rms = Math.sqrt(rms / buffer.length);
  if (rms < 0.008) return null;
  const minLag = Math.max(2, Math.floor(sampleRate / 1400));
  const maxLag = Math.min(buffer.length - 1, Math.floor(sampleRate / 55));
  let bestLag = -1;
  let bestCorrelation = 0;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    let energy = 0;
    for (let index = 0; index < buffer.length - lag; index += 1) {
      correlation += buffer[index] * buffer[index + lag];
      energy += buffer[index + lag] * buffer[index + lag];
    }
    const normalized = energy > 0 ? correlation / Math.sqrt(energy) : 0;
    if (normalized > bestCorrelation) {
      bestCorrelation = normalized;
      bestLag = lag;
    }
  }
  if (bestLag < 0 || bestCorrelation < 0.1) return null;
  return sampleRate / bestLag;
}
