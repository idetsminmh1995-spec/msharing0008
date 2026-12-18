var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// ../../Notation/Notation Engine/dist/fraction.js
var MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
var MIN_SAFE = -MAX_SAFE;
function gcd(left, right) {
  let a2 = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) {
    const next = a2 % b;
    a2 = b;
    b = next;
  }
  return a2 === 0n ? 1n : a2;
}
function toBigInt(value, label) {
  if (!Number.isSafeInteger(value))
    throw new RangeError(`${label} must be a safe integer`);
  return BigInt(value);
}
function fromBigInt(value) {
  if (value > MAX_SAFE || value < MIN_SAFE)
    throw new RangeError("Fraction result exceeds the safe integer range");
  return Number(value);
}
function reduce(numerator, denominator) {
  if (denominator === 0n)
    throw new RangeError("Fraction denominator must not be zero");
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: fromBigInt(sign * numerator / divisor),
    denominator: fromBigInt((sign < 0n ? -denominator : denominator) / divisor)
  };
}
function fraction(numerator, denominator = 1) {
  return reduce(toBigInt(numerator, "Fraction numerator"), toBigInt(denominator, "Fraction denominator"));
}
var ZERO = fraction(0, 1);
function compareFractions(left, right) {
  const difference = BigInt(left.numerator) * BigInt(right.denominator) - BigInt(right.numerator) * BigInt(left.denominator);
  return difference === 0n ? 0 : difference > 0n ? 1 : -1;
}

// ../../Notation/Notation Engine/dist/pitch.js
var STEPS = ["C", "D", "E", "F", "G", "A", "B"];
var STEP_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function pitch(step, alter = 0, octave = 4) {
  if (!STEPS.includes(step))
    throw new RangeError(`Unsupported pitch step ${step}`);
  if (!Number.isInteger(alter) || alter < -2 || alter > 2)
    throw new RangeError("Pitch alter must be an integer from -2 to 2");
  if (!Number.isInteger(octave) || octave < -1 || octave > 9)
    throw new RangeError("Pitch octave must be an integer from -1 to 9");
  return { step, alter, octave };
}
function pitchToMidi(value) {
  return (value.octave + 1) * 12 + STEP_SEMITONES[value.step] + value.alter;
}

// ../../Notation/Notation Engine/dist/build.js
function makeStringSetup(input) {
  return { count: input.count, tuning: input.tuning, ...input.capo === void 0 ? {} : { capo: input.capo } };
}

// ../../Notation/Notation Engine/dist/repeats.js
function parseEndingNumbers(text) {
  const values = (text ?? "").split(/[,\s]+/).map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0);
  return values.length === 0 ? [1] : values;
}
function endingSpans(measures) {
  const spans = [];
  const active = [];
  for (const [index, measure] of measures.entries()) {
    for (const barline of measure.barlines ?? []) {
      for (const ending of barline.endings ?? []) {
        if (ending.type === "start") {
          active.push({ start: barline.location === "right" ? index + 1 : index, numbers: parseEndingNumbers(ending.number) });
          continue;
        }
        const end = barline.location === "right" ? index : index - 1;
        for (const span of active.splice(0)) {
          spans.push({ start: span.start, end: Math.max(span.start, end), numbers: span.numbers });
        }
      }
    }
  }
  for (const span of active) {
    spans.push({ start: span.start, end: Math.max(span.start, measures.length - 1), numbers: span.numbers });
  }
  return spans.filter((span) => span.start >= 0 && span.start < measures.length);
}
function endingPasses(measures) {
  const passes = /* @__PURE__ */ new Map();
  for (const span of endingSpans(measures)) {
    for (let index = span.start; index <= span.end && index < measures.length; index += 1) {
      const current = passes.get(index) ?? [];
      for (const number of span.numbers)
        if (!current.includes(number))
          current.push(number);
      passes.set(index, current);
    }
  }
  return passes;
}

// ../../Notation/Notation Engine/dist/mapping/drums.js
function display(step, octave, notehead, stem) {
  return Object.freeze({ step, octave, ...notehead === void 0 ? {} : { notehead }, ...stem === void 0 ? {} : { stem } });
}
var GM_DRUM_ROWS = [
  [27, "High Q", "A", 3, "x", "down"],
  [28, "Slap", "A", 3, "triangle", "down"],
  [29, "Scratch Push", "A", 3, "cross", "down"],
  [30, "Scratch Pull", "A", 3, "circle-x", "down"],
  [31, "Sticks", "G", 3, "x", "down"],
  [32, "Square Click", "G", 3, "triangle", "down"],
  [33, "Metronome Click", "G", 3, "cross", "down"],
  [34, "Metronome Bell", "G", 3, "circle-x", "down"],
  [35, "Acoustic Bass Drum", "F", 4, "normal", "down"],
  [36, "Bass Drum 1", "F", 4, "normal", "down", 35],
  [37, "Side Stick", "C", 5, "x", "up"],
  [38, "Acoustic Snare", "C", 5, "normal", "up"],
  [39, "Hand Clap", "B", 5, "circle-x", "up"],
  [40, "Electric Snare", "C", 5, "normal", "up", 38],
  [41, "Low Floor Tom", "E", 4, "normal", "down"],
  [42, "Closed Hi-Hat", "G", 5, "x", "up"],
  [43, "High Floor Tom", "G", 4, "normal", "down"],
  [44, "Pedal Hi-Hat", "D", 4, "x", "down"],
  [45, "Low Tom", "A", 4, "normal", "down"],
  [46, "Open Hi-Hat", "G", 5, "x-open", "up"],
  [47, "Low-Mid Tom", "B", 4, "normal", "up"],
  [48, "Hi-Mid Tom", "D", 5, "normal", "up"],
  [49, "Crash Cymbal 1", "A", 5, "x", "up"],
  [50, "High Tom", "E", 5, "normal", "up"],
  [51, "Ride Cymbal 1", "F", 5, "x", "up"],
  [52, "Chinese Cymbal", "B", 5, "triangle", "up"],
  [53, "Ride Bell", "F", 5, "diamond", "up"],
  [54, "Tambourine", "C", 6, "x", "up"],
  [55, "Splash Cymbal", "C", 6, "triangle", "up"],
  [56, "Cowbell", "B", 5, "diamond", "up"],
  [57, "Crash Cymbal 2", "A", 5, "x", "up", 49],
  [58, "Vibraslap", "C", 6, "circle-x", "up"],
  [59, "Ride Cymbal 2", "F", 5, "x", "up", 51],
  [60, "Hi Bongo", "B", 5, "normal", "up"],
  [61, "Low Bongo", "C", 6, "normal", "up"],
  [62, "Mute Hi Conga", "D", 6, "normal", "up"],
  [63, "Open Hi Conga", "E", 6, "normal", "up"],
  [64, "Low Conga", "F", 6, "normal", "up"],
  [65, "High Timbale", "G", 6, "normal", "up"],
  [66, "Low Timbale", "A", 6, "normal", "up"],
  [67, "High Agogo", "B", 6, "normal", "up"],
  [68, "Low Agogo", "B", 5, "cross", "up"],
  [69, "Cabasa", "C", 6, "cross", "up"],
  [70, "Maracas", "D", 6, "cross", "up"],
  [71, "Short Whistle", "E", 6, "cross", "up"],
  [72, "Long Whistle", "F", 6, "cross", "up"],
  [73, "Short Guiro", "G", 6, "cross", "up"],
  [74, "Long Guiro", "A", 6, "cross", "up"],
  [75, "Claves", "B", 6, "cross", "up"],
  [76, "Hi Wood Block", "C", 6, "diamond", "up"],
  [77, "Low Wood Block", "D", 6, "diamond", "up"],
  [78, "Mute Cuica", "E", 6, "diamond", "up"],
  [79, "Open Cuica", "F", 6, "diamond", "up"],
  [80, "Mute Triangle", "G", 6, "diamond", "up"],
  [81, "Open Triangle", "A", 6, "diamond", "up"],
  [82, "Shaker", "B", 6, "diamond", "up"],
  [83, "Jingle Bell", "C", 6, "square", "up"],
  [84, "Belltree", "D", 6, "circle-x", "up"],
  [85, "Castanets", "E", 6, "circle-x", "up"],
  [86, "Mute Surdo", "A", 3, "normal", "down"],
  [87, "Open Surdo", "G", 3, "normal", "down"]
];
var DRUM_INSTRUMENTS = Object.freeze(Object.fromEntries(GM_DRUM_ROWS.map(([key, name, step, octave, notehead, stem, aliasOf]) => [
  key,
  Object.freeze({ key, name, step, octave, notehead, stem, ...aliasOf === void 0 ? {} : { aliasOf } })
])));
var DRUM_DISPLAY = Object.freeze(Object.fromEntries(Object.values(DRUM_INSTRUMENTS).map((mapping) => [
  mapping.key,
  display(mapping.step, mapping.octave, mapping.notehead === "normal" ? void 0 : mapping.notehead, mapping.stem)
])));
var DRUM_KEY_PREFERENCE = Object.freeze({
  A3: 86,
  G3: 87,
  F4: 36,
  E4: 41,
  G4: 43,
  D4: 44,
  A4: 45,
  B4: 47,
  C5: 38,
  D5: 48,
  E5: 50,
  F5: 51,
  G5: 42,
  A5: 49,
  B5: 60,
  C6: 61,
  D6: 62,
  E6: 63,
  F6: 64,
  G6: 65,
  A6: 66,
  B6: 67
});
var XG_DRUM_ROWS = [
  [13, "F", 4, void 0, "down"],
  [14, "F", 4, void 0, "down"],
  [15, "C", 6, "x", "up"],
  [16, "D", 6, "x", "up"],
  [17, "E", 6, "x", "up"],
  [18, "F", 6, "x", "up"],
  [19, "G", 6, "x", "up"],
  [20, "A", 6, "x", "up"],
  [21, "B", 6, "x", "up"],
  [22, "C", 7, "x", "up"],
  [23, "D", 6, "x", "up"],
  [24, "E", 6, "x", "up"],
  [25, "F", 6, "x", "up"],
  [26, "G", 6, "x", "up"],
  [27, "A", 6, "x", "up"],
  [28, "B", 6, "x", "up"],
  [29, "C", 5, "x", "up"],
  [30, "D", 6, "x", "up"],
  [31, "C", 5, void 0, "up"],
  [32, "E", 6, "x", "up"],
  [33, "F", 4, void 0, "down"],
  [34, "C", 5, "x", "up"]
];
var DRUM_DISPLAY_XG = Object.freeze(Object.fromEntries(XG_DRUM_ROWS.map(([key, step, octave, notehead, stem]) => [key, display(step, octave, notehead, stem)])));
function drumKeyForPitch(pitch2, notehead, stem) {
  const preferred = notehead === void 0 ? DRUM_KEY_PREFERENCE[`${pitch2.step}${pitch2.octave}`] : void 0;
  if (preferred !== void 0)
    return preferred;
  const entries = Object.values(DRUM_INSTRUMENTS).filter((value) => value.step === pitch2.step && value.octave === pitch2.octave);
  if (notehead !== void 0) {
    const exact = entries.filter((value) => value.notehead === notehead);
    if (exact.length === 0)
      return void 0;
    const withStem2 = stem === void 0 ? exact : exact.filter((value) => value.stem === stem);
    return (withStem2[0] ?? exact[0])?.key;
  }
  const gm1 = entries.filter((value) => value.key >= 35 && value.key <= 81);
  const candidates = gm1.length > 0 ? gm1 : entries;
  const withStem = stem === void 0 ? candidates : candidates.filter((value) => value.stem === stem);
  const usable = withStem.length > 0 ? withStem : candidates;
  const match = usable.find((value) => value.notehead !== "normal") ?? usable[0];
  return match === void 0 ? void 0 : match.key;
}
function percussionKeyForNote(input) {
  if (input.soundingPitch !== void 0) {
    const explicit = pitchToMidi(input.soundingPitch);
    if (explicit !== pitchToMidi(input.pitch) && DRUM_INSTRUMENTS[explicit] !== void 0) {
      return { key: explicit, source: "explicit" };
    }
  }
  const lane = drumKeyForPitch(input.pitch, input.notehead, input.stem);
  return lane === void 0 ? void 0 : { key: lane, source: "lane" };
}

// ../../Notation/Notation Engine/dist/layout/layout.js
var NOTE_SPACING_BY_DURATION = [
  [1 / 128, 2.2],
  [1 / 64, 2.4],
  [1 / 32, 2.6],
  [1 / 16, 2.8],
  [1 / 8, 3],
  [1 / 4, 3.2],
  [1 / 2, 3.6],
  [1, 4]
];

// ../../Notation/Notation Engine/dist/mapping/instruments.js
var treble = { sign: "G", line: 2 };
var treble8vb = { sign: "G", line: 2, octaveChange: -1 };
var alto = { sign: "C", line: 3 };
var bass = { sign: "F", line: 4 };
var percussionClef = { sign: "percussion" };
var DRUM_PROFILE = {
  id: "percussion.drum-kit",
  name: "Drum Kit",
  family: "percussion",
  clef: percussionClef,
  transposeChromatic: 0,
  transposeDiatonic: 0,
  percussion: true
};
var GM_PROGRAM_NAMES = [
  "Acoustic Grand Piano",
  "Bright Acoustic Piano",
  "Electric Grand Piano",
  "Honky-tonk Piano",
  "Electric Piano 1",
  "Electric Piano 2",
  "Harpsichord",
  "Clavinet",
  "Celesta",
  "Glockenspiel",
  "Music Box",
  "Vibraphone",
  "Marimba",
  "Xylophone",
  "Tubular Bells",
  "Dulcimer",
  "Drawbar Organ",
  "Percussive Organ",
  "Rock Organ",
  "Church Organ",
  "Reed Organ",
  "Accordion",
  "Harmonica",
  "Tango Accordion",
  "Acoustic Guitar (nylon)",
  "Acoustic Guitar (steel)",
  "Electric Guitar (jazz)",
  "Electric Guitar (clean)",
  "Electric Guitar (muted)",
  "Overdriven Guitar",
  "Distortion Guitar",
  "Guitar Harmonics",
  "Acoustic Bass",
  "Electric Bass (finger)",
  "Electric Bass (pick)",
  "Fretless Bass",
  "Slap Bass 1",
  "Slap Bass 2",
  "Synth Bass 1",
  "Synth Bass 2",
  "Violin",
  "Viola",
  "Cello",
  "Contrabass",
  "Tremolo Strings",
  "Pizzicato Strings",
  "Orchestral Harp",
  "Timpani",
  "String Ensemble 1",
  "String Ensemble 2",
  "Synth Strings 1",
  "Synth Strings 2",
  "Choir Aahs",
  "Voice Oohs",
  "Synth Voice",
  "Orchestra Hit",
  "Trumpet",
  "Trombone",
  "Tuba",
  "Muted Trumpet",
  "French Horn",
  "Brass Section",
  "Synth Brass 1",
  "Synth Brass 2",
  "Soprano Sax",
  "Alto Sax",
  "Tenor Sax",
  "Baritone Sax",
  "Oboe",
  "English Horn",
  "Bassoon",
  "Clarinet",
  "Piccolo",
  "Flute",
  "Recorder",
  "Pan Flute",
  "Blown Bottle",
  "Shakuhachi",
  "Whistle",
  "Ocarina",
  "Lead 1 (square)",
  "Lead 2 (sawtooth)",
  "Lead 3 (calliope)",
  "Lead 4 (chiff)",
  "Lead 5 (charang)",
  "Lead 6 (voice)",
  "Lead 7 (fifths)",
  "Lead 8 (bass + lead)",
  "Pad 1 (new age)",
  "Pad 2 (warm)",
  "Pad 3 (polysynth)",
  "Pad 4 (choir)",
  "Pad 5 (bowed)",
  "Pad 6 (metallic)",
  "Pad 7 (halo)",
  "Pad 8 (sweep)",
  "FX 1 (rain)",
  "FX 2 (soundtrack)",
  "FX 3 (crystal)",
  "FX 4 (atmosphere)",
  "FX 5 (brightness)",
  "FX 6 (goblins)",
  "FX 7 (echoes)",
  "FX 8 (sci-fi)",
  "Sitar",
  "Banjo",
  "Shamisen",
  "Koto",
  "Kalimba",
  "Bag pipe",
  "Fiddle",
  "Shanai",
  "Tinkle Bell",
  "Agogo",
  "Steel Drums",
  "Woodblock",
  "Taiko Drum",
  "Melodic Tom",
  "Synth Drum",
  "Reverse Cymbal",
  "Guitar Fret Noise",
  "Breath Noise",
  "Seashore",
  "Bird Tweet",
  "Telephone Ring",
  "Helicopter",
  "Applause",
  "Gunshot"
];
var NAMED_PROFILES = [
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
  { pattern: /\b(bass)\b/i, profile: { id: "strings.bass", family: "string", clef: bass, transposeChromatic: -12, transposeDiatonic: -7 } }
];

// ../../Notation/Notation Engine/dist/mapping/string-setup.js
var string = (step, octave, alter = 0) => pitch(step, alter, octave);
var GUITAR_STANDARD = makeStringSetup({
  count: 6,
  tuning: [string("E", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)]
});
var GUITAR_DROP_D = makeStringSetup({
  count: 6,
  tuning: [string("D", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)]
});
var GUITAR_SEVEN_STRING = makeStringSetup({
  count: 7,
  tuning: [string("B", 1), string("E", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)]
});
var BASS_FOUR_STRING = makeStringSetup({
  count: 4,
  tuning: [string("E", 1), string("A", 1), string("D", 2), string("G", 2)]
});
var BASS_FIVE_STRING = makeStringSetup({
  count: 5,
  tuning: [string("B", 0), string("E", 1), string("A", 1), string("D", 2), string("G", 2)]
});

// ../../Notation/Notation Engine/dist/playback/dynamics.js
var DYNAMIC_VELOCITY = {
  pppppp: 0.12,
  ppppp: 0.15,
  pppp: 0.18,
  ppp: 0.24,
  pp: 0.32,
  p: 0.42,
  mp: 0.55,
  mf: 0.68,
  f: 0.8,
  ff: 0.9,
  fff: 0.97,
  ffff: 1,
  fffff: 0.99,
  ffffff: 1,
  pf: 0.76,
  sf: 0.88,
  sfp: 0.82,
  sfpp: 0.76,
  sff: 0.96,
  fp: 0.76,
  rf: 0.82,
  rfz: 0.88,
  sfz: 0.92,
  sffz: 0.96,
  fz: 0.9,
  n: 0.68,
  z: 0.12
};
function dynamicVelocity(value, fallback) {
  if (value === void 0)
    return void 0;
  return DYNAMIC_VELOCITY[value.trim().toLowerCase()];
}

// ../../Notation/Notation Engine/dist/playback/timeline.js
var TICKS_PER_QUARTER = 960;
var DEFAULT_TEMPO = { beatsPerMinute: 120, beatUnit: 4 };
var GRACE_PLAYBACK_TICKS = 60;
var DEFAULT_VELOCITY = 0.8;
var STACCATO_SCALE = 0.5;
var STACCATISSIMO_SCALE = 0.25;
var ACCENT_VELOCITY = 0.15;
var MARCATO_VELOCITY = 0.25;
function ticks(value, tpq, diagnostics, path) {
  const numerator = value.numerator * 4 * tpq;
  if (numerator % value.denominator !== 0) {
    diagnostics.push({ code: "NON_INTEGER_TICK", severity: "warning", message: `Duration ${value.numerator}/${value.denominator} does not land on the ${tpq} tick grid`, path });
  }
  return Math.round(numerator / value.denominator);
}
function measureDuration(measure) {
  if (measure.length !== void 0)
    return measure.length;
  const time = measure.attributes?.time;
  if (time !== void 0 && time.beats > 0 && time.beatUnit > 0)
    return fraction(time.beats, time.beatUnit);
  let end = fraction(0, 1);
  for (const voice of measure.voices) {
    for (const event of voice.events) {
      const value = fraction(event.position.numerator * event.duration.denominator + event.duration.numerator * event.position.denominator, event.position.denominator * event.duration.denominator);
      if (compareFractions(value, end) > 0)
        end = value;
    }
  }
  return end.numerator === 0 ? fraction(4, 4) : end;
}
function swingTiming(startTick, durationTicks, tpq, swing) {
  if (swing === void 0)
    return { startTick, durationTicks };
  const ratio = Math.min(0.9, Math.max(0.5, swing.ratio ?? 2 / 3));
  const unitTicks = Math.max(1, Math.round(tpq * 4 / (swing.unit ?? 8)));
  const pairTicks = unitTicks * 2;
  const offset = (startTick % pairTicks + pairTicks) % pairTicks;
  if (Math.abs(offset - pairTicks / 2) > 1 || durationTicks > unitTicks)
    return { startTick, durationTicks };
  const shift = Math.round((ratio - 0.5) * pairTicks);
  return { startTick: startTick + shift, durationTicks: Math.max(1, Math.min(durationTicks, unitTicks - shift)) };
}
function articulationDurationScale(articulations) {
  if (articulations === void 0)
    return 1;
  if (articulations.includes("staccatissimo"))
    return STACCATISSIMO_SCALE;
  if (articulations.includes("staccato"))
    return STACCATO_SCALE;
  return 1;
}
function articulationVelocity(articulations, velocity) {
  if (articulations === void 0)
    return velocity;
  let result = velocity;
  if (articulations.includes("accent"))
    result += ACCENT_VELOCITY;
  if (articulations.includes("marcato"))
    result += MARCATO_VELOCITY;
  return Math.round(Math.min(1, Math.max(0, result)) * 1e3) / 1e3;
}
function microsecondsPerQuarter(tempo) {
  return Math.round(6e7 * tempo.beatUnit / (tempo.beatsPerMinute * 4));
}
function measureSequence(measures, measureTicks, maxMeasures, diagnostics) {
  const result = [];
  const ending = endingPasses(measures);
  let cursor = 0;
  let index = 0;
  let steps = 0;
  const repeatStack = [];
  let skipForwardAt = -1;
  let retiredPass;
  const hasNavigationJump = measures.some((measure) => measure.navigation?.some((control) => control.kind === "da-capo" || control.kind === "dal-segno") === true);
  const takenNavigation = /* @__PURE__ */ new Set();
  let navigationJumped = false;
  let pendingJump;
  while (index >= 0 && index < measures.length && steps < maxMeasures) {
    const measure = measures[index];
    const durationTicks = measureTicks[index] ?? 0;
    const bars = measure.barlines ?? [];
    const forward = bars.find((barline) => barline.location !== "right" && barline.repeat?.direction === "forward");
    if (forward !== void 0) {
      if (skipForwardAt === index)
        skipForwardAt = -1;
      else {
        repeatStack.push({ start: Math.min(index + (forward.location === "left" ? 0 : 1), measures.length), count: 0, times: 2, pass: 1 });
        retiredPass = void 0;
      }
    }
    const currentPass = repeatStack[repeatStack.length - 1]?.pass ?? retiredPass ?? 1;
    const passes = ending.get(index);
    const skip = passes !== void 0 && !passes.includes(currentPass);
    if (!skip) {
      const jump = pendingJump;
      pendingJump = void 0;
      result.push({
        measureIndex: index,
        occurrence: steps,
        startTick: cursor,
        durationTicks,
        ...jump === void 0 ? {} : { jump: { ...jump, tick: cursor } }
      });
      cursor += durationTicks;
    }
    let next = index + 1;
    let repeatJump = false;
    const backward = bars.find((barline) => barline.location !== "left" && barline.repeat?.direction === "backward");
    if (backward !== void 0) {
      let frame = repeatStack[repeatStack.length - 1];
      if (frame === void 0) {
        frame = { start: 0, count: 0, times: 2, pass: 1 };
        repeatStack.push(frame);
      }
      const times = backward.repeat?.times ?? frame.times;
      frame.times = Number.isInteger(times) && times >= 2 ? times : 2;
      if (frame.count < frame.times - 1) {
        frame.count += 1;
        frame.pass += 1;
        skipForwardAt = frame.start;
        next = frame.start;
        pendingJump = { kind: "repeat", fromMeasureIndex: index, toMeasureIndex: frame.start, fromOccurrence: steps };
        repeatJump = true;
      } else {
        retiredPass = frame.pass;
        repeatStack.pop();
      }
    }
    if (repeatStack.length === 0 && backward === void 0 && bars.some((barline) => barline.endings?.some((entry) => entry.type === "stop" || entry.type === "discontinue")))
      retiredPass = void 0;
    const navigation = skip ? void 0 : measure.navigation?.find((control) => control.kind === "da-capo" || control.kind === "dal-segno" || control.kind === "to-coda" || control.kind === "fine");
    if (navigation !== void 0) {
      if (navigation.kind === "fine") {
        if (!hasNavigationJump || navigationJumped)
          break;
      }
      if (navigation.kind === "da-capo" || navigation.kind === "dal-segno") {
        const key = `${measure.id}:${navigation.kind}`;
        if (!takenNavigation.has(key)) {
          let target = 0;
          if (navigation.kind === "dal-segno") {
            target = navigation.targetId === void 0 ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
            if (target === -1)
              diagnostics.push({ code: navigation.targetId === void 0 ? "NAVIGATION_TARGET_MISSING" : "NAVIGATION_TARGET_NOT_FOUND", severity: "warning", message: navigation.targetId === void 0 ? `${navigation.kind} has no target measure` : `Navigation target ${navigation.targetId} does not name a measure` });
          }
          if (target >= 0) {
            takenNavigation.add(key);
            next = target;
            pendingJump = { kind: navigation.kind, fromMeasureIndex: index, toMeasureIndex: target, fromOccurrence: steps };
            navigationJumped = true;
          }
        }
      }
      if (navigation.kind === "to-coda" && (!hasNavigationJump || navigationJumped)) {
        const key = `${measure.id}:to-coda`;
        if (!takenNavigation.has(key)) {
          if (navigation.targetId !== void 0) {
            const target = measures.findIndex((candidate) => candidate.id === navigation.targetId);
            if (target === -1)
              diagnostics.push({ code: "NAVIGATION_TARGET_NOT_FOUND", severity: "warning", message: `Navigation target ${navigation.targetId} does not name a measure` });
            else {
              takenNavigation.add(key);
              next = target;
              pendingJump = { kind: "to-coda", fromMeasureIndex: index, toMeasureIndex: target, fromOccurrence: steps };
            }
          } else {
            diagnostics.push({ code: "NAVIGATION_TARGET_MISSING", severity: "warning", message: `${navigation.kind} has no target measure` });
          }
        }
      }
    }
    if (!repeatJump && next === index) {
      diagnostics.push({ code: "PLAYBACK_NAVIGATION_LOOP", severity: "warning", message: `Measure ${measure.id} navigates to itself; playback stops` });
      break;
    }
    index = next;
    steps += 1;
  }
  if (steps >= maxMeasures)
    diagnostics.push({ code: "PLAYBACK_LIMIT_REACHED", severity: "warning", message: `Playback expansion stopped after ${maxMeasures} measures` });
  return result;
}
function shiftPitchOctaves(pitch2, octaves) {
  return octaves === 0 ? pitch2 : { ...pitch2, octave: pitch2.octave + octaves };
}
function octaveShiftSteps(size) {
  return Math.max(1, Math.round(size / 8));
}
function partIsPercussion(score, part) {
  return score.instruments.find((instrument) => instrument.id === part.instrumentId)?.percussion === true;
}
function addNote(notes, openTies, input, diagnostics) {
  const key = `${input.partId}:${input.staffNumber}:${input.voiceNumber}:${input.pitch.step}:${input.pitch.alter}:${input.pitch.octave}`;
  const existing = openTies.get(key);
  if (input.tieStop && existing !== void 0) {
    const endTick = input.startTick + input.durationTicks;
    const merged = { ...existing, durationTicks: Math.max(0, endTick - existing.startTick), endTick: Math.max(existing.endTick, endTick) };
    const position = notes.findIndex((note2) => note2.id === existing.id);
    if (position >= 0)
      notes[position] = merged;
    if (input.tieStart)
      openTies.set(key, merged);
    else
      openTies.delete(key);
    return;
  }
  if (input.tieStop)
    diagnostics.push({ code: "UNMATCHED_TIE_STOP", severity: "warning", message: `Tie stop at ${input.sourceId} has no matching start` });
  const note = {
    id: `${input.sourceId}@${input.occurrence}`,
    sourceId: input.sourceId,
    partId: input.partId,
    staffNumber: input.staffNumber,
    voiceNumber: input.voiceNumber,
    measureIndex: input.measureIndex,
    measureNumber: input.measureNumber,
    occurrence: input.occurrence,
    pitch: input.pitch,
    soundingPitch: input.soundingPitch,
    startTick: input.startTick,
    durationTicks: input.durationTicks,
    endTick: input.startTick + input.durationTicks,
    velocity: input.velocity,
    ...input.velocityExplicit === true ? { velocityExplicit: true } : {},
    channel: input.channel,
    percussion: input.percussion,
    midiNote: input.midiNote,
    ...input.instrumentId === void 0 ? {} : { instrumentId: input.instrumentId },
    ...input.tieStart ? { tieGroup: key } : {}
  };
  notes.push(note);
  if (input.tieStart)
    openTies.set(key, note);
}
function buildPlaybackTimeline(score, options = {}) {
  const tpq = options.ticksPerQuarter ?? TICKS_PER_QUARTER;
  const maxMeasures = options.maxMeasures ?? 1e4;
  const velocity = options.defaultVelocity ?? DEFAULT_VELOCITY;
  const diagnostics = [];
  const firstStaff = score.parts[0]?.staves[0];
  const measures = firstStaff?.measures ?? [];
  const measureTicks = measures.map((measure) => ticks(measureDuration(measure), tpq, diagnostics, `measures[${measure.id}]`));
  const occurrences = measureSequence(measures, measureTicks, maxMeasures, diagnostics);
  const notes = [];
  const techniqueEvents = [];
  const instrumentChanges = [];
  const tempoEvents = [];
  const timeSignatureEvents = [];
  const keySignatureEvents = [];
  const openTies = /* @__PURE__ */ new Map();
  const octaveShiftByStaff = /* @__PURE__ */ new Map();
  const velocityByPart = /* @__PURE__ */ new Map();
  const statedDynamicByPart = /* @__PURE__ */ new Map();
  const channelByPart = new Map(score.parts.map((part) => {
    const instrument = score.instruments.find((candidate) => candidate.id === part.instrumentId);
    return [part.id, instrument?.percussion === true ? 9 : instrument?.midiChannel ?? 0];
  }));
  const addTechniqueEvents = (event, sourceId, partId, staffNumber, voiceNumber, measureIndex, measureNumber, occurrence, startTick, durationTicks2, stringNumber, fret) => {
    for (const [index, technique] of (event.kind === "rest" ? [] : event.guitarTechniques ?? []).entries()) {
      techniqueEvents.push({
        id: `${sourceId}-technique-${index + 1}`,
        sourceId,
        partId,
        staffNumber,
        voiceNumber,
        measureIndex,
        measureNumber,
        occurrence,
        kind: technique.kind,
        tick: startTick,
        endTick: startTick + durationTicks2,
        durationTicks: durationTicks2,
        ...stringNumber === void 0 ? {} : { string: stringNumber },
        ...fret === void 0 ? {} : { fret },
        ...technique.alter === void 0 ? {} : { alter: technique.alter },
        ...technique.number === void 0 ? {} : { number: technique.number },
        ...technique.type === void 0 ? {} : { type: technique.type },
        ...technique.direction === void 0 ? {} : { direction: technique.direction },
        ...technique.hand === void 0 ? {} : { hand: technique.hand },
        ...technique.text === void 0 ? {} : { text: technique.text }
      });
    }
  };
  let lastTempo = "";
  let lastTime = "";
  let lastKey = "";
  for (const occurrence of occurrences) {
    const measure = measures[occurrence.measureIndex];
    if (measure === void 0)
      continue;
    const tempo = measure.attributes?.tempo ?? options.defaultTempo ?? DEFAULT_TEMPO;
    const tempoKey = `${tempo.beatsPerMinute}:${tempo.beatUnit}`;
    if (tempoKey !== lastTempo) {
      tempoEvents.push({ tick: occurrence.startTick, microsecondsPerQuarter: microsecondsPerQuarter(tempo), beatsPerMinute: tempo.beatsPerMinute, beatUnit: tempo.beatUnit });
      lastTempo = tempoKey;
    }
    const time = measure.attributes?.time ?? { beats: 4, beatUnit: 4 };
    const timeKey = `${time.beats}:${time.beatUnit}`;
    if (timeKey !== lastTime) {
      timeSignatureEvents.push({ tick: occurrence.startTick, time });
      lastTime = timeKey;
    }
    const key = measure.attributes?.key ?? { fifths: 0 };
    const keyKey = `${key.fifths}:${key.mode ?? "major"}`;
    if (keyKey !== lastKey) {
      keySignatureEvents.push({ tick: occurrence.startTick, key });
      lastKey = keyKey;
    }
    for (const part of score.parts) {
      const percussion = partIsPercussion(score, part);
      const channel = channelByPart.get(part.id) ?? 0;
      const instrumentChangesInMeasure = part.staves.flatMap((staff) => staff.measures[occurrence.measureIndex]?.instrumentChanges ?? []).filter((change, index, values) => values.findIndex((candidate) => candidate.id === change.id) === index).sort((left, right) => compareFractions(left.position, right.position));
      for (const change of instrumentChangesInMeasure) {
        const instrument = score.instruments.find((candidate) => candidate.id === change.instrumentId);
        instrumentChanges.push({
          id: `${change.id}@${occurrence.occurrence}`,
          partId: part.id,
          tick: occurrence.startTick + ticks(change.position, tpq, diagnostics, `${change.id}.position`),
          instrumentId: change.instrumentId,
          name: change.name,
          ...change.midiProgram === void 0 ? {} : { midiProgram: change.midiProgram },
          ...change.midiChannel === void 0 ? {} : { midiChannel: change.midiChannel },
          ...(change.percussion ?? instrument?.percussion) === true ? { percussion: true } : {}
        });
      }
      const activeInstrumentAt = (position) => {
        let current = part.instrumentId;
        for (const change of instrumentChangesInMeasure) {
          if (compareFractions(change.position, position) > 0)
            break;
          current = change.instrumentId;
        }
        return current === part.instrumentId ? void 0 : current;
      };
      const dynamicChanges = part.staves.flatMap((staff) => staff.measures[occurrence.measureIndex]?.directions ?? []).filter((direction) => direction.kind === "dynamic").map((direction) => ({ position: direction.position, value: direction.value })).sort((left, right) => compareFractions(left.position, right.position));
      const inheritedDynamic = statedDynamicByPart.get(part.id) ?? false;
      const initialVelocity = velocityByPart.get(part.id) ?? velocity;
      const velocityAt = (position) => {
        let current = initialVelocity;
        for (const change of dynamicChanges) {
          if (compareFractions(change.position, position) > 0)
            break;
          current = dynamicVelocity(change.value, current) ?? current;
        }
        return current;
      };
      let finalVelocity = initialVelocity;
      for (const change of dynamicChanges)
        finalVelocity = dynamicVelocity(change.value, finalVelocity) ?? finalVelocity;
      velocityByPart.set(part.id, finalVelocity);
      const statedDynamicAt = (position) => inheritedDynamic || dynamicChanges.some((change) => compareFractions(change.position, position) <= 0);
      statedDynamicByPart.set(part.id, inheritedDynamic || dynamicChanges.length > 0);
      for (const staff of part.staves) {
        const staffMeasure = staff.measures[occurrence.measureIndex];
        if (staffMeasure === void 0)
          continue;
        const shiftKey = `${part.id}:${staff.number}`;
        const initialShift = octaveShiftByStaff.get(shiftKey) ?? 0;
        const shiftChanges = (staff.number === 1 ? staffMeasure.directions ?? [] : []).filter((direction) => direction.kind === "ottava" && direction.octaveShift !== void 0 && direction.octaveShift.type !== "continue").map((direction) => ({
          position: direction.position,
          octaves: direction.octaveShift?.type === "stop" ? 0 : octaveShiftSteps(direction.octaveShift?.size ?? 8) * (direction.octaveShift?.type === "down" ? -1 : 1)
        })).sort((left, right) => compareFractions(left.position, right.position));
        const shiftAt = (position) => {
          let value = initialShift;
          for (const change of shiftChanges) {
            if (compareFractions(change.position, position) > 0)
              break;
            value = change.octaves;
          }
          return value;
        };
        let finalShift = initialShift;
        for (const change of shiftChanges)
          finalShift = change.octaves;
        octaveShiftByStaff.set(shiftKey, finalShift);
        for (const voice of staffMeasure.voices) {
          const events = [...voice.events].sort((left, right) => compareFractions(left.position, right.position));
          for (const event of events) {
            const startTick = occurrence.startTick + ticks(event.position, tpq, diagnostics, `${event.id}.position`);
            const durationTicks2 = ticks(event.duration, tpq, diagnostics, `${event.id}.duration`);
            const graceTicks = event.grace === true ? Math.min(GRACE_PLAYBACK_TICKS, startTick - occurrence.startTick) : 0;
            if (event.kind === "rest" || event.grace === true && graceTicks <= 0)
              continue;
            const playbackStart = event.grace === true ? startTick - graceTicks : startTick;
            const playbackDuration = event.grace === true ? graceTicks : durationTicks2;
            const swung = event.grace === true ? { startTick: playbackStart, durationTicks: playbackDuration } : swingTiming(playbackStart, playbackDuration, tpq, options.swing);
            const marks = event.dynamics;
            const markVelocity = dynamicVelocity(marks?.[marks.length - 1]?.value, velocityAt(event.position));
            const eventVelocity = event.velocity ?? markVelocity ?? velocityAt(event.position);
            const velocityExplicit = event.velocity !== void 0 || (marks?.length ?? 0) > 0 || statedDynamicAt(event.position);
            const articulationScale = articulationDurationScale(event.articulations);
            const articulatedDuration = Math.max(1, Math.round(swung.durationTicks * articulationScale));
            const articulatedVelocity = articulationVelocity(event.articulations, eventVelocity);
            const activeInstrument = activeInstrumentAt(event.position);
            if (event.kind === "note") {
              const soundingPitch = shiftPitchOctaves(event.soundingPitch, shiftAt(event.position));
              const percussionKey = percussion ? percussionKeyForNote({ pitch: event.pitch, soundingPitch, ...event.notehead === void 0 ? {} : { notehead: event.notehead }, ...event.stem === void 0 ? {} : { stem: event.stem } }) : void 0;
              if (percussion && percussionKey === void 0) {
                diagnostics.push({ code: "UNSUPPORTED_PERCUSSION_MAPPING", severity: "warning", message: `Percussion event ${event.id} has no GM drum lane for ${event.pitch.step}${event.pitch.octave}` });
                continue;
              }
              addNote(notes, openTies, {
                sourceId: event.id,
                partId: part.id,
                staffNumber: staff.number,
                voiceNumber: voice.number,
                measureIndex: occurrence.measureIndex,
                measureNumber: staffMeasure.number,
                occurrence: occurrence.occurrence,
                pitch: event.pitch,
                soundingPitch,
                midiNote: percussion ? percussionKey.key : pitchToMidi(soundingPitch),
                startTick: swung.startTick,
                durationTicks: articulatedDuration,
                velocity: articulatedVelocity,
                ...velocityExplicit ? { velocityExplicit: true } : {},
                percussion,
                channel,
                ...activeInstrument === void 0 ? {} : { instrumentId: activeInstrument },
                tieStart: event.tie?.start === true,
                tieStop: event.tie?.stop === true
              }, diagnostics);
              addTechniqueEvents(event, event.id, part.id, staff.number, voice.number, occurrence.measureIndex, staffMeasure.number, occurrence.occurrence, swung.startTick, articulatedDuration, event.string, event.fret);
              continue;
            }
            for (const [toneIndex, tone] of event.tones.entries()) {
              const soundingPitch = shiftPitchOctaves(tone.soundingPitch, shiftAt(event.position));
              const percussionKey = percussion ? percussionKeyForNote({ pitch: tone.pitch, soundingPitch, ...tone.notehead === void 0 ? {} : { notehead: tone.notehead }, ...event.stem === void 0 ? {} : { stem: event.stem } }) : void 0;
              if (percussion && percussionKey === void 0) {
                diagnostics.push({ code: "UNSUPPORTED_PERCUSSION_MAPPING", severity: "warning", message: `Percussion event ${event.id} tone ${toneIndex + 1} has no GM drum lane for ${tone.pitch.step}${tone.pitch.octave}` });
                continue;
              }
              addNote(notes, openTies, {
                sourceId: `${event.id}-tone-${toneIndex + 1}`,
                partId: part.id,
                staffNumber: staff.number,
                voiceNumber: voice.number,
                measureIndex: occurrence.measureIndex,
                measureNumber: staffMeasure.number,
                occurrence: occurrence.occurrence,
                pitch: tone.pitch,
                soundingPitch,
                midiNote: percussion ? percussionKey.key : pitchToMidi(soundingPitch),
                startTick: swung.startTick,
                durationTicks: articulatedDuration,
                velocity: articulatedVelocity,
                ...velocityExplicit ? { velocityExplicit: true } : {},
                percussion,
                channel,
                ...activeInstrument === void 0 ? {} : { instrumentId: activeInstrument },
                tieStart: tone.tie?.start === true,
                tieStop: tone.tie?.stop === true
              }, diagnostics);
              addTechniqueEvents(event, `${event.id}-tone-${toneIndex + 1}`, part.id, staff.number, voice.number, occurrence.measureIndex, staffMeasure.number, occurrence.occurrence, swung.startTick, articulatedDuration, tone.string, tone.fret);
            }
          }
        }
      }
    }
  }
  for (const [key, note] of openTies) {
    diagnostics.push({ code: "UNMATCHED_TIE_START", severity: "warning", message: `Tie start ${note.sourceId} has no matching stop` });
    void key;
  }
  notes.sort((left, right) => left.startTick - right.startTick || left.partId.localeCompare(right.partId) || left.staffNumber - right.staffNumber || left.voiceNumber - right.voiceNumber || left.sourceId.localeCompare(right.sourceId));
  const tracks = [];
  for (const part of score.parts) {
    for (const staff of part.staves) {
      tracks.push({
        partId: part.id,
        name: part.name,
        staffNumber: staff.number,
        ...part.instrumentId === void 0 ? {} : { instrumentId: part.instrumentId },
        percussion: partIsPercussion(score, part),
        notes: notes.filter((note) => note.partId === part.id && note.staffNumber === staff.number)
      });
    }
  }
  const playbackMeasures = occurrences.map((occurrence) => {
    const measure = measures[occurrence.measureIndex];
    return {
      index: occurrence.measureIndex,
      number: measure?.number ?? String(occurrence.measureIndex + 1),
      occurrence: occurrence.occurrence,
      startTick: occurrence.startTick,
      durationTicks: occurrence.durationTicks,
      ...occurrence.jump === void 0 ? {} : { jump: occurrence.jump }
    };
  });
  const jumps = occurrences.flatMap((occurrence) => occurrence.jump === void 0 ? [] : [occurrence.jump]);
  const durationTicks = occurrences.reduce((end, occurrence) => Math.max(end, occurrence.startTick + occurrence.durationTicks), 0);
  const performanceTicksPerQuarter = score.performanceTicksPerQuarter ?? tpq;
  const performanceEvents = (score.performance ?? []).map((event) => ({ ...event, tick: Math.round(event.tick * tpq / performanceTicksPerQuarter) })).sort((left, right) => left.tick - right.tick || left.partId.localeCompare(right.partId) || left.id.localeCompare(right.id));
  techniqueEvents.sort((left, right) => left.tick - right.tick || left.partId.localeCompare(right.partId) || left.sourceId.localeCompare(right.sourceId) || left.kind.localeCompare(right.kind));
  return { version: "0.1.0", ticksPerQuarter: tpq, durationTicks, tempoEvents, timeSignatureEvents, keySignatureEvents, measures: playbackMeasures, ...jumps.length === 0 ? {} : { jumps }, performanceEvents, ...techniqueEvents.length === 0 ? {} : { techniqueEvents }, ...instrumentChanges.length === 0 ? {} : { instrumentChanges }, tracks, notes, diagnostics };
}

// node_modules/stb-vorbis/dist/index.js
var F = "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AGMbIgKgIgUgAyABIAChoCAAIAIgBaGgoKAgAqEiACAARAAAAAAAAAAAYRsFIAALRAAAAAAAABAAogsMAQsgB78iASAAoiABoAshAgsgDUEQaiQAIAILTgIBfwF+An9BACAAQjSIp0H/D3EiAUH/B0kNABpBAiABQbMISw0AGkEAQgFBswggAWuthiICQgF9IACDQgBSDQAaQQJBASAAIAKDUBsLC/UGAgd/CH4jAEEQayIEJAAgACkDuAYiCFAEQAJ/IAAoAiwiAUH//wNNBEAgACgCNAwBCyABQYCABGsiAiAAKAI0IgMgAiADSxsLIQMgACgCJCECIAAoAiAhBSAAQQA2AnggBSACayEGIAACfyABIANNBEAgAEEBNgJ4IAAoAigMAQsgAiADags2AiACQCAAIARBCGogBBATRQRAQn8hCCAAQn83A7gGIABBJDYCfCAAKAIsIQcMAQsgACgCICAAKAIkIgFrIQUCQCAEKQMAQgBSDQADQCAEKQMIIQggAEEANgJ4IAACfyAANQIsIAhXBEAgAEEBNgJ4IAAoAigMAQsgASAIp2oLNgIgIAAgBEEIaiAEEBNFDQEgACgCICAAKAIkIgFrIQUgBCkDAFANAAsLIABBADYCeAJ/IAAoAiwiByAFTQRAIABBATYCeCAAKAIoIgMMAQsgACgCKCEDIAAoAiQgBWoLIgJBBmoiASADSwRAIABBATYCeCACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAIQkgAiEBCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgI2AiAgATEAAEIIhiAJhCEJIAIhAQsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAExAABCEIYhCiACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAQhiGIQsgAiEBCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgI2AiAgATEAAEIghiEMIAIhAQsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAExAABCKIYhDSACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAQjCGIQ4gAiEBC0J/IQggASADSQR+IAAgAUEBajYCICABMQAAQjiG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LQAARQ0AIABBHzYCfEEADwsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAEtAAAhBCACIQELIAAgBDoAmwsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAExAAAhCyACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAQgiGIAuEIQsgAiEBCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgI2AiAgATEAAEIQhiEMIAIhAQsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAExAABCGIYhDSACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAQiCGIQ4gAiEBCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgI2AiAgATEAAEIohiEPIAIhAQsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAExAABCMIYhECACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABMQAAQjiGIREgAiEBCyALIAx8IA18IA58IA98IBB8IBF8IgtCgICAgICAgAJaBEAgAEEnNgJ8QQAPCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgE2AiALAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiATYCIAsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiIBNgIgCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgE2AiALAkAgASADTwRAIABBATYCeEEAIQQMAQsgACABQQFqIgI2AiAgAS0AACEEIAIhAQsCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiICNgIgIAEtAABBCHQgBHIhBCACIQELAkAgASADTwRAIABBATYCeAwBCyAAIAFBAWoiAjYCICABLQAAQRB0IARyIQQgAiEBCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgI2AiAgAS0AAEEYdCAEciEEIAIhAQsgACAErTcDkAkCQCABIANPBEAgAEEBNgJ4DAELIAAgAUEBaiIBNgIgCwJAIAEgA08EQCAAQQE2AngMAQsgACABQQFqIgE2AiALAkAgASADTwRAIABBATYCeAwBCyAAIAFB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IAAgACgCrAsiAyABdjYCrAsgAiABayECIANBfyABdEF/c3EhAwwBC0G/C0GKDUHxCRAFAAsgACACNgKwCwsgAw8LQfoMQdMMQZ0IEAUAC2EBA38CQCABQfn///8Ha0GIgICAeEkNACABQQdqQfj///8HcSEBIAAoAmgiAwRAIAAoAnQiBCABSA0BIAQgAWsiASAAKAJwSA0BIAAgATYCdCABIANqDwsgARAJIQILIAILnwEBAX8gAEEATgR/IABB//8ATQRAIABBD00EQCAALADQYA8LIABB/wNNBEAgAEEFdiwA0GBBBWoPCyAAQQp2LADQYEEKag8LIABB////B00EQCAAQf//H00EQCAAQQ92LADQYEEPag8LIABBFHYsANBgQRRqDwsgAEH/////AU0EQCAAQRl2LADQYEEZag8LIABBHnYsANBgQR5qBUEACwsXACAAKAIAIgAgASgCACIBSyAAIAFJawsqAQF8IABB////AHG4IgGaIAEgAEEASBu2uyAAQRV2Qf8HcUGUBmsQB7YLFwAgAC8BACIAIAEvAQAiAUsgACABSWsL7w4DC38CfAF9AkAgACABQQJ0agJ/AkAgAkEBdCILQfz///8HayINQYiAgIB4TwRAIAtBBGpB+P///wdxIgUgACgCCGohCCAAKAJoIgkEQCAAKAJ0IgMgBWshCiAAKAJwIQQgAyAFSCIMDQIgBCAKSg0CIAAgBCAFaiIDNgJwIAQgCWoMAwsgACABQQJ0aiAFEAkiBzYC5AggACAFIAhqNgIIIAUQCSEGDAMLIAAgAUECdGpBADYC5AgMAgsgBCEDQQALIgc2AuQIIAAgBSAIajYCCCAMDQAgAyAKSg0AIAAgAyAFajYCcCADIAlqIQYLIAAgAUECdGoiCCAGNgLsCEEAIQUCQCACQfz///8Ha0GIgICAeEkNACAAIAJBBGpB+P///wdxIgMgACgCCGo2AgggACgCaCIJBEAgACgCdCIKIANIDQEgACgCcCIEIAogA2tKDQEgACADIARqNgJwIAQgCWohBQwBCyADEAkhBQsgCCAFNgL0CAJAAkACQCAHRQ0AIAZFDQAgBUUNACACQQJ1IghBAEoEQCACuCEOQQAhA0EAIQQDQCAHIANBAnQiCWogBEECdLhEGC1EVPshCUCiIA6jIg8QIrY4AgAgByADQQFyIgpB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BAoJCgoICQUGBwsgAiACKAIAIgFBBGo2AgAgACABKAIANgIADwsgAiACKAIAIgFBBGo2AgAgACABMgEANwMADwsgAiACKAIAIgFBBGo2AgAgACABMwEANwMADwsgAiACKAIAIgFBBGo2AgAgACABMAAANwMADwsgAiACKAIAIgFBBGo2AgAgACABMQAANwMADwsgAiACKAIAQQdqQXhxIgFBCGo2AgAgACABKwMAOQMADwsgACACED4LDwsgAiACKAIAIgFBBGo2AgAgACABNAIANwMADwsgAiACKAIAIgFBBGo2AgAgACABNQIANwMADwsgAiACKAIAQQdqQXhxIgFBCGo2AgAgACABKQMANwMAC4oBAgJ/AX4gAEKAgICAEFoEQANAIAFBAWsiASAAIgQgAEIKgCIAQvYBfnynQTByOgAAIARC/////58BVg0ACwsgAKchAiAAQgpaBEADQCABQQFrIgEgAiIDIAJBCm4iAkH2AWxqQTByOgAAIANB4wBLDQALCyACBEAgAUEBayIBIAJBMHI6AAALIAEL0AMCBH8BfiMAQYACayIGJAACQCACIANMDQAgBEGAwARxDQACQCACIANrIgNBgAIgA0GAAkkiBBsiCEUNACAGIAE6AAAgBiAIaiICQQFrIAE6AAAgCEEDSQ0AIAYgAToAAiAGIAE6AAEgAkEDayABOgAAIAJBAmsgAToAACAIQQdJDQAgBiABOgADIAJBBGsgAToAACAIQQlJDQAgBkEAIAZrQQNxIgJqIgcgAUH/AXFBgYKECGwiBTYCACAHIAggAmtBfHEiAWoiAkEEayAFNgIAIAFBCUkNACAHIAU2AgggByAFNgIEIAJBCGsgBTYCACACQQxrIAU2AgAgAUEZSQ0AIAcgBTYCGCAHIAU2AhQgByAFNgIQIAcgBTYCDCACQRBrIAU2AgAgAkEUayAFNgIAIAJBGGsgBTYCACACQRxrIAU2AgAgASAHQQRxQRhyIgFrIgJBIEkNACAFrUKBgICAEH4hCSABIAdqIQEDQCABIAk3AxggASAJNwMQIAEgCTcDCCABIAk3AwAgAUEgaiEBIAJBIGsiAkEfSw0ACwsgBEUEQANAIAAgBkGAAhA4IANBgAJrIgNB/wFLDQALCyAAIAYgAxA4CyAGQYACaiQAC7wXAxF/AXwDfiMAQbAEayIMJAAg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IAH8AiIGQcDsAGotAAAgDXI6AAAgASAGt6FEAAAAAAAAMECiIQECQCAHQQFqIgcgDEGQBGprQQFHDQAgAUQAAAAAAAAAAGEgCHENACAFQS46AAEgBUECaiEHCyABRAAAAAAAAAAAYg0AC0F/IQogA0H7////ByAPIBAgC2siCGprSg0AIABBICACIANBAmogByAMQZAEaiIGayINIA1BAmsgA0gbIA0gAxsiBSAIIA9BAnIiA2pqIgcgBBA8IAAgCSADEDggAEEwIAIgByAEQYCABHMQPCAAIAYgDRA4IABBMCAFIA1rQQBBABA8IAAgCyAIEDggAEEgIAIgByAEQYDAAHMQPCACIAcgAiAHShshCgsgDEGwBGokACAKC7IFAgZ+A38gASABKAIAQQdqQXhxIgFBEGo2AgAgACABKQMAIQIgASkDCCEGIwBBIGsiACQAIAZC////////P4MhAwJ+IAZCMIhC//8BgyIEpyIIQYH4AGtB/Q9NBEAgA0IEhiACQjyIhCEDIAhBgPgAa60hBAJAIAJC//////////8PgyICQoGAgICAgICACFoEQCADQgF8IQMMAQsgAkKAgICAgICAgAhSDQAgA0IBgyADfCEDC0IAIAMgA0L/////////B1YiARshAiABrSAEfAwBCwJAIAIgA4RQDQAgBEL//wFSDQAgA0IEhiACQjyIhEKAgICAgICABIQhAkL/DwwBCyAIQf6HAUsEQEIAIQJC/w8MAQtBgPgAQYH4ACAEUCIJGyIKIAhrIgFB8ABKBEBCACECQgAMAQsgAyADQoCAgICAgMAAhCAJGyEDQQAhCSAIIApHBEAgAiEEIAMhBQJAQYABIAFrIghBwABxBEAgAiAIQUBqrYYhBUIAIQQMAQsgCEUNACAFIAitIgeGIARBwAAgCGutiIQhBSAEIAeGIQQLIAAgBDcDECAAIAU3AxggACkDECAAKQMYhEIAUiEJCwJAIAFBwABxBEAgAyABQUBqrYghAkIAIQMMAQsgAUUNACADQcAAIAFrrYYgAiABrSIEiIQhAiADIASIIQMLIAAgAjcDACAAIAM3AwggACkDCEIEhiAAKQMAIgNCPIiEIQICQCAJrSADQv//////////D4OEIgNCgYCAgICAgIAIWgRAIAJCAXwhAgwBCyADQoCAgICAgICACFINACACQgGDIAJ8IQILIAJCgICAgICAgAiFIAIgAkL/////////B1YiARshAiABrQshAyAAQSBqJAAgBkKAgICAgICAgIB/gyADQjSGhCAChL85AwALfgIBfwF+IAC9IgNCNIinQf8PcSICQf8PRwR8IAJFBEAgASAARAAAAAAAAAAAYQR/QQAFIABEAAAAAAAA8EOiIAEQPyEAIAEoAgBBQGoLNgIAIAAPCyABIAJB/gdrNgIAIANC/////////4eAf4NCgICAgICAgPA/hL8FIAALCy8AAkAgAUH/AE0NACABQYB/cUGAvwNGDQBBkIQBQRk2AgBBfw8LIAAgAToAAEEBC5IBAQN8RAAAAAAAAPA/IAAgAKIiAkQAAAAAAADgP6IiA6EiBEQAAAAAAADwPyAEoSADoSACIAIgAiACRJAVyxmgAfo+okR3UcEWbMFWv6CiRExVVVVVVaU/oKIgAiACoiIDIAOiIAIgAkTUOIi+6fqovaJExLG0vZ7uIT6gokStUpyAT36SvqCioKIgACABoqGgoAvxFgMSfwR8AX4jAEEwayIKJAACQAJAAkAgAL0iGEIgiKciA0H/////B3EiBUH61L2ABE0EQCADQf//P3FB+8MkRg0BIAVB/LKLgARNBEAgGEIAWQRAIAEgAEQAAEBU+yH5v6AiAEQxY2IaYbTQvaAiFDkDACABIAAgFKFEMWNiGmG00L2gOQMIQQEhAwwFCyABIABEAABAVPsh+T+gIgBEMWNiGmG00D2gIhQ5AwAgASAAIBShRDFjYhphtNA9oDkDCEF/IQMMBAsgGEIAWQRAIAEgAEQAAEBU+yEJwKAiAEQxY2IaYbTgvaAiFDkDACABIAAgFKFEMWNiGmG04L2gOQMIQQIhAwwECyABIABEAABAVPshCUCgIgBEMWNiGmG04D2gIhQ5AwAgASAAIBShRDFjYhphtOA9oDkDCEF+IQMMAwsgBUG7jPGABE0EQCAFQbz714AETQRAIAVB/LLLgARGDQIgGEIAWQRAIAEgAEQAADB/fNkSwKAiAETKlJOnkQ7pvaAiFDkDACABIAAgFKFEypSTp5EO6b2gOQMIQQMhAwwFCyABIABEAAAwf3zZEkCgIgBEypSTp5EO6T2gIhQ5AwAgASAAIBShRMqUk6eRDuk9oDkDCEF9IQMMBAsgBUH7w+SABEYNASAYQgBZBEAgASAARAAAQFT7IRnAoCIARDFjYhphtPC9oCIUOQMAIAEgACAUoUQxY2IaYbTwvaA5AwhBBCEDDAQLIAEgAEQAAEBU+yEZQKAiAEQxY2IaYbTwPaAiFDkDACABIAAgFKFEMWNiGmG08D2gOQMIQXwhAwwDCyAFQfrD5IkESw0BCyAARIPIyW0wX+Q/okQAAAAAAAA4Q6BEAAAAAAAAOMOgIhX8AiEDAkAgACAVRAAAQFT7Ifm/oqAiFCAVRDFjYhphtNA9oiIWoSIXRBgtRFT7Iem/YwRAIANBAWshAyAVRAAAAAAAAPC/oCIVRDFjYhphtNA9oiEWIAAgFUQAAEBU+yH5v6KgIRQMAQsgF0QYLURU+yHpP2RFDQAgA0EBaiEDIBVEAAAAAAAA8D+gIhVEMWNiGmG00D2iIRYgACAVRAAAQFT7Ifm/oqAhFAsgASAUIBahIgA5AwACQCAFQRR2IgIgAL1CNIinQf8PcWtBEUgNACABIBQgFUQAAGAaYbTQPaIiAKEiFyAVRHNwAy6KGaM7oiAUIBehIAChoSIWoSIAOQMAIAIgAL1CNIinQf8PcWtBMkgEQCAXIRQMAQsgASAXIBVEAAAALooZozuiIgChIhQgFUTBSSAlmoN7OaIgFyAUoSAAoaEiFqEiADkDAAsgASAUIAChIBahOQMIDAELIAVBgIDA/wdPBEAgASAAIAChIgA5AwAgASAAOQMIQQAhAwwBCyAKQRBqIgNBCHIhBCAYQv////////8Hg0KAgICAgICAsMEAhL8hAEEBIQIDQCADIAD8ArciFDkDACAAIBShRAAAAAAAAHBBoiEAIAIhB0EAIQIgBCEDIAcNAAsgCiAAOQMgQQIhAwNAIAMiAkEBayEDIApBEGoiDyACQQN0aisDAEQAAAAAAAAAAGENAAsCf0EAIQQjAEGwBGsiBiQAIAVBFHZBlghrIgNBA2tBGG0iB0EAIAdBAEobIgVBaGwgA2ohDEHU7AAoAgAiByACQQFqIghBAWsiC2pBAE4EQCAHIAhqIQMgBSALayECA0AgBkHAAmogBEEDdGogAkEASAR8RAAAAAAAAAAABSACQQJ0KALgbLcLOQMAIAJBAWohAiAEQQFqIgQgA0cNAAsLIAxBGGshCUEAIQMgB0EAIAdBAEobIQQgCEEATCENA0ACQCANBEBEAAAAAAAAAAAhAAwBCyADIAtqIQ5BACECRAAAAAAAAAAAIQADQCAPIAJBA3RqKwMAIAZBwAJqIA4gAmtBA3RqKwMAoiAAoCEAIAJBAWoiAiAIRw0ACwsgBiADQQN0aiAAOQMAIAMgBEYhAiADQQFqIQMgAkUNAAtBLyAMayERQTAgDGshDiAFQQJ0QeDsAGohEiAMQRlIIRAgByEDA0AgBiADQQN0aisDACEAQQAhAiADIQQgA0EASgRAA0AgBkHgA2ogAkECdGogAEQAAAAAAABwPqL8ArciFEQAAAAAAABwwaIgAKD8AjYCACAGIARBA3RqQQhrKwMAIBSgIQAgBEEBayEEIAJBAWoiAiADRw0ACwsgACAJEAciACAARAAAAAAAAMA/opxEAAAAAAAAIMCioCIAIAD8AiINt6EhAAJAAkACQAJ/IBBFBEAgA0ECdCAGaiICIAIoAtwDIgIgAiAOdSICIA50ayIENgLcAyACIA1qIQ0gBCARdQwBCyAJDQEgA0ECdCAGaigC3ANBF3ULIgtBAEwNAgwBC0ECIQsgAEQAAAAAAADgP2YNAEEAIQsMAQtBACECQQAhBUEBIQQgA0EASgRAA0AgBkHgA2ogAkECdGoiEygCACEEAn8CQCATIAUEf0H///8HBSAERQ0BQYCAgAgLIARrNgIAQQEhBUEADAELQQAhBUEBCyEEIAJBAWoiAiADRw0ACwsCQCAQDQBB////AyECAkACQCAJQQFrDgIBAAILQf///wEhAgsgA0ECdCAGaiIFIAUoAtwDIAJxNgLcAwsgDUEBaiENIAtBAkcNAEQAAAAAAADwPyAAoSEAQQIhCyAEDQAgAEQAAAAAAADwPyAJEAehIQALAkACQCAARAAAAAAAAAAAYQRAQQAhBCADIQIgAyAHTA0CA0AgBkHgA2ogAkEBayICQQJ0aigCACAEciEEIAIgB0oNAAsgBEUNAgNAIAlBGGshCSAGQeADaiADQQFrIgNBAnRqKAIARQ0ACwwBCwJAIABBGCAMaxAHIgBEAAAAAAAAcEFmBEAgBkHgA2ogA0ECdGogAEQAAAAAAABwPqL8AiICt0QAAAAAAABwwaIgAKD8AjYCACADQQFqIQMgDCEJDAELIAD8AiECCyAGQeADaiADQQJ0aiACNgIAC0QAAAAAAADwPyAJEAchACADQQBOBEAgAyECA0AgBiACIgRBA3RqIAAgBkHgA2ogAkECdGooAgC3ojkDACACQQFrIQIgAEQAAAAAAABwPqIhACAEDQALIAMhBQNAAkAgByADIAVrIgQgBCAHShsiCUEASARARAAAAAAAAAAAIQAMAQsgBiAFQQN0aiEMQQAhAkQAAAAAAAAAACEAA0AgAkEDdCIIKwOwggEgCCAMaisDAKIgAKAhACACIAlHIQggAkEBaiECIAgNAAsLIAZBoAFqIARBA3RqIAA5AwAgBUEASiECIAVBAWshBSACDQALC0QAAAAAAAAAACEAIANBAE4EQCADIQIDQCACIgRBAWshAiAAIAZBoAFqIARBA3RqKwMAoCEAIAQNAAsLIAogAJogACALGzkDACAGKwOgASAAoSEAQQEhAiADQQBKBEADQCAAIAZBoAFqIAJBA3RqKwMAoCEAIAIgA0chBCACQQFqIQIgBA0ACwsgCiAAmiAAIAsbOQMIIAZBsARqJAAgDUEHcQwCC0EBIQIDQCACIgRBAWohAiAGQeADaiAHIARrQQJ0aigCAEUNAAsgAyAEaiEEA0AgBkHAAmogAyAIaiIFQQN0aiASIANBAWoiA0ECdGooAgC3OQMAQQAhAkQAAAAAAAAAACEAIAhBAEoEQANAIA8gAkEDdGorAwAgBkHAAmogBSACa0EDdGorAwCiIACgIQAgAkEBaiICIAhHDQALCyAGIANBA3RqIAA5AwAgAyAESA0ACyAEIQMMAAsACyEDIAorAwAhACAYQgBTBEAgASAAmjkDACABIAorAwiaOQMIQQAgA2shAwwBCyABIAA5AwAgASAKKwMIOQMICyAKQTBqJAAgAwuZAQEDfCAAIACiIgMgAyADoqIgA0R81c9aOtnlPaJE65wriublWr6goiADIANEff6xV+Mdxz6iRNVhwRmgASq/oKJEpvgQERERgT+goCEFIAAgA6IhBCACRQRAIAQgAyAFokRJVVVVVVXFv6CiIACgDwsgACADIAFEAAAAAAAA4D+iIAQgBaKhoiABoSAERElVVVVVVcU/oqChCwvldpQBAEGACAv4Bi0rICAgMFgweAAtMFgrMFggMFgtMHgrMHggMHgAZ2V0OF9wYWNrZXRfcmF3AGNvZGVib29rX2RlY29kZV9zY2FsYXJfcmF3AHZvcmJpc19kZWNvZGVfcGFja2V0X3Jlc3QAaW5jbHVkZV9pbl9zb3J0AGNvZGVib29rX2RlY29kZV9zdGFydABuZXh0X3NlZ21lbnQAZi0+YWxsb2MuYWxsb2NfYnVmZmVyX2xlbmd0aF9pbl9ieXRlcyA9PSBmLT50ZW1wX29mZnNldABjb2RlYm9va19kZWNvZGVfZGVpbnRlcmxlYXZlX3JlcGVhdABnZXRfYml0cwBmLT50ZW1wX29mZnNldCA9PSBmLT5hbGxvYy5hbGxvY19idWZmZXJfbGVuZ3RoX2luX2J5dGVzAGsgPT0gYy0+c29ydGVkX2VudHJpZXMAIWMtPnNwYXJzZSB8fCB6IDwgYy0+c29ydGVkX2VudHJpZXMAY29tcHV0ZV9jb2Rld29yZHMAc3RhcnRfZGVjb2RlcgBpbWRjdF9zdGVwM19pdGVyMF9sb29wAG5hbgBjb21wdXRlX3NvcnRlZF9odWZmbWFuAGYtPnZhbGlkX2JpdHMgPj0gbgB2b3JiaXNfZGVjb2RlX2luaXRpYWwAaW5mACFjLT5zcGFyc2UAYy0+c29ydGVkX2NvZGV3b3Jkc1t4XSA9PSBjb2RlAC9ob21lL3J1bm5lci93b3JrL3N0Yi12b3JiaXMvc3RiLXZvcmJpcy93YXNtL3N0Yl92b3JiaXMuYwBOQU4ASU5GAGxlbiAhPSBOT19DT0RFAHogPCAzMgBsZW5ba10gPCAzMgBmLT5ieXRlc19pbl9zZWcgPiAwAGMtPnNvcnRlZF9lbnRyaWVzID09IDAAZi0+Ynl0ZXNfaW5fc2VnID09IDAAYXZhaWxhYmxlW3ldID09IDAAKG4gJiAzKSA9PSAwAC4AKG51bGwpAEFzc2VydGlvbiBmYWlsZWQ6ICVzICglczogJXM6ICVkKQoAAAAA/oIrZUcVZ0AAAAAAAAA4QwAA+v5CLna/OjuevJr3DL29/f/////fPzxUVVVVVcU/kSsXz1VVpT8X0KRnERGBPwAAAAAAAMhC7zn6/kIu5j8kxIL/vb/OP7X0DNcIa6w/zFBG0quygz+EOk6b4NdVPwBBhg8LwhDwP26/iBpPO5s8NTP7qT327z9d3NicE2BxvGGAdz6a7O8/0WaHEHpekLyFf27oFePvPxP2ZzVS0ow8dIUV07DZ7z/6jvkjgM6LvN723Slr0O8/YcjmYU73YDzIm3UYRcfvP5nTM1vko5A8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";
var h = 0;
var J = 4;
var M = 8;
var K = 12;
var U = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function k(A) {
  if (A = A.replaceAll(/[\t\n\f\r ]/g, ""), A.length % 4 === 1) throw new Error("Invalid base64 string");
  let I = "", Q = 0, g = 0;
  for (let i of A) {
    if (i === "=") break;
    let C = U.indexOf(i);
    if (C === -1) throw new Error("Invalid base64 character");
    Q = Q << 6 | C, g += 6, g >= 8 && (g -= 8, I += String.fromCharCode(Q >> g & 255));
  }
  return I;
}
var a = { env: { emscripten_notify_memory_growth: () => {
} }, wasi_snapshot_preview1: { fd_close: () => 0, fd_write: () => 0, fd_seek: () => 0 } };
var _a;
var G = (_a = class {
  static decode(I) {
    let Q = _a.exports;
    if (Q === void 0) throw new Error("Vorbis decoder not ready");
    let g = I instanceof Uint8Array ? I : new Uint8Array(I), i = Q.memory, C = Q.malloc(g.byteLength);
    if (C === 0) throw new Error("Failed to allocate WASM memory for Vorbis input");
    let w = false;
    try {
      new Uint8Array(i.buffer, C, g.byteLength).set(g);
      let B = 0;
      try {
        B = Q.vorbis_decode(C, g.byteLength);
      } catch (E) {
        throw E instanceof WebAssembly.RuntimeError ? (w = true, _a.resetInstance(), new Error("The Vorbis decoder crashed", { cause: E })) : E;
      }
      if (B === 0) throw new Error("Failed to decode Ogg Vorbis stream");
      try {
        let E = new DataView(i.buffer), D2 = E.getInt32(B + h, true), y = E.getInt32(B + J, true), o = E.getInt32(B + M, true);
        if (D2 <= 0 || o <= 0 || y <= 0) throw new Error("Invalid Vorbis decoder result");
        if (D2 > 2) throw new Error(`Channel count of ${D2} is not supported`);
        let S = new Float32Array(i.buffer, B + K, D2 * o), R = new Array(D2);
        for (let N = 0; N < D2; N++) {
          let L2 = new Float32Array(o);
          for (let s = 0; s < o; s++) L2[s] = S[s * D2 + N];
          R[N] = L2;
        }
        return { sampleRate: y, channels: R };
      } finally {
        if (!w) try {
          Q.vorbis_free(B);
        } catch {
          w = true, _a.resetInstance();
        }
      }
    } finally {
      if (!w) try {
        Q.free(C);
      } catch {
        _a.resetInstance();
      }
    }
  }
  static createInstance() {
    let I = _a.module;
    if (I === void 0) throw new Error("Vorbis decoder module is not initialized");
    let g = new WebAssembly.Instance(I, a).exports;
    return g._initialize?.(), g;
  }
  static resetInstance() {
    try {
      _a.exports = _a.createInstance();
    } catch {
      _a.exports = void 0;
    }
  }
}, __publicField(_a, "module"), __publicField(_a, "exports"), __publicField(_a, "ready", (async () => {
  try {
    let I = typeof globalThis.atob == "function" ? atob(F) : k(F), Q = Uint8Array.from(I, (g) => g.charCodeAt(0));
    _a.module = await WebAssembly.compile(Q), _a.exports = _a.createInstance();
  } catch (I) {
    throw new Error(`Failed to initialize the Vorbis decoder: ${I instanceof Error ? I.message : String(I)}`, { cause: I });
  }
})()), _a);

// node_modules/spessasynth_core/dist/index.js
function readBigEndian(dataArray, bytesAmount, offset = 0) {
  let out = 0;
  for (let i = 0; i < bytesAmount; i++) out = out << 8 | dataArray[offset + i];
  return out >>> 0;
}
function readLE64Indexed(dataArray, bytesAmount) {
  const res = readLE64(dataArray, bytesAmount, dataArray.currentIndex);
  dataArray.currentIndex += bytesAmount;
  return res;
}
function readLE64(dataArray, bytesAmount, offset = 0) {
  let out = 0n;
  for (let i = 0; i < bytesAmount; i++) out |= BigInt(dataArray[offset + i]) << BigInt(i * 8);
  return Number(out);
}
function readLittleEndianIndexed(dataArray, bytesAmount) {
  const res = readLittleEndian(dataArray, bytesAmount, dataArray.currentIndex);
  dataArray.currentIndex += bytesAmount;
  return res;
}
function readLittleEndian(dataArray, bytesAmount, offset = 0) {
  let out = 0;
  for (let i = 0; i < bytesAmount; i++) out |= dataArray[offset + i] << i * 8;
  return out >>> 0;
}
function writeLittleEndianIndexed(dataArray, number, byteTarget) {
  for (let i = 0; i < byteTarget; i++) dataArray[dataArray.currentIndex++] = number >> i * 8 & 255;
}
function writeWord(dataArray, word) {
  dataArray[dataArray.currentIndex++] = word & 255;
  dataArray[dataArray.currentIndex++] = word >> 8;
}
function writeDword(dataArray, dword) {
  writeLittleEndianIndexed(dataArray, dword, 4);
}
function writeQword(dataArray, qword) {
  const qb = BigInt(qword);
  for (let i = 0n; i < 8n; i++) dataArray[dataArray.currentIndex++] = Number(qb >> i * 8n & 255n);
}
function signedInt16(byte1, byte2) {
  const val = byte2 << 8 | byte1;
  if (val > 32767) return val - 65536;
  return val;
}
var IndexedByteArray = class extends Uint8Array {
  constructor() {
    super(...arguments);
    /**
    * The current index of the array.
    */
    __publicField(this, "currentIndex", 0);
  }
  /**
  * Returns a section of an array.
  * @param start The beginning of the specified portion of the array.
  * @param end The end of the specified portion of the array. This is exclusive of the element at the index 'end'.
  */
  slice(start, end) {
    const a2 = super.slice(start, end);
    a2.currentIndex = 0;
    return a2;
  }
  /**
  * Gets a new IndexedByteArray view of the ArrayBuffer store for this array, referencing the elements
  * at begin, inclusive, up to end, exclusive.
  * @param begin The index of the beginning of the array.
  * @param end The index of the end of the array.
  * @privateRemarks
  * JSDoc copied from es5 type declarations
  */
  subarray(begin, end) {
    return super.subarray(begin, end);
  }
};
function readBinaryString(dataArray, bytes = dataArray.length, offset = 0) {
  let string2 = "";
  for (let i = 0; i < bytes; i++) {
    const byte = dataArray[offset + i];
    if (byte === 0) return string2;
    string2 += String.fromCharCode(byte);
  }
  return string2;
}
function readBinaryStringIndexed(dataArray, bytes) {
  const startIndex = dataArray.currentIndex;
  dataArray.currentIndex += bytes;
  return readBinaryString(dataArray, bytes, startIndex);
}
function getStringBytes(string2, addZero = false, ensureEven = false) {
  let len = string2.length;
  if (addZero) len++;
  if (ensureEven && len % 2 !== 0) len++;
  const arr = new IndexedByteArray(len);
  writeBinaryStringIndexed(arr, string2);
  return arr;
}
function writeBinaryStringIndexed(outArray, string2, padLength = 0) {
  if (padLength > 0 && string2.length > padLength) string2 = string2.slice(0, padLength);
  for (let i = 0; i < string2.length; i++) outArray[outArray.currentIndex++] = string2.charCodeAt(i);
  if (padLength > string2.length) for (let i = 0; i < padLength - string2.length; i++) outArray[outArray.currentIndex++] = 0;
  return outArray;
}
function readVariableLengthQuantity(midiByteArray) {
  let out = 0;
  while (midiByteArray.currentIndex < midiByteArray.length) {
    const byte = midiByteArray[midiByteArray.currentIndex++];
    out = out << 7 | byte & 127;
    if (byte >> 7 !== 1) break;
  }
  return out;
}
function splitmix32(a2) {
  return function() {
    a2 |= 0;
    a2 = a2 + 2654435769 | 0;
    let t = a2 ^ a2 >>> 16;
    t = Math.imul(t, 569420461);
    t = t ^ t >>> 15;
    t = Math.imul(t, 1935289751);
    return ((t ^ t >>> 15) >>> 0) / 4294967296;
  };
}
var randomGenerator = splitmix32(81572);
function arrayToHexString(arr) {
  let hexString = "";
  for (let i = 0; i < arr.length; i++) {
    const hex = arr[i].toString(16).padStart(2, "0").toUpperCase();
    hexString += hex;
    if (i < arr.length - 1) hexString += " ";
  }
  return hexString;
}
var ConsoleColors = {
  warn: "color: orange;",
  unrecognized: "color: red;",
  info: "color: aqua;",
  recognized: "color: lime",
  value: "color: yellow; background-color: black;"
};
function fillWithDefaults(obj, defObj) {
  return {
    ...defObj,
    ...obj
  };
}
var RIFFChunk = class RIFFChunk2 {
  /**
  * Creates a new RIFF chunk.
  */
  constructor(header, size, data, headerSize = 8) {
    /**
    * The chunks FourCC code.
    */
    __publicField(this, "header");
    /**
    * Chunk's size, in bytes.
    */
    __publicField(this, "size");
    /**
    * Chunk's binary data. Note that this will have a length of 0 if "readData" was set to false.
    * When read from a file, it is a view into the file's buffer.
    */
    __publicField(this, "data");
    /**
    * The size of the chunk's header in bytes.
    * This varies for 32-bit and 64-bit RIFF chunks.
    */
    __publicField(this, "headerSize");
    this.header = header;
    this.size = size;
    this.data = data;
    this.headerSize = headerSize;
  }
  /**
  * Reads a RIFF chunk from an array.
  * @param dataArray the array to read from.
  * @param rf64 if the chunk uses a 64-bit size.
  * @param readData if the data should be read as well.
  */
  static read(dataArray, rf64 = false, readData = true) {
    const header = readBinaryStringIndexed(dataArray, 4);
    let size = rf64 ? readLE64Indexed(dataArray, 8) : readLittleEndianIndexed(dataArray, 4);
    if (header === "") size = 0;
    const chunkData = readData ? dataArray.subarray(dataArray.currentIndex, dataArray.currentIndex + size) : new IndexedByteArray(0);
    if (readData) {
      dataArray.currentIndex += size;
      if (size % 2 !== 0) dataArray.currentIndex++;
    }
    return new RIFFChunk2(header, size, chunkData, rf64 ? 12 : 8);
  }
  /**
  * Writes a RIFF chunk correctly.
  * @param header the fourCC code of the header.
  * @param data the binary chunk data.
  * @param rf64 if the chunk uses a 64-bit size.
  * @param isList if a "LIST" should be set as the chunk type and the actual type should be written at the start of the data.
  * @returns the binary data.
  */
  static write(header, data, rf64 = false, isList = false) {
    if (header.length !== 4) throw new Error(`Invalid header length: ${header}`);
    let dataStartOffset = rf64 ? 12 : 8;
    let headerWritten = header;
    const dataLength = data.length;
    let writtenSize = dataLength;
    if (isList) {
      dataStartOffset += 4;
      writtenSize += 4;
      headerWritten = "LIST";
    }
    let finalSize = dataStartOffset + dataLength;
    if (finalSize % 2 !== 0) finalSize++;
    const outArray = new IndexedByteArray(finalSize);
    writeBinaryStringIndexed(outArray, headerWritten);
    if (rf64) writeQword(outArray, writtenSize);
    else writeDword(outArray, writtenSize);
    if (isList) writeBinaryStringIndexed(outArray, header);
    outArray.set(data, dataStartOffset);
    return outArray;
  }
  /**
  * "Writes" a RIFF chunk as a list of binary blobs,
  * which can be appended to a list without using more memory,
  * then finally allocated at the end with `writeParts`.
  * This allows avoiding large array allocations and only one writeParts call at the end.
  * @param header  the fourCC code of the header.
  * @param chunks binary chunk data parts, will be combined in order.
  * @param rf64 if the chunk uses a 64-bit size.
  * @param isList if a "LIST" should be set as the chunk type and the actual type should be written at the start of the data.
  * @returns the chunk as binary blobs.
  */
  static getParts(header, chunks, rf64 = false, isList = false) {
    let headerWritten = header;
    let totalSize = chunks.reduce((len, c) => c.length + len, 0);
    if (isList) {
      totalSize += 4;
      headerWritten = "LIST";
    }
    let sizeBytes;
    if (rf64) {
      sizeBytes = new IndexedByteArray(8);
      writeQword(sizeBytes, totalSize);
    } else {
      sizeBytes = new IndexedByteArray(4);
      writeDword(sizeBytes, totalSize);
    }
    const parts = [getStringBytes(headerWritten), sizeBytes];
    if (isList) parts.push(getStringBytes(header));
    for (const chunk of chunks) parts.push(chunk);
    if (totalSize % 2 !== 0) parts.push(/* @__PURE__ */ new Uint8Array(1));
    return parts;
  }
  /**
  * Writes RIFF chunk given binary blobs.
  * It merges them together into data and allocates one large array.
  * @param header  the fourCC code of the header.
  * @param chunks binary chunk data parts, will be combined in order.
  * @param rf64 if the chunk uses a 64-bit size.
  * @param isList if a "LIST" should be set as the chunk type and the actual type should be written at the start of the data.
  * @returns the binary data.
  */
  static writeParts(header, chunks, rf64 = false, isList = false) {
    let dataOffset = rf64 ? 12 : 8;
    let headerWritten = header;
    const dataLength = chunks.reduce((len, c) => c.length + len, 0);
    let writtenSize = dataLength;
    if (isList) {
      dataOffset += 4;
      writtenSize += 4;
      headerWritten = "LIST";
    }
    let finalSize = dataOffset + dataLength;
    if (finalSize % 2 !== 0) finalSize++;
    const outArray = new IndexedByteArray(finalSize);
    writeBinaryStringIndexed(outArray, headerWritten);
    if (rf64) writeQword(outArray, writtenSize);
    else writeDword(outArray, writtenSize);
    if (isList) writeBinaryStringIndexed(outArray, header);
    for (const c of chunks) {
      outArray.set(c, dataOffset);
      dataOffset += c.length;
    }
    return outArray;
  }
  /**
  * Finds a given type in a list.
  * @remarks
  * Also skips the current index to after the list FourCC.
  */
  static findListType(collection, type) {
    return collection.find((c) => {
      if (c.header !== "LIST") return false;
      c.data.currentIndex = 4;
      return readBinaryString(c.data, 4) === type;
    });
  }
};
var _a2;
var SpessaLog = (_a2 = class {
  /**
  * Enables or disables logging at various levels.
  * All the input variables are booleans corresponding to the things SpessaSynth logs.
  * @param enableInfo enables info: all general info such as parsing sound banks, MIDI files, RPN changes,
  * messages unrecognized by the synthesizer, etc.
  * @param enableWarn enables warning: unexpected and erroneous behavior, such as invalid data or missing presets.
  * @param enableGroup enables groups: the groups for parsing the sound banks and MIDI files.
  */
  static setLogLevel(enableInfo, enableWarn, enableGroup) {
    this.infoEnabled = enableInfo;
    this.warnEnabled = enableWarn;
    this.groupEnabled = enableGroup;
  }
  /**
  * Equivalent to `console.info` when `infoEnabled`. Disabled by default
  * @param message
  */
  static info(...message) {
    if (this.infoEnabled) this.logFunctions.info(...message);
  }
  /**
  * Equivalent to `console.warn` when `warnEnabled`.
  * @param message
  */
  static warn(...message) {
    if (this.warnEnabled) this.logFunctions.warn(...message);
  }
  /**
  * Equivalent to `console.group` when `groupEnabled`.
  * @param message
  */
  static group(...message) {
    if (this.groupEnabled) this.logFunctions.group(...message);
  }
  /**
  * Equivalent to `console.groupCollapsed` when `groupEnabled`.
  * @param message
  */
  static groupCollapsed(...message) {
    if (this.groupEnabled) this.logFunctions.groupCollapsed(...message);
  }
  /**
  * Equivalent to `console.groupEnd` when `groupEnabled`.
  */
  static groupEnd() {
    if (this.groupEnabled) this.logFunctions.groupEnd();
  }
  /**
  * @internal
  */
  static unsupported(what, syx, reason = "") {
    if (this.infoEnabled) this.info(`%cUnsupported %c${what}%c message: %c${arrayToHexString(syx)}%c. ${reason}`, ConsoleColors.warn, ConsoleColors.recognized, ConsoleColors.warn, ConsoleColors.unrecognized, ConsoleColors.warn);
  }
  /**
  * @internal
  */
  static gmInfo(what, value, unit = "") {
    if (this.infoEnabled) this.coolInfo(`General MIDI ${what}`, value, unit);
  }
  /**
  * @internal
  */
  static gmFail(what, syx) {
    if (this.infoEnabled) this.unsupported(`General MIDI ${what}`, syx);
  }
  /**
  * @internal
  */
  static gsInfo(what, value, unit = "") {
    if (this.infoEnabled) this.coolInfo(`Roland GS ${what}`, value, unit);
  }
  /**
  * @internal
  */
  static gsFail(what, syx, reason = "") {
    if (this.infoEnabled) this.unsupported(`Roland GS ${what}`, syx, reason);
  }
  /**
  * @internal
  */
  static xgInfo(what, value, unit = "") {
    if (this.infoEnabled) this.coolInfo(`Yamaha XG ${what}`, value, unit);
  }
  /**
  * @internal
  */
  static xgFail(what, syx, reason = "") {
    if (this.infoEnabled) this.unsupported(`Yamaha XG ${what}`, syx, reason);
  }
  /**
  * @internal
  */
  static coolInfo(what, value, unit = "") {
    if (!this.infoEnabled) return;
    if (unit) this.info(`%c${what}%c is now set to %c${value}%c ${unit}.`, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.value, ConsoleColors.info);
    else this.info(`%c${what}%c is now set to %c${value}%c.`, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.value, ConsoleColors.info);
  }
}, /**
* The most verbose log level, prints out a lot of small details.
* Disabled by default.
*/
__publicField(_a2, "infoEnabled", false), /**
* The default log level, prints out warnings for unexpected and erroneous behavior.
*/
__publicField(_a2, "warnEnabled", true), /**
* If grouping of the log messages is allowed. Recommended for the `info` verbosity level.
*/
__publicField(_a2, "groupEnabled", false), /**
* The log functions that get called with the data.
* By default, they use `console` object.
*
* This may be overridden to capture the spessasynth log data.
*/
__publicField(_a2, "logFunctions", {
  info: console.info.bind(console),
  warn: console.warn.bind(console),
  group: console.group.bind(console),
  groupEnd: console.groupEnd.bind(console),
  groupCollapsed: console.groupCollapsed.bind(console)
}), _a2);
var SpessaSynthCoreUtils = {
  ConsoleColors,
  readBigEndian,
  readLittleEndian,
  readLittleEndianIndexed,
  readBinaryString,
  readBinaryStringIndexed,
  readVariableLengthQuantity
};
var MIDIMessageTypes = {
  noteOff: 128,
  noteOn: 144,
  polyPressure: 160,
  controllerChange: 176,
  programChange: 192,
  channelPressure: 208,
  pitchWheel: 224,
  systemExclusive: 240,
  timecode: 241,
  songPosition: 242,
  songSelect: 243,
  tuneRequest: 246,
  /**
  * SMF SysEx escape or continuation event.
  * The data holds the raw bytes that follow the length.
  * https://foldoc.org/pub/misc/midi_file_spec
  */
  systemExclusiveEscape: 247,
  clock: 248,
  start: 250,
  continue: 251,
  stop: 252,
  activeSensing: 254,
  reset: 255,
  sequenceNumber: 0,
  text: 1,
  copyright: 2,
  trackName: 3,
  instrumentName: 4,
  lyric: 5,
  marker: 6,
  cuePoint: 7,
  programName: 8,
  midiChannelPrefix: 32,
  midiPort: 33,
  endOfTrack: 47,
  setTempo: 81,
  smpteOffset: 84,
  timeSignature: 88,
  keySignature: 89,
  sequenceSpecific: 127
};
var MIDIControllers = {
  bankSelect: 0,
  modulationWheel: 1,
  breathController: 2,
  undefinedCC3: 3,
  footController: 4,
  portamentoTime: 5,
  dataEntryMSB: 6,
  mainVolume: 7,
  balance: 8,
  undefinedCC9: 9,
  pan: 10,
  expression: 11,
  effectControl1: 12,
  effectControl2: 13,
  undefinedCC14: 14,
  undefinedCC15: 15,
  generalPurposeController1: 16,
  generalPurposeController2: 17,
  generalPurposeController3: 18,
  generalPurposeController4: 19,
  undefinedCC20: 20,
  undefinedCC21: 21,
  undefinedCC22: 22,
  undefinedCC23: 23,
  undefinedCC24: 24,
  undefinedCC25: 25,
  undefinedCC26: 26,
  undefinedCC27: 27,
  undefinedCC28: 28,
  undefinedCC29: 29,
  undefinedCC30: 30,
  undefinedCC31: 31,
  bankSelectLSB: 32,
  modulationWheelLSB: 33,
  breathControllerLSB: 34,
  undefinedCC3LSB: 35,
  footControllerLSB: 36,
  portamentoTimeLSB: 37,
  dataEntryLSB: 38,
  mainVolumeLSB: 39,
  balanceLSB: 40,
  undefinedCC9LSB: 41,
  panLSB: 42,
  expressionLSB: 43,
  effectControl1LSB: 44,
  effectControl2LSB: 45,
  undefinedCC14LSB: 46,
  undefinedCC15LSB: 47,
  generalPurposeController1LSB: 48,
  generalPurposeController2LSB: 49,
  generalPurposeController3LSB: 50,
  generalPurposeController4LSB: 51,
  undefinedCC20LSB: 52,
  undefinedCC21LSB: 53,
  undefinedCC22LSB: 54,
  undefinedCC23LSB: 55,
  undefinedCC24LSB: 56,
  undefinedCC25LSB: 57,
  undefinedCC26LSB: 58,
  undefinedCC27LSB: 59,
  undefinedCC28LSB: 60,
  undefinedCC29LSB: 61,
  undefinedCC30LSB: 62,
  undefinedCC31LSB: 63,
  sustainPedal: 64,
  portamentoOnOff: 65,
  sostenutoPedal: 66,
  softPedal: 67,
  legatoFootswitch: 68,
  hold2Pedal: 69,
  soundVariation: 70,
  filterResonance: 71,
  releaseTime: 72,
  attackTime: 73,
  brightness: 74,
  decayTime: 75,
  vibratoRate: 76,
  vibratoDepth: 77,
  vibratoDelay: 78,
  soundController10: 79,
  generalPurposeController5: 80,
  generalPurposeController6: 81,
  generalPurposeController7: 82,
  generalPurposeController8: 83,
  portamentoControl: 84,
  undefinedCC85: 85,
  undefinedCC86: 86,
  undefinedCC87: 87,
  undefinedCC88: 88,
  undefinedCC89: 89,
  undefinedCC90: 90,
  reverbDepth: 91,
  tremoloDepth: 92,
  chorusDepth: 93,
  variationDepth: 94,
  phaserDepth: 95,
  dataIncrement: 96,
  dataDecrement: 97,
  nonRegisteredParameterLSB: 98,
  nonRegisteredParameterMSB: 99,
  registeredParameterLSB: 100,
  registeredParameterMSB: 101,
  undefinedCC102: 102,
  undefinedCC103: 103,
  undefinedCC104: 104,
  undefinedCC105: 105,
  undefinedCC106: 106,
  undefinedCC107: 107,
  undefinedCC108: 108,
  undefinedCC109: 109,
  undefinedCC110: 110,
  undefinedCC111: 111,
  undefinedCC112: 112,
  undefinedCC113: 113,
  undefinedCC114: 114,
  undefinedCC115: 115,
  undefinedCC116: 116,
  undefinedCC117: 117,
  undefinedCC118: 118,
  undefinedCC119: 119,
  allSoundOff: 120,
  resetAllControllers: 121,
  localControlOnOff: 122,
  allNotesOff: 123,
  omniModeOff: 124,
  omniModeOn: 125,
  monoModeOn: 126,
  polyModeOn: 127,
  /**
  * @deprecated Use {@link MIDIControllers.generalPurposeController1LSB} instead.
  */
  undefinedCC16LSB: 48,
  /**
  * @deprecated Use {@link MIDIControllers.generalPurposeController2LSB} instead.
  */
  undefinedCC17LSB: 49,
  /**
  * @deprecated Use {@link MIDIControllers.generalPurposeController3LSB} instead.
  */
  undefinedCC18LSB: 50,
  /**
  * @deprecated Use {@link MIDIControllers.generalPurposeController4LSB} instead.
  */
  undefinedCC19LSB: 51,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC102} instead.
  */
  undefinedCC102LSB: 102,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC103} instead.
  */
  undefinedCC103LSB: 103,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC104} instead.
  */
  undefinedCC104LSB: 104,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC105} instead.
  */
  undefinedCC105LSB: 105,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC106} instead.
  */
  undefinedCC106LSB: 106,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC107} instead.
  */
  undefinedCC107LSB: 107,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC108} instead.
  */
  undefinedCC108LSB: 108,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC109} instead.
  */
  undefinedCC109LSB: 109,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC110} instead.
  */
  undefinedCC110LSB: 110,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC111} instead.
  */
  undefinedCC111LSB: 111,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC112} instead.
  */
  undefinedCC112LSB: 112,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC113} instead.
  */
  undefinedCC113LSB: 113,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC114} instead.
  */
  undefinedCC114LSB: 114,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC115} instead.
  */
  undefinedCC115LSB: 115,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC116} instead.
  */
  undefinedCC116LSB: 116,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC117} instead.
  */
  undefinedCC117LSB: 117,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC118} instead.
  */
  undefinedCC118LSB: 118,
  /**
  * @deprecated Use {@link MIDIControllers.undefinedCC119} instead.
  */
  undefinedCC119LSB: 119
};
var NonRegisteredParameterTypesMSB = {
  partParameter: 1,
  drumPitch: 24,
  drumPitchFine: 25,
  drumLevel: 26,
  drumPan: 28,
  drumReverb: 29,
  drumChorus: 30,
  drumVariation: 31,
  awe32: 127,
  SF2: 120
};
var NonRegisteredParameterTypesLSB = {
  vibratoRate: 8,
  vibratoDepth: 9,
  vibratoDelay: 10,
  tvfCutoffFrequency: 32,
  tvfResonance: 33,
  envelopeAttackTime: 99,
  envelopeDecayTime: 100,
  envelopeReleaseTime: 102
};
function toISODateString(date) {
  return date.toISOString().split(".")[0] + "Z";
}
var translations = [/* @__PURE__ */ new Map([
  ["domingo", "Sunday"],
  ["segunda-feira", "Monday"],
  ["ter\xE7a-feira", "Tuesday"],
  ["quarta-feira", "Wednesday"],
  ["quinta-feira", "Thursday"],
  ["sexta-feira", "Friday"],
  ["s\xE1bado", "Saturday"],
  ["janeiro", "January"],
  ["fevereiro", "February"],
  ["mar\xE7o", "March"],
  ["abril", "April"],
  ["maio", "May"],
  ["junho", "June"],
  ["julho", "July"],
  ["agosto", "August"],
  ["setembro", "September"],
  ["outubro", "October"],
  ["novembro", "November"],
  ["dezembro", "December"]
])];
function tryTranslate(dateString) {
  for (const translation of translations) {
    let translated = dateString;
    for (const [pt, english] of translation.entries()) {
      const regex = new RegExp(pt, "gi");
      translated = translated.replace(regex, english);
    }
    const date = new Date(translated);
    if (!Number.isNaN(date.getTime())) return date;
  }
}
function tryDotted(dateString) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(dateString);
  if (match) {
    const day = Number.parseInt(match[1]);
    const month = Number.parseInt(match[2]) - 1;
    const year = Number.parseInt(match[3]);
    const date = new Date(year, month, day);
    if (!Number.isNaN(date.getTime())) return date;
  }
}
function tryAWE(dateString) {
  const match = /^(\d{1,2})\s{1,2}(\d{1,2})\s{1,2}(\d{2})$/.exec(dateString);
  if (match) {
    const day = match[1];
    const month = (Number.parseInt(match[2]) + 1).toString();
    const year = match[3];
    const date = /* @__PURE__ */ new Date(`${month}/${day}/${year}`);
    if (!Number.isNaN(date.getTime())) return date;
  }
}
function tryYear(dateString) {
  const match = /\b\d{4}\b/.exec(dateString);
  return match ? new Date(match[0]) : void 0;
}
function parseDateString(dateString) {
  dateString = dateString.trim();
  if (dateString.length === 0) return;
  const filtered = dateString.replaceAll(/\b(\d+)(st|nd|rd|th)\b/g, "$1").replace(/\s+at\s+/i, " ");
  const date = new Date(filtered);
  if (Number.isNaN(date.getTime())) {
    const translated = tryTranslate(dateString);
    if (translated) return translated;
    const dotted = tryDotted(dateString);
    if (dotted) return dotted;
    const awe = tryAWE(dateString);
    if (awe) return awe;
    const year = tryYear(dateString);
    if (year) return year;
    SpessaLog.warn(`Invalid date: "${dateString}".`);
    return;
  }
  return date;
}
var EMBEDDED_SOUND_BANK_ID = `SPESSASYNTH_EMBEDDED_BANK_${Math.random()}_DO_NOT_DELETE`;
var GS_SENDS_GAIN = 1.2;
var GM2_DEFAULT_BANK = 121;
var BankSelectHacks = class {
  /**
  * GM2 has a different default bank number
  */
  static getDefaultBank(sys) {
    return sys === "gm2" ? GM2_DEFAULT_BANK : 0;
  }
  static getDrumBank(sys) {
    switch (sys) {
      default:
        throw new Error(`${sys} doesn't have a bank MSB for drums.`);
      case "gm2":
        return 120;
      case "xg":
        return 127;
    }
  }
  /**
  * Checks if this bank number is XG drums.
  */
  static isXGDrum(bankMSB) {
    return bankMSB === 120 || bankMSB === 127;
  }
  static isSystemXG(system) {
    return system === "gm2" || system === "xg";
  }
  static addBankOffset(bankMSB, bankOffset, isXG) {
    if (this.isXGDrum(bankMSB) && isXG) return bankMSB;
    return Math.min(bankMSB + bankOffset, 127);
  }
  static subtractBankOffset(bankMSB, bankOffset, isXG) {
    if (this.isXGDrum(bankMSB) && isXG) return bankMSB;
    return Math.max(0, bankMSB - bankOffset);
  }
};
var GeneratorTypes = Object.freeze({
  invalid: -1,
  startAddrsOffset: 0,
  endAddrOffset: 1,
  startloopAddrsOffset: 2,
  endloopAddrsOffset: 3,
  startAddrsCoarseOffset: 4,
  modLfoToPitch: 5,
  vibLfoToPitch: 6,
  modEnvToPitch: 7,
  initialFilterFc: 8,
  initialFilterQ: 9,
  modLfoToFilterFc: 10,
  modEnvToFilterFc: 11,
  endAddrsCoarseOffset: 12,
  modLfoToVolume: 13,
  chorusEffectsSend: 15,
  reverbEffectsSend: 16,
  pan: 17,
  delayModLFO: 21,
  freqModLFO: 22,
  delayVibLFO: 23,
  freqVibLFO: 24,
  delayModEnv: 25,
  attackModEnv: 26,
  holdModEnv: 27,
  decayModEnv: 28,
  sustainModEnv: 29,
  releaseModEnv: 30,
  keyNumToModEnvHold: 31,
  keyNumToModEnvDecay: 32,
  delayVolEnv: 33,
  attackVolEnv: 34,
  holdVolEnv: 35,
  decayVolEnv: 36,
  sustainVolEnv: 37,
  releaseVolEnv: 38,
  keyNumToVolEnvHold: 39,
  keyNumToVolEnvDecay: 40,
  instrument: 41,
  keyRange: 43,
  velRange: 44,
  startloopAddrsCoarseOffset: 45,
  keyNum: 46,
  velocity: 47,
  initialAttenuation: 48,
  endloopAddrsCoarseOffset: 50,
  coarseTune: 51,
  fineTune: 52,
  sampleID: 53,
  sampleModes: 54,
  scaleTuning: 56,
  exclusiveClass: 57,
  overridingRootKey: 58,
  endOper: 60,
  filterType: 61,
  maxFilterFc: 62,
  filterQOffset: 63,
  vibLfoToFilterFc: 64,
  vibLfoToVolume: 65,
  modLfoToAmplitude: 66,
  vibLfoToAmplitude: 67,
  fadeModLFO: 68,
  fadeVibLFO: 69,
  modLfoWaveform: 70,
  vibLfoWaveform: 71,
  modLfoStartPhase: 72,
  vibLfoStartPhase: 73,
  modEnv2ToPitch: 74,
  modEnv2ToFilterFc: 75,
  delayModEnv2: 76,
  attackModEnv2: 77,
  holdModEnv2: 78,
  decayModEnv2: 79,
  sustainModEnv2: 80,
  releaseModEnv2: 81,
  keyNumToModEnv2Hold: 82,
  keyNumToModEnv2Decay: 83,
  decay2VolEnv: 84,
  sustain2VolEnv: 85,
  gain: 86,
  delayVoice: 87,
  ignoreNoteOff: 88,
  variationEffectsSend: 89,
  instrumentMSB: 90,
  sampleIDMSB: 91
});
var MAX_GENERATOR = Math.max(...Object.values(GeneratorTypes));
var GENERATORS_AMOUNT = MAX_GENERATOR + 1;
var INSTRUMENT_ONLY_GENERATORS = /* @__PURE__ */ new Set([
  GeneratorTypes.startAddrsOffset,
  GeneratorTypes.endAddrOffset,
  GeneratorTypes.startloopAddrsOffset,
  GeneratorTypes.endloopAddrsOffset,
  GeneratorTypes.startAddrsCoarseOffset,
  GeneratorTypes.endAddrsCoarseOffset,
  GeneratorTypes.startloopAddrsCoarseOffset,
  GeneratorTypes.endloopAddrsCoarseOffset,
  GeneratorTypes.keyNum,
  GeneratorTypes.velocity,
  GeneratorTypes.sampleModes,
  GeneratorTypes.exclusiveClass,
  GeneratorTypes.overridingRootKey,
  GeneratorTypes.ignoreNoteOff,
  GeneratorTypes.vibLfoWaveform,
  GeneratorTypes.modLfoWaveform,
  GeneratorTypes.filterType
]);
var ENUMERATED_GENERATORS = [
  GeneratorTypes.filterType,
  GeneratorTypes.modLfoWaveform,
  GeneratorTypes.vibLfoWaveform,
  GeneratorTypes.ignoreNoteOff
];
var GeneratorLimits = Object.freeze({
  [GeneratorTypes.invalid]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.endOper]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.instrument]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.sampleID]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.instrumentMSB]: {
    min: 0,
    max: 65535,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.sampleIDMSB]: {
    min: 0,
    max: 65535,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.keyRange]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.velRange]: {
    min: 0,
    max: 0,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.startAddrsOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.endAddrOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.startloopAddrsOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.endloopAddrsOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.startAddrsCoarseOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modLfoToPitch]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.vibLfoToPitch]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.modEnvToPitch]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.initialFilterFc]: {
    min: 1500,
    max: 13500,
    def: 13500,
    nrpn: 2
  },
  [GeneratorTypes.initialFilterQ]: {
    min: 0,
    max: 960,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modLfoToFilterFc]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.modEnvToFilterFc]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.endAddrsCoarseOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modLfoToVolume]: {
    min: -960,
    max: 960,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.chorusEffectsSend]: {
    min: 0,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.reverbEffectsSend]: {
    min: 0,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.pan]: {
    min: -500,
    max: 500,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.delayModLFO]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.freqModLFO]: {
    min: -16e3,
    max: 4500,
    def: 0,
    nrpn: 4
  },
  [GeneratorTypes.delayVibLFO]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.freqVibLFO]: {
    min: -16e3,
    max: 4500,
    def: 0,
    nrpn: 4
  },
  [GeneratorTypes.delayModEnv]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.attackModEnv]: {
    min: -32768,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.holdModEnv]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.decayModEnv]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.sustainModEnv]: {
    min: 0,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.releaseModEnv]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.keyNumToModEnvHold]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.keyNumToModEnvDecay]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.delayVolEnv]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.attackVolEnv]: {
    min: -32768,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.holdVolEnv]: {
    min: -32768,
    max: 5e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.decayVolEnv]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.sustainVolEnv]: {
    min: 0,
    max: 1440,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.releaseVolEnv]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.keyNumToVolEnvHold]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.keyNumToVolEnvDecay]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.startloopAddrsCoarseOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.keyNum]: {
    min: -1,
    max: 127,
    def: -1,
    nrpn: 1
  },
  [GeneratorTypes.velocity]: {
    min: -1,
    max: 127,
    def: -1,
    nrpn: 1
  },
  [GeneratorTypes.initialAttenuation]: {
    min: 0,
    max: 1440,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.endloopAddrsCoarseOffset]: {
    min: -32768,
    max: 32767,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.coarseTune]: {
    min: -120,
    max: 120,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.fineTune]: {
    min: -12700,
    max: 12700,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.scaleTuning]: {
    min: 0,
    max: 1200,
    def: 100,
    nrpn: 1
  },
  [GeneratorTypes.exclusiveClass]: {
    min: 0,
    max: 32767,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.overridingRootKey]: {
    min: -1,
    max: 127,
    def: -1,
    nrpn: 0
  },
  [GeneratorTypes.sampleModes]: {
    min: 0,
    max: 4,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.filterType]: {
    min: 0,
    max: 4,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.vibLfoToFilterFc]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.vibLfoToVolume]: {
    min: -960,
    max: 960,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modLfoToAmplitude]: {
    min: -1e3,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.vibLfoToAmplitude]: {
    min: -1e3,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.gain]: {
    min: -1440,
    max: 1440,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.ignoreNoteOff]: {
    min: 0,
    max: 1,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.variationEffectsSend]: {
    min: 0,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.delayVoice]: {
    min: -32768,
    max: 5e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.fadeVibLFO]: {
    min: -32768,
    max: 5e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.fadeModLFO]: {
    min: -32768,
    max: 5e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.vibLfoWaveform]: {
    min: 0,
    max: 3,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.modLfoWaveform]: {
    min: 0,
    max: 3,
    def: 0,
    nrpn: 0
  },
  [GeneratorTypes.vibLfoStartPhase]: {
    min: 0,
    max: 360,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modLfoStartPhase]: {
    min: 0,
    max: 360,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.filterQOffset]: {
    min: -960,
    max: 960,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.maxFilterFc]: {
    min: 1500,
    max: 13500,
    def: 13500,
    nrpn: 2
  },
  [GeneratorTypes.decay2VolEnv]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.sustain2VolEnv]: {
    min: -1440,
    max: 1440,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.delayModEnv2]: {
    min: -32768,
    max: 5e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.attackModEnv2]: {
    min: -32768,
    max: 8e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.holdModEnv2]: {
    min: -32768,
    max: 5e3,
    def: -32768,
    nrpn: 2
  },
  [GeneratorTypes.decayModEnv2]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.sustainModEnv2]: {
    min: 0,
    max: 1e3,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.releaseModEnv2]: {
    min: -12e3,
    max: 8e3,
    def: -12e3,
    nrpn: 2
  },
  [GeneratorTypes.keyNumToModEnv2Hold]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.keyNumToModEnv2Decay]: {
    min: -1200,
    max: 1200,
    def: 0,
    nrpn: 1
  },
  [GeneratorTypes.modEnv2ToPitch]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  },
  [GeneratorTypes.modEnv2ToFilterFc]: {
    min: -12e3,
    max: 12e3,
    def: 0,
    nrpn: 2
  }
});
var PRE_VOICE_GENERATORS = /* @__PURE__ */ new Set([
  GeneratorTypes.keyRange,
  GeneratorTypes.velRange,
  GeneratorTypes.keyNum,
  GeneratorTypes.velocity,
  GeneratorTypes.instrument,
  GeneratorTypes.sampleID,
  GeneratorTypes.instrumentMSB,
  GeneratorTypes.sampleIDMSB
]);
var SampleTypes = {
  monoSample: 1,
  rightSample: 2,
  leftSample: 4,
  linkedSample: 8,
  romMonoSample: 32769,
  romRightSample: 32770,
  romLeftSample: 32772,
  romLinkedSample: 32776
};
var ModulatorControllerSources = {
  /**
  * Value is equal to 1.
  */
  noController: 0,
  /**
  * Velocity of the note on event associated with the voice.
  */
  noteOnVelocity: 2,
  /**
  * MIDI note number of the note on event associated with the voice.
  */
  noteOnKeyNum: 3,
  /**
  * Current poly pressure on the same note as the voice.
  */
  polyPressure: 10,
  /**
  * Current channel pressure on the channel.
  */
  channelPressure: 13,
  /**
  * The current pitch wheel value on the channel.
  */
  pitchWheel: 14,
  /**
  * The current pitch wheel range (where 1 means 128 semitones) on the channel.
  */
  pitchWheelRange: 16,
  /**
  * The current modulation depth range (RPN 5) on the channel, where 16 semitones is full.
  * The default modulation wheel to vibrato modulator uses it as its amount source.
  */
  modulationDepthRange: 17,
  /**
  * Unsupported and discarded if encountered.
  */
  link: 127
};
var ModulatorCurveTypes = {
  /**
  * Linear ramp.
  */
  linear: 0,
  /**
  * Logarithmic ramp. Using this ramp with decibels results in exactly squared volume increase in linear gain.
  */
  concave: 1,
  /**
  * Exponential ramp, the inverse of concave.
  */
  convex: 2,
  /**
  * First half is 0, second half is 1.
  */
  switch: 3,
  /**
  * A curve stored in the bank (SFe only), see {@link CustomCurve}.
  */
  custom: 4
};
var ModulatorTransformTypes = {
  /**
  * No operation.
  */
  linear: 0,
  /**
  * Absolute value of the computed result. Rarely used.
  */
  absolute: 2
};
var DEFAULT_MIDI_CONTROLLERS = (/* @__PURE__ */ new Int16Array(128)).fill(0);
var setResetValue = (index, v) => DEFAULT_MIDI_CONTROLLERS[index] = v << 7;
setResetValue(MIDIControllers.mainVolume, 100);
setResetValue(MIDIControllers.balance, 64);
setResetValue(MIDIControllers.expression, 127);
setResetValue(MIDIControllers.pan, 64);
setResetValue(MIDIControllers.filterResonance, 64);
setResetValue(MIDIControllers.releaseTime, 64);
setResetValue(MIDIControllers.attackTime, 64);
setResetValue(MIDIControllers.brightness, 64);
setResetValue(MIDIControllers.decayTime, 64);
setResetValue(MIDIControllers.vibratoRate, 64);
setResetValue(MIDIControllers.vibratoDepth, 64);
setResetValue(MIDIControllers.vibratoDelay, 64);
setResetValue(MIDIControllers.generalPurposeController6, 64);
setResetValue(MIDIControllers.generalPurposeController8, 64);
setResetValue(MIDIControllers.reverbDepth, 40);
setResetValue(MIDIControllers.registeredParameterLSB, 127);
setResetValue(MIDIControllers.registeredParameterMSB, 127);
setResetValue(MIDIControllers.nonRegisteredParameterLSB, 127);
setResetValue(MIDIControllers.nonRegisteredParameterMSB, 127);
var DEFAULT_DRUM_REVERB = (/* @__PURE__ */ new Int8Array(128)).fill(127);
DEFAULT_DRUM_REVERB[35] = 0;
DEFAULT_DRUM_REVERB[36] = 0;
var RP_15_RESET_CC_NUMS = [
  MIDIControllers.modulationWheel,
  MIDIControllers.modulationWheelLSB,
  MIDIControllers.expression,
  MIDIControllers.expressionLSB,
  MIDIControllers.sustainPedal,
  MIDIControllers.portamentoOnOff,
  MIDIControllers.sostenutoPedal,
  MIDIControllers.softPedal,
  MIDIControllers.registeredParameterMSB,
  MIDIControllers.registeredParameterLSB,
  MIDIControllers.nonRegisteredParameterMSB,
  MIDIControllers.nonRegisteredParameterLSB
];
var _a3;
var DrumParameterUtils = (_a3 = class {
  /**
  * Copies the drum data into a specified drum parameter instance.
  * @param source the drum parameter instance to copy from.
  * @param dest the drum parameter instance to copy into.
  */
  static copyInto(source, dest) {
    dest.pitchCoarse = source.pitchCoarse;
    dest.pitchFine = source.pitchFine;
    dest.level = source.level;
    dest.assignGroup = source.assignGroup;
    dest.pan = source.pan;
    dest.reverbSend = source.reverbSend;
    dest.chorusSend = source.chorusSend;
    dest.variationSend = source.variationSend;
    dest.rxNoteOff = source.rxNoteOff;
    dest.rxNoteOn = source.rxNoteOn;
  }
  /**
  * Checks if this drum parameter is the default.
  * @param param the param to check.
  * @param midiNote the MIDI note of this parameter.
  */
  static isDefault(param, midiNote) {
    const d = this.DEFAULT_DATA[midiNote];
    return param.pitchCoarse === d.pitchCoarse && param.pitchFine === d.pitchFine && param.level === d.level && param.assignGroup === d.assignGroup && param.pan === d.pan && param.reverbSend === d.reverbSend && param.chorusSend === d.chorusSend && param.variationSend === d.variationSend && param.rxNoteOn === d.rxNoteOn && param.rxNoteOff === d.rxNoteOff;
  }
  /**
  * Checks if this user Drum Set Parameter is the default.
  * @param param the param to check.
  * @param midiNote the MIDI note of this parameter.
  */
  static isUserDefault(param, midiNote) {
    const d = this.DEFAULT_USER_DATA[midiNote];
    return this.isDefault(param, midiNote) && param.sourceNoteNumber === midiNote && param.sourceDrumSet === d.sourceDrumSet && param.program === d.program;
  }
  /**
  * Copies the user drum data into a specified drum parameter instance.
  * @param source the user drum parameter instance to copy from.
  * @param dest the user drum parameter instance to copy into.
  */
  static copyIntoUser(source, dest) {
    this.copyInto(source, dest);
    dest.sourceDrumSet = source.sourceDrumSet;
    dest.sourceNoteNumber = source.sourceNoteNumber;
    dest.program = source.program;
  }
}, /**
* Default drum parameter data.
*/
__publicField(_a3, "DEFAULT_DATA", Array.from({ length: 128 }, (_, i) => ({
  pitchCoarse: 0,
  pitchFine: 0,
  level: 120,
  assignGroup: 0,
  pan: 64,
  reverbSend: DEFAULT_DRUM_REVERB[i],
  chorusSend: 0,
  variationSend: 0,
  rxNoteOn: true,
  rxNoteOff: false
}))), /**
* Default User Drum parameter data.
*/
__publicField(_a3, "DEFAULT_USER_DATA", Array.from({ length: 128 }, (_, i) => ({
  ..._a3.DEFAULT_DATA[i],
  sourceNoteNumber: i,
  sourceDrumSet: 2,
  program: 0
}))), _a3);
var MIDIPatchTools = class MIDIPatchTools2 {
  /**
  * Converts a given {@link MIDIPatch} to a string.
  * The format is:
  * - `DRUM:bankMSB:bankLSB:program` for `isGMGSDrum` set to `true`.
  * - `bankLSB:bankMSB:program` for `isGMGSDrum` set to `false`.
  * @param patch The patch to convert.
  */
  static toMIDIString(patch) {
    if (patch.isGMGSDrum) return `DRUM:${patch.bankMSB}:${patch.bankLSB}:${patch.program}`;
    return `${patch.bankLSB}:${patch.bankMSB}:${patch.program}`;
  }
  /**
  * Gets {@link MIDIPatch} from a given string.
  * @param string The string in the {@link MIDIPatchTools.toMIDIString} format.
  */
  static fromMIDIString(string2) {
    const parts = string2.split(":");
    if (string2.startsWith("DRUM")) {
      if (parts.length !== 4 && parts.length !== 2) throw new Error(`Invalid MIDI string: ${string2}`);
      const long = parts.length === 4;
      return {
        bankMSB: long ? Number.parseInt(parts[1]) : 0,
        bankLSB: long ? Number.parseInt(parts[2]) : 0,
        program: Number.parseInt(parts[parts.length - 1]),
        isGMGSDrum: true
      };
    }
    if (parts.length !== 3) throw new Error(`Invalid MIDI string: ${string2}`);
    return {
      bankLSB: Number.parseInt(parts[0]),
      bankMSB: Number.parseInt(parts[1]),
      program: Number.parseInt(parts[2]),
      isGMGSDrum: false
    };
  }
  /**
  * Converts a given {@link MIDIPatchFull} to string.
  * The format is:
  * - `<MIDIPatch string> D <name>` for `isDrum` set to `true`.
  * - `<MIDIPatch string> M <name>` for `isDrum` set to `false`.
  * @param patch The patch to convert.
  */
  static toFullMIDIString(patch) {
    return `${this.toMIDIString(patch)} ${patch.isDrum ? "D" : "M"} ${patch.name}`;
  }
  /**
  * Gets {@link MIDIPatchFull} from a given string.
  * @param string The string in the {@link MIDIPatchTools.toFullMIDIString} format.
  */
  static fromFullMIDIString(string2) {
    const firstSpace = string2.indexOf(" ");
    const secondSpace = string2.indexOf(" ", firstSpace + 1);
    if (firstSpace === -1 || secondSpace === -1) throw new Error(`Invalid named MIDI string: ${string2}`);
    const midiPart = string2.slice(0, firstSpace);
    const drumMode = string2.slice(firstSpace + 1, secondSpace);
    const name = string2.slice(Math.max(0, secondSpace + 1));
    return {
      ...MIDIPatchTools2.fromMIDIString(midiPart),
      isDrum: drumMode === "D",
      name
    };
  }
  /**
  * Checks if two MIDI patches represent the same one.
  * @param patch1 The first patch.
  * @param patch2 The second patch.
  */
  static matches(patch1, patch2) {
    if (patch1.isGMGSDrum || patch2.isGMGSDrum) return patch1.isGMGSDrum === patch2.isGMGSDrum && patch1.program === patch2.program && patch1.bankMSB === patch2.bankMSB && patch1.bankLSB === patch2.bankLSB;
    return patch1.program === patch2.program && patch1.bankLSB === patch2.bankLSB && patch1.bankMSB === patch2.bankMSB;
  }
  /**
  * A comparison function for `.sort()` or `.toSorted()`,
  * ordering the patches in ascending order: by program, then bank MSB, then bank LSB, with GM/GS drums last.
  * @param a The first patch.
  * @param b The second patch.
  */
  static compare(a2, b) {
    if (a2.isGMGSDrum && !b.isGMGSDrum) return 1;
    if (!a2.isGMGSDrum && b.isGMGSDrum) return -1;
    if (a2.program !== b.program) return a2.program - b.program;
    if (a2.bankMSB !== b.bankMSB) return a2.bankMSB - b.bankMSB;
    return a2.bankLSB - b.bankLSB;
  }
  /**
  * Checks if the given {@link MIDIPatchFull} is an XG/GM2 drum patch.
  * @param p The patch to check.
  */
  static isXGDrum(p) {
    return p.isDrum && !p.isGMGSDrum;
  }
  /**
  * A sophisticated patch selection system based on the MIDI Patch system.
  * This is the algorithm that the synthesizer uses for selecting presets.
  * @param patches The {@link MIDIPatchFull} array to select from.
  * @param patch The {@link MIDIPatch} to select.
  * @param system The MIDI system to select for.
  * @param channel10 If the request comes from channel 10 (of any group of 16 channels).
  * In XG, such a request with the bank MSB 126 that has no exact match falls back to drums instead of melodic presets,
  * as channel 10 cannot become melodic there.
  * @returns The selected patch.
  * @throws Error An error if the array is empty.
  */
  static selectPatch(patches, patch, system, channel10 = false) {
    if (patches.length === 0) throw new Error("No presets!");
    if (patch.isGMGSDrum && BankSelectHacks.isSystemXG(system)) patch = {
      ...patch,
      isGMGSDrum: false,
      bankLSB: 0,
      bankMSB: BankSelectHacks.getDrumBank(system)
    };
    const { isGMGSDrum, bankLSB, bankMSB, program } = patch;
    const isXG = BankSelectHacks.isSystemXG(system);
    const xgDrums = BankSelectHacks.isXGDrum(bankMSB) && isXG;
    const xgDrumFallback = xgDrums || channel10 && system === "xg" && bankMSB === 126;
    let p = patches.find((p2) => this.matches(p2, patch));
    if (p && (!xgDrums || xgDrums && this.isXGDrum(p))) return p;
    const returnReplacement = (pres) => {
      SpessaLog.info(`%cPreset %c${MIDIPatchTools2.toMIDIString(patch)}%c not found. (${system}) Replaced with %c${this.toFullMIDIString(pres)}`, ConsoleColors.warn, ConsoleColors.unrecognized, ConsoleColors.warn, ConsoleColors.value);
    };
    if (isGMGSDrum) {
      let p2 = patches.find((p3) => p3.isGMGSDrum && p3.program === program && p3.bankLSB === bankLSB) ?? patches.find((p3) => p3.isGMGSDrum && p3.program === program);
      if (p2) {
        returnReplacement(p2);
        return p2;
      }
      p2 = patches.find((p3) => p3.isDrum && p3.program === program && (program < 49 || p3.bankMSB === 120));
      if (p2) {
        returnReplacement(p2);
        return p2;
      }
      p2 = this.getAnyDrums(patches, false);
      returnReplacement(p2);
      return p2;
    }
    if (xgDrumFallback) {
      let p2 = patches.find((p3) => p3.program === program && p3.isDrum && !p3.isGMGSDrum);
      if (p2) {
        returnReplacement(p2);
        return p2;
      }
      p2 = patches.find((p3) => p3.isDrum && p3.program === program);
      if (p2 && (p2.program < 49 || system === "gm2")) {
        returnReplacement(p2);
        return p2;
      }
      p2 = this.getAnyDrums(patches, true);
      returnReplacement(p2);
      return p2;
    }
    const matchingPrograms = patches.filter((p2) => p2.program === program && !p2.isDrum);
    if (matchingPrograms.length === 0) {
      returnReplacement(patches[0]);
      return patches[0];
    }
    if (isXG) {
      p = (bankMSB === 0 && bankLSB !== 48 && bankLSB !== 64 && bankLSB !== 126 && !matchingPrograms.some((p2) => p2.bankMSB === 0 && p2.bankLSB !== 0) ? matchingPrograms.find((p2) => p2.bankMSB === bankLSB && p2.bankLSB === 0) : void 0) ?? (bankMSB === 64 || bankMSB === 126 ? matchingPrograms.find((p2) => p2.bankMSB === bankMSB && p2.bankLSB === 0) : void 0) ?? matchingPrograms.find((p2) => p2.bankMSB === BankSelectHacks.getDefaultBank(system) && p2.bankLSB === 0) ?? matchingPrograms.find((p2) => p2.bankMSB === 0 && p2.bankLSB === 0);
      if (p) {
        returnReplacement(p);
        return p;
      }
    } else {
      p = matchingPrograms.find((p2) => p2.bankMSB === 0 && p2.bankLSB === bankLSB);
      if (p) {
        returnReplacement(p);
        return p;
      }
    }
    p = isXG ? matchingPrograms.find((p2) => p2.bankLSB === bankLSB) : matchingPrograms.find((p2) => p2.bankMSB === bankMSB);
    if (p) {
      returnReplacement(p);
      return p;
    }
    if (bankLSB !== 64 || !isXG) {
      const bank = Math.max(bankMSB, bankLSB);
      p = matchingPrograms.find((p2) => p2.bankLSB === bank || p2.bankMSB === bank);
      if (p) {
        returnReplacement(p);
        return p;
      }
    }
    returnReplacement(matchingPrograms[0]);
    return matchingPrograms[0];
  }
  static getAnyDrums(presets, preferXG) {
    const p = preferXG ? presets.find((p2) => this.isXGDrum(p2)) : presets.find((p2) => p2.isGMGSDrum);
    if (p) return p;
    return presets.find((p2) => p2.isDrum) ?? presets[0];
  }
};
var GSInsertionAddressMap = {
  sendLevelToReverb: 23,
  sendLevelToChorus: 24,
  sendLevelToDelay: 25,
  controlSource1: 27,
  controlDepth1: 28,
  controlSource2: 29,
  controlDepth2: 30,
  sendEQSwitch: 31
};
var GSEqualizerAddressMap = {
  lowFrequency: 0,
  lowGain: 1,
  highFrequency: 2,
  highGain: 3
};
var NRPNPartParamControllerMap = {
  [NonRegisteredParameterTypesLSB.vibratoRate]: MIDIControllers.vibratoRate,
  [NonRegisteredParameterTypesLSB.vibratoDepth]: MIDIControllers.vibratoDepth,
  [NonRegisteredParameterTypesLSB.vibratoDelay]: MIDIControllers.vibratoDelay,
  [NonRegisteredParameterTypesLSB.tvfCutoffFrequency]: MIDIControllers.brightness,
  [NonRegisteredParameterTypesLSB.tvfResonance]: MIDIControllers.filterResonance,
  [NonRegisteredParameterTypesLSB.envelopeAttackTime]: MIDIControllers.attackTime,
  [NonRegisteredParameterTypesLSB.envelopeDecayTime]: MIDIControllers.decayTime,
  [NonRegisteredParameterTypesLSB.envelopeReleaseTime]: MIDIControllers.releaseTime
};
var NRPNDrumParamMap = {
  pitchCoarse: NonRegisteredParameterTypesMSB.drumPitch,
  pitchFine: NonRegisteredParameterTypesMSB.drumPitchFine,
  level: NonRegisteredParameterTypesMSB.drumLevel,
  pan: NonRegisteredParameterTypesMSB.drumPan,
  reverbSend: NonRegisteredParameterTypesMSB.drumReverb,
  chorusSend: NonRegisteredParameterTypesMSB.drumChorus,
  variationSend: NonRegisteredParameterTypesMSB.drumVariation
};
var NRPNDrumParamByMSB = new Map(Object.entries(NRPNDrumParamMap).map(([parameter, msb]) => [msb, parameter]));
var GS_EQUALIZER_PARAMETER_BY_ADDRESS = new Map(Object.entries(GSEqualizerAddressMap).map(([name, address]) => [address, name]));
var GS_INSERTION_PARAMETER_BY_ADDRESS = new Map(Object.entries(GSInsertionAddressMap).map(([name, address]) => [address, name]));
var OTHER = Object.freeze({ type: "Other" });
var SINE_TABLE$1 = /* @__PURE__ */ new Int8Array(64);
var RANDOM_TABLE = new Int8Array([
  98,
  -127,
  -43,
  88,
  102,
  41,
  -65,
  -94,
  125,
  20,
  -71,
  -86,
  -70,
  -32,
  -16,
  -96,
  17,
  72,
  107,
  -5,
  116,
  -69,
  -62,
  -40,
  10,
  -61,
  65,
  109,
  -18,
  -38,
  -13,
  -76,
  -23,
  88,
  21,
  -94,
  8,
  106,
  21,
  -112,
  6,
  109,
  20,
  -88,
  -30,
  9,
  -127,
  118,
  42,
  -34,
  89,
  -4,
  -51,
  -72,
  21,
  -29,
  112,
  123,
  84,
  -101,
  -92,
  98,
  -54,
  -95
]);
for (let i = 0; i < 64; i++) SINE_TABLE$1[i] = Math.round(127 * Math.sin(i * Math.PI / 32));
var OFFSET_FINE_CC = MIDIControllers.undefinedCC21;
var OFFSET_FINE_EXTRA_CC = MIDIControllers.undefinedCC24;
var OFFSET_COARSE_CC = MIDIControllers.undefinedCC20;
var OFFSET_COARSE_EXTRA_CC = MIDIControllers.undefinedCC25;
var OFFSET_FINEST_CC = MIDIControllers.undefinedCC21LSB;
var OFFSET_FINEST_EXTRA_CC = MIDIControllers.undefinedCC26;
var FILTER_CUTOFF_CC = MIDIControllers.undefinedCC22;
var FILTER_CUTOFF_EXTRA_CC = MIDIControllers.undefinedCC27;
var FILTER_RESONANCE_CC = MIDIControllers.undefinedCC23;
var FILTER_RESONANCE_EXTRA_CC = MIDIControllers.undefinedCC28;
function getSDTA(bank, smplStartOffsets, smplEndOffsets, rf64, progressFunction) {
  let writtenCount = 0;
  const sampleData = [];
  const sampleSize = [];
  const samplePad = [];
  for (const s of bank.samples) {
    const r = s.getRawData(true);
    writtenCount++;
    progressFunction?.(writtenCount / bank.samples.length);
    SpessaLog.info(`%cWrote sample %c${writtenCount}. ${s.name}%c of %c${bank.samples.length}.`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized);
    sampleData.push(r);
    sampleSize.push(r.length);
    const pad = s.isCompressed ? r.length % 2 : 92;
    if (pad) sampleData.push(new Uint8Array(pad));
    samplePad.push(pad);
  }
  const smpl = RIFFChunk.getParts("smpl", sampleData, rf64);
  const sdta = RIFFChunk.getParts("sdta", smpl, rf64, true);
  let offset = 0;
  for (const [i, sample] of bank.samples.entries()) {
    const size = sampleSize[i];
    let startOffset;
    let endOffset;
    if (sample.isCompressed) {
      startOffset = offset;
      endOffset = startOffset + size;
    } else {
      startOffset = offset / 2;
      endOffset = startOffset + size / 2;
    }
    offset += size + samplePad[i];
    smplStartOffsets.push(startOffset);
    smplEndOffsets.push(endOffset);
  }
  return sdta;
}
var RESAMPLE_RATE = 48e3;
function getVorbisLength(data) {
  let firstAudioEnd = -1;
  let firstGranule = 0;
  let lastGranule = -1;
  let pageCount = 0;
  let i = 0;
  while (i + 27 <= data.length) {
    if (data[i] !== 79 || data[i + 1] !== 103 || data[i + 2] !== 103 || data[i + 3] !== 83) return;
    const segments = data[i + 26];
    let size = 27 + segments;
    for (let s = 0; s < segments; s++) size += data[i + 27 + s];
    const low = (data[i + 6] | data[i + 7] << 8 | data[i + 8] << 16 | data[i + 9] << 24) >>> 0;
    const high = (data[i + 10] | data[i + 11] << 8 | data[i + 12] << 16 | data[i + 13] << 24) >>> 0;
    if (low !== 4294967295 || high !== 4294967295) {
      const granule = high * 4294967296 + low;
      if (granule > 0 && firstAudioEnd === -1) {
        firstAudioEnd = i + size;
        firstGranule = granule;
        pageCount = 0;
      }
      lastGranule = granule;
    }
    pageCount++;
    i += size;
  }
  if (lastGranule < 0) return;
  if (firstAudioEnd !== -1 && pageCount > 1) try {
    const produced = G.decode(data.subarray(0, firstAudioEnd)).channels[0]?.length ?? firstGranule;
    return lastGranule - Math.max(0, firstGranule - produced);
  } catch {
  }
  return lastGranule;
}
var BasicSample = class {
  /**
  * Creates a new `BasicSample`.
  *
  * > **Tip**
  * >
  * > For an easier to use constructor, consider using {@link EmptySample} instead.
  *
  * @param sampleName The sample's name.
  * @param sampleRate The sample's rate in Hz.
  * @param originalKey The sample's pitch as a MIDI note number.
  * @param pitchCorrection The sample's pitch correction in cents.
  * @param sampleType The sample's type, one of the {@link SampleTypes}.
  * @param loopStart The sample's loop start relative to the sample start in sample points.
  * @param loopEnd The sample's loop end relative to the sample start in sample points. Exclusive.
  */
  constructor(sampleName, sampleRate, originalKey, pitchCorrection, sampleType, loopStart, loopEnd) {
    /**
    * The sample's name.
    */
    __publicField(this, "name");
    /**
    * The sample rate of the sample, in Hertz.
    */
    __publicField(this, "sampleRate");
    /**
    * The MIDI note number of the recorded pitch for this sample.
    */
    __publicField(this, "originalKey");
    /**
    * The pitch correction to apply in cents. It can be negative.
    */
    __publicField(this, "pitchCorrection");
    /**
    * The other linked sample of the stereo pair. `undefined` if the sample has no link.
    */
    __publicField(this, "linkedSample");
    /**
    * The type of the sample, as defined per SF2 specification:
    *
    * > The value in sfSampleType is an enumeration with eight defined values: monoSample = 1, rightSample = 2, leftSample = 4,
    * > linkedSample = 8, RomMonoSample = 32769, RomRightSample = 32770, RomLeftSample = 32772, and
    * > RomLinkedSample = 32776. It can be seen that this is encoded such that bit 15 of the 16 bit value is set if the sample is in
    * > ROM, and reset if it is included in the SoundFont compatible bank. The four LS bits of the word are then exclusively set
    * > indicating mono, left, right, or linked.
    *
    * > **Warning**
    * >
    * > Do not change this value directly. Use {@link BasicSample.setSampleType},
    * > {@link BasicSample.setLinkedSample} or {@link BasicSample.unlinkSample} instead.
    */
    __publicField(this, "sampleType");
    /**
    * The sample's loop start index, _inclusive_.
    * In sample data points, relative to the start of the sample.
    *
    * Minimum allowed value is 0.
    */
    __publicField(this, "loopStart");
    /**
    * The sample's loop end index, _exclusive_.
    * In sample data points, relative to the start of the sample.
    *
    * Maximum allowed value is the sample data length.
    */
    __publicField(this, "loopEnd");
    /**
    * Sample's linked instruments (the instruments that use it).
    *
    * > **Note**
    * >
    * > Duplicate entries are allowed since one instrument can use the same sample multiple times.
    */
    __publicField(this, "linkedTo", []);
    /**
    * Indicates if the data was overridden, so it cannot be copied back unchanged.
    */
    __publicField(this, "dataOverridden", true);
    /**
    * The compressed sample data if the sample has been compressed.
    */
    __publicField(this, "compressedData");
    /**
    * The sample's audio data.
    */
    __publicField(this, "audioData");
    /**
    * The signed 16-bit little endian PCM data, as read from the file.
    */
    __publicField(this, "s16leData");
    /**
    * The length in sample points when it is not known from the data,
    * either a sample without data or a vorbis stream's length that was read once.
    */
    __publicField(this, "cachedLength");
    /**
    * The form the data had before it was released or when it was loaded without data.
    */
    __publicField(this, "releasedForm");
    this.name = sampleName;
    this.sampleRate = sampleRate;
    this.originalKey = originalKey;
    this.pitchCorrection = pitchCorrection;
    this.loopStart = loopStart;
    this.loopEnd = loopEnd;
    this.sampleType = sampleType;
  }
  /**
  * Indicates if the sample contains compressed audio.
  */
  get isCompressed() {
    return this.storedForm === "vorbis";
  }
  /**
  * The form the sample stores its data in, see {@link BasicSample.getStoredData}.
  * A sample without data reports the form it had, or undefined if it never had data.
  */
  get storedForm() {
    if (this.compressedData) return "vorbis";
    if (this.s16leData) return "s16le";
    if (this.audioData) return "float32";
    return this.releasedForm;
  }
  /**
  * Indicates if the sample holds any audio data.
  * A sample loaded with `sampleData: false` or released with {@link BasicSample.releaseData} does not.
  */
  get hasData() {
    return this.audioData !== void 0 || this.compressedData !== void 0 || this.s16leData !== void 0;
  }
  /**
  * The sample's length in sample points, known without decoding the data.
  * Samples without data keep the length they had.
  *
  * > **Note**
  * >
  * > For compressed samples, it is read from the Ogg page headers, which is exact for well-formed streams.
  * > A stream with gaps in its granule positions decodes shorter. Once it is decoded,
  * > the length is the decoded one.
  */
  get sampleLength() {
    if (this.audioData) return this.audioData.length;
    if (this.s16leData) return this.s16leData.length >> 1;
    if (this.cachedLength !== void 0) return this.cachedLength;
    if (this.compressedData) {
      this.cachedLength = getVorbisLength(this.compressedData) ?? this.getAudioData().length;
      return this.cachedLength;
    }
    return 0;
  }
  /**
  * If the sample is linked to another sample.
  */
  get isLinked() {
    return this.sampleType === SampleTypes.rightSample || this.sampleType === SampleTypes.leftSample || this.sampleType === SampleTypes.linkedSample;
  }
  /**
  * How many instruments is this sample used by.
  */
  get useCount() {
    return this.linkedTo.length;
  }
  /**
  * If the decoded float data is currently held in memory.
  * Check it before {@link getAudioData} to know if the call has to decode,
  * then use {@link releaseDecoded} to drop the copy again.
  */
  get isDecoded() {
    return this.audioData !== void 0;
  }
  /**
  * If the decoded float data can be made again from the stored data.
  * False for replaced data (set with {@link BasicSample.setAudioData}), which has nothing to decode from.
  * @internal
  */
  get canRedecode() {
    return !this.dataOverridden && (this.compressedData !== void 0 || this.s16leData !== void 0);
  }
  /**
  * Get raw data for writing the file, either a compressed bit stream or signed 16-bit little endian PCM data.
  * @param allowVorbis if vorbis file data is allowed.
  * @return either s16le or vorbis data.
  */
  getRawData(allowVorbis) {
    if (this.compressedData && allowVorbis && !this.dataOverridden) return this.compressedData;
    if (this.s16leData && !this.dataOverridden) return this.s16leData;
    return this.encodeS16LE();
  }
  /**
  * Gets the sample's data in the form it is stored, without decoding, encoding or copying it.
  * Use {@link BasicSample.setStoredData} to give it to another sample, for example in another thread.
  * @returns The stored form and its data.
  */
  getStoredData() {
    if (this.compressedData) return {
      form: "vorbis",
      data: this.compressedData
    };
    if (this.s16leData) return {
      form: "s16le",
      data: this.s16leData
    };
    if (this.audioData) return {
      form: "float32",
      data: this.audioData
    };
    throw this.noDataError();
  }
  /**
  * Replaces the sample's data with data in a given stored form, without decoding or encoding it.
  * The sample rate and loop points are not changed.
  *
  * > **Note**
  * >
  * > s16le and vorbis data is written back unchanged when saving, float32 data is encoded.
  *
  * @param stored The stored form and its data, as returned by {@link BasicSample.getStoredData}.
  */
  setStoredData(stored) {
    this.audioData = void 0;
    this.compressedData = void 0;
    this.s16leData = void 0;
    this.cachedLength = void 0;
    switch (stored.form) {
      case "s16le":
        this.s16leData = stored.data;
        this.dataOverridden = false;
        break;
      case "vorbis":
        this.compressedData = stored.data;
        this.dataOverridden = false;
        break;
      case "float32":
        this.audioData = stored.data;
        this.dataOverridden = true;
    }
  }
  /**
  * Drops all the sample's data. The parameters and {@link BasicSample.sampleLength} stay.
  * Reading the audio data afterward throws an error until {@link BasicSample.setStoredData} gives it new data.
  */
  releaseData() {
    if (this.hasData) this.releasedForm = this.storedForm;
    this.cachedLength = this.sampleLength;
    this.audioData = void 0;
    this.compressedData = void 0;
    this.s16leData = void 0;
  }
  /**
  * Drops the decoded float data if the sample can decode it again from its stored s16le or vorbis data.
  * Replaced data (set with {@link BasicSample.setAudioData}) is kept.
  * @returns True if the decoded data was dropped.
  */
  releaseDecoded() {
    if (this.audioData && this.canRedecode) {
      this.audioData = void 0;
      return true;
    }
    return false;
  }
  /**
  * Marks the sample as having no data, with a known length.
  * Used when loading without sample data.
  * @param length The length in sample points.
  * @param form The form the data is stored in the file.
  * @internal
  */
  setLengthWithoutData(length, form) {
    this.releaseData();
    this.cachedLength = length;
    this.releasedForm = form;
  }
  /**
  * Resamples the audio data _in-place_ to a given sample rate.
  * @param newSampleRate The new sample rate, in hertz.
  */
  resampleData(newSampleRate) {
    const audioData = this.getAudioData();
    const ratio = newSampleRate / this.sampleRate;
    const resampled = new Float32Array(Math.floor(audioData.length * ratio));
    for (let i = 0; i < resampled.length; i++) resampled[i] = audioData[Math.floor(i * (1 / ratio))];
    this.loopStart = Math.floor(this.loopStart * ratio);
    this.loopEnd = Math.floor(this.loopEnd * ratio);
    this.setAudioData(resampled, newSampleRate);
  }
  /**
  * Compresses the audio data.
  * @param encodeVorbis the compression function to use when compressing.
  * @returns True if the sample is compressed afterward, false if the encoder failed and it stays uncompressed.
  * @internal
  */
  async compressSample(encodeVorbis) {
    if (this.isCompressed) return true;
    try {
      let audioData = this.getAudioData();
      if (this.sampleRate < 8e3 || this.sampleRate > 96e3) {
        this.resampleData(RESAMPLE_RATE);
        audioData = this.getAudioData();
      }
      const compressed = await encodeVorbis(audioData, this.sampleRate);
      this.setCompressedData(compressed);
      return true;
    } catch (error) {
      SpessaLog.warn(`Failed to compress ${this.name}. Leaving as uncompressed!`, error);
      this.compressedData = void 0;
      return false;
    }
  }
  /**
  * Sets the sample type and unlinks if needed.
  * @param type The type to set it to.
  */
  setSampleType(type) {
    if ((type & 32768) > 0) throw new Error("ROM samples are not supported.");
    this.sampleType = type;
    if (!this.isLinked) {
      if (this.linkedSample) {
        this.linkedSample.linkedSample = void 0;
        this.linkedSample.sampleType = type;
      }
      this.linkedSample = void 0;
    }
  }
  /**
  * Unlinks the sample from its stereo link if it has any.
  */
  unlinkSample() {
    this.setSampleType(SampleTypes.monoSample);
  }
  /**
  * Links a stereo sample.
  * @param sample The sample to link to.
  * @param type Either left, right or linked. The linked sample will be set appropriately as well.
  */
  setLinkedSample(sample, type) {
    if (sample.linkedSample) throw new Error(`${sample.name} is linked to ${sample.linkedSample.name}. Unlink it first.`);
    if (this === sample) throw new Error(`${sample.name} cannot be linked to itself.`);
    if (type !== SampleTypes.leftSample && type !== SampleTypes.rightSample && type !== SampleTypes.linkedSample) throw new Error("Invalid sample type: " + type);
    this.linkedSample = sample;
    sample.linkedSample = this;
    switch (type) {
      case SampleTypes.leftSample:
        this.setSampleType(SampleTypes.leftSample);
        sample.setSampleType(SampleTypes.rightSample);
        break;
      case SampleTypes.rightSample:
        this.setSampleType(SampleTypes.rightSample);
        sample.setSampleType(SampleTypes.leftSample);
        break;
      case SampleTypes.linkedSample:
        this.setSampleType(SampleTypes.linkedSample);
        sample.setSampleType(SampleTypes.linkedSample);
    }
  }
  /**
  * Links the sample to a given instrument.
  * @param instrument the instrument to link to.
  * @internal
  */
  linkTo(instrument) {
    this.linkedTo.push(instrument);
  }
  /**
  * Unlinks the sample from a given instrument.
  * @param instrument the instrument to unlink from.
  * @internal
  */
  unlinkFrom(instrument) {
    const index = this.linkedTo.indexOf(instrument);
    if (index === -1) {
      SpessaLog.warn(`Cannot unlink ${instrument.name} from ${this.name}: not linked.`);
      return;
    }
    this.linkedTo.splice(index, 1);
  }
  /**
  * Get the PCM Float32 audio data of this sample.
  * This either decodes the compressed data or passes the ready sampleData.
  * @returns The raw audio data.
  */
  getAudioData() {
    if (this.audioData) return this.audioData;
    if (this.compressedData) {
      this.audioData = this.decodeVorbis();
      return this.audioData;
    }
    if (this.s16leData) {
      this.audioData = this.decodeS16LE(this.s16leData);
      return this.audioData;
    }
    throw this.noDataError();
  }
  /**
  * Replaces the audio data *in-place*.
  * @param audioData The new audio data as Float32.
  * @param sampleRate The new sample rate, in Hertz.
  */
  setAudioData(audioData, sampleRate) {
    this.audioData = audioData;
    this.sampleRate = sampleRate;
    this.dataOverridden = true;
    this.compressedData = void 0;
    this.s16leData = void 0;
    this.cachedLength = void 0;
  }
  /**
  * Replaces the audio with a compressed data sample and flags the sample as compressed.
  * @param data The new compressed data.
  */
  setCompressedData(data) {
    this.audioData = void 0;
    this.s16leData = void 0;
    this.cachedLength = void 0;
    this.compressedData = data;
    this.dataOverridden = false;
  }
  /**
  * The error for reading the data of a sample that has none.
  */
  noDataError() {
    return /* @__PURE__ */ new Error(`Sample "${this.name}" has no audio data. It was loaded without sample data or its data was released.`);
  }
  /**
  * Decodes signed 16-bit little endian PCM into float.
  * @param data The s16le data. It may be a view at any offset.
  */
  decodeS16LE(data) {
    const length = data.length >> 1;
    if (length === 0) {
      SpessaLog.warn(`Invalid sample ${this.name}! Invalid length: ${data.length}`);
      return /* @__PURE__ */ new Float32Array(1);
    }
    const audioData = new Float32Array(length);
    const aligned = data.byteOffset % 2 === 0 ? data : data.slice(0, length * 2);
    const s16 = new Int16Array(aligned.buffer, aligned.byteOffset, length);
    for (let i = 0; i < length; i++) audioData[i] = s16[i] / 32768;
    return audioData;
  }
  /**
  * Encodes s16le sample
  * @return the encoded data
  */
  encodeS16LE() {
    const data = this.getAudioData();
    const data16 = new Int16Array(data.length);
    const len = data.length;
    for (let i = 0; i < len; i++) {
      let sample = data[i] * 32768;
      if (sample > 32767) sample = 32767;
      else if (sample < -32768) sample = -32768;
      data16[i] = sample;
    }
    return new IndexedByteArray(data16.buffer);
  }
  /**
  * Decode binary vorbis into a float32 pcm
  */
  decodeVorbis() {
    if (this.audioData) return this.audioData;
    if (!this.compressedData) throw new Error("Compressed data is missing.");
    try {
      const vorbis = G.decode(this.compressedData);
      if (vorbis.sampleRate !== this.sampleRate) SpessaLog.warn(`Sample ${this.name}: Sample rate mismatch. Expected ${this.sampleRate}, got ${vorbis.sampleRate}.`);
      if (vorbis.channels.length === 0) {
        SpessaLog.warn(`Error decoding sample ${this.name}: No channels!`);
        return new Float32Array(this.loopEnd);
      } else if (vorbis.channels.length > 1) SpessaLog.warn(`Sample ${this.name}: Returned ${vorbis.channels.length} channels instead of mono.`);
      const decoded = vorbis.channels[0];
      for (let i = 0; i < decoded.length; i++) decoded[i] = Math.max(-1, Math.min(decoded[i], 0.999969482421875));
      return decoded;
    } catch (error) {
      SpessaLog.warn(`Error decoding sample ${this.name}: ${error}`);
      return new Float32Array(this.loopEnd);
    }
  }
};
var EmptySample = class extends BasicSample {
  constructor() {
    super("", 44100, 60, 0, SampleTypes.monoSample, 0, 0);
  }
};
function getSHDR(bank, smplStartOffsets, smplEndOffsets, rf64) {
  const sampleLength = 46;
  const shdrSize = sampleLength * (bank.samples.length + 1);
  const shdrData = new IndexedByteArray(shdrSize);
  const xshdrData = new IndexedByteArray(shdrSize);
  for (const [index, sample] of bank.samples.entries()) {
    writeBinaryStringIndexed(shdrData, sample.name.slice(0, 20), 20);
    writeBinaryStringIndexed(xshdrData, sample.name.slice(20), 20);
    const dwStart = smplStartOffsets[index];
    writeDword(shdrData, dwStart);
    xshdrData.currentIndex += 4;
    const dwEnd = smplEndOffsets[index];
    writeDword(shdrData, dwEnd);
    xshdrData.currentIndex += 4;
    let loopStart = sample.loopStart + dwStart;
    let loopEnd = sample.loopEnd + dwStart;
    if (sample.isCompressed) {
      loopStart -= dwStart;
      loopEnd -= dwStart;
    }
    writeDword(shdrData, loopStart);
    writeDword(shdrData, loopEnd);
    writeDword(shdrData, sample.sampleRate);
    shdrData[shdrData.currentIndex++] = sample.originalKey;
    shdrData[shdrData.currentIndex++] = sample.pitchCorrection;
    xshdrData.currentIndex += 14;
    const sampleLinkIndex = sample.linkedSample ? bank.samples.indexOf(sample.linkedSample) : 0;
    writeWord(shdrData, Math.max(0, sampleLinkIndex) & 65535);
    writeWord(xshdrData, Math.max(0, sampleLinkIndex) >> 16);
    let type = sample.sampleType;
    if (sample.isCompressed) type |= 16;
    writeWord(shdrData, type);
    xshdrData.currentIndex += 2;
  }
  writeBinaryStringIndexed(shdrData, "EOS", sampleLength);
  return {
    pdta: RIFFChunk.write("shdr", shdrData, rf64),
    xdta: RIFFChunk.write("shdr", xshdrData, rf64)
  };
}
function bitMaskToBool(num, bit) {
  return (num >> bit & 1) > 0;
}
function toNumericBool(bool) {
  return bool ? 1 : 0;
}
var MODULATOR_RESOLUTION = 16384;
var SOURCE_VALUE_7_BIT = /* @__PURE__ */ new Uint16Array(128);
for (let v = 0; v < 128; v++) SOURCE_VALUE_7_BIT[v] = v <= 64 ? v * 128 : Math.round(8192 + 8192 * (v - 64) / 63);
var SOURCE_VALUE_14_BIT = /* @__PURE__ */ new Uint16Array(16384);
for (let w = 0; w < 16384; w++) SOURCE_VALUE_14_BIT[w] = w <= 8192 ? w : Math.round(8192 + 8192 * (w - 8192) / 8191);
var concave = /* @__PURE__ */ new Float32Array(16385);
var convex = /* @__PURE__ */ new Float32Array(16385);
concave[0] = 0;
concave[concave.length - 1] = 1;
convex[0] = 0;
convex[convex.length - 1] = 1;
for (let i = 1; i < MODULATOR_RESOLUTION; i++) {
  const x = Math.min(1, -400 / 960 * Math.log(i / (concave.length - 1)) / Math.LN10);
  convex[i] = 1 - x;
  concave[concave.length - 1 - i] = x;
}
var ModulatorCurve = class {
  constructor(type) {
    /**
    * The curve type, as written in the source enum.
    */
    __publicField(this, "type");
    /**
    * The precomputed output, one table per transform (0bPD: polarity, direction), indexed by the source value
    * (0 to 16,384).
    * @internal
    */
    __publicField(this, "tables", new Array());
    this.type = type;
  }
  /**
  * Gets the curve for a curve type. Built-in curves are shared.
  * A custom curve or an unknown type gives a curve that outputs 0 until a real curve is assigned.
  * @param type the curve type
  * @internal
  */
  static fromType(type) {
    const builtIn = BUILT_IN_CURVES[type];
    if (builtIn) return builtIn;
    let unresolved = UNRESOLVED_CURVES.get(type);
    if (!unresolved) {
      unresolved = new UnresolvedCurve(type);
      UNRESOLVED_CURVES.set(type, unresolved);
    }
    return unresolved;
  }
  /**
  * Checks if two curves give the same output.
  * @param other The curve to compare against.
  */
  isIdentical(other) {
    return other === this || other.type === this.type && this.type !== ModulatorCurveTypes.custom;
  }
  toString() {
    return Object.keys(ModulatorCurveTypes).find((k2) => ModulatorCurveTypes[k2] === this.type) ?? this.type.toString();
  }
  /**
  * Computes the tables. The built-in curves call this at the end of their constructor,
  * so it never runs while rendering. Custom curves have no tables.
  */
  buildTables() {
    for (let transform = 0; transform < 4; transform++) {
      const isBipolar = (transform & 2) !== 0;
      const isNegative = (transform & 1) !== 0;
      const table = /* @__PURE__ */ new Float32Array(16385);
      for (let v = 0; v <= MODULATOR_RESOLUTION; v++) {
        const value = v / MODULATOR_RESOLUTION;
        table[v] = this.evaluate(isNegative ? 1 - value : value, isBipolar);
      }
      this.tables[transform] = table;
    }
  }
};
var LinearCurve = class extends ModulatorCurve {
  constructor() {
    super(ModulatorCurveTypes.linear);
    this.buildTables();
  }
  evaluate(value, isBipolar) {
    return isBipolar ? value * 2 - 1 : value;
  }
};
var ConcaveCurve = class extends ModulatorCurve {
  constructor() {
    super(ModulatorCurveTypes.concave);
    this.buildTables();
  }
  evaluate(value, isBipolar) {
    if (isBipolar) {
      value = value * 2 - 1;
      if (value < 0) return -concave[Math.trunc(value * -16384)];
    }
    return concave[Math.trunc(value * MODULATOR_RESOLUTION)];
  }
};
var ConvexCurve = class extends ModulatorCurve {
  constructor() {
    super(ModulatorCurveTypes.convex);
    this.buildTables();
  }
  evaluate(value, isBipolar) {
    if (isBipolar) {
      value = value * 2 - 1;
      if (value < 0) return -convex[Math.trunc(value * -16384)];
    }
    return convex[Math.trunc(value * MODULATOR_RESOLUTION)];
  }
};
var SwitchCurve = class extends ModulatorCurve {
  constructor() {
    super(ModulatorCurveTypes.switch);
    this.buildTables();
  }
  evaluate(value, isBipolar) {
    value = value >= 0.5 ? 1 : 0;
    return isBipolar ? value * 2 - 1 : value;
  }
  buildTables() {
    for (let transform = 0; transform < 4; transform++) {
      const isBipolar = (transform & 2) !== 0;
      const isNegative = (transform & 1) !== 0;
      const table = /* @__PURE__ */ new Float32Array(16385);
      for (let v = 0; v <= MODULATOR_RESOLUTION; v++) {
        const on = v >= MODULATOR_RESOLUTION / 2 !== isNegative;
        table[v] = this.evaluate(on ? 1 : 0, isBipolar);
      }
      this.tables[transform] = table;
    }
  }
};
var UnresolvedCurve = class extends ModulatorCurve {
  constructor(type) {
    super(type);
    this.buildTables();
  }
  evaluate() {
    return 0;
  }
};
var BUILT_IN_CURVES = [
  new LinearCurve(),
  new ConcaveCurve(),
  new ConvexCurve(),
  new SwitchCurve()
];
var UNRESOLVED_CURVES = /* @__PURE__ */ new Map();
var START_SIZE = 33;
var packedForConstructor;
var POINTS_CACHE = /* @__PURE__ */ new WeakMap();
var CustomCurve = class CustomCurve2 extends ModulatorCurve {
  /**
  * Creates a new custom curve.
  * @param points The points, ordered by `x`. At least two and at most 65,535 are needed.
  * @param name The name of the curve.
  */
  constructor(points, name = "") {
    super(ModulatorCurveTypes.custom);
    /**
    * The name of the curve, up to 40 characters are written.
    */
    __publicField(this, "name");
    /**
    * The elements that use this curve, one entry for each modulator source using it.
    * The default modulators of a sound bank are listed as the bank.
    *
    * > **Note**
    * >
    * > Duplicate entries are allowed since one element can use the same curve multiple times.
    */
    __publicField(this, "linkedTo", new Array());
    __publicField(this, "data");
    this.name = name;
    if (packedForConstructor) {
      this.data = packedForConstructor;
      packedForConstructor = void 0;
    } else this.data = CustomCurve2.pack(points);
  }
  /**
  * The number of modulator sources using this curve.
  */
  get useCount() {
    return this.linkedTo.length;
  }
  /**
  * The curve points, ordered by `x`. They are frozen, use {@link setPoints} to change them.
  */
  get points() {
    let points = POINTS_CACHE.get(this);
    if (!points) {
      const count = this.pointCount;
      const list = new Array(count);
      for (let i = 0; i < count; i++) list[i] = Object.freeze({
        x: this.data[START_SIZE + i],
        y: this.data[START_SIZE + count + i]
      });
      points = Object.freeze(list);
      POINTS_CACHE.set(this, points);
    }
    return points;
  }
  /**
  * The number of points in the curve.
  * @privateRemarks
  * Unlike `points.length`, it does not build the points list.
  */
  get pointCount() {
    return this.data.length - START_SIZE >> 1;
  }
  /**
  * Reads a curve's points from its record in the CURV chunk, without making point objects.
  * @param data The chunk data, at the first point.
  * @param pointCount The number of points in the record.
  * @param name The name of the curve.
  * @returns The curve.
  * @throws Error if the points are invalid. The data's index is then left inside the record.
  * @internal
  */
  static read(data, pointCount, name) {
    const packed = new Uint16Array(START_SIZE + 2 * pointCount);
    for (let i = 0; i < pointCount; i++) {
      const x = readLittleEndianIndexed(data, 2);
      const y = readLittleEndianIndexed(data, 2);
      if (x > 16384 || y > 16384) throw new Error(`Custom curve point ${i} (${x}, ${y}) is out of range!`);
      packed[START_SIZE + i] = x;
      packed[START_SIZE + pointCount + i] = y;
    }
    CustomCurve2.finishPacked(packed);
    return CustomCurve2.fromPacked(packed, name);
  }
  /**
  * Copies a curve. The copy shares the packed points, since they are never changed in place.
  * @param curve The curve to copy.
  * @returns The copy, with the same name and points and no users.
  * @internal
  */
  static copyFrom(curve) {
    return CustomCurve2.fromPacked(curve.data, curve.name);
  }
  static fromPacked(data, name) {
    packedForConstructor = data;
    return new CustomCurve2([], name);
  }
  static pack(points) {
    if (points.length > 65535) throw new Error(`A custom curve can have at most 65535 points, got ${points.length}.`);
    const count = points.length;
    const data = new Uint16Array(START_SIZE + 2 * count);
    for (let i = 0; i < count; i++) {
      const { x, y } = points[i];
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > 16384 || y < 0 || y > 16384) throw new Error(`Custom curve point ${i} (${x}, ${y}) is out of range.`);
      data[START_SIZE + i] = x;
      data[START_SIZE + count + i] = y;
    }
    CustomCurve2.finishPacked(data);
    return data;
  }
  static finishPacked(data) {
    const count = data.length - START_SIZE >> 1;
    if (count < 2) throw new Error(`A custom curve needs at least 2 points, got ${count}.`);
    for (let i2 = 1; i2 < count; i2++) {
      const x = data[START_SIZE + i2];
      if (x < data[START_SIZE + i2 - 1]) throw new Error(`Custom curve point ${i2} goes back in x (${data[START_SIZE + i2 - 1]} to ${x}).`);
    }
    let i = -1;
    for (let c = 0; c < START_SIZE; c++) {
      const x = c * 512;
      while (i < count - 1 && data[START_SIZE + i + 1] <= x) i++;
      data[c] = i + 1;
    }
  }
  /**
  * Links the curve to an element that uses it.
  * @param user The element.
  * @internal
  */
  linkTo(user) {
    this.linkedTo.push(user);
  }
  /**
  * Unlinks the curve from an element.
  * @param user The element that no longer uses it.
  * @internal
  */
  unlinkFrom(user) {
    const index = this.linkedTo.indexOf(user);
    if (index === -1) {
      SpessaLog.warn(`Cannot unlink ${"soundBankInfo" in user ? "the default modulators" : user.name} from curve ${this.toString()}: not linked.`);
      return;
    }
    this.linkedTo.splice(index, 1);
  }
  /**
  * Replaces the points of the curve. Every modulator using this curve follows the change.
  * @param points The new points, ordered by `x`. At least two and at most 65,535 are needed.
  * @throws Error if the points are invalid. The curve is left unchanged then.
  */
  setPoints(points) {
    this.data = CustomCurve2.pack(points);
    POINTS_CACHE.delete(this);
  }
  /**
  * Checks if two curves have the same points.
  * @param other The curve to compare against.
  */
  isIdentical(other) {
    if (other === this) return true;
    if (!(other instanceof CustomCurve2)) return false;
    const a2 = this.data;
    const b = other.data;
    if (a2 === b) return true;
    if (a2.length !== b.length) return false;
    for (let i = START_SIZE; i < a2.length; i++) if (a2[i] !== b[i]) return false;
    return true;
  }
  /**
  * Gets the curve's `y` for a source value.
  * At a vertical step, the last point with that `x` wins.
  * @param x The source value, 0 to 16,384.
  * @returns The interpolated `y`, 0 to 16,384.
  * @internal
  */
  getY(x) {
    const data = this.data;
    const count = data.length - START_SIZE >> 1;
    const last = count - 1;
    const ys = START_SIZE + count;
    const bucket = x >> 9;
    let i = data[bucket] - 1;
    let high = bucket < 32 ? data[bucket + 1] - 1 : last;
    while (i < high) {
      const middle = i + high + 1 >> 1;
      if (data[START_SIZE + middle] <= x) i = middle;
      else high = middle - 1;
    }
    if (i < 0) return data[ys];
    if (i === last) return data[ys + last];
    const ax = data[START_SIZE + i];
    const ay = data[ys + i];
    return ay + (data[ys + i + 1] - ay) * (x - ax) / (data[START_SIZE + i + 1] - ax);
  }
  /**
  * Gets the output of a source using this curve.
  * @param raw The source value, 0 to 16,384.
  * @param isBipolar If the source is bipolar.
  * @param isNegative If the source direction is negative.
  * @returns The output, 0 to 1, or -1 to 1 when bipolar.
  * @internal
  */
  getValue(raw, isBipolar, isNegative) {
    const x = isNegative ? 16384 - raw : raw;
    const y = this.getY(x);
    return Math.fround(isBipolar ? (y - 8192) / 8192 : y / 16384);
  }
  toString() {
    return this.name || `Custom curve (${this.pointCount} points)`;
  }
  /**
  * Writes the curve's record of the CURV chunk: the name, the point count and the points.
  * @param data The array to write to.
  * @internal
  */
  write(data) {
    const count = this.pointCount;
    writeBinaryStringIndexed(data, this.name, 40);
    writeWord(data, count);
    for (let i = 0; i < count; i++) {
      writeWord(data, this.data[START_SIZE + i]);
      writeWord(data, this.data[START_SIZE + count + i]);
    }
  }
  evaluate(value, isBipolar) {
    return this.getValue(Math.round(value * 16384), isBipolar, false);
  }
};
var ModulatorSource = class ModulatorSource2 {
  /**
  * Creates a new modulator source.
  * @param index The controller or MIDI CC number, see `isCC`.
  * @param curve How the minimum value approaches the maximum value: a curve type or a curve, such as a {@link CustomCurve}.
  * @param isCC If the index is a MIDI CC instead of a general controller.
  * @param isBipolar If the source is bipolar (-1 to 1) instead of unipolar (0 to 1).
  * @param isNegative If the direction of the source is flipped.
  */
  constructor(index = ModulatorControllerSources.noController, curve = ModulatorCurveTypes.linear, isCC = false, isBipolar = false, isNegative = false) {
    /**
    * If this field is set to false, the controller should be mapped with a minimum value of 0 and a maximum value of 1. This is also
    * called Unipolar. Thus, it behaves similar to the Modulation Wheel controller of the MIDI specification.
    *
    * If this field is set to true, the controller should be mapped with a minimum value of -1 and a maximum value of 1. This is also
    * called Bipolar. Thus, it behaves similar to the Pitch Wheel controller of the MIDI specification.
    */
    __publicField(this, "isBipolar");
    /**
    * If this field is set true, the direction of the controller should be from the maximum value to the minimum value. So, for
    * example, if the controller source is Key Number, then a Key Number value of 0 corresponds to the maximum possible
    * controller output, and the Key Number value of 127 corresponds to the minimum possible controller output.
    */
    __publicField(this, "isNegative");
    /**
    * The index of the source.
    * It can point to one of the MIDI controllers or one of the predefined sources, depending on the 'isCC' flag.
    */
    __publicField(this, "index");
    /**
    * If this field is set to true, the MIDI Controller Palette is selected. The ‘index’ field value corresponds to one of the 128
    * MIDI Continuous Controller messages as defined in the MIDI specification.
    */
    __publicField(this, "isCC");
    /**
    * The element whose modulator uses this source, while the modulator is in a zone or in the default modulators.
    * Setting a {@link CustomCurve} then links it to that element.
    * @internal
    */
    __publicField(this, "user");
    __publicField(this, "storedCurve");
    this.isBipolar = isBipolar;
    this.isNegative = isNegative;
    this.index = index;
    this.isCC = isCC;
    this.storedCurve = typeof curve === "number" ? ModulatorCurve.fromType(curve) : curve;
  }
  /**
  * The curve, which specifies how the minimum value approaches the maximum value.
  * A {@link CustomCurve} is SFe only. The direction reverses the source value (16384 - x) before the curve.
  *
  * > **Note**
  * >
  * > When the modulator belongs to a zone or the default modulators, setting a {@link CustomCurve} links it
  * > to that element, like a zone's sample. The curve should be in the sound bank's
  * > {@link BasicSoundBank.customCurves}.
  */
  get curve() {
    return this.storedCurve;
  }
  set curve(curve) {
    const user = this.user;
    if (user) {
      if (this.storedCurve instanceof CustomCurve) this.storedCurve.unlinkFrom(user);
      if (curve instanceof CustomCurve) curve.linkTo(user);
    }
    this.storedCurve = curve;
  }
  /**
  * The curve type. Setting it selects that built-in curve.
  * A custom type without a {@link CustomCurve} outputs 0.
  */
  get curveType() {
    return this.curve.type;
  }
  set curveType(type) {
    this.curve = ModulatorCurve.fromType(type);
  }
  get sourceName() {
    return this.isCC ? Object.keys(MIDIControllers).find((k2) => MIDIControllers[k2] === this.index) ?? this.index.toString() : Object.keys(ModulatorControllerSources).find((k2) => ModulatorControllerSources[k2] === this.index) ?? this.index.toString();
  }
  /**
  * @internal
  * @param sourceEnum
  */
  static fromSourceEnum(sourceEnum) {
    const isBipolar = bitMaskToBool(sourceEnum, 9);
    const isNegative = bitMaskToBool(sourceEnum, 8);
    const isCC = bitMaskToBool(sourceEnum, 7);
    const index = sourceEnum & 127;
    const curveType = sourceEnum >> 10 & 63;
    return new ModulatorSource2(index, curveType, isCC, isBipolar, isNegative);
  }
  /**
  * Copies a modulator source, with the same curve.
  * A source belongs to one modulator, so use a copy to build another modulator from an existing one's source.
  *
  * > **Note**
  * >
  * > The custom curves of {@link SPESSASYNTH_DEFAULT_MODULATORS} are shared by every bank and can't be linked,
  * > so a copy of such a source gets a new copy of the curve. Add it to the sound bank's
  * > {@link BasicSoundBank.customCurves} like any other curve.
  *
  * @param source The source to copy from.
  * @returns the copied source.
  */
  static copyFrom(source) {
    const curve = source.curve;
    return new ModulatorSource2(source.index, curve instanceof CustomCurve && Object.isFrozen(curve) ? CustomCurve.copyFrom(curve) : curve, source.isCC, source.isBipolar, source.isNegative);
  }
  toString() {
    return `${this.sourceName} ${this.curve.toString()} ${this.isBipolar ? "bipolar" : "unipolar"} ${this.isNegative ? "negative" : "positive"}`;
  }
  /**
  * @internal
  */
  toSourceEnum() {
    return this.curveType << 10 | toNumericBool(this.isBipolar) << 9 | toNumericBool(this.isNegative) << 8 | toNumericBool(this.isCC) << 7 | this.index;
  }
  /**
  * Checks if the source is identical to another source, per SF2 definition.
  * @param source The source to compare against.
  */
  isIdentical(source) {
    return this.index === source.index && this.isNegative === source.isNegative && this.isCC === source.isCC && this.isBipolar === source.isBipolar && this.curve.isIdentical(source.curve);
  }
  /**
  * Checks if the source is a given MIDI Controller.
  * @param controller The controller to check.
  */
  isController(controller) {
    return this.isCC && this.index === controller;
  }
  /**
  * Gets the current value from this source.
  * @param channel the MIDI channel to compute for.
  * @param pitchWheel the pitch wheel value, as channel determines if it's a per-note or a global value.
  * @param voice The voice to get the data for.
  * @internal
  */
  getValue(channel, pitchWheel, voice) {
    let x;
    if (this.isCC) x = SOURCE_VALUE_7_BIT[channel.midiControllers[this.index] >> 7];
    else switch (this.index) {
      default:
        x = 16384;
        break;
      case ModulatorControllerSources.noteOnVelocity:
        x = SOURCE_VALUE_7_BIT[voice.velocity];
        break;
      case ModulatorControllerSources.noteOnKeyNum:
        x = SOURCE_VALUE_7_BIT[voice.targetKey];
        break;
      case ModulatorControllerSources.polyPressure:
        x = SOURCE_VALUE_7_BIT[channel.polyPressures[voice.midiNote]];
        break;
      case ModulatorControllerSources.channelPressure:
        x = SOURCE_VALUE_7_BIT[channel.midiParameters.pressure];
        break;
      case ModulatorControllerSources.pitchWheel:
        x = SOURCE_VALUE_14_BIT[pitchWheel];
        break;
      case ModulatorControllerSources.pitchWheelRange:
        x = SOURCE_VALUE_14_BIT[Math.min(16383, Math.floor(channel.midiParameters.pitchWheelRange * 128))];
        break;
      case ModulatorControllerSources.modulationDepthRange:
        x = SOURCE_VALUE_14_BIT[Math.min(16383, Math.round(channel.midiParameters.modulationDepth * 1.28) * 8)];
    }
    const curve = this.storedCurve;
    if (curve instanceof CustomCurve) return curve.getValue(x, this.isBipolar, this.isNegative);
    return curve.tables[(this.isBipolar ? 2 : 0) | (this.isNegative ? 1 : 0)][x];
  }
};
var MODULATOR_EXTENDED_FLAG = 32768;
function getModSourceEnum(curveType, isBipolar, isNegative, isCC, index) {
  return new ModulatorSource(index, curveType, isCC, isBipolar, isNegative).toSourceEnum();
}
var DEFAULT_RESONANT_MOD_SOURCE = getModSourceEnum(ModulatorCurveTypes.linear, true, false, true, MIDIControllers.filterResonance);
var DEFAULT_RESONANT_MOD_AMOUNT_SOURCE = getModSourceEnum(ModulatorCurveTypes.switch, false, false, true, MIDIControllers.filterResonance);
var Modulator = class Modulator2 {
  /**
  * Creates a new modulator.
  * @param primarySource An optional primary source.
  * @param secondarySource An optional secondary source.
  * @param destination An optional destination can be set here.
  * @param amount An optional amount.
  * @param transformType An optional transform type.
  */
  constructor(primarySource = new ModulatorSource(), secondarySource = new ModulatorSource(), destination = GeneratorTypes.invalid, amount = 0, transformType = 0) {
    /**
    * The destination generator for this modulator.
    * This is the target parameter that will be changed.
    */
    __publicField(this, "destination");
    /**
    * The transform amount for this modulator.
    * This is the multiplier of the transformation.
    */
    __publicField(this, "transformAmount", 0);
    /**
    * The transform type for this modulator.
    * Usually no operation is performed.
    */
    __publicField(this, "transformType", 0);
    /**
    * The primary source of this modulator.
    */
    __publicField(this, "primarySource");
    /**
    * The secondary source of this modulator.
    */
    __publicField(this, "secondarySource");
    this.primarySource = primarySource;
    this.secondarySource = secondarySource;
    this.destination = destination;
    this.transformAmount = amount;
    this.transformType = transformType;
  }
  /**
  * If any of the sources uses a custom curve (SFe only).
  * @internal
  */
  get usesCustomCurve() {
    return this.primarySource.curveType === ModulatorCurveTypes.custom || this.secondarySource.curveType === ModulatorCurveTypes.custom;
  }
  /**
  * If a source uses a custom curve but has none set. Such a modulator is not written.
  * @internal
  */
  get isMissingCurve() {
    return this.primarySource.curveType === ModulatorCurveTypes.custom && !(this.primarySource.curve instanceof CustomCurve) || this.secondarySource.curveType === ModulatorCurveTypes.custom && !(this.secondarySource.curve instanceof CustomCurve);
  }
  get destinationName() {
    return Object.keys(GeneratorTypes).find((k2) => GeneratorTypes[k2] === this.destination);
  }
  /**
  * Checks if the pair of modulators is identical (in SF2 terms)
  * @param mod1 Modulator 1 to compare.
  * @param mod2 Modulator 2 to compare.
  * @param checkAmount If the amount should be checked too. SF2 specification compares everything except amount.
  * @returns True if the two modulators are identical.
  */
  static isIdentical(mod1, mod2, checkAmount = false) {
    return mod1.primarySource.isIdentical(mod2.primarySource) && mod1.secondarySource.isIdentical(mod2.secondarySource) && mod1.destination === mod2.destination && mod1.transformType === mod2.transformType && (!checkAmount || mod1.transformAmount === mod2.transformAmount);
  }
  /**
  * Of identical modulators in one list, only the last one applies and the earlier ones are ignored
  * (SF2 section 7.4, SFe 4.0, sections 7.3 and 7.4). Identity is the one of {@link isIdentical}.
  * @param list The modulators of one zone or of the default list.
  * @returns The list without the superseded modulators, in their original order.
  * @internal
  */
  static getLatestOnly(list) {
    return list.filter((m, i) => !list.some((later, j) => j > i && Modulator2.isIdentical(m, later)));
  }
  /**
  * Copies a modulator.
  * @param mod The modulator to copy.
  * @returns The copied modulator.
  */
  static copyFrom(mod) {
    return new Modulator2(ModulatorSource.copyFrom(mod.primarySource), ModulatorSource.copyFrom(mod.secondarySource), mod.destination, mod.transformAmount, mod.transformType);
  }
  /**
  * Throws if any of the modulators can't be added to a zone or to the default modulators:
  * one that already belongs somewhere, or the same modulator twice.
  * Called before a list changes, so a failed call leaves it as it was.
  * @param modulators The modulators about to be added.
  * @param kept Modulators that stay in the list being changed, which may be among them.
  * @internal
  */
  static checkAddable(modulators, kept = []) {
    const seen = /* @__PURE__ */ new Set();
    for (const m of modulators) {
      if (Object.isFrozen(m)) throw new Error("The standard default modulators are for comparing only. Add copies of them instead, and the custom curves of the copies to the sound bank.");
      if (seen.has(m) || !kept.includes(m) && (m.primarySource.user || m.secondarySource.user)) throw new Error(ALREADY_LINKED);
      seen.add(m);
    }
  }
  /**
  * Links the custom curves of both sources to the element that holds this modulator.
  * @param user The instrument, preset or sound bank (default modulators).
  * @internal
  */
  linkCurves(user) {
    if (this.primarySource.user || this.secondarySource.user) throw new Error(ALREADY_LINKED);
    for (const source of [this.primarySource, this.secondarySource]) {
      source.user = user;
      if (source.curve instanceof CustomCurve) source.curve.linkTo(user);
    }
  }
  /**
  * Unlinks the custom curves of both sources, when the modulator leaves its zone or list.
  * @internal
  */
  unlinkCurves() {
    for (const source of [this.primarySource, this.secondarySource]) {
      const user = source.user;
      if (!user) continue;
      if (source.curve instanceof CustomCurve) source.curve.unlinkFrom(user);
      source.user = void 0;
    }
  }
  toString() {
    return `Source: ${this.primarySource.toString()}
Secondary source: ${this.secondarySource.toString()}
to: ${this.destinationName}
amount: ${this.transformAmount}` + (this.transformType === 2 ? "absolute value" : "");
  }
  /**
  * @internal
  * @param modData
  * @param indexes
  * @param sfe If this is an SFe file, where a modulator that uses a custom curve has the extended flag.
  */
  write(modData, indexes, sfe = false) {
    writeWord(modData, this.primarySource.toSourceEnum());
    writeWord(modData, this.destination);
    writeWord(modData, this.transformAmount);
    writeWord(modData, this.secondarySource.toSourceEnum());
    writeWord(modData, sfe && this.usesCustomCurve ? this.transformType | MODULATOR_EXTENDED_FLAG : this.transformType);
    if (!indexes) return;
    indexes.mod++;
  }
  /**
  * Writes the SFe extended record of this modulator.
  * @param data the output
  * @param curveIndex returns the index of a curve in the CURV chunk
  * @internal
  */
  writeExtended(data, curveIndex) {
    const p = this.primarySource;
    const s = this.secondarySource;
    writeDword(data, p.curveType === ModulatorCurveTypes.custom ? curveIndex(p.curve) : 0);
    writeDword(data, s.curveType === ModulatorCurveTypes.custom ? curveIndex(s.curve) : 0);
    writeDword(data, 0);
    writeDword(data, 0);
  }
  /**
  * Sums transform and create a NEW modulator
  * @param modulator the modulator to sum with
  * @returns the new modulator
  * @internal
  */
  sumTransform(modulator) {
    const m = Modulator2.copyFrom(this);
    m.transformAmount += modulator.transformAmount;
    return m;
  }
};
var GENERAL_SOURCES = /* @__PURE__ */ new Set([
  ModulatorControllerSources.noController,
  ModulatorControllerSources.noteOnVelocity,
  ModulatorControllerSources.noteOnKeyNum,
  ModulatorControllerSources.polyPressure,
  ModulatorControllerSources.channelPressure,
  ModulatorControllerSources.pitchWheel,
  ModulatorControllerSources.pitchWheelRange,
  ModulatorControllerSources.modulationDepthRange
]);
var isIllegalSource = (source) => source.isCC ? source.index === 0 || source.index === 6 || source.index === 32 || source.index === 38 || source.index >= 98 && source.index <= 101 || source.index >= 120 : !GENERAL_SOURCES.has(source.index);
var DecodedModulator = class extends Modulator {
  /**
  * Reads an SF2 modulator
  * @param sourceEnum SF2 source enum
  * @param secondarySourceEnum SF2 secondary source enum
  * @param destination destination
  * @param amount amount
  * @param transformType transform type
  */
  constructor(sourceEnum, secondarySourceEnum, destination, amount, transformType) {
    super(ModulatorSource.fromSourceEnum(sourceEnum), ModulatorSource.fromSourceEnum(secondarySourceEnum), destination, amount, transformType);
    if (this.destination > MAX_GENERATOR || isIllegalSource(this.primarySource) || isIllegalSource(this.secondarySource)) this.destination = GeneratorTypes.invalid;
  }
};
var defaultSoundFont2Modulators = [
  new DecodedModulator(getModSourceEnum(ModulatorCurveTypes.concave, false, true, false, ModulatorControllerSources.noteOnVelocity), 0, GeneratorTypes.initialAttenuation, 960, 0),
  new DecodedModulator(129, ModulatorControllerSources.modulationDepthRange, GeneratorTypes.vibLfoToPitch, 1600, 0),
  new DecodedModulator(getModSourceEnum(ModulatorCurveTypes.concave, false, true, true, MIDIControllers.mainVolume), 0, GeneratorTypes.initialAttenuation, 960, 0),
  new DecodedModulator(526, 16, GeneratorTypes.fineTune, 12700, 0),
  new DecodedModulator(650, 0, GeneratorTypes.pan, 500, 0),
  new DecodedModulator(getModSourceEnum(ModulatorCurveTypes.concave, false, true, true, MIDIControllers.expression), 0, GeneratorTypes.initialAttenuation, 960, 0),
  new DecodedModulator(219, 0, GeneratorTypes.reverbEffectsSend, 1e3, 0),
  new DecodedModulator(221, 0, GeneratorTypes.chorusEffectsSend, 1e3, 0)
];
var getCurve = (name, points) => new CustomCurve(points.map(([cc, y]) => ({
  x: SOURCE_VALUE_7_BIT[cc],
  y
})), name);
var ATTACK_TIME_CURVE = getCurve("Attack time", [
  [0, 0],
  [64, 8192],
  [69, 8192],
  [70, 8260],
  [72, 8453],
  [74, 8661],
  [77, 8988],
  [81, 9444],
  [87, 10149],
  [95, 11112],
  [105, 12337],
  [119, 14075],
  [127, 15074]
]);
var DECAY_RELEASE_TIME_CURVE = getCurve("Decay and release time", [
  [0, 0],
  [64, 8192],
  [65, 8263],
  [66, 8290],
  [67, 8297],
  [110, 8297],
  [111, 8309],
  [113, 8387],
  [114, 8434],
  [115, 8488],
  [116, 8548],
  [117, 8618],
  [118, 8697],
  [119, 8789],
  [120, 8896],
  [121, 9023],
  [122, 9176],
  [123, 9363],
  [124, 9601],
  [125, 9919],
  [126, 10384],
  [127, 11205]
]);
var envelopeTime = (cc, curve, destination) => new Modulator(new ModulatorSource(cc, curve, true, true), new ModulatorSource(), destination, 9600);
var defaultSpessaSynthModulators = [
  envelopeTime(MIDIControllers.attackTime, ATTACK_TIME_CURVE, GeneratorTypes.attackVolEnv),
  envelopeTime(MIDIControllers.decayTime, DECAY_RELEASE_TIME_CURVE, GeneratorTypes.decayVolEnv),
  envelopeTime(MIDIControllers.releaseTime, DECAY_RELEASE_TIME_CURVE, GeneratorTypes.releaseVolEnv),
  new DecodedModulator(getModSourceEnum(ModulatorCurveTypes.linear, true, false, true, MIDIControllers.brightness), 0, GeneratorTypes.initialFilterFc, 4800, 0),
  new DecodedModulator(DEFAULT_RESONANT_MOD_SOURCE, DEFAULT_RESONANT_MOD_AMOUNT_SOURCE, GeneratorTypes.filterQOffset, 250, 0),
  new DecodedModulator(getModSourceEnum(ModulatorCurveTypes.switch, false, false, true, MIDIControllers.softPedal), 0, GeneratorTypes.initialFilterFc, -1200, 0),
  new DecodedModulator(222, 0, GeneratorTypes.variationEffectsSend, 1e3, 0)
];
var ALREADY_LINKED = "This modulator already belongs to a zone or to the default modulators. Add a copy instead.";
var SPESSASYNTH_DEFAULT_MODULATORS = Object.freeze([...defaultSoundFont2Modulators, ...defaultSpessaSynthModulators]);
for (const m of SPESSASYNTH_DEFAULT_MODULATORS) {
  Object.freeze(m.primarySource.curve);
  Object.freeze(m.secondarySource.curve);
  Object.freeze(m.primarySource);
  Object.freeze(m.secondarySource);
  Object.freeze(m);
}
function copyWithOwnCurves(modulators) {
  const curves = /* @__PURE__ */ new Map();
  const copySource = (source) => {
    const curve = source.curve;
    if (!(curve instanceof CustomCurve)) return ModulatorSource.copyFrom(source);
    let own = curves.get(curve);
    if (!own) {
      own = CustomCurve.copyFrom(curve);
      curves.set(curve, own);
    }
    return new ModulatorSource(source.index, own, source.isCC, source.isBipolar, source.isNegative);
  };
  return {
    modulators: modulators.map((m) => new Modulator(copySource(m.primarySource), copySource(m.secondarySource), m.destination, m.transformAmount, m.transformType)),
    curves: [...curves.values()]
  };
}
function copyDefaultModulators() {
  return copyWithOwnCurves(SPESSASYNTH_DEFAULT_MODULATORS);
}
var Generator = class {
  /**
  * Constructs a new generator
  * @param type generator type
  * @param value generator value
  * @param validate if the limits should be validated and clamped.
  */
  constructor(type, value, validate = true) {
    /**
    * The generator's SF2 type.
    */
    __publicField(this, "type");
    /**
    * The generator's 16-bit value.
    */
    __publicField(this, "value", 0);
    this.type = type;
    if (value === void 0) throw new Error("No value provided.");
    this.value = Math.round(value);
    if (validate) {
      const lim = GeneratorLimits[type];
      if (lim !== void 0) this.value = Math.max(lim.min, Math.min(lim.max, this.value));
    }
  }
  /**
  * @internal
  */
  write(genData) {
    writeWord(genData, this.type);
    writeWord(genData, this.value);
  }
  toString() {
    return `${Object.keys(GeneratorTypes).find((k2) => GeneratorTypes[k2] === this.type)}: ${this.value}`;
  }
};
var BasicZone = class {
  constructor() {
    /**
    * The zone's velocity range.
    * min -1 means that it is a default value.
    */
    __publicField(this, "velRange", {
      min: -1,
      max: 127
    });
    /**
    * The zone's key range.
    * min -1 means that it is a default value.
    */
    __publicField(this, "keyRange", {
      min: -1,
      max: 127
    });
    /**
    * The zone's generators.
    */
    __publicField(this, "generators", []);
    __publicField(this, "storedModulators", new Array());
    /**
    * The element the custom curves of this zone's modulators are linked to.
    * Unset for zones created without linking.
    */
    __publicField(this, "curveUser");
  }
  /**
  * The zone's modulators. Use {@link addModulators}, {@link deleteModulator} and {@link setModulators}
  * to change them, so the custom curves they use stay linked.
  *
  * > **Note**
  * >
  * > A modulator object belongs to one zone (or to the default modulators) only.
  * > Adding it to another one throws, add a copy ({@link Modulator.copyFrom}) instead.
  *
  * > **Note**
  * >
  * > A bank loaded from SF2 or DLS has modulators that are not in the file:
  * > every CC 71 to resonance modulator gets a CC 71 to gain twin, and SF2 reverb and chorus send amounts
  * > are scaled. Writing SF2 or DLS undoes both. The written file may differ from the loaded one by a rounded value,
  * > see the SF2 round trip in the [SFe specification](https://spessasus.github.io/spessasynth_sfe/spec.html#91-conversion-to-soundfont-2).
  */
  get modulators() {
    return this.storedModulators;
  }
  /**
  * True if this zone has a key range explicitly set.
  */
  get hasKeyRange() {
    return this.keyRange.min !== -1;
  }
  /**
  * True if this zone has a velocity range explicitly set.
  */
  get hasVelRange() {
    return this.velRange.min !== -1;
  }
  /**
  * The current tuning in cents, taking in both coarse and fine generators.
  * Setting this value updates both generators accordingly.
  */
  get fineTuning() {
    const currentCoarse = this.getGenerator(GeneratorTypes.coarseTune, 0);
    const currentFine = this.getGenerator(GeneratorTypes.fineTune, 0);
    return currentCoarse * 100 + currentFine;
  }
  /**
  * The current tuning in cents, taking in both coarse and fine generators.
  * Setting this value updates both generators accordingly.
  */
  set fineTuning(tuningCents) {
    const coarse = Math.trunc(tuningCents / 100);
    const fine = tuningCents % 100;
    this.setGenerator(GeneratorTypes.coarseTune, coarse);
    this.setGenerator(GeneratorTypes.fineTune, fine);
  }
  /**
  * Adds to a given generator, or its default value.
  * @param type The generator type.
  * @param value The value to add.
  * @param validate If the value should be clamped to allowed limits.
  */
  addToGenerator(type, value, validate = true) {
    const genValue = this.getGenerator(type, GeneratorLimits[type].def);
    this.setGenerator(type, value + genValue, validate);
  }
  /**
  * Sets a generator to a given value, overwriting existing one if present.
  * @param type The generator type.
  * @param value The value to set. Set to `null` to remove this generator (set as "unset").
  * @param validate If the value should be clamped to allowed limits.
  */
  setGenerator(type, value, validate = true) {
    switch (type) {
      case GeneratorTypes.sampleID:
      case GeneratorTypes.sampleIDMSB:
        throw new Error("Use setSample()");
      case GeneratorTypes.instrument:
      case GeneratorTypes.instrumentMSB:
        throw new Error("Use setInstrument()");
      case GeneratorTypes.velRange:
      case GeneratorTypes.keyRange:
        throw new Error("Set the range manually");
    }
    if (value === null) {
      this.generators = this.generators.filter((g) => g.type !== type);
      return;
    }
    const index = this.generators.findIndex((g) => g.type === type);
    if (index === -1) this.addGenerators(new Generator(type, value, validate));
    else this.generators[index] = new Generator(type, value, validate);
  }
  /**
  * Adds generators to the zone. Performs a sanity check to only add value generators, not ranges or indexes.
  * @param generators The generators to add.
  * @internal
  */
  addGenerators(...generators) {
    for (const g of generators) switch (g.type) {
      default:
        this.generators.push(g);
        break;
      case GeneratorTypes.invalid:
      case GeneratorTypes.sampleID:
      case GeneratorTypes.instrument:
      case GeneratorTypes.sampleIDMSB:
      case GeneratorTypes.instrumentMSB:
        break;
      case GeneratorTypes.velRange:
        this.velRange.min = g.value & 127;
        this.velRange.max = g.value >> 8 & 127;
        break;
      case GeneratorTypes.keyRange:
        this.keyRange.min = g.value & 127;
        this.keyRange.max = g.value >> 8 & 127;
    }
  }
  /**
  * Adds modulators to the zone and links the custom curves they use.
  * @param modulators The modulators to add. A modulator can only be in one zone, add a copy to use it again.
  */
  addModulators(...modulators) {
    Modulator.checkAddable(modulators);
    if (this.curveUser) for (const m of modulators) m.linkCurves(this.curveUser);
    this.storedModulators.push(...modulators);
  }
  /**
  * Deletes a modulator from the zone and unlinks the custom curves it uses.
  * @param modulator The modulator to delete.
  * @returns True if the modulator was in this zone.
  */
  deleteModulator(modulator) {
    const index = this.storedModulators.indexOf(modulator);
    if (index === -1) return false;
    modulator.unlinkCurves();
    this.storedModulators.splice(index, 1);
    return true;
  }
  /**
  * Replaces all modulators of the zone.
  * @param modulators The new modulators.
  */
  setModulators(modulators) {
    Modulator.checkAddable(modulators, this.storedModulators);
    for (const m of this.storedModulators) m.unlinkCurves();
    this.storedModulators = [];
    this.addModulators(...modulators);
  }
  /**
  * Sets the element the custom curves of this zone's modulators link to, and links them.
  * @param user The instrument or preset this zone belongs to.
  * @internal
  */
  setCurveUser(user) {
    this.curveUser = user;
    this.linkCurves();
  }
  /**
  * Unlinks the custom curves of the modulators, when the zone or its element is deleted.
  * The modulators stay in the zone.
  * @internal
  */
  unlinkCurves() {
    for (const m of this.storedModulators) m.unlinkCurves();
  }
  /**
  * Links the custom curves of the modulators back, the inverse of {@link unlinkCurves}.
  * @internal
  */
  linkCurves() {
    const user = this.curveUser;
    if (!user) return;
    for (const m of this.storedModulators) if (!m.primarySource.user && !m.secondarySource.user) m.linkCurves(user);
  }
  /**
  * Gets a generator value.
  * @param generatorType The generator type.
  * @param notFoundValue If the generator is not found, this value is returned.
  * A default value can be passed here, or `null` for example,
  * to check if the generator is set.
  * @returns The generator value or the provided fallback value.
  */
  getGenerator(generatorType, notFoundValue) {
    return this.generators.find((g) => g.type === generatorType)?.value ?? notFoundValue;
  }
  /**
  * Copies the parameters from another zone.
  * @param zone The zone to copy from.
  */
  copyFrom(zone) {
    this.generators = zone.generators.map((g) => new Generator(g.type, g.value, false));
    this.setModulators(zone.modulators.map(Modulator.copyFrom.bind(Modulator)));
    this.velRange = { ...zone.velRange };
    this.keyRange = { ...zone.keyRange };
  }
  /**
  * Filters the generators and prepends the range generators.
  * @internal
  */
  getWriteGenerators(bank) {
    const generators = this.generators.filter((g) => g.type !== GeneratorTypes.sampleID && g.type !== GeneratorTypes.instrument && g.type !== GeneratorTypes.keyRange && g.type !== GeneratorTypes.velRange);
    if (!bank) throw new Error("No bank provided! ");
    if (this.hasVelRange) generators.unshift(new Generator(GeneratorTypes.velRange, this.velRange.max << 8 | Math.max(this.velRange.min, 0), false));
    if (this.hasKeyRange) generators.unshift(new Generator(GeneratorTypes.keyRange, this.keyRange.max << 8 | Math.max(this.keyRange.min, 0), false));
    return generators;
  }
};
var BasicLinkedZone = class extends BasicZone {
  /**
  * Creates a new zone and links the child to the parent.
  * @param parent The element this zone belongs to.
  * @param child The element this zone uses.
  * @param link If the child should be linked to the parent.
  */
  constructor(parent, child2, link) {
    super();
    /**
    * The element this zone belongs to.
    */
    __publicField(this, "parent");
    /**
    * The element this zone uses.
    */
    __publicField(this, "child");
    /**
    * If this zone counts as a use of its child.
    * Zones created without linking never change the child's links.
    */
    __publicField(this, "linked");
    this.parent = parent;
    this.child = child2;
    this.linked = link;
    this.linkChild();
    if (link) this.setCurveUser(parent);
  }
  /**
  * Links the child to the parent, unless this zone was created without linking.
  * Use it to put a zone back after {@link unlinkChild}, for example when undoing a zone deletion.
  */
  linkChild() {
    if (this.linked) this.child.linkTo(this.parent);
  }
  /**
  * Unlinks the child from the parent, unless this zone was created without linking.
  */
  unlinkChild() {
    if (this.linked) this.child.unlinkFrom(this.parent);
  }
  /**
  * @internal
  * @param bank
  */
  getWriteGenerators(bank) {
    const gens = super.getWriteGenerators(bank);
    const childID = this.getChildList(bank).indexOf(this.child);
    if (childID === -1) throw new Error(`${this.child.name} does not exist in ${bank.soundBankInfo.name}! Cannot write the zone.`);
    if (childID > 65535) gens.push(new Generator(this.childMSBGenerator, childID >>> 16, false));
    gens.push(new Generator(this.childGenerator, childID & 65535, false));
    return gens;
  }
  /**
  * Replaces the child, moving the link from the previous one to the new one.
  * @param child The new child.
  */
  setChild(child2) {
    this.unlinkChild();
    this.child = child2;
    this.linkChild();
  }
};
var BasicInstrumentZone = class extends BasicLinkedZone {
  /**
  * Creates a new instrument zone.
  * @param instrument The parent instrument.
  * @param sample The sample to use in this zone.
  * @param link If the sample should be linked to the instrument.
  * @internal
  */
  constructor(instrument, sample, link = true) {
    super(instrument, sample, link);
    /**
    * For tracking on the individual zone level, since multiple presets can refer to the same instrument.
    * @internal
    */
    __publicField(this, "useCount");
    __publicField(this, "childGenerator", GeneratorTypes.sampleID);
    __publicField(this, "childMSBGenerator", GeneratorTypes.sampleIDMSB);
    this.useCount = instrument.useCount;
  }
  /**
  * The instrument this zone belongs to.
  */
  get parentInstrument() {
    return this.parent;
  }
  /**
  * The sample associated with this zone.
  */
  get sample() {
    return this.child;
  }
  /**
  * Sets a sample for this zone, unlinking the previous one from it.
  * @param sample The sample to set.
  */
  set sample(sample) {
    this.setChild(sample);
  }
  getChildList(bank) {
    return bank.samples;
  }
};
var BasicPresetZone = class extends BasicLinkedZone {
  /**
  * Creates a new preset zone.
  * @param preset the preset this zone belongs to.
  * @param instrument the instrument to use in this zone.
  * @param link if the instrument should be linked to the preset.
  * @internal
  */
  constructor(preset, instrument, link = true) {
    super(preset, instrument, link);
    __publicField(this, "childGenerator", GeneratorTypes.instrument);
    __publicField(this, "childMSBGenerator", GeneratorTypes.instrumentMSB);
  }
  /**
  * The preset this zone belongs to.
  */
  get parentPreset() {
    return this.parent;
  }
  /**
  * The instrument associated with this zone.
  */
  get instrument() {
    return this.child;
  }
  /**
  * Sets an instrument for this zone, unlinking the previous one from it.
  * @param instrument The instrument to set.
  */
  set instrument(instrument) {
    this.setChild(instrument);
  }
  getChildList(bank) {
    return bank.instruments;
  }
};
var SF2_SEND_SCALE = 5;
var SF2_ATTENUATION_SCALE = 0.4;
var resonanceTwin = () => new DecodedModulator(DEFAULT_RESONANT_MOD_SOURCE, DEFAULT_RESONANT_MOD_AMOUNT_SOURCE, GeneratorTypes.filterQOffset, 0, 0);
function hasResonanceModulator(modulators) {
  return modulators.some((m) => !isIgnoredModulator(m) && m.destination === GeneratorTypes.initialFilterQ && m.primarySource.isController(MIDIControllers.filterResonance) && m.primarySource.curveType <= ModulatorCurveTypes.switch && m.secondarySource.curveType <= ModulatorCurveTypes.switch);
}
function isEnvelopeTime(s) {
  return s.isController(MIDIControllers.attackTime) || s.isController(MIDIControllers.decayTime) || s.isController(MIDIControllers.releaseTime);
}
function isSendModulator(m) {
  if (m.transformType !== 0 || m.secondarySource.toSourceEnum() !== 0) return false;
  const source = m.primarySource.toSourceEnum();
  return source === 219 && m.destination === GeneratorTypes.reverbEffectsSend || source === 221 && m.destination === GeneratorTypes.chorusEffectsSend;
}
var SF2_DEPTH_SCALE = 32;
function isDepthRange$1(s) {
  return !s.isCC && s.index === ModulatorControllerSources.modulationDepthRange;
}
function isVibratoDestination(m) {
  return m.destination === GeneratorTypes.modLfoToPitch || m.destination === GeneratorTypes.vibLfoToPitch;
}
function followModulationDepth(m) {
  if (!m.primarySource.isController(MIDIControllers.modulationWheel) || m.secondarySource.toSourceEnum() !== 0 || !isVibratoDestination(m) || m.transformAmount < -1023 || m.transformAmount > 1023) return;
  m.secondarySource.index = ModulatorControllerSources.modulationDepthRange;
  m.transformAmount *= SF2_DEPTH_SCALE;
}
function withoutModulationDepth(m) {
  if (isDepthRange$1(m.primarySource)) return void 0;
  if (!isDepthRange$1(m.secondarySource)) return m;
  if (!m.primarySource.isController(MIDIControllers.modulationWheel) || !isVibratoDestination(m) || m.secondarySource.toSourceEnum() !== ModulatorControllerSources.modulationDepthRange) return;
  const copy = Modulator.copyFrom(m);
  copy.secondarySource.index = ModulatorControllerSources.noController;
  copy.secondarySource.curveType = ModulatorCurveTypes.linear;
  copy.secondarySource.isBipolar = false;
  copy.secondarySource.isNegative = false;
  copy.transformAmount = Math.max(-1023, Math.min(1023, Math.round(m.transformAmount / SF2_DEPTH_SCALE)));
  return copy;
}
function sf2KeepsGenerator(type) {
  return type <= GeneratorTypes.endOper;
}
function sf2KeepsModulator(m, preset = false) {
  return !isIgnoredModulator(m, preset) && m.destination <= GeneratorTypes.endOper && !m.usesCustomCurve && withoutModulationDepth(m) !== void 0;
}
function fromSF2SendAmount(amount) {
  return Math.max(-32768, Math.min(1e3, amount * SF2_SEND_SCALE));
}
function toSF2SendAmount(amount) {
  return Math.round(amount / SF2_SEND_SCALE);
}
function toSF2Generator(g) {
  if (g.type === GeneratorTypes.initialAttenuation) return new Generator(g.type, Math.max(-32768, Math.min(32767, Math.round(g.value / SF2_ATTENUATION_SCALE))), false);
  if (g.type === GeneratorTypes.sampleModes && (g.value < 0 || g.value > 3)) return new Generator(g.type, g.value === 4 ? 1 : 0, false);
  return g;
}
function toSF2Modulators(modulators, preset = false) {
  const written = new Array();
  for (const m of modulators) {
    if (!sf2KeepsModulator(m, preset)) continue;
    const plain = withoutModulationDepth(m) ?? m;
    const amount = isSendModulator(plain) ? toSF2SendAmount(plain.transformAmount) : plain.transformAmount;
    if (amount === plain.transformAmount) written.push(plain);
    else {
      const scaled = Modulator.copyFrom(plain);
      scaled.transformAmount = amount;
      written.push(scaled);
    }
  }
  return written;
}
function sf2NeedsDefaultModulators(bank) {
  const unmatched = [...bank.defaultModulators];
  for (const d of SPESSASYNTH_DEFAULT_MODULATORS) {
    const index = unmatched.findIndex((m) => Modulator.isIdentical(d, m, true));
    if (index === -1) return true;
    unmatched.splice(index, 1);
  }
  return unmatched.length > 0;
}
function getSF2BankNumber(preset) {
  if (preset.isGMGSDrum) return 128;
  return Math.max(0, Math.min(127, preset.bankMSB === 0 ? preset.bankLSB : preset.bankMSB));
}
function restoredDefaults(read) {
  if (read.length === 0) return {
    modulators: [],
    curves: []
  };
  const defaults = copyDefaultModulators();
  const valid = read.filter((m) => !isIgnoredModulator(m));
  const hasEnvelopeTime = valid.some((m) => isEnvelopeTime(m.primarySource) || isEnvelopeTime(m.secondarySource));
  const hasVariation = valid.some((m) => m.primarySource.isController(MIDIControllers.variationDepth) || m.secondarySource.isController(MIDIControllers.variationDepth));
  const modulators = defaults.modulators.filter((m) => m.destination === GeneratorTypes.variationEffectsSend ? !hasVariation : !hasEnvelopeTime && isEnvelopeTime(m.primarySource));
  return {
    modulators,
    curves: defaults.curves.filter((c) => modulators.some((m) => m.primarySource.curve === c || m.secondarySource.curve === c))
  };
}
function roundTripChanges(modulators, restored, preset = false) {
  const written = modulators.filter((m) => sf2KeepsModulator(m, preset));
  return {
    lost: modulators.filter((m) => {
      if (isIgnoredModulator(m, preset)) return false;
      if (!sf2KeepsModulator(m, preset)) return !restored.some((r) => Modulator.isIdentical(r, m, true));
      if (!isDepthRange$1(m.secondarySource)) return false;
      const read = Modulator.copyFrom(withoutModulationDepth(m) ?? m);
      followModulationDepth(read);
      return !Modulator.isIdentical(read, m, true);
    }),
    added: restored.filter((r) => !modulators.some((m) => Modulator.isIdentical(r, m, true))).length,
    changedSends: written.filter((m) => isSendModulator(m) && fromSF2SendAmount(toSF2SendAmount(m.transformAmount)) !== m.transformAmount).length
  };
}
var KNOWN_DESTINATIONS$1 = new Set(Object.values(GeneratorTypes));
KNOWN_DESTINATIONS$1.delete(GeneratorTypes.invalid);
KNOWN_DESTINATIONS$1.delete(GeneratorTypes.endOper);
function isIgnoredModulator(m, preset = false) {
  return !KNOWN_DESTINATIONS$1.has(m.destination) || PRE_VOICE_GENERATORS.has(m.destination) || preset && INSTRUMENT_ONLY_GENERATORS.has(m.destination) || m.transformType !== ModulatorTransformTypes.linear && m.transformType !== ModulatorTransformTypes.absolute || [m.primarySource, m.secondarySource].some((s) => s.curveType > ModulatorCurveTypes.custom || isIllegalSource(s));
}
function getSF2LossesInternal(bank) {
  const losses = {
    generators: 0,
    alternatingLoops: 0,
    modulators: 0,
    defaultModulators: 0,
    customCurves: 0,
    addedModulators: 0,
    sendAmounts: 0,
    bankNumbers: 0
  };
  const lost = new Array();
  const writesDMOD = sf2NeedsDefaultModulators(bank);
  if (writesDMOD) {
    const defaults = bank.defaultModulators;
    const changes = roundTripChanges(defaults, restoredDefaults(defaults.filter((m) => sf2KeepsModulator(m))).modulators);
    losses.defaultModulators = changes.lost.length;
    losses.addedModulators += changes.added;
    losses.sendAmounts += changes.changedSends;
    lost.push(...changes.lost);
  }
  const presetCount = bank.presets.length;
  for (const [i, element] of [...bank.presets, ...bank.instruments].entries()) for (const zone of [element.globalZone, ...element.zones]) {
    for (const g of zone.generators) if (g.type === GeneratorTypes.sampleModes) {
      if (g.value === 4) losses.alternatingLoops++;
      else if (g.value < 0 || g.value > 3) losses.generators++;
    } else if (!sf2KeepsGenerator(g.type)) losses.generators++;
    const restored = !writesDMOD && i >= presetCount && hasResonanceModulator(zone.modulators.filter((m) => sf2KeepsModulator(m))) ? [resonanceTwin()] : [];
    const changes = roundTripChanges(zone.modulators, restored, i < presetCount);
    losses.modulators += changes.lost.length;
    losses.addedModulators += changes.added;
    losses.sendAmounts += changes.changedSends;
    lost.push(...changes.lost);
  }
  const lostSet = new Set(lost);
  const kept = /* @__PURE__ */ new Set();
  for (const m of bank.defaultModulators) {
    if (lostSet.has(m)) continue;
    for (const curve of [m.primarySource.curve, m.secondarySource.curve]) if (curve instanceof CustomCurve) kept.add(curve);
  }
  losses.customCurves = bank.customCurves.filter((curve) => !kept.has(curve)).length;
  losses.bankNumbers = bank.presets.filter((p) => {
    return (p.isGMGSDrum ? 0 : getSF2BankNumber(p)) !== p.bankMSB || p.bankLSB !== 0;
  }).length;
  return losses;
}
var defaultGeneratorValues = new Int16Array(GENERATORS_AMOUNT);
for (let i = 0; i < defaultGeneratorValues.length; i++) if (GeneratorLimits[i]) defaultGeneratorValues[i] = GeneratorLimits[i].def;
function appliesToPreset(m) {
  return !INSTRUMENT_ONLY_GENERATORS.has(m.destination);
}
var BasicPreset = class BasicPreset2 {
  /**
  * Creates a new preset.
  * @param parentSoundBank The sound bank this preset belongs to.
  * @param globalZone The optional global zone to associate within the preset.
  */
  constructor(parentSoundBank, globalZone = new BasicZone()) {
    /**
    * The parent soundbank instance
    * Currently used for determining default modulators and XG status
    */
    __publicField(this, "parentSoundBank");
    /**
    * The preset's name.
    */
    __publicField(this, "name", "");
    __publicField(this, "program", 0);
    __publicField(this, "bankMSB", 0);
    __publicField(this, "bankLSB", 0);
    __publicField(this, "isGMGSDrum", false);
    /**
    * The preset's zones.
    * These are limited to specific key/velocity ranges and contain associated instruments.
    */
    __publicField(this, "zones", []);
    /**
    * Preset's global zone.
    * Its parameters are overridden by the local zone parameters.
    */
    __publicField(this, "globalZone");
    /**
    * Unused preset metadata, preserved.
    */
    __publicField(this, "library", 0);
    /**
    * Unused preset metadata, preserved.
    */
    __publicField(this, "genre", 0);
    /**
    * Unused preset metadata, preserved.
    */
    __publicField(this, "morphology", 0);
    this.parentSoundBank = parentSoundBank;
    this.globalZone = globalZone;
    globalZone.setCurveUser(this);
  }
  /**
  * A boolean indicating if this preset is a drum preset.
  */
  get isDrum() {
    const xg = this.parentSoundBank.isXGBank;
    return this.isGMGSDrum || xg && BankSelectHacks.isXGDrum(this.bankMSB);
  }
  static isInRange(range, number) {
    return number >= range.min && number <= range.max;
  }
  static addUniqueModulators(main, adder) {
    for (const addedMod of adder) if (!main.some((mm) => Modulator.isIdentical(addedMod, mm))) main.push(addedMod);
  }
  static subtractRanges(r1, r2) {
    return {
      min: Math.max(r1.min, r2.min),
      max: Math.min(r1.max, r2.max)
    };
  }
  /**
  * Unlinks everything from this preset.
  * This is what {@link BasicSoundBank.deletePreset} calls, the preset itself stays intact.
  * Use {@link restore} to undo it.
  */
  delete() {
    for (const z of this.zones) {
      z.unlinkChild();
      z.unlinkCurves();
    }
    this.globalZone.unlinkCurves();
  }
  /**
  * Links the instruments and custom curves back to this preset, the inverse of {@link delete}.
  * Use it to restore a deleted preset, for example when undoing the deletion.
  * Add the preset back to the sound bank as well.
  */
  restore() {
    for (const z of this.zones) {
      z.linkChild();
      z.linkCurves();
    }
    this.globalZone.linkCurves();
  }
  /**
  * Deletes a preset zone from this preset.
  * @param index The zone's index to delete.
  */
  deleteZone(index) {
    const zone = this.zones[index];
    zone?.unlinkChild();
    zone?.unlinkCurves();
    this.zones.splice(index, 1);
  }
  /**
  * Creates a new preset zone and returns it.
  * @param instrument The instrument to associate with the zone.
  * @param link If the instrument should be linked to this preset.
  * Pass false for helper presets that are not part of a sound bank.
  * Such a zone never changes the instrument's use count or its `linkedTo` list.
  *
  * > **Warning**
  * >
  * > A preset with unlinked zones must not be added to a sound bank.
  */
  createZone(instrument, link = true) {
    const z = new BasicPresetZone(this, instrument, link);
    this.zones.push(z);
    return z;
  }
  /**
  * Preloads (loads and caches synthesis data) for a given key range.
  * @param keyMin The lowest allowed MIDI note number.
  * @param keyMax The highest allowed MIDI note number.
  */
  preload(keyMin, keyMax) {
    for (let key = keyMin; key < keyMax + 1; key++) for (let velocity = 0; velocity < 128; velocity++) for (const synthesisData of this.getVoiceParameters(key, velocity)) synthesisData.sample.getAudioData();
  }
  /**
  * Checks if the bank and program numbers are the same for the given preset as this one.
  * Shortened version of {@link MIDIPatchTools.matches}
  * @param preset The preset to check.
  */
  matches(preset) {
    return MIDIPatchTools.matches(this, preset);
  }
  /**
  * Returns the voice synthesis data for this preset.
  *
  * > **Note**
  * >
  * > The `initialAttenuation` generator is in true centibels, the same unit as `gain`.
  * > The `E-mu` attenuation factor of `0.4` is applied when a SoundFont2 file is read and undone when one is written.
  *
  * @param midiNote The MIDI note number.
  * @param velocity The MIDI velocity.
  * @returns The returned sound data.
  */
  getVoiceParameters(midiNote, velocity) {
    const voiceParameters = new Array();
    const defaultModulators = this.parentSoundBank.effectiveDefaultModulators;
    for (const presetZone of this.zones) {
      if (!BasicPreset2.isInRange(presetZone.hasKeyRange ? presetZone.keyRange : this.globalZone.keyRange, midiNote) || !BasicPreset2.isInRange(presetZone.hasVelRange ? presetZone.velRange : this.globalZone.velRange, velocity)) continue;
      const instrument = presetZone.instrument;
      if (!instrument || instrument.zones.length === 0) continue;
      const presetGenerators = new Int16Array(GENERATORS_AMOUNT);
      for (const generator of this.globalZone.generators) {
        if (INSTRUMENT_ONLY_GENERATORS.has(generator.type)) continue;
        presetGenerators[generator.type] = generator.value;
      }
      for (const generator of presetZone.generators) {
        if (INSTRUMENT_ONLY_GENERATORS.has(generator.type)) continue;
        presetGenerators[generator.type] = generator.value;
      }
      const presetModulators = Modulator.getLatestOnly(presetZone.modulators.filter((m) => appliesToPreset(m)));
      BasicPreset2.addUniqueModulators(presetModulators, Modulator.getLatestOnly(this.globalZone.modulators.filter((m) => appliesToPreset(m))));
      const globalInstModulators = Modulator.getLatestOnly(instrument.globalZone.modulators);
      for (const instZone of instrument.zones) {
        if (!BasicPreset2.isInRange(instZone.hasKeyRange ? instZone.keyRange : instrument.globalZone.keyRange, midiNote) || !BasicPreset2.isInRange(instZone.hasVelRange ? instZone.velRange : instrument.globalZone.velRange, velocity)) continue;
        const modulators = Modulator.getLatestOnly(instZone.modulators);
        BasicPreset2.addUniqueModulators(modulators, globalInstModulators);
        BasicPreset2.addUniqueModulators(modulators, defaultModulators);
        for (const presetMod of presetModulators) {
          const matchIndex = modulators.findIndex((m) => Modulator.isIdentical(presetMod, m));
          if (matchIndex === -1) modulators.push(presetMod);
          else modulators[matchIndex] = modulators[matchIndex].sumTransform(presetMod);
        }
        const generators = new Int16Array(defaultGeneratorValues);
        for (const generator of instrument.globalZone.generators) generators[generator.type] = generator.value;
        for (const generator of instZone.generators) generators[generator.type] = generator.value;
        for (let i = 0; i < generators.length; i++) generators[i] = Math.max(-32768, Math.min(32767, generators[i] + presetGenerators[i]));
        for (const type of ENUMERATED_GENERATORS) {
          const limit = GeneratorLimits[type];
          if (generators[type] < limit.min || generators[type] > limit.max) generators[type] = limit.def;
        }
        voiceParameters.push({
          sample: instZone.sample,
          generators,
          modulators
        });
      }
    }
    return voiceParameters;
  }
  /**
  * Alias for {@link MIDIPatchTools.toMIDIString}
  */
  toMIDIString() {
    return MIDIPatchTools.toMIDIString(this);
  }
  /**
  * Alias for {@link MIDIPatchTools.toFullMIDIString}
  */
  toString() {
    return MIDIPatchTools.toFullMIDIString(this);
  }
  /**
  * Combines preset into an instrument, flattening the preset zones into instrument zones.
  * This is a really complex function that attempts to work around the DLS limitations of only having the instrument layer.
  *
  * > **Tip**
  * >
  * > Consider reading about [the DLS conversion problem](../../../docs/extra/dls-conversion-problem.md).
  *
  * @returns The instrument containing the flattened zones. If flattening was successful, it should sound exactly the same as this preset.
  */
  toFlattenedInstrument() {
    const addUnique = (main, adder) => {
      main.push(...adder.filter((g) => !main.some((mg) => mg.type === g.type)));
    };
    const addUniqueMods = (main, adder) => {
      main.push(...adder.filter((m) => !main.some((mm) => Modulator.isIdentical(m, mm))));
    };
    const outputInstrument = new BasicInstrument();
    outputInstrument.name = this.name;
    const globalPresetGenerators = [];
    const globalPresetModulators = [];
    const globalPresetZone = this.globalZone;
    globalPresetGenerators.push(...globalPresetZone.generators);
    globalPresetModulators.push(...Modulator.getLatestOnly(globalPresetZone.modulators.filter((m) => appliesToPreset(m))));
    const globalPresetKeyRange = globalPresetZone.keyRange;
    const globalPresetVelRange = globalPresetZone.velRange;
    for (const presetZone of this.zones) {
      if (!presetZone.instrument) throw new Error("No instrument in a preset zone.");
      let presetZoneKeyRange = presetZone.keyRange;
      if (!presetZone.hasKeyRange) presetZoneKeyRange = globalPresetKeyRange;
      let presetZoneVelRange = presetZone.velRange;
      if (!presetZone.hasVelRange) presetZoneVelRange = globalPresetVelRange;
      const presetGenerators = presetZone.generators.map((g) => new Generator(g.type, g.value));
      addUnique(presetGenerators, globalPresetGenerators);
      const presetModulators = Modulator.getLatestOnly(presetZone.modulators.filter((m) => appliesToPreset(m)));
      addUniqueMods(presetModulators, globalPresetModulators);
      const instrument = presetZone.instrument;
      const iZones = instrument.zones;
      const globalInstGenerators = [];
      const globalInstModulators = [];
      const globalInstZone = instrument.globalZone;
      globalInstGenerators.push(...globalInstZone.generators);
      globalInstModulators.push(...Modulator.getLatestOnly(globalInstZone.modulators));
      const globalInstKeyRange = globalInstZone.keyRange;
      const globalInstVelRange = globalInstZone.velRange;
      for (const instZone of iZones) {
        if (!instZone.sample) throw new Error("No sample in an instrument zone.");
        let instZoneKeyRange = instZone.keyRange;
        if (!instZone.hasKeyRange) instZoneKeyRange = globalInstKeyRange;
        let instZoneVelRange = instZone.velRange;
        if (!instZone.hasVelRange) instZoneVelRange = globalInstVelRange;
        instZoneKeyRange = BasicPreset2.subtractRanges(instZoneKeyRange, presetZoneKeyRange);
        instZoneVelRange = BasicPreset2.subtractRanges(instZoneVelRange, presetZoneVelRange);
        if (instZoneKeyRange.max < instZoneKeyRange.min || instZoneVelRange.max < instZoneVelRange.min) continue;
        const instGenerators = instZone.generators.map((g) => new Generator(g.type, g.value));
        addUnique(instGenerators, globalInstGenerators);
        const instModulators = Modulator.getLatestOnly(instZone.modulators);
        addUniqueMods(instModulators, globalInstModulators);
        const finalModList = [...instModulators];
        for (const mod of presetModulators) {
          const identicalInstMod = finalModList.findIndex((m) => Modulator.isIdentical(mod, m));
          if (identicalInstMod === -1) finalModList.push(mod);
          else finalModList[identicalInstMod] = finalModList[identicalInstMod].sumTransform(mod);
        }
        let finalGenList = instGenerators.map((g) => new Generator(g.type, g.value));
        for (const gen of presetGenerators) {
          if (gen.type === GeneratorTypes.velRange || gen.type === GeneratorTypes.keyRange || gen.type === GeneratorTypes.instrument || gen.type === GeneratorTypes.endOper || INSTRUMENT_ONLY_GENERATORS.has(gen.type)) continue;
          const identicalInstGen = instGenerators.findIndex((g) => g.type === gen.type);
          if (identicalInstGen === -1) {
            const newAmount = GeneratorLimits[gen.type].def + gen.value;
            finalGenList.push(new Generator(gen.type, newAmount));
          } else {
            const newAmount = finalGenList[identicalInstGen].value + gen.value;
            finalGenList[identicalInstGen] = new Generator(gen.type, newAmount);
          }
        }
        finalGenList = finalGenList.filter((g) => g.type !== GeneratorTypes.sampleID && g.type !== GeneratorTypes.keyRange && g.type !== GeneratorTypes.velRange && g.type !== GeneratorTypes.endOper && g.type !== GeneratorTypes.instrument && (!(g.type in GeneratorLimits) || g.value !== GeneratorLimits[g.type].def));
        const zone = outputInstrument.createZone(instZone.sample, false);
        zone.keyRange = instZoneKeyRange;
        zone.velRange = instZoneVelRange;
        if (zone.keyRange.min === 0 && zone.keyRange.max === 127) zone.keyRange.min = -1;
        if (zone.velRange.min === 0 && zone.velRange.max === 127) zone.velRange.min = -1;
        zone.addGenerators(...finalGenList);
        zone.addModulators(...finalModList.map((m) => Modulator.copyFrom(m)));
      }
    }
    return outputInstrument;
  }
  /**
  * Writes the SF2 header
  * @param phdrData
  * @param index
  * @param format
  * @internal
  */
  write(phdrData, index, format) {
    SpessaLog.info(`%cWriting ${this.name}...`, ConsoleColors.info);
    writeBinaryStringIndexed(phdrData.pdta, this.name.slice(0, 20), 20);
    writeBinaryStringIndexed(phdrData.xdta, this.name.slice(20), 20);
    writeWord(phdrData.pdta, this.program);
    let wBank;
    if (format === "sfe") {
      wBank = Math.max(0, Math.min(127, this.bankMSB)) | Math.max(0, Math.min(127, this.bankLSB)) << 8;
      if (this.isGMGSDrum) wBank |= 128;
    } else wBank = getSF2BankNumber(this);
    writeWord(phdrData.pdta, wBank);
    phdrData.xdta.currentIndex += 4;
    writeWord(phdrData.pdta, index & 65535);
    writeWord(phdrData.xdta, index >> 16);
    writeDword(phdrData.pdta, this.library);
    writeDword(phdrData.pdta, this.genre);
    writeDword(phdrData.pdta, this.morphology);
    phdrData.xdta.currentIndex += 12;
  }
};
var notGlobalizedTypes = /* @__PURE__ */ new Set([
  GeneratorTypes.velRange,
  GeneratorTypes.keyRange,
  GeneratorTypes.instrument,
  GeneratorTypes.sampleID,
  GeneratorTypes.exclusiveClass,
  GeneratorTypes.endOper,
  GeneratorTypes.sampleModes,
  GeneratorTypes.startloopAddrsOffset,
  GeneratorTypes.startloopAddrsCoarseOffset,
  GeneratorTypes.endloopAddrsOffset,
  GeneratorTypes.endloopAddrsCoarseOffset,
  GeneratorTypes.startAddrsOffset,
  GeneratorTypes.startAddrsCoarseOffset,
  GeneratorTypes.endAddrOffset,
  GeneratorTypes.endAddrsCoarseOffset,
  GeneratorTypes.initialAttenuation,
  GeneratorTypes.fineTune,
  GeneratorTypes.coarseTune,
  GeneratorTypes.keyNumToVolEnvHold,
  GeneratorTypes.keyNumToVolEnvDecay,
  GeneratorTypes.keyNumToModEnvHold,
  GeneratorTypes.keyNumToModEnvDecay
]);
var BasicInstrument = class {
  /**
  * Creates a new empty instrument.
  */
  constructor() {
    /**
    * The name of this instrument.
    */
    __publicField(this, "name", "");
    /**
    * The instrument's local zones.
    * These are limited to specific key/velocity ranges and contain associated samples.
    */
    __publicField(this, "zones", []);
    /**
    * Instrument's global zone.
    * Its parameters are overridden by the local zone parameters.
    */
    __publicField(this, "globalZone", new BasicZone());
    /**
    * Instrument's linked presets (the presets that use it).
    *
    * > **Note**
    * >
    * > Duplicate entries are allowed since one preset can use the same instrument multiple times.
    */
    __publicField(this, "linkedTo", []);
    this.globalZone.setCurveUser(this);
  }
  /**
  * How many presets is this instrument used by.
  */
  get useCount() {
    return this.linkedTo.length;
  }
  /**
  * Creates a new instrument zone, adds it to this instrument and returns it.
  * @param sample The sample to associate with the zone.
  * @param link If the sample should be linked to this instrument.
  * Pass false for helper instruments that are not part of a sound bank.
  * Such a zone never changes the sample's use count or its `linkedTo` list.
  *
  * > **Warning**
  * >
  * > An instrument with unlinked zones must not be added to a sound bank!
  */
  createZone(sample, link = true) {
    const zone = new BasicInstrumentZone(this, sample, link);
    this.zones.push(zone);
    return zone;
  }
  /**
  * Links the instrument to a given preset.
  * @param preset The preset to link to.
  * @internal
  */
  linkTo(preset) {
    this.linkedTo.push(preset);
    for (const z of this.zones) z.useCount++;
  }
  /**
  * Unlinks the instrument from a given preset.
  * @param preset The preset to unlink from.
  * @internal
  */
  unlinkFrom(preset) {
    const index = this.linkedTo.indexOf(preset);
    if (index === -1) {
      SpessaLog.warn(`Cannot unlink ${preset.name} from ${this.name}: not linked.`);
      return;
    }
    this.linkedTo.splice(index, 1);
    for (const z of this.zones) z.useCount--;
  }
  /**
  * Deletes unused zones of the instrument.
  * @internal
  */
  deleteUnusedZones() {
    this.zones = this.zones.filter((z) => {
      const stays = z.useCount > 0;
      if (!stays) {
        z.unlinkChild();
        z.unlinkCurves();
      }
      return stays;
    });
  }
  /**
  * Unlinks everything from this instrument.
  * This is what {@link BasicSoundBank.deleteInstrument} calls, the instrument itself stays intact.
  * Use {@link restore} to undo it.
  * @throws Error if the instrument is still used by a preset.
  */
  delete() {
    if (this.useCount > 0) throw new Error(`Cannot delete an instrument that is used by: ${this.linkedTo.map((p) => p.name).toString()}.`);
    for (const z of this.zones) {
      z.unlinkChild();
      z.unlinkCurves();
    }
    this.globalZone.unlinkCurves();
  }
  /**
  * Links the samples and custom curves back to this instrument, the inverse of {@link delete}.
  * Use it to restore a deleted instrument, for example when undoing the deletion.
  * Add the instrument back to the sound bank as well.
  */
  restore() {
    for (const z of this.zones) {
      z.linkChild();
      z.linkCurves();
    }
    this.globalZone.linkCurves();
  }
  /**
  * Deletes a given instrument zone if it has no uses.
  * @param index The index of the zone to delete.
  * @param force Force deletes the zone instead of the safe deletion.
  * @returns True if the zone has been deleted, false otherwise.
  */
  deleteZone(index, force = false) {
    const zone = this.zones[index];
    zone.useCount -= 1;
    if (zone.useCount < 1 || force) {
      zone.unlinkChild();
      zone.unlinkCurves();
      this.zones.splice(index, 1);
      return true;
    }
    return false;
  }
  /**
  * Globalizes the instrument *in-place.*
  * This means trying to move as many generators and modulators
  * to the global zone as possible to reduce clutter and the count of parameters.
  *
  * If fully successful, this should have no effect on the audio produced.
  */
  globalize() {
    const globalZone = this.globalZone;
    for (let type = 0; type <= GeneratorTypes.overridingRootKey; type++) {
      const checkedType = type;
      if (notGlobalizedTypes.has(checkedType)) continue;
      const limit = GeneratorLimits[checkedType];
      if (!limit) continue;
      const defaultForChecked = limit.def;
      let relativeCounterpart;
      switch (checkedType) {
        default:
          break;
        case GeneratorTypes.decayVolEnv:
          relativeCounterpart = GeneratorTypes.keyNumToVolEnvDecay;
          break;
        case GeneratorTypes.holdVolEnv:
          relativeCounterpart = GeneratorTypes.keyNumToVolEnvHold;
          break;
        case GeneratorTypes.decayModEnv:
          relativeCounterpart = GeneratorTypes.keyNumToModEnvDecay;
          break;
        case GeneratorTypes.holdModEnv:
          relativeCounterpart = GeneratorTypes.keyNumToModEnvHold;
      }
      if (relativeCounterpart !== void 0 && [globalZone, ...this.zones].some((z) => z.getGenerator(relativeCounterpart, void 0) !== void 0)) continue;
      const globalValue = globalZone.getGenerator(checkedType, defaultForChecked);
      const effectiveValues = this.zones.map((z) => z.getGenerator(checkedType, globalValue));
      if (effectiveValues.length === 0) continue;
      const occurrencesForValues = /* @__PURE__ */ new Map();
      let targetValue = effectiveValues[0];
      let targetCount = 0;
      for (const value of effectiveValues) {
        const count = (occurrencesForValues.get(value) ?? 0) + 1;
        occurrencesForValues.set(value, count);
        if (count > targetCount) {
          targetValue = value;
          targetCount = count;
        }
      }
      globalZone.setGenerator(checkedType, targetValue === defaultForChecked ? null : targetValue, false);
      for (let i = 0; i < this.zones.length; i++) {
        const value = effectiveValues[i];
        this.zones[i].setGenerator(checkedType, value === targetValue ? null : value, false);
      }
    }
    const modulators = this.zones.length === 0 ? [] : this.zones[0].modulators.map((m) => Modulator.copyFrom(m));
    for (const checkedModulator of modulators) {
      let existsForAllZones = true;
      for (const zone of this.zones) {
        if (!existsForAllZones) continue;
        if (!zone.modulators.find((m) => Modulator.isIdentical(m, checkedModulator))) existsForAllZones = false;
      }
      if (existsForAllZones) {
        const existingGlobal = globalZone.modulators.find((m) => Modulator.isIdentical(m, checkedModulator));
        if (existingGlobal) existingGlobal.transformAmount = checkedModulator.transformAmount;
        else globalZone.addModulators(Modulator.copyFrom(checkedModulator));
        for (const zone of this.zones) {
          const modulator = zone.modulators.find((m) => Modulator.isIdentical(m, checkedModulator));
          if (!modulator) continue;
          if (modulator.transformAmount === checkedModulator.transformAmount) zone.deleteModulator(modulator);
        }
      }
    }
  }
  /**
  * @internal
  * @param instData
  * @param index
  */
  write(instData, index) {
    SpessaLog.info(`%cWriting ${this.name}...`, ConsoleColors.info);
    writeBinaryStringIndexed(instData.pdta, this.name.slice(0, 20), 20);
    writeBinaryStringIndexed(instData.xdta, this.name.slice(20), 20);
    writeWord(instData.pdta, index & 65535);
    writeWord(instData.xdta, index >>> 16);
  }
};
function writeSF2Elements(bank, format, rf64, isPreset, curveIndex) {
  const elements = isPreset ? bank.presets : bank.instruments;
  const genHeader = isPreset ? "pgen" : "igen";
  const modHeader = isPreset ? "pmod" : "imod";
  const bagHeader = isPreset ? "pbag" : "ibag";
  const hdrHeader = isPreset ? "phdr" : "inst";
  const hdrByteSize = isPreset ? 38 : 22;
  let currentGenIndex = 0;
  const generatorIndexes = new Array();
  let currentModIndex = 0;
  const modulatorIndexes = new Array();
  const generators = new Array();
  const modulators = new Array();
  let zoneIndex = 0;
  const zoneIndexes = new Array();
  const writeZone = (z) => {
    generatorIndexes.push(currentGenIndex);
    let gens = z.getWriteGenerators(bank);
    let mods = z.modulators;
    if (format === "sfe") mods = mods.filter((m) => !m.isMissingCurve);
    else {
      if (gens.some((g) => g.type === GeneratorTypes.instrumentMSB || g.type === GeneratorTypes.sampleIDMSB)) throw new Error("A zone refers to an instrument or a sample above index 65535, which SF2 can't store. Write the bank as SFe.");
      gens = gens.filter((g) => sf2KeepsGenerator(g.type)).map((g) => toSF2Generator(g));
      mods = toSF2Modulators(mods, isPreset);
    }
    currentGenIndex += gens.length;
    generators.push(...gens);
    modulatorIndexes.push(currentModIndex);
    currentModIndex += mods.length;
    modulators.push(...mods);
  };
  for (const el of elements) {
    zoneIndexes.push(zoneIndex);
    writeZone(el.globalZone);
    for (const zone of el.zones) writeZone(zone);
    zoneIndex += el.zones.length + 1;
  }
  generators.push(new Generator(0, 0, false));
  modulators.push(new DecodedModulator(0, 0, 0, 0, 0));
  generatorIndexes.push(currentGenIndex);
  modulatorIndexes.push(currentModIndex);
  zoneIndexes.push(zoneIndex);
  const genData = new IndexedByteArray(generators.length * 4);
  for (const g of generators) g.write(genData);
  const modData = new IndexedByteArray(modulators.length * 10);
  for (const m of modulators) m.write(modData, void 0, curveIndex !== void 0);
  const customModulators = curveIndex === void 0 ? [] : modulators.filter((m) => m.usesCustomCurve);
  const writeExtendedMods = customModulators.length > 0;
  const xModData = new IndexedByteArray(curveIndex === void 0 ? 10 : (customModulators.length + 1) * 16);
  if (curveIndex) for (const m of customModulators) m.writeExtended(xModData, curveIndex);
  const bagSize = modulatorIndexes.length * 4;
  const bagData = {
    pdta: new IndexedByteArray(bagSize),
    xdta: new IndexedByteArray(bagSize)
  };
  for (const [i, modulatorIndex] of modulatorIndexes.entries()) {
    const generatorIndex = generatorIndexes[i];
    writeWord(bagData.pdta, generatorIndex & 65535);
    writeWord(bagData.pdta, modulatorIndex & 65535);
    writeWord(bagData.xdta, generatorIndex >> 16);
    writeWord(bagData.xdta, modulatorIndex >> 16);
  }
  const hdrSize = (elements.length + 1) * hdrByteSize;
  const hdrData = {
    pdta: new IndexedByteArray(hdrSize),
    xdta: new IndexedByteArray(hdrSize)
  };
  for (const [i, el] of elements.entries()) el.write(hdrData, zoneIndexes[i], format);
  if (isPreset) {
    writeBinaryStringIndexed(hdrData.pdta, "EOP", 20);
    hdrData.pdta.currentIndex += 4;
    writeWord(hdrData.pdta, zoneIndex & 65535);
    hdrData.pdta.currentIndex += 12;
    writeBinaryStringIndexed(hdrData.xdta, "", 20);
    hdrData.xdta.currentIndex += 4;
    writeWord(hdrData.xdta, zoneIndex >> 16);
    hdrData.xdta.currentIndex += 12;
  } else {
    writeBinaryStringIndexed(hdrData.pdta, "EOI", 20);
    writeWord(hdrData.pdta, zoneIndex & 65535);
    writeBinaryStringIndexed(hdrData.xdta, "", 20);
    writeWord(hdrData.xdta, zoneIndex >> 16);
  }
  const indexOverflow = Math.max(currentGenIndex, currentModIndex, zoneIndex) > 65535;
  return {
    writeXdta: writeExtendedMods || indexOverflow,
    indexOverflow,
    gen: {
      pdta: RIFFChunk.write(genHeader, genData, rf64),
      xdta: RIFFChunk.write(genHeader, new IndexedByteArray(4), rf64)
    },
    mod: {
      pdta: RIFFChunk.write(modHeader, modData, rf64),
      xdta: RIFFChunk.write(modHeader, xModData, rf64)
    },
    bag: {
      pdta: RIFFChunk.write(bagHeader, bagData.pdta, rf64),
      xdta: RIFFChunk.write(bagHeader, bagData.xdta, rf64)
    },
    hdr: {
      pdta: RIFFChunk.write(hdrHeader, hdrData.pdta, rf64),
      xdta: RIFFChunk.write(hdrHeader, hdrData.xdta, rf64)
    }
  };
}
var DEFAULT_SF2_WRITE_OPTIONS = {
  writeDefaultModulators: true,
  writeExtendedLimits: true,
  software: "SpessaSynth"
};
var DEFAULT_SFE_WRITE_OPTIONS = {
  rf64: false,
  software: "SpessaSynth"
};
function writeSF(bank, format, software, writeDefaultModulators, writeExtendedLimits, rf64, progressFunction) {
  const isSFe = format === "sfe";
  SpessaLog.groupCollapsed("%cSaving soundbank...", ConsoleColors.info);
  SpessaLog.group("%cWriting INFO...", ConsoleColors.info);
  const infoArrays = [];
  const writeSF2Info = (type, data) => {
    if (data === void 0) return;
    infoArrays.push(...RIFFChunk.getParts(type, [getStringBytes(data, true, true)], rf64));
  };
  const info = bank.soundBankInfo;
  {
    const ifilData = new IndexedByteArray(4);
    const major = isSFe ? 4 : bank.samples.some((s) => s.isCompressed) ? 3 : 2;
    writeWord(ifilData, major);
    writeWord(ifilData, major === 2 ? 4 : 0);
    infoArrays.push(RIFFChunk.write("ifil", ifilData, rf64));
  }
  const soundEngine = info.soundEngine && info.soundEngine !== "SFe 4" ? info.soundEngine : "EMU8000";
  writeSF2Info("isng", isSFe ? "SFe 4" : soundEngine);
  writeSF2Info("INAM", info.name ?? "");
  writeSF2Info("irom", info.romInfo);
  if (info.romVersion) {
    const ifilData = new IndexedByteArray(4);
    writeWord(ifilData, info.romVersion.major);
    writeWord(ifilData, info.romVersion.minor);
    infoArrays.push(RIFFChunk.write("iver", ifilData, rf64));
  }
  writeSF2Info("ICRD", toISODateString(info.creationDate));
  writeSF2Info("IENG", info.engineer);
  writeSF2Info("IPRD", info.product);
  writeSF2Info("ICOP", info.copyright);
  writeSF2Info("ICMT", info.subject ? (info.comment ? info.comment + "\n" : "") + info.subject : info.comment);
  writeSF2Info("ISFT", software);
  const writeDMOD = writeDefaultModulators && (isSFe || sf2NeedsDefaultModulators(bank));
  const curves = isSFe ? bank.customCurves : [];
  let curveIndex;
  if (isSFe) {
    const indexes = /* @__PURE__ */ new Map();
    for (const [i, curve] of curves.entries()) indexes.set(curve, i);
    curveIndex = (curve) => {
      const index = indexes.get(curve);
      if (index === void 0) throw new Error(`The custom curve "${curve.toString()}" is used by a modulator but is not in the bank's customCurves.`);
      return index;
    };
  }
  if (writeDMOD) {
    const mods = isSFe ? bank.defaultModulators.filter((m) => !m.isMissingCurve) : toSF2Modulators(bank.defaultModulators);
    SpessaLog.info(`%cWriting %c${mods.length}%c default modulators...`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
    const dmodData = new IndexedByteArray(10 + mods.length * 10);
    for (const mod of mods) mod.write(dmodData, void 0, isSFe);
    writeLittleEndianIndexed(dmodData, 0, 10);
    infoArrays.push(...RIFFChunk.getParts("DMOD", [dmodData], rf64));
    const customMods = mods.filter((m) => m.usesCustomCurve);
    if (curveIndex && customMods.length > 0) {
      const xmodData = new IndexedByteArray((customMods.length + 1) * 16);
      for (const mod of customMods) mod.writeExtended(xmodData, curveIndex);
      infoArrays.push(...RIFFChunk.getParts("XMOD", [xmodData], rf64));
    }
  }
  if (curves.length > 0) {
    SpessaLog.info(`%cWriting %c${curves.length}%c custom curves...`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
    const curvData = new IndexedByteArray(4 + curves.reduce((sum, c) => sum + 42 + c.pointCount * 4, 0));
    writeDword(curvData, curves.length);
    for (const c of curves) c.write(curvData);
    infoArrays.push(...RIFFChunk.getParts("CURV", [curvData], rf64));
  }
  SpessaLog.groupEnd();
  SpessaLog.group("%cWriting instruments...", ConsoleColors.info);
  const instData = writeSF2Elements(bank, format, rf64, false, curveIndex);
  SpessaLog.groupEnd();
  SpessaLog.group("%cWriting presets...", ConsoleColors.info);
  const presData = writeSF2Elements(bank, format, rf64, true, curveIndex);
  SpessaLog.groupEnd();
  const sampleIndexes = new Map(bank.samples.map((s, i) => [s, i]));
  const linkOverflow = bank.samples.some((s) => s.linkedSample !== void 0 && (sampleIndexes.get(s.linkedSample) ?? 0) > 65535);
  if (!writeExtendedLimits && (instData.indexOverflow || presData.indexOverflow || linkOverflow)) throw new Error("The bank has more zones, generators, modulators or samples than 16-bit indices allow. Enable writeExtendedLimits to write it.");
  SpessaLog.info("%cWriting SDTA...", ConsoleColors.info);
  const smplStartOffsets = [];
  const smplEndOffsets = [];
  const sdtaChunk = getSDTA(bank, smplStartOffsets, smplEndOffsets, rf64, progressFunction);
  SpessaLog.info("%cWriting PDTA...", ConsoleColors.info);
  SpessaLog.info("%cWriting SHDR...", ConsoleColors.info);
  const shdrChunk = getSHDR(bank, smplStartOffsets, smplEndOffsets, rf64);
  const chunks = [
    presData.hdr,
    presData.bag,
    presData.mod,
    presData.gen,
    instData.hdr,
    instData.bag,
    instData.mod,
    instData.gen,
    shdrChunk
  ];
  const pdtaChunk = RIFFChunk.getParts("pdta", chunks.map((c) => c.pdta), rf64, true);
  if (writeExtendedLimits && (instData.writeXdta || presData.writeXdta || linkOverflow || bank.presets.some((p) => p.name.length > 20) || bank.instruments.some((i) => i.name.length > 20) || bank.samples.some((s) => s.name.length > 20))) {
    SpessaLog.info(`%cWriting the xdta chunk as writeExtendedLimits is enabled and at least one condition was met.`, ConsoleColors.info);
    infoArrays.push(...RIFFChunk.getParts("xdta", chunks.map((c) => c.xdta), rf64, true));
  }
  const infoChunk = RIFFChunk.getParts("INFO", infoArrays, rf64, true);
  SpessaLog.info("%cWriting the output file...", ConsoleColors.info);
  const main = RIFFChunk.writeParts(rf64 ? "RIFS" : "RIFF", [
    getStringBytes(isSFe ? "sfen" : "sfbk"),
    ...infoChunk,
    ...sdtaChunk,
    ...pdtaChunk
  ], rf64);
  SpessaLog.info(`%cSaved successfully! Final file size: %c${main.length}`, ConsoleColors.info, ConsoleColors.recognized);
  SpessaLog.groupEnd();
  return main.buffer;
}
var DLSVerifier = class {
  /**
  * @param chunk The chunk to verify.
  * @param expected The accepted chunk headers.
  * @throws error if the check doesn't pass
  */
  static verifyHeader(chunk, ...expected) {
    for (const expect of expected) if (chunk.header.toLowerCase() === expect.toLowerCase()) return;
    this.parsingError(`Invalid DLS chunk header! Expected "${expected.join(", or ")}" got "${chunk.header.toLowerCase()}"`);
  }
  /**
  * @param text The FourCC to verify.
  * @param expected The accepted FourCCs.
  * @throws error if the check doesn't pass
  */
  static verifyText(text, ...expected) {
    for (const expect of expected) if (text.toLowerCase() === expect.toLowerCase()) return;
    this.parsingError(`FourCC error: Expected "${expected.join(", or ")}" got "${text.toLowerCase()}"`);
  }
  /**
  * @param error The error description.
  * @throws error always
  */
  static parsingError(error) {
    SpessaLog.groupEnd();
    throw new Error(`DLS parse error: ${error} The file may be corrupted.`);
  }
  static verifyAndReadList(chunk, ...type) {
    this.verifyHeader(chunk, "LIST");
    chunk.data.currentIndex = 0;
    this.verifyText(readBinaryStringIndexed(chunk.data, 4), ...type);
    const chunks = [];
    while (chunk.data.length > chunk.data.currentIndex) chunks.push(RIFFChunk.read(chunk.data));
    return chunks;
  }
};
var DLSSources = {
  none: 0,
  modLfo: 1,
  velocity: 2,
  keyNum: 3,
  volEnv: 4,
  modEnv: 5,
  pitchWheel: 6,
  polyPressure: 7,
  channelPressure: 8,
  vibratoLfo: 9,
  modulationWheel: 129,
  volume: 135,
  pan: 138,
  expression: 139,
  chorus: 221,
  reverb: 219,
  pitchWheelRange: 256,
  fineTune: 257,
  coarseTune: 258
};
var DLSDestinations = {
  none: 0,
  gain: 1,
  reserved: 2,
  pitch: 3,
  pan: 4,
  keyNum: 5,
  chorusSend: 128,
  reverbSend: 129,
  modLfoFreq: 260,
  modLfoDelay: 261,
  vibLfoFreq: 276,
  vibLfoDelay: 277,
  volEnvAttack: 518,
  volEnvDecay: 519,
  reservedEG1: 520,
  volEnvRelease: 521,
  volEnvSustain: 522,
  volEnvDelay: 523,
  volEnvHold: 524,
  modEnvAttack: 778,
  modEnvDecay: 779,
  reservedEG2: 780,
  modEnvRelease: 781,
  modEnvSustain: 782,
  modEnvDelay: 783,
  modEnvHold: 784,
  filterCutoff: 1280,
  filterQ: 1281
};
var DLSLoopTypes = {
  forward: 0,
  loopAndRelease: 1
};
var WSMP_SIZE = 20;
var WSMP_LOOP_SIZE = 16;
var WaveSample = class WaveSample2 extends DLSVerifier {
  constructor() {
    super(...arguments);
    /**
    * Specifies the gain to be applied to this sample in 32 bit relative gain units.
    * Each unit of gain represents 1/655360 dB.
    */
    __publicField(this, "gain", 0);
    /**
    * Specifies the MIDI note which will replay the sample at original pitch. This value ranges
    * from 0 to 127 (a value of 60 represents Middle C, as defined by the MIDI specification).
    */
    __publicField(this, "unityNote", 60);
    /**
    * Specifies the tuning offset from the usUnityNote in 16 bit relative pitch. (cents)
    */
    __publicField(this, "fineTune", 0);
    /**
    * Specifies the number (count) of <wavesample-loop> records that are contained in the
    * <wsmp-ck> chunk. The <wavesample-loop> records are stored immediately following the
    * cSampleLoops data field. One shot sounds will have the cSampleLoops field set to 0.
    * Looped sounds will have the cSampleLoops field set to 1. Values greater than 1 are not yet
    * defined at this time.
    */
    __publicField(this, "loops", new Array());
    /**
    * Specifies flag options for the digital audio sample.
    * Default to F_WSMP_NO_COMPRESSION,
    * according to all DLS files I have.
    */
    __publicField(this, "fulOptions", 2);
  }
  static copyFrom(inputWaveSample) {
    const outputWaveSample = new WaveSample2();
    outputWaveSample.unityNote = inputWaveSample.unityNote;
    outputWaveSample.gain = inputWaveSample.gain;
    outputWaveSample.fineTune = inputWaveSample.fineTune;
    outputWaveSample.loops = inputWaveSample.loops.map((l) => {
      return { ...l };
    });
    outputWaveSample.fulOptions = inputWaveSample.fulOptions;
    return outputWaveSample;
  }
  static read(chunk) {
    this.verifyHeader(chunk, "wsmp");
    const waveSample = new WaveSample2();
    const cbSize = readLittleEndianIndexed(chunk.data, 4);
    if (cbSize !== WSMP_SIZE) SpessaLog.warn(`Wsmp cbSize mismatch: got ${cbSize}, expected ${WSMP_SIZE}.`);
    waveSample.unityNote = readLittleEndianIndexed(chunk.data, 2);
    waveSample.fineTune = signedInt16(chunk.data[chunk.data.currentIndex++], chunk.data[chunk.data.currentIndex++]);
    waveSample.gain = readLittleEndianIndexed(chunk.data, 4) | 0;
    waveSample.fulOptions = readLittleEndianIndexed(chunk.data, 4);
    if (readLittleEndianIndexed(chunk.data, 4) === 0) {
    } else {
      const cbSize2 = readLittleEndianIndexed(chunk.data, 4);
      if (cbSize2 !== WSMP_LOOP_SIZE) SpessaLog.warn(`CbSize for loop in wsmp mismatch. Expected ${WSMP_LOOP_SIZE}, got ${cbSize2}.`);
      const loopType = readLittleEndianIndexed(chunk.data, 4);
      const loopStart = readLittleEndianIndexed(chunk.data, 4);
      const loopLength = readLittleEndianIndexed(chunk.data, 4);
      waveSample.loops.push({
        loopStart,
        loopLength,
        loopType
      });
    }
    return waveSample;
  }
  static fromSFSample(sample) {
    const waveSample = new WaveSample2();
    waveSample.unityNote = sample.originalKey;
    waveSample.fineTune = sample.pitchCorrection;
    if (sample.loopEnd !== 0 || sample.loopStart !== 0) waveSample.loops.push({
      loopStart: sample.loopStart,
      loopLength: sample.loopEnd - sample.loopStart,
      loopType: DLSLoopTypes.forward
    });
    return waveSample;
  }
  static fromSFZone(zone) {
    const waveSample = new WaveSample2();
    waveSample.unityNote = zone.getGenerator(GeneratorTypes.overridingRootKey, zone.sample.originalKey);
    if (zone.getGenerator(GeneratorTypes.scaleTuning, 100) === 0 && zone.keyRange.max - zone.keyRange.min === 0) waveSample.unityNote = zone.keyRange.min;
    waveSample.fineTune = zone.fineTuning + zone.sample.pitchCorrection;
    waveSample.gain = -zone.getGenerator(GeneratorTypes.initialAttenuation, 0) << 16;
    const loopingMode = zone.getGenerator(GeneratorTypes.sampleModes, 0);
    if (loopingMode === 1 || loopingMode === 3 || loopingMode === 4) {
      const loopStart = zone.sample.loopStart + zone.getGenerator(GeneratorTypes.startloopAddrsOffset, 0) + zone.getGenerator(GeneratorTypes.startloopAddrsCoarseOffset, 0) * 32768;
      const loopEnd = zone.sample.loopEnd + zone.getGenerator(GeneratorTypes.endloopAddrsOffset, 0) + zone.getGenerator(GeneratorTypes.endloopAddrsCoarseOffset, 0) * 32768;
      let dlsLoopType;
      switch (loopingMode) {
        default:
          dlsLoopType = 0;
          break;
        case 3:
          dlsLoopType = 1;
      }
      waveSample.loops.push({
        loopType: dlsLoopType,
        loopStart,
        loopLength: loopEnd - loopStart
      });
    }
    return waveSample;
  }
  /**
  * Converts the wsmp data into an SF zone.
  */
  toSFZone(zone, sample) {
    let loopingMode = 0;
    const loop = this.loops[0];
    if (loop) loopingMode = loop.loopType === DLSLoopTypes.loopAndRelease ? 3 : 1;
    if (loopingMode !== 0) zone.setGenerator(GeneratorTypes.sampleModes, loopingMode);
    const wsmpAttenuation = -(this.gain >> 16);
    if (wsmpAttenuation !== 0) zone.setGenerator(GeneratorTypes.initialAttenuation, wsmpAttenuation);
    zone.fineTuning = this.fineTune - sample.pitchCorrection;
    if (this.unityNote !== sample.originalKey) zone.setGenerator(GeneratorTypes.overridingRootKey, this.unityNote);
    if (loop) {
      const diffStart = loop.loopStart - sample.loopStart;
      const diffEnd = loop.loopStart + loop.loopLength - sample.loopEnd;
      if (diffStart !== 0) {
        const fine = diffStart % 32768;
        zone.setGenerator(GeneratorTypes.startloopAddrsOffset, fine);
        const coarse = Math.trunc(diffStart / 32768);
        if (coarse !== 0) zone.setGenerator(GeneratorTypes.startloopAddrsCoarseOffset, coarse);
      }
      if (diffEnd !== 0) {
        const fine = diffEnd % 32768;
        zone.setGenerator(GeneratorTypes.endloopAddrsOffset, fine);
        const coarse = Math.trunc(diffEnd / 32768);
        if (coarse !== 0) zone.setGenerator(GeneratorTypes.endloopAddrsCoarseOffset, coarse);
      }
    }
  }
  write() {
    const wsmpData = new IndexedByteArray(WSMP_SIZE + this.loops.length * WSMP_LOOP_SIZE);
    writeDword(wsmpData, WSMP_SIZE);
    writeWord(wsmpData, this.unityNote);
    writeWord(wsmpData, this.fineTune);
    writeDword(wsmpData, this.gain);
    writeDword(wsmpData, this.fulOptions);
    writeDword(wsmpData, this.loops.length);
    for (const loop of this.loops) {
      writeDword(wsmpData, WSMP_LOOP_SIZE);
      writeDword(wsmpData, loop.loopType);
      writeDword(wsmpData, loop.loopStart);
      writeDword(wsmpData, loop.loopLength);
    }
    return RIFFChunk.write("wsmp", wsmpData);
  }
};
var W_FORMAT_TAG = {
  PCM: 1,
  ALAW: 6
};
function readPCM$1(data, bytesPerSample) {
  const maxSampleValue = Math.pow(2, bytesPerSample * 8 - 1);
  const maxUnsigned = Math.pow(2, bytesPerSample * 8);
  let normalizationFactor;
  let isUnsigned = false;
  if (bytesPerSample === 1) {
    normalizationFactor = 128;
    isUnsigned = true;
  } else normalizationFactor = maxSampleValue;
  const sampleLength = data.length / bytesPerSample;
  const sampleData = new Float32Array(sampleLength);
  for (let i = 0; i < sampleData.length; i++) {
    let sample = readLittleEndianIndexed(data, bytesPerSample);
    if (isUnsigned) sampleData[i] = (sample - 128) / normalizationFactor;
    else {
      if (sample >= maxSampleValue) sample -= maxUnsigned;
      sampleData[i] = sample / normalizationFactor;
    }
  }
  return sampleData;
}
function readALAW(data, bytesPerSample) {
  const sampleLength = data.length / bytesPerSample;
  const sampleData = new Float32Array(sampleLength);
  for (let i = 0; i < sampleData.length; i++) {
    const input = readLittleEndianIndexed(data, bytesPerSample);
    let sample = input ^ 85;
    sample &= 127;
    const exponent = sample >> 4;
    let mantissa = sample & 15;
    if (exponent > 0) mantissa += 16;
    mantissa = (mantissa << 4) + 8;
    if (exponent > 1) mantissa = mantissa << exponent - 1;
    const s16sample = input > 127 ? mantissa : -mantissa;
    sampleData[i] = s16sample / 32768;
  }
  return sampleData;
}
var DLSSample = class extends BasicSample {
  /**
  * @param name
  * @param rate
  * @param pitch
  * @param pitchCorrection
  * @param loopStart sample data points
  * @param loopEnd sample data points
  * @param dataChunk
  * @param wFormatTag
  * @param bytesPerSample
  */
  constructor(name, rate, pitch2, pitchCorrection, loopStart, loopEnd, dataChunk, wFormatTag, bytesPerSample) {
    super(name, rate, pitch2, pitchCorrection, SampleTypes.monoSample, loopStart, loopEnd);
    __publicField(this, "wFormatTag");
    __publicField(this, "bytesPerSample");
    /**
    * Sample's raw data before decoding it, for formats other than 16-bit PCM.
    * 16-bit PCM is stored as s16le data in BasicSample.
    */
    __publicField(this, "rawData");
    this.dataOverridden = false;
    this.wFormatTag = wFormatTag;
    this.bytesPerSample = bytesPerSample;
    if (wFormatTag === W_FORMAT_TAG.PCM && bytesPerSample === 2) this.s16leData = dataChunk.data;
    else this.rawData = dataChunk.data;
  }
  get hasData() {
    return super.hasData || this.rawData !== void 0;
  }
  get sampleLength() {
    if (this.rawData && !this.audioData) return Math.floor(this.rawData.length / this.bytesPerSample);
    return super.sampleLength;
  }
  get storedForm() {
    if (this.rawData && !this.audioData) return "float32";
    return super.storedForm;
  }
  get canRedecode() {
    return this.rawData !== void 0 && !this.dataOverridden || super.canRedecode;
  }
  getStoredData() {
    if (this.rawData && !this.audioData) this.getAudioData();
    return super.getStoredData();
  }
  setStoredData(stored) {
    this.rawData = void 0;
    super.setStoredData(stored);
  }
  releaseData() {
    if (this.hasData) this.releasedForm = this.storedForm;
    this.cachedLength = this.sampleLength;
    this.rawData = void 0;
    super.releaseData();
  }
  getAudioData() {
    if (this.audioData) return this.audioData;
    if (!this.rawData) return super.getAudioData();
    let sampleData;
    switch (this.wFormatTag) {
      default:
        SpessaLog.warn(`Failed to decode sample. Unknown wFormatTag: ${this.wFormatTag}`);
        sampleData = new Float32Array(this.rawData.length / this.bytesPerSample);
        break;
      case W_FORMAT_TAG.PCM:
        sampleData = readPCM$1(this.rawData, this.bytesPerSample);
        break;
      case W_FORMAT_TAG.ALAW:
        sampleData = readALAW(this.rawData, this.bytesPerSample);
    }
    this.audioData = sampleData;
    return sampleData;
  }
  setAudioData(audioData, sampleRate) {
    this.rawData = void 0;
    super.setAudioData(audioData, sampleRate);
  }
  setCompressedData(data) {
    this.rawData = void 0;
    super.setCompressedData(data);
  }
  getRawData(allowVorbis) {
    if (this.rawData) return this.encodeS16LE();
    return super.getRawData(allowVorbis);
  }
};
var DownloadableSoundsSample = class DownloadableSoundsSample2 extends DLSVerifier {
  constructor(wFormatTag, bytesPerSample, sampleRate, dataChunk) {
    super();
    __publicField(this, "waveSample", new WaveSample());
    __publicField(this, "wFormatTag");
    __publicField(this, "bytesPerSample");
    __publicField(this, "sampleRate");
    __publicField(this, "dataChunk");
    __publicField(this, "name", "Unnamed sample");
    this.wFormatTag = wFormatTag;
    this.bytesPerSample = bytesPerSample;
    this.sampleRate = sampleRate;
    this.dataChunk = dataChunk;
  }
  static read(waveChunk) {
    const chunks = this.verifyAndReadList(waveChunk, "wave");
    const fmtChunk = chunks.find((c) => c.header === "fmt ");
    if (!fmtChunk) throw new Error("No fmt chunk in the wave file!");
    const wFormatTag = readLittleEndianIndexed(fmtChunk.data, 2);
    const channelsAmount = readLittleEndianIndexed(fmtChunk.data, 2);
    if (channelsAmount !== 1) throw new Error(`Only mono samples are supported. Fmt reports ${channelsAmount} channels.`);
    const sampleRate = readLittleEndianIndexed(fmtChunk.data, 4);
    readLittleEndianIndexed(fmtChunk.data, 4);
    readLittleEndianIndexed(fmtChunk.data, 2);
    const bytesPerSample = readLittleEndianIndexed(fmtChunk.data, 2) / 8;
    const dataChunk = chunks.find((c) => c.header === "data");
    if (!dataChunk) throw new Error("No data chunk in the WAVE chunk!");
    const sample = new DownloadableSoundsSample2(wFormatTag, bytesPerSample, sampleRate, new RIFFChunk("data", dataChunk.size, dataChunk.data.slice()));
    const waveInfo = RIFFChunk.findListType(chunks, "INFO");
    if (waveInfo) {
      let infoChunk = RIFFChunk.read(waveInfo.data);
      while (infoChunk.header !== "INAM" && waveInfo.data.currentIndex < waveInfo.data.length) infoChunk = RIFFChunk.read(waveInfo.data);
      if (infoChunk.header === "INAM") sample.name = readBinaryStringIndexed(infoChunk.data, infoChunk.size).trim();
    }
    const wsmpChunk = chunks.find((c) => c.header === "wsmp");
    if (wsmpChunk) sample.waveSample = WaveSample.read(wsmpChunk);
    return sample;
  }
  static fromSFSample(sample) {
    const raw = sample.getRawData(false);
    const dlsSample = new DownloadableSoundsSample2(1, 2, sample.sampleRate, new RIFFChunk("data", raw.length, new IndexedByteArray(raw.buffer, raw.byteOffset, raw.byteLength)));
    dlsSample.name = sample.name;
    dlsSample.waveSample = WaveSample.fromSFSample(sample);
    return dlsSample;
  }
  toSFSample(soundBank) {
    let originalKey = this.waveSample.unityNote;
    let pitchCorrection = this.waveSample.fineTune;
    const samplePitchSemitones = Math.trunc(pitchCorrection / 100);
    originalKey += samplePitchSemitones;
    pitchCorrection -= samplePitchSemitones * 100;
    let loopStart = 0;
    let loopEnd = 0;
    const loop = this.waveSample.loops[0];
    if (loop) {
      loopStart = loop.loopStart;
      loopEnd = loop.loopStart + loop.loopLength;
    }
    const sample = new DLSSample(this.name, this.sampleRate, originalKey, pitchCorrection, loopStart, loopEnd, this.dataChunk, this.wFormatTag, this.bytesPerSample);
    soundBank.addSamples(sample);
  }
  write() {
    const fmt = this.writeFmt();
    const wsmp = this.waveSample.write();
    const data = RIFFChunk.getParts("data", [this.dataChunk.data]);
    const inam = RIFFChunk.write("INAM", getStringBytes(this.name, true));
    const info = RIFFChunk.write("INFO", inam, false, true);
    SpessaLog.info(`%cSaved %c${this.name}%c successfully!`, ConsoleColors.recognized, ConsoleColors.value, ConsoleColors.recognized);
    return RIFFChunk.getParts("wave", [
      fmt,
      wsmp,
      ...data,
      info
    ], false, true);
  }
  writeFmt() {
    const fmtData = new IndexedByteArray(18);
    writeWord(fmtData, this.wFormatTag);
    writeWord(fmtData, 1);
    writeDword(fmtData, this.sampleRate);
    writeDword(fmtData, this.sampleRate * this.bytesPerSample);
    writeWord(fmtData, this.bytesPerSample);
    writeWord(fmtData, this.bytesPerSample * 8);
    return RIFFChunk.write("fmt ", fmtData);
  }
};
var ConnectionSource = class ConnectionSource2 {
  constructor(source = DLSSources.none, transform = ModulatorCurveTypes.linear, bipolar = false, invert = false) {
    __publicField(this, "source");
    __publicField(this, "transform");
    __publicField(this, "bipolar");
    __publicField(this, "invert");
    this.source = source;
    this.transform = transform;
    this.bipolar = bipolar;
    this.invert = invert;
  }
  get sourceName() {
    return Object.keys(DLSSources).find((k2) => DLSSources[k2] === this.source) ?? this.source.toString();
  }
  get transformName() {
    return Object.keys(ModulatorCurveTypes).find((k2) => ModulatorCurveTypes[k2] === this.transform) ?? this.transform.toString();
  }
  static copyFrom(inputSource) {
    return new ConnectionSource2(inputSource.source, inputSource.transform, inputSource.bipolar, inputSource.invert);
  }
  static fromSFSource(source) {
    let sourceEnum = void 0;
    if (source.isCC) switch (source.index) {
      case MIDIControllers.modulationWheel:
        sourceEnum = DLSSources.modulationWheel;
        break;
      case MIDIControllers.mainVolume:
        sourceEnum = DLSSources.volume;
        break;
      case MIDIControllers.pan:
        sourceEnum = DLSSources.pan;
        break;
      case MIDIControllers.expression:
        sourceEnum = DLSSources.expression;
        break;
      case MIDIControllers.chorusDepth:
        sourceEnum = DLSSources.chorus;
        break;
      case MIDIControllers.reverbDepth:
        sourceEnum = DLSSources.reverb;
    }
    else switch (source.index) {
      case ModulatorControllerSources.noController:
        sourceEnum = DLSSources.none;
        break;
      case ModulatorControllerSources.noteOnKeyNum:
        sourceEnum = DLSSources.keyNum;
        break;
      case ModulatorControllerSources.noteOnVelocity:
        sourceEnum = DLSSources.velocity;
        break;
      case ModulatorControllerSources.pitchWheel:
        sourceEnum = DLSSources.pitchWheel;
        break;
      case ModulatorControllerSources.pitchWheelRange:
        sourceEnum = DLSSources.pitchWheelRange;
        break;
      case ModulatorControllerSources.polyPressure:
        sourceEnum = DLSSources.polyPressure;
        break;
      case ModulatorControllerSources.channelPressure:
        sourceEnum = DLSSources.channelPressure;
    }
    if (sourceEnum === void 0 || source.curveType === ModulatorCurveTypes.custom) return;
    return new ConnectionSource2(sourceEnum, source.curveType, source.isBipolar, source.isNegative);
  }
  toString() {
    return `${this.sourceName} ${this.transformName} ${this.bipolar ? "bipolar" : "unipolar"} ${this.invert ? "inverted" : "positive"}`;
  }
  toTransformFlag() {
    return this.transform | (this.bipolar ? 1 : 0) << 4 | (this.invert ? 1 : 0) << 5;
  }
  toSFSource() {
    let sourceEnum;
    let isCC = false;
    switch (this.source) {
      default:
      case DLSSources.modLfo:
      case DLSSources.vibratoLfo:
      case DLSSources.coarseTune:
      case DLSSources.fineTune:
      case DLSSources.modEnv:
        return;
      case DLSSources.keyNum:
        sourceEnum = ModulatorControllerSources.noteOnKeyNum;
        break;
      case DLSSources.none:
        sourceEnum = ModulatorControllerSources.noController;
        break;
      case DLSSources.modulationWheel:
        sourceEnum = MIDIControllers.modulationWheel;
        isCC = true;
        break;
      case DLSSources.pan:
        sourceEnum = MIDIControllers.pan;
        isCC = true;
        break;
      case DLSSources.reverb:
        sourceEnum = MIDIControllers.reverbDepth;
        isCC = true;
        break;
      case DLSSources.chorus:
        sourceEnum = MIDIControllers.chorusDepth;
        isCC = true;
        break;
      case DLSSources.expression:
        sourceEnum = MIDIControllers.expression;
        isCC = true;
        break;
      case DLSSources.volume:
        sourceEnum = MIDIControllers.mainVolume;
        isCC = true;
        break;
      case DLSSources.velocity:
        sourceEnum = ModulatorControllerSources.noteOnVelocity;
        break;
      case DLSSources.polyPressure:
        sourceEnum = ModulatorControllerSources.polyPressure;
        break;
      case DLSSources.channelPressure:
        sourceEnum = ModulatorControllerSources.channelPressure;
        break;
      case DLSSources.pitchWheel:
        sourceEnum = ModulatorControllerSources.pitchWheel;
        break;
      case DLSSources.pitchWheelRange:
        sourceEnum = ModulatorControllerSources.pitchWheelRange;
    }
    if (sourceEnum === void 0) return;
    return new ModulatorSource(sourceEnum, this.transform, isCC, this.bipolar, this.invert);
  }
};
var DEFAULT_DLS_REVERB = new DecodedModulator(219, 0, GeneratorTypes.reverbEffectsSend, 1e3, 0);
var DEFAULT_DLS_CHORUS = new DecodedModulator(221, 0, GeneratorTypes.chorusEffectsSend, 1e3, 0);
var invalidGeneratorTypes = /* @__PURE__ */ new Set([
  GeneratorTypes.sampleModes,
  GeneratorTypes.initialAttenuation,
  GeneratorTypes.keyRange,
  GeneratorTypes.velRange,
  GeneratorTypes.sampleID,
  GeneratorTypes.fineTune,
  GeneratorTypes.coarseTune,
  GeneratorTypes.startAddrsOffset,
  GeneratorTypes.startAddrsCoarseOffset,
  GeneratorTypes.endAddrOffset,
  GeneratorTypes.endAddrsCoarseOffset,
  GeneratorTypes.startloopAddrsOffset,
  GeneratorTypes.startloopAddrsCoarseOffset,
  GeneratorTypes.endloopAddrsOffset,
  GeneratorTypes.endloopAddrsCoarseOffset,
  GeneratorTypes.overridingRootKey,
  GeneratorTypes.exclusiveClass
]);
var ConnectionBlock = class ConnectionBlock2 {
  constructor(source = new ConnectionSource(), control = new ConnectionSource(), destination, transform, scale) {
    /**
    * Like SF2 modulator source.
    */
    __publicField(this, "source");
    /**
    * Like SF2 modulator secondary source.
    */
    __publicField(this, "control");
    /**
    * Like SF2 destination.
    */
    __publicField(this, "destination");
    /**
    * Like SF2 amount, but long (32-bit) instead of short.
    */
    __publicField(this, "scale");
    /**
    * Like SF2 source transforms.
    */
    __publicField(this, "transform");
    this.source = source;
    this.control = control;
    this.destination = destination;
    this.transform = transform;
    this.scale = scale;
  }
  get isStaticParameter() {
    return this.source.source === DLSSources.none && this.control.source === DLSSources.none;
  }
  get shortScale() {
    return this.scale >> 16;
  }
  get transformName() {
    return Object.keys(ModulatorCurveTypes).find((k2) => ModulatorCurveTypes[k2] === this.transform) ?? this.transform.toString();
  }
  get destinationName() {
    return Object.keys(DLSDestinations).find((k2) => DLSDestinations[k2] === this.destination) ?? this.destination.toString();
  }
  static read(artData) {
    const usSource = readLittleEndianIndexed(artData, 2);
    const usControl = readLittleEndianIndexed(artData, 2);
    const usDestination = readLittleEndianIndexed(artData, 2);
    const usTransform = readLittleEndianIndexed(artData, 2);
    const lScale = readLittleEndianIndexed(artData, 4) | 0;
    const transform = usTransform & 15;
    const control = new ConnectionSource(usControl, usTransform >> 4 & 15, bitMaskToBool(usTransform, 8), bitMaskToBool(usTransform, 9));
    const source = new ConnectionSource(usSource, usTransform >> 10 & 15, bitMaskToBool(usTransform, 14), bitMaskToBool(usTransform, 15));
    return new ConnectionBlock2(source, control, usDestination, transform, lScale);
  }
  static fromSFModulator(modulator, articulation) {
    const failed = (msg) => {
      SpessaLog.warn(`Failed converting SF modulator into DLS:
 ${modulator.toString()} 
(${msg})`);
    };
    const m = withoutModulationDepth(modulator);
    if (!m) {
      failed("Modulation Depth Range is not supported");
      return;
    }
    if (m.transformType !== 0) {
      failed("Absolute transform type is not supported");
      return;
    }
    if (Modulator.isIdentical(m, DEFAULT_DLS_CHORUS, true) || Modulator.isIdentical(m, DEFAULT_DLS_REVERB, true)) return;
    if (m.transformAmount === 0 && m.destination === GeneratorTypes.filterQOffset && m.primarySource.isController(MIDIControllers.filterResonance)) return;
    let source = ConnectionSource.fromSFSource(m.primarySource);
    if (!source) {
      failed("Invalid primary source");
      return;
    }
    let control = ConnectionSource.fromSFSource(m.secondarySource);
    if (!control) {
      failed("Invalid secondary source");
      return;
    }
    const dlsDestination = ConnectionBlock2.fromSFDestination(m.destination, m.transformAmount, true);
    if (dlsDestination === void 0) {
      failed("Invalid destination");
      return;
    }
    let amount = m.transformAmount;
    let destination;
    if (typeof dlsDestination === "number") destination = dlsDestination;
    else {
      destination = dlsDestination.destination;
      amount = dlsDestination.amount;
      if (dlsDestination.source !== DLSSources.none) {
        if (control.source !== DLSSources.none && source.source !== DLSSources.none) {
          failed("Articulation generators with secondary source are not supported");
          return;
        }
        if (source.source !== DLSSources.none) control = source;
        source = new ConnectionSource(dlsDestination.source, ModulatorCurveTypes.linear, dlsDestination.isBipolar);
      }
    }
    const bloc = new ConnectionBlock2(source, control, destination, 0, amount << 16);
    articulation.connectionBlocks.push(bloc);
  }
  static copyFrom(inputBlock) {
    return new ConnectionBlock2(ConnectionSource.copyFrom(inputBlock.source), ConnectionSource.copyFrom(inputBlock.control), inputBlock.destination, inputBlock.transform, inputBlock.scale);
  }
  static fromSFGenerator(generator, articulation) {
    if (invalidGeneratorTypes.has(generator.type)) return;
    const failed = (msg) => {
      SpessaLog.warn(`Failed converting SF2 generator into DLS:
 ${generator.toString()} 
(${msg})`);
    };
    const dlsDestination = ConnectionBlock2.fromSFDestination(generator.type, generator.value);
    if (dlsDestination === void 0) {
      failed("Invalid type");
      return;
    }
    const source = new ConnectionSource();
    let destination;
    let amount = generator.value;
    if (typeof dlsDestination === "number") destination = dlsDestination;
    else {
      destination = dlsDestination.destination;
      amount = dlsDestination.amount;
      source.source = dlsDestination.source;
      source.bipolar = dlsDestination.isBipolar;
    }
    articulation.connectionBlocks.push(new ConnectionBlock2(source, new ConnectionSource(), destination, 0, amount << 16));
  }
  /**
  * Converts an SF2 generator type into a DLS destination, with the converted amount if needed.
  * @param dest The SF2 generator type.
  * @param amount The generator value or the modulator amount.
  * @param isModulator If the amount is a relative modulator amount rather than an absolute generator value.
  */
  static fromSFDestination(dest, amount, isModulator = false) {
    switch (dest) {
      default:
        return;
      case GeneratorTypes.initialAttenuation:
        return {
          destination: DLSDestinations.gain,
          amount: -amount,
          isBipolar: false,
          source: DLSSources.none
        };
      case GeneratorTypes.fineTune:
        return DLSDestinations.pitch;
      case GeneratorTypes.pan:
        return DLSDestinations.pan;
      case GeneratorTypes.keyNum:
        return DLSDestinations.keyNum;
      case GeneratorTypes.reverbEffectsSend:
        return DLSDestinations.reverbSend;
      case GeneratorTypes.chorusEffectsSend:
        return DLSDestinations.chorusSend;
      case GeneratorTypes.freqModLFO:
        return DLSDestinations.modLfoFreq;
      case GeneratorTypes.delayModLFO:
        return DLSDestinations.modLfoDelay;
      case GeneratorTypes.delayVibLFO:
        return DLSDestinations.vibLfoDelay;
      case GeneratorTypes.freqVibLFO:
        return DLSDestinations.vibLfoFreq;
      case GeneratorTypes.delayVolEnv:
        return DLSDestinations.volEnvDelay;
      case GeneratorTypes.attackVolEnv:
        return DLSDestinations.volEnvAttack;
      case GeneratorTypes.holdVolEnv:
        return DLSDestinations.volEnvHold;
      case GeneratorTypes.decayVolEnv:
        return DLSDestinations.volEnvDecay;
      case GeneratorTypes.sustainVolEnv:
        return {
          destination: DLSDestinations.volEnvSustain,
          amount: isModulator ? -amount : 1e3 - amount,
          isBipolar: false,
          source: DLSSources.none
        };
      case GeneratorTypes.releaseVolEnv:
        return DLSDestinations.volEnvRelease;
      case GeneratorTypes.delayModEnv:
        return DLSDestinations.modEnvDelay;
      case GeneratorTypes.attackModEnv:
        return DLSDestinations.modEnvAttack;
      case GeneratorTypes.holdModEnv:
        return DLSDestinations.modEnvHold;
      case GeneratorTypes.decayModEnv:
        return DLSDestinations.modEnvDecay;
      case GeneratorTypes.sustainModEnv:
        return {
          destination: DLSDestinations.modEnvSustain,
          amount: isModulator ? -amount : 1e3 - amount,
          isBipolar: false,
          source: DLSSources.none
        };
      case GeneratorTypes.releaseModEnv:
        return DLSDestinations.modEnvRelease;
      case GeneratorTypes.initialFilterFc:
        return DLSDestinations.filterCutoff;
      case GeneratorTypes.initialFilterQ:
        return DLSDestinations.filterQ;
      case GeneratorTypes.modEnvToFilterFc:
        return {
          source: DLSSources.modEnv,
          destination: DLSDestinations.filterCutoff,
          amount,
          isBipolar: false
        };
      case GeneratorTypes.modEnvToPitch:
        return {
          source: DLSSources.modEnv,
          destination: DLSDestinations.pitch,
          amount,
          isBipolar: false
        };
      case GeneratorTypes.modLfoToFilterFc:
        return {
          source: DLSSources.modLfo,
          destination: DLSDestinations.filterCutoff,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.modLfoToVolume:
        return {
          source: DLSSources.modLfo,
          destination: DLSDestinations.gain,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.modLfoToPitch:
        return {
          source: DLSSources.modLfo,
          destination: DLSDestinations.pitch,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.vibLfoToPitch:
        return {
          source: DLSSources.vibratoLfo,
          destination: DLSDestinations.pitch,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.keyNumToVolEnvHold:
        return {
          source: DLSSources.keyNum,
          destination: DLSDestinations.volEnvHold,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.keyNumToVolEnvDecay:
        return {
          source: DLSSources.keyNum,
          destination: DLSDestinations.volEnvDecay,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.keyNumToModEnvHold:
        return {
          source: DLSSources.keyNum,
          destination: DLSDestinations.modEnvHold,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.keyNumToModEnvDecay:
        return {
          source: DLSSources.keyNum,
          destination: DLSDestinations.modEnvDecay,
          amount,
          isBipolar: true
        };
      case GeneratorTypes.scaleTuning:
        return {
          source: DLSSources.keyNum,
          destination: DLSDestinations.pitch,
          amount: amount * 128,
          isBipolar: false
        };
    }
  }
  toString() {
    return `Source: ${this.source.toString()},
Control: ${this.control.toString()},
Scale: ${this.scale} >> 16 = ${this.shortScale},
Output transform: ${this.transformName}
Destination: ${this.destinationName}`;
  }
  write() {
    const out = new IndexedByteArray(12);
    writeWord(out, this.source.source);
    writeWord(out, this.control.source);
    writeWord(out, this.destination);
    writeWord(out, this.transform | this.control.toTransformFlag() << 4 | this.source.toTransformFlag() << 10);
    writeDword(out, this.scale);
    return out;
  }
  toSFGenerator(zone) {
    const destination = this.destination;
    const value = this.shortScale;
    switch (destination) {
      default:
        SpessaLog.info(`%cFailed converting DLS articulator into SF generator: %c${this.toString()}%c
(invalid destination)`, ConsoleColors.warn, ConsoleColors.value, ConsoleColors.unrecognized);
        return;
      case DLSDestinations.keyNum:
        zone.setGenerator(GeneratorTypes.keyNum, value);
        break;
      case DLSDestinations.pan:
        zone.setGenerator(GeneratorTypes.pan, value);
        break;
      case DLSDestinations.gain:
        zone.addToGenerator(GeneratorTypes.initialAttenuation, -value);
        break;
      case DLSDestinations.filterCutoff:
        zone.setGenerator(GeneratorTypes.initialFilterFc, value);
        break;
      case DLSDestinations.filterQ:
        zone.setGenerator(GeneratorTypes.initialFilterQ, value);
        break;
      case DLSDestinations.modLfoFreq:
        zone.setGenerator(GeneratorTypes.freqModLFO, value);
        break;
      case DLSDestinations.modLfoDelay:
        zone.setGenerator(GeneratorTypes.delayModLFO, value);
        break;
      case DLSDestinations.vibLfoFreq:
        zone.setGenerator(GeneratorTypes.freqVibLFO, value);
        break;
      case DLSDestinations.vibLfoDelay:
        zone.setGenerator(GeneratorTypes.delayVibLFO, value);
        break;
      case DLSDestinations.volEnvDelay:
        zone.setGenerator(GeneratorTypes.delayVolEnv, value);
        break;
      case DLSDestinations.volEnvAttack:
        zone.setGenerator(GeneratorTypes.attackVolEnv, value);
        break;
      case DLSDestinations.volEnvHold:
        zone.setGenerator(GeneratorTypes.holdVolEnv, value);
        break;
      case DLSDestinations.volEnvDecay:
        zone.setGenerator(GeneratorTypes.decayVolEnv, value);
        break;
      case DLSDestinations.volEnvRelease:
        zone.setGenerator(GeneratorTypes.releaseVolEnv, value);
        break;
      case DLSDestinations.volEnvSustain:
        zone.setGenerator(GeneratorTypes.sustainVolEnv, 1e3 - value);
        break;
      case DLSDestinations.modEnvDelay:
        zone.setGenerator(GeneratorTypes.delayModEnv, value);
        break;
      case DLSDestinations.modEnvAttack:
        zone.setGenerator(GeneratorTypes.attackModEnv, value);
        break;
      case DLSDestinations.modEnvHold:
        zone.setGenerator(GeneratorTypes.holdModEnv, value);
        break;
      case DLSDestinations.modEnvDecay:
        zone.setGenerator(GeneratorTypes.decayModEnv, value);
        break;
      case DLSDestinations.modEnvRelease:
        zone.setGenerator(GeneratorTypes.releaseModEnv, value);
        break;
      case DLSDestinations.modEnvSustain:
        zone.setGenerator(GeneratorTypes.sustainModEnv, 1e3 - value);
        break;
      case DLSDestinations.reverbSend:
        zone.setGenerator(GeneratorTypes.reverbEffectsSend, value);
        break;
      case DLSDestinations.chorusSend:
        zone.setGenerator(GeneratorTypes.chorusEffectsSend, value);
        break;
      case DLSDestinations.pitch:
        zone.fineTuning += value;
    }
  }
  toSFModulator(zone) {
    let amount = this.shortScale;
    let modulatorDestination;
    let primarySource;
    let secondarySource = new ModulatorSource();
    const specialDestination = this.toCombinedSFDestination();
    if (specialDestination) {
      modulatorDestination = specialDestination;
      const controlSF = this.control.toSFSource();
      if (!controlSF) {
        this.failedConversion("Invalid control");
        return;
      }
      primarySource = controlSF;
    } else {
      const convertedDestination = this.toSFDestination();
      if (!convertedDestination) {
        this.failedConversion("Invalid destination");
        return;
      }
      if (typeof convertedDestination === "object") {
        amount = convertedDestination.newAmount;
        modulatorDestination = convertedDestination.gen;
      } else modulatorDestination = convertedDestination;
      const convertedPrimary = this.source.toSFSource();
      if (!convertedPrimary) {
        this.failedConversion("Invalid source");
        return;
      }
      primarySource = convertedPrimary;
      const convertedSecondary = this.control.toSFSource();
      if (!convertedSecondary) {
        this.failedConversion("Invalid control");
        return;
      }
      secondarySource = convertedSecondary;
    }
    if (this.transform !== ModulatorCurveTypes.linear && primarySource.curveType === ModulatorCurveTypes.linear) primarySource.curveType = this.transform;
    if (modulatorDestination === GeneratorTypes.initialAttenuation) {
      if (this.source.source === DLSSources.velocity || this.source.source === DLSSources.volume || this.source.source === DLSSources.expression) primarySource.isNegative = true;
      amount = Math.min(960, Math.max(-960, amount));
    }
    const mod = new Modulator(primarySource, secondarySource, modulatorDestination, amount, 0);
    if (specialDestination) followModulationDepth(mod);
    zone.addModulators(mod);
  }
  /**
  * Checks for an SF generator that consists of DLS source and destination (such as mod LFO and pitch)
  * @returns either a matching SF generator or nothing.
  */
  toCombinedSFDestination() {
    const source = this.source.source;
    const destination = this.destination;
    if (source === DLSSources.vibratoLfo && destination === DLSDestinations.pitch) return GeneratorTypes.vibLfoToPitch;
    else if (source === DLSSources.modLfo && destination === DLSDestinations.pitch) return GeneratorTypes.modLfoToPitch;
    else if (source === DLSSources.modLfo && destination === DLSDestinations.filterCutoff) return GeneratorTypes.modLfoToFilterFc;
    else if (source === DLSSources.modLfo && destination === DLSDestinations.gain) return GeneratorTypes.modLfoToVolume;
    else if (source === DLSSources.modEnv && destination === DLSDestinations.filterCutoff) return GeneratorTypes.modEnvToFilterFc;
    else if (source === DLSSources.modEnv && destination === DLSDestinations.pitch) return GeneratorTypes.modEnvToPitch;
    else return;
  }
  failedConversion(msg) {
    SpessaLog.info(`%cFailed converting DLS articulator into SF2:
 %c${this.toString()}%c
(${msg})`, ConsoleColors.warn, ConsoleColors.value, ConsoleColors.unrecognized);
  }
  /**
  * Converts DLS destination of this block to an SF2 one, also with the correct amount.
  * @private
  */
  toSFDestination() {
    const amount = this.shortScale;
    switch (this.destination) {
      default:
      case DLSDestinations.none:
        return;
      case DLSDestinations.pan:
        return GeneratorTypes.pan;
      case DLSDestinations.gain:
        return {
          gen: GeneratorTypes.initialAttenuation,
          newAmount: -amount
        };
      case DLSDestinations.pitch:
        return GeneratorTypes.fineTune;
      case DLSDestinations.keyNum:
        return GeneratorTypes.keyNum;
      case DLSDestinations.volEnvDelay:
        return GeneratorTypes.delayVolEnv;
      case DLSDestinations.volEnvAttack:
        return GeneratorTypes.attackVolEnv;
      case DLSDestinations.volEnvHold:
        return GeneratorTypes.holdVolEnv;
      case DLSDestinations.volEnvDecay:
        return GeneratorTypes.decayVolEnv;
      case DLSDestinations.volEnvSustain:
        return {
          gen: GeneratorTypes.sustainVolEnv,
          newAmount: -amount
        };
      case DLSDestinations.volEnvRelease:
        return GeneratorTypes.releaseVolEnv;
      case DLSDestinations.modEnvDelay:
        return GeneratorTypes.delayModEnv;
      case DLSDestinations.modEnvAttack:
        return GeneratorTypes.attackModEnv;
      case DLSDestinations.modEnvHold:
        return GeneratorTypes.holdModEnv;
      case DLSDestinations.modEnvDecay:
        return GeneratorTypes.decayModEnv;
      case DLSDestinations.modEnvSustain:
        return {
          gen: GeneratorTypes.sustainModEnv,
          newAmount: -amount
        };
      case DLSDestinations.modEnvRelease:
        return GeneratorTypes.releaseModEnv;
      case DLSDestinations.filterCutoff:
        return GeneratorTypes.initialFilterFc;
      case DLSDestinations.filterQ:
        return GeneratorTypes.initialFilterQ;
      case DLSDestinations.chorusSend:
        return GeneratorTypes.chorusEffectsSend;
      case DLSDestinations.reverbSend:
        return GeneratorTypes.reverbEffectsSend;
      case DLSDestinations.modLfoFreq:
        return GeneratorTypes.freqModLFO;
      case DLSDestinations.modLfoDelay:
        return GeneratorTypes.delayModLFO;
      case DLSDestinations.vibLfoFreq:
        return GeneratorTypes.freqVibLFO;
      case DLSDestinations.vibLfoDelay:
        return GeneratorTypes.delayVibLFO;
    }
  }
};
var DownloadableSoundsArticulation = class extends DLSVerifier {
  constructor() {
    super(...arguments);
    __publicField(this, "connectionBlocks", new Array());
    __publicField(this, "mode", "dls2");
  }
  get length() {
    return this.connectionBlocks.length;
  }
  copyFrom(inputArticulation) {
    this.mode = inputArticulation.mode;
    for (const block of inputArticulation.connectionBlocks) this.connectionBlocks.push(ConnectionBlock.copyFrom(block));
  }
  fromSFZone(z) {
    this.mode = "dls2";
    const zone = new BasicZone();
    zone.copyFrom(z);
    for (const relativeGenerator of zone.generators) {
      let absoluteCounterpart;
      switch (relativeGenerator.type) {
        default:
          continue;
        case GeneratorTypes.keyNumToVolEnvDecay:
          absoluteCounterpart = GeneratorTypes.decayVolEnv;
          break;
        case GeneratorTypes.keyNumToVolEnvHold:
          absoluteCounterpart = GeneratorTypes.holdVolEnv;
          break;
        case GeneratorTypes.keyNumToModEnvDecay:
          absoluteCounterpart = GeneratorTypes.decayModEnv;
          break;
        case GeneratorTypes.keyNumToModEnvHold:
          absoluteCounterpart = GeneratorTypes.holdModEnv;
      }
      const absoluteValue = zone.getGenerator(absoluteCounterpart, void 0);
      const dlsRelative = relativeGenerator.value * -128;
      if (absoluteValue === void 0) continue;
      const newAbsolute = absoluteValue - 60 / 128 * dlsRelative;
      zone.setGenerator(relativeGenerator.type, dlsRelative, false);
      zone.setGenerator(absoluteCounterpart, newAbsolute, false);
    }
    for (const generator of zone.generators) ConnectionBlock.fromSFGenerator(generator, this);
    for (const modulator of zone.modulators) ConnectionBlock.fromSFModulator(modulator, this);
  }
  /**
  * Reads the articulation from a chunk list.
  * @param chunks Chunk list for the region/instrument (containing lar2 or lart)
  */
  read(chunks) {
    const lart = RIFFChunk.findListType(chunks, "lart");
    const lar2 = RIFFChunk.findListType(chunks, "lar2");
    if (lart) {
      this.mode = "dls1";
      while (lart.data.currentIndex < lart.data.length) {
        const chunk = RIFFChunk.read(lart.data);
        if (chunk.header !== "art1" && chunk.header !== "art2") continue;
        const artData = chunk.data;
        const cbSize = readLittleEndianIndexed(artData, 4);
        if (cbSize !== 8) SpessaLog.warn(`CbSize in articulation mismatch. Expected 8, got ${cbSize}`);
        const connectionsAmount = readLittleEndianIndexed(artData, 4);
        for (let i = 0; i < connectionsAmount; i++) this.connectionBlocks.push(ConnectionBlock.read(artData));
      }
    } else if (lar2) {
      this.mode = "dls2";
      while (lar2.data.currentIndex < lar2.data.length) {
        const chunk = RIFFChunk.read(lar2.data);
        if (chunk.header !== "art1" && chunk.header !== "art2") continue;
        const artData = chunk.data;
        const cbSize = readLittleEndianIndexed(artData, 4);
        if (cbSize !== 8) SpessaLog.warn(`CbSize in articulation mismatch. Expected 8, got ${cbSize}`);
        const connectionsAmount = readLittleEndianIndexed(artData, 4);
        for (let i = 0; i < connectionsAmount; i++) this.connectionBlocks.push(ConnectionBlock.read(artData));
      }
    }
  }
  /**
  * Note: this writes "lar2", not just "art2"
  */
  write() {
    const art2Data = new IndexedByteArray(8);
    writeDword(art2Data, 8);
    writeDword(art2Data, this.connectionBlocks.length);
    const out = this.connectionBlocks.map((a2) => a2.write());
    const art2 = RIFFChunk.getParts(this.mode === "dls2" ? "art2" : "art1", [art2Data, ...out]);
    return RIFFChunk.getParts(this.mode === "dls2" ? "lar2" : "lart", art2, false, true);
  }
  /**
  * Converts DLS articulation into an SF zone.
  * @param zone The zone to write to.
  */
  toSFZone(zone) {
    const applyKeyToCorrection = (value, keyToGen, realGen, dlsDestination) => {
      const keyToGenValue = value / -128;
      zone.setGenerator(keyToGen, keyToGenValue);
      if (keyToGenValue <= 120) {
        const correction = Math.round(60 / 128 * value);
        const realValueConnection = this.connectionBlocks.find((block) => block.isStaticParameter && block.destination === dlsDestination);
        if (realValueConnection) zone.setGenerator(realGen, correction + realValueConnection.shortScale);
      }
    };
    for (const connection of this.connectionBlocks) {
      const amount = connection.shortScale;
      const source = connection.source.source;
      const control = connection.control.source;
      const destination = connection.destination;
      if (connection.isStaticParameter) {
        connection.toSFGenerator(zone);
        continue;
      }
      if (control === DLSSources.none) {
        if (source === DLSSources.keyNum) {
          if (destination === DLSDestinations.pitch) {
            zone.setGenerator(GeneratorTypes.scaleTuning, amount / 128);
            continue;
          }
          if (destination === DLSDestinations.modEnvHold || destination === DLSDestinations.modEnvDecay || destination === DLSDestinations.volEnvHold || destination === DLSDestinations.volEnvDecay) continue;
        } else {
          const specialGen = connection.toCombinedSFDestination();
          if (specialGen) {
            zone.setGenerator(specialGen, amount);
            continue;
          }
        }
      }
      connection.toSFModulator(zone);
    }
    for (const connection of this.connectionBlocks) {
      if (connection.source.source !== DLSSources.keyNum) continue;
      const generatorAmount = connection.shortScale;
      switch (connection.destination) {
        default:
          break;
        case DLSDestinations.volEnvHold:
          applyKeyToCorrection(generatorAmount, GeneratorTypes.keyNumToVolEnvHold, GeneratorTypes.holdVolEnv, DLSDestinations.volEnvHold);
          break;
        case DLSDestinations.volEnvDecay:
          applyKeyToCorrection(generatorAmount, GeneratorTypes.keyNumToVolEnvDecay, GeneratorTypes.decayVolEnv, DLSDestinations.volEnvDecay);
          break;
        case DLSDestinations.modEnvHold:
          applyKeyToCorrection(generatorAmount, GeneratorTypes.keyNumToModEnvHold, GeneratorTypes.holdModEnv, DLSDestinations.modEnvHold);
          break;
        case DLSDestinations.modEnvDecay:
          applyKeyToCorrection(generatorAmount, GeneratorTypes.keyNumToModEnvDecay, GeneratorTypes.decayModEnv, DLSDestinations.modEnvDecay);
      }
    }
    if (this.mode === "dls1") {
      zone.setGenerator(GeneratorTypes.delayVibLFO, zone.getGenerator(GeneratorTypes.delayModLFO, null));
      zone.setGenerator(GeneratorTypes.freqVibLFO, zone.getGenerator(GeneratorTypes.freqModLFO, null));
      zone.setGenerator(GeneratorTypes.vibLfoToPitch, zone.getGenerator(GeneratorTypes.modLfoToPitch, null));
      zone.setGenerator(GeneratorTypes.modLfoToPitch, null);
      for (const mod of zone.modulators) if (mod.destination === GeneratorTypes.modLfoToPitch) mod.destination = GeneratorTypes.vibLfoToPitch;
    }
  }
};
var WaveLink = class WaveLink2 {
  constructor(tableIndex) {
    /**
    * Specifies the channel placement of the sample. This is used to place mono sounds within a
    * stereo pair or for multi-track placement. Each bit position within the ulChannel field specifies
    * a channel placement with bit 0 specifying a mono sample or the left channel of a stereo file.
    */
    __publicField(this, "channel", 1);
    /**
    * Specifies the 0 based index of the cue entry in the wave pool table.
    */
    __publicField(this, "tableIndex");
    /**
    * Specifies flag options for this wave link. All bits not defined must be set to 0.
    */
    __publicField(this, "fusOptions", 0);
    /**
    * Specifies a group number for samples which are phase locked. All waves in a set of wave
    * links with the same group are phase locked and follow the wave in the group with the
    * F_WAVELINK_PHASE_MASTER flag set. If a wave is not a member of a phase locked
    * group, this value should be set to 0.
    */
    __publicField(this, "phaseGroup", 0);
    this.tableIndex = tableIndex;
  }
  static copyFrom(waveLink) {
    const wlnk = new WaveLink2(waveLink.tableIndex);
    wlnk.channel = waveLink.channel;
    wlnk.phaseGroup = waveLink.phaseGroup;
    wlnk.fusOptions = waveLink.fusOptions;
    return wlnk;
  }
  static read(chunk) {
    const fusOptions = readLittleEndianIndexed(chunk.data, 2);
    const phaseGroup = readLittleEndianIndexed(chunk.data, 2);
    const ulChannel = readLittleEndianIndexed(chunk.data, 4);
    const ulTableIndex = readLittleEndianIndexed(chunk.data, 4);
    const wlnk = new WaveLink2(ulTableIndex);
    wlnk.channel = ulChannel;
    wlnk.fusOptions = fusOptions;
    wlnk.phaseGroup = phaseGroup;
    return wlnk;
  }
  static fromSFZone(samples, zone) {
    const index = samples.indexOf(zone.sample);
    if (index === -1) throw new Error(`Wave link error: Sample ${zone.sample.name} does not exist in the sample list.`);
    const waveLink = new WaveLink2(index);
    switch (zone.sample.sampleType) {
      default:
      case SampleTypes.leftSample:
      case SampleTypes.monoSample:
        waveLink.channel = 1;
        break;
      case SampleTypes.rightSample:
        waveLink.channel = 2;
    }
    return waveLink;
  }
  write() {
    const wlnkData = new IndexedByteArray(12);
    writeWord(wlnkData, this.fusOptions);
    writeWord(wlnkData, this.phaseGroup);
    writeDword(wlnkData, this.channel);
    writeDword(wlnkData, this.tableIndex);
    return RIFFChunk.write("wlnk", wlnkData);
  }
};
var DownloadableSoundsRegion = class DownloadableSoundsRegion2 extends DLSVerifier {
  constructor(waveLink, waveSample) {
    super();
    __publicField(this, "articulation", new DownloadableSoundsArticulation());
    /**
    * Specifies the key range for this region.
    */
    __publicField(this, "keyRange", {
      min: 0,
      max: 127
    });
    /**
    * Specifies the velocity range for this region.
    */
    __publicField(this, "velRange", {
      min: 0,
      max: 127
    });
    /**
    * Specifies the key group for a drum instrument. Key group values allow multiple regions
    * within a drum instrument to belong to the same "key group." If a synthesis engine is
    * instructed to play a note with a key group setting and any other notes are currently playing
    * with this same key group, then the synthesis engine should turn off all notes with the same
    * key group value as soon as possible.
    */
    __publicField(this, "keyGroup", 0);
    /**
    * Specifies flag options for the synthesis of this region.
    */
    __publicField(this, "fusOptions", 0);
    /**
    * Indicates the layer of this region for editing purposes. This field facilitates the
    * organization of overlapping regions into layers for display to the user of a DLS sound editor.
    * For example, if a piano sound and a string section are overlapped to create a piano/string pad,
    * all the regions of the piano might be labeled as layer 1, and all the regions of the string
    * section might be labeled as layer 2
    */
    __publicField(this, "usLayer", 0);
    __publicField(this, "waveSample");
    __publicField(this, "waveLink");
    this.waveSample = waveSample;
    this.waveLink = waveLink;
  }
  static copyFrom(inputRegion) {
    const outputRegion = new DownloadableSoundsRegion2(WaveLink.copyFrom(inputRegion.waveLink), WaveSample.copyFrom(inputRegion.waveSample));
    outputRegion.keyGroup = inputRegion.keyGroup;
    outputRegion.keyRange = { ...inputRegion.keyRange };
    outputRegion.velRange = { ...inputRegion.velRange };
    outputRegion.usLayer = inputRegion.usLayer;
    outputRegion.fusOptions = inputRegion.fusOptions;
    outputRegion.articulation.copyFrom(inputRegion.articulation);
    return outputRegion;
  }
  static read(samples, chunk) {
    const regionChunks = this.verifyAndReadList(chunk, "rgn ", "rgn2");
    const waveSampleChunk = regionChunks.find((c) => c.header === "wsmp");
    let waveSample = waveSampleChunk ? WaveSample.read(waveSampleChunk) : void 0;
    const waveLinkChunk = regionChunks.find((c) => c.header === "wlnk");
    if (!waveLinkChunk) {
      SpessaLog.warn("Invalid DLS region: missing 'wlnk' chunk! Discarding...");
      return;
    }
    const waveLink = WaveLink.read(waveLinkChunk);
    const regionHeader = regionChunks.find((c) => c.header === "rgnh");
    if (!regionHeader) {
      SpessaLog.warn("Invalid DLS region: missing 'rgnh' chunk! Discarding...");
      return;
    }
    const sample = samples[waveLink.tableIndex];
    if (!sample) DownloadableSoundsRegion2.parsingError(`Invalid sample index: ${waveLink.tableIndex}. Samples available: ${samples.length}`);
    waveSample ?? (waveSample = sample.waveSample);
    const region = new DownloadableSoundsRegion2(waveLink, waveSample);
    const keyMin = readLittleEndianIndexed(regionHeader.data, 2);
    const keyMax = readLittleEndianIndexed(regionHeader.data, 2);
    let velMin = readLittleEndianIndexed(regionHeader.data, 2);
    let velMax = readLittleEndianIndexed(regionHeader.data, 2);
    if (velMin === 0 && velMax === 0) {
      velMax = 127;
      velMin = 0;
    }
    region.keyRange.max = keyMax;
    region.keyRange.min = keyMin;
    region.velRange.max = velMax;
    region.velRange.min = velMin;
    region.fusOptions = readLittleEndianIndexed(regionHeader.data, 2);
    region.keyGroup = readLittleEndianIndexed(regionHeader.data, 2);
    if (regionHeader.data.length - regionHeader.data.currentIndex >= 2) region.usLayer = readLittleEndianIndexed(regionHeader.data, 2);
    region.articulation.read(regionChunks);
    return region;
  }
  static fromSFZone(zone, samples) {
    const waveSample = WaveSample.fromSFZone(zone);
    const waveLink = WaveLink.fromSFZone(samples, zone);
    const region = new DownloadableSoundsRegion2(waveLink, waveSample);
    region.keyRange.min = Math.max(zone.keyRange.min, 0);
    region.keyRange.max = zone.keyRange.max;
    region.velRange.min = Math.max(zone.velRange.min, 0);
    region.velRange.max = zone.velRange.max;
    region.keyGroup = zone.getGenerator(GeneratorTypes.exclusiveClass, 0);
    region.articulation.fromSFZone(zone);
    return region;
  }
  write() {
    const chunks = [
      this.writeHeader(),
      this.waveSample.write(),
      this.waveLink.write(),
      ...this.articulation.write()
    ];
    return RIFFChunk.getParts("rgn2", chunks, false, true);
  }
  /**
  * Converts this region into an SF2 instrument zone.
  * @param instrument The instrument to add the zone to.
  * @param samples The converted samples.
  * @param instrumentArticulation The instrument-level articulation, if any.
  * It is used when the region has no articulation of its own,
  * since in DLS a region articulation replaces the instrument one instead of adding to it.
  */
  toSFZone(instrument, samples, instrumentArticulation) {
    const sample = samples[this.waveLink.tableIndex];
    if (!sample) DownloadableSoundsRegion2.parsingError(`Invalid sample index: ${this.waveLink.tableIndex}`);
    const zone = instrument.createZone(sample);
    zone.keyRange = { ...this.keyRange };
    zone.velRange = { ...this.velRange };
    if (this.keyRange.max === 127 && this.keyRange.min === 0) zone.keyRange.min = -1;
    if (this.velRange.max === 127 && this.velRange.min === 0) zone.velRange.min = -1;
    if (this.keyGroup !== 0) zone.setGenerator(GeneratorTypes.exclusiveClass, this.keyGroup);
    this.waveSample.toSFZone(zone, sample);
    (this.articulation.length > 0 || !instrumentArticulation ? this.articulation : instrumentArticulation).toSFZone(zone);
    zone.generators = zone.generators.filter((g) => g.value !== GeneratorLimits[g.type].def);
    return zone;
  }
  writeHeader() {
    const rgnhData = new IndexedByteArray(14);
    writeWord(rgnhData, Math.max(this.keyRange.min, 0));
    writeWord(rgnhData, this.keyRange.max);
    writeWord(rgnhData, Math.max(this.velRange.min, 0));
    writeWord(rgnhData, this.velRange.max);
    writeWord(rgnhData, this.fusOptions);
    writeWord(rgnhData, this.keyGroup);
    writeWord(rgnhData, this.usLayer);
    return RIFFChunk.write("rgnh", rgnhData);
  }
};
var DownloadableSoundsInstrument = class DownloadableSoundsInstrument2 extends DLSVerifier {
  constructor() {
    super(...arguments);
    __publicField(this, "articulation", new DownloadableSoundsArticulation());
    __publicField(this, "regions", new Array());
    __publicField(this, "name", "Unnamed");
    __publicField(this, "bankLSB", 0);
    __publicField(this, "bankMSB", 0);
    __publicField(this, "isGMGSDrum", false);
    __publicField(this, "program", 0);
  }
  static copyFrom(inputInstrument) {
    const outputInstrument = new DownloadableSoundsInstrument2();
    outputInstrument.name = inputInstrument.name;
    outputInstrument.isGMGSDrum = inputInstrument.isGMGSDrum;
    outputInstrument.bankMSB = inputInstrument.bankMSB;
    outputInstrument.bankLSB = inputInstrument.bankLSB;
    outputInstrument.program = inputInstrument.program;
    outputInstrument.articulation.copyFrom(inputInstrument.articulation);
    for (const region of inputInstrument.regions) outputInstrument.regions.push(DownloadableSoundsRegion.copyFrom(region));
    return outputInstrument;
  }
  static read(samples, chunk) {
    const chunks = this.verifyAndReadList(chunk, "ins ");
    const instrumentHeader = chunks.find((c) => c.header === "insh");
    if (!instrumentHeader) {
      SpessaLog.groupEnd();
      throw new Error("No instrument header!");
    }
    let instrumentName = ``;
    const infoChunk = RIFFChunk.findListType(chunks, "INFO");
    if (infoChunk) while (infoChunk.data.currentIndex < infoChunk.data.length) {
      const info = RIFFChunk.read(infoChunk.data);
      if (info.header === "INAM") {
        instrumentName = readBinaryStringIndexed(info.data, info.data.length).trim();
        break;
      }
    }
    if (instrumentName.length === 0) instrumentName = `Unnamed Instrument`;
    const instrument = new DownloadableSoundsInstrument2();
    instrument.name = instrumentName;
    const regions = readLittleEndianIndexed(instrumentHeader.data, 4);
    const ulBank = readLittleEndianIndexed(instrumentHeader.data, 4);
    instrument.program = readLittleEndianIndexed(instrumentHeader.data, 4) & 127;
    instrument.bankMSB = ulBank >>> 8 & 127;
    instrument.bankLSB = ulBank & 127;
    instrument.isGMGSDrum = ulBank >>> 31 > 0;
    SpessaLog.groupCollapsed(`%cParsing %c"${instrumentName}"%c...`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
    const regionListChunk = RIFFChunk.findListType(chunks, "lrgn");
    if (!regionListChunk) {
      SpessaLog.groupEnd();
      throw new Error("No region list!");
    }
    instrument.articulation.read(chunks);
    for (let i = 0; i < regions; i++) {
      const chunk2 = RIFFChunk.read(regionListChunk.data);
      this.verifyHeader(chunk2, "LIST");
      const type = readBinaryStringIndexed(chunk2.data, 4);
      if (type !== "rgn " && type !== "rgn2") {
        SpessaLog.groupEnd();
        this.parsingError(`Invalid DLS region! Expected "rgn " or "rgn2" got "${type}"`);
      }
      const region = DownloadableSoundsRegion.read(samples, chunk2);
      if (region) instrument.regions.push(region);
    }
    SpessaLog.groupEnd();
    return instrument;
  }
  static fromSFPreset(preset, samples) {
    const instrument = new DownloadableSoundsInstrument2();
    instrument.name = preset.name;
    instrument.bankLSB = preset.bankLSB;
    instrument.bankMSB = preset.bankMSB;
    instrument.program = preset.program;
    instrument.isGMGSDrum = preset.isGMGSDrum;
    SpessaLog.group(`%cConverting %c${preset.toString()}%c to DLS...`, ConsoleColors.info, ConsoleColors.value, ConsoleColors.info);
    const inst = preset.toFlattenedInstrument();
    for (const z of inst.zones) instrument.regions.push(DownloadableSoundsRegion.fromSFZone(z, samples));
    SpessaLog.groupEnd();
    return instrument;
  }
  write() {
    SpessaLog.groupCollapsed(`%cWriting %c${this.name}%c...`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
    const chunks = [this.writeHeader()];
    const regionChunks = this.regions.flatMap((r) => r.write());
    for (const part of RIFFChunk.getParts("lrgn", regionChunks, false, true)) chunks.push(part);
    if (this.articulation.length > 0) for (const part of this.articulation.write()) chunks.push(part);
    const inam = RIFFChunk.write("INAM", getStringBytes(this.name, true));
    chunks.push(RIFFChunk.write("INFO", inam, false, true));
    SpessaLog.groupEnd();
    return RIFFChunk.writeParts("ins ", chunks, false, true);
  }
  /**
  * Performs the full DLS to SF2 instrument conversion.
  */
  toSFPreset(soundBank) {
    const preset = new BasicPreset(soundBank);
    preset.name = this.name;
    preset.bankMSB = this.bankMSB;
    preset.bankLSB = this.bankLSB;
    preset.isGMGSDrum = this.isGMGSDrum;
    preset.program = this.program;
    const instrument = new BasicInstrument();
    instrument.name = this.name;
    preset.createZone(instrument);
    for (const region of this.regions) region.toSFZone(instrument, soundBank.samples, this.articulation);
    instrument.globalize();
    if (!instrument.globalZone.modulators.some((m) => m.destination === GeneratorTypes.reverbEffectsSend)) instrument.globalZone.addModulators(Modulator.copyFrom(DEFAULT_DLS_REVERB));
    if (!instrument.globalZone.modulators.some((m) => m.destination === GeneratorTypes.chorusEffectsSend)) instrument.globalZone.addModulators(Modulator.copyFrom(DEFAULT_DLS_CHORUS));
    instrument.globalZone.generators = instrument.globalZone.generators.filter((g) => g.value !== GeneratorLimits[g.type].def);
    soundBank.addPresets(preset);
    soundBank.addInstruments(instrument);
  }
  writeHeader() {
    const inshData = new IndexedByteArray(12);
    writeDword(inshData, this.regions.length);
    let ulBank = (this.bankMSB & 127) << 8 | this.bankLSB & 127;
    if (this.isGMGSDrum) ulBank |= 1 << 31;
    writeDword(inshData, ulBank);
    writeDword(inshData, this.program & 127);
    return RIFFChunk.write("insh", inshData);
  }
};
var DEFAULT_DLS_OPTIONS = { software: "SpessaSynth" };
var DownloadableSounds = class DownloadableSounds2 extends DLSVerifier {
  constructor() {
    super(...arguments);
    __publicField(this, "samples", new Array());
    __publicField(this, "instruments", new Array());
    __publicField(this, "soundBankInfo", {
      name: "Unnamed DLS sound bank",
      creationDate: /* @__PURE__ */ new Date(),
      software: "SpessaSynth",
      soundEngine: "DLS Level 2.2",
      product: "SpessaSynth DLS",
      version: {
        major: 2,
        minor: 4
      }
    });
  }
  static read(buffer) {
    if (!buffer) throw new Error("No data provided!");
    const dataArray = new IndexedByteArray(buffer);
    SpessaLog.group("%cParsing DLS file...", ConsoleColors.info);
    const firstChunk = RIFFChunk.read(dataArray, false, false);
    this.verifyHeader(firstChunk, "RIFF");
    this.verifyText(readBinaryStringIndexed(dataArray, 4).toLowerCase(), "dls ");
    const chunks = [];
    while (dataArray.currentIndex < dataArray.length) chunks.push(RIFFChunk.read(dataArray));
    const dls = new DownloadableSounds2();
    const infoChunk = RIFFChunk.findListType(chunks, "INFO");
    if (infoChunk) while (infoChunk.data.currentIndex < infoChunk.data.length) {
      const infoPart = RIFFChunk.read(infoChunk.data);
      const headerTyped = infoPart.header;
      const text = readBinaryStringIndexed(infoPart.data, infoPart.size);
      switch (headerTyped) {
        case "INAM":
          dls.soundBankInfo.name = text;
          break;
        case "ICRD":
          dls.soundBankInfo.creationDate = parseDateString(text) ?? /* @__PURE__ */ new Date();
          break;
        case "ICMT":
          dls.soundBankInfo.comment = text;
          break;
        case "ISBJ":
          dls.soundBankInfo.subject = text;
          break;
        case "ICOP":
          dls.soundBankInfo.copyright = text;
          break;
        case "IENG":
          dls.soundBankInfo.engineer = text;
          break;
        case "IPRD":
          dls.soundBankInfo.product = text;
          break;
        case "ISFT":
          dls.soundBankInfo.software = text;
      }
    }
    this.printInfo(dls);
    const colhChunk = chunks.find((c) => c.header === "colh");
    if (!colhChunk) this.parsingError("No colh chunk!");
    const instrumentAmount = readLittleEndianIndexed(colhChunk.data, 4);
    SpessaLog.info(`%cInstruments amount: %c${instrumentAmount}`, ConsoleColors.info, ConsoleColors.recognized);
    const waveListChunk = RIFFChunk.findListType(chunks, "wvpl");
    if (!waveListChunk) this.parsingError("No wvpl chunk!");
    const waveList = this.verifyAndReadList(waveListChunk, "wvpl");
    for (const wave of waveList) dls.samples.push(DownloadableSoundsSample.read(wave));
    const instrumentListChunk = RIFFChunk.findListType(chunks, "lins");
    if (!instrumentListChunk) this.parsingError("No lins chunk!");
    const instruments = this.verifyAndReadList(instrumentListChunk, "lins");
    SpessaLog.groupCollapsed("%cLoading instruments...", ConsoleColors.info);
    if (instruments.length !== instrumentAmount) SpessaLog.warn(`Colh reported invalid amount of instruments. Detected ${instruments.length}, expected ${instrumentAmount}`);
    for (const ins of instruments) dls.instruments.push(DownloadableSoundsInstrument.read(dls.samples, ins));
    SpessaLog.groupEnd();
    const aliasingChunk = chunks.find((c) => c.header === "pgal");
    if (aliasingChunk) {
      SpessaLog.info("%cFound the instrument aliasing chunk!", ConsoleColors.recognized);
      const pgalData = aliasingChunk.data;
      if (pgalData[0] !== 0 || pgalData[1] !== 1 || pgalData[2] !== 2 || pgalData[3] !== 3) pgalData.currentIndex += 4;
      const drumInstrument = dls.instruments.find((i) => BankSelectHacks.isXGDrum(i.bankMSB) || i.isGMGSDrum);
      if (!drumInstrument) {
        SpessaLog.warn("MobileBAE aliasing chunk without a drum preset. Aborting!");
        return dls;
      }
      const drumAliases = pgalData.slice(pgalData.currentIndex, pgalData.currentIndex + 128);
      pgalData.currentIndex += 128;
      for (let keyNum = 0; keyNum < 128; keyNum++) {
        const source = drumAliases[keyNum];
        if (source === keyNum) continue;
        const region = drumInstrument.regions.find((r) => r.keyRange.max === source && r.keyRange.min === source);
        if (!region) {
          SpessaLog.warn(`Invalid drum alias ${keyNum} to ${source}: region does not exist.`);
          continue;
        }
        const copied = DownloadableSoundsRegion.copyFrom(region);
        copied.keyRange.max = keyNum;
        copied.keyRange.min = keyNum;
        const fixedKeyBlock = new ConnectionBlock(new ConnectionSource(DLSSources.none, 0, false, false), new ConnectionSource(DLSSources.none, 0, false, false), DLSDestinations.keyNum, 0, source << 16);
        copied.articulation.connectionBlocks.push(fixedKeyBlock);
        drumInstrument.regions.push(copied);
      }
      pgalData.currentIndex += 4;
      while (pgalData.currentIndex < pgalData.length) {
        const aliasBankNum = readLittleEndianIndexed(pgalData, 2);
        const aliasBankLSB = aliasBankNum & 127;
        const aliasBankMSB = aliasBankNum >> 7 & 127;
        const aliasProgram = pgalData[pgalData.currentIndex++];
        let nullByte = pgalData[pgalData.currentIndex++];
        if (nullByte !== 0) SpessaLog.warn(`Invalid alias byte. Expected 0, got ${nullByte}`);
        const inputBankNum = readLittleEndianIndexed(pgalData, 2);
        const inputBankLSB = inputBankNum & 127;
        const inputBankMSB = inputBankNum >> 7 & 127;
        const inputProgram = pgalData[pgalData.currentIndex++];
        nullByte = pgalData[pgalData.currentIndex++];
        if (nullByte !== 0) SpessaLog.warn(`Invalid alias header. Expected 0, got ${nullByte}`);
        const inputInstrument = dls.instruments.find((inst) => inst.bankLSB === inputBankLSB && inst.bankMSB === inputBankMSB && inst.program === inputProgram && !inst.isGMGSDrum);
        if (!inputInstrument) {
          SpessaLog.warn(`Invalid alias. Missing instrument: ${inputBankLSB}:${inputBankMSB}:${inputProgram}`);
          continue;
        }
        const alias = DownloadableSoundsInstrument.copyFrom(inputInstrument);
        alias.bankMSB = aliasBankMSB;
        alias.bankLSB = aliasBankLSB;
        alias.program = aliasProgram;
        dls.instruments.push(alias);
      }
    }
    SpessaLog.info(`%cParsing finished! %c"${dls.soundBankInfo.name || "UNNAMED"}"%c has %c${dls.instruments.length}%c instruments and %c${dls.samples.length}%c samples.`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
    SpessaLog.groupEnd();
    return dls;
  }
  /**
  * Performs a full conversion from BasicSoundBank to DownloadableSounds.
  * Includes an optional progress function for transforming the samples.
  */
  static fromSF(bank, progressFunc) {
    SpessaLog.groupCollapsed("%cSaving SF2 to DLS level 2...", ConsoleColors.info);
    const dls = new DownloadableSounds2();
    dls.soundBankInfo = { ...bank.soundBankInfo };
    for (let i = 0; i < bank.samples.length; i++) {
      const s = bank.samples[i];
      dls.samples.push(DownloadableSoundsSample.fromSFSample(s));
      progressFunc?.((i + 1) / bank.samples.length);
    }
    for (const p of bank.presets) dls.instruments.push(DownloadableSoundsInstrument.fromSFPreset(p, bank.samples));
    SpessaLog.info("%cConversion complete!", ConsoleColors.recognized);
    SpessaLog.groupEnd();
    return dls;
  }
  static printInfo(dls) {
    for (const [info, value] of Object.entries(dls.soundBankInfo)) if (typeof value === "object" && "major" in value) {
      const v = value;
      SpessaLog.info(`%c${info}: %c"${v.major}.${v.minor}"`, ConsoleColors.info, ConsoleColors.recognized);
    } else SpessaLog.info(`%c${info}: %c${value.toLocaleString()}`, ConsoleColors.info, ConsoleColors.recognized);
  }
  /**
  * Writes a DLS file.
  * @param writeOptions the options for writing the file.
  */
  write(writeOptions = DEFAULT_DLS_OPTIONS) {
    const options = fillWithDefaults(writeOptions, DEFAULT_DLS_OPTIONS);
    SpessaLog.groupCollapsed("%cSaving DLS...", ConsoleColors.info);
    const colhNum = new IndexedByteArray(4);
    writeDword(colhNum, this.instruments.length);
    const colh = RIFFChunk.write("colh", colhNum);
    SpessaLog.groupCollapsed("%cWriting instruments...", ConsoleColors.info);
    const lins = RIFFChunk.getParts("lins", this.instruments.map((i) => i.write()), false, true);
    SpessaLog.info("%cSuccess!", ConsoleColors.recognized);
    SpessaLog.groupEnd();
    SpessaLog.groupCollapsed("%cWriting WAVE samples...", ConsoleColors.info);
    let currentIndex = 0;
    const ptblOffsets = [];
    const samples = [];
    let written = 0;
    for (const s of this.samples) {
      const out2 = s.write();
      written++;
      options.progressFunction?.(written / this.samples.length);
      SpessaLog.info(`%cWrote sample %c${written}. ${s.name}%c of %c${this.samples.length}.`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized);
      ptblOffsets.push(currentIndex);
      currentIndex += out2.reduce((sum, cur) => sum + cur.length, 0);
      samples.push(...out2);
    }
    const wvpl = RIFFChunk.getParts("wvpl", samples, false, true);
    SpessaLog.info("%cSucceeded!", ConsoleColors.recognized);
    const ptblData = new IndexedByteArray(8 + 4 * ptblOffsets.length);
    writeDword(ptblData, 8);
    writeDword(ptblData, ptblOffsets.length);
    for (const offset of ptblOffsets) writeDword(ptblData, offset);
    const ptbl = RIFFChunk.write("ptbl", ptblData);
    const infos = [];
    const info = this.soundBankInfo;
    const writeDLSInfo = (type, data) => {
      if (!data) return;
      infos.push(...RIFFChunk.getParts(type, [getStringBytes(data, true)]));
    };
    writeDLSInfo("INAM", info.name);
    writeDLSInfo("ICMT", info.comment);
    writeDLSInfo("ICOP", info.copyright);
    writeDLSInfo("ICRD", toISODateString(info.creationDate));
    writeDLSInfo("IENG", info.engineer);
    writeDLSInfo("IPRD", info.product);
    writeDLSInfo("ISFT", options.software);
    writeDLSInfo("ISBJ", info.subject);
    SpessaLog.info("%cCombining everything...", ConsoleColors.info);
    const out = RIFFChunk.writeParts("RIFF", [
      getStringBytes("DLS "),
      colh,
      ...lins,
      ptbl,
      ...wvpl,
      ...RIFFChunk.getParts("INFO", infos, false, true)
    ]);
    SpessaLog.info("%cSaved successfully!", ConsoleColors.recognized);
    SpessaLog.groupEnd();
    return out.buffer;
  }
  /**
  * Performs a full conversion from DownloadableSounds to BasicSoundBank.
  */
  toSF() {
    SpessaLog.group("%cConverting DLS to SF2...", ConsoleColors.info);
    const soundBank = new BasicSoundBank("dls");
    soundBank.soundBankInfo = {
      ...this.soundBankInfo,
      version: {
        major: 2,
        minor: 4
      }
    };
    for (const sample of this.samples) sample.toSFSample(soundBank);
    for (const instrument of this.instruments) instrument.toSFPreset(soundBank);
    soundBank.flush();
    SpessaLog.info("%cConversion complete!", ConsoleColors.recognized);
    SpessaLog.groupEnd();
    return soundBank;
  }
};
var DEFAULT_SOUND_BANK_CLONE_OPTIONS = {
  reuseByName: true,
  reuseChildren: "name",
  addToBank: true
};
var MAX_BASE_NAME_LENGTH = 37;
var SoundBankCloner = class {
  /**
  * Creates a new clone session.
  * @param bank The bank to clone elements into.
  * @param options The options for this session.
  */
  constructor(bank, options = DEFAULT_SOUND_BANK_CLONE_OPTIONS) {
    /**
    * The new elements this session made, in the order they were made. Reused elements are not listed.
    */
    __publicField(this, "created", {
      customCurves: new Array(),
      samples: new Array(),
      instruments: new Array(),
      presets: new Array()
    });
    /**
    * The bank the elements are cloned into.
    */
    __publicField(this, "bank");
    /**
    * The options of this session.
    */
    __publicField(this, "options");
    __publicField(this, "sampleClones", /* @__PURE__ */ new Map());
    __publicField(this, "curveClones", /* @__PURE__ */ new Map());
    __publicField(this, "instrumentClones", /* @__PURE__ */ new Map());
    /**
    * The names in the bank and the ones this session gave out, by element kind, built on first use.
    * A name changed or added in the bank from outside between two clone calls of one session is not seen,
    * The worst case is a repeated name, which banks allow
    */
    __publicField(this, "takenNames", /* @__PURE__ */ new Map());
    this.bank = bank;
    this.options = fillWithDefaults(options, DEFAULT_SOUND_BANK_CLONE_OPTIONS);
  }
  get ownReuse() {
    return this.options.reuseByName ? "name" : "none";
  }
  /**
  * Gets the clone this session made of an element.
  * @param source The sample, instrument or curve that was cloned.
  * @returns The clone, or undefined if the session has not cloned the element.
  */
  getClone(source) {
    if (source instanceof BasicSample) return this.sampleClones.get(source);
    if (source instanceof CustomCurve) return this.curveClones.get(source);
    return this.instrumentClones.get(source);
  }
  /**
  * Clones a custom curve.
  * @param curve The curve to clone.
  * @returns The clone, or the existing curve with the same name if it is reused.
  */
  cloneCustomCurve(curve) {
    return this.copyCurve(curve, this.ownReuse);
  }
  /**
  * Points the modulators at clones of the custom curves they use, by the rules for children.
  * @param modulators The modulators, already copied from the source.
  * @internal
  */
  cloneCurvesOf(modulators) {
    for (const m of modulators) for (const source of [m.primarySource, m.secondarySource]) if (source.curve instanceof CustomCurve) source.curve = this.copyCurve(source.curve, this.options.reuseChildren);
  }
  /**
  * Clones a sample and its stereo partner.
  * The data is shared with the original, not copied.
  * @param sample The sample to clone.
  * @returns The clone, or the existing sample with the same name if it is reused.
  */
  cloneSample(sample) {
    return this.copySample(sample, this.ownReuse);
  }
  /**
  * Clones an instrument and the samples it uses.
  * @param instrument The instrument to clone.
  * @returns The clone, or the existing instrument with the same name if it is reused.
  */
  cloneInstrument(instrument) {
    return this.copyInstrument(instrument, this.ownReuse);
  }
  /**
  * Clones a preset and the instruments and samples it uses.
  * @param preset The preset to clone.
  * @returns The clone, or the existing preset with the same name if it is reused.
  */
  clonePreset(preset) {
    const lists = [this.bank.presets, this.created.presets];
    const existing = this.findReused(preset, lists, this.ownReuse);
    if (existing) return existing;
    const newPreset = new BasicPreset(this.bank);
    newPreset.name = this.getFreeName(preset.name, "presets", lists);
    newPreset.bankMSB = preset.bankMSB;
    newPreset.bankLSB = preset.bankLSB;
    newPreset.isGMGSDrum = preset.isGMGSDrum;
    newPreset.program = preset.program;
    newPreset.library = preset.library;
    newPreset.genre = preset.genre;
    newPreset.morphology = preset.morphology;
    newPreset.globalZone.copyFrom(preset.globalZone);
    this.cloneCurvesOf(newPreset.globalZone.modulators);
    for (const zone of preset.zones) {
      const copiedZone = newPreset.createZone(this.copyInstrument(zone.instrument, this.options.reuseChildren));
      copiedZone.copyFrom(zone);
      this.cloneCurvesOf(copiedZone.modulators);
    }
    this.created.presets.push(newPreset);
    if (this.options.addToBank) this.bank.addPresets(newPreset);
    return newPreset;
  }
  copyInstrument(instrument, reuse) {
    const cloned = this.instrumentClones.get(instrument);
    if (cloned) return cloned;
    const lists = [this.bank.instruments, this.created.instruments];
    const existing = this.findReused(instrument, lists, reuse);
    if (existing) return existing;
    const newInstrument = new BasicInstrument();
    newInstrument.name = this.getFreeName(instrument.name, "instruments", lists);
    newInstrument.globalZone.copyFrom(instrument.globalZone);
    this.cloneCurvesOf(newInstrument.globalZone.modulators);
    for (const zone of instrument.zones) {
      const copiedZone = newInstrument.createZone(this.copySample(zone.sample, this.options.reuseChildren));
      copiedZone.copyFrom(zone);
      this.cloneCurvesOf(copiedZone.modulators);
    }
    this.instrumentClones.set(instrument, newInstrument);
    this.created.instruments.push(newInstrument);
    if (this.options.addToBank) this.bank.addInstruments(newInstrument);
    return newInstrument;
  }
  copySample(sample, reuse) {
    const cloned = this.sampleClones.get(sample);
    if (cloned) return cloned;
    const lists = [this.bank.samples, this.created.samples];
    const existing = this.findReused(sample, lists, reuse);
    if (existing) return existing;
    const newSample = new BasicSample(this.getFreeName(sample.name, "samples", lists), sample.sampleRate, sample.originalKey, sample.pitchCorrection, sample.sampleType, sample.loopStart, sample.loopEnd);
    if (sample.hasData) newSample.setStoredData(sample.getStoredData());
    else {
      const form = sample.storedForm;
      if (form) newSample.setLengthWithoutData(sample.sampleLength, form);
    }
    this.sampleClones.set(sample, newSample);
    this.created.samples.push(newSample);
    if (this.options.addToBank) this.bank.addSamples(newSample);
    const linked = sample.linkedSample;
    if (linked) {
      const newLinked = this.sampleClones.get(linked);
      if (newLinked) newSample.setLinkedSample(newLinked, sample.sampleType);
      else this.copySample(linked, "none");
    }
    return newSample;
  }
  copyCurve(curve, reuse) {
    const cloned = this.curveClones.get(curve);
    if (cloned) return cloned;
    const lists = [this.bank.customCurves, this.created.customCurves];
    let existing;
    if (reuse === "name") for (const list of lists) {
      existing = list.find((c) => c.name === curve.name && c.isIdentical(curve));
      if (existing) break;
    }
    else existing = this.findReused(curve, lists, reuse);
    if (existing) return existing;
    const newCurve = CustomCurve.copyFrom(curve);
    this.curveClones.set(curve, newCurve);
    this.created.customCurves.push(newCurve);
    if (this.options.addToBank) this.bank.customCurves.push(newCurve);
    return newCurve;
  }
  /**
  * Finds the element to use instead of a copy, if the options allow one.
  * The lists are searched in order, without joining them, as this runs for every cloned element.
  */
  findReused(element, lists, reuse) {
    switch (reuse) {
      case "none":
        return;
      case "identity":
        return lists.some((list) => list.includes(element)) ? element : void 0;
      case "name":
        for (const list of lists) {
          const found = list.find((e) => e.name === element.name);
          if (found) return found;
        }
        return;
    }
  }
  getFreeName(name, kind, lists) {
    let taken = this.takenNames.get(kind);
    if (!taken) {
      taken = /* @__PURE__ */ new Set();
      for (const list of lists) for (const e of list) taken.add(e.name);
      this.takenNames.set(kind, taken);
    }
    let free = name;
    if (taken.has(name)) {
      const base = name.slice(0, MAX_BASE_NAME_LENGTH);
      let count = 1;
      while (taken.has(`${base}-${count}`)) count++;
      free = `${base}-${count}`;
    }
    taken.add(free);
    return free;
  }
};
var _a4;
var BasicSoundBank = (_a4 = class {
  /**
  * Creates an empty sound bank instance.
  * @param type The value to initialize the {@link BasicSoundBank.type} property with.
  * A new bank is an SFe bank unless told otherwise.
  * @param defaultModulators If the bank starts with its own copy of {@link SPESSASYNTH_DEFAULT_MODULATORS}
  * and their custom curves. A bank without them has no default modulators until some are assigned.
  */
  constructor(type = "sfe", defaultModulators = true) {
    /**
    * The custom modulator curves of the bank (SFe only), in the order they are written.
    * Like {@link samples}, every curve a modulator of this bank uses must be in this list.
    * A new bank holds the curves of its default modulators.
    */
    __publicField(this, "customCurves", []);
    /**
    * The metadata of this sound bank.
    */
    __publicField(this, "soundBankInfo", {
      name: "Unnamed",
      creationDate: /* @__PURE__ */ new Date(),
      software: "SpessaSynth",
      soundEngine: "E-mu 10K2",
      version: {
        major: 2,
        minor: 4
      }
    });
    /**
    * An array of all presets in the bank, ordered by program and bank number, with GM/GS drum presets last.
    */
    __publicField(this, "presets", []);
    /**
    * An array of all samples in the bank.
    */
    __publicField(this, "samples", []);
    /**
    * An array of all instruments in the bank.
    */
    __publicField(this, "instruments", []);
    /**
    * See {@link type}. A reader sets it once it knows how the file is read.
    */
    __publicField(this, "bankType");
    __publicField(this, "storedDefaultModulators", new Array());
    /**
    * The default modulators without the superseded identical ones, computed on first use.
    */
    __publicField(this, "latestDefaultModulators");
    __publicField(this, "_isXGBank", false);
    this.bankType = type;
    if (defaultModulators) {
      const defaults = copyDefaultModulators();
      this.customCurves.push(...defaults.curves);
      this.defaultModulators = defaults.modulators;
    }
  }
  /**
  * The type of the sound bank that was loaded.
  * Either `sf2` for SoundFont2/SoundFont3 or `dls` for DownLoadable Sounds or `sfe` for SF-Enhanced.
  *
  * > **Note**
  * >
  * > SF3 or SFOGG files are parsed as `sf2` files, but with compressed samples.
  * > The type is still `sf2`.
  * > An SFe file from before version 4 is read as SF2, and its type is `sf2` too.
  */
  get type() {
    return this.bankType;
  }
  /**
  * Sound bank's default modulators.
  *
  * > **Tip**
  * >
  * > Consider reading [default modulators](../../../docs/extra/modulator-information.md#default-modulators).
  *
  * > **Warning**
  * >
  * > The envelope time modulators (CC 72, 73 and 75) use custom curves, which only SFe can store.
  * > If this list is changed and the bank is written as plain SF2, they are left out of the written list,
  * > and added back when it is loaded unless the list has another CC 72, 73 or 75 modulator.
  *
  * > **Note**
  * >
  * > Assign a new list to change it, so the custom curves it uses stay linked.
  * > A modulator can only be in one list or zone, assign copies to reuse them.
  *
  * > **Note**
  * >
  * > A bank loaded from SF2 or DLS has modulators here that are not in the file,
  * > see {@link BasicZone.modulators}.
  */
  get defaultModulators() {
    return this.storedDefaultModulators;
  }
  set defaultModulators(modulators) {
    Modulator.checkAddable(modulators, this.storedDefaultModulators);
    for (const m of this.storedDefaultModulators) m.unlinkCurves();
    this.storedDefaultModulators = [...modulators];
    for (const m of this.storedDefaultModulators) m.linkCurves(this);
    this.latestDefaultModulators = void 0;
  }
  /**
  * The default modulators that apply: of identical ones, only the last (SFe 4.0, sections 7.3 and 7.4).
  * Cached, as every voice lookup needs it. The cache is cleared when the list is replaced or the bank is flushed.
  * @internal
  */
  get effectiveDefaultModulators() {
    this.latestDefaultModulators ?? (this.latestDefaultModulators = Modulator.getLatestOnly(this.storedDefaultModulators));
    return this.latestDefaultModulators;
  }
  /**
  * Checks for XG drum sets and considers if this sound bank is XG.
  */
  get isXGBank() {
    return this._isXGBank;
  }
  /**
  * Merges sound banks with the given order.
  *
  * > **Note**
  * >
  * > The `soundBankInfo` and the default modulators are taken from the first sound bank.
  * > The input sound banks are not modified, but the merged bank shares
  * > the preset, instrument and sample objects with them.
  *
  * @param soundBanks The sound banks to merge. The first is used as a base, and the rest are
  * added on top.
  */
  static mergeSoundBanks(...soundBanks) {
    const mainSf = soundBanks[0];
    if (!mainSf) throw new Error("No sound banks provided!");
    const presets = [...mainSf.presets];
    for (const bank of soundBanks.slice(1)) for (const newPreset of bank.presets) if (!presets.some((existingPreset) => newPreset.matches(existingPreset))) presets.push(newPreset);
    const b = new _a4(mainSf.type, false);
    b.addCustomCurveList(mainSf.customCurves.filter((c) => c.useCount === 0 || c.linkedTo.some((user) => user !== mainSf)));
    b.addCompletePresets(presets);
    b.soundBankInfo = { ...mainSf.soundBankInfo };
    const defaults = copyWithOwnCurves(mainSf.defaultModulators);
    b.addCustomCurveList(defaults.curves);
    b.defaultModulators = defaults.modulators;
    b.flush();
    return b;
  }
  /**
  * Copies a given sound bank, cloning all presets, instruments and samples.
  * The sample data is shared with the original, not copied.
  * Elements sharing a name are all copied, the repeats get a free name like `Piano-1`.
  * @param bank The sound bank to copy.
  */
  static copyFrom(bank) {
    const copied = new _a4(bank.type, false);
    const cloner = new SoundBankCloner(copied, {
      reuseByName: false,
      reuseChildren: "none"
    });
    for (const c of bank.customCurves) cloner.cloneCustomCurve(c);
    for (const p of bank.presets) cloner.clonePreset(p);
    copied.soundBankInfo = { ...bank.soundBankInfo };
    const defaults = bank.defaultModulators.map((m) => Modulator.copyFrom(m));
    cloner.cloneCurvesOf(defaults);
    copied.defaultModulators = defaults;
    copied.flush();
    return copied;
  }
  /**
  * Creates a simple SF2 file with a single saw wave preset.
  * Useful for testing synthesizer's functionality without providing a file.
  * @returns The binary representation of the SF2 file.
  */
  static getSampleSoundBankFile() {
    const font = new _a4();
    const sampleData = /* @__PURE__ */ new Float32Array(128);
    for (let i = 0; i < 128; i++) sampleData[i] = i / 128 * 2 - 1;
    const sample = new EmptySample();
    sample.name = "Saw";
    sample.originalKey = 65;
    sample.pitchCorrection = 20;
    sample.loopEnd = 128;
    sample.setAudioData(sampleData, 44100);
    font.addSamples(sample);
    const inst = new BasicInstrument();
    inst.name = "Saw Wave";
    inst.globalZone.addGenerators(new Generator(GeneratorTypes.initialAttenuation, 150), new Generator(GeneratorTypes.releaseVolEnv, -1e3), new Generator(GeneratorTypes.sampleModes, 1));
    inst.createZone(sample);
    inst.createZone(sample).setGenerator(GeneratorTypes.fineTune, -9);
    font.addInstruments(inst);
    const preset = new BasicPreset(font);
    preset.name = "Saw Wave";
    preset.createZone(inst);
    font.addPresets(preset);
    font.soundBankInfo.name = "SpessaSynth Sample Sound Bank";
    font.flush();
    return font.writeSF2();
  }
  /**
  * Clears the cached {@link effectiveDefaultModulators}, after a default modulator was edited in place.
  * @internal
  */
  clearDefaultModulatorCache() {
    this.latestDefaultModulators = void 0;
  }
  /**
  * Replaces the default modulators with new copies of {@link SPESSASYNTH_DEFAULT_MODULATORS}
  * and adds the custom curves they use. The curves that only the old list used are removed.
  */
  resetDefaultModulators() {
    const oldCurves = /* @__PURE__ */ new Set();
    collectCurves(this.defaultModulators, oldCurves);
    this.defaultModulators = [];
    this.customCurves = this.customCurves.filter((c) => !oldCurves.has(c) || c.useCount > 0);
    const defaults = copyDefaultModulators();
    this.addCustomCurveList(defaults.curves);
    this.defaultModulators = defaults.modulators;
  }
  /**
  * Adds complete presets along with their associated instruments and samples into this sound bank.
  * @param presets The presets to add.
  */
  addCompletePresets(presets) {
    this.addElements(this.presets, presets);
    const instrumentList = [];
    for (const preset of presets) for (const zone of preset.zones) if (zone.instrument && !instrumentList.includes(zone.instrument)) instrumentList.push(zone.instrument);
    this.addElements(this.instruments, instrumentList);
    const sampleList = [];
    for (const instrument of instrumentList) for (const zone of instrument.zones) if (zone.sample && !sampleList.includes(zone.sample)) sampleList.push(zone.sample);
    this.addElements(this.samples, sampleList);
    const curveList = /* @__PURE__ */ new Set();
    for (const element of [...presets, ...instrumentList]) {
      collectCurves(element.globalZone.modulators, curveList);
      for (const zone of element.zones) collectCurves(zone.modulators, curveList);
    }
    this.addCustomCurveList([...curveList]);
  }
  /**
  * Adds {@link CustomCurve}s to this sound bank. Curves already in the bank are skipped.
  *
  * > **Tip**
  * >
  * > Use {@link addCustomCurveList} for long lists. Spreading hundreds of thousands of curves
  * > into this call exceeds the call stack and crashes!
  *
  * @param curves The curves to add.
  */
  addCustomCurves(...curves) {
    this.addCustomCurveList(curves);
  }
  /**
  * Adds a list of {@link CustomCurve}s to this sound bank. Curves already in the bank are skipped.
  * @param curves The curves to add.
  */
  addCustomCurveList(curves) {
    if (curves.length < 64) {
      for (const curve of curves) if (!this.customCurves.includes(curve)) this.customCurves.push(curve);
      return;
    }
    const present = new Set(this.customCurves);
    for (const curve of curves) if (!present.has(curve)) {
      present.add(curve);
      this.customCurves.push(curve);
    }
  }
  /**
  * Deletes a given custom curve from the sound bank.
  * @param curve The curve to delete.
  * @throws Error if a modulator still uses the curve.
  */
  deleteCustomCurve(curve) {
    const index = this.customCurves.indexOf(curve);
    if (index === -1) throw new Error(`The curve "${curve.toString()}" does not belong to this sound bank.`);
    if (curve.useCount > 0) throw new Error(`The curve "${curve.toString()}" is still used by ${curve.useCount} modulator sources.`);
    this.customCurves.splice(index, 1);
  }
  /**
  * Sets the sound bank's sample format _in place_.
  *
  * > **Warning**
  * >
  * > Note that compressing (sample format `compressed`) usually results
  * > in permanent sample quality loss! Decompressing does not restore it.
  * > This method is memory and CPU intensive with large sound banks.
  *
  * @param options Options associated with setting the sample format.
  * @returns The samples whose sample rate or loop points changed.
  * Compressing resamples samples outside 8000 to 96000 Hz.
  * @throws Error if `rejectOnFailure` is set and one of the samples has failed to compress.
  */
  async setSampleFormat(options) {
    const changed = new Array();
    const failed = new Array();
    let writtenCount = 0;
    const format = options.format;
    const progressFunc = options.progressFunction;
    for (const s of this.samples) {
      switch (format) {
        default:
        case "pcm":
          if (s.isCompressed) s.setAudioData(s.getAudioData(), s.sampleRate);
          break;
        case "compressed": {
          const f = options.compressionFunction;
          if (!f) throw new Error(`No compression function supplied but '${format}' was requested.`);
          const { sampleRate, loopStart, loopEnd } = s;
          if (!await s.compressSample(f)) failed.push(s);
          if (s.sampleRate !== sampleRate || s.loopStart !== loopStart || s.loopEnd !== loopEnd) changed.push(s);
        }
      }
      writtenCount++;
      progressFunc?.(writtenCount / this.samples.length);
      SpessaLog.info(`%cEncoded sample %c${writtenCount}. ${s.name}%c of %c${this.samples.length}%c. Compressed: %c${s.isCompressed}%c.`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, s.isCompressed ? ConsoleColors.recognized : ConsoleColors.unrecognized, ConsoleColors.info);
    }
    if (failed.length > 0 && options.format === "compressed" && options.rejectOnFailure) throw new Error(`Failed to compress ${failed.length} samples: ${failed.map((s) => s.name).join(", ")}`);
    return changed;
  }
  /**
  * Writes out a DLS Level 2 sound bank. This may not be 100% accurate.
  * Sample data is always written in the S16LE PCM encoding.
  *
  * > **Note**
  * >
  * > Consider reading about [the DLS conversion problem](../../../docs/extra/dls-conversion-problem.md).
  *
  * > **Warning**
  * >
  * > This method is memory and CPU intensive with large sound banks.
  *
  * @param options Options for writing the file.
  * @returns The binary representation of the file.
  */
  writeDLS(options = DEFAULT_DLS_OPTIONS) {
    const pFunc = options.progressFunction;
    return DownloadableSounds.fromSF(this, pFunc ? (p) => pFunc(p / 2) : void 0).write({
      ...options,
      progressFunction: pFunc ? (p) => pFunc(0.5 + p / 2) : void 0
    });
  }
  /**
  * Writes the sound bank as an SF2 or SF3 file.
  *
  * > **Warning**
  * >
  * > This method is memory and CPU intensive with large sound banks,
  * > especially if compression is enabled.
  *
  * @param writeOptions Options for writing the file.
  * @returns The binary representation of the file.
  */
  writeSF2(writeOptions = DEFAULT_SF2_WRITE_OPTIONS) {
    const options = fillWithDefaults(writeOptions, DEFAULT_SF2_WRITE_OPTIONS);
    return writeSF(this, "sf2", options.software, options.writeDefaultModulators, options.writeExtendedLimits, false, options.progressFunction);
  }
  /**
  * Counts what the sound bank would lose if written as a plain SF2 file and read back:
  * the SFe generators, modulators, custom curves, alternating loops and bank LSBs.
  * What the SF2 reader recreates on its own is not counted, so an unchanged SF2 bank has no losses.
  * The one exception is an SF2 file that already has a `sampleModes` outside 0 to 3: 4 plays as an alternating loop
  * and is written as a forward loop, any other value is written as 0, and both are counted.
  * @returns The losses. All zeros means {@link writeSF2} keeps everything.
  */
  getSF2Losses() {
    return getSF2LossesInternal(this);
  }
  /**
  * Writes the sound bank as an [SpessaSynth SFe](../../../docs/extra/sfe-format.md) file.
  * This enables features such as bank LSB and RIFF64.
  * Note that spessasynth is currently the only software that can read these files.
  * @param writeOptions Options for writing the file.
  * @returns The binary representation of the file.
  */
  writeSFe(writeOptions = DEFAULT_SFE_WRITE_OPTIONS) {
    const options = fillWithDefaults(writeOptions, DEFAULT_SFE_WRITE_OPTIONS);
    return writeSF(this, "sfe", options.software, true, true, options.rf64, options.progressFunction);
  }
  /**
  * Adds {@link BasicPreset}s to this sound bank.
  *
  * > **Tip**
  * >
  * > Use {@link addPresetList} for long lists. Spreading hundreds of thousands of presets
  * > into this call exceeds the call stack and crashes!
  *
  * @param presets The presets to add.
  */
  addPresets(...presets) {
    this.addPresetList(presets);
  }
  /**
  * Adds a list of {@link BasicPreset}s to this sound bank.
  * @param presets The presets to add.
  */
  addPresetList(presets) {
    this.addElements(this.presets, presets);
  }
  /**
  * Adds {@link BasicInstrument}s to this sound bank.
  *
  * > **Tip**
  * >
  * > Use {@link addInstrumentList} for long lists. Spreading hundreds of thousands of instruments
  * > into this call exceeds the call stack and crashes!
  *
  * @param instruments The instruments to add.
  */
  addInstruments(...instruments) {
    this.addInstrumentList(instruments);
  }
  /**
  * Adds a list of {@link BasicInstrument}s to this sound bank.
  * @param instruments The instruments to add.
  */
  addInstrumentList(instruments) {
    this.addElements(this.instruments, instruments);
  }
  /**
  * Adds {@link BasicSample}s to this sound bank.
  *
  * > **Tip**
  * >
  * > Use {@link addSampleList} for long lists. Spreading hundreds of thousands of samples
  * > into this call exceeds the call stack and crashes!
  *
  * @param samples The samples to add.
  */
  addSamples(...samples) {
    this.addSampleList(samples);
  }
  /**
  * Adds a list of {@link BasicSample}s to this sound bank.
  * @param samples The samples to add.
  */
  addSampleList(samples) {
    this.addElements(this.samples, samples);
  }
  /**
  * Clones a sample into this bank, together with its stereo partner.
  *
  * > **Important**
  * >
  * > By default, if a sample with the same name already exists in the sound bank,
  * > it is returned instead and the new sample is not copied.
  * > Use the options or a {@link SoundBankCloner} to change that.
  *
  * @param sample The sample to copy.
  * @param options Options for cloning.
  * @returns The copied sample.
  */
  cloneSample(sample, options) {
    return new SoundBankCloner(this, options).cloneSample(sample);
  }
  /**
  * Recursively clones an instrument into this sound bank, as well as its samples.
  *
  * > **Important**
  * >
  * > By default, if an instrument with the same name already exists in the sound bank,
  * > it is returned instead and the new instrument is not copied.
  * > Use the options or a {@link SoundBankCloner} to change that.
  *
  * @param instrument The instrument to copy.
  * @param options Options for cloning.
  * @returns The copied instrument.
  */
  cloneInstrument(instrument, options) {
    return new SoundBankCloner(this, options).cloneInstrument(instrument);
  }
  /**
  * Recursively clones a preset into this sound bank, as well as its instruments and samples.
  *
  * > **Important**
  * >
  * > By default, if a preset with the same name already exists in the sound bank,
  * > it is returned instead and the new preset is not copied.
  * > Use the options or a {@link SoundBankCloner} to change that.
  *
  * @param preset The preset to copy.
  * @param options Options for cloning.
  * @returns The copied preset.
  */
  clonePreset(preset, options) {
    return new SoundBankCloner(this, options).clonePreset(preset);
  }
  /**
  * Updates internal values. Call after updating the preset list.
  * @param sort If the presets should be sorted. Set it to `false` to keep a custom order,
  * only the internal values (like {@link isXGBank}) are then recomputed.
  */
  flush(sort = true) {
    this.latestDefaultModulators = void 0;
    if (sort) this.presets.sort(MIDIPatchTools.compare.bind(MIDIPatchTools));
    this.parseInternal();
  }
  /**
  * Trims the sound bank _in-place_ to only contain samples in a given MIDI file.
  *
  * Absent presets will be removed from the sound bank,
  * and samples that don't get activated in the remaining presets will be removed as well.
  *
  * > **Note**
  * >
  * > This exact type is returned from {@link BasicMIDI.getUsedProgramsAndKeys}.
  * > Consider reading the page for more explanation about the parameter.
  *
  * @param presetData A `Map`: `BasicPreset` -> `Map<MIDI note, Set<velocity>>`.
  * Absent presets will be removed from the sound bank,
  * and samples that don't get activated in the remaining presets will be removed as well.
  */
  trim(presetData) {
    const trimInstrumentZones = (instrument, keyCombos) => {
      let trimmedIZones = 0;
      for (let iZoneIndex = 0; iZoneIndex < instrument.zones.length; iZoneIndex++) {
        const iZone = instrument.zones[iZoneIndex];
        const iKeyRange = iZone.keyRange;
        const iVelRange = iZone.velRange;
        let isIZoneUsed = false;
        for (const [key, velocities] of keyCombos) if (key >= iKeyRange.min && key <= iKeyRange.max && [...velocities].some((velocity) => velocity >= iVelRange.min && velocity <= iVelRange.max)) {
          isIZoneUsed = true;
          break;
        }
        if (!isIZoneUsed) {
          SpessaLog.info(`%c${iZone.sample.name}%c removed from %c${instrument.name}%c.`, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
          if (instrument.deleteZone(iZoneIndex)) {
            trimmedIZones++;
            iZoneIndex--;
            SpessaLog.info(`%c${iZone.sample.name}%c deleted`, ConsoleColors.recognized, ConsoleColors.info);
          }
          if (iZone.sample.useCount < 1) this.deleteSample(iZone.sample);
        }
      }
      return trimmedIZones;
    };
    SpessaLog.groupCollapsed("%cTrimming sound bank...", ConsoleColors.info);
    SpessaLog.info("Combinations to trim for:", presetData);
    for (let presetIndex = 0; presetIndex < this.presets.length; presetIndex++) {
      const p = this.presets[presetIndex];
      const keyCombos = presetData.get(p);
      if (keyCombos === void 0) {
        SpessaLog.info(`%cDeleting preset %c${p.name}%c and its zones`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info);
        this.deletePreset(p);
        presetIndex--;
      } else {
        SpessaLog.groupCollapsed(`%cTrimming %c${p.name}`, ConsoleColors.info, ConsoleColors.recognized);
        SpessaLog.info(`Keys for ${p.name}:`, keyCombos);
        let trimmedZones = 0;
        for (let zoneIndex = 0; zoneIndex < p.zones.length; zoneIndex++) {
          const zone = p.zones[zoneIndex];
          const keyRange = zone.keyRange;
          const velRange = zone.velRange;
          let isZoneUsed = false;
          for (const [key, velocities] of keyCombos) if (key >= keyRange.min && key <= keyRange.max && [...velocities].some((velocity) => velocity >= velRange.min && velocity <= velRange.max)) {
            isZoneUsed = true;
            const trimmedIZones = trimInstrumentZones(zone.instrument, keyCombos);
            SpessaLog.info(`%cTrimmed off %c${trimmedIZones}%c instrument zones from %c${zone.instrument.name}`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized);
            break;
          }
          if (!isZoneUsed) {
            trimmedZones++;
            p.deleteZone(zoneIndex);
            if (zone.instrument.useCount < 1) this.deleteInstrument(zone.instrument);
            zoneIndex--;
          }
        }
        SpessaLog.info(`%cTrimmed off %c${trimmedZones}%c preset zones from %c${p.name}`, ConsoleColors.info, ConsoleColors.recognized, ConsoleColors.info, ConsoleColors.recognized);
        SpessaLog.groupEnd();
      }
    }
    this.removeUnusedElements();
    SpessaLog.info("%cSound bank modified!", ConsoleColors.recognized);
    SpessaLog.groupEnd();
  }
  /**
  * Removes all {@link BasicSample}s and {@link BasicInstrument}s not used by any {@link BasicPreset},
  * and all {@link customCurves} no modulator uses.
  */
  removeUnusedElements() {
    this.instruments = this.instruments.filter((i) => {
      i.deleteUnusedZones();
      const deletable = i.useCount < 1;
      if (deletable) i.delete();
      return !deletable;
    });
    this.samples = this.samples.filter((s) => {
      const deletable = s.useCount < 1;
      if (deletable) s.unlinkSample();
      return !deletable;
    });
    const used = /* @__PURE__ */ new Set();
    collectCurves(this.defaultModulators, used);
    for (const element of [...this.presets, ...this.instruments]) for (const zone of [element.globalZone, ...element.zones]) collectCurves(zone.modulators, used);
    this.customCurves = this.customCurves.filter((c) => used.has(c));
  }
  /**
  * Deletes a given instrument from the sound bank.
  * @param instrument The instrument to delete.
  */
  deleteInstrument(instrument) {
    const index = this.instruments.indexOf(instrument);
    if (index === -1) throw new Error(`The instrument "${instrument.name}" does not belong to this sound bank.`);
    instrument.delete();
    this.instruments.splice(index, 1);
  }
  /**
  * Deletes a given preset from the sound bank.
  * @param preset The preset to delete.
  */
  deletePreset(preset) {
    const index = this.presets.indexOf(preset);
    if (index === -1) throw new Error(`The preset "${preset.name}" does not belong to this sound bank.`);
    preset.delete();
    this.presets.splice(index, 1);
  }
  /**
  * Deletes a given sample from the sound bank.
  * @param sample The sample to delete.
  */
  deleteSample(sample) {
    const index = this.samples.indexOf(sample);
    if (index === -1) throw new Error(`The sample "${sample.name}" does not belong to this sound bank.`);
    sample.unlinkSample();
    this.samples.splice(index, 1);
  }
  /**
  * Returns the matching {@link BasicPreset} instance.
  * This uses the {@link MIDIPatchTools.selectPatch} algorithm for selecting the optimal preset.
  * @param patch The patch to select.
  * @param system The MIDI system to select for. If you're unsure, pick `gs`.
  * @returns The selected preset.
  */
  getPreset(patch, system) {
    return MIDIPatchTools.selectPatch(this.presets, patch, system);
  }
  /**
  * Deletes everything irreversibly.
  */
  destroySoundBank() {
    this.presets.length = 0;
    this.instruments.length = 0;
    this.samples.length = 0;
    this.defaultModulators = [];
    this.customCurves.length = 0;
  }
  addElements(list, elements) {
    for (const element of elements) list.push(element);
  }
  parsingError(error) {
    throw new Error(`SF parsing error: ${error} The file may be corrupted.`);
  }
  /**
  * Parses the bank after loading is done
  * @protected
  */
  parseInternal() {
    this._isXGBank = false;
    const allowedPrograms = /* @__PURE__ */ new Set([
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      16,
      17,
      24,
      25,
      26,
      27,
      28,
      29,
      30,
      31,
      32,
      33,
      40,
      41,
      48,
      56,
      57,
      58,
      64,
      65,
      66,
      126,
      127
    ]);
    for (const preset of this.presets) if (BankSelectHacks.isXGDrum(preset.bankMSB)) {
      this._isXGBank = true;
      if (!allowedPrograms.has(preset.program)) {
        this._isXGBank = false;
        SpessaLog.info(`%cThis bank is not valid XG. Preset %c${preset.toString()}%c is not a valid XG drum. XG mode will use presets on bank 128.`, ConsoleColors.info, ConsoleColors.value, ConsoleColors.info);
        break;
      }
    }
  }
  printInfo() {
    for (const [info, value] of Object.entries(this.soundBankInfo)) if (typeof value === "object" && "major" in value) {
      const v = value;
      SpessaLog.info(`%c${info}: %c"${v.major}.${v.minor}"`, ConsoleColors.info, ConsoleColors.recognized);
    } else SpessaLog.info(`%c${info}: %c${value.toLocaleString()}`, ConsoleColors.info, ConsoleColors.recognized);
  }
}, /**
* A Promise object indicating if the SF3/SF2Pack decoder is ready.
* Make sure to await it if you are loading SF3/SF2Pack files.
* It only needs to be awaited once, globally. Then all banks can be loaded synchronously.
*/
__publicField(_a4, "ready", G.ready), _a4);
function collectCurves(modulators, set) {
  for (const m of modulators) for (const curve of [m.primarySource.curve, m.secondarySource.curve]) if (curve instanceof CustomCurve) set.add(curve);
}
var TrackerLoopTypes = {
  none: 0,
  forward: 1,
  pingPong: 2
};
var AUTO_VIBRATO_SINE = /* @__PURE__ */ new Int8Array(256);
for (let i = 0; i < 256; i++) AUTO_VIBRATO_SINE[i] = Math.round(64 * Math.sin(i * Math.PI / 128));
var ScreamTrackerEffects = {
  speed: 1,
  positionJump: 2,
  patternBreak: 3,
  volumeSlide: 4,
  portamentoDown: 5,
  portamentoUp: 6,
  tonePortamento: 7,
  vibrato: 8,
  tremor: 9,
  arpeggio: 10,
  vibratoVolumeSlide: 11,
  tonePortamentoVolumeSlide: 12,
  sampleOffset: 15,
  retrigger: 17,
  tremolo: 18,
  extended: 19,
  tempo: 20,
  fineVibrato: 21,
  globalVolume: 22,
  panning: 24
};
var SHARED_MEMORY_EFFECTS = /* @__PURE__ */ new Set([
  ScreamTrackerEffects.volumeSlide,
  ScreamTrackerEffects.portamentoDown,
  ScreamTrackerEffects.portamentoUp,
  ScreamTrackerEffects.tremor,
  ScreamTrackerEffects.arpeggio,
  ScreamTrackerEffects.vibratoVolumeSlide,
  ScreamTrackerEffects.tonePortamentoVolumeSlide,
  ScreamTrackerEffects.retrigger,
  ScreamTrackerEffects.tremolo,
  ScreamTrackerEffects.extended
]);
var SINE_TABLE = /* @__PURE__ */ new Int8Array(256);
for (let i = 0; i < 256; i++) SINE_TABLE[i] = Math.round(64 * Math.sin(i * Math.PI / 128));
var EMPTY_SAMPLE = {
  name: "",
  data: /* @__PURE__ */ new Float32Array(0),
  loopType: TrackerLoopTypes.none,
  loopStart: 0,
  loopEnd: 0,
  volume: 0,
  globalVolume: 0,
  panning: -1,
  finetune: 8363,
  relativeNote: 0,
  middleCRate: 8363,
  vibratoType: 0,
  vibratoSweep: 0,
  vibratoDepth: 0,
  vibratoRate: 0
};
var nonSkippableCCs = /* @__PURE__ */ new Set([
  MIDIControllers.dataDecrement,
  MIDIControllers.dataIncrement,
  MIDIControllers.dataEntryMSB,
  MIDIControllers.dataEntryLSB,
  MIDIControllers.registeredParameterLSB,
  MIDIControllers.registeredParameterMSB,
  MIDIControllers.nonRegisteredParameterLSB,
  MIDIControllers.nonRegisteredParameterMSB,
  MIDIControllers.bankSelect,
  MIDIControllers.bankSelectLSB,
  MIDIControllers.resetAllControllers,
  MIDIControllers.monoModeOn,
  MIDIControllers.polyModeOn
]);
var COEFFICIENT_MODES = new Int8Array([
  -1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  0,
  0,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  1,
  0,
  0,
  1,
  2,
  2,
  0,
  0,
  0,
  0,
  2,
  0,
  0,
  0,
  2,
  2,
  0,
  1,
  1,
  0,
  -1,
  -1,
  0,
  0,
  0,
  0,
  -1,
  0,
  0,
  2,
  2,
  0,
  0,
  0,
  2,
  2,
  0,
  -1,
  -1,
  0,
  0,
  0,
  -1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  0,
  0,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  1,
  1,
  0,
  1,
  1,
  0,
  1,
  1,
  0,
  1,
  1,
  0,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  -1,
  0,
  0,
  1,
  -1,
  -1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  0,
  0,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  0,
  1,
  1,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  0,
  1,
  1,
  1,
  0,
  1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  0,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  1,
  1,
  1,
  1,
  1,
  0,
  0,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -1,
  -1,
  0,
  0,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  0,
  1,
  1,
  2,
  0,
  1,
  1,
  0,
  1,
  1,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  -1,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  0,
  0,
  -1,
  0,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  0
]);
var FILTER_FREQUENCIES = new Uint16Array([
  20,
  22,
  25,
  28,
  32,
  36,
  40,
  45,
  50,
  56,
  63,
  70,
  80,
  90,
  100,
  110,
  125,
  140,
  160,
  180,
  200,
  225,
  250,
  280,
  315,
  355,
  400,
  450,
  500,
  560,
  630,
  700,
  800,
  900,
  1e3,
  1100,
  1200,
  1400,
  1600,
  1800,
  2e3,
  2200,
  2500,
  2800,
  3200,
  3600,
  4e3,
  4500,
  5e3,
  5600,
  6300,
  7e3,
  8e3,
  9e3,
  1e4,
  11e3,
  12e3,
  14e3,
  16e3,
  18e3,
  2e4
]);
var FILTER_GAIN = new Float32Array([
  0.002061673207208514,
  0.0022907487582415342,
  0.0026179999113082886,
  0.0029452515300363302,
  0.0032725040800869465,
  0.00359975709579885,
  0.004090638365596533,
  0.004581521265208721,
  0.0052360356785357,
  0.005890554282814264,
  0.006545078009366989,
  0.007363240700215101,
  0.008181413635611534,
  0.009163235314190388,
  0.01030871644616127,
  0.011617870070040226,
  0.013090716674923897,
  0.014727280475199223,
  0.016363922506570816,
  0.01832800917327404,
  0.020619623363018036,
  0.022911453619599342,
  0.02618592232465744,
  0.029460949823260307,
  0.03273661062121391,
  0.03601297363638878,
  0.039290107786655426,
  0.04584697633981705,
  0.052407778799533844,
  0.05897308513522148,
  0.06554346531629562,
  0.07211948186159134,
  0.08199533075094223,
  0.09188709408044815,
  0.1051042377948761,
  0.11835779994726181,
  0.13165250420570374,
  0.1483359932899475,
  0.16510066390037537,
  0.1853390485048294,
  0.20913858711719513,
  0.23316729068756104,
  0.2679491937160492,
  0.3033466935157776,
  0.3394542634487152,
  0.3763733506202698,
  0.4142135679721832,
  0.4931454360485077,
  0.5773502588272095,
  0.6681786179542542,
  0.7673270106315613,
  0,
  0.25118863582611084,
  0.2818382978439331,
  0.3162277638912201,
  0.3548133969306946,
  0.3981072008609772,
  0.4466835856437683,
  0.5011872053146362,
  0.5623413324356079,
  0.6309573650360107,
  0.7079457640647888,
  0.7943282723426819,
  0.8912509679794312,
  1,
  1.1220184564590454,
  1.258925437927246,
  1.4125375747680664,
  1.5848932266235352,
  1.778279423713684,
  1.9952623844146729,
  2.2387213706970215,
  2.5118863582611084,
  2.818382978439331,
  3.1622776985168457,
  3.5481340885162354,
  3.981071949005127,
  0,
  0.5011872053146362,
  0.5308844447135925,
  0.5623413324356079,
  0.5956621766090393,
  0.6309573650360107,
  0.6683439016342163,
  0.7079457640647888,
  0.7498942017555237,
  0.7943282723426819,
  0.8413951396942139,
  0.8912509679794312,
  0.9440609216690063,
  1,
  1.0592536926269531,
  1.1220184564590454,
  1.1885021924972534,
  1.258925437927246,
  1.3335214853286743,
  1.4125375747680664,
  1.496235728263855,
  1.5848932266235352,
  1.6788040399551392,
  1.778279423713684,
  1.8836491107940674,
  1.9952623844146729,
  -0.5,
  512,
  2,
  10,
  1.414199948310852,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0
]);
var FILTER_CUT = new Float32Array([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  1.414199948310852,
  10,
  2,
  512,
  -0.5,
  1.9952623844146729,
  1.8836491107940674,
  1.778279423713684,
  1.6788040399551392,
  1.5848932266235352,
  1.496235728263855,
  1.4125375747680664,
  1.3335214853286743,
  1.258925437927246,
  1.1885021924972534,
  1.1220184564590454,
  1.0592536926269531,
  1,
  0.9440609216690063,
  0.8912509679794312,
  0.8413951396942139,
  0.7943282723426819,
  0.7498942017555237,
  0.7079457640647888,
  0.6683439016342163,
  0.6309573650360107,
  0.5956621766090393,
  0.5623413324356079,
  0.5308844447135925,
  0.5011872053146362,
  0,
  3.981071949005127,
  3.5481340885162354,
  3.1622776985168457,
  2.818382978439331,
  2.5118863582611084,
  2.2387213706970215,
  1.9952623844146729,
  1.778279423713684,
  1.5848932266235352,
  1.4125375747680664,
  1.258925437927246,
  1.1220184564590454
]);
var MIX_DRY = new Int16Array([
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  496,
  480,
  464,
  449,
  434,
  419,
  405,
  390,
  376,
  362,
  349,
  336,
  322,
  310,
  297,
  285,
  273,
  261,
  250,
  239,
  228,
  217,
  206,
  196,
  186,
  177,
  167,
  158,
  149,
  140,
  132,
  124,
  116,
  108,
  101,
  94,
  87,
  81,
  74,
  68,
  62,
  57,
  52,
  47,
  42,
  37,
  33,
  29,
  25,
  22,
  19,
  16,
  13,
  10,
  8,
  6,
  5,
  4,
  3,
  2,
  1,
  1,
  0
]);
var MIX_WET = new Int16Array([
  0,
  0,
  1,
  1,
  2,
  3,
  4,
  5,
  6,
  8,
  10,
  13,
  16,
  19,
  22,
  25,
  29,
  33,
  37,
  42,
  47,
  52,
  57,
  62,
  68,
  74,
  81,
  87,
  94,
  101,
  108,
  116,
  124,
  132,
  140,
  149,
  158,
  167,
  177,
  186,
  196,
  206,
  217,
  228,
  239,
  250,
  261,
  273,
  285,
  297,
  310,
  322,
  336,
  349,
  362,
  376,
  390,
  405,
  419,
  434,
  449,
  464,
  480,
  496,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512,
  512
]);
var PAN_RIGHT = new Int16Array([
  0,
  0,
  6,
  13,
  19,
  26,
  32,
  38,
  45,
  51,
  57,
  64,
  70,
  76,
  83,
  89,
  95,
  101,
  108,
  114,
  120,
  126,
  133,
  139,
  145,
  151,
  157,
  163,
  169,
  175,
  181,
  187,
  193,
  199,
  205,
  211,
  216,
  222,
  228,
  234,
  239,
  245,
  250,
  256,
  262,
  267,
  272,
  278,
  283,
  288,
  294,
  299,
  304,
  309,
  314,
  319,
  324,
  329,
  334,
  339,
  344,
  348,
  353,
  358,
  362,
  367,
  371,
  375,
  380,
  384,
  388,
  392,
  396,
  400,
  404,
  408,
  412,
  416,
  419,
  423,
  427,
  430,
  434,
  437,
  440,
  443,
  447,
  450,
  453,
  456,
  459,
  461,
  464,
  467,
  469,
  472,
  474,
  477,
  479,
  481,
  483,
  485,
  487,
  489,
  491,
  493,
  495,
  496,
  498,
  499,
  501,
  502,
  503,
  504,
  505,
  506,
  507,
  508,
  509,
  510,
  510,
  511,
  511,
  511,
  512,
  512,
  512,
  512
]);
var PAN_LEFT = new Int16Array([
  512,
  512,
  512,
  512,
  512,
  511,
  511,
  511,
  510,
  510,
  509,
  508,
  507,
  506,
  505,
  504,
  503,
  502,
  501,
  499,
  498,
  496,
  495,
  493,
  491,
  489,
  487,
  485,
  483,
  481,
  479,
  477,
  474,
  472,
  469,
  467,
  464,
  461,
  459,
  456,
  453,
  450,
  447,
  443,
  440,
  437,
  434,
  430,
  427,
  423,
  419,
  416,
  412,
  408,
  404,
  400,
  396,
  392,
  388,
  384,
  380,
  375,
  371,
  367,
  362,
  358,
  353,
  348,
  344,
  339,
  334,
  329,
  324,
  319,
  314,
  309,
  304,
  299,
  294,
  288,
  283,
  278,
  272,
  267,
  262,
  256,
  250,
  245,
  239,
  234,
  228,
  222,
  216,
  211,
  205,
  199,
  193,
  187,
  181,
  175,
  169,
  163,
  157,
  151,
  145,
  139,
  133,
  126,
  120,
  114,
  108,
  101,
  95,
  89,
  83,
  76,
  70,
  64,
  57,
  51,
  45,
  38,
  32,
  26,
  19,
  13,
  6,
  0
]);
var DENSITY_MASK = new Uint8Array([
  0,
  12,
  14,
  15
]);
var DENSITY_TABLE = new Uint16Array([
  2848,
  337,
  2214,
  358,
  1544,
  363,
  1574,
  360,
  1101,
  311,
  1368,
  287,
  743,
  321,
  730,
  324,
  3325,
  354,
  2851,
  365,
  2411,
  318,
  2430,
  317,
  1709,
  292,
  1336,
  297,
  862,
  324,
  875,
  322,
  1961,
  276,
  575,
  290,
  862,
  324,
  875,
  322,
  1961,
  276,
  2122,
  314,
  1420,
  369,
  1430,
  368,
  575,
  290,
  1100,
  292,
  700,
  299,
  715,
  286,
  1750,
  354,
  1220,
  370,
  1544,
  363,
  1574,
  360
]);
var DELAY_TABLE = new Uint16Array([
  1,
  17,
  32,
  48,
  64,
  80,
  95,
  111,
  127,
  143,
  158,
  174,
  190,
  206,
  221,
  237,
  253,
  269,
  284,
  300,
  316,
  332,
  347,
  363,
  379,
  395,
  410,
  426,
  442,
  457,
  473,
  489,
  505,
  520,
  536,
  552,
  568,
  583,
  599,
  615,
  631,
  646,
  662,
  678,
  694,
  709,
  725,
  741,
  757,
  772,
  788,
  804,
  819,
  835,
  851,
  867,
  882,
  898,
  914,
  930,
  945,
  961,
  977,
  993
]);
var LFO_RATE = new Uint16Array([
  0,
  8,
  16,
  24,
  32,
  40,
  48,
  56,
  64,
  72,
  80,
  88,
  96,
  104,
  112,
  120,
  192,
  196,
  200,
  204,
  208,
  212,
  216,
  220,
  224,
  228,
  232,
  236,
  240,
  244,
  248,
  252,
  320,
  322,
  324,
  326,
  328,
  330,
  332,
  334,
  336,
  338,
  340,
  342,
  344,
  346,
  348,
  350,
  352,
  354,
  356,
  358,
  360,
  362,
  364,
  366,
  368,
  370,
  372,
  374,
  376,
  378,
  380,
  382,
  448,
  450,
  452,
  454,
  456,
  458,
  460,
  462,
  464,
  466,
  468,
  470,
  472,
  476,
  480,
  484,
  488,
  492,
  496,
  500,
  504,
  508,
  576,
  578,
  580,
  584,
  588,
  592,
  596,
  600,
  604,
  608,
  612,
  616,
  620,
  624,
  628,
  632,
  704,
  708,
  712,
  716,
  720,
  724,
  728,
  732,
  736,
  740,
  744,
  748,
  756,
  764,
  834,
  838,
  842,
  846,
  850,
  854,
  858,
  862,
  866,
  870,
  878,
  886
]);
var DELAY_OFFSET = new Uint16Array([
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  22,
  23,
  24,
  25,
  26,
  27,
  28,
  29,
  30,
  31,
  32,
  33,
  34,
  35,
  36,
  37,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  45,
  46,
  47,
  48,
  49,
  50,
  51,
  52,
  53,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  64,
  65,
  66,
  67,
  68,
  69,
  70,
  71,
  72,
  73,
  74,
  75,
  76,
  77,
  78,
  79,
  80,
  81,
  82,
  83,
  84,
  85,
  86,
  87,
  88,
  89,
  90,
  91,
  92,
  93,
  94,
  95,
  96,
  97,
  98,
  99,
  100,
  111,
  122,
  133,
  144,
  155,
  171,
  186,
  202,
  218,
  233,
  249,
  265,
  280,
  296,
  312,
  328,
  343,
  359,
  375,
  390,
  406,
  422,
  437,
  453,
  469,
  484,
  500
]);
var FADE_STEP = 1 / 32;
var BOOST = Math.fround(1.4142);
var VARIATION_INPUT_LEVEL = 181 / 64;
var RETURN_GAIN = 182 / 512 / Math.SQRT1_2;
var TRIANGLE_PEAK = 2 ** 22;
var TRIANGLE_SCALE = 1 / TRIANGLE_PEAK;
var chopFloat = /* @__PURE__ */ new Float32Array(1);
var chopBits = new Int32Array(chopFloat.buffer);
var MIN_PAN$1 = 1;
var MAX_PAN$1 = 127;
var PAN_RESOLUTION$1 = 126;
var panTableLeft$1 = /* @__PURE__ */ new Float32Array(127);
var panTableRight$1 = /* @__PURE__ */ new Float32Array(127);
for (let pan = MIN_PAN$1; pan <= MAX_PAN$1; pan++) {
  const realPan = (pan - MIN_PAN$1) / PAN_RESOLUTION$1;
  const tableIndex = pan - MIN_PAN$1;
  panTableLeft$1[tableIndex] = Math.cos(Math.PI / 2 * realPan);
  panTableRight$1[tableIndex] = Math.sin(Math.PI / 2 * realPan);
}
var TIME_TABLE = new Uint8Array([
  0,
  1,
  18,
  28,
  35,
  40,
  45,
  48,
  52,
  55,
  57,
  60,
  62,
  64,
  66,
  67,
  69,
  70,
  72,
  73,
  74,
  76,
  77,
  78,
  79,
  80,
  81,
  82,
  83,
  84,
  84,
  85,
  86,
  87,
  88,
  88,
  89,
  90,
  90,
  91,
  92,
  92,
  93,
  93,
  94,
  94,
  95,
  96,
  96,
  97,
  97,
  99,
  102,
  104,
  105,
  107,
  109,
  110,
  112,
  113,
  114,
  117,
  119,
  121,
  123,
  124,
  126,
  127,
  129,
  130,
  0,
  0
]);
var TIME_OFFSETS = new Int8Array([
  0,
  4,
  8,
  11,
  14,
  18,
  22,
  25,
  6,
  7,
  9,
  11,
  19,
  25,
  33,
  36,
  -95,
  -107,
  -112,
  -119,
  -122,
  -127,
  127,
  123,
  120,
  118,
  116,
  114,
  112,
  110,
  109,
  107
]);
var DAMP_INPUT = new Uint16Array([
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  105,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  104,
  103,
  103,
  103,
  103,
  102,
  102,
  102,
  102,
  101,
  101,
  100,
  100,
  99,
  99,
  98,
  98,
  97,
  97,
  96,
  95,
  95,
  94,
  93,
  92,
  91,
  91,
  90,
  89,
  88,
  87,
  86,
  85,
  84,
  83,
  82,
  81,
  80,
  79,
  78,
  77,
  76,
  75,
  74,
  73,
  72,
  71,
  70,
  69,
  68,
  67,
  66,
  65,
  64,
  63,
  62,
  61,
  60,
  59,
  58,
  57,
  56,
  55,
  54,
  53,
  52,
  51,
  50,
  50,
  49,
  48,
  47,
  46,
  45,
  44,
  44,
  43,
  42,
  41,
  41,
  40,
  39,
  38,
  38,
  37,
  36,
  36,
  35,
  34,
  34,
  33,
  32,
  32,
  31,
  30,
  30,
  29,
  29,
  28,
  28,
  27,
  27,
  26,
  26,
  25,
  25,
  24,
  24,
  23,
  23,
  22,
  22,
  21,
  21,
  21,
  20,
  20,
  19,
  19,
  19,
  18,
  18,
  18,
  17,
  17,
  17,
  16,
  16,
  16,
  15,
  15,
  15,
  14,
  14,
  14,
  14,
  13,
  13,
  13,
  12,
  12,
  12,
  12,
  12,
  11,
  11,
  11,
  11,
  10,
  10,
  10,
  10,
  10,
  9,
  9,
  9,
  9,
  9,
  9,
  8,
  8,
  8,
  8,
  8,
  8,
  7,
  7,
  7,
  7,
  7,
  7,
  7,
  6,
  6,
  6,
  6,
  6,
  6,
  6,
  6,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  2,
  2,
  2,
  2,
  2
]);
var DAMP_FEEDBACK = new Uint16Array([
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  3,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  13,
  15,
  16,
  18,
  20,
  22,
  25,
  27,
  29,
  32,
  35,
  38,
  41,
  44,
  47,
  50,
  54,
  57,
  61,
  64,
  68,
  71,
  75,
  79,
  83,
  86,
  90,
  94,
  98,
  102,
  105,
  109,
  113,
  117,
  120,
  124,
  128,
  131,
  135,
  138,
  142,
  145,
  148,
  152,
  155,
  158,
  161,
  164,
  167,
  170,
  172,
  175,
  178,
  180,
  183,
  185,
  188,
  190,
  192,
  195,
  197,
  199,
  201,
  203,
  205,
  206,
  208,
  210,
  212,
  213,
  215,
  216,
  218,
  219,
  220,
  222,
  223,
  224,
  225,
  227,
  228,
  229,
  230,
  231,
  232,
  233,
  234,
  234,
  235,
  236,
  237,
  237,
  238,
  239,
  240,
  240,
  241,
  241,
  242,
  242,
  243,
  243,
  244,
  244,
  245,
  245,
  246,
  246,
  247,
  247,
  247,
  248,
  248,
  248,
  249,
  249,
  249,
  249,
  250,
  250,
  250,
  250,
  251,
  251,
  251,
  251,
  251,
  252,
  252,
  252,
  252,
  252,
  252,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256,
  256
]);
var DIFFUSION_SCALE = new Uint8Array([
  0,
  2,
  5,
  10,
  20,
  30,
  40,
  50,
  60,
  80,
  100
]);
var DIFFUSION_STEP = new Uint16Array([
  458,
  565,
  150,
  205
]);
var DIFFUSION_TABLE = new Uint16Array([
  8262,
  10363,
  6776,
  8890,
  5374,
  7474,
  3149,
  6564,
  5300,
  6e3,
  4398,
  5064,
  3730,
  4330,
  2390,
  3758,
  7294,
  8182,
  5746,
  7692,
  4522,
  7306,
  3156,
  6540,
  2620,
  4717,
  2085,
  3756,
  1576,
  2735,
  1341,
  2451,
  458,
  565,
  150,
  205,
  512,
  2565,
  7700,
  12840,
  20540,
  100,
  0,
  0,
  145,
  232,
  290,
  377,
  436,
  523,
  581,
  668,
  755,
  813,
  901,
  959,
  1046,
  1133,
  1191,
  1279,
  1337,
  1424,
  1511,
  1569
]);
var ROOM_SIZE = new Uint16Array([
  145,
  232,
  290,
  377,
  436,
  523,
  581,
  668,
  755,
  813,
  901,
  959,
  1046,
  1133,
  1191,
  1279,
  1337,
  1424,
  1511,
  1569,
  1656,
  1715,
  1802,
  1889,
  1947,
  2034,
  2093,
  2180,
  2267,
  2325,
  2412,
  2500,
  2558,
  2645,
  2732,
  2790,
  2877,
  2965,
  3023,
  3110,
  3197,
  3255,
  3343,
  3430,
  3517,
  3575,
  3662,
  3750,
  3808,
  3895,
  3982,
  4069,
  4127,
  4215,
  4302,
  4389,
  4476,
  4534,
  4622,
  4709,
  4796,
  4883,
  4970,
  5029,
  5116,
  5203,
  5290,
  5377,
  5465,
  5552,
  5639,
  5726,
  5813,
  5872,
  5959,
  6046,
  6133,
  6220,
  6308,
  6395,
  6511,
  6598,
  6686,
  6773,
  6860,
  6947,
  7034,
  7122,
  7238,
  7325,
  7412,
  7500,
  7587,
  7703,
  7790,
  7877,
  7994,
  8081,
  8168,
  8284,
  8372,
  8488,
  8575,
  8691,
  8779,
  8895,
  9011,
  9098,
  9215,
  9331,
  9418,
  9534,
  9651,
  9767,
  9883,
  9970,
  10087,
  10203,
  10319,
  10436,
  10581,
  10697,
  10813,
  10930,
  11046,
  11191,
  11308,
  11453,
  11569,
  11715,
  11831,
  11976,
  12093,
  12238,
  12383,
  12529
]);
var ROOM_TIME_OFFSET = new Uint8Array([
  161,
  149,
  144,
  137,
  134,
  129,
  127,
  123,
  120,
  118,
  116,
  114,
  112,
  110,
  109,
  107,
  106,
  105,
  103,
  102,
  101,
  100,
  99,
  98,
  97,
  96,
  95,
  94,
  93,
  92,
  92,
  91,
  90,
  89,
  88,
  88,
  87,
  86,
  86,
  85,
  85,
  84,
  83,
  83,
  82,
  82,
  81,
  81,
  80,
  80,
  79,
  79,
  78,
  78,
  77,
  77,
  76,
  76,
  75,
  75,
  75,
  74,
  74,
  73,
  73,
  73,
  72,
  72,
  71,
  71,
  71,
  70,
  70,
  70,
  69,
  69,
  68,
  68,
  68,
  67,
  67,
  67,
  66,
  66,
  66,
  65,
  65,
  65,
  64,
  64,
  64,
  63,
  63,
  63,
  63,
  62,
  62,
  62,
  61,
  61,
  61,
  60,
  60,
  60,
  60,
  59,
  59,
  59,
  58,
  58,
  58,
  58,
  57,
  57,
  57,
  56,
  56,
  56,
  56,
  55,
  55,
  55,
  54,
  54,
  54,
  54,
  53,
  53,
  53,
  52,
  52,
  52,
  52,
  51,
  51,
  51
]);
var ROOM_GAIN = new Int16Array([
  0,
  0,
  2,
  54,
  20,
  4,
  0,
  0,
  0,
  84,
  25,
  4,
  2,
  0,
  0,
  84,
  32,
  4,
  -2,
  0,
  2,
  22283,
  3260,
  -17064
]);
var ROOM_STEP = new Uint8Array([
  1,
  3,
  2,
  0,
  1,
  2,
  3,
  0,
  2,
  3,
  1,
  0,
  1,
  3,
  2,
  64
]);
var CENTER_PAN = 362;
var DEFAULT_RETURN = Math.fround(64 / 127);
var OUTPUT_GAIN$1 = 512 / CENTER_PAN;
var PARAMETER_RANGES$16 = {
  2: [1, 127],
  5: [8, 40],
  6: [52, 76],
  7: [28, 58],
  8: [52, 76],
  14: [0, 1]
};
var FLANGER_RANGES = {
  ...PARAMETER_RANGES$16,
  3: [0, 63],
  13: [4, 124]
};
var INPUT_LEVEL = 103 / 32;
var COEFFICIENT_LIST = Array.from({ length: 79 }, (_, i) => 109 + i);
var ADDRESS_LIST = Array.from({ length: 27 }, (_, i) => 36 + i);
var INSERTION_INPUT_LEVEL = 24 / 11;
var INSERTION_OUTPUT_GAIN = 235 / 512;
var CUTOFF_OFFSET = new Uint16Array([
  0,
  1023,
  1018,
  1011,
  1004,
  996,
  988,
  978,
  969,
  960,
  955,
  948,
  943,
  936,
  929,
  922,
  915,
  907,
  899,
  893,
  889,
  884,
  879,
  874,
  868,
  862,
  856,
  850,
  843,
  837,
  831,
  827,
  823,
  819,
  815,
  810,
  806,
  801,
  796,
  791,
  785,
  780,
  774,
  768,
  765,
  762,
  758,
  755,
  751,
  748,
  744,
  740,
  736,
  732,
  727,
  723,
  718,
  714,
  709,
  704,
  701,
  699,
  696,
  693,
  690,
  687,
  684,
  681,
  677,
  674,
  671,
  667,
  663,
  660,
  656,
  652,
  648,
  644,
  640,
  637,
  635,
  633,
  631,
  628,
  626,
  623,
  621,
  618,
  615,
  612,
  610,
  607,
  604,
  601,
  598,
  594,
  591,
  588,
  584,
  581,
  577,
  575,
  573,
  571,
  569,
  567,
  565,
  563,
  561,
  559,
  557,
  554,
  552,
  550,
  547,
  545,
  543,
  540,
  538,
  535,
  532,
  530,
  527,
  524,
  521,
  518,
  515,
  513
]);
var OUTPUT_LEVEL = new Float32Array([
  0,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  0.0022320044,
  0.0030380061,
  3968008e-9,
  502201e-8,
  0.0062000123,
  7502015e-9,
  8928018e-9,
  0.010478021,
  0.012152025,
  0.0139500275,
  0.015872031,
  0.017918035,
  0.02008804,
  0.022382045,
  0.02480005,
  0.027342055,
  0.03000806,
  0.032798067,
  0.03571207,
  0.03875008,
  0.041912083,
  0.04519809,
  0.0486081,
  0.052142106,
  0.05580011,
  0.059582118,
  0.063488126,
  0.06751814,
  0.07167214,
  0.07595015,
  0.08035216,
  0.08487817,
  0.08952818,
  0.094302185,
  0.0992002,
  0.10422221,
  0.10936822,
  0.11463823,
  0.12003224,
  0.12555026,
  0.13119227,
  0.13695827,
  0.14284828,
  0.1488623,
  0.15500031,
  0.16126232,
  0.16764833,
  0.17415835,
  0.18079236,
  0.18755038,
  0.1944324,
  0.2014384,
  0.20856842,
  0.21582243,
  0.22320044,
  0.23070246,
  0.23832847,
  0.24607849,
  0.2539525,
  0.26195052,
  0.27007255,
  0.27831855,
  0.28668857,
  0.2951826,
  0.3038006,
  0.31254262,
  0.32140863,
  0.33039865,
  0.33951268,
  0.3487507,
  0.35811272,
  0.36759874,
  0.37720874,
  0.38694277,
  0.3968008,
  0.4067828,
  0.41688883,
  0.42711887,
  0.43747288,
  0.4479509,
  0.45855293,
  0.46927893,
  0.48012897,
  0.491103,
  0.502201,
  0.513423,
  0.52476907,
  0.5362391,
  0.5478331,
  0.5595511,
  0.57139313,
  0.5833592,
  0.5954492,
  0.6076632,
  0.62000126,
  0.6324633,
  0.6450493,
  0.6577593,
  0.6705933,
  0.6835514,
  0.6966334,
  0.7098394,
  0.72316945,
  0.73662347,
  0.7502015,
  0.7639035,
  0.7777296,
  0.79167956,
  0.8057536,
  0.81995165,
  0.8342737,
  0.8487197,
  0.8632897,
  0.87798375,
  0.89280176,
  0.9077438,
  0.92280984,
  0.9379999,
  0.9533139,
  0.96875197,
  0.98431396,
  1
]);
var CLIP_HIGH = 131071 / 32768;
var ER_PATTERNS = new Int16Array([
  0,
  255,
  110,
  122,
  180,
  93,
  260,
  83,
  550,
  -95,
  610,
  68,
  670,
  63,
  850,
  100,
  1060,
  -83,
  1170,
  70,
  1410,
  -60,
  1580,
  79,
  1760,
  68,
  2010,
  59,
  0,
  255,
  220,
  132,
  460,
  108,
  730,
  -100,
  1100,
  92,
  1580,
  -88,
  1970,
  -84,
  2430,
  78,
  2700,
  -74,
  3210,
  70,
  3700,
  66,
  4470,
  64,
  4850,
  -60,
  5120,
  62,
  0,
  255,
  1050,
  112,
  1650,
  92,
  2550,
  -116,
  3050,
  78,
  3750,
  84,
  4310,
  -72,
  5e3,
  -88,
  5570,
  -64,
  6250,
  -70,
  7290,
  -78,
  7980,
  70,
  8510,
  60,
  8900,
  56,
  3390,
  24,
  3950,
  26,
  4240,
  -28,
  4550,
  -30,
  4880,
  34,
  5220,
  38,
  5660,
  42,
  5920,
  -48,
  6100,
  50,
  6450,
  56,
  6790,
  65,
  7020,
  -93,
  7270,
  63,
  7697,
  255,
  40,
  48,
  60,
  53,
  100,
  52,
  140,
  57,
  170,
  58,
  200,
  56,
  220,
  66,
  300,
  69,
  340,
  72,
  380,
  80,
  420,
  78,
  500,
  88,
  540,
  99,
  610,
  103,
  150,
  22,
  450,
  24,
  970,
  -30,
  1110,
  38,
  1380,
  42,
  1700,
  48,
  1910,
  -56,
  2300,
  68,
  2510,
  60,
  2790,
  -72,
  3140,
  78,
  3400,
  117,
  3680,
  126,
  4030,
  255,
  0,
  255,
  1050,
  112,
  1650,
  92,
  2550,
  -116,
  3050,
  78,
  4310,
  -72,
  5e3,
  -88,
  5570,
  -64,
  6250,
  -70,
  7290,
  -78,
  7980,
  70,
  8510,
  60,
  8900,
  56,
  9380,
  -60,
  0,
  255,
  1050,
  112,
  1650,
  92,
  2550,
  -116,
  3750,
  84,
  4310,
  -72,
  5e3,
  -88,
  5570,
  -64,
  7290,
  -78,
  7980,
  80,
  8510,
  68,
  8900,
  98,
  9380,
  -77,
  10220,
  -70,
  2064,
  18,
  2673,
  20,
  3058,
  -22,
  3275,
  -24,
  3756,
  26,
  4450,
  28,
  4824,
  31,
  5149,
  -34,
  5643,
  37,
  6039,
  41,
  6450,
  46,
  6930,
  -51,
  7482,
  58,
  8484,
  255,
  3390,
  23,
  3950,
  25,
  4240,
  -27,
  4550,
  -29,
  4880,
  33,
  5220,
  36,
  5660,
  40,
  5920,
  -46,
  6100,
  47,
  6450,
  53,
  6790,
  60,
  7020,
  -81,
  7270,
  79,
  7697,
  105
]);
var ROOM_SCALE = new Uint8Array([
  1,
  3,
  4,
  6,
  7,
  9,
  10,
  12,
  14,
  15,
  17,
  18,
  20,
  21,
  23,
  25,
  26,
  28,
  29,
  31,
  32,
  34,
  35,
  37,
  39,
  40,
  42,
  43,
  45,
  46,
  48,
  50,
  51,
  53,
  54,
  56,
  57,
  59,
  61,
  62,
  64,
  65,
  67,
  68,
  70
]);
var LIVENESS_OFFSET = new Uint8Array([
  88,
  98,
  108,
  116,
  122,
  128,
  138,
  148,
  160,
  173,
  188
]);
var DIFFUSION_ADDRESS = new Uint8Array([
  1,
  3,
  5,
  8,
  11,
  16,
  21,
  31,
  41,
  61,
  81
]);
var HIGH_DAMP_FREQUENCY = new Uint8Array([
  0,
  46,
  48,
  50,
  51,
  52,
  53,
  54,
  55,
  58,
  60
]);
var DENSITY_ROW = new Uint16Array([
  6,
  5,
  4,
  6,
  4,
  4,
  6,
  5,
  4,
  6,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4,
  4
]);
var REFLECTION_GAIN = new Uint16Array([
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  3,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
  10,
  11,
  13,
  15,
  16,
  18,
  20,
  22,
  25,
  27,
  29,
  32,
  35,
  38,
  41,
  44,
  47,
  50,
  54,
  57,
  61,
  64,
  68,
  71,
  75,
  79,
  83,
  86,
  90,
  94,
  98,
  102,
  105,
  109,
  113,
  117,
  120,
  124,
  128,
  131,
  135,
  138,
  142,
  145,
  148,
  152,
  155,
  158,
  161,
  164,
  167,
  170,
  172,
  175,
  178,
  180,
  183,
  185,
  188,
  190,
  192,
  195,
  197,
  199,
  201,
  203,
  205,
  206,
  208,
  210,
  212,
  213,
  215,
  216,
  218,
  219,
  220,
  222,
  223,
  224,
  225,
  227,
  228,
  229,
  230,
  231,
  232,
  233,
  234,
  234,
  235,
  236,
  237,
  237,
  238,
  239,
  240,
  240,
  241,
  241,
  242,
  242,
  243,
  243,
  244,
  244,
  245,
  245,
  246,
  246,
  247,
  247,
  247,
  248,
  248,
  248,
  249,
  249,
  249,
  249,
  250,
  250,
  250,
  250,
  251,
  251,
  251,
  251,
  251,
  252,
  252,
  252,
  252,
  252,
  252,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  253,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  254,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255,
  255
]);
var ER_RANGES = {
  0: [0, 5],
  1: [0, 44],
  2: [0, 10],
  3: [0, 63],
  4: [1, 127],
  5: [0, 52],
  6: [34, 60],
  10: [0, 10],
  11: [0, 3],
  12: [1, 10]
};
var GATE_RANGES = {
  ...ER_RANGES,
  0: [0, 1]
};
var DELAY_LEVEL = new Float32Array([
  0,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  1953125e-9,
  0.0022320044226944447,
  0.0030380061361938715,
  0.003968007862567902,
  0.005022009834647179,
  0.006200012285262346,
  0.0075020152144134045,
  0.008928017690777779,
  0.010478020645678043,
  0.012152024544775486,
  0.013950027525424957,
  0.015872031450271606,
  0.01791803538799286,
  0.020088039338588715,
  0.022382045164704323,
  0.024800049141049385,
  0.0273420549929142,
  0.030008060857653618,
  0.03279806673526764,
  0.035712070763111115,
  0.03875007852911949,
  0.04191208258271217,
  0.04519809037446976,
  0.048608098179101944,
  0.052142105996608734,
  0.05580011010169983,
  0.059582117944955826,
  0.06348812580108643,
  0.06751813739538193,
  0.07167214155197144,
  0.07595015317201614,
  0.08035215735435486,
  0.08487816900014877,
  0.08952818065881729,
  0.09430218487977982,
  0.09920019656419754,
  0.10422220826148987,
  0.1093682199716568,
  0.11463823169469833,
  0.12003224343061447,
  0.1255502551794052,
  0.13119226694107056,
  0.1369582712650299,
  0.14284828305244446,
  0.1488623023033142,
  0.15500031411647797,
  0.16126231849193573,
  0.1676483303308487,
  0.17415834963321686,
  0.18079236149787903,
  0.1875503808259964,
  0.19443239271640778,
  0.20143839716911316,
  0.20856842398643494,
  0.21582242846488953,
  0.22320044040679932,
  0.2307024598121643,
  0.2383284717798233,
  0.2460784912109375,
  0.2539525032043457,
  0.2619505226612091,
  0.2700725495815277,
  0.2783185541629791,
  0.28668856620788574,
  0.29518258571624756,
  0.3038006126880646,
  0.3125426173210144,
  0.32140862941741943,
  0.33039864897727966,
  0.3395126760005951,
  0.3487507104873657,
  0.35811272263526917,
  0.3675987422466278,
  0.37720873951911926,
  0.3869427740573883,
  0.39680078625679016,
  0.4067828059196472,
  0.4168888330459595,
  0.42711886763572693,
  0.4374728798866272,
  0.44795089960098267,
  0.45855292677879333,
  0.4692789316177368,
  0.4801289737224579,
  0.49110299348831177,
  0.5022010207176208,
  0.5134230256080627,
  0.5247690677642822,
  0.5362390875816345,
  0.5478330850601196,
  0.5595511198043823,
  0.5713931322097778,
  0.5833591818809509,
  0.5954492092132568,
  0.6076632142066956,
  0.6200012564659119,
  0.632463276386261,
  0.6450492739677429,
  0.6577593088150024,
  0.6705933213233948,
  0.6835513710975647,
  0.6966333985328674,
  0.709839403629303,
  0.7231694459915161,
  0.7366234660148621,
  0.7502015233039856,
  0.7639034986495972,
  0.7777295708656311,
  0.7916795611381531,
  0.8057535886764526,
  0.8199516534805298,
  0.8342736959457397,
  0.8487197160720825,
  0.8632897138595581,
  0.8779837489128113,
  0.8928017616271973,
  0.9077438116073608,
  0.9228098392486572,
  0.9379999041557312,
  0.9533138871192932,
  0.9687519669532776,
  0.98431396484375,
  1
]);
var KARAOKE_DELAY = new Uint16Array([
  1,
  32,
  64,
  95,
  127,
  158,
  190,
  221,
  253,
  284,
  316,
  347,
  379,
  410,
  442,
  473,
  505,
  536,
  568,
  599,
  631,
  662,
  694,
  725,
  757,
  788,
  820,
  851,
  883,
  914,
  946,
  977,
  1009,
  1040,
  1072,
  1103,
  1135,
  1166,
  1198,
  1229,
  1261,
  1292,
  1324,
  1355,
  1386,
  1418,
  1449,
  1481,
  1512,
  1544,
  1575,
  1607,
  1638,
  1670,
  1701,
  1733,
  1764,
  1796,
  1827,
  1859,
  1890,
  1922,
  1953,
  1985,
  2016,
  2048,
  2079,
  2111,
  2142,
  2174,
  2205,
  2237,
  2268,
  2300,
  2331,
  2363,
  2394,
  2426,
  2457,
  2489,
  2520,
  2552,
  2583,
  2615,
  2646,
  2677,
  2709,
  2740,
  2772,
  2803,
  2835,
  2866,
  2898,
  2929,
  2961,
  2992,
  3024,
  3055,
  3087,
  3118,
  3150,
  3181,
  3213,
  3244,
  3276,
  3307,
  3339,
  3370,
  3402,
  3433,
  3465,
  3496,
  3528,
  3559,
  3591,
  3622,
  3654,
  3685,
  3717,
  3748,
  3780,
  3811,
  3843,
  3874,
  3906,
  3937,
  3969,
  4e3
]);
var InterpolationTypes = {
  /**
  * Linear interpolation. Fast with acceptable quality.
  */
  linear: 0,
  /**
  * Nearest neighbor, essentially no interpolation.
  * Fastest, but lowest quality.
  * It may be desirable in some cases to make the sound "crispier".
  */
  nearestNeighbor: 1,
  /**
  * Cubic Hermite interpolation. Good quality with little artifacting. (Default)
  *
  * Recommended for most use-cases.
  */
  hermite: 2,
  /**
  * 32-point windowed sinc interpolation.
  *
  * Very high quality with almost no aliasing or harmonic distortion,
  * usable in real time, but at a significantly higher CPU cost.
  */
  sinc32: 3,
  /**
  * 128-point windowed sinc interpolation with antialiasing.
  *
  * The best quality, but extremely high cpu cost.
  *
  * > **Warning**
  * >
  * > This is very slow (especially for pitched up samples) and is meant for offline rendering, not real time playback.
  */
  sinc128: 4
};
function besselI0$1(x) {
  let sum = 1;
  let term = 1;
  for (let k2 = 1; k2 < 32; k2++) {
    term *= (x / (2 * k2)) ** 2;
    sum += term;
  }
  return sum;
}
function kaiser(t, beta) {
  return besselI0$1(beta * Math.sqrt(1 - t * t)) / besselI0$1(beta);
}
var SINC_TAPS = 16;
var SINC_NEWER = 7;
var SINC_PHASES = 1024;
var SINC_TABLE = new Float32Array(1025 * SINC_TAPS);
for (let phase = 0; phase <= SINC_PHASES; phase++) {
  const row = phase * SINC_TAPS;
  let sum = 0;
  for (let k2 = 0; k2 < SINC_TAPS; k2++) {
    const t = k2 - SINC_NEWER - phase / SINC_PHASES;
    const v = (t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * kaiser(t / (SINC_TAPS / 2), 8);
    SINC_TABLE[row + k2] = v;
    sum += v;
  }
  for (let k2 = 0; k2 < SINC_TAPS; k2++) SINC_TABLE[row + k2] /= sum;
}
var HARDWARE_RATE = 32e3;
var L$1 = {
  diffuser1: 0,
  diffuser2: 1,
  diffuser3: 2,
  diffuser4: 3,
  leftAllpass1: 4,
  leftDelay1: 5,
  leftAllpass2: 6,
  leftDelay2: 7,
  rightAllpass1: 8,
  rightDelay1: 9,
  rightAllpass2: 10,
  rightDelay2: 11
};
var DAMP_BRIGHT = 1 / 8;
var DAMP_MEDIUM = 2 / 8;
var DAMP_DARK = 31 / 64;
var SMALL_DIFFUSER = [
  323,
  239,
  143,
  1
];
var SMALL_LEFT = {
  allpass1: 247,
  delay1: 827,
  allpass2: 506,
  delay2: 1695
};
var SMALL_RIGHT = {
  allpass1: 267,
  delay1: 895,
  allpass2: 467,
  delay2: 1565
};
var MEDIUM_DIFFUSER = [
  917,
  378,
  111,
  77
];
var MEDIUM_LEFT = {
  allpass1: 666,
  delay1: 1914,
  allpass2: 814,
  delay2: 2340
};
var MEDIUM_RIGHT = {
  allpass1: 743,
  delay1: 2137,
  allpass2: 782,
  delay2: 2249
};
var MEDIUM_TAPS_LEFT = [
  [L$1.diffuser4, 20],
  [L$1.leftDelay2, 585],
  [L$1.rightDelay1, 478],
  [L$1.rightDelay2, 562]
];
var MEDIUM_TAPS_RIGHT = [
  [L$1.diffuser4, 20],
  [L$1.leftDelay2, 1895],
  [L$1.rightDelay1, 1550],
  [L$1.rightDelay2, 1821]
];
var CHARACTERS$1 = [
  {
    inputGain: 1 / 8,
    diffuser: SMALL_DIFFUSER,
    diffuser4Allpass: false,
    left: {
      ...SMALL_LEFT,
      damping: DAMP_MEDIUM
    },
    right: {
      ...SMALL_RIGHT,
      damping: DAMP_DARK
    },
    outLeft: [
      [L$1.leftAllpass1, 0],
      [L$1.leftDelay2, 942],
      [L$1.rightDelay1, 150],
      [L$1.rightDelay2, 261]
    ],
    outRight: [
      [L$1.leftAllpass1, 0],
      [L$1.leftDelay2, 283],
      [L$1.rightDelay1, 497],
      [L$1.rightDelay2, 869]
    ]
  },
  {
    inputGain: 1 / 8,
    diffuser: MEDIUM_DIFFUSER,
    diffuser4Allpass: false,
    left: {
      ...MEDIUM_LEFT,
      damping: DAMP_BRIGHT
    },
    right: {
      ...MEDIUM_RIGHT,
      damping: DAMP_DARK
    },
    outLeft: MEDIUM_TAPS_LEFT,
    outRight: MEDIUM_TAPS_RIGHT
  },
  {
    inputGain: 1 / 8,
    diffuser: MEDIUM_DIFFUSER,
    diffuser4Allpass: false,
    left: {
      ...MEDIUM_LEFT,
      damping: DAMP_DARK
    },
    right: {
      ...MEDIUM_RIGHT,
      damping: DAMP_DARK
    },
    outLeft: MEDIUM_TAPS_LEFT,
    outRight: MEDIUM_TAPS_RIGHT
  },
  {
    inputGain: 1 / 4,
    diffuser: MEDIUM_DIFFUSER,
    diffuser4Allpass: false,
    left: {
      ...MEDIUM_LEFT,
      damping: DAMP_DARK
    },
    right: {
      ...MEDIUM_RIGHT,
      damping: DAMP_DARK
    },
    outLeft: [
      [L$1.leftDelay1, 1550],
      [L$1.leftDelay2, 1895],
      [L$1.rightDelay1, 534],
      [L$1.rightDelay2, 562]
    ],
    outRight: [
      [L$1.leftDelay1, 478],
      [L$1.leftDelay2, 585],
      [L$1.rightDelay1, 1730],
      [L$1.rightDelay2, 1821]
    ]
  },
  {
    inputGain: 1 / 8,
    diffuser: [
      926,
      381,
      112,
      1
    ],
    diffuser4Allpass: true,
    left: {
      allpass1: 774,
      delay1: 2227,
      allpass2: 950,
      delay2: 2731,
      damping: DAMP_DARK
    },
    right: {
      allpass1: 860,
      delay1: 2474,
      allpass2: 909,
      delay2: 1989,
      damping: DAMP_DARK
    },
    outLeft: [
      [L$1.leftDelay1, 1803],
      [L$1.leftDelay2, 2212],
      [L$1.rightDelay1, 618],
      [L$1.rightDelay2, 384]
    ],
    outRight: [
      [L$1.leftDelay1, 556],
      [L$1.leftDelay2, 682],
      [L$1.rightDelay1, 2003],
      [L$1.rightDelay2, 1734]
    ]
  },
  {
    inputGain: 1 / 8,
    diffuser: SMALL_DIFFUSER,
    diffuser4Allpass: true,
    left: {
      ...SMALL_LEFT,
      damping: DAMP_BRIGHT
    },
    right: {
      ...SMALL_RIGHT,
      damping: DAMP_MEDIUM
    },
    outLeft: [
      [L$1.leftDelay1, 459],
      [L$1.leftDelay2, 942],
      [L$1.rightDelay1, 150],
      [L$1.rightDelay2, 261]
    ],
    outRight: [
      [L$1.leftDelay1, 138],
      [L$1.leftDelay2, 283],
      [L$1.rightDelay1, 497],
      [L$1.rightDelay2, 869]
    ]
  }
];
var DATTORRO_LEVEL_GAIN = 1 / (345 * GS_SENDS_GAIN);
var MAX_DIFFUSER = [
  0,
  1,
  2,
  3
].map((stage) => Math.max(...CHARACTERS$1.map((c) => c.diffuser[stage])));
var maxTank = (key) => Math.max(...CHARACTERS$1.flatMap((c) => [c.left[key], c.right[key]]));
var MAX_TANK = {
  allpass1: maxTank("allpass1"),
  delay1: maxTank("delay1"),
  allpass2: maxTank("allpass2"),
  delay2: maxTank("delay2")
};
var FEEDBACK_LIMIT = 380 / 256;
var DELAY_FEEDBACK_GAIN = -31 / 63;
var RATE_HZ = 64 * HARDWARE_RATE / 2 ** 24;
var DELAY_TIME_SEGMENTS = [
  {
    start: 1,
    end: 20,
    timeStart: 0.1,
    resolution: 0.1
  },
  {
    start: 20,
    end: 35,
    timeStart: 2,
    resolution: 0.2
  },
  {
    start: 35,
    end: 45,
    timeStart: 5,
    resolution: 0.5
  },
  {
    start: 45,
    end: 55,
    timeStart: 10,
    resolution: 1
  },
  {
    start: 55,
    end: 70,
    timeStart: 20,
    resolution: 2
  },
  {
    start: 70,
    end: 80,
    timeStart: 50,
    resolution: 5
  },
  {
    start: 80,
    end: 90,
    timeStart: 100,
    resolution: 10
  },
  {
    start: 90,
    end: 105,
    timeStart: 200,
    resolution: 20
  },
  {
    start: 105,
    end: 116,
    timeStart: 500,
    resolution: 50
  }
];
var TIME_CENTER_MS = (/* @__PURE__ */ new Float64Array(116)).fill(0.1);
for (const segment of DELAY_TIME_SEGMENTS) for (let value = segment.start; value < segment.end; value++) TIME_CENTER_MS[value] = segment.timeStart + (value - segment.start) * segment.resolution;
var FEEDBACK_STEP = 124 / 8192;
var RATIO_STEP = 1 / 24;
var STAGE_GAIN = (127 / 128) ** 3;
var STAGE_INPUT = 127 / 256;
var STAGE_OUTPUT = STAGE_GAIN / STAGE_INPUT;
var MONO_INPUT = STAGE_INPUT * 127 / 128;
var LINE_INPUT = 127 / 128;
var SATURATED_INPUT = 64 / 127;
var SATURATED_OUTPUT = 127 / 256;
var LEVEL_TABLE = new Uint8Array([
  0,
  1,
  1,
  2,
  3,
  4,
  4,
  5,
  6,
  6,
  7,
  8,
  9,
  9,
  10,
  11,
  12,
  12,
  13,
  14,
  15,
  15,
  16,
  17,
  18,
  19,
  19,
  20,
  21,
  22,
  23,
  23,
  24,
  25,
  26,
  27,
  28,
  28,
  29,
  30,
  31,
  32,
  33,
  34,
  34,
  35,
  36,
  37,
  38,
  39,
  40,
  41,
  42,
  43,
  44,
  44,
  45,
  46,
  47,
  48,
  49,
  50,
  51,
  52,
  53,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  61,
  62,
  63,
  64,
  65,
  66,
  67,
  68,
  70,
  71,
  72,
  73,
  74,
  75,
  76,
  77,
  78,
  79,
  81,
  82,
  83,
  84,
  85,
  86,
  87,
  89,
  90,
  91,
  92,
  93,
  95,
  96,
  97,
  98,
  99,
  101,
  102,
  103,
  104,
  106,
  107,
  108,
  110,
  111,
  112,
  114,
  115,
  116,
  117,
  119,
  120,
  122,
  123,
  124,
  126,
  127
]);
var PAN_TABLE = new Uint8Array([
  127,
  127,
  126,
  126,
  125,
  125,
  125,
  124,
  124,
  123,
  123,
  123,
  122,
  122,
  121,
  121,
  120,
  120,
  119,
  119,
  119,
  118,
  118,
  117,
  117,
  116,
  116,
  115,
  115,
  114,
  114,
  113,
  113,
  112,
  112,
  111,
  111,
  110,
  110,
  109,
  109,
  108,
  108,
  107,
  106,
  106,
  105,
  105,
  104,
  103,
  103,
  102,
  102,
  101,
  100,
  100,
  99,
  98,
  98,
  97,
  96,
  96,
  95,
  94,
  94,
  93,
  92,
  91,
  91,
  90,
  89,
  88,
  88,
  87,
  86,
  85,
  84,
  83,
  83,
  82,
  81,
  80,
  79,
  78,
  77,
  76,
  75,
  74,
  73,
  72,
  71,
  70,
  69,
  68,
  66,
  65,
  64,
  63,
  62,
  60,
  59,
  58,
  56,
  55,
  53,
  52,
  50,
  49,
  47,
  45,
  44,
  42,
  40,
  38,
  36,
  34,
  32,
  30,
  27,
  25,
  22,
  20,
  17,
  14,
  11,
  7,
  4,
  0
]);
function panLeft(pan) {
  return PAN_TABLE[pan] / 128;
}
var GAIN = STAGE_GAIN * 127 / 128;
var PEAKING_TABLE = new Float32Array([
  191.25,
  74.73,
  -11.6174,
  189.79,
  74.57,
  -10.7023,
  188.61,
  73.23,
  -9.6792,
  187.46,
  71.6,
  -8.5194,
  186.45,
  73.04,
  -7.8654,
  185.46,
  73.1,
  -6.8849,
  184.73,
  72.66,
  -5.9839,
  184,
  71.51,
  -4.8755,
  183.29,
  72.3,
  -3.9745,
  182.7,
  72.44,
  -3.0318,
  182.23,
  70.87,
  -1.9097,
  181.76,
  70.6,
  -0.9081,
  181.39,
  70.35,
  0,
  181.39,
  70.35,
  0.9224,
  181.39,
  70.35,
  1.9311,
  181.39,
  70.35,
  2.9895,
  181.39,
  70.35,
  4.0012,
  181.39,
  70.35,
  4.9685,
  181.39,
  70.35,
  6.0029,
  181.39,
  70.35,
  6.9757,
  181.39,
  70.35,
  7.9808,
  181.39,
  70.35,
  8.9204,
  181.39,
  70.35,
  9.9421,
  181.39,
  70.35,
  10.9792,
  181.39,
  70.35,
  11.9055,
  184.73,
  108.74,
  -11.7206,
  184,
  107.69,
  -10.6527,
  183.29,
  107.9,
  -9.6792,
  182.7,
  110.47,
  -9.1631,
  182.23,
  107.32,
  -7.789,
  181.76,
  106.76,
  -6.7532,
  181.36,
  108.1,
  -6.0563,
  180.99,
  107.33,
  -4.9666,
  180.67,
  106.2,
  -3.8679,
  180.36,
  106.33,
  -2.8728,
  180.11,
  106.1,
  -1.8983,
  179.88,
  105.07,
  -0.7953,
  179.66,
  106.53,
  0,
  179.66,
  106.53,
  0.8183,
  179.66,
  106.53,
  1.9172,
  179.66,
  106.53,
  2.8925,
  179.66,
  106.53,
  3.9072,
  179.66,
  106.53,
  4.938,
  179.66,
  106.53,
  5.8593,
  179.66,
  106.53,
  6.8886,
  179.66,
  106.53,
  7.8955,
  179.66,
  106.53,
  8.9522,
  179.66,
  106.53,
  9.8942,
  179.66,
  106.53,
  10.9288,
  179.66,
  106.53,
  11.9077,
  181.36,
  137.31,
  -11.718,
  180.99,
  137.99,
  -10.9476,
  180.67,
  136.35,
  -9.6792,
  180.36,
  136.51,
  -8.7214,
  180.11,
  136.15,
  -7.7219,
  179.88,
  134.66,
  -6.4661,
  179.66,
  136.7,
  -5.9162,
  179.46,
  136.3,
  -4.8066,
  179.3,
  135.85,
  -3.7179,
  179.16,
  135.74,
  -2.7745,
  179.02,
  136.63,
  -1.9591,
  178.91,
  136.17,
  -0.9238,
  178.8,
  136.65,
  0,
  178.8,
  136.65,
  0.8342,
  178.8,
  136.65,
  1.9522,
  178.8,
  136.65,
  2.9426,
  178.8,
  136.65,
  3.9711,
  178.8,
  136.65,
  5.0145,
  178.8,
  136.65,
  5.9459,
  178.8,
  136.65,
  6.9851,
  178.8,
  136.65,
  8.0007,
  178.8,
  136.65,
  9.0655,
  178.8,
  136.65,
  10.0139,
  178.8,
  136.65,
  11.0547,
  178.8,
  136.65,
  12.039,
  179.66,
  156,
  -11.7316,
  179.46,
  155.26,
  -10.4576,
  179.3,
  155.69,
  -9.6708,
  179.16,
  154.83,
  -8.4375,
  179.02,
  156.46,
  -8.085,
  178.91,
  155.87,
  -6.9357,
  178.8,
  156.29,
  -6.0909,
  178.71,
  155.14,
  -4.7638,
  178.63,
  154.99,
  -3.7417,
  178.55,
  155.4,
  -2.8214,
  178.5,
  155.14,
  -1.9043,
  178.41,
  156.17,
  -0.9436,
  199.41,
  177.36,
  0,
  199.41,
  177.36,
  0.8607,
  199.41,
  177.36,
  2.0103,
  199.41,
  177.36,
  3.0254,
  199.41,
  177.36,
  4.0767,
  199.41,
  177.36,
  5.1406,
  199.41,
  177.36,
  6.0882,
  199.41,
  177.36,
  7.1436,
  199.41,
  177.36,
  8.1733,
  199.41,
  177.36,
  9.2511,
  199.41,
  177.36,
  10.2098,
  199.41,
  177.36,
  11.2607,
  199.41,
  177.36,
  12.2535,
  178.71,
  167.87,
  -11.8684,
  178.63,
  166.95,
  -10.2079,
  178.55,
  167.9,
  -9.9175,
  178.47,
  168.31,
  -9.0597,
  178.41,
  168.55,
  -8.3507,
  199.41,
  189.66,
  -7.3897,
  199.38,
  188.57,
  -5.8669,
  199.32,
  189.16,
  -5.0783,
  199.29,
  188.42,
  -3.7152,
  199.26,
  188.15,
  -2.6909,
  199.2,
  189.7,
  -2.1442,
  199.17,
  189.72,
  -1.0279,
  199.17,
  188.56,
  0,
  199.17,
  188.56,
  0.8137,
  199.17,
  188.56,
  1.9071,
  199.17,
  188.56,
  2.8781,
  199.17,
  188.56,
  3.8888,
  199.17,
  188.56,
  4.916,
  199.17,
  188.56,
  5.8344,
  199.17,
  188.56,
  6.8608,
  199.17,
  188.56,
  7.8652,
  199.17,
  188.56,
  8.9196,
  199.17,
  188.56,
  9.8597,
  199.17,
  188.56,
  10.8924,
  199.17,
  188.56,
  11.8699,
  237.14,
  93.95,
  -11.3902,
  235.11,
  96.4,
  -10.8686,
  233.33,
  95.19,
  -9.8861,
  231.77,
  91.2,
  -8.5561,
  230.25,
  93.43,
  -7.9402,
  228.95,
  91.58,
  -6.8173,
  227.84,
  91.34,
  -5.946,
  226.76,
  90.17,
  -4.8595,
  225.86,
  90.02,
  -3.9745,
  224.98,
  89.62,
  -2.9566,
  224.11,
  90.02,
  -1.9217,
  223.59,
  87.88,
  -0.9081,
  222.94,
  88.61,
  0,
  222.94,
  88.61,
  0.9187,
  222.94,
  88.61,
  1.9238,
  222.94,
  88.61,
  2.9788,
  222.94,
  88.61,
  3.9877,
  222.94,
  88.61,
  4.9526,
  222.94,
  88.61,
  5.9846,
  222.94,
  88.61,
  6.9555,
  222.94,
  88.61,
  7.9588,
  222.94,
  88.61,
  8.8969,
  222.94,
  88.61,
  9.9171,
  222.94,
  88.61,
  10.9529,
  222.94,
  88.61,
  11.8782,
  227.84,
  135.29,
  -11.6121,
  226.76,
  134.49,
  -10.6014,
  225.69,
  138.09,
  -10.0747,
  224.98,
  134.56,
  -8.8308,
  224.11,
  135.23,
  -7.8603,
  223.42,
  136.46,
  -7.0684,
  222.94,
  133.69,
  -5.9491,
  243.67,
  150.82,
  -4.8309,
  243.11,
  151.4,
  -3.9183,
  242.65,
  150.47,
  -2.8728,
  242.24,
  150.13,
  -1.8983,
  241.83,
  149.79,
  -0.8074,
  241.51,
  150.61,
  0,
  241.51,
  150.61,
  0.8183,
  241.51,
  150.61,
  1.9172,
  241.51,
  150.61,
  2.8925,
  241.51,
  150.61,
  3.9072,
  241.51,
  150.61,
  4.938,
  241.51,
  150.61,
  5.8593,
  241.51,
  150.61,
  6.8886,
  241.51,
  150.61,
  7.8955,
  241.51,
  150.61,
  8.9522,
  241.51,
  150.61,
  9.8942,
  241.51,
  150.61,
  10.9288,
  241.51,
  150.61,
  11.9077,
  222.94,
  168.36,
  -11.418,
  243.62,
  190.01,
  -10.7023,
  243.11,
  190.21,
  -9.8645,
  242.65,
  188.89,
  -8.7214,
  242.19,
  189.8,
  -7.8851,
  241.83,
  187.87,
  -6.6064,
  241.51,
  188.94,
  -5.9162,
  241.2,
  188.39,
  -4.8066,
  240.93,
  187.79,
  -3.7179,
  240.7,
  187.61,
  -2.7745,
  240.48,
  188.69,
  -1.9591,
  240.3,
  188.04,
  -0.9151,
  240.12,
  188.66,
  0,
  240.12,
  188.66,
  0.8342,
  240.12,
  188.66,
  1.9522,
  240.12,
  188.66,
  2.9426,
  240.12,
  188.66,
  3.9711,
  240.12,
  188.66,
  5.0145,
  240.12,
  188.66,
  5.9459,
  240.12,
  188.66,
  6.9851,
  240.12,
  188.66,
  8.0007,
  240.12,
  188.66,
  9.0655,
  240.12,
  188.66,
  10.0139,
  240.12,
  188.66,
  11.0547,
  240.12,
  188.66,
  12.039,
  241.51,
  212.79,
  -11.7316,
  241.2,
  211.82,
  -10.4576,
  240.93,
  212.29,
  -9.6708,
  240.7,
  211.19,
  -8.4375,
  240.48,
  213.14,
  -8.085,
  240.3,
  212.38,
  -6.9357,
  240.12,
  212.86,
  -6.0909,
  239.99,
  211.43,
  -4.7638,
  239.85,
  211.03,
  -3.6835,
  239.72,
  211.68,
  -2.8214,
  239.59,
  212.96,
  -2.0171,
  239.5,
  212.58,
  -0.9436,
  239.41,
  212.93,
  0,
  239.41,
  212.93,
  0.8607,
  239.41,
  212.93,
  2.0103,
  239.41,
  212.93,
  3.0254,
  239.41,
  212.93,
  4.0767,
  239.41,
  212.93,
  5.1406,
  239.41,
  212.93,
  6.0882,
  239.41,
  212.93,
  7.1436,
  239.41,
  212.93,
  8.1733,
  239.41,
  212.93,
  9.2511,
  239.41,
  212.93,
  10.2098,
  239.41,
  212.93,
  11.2607,
  239.41,
  212.93,
  12.2535,
  239.99,
  226.91,
  -11.8684,
  239.81,
  227.5,
  -11.0585,
  239.72,
  226.51,
  -9.6604,
  239.59,
  227.34,
  -9.0597,
  239.5,
  227.61,
  -8.3507,
  239.41,
  227.7,
  -7.3897,
  239.37,
  226.38,
  -5.8669,
  239.28,
  227.08,
  -5.0783,
  239.24,
  226.18,
  -3.7152,
  239.19,
  225.85,
  -2.6909,
  239.1,
  227.7,
  -2.1442,
  239.06,
  227.72,
  -1.0279,
  239.06,
  226.33,
  0,
  239.06,
  226.33,
  0.8137,
  239.06,
  226.33,
  1.9071,
  239.06,
  226.33,
  2.8781,
  239.06,
  226.33,
  3.8888,
  239.06,
  226.33,
  4.916,
  239.06,
  226.33,
  5.8344,
  239.06,
  226.33,
  6.8608,
  239.06,
  226.33,
  7.8652,
  239.06,
  226.33,
  8.9196,
  239.06,
  226.33,
  9.8597,
  239.06,
  226.33,
  10.8924,
  239.06,
  226.33,
  11.8699,
  283.81,
  113.57,
  -11.1516,
  281.21,
  115.01,
  -10.5338,
  278.67,
  114.99,
  -9.6792,
  276.47,
  114.54,
  -8.7902,
  274.59,
  114.95,
  -8.02,
  272.75,
  113.09,
  -6.9144,
  292.93,
  128.91,
  -6.0595,
  291.55,
  124.69,
  -4.8428,
  290.2,
  124.79,
  -3.9745,
  288.86,
  124.52,
  -2.9657,
  287.81,
  122.88,
  -1.9217,
  286.76,
  122.63,
  -0.9165,
  285.99,
  121.67,
  0,
  285.99,
  121.67,
  0.9077,
  285.99,
  121.67,
  1.9019,
  285.99,
  121.67,
  2.9468,
  285.99,
  121.67,
  3.947,
  285.99,
  121.67,
  4.9046,
  285.99,
  121.67,
  5.9296,
  285.99,
  121.67,
  6.8946,
  285.99,
  121.67,
  7.8925,
  285.99,
  121.67,
  8.826,
  285.99,
  121.67,
  9.8418,
  285.99,
  121.67,
  10.8736,
  285.99,
  121.67,
  11.7957,
  292.93,
  186.76,
  -11.94,
  291.55,
  180.96,
  -10.5485,
  290.2,
  180.74,
  -9.6792,
  288.86,
  182.01,
  -8.8706,
  287.81,
  180.56,
  -7.8603,
  286.76,
  179.98,
  -6.8439,
  285.99,
  178.13,
  -5.8415,
  285.15,
  178.8,
  -4.9526,
  284.45,
  177.28,
  -3.8679,
  283.82,
  176.43,
  -2.8421,
  283.26,
  176.63,
  -1.9259,
  282.76,
  174.97,
  -0.8074,
  282.32,
  175.91,
  0,
  282.32,
  175.91,
  0.8183,
  282.32,
  175.91,
  1.9172,
  282.32,
  175.91,
  2.8925,
  282.32,
  175.91,
  3.9072,
  282.32,
  175.91,
  4.938,
  282.32,
  175.91,
  5.8593,
  282.32,
  175.91,
  6.8886,
  282.32,
  175.91,
  7.8955,
  282.32,
  175.91,
  8.9522,
  282.32,
  175.91,
  9.8942,
  282.32,
  175.91,
  10.9288,
  282.32,
  175.91,
  11.9077,
  285.92,
  221.23,
  -11.3151,
  285.15,
  223.96,
  -10.9017,
  284.45,
  221.81,
  -9.6792,
  283.82,
  220.59,
  -8.587,
  283.26,
  221.86,
  -7.8851,
  282.76,
  219.54,
  -6.6064,
  282.26,
  222.43,
  -6.0563,
  281.89,
  220.09,
  -4.8066,
  281.52,
  219.34,
  -3.7179,
  281.21,
  219.11,
  -2.7745,
  280.91,
  220.24,
  -1.9417,
  280.66,
  219.57,
  -0.9151,
  280.42,
  220.27,
  0,
  280.42,
  220.27,
  0.8342,
  280.42,
  220.27,
  1.9522,
  280.42,
  220.27,
  2.9426,
  280.42,
  220.27,
  3.9711,
  280.42,
  220.27,
  5.0145,
  280.42,
  220.27,
  5.9459,
  280.42,
  220.27,
  6.9851,
  280.42,
  220.27,
  8.0007,
  280.42,
  220.27,
  9.0655,
  280.42,
  220.27,
  10.0139,
  280.42,
  220.27,
  11.0547,
  280.42,
  220.27,
  12.039,
  282.26,
  250.6,
  -12.1487,
  281.89,
  245.82,
  -10.0088,
  281.52,
  248.01,
  -9.6708,
  281.21,
  246.69,
  -8.4375,
  280.91,
  248.57,
  -7.9797,
  280.66,
  248.02,
  -6.9357,
  280.42,
  248.56,
  -6.0909,
  280.24,
  246.86,
  -4.7638,
  280.06,
  246.37,
  -3.6835,
  279.87,
  247.12,
  -2.8214,
  279.69,
  248.59,
  -2.0171,
  279.57,
  248.14,
  -0.9436,
  279.45,
  248.53,
  0,
  279.45,
  248.53,
  0.8607,
  279.45,
  248.53,
  2.0103,
  279.45,
  248.53,
  3.0254,
  279.45,
  248.53,
  4.0767,
  279.45,
  248.53,
  5.1406,
  279.45,
  248.53,
  6.0882,
  279.45,
  248.53,
  7.1436,
  279.45,
  248.53,
  8.1733,
  279.45,
  248.53,
  9.2511,
  279.45,
  248.53,
  10.2098,
  279.45,
  248.53,
  11.2607,
  279.45,
  248.53,
  12.2535,
  280.18,
  266.49,
  -12.5377,
  280,
  265.61,
  -11.0585,
  279.87,
  264.43,
  -9.6604,
  279.69,
  265.39,
  -9.0597,
  279.57,
  265.69,
  -8.3507,
  279.45,
  265.78,
  -7.3897,
  279.39,
  264.23,
  -5.8669,
  279.27,
  265.03,
  -5.0783,
  279.21,
  263.97,
  -3.7152,
  279.09,
  265.6,
  -3.0486,
  279.03,
  265.72,
  -2.1442,
  278.97,
  265.73,
  -1.0279,
  278.97,
  264.11,
  0,
  278.97,
  264.11,
  0.8137,
  278.97,
  264.11,
  1.9071,
  278.97,
  264.11,
  2.8781,
  278.97,
  264.11,
  3.8888,
  278.97,
  264.11,
  4.916,
  278.97,
  264.11,
  5.8344,
  278.97,
  264.11,
  6.8608,
  278.97,
  264.11,
  7.8652,
  278.97,
  264.11,
  8.9196,
  278.97,
  264.11,
  9.8597,
  278.97,
  264.11,
  10.8924,
  278.97,
  264.11,
  11.8699,
  381.15,
  142.36,
  -11.1283,
  375.78,
  146.31,
  -10.6425,
  397.43,
  157.54,
  -9.4624,
  392.68,
  158.6,
  -8.6795,
  389.22,
  156.45,
  -7.7992,
  385.3,
  158.31,
  -7.0191,
  382.58,
  154.86,
  -6.0206,
  379.38,
  153.75,
  -4.9582,
  377.29,
  150.43,
  -3.9745,
  397.47,
  166.41,
  -2.9753,
  395.34,
  164.46,
  -1.9344,
  393.24,
  164.39,
  -0.9255,
  391.94,
  161.33,
  0,
  391.94,
  161.33,
  0.9223,
  391.94,
  161.33,
  1.9308,
  391.94,
  161.33,
  2.989,
  391.94,
  161.33,
  4.0006,
  391.94,
  161.33,
  4.9679,
  391.94,
  161.33,
  6.0022,
  391.94,
  161.33,
  6.9749,
  391.94,
  161.33,
  7.9799,
  391.94,
  161.33,
  8.9195,
  391.94,
  161.33,
  9.9411,
  391.94,
  161.33,
  10.9781,
  391.94,
  161.33,
  11.9044,
  382.58,
  230.37,
  -11.8267,
  379.38,
  230.53,
  -10.9202,
  376.77,
  230.98,
  -10.0931,
  397.47,
  246.28,
  -8.9127,
  395.34,
  244.77,
  -7.9362,
  393.24,
  244.4,
  -6.9414,
  391.94,
  240.82,
  -5.9839,
  390.4,
  238.09,
  -4.8755,
  389.01,
  236.29,
  -3.8168,
  387.75,
  236.26,
  -2.8818,
  386.63,
  235.89,
  -1.9097,
  385.65,
  233.81,
  -0.8023,
  384.79,
  235.28,
  0,
  384.79,
  235.28,
  0.8311,
  384.79,
  235.28,
  1.9453,
  384.79,
  235.28,
  2.9327,
  384.79,
  235.28,
  3.9586,
  384.79,
  235.28,
  4.9995,
  384.79,
  235.28,
  5.9289,
  384.79,
  235.28,
  6.9662,
  384.79,
  235.28,
  7.9801,
  384.79,
  235.28,
  9.0433,
  384.79,
  235.28,
  9.9905,
  384.79,
  235.28,
  11.0301,
  384.79,
  235.28,
  12.0133,
  391.94,
  300.75,
  -11.5146,
  390.4,
  300.49,
  -10.6527,
  389.01,
  297.85,
  -9.494,
  387.75,
  299.2,
  -8.7611,
  386.63,
  298.56,
  -7.789,
  385.65,
  295.57,
  -6.5472,
  384.79,
  297.49,
  -5.8794,
  383.94,
  296.62,
  -4.777,
  383.33,
  294.41,
  -3.7179,
  382.61,
  296.3,
  -2.8509,
  382.13,
  295.5,
  -1.9417,
  381.66,
  294.41,
  -0.9065,
  381.18,
  295.4,
  0,
  381.18,
  295.4,
  0.8263,
  381.18,
  295.4,
  1.9347,
  381.18,
  295.4,
  2.9176,
  381.18,
  295.4,
  3.9392,
  381.18,
  295.4,
  4.9763,
  381.18,
  295.4,
  5.9027,
  381.18,
  295.4,
  6.937,
  381.18,
  295.4,
  7.9483,
  381.18,
  295.4,
  9.009,
  381.18,
  295.4,
  9.9543,
  381.18,
  295.4,
  10.992,
  381.18,
  295.4,
  11.9736,
  384.79,
  336.58,
  -11.6242,
  383.94,
  334.89,
  -10.3642,
  383.33,
  335.21,
  -9.6708,
  382.61,
  333.72,
  -8.3527,
  382.13,
  335.25,
  -7.8757,
  381.66,
  334.41,
  -6.8415,
  381.18,
  335.13,
  -6.0031,
  380.71,
  335.74,
  -5.002,
  380.35,
  334.97,
  -3.8768,
  380.12,
  333.07,
  -2.7745,
  379.76,
  335.33,
  -2.0171,
  379.53,
  334.64,
  -0.9436,
  379.3,
  335.14,
  0,
  379.3,
  335.14,
  0.8607,
  379.3,
  335.14,
  2.0103,
  379.3,
  335.14,
  3.0254,
  379.3,
  335.14,
  4.0767,
  379.3,
  335.14,
  5.1406,
  379.3,
  335.14,
  6.0882,
  379.3,
  335.14,
  7.1436,
  379.3,
  335.14,
  8.1733,
  379.3,
  335.14,
  9.2511,
  379.3,
  335.14,
  10.2098,
  379.3,
  335.14,
  11.2607,
  379.3,
  335.14,
  12.2535,
  380.71,
  361.09,
  -12.5377,
  380.35,
  359.75,
  -11.0585,
  380.12,
  358.01,
  -9.6604,
  379.76,
  359.29,
  -9.0597,
  379.53,
  359.66,
  -8.3507,
  379.3,
  359.73,
  -7.3897,
  379.18,
  357.5,
  -5.8669,
  378.95,
  358.19,
  -4.9075,
  378.83,
  357.05,
  -3.7152,
  378.6,
  359.31,
  -3.0486,
  378.48,
  359.46,
  -2.1442,
  398.84,
  379.9,
  -1.0279,
  398.84,
  377.59,
  0,
  398.84,
  377.59,
  0.8137,
  398.84,
  377.59,
  1.9071,
  398.84,
  377.59,
  2.8781,
  398.84,
  377.59,
  3.8888,
  398.84,
  377.59,
  4.916,
  398.84,
  377.59,
  5.8344,
  398.84,
  377.59,
  6.8608,
  398.84,
  377.59,
  7.8652,
  398.84,
  377.59,
  8.9196,
  398.84,
  377.59,
  9.8597,
  398.84,
  377.59,
  10.8924,
  398.84,
  377.59,
  11.8699,
  483.02,
  194.84,
  -11.3533,
  476.4,
  191.81,
  -10.5159,
  470.05,
  186.24,
  -9.4513,
  463.94,
  184.61,
  -8.5608,
  483.73,
  201.11,
  -7.7617,
  478.58,
  199.93,
  -6.8731,
  474.41,
  196.98,
  -5.939,
  470.34,
  194.32,
  -4.9424,
  466.38,
  195.51,
  -4.0925,
  485.91,
  207.2,
  -2.9854,
  482.73,
  205.18,
  -1.9479,
  480.38,
  200.55,
  -0.9043,
  478.06,
  199.46,
  0,
  478.06,
  199.46,
  0.9184,
  478.06,
  199.46,
  1.9232,
  478.06,
  199.46,
  2.9779,
  478.06,
  199.46,
  3.9865,
  478.06,
  199.46,
  4.9512,
  478.06,
  199.46,
  5.9831,
  478.06,
  199.46,
  6.9537,
  478.06,
  199.46,
  7.9569,
  478.06,
  199.46,
  8.8949,
  478.06,
  199.46,
  9.915,
  478.06,
  199.46,
  10.9506,
  478.06,
  199.46,
  11.8758,
  474.41,
  288.08,
  -11.5921,
  470.34,
  288.82,
  -10.8686,
  466.38,
  290.29,
  -10.103,
  485.91,
  305.11,
  -8.9571,
  482.73,
  303.98,
  -8.0172,
  480.38,
  295.15,
  -6.7134,
  478.06,
  295.71,
  -5.946,
  475.78,
  292.83,
  -4.8595,
  473.91,
  290.48,
  -3.8679,
  472.05,
  289.24,
  -2.8505,
  470.4,
  289.1,
  -1.8931,
  469.13,
  285.06,
  -0.8023,
  467.69,
  288.85,
  0,
  467.69,
  288.85,
  0.8279,
  467.69,
  288.85,
  1.9382,
  467.69,
  288.85,
  2.9226,
  467.69,
  288.85,
  3.9456,
  467.69,
  288.85,
  4.984,
  467.69,
  288.85,
  5.9113,
  467.69,
  288.85,
  6.9466,
  467.69,
  288.85,
  7.9588,
  467.69,
  288.85,
  9.0204,
  467.69,
  288.85,
  9.9662,
  467.69,
  288.85,
  11.0046,
  467.69,
  288.85,
  11.9867,
  478.06,
  367.52,
  -11.4095,
  475.78,
  367.72,
  -10.6014,
  473.72,
  369.07,
  -9.8726,
  472.05,
  364.25,
  -8.6234,
  470.4,
  363.86,
  -7.6915,
  468.95,
  362.83,
  -6.6943,
  467.69,
  365.04,
  -6.0206,
  487.38,
  381.15,
  -4.777,
  486.27,
  379.84,
  -3.6932,
  485.35,
  379.48,
  -2.755,
  484.62,
  379.23,
  -1.9243,
  483.7,
  380.78,
  -0.9347,
  483.16,
  379.09,
  0,
  483.16,
  379.09,
  0.8263,
  483.16,
  379.09,
  1.9347,
  483.16,
  379.09,
  2.9176,
  483.16,
  379.09,
  3.9392,
  483.16,
  379.09,
  4.9763,
  483.16,
  379.09,
  5.9027,
  483.16,
  379.09,
  6.937,
  483.16,
  379.09,
  7.9483,
  483.16,
  379.09,
  9.009,
  483.16,
  379.09,
  9.9543,
  483.16,
  379.09,
  10.992,
  483.16,
  379.09,
  11.9736,
  467.69,
  412.81,
  -12.0412,
  487.38,
  427.91,
  -10.3642,
  486.27,
  428.53,
  -9.5764,
  485.35,
  426.14,
  -8.3527,
  484.43,
  431.13,
  -8.2198,
  483.7,
  429.39,
  -7.0536,
  483.16,
  427.49,
  -6.0031,
  482.44,
  427.66,
  -4.9264,
  481.9,
  427.09,
  -3.8768,
  481.54,
  424.73,
  -2.7745,
  481,
  427.38,
  -2.0171,
  480.64,
  426.47,
  -0.9436,
  480.29,
  427.03,
  0,
  480.29,
  427.03,
  0.8607,
  480.29,
  427.03,
  2.0103,
  480.29,
  427.03,
  3.0254,
  480.29,
  427.03,
  4.0767,
  480.29,
  427.03,
  5.1406,
  480.29,
  427.03,
  6.0882,
  480.29,
  427.03,
  7.1436,
  480.29,
  427.03,
  8.1733,
  480.29,
  427.03,
  9.2511,
  480.29,
  427.03,
  10.2098,
  480.29,
  427.03,
  11.2607,
  480.29,
  427.03,
  12.2535,
  482.44,
  458.79,
  -12.5377,
  481.9,
  456.27,
  -10.7802,
  481.54,
  454.89,
  -9.6604,
  481,
  455.64,
  -8.8099,
  480.64,
  456.72,
  -8.3507,
  480.29,
  456.73,
  -7.3897,
  480.11,
  454,
  -5.8669,
  479.75,
  454.77,
  -4.9075,
  479.58,
  453.36,
  -3.7152,
  479.22,
  456.02,
  -3.0486,
  479.05,
  456.17,
  -2.1442,
  478.87,
  456.12,
  -1.0279,
  478.87,
  453.34,
  0,
  478.87,
  453.34,
  0.8137,
  478.87,
  453.34,
  1.9071,
  478.87,
  453.34,
  2.8781,
  478.87,
  453.34,
  3.8888,
  478.87,
  453.34,
  4.916,
  478.87,
  453.34,
  5.8344,
  478.87,
  453.34,
  6.8608,
  478.87,
  453.34,
  7.8652,
  478.87,
  453.34,
  8.9196,
  478.87,
  453.34,
  9.8597,
  478.87,
  453.34,
  10.8924,
  478.87,
  453.34,
  11.8699,
  587.52,
  238.39,
  -11.6174,
  605.06,
  257.95,
  -10.9075,
  595.96,
  245.97,
  -9.6792,
  587.25,
  239.54,
  -8.652,
  606.11,
  252.01,
  -7.7207,
  599.08,
  245.91,
  -6.7193,
  592.29,
  244,
  -5.8519,
  585.72,
  242.28,
  -4.9088,
  604.36,
  255.7,
  -3.9745,
  599.19,
  252.81,
  -2.9961,
  594.15,
  250.8,
  -1.9622,
  591.07,
  242.39,
  -0.8979,
  609.32,
  258.68,
  0,
  609.32,
  258.68,
  0.9221,
  609.32,
  258.68,
  1.9305,
  609.32,
  258.68,
  2.9885,
  609.32,
  258.68,
  4,
  609.32,
  258.68,
  4.9672,
  609.32,
  258.68,
  6.0014,
  609.32,
  258.68,
  6.974,
  609.32,
  258.68,
  7.979,
  609.32,
  258.68,
  8.9184,
  609.32,
  258.68,
  9.9399,
  609.32,
  258.68,
  10.9769,
  609.32,
  258.68,
  11.9032,
  592.29,
  354.78,
  -11.346,
  585.72,
  358.55,
  -10.7598,
  604.36,
  376.55,
  -9.8885,
  599.19,
  374.45,
  -9.0041,
  594.15,
  373.9,
  -8.1037,
  590.76,
  360.59,
  -6.726,
  609.32,
  381.77,
  -5.9823,
  605.92,
  375.78,
  -4.8428,
  602.88,
  373.23,
  -3.8679,
  600.18,
  369.33,
  -2.8185,
  597.52,
  370.34,
  -1.9217,
  595.47,
  364.67,
  -0.7971,
  593.45,
  367.04,
  0,
  593.45,
  367.04,
  0.8114,
  593.45,
  367.04,
  1.9019,
  593.45,
  367.04,
  2.8707,
  593.45,
  367.04,
  3.8793,
  593.45,
  367.04,
  4.9046,
  593.45,
  367.04,
  5.8215,
  593.45,
  367.04,
  6.8464,
  593.45,
  367.04,
  7.8495,
  593.45,
  367.04,
  8.9027,
  593.45,
  367.04,
  9.8418,
  593.45,
  367.04,
  10.8736,
  593.45,
  367.04,
  11.8502,
  609.32,
  472.77,
  -11.5101,
  605.92,
  469.82,
  -10.5485,
  602.88,
  468.41,
  -9.6792,
  599.88,
  466.41,
  -8.6618,
  597.52,
  466.21,
  -7.8603,
  595.18,
  461.78,
  -6.634,
  593.45,
  461.24,
  -5.8415,
  591.45,
  459.83,
  -4.7463,
  610.76,
  476.56,
  -3.6932,
  609.3,
  475.93,
  -2.755,
  607.85,
  478.76,
  -1.9632,
  606.7,
  477.14,
  -0.9258,
  605.84,
  475.02,
  0,
  605.84,
  475.02,
  0.8183,
  605.84,
  475.02,
  1.9172,
  605.84,
  475.02,
  2.8925,
  605.84,
  475.02,
  3.9072,
  605.84,
  475.02,
  4.938,
  605.84,
  475.02,
  5.8593,
  605.84,
  475.02,
  6.8886,
  605.84,
  475.02,
  7.8955,
  605.84,
  475.02,
  8.9522,
  605.84,
  475.02,
  9.8942,
  605.84,
  475.02,
  10.9288,
  605.84,
  475.02,
  11.9077,
  593.16,
  524.07,
  -11.9315,
  612.23,
  537.73,
  -10.2685,
  610.76,
  537.94,
  -9.5764,
  609.3,
  534.7,
  -8.3527,
  607.85,
  539.94,
  -8.1101,
  606.7,
  538.38,
  -7.0536,
  605.56,
  539.2,
  -6.2035,
  604.7,
  535.89,
  -4.9264,
  603.85,
  534.57,
  -3.8151,
  603.29,
  531.98,
  -2.7745,
  602.44,
  534.91,
  -1.9812,
  601.88,
  533.95,
  -0.9436,
  601.32,
  534.56,
  0,
  601.32,
  534.56,
  0.8607,
  601.32,
  534.56,
  2.0103,
  601.32,
  534.56,
  3.0254,
  601.32,
  534.56,
  4.0767,
  601.32,
  534.56,
  5.1406,
  601.32,
  534.56,
  6.0882,
  601.32,
  534.56,
  7.1436,
  601.32,
  534.56,
  8.1733,
  601.32,
  534.56,
  9.2511,
  601.32,
  534.56,
  10.2098,
  601.32,
  534.56,
  11.2607,
  601.32,
  534.56,
  12.2535,
  604.7,
  573.93,
  -12.2241,
  603.85,
  571.68,
  -10.7802,
  603,
  574.09,
  -10.5485,
  602.44,
  570.63,
  -8.8099,
  601.88,
  571.04,
  -8.1037,
  601.32,
  571.02,
  -7.1598,
  600.76,
  572.55,
  -6.5367,
  600.48,
  569.19,
  -4.9075,
  600.21,
  567.37,
  -3.7152,
  599.65,
  570.6,
  -3.0486,
  599.37,
  570.73,
  -2.1442,
  599.1,
  570.62,
  -1.0279,
  599.1,
  567.14,
  0,
  599.1,
  567.14,
  0.8137,
  599.1,
  567.14,
  1.9071,
  599.1,
  567.14,
  2.8781,
  599.1,
  567.14,
  3.8888,
  599.1,
  567.14,
  4.916,
  599.1,
  567.14,
  5.8344,
  599.1,
  567.14,
  6.8608,
  599.1,
  567.14,
  7.8652,
  599.1,
  567.14,
  8.9196,
  599.1,
  567.14,
  9.8597,
  599.1,
  567.14,
  10.8924,
  599.1,
  567.14,
  11.8699,
  784.15,
  325.81,
  -12.0831,
  766.2,
  305.89,
  -10.7023,
  782.92,
  308.62,
  -9.4177,
  769.06,
  307.43,
  -8.7561,
  784.51,
  322.55,
  -7.8947,
  771.54,
  316.94,
  -6.9421,
  788.4,
  326.4,
  -5.9306,
  778.51,
  317.25,
  -4.8723,
  794.26,
  332.15,
  -3.9745,
  784.77,
  329.89,
  -3.0192,
  777.88,
  320.13,
  -1.9259,
  796.08,
  327.38,
  -0.9067,
  789.31,
  326.37,
  0,
  789.31,
  326.37,
  0.906,
  789.31,
  326.37,
  1.8986,
  789.31,
  326.37,
  2.9419,
  789.31,
  326.37,
  3.9409,
  789.31,
  326.37,
  4.8973,
  789.31,
  326.37,
  5.9213,
  789.31,
  326.37,
  6.8854,
  789.31,
  326.37,
  7.8825,
  789.31,
  326.37,
  8.8153,
  789.31,
  326.37,
  9.8304,
  789.31,
  326.37,
  10.8616,
  789.31,
  326.37,
  11.8919,
  788.4,
  482.73,
  -11.7739,
  778.51,
  470,
  -10.6425,
  794.26,
  491.25,
  -9.8885,
  784.77,
  491.29,
  -9.1068,
  777.88,
  477.35,
  -7.8851,
  795.51,
  488.85,
  -6.8238,
  789.31,
  482.44,
  -5.8254,
  783.24,
  479.93,
  -4.891,
  778.38,
  473.42,
  -3.8679,
  796.09,
  488.67,
  -2.8266,
  791.8,
  486.76,
  -1.9048,
  787.58,
  483.01,
  -0.8045,
  784.46,
  482.88,
  0,
  784.46,
  482.88,
  0.8245,
  784.46,
  482.88,
  1.9308,
  784.46,
  482.88,
  2.912,
  784.46,
  482.88,
  3.9322,
  784.46,
  482.88,
  4.9679,
  784.46,
  482.88,
  5.8932,
  784.46,
  482.88,
  6.9263,
  784.46,
  482.88,
  7.9367,
  784.46,
  482.88,
  8.9966,
  784.46,
  482.88,
  9.9411,
  784.46,
  482.88,
  10.9781,
  784.46,
  482.88,
  11.9592,
  789.31,
  605.93,
  -11.4683,
  783.24,
  605.11,
  -10.7023,
  777.85,
  603.79,
  -9.8814,
  796.09,
  613.52,
  -8.5194,
  791.8,
  613.61,
  -7.7603,
  787.58,
  607.98,
  -6.5723,
  784.46,
  610.59,
  -5.9839,
  781.38,
  603.46,
  -4.7463,
  778.33,
  601.08,
  -3.6674,
  797.12,
  622.74,
  -2.8326,
  795.07,
  621.22,
  -1.9453,
  793.04,
  618.93,
  -0.9169,
  791.02,
  620.66,
  0,
  791.02,
  620.66,
  0.8361,
  791.02,
  620.66,
  1.9563,
  791.02,
  620.66,
  2.9484,
  791.02,
  620.66,
  3.9786,
  791.02,
  620.66,
  5.0234,
  791.02,
  620.66,
  5.9559,
  791.02,
  620.66,
  6.9963,
  791.02,
  620.66,
  8.0129,
  791.02,
  620.66,
  9.0786,
  791.02,
  620.66,
  10.0277,
  791.02,
  620.66,
  11.0693,
  791.02,
  620.66,
  12.0542,
  784.46,
  685.24,
  -11.4028,
  781.38,
  680.75,
  -10.2685,
  778.33,
  681.13,
  -9.4791,
  797.12,
  697.85,
  -8.2646,
  795.07,
  701.45,
  -7.8947,
  793.04,
  700.14,
  -6.9553,
  791.02,
  700.98,
  -6.1116,
  789.52,
  696.41,
  -4.8513,
  788.03,
  695.12,
  -3.8151,
  786.54,
  696.21,
  -2.8819,
  785.56,
  695.13,
  -1.9812,
  784.58,
  693.5,
  -0.9258,
  783.6,
  694.31,
  0,
  783.6,
  694.31,
  0.8443,
  783.6,
  694.31,
  1.9743,
  783.6,
  694.31,
  2.9741,
  783.6,
  694.31,
  4.0114,
  783.6,
  694.31,
  5.0626,
  783.6,
  694.31,
  6.0002,
  783.6,
  694.31,
  7.0457,
  783.6,
  694.31,
  8.0667,
  783.6,
  694.31,
  9.1365,
  783.6,
  694.31,
  10.0889,
  783.6,
  694.31,
  11.1336,
  783.6,
  694.31,
  12.1211,
  789.52,
  748.17,
  -12.2241,
  788.03,
  743.52,
  -10.5105,
  786.54,
  746.49,
  -10.2595,
  785.56,
  742.92,
  -8.8099,
  784.58,
  743.26,
  -8.1037,
  783.6,
  743.04,
  -7.1598,
  782.62,
  744.88,
  -6.5367,
  782.14,
  740.28,
  -4.9075,
  781.65,
  737.75,
  -3.7152,
  780.69,
  741.87,
  -3.0486,
  780.2,
  741.94,
  -2.1442,
  779.72,
  741.69,
  -1.0279,
  779.72,
  737.05,
  0,
  779.72,
  737.05,
  0.8137,
  779.72,
  737.05,
  1.9071,
  779.72,
  737.05,
  2.8781,
  779.72,
  737.05,
  3.8888,
  779.72,
  737.05,
  4.916,
  779.72,
  737.05,
  5.8344,
  779.72,
  737.05,
  6.8608,
  779.72,
  737.05,
  7.8652,
  779.72,
  737.05,
  8.9196,
  779.72,
  737.05,
  9.8597,
  779.72,
  737.05,
  10.8924,
  779.72,
  737.05,
  11.8699,
  990.42,
  417.53,
  -12.1334,
  964.71,
  398.09,
  -11.0072,
  978.8,
  398.41,
  -9.8238,
  991.66,
  391.15,
  -8.4201,
  968.96,
  391.19,
  -7.7145,
  981.27,
  408.29,
  -6.9833,
  992.62,
  418.85,
  -6.0206,
  980.28,
  397.76,
  -4.8325,
  991.04,
  415.02,
  -3.9745,
  979.4,
  403,
  -2.9416,
  993.39,
  410.32,
  -1.8875,
  983.16,
  402.26,
  -0.9012,
  973.23,
  399.65,
  0,
  973.23,
  399.65,
  0.9177,
  973.23,
  399.65,
  1.9218,
  973.23,
  399.65,
  2.9758,
  973.23,
  399.65,
  3.9839,
  973.23,
  399.65,
  4.9481,
  973.23,
  399.65,
  5.9795,
  973.23,
  399.65,
  6.9498,
  973.23,
  399.65,
  7.9527,
  973.23,
  399.65,
  8.8903,
  973.23,
  399.65,
  9.9101,
  973.23,
  399.65,
  10.9455,
  973.23,
  399.65,
  11.9795,
  992.62,
  620.86,
  -12.0412,
  980.28,
  587.44,
  -10.5159,
  991.04,
  613.58,
  -9.8885,
  979.4,
  596.78,
  -8.7658,
  993.39,
  605.1,
  -7.6587,
  983.16,
  595.45,
  -6.6807,
  973.23,
  595.83,
  -5.939,
  988.36,
  609.97,
  -4.9424,
  980.48,
  598.64,
  -3.8121,
  996.62,
  612.44,
  -2.835,
  989.75,
  610.41,
  -1.9172,
  983.85,
  601.59,
  -0.7991,
  978.89,
  601.68,
  0,
  978.89,
  601.68,
  0.821,
  978.89,
  601.68,
  1.9232,
  978.89,
  601.68,
  2.9011,
  978.89,
  601.68,
  3.9182,
  978.89,
  601.68,
  4.9512,
  978.89,
  601.68,
  5.8743,
  978.89,
  601.68,
  6.9053,
  978.89,
  601.68,
  7.9138,
  978.89,
  601.68,
  8.9719,
  978.89,
  601.68,
  9.915,
  978.89,
  601.68,
  10.9506,
  978.89,
  601.68,
  11.9305,
  997.34,
  775.97,
  -11.7988,
  988.36,
  769.18,
  -10.8686,
  980.48,
  752.77,
  -9.4772,
  996.62,
  769.22,
  -8.5561,
  989.75,
  769.76,
  -7.8335,
  983.85,
  757,
  -6.5091,
  978.89,
  760.54,
  -5.946,
  995.95,
  772.78,
  -4.7145,
  991.02,
  772.46,
  -3.7672,
  987.77,
  765.25,
  -2.7346,
  983.76,
  770.13,
  -1.9676,
  980.58,
  767.46,
  -0.9371,
  978.22,
  763.73,
  0,
  978.22,
  763.73,
  0.8361,
  978.22,
  763.73,
  1.9563,
  978.22,
  763.73,
  2.9484,
  978.22,
  763.73,
  3.9786,
  978.22,
  763.73,
  5.0234,
  978.22,
  763.73,
  5.9559,
  978.22,
  763.73,
  6.9963,
  978.22,
  763.73,
  8.0129,
  978.22,
  763.73,
  9.0786,
  978.22,
  763.73,
  10.0277,
  978.22,
  763.73,
  11.0693,
  978.22,
  763.73,
  12.0542,
  978.07,
  867,
  -12.2728,
  995.95,
  869.01,
  -10.1701,
  991.02,
  875.08,
  -9.8609,
  987.77,
  862.15,
  -8.2646,
  983.76,
  871.49,
  -8.1367,
  980.58,
  868.22,
  -7.0776,
  978.22,
  863.59,
  -6.0206,
  996.93,
  878.55,
  -4.777,
  994.55,
  876.72,
  -3.7539,
  992.19,
  878.48,
  -2.8819,
  990.62,
  876.87,
  -1.9812,
  989.07,
  874.56,
  -0.9258,
  987.52,
  875.33,
  0,
  987.52,
  875.33,
  0.8443,
  987.52,
  875.33,
  1.9743,
  987.52,
  875.33,
  2.9741,
  987.52,
  875.33,
  4.0114,
  987.52,
  875.33,
  5.0626,
  987.52,
  875.33,
  6.0002,
  987.52,
  875.33,
  7.0457,
  987.52,
  875.33,
  8.0667,
  987.52,
  875.33,
  9.1365,
  987.52,
  875.33,
  10.0889,
  987.52,
  875.33,
  11.1336,
  987.52,
  875.33,
  12.1211,
  996.93,
  942.99,
  -11.9214,
  994.55,
  938.48,
  -10.5105,
  992.19,
  941.78,
  -10.2595,
  990.62,
  935.52,
  -8.5671,
  989.07,
  937.13,
  -8.1037,
  987.52,
  936.57,
  -7.1598,
  985.97,
  938.59,
  -6.5367,
  985.2,
  932.67,
  -4.9075,
  984.44,
  929.36,
  -3.7152,
  982.91,
  934.24,
  -3.0486,
  982.15,
  934.19,
  -2.1442,
  981.39,
  933.74,
  -1.0279,
  981.39,
  927.92,
  0,
  981.39,
  927.92,
  0.8137,
  981.39,
  927.92,
  1.9071,
  981.39,
  927.92,
  2.8781,
  981.39,
  927.92,
  3.8888,
  981.39,
  927.92,
  4.916,
  981.39,
  927.92,
  5.8344,
  981.39,
  927.92,
  6.8608,
  981.39,
  927.92,
  7.8652,
  981.39,
  927.92,
  8.9196,
  981.39,
  927.92,
  9.8597,
  981.39,
  927.92,
  10.8924,
  981.39,
  927.92,
  11.8699,
  1197.62,
  491.1,
  -11.94,
  1202.14,
  497.76,
  -10.97,
  1206.16,
  504.71,
  -10.0028,
  1217.43,
  491.47,
  -8.6709,
  1220.34,
  516.97,
  -8.1312,
  1230.09,
  504.66,
  -6.8108,
  1232.19,
  526.93,
  -6.1246,
  1212.08,
  502.55,
  -4.9544,
  1221.14,
  508.57,
  -3.9745,
  1229.59,
  515.04,
  -2.9634,
  1214.3,
  496.75,
  -1.8805,
  1225.49,
  503.3,
  -0.8952,
  1236.06,
  515.87,
  0,
  1236.06,
  515.87,
  0.9088,
  1236.06,
  515.87,
  1.9041,
  1236.06,
  515.87,
  2.9499,
  1236.06,
  515.87,
  3.951,
  1236.06,
  515.87,
  4.9093,
  1236.06,
  515.87,
  5.935,
  1236.06,
  515.87,
  6.9485,
  1236.06,
  515.87,
  7.9418,
  1236.06,
  515.87,
  8.833,
  1236.06,
  515.87,
  9.8492,
  1236.06,
  515.87,
  10.8814,
  1236.06,
  515.87,
  11.9125,
  1232.19,
  785.44,
  -12.3571,
  1212.08,
  747.3,
  -10.9075,
  1221.14,
  753.5,
  -9.8885,
  1229.59,
  760.84,
  -8.8605,
  1214.3,
  741.9,
  -7.8241,
  1225.49,
  749.97,
  -6.8223,
  1236.06,
  761.28,
  -5.8519,
  1223.16,
  748.61,
  -4.8382,
  1234.74,
  762.53,
  -3.8679,
  1223.73,
  754.45,
  -2.8883,
  1237.57,
  765.47,
  -1.8813,
  1228.21,
  756.55,
  -0.8069,
  1220.35,
  756.88,
  0,
  1220.35,
  756.88,
  0.8314,
  1220.35,
  756.88,
  1.946,
  1220.35,
  756.88,
  2.9336,
  1220.35,
  756.88,
  3.9598,
  1220.35,
  756.88,
  5.0009,
  1220.35,
  756.88,
  5.9305,
  1220.35,
  756.88,
  6.9679,
  1220.35,
  756.88,
  7.982,
  1220.35,
  756.88,
  9.0454,
  1220.35,
  756.88,
  9.9926,
  1220.35,
  756.88,
  11.0324,
  1220.35,
  756.88,
  12.0157,
  1236.06,
  954.53,
  -11.5447,
  1223.16,
  941.3,
  -10.5338,
  1234.74,
  958.23,
  -9.6792,
  1223.73,
  951.25,
  -8.7902,
  1237.57,
  959.34,
  -7.6231,
  1228.21,
  962.68,
  -7.0218,
  1220.35,
  955.92,
  -6.0595,
  1236.29,
  958.6,
  -4.6817,
  1229.84,
  950.85,
  -3.6406,
  1223.49,
  951.85,
  -2.8134,
  1240.15,
  970.16,
  -1.9309,
  1235.11,
  966.67,
  -0.9188,
  1231.37,
  962.01,
  0,
  1231.37,
  962.01,
  0.8196,
  1231.37,
  962.01,
  1.9201,
  1231.37,
  962.01,
  2.8967,
  1231.37,
  962.01,
  3.9125,
  1231.37,
  962.01,
  4.9444,
  1231.37,
  962.01,
  5.8666,
  1231.37,
  962.01,
  6.8966,
  1231.37,
  962.01,
  7.9043,
  1231.37,
  962.01,
  8.9617,
  1231.37,
  962.01,
  9.9042,
  1231.37,
  962.01,
  10.9393,
  1231.37,
  962.01,
  11.9188,
  1220.35,
  1080.38,
  -12.1583,
  1236.29,
  1077.19,
  -10.069,
  1229.84,
  1075.76,
  -9.3788,
  1223.49,
  1067.54,
  -8.1733,
  1240.15,
  1095.41,
  -7.9149,
  1235.11,
  1092.35,
  -6.9761,
  1231.37,
  1086.08,
  -5.9306,
  1226.43,
  1086.23,
  -4.9467,
  1223.99,
  1075.68,
  -3.6932,
  1241.31,
  1098.36,
  -2.8326,
  1238.86,
  1096.18,
  -1.9453,
  1236.43,
  1093.46,
  -0.9258,
  1234,
  1094.03,
  0,
  1234,
  1094.03,
  0.8443,
  1234,
  1094.03,
  1.9743,
  1234,
  1094.03,
  2.9741,
  1234,
  1094.03,
  4.0114,
  1234,
  1094.03,
  5.0626,
  1234,
  1094.03,
  6.0002,
  1234,
  1094.03,
  7.0457,
  1234,
  1094.03,
  8.0667,
  1234,
  1094.03,
  9.1365,
  1234,
  1094.03,
  10.0889,
  1234,
  1094.03,
  11.1336,
  1234,
  1094.03,
  12.1211,
  1226.43,
  1166.35,
  -12.6241,
  1223.99,
  1151.76,
  -10.249,
  1241.31,
  1176.28,
  -9.9798,
  1238.86,
  1170.02,
  -8.5671,
  1236.43,
  1169.83,
  -7.8635,
  1234,
  1170.46,
  -7.1598,
  1231.6,
  1171.08,
  -6.3179,
  1230.4,
  1164.95,
  -4.9075,
  1229.2,
  1160.61,
  -3.7152,
  1226.82,
  1166.25,
  -3.0486,
  1225.64,
  1165.4,
  -2.0578,
  1224.46,
  1164.91,
  -0.9844,
  1223.28,
  1166.17,
  0,
  1223.28,
  1166.17,
  0.9423,
  1223.28,
  1166.17,
  2.1879,
  1223.28,
  1166.17,
  3.2771,
  1223.28,
  1166.17,
  4.3962,
  1223.28,
  1166.17,
  5.5201,
  1223.28,
  1166.17,
  6.5152,
  1223.28,
  1166.17,
  7.6174,
  1223.28,
  1166.17,
  8.6874,
  1223.28,
  1166.17,
  9.8024,
  1223.28,
  1166.17,
  10.7904,
  1223.28,
  1166.17,
  11.8699,
  1223.28,
  1166.17,
  12.8865,
  1547.31,
  632.14,
  -11.8684,
  1585.66,
  660.75,
  -10.8782,
  1579.54,
  656.38,
  -9.8589,
  1574.07,
  654.82,
  -8.881,
  1569.15,
  664.74,
  -8.1019,
  1577.7,
  644.49,
  -6.9114,
  1573,
  647.49,
  -5.9651,
  1568.72,
  651.34,
  -4.9975,
  1564.79,
  654.75,
  -3.9745,
  1574.95,
  639.33,
  -2.8594,
  1576.41,
  643.31,
  -1.8911,
  1577.76,
  649.33,
  -0.9065,
  1584.12,
  654.16,
  0,
  1584.12,
  654.16,
  0.9079,
  1584.12,
  654.16,
  1.9023,
  1584.12,
  654.16,
  2.9473,
  1584.12,
  654.16,
  3.9477,
  1584.12,
  654.16,
  4.9657,
  1584.12,
  654.16,
  5.9306,
  1584.12,
  654.16,
  6.9436,
  1584.12,
  654.16,
  7.9364,
  1584.12,
  654.16,
  8.8273,
  1584.12,
  654.16,
  9.8431,
  1584.12,
  654.16,
  10.875,
  1584.12,
  654.16,
  11.9058,
  1573,
  963.51,
  -11.8757,
  1568.72,
  966.37,
  -10.9116,
  1564.79,
  968.7,
  -9.8885,
  1572.17,
  946.58,
  -8.5311,
  1576.41,
  964.65,
  -7.8883,
  1577.76,
  972.89,
  -6.9472,
  1584.12,
  968.89,
  -5.8433,
  1587.64,
  978.2,
  -4.8723,
  1595.84,
  977.46,
  -3.808,
  1576.61,
  968.88,
  -2.8633,
  1587.06,
  974.57,
  -1.8938,
  1594.78,
  983.27,
  -0.7953,
  1583.4,
  977.38,
  0,
  1583.4,
  977.38,
  0.8099,
  1583.4,
  977.38,
  1.8986,
  1583.4,
  977.38,
  2.866,
  1583.4,
  977.38,
  3.8732,
  1583.4,
  977.38,
  4.8973,
  1583.4,
  977.38,
  5.8133,
  1583.4,
  977.38,
  6.8372,
  1583.4,
  977.38,
  7.8395,
  1583.4,
  977.38,
  8.8919,
  1583.4,
  977.38,
  9.8304,
  1583.4,
  977.38,
  10.8616,
  1583.4,
  977.38,
  11.8377,
  1581.57,
  1228.93,
  -11.7739,
  1587.64,
  1229.28,
  -10.6425,
  1593.4,
  1237.61,
  -9.6792,
  1576.61,
  1220.59,
  -8.6795,
  1584.73,
  1237.53,
  -7.8851,
  1594.78,
  1246.19,
  -6.8756,
  1583.4,
  1229.19,
  -5.8254,
  1593.17,
  1242.08,
  -4.7739,
  1582.15,
  1231.25,
  -3.7152,
  1596,
  1244.69,
  -2.7932,
  1587.37,
  1242.17,
  -1.9533,
  1578.87,
  1237.1,
  -0.9302,
  1594.45,
  1252,
  0,
  1594.45,
  1252,
  0.8381,
  1594.45,
  1252,
  1.9606,
  1594.45,
  1252,
  2.9546,
  1594.45,
  1252,
  3.9865,
  1594.45,
  1252,
  5.0329,
  1594.45,
  1252,
  5.9666,
  1594.45,
  1252,
  7.0082,
  1594.45,
  1252,
  8.0259,
  1594.45,
  1252,
  9.0926,
  1594.45,
  1252,
  10.0425,
  1594.45,
  1252,
  11.0849,
  1594.45,
  1252,
  12.0704,
  1581.15,
  1396.92,
  -11.9214,
  1593.17,
  1396.53,
  -10.3548,
  1582.15,
  1393.07,
  -9.6604,
  1596,
  1402.3,
  -8.5194,
  1587.37,
  1404.65,
  -8.0498,
  1578.87,
  1399.52,
  -7.1032,
  1594.45,
  1412.25,
  -6.0393,
  1588.15,
  1402.95,
  -4.8686,
  1581.93,
  1398.66,
  -3.8312,
  1577.82,
  1390.34,
  -2.7834,
  1595.04,
  1408.23,
  -1.9097,
  1590.94,
  1404.34,
  -0.9081,
  1586.87,
  1404.74,
  0,
  1586.87,
  1404.74,
  0.8279,
  1586.87,
  1404.74,
  1.9382,
  1586.87,
  1404.74,
  2.9226,
  1586.87,
  1404.74,
  3.9456,
  1586.87,
  1404.74,
  4.984,
  1586.87,
  1404.74,
  5.9113,
  1586.87,
  1404.74,
  6.9466,
  1586.87,
  1404.74,
  7.9588,
  1586.87,
  1404.74,
  9.0204,
  1586.87,
  1404.74,
  9.9662,
  1586.87,
  1404.74,
  11.0046,
  1586.87,
  1404.74,
  11.9867,
  1588.15,
  1506.49,
  -12.2954,
  1581.93,
  1497.38,
  -10.8519,
  1577.82,
  1490.31,
  -9.7088,
  1595.04,
  1502.84,
  -8.331,
  1590.94,
  1504.18,
  -7.8635,
  1586.87,
  1502.07,
  -6.9357,
  1582.83,
  1504.16,
  -6.3179,
  1580.82,
  1494.19,
  -4.74,
  1576.83,
  1498.75,
  -4.0391,
  1595.6,
  1517.02,
  -3.0486,
  1593.6,
  1515.49,
  -2.0578,
  1591.6,
  1514.44,
  -0.9844,
  1589.61,
  1515.65,
  0,
  1589.61,
  1515.65,
  0.9423,
  1589.61,
  1515.65,
  2.1879,
  1589.61,
  1515.65,
  3.2771,
  1589.61,
  1515.65,
  4.3962,
  1589.61,
  1515.65,
  5.5201,
  1589.61,
  1515.65,
  6.5152,
  1589.61,
  1515.65,
  7.6174,
  1589.61,
  1515.65,
  8.6874,
  1589.61,
  1515.65,
  9.8024,
  1589.61,
  1515.65,
  10.7904,
  1589.61,
  1515.65,
  11.8699,
  1589.61,
  1515.65,
  12.8865,
  1898.22,
  801,
  -11.9093,
  1940.84,
  815.36,
  -10.8152,
  1934.27,
  805.33,
  -9.8932,
  1904.73,
  821.52,
  -9.2143,
  1940.16,
  828.69,
  -8.1031,
  1934.63,
  802.84,
  -6.935,
  1944.82,
  840.65,
  -6.1299,
  1939.67,
  821.55,
  -5.036,
  1934.89,
  803.56,
  -3.9339,
  1961.73,
  814.33,
  -2.9076,
  1952.2,
  814.83,
  -1.9642,
  1947.54,
  804.52,
  -0.8823,
  1943.17,
  810.66,
  0,
  1943.17,
  810.66,
  0.9163,
  1943.17,
  810.66,
  2.0048,
  1943.17,
  810.66,
  2.9718,
  1943.17,
  810.66,
  3.9789,
  1943.17,
  810.66,
  5.0028,
  1943.17,
  810.66,
  6.0266,
  1943.17,
  810.66,
  6.9905,
  1943.17,
  810.66,
  8.0301,
  1943.17,
  810.66,
  9.0347,
  1943.17,
  810.66,
  10.0371,
  1943.17,
  810.66,
  10.9357,
  1943.17,
  810.66,
  11.9693,
  1944.82,
  1242.59,
  -12.2611,
  1939.67,
  1215.86,
  -11.0364,
  1934.89,
  1198.9,
  -9.9502,
  1957.2,
  1220.46,
  -8.9583,
  1952.2,
  1195.98,
  -7.7001,
  1947.54,
  1189.1,
  -6.6812,
  1971.08,
  1226.79,
  -5.9257,
  1970.12,
  1216.41,
  -4.8325,
  1969.22,
  1213.57,
  -3.8049,
  1968.36,
  1218.61,
  -2.8361,
  1971.23,
  1222.71,
  -1.8875,
  1973.97,
  1222.75,
  -0.8036,
  1956.13,
  1215.29,
  0,
  1956.13,
  1215.29,
  0.8204,
  1956.13,
  1215.29,
  1.9218,
  1956.13,
  1215.29,
  2.8991,
  1956.13,
  1215.29,
  3.9156,
  1956.13,
  1215.29,
  4.9481,
  1956.13,
  1215.29,
  5.8708,
  1956.13,
  1215.29,
  6.9014,
  1956.13,
  1215.29,
  7.9095,
  1956.13,
  1215.29,
  8.9673,
  1956.13,
  1215.29,
  9.9101,
  1956.13,
  1215.29,
  10.9455,
  1956.13,
  1215.29,
  11.9252,
  1971.08,
  1537.88,
  -11.7595,
  1966.15,
  1536.84,
  -10.766,
  1965.36,
  1550.48,
  -10.103,
  1968.36,
  1544.42,
  -8.9758,
  1971.23,
  1532.39,
  -7.6587,
  1973.97,
  1550.83,
  -6.9795,
  1956.13,
  1529.2,
  -5.939,
  1962.56,
  1527.46,
  -4.74,
  1968.75,
  1535.76,
  -3.6875,
  1955.21,
  1525.97,
  -2.7985,
  1964.67,
  1544.32,
  -1.9576,
  1977.15,
  1548.72,
  -0.9114,
  1964.04,
  1551.29,
  0,
  1964.04,
  1551.29,
  0.849,
  1964.04,
  1551.29,
  1.9846,
  1964.04,
  1551.29,
  2.9888,
  1964.04,
  1551.29,
  4.0301,
  1964.04,
  1551.29,
  5.085,
  1964.04,
  1551.29,
  6.0254,
  1964.04,
  1551.29,
  7.0738,
  1964.04,
  1551.29,
  8.0973,
  1964.04,
  1551.29,
  9.1694,
  1964.04,
  1551.29,
  10.1236,
  1964.04,
  1551.29,
  11.1701,
  1964.04,
  1551.29,
  12.1591,
  1956.13,
  1724.4,
  -11.7988,
  1962.56,
  1717.03,
  -10.249,
  1968.75,
  1733.79,
  -9.5551,
  1955.21,
  1719.2,
  -8.5426,
  1964.67,
  1743.14,
  -8.0759,
  1977.15,
  1747.81,
  -6.8944,
  1964.04,
  1750.04,
  -6.2564,
  1957.58,
  1723.26,
  -4.7145,
  1969.8,
  1740.43,
  -3.7672,
  1963.43,
  1729.44,
  -2.7346,
  1975.37,
  1758.72,
  -2.0292,
  1969.08,
  1752.41,
  -0.9491,
  1965.95,
  1740.68,
  0,
  1965.95,
  1740.68,
  0.8279,
  1965.95,
  1740.68,
  1.9382,
  1965.95,
  1740.68,
  2.9226,
  1965.95,
  1740.68,
  3.9456,
  1965.95,
  1740.68,
  4.984,
  1965.95,
  1740.68,
  5.9113,
  1965.95,
  1740.68,
  6.9466,
  1965.95,
  1740.68,
  7.9588,
  1965.95,
  1740.68,
  9.0204,
  1965.95,
  1740.68,
  9.9662,
  1965.95,
  1740.68,
  11.0046,
  1965.95,
  1740.68,
  11.9867,
  1954.37,
  1861.41,
  -12.7184,
  1969.8,
  1861.38,
  -10.5684,
  1960.26,
  1864.15,
  -10.3452,
  1975.37,
  1873.73,
  -8.8786,
  1969.08,
  1874.37,
  -8.4294,
  1965.95,
  1861.12,
  -6.9357,
  1959.75,
  1862.62,
  -6.3179,
  1977.64,
  1870.7,
  -4.74,
  1971.46,
  1875.19,
  -4.0391,
  1968.39,
  1870.31,
  -2.9316,
  1965.33,
  1869.18,
  -2.0578,
  1962.29,
  1867.35,
  -0.9844,
  1959.26,
  1868.31,
  0,
  1959.26,
  1868.31,
  0.9423,
  1959.26,
  1868.31,
  2.1879,
  1959.26,
  1868.31,
  3.2771,
  1959.26,
  1868.31,
  4.3962,
  1959.26,
  1868.31,
  5.5201,
  1959.26,
  1868.31,
  6.5152,
  1959.26,
  1868.31,
  7.6174,
  1959.26,
  1868.31,
  8.6874,
  1959.26,
  1868.31,
  9.8024,
  1959.26,
  1868.31,
  10.7904,
  1959.26,
  1868.31,
  11.8699,
  1959.26,
  1868.31,
  12.8865,
  2453.5,
  1007.33,
  -11.7862,
  2408.1,
  1017.55,
  -11.1605,
  2420.7,
  1030.11,
  -10.103,
  2431.52,
  1042.27,
  -9.0799,
  2481.98,
  1026.39,
  -7.9315,
  2445.15,
  1007.64,
  -6.9586,
  2452.88,
  1014.44,
  -5.9236,
  2468.46,
  1017.02,
  -4.9004,
  2474.14,
  1028.99,
  -3.93,
  2487.21,
  1032.01,
  -2.9086,
  2466.22,
  1020.75,
  -1.9799,
  2478.59,
  1030.81,
  -0.9995,
  2459.52,
  1020.3,
  0,
  2459.52,
  1020.3,
  0.9946,
  2459.52,
  1020.3,
  1.9713,
  2459.52,
  1020.3,
  2.9248,
  2459.52,
  1020.3,
  3.9192,
  2459.52,
  1020.3,
  4.9316,
  2459.52,
  1020.3,
  5.9452,
  2459.52,
  1020.3,
  6.948,
  2459.52,
  1020.3,
  7.9741,
  2459.52,
  1020.3,
  8.9295,
  2459.52,
  1020.3,
  9.9256,
  2459.52,
  1020.3,
  10.9396,
  2459.52,
  1020.3,
  11.9545,
  2452.88,
  1530.49,
  -12.1136,
  2468.46,
  1514.08,
  -10.8054,
  2474.14,
  1534.68,
  -9.9355,
  2487.21,
  1533.72,
  -8.8287,
  2466.22,
  1526.06,
  -7.998,
  2478.59,
  1521.98,
  -6.8108,
  2489.94,
  1531.36,
  -5.7688,
  2471.24,
  1520.83,
  -4.7656,
  2488.65,
  1531.39,
  -3.7336,
  2477.56,
  1525.94,
  -2.7661,
  2473.27,
  1518.95,
  -1.8255,
  2463.15,
  1535.13,
  -0.9923,
  2490.8,
  1546.23,
  0,
  2490.8,
  1546.23,
  0.8124,
  2490.8,
  1546.23,
  1.9041,
  2490.8,
  1546.23,
  2.8738,
  2490.8,
  1546.23,
  3.8832,
  2490.8,
  1546.23,
  4.9093,
  2490.8,
  1546.23,
  5.8269,
  2490.8,
  1546.23,
  6.8523,
  2490.8,
  1546.23,
  7.856,
  2490.8,
  1546.23,
  8.9096,
  2490.8,
  1546.23,
  9.8492,
  2490.8,
  1546.23,
  10.8814,
  2490.8,
  1546.23,
  11.8583,
  2489.94,
  1936.35,
  -11.703,
  2471.24,
  1922.58,
  -10.7023,
  2488.65,
  1931.48,
  -9.5878,
  2477.56,
  1925.56,
  -8.652,
  2473.27,
  1918.23,
  -7.6937,
  2489.19,
  1944.55,
  -6.7406,
  2484.86,
  1957.2,
  -6.0206,
  2486.52,
  1933.5,
  -4.6682,
  2488.12,
  1931.63,
  -3.6586,
  2489.65,
  1940.98,
  -2.777,
  2491.14,
  1958.86,
  -1.9622,
  2474.74,
  1935.75,
  -0.9132,
  2481.78,
  1946.98,
  0,
  2481.78,
  1946.98,
  0.8314,
  2481.78,
  1946.98,
  1.946,
  2481.78,
  1946.98,
  2.9336,
  2481.78,
  1946.98,
  3.9598,
  2481.78,
  1946.98,
  5.0009,
  2481.78,
  1946.98,
  5.9305,
  2481.78,
  1946.98,
  6.9679,
  2481.78,
  1946.98,
  7.982,
  2481.78,
  1946.98,
  9.0454,
  2481.78,
  1946.98,
  9.9926,
  2481.78,
  1946.98,
  11.0324,
  2481.78,
  1946.98,
  12.0157,
  2484.86,
  2204.32,
  -12.0412,
  2486.52,
  2169.68,
  -10.0278,
  2488.12,
  2183.48,
  -9.446,
  2489.65,
  2185.87,
  -8.4482,
  2491.14,
  2211.69,
  -8.1037,
  2474.74,
  2187,
  -6.9144,
  2481.78,
  2195.33,
  -5.9626,
  2488.63,
  2202.7,
  -4.8873,
  2472.86,
  2192.56,
  -3.8487,
  2484.84,
  2201.26,
  -2.8449,
  2474.53,
  2195.06,
  -1.9911,
  2486.3,
  2208.29,
  -0.9491,
  2476.14,
  2206.53,
  0,
  2476.14,
  2206.53,
  0.8665,
  2476.14,
  2206.53,
  2.0231,
  2476.14,
  2206.53,
  3.0436,
  2476.14,
  2206.53,
  4.1,
  2476.14,
  2206.53,
  5.1682,
  2476.14,
  2206.53,
  6.1194,
  2476.14,
  2206.53,
  7.1783,
  2476.14,
  2206.53,
  8.211,
  2476.14,
  2206.53,
  9.2916,
  2476.14,
  2206.53,
  10.2526,
  2476.14,
  2206.53,
  11.3057,
  2476.14,
  2206.53,
  12.3002,
  2488.63,
  2358.88,
  -12.0412,
  2472.86,
  2344.7,
  -10.9309,
  2484.84,
  2356.92,
  -10.0489,
  2474.53,
  2340.11,
  -8.6205,
  2486.3,
  2361.15,
  -8.1648,
  2476.14,
  2358.35,
  -7.4734,
  2492.76,
  2365.43,
  -6.1045,
  2482.69,
  2365.65,
  -5.333,
  2477.71,
  2354.85,
  -4.0391,
  2472.75,
  2347.7,
  -2.9316,
  2489.07,
  2366.55,
  -2.0578,
  2484.13,
  2363.26,
  -0.9844,
  2479.22,
  2363.52,
  0,
  2479.22,
  2363.52,
  0.9016,
  2479.22,
  2363.52,
  2.0996,
  2479.22,
  2363.52,
  3.1522,
  2479.22,
  2363.52,
  4.2379,
  2479.22,
  2363.52,
  5.3324,
  2479.22,
  2363.52,
  6.3043,
  2479.22,
  2363.52,
  7.3837,
  2479.22,
  2363.52,
  8.4341,
  2479.22,
  2363.52,
  9.5311,
  2479.22,
  2363.52,
  10.5049,
  2479.22,
  2363.52,
  11.5706,
  2479.22,
  2363.52,
  12.5758,
  3081.49,
  1249.9,
  -11.5077,
  2966.39,
  1275.68,
  -11.0458,
  3007.2,
  1253.18,
  -9.8264,
  3043.55,
  1229.7,
  -8.652,
  3091.22,
  1289.99,
  -7.8893,
  3084.32,
  1279.51,
  -6.8308,
  3078.24,
  1284.17,
  -5.9259,
  3072.85,
  1282.28,
  -4.9619,
  3068.03,
  1273.57,
  -3.9305,
  3102.03,
  1301.03,
  -2.9813,
  3096.3,
  1292.62,
  -1.9439,
  3091.1,
  1295.46,
  -0.9916,
  3086.35,
  1297.15,
  0,
  3086.35,
  1297.15,
  0.9936,
  3086.35,
  1297.15,
  1.9695,
  3086.35,
  1297.15,
  2.9971,
  3086.35,
  1297.15,
  3.9827,
  3086.35,
  1297.15,
  4.9871,
  3086.35,
  1297.15,
  5.9936,
  3086.35,
  1297.15,
  6.9901,
  3086.35,
  1297.15,
  8.0105,
  3086.35,
  1297.15,
  8.9235,
  3086.35,
  1297.15,
  9.9192,
  3086.35,
  1297.15,
  10.9329,
  3086.35,
  1297.15,
  11.9476,
  3078.24,
  1898.1,
  -11.7601,
  3072.85,
  1902.59,
  -10.8719,
  3108.37,
  1920.87,
  -9.7586,
  3102.03,
  1927.3,
  -8.8949,
  3096.3,
  1911.06,
  -7.7871,
  3091.1,
  1922.99,
  -6.9401,
  3086.35,
  1925.28,
  -5.9668,
  3093.36,
  1914.74,
  -4.9055,
  3088.88,
  1916.38,
  -3.8521,
  3095.29,
  1932.52,
  -2.9911,
  3101.27,
  1925.28,
  -1.8505,
  3106.88,
  1951.62,
  -0.9944,
  3094.91,
  1932.49,
  0,
  3094.91,
  1932.49,
  0.8196,
  3094.91,
  1932.49,
  1.9201,
  3094.91,
  1932.49,
  2.8967,
  3094.91,
  1932.49,
  3.9125,
  3094.91,
  1932.49,
  4.9444,
  3094.91,
  1932.49,
  5.8666,
  3094.91,
  1932.49,
  6.8966,
  3094.91,
  1932.49,
  7.9043,
  3094.91,
  1932.49,
  8.9617,
  3094.91,
  1932.49,
  9.9042,
  3094.91,
  1932.49,
  10.9393,
  3094.91,
  1932.49,
  11.9188,
  3086.35,
  2404.98,
  -11.6766,
  3082,
  2412.78,
  -10.7802,
  3088.88,
  2380.51,
  -9.2869,
  3095.29,
  2415.25,
  -8.7321,
  3101.27,
  2429.82,
  -7.8476,
  3106.88,
  2434.26,
  -6.7612,
  3094.91,
  2427.93,
  -5.9306,
  3109.88,
  2429.13,
  -4.7702,
  3098.41,
  2418.22,
  -3.7417,
  3112.61,
  2444.73,
  -2.8161,
  3110.48,
  2444.84,
  -1.9464,
  3108.43,
  2438.83,
  -0.9151,
  3106.43,
  2446.38,
  0,
  3106.43,
  2446.38,
  0.8333,
  3106.43,
  2446.38,
  1.9503,
  3106.43,
  2446.38,
  2.9398,
  3106.43,
  2446.38,
  3.9676,
  3106.43,
  2446.38,
  5.0103,
  3106.43,
  2446.38,
  5.9411,
  3106.43,
  2446.38,
  6.9797,
  3106.43,
  2446.38,
  7.9949,
  3106.43,
  2446.38,
  9.0592,
  3106.43,
  2446.38,
  10.0073,
  3106.43,
  2446.38,
  11.0478,
  3106.43,
  2446.38,
  12.0318,
  3121.87,
  2760.38,
  -11.7739,
  3109.88,
  2729.8,
  -10.3432,
  3098.41,
  2736.48,
  -9.7623,
  3112.61,
  2749.47,
  -8.6205,
  3110.48,
  2758.58,
  -8.0083,
  3108.43,
  2752.67,
  -6.9357,
  3106.43,
  2758.4,
  -6.0811,
  3104.5,
  2756.06,
  -4.9075,
  3111.02,
  2751.83,
  -3.7817,
  3117.38,
  2755.41,
  -2.7932,
  3123.61,
  2766.53,
  -1.9156,
  3107.18,
  2754.38,
  -0.9114,
  3113.4,
  2773.2,
  0,
  3113.4,
  2773.2,
  0.849,
  3113.4,
  2773.2,
  1.9846,
  3113.4,
  2773.2,
  2.9888,
  3113.4,
  2773.2,
  4.0301,
  3113.4,
  2773.2,
  5.085,
  3113.4,
  2773.2,
  6.0254,
  3113.4,
  2773.2,
  7.0738,
  3113.4,
  2773.2,
  8.0973,
  3113.4,
  2773.2,
  9.1694,
  3113.4,
  2773.2,
  10.1236,
  3113.4,
  2773.2,
  11.1701,
  3113.4,
  2773.2,
  12.1591,
  3104.5,
  2953.61,
  -12.4582,
  3111.02,
  2937.02,
  -10.3432,
  3117.38,
  2944.55,
  -9.4849,
  3123.61,
  2948.61,
  -8.3699,
  3107.18,
  2944.52,
  -7.9081,
  3113.4,
  2960.73,
  -7.2249,
  3127.53,
  2963.43,
  -5.8962,
  3111.49,
  2961.23,
  -5.1413,
  3125.44,
  2968.57,
  -3.8891,
  3117.51,
  2960.66,
  -2.9316,
  3109.64,
  2954.67,
  -1.9722,
  3123.4,
  2972.09,
  -0.9844,
  3115.59,
  2970.91,
  0,
  3115.59,
  2970.91,
  0.9016,
  3115.59,
  2970.91,
  2.0996,
  3115.59,
  2970.91,
  3.1522,
  3115.59,
  2970.91,
  4.2379,
  3115.59,
  2970.91,
  5.3324,
  3115.59,
  2970.91,
  6.3043,
  3115.59,
  2970.91,
  7.3837,
  3115.59,
  2970.91,
  8.4341,
  3115.59,
  2970.91,
  9.5311,
  3115.59,
  2970.91,
  10.5049,
  3115.59,
  2970.91,
  11.5706,
  3115.59,
  2970.91,
  12.5758,
  3856.88,
  1579.07,
  -11.7089,
  3842.43,
  1585.03,
  -10.7899,
  3901.46,
  1613.55,
  -9.7111,
  3886.01,
  1587.68,
  -8.6484,
  3933.87,
  1639.65,
  -7.8795,
  3886.55,
  1633.93,
  -6.977,
  3928.16,
  1631.78,
  -5.8859,
  3936.56,
  1639.51,
  -4.8465,
  3897.52,
  1632.29,
  -3.9555,
  3906.79,
  1636.16,
  -2.9063,
  3915.01,
  1648.5,
  -1.9265,
  3944.51,
  1650.52,
  -0.9621,
  3950,
  1665.73,
  0,
  3950,
  1665.73,
  0.9668,
  3950,
  1665.73,
  1.9191,
  3950,
  1665.73,
  2.9245,
  3950,
  1665.73,
  3.9562,
  3950,
  1665.73,
  4.9363,
  3950,
  1665.73,
  5.9727,
  3950,
  1665.73,
  6.9904,
  3950,
  1665.73,
  7.9832,
  3950,
  1665.73,
  8.9109,
  3950,
  1665.73,
  9.8811,
  3950,
  1665.73,
  10.9878,
  3950,
  1665.73,
  11.9692,
  3898.49,
  2442.41,
  -11.8944,
  3936.56,
  2474.41,
  -11.0385,
  3897.52,
  2424.59,
  -9.8791,
  3906.79,
  2448.16,
  -8.9716,
  3915.01,
  2474.58,
  -8.0956,
  3944.51,
  2447.44,
  -6.8442,
  3950,
  2468.53,
  -5.9255,
  3919.51,
  2440.77,
  -4.8525,
  3944.97,
  2444.95,
  -3.8338,
  3949.75,
  2477.96,
  -2.9333,
  3940.72,
  2447.14,
  -1.8161,
  3962.62,
  2482.52,
  -0.9658,
  3953.78,
  2482.13,
  0,
  3953.78,
  2482.13,
  0.8279,
  3953.78,
  2482.13,
  1.9382,
  3953.78,
  2482.13,
  2.9226,
  3953.78,
  2482.13,
  3.9456,
  3953.78,
  2482.13,
  4.984,
  3953.78,
  2482.13,
  5.9113,
  3953.78,
  2482.13,
  6.9466,
  3953.78,
  2482.13,
  7.9588,
  3953.78,
  2482.13,
  9.0204,
  3953.78,
  2482.13,
  9.9662,
  3953.78,
  2482.13,
  11.0046,
  3953.78,
  2482.13,
  11.9867,
  3950,
  3115.35,
  -11.9954,
  3919.51,
  3102.63,
  -11.1285,
  3944.97,
  3071.77,
  -9.6061,
  3949.75,
  3111.89,
  -8.889,
  3940.72,
  3110.7,
  -8.0411,
  3962.62,
  3116.31,
  -6.8818,
  3953.78,
  3121.69,
  -6.0206,
  3945.47,
  3106,
  -4.8459,
  3953.47,
  3090.82,
  -3.7187,
  3945.6,
  3114.88,
  -2.8601,
  3953.19,
  3131.56,
  -1.9777,
  3960.45,
  3141.46,
  -0.941,
  3956.64,
  3123.06,
  0,
  3956.64,
  3123.06,
  0.826,
  3956.64,
  3123.06,
  1.934,
  3956.64,
  3123.06,
  2.9166,
  3956.64,
  3123.06,
  3.938,
  3956.64,
  3123.06,
  4.9748,
  3956.64,
  3123.06,
  5.901,
  3956.64,
  3123.06,
  6.9351,
  3956.64,
  3123.06,
  7.9463,
  3956.64,
  3123.06,
  9.0069,
  3956.64,
  3123.06,
  9.9519,
  3956.64,
  3123.06,
  10.9896,
  3956.64,
  3123.06,
  11.9711,
  3953.78,
  3513.83,
  -12.0412,
  3945.47,
  3487.29,
  -10.582,
  3953.47,
  3492.87,
  -9.6738,
  3945.6,
  3496.67,
  -8.6805,
  3953.19,
  3528.54,
  -8.1985,
  3960.45,
  3534.62,
  -7.1032,
  3956.64,
  3514.87,
  -5.9997,
  3963.58,
  3530.11,
  -4.9296,
  3959.86,
  3515.73,
  -3.7976,
  3956.24,
  3511.78,
  -2.8041,
  3952.72,
  3519.73,
  -1.9622,
  3949.28,
  3525.39,
  -0.9555,
  3959.33,
  3521.25,
  0,
  3959.33,
  3521.25,
  0.8314,
  3959.33,
  3521.25,
  1.946,
  3959.33,
  3521.25,
  2.9336,
  3959.33,
  3521.25,
  3.9598,
  3959.33,
  3521.25,
  5.0009,
  3959.33,
  3521.25,
  5.9305,
  3959.33,
  3521.25,
  6.9679,
  3959.33,
  3521.25,
  7.982,
  3959.33,
  3521.25,
  9.0454,
  3959.33,
  3521.25,
  9.9926,
  3959.33,
  3521.25,
  11.0324,
  3959.33,
  3521.25,
  12.0157,
  3963.58,
  3777.97,
  -12.5516,
  3959.86,
  3753.5,
  -10.7023,
  3956.24,
  3752.33,
  -9.8219,
  3952.72,
  3747.43,
  -8.6805,
  3949.28,
  3766.69,
  -8.5194,
  3959.33,
  3757.67,
  -6.9833,
  3955.88,
  3772.8,
  -6.3903,
  3965.68,
  3769.2,
  -4.9538,
  3952.51,
  3748.64,
  -3.7417,
  3962.22,
  3759.33,
  -2.8161,
  3971.78,
  3774.15,
  -1.9722,
  3958.84,
  3765.24,
  -0.941,
  3968.32,
  3784.31,
  0,
  3968.32,
  3784.31,
  0.9016,
  3968.32,
  3784.31,
  2.0996,
  3968.32,
  3784.31,
  3.1522,
  3968.32,
  3784.31,
  4.2379,
  3968.32,
  3784.31,
  5.3324,
  3968.32,
  3784.31,
  6.3043,
  3968.32,
  3784.31,
  7.3837,
  3968.32,
  3784.31,
  8.4341,
  3968.32,
  3784.31,
  9.5311,
  3968.32,
  3784.31,
  10.5049,
  3968.32,
  3784.31,
  11.5706,
  3968.32,
  3784.31,
  12.5758,
  4884.79,
  2059.54,
  -11.9495,
  4833.16,
  1957.5,
  -10.4822,
  4875.49,
  2035.37,
  -9.7791,
  4832.37,
  1967.38,
  -8.5943,
  4868.8,
  2009.93,
  -7.7957,
  4842.93,
  2052.39,
  -6.9963,
  4873.54,
  2050.06,
  -6.0206,
  4908.85,
  2078.48,
  -4.9627,
  4931.97,
  2052.73,
  -3.925,
  4908.09,
  2048.88,
  -2.9583,
  4935.13,
  2069.06,
  -1.9439,
  4913.86,
  2056.65,
  -0.9369,
  4937.59,
  2086.8,
  0,
  4937.59,
  2086.8,
  0.9435,
  4937.59,
  2086.8,
  1.9551,
  4937.59,
  2086.8,
  3.0034,
  4937.59,
  2086.8,
  4.0017,
  4937.59,
  2086.8,
  5.0097,
  4937.59,
  2086.8,
  6.0132,
  4937.59,
  2086.8,
  7.0021,
  4937.59,
  2086.8,
  8.0095,
  4937.59,
  2086.8,
  8.9122,
  4937.59,
  2086.8,
  9.9861,
  4937.59,
  2086.8,
  10.9417,
  4937.59,
  2086.8,
  12.0051,
  4936.16,
  3040.74,
  -11.5558,
  4908.85,
  3063.97,
  -10.766,
  4885.26,
  3066.67,
  -9.8591,
  4959.13,
  3073.25,
  -8.7168,
  4935.13,
  3100.57,
  -7.9928,
  4913.86,
  3082.42,
  -6.9775,
  4937.59,
  3095.11,
  -5.9068,
  4918.43,
  3098.84,
  -5.0096,
  4939.57,
  3108.83,
  -3.9134,
  4922.13,
  3122.66,
  -3.0334,
  4936.59,
  3091.53,
  -1.9375,
  4954.35,
  3129.05,
  -0.947,
  4966.66,
  3129.11,
  0,
  4966.66,
  3129.11,
  0.8137,
  4966.66,
  3129.11,
  1.9071,
  4966.66,
  3129.11,
  2.8781,
  4966.66,
  3129.11,
  3.8888,
  4966.66,
  3129.11,
  4.916,
  4966.66,
  3129.11,
  5.8344,
  4966.66,
  3129.11,
  6.8608,
  4966.66,
  3129.11,
  7.8652,
  4966.66,
  3129.11,
  8.9196,
  4966.66,
  3129.11,
  9.8597,
  4966.66,
  3129.11,
  10.8924,
  4966.66,
  3129.11,
  11.8699,
  4937.59,
  3898.28,
  -11.8982,
  4918.43,
  3863.76,
  -10.7217,
  4939.57,
  3912.88,
  -9.9493,
  4922.13,
  3891.55,
  -8.842,
  4936.59,
  3898.26,
  -7.9546,
  4954.35,
  3942.93,
  -7.0879,
  4966.66,
  3918.64,
  -5.8669,
  4950.66,
  3934.66,
  -4.9343,
  4931.86,
  3902.42,
  -3.8257,
  4943.67,
  3919.16,
  -2.8449,
  4951.17,
  3904.7,
  -1.9156,
  4961.88,
  3932.38,
  -0.9219,
  4968.7,
  3928.73,
  0,
  4968.7,
  3928.73,
  0.818,
  4968.7,
  3928.73,
  1.9165,
  4968.7,
  3928.73,
  2.8915,
  4968.7,
  3928.73,
  3.9059,
  4968.7,
  3928.73,
  4.9364,
  4968.7,
  3928.73,
  5.8576,
  4968.7,
  3928.73,
  6.8866,
  4968.7,
  3928.73,
  7.8934,
  4968.7,
  3928.73,
  8.9499,
  4968.7,
  3928.73,
  9.8918,
  4968.7,
  3928.73,
  10.9262,
  4968.7,
  3928.73,
  11.9051,
  4966.66,
  4396.72,
  -11.5879,
  4950.66,
  4401.44,
  -10.6941,
  4931.86,
  4395.06,
  -9.9249,
  4943.67,
  4398.15,
  -8.7486,
  4951.17,
  4393.53,
  -7.8241,
  4961.88,
  4424.69,
  -7.0098,
  4968.7,
  4415.2,
  -5.9127,
  4951.61,
  4420.98,
  -4.9538,
  4958.32,
  4418.2,
  -3.8151,
  4964.79,
  4431.78,
  -2.8737,
  4945.5,
  4430.48,
  -2.0149,
  4974.1,
  4431.68,
  -0.9151,
  4955.15,
  4440.18,
  0,
  4955.15,
  4440.18,
  0.8544,
  4955.15,
  4440.18,
  1.9965,
  4955.15,
  4440.18,
  3.0057,
  4955.15,
  4440.18,
  4.0517,
  4955.15,
  4440.18,
  5.1107,
  4955.15,
  4440.18,
  6.0545,
  4955.15,
  4440.18,
  7.1061,
  4955.15,
  4440.18,
  8.1324,
  4955.15,
  4440.18,
  9.2072,
  4955.15,
  4440.18,
  10.1635,
  4955.15,
  4440.18,
  11.212,
  4955.15,
  4440.18,
  12.2028,
  4951.61,
  4727.34,
  -12.6546,
  4958.32,
  4710.11,
  -10.7802,
  4964.79,
  4730.09,
  -10.2123,
  4945.5,
  4710.82,
  -9.0438,
  4974.1,
  4727.05,
  -7.9588,
  4955.15,
  4727.62,
  -7.3006,
  4958.26,
  4720.78,
  -6.1574,
  4961.32,
  4708.27,
  -4.7702,
  4964.33,
  4703.24,
  -3.5968,
  4967.29,
  4708.81,
  -2.7022,
  4970.2,
  4719.65,
  -1.8875,
  4973.07,
  4730.34,
  -0.941,
  4952.32,
  4722.05,
  0,
  4952.32,
  4722.05,
  0.8607,
  4952.32,
  4722.05,
  2.0103,
  4952.32,
  4722.05,
  3.0254,
  4952.32,
  4722.05,
  4.0767,
  4952.32,
  4722.05,
  5.1406,
  4952.32,
  4722.05,
  6.0882,
  4952.32,
  4722.05,
  7.1436,
  4952.32,
  4722.05,
  8.1733,
  4952.32,
  4722.05,
  9.2511,
  4952.32,
  4722.05,
  10.2098,
  4952.32,
  4722.05,
  11.2607,
  4952.32,
  4722.05,
  12.2535,
  6026.02,
  2506.04,
  -11.7062,
  6085.28,
  2536.32,
  -10.7023,
  6135.1,
  2514.25,
  -9.5392,
  6177.58,
  2544.73,
  -8.6956,
  6097.78,
  2523.33,
  -7.626,
  6219.29,
  2611.59,
  -6.8987,
  6147.38,
  2606.42,
  -5.9917,
  6156.87,
  2605.81,
  -4.9042,
  6164.98,
  2629.24,
  -3.9698,
  6172,
  2639.03,
  -3.004,
  6178.14,
  2621.22,
  -1.9344,
  6183.54,
  2623.13,
  -0.9731,
  6238.83,
  2653.65,
  0,
  6238.83,
  2653.65,
  0.9774,
  6238.83,
  2653.65,
  1.9315,
  6238.83,
  2653.65,
  2.9934,
  6238.83,
  2653.65,
  3.999,
  6238.83,
  2653.65,
  4.9535,
  6238.83,
  2653.65,
  6.0039,
  6238.83,
  2653.65,
  6.9831,
  6238.83,
  2653.65,
  7.863,
  6238.83,
  2653.65,
  9.0021,
  6238.83,
  2653.65,
  9.8894,
  6238.83,
  2653.65,
  10.9112,
  6238.83,
  2653.65,
  11.9213,
  6147.38,
  3814.23,
  -11.5899,
  6156.87,
  3872.14,
  -10.7802,
  6164.98,
  3926.84,
  -9.9998,
  6172,
  3936.4,
  -9.0275,
  6178.14,
  3917.14,
  -7.9362,
  6183.54,
  3909.38,
  -6.9207,
  6238.83,
  3959.78,
  -5.9873,
  6240.44,
  3913.56,
  -4.8119,
  6241.89,
  3939.24,
  -3.9871,
  6186.86,
  3953.05,
  -3.0204,
  6231.24,
  3951.04,
  -1.8454,
  6232.87,
  3962.02,
  -0.8971,
  6234.37,
  3989.31,
  0,
  6234.37,
  3989.31,
  0.8369,
  6234.37,
  3989.31,
  1.9582,
  6234.37,
  3989.31,
  2.9511,
  6234.37,
  3989.31,
  3.982,
  6234.37,
  3989.31,
  5.0275,
  6234.37,
  3989.31,
  5.9606,
  6234.37,
  3989.31,
  7.0015,
  6234.37,
  3989.31,
  8.0186,
  6234.37,
  3989.31,
  9.0847,
  6234.37,
  3989.31,
  10.0342,
  6234.37,
  3989.31,
  11.0761,
  6234.37,
  3989.31,
  12.0613,
  6238.83,
  4916.65,
  -11.5776,
  6240.44,
  4913.18,
  -10.5995,
  6241.89,
  4903.94,
  -9.5784,
  6229.44,
  5020.97,
  -9.2751,
  6231.24,
  4954.39,
  -7.7787,
  6232.87,
  4975.03,
  -6.9269,
  6234.37,
  5005.22,
  -6.1212,
  6235.76,
  4989.19,
  -4.922,
  6248.23,
  4938.48,
  -3.7152,
  6249.01,
  4975.54,
  -2.8276,
  6260.4,
  4974.17,
  -1.9237,
  6229.14,
  4985.09,
  -0.9393,
  6240.34,
  4993.97,
  0,
  6240.34,
  4993.97,
  0.8429,
  6240.34,
  4993.97,
  1.9712,
  6240.34,
  4993.97,
  2.9696,
  6240.34,
  4993.97,
  4.0057,
  6240.34,
  4993.97,
  5.0558,
  6240.34,
  4993.97,
  5.9925,
  6240.34,
  4993.97,
  7.0371,
  6240.34,
  4993.97,
  8.0574,
  6240.34,
  4993.97,
  9.1265,
  6240.34,
  4993.97,
  10.0783,
  6240.34,
  4993.97,
  11.1224,
  6240.34,
  4993.97,
  12.1095,
  6234.37,
  5609.71,
  -12.3465,
  6235.76,
  5578.76,
  -10.8272,
  6248.23,
  5559.07,
  -9.6604,
  6249.01,
  5572.55,
  -8.6715,
  6260.4,
  5584.75,
  -7.872,
  6229.14,
  5589.66,
  -7.0695,
  6240.34,
  5595.27,
  -6.0679,
  6251.04,
  5591.48,
  -4.8834,
  6261.26,
  5602.48,
  -3.8345,
  6242.19,
  5598.76,
  -2.8907,
  6261.51,
  5592.96,
  -1.9297,
  6243.03,
  5600.34,
  -0.941,
  6206.33,
  5548.97,
  0,
  6206.33,
  5548.97,
  0.8354,
  6206.33,
  5548.97,
  1.9549,
  6206.33,
  5548.97,
  2.9464,
  6206.33,
  5548.97,
  3.976,
  6206.33,
  5548.97,
  5.0204,
  6206.33,
  5548.97,
  5.9525,
  6206.33,
  5548.97,
  6.9925,
  6206.33,
  5548.97,
  8.0088,
  6206.33,
  5548.97,
  9.0742,
  6206.33,
  5548.97,
  10.023,
  6206.33,
  5548.97,
  11.0644,
  6206.33,
  5548.97,
  12.049,
  6251.04,
  5966.81,
  -12.3571,
  6261.26,
  5962.8,
  -10.8671,
  6242.19,
  5963.33,
  -10.3098,
  6261.51,
  5940.85,
  -8.463,
  6243.03,
  5963.06,
  -8.315,
  6206.33,
  5899.85,
  -6.784,
  6243.82,
  5979.98,
  -6.4765,
  6208.2,
  5933.88,
  -5.2175,
  6173.2,
  5890.13,
  -3.9388,
  6244.56,
  5965.99,
  -2.9753,
  6209.97,
  5942.73,
  -2.0947,
  6209.97,
  5903.79,
  -0.8979,
  6175.96,
  5887.55,
  0,
  6175.96,
  5887.55,
  0.8607,
  6175.96,
  5887.55,
  2.0103,
  6175.96,
  5887.55,
  3.0254,
  6175.96,
  5887.55,
  4.0767,
  6175.96,
  5887.55,
  5.1406,
  6175.96,
  5887.55,
  6.0882,
  6175.96,
  5887.55,
  7.1436,
  6175.96,
  5887.55,
  8.1733,
  6175.96,
  5887.55,
  9.2511,
  6175.96,
  5887.55,
  10.2098,
  6175.96,
  5887.55,
  11.2607,
  6175.96,
  5887.55,
  12.2535,
  7515.4,
  3094.54,
  -11.3193,
  7693.97,
  3255.4,
  -10.863,
  7726.18,
  3255.72,
  -9.5878,
  7630.9,
  3282.43,
  -8.7925,
  7663.01,
  3322.77,
  -7.8241,
  7889.27,
  3323,
  -6.8133,
  7712.95,
  3353.77,
  -5.9027,
  7732.75,
  3366.05,
  -5.0053,
  7749.99,
  3307.7,
  -3.8909,
  7842.32,
  3338.65,
  -2.9568,
  7784.72,
  3367.04,
  -1.9722,
  7863.06,
  3353.91,
  -0.9574,
  7810.97,
  3379.4,
  0,
  7810.97,
  3379.4,
  0.9698,
  7810.97,
  3379.4,
  1.9794,
  7810.97,
  3379.4,
  3.0055,
  7810.97,
  3379.4,
  3.9774,
  7810.97,
  3379.4,
  4.997,
  7810.97,
  3379.4,
  5.9955,
  7810.97,
  3379.4,
  7.0062,
  7810.97,
  3379.4,
  7.9458,
  7810.97,
  3379.4,
  8.978,
  7810.97,
  3379.4,
  10.0092,
  7810.97,
  3379.4,
  11.0275,
  7810.97,
  3379.4,
  12.0249,
  7712.95,
  4963.17,
  -11.7739,
  7732.75,
  4945.56,
  -10.7424,
  7832.15,
  4987.26,
  -9.7137,
  7842.32,
  4988.09,
  -8.8468,
  7784.72,
  5032.61,
  -7.9928,
  7863.06,
  5020.29,
  -6.8954,
  7810.97,
  5016.58,
  -5.8859,
  7878.98,
  4994.3,
  -4.8111,
  7886.87,
  5047.35,
  -3.8421,
  7841.83,
  5090.9,
  -3.0112,
  7897.96,
  5069.53,
  -1.9722,
  7856.47,
  5080.49,
  -0.9773,
  7907.07,
  5077.17,
  0,
  7907.07,
  5077.17,
  0.8279,
  7907.07,
  5077.17,
  1.9382,
  7907.07,
  5077.17,
  2.9226,
  7907.07,
  5077.17,
  3.9456,
  7907.07,
  5077.17,
  4.984,
  7907.07,
  5077.17,
  5.9113,
  7907.07,
  5077.17,
  6.9466,
  7907.07,
  5077.17,
  7.9588,
  7907.07,
  5077.17,
  9.0204,
  7907.07,
  5077.17,
  9.9662,
  7907.07,
  5077.17,
  11.0046,
  7907.07,
  5077.17,
  11.9867,
  7810.97,
  6302.29,
  -11.9763,
  7938.18,
  6341.44,
  -10.7168,
  7886.87,
  6338.41,
  -9.8416,
  7841.83,
  6332.05,
  -8.9161,
  7897.96,
  6332.45,
  -7.8241,
  7856.47,
  6339.67,
  -6.9325,
  7907.07,
  6356.43,
  -5.9434,
  7868.63,
  6352.1,
  -4.9075,
  7914.68,
  6343.48,
  -3.7417,
  7917.39,
  6330.57,
  -2.7712,
  7843.98,
  6361.39,
  -1.9927,
  7848.57,
  6353.6,
  -0.9335,
  7852.9,
  6375.17,
  0,
  7852.9,
  6375.17,
  0.849,
  7852.9,
  6375.17,
  1.9846,
  7852.9,
  6375.17,
  2.9888,
  7852.9,
  6375.17,
  4.0301,
  7852.9,
  6375.17,
  5.085,
  7852.9,
  6375.17,
  6.0254,
  7852.9,
  6375.17,
  7.0738,
  7852.9,
  6375.17,
  8.0973,
  7852.9,
  6375.17,
  9.1694,
  7852.9,
  6375.17,
  10.1236,
  7852.9,
  6375.17,
  11.1701,
  7852.9,
  6375.17,
  12.1591,
  7907.07,
  7098.37,
  -11.8116,
  7868.63,
  7078.49,
  -10.7802,
  7914.68,
  7108.83,
  -9.7623,
  7917.39,
  7068.52,
  -8.423,
  7843.98,
  7108.33,
  -8.2908,
  7848.57,
  7098.81,
  -7.1401,
  7852.9,
  7116.4,
  -6.2564,
  7856.98,
  7112.02,
  -5.0421,
  7928.7,
  7123.43,
  -3.7743,
  7794.78,
  7020.43,
  -2.8449,
  7864.51,
  7068.83,
  -1.9382,
  7867.98,
  7114.15,
  -0.9477,
  7934.12,
  7167.33,
  0,
  7934.12,
  7167.33,
  0.8402,
  7934.12,
  7167.33,
  1.9653,
  7934.12,
  7167.33,
  2.9613,
  7934.12,
  7167.33,
  3.995,
  7934.12,
  7167.33,
  5.043,
  7934.12,
  7167.33,
  5.9781,
  7934.12,
  7167.33,
  7.021,
  7934.12,
  7167.33,
  8.0399,
  7934.12,
  7167.33,
  9.1076,
  7934.12,
  7167.33,
  10.0584,
  7934.12,
  7167.33,
  11.1015,
  7934.12,
  7167.33,
  12.0877,
  7856.98,
  7558.14,
  -13.0393,
  7928.7,
  7543.86,
  -10.249,
  7794.78,
  7454.2,
  -10.0489,
  7864.51,
  7475.74,
  -8.2229,
  7867.98,
  7546.38,
  -8.4087,
  7934.12,
  7593.39,
  -7.1032,
  7871.28,
  7520.12,
  -5.9714,
  7935.74,
  7575.07,
  -4.8066,
  7874.42,
  7513.46,
  -3.7743,
  7937.29,
  7584.32,
  -2.8449,
  7877.41,
  7541,
  -1.9966,
  7818.93,
  7499.6,
  -1.0061,
  7880.26,
  7584.77,
  0,
  7880.26,
  7584.77,
  0.9747,
  7880.26,
  7584.77,
  2.258,
  7880.26,
  7584.77,
  3.3758,
  7880.26,
  7584.77,
  4.5207,
  7880.26,
  7584.77,
  5.6674,
  7880.26,
  7584.77,
  6.6803,
  7880.26,
  7584.77,
  7.7999,
  7880.26,
  7584.77,
  8.8848,
  7880.26,
  7584.77,
  10.0135,
  7880.26,
  7584.77,
  11.0122,
  7880.26,
  7584.77,
  12.1021,
  7880.26,
  7584.77,
  13.1274
]);
var GUITAR_POST_GAIN = new Uint8Array([
  58,
  58,
  29,
  21,
  17,
  15,
  14
]);
var GUITAR_OVERDRIVE = {
  gain: 7.8055298544,
  postGain: GUITAR_POST_GAIN,
  postFilterGain: 127 / 128,
  design(pre1, pre2, pre3, post, peak) {
    pre1.setHighPass(328.5);
    pre2.setHighPass(202.9);
    pre3.setLowPass(2368);
    post.setHighShelf(1002, -10.08);
    peak.setOff();
  }
};
var GUITAR_DISTORTION = {
  gain: 4064 / 128,
  postGain: GUITAR_POST_GAIN,
  postFilterGain: 1,
  design(pre1, pre2, pre3, post, peak) {
    pre1.setPoleZero(-84.12, 678.1, 1.0083);
    pre2.setOff();
    pre3.setLowPass(1548);
    post.setHighShelf(202.9, -6.06);
    peak.setPeaking(1063.9, 0.53, -6.02);
  }
};
var GUITAR_DISTORTION_HIGH_PASS = {
  ...GUITAR_DISTORTION,
  postGain: new Uint8Array([
    35,
    35,
    22,
    19,
    18,
    17
  ]),
  design(pre1, pre2, pre3, post, peak) {
    GUITAR_DISTORTION.design(pre1, pre2, pre3, post, peak);
    pre1.setHighPass(678.1);
  }
};
var HUMANIZER_DRIVE = {
  gain: 2,
  postGain: new Uint8Array([
    77,
    77,
    38,
    25,
    19,
    16,
    14,
    13,
    12,
    11,
    10
  ]),
  postFilterGain: 127 / 128,
  design(pre1, pre2, pre3, post, peak) {
    pre1.setOff();
    pre2.setOff();
    pre3.setOff();
    post.setOff();
    peak.setOff();
  }
};
var ROTARY_MULTI_DRIVE = {
  ...HUMANIZER_DRIVE,
  postFilterGain: 0.5
};
var BASS_OVERDRIVE = {
  gain: 1016 / 128,
  postGain: new Uint8Array([
    79,
    79,
    41,
    30,
    25,
    22,
    21,
    20
  ]),
  postFilterGain: 0.49609375,
  design(pre1, pre2, pre3, post, peak) {
    pre1.setHighPass(370.98, 1.00405);
    pre2.setOff();
    pre3.setOff();
    post.setPoleZero(3519.8, 370.98, 0.101215);
    peak.setOff();
  }
};
var BASS_DISTORTION = {
  gain: 32,
  postGain: new Uint8Array([
    16,
    16,
    10,
    9,
    8
  ]),
  postFilterGain: 0.49609375,
  design(pre1, pre2, pre3, post, peak) {
    pre1.setHighPass(588.61, 0.991736);
    pre2.setOff();
    pre3.setOff();
    post.setPoleZero(1968.04, 3866.21, 2.01093);
    peak.setPeaking(1417.1, 1.19024, -6.0206);
  },
  designBass(pre, post) {
    const w = pre.prewarp(2109.7);
    pre.setAnalog(0, 0, 0.941176 * w * w, 1, w / 0.735465, w * w);
    const wp = post.prewarp(28.1846);
    const wz = post.prewarp(48.8166);
    post.setAnalog(1, wz / 0.135549, wz * wz, 1, wp / 0.782248, wp * wp);
  }
};
var COMB_SECONDS = 27 / HARDWARE_RATE;
var AMP_MODELS = [
  {
    shelf: [995, -6],
    highPass: [200, 128 / 85],
    cabinet: [
      499.4,
      2,
      499.1,
      1
    ],
    lowPass: [4e3, 128 / 85],
    gain: 0.565,
    echo: 0
  },
  {
    highPass: [100, 128 / 127],
    cabinet: [
      395.7,
      0.4946,
      395.3,
      1.5645
    ],
    lowPass: [4e3, 128 / 127],
    gain: 1.7543,
    echo: 0
  },
  {
    highPass: [100, 128 / 85],
    lowPass: [3500, 128 / 85],
    gain: 1.0749,
    echo: 0
  },
  {
    shelf: [1390, -6],
    highPass: [100, 2],
    cabinet: [
      94.94,
      2.575,
      109.1,
      1.85
    ],
    lowPass: [4e3, 128 / 85],
    gain: 1.3038,
    echo: 0.4648
  }
];
var STEP_MS = 1 / 32;
var RESONANCES = new Uint8Array([
  0,
  1,
  1,
  2,
  3,
  3,
  4,
  4,
  5,
  6,
  6,
  7,
  8,
  8,
  9,
  10,
  10,
  11,
  12,
  12,
  13,
  14,
  15,
  15,
  16,
  17,
  17,
  18,
  19,
  20,
  20,
  21,
  22,
  22,
  23,
  24,
  25,
  26,
  26,
  27,
  28,
  29,
  29,
  30,
  31,
  32,
  33,
  33,
  34,
  35,
  36,
  37,
  37,
  38,
  39,
  40,
  41,
  42,
  42,
  43,
  44,
  45,
  46,
  47,
  48,
  49,
  49,
  50,
  51,
  52,
  53,
  54,
  55,
  56,
  57,
  58,
  59,
  60,
  60,
  61,
  62,
  63,
  64,
  65,
  66,
  67,
  68,
  69,
  70,
  71,
  72,
  73,
  74,
  75,
  76,
  77,
  79,
  80,
  81,
  82,
  83,
  84,
  85,
  86,
  87,
  88,
  89,
  90,
  92,
  93,
  94,
  95,
  96,
  97,
  98,
  100,
  101,
  102,
  103,
  104,
  105,
  107,
  108,
  109,
  110,
  112,
  113,
  114
]);
var THRESHOLD = 519 / 65536;
var POST_GAINS = [
  1,
  2,
  4,
  254 / 32
];
var STEP_POLE = 8112 / 8192;
var LINE_GAIN = 127 / 128;
var RIGHT_MS = 16 * STEP_MS;
var PAN_STEP = 136 / 32768;
var QUAD_PANS = [
  -103 / 128,
  77 / 128,
  51 / 128,
  25 / 128
];
var MANUAL_POLES = new Int16Array([
  14842,
  14696,
  14551,
  14407,
  14265,
  14124,
  13985,
  13846,
  13709,
  13573,
  13439,
  13305,
  13173,
  13042,
  12912,
  12783,
  12656,
  12529,
  12404,
  12279,
  12156,
  11912,
  11673,
  11438,
  11206,
  10978,
  10754,
  10534,
  10317,
  10103,
  9893,
  9686,
  9483,
  9282,
  9084,
  8890,
  8698,
  8509,
  8323,
  8140,
  7959,
  7781,
  7606,
  7433,
  7262,
  7094,
  6928,
  6764,
  6603,
  6444,
  6286,
  6131,
  5978,
  5828,
  5679,
  5532,
  4824,
  4159,
  3534,
  2943,
  2386,
  1858,
  1357,
  882,
  430,
  0,
  -410,
  -802,
  -1177,
  -1536,
  -1880,
  -2210,
  -2526,
  -2831,
  -3124,
  -3406,
  -3678,
  -3941,
  -4194,
  -4439,
  -4676,
  -4905,
  -5127,
  -5342,
  -5550,
  -5753,
  -5949,
  -6140,
  -6326,
  -6506,
  -6682,
  -6853,
  -7020,
  -7183,
  -7341,
  -7496,
  -7647,
  -7795,
  -7939,
  -8080,
  -8218,
  -8353,
  -8486,
  -8615,
  -8742,
  -8866,
  -8988,
  -9108,
  -9225,
  -9340,
  -9453,
  -9564,
  -9674,
  -9781,
  -9887,
  -9990,
  -10093,
  -10193,
  -10292,
  -10390,
  -10486,
  -10581,
  -10674,
  -10766,
  -10857,
  -10947,
  -10947,
  -10947
]);
var MANUAL_SWEEPS = new Uint8Array([
  16,
  17,
  19,
  20,
  22,
  23,
  25,
  26,
  28,
  29,
  30,
  32,
  33,
  34,
  36,
  37,
  38,
  40,
  41,
  42,
  44,
  47,
  49,
  51,
  53,
  55,
  57,
  60,
  62,
  64,
  66,
  69,
  71,
  73,
  75,
  77,
  79,
  81,
  83,
  85,
  87,
  89,
  91,
  92,
  94,
  96,
  97,
  99,
  101,
  102,
  103,
  104,
  106,
  107,
  108,
  110,
  118,
  123,
  127
]);
var SIDE_CHAIN_HZ = HARDWARE_RATE / Math.PI * Math.atan((1 - 53 / 128) / (1 + 53 / 128));
var SIDE_CHAIN_GAIN = 182 / 128 / (1 + 53 / 128);
var ATTACK_SEED = 2 ** -22;
var RELEASE = 1 - 1 / 2048;
var SMOOTHER = 255 / 256;
var VOWELS = [
  [
    6562,
    3968,
    6144,
    16256,
    2898,
    4864,
    2304,
    6144
  ],
  [
    1852,
    7168,
    6144,
    8192,
    5264,
    6912,
    3968,
    7808
  ],
  [
    1010,
    4096,
    12288,
    720,
    1472,
    1792,
    8192,
    12288
  ],
  [
    3535,
    7680,
    6144,
    8192,
    3774,
    5888,
    5632,
    8576
  ],
  [
    3535,
    5504,
    10880,
    7680,
    841,
    2432,
    5632,
    6784
  ]
].map(([f1, q1, low1, band1, f2, q2, high2, band2]) => ({
  f1: f1 / 32768,
  q1: q1 / 32768,
  low1: low1 / 8192,
  band1: band1 / 8192,
  f2: f2 / 8192,
  q2: q2 / 32768,
  high2: high2 / 8192,
  band2: band2 / 8192
}));
var HORN_B0 = 0.926483154296875;
var HORN_D2 = 3.7059326171875;
var HORN_D1 = 0.1474609375;
var HORN_D0 = 0.1466064453125;
var HORN_HZ = HARDWARE_RATE / Math.PI * Math.atan(Math.sqrt(HORN_D0 / HORN_D2));
var HORN_Q = Math.sqrt(HORN_D0 * HORN_D2) / HORN_D1;
var HORN_GAIN = 4 * HORN_B0 / HORN_D2;
var DRUM_HZ = HARDWARE_RATE / Math.PI * Math.atan(0.33184814453125 / 1.66815185546875);
var L = {
  pre: 0,
  diffuser1: 1,
  diffuser2: 2,
  diffuser3: 3,
  leftAllpass1: 4,
  leftSegment1: 5,
  leftAllpass2: 6,
  leftSegment2: 7,
  rightAllpass1: 8,
  rightSegment1: 9,
  rightAllpass2: 10,
  rightSegment2: 11
};
var CHARACTERS = [
  {
    inputGain: 0.125,
    inputPole: 0.617919921875,
    diffuser: [
      323,
      238,
      142,
      1
    ],
    left: [
      245,
      826,
      505,
      1694
    ],
    right: [
      266,
      894,
      466,
      1564
    ],
    outLeft: [
      [L.diffuser3, 142],
      [L.leftSegment2, 941],
      [L.rightSegment1, 149],
      [L.rightSegment2, 260]
    ],
    outRight: [
      [L.diffuser3, 142],
      [L.leftSegment2, 282],
      [L.rightSegment1, 496],
      [L.rightSegment2, 868]
    ]
  },
  {
    inputGain: 0.25,
    inputPole: 0.617919921875,
    diffuser: [
      917,
      377,
      110,
      76
    ],
    left: [
      665,
      1913,
      813,
      2339
    ],
    right: [
      742,
      2136,
      781,
      2248
    ],
    outLeft: [
      [L.leftSegment1, 477],
      [L.leftSegment2, 584],
      [L.rightSegment1, 533],
      [L.rightSegment2, 561]
    ],
    outRight: [
      [L.leftSegment1, 1549],
      [L.leftSegment2, 1894],
      [L.rightSegment1, 1729],
      [L.rightSegment2, 1820]
    ]
  },
  {
    inputGain: 0.125,
    inputPole: 0.5489501953125,
    diffuser: [
      523,
      339,
      216,
      1351
    ],
    left: [
      993,
      1536,
      635,
      3338
    ],
    right: [
      1228,
      2948,
      1545,
      1352
    ],
    outLeft: [
      [L.leftSegment1, 1106],
      [L.leftSegment2, 2314],
      [L.rightAllpass2, 777],
      [L.rightSegment2, 1721]
    ],
    outRight: [
      [L.leftAllpass2, 205],
      [L.leftSegment2, 2969],
      [L.rightSegment2, 1403],
      [L.rightSegment2, 983]
    ]
  }
];
var PRE_GAIN$1 = (127 / 128) ** 2;
var ALLPASS = 77 / 128;
var PATTERNS = [
  [
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64,
    64
  ],
  [
    4,
    5,
    7,
    10,
    14,
    19,
    24,
    30,
    37,
    45,
    54,
    64,
    4,
    5,
    7,
    10,
    14,
    19,
    24,
    30,
    37,
    45,
    54,
    64
  ],
  [
    0,
    11,
    23,
    34,
    46,
    58,
    69,
    81,
    93,
    104,
    116,
    127,
    127,
    116,
    104,
    93,
    81,
    69,
    58,
    46,
    34,
    23,
    11,
    0
  ],
  [
    127,
    116,
    104,
    93,
    81,
    69,
    58,
    46,
    34,
    23,
    11,
    0,
    0,
    11,
    23,
    34,
    46,
    58,
    69,
    81,
    93,
    104,
    116,
    127
  ]
].map((gains) => gains.map((g) => g / 128));
var RESOLUTIONS = [
  {
    steps: 2 ** 14,
    offset: 2 ** -10,
    sign: -1
  },
  {
    steps: 1024,
    offset: 2 ** -6,
    sign: -1
  },
  {
    steps: 1024,
    offset: 0.25,
    sign: 1
  }
];
var PRE_GAINS = [
  1,
  2,
  2,
  4,
  4,
  254 / 32
];
var PRE_HZ = HARDWARE_RATE / Math.PI * Math.atan(0.5859375 / 1.4140625);
var PRE_GAIN = 74 / 128 / 0.5859375;
var CLICK = 0.5 / 0.50007103515625;
var OFFSET = Math.fround(1e-8);
var SEED = Math.fround(1e-5);
var WHITE_EIGHTH = Math.fround(0.125 + OFFSET);
var INPUT_GAIN$3 = 2 * (127 / 128) ** 3;
var OUTPUT_GAIN = STAGE_GAIN * 127 / 128 / INPUT_GAIN$3;
var SHAPES = [[
  [
    92,
    0,
    0
  ],
  [
    72,
    23,
    3
  ],
  [
    66,
    19,
    12
  ],
  [
    55,
    26,
    17
  ],
  [
    37,
    37,
    37
  ],
  [
    38,
    75,
    15
  ]
], [
  [
    92,
    0,
    0
  ],
  [
    73,
    22,
    4
  ],
  [
    67,
    18,
    13
  ],
  [
    56,
    25,
    18
  ],
  [
    38,
    36,
    38
  ],
  [
    39,
    74,
    16
  ]
]].map((chain) => chain.map((shape) => shape.map((v) => v / 128)));
var RADIO_HZ = HARDWARE_RATE / 17;
function same(a2, b2, b4) {
  return {
    a: a2,
    b2,
    b4,
    f: 0,
    g: 1,
    d1: 0,
    h: 0,
    d2: 0
  };
}
var BREAKPOINTS = [
  same(0.7890625, 0.2421875, 0.046875),
  [
    0.8203125,
    0.09375,
    0.25,
    0.3359375,
    0.578125,
    6,
    0.015625,
    4
  ],
  [
    0.859375,
    -0.015625,
    0.375,
    0.46875,
    0.4140625,
    12,
    0.0234375,
    7
  ],
  [
    0.921875,
    -0.1015625,
    0.4453125,
    0.5390625,
    0.3125,
    16,
    0.0390625,
    10
  ],
  [
    1.03125,
    -0.1875,
    0.4765625,
    0.6015625,
    0.2265625,
    19,
    0.0546875,
    13
  ],
  [
    1.15625,
    -0.2734375,
    0.4765625,
    0.65625,
    0.15625,
    19,
    0.0703125,
    16
  ],
  [
    1.3125,
    -0.3515625,
    0.4296875,
    0.703125,
    0.1015625,
    21,
    0.0859375,
    19
  ],
  [
    1.46875,
    -0.421875,
    0.34375,
    0.734375,
    0.0625,
    25,
    0.1015625,
    21
  ],
  [
    1.59375,
    -0.4609375,
    0.234375,
    0.7421875,
    0.0390625,
    28,
    0.1171875,
    21
  ],
  [
    1.625,
    -0.4765625,
    0.15625,
    0.734375,
    0.03125,
    29,
    0.1328125,
    19
  ],
  [
    1.625,
    -0.4765625,
    0.1015625,
    0.71875,
    0.0390625,
    27,
    0.1484375,
    16
  ],
  [
    1.59375,
    -0.4609375,
    0.0546875,
    0.6953125,
    0.0390625,
    25,
    0.171875,
    13
  ],
  [
    1.5,
    -0.421875,
    0.03125,
    0.6640625,
    0.046875,
    22,
    0.2109375,
    10
  ],
  [
    1.375,
    -0.3125,
    0.015625,
    0.59375,
    0.0546875,
    18,
    0.28125,
    7
  ],
  [
    1.1875,
    -0.1796875,
    78125e-7,
    0.3125,
    0.0703125,
    13,
    0.546875,
    4
  ],
  same(1, 0, 0)
].map((s) => Array.isArray(s) ? {
  a: s[0],
  b2: s[1],
  b4: s[2],
  f: s[3],
  g: s[4],
  d1: s[5],
  h: s[6],
  d2: s[7]
} : s);
var MANUAL_FADE = 46 / HARDWARE_RATE;
var STAGE_MIX_GAIN = 63.5 / 128;
var INPUT_GAIN$2 = 127 / 128;
var STAGE_DRY = 127 / 128;
var DRIVE_INPUT = 128 / 127;
var DRIVE_OUTPUT = 127 / 128;
var INPUT_GAIN$1 = 127 / 128;
var CHORUS_DRY = 127 / 128;
var INPUT_GAIN = 127 / 128;
var SHIFTER_INPUT = 127 / 128;
var PITCH_GAIN = panLeft(64);
var ROTARY_GAIN = 254 / 128;
var BYPASS_GAIN = 128 / 127;
var CHAIN_GAIN = panLeft(64);
var LINEAR_INPUT = 127 / 128;
var MIN_TIMECENT = -15e3;
var timecentLookupTable = /* @__PURE__ */ new Float32Array(30001);
for (let i = 0; i < timecentLookupTable.length; i++) {
  const timecents = MIN_TIMECENT + i;
  timecentLookupTable[i] = Math.pow(2, timecents / 1200);
}
var MIN_ABS_CENT = -2e4;
var absoluteCentLookupTable = /* @__PURE__ */ new Float32Array(36501);
for (let i = 0; i < absoluteCentLookupTable.length; i++) {
  const absoluteCents = MIN_ABS_CENT + i;
  absoluteCentLookupTable[i] = 440 * Math.pow(2, (absoluteCents - 6900) / 1200);
}
var MIN_CENTIBELS = -16600;
var CENTIBEL_LOOKUP_TABLE = /* @__PURE__ */ new Float32Array(32601);
for (let i = 0; i < CENTIBEL_LOOKUP_TABLE.length; i++) {
  const centibels = MIN_CENTIBELS + i;
  CENTIBEL_LOOKUP_TABLE[i] = Math.pow(10, -centibels / 200);
}
var MatrixDestinations = {
  pitch: 0,
  cutoff: 1,
  amplitude: 2,
  lfo1Rate: 3,
  lfo1Pitch: 4,
  lfo1Filter: 5,
  lfo1Amplitude: 6,
  lfo2Rate: 7,
  lfo2Pitch: 8,
  lfo2Filter: 9,
  lfo2Amplitude: 10
};
var D = MatrixDestinations;
var NEUTRAL = /* @__PURE__ */ new Uint8Array(11);
NEUTRAL[D.pitch] = 64;
NEUTRAL[D.cutoff] = 64;
NEUTRAL[D.amplitude] = 64;
NEUTRAL[D.lfo1Rate] = 64;
NEUTRAL[D.lfo2Rate] = 64;
var RANGE = /* @__PURE__ */ new Float64Array(11);
RANGE[D.cutoff] = 9600;
RANGE[D.amplitude] = 1;
RANGE[D.lfo1Rate] = 10;
RANGE[D.lfo2Rate] = 10;
RANGE[D.lfo1Pitch] = 600;
RANGE[D.lfo2Pitch] = 600;
RANGE[D.lfo1Filter] = 2400;
RANGE[D.lfo2Filter] = 2400;
RANGE[D.lfo1Amplitude] = 1;
RANGE[D.lfo2Amplitude] = 1;
var TWO_PI = Math.PI * 2;
var HALF_PI = Math.PI / 2;
var MIN_PAN = -500;
var MAX_PAN = 500;
var PAN_RESOLUTION = 1e3;
var panTableLeft = /* @__PURE__ */ new Float32Array(1001);
var panTableRight = /* @__PURE__ */ new Float32Array(1001);
for (let pan = MIN_PAN; pan <= MAX_PAN; pan++) {
  const realPan = (pan - MIN_PAN) / PAN_RESOLUTION;
  const tableIndex = pan - MIN_PAN;
  panTableLeft[tableIndex] = Math.cos(HALF_PI * realPan);
  panTableRight[tableIndex] = Math.sin(HALF_PI * realPan);
}
var resonanceGainTable = /* @__PURE__ */ new Float32Array(961);
for (let q = 0; q <= 960; q++) resonanceGainTable[q] = Math.pow(10, -q / 400);
var AWE_NRPN_GENERATOR_MAPPINGS = [
  GeneratorTypes.delayModLFO,
  GeneratorTypes.freqModLFO,
  GeneratorTypes.delayVibLFO,
  GeneratorTypes.freqVibLFO,
  GeneratorTypes.delayModEnv,
  GeneratorTypes.attackModEnv,
  GeneratorTypes.holdModEnv,
  GeneratorTypes.decayModEnv,
  GeneratorTypes.sustainModEnv,
  GeneratorTypes.releaseModEnv,
  GeneratorTypes.delayVolEnv,
  GeneratorTypes.attackVolEnv,
  GeneratorTypes.holdVolEnv,
  GeneratorTypes.decayVolEnv,
  GeneratorTypes.sustainVolEnv,
  GeneratorTypes.releaseVolEnv,
  GeneratorTypes.fineTune,
  GeneratorTypes.modLfoToPitch,
  GeneratorTypes.vibLfoToPitch,
  GeneratorTypes.modEnvToPitch,
  GeneratorTypes.modLfoToVolume,
  GeneratorTypes.initialFilterFc,
  GeneratorTypes.initialFilterQ,
  GeneratorTypes.modLfoToFilterFc,
  GeneratorTypes.modEnvToFilterFc,
  GeneratorTypes.chorusEffectsSend,
  GeneratorTypes.reverbEffectsSend
];
var PORTAMENTO_RATES = new Uint16Array([
  0,
  44640,
  19840,
  12753,
  9920,
  7761,
  6376,
  5578,
  4823,
  4250,
  3880,
  3498,
  3187,
  2976,
  2746,
  2548,
  2383,
  2263,
  2127,
  2008,
  1922,
  1824,
  1734,
  1670,
  1596,
  1528,
  1476,
  1418,
  1364,
  1323,
  1276,
  1232,
  1191,
  1123,
  1063,
  1003,
  955,
  911,
  867,
  831,
  793,
  763,
  735,
  705,
  681,
  659,
  635,
  615,
  595,
  561,
  529,
  501,
  477,
  455,
  433,
  414,
  396,
  380,
  366,
  352,
  340,
  328,
  316,
  306,
  296,
  280,
  264,
  250,
  238,
  226,
  216,
  206,
  198,
  190,
  182,
  176,
  170,
  164,
  158,
  152,
  148,
  140,
  132,
  124,
  118,
  112,
  108,
  102,
  98,
  94,
  90,
  88,
  84,
  82,
  78,
  76,
  74,
  70,
  66,
  62,
  58,
  56,
  54,
  50,
  48,
  46,
  44,
  42,
  40,
  38,
  36,
  34,
  32,
  30,
  28,
  26,
  24,
  22,
  20,
  18,
  16,
  14,
  12,
  10,
  8,
  6,
  4,
  2
]);
var OFFSET_GENERATORS = new Int16Array(GENERATORS_AMOUNT);
var GENERATOR_SUMS = new Float64Array(GENERATORS_AMOUNT);
var DEFAULT_CHANNEL_MIDI_PARAMETERS = {
  pressure: 0,
  pitchWheel: 8192,
  pitchWheelRange: 2,
  modulationDepth: 50,
  rxChannel: 0,
  polyMode: true,
  keyShift: 0,
  fineTune: 0,
  randomPan: false,
  assignMode: 2,
  efxAssign: false,
  eqEnabled: true,
  cc1: 16,
  cc2: 17,
  drumMap: 0,
  velocitySenseDepth: 64,
  velocitySenseOffset: 64,
  dryLevel: 127
};
var DEFAULT_CHANNEL_SYSTEM_PARAMETERS = {
  presetLock: false,
  isMuted: false,
  gain: 1,
  pan: 0,
  keyShift: 0,
  fineTune: 0,
  interpolationType: null,
  nrpnParamLock: null,
  monophonicRetrigger: null
};
var DEFAULT_GLOBAL_SYSTEM_PARAMETERS = {
  effectsEnabled: true,
  eventsEnabled: true,
  voiceCap: 350,
  autoAllocateVoices: false,
  reverbGain: 1,
  gsReverbLock: false,
  xgReverbLock: false,
  chorusGain: 1,
  gsChorusLock: false,
  xgChorusLock: false,
  gsDelayGain: 1,
  gsDelayLock: false,
  gsEqualizerLock: false,
  xgVariationGain: 1,
  xgVariationLock: false,
  gsInsertionLock: false,
  xgInsertionLock: false,
  drumLock: false,
  userDrumLock: false,
  blackMIDIMode: false,
  deviceID: -1,
  pitchBasedKeyShift: false,
  gain: 1,
  pan: 0,
  keyShift: 0,
  fineTune: 0,
  interpolationType: InterpolationTypes.hermite,
  nrpnParamLock: false,
  monophonicRetrigger: false,
  customVibrato: false
};
var CONVEX_ATTACK = /* @__PURE__ */ new Float32Array(1e3);
var convexTable = ModulatorCurve.fromType(ModulatorCurveTypes.convex).tables[0];
for (let i = 0; i < CONVEX_ATTACK.length; i++) CONVEX_ATTACK[i] = convexTable[Math.trunc(i / 1e3 * 16384)];
var MOD_ENV_GENERATORS = {
  delay: GeneratorTypes.delayModEnv,
  attack: GeneratorTypes.attackModEnv,
  hold: GeneratorTypes.holdModEnv,
  decay: GeneratorTypes.decayModEnv,
  sustain: GeneratorTypes.sustainModEnv,
  release: GeneratorTypes.releaseModEnv,
  keyNumToHold: GeneratorTypes.keyNumToModEnvHold,
  keyNumToDecay: GeneratorTypes.keyNumToModEnvDecay
};
var MOD_ENV_2_GENERATORS = {
  delay: GeneratorTypes.delayModEnv2,
  attack: GeneratorTypes.attackModEnv2,
  hold: GeneratorTypes.holdModEnv2,
  decay: GeneratorTypes.decayModEnv2,
  sustain: GeneratorTypes.sustainModEnv2,
  release: GeneratorTypes.releaseModEnv2,
  keyNumToHold: GeneratorTypes.keyNumToModEnv2Hold,
  keyNumToDecay: GeneratorTypes.keyNumToModEnv2Decay
};
var OVERSAMPLING = 256;
function besselI0(x) {
  const q = x * x / 4;
  let sum = 1;
  let term = 1;
  for (let k2 = 1; k2 < 100; k2++) {
    term *= q / (k2 * k2);
    sum += term;
    if (term < sum * 1e-17) break;
  }
  return sum;
}
function buildKernel(halfWidth, bandwidth, beta) {
  const windowNorm = besselI0(beta);
  const kernel = (x) => {
    const w = x / halfWidth;
    if (w <= -1 || w >= 1) return 0;
    const window2 = besselI0(beta * Math.sqrt(1 - w * w)) / windowNorm;
    const u = Math.PI * bandwidth * x;
    return bandwidth * (u === 0 ? 1 : Math.sin(u) / u) * window2;
  };
  const taps = halfWidth * 2;
  const rows = new Float64Array(taps * 257);
  for (let q = 0; q <= OVERSAMPLING; q++) {
    const row = q * taps;
    let sum = 0;
    for (let k2 = 0; k2 < taps; k2++) {
      const v = kernel(k2 + 1 - halfWidth - q / OVERSAMPLING);
      rows[row + k2] = v;
      sum += v;
    }
    for (let k2 = 0; k2 < taps; k2++) rows[row + k2] /= sum;
  }
  const phases = new Float32Array(taps * OVERSAMPLING);
  const phaseDeltas = new Float32Array(taps * OVERSAMPLING);
  for (let i = 0; i < phases.length; i++) {
    phases[i] = rows[i];
    phaseDeltas[i] = rows[i + taps] - rows[i];
  }
  const tableLength = halfWidth * 2 * OVERSAMPLING + 2;
  const table = new Float32Array(tableLength);
  const tableDeltas = new Float32Array(tableLength);
  for (let i = 0; i < tableLength; i++) table[i] = kernel(i / OVERSAMPLING - halfWidth);
  for (let i = 0; i < tableLength - 1; i++) tableDeltas[i] = table[i + 1] - table[i];
  return {
    halfWidth,
    phases,
    phaseDeltas,
    table,
    tableDeltas
  };
}
var KERNEL_FAST = buildKernel(16, 0.92, 9);
var KERNEL_BEST = buildKernel(64, 0.975, 12);
var UNMODULATED_GENERATORS = /* @__PURE__ */ new Set([
  ...PRE_VOICE_GENERATORS,
  GeneratorTypes.overridingRootKey,
  GeneratorTypes.exclusiveClass,
  GeneratorTypes.sampleModes
]);
var DEFAULT_GLOBAL_MIDI_PARAMETERS = {
  volume: 1,
  pan: 0,
  keyShift: 0,
  fineTune: 0,
  system: "gs"
};
var XG_MATRIX_DESTINATIONS = [
  MatrixDestinations.pitch,
  MatrixDestinations.cutoff,
  MatrixDestinations.amplitude,
  MatrixDestinations.lfo1Pitch,
  MatrixDestinations.lfo1Filter,
  MatrixDestinations.lfo1Amplitude
];
var KNOWN_DESTINATIONS = new Set(Object.values(GeneratorTypes));
KNOWN_DESTINATIONS.delete(GeneratorTypes.endOper);
var DEFAULT_GS_EQUALIZER = {
  lowFrequency: 0,
  lowGain: 64,
  highFrequency: 0,
  highGain: 64
};
var GS_EQUALIZER_PARAMETERS = Object.keys(DEFAULT_GS_EQUALIZER);

// node_modules/spessasynth_lib/dist/index.js
var ConsoleColors2 = SpessaSynthCoreUtils.ConsoleColors;
var BasicEventHandler = class {
  constructor() {
    /**
    * The time delay before an event is called, in seconds.
    * Set to 0 to disable it.
    */
    __publicField(this, "timeDelay", 0);
    /**
    * The callbacks for each event type, by their ID.
    */
    __publicField(this, "events", /* @__PURE__ */ new Map());
  }
  /**
  * Adds a new event listener.
  * @param event The event type to listen for.
  * @param id The unique identifier for the event. It can be used to overwrite an existing callback with the same ID.
  * @param callback The callback for the event.
  */
  addEvent(event, id, callback) {
    let callbacks = this.events.get(event);
    if (!callbacks) {
      callbacks = /* @__PURE__ */ new Map();
      this.events.set(event, callbacks);
    }
    callbacks.set(id, callback);
  }
  /**
  * Removes an event listener.
  * @param event The event type to remove a listener from.
  * @param id The unique identifier for the event to remove.
  */
  removeEvent(event, id) {
    this.events.get(event)?.delete(id);
  }
  /**
  * Calls the given event.
  * INTERNAL USE ONLY!
  * @internal
  */
  callEventInternal(name, eventData) {
    const callbacks = this.events.get(name);
    if (!callbacks) return;
    const callAll = () => {
      for (const callback of callbacks.values()) try {
        callback(eventData);
      } catch (error) {
        reportError(error);
      }
    };
    if (this.timeDelay > 0) setTimeout(callAll, this.timeDelay * 1e3);
    else callAll();
  }
};
function fillWithDefaults2(obj, defObj) {
  return {
    ...defObj,
    ...obj
  };
}
function generateReverbImpulse(audioContext, duration = 0.5, decay = 3) {
  const sampleRate = audioContext.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = audioContext.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      data[i] = t < Math.random() ? Math.exp(-decay * t) * (Math.random() - 0.5) * 0.5 : 0;
    }
  }
  return impulse;
}
var LibMIDIChannel = class {
  /**
  * @internal
  * @param channel
  * @param synth
  */
  constructor(channel, synth) {
    /**
    * This channel's number.
    */
    __publicField(this, "channel");
    __publicField(this, "synth");
    __publicField(this, "_systemParameters", { ...DEFAULT_CHANNEL_SYSTEM_PARAMETERS });
    __publicField(this, "lockedMIDIParameters", Object.fromEntries(Object.keys(DEFAULT_CHANNEL_MIDI_PARAMETERS).map((k2) => [k2, false])));
    __publicField(this, "_patch", {
      bankMSB: 0,
      bankLSB: 0,
      program: 0,
      isDrum: false,
      isGMGSDrum: false,
      name: ""
    });
    __publicField(this, "_midiParameters", { ...DEFAULT_CHANNEL_MIDI_PARAMETERS });
    __publicField(this, "_voiceCount", 0);
    this.channel = channel;
    this.synth = synth;
  }
  /**
  * The currently selected MIDI patch of the channel.
  * Note that the exact matching preset may not be available, but this represents exactly what MIDI asks for.
  */
  get patch() {
    return this._patch;
  }
  /**
  * @internal
  * @param patch
  */
  set patch(patch) {
    this._patch = patch;
  }
  /**
  * The {@link ChannelMIDIParameter}s of this channel.
  * These are only editable via MIDI messages.
  */
  get midiParameters() {
    return this._midiParameters;
  }
  /**
  * The {@link ChannelSystemParameter}s of this channel.
  * These are only editable via the API.
  */
  get systemParameters() {
    return this._systemParameters;
  }
  /**
  * The channel's current voice count.
  */
  get voiceCount() {
    return this._voiceCount;
  }
  /**
  * @internal
  * @param value
  */
  set voiceCount(value) {
    this._voiceCount = value;
  }
  /**
  * Locks or unlocks a given {@link ChannelMIDIParameter}.
  * This prevents any changes to it until it's unlocked.
  * @param parameter The channel MIDI parameter to lock.
  * @param isLocked If the parameter should be locked.
  */
  lockMIDIParameter(parameter, isLocked) {
    this.lockedMIDIParameters[parameter] = isLocked;
    this.synth.post({
      type: "lockChannelMIDIParameter",
      channelNumber: this.channel,
      data: {
        parameter,
        isLocked
      }
    });
  }
  /**
  * Sets a {@link ChannelSystemParameter} of the channel.
  * @param parameter The type of the parameter to set.
  * @param value The value to set for the parameter.
  */
  setSystemParameter(parameter, value) {
    this._systemParameters[parameter] = value;
    this.synth.post({
      type: "setChannelSystemParameter",
      channelNumber: this.channel,
      data: {
        parameter,
        value
      }
    });
  }
  /**
  * Causes this MIDI channel to ignore controller messages for the given controller number.
  * @param controller 0-127 MIDI CC number.
  * @param isLocked True if locked, false if unlocked.
  */
  lockController(controller, isLocked) {
    this.synth.post({
      channelNumber: this.channel,
      type: "lockController",
      data: {
        controller,
        isLocked
      }
    });
  }
  /**
  * Toggles drums on this channel.
  * @param isDrum If the channel should be drums.
  */
  setDrums(isDrum) {
    this.synth.post({
      channelNumber: this.channel,
      type: "setDrums",
      data: isDrum
    });
  }
  /**
  * @internal
  * @param parameter
  * @param value
  */
  setMIDIParameter(parameter, value) {
    this._midiParameters[parameter] = value;
  }
  /**
  * @internal
  */
  reset() {
    for (const [key, value] of Object.entries(DEFAULT_CHANNEL_MIDI_PARAMETERS)) if (!this.lockedMIDIParameters[key]) this._midiParameters[key] = value;
  }
};
var DEFAULT_SYNTH_CONFIG = {
  eventsEnabled: true,
  convolverMode: false,
  decodedSampleBudget: Infinity,
  audioNodeCreators: void 0
};
var SoundBankManager = class {
  /**
  * Creates a new instance of the sound bank manager.
  * @internal
  */
  constructor(synth) {
    /**
    * All the sound banks, ordered from the most important to the least.
    * @internal
    */
    __publicField(this, "soundBankList");
    __publicField(this, "synth");
    this.soundBankList = [];
    this.synth = synth;
  }
  /**
  * The IDs of the sound banks in the current order (from the most important to the least).
  * This can be used to set or retrieve the current order.
  * Presets in the first bank override the second bank if they have the same MIDI patch and so on.
  */
  get priorityOrder() {
    return this.soundBankList.map((s) => s.id);
  }
  /**
  * Rearranges the sound banks in a given order.
  * @param newList The order of sound banks, a list of identifiers. The first one overrides the second.
  */
  set priorityOrder(newList) {
    this.awaitResponse().catch(() => void 0);
    this.sendToWorklet("rearrangeSoundBanks", newList);
    const rank = (id) => {
      const index = newList.indexOf(id);
      return index === -1 ? newList.length : index;
    };
    this.soundBankList.sort((a2, b) => rank(a2.id) - rank(b.id));
  }
  /**
  * Adds a new sound bank with a given ID to the list,
  * or replaces an existing one.
  *
  * > **Warning**
  * >
  * > This method detaches the provided `ArrayBuffer` by transferring it to the synthesizer.
  * > It can't be used after passing it to the object!
  *
  * @param soundBankBuffer The new sound bank to add, the binary data of the file.
  * @param id The sound bank's unique identifier. If it already exists, it will be replaced.
  * @param bankOffset The sound bank's bank MSB offset. Default is 0.
  * @throws Error If the sound bank could not be loaded. The {@link LibSynthesizerEvent.soundBankError `soundBankError`} event is also emitted.
  */
  async addSoundBank(soundBankBuffer, id, bankOffset = 0) {
    const responsePromise = this.awaitResponse();
    this.sendToWorklet("addSoundBank", {
      soundBankBuffer,
      bankOffset,
      id
    }, [soundBankBuffer]);
    await responsePromise;
    const found = this.soundBankList.find((s) => s.id === id);
    if (found === void 0) this.soundBankList.push({
      id,
      bankOffset
    });
    else found.bankOffset = bankOffset;
  }
  /**
  * Removes a sound bank with a given ID from the sound bank list.
  *
  * > **Note**
  * >
  * > The last remaining sound bank cannot be removed. The call is ignored with a warning instead.
  * @param id The ID of the sound bank to remove.
  */
  async deleteSoundBank(id) {
    if (this.soundBankList.length < 2) {
      SpessaLog.warn("1 sound bank left. Aborting!");
      return;
    }
    if (this.soundBankList.every((s) => s.id !== id)) {
      SpessaLog.warn(`No sound banks with id of "${id}" found. Aborting!`);
      return;
    }
    const responsePromise = this.awaitResponse();
    this.sendToWorklet("deleteSoundBank", id);
    await responsePromise;
    this.soundBankList = this.soundBankList.filter((s) => s.id !== id);
  }
  awaitResponse() {
    return this.synth.awaitCoreResponse("soundBankManager");
  }
  sendToWorklet(type, data, transferable = []) {
    const msg = {
      type: "soundBankManager",
      channelNumber: -1,
      data: {
        type,
        data
      }
    };
    this.synth.post(msg, transferable);
  }
};
var SynthEventHandler = class extends BasicEventHandler {
};
var DEFAULT_SYNTH_METHOD_OPTIONS = { time: 0 };
var BasicSynthesizer = class {
  /**
  * Creates a new instance of a synthesizer.
  * @param context The audio context.
  * @param workletName The worklet processor name to use.
  * @param synthConfig The configuration for the synthesizer.
  * @param postFunction The internal post function. Leave undefined to use the worklet's `postMessage`.
  * @internal
  */
  constructor(context, workletName, synthConfig, postFunction) {
    /**
    * The synthesizer's sound bank manager.
    * It allows managing the sound bank list.
    */
    __publicField(this, "soundBankManager", new SoundBankManager(this));
    /**
    * The synthesizer's event handler.
    * It allows setting up custom event listeners for the synthesizer.
    */
    __publicField(this, "eventHandler", new SynthEventHandler());
    /**
    * Synthesizer's parent audio context instance.
    */
    __publicField(this, "context");
    /**
    * The synthesizer's (virtual) MIDI channels.
    *
    * > **Note**
    * >
    * > The real channels live in {@link BasicSynthesizerCore}.
    */
    __publicField(this, "midiChannels", []);
    /**
    * The current preset list of the synthesizer,
    * including all sound banks with their offsets set through the {@link SoundBankManager}.
    *
    * > **Tip**
    * >
    * > It is still recommended to use the {@link LibSynthesizerEvent.presetListChange `presetListChange`} event as the data may not be immediately available.
    */
    __publicField(this, "presetList", []);
    /**
    * INTERNAL USE ONLY!
    * @internal
    * All sequencer callbacks
    */
    __publicField(this, "sequencers", new Array());
    /**
    * A promise that gets resolved when the synthesizer gets fully initialized.
    *
    * > **Warning**
    * >
    * > Remember to wait for this promise before playing anything or rendering audio!
    */
    __publicField(this, "isReady");
    /**
    * INTERNAL USE ONLY!
    * @internal
    */
    __publicField(this, "post");
    /**
    * The `AudioNode` that processes the synthesizer's captured reverb tail through a Web Audio `ConvolverNode`.
    *
    * > **Warning**
    * >
    * > This property is only defined when {@link SynthConfig.convolverMode} is enabled.
    */
    __publicField(this, "convolverNode");
    __publicField(this, "worklet");
    /**
    * The `spessasynth_core` system parameters.
    * @internal
    */
    __publicField(this, "_systemParameters", { ...DEFAULT_GLOBAL_SYSTEM_PARAMETERS });
    __publicField(this, "lockedMIDIParameters", Object.fromEntries(Object.keys(DEFAULT_GLOBAL_MIDI_PARAMETERS).map((k2) => [k2, false])));
    /**
    * Pending core responses for each type, in the order they were requested.
    * The core answers requests of the same type in order, so the first waiter always gets the next response.
    * @internal
    */
    __publicField(this, "coreResponseWaiters", /* @__PURE__ */ new Map());
    /**
    * Set once the synthesizer is destroyed.
    * @internal
    */
    __publicField(this, "destroyed", false);
    __publicField(this, "renderingProgressTracker", /* @__PURE__ */ new Map());
    /**
    * The current voice count.
    * @internal
    */
    __publicField(this, "_voiceCount", 0);
    __publicField(this, "_midiParameters", { ...DEFAULT_GLOBAL_MIDI_PARAMETERS });
    SpessaLog.info("%cInitializing SpessaSynth synthesizer...", ConsoleColors2.info);
    this.context = context;
    try {
      const workletConstructor = synthConfig?.audioNodeCreators?.worklet ?? ((context2, name, options) => {
        return new AudioWorkletNode(context2, name, options);
      });
      this.worklet = workletConstructor(context, workletName, {
        outputChannelCount: new Array(18).fill(2),
        numberOfOutputs: 18,
        processorOptions: {
          convolverMode: synthConfig.convolverMode,
          sampleRate: context.sampleRate,
          initialTime: context.currentTime,
          processorConfig: {
            eventsEnabled: synthConfig.eventsEnabled,
            decodedSampleBudget: synthConfig.decodedSampleBudget
          }
        }
      });
    } catch (error) {
      throw new Error("Could not create the AudioWorkletNode. Did you forget to addModule()?", { cause: error });
    }
    if (synthConfig.convolverMode) {
      this.convolverNode = context.createConvolver();
      this.worklet.connect(this.convolverNode, 1);
      this.convolverNode.buffer = generateReverbImpulse(context);
    }
    this.post = postFunction ?? ((data, transfer = []) => {
      this.worklet.port.postMessage(data, transfer);
    });
    this.isReady = this.awaitCoreResponse("sf3Decoder");
    this.worklet.port.onmessage = (e) => this.handleMessages(e.data);
    for (let i = 0; i < 16; i++) this.addNewChannelInternal();
    this._systemParameters.eventsEnabled = synthConfig.eventsEnabled;
  }
  /**
  * The current amount of voices (notes) being synthesized. A real-time value.
  */
  get voiceCount() {
    return this._voiceCount;
  }
  /**
  * The {@link GlobalMIDIParameter}s of the synthesizer.
  * These are only editable via MIDI messages.
  */
  get midiParameters() {
    return this._midiParameters;
  }
  /**
  * The connected `BaseAudioContext`'s time.
  */
  get currentTime() {
    return this.context.currentTime;
  }
  /**
  * The {@link GlobalSystemParameter}s of the synthesizer.
  * These are only editable via the API.
  */
  get systemParameters() {
    return this._systemParameters;
  }
  /**
  * Connects the synthesizer to a given AudioNode.
  * @param destinationNode The node to connect to.
  * @returns The destination node.
  */
  connect(destinationNode) {
    this.worklet.connect(destinationNode, 0);
    this.convolverNode?.connect(destinationNode);
    return destinationNode;
  }
  /**
  * Disconnects the synthesizer from a given AudioNode.
  * @param destinationNode The node to disconnect from.
  * @returns The destination node.
  */
  disconnect(destinationNode) {
    this.worklet.disconnect(destinationNode, 0);
    this.convolverNode?.disconnect(destinationNode);
    return destinationNode;
  }
  /**
  * Properly disposes of the synthesizer along with its audio nodes and the core.
  * All pending operations (such as loading a sound bank) are rejected.
  *
  * > **Warning**
  * >
  * > Remember, you **MUST** call this method after you're done with the synthesizer!
  * > Otherwise it will keep processing and the performance will greatly suffer.
  *
  * > **Note**
  * >
  * > For {@link WorkerSynthesizer}, the `Worker` itself is owned by you.
  * > Terminate it after calling this method if it is no longer needed.
  */
  destroy() {
    if (this.destroyed) return;
    this.post({
      channelNumber: -1,
      type: "destroyWorklet",
      data: null
    });
    this.destroyed = true;
    this.worklet.disconnect();
    this.convolverNode?.disconnect();
    const error = /* @__PURE__ */ new Error("The synthesizer has been destroyed.");
    for (const waiters of this.coreResponseWaiters.values()) for (const waiter of waiters) waiter.reject(error);
    this.coreResponseWaiters.clear();
    this.renderingProgressTracker.clear();
  }
  /**
  * Sets `spessasynth_core`'s log level in the processor.
  * @example
  * ```js
  * // Enable all logs
  * synth.setLogLevel(true, true, true);
  * ```
  *
  * @param enableInfo Enable info (verbose)
  * @param enableWarning Enable warnings (unrecognized messages)
  * @param enableGroup Enable groups (to group a lot of logs)
  */
  setLogLevel(enableInfo, enableWarning, enableGroup) {
    this.post({
      channelNumber: -1,
      type: "setLogLevel",
      data: {
        enableInfo,
        enableWarning,
        enableGroup
      }
    });
  }
  /**
  * Locks or unlocks a given {@link GlobalMIDIParameter}.
  * This prevents any changes to it until it's unlocked.
  * @example
  * ```js
  * // Lock the MIDI system to GS
  * synth.lockMIDIParameter("system", "gs");
  * ```
  *
  * @param parameter The Global MIDI Parameter to lock.
  * @param isLocked If the parameter should be locked.
  */
  lockMIDIParameter(parameter, isLocked) {
    this.post({
      type: "lockGlobalMIDIParameter",
      data: {
        parameter,
        isLocked
      },
      channelNumber: -1
    });
    this.lockedMIDIParameters[parameter] = isLocked;
  }
  /**
  * Sets a {@link GlobalSystemParameter} to a given value.
  * @example
  * ```js
  * // Set the master gain to 200%
  * synth.setSystemParameter("gain", 2);
  * ```
  *
  * @param parameter The parameter to set.
  * @param value The value to set.
  */
  setSystemParameter(parameter, value) {
    this._systemParameters[parameter] = value;
    this.post({
      type: "setGlobalSystemParameter",
      channelNumber: -1,
      data: {
        parameter,
        value
      }
    });
  }
  /**
  * Gets the current {@link SynthesizerSnapshot} of the synthesizer.
  */
  async getSnapshot() {
    const responsePromise = this.awaitCoreResponse("synthesizerSnapshot");
    this.post({
      type: "requestSynthesizerSnapshot",
      data: null,
      channelNumber: -1
    });
    return await responsePromise;
  }
  /**
  * Adds a new channel to the synthesizer.
  * The channel appears in {@link BasicSynthesizer.midiChannels} once the core confirms it with a
  * {@link LibSynthesizerEvent.channelAdded `channelAdded`} event.
  */
  addNewChannel() {
    this.post({
      channelNumber: -1,
      type: "addNewChannel",
      data: null
    });
  }
  /**
  * Connects a given channel output to the given audio node.
  * Note that this output is only meant for visualization and may be silent when an insertion effect for this channel is enabled.
  * @example
  * ```js
  * // Create an analyzer for channel 1
  * const analyzer = context.createAnalyser();
  * synth.connectChannel(analyzer, 0);
  * ```
  *
  * @param targetNode The node to connect to.
  * @param channelNumber The channel number to connect to, will be rolled over if value is greater than 15.
  * @returns The target node.
  */
  connectChannel(targetNode, channelNumber) {
    this.worklet.connect(targetNode, channelNumber % 16 + 2);
    return targetNode;
  }
  /**
  * Disconnects a given channel output from the given audio node.
  * @example
  * ```js
  * // Disconnect the analyzer from earlier
  * synth.disconnectChannel(analyzer, 0);
  * ```
  *
  * @param targetNode The node to disconnect from.
  * @param channelNumber The channel number to disconnect, will be rolled over if value is greater than 15.
  */
  disconnectChannel(targetNode, channelNumber) {
    this.worklet.disconnect(targetNode, channelNumber % 16 + 2);
  }
  /**
  * Sends a raw MIDI message to the synthesizer.
  * @example
  * ```js
  * // Send a MIDI note on message for channel 2 with note 61 (C#) and velocity 120
  * synth.sendMessage([0x92, 0x3d, 0x78]);
  * ```
  *
  * @param message  The MIDI message to process.
  * @param channelOffset Adds to the channel number of the message. It defaults to 0.
  * @param eventOptions Additional options for this command.
  */
  sendMessage(message, channelOffset = 0, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.post({
      type: "midiMessage",
      channelNumber: -1,
      data: {
        messageData: new Uint8Array(message),
        channelOffset,
        options: fillWithDefaults2(eventOptions, DEFAULT_SYNTH_METHOD_OPTIONS)
      }
    });
  }
  /**
  * Starts playing a note.
  *
  * > **Note**
  * >
  * > A velocity of 0 is treated like a Note Off message.
  * @example
  * ```js
  * // Start the note 64 (E) on channel 0 with velocity of 120
  * synth.noteOn(0, 64, 120);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param midiNote The MIDI note number to play. Ranges from 0 to 127.
  * @param velocity Controls how loud the note is. Ranges from 0 to 127, where 127 is the loudest and 1 is the quietest.
  * @param eventOptions Additional options for this command.
  */
  noteOn(channel, midiNote, velocity, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.noteOn, channel, [midiNote % 128, velocity % 128], eventOptions);
  }
  /**
  * Stops playing a note.
  * @example
  * ```js
  * // Stop the note 77 (F) on channel 15
  * synth.noteOff(15, 77);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param midiNote The MIDI note number to stop. Ranges from 0 to 127.
  * @param eventOptions Additional options for this command.
  */
  noteOff(channel, midiNote, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.noteOff, channel, [midiNote % 128], eventOptions);
  }
  /**
  * Stop all notes. Equivalent of MIDI "panic".
  * @param force If the notes should immediately be stopped, defaults to false.
  */
  stopAll(force = false) {
    this.post({
      channelNumber: -1,
      type: "stopAll",
      data: force ? 1 : 0
    });
  }
  /**
  * Set a given MIDI controller to a given value.
  *
  * > **Tip**
  * >
  * > Refer to [this table](https://spessasus.github.io/spessasynth_core/extra/midi-implementation#default-supported-controllers)
  * > for the list of controllers supported by default.
  * @example
  * ```js
  * // Set controller 10 (Channel Pan) on channel 2 to 127 (hard right)
  * synth.controllerChange(2, 10, 127);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param controller The MIDI CC number of the controller to change.
  * @param value The value to set the given controller to. Ranges from 0 to 127.
  * @param eventOptions Additional options for this command.
  */
  controllerChange(channel, controller, value, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    if (controller > 127 || controller < 0) throw new Error(`Invalid controller number: ${controller}`);
    this.sendChannelMessage(MIDIMessageTypes.controllerChange, channel, [Math.floor(controller), Math.floor(value) % 128], eventOptions);
  }
  /**
  * Fully resets the synthesizer to GS mode.
  */
  reset() {
    this.post({
      channelNumber: -1,
      type: "ccReset",
      data: null
    });
  }
  /**
  * Apply pressure to the given channel. It usually controls the vibrato amount.
  * @example
  * ```js
  * // Set channel 1 pressure to 64 (middle)
  * synth.channelPressure(1, 64);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param pressure The pressure to apply. Ranges from 0 to 127. 0 means no pressure, 127 means max.
  * @param eventOptions Additional options for this command.
  */
  channelPressure(channel, pressure, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.channelPressure, channel, [pressure % 128], eventOptions);
  }
  /**
  * Apply pressure to the given note on a given channel.
  * It may be bound to specific parameters with system exclusive messages to allow for
  * extra controls, such as per-note pitch wheel.
  * @example
  * ```js
  * // Set channel 11 pressure on note 60 (C) to 127 (max)
  * synth.polyPressure(11, 60, 127);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param midiNote The MIDI note number to apply pressure to. Ranges from 0 to 127.
  * @param pressure The pressure to apply. Ranges from 0 to 127.
  * @param eventOptions Additional options for this command.
  */
  polyPressure(channel, midiNote, pressure, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.polyPressure, channel, [midiNote % 128, pressure % 128], eventOptions);
  }
  /**
  * Change the channel's pitch, including the currently playing notes.
  * @example
  * ```js
  * // Set pitch bend on channel 1 to middle (no change)
  * synth.pitchWheel(1, 8192);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param value The 14-bit pitch value. Ranges from 0 to 16383 where 8192 is no pitch change.
  * @param eventOptions Additional options for this command.
  */
  pitchWheel(channel, value, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.pitchWheel, channel, [value & 127, value >> 7 & 127], eventOptions);
  }
  /**
  * Change the channel's pitch bend range in semitones.
  * It uses Registered Parameter Number controllers internally.
  *
  * > **Tip**
  * >
  * > The pitch bend range can be decimal, for example, 0.5 means +- half a semitone.
  * > The fractional part is sent through the Data Entry LSB with a precision of 1/128 of a semitone.
  *
  * @example
  * ```js
  * // Set the pitch bend range on channel 0 to +-12 semitones (one octave)
  * synth.pitchWheelRange(0, 12);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param range The bend range in semitones.
  * @param eventOptions Additional options for this command.
  */
  pitchWheelRange(channel, range, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.controllerChange(channel, MIDIControllers.registeredParameterMSB, 0, eventOptions);
    this.controllerChange(channel, MIDIControllers.registeredParameterLSB, 0, eventOptions);
    const semitones = Math.floor(range);
    this.controllerChange(channel, MIDIControllers.dataEntryMSB, semitones, eventOptions);
    this.controllerChange(channel, MIDIControllers.dataEntryLSB, Math.round((range - semitones) * 128), eventOptions);
    this.controllerChange(channel, MIDIControllers.registeredParameterMSB, 127, eventOptions);
    this.controllerChange(channel, MIDIControllers.registeredParameterLSB, 127, eventOptions);
    this.controllerChange(channel, MIDIControllers.dataEntryMSB, 0, eventOptions);
  }
  /**
  * Changes the program for the given channel.
  * @example
  * ```js
  * // Change the program on channel 0 to 16 (drawbar organ)
  * synth.programChange(0, 16);
  * ```
  *
  * @param channel The MIDI channel to use. It usually ranges from 0 to 15, but it depends on the channel count.
  * @param programNumber The MIDI program number to use. Ranges from 0 to 127.
  * @param eventOptions Additional options for this command.
  */
  programChange(channel, programNumber, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendChannelMessage(MIDIMessageTypes.programChange, channel, [programNumber % 128], eventOptions);
  }
  /**
  * Sends a MIDI Sysex message to the synthesizer.
  *
  * > **Tip**
  * >
  * > Refer to the
  * > [MIDI Implementation](https://spessasus.github.io/spessasynth_core/extra/midi-implementation/#system-exclusives)
  * > for the list of supported System Exclusives.
  *
  * @example
  * ```js
  * // Send a GS DT1 Use Drums On Channel 10 (turn channel 10 into a drum channel)
  * synth.systemExclusive([
  *     0x41, 0x10, 0x42, 0x12, 0x40, 0x1a, 0x15, 0x01, 0x10, 0xf7
  * ]);
  *
  * // Send the same message with a channel offset of 10 (turn channel 20 into a drum channel)
  * synth.systemExclusive(
  *     [0x41, 0x10, 0x42, 0x12, 0x40, 0x1a, 0x15, 0x01, 0x10, 0xf7],
  *     10
  * );
  * ```
  *
  * @param messageData The message's data, excluding the F0 byte, but including the F7 at the end.
  * @param channelOffset The channel offset for the message as they usually can only address the first 16 channels.
  *   For example, to send a system exclusive on channel 16 (0-based),
  *   send a system exclusive for channel 0 and specify the channel offset to be 16.
  * @param eventOptions Additional options for this command.
  */
  systemExclusive(messageData, channelOffset = 0, eventOptions = DEFAULT_SYNTH_METHOD_OPTIONS) {
    this.sendMessage([MIDIMessageTypes.systemExclusive, ...messageData], channelOffset, eventOptions);
  }
  /**
  * Tunes individual MIDI key numbers on a given program using the MIDI Tuning Standard.
  * Think of it as a pitch wheel but for individual notes.
  *
  * > **Warning**
  * >
  * > This tuning is not applied per channel, but per MIDI program number.
  *
  * @param program The MIDI program to tune. Ranges from 0 to 127.
  * @param tunings An array of tunings, each containing two properties:
  * - `sourceKey` - The MIDI note number to tune.
  * - `targetPitch` - The MIDI note number of the target pitch.
  *   Fractional values are allowed, for example, 60.5 is C plus 50 cents.
  *   A `targetPitch` of `-1` restores the default tuning.
  */
  tuneKeys(program, tunings) {
    if (tunings.length > 127) throw new Error("Too many tunings. Maximum allowed is 127.");
    const systemExclusive = [
      127,
      16,
      8,
      2,
      program,
      tunings.length
    ];
    for (const tuning of tunings) {
      systemExclusive.push(tuning.sourceKey);
      if (tuning.targetPitch === -1) systemExclusive.push(127, 127, 127);
      else {
        const midiNote = Math.floor(tuning.targetPitch);
        const fraction2 = Math.min(16383, Math.round((tuning.targetPitch - midiNote) * 16384));
        systemExclusive.push(midiNote, fraction2 >> 7 & 127, fraction2 & 127);
      }
    }
    systemExclusive.push(247);
    this.systemExclusive(systemExclusive);
  }
  /**
  * Yes please!
  *
  * Cranks the reverb up to the max and returns a string that says: `That's the spirit!`
  */
  reverbateEverythingBecauseWhyNot() {
    for (let i = 0; i < this.midiChannels.length; i++) {
      this.controllerChange(i, MIDIControllers.reverbDepth, 127);
      this.midiChannels[i].lockController(MIDIControllers.reverbDepth, true);
    }
    return "That's the spirit!";
  }
  /**
  * INTERNAL USE ONLY!
  * Registers a promise that resolves with the next core
  * response of the given type, or rejects if the core reports that the operation failed.
  *
  * !! Call this before posting the request to avoid missing the response. !!
  * Every request of this type must get exactly one response, otherwise the waiters get out of order!
  * @param type INTERNAL USE ONLY!
  * @internal
  */
  awaitCoreResponse(type) {
    return new Promise((resolve, reject) => {
      if (this.destroyed) {
        reject(/* @__PURE__ */ new Error("The synthesizer has been destroyed."));
        return;
      }
      let waiters = this.coreResponseWaiters.get(type);
      if (!waiters) {
        waiters = [];
        this.coreResponseWaiters.set(type, waiters);
      }
      waiters.push({
        resolve,
        reject
      });
    });
  }
  /**
  * INTERNAL USE ONLY!
  * @param callback the sequencer callback
  * @internal
  */
  assignNewSequencer(callback) {
    this.post({
      channelNumber: -1,
      type: "requestNewSequencer",
      data: null
    });
    this.sequencers.push(callback);
    return this.sequencers.length - 1;
  }
  /**
  * INTERNAL USE ONLY!
  * Runs the given task with progress reporting for the given type.
  * Assigns the tracker before running and always revokes it afterward.
  * @param type INTERNAL USE ONLY!
  * @param progressFunction INTERNAL USE ONLY!
  * @param task INTERNAL USE ONLY!
  * @internal
  */
  async withProgress(type, progressFunction, task) {
    if (this.renderingProgressTracker.has(type)) throw new Error(`Something is already being tracked for: ${type}!`);
    this.renderingProgressTracker.set(type, progressFunction);
    try {
      return await task();
    } finally {
      this.renderingProgressTracker.delete(type);
    }
  }
  /**
  * Handles the messages received from the core.
  * @internal
  */
  handleMessages(messages) {
    for (const m of messages) try {
      switch (m.type) {
        case "eventCall":
          this.receiveEventCallback(m.data);
          if (this._systemParameters.eventsEnabled) this.eventHandler.callEventInternal(m.data.type, m.data.data);
          break;
        case "sequencerReturn":
          this.sequencers[m.data.id]?.(m.data);
          break;
        case "voiceCountChange": {
          let total = 0;
          for (let i = 0; i < m.data.length; i++) {
            this.midiChannels[i].voiceCount = m.data[i];
            total += m.data[i];
          }
          this._voiceCount = total;
          break;
        }
        case "isFullyInitialized":
          this.coreResponseWaiters.get(m.data.type)?.shift()?.resolve(m.data.data);
          break;
        case "coreResponseError":
          this.coreResponseWaiters.get(m.data.type)?.shift()?.reject(m.data.error);
          break;
        case "soundBankError":
          SpessaLog.warn(m.data);
          this.eventHandler.callEventInternal("soundBankError", m.data);
          break;
        case "renderingProgress":
          this.renderingProgressTracker.get(m.data.type)?.(m.data.data);
      }
    } catch (error) {
      reportError(error);
    }
  }
  addNewChannelInternal() {
    this.midiChannels.push(new LibMIDIChannel(this.midiChannels.length, this));
  }
  /**
  * Sends a channel voice message.
  * @param statusByte The status byte without the channel.
  * @param channel The channel number, which may be above 15.
  * @param data The data bytes.
  * @param eventOptions Additional options for this command.
  */
  sendChannelMessage(statusByte, channel, data, eventOptions) {
    const ch = channel % 16;
    this.sendMessage([statusByte | ch, ...data], channel - ch, eventOptions);
  }
  /**
  * Handles the received event from core.
  * @param event The event received from the core.
  */
  receiveEventCallback(event) {
    switch (event.type) {
      case "channelAdded":
        this.addNewChannelInternal();
        break;
      case "presetListChange":
        this.presetList = [...event.data];
        break;
      case "globalParamChange": {
        const { parameter, value } = event.data;
        this._midiParameters[parameter] = value;
        break;
      }
      case "channelParamChange": {
        const { channel, parameter, value } = event.data;
        this.midiChannels[channel].setMIDIParameter(parameter, value);
        break;
      }
      case "programChange":
        this.midiChannels[event.data.channel].patch = { ...event.data };
        break;
      case "reset":
        for (const c of this.midiChannels) c.reset();
        for (const [key, value] of Object.entries(DEFAULT_GLOBAL_MIDI_PARAMETERS)) if (!this.lockedMIDIParameters[key]) this._midiParameters[key] = value;
    }
  }
};
var VOICE_COUNT_SYNC_INTERVAL = 1 / 30;
var DEFAULT_BANK_WRITE_OPTIONS = {
  trim: true,
  bankID: "",
  writeEmbeddedSoundBank: true,
  sequencerID: 0
};
var DEFAULT_SF2_WRITE_OPTIONS2 = {
  ...DEFAULT_BANK_WRITE_OPTIONS,
  writeDefaultModulators: true,
  writeExtendedLimits: true,
  compressionAction: "keep",
  compressionQuality: 1,
  software: "SpessaSynth"
};
var DEFAULT_RMIDI_WRITE_OPTIONS = {
  applySnapshot: false,
  bankOffset: 0,
  correctBankOffset: true,
  metadata: {},
  format: "sf2",
  ...DEFAULT_SF2_WRITE_OPTIONS2
};
var DEFAULT_SFE_WRITE_OPTIONS2 = {
  ...DEFAULT_BANK_WRITE_OPTIONS,
  rf64: false,
  software: "SpessaSynth",
  compressionAction: "keep",
  compressionQuality: 1
};
var DEFAULT_DLS_WRITE_OPTIONS = {
  ...DEFAULT_BANK_WRITE_OPTIONS,
  software: "SpessaSynth"
};
var WORKLET_PROCESSOR_NAME = "spessasynth-worklet-processor";
var WorkletSynthesizer = class extends BasicSynthesizer {
  /**
  * Creates a new instance of an AudioWorklet-based synthesizer.
  *
  * > **Warning**
  * >
  * > Avoid using multiple synthesizer instances.
  * > The {@link SoundBankManager} and one instance should be sufficient, especially when using more than 16 channels.
  * > See [this comment for more info](https://github.com/spessasus/SpessaSynth/issues/74#issuecomment-2452600985).
  *
  * @param context The audio context.
  * @param config Optional configuration for the synthesizer.
  */
  constructor(context, config = DEFAULT_SYNTH_CONFIG) {
    super(context, WORKLET_PROCESSOR_NAME, fillWithDefaults2(config, DEFAULT_SYNTH_CONFIG));
  }
  /**
  * Starts an offline audio render.
  *
  * > **Warning**
  * >
  * > Call this method immediately after you've set up the synthesizer.
  * > Do NOT call any other methods after initializing before this one.
  * > Chromium seems to ignore worklet messages for `OfflineAudioContext`.
  *
  * @param config The configuration to use for rendering.
  */
  async startOfflineRender(config) {
    if (config.snapshot?.convolverImpulseResponse) {
      if (!this.convolverNode) throw new Error("Snapshot has impulse response provided but convolverMode is disabled!");
      this.convolverNode.buffer = config.snapshot.convolverImpulseResponse;
    }
    const configToSend = {
      ...config,
      snapshot: this.stripConvolverFromSnapshot(config.snapshot)
    };
    const responsePromise = this.awaitCoreResponse("startOfflineRender");
    this.post({
      type: "startOfflineRender",
      data: configToSend,
      channelNumber: -1
    }, config.soundBankList.map((b) => b.soundBankBuffer));
    await responsePromise;
  }
  /**
  * Returns a `ChannelMergerNode` with all 16 channel outputs merged into a single one, with multiple channels, layered as follows:
  *
  * - Channel1L, Channel1R
  * - ...
  * - Channel16L, Channel16R
  *
  * This is intended for offline audio rendering via `OfflineAudioContext` to allow extraction of separate channels.
  *
  * > **Note**
  * >
  * > The main output is not included in the merged output,
  * > as Web Audio caps the number of channels at 32 (16 stereo pairs).
  *
  * > **Warning**
  * >
  * > Make sure the `OfflineAudioContext` is created with 32 channels, otherwise the channels will be downmixed.
  *
  * > **Tip**
  * >
  * > An example demonstrating this [can be found here](../../../docs/getting-started/render-split-example.md).
  */
  getMergedOutput() {
    const merger = this.context.createChannelMerger(32);
    for (let i = 0; i < 16; i++) {
      const splitter = this.context.createChannelSplitter(2);
      const output = i + 2;
      this.worklet.connect(splitter, output);
      splitter.connect(merger, 0, i * 2);
      splitter.connect(merger, 1, i * 2 + 1);
    }
    return merger;
  }
  stripConvolverFromSnapshot(snapshot) {
    if (!snapshot) return void 0;
    const snapshotCopy = { ...snapshot };
    delete snapshotCopy.convolverImpulseResponse;
    return snapshotCopy;
  }
};

// dist/backend.js
var SpessaSynthBrowserBackend = class {
  constructor(context, options) {
    this.context = context;
    this.synth = null;
    this.outputNodes = /* @__PURE__ */ new Set();
    this.options = {
      workletUrl: options.workletUrl,
      soundBankId: options.soundBankId ?? "m-sharing-soundfont",
      maxVoices: options.maxVoices ?? 64
    };
  }
  async loadSoundFont(bytes) {
    if (bytes.byteLength === 0)
      throw new Error("SOUNDFONT_EMPTY");
    this.unload();
    await this.context.audioWorklet.addModule(this.options.workletUrl);
    const synth = new WorkletSynthesizer(this.context);
    try {
      await synth.isReady;
      synth.connect(this.context.destination);
      for (const node of this.outputNodes)
        synth.connect(node);
      synth.setSystemParameter("voiceCap", this.options.maxVoices);
      await synth.soundBankManager.addSoundBank(bytes, this.options.soundBankId);
      this.synth = synth;
    } catch (error) {
      synth.destroy();
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`SOUNDFONT_BACKEND_LOAD_FAILED: ${detail}`);
    }
  }
  schedule(event) {
    const synth = this.synth;
    if (synth === null)
      throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
    const time = synth.currentTime + event.timeSeconds;
    const options = { time };
    if (event.type === "controller-change") {
      synth.controllerChange(event.channel, event.controller ?? 0, event.value ?? 0, options);
      return;
    }
    if (event.type === "pitch-bend") {
      const bend = Math.max(-1, Math.min(1, event.value ?? 0));
      synth.pitchWheel(event.channel, Math.round(8192 + bend * 8191), options);
      return;
    }
    if (event.type === "note-on") {
      if (event.volume !== void 0) {
        synth.controllerChange(event.channel, 7, Math.round(Math.max(0, Math.min(1, event.volume)) * 127), options);
      }
      if (event.pan !== void 0) {
        synth.controllerChange(event.channel, 10, Math.round((Math.max(-1, Math.min(1, event.pan)) + 1) * 63.5), options);
      }
      if (event.bank !== void 0) {
        synth.controllerChange(event.channel, 0, event.bank >> 7 & 127, options);
        synth.controllerChange(event.channel, 32, event.bank & 127, options);
      }
      synth.programChange(event.channel, event.program, options);
      synth.noteOn(event.channel, event.midiNote, Math.round(event.velocity * 127), options);
    } else {
      synth.noteOff(event.channel, event.midiNote, options);
    }
  }
  stop() {
    this.synth?.stopAll(true);
  }
  connectOutput(node) {
    if (this.outputNodes.has(node))
      return;
    this.outputNodes.add(node);
    this.synth?.connect(node);
  }
  unload() {
    this.synth?.destroy();
    this.synth = null;
    this.outputNodes.clear();
  }
  listPresets() {
    return (this.synth?.presetList ?? []).map((preset) => ({
      name: preset.name,
      program: preset.program,
      bankMSB: preset.bankMSB,
      bankLSB: preset.bankLSB,
      isDrum: preset.isDrum
    }));
  }
  get loaded() {
    return this.synth !== null;
  }
};
var DeterministicToneBackend = class {
  constructor(polyphonyLimit = 64) {
    this.polyphonyLimit = polyphonyLimit;
    this.loaded = false;
    this.scheduled = [];
    this.activeNotes = /* @__PURE__ */ new Set();
  }
  async loadSoundFont(bytes) {
    if (bytes.byteLength === 0)
      throw new Error("SOUNDFONT_EMPTY");
    this.loaded = true;
    this.scheduled.length = 0;
    this.activeNotes.clear();
  }
  schedule(event) {
    if (!this.loaded)
      throw new Error("SOUNDFONT_BACKEND_NOT_LOADED");
    if (event.type === "controller-change" || event.type === "pitch-bend") {
      this.scheduled.push(event);
      return;
    }
    const key = `${event.channel}:${event.midiNote}`;
    if (event.type === "note-on") {
      if (!this.activeNotes.has(key) && this.activeNotes.size >= this.polyphonyLimit) {
        throw new Error("SYNTH_POLYPHONY_LIMIT");
      }
      this.activeNotes.add(key);
    } else {
      this.activeNotes.delete(key);
    }
    this.scheduled.push(event);
  }
  stop() {
    this.activeNotes.clear();
  }
  unload() {
    this.stop();
    this.scheduled.length = 0;
    this.loaded = false;
  }
  renderTone(options = {}) {
    const sampleRate = options.sampleRate ?? 8e3;
    const durationSeconds = options.durationSeconds ?? 0.25;
    const presetProgram = options.program ?? 0;
    const frequencyHz = options.frequencyHz ?? 220 + presetProgram;
    const sampleCount = Math.floor(sampleRate * durationSeconds);
    const samples = [];
    for (let index = 0; index < sampleCount; index += 1) {
      const envelope = Math.min(1, index / Math.max(1, sampleRate * 0.01)) * Math.min(1, (sampleCount - index) / Math.max(1, sampleRate * 0.03));
      samples.push(Math.round(Math.sin(2 * Math.PI * frequencyHz * index / sampleRate) * envelope * 0.5 * 32767));
    }
    return { sampleRate, samples, presetProgram };
  }
  get scheduledEvents() {
    return this.scheduled;
  }
  get isLoaded() {
    return this.loaded;
  }
};

// dist/index.js
var SOUND_ENGINE_VERSION = "0.1.0";
var R2_PUBLIC_BASE = "https://pub-0b3068d26b824f80ad0e157d133e1f6c.r2.dev";
var SOUND_ENGINE_MANIFEST_URL = `${R2_PUBLIC_BASE}/SoundEngine/manifest.json`;
var SOUND_FONT_MODELS = {
  "muse-score-general": {
    id: "muse-score-general",
    displayName: "MuseScore General SF2",
    format: "sf2",
    objectKey: "SoundEngine/Model 1/MuseScore_General.sf2",
    bytes: 215614036,
    sha256: "ee51d2c4b1525e70f19a45909c4fd7a2e26d91d115fa89dbf5a6bc413d8b9bf3",
    source: "https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf2",
    contentType: "audio/x-soundfont"
  },
  "fluid-r3-gm": {
    id: "fluid-r3-gm",
    displayName: "FluidR3 GM",
    format: "sf2",
    objectKey: "SoundEngine/Model 2/FluidR3_GM.sf2",
    bytes: 148398306,
    sha256: "74594e8f4250680adf590507a306655a299935343583256f3b722c48a1bc1cb0",
    source: "https://github.com/pianobooster/fluid-soundfont/releases/tag/v3.1",
    contentType: "audio/x-soundfont"
  },
  "ms-basic": {
    id: "ms-basic",
    displayName: "MuseScore MS Basic",
    format: "sf3",
    objectKey: "SoundEngine/Model 3/MS Basic.sf3",
    bytes: 51278610,
    sha256: "5ea2375e8bd7d8e71def1036978c1621e85b66934169b6a2744b27b9b3c2d99c",
    source: "https://github.com/musescore/MuseScore/tree/deprecated_master/share/sound",
    contentType: "audio/x-soundfont"
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requiredString(value, field) {
  if (typeof value !== "string" || value.length === 0)
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: ${field} must be a non-empty string`);
  return value;
}
function requiredPositiveInteger(value, field) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: ${field} must be a positive integer`);
  }
  return value;
}
function parseSoundFontModel(value, index) {
  if (!isRecord(value))
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}] must be an object`);
  const id = requiredString(value.id, `models[${index}].id`);
  const format = value.format;
  if (format !== "sf2" && format !== "sf3")
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].format must be sf2 or sf3`);
  const objectKey = requiredString(value.objectKey, `models[${index}].objectKey`);
  if (objectKey.startsWith("/") || objectKey.split("/").some((part) => part === ".." || part === "")) {
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].objectKey must be a relative R2 key`);
  }
  const sha256 = requiredString(value.sha256, `models[${index}].sha256`);
  if (!/^[0-9a-f]{64}$/i.test(sha256))
    throw new Error(`SOUNDFONT_MANIFEST_INVALID: models[${index}].sha256 must be 64 hex characters`);
  const contentType = value.contentType === void 0 ? void 0 : requiredString(value.contentType, `models[${index}].contentType`);
  return {
    id,
    displayName: requiredString(value.displayName, `models[${index}].displayName`),
    format,
    objectKey,
    bytes: requiredPositiveInteger(value.bytes, `models[${index}].bytes`),
    sha256: sha256.toLowerCase(),
    source: requiredString(value.source, `models[${index}].source`),
    ...contentType === void 0 ? {} : { contentType }
  };
}
function parseSoundFontManifest(value) {
  if (!isRecord(value))
    throw new Error("SOUNDFONT_MANIFEST_INVALID: manifest must be an object");
  if (value.version !== 1)
    throw new Error("SOUNDFONT_MANIFEST_INVALID: version must be 1");
  const rawModels = Array.isArray(value.models) ? value.models : isRecord(value.models) ? Object.values(value.models) : null;
  if (rawModels === null)
    throw new Error("SOUNDFONT_MANIFEST_INVALID: models must be an array or object");
  const models = rawModels.map((model, index) => parseSoundFontModel(model, index));
  const ids = /* @__PURE__ */ new Set();
  for (const model of models) {
    if (ids.has(model.id))
      throw new Error(`SOUNDFONT_MANIFEST_INVALID: duplicate model id ${model.id}`);
    ids.add(model.id);
  }
  return { version: 1, models };
}
function soundFontModelsFromManifest(manifest) {
  return Object.fromEntries(manifest.models.map((model) => [model.id, model]));
}
async function loadSoundFontManifest(url = SOUND_ENGINE_MANIFEST_URL, fetchImpl) {
  const request = fetchImpl ?? ((...args) => fetch(...args));
  const response = await request(url);
  if (!response.ok)
    throw new Error(`SOUNDFONT_MANIFEST_FETCH_FAILED: ${response.status} ${response.statusText}`);
  return parseSoundFontManifest(await response.json());
}
function soundFontUrl(model, models = SOUND_FONT_MODELS, baseUrl = R2_PUBLIC_BASE) {
  const entry = models[model];
  if (entry === void 0)
    throw new Error(`SOUNDFONT_MODEL_UNKNOWN: ${model}`);
  return `${baseUrl.replace(/\/+$/, "")}/${entry.objectKey.split("/").map(encodeURIComponent).join("/")}`;
}
function soundFontAssetUrl(model, baseUrl) {
  return `${baseUrl.replace(/\/+$/, "")}/api/sound-engine/asset/${encodeURIComponent(model)}`;
}
var R2SoundFontLoader = class {
  constructor(fetchImpl, models = SOUND_FONT_MODELS, urlFor) {
    this.fetchImpl = fetchImpl ?? ((...args) => fetch(...args));
    this.models = models;
    this.urlFor = urlFor ?? ((model) => soundFontUrl(model, models));
  }
  async load(model, signal) {
    const entry = this.models[model];
    if (entry === void 0)
      throw new Error(`SOUNDFONT_MODEL_UNKNOWN: ${model}`);
    const init = signal === void 0 ? {} : { signal };
    const response = await this.fetchImpl(this.urlFor(model), init);
    if (!response.ok)
      throw new Error(`SOUNDFONT_FETCH_FAILED: ${response.status} ${response.statusText}`);
    const expected = entry.bytes;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== expected)
      throw new Error(`SOUNDFONT_SIZE_MISMATCH: expected ${expected}, received ${bytes.byteLength}`);
    return bytes;
  }
};
var DEFAULT_TEMPO_BPM = 120;
var DEFAULT_VELOCITY2 = 0.8;
var ARPEGGIO_STEP_SECONDS = 0.04;
var MAX_TREMOLO_ATTACKS = 128;
var PROGRAM_BY_NAME = [
  ["piano", 0],
  ["electric piano", 4],
  ["harpsichord", 6],
  ["organ", 16],
  ["distortion guitar", 30],
  ["overdriven guitar", 29],
  ["guitar harmonics", 31],
  ["muted guitar", 28],
  ["electric guitar", 27],
  ["acoustic guitar", 24],
  ["guitar", 24],
  ["bass", 32],
  ["violin", 40],
  ["viola", 41],
  ["cello", 42],
  ["contrabass", 43],
  ["strings", 48],
  ["choir", 52],
  ["voice", 53],
  ["trumpet", 56],
  ["trombone", 57],
  ["tuba", 58],
  ["horn", 60],
  ["sax", 65],
  ["oboe", 68],
  ["bassoon", 70],
  ["clarinet", 71],
  ["flute", 73],
  ["recorder", 74],
  ["pan flute", 75],
  ["synth", 80]
];
var PROGRAM_BY_FAMILY = {
  keyboard: 0,
  string: 48,
  strings: 48,
  ensemble: 48,
  plucked: 24,
  woodwind: 72,
  brass: 56,
  voice: 52,
  synth: 80,
  world: 104,
  effect: 120,
  percussion: 0,
  other: 0
};
var VELOCITY_BY_DYNAMIC = {
  pppp: 0.18,
  ppp: 0.24,
  pp: 0.32,
  p: 0.42,
  mp: 0.55,
  mf: 0.68,
  f: 0.8,
  ff: 0.9,
  fff: 0.97,
  ffff: 1,
  sf: 0.88,
  sfp: 0.82,
  sfpp: 0.76,
  fp: 0.76,
  rf: 0.82,
  rfz: 0.88,
  sfz: 0.92,
  sffz: 0.96,
  fz: 0.9,
  n: 0.68,
  pf: 0.72
};
function rationalToNumber(value) {
  return value.numerator / value.denominator;
}
function pitchToMidi2(pitch2, transposition) {
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return 12 * (pitch2.octave + 1) + (semitones[pitch2.step] ?? 0) + pitch2.alter + transposition;
}
function eventPitches(event) {
  if (event.kind === "note")
    return [event.pitch];
  if (event.kind === "chord")
    return event.pitches;
  return [];
}
var PERCUSSION_MIDI_ALIASES = [
  ["acoustic bass drum", 35],
  ["bass drum 1", 36],
  ["bass drum", 36],
  ["kick drum", 36],
  ["kick", 36],
  ["side stick", 37],
  ["rim shot", 37],
  ["acoustic snare", 38],
  ["snare drum", 38],
  ["snare", 38],
  ["side drum", 38],
  ["hand clap", 39],
  ["electric snare", 40],
  ["low floor tom", 41],
  ["closed hi hat", 42],
  ["closed hihat", 42],
  ["hi hat", 42],
  ["high floor tom", 43],
  ["pedal hi hat", 44],
  ["pedal hihat", 44],
  ["low tom", 45],
  ["open hi hat", 46],
  ["open hihat", 46],
  ["low mid tom", 47],
  ["hi mid tom", 48],
  ["high mid tom", 48],
  ["crash cymbal 1", 49],
  ["crash cymbal", 49],
  ["crash", 49],
  ["high tom", 50],
  ["ride cymbal 1", 51],
  ["ride cymbal", 51],
  ["ride", 51],
  ["chinese cymbal", 52],
  ["china cymbal", 52],
  ["ride bell", 53],
  ["tambourine", 54],
  ["splash cymbal", 55],
  ["cowbell", 56],
  ["crash cymbal 2", 57],
  ["vibraslap", 58],
  ["ride cymbal 2", 59],
  ["hi bongo", 60],
  ["low bongo", 61],
  ["mute hi conga", 62],
  ["open hi conga", 63],
  ["low conga", 64],
  ["high timbale", 65],
  ["low timbale", 66],
  ["high agogo", 67],
  ["low agogo", 68],
  ["cabasa", 69],
  ["maracas", 70],
  ["short whistle", 71],
  ["long whistle", 72],
  ["short guiro", 73],
  ["long guiro", 74],
  ["claves", 75],
  ["hi wood block", 76],
  ["high wood block", 76],
  ["low wood block", 77],
  ["mute cuica", 78],
  ["open cuica", 79],
  ["mute triangle", 80],
  ["open triangle", 81],
  ["triangle", 81]
];
var PERCUSSION_MIDI_BY_NAME = [...PERCUSSION_MIDI_ALIASES].sort((left, right) => right[0].length - left[0].length);
function percussionMidiNote(event, part, index = 0) {
  const declaration = part.instrumentDeclarations?.find((item) => item.id === event.instrumentId);
  const name = declaration?.name?.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (name !== void 0) {
    const match = PERCUSSION_MIDI_BY_NAME.find(([alias]) => name.includes(alias));
    if (match !== void 0)
      return match[1];
  }
  const pitch2 = event.kind === "chord" ? event.pitches?.[index] : event.pitch;
  const soundingPitch = event.kind === "chord" ? event.pitchSounding?.[index] : event.soundingPitch;
  const notehead = event.kind === "chord" ? event.pitchNoteheads?.[index] ?? event.notehead : event.notehead;
  if (pitch2 !== void 0) {
    const resolution = percussionKeyForNote({
      pitch: pitch2,
      ...soundingPitch === void 0 ? {} : { soundingPitch },
      ...notehead === void 0 ? {} : { notehead },
      ...event.stem === void 0 ? {} : { stem: event.stem }
    });
    if (resolution !== void 0)
      return resolution.key;
  }
  if (event.displayStep !== void 0 && event.displayOctave !== void 0) {
    return drumKeyForPitch({ step: event.displayStep, octave: event.displayOctave }, event.notehead, event.stem);
  }
  return void 0;
}
function eventTies(event, index) {
  if (event.kind === "note") {
    const ties = {};
    if (event.tieStart !== void 0)
      ties.tieStart = event.tieStart;
    if (event.tieStop !== void 0)
      ties.tieStop = event.tieStop;
    return ties;
  }
  if (event.kind === "chord")
    return event.pitchTies?.[index] ?? {};
  return {};
}
function instrumentFor(score, part) {
  return score.instruments?.find((instrument) => instrument.id === part.instrumentId) ?? part.instrument;
}
function programFor(instrument) {
  if (instrument?.percussion === true)
    return 0;
  if (instrument?.midiProgram !== void 0)
    return instrument.midiProgram;
  const name = instrument?.name.toLowerCase().trim() ?? "";
  const exact = GM_PROGRAM_NAMES.findIndex((programName) => programName.toLowerCase() === name);
  if (exact >= 0)
    return exact;
  for (const [alias, program] of PROGRAM_BY_NAME) {
    if (name.includes(alias))
      return program;
  }
  const partial = GM_PROGRAM_NAMES.findIndex((programName) => name.length > 2 && programName.toLowerCase().includes(name));
  if (partial >= 0)
    return partial;
  return PROGRAM_BY_FAMILY[instrument?.family ?? "other"] ?? 0;
}
function channelRouting(score) {
  const routing = /* @__PURE__ */ new Map();
  const melodic = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];
  const used = /* @__PURE__ */ new Map();
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true || instrument?.family === "percussion") {
      routing.set(part.id, 9);
      continue;
    }
    const signature = `${programFor(instrument)}:${instrument?.midiBank ?? -1}`;
    const preferred = instrument?.midiChannel;
    if (preferred !== void 0 && preferred >= 0 && preferred <= 15 && preferred !== 9) {
      const existing = used.get(preferred);
      if (existing === void 0 || existing === signature) {
        used.set(preferred, existing ?? signature);
        routing.set(part.id, preferred);
        continue;
      }
    }
    const free = melodic.find((candidate) => !used.has(candidate));
    const channel = free ?? melodic[used.size % melodic.length];
    used.set(channel, signature);
    routing.set(part.id, channel);
  }
  return routing;
}
function articulationPlayback(articulations, durationSeconds, velocity) {
  let duration = durationSeconds;
  let level = velocity;
  for (const articulation of articulations ?? []) {
    const normalized = articulation.toLowerCase();
    if (normalized.includes("staccatissimo"))
      duration *= 0.35;
    else if (normalized.includes("staccato"))
      duration *= 0.5;
    else if (normalized.includes("marcato") || normalized.includes("strong-accent")) {
      duration *= 0.9;
      level = Math.min(1, level * 1.2);
    } else if (normalized.includes("accent"))
      level = Math.min(1, level * 1.15);
    else if (normalized.includes("tenuto"))
      duration *= 1;
  }
  return { durationSeconds: duration, velocity: level };
}
function eventDurationWholeNotes(event) {
  const tuplet = event.tuplet;
  return event.duration.numerator / event.duration.denominator * (tuplet?.normal ?? 1) / (tuplet?.actual ?? 1);
}
function measureSecondsPerWholeNote(measure, options, diagnostics, partId) {
  const tempo = measure.tempo;
  const bpm = tempo?.beatsPerMinute ?? options.defaultTempoBpm ?? DEFAULT_TEMPO_BPM;
  const beatUnit = tempo?.beatUnit ?? 4;
  if (!Number.isFinite(bpm) || bpm <= 0 || !Number.isInteger(beatUnit) || beatUnit <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_TEMPO", message: `Invalid tempo in part ${partId}`, partId });
    return 60 / DEFAULT_TEMPO_BPM * 4;
  }
  return 60 / bpm * beatUnit;
}
function endingNumbers(value) {
  const result = /* @__PURE__ */ new Set();
  for (const token of value.split(",")) {
    const trimmed = token.trim();
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(trimmed);
    if (range !== null) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let number = Math.min(start, end); number <= Math.max(start, end); number += 1)
        result.add(number);
    } else if (/^\d+$/.test(trimmed)) {
      result.add(Number(trimmed));
    }
  }
  return result;
}
function traverseMeasures(measures, diagnostics, partId) {
  const output = [];
  let index = 0;
  const repeatStack = [];
  let skipForwardAt = -1;
  let skipEnding = false;
  let navigationReturn = false;
  const takenNavigation = /* @__PURE__ */ new Set();
  const hasReturnNavigation = measures.some((candidate) => (candidate.navigation ?? []).some((control) => control.kind === "da-capo" || control.kind === "dal-segno"));
  let guard = 0;
  while (index < measures.length && guard < Math.max(1, measures.length * 16)) {
    guard += 1;
    const measure = measures[index];
    const leftOrMiddle = (measure.barlines ?? []).filter((barline) => barline.location !== "right");
    for (const barline of leftOrMiddle) {
      if (barline.repeat?.direction === "forward") {
        if (skipForwardAt === index)
          skipForwardAt = -1;
        else
          repeatStack.push({ start: Math.min(index + (barline.location === "left" ? 0 : 1), measures.length), count: 0, times: 2, pass: 1 });
      }
      const pass = repeatStack[repeatStack.length - 1]?.pass ?? 1;
      if (barline.ending?.type === "start" && !endingNumbers(barline.ending.number).has(pass))
        skipEnding = true;
    }
    if (!skipEnding)
      output.push(measure);
    const rightOrMiddle = (measure.barlines ?? []).filter((barline) => barline.location !== "left");
    let jumped = false;
    for (const barline of rightOrMiddle) {
      if (barline.ending?.type === "stop" || barline.ending?.type === "discontinue")
        skipEnding = false;
      if (barline.repeat?.direction === "backward") {
        let frame = repeatStack[repeatStack.length - 1];
        if (frame === void 0) {
          frame = { start: 0, count: 0, times: 2, pass: 1 };
          repeatStack.push(frame);
        }
        const times = barline.repeat.times ?? frame.times;
        const boundedTimes = Number.isInteger(times) && times >= 2 ? times : 2;
        frame.times = boundedTimes;
        if (frame.count < boundedTimes - 1) {
          frame.count += 1;
          frame.pass += 1;
          skipForwardAt = frame.start;
          index = frame.start;
          jumped = true;
          break;
        }
        repeatStack.pop();
      }
    }
    if (jumped)
      continue;
    const navigation = measure.navigation?.[0];
    if (navigation !== void 0) {
      if (navigation.kind === "fine" && (!hasReturnNavigation || navigationReturn))
        break;
      if (navigation.kind === "da-capo" || navigation.kind === "dal-segno") {
        const key = `${measure.id}:${navigation.kind}`;
        if (!takenNavigation.has(key)) {
          const target = navigation.kind === "da-capo" ? 0 : navigation.targetId === void 0 ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
          if (target === -1) {
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation target ${navigation.targetId ?? "(missing)"} on measure ${measure.number} does not name a measure`, partId });
          } else {
            takenNavigation.add(key);
            navigationReturn = true;
            index = target;
            continue;
          }
        }
      } else if (navigation.kind === "to-coda" && navigationReturn) {
        const key = `${measure.id}:to-coda`;
        if (!takenNavigation.has(key)) {
          const target = navigation.targetId === void 0 ? -1 : measures.findIndex((candidate) => candidate.id === navigation.targetId);
          if (target === -1) {
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation target ${navigation.targetId ?? "(missing)"} on measure ${measure.number} does not name a measure`, partId });
          } else {
            takenNavigation.add(key);
            index = target;
            continue;
          }
        }
      }
    }
    index += 1;
  }
  return output;
}
function dynamicVelocity2(value, fallback, diagnostics, partId) {
  if (value === void 0)
    return fallback;
  const normalized = value.trim().toLowerCase();
  const velocity = VELOCITY_BY_DYNAMIC[normalized];
  if (velocity !== void 0)
    return velocity;
  diagnostics.push({ severity: "warning", code: "UNSUPPORTED_DYNAMIC", message: `Dynamic ${value} has no deterministic velocity mapping`, partId });
  return fallback;
}
function isModernScore(score) {
  const measure = score.parts[0]?.staves[0]?.measures[0];
  return measure?.attributes !== void 0 || measure?.voices?.[0]?.events?.[0]?.position !== void 0;
}
function secondsAtTick(timeline) {
  const tempos = [...timeline.tempoEvents].sort((left, right) => left.tick - right.tick);
  return (tick) => {
    let lastTick = 0;
    let microsecondsPerQuarter2 = 5e5;
    let seconds = 0;
    for (const tempo of tempos) {
      if (tempo.tick > tick)
        break;
      seconds += (tempo.tick - lastTick) * microsecondsPerQuarter2 / 1e6 / timeline.ticksPerQuarter;
      lastTick = tempo.tick;
      microsecondsPerQuarter2 = tempo.microsecondsPerQuarter;
    }
    return seconds + (tick - lastTick) * microsecondsPerQuarter2 / 1e6 / timeline.ticksPerQuarter;
  };
}
function sourceEvent(score, sourceId) {
  const baseId = sourceId.replace(/-tone-\d+$/, "");
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          const event = voice.events.find((candidate) => candidate.id === baseId);
          if (event !== void 0)
            return event;
        }
      }
    }
  }
  return void 0;
}
function fractionTicks(position, ticksPerQuarter) {
  return position.numerator / position.denominator * 4 * ticksPerQuarter;
}
function hairpinSpans(score, timeline, dynamicByMeasure) {
  const measureStart = /* @__PURE__ */ new Map();
  for (const measure of timeline.measures) {
    if (!measureStart.has(measure.index))
      measureStart.set(measure.index, measure.startTick);
  }
  const result = /* @__PURE__ */ new Map();
  for (const part of score.parts) {
    const staff = part.staves[0];
    if (staff === void 0)
      continue;
    const spans = [];
    let active;
    for (const [index, measure] of staff.measures.entries()) {
      const startTick = measureStart.get(index) ?? 0;
      const directions = [...measure.directions ?? []].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
      for (const direction of directions) {
        if (direction.kind !== "hairpin")
          continue;
        const tick = startTick + fractionTicks(direction.position, timeline.ticksPerQuarter);
        if (direction.value === "stop" && active !== void 0) {
          const measured = dynamicByMeasure.get(`${part.id}:${index}`);
          const fallback = active.kind === "diminuendo" ? 0.25 : 0.95;
          const to = measured !== void 0 && measured !== active.from ? measured : fallback;
          spans.push({ startTick: active.startTick, endTick: tick, from: active.from, to });
          active = void 0;
        } else if (direction.value === "crescendo" || direction.value === "diminuendo") {
          active = { startTick: tick, from: dynamicByMeasure.get(`${part.id}:${index}`) ?? 0.68, kind: direction.value };
        }
      }
    }
    if (active !== void 0) {
      const fallback = active.kind === "diminuendo" ? 0.25 : 0.95;
      spans.push({ startTick: active.startTick, endTick: timeline.durationTicks, from: active.from, to: fallback });
    }
    result.set(part.id, spans);
  }
  return result;
}
function hairpinVelocity(spans, tick, fallback) {
  if (spans === void 0)
    return fallback;
  for (const span of spans) {
    if (tick < span.startTick || tick > span.endTick || span.endTick <= span.startTick)
      continue;
    const progress = (tick - span.startTick) / (span.endTick - span.startTick);
    return span.from + (span.to - span.from) * progress;
  }
  return fallback;
}
function buildPlaybackEventsFromTimeline(score, options) {
  const timeline = buildPlaybackTimeline(score, { ...options.swing === void 0 ? {} : { swing: options.swing } });
  const atTick = secondsAtTick(timeline);
  const diagnostics = timeline.diagnostics.map((diagnostic) => ({
    severity: diagnostic.severity === "error" ? "error" : "warning",
    code: "NOTATION_TIMELINE",
    message: `${diagnostic.code}: ${diagnostic.message}`
  }));
  const partById = new Map(score.parts.map((part) => [part.id, part]));
  const channelByPart = channelRouting(score);
  const dynamicByMeasure = /* @__PURE__ */ new Map();
  for (const part of score.parts) {
    let velocity = options.velocity ?? DEFAULT_VELOCITY2;
    for (const staff of part.staves) {
      for (const [index, measure] of staff.measures.entries()) {
        for (const direction of measure.directions ?? []) {
          if (direction.kind === "dynamic")
            velocity = dynamicVelocity2(direction.value, velocity, diagnostics, part.id);
        }
        dynamicByMeasure.set(`${part.id}:${index}`, velocity);
      }
    }
  }
  const spansByPart = hairpinSpans(score, timeline, dynamicByMeasure);
  const notesBySourceEvent = /* @__PURE__ */ new Map();
  for (const note of timeline.notes) {
    const baseId = note.sourceId.replace(/-tone-\d+$/, "");
    const notes = notesBySourceEvent.get(baseId) ?? [];
    notes.push(note);
    notesBySourceEvent.set(baseId, notes);
  }
  const doubleTremoloPartners = /* @__PURE__ */ new Map();
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          let pending;
          const ordered = [...voice.events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
          for (const event of ordered) {
            if (!("tremolo" in event) || event.tremolo === void 0)
              continue;
            if (event.tremolo.type === "start")
              pending = event;
            else if (event.tremolo.type === "stop" && pending !== void 0) {
              doubleTremoloPartners.set(pending.id, event);
              pending = void 0;
            }
          }
        }
      }
    }
  }
  const doubleTremoloStops = new Set([...doubleTremoloPartners.values()].map((event) => event.id));
  const glissandoPartners = /* @__PURE__ */ new Map();
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          let pending;
          const ordered = [...voice.events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
          for (const event of ordered) {
            if (!("glissando" in event) || event.glissando === void 0)
              continue;
            if (event.glissando.type === "start")
              pending = event;
            else if (event.glissando.type === "stop" && pending !== void 0) {
              glissandoPartners.set(pending.id, event);
              pending = void 0;
            }
          }
        }
      }
    }
  }
  const techniquesBySource = /* @__PURE__ */ new Map();
  for (const technique of timeline.techniqueEvents ?? []) {
    const list = techniquesBySource.get(technique.sourceId) ?? [];
    list.push(technique);
    techniquesBySource.set(technique.sourceId, list);
  }
  const techniquePlayback = (sourceId, durationSeconds, velocity) => {
    const techniques = techniquesBySource.get(sourceId) ?? [];
    let nextDuration = durationSeconds;
    let nextVelocity = velocity;
    for (const technique of techniques) {
      if (technique.kind === "dead-note") {
        nextDuration = Math.min(nextDuration, 0.08);
        nextVelocity *= 0.45;
      } else if (technique.kind === "ghost-note") {
        nextVelocity *= 0.6;
      } else if (technique.kind === "palm-mute") {
        nextVelocity *= 0.55;
      } else if (technique.kind === "let-ring") {
        nextDuration = Math.max(nextDuration, Math.min(4, nextDuration * 1.5));
      } else if (technique.kind === "hammer-on" || technique.kind === "pull-off" || technique.kind === "slide" || technique.kind === "tap") {
        if (technique.type === "stop")
          nextVelocity *= 0.7;
      }
    }
    return { durationSeconds: nextDuration, velocity: Math.max(0.05, Math.min(1, nextVelocity)) };
  };
  const events = [];
  for (const note of timeline.notes) {
    const part = partById.get(note.partId);
    if (part === void 0)
      continue;
    const instrument = instrumentFor(score, part);
    const program = programFor(instrument);
    const channel = note.percussion ? 9 : channelByPart.get(note.partId) ?? instrument?.midiChannel ?? 0;
    const bank = instrument?.midiBank;
    const volume = instrument?.midiVolume;
    const pan = instrument?.midiPan;
    const source = sourceEvent(score, note.sourceId);
    if (doubleTremoloStops.has(note.sourceId.replace(/-tone-\d+$/, "")))
      continue;
    const articulations = source !== void 0 && "articulations" in source ? source.articulations : void 0;
    const baseVelocity = note.velocityExplicit === true ? note.velocity : dynamicByMeasure.get(`${note.partId}:${note.measureIndex}`) ?? options.velocity ?? DEFAULT_VELOCITY2;
    const velocity = hairpinVelocity(spansByPart.get(note.partId), note.startTick, baseVelocity);
    const arpeggio = source !== void 0 && "arpeggio" in source ? source.arpeggio : void 0;
    const tremolo = source !== void 0 && "tremolo" in source ? source.tremolo : void 0;
    const glissando = source !== void 0 && "glissando" in source ? source.glissando : void 0;
    const toneIndex = Number(/-tone-(\d+)$/.exec(note.sourceId)?.[1] ?? "1") - 1;
    const toneCount = source !== void 0 && "tones" in source ? source.tones.length : 1;
    const rollIndex = arpeggio?.direction === "down" ? Math.max(0, toneCount - 1 - toneIndex) : toneIndex;
    const rollOffset = arpeggio === void 0 ? 0 : rollIndex * ARPEGGIO_STEP_SECONDS;
    const pushTone = (player, eventId, timeSeconds2, durationSeconds, noteVelocity) => {
      const played2 = techniquePlayback(player.sourceId, durationSeconds, noteVelocity);
      events.push({ type: "note-on", partId: player.partId, eventId, channel, program, ...bank === void 0 ? {} : { bank }, ...volume === void 0 ? {} : { volume }, ...pan === void 0 ? {} : { pan }, midiNote: player.midiNote, timeSeconds: timeSeconds2, durationSeconds: played2.durationSeconds, velocity: played2.velocity });
      events.push({ type: "note-off", partId: player.partId, eventId, channel, program, ...bank === void 0 ? {} : { bank }, midiNote: player.midiNote, timeSeconds: timeSeconds2 + played2.durationSeconds, durationSeconds: played2.durationSeconds, velocity: 0 });
    };
    if (tremolo?.type === "single") {
      const stepTicks = Math.max(1, timeline.ticksPerQuarter / 2 ** Math.max(1, tremolo.marks));
      const attacks = Math.min(MAX_TREMOLO_ATTACKS, Math.max(2, Math.ceil((note.endTick - note.startTick) / stepTicks)));
      for (let attack = 0; attack < attacks; attack += 1) {
        const onsetTick = note.startTick + attack * stepTicks;
        if (onsetTick >= note.endTick)
          break;
        const endTick = Math.min(note.endTick, onsetTick + stepTicks);
        const onsetSeconds = atTick(onsetTick) + (attack === 0 ? rollOffset : 0);
        const strokeVelocity = hairpinVelocity(spansByPart.get(note.partId), onsetTick, baseVelocity);
        const played2 = articulationPlayback(articulations, Math.max(0, (atTick(endTick) - atTick(onsetTick)) * 0.9), strokeVelocity);
        pushTone(note, `${note.sourceId}-trem-${attack}`, onsetSeconds, played2.durationSeconds, played2.velocity);
      }
      continue;
    }
    if (tremolo?.type === "start" && source !== void 0) {
      const partnerEvent = doubleTremoloPartners.get(source.id);
      const partnerNote = partnerEvent === void 0 ? void 0 : notesBySourceEvent.get(partnerEvent.id)?.[toneIndex];
      if (partnerEvent !== void 0 && partnerNote !== void 0) {
        const endTick = Math.max(note.endTick, partnerNote.endTick);
        const stepTicks = Math.max(1, timeline.ticksPerQuarter / 2 ** Math.max(1, tremolo.marks));
        const attacks = Math.min(MAX_TREMOLO_ATTACKS, Math.max(2, Math.ceil((endTick - note.startTick) / stepTicks)));
        const partnerArticulations = "articulations" in partnerEvent ? partnerEvent.articulations : void 0;
        const partnerBaseVelocity = partnerNote.velocityExplicit === true ? partnerNote.velocity : dynamicByMeasure.get(`${partnerNote.partId}:${partnerNote.measureIndex}`) ?? options.velocity ?? DEFAULT_VELOCITY2;
        for (let attack = 0; attack < attacks; attack += 1) {
          const onsetTick = note.startTick + attack * stepTicks;
          if (onsetTick >= endTick)
            break;
          const player = attack % 2 === 0 ? note : partnerNote;
          const playerArticulations = attack % 2 === 0 ? articulations : partnerArticulations;
          const playerBase = attack % 2 === 0 ? baseVelocity : partnerBaseVelocity;
          const strokeVelocity = hairpinVelocity(spansByPart.get(note.partId), onsetTick, playerBase);
          const played2 = articulationPlayback(playerArticulations, Math.max(0, (atTick(Math.min(endTick, onsetTick + stepTicks)) - atTick(onsetTick)) * 0.9), strokeVelocity);
          pushTone(player, `${player.sourceId}-trem-${attack}`, atTick(onsetTick), played2.durationSeconds, played2.velocity);
        }
        continue;
      }
    }
    const timeSeconds = atTick(note.startTick) + rollOffset;
    const played = articulationPlayback(articulations, Math.max(0, atTick(note.endTick) - timeSeconds), velocity);
    pushTone(note, note.sourceId, timeSeconds, played.durationSeconds, played.velocity);
    if (glissando?.type === "start" && source !== void 0) {
      const partnerEvent = glissandoPartners.get(source.id);
      const partnerNotes = partnerEvent === void 0 ? void 0 : notesBySourceEvent.get(partnerEvent.id);
      const startNotes = notesBySourceEvent.get(source.id) ?? [];
      const partnerNote = partnerNotes?.[0];
      if (partnerNotes?.length === 1 && startNotes.length === 1 && partnerNote !== void 0) {
        const interval = partnerNote.midiNote - note.midiNote;
        const endTick = Math.max(note.startTick + 1, Math.min(partnerNote.startTick, note.endTick));
        if (interval !== 0 && endTick > note.startTick) {
          const range = Math.max(1, Math.ceil(Math.abs(interval)));
          const glissBase = (eventId) => ({
            partId: note.partId,
            eventId,
            channel,
            program,
            ...bank === void 0 ? {} : { bank },
            midiNote: 0,
            durationSeconds: 0,
            velocity: 0
          });
          const pushController = (controller, value, tick = note.startTick, suffix = "") => {
            events.push({ ...glissBase(`${note.sourceId}-gliss-${suffix}${controller}`), type: "controller-change", controller, value, timeSeconds: atTick(tick) });
          };
          pushController(101, 0);
          pushController(100, 0);
          pushController(6, range);
          pushController(38, 0);
          pushController(101, 127);
          pushController(100, 127);
          const steps = 16;
          for (let step = 1; step <= steps; step += 1) {
            const tick = note.startTick + (endTick - note.startTick) * step / steps;
            events.push({ ...glissBase(`${note.sourceId}-gliss-bend-${step}`), type: "pitch-bend", value: interval / range * (step / steps), timeSeconds: atTick(tick) });
          }
          events.push({ ...glissBase(`${note.sourceId}-gliss-reset`), type: "pitch-bend", value: 0, timeSeconds: atTick(endTick) });
          pushController(101, 0, endTick, "reset-");
          pushController(100, 0, endTick, "reset-");
          pushController(6, 2, endTick, "reset-");
          pushController(38, 0, endTick, "reset-");
          pushController(101, 127, endTick, "reset-");
          pushController(100, 127, endTick, "reset-");
        }
      }
    }
  }
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true)
      continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    for (const staff of part.staves) {
      for (const [index, measure] of staff.measures.entries()) {
        const timing = timeline.measures[index];
        if (timing === void 0)
          continue;
        for (const direction of measure.directions ?? []) {
          if (direction.kind !== "pedal" || direction.pedal === void 0 || direction.pedal.type === "continue")
            continue;
          const tick = timing.startTick + fractionTicks(direction.position, timeline.ticksPerQuarter);
          events.push({
            type: "controller-change",
            partId: part.id,
            eventId: direction.id,
            channel,
            program,
            ...bank === void 0 ? {} : { bank },
            midiNote: 0,
            timeSeconds: atTick(tick),
            durationSeconds: 0,
            velocity: 0,
            controller: 64,
            value: direction.pedal.type === "stop" ? 0 : 127
          });
        }
      }
    }
  }
  for (const performance2 of timeline.performanceEvents ?? []) {
    const part = partById.get(performance2.partId);
    if (part === void 0)
      continue;
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true)
      continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    const base = {
      partId: part.id,
      eventId: performance2.id,
      channel,
      program,
      ...bank === void 0 ? {} : { bank },
      midiNote: 0,
      timeSeconds: atTick(performance2.tick),
      durationSeconds: 0,
      velocity: 0
    };
    if (performance2.kind === "modulation") {
      events.push({ ...base, type: "controller-change", controller: 1, value: Math.round(Math.max(0, Math.min(1, performance2.value)) * 127) });
    } else {
      events.push({ ...base, type: "pitch-bend", value: Math.max(-1, Math.min(1, performance2.value)) });
    }
  }
  for (const technique of timeline.techniqueEvents ?? []) {
    const part = partById.get(technique.partId);
    if (part === void 0)
      continue;
    const instrument = instrumentFor(score, part);
    if (instrument?.percussion === true)
      continue;
    const channel = channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = programFor(instrument);
    const bank = instrument?.midiBank;
    const base = {
      partId: part.id,
      channel,
      program,
      ...bank === void 0 ? {} : { bank },
      midiNote: 0,
      durationSeconds: 0,
      velocity: 0
    };
    const start = atTick(technique.tick);
    const end = atTick(technique.endTick);
    if (technique.kind === "bend" || technique.kind === "whammy-bar") {
      const value = Math.max(-1, Math.min(1, (technique.alter ?? 1) / 2));
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-start`, value: 0, timeSeconds: start });
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-peak`, value, timeSeconds: Math.min(end, start + 0.12) });
      events.push({ ...base, type: "pitch-bend", eventId: `${technique.id}-end`, value: 0, timeSeconds: end });
    } else if (technique.kind === "vibrato" && technique.type !== "stop") {
      const stop = (timeline.techniqueEvents ?? []).find((candidate) => candidate.kind === "vibrato" && candidate.type === "stop" && candidate.partId === technique.partId && (candidate.number ?? 1) === (technique.number ?? 1) && candidate.tick >= technique.tick);
      const vibratoEnd = stop === void 0 ? end : atTick(stop.endTick);
      events.push({ ...base, type: "controller-change", eventId: `${technique.id}-start`, controller: 1, value: 64, timeSeconds: start });
      events.push({ ...base, type: "controller-change", eventId: `${technique.id}-end`, controller: 1, value: 0, timeSeconds: vibratoEnd });
    }
  }
  const typeRank = (event) => event.type === "note-off" ? 0 : event.type === "controller-change" ? 1 : event.type === "pitch-bend" ? 2 : 3;
  events.sort((left, right) => {
    const time = left.timeSeconds - right.timeSeconds;
    if (time !== 0)
      return time;
    const order = typeRank(left) - typeRank(right);
    return order !== 0 ? order : left.midiNote - right.midiNote;
  });
  return { events, diagnostics };
}
function buildPlaybackEvents(score, options = {}) {
  if (isModernScore(score))
    return buildPlaybackEventsFromTimeline(score, options);
  return legacyBuildPlaybackEvents(score, options);
}
function legacyBuildPlaybackEvents(score, options = {}) {
  const events = [];
  const diagnostics = [];
  const channelByPart = channelRouting(score);
  for (const part of score.parts) {
    const instrument = instrumentFor(score, part);
    const legacyInstrument = part.instrument;
    const isPercussion = instrument?.percussion === true || legacyInstrument?.family === "percussion";
    const channel = isPercussion ? 9 : channelByPart.get(part.id) ?? instrument?.midiChannel ?? 0;
    const program = isPercussion ? 0 : programFor(instrument);
    const bank = instrument?.midiBank;
    const volume = instrument?.midiVolume;
    const pan = instrument?.midiPan;
    const transposition = options.concertPitch === false ? 0 : legacyInstrument?.transposition?.chromaticSemitones ?? 0;
    for (const staff of part.staves) {
      let elapsedSeconds = 0;
      let currentVelocity = options.velocity ?? DEFAULT_VELOCITY2;
      for (const measure of traverseMeasures(staff.measures, diagnostics, part.id)) {
        const secondsPerWhole = measureSecondsPerWholeNote(measure, options, diagnostics, part.id);
        for (const direction of measure.directions ?? []) {
          if (direction.kind === "navigation")
            diagnostics.push({ severity: "warning", code: "UNSUPPORTED_NAVIGATION", message: `Navigation mark ${direction.value} on measure ${measure.number} is not traversed`, partId: part.id });
          if (direction.kind === "dynamic")
            currentVelocity = dynamicVelocity2(direction.value, currentVelocity, diagnostics, part.id);
        }
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            if (event.kind === "rest")
              continue;
            if (event.onsetPosition === void 0) {
              diagnostics.push({ severity: "error", code: "MISSING_EVENT_ONSET", message: `Event ${event.id} has no exact onsetPosition`, partId: part.id, eventId: event.id });
              continue;
            }
            if ("graceNotes" in event && event.graceNotes?.length)
              diagnostics.push({ severity: "warning", code: "UNSUPPORTED_GRACE_NOTES", message: `Grace notes on ${event.id} are deferred`, partId: part.id, eventId: event.id });
            const grace = event.grace === true;
            const onsetSeconds = elapsedSeconds + rationalToNumber(event.onsetPosition) * secondsPerWhole;
            const timeSeconds = grace ? Math.max(0, onsetSeconds - 0.06) : onsetSeconds;
            const rawDurationSeconds = grace ? 0.06 : eventDurationWholeNotes(event) * secondsPerWhole;
            const articulations = "articulations" in event ? event.articulations : void 0;
            const played = articulationPlayback(articulations, rawDurationSeconds, currentVelocity);
            const durationSeconds = played.durationSeconds;
            const eventVelocity = played.velocity;
            const pitches = event.kind === "unpitched" ? [void 0] : eventPitches(event);
            for (const [index, pitch2] of pitches.entries()) {
              const tie = eventTies(event, index);
              const midiNote = isPercussion || event.kind === "unpitched" ? percussionMidiNote(event, part, index) : pitchToMidi2(pitch2, transposition);
              if (midiNote === void 0) {
                diagnostics.push({ severity: "warning", code: "UNSUPPORTED_PERCUSSION_MAPPING", message: `Percussion event ${event.id} has no deterministic General MIDI drum-key mapping`, partId: part.id, eventId: event.id });
                continue;
              }
              if (!tie.tieStop)
                events.push({ type: "note-on", partId: part.id, eventId: event.id, channel, program, ...bank === void 0 ? {} : { bank }, ...volume === void 0 ? {} : { volume }, ...pan === void 0 ? {} : { pan }, midiNote, timeSeconds, durationSeconds, velocity: eventVelocity });
              if (!tie.tieStart)
                events.push({ type: "note-off", partId: part.id, eventId: event.id, channel, program, ...bank === void 0 ? {} : { bank }, midiNote, timeSeconds: timeSeconds + durationSeconds, durationSeconds, velocity: 0 });
            }
          }
        }
        elapsedSeconds += measure.meter.beats / measure.meter.beatUnit * secondsPerWhole;
      }
    }
  }
  const typeRank = (event) => event.type === "note-off" ? 0 : event.type === "controller-change" ? 1 : event.type === "pitch-bend" ? 2 : 3;
  events.sort((left, right) => {
    const time = left.timeSeconds - right.timeSeconds;
    if (time !== 0)
      return time;
    const order = typeRank(left) - typeRank(right);
    return order !== 0 ? order : left.midiNote - right.midiNote;
  });
  return { events, diagnostics };
}
var SoundEngine = class {
  constructor(loader, backend, options = {}) {
    this.loader = loader;
    this.backend = backend;
    this.options = options;
    this.loadedModel = null;
    this.playbackEvents = [];
    this.playbackDurationSeconds = 0;
    this.playbackPositionSeconds = 0;
    this.playbackStartedAtSeconds = 0;
    this.playbackStatus = "idle";
    this.playbackError = null;
    this.mutedParts = /* @__PURE__ */ new Set();
    this.soloedParts = /* @__PURE__ */ new Set();
  }
  nowSeconds() {
    return this.options.nowSeconds?.() ?? Date.now() / 1e3;
  }
  setStatus(status) {
    if (this.playbackStatus === status)
      return;
    this.playbackStatus = status;
    this.options.onStatusChange?.(status);
  }
  finishIfEnded() {
    if (this.playbackStatus !== "playing")
      return;
    if (this.nowSeconds() - this.playbackStartedAtSeconds < this.playbackDurationSeconds)
      return;
    this.playbackPositionSeconds = this.playbackDurationSeconds;
    this.setStatus("ended");
    this.options.onEnded?.();
  }
  isAudible(partId) {
    if (this.mutedParts.has(partId))
      return false;
    return this.soloedParts.size === 0 || this.soloedParts.has(partId);
  }
  reschedule() {
    if (this.playbackStatus !== "playing")
      return;
    this.backend.stop();
    this.scheduleFrom(this.positionSeconds);
    this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
  }
  setMuted(partId, muted) {
    if (muted)
      this.mutedParts.add(partId);
    else
      this.mutedParts.delete(partId);
    this.reschedule();
  }
  setSoloed(partId, soloed) {
    if (soloed)
      this.soloedParts.add(partId);
    else
      this.soloedParts.delete(partId);
    this.reschedule();
  }
  clearMixer() {
    this.mutedParts.clear();
    this.soloedParts.clear();
    this.reschedule();
  }
  isMuted(partId) {
    return this.mutedParts.has(partId);
  }
  isSoloed(partId) {
    return this.soloedParts.has(partId);
  }
  scheduleFrom(positionSeconds, delaySeconds = 0) {
    const activeControllers = /* @__PURE__ */ new Map();
    for (const event of this.playbackEvents) {
      if (!this.isAudible(event.partId))
        continue;
      if (event.type !== "controller-change" && event.type !== "pitch-bend" || event.timeSeconds >= positionSeconds)
        continue;
      const key = event.type === "pitch-bend" ? `${event.partId}:${event.channel}:bend` : `${event.partId}:${event.channel}:${event.controller}`;
      activeControllers.set(key, event);
    }
    for (const event of activeControllers.values()) {
      this.backend.schedule({ ...event, timeSeconds: delaySeconds });
    }
    for (const event of this.playbackEvents) {
      if (!this.isAudible(event.partId))
        continue;
      if (event.timeSeconds < positionSeconds)
        continue;
      this.backend.schedule({ ...event, timeSeconds: event.timeSeconds - positionSeconds + delaySeconds });
    }
  }
  async load(model, options = {}) {
    this.setStatus("loading");
    this.playbackError = null;
    this.backend.stop();
    this.backend.unload();
    this.loadedModel = null;
    this.playbackEvents = [];
    this.playbackPositionSeconds = 0;
    this.playbackDurationSeconds = 0;
    try {
      options.signal?.throwIfAborted();
      const bytes = await this.loader.load(model, options.signal);
      options.signal?.throwIfAborted();
      await this.backend.loadSoundFont(bytes);
      this.loadedModel = model;
      this.setStatus("ready");
    } catch (error) {
      this.setStatus(options.signal?.aborted === true ? "idle" : "error");
      this.playbackError = error instanceof Error ? error : new Error(String(error));
      throw error;
    }
  }
  play(score, options = {}) {
    if (this.loadedModel === null)
      throw new Error("SOUNDFONT_NOT_LOADED");
    try {
      const result = buildPlaybackEvents(score, options);
      this.backend.stop();
      this.playbackEvents = result.events;
      this.playbackDurationSeconds = result.events.reduce((maximum, event) => Math.max(maximum, event.timeSeconds), 0);
      this.playbackPositionSeconds = 0;
      const startDelaySeconds = Math.max(0, Number(options.startDelaySeconds) || 0);
      this.scheduleFrom(0, startDelaySeconds);
      this.playbackStartedAtSeconds = this.nowSeconds() + startDelaySeconds;
      this.setStatus("playing");
      this.playbackError = null;
      return result;
    } catch (error) {
      this.backend.stop();
      this.setStatus("error");
      this.playbackError = error instanceof Error ? error : new Error(String(error));
      throw error;
    }
  }
  pause() {
    if (this.playbackStatus !== "playing")
      return;
    this.playbackPositionSeconds = Math.min(this.playbackDurationSeconds, Math.max(0, this.nowSeconds() - this.playbackStartedAtSeconds));
    this.backend.stop();
    this.setStatus("paused");
  }
  resume() {
    if (this.playbackStatus !== "paused")
      return;
    this.scheduleFrom(this.playbackPositionSeconds);
    this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
    this.setStatus("playing");
  }
  seek(positionSeconds) {
    if (!Number.isFinite(positionSeconds) || positionSeconds < 0)
      throw new Error("INVALID_SEEK_POSITION");
    if (this.playbackEvents.length === 0 && this.loadedModel === null)
      throw new Error("PLAYBACK_NOT_READY");
    this.playbackPositionSeconds = Math.min(this.playbackDurationSeconds, positionSeconds);
    this.backend.stop();
    if (this.playbackStatus === "playing") {
      this.scheduleFrom(this.playbackPositionSeconds);
      this.playbackStartedAtSeconds = this.nowSeconds() - this.playbackPositionSeconds;
    }
  }
  stop() {
    this.backend.stop();
    this.playbackPositionSeconds = 0;
    this.setStatus(this.loadedModel === null ? "idle" : "stopped");
  }
  unload() {
    this.backend.unload();
    this.mutedParts.clear();
    this.soloedParts.clear();
    this.loadedModel = null;
    this.playbackEvents = [];
    this.playbackDurationSeconds = 0;
    this.playbackPositionSeconds = 0;
    this.setStatus("idle");
    this.playbackError = null;
  }
  get model() {
    return this.loadedModel;
  }
  get status() {
    this.finishIfEnded();
    return this.playbackStatus;
  }
  get positionSeconds() {
    this.finishIfEnded();
    if (this.playbackStatus !== "playing")
      return this.playbackPositionSeconds;
    return Math.min(this.playbackDurationSeconds, Math.max(0, this.nowSeconds() - this.playbackStartedAtSeconds));
  }
  get durationSeconds() {
    return this.playbackDurationSeconds;
  }
  get presets() {
    return this.backend.listPresets?.() ?? [];
  }
  connectOutput(node) {
    this.backend.connectOutput?.(node);
  }
  get error() {
    return this.playbackError;
  }
};
export {
  DeterministicToneBackend,
  R2SoundFontLoader,
  R2_PUBLIC_BASE,
  SOUND_ENGINE_MANIFEST_URL,
  SOUND_ENGINE_VERSION,
  SOUND_FONT_MODELS,
  SoundEngine,
  SpessaSynthBrowserBackend,
  buildPlaybackEvents,
  loadSoundFontManifest,
  parseSoundFontManifest,
  soundFontAssetUrl,
  soundFontModelsFromManifest,
  soundFontUrl
};
/*! Bundled license information:

spessasynth_core/dist/index.js:
  (**
  * @license
  * The random waveform table in this file is taken from the sound library of OpenMPT (https://openmpt.org/).
  * OpenMPT is distributed under the BSD license below.
  *
  * Copyright (c) 2004-2026, OpenMPT Project Developers and Contributors
  * Copyright (c) 1997-2003, Olivier Lapicque
  * All rights reserved.
  *
  * Redistribution and use in source and binary forms, with or without
  * modification, are permitted provided that the following conditions are met:
  *     * Redistributions of source code must retain the above copyright
  *       notice, this list of conditions and the following disclaimer.
  *     * Redistributions in binary form must reproduce the above copyright
  *       notice, this list of conditions and the following disclaimer in the
  *       documentation and/or other materials provided with the distribution.
  *     * Neither the name of the OpenMPT project nor the
  *       names of its contributors may be used to endorse or promote products
  *       derived from this software without specific prior written permission.
  *
  * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
  * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
  * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
  * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
  * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
  * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
  * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
  * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
  * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
  * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
  *)

spessasynth_core/dist/index.js:
spessasynth_core/dist/index.js:
spessasynth_core/dist/index.js:
  (**
  * @license
  * Parts of this file are ported from the sound library of OpenMPT (https://openmpt.org/).
  * OpenMPT is distributed under the BSD license below.
  *
  * Copyright (c) 2004-2026, OpenMPT Project Developers and Contributors
  * Copyright (c) 1997-2003, Olivier Lapicque
  * All rights reserved.
  *
  * Redistribution and use in source and binary forms, with or without
  * modification, are permitted provided that the following conditions are met:
  *     * Redistributions of source code must retain the above copyright
  *       notice, this list of conditions and the following disclaimer.
  *     * Redistributions in binary form must reproduce the above copyright
  *       notice, this list of conditions and the following disclaimer in the
  *       documentation and/or other materials provided with the distribution.
  *     * Neither the name of the OpenMPT project nor the
  *       names of its contributors may be used to endorse or promote products
  *       derived from this software without specific prior written permission.
  *
  * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
  * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
  * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
  * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
  * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
  * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
  * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
  * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
  * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
  * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
  *)
*/
