import type { Clef } from "../model.js";

export interface InstrumentProfile {
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly clef: Clef;
  readonly transposeChromatic: number;
  readonly transposeDiatonic: number;
  readonly percussion?: boolean;
}

const treble: Clef = { sign: "G", line: 2 };
const treble8vb: Clef = { sign: "G", line: 2, octaveChange: -1 };
const alto: Clef = { sign: "C", line: 3 };
const bass: Clef = { sign: "F", line: 4 };
const percussionClef: Clef = { sign: "percussion" };

export const DRUM_PROFILE: InstrumentProfile = {
  id: "percussion.drum-kit",
  name: "Drum Kit",
  family: "percussion",
  clef: percussionClef,
  transposeChromatic: 0,
  transposeDiatonic: 0,
  percussion: true,
};

interface ProfileFamily {
  readonly id: string;
  readonly family: string;
  readonly clef: Clef;
  readonly transposeChromatic: number;
  readonly transposeDiatonic: number;
  readonly programs: readonly [number, number];
}

const FAMILIES: readonly ProfileFamily[] = [
  { id: "piano", family: "keyboard", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [0, 7] },
  { id: "chromatic-percussion", family: "percussion", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [8, 15] },
  { id: "organ", family: "keyboard", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [16, 23] },
  { id: "guitar", family: "string", clef: treble8vb, transposeChromatic: -12, transposeDiatonic: -7, programs: [24, 31] },
  { id: "bass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7, programs: [32, 39] },
  { id: "strings", family: "string", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [40, 47] },
  { id: "ensemble", family: "ensemble", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [48, 55] },
  { id: "brass", family: "brass", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [56, 63] },
  { id: "reed", family: "woodwind", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [64, 71] },
  { id: "pipe", family: "woodwind", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [72, 79] },
  { id: "synth-lead", family: "synth", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [80, 87] },
  { id: "synth-pad", family: "synth", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [88, 95] },
  { id: "synth-effect", family: "synth", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [96, 103] },
  { id: "ethnic", family: "world", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [104, 111] },
  { id: "percussive", family: "percussion", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [112, 119] },
  { id: "sound-effect", family: "effect", clef: treble, transposeChromatic: 0, transposeDiatonic: 0, programs: [120, 127] },
];

export const GM_PROGRAM_NAMES: readonly string[] = [
  "Acoustic Grand Piano", "Bright Acoustic Piano", "Electric Grand Piano", "Honky-tonk Piano",
  "Electric Piano 1", "Electric Piano 2", "Harpsichord", "Clavinet",
  "Celesta", "Glockenspiel", "Music Box", "Vibraphone",
  "Marimba", "Xylophone", "Tubular Bells", "Dulcimer",
  "Drawbar Organ", "Percussive Organ", "Rock Organ", "Church Organ",
  "Reed Organ", "Accordion", "Harmonica", "Tango Accordion",
  "Acoustic Guitar (nylon)", "Acoustic Guitar (steel)", "Electric Guitar (jazz)", "Electric Guitar (clean)",
  "Electric Guitar (muted)", "Overdriven Guitar", "Distortion Guitar", "Guitar Harmonics",
  "Acoustic Bass", "Electric Bass (finger)", "Electric Bass (pick)", "Fretless Bass",
  "Slap Bass 1", "Slap Bass 2", "Synth Bass 1", "Synth Bass 2",
  "Violin", "Viola", "Cello", "Contrabass",
  "Tremolo Strings", "Pizzicato Strings", "Orchestral Harp", "Timpani",
  "String Ensemble 1", "String Ensemble 2", "Synth Strings 1", "Synth Strings 2",
  "Choir Aahs", "Voice Oohs", "Synth Voice", "Orchestra Hit",
  "Trumpet", "Trombone", "Tuba", "Muted Trumpet",
  "French Horn", "Brass Section", "Synth Brass 1", "Synth Brass 2",
  "Soprano Sax", "Alto Sax", "Tenor Sax", "Baritone Sax",
  "Oboe", "English Horn", "Bassoon", "Clarinet",
  "Piccolo", "Flute", "Recorder", "Pan Flute",
  "Blown Bottle", "Shakuhachi", "Whistle", "Ocarina",
  "Lead 1 (square)", "Lead 2 (sawtooth)", "Lead 3 (calliope)", "Lead 4 (chiff)",
  "Lead 5 (charang)", "Lead 6 (voice)", "Lead 7 (fifths)", "Lead 8 (bass + lead)",
  "Pad 1 (new age)", "Pad 2 (warm)", "Pad 3 (polysynth)", "Pad 4 (choir)",
  "Pad 5 (bowed)", "Pad 6 (metallic)", "Pad 7 (halo)", "Pad 8 (sweep)",
  "FX 1 (rain)", "FX 2 (soundtrack)", "FX 3 (crystal)", "FX 4 (atmosphere)",
  "FX 5 (brightness)", "FX 6 (goblins)", "FX 7 (echoes)", "FX 8 (sci-fi)",
  "Sitar", "Banjo", "Shamisen", "Koto",
  "Kalimba", "Bag pipe", "Fiddle", "Shanai",
  "Tinkle Bell", "Agogo", "Steel Drums", "Woodblock",
  "Taiko Drum", "Melodic Tom", "Synth Drum", "Reverse Cymbal",
  "Guitar Fret Noise", "Breath Noise", "Seashore", "Bird Tweet",
  "Telephone Ring", "Helicopter", "Applause", "Gunshot",
];

const NAMED_PROFILES: readonly { readonly pattern: RegExp; readonly profile: Omit<InstrumentProfile, "name"> }[] = [
  { pattern: /\b(violin|fiddle)\b/i, profile: { id: "strings.violin", family: "string", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(viola)\b/i, profile: { id: "strings.viola", family: "string", clef: alto, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(cello|violoncello)\b/i, profile: { id: "strings.cello", family: "string", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(contrabass|double bass|upright bass)\b(?!\s+(flute|clarinet|sax|saxophone|trombone|recorder))/i, profile: { id: "strings.contrabass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 } },
  { pattern: /\b(bass guitar|electric bass|acoustic bass)\b/i, profile: { id: "strings.bass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 } },
  { pattern: /\b(guitar)\b/i, profile: { id: "strings.guitar", family: "string", clef: treble8vb, transposeChromatic: -12, transposeDiatonic: -7 } },
  { pattern: /\b(piano|keyboard|harpsichord|clavinet)\b/i, profile: { id: "keyboard.piano", family: "keyboard", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(celesta)\b/i, profile: { id: "percussion.celesta", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 } },
  { pattern: /\b(glockenspiel)\b/i, profile: { id: "percussion.glockenspiel", family: "percussion", clef: treble, transposeChromatic: 24, transposeDiatonic: 14 } },
  { pattern: /\b(xylophone)\b/i, profile: { id: "percussion.xylophone", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 } },
  { pattern: /\b(tubular bells|chimes)\b/i, profile: { id: "percussion.tubular-bells", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 } },
  { pattern: /\b(piccolo)\b/i, profile: { id: "woodwind.piccolo", family: "woodwind", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 } },
  { pattern: /\b(contrabass flute)\b/i, profile: { id: "woodwind.contrabass-flute", family: "woodwind", clef: treble, transposeChromatic: -24, transposeDiatonic: -14 } },
  { pattern: /\b(bass flute)\b/i, profile: { id: "woodwind.bass-flute", family: "woodwind", clef: treble, transposeChromatic: -12, transposeDiatonic: -7 } },
  { pattern: /\b(alto flute)\b/i, profile: { id: "woodwind.alto-flute", family: "woodwind", clef: treble, transposeChromatic: -5, transposeDiatonic: -3 } },
  { pattern: /\b(contrabass clarinet)\b/i, profile: { id: "woodwind.contrabass-clarinet", family: "woodwind", clef: treble, transposeChromatic: -26, transposeDiatonic: -15 } },
  { pattern: /\b(e[- ]?flat|eb)\s+clarinet\b/i, profile: { id: "woodwind.eb-clarinet", family: "woodwind", clef: treble, transposeChromatic: 3, transposeDiatonic: 2 } },
  { pattern: /\bclarinet\s+in\s+(e[- ]?flat|eb)\b/i, profile: { id: "woodwind.eb-clarinet", family: "woodwind", clef: treble, transposeChromatic: 3, transposeDiatonic: 2 } },
  { pattern: /\bclarinet\s+in\s+a\b/i, profile: { id: "woodwind.a-clarinet", family: "woodwind", clef: treble, transposeChromatic: -3, transposeDiatonic: -2 } },
  { pattern: /\b(bass clarinet)\b/i, profile: { id: "woodwind.bass-clarinet", family: "woodwind", clef: treble, transposeChromatic: -14, transposeDiatonic: -8 } },
  { pattern: /\b(clarinet)\b/i, profile: { id: "woodwind.clarinet", family: "woodwind", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 } },
  { pattern: /\b(soprano sax|soprano saxophone)\b/i, profile: { id: "woodwind.soprano-sax", family: "woodwind", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 } },
  { pattern: /\b(alto sax|alto saxophone)\b/i, profile: { id: "woodwind.alto-sax", family: "woodwind", clef: treble, transposeChromatic: -9, transposeDiatonic: -5 } },
  { pattern: /\b(tenor sax|tenor saxophone)\b/i, profile: { id: "woodwind.tenor-sax", family: "woodwind", clef: treble, transposeChromatic: -14, transposeDiatonic: -8 } },
  { pattern: /\b(baritone sax|baritone saxophone)\b/i, profile: { id: "woodwind.baritone-sax", family: "woodwind", clef: treble, transposeChromatic: -21, transposeDiatonic: -12 } },
  { pattern: /\b(bass sax|bass saxophone)\b/i, profile: { id: "woodwind.bass-sax", family: "woodwind", clef: treble, transposeChromatic: -21, transposeDiatonic: -12 } },
  { pattern: /\b(saxophone|sax)\b/i, profile: { id: "woodwind.sax", family: "woodwind", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(english horn|cor anglais)\b/i, profile: { id: "woodwind.english-horn", family: "woodwind", clef: treble, transposeChromatic: -7, transposeDiatonic: -4 } },
  { pattern: /\b(flute|recorder|ocarina)\b/i, profile: { id: "woodwind.flute", family: "woodwind", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(contrabassoon)\b/i, profile: { id: "woodwind.contrabassoon", family: "woodwind", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 } },
  { pattern: /\b(bassoon)\b/i, profile: { id: "woodwind.bassoon", family: "woodwind", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(oboe)\b/i, profile: { id: "woodwind.oboe", family: "woodwind", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(alto trombone)\b/i, profile: { id: "brass.alto-trombone", family: "brass", clef: alto, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(bass trombone)\b/i, profile: { id: "brass.bass-trombone", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\btrumpet\s+in\s+c\b/i, profile: { id: "brass.c-trumpet", family: "brass", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\btrumpet\s+in\s+d\b/i, profile: { id: "brass.d-trumpet", family: "brass", clef: treble, transposeChromatic: 2, transposeDiatonic: 1 } },
  { pattern: /\btrumpet\s+in\s+(e[- ]?flat|eb)\b/i, profile: { id: "brass.eb-trumpet", family: "brass", clef: treble, transposeChromatic: 3, transposeDiatonic: 2 } },
  { pattern: /\b(soprano cornet)\b/i, profile: { id: "brass.soprano-cornet", family: "brass", clef: treble, transposeChromatic: 3, transposeDiatonic: 2 } },
  { pattern: /\b(cornet|flugelhorn)\b/i, profile: { id: "brass.cornet", family: "brass", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 } },
  { pattern: /\b(tenor horn)\b/i, profile: { id: "brass.tenor-horn", family: "brass", clef: treble, transposeChromatic: -9, transposeDiatonic: -5 } },
  { pattern: /\b(trumpet)\b/i, profile: { id: "brass.trumpet", family: "brass", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 } },
  { pattern: /\b(trombone)\b/i, profile: { id: "brass.trombone", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(tuba)\b/i, profile: { id: "brass.tuba", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(euphonium|baritone horn)\b/i, profile: { id: "brass.euphonium", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(french horn|horn)\b/i, profile: { id: "brass.horn", family: "brass", clef: treble, transposeChromatic: -7, transposeDiatonic: -4 } },
  { pattern: /\b(timpani)\b/i, profile: { id: "percussion.timpani", family: "percussion", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(brass)\b/i, profile: { id: "brass.ensemble", family: "brass", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 } },
  { pattern: /\b(drum|drums|kit|percussion|cymbal|snare|hi.?hat|tom)\b/i, profile: { id: DRUM_PROFILE.id, family: DRUM_PROFILE.family, clef: percussionClef, transposeChromatic: 0, transposeDiatonic: 0, percussion: true } },
  { pattern: /\b(bass)\b/i, profile: { id: "strings.bass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 } },
];

function withName(profile: Omit<InstrumentProfile, "name">, name: string): InstrumentProfile {
  return { ...profile, name };
}

const PROGRAM_OVERRIDES: Readonly<Record<number, Omit<InstrumentProfile, "name">>> = {
  8: { id: "gm.celesta", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 },
  9: { id: "gm.glockenspiel", family: "percussion", clef: treble, transposeChromatic: 24, transposeDiatonic: 14 },
  13: { id: "gm.xylophone", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 },
  14: { id: "gm.tubular-bells", family: "percussion", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 },
  40: { id: "gm.violin", family: "string", clef: treble, transposeChromatic: 0, transposeDiatonic: 0 },
  41: { id: "gm.viola", family: "string", clef: alto, transposeChromatic: 0, transposeDiatonic: 0 },
  42: { id: "gm.cello", family: "string", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 },
  43: { id: "gm.contrabass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 },
  47: { id: "gm.timpani", family: "percussion", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 },
  56: { id: "gm.trumpet", family: "brass", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 },
  57: { id: "gm.trombone", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 },
  58: { id: "gm.tuba", family: "brass", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 },
  59: { id: "gm.muted-trumpet", family: "brass", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 },
  60: { id: "gm.horn", family: "brass", clef: treble, transposeChromatic: -7, transposeDiatonic: -4 },
  64: { id: "gm.soprano-sax", family: "woodwind", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 },
  65: { id: "gm.alto-sax", family: "woodwind", clef: treble, transposeChromatic: -9, transposeDiatonic: -5 },
  66: { id: "gm.tenor-sax", family: "woodwind", clef: treble, transposeChromatic: -14, transposeDiatonic: -8 },
  67: { id: "gm.baritone-sax", family: "woodwind", clef: treble, transposeChromatic: -21, transposeDiatonic: -12 },
  69: { id: "gm.english-horn", family: "woodwind", clef: treble, transposeChromatic: -7, transposeDiatonic: -4 },
  70: { id: "gm.bassoon", family: "woodwind", clef: bass, transposeChromatic: 0, transposeDiatonic: 0 },
  71: { id: "gm.clarinet", family: "woodwind", clef: treble, transposeChromatic: -2, transposeDiatonic: -1 },
  72: { id: "gm.piccolo", family: "woodwind", clef: treble, transposeChromatic: 12, transposeDiatonic: 7 },
};

export function profileForMidiProgram(program: number): InstrumentProfile {
  const value = Number.isInteger(program) ? Math.max(0, Math.min(127, program)) : 0;
  const family = FAMILIES.find((candidate) => value >= candidate.programs[0] && value <= candidate.programs[1]) ?? FAMILIES[0]!;
  const base = PROGRAM_OVERRIDES[value] ?? {
    id: `gm.${family.id}`,
    family: family.family,
    clef: family.clef,
    transposeChromatic: family.transposeChromatic,
    transposeDiatonic: family.transposeDiatonic,
  };
  return withName(base, GM_PROGRAM_NAMES[value] ?? `Program ${value + 1}`);
}

export function profileForInstrumentName(name: string | undefined): InstrumentProfile | undefined {
  if (name === undefined || name.trim().length === 0) return undefined;
  const named = NAMED_PROFILES.find((candidate) => candidate.pattern.test(name));
  if (named === undefined) return undefined;
  return withName(named.profile, name.trim());
}
