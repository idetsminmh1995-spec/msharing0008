"use strict";
var MSharingNotationEngine = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    BEAT_UNITS: () => BEAT_UNITS,
    BRAVURA_ENGRAVING_DEFAULTS: () => BRAVURA_ENGRAVING_DEFAULTS,
    BRAVURA_FONT_UNITS_PER_EM: () => BRAVURA_FONT_UNITS_PER_EM,
    BRAVURA_GLYPHS: () => BRAVURA_GLYPHS,
    BRAVURA_GLYPH_NAMES: () => BRAVURA_GLYPH_NAMES,
    BRAVURA_STAFF_SPACE_UNITS: () => BRAVURA_STAFF_SPACE_UNITS,
    BRAVURA_VERSION: () => BRAVURA_VERSION,
    DEFAULT_LEDGER_LINE_WIDTH: () => DEFAULT_LEDGER_LINE_WIDTH,
    DEFAULT_LIMITS: () => DEFAULT_LIMITS,
    DEFAULT_STEM_LENGTH: () => DEFAULT_STEM_LENGTH,
    DURATION_BASES: () => DURATION_BASES,
    MIDI_READER_VERSION: () => MIDI_READER_VERSION,
    ONE: () => ONE,
    PUBLIC_API_VERSION: () => PUBLIC_API_VERSION,
    READER_VERSION: () => READER_VERSION,
    SCHEMA_VERSION: () => SCHEMA_VERSION,
    SCORE_SCHEMA_VERSION: () => SCORE_SCHEMA_VERSION,
    STAFF_BOTTOM_LINE_Y: () => STAFF_BOTTOM_LINE_Y,
    STAFF_TOP_LINE_Y: () => STAFF_TOP_LINE_Y,
    STANDARD_STAFF_LINES: () => STANDARD_STAFF_LINES,
    STEPS: () => STEPS,
    ScoreSerializationError: () => ScoreSerializationError,
    TIMELINE_VERSION: () => TIMELINE_VERSION,
    ZERO: () => ZERO,
    accidentalGeometry: () => accidentalGeometry,
    accidentalGlyphName: () => accidentalGlyphName,
    addFractions: () => addFractions,
    articulationGeometry: () => articulationGeometry,
    articulationGlyphName: () => articulationGlyphName,
    beamGeometry: () => beamGeometry,
    buildNotationGeometry: () => buildNotationGeometry,
    buildPlaybackTimeline: () => buildPlaybackTimeline,
    checkDisplaySoundConsistency: () => checkDisplaySoundConsistency,
    clefGlyphName: () => clefGlyphName,
    clefPlacement: () => clefPlacement,
    compareFractions: () => compareFractions,
    defaultClefLine: () => defaultClefLine,
    deserializeScore: () => deserializeScore,
    detectMusicFormat: () => detectMusicFormat,
    divideFractions: () => divideFractions,
    dotGeometry: () => dotGeometry,
    dynamicGeometry: () => dynamicGeometry,
    dynamicGlyphName: () => dynamicGlyphName,
    engravingDefault: () => engravingDefault,
    engravingNumber: () => engravingNumber,
    fermataGeometry: () => fermataGeometry,
    flagGeometry: () => flagGeometry,
    flagGlyphName: () => flagGlyphName,
    fraction: () => fraction,
    fractionEquals: () => fractionEquals,
    fractionToNumber: () => fractionToNumber,
    fractionToString: () => fractionToString,
    glyph: () => glyph,
    glyphAdvance: () => glyphAdvance,
    glyphAnchors: () => glyphAnchors,
    glyphBox: () => glyphBox,
    glyphNameForCodepoint: () => glyphNameForCodepoint,
    glyphPath: () => glyphPath,
    hasGlyph: () => hasGlyph,
    isMidiFileBytes: () => isMidiFileBytes,
    isNegativeFraction: () => isNegativeFraction,
    isPositiveDuration: () => isPositiveDuration,
    isPositiveFraction: () => isPositiveFraction,
    isValidFraction: () => isValidFraction,
    isValidPitch: () => isValidPitch,
    isValidTupletRatio: () => isValidTupletRatio,
    isValidWrittenDuration: () => isValidWrittenDuration,
    isZeroFraction: () => isZeroFraction,
    layoutScore: () => layoutScore,
    ledgerLineGeometry: () => ledgerLineGeometry,
    ledgerLineYs: () => ledgerLineYs,
    lyricPlacement: () => lyricPlacement,
    makeAttributes: () => makeAttributes,
    makeBarline: () => makeBarline,
    makeChord: () => makeChord,
    makeChordSymbol: () => makeChordSymbol,
    makeClef: () => makeClef,
    makeDirection: () => makeDirection,
    makeInstrument: () => makeInstrument,
    makeKey: () => makeKey,
    makeMeasure: () => makeMeasure,
    makeNavigation: () => makeNavigation,
    makeNote: () => makeNote,
    makePart: () => makePart,
    makePitch: () => makePitch,
    makeRest: () => makeRest,
    makeScore: () => makeScore,
    makeStaff: () => makeStaff,
    makeTempo: () => makeTempo,
    makeTime: () => makeTime,
    makeUnpitched: () => makeUnpitched,
    makeVoice: () => makeVoice,
    makeWrittenDuration: () => makeWrittenDuration,
    multiplyFractions: () => multiplyFractions,
    noteheadGeometry: () => noteheadGeometry,
    noteheadGlyphName: () => noteheadGlyphName,
    ornamentGeometry: () => ornamentGeometry,
    ornamentGlyphName: () => ornamentGlyphName,
    pitch: () => pitch,
    pitchClass: () => pitchClass,
    pitchDiatonicIndex: () => pitchDiatonicIndex,
    pitchName: () => pitchName,
    pitchToMidi: () => pitchToMidi,
    readAbc: () => readAbc,
    readMei: () => readMei,
    readMidiFile: () => readMidiFile,
    readMuseScoreArchive: () => readMuseScoreArchive,
    readMuseScoreText: () => readMuseScoreText,
    readMusicFile: () => readMusicFile,
    readMusicXml: () => readMusicXml,
    readMxl: () => readMxl,
    renderSvg: () => renderSvg,
    requireGlyph: () => requireGlyph,
    restGeometry: () => restGeometry,
    restGlyphName: () => restGlyphName,
    samePitch: () => samePitch,
    serializeScore: () => serializeScore,
    slurGeometry: () => slurGeometry,
    staffBottomLineY: () => staffBottomLineY,
    staffLineY: () => staffLineY,
    staffLineYs: () => staffLineYs,
    staffPositionForPitch: () => staffPositionForPitch,
    staffPositionForUnpitched: () => staffPositionForUnpitched,
    staffTopLineY: () => staffTopLineY,
    stemGeometry: () => stemGeometry,
    subtractFractions: () => subtractFractions,
    tieGeometry: () => tieGeometry,
    transposePitch: () => transposePitch,
    validateScore: () => validateScore,
    writtenDurationToFraction: () => writtenDurationToFraction
  });

  // src/model.ts
  var SCHEMA_VERSION = 1;

  // src/fraction.ts
  function gcd(a, b) {
    let x2 = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const next = x2 % y;
      x2 = y;
      y = next;
    }
    return x2 === 0 ? 1 : x2;
  }
  function fraction(numerator, denominator = 1) {
    if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
      throw new RangeError("Fraction parts must be integers");
    }
    if (denominator === 0) throw new RangeError("Fraction denominator must not be zero");
    const sign = denominator < 0 ? -1 : 1;
    const n = numerator * sign;
    const d = denominator * sign;
    const divisor = gcd(n, d);
    return { numerator: n / divisor, denominator: d / divisor };
  }
  var ZERO = { numerator: 0, denominator: 1 };
  var ONE = { numerator: 1, denominator: 1 };
  function addFractions(left, right) {
    return fraction(
      left.numerator * right.denominator + right.numerator * left.denominator,
      left.denominator * right.denominator
    );
  }
  function subtractFractions(left, right) {
    return fraction(
      left.numerator * right.denominator - right.numerator * left.denominator,
      left.denominator * right.denominator
    );
  }
  function multiplyFractions(left, right) {
    return fraction(left.numerator * right.numerator, left.denominator * right.denominator);
  }
  function divideFractions(left, right) {
    if (right.numerator === 0) throw new RangeError("Cannot divide by a zero fraction");
    return fraction(left.numerator * right.denominator, left.denominator * right.numerator);
  }
  function compareFractions(left, right) {
    return left.numerator * right.denominator - right.numerator * left.denominator;
  }
  function fractionEquals(left, right) {
    return compareFractions(left, right) === 0;
  }
  function isZeroFraction(value) {
    return value.numerator === 0;
  }
  function isPositiveFraction(value) {
    return value.numerator > 0;
  }
  function isNegativeFraction(value) {
    return value.numerator < 0;
  }
  function fractionToNumber(value) {
    return value.numerator / value.denominator;
  }
  function isValidFraction(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const candidate = value;
    if (!Number.isInteger(candidate.numerator) || !Number.isInteger(candidate.denominator)) return false;
    if (candidate.denominator <= 0) return false;
    try {
      const reduced = fraction(candidate.numerator, candidate.denominator);
      return reduced.numerator === candidate.numerator && reduced.denominator === candidate.denominator;
    } catch {
      return false;
    }
  }
  function fractionToString(value) {
    return `${value.numerator}/${value.denominator}`;
  }

  // src/pitch.ts
  var STEPS = ["C", "D", "E", "F", "G", "A", "B"];
  var STEP_SEMITONES = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
  };
  function pitch(step, alter = 0, octave = 4) {
    return { step, alter, octave };
  }
  function isValidPitch(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const candidate = value;
    return STEPS.includes(candidate.step) && Number.isInteger(candidate.alter) && candidate.alter >= -2 && candidate.alter <= 2 && Number.isInteger(candidate.octave) && candidate.octave >= -1 && candidate.octave <= 9;
  }
  function pitchToMidi(value) {
    return (value.octave + 1) * 12 + STEP_SEMITONES[value.step] + value.alter;
  }
  function pitchClass(value) {
    return (pitchToMidi(value) % 12 + 12) % 12;
  }
  function samePitch(left, right) {
    return left.step === right.step && left.alter === right.alter && left.octave === right.octave;
  }
  var CHROMATIC_SPELLING = [
    { step: "C", alter: 0 },
    { step: "C", alter: 1 },
    { step: "D", alter: 0 },
    { step: "E", alter: -1 },
    { step: "E", alter: 0 },
    { step: "F", alter: 0 },
    { step: "F", alter: 1 },
    { step: "G", alter: 0 },
    { step: "A", alter: -1 },
    { step: "A", alter: 0 },
    { step: "B", alter: -1 },
    { step: "B", alter: 0 }
  ];
  function transposePitch(value, transposition) {
    const targetMidi = pitchToMidi(value) + transposition.chromatic;
    if (transposition.diatonic !== void 0) {
      const writtenIndex = STEPS.indexOf(value.step);
      const rawIndex = writtenIndex + transposition.diatonic;
      const step = STEPS[(rawIndex % 7 + 7) % 7];
      const octave = value.octave + Math.floor(rawIndex / 7);
      const naturalMidi = (octave + 1) * 12 + STEP_SEMITONES[step];
      return { step, alter: targetMidi - naturalMidi, octave };
    }
    const spelling = CHROMATIC_SPELLING[(targetMidi % 12 + 12) % 12];
    return { step: spelling.step, alter: spelling.alter, octave: Math.floor(targetMidi / 12) - 1 };
  }
  function pitchName(value) {
    const accidental = value.alter === 1 ? "#" : value.alter === -1 ? "b" : value.alter > 0 ? "#".repeat(value.alter) : "b".repeat(-value.alter);
    return `${value.step}${accidental}${value.octave}`;
  }

  // src/duration.ts
  var DURATION_BASES = [1, 2, 4, 8, 16, 32, 64, 128];
  var BEAT_UNITS = new Set(DURATION_BASES);
  function isValidTupletRatio(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const candidate = value;
    return Number.isInteger(candidate.actual) && Number.isInteger(candidate.normal) && candidate.actual > 0 && candidate.normal > 0;
  }
  function isValidWrittenDuration(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    const candidate = value;
    if (!DURATION_BASES.includes(candidate.base)) return false;
    if (candidate.dots !== void 0 && (!Number.isInteger(candidate.dots) || candidate.dots < 0 || candidate.dots > 3)) return false;
    if (candidate.tuplet !== void 0 && !isValidTupletRatio(candidate.tuplet)) return false;
    return true;
  }
  function writtenDurationToFraction(value) {
    if (!isValidWrittenDuration(value)) throw new RangeError("Invalid written duration");
    let result = fraction(1, value.base);
    const dots = value.dots ?? 0;
    if (dots > 0) {
      result = multiplyFractions(result, fraction(2 ** (dots + 1) - 1, 2 ** dots));
    }
    if (value.tuplet !== void 0) {
      result = multiplyFractions(result, fraction(value.tuplet.normal, value.tuplet.actual));
    }
    return result;
  }
  function isPositiveDuration(value) {
    return isValidFraction(value) && value.numerator > 0;
  }

  // src/build.ts
  function makePitch(step, alter = 0, octave = 4) {
    return pitch(step, alter, octave);
  }
  function makeWrittenDuration(base, options = {}) {
    return {
      base,
      ...options.dots === void 0 ? {} : { dots: options.dots },
      ...options.tuplet === void 0 ? {} : { tuplet: options.tuplet }
    };
  }
  function makeInstrument(input) {
    return {
      id: input.id,
      name: input.name,
      ...input.transposition === void 0 ? {} : { transposition: input.transposition },
      ...input.percussion === void 0 ? {} : { percussion: input.percussion }
    };
  }
  function makeClef(sign, line, octaveChange) {
    return {
      sign,
      ...line === void 0 ? {} : { line },
      ...octaveChange === void 0 ? {} : { octaveChange }
    };
  }
  function makeKey(fifths, mode) {
    return { fifths, ...mode === void 0 ? {} : { mode } };
  }
  function makeTime(beats, beatUnit, symbol) {
    return { beats, beatUnit, ...symbol === void 0 ? {} : { symbol } };
  }
  function makeTempo(beatsPerMinute, beatUnit, dots) {
    return { beatsPerMinute, beatUnit, ...dots === void 0 ? {} : { dots } };
  }
  function makeAttributes(input) {
    return {
      ...input.clef === void 0 ? {} : { clef: input.clef },
      ...input.key === void 0 ? {} : { key: input.key },
      ...input.time === void 0 ? {} : { time: input.time },
      ...input.tempo === void 0 ? {} : { tempo: input.tempo }
    };
  }
  function makeNote(input) {
    const soundingPitch = input.soundingPitch ?? (input.transposition === void 0 ? input.pitch : transposePitch(input.pitch, input.transposition));
    return {
      kind: "note",
      id: input.id,
      position: input.position,
      duration: writtenDurationToFraction(input.writtenDuration),
      writtenDuration: input.writtenDuration,
      pitch: input.pitch,
      soundingPitch,
      ...input.tie === void 0 ? {} : { tie: input.tie },
      ...input.grace === void 0 ? {} : { grace: input.grace },
      ...input.articulations === void 0 ? {} : { articulations: input.articulations },
      ...input.ornaments === void 0 ? {} : { ornaments: input.ornaments },
      ...input.dynamics === void 0 ? {} : { dynamics: input.dynamics },
      ...input.lyrics === void 0 ? {} : { lyrics: input.lyrics },
      ...input.stem === void 0 ? {} : { stem: input.stem },
      ...input.notehead === void 0 ? {} : { notehead: input.notehead },
      ...input.beam === void 0 ? {} : { beam: input.beam }
    };
  }
  function makeRest(input) {
    return {
      kind: "rest",
      id: input.id,
      position: input.position,
      duration: writtenDurationToFraction(input.writtenDuration),
      writtenDuration: input.writtenDuration
    };
  }
  function makeChord(input) {
    return {
      kind: "chord",
      id: input.id,
      position: input.position,
      duration: writtenDurationToFraction(input.writtenDuration),
      writtenDuration: input.writtenDuration,
      tones: input.pitches.map((tonePitch, index) => {
        const tie = input.toneTies?.[index];
        return {
          id: `${input.id}-${index + 1}`,
          pitch: tonePitch,
          soundingPitch: input.transposition === void 0 ? tonePitch : transposePitch(tonePitch, input.transposition),
          ...tie === void 0 ? {} : { tie }
        };
      }),
      ...input.articulations === void 0 ? {} : { articulations: input.articulations },
      ...input.ornaments === void 0 ? {} : { ornaments: input.ornaments },
      ...input.dynamics === void 0 ? {} : { dynamics: input.dynamics },
      ...input.lyrics === void 0 ? {} : { lyrics: input.lyrics },
      ...input.stem === void 0 ? {} : { stem: input.stem },
      ...input.beam === void 0 ? {} : { beam: input.beam }
    };
  }
  function makeUnpitched(input) {
    return {
      kind: "unpitched",
      id: input.id,
      position: input.position,
      duration: writtenDurationToFraction(input.writtenDuration),
      writtenDuration: input.writtenDuration,
      instrumentId: input.instrumentId,
      ...input.tie === void 0 ? {} : { tie: input.tie },
      ...input.articulations === void 0 ? {} : { articulations: input.articulations },
      ...input.ornaments === void 0 ? {} : { ornaments: input.ornaments },
      ...input.dynamics === void 0 ? {} : { dynamics: input.dynamics },
      ...input.lyrics === void 0 ? {} : { lyrics: input.lyrics },
      ...input.stem === void 0 ? {} : { stem: input.stem },
      ...input.notehead === void 0 ? {} : { notehead: input.notehead }
    };
  }
  function makeVoice(input) {
    return { id: input.id, number: input.number, events: input.events };
  }
  function makeBarline(input) {
    return {
      location: input.location,
      ...input.style === void 0 ? {} : { style: input.style },
      ...input.repeat === void 0 ? {} : { repeat: input.repeat },
      ...input.ending === void 0 ? {} : { ending: input.ending }
    };
  }
  function makeDirection(input) {
    return {
      id: input.id,
      position: input.position,
      kind: input.kind,
      value: input.value,
      ...input.placement === void 0 ? {} : { placement: input.placement },
      ...input.targetId === void 0 ? {} : { targetId: input.targetId },
      ...input.beatUnit === void 0 ? {} : { beatUnit: input.beatUnit },
      ...input.beatUnitDots === void 0 ? {} : { beatUnitDots: input.beatUnitDots },
      ...input.pedalType === void 0 ? {} : { pedalType: input.pedalType },
      ...input.octaveShift === void 0 ? {} : { octaveShift: input.octaveShift },
      ...input.wedge === void 0 ? {} : { wedge: input.wedge }
    };
  }
  function makeChordSymbol(input) {
    return {
      id: input.id,
      position: input.position,
      value: input.value,
      ...input.kind === void 0 ? {} : { kind: input.kind },
      ...input.degrees === void 0 ? {} : { degrees: input.degrees }
    };
  }
  function makeNavigation(input) {
    return { kind: input.kind, ...input.targetId === void 0 ? {} : { targetId: input.targetId } };
  }
  function makeMeasure(input) {
    return {
      id: input.id,
      number: input.number,
      ...input.implicit === void 0 ? {} : { implicit: input.implicit },
      ...input.length === void 0 ? {} : { length: input.length },
      ...input.attributes === void 0 ? {} : { attributes: input.attributes },
      voices: input.voices,
      ...input.barlines === void 0 ? {} : { barlines: input.barlines },
      ...input.directions === void 0 ? {} : { directions: input.directions },
      ...input.chordSymbols === void 0 ? {} : { chordSymbols: input.chordSymbols },
      ...input.navigation === void 0 ? {} : { navigation: input.navigation }
    };
  }
  function makeStaff(input) {
    return {
      id: input.id,
      number: input.number,
      ...input.lines === void 0 ? {} : { lines: input.lines },
      measures: input.measures
    };
  }
  function makePart(input) {
    return {
      id: input.id,
      name: input.name,
      ...input.instrumentId === void 0 ? {} : { instrumentId: input.instrumentId },
      staves: input.staves
    };
  }
  function makeScore(input) {
    return {
      schemaVersion: 1,
      id: input.id,
      ...input.title === void 0 ? {} : { title: input.title },
      ...input.composer === void 0 ? {} : { composer: input.composer },
      instruments: input.instruments ?? [],
      parts: input.parts
    };
  }

  // src/validate.ts
  var CLEF_SIGNS = /* @__PURE__ */ new Set(["G", "F", "C", "percussion", "TAB", "none"]);
  var DIRECTION_KINDS = /* @__PURE__ */ new Set(["tempo", "dynamic", "text", "navigation", "pedal", "ottava", "wedge", "rehearsal"]);
  var NAVIGATION_KINDS = /* @__PURE__ */ new Set(["da-capo", "dal-segno", "to-coda", "fine"]);
  function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
  }
  function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0;
  }
  var Validator = class {
    diagnostics = [];
    ids = /* @__PURE__ */ new Map();
    instrumentIds = /* @__PURE__ */ new Set();
    navigationTargets = /* @__PURE__ */ new Set();
    pendingNavigationTargets = [];
    add(code, message, path, severity = "error") {
      this.diagnostics.push({ code, severity, message, ...path === void 0 ? {} : { path } });
    }
    checkId(value, path) {
      if (!isNonEmptyString(value)) {
        this.add("MISSING_ID", "A stable non-empty ID is required", path);
        return false;
      }
      const previous = this.ids.get(value);
      if (previous !== void 0) {
        this.add("DUPLICATE_ID", `ID ${value} is already used at ${previous}`, path);
        return false;
      }
      this.ids.set(value, path);
      return true;
    }
    checkFraction(value, path) {
      if (!isValidFraction(value)) {
        this.add("INVALID_FRACTION", "Expected a reduced fraction with a positive denominator", path);
        return false;
      }
      return true;
    }
    checkPitch(value, path) {
      if (!isValidPitch(value)) {
        this.add("INVALID_PITCH", "Pitch must be A-G with an alter from -2 to 2 and an octave from -1 to 9", path);
        return false;
      }
      return true;
    }
    checkWrittenDuration(value, path) {
      if (!isValidWrittenDuration(value)) {
        this.add("INVALID_WRITTEN_DURATION", "Written duration must have a supported base, 0-3 dots and a positive tuplet ratio", path);
        return false;
      }
      return true;
    }
    checkTie(value, path) {
      if (!isRecord(value)) {
        this.add("INVALID_TIE", "Tie must be an object", path);
        return false;
      }
      if (value.start !== void 0 && typeof value.start !== "boolean") {
        this.add("INVALID_TIE", "Tie start must be a boolean", path);
        return false;
      }
      if (value.stop !== void 0 && typeof value.stop !== "boolean") {
        this.add("INVALID_TIE", "Tie stop must be a boolean", path);
        return false;
      }
      if (value.start !== true && value.stop !== true) {
        this.add("INVALID_TIE", "Tie must set start or stop", path);
        return false;
      }
      return true;
    }
    checkTime(value, path) {
      if (!isRecord(value)) {
        this.add("INVALID_TIME_SIGNATURE", "Time signature must be an object", path);
        return false;
      }
      if (!isPositiveInteger(value.beats) || !BEAT_UNITS.has(value.beatUnit)) {
        this.add("INVALID_TIME_SIGNATURE", "Time signature needs positive beats and a supported beat unit", path);
        return false;
      }
      if (value.symbol !== void 0 && value.symbol !== "common" && value.symbol !== "cut") {
        this.add("INVALID_TIME_SIGNATURE", "Time symbol must be common or cut", path);
        return false;
      }
      return true;
    }
    checkClef(value, path) {
      if (!isRecord(value) || !CLEF_SIGNS.has(value.sign)) {
        this.add("INVALID_CLEF", "Clef sign is not supported", path);
        return false;
      }
      if (value.line !== void 0 && (!Number.isInteger(value.line) || value.line < 1 || value.line > 5)) {
        this.add("INVALID_CLEF", "Clef line must be 1-5", path);
        return false;
      }
      if (value.octaveChange !== void 0 && (!Number.isInteger(value.octaveChange) || value.octaveChange < -2 || value.octaveChange > 2)) {
        this.add("INVALID_CLEF", "Clef octave change must be -2 to 2", path);
        return false;
      }
      return true;
    }
    checkKey(value, path) {
      if (!isRecord(value) || !Number.isInteger(value.fifths) || value.fifths < -7 || value.fifths > 7) {
        this.add("INVALID_KEY_SIGNATURE", "Key signature fifths must be an integer from -7 to 7", path);
        return false;
      }
      if (value.mode !== void 0 && value.mode !== "major" && value.mode !== "minor") {
        this.add("INVALID_KEY_SIGNATURE", "Key mode must be major or minor", path);
        return false;
      }
      return true;
    }
    checkTempo(value, path) {
      if (!isRecord(value) || typeof value.beatsPerMinute !== "number" || !Number.isFinite(value.beatsPerMinute) || value.beatsPerMinute <= 0) {
        this.add("INVALID_TEMPO", "Tempo must have a positive beats-per-minute value", path);
        return false;
      }
      if (!BEAT_UNITS.has(value.beatUnit)) {
        this.add("INVALID_TEMPO", "Tempo beat unit is not supported", path);
        return false;
      }
      if (value.dots !== void 0 && (!Number.isInteger(value.dots) || value.dots < 0 || value.dots > 3)) {
        this.add("INVALID_TEMPO", "Tempo dots must be 0-3", path);
        return false;
      }
      return true;
    }
    checkDynamics(value, path) {
      if (!Array.isArray(value)) {
        this.add("INVALID_DYNAMIC", "Dynamics must be an array", path);
        return;
      }
      for (const [index, mark] of value.entries()) {
        if (!isRecord(mark) || !isNonEmptyString(mark.value)) {
          this.add("INVALID_DYNAMIC", "Dynamic mark needs a non-empty value", `${path}[${index}]`);
          continue;
        }
        if (mark.placement !== void 0 && mark.placement !== "above" && mark.placement !== "below") {
          this.add("INVALID_DYNAMIC", "Dynamic placement must be above or below", `${path}[${index}]`);
        }
      }
    }
    checkArticulations(value, path) {
      if (!Array.isArray(value) || value.some((entry) => !isNonEmptyString(entry))) {
        this.add("INVALID_ARTICULATION", "Articulations must be an array of non-empty strings", path);
      }
    }
    checkOrnaments(value, path) {
      if (!Array.isArray(value) || value.some((entry) => !isNonEmptyString(entry))) {
        this.add("INVALID_ORNAMENT", "Ornaments must be an array of non-empty strings", path);
      }
    }
    checkLyrics(value, path) {
      if (!Array.isArray(value)) {
        this.add("INVALID_LYRIC", "Lyrics must be an array", path);
        return;
      }
      for (const [index, lyric] of value.entries()) {
        if (!isRecord(lyric) || !isNonEmptyString(lyric.verse) || !isNonEmptyString(lyric.text)) {
          this.add("INVALID_LYRIC", "Lyric needs a non-empty verse and text", `${path}[${index}]`);
          continue;
        }
        if (lyric.syllabic !== void 0 && !["single", "begin", "middle", "end"].includes(lyric.syllabic)) {
          this.add("INVALID_LYRIC", "Lyric syllabic value is not supported", `${path}[${index}]`);
        }
        if (lyric.extend !== void 0 && typeof lyric.extend !== "boolean") {
          this.add("INVALID_LYRIC", "Lyric extend must be a boolean", `${path}[${index}]`);
        }
      }
    }
    checkGrace(value, path) {
      if (!isRecord(value)) {
        this.add("INVALID_GRACE_NOTE", "Grace note must be an object", path);
        return false;
      }
      if (value.slash !== void 0 && typeof value.slash !== "boolean") {
        this.add("INVALID_GRACE_NOTE", "Grace slash must be a boolean", path);
        return false;
      }
      for (const key of ["stealTimePrevious", "stealTimeFollowing", "makeTime"]) {
        const candidate = value[key];
        if (candidate !== void 0 && !this.checkFraction(candidate, `${path}.${key}`)) return false;
        if (candidate !== void 0 && candidate.numerator < 0) {
          this.add("INVALID_GRACE_NOTE", `${key} must not be negative`, `${path}.${key}`);
          return false;
        }
      }
      return true;
    }
    checkDirection(value, path, measureLength) {
      if (!isRecord(value)) {
        this.add("INVALID_DIRECTION", "Direction must be an object", path);
        return false;
      }
      this.checkId(value.id, `${path}.id`);
      if (!this.checkFraction(value.position, `${path}.position`)) return false;
      if (compareFractions(value.position, measureLength) > 0) this.add("INVALID_DIRECTION", "Direction position is after the measure end", `${path}.position`);
      if (!DIRECTION_KINDS.has(value.kind)) {
        this.add("INVALID_DIRECTION", "Direction kind is not supported", `${path}.kind`);
        return false;
      }
      if (!isNonEmptyString(value.value)) this.add("INVALID_DIRECTION", "Direction value must not be empty", `${path}.value`);
      if (value.placement !== void 0 && value.placement !== "above" && value.placement !== "below") this.add("INVALID_DIRECTION", "Direction placement must be above or below", `${path}.placement`);
      if (value.targetId !== void 0 && !isNonEmptyString(value.targetId)) this.add("INVALID_DIRECTION", "Direction targetId must not be empty", `${path}.targetId`);
      if (value.beatUnit !== void 0 && !BEAT_UNITS.has(value.beatUnit)) this.add("INVALID_DIRECTION", "Direction beat unit is not supported", `${path}.beatUnit`);
      if (value.beatUnitDots !== void 0 && (!Number.isInteger(value.beatUnitDots) || value.beatUnitDots < 0 || value.beatUnitDots > 3)) this.add("INVALID_DIRECTION", "Direction beat-unit dots must be 0-3", `${path}.beatUnitDots`);
      if (value.pedalType !== void 0 && !["start", "stop", "change", "continue"].includes(value.pedalType)) this.add("INVALID_DIRECTION", "Pedal type is not supported", `${path}.pedalType`);
      if (value.octaveShift !== void 0) {
        const shift = value.octaveShift;
        if (!isRecord(shift) || ![8, 15, 22].includes(shift.size) || shift.direction !== "up" && shift.direction !== "down") this.add("INVALID_DIRECTION", "Octave shift needs size 8/15/22 and up/down", `${path}.octaveShift`);
      }
      if (value.wedge !== void 0) {
        const wedge = value.wedge;
        if (!isRecord(wedge) || !["crescendo", "diminuendo", "stop"].includes(wedge.type)) this.add("INVALID_DIRECTION", "Wedge type is not supported", `${path}.wedge`);
      }
      if (value.kind === "navigation" && value.targetId !== void 0) this.navigationTargets.add(value.targetId);
      return true;
    }
    checkChordSymbol(value, path, measureLength) {
      if (!isRecord(value)) {
        this.add("INVALID_CHORD_SYMBOL", "Chord symbol must be an object", path);
        return false;
      }
      this.checkId(value.id, `${path}.id`);
      if (!this.checkFraction(value.position, `${path}.position`)) return false;
      if (compareFractions(value.position, measureLength) > 0) this.add("INVALID_CHORD_SYMBOL", "Chord symbol position is after the measure end", `${path}.position`);
      if (!isNonEmptyString(value.value)) this.add("INVALID_CHORD_SYMBOL", "Chord symbol value must not be empty", `${path}.value`);
      if (value.degrees !== void 0 && (!Array.isArray(value.degrees) || value.degrees.some((entry) => !isNonEmptyString(entry)))) this.add("INVALID_CHORD_SYMBOL", "Chord symbol degrees must be non-empty strings", `${path}.degrees`);
      return true;
    }
    checkBarline(value, path) {
      if (!isRecord(value) || !["left", "right", "middle"].includes(value.location)) {
        this.add("INVALID_BARLINE", "Barline location must be left, right or middle", path);
        return false;
      }
      if (value.repeat !== void 0) {
        const repeat = value.repeat;
        if (!isRecord(repeat) || repeat.direction !== "forward" && repeat.direction !== "backward") {
          this.add("INVALID_REPEAT", "Repeat direction must be forward or backward", `${path}.repeat`);
        } else if (repeat.times !== void 0 && !isPositiveInteger(repeat.times)) {
          this.add("INVALID_REPEAT_TIMES", "Repeat times must be a positive integer", `${path}.repeat.times`);
        }
      }
      if (value.ending !== void 0) {
        const ending = value.ending;
        if (!isRecord(ending) || !isNonEmptyString(ending.number) || !["start", "stop", "discontinue"].includes(ending.type)) {
          this.add("INVALID_ENDING", "Ending needs a non-empty number and start/stop/discontinue type", `${path}.ending`);
        }
      }
      return true;
    }
    checkNavigation(value, path) {
      if (!isRecord(value) || !NAVIGATION_KINDS.has(value.kind)) {
        this.add("INVALID_NAVIGATION", "Navigation kind is not supported", path);
        return false;
      }
      if (value.targetId !== void 0) {
        if (!isNonEmptyString(value.targetId)) this.add("INVALID_NAVIGATION", "Navigation targetId must not be empty", `${path}.targetId`);
        else this.pendingNavigationTargets.push({ targetId: value.targetId, path: `${path}.targetId` });
      }
      return true;
    }
    checkEvent(value, path, measureLength, transposition, instrumentIds, ties) {
      if (!isRecord(value)) {
        this.add("INVALID_DOCUMENT", "Event must be an object", path);
        return false;
      }
      if (!["note", "rest", "chord", "unpitched"].includes(value.kind)) {
        this.add("INVALID_EVENT", "Event kind is not supported", `${path}.kind`);
        return false;
      }
      this.checkId(value.id, `${path}.id`);
      const positionOk = this.checkFraction(value.position, `${path}.position`);
      const durationOk = this.checkFraction(value.duration, `${path}.duration`);
      const writtenOk = this.checkWrittenDuration(value.writtenDuration, `${path}.writtenDuration`);
      if (!positionOk || !durationOk || !writtenOk) return false;
      const position = value.position;
      const duration = value.duration;
      if (position.numerator < 0) this.add("INVALID_POSITION", "Event position must not be negative", `${path}.position`);
      if (duration.numerator <= 0) this.add("INVALID_DURATION", "Event duration must be positive", `${path}.duration`);
      try {
        const expected = writtenDurationToFraction(value.writtenDuration);
        if (!fractionEquals(duration, expected)) this.add("DURATION_MISMATCH", `Duration ${duration.numerator}/${duration.denominator} does not match the written duration ${expected.numerator}/${expected.denominator}`, `${path}.duration`);
      } catch {
        this.add("INVALID_WRITTEN_DURATION", "Written duration cannot be converted", `${path}.writtenDuration`);
      }
      const isGrace = value.kind === "note" && value.grace !== void 0;
      if (!isGrace && duration.numerator > 0 && compareFractions(addFractions(position, duration), measureLength) > 0) {
        this.add("MEASURE_OVERFLOW", "Event ends after the measure end", path);
      }
      if (value.kind === "note") {
        const note = value;
        if (this.checkPitch(note.pitch, `${path}.pitch`)) {
          this.checkSoundingPitch(note.soundingPitch, note.pitch, transposition, `${path}.soundingPitch`);
        }
        if (note.tie !== void 0) this.checkTie(note.tie, `${path}.tie`);
        if (note.grace !== void 0) this.checkGrace(note.grace, `${path}.grace`);
        if (note.dynamics !== void 0) this.checkDynamics(note.dynamics, `${path}.dynamics`);
        if (note.articulations !== void 0) this.checkArticulations(note.articulations, `${path}.articulations`);
        if (note.ornaments !== void 0) this.checkOrnaments(note.ornaments, `${path}.ornaments`);
        if (note.lyrics !== void 0) this.checkLyrics(note.lyrics, `${path}.lyrics`);
        this.recordTie(note.tie, `pitch:${isValidPitch(note.pitch) ? pitchName(note.pitch) : "unknown"}`, `${path}.tie`, ties);
      } else if (value.kind === "rest") {
        if (value.tie !== void 0) this.add("TIE_ON_REST", "A rest cannot carry a tie", `${path}.tie`);
      } else if (value.kind === "chord") {
        const chord = value;
        if (!Array.isArray(chord.tones) || chord.tones.length === 0) {
          this.add("INVALID_CHORD", "A chord needs at least one tone", `${path}.tones`);
        } else {
          for (const [index, tone] of chord.tones.entries()) {
            if (!isRecord(tone)) {
              this.add("INVALID_CHORD", "Chord tone must be an object", `${path}.tones[${index}]`);
              continue;
            }
            this.checkId(tone.id, `${path}.tones[${index}].id`);
            if (this.checkPitch(tone.pitch, `${path}.tones[${index}].pitch`)) {
              this.checkSoundingPitch(tone.soundingPitch, tone.pitch, transposition, `${path}.tones[${index}].soundingPitch`);
            }
            if (tone.tie !== void 0) this.checkTie(tone.tie, `${path}.tones[${index}].tie`);
            this.recordTie(tone.tie, `pitch:${isValidPitch(tone.pitch) ? pitchName(tone.pitch) : "unknown"}`, `${path}.tones[${index}].tie`, ties);
          }
        }
        if (chord.dynamics !== void 0) this.checkDynamics(chord.dynamics, `${path}.dynamics`);
        if (chord.articulations !== void 0) this.checkArticulations(chord.articulations, `${path}.articulations`);
        if (chord.ornaments !== void 0) this.checkOrnaments(chord.ornaments, `${path}.ornaments`);
        if (chord.lyrics !== void 0) this.checkLyrics(chord.lyrics, `${path}.lyrics`);
      } else {
        const unpitched = value;
        if (!isNonEmptyString(unpitched.instrumentId)) this.add("MISSING_INSTRUMENT", "Unpitched note needs an instrument identity", `${path}.instrumentId`);
        else if (!instrumentIds.has(unpitched.instrumentId)) this.add("BROKEN_INSTRUMENT_REFERENCE", `Instrument ${unpitched.instrumentId} is not declared`, `${path}.instrumentId`);
        if (unpitched.tie !== void 0) this.checkTie(unpitched.tie, `${path}.tie`);
        this.recordTie(unpitched.tie, `instrument:${unpitched.instrumentId}`, `${path}.tie`, ties);
        if (unpitched.dynamics !== void 0) this.checkDynamics(unpitched.dynamics, `${path}.dynamics`);
        if (unpitched.articulations !== void 0) this.checkArticulations(unpitched.articulations, `${path}.articulations`);
        if (unpitched.ornaments !== void 0) this.checkOrnaments(unpitched.ornaments, `${path}.ornaments`);
        if (unpitched.lyrics !== void 0) this.checkLyrics(unpitched.lyrics, `${path}.lyrics`);
      }
      return true;
    }
    checkSoundingPitch(value, written, transposition, path) {
      if (value === void 0) {
        if (transposition !== void 0) this.add("MISSING_SOUNDING_PITCH", "A transposing instrument note needs a sounding pitch", path);
        return;
      }
      if (!this.checkPitch(value, path)) return;
      const expected = transposition === void 0 ? written : transposePitch(written, transposition);
      if (!samePitch(value, expected)) this.add("SOUNDING_PITCH_MISMATCH", `Sounding pitch should be ${pitchName(expected)}`, path);
    }
    recordTie(value, key, path, ties) {
      if (!isRecord(value) || value.start !== true && value.stop !== true) return;
      const stack = ties.get(key) ?? [];
      if (value.stop === true) {
        const previous = stack.pop();
        if (previous === void 0) this.add("UNMATCHED_TIE_STOP", "Tie stop has no matching tie start", path);
      }
      if (value.start === true) stack.push(path);
      ties.set(key, stack);
    }
    checkMeasure(value, path, currentTime, transposition, instrumentIds, pendingTies, endingState) {
      if (!isRecord(value)) {
        this.add("INVALID_DOCUMENT", "Measure must be an object", path);
        return { time: currentTime, length: fraction(currentTime.beats, currentTime.beatUnit) };
      }
      this.checkId(value.id, `${path}.id`);
      if (!isNonEmptyString(value.number)) this.add("INVALID_MEASURE", "Measure number must not be empty", `${path}.number`);
      let time = currentTime;
      if (value.attributes !== void 0) {
        const attributes = value.attributes;
        if (!isRecord(attributes)) this.add("INVALID_ATTRIBUTES", "Measure attributes must be an object", `${path}.attributes`);
        else {
          if (attributes.time !== void 0 && this.checkTime(attributes.time, `${path}.attributes.time`)) time = attributes.time;
          if (attributes.clef !== void 0) this.checkClef(attributes.clef, `${path}.attributes.clef`);
          if (attributes.key !== void 0) this.checkKey(attributes.key, `${path}.attributes.key`);
          if (attributes.tempo !== void 0) this.checkTempo(attributes.tempo, `${path}.attributes.tempo`);
        }
      }
      let length = fraction(time.beats, time.beatUnit);
      if (value.length !== void 0) {
        if (this.checkFraction(value.length, `${path}.length`) && value.length.numerator > 0) length = value.length;
        else this.add("INVALID_MEASURE_LENGTH", "Measure length must be a positive fraction", `${path}.length`);
      }
      if (!Array.isArray(value.voices)) {
        this.add("INVALID_MEASURE", "Measure voices must be an array", `${path}.voices`);
        return { time, length };
      }
      for (const [voiceIndex, voice] of value.voices.entries()) {
        if (!isRecord(voice)) {
          this.add("INVALID_VOICE", "Voice must be an object", `${path}.voices[${voiceIndex}]`);
          continue;
        }
        this.checkId(voice.id, `${path}.voices[${voiceIndex}].id`);
        if (!isPositiveInteger(voice.number)) this.add("INVALID_VOICE", "Voice number must be a positive integer", `${path}.voices[${voiceIndex}].number`);
        if (!Array.isArray(voice.events)) {
          this.add("INVALID_VOICE", "Voice events must be an array", `${path}.voices[${voiceIndex}].events`);
          continue;
        }
        const tieMap = pendingTies.get(String(voice.number)) ?? /* @__PURE__ */ new Map();
        pendingTies.set(String(voice.number), tieMap);
        let previousPosition;
        let previousEnd;
        for (const [eventIndex, event] of voice.events.entries()) {
          const eventPath = `${path}.voices[${voiceIndex}].events[${eventIndex}]`;
          this.checkEvent(event, eventPath, length, transposition, instrumentIds, tieMap);
          if (!isRecord(event) || !isValidFraction(event.position) || !isValidFraction(event.duration)) continue;
          const isGrace = event.kind === "note" && event.grace !== void 0;
          if (isGrace) continue;
          const position = event.position;
          if (previousPosition !== void 0 && compareFractions(position, previousPosition) < 0) this.add("EVENT_ORDER", "Events must be in position order", `${eventPath}.position`);
          if (previousEnd !== void 0 && compareFractions(position, previousEnd) < 0) this.add("VOICE_OVERLAP", "Voice events overlap", `${eventPath}.position`);
          previousPosition = position;
          previousEnd = addFractions(position, event.duration);
        }
      }
      if (Array.isArray(value.barlines)) for (const [index, barline] of value.barlines.entries()) {
        this.checkBarline(barline, `${path}.barlines[${index}]`);
        if (isRecord(barline) && isRecord(barline.repeat) && barline.repeat.direction === "backward" && !endingState.forwardSeen.value) this.add("REPEAT_WITHOUT_START", "A backward repeat has no earlier forward repeat", `${path}.barlines[${index}].repeat`);
        if (isRecord(barline) && isRecord(barline.repeat) && barline.repeat.direction === "forward") endingState.forwardSeen.value = true;
        if (isRecord(barline) && isRecord(barline.ending) && isNonEmptyString(barline.ending.number) && (barline.ending.type === "start" || barline.ending.type === "stop" || barline.ending.type === "discontinue")) {
          const number2 = barline.ending.number;
          if (barline.ending.type === "start") endingState.active.add(number2);
          else if (!endingState.active.delete(number2)) this.add("ENDING_WITHOUT_START", `Ending ${number2} stops without a start`, `${path}.barlines[${index}].ending`);
        }
      }
      if (Array.isArray(value.directions)) for (const [index, direction] of value.directions.entries()) this.checkDirection(direction, `${path}.directions[${index}]`, length);
      if (Array.isArray(value.chordSymbols)) for (const [index, symbol] of value.chordSymbols.entries()) this.checkChordSymbol(symbol, `${path}.chordSymbols[${index}]`, length);
      if (Array.isArray(value.navigation)) for (const [index, control] of value.navigation.entries()) this.checkNavigation(control, `${path}.navigation[${index}]`);
      return { time, length };
    }
  };
  function validateInstrument(value, path, validator, instrumentIds) {
    if (!isRecord(value)) {
      validator.add("INVALID_DOCUMENT", "Instrument must be an object", path);
      return;
    }
    validator.checkId(value.id, `${path}.id`);
    if (isNonEmptyString(value.id)) instrumentIds.add(value.id);
    if (!isNonEmptyString(value.name)) validator.add("INVALID_INSTRUMENT", "Instrument name must not be empty", `${path}.name`);
    if (value.percussion !== void 0 && typeof value.percussion !== "boolean") validator.add("INVALID_INSTRUMENT", "Instrument percussion must be a boolean", `${path}.percussion`);
    if (value.transposition !== void 0) {
      if (!isRecord(value.transposition) || !Number.isInteger(value.transposition.chromatic)) {
        validator.add("INVALID_TRANSPOSITION", "Transposition needs an integer chromatic value", `${path}.transposition`);
      } else if (value.transposition.diatonic !== void 0 && !Number.isInteger(value.transposition.diatonic)) {
        validator.add("INVALID_TRANSPOSITION", "Transposition diatonic value must be an integer", `${path}.transposition.diatonic`);
      }
    }
  }
  function validateStaff(value, path, validator, instrumentIds, transposition) {
    if (!isRecord(value)) {
      validator.add("INVALID_DOCUMENT", "Staff must be an object", path);
      return;
    }
    validator.checkId(value.id, `${path}.id`);
    if (!isPositiveInteger(value.number)) validator.add("INVALID_STAFF", "Staff number must be a positive integer", `${path}.number`);
    if (value.lines !== void 0 && (!Number.isInteger(value.lines) || value.lines < 1 || value.lines > 20)) validator.add("INVALID_STAFF", "Staff lines must be 1-20", `${path}.lines`);
    if (!Array.isArray(value.measures)) {
      validator.add("INVALID_STAFF", "Staff measures must be an array", `${path}.measures`);
      return;
    }
    let currentTime = { beats: 4, beatUnit: 4 };
    let timeSeen = false;
    const pendingTies = /* @__PURE__ */ new Map();
    const endingState = { active: /* @__PURE__ */ new Set(), forwardSeen: { value: false } };
    for (const [index, measure] of value.measures.entries()) {
      if (isRecord(measure) && isRecord(measure.attributes) && measure.attributes.time !== void 0) timeSeen = true;
      const result = validator.checkMeasure(measure, `${path}.measures[${index}]`, currentTime, transposition, instrumentIds, pendingTies, endingState);
      currentTime = result.time;
      if (index === 0 && !timeSeen) validator.add("MISSING_TIME_SIGNATURE", "No time signature; 4/4 is used", `${path}.measures[0]`, "warning");
    }
    if (endingState.active.size > 0) for (const number2 of endingState.active) validator.add("ENDING_WITHOUT_STOP", `Ending ${number2} has no stop`, path);
    for (const [voice, ties] of pendingTies) for (const [key, paths] of ties) for (const tiePath of paths) validator.add("UNMATCHED_TIE_START", `Tie start in voice ${voice} for ${key} has no stop`, tiePath);
  }
  function validateScore(score) {
    const validator = new Validator();
    const root = score;
    if (!isRecord(root)) {
      validator.add("INVALID_DOCUMENT", "Score must be an object");
      return validator.diagnostics;
    }
    validator.checkId(root.id, "id");
    if (root.schemaVersion !== 1) validator.add("UNSUPPORTED_SCHEMA_VERSION", "Only schema version 1 is supported", "schemaVersion");
    if (!Array.isArray(root.instruments)) {
      validator.add("INVALID_DOCUMENT", "Score instruments must be an array", "instruments");
    }
    const instrumentIds = /* @__PURE__ */ new Set();
    if (Array.isArray(root.instruments)) for (const [index, instrument] of root.instruments.entries()) validateInstrument(instrument, `instruments[${index}]`, validator, instrumentIds);
    if (!Array.isArray(root.parts)) {
      validator.add("INVALID_DOCUMENT", "Score parts must be an array", "parts");
      return validator.diagnostics;
    }
    for (const [partIndex, part] of root.parts.entries()) {
      const path = `parts[${partIndex}]`;
      if (!isRecord(part)) {
        validator.add("INVALID_DOCUMENT", "Part must be an object", path);
        continue;
      }
      validator.checkId(part.id, `${path}.id`);
      if (!isNonEmptyString(part.name)) validator.add("INVALID_PART", "Part name must not be empty", `${path}.name`);
      let transposition;
      if (part.instrumentId !== void 0) {
        if (!isNonEmptyString(part.instrumentId)) validator.add("INVALID_PART", "Part instrumentId must not be empty", `${path}.instrumentId`);
        else if (!instrumentIds.has(part.instrumentId)) validator.add("BROKEN_INSTRUMENT_REFERENCE", `Instrument ${part.instrumentId} is not declared`, `${path}.instrumentId`);
        else {
          const instrument = root.instruments.find((candidate) => candidate.id === part.instrumentId);
          transposition = instrument?.transposition;
        }
      }
      if (!Array.isArray(part.staves)) {
        validator.add("INVALID_PART", "Part staves must be an array", `${path}.staves`);
        continue;
      }
      for (const [staffIndex, staff] of part.staves.entries()) validateStaff(staff, `${path}.staves[${staffIndex}]`, validator, instrumentIds, transposition);
    }
    for (const pending of validator.pendingNavigationTargets) {
      if (!validator.navigationTargets.has(pending.targetId)) validator.add("BROKEN_NAVIGATION_TARGET", `Navigation target ${pending.targetId} is not declared`, pending.path);
    }
    return validator.diagnostics;
  }

  // src/serialize.ts
  var ScoreSerializationError = class extends Error {
    diagnostics;
    constructor(diagnostics) {
      super("Score has validation errors and cannot be serialized");
      this.name = "ScoreSerializationError";
      this.diagnostics = diagnostics;
    }
  };
  function isRecord2(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  function canonicalize(value) {
    if (Array.isArray(value)) return value.map(canonicalize);
    if (isRecord2(value)) {
      const result = {};
      for (const key of Object.keys(value).sort()) result[key] = canonicalize(value[key]);
      return result;
    }
    return value;
  }
  function serializeScore(score) {
    const diagnostics = validateScore(score);
    const errors = diagnostics.filter((diagnostic3) => diagnostic3.severity === "error");
    if (errors.length > 0) throw new ScoreSerializationError(diagnostics);
    return `${JSON.stringify(canonicalize(score), null, 2)}
`;
  }
  function deserializeScore(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { diagnostics: [{ code: "INVALID_JSON", severity: "error", message: "Score JSON could not be parsed" }] };
    }
    if (!isRecord2(parsed)) {
      return { diagnostics: [{ code: "INVALID_DOCUMENT", severity: "error", message: "Score JSON must contain an object" }] };
    }
    if (parsed.schemaVersion !== 1) {
      return { diagnostics: [{ code: "UNSUPPORTED_SCHEMA_VERSION", severity: "error", message: "Only schema version 1 is supported" }] };
    }
    try {
      const score = parsed;
      const diagnostics = validateScore(score);
      return { score, diagnostics };
    } catch {
      return { diagnostics: [{ code: "INVALID_DOCUMENT", severity: "error", message: "Score JSON has an invalid shape" }] };
    }
  }

  // src/read/types.ts
  var READER_VERSION = "0.2.0";
  var DEFAULT_LIMITS = {
    maxInputBytes: 32 * 1024 * 1024,
    maxXmlDepth: 100,
    maxXmlNodes: 2e5,
    maxXmlTextBytes: 16 * 1024 * 1024,
    maxZipEntries: 2e3,
    maxZipUncompressedBytes: 64 * 1024 * 1024,
    maxMeasures: 1e4,
    maxEvents: 5e5,
    maxMidiTracks: 128,
    maxMidiEvents: 1e6,
    maxMidiTicks: 2e9,
    maxAbcLines: 1e4,
    maxAbcLineLength: 1e4
  };
  function resolveOptions(options) {
    return {
      ...options?.filename === void 0 ? {} : { filename: options.filename },
      maxInputBytes: options?.maxInputBytes ?? DEFAULT_LIMITS.maxInputBytes,
      maxXmlDepth: options?.maxXmlDepth ?? DEFAULT_LIMITS.maxXmlDepth,
      maxXmlNodes: options?.maxXmlNodes ?? DEFAULT_LIMITS.maxXmlNodes,
      maxXmlTextBytes: options?.maxXmlTextBytes ?? DEFAULT_LIMITS.maxXmlTextBytes,
      maxZipEntries: options?.maxZipEntries ?? DEFAULT_LIMITS.maxZipEntries,
      maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? DEFAULT_LIMITS.maxZipUncompressedBytes,
      maxMeasures: options?.maxMeasures ?? DEFAULT_LIMITS.maxMeasures,
      maxEvents: options?.maxEvents ?? DEFAULT_LIMITS.maxEvents,
      maxMidiTracks: options?.maxMidiTracks ?? DEFAULT_LIMITS.maxMidiTracks,
      maxMidiEvents: options?.maxMidiEvents ?? DEFAULT_LIMITS.maxMidiEvents,
      maxMidiTicks: options?.maxMidiTicks ?? DEFAULT_LIMITS.maxMidiTicks,
      maxAbcLines: options?.maxAbcLines ?? DEFAULT_LIMITS.maxAbcLines,
      maxAbcLineLength: options?.maxAbcLineLength ?? DEFAULT_LIMITS.maxAbcLineLength
    };
  }
  function loss(code, message, path) {
    return { code, message, ...path === void 0 ? {} : { path } };
  }
  function diagnostic(code, message, path, severity = "error") {
    return { code, severity, message, ...path === void 0 ? {} : { path } };
  }

  // src/read/xml.ts
  var XmlError = class extends Error {
    code;
    path;
    constructor(code, message, path) {
      super(message);
      this.name = "XmlError";
      this.code = code;
      this.path = path;
    }
  };
  function localName(name) {
    const index = name.lastIndexOf(":");
    return index >= 0 ? name.slice(index + 1) : name;
  }
  function decodeEntities(text) {
    let result = "";
    let index = 0;
    while (index < text.length) {
      const amp = text.indexOf("&", index);
      if (amp < 0) {
        result += text.slice(index);
        break;
      }
      result += text.slice(index, amp);
      const semi = text.indexOf(";", amp + 1);
      if (semi < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML entity");
      const entity = text.slice(amp + 1, semi);
      const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
      if (entity in named) {
        result += named[entity];
      } else if (/^#\d+$/.test(entity)) {
        const codePoint = Number(entity.slice(1));
        if (!Number.isFinite(codePoint) || codePoint > 1114111) throw new XmlError("MALFORMED_XML", "Invalid numeric XML entity");
        result += String.fromCodePoint(codePoint);
      } else if (/^#x[0-9a-fA-F]+$/.test(entity)) {
        const codePoint = Number.parseInt(entity.slice(2), 16);
        if (!Number.isFinite(codePoint) || codePoint > 1114111) throw new XmlError("MALFORMED_XML", "Invalid numeric XML entity");
        result += String.fromCodePoint(codePoint);
      } else {
        throw new XmlError("MALFORMED_XML", `Unknown XML entity &${entity};`);
      }
      index = semi + 1;
    }
    return result;
  }
  var Parser = class {
    source;
    maxDepth;
    maxNodes;
    maxTextBytes;
    position = 0;
    nodes = 0;
    textBytes = 0;
    constructor(source, options) {
      this.source = source;
      this.maxDepth = options.maxDepth ?? 100;
      this.maxNodes = options.maxNodes ?? 2e5;
      this.maxTextBytes = options.maxTextBytes ?? 16 * 1024 * 1024;
    }
    parse() {
      if (this.source.charCodeAt(0) === 65279) this.position = 1;
      this.skipMisc();
      if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", "XML document is empty");
      if (this.source[this.position] !== "<") throw new XmlError("MALFORMED_XML", "XML document must start with an element");
      const root = this.parseElement(0);
      this.skipMisc();
      if (this.position < this.source.length) throw new XmlError("MALFORMED_XML", "Unexpected content after the root element");
      return root;
    }
    skipMisc() {
      for (; ; ) {
        while (this.position < this.source.length && /\s/.test(this.source[this.position])) this.position += 1;
        if (this.source.startsWith("<!--", this.position)) {
          const end = this.source.indexOf("-->", this.position + 4);
          if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML comment");
          this.position = end + 3;
          continue;
        }
        if (this.source.startsWith("<?", this.position)) {
          const end = this.source.indexOf("?>", this.position + 2);
          if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated processing instruction");
          this.position = end + 2;
          continue;
        }
        if (this.source.startsWith("<!DOCTYPE", this.position)) {
          throw new XmlError("UNSAFE_XML_DOCTYPE", "DOCTYPE declarations are not accepted");
        }
        if (this.source.startsWith("<!ENTITY", this.position)) {
          throw new XmlError("UNSAFE_XML_ENTITY", "Entity declarations are not accepted");
        }
        return;
      }
    }
    parseElement(depth) {
      if (depth > this.maxDepth) throw new XmlError("XML_TOO_DEEP", "XML nesting is too deep");
      if (this.source[this.position] !== "<") throw new XmlError("MALFORMED_XML", "Expected an element");
      if (this.source.startsWith("</", this.position)) throw new XmlError("MALFORMED_XML", "Unexpected closing tag");
      if (this.source.startsWith("<!", this.position)) {
        if (this.source.startsWith("<![CDATA[", this.position)) throw new XmlError("MALFORMED_XML", "CDATA cannot start an element");
        throw new XmlError("MALFORMED_XML", "Unexpected declaration");
      }
      this.position += 1;
      const name = this.parseName();
      const attributes = this.parseAttributes();
      this.nodes += 1;
      if (this.nodes > this.maxNodes) throw new XmlError("XML_TOO_MANY_NODES", "XML has too many nodes");
      if (this.source.startsWith("/>", this.position)) {
        this.position += 2;
        return { name, attributes, children: [], text: "" };
      }
      if (this.source[this.position] !== ">") throw new XmlError("MALFORMED_XML", `Expected > after <${name}>`);
      this.position += 1;
      const children2 = [];
      let text = "";
      for (; ; ) {
        if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", `Unclosed element <${name}>`);
        if (this.source.startsWith("</", this.position)) {
          this.position += 2;
          const closeName = this.parseName();
          if (closeName !== name) throw new XmlError("MALFORMED_XML", `Mismatched closing tag </${closeName}> for <${name}>`);
          while (this.position < this.source.length && /\s/.test(this.source[this.position])) this.position += 1;
          if (this.source[this.position] !== ">") throw new XmlError("MALFORMED_XML", "Expected > after closing tag");
          this.position += 1;
          return { name, attributes, children: children2, text };
        }
        if (this.source.startsWith("<!--", this.position)) {
          const end2 = this.source.indexOf("-->", this.position + 4);
          if (end2 < 0) throw new XmlError("MALFORMED_XML", "Unterminated XML comment");
          this.position = end2 + 3;
          continue;
        }
        if (this.source.startsWith("<![CDATA[", this.position)) {
          const end2 = this.source.indexOf("]]>", this.position + 9);
          if (end2 < 0) throw new XmlError("MALFORMED_XML", "Unterminated CDATA section");
          const value = this.source.slice(this.position + 9, end2);
          this.addText(value.length);
          text += value;
          this.position = end2 + 3;
          continue;
        }
        if (this.source.startsWith("<?", this.position)) {
          const end2 = this.source.indexOf("?>", this.position + 2);
          if (end2 < 0) throw new XmlError("MALFORMED_XML", "Unterminated processing instruction");
          this.position = end2 + 2;
          continue;
        }
        if (this.source[this.position] === "<") {
          children2.push(this.parseElement(depth + 1));
          continue;
        }
        const next = this.source.indexOf("<", this.position);
        const end = next < 0 ? this.source.length : next;
        const raw = this.source.slice(this.position, end);
        const decoded = decodeEntities(raw);
        this.addText(decoded.length);
        text += decoded;
        this.position = end;
      }
    }
    parseName() {
      const start = this.position;
      if (this.position >= this.source.length || !/[A-Za-z_]/.test(this.source[this.position])) throw new XmlError("MALFORMED_XML", "Invalid XML name");
      this.position += 1;
      while (this.position < this.source.length && /[A-Za-z0-9_.:-]/.test(this.source[this.position])) this.position += 1;
      return localName(this.source.slice(start, this.position));
    }
    parseAttributes() {
      const attributes = {};
      for (; ; ) {
        while (this.position < this.source.length && /\s/.test(this.source[this.position])) this.position += 1;
        if (this.position >= this.source.length) throw new XmlError("MALFORMED_XML", "Unterminated start tag");
        if (this.source[this.position] === ">" || this.source.startsWith("/>", this.position)) return attributes;
        const name = this.parseName();
        while (this.position < this.source.length && /\s/.test(this.source[this.position])) this.position += 1;
        if (this.source[this.position] !== "=") throw new XmlError("MALFORMED_XML", `Expected = after attribute ${name}`);
        this.position += 1;
        while (this.position < this.source.length && /\s/.test(this.source[this.position])) this.position += 1;
        const quote = this.source[this.position];
        if (quote !== '"' && quote !== "'") throw new XmlError("MALFORMED_XML", "Attribute value must be quoted");
        this.position += 1;
        const end = this.source.indexOf(quote, this.position);
        if (end < 0) throw new XmlError("MALFORMED_XML", "Unterminated attribute value");
        const value = decodeEntities(this.source.slice(this.position, end));
        this.position = end + 1;
        if (name in attributes) throw new XmlError("MALFORMED_XML", `Duplicate attribute ${name}`);
        attributes[name] = value;
      }
    }
    addText(length) {
      this.textBytes += length;
      if (this.textBytes > this.maxTextBytes) throw new XmlError("XML_TOO_LARGE", "XML text is too large");
    }
  };
  function parseXml(source, options = {}) {
    try {
      return { root: new Parser(source, options).parse(), diagnostics: [] };
    } catch (error) {
      if (error instanceof XmlError) return { diagnostics: [diagnostic(error.code, error.message, error.path)] };
      return { diagnostics: [diagnostic("MALFORMED_XML", "XML parsing failed")] };
    }
  }
  function child(node, name) {
    return node?.children.find((candidate) => candidate.name === name);
  }
  function children(node, name) {
    return node === void 0 ? [] : node.children.filter((candidate) => candidate.name === name);
  }
  function textOf(node) {
    return node?.text.trim() ?? "";
  }
  function numberText(node) {
    const text = textOf(node);
    if (text.length === 0) return void 0;
    const value = Number(text);
    return Number.isFinite(value) ? value : void 0;
  }

  // node_modules/fflate/esm/browser.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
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
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = (function(cd, mb, r) {
    var s = cd.length;
    var i2 = 0;
    var l = new u16(mb);
    for (; i2 < s; ++i2) {
      if (cd[i2])
        ++l[cd[i2] - 1];
    }
    var le = new u16(mb);
    for (i2 = 1; i2 < mb; ++i2) {
      le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          var sv = i2 << 4 | cd[i2];
          var r_1 = mb - cd[i2];
          var v = le[cd[i2] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i2 = 0; i2 < s; ++i2) {
        if (cd[i2]) {
          co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
        }
      }
    }
    return co;
  });
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
  var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
  var max = function(a) {
    var m = a[0];
    for (var i2 = 1; i2 < a.length; ++i2) {
      if (a[i2] > m)
        m = a[i2];
    }
    return m;
  };
  var bits = function(d, p, m) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
  };
  var bits16 = function(d, p) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
  };
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var inflt = function(dat, st, buf, dict) {
    var sl = dat.length, dl = dict ? dict.length : 0;
    if (!sl || st.f && !st.l)
      return buf || new u8(0);
    var noBuf = !buf;
    var resize = noBuf || st.i != 2;
    var noSt = st.i;
    if (noBuf)
      buf = new u8(sl * 3);
    var cbuf = function(l2) {
      var bl = buf.length;
      if (l2 > bl) {
        var nbuf = new u8(Math.max(bl * 2, l2));
        nbuf.set(buf);
        buf = nbuf;
      }
    };
    var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
    var tbts = sl * 8;
    do {
      if (!lm) {
        final = bits(dat, pos, 1);
        var type = bits(dat, pos + 1, 3);
        pos += 3;
        if (!type) {
          var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
          if (t > sl) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + l);
          buf.set(dat.subarray(s, t), bt);
          st.b = bt += l, st.p = pos = t * 8, st.f = final;
          continue;
        } else if (type == 1)
          lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
        else if (type == 2) {
          var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
          var tl = hLit + bits(dat, pos + 5, 31) + 1;
          pos += 14;
          var ldt = new u8(tl);
          var clt = new u8(19);
          for (var i2 = 0; i2 < hcLen; ++i2) {
            clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
          }
          pos += hcLen * 3;
          var clb = max(clt), clbmsk = (1 << clb) - 1;
          var clm = hMap(clt, clb, 1);
          for (var i2 = 0; i2 < tl; ) {
            var r = clm[bits(dat, pos, clbmsk)];
            pos += r & 15;
            var s = r >> 4;
            if (s < 16) {
              ldt[i2++] = s;
            } else {
              var c = 0, n = 0;
              if (s == 16)
                n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
              else if (s == 17)
                n = 3 + bits(dat, pos, 7), pos += 3;
              else if (s == 18)
                n = 11 + bits(dat, pos, 127), pos += 7;
              while (n--)
                ldt[i2++] = c;
            }
          }
          var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
          lbt = max(lt);
          dbt = max(dt);
          lm = hMap(lt, lbt, 1);
          dm = hMap(dt, dbt, 1);
        } else
          err(1);
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
      }
      if (resize)
        cbuf(bt + 131072);
      var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
      var lpos = pos;
      for (; ; lpos = pos) {
        var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
        pos += c & 15;
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (!c)
          err(2);
        if (sym < 256)
          buf[bt++] = sym;
        else if (sym == 256) {
          lpos = pos, lm = null;
          break;
        } else {
          var add = sym - 254;
          if (sym > 264) {
            var i2 = sym - 257, b = fleb[i2];
            add = bits(dat, pos, (1 << b) - 1) + fl[i2];
            pos += b;
          }
          var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
          if (!d)
            err(3);
          pos += d & 15;
          var dt = fd[dsym];
          if (dsym > 3) {
            var b = fdeb[dsym];
            dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
          }
          if (pos > tbts) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + 131072);
          var end = bt + add;
          if (bt < dt) {
            var shift = dl - dt, dend = Math.min(dt, end);
            if (shift + bt < 0)
              err(3);
            for (; bt < dend; ++bt)
              buf[bt] = dict[shift + bt];
          }
          for (; bt < end; ++bt)
            buf[bt] = buf[bt - dt];
        }
      }
      st.l = lm, st.p = lpos, st.b = bt, st.f = final;
      if (lm)
        final = 1, st.m = lbt, st.d = dm, st.n = dbt;
    } while (!final);
    return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
  };
  var et = /* @__PURE__ */ new u8(0);
  function inflateSync(data, opts) {
    return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
  }
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }

  // src/read/zip.ts
  var EOCD_SIGNATURE = 101010256;
  var CENTRAL_SIGNATURE = 33639248;
  var LOCAL_SIGNATURE = 67324752;
  function safeEntryName(name) {
    if (name.length === 0 || name.length > 512 || name.includes("\0")) return false;
    if (name.startsWith("/") || name.startsWith("\\") || /^[A-Za-z]:/.test(name)) return false;
    const normalized = name.replace(/\\/g, "/");
    return !normalized.split("/").some((segment) => segment === "..");
  }
  function readZip(bytes, limits) {
    const diagnostics = [];
    const losses = [];
    const entries = /* @__PURE__ */ new Map();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u162 = (offset) => view.getUint16(offset, true);
    const u32 = (offset) => view.getUint32(offset, true);
    let eocd = -1;
    const minimum = Math.max(0, bytes.length - 22 - 65535);
    for (let offset = bytes.length - 22; offset >= minimum; offset -= 1) {
      if (u32(offset) === EOCD_SIGNATURE) {
        eocd = offset;
        break;
      }
    }
    if (eocd < 0) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP end-of-central-directory record was not found"));
      return { entries, diagnostics, losses };
    }
    const entryCount = u162(eocd + 10);
    const centralSize = u32(eocd + 12);
    const centralOffset = u32(eocd + 16);
    if (entryCount === 65535 || centralSize === 4294967295 || centralOffset === 4294967295) {
      diagnostics.push(diagnostic("UNSUPPORTED_ZIP64", "ZIP64 archives are not supported"));
      return { entries, diagnostics, losses };
    }
    if (centralOffset + centralSize > bytes.length) {
      diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP central directory extends past the archive"));
      return { entries, diagnostics, losses };
    }
    if (entryCount > limits.maxEntries) {
      diagnostics.push(diagnostic("TOO_MANY_ENTRIES", `ZIP has more than ${limits.maxEntries} entries`));
      return { entries, diagnostics, losses };
    }
    let totalUncompressed = 0;
    let position = centralOffset;
    for (let index = 0; index < entryCount; index += 1) {
      if (position + 46 > bytes.length || u32(position) !== CENTRAL_SIGNATURE) {
        diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP central directory entry is malformed"));
        break;
      }
      const method = u162(position + 10);
      const compressedSize = u32(position + 20);
      const uncompressedSize = u32(position + 24);
      const nameLength = u162(position + 28);
      const extraLength = u162(position + 30);
      const commentLength = u162(position + 32);
      const localOffset = u32(position + 42);
      const nameStart = position + 46;
      const nameEnd = nameStart + nameLength;
      if (nameEnd > bytes.length) {
        diagnostics.push(diagnostic("MALFORMED_ZIP", "ZIP entry name extends past the archive"));
        break;
      }
      const name = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(nameStart, nameEnd));
      position = nameEnd + extraLength + commentLength;
      if (!safeEntryName(name)) {
        diagnostics.push(diagnostic("UNSAFE_ARCHIVE_PATH", `Unsafe ZIP entry path ${name}`, name));
        continue;
      }
      totalUncompressed += uncompressedSize;
      if (totalUncompressed > limits.maxUncompressedBytes) {
        diagnostics.push(diagnostic("ARCHIVE_TOO_LARGE", `ZIP expands beyond ${limits.maxUncompressedBytes} bytes`));
        break;
      }
      if (uncompressedSize > 1024 * 1024 && compressedSize > 0 && uncompressedSize / compressedSize > 1e3) {
        diagnostics.push(diagnostic("ARCHIVE_BOMB", `ZIP entry ${name} has a suspicious compression ratio`, name));
        continue;
      }
      if (localOffset + 30 > bytes.length || u32(localOffset) !== LOCAL_SIGNATURE) {
        diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP local header for ${name} is malformed`, name));
        continue;
      }
      const localNameLength = u162(localOffset + 26);
      const localExtraLength = u162(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > bytes.length) {
        diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP data for ${name} extends past the archive`, name));
        continue;
      }
      let data;
      try {
        if (method === 0) {
          data = bytes.slice(dataStart, dataEnd);
        } else if (method === 8) {
          data = inflateSync(bytes.subarray(dataStart, dataEnd));
        } else {
          diagnostics.push(diagnostic("UNSUPPORTED_ZIP_METHOD", `ZIP compression method ${method} is not supported`, name));
          continue;
        }
      } catch {
        diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP data for ${name} could not be decompressed`, name));
        continue;
      }
      if (data.length !== uncompressedSize) {
        diagnostics.push(diagnostic("MALFORMED_ZIP", `ZIP entry ${name} has an unexpected uncompressed size`, name));
        continue;
      }
      entries.set(name, { name, data, method, compressedSize, uncompressedSize });
    }
    if (entries.size === 0 && diagnostics.length === 0) losses.push(loss("EMPTY_ARCHIVE", "The ZIP archive contains no readable entries"));
    return { entries, diagnostics, losses };
  }

  // src/read/detect.ts
  function isZip(bytes) {
    return bytes.length >= 4 && bytes[0] === 80 && bytes[1] === 75 && (bytes[2] === 3 || bytes[2] === 5 || bytes[2] === 7);
  }
  function toBytes(input) {
    return typeof input === "string" ? new TextEncoder().encode(input) : input;
  }
  function decode(bytes) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return void 0;
    }
  }
  function firstElementName(text) {
    let position = 0;
    if (text.charCodeAt(0) === 65279) position = 1;
    for (; ; ) {
      while (position < text.length && /\s/.test(text[position])) position += 1;
      if (text.startsWith("<!--", position)) {
        const end = text.indexOf("-->", position + 4);
        if (end < 0) return void 0;
        position = end + 3;
        continue;
      }
      if (text.startsWith("<?", position)) {
        const end = text.indexOf("?>", position + 2);
        if (end < 0) return void 0;
        position = end + 2;
        continue;
      }
      if (text.startsWith("<!", position)) return void 0;
      if (text[position] !== "<") return void 0;
      position += 1;
      const start = position;
      while (position < text.length && /[A-Za-z0-9_.:-]/.test(text[position])) position += 1;
      if (position === start) return void 0;
      const name = text.slice(start, position);
      const colon = name.lastIndexOf(":");
      return colon >= 0 ? name.slice(colon + 1) : name;
    }
  }
  function zipCandidates(entries) {
    return [...entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(name));
  }
  function abcCandidate(text) {
    let position = text.charCodeAt(0) === 65279 ? 1 : 0;
    for (const line of text.slice(position).split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed.length === 0 || trimmed.startsWith("%")) continue;
      return /^X:\s*\S/.test(trimmed);
    }
    return false;
  }
  function detectMusicFormat(input, options) {
    const bytes = toBytes(input);
    const limits = resolveOptions(options);
    if (bytes.length > limits.maxInputBytes) {
      return { format: "unknown", container: "unknown", diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)] };
    }
    if (bytes.length === 0) return { format: "unknown", container: "unknown", diagnostics: [diagnostic("EMPTY_INPUT", "Input is empty")] };
    if (bytes.length >= 4 && bytes[0] === 77 && bytes[1] === 84 && bytes[2] === 104 && bytes[3] === 100) return { format: "midi", container: "binary", diagnostics: [] };
    if (isZip(bytes)) {
      const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
      const errors = zip.diagnostics.filter((entry) => entry.severity === "error");
      if (errors.length > 0) return { format: "unknown", container: "zip", diagnostics: zip.diagnostics };
      const mscx = [...zip.entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.mscx$/i.test(name)).sort();
      if (mscx.length === 1) return { format: "musescore", container: "zip", diagnostics: [] };
      if (mscx.length > 1) return { format: "unknown", container: "zip", diagnostics: [diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The ZIP contains multiple .mscx scores")] };
      if (zip.entries.has("META-INF/container.xml")) return { format: "musicxml", container: "zip", diagnostics: [] };
      const candidates = zipCandidates(zip.entries);
      if (candidates.length === 1) return { format: "musicxml", container: "zip", diagnostics: [] };
      if (candidates.length > 1) return { format: "unknown", container: "zip", diagnostics: [diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The ZIP contains multiple possible MusicXML roots")] };
      return { format: "unknown", container: "zip", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The ZIP contains no MusicXML or MuseScore root")] };
    }
    const text = decode(bytes);
    if (text === void 0) return { format: "unknown", container: "unknown", diagnostics: [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")] };
    if (abcCandidate(text)) return { format: "abc", container: "text", diagnostics: [] };
    const root = firstElementName(text);
    if (root === void 0) {
      if (text.trimStart().startsWith("<")) return { format: "unknown", container: "xml", diagnostics: [diagnostic("MALFORMED_XML", "XML root element could not be read")] };
      return { format: "unknown", container: "unknown", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "Input is not MusicXML, MuseScore, ABC, or MEI")] };
    }
    if (root === "score-partwise" || root === "score-timewise") return { format: "musicxml", container: "xml", diagnostics: [] };
    if (root === "museScore") return { format: "musescore", container: "xml", diagnostics: [] };
    if (root === "mei") return { format: "mei", container: "xml", diagnostics: [] };
    return { format: "unknown", container: "xml", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", `XML root ${root} is not a supported music format`)] };
  }

  // src/read/musicxml.ts
  var TYPE_BASES = {
    whole: 1,
    half: 2,
    quarter: 4,
    eighth: 8,
    "16th": 16,
    "32nd": 32,
    "64th": 64,
    "128th": 128
  };
  var BEAT_UNITS2 = /* @__PURE__ */ new Set([1, 2, 4, 8, 16, 32, 64, 128]);
  function sameTransposition(left, right) {
    if (left === void 0 || right === void 0) return left === right;
    return left.chromatic === right.chromatic && left.diatonic === right.diatonic;
  }
  function parsePitchNode(node) {
    if (node === void 0) return void 0;
    const step = textOf(child(node, "step"));
    if (!["A", "B", "C", "D", "E", "F", "G"].includes(step)) return void 0;
    const alter = numberText(child(node, "alter")) ?? 0;
    const octave = numberText(child(node, "octave"));
    if (octave === void 0 || !Number.isInteger(octave)) return void 0;
    return { step, alter, octave };
  }
  var Reader = class {
    limits;
    diagnostics = [];
    losses = [];
    instruments = [];
    instrumentById = /* @__PURE__ */ new Map();
    partInfos = /* @__PURE__ */ new Map();
    percussionInstrumentIds = /* @__PURE__ */ new Set();
    partIds = /* @__PURE__ */ new Set();
    measureCount = 0;
    eventCount = 0;
    directionCount = 0;
    harmonyCount = 0;
    constructor(options) {
      this.limits = {
        maxInputBytes: options?.maxInputBytes ?? DEFAULT_LIMITS.maxInputBytes,
        maxXmlDepth: options?.maxXmlDepth ?? DEFAULT_LIMITS.maxXmlDepth,
        maxXmlNodes: options?.maxXmlNodes ?? DEFAULT_LIMITS.maxXmlNodes,
        maxXmlTextBytes: options?.maxXmlTextBytes ?? DEFAULT_LIMITS.maxXmlTextBytes,
        maxZipEntries: options?.maxZipEntries ?? DEFAULT_LIMITS.maxZipEntries,
        maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? DEFAULT_LIMITS.maxZipUncompressedBytes,
        maxMeasures: options?.maxMeasures ?? DEFAULT_LIMITS.maxMeasures,
        maxEvents: options?.maxEvents ?? DEFAULT_LIMITS.maxEvents,
        maxMidiTracks: options?.maxMidiTracks ?? DEFAULT_LIMITS.maxMidiTracks,
        maxMidiEvents: options?.maxMidiEvents ?? DEFAULT_LIMITS.maxMidiEvents,
        maxMidiTicks: options?.maxMidiTicks ?? DEFAULT_LIMITS.maxMidiTicks,
        maxAbcLines: options?.maxAbcLines ?? DEFAULT_LIMITS.maxAbcLines,
        maxAbcLineLength: options?.maxAbcLineLength ?? DEFAULT_LIMITS.maxAbcLineLength
      };
    }
    read(root) {
      if (root.name !== "score-partwise") {
        this.diagnostics.push(diagnostic("UNSUPPORTED_MUSICXML_ROOT", `MusicXML root ${root.name} is not supported`, root.name));
        return { diagnostics: this.diagnostics, losses: this.losses };
      }
      const partList = child(root, "part-list");
      if (partList === void 0) this.diagnostics.push(diagnostic("MISSING_PART_LIST", "MusicXML has no part-list", "part-list", "warning"));
      else this.parsePartList(partList);
      const partNodes = children(root, "part");
      if (partNodes.length === 0) {
        this.diagnostics.push(diagnostic("NO_PARTS", "MusicXML has no parts", "part"));
        return { diagnostics: this.diagnostics, losses: this.losses };
      }
      const parts = [];
      for (const [index, partNode] of partNodes.entries()) {
        const part = this.parsePart(partNode, index);
        if (part !== void 0) parts.push(part);
      }
      const title = textOf(child(child(root, "work"), "work-title")) || textOf(child(root, "movement-title"));
      const identification = child(root, "identification");
      const composer = children(identification, "creator").find((creator) => creator.attributes.type === "composer");
      const score = {
        schemaVersion: 1,
        id: "musicxml-score",
        ...title.length === 0 ? {} : { title },
        ...composer === void 0 || textOf(composer).length === 0 ? {} : { composer: textOf(composer) },
        instruments: this.instruments.map((instrument) => this.percussionInstrumentIds.has(instrument.id) ? { ...instrument, percussion: true } : instrument),
        parts
      };
      return { score, diagnostics: this.diagnostics, losses: this.losses };
    }
    parsePartList(node) {
      for (const [index, scorePart] of children(node, "score-part").entries()) {
        const id = scorePart.attributes.id ?? `P${index + 1}`;
        if (scorePart.attributes.id === void 0) this.diagnostics.push(diagnostic("MISSING_PART_ID", "score-part has no id", `part-list[${index}]`, "warning"));
        const name = textOf(child(scorePart, "part-name")) || `Part ${id}`;
        const instrumentIds = [];
        for (const [instrumentIndex, scoreInstrument] of children(scorePart, "score-instrument").entries()) {
          const instrumentId = scoreInstrument.attributes.id ?? `${id}-I${instrumentIndex + 1}`;
          if (scoreInstrument.attributes.id === void 0) this.diagnostics.push(diagnostic("MISSING_INSTRUMENT_ID", "score-instrument has no id", `part-list[${index}]`, "warning"));
          const instrumentName = textOf(child(scoreInstrument, "instrument-name")) || instrumentId;
          const instrument = { id: instrumentId, name: instrumentName };
          if (!this.instrumentById.has(instrumentId)) {
            this.instrumentById.set(instrumentId, instrument);
            this.instruments.push(instrument);
          }
          instrumentIds.push(instrumentId);
        }
        if (instrumentIds.length === 0) {
          const instrumentId = `inst-${id}`;
          if (!this.instrumentById.has(instrumentId)) {
            const instrument = { id: instrumentId, name };
            this.instrumentById.set(instrumentId, instrument);
            this.instruments.push(instrument);
          }
          instrumentIds.push(instrumentId);
        }
        if (this.partInfos.has(id)) {
          this.diagnostics.push(diagnostic("DUPLICATE_PART_ID", `score-part id ${id} is duplicated`, `part-list[${index}]`));
          continue;
        }
        this.partInfos.set(id, { id, name, instrumentIds, primaryInstrumentId: instrumentIds[0] });
      }
      if (children(node, "part-group").length > 0) this.losses.push(loss("PART_GROUP_NOT_SUPPORTED", "MusicXML part groups are not represented"));
    }
    ensurePartInfo(rawId, index) {
      const existing = this.partInfos.get(rawId);
      if (existing !== void 0) return existing;
      const instrumentId = `inst-${rawId}`;
      if (!this.instrumentById.has(instrumentId)) {
        const instrument = { id: instrumentId, name: `Part ${index + 1}` };
        this.instrumentById.set(instrumentId, instrument);
        this.instruments.push(instrument);
      }
      const info = { id: rawId, name: `Part ${index + 1}`, instrumentIds: [instrumentId], primaryInstrumentId: instrumentId };
      this.partInfos.set(rawId, info);
      return info;
    }
    findStaves(partNode) {
      let staves = 1;
      for (const attributes of children(partNode, "measure").flatMap((measure) => children(measure, "attributes"))) {
        const value = numberText(child(attributes, "staves"));
        if (value !== void 0 && Number.isInteger(value) && value > 0) staves = Math.max(staves, value);
      }
      return staves;
    }
    findTransposition(partNode) {
      let found;
      for (const attributes of children(partNode, "measure").flatMap((measure) => children(measure, "attributes"))) {
        const transpose = child(attributes, "transpose");
        if (transpose === void 0) continue;
        const chromatic = numberText(child(transpose, "chromatic")) ?? 0;
        const diatonic = numberText(child(transpose, "diatonic"));
        const octaveChange = numberText(child(transpose, "octave-change")) ?? 0;
        const candidate = {
          chromatic: chromatic + octaveChange * 12,
          ...diatonic === void 0 ? {} : { diatonic: diatonic + octaveChange * 7 }
        };
        if (found === void 0) found = candidate;
        else if (!sameTransposition(found, candidate)) this.losses.push(loss("TRANSPOSE_CHANGE_NOT_SUPPORTED", "A mid-part transpose change is not represented; the first transposition is used"));
      }
      return found;
    }
    parsePart(partNode, index) {
      const rawId = partNode.attributes.id ?? `P${index + 1}`;
      let partId = rawId;
      if (this.partIds.has(partId)) {
        this.diagnostics.push(diagnostic("DUPLICATE_PART_ID", `Part id ${partId} is duplicated; a suffix was added`, `part[${index}]`, "warning"));
        partId = `${rawId}-${index + 1}`;
      }
      this.partIds.add(partId);
      const info = this.ensurePartInfo(rawId, index);
      const staves = this.findStaves(partNode);
      const transposition = this.findTransposition(partNode);
      const state = {
        partId,
        info,
        staves,
        divisions: 1,
        clefs: /* @__PURE__ */ new Map(),
        measuresByStaff: Array.from({ length: staves }, () => []),
        ...transposition === void 0 ? {} : { transposition }
      };
      const measureNodes = children(partNode, "measure");
      for (const [measureIndex, measureNode] of measureNodes.entries()) {
        if (this.measureCount >= this.limits.maxMeasures) {
          this.diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `More than ${this.limits.maxMeasures} measures`));
          break;
        }
        this.measureCount += 1;
        this.parseMeasure(measureNode, measureIndex, state);
      }
      const staffObjects = state.measuresByStaff.map((measures, staffIndex) => ({
        id: `${partId}-staff-${staffIndex + 1}`,
        number: staffIndex + 1,
        lines: 5,
        measures
      }));
      if (state.transposition !== void 0) {
        const instrument = this.instrumentById.get(info.primaryInstrumentId);
        if (instrument !== void 0) {
          const updated = { ...instrument, transposition: state.transposition };
          this.instrumentById.set(updated.id, updated);
          const index2 = this.instruments.findIndex((candidate) => candidate.id === updated.id);
          if (index2 >= 0) this.instruments[index2] = updated;
        }
      }
      return { id: partId, name: info.name, instrumentId: info.primaryInstrumentId, staves: staffObjects };
    }
    parseMeasure(node, measureIndex, state) {
      const number2 = node.attributes.number ?? String(measureIndex + 1);
      const implicit = node.attributes.implicit === "yes";
      const eventsByStaff = /* @__PURE__ */ new Map();
      for (let staff = 1; staff <= state.staves; staff += 1) eventsByStaff.set(staff, /* @__PURE__ */ new Map());
      const directionsByStaff = /* @__PURE__ */ new Map();
      const barlines = [];
      const chordSymbols = [];
      const navigation = [];
      const lastEvent = /* @__PURE__ */ new Map();
      let cursor = fraction(0, 1);
      let eventIndex = 0;
      let sawEvents = false;
      for (const measureChild of node.children) {
        switch (measureChild.name) {
          case "attributes":
            this.parseAttributes(measureChild, state, sawEvents, measureIndex);
            break;
          case "note": {
            const result = this.parseNote(measureChild, state, measureIndex, eventIndex, eventsByStaff, lastEvent, cursor);
            if (result !== void 0) {
              cursor = result.cursor;
              eventIndex += 1;
              sawEvents = true;
            }
            break;
          }
          case "backup": {
            const duration = this.durationOf(measureChild, state, measureIndex);
            if (duration !== void 0) {
              const next = subtractFractions(cursor, duration);
              if (next.numerator < 0) {
                this.diagnostics.push(diagnostic("INVALID_BACKUP", "backup moves before the measure start", `part[${state.partId}]/measure[${measureIndex}]/backup`));
                cursor = fraction(0, 1);
              } else cursor = next;
            }
            break;
          }
          case "forward": {
            const duration = this.durationOf(measureChild, state, measureIndex);
            if (duration !== void 0) cursor = addFractions(cursor, duration);
            break;
          }
          case "direction":
            this.parseDirection(measureChild, state, measureIndex, cursor, directionsByStaff, navigation);
            break;
          case "harmony":
            this.parseHarmony(measureChild, state, measureIndex, cursor, chordSymbols);
            break;
          case "barline":
            this.parseBarline(measureChild, state, measureIndex, barlines);
            break;
          case "sound":
            this.parseSound(measureChild, state, measureIndex, cursor, directionsByStaff, navigation, true);
            break;
          case "print":
          case "layout":
          case "measure-style":
          case "figured-bass":
          case "link":
          case "bookmark":
            this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML element ${measureChild.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${measureChild.name}`));
            break;
          default:
            this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML element ${measureChild.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${measureChild.name}`));
            break;
        }
      }
      for (let staff = 1; staff <= state.staves; staff += 1) {
        const clef = state.clefs.get(staff);
        const attributes = {
          ...state.time === void 0 ? {} : { time: state.time },
          ...state.key === void 0 ? {} : { key: state.key },
          ...clef === void 0 ? {} : { clef },
          ...state.tempo === void 0 ? {} : { tempo: state.tempo }
        };
        const voiceMap = eventsByStaff.get(staff) ?? /* @__PURE__ */ new Map();
        const voices = [...voiceMap.entries()].sort(([left], [right]) => left - right).map(([voiceNumber, events]) => ({
          id: `${state.partId}-m${measureIndex}-s${staff}-v${voiceNumber}`,
          number: voiceNumber,
          events
        }));
        const measure = {
          id: `${state.partId}-m${measureIndex}-s${staff}`,
          number: number2,
          ...implicit ? { implicit: true } : {},
          attributes,
          voices,
          ...barlines.length === 0 ? {} : { barlines: barlines.map((barline) => ({ ...barline })) },
          ...directionsByStaff.get(staff) === void 0 ? {} : { directions: directionsByStaff.get(staff) },
          ...staff === 1 && chordSymbols.length > 0 ? { chordSymbols } : {},
          ...staff === 1 && navigation.length > 0 ? { navigation } : {}
        };
        state.measuresByStaff[staff - 1].push(measure);
      }
    }
    parseAttributes(node, state, sawEvents, measureIndex) {
      if (sawEvents) this.losses.push(loss("MID_MEASURE_ATTRIBUTES", "Attributes after notes are applied to the whole measure", `part[${state.partId}]/measure[${measureIndex}]/attributes`));
      for (const attribute of node.children) {
        switch (attribute.name) {
          case "divisions": {
            const value = numberText(attribute);
            if (value !== void 0 && Number.isInteger(value) && value > 0) state.divisions = value;
            else this.diagnostics.push(diagnostic("INVALID_DIVISIONS", "divisions must be a positive integer", `part[${state.partId}]/measure[${measureIndex}]/divisions`));
            break;
          }
          case "key": {
            const fifths = numberText(child(attribute, "fifths"));
            const modeText = textOf(child(attribute, "mode"));
            if (fifths !== void 0 && Number.isInteger(fifths)) {
              state.key = { fifths, ...modeText === "major" || modeText === "minor" ? { mode: modeText } : {} };
            } else this.diagnostics.push(diagnostic("INVALID_KEY_SIGNATURE", "key needs an integer fifths value", `part[${state.partId}]/measure[${measureIndex}]/key`));
            break;
          }
          case "time": {
            if (child(attribute, "senza-misura") !== void 0) {
              this.losses.push(loss("SENZA_MISURA_NOT_SUPPORTED", "senza-misura is not represented", `part[${state.partId}]/measure[${measureIndex}]/time`));
              break;
            }
            const beats = numberText(child(attribute, "beats"));
            const beatUnit = numberText(child(attribute, "beat-type"));
            const symbolText = attribute.attributes.symbol;
            if (beats !== void 0 && beatUnit !== void 0 && Number.isInteger(beats) && Number.isInteger(beatUnit) && beats > 0 && BEAT_UNITS2.has(beatUnit)) {
              state.time = { beats, beatUnit, ...symbolText === "common" || symbolText === "cut" ? { symbol: symbolText } : {} };
            } else this.diagnostics.push(diagnostic("INVALID_TIME_SIGNATURE", "time needs positive beats and a supported beat-type", `part[${state.partId}]/measure[${measureIndex}]/time`));
            break;
          }
          case "clef": {
            const staffValue = Number(attribute.attributes.number ?? "1");
            const staff = Number.isInteger(staffValue) && staffValue > 0 ? staffValue : 1;
            const sign = textOf(child(attribute, "sign"));
            if (!["G", "F", "C", "percussion", "TAB", "none"].includes(sign)) {
              this.diagnostics.push(diagnostic("INVALID_CLEF", `Clef sign ${sign} is not supported`, `part[${state.partId}]/measure[${measureIndex}]/clef`));
              break;
            }
            const line = numberText(child(attribute, "line"));
            const octaveChange = numberText(child(attribute, "clef-octave-change"));
            state.clefs.set(staff, {
              sign,
              ...line === void 0 ? {} : { line },
              ...octaveChange === void 0 ? {} : { octaveChange }
            });
            break;
          }
          case "staves": {
            const value = numberText(attribute);
            if (value !== void 0 && Number.isInteger(value) && value > state.staves) this.losses.push(loss("STAVES_CHANGE_NOT_SUPPORTED", "A later staves increase is not represented"));
            break;
          }
          case "transpose": {
            const chromatic = numberText(child(attribute, "chromatic")) ?? 0;
            const diatonic = numberText(child(attribute, "diatonic"));
            const octaveChange = numberText(child(attribute, "octave-change")) ?? 0;
            const candidate = {
              chromatic: chromatic + octaveChange * 12,
              ...diatonic === void 0 ? {} : { diatonic: diatonic + octaveChange * 7 }
            };
            if (state.transposition === void 0) state.transposition = candidate;
            else if (!sameTransposition(state.transposition, candidate)) this.losses.push(loss("TRANSPOSE_CHANGE_NOT_SUPPORTED", "A mid-part transpose change is not represented"));
            break;
          }
          case "tempo": {
            const beatsPerMinute = numberText(child(attribute, "per-minute"));
            const beatUnit = numberText(child(attribute, "beat-unit"));
            if (beatsPerMinute !== void 0 && beatUnit !== void 0 && BEAT_UNITS2.has(beatUnit)) {
              state.tempo = { beatsPerMinute, beatUnit, ...children(attribute, "beat-unit-dot").length > 0 ? { dots: children(attribute, "beat-unit-dot").length } : {} };
            } else this.losses.push(loss("UNSUPPORTED_TEMPO", "An unreadable tempo is not represented"));
            break;
          }
          case "measure-style":
          case "staff-details":
          case "directive":
          case "part-symbol":
          case "instruments":
            this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML attribute ${attribute.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${attribute.name}`));
            break;
          default:
            this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML attribute ${attribute.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${attribute.name}`));
            break;
        }
      }
    }
    durationOf(node, state, measureIndex) {
      const durationNode = child(node, "duration");
      if (durationNode === void 0) return void 0;
      const value = numberText(durationNode);
      if (value === void 0 || !Number.isInteger(value) || value < 0 || state.divisions <= 0) {
        this.diagnostics.push(diagnostic("INVALID_DURATION", "duration must be a non-negative integer with positive divisions", `part[${state.partId}]/measure[${measureIndex}]/${node.name}`));
        return void 0;
      }
      return fraction(value, state.divisions * 4);
    }
    parseNote(node, state, measureIndex, eventIndex, eventsByStaff, lastEvent, cursor) {
      if (this.eventCount >= this.limits.maxEvents) {
        this.diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `More than ${this.limits.maxEvents} events`));
        return void 0;
      }
      const staff = Math.min(state.staves, Math.max(1, numberText(child(node, "staff")) ?? 1));
      const voice = Math.max(1, Math.round(numberText(child(node, "voice")) ?? 1));
      const key = `${staff}:${voice}`;
      const isChord = child(node, "chord") !== void 0;
      const isGrace = child(node, "grace") !== void 0;
      const isRest = child(node, "rest") !== void 0;
      const isUnpitched = child(node, "unpitched") !== void 0;
      const typeText = textOf(child(node, "type"));
      const base = TYPE_BASES[typeText];
      const dots = children(node, "dot").length;
      const timeModification = child(node, "time-modification");
      const actual = numberText(child(timeModification, "actual-notes"));
      const normal = numberText(child(timeModification, "normal-notes"));
      const tuplet = actual !== void 0 && normal !== void 0 && Number.isInteger(actual) && Number.isInteger(normal) && actual > 0 && normal > 0 ? { actual, normal } : void 0;
      const duration = this.durationOf(node, state, measureIndex);
      let writtenDuration2 = base === void 0 ? void 0 : { base, ...dots > 0 ? { dots } : {}, ...tuplet === void 0 ? {} : { tuplet } };
      if (writtenDuration2 === void 0 && duration !== void 0) writtenDuration2 = this.inferWrittenDuration(duration);
      if (writtenDuration2 === void 0) {
        this.diagnostics.push(diagnostic("MISSING_NOTE_TYPE", "Note has no readable type or inferable written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
        return void 0;
      }
      const effectiveDuration = duration ?? writtenDurationToFraction(writtenDuration2);
      if (duration === void 0 && !isGrace) this.losses.push(loss("MISSING_DURATION", "A note without duration uses its written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
      if (duration !== void 0) {
        const expected = writtenDurationToFraction(writtenDuration2);
        if (expected.numerator !== effectiveDuration.numerator || expected.denominator !== effectiveDuration.denominator) {
          this.diagnostics.push(diagnostic("NOTE_DURATION_MISMATCH", "The note duration does not match its written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
        }
      }
      const ties = this.parseTies(node);
      const articulations = this.parseArticulations(node);
      const ornaments = this.parseOrnaments(node);
      const lyrics = this.parseLyrics(node);
      const stemText = textOf(child(node, "stem"));
      const stem = stemText === "up" || stemText === "down" || stemText === "auto" ? stemText : void 0;
      const notehead = textOf(child(node, "notehead")) || void 0;
      const beams = children(node, "beam").map((beam) => `${beam.attributes.number ?? "1"}:${textOf(beam)}`).join(" ");
      const grace = isGrace ? { slash: child(node, "grace")?.attributes.slash === "yes" } : void 0;
      const position = isChord ? lastEvent.get(key)?.event.position ?? cursor : cursor;
      const eventId = `${state.partId}-m${measureIndex}-s${staff}-v${voice}-e${eventIndex}`;
      if (isChord) {
        const previous = lastEvent.get(key);
        if (previous === void 0) {
          this.diagnostics.push(diagnostic("CHORD_WITHOUT_NOTE", "A chord note has no preceding note", `part[${state.partId}]/measure[${measureIndex}]/note`));
          return void 0;
        }
        const tonePitch = parsePitchNode(child(node, "pitch"));
        if (tonePitch === void 0) {
          this.diagnostics.push(diagnostic("INVALID_PITCH", "A chord tone has no valid pitch", `part[${state.partId}]/measure[${measureIndex}]/note`));
          return void 0;
        }
        const soundingPitch = state.transposition === void 0 ? tonePitch : transposePitch(tonePitch, state.transposition);
        const tone = {
          id: `${previous.event.id}-${previous.event.kind === "chord" ? previous.event.tones.length + 1 : 2}`,
          pitch: tonePitch,
          soundingPitch,
          ...ties === void 0 ? {} : { tie: ties }
        };
        if (previous.event.kind === "note") {
          const first = previous.event;
          const chord = {
            kind: "chord",
            id: first.id,
            position: first.position,
            duration: first.duration,
            writtenDuration: first.writtenDuration,
            tones: [
              { id: `${first.id}-1`, pitch: first.pitch, ...first.soundingPitch === void 0 ? {} : { soundingPitch: first.soundingPitch }, ...first.tie === void 0 ? {} : { tie: first.tie } },
              tone
            ],
            ...first.articulations === void 0 ? {} : { articulations: first.articulations },
            ...first.ornaments === void 0 ? {} : { ornaments: first.ornaments },
            ...first.dynamics === void 0 ? {} : { dynamics: first.dynamics },
            ...first.lyrics === void 0 ? {} : { lyrics: first.lyrics },
            ...first.stem === void 0 ? {} : { stem: first.stem },
            ...first.beam === void 0 ? {} : { beam: first.beam }
          };
          const list2 = eventsByStaff.get(staff)?.get(voice);
          if (list2 !== void 0 && list2[previous.index] !== void 0) list2[previous.index] = chord;
          lastEvent.set(key, { event: chord, index: previous.index });
        } else if (previous.event.kind === "chord") {
          const chord = { ...previous.event, tones: [...previous.event.tones, tone] };
          const list2 = eventsByStaff.get(staff)?.get(voice);
          if (list2 !== void 0 && list2[previous.index] !== void 0) list2[previous.index] = chord;
          lastEvent.set(key, { event: chord, index: previous.index });
        } else {
          this.diagnostics.push(diagnostic("CHORD_WITHOUT_NOTE", "A chord note follows a non-pitched event", `part[${state.partId}]/measure[${measureIndex}]/note`));
        }
        return { cursor };
      }
      let event;
      if (isRest) {
        event = { kind: "rest", id: eventId, position, duration: effectiveDuration, writtenDuration: writtenDuration2 };
      } else if (isUnpitched) {
        const instrumentId = child(node, "instrument")?.attributes.id ?? state.info.primaryInstrumentId;
        if (!this.instrumentById.has(instrumentId)) {
          const instrument = { id: instrumentId, name: instrumentId, percussion: true };
          this.instrumentById.set(instrumentId, instrument);
          this.instruments.push(instrument);
          this.diagnostics.push(diagnostic("UNKNOWN_INSTRUMENT", `Unpitched note references unknown instrument ${instrumentId}`, `part[${state.partId}]/measure[${measureIndex}]/note`, "warning"));
        }
        this.percussionInstrumentIds.add(instrumentId);
        const unpitched = {
          kind: "unpitched",
          id: eventId,
          position,
          duration: effectiveDuration,
          writtenDuration: writtenDuration2,
          instrumentId,
          ...ties === void 0 ? {} : { tie: ties },
          ...articulations === void 0 ? {} : { articulations },
          ...ornaments === void 0 ? {} : { ornaments },
          ...lyrics === void 0 ? {} : { lyrics },
          ...stem === void 0 ? {} : { stem },
          ...notehead === void 0 ? {} : { notehead }
        };
        event = unpitched;
      } else {
        const writtenPitch = parsePitchNode(child(node, "pitch"));
        if (writtenPitch === void 0) {
          this.diagnostics.push(diagnostic("INVALID_PITCH", "A pitched note has no valid pitch", `part[${state.partId}]/measure[${measureIndex}]/note`));
          return void 0;
        }
        const soundingPitch = state.transposition === void 0 ? writtenPitch : transposePitch(writtenPitch, state.transposition);
        const note = {
          kind: "note",
          id: eventId,
          position,
          duration: effectiveDuration,
          writtenDuration: writtenDuration2,
          pitch: writtenPitch,
          soundingPitch,
          ...ties === void 0 ? {} : { tie: ties },
          ...grace === void 0 ? {} : { grace },
          ...articulations === void 0 ? {} : { articulations },
          ...ornaments === void 0 ? {} : { ornaments },
          ...lyrics === void 0 ? {} : { lyrics },
          ...stem === void 0 ? {} : { stem },
          ...notehead === void 0 ? {} : { notehead },
          ...beams.length === 0 ? {} : { beam: beams }
        };
        event = note;
      }
      const list = eventsByStaff.get(staff)?.get(voice) ?? [];
      eventsByStaff.get(staff)?.set(voice, list);
      list.push(event);
      lastEvent.set(key, { event, index: list.length - 1 });
      this.eventCount += 1;
      if (isGrace) return { cursor };
      return { cursor: addFractions(cursor, effectiveDuration) };
    }
    inferWrittenDuration(duration) {
      for (const base of [1, 2, 4, 8, 16, 32, 64, 128]) {
        for (let dots = 0; dots <= 3; dots += 1) {
          const candidate = { base, ...dots === 0 ? {} : { dots } };
          const value = writtenDurationToFraction(candidate);
          if (value.numerator === duration.numerator && value.denominator === duration.denominator) return candidate;
        }
      }
      return void 0;
    }
    parseTies(node) {
      let start = false;
      let stop = false;
      for (const tie of children(node, "tie")) {
        if (tie.attributes.type === "start") start = true;
        if (tie.attributes.type === "stop") stop = true;
      }
      for (const tied of children(child(node, "notations"), "tied")) {
        if (tied.attributes.type === "start") start = true;
        if (tied.attributes.type === "stop") stop = true;
      }
      return start || stop ? { ...start ? { start: true } : {}, ...stop ? { stop: true } : {} } : void 0;
    }
    parseArticulations(node) {
      const container = child(child(node, "notations"), "articulations");
      if (container === void 0) return void 0;
      const names = container.children.map((childNode) => childNode.name);
      return names.length === 0 ? void 0 : names;
    }
    parseOrnaments(node) {
      const container = child(child(node, "notations"), "ornaments");
      if (container === void 0) return void 0;
      const names = container.children.map((childNode) => childNode.name);
      return names.length === 0 ? void 0 : names;
    }
    parseLyrics(node) {
      const lyrics = [];
      for (const lyric of children(node, "lyric")) {
        const text = textOf(child(lyric, "text"));
        if (text.length === 0) continue;
        const verse = lyric.attributes.number ?? textOf(child(lyric, "verse")) ?? "1";
        const syllabicText = textOf(child(lyric, "syllabic"));
        const syllabic = syllabicText === "single" || syllabicText === "begin" || syllabicText === "middle" || syllabicText === "end" ? syllabicText : void 0;
        lyrics.push({ verse, text, ...syllabic === void 0 ? {} : { syllabic }, ...child(lyric, "extend") === void 0 ? {} : { extend: true } });
      }
      return lyrics.length === 0 ? void 0 : lyrics;
    }
    parseDirection(node, state, measureIndex, cursor, directionsByStaff, navigation) {
      const offset = numberText(child(node, "offset"));
      const position = offset === void 0 || state.divisions <= 0 ? cursor : addFractions(cursor, fraction(Math.round(offset), state.divisions * 4));
      const staff = Math.max(1, Math.round(numberText(child(node, "staff")) ?? 1));
      const placement2 = node.attributes.placement === "above" || node.attributes.placement === "below" ? node.attributes.placement : void 0;
      const sound = child(node, "sound");
      const soundSegno = sound?.attributes.segno;
      const soundCoda = sound?.attributes.coda;
      let recognized = false;
      for (const directionType of children(node, "direction-type")) {
        for (const mark of directionType.children) {
          let direction;
          switch (mark.name) {
            case "dynamics": {
              const value = mark.children[0]?.name;
              if (value !== void 0) direction = this.direction(state, measureIndex, position, "dynamic", value, placement2);
              break;
            }
            case "words":
              direction = this.direction(state, measureIndex, position, "text", textOf(mark), placement2);
              break;
            case "metronome": {
              const beatUnit = TYPE_BASES[textOf(child(mark, "beat-unit"))];
              const perMinute = textOf(child(mark, "per-minute"));
              if (beatUnit !== void 0 && perMinute.length > 0) {
                direction = {
                  ...this.direction(state, measureIndex, position, "tempo", perMinute, placement2),
                  beatUnit,
                  ...children(mark, "beat-unit-dot").length > 0 ? { beatUnitDots: children(mark, "beat-unit-dot").length } : {}
                };
              }
              break;
            }
            case "segno":
              direction = { ...this.direction(state, measureIndex, position, "navigation", "segno", placement2), ...soundSegno === void 0 ? {} : { targetId: soundSegno } };
              break;
            case "coda":
              direction = { ...this.direction(state, measureIndex, position, "navigation", "coda", placement2), ...soundCoda === void 0 ? {} : { targetId: soundCoda } };
              break;
            case "pedal": {
              const pedalType = mark.attributes.type ?? "start";
              direction = {
                ...this.direction(state, measureIndex, position, "pedal", pedalType, placement2),
                pedalType
              };
              break;
            }
            case "octave-shift": {
              const size = Number(mark.attributes.size ?? "8");
              if (size === 8 || size === 15 || size === 22) {
                const octaveSize = size;
                direction = {
                  ...this.direction(state, measureIndex, position, "ottava", String(size), placement2),
                  octaveShift: { size: octaveSize, direction: mark.attributes.type === "down" ? "down" : "up" }
                };
              }
              break;
            }
            case "wedge":
              direction = {
                ...this.direction(state, measureIndex, position, "wedge", mark.attributes.type ?? "crescendo", placement2),
                wedge: { type: mark.attributes.type ?? "crescendo" }
              };
              break;
            case "rehearsal":
              direction = this.direction(state, measureIndex, position, "rehearsal", textOf(mark), placement2);
              break;
            case "dashes":
            case "bracket":
              this.losses.push(loss("UNSUPPORTED_DIRECTION", `Direction mark ${mark.name} is not represented`));
              break;
            default:
              this.losses.push(loss("UNSUPPORTED_DIRECTION", `Direction mark ${mark.name} is not represented`));
              break;
          }
          if (direction !== void 0) {
            const list = directionsByStaff.get(staff) ?? [];
            directionsByStaff.set(staff, list);
            list.push(direction);
            recognized = true;
          }
        }
      }
      if (sound !== void 0) {
        this.parseSound(sound, state, measureIndex, position, directionsByStaff, navigation, false);
        recognized = true;
      }
      if (!recognized) this.losses.push(loss("UNSUPPORTED_DIRECTION", "A direction has no represented mark", `part[${state.partId}]/measure[${measureIndex}]/direction`));
    }
    direction(state, measureIndex, position, kind, value, placement2) {
      this.directionCount += 1;
      return {
        id: `${state.partId}-m${measureIndex}-d${this.directionCount}`,
        position,
        kind,
        value,
        ...placement2 === void 0 ? {} : { placement: placement2 }
      };
    }
    parseSound(node, state, measureIndex, position, directionsByStaff, navigation, includeVisualMarks) {
      const tempo = node.attributes.tempo;
      if (tempo !== void 0 && Number.isFinite(Number(tempo)) && Number(tempo) > 0) {
        const list = directionsByStaff.get(1) ?? [];
        directionsByStaff.set(1, list);
        list.push(this.direction(state, measureIndex, position, "tempo", tempo, void 0));
      }
      if (node.attributes.dacapo !== void 0) navigation.push({ kind: "da-capo" });
      if (node.attributes.dalsegno !== void 0) navigation.push({ kind: "dal-segno", targetId: node.attributes.dalsegno });
      if (node.attributes.tocoda !== void 0) navigation.push({ kind: "to-coda", targetId: node.attributes.tocoda });
      if (node.attributes.fine !== void 0) navigation.push({ kind: "fine" });
      if (includeVisualMarks && node.attributes.segno !== void 0) {
        const list = directionsByStaff.get(1) ?? [];
        directionsByStaff.set(1, list);
        list.push({ ...this.direction(state, measureIndex, position, "navigation", "segno", void 0), targetId: node.attributes.segno });
      }
      if (includeVisualMarks && node.attributes.coda !== void 0) {
        const list = directionsByStaff.get(1) ?? [];
        directionsByStaff.set(1, list);
        list.push({ ...this.direction(state, measureIndex, position, "navigation", "coda", void 0), targetId: node.attributes.coda });
      }
    }
    parseHarmony(node, state, measureIndex, position, chordSymbols) {
      const rootStep = textOf(child(child(node, "root"), "root-step"));
      const rootAlter = numberText(child(child(node, "root"), "root-alter")) ?? 0;
      const kind = textOf(child(node, "kind"));
      const accidental = rootAlter > 0 ? "#".repeat(rootAlter) : rootAlter < 0 ? "b".repeat(-rootAlter) : "";
      const value = `${rootStep}${accidental}${kind}`.trim();
      if (value.length === 0) {
        this.losses.push(loss("UNSUPPORTED_HARMONY", "A harmony without a root or kind is not represented", `part[${state.partId}]/measure[${measureIndex}]/harmony`));
        return;
      }
      this.harmonyCount += 1;
      const degrees = children(node, "degree").map((degree) => `${textOf(child(degree, "degree-value"))}${textOf(child(degree, "degree-type"))}`);
      chordSymbols.push({
        id: `${state.partId}-m${measureIndex}-h${this.harmonyCount}`,
        position,
        value,
        ...kind.length === 0 ? {} : { kind },
        ...degrees.length === 0 ? {} : { degrees }
      });
    }
    parseBarline(node, state, measureIndex, barlines) {
      const location = node.attributes.location;
      if (location !== "left" && location !== "right" && location !== "middle") {
        this.diagnostics.push(diagnostic("INVALID_BARLINE", "barline location must be left, right or middle", `part[${state.partId}]/measure[${measureIndex}]/barline`));
        return;
      }
      const style = textOf(child(node, "bar-style")) || void 0;
      const repeatNode = child(node, "repeat");
      const repeat = repeatNode === void 0 ? void 0 : {
        direction: repeatNode.attributes.direction === "backward" ? "backward" : "forward",
        ...repeatNode.attributes.times === void 0 ? {} : { times: Number(repeatNode.attributes.times) }
      };
      const endingNode = child(node, "ending");
      const ending = endingNode === void 0 ? void 0 : {
        number: endingNode.attributes.number ?? "1",
        type: endingNode.attributes.type === "stop" ? "stop" : endingNode.attributes.type === "discontinue" ? "discontinue" : "start"
      };
      barlines.push({
        location,
        ...style === void 0 ? {} : { style },
        ...repeat === void 0 ? {} : { repeat },
        ...ending === void 0 ? {} : { ending }
      });
    }
  };
  function parseMusicXmlRoot(root, options) {
    return new Reader(options).read(root);
  }

  // src/midi/types.ts
  var MIDI_READER_VERSION = "0.1.0";

  // src/midi/read.ts
  var HEADER_SIGNATURE = 1297377380;
  var TRACK_SIGNATURE = 1297379947;
  var DEFAULT_MICROSECONDS_PER_QUARTER = 5e5;
  function roundSeconds(value) {
    return Math.round(value * 1e9) / 1e9;
  }
  function readU16(bytes, offset) {
    if (offset + 2 > bytes.length) return void 0;
    return bytes[offset] << 8 | bytes[offset + 1];
  }
  function readU32(bytes, offset) {
    if (offset + 4 > bytes.length) return void 0;
    return (bytes[offset] << 24 | bytes[offset + 1] << 16 | bytes[offset + 2] << 8 | bytes[offset + 3]) >>> 0;
  }
  function readVlq(bytes, offset, end) {
    let value = 0;
    let count = 0;
    while (offset < end && count < 4) {
      const byte = bytes[offset];
      offset += 1;
      value = value << 7 | byte & 127;
      count += 1;
      if ((byte & 128) === 0) return { value, next: offset };
    }
    return void 0;
  }
  function decodeText(bytes, start, end) {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(start, end));
  }
  function isMidiFileBytes(bytes) {
    return bytes.length >= 4 && readU32(bytes, 0) === HEADER_SIGNATURE;
  }
  var MidiReader = class {
    bytes;
    limits;
    diagnostics = [];
    losses = [];
    notes = [];
    tempos = [];
    timeSignatures = [];
    keySignatures = [];
    controllers = [];
    programChanges = [];
    markers = [];
    trackMeta = [];
    format = 0;
    ticksPerQuarter = 480;
    eventCount = 0;
    constructor(bytes, options) {
      this.bytes = bytes;
      this.limits = {
        maxInputBytes: options?.maxInputBytes ?? 32 * 1024 * 1024,
        maxXmlDepth: options?.maxXmlDepth ?? 100,
        maxXmlNodes: options?.maxXmlNodes ?? 2e5,
        maxXmlTextBytes: options?.maxXmlTextBytes ?? 16 * 1024 * 1024,
        maxZipEntries: options?.maxZipEntries ?? 2e3,
        maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? 64 * 1024 * 1024,
        maxMeasures: options?.maxMeasures ?? 1e4,
        maxEvents: options?.maxEvents ?? 5e5,
        maxMidiTracks: options?.maxMidiTracks ?? 128,
        maxMidiEvents: options?.maxMidiEvents ?? 1e6,
        maxMidiTicks: options?.maxMidiTicks ?? 2e9,
        maxAbcLines: options?.maxAbcLines ?? 1e4,
        maxAbcLineLength: options?.maxAbcLineLength ?? 1e4
      };
    }
    read() {
      if (!isMidiFileBytes(this.bytes)) {
        return { diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The input is not a Standard MIDI File")], losses: [] };
      }
      const headerLength = readU32(this.bytes, 4);
      if (headerLength === void 0 || headerLength < 6) {
        return { diagnostics: [diagnostic("MALFORMED_MIDI", "The MIDI header is truncated")], losses: [] };
      }
      const format = readU16(this.bytes, 8);
      const trackCount = readU16(this.bytes, 10);
      const division = readU16(this.bytes, 12);
      if (format === void 0 || trackCount === void 0 || division === void 0) {
        return { diagnostics: [diagnostic("MALFORMED_MIDI", "The MIDI header is truncated")], losses: [] };
      }
      if (format !== 0 && format !== 1) {
        return { diagnostics: [diagnostic("UNSUPPORTED_MIDI_FORMAT", `MIDI format ${format} is not supported`)], losses: [] };
      }
      this.format = format;
      if ((division & 32768) !== 0) {
        return { diagnostics: [diagnostic("UNSUPPORTED_SMPTE_DIVISION", "SMPTE MIDI time division is not supported")], losses: [] };
      }
      if (division === 0) return { diagnostics: [diagnostic("INVALID_MIDI_DIVISION", "MIDI ticks per quarter must be positive")], losses: [] };
      this.ticksPerQuarter = division;
      if (trackCount > this.limits.maxMidiTracks) {
        return { diagnostics: [diagnostic("MIDI_TRACK_LIMIT_EXCEEDED", `MIDI has more than ${this.limits.maxMidiTracks} tracks`)], losses: [] };
      }
      let offset = 8 + headerLength;
      if (offset > this.bytes.length) return { diagnostics: [diagnostic("TRUNCATED_MIDI", "The MIDI header extends past the file")], losses: [] };
      for (let trackIndex = 0; trackIndex < trackCount; trackIndex += 1) {
        if (offset + 8 > this.bytes.length || readU32(this.bytes, offset) !== TRACK_SIGNATURE) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} is missing or truncated`));
          break;
        }
        const length = readU32(this.bytes, offset + 4);
        if (length === void 0) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} length is truncated`));
          break;
        }
        const dataStart = offset + 8;
        const dataEnd = dataStart + length;
        if (dataEnd > this.bytes.length) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} extends past the file`));
          break;
        }
        this.parseTrack(trackIndex, dataStart, dataEnd);
        offset = dataEnd;
      }
      if (this.trackMeta.length < trackCount) this.diagnostics.push(diagnostic("MIDI_TRACK_COUNT_MISMATCH", "Fewer MIDI tracks were read than the header declares", void 0, "warning"));
      return this.finish();
    }
    parseTrack(trackIndex, start, end) {
      let offset = start;
      let tick = 0;
      let runningStatus;
      let name;
      const channelPrefixes = /* @__PURE__ */ new Set();
      const currentProgram = new Array(16).fill(0);
      const bankMsb = new Array(16).fill(void 0);
      const bankLsb = new Array(16).fill(void 0);
      const openNotes = /* @__PURE__ */ new Map();
      const occurrence = /* @__PURE__ */ new Map();
      let trackEventCount = 0;
      let stopped = false;
      while (offset < end && !stopped) {
        const delta = readVlq(this.bytes, offset, end);
        if (delta === void 0) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has an invalid delta time`));
          break;
        }
        offset = delta.next;
        tick += delta.value;
        if (tick > this.limits.maxMidiTicks) {
          this.diagnostics.push(diagnostic("MIDI_TICK_LIMIT_EXCEEDED", `MIDI track ${trackIndex} exceeds ${this.limits.maxMidiTicks} ticks`));
          break;
        }
        if (offset >= end) {
          this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} ends before an event`));
          break;
        }
        let status = this.bytes[offset];
        if (status < 128) {
          if (runningStatus === void 0) {
            this.diagnostics.push(diagnostic("MALFORMED_MIDI", `MIDI track ${trackIndex} uses running status without a status byte`));
            break;
          }
          status = runningStatus;
        } else {
          offset += 1;
          if (status < 240) runningStatus = status;
        }
        if (status === 255) {
          if (offset >= end) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated meta event`));
            break;
          }
          const type = this.bytes[offset];
          offset += 1;
          const length = readVlq(this.bytes, offset, end);
          if (length === void 0) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated meta length`));
            break;
          }
          offset = length.next;
          const dataEnd = offset + length.value;
          if (dataEnd > end) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a meta event past its end`));
            break;
          }
          const ended = this.parseMeta(trackIndex, tick, type, offset, dataEnd, (value) => {
            name = value;
          }, channelPrefixes);
          offset = dataEnd;
          if (ended) stopped = true;
        } else if (status === 240 || status === 247) {
          const length = readVlq(this.bytes, offset, end);
          if (length === void 0) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated SysEx length`));
            break;
          }
          offset = length.next + length.value;
          if (offset > end) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a SysEx event past its end`));
            break;
          }
          this.losses.push({ code: "SYSEX_NOT_REPRESENTED", message: "SysEx data is not represented", path: `tracks[${trackIndex}]` });
        } else if (status >= 240) {
          this.losses.push({ code: "UNSUPPORTED_MIDI_EVENT", message: `MIDI status 0x${status.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
          break;
        } else {
          const command = status & 240;
          const channel = status & 15;
          const dataLength = command === 192 || command === 208 ? 1 : 2;
          if (offset + dataLength > end) {
            this.diagnostics.push(diagnostic("TRUNCATED_MIDI", `MIDI track ${trackIndex} has a truncated channel event`));
            break;
          }
          const first = this.bytes[offset];
          const second = dataLength === 2 ? this.bytes[offset + 1] : 0;
          offset += dataLength;
          if (first >= 128 || second >= 128) {
            this.diagnostics.push(diagnostic("MALFORMED_MIDI", `MIDI track ${trackIndex} has a data byte with the high bit set`));
            break;
          }
          if (command === 128) {
            this.closeNote(trackIndex, channel, first, second, tick, openNotes, occurrence);
          } else if (command === 144) {
            if (second === 0) this.closeNote(trackIndex, channel, first, 0, tick, openNotes, occurrence);
            else this.openNote(trackIndex, channel, first, second, tick, currentProgram, bankMsb, bankLsb, openNotes);
          } else if (command === 160) {
            this.losses.push({ code: "AFTERTOUCH_NOT_REPRESENTED", message: "Polyphonic aftertouch is not represented", path: `tracks[${trackIndex}]` });
          } else if (command === 176) {
            this.controllers.push({ track: trackIndex, tick, time: 0, channel, controller: first, value: second });
            if (first === 0) bankMsb[channel] = second;
            else if (first === 32) bankLsb[channel] = second;
            else if (first === 120 || first === 123) this.closeAllNotes(trackIndex, channel, tick, openNotes, occurrence);
          } else if (command === 192) {
            currentProgram[channel] = first;
            const bank = bankMsb[channel] === void 0 && bankLsb[channel] === void 0 ? void 0 : (bankMsb[channel] ?? 0) << 7 | (bankLsb[channel] ?? 0);
            this.programChanges.push({ track: trackIndex, tick, time: 0, channel, program: first, ...bank === void 0 ? {} : { bank } });
          } else if (command === 208) {
            this.losses.push({ code: "CHANNEL_AFTERTOUCH_NOT_REPRESENTED", message: "Channel aftertouch is not represented", path: `tracks[${trackIndex}]` });
          } else {
            this.losses.push({ code: "PITCH_BEND_NOT_REPRESENTED", message: "Pitch bend is not represented", path: `tracks[${trackIndex}]` });
          }
        }
        trackEventCount += 1;
        this.eventCount += 1;
        if (this.eventCount > this.limits.maxMidiEvents) {
          this.diagnostics.push(diagnostic("MIDI_EVENT_LIMIT_EXCEEDED", `MIDI has more than ${this.limits.maxMidiEvents} events`));
          break;
        }
      }
      for (const [key, queue] of openNotes) {
        const parts = key.split(":");
        const channel = Number(parts[1]);
        const pitch2 = Number(parts[2]);
        for (const open of queue) {
          this.createNote(trackIndex, channel, pitch2, open, tick, 0, occurrence);
        }
        if (queue.length > 0) this.diagnostics.push(diagnostic("UNTERMINATED_NOTE", `MIDI note ${pitch2} on channel ${channel} has no note off`, `tracks[${trackIndex}]`, "warning"));
      }
      openNotes.clear();
      this.trackMeta.push({
        index: trackIndex,
        ...name === void 0 ? {} : { name },
        endTick: tick,
        channelPrefixes: [...channelPrefixes].sort((left, right) => left - right),
        eventCount: trackEventCount
      });
    }
    parseMeta(trackIndex, tick, type, start, end, setName, channelPrefixes) {
      const data = this.bytes.subarray(start, end);
      if (type === 47) return true;
      if (type === 81) {
        if (data.length < 3) {
          this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI tempo event is truncated", `tracks[${trackIndex}]`));
          return false;
        }
        const microsecondsPerQuarter = data[0] << 16 | data[1] << 8 | data[2];
        if (microsecondsPerQuarter === 0) {
          this.diagnostics.push(diagnostic("INVALID_MIDI_TEMPO", "A MIDI tempo of zero is invalid", `tracks[${trackIndex}]`));
          return false;
        }
        this.tempos.push({ track: trackIndex, tick, time: 0, microsecondsPerQuarter, beatsPerMinute: 6e7 / microsecondsPerQuarter });
        return false;
      }
      if (type === 88) {
        if (data.length < 2) {
          this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI time signature is truncated", `tracks[${trackIndex}]`));
          return false;
        }
        this.timeSignatures.push({
          track: trackIndex,
          tick,
          time: 0,
          numerator: data[0],
          denominator: 2 ** data[1],
          clocksPerClick: data[2] ?? 24,
          thirtySeconds: data[3] ?? 8
        });
        return false;
      }
      if (type === 89) {
        if (data.length < 2) {
          this.diagnostics.push(diagnostic("MALFORMED_MIDI", "A MIDI key signature is truncated", `tracks[${trackIndex}]`));
          return false;
        }
        this.keySignatures.push({
          track: trackIndex,
          tick,
          time: 0,
          sharpsFlats: data[0] >= 128 ? data[0] - 256 : data[0],
          majorMinor: data[1] === 1 ? "minor" : "major"
        });
        return false;
      }
      if (type === 3) {
        setName(decodeText(this.bytes, start, end));
        return false;
      }
      if (type === 6) {
        this.markers.push({ track: trackIndex, tick, time: 0, text: decodeText(this.bytes, start, end) });
        return false;
      }
      if (type === 32) {
        if (data.length > 0) channelPrefixes.add(data[0]);
        return false;
      }
      if (type === 4 || type === 1 || type === 5 || type === 7) {
        this.losses.push({ code: "TEXT_META_NOT_REPRESENTED", message: `MIDI meta 0x${type.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
        return false;
      }
      this.losses.push({ code: "UNSUPPORTED_META_EVENT", message: `MIDI meta 0x${type.toString(16)} is not represented`, path: `tracks[${trackIndex}]` });
      return false;
    }
    openNote(trackIndex, channel, pitch2, velocity, tick, currentProgram, bankMsb, bankLsb, openNotes) {
      const bank = bankMsb[channel] === void 0 && bankLsb[channel] === void 0 ? void 0 : (bankMsb[channel] ?? 0) << 7 | (bankLsb[channel] ?? 0);
      const key = `${trackIndex}:${channel}:${pitch2}`;
      const queue = openNotes.get(key) ?? [];
      queue.push({ startTick: tick, velocity, program: currentProgram[channel] ?? 0, ...bank === void 0 ? {} : { bank } });
      openNotes.set(key, queue);
    }
    closeNote(trackIndex, channel, pitch2, releaseVelocity, tick, openNotes, occurrence) {
      const key = `${trackIndex}:${channel}:${pitch2}`;
      const queue = openNotes.get(key);
      if (queue === void 0 || queue.length === 0) {
        this.diagnostics.push(diagnostic("UNMATCHED_NOTE_OFF", `MIDI note off for ${pitch2} on channel ${channel} has no note on`, `tracks[${trackIndex}]`, "warning"));
        return;
      }
      const open = queue.shift();
      this.createNote(trackIndex, channel, pitch2, open, tick, releaseVelocity, occurrence);
      if (queue.length === 0) openNotes.delete(key);
    }
    closeAllNotes(trackIndex, channel, tick, openNotes, occurrence) {
      for (const [key, queue] of openNotes) {
        const parts = key.split(":");
        if (Number(parts[1]) !== channel) continue;
        for (const open of queue) this.createNote(trackIndex, channel, Number(parts[2]), open, tick, 0, occurrence);
        openNotes.delete(key);
      }
    }
    createNote(trackIndex, channel, pitch2, open, endTick, releaseVelocity, occurrence) {
      const key = `${trackIndex}:${channel}:${pitch2}`;
      const index = occurrence.get(key) ?? 0;
      occurrence.set(key, index + 1);
      this.notes.push({
        id: `midi-${trackIndex}-${channel}-${pitch2}-${open.startTick}-${index}`,
        track: trackIndex,
        channel,
        pitch: pitch2,
        velocity: open.velocity,
        releaseVelocity,
        startTick: open.startTick,
        endTick,
        startTime: 0,
        endTime: 0,
        duration: 0,
        program: open.program,
        ...open.bank === void 0 ? {} : { bank: open.bank }
      });
    }
    finish() {
      if (this.tempos.length === 0) {
        this.tempos.push({ track: 0, tick: 0, time: 0, microsecondsPerQuarter: DEFAULT_MICROSECONDS_PER_QUARTER, beatsPerMinute: 120 });
        this.diagnostics.push(diagnostic("DEFAULT_MIDI_TEMPO", "No MIDI tempo is present; 120 BPM is used", void 0, "warning"));
      }
      const tempos = [...this.tempos].sort((left, right) => left.tick - right.tick || left.track - right.track);
      const secondsAtTick = (tick) => {
        let seconds = 0;
        let lastTick = 0;
        let microseconds = DEFAULT_MICROSECONDS_PER_QUARTER;
        for (const tempo of tempos) {
          if (tempo.tick > tick) break;
          seconds += (tempo.tick - lastTick) * microseconds / (this.ticksPerQuarter * 1e6);
          lastTick = tempo.tick;
          microseconds = tempo.microsecondsPerQuarter;
        }
        seconds += (tick - lastTick) * microseconds / (this.ticksPerQuarter * 1e6);
        return seconds;
      };
      const tempoEvents = tempos.map((tempo) => ({ ...tempo, time: roundSeconds(secondsAtTick(tempo.tick)) }));
      const timeSignatures = [...this.timeSignatures].sort((left, right) => left.tick - right.tick || left.track - right.track).map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
      const keySignatures = [...this.keySignatures].sort((left, right) => left.tick - right.tick || left.track - right.track).map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
      const controllers = [...this.controllers].sort((left, right) => left.tick - right.tick || left.track - right.track || left.channel - right.channel).map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
      const programChanges = [...this.programChanges].sort((left, right) => left.tick - right.tick || left.track - right.track || left.channel - right.channel).map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
      const markers = [...this.markers].sort((left, right) => left.tick - right.tick || left.track - right.track).map((event) => ({ ...event, time: roundSeconds(secondsAtTick(event.tick)) }));
      const notes = this.notes.map((note) => {
        const startTime = roundSeconds(secondsAtTick(note.startTick));
        const endTime = roundSeconds(secondsAtTick(note.endTick));
        return { ...note, startTime, endTime, duration: roundSeconds(endTime - startTime) };
      }).sort((left, right) => left.startTick - right.startTick || left.track - right.track || left.channel - right.channel || left.pitch - right.pitch || left.endTick - right.endTick || left.id.localeCompare(right.id));
      const tracks = this.trackMeta.map((track) => ({
        ...track,
        noteCount: notes.filter((note) => note.track === track.index).length
      }));
      return {
        midi: {
          format: this.format,
          ticksPerQuarter: this.ticksPerQuarter,
          tracks,
          notes,
          tempos: tempoEvents,
          timeSignatures,
          keySignatures,
          controllers,
          programChanges,
          markers
        },
        diagnostics: this.diagnostics,
        losses: this.losses
      };
    }
  };
  function readMidiFile(bytes, options) {
    const limits = resolveOptions(options);
    if (!isMidiFileBytes(bytes)) {
      return {
        format: "unknown",
        container: "binary",
        readerVersion: MIDI_READER_VERSION,
        fidelity: "event-timing",
        diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The input is not a Standard MIDI File")],
        losses: []
      };
    }
    if (bytes.length > limits.maxInputBytes) {
      return {
        format: "midi",
        container: "binary",
        readerVersion: MIDI_READER_VERSION,
        fidelity: "event-timing",
        diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)],
        losses: []
      };
    }
    const result = new MidiReader(bytes, options).read();
    return {
      format: "midi",
      container: "binary",
      readerVersion: MIDI_READER_VERSION,
      fidelity: "event-timing",
      ...result.midi === void 0 ? {} : { midi: result.midi },
      diagnostics: result.diagnostics,
      losses: result.losses
    };
  }

  // src/read/reader-score.ts
  function writtenDurationFor(value) {
    const target = fractionToNumber(value);
    for (const base of [1, 2, 4, 8, 16, 32, 64, 128]) {
      for (let dots = 0; dots <= 3; dots += 1) {
        const candidate = makeWrittenDuration(base, dots === 0 ? {} : { dots });
        if (Math.abs(fractionToNumber(writtenDurationToFraction(candidate)) - target) < 1e-9) return candidate;
      }
    }
    return void 0;
  }
  function buildReaderScore(input) {
    const instrumentId = "P1-I1";
    const partId = "P1";
    const staffId = "P1-S1";
    const measures = input.measures.map((measure, measureIndex) => {
      const measureId = `${staffId}-M${measureIndex + 1}`;
      const voiceId = `${measureId}-V1`;
      let position = fraction(0, 1);
      const events = measure.events.map((event, eventIndex) => {
        const eventId = `${voiceId}-E${eventIndex + 1}`;
        const common = {
          id: eventId,
          position,
          writtenDuration: event.writtenDuration,
          ...event.articulations === void 0 ? {} : { articulations: event.articulations },
          ...event.dynamics === void 0 ? {} : { dynamics: event.dynamics },
          ...event.lyrics === void 0 ? {} : { lyrics: event.lyrics }
        };
        const built = event.kind === "rest" ? makeRest({ id: eventId, position, writtenDuration: event.writtenDuration }) : event.kind === "chord" ? makeChord({ ...common, pitches: event.pitches ?? [], ...event.tie === void 0 ? {} : { toneTies: [event.tie] } }) : makeNote({ ...common, pitch: event.pitch ?? makePitch("C", 0, 4), ...event.tie === void 0 ? {} : { tie: event.tie } });
        position = addFractions(position, writtenDurationToFraction(event.writtenDuration));
        return built;
      });
      return makeMeasure({
        id: measureId,
        number: measure.number ?? String(measureIndex + 1),
        ...measureIndex === 0 ? {
          attributes: makeAttributes({
            clef: input.clef ?? makeClef("G", 2),
            key: input.key ?? makeKey(0),
            time: input.time ?? makeTime(4, 4),
            ...input.tempo === void 0 ? {} : { tempo: input.tempo }
          })
        } : {},
        voices: [makeVoice({ id: voiceId, number: 1, events })]
      });
    });
    return makeScore({
      id: "reader-score",
      ...input.title === void 0 ? {} : { title: input.title },
      ...input.composer === void 0 ? {} : { composer: input.composer },
      instruments: [makeInstrument({ id: instrumentId, name: input.instrumentName ?? "Piano" })],
      parts: [makePart({ id: partId, name: input.partName ?? "Piano", instrumentId, staves: [makeStaff({ id: staffId, number: 1, measures })] })]
    });
  }

  // src/read/musescore.ts
  var DURATION_TYPES = {
    whole: 1,
    half: 2,
    quarter: 4,
    eighth: 8,
    "16th": 16,
    "32nd": 32,
    "64th": 64,
    "128th": 128,
    measure: 1
  };
  var CLEFS = {
    G: makeClef("G", 2),
    F: makeClef("F", 4),
    C: makeClef("C", 3),
    PERC: makeClef("percussion"),
    TAB: makeClef("TAB")
  };
  function pitchFromMidi(midi) {
    if (!Number.isInteger(midi) || midi < 0 || midi > 127) return void 0;
    const steps = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
    const alters = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const pitchClass2 = midi % 12;
    return makePitch(steps[pitchClass2], alters[pitchClass2], Math.floor(midi / 12) - 1);
  }
  function writtenDuration(node) {
    const type = textOf(child(node, "durationType"));
    const base = DURATION_TYPES[type];
    if (base === void 0) return void 0;
    const dots = numberText(child(node, "dots"));
    return makeWrittenDuration(base, dots === void 0 ? {} : { dots: Math.max(0, Math.min(3, Math.trunc(dots))) });
  }
  function articulationNames(node) {
    return children(node, "Articulation").map((entry) => textOf(child(entry, "subtype"))).filter((name) => name.length > 0);
  }
  function parseMuseScoreRoot(root, options) {
    const limits = resolveOptions(options);
    const diagnostics = [];
    const losses = [];
    const lost = /* @__PURE__ */ new Set();
    const addLoss = (code, message, path) => {
      const key2 = `${code}:${path ?? ""}`;
      if (lost.has(key2)) return;
      lost.add(key2);
      losses.push(loss(code, message, path));
    };
    const scoreNode = child(root, "Score");
    if (scoreNode === void 0) {
      return { diagnostics: [diagnostic("MUSESCORE_NO_SCORE", "The MuseScore document has no Score element")], losses };
    }
    let title;
    let composer;
    for (const meta of children(scoreNode, "metaTag")) {
      const name = meta.attributes["name"];
      const value = textOf(meta);
      if (name === "workTitle" && value.length > 0) title = value;
      if (name === "composer" && value.length > 0) composer = value;
    }
    if (title === void 0) {
      const workTitle = textOf(child(scoreNode, "workTitle"));
      if (workTitle.length > 0) title = workTitle;
    }
    const partNodes = children(scoreNode, "Part");
    if (partNodes.length === 0) {
      return { diagnostics: [diagnostic("MUSESCORE_NO_PART", "The MuseScore document has no Part element")], losses };
    }
    if (partNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_PART", "Only the first MuseScore part is read", "Part");
    const partNode = partNodes[0];
    const partName = textOf(child(partNode, "trackName")) || "Piano";
    const staffNodes = children(partNode, "Staff");
    if (staffNodes.length === 0) {
      return { diagnostics: [diagnostic("MUSESCORE_NO_STAFF", "The MuseScore part has no Staff element")], losses };
    }
    if (staffNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_STAFF", "Only the first MuseScore staff is read", "Staff");
    const staffNode = staffNodes[0];
    const measureNodes = children(staffNode, "Measure");
    if (measureNodes.length === 0) {
      return { diagnostics: [diagnostic("MUSESCORE_NO_MEASURES", "The MuseScore staff has no Measure elements")], losses };
    }
    if (measureNodes.length > limits.maxMeasures) {
      return { diagnostics: [diagnostic("READER_LIMIT_EXCEEDED", `MuseScore score has more than ${limits.maxMeasures} measures`)], losses };
    }
    let clef = makeClef("G", 2);
    let key = makeKey(0);
    let time = makeTime(4, 4);
    let tempo;
    const measures = [];
    let eventCount = 0;
    for (let measureIndex = 0; measureIndex < measureNodes.length; measureIndex += 1) {
      const measureNode = measureNodes[measureIndex];
      const clefNode = child(measureNode, "Clef");
      const clefText = textOf(child(clefNode, "concertClefType")) || textOf(child(clefNode, "clefType"));
      if (clefText.length > 0) {
        const mapped = CLEFS[clefText.replace(/[0-9].*$/, "")];
        if (mapped === void 0) addLoss("MUSESCORE_UNSUPPORTED_CLEF", `Clef ${clefText} is not in the bounded set`, "Clef");
        else clef = mapped;
      }
      const keyNode = child(measureNode, "KeySig");
      const fifths = numberText(child(keyNode, "accidental"));
      if (fifths !== void 0) key = makeKey(Math.max(-7, Math.min(7, Math.trunc(fifths))));
      const timeNode = child(measureNode, "TimeSig");
      const beats = numberText(child(timeNode, "sigN"));
      const beatUnit = numberText(child(timeNode, "sigD"));
      if (beats !== void 0 && beatUnit !== void 0) time = makeTime(Math.trunc(beats), Math.trunc(beatUnit));
      const tempoNode = child(measureNode, "Tempo");
      const tempoValue = numberText(child(tempoNode, "tempo"));
      if (tempoValue !== void 0 && tempoValue > 0) tempo = makeTempo(Math.round(tempoValue * 60), 4);
      const voiceNodes = children(measureNode, "voice");
      if (voiceNodes.length === 0) {
        addLoss("MUSESCORE_UNSUPPORTED_MEASURE", "A MuseScore measure without a voice was skipped", measureNode.attributes["number"]);
        measures.push({ ...measureNode.attributes["number"] === void 0 ? {} : { number: measureNode.attributes["number"] }, events: [] });
        continue;
      }
      if (voiceNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_VOICE", "Only the first MuseScore voice is read", measureNode.attributes["number"]);
      const events = [];
      for (const eventNode of voiceNodes[0].children) {
        if (eventNode.name === "Rest") {
          const duration2 = writtenDuration(eventNode);
          if (duration2 === void 0) {
            addLoss("MUSESCORE_MISSING_DURATION", "A MuseScore rest has no supported durationType", "Rest");
            continue;
          }
          events.push({ kind: "rest", writtenDuration: duration2 });
          eventCount += 1;
          continue;
        }
        if (eventNode.name !== "Chord") {
          addLoss("MUSESCORE_UNSUPPORTED_ELEMENT", `MuseScore element ${eventNode.name} is not read`, eventNode.name);
          continue;
        }
        const duration = writtenDuration(eventNode);
        if (duration === void 0) {
          addLoss("MUSESCORE_MISSING_DURATION", "A MuseScore chord has no supported durationType", "Chord");
          continue;
        }
        const noteNodes = children(eventNode, "Note");
        const pitches = noteNodes.map((note) => pitchFromMidi(numberText(child(note, "pitch")) ?? Number.NaN)).filter((pitch2) => pitch2 !== void 0);
        if (pitches.length === 0) {
          addLoss("MUSESCORE_INVALID_PITCH", "A MuseScore chord has no readable pitch", "Chord");
          continue;
        }
        const articulations = articulationNames(eventNode);
        const lyricNode = child(eventNode, "Lyrics");
        const lyricText = textOf(child(lyricNode, "text"));
        const event = pitches.length === 1 ? { kind: "note", writtenDuration: duration, pitch: pitches[0], ...articulations.length === 0 ? {} : { articulations }, ...lyricText.length === 0 ? {} : { lyrics: [{ verse: "1", text: lyricText }] } } : { kind: "chord", writtenDuration: duration, pitches, ...articulations.length === 0 ? {} : { articulations }, ...lyricText.length === 0 ? {} : { lyrics: [{ verse: "1", text: lyricText }] } };
        events.push(event);
        eventCount += 1;
        if (eventCount > limits.maxEvents) {
          diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MuseScore score has more than ${limits.maxEvents} events`));
          break;
        }
      }
      measures.push({ ...measureNode.attributes["number"] === void 0 ? {} : { number: measureNode.attributes["number"] }, events });
      if (eventCount > limits.maxEvents) break;
    }
    const score = buildReaderScore({
      ...title === void 0 ? {} : { title },
      ...composer === void 0 ? {} : { composer },
      partName,
      instrumentName: partName,
      clef,
      key,
      time,
      ...tempo === void 0 ? {} : { tempo },
      measures
    });
    return { score, diagnostics, losses };
  }
  function toBytes2(input) {
    return typeof input === "string" ? new TextEncoder().encode(input) : input;
  }
  function decode2(bytes) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return void 0;
    }
  }
  function readMuseScoreText(text, options) {
    const limits = resolveOptions(options);
    const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
    if (parsed.root === void 0) return { format: "musescore", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: parsed.diagnostics, losses: [] };
    const result = parseMuseScoreRoot(parsed.root, options);
    return {
      format: "musescore",
      container: "xml",
      readerVersion: READER_VERSION,
      fidelity: "semantic",
      ...result.score === void 0 ? {} : { score: result.score },
      diagnostics: [...parsed.diagnostics, ...result.diagnostics],
      losses: result.losses
    };
  }
  function readMuseScoreArchive(input, options) {
    const limits = resolveOptions(options);
    const bytes = toBytes2(input);
    if (bytes.length > limits.maxInputBytes) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)], losses: [] };
    const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
    const errors = zip.diagnostics.filter((entry2) => entry2.severity === "error");
    if (errors.length > 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: zip.diagnostics, losses: zip.losses };
    const candidates = [...zip.entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.mscx$/i.test(name)).sort();
    if (candidates.length === 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("MISSING_MSCX", "The archive contains no .mscx score")], losses: zip.losses };
    if (candidates.length > 1) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The archive contains multiple .mscx scores")], losses: zip.losses };
    const entry = zip.entries.get(candidates[0]);
    if (entry === void 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("MISSING_MSCX", "The .mscx entry is missing")], losses: zip.losses };
    const text = decode2(entry.data);
    if (text === void 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("INVALID_ENCODING", "The .mscx entry is not valid UTF-8")], losses: zip.losses };
    const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
    if (parsed.root === void 0) return { format: "musescore", container: "zip", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: [...zip.diagnostics, ...parsed.diagnostics], losses: zip.losses };
    const result = parseMuseScoreRoot(parsed.root, options);
    return {
      format: "musescore",
      container: "zip",
      readerVersion: READER_VERSION,
      fidelity: "semantic",
      ...result.score === void 0 ? {} : { score: result.score },
      diagnostics: [...zip.diagnostics, ...parsed.diagnostics, ...result.diagnostics],
      losses: [...zip.losses, ...result.losses]
    };
  }

  // src/read/abc.ts
  var MAJOR_FIFTHS = {
    C: 0,
    G: 1,
    D: 2,
    A: 3,
    E: 4,
    B: 5,
    "F#": 6,
    "C#": 7,
    F: -1,
    Bb: -2,
    Eb: -3,
    Ab: -4,
    Db: -5,
    Gb: -6,
    Cb: -7
  };
  var MINOR_FIFTHS = {
    A: 0,
    E: 1,
    B: 2,
    "F#": 3,
    "C#": 4,
    "G#": 5,
    "D#": 6,
    "A#": 7,
    D: -1,
    G: -2,
    C: -3,
    F: -4,
    Bb: -5,
    Eb: -6,
    Ab: -7
  };
  function parseLength(value) {
    const match = /^(\d+)\s*\/\s*(\d+)$/.exec(value.trim());
    if (match === null) return void 0;
    const numerator = Number(match[1]);
    const denominator = Number(match[2]);
    if (!Number.isInteger(numerator) || !Number.isInteger(denominator) || numerator <= 0 || denominator <= 0) return void 0;
    return fraction(numerator, denominator);
  }
  function parseMeter(value) {
    const trimmed = value.trim();
    if (trimmed === "C") return { beats: 4, beatUnit: 4 };
    if (trimmed === "C|") return { beats: 2, beatUnit: 2 };
    const match = /^(\d+)\s*\/\s*(\d+)$/.exec(trimmed);
    if (match === null) return void 0;
    const beats = Number(match[1]);
    const beatUnit = Number(match[2]);
    if (!Number.isInteger(beats) || !Number.isInteger(beatUnit) || beats <= 0 || beatUnit <= 0) return void 0;
    return { beats, beatUnit };
  }
  function parseKey(value) {
    const match = /^([A-G][#b]?)(m?)$/.exec(value.trim());
    if (match === null) return void 0;
    const tonic = match[1];
    const minor = match[2] === "m";
    const fifths = (minor ? MINOR_FIFTHS : MAJOR_FIFTHS)[tonic];
    if (fifths === void 0) return void 0;
    return { fifths, ...minor ? { mode: "minor" } : {} };
  }
  function parseTempo(value) {
    const match = /^(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/.exec(value.trim()) ?? /^(\d+)$/.exec(value.trim());
    if (match === null) return void 0;
    const bpm = Number(match[match.length - 1]);
    return Number.isFinite(bpm) && bpm > 0 ? bpm : void 0;
  }
  function accidentalValue(text) {
    if (text.startsWith("^^") || text.startsWith("__")) return text.startsWith("^") ? 2 : -2;
    if (text.startsWith("^")) return 1;
    if (text.startsWith("_")) return -1;
    return 0;
  }
  function parseDurationSuffix(text, index, unit) {
    let position = index;
    let numerator = 1;
    let denominator = 1;
    let hasSuffix = false;
    if (text[position] === "/") {
      hasSuffix = true;
      position += 1;
      if (text[position] === "/") {
        denominator = 2;
        position += 1;
      } else {
        const match = /^\d+/.exec(text.slice(position));
        if (match === null) denominator = 2;
        else {
          denominator = Number(match[0]);
          position += match[0].length;
        }
      }
    } else {
      const match = /^\d+/.exec(text.slice(position));
      if (match !== null) {
        hasSuffix = true;
        numerator = Number(match[0]);
        position += match[0].length;
        if (text[position] === "/") {
          position += 1;
          const denominatorMatch = /^\d+/.exec(text.slice(position));
          if (denominatorMatch !== null) {
            denominator = Number(denominatorMatch[0]);
            position += denominatorMatch[0].length;
          }
        }
      }
    }
    if (!hasSuffix) return { value: unit, next: index };
    if (numerator <= 0 || denominator <= 0) return { value: unit, next: position };
    return { value: divideFractions(multiplyFractions(unit, fraction(numerator, 1)), fraction(denominator, 1)), next: position };
  }
  function readAbc(text, options) {
    const limits = resolveOptions(options);
    const diagnostics = [];
    const losses = [];
    const lines = text.split(/\r?\n/);
    if (lines.length > limits.maxAbcLines) diagnostics.push(diagnostic("ABC_TOO_MANY_LINES", `ABC has more than ${limits.maxAbcLines} lines`));
    const usable = lines.slice(0, limits.maxAbcLines);
    let title;
    let composer;
    let time = makeTime(4, 4);
    let unit = fraction(1, 8);
    let key = makeKey(0);
    let tempo;
    let sawKey = false;
    const body = [];
    for (const rawLine of usable) {
      const line = rawLine.length > limits.maxAbcLineLength ? rawLine.slice(0, limits.maxAbcLineLength) : rawLine;
      if (rawLine.length > limits.maxAbcLineLength) diagnostics.push(diagnostic("ABC_LINE_TOO_LONG", `An ABC line was truncated to ${limits.maxAbcLineLength} characters`));
      const trimmed = line.trim();
      if (trimmed.length === 0 || trimmed.startsWith("%")) continue;
      if (!sawKey) {
        const match = /^([A-Za-z]):\s*(.*)$/.exec(trimmed);
        if (match !== null) {
          const code = match[1].toUpperCase();
          const value = match[2].trim();
          if (code === "T") title = value;
          else if (code === "C") composer = value;
          else if (code === "M") {
            const meter = parseMeter(value);
            if (meter === void 0) losses.push(loss("ABC_UNSUPPORTED_METER", `Meter ${value} is not supported`));
            else time = makeTime(meter.beats, meter.beatUnit);
          } else if (code === "L") {
            const length = parseLength(value);
            if (length === void 0) losses.push(loss("ABC_UNSUPPORTED_LENGTH", `Default length ${value} is not supported`));
            else unit = length;
          } else if (code === "Q") {
            const bpm = parseTempo(value);
            if (bpm === void 0) losses.push(loss("ABC_UNSUPPORTED_TEMPO", `Tempo ${value} is not supported`));
            else tempo = makeTempo(bpm, 4);
          } else if (code === "K") {
            const parsed = parseKey(value);
            if (parsed === void 0) {
              diagnostics.push(diagnostic("ABC_MISSING_KEY", `Key ${value} is not supported; C major was used`, "K", "warning"));
              key = makeKey(0);
            } else key = makeKey(parsed.fifths, parsed.mode);
            sawKey = true;
          } else if (code === "V") {
            losses.push(loss("ABC_UNSUPPORTED_VOICE", "ABC voices are not read"));
          } else if (code === "w") {
            losses.push(loss("ABC_UNSUPPORTED_LYRICS", "ABC lyric lines are not read"));
          }
          continue;
        }
      }
      body.push(trimmed);
    }
    if (!sawKey) diagnostics.push(diagnostic("ABC_MISSING_KEY", "ABC has no K: header; C major was used", "K", "warning"));
    const measures = [];
    let events = [];
    let measureNumber = 1;
    let lastTieIndex = -1;
    const finishMeasure = () => {
      if (events.length === 0) return;
      measures.push({ number: String(measureNumber), events });
      events = [];
      measureNumber += 1;
    };
    const pushEvent = (event) => {
      events.push(event);
      if (events.length > limits.maxEvents) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `ABC has more than ${limits.maxEvents} events`));
    };
    const source = body.join("\n");
    let index = 0;
    while (index < source.length) {
      const char = source[index];
      if (/\s/.test(char)) {
        index += 1;
        continue;
      }
      if (char === "%") {
        const end = source.indexOf("\n", index);
        index = end < 0 ? source.length : end + 1;
        continue;
      }
      if (char === "V" && source[index + 1] === ":") {
        losses.push(loss("ABC_UNSUPPORTED_VOICE", "ABC voices are not read"));
        const end = source.indexOf("\n", index);
        index = end < 0 ? source.length : end + 1;
        continue;
      }
      if (char === "|" || char === ":") {
        let end = index;
        while (end < source.length && /[|:\]]/.test(source[end])) end += 1;
        if (source.slice(index, end).includes(":")) losses.push(loss("ABC_UNSUPPORTED_REPEAT", "ABC repeat marks are not read"));
        finishMeasure();
        index = end;
        continue;
      }
      if (char === "[") {
        const close = source.indexOf("]", index + 1);
        if (close < 0) {
          diagnostics.push(diagnostic("ABC_INVALID_TOKEN", "Unterminated ABC chord", "body"));
          break;
        }
        const chordText = source.slice(index + 1, close);
        const pitches = [];
        for (const noteMatch of chordText.matchAll(/(\^{1,2}|_{1,2}|=)?([A-Ga-g])([',]*)/g)) {
          const accidental = accidentalValue(noteMatch[1] ?? "");
          const letter = noteMatch[2];
          const octaveMarks = noteMatch[3] ?? "";
          let octave = letter === letter.toLowerCase() ? 5 : 4;
          for (const mark of octaveMarks) octave += mark === "'" ? 1 : -1;
          pitches.push(makePitch(letter.toUpperCase(), accidental, octave));
        }
        const duration = parseDurationSuffix(source, close + 1, unit);
        const written = writtenDurationFor(duration.value);
        if (written === void 0) losses.push(loss("ABC_UNSUPPORTED_DURATION", "An ABC chord duration is not a supported written duration"));
        else if (pitches.length === 0) losses.push(loss("ABC_EMPTY_CHORD", "An ABC chord has no notes"));
        else pushEvent({ kind: "chord", writtenDuration: written, pitches });
        index = duration.next;
        continue;
      }
      if (/[\^_=]/.test(char) || /[A-Ga-gzZxX]/.test(char)) {
        const start = index;
        let accidentals = "";
        while (index < source.length && /[\^_=]/.test(source[index])) {
          accidentals += source[index];
          index += 1;
        }
        const letter = source[index];
        if (letter === void 0) {
          diagnostics.push(diagnostic("ABC_INVALID_TOKEN", "ABC note is incomplete", "body"));
          break;
        }
        if (!/[A-Ga-gzZxX]/.test(letter)) {
          diagnostics.push(diagnostic("ABC_INVALID_TOKEN", `ABC token ${source.slice(start, index + 1)} is invalid`, "body"));
          index += 1;
          continue;
        }
        index += 1;
        let octave = letter === letter.toLowerCase() && /[a-g]/.test(letter) ? 5 : 4;
        while (index < source.length && (source[index] === "'" || source[index] === ",")) {
          octave += source[index] === "'" ? 1 : -1;
          index += 1;
        }
        const duration = parseDurationSuffix(source, index, unit);
        index = duration.next;
        const written = writtenDurationFor(duration.value);
        if (written === void 0) {
          losses.push(loss("ABC_UNSUPPORTED_DURATION", "An ABC duration is not a supported written duration", source.slice(start, index)));
          continue;
        }
        if (/[zZxX]/.test(letter)) pushEvent({ kind: "rest", writtenDuration: written });
        else {
          const pitch2 = makePitch(letter.toUpperCase(), accidentalValue(accidentals), octave);
          const previous = lastTieIndex >= 0 && lastTieIndex === events.length - 1 ? events[lastTieIndex] : void 0;
          const tied = previous !== void 0 && previous.kind === "note" && previous.pitch !== void 0 && previous.pitch.step === pitch2.step && previous.pitch.alter === pitch2.alter && previous.pitch.octave === pitch2.octave;
          if (lastTieIndex >= 0 && !tied) losses.push(loss("ABC_UNSUPPORTED_TIE", "An ABC tie did not connect the same pitch"));
          const event = { kind: "note", writtenDuration: written, pitch: pitch2, ...tied ? { tie: { stop: true } } : {} };
          pushEvent(event);
          lastTieIndex = -1;
        }
        continue;
      }
      if (char === "-") {
        if (events.length > 0 && events[events.length - 1].kind !== "rest") {
          const previous = events[events.length - 1];
          events[events.length - 1] = { ...previous, tie: { ...previous.tie ?? {}, start: true } };
          lastTieIndex = events.length - 1;
        }
        index += 1;
        continue;
      }
      if (/[(){}!+~"<>&]/.test(char)) {
        losses.push(loss("ABC_UNSUPPORTED_FEATURE", `ABC feature ${char} is not read`));
        index += 1;
        continue;
      }
      diagnostics.push(diagnostic("ABC_INVALID_TOKEN", `ABC token ${char} is not supported`, "body"));
      index += 1;
    }
    finishMeasure();
    if (measures.length === 0) diagnostics.push(diagnostic("ABC_NO_MEASURES", "ABC has no readable measures", "body"));
    if (measures.length > limits.maxMeasures) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `ABC has more than ${limits.maxMeasures} measures`));
    const score = buildReaderScore({
      ...title === void 0 ? {} : { title },
      ...composer === void 0 ? {} : { composer },
      partName: "Piano",
      instrumentName: "Piano",
      clef: makeClef("G", 2),
      key,
      time,
      ...tempo === void 0 ? {} : { tempo },
      measures: measures.slice(0, limits.maxMeasures)
    });
    return {
      format: "abc",
      container: "text",
      readerVersion: READER_VERSION,
      fidelity: "semantic",
      score,
      diagnostics,
      losses
    };
  }

  // src/read/mei.ts
  var DURATIONS = {
    "1": 1,
    "2": 2,
    "4": 4,
    "8": 8,
    "16": 16,
    "32": 32,
    "64": 64,
    "128": 128
  };
  var ACCIDENTALS = {
    s: 1,
    f: -1,
    n: 0,
    ss: 2,
    ff: -2,
    x: 2,
    xs: 2,
    xf: -2
  };
  var ARTICULATIONS = {
    stacc: "staccato",
    acc: "accent",
    ten: "tenuto",
    marc: "marcato",
    stacciss: "staccatissimo"
  };
  function findFirst(node, name) {
    if (node === void 0) return void 0;
    if (node.name === name) return node;
    for (const entry of node.children) {
      const found = findFirst(entry, name);
      if (found !== void 0) return found;
    }
    return void 0;
  }
  function keyFifths(value) {
    if (value === void 0) return void 0;
    const trimmed = value.trim();
    if (/^-?\d+$/.test(trimmed)) return Math.max(-7, Math.min(7, Number(trimmed)));
    const match = /^(-?)(\d+)([sf])$/.exec(trimmed);
    if (match === null) return void 0;
    const amount = Number(match[2]);
    const sign = match[1] === "-" || match[3] === "f" ? -1 : 1;
    return Math.max(-7, Math.min(7, sign * amount));
  }
  function durationFor(node) {
    if (node.name === "mRest") return makeWrittenDuration(1);
    const raw = node.attributes["dur"];
    if (raw === void 0) return void 0;
    const base = DURATIONS[raw];
    if (base === void 0) return void 0;
    const dots = node.attributes["dots"];
    return makeWrittenDuration(base, dots === void 0 ? {} : { dots: Math.max(0, Math.min(3, Number(dots) || 0)) });
  }
  function notePitch(node) {
    const pname = node.attributes["pname"]?.toLowerCase();
    if (pname === void 0 || !["a", "b", "c", "d", "e", "f", "g"].includes(pname)) return void 0;
    const octave = Number(node.attributes["oct"]);
    if (!Number.isInteger(octave)) return void 0;
    const accidental = node.attributes["accid"];
    return makePitch(pname.toUpperCase(), accidental === void 0 ? 0 : ACCIDENTALS[accidental] ?? 0, octave);
  }
  function noteEvent(node) {
    const writtenDuration2 = durationFor(node);
    if (writtenDuration2 === void 0) return void 0;
    const pitch2 = notePitch(node);
    if (pitch2 === void 0) return void 0;
    const tieValue = node.attributes["tie"];
    const tie = tieValue === "i" ? { start: true } : tieValue === "t" ? { stop: true } : tieValue === "m" ? { start: true, stop: true } : void 0;
    const articulation = node.attributes["artic"] === void 0 ? void 0 : ARTICULATIONS[node.attributes["artic"]];
    const syl = textOf(findFirst(node, "syl"));
    return {
      kind: "note",
      writtenDuration: writtenDuration2,
      pitch: pitch2,
      ...tie === void 0 ? {} : { tie },
      ...articulation === void 0 ? {} : { articulations: [articulation] },
      ...syl.length === 0 ? {} : { lyrics: [{ verse: "1", text: syl }] }
    };
  }
  function readMei(text, options) {
    const limits = resolveOptions(options);
    const diagnostics = [];
    const losses = [];
    const lost = /* @__PURE__ */ new Set();
    const addLoss = (code, message, path) => {
      const key2 = `${code}:${path ?? ""}`;
      if (lost.has(key2)) return;
      lost.add(key2);
      losses.push(loss(code, message, path));
    };
    const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
    if (parsed.root === void 0) return { format: "mei", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: parsed.diagnostics, losses };
    const root = parsed.root;
    const scoreNode = findFirst(root, "score");
    if (scoreNode === void 0) return { format: "mei", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: [...parsed.diagnostics, diagnostic("MEI_NO_SCORE", "The MEI document has no score element")], losses };
    const title = textOf(findFirst(findFirst(root, "titleStmt"), "title"));
    const composer = textOf(findFirst(findFirst(root, "titleStmt"), "persName"));
    const scoreDef = findFirst(scoreNode, "scoreDef");
    const staffDef = findFirst(scoreDef, "staffDef");
    const clefShape = staffDef?.attributes["clef.shape"];
    const clefLine = staffDef?.attributes["clef.line"] === void 0 ? void 0 : Number(staffDef.attributes["clef.line"]);
    let clef = makeClef("G", 2);
    if (clefShape === "F") clef = makeClef("F", clefLine ?? 4);
    else if (clefShape === "C") clef = makeClef("C", clefLine ?? 3);
    else if (clefShape === "perc") clef = makeClef("percussion");
    else if (clefShape === "TAB") clef = makeClef("TAB");
    const fifths = keyFifths(scoreDef?.attributes["key.sig"]);
    const key = makeKey(fifths ?? 0);
    const beats = Number(scoreDef?.attributes["meter.count"] ?? 4);
    const beatUnit = Number(scoreDef?.attributes["meter.unit"] ?? 4);
    const time = makeTime(Number.isInteger(beats) ? beats : 4, Number.isInteger(beatUnit) ? beatUnit : 4);
    const tempoNode = findFirst(scoreDef, "tempo");
    const tempoValue = Number(tempoNode?.attributes["mm"] ?? tempoNode?.attributes["midi.bpm"] ?? textOf(tempoNode));
    const tempo = Number.isFinite(tempoValue) && tempoValue > 0 ? makeTempo(Math.round(tempoValue), 4) : void 0;
    const section = findFirst(scoreNode, "section");
    const measureNodes = section === void 0 ? [] : children(section, "measure");
    if (measureNodes.length === 0) diagnostics.push(diagnostic("MEI_NO_MEASURES", "The MEI score has no measures"));
    if (measureNodes.length > limits.maxMeasures) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MEI score has more than ${limits.maxMeasures} measures`));
    const measures = [];
    let eventCount = 0;
    for (const measureNode of measureNodes.slice(0, limits.maxMeasures)) {
      const staffNodes = children(measureNode, "staff");
      if (staffNodes.length > 1) addLoss("MEI_UNSUPPORTED_MULTI_STAFF", "Only the first MEI staff is read", measureNode.attributes["n"]);
      const layer = findFirst(staffNodes[0], "layer");
      if (layer === void 0) {
        addLoss("MEI_UNSUPPORTED_MEASURE", "An MEI measure without a layer was skipped", measureNode.attributes["n"]);
        measures.push({ ...measureNode.attributes["n"] === void 0 ? {} : { number: measureNode.attributes["n"] }, events: [] });
        continue;
      }
      const events = [];
      for (const node of layer.children) {
        if (node.name === "note") {
          const event = noteEvent(node);
          if (event === void 0) addLoss("MEI_INVALID_NOTE", "An MEI note has no supported pitch or duration", "note");
          else {
            events.push(event);
            eventCount += 1;
          }
        } else if (node.name === "rest" || node.name === "mRest" || node.name === "space") {
          const writtenDuration2 = durationFor(node) ?? makeWrittenDuration(4);
          events.push({ kind: "rest", writtenDuration: writtenDuration2 });
          eventCount += 1;
        } else if (node.name === "chord") {
          const writtenDuration2 = durationFor(node) ?? makeWrittenDuration(4);
          const pitches = children(node, "note").map(notePitch).filter((pitch2) => pitch2 !== void 0);
          if (pitches.length === 0) addLoss("MEI_INVALID_CHORD", "An MEI chord has no readable notes", "chord");
          else {
            events.push({ kind: "chord", writtenDuration: writtenDuration2, pitches });
            eventCount += 1;
          }
        } else if (node.name === "beam" || node.name === "tuplet") {
          addLoss("MEI_UNSUPPORTED_GROUP", `MEI ${node.name} grouping is not read`, node.name);
          for (const childNode of node.children) {
            if (childNode.name === "note") {
              const event = noteEvent(childNode);
              if (event !== void 0) {
                events.push(event);
                eventCount += 1;
              }
            }
          }
        } else if (node.name !== "clef" && node.name !== "keySig" && node.name !== "meterSig" && node.name !== "dynam" && node.name !== "dir") {
          addLoss("MEI_UNSUPPORTED_ELEMENT", `MEI element ${node.name} is not read`, node.name);
        }
        if (eventCount > limits.maxEvents) {
          diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MEI score has more than ${limits.maxEvents} events`));
          break;
        }
      }
      measures.push({ ...measureNode.attributes["n"] === void 0 ? {} : { number: measureNode.attributes["n"] }, events });
      if (eventCount > limits.maxEvents) break;
    }
    const score = buildReaderScore({
      ...title.length === 0 ? {} : { title },
      ...composer.length === 0 ? {} : { composer },
      partName: "Piano",
      instrumentName: "Piano",
      clef,
      key,
      time,
      ...tempo === void 0 ? {} : { tempo },
      measures
    });
    return {
      format: "mei",
      container: "xml",
      readerVersion: READER_VERSION,
      fidelity: "semantic",
      score,
      diagnostics: [...parsed.diagnostics, ...diagnostics],
      losses
    };
  }

  // src/read/index.ts
  function toBytes3(input) {
    return typeof input === "string" ? new TextEncoder().encode(input) : input;
  }
  function decode3(bytes) {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      return void 0;
    }
  }
  function unknownResult(container, diagnostics, losses = []) {
    return { format: "unknown", container, readerVersion: READER_VERSION, fidelity: "lossy", diagnostics, losses };
  }
  function musicXmlResult(container, diagnostics, losses, score) {
    return {
      format: "musicxml",
      container,
      readerVersion: READER_VERSION,
      fidelity: "semantic",
      ...score === void 0 ? {} : { score },
      diagnostics,
      losses
    };
  }
  function parseXmlText(text, options) {
    const limits = resolveOptions(options);
    return parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
  }
  function readMusicXml(text, options) {
    const parsed = parseXmlText(text, options);
    if (parsed.root === void 0) return unknownResult("xml", parsed.diagnostics);
    const result = parseMusicXmlRoot(parsed.root, options);
    return musicXmlResult("xml", [...parsed.diagnostics, ...result.diagnostics], result.losses, result.score);
  }
  function readMxl(bytes, options) {
    const limits = resolveOptions(options);
    if (bytes.length > limits.maxInputBytes) return unknownResult("zip", [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)]);
    const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
    const errors = zip.diagnostics.filter((entry) => entry.severity === "error");
    if (errors.length > 0) return unknownResult("zip", zip.diagnostics, zip.losses);
    const containerEntry = zip.entries.get("META-INF/container.xml");
    let rootEntryName;
    const diagnostics = [];
    if (containerEntry !== void 0) {
      const containerText = decode3(containerEntry.data);
      if (containerText === void 0) return unknownResult("zip", [diagnostic("INVALID_ENCODING", "META-INF/container.xml is not valid UTF-8")], zip.losses);
      const containerParsed = parseXmlText(containerText, options);
      if (containerParsed.root === void 0) return unknownResult("zip", [...zip.diagnostics, ...containerParsed.diagnostics], zip.losses);
      const rootfiles = children(child(containerParsed.root, "rootfiles"), "rootfile").map((rootfile) => rootfile.attributes["full-path"]).filter((value) => typeof value === "string" && value.length > 0);
      if (rootfiles.length === 0) return unknownResult("zip", [...zip.diagnostics, diagnostic("MISSING_ROOTFILE", "META-INF/container.xml has no rootfile")], zip.losses);
      if (rootfiles.length > 1) return unknownResult("zip", [...zip.diagnostics, diagnostic("FORMAT_DETECTION_AMBIGUOUS", "META-INF/container.xml has multiple rootfiles")], zip.losses);
      rootEntryName = rootfiles[0];
    } else {
      const candidates = [...zip.entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(name));
      if (candidates.length === 0) return unknownResult("zip", [...zip.diagnostics, diagnostic("MISSING_CONTAINER", "META-INF/container.xml is missing and no MusicXML entry was found")], zip.losses);
      if (candidates.length > 1) return unknownResult("zip", [...zip.diagnostics, diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The ZIP has multiple possible MusicXML roots and no container.xml")], zip.losses);
      rootEntryName = candidates[0];
      diagnostics.push(diagnostic("MISSING_CONTAINER", "META-INF/container.xml is missing; the single MusicXML entry was used", void 0, "warning"));
    }
    if (rootEntryName === void 0) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("MISSING_ROOTFILE", "No MusicXML root entry was found")], zip.losses);
    const rootEntry = zip.entries.get(rootEntryName);
    if (rootEntry === void 0) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("MISSING_ROOTFILE", `Root entry ${rootEntryName} is not in the archive`)], zip.losses);
    const rootText = decode3(rootEntry.data);
    if (rootText === void 0) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("INVALID_ENCODING", `Root entry ${rootEntryName} is not valid UTF-8`)], zip.losses);
    const parsed = parseXmlText(rootText, options);
    if (parsed.root === void 0) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, ...parsed.diagnostics], zip.losses);
    const result = parseMusicXmlRoot(parsed.root, options);
    return musicXmlResult("zip", [...zip.diagnostics, ...diagnostics, ...parsed.diagnostics, ...result.diagnostics], [...zip.losses, ...result.losses], result.score);
  }
  function readMusicFile(input, options) {
    const bytes = toBytes3(input);
    const limits = resolveOptions(options);
    if (bytes.length > limits.maxInputBytes) return unknownResult("unknown", [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)]);
    const detection = detectMusicFormat(bytes, options);
    if (detection.format === "unknown") return unknownResult(detection.container, detection.diagnostics);
    if (detection.format === "midi") return readMidiFile(bytes, options);
    if (detection.format === "musescore") {
      if (detection.container === "zip") return readMuseScoreArchive(bytes, options);
      const text = decode3(bytes);
      if (text === void 0) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
      return readMuseScoreText(text, options);
    }
    if (detection.format === "abc") {
      const text = decode3(bytes);
      if (text === void 0) return unknownResult("text", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
      return readAbc(text, options);
    }
    if (detection.format === "mei") {
      const text = decode3(bytes);
      if (text === void 0) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
      return readMei(text, options);
    }
    if (detection.container === "xml") {
      const text = decode3(bytes);
      if (text === void 0) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
      return readMusicXml(text, options);
    }
    return readMxl(bytes, options);
  }

  // src/timeline/types.ts
  var TIMELINE_VERSION = "0.1.0";

  // src/timeline/build.ts
  var BEAT_UNITS3 = /* @__PURE__ */ new Set([1, 2, 4, 8, 16, 32, 64, 128]);
  var DEFAULT_MAX_MEASURE_VISITS = 1e4;
  var DEFAULT_MAX_JUMPS = 1e3;
  function diagnostic2(code, message, path, severity = "error") {
    return { code, severity, message, ...path === void 0 ? {} : { path } };
  }
  function roundSeconds2(value) {
    return Math.round(value * 1e9) / 1e9;
  }
  function tempoSecondsPerWhole(tempo) {
    const dots = tempo.dots ?? 0;
    const dotFactor = 2 - 1 / 2 ** dots;
    return tempo.beatUnit / dotFactor * (60 / tempo.beatsPerMinute);
  }
  function sameTempo(left, right) {
    if (left === void 0 || right === void 0) return left === right;
    return left.beatsPerMinute === right.beatsPerMinute && left.beatUnit === right.beatUnit && (left.dots ?? 0) === (right.dots ?? 0);
  }
  function tempoFromDirection(direction) {
    const beatsPerMinute = Number(direction.value);
    if (!Number.isFinite(beatsPerMinute) || beatsPerMinute <= 0) return void 0;
    const beatUnit = direction.beatUnit ?? 4;
    if (!BEAT_UNITS3.has(beatUnit)) return void 0;
    return { beatsPerMinute, beatUnit, ...direction.beatUnitDots === void 0 ? {} : { dots: direction.beatUnitDots } };
  }
  function marksOf(event) {
    return {
      dynamics: event.dynamics ?? [],
      articulations: event.articulations ?? [],
      ornaments: event.ornaments ?? []
    };
  }
  function graceDurationOf(grace) {
    const candidate = grace?.makeTime ?? grace?.stealTimePrevious ?? grace?.stealTimeFollowing;
    if (candidate !== void 0 && candidate.numerator > 0 && candidate.denominator > 0) return candidate;
    return fraction(1, 16);
  }
  function endingNumbers(value) {
    return value.split(",").map((part) => part.trim()).filter((part) => part.length > 0);
  }
  var TimelineBuilder = class {
    score;
    maxMeasureVisits;
    maxJumps;
    defaultTempo;
    diagnostics = [];
    events = [];
    tempoMap = [];
    pendingTies = /* @__PURE__ */ new Map();
    missingMeasureWarned = /* @__PURE__ */ new Set();
    measureInfos = [];
    repeatRanges = [];
    repeatByEnd = /* @__PURE__ */ new Map();
    endingByMeasure = /* @__PURE__ */ new Map();
    endingEndByNumber = /* @__PURE__ */ new Map();
    segnoByTarget = /* @__PURE__ */ new Map();
    codaByTarget = /* @__PURE__ */ new Map();
    dacapo;
    dalsegno;
    tocoda;
    fine;
    currentTime = 0;
    currentTempo;
    currentSecondsPerWhole;
    repeatPasses = /* @__PURE__ */ new Map();
    completedPass = 1;
    constructor(score, options) {
      this.score = score;
      this.maxMeasureVisits = options?.maxMeasureVisits ?? DEFAULT_MAX_MEASURE_VISITS;
      this.maxJumps = options?.maxJumps ?? DEFAULT_MAX_JUMPS;
      const requestedTempo = options?.defaultTempo;
      if (requestedTempo !== void 0 && Number.isFinite(requestedTempo.beatsPerMinute) && requestedTempo.beatsPerMinute > 0 && BEAT_UNITS3.has(requestedTempo.beatUnit)) {
        this.defaultTempo = requestedTempo;
      } else {
        this.defaultTempo = { beatsPerMinute: 120, beatUnit: 4 };
        if (requestedTempo !== void 0) this.diagnostics.push(diagnostic2("INVALID_DEFAULT_TEMPO", "The default tempo is invalid; 120 quarter-note BPM is used", void 0, "warning"));
      }
      this.currentTempo = this.defaultTempo;
      this.currentSecondsPerWhole = tempoSecondsPerWhole(this.defaultTempo);
    }
    build() {
      const validation = validateScore(this.score);
      this.diagnostics.push(...validation);
      if (validation.some((entry) => entry.severity === "error")) {
        return { timelineVersion: TIMELINE_VERSION, events: [], tempoMap: [], totalDuration: 0, diagnostics: this.diagnostics };
      }
      this.measureInfos = this.buildMeasureInfos();
      if (this.measureInfos.length === 0) {
        this.diagnostics.push(diagnostic2("EMPTY_SCORE", "The score has no measures to play"));
        return { timelineVersion: TIMELINE_VERSION, events: [], tempoMap: [], totalDuration: 0, diagnostics: this.diagnostics };
      }
      this.buildRepeats();
      this.buildEndings();
      this.buildNavigation();
      const hasExplicitTempo = this.measureInfos.some((info) => info.tempoAtStart !== void 0 || info.tempoDirections.length > 0);
      const initialTempo = this.measureInfos[0]?.tempoAtStart ?? this.defaultTempo;
      this.currentTempo = initialTempo;
      this.currentSecondsPerWhole = tempoSecondsPerWhole(initialTempo);
      this.tempoMap.push({ scorePosition: ZERO, time: 0, beatsPerMinute: initialTempo.beatsPerMinute, beatUnit: initialTempo.beatUnit, ...initialTempo.dots === void 0 ? {} : { dots: initialTempo.dots } });
      if (!hasExplicitTempo) this.diagnostics.push(diagnostic2("DEFAULT_TEMPO", "No tempo is written; 120 quarter-note BPM is used", void 0, "warning"));
      this.traverse();
      return {
        timelineVersion: TIMELINE_VERSION,
        events: this.events,
        tempoMap: this.tempoMap,
        totalDuration: roundSeconds2(this.currentTime),
        diagnostics: this.diagnostics
      };
    }
    buildMeasureInfos() {
      const firstPart = this.score.parts[0];
      const firstStaff = firstPart?.staves[0];
      if (firstPart === void 0 || firstStaff === void 0 || firstStaff.measures.length === 0) return [];
      let currentTime = { beats: 4, beatUnit: 4 };
      let currentTempo;
      let position = ZERO;
      const infos = [];
      for (const [index, measure] of firstStaff.measures.entries()) {
        if (measure.attributes?.time !== void 0) currentTime = measure.attributes.time;
        if (measure.attributes?.tempo !== void 0) currentTempo = measure.attributes.tempo;
        let length = measure.length;
        if (length === void 0 || length.numerator <= 0 || length.denominator <= 0) length = fraction(currentTime.beats, currentTime.beatUnit);
        const barlines = measure.barlines ?? [];
        const repeatForwardBarline = barlines.find((barline) => barline.repeat?.direction === "forward");
        const repeatBackwardBarline = barlines.find((barline) => barline.repeat?.direction === "backward");
        const endings = barlines.flatMap((barline) => barline.ending === void 0 ? [] : [{ number: barline.ending.number, type: barline.ending.type, location: barline.location }]);
        infos.push({
          index,
          number: measure.number,
          length,
          startPosition: position,
          ...currentTempo === void 0 ? {} : { tempoAtStart: currentTempo },
          tempoDirections: (measure.directions ?? []).filter((direction) => direction.kind === "tempo"),
          navigation: measure.navigation ?? [],
          ...repeatForwardBarline === void 0 ? {} : { repeatForward: { location: repeatForwardBarline.location, times: Math.max(1, repeatForwardBarline.repeat?.times ?? 2) } },
          ...repeatBackwardBarline === void 0 ? {} : { repeatBackward: { location: repeatBackwardBarline.location, times: Math.max(1, repeatBackwardBarline.repeat?.times ?? 2) } },
          endings
        });
        position = addFractions(position, length);
      }
      return infos;
    }
    buildRepeats() {
      let pendingForward;
      for (const info of this.measureInfos) {
        if (info.repeatForward !== void 0) {
          const start = info.repeatForward.location === "right" ? info.index + 1 : info.index;
          if (pendingForward !== void 0) this.diagnostics.push(diagnostic2("NESTED_REPEAT_NOT_SUPPORTED", "Nested repeats are not represented; the outer repeat is used", `measures[${info.index}]`, "warning"));
          else pendingForward = { start, times: info.repeatForward.times };
        }
        if (info.repeatBackward !== void 0) {
          const end = info.repeatBackward.location === "left" ? info.index - 1 : info.index;
          if (pendingForward === void 0) {
            this.diagnostics.push(diagnostic2("REPEAT_WITHOUT_START", "A backward repeat has no forward repeat", `measures[${info.index}]`));
          } else if (end < pendingForward.start) {
            this.diagnostics.push(diagnostic2("INVALID_REPEAT_RANGE", "A repeat end is before its start", `measures[${info.index}]`));
          } else {
            const range = { start: pendingForward.start, end, times: pendingForward.times };
            this.repeatRanges.push(range);
            if (this.repeatByEnd.has(end)) this.diagnostics.push(diagnostic2("DUPLICATE_REPEAT_END", "Two repeats end at the same measure", `measures[${end}]`, "warning"));
            else this.repeatByEnd.set(end, range);
          }
          pendingForward = void 0;
        }
      }
      if (pendingForward !== void 0) this.diagnostics.push(diagnostic2("REPEAT_WITHOUT_END", "A forward repeat has no backward repeat"));
      this.repeatRanges.sort((left, right) => left.start - right.start);
    }
    buildEndings() {
      const starts = /* @__PURE__ */ new Map();
      const ends = /* @__PURE__ */ new Map();
      for (const info of this.measureInfos) {
        for (const ending of info.endings) {
          if (ending.type === "start") {
            const start = ending.location === "right" ? info.index + 1 : info.index;
            if (starts.has(ending.number)) this.diagnostics.push(diagnostic2("ENDING_START_DUPLICATE", `Ending ${ending.number} starts twice`, `measures[${info.index}]`, "warning"));
            else starts.set(ending.number, start);
          } else {
            const end = ending.location === "left" ? info.index - 1 : info.index;
            if (ends.has(ending.number)) this.diagnostics.push(diagnostic2("ENDING_STOP_DUPLICATE", `Ending ${ending.number} stops twice`, `measures[${info.index}]`, "warning"));
            else ends.set(ending.number, end);
          }
        }
      }
      for (const [number2, start] of starts) {
        const end = ends.get(number2);
        if (end === void 0) {
          this.diagnostics.push(diagnostic2("ENDING_WITHOUT_STOP", `Ending ${number2} has no stop`));
          continue;
        }
        if (end < start) {
          this.diagnostics.push(diagnostic2("INVALID_ENDING_RANGE", `Ending ${number2} ends before it starts`));
          continue;
        }
        this.endingEndByNumber.set(number2, end);
        for (let index = start; index <= end; index += 1) {
          const existing = this.endingByMeasure.get(index);
          if (existing !== void 0 && existing !== number2) this.diagnostics.push(diagnostic2("ENDING_OVERLAP", `Endings ${existing} and ${number2} overlap at measure ${index}`, `measures[${index}]`, "warning"));
          else this.endingByMeasure.set(index, number2);
        }
      }
      for (const number2 of ends.keys()) {
        if (!starts.has(number2)) this.diagnostics.push(diagnostic2("ENDING_WITHOUT_START", `Ending ${number2} has no start`));
      }
    }
    buildNavigation() {
      for (const info of this.measureInfos) {
        for (const direction of info.navigation.length === 0 ? [] : []) void direction;
        for (const direction of this.score.parts[0]?.staves[0]?.measures[info.index]?.directions ?? []) {
          if (direction.kind !== "navigation") continue;
          const target = direction.targetId ?? "default";
          if (direction.value === "segno") {
            if (this.segnoByTarget.has(target)) this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_TARGET", `Segno target ${target} is declared twice`, `measures[${info.index}]`, "warning"));
            else this.segnoByTarget.set(target, info.index);
          } else if (direction.value === "coda") {
            if (this.codaByTarget.has(target)) this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_TARGET", `Coda target ${target} is declared twice`, `measures[${info.index}]`, "warning"));
            else this.codaByTarget.set(target, info.index);
          }
        }
        for (const control of info.navigation) {
          if (control.kind === "da-capo") {
            if (this.dacapo === void 0) this.dacapo = info.index;
            else this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_CONTROL", "D.C. is declared more than once", `measures[${info.index}]`, "warning"));
          } else if (control.kind === "dal-segno") {
            if (this.dalsegno === void 0) this.dalsegno = { index: info.index, ...control.targetId === void 0 ? {} : { targetId: control.targetId } };
            else this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_CONTROL", "D.S. is declared more than once", `measures[${info.index}]`, "warning"));
          } else if (control.kind === "to-coda") {
            if (this.tocoda === void 0) this.tocoda = { index: info.index, ...control.targetId === void 0 ? {} : { targetId: control.targetId } };
            else this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_CONTROL", "To Coda is declared more than once", `measures[${info.index}]`, "warning"));
          } else if (control.kind === "fine") {
            if (this.fine === void 0) this.fine = info.index;
            else this.diagnostics.push(diagnostic2("DUPLICATE_NAVIGATION_CONTROL", "Fine is declared more than once", `measures[${info.index}]`, "warning"));
          }
        }
      }
    }
    findTarget(map, targetId) {
      if (targetId !== void 0) return map.get(targetId);
      return map.get("default") ?? [...map.values()][0];
    }
    passForMeasure(index) {
      const ranges = this.repeatRanges.filter((range2) => index >= range2.start && index <= range2.end).sort((left, right) => right.start - left.start);
      const range = ranges[0];
      return range === void 0 ? this.completedPass : this.repeatPasses.get(range.start) ?? 1;
    }
    traverse() {
      let index = 0;
      let visited = 0;
      let jumps = 0;
      let navigationIteration = 1;
      let jumpedToSegno = false;
      let jumpedToCapo = false;
      let jumpedToCoda = false;
      let fineWarned = false;
      let codaWarned = false;
      let repeatedWarned = false;
      let stopped = false;
      while (index < this.measureInfos.length && !stopped) {
        visited += 1;
        if (visited > this.maxMeasureVisits) {
          this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxMeasureVisits} measure visits`));
          break;
        }
        const info = this.measureInfos[index];
        const pass = this.passForMeasure(index);
        const ending = this.endingByMeasure.get(index);
        if (ending !== void 0 && !endingNumbers(ending).includes(String(pass))) {
          const end = this.endingEndByNumber.get(ending) ?? index;
          this.completeRepeatsInRange(index, end);
          this.clearPendingTies("ending skip");
          index = end + 1;
          continue;
        }
        const iteration = navigationIteration === 1 ? pass : navigationIteration + pass - 1;
        this.renderMeasure(info, index, iteration);
        const repeat = this.repeatByEnd.get(index);
        if (repeat !== void 0) {
          const repeatPass = this.repeatPasses.get(repeat.start) ?? 1;
          if (repeatPass < repeat.times) {
            if (jumps >= this.maxJumps) {
              this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
              break;
            }
            jumps += 1;
            this.repeatPasses.set(repeat.start, repeatPass + 1);
            this.clearPendingTies("repeat");
            index = repeat.start;
            continue;
          }
          this.completedPass = repeat.times;
          this.repeatPasses.delete(repeat.start);
        }
        const tocoda = info.navigation.find((control) => control.kind === "to-coda");
        if (tocoda !== void 0) {
          if ((jumpedToSegno || jumpedToCapo) && !jumpedToCoda) {
            const target = this.findTarget(this.codaByTarget, tocoda.targetId);
            if (target === void 0) {
              this.diagnostics.push(diagnostic2("MISSING_NAVIGATION_TARGET", `Coda target ${tocoda.targetId ?? "default"} is not declared`, `measures[${index}]`));
            } else {
              if (jumps >= this.maxJumps) {
                this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
                break;
              }
              jumps += 1;
              jumpedToCoda = true;
              navigationIteration += 1;
              this.clearPendingTies("coda jump");
              index = target;
              continue;
            }
          } else if (!jumpedToSegno && !jumpedToCapo && !codaWarned) {
            this.diagnostics.push(diagnostic2("TO_CODA_BEFORE_NAVIGATION", "To Coda is ignored before D.C. or D.S.", `measures[${index}]`, "warning"));
            codaWarned = true;
          }
        }
        const dalsegno = info.navigation.find((control) => control.kind === "dal-segno");
        if (dalsegno !== void 0) {
          if (!jumpedToSegno) {
            const target = this.findTarget(this.segnoByTarget, dalsegno.targetId);
            if (target === void 0) {
              this.diagnostics.push(diagnostic2("MISSING_NAVIGATION_TARGET", `Segno target ${dalsegno.targetId ?? "default"} is not declared`, `measures[${index}]`));
            } else {
              if (jumps >= this.maxJumps) {
                this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
                break;
              }
              jumps += 1;
              jumpedToSegno = true;
              navigationIteration += 1;
              this.clearPendingTies("segno jump");
              index = target;
              continue;
            }
          } else {
            if (!repeatedWarned) {
              this.diagnostics.push(diagnostic2("NAVIGATION_REPEATED", "D.S. is reached again; the jump limit will bound the traversal", `measures[${index}]`, "warning"));
              repeatedWarned = true;
            }
            const target = this.findTarget(this.segnoByTarget, dalsegno.targetId);
            if (target === void 0) {
              this.diagnostics.push(diagnostic2("MISSING_NAVIGATION_TARGET", `Segno target ${dalsegno.targetId ?? "default"} is not declared`, `measures[${index}]`));
              break;
            }
            if (jumps >= this.maxJumps) {
              this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
              break;
            }
            jumps += 1;
            navigationIteration += 1;
            this.clearPendingTies("segno jump");
            index = target;
            continue;
          }
        }
        const dacapo = info.navigation.find((control) => control.kind === "da-capo");
        if (dacapo !== void 0) {
          if (!jumpedToCapo) {
            if (jumps >= this.maxJumps) {
              this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
              break;
            }
            jumps += 1;
            jumpedToCapo = true;
            navigationIteration += 1;
            this.clearPendingTies("da capo jump");
            index = 0;
            continue;
          }
          if (!repeatedWarned) {
            this.diagnostics.push(diagnostic2("NAVIGATION_REPEATED", "D.C. is reached again; the jump limit will bound the traversal", `measures[${index}]`, "warning"));
            repeatedWarned = true;
          }
          if (jumps >= this.maxJumps) {
            this.diagnostics.push(diagnostic2("NAVIGATION_LIMIT_EXCEEDED", `Traversal exceeded ${this.maxJumps} jumps`));
            break;
          }
          jumps += 1;
          navigationIteration += 1;
          this.clearPendingTies("da capo jump");
          index = 0;
          continue;
        }
        const fine = info.navigation.find((control) => control.kind === "fine");
        if (fine !== void 0) {
          if (jumpedToSegno || jumpedToCapo) {
            stopped = true;
            break;
          }
          if (!fineWarned) {
            this.diagnostics.push(diagnostic2("FINE_BEFORE_NAVIGATION", "Fine is ignored before D.C. or D.S.", `measures[${index}]`, "warning"));
            fineWarned = true;
          }
        }
        index += 1;
      }
    }
    completeRepeatsInRange(start, end) {
      for (const repeat of this.repeatRanges) {
        if (repeat.end < start || repeat.end > end) continue;
        const pass = this.repeatPasses.get(repeat.start) ?? 1;
        if (pass >= repeat.times) {
          this.completedPass = repeat.times;
          this.repeatPasses.delete(repeat.start);
        }
      }
    }
    clearPendingTies(reason) {
      if (this.pendingTies.size === 0) return;
      for (const pending of this.pendingTies.values()) {
        this.diagnostics.push(diagnostic2("TIE_ACROSS_NAVIGATION", `Tie from ${pending.event.sourceId} crosses ${reason} and was not merged`, pending.event.sourceId, "warning"));
      }
      this.pendingTies.clear();
    }
    renderMeasure(info, measureIndex, iteration) {
      const measureStartTime = this.currentTime;
      let secondsPerWhole = this.currentSecondsPerWhole;
      if (info.tempoAtStart !== void 0 && !sameTempo(info.tempoAtStart, this.currentTempo)) {
        this.currentTempo = info.tempoAtStart;
        secondsPerWhole = tempoSecondsPerWhole(info.tempoAtStart);
        this.tempoMap.push({
          scorePosition: info.startPosition,
          time: roundSeconds2(measureStartTime),
          beatsPerMinute: info.tempoAtStart.beatsPerMinute,
          beatUnit: info.tempoAtStart.beatUnit,
          ...info.tempoAtStart.dots === void 0 ? {} : { dots: info.tempoAtStart.dots }
        });
      }
      const points = [];
      for (const direction of info.tempoDirections) points.push({ offset: direction.position, kind: "tempo", order: 0, direction });
      const segments = this.collectSegments(measureIndex);
      for (const [order, segment] of segments.entries()) points.push({ offset: segment.offset, kind: "event", order, segment });
      points.sort((left, right) => {
        const byOffset = compareFractions(left.offset, right.offset);
        if (byOffset !== 0) return byOffset;
        if (left.kind !== right.kind) return left.kind === "tempo" ? -1 : 1;
        return left.order - right.order;
      });
      let lastOffset = ZERO;
      let time = measureStartTime;
      for (const point of points) {
        time += fractionToNumber(subtractFractions(point.offset, lastOffset)) * secondsPerWhole;
        lastOffset = point.offset;
        if (point.kind === "tempo") {
          const tempo = point.direction === void 0 ? void 0 : tempoFromDirection(point.direction);
          if (tempo === void 0) {
            this.diagnostics.push(diagnostic2("INVALID_TEMPO", "A tempo direction has an invalid value", `measures[${measureIndex}]`, "warning"));
            continue;
          }
          if (sameTempo(tempo, this.currentTempo)) continue;
          this.currentTempo = tempo;
          secondsPerWhole = tempoSecondsPerWhole(tempo);
          this.tempoMap.push({
            scorePosition: addFractions(info.startPosition, point.offset),
            time: roundSeconds2(time),
            beatsPerMinute: tempo.beatsPerMinute,
            beatUnit: tempo.beatUnit,
            ...tempo.dots === void 0 ? {} : { dots: tempo.dots }
          });
          continue;
        }
        const segment = point.segment;
        if (segment === void 0) continue;
        const durationWhole = segment.grace === true ? segment.graceDuration ?? fraction(1, 16) : segment.duration;
        const duration = roundSeconds2(fractionToNumber(durationWhole) * secondsPerWhole);
        const event = this.makeEvent(segment, info, measureIndex, iteration, roundSeconds2(time), duration);
        this.mergeOrEmit(event, segment.tie, this.tieKey(segment));
      }
      time += fractionToNumber(subtractFractions(info.length, lastOffset)) * secondsPerWhole;
      this.currentTime = time;
      this.currentSecondsPerWhole = secondsPerWhole;
    }
    collectSegments(measureIndex) {
      const segments = [];
      for (const part of this.score.parts) {
        for (const staff of part.staves) {
          const measure = staff.measures[measureIndex];
          if (measure === void 0) {
            const key = `${part.id}:${staff.id}`;
            if (!this.missingMeasureWarned.has(key)) {
              this.missingMeasureWarned.add(key);
              this.diagnostics.push(diagnostic2("MEASURE_COUNT_MISMATCH", `Part ${part.id} staff ${staff.number} has no measure at index ${measureIndex}`, `parts[${part.id}]`, "warning"));
            }
            continue;
          }
          for (const voice of measure.voices) {
            for (const event of voice.events) {
              if (event.kind === "rest") continue;
              if (event.kind === "note") {
                segments.push({
                  sourceId: event.id,
                  eventId: event.id,
                  partId: part.id,
                  staffNumber: staff.number,
                  voiceNumber: voice.number,
                  offset: event.position,
                  duration: event.duration,
                  pitch: event.pitch,
                  ...event.soundingPitch === void 0 ? {} : { soundingPitch: event.soundingPitch },
                  ...event.tie === void 0 ? {} : { tie: event.tie },
                  ...event.grace === void 0 ? {} : { grace: true, graceDuration: graceDurationOf(event.grace) },
                  marks: marksOf(event)
                });
              } else if (event.kind === "chord") {
                for (const tone of event.tones) {
                  segments.push({
                    sourceId: tone.id,
                    eventId: event.id,
                    partId: part.id,
                    staffNumber: staff.number,
                    voiceNumber: voice.number,
                    offset: event.position,
                    duration: event.duration,
                    pitch: tone.pitch,
                    ...tone.soundingPitch === void 0 ? {} : { soundingPitch: tone.soundingPitch },
                    ...tone.tie === void 0 ? {} : { tie: tone.tie },
                    marks: marksOf(event)
                  });
                }
              } else {
                segments.push({
                  sourceId: event.id,
                  eventId: event.id,
                  partId: part.id,
                  staffNumber: staff.number,
                  voiceNumber: voice.number,
                  offset: event.position,
                  duration: event.duration,
                  instrumentId: event.instrumentId,
                  ...event.tie === void 0 ? {} : { tie: event.tie },
                  marks: marksOf(event)
                });
              }
            }
          }
        }
      }
      return segments;
    }
    makeEvent(segment, info, measureIndex, iteration, time, duration) {
      return {
        sourceId: segment.sourceId,
        sourceIds: [segment.sourceId],
        eventId: segment.eventId,
        measureIndex,
        measureNumber: info.number,
        offset: segment.offset,
        scorePosition: addFractions(info.startPosition, segment.offset),
        time,
        duration,
        partId: segment.partId,
        staffNumber: segment.staffNumber,
        voiceNumber: segment.voiceNumber,
        iteration,
        marks: segment.marks,
        ...segment.pitch === void 0 ? {} : { writtenPitch: segment.pitch },
        ...segment.soundingPitch === void 0 ? {} : { soundingPitch: segment.soundingPitch },
        ...segment.instrumentId === void 0 ? {} : { percussionIdentity: segment.instrumentId }
      };
    }
    tieKey(segment) {
      const identity = segment.pitch === void 0 ? `i:${segment.instrumentId ?? ""}` : `${segment.pitch.step}${segment.pitch.alter}${segment.pitch.octave}`;
      return `${segment.partId}:${segment.staffNumber}:${segment.voiceNumber}:${identity}`;
    }
    mergeOrEmit(event, tie, key) {
      if (tie?.stop === true) {
        const pending = this.pendingTies.get(key);
        if (pending !== void 0) {
          const merged = {
            ...pending.event,
            duration: roundSeconds2(pending.event.duration + event.duration),
            sourceIds: [...pending.event.sourceIds, event.sourceId]
          };
          this.events[pending.index] = merged;
          if (tie.start === true) this.pendingTies.set(key, { event: merged, index: pending.index });
          else this.pendingTies.delete(key);
          return;
        }
        this.diagnostics.push(diagnostic2("UNMATCHED_TIE_STOP_TIMELINE", `Tie stop ${event.sourceId} has no open tie`, event.sourceId, "warning"));
      }
      if (tie?.start === true) {
        if (this.pendingTies.has(key)) this.diagnostics.push(diagnostic2("TIE_ALREADY_OPEN", `Tie start ${event.sourceId} replaces an open tie`, event.sourceId, "warning"));
        this.events.push(event);
        this.pendingTies.set(key, { event, index: this.events.length - 1 });
        return;
      }
      this.events.push(event);
    }
  };
  function buildPlaybackTimeline(score, options) {
    return new TimelineBuilder(score, options).build();
  }

  // src/geometry/bravura-data.ts
  var BRAVURA_VERSION = "1.482";
  var BRAVURA_FONT_UNITS_PER_EM = 1e3;
  var BRAVURA_STAFF_SPACE_UNITS = 250;
  var BRAVURA_ENGRAVING_DEFAULTS = {
    "arrowShaftThickness": 0.16,
    "barlineSeparation": 0.4,
    "beamSpacing": 0.25,
    "beamThickness": 0.5,
    "bracketThickness": 0.5,
    "dashedBarlineDashLength": 0.5,
    "dashedBarlineGapLength": 0.25,
    "dashedBarlineThickness": 0.16,
    "hairpinThickness": 0.16,
    "hBarThickness": 1,
    "legerLineExtension": 0.4,
    "legerLineThickness": 0.16,
    "lyricLineThickness": 0.16,
    "octaveLineThickness": 0.16,
    "pedalLineThickness": 0.16,
    "repeatBarlineDotSeparation": 0.16,
    "repeatEndingLineThickness": 0.16,
    "slurEndpointThickness": 0.1,
    "slurMidpointThickness": 0.22,
    "staffLineThickness": 0.13,
    "stemThickness": 0.12,
    "subBracketThickness": 0.16,
    "textEnclosureThickness": 0.16,
    "textFontFamily": [
      "Academico",
      "Century Schoolbook",
      "Edwin",
      "serif"
    ],
    "thickBarlineThickness": 0.5,
    "thinBarlineThickness": 0.16,
    "thinThickBarlineSeparation": 0.4,
    "tieEndpointThickness": 0.1,
    "tieMidpointThickness": 0.22,
    "tupletBracketThickness": 0.16
  };
  var BRAVURA_GLYPHS = {
    "gClef": { "name": "gClef", "codepoint": 57424, "advanceWidth": 2.684, "bBox": { "xMin": 0, "yMin": -2.632, "xMax": 2.684, "yMax": 4.392 }, "path": "M1.504 1.66C1.496 1.708 1.504 1.712 1.528 1.736C1.592 1.796 1.676 1.88 1.752 1.964C2.088 2.332 2.288 2.808 2.288 3.26C2.288 3.608 2.192 3.952 2.028 4.192C1.968 4.28 1.864 4.392 1.82 4.392C1.764 4.392 1.64 4.288 1.56 4.2C1.264 3.872 1.168 3.372 1.168 2.956C1.168 2.724 1.196 2.464 1.224 2.3C1.232 2.252 1.236 2.244 1.188 2.204C0.932 1.992 0.656 1.748 0.448 1.492C0.172 1.148 0 0.776 0 0.348C0 -0.348 0.476 -1.008 1.456 -1.008C1.548 -1.008 1.652 -1 1.732 -0.984C1.776 -0.976 1.784 -0.972 1.792 -1.02C1.84 -1.288 1.9 -1.636 1.9 -1.824C1.9 -2.416 1.5 -2.488 1.264 -2.488C1.048 -2.488 0.944 -2.424 0.944 -2.372C0.944 -2.344 0.98 -2.332 1.072 -2.304C1.196 -2.268 1.34 -2.16 1.34 -1.928C1.34 -1.708 1.2 -1.52 0.956 -1.52C0.688 -1.52 0.528 -1.732 0.528 -1.98C0.528 -2.24 0.684 -2.632 1.288 -2.632C1.556 -2.632 2.076 -2.512 2.076 -1.832C2.076 -1.604 2.004 -1.224 1.96 -0.976C1.952 -0.928 1.956 -0.932 2.012 -0.908C2.416 -0.748 2.684 -0.408 2.684 0.044C2.684 0.556 2.308 1.008 1.72 1.008C1.616 1.008 1.616 1.008 1.604 1.08M1.88 3.772C2.012 3.772 2.12 3.664 2.12 3.444C2.12 3.168 1.988 2.912 1.676 2.6C1.612 2.536 1.516 2.444 1.424 2.364C1.396 2.34 1.38 2.344 1.372 2.396C1.356 2.5 1.348 2.636 1.348 2.764C1.348 3.388 1.636 3.772 1.88 3.772M1.444 1.048C1.456 0.972 1.456 0.976 1.384 0.952C1.032 0.832 0.804 0.516 0.804 0.176C0.804 -0.184 0.992 -0.44 1.264 -0.532C1.296 -0.544 1.344 -0.556 1.372 -0.556C1.404 -0.556 1.42 -0.536 1.42 -0.512C1.42 -0.484 1.388 -0.472 1.36 -0.46C1.192 -0.388 1.072 -0.216 1.072 -0.032C1.072 0.196 1.228 0.368 1.472 0.436C1.536 0.452 1.544 0.448 1.552 0.404L1.752 -0.788C1.76 -0.832 1.756 -0.832 1.696 -0.844C1.632 -0.856 1.552 -0.864 1.472 -0.864C0.772 -0.864 0.32 -0.476 0.32 0.08C0.32 0.316 0.36 0.632 0.692 1.008C0.932 1.276 1.116 1.424 1.304 1.576C1.344 1.608 1.352 1.604 1.36 1.56M1.72 0.412C1.712 0.46 1.716 0.472 1.764 0.468C2.088 0.44 2.356 0.168 2.356 -0.184C2.356 -0.436 2.204 -0.64 1.98 -0.752C1.932 -0.776 1.924 -0.776 1.916 -0.728" },
    "fClef": { "name": "fClef", "codepoint": 57442, "advanceWidth": 2.736, "bBox": { "xMin": -0.02, "yMin": -2.54, "xMax": 2.736, "yMax": 1.048 }, "path": "M1.008 1.048C0.312 1.048 0 0.54 0 0.156C0 -0.164 0.168 -0.44 0.492 -0.44C0.744 -0.44 0.916 -0.264 0.916 -0.016C0.916 0.24 0.728 0.4 0.532 0.4C0.424 0.4 0.384 0.372 0.332 0.372C0.28 0.372 0.268 0.404 0.268 0.444C0.268 0.604 0.508 0.896 0.916 0.896C1.34 0.896 1.524 0.48 1.524 -0.148C1.524 -0.56 1.436 -1.04 1.188 -1.424C0.948 -1.796 0.536 -2.136 0.04 -2.42C0.004 -2.44 -0.02 -2.46 -0.02 -2.492C-0.02 -2.516 -0.004 -2.54 0.032 -2.54C0.052 -2.54 0.076 -2.532 0.1 -2.52C0.632 -2.26 1.144 -1.956 1.568 -1.5C1.916 -1.124 2.124 -0.636 2.124 -0.112C2.124 0.584 1.7 1.048 1.008 1.048M2.516 0.72C2.392 0.72 2.296 0.624 2.296 0.5C2.296 0.376 2.392 0.28 2.516 0.28C2.64 0.28 2.736 0.376 2.736 0.5C2.736 0.624 2.64 0.72 2.516 0.72M2.52 -0.284C2.396 -0.284 2.304 -0.376 2.304 -0.5C2.304 -0.624 2.396 -0.716 2.52 -0.716C2.644 -0.716 2.736 -0.624 2.736 -0.5C2.736 -0.376 2.644 -0.284 2.52 -0.284" },
    "cClef": { "name": "cClef", "codepoint": 57436, "advanceWidth": 2.796, "bBox": { "xMin": 0, "yMin": -2.024, "xMax": 2.796, "yMax": 2.024 }, "path": "M0.92 1.928C0.92 1.984 0.892 2.012 0.836 2.012L0.832 2.012C0.776 2.012 0.748 1.984 0.748 1.928L0.748 -1.928C0.748 -1.984 0.776 -2.012 0.832 -2.012L0.836 -2.012C0.892 -2.012 0.92 -1.984 0.92 -1.928L0.92 -0.176C0.92 -0.144 0.94 -0.148 0.956 -0.152C1.06 -0.18 1.228 -0.284 1.312 -0.736C1.324 -0.8 1.348 -0.836 1.388 -0.836C1.432 -0.836 1.452 -0.796 1.472 -0.728C1.524 -0.552 1.616 -0.356 1.9 -0.356C2.16 -0.356 2.232 -0.612 2.232 -1.136C2.232 -1.66 2.14 -1.896 1.808 -1.896C1.72 -1.896 1.64 -1.884 1.576 -1.864C1.508 -1.844 1.468 -1.816 1.468 -1.788C1.468 -1.768 1.532 -1.744 1.576 -1.728C1.656 -1.7 1.736 -1.62 1.736 -1.468C1.736 -1.292 1.62 -1.192 1.464 -1.192C1.292 -1.192 1.156 -1.308 1.156 -1.52C1.156 -1.772 1.376 -2.024 1.852 -2.024C2.508 -2.024 2.796 -1.564 2.796 -1.148C2.796 -0.596 2.492 -0.212 1.96 -0.212C1.844 -0.212 1.768 -0.232 1.716 -0.248C1.696 -0.256 1.672 -0.26 1.652 -0.26C1.636 -0.26 1.616 -0.256 1.6 -0.244C1.544 -0.208 1.456 -0.08 1.456 0C1.456 0.08 1.544 0.208 1.6 0.244C1.616 0.256 1.636 0.26 1.652 0.26C1.672 0.26 1.696 0.256 1.716 0.248C1.768 0.232 1.844 0.212 1.96 0.212C2.492 0.212 2.796 0.596 2.796 1.148C2.796 1.564 2.508 2.024 1.852 2.024C1.376 2.024 1.156 1.772 1.156 1.52C1.156 1.308 1.292 1.192 1.464 1.192C1.62 1.192 1.736 1.292 1.736 1.468C1.736 1.62 1.656 1.7 1.576 1.728C1.532 1.744 1.468 1.768 1.468 1.788C1.468 1.816 1.508 1.844 1.576 1.864C1.64 1.884 1.72 1.896 1.808 1.896C2.14 1.896 2.232 1.66 2.232 1.136C2.232 0.612 2.16 0.356 1.9 0.356C1.616 0.356 1.524 0.552 1.472 0.728C1.452 0.796 1.432 0.836 1.388 0.836C1.348 0.836 1.324 0.8 1.312 0.736C1.228 0.284 1.06 0.18 0.956 0.152C0.94 0.148 0.92 0.144 0.92 0.176M0.084 2.012C0.028 2.012 0 1.984 0 1.928L0 -1.928C0 -1.984 0.028 -2.012 0.084 -2.012L0.428 -2.012C0.484 -2.012 0.512 -1.984 0.512 -1.928L0.512 1.928C0.512 1.984 0.484 2.012 0.428 2.012" },
    "unpitchedPercussionClef1": { "name": "unpitchedPercussionClef1", "codepoint": 57449, "advanceWidth": 1.528, "bBox": { "xMin": 0, "yMin": -1, "xMax": 1.528, "yMax": 1 }, "path": "M0.64 -0.94L0.64 0.94C0.64 0.972 0.616 1 0.584 1L0.056 1C0.024 1 0 0.972 0 0.94L0 -0.94C0 -0.972 0.024 -1 0.056 -1L0.584 -1C0.616 -1 0.64 -0.972 0.64 -0.94M1.528 0.94C1.528 0.972 1.504 1 1.472 1L0.944 1C0.912 1 0.888 0.972 0.888 0.94L0.888 -0.94C0.888 -0.972 0.912 -1 0.944 -1L1.472 -1C1.504 -1 1.528 -0.972 1.528 -0.94" },
    "4stringTabClef": { "name": "4stringTabClef", "codepoint": 57454, "advanceWidth": 1.084, "bBox": { "xMin": -0.012, "yMin": -2.032, "xMax": 1.088, "yMax": 2.016 }, "path": "M1.032 1.876L1.032 2.016L0.044 2.016L0.044 1.876L0.46 1.876L0.46 0.756L0.62 0.756L0.62 1.876M1.088 -0.64L0.648 0.62L0.44 0.62L-0.012 -0.64L0.16 -0.64L0.292 -0.26L0.78 -0.26L0.908 -0.64M0.736 -0.128L0.332 -0.128L0.54 0.448M1.008 -1.672C1.008 -1.52 0.94 -1.428 0.78 -1.368C0.892 -1.312 0.952 -1.22 0.952 -1.092C0.952 -0.908 0.82 -0.772 0.58 -0.772L0.068 -0.772L0.068 -2.032L0.636 -2.032C0.864 -2.032 1.008 -1.88 1.008 -1.672M0.792 -1.116C0.792 -1.244 0.72 -1.316 0.54 -1.316L0.228 -1.316L0.228 -0.912L0.54 -0.912C0.72 -0.912 0.792 -0.988 0.792 -1.116M0.848 -1.672C0.848 -1.796 0.776 -1.888 0.624 -1.888L0.228 -1.888L0.228 -1.456L0.624 -1.456C0.776 -1.456 0.848 -1.552 0.848 -1.672" },
    "gClef8vb": { "name": "gClef8vb", "codepoint": 57426, "advanceWidth": 2.656, "bBox": { "xMin": 0, "yMin": -3.512, "xMax": 2.684, "yMax": 4.392 }, "path": "M1.504 1.66C1.496 1.708 1.504 1.712 1.528 1.736C1.592 1.796 1.676 1.88 1.752 1.964C2.088 2.332 2.288 2.808 2.288 3.26C2.288 3.608 2.192 3.952 2.028 4.192C1.968 4.28 1.864 4.392 1.82 4.392C1.764 4.392 1.64 4.288 1.56 4.2C1.264 3.872 1.168 3.372 1.168 2.956C1.168 2.724 1.196 2.464 1.224 2.3C1.232 2.252 1.236 2.244 1.188 2.204C0.932 1.992 0.656 1.748 0.448 1.492C0.172 1.148 0 0.776 0 0.348C0 -0.348 0.476 -1.008 1.456 -1.008C1.548 -1.008 1.652 -1 1.732 -0.984C1.776 -0.976 1.784 -0.972 1.792 -1.02C1.84 -1.288 1.9 -1.636 1.9 -1.824C1.9 -2.416 1.5 -2.488 1.264 -2.488C1.048 -2.488 0.944 -2.424 0.944 -2.372C0.944 -2.344 0.98 -2.332 1.072 -2.304C1.196 -2.268 1.34 -2.16 1.34 -1.928C1.34 -1.708 1.2 -1.52 0.956 -1.52C0.688 -1.52 0.528 -1.732 0.528 -1.98C0.528 -2.224 0.664 -2.58 1.176 -2.628C1.104 -2.672 1.064 -2.744 1.064 -2.836C1.064 -2.896 1.08 -2.944 1.112 -2.984C1.132 -3.012 1.14 -3.02 1.092 -3.04C0.964 -3.092 0.912 -3.18 0.912 -3.276C0.912 -3.408 1.008 -3.512 1.224 -3.512C1.42 -3.512 1.588 -3.412 1.588 -3.228C1.588 -3.156 1.572 -3.104 1.524 -3.052C1.496 -3.02 1.488 -3.012 1.536 -2.988C1.644 -2.932 1.684 -2.848 1.684 -2.776C1.684 -2.696 1.644 -2.628 1.56 -2.592C1.808 -2.516 2.076 -2.316 2.076 -1.832C2.076 -1.604 2.004 -1.224 1.96 -0.976C1.952 -0.928 1.956 -0.932 2.012 -0.908C2.416 -0.748 2.684 -0.408 2.684 0.044C2.684 0.556 2.308 1.008 1.72 1.008C1.616 1.008 1.616 1.008 1.604 1.08M1.88 3.772C2.012 3.772 2.12 3.664 2.12 3.444C2.12 3.168 1.988 2.912 1.676 2.6C1.612 2.536 1.516 2.444 1.424 2.364C1.396 2.34 1.38 2.344 1.372 2.396C1.356 2.5 1.348 2.636 1.348 2.764C1.348 3.388 1.636 3.772 1.88 3.772M1.444 1.048C1.456 0.972 1.456 0.976 1.384 0.952C1.032 0.832 0.804 0.516 0.804 0.176C0.804 -0.184 0.992 -0.44 1.264 -0.532C1.296 -0.544 1.344 -0.556 1.372 -0.556C1.404 -0.556 1.42 -0.536 1.42 -0.512C1.42 -0.484 1.388 -0.472 1.36 -0.46C1.192 -0.388 1.072 -0.216 1.072 -0.032C1.072 0.196 1.228 0.368 1.472 0.436C1.536 0.452 1.544 0.448 1.552 0.404L1.752 -0.788C1.76 -0.832 1.756 -0.832 1.696 -0.844C1.632 -0.856 1.552 -0.864 1.472 -0.864C0.772 -0.864 0.32 -0.476 0.32 0.08C0.32 0.316 0.36 0.632 0.692 1.008C0.932 1.276 1.116 1.424 1.304 1.576C1.344 1.608 1.352 1.604 1.36 1.56M1.72 0.412C1.712 0.46 1.716 0.472 1.764 0.468C2.088 0.44 2.356 0.168 2.356 -0.184C2.356 -0.436 2.204 -0.64 1.98 -0.752C1.932 -0.776 1.924 -0.776 1.916 -0.728M1.404 -2.628C1.5 -2.628 1.532 -2.692 1.532 -2.756C1.532 -2.824 1.504 -2.892 1.436 -2.94C1.42 -2.952 1.408 -2.952 1.376 -2.932C1.284 -2.86 1.252 -2.824 1.252 -2.768C1.252 -2.68 1.316 -2.628 1.404 -2.628M1.18 -3.092C1.2 -3.08 1.212 -3.084 1.24 -3.104C1.368 -3.204 1.4 -3.232 1.4 -3.292C1.4 -3.396 1.324 -3.452 1.228 -3.452C1.108 -3.452 1.068 -3.372 1.068 -3.3C1.068 -3.236 1.096 -3.144 1.18 -3.092" },
    "gClef8va": { "name": "gClef8va", "codepoint": 57427, "advanceWidth": 2.684, "bBox": { "xMin": 0, "yMin": -2.632, "xMax": 2.684, "yMax": 5.28 }, "path": "M1.504 1.66C1.496 1.708 1.504 1.712 1.528 1.736C1.592 1.796 1.676 1.88 1.752 1.964C2.088 2.332 2.288 2.808 2.288 3.26C2.288 3.608 2.192 3.952 2.028 4.192C1.996 4.24 1.948 4.296 1.904 4.336C2.064 4.36 2.192 4.46 2.192 4.616C2.192 4.692 2.176 4.744 2.128 4.792C2.1 4.824 2.092 4.836 2.14 4.86C2.248 4.916 2.288 4.996 2.288 5.072C2.288 5.184 2.208 5.28 2.012 5.28C1.808 5.28 1.668 5.18 1.668 5.008C1.668 4.952 1.684 4.9 1.716 4.864C1.736 4.836 1.744 4.824 1.696 4.804C1.568 4.752 1.516 4.664 1.516 4.568C1.516 4.46 1.576 4.372 1.716 4.34C1.664 4.304 1.604 4.248 1.56 4.2C1.264 3.872 1.168 3.372 1.168 2.956C1.168 2.724 1.196 2.464 1.224 2.3C1.232 2.252 1.236 2.244 1.188 2.204C0.932 1.992 0.656 1.748 0.448 1.492C0.172 1.148 0 0.776 0 0.348C0 -0.348 0.476 -1.008 1.456 -1.008C1.548 -1.008 1.652 -1 1.732 -0.984C1.776 -0.976 1.784 -0.972 1.792 -1.02C1.84 -1.288 1.9 -1.636 1.9 -1.824C1.9 -2.416 1.5 -2.488 1.264 -2.488C1.048 -2.488 0.944 -2.424 0.944 -2.372C0.944 -2.344 0.98 -2.332 1.072 -2.304C1.196 -2.268 1.34 -2.16 1.34 -1.928C1.34 -1.708 1.2 -1.52 0.956 -1.52C0.688 -1.52 0.528 -1.732 0.528 -1.98C0.528 -2.24 0.684 -2.632 1.288 -2.632C1.556 -2.632 2.076 -2.512 2.076 -1.832C2.076 -1.604 2.004 -1.224 1.96 -0.976C1.952 -0.928 1.956 -0.932 2.012 -0.908C2.416 -0.748 2.684 -0.408 2.684 0.044C2.684 0.556 2.308 1.008 1.72 1.008C1.616 1.008 1.616 1.008 1.604 1.08M2.008 5.22C2.104 5.22 2.136 5.156 2.136 5.088C2.136 5.024 2.108 4.952 2.04 4.908C2.024 4.896 2.012 4.892 1.98 4.916C1.888 4.984 1.856 5.02 1.856 5.08C1.856 5.168 1.92 5.22 2.008 5.22M1.812 4.392C1.708 4.4 1.672 4.48 1.672 4.548C1.672 4.608 1.7 4.7 1.784 4.752C1.804 4.764 1.816 4.764 1.844 4.74C1.972 4.64 2.004 4.612 2.004 4.552C2.004 4.452 1.928 4.392 1.832 4.392M1.88 3.772C2.012 3.772 2.12 3.664 2.12 3.444C2.12 3.168 1.988 2.912 1.676 2.6C1.612 2.536 1.516 2.444 1.424 2.364C1.396 2.34 1.38 2.344 1.372 2.396C1.356 2.5 1.348 2.636 1.348 2.764C1.348 3.388 1.636 3.772 1.88 3.772M1.444 1.048C1.456 0.972 1.456 0.976 1.384 0.952C1.032 0.832 0.804 0.516 0.804 0.176C0.804 -0.184 0.992 -0.44 1.264 -0.532C1.296 -0.544 1.344 -0.556 1.372 -0.556C1.404 -0.556 1.42 -0.536 1.42 -0.512C1.42 -0.484 1.388 -0.472 1.36 -0.46C1.192 -0.388 1.072 -0.216 1.072 -0.032C1.072 0.196 1.228 0.368 1.472 0.436C1.536 0.452 1.544 0.448 1.552 0.404L1.752 -0.788C1.76 -0.832 1.756 -0.832 1.696 -0.844C1.632 -0.856 1.552 -0.864 1.472 -0.864C0.772 -0.864 0.32 -0.476 0.32 0.08C0.32 0.316 0.36 0.632 0.692 1.008C0.932 1.276 1.116 1.424 1.304 1.576C1.344 1.608 1.352 1.604 1.36 1.56M1.72 0.412C1.712 0.46 1.716 0.472 1.764 0.468C2.088 0.44 2.356 0.168 2.356 -0.184C2.356 -0.436 2.204 -0.64 1.98 -0.752C1.932 -0.776 1.924 -0.776 1.916 -0.728" },
    "fClef8vb": { "name": "fClef8vb", "codepoint": 57444, "advanceWidth": 2.736, "bBox": { "xMin": -0.02, "yMin": -2.976, "xMax": 2.736, "yMax": 1.048 }, "path": "M1.084 -2.028C1.02 -2.028 0.964 -2.036 0.916 -2.056C1.148 -1.896 1.368 -1.716 1.568 -1.5C1.916 -1.124 2.124 -0.636 2.124 -0.112C2.124 0.584 1.7 1.048 1.008 1.048C0.312 1.048 0 0.54 0 0.156C0 -0.164 0.168 -0.44 0.492 -0.44C0.744 -0.44 0.916 -0.264 0.916 -0.016C0.916 0.24 0.728 0.4 0.532 0.4C0.424 0.4 0.384 0.372 0.332 0.372C0.28 0.372 0.268 0.404 0.268 0.444C0.268 0.604 0.508 0.896 0.916 0.896C1.34 0.896 1.524 0.48 1.524 -0.148C1.524 -0.56 1.436 -1.04 1.188 -1.424C0.948 -1.796 0.536 -2.136 0.04 -2.42C0.004 -2.44 -0.02 -2.46 -0.02 -2.492C-0.02 -2.516 -0.004 -2.54 0.032 -2.54C0.052 -2.54 0.076 -2.532 0.1 -2.52C0.34 -2.404 0.572 -2.276 0.8 -2.132C0.76 -2.176 0.74 -2.232 0.74 -2.3C0.74 -2.356 0.756 -2.408 0.788 -2.444C0.808 -2.472 0.816 -2.484 0.768 -2.504C0.64 -2.556 0.588 -2.644 0.588 -2.74C0.588 -2.872 0.684 -2.976 0.9 -2.976C1.096 -2.976 1.264 -2.872 1.264 -2.692C1.264 -2.616 1.248 -2.564 1.2 -2.516C1.172 -2.484 1.164 -2.472 1.212 -2.448C1.32 -2.392 1.36 -2.312 1.36 -2.236C1.36 -2.124 1.28 -2.028 1.084 -2.028M2.516 0.72C2.392 0.72 2.296 0.624 2.296 0.5C2.296 0.376 2.392 0.28 2.516 0.28C2.64 0.28 2.736 0.376 2.736 0.5C2.736 0.624 2.64 0.72 2.516 0.72M2.52 -0.284C2.396 -0.284 2.304 -0.376 2.304 -0.5C2.304 -0.624 2.396 -0.716 2.52 -0.716C2.644 -0.716 2.736 -0.624 2.736 -0.5C2.736 -0.376 2.644 -0.284 2.52 -0.284M1.08 -2.088C1.176 -2.088 1.208 -2.152 1.208 -2.22C1.208 -2.284 1.18 -2.356 1.112 -2.4C1.096 -2.412 1.084 -2.416 1.052 -2.392C0.96 -2.324 0.928 -2.288 0.928 -2.228C0.928 -2.14 0.992 -2.088 1.08 -2.088M0.856 -2.556C0.876 -2.544 0.888 -2.544 0.916 -2.568C1.044 -2.668 1.076 -2.696 1.076 -2.756C1.076 -2.856 1 -2.916 0.904 -2.916C0.784 -2.916 0.744 -2.832 0.744 -2.76C0.744 -2.7 0.772 -2.608 0.856 -2.556" },
    "fClef8va": { "name": "fClef8va", "codepoint": 57445, "advanceWidth": 2.736, "bBox": { "xMin": -0.02, "yMin": -2.54, "xMax": 2.736, "yMax": 1.98 }, "path": "M1.268 1.98C1.064 1.98 0.924 1.88 0.924 1.708C0.924 1.652 0.94 1.6 0.972 1.564C0.992 1.536 1 1.524 0.952 1.504C0.824 1.452 0.772 1.364 0.772 1.268C0.772 1.164 0.828 1.08 0.952 1.048C0.292 1.02 0 0.528 0 0.156C0 -0.164 0.168 -0.44 0.492 -0.44C0.744 -0.44 0.916 -0.264 0.916 -0.016C0.916 0.24 0.728 0.4 0.532 0.4C0.424 0.4 0.384 0.372 0.332 0.372C0.28 0.372 0.268 0.404 0.268 0.444C0.268 0.604 0.508 0.896 0.916 0.896C1.34 0.896 1.524 0.48 1.524 -0.148C1.524 -0.56 1.436 -1.04 1.188 -1.424C0.948 -1.796 0.536 -2.136 0.04 -2.42C0.004 -2.44 -0.02 -2.46 -0.02 -2.492C-0.02 -2.516 -0.004 -2.54 0.032 -2.54C0.052 -2.54 0.076 -2.532 0.1 -2.52C0.632 -2.26 1.144 -1.956 1.568 -1.5C1.916 -1.124 2.124 -0.636 2.124 -0.112C2.124 0.528 1.764 0.968 1.172 1.036C1.328 1.064 1.448 1.164 1.448 1.316C1.448 1.392 1.432 1.444 1.384 1.492C1.356 1.524 1.348 1.536 1.396 1.56C1.504 1.616 1.544 1.696 1.544 1.772C1.544 1.884 1.464 1.98 1.268 1.98M1.264 1.92C1.36 1.92 1.392 1.856 1.392 1.788C1.392 1.724 1.364 1.652 1.296 1.608C1.28 1.596 1.268 1.592 1.236 1.616C1.144 1.684 1.112 1.72 1.112 1.78C1.112 1.868 1.176 1.92 1.264 1.92M1.04 1.452C1.06 1.464 1.072 1.464 1.1 1.44C1.228 1.34 1.26 1.312 1.26 1.252C1.26 1.152 1.184 1.092 1.088 1.092C0.968 1.092 0.928 1.176 0.928 1.248C0.928 1.308 0.956 1.4 1.04 1.452M2.516 0.72C2.392 0.72 2.296 0.624 2.296 0.5C2.296 0.376 2.392 0.28 2.516 0.28C2.64 0.28 2.736 0.376 2.736 0.5C2.736 0.624 2.64 0.72 2.516 0.72M2.52 -0.284C2.396 -0.284 2.304 -0.376 2.304 -0.5C2.304 -0.624 2.396 -0.716 2.52 -0.716C2.644 -0.716 2.736 -0.624 2.736 -0.5C2.736 -0.376 2.644 -0.284 2.52 -0.284" },
    "cClef8vb": { "name": "cClef8vb", "codepoint": 57437, "advanceWidth": 2.796, "bBox": { "xMin": 0, "yMin": -2.964, "xMax": 2.796, "yMax": 2.024 }, "path": "M0.92 1.928C0.92 1.984 0.892 2.012 0.836 2.012L0.832 2.012C0.776 2.012 0.748 1.984 0.748 1.928L0.748 -1.928C0.748 -1.984 0.776 -2.012 0.832 -2.012L0.836 -2.012C0.892 -2.012 0.92 -1.984 0.92 -1.928L0.92 -0.176C0.92 -0.144 0.94 -0.148 0.956 -0.152C1.06 -0.18 1.228 -0.284 1.312 -0.736C1.324 -0.8 1.348 -0.836 1.388 -0.836C1.432 -0.836 1.452 -0.796 1.472 -0.728C1.524 -0.552 1.616 -0.356 1.9 -0.356C2.16 -0.356 2.232 -0.612 2.232 -1.136C2.232 -1.66 2.14 -1.896 1.808 -1.896C1.72 -1.896 1.64 -1.884 1.576 -1.864C1.508 -1.844 1.468 -1.816 1.468 -1.788C1.468 -1.768 1.532 -1.744 1.576 -1.728C1.656 -1.7 1.736 -1.62 1.736 -1.468C1.736 -1.292 1.62 -1.192 1.464 -1.192C1.292 -1.192 1.156 -1.308 1.156 -1.52C1.156 -1.772 1.376 -2.024 1.852 -2.024C2.508 -2.024 2.796 -1.564 2.796 -1.148C2.796 -0.596 2.492 -0.212 1.96 -0.212C1.844 -0.212 1.768 -0.232 1.716 -0.248C1.696 -0.256 1.672 -0.26 1.652 -0.26C1.636 -0.26 1.616 -0.256 1.6 -0.244C1.544 -0.208 1.456 -0.08 1.456 0C1.456 0.08 1.544 0.208 1.6 0.244C1.616 0.256 1.636 0.26 1.652 0.26C1.672 0.26 1.696 0.256 1.716 0.248C1.768 0.232 1.844 0.212 1.96 0.212C2.492 0.212 2.796 0.596 2.796 1.148C2.796 1.564 2.508 2.024 1.852 2.024C1.376 2.024 1.156 1.772 1.156 1.52C1.156 1.308 1.292 1.192 1.464 1.192C1.62 1.192 1.736 1.292 1.736 1.468C1.736 1.62 1.656 1.7 1.576 1.728C1.532 1.744 1.468 1.768 1.468 1.788C1.468 1.816 1.508 1.844 1.576 1.864C1.64 1.884 1.72 1.896 1.808 1.896C2.14 1.896 2.232 1.66 2.232 1.136C2.232 0.612 2.16 0.356 1.9 0.356C1.616 0.356 1.524 0.552 1.472 0.728C1.452 0.796 1.432 0.836 1.388 0.836C1.348 0.836 1.324 0.8 1.312 0.736C1.228 0.284 1.06 0.18 0.956 0.152C0.94 0.148 0.92 0.144 0.92 0.176M0.084 2.012C0.028 2.012 0 1.984 0 1.928L0 -1.928C0 -1.984 0.028 -2.012 0.084 -2.012L0.428 -2.012C0.484 -2.012 0.512 -1.984 0.512 -1.928L0.512 1.928C0.512 1.984 0.484 2.012 0.428 2.012M1.392 -2.02C1.188 -2.02 1.048 -2.12 1.048 -2.288C1.048 -2.348 1.064 -2.396 1.096 -2.436C1.116 -2.464 1.124 -2.472 1.076 -2.492C0.948 -2.544 0.896 -2.632 0.896 -2.728C0.896 -2.86 0.992 -2.964 1.208 -2.964C1.404 -2.964 1.572 -2.864 1.572 -2.68C1.572 -2.608 1.556 -2.556 1.508 -2.504C1.48 -2.472 1.472 -2.464 1.52 -2.44C1.628 -2.384 1.668 -2.3 1.668 -2.228C1.668 -2.112 1.588 -2.02 1.392 -2.02M1.388 -2.08C1.484 -2.08 1.516 -2.144 1.516 -2.208C1.516 -2.276 1.488 -2.344 1.42 -2.392C1.404 -2.404 1.392 -2.404 1.36 -2.384C1.268 -2.312 1.236 -2.276 1.236 -2.22C1.236 -2.132 1.3 -2.08 1.388 -2.08M1.164 -2.544C1.184 -2.532 1.196 -2.536 1.224 -2.556C1.352 -2.656 1.384 -2.684 1.384 -2.744C1.384 -2.848 1.308 -2.904 1.212 -2.904C1.092 -2.904 1.052 -2.824 1.052 -2.752C1.052 -2.688 1.08 -2.596 1.164 -2.544" },
    "noteheadDoubleWhole": { "name": "noteheadDoubleWhole", "codepoint": 57504, "advanceWidth": 2.396, "bBox": { "xMin": 0, "yMin": -0.62, "xMax": 2.396, "yMax": 0.62 }, "path": "M0.036 0.62C0.012 0.62 0 0.604 0 0.588L0 -0.592C0 -0.608 0.012 -0.62 0.036 -0.62L0.088 -0.62C0.108 -0.62 0.124 -0.608 0.124 -0.592L0.124 0.588C0.124 0.604 0.108 0.62 0.088 0.62M0.268 0.62C0.244 0.62 0.228 0.604 0.228 0.588L0.228 -0.592C0.228 -0.608 0.244 -0.62 0.268 -0.62L0.316 -0.62C0.336 -0.62 0.356 -0.608 0.356 -0.592L0.356 0.588C0.356 0.604 0.336 0.62 0.316 0.62M2.076 0.62C2.056 0.62 2.036 0.604 2.036 0.588L2.036 -0.592C2.036 -0.608 2.056 -0.62 2.076 -0.62L2.128 -0.62C2.148 -0.62 2.168 -0.608 2.168 -0.592L2.168 0.588C2.168 0.604 2.148 0.62 2.128 0.62M2.304 0.62C2.288 0.62 2.264 0.604 2.264 0.588L2.264 -0.592C2.264 -0.608 2.288 -0.62 2.304 -0.62L2.356 -0.62C2.38 -0.62 2.396 -0.608 2.396 -0.592L2.396 0.588C2.396 0.604 2.38 0.62 2.356 0.62M1.216 0.5C0.688 0.5 0.36 0.28 0.36 0.004C0.36 -0.256 0.584 -0.5 1.176 -0.5C1.824 -0.5 2.036 -0.272 2.036 0.004C2.036 0.288 1.588 0.5 1.216 0.5M1.596 -0.196C1.576 -0.296 1.52 -0.364 1.42 -0.392C1.384 -0.404 1.344 -0.404 1.304 -0.404C1.264 -0.404 1.232 -0.404 1.196 -0.392C1.128 -0.368 1.06 -0.332 1.004 -0.284C0.976 -0.26 0.948 -0.228 0.92 -0.196C0.848 -0.104 0.788 0.032 0.788 0.16C0.788 0.196 0.788 0.224 0.796 0.252C0.84 0.388 0.988 0.408 1.112 0.408C1.384 0.408 1.604 0.116 1.604 -0.124C1.604 -0.148 1.6 -0.176 1.596 -0.196", "anchors": { "noteheadOrigin": [0.36, 0], "stemDownNW": [0.36, 4e-3], "stemUpSE": [2.036, 4e-3] } },
    "noteheadWhole": { "name": "noteheadWhole", "codepoint": 57506, "advanceWidth": 1.688, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.688, "yMax": 0.5 }, "path": "M0.864 0.5C0.332 0.5 0 0.28 0 0.008C0 -0.26 0.228 -0.5 0.824 -0.5C1.48 -0.5 1.688 -0.272 1.688 0.008C1.688 0.292 1.236 0.5 0.864 0.5M0.444 0.252C0.488 0.392 0.636 0.412 0.76 0.412C1.036 0.412 1.256 0.116 1.256 -0.124C1.256 -0.152 1.252 -0.176 1.248 -0.2C1.228 -0.3 1.172 -0.368 1.072 -0.392C1.032 -0.404 0.988 -0.408 0.948 -0.408C0.912 -0.408 0.88 -0.404 0.844 -0.392C0.776 -0.372 0.712 -0.336 0.656 -0.288C0.624 -0.26 0.596 -0.232 0.572 -0.2C0.492 -0.108 0.432 0.028 0.432 0.156C0.432 0.188 0.436 0.22 0.444 0.252", "anchors": { "cutOutNW": [0.172, 0.332], "cutOutSE": [1.532, -0.364] } },
    "noteheadHalf": { "name": "noteheadHalf", "codepoint": 57507, "advanceWidth": 1.18, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.18, "yMax": 0.5 }, "path": "M0.388 -0.5C1.048 -0.5 1.18 0.036 1.18 0.168C1.18 0.372 1.016 0.5 0.784 0.5C0.188 0.5 0 0.04 0 -0.168C0 -0.38 0.168 -0.5 0.388 -0.5M0.692 -0.184C0.512 -0.304 0.388 -0.348 0.3 -0.348C0.216 -0.348 0.168 -0.304 0.14 -0.256C0.128 -0.232 0.116 -0.204 0.116 -0.176C0.116 -0.088 0.204 0.02 0.48 0.18C0.68 0.296 0.804 0.336 0.884 0.336C0.96 0.336 1.004 0.3 1.032 0.252C1.044 0.228 1.056 0.204 1.056 0.176C1.056 0.096 0.972 0 0.692 -0.184", "anchors": { "cutOutNW": [0.204, 0.296], "cutOutSE": [0.98, -0.3], "splitStemDownNE": [0.956, -0.3], "splitStemDownNW": [0.128, -0.428], "splitStemUpSE": [1.108, 0.372], "splitStemUpSW": [0.328, 0.38], "stemDownNW": [0, -0.168], "stemUpSE": [1.18, 0.168] } },
    "noteheadBlack": { "name": "noteheadBlack", "codepoint": 57508, "advanceWidth": 1.18, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.18, "yMax": 0.5 }, "path": "M0.388 -0.5C0.744 -0.5 1.18 -0.172 1.18 0.168C1.18 0.372 1.02 0.5 0.792 0.5C0.352 0.5 0 0.176 0 -0.168C0 -0.376 0.172 -0.5 0.388 -0.5", "anchors": { "cutOutNW": [0.208, 0.3], "cutOutSE": [0.94, -0.296], "splitStemDownNE": [0.968, -0.248], "splitStemDownNW": [0.12, -0.416], "splitStemUpSE": [1.092, 0.392], "splitStemUpSW": [0.312, 0.356], "stemDownNW": [0, -0.168], "stemUpSE": [1.18, 0.168] } },
    "noteheadXBlack": { "name": "noteheadXBlack", "codepoint": 57513, "advanceWidth": 1.16, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.16, "yMax": 0.5 }, "path": "M1.14 -0.396L0.664 0L1.14 0.4C1.152 0.408 1.16 0.428 1.16 0.444C1.16 0.476 1.132 0.5 1.108 0.5C1.1 0.5 1.088 0.496 1.08 0.492L0.576 0.072L0.08 0.492C0.072 0.496 0.06 0.5 0.048 0.5C0.02 0.5 0 0.472 0 0.448C0 0.432 0.008 0.412 0.02 0.4L0.496 0L0.02 -0.396C0.004 -0.408 0 -0.424 0 -0.44C0 -0.472 0.02 -0.5 0.052 -0.5C0.064 -0.5 0.072 -0.496 0.08 -0.488L0.576 -0.068L1.08 -0.488C1.088 -0.496 1.1 -0.5 1.108 -0.5C1.14 -0.5 1.16 -0.468 1.16 -0.444C1.16 -0.424 1.152 -0.408 1.14 -0.396", "anchors": { "stemDownNW": [0, -0.44], "stemUpSE": [1.16, 0.444] } },
    "noteheadXHalf": { "name": "noteheadXHalf", "codepoint": 57512, "advanceWidth": 1.336, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.336, "yMax": 0.5 }, "path": "M0.82 0.5C0.796 0.5 0.772 0.492 0.752 0.472L0.58 0.272L0.32 0.476C0.304 0.492 0.288 0.5 0.264 0.5L0.1 0.5C0.052 0.5 0.012 0.456 0.012 0.412C0.012 0.388 0.02 0.368 0.04 0.344L0.388 0.06L0.02 -0.352C0.008 -0.364 0 -0.384 0 -0.412C0 -0.46 0.04 -0.5 0.088 -0.5L0.512 -0.5C0.536 -0.5 0.564 -0.492 0.58 -0.472L0.752 -0.276L1.008 -0.476C1.028 -0.488 1.048 -0.5 1.068 -0.5L1.236 -0.5C1.28 -0.5 1.328 -0.452 1.328 -0.408C1.328 -0.384 1.316 -0.364 1.292 -0.348L0.948 -0.06L1.316 0.352C1.332 0.364 1.336 0.384 1.336 0.412C1.336 0.46 1.3 0.5 1.244 0.5M0.1 0.412L0.264 0.412L0.648 0.092L0.928 0.412L1.14 0.412L0.76 -0.016L1.236 -0.412L1.068 -0.412L0.688 -0.096L0.408 -0.412L0.196 -0.412L0.572 0.012", "anchors": { "stemDownNW": [0, -0.412], "stemUpSE": [1.336, 0.412] } },
    "noteheadXWhole": { "name": "noteheadXWhole", "codepoint": 57511, "advanceWidth": 1.508, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.508, "yMax": 0.5 }, "path": "M0.756 -0.264L1.012 -0.476C1.028 -0.492 1.048 -0.5 1.068 -0.5L1.42 -0.5C1.468 -0.5 1.508 -0.456 1.508 -0.412C1.508 -0.388 1.496 -0.364 1.476 -0.344L1.144 0L1.476 0.344C1.496 0.364 1.504 0.388 1.504 0.412C1.504 0.456 1.468 0.5 1.424 0.5L1.068 0.5C1.048 0.5 1.028 0.492 1.012 0.476L0.756 0.26L0.496 0.476C0.48 0.492 0.46 0.5 0.44 0.5L0.084 0.5C0.044 0.5 0 0.456 0 0.412C0 0.388 0.012 0.364 0.032 0.344L0.368 0L0.032 -0.344C0.012 -0.364 0.004 -0.388 0.004 -0.412C0.004 -0.456 0.04 -0.5 0.088 -0.5L0.44 -0.5C0.46 -0.5 0.48 -0.492 0.496 -0.476M1.072 -0.392L0.756 -0.124L0.436 -0.392L0.244 -0.392L0.68 0L0.244 0.392L0.436 0.392L0.756 0.124L1.072 0.392L1.268 0.392L0.832 0L1.268 -0.392" },
    "noteheadDiamondBlack": { "name": "noteheadDiamondBlack", "codepoint": 57563, "advanceWidth": 0.98, "bBox": { "xMin": 0, "yMin": -0.564, "xMax": 0.98, "yMax": 0.564 }, "path": "M0.52 0.552C0.512 0.564 0.504 0.564 0.496 0.564C0.484 0.564 0.476 0.56 0.472 0.552L0.008 0.02C0 0.012 0 0.008 0 0C0 -0.012 0.004 -0.016 0.008 -0.02L0.472 -0.552C0.476 -0.56 0.488 -0.564 0.496 -0.564C0.504 -0.564 0.512 -0.56 0.52 -0.552L0.972 -0.02C0.976 -0.016 0.98 -0.008 0.98 0C0.98 0.008 0.976 0.016 0.972 0.02", "anchors": { "stemDownNW": [0, 0], "stemUpSE": [0.978212, 0] } },
    "noteheadDiamondHalf": { "name": "noteheadDiamondHalf", "codepoint": 57561, "advanceWidth": 0.98, "bBox": { "xMin": 0, "yMin": -0.564, "xMax": 0.98, "yMax": 0.564 }, "path": "M0.52 0.552C0.512 0.564 0.504 0.564 0.496 0.564C0.484 0.564 0.476 0.56 0.472 0.552L0.008 0.02C0.004 0.012 0 0.008 0 0C0 -0.012 0.004 -0.016 0.008 -0.02L0.472 -0.552C0.476 -0.56 0.488 -0.564 0.496 -0.564C0.504 -0.564 0.512 -0.56 0.52 -0.552L0.972 -0.02C0.976 -0.016 0.98 -0.008 0.98 0C0.98 0.008 0.976 0.016 0.972 0.02M0.564 -0.356L0.184 0.084L0.428 0.36L0.796 -0.084", "anchors": { "stemDownNW": [0, 0], "stemUpSE": [0.978212, 0] } },
    "noteheadDiamondWhole": { "name": "noteheadDiamondWhole", "codepoint": 57560, "advanceWidth": 1.664, "bBox": { "xMin": 1e-3, "yMin": -0.564, "xMax": 1.666, "yMax": 0.564 }, "path": "M0.8 -0.552C0.82 -0.568 0.844 -0.568 0.864 -0.552L1.648 -0.024C1.672 -0.008 1.672 0.004 1.648 0.02L0.864 0.552C0.844 0.568 0.82 0.568 0.8 0.552L0.016 0.02C-0.004 0.004 -0.004 -0.008 0.016 -0.024M0.712 -0.292C0.688 -0.308 0.668 -0.308 0.644 -0.292L0.38 -0.124C0.36 -0.108 0.36 -0.092 0.38 -0.08L0.952 0.308C0.972 0.324 0.996 0.324 1.016 0.308L1.28 0.136C1.304 0.124 1.304 0.108 1.28 0.092" },
    "noteheadTriangleUpBlack": { "name": "noteheadTriangleUpBlack", "codepoint": 57534, "advanceWidth": 1.172, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.172, "yMax": 0.5 }, "path": "M1.172 -0.5L0.576 0.5L0 -0.5", "anchors": { "stemDownNW": [0, -0.5], "stemUpSE": [1.172, -0.5] } },
    "noteheadTriangleDownBlack": { "name": "noteheadTriangleDownBlack", "codepoint": 57543, "advanceWidth": 1.168, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 1.168, "yMax": 0.5 }, "path": "M0.576 -0.5L1.168 0.5L0 0.5", "anchors": { "stemDownNW": [0, 0.5], "stemUpSE": [1.168, 0.5] } },
    "noteheadSlashHorizontalEnds": { "name": "noteheadSlashHorizontalEnds", "codepoint": 57601, "advanceWidth": 2.124, "bBox": { "xMin": 0, "yMin": -1, "xMax": 2.12, "yMax": 1 }, "path": "M1.72 1L0 -1L0.4 -1L2.12 1", "anchors": { "stemDownNW": [0, -1], "stemUpSE": [2.12, 1] } },
    "noteheadSlashVerticalEnds": { "name": "noteheadSlashVerticalEnds", "codepoint": 57600, "advanceWidth": 1.46, "bBox": { "xMin": 0, "yMin": -1.004, "xMax": 1.46, "yMax": 0.996 }, "path": "M0 -1.004L1.46 0.656L1.46 0.996L0 -0.664", "anchors": { "stemDownNW": [0, -0.664], "stemUpSE": [1.46, 0.656] } },
    "noteheadNull": { "name": "noteheadNull", "codepoint": 57509, "advanceWidth": 1.18, "bBox": { "xMin": 0, "yMin": 0, "xMax": 1.18, "yMax": 0 }, "path": "" },
    "accidentalFlat": { "name": "accidentalFlat", "codepoint": 57952, "advanceWidth": 0.904, "bBox": { "xMin": 0, "yMin": -0.7, "xMax": 0.904, "yMax": 1.756 }, "path": "M0.048 -0.68C0.06 -0.696 0.072 -0.7 0.084 -0.7C0.096 -0.7 0.108 -0.692 0.108 -0.692C0.228 -0.624 0.324 -0.516 0.424 -0.448C0.78 -0.2 0.904 0.044 0.904 0.228C0.904 0.456 0.728 0.6 0.544 0.612C0.516 0.612 0.488 0.608 0.46 0.6C0.416 0.588 0.368 0.572 0.324 0.544C0.3 0.524 0.256 0.488 0.236 0.488C0.228 0.488 0.224 0.488 0.216 0.492C0.188 0.504 0.172 0.532 0.172 0.56C0.176 0.648 0.2 1.608 0.2 1.688C0.2 1.732 0.164 1.756 0.124 1.756C0.068 1.756 0.004 1.716 0 1.644C0 1.644 0.016 -0.64 0.048 -0.68M0.188 -0.324C0.188 -0.324 0.176 -0.084 0.176 0.076C0.176 0.14 0.18 0.188 0.184 0.204C0.2 0.252 0.304 0.34 0.36 0.372C0.396 0.392 0.432 0.4 0.464 0.4C0.504 0.4 0.54 0.384 0.564 0.356C0.604 0.312 0.628 0.244 0.628 0.168C0.628 0.096 0.608 0.012 0.56 -0.072C0.508 -0.168 0.392 -0.296 0.272 -0.372C0.256 -0.38 0.244 -0.384 0.232 -0.384C0.196 -0.384 0.188 -0.344 0.188 -0.324", "anchors": { "cutOutNE": [0.252, 0.656], "cutOutSE": [0.504, -0.476] } },
    "accidentalNatural": { "name": "accidentalNatural", "codepoint": 57953, "advanceWidth": 0.672, "bBox": { "xMin": 0, "yMin": -1.34, "xMax": 0.672, "yMax": 1.364 }, "path": "M0.564 0.724C0.556 0.724 0.552 0.72 0.548 0.72C0.548 0.72 0.292 0.628 0.188 0.628C0.164 0.628 0.148 0.632 0.148 0.648L0.148 1.316C0.148 1.344 0.124 1.364 0.1 1.364L0.048 1.364C0.02 1.364 0 1.344 0 1.316L0 -0.744C0 -0.768 0.012 -0.78 0.032 -0.78C0.036 -0.78 0.044 -0.776 0.048 -0.776C0.048 -0.776 0.056 -0.776 0.06 -0.772C0.116 -0.748 0.34 -0.652 0.456 -0.652C0.496 -0.652 0.524 -0.664 0.524 -0.696L0.524 -1.292C0.524 -1.32 0.544 -1.34 0.572 -1.34L0.624 -1.34C0.648 -1.34 0.672 -1.32 0.672 -1.292L0.672 0.716C0.672 0.736 0.656 0.748 0.64 0.748C0.636 0.748 0.628 0.748 0.624 0.744M0.148 0.156C0.148 0.212 0.392 0.316 0.488 0.316C0.512 0.316 0.524 0.312 0.524 0.296L0.524 -0.116C0.524 -0.188 0.296 -0.28 0.196 -0.28C0.168 -0.28 0.148 -0.272 0.148 -0.256", "anchors": { "cutOutNE": [0.192, 0.776], "cutOutSW": [0.476, -0.828] } },
    "accidentalSharp": { "name": "accidentalSharp", "codepoint": 57954, "advanceWidth": 0.996, "bBox": { "xMin": 0, "yMin": -1.392, "xMax": 0.996, "yMax": 1.4 }, "path": "M0.948 0.472C0.976 0.484 0.996 0.516 0.996 0.54L0.996 0.824C0.996 0.844 0.984 0.856 0.968 0.856C0.96 0.856 0.956 0.856 0.948 0.852C0.948 0.852 0.868 0.82 0.848 0.816C0.82 0.816 0.792 0.836 0.792 0.868L0.792 1.356C0.792 1.38 0.768 1.4 0.736 1.4C0.696 1.4 0.672 1.38 0.672 1.356L0.672 0.836C0.668 0.796 0.656 0.744 0.62 0.72C0.572 0.692 0.436 0.636 0.368 0.62C0.332 0.62 0.32 0.668 0.32 0.7L0.32 1.18C0.32 1.204 0.292 1.224 0.264 1.224C0.224 1.224 0.2 1.204 0.2 1.18L0.2 0.64C0.2 0.584 0.176 0.544 0.152 0.532C0.128 0.52 0.048 0.488 0.048 0.488C0.02 0.48 0 0.448 0 0.424L0 0.14C0 0.116 0.012 0.104 0.032 0.104C0.036 0.104 0.044 0.108 0.048 0.108C0.048 0.108 0.108 0.132 0.136 0.148C0.14 0.148 0.144 0.152 0.148 0.152C0.176 0.152 0.2 0.112 0.2 0.08L0.2 -0.316C0.2 -0.36 0.18 -0.396 0.156 -0.408C0.132 -0.416 0.048 -0.452 0.048 -0.452C0.02 -0.46 0 -0.492 0 -0.516L0 -0.8C0 -0.824 0.012 -0.836 0.032 -0.836C0.036 -0.836 0.044 -0.832 0.048 -0.832C0.048 -0.832 0.104 -0.808 0.14 -0.796C0.144 -0.792 0.148 -0.792 0.152 -0.792C0.18 -0.792 0.2 -0.836 0.2 -0.856L0.2 -1.348C0.2 -1.372 0.224 -1.392 0.252 -1.392C0.292 -1.392 0.32 -1.372 0.32 -1.348L0.32 -0.792C0.32 -0.74 0.34 -0.712 0.36 -0.704L0.604 -0.604C0.608 -0.604 0.616 -0.6 0.62 -0.6C0.652 -0.6 0.672 -0.648 0.672 -0.672L0.672 -1.172C0.672 -1.196 0.696 -1.216 0.724 -1.216C0.768 -1.216 0.792 -1.196 0.792 -1.172L0.792 -0.604C0.792 -0.572 0.808 -0.524 0.836 -0.512C0.864 -0.5 0.948 -0.468 0.948 -0.468C0.976 -0.456 0.996 -0.424 0.996 -0.4L0.996 -0.116C0.996 -0.096 0.984 -0.084 0.968 -0.084C0.96 -0.084 0.956 -0.084 0.948 -0.088L0.844 -0.128C0.82 -0.128 0.792 -0.104 0.792 -0.056L0.792 0.316C0.792 0.344 0.812 0.42 0.844 0.432M0.672 -0.18C0.648 -0.26 0.46 -0.34 0.368 -0.34C0.344 -0.34 0.324 -0.332 0.32 -0.32C0.312 -0.304 0.308 -0.216 0.308 -0.12C0.308 0.004 0.312 0.144 0.32 0.176C0.328 0.244 0.512 0.328 0.612 0.328C0.64 0.328 0.664 0.32 0.672 0.304C0.68 0.284 0.688 0.184 0.688 0.076C0.688 -0.032 0.68 -0.144 0.672 -0.18", "anchors": { "cutOutNE": [0.84, 0.896], "cutOutNW": [0.144, 0.568], "cutOutSE": [0.84, -0.596], "cutOutSW": [0.144, -0.896] } },
    "accidentalDoubleFlat": { "name": "accidentalDoubleFlat", "codepoint": 57956, "advanceWidth": 1.652, "bBox": { "xMin": 0, "yMin": -0.7, "xMax": 1.644, "yMax": 1.748 }, "path": "M1.256 0.604C1.236 0.604 1.22 0.604 1.2 0.6C1.152 0.588 1.108 0.564 1.068 0.54C1.04 0.524 1.008 0.488 0.972 0.488C0.964 0.488 0.956 0.488 0.952 0.492C0.924 0.5 0.912 0.528 0.912 0.56C0.912 0.644 0.936 1.608 0.936 1.684C0.936 1.728 0.9 1.748 0.86 1.748C0.808 1.748 0.744 1.712 0.736 1.644C0.736 1.644 0.74 1.096 0.748 0.54C0.688 0.58 0.62 0.604 0.544 0.604L0.52 0.604C0.5 0.604 0.48 0.604 0.464 0.6C0.416 0.588 0.372 0.564 0.332 0.54C0.3 0.524 0.272 0.488 0.236 0.488C0.228 0.488 0.224 0.488 0.216 0.492C0.188 0.5 0.172 0.528 0.172 0.56C0.172 0.644 0.2 1.608 0.2 1.684C0.2 1.728 0.164 1.748 0.124 1.748C0.068 1.748 0.004 1.712 0 1.644C0 1.644 0.02 -0.644 0.048 -0.68C0.06 -0.696 0.072 -0.7 0.084 -0.7C0.096 -0.7 0.108 -0.692 0.108 -0.692C0.232 -0.628 0.332 -0.516 0.424 -0.448C0.572 -0.344 0.684 -0.236 0.76 -0.14C0.768 -0.44 0.776 -0.668 0.788 -0.68C0.8 -0.696 0.812 -0.7 0.82 -0.7C0.832 -0.7 0.844 -0.692 0.844 -0.692C0.968 -0.628 1.064 -0.516 1.156 -0.452C1.516 -0.2 1.644 0.044 1.644 0.228C1.644 0.452 1.468 0.6 1.28 0.604M0.564 -0.072C0.512 -0.168 0.396 -0.292 0.268 -0.372C0.256 -0.38 0.24 -0.384 0.232 -0.384C0.2 -0.384 0.188 -0.344 0.188 -0.32C0.188 -0.32 0.176 -0.084 0.176 0.072C0.176 0.136 0.18 0.184 0.184 0.2C0.2 0.252 0.308 0.34 0.364 0.372C0.4 0.392 0.436 0.4 0.468 0.4C0.508 0.4 0.54 0.388 0.564 0.36C0.604 0.312 0.628 0.244 0.628 0.164C0.628 0.092 0.608 0.008 0.564 -0.072M1.296 -0.072C1.248 -0.168 1.132 -0.292 1.004 -0.372C0.988 -0.38 0.976 -0.384 0.968 -0.384C0.936 -0.384 0.924 -0.344 0.924 -0.32C0.924 -0.32 0.912 -0.044 0.912 0.108C0.912 0.152 0.912 0.188 0.916 0.2C0.932 0.252 1.04 0.34 1.1 0.372C1.136 0.392 1.172 0.4 1.204 0.4C1.244 0.4 1.276 0.388 1.3 0.36C1.336 0.312 1.36 0.244 1.36 0.164C1.36 0.092 1.34 0.012 1.296 -0.072", "anchors": { "cutOutNE": [0.988, 0.644], "cutOutSE": [1.336, -0.396] } },
    "accidentalDoubleSharp": { "name": "accidentalDoubleSharp", "codepoint": 57955, "advanceWidth": 1, "bBox": { "xMin": 0, "yMin": -0.5, "xMax": 0.988, "yMax": 0.508 }, "path": "M0.76 -0.128C0.716 -0.104 0.572 -0.024 0.572 0.004C0.572 0.06 0.704 0.12 0.76 0.14C0.776 0.14 0.792 0.136 0.808 0.136C0.872 0.136 0.932 0.152 0.96 0.176C0.98 0.196 0.988 0.256 0.988 0.32C0.988 0.388 0.976 0.46 0.96 0.48C0.944 0.5 0.88 0.508 0.812 0.508C0.74 0.508 0.668 0.5 0.648 0.48C0.632 0.468 0.628 0.396 0.628 0.324C0.608 0.28 0.544 0.136 0.496 0.136C0.44 0.136 0.376 0.268 0.36 0.324C0.36 0.392 0.348 0.464 0.328 0.48C0.312 0.5 0.248 0.508 0.184 0.508C0.116 0.508 0.044 0.5 0.02 0.48C0.008 0.472 0 0.404 0 0.332C0 0.26 0.008 0.188 0.02 0.176C0.048 0.152 0.12 0.136 0.188 0.136C0.204 0.136 0.216 0.14 0.228 0.14C0.272 0.116 0.416 0.036 0.416 0.008C0.416 -0.044 0.288 -0.108 0.232 -0.128L0.192 -0.128C0.12 -0.128 0.044 -0.136 0.02 -0.156C0.008 -0.168 0 -0.236 0 -0.308C0 -0.38 0.008 -0.452 0.02 -0.46C0.048 -0.484 0.112 -0.5 0.18 -0.5C0.24 -0.5 0.304 -0.488 0.328 -0.46C0.352 -0.44 0.36 -0.372 0.36 -0.308C0.36 -0.304 0.364 -0.296 0.368 -0.292C0.392 -0.236 0.44 -0.124 0.492 -0.124C0.544 -0.124 0.612 -0.252 0.628 -0.308C0.628 -0.38 0.632 -0.448 0.648 -0.46C0.676 -0.484 0.74 -0.5 0.808 -0.5C0.872 -0.5 0.932 -0.488 0.96 -0.46C0.98 -0.44 0.988 -0.38 0.988 -0.316C0.988 -0.248 0.976 -0.176 0.96 -0.156C0.94 -0.136 0.868 -0.128 0.8 -0.128" },
    "accidentalQuarterFlatEqualTempered": { "name": "accidentalQuarterFlatEqualTempered", "codepoint": 58101, "advanceWidth": 0.904, "bBox": { "xMin": 0, "yMin": -0.728, "xMax": 1.292, "yMax": 1.808 }, "path": "M0.784 1.68L0.784 0.552C0.784 0.5 0.76 0.48 0.728 0.48C0.656 0.48 0.536 0.568 0.496 0.58C0.456 0.596 0.412 0.6 0.372 0.6C0.172 0.6 0 0.432 0 0.22C0 0.012 0.144 -0.168 0.292 -0.3C0.384 -0.384 0.5 -0.448 0.588 -0.536C0.628 -0.572 0.82 -0.728 0.884 -0.728C0.896 -0.728 0.904 -0.72 0.904 -0.708L0.904 1.688L1.272 1.688C1.284 1.688 1.292 1.7 1.292 1.708L1.292 1.788C1.292 1.8 1.284 1.808 1.272 1.808L0.412 1.808C0.4 1.808 0.388 1.8 0.388 1.788L0.388 1.708C0.388 1.7 0.4 1.688 0.412 1.688C0.784 1.688 0.784 1.684 0.784 1.68M0.784 0.068L0.784 -0.332C0.784 -0.352 0.784 -0.408 0.748 -0.408C0.736 -0.408 0.712 -0.404 0.696 -0.396C0.576 -0.32 0.396 -0.176 0.344 -0.08C0.296 0.004 0.276 0.088 0.276 0.16C0.276 0.236 0.3 0.304 0.34 0.348C0.364 0.376 0.4 0.392 0.44 0.392C0.472 0.392 0.508 0.384 0.544 0.364C0.6 0.332 0.7 0.268 0.724 0.22C0.736 0.2 0.784 0.12 0.784 0.068", "anchors": { "cutOutNW": [0.348, 0.668], "cutOutSW": [0.348, -0.468] } },
    "accidentalQuarterSharpEqualTempered": { "name": "accidentalQuarterSharpEqualTempered", "codepoint": 58102, "advanceWidth": 1.08, "bBox": { "xMin": 0, "yMin": -1.308, "xMax": 1.08, "yMax": 1.368 }, "path": "M1.056 0.448C1.048 0.448 1.04 0.444 1.032 0.44L0.6 0.268L0.6 1.248L0.968 1.248C0.98 1.248 0.992 1.256 0.992 1.268L0.992 1.348C0.992 1.36 0.98 1.368 0.968 1.368L0.108 1.368C0.096 1.368 0.088 1.36 0.088 1.348L0.088 1.268C0.088 1.256 0.096 1.248 0.108 1.248L0.48 1.248L0.48 0.22L0.048 0.044C0.004 0.02 0 0.012 0 -0.02L0 -0.336C0 -0.372 0.008 -0.392 0.024 -0.392C0.032 -0.392 0.04 -0.388 0.048 -0.384L0.48 -0.212L0.48 -1.26C0.48 -1.288 0.5 -1.308 0.528 -1.308L0.552 -1.308C0.58 -1.308 0.6 -1.288 0.6 -1.26L0.6 -0.164L1.032 0.012C1.064 0.024 1.08 0.032 1.08 0.06L1.08 0.392C1.08 0.428 1.072 0.448 1.056 0.448", "anchors": { "cutOutSE": [0.704, -0.256], "cutOutSW": [0.36, -0.456] } },
    "restWhole": { "name": "restWhole", "codepoint": 58595, "advanceWidth": 1.132, "bBox": { "xMin": 0, "yMin": -0.54, "xMax": 1.128, "yMax": 0.036 }, "path": "M1.128 -0.436L1.128 -0.068C1.128 -0.008 1.08 0.036 1.024 0.036L0.104 0.036C0.044 0.036 0 -0.008 0 -0.068L0 -0.436C0 -0.492 0.044 -0.54 0.104 -0.54L1.024 -0.54C1.08 -0.54 1.128 -0.492 1.128 -0.436" },
    "restHalf": { "name": "restHalf", "codepoint": 58596, "advanceWidth": 1.132, "bBox": { "xMin": 0, "yMin": -8e-3, "xMax": 1.128, "yMax": 0.568 }, "path": "M1.128 0.096L1.128 0.464C1.128 0.524 1.08 0.568 1.024 0.568L0.104 0.568C0.044 0.568 0 0.524 0 0.464L0 0.096C0 0.04 0.044 -0.008 0.104 -0.008L1.024 -0.008C1.08 -0.008 1.128 0.04 1.128 0.096" },
    "restQuarter": { "name": "restQuarter", "codepoint": 58597, "advanceWidth": 1.08, "bBox": { "xMin": 4e-3, "yMin": -1.5, "xMax": 1.08, "yMax": 1.492 }, "path": "M0.312 -0.152C0.376 -0.232 0.432 -0.308 0.484 -0.392C0.492 -0.408 0.508 -0.44 0.508 -0.448C0.508 -0.452 0.508 -0.46 0.504 -0.464C0.496 -0.48 0.48 -0.484 0.46 -0.484C0.444 -0.484 0.412 -0.476 0.396 -0.472C0.376 -0.472 0.352 -0.46 0.332 -0.46C0.16 -0.46 0.004 -0.632 0.004 -0.844C0.004 -1.044 0.176 -1.24 0.468 -1.464C0.5 -1.488 0.54 -1.5 0.572 -1.5C0.6 -1.5 0.628 -1.492 0.632 -1.476C0.636 -1.464 0.64 -1.456 0.64 -1.448C0.64 -1.412 0.608 -1.38 0.576 -1.352C0.524 -1.352 0.48 -1.244 0.472 -1.208C0.46 -1.176 0.456 -1.14 0.456 -1.104C0.456 -0.98 0.516 -0.84 0.644 -0.816C0.664 -0.812 0.684 -0.812 0.708 -0.812C0.824 -0.812 0.956 -0.856 1.02 -0.88C1.024 -0.88 1.028 -0.884 1.032 -0.884C1.044 -0.888 1.052 -0.888 1.06 -0.888C1.072 -0.888 1.08 -0.884 1.08 -0.872C1.08 -0.824 0.976 -0.692 0.932 -0.644C0.78 -0.46 0.656 -0.312 0.656 -0.088C0.656 -0.072 0.66 -0.052 0.66 -0.036C0.676 0.196 0.82 0.388 0.924 0.552C0.936 0.572 0.94 0.592 0.94 0.612C0.94 0.652 0.924 0.688 0.924 0.688C0.924 0.688 0.332 1.392 0.264 1.46C0.244 1.48 0.216 1.492 0.192 1.492C0.152 1.492 0.112 1.464 0.112 1.408C0.112 1.388 0.116 1.368 0.128 1.344C0.144 1.3 0.372 1.096 0.372 0.808C0.372 0.66 0.312 0.488 0.132 0.3C0.092 0.26 0.076 0.216 0.076 0.184C0.076 0.128 0.116 0.088 0.116 0.088" },
    "rest8th": { "name": "rest8th", "codepoint": 58598, "advanceWidth": 1, "bBox": { "xMin": 0, "yMin": -1.004, "xMax": 0.988, "yMax": 0.696 }, "path": "M0.536 0.428C0.536 0.576 0.416 0.696 0.268 0.696C0.12 0.696 0 0.576 0 0.428C0 0.344 0.048 0.272 0.108 0.224C0.144 0.2 0.18 0.18 0.22 0.172C0.252 0.164 0.288 0.156 0.324 0.156C0.38 0.156 0.436 0.168 0.48 0.184C0.536 0.2 0.572 0.216 0.624 0.244C0.632 0.248 0.64 0.248 0.644 0.248C0.66 0.248 0.664 0.232 0.664 0.212C0.664 0.2 0.664 0.184 0.66 0.168C0.648 0.108 0.36 -0.688 0.288 -0.952C0.288 -1 0.38 -1.004 0.404 -1.004C0.448 -1.004 0.504 -0.996 0.544 -0.964C0.556 -0.956 0.948 0.448 0.948 0.448C0.964 0.52 0.984 0.584 0.988 0.604C0.988 0.644 0.948 0.664 0.94 0.668C0.932 0.668 0.92 0.668 0.896 0.652C0.868 0.628 0.668 0.388 0.536 0.388" },
    "rest16th": { "name": "rest16th", "codepoint": 58599, "advanceWidth": 1.28, "bBox": { "xMin": 0, "yMin": -2, "xMax": 1.28, "yMax": 0.716 }, "path": "M0.832 0.444C0.832 0.596 0.712 0.716 0.56 0.716C0.412 0.716 0.288 0.596 0.288 0.444C0.288 0.364 0.336 0.288 0.4 0.24C0.432 0.216 0.472 0.196 0.512 0.184C0.54 0.176 0.572 0.172 0.608 0.172C0.664 0.172 0.728 0.184 0.776 0.2C0.832 0.216 0.868 0.232 0.92 0.26C0.932 0.264 0.94 0.268 0.948 0.268C0.96 0.268 0.968 0.26 0.968 0.24C0.968 0.228 0.964 0.208 0.956 0.18C0.948 0.148 0.772 -0.404 0.736 -0.48C0.704 -0.556 0.596 -0.604 0.54 -0.604C0.544 -0.588 0.544 -0.576 0.544 -0.564C0.544 -0.412 0.42 -0.292 0.272 -0.292C0.12 -0.292 0 -0.412 0 -0.564C0 -0.644 0.048 -0.72 0.112 -0.768C0.144 -0.792 0.18 -0.812 0.22 -0.824C0.252 -0.832 0.284 -0.836 0.32 -0.836C0.376 -0.836 0.44 -0.824 0.488 -0.808C0.544 -0.792 0.568 -0.78 0.62 -0.752C0.628 -0.752 0.636 -0.76 0.636 -0.772C0.636 -0.776 0.632 -0.78 0.632 -0.784L0.252 -1.916C0.252 -1.92 0.248 -1.924 0.248 -1.928C0.248 -1.96 0.284 -2 0.372 -2C0.488 -2 0.508 -1.952 0.524 -1.908L0.988 -0.384C1.092 -0.044 1.168 0.224 1.168 0.224C1.168 0.224 1.268 0.576 1.276 0.628C1.276 0.636 1.28 0.64 1.28 0.644C1.28 0.668 1.248 0.684 1.24 0.688C1.22 0.688 1.208 0.68 1.196 0.672C1.168 0.648 0.968 0.408 0.832 0.404" },
    "rest32nd": { "name": "rest32nd", "codepoint": 58600, "advanceWidth": 1.452, "bBox": { "xMin": 0, "yMin": -2, "xMax": 1.452, "yMax": 1.704 }, "path": "M1.412 1.676C1.392 1.676 1.38 1.668 1.368 1.66C1.34 1.64 1.14 1.396 1.004 1.396L1.004 1.432C1.004 1.584 0.884 1.704 0.732 1.704C0.584 1.704 0.46 1.584 0.46 1.432C0.46 1.352 0.508 1.28 0.572 1.232C0.604 1.204 0.644 1.188 0.684 1.176C0.716 1.168 0.748 1.16 0.788 1.16C0.844 1.16 0.904 1.172 0.952 1.188C1.008 1.208 1.04 1.22 1.092 1.248C1.096 1.252 1.104 1.252 1.108 1.252C1.136 1.252 1.152 1.212 1.152 1.188C1.152 1.184 1.148 1.176 1.148 1.172L0.992 0.532C0.972 0.468 0.84 0.388 0.776 0.388C0.78 0.4 0.78 0.412 0.78 0.424C0.78 0.576 0.656 0.696 0.508 0.696C0.356 0.696 0.236 0.576 0.236 0.424C0.236 0.344 0.284 0.272 0.348 0.224C0.38 0.196 0.416 0.18 0.456 0.168C0.488 0.16 0.524 0.152 0.564 0.152C0.62 0.152 0.68 0.164 0.724 0.18C0.78 0.2 0.812 0.212 0.864 0.24C0.868 0.244 0.872 0.244 0.876 0.244C0.896 0.244 0.904 0.212 0.904 0.192L0.744 -0.464C0.724 -0.548 0.6 -0.6 0.54 -0.604C0.544 -0.588 0.544 -0.576 0.544 -0.564C0.544 -0.412 0.424 -0.292 0.272 -0.292C0.124 -0.292 0 -0.412 0 -0.564C0 -0.644 0.048 -0.72 0.112 -0.768C0.144 -0.792 0.184 -0.812 0.224 -0.824C0.252 -0.832 0.284 -0.836 0.32 -0.836C0.376 -0.836 0.44 -0.824 0.488 -0.808C0.544 -0.792 0.58 -0.776 0.632 -0.748C0.636 -0.744 0.64 -0.744 0.644 -0.744C0.656 -0.744 0.668 -0.756 0.668 -0.768C0.668 -0.784 0.392 -1.884 0.384 -1.912C0.38 -1.92 0.38 -1.928 0.38 -1.936C0.38 -1.968 0.404 -2 0.488 -2C0.616 -2 0.628 -1.96 0.644 -1.916C0.656 -1.868 1.344 1.212 1.344 1.212C1.344 1.212 1.44 1.568 1.448 1.616C1.448 1.624 1.452 1.628 1.452 1.632C1.452 1.668 1.42 1.676 1.412 1.676" },
    "rest64th": { "name": "rest64th", "codepoint": 58601, "advanceWidth": 1.696, "bBox": { "xMin": 0, "yMin": -3.012, "xMax": 1.692, "yMax": 1.72 }, "path": "M1.656 1.692C1.636 1.692 1.624 1.684 1.612 1.676C1.58 1.652 1.38 1.408 1.244 1.408C1.248 1.42 1.248 1.432 1.248 1.448C1.248 1.596 1.124 1.72 0.976 1.72C0.824 1.72 0.704 1.596 0.704 1.448C0.704 1.364 0.752 1.292 0.816 1.244C0.848 1.22 0.884 1.2 0.924 1.188C0.956 1.18 0.992 1.172 1.032 1.172C1.088 1.172 1.148 1.184 1.192 1.2C1.248 1.22 1.284 1.236 1.336 1.26C1.344 1.264 1.356 1.268 1.364 1.268C1.384 1.268 1.4 1.252 1.4 1.224C1.4 1.212 1.396 1.2 1.392 1.184C1.388 1.172 1.252 0.604 1.236 0.56C1.208 0.484 1.064 0.4 0.996 0.4L0.996 0.44C0.996 0.588 0.876 0.712 0.724 0.712C0.576 0.712 0.452 0.588 0.452 0.44C0.452 0.356 0.5 0.284 0.564 0.236C0.596 0.212 0.636 0.192 0.676 0.18C0.708 0.172 0.74 0.168 0.776 0.168C0.832 0.168 0.896 0.176 0.944 0.192C1 0.212 1.052 0.228 1.104 0.252C1.112 0.256 1.116 0.256 1.12 0.256C1.136 0.256 1.144 0.24 1.144 0.22C1.144 0.212 1.144 0.208 1.14 0.2C1.132 0.164 0.988 -0.416 0.976 -0.448C0.944 -0.552 0.836 -0.588 0.78 -0.588L0.78 -0.548C0.78 -0.4 0.66 -0.276 0.508 -0.276C0.36 -0.276 0.236 -0.4 0.236 -0.548C0.236 -0.632 0.284 -0.704 0.348 -0.752C0.384 -0.776 0.42 -0.796 0.46 -0.808C0.492 -0.816 0.532 -0.824 0.568 -0.824C0.624 -0.824 0.68 -0.812 0.728 -0.796C0.784 -0.776 0.796 -0.76 0.848 -0.736C0.852 -0.732 0.856 -0.732 0.86 -0.732C0.88 -0.732 0.884 -0.764 0.884 -0.788C0.884 -0.8 0.88 -0.816 0.88 -0.82C0.876 -0.84 0.736 -1.412 0.72 -1.456C0.696 -1.54 0.592 -1.576 0.54 -1.576C0.544 -1.564 0.544 -1.552 0.544 -1.54C0.544 -1.388 0.424 -1.268 0.272 -1.268C0.124 -1.268 0 -1.388 0 -1.54C0 -1.62 0.048 -1.692 0.112 -1.74C0.144 -1.768 0.18 -1.784 0.22 -1.796C0.252 -1.804 0.288 -1.812 0.328 -1.812C0.384 -1.812 0.444 -1.8 0.488 -1.784C0.544 -1.764 0.532 -1.776 0.584 -1.748C0.592 -1.744 0.596 -1.744 0.6 -1.744C0.62 -1.744 0.632 -1.764 0.632 -1.788C0.632 -1.796 0.628 -1.804 0.628 -1.812L0.34 -2.928C0.336 -2.94 0.336 -2.948 0.336 -2.956C0.336 -2.992 0.372 -3.012 0.464 -3.012C0.56 -3.012 0.58 -2.988 0.596 -2.944C0.604 -2.908 0.636 -2.836 1.116 -0.772C1.12 -0.772 1.196 -0.448 1.212 -0.376L1.584 1.224C1.584 1.224 1.68 1.58 1.692 1.632C1.692 1.676 1.672 1.688 1.656 1.692" },
    "rest128th": { "name": "rest128th", "codepoint": 58602, "advanceWidth": 1.94, "bBox": { "xMin": 0, "yMin": -3, "xMax": 1.94, "yMax": 2.756 }, "path": "M1.492 2.484C1.492 2.636 1.372 2.756 1.22 2.756C1.072 2.756 0.948 2.636 0.948 2.484C0.948 2.404 0.996 2.332 1.06 2.284C1.092 2.256 1.132 2.236 1.172 2.228C1.204 2.22 1.24 2.212 1.276 2.212C1.332 2.212 1.392 2.224 1.436 2.24C1.44 2.24 1.444 2.244 1.448 2.244C1.496 2.26 1.532 2.276 1.58 2.3C1.588 2.304 1.604 2.308 1.612 2.308C1.636 2.308 1.66 2.292 1.66 2.256C1.66 2.248 1.66 2.236 1.656 2.224C1.64 2.148 1.516 1.652 1.5 1.596C1.484 1.536 1.32 1.416 1.244 1.416L1.244 1.456C1.244 1.604 1.124 1.728 0.972 1.728C0.824 1.728 0.7 1.604 0.7 1.456C0.7 1.372 0.748 1.3 0.812 1.252C0.848 1.228 0.884 1.208 0.924 1.196C0.956 1.188 0.988 1.184 1.024 1.184C1.08 1.184 1.144 1.192 1.192 1.208C1.248 1.228 1.32 1.264 1.372 1.288C1.376 1.292 1.38 1.292 1.384 1.292C1.4 1.292 1.404 1.268 1.404 1.24C1.404 1.22 1.4 1.2 1.396 1.184L1.24 0.56C1.22 0.48 1.08 0.4 1.016 0.4L1.016 0.44C1.016 0.588 0.896 0.712 0.744 0.712C0.596 0.712 0.472 0.588 0.472 0.44C0.472 0.356 0.52 0.284 0.584 0.236C0.616 0.212 0.656 0.192 0.696 0.18C0.728 0.172 0.768 0.164 0.804 0.164C0.86 0.164 0.916 0.176 0.964 0.192C1.02 0.212 1.052 0.228 1.104 0.252C1.112 0.256 1.12 0.26 1.128 0.26C1.144 0.26 1.152 0.244 1.152 0.22C1.152 0.208 1.148 0.192 1.144 0.176C1.132 0.116 1.012 -0.372 0.992 -0.436C0.96 -0.544 0.84 -0.588 0.78 -0.588C0.78 -0.576 0.784 -0.564 0.784 -0.548C0.784 -0.4 0.66 -0.276 0.512 -0.276C0.36 -0.276 0.24 -0.4 0.24 -0.548C0.24 -0.632 0.288 -0.704 0.352 -0.752C0.384 -0.776 0.42 -0.796 0.46 -0.808C0.492 -0.816 0.532 -0.824 0.568 -0.824C0.624 -0.824 0.68 -0.812 0.728 -0.796C0.784 -0.776 0.816 -0.76 0.868 -0.736C0.872 -0.732 0.88 -0.732 0.884 -0.732C0.9 -0.732 0.908 -0.748 0.908 -0.764C0.9 -0.796 0.772 -1.36 0.74 -1.436C0.688 -1.572 0.612 -1.576 0.556 -1.58L0.544 -1.54C0.544 -1.388 0.424 -1.268 0.272 -1.268C0.124 -1.268 0 -1.388 0 -1.54C0 -1.62 0.048 -1.692 0.112 -1.744C0.144 -1.768 0.184 -1.788 0.224 -1.796C0.256 -1.804 0.292 -1.812 0.328 -1.812C0.384 -1.812 0.444 -1.8 0.488 -1.784C0.492 -1.784 0.496 -1.78 0.5 -1.78C0.548 -1.764 0.584 -1.748 0.632 -1.724C0.636 -1.724 0.64 -1.72 0.644 -1.72C0.656 -1.72 0.664 -1.728 0.664 -1.74C0.664 -1.744 0.664 -1.752 0.66 -1.756C0.652 -1.784 0.372 -2.916 0.364 -2.936C0.364 -2.976 0.388 -3 0.48 -3C0.608 -3 0.624 -2.984 0.64 -2.936L1.828 2.264C1.828 2.264 1.928 2.616 1.936 2.668C1.936 2.676 1.94 2.68 1.94 2.684C1.94 2.708 1.908 2.724 1.9 2.728C1.88 2.728 1.868 2.72 1.856 2.712C1.828 2.692 1.628 2.448 1.492 2.444" },
    "restWholeLegerLine": { "name": "restWholeLegerLine", "codepoint": 58612, "advanceWidth": 1.128, "bBox": { "xMin": -0.468, "yMin": -0.54, "xMax": 1.596, "yMax": 0.08 }, "path": "M-0.396 0.08C-0.436 0.08 -0.468 0.048 -0.468 0.008C-0.468 -0.032 -0.436 -0.064 -0.396 -0.064L0 -0.064L0 -0.436C0 -0.492 0.044 -0.54 0.104 -0.54L1.024 -0.54C1.08 -0.54 1.128 -0.492 1.128 -0.436L1.128 -0.068C1.128 -0.064 1.128 -0.064 1.524 -0.064C1.564 -0.064 1.596 -0.032 1.596 0.008C1.596 0.048 1.564 0.08 1.524 0.08" },
    "restHalfLegerLine": { "name": "restHalfLegerLine", "codepoint": 58613, "advanceWidth": 1.128, "bBox": { "xMin": -0.468, "yMin": -0.052, "xMax": 1.596, "yMax": 0.568 }, "path": "M1.524 -0.052C1.564 -0.052 1.596 -0.02 1.596 0.02C1.596 0.06 1.564 0.092 1.524 0.092C1.128 0.092 1.128 0.092 1.128 0.096L1.128 0.464C1.128 0.52 1.08 0.568 1.024 0.568L0.104 0.568C0.044 0.568 0 0.52 0 0.464L0 0.092L-0.396 0.092C-0.436 0.092 -0.468 0.06 -0.468 0.02C-0.468 -0.02 -0.436 -0.052 -0.396 -0.052" },
    "flag8thUp": { "name": "flag8thUp", "codepoint": 57920, "advanceWidth": 1.056, "bBox": { "xMin": 0, "yMin": -3.24, "xMax": 1.056, "yMax": 0.036 }, "path": "M0.952 -3.16C0.952 -3.16 1.056 -2.78 1.056 -2.468C1.056 -1.968 0.848 -1.496 0.596 -1.096C0.392 -0.78 0.224 -0.436 0.16 -0.052C0.148 0.012 0.116 0.036 0.076 0.036C0.032 0.036 0 0.024 0 -0.024L0 -0.98C0.264 -1.028 0.644 -1.572 0.788 -1.912C0.848 -2.048 0.884 -2.276 0.884 -2.512C0.884 -2.692 0.856 -2.88 0.788 -3.06C0.78 -3.084 0.776 -3.104 0.776 -3.12C0.776 -3.184 0.816 -3.22 0.84 -3.236C0.844 -3.24 0.852 -3.24 0.86 -3.24C0.888 -3.24 0.936 -3.216 0.952 -3.16", "anchors": { "graceNoteSlashNE": [1.284, -0.796], "graceNoteSlashSW": [-0.644, -2.456], "stemUpNW": [0, -0.04] } },
    "flag8thDown": { "name": "flag8thDown", "codepoint": 57921, "advanceWidth": 1.224, "bBox": { "xMin": 0, "yMin": -0.056, "xMax": 1.224, "yMax": 3.232 }, "path": "M0.96 3.04C1.016 2.872 1.044 2.672 1.044 2.492C1.044 2.256 0.944 1.92 0.884 1.784C0.736 1.448 0.536 1.124 0 0.944L0 0.004C0 -0.036 0.032 -0.056 0.064 -0.056C0.1 -0.056 0.152 -0.032 0.16 0.032C0.228 0.412 0.524 0.76 0.728 1.076C0.98 1.472 1.224 1.948 1.224 2.448C1.224 2.76 1.144 3.044 1.112 3.172C1.1 3.216 1.076 3.232 1.048 3.232C1 3.232 0.948 3.184 0.948 3.108C0.948 3.088 0.952 3.064 0.96 3.04", "anchors": { "graceNoteSlashNW": [-0.596, 2.168], "graceNoteSlashSE": [1.328, 0.628], "stemDownSW": [0, 0.132] } },
    "flag16thUp": { "name": "flag16thUp", "codepoint": 57922, "advanceWidth": 1.116, "bBox": { "xMin": 0, "yMin": -3.252, "xMax": 1.116, "yMax": 8e-3 }, "path": "M1.088 -3.184C1.104 -3.164 1.116 -2.936 1.116 -2.744L1.116 -2.656C1.116 -2.488 1.072 -2.324 1 -2.176C1 -2.164 0.996 -2.156 0.996 -2.14C0.996 -2.132 0.996 -2.124 1 -2.112C1.012 -2.088 1.1 -1.848 1.1 -1.604C1.1 -1.552 1.096 -1.508 1.088 -1.46C1.048 -1.188 0.944 -1.076 0.656 -0.764C0.44 -0.532 0.216 -0.468 0.148 -0.044C0.14 0 0.092 0.008 0.068 0.008C0.044 0.008 0 -0.004 0 -0.032L0 -1.584L0.02 -1.584C0.268 -1.592 0.552 -1.6 0.828 -2.16C0.92 -2.352 0.956 -2.548 0.956 -2.756C0.956 -2.872 0.944 -2.992 0.924 -3.112C0.92 -3.128 0.92 -3.136 0.92 -3.148C0.92 -3.204 0.948 -3.236 0.976 -3.244C0.988 -3.248 0.996 -3.252 1.008 -3.252C1.036 -3.252 1.064 -3.236 1.088 -3.184M0.836 -1.836C0.772 -1.736 0.704 -1.656 0.62 -1.56C0.432 -1.344 0.248 -1.248 0.164 -0.92C0.16 -0.916 0.16 -0.912 0.16 -0.908C0.16 -0.892 0.184 -0.868 0.216 -0.868L0.248 -0.868C0.492 -0.868 0.708 -1.092 0.84 -1.288C0.912 -1.392 0.948 -1.516 0.948 -1.644C0.948 -1.672 0.948 -1.696 0.944 -1.724C0.936 -1.756 0.936 -1.796 0.916 -1.828C0.912 -1.84 0.884 -1.852 0.864 -1.852C0.852 -1.852 0.844 -1.848 0.836 -1.836", "anchors": { "stemUpNW": [0, -0.088] } },
    "flag16thDown": { "name": "flag16thDown", "codepoint": 57923, "advanceWidth": 1.168, "bBox": { "xMin": 0, "yMin": -0.036, "xMax": 1.164, "yMax": 3.248026 }, "path": "M0.96 3.144C0.984 3.016 0.996 2.88 0.996 2.748C0.996 2.536 0.96 2.324 0.868 2.132C0.592 1.572 0.268 1.56 0.02 1.552L0 1.552L0 0.004C0 -0.016 0.028 -0.036 0.068 -0.036C0.096 -0.036 0.14 -0.028 0.148 0.016C0.244 0.632 1.032 0.804 1.128 1.432C1.136 1.476 1.14 1.524 1.14 1.576C1.14 1.82 1.052 2.06 1.04 2.084C1.036 2.092 1.036 2.1 1.036 2.112C1.036 2.128 1.04 2.136 1.04 2.148C1.128 2.332 1.164 2.548 1.164 2.764C1.164 2.9 1.148 3.036 1.124 3.16C1.104 3.252 1.076 3.248 1.028 3.248C0.98 3.244 0.948 3.212 0.96 3.144M0.904 1.824C0.924 1.824 0.952 1.812 0.956 1.796C0.976 1.768 0.976 1.728 0.984 1.696C0.988 1.668 0.988 1.64 0.988 1.616C0.988 1.484 0.952 1.364 0.88 1.26C0.748 1.064 0.492 0.84 0.248 0.84L0.216 0.84C0.184 0.84 0.16 0.86 0.16 0.88C0.16 0.884 0.16 0.888 0.164 0.892C0.248 1.22 0.472 1.312 0.66 1.532C0.744 1.624 0.812 1.704 0.876 1.808C0.884 1.82 0.892 1.824 0.904 1.824", "anchors": { "stemDownSW": [0, 0.128] } },
    "flag32ndUp": { "name": "flag32ndUp", "codepoint": 57924, "advanceWidth": 1.048, "bBox": { "xMin": 0, "yMin": -3.248, "xMax": 1.044, "yMax": 0.596 }, "path": "M1.04 -2.692C1.032 -2.536 0.996 -2.384 0.936 -2.24C0.932 -2.232 0.932 -2.224 0.932 -2.212C0.932 -2.204 0.932 -2.196 0.936 -2.188C0.944 -2.16 1.028 -1.94 1.028 -1.712C1.028 -1.664 1.024 -1.62 1.016 -1.572C1 -1.48 0.976 -1.408 0.944 -1.34C0.98 -1.236 1.024 -1.072 1.024 -0.916C1.024 -0.876 1.024 -0.84 1.016 -0.804C0.972 -0.56 0.88 -0.452 0.612 -0.16C0.412 0.056 0.196 0.12 0.128 0.52C0.124 0.556 0.096 0.596 0.056 0.596C0.032 0.596 0 0.576 0 0.548L0 -1.692L0.02 -1.692C0.252 -1.7 0.516 -1.708 0.772 -2.228C0.86 -2.404 0.896 -2.584 0.896 -2.776C0.896 -2.888 0.884 -3 0.864 -3.116C0.864 -3.128 0.86 -3.136 0.86 -3.144C0.86 -3.192 0.884 -3.228 0.912 -3.24C0.92 -3.244 0.928 -3.248 0.936 -3.248C0.96 -3.248 0.988 -3.228 1.016 -3.184C1.028 -3.16 1.044 -2.976 1.044 -2.804C1.044 -2.764 1.04 -2.728 1.04 -2.692M0.832 -0.724C0.876 -0.804 0.892 -0.864 0.892 -0.916C0.892 -0.948 0.884 -0.972 0.88 -1C0.872 -1.04 0.852 -1.108 0.832 -1.176C0.776 -1.104 0.704 -1.028 0.612 -0.928C0.416 -0.712 0.22 -0.644 0.156 -0.256C0.376 -0.256 0.612 -0.352 0.832 -0.724M0.876 -1.824C0.868 -1.856 0.868 -1.888 0.856 -1.916C0.852 -1.928 0.832 -1.94 0.812 -1.94C0.8 -1.94 0.788 -1.936 0.784 -1.924C0.724 -1.836 0.668 -1.768 0.6 -1.688L0.58 -1.668C0.408 -1.464 0.244 -1.376 0.156 -1.084C0.148 -1.056 0.168 -1.02 0.204 -1.02C0.456 -1.02 0.66 -1.224 0.784 -1.408C0.848 -1.504 0.884 -1.612 0.884 -1.728C0.884 -1.76 0.88 -1.792 0.876 -1.824", "anchors": { "stemUpNW": [0, 0.376] } },
    "flag32ndDown": { "name": "flag32ndDown", "codepoint": 57925, "advanceWidth": 1.096, "bBox": { "xMin": 0, "yMin": -0.688, "xMax": 1.092, "yMax": 3.248 }, "path": "M1.092 2.704C1.092 2.904 1.024 3.156 1.008 3.184C0.98 3.232 0.952 3.248 0.924 3.248C0.916 3.248 0.908 3.248 0.9 3.244C0.872 3.232 0.844 3.192 0.844 3.14C0.844 3.132 0.848 3.124 0.848 3.112C0.88 2.932 0.928 2.808 0.928 2.672C0.928 2.56 0.896 2.444 0.804 2.28C0.5 1.736 0.244 1.728 0 1.72L0 -0.636C0 -0.672 0.024 -0.688 0.056 -0.688C0.096 -0.688 0.128 -0.644 0.132 -0.608C0.2 -0.192 0.428 -0.128 0.636 0.1C0.916 0.404 1.012 0.516 1.056 0.772C1.064 0.808 1.064 0.848 1.064 0.888C1.064 1.06 1.012 1.236 0.976 1.344C1.016 1.416 1.04 1.496 1.056 1.592C1.064 1.644 1.068 1.696 1.068 1.748C1.068 1.956 1.004 2.128 0.988 2.168C0.988 2.18 0.976 2.192 0.976 2.204C0.976 2.212 0.98 2.22 0.988 2.232L1.004 2.26C1.056 2.36 1.076 2.404 1.092 2.66M0.156 1.072C0.24 1.392 0.424 1.48 0.604 1.692C0.684 1.784 0.748 1.86 0.812 1.96C0.82 1.972 0.832 1.976 0.844 1.976C0.864 1.976 0.888 1.964 0.892 1.952C0.904 1.924 0.904 1.892 0.912 1.86C0.916 1.828 0.92 1.792 0.92 1.76C0.92 1.64 0.88 1.524 0.812 1.424C0.688 1.232 0.476 1.02 0.228 1.02L0.208 1.02C0.172 1.02 0.156 1.052 0.156 1.072M0.916 0.972C0.92 0.944 0.928 0.92 0.928 0.888C0.928 0.836 0.912 0.772 0.864 0.688C0.636 0.304 0.392 0.2 0.164 0.2C0.156 0.204 0.156 0.208 0.156 0.212C0.224 0.628 0.428 0.692 0.636 0.92C0.732 1.024 0.804 1.104 0.86 1.176C0.884 1.1 0.904 1.016 0.916 0.972", "anchors": { "stemDownSW": [0, -0.448] } },
    "flag64thUp": { "name": "flag64thUp", "codepoint": 57926, "advanceWidth": 1.048, "bBox": { "xMin": 0, "yMin": -3.248, "xMax": 1.044, "yMax": 1.388 }, "path": "M1.04 -2.692C1.032 -2.536 0.996 -2.384 0.936 -2.24C0.932 -2.232 0.932 -2.224 0.932 -2.212C0.932 -2.204 0.932 -2.196 0.936 -2.188C0.944 -2.16 1.028 -1.94 1.028 -1.712C1.028 -1.664 1.024 -1.62 1.016 -1.572C1 -1.48 0.976 -1.408 0.944 -1.34C0.98 -1.236 1.024 -1.072 1.024 -0.916C1.024 -0.876 1.024 -0.84 1.016 -0.804C1 -0.712 0.976 -0.636 0.936 -0.564C0.972 -0.464 1.024 -0.288 1.024 -0.12C1.024 -0.084 1.02 -0.048 1.016 -0.012C0.972 0.232 0.88 0.34 0.612 0.632C0.412 0.848 0.196 0.912 0.128 1.312C0.124 1.348 0.088 1.388 0.056 1.388C0.028 1.388 0 1.368 0 1.34L0 -1.692L0.02 -1.692C0.252 -1.7 0.516 -1.708 0.772 -2.228C0.86 -2.404 0.896 -2.584 0.896 -2.776C0.896 -2.888 0.884 -3 0.864 -3.116C0.864 -3.128 0.86 -3.136 0.86 -3.144C0.86 -3.192 0.884 -3.228 0.912 -3.24C0.92 -3.244 0.928 -3.248 0.936 -3.248C0.96 -3.248 0.988 -3.228 1.016 -3.184C1.028 -3.16 1.044 -2.976 1.044 -2.804C1.044 -2.764 1.04 -2.728 1.04 -2.692M0.832 0.068C0.876 -0.012 0.892 -0.072 0.892 -0.124C0.892 -0.156 0.884 -0.18 0.88 -0.208L0.828 -0.404C0.772 -0.336 0.704 -0.26 0.612 -0.16C0.412 0.056 0.228 0.12 0.16 0.52C0.16 0.524 0.16 0.532 0.156 0.536C0.384 0.536 0.612 0.436 0.832 0.068M0.832 -0.724C0.876 -0.804 0.892 -0.864 0.892 -0.916C0.892 -0.948 0.884 -0.972 0.88 -1C0.872 -1.04 0.852 -1.108 0.832 -1.176C0.776 -1.104 0.704 -1.028 0.612 -0.928C0.416 -0.712 0.22 -0.644 0.156 -0.256C0.376 -0.256 0.612 -0.352 0.832 -0.724M0.876 -1.824C0.868 -1.856 0.868 -1.888 0.856 -1.916C0.852 -1.928 0.832 -1.94 0.812 -1.94C0.8 -1.94 0.788 -1.936 0.784 -1.924C0.724 -1.836 0.668 -1.768 0.6 -1.688L0.58 -1.668C0.408 -1.464 0.232 -1.38 0.152 -1.072C0.144 -1.044 0.176 -1.02 0.204 -1.02C0.456 -1.02 0.66 -1.224 0.784 -1.408C0.848 -1.504 0.884 -1.612 0.884 -1.728C0.884 -1.76 0.88 -1.792 0.876 -1.824", "anchors": { "stemUpNW": [0, 1.172] } },
    "flag64thDown": { "name": "flag64thDown", "codepoint": 57927, "advanceWidth": 1.1, "bBox": { "xMin": 0, "yMin": -1.504, "xMax": 1.092, "yMax": 3.248 }, "path": "M1.092 2.704C1.092 2.904 1.024 3.156 1.008 3.184C0.98 3.232 0.952 3.248 0.924 3.248C0.916 3.248 0.908 3.248 0.9 3.244C0.872 3.232 0.844 3.192 0.844 3.14C0.844 3.132 0.848 3.124 0.848 3.112C0.88 2.932 0.928 2.808 0.928 2.672C0.928 2.56 0.896 2.444 0.804 2.28C0.5 1.736 0.244 1.728 0 1.72L0 -1.452C0 -1.48 0.024 -1.504 0.056 -1.504C0.096 -1.504 0.128 -1.46 0.132 -1.424C0.2 -1.008 0.428 -0.944 0.636 -0.716C0.916 -0.412 1.012 -0.3 1.056 -0.044C1.064 -0.004 1.068 0.036 1.068 0.076C1.068 0.244 1.016 0.42 0.976 0.524C1.016 0.6 1.04 0.676 1.056 0.772C1.064 0.808 1.064 0.848 1.064 0.888C1.064 1.06 1.012 1.236 0.976 1.344C1.016 1.416 1.04 1.496 1.056 1.592C1.064 1.644 1.068 1.696 1.068 1.748C1.068 1.956 1.004 2.128 0.988 2.168C0.988 2.18 0.976 2.192 0.976 2.204C0.976 2.212 0.98 2.22 0.988 2.232L1.004 2.26C1.056 2.36 1.076 2.404 1.092 2.66M0.156 1.072C0.24 1.392 0.424 1.48 0.604 1.692C0.684 1.784 0.748 1.86 0.812 1.96C0.82 1.972 0.832 1.976 0.844 1.976C0.864 1.976 0.888 1.964 0.892 1.952C0.904 1.924 0.904 1.892 0.912 1.86C0.916 1.828 0.92 1.792 0.92 1.76C0.92 1.64 0.88 1.524 0.812 1.424C0.688 1.232 0.476 1.02 0.228 1.02L0.208 1.02C0.172 1.02 0.156 1.052 0.156 1.072M0.916 0.972C0.92 0.944 0.928 0.92 0.928 0.888C0.928 0.836 0.912 0.772 0.864 0.688C0.636 0.304 0.392 0.2 0.164 0.2C0.156 0.204 0.156 0.208 0.156 0.212C0.224 0.628 0.428 0.692 0.636 0.92C0.732 1.024 0.804 1.104 0.86 1.176C0.884 1.1 0.904 1.016 0.916 0.972M0.916 0.156C0.92 0.128 0.928 0.104 0.928 0.072C0.928 0.02 0.912 -0.044 0.864 -0.128C0.636 -0.512 0.38 -0.616 0.156 -0.616C0.208 -0.24 0.404 -0.152 0.636 0.1C0.732 0.204 0.804 0.284 0.864 0.356", "anchors": { "stemDownSW": [0, -1.244] } },
    "flag128thUp": { "name": "flag128thUp", "codepoint": 57928, "advanceWidth": 1.036, "bBox": { "xMin": 0, "yMin": -3.248, "xMax": 1.044, "yMax": 2.132 }, "path": "M1.04 -2.692C1.032 -2.536 0.996 -2.384 0.936 -2.24C0.932 -2.232 0.932 -2.224 0.932 -2.212C0.932 -2.204 0.932 -2.196 0.936 -2.188C0.944 -2.16 1.028 -1.94 1.028 -1.712C1.028 -1.664 1.024 -1.62 1.016 -1.572C1 -1.48 0.976 -1.408 0.944 -1.34C0.98 -1.236 1.024 -1.072 1.024 -0.916C1.024 -0.876 1.024 -0.84 1.016 -0.804C1 -0.712 0.976 -0.636 0.936 -0.564C0.972 -0.464 1.024 -0.288 1.024 -0.12C1.024 -0.084 1.02 -0.048 1.016 -0.012C1 0.072 0.98 0.14 0.948 0.208C0.984 0.308 1.024 0.464 1.024 0.616C1.024 0.656 1.024 0.696 1.016 0.732C0.972 0.976 0.88 1.084 0.612 1.376C0.412 1.592 0.196 1.656 0.128 2.056C0.124 2.092 0.096 2.132 0.06 2.132C0.028 2.132 0 2.112 0 2.084L0 -1.692L0.02 -1.692C0.252 -1.7 0.516 -1.708 0.772 -2.228C0.86 -2.404 0.896 -2.584 0.896 -2.776C0.896 -2.888 0.884 -3 0.864 -3.116C0.864 -3.128 0.86 -3.136 0.86 -3.144C0.86 -3.192 0.884 -3.228 0.912 -3.24C0.92 -3.244 0.928 -3.248 0.936 -3.248C0.96 -3.248 0.988 -3.228 1.016 -3.184C1.028 -3.16 1.044 -2.976 1.044 -2.804C1.044 -2.764 1.04 -2.728 1.04 -2.692M0.832 0.812C0.876 0.732 0.892 0.672 0.892 0.62C0.892 0.588 0.884 0.564 0.88 0.536C0.872 0.5 0.856 0.44 0.836 0.376C0.78 0.448 0.708 0.528 0.612 0.632C0.42 0.844 0.22 0.908 0.152 1.28C0.372 1.28 0.612 1.184 0.832 0.812M0.832 0.068C0.876 -0.012 0.892 -0.072 0.892 -0.124C0.892 -0.156 0.884 -0.18 0.88 -0.208L0.828 -0.404C0.772 -0.336 0.704 -0.26 0.612 -0.16C0.412 0.056 0.224 0.12 0.156 0.52C0.156 0.524 0.156 0.532 0.152 0.536C0.38 0.536 0.612 0.436 0.832 0.068M0.832 -0.724C0.876 -0.804 0.892 -0.864 0.892 -0.916C0.892 -0.948 0.884 -0.972 0.88 -1C0.872 -1.04 0.852 -1.108 0.832 -1.176C0.776 -1.104 0.704 -1.028 0.612 -0.928C0.416 -0.712 0.22 -0.644 0.156 -0.256C0.376 -0.256 0.612 -0.352 0.832 -0.724M0.876 -1.824C0.868 -1.856 0.868 -1.888 0.856 -1.916C0.852 -1.928 0.832 -1.94 0.812 -1.94C0.8 -1.94 0.788 -1.936 0.784 -1.924C0.724 -1.836 0.668 -1.768 0.6 -1.688L0.58 -1.668C0.408 -1.464 0.232 -1.38 0.152 -1.072C0.148 -1.044 0.172 -1.02 0.204 -1.02C0.456 -1.02 0.66 -1.224 0.784 -1.408C0.848 -1.504 0.884 -1.612 0.884 -1.728C0.884 -1.76 0.88 -1.792 0.876 -1.824", "anchors": { "stemUpNW": [0, 1.9] } },
    "flag128thDown": { "name": "flag128thDown", "codepoint": 57929, "advanceWidth": 1.1, "bBox": { "xMin": 0, "yMin": -2.32, "xMax": 1.092, "yMax": 3.248 }, "path": "M1.092 2.704C1.092 2.904 1.024 3.156 1.008 3.184C0.98 3.232 0.952 3.248 0.924 3.248C0.916 3.248 0.908 3.248 0.9 3.244C0.872 3.232 0.844 3.192 0.844 3.14C0.844 3.132 0.848 3.124 0.848 3.112C0.88 2.932 0.928 2.808 0.928 2.672C0.928 2.56 0.896 2.444 0.804 2.28C0.5 1.736 0.244 1.728 0 1.72L0 -2.268C0 -2.3 0.02 -2.32 0.056 -2.32C0.092 -2.32 0.128 -2.276 0.132 -2.24C0.2 -1.824 0.428 -1.76 0.636 -1.532C0.916 -1.228 1.012 -1.116 1.056 -0.86C1.064 -0.82 1.068 -0.78 1.068 -0.74C1.068 -0.572 1.016 -0.396 0.976 -0.292C1.016 -0.216 1.04 -0.14 1.056 -0.044C1.064 -0.004 1.068 0.036 1.068 0.076C1.068 0.244 1.016 0.42 0.976 0.524C1.016 0.6 1.04 0.676 1.056 0.772C1.064 0.808 1.064 0.848 1.064 0.888C1.064 1.06 1.012 1.236 0.976 1.344C1.016 1.416 1.04 1.496 1.056 1.592C1.064 1.644 1.068 1.696 1.068 1.748C1.068 1.956 1.004 2.128 0.988 2.168C0.988 2.18 0.976 2.192 0.976 2.204C0.976 2.212 0.98 2.22 0.988 2.232L1.004 2.26C1.056 2.36 1.076 2.404 1.092 2.66M0.156 1.072C0.24 1.392 0.424 1.48 0.604 1.692C0.684 1.784 0.748 1.86 0.812 1.96C0.82 1.972 0.832 1.976 0.844 1.976C0.864 1.976 0.888 1.964 0.892 1.952C0.904 1.924 0.904 1.892 0.912 1.86C0.916 1.828 0.92 1.792 0.92 1.76C0.92 1.64 0.88 1.524 0.812 1.424C0.688 1.232 0.476 1.02 0.228 1.02L0.208 1.02C0.172 1.02 0.156 1.052 0.156 1.072M0.916 0.972C0.92 0.944 0.928 0.92 0.928 0.888C0.928 0.836 0.912 0.772 0.864 0.688C0.636 0.304 0.392 0.2 0.164 0.2C0.156 0.204 0.156 0.208 0.156 0.212C0.224 0.628 0.428 0.692 0.636 0.92C0.732 1.024 0.804 1.104 0.86 1.176C0.884 1.1 0.904 1.016 0.916 0.972M0.916 0.156C0.92 0.128 0.928 0.104 0.928 0.072C0.928 0.02 0.912 -0.044 0.864 -0.128C0.636 -0.512 0.38 -0.616 0.156 -0.616C0.208 -0.24 0.404 -0.152 0.636 0.1C0.732 0.204 0.804 0.284 0.864 0.356M0.916 -0.66C0.92 -0.688 0.928 -0.712 0.928 -0.744C0.928 -0.796 0.912 -0.86 0.864 -0.944C0.636 -1.328 0.38 -1.432 0.156 -1.432C0.208 -1.056 0.404 -0.968 0.636 -0.716C0.732 -0.612 0.804 -0.532 0.864 -0.46", "anchors": { "stemDownSW": [0, -2.076] } },
    "timeSig0": { "name": "timeSig0", "codepoint": 57472, "advanceWidth": 1.88, "bBox": { "xMin": 0.08, "yMin": -1, "xMax": 1.8, "yMax": 1.004 }, "path": "M1.8 0C1.8 0.556 1.416 1.004 0.94 1.004C0.464 1.004 0.08 0.556 0.08 0C0.08 -0.552 0.464 -1 0.94 -1C1.416 -1 1.8 -0.552 1.8 0M0.94 0.88C1.104 0.88 1.24 0.5 1.24 0.028C1.24 -0.44 1.104 -0.82 0.94 -0.82C0.772 -0.82 0.64 -0.44 0.64 0.028C0.64 0.5 0.772 0.88 0.94 0.88" },
    "timeSig1": { "name": "timeSig1", "codepoint": 57473, "advanceWidth": 1.336, "bBox": { "xMin": 0.08, "yMin": -1, "xMax": 1.256, "yMax": 1.004 }, "path": "M0.096 0.052C0.096 0.052 0.08 0.028 0.08 0C0.08 -0.02 0.092 -0.044 0.124 -0.056C0.14 -0.06 0.156 -0.064 0.16 -0.064C0.2 -0.064 0.216 -0.028 0.216 -0.028C0.216 -0.028 0.388 0.248 0.432 0.324C0.448 0.352 0.464 0.364 0.472 0.364C0.488 0.364 0.496 0.332 0.496 0.308L0.496 -0.724C0.496 -0.816 0.404 -0.876 0.32 -0.876C0.292 -0.876 0.252 -0.888 0.252 -0.936C0.252 -0.98 0.288 -1 0.34 -1L1.192 -1C1.256 -1 1.256 -0.936 1.256 -0.936C1.256 -0.936 1.256 -0.876 1.196 -0.876C1.14 -0.876 1.068 -0.804 1.068 -0.736L1.068 0.912C1.068 0.976 1.044 1 0.988 1.004C0.932 1.004 0.832 0.988 0.78 0.988C0.704 0.988 0.632 0.992 0.572 1C0.564 1 0.556 1.004 0.552 1.004C0.512 1.004 0.496 0.964 0.48 0.928" },
    "timeSig2": { "name": "timeSig2", "codepoint": 57474, "advanceWidth": 1.784, "bBox": { "xMin": 0.08, "yMin": -1.028, "xMax": 1.704, "yMax": 1.016 }, "path": "M1.684 -0.364C1.684 -0.316 1.664 -0.308 1.636 -0.308C1.604 -0.308 1.592 -0.324 1.584 -0.348C1.584 -0.352 1.58 -0.356 1.58 -0.36C1.54 -0.456 1.508 -0.532 1.424 -0.532C1.404 -0.532 1.384 -0.528 1.356 -0.52C1.304 -0.5 1.276 -0.496 1.236 -0.476C1.156 -0.444 0.968 -0.38 0.804 -0.38C0.752 -0.38 0.7 -0.388 0.656 -0.404C0.744 -0.26 1.084 -0.14 1.172 -0.116C1.232 -0.1 1.4 -0.068 1.532 0.04C1.628 0.116 1.704 0.232 1.704 0.408C1.704 0.596 1.624 0.732 1.52 0.82C1.316 0.992 1.004 1.016 0.916 1.016C0.808 1.016 0.672 1.012 0.568 0.988C0.428 0.96 0.288 0.876 0.192 0.764C0.124 0.68 0.08 0.58 0.08 0.472C0.08 0.416 0.092 0.36 0.116 0.3C0.176 0.176 0.3 0.08 0.444 0.08C0.688 0.08 0.724 0.332 0.724 0.432C0.724 0.672 0.448 0.684 0.448 0.764C0.456 0.82 0.528 0.916 0.764 0.916C1.12 0.916 1.124 0.648 1.124 0.532C1.124 0.38 1.076 0.24 0.988 0.124C0.844 -0.068 0.732 -0.164 0.536 -0.284C0.316 -0.424 0.16 -0.62 0.092 -0.872C0.092 -0.88 0.088 -0.888 0.088 -0.896C0.088 -0.94 0.116 -0.992 0.16 -1.02C0.172 -1.028 0.184 -1.028 0.192 -1.028C0.28 -1.028 0.328 -0.784 0.564 -0.784C0.724 -0.784 0.784 -1 1.14 -1C1.312 -1 1.62 -0.984 1.684 -0.364" },
    "timeSig3": { "name": "timeSig3", "codepoint": 57475, "advanceWidth": 1.684, "bBox": { "xMin": 0.08, "yMin": -1.004, "xMax": 1.604, "yMax": 0.996 }, "path": "M0.852 0.992C0.832 0.992 0.812 0.996 0.792 0.996C0.448 0.996 0.104 0.768 0.104 0.556C0.104 0.424 0.18 0.248 0.428 0.232L0.448 0.232C0.624 0.232 0.712 0.36 0.712 0.492L0.712 0.524C0.7 0.672 0.6 0.68 0.58 0.688C0.56 0.696 0.5 0.688 0.5 0.744L0.5 0.76C0.508 0.828 0.632 0.86 0.668 0.86C1.008 0.86 1.04 0.648 1.04 0.552L1.04 0.524C1.04 0.228 0.804 0.112 0.552 0.1C0.512 0.096 0.456 0.076 0.456 0.032C0.456 -0.016 0.524 -0.016 0.556 -0.016C1.016 -0.016 1.052 -0.328 1.052 -0.38C1.052 -0.804 0.836 -0.852 0.748 -0.852C0.732 -0.852 0.716 -0.848 0.712 -0.848C0.68 -0.844 0.604 -0.844 0.6 -0.784L0.6 -0.764C0.6 -0.676 0.688 -0.616 0.692 -0.5C0.692 -0.46 0.688 -0.416 0.672 -0.376C0.628 -0.276 0.512 -0.212 0.404 -0.212C0.388 -0.212 0.376 -0.212 0.36 -0.216C0.292 -0.228 0.216 -0.268 0.168 -0.32C0.1 -0.38 0.08 -0.476 0.08 -0.564C0.088 -0.876 0.372 -0.996 0.764 -1.004L0.8 -1.004C1.196 -1.004 1.604 -0.8 1.604 -0.448L1.604 -0.42C1.6 -0.364 1.592 -0.308 1.568 -0.256C1.552 -0.216 1.524 -0.176 1.492 -0.14C1.468 -0.108 1.436 -0.08 1.396 -0.056L1.312 -0.008L1.18 0.028C1.16 0.032 1.148 0.032 1.14 0.048C1.136 0.056 1.136 0.06 1.136 0.068C1.136 0.084 1.14 0.1 1.152 0.104C1.196 0.116 1.24 0.12 1.276 0.14C1.336 0.168 1.388 0.196 1.432 0.248C1.496 0.32 1.52 0.412 1.52 0.504C1.52 0.872 1.02 0.98 0.852 0.992" },
    "timeSig4": { "name": "timeSig4", "codepoint": 57476, "advanceWidth": 1.88, "bBox": { "xMin": 0.08, "yMin": -1, "xMax": 1.8, "yMax": 1.004 }, "path": "M1.448 -0.296L1.448 0.56C1.448 0.592 1.444 0.628 1.4 0.628C1.364 0.628 1.344 0.62 1.32 0.592L0.94 0.132C0.924 0.112 0.904 0.088 0.904 0.04L0.904 -0.296L0.364 -0.296C0.684 -0.024 1.324 0.884 1.336 0.928C1.336 0.936 1.34 0.94 1.34 0.948C1.34 0.98 1.312 1.004 1.28 1.004C1.244 1.004 1.08 0.996 1.008 0.996C0.936 0.996 0.756 1.004 0.724 1.004C0.688 1.004 0.632 0.992 0.632 0.928C0.632 0.432 0.24 -0.124 0.12 -0.292L0.096 -0.324C0.096 -0.328 0.092 -0.332 0.092 -0.336C0.084 -0.352 0.08 -0.368 0.08 -0.38C0.08 -0.42 0.112 -0.448 0.16 -0.448L0.904 -0.448L0.904 -0.7C0.904 -0.808 0.816 -0.84 0.744 -0.84C0.68 -0.84 0.652 -0.876 0.652 -0.916C0.652 -0.956 0.668 -1 0.728 -1L1.58 -1C1.62 -1 1.66 -0.972 1.66 -0.916C1.66 -0.86 1.612 -0.836 1.572 -0.836C1.532 -0.836 1.448 -0.812 1.448 -0.684L1.448 -0.448L1.74 -0.448C1.78 -0.448 1.8 -0.42 1.8 -0.372C1.8 -0.324 1.784 -0.296 1.74 -0.296" },
    "timeSig5": { "name": "timeSig5", "codepoint": 57477, "advanceWidth": 1.612, "bBox": { "xMin": 0.08, "yMin": -1.004, "xMax": 1.532, "yMax": 0.984 }, "path": "M0.304 0.236C0.304 0.236 0.32 0.46 0.324 0.496C0.328 0.528 0.348 0.548 0.384 0.548L0.4 0.548C0.44 0.54 0.628 0.512 0.792 0.512C1.348 0.512 1.368 0.832 1.368 0.896C1.368 0.948 1.356 0.98 1.312 0.98C1.26 0.98 0.948 0.944 0.82 0.944C0.692 0.944 0.348 0.976 0.28 0.984C0.208 0.984 0.188 0.948 0.184 0.916L0.14 0.028L0.14 0.02C0.14 -0.032 0.18 -0.04 0.22 -0.04C0.26 -0.04 0.264 -0.004 0.308 0.04C0.348 0.08 0.444 0.172 0.58 0.172C0.716 0.172 0.992 0.096 0.992 -0.348C0.992 -0.788 0.756 -0.844 0.652 -0.844C0.62 -0.844 0.588 -0.844 0.56 -0.832C0.54 -0.82 0.516 -0.804 0.512 -0.776C0.512 -0.748 0.54 -0.732 0.56 -0.72C0.652 -0.664 0.712 -0.564 0.712 -0.452C0.712 -0.276 0.572 -0.14 0.4 -0.14C0.184 -0.14 0.096 -0.296 0.084 -0.436C0.08 -0.46 0.08 -0.484 0.08 -0.508C0.08 -0.84 0.296 -1.004 0.788 -1.004C1.268 -1.004 1.532 -0.708 1.532 -0.348C1.532 0.016 1.236 0.312 0.872 0.312C0.64 0.312 0.468 0.272 0.34 0.196C0.332 0.192 0.324 0.192 0.32 0.192C0.304 0.192 0.304 0.208 0.304 0.22" },
    "timeSig6": { "name": "timeSig6", "codepoint": 57478, "advanceWidth": 1.736, "bBox": { "xMin": 0.08, "yMin": -0.996, "xMax": 1.656, "yMax": 1.004 }, "path": "M1.04 0.4C1.088 0.352 1.156 0.332 1.22 0.332C1.252 0.332 1.288 0.34 1.32 0.348C1.444 0.38 1.54 0.508 1.54 0.636C1.54 0.652 1.54 0.664 1.536 0.68C1.516 0.812 1.404 0.908 1.284 0.952C1.188 0.992 1.072 1.004 0.968 1.004C0.664 1 0.38 0.852 0.236 0.58C0.148 0.412 0.08 0.2 0.08 0.012L0.08 -0.004C0.084 -0.188 0.116 -0.396 0.204 -0.556C0.288 -0.708 0.424 -0.872 0.58 -0.94C0.68 -0.984 0.8 -0.996 0.9 -0.996C1.08 -0.996 1.28 -0.968 1.424 -0.852C1.564 -0.74 1.656 -0.56 1.656 -0.38C1.656 -0.156 1.536 -0.02 1.408 0.076C1.3 0.156 1.176 0.2 1.052 0.2C0.924 0.2 0.792 0.152 0.688 0.06C0.68 0.052 0.672 0.052 0.664 0.052C0.64 0.052 0.628 0.084 0.628 0.148C0.64 0.888 0.876 0.908 0.96 0.908C1.04 0.908 1.092 0.888 1.092 0.848C1.092 0.792 1.016 0.744 0.992 0.696C0.972 0.66 0.964 0.62 0.964 0.58C0.964 0.52 0.984 0.46 1.024 0.416C1.028 0.408 1.036 0.404 1.04 0.4M0.888 0.008C1.016 0.008 1.124 -0.192 1.124 -0.44C1.124 -0.688 1.016 -0.888 0.888 -0.888C0.76 -0.888 0.656 -0.688 0.656 -0.44C0.656 -0.192 0.76 0.008 0.888 0.008" },
    "timeSig7": { "name": "timeSig7", "codepoint": 57479, "advanceWidth": 1.764, "bBox": { "xMin": 0.08, "yMin": -1, "xMax": 1.684, "yMax": 0.996 }, "path": "M1.684 0.816C1.684 0.924 1.684 0.976 1.616 0.976C1.612 0.976 1.548 0.96 1.532 0.932C1.504 0.884 1.448 0.656 1.348 0.656C1.248 0.656 1.06 0.996 0.728 0.996C0.496 0.996 0.436 0.904 0.38 0.852C0.324 0.8 0.3 0.784 0.272 0.78C0.24 0.78 0.188 0.836 0.168 0.876C0.16 0.892 0.14 0.904 0.12 0.904C0.1 0.904 0.08 0.892 0.08 0.856L0.08 0.196C0.08 0.196 0.084 0.132 0.124 0.132C0.156 0.132 0.168 0.168 0.184 0.212C0.224 0.312 0.276 0.544 0.456 0.544C0.616 0.544 0.808 0.244 1.04 0.244C1.152 0.244 1.208 0.304 1.24 0.328C1.252 0.336 1.268 0.344 1.276 0.344C1.292 0.344 1.3 0.332 1.304 0.308C1.304 0.196 0.996 -0.028 0.756 -0.312C0.604 -0.488 0.48 -0.72 0.48 -0.876C0.48 -0.96 0.48 -1 0.556 -1C0.628 -1 0.716 -0.964 0.816 -0.964C0.916 -0.964 1.104 -1 1.144 -1C1.184 -1 1.208 -0.968 1.208 -0.852C1.208 -0.184 1.684 0.388 1.684 0.8" },
    "timeSig8": { "name": "timeSig8", "codepoint": 57480, "advanceWidth": 1.744, "bBox": { "xMin": 0.08, "yMin": -1.036, "xMax": 1.664, "yMax": 1.036 }, "path": "M1.336 0.144C1.48 0.236 1.576 0.368 1.576 0.568C1.576 0.976 0.988 1.036 0.88 1.036C0.416 1.036 0.1 0.824 0.1 0.488C0.1 0.212 0.256 0.064 0.448 -0.044C0.24 -0.144 0.08 -0.276 0.08 -0.528C0.08 -0.876 0.44 -1.036 0.836 -1.036C1.236 -1.036 1.664 -0.864 1.664 -0.324C1.664 -0.084 1.524 0.048 1.336 0.144M1.128 0.236C0.808 0.348 0.468 0.416 0.468 0.668C0.468 0.836 0.696 0.92 0.872 0.92C1 0.92 1.34 0.856 1.34 0.576C1.34 0.416 1.26 0.312 1.128 0.236M0.82 -0.904C0.552 -0.904 0.308 -0.768 0.308 -0.508C0.308 -0.348 0.448 -0.2 0.624 -0.132C0.916 -0.26 1.212 -0.344 1.212 -0.608C1.212 -0.768 1.088 -0.904 0.82 -0.904" },
    "timeSig9": { "name": "timeSig9", "codepoint": 57481, "advanceWidth": 1.736, "bBox": { "xMin": 0.08, "yMin": -0.996, "xMax": 1.656, "yMax": 1.004 }, "path": "M0.696 -0.392C0.648 -0.344 0.58 -0.324 0.516 -0.324C0.484 -0.324 0.448 -0.332 0.416 -0.34C0.292 -0.372 0.196 -0.5 0.196 -0.628C0.196 -0.644 0.196 -0.656 0.2 -0.672C0.22 -0.804 0.332 -0.9 0.452 -0.944C0.548 -0.984 0.664 -0.996 0.768 -0.996C1.072 -0.992 1.356 -0.844 1.5 -0.572C1.588 -0.404 1.656 -0.192 1.656 -0.004L1.656 0.012C1.652 0.196 1.62 0.404 1.532 0.564C1.448 0.716 1.312 0.88 1.156 0.948C1.056 0.992 0.936 1.004 0.836 1.004C0.656 1.004 0.456 0.976 0.312 0.86C0.172 0.748 0.08 0.568 0.08 0.388C0.08 0.164 0.2 0.028 0.328 -0.068C0.436 -0.148 0.56 -0.192 0.684 -0.192C0.812 -0.192 0.944 -0.144 1.048 -0.052C1.056 -0.044 1.064 -0.044 1.072 -0.044C1.096 -0.044 1.108 -0.076 1.108 -0.14C1.096 -0.88 0.86 -0.9 0.776 -0.9C0.696 -0.9 0.644 -0.88 0.644 -0.84C0.644 -0.784 0.72 -0.736 0.744 -0.688C0.764 -0.652 0.772 -0.612 0.772 -0.572C0.772 -0.512 0.752 -0.452 0.712 -0.408C0.708 -0.4 0.7 -0.396 0.696 -0.392M0.848 0C0.72 0 0.612 0.2 0.612 0.448C0.612 0.696 0.72 0.896 0.848 0.896C0.976 0.896 1.08 0.696 1.08 0.448C1.08 0.2 0.976 0 0.848 0" },
    "timeSigCommon": { "name": "timeSigCommon", "codepoint": 57482, "advanceWidth": 1.696, "bBox": { "xMin": 0.02, "yMin": -0.996, "xMax": 1.696, "yMax": 1.004 }, "path": "M0.932 1.004C0.812 1.004 0.672 0.972 0.564 0.924C0.208 0.768 0.02 0.34 0.02 -0.04C0.02 -0.076 0.02 -0.112 0.024 -0.148C0.044 -0.364 0.148 -0.568 0.28 -0.728C0.432 -0.912 0.652 -0.996 0.892 -0.996C1.592 -0.996 1.696 -0.36 1.696 -0.244C1.696 -0.156 1.652 -0.156 1.636 -0.156C1.604 -0.156 1.576 -0.16 1.576 -0.228C1.576 -0.744 1.136 -0.864 1.008 -0.864C0.684 -0.864 0.512 -0.548 0.512 0.112C0.512 0.772 0.816 0.908 1.032 0.908C1.24 0.908 1.324 0.812 1.324 0.772C1.324 0.736 1.312 0.684 1.252 0.684C1.092 0.684 1 0.512 1 0.388C1 0.16 1.196 0.088 1.308 0.088C1.308 0.088 1.612 0.1 1.612 0.432C1.612 0.956 1.008 1.004 0.932 1.004" },
    "timeSigCutCommon": { "name": "timeSigCutCommon", "codepoint": 57483, "advanceWidth": 1.668, "bBox": { "xMin": 0, "yMin": -1.436, "xMax": 1.672, "yMax": 1.444 }, "path": "M1.592 -0.16C1.576 -0.16 1.552 -0.168 1.552 -0.228C1.552 -0.74 1.112 -0.86 0.984 -0.86C0.944 -0.86 0.912 -0.856 0.88 -0.848C0.864 -0.844 0.84 -0.82 0.84 -0.788L0.84 0.796C0.84 0.824 0.912 0.892 0.94 0.896C0.964 0.9 0.988 0.9 1.008 0.9C1.212 0.9 1.3 0.804 1.3 0.764C1.3 0.732 1.288 0.676 1.228 0.676C1.068 0.676 0.976 0.504 0.976 0.38C0.976 0.156 1.172 0.084 1.284 0.084C1.284 0.084 1.588 0.096 1.588 0.428C1.588 0.948 0.984 0.996 0.908 0.996C0.9 0.996 0.912 0.992 0.884 0.992C0.86 0.996 0.84 1.064 0.84 1.084L0.84 1.376C0.84 1.408 0.812 1.444 0.768 1.444C0.736 1.444 0.7 1.408 0.7 1.376L0.7 1.024C0.7 0.996 0.66 0.96 0.652 0.96L0.544 0.92C0.184 0.764 0 0.34 0 -0.04C0 -0.076 0 -0.116 0.004 -0.152C0.024 -0.364 0.124 -0.564 0.264 -0.728C0.36 -0.844 0.484 -0.924 0.624 -0.96C0.652 -0.972 0.7 -1.024 0.7 -1.06L0.7 -1.368C0.7 -1.404 0.736 -1.436 0.768 -1.436C0.812 -1.436 0.84 -1.404 0.84 -1.368L0.84 -1.052C0.84 -1.028 0.856 -1.008 0.884 -0.996C1.564 -0.984 1.672 -0.36 1.672 -0.236C1.668 -0.16 1.628 -0.16 1.608 -0.16M0.7 -0.652C0.7 -0.688 0.688 -0.7 0.676 -0.7C0.668 -0.7 0.66 -0.696 0.656 -0.688C0.548 -0.536 0.492 -0.268 0.492 0.104C0.492 0.408 0.556 0.596 0.644 0.72C0.648 0.728 0.652 0.728 0.656 0.728C0.676 0.728 0.7 0.696 0.7 0.664" },
    "timeSigPlus": { "name": "timeSigPlus", "codepoint": 57484, "advanceWidth": 2, "bBox": { "xMin": -4e-3, "yMin": -1, "xMax": 1.996, "yMax": 1 }, "path": "M1.2 0.148C1.168 0.148 1.148 0.18 1.148 0.22L1.148 0.944C1.148 0.972 1.124 1 1.088 1L0.904 1C0.868 1 0.848 0.972 0.848 0.944L0.848 0.22C0.848 0.184 0.812 0.148 0.788 0.148L0.052 0.148C0.024 0.148 -0.004 0.128 -0.004 0.092L-0.004 -0.092C-0.004 -0.128 0.024 -0.152 0.052 -0.152L0.788 -0.152C0.828 -0.152 0.848 -0.188 0.848 -0.208L0.848 -0.944C0.848 -0.972 0.868 -1 0.904 -1L1.088 -1C1.124 -1 1.148 -0.972 1.148 -0.944L1.148 -0.216C1.148 -0.176 1.176 -0.152 1.204 -0.152L1.94 -0.152C1.968 -0.152 1.996 -0.128 1.996 -0.092L1.996 0.092C1.996 0.128 1.968 0.148 1.94 0.148" },
    "timeSigMinus": { "name": "timeSigMinus", "codepoint": 57488, "advanceWidth": 1.792, "bBox": { "xMin": 0, "yMin": -0.14, "xMax": 1.792, "yMax": 0.16 }, "path": "M1.792 0.108C1.792 0.136 1.76 0.16 1.72 0.16L0.076 0.16C0.032 0.16 0 0.136 0 0.108L0 -0.088C0 -0.116 0.032 -0.14 0.076 -0.14L1.72 -0.14C1.76 -0.14 1.792 -0.116 1.792 -0.088" },
    "timeSigParensLeft": { "name": "timeSigParensLeft", "codepoint": 57492, "advanceWidth": 0.736, "bBox": { "xMin": 0, "yMin": -1.956, "xMax": 0.736, "yMax": 1.964 }, "path": "M0.736 -1.828C0.736 -1.808 0.728 -1.788 0.72 -1.78C0.432 -1.38 0.272 -0.864 0.272 0.004C0.272 0.876 0.424 1.396 0.724 1.788C0.736 1.808 0.736 1.848 0.736 1.848L0.736 1.932C0.736 1.952 0.732 1.964 0.724 1.964C0.72 1.964 0.704 1.948 0.704 1.948C0.216 1.476 0 0.804 0 0.004C0 -0.784 0.216 -1.472 0.716 -1.952C0.72 -1.956 0.724 -1.956 0.728 -1.956C0.732 -1.956 0.736 -1.94 0.736 -1.932" },
    "timeSigParensRight": { "name": "timeSigParensRight", "codepoint": 57493, "advanceWidth": 0.736, "bBox": { "xMin": 0, "yMin": -1.956, "xMax": 0.736, "yMax": 1.964 }, "path": "M0 -1.828L0 -1.932C0 -1.94 0.004 -1.956 0.008 -1.956C0.012 -1.956 0.016 -1.956 0.02 -1.952C0.52 -1.472 0.736 -0.784 0.736 0.004C0.736 0.804 0.52 1.476 0.032 1.948C0.032 1.948 0.016 1.964 0.012 1.964C0.004 1.964 0 1.952 0 1.932L0 1.848C0 1.848 0 1.808 0.012 1.788C0.312 1.396 0.464 0.876 0.464 0.004C0.464 -0.864 0.304 -1.38 0.016 -1.78C0.008 -1.788 0 -1.808 0 -1.828" },
    "augmentationDot": { "name": "augmentationDot", "codepoint": 57831, "advanceWidth": 0.4, "bBox": { "xMin": 0, "yMin": -0.2, "xMax": 0.4, "yMax": 0.2 }, "path": "M0.4 0C0.4 0.112 0.312 0.2 0.2 0.2C0.088 0.2 0 0.112 0 0C0 -0.112 0.088 -0.2 0.2 -0.2C0.312 -0.2 0.4 -0.112 0.4 0" },
    "articStaccatoAbove": { "name": "articStaccatoAbove", "codepoint": 58530, "advanceWidth": 0.336, "bBox": { "xMin": 0, "yMin": 0, "xMax": 0.336, "yMax": 0.336 }, "path": "M0.336 0.168C0.336 0.26 0.26 0.336 0.168 0.336C0.076 0.336 0 0.26 0 0.168C0 0.076 0.076 0 0.168 0C0.26 0 0.336 0.076 0.336 0.168" },
    "articStaccatoBelow": { "name": "articStaccatoBelow", "codepoint": 58531, "advanceWidth": 0.336, "bBox": { "xMin": 0, "yMin": -0.336, "xMax": 0.336, "yMax": 0 }, "path": "M0.336 -0.168C0.336 -0.076 0.26 0 0.168 0C0.076 0 0 -0.076 0 -0.168C0 -0.26 0.076 -0.336 0.168 -0.336C0.26 -0.336 0.336 -0.26 0.336 -0.168" },
    "articAccentAbove": { "name": "articAccentAbove", "codepoint": 58528, "advanceWidth": 1.356, "bBox": { "xMin": 0, "yMin": 4e-3, "xMax": 1.356, "yMax": 0.98 }, "path": "M1.304 0.42C1.356 0.432 1.356 0.46 1.356 0.492C1.356 0.524 1.356 0.548 1.304 0.564L0.104 0.972C0.088 0.976 0.072 0.98 0.068 0.98C0.032 0.98 0.02 0.956 0.008 0.924C0.004 0.908 0 0.896 0 0.884C0 0.864 0.012 0.844 0.056 0.828C0.056 0.828 0.92 0.536 0.96 0.52C0.98 0.516 0.988 0.504 0.988 0.492C0.988 0.48 0.98 0.472 0.956 0.464C0.912 0.452 0.056 0.16 0.056 0.16C0.012 0.14 0 0.12 0 0.1C0 0.088 0.004 0.076 0.008 0.064C0.02 0.036 0.036 0.004 0.064 0.004C0.068 0.004 0.076 0.004 0.08 0.008" },
    "articAccentBelow": { "name": "articAccentBelow", "codepoint": 58529, "advanceWidth": 1.356, "bBox": { "xMin": 0, "yMin": -0.976, "xMax": 1.356, "yMax": 0 }, "path": "M1.304 -0.56C1.356 -0.548 1.356 -0.52 1.356 -0.488C1.356 -0.456 1.356 -0.432 1.304 -0.416L0.104 -0.008C0.088 -0.004 0.072 0 0.068 0C0.032 0 0.02 -0.024 0.008 -0.056C0.004 -0.072 0 -0.084 0 -0.096C0 -0.116 0.012 -0.136 0.056 -0.152C0.056 -0.152 0.92 -0.444 0.96 -0.46C0.98 -0.464 0.988 -0.476 0.988 -0.488C0.988 -0.5 0.98 -0.508 0.956 -0.516C0.912 -0.528 0.056 -0.82 0.056 -0.82C0.012 -0.84 0 -0.86 0 -0.88C0 -0.892 0.004 -0.904 0.008 -0.916C0.02 -0.944 0.036 -0.976 0.064 -0.976C0.068 -0.976 0.076 -0.976 0.08 -0.972" },
    "articTenutoAbove": { "name": "articTenutoAbove", "codepoint": 58532, "advanceWidth": 1.352, "bBox": { "xMin": -4e-3, "yMin": 0, "xMax": 1.352, "yMax": 0.192 }, "path": "M1.256 0C1.348 0 1.352 0.044 1.352 0.096C1.352 0.148 1.352 0.192 1.256 0.192L0.092 0.192C-0.004 0.192 -0.004 0.148 -0.004 0.096C-0.004 0.044 -0.004 0 0.092 0" },
    "articTenutoBelow": { "name": "articTenutoBelow", "codepoint": 58533, "advanceWidth": 1.352, "bBox": { "xMin": -4e-3, "yMin": -0.192, "xMax": 1.352, "yMax": 0 }, "path": "M1.256 -0.192C1.348 -0.192 1.352 -0.148 1.352 -0.096C1.352 -0.044 1.352 0 1.256 0L0.092 0C-0.004 0 -0.004 -0.044 -0.004 -0.096C-0.004 -0.148 -0.004 -0.192 0.092 -0.192" },
    "articMarcatoAbove": { "name": "articMarcatoAbove", "codepoint": 58540, "advanceWidth": 0.944, "bBox": { "xMin": -4e-3, "yMin": -4e-3, "xMax": 0.94, "yMax": 1.012 }, "path": "M0.504 0.988C0.492 1.004 0.48 1.012 0.464 1.012C0.436 1.012 0.424 0.988 0.424 0.988L0 0.064C-0.004 0.056 -0.004 0.052 -0.004 0.044C-0.004 0.024 0.004 0.004 0.024 0C0.028 -0.004 0.04 -0.004 0.044 -0.004C0.06 -0.004 0.08 0.004 0.088 0.024C0.088 0.024 0.304 0.5 0.312 0.516C0.316 0.524 0.32 0.528 0.328 0.528C0.336 0.528 0.344 0.524 0.352 0.516C0.356 0.5 0.58 0.024 0.58 0.024C0.592 0.008 0.608 0 0.624 0L0.896 0C0.924 0.004 0.94 0.02 0.94 0.044C0.94 0.052 0.94 0.06 0.936 0.064" },
    "articMarcatoBelow": { "name": "articMarcatoBelow", "codepoint": 58541, "advanceWidth": 0.944, "bBox": { "xMin": -4e-3, "yMin": -1.016, "xMax": 0.94, "yMax": 0 }, "path": "M0.432 -0.992C0.444 -1.008 0.456 -1.016 0.472 -1.016C0.5 -1.016 0.512 -0.992 0.512 -0.992L0.936 -0.068C0.94 -0.06 0.94 -0.056 0.94 -0.048C0.94 -0.028 0.932 -0.008 0.912 -0.004C0.908 0 0.896 0 0.892 0C0.876 0 0.856 -0.008 0.848 -0.028C0.848 -0.028 0.632 -0.504 0.624 -0.52C0.62 -0.528 0.616 -0.532 0.608 -0.532C0.6 -0.532 0.592 -0.528 0.584 -0.52C0.58 -0.504 0.356 -0.028 0.356 -0.028C0.344 -0.012 0.328 -0.004 0.312 -0.004L0.04 -0.004C0.012 -0.008 -0.004 -0.024 -0.004 -0.048C-0.004 -0.056 -0.004 -0.064 0 -0.068" },
    "articStaccatissimoAbove": { "name": "articStaccatissimoAbove", "codepoint": 58534, "advanceWidth": 0.408, "bBox": { "xMin": 4e-3, "yMin": -8e-3, "xMax": 0.4, "yMax": 1.172 }, "path": "M0.2 1.172C0.096 1.172 0.008 1.136 0.004 1.084C0.004 1.024 0.108 -0.008 0.2 -0.008C0.3 -0.008 0.4 0.988 0.4 1.08C0.4 1.14 0.308 1.172 0.2 1.172" },
    "articStaccatissimoBelow": { "name": "articStaccatissimoBelow", "codepoint": 58535, "advanceWidth": 0.408, "bBox": { "xMin": 4e-3, "yMin": -1.18, "xMax": 0.4, "yMax": 0 }, "path": "M0.2 -1.18C0.308 -1.18 0.4 -1.148 0.4 -1.088C0.4 -0.996 0.3 0 0.2 0C0.108 0 0.004 -1.032 0.004 -1.092C0.008 -1.144 0.096 -1.18 0.2 -1.18" },
    "articAccentStaccatoAbove": { "name": "articAccentStaccatoAbove", "codepoint": 58544, "advanceWidth": 1.36, "bBox": { "xMin": 0, "yMin": 0, "xMax": 1.356, "yMax": 1.68 }, "path": "M1.304 1.12C1.356 1.132 1.356 1.16 1.356 1.192C1.356 1.224 1.356 1.248 1.304 1.264L0.104 1.672C0.088 1.676 0.072 1.68 0.068 1.68C0.032 1.68 0.02 1.656 0.008 1.624C0.004 1.608 0 1.596 0 1.584C0 1.564 0.012 1.544 0.056 1.528C0.056 1.528 0.92 1.236 0.96 1.22C0.98 1.216 0.988 1.204 0.988 1.192C0.988 1.18 0.98 1.172 0.956 1.164C0.912 1.152 0.056 0.86 0.056 0.86C0.012 0.84 0 0.82 0 0.8C0 0.788 0.004 0.776 0.008 0.764C0.02 0.736 0.036 0.704 0.064 0.704C0.068 0.704 0.076 0.704 0.08 0.708M0.852 0.168C0.852 0.26 0.776 0.336 0.684 0.336C0.592 0.336 0.516 0.26 0.516 0.168C0.516 0.076 0.592 0 0.684 0C0.776 0 0.852 0.076 0.852 0.168" },
    "articAccentStaccatoBelow": { "name": "articAccentStaccatoBelow", "codepoint": 58545, "advanceWidth": 1.356, "bBox": { "xMin": -4e-3, "yMin": -1.644, "xMax": 1.352, "yMax": 0 }, "path": "M0.848 -0.168C0.848 -0.076 0.772 0 0.68 0C0.588 0 0.512 -0.076 0.512 -0.168C0.512 -0.26 0.588 -0.336 0.68 -0.336C0.772 -0.336 0.848 -0.26 0.848 -0.168M1.3 -1.228C1.352 -1.216 1.352 -1.188 1.352 -1.156C1.352 -1.124 1.352 -1.1 1.3 -1.084L0.1 -0.676C0.084 -0.672 0.068 -0.668 0.064 -0.668C0.028 -0.668 0.016 -0.692 0.004 -0.724C0 -0.74 -0.004 -0.752 -0.004 -0.764C-0.004 -0.784 0.008 -0.804 0.052 -0.82C0.052 -0.82 0.916 -1.112 0.956 -1.128C0.976 -1.132 0.984 -1.144 0.984 -1.156C0.984 -1.168 0.976 -1.176 0.952 -1.184C0.908 -1.196 0.052 -1.488 0.052 -1.488C0.008 -1.508 -0.004 -1.528 -0.004 -1.548C-0.004 -1.56 0 -1.572 0.004 -1.584C0.016 -1.612 0.032 -1.644 0.06 -1.644C0.064 -1.644 0.072 -1.644 0.076 -1.64" },
    "articTenutoStaccatoAbove": { "name": "articTenutoStaccatoAbove", "codepoint": 58546, "advanceWidth": 1.356, "bBox": { "xMin": -4e-3, "yMin": 0, "xMax": 1.352, "yMax": 0.96 }, "path": "M1.256 0.768C1.348 0.768 1.352 0.812 1.352 0.864C1.352 0.916 1.352 0.96 1.256 0.96L0.092 0.96C-0.004 0.96 -0.004 0.916 -0.004 0.864C-0.004 0.812 -0.004 0.768 0.092 0.768M0.856 0.168C0.856 0.26 0.78 0.336 0.688 0.336C0.596 0.336 0.52 0.26 0.52 0.168C0.52 0.076 0.596 0 0.688 0C0.78 0 0.856 0.076 0.856 0.168" },
    "articTenutoStaccatoBelow": { "name": "articTenutoStaccatoBelow", "codepoint": 58547, "advanceWidth": 1.352, "bBox": { "xMin": -4e-3, "yMin": -0.968, "xMax": 1.352, "yMax": 0 }, "path": "M0.836 -0.168C0.836 -0.076 0.76 0 0.668 0C0.576 0 0.5 -0.076 0.5 -0.168C0.5 -0.26 0.576 -0.336 0.668 -0.336C0.76 -0.336 0.836 -0.26 0.836 -0.168M1.256 -0.968C1.348 -0.968 1.352 -0.924 1.352 -0.872C1.352 -0.82 1.352 -0.776 1.256 -0.776L0.092 -0.776C-0.004 -0.776 -0.004 -0.82 -0.004 -0.872C-0.004 -0.924 -0.004 -0.968 0.092 -0.968" },
    "articTenutoAccentAbove": { "name": "articTenutoAccentAbove", "codepoint": 58548, "advanceWidth": 1.356, "bBox": { "xMin": -4e-3, "yMin": 0, "xMax": 1.356, "yMax": 1.38 }, "path": "M1.304 0.82C1.356 0.832 1.356 0.86 1.356 0.892C1.356 0.924 1.356 0.948 1.304 0.964L0.104 1.372C0.088 1.376 0.072 1.38 0.068 1.38C0.032 1.38 0.02 1.356 0.008 1.324C0.004 1.308 0 1.296 0 1.284C0 1.264 0.012 1.244 0.056 1.228C0.056 1.228 0.92 0.936 0.96 0.92C0.98 0.916 0.988 0.904 0.988 0.892C0.988 0.88 0.98 0.872 0.956 0.864C0.912 0.852 0.056 0.56 0.056 0.56C0.012 0.54 0 0.52 0 0.5C0 0.488 0.004 0.476 0.008 0.464C0.02 0.436 0.036 0.404 0.064 0.404C0.068 0.404 0.076 0.404 0.08 0.408M1.256 0C1.348 0 1.352 0.044 1.352 0.096C1.352 0.148 1.352 0.192 1.256 0.192L0.092 0.192C-0.004 0.192 -0.004 0.148 -0.004 0.096C-0.004 0.044 -0.004 0 0.092 0" },
    "articTenutoAccentBelow": { "name": "articTenutoAccentBelow", "codepoint": 58549, "advanceWidth": 1.356, "bBox": { "xMin": -4e-3, "yMin": -1.38, "xMax": 1.356, "yMax": 0 }, "path": "M1.256 -0.192C1.348 -0.192 1.352 -0.148 1.352 -0.096C1.352 -0.044 1.352 0 1.256 0L0.092 0C-0.004 0 -0.004 -0.044 -0.004 -0.096C-0.004 -0.148 -0.004 -0.192 0.092 -0.192M1.304 -0.964C1.356 -0.952 1.356 -0.924 1.356 -0.892C1.356 -0.86 1.356 -0.836 1.304 -0.82L0.104 -0.412C0.088 -0.408 0.072 -0.404 0.068 -0.404C0.032 -0.404 0.02 -0.428 0.008 -0.46C0.004 -0.476 0 -0.488 0 -0.5C0 -0.52 0.012 -0.54 0.056 -0.556C0.056 -0.556 0.92 -0.848 0.96 -0.864C0.98 -0.868 0.988 -0.88 0.988 -0.892C0.988 -0.904 0.98 -0.912 0.956 -0.92C0.912 -0.932 0.056 -1.224 0.056 -1.224C0.012 -1.244 0 -1.264 0 -1.284C0 -1.296 0.004 -1.308 0.008 -1.32C0.02 -1.348 0.036 -1.38 0.064 -1.38C0.068 -1.38 0.076 -1.38 0.08 -1.376" },
    "dynamicPiano": { "name": "dynamicPiano", "codepoint": 58656, "advanceWidth": 1.46, "bBox": { "xMin": -0.356, "yMin": -0.568, "xMax": 1.464, "yMax": 1.096 }, "path": "M1.096 1.096C0.972 1.096 0.884 1.056 0.812 0.992C0.756 0.944 0.744 0.912 0.728 0.912C0.708 0.912 0.72 0.94 0.684 1.008C0.656 1.056 0.596 1.092 0.492 1.092C0.256 1.092 0.128 0.924 0.004 0.696C-0.016 0.66 -0.024 0.64 -0.024 0.62C-0.024 0.592 -0.004 0.576 0.02 0.576C0.048 0.576 0.064 0.6 0.084 0.636C0.2 0.836 0.28 0.94 0.352 0.94C0.384 0.94 0.396 0.92 0.396 0.892C0.396 0.86 0.384 0.82 0.372 0.792L-0.12 -0.428C-0.132 -0.46 -0.14 -0.468 -0.18 -0.468L-0.304 -0.468C-0.34 -0.468 -0.356 -0.484 -0.356 -0.52C-0.356 -0.552 -0.34 -0.568 -0.308 -0.568L0.464 -0.568C0.5 -0.568 0.516 -0.552 0.516 -0.516C0.516 -0.484 0.5 -0.468 0.468 -0.468L0.308 -0.468C0.284 -0.468 0.272 -0.468 0.272 -0.456C0.272 -0.452 0.276 -0.44 0.28 -0.428L0.46 0.02C0.468 0.04 0.476 0.068 0.496 0.068C0.516 0.068 0.528 0.028 0.592 -0.004C0.648 -0.032 0.7 -0.04 0.768 -0.04C1.152 -0.04 1.464 0.36 1.464 0.74C1.464 0.972 1.32 1.096 1.096 1.096M0.988 0.948C1.056 0.948 1.08 0.888 1.08 0.8C1.08 0.604 0.868 0.096 0.676 0.096C0.608 0.096 0.576 0.14 0.576 0.224C0.576 0.308 0.608 0.388 0.652 0.5L0.732 0.696C0.788 0.832 0.892 0.948 0.988 0.948", "anchors": { "opticalCenter": [1.22, 0] } },
    "dynamicMezzo": { "name": "dynamicMezzo", "codepoint": 58657, "advanceWidth": 1.748, "bBox": { "xMin": -0.08, "yMin": -0.04, "xMax": 1.784, "yMax": 1.096 }, "path": "M1.468 1.096C1.352 1.096 1.26 1.04 1.196 0.972C1.156 0.932 1.152 0.916 1.136 0.916C1.116 0.916 1.128 0.948 1.104 1C1.08 1.052 1.028 1.096 0.928 1.096C0.812 1.096 0.72 1.04 0.656 0.972C0.616 0.932 0.612 0.916 0.596 0.916C0.576 0.916 0.588 0.944 0.564 1C0.54 1.052 0.484 1.092 0.408 1.092C0.196 1.092 0.072 0.92 -0.052 0.696C-0.072 0.66 -0.08 0.64 -0.08 0.62C-0.08 0.592 -0.06 0.576 -0.036 0.576C-0.008 0.576 0.004 0.596 0.024 0.628C0.144 0.832 0.224 0.94 0.296 0.94C0.328 0.94 0.34 0.92 0.34 0.892C0.34 0.86 0.328 0.82 0.316 0.792L0.024 0.068C0.016 0.048 0.012 0.036 0.012 0.024C0.012 0.008 0.024 0 0.056 0L0.252 0C0.288 0 0.3 0.008 0.316 0.048L0.576 0.696C0.624 0.812 0.708 0.896 0.796 0.896C0.844 0.896 0.856 0.872 0.856 0.84C0.856 0.792 0.84 0.748 0.816 0.692C0.816 0.688 0.812 0.688 0.564 0.068C0.556 0.048 0.552 0.036 0.552 0.024C0.552 0.008 0.564 0 0.596 0L0.792 0C0.828 0 0.84 0.008 0.856 0.048L1.116 0.696C1.164 0.812 1.248 0.896 1.336 0.896C1.384 0.896 1.396 0.872 1.396 0.84C1.396 0.7 1.148 0.288 1.148 0.12C1.148 0.016 1.212 -0.04 1.328 -0.04C1.48 -0.04 1.62 0.072 1.748 0.284C1.772 0.324 1.784 0.348 1.784 0.368C1.784 0.392 1.768 0.404 1.748 0.404C1.72 0.404 1.708 0.384 1.688 0.352C1.612 0.232 1.536 0.136 1.484 0.136C1.46 0.136 1.452 0.148 1.452 0.172C1.452 0.312 1.684 0.66 1.684 0.88C1.684 0.98 1.632 1.096 1.468 1.096", "anchors": { "opticalCenter": [0.872, 0] } },
    "dynamicForte": { "name": "dynamicForte", "codepoint": 58658, "advanceWidth": 1.456, "bBox": { "xMin": -0.564, "yMin": -0.608, "xMax": 1.456, "yMax": 1.776 }, "path": "M0.064 1.056C0.02 1.056 0 1.036 0 0.992C0 0.952 0.02 0.932 0.06 0.932L0.292 0.932C0.316 0.932 0.324 0.932 0.324 0.916C0.324 0.908 0.32 0.896 0.316 0.876L0.064 0C-0.048 -0.392 -0.12 -0.52 -0.28 -0.52C-0.332 -0.52 -0.352 -0.504 -0.352 -0.484C-0.352 -0.452 -0.316 -0.472 -0.256 -0.432C-0.208 -0.4 -0.176 -0.348 -0.176 -0.284C-0.176 -0.18 -0.248 -0.12 -0.356 -0.12C-0.476 -0.12 -0.564 -0.216 -0.564 -0.34C-0.564 -0.516 -0.432 -0.608 -0.264 -0.608C0.04 -0.608 0.228 -0.404 0.448 0.048C0.564 0.292 0.652 0.54 0.748 0.876C0.748 0.88 0.752 0.884 0.752 0.888C0.752 0.896 0.784 0.932 0.804 0.932L1.064 0.932C1.108 0.932 1.128 0.952 1.128 0.996C1.128 1.036 1.108 1.056 1.068 1.056L0.828 1.056C0.8 1.056 0.788 1.056 0.788 1.076C0.788 1.088 0.792 1.1 0.796 1.124C0.876 1.472 0.964 1.684 1.164 1.684C1.196 1.684 1.228 1.676 1.228 1.652C1.228 1.628 1.208 1.632 1.164 1.612C1.112 1.588 1.08 1.532 1.08 1.46C1.08 1.348 1.16 1.292 1.26 1.292C1.364 1.292 1.456 1.36 1.456 1.508C1.456 1.656 1.364 1.776 1.112 1.776C0.724 1.776 0.508 1.5 0.376 1.116C0.356 1.056 0.352 1.056 0.296 1.056", "anchors": { "opticalCenter": [1.256, 0] } },
    "dynamicRinforzando": { "name": "dynamicRinforzando", "codepoint": 58659, "advanceWidth": 1.108, "bBox": { "xMin": -0.08, "yMin": 0, "xMax": 1.108, "yMax": 1.096 }, "path": "M0.9 1.096C0.796 1.096 0.712 1.04 0.652 0.972C0.616 0.932 0.612 0.916 0.596 0.916C0.576 0.916 0.592 0.936 0.564 1C0.54 1.052 0.484 1.092 0.404 1.092C0.208 1.092 0.076 0.936 -0.052 0.696C-0.072 0.66 -0.08 0.64 -0.08 0.62C-0.08 0.592 -0.06 0.576 -0.036 0.576C-0.008 0.576 0.008 0.596 0.024 0.628C0.144 0.836 0.224 0.94 0.296 0.94C0.328 0.94 0.34 0.92 0.34 0.892C0.34 0.86 0.328 0.82 0.316 0.792L0.024 0.068C0.016 0.048 0.012 0.036 0.012 0.024C0.012 0.008 0.024 0 0.056 0L0.252 0C0.288 0 0.3 0.008 0.316 0.048L0.576 0.696C0.628 0.828 0.756 0.976 0.844 0.976C0.868 0.976 0.884 0.968 0.884 0.952C0.884 0.916 0.796 0.904 0.796 0.792C0.796 0.712 0.856 0.664 0.94 0.664C1.036 0.664 1.108 0.744 1.108 0.884C1.108 1 1.048 1.096 0.9 1.096", "anchors": { "opticalCenter": [0.612, 0] } },
    "dynamicSforzando": { "name": "dynamicSforzando", "codepoint": 58660, "advanceWidth": 0.916, "bBox": { "xMin": 0, "yMin": -0.04, "xMax": 0.916, "yMax": 1.092 }, "path": "M0.588 1.092C0.352 1.092 0.188 0.972 0.188 0.76C0.188 0.62 0.264 0.544 0.404 0.448C0.52 0.368 0.556 0.316 0.556 0.236C0.556 0.148 0.48 0.056 0.352 0.056C0.252 0.056 0.184 0.088 0.184 0.116C0.184 0.136 0.208 0.128 0.252 0.156C0.288 0.18 0.308 0.22 0.308 0.272C0.308 0.352 0.24 0.404 0.164 0.404C0.068 0.404 0 0.324 0 0.216C0 0.084 0.136 -0.04 0.348 -0.04C0.608 -0.04 0.808 0.1 0.808 0.332C0.808 0.444 0.768 0.528 0.612 0.644C0.468 0.752 0.42 0.796 0.42 0.872C0.42 0.936 0.468 1.004 0.592 1.004C0.66 1.004 0.716 0.988 0.716 0.96C0.716 0.944 0.696 0.944 0.668 0.924C0.644 0.904 0.628 0.872 0.628 0.828C0.628 0.748 0.688 0.7 0.768 0.7C0.864 0.7 0.916 0.776 0.916 0.852C0.916 1 0.792 1.092 0.588 1.092", "anchors": { "opticalCenter": [0.444, 0] } },
    "dynamicZ": { "name": "dynamicZ", "codepoint": 58661, "advanceWidth": 0.976, "bBox": { "xMin": -0.12, "yMin": -0.04, "xMax": 0.976, "yMax": 1.072 }, "path": "M0.924 1.072C0.892 1.072 0.872 1.06 0.828 1.048C0.784 1.036 0.72 1.028 0.664 1.028C0.424 1.028 0.308 1.064 0.26 1.064C0.22 1.064 0.2 1.048 0.188 1.012L0.092 0.732C0.084 0.708 0.08 0.688 0.08 0.672C0.08 0.644 0.1 0.632 0.124 0.632C0.152 0.632 0.168 0.656 0.184 0.692L0.224 0.776C0.236 0.8 0.244 0.824 0.268 0.824C0.284 0.824 0.352 0.812 0.468 0.812C0.54 0.812 0.596 0.84 0.62 0.84C0.62 0.824 0.548 0.752 0.544 0.748L-0.072 0.124C-0.104 0.092 -0.12 0.076 -0.12 0.044C-0.12 0.016 -0.1 -0.004 -0.068 -0.004C-0.032 -0.004 -0.008 0.028 0.012 0.044C0.044 0.068 0.076 0.084 0.108 0.084C0.22 0.084 0.3 -0.04 0.496 -0.04C0.72 -0.04 0.824 0.12 0.824 0.284C0.824 0.408 0.752 0.46 0.68 0.46C0.608 0.46 0.548 0.404 0.548 0.32C0.548 0.244 0.6 0.2 0.656 0.2C0.696 0.2 0.708 0.22 0.72 0.22C0.728 0.22 0.732 0.216 0.732 0.208C0.732 0.2 0.724 0.184 0.716 0.168C0.7 0.14 0.672 0.124 0.636 0.124C0.516 0.124 0.48 0.264 0.324 0.264C0.272 0.264 0.248 0.24 0.236 0.24C0.236 0.24 0.264 0.288 0.284 0.308L0.924 0.94C0.956 0.972 0.976 0.996 0.976 1.028C0.976 1.056 0.952 1.072 0.924 1.072", "anchors": { "opticalCenter": [0.5, 0] } },
    "dynamicNiente": { "name": "dynamicNiente", "codepoint": 58662, "advanceWidth": 1.232, "bBox": { "xMin": -0.092, "yMin": -0.04, "xMax": 1.232, "yMax": 1.096 }, "path": "M0.916 1.096C0.8 1.096 0.708 1.04 0.644 0.972C0.604 0.932 0.6 0.916 0.584 0.916C0.564 0.916 0.576 0.944 0.552 1C0.528 1.052 0.472 1.092 0.396 1.092C0.184 1.092 0.06 0.92 -0.064 0.696C-0.084 0.66 -0.092 0.64 -0.092 0.62C-0.092 0.592 -0.072 0.576 -0.048 0.576C-0.02 0.576 -0.008 0.596 0.012 0.628C0.132 0.832 0.212 0.94 0.284 0.94C0.316 0.94 0.328 0.92 0.328 0.892C0.328 0.86 0.316 0.82 0.304 0.792L0.012 0.068C0.004 0.048 0 0.036 0 0.024C0 0.008 0.012 0 0.044 0L0.24 0C0.276 0 0.288 0.008 0.304 0.048L0.564 0.696C0.612 0.812 0.696 0.896 0.784 0.896C0.832 0.896 0.844 0.872 0.844 0.84C0.844 0.7 0.596 0.288 0.596 0.12C0.596 0.016 0.66 -0.04 0.776 -0.04C0.928 -0.04 1.068 0.072 1.196 0.284C1.22 0.324 1.232 0.348 1.232 0.368C1.232 0.392 1.216 0.404 1.196 0.404C1.168 0.404 1.156 0.384 1.136 0.352C1.06 0.232 0.984 0.136 0.932 0.136C0.908 0.136 0.9 0.148 0.9 0.172C0.9 0.312 1.132 0.66 1.132 0.88C1.132 0.98 1.08 1.096 0.916 1.096", "anchors": { "opticalCenter": [0.616, 0] } },
    "fermataAbove": { "name": "fermataAbove", "codepoint": 58560, "advanceWidth": 2.42, "bBox": { "xMin": 0.012, "yMin": -0.012, "xMax": 2.42, "yMax": 1.316 }, "path": "M1.208 0.884C2.06 0.884 2.232 0.252 2.272 0.1C2.276 0.088 2.276 0.076 2.28 0.072C2.308 0.016 2.324 -0.012 2.364 -0.012C2.4 -0.012 2.42 0.004 2.42 0.044C2.42 0.056 2.42 0.068 2.416 0.084C2.168 1.308 1.332 1.316 1.216 1.316C1.088 1.316 0.26 1.308 0.016 0.084C0.012 0.068 0.012 0.052 0.012 0.04C0.012 0 0.032 -0.012 0.064 -0.012C0.1 -0.012 0.12 0.016 0.144 0.072C0.148 0.076 0.152 0.092 0.156 0.108C0.204 0.272 0.384 0.884 1.208 0.884M1.432 0.208C1.432 0.324 1.332 0.424 1.212 0.424C1.096 0.424 0.996 0.324 0.996 0.208C0.996 0.088 1.096 -0.012 1.212 -0.012C1.332 -0.012 1.432 0.088 1.432 0.208" },
    "fermataBelow": { "name": "fermataBelow", "codepoint": 58561, "advanceWidth": 2.42, "bBox": { "xMin": 0.012, "yMin": -1.328, "xMax": 2.42, "yMax": 0 }, "path": "M1.208 -0.896C0.384 -0.896 0.204 -0.284 0.156 -0.12C0.152 -0.104 0.148 -0.088 0.144 -0.084C0.12 -0.028 0.1 0 0.064 0C0.032 0 0.012 -0.012 0.012 -0.052C0.012 -0.064 0.012 -0.08 0.016 -0.096C0.26 -1.32 1.088 -1.328 1.216 -1.328C1.332 -1.328 2.168 -1.32 2.416 -0.096C2.42 -0.08 2.42 -0.068 2.42 -0.056C2.42 -0.016 2.4 0 2.364 0C2.324 0 2.308 -0.028 2.28 -0.084C2.276 -0.088 2.276 -0.1 2.272 -0.112C2.232 -0.264 2.06 -0.896 1.208 -0.896M1.432 -0.22C1.432 -0.1 1.332 0 1.212 0C1.096 0 0.996 -0.1 0.996 -0.22C0.996 -0.336 1.096 -0.436 1.212 -0.436C1.332 -0.436 1.432 -0.336 1.432 -0.22" },
    "breathMarkComma": { "name": "breathMarkComma", "codepoint": 58574, "advanceWidth": 0.612, "bBox": { "xMin": 4e-3, "yMin": 8e-3, "xMax": 0.608, "yMax": 1.004 }, "path": "M0.288 1.004C0.116 1.004 0.004 0.892 0.004 0.752C0.004 0.616 0.096 0.528 0.228 0.528C0.328 0.528 0.34 0.444 0.34 0.444C0.344 0.428 0.348 0.416 0.348 0.4C0.348 0.344 0.32 0.292 0.284 0.244C0.216 0.156 0.112 0.096 0.104 0.088C0.088 0.08 0.072 0.072 0.072 0.052C0.072 0.048 0.076 0.044 0.076 0.04C0.08 0.016 0.092 0.008 0.104 0.008C0.236 0.008 0.44 0.184 0.504 0.284C0.584 0.408 0.608 0.548 0.608 0.664L0.608 0.692C0.608 0.808 0.56 0.888 0.496 0.936C0.436 0.98 0.36 1.004 0.288 1.004" },
    "caesura": { "name": "caesura", "codepoint": 58577, "advanceWidth": 1.54, "bBox": { "xMin": 0, "yMin": -4e-3, "xMax": 1.536, "yMax": 2.128 }, "path": "M0.112 -0.004C0.16 -0.004 0.2 0.024 0.216 0.072L0.892 1.98C0.896 1.992 0.896 2.004 0.896 2.016C0.896 2.06 0.868 2.104 0.824 2.12C0.812 2.124 0.796 2.128 0.784 2.128C0.736 2.128 0.696 2.1 0.68 2.052L0.008 0.144C0.004 0.132 0 0.116 0 0.104C0 0.06 0.028 0.02 0.076 0.004C0.088 -0.004 0.1 -0.004 0.112 -0.004M0.856 0.072L1.532 1.98C1.536 1.992 1.536 2.004 1.536 2.016C1.536 2.06 1.508 2.104 1.464 2.12C1.452 2.124 1.436 2.128 1.424 2.128C1.376 2.128 1.336 2.1 1.32 2.052L0.644 0.144C0.64 0.132 0.64 0.12 0.64 0.108C0.64 0.064 0.668 0.02 0.716 0.004C0.728 -0.004 0.74 -0.004 0.752 -0.004C0.796 -0.004 0.84 0.024 0.856 0.072" },
    "ornamentTrill": { "name": "ornamentTrill", "codepoint": 58726, "advanceWidth": 2.084, "bBox": { "xMin": 0, "yMin": -0.04, "xMax": 2.084, "yMax": 1.56 }, "path": "M1.064 1.56C1.048 1.56 1.024 1.552 1.012 1.548L0.816 1.484C0.78 1.472 0.764 1.46 0.748 1.42L0.604 1.068C0.588 1.028 0.584 1.02 0.572 1.02C0.556 1.02 0.532 1.04 0.496 1.056C0.44 1.08 0.388 1.092 0.328 1.092C0.14 1.092 0 0.98 0 0.812C0 0.688 0.084 0.584 0.264 0.584C0.312 0.584 0.364 0.592 0.388 0.592C0.396 0.592 0.4 0.588 0.4 0.58C0.4 0.572 0.396 0.56 0.388 0.54L0.344 0.432C0.3 0.324 0.268 0.244 0.268 0.16C0.268 0.048 0.344 -0.04 0.496 -0.04C0.704 -0.04 0.904 0.128 0.904 0.424C0.904 0.52 0.888 0.608 0.852 0.696C0.844 0.716 0.84 0.724 0.84 0.736C0.84 0.76 0.864 0.78 0.928 0.816L0.952 0.828C1.092 0.912 1.188 0.968 1.264 0.968C1.3 0.968 1.316 0.956 1.316 0.908C1.316 0.868 1.304 0.82 1.292 0.792L1 0.068C0.992 0.048 0.988 0.036 0.988 0.024C0.988 0.008 1 0 1.032 0L1.228 0C1.264 0 1.276 0.008 1.292 0.048L1.552 0.696C1.604 0.828 1.732 0.976 1.82 0.976C1.844 0.976 1.86 0.968 1.86 0.952C1.86 0.916 1.772 0.904 1.772 0.792C1.772 0.712 1.832 0.664 1.916 0.664C2.012 0.664 2.084 0.744 2.084 0.884C2.084 1 2.024 1.096 1.876 1.096C1.772 1.096 1.688 1.04 1.628 0.972C1.592 0.932 1.588 0.916 1.572 0.916C1.552 0.916 1.568 0.944 1.536 1.004C1.508 1.056 1.448 1.092 1.36 1.092C1.2 1.092 1.048 1.012 0.964 0.968C0.912 0.94 0.888 0.924 0.868 0.924C0.86 0.924 0.856 0.928 0.856 0.936C0.856 0.952 0.868 0.976 0.876 0.996L1.076 1.492C1.084 1.512 1.088 1.524 1.088 1.536C1.088 1.552 1.08 1.56 1.064 1.56M0.328 1C0.376 1 0.436 0.984 0.48 0.96C0.516 0.94 0.532 0.924 0.532 0.904C0.532 0.892 0.524 0.872 0.516 0.852L0.5 0.812C0.48 0.76 0.464 0.748 0.412 0.736C0.36 0.724 0.312 0.716 0.272 0.716C0.14 0.716 0.108 0.78 0.108 0.836C0.108 0.908 0.168 1 0.328 1M0.756 0.668C0.768 0.668 0.768 0.656 0.776 0.636C0.808 0.564 0.812 0.492 0.812 0.42C0.812 0.244 0.704 0.084 0.588 0.084C0.556 0.084 0.544 0.104 0.544 0.132C0.544 0.164 0.56 0.216 0.576 0.256C0.576 0.26 0.58 0.26 0.732 0.64C0.74 0.66 0.744 0.668 0.756 0.668" },
    "ornamentTurn": { "name": "ornamentTurn", "codepoint": 58727, "advanceWidth": 1.84, "bBox": { "xMin": 0, "yMin": 0, "xMax": 1.84, "yMax": 0.872 }, "path": "M1.484 0.872C1.36 0.872 1.26 0.816 1.26 0.696C1.26 0.608 1.32 0.552 1.404 0.552C1.52 0.552 1.524 0.644 1.608 0.644C1.676 0.644 1.74 0.56 1.74 0.456C1.74 0.284 1.62 0.2 1.48 0.2C1.352 0.2 1.22 0.308 1.048 0.5C0.852 0.716 0.676 0.868 0.416 0.868C0.152 0.868 0 0.668 0 0.412C0 0.124 0.184 0 0.356 0C0.48 0 0.58 0.056 0.58 0.176C0.58 0.264 0.52 0.32 0.436 0.32C0.32 0.32 0.316 0.228 0.232 0.228C0.164 0.228 0.1 0.312 0.1 0.416C0.1 0.588 0.22 0.672 0.36 0.672C0.488 0.672 0.62 0.564 0.792 0.372C0.988 0.156 1.164 0.004 1.424 0.004C1.688 0.004 1.84 0.204 1.84 0.46C1.84 0.748 1.656 0.872 1.484 0.872" },
    "ornamentMordent": { "name": "ornamentMordent", "codepoint": 58733, "advanceWidth": 2.916, "bBox": { "xMin": 4e-3, "yMin": -0.292, "xMax": 2.916, "yMax": 1.276 }, "path": "M1.516 0.736L1.516 1.276L1.392 1.276L1.392 0.6L1.276 0.464C1.26 0.444 1.236 0.444 1.22 0.464C1.076 0.632 0.86 0.88 0.84 0.908C0.808 0.94 0.784 0.976 0.716 0.98C0.68 0.98 0.66 0.968 0.628 0.944L0.056 0.296C0.032 0.272 0.004 0.232 0.004 0.204C0.004 0.18 0.024 0.164 0.084 0.164C0.148 0.164 0.204 0.22 0.244 0.26C0.296 0.304 0.344 0.352 0.4 0.396C0.44 0.428 0.468 0.448 0.488 0.448C0.508 0.448 0.524 0.432 0.548 0.4L0.896 0.028C0.912 0.008 0.944 0 0.976 0C1.004 0 1.032 0.008 1.048 0.024C1.088 0.048 1.32 0.26 1.384 0.316L1.384 -0.292L1.512 -0.292L1.512 0.424C1.528 0.436 1.544 0.444 1.56 0.444C1.58 0.444 1.6 0.432 1.624 0.4C1.64 0.376 1.936 0.068 1.972 0.028C1.988 0.008 2.02 0 2.048 0C2.08 0 2.108 0.008 2.124 0.024C2.156 0.048 2.808 0.76 2.86 0.82L2.868 0.832C2.892 0.856 2.916 0.884 2.916 0.912C2.916 0.924 2.912 0.936 2.896 0.948C2.868 0.968 2.84 0.98 2.812 0.98C2.784 0.98 2.76 0.968 2.74 0.952C2.696 0.916 2.42 0.572 2.372 0.528C2.34 0.5 2.32 0.488 2.3 0.488C2.272 0.488 2.248 0.508 2.228 0.528C2.196 0.56 1.932 0.888 1.892 0.924C1.856 0.956 1.824 0.98 1.792 0.98C1.76 0.98 1.74 0.972 1.704 0.944C1.668 0.916 1.64 0.876 1.612 0.844" },
    "ornamentShortTrill": { "name": "ornamentShortTrill", "codepoint": 58732, "advanceWidth": 2.92, "bBox": { "xMin": 0, "yMin": 0, "xMax": 2.9, "yMax": 0.98 }, "path": "M1.192 0.464L0.836 0.904C0.808 0.94 0.784 0.972 0.712 0.98C0.684 0.98 0.66 0.972 0.624 0.944C0.44 0.744 0.244 0.516 0.044 0.292C0.024 0.268 0 0.24 0 0.2C0 0.176 0.02 0.16 0.08 0.16C0.08 0.16 0.08 0.16 0.084 0.16C0.116 0.16 0.152 0.172 0.196 0.212L0.44 0.428C0.452 0.44 0.468 0.444 0.484 0.444C0.504 0.444 0.52 0.428 0.548 0.396C0.564 0.376 0.86 0.068 0.892 0.028C0.908 0.008 0.94 0 0.972 0C1.004 0 1.032 0.008 1.048 0.02L1.48 0.412C1.508 0.436 1.528 0.444 1.54 0.444C1.56 0.444 1.572 0.428 1.604 0.396C1.624 0.376 1.916 0.068 1.952 0.028C1.968 0.008 2 0 2.032 0C2.064 0 2.092 0.008 2.108 0.02C2.136 0.044 2.792 0.756 2.844 0.816C2.868 0.848 2.9 0.892 2.9 0.908C2.9 0.92 2.892 0.936 2.876 0.948C2.848 0.968 2.82 0.98 2.792 0.98C2.768 0.98 2.744 0.968 2.72 0.952C2.676 0.916 2.4 0.568 2.356 0.524C2.324 0.496 2.3 0.484 2.28 0.484C2.252 0.484 2.232 0.504 2.212 0.524C2.176 0.56 1.912 0.884 1.872 0.92C1.84 0.952 1.808 0.976 1.78 0.976C1.744 0.976 1.72 0.972 1.684 0.944C1.648 0.912 1.62 0.876 1.592 0.844C1.48 0.72 1.36 0.592 1.232 0.464C1.22 0.448 1.204 0.448 1.192 0.464" },
    "ornamentTremblement": { "name": "ornamentTremblement", "codepoint": 58734, "advanceWidth": 3.94, "bBox": { "xMin": 4e-3, "yMin": 0, "xMax": 3.94, "yMax": 0.976 }, "path": "M1.884 0.904C1.852 0.94 1.824 0.972 1.76 0.976C1.724 0.976 1.704 0.968 1.672 0.94L1.244 0.464C1.24 0.456 1.224 0.456 1.22 0.464L0.84 0.904C0.808 0.94 0.78 0.972 0.716 0.976C0.68 0.976 0.66 0.968 0.632 0.94C0.596 0.912 0.568 0.876 0.536 0.844L0.052 0.296C0.036 0.268 0.004 0.212 0.004 0.2C0.004 0.176 0.024 0.16 0.084 0.16C0.144 0.16 0.204 0.216 0.248 0.256L0.4 0.392C0.408 0.396 0.408 0.4 0.412 0.4C0.444 0.424 0.472 0.444 0.488 0.444C0.508 0.444 0.524 0.428 0.552 0.396C0.568 0.372 0.864 0.064 0.9 0.028C0.916 0.008 0.944 0 0.976 0C1.008 0 1.036 0.008 1.052 0.02L1.472 0.412C1.488 0.428 1.516 0.444 1.532 0.444C1.552 0.444 1.568 0.428 1.596 0.396C1.612 0.372 1.908 0.064 1.94 0.028C1.956 0.008 1.988 0 2.02 0C2.052 0 2.08 0.008 2.096 0.02L2.516 0.408C2.556 0.44 2.564 0.444 2.584 0.444C2.604 0.444 2.62 0.428 2.644 0.396L2.992 0.028C3.012 0.008 3.044 0 3.076 0C3.104 0 3.132 0.008 3.148 0.02C3.176 0.044 3.832 0.756 3.884 0.816C3.908 0.848 3.94 0.892 3.94 0.908C3.94 0.92 3.932 0.936 3.916 0.948C3.888 0.968 3.86 0.976 3.836 0.976C3.808 0.976 3.784 0.968 3.76 0.948C3.716 0.912 3.44 0.568 3.396 0.524C3.364 0.496 3.34 0.484 3.32 0.484C3.292 0.484 3.272 0.504 3.252 0.524C3.216 0.556 2.952 0.884 2.912 0.92C2.876 0.952 2.844 0.976 2.812 0.976C2.784 0.976 2.76 0.972 2.724 0.94C2.688 0.912 2.66 0.876 2.632 0.844C2.52 0.716 2.404 0.588 2.296 0.46C2.288 0.452 2.272 0.452 2.264 0.46C2.112 0.628 2.032 0.732 1.884 0.904" }
  };
  var BRAVURA_GLYPH_NAMES = ["gClef", "fClef", "cClef", "unpitchedPercussionClef1", "4stringTabClef", "gClef8vb", "gClef8va", "fClef8vb", "fClef8va", "cClef8vb", "noteheadDoubleWhole", "noteheadWhole", "noteheadHalf", "noteheadBlack", "noteheadXBlack", "noteheadXHalf", "noteheadXWhole", "noteheadDiamondBlack", "noteheadDiamondHalf", "noteheadDiamondWhole", "noteheadTriangleUpBlack", "noteheadTriangleDownBlack", "noteheadSlashHorizontalEnds", "noteheadSlashVerticalEnds", "noteheadNull", "accidentalFlat", "accidentalNatural", "accidentalSharp", "accidentalDoubleFlat", "accidentalDoubleSharp", "accidentalQuarterFlatEqualTempered", "accidentalQuarterSharpEqualTempered", "restWhole", "restHalf", "restQuarter", "rest8th", "rest16th", "rest32nd", "rest64th", "rest128th", "restWholeLegerLine", "restHalfLegerLine", "flag8thUp", "flag8thDown", "flag16thUp", "flag16thDown", "flag32ndUp", "flag32ndDown", "flag64thUp", "flag64thDown", "flag128thUp", "flag128thDown", "timeSig0", "timeSig1", "timeSig2", "timeSig3", "timeSig4", "timeSig5", "timeSig6", "timeSig7", "timeSig8", "timeSig9", "timeSigCommon", "timeSigCutCommon", "timeSigPlus", "timeSigMinus", "timeSigParensLeft", "timeSigParensRight", "augmentationDot", "articStaccatoAbove", "articStaccatoBelow", "articAccentAbove", "articAccentBelow", "articTenutoAbove", "articTenutoBelow", "articMarcatoAbove", "articMarcatoBelow", "articStaccatissimoAbove", "articStaccatissimoBelow", "articAccentStaccatoAbove", "articAccentStaccatoBelow", "articTenutoStaccatoAbove", "articTenutoStaccatoBelow", "articTenutoAccentAbove", "articTenutoAccentBelow", "dynamicPiano", "dynamicMezzo", "dynamicForte", "dynamicRinforzando", "dynamicSforzando", "dynamicZ", "dynamicNiente", "fermataAbove", "fermataBelow", "breathMarkComma", "caesura", "ornamentTrill", "ornamentTurn", "ornamentMordent", "ornamentShortTrill", "ornamentTremblement"];

  // src/geometry/glyphs.ts
  var codepointToName = /* @__PURE__ */ new Map();
  for (const name of BRAVURA_GLYPH_NAMES) {
    const glyph2 = BRAVURA_GLYPHS[name];
    if (glyph2 !== void 0) codepointToName.set(glyph2.codepoint, name);
  }
  function hasGlyph(name) {
    return BRAVURA_GLYPHS[name] !== void 0;
  }
  function glyph(name) {
    return BRAVURA_GLYPHS[name];
  }
  function requireGlyph(name) {
    const found = BRAVURA_GLYPHS[name];
    if (found !== void 0) return { glyph: found, diagnostics: [] };
    return {
      diagnostics: [{ code: "MISSING_GLYPH", severity: "error", message: `The pinned Bravura data has no glyph ${name}`, path: name }]
    };
  }
  function glyphNameForCodepoint(codepoint) {
    return codepointToName.get(codepoint);
  }
  function engravingDefault(key) {
    return BRAVURA_ENGRAVING_DEFAULTS[key];
  }
  function engravingNumber(key, fallback) {
    const value = BRAVURA_ENGRAVING_DEFAULTS[key];
    return typeof value === "number" ? value : fallback;
  }
  function glyphPath(name) {
    return BRAVURA_GLYPHS[name]?.path;
  }
  function glyphBox(name) {
    return BRAVURA_GLYPHS[name]?.bBox;
  }
  function glyphAdvance(name) {
    return BRAVURA_GLYPHS[name]?.advanceWidth;
  }
  function glyphAnchors(name) {
    return BRAVURA_GLYPHS[name]?.anchors;
  }

  // src/geometry/staff.ts
  var STANDARD_STAFF_LINES = 5;
  var STAFF_TOP_LINE_Y = (STANDARD_STAFF_LINES - 1) / 2;
  var STAFF_BOTTOM_LINE_Y = -STAFF_TOP_LINE_Y;
  function staffLineYs(lines = STANDARD_STAFF_LINES) {
    return Array.from({ length: lines }, (_, index) => (lines - 1) / 2 - index);
  }
  function staffTopLineY(lines = STANDARD_STAFF_LINES) {
    return (lines - 1) / 2;
  }
  function staffBottomLineY(lines = STANDARD_STAFF_LINES) {
    return -(lines - 1) / 2;
  }
  function staffLineY(lineFromBottom, lines = STANDARD_STAFF_LINES) {
    return lineFromBottom - (lines + 1) / 2;
  }
  function defaultClefLine(clef) {
    if (clef.line !== void 0) return clef.line;
    if (clef.sign === "G") return 2;
    if (clef.sign === "F") return 4;
    if (clef.sign === "C") return 3;
    return 3;
  }
  function clefGlyphName(clef) {
    if (clef.sign === "G") {
      if (clef.octaveChange === -1) return "gClef8vb";
      if (clef.octaveChange === 1) return "gClef8va";
      return "gClef";
    }
    if (clef.sign === "F") {
      if (clef.octaveChange === -1) return "fClef8vb";
      if (clef.octaveChange === 1) return "fClef8va";
      return "fClef";
    }
    if (clef.sign === "C") return clef.octaveChange === -1 ? "cClef8vb" : "cClef";
    if (clef.sign === "percussion") return "unpitchedPercussionClef1";
    if (clef.sign === "TAB") return "4stringTabClef";
    return "unpitchedPercussionClef1";
  }
  function clefPlacement(clef) {
    const line = defaultClefLine(clef);
    return { glyphName: clefGlyphName(clef), y: staffLineY(line), line };
  }
  var STEP_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  function pitchDiatonicIndex(pitch2) {
    return pitch2.octave * 7 + (STEP_INDEX[pitch2.step] ?? 0);
  }
  function staffPositionForPitch(pitch2, clef) {
    const lineY = staffLineY(defaultClefLine(clef));
    const index = pitchDiatonicIndex(pitch2);
    if (clef.sign === "G") return lineY + (index - (4 * 7 + 4)) * 0.5;
    if (clef.sign === "F") return lineY + (index - (3 * 7 + 3)) * 0.5;
    if (clef.sign === "C") return lineY + (index - (4 * 7 + 0)) * 0.5;
    return 0;
  }
  function staffPositionForUnpitched() {
    return 0;
  }
  function ledgerLineYs(staffPosition, lines = STANDARD_STAFF_LINES) {
    const top = staffTopLineY(lines);
    const bottom = staffBottomLineY(lines);
    if (staffPosition > top) {
      const result = [];
      for (let y = top + 1; y <= staffPosition; y += 1) result.push(y);
      return result;
    }
    if (staffPosition < bottom) {
      const result = [];
      for (let y = bottom - 1; y >= staffPosition; y -= 1) result.push(y);
      return result;
    }
    return [];
  }

  // src/geometry/note.ts
  var DEFAULT_STEM_LENGTH = 3.5;
  var DEFAULT_LEDGER_LINE_WIDTH = 1.4;
  function placement(name, x2, y) {
    const result = requireGlyph(name);
    if (result.glyph === void 0) return { diagnostics: result.diagnostics };
    return {
      placement: {
        glyphName: name,
        x: x2,
        y,
        path: result.glyph.path,
        advanceWidth: result.glyph.advanceWidth,
        bBox: result.glyph.bBox,
        ...result.glyph.anchors === void 0 ? {} : { anchors: result.glyph.anchors }
      },
      diagnostics: []
    };
  }
  function noteheadGlyphName(writtenDuration2, requested) {
    if (requested !== void 0 && requested !== "normal") {
      const normalized = requested.toLowerCase().replace(/[_\s]+/g, "-");
      if (normalized === "x" || normalized === "cross") {
        if (writtenDuration2.base === 1) return { name: "noteheadXWhole", diagnostics: [] };
        if (writtenDuration2.base === 2) return { name: "noteheadXHalf", diagnostics: [] };
        return { name: "noteheadXBlack", diagnostics: [] };
      }
      if (normalized === "diamond") {
        if (writtenDuration2.base === 1) return { name: "noteheadDiamondWhole", diagnostics: [] };
        if (writtenDuration2.base === 2) return { name: "noteheadDiamondHalf", diagnostics: [] };
        return { name: "noteheadDiamondBlack", diagnostics: [] };
      }
      if (normalized === "triangle" || normalized === "triangle-up") return { name: "noteheadTriangleUpBlack", diagnostics: [] };
      if (normalized === "triangle-down") return { name: "noteheadTriangleDownBlack", diagnostics: [] };
      if (normalized === "slash") return { name: "noteheadSlashHorizontalEnds", diagnostics: [] };
      if (normalized === "slash-vertical") return { name: "noteheadSlashVerticalEnds", diagnostics: [] };
      if (normalized === "none" || normalized === "null") return { name: "noteheadNull", diagnostics: [] };
      return {
        name: writtenDuration2.base === 1 ? "noteheadWhole" : writtenDuration2.base === 2 ? "noteheadHalf" : "noteheadBlack",
        diagnostics: [{ code: "UNSUPPORTED_NOTEHEAD", severity: "warning", message: `Notehead ${requested} is not in the bounded glyph set`, path: requested }]
      };
    }
    if (writtenDuration2.base === 1) return { name: "noteheadWhole", diagnostics: [] };
    if (writtenDuration2.base === 2) return { name: "noteheadHalf", diagnostics: [] };
    return { name: "noteheadBlack", diagnostics: [] };
  }
  function noteheadGeometry(input) {
    const glyphName = noteheadGlyphName(input.writtenDuration, input.notehead);
    const result = placement(glyphName.name, 0, 0);
    if (result.placement === void 0) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
    const glyph2 = result.placement;
    const glyphX = input.centerX - (glyph2.bBox.xMin + glyph2.bBox.xMax) / 2;
    const glyphY = input.staffPosition - (glyph2.bBox.yMin + glyph2.bBox.yMax) / 2;
    return {
      notehead: { ...glyph2, x: glyphX, y: glyphY, centerX: input.centerX, staffPosition: input.staffPosition },
      diagnostics: glyphName.diagnostics
    };
  }
  function stemGeometry(notehead, direction, options) {
    const anchorName = direction === "up" ? "stemUpSE" : "stemDownNW";
    const anchor = notehead.anchors?.[anchorName];
    if (anchor === void 0) {
      return {
        diagnostics: [{ code: "MISSING_STEM_ANCHOR", severity: "error", message: `${notehead.glyphName} has no ${anchorName} anchor`, path: notehead.glyphName }]
      };
    }
    const length = options?.stemLength ?? DEFAULT_STEM_LENGTH;
    const startY = notehead.y + anchor[1];
    return {
      stem: {
        x: notehead.x + anchor[0],
        y1: startY,
        y2: startY + (direction === "up" ? length : -length),
        thickness: engravingNumber("stemThickness", 0.12),
        direction
      },
      diagnostics: []
    };
  }
  function flagGlyphName(base, direction) {
    const suffix = direction === "up" ? "Up" : "Down";
    if (base === 8) return { name: `flag8th${suffix}`, diagnostics: [] };
    if (base === 16) return { name: `flag16th${suffix}`, diagnostics: [] };
    if (base === 32) return { name: `flag32nd${suffix}`, diagnostics: [] };
    if (base === 64) return { name: `flag64th${suffix}`, diagnostics: [] };
    if (base === 128) return { name: `flag128th${suffix}`, diagnostics: [] };
    return {
      diagnostics: [{ code: "UNSUPPORTED_FLAG", severity: "warning", message: `No bounded flag for a 1/${base} note`, path: String(base) }]
    };
  }
  function flagGeometry(stem, writtenDuration2) {
    if (writtenDuration2.base <= 4) return { diagnostics: [] };
    const name = flagGlyphName(writtenDuration2.base, stem.direction);
    if (name.name === void 0) return { diagnostics: name.diagnostics };
    const result = placement(name.name, stem.x, stem.y2);
    if (result.placement === void 0) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
    return { flag: { ...result.placement, direction: stem.direction }, diagnostics: name.diagnostics };
  }
  function dotGeometry(notehead, count) {
    if (count <= 0) return { dots: [], diagnostics: [] };
    const dots = [];
    const diagnostics = [];
    for (let index = 0; index < count; index += 1) {
      const x2 = notehead.centerX + notehead.advanceWidth / 2 + 0.25 + index * 0.4;
      const y = notehead.staffPosition + (index % 2 === 0 ? 0 : 0.5);
      const result = placement("augmentationDot", x2, y);
      if (result.placement === void 0) diagnostics.push(...result.diagnostics);
      else dots.push({ ...result.placement, index });
    }
    return { dots, diagnostics };
  }
  function accidentalGlyphName(alter) {
    if (alter === -2) return { name: "accidentalDoubleFlat", diagnostics: [] };
    if (alter === -1) return { name: "accidentalFlat", diagnostics: [] };
    if (alter === -0.5) return { name: "accidentalQuarterFlatEqualTempered", diagnostics: [] };
    if (alter === 1) return { name: "accidentalSharp", diagnostics: [] };
    if (alter === 2) return { name: "accidentalDoubleSharp", diagnostics: [] };
    if (alter === 0.5) return { name: "accidentalQuarterSharpEqualTempered", diagnostics: [] };
    return {
      diagnostics: [{ code: "UNSUPPORTED_ACCIDENTAL", severity: "warning", message: `Alteration ${alter} is not in the bounded glyph set`, path: String(alter) }]
    };
  }
  function accidentalGeometry(alter, x2, y) {
    if (alter === 0) return { diagnostics: [] };
    const name = accidentalGlyphName(alter);
    if (name.name === void 0) return { diagnostics: name.diagnostics };
    const result = placement(name.name, x2, y);
    if (result.placement === void 0) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
    return { accidental: { ...result.placement, alter }, diagnostics: name.diagnostics };
  }
  function restGlyphName(writtenDuration2) {
    const base = writtenDuration2.base;
    if (base === 1) return { name: "restWhole", diagnostics: [] };
    if (base === 2) return { name: "restHalf", diagnostics: [] };
    if (base === 4) return { name: "restQuarter", diagnostics: [] };
    if (base === 8) return { name: "rest8th", diagnostics: [] };
    if (base === 16) return { name: "rest16th", diagnostics: [] };
    if (base === 32) return { name: "rest32nd", diagnostics: [] };
    if (base === 64) return { name: "rest64th", diagnostics: [] };
    if (base === 128) return { name: "rest128th", diagnostics: [] };
    return {
      diagnostics: [{ code: "UNSUPPORTED_REST", severity: "warning", message: `No bounded rest glyph for a 1/${base} note`, path: String(base) }]
    };
  }
  function restGeometry(input) {
    const name = restGlyphName(input.writtenDuration);
    if (name.name === void 0) return { diagnostics: name.diagnostics };
    const result = placement(name.name, input.x, input.y ?? 0);
    if (result.placement === void 0) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
    return {
      rest: { ...result.placement, base: input.writtenDuration.base, dots: input.writtenDuration.dots ?? 0 },
      diagnostics: name.diagnostics
    };
  }
  function ledgerLineGeometry(input) {
    const width = input.width ?? DEFAULT_LEDGER_LINE_WIDTH;
    return ledgerLineYs(input.staffPosition).map((y) => ({
      y,
      x1: input.x - width / 2,
      x2: input.x + width / 2,
      thickness: engravingNumber("legerLineThickness", 0.16)
    }));
  }

  // src/geometry/beam.ts
  function beamGeometry(stems, direction, beams = 1, options) {
    if (stems.length < 2) {
      return {
        segments: [],
        diagnostics: [{ code: "BEAM_INSUFFICIENT_STEMS", severity: "warning", message: "A beam needs at least two stems", path: "beam" }]
      };
    }
    if (beams < 1) {
      return {
        segments: [],
        diagnostics: [{ code: "BEAM_COUNT_INVALID", severity: "warning", message: "A beam group needs at least one beam line", path: "beam" }]
      };
    }
    const xs = stems.map((stem) => stem.x);
    const ys = stems.map((stem) => stem.y);
    const x1 = Math.min(...xs);
    const x2 = Math.max(...xs);
    if (!(x2 > x1)) {
      return {
        segments: [],
        diagnostics: [{ code: "BEAM_ZERO_WIDTH", severity: "warning", message: "Beam stems share one horizontal position", path: "beam" }]
      };
    }
    const baseY = direction === "up" ? Math.max(...ys) : Math.min(...ys);
    const thickness = options?.thickness ?? engravingNumber("beamThickness", 0.5);
    const spacing = options?.spacing ?? engravingNumber("beamSpacing", 0.25);
    const segments = [];
    for (let index = 0; index < beams; index += 1) {
      const y = baseY + (direction === "up" ? -index * spacing : index * spacing);
      segments.push({ beamIndex: index, x1, x2, y1: y, y2: y, thickness });
    }
    return { segments, diagnostics: [] };
  }

  // src/geometry/curve.ts
  function curve(kind, start, end, direction, height, thickness) {
    if (!(end.x > start.x)) {
      return {
        diagnostics: [{ code: "CURVE_ZERO_WIDTH", severity: "warning", message: `A ${kind} needs a positive horizontal span`, path: kind }]
      };
    }
    return {
      curve: {
        kind,
        x1: start.x,
        y1: start.y,
        x2: end.x,
        y2: end.y,
        controlX: (start.x + end.x) / 2,
        controlY: (start.y + end.y) / 2 + (direction === "up" ? height : -height),
        thickness
      },
      diagnostics: []
    };
  }
  function tieGeometry(start, end, direction, options) {
    return curve("tie", start, end, direction, options?.height ?? 0.5, engravingNumber("tieMidpointThickness", 0.22));
  }
  function slurGeometry(start, end, direction, options) {
    return curve("slur", start, end, direction, options?.height ?? 1, engravingNumber("slurMidpointThickness", 0.22));
  }

  // src/geometry/marks.ts
  function place(name, x2, y) {
    const result = requireGlyph(name);
    if (result.glyph === void 0) return { diagnostics: result.diagnostics };
    return {
      placement: {
        glyphName: name,
        x: x2,
        y,
        path: result.glyph.path,
        advanceWidth: result.glyph.advanceWidth,
        bBox: result.glyph.bBox,
        ...result.glyph.anchors === void 0 ? {} : { anchors: result.glyph.anchors }
      },
      diagnostics: []
    };
  }
  var ARTICULATION_NAMES = {
    staccato: "Staccato",
    accent: "Accent",
    tenuto: "Tenuto",
    marcato: "Marcato",
    staccatissimo: "Staccatissimo",
    "accent-staccato": "AccentStaccato",
    "tenuto-staccato": "TenutoStaccato",
    "tenuto-accent": "TenutoAccent"
  };
  function articulationGlyphName(name, placement2) {
    const suffix = ARTICULATION_NAMES[name];
    if (suffix === void 0) {
      return {
        diagnostics: [{ code: "UNSUPPORTED_ARTICULATION", severity: "warning", message: `Articulation ${name} is not in the bounded glyph set`, path: name }]
      };
    }
    return { name: `artic${suffix}${placement2 === "above" ? "Above" : "Below"}`, diagnostics: [] };
  }
  function articulationGeometry(name, notehead, placement2) {
    const glyphName = articulationGlyphName(name, placement2);
    if (glyphName.name === void 0) return { diagnostics: glyphName.diagnostics };
    const y = placement2 === "above" ? notehead.y + notehead.bBox.yMax + 0.5 : notehead.y + notehead.bBox.yMin - 0.5;
    const result = place(glyphName.name, notehead.centerX, y);
    if (result.placement === void 0) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
    return { articulation: { ...result.placement, articulation: name, placement: placement2 }, diagnostics: glyphName.diagnostics };
  }
  var DYNAMIC_NAMES = {
    p: "dynamicPiano",
    mf: "dynamicMezzo",
    f: "dynamicForte",
    rf: "dynamicRinforzando",
    sfz: "dynamicSforzando",
    z: "dynamicZ",
    n: "dynamicNiente"
  };
  function dynamicGlyphName(level) {
    const name = DYNAMIC_NAMES[level];
    if (name === void 0) {
      return {
        diagnostics: [{ code: "UNSUPPORTED_DYNAMIC", severity: "warning", message: `Dynamic ${level} is not in the bounded glyph set`, path: level }]
      };
    }
    return { name, diagnostics: [] };
  }
  function dynamicGeometry(level, x2, y) {
    const glyphName = dynamicGlyphName(level);
    if (glyphName.name === void 0) return { diagnostics: glyphName.diagnostics };
    const result = place(glyphName.name, x2, y);
    if (result.placement === void 0) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
    return { dynamic: { ...result.placement, level }, diagnostics: glyphName.diagnostics };
  }
  function fermataGeometry(placement2, x2, y) {
    const name = placement2 === "above" ? "fermataAbove" : "fermataBelow";
    const result = place(name, x2, y);
    if (result.placement === void 0) return { diagnostics: result.diagnostics };
    return { fermata: { ...result.placement, placement: placement2 }, diagnostics: [] };
  }
  var ORNAMENT_NAMES = {
    "trill-mark": "ornamentTrill",
    turn: "ornamentTurn",
    mordent: "ornamentMordent",
    "inverted-mordent": "ornamentShortTrill",
    tremblement: "ornamentTremblement"
  };
  function ornamentGlyphName(name) {
    const glyphName = ORNAMENT_NAMES[name];
    if (glyphName === void 0) {
      return {
        diagnostics: [{ code: "UNSUPPORTED_ORNAMENT", severity: "warning", message: `Ornament ${name} is not in the bounded glyph set`, path: name }]
      };
    }
    return { name: glyphName, diagnostics: [] };
  }
  function ornamentGeometry(name, notehead) {
    const glyphName = ornamentGlyphName(name);
    if (glyphName.name === void 0) return { diagnostics: glyphName.diagnostics };
    const result = place(glyphName.name, notehead.centerX, notehead.y + notehead.bBox.yMax + 1);
    if (result.placement === void 0) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
    return { ornament: { ...result.placement, ornament: name }, diagnostics: glyphName.diagnostics };
  }

  // src/geometry/lyrics.ts
  function lyricPlacement(input) {
    const verse = input.verse ?? 1;
    return {
      verse,
      text: input.text,
      x: input.x,
      baselineY: input.staffBottomY - 1.5 - (verse - 1) * 1.2
    };
  }

  // src/geometry/build.ts
  var DEFAULT_MEASURE_WIDTH = 8;
  function stemDirection(event, y) {
    if (event.kind !== "rest" && event.stem === "up") return "up";
    if (event.kind !== "rest" && event.stem === "down") return "down";
    return y >= 0 ? "down" : "up";
  }
  function addMarksAndLyrics(event, notehead, x2, staffOffset, marks, lyrics, diagnostics) {
    if (event.kind === "rest") return;
    for (const articulation of event.articulations ?? []) {
      const result = articulationGeometry(articulation, notehead, "above");
      diagnostics.push(...result.diagnostics);
      if (result.articulation !== void 0) marks.push(result.articulation);
    }
    for (const ornament of event.ornaments ?? []) {
      const result = ornamentGeometry(ornament, notehead);
      diagnostics.push(...result.diagnostics);
      if (result.ornament !== void 0) marks.push(result.ornament);
    }
    for (const dynamic of event.dynamics ?? []) {
      const result = dynamicGeometry(dynamic.value, x2, staffOffset - 4);
      diagnostics.push(...result.diagnostics);
      if (result.dynamic !== void 0) marks.push(result.dynamic);
    }
    for (const lyric of event.lyrics ?? []) {
      lyrics.push(lyricPlacement({ text: lyric.text, x: x2, staffBottomY: staffOffset - 2, verse: Number(lyric.verse) || 1 }));
    }
  }
  function buildNotationGeometry(score, options) {
    const measureWidth2 = options?.measureWidth ?? DEFAULT_MEASURE_WIDTH;
    const clefs = [];
    const notes = [];
    const rests = [];
    const beams = [];
    const ties = [];
    const marks = [];
    const lyrics = [];
    const diagnostics = [];
    const instruments = new Map(score.instruments.map((instrument) => [instrument.id, instrument]));
    for (const part of score.parts) {
      const instrument = part.instrumentId === void 0 ? void 0 : instruments.get(part.instrumentId);
      for (const staff of part.staves) {
        const lines = staff.lines ?? 5;
        let clef = instrument?.percussion === true ? { sign: "percussion" } : { sign: "G", line: 2 };
        for (let measureIndex = 0; measureIndex < staff.measures.length; measureIndex += 1) {
          if (options?.measureIndexes !== void 0 && !options.measureIndexes.includes(measureIndex)) continue;
          const measure = staff.measures[measureIndex];
          if (measure.attributes?.clef !== void 0) clef = measure.attributes.clef;
          const width = options?.measureWidths?.[measureIndex] ?? measureWidth2;
          const xBase = options?.measureOffsets?.[measureIndex] ?? measureIndex * width;
          const staffOffset = options?.staffOffset?.(part.id, staff.number, measureIndex) ?? 0;
          if (measureIndex === 0 || measure.attributes?.clef !== void 0) {
            const placement2 = clefPlacement(clef);
            const clefGlyph = requireGlyph(placement2.glyphName);
            diagnostics.push(...clefGlyph.diagnostics);
            if (clefGlyph.glyph !== void 0) {
              clefs.push({
                glyphName: placement2.glyphName,
                x: xBase - 2,
                y: placement2.y + staffOffset,
                path: clefGlyph.glyph.path,
                advanceWidth: clefGlyph.glyph.advanceWidth,
                bBox: clefGlyph.glyph.bBox,
                ...clefGlyph.glyph.anchors === void 0 ? {} : { anchors: clefGlyph.glyph.anchors },
                staffNumber: staff.number,
                measureIndex
              });
            }
          }
          for (const voice of measure.voices) {
            const pendingTies = /* @__PURE__ */ new Map();
            const beamGroups = /* @__PURE__ */ new Map();
            for (const event of voice.events) {
              const x2 = xBase + fractionToNumber(event.position) * width;
              if (event.kind === "rest") {
                const result = restGeometry({ x: x2, y: staffOffset, writtenDuration: event.writtenDuration });
                diagnostics.push(...result.diagnostics);
                if (result.rest !== void 0) rests.push({ ...result.rest, sourceId: event.id, eventId: event.id, partId: part.id, staffNumber: staff.number, voiceNumber: voice.number, measureIndex });
                continue;
              }
              const toneList = event.kind === "chord" ? event.tones : [{ id: event.id, pitch: event.kind === "note" ? event.pitch : void 0, tie: event.kind === "note" ? event.tie : void 0, notehead: event.kind === "note" ? event.notehead : void 0 }];
              const firstY = (event.kind === "unpitched" ? staffPositionForUnpitched() : staffPositionForPitch(toneList[0].pitch, clef)) + staffOffset;
              const direction = stemDirection(event, firstY);
              const hasStem = event.writtenDuration.base !== 1;
              let sharedStem;
              for (let toneIndex = 0; toneIndex < toneList.length; toneIndex += 1) {
                const tone = toneList[toneIndex];
                const y = (tone.pitch === void 0 ? staffPositionForUnpitched() : staffPositionForPitch(tone.pitch, clef)) + staffOffset;
                if (Math.abs(y) > 8) diagnostics.push({ code: "LEDGER_LINE_OVERFLOW", severity: "warning", message: `Pitch is ${Math.abs(y)} staff spaces from the middle line`, path: tone.id });
                const noteheadResult = noteheadGeometry({ centerX: x2, staffPosition: y, writtenDuration: event.writtenDuration, ...tone.notehead === void 0 ? {} : { notehead: tone.notehead } });
                diagnostics.push(...noteheadResult.diagnostics);
                if (noteheadResult.notehead === void 0) continue;
                const notehead = noteheadResult.notehead;
                const stemResult = toneIndex === 0 && hasStem ? stemGeometry(notehead, direction) : { diagnostics: [] };
                diagnostics.push(...stemResult.diagnostics);
                if (toneIndex === 0 && stemResult.stem !== void 0) sharedStem = stemResult.stem;
                const flagResult = toneIndex === 0 && sharedStem !== void 0 ? flagGeometry(sharedStem, event.writtenDuration) : { diagnostics: [] };
                diagnostics.push(...flagResult.diagnostics);
                const dotResult = dotGeometry(notehead, event.writtenDuration.dots ?? 0);
                diagnostics.push(...dotResult.diagnostics);
                const accidentalResult = tone.pitch === void 0 ? { diagnostics: [] } : accidentalGeometry(tone.pitch.alter, notehead.x - 1.2, y);
                diagnostics.push(...accidentalResult.diagnostics);
                const note = {
                  sourceId: tone.id,
                  eventId: event.id,
                  partId: part.id,
                  staffNumber: staff.number,
                  voiceNumber: voice.number,
                  measureIndex,
                  x: notehead.centerX,
                  y: notehead.staffPosition,
                  notehead,
                  ...toneIndex === 0 && sharedStem !== void 0 ? { stem: sharedStem } : {},
                  ...toneIndex === 0 && flagResult.flag !== void 0 ? { flag: flagResult.flag } : {},
                  dots: dotResult.dots,
                  ...accidentalResult.accidental === void 0 ? {} : { accidental: accidentalResult.accidental },
                  ledgerLines: ledgerLineGeometry({ staffPosition: y, x: x2 })
                };
                notes.push(note);
                if (tone.tie?.start === true) pendingTies.set(`${tone.pitch?.step}${tone.pitch?.octave}${tone.pitch?.alter}`, note);
                if (tone.tie?.stop === true) {
                  const key = `${tone.pitch?.step}${tone.pitch?.octave}${tone.pitch?.alter}`;
                  const start = pendingTies.get(key);
                  if (start === void 0) diagnostics.push({ code: "UNMATCHED_TIE_GEOMETRY", severity: "warning", message: "Tie stop has no matching start", path: tone.id });
                  else {
                    const tie = tieGeometry({ x: start.x, y: start.y }, { x: note.x, y: note.y }, start.stem?.direction === "down" ? "up" : "down");
                    diagnostics.push(...tie.diagnostics);
                    if (tie.curve !== void 0) ties.push(tie.curve);
                    pendingTies.delete(key);
                  }
                }
                const beam = event.kind === "unpitched" ? void 0 : event.beam;
                if (toneIndex === 0 && beam !== void 0 && sharedStem !== void 0) {
                  const key = `${measureIndex}:${voice.id}:${beam.split(":")[0]}`;
                  const group = beamGroups.get(key) ?? { stems: [], direction };
                  group.stems.push({ x: sharedStem.x, y: sharedStem.y2 });
                  beamGroups.set(key, group);
                }
                if (toneIndex === 0) addMarksAndLyrics(event, notehead, x2, staffOffset, marks, lyrics, diagnostics);
              }
            }
            for (const [key, group] of beamGroups) {
              const result = beamGeometry(group.stems, group.direction);
              diagnostics.push(...result.diagnostics);
              beams.push(...result.segments);
              if (result.segments.length === 0) diagnostics.push({ code: "BEAM_GROUP_INCOMPLETE", severity: "warning", message: `Beam group ${key} did not produce a segment`, path: key });
            }
            for (const key of pendingTies.keys()) diagnostics.push({ code: "UNMATCHED_TIE_GEOMETRY", severity: "warning", message: `Tie ${key} has no matching stop`, path: voice.id });
          }
          for (const direction of measure.directions ?? []) {
            if (direction.kind !== "dynamic") continue;
            const x2 = xBase + fractionToNumber(direction.position) * width;
            const y = (direction.placement === "above" ? staffTopLineY(lines) + 2 : staffBottomLineY(lines) - 2) + staffOffset;
            const result = dynamicGeometry(direction.value, x2, y);
            diagnostics.push(...result.diagnostics);
            if (result.dynamic !== void 0) marks.push(result.dynamic);
          }
        }
      }
    }
    for (let left = 0; left < notes.length; left += 1) {
      const a = notes[left];
      if (a.accidental === void 0) continue;
      for (let right = left + 1; right < notes.length; right += 1) {
        const b = notes[right];
        if (b.accidental === void 0 || a.measureIndex !== b.measureIndex) continue;
        if (Math.abs(a.accidental.x - b.accidental.x) < 0.1 && Math.abs(a.y - b.y) < 1) {
          diagnostics.push({ code: "ACCIDENTAL_COLLISION", severity: "warning", message: "Two accidentals collide in the same column", path: a.sourceId });
        }
      }
    }
    return {
      staffSpaces: { topLineY: staffTopLineY(5), bottomLineY: staffBottomLineY(5), lines: staffLineYs(5) },
      clefs,
      notes,
      rests,
      beams,
      ties,
      slurs: [],
      marks,
      lyrics,
      diagnostics
    };
  }

  // src/layout/layout.ts
  var DEFAULTS = {
    pageWidth: 80,
    pageHeight: 110,
    margin: 5,
    staffHeight: 4,
    staffGap: 6,
    systemGap: 8,
    measureGap: 2,
    minMeasureWidth: 6,
    justify: true
  };
  function eventWidth(event) {
    const duration = fractionToNumber(event.duration) * 4;
    const marks = event.kind === "rest" ? 0 : (event.articulations?.length ?? 0) + (event.ornaments?.length ?? 0);
    return 1.5 + duration * 1.2 + marks * 0.5;
  }
  function measureWidth(measure, minimum) {
    const voiceWidths = measure.voices.map((voice) => voice.events.reduce((sum, event) => sum + eventWidth(event), 0) + 2);
    const directionWidth = (measure.directions?.length ?? 0) * 2;
    return Math.max(minimum, ...voiceWidths, 4 + directionWidth);
  }
  function staffCount(score) {
    return score.parts.reduce((sum, part) => sum + part.staves.length, 0);
  }
  function layoutScore(score, options) {
    const pageWidth = options?.pageWidth ?? DEFAULTS.pageWidth;
    const pageHeight = options?.pageHeight ?? DEFAULTS.pageHeight;
    const margin = options?.margin ?? DEFAULTS.margin;
    const staffHeight = options?.staffHeight ?? DEFAULTS.staffHeight;
    const staffGap = options?.staffGap ?? DEFAULTS.staffGap;
    const systemGap = options?.systemGap ?? DEFAULTS.systemGap;
    const measureGap = options?.measureGap ?? DEFAULTS.measureGap;
    const minimum = options?.minMeasureWidth ?? DEFAULTS.minMeasureWidth;
    const justify = options?.justify ?? DEFAULTS.justify;
    const diagnostics = [];
    const reference = score.parts[0]?.staves[0];
    const measureCount = reference?.measures.length ?? 0;
    if (measureCount === 0) {
      return { score, pages: [], systems: [], measures: [], diagnostics: [{ code: "EMPTY_SCORE", severity: "warning", message: "The score has no measures to lay out", path: "score" }] };
    }
    for (const part of score.parts) {
      for (const staff of part.staves) {
        if (staff.measures.length !== measureCount) {
          diagnostics.push({ code: "MEASURE_COUNT_MISMATCH", severity: "warning", message: `Staff ${staff.id} has ${staff.measures.length} measures, expected ${measureCount}`, path: staff.id });
        }
      }
    }
    const availableWidth = pageWidth - margin * 2;
    const availableHeight = pageHeight - margin * 2;
    const systemsRaw = [];
    let current = { measureIndexes: [], widths: [] };
    for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
      const measure = reference.measures[measureIndex];
      let width = measureWidth(measure, minimum);
      if (width > availableWidth) {
        diagnostics.push({ code: "MEASURE_OVERFLOW", severity: "warning", message: `Measure ${measureIndex + 1} is wider than the usable page`, path: measure.id });
        width = availableWidth;
      }
      const currentWidth = current.widths.reduce((sum, value) => sum + value, 0) + Math.max(0, current.widths.length - 1) * measureGap;
      if (current.widths.length > 0 && currentWidth + measureGap + width > availableWidth) {
        systemsRaw.push(current);
        current = { measureIndexes: [], widths: [] };
      }
      current.measureIndexes.push(measureIndex);
      current.widths.push(width);
    }
    if (current.measureIndexes.length > 0) systemsRaw.push(current);
    const count = staffCount(score);
    const systemHeight = count * staffHeight + Math.max(0, count - 1) * staffGap;
    const systems = [];
    const pages = [];
    const measureLayouts = [];
    let pageSystems = [];
    let usedHeight = 0;
    let pageIndex = 0;
    const finishPage = () => {
      if (pageSystems.length === 0) return;
      pages.push({ index: pageIndex, width: pageWidth, height: pageHeight, margin, systems: pageSystems });
      pageSystems = [];
      usedHeight = 0;
      pageIndex += 1;
    };
    for (let systemIndex = 0; systemIndex < systemsRaw.length; systemIndex += 1) {
      const raw = systemsRaw[systemIndex];
      if (systemHeight > availableHeight) diagnostics.push({ code: "SYSTEM_OVERFLOW", severity: "warning", message: `System ${systemIndex + 1} is taller than the usable page`, path: `system[${systemIndex}]` });
      if (pageSystems.length > 0 && usedHeight + systemGap + systemHeight > availableHeight) finishPage();
      const systemY = margin + usedHeight + (pageSystems.length > 0 ? systemGap : 0);
      const totalWidth = raw.widths.reduce((sum, value) => sum + value, 0) + Math.max(0, raw.widths.length - 1) * measureGap;
      const widths = [...raw.widths];
      const gaps = new Array(Math.max(0, widths.length - 1)).fill(measureGap);
      if (justify) {
        if (widths.length === 1) widths[0] = availableWidth;
        else {
          const extra = availableWidth - totalWidth;
          if (extra > 0) gaps.fill(measureGap + extra / gaps.length);
        }
      }
      const measureOffsets = [];
      let x2 = margin;
      for (let index = 0; index < widths.length; index += 1) {
        measureOffsets.push(x2);
        x2 += widths[index] + (gaps[index] ?? 0);
      }
      const placements = [];
      let staffIndex = 0;
      for (const part of score.parts) {
        for (const staff of part.staves) {
          placements.push({ partId: part.id, staffNumber: staff.number, centerY: systemY + staffHeight / 2 + staffIndex * (staffHeight + staffGap) });
          staffIndex += 1;
        }
      }
      const system = {
        index: systemIndex,
        pageIndex,
        measureIndexes: raw.measureIndexes,
        x: margin,
        y: systemY,
        width: justify ? availableWidth : totalWidth,
        height: systemHeight,
        staffPlacements: placements
      };
      systems.push(system);
      pageSystems.push(system);
      usedHeight += (pageSystems.length > 1 ? systemGap : 0) + systemHeight;
      if (systemY + systemHeight > pageHeight - margin) diagnostics.push({ code: "PAGE_OVERFLOW", severity: "warning", message: `System ${systemIndex + 1} extends past the page margin`, path: `system[${systemIndex}]` });
      for (let index = 0; index < raw.measureIndexes.length; index += 1) {
        const measureIndex = raw.measureIndexes[index];
        const measureLayout = {
          measureIndex,
          pageIndex,
          systemIndex,
          x: measureOffsets[index],
          y: systemY,
          width: widths[index],
          height: systemHeight
        };
        measureLayouts.push(measureLayout);
      }
    }
    finishPage();
    return { score, pages, systems, measures: measureLayouts, diagnostics };
  }

  // src/svg/render.ts
  function number(value) {
    return String(Math.abs(value) < 1e-9 ? 0 : Number(value.toFixed(4)));
  }
  function escapeText(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escapeAttribute(value) {
    return escapeText(value).replace(/"/g, "&quot;");
  }
  function systemGeometry(score, layout, system) {
    const byIndex = new Map(layout.measures.filter((measure) => measure.systemIndex === system.index).map((measure) => [measure.measureIndex, measure]));
    const maxIndex = Math.max(...system.measureIndexes);
    const widths = new Array(maxIndex + 1).fill(0);
    const offsets = new Array(maxIndex + 1).fill(0);
    for (const index of system.measureIndexes) {
      widths[index] = byIndex.get(index).width;
      offsets[index] = byIndex.get(index).x - system.x;
    }
    const staffOffsets = new Map(system.staffPlacements.map((placement2) => [`${placement2.partId}:${placement2.staffNumber}`, system.y + system.height - placement2.centerY]));
    return buildNotationGeometry(score, {
      measureIndexes: system.measureIndexes,
      measureWidths: widths,
      measureOffsets: offsets,
      staffOffset: (partId, staffNumber) => staffOffsets.get(`${partId}:${staffNumber}`) ?? 0
    });
  }
  function renderGeometry(geometry, system, textFontFamily, lyricsOut, readingOrder) {
    const out = [];
    for (const clef of geometry.clefs) {
      out.push(`<g data-clef="${escapeAttribute(clef.glyphName)}" data-staff="${clef.staffNumber}" transform="translate(${number(clef.x)} ${number(clef.y)})"><path data-glyph="${escapeAttribute(clef.glyphName)}" d="${clef.path}" fill="black"/></g>`);
    }
    for (const note of geometry.notes) {
      const parts = [];
      parts.push(`<g data-source-id="${escapeAttribute(note.sourceId)}" data-event-id="${escapeAttribute(note.eventId)}" data-reading-order="${readingOrder.value += 1}" role="group" aria-label="Note ${escapeAttribute(note.sourceId)}">`);
      parts.push(`<title>${escapeText(`Note ${note.sourceId}`)}</title>`);
      parts.push(`<path data-glyph="${escapeAttribute(note.notehead.glyphName)}" d="${note.notehead.path}" transform="translate(${number(note.notehead.x)} ${number(note.notehead.y)})" fill="black"/>`);
      if (note.stem !== void 0) parts.push(`<line data-stem="1" x1="${number(note.stem.x)}" y1="${number(note.stem.y1)}" x2="${number(note.stem.x)}" y2="${number(note.stem.y2)}" stroke="black" stroke-width="${number(note.stem.thickness)}"/>`);
      if (note.flag !== void 0) parts.push(`<path data-glyph="${escapeAttribute(note.flag.glyphName)}" d="${note.flag.path}" transform="translate(${number(note.flag.x)} ${number(note.flag.y)})" fill="black"/>`);
      for (const dot of note.dots) parts.push(`<path data-glyph="${escapeAttribute(dot.glyphName)}" d="${dot.path}" transform="translate(${number(dot.x)} ${number(dot.y)})" fill="black"/>`);
      if (note.accidental !== void 0) parts.push(`<path data-glyph="${escapeAttribute(note.accidental.glyphName)}" d="${note.accidental.path}" transform="translate(${number(note.accidental.x)} ${number(note.accidental.y)})" fill="black"/>`);
      for (const ledger of note.ledgerLines) parts.push(`<line data-ledger="1" x1="${number(ledger.x1)}" y1="${number(ledger.y)}" x2="${number(ledger.x2)}" y2="${number(ledger.y)}" stroke="black" stroke-width="${number(ledger.thickness)}"/>`);
      parts.push("</g>");
      out.push(parts.join(""));
    }
    for (const rest of geometry.rests) {
      out.push(`<g data-source-id="${escapeAttribute(rest.sourceId)}" data-event-id="${escapeAttribute(rest.eventId)}" data-reading-order="${readingOrder.value += 1}" role="group" aria-label="Rest ${escapeAttribute(rest.sourceId)}"><title>${escapeText(`Rest ${rest.sourceId}`)}</title><path data-glyph="${escapeAttribute(rest.glyphName)}" d="${rest.path}" transform="translate(${number(rest.x)} ${number(rest.y)})" fill="black"/></g>`);
    }
    for (const beam of geometry.beams) {
      out.push(`<line data-beam="${beam.beamIndex}" x1="${number(beam.x1)}" y1="${number(beam.y1)}" x2="${number(beam.x2)}" y2="${number(beam.y2)}" stroke="black" stroke-width="${number(beam.thickness)}"/>`);
    }
    for (const tie of geometry.ties) {
      out.push(`<path data-curve="${tie.kind}" d="M${number(tie.x1)} ${number(tie.y1)} Q${number(tie.controlX)} ${number(tie.controlY)} ${number(tie.x2)} ${number(tie.y2)}" fill="none" stroke="black" stroke-width="${number(tie.thickness)}"/>`);
    }
    for (const mark of geometry.marks) {
      out.push(`<g data-mark="${escapeAttribute(mark.glyphName)}" transform="translate(${number(mark.x)} ${number(mark.y)})"><path data-glyph="${escapeAttribute(mark.glyphName)}" d="${mark.path}" fill="black"/></g>`);
    }
    for (const lyric of geometry.lyrics) {
      const pageX = system.x + lyric.x;
      const pageY = system.y + system.height - lyric.baselineY;
      lyricsOut.push(`<text x="${number(pageX)}" y="${number(pageY)}" font-family="${escapeAttribute(textFontFamily)}" font-size="2" data-text-fallback="true" data-verse="${lyric.verse}">${escapeText(lyric.text)}</text>`);
    }
    return out;
  }
  function renderSvg(score, options) {
    const layout = layoutScore(score, options);
    const diagnostics = [...layout.diagnostics];
    const pageGap = options?.pageGap ?? 8;
    const textFontFamily = options?.textFontFamily ?? "serif";
    const totalHeight = layout.pages.length === 0 ? 0 : layout.pages.length * (layout.pages[0].height + pageGap) - pageGap;
    const body = [];
    const readingOrder = { value: 0 };
    for (const page of layout.pages) {
      const pageOffset = page.index * (page.height + pageGap);
      body.push(`<g data-page="${page.index + 1}" transform="translate(0 ${number(pageOffset)})">`);
      body.push(`<rect data-page-frame="1" x="0" y="0" width="${number(page.width)}" height="${number(page.height)}" fill="white" stroke="black" stroke-width="0.1"/>`);
      for (const system of page.systems) {
        const geometry = systemGeometry(score, layout, system);
        diagnostics.push(...geometry.diagnostics);
        const lyrics = [];
        const content = renderGeometry(geometry, system, textFontFamily, lyrics, readingOrder);
        body.push(`<g data-system="${system.index + 1}" transform="translate(${number(system.x)} ${number(system.y + system.height)}) scale(1,-1)">`);
        for (const placement2 of system.staffPlacements) {
          const center = system.y + system.height - placement2.centerY;
          for (const line of [2, 1, 0, -1, -2]) {
            body.push(`<line data-staff="${placement2.staffNumber}" x1="0" y1="${number(center + line)}" x2="${number(system.width)}" y2="${number(center + line)}" stroke="black" stroke-width="0.13"/>`);
          }
        }
        body.push(...content);
        body.push("</g>");
        body.push(...lyrics);
      }
      body.push("</g>");
    }
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${number(layout.pages[0]?.width ?? 0)} ${number(totalHeight)}" width="${number(layout.pages[0]?.width ?? 0)}" height="${number(totalHeight)}" role="img" aria-label="${escapeAttribute(score.title ?? score.id)}" focusable="false">`,
      `<title>${escapeText(score.title ?? score.id)}</title>`,
      `<desc>${escapeText(`Notation score with ${layout.pages.length} page(s) and ${layout.systems.length} system(s).`)}</desc>`,
      ...body,
      "</svg>"
    ].join("");
    return { svg, layout, diagnostics };
  }

  // src/consistency.ts
  function checkDisplaySoundConsistency(score) {
    const timeline = buildPlaybackTimeline(score);
    const geometry = buildNotationGeometry(score);
    const diagnostics = [];
    const timelineIds = /* @__PURE__ */ new Set();
    for (const event of timeline.events) for (const sourceId of event.sourceIds) timelineIds.add(sourceId);
    const drawnIds = new Set(geometry.notes.map((note) => note.sourceId));
    const missingInTimeline = [...drawnIds].filter((id) => !timelineIds.has(id)).sort();
    const missingInNotation = [...timelineIds].filter((id) => !drawnIds.has(id)).sort();
    if (timeline.diagnostics.some((entry) => entry.severity === "error")) {
      diagnostics.push({ code: "DISPLAY_SOUND_SCORE_INVALID", severity: "error", message: "The score has validation errors; display-sound consistency cannot be proven", path: "score" });
    }
    if (missingInTimeline.length > 0 || missingInNotation.length > 0) {
      diagnostics.push({
        code: "DISPLAY_SOUND_MISMATCH",
        severity: "error",
        message: `Drawn notes missing from the timeline: ${missingInTimeline.join(", ") || "none"}; timeline notes missing from the notation: ${missingInNotation.join(", ") || "none"}`,
        path: "score"
      });
    }
    return {
      ok: diagnostics.length === 0,
      missingInTimeline,
      missingInNotation,
      diagnostics
    };
  }

  // src/index.ts
  var PUBLIC_API_VERSION = "1.0.0";
  var SCORE_SCHEMA_VERSION = SCHEMA_VERSION;
  return __toCommonJS(index_exports);
})();
